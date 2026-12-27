import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck2,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Heart,
  LayoutDashboard,
  Lock,
  PlayCircle,
  Send,
  Sparkles,
  Star,
  TrendingUp,
  Users,
  WandSparkles,
} from 'lucide-react';
import Logo from '../Logo.jsx';
import { PlatformIcon, PlatformStack } from '../PlatformIcon.jsx';
import Reveal from '../Reveal.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

const MOCK_STATS = [
  { label: 'Scheduled', value: '12', note: '+3 this week', icon: CalendarClock, tone: 'bg-brand-50 text-brand-500' },
  { label: 'Published', value: '48', note: 'All time', icon: Send, tone: 'bg-emerald-50 text-emerald-600' },
  { label: 'Accounts', value: '4', note: 'Connected', icon: Users, tone: 'bg-violet-50 text-violet-600' },
  { label: 'AI Rules', value: '3', note: 'Active', icon: Sparkles, tone: 'bg-amber-50 text-amber-600' },
];

const MOCK_ACTIVITY = [
  {
    title: 'Published to X and LinkedIn',
    detail: 'Launch week announcement',
    time: '2h ago',
    chip: 'Published',
    chipClass: 'bg-emerald-50 text-emerald-700',
    icon: Send,
    tone: 'bg-emerald-50 text-emerald-600',
  },
  {
    title: 'Published to Instagram and Facebook',
    detail: 'Behind the scenes at MG World',
    time: '5h ago',
    chip: 'Published',
    chipClass: 'bg-emerald-50 text-emerald-700',
    icon: Send,
    tone: 'bg-sky-50 text-sky-600',
  },
  {
    title: 'AI generated a new caption',
    detail: 'New eco-friendly coffee beans',
    time: '1d ago',
    chip: 'AI',
    chipClass: 'bg-violet-50 text-violet-700',
    icon: WandSparkles,
    tone: 'bg-violet-50 text-violet-600',
  },
  {
    title: 'Scheduled a post',
    detail: 'Weekly tips thread · Tomorrow, 9:00 AM',
    time: '1d ago',
    chip: 'Scheduled',
    chipClass: 'bg-brand-50 text-brand-600',
    icon: CalendarCheck2,
    tone: 'bg-brand-50 text-brand-500',
  },
];

const MOCK_SIDEBAR = [
  { label: 'Dashboard', icon: LayoutDashboard, active: true },
  { label: 'Accounts', icon: Users },
  { label: 'Scheduler', icon: CalendarClock },
  { label: 'AI Composer', icon: Sparkles },
];

const WEEK_BARS = [
  { day: 'Mon', value: 42 },
  { day: 'Tue', value: 68 },
  { day: 'Wed', value: 92, active: true },
  { day: 'Thu', value: 56 },
  { day: 'Fri', value: 78 },
  { day: 'Sat', value: 34 },
  { day: 'Sun', value: 48 },
];

function HeroMockup() {
  return (
    <div className="relative mx-auto mt-16 w-full max-w-6xl animate-fade-up animation-delay-300 sm:mt-20">
      {/* Decorative gradient frame behind the browser */}
      <div className="pointer-events-none absolute -inset-x-10 -top-8 bottom-10 -z-10 rounded-[40px] bg-gradient-to-br from-brand-200/60 via-rose-100/40 to-amber-100/50 blur-2xl" />
      <div className="pointer-events-none absolute inset-x-10 -bottom-6 -z-10 h-24 rounded-full bg-brand-500/20 blur-3xl" />

      {/* Floating cards */}
      <div className="absolute -left-8 top-28 z-20 hidden animate-fade-up animation-delay-500 items-center gap-3 rounded-2xl border border-slate-200/70 bg-white/95 px-4 py-3 shadow-lift backdrop-blur xl:flex">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-5 w-5" />
        </span>
        <div>
          <p className="text-xs font-bold text-ink">Post published</p>
          <p className="mt-0.5 text-[11px] text-slate-500">X &amp; LinkedIn · just now</p>
        </div>
        <PlatformStack platforms={['twitter', 'linkedin']} size="xs" className="ml-1" />
      </div>

      <div className="absolute -right-7 top-20 z-20 hidden animate-fade-up animation-delay-700 items-center gap-3 rounded-2xl border border-slate-200/70 bg-white/95 px-4 py-3 shadow-lift backdrop-blur xl:flex">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-rose-500 text-white">
          <Sparkles className="h-[18px] w-[18px]" />
        </span>
        <div>
          <p className="text-xs font-bold text-ink">Caption ready ✨</p>
          <p className="mt-0.5 text-[11px] text-slate-500">Generated in 3.2s</p>
        </div>
      </div>

      <div className="absolute -bottom-7 -right-4 z-20 hidden animate-fade-up animation-delay-700 items-center gap-3 rounded-2xl border border-slate-200/70 bg-white/95 px-4 py-3 shadow-lift backdrop-blur xl:flex">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
          <TrendingUp className="h-5 w-5" />
        </span>
        <div>
          <p className="text-xs font-bold text-ink">Engagement up 42%</p>
          <p className="mt-0.5 text-[11px] text-slate-500">vs. last 30 days</p>
        </div>
      </div>

      {/* Browser window */}
      <div className="relative z-10 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_45px_100px_-35px_rgba(15,23,42,0.45)] sm:rounded-[22px]">
        {/* Browser chrome */}
        <div className="flex items-center gap-3 border-b border-slate-200/80 bg-[#F7F8FA] px-4 py-3 sm:px-5">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F57]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#FEBC2E]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#28C840]" />
          </div>
          <div className="mx-auto flex w-full max-w-xs items-center justify-center gap-1.5 rounded-lg border border-slate-200/70 bg-white px-3 py-1.5 text-[11px] font-medium text-slate-500 shadow-sm sm:max-w-sm">
            <Lock className="h-3 w-3 text-emerald-500" />
            app.postler.com/dashboard
          </div>
          <div className="hidden w-10 sm:block" />
        </div>

        <div className="flex bg-[#FBFBFD]">
          {/* Sidebar */}
          <aside className="hidden w-[196px] shrink-0 flex-col border-r border-slate-200/70 bg-white p-4 sm:flex lg:w-[212px]">
            <Logo to={null} size="sm" className="px-1.5" />
            <p className="mb-2 mt-7 px-2 text-[9px] font-bold uppercase tracking-[0.2em] text-slate-400">Menu</p>
            <div className="space-y-1">
              {MOCK_SIDEBAR.map((item) => (
                <div
                  key={item.label}
                  className={`relative flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[12px] font-medium ${
                    item.active ? 'bg-brand-50 font-semibold text-brand-600' : 'text-slate-500'
                  }`}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                  {item.active && <span className="absolute right-0 top-1/2 h-4 w-1 -translate-y-1/2 rounded-l-full bg-brand-500" />}
                </div>
              ))}
            </div>
            <div className="mt-8 rounded-xl border border-slate-100 bg-slate-50/80 p-3">
              <div className="flex items-center gap-2">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand-500 text-[11px] font-bold text-white">M</span>
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-semibold text-ink">MG World</p>
                  <p className="truncate text-[9px] text-slate-400">Starter plan</p>
                </div>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-200">
                <div className="h-full w-2/3 rounded-full bg-brand-500" />
              </div>
              <p className="mt-2 text-[9px] text-slate-500">7 of 10 posts scheduled</p>
            </div>
          </aside>

          {/* Main */}
          <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-7">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h3 className="text-[19px] font-bold tracking-tight text-ink sm:text-[22px]">Dashboard</h3>
                <p className="mt-1 text-[11px] text-slate-500 sm:text-xs">Manage and automate your social presence</p>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-semibold text-slate-600 shadow-sm">
                <Sparkles className="h-3.5 w-3.5 text-brand-500" />
                New AI post
              </div>
            </div>

            {/* Stat cards */}
            <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
              {MOCK_STATS.map((stat) => (
                <div key={stat.label} className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">{stat.label}</p>
                      <p className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink">{stat.value}</p>
                    </div>
                    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${stat.tone}`}>
                      <stat.icon className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-2 text-[10px] font-medium text-slate-500">{stat.note}</p>
                </div>
              ))}
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-[1.65fr_1fr]">
              {/* Recent activity */}
              <div className="rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                  <h4 className="text-[13px] font-bold text-ink">Recent Activity</h4>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">4 events</span>
                </div>
                <div className="divide-y divide-slate-100">
                  {MOCK_ACTIVITY.map((item) => (
                    <div key={item.title} className="flex items-center gap-3 px-4 py-3">
                      <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${item.tone}`}>
                        <item.icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12px] font-semibold text-ink">{item.title}</p>
                        <p className="truncate text-[10px] text-slate-500">{item.detail}</p>
                      </div>
                      <span className={`hidden shrink-0 rounded-full px-2 py-0.5 text-[9px] font-semibold sm:inline-flex ${item.chipClass}`}>
                        {item.chip}
                      </span>
                      <span className="w-10 shrink-0 text-right text-[10px] text-slate-400">{item.time}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Weekly chart */}
              <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="text-[13px] font-bold text-ink">Posting this week</h4>
                    <p className="mt-0.5 text-[10px] text-slate-500">14 posts scheduled</p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                    <TrendingUp className="h-3 w-3" /> 18%
                  </span>
                </div>
                <div className="mt-5 flex h-28 items-end justify-between gap-2">
                  {WEEK_BARS.map((bar) => (
                    <div key={bar.day} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                      <div className="flex w-full flex-1 items-end">
                        <div
                          className={`w-full rounded-t-md transition-all ${
                            bar.active
                              ? 'bg-gradient-to-t from-brand-600 to-brand-400 shadow-[0_4px_12px_-2px_rgba(255,59,79,0.5)]'
                              : 'bg-brand-100'
                          }`}
                          style={{ height: `${bar.value}%` }}
                        />
                      </div>
                      <span className={`text-[9px] font-medium ${bar.active ? 'text-brand-600' : 'text-slate-400'}`}>{bar.day}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-medium text-slate-500">
                    <Clock3 className="h-3 w-3 text-brand-500" /> Best time today
                  </span>
                  <span className="text-[10px] font-bold text-ink">9:00 AM</span>
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}

export default function Hero() {
  const { user } = useAuth();

  return (
    <section className="relative overflow-hidden bg-[#FFF9F7]">
      {/* Background decoration */}
      <div className="pointer-events-none absolute inset-0 bg-grid mask-fade-b opacity-70" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-40 -top-48 h-[560px] w-[560px] rounded-full bg-brand-300/25 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -left-48 top-24 h-[480px] w-[480px] rounded-full bg-amber-200/30 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute left-1/2 top-[38%] h-[420px] w-[820px] -translate-x-1/2 rounded-full bg-white/70 blur-3xl" aria-hidden="true" />

      <div className="relative mx-auto w-full max-w-7xl px-5 pb-20 pt-14 sm:px-8 sm:pt-20 lg:pb-24 lg:pt-24">
        <div className="mx-auto max-w-4xl text-center">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200/70 bg-white/85 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.15em] text-brand-600 shadow-sm backdrop-blur sm:text-xs">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-400 opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-brand-500" />
              </span>
              <Sparkles className="h-3.5 w-3.5" />
              AI-Powered Social Media Automation
            </span>
          </div>

          <h1 className="mt-6 animate-fade-up animation-delay-100 text-balance text-[42px] font-extrabold leading-[1.04] tracking-[-0.045em] text-ink sm:text-6xl lg:text-[78px]">
            Schedule smarter.
            <br />
            <span className="relative inline-block pb-1 italic text-brand-500">
              Grow faster.
              <svg
                className="absolute -bottom-2 left-0 h-3 w-full text-brand-300/80 sm:-bottom-3 sm:h-4"
                viewBox="0 0 320 16"
                fill="none"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path d="M4 11.5C68 4.5 151 3 225 6.5c34 1.6 64 4 91 6" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
              </svg>
            </span>
          </h1>

          <p className="mx-auto mt-7 max-w-2xl animate-fade-up animation-delay-200 text-balance text-base leading-relaxed text-slate-600 sm:text-lg">
            Postler is the AI-powered scheduler that helps you create, plan and publish content across X, LinkedIn,
            Facebook and Instagram — all from one beautifully simple workspace.
          </p>

          <div className="mt-9 flex animate-fade-up animation-delay-300 flex-col items-center justify-center gap-3 sm:flex-row">
            <Link to={user ? '/dashboard' : '/signup'} className="btn-primary w-full px-7 py-3.5 text-[15px] sm:w-auto">
              {user ? 'Open Dashboard' : 'Start for free'} <ArrowRight className="h-4 w-4" />
            </Link>
            <a href="#how-it-works" className="btn-secondary w-full px-7 py-3.5 text-[15px] sm:w-auto">
              <PlayCircle className="h-5 w-5 text-brand-500" /> See how it works
            </a>
          </div>

          <div className="mt-8 flex animate-fade-up animation-delay-500 flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
            <div className="flex -space-x-2.5">
              {[
                { text: 'SK', bg: 'from-rose-400 to-brand-500' },
                { text: 'ML', bg: 'from-violet-500 to-indigo-500' },
                { text: 'PD', bg: 'from-amber-400 to-orange-500' },
                { text: 'MG', bg: 'from-emerald-400 to-teal-500' },
              ].map((avatar) => (
                <span
                  key={avatar.text}
                  className={`grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br ${avatar.bg} text-[10px] font-bold text-white ring-2 ring-[#FFF9F7]`}
                >
                  {avatar.text}
                </span>
              ))}
            </div>
            <div className="flex flex-col items-center gap-1 sm:flex-row sm:gap-2.5">
              <span className="flex items-center gap-0.5 text-amber-400" aria-label="Rated 4.9 out of 5">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Star key={index} className="h-3.5 w-3.5 fill-current" />
                ))}
              </span>
              <p className="text-xs font-medium text-slate-500 sm:text-sm">
                Trusted by <span className="font-bold text-ink">2,400+</span> creators and growing brands
              </p>
            </div>
          </div>
        </div>

        <HeroMockup />
      </div>
    </section>
  );
}
