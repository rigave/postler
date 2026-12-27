import { prisma } from './prisma.js';

/** Record an entry in the user's Recent Activity feed. Never throws. */
export async function logActivity(userId, type, message, meta = undefined) {
  try {
    await prisma.activity.create({
      data: {
        userId,
        type,
        message,
        ...(meta ? { meta } : {}),
      },
    });
  } catch (error) {
    console.error('[activity] failed to log activity:', error.message);
  }
}
