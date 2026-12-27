import { useCallback, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  CalendarClock,
  Crown,
  LayoutDashboard,
  LogOut,
  Menu,
  Sparkles,
  UsersRound,
  X,
} from 'lucide-react';
import Logo from './Logo.jsx';
import UpgradeModal from './UpgradeModal.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/dashboard/accounts', label: 'Accounts', icon: UsersRound },
  { to: '/dashboard/scheduler', label: 'Scheduler', icon: CalendarClock },
  { to: '/dashboard/ai-composer', label: 'AI Composer', icon: Sparkles },
];

const PAGE_TITLES = {
  '/dashboard': 'Dashboard',
  '/dashboard/accounts': 'Accounts',
  '/dashboard/scheduler': 'Scheduler',
  '/dashboard/ai-composer': 'AI Composer',
};

function initialsOf(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'U';
  return (parts[0][0] + (parts[1]?.[0] || '')).toUpperCase();
}

function planLabel(user) {
  if (!user) return 'Starter';
  if (user.plan === 'PRO') return user.planStatus === 'TRIALING' ? 'Pro trial' : 'Pro';
  if (user.plan === 'AGENCY') return 'Agency';
  return 'Starter';
}

function SidebarContent({ onNavigate, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleSignOut() {
    logout();
    navigate('/', { replace: true });
  }

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-[76px] shrink-0 items-center justify-between px-6">
        <Logo to="/dashboard" size="md" onClick={onClose} />
        <button
          type="button"
          onClick={onClose}
          className="grid h-9 w-9 place-items-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-ink lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 scrollbar-slim">
        <p className="mb-2.5 px-3.5 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Menu</p>
        <nav className="space-y-1.5" aria-label="Dashboard navigation">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
            >
              {({ isActive }) => (
                <>
                  <item.icon className={`h-[18px] w-[18px] shrink-0 ${isActive ? 'text-brand-500' : 'text-slate-400'}`} strokeWidth={2} />
                  <span>{item.label}</span>
                  {isActive && (
                    <span className="absolute right-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-l-full bg-brand-500" aria-hidden="true" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="mt-7 rounded-2xl border border-slate-200/80 bg-gradient-to-b from-[#FFF8F7] to-white p-4">
          <div className="flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand-50 text-brand-500">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <p className="text-xs font-bold text-ink">Postler AI tip</p>
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-slate-500">
            Consistency beats perfection. Schedule three posts a week and let Postler AI draft the first one for you.
          </p>
        </div>
      </div>

      <div className="shrink-0 border-t border-slate-100 p-4">
        <div className="flex items-center gap-3 rounded-xl px-1.5 py-1.5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-rose-500 text-sm font-bold text-white shadow-sm">
            {initialsOf(user?.name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-ink">{user?.name || 'Your account'}</p>
            <p className="truncate text-xs text-slate-500">{user?.email || ''}</p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            title="Sign out"
            aria-label="Sign out"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-slate-400 transition hover:bg-red-50 hover:text-red-500"
          >
            <LogOut className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function DashboardLayout() {
  const { user, demoMode } = useAuth();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();

  const title = PAGE_TITLES[location.pathname] || 'Dashboard';
  const upgradeParam = (searchParams.get('upgrade') || '').toLowerCase();

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (upgradeParam === 'pro' || upgradeParam === 'agency') setUpgradeOpen(true);
  }, [upgradeParam]);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [drawerOpen]);

  const openUpgrade = useCallback(() => setUpgradeOpen(true), []);

  const closeUpgrade = useCallback(() => {
    setUpgradeOpen(false);
    if (upgradeParam) {
      const next = new URLSearchParams(searchParams);
      next.delete('upgrade');
      setSearchParams(next, { replace: true });
    }
  }, [upgradeParam, searchParams, setSearchParams]);

  const isStarter = !user || user.plan === 'STARTER';
  const plan = planLabel(user);

  return (
    <div className="min-h-screen bg-[#FAFAFB]">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[260px] border-r border-slate-200/80 lg:block">
        <SidebarContent />
      </aside>

      {/* Mobile drawer */}
      <div
        className={`fixed inset-0 z-50 bg-ink/45 backdrop-blur-sm transition-opacity duration-200 lg:hidden ${
          drawerOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={() => setDrawerOpen(false)}
        aria-hidden="true"
      />
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[280px] max-w-[86vw] border-r border-slate-200 bg-white shadow-2xl transition-transform duration-300 ease-out lg:hidden ${
          drawerOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Mobile navigation"
      >
        <SidebarContent onNavigate={() => setDrawerOpen(false)} onClose={() => setDrawerOpen(false)} />
      </aside>

      <div className="flex min-h-screen flex-col lg:pl-[260px]">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
          <div className="flex h-[72px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-ink transition hover:bg-slate-50 lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-[19px] font-extrabold tracking-[-0.025em] text-ink sm:text-[22px]">{title}</h1>
                <p className="hidden truncate text-[12px] text-slate-500 sm:block sm:text-[13px]">
                  Manage and automate your social presence
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {demoMode && (
                <span
                  title="Demo mode — your data is saved in this browser only"
                  className="hidden items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-700 sm:inline-flex"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" /> Demo mode
                </span>
              )}
              <button
                type="button"
                onClick={openUpgrade}
                className={`inline-flex items-center gap-1.5 rounded-full border py-1.5 pl-3 pr-1.5 text-xs font-bold transition ${
                  isStarter
                    ? 'border-brand-200 bg-brand-50/60 text-brand-600 hover:border-brand-300 hover:bg-brand-50'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
                aria-label="View plans and upgrade"
              >
                <Crown className="h-3.5 w-3.5" />
                <span>{plan}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    isStarter ? 'bg-brand-500 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {isStarter ? 'Upgrade' : 'Manage'}
                </span>
              </button>
            </div>
          </div>
        </header>

        <main className="relative flex-1">
          <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <Outlet context={{ openUpgrade }} />
          </div>
        </main>
      </div>

      <UpgradeModal open={upgradeOpen} onClose={closeUpgrade} />
    </div>
  );
}
