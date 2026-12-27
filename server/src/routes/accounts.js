import { Router } from 'express';
import { z } from 'zod';
import { config } from '../config.js';
import { prisma } from '../lib/prisma.js';
import { ApiError, ah, parse } from '../lib/errors.js';
import { requireAuth } from '../lib/auth.js';
import { getUsage } from '../lib/plans.js';
import { logActivity } from '../lib/activity.js';
import { PLATFORMS, platformLabel, syncUserAccounts } from '../lib/sync.js';
import {
  createZernioConnection,
  deleteZernioAccount,
  ensureZernioProfile,
  isZernioConfigured,
  toApiError,
  ZernioError,
} from '../lib/zernio.js';

const router = Router();
router.use(requireAuth);

const PLATFORM_CATALOG = [
  { id: 'twitter', name: 'Twitter / X', description: 'Post tweets, threads, and media' },
  { id: 'linkedin', name: 'LinkedIn', description: 'Share updates and grow your professional network' },
  { id: 'facebook', name: 'Facebook', description: 'Manage your pages and profile' },
  { id: 'instagram', name: 'Instagram', description: 'Share photos, reels and stories' },
];

const connectSchema = z.object({
  platform: z.enum(PLATFORMS, {
    errorMap: () => ({ message: 'Choose one of X, LinkedIn, Facebook or Instagram.' }),
  }),
});

export function shapeAccount(account) {
  return {
    id: account.id,
    platform: account.platform,
    username: account.username,
    displayName: account.displayName || account.username || platformLabel(account.platform),
    avatarUrl: account.avatarUrl || null,
    status: account.status,
    isActive: account.isActive,
    needsReconnection: account.needsReconnection,
    connectedAt: account.connectedAt,
  };
}

async function listPayload(userId) {
  const accounts = await prisma.socialAccount.findMany({
    where: { userId },
    orderBy: [{ platform: 'asc' }, { connectedAt: 'asc' }],
  });
  const connected = accounts.filter((a) => a.status === 'connected');
  return {
    success: true,
    accounts: accounts.map(shapeAccount),
    connectedCount: connected.length,
    connectedPlatforms: [...new Set(connected.map((a) => a.platform))],
    platforms: PLATFORM_CATALOG.map((platform) => ({
      ...platform,
      connected: connected.some((a) => a.platform === platform.id),
    })),
  };
}

router.get(
  '/',
  ah(async (req, res) => {
    await syncUserAccounts(req.user);
    res.json(await listPayload(req.user.id));
  }),
);

router.post(
  '/sync',
  ah(async (req, res) => {
    await syncUserAccounts(req.user, { force: true });
    res.json(await listPayload(req.user.id));
  }),
);

router.post(
  '/connect',
  ah(async (req, res) => {
    const { platform } = parse(connectSchema, req.body);

    const usage = await getUsage(req.user);
    if (usage.limits.accounts !== null && usage.accountsConnected >= usage.limits.accounts) {
      throw new ApiError(
        403,
        'PLAN_LIMIT',
        `The Starter plan connects up to ${usage.limits.accounts} accounts. Upgrade to Pro to connect more.`,
      );
    }

    if (!isZernioConfigured()) {
      throw new ApiError(
        503,
        'ZERNIO_NOT_CONFIGURED',
        'Social account connections are not configured yet. Add ZERNIO_API_KEY on the server to connect accounts.',
      );
    }

    try {
      const profileId = await ensureZernioProfile(req.user);
      // Zernio appends `connected`, `accountId` (and `error`) itself and rejects
      // redirect URLs that already carry those parameters.
      const clientOrigin = (config.clientUrls[0] || 'http://localhost:5173').replace(/\/+$/, '');
      const redirectUrl = `${clientOrigin}/dashboard/accounts`;
      const connection = await createZernioConnection(profileId, platform, redirectUrl);
      const status = connection?.status || 'awaiting_authorization';
      const authUrl = connection?.authUrl || connection?.authorizationUrl || connection?.url || null;

      if (connection?.id && !req.user.zernioProfileId) {
        await prisma.user.update({ where: { id: req.user.id }, data: { zernioProfileId: profileId } });
      }

      if (status === 'connected') {
        await syncUserAccounts(req.user, { force: true });
        return res.json({ success: true, connected: true, status, authUrl: null });
      }

      if (!authUrl) {
        throw new ApiError(502, 'ZERNIO_NO_AUTH_URL', 'Zernio did not return a sign-in link for this platform. Please try again.');
      }

      return res.json({ success: true, connected: false, status, authUrl });
    } catch (error) {
      const apiError = error instanceof ApiError ? error : toApiError(error);
      if (!(apiError instanceof ApiError)) {
        console.error('[accounts:connect]', error);
        throw new ApiError(502, 'ZERNIO_CONNECT_FAILED', 'Could not start the connection. Please try again.');
      }
      throw apiError;
    }
  }),
);

router.delete(
  '/:id',
  ah(async (req, res) => {
    const account = await prisma.socialAccount.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!account) throw new ApiError(404, 'ACCOUNT_NOT_FOUND', 'That connected account could not be found.');

    if (isZernioConfigured() && account.zernioAccountId && account.status === 'connected') {
      try {
        await deleteZernioAccount(account.zernioAccountId);
      } catch (error) {
        // Already gone on Zernio's side is fine — just clean up locally.
        if (!(error instanceof ZernioError && error.status === 404)) {
          const apiError = toApiError(error);
          throw apiError instanceof ApiError
            ? apiError
            : new ApiError(502, 'ZERNIO_DISCONNECT_FAILED', 'Could not disconnect that account right now. Please try again.');
        }
      }
    }

    await prisma.socialAccount.update({
      where: { id: account.id },
      data: { status: 'disconnected', isActive: false, needsReconnection: false },
    });
    await logActivity(
      req.user.id,
      'account_disconnected',
      `Disconnected ${platformLabel(account.platform)} account${account.username ? ` (@${account.username})` : ''}`,
    );

    res.json({ success: true, ...(await listPayload(req.user.id)) });
  }),
);

export default router;
