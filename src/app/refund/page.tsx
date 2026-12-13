'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, RefreshCw, CheckCircle2, HelpCircle } from 'lucide-react';

export default function RefundPolicyPage() {
  return (
    <div className="min-h-screen bg-[#F4F9FF] text-[#0B1E3F]">
      
      {/* Header */}
      <header className="bg-white/95 border-b border-[#B8DCFF]/60 py-4 px-4 sm:px-8 sticky top-0 z-40 backdrop-blur">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2 text-[#0B1E3F] hover:text-[#0077FF] font-bold text-xs sm:text-sm whitespace-nowrap transition-colors">
            <ArrowLeft className="w-4 h-4 flex-shrink-0" />
            <span>মূল ওয়েবসাইটে ফিরুন</span>
          </Link>
          <span className="font-bold text-xs sm:text-sm text-[#0B1E3F] truncate">নির্ভর পে • রিফান্ড নীতিমালা</span>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-4xl mx-auto py-12 px-4 sm:px-6">
        <div className="bg-white rounded-3xl p-6 sm:p-12 border border-slate-200 shadow-sm space-y-8">
          
          <div className="border-b border-slate-100 pb-6 space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E6F3FF] text-[#0B1E3F] text-xs font-semibold border border-[#B8DCFF]">
              <RefreshCw className="w-3.5 h-3.5 text-[#0077FF]" />
              <span>Refund & Cancellation Policy</span>
            </div>
            <h1 className="text-3xl font-extrabold text-slate-950 tracking-tight">
              রিফান্ড ও লেনদেন বাতিল নীতিমালা (Refund Policy)
            </h1>
            <p className="text-slate-500 text-sm">
              পেমেন্ট বাতিল, রিফান্ড প্রদান ও বিরোধ নিষ্পত্তির কার্যপদ্ধতি।
            </p>
          </div>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#0077FF]"></span>
              <span>১. রিফান্ড প্রক্রিয়া কীভাবে কাজ করে?</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              যেহেতু নির্ভর পে কোনো কাস্টমারের টাকা নিজস্ব কোনো অ্যাকাউন্টে আটকে রাখে না এবং টাকা সরাসরি মার্চেন্টের বিকাশ, নগদ বা রকেট নম্বরে জমা হয়, তাই <strong>যেকোনো রিফান্ড মার্চেন্ট তার নিজস্ব বিকাশ/নগদ অ্যাপ বা ব্যাংক অ্যাকাউন্ট থেকে সরাসরি কাস্টমারকে ফেরত প্রদান করবেন</strong>।
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#0077FF]"></span>
              <span>২. ভুল টাকা প্রদান ও অমিল (Amount Mismatch)</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              কাস্টমার যদি চেকআউটে প্রদর্শিত টাকার চেয়ে কম টাকা পাঠায়, তবে সিস্টেম স্বয়ংক্রিয়ভাবে ট্রানজেকশন আইডি রিজেক্ট করবে। এই ক্ষেত্রে কাস্টমারকে মার্চেন্টের সাথে সরাসরি যোগাযোগ করে বাকি টাকা পরিশোধ করতে হবে অথবা মার্চেন্ট কাস্টমারকে পাঠানো টাকা রিফান্ড করবেন।
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#0077FF]"></span>
              <span>৩. ডাবল পেমেন্ট ও অসাবধানতাবশত লেনদেন</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              যদি কোনো কাস্টমার একই অর্ডারের জন্য ভুলবশত দুইবার টাকা পাঠিয়ে থাকেন, তবে দ্বিতীয় পেমেন্টের TrxID এবং স্ক্রিনশট সংশ্লিষ্ট মার্চেন্টের কাস্টমার সাপোর্টে জমা দিয়ে দ্রুততম সময়ে ফেরত নেওয়ার অনুরোধ জানাতে পারবেন।
            </p>
          </section>

        </div>
      </main>

    </div>
  );
}
