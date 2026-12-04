'use client';

import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  Check,
  Sparkles,
  ShieldCheck,
  Clock,
  Calendar,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  Zap,
  HelpCircle,
  PhoneCall
} from 'lucide-react';
import { authFetch } from '@/lib/clientAuth';

interface PlanDetail {
  id: 'starter' | 'pro' | 'enterprise';
  name: string;
  monthly_price: number;
  yearly_price: number;
  store_limit: number;
  device_limit: number;
  popular?: boolean;
  features: string[];
}

export default function BillingPage() {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [subscription, setSubscription] = useState<any>(null);
  const [plans, setPlans] = useState<Record<string, PlanDetail> | null>(null);
  const [loading, setLoading] = useState(true);

  // Upgrade Modal State
  const [selectedPlan, setSelectedPlan] = useState<PlanDetail | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'bkash' | 'nagad'>('bkash');
  const [trxId, setTrxId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [alertMsg, setAlertMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchSubscription = async () => {
    try {
      const res = await authFetch('/api/v1/subscription');
      const data = await res.json();
      if (data.success) {
        setSubscription(data.subscription);
        setPlans(data.plans);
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
    fetchSubscription();
  }, []);

  const handleUpgrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan) return;
    if (!trxId.trim()) {
      setAlertMsg({ type: 'error', text: 'অনুগ্রহ করে বিকাশে/নগদে টাকা পাঠিয়ে TrxID প্রদান করুন।' });
      return;
    }

    setIsSubmitting(true);
    setAlertMsg(null);

    try {
      const res = await authFetch('/api/v1/subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plan: selectedPlan.id,
          billing_cycle: billingCycle,
          payment_method: paymentMethod,
          trx_id: trxId.trim()
        })
      });

      const data = await res.json();
      if (data.success) {
        setAlertMsg({ type: 'success', text: data.message });
        setSubscription(data.subscription);
        setTimeout(() => {
          setSelectedPlan(null);
          setTrxId('');
        }, 1500);
      } else {
        setAlertMsg({ type: 'error', text: data.message || 'আপগ্রেড করতে সমস্যা হয়েছে।' });
      }
    } catch {
      setAlertMsg({ type: 'error', text: 'সার্ভার যোগাযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন।' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getPlanPrice = (plan: PlanDetail) => {
    if (billingCycle === 'yearly') {
      return {
        amount: plan.yearly_price,
        period: '/বছর',
        subtext: `(প্রতি মাসে মাত্র ৳${Math.round(plan.yearly_price / 12)})`,
        savings: '২০% সাশ্রয়ী'
      };
    }
    return {
      amount: plan.monthly_price,
      period: '/মাস',
      subtext: 'প্রতি মাসে বিল হবে',
      savings: null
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
  const isTrial = subscription?.status === 'trial';

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto space-y-8">

      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          সাবস্ক্রিপশন ও বিলিং ব্যবস্থাপনা
        </h1>
        <p className="text-slate-500 text-sm mt-1">
          আপনার বর্তমান প্যাকেজ, ট্রায়াল স্ট্যাটাস এবং ব্যবসার প্রয়োজন অনুযায়ী সহজে আপগ্রেড করুন
        </p>
      </div>

      {/* Current Subscription Status Card */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-radial-gradient opacity-10 pointer-events-none"></div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                {isTrial ? '৭-দিনের ফ্রি ট্রায়াল' : 'অ্যাক্টিভ প্যাকেজ'}
              </span>
              <span className="text-xs text-slate-400">
                বিলিং সাইকেল: <strong className="text-white capitalize">{subscription?.billing_cycle === 'yearly' ? 'বাৎসরিক' : 'মাসিক'}</strong>
              </span>
            </div>

            <h2 className="text-3xl font-black tracking-tight flex items-center gap-2">
              <span>{plans?.[currentPlanId]?.name || 'Starter Plan'}</span>
              {currentPlanId === 'pro' && (
                <Sparkles className="w-6 h-6 text-amber-400 inline" />
              )}
            </h2>

            <p className="text-slate-300 text-sm max-w-xl">
              {isTrial ? (
                <>আপনার ফ্রি ট্রায়ালের আর <strong className="text-emerald-400 font-bold">{subscription?.trial_days_left || 7} দিন</strong> বাকি আছে। ট্রায়াল শেষ হওয়ার আগেই আপনার পছন্দের প্ল্যানে আপগ্রেড করুন যাতে পেমেন্ট গেটওয়ে নিরবচ্ছিন্ন থাকে।</>
              ) : (
                <>আপনার সাবস্ক্রিপশন চালু আছে। পরবর্তী নবায়নের তারিখ: <strong className="text-emerald-400 font-bold">{new Date(subscription?.subscription_renews_at).toLocaleDateString('bn-BD')}</strong></>
              )}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              onClick={() => {
                const target = plans?.['pro'] || plans?.['starter'];
                if (target) setSelectedPlan(target);
              }}
              className="px-6 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-2xl shadow-lg shadow-emerald-900/40 transition-all flex items-center justify-center gap-2"
            >
              <Zap className="w-5 h-5 text-amber-300" />
              <span>প্ল্যান আপগ্রেড করুন</span>
            </button>
          </div>
        </div>
      </div>

      {/* Billing Cycle Toggle */}
      <div className="text-center pt-4">
        <div className="inline-flex items-center bg-slate-200/80 p-1.5 rounded-2xl border border-slate-300 shadow-inner">
          <button
            onClick={() => setBillingCycle('monthly')}
            className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-all ${billingCycle === 'monthly'
                ? 'bg-white text-slate-900 shadow-md'
                : 'text-slate-600 hover:text-slate-900'
              }`}
          >
            মাসিক বিলিং
          </button>
          <button
            onClick={() => setBillingCycle('yearly')}
            className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 ${billingCycle === 'yearly'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-600 hover:text-slate-900'
              }`}
          >
            <span>বাৎসরিক বিলিং</span>
            <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${billingCycle === 'yearly' ? 'bg-emerald-800 text-white' : 'bg-emerald-100 text-emerald-800'
              }`}>
              ২০% ছাড়
            </span>
          </button>
        </div>
      </div>

      {/* Pricing Cards Grid */}
      <div className="grid md:grid-cols-3 gap-6 pt-2">
        {plans && Object.values(plans).map((plan) => {
          const price = getPlanPrice(plan);
          const isCurrent = currentPlanId === plan.id;

          return (
            <div
              key={plan.id}
              className={`rounded-3xl p-7 transition-all relative flex flex-col justify-between ${plan.popular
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
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-xl text-slate-900">{plan.name}</h3>
                  {isCurrent && (
                    <span className="text-[11px] font-bold px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg border border-slate-300">
                      বর্তমান প্ল্যান
                    </span>
                  )}
                </div>

                <div className="mt-5 mb-6">
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-black text-slate-950">৳{price.amount.toLocaleString('en-US')}</span>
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

                {/* Features List */}
                <div className="space-y-3 pt-4 border-t border-slate-100 text-sm">
                  {plan.features.map((feat, idx) => (
                    <div key={idx} className="flex items-start gap-2.5">
                      <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Check className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-slate-700 leading-snug">{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Button */}
              <div className="pt-8">
                <button
                  onClick={() => setSelectedPlan(plan)}
                  className={`w-full py-3.5 rounded-2xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${isCurrent
                      ? 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                      : plan.popular
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/30'
                        : 'bg-slate-900 hover:bg-slate-800 text-white'
                    }`}
                >
                  <span>{isCurrent ? 'রিনিউ বা পরিবর্তন করুন' : 'এই প্ল্যানে আপগ্রেড করুন'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

            </div>
          );
        })}
      </div>

      {/* Upgrade / Payment Modal */}
      {selectedPlan && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">

            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  {selectedPlan.name} সাবস্ক্রিপশন
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  বিলিং: {billingCycle === 'yearly' ? 'বাৎসরিক' : 'মাসিক'} • মোট দেয়: ৳{getPlanPrice(selectedPlan).amount.toLocaleString('en-US')}
                </p>
              </div>
              <button
                onClick={() => setSelectedPlan(null)}
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center font-bold"
              >
                ✕
              </button>
            </div>

            {alertMsg && (
              <div className={`p-4 rounded-2xl text-sm font-semibold flex items-center gap-3 ${alertMsg.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border border-rose-200'
                }`}>
                {alertMsg.type === 'success' ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : <AlertCircle className="w-5 h-5 text-rose-600" />}
                <span>{alertMsg.text}</span>
              </div>
            )}

            {/* Payment Instructions */}
            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">পেমেন্ট করার নিয়ম</span>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('bkash')}
                  className={`flex-1 py-2.5 px-4 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition-all ${paymentMethod === 'bkash'
                      ? 'border-pink-600 bg-pink-50 text-pink-700'
                      : 'border-slate-300 bg-white text-slate-700'
                    }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-pink-600"></span>
                  <span>bKash (বিকাশ)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('nagad')}
                  className={`flex-1 py-2.5 px-4 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition-all ${paymentMethod === 'nagad'
                      ? 'border-orange-600 bg-orange-50 text-orange-700'
                      : 'border-slate-300 bg-white text-slate-700'
                    }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-orange-600"></span>
                  <span>Nagad (নগদ)</span>
                </button>
              </div>

              <div className="text-xs text-slate-600 space-y-1.5 pt-1">
                <p>১. আপনার বিকাশ বা নগদ পার্সোনাল অ্যাপে গিয়ে <strong>Send Money</strong> অপশন নির্বাচন করুন।</p>
                <p>২. প্রাপক নম্বর: <strong className="text-slate-900 font-mono text-sm bg-slate-200/80 px-2 py-0.5 rounded">01755123456</strong> (পার্সোনাল)</p>
                <p>৩. টাকার পরিমাণ: <strong className="text-emerald-700 font-bold">৳{getPlanPrice(selectedPlan).amount}</strong></p>
                <p>৪. ট্রানজেকশন সম্পন্ন করার পর প্রাপ্ত <strong>TrxID</strong> নিচের ঘরে দিয়ে সাবমিট করুন।</p>
              </div>
            </div>

            <form onSubmit={handleUpgrade} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  ট্রানজেকশন আইডি (TrxID)
                </label>
                <input
                  type="text"
                  required
                  placeholder="যেমন: BKA987XYZ1"
                  value={trxId}
                  onChange={(e) => setTrxId(e.target.value.toUpperCase())}
                  className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 font-mono font-bold text-slate-900 uppercase"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-2xl shadow-lg shadow-emerald-600/30 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <span>ভেরিফাই করা হচ্ছে...</span>
                ) : (
                  <>
                    <ShieldCheck className="w-5 h-5" />
                    <span>পেমেন্ট নিশ্চিত করুন ও প্ল্যান সক্রিয় করুন</span>
                  </>
                )}
              </button>
            </form>

          </div>
        </div>
      )}

      {/* Support and FAQ */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center flex-shrink-0">
            <PhoneCall className="w-6 h-6" />
          </div>
          <div>
            <h4 className="font-bold text-slate-900">কাস্টম এন্টারপ্রাইজ বা কোনো প্রশ্ন রয়েছে?</h4>
            <p className="text-xs text-slate-500 mt-0.5">আমাদের মার্চেন্ট সাপোর্ট টিম সার্বক্ষণিক সহায়তা করতে প্রস্তুত</p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-bold">
          <a
            href="https://wa.me/8801755123456"
            target="_blank"
            rel="noopener noreferrer"
            className="px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white transition-colors"
          >
            হোয়াটসঅ্যাপে কথা বলুন
          </a>
        </div>
      </div>

    </div>
  );
}
