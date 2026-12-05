'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import confetti from 'canvas-confetti';
import QRCode from 'qrcode';
import {
  Home,
  ChevronLeft,
  Languages,
  X,
  Headphones,
  HelpCircle,
  Info,
  Copy,
  Check,
  Eye,
  EyeOff,
  AlertCircle,
  RefreshCw,
  PhoneCall,
  MessageCircle,
  Mail,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { PaymentMethodType } from '@/lib/types';
import { GatewayLogo } from '@/components/PaymentGatewayLogos';

interface GatewayOption {
  id: PaymentMethodType;
  labelBn: string;
  labelEn: string;
  upperName: string;
  ussd: string;
  number: string;
  qrUrl?: string;
  accountType: 'personal' | 'merchant';
  primaryBg: string;
  primaryHover: string;
  primaryText: string;
}

export default function CheckoutPage() {
  const params = useParams();
  const router = useRouter();
  const paymentId = params.paymentId as string;

  const [payment, setPayment] = useState<any>(null);
  const [step, setStep] = useState<'select' | 'verify'>('select');
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodType | null>(null);
  const [trxId, setTrxId] = useState('');
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(1200);
  const [lang, setLang] = useState<'bn' | 'en'>('bn');
  const [activeInfoPanel, setActiveInfoPanel] = useState<'support' | 'faq' | 'details' | null>(null);
  const [showQr, setShowQr] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [supportInfo, setSupportInfo] = useState<{
    phone?: string;
    whatsapp?: string;
    email?: string;
    hours?: string;
  }>({});

  const loadPaymentData = async () => {
    try {
      const res = await fetch(`/api/v1/checkout/${paymentId}`);
      const data = await res.json();
      if (data.success && data.payment) {
        setPayment(data.payment);
        if (data.payment.status === 'COMPLETED') {
          router.replace(`/pay/${paymentId}/success`);
        }
      } else {
        setErrorMsg(
          lang === 'bn'
            ? 'পেমেন্ট লিংকটি সঠিক নয় বা মেয়াদ উত্তীর্ণ হয়ে গেছে।'
            : 'Invalid or expired payment request.'
        );
      }
    } catch {
      setErrorMsg(
        lang === 'bn'
          ? 'সার্ভারে সংযোগ পেতে সমস্যা হয়েছে।'
          : 'Failed to connect to payment server.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPaymentData();

    // Load dynamic support info from public settings
    fetch('/api/v1/settings')
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.settings) {
          setSupportInfo({
            phone: d.settings.support_phone,
            whatsapp: d.settings.support_whatsapp,
            email: d.settings.support_email,
            hours: d.settings.support_hours,
          });
        }
      })
      .catch(() => {});

    // Background polling every 4 seconds in case auto-verified by Android SMS
    const pollInterval = setInterval(() => {
      fetch(`/api/v1/checkout/${paymentId}`)
        .then((res) => res.json())
        .then((d) => {
          if (d.success && d.payment && d.payment.status === 'COMPLETED') {
            router.replace(`/pay/${paymentId}/success`);
          }
        })
        .catch(() => {});
    }, 4000);

    return () => clearInterval(pollInterval);
  }, [paymentId]);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Build available methods ONLY for numbers actually configured by the merchant
  const availableMethods: GatewayOption[] = useMemo(() => {
    const brand = payment?.brand;
    if (!brand) return [];

    const candidates: GatewayOption[] = [
      {
        id: 'bkash',
        labelBn: 'বিকাশ',
        labelEn: 'bKash',
        upperName: 'BKASH',
        ussd: '*247#',
        number: String(brand.bkash_number || '').trim(),
        qrUrl: String(brand.bkash_qr_url || '').trim(),
        accountType: brand.bkash_type === 'merchant' ? 'merchant' : 'personal',
        primaryBg: '#CF2056',
        primaryHover: '#B81A4A',
        primaryText: '#FFFFFF',
      },
      {
        id: 'nagad',
        labelBn: 'নগদ',
        labelEn: 'Nagad',
        upperName: 'NAGAD',
        ussd: '*167#',
        number: String(brand.nagad_number || '').trim(),
        qrUrl: String(brand.nagad_qr_url || '').trim(),
        accountType: brand.nagad_type === 'merchant' ? 'merchant' : 'personal',
        primaryBg: '#E84E0F',
        primaryHover: '#CC430C',
        primaryText: '#FFFFFF',
      },
      {
        id: 'rocket',
        labelBn: 'রকেট',
        labelEn: 'Rocket',
        upperName: 'ROCKET',
        ussd: '*322#',
        number: String(brand.rocket_number || '').trim(),
        qrUrl: String(brand.rocket_qr_url || '').trim(),
        accountType: 'personal',
        primaryBg: '#7B2CBF',
        primaryHover: '#6622A3',
        primaryText: '#FFFFFF',
      },
      {
        id: 'upay',
        labelBn: 'উপায়',
        labelEn: 'Upay',
        upperName: 'UPAY',
        ussd: '*268#',
        number: String(brand.upay_number || '').trim(),
        qrUrl: String(brand.upay_qr_url || '').trim(),
        accountType: 'personal',
        primaryBg: '#0052A5',
        primaryHover: '#004085',
        primaryText: '#FFFFFF',
      },
    ];

    return candidates.filter((m) => m.number.length > 0);
  }, [payment]);

  const activeMethodObj = useMemo(
    () => availableMethods.find((m) => m.id === selectedMethod) || null,
    [availableMethods, selectedMethod]
  );

  // Use merchant's uploaded QR image if present, otherwise generate QR code from wallet number
  useEffect(() => {
    if (!showQr || !activeMethodObj?.number) {
      setQrDataUrl(null);
      return;
    }
    if (activeMethodObj.qrUrl) {
      setQrDataUrl(activeMethodObj.qrUrl);
      return;
    }
    QRCode.toDataURL(activeMethodObj.number, {
      width: 220,
      margin: 2,
      color: { dark: '#0F172A', light: '#FFFFFF' },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(null));
  }, [showQr, activeMethodObj?.number, activeMethodObj?.qrUrl]);

  const formatTimer = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleCopy = (text: string, fieldName: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleProceedToGateway = (methodObj?: GatewayOption | null) => {
    const target = methodObj || activeMethodObj;
    if (!target) return;

    setSelectedMethod(target.id);
    setErrorMsg(null);
    setShowQr(false);
    setStep('verify');

    // Persist selected payment method & merchant's target number
    fetch(`/api/v1/checkout/${paymentId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        payment_method: target.id,
        target_number: target.number,
      }),
    }).catch(() => {});
  };

  const handleCloseCheckout = () => {
    if (payment?.cancel_url && /^https?:\/\//i.test(payment.cancel_url)) {
      window.location.href = payment.cancel_url;
    } else if (window.history.length > 1) {
      router.back();
    } else {
      router.push('/');
    }
  };

  const handleVerify = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!trxId.trim()) {
      setErrorMsg(
        lang === 'bn'
          ? 'অনুগ্রহ করে ট্রানজেকশন আইডি (TrxID) লিখুন।'
          : 'Please enter your Transaction ID (TrxID).'
      );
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
            origin: { y: 0.6 },
          });
        } catch {}
        setTimeout(() => {
          router.replace(`/pay/${paymentId}/success`);
        }, 1200);
      } else {
        setErrorMsg(data.message);
      }
    } catch {
      setErrorMsg(
        lang === 'bn'
          ? 'ভেরিফিকেশন সম্পন্ন করতে সমস্যা হয়েছে। ইন্টারনেট চেক করুন।'
          : 'Network error during verification. Please try again.'
      );
    } finally {
      setVerifying(false);
    }
  };

  const brandName = payment?.brand?.name || 'NirvorPay Merchant';
  const brandLogoUrl = String(payment?.brand?.logo_url || '').trim();
  const brandInitials = brandName
    .split(/[\s.-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s: string) => s[0]?.toUpperCase())
    .join('') || 'NP';

  const hasMerchantSupport = Boolean(
    payment?.brand?.support_phone?.trim() ||
      payment?.brand?.support_whatsapp?.trim() ||
      payment?.brand?.support_email?.trim()
  );
  const effectiveSupport = hasMerchantSupport
    ? {
        phone: payment?.brand?.support_phone?.trim() || '',
        whatsapp: payment?.brand?.support_whatsapp?.trim() || '',
        email: payment?.brand?.support_email?.trim() || '',
      }
    : supportInfo;

  const formattedAmount = Number(payment?.amount || 0).toFixed(2);
  const plainAmount = Number(payment?.amount || 0);

  // Subtle light dotted background style matching Image 2 & 3
  const bgStyle: React.CSSProperties = {
    backgroundColor: '#F3F7FC',
    backgroundImage:
      'radial-gradient(rgba(59, 130, 246, 0.14) 1px, transparent 1px), radial-gradient(rgba(59, 130, 246, 0.08) 1px, #F3F7FC 1px)',
    backgroundSize: '28px 28px',
    backgroundPosition: '0 0, 14px 14px',
  };

  if (loading) {
    return (
      <div style={bgStyle} className="min-h-screen flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl shadow-lg border border-slate-200 text-center space-y-4 max-w-sm w-full">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#004EB3] flex items-center justify-center mx-auto">
            <RefreshCw className="w-6 h-6 animate-spin" />
          </div>
          <h2 className="text-lg font-bold text-slate-800">
            {lang === 'bn' ? 'পেমেন্ট গেটওয়ে লোড হচ্ছে...' : 'Loading Payment Gateway...'}
          </h2>
          <p className="text-xs text-slate-500">
            {lang === 'bn' ? 'অনুগ্রহ করে কয়েক সেকেন্ড অপেক্ষা করুন' : 'Please wait a few seconds'}
          </p>
        </div>
      </div>
    );
  }

  if (errorMsg && !payment) {
    return (
      <div style={bgStyle} className="min-h-screen flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl shadow-lg border border-slate-200 text-center space-y-4 max-w-md w-full">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            {lang === 'bn' ? 'ভুল অথবা মেয়াদোত্তীর্ণ রিকোয়েস্ট' : 'Invalid or Expired Request'}
          </h2>
          <p className="text-sm text-slate-600">{errorMsg}</p>
        </div>
      </div>
    );
  }

  // ==================== STEP 1: GATEWAY SELECTION (IMAGE 3) ====================
  if (step === 'select' || !activeMethodObj) {
    return (
      <div style={bgStyle} className="min-h-screen py-6 px-3 sm:px-6 flex flex-col justify-center items-center">
        <div className="w-full max-w-[540px] bg-white rounded-2xl shadow-[0_12px_40px_rgba(15,23,42,0.08)] border border-slate-200/90 p-5 sm:p-7">

          {/* Top Nav Strip inside Card */}
          <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 flex items-center justify-between mb-6">
            <button
              type="button"
              onClick={() => {
                setActiveInfoPanel(null);
                setSelectedMethod(null);
              }}
              className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-500 hover:text-slate-800 transition-colors"
              title="Home"
            >
              <Home className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLang((prev) => (prev === 'bn' ? 'en' : 'bn'))}
                className="px-2 py-1 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-800 flex items-center gap-1 text-xs font-bold transition-colors"
                title="Switch Language"
              >
                <Languages className="w-4 h-4" />
                <span>{lang === 'bn' ? 'BN' : 'EN'}</span>
              </button>
              <button
                type="button"
                onClick={handleCloseCheckout}
                className="w-8 h-8 rounded-lg hover:bg-rose-50 flex items-center justify-center text-slate-500 hover:text-rose-600 transition-colors"
                title="Cancel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Merchant Brand Header Row */}
          <div className="flex items-center gap-4 mb-5">
            <div className="w-16 h-16 rounded-full border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center shrink-0 shadow-xs text-lg font-extrabold text-slate-700">
              {brandLogoUrl ? (
                <img
                  src={brandLogoUrl}
                  alt={brandName}
                  className="w-full h-full object-cover"
                />
              ) : (
                brandInitials
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h1 className="text-lg sm:text-xl font-extrabold text-slate-700 truncate">
                {brandName}
              </h1>

              {/* 3 Pill Info Tabs: সাপোর্ট | তথ্যাদি | বিস্তারিত */}
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => setActiveInfoPanel((p) => (p === 'support' ? null : 'support'))}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-semibold transition-all ${
                    activeInfoPanel === 'support'
                      ? 'bg-blue-50 border-blue-300 text-[#004EB3]'
                      : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300 hover:text-slate-700'
                  }`}
                >
                  <Headphones className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'সাপোর্ট' : 'Support'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveInfoPanel((p) => (p === 'faq' ? null : 'faq'))}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-semibold transition-all ${
                    activeInfoPanel === 'faq'
                      ? 'bg-blue-50 border-blue-300 text-[#004EB3]'
                      : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300 hover:text-slate-700'
                  }`}
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'তথ্যাদি' : 'FAQ'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveInfoPanel((p) => (p === 'details' ? null : 'details'))}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-semibold transition-all ${
                    activeInfoPanel === 'details'
                      ? 'bg-blue-50 border-blue-300 text-[#004EB3]'
                      : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300 hover:text-slate-700'
                  }`}
                >
                  <Info className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'বিস্তারিত' : 'Details'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Expandable Info Panels */}
          {activeInfoPanel === 'support' && (
            <div className="mb-5 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-2">
              <div className="font-bold text-slate-900">
                {lang === 'bn' ? 'সাপোর্ট ও সহায়তা' : 'Customer Support'}
              </div>
              {effectiveSupport.phone && (
                <div className="flex items-center gap-2">
                  <PhoneCall className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <a href={`tel:${effectiveSupport.phone}`} className="font-bold text-slate-900 hover:underline font-mono">
                    {effectiveSupport.phone}
                  </a>
                </div>
              )}
              {effectiveSupport.whatsapp && (
                <div className="flex items-center gap-2">
                  <MessageCircle className="w-3.5 h-3.5 text-green-600 shrink-0" />
                  <a
                    href={`https://wa.me/${effectiveSupport.whatsapp.replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-green-700 hover:underline font-mono"
                  >
                    WhatsApp ({effectiveSupport.whatsapp})
                  </a>
                </div>
              )}
              {effectiveSupport.email && (
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span>{effectiveSupport.email}</span>
                </div>
              )}
              {!effectiveSupport.phone && !effectiveSupport.whatsapp && !effectiveSupport.email && (
                <p className="text-slate-500">
                  {lang === 'bn'
                    ? 'পেমেন্ট সংক্রান্ত কোনো সমস্যা হলে অনুগ্রহ করে মার্চেন্টের সাথে যোগাযোগ করুন।'
                    : 'Please contact the merchant store for payment assistance.'}
                </p>
              )}
            </div>
          )}

          {activeInfoPanel === 'faq' && (
            <div className="mb-5 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1.5 leading-relaxed">
              <div className="font-bold text-slate-900">
                {lang === 'bn' ? 'কীভাবে পেমেন্ট করবেন?' : 'How to Pay?'}
              </div>
              <p>
                {lang === 'bn'
                  ? '১. নিচ থেকে আপনার পছন্দের মোবাইল ব্যাংকিং মাধ্যম সিলেক্ট করুন। ২. প্রদর্শিত মার্চেন্ট/পার্সোনাল নম্বরে সঠিক টাকা পাঠান। ৩. প্রাপ্ত TrxID দিয়ে ভেরিফাই করুন।'
                  : '1. Select a mobile banking option below. 2. Send the exact amount to the displayed number. 3. Enter the TrxID and click VERIFY.'}
              </p>
            </div>
          )}

          {activeInfoPanel === 'details' && (
            <div className="mb-5 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">{lang === 'bn' ? 'ইনভয়েস আইডি:' : 'Invoice ID:'}</span>
                <span className="font-mono font-bold text-slate-900">{payment?.order_id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{lang === 'bn' ? 'মোট টাকা:' : 'Total Amount:'}</span>
                <span className="font-bold text-slate-900">৳ {formattedAmount} BDT</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{lang === 'bn' ? 'বাকি সময়:' : 'Time Remaining:'}</span>
                <span className="font-mono font-bold text-[#004EB3] flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {formatTimer(timeLeft)}
                </span>
              </div>
            </div>
          )}

          {/* Solid Royal Blue Bar: মোবাইল ব্যাংকিং */}
          <div className="bg-[#004EB3] text-white font-bold text-sm py-2.5 px-4 rounded-lg text-center mb-5 shadow-xs">
            {lang === 'bn' ? 'মোবাইল ব্যাংকিং' : 'Mobile Banking'}
          </div>

          {/* Available Payment Method Cards (Strictly Merchant Configured Numbers Only) */}
          {availableMethods.length === 0 ? (
            <div className="p-6 rounded-xl bg-amber-50 border border-amber-200 text-center space-y-2 mb-5">
              <AlertCircle className="w-6 h-6 text-amber-600 mx-auto" />
              <p className="text-xs font-bold text-amber-900">
                {lang === 'bn'
                  ? 'এই স্টোরে এখনো কোনো মোবাইল ব্যাংকিং নম্বর যুক্ত করা হয়নি।'
                  : 'No mobile banking numbers are configured for this store yet.'}
              </p>
            </div>
          ) : (
            <div
              className={`grid gap-3.5 mb-6 ${
                availableMethods.length === 1
                  ? 'grid-cols-1 max-w-[200px] mx-auto'
                  : availableMethods.length === 2
                  ? 'grid-cols-2'
                  : 'grid-cols-2 sm:grid-cols-3'
              }`}
            >
              {availableMethods.map((m) => {
                const isSelected = selectedMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      if (selectedMethod === m.id) {
                        handleProceedToGateway(m);
                      } else {
                        setSelectedMethod(m.id);
                      }
                    }}
                    className={`relative h-[74px] rounded-xl border bg-white flex items-center justify-center p-3 transition-all ${
                      isSelected
                        ? 'border-[#004EB3] ring-2 ring-[#004EB3]/20 shadow-md bg-blue-50/30'
                        : 'border-slate-200 hover:border-[#004EB3]/60 hover:shadow-sm'
                    }`}
                  >
                    <GatewayLogo method={m.id} size="md" />
                    {isSelected && (
                      <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-[#004EB3] text-white flex items-center justify-center shadow">
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Pay BDT Bottom Button */}
          <button
            type="button"
            disabled={!activeMethodObj}
            onClick={() => handleProceedToGateway(activeMethodObj)}
            className={`w-full py-3.5 px-6 rounded-xl font-bold text-sm sm:text-base transition-all ${
              activeMethodObj
                ? 'bg-[#004EB3] hover:bg-[#003F94] text-white shadow-lg shadow-blue-600/20 cursor-pointer'
                : 'bg-[#DCE8FC] text-[#2F6FED] cursor-not-allowed'
            }`}
          >
            Pay {formattedAmount} BDT
          </button>
        </div>
      </div>
    );
  }

  // ==================== STEP 2: SELECTED GATEWAY VERIFY SCREEN (IMAGE 2) ====================
  const isMerchantAccount = activeMethodObj.accountType === 'merchant';
  const actionStepLabel = isMerchantAccount
    ? lang === 'bn'
      ? '"Payment"'
      : '"Payment"'
    : '"Send Money"';

  return (
    <div style={bgStyle} className="min-h-screen py-6 px-3 sm:px-6 flex flex-col justify-center items-center">
      <div className="w-full max-w-[540px] bg-white rounded-2xl shadow-[0_12px_40px_rgba(15,23,42,0.08)] border border-slate-200/90 p-5 sm:p-7">

        {/* Top Bar with Back Arrow (<), Language Toggle, Close (×) */}
        <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={() => {
              setStep('select');
              setErrorMsg(null);
              setSuccessMsg(null);
              setShowQr(false);
            }}
            className="w-7 h-7 rounded-full border border-slate-400 hover:border-slate-700 flex items-center justify-center text-slate-600 hover:text-slate-900 transition-colors"
            title={lang === 'bn' ? 'পেছনে যান' : 'Back'}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'bn' ? 'en' : 'bn'))}
              className="px-2 py-1 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-800 flex items-center gap-1 text-xs font-bold transition-colors"
              title="Switch Language"
            >
              <Languages className="w-4 h-4" />
              <span>{lang === 'bn' ? 'BN' : 'EN'}</span>
            </button>
            <button
              type="button"
              onClick={handleCloseCheckout}
              className="w-7 h-7 rounded-lg hover:bg-rose-50 flex items-center justify-center text-slate-500 hover:text-rose-600 transition-colors"
              title="Cancel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Centered Selected Gateway Logo */}
        <div className="flex justify-center py-2 mb-4">
          <GatewayLogo method={activeMethodObj.id} size="lg" />
        </div>

        {/* Two Side-by-Side Info Boxes: Merchant/Invoice ID & Amount */}
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="flex-1 border border-slate-200 rounded-xl p-3.5 flex items-center gap-3 bg-white min-w-0">
            <div className="w-11 h-11 rounded-full border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center shrink-0 text-xs font-extrabold text-slate-600">
              {brandLogoUrl ? (
                <img
                  src={brandLogoUrl}
                  alt={brandName}
                  className="w-full h-full object-cover"
                />
              ) : (
                brandInitials
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-bold text-slate-700 text-sm truncate">{brandName}</div>
              <div className="text-[11px] text-slate-400">
                {lang === 'bn' ? 'ইনভয়েস আইডিঃ' : 'Invoice ID:'}
              </div>
              <div className="font-mono text-xs text-slate-500 break-all leading-tight">
                {payment?.order_id}
              </div>
            </div>
          </div>

          <div className="sm:w-36 border border-slate-200 rounded-xl p-3.5 flex items-center justify-center bg-white shrink-0">
            <span className="text-xl sm:text-2xl font-extrabold text-slate-600 num-text">
              ৳ {plainAmount}
            </span>
          </div>
        </div>

        {/* Colored Main Action & Instructions Card */}
        <form onSubmit={handleVerify}>
          <div
            style={{ backgroundColor: activeMethodObj.primaryBg }}
            className="rounded-xl p-4 sm:p-6 text-white shadow-md"
          >
            <h2 className="text-center font-bold text-base sm:text-lg mb-3.5">
              {lang === 'bn' ? 'ট্রান্সজেকশন আইডি দিন' : 'Enter Transaction ID'}
            </h2>

            {/* White TrxID Input Box */}
            <input
              type="text"
              value={trxId}
              onChange={(e) => {
                setTrxId(e.target.value.toUpperCase());
                setErrorMsg(null);
              }}
              placeholder={lang === 'bn' ? 'ট্রান্সজেকশন আইডি দিন' : 'Enter Transaction ID'}
              className="w-full bg-white rounded-xl px-4 py-3.5 text-slate-900 font-mono text-sm sm:text-base font-bold uppercase tracking-wider placeholder:normal-case placeholder:font-sans placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-white/60 shadow-inner"
            />

            {/* Error or Success Message */}
            {errorMsg && (
              <div className="mt-3 p-3 rounded-xl bg-white/95 text-rose-700 text-xs font-bold flex items-start gap-2 shadow">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="mt-3 p-3 rounded-xl bg-white/95 text-emerald-700 text-xs font-bold flex items-start gap-2 shadow">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* 7 Step Bullet Instructions (Matching Image 2) */}
            <ul className="mt-4 divide-y divide-white/15 text-xs sm:text-[13px] leading-relaxed">
              <li className="py-2.5 flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-white shrink-0 mt-2" />
                <span>
                  {lang === 'bn' ? (
                    <>
                      <strong className="font-bold">{activeMethodObj.ussd}</strong> ডায়াল করে আপনার{' '}
                      <strong className="font-bold">{activeMethodObj.upperName}</strong> মোবাইল মেনুতে যান অথবা{' '}
                      <strong className="font-bold">{activeMethodObj.upperName}</strong> অ্যাপে যান।
                    </>
                  ) : (
                    <>
                      Dial <strong className="font-bold">{activeMethodObj.ussd}</strong> on your phone or open your{' '}
                      <strong className="font-bold">{activeMethodObj.upperName}</strong> mobile app.
                    </>
                  )}
                </span>
              </li>

              <li className="py-2.5 flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-white shrink-0 mt-2" />
                <span>
                  <span className="text-amber-300 font-extrabold">{actionStepLabel}</span>{' '}
                  {lang === 'bn' ? '-এ ক্লিক করুন।' : '- Click on this option.'}
                </span>
              </li>

              <li className="py-2.5 space-y-2.5">
                <div className="flex items-start gap-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-white shrink-0 mt-2" />
                  <div className="flex flex-wrap items-center gap-2">
                    <span>
                      {lang === 'bn' ? 'প্রাপক নম্বর হিসেবে এই নম্বরটি লিখুনঃ ' : 'Enter receiver number: '}
                      <span className="text-amber-300 font-extrabold font-mono text-sm tracking-wide">
                        {activeMethodObj.number}
                      </span>
                    </span>

                    <button
                      type="button"
                      onClick={() => handleCopy(activeMethodObj.number, 'number')}
                      className="inline-flex items-center gap-1 bg-black/20 hover:bg-black/30 text-white px-2.5 py-1 rounded-md text-xs font-semibold transition-colors"
                    >
                      {copiedField === 'number' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-300" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowQr((v) => !v)}
                      className="inline-flex items-center gap-1 bg-black/20 hover:bg-black/30 text-white px-2.5 py-1 rounded-md text-xs font-semibold transition-colors"
                    >
                      {showQr ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>{showQr ? 'Hide QR' : 'Show QR'}</span>
                    </button>
                  </div>
                </div>

                {showQr && qrDataUrl && (
                  <div className="ml-4 p-3 rounded-xl bg-white text-slate-900 inline-flex flex-col items-center gap-1.5 shadow-lg">
                    <img src={qrDataUrl} alt="Wallet QR Code" className="w-44 h-44 rounded-lg object-contain" />
                    <span className="font-mono text-xs font-bold text-slate-700">
                      {activeMethodObj.number}
                    </span>
                  </div>
                )}
              </li>

              <li className="py-2.5 flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-white shrink-0 mt-2" />
                <div className="flex items-center gap-2 flex-wrap">
                  <span>
                    {lang === 'bn' ? 'টাকার পরিমাণঃ ' : 'Amount: '}
                    <span className="text-amber-300 font-extrabold font-mono text-sm">
                      {plainAmount}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(String(plainAmount), 'amount')}
                    className="inline-flex items-center gap-1 bg-black/15 hover:bg-black/25 text-white/90 px-2 py-0.5 rounded text-[11px] font-semibold transition-colors"
                  >
                    {copiedField === 'amount' ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedField === 'amount' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </li>

              <li className="py-2.5 flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-white shrink-0 mt-2" />
                <span>
                  {lang === 'bn' ? (
                    <>
                      নিশ্চিত করতে এখন আপনার{' '}
                      <strong className="font-bold">{activeMethodObj.upperName}</strong> মোবাইল মেনু পিন লিখুন।
                    </>
                  ) : (
                    <>
                      Now enter your <strong className="font-bold">{activeMethodObj.upperName}</strong> PIN to confirm.
                    </>
                  )}
                </span>
              </li>

              <li className="py-2.5 flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-white shrink-0 mt-2" />
                <span>
                  {lang === 'bn' ? (
                    <>
                      সবকিছু ঠিক থাকলে, আপনি{' '}
                      <strong className="font-bold">{activeMethodObj.upperName}</strong> থেকে একটি নিশ্চিতকরণ বার্তা পাবেন।
                    </>
                  ) : (
                    <>
                      You will receive a confirmation SMS from{' '}
                      <strong className="font-bold">{activeMethodObj.upperName}</strong> with a Transaction ID.
                    </>
                  )}
                </span>
              </li>

              <li className="py-2.5 flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-white shrink-0 mt-2" />
                <span>
                  {lang === 'bn' ? (
                    <>
                      এখন উপরের বক্সে আপনার{' '}
                      <span className="text-amber-300 font-bold">Transaction ID</span> দিন এবং নিচের{' '}
                      <span className="text-amber-300 font-bold">VERIFY</span> বাটনে ক্লিক করুন।
                    </>
                  ) : (
                    <>
                      Enter your <span className="text-amber-300 font-bold">Transaction ID</span> in the box above and click{' '}
                      <span className="text-amber-300 font-bold">VERIFY</span> below.
                    </>
                  )}
                </span>
              </li>
            </ul>
          </div>

          {/* Bottom Solid VERIFY Button (Outside Colored Card, Matching Image 2) */}
          <button
            type="submit"
            disabled={verifying}
            style={{ backgroundColor: activeMethodObj.primaryBg }}
            className="mt-4 w-full py-3.5 px-6 rounded-xl font-extrabold text-sm sm:text-base tracking-wider uppercase text-white shadow-md hover:opacity-95 disabled:opacity-70 transition-all flex items-center justify-center gap-2"
          >
            {verifying ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>{lang === 'bn' ? 'VERIFYING...' : 'VERIFYING...'}</span>
              </>
            ) : (
              <span>VERIFY</span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
