import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Compass } from 'lucide-react';
import Logo from '../components/Logo.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function NotFound() {
  const { user } = useAuth();
  const location = useLocation();

  useEffect(() => {
    document.title = 'Page not found · Postler';
  }, []);

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#FFF9F7] px-5 py-16 text-center">
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-60" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-brand-200/40 blur-3xl" aria-hidden="true" />
      <div className="relative">
        <Logo to="/" size="md" />
        <p className="mt-10 text-[92px] font-extrabold leading-none tracking-[-0.06em] text-brand-500 sm:text-[128px]">404</p>
        <h1 className="-mt-2 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">This page took an unscheduled break.</h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-600 sm:text-base">
          We couldn&apos;t find <span className="font-semibold text-slate-800">{location.pathname}</span>. Let&apos;s get you back to
          growing your social presence.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link to={user ? '/dashboard' : '/'} className="btn-primary w-full px-6 py-3 sm:w-auto">
            {user ? 'Open Dashboard' : 'Back to home'} <ArrowRight className="h-4 w-4" />
          </Link>
          {!user && (
            <Link to="/signin" className="btn-secondary w-full px-6 py-3 sm:w-auto">
              <Compass className="h-4 w-4" /> Sign in
            </Link>
          )}
          {user && (
            <Link to="/dashboard/scheduler" className="btn-secondary w-full px-6 py-3 sm:w-auto">
              <ArrowLeft className="h-4 w-4" /> Go to Scheduler
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
