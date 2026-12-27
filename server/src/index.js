import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { rateLimit } from 'express-rate-limit';
import { config, isRazorpayConfigured, isZernioConfigured, aiProvider } from './config.js';
import { prisma } from './lib/prisma.js';
import { ApiError } from './lib/errors.js';
import { errorHandler, notFound } from './middleware/error.js';
import { ensureZernioWebhook } from './lib/zernio.js';
import { startScheduler, stopScheduler } from './lib/jobs.js';

import authRoutes from './routes/auth.js';
import accountRoutes from './routes/accounts.js';
import postRoutes from './routes/posts.js';
import aiRoutes from './routes/ai.js';
import dashboardRoutes from './routes/dashboard.js';
import paymentRoutes from './routes/payments.js';
import webhookRoutes from './routes/webhooks.js';

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);

/* ───────────────────────────── Security & CORS ──────────────────────────── */

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

const allowedOrigins = new Set([
  ...config.clientUrls,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
]);

app.use(
  cors({
    origin(origin, callback) {
      // Allow server-to-server calls and tools without an Origin header.
      if (!origin) return callback(null, true);
      if (allowedOrigins.has(origin) || config.clientUrls.includes('*')) return callback(null, true);
      // Vercel preview deployments of the configured frontend project.
      try {
        const host = new URL(origin).hostname;
        if (/\.vercel\.app$/i.test(host)) return callback(null, true);
      } catch {
        /* ignore malformed origin */
      }
      return callback(new ApiError(403, 'CORS_BLOCKED', `Origin ${origin} is not allowed. Add it to CLIENT_URL on the server.`));
    },
    credentials: false,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key'],
  }),
);

if (!config.isProd) app.use(morgan('dev'));

// Capture the raw body so webhook signatures can be verified byte-for-byte.
app.use(
  express.json({
    limit: '1mb',
    verify(req, _res, buf) {
      if (buf?.length) req.rawBody = Buffer.from(buf);
    },
  }),
);
app.use(express.urlencoded({ extended: false, limit: '1mb' }));

/* ─────────────────────────────── Rate limits ────────────────────────────── */

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: config.isProd ? 60 : 1000,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many attempts. Please wait a few minutes and try again.' } },
});

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: config.isProd ? 30 : 1000,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'You are generating too quickly. Please wait a moment.' } },
});

/* ───────────────────────────────── Routes ───────────────────────────────── */

app.get('/', (_req, res) => {
  res.json({
    name: 'Postler API',
    description: 'AI-powered social media scheduler by MG World',
    version: '1.0.0',
    health: '/api/health',
  });
});

app.get('/api/health', async (_req, res) => {
  let database = false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    database = true;
  } catch {
    database = false;
  }
  res.json({
    success: true,
    status: 'ok',
    service: 'postler-api',
    time: new Date().toISOString(),
    database,
    features: {
      zernio: isZernioConfigured(),
      razorpay: isRazorpayConfigured(),
      ai: aiProvider(),
      webhook: Boolean(process.env.ZERNIO_WEBHOOK_URL),
    },
  });
});

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/accounts', accountRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/ai', aiLimiter, aiRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/webhooks', webhookRoutes);

app.use(notFound);
app.use(errorHandler);

/* ──────────────────────────────── Bootstrap ─────────────────────────────── */

export { app };

export async function start() {
  const server = app.listen(config.port, () => {
    console.log(`[postler] API listening on http://localhost:${config.port} (${config.nodeEnv})`);
    console.log(
      `[postler] features → zernio:${isZernioConfigured() ? 'on' : 'off'} razorpay:${isRazorpayConfigured() ? 'on' : 'off'} ai:${aiProvider()}`,
    );
  });

  startScheduler();

  // Register the Zernio webhook once (needs DB + public ZERNIO_WEBHOOK_URL).
  if (isZernioConfigured() && config.zernio.webhookUrl) {
    ensureZernioWebhook().catch((error) => console.error('[zernio] webhook bootstrap failed:', error.message));
  }

  const shutdown = async (signal) => {
    console.log(`[postler] ${signal} received, shutting down…`);
    stopScheduler();
    server.close(() => {
      prisma.$disconnect().catch(() => {}).finally(() => process.exit(0));
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  return server;
}

// Only auto-start when run directly (not when imported by tests).
if (process.env.POSTLER_NO_LISTEN !== '1') {
  if (!process.env.DATABASE_URL) {
    console.warn('[postler] DATABASE_URL is not set — API routes that need the database will fail until you add it to server/.env');
  }
  start().catch((error) => {
    console.error('[postler] failed to start:', error);
    process.exit(1);
  });
}
