import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import Logo from '../components/Logo.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const EMAIL_RE = /^\S+@\S+\.\S+$/;

function AuthShell({ children, footer }) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#F5F6F8]">
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-50" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-40 -top-40 h-[460px] w-[460px] rounded-full bg-brand-300/25 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-48 -left-32 h-[440px] w-[440px] rounded-full bg-amber-200/35 blur-3xl" aria-hidden="true" />

      <div className="relative flex flex-1 flex-col items-center justify-center px-4 py-10 sm:px-6 sm:py-14">
        <div className="w-full max-w-[448px] animate-scale-in">
          <div className="rounded-[24px] border border-slate-200/80 bg-white p-7 shadow-[0_30px_70px_-32px_rgba(15,23,42,0.28)] sm:p-9">
            {children}
          </div>
          {footer}
          <div className="mt-6 flex items-center justify-center">
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-lg px-2 py-1 text-sm font-medium text-slate-500 transition-colors hover:text-ink"
            >
              <ArrowLeft className="h-4 w-4" /> Back to home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function AuthLogo() {
  return (
    <div className="flex justify-center">
      <Logo to="/" size="lg" />
    </div>
  );
}

function ErrorAlert({ message }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200/80 bg-red-50 px-3.5 py-3 text-sm text-red-700"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <span className="leading-snug">{message}</span>
    </div>
  );
}

function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 text-xs font-medium text-red-600">
      {message}
    </p>
  );
}

/* ──────────────────────────────── Sign In ─────────────────────────────── */

export function SignIn() {
  const { user, loading: authLoading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const planParam = (searchParams.get('plan') || '').toLowerCase();
  const wantedPlan = ['pro', 'agency'].includes(planParam) ? planParam : '';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Sign in · Postler';
  }, []);

  if (!authLoading && user) {
    return <Navigate to={`/dashboard${wantedPlan ? `?upgrade=${wantedPlan}` : ''}`} replace />;
  }

  const redirectTo = location.state?.from?.pathname
    ? `${location.state.from.pathname}${location.state.from.search || ''}`
    : `/dashboard${wantedPlan ? `?upgrade=${wantedPlan}` : ''}`;

  function validate() {
    const next = {};
    if (!email.trim()) next.email = 'Please enter your email address.';
    else if (!EMAIL_RE.test(email.trim())) next.email = 'Enter a valid email address.';
    if (!password) next.password = 'Please enter your password.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (!validate()) return;
    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err?.message || 'Could not sign you in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell>
      <AuthLogo />
      <div className="mt-6 text-center">
        <h1 className="text-[26px] font-extrabold leading-tight tracking-[-0.03em] text-ink">Sign in to your Dashboard</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          Welcome back! Enter your details to keep growing your social presence.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-4">
        <ErrorAlert message={error} />

        <div>
          <label htmlFor="signin-email" className="sr-only">
            Email
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />
            <input
              id="signin-email"
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="Email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
              }}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'signin-email-error' : undefined}
              className={`field py-3.5 pl-11 pr-4 ${errors.email ? 'border-red-300 focus:border-red-400 focus:ring-red-500/10' : ''}`}
            />
          </div>
          <FieldError id="signin-email-error" message={errors.email} />
        </div>

        <div>
          <label htmlFor="signin-password" className="sr-only">
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />
            <input
              id="signin-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
              }}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'signin-password-error' : undefined}
              className={`field py-3.5 pl-11 pr-12 ${
                errors.password ? 'border-red-300 focus:border-red-400 focus:ring-red-500/10' : ''
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              tabIndex={-1}
            >
              {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
            </button>
          </div>
          <FieldError id="signin-password-error" message={errors.password} />
        </div>

        <button type="submit" disabled={submitting} className="btn-primary mt-2 w-full py-3.5 text-[15px]">
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Signing in…
            </>
          ) : (
            <>
              Sign In <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      <p className="mt-7 text-center text-sm text-slate-500">
        Don&apos;t have an account?{' '}
        <Link
          to={`/signup${wantedPlan ? `?plan=${wantedPlan}` : ''}`}
          className="font-bold text-brand-600 underline-offset-4 transition hover:text-brand-700 hover:underline"
        >
          Create one free
        </Link>
      </p>
    </AuthShell>
  );
}

/* ──────────────────────────────── Sign Up ─────────────────────────────── */

export function SignUp() {
  const { user, loading: authLoading, register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const planParam = (searchParams.get('plan') || '').toLowerCase();
  const wantedPlan = ['pro', 'agency'].includes(planParam) ? planParam : '';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = wantedPlan ? `Create account · ${wantedPlan === 'pro' ? 'Pro' : 'Agency'} · Postler` : 'Create account · Postler';
  }, [wantedPlan]);

  if (!authLoading && user) {
    return <Navigate to={`/dashboard${wantedPlan ? `?upgrade=${wantedPlan}` : ''}`} replace />;
  }

  function validate() {
    const next = {};
    if (!name.trim()) next.name = 'Please enter your name.';
    else if (name.trim().length < 2) next.name = 'Name must be at least 2 characters.';
    if (!email.trim()) next.email = 'Please enter your email address.';
    else if (!EMAIL_RE.test(email.trim())) next.email = 'Enter a valid email address.';
    if (!password) next.password = 'Please create a password.';
    else if (password.length < 8) next.password = 'Password must be at least 8 characters.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (!validate()) return;
    setSubmitting(true);
    try {
      await register({ name: name.trim(), email: email.trim(), password });
      navigate(`/dashboard${wantedPlan ? `?upgrade=${wantedPlan}` : ''}`, { replace: true });
    } catch (err) {
      setError(err?.message || 'Could not create your account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  const signInLink = wantedPlan ? `/signin?plan=${wantedPlan}` : '/signin';

  return (
    <AuthShell>
      <AuthLogo />
      <div className="mt-6 text-center">
        <h1 className="text-[26px] font-extrabold leading-tight tracking-[-0.03em] text-ink">Create your Postler account</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          {wantedPlan
            ? `Create your free account to continue with the ${wantedPlan === 'pro' ? 'Pro' : 'Agency'} plan.`
            : 'Start scheduling smarter in less than two minutes. No credit card required.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-4">
        <ErrorAlert message={error} />

        <div>
          <label htmlFor="signup-name" className="sr-only">
            Name
          </label>
          <div className="relative">
            <UserRound className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />
            <input
              id="signup-name"
              name="name"
              type="text"
              autoComplete="name"
              placeholder="Name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'signup-name-error' : undefined}
              className={`field py-3.5 pl-11 pr-4 ${errors.name ? 'border-red-300 focus:border-red-400 focus:ring-red-500/10' : ''}`}
            />
          </div>
          <FieldError id="signup-name-error" message={errors.name} />
        </div>

        <div>
          <label htmlFor="signup-email" className="sr-only">
            Email
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />
            <input
              id="signup-email"
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="Email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
              }}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'signup-email-error' : undefined}
              className={`field py-3.5 pl-11 pr-4 ${errors.email ? 'border-red-300 focus:border-red-400 focus:ring-red-500/10' : ''}`}
            />
          </div>
          <FieldError id="signup-email-error" message={errors.email} />
        </div>

        <div>
          <label htmlFor="signup-password" className="sr-only">
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />
            <input
              id="signup-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Password (8+ characters)"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
              }}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'signup-password-error' : 'signup-password-hint'}
              className={`field py-3.5 pl-11 pr-12 ${
                errors.password ? 'border-red-300 focus:border-red-400 focus:ring-red-500/10' : ''
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              tabIndex={-1}
            >
              {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
            </button>
          </div>
          <FieldError id="signup-password-error" message={errors.password} />
          {!errors.password && (
            <p id="signup-password-hint" className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5" /> Use at least 8 characters for a secure password.
            </p>
          )}
        </div>

        <button type="submit" disabled={submitting} className="btn-primary mt-2 w-full py-3.5 text-[15px]">
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Creating account…
            </>
          ) : (
            <>
              Sign Up <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      <p className="mt-5 text-center text-xs leading-relaxed text-slate-400">
        By signing up, you agree to our{' '}
        <Link to="/terms" className="font-medium text-slate-500 underline-offset-2 hover:underline">
          Terms
        </Link>{' '}
        and{' '}
        <Link to="/privacy" className="font-medium text-slate-500 underline-offset-2 hover:underline">
          Privacy Policy
        </Link>
        .
      </p>

      <p className="mt-5 text-center text-sm text-slate-500">
        Already have an account?{' '}
        <Link to={signInLink} className="font-bold text-brand-600 underline-offset-4 transition hover:text-brand-700 hover:underline">
          Sign In
        </Link>
      </p>
    </AuthShell>
  );
}
