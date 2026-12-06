'use client';

import React, { useState, useEffect } from 'react';
import {
  Check,
  Sparkles,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  Zap,
  PhoneCall,
  RefreshCw,
  MessageCircle,
} from 'lucide-react';
import { authFetch } from '@/lib/clientAuth';
import { PricingPlan } from '@/lib/siteSettingsTypes';

export default function BillingPage() {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [subscription, setSubscription] = useState<any>(null);
  const [plans, setPlans] = useState<PricingPlan[]>([]);
  const [gatewayEnabled, setGatewayEnabled] = useState(false);
  const [support, setSupport] = useState<{ phone: string; whatsapp: string; email: string; hours: string }>({
    phone: '',
    whatsapp: '',
    email: '',
    hours: '',
  });
  const [loading, setLoading] = useState(true);
  const [payingPlanId, setPayingPlanId] = useState<string | null>(null);
  const [alertMsg, setAlertMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchSubscription = async () => {
    try {
      const res = await authFetch('/api/v1/subscription');
      const data = await res.json();
      if (data.success) {
        setSubscription(data.subscription);
        if (Array.isArray(data.plans_list) && data.plans_list.length > 0) {
          setPlans(data.plans_list);
        } else if (data.plans) {
          setPlans(Object.values(data.plans));
        }
        setGatewayEnabled(Boolean(data.gateway_enabled));
        if (data.support) setSupport(data.support);
        if (data.subscription?.billing_cycle) {
          setBillingCycle(data.subscription.billing_cycle);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const status = params.get('payment_status');
    const orderId = params.get('order_id');
    const reqCycle = params.get('cycle');

    if (reqCycle === 'yearly' || reqCycle === 'monthly') {
      setBillingCycle(reqCycle);
    }

    const runInit = async () => {
      if (status === 'success' && orderId) {
        try {
          const confirmRes = await authFetch('/api/v1/subscription/confirm', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ order_id: orderId }),
          });
          const confirmJson = await confirmRes.json();
          if (confirmJson.success) {
            setAlertMsg({ type: 'success', text: confirmJson.message });
          } else {
            setAlertMsg({ type: 'error', text: confirmJson.message || 'পেমেন্ট ভেরিফাই করা যায়নি।' });
          }
        } catch {
          setAlertMsg({ type: 'error', text: 'পেমেন্ট যাচাই করতে সমস্যা হয়েছে।' });
        } finally {
          window.history.replaceState({}, '', '/dashboard/billing');
        }
      } else if (status === 'cancelled') {
        setAlertMsg({ type: 'error', text: 'আপনি পেমেন্টটি বাতিল করেছেন।' });
        window.history.replaceState({}, '', '/dashboard/billing');
      }

      await fetchSubscription();
    };

    runInit();
  }, []);

  const handleAutomatedCheckout = async (plan: PricingPlan) => {
    setAlertMsg(null);
    const planPrice = billingCycle === 'yearly' ? Number(plan.yearly_price) : Number(plan.monthly_price);
    if (planPrice > 0 && !gatewayEnabled) {
      setAlertMsg({
        type: 'error',
        text: 'অনলাইন অটো পেমেন্ট গেটওয়ে এখনো সেটআপ করা হয়নি। নিচের সাপোর্ট নম্বরে যোগাযোগ করুন।',
      });
      return;
    }

    setPayingPlanId(plan.id);
    try {
      const res = await authFetch('/api/v1/subscription/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plan_id: plan.id,
          billing_cycle: billingCycle,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.free_activated) {
        setAlertMsg({
          type: 'success',
          text: data.message || 'ফ্রি প্ল্যান সফলভাবে চালু হয়েছে!',
        });
        await fetchSubscription();
      } else if (res.ok && data.success && data.checkout_url) {
        window.location.href = data.checkout_url;
      } else {
        setAlertMsg({
          type: 'error',
          text: data.message || 'অটো পেমেন্ট চেকআউট শুরু করা যায়নি।',
        });
      }
    } catch {
      setAlertMsg({ type: 'error', text: 'সার্ভার সংযোগে সমস্যা হয়েছে।' });
    } finally {
      setPayingPlanId(null);
    }
  };

  const getPlanPrice = (plan: PricingPlan) => {
    if (plan.monthly_price === 0 && plan.yearly_price === 0) {
      return {
        amount: 0,
        period: '/ফ্রি',
        subtext: 'কোনো মাসিক চার্জ নেই (লিমিটেড প্ল্যান)',
        savings: null,
      };
    }
    if (billingCycle === 'yearly') {
      return {
        amount: plan.yearly_price,
        period: '/বছর',
        subtext: `(প্রতি মাসে মাত্র ৳${Math.round(plan.yearly_price / 12)})`,
        savings: 'সাশ্রয়ী',
      };
    }
    return {
      amount: plan.monthly_price,
      period: '/মাস',
      subtext: 'প্রতি মাসে বিল হবে',
      savings: null,
    };
  };

  if (loading) {
    return (
      <div className="p-8 max-w-6xl mx-auto flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  const currentPlanId = subscription?.plan || 'starter';
  const currentPlanObj = plans.find((p) => p.id === currentPlanId);
  const isTrial = subscription?.status === 'trial';
  const waDigits = (support.whatsapp || support.phone || '').replace(/\D/g, '');
  const waHref = waDigits
    ? `https://wa.me/${waDigits.startsWith('0') ? '88' + waDigits : waDigits}`
    : '';

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          সাবস্ক্রিপশন ও বিলিং ব্যবস্থাপনা
        </h1>
        <p className="text-slate-500 text-sm mt-1">
          নির্ভর পে অটোমেটেড গেটওয়ে দিয়ে যেকোনো প্যাকেজ তাৎক্ষণিকভাবে কিনুন বা রিনিউ করুন
        </p>
      </div>

      {alertMsg && (
        <div
          className={`p-4 rounded-2xl text-sm font-bold flex items-center gap-3 ${
            alertMsg.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          {alertMsg.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          )}
          <span>{alertMsg.text}</span>
        </div>
      )}

      {/* Current Subscription Card */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                {isTrial ? '৭-দিনের ফ্রি ট্রায়াল' : 'অ্যাক্টিভ প্যাকেজ'}
              </span>
              <span className="text-xs text-slate-400">
                বিলিং সাইকেল: <strong className="text-white">{subscription?.billing_cycle === 'yearly' ? 'বাৎসরিক' : 'মাসিক'}</strong>
              </span>
              {gatewayEnabled && (
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500 text-slate-950 font-extrabold inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>অটো গেটওয়ে সক্রিয়</span>
                </span>
              )}
            </div>

            <h2 className="text-3xl font-black tracking-tight flex items-center gap-2">
              <span>{currentPlanObj?.name || currentPlanId.toUpperCase()}</span>
              {currentPlanObj?.popular && <Sparkles className="w-6 h-6 text-amber-400 inline" />}
            </h2>

            <p className="text-slate-300 text-sm max-w-xl">
              {isTrial ? (
                <>
                  আপনার ফ্রি ট্রায়ালের আর <strong className="text-emerald-400 font-bold">{subscription?.trial_days_left ?? 7} দিন</strong> বাকি আছে। যেকোনো সময় পছন্দের প্যাকেজে আপগ্রেড করতে পারেন।
                </>
              ) : (
                <>
                  আপনার সাবস্ক্রিপশন সক্রিয় আছে। পরবর্তী নবায়নের তারিখ:{' '}
                  <strong className="text-emerald-400 font-bold">
                    {subscription?.subscription_renews_at
                      ? new Date(subscription.subscription_renews_at).toLocaleDateString('bn-BD')
                      : 'চলমান'}
                  </strong>
                </>
              )}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-5 py-3 rounded-2xl bg-white/10 border border-white/15 text-xs font-bold flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-300" />
              <span>{gatewayEnabled ? 'অটোমেটিক অ্যাক্টিভেশন' : 'সাপোর্ট ভেরিফাইড'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Billing Cycle Toggle */}
      <div className="text-center pt-2">
        <div className="inline-flex items-center bg-slate-200/80 p-1.5 rounded-2xl border border-slate-300 shadow-inner">
          <button
            type="button"
            onClick={() => setBillingCycle('monthly')}
            className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-all ${
              billingCycle === 'monthly'
                ? 'bg-white text-slate-900 shadow-md'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            মাসিক বিলিং
          </button>
          <button
            type="button"
            onClick={() => setBillingCycle('yearly')}
            className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 ${
              billingCycle === 'yearly'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>বাৎসরিক বিলিং</span>
            <span
              className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                billingCycle === 'yearly' ? 'bg-emerald-800 text-white' : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              সাশ্রয়ী
            </span>
          </button>
        </div>
      </div>

      {/* Dynamic Pricing Cards Grid */}
      <div className={`grid grid-cols-1 md:grid-cols-2 ${plans.length >= 4 ? 'xl:grid-cols-4' : 'lg:grid-cols-3'} gap-6 pt-2`}>
        {plans.map((plan) => {
          const price = getPlanPrice(plan);
          const isCurrent = currentPlanId === plan.id && !isTrial;
          const isPaying = payingPlanId === plan.id;

          return (
            <div
              key={plan.id}
              className={`rounded-3xl p-7 transition-all relative flex flex-col justify-between ${
                plan.popular
                  ? 'bg-white border-2 border-emerald-600 shadow-xl shadow-emerald-500/10'
                  : 'bg-white border border-slate-200 shadow-sm hover:shadow-md'
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-black px-4 py-1 rounded-full shadow-md">
                  সর্বাধিক জনপ্রিয়
                </div>
              )}

              <div>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold text-slate-500 uppercase">{plan.tagline}</span>
                    <h3 className="font-extrabold text-xl text-slate-900">{plan.name}</h3>
                  </div>
                  {isCurrent && (
                    <span className="text-[11px] font-bold px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-lg border border-emerald-200 shrink-0">
                      সক্রিয় প্ল্যান
                    </span>
                  )}
                </div>

                <div className="mt-5 mb-6">
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-black text-slate-950">৳{Number(price.amount).toLocaleString('en-US')}</span>
                    <span className="text-slate-500 font-semibold text-sm">{price.period}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 font-medium flex items-center gap-2">
                    <span>{price.subtext}</span>
                    {price.savings && (
                      <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-md">
                        {price.savings}
                      </span>
                    )}
                  </p>
                </div>

                <div className="space-y-3 pt-4 border-t border-slate-100 text-sm">
                  {(plan.features || []).map((feat, idx) => (
                    <div key={idx} className="flex items-start gap-2.5">
                      <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Check className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-slate-700 leading-snug">{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-8">
                <button
                  type="button"
                  disabled={Boolean(payingPlanId)}
                  onClick={() => handleAutomatedCheckout(plan)}
                  className={`w-full py-3.5 rounded-2xl font-bold text-sm transition-all flex items-center justify-center gap-2 disabled:opacity-60 ${
                    plan.popular
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/30'
                      : 'bg-slate-900 hover:bg-slate-800 text-white'
                  }`}
                >
                  {isPaying ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>গেটওয়ে লোড হচ্ছে...</span>
                    </>
                  ) : (
                    <>
                      <span>
                        {price.amount === 0
                          ? isCurrent
                            ? 'বর্তমান ফ্রি প্ল্যান'
                            : 'ফ্রি প্ল্যান চালু করুন'
                          : isCurrent
                          ? 'রিনিউ করুন (অটো পেমেন্ট)'
                          : 'প্ল্যান কিনুন (অটো পেমেন্ট)'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Dynamic Admin-Configured Support Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center flex-shrink-0">
            <PhoneCall className="w-6 h-6" />
          </div>
          <div>
            <h4 className="font-bold text-slate-900">কাস্টম এন্টারপ্রাইজ বা কোনো প্রশ্ন রয়েছে?</h4>
            <p className="text-xs text-slate-500 mt-0.5">
              {support.hours ? `সাপোর্ট সময়: ${support.hours}` : 'আমাদের মার্চেন্ট সাপোর্ট টিম সহায়তা করতে প্রস্তুত'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
          {support.phone && (
            <a
              href={`tel:${support.phone}`}
              className="px-5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 transition-colors inline-flex items-center gap-2"
            >
              <PhoneCall className="w-4 h-4 text-emerald-600" />
              <span>{support.phone}</span>
            </a>
          )}
          {waHref && (
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-colors inline-flex items-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>হোয়াটসঅ্যাপ সাপোর্ট</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
