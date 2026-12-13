'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import BrandLogo from '@/components/BrandLogo';
import { 
  ShieldCheck, 
  ArrowRight, 
  Lock, 
  Mail, 
  Phone,
  Eye, 
  EyeOff,
  AlertCircle,
  CheckCircle2,
  KeyRound,
  ArrowLeft
} from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Forgot Password State
  const [forgotMode, setForgotMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetOtpToken, setResetOtpToken] = useState('');
  const [resetOtpCode, setResetOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [sendingResetOtp, setSendingResetOtp] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('nirvor_token') : null;
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    fetch('/api/v1/auth/me', { headers, credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.authenticated && d?.merchant) {
          router.replace('/dashboard');
        }
      })
      .catch(() => {});
  }, [router]);

  const isPhoneFormat = /^[0-9+\-\s()]+$/.test(identifier.trim()) && identifier.trim().length >= 3;

  const handleSendResetOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSendingResetOtp(true);
    try {
      const res = await fetch('/api/v1/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resetEmail.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'রিসেট কোড পাঠানো যায়নি।');
      }
      setResetOtpToken(data.otp_token);
      setSuccessMsg(data.message);
    } catch (err: any) {
      setError(err.message || 'কোড পাঠাতে সমস্যা হয়েছে।');
    } finally {
      setSendingResetOtp(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setResettingPassword(true);
    try {
      const res = await fetch('/api/v1/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: resetEmail.trim(),
          otp_code: resetOtpCode.trim(),
          otp_token: resetOtpToken,
          new_password: newPassword.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'পাসওয়ার্ড রিসেট করা যায়নি।');
      }
      setIdentifier(resetEmail.trim());
      setPassword('');
      setForgotMode(false);
      setResetOtpToken('');
      setResetOtpCode('');
      setNewPassword('');
      setSuccessMsg(data.message || 'পাসওয়ার্ড রিসেট সফল হয়েছে! এখন লগইন করুন।');
    } catch (err: any) {
      setError(err.message || 'পাসওয়ার্ড রিসেট করতে সমস্যা হয়েছে।');
    } finally {
      setResettingPassword(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);

    const cleanIdentifier = identifier.trim();
    const cleanPassword = password.trim();

    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: cleanIdentifier, password: cleanPassword }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'ইমেইল/মোবাইল নম্বর বা পাসওয়ার্ড ভুল হয়েছে।');
      }

      if (data.token && typeof window !== 'undefined') {
        localStorage.setItem('nirvor_token', data.token);
        sessionStorage.setItem('nirvor_token', data.token);
      }

      window.location.href = '/dashboard';
    } catch (err: any) {
      setError(err.message || 'লগইন করতে সমস্যা হয়েছে।');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0B1E3F] via-[#0B1E3F] to-[#07142B] text-white flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      
      {/* Top Header Logo */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link href="/" className="inline-flex items-center group mb-4">
          <BrandLogo variant="dark" size="lg" />
        </Link>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          মার্চেন্ট ড্যাশবোর্ডে লগইন করুন
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          আপনার ই-কমার্স স্টোরের পেমেন্ট ও ডিভাইস পরিচালনা করুন
        </p>
      </div>

      {/* Main Card */}
      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-[#102954]/85 backdrop-blur border border-[#1E3F7A] py-8 px-6 sm:px-8 rounded-3xl shadow-2xl space-y-6">

          {error && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm flex items-start gap-3">
              <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-400 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-400 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {forgotMode ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-700/70 pb-3">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <KeyRound className="w-4 h-4 text-[#66B3FF]" />
                  <span>পাসওয়ার্ড রিসেট করুন</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setForgotMode(false);
                    setError(null);
                    setSuccessMsg(null);
                  }}
                  className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>লগইনে ফিরুন</span>
                </button>
              </div>

              {!resetOtpToken ? (
                <form onSubmit={handleSendResetOtp} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      আপনার নিবন্ধিত ইমেইল ঠিকানা দিন:
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="mer******@example.com"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      className="w-full bg-[#07142B]/90 border border-[#1E3F7A] rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0077FF]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={sendingResetOtp}
                    className="w-full bg-[#0077FF] hover:bg-[#0062D6] text-white font-bold py-3 px-4 rounded-xl transition-all disabled:opacity-50 text-sm shadow-lg shadow-[#0077FF]/25"
                  >
                    {sendingResetOtp ? 'কোড পাঠানো হচ্ছে...' : 'ইমেইলে রিসেট কোড পাঠান'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleResetPassword} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      ইমেইলে যাওয়া ৬-সংখ্যার কোড:
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      maxLength={6}
                      placeholder="123456"
                      value={resetOtpCode}
                      onChange={(e) => setResetOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      className="w-full bg-[#07142B]/90 border border-[#1E3F7A] rounded-xl px-4 py-2.5 text-sm font-mono tracking-widest text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0077FF]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      নতুন পাসওয়ার্ড (সর্বনিম্ন ৬ অক্ষর):
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      placeholder="••••••••"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full bg-[#07142B]/90 border border-[#1E3F7A] rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0077FF]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={resettingPassword}
                    className="w-full bg-[#0077FF] hover:bg-[#0062D6] text-white font-bold py-3 px-4 rounded-xl transition-all disabled:opacity-50 text-sm shadow-lg shadow-[#0077FF]/25"
                  >
                    {resettingPassword ? 'আপডেট হচ্ছে...' : 'নতুন পাসওয়ার্ড সেভ করুন'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setResetOtpToken('');
                      setResetOtpCode('');
                    }}
                    className="w-full text-xs text-slate-400 hover:text-slate-200 underline"
                  >
                    ইমেইল পরিবর্তন / পুনরায় কোড নিন
                  </button>
                </form>
              )}
            </div>
          ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Identifier: Email or Mobile */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center justify-between">
                <span>ইমেইল বা মোবাইল নম্বর</span>
                <span className="text-[10px] text-slate-400 font-normal">উভয়টি সমর্থিত</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  {isPhoneFormat ? (
                    <Phone className="w-4 h-4 text-[#66B3FF]" />
                  ) : (
                    <Mail className="w-4 h-4" />
                  )}
                </div>
                <input
                  type="text"
                  required
                  placeholder="017******** বা mer******@example.com"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  className="w-full bg-[#07142B]/90 border border-[#1E3F7A] rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0077FF] focus:border-transparent transition-all"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  পাসওয়ার্ড
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotMode(true);
                    setError(null);
                    setSuccessMsg(null);
                    if (identifier.includes('@')) setResetEmail(identifier.trim());
                  }}
                  className="text-xs font-semibold text-[#66B3FF] hover:text-[#E6F3FF]"
                >
                  পাসওয়ার্ড ভুলে গেছেন?
                </button>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  className="w-full bg-[#07142B]/90 border border-[#1E3F7A] rounded-xl pl-9 pr-10 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0077FF] focus:border-transparent transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-[#0077FF] to-[#0055CC] hover:from-[#1A85FF] hover:to-[#0062D6] text-white font-bold py-3 px-4 rounded-xl shadow-lg shadow-[#0077FF]/30 transition-all flex items-center justify-center gap-2 group disabled:opacity-50"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                    যাচাই করা হচ্ছে...
                  </span>
                ) : (
                  <>
                    <span>লগইন করুন</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </>
                )}
              </button>
            </div>
          </form>
          )}

          {/* Footer Switch */}
          <div className="text-center text-sm text-slate-300 pt-2 border-t border-[#1E3F7A]">
            <span>নতুন মার্চেন্ট? </span>
            <Link href="/signup" className="font-semibold text-[#66B3FF] hover:text-[#E6F3FF] underline">
              নিবন্ধন (Sign Up) করুন
            </Link>
          </div>

        </div>
      </div>

    </div>
  );
}
