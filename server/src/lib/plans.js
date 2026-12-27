import { prisma } from './prisma.js';

/**
 * Plan catalogue. `null` limits mean unlimited.
 * Pricing shown on the landing page: Starter Free, Pro $29/mo, Agency $79/mo.
 */
export const PLAN_LIMITS = {
  STARTER: { accounts: 2, scheduledPerMonth: 10, aiCredits: 5 },
  PRO: { accounts: null, scheduledPerMonth: null, aiCredits: 200 },
  AGENCY: { accounts: null, scheduledPerMonth: null, aiCredits: null },
};

export const TRIAL_DAYS = 14;
export const PAID_PERIOD_DAYS = 30;

export const PLAN_LABELS = { STARTER: 'Starter', PRO: 'Pro', AGENCY: 'Agency' };

export function startOfMonth(date = new Date()) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1, 0, 0, 0, 0));
}

/**
 * Downgrade expired trials / paid periods back to Starter.
 * Returns the (possibly updated) user record.
 */
export async function resolvePlan(user) {
  if (!user) return user;
  const expired = user.plan !== 'STARTER' && user.planRenewsAt && user.planRenewsAt.getTime() <= Date.now();
  if (!expired) return user;

  return prisma.user.update({
    where: { id: user.id },
    data: { plan: 'STARTER', planStatus: 'ACTIVE', planRenewsAt: null },
  });
}

/** Usage counters + limits for the current calendar month (UTC). */
export async function getUsage(user) {
  const from = startOfMonth();
  const [scheduledThisMonth, aiUsed, accountsConnected] = await Promise.all([
    prisma.post.count({
      where: {
        userId: user.id,
        createdAt: { gte: from },
        status: { notIn: ['CANCELLED', 'FAILED'] },
      },
    }),
    prisma.generation.count({ where: { userId: user.id, createdAt: { gte: from } } }),
    prisma.socialAccount.count({ where: { userId: user.id, status: 'connected' } }),
  ]);

  const limits = PLAN_LIMITS[user.plan] || PLAN_LIMITS.STARTER;
  return {
    scheduledThisMonth,
    aiUsed,
    accountsConnected,
    limits: {
      accounts: limits.accounts,
      scheduledPerMonth: limits.scheduledPerMonth,
      aiCredits: limits.aiCredits,
    },
  };
}

/** Shape sent to the frontend — never includes passwordHash or provider profile id. */
export function publicUser(user, usage) {
  const base = {
    id: user.id,
    name: user.name,
    email: user.email,
    plan: user.plan,
    planStatus: user.planStatus,
    planRenewsAt: user.planRenewsAt,
    trialUsed: user.trialUsed,
    trialAvailable: user.plan === 'STARTER' && !user.trialUsed,
    createdAt: user.createdAt,
  };
  if (!usage) return base;

  const { limits } = usage;
  return {
    ...base,
    usage: {
      scheduledThisMonth: usage.scheduledThisMonth,
      scheduledLimit: limits.scheduledPerMonth,
      scheduledRemaining:
        limits.scheduledPerMonth === null ? null : Math.max(0, limits.scheduledPerMonth - usage.scheduledThisMonth),
      aiUsed: usage.aiUsed,
      aiLimit: limits.aiCredits,
      aiRemaining: limits.aiCredits === null ? null : Math.max(0, limits.aiCredits - usage.aiUsed),
      accountsConnected: usage.accountsConnected,
      accountsLimit: limits.accounts,
      accountsRemaining:
        limits.accounts === null ? null : Math.max(0, limits.accounts - usage.accountsConnected),
    },
  };
}

export async function buildPublicUser(user) {
  const usage = await getUsage(user);
  return publicUser(user, usage);
}
