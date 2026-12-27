import crypto from 'node:crypto';
import { config, isZernioConfigured } from '../config.js';
import { prisma } from './prisma.js';
import { ApiError } from './errors.js';

export class ZernioError extends Error {
  constructor(message, status = 502, code = 'zernio_error', details = undefined, retryable = false) {
    super(message);
    this.name = 'ZernioError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.retryable = retryable;
  }
}

function requireKey() {
  const key = process.env.ZERNIO_API_KEY;
  if (!key) {
    throw new ApiError(
      503,
      'ZERNIO_NOT_CONFIGURED',
      'Social publishing is not configured yet. Add ZERNIO_API_KEY on the server to connect accounts and publish posts.',
    );
  }
  return key;
}

/**
 * Low level Zernio API v2 client.
 * Docs: https://docs.zernio.com (base URL https://api.zernio.com/v2, Bearer API key).
 */
export async function zernioFetch(path, { method = 'GET', body, idempotencyKey, headers = {} } = {}) {
  const key = requireKey();
  const url = `${(process.env.ZERNIO_API_BASE || config.zernio.baseUrl).replace(/\/+$/, '')}${path}`;
  const finalHeaders = {
    Authorization: `Bearer ${key}`,
    Accept: 'application/json',
    ...headers,
  };
  if (idempotencyKey) finalHeaders['Idempotency-Key'] = idempotencyKey;

  let payload;
  if (body !== undefined) {
    finalHeaders['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(url, { method, headers: finalHeaders, body: payload });
  } catch (error) {
    throw new ZernioError(`Could not reach Zernio (${error.message})`, 502, 'zernio_unreachable', undefined, true);
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { raw: text };
    }
  }

  if (!response.ok) {
    const err = data?.error || {};
    throw new ZernioError(
      err.message || `Zernio request failed with status ${response.status}`,
      response.status,
      err.code || 'zernio_error',
      err.details,
      Boolean(err.retryable),
    );
  }

  return data;
}

/** Translate Zernio failures into user-facing API errors. */
export function toApiError(error) {
  if (error instanceof ApiError) return error;
  if (!(error instanceof ZernioError)) return error;

  const { status, code, message } = error;
  if (status === 401) {
    return new ApiError(502, 'ZERNIO_AUTH_FAILED', 'Zernio rejected the server API key. Check ZERNIO_API_KEY.');
  }
  if (status === 402 || code === 'payment_required') {
    return new ApiError(
      402,
      'ZERNIO_PAYMENT_REQUIRED',
      'Your Zernio workspace is paused or needs a payment method. Add one in the Zernio dashboard, then try again.',
    );
  }
  if (status === 403) {
    return new ApiError(403, code || 'ZERNIO_FORBIDDEN', message || 'Zernio refused this request for the current plan.');
  }
  if (status === 429) {
    return new ApiError(429, 'RATE_LIMITED', 'Zernio is rate limiting requests right now. Please try again in a moment.');
  }
  if (status === 409 && code === 'duplicate_content') {
    return new ApiError(409, 'DUPLICATE_CONTENT', 'This exact post was already published to one of these accounts in the last 24 hours.');
  }
  if (status === 404) {
    return new ApiError(404, code || 'NOT_FOUND', 'Zernio could not find that resource.');
  }
  if (status === 400 || status === 422) {
    return new ApiError(422, code || 'ZERNIO_INVALID_REQUEST', message || 'Zernio refused the request.');
  }
  return new ApiError(502, code || 'ZERNIO_ERROR', message || 'Zernio request failed. Please try again.');
}

function logZernioError(scope, error) {
  if (error instanceof ZernioError) {
    console.error(`[zernio:${scope}] ${error.status} ${error.code}: ${error.message}`);
  } else {
    console.error(`[zernio:${scope}]`, error);
  }
}

/* ───────────────────────────── Profiles ───────────────────────────── */

export async function ensureZernioProfile(user) {
  requireKey();
  if (user.zernioProfileId) return user.zernioProfileId;

  const name = `${user.name} · ${user.id.slice(-6)}`;
  try {
    const profile = await zernioFetch('/profiles', {
      method: 'POST',
      idempotencyKey: crypto.randomUUID(),
      body: { name, externalId: user.id },
    });
    await prisma.user.update({ where: { id: user.id }, data: { zernioProfileId: profile.id } });
    return profile.id;
  } catch (error) {
    if (error instanceof ZernioError && error.code === 'profile_external_id_conflict') {
      let profileId = error.details?.existingProfileId;
      if (!profileId) {
        const found = await zernioFetch(`/profiles?externalId=${encodeURIComponent(user.id)}`);
        const list = Array.isArray(found) ? found : found?.data || found?.profiles || [];
        profileId = list[0]?.id;
      }
      if (profileId) {
        await prisma.user.update({ where: { id: user.id }, data: { zernioProfileId: profileId } });
        return profileId;
      }
    }
    logZernioError('profile', error);
    throw error;
  }
}

/* ───────────────────────────── Accounts ───────────────────────────── */

export async function listZernioAccounts(profileId) {
  const params = new URLSearchParams({ profileId, limit: '100' });
  const data = await zernioFetch(`/accounts?${params.toString()}`);
  return Array.isArray(data?.data) ? data.data : [];
}

export async function createZernioConnection(profileId, platform, redirectUrl) {
  const body = {
    platform,
    profileId,
    welcome: true,
    brandName: 'Postler',
    primaryColor: '#FF3B4F',
    ...(redirectUrl ? { redirectUrl } : {}),
  };
  const result = await zernioFetch('/connections', { method: 'POST', body });
  return result?.data ?? result;
}

export async function deleteZernioAccount(accountId) {
  return zernioFetch(`/accounts/${encodeURIComponent(accountId)}`, { method: 'DELETE' });
}

/* ─────────────────────────────── Media ────────────────────────────── */

const MIME_BY_EXT = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  mp4: 'video/mp4',
  m4v: 'video/x-m4v',
  mov: 'video/quicktime',
  webm: 'video/webm',
  mpeg: 'video/mpeg',
  mpg: 'video/mpeg',
  avi: 'video/avi',
};

export function normalizeMediaType(mimetype = '', filename = '') {
  const ext = String(filename).toLowerCase().split('.').pop();
  const fromExt = MIME_BY_EXT[ext];
  if (fromExt) return fromExt;
  if (mimetype === 'image/jpg') return 'image/jpeg';
  if (MIME_BY_EXT[mimetype]) return MIME_BY_EXT[mimetype];
  return null;
}

/**
 * Uploads a file buffer to Zernio media storage using the presigned flow
 * (works up to 5 GB and never needs local disk). Returns a mediaItems entry.
 */
export async function uploadMediaToZernio({ buffer, mimetype, originalname, size }) {
  const contentType = normalizeMediaType(mimetype, originalname);
  if (!contentType) {
    throw new ApiError(400, 'UNSUPPORTED_MEDIA', 'Please upload a JPG, PNG, WEBP, GIF, MP4, MOV or WEBM file.');
  }

  const started = await zernioFetch('/media/uploads', {
    method: 'POST',
    idempotencyKey: crypto.randomUUID(),
    body: {
      filename: originalname || `upload-${Date.now()}`,
      contentType,
      size: size || buffer.length,
    },
  });

  const put = await fetch(started.uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': contentType },
    body: buffer,
  });
  if (!put.ok) {
    throw new ZernioError(`Media storage refused the upload (${put.status})`, 502, 'media_upload_failed');
  }

  await zernioFetch(`/media/uploads/${encodeURIComponent(started.id)}/complete`, {
    method: 'POST',
    idempotencyKey: crypto.randomUUID(),
    body: {},
  });

  return {
    type: contentType.startsWith('video/') ? 'video' : 'image',
    url: started.url,
    mimeType: contentType,
    filename: originalname || undefined,
    size: size || buffer.length,
  };
}

/* ─────────────────────────────── Posts ────────────────────────────── */

export async function createZernioPost({ content, platforms, mediaItems, scheduledFor, publishNow }) {
  const body = {
    platforms,
    ...(content ? { content } : {}),
    ...(mediaItems?.length ? { mediaItems } : {}),
    ...(publishNow ? { publishNow: true } : { scheduledFor }),
  };
  return zernioFetch('/posts', {
    method: 'POST',
    idempotencyKey: crypto.randomUUID(),
    body,
  });
}

export async function listZernioPosts(profileId, { limit = 100 } = {}) {
  const params = new URLSearchParams({ profileId, limit: String(limit) });
  const data = await zernioFetch(`/posts?${params.toString()}`);
  return Array.isArray(data?.data) ? data.data : [];
}

export async function getZernioPost(postId) {
  return zernioFetch(`/posts/${encodeURIComponent(postId)}`);
}

export async function deleteZernioPost(postId) {
  return zernioFetch(`/posts/${encodeURIComponent(postId)}`, { method: 'DELETE' });
}

export async function retryZernioPost(postId) {
  return zernioFetch(`/posts/${encodeURIComponent(postId)}/retries`, { method: 'POST' });
}

/** Register the v2 webhook once so post/account events arrive in real time. */
export async function ensureZernioWebhook() {
  const url = process.env.ZERNIO_WEBHOOK_URL;
  if (!process.env.ZERNIO_API_KEY || !url) return null;

  try {
    const registered = await prisma.appSetting.findUnique({ where: { key: 'zernio_webhook_id' } });
    if (registered?.value) return registered.value;

    const result = await zernioFetch('/webhooks', {
      method: 'POST',
      idempotencyKey: crypto.randomUUID(),
      body: {
        name: 'Postler backend',
        url,
        events: ['account.connected', 'account.disconnected', 'post.published', 'post.failed', 'post.partial'],
        ...(process.env.ZERNIO_WEBHOOK_SECRET ? { secret: process.env.ZERNIO_WEBHOOK_SECRET } : {}),
      },
    });

    if (result?.id) {
      await prisma.appSetting.upsert({
        where: { key: 'zernio_webhook_id' },
        update: { value: result.id },
        create: { key: 'zernio_webhook_id', value: result.id },
      });
    }
    if (result?.secret) {
      await prisma.appSetting.upsert({
        where: { key: 'zernio_webhook_secret' },
        update: { value: result.secret },
        create: { key: 'zernio_webhook_secret', value: result.secret },
      });
    }
    console.log(`[zernio] Webhook registered (${result?.id || 'unknown id'}) → ${url}`);
    return result?.id || null;
  } catch (error) {
    logZernioError('webhook-register', error);
    return null;
  }
}

/**
 * Verify a Zernio webhook delivery.
 * Supports v2 (Standard Webhooks headers + whsec_ secret) and legacy v1 (X-Zernio-Signature).
 */
export function verifyZernioSignature(rawBody, headers, secret) {
  if (!secret) return false;
  const bodyBuffer = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(rawBody || '');

  const webhookId = headers['webhook-id'];
  const timestamp = headers['webhook-timestamp'];
  const signature = headers['webhook-signature'];

  if (webhookId && timestamp && signature) {
    const timestampNumber = Number(timestamp);
    if (!Number.isFinite(timestampNumber) || Math.abs(Date.now() / 1000 - timestampNumber) > 300) return false;

    const key = secret.startsWith('whsec_') ? Buffer.from(secret.slice(6), 'base64') : Buffer.from(secret, 'utf8');
    const expected = crypto
      .createHmac('sha256', key)
      .update(`${webhookId}.${timestamp}.`)
      .update(bodyBuffer)
      .digest();

    return String(signature)
      .split(' ')
      .some((part) => {
        if (!part.startsWith('v1,')) return false;
        const received = Buffer.from(part.slice(3), 'base64');
        return received.length === expected.length && crypto.timingSafeEqual(received, expected);
      });
  }

  // Legacy v1: hex HMAC-SHA256 of the raw body
  const legacy = headers['x-zernio-signature'];
  if (legacy) {
    const expectedHex = crypto.createHmac('sha256', secret).update(bodyBuffer).digest('hex');
    const a = Buffer.from(String(legacy));
    const b = Buffer.from(expectedHex);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }

  return false;
}

export { isZernioConfigured };
