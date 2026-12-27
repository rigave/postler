import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { prisma } from './prisma.js';
import { ApiError, ah } from './errors.js';
import { resolvePlan } from './plans.js';

export function signToken(user) {
  return jwt.sign({ sub: user.id }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
}

/** Requires a valid `Authorization: Bearer <jwt>` header. Sets req.user. */
export const requireAuth = ah(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : null;
  if (!token) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Please sign in to continue.');
  }

  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch {
    throw new ApiError(401, 'UNAUTHORIZED', 'Your session has expired. Please sign in again.');
  }

  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user) {
    throw new ApiError(401, 'UNAUTHORIZED', 'This account no longer exists.');
  }

  req.user = await resolvePlan(user);
  next();
});
