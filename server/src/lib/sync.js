import { prisma } from './prisma.js';
import { logActivity } from './activity.js';
import { isZernioConfigured, listZernioAccounts, listZernioPosts } from './zernio.js';

export const PLATFORMS = ['twitter', 'linkedin', 'facebook', 'instagram'];

const PLATFORM_NAMES = {
  twitter: { label: 'X (Twitter)', activity: 'X' },
  linkedin: { label: 'LinkedIn', activity: 'LinkedIn' },
  facebook: { label: 'Facebook', activity: 'Facebook' },
  instagram: { label: 'Instagram', activity: 'Instagram' },
};

export const platformLabel = (platform) => PLATFORM_NAMES[platform]?.label || platform;
export const activityPlatform = (platform) => PLATFORM_NAMES[platform]?.activity || platform;
export const withArticle = (name) => (/^[aeiou]/i.test(name) || /^x(\s|\b)/i.test(name) ? `an ${name}` : `a ${name}`);
export const joinPlatformNames = (list, fallback = []) => {
  const names = (list.length ? list : fallback).map(activityPlatform);
  if (names.length <= 1) return names[0] || '';
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
};

const ZERNIO_STATUS = {
  scheduled: 'SCHEDULED',
  pending: 'SCHEDULED',
  pending_approval: 'SCHEDULED',
  publishing: 'PUBLISHING',
  published: 'PUBLISHED',
  partial: 'PARTIAL',
  failed: 'FAILED',
  cancelled: 'CANCELLED',
  canceled: 'CANCELLED',
  draft: 'DRAFT',
};

export const mapZernioStatus = (status) => ZERNIO_STATUS[status] || 'SCHEDULED';

const unique = (list) => [...new Set(list.filter(Boolean))];
const truncate = (text, max = 90) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

/* ───────────────────────── sync throttling ───────────────────────── */

const lastSync = new Map();
const inFlight = new Map();

/**
 * Runs `fn` at most once every `ttlMs` per key. `force` bypasses the TTL.
 * Concurrent callers share the in-flight promise.
 */
async function synced(key, ttlMs, force, fn) {
  if (inFlight.has(key)) return inFlight.get(key);
  if (!force && Date.now() - (lastSync.get(key) || 0) < ttlMs) return { synced: false, throttled: true };

  const promise = (async () => {
    try {
      const result = await fn();
      lastSync.set(key, Date.now());
      return result;
    } finally {
      inFlight.delete(key);
    }
  })();

  inFlight.set(key, promise);
  return promise;
}

/* ───────────────────────────── Accounts ───────────────────────────── */

const normalizeAccountStatus = (remote) => {
  if (['connected', 'disconnected', 'parked'].includes(remote.status)) return remote.status;
  return remote.isActive === false ? 'disconnected' : 'connected';
};

/**
 * Pull the user's connected social accounts from Zernio and reconcile them
 * with the local SocialAccount table. Logs connection/disconnection activity.
 */
export async function syncUserAccounts(user, { force = false } = {}) {
  if (!isZernioConfigured() || !user?.zernioProfileId) return { synced: false };

  return synced(`accounts:${user.id}`, 4000, force, async () => {
    let remoteAccounts;
    try {
      remoteAccounts = await listZernioAccounts(user.zernioProfileId);
    } catch (error) {
      console.error(`[sync:accounts] ${error.message}`);
      return { synced: false, error: error.message };
    }

    const local = await prisma.socialAccount.findMany({ where: { userId: user.id } });
    const localByZid = new Map(local.map((a) => [a.zernioAccountId, a]));
    const seen = new Set();

    for (const remote of remoteAccounts) {
      seen.add(remote.id);
      const status = normalizeAccountStatus(remote);
      const existing = localByZid.get(remote.id);
      // Never create rows for accounts that are already disconnected; just leave them out.
      if (!existing && status === 'disconnected') continue;

      const data = {
        userId: user.id,
        zernioAccountId: remote.id,
        platform: remote.platform,
        username: remote.username || '',
        displayName: remote.displayName || remote.username || platformLabel(remote.platform),
        avatarUrl: remote.profilePicture || null,
        status,
        isActive: status === 'connected',
        needsReconnection: Boolean(remote.needsReconnection),
        connectedAt: existing?.connectedAt || (remote.createdAt ? new Date(remote.createdAt) : new Date()),
      };

      if (!existing) {
        await prisma.socialAccount.create({ data });
        if (status === 'connected') {
          await logActivity(
            user.id,
            'account_connected',
            `Connected ${platformLabel(remote.platform)} account${data.username ? ` (@${data.username})` : ''}`,
          );
        }
        continue;
      }

      await prisma.socialAccount.update({ where: { zernioAccountId: remote.id }, data });
      if (existing.status !== 'connected' && status === 'connected') {
        await logActivity(
          user.id,
          'account_connected',
          `Reconnected ${platformLabel(remote.platform)} account${data.username ? ` (@${data.username})` : ''}`,
        );
      } else if (existing.status === 'connected' && status !== 'connected') {
        await logActivity(
          user.id,
          'account_disconnected',
          `${platformLabel(remote.platform)} account${data.username ? ` (@${data.username})` : ''} needs to be reconnected`,
        );
      }
    }

    // Accounts that disappeared remotely are treated as disconnected.
    for (const account of local) {
      if (seen.has(account.zernioAccountId)) continue;
      if (account.status === 'connected') {
        await prisma.socialAccount.update({
          where: { id: account.id },
          data: { status: 'disconnected', isActive: false },
        });
        await logActivity(
          user.id,
          'account_disconnected',
          `${platformLabel(account.platform)} account${account.username ? ` (@${account.username})` : ''} was disconnected`,
        );
      }
    }

    return { synced: true, count: remoteAccounts.length };
  });
}

/* ─────────────────────────────── Posts ────────────────────────────── */

export function mapZernioPost(remote) {
  const legs = Array.isArray(remote.platforms) ? remote.platforms : [];
  const platforms = unique(legs.map((leg) => leg.platform));
  const publishedPlatforms = unique(legs.filter((leg) => leg.status === 'published').map((leg) => leg.platform));
  const failedLegs = legs.filter((leg) => leg.status === 'failed');
  const failedPlatforms = unique(failedLegs.map((leg) => leg.platform));
  const errors = unique(failedLegs.map((leg) => leg.error || leg.platformError?.message));
  const mediaUrls = (Array.isArray(remote.mediaItems) ? remote.mediaItems : [])
    .map((item) => ({ url: item.url, type: item.type || 'image' }))
    .filter((item) => item.url);

  const status = ZERNIO_STATUS[remote.status] || 'SCHEDULED';
  const scheduledFor = remote.scheduledFor ? new Date(remote.scheduledFor) : new Date(remote.createdAt || Date.now());

  let publishedAt = null;
  if (['PUBLISHED', 'PARTIAL'].includes(status)) {
    const legDates = legs
      .map((leg) => (leg.publishedAt ? new Date(leg.publishedAt) : null))
      .filter(Boolean)
      .sort((a, b) => b - a);
    publishedAt = legDates[0] || new Date(remote.updatedAt || remote.createdAt || Date.now());
  }

  return {
    content: typeof remote.content === 'string' ? remote.content : null,
    platforms,
    mediaUrls,
    status,
    scheduledFor,
    publishedAt,
    timezone: remote.timezone || null,
    error: errors.length ? errors.join('; ') : null,
    publishedPlatforms,
    failedPlatforms,
  };
}

/**
 * Pull the user's posts from Zernio and reconcile statuses. Creates activity
 * entries when a post transitions to published / partial / failed.
 */
export async function syncUserPosts(user, { force = false } = {}) {
  if (!isZernioConfigured() || !user?.zernioProfileId) return { synced: false };

  return synced(`posts:${user.id}`, 5000, force, async () => {
    let remotePosts;
    try {
      remotePosts = await listZernioPosts(user.zernioProfileId, { limit: 100 });
    } catch (error) {
      console.error(`[sync:posts] ${error.message}`);
      return { synced: false, error: error.message };
    }

    const local = await prisma.post.findMany({ where: { userId: user.id } });
    const localByZid = new Map(local.map((p) => [p.zernioPostId, p]));

    for (const remote of remotePosts) {
      if (!remote?.id) continue;
      const mapped = mapZernioPost(remote);
      const existing = localByZid.get(remote.id);
      const { publishedPlatforms, failedPlatforms, ...fields } = mapped;

      if (!existing) {
        await prisma.post.create({
          data: {
            userId: user.id,
            zernioPostId: remote.id,
            content: fields.content ?? '',
            platforms: fields.platforms,
            mediaUrls: fields.mediaUrls,
            status: fields.status,
            scheduledFor: fields.scheduledFor,
            publishedAt: fields.publishedAt,
            timezone: fields.timezone,
            error: fields.error,
          },
        });
        await logPostTransition(user.id, null, fields.status, {
          platforms: fields.platforms,
          publishedPlatforms,
          failedPlatforms,
          error: fields.error,
        });
        continue;
      }

      await prisma.post.update({
        where: { id: existing.id },
        data: {
          content: fields.content ?? existing.content,
          platforms: fields.platforms,
          mediaUrls: fields.mediaUrls,
          status: fields.status,
          scheduledFor: fields.scheduledFor,
          publishedAt: fields.publishedAt,
          timezone: fields.timezone ?? existing.timezone,
          error: fields.error,
        },
      });

      if (existing.status !== fields.status) {
        await logPostTransition(user.id, existing.status, fields.status, {
          platforms: fields.platforms,
          publishedPlatforms,
          failedPlatforms,
          error: fields.error,
        });
      }
    }

    return { synced: true, count: remotePosts.length };
  });
}

async function logPostTransition(userId, previousStatus, status, info) {
  const names = (list, fallback = []) => joinPlatformNames(list, fallback);

  if (status === 'PUBLISHED') {
    await logActivity(userId, 'published', `Published post to ${names(info.publishedPlatforms, info.platforms)}`);
  } else if (status === 'PARTIAL') {
    await logActivity(
      userId,
      'partial',
      `Post published to ${names(info.publishedPlatforms, info.platforms)} but failed on ${names(info.failedPlatforms, info.platforms)}`,
    );
  } else if (status === 'FAILED') {
    const reason = info.error ? ` — ${truncate(info.error)}` : '';
    await logActivity(userId, 'failed', `Failed to publish post to ${names(info.failedPlatforms, info.platforms)}${reason}`);
  }
}
