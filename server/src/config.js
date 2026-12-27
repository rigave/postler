import 'dotenv/config';

const isProd = process.env.NODE_ENV === 'production';
const port = Number(process.env.PORT || 5000);

if (isProd && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set in production');
}

export const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd,
  port,
  serverUrl: (process.env.SERVER_URL || `http://localhost:${port}`).replace(/\/+$/, ''),
  clientUrls: (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  jwtSecret: process.env.JWT_SECRET || 'postler-dev-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  zernio: {
    apiKey: process.env.ZERNIO_API_KEY || '',
    baseUrl: (process.env.ZERNIO_API_BASE || 'https://api.zernio.com/v2').replace(/\/+$/, ''),
    webhookUrl: process.env.ZERNIO_WEBHOOK_URL || '',
    webhookSecret: process.env.ZERNIO_WEBHOOK_SECRET || '',
  },
  ai: {
    geminiKey: process.env.GEMINI_API_KEY || '',
    geminiModel: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
    openaiKey: process.env.AI_API_KEY || '',
    openaiBaseUrl: (process.env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, ''),
    openaiModel: process.env.AI_MODEL || 'gpt-4o-mini',
    imageApiUrl: (process.env.IMAGE_API_URL || 'https://image.pollinations.ai/prompt').replace(/\/+$/, ''),
  },
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || '',
    keySecret: process.env.RAZORPAY_KEY_SECRET || '',
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
    currency: (process.env.RAZORPAY_CURRENCY || 'USD').toUpperCase(),
    amounts: {
      PRO: Number(process.env.RAZORPAY_PRO_AMOUNT || 2900),
      AGENCY: Number(process.env.RAZORPAY_AGENCY_AMOUNT || 7900),
    },
  },
};

export const isZernioConfigured = () => Boolean(process.env.ZERNIO_API_KEY);
export const isRazorpayConfigured = () =>
  Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
export const aiProvider = () => {
  if (process.env.GEMINI_API_KEY) return 'gemini';
  if (process.env.AI_API_KEY) return 'openai-compatible';
  return 'template';
};
