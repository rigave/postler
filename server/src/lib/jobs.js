import { prisma } from './prisma.js';
import { isZernioConfigured } from './zernio.js';
import { syncUserPosts } from './sync.js';

// Zernio owns the actual scheduled publishing queue. This lightweight in-process
// reconciler simply pulls fresh statuses for posts that are due (or publishing)
// so the dashboard stays correct even if a webhook delivery is delayed.
// It is safe to run on every Render instance: syncing is idempotent.

let timer = null;
let running = false;

export async function runSchedulerTick() {
  if (running || !isZernioConfigured()) return { skipped: true };
  running = true;
  try {
    const now = Date.now();
    const due = await prisma.post.findMany({
      where: {
        OR: [
          { status: 'PUBLISHING' },
          { status: 'SCHEDULED', scheduledFor: { lte: new Date(now + 30 * 1000) } },
        ],
      },
      select: { userId: true },
      distinct: ['userId'],
      take: 50,
    });

    for (const { userId } of due) {
      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (user?.zernioProfileId) {
        await syncUserPosts(user, { force: true });
      }
    }
    return { checked: due.length };
  } catch (error) {
    console.error('[scheduler] tick failed:', error.message);
    return { error: error.message };
  } finally {
    running = false;
  }
}

export function startScheduler() {
  if (timer) return timer;
  const intervalMs = Math.max(15000, Number(process.env.SYNC_INTERVAL_MS) || 60000);
  timer = setInterval(() => {
    runSchedulerTick().catch(() => {});
  }, intervalMs);
  timer.unref?.();
  console.log(`[scheduler] status reconciler started (every ${Math.round(intervalMs / 1000)}s)`);
  return timer;
}

export function stopScheduler() {
  if (timer) clearInterval(timer);
  timer = null;
}
