'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import confetti from 'canvas-confetti';
import { CheckCircle2, ArrowRight, ShieldCheck, Download, Store, Calendar, CreditCard, Hash } from 'lucide-react';

export default function PaymentSuccessPage() {
  const params = useParams();
  const router = useRouter();
  const paymentId = params.paymentId as string;

  const [payment, setPayment] = useState<any>(null);
  const [countdown, setCountdown] = useState(6);

  useEffect(() => {
    // Fire confetti bursts on load
    try {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.5 },
      });
      setTimeout(() => {
        confetti({
          particleCount: 50,
          angle: 60,
          spread: 55,
          origin: { x: 0 },
        });
        confetti({
          particleCount: 50,
          angle: 120,
          spread: 55,
          origin: { x: 1 },
        });
      }, 300);
    } catch (_) {}

    // Fetch payment data
    fetch(`/api/v1/checkout/${paymentId}`)
      .then(res => res.json())
      .then(d => {
        if (d.success && d.payment) {
          setPayment(d.payment);
        }
      });
  }, [paymentId]);

  // Countdown timer for automatic redirect
  useEffect(() => {
    if (!payment) return;
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          if (payment?.redirect_url) {
            window.location.href = payment.redirect_url;
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [payment]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-100 via-slate-50 to-slate-200 py-10 px-4 flex flex-col items-center justify-center">
      
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl shadow-slate-300/60 border border-slate-200 overflow-hidden">
        
        {/* Success Header with Green Gradient */}
        <div className="bg-gradient-to-tr from-emerald-600 via-teal-600 to-emerald-700 text-white p-8 text-center relative overflow-hidden">
          <div className="w-20 h-20 rounded-full bg-white/20 backdrop-blur flex items-center justify-center mx-auto mb-4 border-2 border-white/40 shadow-inner">
            <CheckCircle2 className="w-12 h-12 text-white" />
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight">পেমেন্ট সফল হয়েছে!</h1>
          <p className="text-emerald-100 text-sm mt-1">আপনার লেনদেনটি সফলভাবে যাচাই করা হয়েছে।</p>
          
          <div className="mt-4 inline-block bg-white/20 backdrop-blur px-4 py-1.5 rounded-full text-xs font-semibold text-white border border-white/30">
            নির্ভর পে দ্বারা ভেরিফাইড
          </div>
        </div>

        {/* Receipt Details */}
        <div className="p-6 space-y-5">
          <div className="text-center py-2 border-b border-dashed border-slate-200">
            <span className="text-xs text-slate-500 uppercase tracking-wider font-semibold">মোট পরিশোধিত টাকা</span>
            <div className="text-3xl font-extrabold text-slate-900 num-text mt-1">
              ৳ {Number(payment?.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </div>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between text-slate-600">
              <span className="flex items-center gap-2">
                <Store className="w-4 h-4 text-slate-400" />
                <span>মার্চেন্ট স্টোর:</span>
              </span>
              <span className="font-bold text-slate-900">{payment?.brand?.name || 'ই-কমার্স মার্চেন্ট'}</span>
            </div>

            <div className="flex items-center justify-between text-slate-600">
              <span className="flex items-center gap-2">
                <Hash className="w-4 h-4 text-slate-400" />
                <span>অর্ডার আইডি:</span>
              </span>
              <span className="font-mono font-bold text-slate-800">{payment?.order_id || 'N/A'}</span>
            </div>

            <div className="flex items-center justify-between text-slate-600">
              <span className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-slate-400" />
                <span>TrxID:</span>
              </span>
              <span className="font-mono font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200">
                {payment?.trx_id || 'VERIFIED'}
              </span>
            </div>

            <div className="flex items-center justify-between text-slate-600">
              <span className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-slate-400" />
                <span>পেমেন্ট মাধ্যম:</span>
              </span>
              <span className="font-bold text-slate-800 uppercase">{payment?.payment_method || 'bKash'}</span>
            </div>

            <div className="flex items-center justify-between text-slate-600">
              <span className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-slate-400" />
                <span>তারিখ ও সময়:</span>
              </span>
              <span className="text-xs font-medium text-slate-700">
                {payment?.paid_at ? new Date(payment.paid_at).toLocaleString('bn-BD') : new Date().toLocaleString('bn-BD')}
              </span>
            </div>
          </div>

          {/* Return Button & Countdown */}
          <div className="pt-3 space-y-3">
            <button
              onClick={() => {
                if (payment?.redirect_url) {
                  window.location.href = payment.redirect_url;
                } else {
                  router.push('/');
                }
              }}
              className="w-full bg-slate-900 hover:bg-emerald-700 text-white font-bold py-3.5 px-4 rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2"
            >
              <span>ওয়েবসাইটে ফিরে যান</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {payment?.redirect_url && (
              <p className="text-center text-xs text-slate-500">
                <span className="font-bold text-emerald-600 num-text">{countdown}</span> সেকেন্ডের মধ্যে স্বয়ংক্রিয়ভাবে রিডাইরেক্ট হবে...
              </p>
            )}
          </div>
        </div>

      </div>

      <div className="mt-6 text-center text-xs text-slate-500">
        পেমেন্ট গেটওয়ে চালিত হচ্ছে <span className="font-bold text-slate-700">নির্ভর পে</span> দ্বারা
      </div>
    </div>
  );
}
