import crypto from 'node:crypto';
import { config, isRazorpayConfigured } from '../config.js';
import { ApiError } from './errors.js';

const RAZORPAY_API = 'https://api.razorpay.com/v1';

export const PAID_PLANS = ['PRO', 'AGENCY'];

export const PLAN_PRICING = {
  STARTER: { id: 'STARTER', name: 'Starter', price: 0, amount: 0, currency: config.razorpay.currency, tagline: 'For getting started' },
  PRO: {
    id: 'PRO',
    name: 'Pro',
    price: 29,
    amount: Number(process.env.RAZORPAY_PRO_AMOUNT || 2900),
    currency: config.razorpay.currency,
    tagline: 'For growing creators & brands',
  },
  AGENCY: {
    id: 'AGENCY',
    name: 'Agency',
    price: 79,
    amount: Number(process.env.RAZORPAY_AGENCY_AMOUNT || 7900),
    currency: config.razorpay.currency,
    tagline: 'For teams & agencies',
  },
};

export function requireRazorpay() {
  if (!isRazorpayConfigured()) {
    throw new ApiError(
      503,
      'RAZORPAY_NOT_CONFIGURED',
      'Payments are not configured yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET on the server to accept upgrades.',
    );
  }
}

/** Create a Razorpay order using the Orders API (Basic auth). */
export async function createRazorpayOrder({ amount, currency, receipt, notes }) {
  requireRazorpay();
  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');

  let response;
  try {
    response = await fetch(`${RAZORPAY_API}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Basic ${auth}` },
      body: JSON.stringify({ amount, currency, receipt, notes }),
      signal: AbortSignal.timeout(15000),
    });
  } catch (error) {
    throw new ApiError(502, 'RAZORPAY_UNREACHABLE', `Could not reach Razorpay (${error.message}). Please try again.`);
  }

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.id) {
    const message = data?.error?.description || 'Razorpay could not create the order.';
    console.error(`[razorpay:create-order] ${response.status} ${message}`);
    throw new ApiError(502, 'RAZORPAY_ORDER_FAILED', message);
  }
  return data;
}

function safeEqualHex(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

/** Checkout handler signature: HMAC-SHA256(order_id + "|" + payment_id, key_secret). */
export function verifyPaymentSignature({ orderId, paymentId, signature }) {
  const secret = process.env.RAZORPAY_KEY_SECRET || '';
  const expected = crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
  return safeEqualHex(expected, signature);
}

/** Webhook signature: HMAC-SHA256(raw body, webhook secret). */
export function verifyWebhookSignature(rawBody, signature) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
  if (!secret || !signature) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  return safeEqualHex(expected, signature);
}
