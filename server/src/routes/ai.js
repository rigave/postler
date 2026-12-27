import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { ApiError, ah, parse } from '../lib/errors.js';
import { requireAuth } from '../lib/auth.js';
import { getUsage } from '../lib/plans.js';
import { logActivity } from '../lib/activity.js';
import { TONES, buildImageUrl, generateCaption, suggestHashtags } from '../lib/ai.js';

const router = Router();
router.use(requireAuth);

const generateSchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(3, 'Tell Postler what your post should be about.')
    .max(1000, 'Keep your idea under 1,000 characters.'),
  tone: z.enum(TONES).optional().default('professional'),
  includeImage: z.boolean().optional().default(false),
});

const hashtagSchema = z.object({
  topic: z.string().trim().min(2, 'Enter a topic to get hashtag suggestions.').max(500),
  count: z.number().int().min(1).max(10).optional().default(5),
});

export function shapeGeneration(generation) {
  return {
    id: generation.id,
    prompt: generation.prompt,
    tone: generation.tone,
    caption: generation.caption,
    hashtags: Array.isArray(generation.hashtags) ? generation.hashtags : [],
    imageUrl: generation.imageUrl || null,
    imagePrompt: generation.imagePrompt || null,
    provider: generation.provider,
    createdAt: generation.createdAt,
  };
}

router.post(
  '/generate',
  ah(async (req, res) => {
    const { prompt, tone, includeImage } = parse(generateSchema, req.body);

    const usage = await getUsage(req.user);
    if (usage.limits.aiCredits !== null && usage.aiUsed >= usage.limits.aiCredits) {
      throw new ApiError(
        403,
        'PLAN_LIMIT',
        `You've used all ${usage.limits.aiCredits} AI credits on the Starter plan this month. Upgrade to Pro for 200 generations a month.`,
      );
    }

    const result = await generateCaption({ prompt, tone });
    const seed = Date.now() % 1000000;
    const imageUrl = includeImage ? buildImageUrl(result.imagePrompt, seed) : null;

    const generation = await prisma.generation.create({
      data: {
        userId: req.user.id,
        prompt,
        tone,
        caption: result.caption,
        hashtags: result.hashtags,
        imageUrl,
        imagePrompt: includeImage ? result.imagePrompt : null,
        provider: result.provider,
      },
    });

    await logActivity(req.user.id, 'ai', `Generated a ${tone} caption with AI`);

    const nextUsage = await getUsage(req.user);
    res.status(201).json({
      success: true,
      generation: shapeGeneration(generation),
      usage: {
        aiUsed: nextUsage.aiUsed,
        aiLimit: nextUsage.limits.aiCredits,
        aiRemaining: nextUsage.limits.aiCredits === null ? null : Math.max(0, nextUsage.limits.aiCredits - nextUsage.aiUsed),
      },
    });
  }),
);

router.get(
  '/generations',
  ah(async (req, res) => {
    const take = Math.min(30, Math.max(1, Number(req.query.limit) || 12));
    const [generations, total] = await Promise.all([
      prisma.generation.findMany({
        where: { userId: req.user.id },
        orderBy: { createdAt: 'desc' },
        take,
      }),
      prisma.generation.count({ where: { userId: req.user.id } }),
    ]);

    res.json({
      success: true,
      generations: generations.map(shapeGeneration),
      total,
    });
  }),
);

router.delete(
  '/generations/:id',
  ah(async (req, res) => {
    const generation = await prisma.generation.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!generation) throw new ApiError(404, 'GENERATION_NOT_FOUND', 'That generation could not be found.');
    await prisma.generation.delete({ where: { id: generation.id } });
    res.json({ success: true });
  }),
);

router.post(
  '/hashtags',
  ah(async (req, res) => {
    const { topic, count } = parse(hashtagSchema, req.body);
    res.json({ success: true, hashtags: suggestHashtags(topic, count) });
  }),
);

export default router;
