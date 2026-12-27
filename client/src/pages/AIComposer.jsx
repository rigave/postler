import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Clock3,
  Copy,
  Image as ImageIcon,
  Loader2,
  Send,
  Sparkles,
  Trash2,
  WandSparkles,
} from 'lucide-react';
import { aiApi } from '../lib/api.js';
import { formatDateTime, timeAgo } from '../lib/format.js';
import { useAuth } from '../context/AuthContext.jsx';

const TONES = [
  { id: 'professional', label: 'Professional' },
  { id: 'creative', label: 'Creative' },
  { id: 'funny', label: 'Funny' },
  { id: 'minimalist', label: 'Minimalist' },
  { id: 'excited', label: 'Excited' },
];

const EXAMPLES = [
  'A post about the launch of our new eco-friendly coffee beans',
  'Behind the scenes of our design studio',
  '3 simple tips for growing a brand on social media',
];

function GeneratedImage({ src, alt }) {
  const [status, setStatus] = useState('loading');
  useEffect(() => {
    setStatus('loading');
  }, [src]);

  return (
    <div className="relative mt-5 w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
      <div className={`relative aspect-[16/11] w-full ${status === 'loading' ? 'animate-pulse bg-slate-100' : ''}`}>
        {status === 'error' ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center">
            <ImageIcon className="h-6 w-6 text-slate-400" />
            <p className="text-sm font-semibold text-slate-600">The image couldn&apos;t load right now</p>
            <p className="text-xs text-slate-400">Your caption is ready to use — generate again for a fresh visual.</p>
          </div>
        ) : (
          <img
            src={src}
            alt={alt || 'AI generated visual'}
            loading="lazy"
            onLoad={() => setStatus('ready')}
            onError={() => setStatus('error')}
            className={`h-full w-full object-cover transition-opacity duration-500 ${status === 'ready' ? 'opacity-100' : 'opacity-0'}`}
          />
        )}
        {status === 'loading' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-brand-500" />
            <p className="text-xs font-medium">Creating your image…</p>
          </div>
        )}
      </div>
      {status === 'ready' && (
        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-ink/65 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur">
          <Sparkles className="h-3 w-3" /> AI generated
        </span>
      )}
    </div>
  );
}

export default function AIComposer() {
  const navigate = useNavigate();
  const { openUpgrade } = useOutletContext() || {};
  const { refresh } = useAuth();

  const [prompt, setPrompt] = useState('');
  const [tone, setTone] = useState('professional');
  const [includeImage, setIncludeImage] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(null);
  const [active, setActive] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  const [generations, setGenerations] = useState([]);
  const [total, setTotal] = useState(0);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  const promptRef = useRef(null);
  const activeRef = useRef(null);
  const copyTimer = useRef(null);

  useEffect(() => {
    document.title = 'AI Composer · Postler';
  }, []);

  const loadGenerations = useCallback(async () => {
    setHistoryError('');
    try {
      const res = await aiApi.generations(12);
      setGenerations(res.generations || []);
      setTotal(res.total ?? (res.generations || []).length);
    } catch (err) {
      if (err?.status === 401) return;
      setHistoryError(err?.message || 'Could not load your recent generations.');
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGenerations();
  }, [loadGenerations]);

  useEffect(() => {
    return () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    };
  }, []);

  async function copyText(text, id) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const helper = document.createElement('textarea');
        helper.value = text;
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.select();
        document.execCommand('copy');
        document.body.removeChild(helper);
      }
      setCopiedId(id);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setError({ message: 'Could not copy to your clipboard. Please select and copy the text manually.' });
    }
  }

  async function handleGenerate(event) {
    event.preventDefault();
    if (generating) return;
    setError(null);

    if (prompt.trim().length < 3) {
      setError({ message: 'Tell Postler what your post should be about — even a few words is enough.' });
      promptRef.current?.focus();
      return;
    }

    setGenerating(true);
    try {
      const res = await aiApi.generate({ prompt: prompt.trim(), tone, includeImage });
      const generation = res.generation;
      setActive(generation);
      setGenerations((current) => [generation, ...current].slice(0, 12));
      setTotal((current) => current + 1);
      refresh();
      setTimeout(() => {
        activeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 80);
    } catch (err) {
      setError({ message: err?.message || 'Could not generate a caption right now. Please try again.', code: err?.code });
    } finally {
      setGenerating(false);
    }
  }

  async function handleDelete(id) {
    setDeletingId(id);
    setError(null);
    try {
      await aiApi.deleteGeneration(id);
      setGenerations((current) => current.filter((item) => item.id !== id));
      setTotal((current) => Math.max(0, current - 1));
      if (active?.id === id) setActive(null);
    } catch (err) {
      setError({ message: err?.message || 'Could not delete that generation. Please try again.' });
    } finally {
      setDeletingId(null);
    }
  }

  function useExample(example) {
    setPrompt(example);
    promptRef.current?.focus();
  }

  function sendToScheduler(generation) {
    navigate('/dashboard/scheduler', { state: { content: generation.caption, fromAi: true } });
  }

  return (
    <div className="mx-auto max-w-4xl space-y-7">
      {/* Heading */}
      <div className="px-2 text-center">
        <span className="eyebrow">
          <WandSparkles className="h-3.5 w-3.5" /> Postler AI
        </span>
        <h2 className="mt-4 text-balance text-3xl font-extrabold leading-[1.08] tracking-[-0.035em] text-ink sm:text-4xl lg:text-[44px]">
          What should we create today?
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-500 sm:text-base">
          Share a rough idea, pick a tone, and Postler AI will write a scroll-stopping caption — with hashtags and an
          optional image.
        </p>
      </div>

      {/* Composer */}
      <section className="relative overflow-hidden rounded-[26px] border border-slate-200/80 bg-white shadow-card">
        <div className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-brand-100/50 blur-3xl" aria-hidden="true" />
        <form onSubmit={handleGenerate} noValidate className="relative p-5 sm:p-7">
          {error && (
            <div role="alert" className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="flex-1 leading-snug">
                {error.message}
                {error.code === 'PLAN_LIMIT' && openUpgrade && (
                  <>
                    {' '}
                    <button
                      type="button"
                      onClick={openUpgrade}
                      className="font-bold underline underline-offset-2 hover:text-red-900"
                    >
                      See plans
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-3">
            <label htmlFor="ai-prompt" className="field-label mb-0">
              Your idea
            </label>
            <span className="text-[11px] font-medium tabular-nums text-slate-400">{prompt.length}/1000</span>
          </div>
          <div className="relative mt-2.5">
            <textarea
              id="ai-prompt"
              ref={promptRef}
              value={prompt}
              onChange={(event) => {
                setPrompt(event.target.value.slice(0, 1000));
                if (error) setError(null);
              }}
              rows={5}
              maxLength={1000}
              placeholder="Share your idea... (e.g. A post about the launch of our new eco-friendly coffee beans)"
              className="field min-h-[148px] resize-y rounded-2xl border-slate-200 bg-[#FCFCFD] px-4 py-4 text-[15px] leading-relaxed focus:bg-white sm:px-5"
              aria-describedby="ai-prompt-hint"
            />
            <span className="pointer-events-none absolute bottom-4 right-4 hidden items-center gap-1.5 rounded-lg bg-white/90 px-2 py-1 text-[10px] font-semibold text-slate-400 ring-1 ring-slate-200/70 sm:inline-flex">
              <Sparkles className="h-3 w-3 text-brand-400" /> AI will write it for you
            </span>
          </div>
          <p id="ai-prompt-hint" className="mt-2 text-xs text-slate-400">
            The more specific your idea, the better the caption. Try mentioning your product, audience or offer.
          </p>

          {/* Tone chips */}
          <div className="mt-6">
            <p id="tone-label" className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
              Tone of voice
            </p>
            <div className="flex flex-wrap gap-2" role="group" aria-labelledby="tone-label">
              {TONES.map((item) => {
                const selected = tone === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTone(item.id)}
                    aria-pressed={selected}
                    className={`rounded-full border px-4 py-2 text-[13px] font-semibold transition-all duration-200 ${
                      selected
                        ? 'border-brand-500 bg-brand-500 text-white shadow-[0_8px_18px_-8px_rgba(255,59,79,0.7)]'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-brand-200 hover:bg-brand-50/50 hover:text-brand-600'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Actions */}
          <div className="mt-6 flex flex-col-reverse gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              role="switch"
              aria-checked={includeImage}
              onClick={() => setIncludeImage((value) => !value)}
              className="group inline-flex items-center justify-center gap-2.5 self-start rounded-xl px-1 py-1.5 text-sm font-semibold text-slate-700 transition hover:text-ink sm:justify-start"
            >
              <span
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 ${
                  includeImage ? 'bg-brand-500' : 'bg-slate-200 group-hover:bg-slate-300'
                }`}
              >
                <span
                  className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                    includeImage ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ImageIcon className={`h-4 w-4 ${includeImage ? 'text-brand-500' : 'text-slate-400'}`} />
                AI Image
              </span>
              <span className="hidden rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:inline">
                Optional
              </span>
            </button>

            <button type="submit" disabled={generating} className="btn-dark w-full px-6 py-3.5 text-[15px] sm:w-auto">
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Generating…
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 text-brand-400" /> Generate <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Loading result skeleton */}
      {generating && (
        <section className="animate-pulse rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card sm:p-6" aria-hidden="true">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-slate-100" />
            <div className="space-y-2">
              <div className="h-3.5 w-28 rounded bg-slate-100" />
              <div className="h-3 w-20 rounded bg-slate-100" />
            </div>
          </div>
          <div className="mt-5 space-y-2.5">
            <div className="h-3.5 w-full rounded bg-slate-100" />
            <div className="h-3.5 w-11/12 rounded bg-slate-100" />
            <div className="h-3.5 w-3/4 rounded bg-slate-100" />
          </div>
        </section>
      )}

      {/* Active result */}
      {active && !generating && (
        <section
          ref={activeRef}
          className="animate-fade-up overflow-hidden rounded-[26px] border border-brand-100 bg-white shadow-[0_20px_50px_-30px_rgba(255,59,79,0.5)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-brand-50/70 via-white to-white px-5 py-4 sm:px-6">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-rose-500 text-white shadow-glow">
                <WandSparkles className="h-[18px] w-[18px]" />
              </span>
              <div>
                <h3 className="text-base font-bold tracking-tight text-ink">Your Post</h3>
                <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                  <span className="font-semibold capitalize text-brand-600">{active.tone}</span>
                  <span className="h-1 w-1 rounded-full bg-slate-300" />
                  Generated {timeAgo(active.createdAt)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => copyText(active.caption, active.id)} className="btn-secondary px-3.5 py-2 text-xs">
                {copiedId === active.id ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </>
                )}
              </button>
              <button type="button" onClick={() => sendToScheduler(active)} className="btn-primary px-3.5 py-2 text-xs">
                <Send className="h-3.5 w-3.5" /> Use in Scheduler
              </button>
            </div>
          </div>

          <div className="p-5 sm:p-6">
            <p className="whitespace-pre-line text-[15px] leading-relaxed text-slate-800">{active.caption}</p>

            {active.hashtags?.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {active.hashtags.map((tag) => (
                  <span key={tag} className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-600">
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {active.imageUrl && <GeneratedImage src={active.imageUrl} alt={active.imagePrompt || active.prompt} />}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <p className="min-w-0 flex-1 truncate text-xs text-slate-400" title={active.prompt}>
                <span className="font-semibold text-slate-500">Idea:</span> {active.prompt}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleGenerate({ preventDefault() {} })}
                  disabled={generating}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-ink disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5" /> Regenerate
                </button>
                <button
                  type="button"
                  onClick={() => sendToScheduler(active)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold text-brand-600 transition hover:bg-brand-50"
                >
                  Schedule this post <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Recent generations */}
      <section>
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold tracking-tight text-ink">Recent Generations</h3>
            <p className="mt-0.5 text-xs text-slate-500">Every caption you create is saved here for later.</p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-600 shadow-sm">
            <Clock3 className="h-3.5 w-3.5 text-slate-400" />
            {total} {total === 1 ? 'generation' : 'generations'}
          </span>
        </div>

        {historyError && (
          <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span className="inline-flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {historyError}
            </span>
            <button type="button" onClick={loadGenerations} className="text-xs font-bold underline underline-offset-2">
              Try again
            </button>
          </div>
        )}

        {historyLoading ? (
          <div className="space-y-4">
            {[0, 1].map((item) => (
              <div key={item} className="animate-pulse rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
                <div className="flex items-center gap-2">
                  <div className="h-5 w-20 rounded-full bg-slate-100" />
                  <div className="h-3 w-16 rounded bg-slate-100" />
                </div>
                <div className="mt-3 h-3 w-1/2 rounded bg-slate-100" />
                <div className="mt-3 space-y-2">
                  <div className="h-3.5 w-full rounded bg-slate-100" />
                  <div className="h-3.5 w-2/3 rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : generations.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-12 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-50 to-violet-50 text-brand-500">
              <WandSparkles className="h-6 w-6" />
            </span>
            <h4 className="mt-4 text-sm font-bold text-ink">No generations yet</h4>
            <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-slate-500">
              Your AI-powered captions will appear here. Try one of these ideas to get started:
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {EXAMPLES.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => useExample(example)}
                  className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-left text-xs font-medium text-slate-600 transition hover:border-brand-300 hover:bg-brand-50/50 hover:text-brand-600"
                >
                  {example.length > 42 ? `${example.slice(0, 40)}…` : example}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {generations.map((generation) => {
              const isCopied = copiedId === generation.id;
              return (
                <article
                  key={generation.id}
                  className={`group rounded-2xl border bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all duration-200 hover:shadow-card ${
                    active?.id === generation.id ? 'border-brand-200' : 'border-slate-200/80'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="chip bg-brand-50 capitalize text-brand-600">{generation.tone}</span>
                        <span
                          className="inline-flex items-center gap-1 text-[11px] text-slate-400"
                          title={formatDateTime(generation.createdAt, { year: true })}
                        >
                          <Clock3 className="h-3 w-3" /> {timeAgo(generation.createdAt)}
                        </span>
                        <div className="ml-auto flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => copyText(generation.caption, generation.id)}
                            className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-ink"
                            title="Copy caption"
                            aria-label="Copy caption"
                          >
                            {isCopied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => sendToScheduler(generation)}
                            className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-brand-50 hover:text-brand-600"
                            title="Use in Scheduler"
                            aria-label="Use in Scheduler"
                          >
                            <Send className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(generation.id)}
                            disabled={deletingId === generation.id}
                            className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-500 disabled:opacity-50"
                            title="Delete generation"
                            aria-label="Delete generation"
                          >
                            {deletingId === generation.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                      <p className="mt-2.5 line-clamp-1 text-xs text-slate-400">
                        <span className="font-semibold text-slate-500">Idea:</span> {generation.prompt}
                      </p>
                      <p className="mt-1.5 line-clamp-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                        {generation.caption}
                      </p>
                    </div>
                    {generation.imageUrl && (
                      <img
                        src={generation.imageUrl}
                        alt=""
                        loading="lazy"
                        className="hidden h-[68px] w-[68px] shrink-0 rounded-xl border border-slate-200 object-cover sm:block"
                        onError={(event) => {
                          event.currentTarget.style.display = 'none';
                        }}
                      />
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
