import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { ApiError, ah, parse } from '../lib/errors.js';
import { requireAuth } from '../lib/auth.js';
import { getUsage } from '../lib/plans.js';
import { logActivity } from '../lib/activity.js';
import { PLATFORMS, joinPlatformNames, mapZernioStatus, platformLabel, syncUserPosts, withArticle } from '../lib/sync.js';
import {
  createZernioPost,
  deleteZernioPost,
  isZernioConfigured,
  toApiError,
  uploadMediaToZernio,
  ZernioError,
} from '../lib/zernio.js';

const router = Router();
router.use(requireAuth);

export const PLATFORM_CHAR_LIMITS = {
  twitter: 280,
  linkedin: 3000,
  instagram: 2200,
  facebook: 63206,
};

const mediaItemSchema = z.object({
  url: z.string().url('Media must be a valid URL.'),
  type: z.enum(['image', 'video']).default('image'),
});

const createPostSchema = z.object({
  content: z.string().max(10000, 'Post content is too long.').optional().default(''),
  platforms: z
    .array(z.enum(PLATFORMS))
    .min(1, 'Choose at least one platform for this post.')
    .max(PLATFORMS.length),
  mediaItems: z.array(mediaItemSchema).max(10, 'You can attach up to 10 media files.').optional().default([]),
  accountIds: z.record(z.string()).optional(),
  scheduledFor: z.string().optional(),
  timezone: z.string().max(64).optional(),
  publishNow: z.boolean().optional().default(false),
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (/^(image|video)\//i.test(file.mimetype)) return cb(null, true);
    return cb(new ApiError(400, 'UNSUPPORTED_FILE', 'Only image and video files can be uploaded.'));
  },
});

export function shapePost(post) {
  return {
    id: post.id,
    content: post.content,
    platforms: post.platforms || [],
    mediaUrls: post.mediaUrls || [],
    status: post.status,
    scheduledFor: post.scheduledFor,
    publishedAt: post.publishedAt,
    timezone: post.timezone,
    error: post.error,
    createdAt: post.createdAt,
  };
}

function scheduleSync(user, publishNow) {
  if (!publishNow) return;
  for (const delay of [5000, 18000, 45000]) {
    const timer = setTimeout(() => {
      syncUserPosts(user, { force: true }).catch(() => {});
    }, delay);
    timer.unref?.();
  }
}

async function statusCounts(userId) {
  const [upcoming, published, failed, partial, drafts] = await Promise.all([
    prisma.post.count({ where: { userId, status: 'SCHEDULED' } }),
    prisma.post.count({ where: { userId, status: 'PUBLISHED' } }),
    prisma.post.count({ where: { userId, status: 'FAILED' } }),
    prisma.post.count({ where: { userId, status: 'PARTIAL' } }),
    prisma.post.count({ where: { userId, status: 'DRAFT' } }),
  ]);
  return { upcoming, published, failed, partial, drafts };
}

/* ───────────────────────────── List posts ───────────────────────────── */

router.get(
  '/',
  ah(async (req, res) => {
    await syncUserPosts(req.user).catch(() => {});

    const posts = await prisma.post.findMany({
      where: { userId: req.user.id },
      orderBy: [{ scheduledFor: 'desc' }, { createdAt: 'desc' }],
      take: 150,
    });
    res.json({
      success: true,
      posts: posts.map(shapePost),
      counts: await statusCounts(req.user.id),
    });
  }),
);

/* ──────────────────────────── Upload media ──────────────────────────── */

router.post(
  '/media/upload',
  upload.single('file'),
  ah(async (req, res) => {
    if (!req.file) throw new ApiError(400, 'NO_FILE', 'Choose an image or video to upload.');
    if (!isZernioConfigured()) {
      throw new ApiError(
        503,
        'ZERNIO_NOT_CONFIGURED',
        'Media uploads need Zernio. Add ZERNIO_API_KEY on the server to attach images and videos.',
      );
    }

    try {
      const media = await uploadMediaToZernio({
        buffer: req.file.buffer,
        mimetype: req.file.mimetype,
        originalname: req.file.originalname,
        size: req.file.size,
      });
      res.status(201).json({ success: true, media });
    } catch (error) {
      const apiError = toApiError(error);
      throw apiError instanceof ApiError
        ? apiError
        : new ApiError(502, 'MEDIA_UPLOAD_FAILED', 'Could not upload that file. Please try again.');
    }
  }),
);

/* ──────────────────────────── Create a post ─────────────────────────── */

router.post(
  '/',
  ah(async (req, res) => {
    const body = parse(createPostSchema, req.body);
    const platforms = [...new Set(body.platforms)];
    const content = body.content.trim();
    const mediaItems = body.mediaItems;

    if (!content && mediaItems.length === 0) {
      throw new ApiError(422, 'EMPTY_POST', 'Write something or attach an image or video to schedule this post.');
    }

    const smallestLimit = Math.min(...platforms.map((p) => PLATFORM_CHAR_LIMITS[p] || 10000));
    if (content.length > smallestLimit) {
      const limiting = platforms.reduce((min, p) =>
        (PLATFORM_CHAR_LIMITS[p] || 10000) < (PLATFORM_CHAR_LIMITS[min] || 10000) ? p : min,
      );
      throw new ApiError(
        422,
        'CONTENT_TOO_LONG',
        `${platformLabel(limiting)} posts can be at most ${smallestLimit.toLocaleString()} characters. Shorten your post to continue.`,
      );
    }

    if (platforms.includes('instagram') && mediaItems.length === 0) {
      throw new ApiError(422, 'INSTAGRAM_MEDIA_REQUIRED', 'Instagram posts need at least one image or video. Attach media to continue.');
    }

    const publishNow = Boolean(body.publishNow);
    let scheduledFor = new Date();
    if (!publishNow) {
      if (!body.scheduledFor) {
        throw new ApiError(422, 'SCHEDULE_REQUIRED', 'Pick a date and time to schedule this post.');
      }
      scheduledFor = new Date(body.scheduledFor);
      if (Number.isNaN(scheduledFor.getTime())) {
        throw new ApiError(422, 'INVALID_SCHEDULE', 'That date and time is not valid.');
      }
      if (scheduledFor.getTime() <= Date.now()) {
        throw new ApiError(422, 'SCHEDULE_IN_PAST', 'Pick a date and time in the future to schedule this post.');
      }
    }

    const usage = await getUsage(req.user);
    if (usage.limits.scheduledPerMonth !== null && usage.scheduledThisMonth >= usage.limits.scheduledPerMonth) {
      throw new ApiError(
        403,
        'PLAN_LIMIT',
        `You've used all ${usage.limits.scheduledPerMonth} scheduled posts on the Starter plan this month. Upgrade to Pro for unlimited scheduling.`,
      );
    }

    if (!isZernioConfigured()) {
      throw new ApiError(
        503,
        'ZERNIO_NOT_CONFIGURED',
        'Publishing is not configured yet. Add ZERNIO_API_KEY on the server to schedule and publish posts.',
      );
    }

    const connected = await prisma.socialAccount.findMany({
      where: { userId: req.user.id, status: 'connected', isActive: true },
    });

    const targets = [];
    for (const platform of platforms) {
      const candidates = connected.filter((account) => account.platform === platform);
      const requested = body.accountIds?.[platform];
      const account = requested ? candidates.find((a) => a.id === requested) : candidates[0];
      if (!account) {
        throw new ApiError(
          422,
          'ACCOUNT_NOT_CONNECTED',
          requested
            ? `The selected ${platformLabel(platform)} account is not connected anymore. Reconnect it or choose another account.`
            : `Connect ${withArticle(platformLabel(platform))} account before scheduling a post to it.`,
          { platform },
        );
      }
      targets.push({ platform, accountId: account.zernioAccountId });
    }

    try {
      const result = await createZernioPost({
        content,
        platforms: targets,
        mediaItems: mediaItems.map((item) => ({ type: item.type, url: item.url })),
        scheduledFor: scheduledFor.toISOString(),
        publishNow,
      });

      const raw = result?.data ?? result;
      const remote = raw?.post ?? raw;
      if (!remote?.id) {
        throw new ApiError(502, 'ZERNIO_BAD_RESPONSE', 'Zernio did not confirm the post. Please check your scheduler and try again.');
      }

      const mappedStatus = remote.status ? mapZernioStatus(remote.status) : null;
      const status = publishNow
        ? mappedStatus && mappedStatus !== 'SCHEDULED'
          ? mappedStatus
          : 'PUBLISHING'
        : mappedStatus || 'SCHEDULED';

      const post = await prisma.post.create({
        data: {
          userId: req.user.id,
          zernioPostId: remote.id,
          content,
          platforms,
          mediaUrls: mediaItems,
          status,
          scheduledFor,
          timezone: body.timezone || remote.timezone || 'UTC',
        },
      });

      const names = joinPlatformNames(platforms);
      if (publishNow) {
        await logActivity(req.user.id, 'publishing', `Publishing post now to ${names}`);
        scheduleSync(req.user, true);
      } else {
        await logActivity(req.user.id, 'scheduled', `Scheduled a post to ${names}`);
      }

      res.status(201).json({ success: true, post: shapePost(post) });
    } catch (error) {
      const apiError = error instanceof ApiError ? error : toApiError(error);
      throw apiError instanceof ApiError
        ? apiError
        : new ApiError(502, 'PUBLISH_FAILED', 'Could not schedule that post right now. Please try again.');
    }
  }),
);

/* ───────────────────────────── Cancel a post ────────────────────────── */

router.delete(
  '/:id',
  ah(async (req, res) => {
    const post = await prisma.post.findFirst({ where: { id: req.params.id, userId: req.user.id } });
    if (!post) throw new ApiError(404, 'POST_NOT_FOUND', 'That post could not be found.');

    if (['PUBLISHED', 'PARTIAL', 'PUBLISHING'].includes(post.status)) {
      throw new ApiError(409, 'CANNOT_CANCEL', 'Published or publishing posts can no longer be cancelled.');
    }
    if (post.status === 'CANCELLED') {
      return res.json({ success: true, post: shapePost(post) });
    }

    if (isZernioConfigured() && ['SCHEDULED', 'DRAFT'].includes(post.status)) {
      try {
        await deleteZernioPost(post.zernioPostId);
      } catch (error) {
        if (!(error instanceof ZernioError && error.status === 404)) {
          const apiError = toApiError(error);
          throw apiError instanceof ApiError
            ? apiError
            : new ApiError(502, 'CANCEL_FAILED', 'Could not cancel that post right now. Please try again.');
        }
      }
    }

    const updated = await prisma.post.update({
      where: { id: post.id },
      data: { status: 'CANCELLED', error: null },
    });
    await logActivity(req.user.id, 'cancelled', 'Cancelled a scheduled post');
    res.json({ success: true, post: shapePost(updated) });
  }),
);

export default router;
