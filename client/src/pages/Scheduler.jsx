import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  FileVideo,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { accountsApi, postsApi } from '../lib/api.js';
import { formatDateTime, formatScheduled, timeAgo, toDateInputValue } from '../lib/format.js';
import { PLATFORM_META, PLATFORM_ORDER, PlatformIcon, PlatformStack } from '../components/PlatformIcon.jsx';

const MAX_FILES = 4;
const MAX_FILE_BYTES = 50 * 1024 * 1024;

function formatBytes(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isAcceptedFile(file) {
  if (file.type.startsWith('image/') || file.type.startsWith('video/')) return true;
  // Some browsers leave `type` empty for less common extensions.
  return /\.(jpe?g|png|webp|gif|mp4|mov|webm|m4v)$/i.test(file.name);
}

function PostSkeleton() {
  return (
    <div className="space-y-4 p-5">
      {[0, 1].map((item) => (
        <div key={item} className="flex items-start gap-3">
          <div className="h-7 w-14 animate-pulse rounded-lg bg-slate-100" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 w-full animate-pulse rounded bg-slate-100" />
            <div className="h-3.5 w-2/3 animate-pulse rounded bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Scheduler() {
  const location = useLocation();
  const navigate = useNavigate();
  const { openUpgrade } = useOutletContext() || {};

  const prefill = typeof location.state?.content === 'string' ? location.state.content : '';
  const [content, setContent] = useState(prefill);
  const [selected, setSelected] = useState(['twitter']);
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [media, setMedia] = useState([]);
  const [dragActive, setDragActive] = useState(false);
  const [formError, setFormError] = useState(null);
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitStage, setSubmitStage] = useState('');

  const [posts, setPosts] = useState([]);
  const [counts, setCounts] = useState({ upcoming: 0, published: 0 });
  const [postsLoading, setPostsLoading] = useState(true);
  const [postsError, setPostsError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const [connectedPlatforms, setConnectedPlatforms] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const fileInputRef = useRef(null);
  const mediaRef = useRef([]);
  const contentRef = useRef(null);
  const minDate = useMemo(() => toDateInputValue(new Date()), []);

  useEffect(() => {
    document.title = 'Scheduler · Postler';
  }, []);

  useEffect(() => {
    if (prefill) {
      if (contentRef.current) {
        contentRef.current.focus();
        contentRef.current.setSelectionRange(prefill.length, prefill.length);
      }
      // Drop the AI draft from history so a later refresh starts with a clean composer.
      navigate(location.pathname, { replace: true, state: null });
    }
    // Only on first mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    mediaRef.current = media;
  }, [media]);

  useEffect(() => {
    return () => {
      mediaRef.current.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
  }, []);

  useEffect(() => {
    if (!success) return undefined;
    const timer = setTimeout(() => setSuccess(''), 7000);
    return () => clearTimeout(timer);
  }, [success]);

  const loadPosts = useCallback(async (showLoader = true) => {
    if (showLoader) setPostsLoading(true);
    else setRefreshing(true);
    setPostsError('');
    try {
      const res = await postsApi.list();
      setPosts(res.posts || []);
      setCounts(res.counts || {});
    } catch (err) {
      if (err?.status === 401) return;
      setPostsError(err?.message || 'Could not load your posts. Please try again.');
    } finally {
      setPostsLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadPosts();
    accountsApi
      .list()
      .then((res) => {
        const connected = res.accounts
          ?.filter((account) => account.status === 'connected' && account.isActive !== false)
          .map((account) => account.platform);
        setConnectedPlatforms([...new Set(connected || [])]);
      })
      .catch(() => setConnectedPlatforms(null));
  }, [loadPosts]);

  const upcoming = useMemo(
    () =>
      posts
        .filter((post) => ['SCHEDULED', 'PUBLISHING'].includes(post.status))
        .sort((a, b) => new Date(a.scheduledFor) - new Date(b.scheduledFor)),
    [posts],
  );

  const published = useMemo(
    () =>
      posts
        .filter((post) => ['PUBLISHED', 'PARTIAL', 'FAILED'].includes(post.status))
        .sort(
          (a, b) =>
            new Date(b.publishedAt || b.scheduledFor).getTime() - new Date(a.publishedAt || a.scheduledFor).getTime(),
        ),
    [posts],
  );

  const charLimit = useMemo(() => {
    if (!selected.length) return 280;
    return Math.min(...selected.map((platform) => PLATFORM_META[platform]?.charLimit || 280));
  }, [selected]);

  const limitingPlatform = useMemo(() => {
    if (!selected.length) return null;
    return selected.reduce((min, platform) =>
      (PLATFORM_META[platform]?.charLimit || 280) < (PLATFORM_META[min]?.charLimit || 280) ? platform : min,
    );
  }, [selected]);

  const overLimit = content.length > charLimit;
  const missingPlatforms = connectedPlatforms ? selected.filter((platform) => !connectedPlatforms.includes(platform)) : [];

  function togglePlatform(platform) {
    setFormError(null);
    setSelected((current) =>
      current.includes(platform) ? current.filter((item) => item !== platform) : [...current, platform],
    );
  }

  function addFiles(fileList) {
    setFormError(null);
    const incoming = Array.from(fileList || []);
    if (!incoming.length) return;

    const accepted = [];
    let rejection = '';
    for (const file of incoming) {
      if (!isAcceptedFile(file)) {
        rejection = `${file.name} is not an image or video file.`;
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        rejection = `${file.name} is larger than 50 MB.`;
        continue;
      }
      accepted.push(file);
    }

    const room = MAX_FILES - media.length;
    if (room <= 0) {
      setFormError({ message: `You can attach up to ${MAX_FILES} files to a post.` });
      return;
    }
    const chosen = accepted.slice(0, room);
    if (accepted.length > room) rejection = `You can attach up to ${MAX_FILES} files to a post.`;

    const mapped = chosen.map((file) => ({
      id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 8)}`,
      file,
      name: file.name,
      size: file.size,
      type: file.type.startsWith('video/') ? 'video' : 'image',
      previewUrl: URL.createObjectURL(file),
    }));
    setMedia((current) => [...current, ...mapped]);
    if (rejection) setFormError({ message: rejection });
  }

  function removeMedia(id) {
    setMedia((current) => {
      const item = current.find((entry) => entry.id === id);
      if (item) URL.revokeObjectURL(item.previewUrl);
      return current.filter((entry) => entry.id !== id);
    });
  }

  function clearMedia() {
    mediaRef.current.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    setMedia([]);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;
    setFormError(null);
    setSuccess('');

    if (!selected.length) {
      setFormError({ message: 'Choose at least one platform for this post.' });
      return;
    }
    if (!content.trim() && media.length === 0) {
      setFormError({ message: 'Write something or attach an image or video to schedule this post.' });
      return;
    }
    if (overLimit) {
      setFormError({
        message: `${PLATFORM_META[limitingPlatform]?.fullName || 'This platform'} posts can be at most ${charLimit.toLocaleString()} characters. Shorten your post to continue.`,
      });
      return;
    }
    if (selected.includes('instagram') && media.length === 0) {
      setFormError({ message: 'Instagram posts need at least one image or video. Attach media to continue.' });
      return;
    }
    if (!date || !time) {
      setFormError({ message: 'Pick a date and time to schedule this post.' });
      return;
    }

    const [year, month, day] = date.split('-').map(Number);
    const [hours, minutes] = time.split(':').map(Number);
    const when = new Date(year, month - 1, day, hours, minutes, 0, 0);
    if (Number.isNaN(when.getTime())) {
      setFormError({ message: 'That date and time is not valid. Please pick another one.' });
      return;
    }
    if (when.getTime() <= Date.now()) {
      setFormError({ message: 'Pick a date and time in the future to schedule this post.' });
      return;
    }

    setSubmitting(true);
    try {
      let mediaItems = [];
      if (media.length > 0) {
        setSubmitStage('Uploading media…');
        mediaItems = [];
        for (const item of media) {
          // eslint-disable-next-line no-await-in-loop
          const uploaded = await postsApi.uploadMedia(item.file);
          if (!uploaded?.media?.url) throw new Error(`${item.name} could not be uploaded. Please try another file.`);
          mediaItems.push({ url: uploaded.media.url, type: uploaded.media.type || item.type });
        }
      }

      setSubmitStage('Scheduling…');
      const res = await postsApi.create({
        content: content.trim(),
        platforms: selected,
        mediaItems,
        scheduledFor: when.toISOString(),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      });

      const scheduledFor = res.post?.scheduledFor || when.toISOString();
      setSuccess(`Post scheduled for ${formatScheduled(scheduledFor)}.`);
      setContent('');
      setDate('');
      setTime('');
      clearMedia();
      setFormError(null);
      await loadPosts(false);
    } catch (err) {
      setFormError({ message: err?.message || 'Could not schedule that post right now. Please try again.', code: err?.code });
    } finally {
      setSubmitting(false);
      setSubmitStage('');
    }
  }

  async function confirmCancel() {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await postsApi.cancel(cancelTarget.id);
      setCancelTarget(null);
      setSuccess('Scheduled post cancelled.');
      await loadPosts(false);
    } catch (err) {
      setCancelTarget(null);
      setPostsError(err?.message || 'Could not cancel that post. Please try again.');
    } finally {
      setCancelling(false);
    }
  }

  useEffect(() => {
    if (!cancelTarget) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape' && !cancelling) setCancelTarget(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cancelTarget, cancelling]);

  return (
    <div className="space-y-6">
      {postsError && !postsLoading && (
        <div role="alert" className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700 sm:flex-row sm:items-center">
          <span className="inline-flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {postsError}
          </span>
          <button type="button" onClick={() => loadPosts(false)} className="btn-secondary shrink-0 px-3.5 py-2 text-xs text-red-700">
            <RefreshCw className="h-3.5 w-3.5" /> Try again
          </button>
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        {/* ───────────────────────── Compose card ───────────────────────── */}
        <section className="rounded-2xl border border-slate-200/80 bg-white shadow-card">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
            <div>
              <h2 className="text-base font-bold tracking-tight text-ink sm:text-lg">Compose Post</h2>
              <p className="mt-0.5 text-xs text-slate-500">Create once, publish everywhere.</p>
            </div>
            <span className="hidden items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-[11px] font-bold text-brand-600 sm:inline-flex">
              <CalendarClock className="h-3.5 w-3.5" /> New post
            </span>
          </div>

          {connectedPlatforms && connectedPlatforms.length === 0 && (
            <div className="mx-5 mt-5 flex flex-col items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 sm:mx-6 sm:flex-row sm:items-center">
              <span className="inline-flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                Connect a social account first, then come back to schedule your post.
              </span>
              <Link to="/dashboard/accounts" className="btn-secondary shrink-0 border-amber-200 bg-white px-3.5 py-2 text-xs text-amber-800">
                Connect account <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-6 p-5 sm:p-6">
            {formError && (
              <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div className="flex-1 leading-snug">
                  {formError.message}
                  {formError.code === 'PLAN_LIMIT' && openUpgrade && (
                    <>
                      {' '}
                      <button
                        type="button"
                        onClick={openUpgrade}
                        className="font-bold underline underline-offset-2 hover:text-red-900"
                      >
                        Upgrade plan
                      </button>
                    </>
                  )}
                  {formError.code === 'ACCOUNT_NOT_CONNECTED' && (
                    <>
                      {' '}
                      <Link to="/dashboard/accounts" className="font-bold underline underline-offset-2 hover:text-red-900">
                        Go to Accounts
                      </Link>
                    </>
                  )}
                </div>
              </div>
            )}

            {success && (
              <div role="status" className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
                <CheckCircle2 className="h-4 w-4 shrink-0" /> {success}
              </div>
            )}

            {/* Platforms */}
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <span className="field-label mb-0">Platforms</span>
                <span className="text-[11px] font-medium text-slate-400">
                  {selected.length} selected
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {PLATFORM_ORDER.map((platform) => {
                  const meta = PLATFORM_META[platform];
                  const active = selected.includes(platform);
                  return (
                    <button
                      key={platform}
                      type="button"
                      onClick={() => togglePlatform(platform)}
                      aria-pressed={active}
                      className={`relative flex flex-col items-center justify-center gap-2 rounded-xl border px-2 py-3.5 text-xs font-semibold transition-all duration-200 ${
                        active
                          ? 'border-brand-400 bg-brand-50 text-brand-700 shadow-[0_0_0_3px_rgba(255,59,79,0.08)]'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className={`absolute right-2 top-2 grid h-4 w-4 place-items-center rounded-full border transition ${
                          active ? 'border-brand-500 bg-brand-500 text-white' : 'border-slate-200 bg-white text-transparent'
                        }`}
                      >
                        <Check className="h-2.5 w-2.5" strokeWidth={3.5} />
                      </span>
                      <PlatformIcon platform={platform} size="md" className={active ? 'ring-2 ring-white' : ''} />
                      <span>{meta.label}</span>
                    </button>
                  );
                })}
              </div>
              {missingPlatforms.length > 0 && (
                <p className="mt-2.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-amber-700">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  {missingPlatforms.map((p) => PLATFORM_META[p].fullName).join(', ')}{' '}
                  {missingPlatforms.length === 1 ? 'is' : 'are'} not connected yet.{' '}
                  <Link to="/dashboard/accounts" className="font-bold underline underline-offset-2 hover:text-amber-900">
                    Connect now
                  </Link>
                </p>
              )}
            </div>

            {/* Content */}
            <div>
              <div className="mb-2.5 flex items-center justify-between gap-3">
                <label htmlFor="post-content" className="field-label mb-0">
                  Content
                </label>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${
                    overLimit ? 'bg-red-50 text-red-600' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {content.length.toLocaleString()}/{charLimit.toLocaleString()}
                </span>
              </div>
              <textarea
                id="post-content"
                ref={contentRef}
                value={content}
                onChange={(event) => {
                  setContent(event.target.value);
                  if (formError) setFormError(null);
                }}
                rows={6}
                placeholder="What's on your mind? Write your post..."
                aria-invalid={overLimit}
                aria-describedby="post-content-hint"
                className={`field min-h-[164px] resize-y py-3.5 leading-relaxed ${
                  overLimit ? 'border-red-300 focus:border-red-400 focus:ring-red-500/10' : ''
                }`}
              />
              <p id="post-content-hint" className={`mt-2 text-xs ${overLimit ? 'font-semibold text-red-600' : 'text-slate-400'}`}>
                {overLimit
                  ? `You're ${(content.length - charLimit).toLocaleString()} characters over the ${PLATFORM_META[limitingPlatform]?.label || ''} limit. Shorten your post to continue.`
                  : selected.length > 0
                    ? `${PLATFORM_META[limitingPlatform]?.fullName} allows up to ${charLimit.toLocaleString()} characters. Links and hashtags are written exactly as typed.`
                    : 'Choose a platform to see its character limit.'}
              </p>
            </div>

            {/* Media */}
            <div>
              <div className="mb-2.5 flex items-center justify-between gap-3">
                <span className="field-label mb-0">
                  Media <span className="font-medium normal-case tracking-normal text-slate-400">(optional)</span>
                </span>
                <span className="text-[11px] font-medium text-slate-400">
                  {media.length}/{MAX_FILES} files
                </span>
              </div>

              <input
                ref={fileInputRef}
                id="post-media"
                type="file"
                accept="image/*,video/*"
                multiple
                className="sr-only"
                onChange={(event) => {
                  addFiles(event.target.files);
                  event.target.value = '';
                }}
              />

              {media.length === 0 ? (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={(event) => {
                    event.preventDefault();
                    setDragActive(false);
                    addFiles(event.dataTransfer.files);
                  }}
                  className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 py-8 text-center transition-all duration-200 ${
                    dragActive
                      ? 'border-brand-400 bg-brand-50'
                      : 'border-slate-200 bg-slate-50/60 hover:border-brand-300 hover:bg-brand-50/40'
                  }`}
                >
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-brand-500 shadow-sm ring-1 ring-slate-200/70">
                    <UploadCloud className="h-5 w-5" />
                  </span>
                  <p className="mt-3 text-sm font-semibold text-ink">
                    Click to upload <span className="font-normal text-slate-500">or drag and drop</span>
                  </p>
                  <p className="mt-1 text-xs text-slate-400">JPG, PNG, GIF, MP4 or WEBM · up to 50 MB each</p>
                </div>
              ) : (
                <div
                  onDragOver={(event) => {
                    event.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={(event) => {
                    event.preventDefault();
                    setDragActive(false);
                    addFiles(event.dataTransfer.files);
                  }}
                  className={`rounded-2xl border-2 border-dashed p-3 transition ${
                    dragActive ? 'border-brand-400 bg-brand-50' : 'border-slate-200 bg-slate-50/50'
                  }`}
                >
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {media.map((item) => (
                      <div key={item.id} className="group relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                        {item.type === 'video' ? (
                          <>
                            <video src={item.previewUrl} muted playsInline className="h-full w-full object-cover" />
                            <span className="absolute inset-0 grid place-items-center bg-ink/25 text-white">
                              <FileVideo className="h-7 w-7" />
                            </span>
                          </>
                        ) : (
                          <img src={item.previewUrl} alt={item.name} className="h-full w-full object-cover" />
                        )}
                        <button
                          type="button"
                          onClick={() => removeMedia(item.id)}
                          className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-lg bg-ink/70 text-white backdrop-blur transition hover:bg-red-500"
                          aria-label={`Remove ${item.name}`}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                        <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-ink/85 to-transparent px-2 pb-1.5 pt-5 text-[10px] font-medium text-white">
                          {item.name} · {formatBytes(item.size)}
                        </span>
                      </div>
                    ))}
                    {media.length < MAX_FILES && (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-white/70 text-slate-400 transition hover:border-brand-300 hover:bg-white hover:text-brand-500"
                      >
                        <UploadCloud className="h-5 w-5" />
                        <span className="text-[11px] font-semibold">Add more</span>
                      </button>
                    )}
                  </div>
                  <p className="mt-2.5 px-1 text-[11px] text-slate-400">
                    Drag and drop to add more · {media.length} of {MAX_FILES} attached
                  </p>
                </div>
              )}
            </div>

            {/* Date & time */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="post-date" className="field-label">
                  Date
                </label>
                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />
                  <input
                    id="post-date"
                    type="date"
                    value={date}
                    min={minDate}
                    onChange={(event) => {
                      setDate(event.target.value);
                      if (formError) setFormError(null);
                    }}
                    className="field py-3 pl-10 pr-3"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="post-time" className="field-label">
                  Time
                </label>
                <div className="relative">
                  <Clock className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />
                  <input
                    id="post-time"
                    type="time"
                    value={time}
                    onChange={(event) => {
                      setTime(event.target.value);
                      if (formError) setFormError(null);
                    }}
                    className="field py-3 pl-10 pr-3"
                  />
                </div>
              </div>
            </div>
            {date && time && !Number.isNaN(new Date(`${date}T${time}`).getTime()) && (
              <p className="-mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <CalendarClock className="h-3.5 w-3.5 text-brand-500" />
                Going live {formatScheduled(new Date(`${date}T${time}`))} in your local timezone.
              </p>
            )}

            <div className="border-t border-slate-100 pt-5">
              <button type="submit" disabled={submitting || overLimit} className="btn-primary w-full py-3.5 text-[15px]">
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> {submitStage || 'Scheduling…'}
                  </>
                ) : (
                  <>
                    Schedule Post <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
              <p className="mt-3 text-center text-xs text-slate-400">
                You can cancel a scheduled post at any time before it publishes.
              </p>
            </div>
          </form>
        </section>

        {/* ───────────────────────── Right column ───────────────────────── */}
        <div className="space-y-6">
          {/* Upcoming */}
          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-card">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
              <h2 className="text-base font-bold tracking-tight text-ink">Upcoming</h2>
              <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-bold text-brand-600">
                {upcoming.length} {upcoming.length === 1 ? 'post' : 'posts'}
              </span>
            </div>
            {postsLoading && posts.length === 0 ? (
              <PostSkeleton />
            ) : upcoming.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-10 text-center">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-400">
                  <CalendarClock className="h-5 w-5" />
                </span>
                <p className="mt-3.5 text-sm font-bold text-ink">No posts scheduled yet</p>
                <p className="mt-1.5 max-w-[220px] text-xs leading-relaxed text-slate-500">
                  Your scheduled posts will appear here once you plan your first one.
                </p>
              </div>
            ) : (
              <ul className="max-h-[360px] divide-y divide-slate-100 overflow-y-auto scrollbar-slim">
                {upcoming.map((post) => (
                  <li key={post.id} className="group flex items-start gap-3 px-5 py-4 transition-colors hover:bg-slate-50/60">
                    <div className="pt-0.5">
                      <PlatformStack platforms={post.platforms} size="sm" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 whitespace-pre-line text-sm font-medium leading-snug text-ink">
                        {post.content || 'Media post'}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="chip bg-brand-50 text-brand-600">
                          <CalendarClock className="h-3 w-3" /> {post.status === 'PUBLISHING' ? 'Publishing…' : formatScheduled(post.scheduledFor)}
                        </span>
                        {post.mediaUrls?.length > 0 && (
                          <span className="chip bg-slate-100 text-slate-600">
                            <ImageIcon className="h-3 w-3" /> {post.mediaUrls.length}
                          </span>
                        )}
                      </div>
                    </div>
                    {post.status === 'SCHEDULED' && (
                      <button
                        type="button"
                        onClick={() => setCancelTarget(post)}
                        className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-500"
                        title="Cancel scheduled post"
                        aria-label="Cancel scheduled post"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Published */}
          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-card">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
              <h2 className="text-base font-bold tracking-tight text-ink">Published</h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => loadPosts(false)}
                  disabled={refreshing}
                  className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-ink disabled:opacity-50"
                  title="Refresh posts"
                  aria-label="Refresh posts"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                </button>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
                  {published.length} {published.length === 1 ? 'post' : 'posts'}
                </span>
              </div>
            </div>
            {postsLoading && posts.length === 0 ? (
              <PostSkeleton />
            ) : published.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-10 text-center">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-slate-50 text-slate-400">
                  <CheckCircle2 className="h-5 w-5" />
                </span>
                <p className="mt-3.5 text-sm font-bold text-ink">Nothing published yet</p>
                <p className="mt-1.5 max-w-[220px] text-xs leading-relaxed text-slate-500">
                  Once your posts go live, you&apos;ll see them here with their status and timing.
                </p>
              </div>
            ) : (
              <ul className="max-h-[560px] divide-y divide-slate-100 overflow-y-auto scrollbar-slim">
                {published.map((post) => {
                  const mediaType = post.mediaUrls?.some((item) => item.type === 'video') ? 'Video' : 'Image';
                  const isFailed = post.status === 'FAILED';
                  const isPartial = post.status === 'PARTIAL';
                  return (
                    <li key={post.id} className="px-5 py-4 transition-colors hover:bg-slate-50/60">
                      <div className="flex flex-wrap items-center gap-2">
                        <PlatformStack platforms={post.platforms} size="sm" />
                        {post.mediaUrls?.length > 0 && (
                          <span className="chip bg-slate-100 text-slate-600">
                            <ImageIcon className="h-3 w-3" /> {mediaType}
                          </span>
                        )}
                        <span
                          className="text-[11px] text-slate-400"
                          title={formatDateTime(post.publishedAt || post.scheduledFor, { year: true })}
                        >
                          {timeAgo(post.publishedAt || post.scheduledFor)}
                        </span>
                        <span
                          className={`chip ml-auto ${
                            isFailed
                              ? 'bg-red-50 text-red-600'
                              : isPartial
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {isFailed ? (
                            <AlertTriangle className="h-3 w-3" />
                          ) : isPartial ? (
                            <AlertTriangle className="h-3 w-3" />
                          ) : (
                            <CheckCircle2 className="h-3 w-3" />
                          )}
                          {isFailed ? 'Failed' : isPartial ? 'Partial' : 'Published'}
                        </span>
                      </div>
                      <p className="mt-2.5 line-clamp-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                        {post.content || 'Media post'}
                      </p>
                      {isFailed && post.error && (
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-red-600">{post.error}</p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>

      {/* Cancel confirmation modal */}
      {cancelTarget && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-ink/50 p-0 backdrop-blur-sm animate-fade-in sm:items-center sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-post-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !cancelling) setCancelTarget(null);
          }}
        >
          <div className="w-full animate-scale-in rounded-t-[28px] bg-white p-6 shadow-2xl sm:max-w-md sm:rounded-[28px] sm:p-7">
            <div className="flex items-start gap-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-red-50 text-red-500">
                <CalendarClock className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h2 id="cancel-post-title" className="text-lg font-bold tracking-tight text-ink">
                  Cancel this scheduled post?
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
                  It&apos;s set for <span className="font-semibold text-slate-700">{formatScheduled(cancelTarget.scheduledFor)}</span>{' '}
                  and will not be published. This can&apos;t be undone.
                </p>
              </div>
            </div>
            {cancelTarget.content && (
              <p className="mt-4 line-clamp-3 whitespace-pre-line rounded-xl bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-600">
                {cancelTarget.content}
              </p>
            )}
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                disabled={cancelling}
                className="btn-secondary px-5 py-2.5"
              >
                Keep post
              </button>
              <button
                type="button"
                onClick={confirmCancel}
                disabled={cancelling}
                className="btn bg-red-500 px-5 py-2.5 text-white hover:bg-red-600"
              >
                {cancelling ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                Cancel post
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
