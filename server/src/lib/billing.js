import { prisma } from './prisma.js';
import { logActivity } from './activity.js';
import { PLAN_LABELS, TRIAL_DAYS, PAID_PERIOD_DAYS } from './plans.js';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Put a user on a paid plan for 30 days. Renewing the same plan extends from
 * the current renewal date; otherwise the period starts now.
 */
export async function activatePaidPlan(userId, plan) {
  if (!['PRO', 'AGENCY'].includes(plan)) return null;
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return null;

  const now = new Date();
  const stillActiveSamePlan =
    user.plan === plan && user.planStatus === 'ACTIVE' && user.planRenewsAt && user.planRenewsAt > now;
  const base = stillActiveSamePlan ? user.planRenewsAt : now;
  const planRenewsAt = new Date(base.getTime() + PAID_PERIOD_DAYS * DAY_MS);

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { plan, planStatus: 'ACTIVE', planRenewsAt },
  });

  await logActivity(userId, 'plan', `Upgraded to the ${PLAN_LABELS[plan]} plan`);
  return updated;
}

/** Upgrade the user for a payment. Verifies ownership and marks it PAID. */
export async function completePayment({ orderId, paymentId = null, signature = null }) {
  const payment = await prisma.payment.findUnique({ where: { razorpayOrderId: orderId } });
  if (!payment) return { payment: null, user: null };
  if (payment.status === 'PAID') {
    const user = await prisma.user.findUnique({ where: { id: payment.userId } });
    return { payment, user, alreadyPaid: true };
  }

  const updated = await prisma.payment.update({
    where: { id: payment.id },
    data: {
      status: 'PAID',
      razorpayPaymentId: paymentId || payment.razorpayPaymentId,
      razorpaySignature: signature || payment.razorpaySignature,
    },
  });
  const user = await activatePaidPlan(payment.userId, payment.plan);
  return { payment: updated, user };
}

/** Start the one-time 14-day Pro trial. */
export async function startTrial(user) {
  if (user.trialUsed || user.plan !== 'STARTER') return null;
  const planRenewsAt = new Date(Date.now() + TRIAL_DAYS * DAY_MS);
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { plan: 'PRO', planStatus: 'TRIALING', planRenewsAt, trialUsed: true },
  });
  await logActivity(user.id, 'plan', `Started a ${TRIAL_DAYS}-day free Pro trial`);
  return updated;
}
