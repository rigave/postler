import { Link } from 'react-router-dom';
import { ArrowRight, Check, Sparkles, Zap } from 'lucide-react';
import Logo from '../Logo.jsx';
import { PlatformIcon } from '../PlatformIcon.jsx';
import Reveal from '../Reveal.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

const PLANS = [
  {
    id: 'STARTER',
    name: 'Starter',
    price: 0,
    priceLabel: '$0',
    cadence: 'forever',
    description: 'For getting started',
    blurb: 'Everything you need to build a consistent posting habit and see Postler in action.',
    cta: 'Start for free',
    popular: false,
    features: [
      '2 connected social accounts',
      '10 scheduled posts per month',
      '5 AI caption credits per month',
      'Smart scheduling calendar',
      'Activity dashboard',
      'Community support',
    ],
  },
  {
    id: 'PRO',
    name: 'Pro',
    price: 29,
    priceLabel: '$29',
    cadence: 'per month',
    description: 'For growing creators & brands',
    blurb: 'Unlimited scheduling and more AI power for creators and brands ready to grow faster.',
    cta: 'Start 14-day free trial',
    popular: true,
    features: [
      'Everything in Starter',
      'Unlimited connected accounts',
      'Unlimited scheduled posts',
      '200 AI credits every month',
      'AI image generation',
      'Priority email support',
    ],
  },
  {
    id: 'AGENCY',
    name: 'Agency',
    price: 79,
    priceLabel: '$79',
    cadence: 'per month',
    description: 'For teams & agencies',
    blurb: 'Scale content across clients with unlimited AI, dedicated onboarding and priority support.',
    cta: 'Contact Sales',
    popular: false,
    features: [
      'Everything in Pro',
      'Unlimited AI credits',
      'Client workspaces & profiles',
      'Dedicated onboarding',
      'Priority support',
      'Custom AI brand voice',
    ],
  },
];

const SALES_EMAIL = import.meta.env.VITE_SALES_EMAIL || 'sales@mgworld.com';

function planHref(plan, user) {
  if (plan.id === 'AGENCY') return `mailto:${SALES_EMAIL}?subject=${encodeURIComponent('Postler Agency plan')}`;
  if (user) return plan.id === 'STARTER' ? '/dashboard' : `/dashboard?upgrade=${plan.id.toLowerCase()}`;
  return plan.id === 'STARTER' ? '/signup' : `/signup?plan=${plan.id.toLowerCase()}`;
}

/* ─────────────────────────────── Pricing ──────────────────────────────── */

export function Pricing() {
  const { user } = useAuth();

  return (
    <section
      id="pricing"
      className="relative scroll-mt-24 overflow-hidden bg-gradient-to-b from-[#FBF7F6] via-[#FFF9F7] to-white py-20 sm:py-28 lg:py-32"
    >
      <div className="pointer-events-none absolute left-1/2 top-24 h-72 w-[720px] -translate-x-1/2 rounded-full bg-brand-200/25 blur-3xl" aria-hidden="true" />
      <div className="relative mx-auto w-full max-w-7xl px-5 sm:px-8">
        <Reveal className="mx-auto max-w-3xl text-center">
          <span className="eyebrow border-white bg-white/85">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
            Simple pricing
          </span>
          <h2 className="mt-5 text-balance text-3xl font-extrabold leading-[1.1] tracking-[-0.035em] text-ink sm:text-4xl lg:text-[46px]">
            Plans for every stage of growth
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Start free and upgrade when you are ready. Simple monthly pricing, no hidden fees, cancel anytime.
          </p>
        </Reveal>

        <div className="mt-16 grid items-stretch gap-6 lg:grid-cols-3 lg:gap-6">
          {PLANS.map((plan, index) => {
            const dark = plan.popular;
            return (
              <Reveal key={plan.id} delay={index * 100} className="h-full">
                <article
                  className={`relative flex h-full flex-col rounded-3xl p-7 sm:p-8 ${
                    dark
                      ? 'border border-white/10 bg-ink text-white shadow-[0_35px_70px_-28px_rgba(15,23,42,0.65)] lg:-translate-y-3'
                      : 'border border-slate-200/80 bg-white text-ink shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:shadow-lift'
                  }`}
                >
                  {dark && (
                    <>
                      <div
                        className="pointer-events-none absolute inset-x-0 top-0 h-40 rounded-t-3xl bg-gradient-to-b from-brand-500/25 to-transparent"
                        aria-hidden="true"
                      />
                      <div
                        className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-brand-500/25 blur-3xl"
                        aria-hidden="true"
                      />
                      <span className="absolute -top-3.5 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-gradient-to-r from-brand-500 to-rose-500 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.13em] text-white shadow-glow">
                        <Sparkles className="h-3 w-3" /> Most popular
                      </span>
                    </>
                  )}

                  <div className="relative">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-bold tracking-tight">{plan.name}</h3>
                      {dark ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-white/80">
                          <Zap className="h-3 w-3 fill-brand-400 text-brand-400" /> Best value
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-500">
                          {plan.description}
                        </span>
                      )}
                    </div>
                    {dark && <p className="mt-1.5 text-xs font-medium text-white/55">{plan.description}</p>}

                    <div className="mt-6 flex items-end gap-1.5">
                      <span className={`text-5xl font-extrabold tracking-[-0.04em] ${dark ? 'text-white' : 'text-ink'}`}>
                        {plan.priceLabel}
                      </span>
                      <span className={`pb-1.5 text-sm font-medium ${dark ? 'text-white/55' : 'text-slate-500'}`}>
                        / {plan.cadence}
                      </span>
                    </div>
                    <p className={`mt-3 text-sm leading-relaxed ${dark ? 'text-white/70' : 'text-slate-600'}`}>{plan.blurb}</p>
                  </div>

                  <div className={`relative my-7 h-px ${dark ? 'bg-white/10' : 'bg-slate-100'}`} />

                  <ul className="relative flex-1 space-y-3.5">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-3 text-sm">
                        <span
                          className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${
                            dark ? 'bg-brand-500/20 text-brand-300' : 'bg-brand-50 text-brand-500'
                          }`}
                        >
                          <Check className="h-3 w-3" strokeWidth={3} />
                        </span>
                        <span className={dark ? 'text-white/85' : 'text-slate-700'}>{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="relative mt-8">
                    <Link
                      to={planHref(plan, user)}
                      className={`w-full ${dark ? 'btn-primary shadow-glow' : plan.id === 'AGENCY' ? 'btn-dark' : 'btn-secondary'} py-3.5`}
                    >
                      {plan.cta}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <p className={`mt-3 text-center text-xs ${dark ? 'text-white/45' : 'text-slate-400'}`}>
                      {plan.id === 'STARTER' && 'No credit card required'}
                      {plan.id === 'PRO' && 'No credit card required for trial · Cancel anytime'}
                      {plan.id === 'AGENCY' && 'Tailored onboarding for your team'}
                    </p>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>

        <Reveal delay={150} className="mt-10 text-center">
          <p className="text-sm text-slate-500">
            Prices in USD. Need a different currency or annual billing?{' '}
            <a href={`mailto:${SALES_EMAIL}`} className="font-semibold text-brand-600 underline-offset-4 hover:underline">
              Talk to us
            </a>
            .
          </p>
        </Reveal>
      </div>
    </section>
  );
}

/* ───────────────────────────────── CTA ────────────────────────────────── */

export function CtaSection() {
  const { user } = useAuth();

  return (
    <section className="relative bg-white pb-20 pt-4 sm:pb-28">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
        <Reveal>
          <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-brand-500 via-[#F43F5E] to-rose-500 px-6 py-14 text-center shadow-[0_35px_80px_-30px_rgba(244,63,94,0.7)] sm:rounded-[36px] sm:px-12 sm:py-20">
            <div className="pointer-events-none absolute inset-0 bg-dots opacity-60" aria-hidden="true" />
            <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-white/15 blur-2xl" aria-hidden="true" />
            <div className="pointer-events-none absolute -bottom-28 -right-16 h-80 w-80 rounded-full bg-amber-300/25 blur-3xl" aria-hidden="true" />

            {/* Floating platform icons */}
            <div className="pointer-events-none absolute left-10 top-1/2 hidden -translate-y-1/2 lg:block xl:left-16">
              <div className="flex -rotate-6 flex-col gap-3">
                <span className="animate-fade-up rounded-2xl bg-white/95 p-2.5 shadow-lift">
                  <PlatformIcon platform="twitter" size="lg" />
                </span>
                <span className="ml-6 animate-fade-up animation-delay-200 rounded-2xl bg-white/95 p-2.5 shadow-lift">
                  <PlatformIcon platform="linkedin" size="md" />
                </span>
              </div>
            </div>
            <div className="pointer-events-none absolute right-10 top-1/2 hidden -translate-y-1/2 lg:block xl:right-16">
              <div className="flex rotate-6 flex-col items-end gap-3">
                <span className="animate-fade-up animation-delay-100 rounded-2xl bg-white/95 p-2.5 shadow-lift">
                  <PlatformIcon platform="instagram" size="lg" />
                </span>
                <span className="mr-6 animate-fade-up animation-delay-300 rounded-2xl bg-white/95 p-2.5 shadow-lift">
                  <PlatformIcon platform="facebook" size="md" />
                </span>
              </div>
            </div>

            <div className="relative mx-auto max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-white backdrop-blur">
                <Sparkles className="h-3.5 w-3.5" /> Your content, on autopilot
              </span>
              <h2 className="mt-6 text-balance text-3xl font-extrabold leading-[1.08] tracking-[-0.035em] text-white sm:text-4xl lg:text-[50px]">
                Automate your social media today
              </h2>
              <p className="mx-auto mt-5 max-w-xl text-balance text-base leading-relaxed text-white/85 sm:text-lg">
                Join 2,400+ creators and brands who save hours every week. Start free — no credit card required.
              </p>
              <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link
                  to={user ? '/dashboard' : '/signup'}
                  className="btn w-full bg-white px-7 py-3.5 text-[15px] text-ink shadow-lift hover:-translate-y-0.5 hover:bg-slate-50 sm:w-auto"
                >
                  {user ? 'Open Dashboard' : 'Get Started Free'} <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#pricing"
                  className="btn w-full border border-white/40 bg-white/10 px-7 py-3.5 text-[15px] text-white backdrop-blur hover:bg-white/20 sm:w-auto"
                >
                  View Pricing
                </a>
              </div>
              <p className="mt-6 text-xs font-medium text-white/65">Free forever plan · Setup takes less than 2 minutes</p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ──────────────────────────────── Footer ──────────────────────────────── */

const FOOTER_COLUMNS = [
  {
    title: 'Product',
    links: [
      { label: 'Features', href: '#features' },
      { label: 'How it works', href: '#how-it-works' },
      { label: 'Pricing', href: '#pricing' },
      { label: 'Sign in', to: '/signin' },
      { label: 'Get started', to: '/signup' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'Customer stories', href: '#testimonials' },
      { label: 'Contact us', href: `mailto:${SALES_EMAIL}` },
      { label: 'Create account', to: '/signup' },
      { label: 'Sign in', to: '/signin' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacy Policy', to: '/privacy' },
      { label: 'Terms of Service', to: '/terms' },
      { label: 'Cookie Policy', to: '/cookies' },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-slate-200/80 bg-white">
      <div className="mx-auto w-full max-w-7xl px-5 py-14 sm:px-8 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div className="max-w-sm">
            <Logo to="/" size="md" />
            <p className="mt-5 text-sm leading-relaxed text-slate-600">
              The AI-powered social media scheduler that helps creators and brands create, plan and publish consistent
              content — without the busywork.
            </p>
            <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-brand-100 bg-brand-50/70 px-3 py-1.5 text-xs font-semibold text-brand-600">
              <Sparkles className="h-3.5 w-3.5" /> Proudly built by MG World
            </p>
          </div>

          {FOOTER_COLUMNS.map((column) => (
            <div key={column.title}>
              <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">{column.title}</h3>
              <ul className="mt-4 space-y-3">
                {column.links.map((link) => (
                  <li key={link.label}>
                    {link.to ? (
                      <Link to={link.to} className="text-sm text-slate-600 transition-colors hover:text-brand-600">
                        {link.label}
                      </Link>
                    ) : (
                      <a href={link.href} className="text-sm text-slate-600 transition-colors hover:text-brand-600">
                        {link.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-slate-100 pt-6 sm:flex-row">
          <p className="text-center text-xs text-slate-500 sm:text-left">
            &copy; {new Date().getFullYear()} Postler by MG World. All rights reserved.
          </p>
          <p className="text-xs text-slate-400">Schedule smarter. Grow faster.</p>
        </div>
      </div>
    </footer>
  );
}
