import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Unplug,
  UsersRound,
  X,
} from 'lucide-react';
import { accountsApi } from '../lib/api.js';
import { PLATFORM_META, PLATFORM_ORDER, PlatformIcon } from '../components/PlatformIcon.jsx';

const FALLBACK_PLATFORMS = PLATFORM_ORDER.map((id) => ({
  id,
  name: PLATFORM_META[id].fullName,
  description: PLATFORM_META[id].description,
  connected: false,
}));

function ModalShell({ children, onClose, labelledBy, busy }) {
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape' && !busy) onClose?.();
    };
    window.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose, busy]);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-ink/50 p-0 backdrop-blur-sm animate-fade-in sm:items-center sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose?.();
      }}
    >
      {children}
    </div>
  );
}

export default function Accounts() {
  const { openUpgrade } = useOutletContext() || {};
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const callbackHandled = useRef(false);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [banner, setBanner] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [connecting, setConnecting] = useState(null);
  const [connectError, setConnectError] = useState(null);

  const [confirmTarget, setConfirmTarget] = useState(null);
  const [disconnecting, setDisconnecting] = useState(false);
  const [reconnecting, setReconnecting] = useState(null);

  useEffect(() => {
    document.title = 'Accounts · Postler';
  }, []);

  const load = useCallback(async (showLoader = true) => {
    if (showLoader) setLoading(true);
    setError('');
    try {
      const res = await accountsApi.list();
      setData(res);
    } catch (err) {
      if (err?.status === 401) return;
      setError(err?.message || 'Could not load your connected accounts. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Handle the OAuth redirect back from Zernio: /dashboard/accounts?connected=twitter
  useEffect(() => {
    if (callbackHandled.current) return;
    const connected = searchParams.get('connected');
    const oauthError = searchParams.get('error');
    if (!connected && !oauthError) return;
    callbackHandled.current = true;

    (async () => {
      if (oauthError) {
        setBanner({
          type: 'error',
          text: `We couldn't connect that account (${oauthError.replace(/_/g, ' ')}). Please try again.`,
        });
      } else {
        setBanner({ type: 'success', text: 'Account connected! It may take a moment to appear below.' });
        try {
          const res = await accountsApi.sync();
          if (res?.accounts) setData(res);
        } catch {
          await load(false);
        }
      }
      navigate('/dashboard/accounts', { replace: true });
    })();
  }, [searchParams, navigate, load]);

  useEffect(() => {
    if (!banner) return undefined;
    const timer = setTimeout(() => setBanner(null), 6000);
    return () => clearTimeout(timer);
  }, [banner]);

  const accounts = data?.accounts || [];
  const platforms = data?.platforms?.length ? data.platforms : FALLBACK_PLATFORMS;
  const connectedCount = data?.connectedCount ?? accounts.filter((account) => account.status === 'connected').length;
  const totalPlatforms = platforms.length || 4;

  async function connectPlatform(platformId, { fromModal = false } = {}) {
    setConnectError(null);
    if (fromModal) setConnecting(platformId);
    else setReconnecting(platformId);

    try {
      const res = await accountsApi.connect(platformId);
      if (res?.authUrl) {
        window.location.assign(res.authUrl);
        return;
      }
      setModalOpen(false);
      setBanner({
        type: 'success',
        text: `${PLATFORM_META[platformId]?.fullName || 'Account'} connected successfully.`,
      });
      await load(false);
    } catch (err) {
      if (fromModal) {
        setConnectError({ message: err?.message || 'Could not start the connection. Please try again.', code: err?.code });
      } else {
        setBanner({ type: 'error', text: err?.message || 'Could not reconnect that account. Please try again.' });
      }
    } finally {
      setConnecting(null);
      setReconnecting(null);
    }
  }

  async function confirmDisconnect() {
    if (!confirmTarget) return;
    setDisconnecting(true);
    try {
      const res = await accountsApi.disconnect(confirmTarget.id);
      if (res?.accounts) setData(res);
      else await load(false);
      setBanner({ type: 'success', text: `${PLATFORM_META[confirmTarget.platform]?.fullName || 'Account'} disconnected.` });
      setConfirmTarget(null);
    } catch (err) {
      setConfirmTarget(null);
      setBanner({ type: 'error', text: err?.message || 'Could not disconnect that account. Please try again.' });
    } finally {
      setDisconnecting(false);
    }
  }

  function openConnectModal() {
    setConnectError(null);
    setConnecting(null);
    setModalOpen(true);
  }

  return (
    <div className="space-y-6 sm:space-y-7">
      {/* Page header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-extrabold tracking-[-0.03em] text-ink sm:text-[28px]">Connected Accounts</h2>
          <p className="mt-1.5 text-sm text-slate-500">
            <span className="font-semibold text-ink">{connectedCount}</span> of {totalPlatforms} platforms connected
          </p>
        </div>
        <button type="button" onClick={openConnectModal} className="btn-primary w-full px-5 py-3 sm:w-auto">
          <Plus className="h-4 w-4" strokeWidth={2.5} /> Connect Account
        </button>
      </div>

      {banner && (
        <div
          role={banner.type === 'error' ? 'alert' : 'status'}
          className={`flex items-start justify-between gap-3 rounded-2xl border px-4 py-3.5 text-sm ${
            banner.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
        >
          <span className="flex items-start gap-2.5">
            {banner.type === 'error' ? (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span className="leading-snug">{banner.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="grid h-6 w-6 shrink-0 place-items-center rounded-md opacity-60 transition hover:bg-black/5 hover:opacity-100"
            aria-label="Dismiss message"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {error && (
        <div role="alert" className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700 sm:flex-row sm:items-center">
          <span className="inline-flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
          </span>
          <button type="button" onClick={() => load()} className="btn-secondary shrink-0 px-3.5 py-2 text-xs text-red-700">
            <RefreshCw className="h-3.5 w-3.5" /> Try again
          </button>
        </div>
      )}

      {/* Accounts */}
      {loading && !data ? (
        <div className="grid gap-4 md:grid-cols-2 lg:gap-5">
          {[0, 1].map((item) => (
            <div key={item} className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card sm:p-6">
              <div className="h-14 w-14 animate-pulse rounded-2xl bg-slate-100" />
              <div className="flex-1 space-y-2.5">
                <div className="h-4 w-1/2 animate-pulse rounded bg-slate-100" />
                <div className="h-3 w-1/3 animate-pulse rounded bg-slate-100" />
              </div>
              <div className="h-6 w-20 animate-pulse rounded-full bg-slate-100" />
            </div>
          ))}
        </div>
      ) : accounts.length === 0 && !error ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center shadow-sm">
          <span className="grid h-16 w-16 place-items-center rounded-2xl bg-brand-50 text-brand-500">
            <UsersRound className="h-7 w-7" />
          </span>
          <h3 className="mt-5 text-lg font-bold tracking-tight text-ink">No accounts connected yet</h3>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-500">
            Connect your X, LinkedIn, Facebook or Instagram account to start scheduling and publishing with Postler.
          </p>
          <button type="button" onClick={openConnectModal} className="btn-primary mt-6 px-5 py-3">
            <Plus className="h-4 w-4" strokeWidth={2.5} /> Connect your first account
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:gap-5">
          {accounts.map((account) => {
            const meta = PLATFORM_META[account.platform] || {};
            const connected = account.status === 'connected';
            const needsAttention = !connected || account.needsReconnection;
            const isReconnecting = reconnecting === account.platform;
            return (
              <article
                key={account.id}
                className={`group relative overflow-hidden rounded-2xl border bg-white p-5 shadow-card transition-all duration-300 hover:shadow-lift sm:p-6 ${
                  connected && !account.needsReconnection ? 'border-slate-200/80' : 'border-amber-200/80'
                }`}
              >
                {connected && !account.needsReconnection && (
                  <span className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-500 via-rose-400 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" aria-hidden="true" />
                )}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex min-w-0 flex-1 items-center gap-4">
                    <PlatformIcon platform={account.platform} size="xl" />
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-bold tracking-tight text-ink">
                        {account.displayName || meta.fullName || account.platform}
                      </h3>
                      <p className="mt-1 truncate text-xs text-slate-500">
                        {account.username ? `@${account.username}` : 'Connected profile'}
                        <span className="mx-1.5 text-slate-300">·</span>
                        {meta.fullName || account.platform}
                      </p>
                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        {connected && !account.needsReconnection ? (
                          <span className="chip bg-emerald-50 text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Connected
                          </span>
                        ) : (
                          <span className="chip bg-amber-50 text-amber-700">
                            <AlertCircle className="h-3.5 w-3.5" /> {connected ? 'Reconnect needed' : 'Disconnected'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {needsAttention ? (
                      <button
                        type="button"
                        onClick={() => connectPlatform(account.platform)}
                        disabled={Boolean(reconnecting)}
                        className="btn-secondary px-3.5 py-2 text-xs"
                      >
                        {isReconnecting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ExternalLink className="h-3.5 w-3.5" />}
                        Reconnect
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setConfirmTarget(account)}
                      title={connected ? 'Disconnect account' : 'Remove account'}
                      aria-label={`Disconnect ${account.displayName || meta.fullName || 'account'}`}
                      className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-slate-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-500"
                    >
                      <Unplug className="h-[18px] w-[18px]" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}

          {connectedCount < totalPlatforms && (
            <button
              type="button"
              onClick={openConnectModal}
              className="group flex min-h-[116px] items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white/60 px-5 py-6 text-left transition-all duration-200 hover:border-brand-300 hover:bg-brand-50/40"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-400 transition group-hover:border-brand-200 group-hover:text-brand-500">
                <Plus className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-sm font-bold text-ink">Connect another platform</span>
                <span className="mt-0.5 block text-xs text-slate-500">
                  {totalPlatforms - connectedCount} more {totalPlatforms - connectedCount === 1 ? 'platform' : 'platforms'} available
                </span>
              </span>
            </button>
          )}
        </div>
      )}

      <div className="flex flex-col items-start gap-2.5 rounded-2xl border border-slate-200/70 bg-white/70 px-5 py-4 sm:flex-row sm:items-center sm:gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
          <ShieldCheck className="h-[18px] w-[18px]" />
        </span>
        <p className="text-xs leading-relaxed text-slate-500">
          Connections are handled securely through our publishing partner, Zernio. Postler never sees or stores your
          social media passwords, and you can disconnect an account at any time.
        </p>
      </div>

      {/* Choose a platform modal */}
      {modalOpen && (
        <ModalShell onClose={() => setModalOpen(false)} labelledBy="choose-platform-title" busy={Boolean(connecting)}>
          <div className="max-h-[92vh] w-full animate-scale-in overflow-y-auto rounded-t-[28px] bg-white p-5 shadow-2xl scrollbar-slim sm:max-w-lg sm:rounded-[28px] sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="choose-platform-title" className="text-xl font-extrabold tracking-tight text-ink">
                  Choose a Platform
                </h2>
                <p className="mt-1 text-sm text-slate-500">Select a platform to connect your account.</p>
              </div>
              <button
                type="button"
                onClick={() => !connecting && setModalOpen(false)}
                disabled={Boolean(connecting)}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-ink disabled:opacity-50"
                aria-label="Close connect account dialog"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {connectError && (
              <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div className="flex-1">
                    <p className="leading-snug">{connectError.message}</p>
                    {connectError.code === 'PLAN_LIMIT' && (
                      <button
                        type="button"
                        onClick={() => {
                          setModalOpen(false);
                          openUpgrade?.();
                        }}
                        className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-red-800 underline underline-offset-2 hover:text-red-900"
                      >
                        View plans <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="mt-5 space-y-2.5">
              {platforms.map((platform) => {
                const meta = PLATFORM_META[platform.id] || {};
                const isConnected = Boolean(platform.connected);
                const isBusy = connecting === platform.id;
                const disabled = isConnected || Boolean(connecting);
                return (
                  <button
                    key={platform.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => connectPlatform(platform.id, { fromModal: true })}
                    className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-all duration-200 ${
                      isConnected
                        ? 'cursor-default border-brand-300 bg-brand-50/80'
                        : 'border-slate-200 bg-white hover:-translate-y-0.5 hover:border-brand-300 hover:bg-brand-50/40 hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0'
                    }`}
                  >
                    <PlatformIcon platform={platform.id} size="lg" />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-ink">{platform.name || meta.fullName}</span>
                        {isConnected && (
                          <span className="rounded-full bg-brand-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-600">
                            Connected
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">
                        {platform.description || meta.description}
                      </span>
                    </span>
                    <span className="grid h-8 w-8 shrink-0 place-items-center">
                      {isBusy ? (
                        <Loader2 className="h-5 w-5 animate-spin text-brand-500" />
                      ) : isConnected ? (
                        <CheckCircle2 className="h-5 w-5 text-brand-500" />
                      ) : (
                        <ExternalLink className="h-4 w-4 text-slate-400" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            <p className="mt-5 text-center text-xs leading-relaxed text-slate-400">
              You&apos;ll be taken to a secure sign-in page to authorize Postler. Nothing is posted without your
              permission.
            </p>
          </div>
        </ModalShell>
      )}

      {/* Disconnect confirmation modal */}
      {confirmTarget && (
        <ModalShell onClose={() => setConfirmTarget(null)} labelledBy="disconnect-title" busy={disconnecting}>
          <div className="w-full animate-scale-in rounded-t-[28px] bg-white p-6 shadow-2xl sm:max-w-md sm:rounded-[28px] sm:p-7">
            <div className="flex items-start gap-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-red-50 text-red-500">
                <Unplug className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h2 id="disconnect-title" className="text-lg font-bold tracking-tight text-ink">
                  Disconnect {PLATFORM_META[confirmTarget.platform]?.fullName || 'account'}?
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
                  <span className="font-semibold text-slate-700">
                    {confirmTarget.displayName || confirmTarget.username || 'This account'}
                  </span>{' '}
                  will no longer receive scheduled posts. Your published history stays in Postler, and you can reconnect
                  at any time.
                </p>
              </div>
            </div>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                disabled={disconnecting}
                className="btn-secondary px-5 py-2.5"
              >
                Keep account
              </button>
              <button
                type="button"
                onClick={confirmDisconnect}
                disabled={disconnecting}
                className="btn bg-red-500 px-5 py-2.5 text-white hover:bg-red-600"
              >
                {disconnecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Unplug className="h-4 w-4" />}
                Disconnect
              </button>
            </div>
          </div>
        </ModalShell>
      )}
    </div>
  );
}
