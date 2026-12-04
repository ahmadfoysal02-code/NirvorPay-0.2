'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import BrandLogo from '@/components/BrandLogo';
import {
  ShieldCheck,
  Smartphone,
  Zap,
  CheckCircle2,
  ArrowRight,
  CreditCard,
  Lock,
  RefreshCw,
  Store,
  Code2,
  Sparkles,
  ExternalLink,
  Check,
  Menu,
  X
} from 'lucide-react';

export default function LandingPage() {
  const [testAmount, setTestAmount] = useState('150');
  const [isCreatingDemo, setIsCreatingDemo] = useState(false);
  const [pricingCycle, setPricingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleCreateDemoPayment = async () => {
    setIsCreatingDemo(true);
    try {
      const res = await fetch('/api/v1/checkout/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-app-id': 'brand_live_demo',
          'x-secret-key': 'sec_live_nirvor123456789'
        },
        body: JSON.stringify({
          order_id: 'ORD-' + Math.floor(1000 + Math.random() * 9000),
          amount: Number(testAmount) || 150,
          customer_name: 'কাস্টমার',
          customer_phone: '01700000000',
        })
      });
      const data = await res.json();
      if (data.checkout_url) {
        window.location.href = data.checkout_url;
      }
    } catch (e) {
      alert('পেমেন্ট লিংক তৈরি করতে সমস্যা হয়েছে');
    } finally {
      setIsCreatingDemo(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 selection:bg-emerald-500 selection:text-white">
      {/* Top Notification Banner */}
      <div className="bg-gradient-to-r from-emerald-700 via-teal-700 to-emerald-800 text-white text-xs md:text-sm py-2 px-4 text-center font-medium shadow-sm">
        <span className="inline-flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-yellow-300 animate-pulse" />
          <span>নির্ভর পে ২.০ উন্মুক্ত! আপনার পার্সোনাল বিকাশ ও নগদ সিমেই নিন ইনস্ট্যান্ট অটোমেটেড পেমেন্ট।</span>
          <Link href="/dashboard" className="underline font-bold hover:text-emerald-200 ml-1">
            এখনই শুরু করুন &rarr;
          </Link>
        </span>
      </div>

      {/* Navigation Bar */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between">
          <Link href="/" className="group flex-shrink-0">
            <BrandLogo variant="light" size="md" />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-6 lg:gap-8 text-sm font-semibold text-slate-600">
            <Link href="#features" className="hover:text-emerald-600 transition-colors">সুবিধাসমূহ</Link>
            <Link href="#pricing" className="hover:text-emerald-600 transition-colors">প্রাইসিং</Link>
            <Link href="#how-it-works" className="hover:text-emerald-600 transition-colors">কীভাবে কাজ করে</Link>
            <Link href="/download" className="text-emerald-600 font-bold hover:text-emerald-700 transition-colors flex items-center gap-1">
              <Smartphone className="w-4 h-4" />
              <span>মোবাইল অ্যাপ</span>
            </Link>
            <Link href="/dashboard/simulator" className="hover:text-emerald-600 transition-colors">এসএমএস সিমুলেটর</Link>
            <Link href="/docs" className="hover:text-emerald-600 transition-colors">ডেভেলপার API</Link>
          </nav>

          {/* Desktop Auth CTAs & Mobile Hamburger */}
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/login"
              className="hidden sm:inline-flex text-slate-700 hover:text-emerald-600 font-semibold text-sm px-3 py-2 transition-colors"
            >
              লগইন
            </Link>
            <Link
              href="/signup"
              className="hidden sm:inline-flex items-center gap-1.5 sm:gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all shadow-sm hover:shadow-md"
            >
              <span>ফ্রি শুরু করুন</span>
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </Link>

            {/* Mobile Menu Toggle Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6 text-slate-900" /> : <Menu className="w-6 h-6 text-slate-800" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white/95 backdrop-blur px-4 pt-3 pb-6 space-y-3 shadow-xl animate-fadeIn">
            <nav className="flex flex-col space-y-2 text-sm font-semibold text-slate-700">
              <Link
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 px-3 rounded-lg hover:bg-slate-50 transition-colors"
              >
                সুবিধাসমূহ
              </Link>
              <Link
                href="#pricing"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 px-3 rounded-lg hover:bg-slate-50 transition-colors"
              >
                প্রাইসিং প্যাকেজ
              </Link>
              <Link
                href="#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 px-3 rounded-lg hover:bg-slate-50 transition-colors"
              >
                কীভাবে কাজ করে
              </Link>
              <Link
                href="/download"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 px-3 rounded-lg text-emerald-600 font-bold bg-emerald-50/60 flex items-center gap-2"
              >
                <Smartphone className="w-4 h-4 text-emerald-600" />
                <span>মোবাইল অ্যাপ APK ডাউনলোড</span>
              </Link>
              <Link
                href="/dashboard/simulator"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 px-3 rounded-lg hover:bg-slate-50 transition-colors"
              >
                এসএমএস সিমুলেটর
              </Link>
              <Link
                href="/docs"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 px-3 rounded-lg hover:bg-slate-50 transition-colors"
              >
                ডেভেলপার API ও প্লাগইন
              </Link>
            </nav>

            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2.5 rounded-xl border border-slate-300 text-slate-800 font-bold text-sm hover:bg-slate-50"
              >
                লগইন করুন
              </Link>
              <Link
                href="/signup"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700 shadow-md shadow-emerald-600/20"
              >
                ৭ দিনের ফ্রি ট্রায়াল শুরু করুন
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 md:py-24 bg-gradient-to-b from-white via-emerald-50/30 to-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-12 items-center">

            {/* Left Column: Value Prop */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold tracking-wide border border-emerald-200">
                <span className="w-2 h-2 rounded-full bg-emerald-600 animate-ping"></span>
                ০% গেটওয়ে ফি • টাকা সরাসরি নিজের সিমে
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-slate-950 tracking-tight leading-[1.18] sm:leading-[1.15]">
                বিকাশ ও নগদে নিন <br />
                <span className="bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                  স্মার্ট অটোমেটেড পেমেন্ট
                </span>
              </h1>

              <p className="text-sm sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
                কোনো জটিল মার্চেন্ট একাউন্ট লাগবে না। আপনার ব্যবহৃত পার্সোনাল বা এজেন্ট বিকাশ, নগদ, রকেট সিমে টাকা আসলেই অ্যাপ স্বয়ংক্রিয়ভাবে ট্রানজেকশন আইডি (TrxID) ডিটেক্ট করে আপনার ওয়েবসাইট বা ই-কমার্স অর্ডারে ভেরিফাই করে দেবে।
              </p>

              {/* Supported Providers Badges */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 sm:gap-3 pt-2">
                <div className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-pink-50 border border-pink-200 text-pink-700 font-bold text-xs sm:text-sm shadow-sm">
                  <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-pink-600"></span> bKash (বিকাশ)
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-orange-50 border border-orange-200 text-orange-700 font-bold text-xs sm:text-sm shadow-sm">
                  <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-orange-600"></span> Nagad (নগদ)
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-purple-50 border border-purple-200 text-purple-700 font-bold text-xs sm:text-sm shadow-sm">
                  <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-purple-600"></span> Rocket (রকেট)
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 font-bold text-xs sm:text-sm shadow-sm">
                  <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-blue-700"></span> Upay (উপায়)
                </div>
              </div>

              {/* CTA Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-4">
                <Link
                  href="/dashboard"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-8 py-4 rounded-xl text-base shadow-lg shadow-emerald-600/25 transition-all hover:-translate-y-0.5"
                >
                  <span>মার্চেন্ট প্যানেলে যান</span>
                  <ArrowRight className="w-5 h-5" />
                </Link>
                <Link
                  href="/docs"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-semibold px-6 py-4 rounded-xl text-base transition-all"
                >
                  <Code2 className="w-5 h-5 text-slate-600" />
                  <span>ইন্টিগ্রেশন ডকস ও প্লাগইন</span>
                </Link>
              </div>

              {/* Trust Metrics */}
              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-200 text-slate-700 text-center lg:text-left">
                <div>
                  <div className="text-2xl font-bold text-slate-900 num-text">100%</div>
                  <div className="text-xs text-slate-500 font-medium">নিরাপদ ডাবল-স্পেন্ড প্রোটেকশন</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-slate-900 num-text">&lt; 3 Sec</div>
                  <div className="text-xs text-slate-500 font-medium">ইনস্ট্যান্ট এসএমএস ম্যাচিং</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-slate-900 num-text">0.0%</div>
                  <div className="text-xs text-slate-500 font-medium">নো কমিশন বা গেটওয়ে ফি</div>
                </div>
              </div>
            </div>

            {/* Right Column: Live Interactive Demo Card */}
            <div className="lg:col-span-5">
              <div className="bg-white rounded-3xl p-5 sm:p-8 shadow-xl shadow-slate-200/60 border border-slate-200 relative overflow-hidden">
                <div className="absolute top-0 right-0 bg-gradient-to-l from-emerald-600 to-teal-500 text-white text-[11px] font-bold px-4 py-1 rounded-bl-xl uppercase tracking-wider">
                  লাইভ টেস্ট
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 text-lg">এখনই চেকআউট অভিজ্ঞতা দেখুন</h3>
                      <p className="text-xs text-slate-500">কাস্টমার যেভাবে পেমেন্ট পেজে পেমেন্ট করবে</p>
                    </div>
                  </div>

                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-slate-600 font-medium">মার্চেন্ট স্টোর:</span>
                      <span className="font-bold text-slate-800">নুর ফ্যাশন (Noor Fashion)</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-slate-600 font-medium">অর্ডার আইডি:</span>
                      <span className="font-mono text-emerald-700 font-bold">ORD-2026</span>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        টাকার পরিমাণ (৳):
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 font-bold">৳</span>
                        <input
                          type="number"
                          value={testAmount}
                          onChange={(e) => setTestAmount(e.target.value)}
                          className="w-full bg-white border border-slate-300 rounded-xl pl-8 pr-4 py-2.5 font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={handleCreateDemoPayment}
                    disabled={isCreatingDemo}
                    className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold py-3.5 px-4 rounded-xl shadow-md transition-all flex items-center justify-center gap-2 group"
                  >
                    {isCreatingDemo ? (
                      <>
                        <RefreshCw className="w-5 h-5 animate-spin" />
                        <span>চেকআউট পেজ তৈরি হচ্ছে...</span>
                      </>
                    ) : (
                      <>
                        <span>চেকআউট পেজ ওপেন করুন</span>
                        <ExternalLink className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                      </>
                    )}
                  </button>

                  <div className="text-[12px] text-slate-500 text-center flex items-center justify-center gap-1.5 pt-1">
                    <Lock className="w-3.5 h-3.5 text-emerald-600" />
                    <span>টেস্টিং করার জন্য লাইভ এসএমএস সিমুলেটর দেওয়া আছে</span>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* 3 Step Process */}
      <section id="how-it-works" className="py-20 bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-600">সহজ এবং স্বয়ংক্রিয়</h2>
            <p className="text-3xl sm:text-4xl font-extrabold text-slate-900">
              নির্ভর পে যেভাবে মাত্র ৩টি পদক্ষেপে কাজ করে
            </p>
            <p className="text-slate-600">
              কোনো ম্যানুয়াল হিসাব বা কাস্টমারের পেছনে ছোটাছুটি নেই। সম্পূর্ণ প্রসেসটাই ব্যাকগ্রাউন্ডে স্বয়ংক্রিয়ভাবে সম্পন্ন হয়।
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Step 1 */}
            <div className="bg-slate-50 rounded-2xl p-8 border border-slate-200 relative group hover:border-emerald-400 transition-colors">
              <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white font-extrabold text-xl flex items-center justify-center mb-6 shadow-md shadow-emerald-500/20">
                ১
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">কাস্টমার অর্ডার ও পেমেন্ট করে</h3>
              <p className="text-slate-600 text-sm leading-relaxed">
                আপনার ই-কমার্স সাইটে কাস্টমার অর্ডার করার সময় নির্ভর পে চেকআউট পেজে যাবে। সেখান থেকে আপনার বিকাশ বা নগদ নম্বরে সেন্ড মানি করে প্রাপ্ত TrxID টি ইনপুট দেবে।
              </p>
            </div>

            {/* Step 2 */}
            <div className="bg-slate-50 rounded-2xl p-8 border border-slate-200 relative group hover:border-emerald-400 transition-colors">
              <div className="w-12 h-12 rounded-2xl bg-teal-600 text-white font-extrabold text-xl flex items-center justify-center mb-6 shadow-md shadow-teal-500/20">
                ২
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">মোবাইল অ্যাপ এসএমএস ডিটেক্ট করে</h3>
              <p className="text-slate-600 text-sm leading-relaxed">
                আপনার যে ফোনে বিকাশ/নগদ সিম ভরা আছে, সেখানে থাকা নির্ভর পে অ্যান্ডয়েড অ্যাপটি এসএমএস আসার সাথে সাথেই TrxID এবং টাকার পরিমাণ সার্ভারে নিরাপদভাবে সিঙ্ক করে দেবে।
              </p>
            </div>

            {/* Step 3 */}
            <div className="bg-slate-50 rounded-2xl p-8 border border-slate-200 relative group hover:border-emerald-400 transition-colors">
              <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white font-extrabold text-xl flex items-center justify-center mb-6 shadow-md shadow-slate-900/20">
                ৩
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">ইনস্ট্যান্ট ভেরিফাই ও অর্ডার কমপ্লিট</h3>
              <p className="text-slate-600 text-sm leading-relaxed">
                সার্ভার TrxID ও টাকার পরিমাণ ম্যাচ করামাত্রই পেমেন্ট সফল দেখাবে এবং স্বয়ংক্রিয় ওয়েবহুকের মাধ্যমে আপনার ই-কমার্স ওয়েবসাইটের অর্ডার স্ট্যাটাস পেইড করে দেবে।
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-20 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-600">কেন নির্ভর পে সেরা?</h2>
            <p className="text-3xl sm:text-4xl font-extrabold text-slate-900">
              ব্যবসায়ীদের কথা মাথায় রেখে তৈরি অত্যাধুনিক সব ফিচার
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div className="bg-white p-7 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-5">
                <Store className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-slate-900 mb-2">মাল্টি-ব্র্যান্ড ও একাধিক স্টোর</h4>
              <p className="text-slate-600 text-sm leading-relaxed">
                একই মার্চেন্ট ড্যাশবোর্ড থেকে আপনার যতগুলো খুশি ই-কমার্স ওয়েবসাইট বা ব্র্যান্ড আলাদা আলাদাভাবে পরিচালনা করুন।
              </p>
            </div>

            <div className="bg-white p-7 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center mb-5">
                <Smartphone className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-slate-900 mb-2">সহজ QR কোড ডিভাইস পেয়ারিং</h4>
              <p className="text-slate-600 text-sm leading-relaxed">
                কোনো জটিল কনফিগারেশন নেই। ড্যাশবোর্ড থেকে ১-ক্লিকে কোড তৈরি করে অ্যান্ড্রয়েড অ্যাপে দিলে সাথে সাথেই আপনার স্টোরের সাথে ফোন কানেক্ট হয়ে যাবে।
              </p>
            </div>

            <div className="bg-white p-7 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mb-5">
                <Lock className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-slate-900 mb-2">ডাবল-স্পেন্ড জালিয়াতি প্রতিরোধ</h4>
              <p className="text-slate-600 text-sm leading-relaxed">
                একই TrxID কেউ দ্বিতীয়বার ব্যবহার করতে পারবে না। ডাটাবেস লেভেলে কড়া ভ্যালিডেশনের মাধ্যমে ফেক অর্ডার হওয়া বন্ধ থাকবে।
              </p>
            </div>

            <div className="bg-white p-7 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-5">
                <Zap className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-slate-900 mb-2">লাইভ রিয়েলটাইম চেকআউট</h4>
              <p className="text-slate-600 text-sm leading-relaxed">
                পেজ রিফ্রেশ করার কোনো প্রয়োজন নেই। TrxID ম্যাচ হওয়ার সাথে সাথেই কাস্টমার লাইভ কনফেটি ও ধন্যবাদ পেজে স্বয়ংক্রিয়ভাবে রিডাইরেক্ট হবে।
              </p>
            </div>

            <div className="bg-white p-7 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-5">
                <CreditCard className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-slate-900 mb-2">ম্যানুয়াল ভেরিফিকেশন ফলব্যাক</h4>
              <p className="text-slate-600 text-sm leading-relaxed">
                কোনো কারণে টেলিকম নেটওয়ার্কের কারণে এসএমএস দেরিতে আসলেও মার্চেন্ট ড্যাশবোর্ড থেকে ১-ক্লিকে যেকোনো অর্ডার ম্যানুয়ালি কনফার্ম করতে পারবেন।
              </p>
            </div>

            <div className="bg-white p-7 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center mb-5">
                <Code2 className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-slate-900 mb-2">WooCommerce প্লাগইন ও REST API</h4>
              <p className="text-slate-600 text-sm leading-relaxed">
                ওয়ার্ডপ্রেস বা কাস্টম যেকোনো ফ্রেমওয়ার্ক (Laravel, Node, PHP) এ খুব সহজে ইন্টিগ্রেট করার জন্য রেডিমেড কোড ও প্লাগইন সাপোর্ট।
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-24 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold border border-emerald-200">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <span>৭ দিনের ফ্রি ট্রায়াল • কোনো ক্রেডিট কার্ড লাগবে না</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
              স্বচ্ছ ও সাশ্রয়ী সাবস্ক্রিপশন প্রাইসিং
            </h2>
            <p className="text-slate-600 text-base leading-relaxed">
              কোনো লেনদেন কমিশন নেই, টাকা সরাসরি আপনার বিকাশ বা নগদ সিমে। ব্যবসার সুবিধামতো বেছে নিন আপনার প্যাকেজ।
            </p>

            {/* Toggle */}
            <div className="pt-6">
              <div className="inline-flex items-center bg-slate-100 p-1.5 rounded-2xl border border-slate-200 shadow-inner">
                <button
                  type="button"
                  onClick={() => setPricingCycle('monthly')}
                  className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-all ${pricingCycle === 'monthly'
                      ? 'bg-white text-slate-900 shadow-md'
                      : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  মাসিক প্যাকেজ
                </button>
                <button
                  type="button"
                  onClick={() => setPricingCycle('yearly')}
                  className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 ${pricingCycle === 'yearly'
                      ? 'bg-emerald-600 text-white shadow-md'
                      : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  <span>বাৎসরিক প্যাকেজ</span>
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${pricingCycle === 'yearly' ? 'bg-emerald-800 text-white' : 'bg-emerald-100 text-emerald-800'
                    }`}>
                    ২০% ছাড়
                  </span>
                </button>
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Starter */}
            <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">স্টার্টআপ ও নতুনদের জন্য</span>
                <h3 className="text-2xl font-black text-slate-900 mt-1 mb-4">Starter</h3>
                <div className="flex items-baseline gap-1 mb-2">
                  <span className="text-4xl font-black text-slate-900">
                    ৳{pricingCycle === 'yearly' ? '৪,৯৯০' : '৪৯৯'}
                  </span>
                  <span className="text-slate-500 font-semibold text-sm">
                    {pricingCycle === 'yearly' ? '/বছর' : '/মাস'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mb-6">
                  {pricingCycle === 'yearly' ? 'প্রতি মাসে মাত্র ৳৪১৬ (২০% সাশ্রয়ী)' : 'প্রতি মাসে স্বয়ংক্রিয় রিনিউয়াল'}
                </p>

                <div className="space-y-3.5 pt-6 border-t border-slate-100 text-sm">
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-slate-700"><strong>১টি</strong> ওয়েবসাইট বা অনলাইন স্টোর</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-slate-700"><strong>১টি</strong> অ্যান্ড্রয়েড এসএমএস সিঙ্ক ফোন</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-slate-700">বিকাশ ও নগদ অটোমেটেড ভেরিফিকেশন</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-slate-700">আনলিমিটেড ট্রানজেকশন প্রসেসিং</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-slate-700">০% কোনো গেটওয়ে কমিশন নেই</span>
                  </div>
                </div>
              </div>

              <div className="pt-8">
                <Link
                  href="/signup"
                  className="w-full py-4 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-2xl text-center block transition-all"
                >
                  ৭ দিনের ফ্রি ট্রায়াল শুরু করুন
                </Link>
              </div>
            </div>

            {/* Pro */}
            <div className="bg-white rounded-3xl p-8 border-2 border-emerald-600 shadow-xl shadow-emerald-500/10 relative flex flex-col justify-between">
              <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-black px-4 py-1 rounded-full shadow-md">
                সবচেয়ে জনপ্রিয় প্যাকেজ
              </div>

              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">গ্রোয়িং ব্যবসার জন্য</span>
                <h3 className="text-2xl font-black text-slate-900 mt-1 mb-4">Pro</h3>
                <div className="flex items-baseline gap-1 mb-2">
                  <span className="text-4xl font-black text-slate-900">
                    ৳{pricingCycle === 'yearly' ? '৯,৯৯০' : '৯৯৯'}
                  </span>
                  <span className="text-slate-500 font-semibold text-sm">
                    {pricingCycle === 'yearly' ? '/বছর' : '/মাস'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mb-6">
                  {pricingCycle === 'yearly' ? 'প্রতি মাসে মাত্র ৳৮৩২ (২০% সাশ্রয়ী)' : 'প্রতি মাসে স্বয়ংক্রিয় রিনিউয়াল'}
                </p>

                <div className="space-y-3.5 pt-6 border-t border-slate-100 text-sm">
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-slate-700"><strong>৩টি</strong> ওয়েবসাইট বা অনলাইন স্টোর</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-slate-700"><strong>৩টি</strong> অ্যান্ড্রয়েড ফোন (মাল্টি-সিম)</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-slate-700">বিকাশ, নগদ, রকেট ও উপায় অল-ইন-ওয়ান</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-slate-700">ইনস্ট্যান্ট রিয়েল-টাইম ওয়েব হুক ও রিট্রাই</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-slate-700">WooCommerce প্লাগইন ও REST API</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-slate-700">২৪/৭ প্রায়োরিটি হোয়াটসঅ্যাপ সহায়তা</span>
                  </div>
                </div>
              </div>

              <div className="pt-8">
                <Link
                  href="/signup"
                  className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl text-center block transition-all shadow-lg shadow-emerald-600/30"
                >
                  ৭ দিনের ফ্রি ট্রায়াল শুরু করুন
                </Link>
              </div>
            </div>

            {/* Enterprise */}
            <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">বড় প্রতিষ্ঠান ও হাই ভলিউম</span>
                <h3 className="text-2xl font-black text-slate-900 mt-1 mb-4">Enterprise</h3>
                <div className="flex items-baseline gap-1 mb-2">
                  <span className="text-4xl font-black text-slate-900">
                    ৳{pricingCycle === 'yearly' ? '১৯,৯৯০' : '১,৯৯৯'}
                  </span>
                  <span className="text-slate-500 font-semibold text-sm">
                    {pricingCycle === 'yearly' ? '/বছর' : '/মাস'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mb-6">
                  {pricingCycle === 'yearly' ? 'প্রতি মাসে মাত্র ৳১,৬৬৫ (২০% সাশ্রয়ী)' : 'প্রতি মাসে স্বয়ংক্রিয় রিনিউয়াল'}
                </p>

                <div className="space-y-3.5 pt-6 border-t border-slate-100 text-sm">
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-slate-700"><strong>আনলিমিটেড</strong> ওয়েবসাইট বা ব্র্যান্ড</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-slate-700"><strong>আনলিমিটেড</strong> অ্যান্ড্রয়েড ফোন পেয়ারিং</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-slate-700">সকল পেমেন্ট গেটওয়ে আনলিমিটেড ভলিউম</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-slate-700">ডেডিকেটেড একাউন্ট ম্যানেজার</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-slate-700">৯৯.৯% আপটাইম SLA গ্যারান্টি</span>
                  </div>
                </div>
              </div>

              <div className="pt-8">
                <Link
                  href="/signup"
                  className="w-full py-4 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-2xl text-center block transition-all"
                >
                  ৭ দিনের ফ্রি ট্রায়াল শুরু করুন
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-12 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-8 border-b border-slate-800">
            <Link href="/" className="group">
              <BrandLogo variant="dark" size="md" />
            </Link>

            <div className="flex flex-wrap items-center justify-center gap-6 text-sm font-medium">
              <Link href="/download" className="text-emerald-400 hover:text-emerald-300 font-bold transition-colors">মোবাইল অ্যাপ APK</Link>
              <Link href="#pricing" className="hover:text-emerald-400 transition-colors">প্রাইসিং প্যাকেজ</Link>
              <Link href="/dashboard" className="hover:text-emerald-400 transition-colors">মার্চেন্ট ড্যাশবোর্ড</Link>
              <Link href="/dashboard/simulator" className="hover:text-emerald-400 transition-colors">এসএমএস সিমুলেটর</Link>
              <Link href="/docs" className="hover:text-emerald-400 transition-colors">ইন্টিগ্রেশন ডকস</Link>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <div className="flex flex-wrap items-center gap-6 font-medium">
              <Link href="/privacy" className="hover:text-slate-300 transition-colors">Privacy Policy</Link>
              <Link href="/terms" className="hover:text-slate-300 transition-colors">Terms of Service</Link>
              <Link href="/refund" className="hover:text-slate-300 transition-colors">Refund Policy</Link>
            </div>
            <p>
              &copy; {new Date().getFullYear()} Nirvor Pay (nirvorpaybd.com). All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
