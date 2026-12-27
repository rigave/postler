import { useCallback, useEffect, useState } from 'react';
import { Check, Crown, Loader2, Sparkles, X, Zap } from 'lucide-react';
import { paymentsApi } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';

const PLAN_META = {
  STARTER: {
    name: 'Starter',
    price: '$0',
    cadence: 'free forever',
    blurb: 'Build your posting habit',
    features: ['2 connected accounts', '10 scheduled posts / month', '5 AI caption credits / month'],
  },
  PRO: {
    name: 'Pro',
    price: '$29',
    cadence: 'per month',
    blurb: 'For growing creators & brands',
    features: ['Unlimited accounts & scheduling', '200 AI credits every month', 'AI image generation included'],
  },
  AGENCY: {
    name: 'Agency',
    price: '$79',
    cadence: 'per month',
    blurb: 'For teams & agencies',
    features: ['Everything in Pro', 'Unlimited AI credits', 'Client workspaces & priority support'],
  },
};

const PLAN_ORDER = ['STARTER', 'PRO', 'AGENCY'];

function loadRazorpayScript() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const existing = document.querySelector('script[data-razorpay-checkout]');
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Could not load Razorpay Checkout. Check your connection and try again.')));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.dataset.razorpayCheckout = 'true';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Could not load Razorpay Checkout. Check your connection and try again.'));
    document.body.appendChild(script);
  });
}

function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function UpgradeModal({ open, onClose }) {
  const { user, updateUser } = useAuth();
  const [plansInfo, setPlansInfo] = useState(null);
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!open) return undefined;
    let active = true;
    setError('');
    setSuccess('');
    setLoadingPlans(true);
    paymentsApi
      .plans()
      .then((data) => {
        if (active) setPlansInfo(data);
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Could not load plan details.');
      })
      .finally(() => {
        if (active) setLoadingPlans(false);
      });
    return () => {
      active = false;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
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
  }, [open, busy, onClose]);

  const finish = useCallback(
    (message) => {
      setSuccess(message);
      setBusy(null);
      setTimeout(() => {
        onClose?.();
      }, 1100);
    },
    [onClose],
  );

  async function handleTrial() {
    setError('');
    setSuccess('');
    setBusy('trial');
    try {
      const res = await paymentsApi.trial();
      updateUser(res.user);
      finish('Your 14-day Pro trial is active. Enjoy!');
    } catch (err) {
      setError(err?.message || 'Could not start your trial right now.');
      setBusy(null);
    }
  }

  async function handlePay(planId) {
    setError('');
    setSuccess('');
    setBusy(planId);
    try {
      const order = await paymentsApi.createOrder(planId);
      const meta = PLAN_META[planId];

      if (order.demo) {
        const res = await paymentsApi.verify({ demo: true, plan: planId });
        updateUser(res.user);
        finish(`You're now on the ${meta.name} plan.`);
        return;
      }

      if (!order.keyId) {
        throw new Error('Razorpay is not configured on the server yet.');
      }

      await loadRazorpayScript();

      const checkout = new window.Razorpay({
        key: order.keyId,
        amount: order.order.amount,
        currency: order.order.currency,
        name: 'Postler',
        description: `${meta.name} plan — monthly subscription`,
        order_id: order.order.id,
        prefill: order.prefill,
        notes: { plan: planId },
        theme: { color: '#FF3B4F' },
        handler: async (response) => {
          setBusy(planId);
          try {
            const res = await paymentsApi.verify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            updateUser(res.user);
            finish(`Payment successful — welcome to ${meta.name}!`);
          } catch (err) {
            setBusy(null);
            setError(err?.message || 'We could not verify that payment. Please contact support if money was deducted.');
          }
        },
        modal: {
          ondismiss: () => {
            setBusy((current) => (current === 'trial' ? current : null));
          },
        },
      });

      checkout.on('payment.failed', (response) => {
        setBusy(null);
        setError(response?.error?.description || 'The payment failed. Please try again.');
      });

      checkout.open();
      setBusy(null);
    } catch (err) {
      setBusy(null);
      setError(err?.message || 'Could not start checkout right now. Please try again.');
    }
  }

  if (!open) return null;

  const currentPlan = user?.plan || 'STARTER';
  const trialAvailable = Boolean(user?.trialAvailable);
  const razorpayConfigured = Boolean(plansInfo?.razorpayConfigured);
  const currency = plansInfo?.currency || 'USD';
  const priceOverrides = {};
  if (plansInfo?.plans) {
    for (const plan of plansInfo.plans) {
      priceOverrides[plan.id] = { price: plan.price, amount: plan.amount, currency: plan.currency };
    }
  }
  const symbol = currency === 'INR' ? '₹' : '$';
  const fmtPrice = (planId) => {
    const o = priceOverrides[planId];
    if (planId === 'STARTER') return '$0';
    if (o && currency === 'INR') return `₹${Number(o.price).toLocaleString('en-IN')}`;
    if (o) return `${symbol}${o.price}`;
    return PLAN_META[planId].price;
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/50 p-0 backdrop-blur-sm animate-fade-in sm:items-center sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upgrade-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose?.();
      }}
    >
      <div className="relative max-h-[94vh] w-full animate-scale-in overflow-y-auto rounded-t-[28px] bg-white shadow-2xl scrollbar-slim sm:max-w-4xl sm:rounded-[28px]">
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-100 bg-white/95 px-5 py-5 backdrop-blur sm:px-7">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-rose-500 text-white shadow-glow">
              <Crown className="h-5 w-5" />
            </span>
            <div>
              <h2 id="upgrade-title" className="text-xl font-extrabold tracking-tight text-ink">
                Upgrade your workspace
              </h2>
              <p className="mt-0.5 text-sm text-slate-500">
                You&apos;re on <span className="font-semibold text-ink">{PLAN_META[currentPlan]?.name || 'Starter'}</span>
                {user?.planStatus === 'TRIALING' ? ' trial' : ' plan'}
                {user?.planRenewsAt ? ` · renews ${formatDate(user.planRenewsAt)}` : ''}.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => !busy && onClose?.()}
            disabled={Boolean(busy)}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-ink disabled:opacity-50"
            aria-label="Close upgrade dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-5 py-6 sm:px-7">
          {error && (
            <div role="alert" className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200/80 bg-red-50 px-4 py-3 text-sm text-red-700">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 opacity-0" aria-hidden="true" />
              <span className="leading-snug">{error}</span>
            </div>
          )}
          {success && (
            <div role="status" className="mb-5 flex items-center gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
              <span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-500 text-white">
                <Check className="h-3 w-3" strokeWidth={3} />
              </span>
              {success}
            </div>
          )}

          {loadingPlans && !plansInfo ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading plans…
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              {PLAN_ORDER.map((planId) => {
                const meta = PLAN_META[planId];
                const isCurrent = currentPlan === planId;
                const isPro = planId === 'PRO';
                const isAgency = planId === 'AGENCY';
                const canTrial = isPro && !isCurrent && trialAvailable;
                const canPay = !isCurrent && (isPro || isAgency);
                const downgradeBlocked = isCurrent || (currentPlan === 'AGENCY' && !isAgency);
                const isBusyPlan = busy === planId || (busy === 'trial' && isPro);
                const notConfigured = !plansInfo?.razorpayConfigured;

                return (
                  <div
                    key={planId}
                    className={`relative flex flex-col rounded-2xl border p-5 transition ${
                      isPro ? 'border-brand-300 bg-gradient-to-b from-brand-50/70 to-white shadow-[0_16px_40px_-24px_rgba(255,59,79,0.55)]' : 'border-slate-200 bg-white'
                    }`}
                  >
                    {isPro && (
                      <span className="absolute -top-2.5 right-4 inline-flex items-center gap-1 rounded-full bg-brand-500 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-white shadow-glow">
                        <Zap className="h-2.5 w-2.5 fill-current" /> Popular
                      </span>
                    )}
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-ink">{meta.name}</h3>
                      {isCurrent && (
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                          Current
                        </span>
                      )}
                    </div>
                    <div className="mt-3 flex items-end gap-1.5">
                      <span className="text-[32px] font-extrabold leading-none tracking-tight text-ink">{fmtPrice(planId)}</span>
                      <span className="pb-0.5 text-xs font-medium text-slate-500">/ {meta.cadence}</span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-500">{meta.blurb}</p>

                    <ul className="mt-4 flex-1 space-y-2.5">
                      {meta.features.map((feature) => (
                        <li key={feature} className="flex items-start gap-2 text-xs leading-relaxed text-slate-600">
                          <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-500">
                            <Check className="h-2.5 w-2.5" strokeWidth={3} />
                          </span>
                          {feature}
                        </li>
                      ))}
                    </ul>

                    <div className="mt-5 space-y-2">
                      {isCurrent ? (
                        <button type="button" disabled className="btn-secondary w-full py-2.5 text-xs">
                          Your current plan
                        </button>
                      ) : downgradeBlocked ? (
                        <button type="button" disabled className="btn-secondary w-full py-2.5 text-xs">
                          Contact support to change
                        </button>
                      ) : canTrial && canPay ? (
                        <>
                          <button
                            type="button"
                            onClick={handleTrial}
                            disabled={Boolean(busy)}
                            className="btn-primary w-full py-2.5 text-xs"
                          >
                            {busy === 'trial' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                            Start 14-day free trial
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePay(planId)}
                            disabled={Boolean(busy)}
                            className="btn-secondary w-full py-2.5 text-xs"
                            title={notConfigured ? 'Add Razorpay keys on the server to enable card payments' : undefined}
                          >
                            {busy === planId ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                            {notConfigured ? 'Pay with Razorpay (not configured)' : `Pay ${fmtPrice(planId)} with Razorpay`}
                          </button>
                        </>
                      ) : canPay ? (
                        <button
                          type="button"
                          onClick={() => handlePay(planId)}
                          disabled={Boolean(busy)}
                          className={`${isPro ? 'btn-primary' : 'btn-dark'} w-full py-2.5 text-xs`}
                        >
                          {isBusyPlan ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Zap className="h-3.5 w-3.5" />}
                          {notConfigured ? 'Pay with Razorpay (not configured)' : `Upgrade for ${fmtPrice(planId)}/mo`}
                        </button>
                      ) : (
                        <button type="button" disabled className="btn-secondary w-full py-2.5 text-xs">
                          Included
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-6 flex flex-col gap-2 rounded-xl bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <p className="inline-flex items-start gap-2">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-500" />
              {razorpayConfigured
                ? 'Secure payments by Razorpay. Plans renew every 30 days and can be cancelled anytime.'
                : 'Card payments are not configured on this server yet. Add Razorpay keys to accept upgrades — trials work right away.'}
            </p>
            <a
              href="mailto:sales@mgworld.com?subject=Postler%20plans"
              className="shrink-0 font-semibold text-brand-600 underline-offset-4 hover:underline"
            >
              Talk to sales
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
