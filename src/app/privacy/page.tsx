'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Lock, CheckCircle2, ArrowLeft, Mail } from 'lucide-react';

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#F4F9FF] text-[#0B1E3F]">
      
      {/* Header */}
      <header className="bg-white/95 border-b border-[#B8DCFF]/60 py-4 px-4 sm:px-8 sticky top-0 z-40 backdrop-blur">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2 text-[#0B1E3F] hover:text-[#0077FF] font-bold text-xs sm:text-sm whitespace-nowrap transition-colors">
            <ArrowLeft className="w-4 h-4 flex-shrink-0" />
            <span>মূল ওয়েবসাইটে ফিরুন</span>
          </Link>
          <span className="font-bold text-xs sm:text-sm text-[#0B1E3F] truncate">নির্ভর পে • গোপনীয়তা নীতি</span>
        </div>
      </header>

      {/* Content Container */}
      <main className="max-w-4xl mx-auto py-12 px-4 sm:px-6">
        <div className="bg-white rounded-3xl p-6 sm:p-12 border border-slate-200 shadow-sm space-y-8">
          
          <div className="border-b border-slate-100 pb-6 space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E6F3FF] text-[#0B1E3F] text-xs font-semibold border border-[#B8DCFF]">
              <Lock className="w-3.5 h-3.5 text-[#0077FF]" />
              <span>সর্বশেষ আপডেট: ২০ নভেম্বর ২০২৬</span>
            </div>
            <h1 className="text-3xl font-extrabold text-slate-950 tracking-tight">
              গোপনীয়তা নীতিমালা (Privacy Policy)
            </h1>
            <p className="text-slate-500 text-sm">
              নির্ভর পে (nirvorpay.xyz) ব্যবহারকারী মার্চেন্ট ও গ্রাহকদের তথ্যের সর্বোচ্চ সুরক্ষা নিশ্চিত করে।
            </p>
          </div>

          {/* Section 1 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#0077FF]"></span>
              <span>১. আমরা কী কী তথ্য সংগ্রহ করি?</span>
            </h2>
            <div className="text-xs sm:text-sm text-slate-600 leading-relaxed space-y-2">
              <p>নির্ভর পে সেবার মান ও নির্ভুল লেনদেন নিশ্চিত করতে আমরা নিম্নোক্ত তথ্যসমূহ সংগ্রহ করতে পারি:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>মার্চেন্ট তথ্য:</strong> নাম, ইমেইল ঠিকানা, মোবাইল নম্বর এবং ই-কমার্স ব্র্যান্ডের নাম।</li>
                <li><strong>লেনদেন সংক্রান্ত তথ্য:</strong> অর্ডার আইডি, টাকার পরিমাণ, ট্রানজেকশন আইডি (TrxID) এবং পেমেন্টের সময়কাল।</li>
                <li><strong>ডিভাইস ও সিস্টেম স্ট্যাটাস:</strong> অ্যাপের সংস্করণ, ব্যাটারি লেভেল এবং নেটওয়ার্ক স্ট্যাটাস (শুধুমাত্র সার্ভিস সচল রাখতে)।</li>
              </ul>
            </div>
          </section>

          {/* Section 2: Notification Access (Play Protect Safe) */}
          <section className="space-y-3 bg-[#E6F3FF]/70 p-6 rounded-2xl border border-[#B8DCFF]">
            <h2 className="text-lg font-bold text-[#0B1E3F] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#0077FF]" />
              <span>২. অ্যান্ড্রয়েড নোটিফিকেশন অ্যাক্সেসের ব্যবহার (SMS পারমিশন মুক্ত)</span>
            </h2>
            <div className="text-xs sm:text-sm text-[#0B1E3F] leading-relaxed space-y-2">
              <p>
                নির্ভর পে অ্যান্ড্রয়েড অ্যাপে কোনো <strong>READ_SMS</strong> বা <strong>RECEIVE_SMS</strong> পারমিশন চাওয়া হয় না; এটি শুধুমাত্র নিরাপদ <strong>Notification Listener</strong> অ্যাক্সেস ব্যবহার করে। আমরা কঠোরভাবে অঙ্গীকার করছি:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 font-medium">
                <li>অ্যাপটি শুধুমাত্র অফিসিয়াল এমএফএস ও এসএমএস নোটিফিকেশন যেমন <strong>bKash (16247), Nagad (16167), Rocket (16216), এবং Upay (16268)</strong> থেকে আসা পেমেন্ট কনফার্মেশন নোটিফিকেশন প্রসেস করে।</li>
                <li>আপনার ফোনের কোনো <strong>ব্যক্তিগত মেসেজ, চ্যাট, কনট্যাক্ট লিস্ট বা ওটিপি (OTP)</strong> অ্যাপ কখনোই পড়ে না বা সার্ভারে পাঠায় না।</li>
                <li>সংগৃহীত পেমেন্ট নোটিফিকেশন কেবল সংশ্লিষ্ট মার্চেন্টের অর্ডারের সাথে TrxID ম্যাচ করার পর সুরক্ষিতভাবে সংরক্ষণ করা হয়।</li>
              </ul>
            </div>
          </section>

          {/* Section 3 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#0077FF]"></span>
              <span>৩. তথ্যের নিরাপত্তা ও এনক্রিপশন</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              আপনার সমস্ত ডেটা <strong>২৫৬-বিট SSL এনক্রিপশন</strong> দ্বারা সুরক্ষিত থাকে। আমরা কোনো গ্রাহকের বিকাশ/নগদ পিন (PIN) বা ব্যক্তিগত পাসওয়ার্ড কখনই সংরক্ষণ করি না। লেনদেন সম্পন্ন হওয়ার জন্য প্রয়োজনীয় আর্থিক ট্রানজেকশন আইডি ছাড়া অতিরিক্ত কোনো আর্থিক তথ্য আমাদের সার্ভারে রাখা হয় না।
            </p>
          </section>

          {/* Section 4 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#0077FF]"></span>
              <span>৪. ৩য় পক্ষের সাথে তথ্য ভাগাভাগি</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              নির্ভর পে কোনো অবস্থাতেই মার্চেন্ট বা কাস্টমারের ডেটা কোনো ৩য় পক্ষের মার্কেটিং এজেন্সি বা বিজ্ঞাপনী সংস্থার কাছে বিক্রি বা ভাড়া দেয় না। আইনগতভাবে আদালতের নির্দেশ ছাড়া কোনো তথ্য শেয়ার করা হয় না।
            </p>
          </section>

          {/* Contact Box */}
          <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h4 className="font-bold text-slate-900 text-sm">গোপনীয়তা নিয়ে কোনো প্রশ্ন আছে?</h4>
              <p className="text-xs text-slate-500">আমাদের প্রাইভেসি ও সিকিউরিটি টিমের সাথে সরাসরি যোগাযোগ করুন।</p>
            </div>
            <a
              href="mailto:support@nirvorpay.xyz"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-[#0B1E3F] hover:bg-[#0077FF] px-4 py-2.5 rounded-xl transition-colors"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>support@nirvorpay.xyz</span>
            </a>
          </div>

        </div>
      </main>

    </div>
  );
}
