import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, ArrowRight, FileText, ShieldCheck } from 'lucide-react';
import Logo from '../components/Logo.jsx';

const EFFECTIVE_DATE = 'December 26, 2026';

const DOCS = {
  privacy: {
    title: 'Privacy Policy',
    intro:
      'This Privacy Policy explains how MG World ("MG World", "we", "us") collects, uses and protects your information when you use Postler. We keep this plain and simple — if you have questions, email privacy@mgworld.com.',
    sections: [
      {
        heading: '1. Information we collect',
        body: [
          'Account information: your name, email address and a securely hashed password.',
          'Social account information: when you connect a social profile, our publishing partner Zernio provides basic profile details (platform, username, display name, avatar) and the authorization needed to publish on your behalf. We never see or store your social media passwords.',
          'Content and activity: posts you compose, captions and images generated with Postler AI, scheduled and published times, connection status and a feed of recent account activity.',
          'Billing information: if you upgrade to a paid plan, Razorpay processes your payment. We receive only the order reference, amount, currency and payment status — never your full card details.',
          'Technical data: basic server logs (IP address, browser type, timestamps) used for security and reliability.',
        ],
      },
      {
        heading: '2. How we use your information',
        body: [
          'To provide the service: authenticate you, connect your social accounts, schedule and publish posts, and show your dashboard, scheduler and AI history.',
          'To generate content: prompts you submit to Postler AI are sent to our configured AI provider to produce captions, hashtags and images. Do not include sensitive personal information in prompts.',
          'To process payments and manage plans, including trials, upgrades and usage limits.',
          'To keep Postler secure, prevent abuse and troubleshoot errors.',
          'To send essential service messages. We do not sell your personal information or send third-party marketing without your consent.',
        ],
      },
      {
        heading: '3. Sharing and third-party services',
        body: [
          'We share only what is needed with service providers that help us run Postler: our database and hosting providers (Neon, Render, Vercel), Zernio for social account connections and publishing, Razorpay for payments, and our configured AI provider(s) for caption and image generation.',
          'Each social platform (X, LinkedIn, Facebook, Instagram) processes published content under its own privacy policy. We do not control those platforms.',
          'We may disclose information if required by law or to protect the rights, safety and security of our users and MG World.',
        ],
      },
      {
        heading: '4. Data retention and security',
        body: [
          'We keep your account data while your account is active and for a reasonable period afterwards for backups, dispute resolution and legal obligations. You can ask us to delete your account and associated data at any time.',
          'Passwords are hashed with bcrypt, connections to Postler are encrypted in transit, and access to production systems is restricted. No method of transmission or storage is completely secure, so please use a strong, unique password.',
        ],
      },
      {
        heading: '5. Your rights',
        body: [
          'Depending on where you live, you may have the right to access, correct, export or delete your personal information, or to object to certain processing. To exercise any of these rights, contact privacy@mgworld.com. We will respond within a reasonable timeframe and may need to verify your identity.',
        ],
      },
      {
        heading: '6. Cookies and local storage',
        body: [
          'Postler uses browser storage for essential functions such as keeping you signed in. Our Cookie Policy explains this in more detail. We do not use advertising cookies.',
        ],
      },
      {
        heading: '7. Changes to this policy',
        body: [
          'We may update this policy as Postler evolves. We will change the effective date above and, for material changes, notify you by email or in the app. Continued use of Postler after an update means you accept the revised policy.',
        ],
      },
    ],
  },
  terms: {
    title: 'Terms of Service',
    intro:
      'These Terms of Service ("Terms") govern your use of Postler, an AI-powered social media scheduling service operated by MG World. By creating an account or using Postler, you agree to these Terms.',
    sections: [
      {
        heading: '1. Your account',
        body: [
          'You must provide accurate information and keep your login credentials secure. You are responsible for all activity under your account. Let us know right away if you believe your account has been compromised.',
          'You must be at least 16 years old (or the age of digital consent where you live) to use Postler. If you use Postler for a company, you confirm you have authority to accept these Terms on its behalf.',
        ],
      },
      {
        heading: '2. The service',
        body: [
          'Postler lets you compose posts, generate captions and images with AI, schedule content and publish to connected social accounts through Zernio. Some features depend on third-party platforms and may change or be unavailable from time to time.',
          'We work hard to keep Postler available and accurate, but we do not guarantee uninterrupted access or that a post will always publish successfully. Social platforms may change their rules, limits or APIs, or reject content at their discretion.',
        ],
      },
      {
        heading: '3. Your content and permissions',
        body: [
          'You keep ownership of the content you create and upload. You give MG World a limited licence to host, process, transmit and publish that content only as needed to provide Postler to you.',
          'You confirm that you own or have the necessary rights and permissions for everything you publish, including images, videos, music, trademarks and personal information of others.',
          'You are responsible for reviewing AI-generated captions, hashtags and images before publishing. AI output can be inaccurate, incomplete or similar to content generated for others.',
        ],
      },
      {
        heading: '4. Acceptable use',
        body: [
          'Do not use Postler to break the law, infringe rights, harass or threaten anyone, distribute spam or malware, impersonate others, manipulate engagement in violation of platform rules, or attempt to access systems or accounts you are not authorized to use.',
          'Do not abuse trials, usage limits, rate limits or promotions, and do not resell or sublicense Postler without a written agreement with MG World.',
          'We may suspend or terminate accounts that violate these Terms or create risk for Postler, our partners or other users.',
        ],
      },
      {
        heading: '5. Plans, trials and billing',
        body: [
          'Postler offers a free Starter plan and paid Pro and Agency plans. Current features and monthly prices are shown on our pricing page and in the app.',
          'New eligible accounts may start a one-time 14-day Pro trial. When the trial ends, the account returns to the Starter plan unless you upgrade. Trials are limited to one per person or organization.',
          'Paid plans are billed monthly in advance through Razorpay and renew every 30 days until cancelled. You can stop renewing at any time from your account or by contacting us. Except where required by law, fees already paid are non-refundable, and we do not provide refunds or credits for partial months or unused features. You may cancel future renewal.',
          'We may change plan prices or features with notice before your next billing period. Taxes may apply based on your location.',
        ],
      },
      {
        heading: '6. Third-party services',
        body: [
          'Postler integrates with Zernio, Razorpay, social media platforms and AI providers. Your use of those services may be subject to their own terms and privacy policies. We are not responsible for third-party services, outages or actions, including a platform removing or limiting your account.',
        ],
      },
      {
        heading: '7. Disclaimers and limitation of liability',
        body: [
          'Postler is provided "as is" and "as available" to the maximum extent permitted by law. We disclaim implied warranties of merchantability, fitness for a particular purpose and non-infringement.',
          'To the maximum extent permitted by law, MG World will not be liable for indirect, incidental, special, consequential or punitive damages, or for lost profits, revenue, data or goodwill. Our total liability for any claim relating to Postler is limited to the amount you paid us in the 3 months before the event giving rise to the claim (or USD 20 if you use only the free plan).',
        ],
      },
      {
        heading: '8. Changes and contact',
        body: [
          'We may update these Terms from time to time. Material changes will be communicated before they take effect. If you do not agree, you should stop using Postler and cancel any paid plan. Questions about these Terms? Email legal@mgworld.com.',
        ],
      },
    ],
  },
  cookies: {
    title: 'Cookie Policy',
    intro:
      'This Cookie Policy explains how Postler by MG World uses cookies and similar technologies such as browser local storage. We keep tracking to the absolute minimum.',
    sections: [
      {
        heading: '1. What we use',
        body: [
          'Essential storage: we store your sign-in token in browser local storage so you stay signed in between visits, and remember basic interface preferences. This is required for Postler to work.',
          'Demo mode: if you explore Postler without a backend connection, demo data is stored only in your browser using local storage. You can clear it at any time from your browser settings.',
          'Security and reliability: our hosting and infrastructure providers may set strictly necessary cookies or process request logs to keep the service secure and available.',
        ],
      },
      {
        heading: '2. What we do not use',
        body: [
          'We do not use advertising cookies, cross-site tracking pixels or sell data to data brokers. Postler does not currently run third-party analytics that profile you across websites.',
        ],
      },
      {
        heading: '3. Third-party checkout',
        body: [
          'When you choose a paid plan, Razorpay Checkout loads on its own page or embedded frame to process your payment. Razorpay may set cookies needed for fraud prevention and payment processing under its own policies.',
        ],
      },
      {
        heading: '4. Managing storage',
        body: [
          'You can clear or block cookies and local storage in your browser settings. If you block essential storage, you will not be able to stay signed in to Postler. Signing out removes your Postler sign-in token from local storage.',
        ],
      },
      {
        heading: '5. Contact',
        body: ['Questions about this policy? Email privacy@mgworld.com and we will be happy to help.'],
      },
    ],
  },
};

export default function Legal() {
  const { pathname } = useLocation();
  const page = pathname.replace(/^\/+/, '').split('/')[0] || 'privacy';
  const doc = DOCS[page] || DOCS.privacy;

  useEffect(() => {
    document.title = `${doc.title} · Postler`;
  }, [doc.title]);

  return (
    <div className="min-h-screen bg-[#FAFAFB]">
      <header className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex h-[72px] w-full max-w-5xl items-center justify-between px-5 sm:px-8">
          <Logo to="/" size="md" />
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 transition hover:text-ink">
            <ArrowLeft className="h-4 w-4" /> Back to home
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-5 py-10 sm:px-8 sm:py-14">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-50 text-brand-500">
            {page === 'privacy' || page === 'cookies' ? <ShieldCheck className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
          </span>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-600">Legal</p>
            <p className="text-xs text-slate-400">Last updated: {EFFECTIVE_DATE}</p>
          </div>
        </div>

        <h1 className="mt-6 text-3xl font-extrabold tracking-[-0.035em] text-ink sm:text-[42px]">{doc.title}</h1>
        <p className="mt-4 text-[15px] leading-relaxed text-slate-600">{doc.intro}</p>

        <div className="mt-9 space-y-5">
          {doc.sections.map((section) => (
            <section key={section.heading} className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card sm:p-7">
              <h2 className="text-lg font-bold tracking-tight text-ink">{section.heading}</h2>
              <div className="mt-3 space-y-3">
                {section.body.map((paragraph) => (
                  <p key={paragraph} className="text-sm leading-relaxed text-slate-600">
                    {paragraph}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap gap-2">
          {[
            ['privacy', 'Privacy Policy'],
            ['terms', 'Terms of Service'],
            ['cookies', 'Cookie Policy'],
          ].map(([key, label]) => (
            <Link
              key={key}
              to={`/${key}`}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                page === key || (!page && key === 'privacy')
                  ? 'border-brand-200 bg-brand-50 text-brand-600'
                  : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-ink'
              }`}
            >
              {label}
            </Link>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-200 pt-6 text-center sm:flex-row sm:text-left">
          <p className="text-xs text-slate-500">&copy; {new Date().getFullYear()} Postler by MG World. All rights reserved.</p>
          <Link to="/signup" className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-600 hover:text-brand-700">
            Get started free <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </main>
    </div>
  );
}
