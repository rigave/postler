import { ApiError } from '../lib/errors.js';
import { config } from '../config.js';

export function notFound(req, _res, next) {
  next(new ApiError(404, 'NOT_FOUND', `No API route matches ${req.method} ${req.originalUrl}.`));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(error, req, res, _next) {
  if (res.headersSent) return;

  if (error instanceof ApiError) {
    const payload = { success: false, error: { code: error.code, message: error.message } };
    if (error.details !== undefined) payload.error.details = error.details;
    return res.status(error.status).json(payload);
  }

  if (error?.type === 'entity.parse.failed' || (error instanceof SyntaxError && error.status === 400 && 'body' in error)) {
    return res.status(400).json({ success: false, error: { code: 'INVALID_JSON', message: 'The request body is not valid JSON.' } });
  }

  if (error?.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ success: false, error: { code: 'FILE_TOO_LARGE', message: 'That file is too large. Please upload a file under 50 MB.' } });
  }

  const prismaCode = error?.code || error?.errorCode;
  if (error?.name === 'PrismaClientInitializationError') {
    return res.status(503).json({
      success: false,
      error: {
        code: 'DATABASE_UNAVAILABLE',
        message: 'The database is not ready. Check DATABASE_URL and run `npx prisma migrate deploy` on the server.',
      },
    });
  }
  if (prismaCode === 'P2002') {
    return res.status(409).json({ success: false, error: { code: 'DUPLICATE', message: 'That record already exists.' } });
  }
  if (prismaCode === 'P2025') {
    return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'That record could not be found.' } });
  }
  if (['P1001', 'P1000', 'P1002', 'P1003', 'P1008', 'P1010', 'P1017', 'P2021', 'P2022'].includes(prismaCode)) {
    return res.status(503).json({
      success: false,
      error: {
        code: 'DATABASE_UNAVAILABLE',
        message: 'The database is not ready. Check DATABASE_URL and run `npx prisma migrate deploy` on the server.',
      },
    });
  }

  console.error(`[error] ${req.method} ${req.originalUrl}:`, error);
  return res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: config.isProd ? 'Something went wrong on our side. Please try again.' : error.message || 'Internal server error.',
    },
  });
}
