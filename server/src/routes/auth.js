import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { ApiError, ah, parse } from '../lib/errors.js';
import { requireAuth, signToken } from '../lib/auth.js';
import { buildPublicUser } from '../lib/plans.js';

const router = Router();

const emailSchema = z.string().trim().toLowerCase().email('Enter a valid email address.').max(254);
const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters.')
  .max(72, 'Password must be 72 characters or fewer.');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name.').max(60, 'Name must be 60 characters or fewer.'),
  email: emailSchema,
  password: passwordSchema,
});

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Please enter your password.').max(72),
});

const updateMeSchema = z
  .object({
    name: z.string().trim().min(2, 'Please enter your name.').max(60).optional(),
    currentPassword: z.string().max(72).optional(),
    newPassword: passwordSchema.optional(),
  })
  .refine((data) => !data.newPassword || data.currentPassword, {
    message: 'Enter your current password to set a new one.',
    path: ['currentPassword'],
  });

router.post(
  '/register',
  ah(async (req, res) => {
    const { name, email, password } = parse(registerSchema, req.body);
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ApiError(409, 'EMAIL_TAKEN', 'An account with this email already exists. Try signing in instead.');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    let user;
    try {
      user = await prisma.user.create({ data: { name, email, passwordHash } });
    } catch (error) {
      if (error?.code === 'P2002') {
        throw new ApiError(409, 'EMAIL_TAKEN', 'An account with this email already exists. Try signing in instead.');
      }
      throw error;
    }

    const token = signToken(user);
    res.status(201).json({ success: true, token, user: await buildPublicUser(user) });
  }),
);

router.post(
  '/login',
  ah(async (req, res) => {
    const { email, password } = parse(loginSchema, req.body);
    const user = await prisma.user.findUnique({ where: { email } });
    const valid = user ? await bcrypt.compare(password, user.passwordHash) : false;
    if (!user || !valid) {
      throw new ApiError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password. Please try again.');
    }

    const token = signToken(user);
    res.json({ success: true, token, user: await buildPublicUser(user) });
  }),
);

router.get(
  '/me',
  requireAuth,
  ah(async (req, res) => {
    res.json({ success: true, user: await buildPublicUser(req.user) });
  }),
);

router.patch(
  '/me',
  requireAuth,
  ah(async (req, res) => {
    const body = parse(updateMeSchema, req.body);
    const data = {};

    if (body.name && body.name !== req.user.name) data.name = body.name;
    if (body.newPassword) {
      const valid = await bcrypt.compare(body.currentPassword, req.user.passwordHash);
      if (!valid) throw new ApiError(401, 'INVALID_PASSWORD', 'Your current password is incorrect.');
      data.passwordHash = await bcrypt.hash(body.newPassword, 12);
    }

    const user = Object.keys(data).length
      ? await prisma.user.update({ where: { id: req.user.id }, data })
      : req.user;
    res.json({ success: true, user: await buildPublicUser(user) });
  }),
);

export default router;
