'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import confetti from 'canvas-confetti';
import BrandLogo from '@/components/BrandLogo';
import { 
  ShieldCheck, 
  Copy, 
  Check, 
  Clock, 
  AlertCircle, 
  ArrowRight, 
  Sparkles, 
  HelpCircle,
  RefreshCw,
  Lock,
  ChevronRight,
  ExternalLink
} from 'lucide-react';
import { PaymentMethodType } from '@/lib/types';

export default function CheckoutPage() {
  const params = useParams();
  const router = useRouter();
  const paymentId = params.paymentId as string;

  const [payment, setPayment] = useState<any>(null);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodType>('bkash');
  const [trxId, setTrxId] = useState('');
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(1200); // 20 minutes countdown
  const [isSimulatingSms, setIsSimulatingSms] = useState(false);

  // Fetch Payment Data
  const loadPaymentData = async () => {
    try {
      const res = await fetch(`/api/v1/checkout/${paymentId}`);
      const data = await res.json();
      if (data.success && data.payment) {
        setPayment(data.payment);
        if (data.payment.payment_method) {
          setSelectedMethod(data.payment.payment_method);
        }
        if (data.payment.status === 'COMPLETED') {
          router.replace(`/pay/${paymentId}/success`);
        }
      } else {
        setErrorMsg('পেমেন্ট লিংকটি সঠিক নয় বা মেয়াদ উত্তীর্ণ হয়ে গেছে।');
      }
    } catch (e) {
      setErrorMsg('সার্ভারে সংযোগ পেতে সমস্যা হয়েছে।');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPaymentData();
    // Background polling every 4 seconds in case auto-verified by server
    const pollInterval = setInterval(() => {
      fetch(`/api/v1/checkout/${paymentId}`)
        .then(res => res.json())
        .then(d => {
          if (d.success && d.payment && d.payment.status === 'COMPLETED') {
            router.replace(`/pay/${paymentId}/success`);
          }
        }).catch(() => {});
    }, 4000);

    return () => clearInterval(pollInterval);
  }, [paymentId]);

  // Expiry Countdown timer
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTimer = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleCopy = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  // Get Target Number based on selected method
  const getTargetNumber = () => {
    if (!payment?.brand) return '01700000000';
    switch (selectedMethod) {
      case 'bkash':
        return payment.brand.bkash_number || '01755123456';
      case 'nagad':
        return payment.brand.nagad_number || '01812987654';
      case 'rocket':
        return payment.brand.rocket_number || '01912345678';
      case 'upay':
        return payment.brand.upay_number || '01612345678';
      default:
        return payment.brand.bkash_number || '01755123456';
    }
  };

  const getAccountTypeLabel = () => {
    if (selectedMethod === 'bkash') {
      return payment?.brand?.bkash_type === 'merchant' ? 'মার্চেন্ট পেমেন্ট' : 'পার্সোনাল (Send Money)';
    }
    if (selectedMethod === 'nagad') {
      return payment?.brand?.nagad_type === 'merchant' ? 'মার্চেন্ট পেমেন্ট' : 'পার্সোনাল (Send Money)';
    }
    return 'পার্সোনাল (Send Money)';
  };

  // Handle Verify Click
  const handleVerify = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!trxId.trim()) {
      setErrorMsg('অনুগ্রহ করে ট্রানজেকশন আইডি (TrxID) লিখুন।');
      return;
    }

    setVerifying(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await fetch('/api/v1/checkout/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          payment_id: paymentId,
          trx_id: trxId.trim().toUpperCase(),
        }),
      });

      const data = await res.json();

      if (data.success) {
        setSuccessMsg(data.message);
        try {
          confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 }
          });
        } catch (_) {}
        setTimeout(() => {
          router.replace(`/pay/${paymentId}/success`);
        }, 1200);
      } else {
        setErrorMsg(data.message);
      }
    } catch (err: any) {
      setErrorMsg('ভেরিফিকেশন সম্পন্ন করতে সমস্যা হয়েছে। ইন্টারনেট চেক করুন।');
    } finally {
      setVerifying(false);
    }
  };

  // One-click Demo Simulator Helper
  const handleQuickTestSimulate = async () => {
    setIsSimulatingSms(true);
    setErrorMsg(null);
    try {
      const fakeTrx = 'TEST' + Math.random().toString(36).substring(2, 7).toUpperCase();
      const res = await fetch('/api/v1/simulator/simulate-sms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brand_id: payment?.brand_id,
          provider: selectedMethod,
          amount: payment?.amount,
          trx_id: fakeTrx,
          sender_phone: '01711223344'
        })
      });
      const data = await res.json();
      if (data.success) {
        setTrxId(fakeTrx);
        setSuccessMsg(`সিমুলেটেড ${selectedMethod.toUpperCase()} এসএমএস পাঠানো হয়েছে! এখন "ভেরিফাই করুন" চাপুন।`);
      }
    } catch (e) {
      setErrorMsg('সিমুলেশন ব্যর্থ হয়েছে');
    } finally {
      setIsSimulatingSms(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-3xl shadow-lg border border-slate-200 text-center space-y-4 max-w-sm w-full">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <RefreshCw className="w-6 h-6 animate-spin" />
          </div>
          <h2 className="text-lg font-bold text-slate-800">পেমেন্ট গেটওয়ে লোড হচ্ছে...</h2>
          <p className="text-xs text-slate-500">অনুগ্রহ করে কয়েক সেকেন্ড অপেক্ষা করুন</p>
        </div>
      </div>
    );
  }

  if (errorMsg && !payment) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-3xl shadow-lg border border-slate-200 text-center space-y-4 max-w-md w-full">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">ভুল অথবা মেয়াদোত্তীর্ণ রিকোয়েস্ট</h2>
          <p className="text-sm text-slate-600">{errorMsg}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-100 via-slate-50 to-slate-200 py-3 sm:py-6 px-3 sm:px-6 flex flex-col justify-center items-center">
      
      {/* Checkout Card */}
      <div className="w-full max-w-lg bg-white rounded-2xl sm:rounded-3xl shadow-xl sm:shadow-2xl shadow-slate-300/60 border border-slate-200 overflow-hidden">
        
        {/* Top Header */}
        <div className="bg-slate-900 text-white p-4 sm:p-6 relative overflow-hidden">
          <div className="absolute right-0 top-0 translate-x-4 -translate-y-4 w-32 h-32 rounded-full bg-emerald-500/10 blur-xl"></div>
          
          <div className="flex items-center justify-between mb-3 sm:mb-4">
            <div className="flex items-center gap-2">
              <BrandLogo variant="dark" size="sm" showSubtitle={false} />
            </div>

            <div className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1 bg-slate-800/80 rounded-full border border-slate-700 text-xs font-semibold text-emerald-400">
              <Clock className="w-3.5 h-3.5" />
              <span className="num-text font-bold">{formatTimer(timeLeft)}</span>
            </div>
          </div>

          <div className="bg-slate-800/90 rounded-xl sm:rounded-2xl p-3.5 sm:p-4 border border-slate-700/60 flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] sm:text-xs text-slate-400 font-medium">মার্চেন্ট / স্টোর</p>
              <h1 className="font-bold text-sm sm:text-base text-white truncate max-w-[180px] sm:max-w-[220px]">
                {payment?.brand?.name || 'ই-কমার্স মার্চেন্ট'}
              </h1>
              <p className="text-[10px] sm:text-[11px] font-mono text-slate-400 truncate">অর্ডার: {payment?.order_id}</p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-[11px] sm:text-xs text-slate-400 font-medium">মোট প্রদেয় টাকা</p>
              <div className="text-xl sm:text-2xl font-extrabold text-emerald-400 num-text tracking-tight">
                ৳ {Number(payment?.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </div>
            </div>
          </div>
        </div>

        {/* Method Switcher Tabs */}
        <div className="p-4 sm:p-6 pb-2">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
            পেমেন্ট মাধ্যম বেছে নিন:
          </label>
          <div className="grid grid-cols-4 gap-2">
            
            {/* bKash Tab */}
            <button
              type="button"
              onClick={() => { setSelectedMethod('bkash'); setErrorMsg(null); }}
              className={`p-3 rounded-2xl border text-center transition-all flex flex-col items-center justify-center gap-1 ${
                selectedMethod === 'bkash'
                  ? 'bg-pink-50 border-pink-500 text-pink-700 ring-2 ring-pink-500/20 shadow-sm'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span className="w-3 h-3 rounded-full bg-pink-600 block"></span>
              <span className="font-bold text-xs sm:text-sm">বিকাশ</span>
            </button>

            {/* Nagad Tab */}
            <button
              type="button"
              onClick={() => { setSelectedMethod('nagad'); setErrorMsg(null); }}
              className={`p-3 rounded-2xl border text-center transition-all flex flex-col items-center justify-center gap-1 ${
                selectedMethod === 'nagad'
                  ? 'bg-orange-50 border-orange-500 text-orange-700 ring-2 ring-orange-500/20 shadow-sm'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span className="w-3 h-3 rounded-full bg-orange-600 block"></span>
              <span className="font-bold text-xs sm:text-sm">নগদ</span>
            </button>

            {/* Rocket Tab */}
            <button
              type="button"
              onClick={() => { setSelectedMethod('rocket'); setErrorMsg(null); }}
              className={`p-3 rounded-2xl border text-center transition-all flex flex-col items-center justify-center gap-1 ${
                selectedMethod === 'rocket'
                  ? 'bg-purple-50 border-purple-500 text-purple-700 ring-2 ring-purple-500/20 shadow-sm'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span className="w-3 h-3 rounded-full bg-purple-600 block"></span>
              <span className="font-bold text-xs sm:text-sm">রকেট</span>
            </button>

            {/* Upay Tab */}
            <button
              type="button"
              onClick={() => { setSelectedMethod('upay'); setErrorMsg(null); }}
              className={`p-3 rounded-2xl border text-center transition-all flex flex-col items-center justify-center gap-1 ${
                selectedMethod === 'upay'
                  ? 'bg-blue-50 border-blue-600 text-blue-800 ring-2 ring-blue-600/20 shadow-sm'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span className="w-3 h-3 rounded-full bg-blue-700 block"></span>
              <span className="font-bold text-xs sm:text-sm">উপায়</span>
            </button>
          </div>
        </div>

        {/* Step-by-Step Payment Instructions */}
        <div className="p-4 sm:p-6 pt-2 space-y-4">
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
            
            {/* Step 1 */}
            <div className="flex items-start gap-3">
              <span className="w-5 h-5 rounded-full bg-emerald-600 text-white font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                ১
              </span>
              <div className="text-xs sm:text-sm text-slate-700 leading-snug">
                আপনার <strong className="text-slate-900 font-bold uppercase">{selectedMethod}</strong> অ্যাপে গিয়ে 
                <span className="inline-block mx-1 font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md">
                  {getAccountTypeLabel()}
                </span> 
                অপশন বেছে নিন।
              </div>
            </div>

            {/* Step 2: Number Copy Box */}
            <div className="flex items-start gap-3">
              <span className="w-5 h-5 rounded-full bg-emerald-600 text-white font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                ২
              </span>
              <div className="w-full">
                <span className="text-xs text-slate-600 block mb-1">এই নাম্বারে টাকা পাঠান:</span>
                <div className="flex items-center justify-between bg-white border border-slate-300 rounded-xl px-3.5 py-2">
                  <span className="font-mono text-base font-bold text-slate-900 tracking-wider">
                    {getTargetNumber()}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(getTargetNumber(), 'number')}
                    className="flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1.5 rounded-lg transition-colors"
                  >
                    {copiedField === 'number' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>কপি হয়েছে</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>কপি</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Step 3: Exact Amount Copy */}
            <div className="flex items-start gap-3">
              <span className="w-5 h-5 rounded-full bg-emerald-600 text-white font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                ৩
              </span>
              <div className="w-full">
                <div className="flex items-center justify-between text-xs sm:text-sm text-slate-700">
                  <span>ঠিক এই পরিমাণ টাকা পাঠাবেন:</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(String(payment?.amount), 'amount')}
                    className="text-xs font-bold text-emerald-700 underline hover:text-emerald-800"
                  >
                    {copiedField === 'amount' ? 'কপি হয়েছে!' : 'টাকা কপি করুন'}
                  </button>
                </div>
                <div className="font-extrabold text-lg text-slate-900 num-text mt-0.5">
                  ৳ {payment?.amount}
                </div>
              </div>
            </div>

            {/* Step 4: TrxID Prompt */}
            <div className="flex items-start gap-3">
              <span className="w-5 h-5 rounded-full bg-emerald-600 text-white font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                ৪
              </span>
              <div className="text-xs sm:text-sm text-slate-700 leading-snug">
                টাকা পাঠানো সফল হলে ফিরতি মেসেজের <strong className="text-slate-900 font-bold">TrxID</strong> টি নিচে লিখে ভেরিফাই করুন।
              </div>
            </div>
          </div>

          {/* Verification Form */}
          <form onSubmit={handleVerify} className="space-y-3 pt-1">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                ট্রানজেকশন আইডি (TrxID) দিন:
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={trxId}
                  onChange={(e) => {
                    setTrxId(e.target.value.toUpperCase());
                    setErrorMsg(null);
                  }}
                  placeholder="যেমন: BKA876XYZ9 বা 71AF902A"
                  className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3.5 font-mono text-base font-bold text-slate-900 uppercase tracking-widest placeholder:normal-case placeholder:font-normal placeholder:tracking-normal focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                />
                {trxId && (
                  <button
                    type="button"
                    onClick={() => setTrxId('')}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 font-bold"
                  >
                    মুছুন
                  </button>
                )}
              </div>
            </div>

            {/* Error & Success Messages */}
            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm flex items-start gap-2 animate-shake">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm flex items-start gap-2">
                <Check className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* Verify Button */}
            <button
              type="submit"
              disabled={verifying}
              className={`w-full py-4 px-6 rounded-2xl font-extrabold text-base text-white shadow-lg transition-all flex items-center justify-center gap-2 ${
                selectedMethod === 'bkash'
                  ? 'bg-pink-600 hover:bg-pink-700 shadow-pink-600/30'
                  : selectedMethod === 'nagad'
                  ? 'bg-orange-600 hover:bg-orange-700 shadow-orange-600/30'
                  : selectedMethod === 'rocket'
                  ? 'bg-purple-700 hover:bg-purple-800 shadow-purple-700/30'
                  : 'bg-blue-800 hover:bg-blue-900 shadow-blue-800/30'
              }`}
            >
              {verifying ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  <span>ভেরিফাই করা হচ্ছে...</span>
                </>
              ) : (
                <>
                  <span>ভেরিফাই করুন</span>
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Simulator Tool (For instant testing without real money) */}
          <div className="mt-4 pt-3 border-t border-dashed border-slate-200">
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                <span className="text-xs text-slate-700 font-semibold">স্যান্ডবক্স টেস্ট করতে চান?</span>
              </div>
              <button
                type="button"
                onClick={handleQuickTestSimulate}
                disabled={isSimulatingSms}
                className="text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 px-3 py-1.5 rounded-xl transition-all shadow-sm"
              >
                {isSimulatingSms ? 'সিমুলেট হচ্ছে...' : 'টেস্ট এসএমএস পুশ করুন'}
              </button>
            </div>
          </div>

          <div className="text-center pt-2">
            <p className="text-[11px] text-slate-400 flex items-center justify-center gap-1 font-medium">
              <Lock className="w-3 h-3 text-emerald-600" />
              <span>নির্ভর পে ২৫৬-বিট এন্ড-টু-এন্ড এনক্রিপশন দ্বারা সুরক্ষিত</span>
            </p>
          </div>
        </div>

      </div>

      <div className="mt-6 text-center text-xs text-slate-500 font-medium">
        পেমেন্ট গেটওয়ে চালিত হচ্ছে <span className="font-bold text-slate-700">নির্ভর পে (Nirvor Pay)</span> প্ল্যাটফর্ম দ্বারা
      </div>
    </div>
  );
}
