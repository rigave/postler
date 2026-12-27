import { Router } from 'express';
import { z } from 'zod';
import { config, isRazorpayConfigured } from '../config.js';
import { prisma } from '../lib/prisma.js';
import { ApiError, ah, parse } from '../lib/errors.js';
import { requireAuth } from '../lib/auth.js';
import { buildPublicUser, getUsage } from '../lib/plans.js';
import { PAID_PLANS, PLAN_PRICING, createRazorpayOrder, verifyPaymentSignature } from '../lib/razorpay.js';
import { completePayment, startTrial } from '../lib/billing.js';

const router = Router();

router.get('/plans', (_req, res) => {
  res.json({
    success: true,
    plans: Object.values(PLAN_PRICING).map(({ id, name, price, amount, currency, tagline }) => ({
      id,
      name,
      price,
      amount,
      currency,
      tagline,
    })),
    currency: config.razorpay.currency,
    razorpayConfigured: isRazorpayConfigured(),
    keyId: isRazorpayConfigured() ? process.env.RAZORPAY_KEY_ID : null,
  });
});

const createOrderSchema = z.object({
  plan: z.enum(PAID_PLANS, { errorMap: () => ({ message: 'Choose the Pro or Agency plan.' }) }),
});

router.post(
  '/create-order',
  requireAuth,
  ah(async (req, res) => {
    const { plan } = parse(createOrderSchema, req.body);
    const pricing = PLAN_PRICING[plan];
    const amount = pricing.amount;
    if (!Number.isInteger(amount) || amount <= 0) {
      throw new ApiError(500, 'INVALID_PLAN_AMOUNT', 'This plan is not priced correctly on the server.');
    }

    const receipt = `postler_${req.user.id.slice(-10)}_${Date.now()}`.slice(0, 40);
    const order = await createRazorpayOrder({
      amount,
      currency: pricing.currency,
      receipt,
      notes: { userId: req.user.id, plan, email: req.user.email, product: 'Postler' },
    });

    const payment = await prisma.payment.create({
      data: {
        userId: req.user.id,
        plan,
        amount,
        currency: pricing.currency,
        razorpayOrderId: order.id,
        status: 'CREATED',
      },
    });

    res.status(201).json({
      success: true,
      order: {
        id: order.id,
        amount: order.amount,
        currency: order.currency,
        receipt: order.receipt,
      },
      paymentId: payment.id,
      keyId: process.env.RAZORPAY_KEY_ID,
      plan,
      prefill: { name: req.user.name, email: req.user.email },
    });
  }),
);

const verifySchema = z.object({
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

router.post(
  '/verify',
  requireAuth,
  ah(async (req, res) => {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = parse(verifySchema, req.body);
    const payment = await prisma.payment.findFirst({
      where: { razorpayOrderId: razorpay_order_id, userId: req.user.id },
    });
    if (!payment) throw new ApiError(404, 'PAYMENT_NOT_FOUND', 'That payment could not be found.');

    const valid = verifyPaymentSignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    });

    if (!valid) {
      await prisma.payment.update({ where: { id: payment.id }, data: { status: 'FAILED' } });
      throw new ApiError(400, 'INVALID_SIGNATURE', 'We could not verify that payment. If money was deducted, contact support.');
    }

    const result = await completePayment({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    });
    if (!result.user) throw new ApiError(404, 'PAYMENT_NOT_FOUND', 'That payment could not be found.');

    res.json({ success: true, user: await buildPublicUser(result.user), plan: result.payment.plan });
  }),
);

router.post(
  '/trial',
  requireAuth,
  ah(async (req, res) => {
    if (req.user.trialUsed || req.user.plan !== 'STARTER') {
      throw new ApiError(409, 'TRIAL_UNAVAILABLE', 'Your free Pro trial is no longer available on this account.');
    }
    const updated = await startTrial(req.user);
    if (!updated) {
      throw new ApiError(409, 'TRIAL_UNAVAILABLE', 'Your free Pro trial is no longer available on this account.');
    }
    res.json({ success: true, user: await buildPublicUser(updated) });
  }),
);

/** Handy for support: current usage against plan limits. */
router.get(
  '/usage',
  requireAuth,
  ah(async (req, res) => {
    const usage = await getUsage(req.user);
    res.json({
      success: true,
      plan: req.user.plan,
      planStatus: req.user.planStatus,
      planRenewsAt: req.user.planRenewsAt,
      usage: {
        scheduledThisMonth: usage.scheduledThisMonth,
        scheduledLimit: usage.limits.scheduledPerMonth,
        aiUsed: usage.aiUsed,
        aiLimit: usage.limits.aiCredits,
        accountsConnected: usage.accountsConnected,
        accountsLimit: usage.limits.accounts,
      },
    });
  }),
);

export default router;
