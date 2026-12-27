import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { ah } from '../lib/errors.js';
import { requireAuth } from '../lib/auth.js';
import { buildPublicUser, getUsage } from '../lib/plans.js';
import { syncUserAccounts, syncUserPosts } from '../lib/sync.js';

const router = Router();
router.use(requireAuth);

router.get(
  '/',
  ah(async (req, res) => {
    await Promise.allSettled([
      syncUserAccounts(req.user),
      syncUserPosts(req.user),
    ]);

    const now = new Date();
    const startOfDay = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);

    const [
      scheduled,
      scheduledToday,
      published,
      failed,
      partial,
      accountsConnected,
      generations,
      activities,
      usage,
    ] = await Promise.all([
      prisma.post.count({ where: { userId: req.user.id, status: 'SCHEDULED' } }),
      prisma.post.count({
        where: {
          userId: req.user.id,
          status: 'SCHEDULED',
          scheduledFor: { gte: startOfDay, lt: endOfDay },
        },
      }),
      prisma.post.count({ where: { userId: req.user.id, status: 'PUBLISHED' } }),
      prisma.post.count({ where: { userId: req.user.id, status: 'FAILED' } }),
      prisma.post.count({ where: { userId: req.user.id, status: 'PARTIAL' } }),
      prisma.socialAccount.count({ where: { userId: req.user.id, status: 'connected' } }),
      prisma.generation.count({ where: { userId: req.user.id } }),
      prisma.activity.findMany({
        where: { userId: req.user.id },
        orderBy: { createdAt: 'desc' },
        take: 12,
      }),
      getUsage(req.user),
    ]);

    res.json({
      success: true,
      stats: {
        scheduled,
        scheduledToday,
        published,
        failed,
        partial,
        accountsConnected,
        generations,
      },
      activities: activities.map((a) => ({
        id: a.id,
        type: a.type,
        message: a.message,
        meta: a.meta,
        createdAt: a.createdAt,
      })),
      usage: {
        scheduledThisMonth: usage.scheduledThisMonth,
        scheduledLimit: usage.limits.scheduledPerMonth,
        aiUsed: usage.aiUsed,
        aiLimit: usage.limits.aiCredits,
        accountsConnected: usage.accountsConnected,
        accountsLimit: usage.limits.accounts,
      },
      user: await buildPublicUser(req.user),
    });
  }),
);

export default router;
