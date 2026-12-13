'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, AlertOctagon, Scale } from 'lucide-react';

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#F4F9FF] text-[#0B1E3F]">
      
      {/* Header */}
      <header className="bg-white/95 border-b border-[#B8DCFF]/60 py-4 px-4 sm:px-8 sticky top-0 z-40 backdrop-blur">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2 text-[#0B1E3F] hover:text-[#0077FF] font-bold text-xs sm:text-sm whitespace-nowrap transition-colors">
            <ArrowLeft className="w-4 h-4 flex-shrink-0" />
            <span>মূল ওয়েবসাইটে ফিরুন</span>
          </Link>
          <span className="font-bold text-xs sm:text-sm text-[#0B1E3F] truncate">নির্ভর পে • ব্যবহারের শর্তাবলী</span>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-4xl mx-auto py-12 px-4 sm:px-6">
        <div className="bg-white rounded-3xl p-6 sm:p-12 border border-slate-200 shadow-sm space-y-8">
          
          <div className="border-b border-slate-100 pb-6 space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E6F3FF] text-[#0B1E3F] text-xs font-semibold border border-[#B8DCFF]">
              <Scale className="w-3.5 h-3.5 text-[#0077FF]" />
              <span>Terms of Service • nirvorpay.xyz</span>
            </div>
            <h1 className="text-3xl font-extrabold text-slate-950 tracking-tight">
              ব্যবহারের সাধারণ শর্তাবলী (Terms of Service)
            </h1>
            <p className="text-slate-500 text-sm">
              নির্ভর পে প্ল্যাটফর্ম ও অ্যাপ্লিকেশন ব্যবহারের ক্ষেত্রে প্রযোজ্য নিয়ম ও দায়বদ্ধতাসমূহ।
            </p>
          </div>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#0077FF]"></span>
              <span>১. সেবার প্রকৃতি (Nature of Service)</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              নির্ভর পে একটি টেকনোলজি ও সফটওয়্যার অটোমেশন প্ল্যাটফর্ম। আমরা কোনো আর্থিক প্রতিষ্ঠান বা ব্যাংক নই। কাস্টমার এবং মার্চেন্টের লেনদেন সরাসরি তাদের নিজস্ব মোবাইল ফিনান্সিয়াল সার্ভিস (বিকাশ, নগদ, রকেট) সিমে সম্পন্ন হয়। নির্ভর পে প্রযুক্তিগতভাবে এসএমএস রিড করে অর্ডারের TrxID স্বয়ংক্রিয়ভাবে ভেরিফাই করে দেয়।
            </p>
          </section>

          <section className="space-y-3 bg-rose-50/70 p-6 rounded-2xl border border-rose-200">
            <h2 className="text-lg font-bold text-rose-950 flex items-center gap-2">
              <AlertOctagon className="w-5 h-5 text-rose-600" />
              <span>২. নিষিদ্ধ ও বেআইনি কর্মকাণ্ডের উপর জিরো টলারেন্স</span>
            </h2>
            <div className="text-xs sm:text-sm text-rose-950 leading-relaxed space-y-2">
              <p>নিম্নোক্ত কোনো ব্যবসায়িক কর্মকাণ্ডে নির্ভর পে ব্যবহার করা সম্পূর্ণ নিষিদ্ধ:</p>
              <ul className="list-disc pl-5 space-y-1 font-medium">
                <li>যেকোনো ধরণের অনলাইন জুয়া, বেটিং সাইট বা ক্যাসিনো।</li>
                <li>এমএলএম (MLM), পঞ্জি স্কিম বা দ্রুত দ্বিগুণ করার আর্থিক প্রতারণা।</li>
                <li>অবৈধ মাদক, অস্ত্র বা বাংলাদেশ সরকার কর্তৃক নিষিদ্ধ পণ্য বিক্রয়।</li>
                <li>জালিয়াতিপূর্ণ ফেইক ই-কমার্স ব্যবসা।</li>
              </ul>
              <p className="text-xs text-rose-900 font-bold pt-1">
                * কোনো মার্চেন্ট এই ধরণের কাজে যুক্ত থাকলে তাৎক্ষণিক তার অ্যাকাউন্ট ও API বাতিল করা হবে।
              </p>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#0077FF]"></span>
              <span>৩. মার্চেন্টের দায়িত্ব</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              কাস্টমারকে সঠিক পণ্য বা সেবা পৌঁছে দেওয়া মার্চেন্টের একান্ত দায়িত্ব। পণ্য সংক্রান্ত যেকোনো বিরোধ বা অভিযোগের সম্পূর্ণ নিষ্পত্তি মার্চেন্টকে করতে হবে।
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#0077FF]"></span>
              <span>৪. সার্ভিসের সীমাবদ্ধতা ও দায়মুক্তি</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              টেলিকম নেটওয়ার্কের ত্রুটি (যেমন গ্রামীণফোন, রবি বা বাংলালিংকের এসএমএস দেরিতে পৌঁছানো) বা মার্চেন্টের ফোনের ইন্টারনেট সংযোগ বিচ্ছিন্নতার কারণে পেমেন্ট ভেরিফিকেশনে বিলম্ব হলে নির্ভর পে কোনো আর্থিক ক্ষতির জন্য দায়ী থাকবে না। তবে মার্চেন্টকে সুরক্ষার জন্য ড্যাশবোর্ডে <strong>ম্যানুয়াল অনুমোদন</strong> ফিচার দেওয়া আছে।
            </p>
          </section>

        </div>
      </main>

    </div>
  );
}
