import crypto from 'node:crypto';
import { Router } from 'express';
import { config, isZernioConfigured } from '../config.js';
import { prisma } from '../lib/prisma.js';
import { ah } from '../lib/errors.js';
import { syncUserAccounts, syncUserPosts } from '../lib/sync.js';
import { verifyZernioSignature } from '../lib/zernio.js';
import { verifyWebhookSignature } from '../lib/razorpay.js';
import { completePayment } from '../lib/billing.js';

const router = Router();

/** Atomically claim a webhook event id. Returns false when already processed. */
async function claimEvent(eventId, type, provider) {
  try {
    await prisma.webhookEvent.create({ data: { eventId, type, provider } });
    return true;
  } catch (error) {
    if (error?.code === 'P2002') return false;
    throw error;
  }
}

async function releaseEvent(eventId) {
  await prisma.webhookEvent.delete({ where: { eventId } }).catch(() => {});
}

/* ───────────────────────────── Zernio ───────────────────────────── */

async function resolveZernioUser(object = {}) {
  if (object.profileId) {
    const byProfile = await prisma.user.findUnique({ where: { zernioProfileId: String(object.profileId) } });
    if (byProfile) return byProfile;
  }
  if (object.id) {
    const account = await prisma.socialAccount.findUnique({
      where: { zernioAccountId: String(object.id) },
      include: { user: true },
    });
    if (account?.user) return account.user;

    const post = await prisma.post.findUnique({
      where: { zernioPostId: String(object.id) },
      include: { user: true },
    });
    if (post?.user) return post.user;
  }
  return null;
}

router.post(
  '/zernio',
  ah(async (req, res) => {
    const rawBody = req.rawBody || Buffer.from(JSON.stringify(req.body || {}));
    const body = req.body || {};

    let secret = process.env.ZERNIO_WEBHOOK_SECRET || '';
    if (!secret) {
      const stored = await prisma.appSetting.findUnique({ where: { key: 'zernio_webhook_secret' } });
      secret = stored?.value || '';
    }
    if (!secret) {
      return res.status(503).json({ success: false, error: { code: 'WEBHOOK_NOT_CONFIGURED', message: 'Zernio webhook secret is not configured.' } });
    }

    const valid = verifyZernioSignature(rawBody, req.headers, secret);
    if (!valid) {
      return res.status(401).json({ success: false, error: { code: 'INVALID_SIGNATURE', message: 'Invalid webhook signature.' } });
    }

    const type = String(body.type || 'unknown');
    const eventId = String(req.headers['webhook-id'] || body.id || crypto.createHash('sha1').update(rawBody).digest('hex'));

    if (!(await claimEvent(eventId, type, 'zernio'))) {
      return res.json({ success: true, duplicate: true });
    }

    // Test pings only verify the endpoint and signature.
    if (body.test === true || type === 'webhook.test') {
      return res.json({ success: true, received: true });
    }

    try {
      const object = body.data?.object || {};
      const user = await resolveZernioUser(object);
      if (!user) {
        console.warn(`[webhook:zernio] ${type}: no matching Postler user for event ${eventId}`);
        return res.json({ success: true, ignored: true });
      }

      if (!isZernioConfigured()) {
        console.warn(`[webhook:zernio] ${type}: ZERNIO_API_KEY missing, cannot reconcile event ${eventId}`);
        return res.json({ success: true, ignored: true });
      }

      let result;
      if (type.startsWith('account.')) {
        result = await syncUserAccounts(user, { force: true });
      } else if (type.startsWith('post.')) {
        result = await syncUserPosts(user, { force: true });
      } else {
        return res.json({ success: true, ignored: true });
      }

      if (result && result.error) {
        // Let Zernio retry with backoff: release the dedupe key so the retry is processed.
        await releaseEvent(eventId);
        return res.status(500).json({ success: false, error: { code: 'SYNC_FAILED', message: 'Could not reconcile event. Please retry.' } });
      }

      return res.json({ success: true, received: true, type });
    } catch (error) {
      await releaseEvent(eventId).catch(() => {});
      console.error(`[webhook:zernio] ${type} failed:`, error);
      return res.status(500).json({ success: false, error: { code: 'WEBHOOK_PROCESSING_FAILED', message: 'Webhook processing failed.' } });
    }
  }),
);

/* ──────────────────────────── Razorpay ──────────────────────────── */

router.post(
  '/razorpay',
  ah(async (req, res) => {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
    if (!secret) {
      return res.status(503).json({ success: false, error: { code: 'WEBHOOK_NOT_CONFIGURED', message: 'Razorpay webhook secret is not configured.' } });
    }

    const rawBody = req.rawBody || Buffer.from(JSON.stringify(req.body || {}));
    const signature = req.headers['x-razorpay-signature'];
    if (!verifyWebhookSignature(rawBody, signature)) {
      return res.status(401).json({ success: false, error: { code: 'INVALID_SIGNATURE', message: 'Invalid webhook signature.' } });
    }

    const body = req.body || {};
    const event = String(body.event || 'unknown');
    const paymentEntity = body.payload?.payment?.entity || {};
    const entityKey = paymentEntity.id || paymentEntity.order_id || crypto.createHash('sha1').update(rawBody).digest('hex');
    const eventId = String(req.headers['x-razorpay-event-id'] || body.id || `${event}:${entityKey}`);

    if (!(await claimEvent(eventId, event, 'razorpay'))) {
      return res.json({ success: true, duplicate: true });
    }

    try {
      if (event === 'payment.captured' || event === 'order.paid') {
        const orderId = paymentEntity.order_id;
        const payment = orderId ? await prisma.payment.findUnique({ where: { razorpayOrderId: orderId } }) : null;
        if (!payment) {
          console.warn(`[webhook:razorpay] ${event}: no local payment for order ${orderId || 'n/a'}`);
        } else if (paymentEntity.amount && Number(paymentEntity.amount) !== payment.amount) {
          console.warn(`[webhook:razorpay] ${event}: amount mismatch for order ${orderId}`);
        } else {
          await completePayment({ orderId, paymentId: paymentEntity.id || null, signature: null });
        }
      } else if (event === 'payment.failed') {
        const orderId = paymentEntity.order_id;
        if (orderId) {
          await prisma.payment.updateMany({
            where: { razorpayOrderId: orderId, status: 'CREATED' },
            data: { status: 'FAILED' },
          });
        }
      }
      return res.json({ success: true, received: true });
    } catch (error) {
      await releaseEvent(eventId);
      console.error(`[webhook:razorpay] ${event} failed:`, error);
      return res.status(500).json({ success: false, error: { code: 'WEBHOOK_PROCESSING_FAILED', message: 'Webhook processing failed.' } });
    }
  }),
);

export default router;
