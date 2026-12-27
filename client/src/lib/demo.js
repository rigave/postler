// Client-side demo backend used automatically when the Express API cannot be
// reached locally (or when VITE_DEMO_MODE=true). Everything persists in
// localStorage so the whole product can be explored without keys or a DB.

const STORAGE_KEY = 'postler_demo_v1';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const iso = (msAgo) => new Date(Date.now() - msAgo).toISOString();

const PLAN_LIMITS = {
  STARTER: { accounts: 2, scheduled: 10, ai: 5 },
  PRO: { accounts: null, scheduled: null, ai: 200 },
  AGENCY: { accounts: null, scheduled: null, ai: null },
};

const CHAR_LIMITS = { twitter: 280, linkedin: 3000, instagram: 2200, facebook: 63206 };

const PLATFORM_NAMES = {
  twitter: 'X',
  linkedin: 'LinkedIn',
  facebook: 'Facebook',
  instagram: 'Instagram',
};

const withArticle = (name) => (/^[aeiou]/i.test(name) || name === 'X' ? `an ${name}` : `a ${name}`);

function joinPlatforms(platforms) {
  const names = platforms.map((p) => PLATFORM_NAMES[p] || p);
  if (names.length <= 1) return names[0] || '';
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

const CATALOG = [
  { id: 'twitter', name: 'Twitter / X', description: 'Post tweets, threads, and media' },
  { id: 'linkedin', name: 'LinkedIn', description: 'Share updates and grow your professional network' },
  { id: 'facebook', name: 'Facebook', description: 'Manage your pages and profile' },
  { id: 'instagram', name: 'Instagram', description: 'Share photos, reels and stories' },
];

const DEMO_PROFILES = {
  twitter: { username: 'postlerhq', displayName: 'Postler HQ' },
  linkedin: { username: 'postler', displayName: 'Postler' },
  facebook: { username: 'PostlerHQ', displayName: 'Postler HQ' },
  instagram: { username: 'postler.hq', displayName: 'Postler HQ' },
};

function seed() {
  const account = {
    id: 'demo-acc-x',
    platform: 'twitter',
    username: 'postlerhq',
    displayName: 'Postler HQ',
    avatarUrl: null,
    status: 'connected',
    isActive: true,
    needsReconnection: false,
    connectedAt: iso(6 * DAY),
  };

  const posts = [
    {
      id: 'demo-post-1',
      content:
        'Launch day is finally here! 🚀 Postler is live — schedule smarter, create faster, and grow your audience across every platform from one beautiful workspace.',
      platforms: ['twitter', 'linkedin'],
      mediaUrls: [],
      status: 'PUBLISHED',
      scheduledFor: iso(2.5 * HOUR),
      publishedAt: iso(2 * HOUR),
      timezone: 'UTC',
      error: null,
      createdAt: iso(DAY),
    },
    {
      id: 'demo-post-2',
      content:
        'Behind the scenes at MG World: a peek at the ideas, people, and late-night coffee behind our newest release. ☕✨',
      platforms: ['instagram', 'facebook'],
      mediaUrls: [{ type: 'image', url: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=600&q=60' }],
      status: 'PUBLISHED',
      scheduledFor: iso(26 * HOUR),
      publishedAt: iso(26 * HOUR),
      timezone: 'UTC',
      error: null,
      createdAt: iso(2 * DAY),
    },
    {
      id: 'demo-post-3',
      content:
        '3 simple ways to make your social content work harder for you this week → Plan ahead, repurpose what works, and let AI handle the first draft.',
      platforms: ['twitter', 'linkedin', 'facebook'],
      mediaUrls: [{ type: 'image', url: 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=600&q=60' }],
      status: 'PUBLISHED',
      scheduledFor: iso(3 * DAY + 2 * HOUR),
      publishedAt: iso(3 * DAY + 2 * HOUR),
      timezone: 'UTC',
      error: null,
      createdAt: iso(4 * DAY),
    },
  ];

  const activities = [
    {
      id: 'demo-act-1',
      type: 'published',
      message: 'Published post to X and LinkedIn',
      meta: { platforms: ['twitter', 'linkedin'] },
      createdAt: iso(2 * HOUR),
    },
    {
      id: 'demo-act-2',
      type: 'published',
      message: 'Published post to Instagram and Facebook',
      meta: { platforms: ['instagram', 'facebook'] },
      createdAt: iso(26 * HOUR),
    },
    {
      id: 'demo-act-3',
      type: 'published',
      message: 'Published post to X, LinkedIn and Facebook',
      meta: { platforms: ['twitter', 'linkedin', 'facebook'] },
      createdAt: iso(3 * DAY + 2 * HOUR),
    },
  ];

  return {
    user: {
      id: 'demo-user',
      name: 'MG World',
      email: 'demo@mgworld.com',
      plan: 'STARTER',
      planStatus: 'ACTIVE',
      planRenewsAt: null,
      trialUsed: false,
      createdAt: iso(10 * DAY),
    },
    accounts: [account],
    posts,
    activities,
    generations: [],
  };
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.user && Array.isArray(parsed.accounts) && Array.isArray(parsed.posts)) return parsed;
    }
  } catch {
    /* corrupted storage — reseed */
  }
  const fresh = seed();
  persist(fresh);
  return fresh;
}

function persist(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked — run in memory */
  }
}

function fail(status, code, message) {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  throw error;
}

const uid = (prefix) => `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;

function activity(state, type, message, meta) {
  state.activities.unshift({ id: uid('act'), type, message, ...(meta ? { meta } : {}), createdAt: new Date().toISOString() });
  state.activities = state.activities.slice(0, 50);
}

function limitsFor(plan) {
  return PLAN_LIMITS[plan] || PLAN_LIMITS.STARTER;
}

function usage(state) {
  const limits = limitsFor(state.user.plan);
  const from = new Date();
  from.setUTCDate(1);
  from.setUTCHours(0, 0, 0, 0);
  const inMonth = (value) => new Date(value).getTime() >= from.getTime();
  const scheduledThisMonth = state.posts.filter(
    (p) => inMonth(p.createdAt) && !['CANCELLED', 'FAILED'].includes(p.status),
  ).length;
  const aiUsed = state.generations.filter((g) => inMonth(g.createdAt)).length;
  const accountsConnected = state.accounts.filter((a) => a.status === 'connected').length;
  return {
    scheduledThisMonth,
    scheduledLimit: limits.scheduled,
    scheduledRemaining: limits.scheduled === null ? null : Math.max(0, limits.scheduled - scheduledThisMonth),
    aiUsed,
    aiLimit: limits.ai,
    aiRemaining: limits.ai === null ? null : Math.max(0, limits.ai - aiUsed),
    accountsConnected,
    accountsLimit: limits.accounts,
    accountsRemaining: limits.accounts === null ? null : Math.max(0, limits.accounts - accountsConnected),
  };
}

function publicUser(state) {
  const { user } = state;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    plan: user.plan,
    planStatus: user.planStatus,
    planRenewsAt: user.planRenewsAt,
    trialUsed: user.trialUsed,
    trialAvailable: user.plan === 'STARTER' && !user.trialUsed,
    createdAt: user.createdAt,
    usage: usage(state),
  };
}

function shapePost(post) {
  return {
    id: post.id,
    content: post.content,
    platforms: post.platforms,
    mediaUrls: post.mediaUrls || [],
    status: post.status,
    scheduledFor: post.scheduledFor,
    publishedAt: post.publishedAt || null,
    timezone: post.timezone || 'UTC',
    error: post.error || null,
    createdAt: post.createdAt,
  };
}

function counts(state) {
  const by = (status) => state.posts.filter((p) => p.status === status).length;
  return { upcoming: by('SCHEDULED'), published: by('PUBLISHED'), failed: by('FAILED'), partial: by('PARTIAL'), drafts: by('DRAFT') };
}

function accountsPayload(state) {
  const connected = state.accounts.filter((a) => a.status === 'connected');
  return {
    success: true,
    accounts: state.accounts.map((a) => ({ ...a })),
    connectedCount: connected.length,
    connectedPlatforms: [...new Set(connected.map((a) => a.platform))],
    platforms: CATALOG.map((p) => ({ ...p, connected: connected.some((a) => a.platform === p.id) })),
  };
}

/* ─────────────────────────── Demo caption writer ─────────────────────────── */

function demoHashtags(prompt) {
  const stop = new Set('a an the and or for with about to of in on at our your we you it this that new launch post share'.split(' '));
  const words = String(prompt)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !stop.has(w));
  const tags = [];
  for (const word of ['SocialMedia', ...words, 'Postler', 'GrowTogether']) {
    const clean = word.replace(/[^a-zA-Z0-9]/g, '');
    if (!clean) continue;
    const tag = `#${clean.charAt(0).toUpperCase()}${clean.slice(1)}`;
    if (!tags.some((t) => t.toLowerCase() === tag.toLowerCase())) tags.push(tag);
    if (tags.length >= 4) break;
  }
  return tags;
}

function demoCaption(prompt, tone) {
  let topic = String(prompt).trim().replace(/\s+/g, ' ').replace(/[.!?]+$/, '');
  topic = topic.replace(/^(write|create|make|generate|draft)\s+(me\s+)?(a|an|some)?\s*(social media\s+)?(post|caption|update|tweet)\s*(about|on|for|regarding)?\s*/i, '');
  const Topic = topic ? topic.charAt(0).toUpperCase() + topic.slice(1) : 'Something exciting we have been working on';
  const tags = demoHashtags(topic || 'new launch');
  const tagLine = tags.slice(0, 3).join(' ');
  const bodies = {
    professional: `${Topic}.\n\nWe believe great work speaks for itself — and this is a step forward we're proud to share. Thoughtfully built, reliably delivered, and ready for you.\n\n${tagLine}`,
    creative: `Some ideas wait for the perfect moment. This one made its own. ✨\n\n${Topic} — a fresh chapter, written in bold strokes and shared with you first.\n\n${tagLine}`,
    funny: `We tried to keep this quiet. It lasted about four seconds. 😅\n\n${Topic} is officially here — and we're a little too excited about it.\n\n${tagLine}`,
    minimalist: `${Topic}.\n\nSimple. Thoughtful. Here.\n\n${tagLine}`,
    excited: `BIG NEWS! 🎉\n\n${Topic} is finally here, and we could not be more thrilled to share it with you. This is only the beginning!\n\n${tagLine}`,
  };
  const caption = bodies[tone] || bodies.professional;
  return { caption: caption.slice(0, 600), hashtags: tags };
}

/* ─────────────────────────────── Demo API ──────────────────────────────── */

export const demo = {
  _load: load,

  login({ email, password } = {}) {
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) fail(422, 'VALIDATION_ERROR', 'Enter a valid email address.');
    if (!password || password.length < 6) fail(401, 'INVALID_CREDENTIALS', 'Enter your password (at least 6 characters in demo mode).');
    const state = load();
    state.user.email = email.toLowerCase();
    if (state.user.name === 'MG World') {
      const local = email.split('@')[0].replace(/[._-]+/g, ' ');
      state.user.name = local.replace(/\b\w/g, (c) => c.toUpperCase());
    }
    persist(state);
    return { success: true, token: 'demo-token', user: publicUser(state), demo: true };
  },

  register({ name, email, password } = {}) {
    if (!name || name.trim().length < 2) fail(422, 'VALIDATION_ERROR', 'Please enter your name.');
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) fail(422, 'VALIDATION_ERROR', 'Enter a valid email address.');
    if (!password || password.length < 8) fail(422, 'VALIDATION_ERROR', 'Password must be at least 8 characters.');
    const state = load();
    state.user.name = name.trim();
    state.user.email = email.toLowerCase();
    persist(state);
    return { success: true, token: 'demo-token', user: publicUser(state), demo: true };
  },

  me() {
    const state = load();
    return { success: true, user: publicUser(state) };
  },

  updateMe(payload = {}) {
    const state = load();
    if (payload.name && payload.name.trim().length >= 2) state.user.name = payload.name.trim();
    persist(state);
    return { success: true, user: publicUser(state) };
  },

  dashboard() {
    const state = load();
    const now = new Date();
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).getTime();
    const end = start + DAY;
    const scheduledToday = state.posts.filter(
      (p) => p.status === 'SCHEDULED' && new Date(p.scheduledFor).getTime() >= start && new Date(p.scheduledFor).getTime() < end,
    ).length;
    return {
      success: true,
      stats: {
        scheduled: state.posts.filter((p) => p.status === 'SCHEDULED').length,
        scheduledToday,
        published: state.posts.filter((p) => p.status === 'PUBLISHED').length,
        failed: state.posts.filter((p) => p.status === 'FAILED').length,
        partial: state.posts.filter((p) => p.status === 'PARTIAL').length,
        accountsConnected: state.accounts.filter((a) => a.status === 'connected').length,
        generations: state.generations.length,
      },
      activities: state.activities.slice(0, 12),
      usage: usage(state),
      user: publicUser(state),
    };
  },

  accountsList() {
    return accountsPayload(load());
  },

  connectAccount(platform) {
    const state = load();
    if (!CATALOG.some((p) => p.id === platform)) fail(422, 'VALIDATION_ERROR', 'Choose X, LinkedIn, Facebook or Instagram.');
    const limits = limitsFor(state.user.plan);
    const connected = state.accounts.filter((a) => a.status === 'connected');
    if (limits.accounts !== null && connected.length >= limits.accounts) {
      fail(403, 'PLAN_LIMIT', `The Starter plan connects up to ${limits.accounts} accounts. Upgrade to Pro to connect more.`);
    }
    const existing = state.accounts.find((a) => a.platform === platform);
    const profile = DEMO_PROFILES[platform];
    if (existing) {
      Object.assign(existing, profile, { status: 'connected', isActive: true, needsReconnection: false });
    } else {
      state.accounts.push({ id: uid('demo-acc'), platform, ...profile, avatarUrl: null, status: 'connected', isActive: true, needsReconnection: false, connectedAt: new Date().toISOString() });
    }
    activity(state, 'account_connected', `Connected ${PLATFORM_NAMES[platform]} account (@${profile.username})`);
    persist(state);
    return { success: true, connected: true, platform };
  },

  disconnectAccount(id) {
    const state = load();
    const account = state.accounts.find((a) => a.id === id);
    if (!account) fail(404, 'ACCOUNT_NOT_FOUND', 'That connected account could not be found.');
    account.status = 'disconnected';
    account.isActive = false;
    activity(state, 'account_disconnected', `Disconnected ${PLATFORM_NAMES[account.platform]} account (@${account.username})`);
    persist(state);
    return accountsPayload(state);
  },

  postsList() {
    const state = load();
    const posts = [...state.posts].sort((a, b) => new Date(b.scheduledFor) - new Date(a.scheduledFor));
    return { success: true, posts: posts.map(shapePost), counts: counts(state) };
  },

  createPost(payload = {}) {
    const state = load();
    const platforms = [...new Set(payload.platforms || [])];
    const content = String(payload.content || '').trim();
    const mediaItems = payload.mediaItems || [];
    if (!platforms.length) fail(422, 'VALIDATION_ERROR', 'Choose at least one platform for this post.');
    if (!content && !mediaItems.length) fail(422, 'EMPTY_POST', 'Write something or attach an image or video to schedule this post.');
    const limit = Math.min(...platforms.map((p) => CHAR_LIMITS[p] || 10000));
    if (content.length > limit) fail(422, 'CONTENT_TOO_LONG', `This post is longer than the ${limit.toLocaleString()} character limit for one of the selected platforms.`);
    if (platforms.includes('instagram') && !mediaItems.length) fail(422, 'INSTAGRAM_MEDIA_REQUIRED', 'Instagram posts need at least one image or video. Attach media to continue.');
    for (const platform of platforms) {
      const exists = state.accounts.some((a) => a.platform === platform && a.status === 'connected');
      if (!exists) fail(422, 'ACCOUNT_NOT_CONNECTED', `Connect ${withArticle(PLATFORM_NAMES[platform])} account before scheduling a post to it.`);
    }
    const scheduledFor = payload.scheduledFor ? new Date(payload.scheduledFor) : null;
    if (!scheduledFor || Number.isNaN(scheduledFor.getTime())) fail(422, 'SCHEDULE_REQUIRED', 'Pick a date and time to schedule this post.');
    if (scheduledFor.getTime() <= Date.now()) fail(422, 'SCHEDULE_IN_PAST', 'Pick a date and time in the future to schedule this post.');
    const u = usage(state);
    if (u.scheduledLimit !== null && u.scheduledThisMonth >= u.scheduledLimit) {
      fail(403, 'PLAN_LIMIT', `You've used all ${u.scheduledLimit} scheduled posts on the Starter plan this month. Upgrade to Pro for unlimited scheduling.`);
    }
    const post = {
      id: uid('demo-post'),
      content,
      platforms,
      mediaUrls: mediaItems,
      status: 'SCHEDULED',
      scheduledFor: scheduledFor.toISOString(),
      publishedAt: null,
      timezone: payload.timezone || 'UTC',
      error: null,
      createdAt: new Date().toISOString(),
    };
    state.posts.push(post);
    activity(state, 'scheduled', `Scheduled a post to ${joinPlatforms(platforms)}`, { platforms });
    persist(state);
    return { success: true, post: shapePost(post) };
  },

  cancelPost(id) {
    const state = load();
    const post = state.posts.find((p) => p.id === id);
    if (!post) fail(404, 'POST_NOT_FOUND', 'That post could not be found.');
    if (!['SCHEDULED', 'DRAFT', 'FAILED'].includes(post.status)) fail(409, 'CANNOT_CANCEL', 'Published posts can no longer be cancelled.');
    post.status = 'CANCELLED';
    activity(state, 'cancelled', 'Cancelled a scheduled post');
    persist(state);
    return { success: true, post: shapePost(post) };
  },

  async uploadMedia(file) {
    const type = file.type.startsWith('video/') ? 'video' : 'image';
    // Keep demo uploads self-contained (small data URL) so scheduled media survives reloads.
    let url = '';
    if (file.size <= 1.5 * 1024 * 1024 && typeof FileReader !== 'undefined') {
      url = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
        reader.onerror = () => resolve('');
        reader.readAsDataURL(file);
      });
    }
    if (!url) {
      url = `data:image/svg+xml;utf8,${encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800"><rect width="100%" height="100%" fill="#FFF1F2"/><circle cx="400" cy="340" r="120" fill="#FF3B4F" opacity="0.85"/><text x="400" y="580" font-family="Arial,sans-serif" font-size="40" font-weight="700" text-anchor="middle" fill="#0B1220">Postler demo media</text></svg>',
      )}`;
    }
    return { success: true, media: { type, url, filename: file.name } };
  },

  generate({ prompt, tone = 'professional', includeImage = false } = {}) {
    if (!prompt || prompt.trim().length < 3) fail(422, 'VALIDATION_ERROR', 'Tell Postler what your post should be about.');
    const state = load();
    const u = usage(state);
    if (u.aiLimit !== null && u.aiUsed >= u.aiLimit) {
      fail(403, 'PLAN_LIMIT', `You've used all ${u.aiLimit} AI credits on the Starter plan this month. Upgrade to Pro for 200 generations a month.`);
    }
    const { caption, hashtags } = demoCaption(prompt, tone);
    const imagePrompt = `Editorial social media visual about ${prompt.replace(/[.!?]+$/, '')}, clean composition, coral red accent, natural light, high detail`;
    const generation = {
      id: uid('demo-gen'),
      prompt: prompt.trim(),
      tone,
      caption,
      hashtags,
      imageUrl: includeImage
        ? `https://image.pollinations.ai/prompt/${encodeURIComponent(imagePrompt)}?width=1024&height=1024&seed=${Date.now() % 1000000}&nologo=true`
        : null,
      imagePrompt: includeImage ? imagePrompt : null,
      provider: 'demo',
      createdAt: new Date().toISOString(),
    };
    state.generations.unshift(generation);
    activity(state, 'ai', `Generated a ${tone} caption with AI`);
    persist(state);
    const next = usage(state);
    return {
      success: true,
      generation,
      usage: { aiUsed: next.aiUsed, aiLimit: next.aiLimit, aiRemaining: next.aiRemaining },
    };
  },

  generations() {
    const state = load();
    return { success: true, generations: state.generations, total: state.generations.length };
  },

  deleteGeneration(id) {
    const state = load();
    state.generations = state.generations.filter((g) => g.id !== id);
    persist(state);
    return { success: true };
  },
};

demo.payments = {
  plans() {
    return {
      success: true,
      plans: [
        { id: 'STARTER', name: 'Starter', price: 0, amount: 0, currency: 'USD', tagline: 'For getting started' },
        { id: 'PRO', name: 'Pro', price: 29, amount: 2900, currency: 'USD', tagline: 'For growing creators & brands' },
        { id: 'AGENCY', name: 'Agency', price: 79, amount: 7900, currency: 'USD', tagline: 'For teams & agencies' },
      ],
      currency: 'USD',
      razorpayConfigured: true,
      keyId: 'rzp_demo',
    };
  },
  createOrder(plan) {
    if (!['PRO', 'AGENCY'].includes(plan)) fail(422, 'VALIDATION_ERROR', 'Choose the Pro or Agency plan.');
    return { success: true, demo: true, plan, order: { id: uid('demo_order'), amount: plan === 'PRO' ? 2900 : 7900, currency: 'USD' } };
  },
  verify(payload = {}) {
    const state = load();
    const plan = payload.plan || 'PRO';
    if (!['PRO', 'AGENCY'].includes(plan)) fail(422, 'VALIDATION_ERROR', 'Choose the Pro or Agency plan.');
    const now = Date.now();
    const base = state.user.plan === plan && state.user.planStatus === 'ACTIVE' && state.user.planRenewsAt && new Date(state.user.planRenewsAt).getTime() > now ? new Date(state.user.planRenewsAt).getTime() : now;
    state.user.plan = plan;
    state.user.planStatus = 'ACTIVE';
    state.user.planRenewsAt = new Date(base + 30 * DAY).toISOString();
    activity(state, 'plan', `Upgraded to the ${plan === 'PRO' ? 'Pro' : 'Agency'} plan`);
    persist(state);
    return { success: true, user: publicUser(state), plan };
  },
  trial() {
    const state = load();
    if (state.user.trialUsed || state.user.plan !== 'STARTER') fail(409, 'TRIAL_UNAVAILABLE', 'Your free Pro trial is no longer available on this account.');
    state.user.plan = 'PRO';
    state.user.planStatus = 'TRIALING';
    state.user.planRenewsAt = new Date(Date.now() + 14 * DAY).toISOString();
    state.user.trialUsed = true;
    activity(state, 'plan', 'Started a 14-day free Pro trial');
    persist(state);
    return { success: true, user: publicUser(state) };
  },
};
