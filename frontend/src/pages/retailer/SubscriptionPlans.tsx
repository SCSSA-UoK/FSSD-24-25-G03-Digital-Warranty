import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { retailerApi, SubscriptionStatus, SubscriptionPlanInfo } from '../../api';
import { extractErrorMessage } from '../../utils/error';
import { formatDate } from '../../utils/format';
import {
  Crown,
  Check,
  Sparkles,
  Receipt,
  Package,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Loader2,
  CreditCard,
} from 'lucide-react';

function submitPayHereCheckout(checkoutUrl: string, fields: Record<string, string>) {
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = checkoutUrl;
  Object.entries(fields).forEach(([key, value]) => {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = key;
    input.value = value;
    form.appendChild(input);
  });
  document.body.appendChild(form);
  form.submit();
}

export const SubscriptionPlans: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [status, setStatus] = useState<SubscriptionStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [upgradingTier, setUpgradingTier] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadSubscription = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const data = await retailerApi.getSubscription();
      setStatus(data);
    } catch (err: unknown) {
      if (!silent) {
        setMessage({ type: 'error', text: extractErrorMessage(err, 'Failed to load subscription details.') });
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSubscription();
  }, [loadSubscription]);

  useEffect(() => {
    const payHereStatus = searchParams.get('status');
    if (!payHereStatus) return;

    let retryTimer: number | undefined;
    if (payHereStatus === 'success') {
      setMessage({
        type: 'success',
        text: 'Payment submitted via PayHere! Your plan will activate automatically once PayHere confirms the transaction.',
      });
      retryTimer = window.setTimeout(() => {
        void loadSubscription(true);
      }, 3000);
    } else if (payHereStatus === 'cancelled') {
      setMessage({
        type: 'error',
        text: 'PayHere checkout was cancelled. No charges were made to your account.',
      });
    }

    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('status');
    setSearchParams(nextParams, { replace: true });

    return () => {
      if (retryTimer !== undefined) {
        window.clearTimeout(retryTimer);
      }
    };
  }, [searchParams, setSearchParams, loadSubscription]);

  const handleSelectPlan = async (plan: SubscriptionPlanInfo) => {
    if (!status || plan.tier === status.currentTier) return;
    setMessage(null);
    setUpgradingTier(plan.tier);
    try {
      const res = await retailerApi.upgradeSubscription(plan.tier);
      if (res.mode === 'PAYHERE_CHECKOUT' && res.checkoutUrl && res.fields) {
        submitPayHereCheckout(res.checkoutUrl, res.fields);
        return;
      }
      if (res.subscription) {
        setStatus(res.subscription);
      } else {
        await loadSubscription();
      }
      setMessage({
        type: 'success',
        text: `Switched to the ${plan.name} plan successfully.`,
      });
    } catch (err: unknown) {
      setMessage({ type: 'error', text: extractErrorMessage(err, 'Could not update subscription plan.') });
    } finally {
      setUpgradingTier(null);
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center text-sm text-[#4D5F82] dark:text-[#98A7C4] gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-[#FFB020]" />
        Loading subscription plans...
      </div>
    );
  }

  if (!status) {
    return (
      <div className="p-6 rounded-2xl bg-[#FAF3E3] dark:bg-[#101D38] border border-[#E0CFAF] dark:border-[#243966] text-sm text-rose-600 dark:text-rose-400">
        {message?.text || 'Unable to load subscription information.'}
      </div>
    );
  }

  const billPct =
    status.usage.monthlyBillLimit > 0
      ? Math.min(100, Math.round((status.usage.billsThisMonth / status.usage.monthlyBillLimit) * 100))
      : 0;
  const prodPct =
    status.usage.productLimit > 0
      ? Math.min(100, Math.round((status.usage.totalProducts / status.usage.productLimit) * 100))
      : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-[#FAF3E3] dark:bg-[#101D38] p-4 sm:p-5 rounded-2xl border border-[#E0CFAF] dark:border-[#243966] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="p-3 rounded-xl bg-[#142344] dark:bg-[#FFB020] text-[#FFB020] dark:text-[#142344]">
            <Crown className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display text-xl font-extrabold text-[#142344] dark:text-[#FAF3E3]">
                Plans &amp; Billing
              </h1>
              <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-[#FFB020] text-[#142344]">
                {status.displayName} Plan
              </span>
            </div>
            <p className="text-xs text-[#4D5F82] dark:text-[#98A7C4] mt-0.5">
              Sri Lankan LKR subscriptions via PayHere (Visa, Mastercard, LankaQR &amp; FriMi).
              {status.expiresAt ? ` Active until ${formatDate(status.expiresAt)}.` : ''}
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#142344] dark:text-[#FAF3E3] max-w-full break-words lg:shrink-0 self-start lg:self-auto">
          <CreditCard className="w-4 h-4 text-[#FFB020] shrink-0" />
          {status.payHereConfigured
            ? status.payHereSandbox
              ? 'PayHere Sandbox Ready'
              : 'PayHere Live Enabled'
            : 'Demo Mode (Configure PAYHERE_MERCHANT_ID for live billing)'}
        </div>
      </div>

      {message && (
        <div
          className={`p-3.5 rounded-xl border text-xs sm:text-sm font-medium flex items-center gap-2 ${
            message.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* Current Usage Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-[#FAF3E3] dark:bg-[#101D38] border border-[#E0CFAF] dark:border-[#243966] space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-[#4D5F82] dark:text-[#98A7C4]">
            <span className="flex items-center gap-1.5">
              <Receipt className="w-4 h-4 text-[#FFB020]" />
              Bills This Month
            </span>
            <span className="tabular-nums text-[#142344] dark:text-[#FAF3E3]">
              {status.usage.billsThisMonth} /{' '}
              {status.usage.monthlyBillLimit < 0 ? 'Unlimited' : status.usage.monthlyBillLimit}
            </span>
          </div>
          {status.usage.monthlyBillLimit > 0 && (
            <div className="h-2 rounded-full bg-[#EFE2C8] dark:bg-[#1B2C52] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#FFB020] transition-all"
                style={{ width: `${billPct}%` }}
              />
            </div>
          )}
        </div>

        <div className="p-4 rounded-2xl bg-[#FAF3E3] dark:bg-[#101D38] border border-[#E0CFAF] dark:border-[#243966] space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-[#4D5F82] dark:text-[#98A7C4]">
            <span className="flex items-center gap-1.5">
              <Package className="w-4 h-4 text-[#FFB020]" />
              Catalog Products
            </span>
            <span className="tabular-nums text-[#142344] dark:text-[#FAF3E3]">
              {status.usage.totalProducts} /{' '}
              {status.usage.productLimit < 0 ? 'Unlimited' : status.usage.productLimit}
            </span>
          </div>
          {status.usage.productLimit > 0 && (
            <div className="h-2 rounded-full bg-[#EFE2C8] dark:bg-[#1B2C52] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#142344] dark:bg-[#FFB020] transition-all"
                style={{ width: `${prodPct}%` }}
              />
            </div>
          )}
        </div>

        <div className="p-4 rounded-2xl bg-[#FAF3E3] dark:bg-[#101D38] border border-[#E0CFAF] dark:border-[#243966] flex items-center justify-between">
          <span className="text-xs font-bold text-[#4D5F82] dark:text-[#98A7C4] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            Digital Warranties Issued
          </span>
          <span className="font-display text-lg font-extrabold tabular-nums text-[#142344] dark:text-[#FAF3E3]">
            {status.usage.totalWarranties}
          </span>
        </div>
      </div>

      {/* Pricing Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {status.plans.map((plan) => {
          const isCurrent = plan.tier === status.currentTier;
          const isBusy = upgradingTier === plan.tier;

          return (
            <div
              key={plan.tier}
              className={`relative rounded-2xl p-6 border flex flex-col justify-between transition ${
                plan.recommended
                  ? 'bg-[#142344] text-[#FAF3E3] border-[#FFB020] ring-1 ring-[#FFB020]/60 shadow-lg'
                  : 'bg-[#FAF3E3] dark:bg-[#101D38] text-[#142344] dark:text-[#FAF3E3] border-[#E0CFAF] dark:border-[#243966]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h2 className="font-display text-lg font-extrabold">{plan.name}</h2>
                  {plan.recommended && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#FFB020] text-[#142344]">
                      <Sparkles className="w-3 h-3" />
                      Most Popular
                    </span>
                  )}
                </div>

                <p
                  className={`text-xs mb-4 ${
                    plan.recommended ? 'text-[#C4CEDF]' : 'text-[#4D5F82] dark:text-[#98A7C4]'
                  }`}
                >
                  {plan.tagline}
                </p>

                <div className="mb-5 pb-4 border-b border-current/15">
                  <span className="font-display text-3xl font-black tabular-nums">
                    {plan.monthlyPriceLkr === 0
                      ? 'Free'
                      : `Rs ${plan.monthlyPriceLkr.toLocaleString('en-LK')}`}
                  </span>
                  {plan.monthlyPriceLkr > 0 && (
                    <span
                      className={`text-xs font-medium ml-1 ${
                        plan.recommended ? 'text-[#C4CEDF]' : 'text-[#4D5F82] dark:text-[#98A7C4]'
                      }`}
                    >
                      / month
                    </span>
                  )}
                </div>

                <ul className="space-y-2.5 mb-6 text-xs">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          plan.recommended ? 'text-[#FFB020]' : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={isCurrent || upgradingTier !== null}
                onClick={() => handleSelectPlan(plan)}
                className={`w-full py-2.5 rounded-xl text-xs font-extrabold transition flex items-center justify-center gap-2 cursor-pointer disabled:cursor-default ${
                  isCurrent
                    ? plan.recommended
                      ? 'bg-white/15 text-[#FAF3E3] opacity-80'
                      : 'bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#4D5F82] dark:text-[#98A7C4]'
                    : plan.recommended
                    ? 'bg-[#FFB020] hover:bg-[#EDA012] text-[#142344]'
                    : 'bg-[#142344] hover:bg-[#1E3360] dark:bg-[#FFB020] dark:hover:bg-[#EDA012] text-[#FAF3E3] dark:text-[#142344]'
                }`}
              >
                {isBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                {isCurrent
                  ? 'Current Active Plan'
                  : plan.monthlyPriceLkr === 0
                  ? 'Switch to Starter'
                  : `Upgrade to ${plan.name}`}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
