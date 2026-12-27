// AI caption + hashtag writer with a built-in offline fallback.
// Providers (first configured wins):
//   1. Google Gemini  (GEMINI_API_KEY)
//   2. OpenAI-compatible chat completions (AI_API_KEY + AI_BASE_URL)
//   3. Built-in template writer (no key required)

export const TONES = ['professional', 'creative', 'funny', 'minimalist', 'excited'];

const TONE_HINTS = {
  professional: 'polished, confident and value-driven; avoid slang and emojis',
  creative: 'vivid, imaginative and expressive; use one fresh metaphor',
  funny: 'witty and light-hearted; one playful line, never cringe',
  minimalist: 'short, clean sentences; say more with fewer words',
  excited: 'high energy and celebratory; tasteful emojis welcome',
};

const STOP_WORDS = new Set(
  `a an the and or but for with without about to of in on at from by is are was were be been being this that these those our your their my we you they it its as into new launch launching post post about share sharing create creating write writing today now just very really more most some any can will should would could has have had do does did`.split(
    ' ',
  ),
);

function cleanPrompt(prompt = '') {
  let text = String(prompt).trim().replace(/\s+/g, ' ');
  text = text.replace(/^(please\s+)?(write|create|make|generate|draft)\s+(me\s+)?(a|an|some)?\s*(social media\s+)?(post|caption|update|tweet)\s*(about|on|for|regarding)?\s*/i, '');
  return text.replace(/[.!?]+$/, '').trim();
}

function titleCase(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function extractKeywords(text = '') {
  const seen = new Set();
  const words = String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w) && !seen.has(w) && seen.add(w));
  return words.slice(0, 3);
}

export function buildHashtags(topic, extra = []) {
  const tags = [];
  for (const raw of [...(extra || []), ...extractKeywords(topic)]) {
    const tag = String(raw)
      .replace(/^#+/, '')
      .replace(/[^a-zA-Z0-9]/g, '');
    if (!tag) continue;
    const formatted = `#${tag.charAt(0).toUpperCase()}${tag.slice(1)}`;
    if (!tags.some((t) => t.toLowerCase() === formatted.toLowerCase())) tags.push(formatted);
    if (tags.length >= 5) break;
  }
  if (tags.length < 2) {
    for (const fallback of ['#SocialMedia', '#ContentMarketing', '#GrowTogether', '#Postler']) {
      if (!tags.some((t) => t.toLowerCase() === fallback.toLowerCase())) tags.push(fallback);
      if (tags.length >= 4) break;
    }
  }
  return tags.slice(0, 5);
}

const clampCaption = (caption, max = 280) => {
  const text = String(caption || '').trim().replace(/\n{3,}/g, '\n\n');
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${cut.slice(0, lastSpace > 140 ? lastSpace : max - 1).trimEnd()}…`;
};

function offlineCaption({ prompt, tone, hashtags }) {
  const topic = cleanPrompt(prompt) || 'something exciting we have been working on';
  const Topic = titleCase(topic);
  const tagLine = hashtags.slice(0, 3).join(' ');

  const variants = {
    professional: [
      `${Topic}.\n\nWe believe great work speaks for itself — and this is a step forward we're proud to share. Thoughtfully built, reliably delivered, and ready for you.\n\nLearn more and tell us what you think.`,
      `Introducing ${topic}. Designed with care, built for real results, and ready whenever you are.\n\nWe'd love to hear your thoughts.`,
    ],
    creative: [
      `Some ideas wait for the perfect moment. This one made its own. ✨\n\n${Topic} — a fresh chapter, written in bold strokes and shared with you first.\n\nCome take a look.`,
      `Picture this: ${topic}. A little imagination, a lot of heart, and a story worth telling.\n\nStep inside and see where it goes.`,
    ],
    funny: [
      `We tried to keep this quiet. It lasted about four seconds. 😅\n\n${Topic} is officially here — and honestly, we're a little too excited about it.\n\nDon't say we didn't warn you.`,
      `Plot twist: ${topic}. We promise it's even better than the snack you were just thinking about. 🍿\n\nGo on, take a peek.`,
    ],
    minimalist: [
      `${Topic}.\n\nSimple. Thoughtful. Here.\n\nTake a look.`,
      `Less noise. More meaning.\n\n${Topic} — available now.`,
    ],
    excited: [
      `BIG NEWS! 🎉\n\n${Topic} is finally here, and we could not be more thrilled to share it with you. This is only the beginning!\n\nCheck it out and let us know what you think!`,
      `It's happening! 🚀 ${Topic} has arrived — and we're celebrating with all of you!\n\nDive in today and join the excitement!`,
    ],
  };

  const options = variants[tone] || variants.professional;
  let body = options[Math.abs(hashCode(topic + tone)) % options.length];
  if (tagLine && body.length + tagLine.length + 2 <= 280) body += `\n\n${tagLine}`;
  return clampCaption(body);
}

function hashCode(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) hash = (hash * 31 + str.charCodeAt(i)) | 0;
  return hash;
}

function buildSystemPrompt(tone) {
  return [
    "You are Postler's expert social media copywriter.",
    `Write one scroll-stopping social media caption in a ${tone} tone: ${TONE_HINTS[tone] || TONE_HINTS.professional}.`,
    'The caption is a single post for X, LinkedIn, Facebook and Instagram, so keep it at or under 260 characters including hashtags.',
    'Return ONLY valid JSON with this exact shape: {"caption": string, "hashtags": string[], "imagePrompt": string}.',
    'hashtags: 2-4 short hashtags starting with #. imagePrompt: a vivid visual description for an optional image.',
    'No markdown, no code fences, no extra keys, no explanations.',
  ].join(' ');
}

async function callGemini(prompt, tone) {
  const key = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(30000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: buildSystemPrompt(tone) }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.85, responseMimeType: 'application/json' },
      }),
    },
  );

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`Gemini responded ${response.status}: ${text.slice(0, 160)}`);
  }
  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
  return parseModelJson(text);
}

async function callOpenAiCompatible(prompt, tone) {
  const key = process.env.AI_API_KEY;
  const baseUrl = (process.env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const model = process.env.AI_MODEL || 'gpt-4o-mini';
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(20000),
    body: JSON.stringify({
      model,
      temperature: 0.85,
      messages: [
        { role: 'system', content: buildSystemPrompt(tone) },
        { role: 'user', content: prompt },
      ],
    }),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`AI provider responded ${response.status}: ${text.slice(0, 160)}`);
  }
  const data = await response.json();
  return parseModelJson(data?.choices?.[0]?.message?.content || '');
}

function parseModelJson(text) {
  const raw = String(text || '').trim();
  const withoutFence = raw.replace(/^```(?:json)?\s*/i, '').replace(/```$/i, '').trim();
  try {
    const parsed = JSON.parse(withoutFence);
    return {
      caption: typeof parsed.caption === 'string' ? parsed.caption : '',
      hashtags: Array.isArray(parsed.hashtags) ? parsed.hashtags : [],
      imagePrompt: typeof parsed.imagePrompt === 'string' ? parsed.imagePrompt : '',
    };
  } catch {
    const match = withoutFence.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        const parsed = JSON.parse(match[0]);
        return {
          caption: typeof parsed.caption === 'string' ? parsed.caption : '',
          hashtags: Array.isArray(parsed.hashtags) ? parsed.hashtags : [],
          imagePrompt: typeof parsed.imagePrompt === 'string' ? parsed.imagePrompt : '',
        };
      } catch {
        /* fall through */
      }
    }
    return { caption: withoutFence.slice(0, 500), hashtags: [], imagePrompt: '' };
  }
}

/**
 * Generate a social caption.
 * @returns {Promise<{caption: string, hashtags: string[], imagePrompt: string, provider: string}>}
 */
export async function generateCaption({ prompt, tone = 'professional' }) {
  const safeTone = TONES.includes(tone) ? tone : 'professional';
  const userPrompt = `Idea: ${prompt}\nTone: ${safeTone}\nWrite the post now.`;

  let provider = 'template';
  let result = null;

  if (process.env.GEMINI_API_KEY) {
    try {
      result = await callGemini(userPrompt, safeTone);
      provider = 'gemini';
    } catch (error) {
      console.error(`[ai:gemini] ${error.message}`);
    }
  }

  if ((!result || !result.caption) && process.env.AI_API_KEY) {
    try {
      result = await callOpenAiCompatible(userPrompt, safeTone);
      provider = 'openai-compatible';
    } catch (error) {
      console.error(`[ai:openai] ${error.message}`);
    }
  }

  if (!result || !result.caption) {
    result = { caption: '', hashtags: [], imagePrompt: '' };
    provider = 'template';
  }

  const hashtags = buildHashtags(prompt, result.hashtags);
  const caption = result.caption ? clampCaption(result.caption, 600) : offlineCaption({ prompt, tone: safeTone, hashtags });
  let body = caption;
  // If the model forgot hashtags in the caption, append the top ones when there is room.
  if (!hashtags.some((tag) => body.toLowerCase().includes(tag.toLowerCase())) && body.length + hashtags.slice(0, 2).join(' ').length + 2 <= 280) {
    body += `\n\n${hashtags.slice(0, 2).join(' ')}`;
  }

  return {
    caption: body.trim(),
    hashtags,
    imagePrompt:
      result.imagePrompt ||
      `Editorial social media visual about ${cleanPrompt(prompt) || 'a new product launch'}, clean composition, brand accent color coral red, natural light, high detail`,
    provider,
  };
}

/** Build a free generated image URL (Pollinations) from a visual prompt. */
export function buildImageUrl(imagePrompt, seed = Date.now()) {
  const base = (process.env.IMAGE_API_URL || 'https://image.pollinations.ai/prompt').replace(/\/+$/, '');
  const params = new URLSearchParams({
    width: '1024',
    height: '1024',
    seed: String(Math.abs(Number(seed)) % 1000000),
    nologo: 'true',
    model: 'flux',
  });
  return `${base}/${encodeURIComponent(imagePrompt)}?${params.toString()}`;
}

export function suggestHashtags(topic, count = 8) {
  return buildHashtags(topic).slice(0, count);
}
