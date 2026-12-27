import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Crown,
  History,
  RefreshCw,
  Send,
  Sparkles,
  TrendingUp,
  UserPlus,
  UsersRound,
  XCircle,
} from 'lucide-react';
import { dashboardApi } from '../lib/api.js';
import { formatDateTime, timeAgo } from '../lib/format.js';
import { PlatformStack } from '../components/PlatformIcon.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const ACTIVITY_META = {
  published: { label: 'Published', icon: CheckCircle2, tile: 'bg-emerald-50 text-emerald-600', chip: 'bg-emerald-50 text-emerald-700' },
  partial: { label: 'Partial', icon: AlertTriangle, tile: 'bg-amber-50 text-amber-600', chip: 'bg-amber-50 text-amber-700' },
  failed: { label: 'Failed', icon: AlertTriangle, tile: 'bg-red-50 text-red-600', chip: 'bg-red-50 text-red-700' },
  scheduled: { label: 'Scheduled', icon: CalendarClock, tile: 'bg-brand-50 text-brand-500', chip: 'bg-brand-50 text-brand-600' },
  publishing: { label: 'Publishing', icon: Send, tile: 'bg-sky-50 text-sky-600', chip: 'bg-sky-50 text-sky-700' },
  ai: { label: 'AI', icon: Sparkles, tile: 'bg-violet-50 text-violet-600', chip: 'bg-violet-50 text-violet-700' },
  account_connected: { label: 'Account', icon: UserPlus, tile: 'bg-blue-50 text-blue-600', chip: 'bg-blue-50 text-blue-700' },
  account_disconnected: { label: 'Account', icon: UsersRound, tile: 'bg-slate-100 text-slate-500', chip: 'bg-slate-100 text-slate-600' },
  cancelled: { label: 'Cancelled', icon: XCircle, tile: 'bg-slate-100 text-slate-500', chip: 'bg-slate-100 text-slate-600' },
  plan: { label: 'Plan', icon: Crown, tile: 'bg-amber-50 text-amber-600', chip: 'bg-amber-50 text-amber-700' },
  default: { label: 'Activity', icon: Activity, tile: 'bg-slate-100 text-slate-500', chip: 'bg-slate-100 text-slate-600' },
};

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function StatCard({ label, value, icon: Icon, tone, note, noteClass, loading }) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lift sm:p-6">
      <div
        className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-slate-50 opacity-0 blur-2xl transition-opacity group-hover:opacity-100"
        aria-hidden="true"
      />
      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-slate-500">{label}</p>
          {loading ? (
            <div className="mt-2.5 h-10 w-20 animate-pulse rounded-lg bg-slate-100" />
          ) : (
            <p className="mt-1.5 text-[34px] font-extrabold leading-none tracking-[-0.04em] text-ink sm:text-[38px]">{value}</p>
          )}
          {loading ? (
            <div className="mt-3 h-4 w-24 animate-pulse rounded bg-slate-100" />
          ) : (
            <div className={`mt-3 inline-flex items-center gap-1.5 text-xs font-semibold ${noteClass}`}>{note}</div>
          )}
        </div>
        <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl transition-transform duration-300 group-hover:scale-105 ${tone}`}>
          <Icon className="h-[22px] w-[22px]" strokeWidth={2} />
        </span>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user, updateUser } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Dashboard · Postler';
  }, []);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const res = await dashboardApi.get();
      setData(res);
      if (res.user) updateUser(res.user);
    } catch (err) {
      if (err?.status === 401) return;
      setError(err?.message || 'Could not load your dashboard. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [updateUser]);

  useEffect(() => {
    load();
  }, [load]);

  const stats = data?.stats || { scheduled: 0, scheduledToday: 0, published: 0, accountsConnected: 0, generations: 0 };
  const activities = data?.activities || [];
  const firstName = (user?.name || '').trim().split(/\s+/)[0];
  const hasAccounts = stats.accountsConnected > 0;

  return (
    <div className="space-y-6 sm:space-y-7">
      {/* Greeting */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-2xl font-extrabold tracking-[-0.03em] text-ink sm:text-[30px]">
            {greeting()}
            {firstName ? `, ${firstName}` : ''}! <span aria-hidden="true">👋</span>
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
            Here&apos;s what&apos;s happening with your social media today.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/dashboard/scheduler" className="btn-primary px-4 py-2.5 text-[13px]">
            <CalendarClock className="h-4 w-4" /> Schedule a post
          </Link>
          <Link
            to="/dashboard/ai-composer"
            className="btn-secondary hidden px-4 py-2.5 text-[13px] sm:inline-flex"
          >
            <Sparkles className="h-4 w-4 text-brand-500" /> Compose with AI
          </Link>
        </div>
      </div>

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

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 sm:gap-5">
        <StatCard
          label="Scheduled Posts"
          value={stats.scheduled}
          icon={CalendarClock}
          tone="bg-brand-50 text-brand-500"
          note={
            <>
              <TrendingUp className="h-3.5 w-3.5" /> +{stats.scheduledToday} today
            </>
          }
          noteClass="text-brand-600"
          loading={loading && !data}
        />
        <StatCard
          label="Published Posts"
          value={stats.published}
          icon={Send}
          tone="bg-emerald-50 text-emerald-600"
          note={
            <>
              <History className="h-3.5 w-3.5" /> All time
            </>
          }
          noteClass="text-slate-500"
          loading={loading && !data}
        />
        <StatCard
          label="Connected Accounts"
          value={stats.accountsConnected}
          icon={UsersRound}
          tone="bg-violet-50 text-violet-600"
          note={
            <>
              <span className={`relative flex h-2 w-2 ${hasAccounts ? '' : 'opacity-40'}`}>
                {hasAccounts && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />}
                <span className={`relative inline-flex h-2 w-2 rounded-full ${hasAccounts ? 'bg-emerald-500' : 'bg-slate-400'}`} />
              </span>
              {hasAccounts ? 'Active' : 'None connected'}
            </>
          }
          noteClass={hasAccounts ? 'text-emerald-600' : 'text-slate-500'}
          loading={loading && !data}
        />
      </div>

      {/* Recent activity */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-card">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <h3 className="text-base font-bold tracking-tight text-ink">Recent Activity</h3>
            {!loading || data ? (
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-500">
                {activities.length} {activities.length === 1 ? 'event' : 'events'}
              </span>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => load(true)}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-ink"
            title="Refresh activity"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading && data ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>

        {loading && !data ? (
          <div className="divide-y divide-slate-100">
            {[0, 1, 2].map((item) => (
              <div key={item} className="flex items-center gap-4 px-5 py-4 sm:px-6">
                <div className="h-10 w-10 animate-pulse rounded-xl bg-slate-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-2/3 animate-pulse rounded bg-slate-100" />
                  <div className="h-3 w-1/4 animate-pulse rounded bg-slate-100" />
                </div>
                <div className="h-5 w-16 animate-pulse rounded-full bg-slate-100" />
              </div>
            ))}
          </div>
        ) : activities.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-slate-50 text-slate-400">
              <Activity className="h-6 w-6" />
            </span>
            <h4 className="mt-4 text-sm font-bold text-ink">No activity yet</h4>
            <p className="mt-1.5 max-w-xs text-sm text-slate-500">
              Schedule your first post or generate a caption with AI, and everything will show up here.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <Link to="/dashboard/scheduler" className="btn-primary px-4 py-2.5 text-[13px]">
                Schedule a post <ArrowRight className="h-4 w-4" />
              </Link>
              {!hasAccounts && (
                <Link to="/dashboard/accounts" className="btn-secondary px-4 py-2.5 text-[13px]">
                  Connect an account
                </Link>
              )}
            </div>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {activities.map((item) => {
              const meta = ACTIVITY_META[item.type] || ACTIVITY_META.default;
              const Icon = meta.icon;
              const platforms = Array.isArray(item.meta?.platforms) ? item.meta.platforms : [];
              return (
                <li
                  key={item.id}
                  className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-slate-50/60 sm:flex-row sm:items-center sm:gap-4 sm:px-6"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center">
                    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${meta.tile}`}>
                      <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold leading-snug text-ink">{item.message}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                        {platforms.length > 0 && <PlatformStack platforms={platforms} size="xs" />}
                        <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                          <Clock3 className="h-3 w-3" /> {timeAgo(item.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 pl-[54px] sm:pl-0">
                    <span className={`chip ${meta.chip}`}>{meta.label}</span>
                    <span
                      className="hidden w-[118px] text-right text-xs text-slate-400 lg:block"
                      title={formatDateTime(item.createdAt, { year: true })}
                    >
                      {formatDateTime(item.createdAt)}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {!loading && !hasAccounts && data && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-brand-100 bg-gradient-to-r from-brand-50/80 via-white to-white px-5 py-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-brand-500 shadow-sm">
              <UsersRound className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-bold text-ink">Connect your first social account</p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                Link X, LinkedIn, Facebook or Instagram so Postler can start publishing for you.
              </p>
            </div>
          </div>
          <Link to="/dashboard/accounts" className="btn-primary shrink-0 px-4 py-2.5 text-[13px]">
            Connect account <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}
    </div>
  );
}
