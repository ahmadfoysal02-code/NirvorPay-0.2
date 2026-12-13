'use client';

import React from 'react';
import Link from 'next/link';
import BrandLogo from '@/components/BrandLogo';
import { 
  Smartphone, 
  Download, 
  ShieldCheck, 
  CheckCircle2, 
  AlertTriangle, 
  Lock, 
  ArrowRight, 
  ExternalLink,
  ChevronRight,
  BatteryCharging,
  Settings,
  HelpCircle,
  Sparkles
} from 'lucide-react';

export default function DownloadAppPage() {
  return (
    <div className="min-h-screen bg-[#F4F9FF] text-[#0B1E3F] selection:bg-[#0077FF] selection:text-white">
      
      {/* Navigation */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-[#B8DCFF]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[4.5rem] flex items-center justify-between gap-2">
          <Link href="/" className="group flex-shrink-0">
            <BrandLogo variant="light" size="md" />
          </Link>

          <div className="flex items-center gap-2 sm:gap-4 flex-shrink-0">
            <Link 
              href="/"
              className="text-xs sm:text-sm font-semibold text-slate-600 hover:text-[#0077FF] transition-colors px-2.5 py-1.5 rounded-lg whitespace-nowrap"
            >
              হোম
            </Link>
            <Link 
              href="/dashboard"
              className="text-xs sm:text-sm font-bold text-white bg-[#0077FF] hover:bg-[#0062D6] transition-all px-3.5 py-2 rounded-xl shadow-sm whitespace-nowrap"
            >
              ড্যাশবোর্ড
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-16 sm:py-24 bg-gradient-to-b from-white via-[#E6F3FF]/60 to-[#F4F9FF] border-b border-[#B8DCFF]/60">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center space-y-6">
          
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E6F3FF] text-[#0B1E3F] text-xs font-semibold border border-[#B8DCFF]">
            <Sparkles className="w-4 h-4 text-[#0077FF]" />
            <span>অফিসিয়াল মার্চেন্ট অ্যাপ রিলিজ • v2.3.0 (Play Protect Safe)</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#0B1E3F] tracking-tight leading-[1.2]">
            নির্ভর পে <span className="bg-gradient-to-r from-[#0B1E3F] via-[#0077FF] to-[#3399FF] bg-clip-text text-transparent">অ্যান্ড্রয়েড অটো-সিঙ্ক</span> অ্যাপ
          </h1>

          <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            আপনার বিকাশ ও নগদ সিমে আসা পেমেন্ট এসএমএস স্বয়ংক্রিয়ভাবে ডিটেক্ট করে আপনার সকল ওয়েবসাইটের অর্ডারে সাথে সাথে ভেরিফাই করার লাইটওয়েট অ্যাপ।
          </p>

          {/* Download CTA Box */}
          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
            <a
              href="/app-release.apk"
              download="nirvorpay-sync-v2.3.0.apk"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-3 bg-[#0077FF] hover:bg-[#0062D6] text-white font-extrabold text-base px-8 py-4 rounded-2xl shadow-xl shadow-[#0077FF]/30 transition-all hover:-translate-y-0.5 group"
            >
              <Download className="w-5 h-5 group-hover:translate-y-0.5 transition-transform" />
              <span>APK ডাউনলোড করুন (v2.3.0)</span>
            </a>

            <Link
              href="/dashboard/devices"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white hover:bg-[#E6F3FF] text-[#0B1E3F] border border-[#B8DCFF] font-bold px-6 py-4 rounded-2xl text-base transition-all"
            >
              <Smartphone className="w-5 h-5 text-[#0077FF]" />
              <span>ড্যাশবোর্ডে পেয়ারিং কোড নিন</span>
            </Link>
          </div>

          {/* App Specs */}
          <div className="flex flex-wrap items-center justify-center gap-6 pt-4 text-xs font-medium text-slate-500">
            <span>📦 ফাইল সাইজ: <strong>৪.৮ MB</strong></span>
            <span>📱 সাপোর্ট: <strong>Android 8.0 বা তদূর্ধ্ব</strong></span>
            <span>🛡️ সুরক্ষা: <strong>SMS পারমিশন মুক্ত • রিলিজ সাইনড</strong></span>
            <span>⚡ ব্যাটারি ড্রেন: <strong>১% এরও কম (Optimized)</strong></span>
          </div>

        </div>
      </section>

      {/* 4-Step Installation Guide */}
      <section className="py-20 max-w-5xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#0077FF]">সহজ ইনস্টলেশন গাইড</h2>
          <p className="text-2xl sm:text-3xl font-extrabold text-[#0B1E3F]">
            কীভাবে ফোনে অ্যাপটি চালু করবেন? (৪টি ধাপ)
          </p>
          <p className="text-xs sm:text-sm text-slate-500">
            প্লে স্টোরের বাইরে থেকে অ্যাপ ইনস্টল করতে সাধারণত নিচের সহজ নিয়মগুলো মেনে চলতে হয়
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Step 1 */}
          <div className="bg-white p-7 rounded-3xl border border-[#B8DCFF]/80 shadow-sm space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-[#E6F3FF] text-[#0077FF] font-bold flex items-center justify-center text-base">
              ১
            </div>
            <h3 className="font-bold text-lg text-[#0B1E3F]">APK ফাইল ডাউনলোড ও ইনস্টল</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              উপরের বাটনে চাপ দিয়ে APK ফাইলটি ফোনে ডাউনলোড করুন। ওপেন করার সময় যদি <em>"File might be harmful"</em> বা <em>"Install unknown apps"</em> ওয়ার্নিং দেখায়, তবে <strong>"Download anyway"</strong> এবং <strong>"Install"</strong> বাটনে চাপ দিন।
            </p>
          </div>

          {/* Step 2 */}
          <div className="bg-white p-7 rounded-3xl border border-[#B8DCFF]/80 shadow-sm space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-[#E6F3FF] text-[#0B1E3F] font-bold flex items-center justify-center text-base">
              ২
            </div>
            <h3 className="font-bold text-lg text-[#0B1E3F]">নোটিফিকেশন অ্যাক্সেস চালু করুন</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              অ্যাপটি চালু করে <strong>"নোটিফিকেশন অ্যাক্সেস চালু করুন"</strong> বাটনে চাপ দিন এবং সেটিংস থেকে <strong>নির্ভর পে সিঙ্ক</strong>-এর অনুমতি অন করুন। আধুনিক নোটিফিকেশন সিঙ্ক প্রযুক্তি ব্যবহার করায় কোনো ঝুঁকিপূর্ণ SMS রিড পারমিশনের প্রয়োজন হয় না।
            </p>
          </div>

          {/* Step 3 */}
          <div className="bg-white p-7 rounded-3xl border border-[#B8DCFF]/80 shadow-sm space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-[#0077FF] text-white font-bold flex items-center justify-center text-base">
              ৩
            </div>
            <h3 className="font-bold text-lg text-[#0B1E3F]">ব্যাকগ্রাউন্ড ব্যাটারি অপ্টিমাইজেশন বন্ধ</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Xiaomi, Vivo বা Samsung ফোনে স্লিপ মোডে অ্যাপ চালু রাখতে ফোনের <strong>Settings &rarr; Apps &rarr; Nirvor Pay &rarr; Battery Saver &rarr; "No Restrictions"</strong> নির্বাচন করুন এবং <strong>"Autostart"</strong> চালু করে দিন।
            </p>
          </div>

          {/* Step 4 */}
          <div className="bg-white p-7 rounded-3xl border border-[#B8DCFF]/80 shadow-sm space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-[#0B1E3F] text-white font-bold flex items-center justify-center text-base">
              ৪
            </div>
            <h3 className="font-bold text-lg text-[#0B1E3F]">৬-সংখ্যার কোড দিয়ে কানেক্ট</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              আপনার মার্চেন্ট ড্যাশবোর্ডের <Link href="/dashboard/devices" className="text-[#0077FF] font-bold underline">কানেক্টেড ফোন</Link> পেজে যান। সেখান থেকে প্রাপ্ত ৬-সংখ্যার পেয়ারিং কোডটি অ্যাপের বক্সে লিখে "কানেক্ট করুন" চাপলেই কাজ শেষ!
            </p>
          </div>

        </div>
      </section>

      {/* Safety & Trust Section */}
      <section className="py-16 bg-white border-y border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="bg-slate-900 text-white rounded-3xl p-8 sm:p-12 border border-slate-800 shadow-xl flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="space-y-4 max-w-xl">
              <div className="inline-flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4" />
                <span>নিরাপত্তা প্রতিশ্রুতি (Security Guaranteed)</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
                আপনার ব্যক্তিগত মেসেজ ও গোপনীয়তা সম্পূর্ণ নিরাপদ
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                নির্ভর পে অ্যালগরিদম শুধুমাত্র টেলিকম প্রেরক যেমন <strong>bKash, Nagad, Rocket, Upay</strong> থেকে আসা লেনদেনের এসএমএসগুলোকে প্রসেস করে। আপনার ফোনের কনট্যাক্ট লিস্ট, ছবি, ফাইল বা অন্য কোনো ব্যক্তিগত মেসেজ অ্যাপ কখনোই পড়তে পারে না।
              </p>
            </div>

            <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 space-y-3 shrink-0 text-xs">
              <div className="flex items-center gap-2 text-emerald-400 font-semibold">
                <CheckCircle2 className="w-4 h-4" />
                <span>২৫৬-বিট SSL এন্ড-টু-এন্ড এনক্রিপশন</span>
              </div>
              <div className="flex items-center gap-2 text-emerald-400 font-semibold">
                <CheckCircle2 className="w-4 h-4" />
                <span>কোনো ব্যাকডোর বা ডাটা লিক নেই</span>
              </div>
              <div className="flex items-center gap-2 text-emerald-400 font-semibold">
                <CheckCircle2 className="w-4 h-4" />
                <span>১টি ফোনেই সকল ব্র্যান্ড সুরক্ষিত</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16 max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        <h3 className="text-xl font-bold text-slate-900 text-center mb-8">সাধারণ জিজ্ঞাসাসমূহ (FAQ)</h3>

        <div className="space-y-4">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-2">
            <h4 className="font-bold text-sm text-slate-900">অ্যাপটি কি গুগল প্লে-স্টোরে পাওয়া যাবে?</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              গুগল প্লে-স্টোরের বর্তমান পলিসি অনুযায়ী ব্যাকগ্রাউন্ড এসএমএস রিডিং পারমিশন থার্ড-পার্টি ফিনটেককে সহজে অ্যাপ্রুভ করে না। তাই বিশ্বের অন্যান্য বড় অল্টারনেটিভ গেটওয়ের মতো নির্ভর পে অ্যাপটি মার্চেন্টদের সরাসরি অফিশিয়াল ওয়েবসাইট (`nirvorpay.xyz`) থেকেই নিরাপদ APK আকারে সরবরাহ করা হয়।
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-2">
            <h4 className="font-bold text-sm text-slate-900">আমার যদি ২টি আলাদা ওয়েবসাইট থাকে তবে কি ২টি অ্যাপ লাগবে?</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              না! আপনার ১০টি ওয়েবসাইট থাকলেও আপনার বিকাশ/নগদ সিম যে ফোনে আছে, সেখানে <strong>১টি মাত্র অ্যাপই</strong> যথেষ্ট। এসএমএস আসার সাথে সাথেই সিস্টেম স্বয়ংক্রিয়ভাবে সংশ্লিষ্ট ওয়েবসাইটের সাথে ট্রানজেকশন আইডি ম্যাচ করে অর্ডার কনফার্ম করে দেবে।
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-10 border-t border-slate-800 text-xs text-center space-y-3">
        <div className="flex items-center justify-center gap-6 font-medium">
          <Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link>
          <Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link>
          <Link href="/refund" className="hover:text-white transition-colors">Refund Policy</Link>
          <Link href="/dashboard" className="hover:text-white transition-colors">মার্চেন্ট ড্যাশবোর্ড</Link>
        </div>
        <p className="text-slate-500">&copy; {new Date().getFullYear()} Nirvor Pay (nirvorpay.xyz). All rights reserved.</p>
      </footer>

    </div>
  );
}
