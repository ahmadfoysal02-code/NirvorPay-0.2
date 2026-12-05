'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  KeyRound,
  ArrowRight,
  RefreshCw,
  AlertCircle,
  Eye,
  EyeOff,
  Delete,
} from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';

export default function SuperAdminPinLoginPage() {
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/v1/admin/auth/me', { credentials: 'include' })
      .then((r) => {
        if (r.ok) window.location.replace('/admin');
      })
      .catch(() => {});
  }, []);

  const submitPin = async (pinValue: string) => {
    const clean = pinValue.replace(/\D/g, '').trim();
    if (clean.length < 4) {
      setErrorMsg('কমপক্ষে ৪ সংখ্যার পিন কোড দিন।');
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/v1/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: clean }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        window.location.href = '/admin';
      } else {
        setErrorMsg(data.message || 'ভুল পিন কোড!');
        setPin('');
      }
    } catch {
      setErrorMsg('সার্ভারের সাথে সংযোগ স্থাপন করা যায়নি।');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitPin(pin);
  };

  const appendDigit = (digit: string) => {
    if (loading || pin.length >= 12) return;
    setErrorMsg(null);
    setPin((prev) => prev + digit);
  };

  const handleBackspace = () => {
    if (loading) return;
    setPin((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    if (loading) return;
    setPin('');
    setErrorMsg(null);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-3">
          <Link href="/" className="inline-block">
            <BrandLogo variant="dark" size="md" />
          </Link>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-extrabold uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Super Admin PIN Lock</span>
          </div>
          <h1 className="text-2xl font-extrabold text-white">সুপার অ্যাডমিন পিন লগইন</h1>
          <p className="text-xs text-slate-400">
            প্রবেশ করতে আপনার সিকিউরিটি পিন কোড দিন
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5">
          {errorMsg && (
            <div className="p-3 rounded-2xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <KeyRound className="w-4 h-4 text-emerald-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                autoFocus
                maxLength={12}
                value={pin}
                onChange={(e) => {
                  setErrorMsg(null);
                  setPin(e.target.value.replace(/\D/g, '').slice(0, 12));
                }}
                placeholder="• • • • • •"
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-2xl pl-10 pr-11 py-3.5 text-center text-xl font-extrabold tracking-[0.45em] text-white placeholder-slate-600 focus:outline-none font-mono"
              />
              <button
                type="button"
                onClick={() => setShowPin((v) => !v)}
                aria-label="Toggle PIN visibility"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 p-1"
              >
                {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {/* Interactive Numeric Keypad */}
            <div className="grid grid-cols-3 gap-2.5">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => appendDigit(digit)}
                  className="py-3 rounded-2xl bg-slate-950 hover:bg-slate-800 active:scale-95 border border-slate-800 text-lg font-extrabold text-white transition-all font-mono"
                >
                  {digit}
                </button>
              ))}

              <button
                type="button"
                onClick={handleClear}
                className="py-3 rounded-2xl bg-slate-950 hover:bg-slate-800 active:scale-95 border border-slate-800 text-xs font-bold text-slate-400 hover:text-white transition-all"
              >
                Clear
              </button>

              <button
                type="button"
                onClick={() => appendDigit('0')}
                className="py-3 rounded-2xl bg-slate-950 hover:bg-slate-800 active:scale-95 border border-slate-800 text-lg font-extrabold text-white transition-all font-mono"
              >
                0
              </button>

              <button
                type="button"
                onClick={handleBackspace}
                aria-label="Backspace"
                className="py-3 rounded-2xl bg-slate-950 hover:bg-slate-800 active:scale-95 border border-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition-all"
              >
                <Delete className="w-5 h-5" />
              </button>
            </div>

            <button
              type="submit"
              disabled={loading || pin.length < 4}
              className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-extrabold rounded-2xl shadow-lg shadow-emerald-950/50 transition-all flex items-center justify-center gap-2 text-sm"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>যাচাই করা হচ্ছে...</span>
                </>
              ) : (
                <>
                  <span>আনলক করুন</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

        <div className="text-center">
          <Link href="/" className="text-xs text-slate-500 hover:text-slate-300 font-semibold transition-colors">
            &larr; মূল ওয়েবসাইটে ফিরে যান
          </Link>
        </div>
      </div>
    </div>
  );
}
