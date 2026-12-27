import {
  ArrowRight,
  CalendarCheck2,
  CalendarClock,
  Hash,
  LayoutDashboard,
  PenLine,
  PlugZap,
  Send,
  Share2,
  Sparkles,
  Star,
} from 'lucide-react';
import { PlatformStack } from '../PlatformIcon.jsx';
import Reveal from '../Reveal.jsx';

/* ─────────────────────────────── Features ─────────────────────────────── */

const FEATURES = [
  {
    title: 'Smart Scheduling',
    description:
      'Plan once and let Postler publish at the perfect time across every connected platform — while you focus on creating.',
    icon: CalendarClock,
    tone: 'bg-brand-50 text-brand-500 ring-brand-100',
    dot: 'bg-brand-500',
  },
  {
    title: 'AI Content Generator',
    description:
      'Turn a one-line idea into a polished caption with relevant hashtags and an on-brand tone in just a few seconds.',
    icon: Sparkles,
    tone: 'bg-violet-50 text-violet-600 ring-violet-100',
    dot: 'bg-violet-500',
  },
  {
    title: 'Activity Dashboard',
    description:
      'See everything at a glance — what is scheduled, what has been published and how your social presence is growing.',
    icon: LayoutDashboard,
    tone: 'bg-sky-50 text-sky-600 ring-sky-100',
    dot: 'bg-sky-500',
  },
  {
    title: 'Multi-Platform',
    description:
      'Manage X, LinkedIn, Facebook and Instagram from one clean workspace. Connect your accounts in a couple of clicks.',
    icon: Share2,
    tone: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
    dot: 'bg-emerald-500',
  },
  {
    title: 'Instant Publishing',
    description:
      'Hit publish immediately or let scheduled posts go live automatically at the right moment. No reminders, no missed posts.',
    icon: Send,
    tone: 'bg-amber-50 text-amber-600 ring-amber-100',
    dot: 'bg-amber-500',
  },
  {
    title: 'Hashtag Suggestions',
    description:
      'Reach the right audience with smart, relevant hashtags suggested for every post — no guesswork, no endless research.',
    icon: Hash,
    tone: 'bg-rose-50 text-rose-600 ring-rose-100',
    dot: 'bg-rose-500',
  },
];

export function Features() {
  return (
    <section id="features" className="relative scroll-mt-24 bg-white py-20 sm:py-28 lg:py-32">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
        <Reveal className="mx-auto max-w-3xl text-center">
          <span className="eyebrow">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
            Everything you need
          </span>
          <h2 className="mt-5 text-balance text-3xl font-extrabold leading-[1.1] tracking-[-0.035em] text-ink sm:text-4xl lg:text-[46px]">
            Automate your entire social media workflow
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            From the first spark of an idea to the moment your post goes live, Postler brings every step into one
            simple, powerful flow.
          </p>
        </Reveal>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {FEATURES.map((feature, index) => (
            <Reveal key={feature.title} delay={(index % 3) * 90}>
              <article className="group relative h-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-7 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all duration-300 hover:-translate-y-1.5 hover:border-slate-200 hover:shadow-lift">
                <div
                  className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-slate-50 opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100"
                  aria-hidden="true"
                />
                <div className="relative flex items-start justify-between">
                  <span
                    className={`grid h-12 w-12 place-items-center rounded-2xl ring-1 transition-transform duration-300 group-hover:scale-105 ${feature.tone}`}
                  >
                    <feature.icon className="h-[22px] w-[22px]" strokeWidth={2} />
                  </span>
                  <span className="text-xs font-bold tracking-[0.18em] text-slate-300">0{index + 1}</span>
                </div>
                <h3 className="relative mt-6 text-lg font-bold tracking-tight text-ink">{feature.title}</h3>
                <p className="relative mt-2.5 text-[15px] leading-relaxed text-slate-600">{feature.description}</p>
                <div className="relative mt-6 flex items-center gap-2 text-xs font-semibold text-slate-400 transition-colors duration-300 group-hover:text-brand-500">
                  <span className={`h-1.5 w-1.5 rounded-full ${feature.dot}`} />
                  Built into Postler
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ────────────────────────────── How it works ───────────────────────────── */

const STEPS = [
  {
    number: '01',
    title: 'Connect Your Accounts',
    description:
      'Link your X, LinkedIn, Facebook and Instagram profiles securely in just a couple of clicks. No technical setup needed.',
    icon: PlugZap,
    tone: 'bg-brand-50 text-brand-500 ring-brand-100',
  },
  {
    number: '02',
    title: 'Create or Generate Content',
    description:
      'Write it yourself or let Postler AI craft a caption, hashtags and even an image that sounds just like your brand.',
    icon: PenLine,
    tone: 'bg-violet-50 text-violet-600 ring-violet-100',
  },
  {
    number: '03',
    title: 'Schedule & Publish',
    description:
      'Pick your platforms and a time, then let Postler handle publishing automatically — or push your post live instantly.',
    icon: CalendarCheck2,
    tone: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="relative scroll-mt-24 overflow-hidden bg-[#FBF7F6] py-20 sm:py-28 lg:py-32">
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-40" aria-hidden="true" />
      <div className="pointer-events-none absolute -left-32 top-1/3 h-80 w-80 rounded-full bg-brand-200/30 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-32 bottom-0 h-80 w-80 rounded-full bg-amber-200/30 blur-3xl" aria-hidden="true" />

      <div className="relative mx-auto w-full max-w-7xl px-5 sm:px-8">
        <Reveal className="mx-auto max-w-3xl text-center">
          <span className="eyebrow border-white/80 bg-white/80">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
            How it works
          </span>
          <h2 className="mt-5 text-balance text-3xl font-extrabold leading-[1.1] tracking-[-0.035em] text-ink sm:text-4xl lg:text-[46px]">
            Up and running in minutes
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            No complex setup, no learning curve. Three simple steps stand between you and a consistent social media
            presence.
          </p>
        </Reveal>

        <div className="relative mt-14 grid gap-6 lg:grid-cols-3">
          {/* Dashed connectors on desktop */}
          <div className="pointer-events-none absolute left-[16%] right-[16%] top-[52px] hidden border-t-2 border-dashed border-brand-200 lg:block" aria-hidden="true" />

          {STEPS.map((step, index) => (
            <Reveal key={step.number} delay={index * 110} className="relative">
              <article className="group relative flex h-full flex-col rounded-2xl border border-white bg-white/95 p-7 pt-8 shadow-card backdrop-blur transition-all duration-300 hover:-translate-y-1.5 hover:shadow-lift">
                <div className="flex items-center justify-between">
                  <span
                    className={`grid h-14 w-14 place-items-center rounded-2xl bg-white ring-1 shadow-sm transition-transform duration-300 group-hover:scale-105 ${step.tone}`}
                  >
                    <step.icon className="h-6 w-6" strokeWidth={2} />
                  </span>
                  <span className="text-[44px] font-extrabold leading-none tracking-tighter text-brand-100 transition-colors duration-300 group-hover:text-brand-200">
                    {step.number}
                  </span>
                </div>
                <h3 className="mt-6 text-xl font-bold tracking-tight text-ink">{step.title}</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-slate-600">{step.description}</p>
                <div className="mt-7 flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-brand-500">
                  Step {index + 1} of 3
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                </div>
              </article>
            </Reveal>
          ))}
        </div>

        <Reveal delay={200} className="mt-12 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <div className="flex items-center gap-3 rounded-full border border-white bg-white/85 py-2 pl-3 pr-5 shadow-sm backdrop-blur">
            <PlatformStack platforms={['twitter', 'linkedin', 'facebook', 'instagram']} size="sm" />
            <span className="text-sm font-medium text-slate-600">
              Works with <span className="font-bold text-ink">X, LinkedIn, Facebook &amp; Instagram</span>
            </span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ────────────────────────────── Testimonials ───────────────────────────── */

const TESTIMONIALS = [
  {
    quote:
      'Postler cut my weekly social media workload in half. I plan everything on Monday, and the AI drafts and scheduling handle the rest.',
    name: 'Sarah K.',
    role: 'Marketing Manager',
    initials: 'SK',
    tone: 'from-rose-400 to-brand-500',
  },
  {
    quote:
      'I went from posting whenever I remembered to a consistent daily schedule. My engagement has never been better — and it takes me minutes.',
    name: 'Marcus L.',
    role: 'Indie Creator',
    initials: 'ML',
    tone: 'from-violet-500 to-indigo-500',
  },
  {
    quote:
      'One dashboard for all our channels. The AI captions sound like us, and every post lands at the right time. Postler is a genuine team member.',
    name: 'Priya D.',
    role: 'Startup Founder',
    initials: 'PD',
    tone: 'from-amber-400 to-orange-500',
  },
];

export function Testimonials() {
  return (
    <section id="testimonials" className="relative scroll-mt-24 bg-white py-20 sm:py-28 lg:py-32">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
        <Reveal className="mx-auto max-w-3xl text-center">
          <span className="eyebrow">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
            Loved by creators
          </span>
          <h2 className="mt-5 text-balance text-3xl font-extrabold leading-[1.1] tracking-[-0.035em] text-ink sm:text-4xl lg:text-[46px]">
            Creators grow faster with Postler
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Join thousands of marketers, founders and creators who show up every day — without the daily grind.
          </p>
        </Reveal>

        <div className="mt-14 grid gap-5 md:grid-cols-3 lg:gap-6">
          {TESTIMONIALS.map((item, index) => (
            <Reveal key={item.name} delay={index * 100} className="h-full">
              <figure className="relative flex h-full flex-col rounded-2xl border border-slate-200/80 bg-[#FCFCFD] p-7 transition-all duration-300 hover:-translate-y-1.5 hover:bg-white hover:shadow-lift">
                <span
                  className="pointer-events-none absolute right-6 top-4 select-none font-serif text-7xl leading-none text-brand-100"
                  aria-hidden="true"
                >
                  &rdquo;
                </span>
                <div className="flex items-center gap-1 text-amber-400" aria-label="5 out of 5 stars">
                  {Array.from({ length: 5 }).map((_, star) => (
                    <Star key={star} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <blockquote className="relative mt-5 flex-1 text-[15px] leading-relaxed text-slate-700">
                  &ldquo;{item.quote}&rdquo;
                </blockquote>
                <figcaption className="mt-7 flex items-center gap-3 border-t border-slate-100 pt-6">
                  <span
                    className={`grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gradient-to-br ${item.tone} text-sm font-bold text-white shadow-sm`}
                  >
                    {item.initials}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-ink">{item.name}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{item.role}</p>
                  </div>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>

        <Reveal delay={200} className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs font-medium text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> 4.9/5 average rating
          </span>
          <span className="hidden h-1 w-1 rounded-full bg-slate-300 sm:inline-block" />
          <span>2,400+ active creators &amp; brands</span>
          <span className="hidden h-1 w-1 rounded-full bg-slate-300 sm:inline-block" />
          <span>120,000+ posts scheduled</span>
        </Reveal>
      </div>
    </section>
  );
}
