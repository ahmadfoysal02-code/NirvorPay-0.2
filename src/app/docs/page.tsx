'use client';

import React from 'react';
import Link from 'next/link';
import { 
  ArrowRight, 
  Smartphone, 
  BookOpen, 
  ExternalLink 
} from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';
import DocsContent from '@/components/DocsContent';

export default function PublicDocsPage() {
  return (
    <div className="min-h-screen bg-[#F4F9FF] text-[#0B1E3F] selection:bg-[#0077FF] selection:text-white flex flex-col justify-between">
      
      {/* Public Sticky Header */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-[#B8DCFF]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
          <Link href="/" className="group">
            <BrandLogo variant="light" size="md" />
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-600">
            <Link href="/#features" className="hover:text-[#0077FF] transition-colors">সুবিধাসমূহ</Link>
            <Link href="/#pricing" className="hover:text-[#0077FF] transition-colors">প্রাইসিং</Link>
            <Link href="/#how-it-works" className="hover:text-[#0077FF] transition-colors">কীভাবে কাজ করে</Link>
            <Link href="/download" className="hover:text-[#0077FF] transition-colors flex items-center gap-1">
              <Smartphone className="w-4 h-4 text-[#0077FF]" />
              <span>মোবাইল অ্যাপ</span>
            </Link>
            <Link href="/docs" className="text-[#0077FF] font-bold flex items-center gap-1">
              <BookOpen className="w-4 h-4" />
              <span>ডেভেলপার API</span>
            </Link>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link 
              href="/login"
              className="text-[#0B1E3F] hover:text-[#0077FF] font-semibold text-xs sm:text-sm px-2.5 sm:px-3 py-2 whitespace-nowrap transition-colors"
            >
              লগইন
            </Link>
            <Link 
              href="/signup"
              className="inline-flex items-center gap-1.5 sm:gap-2 bg-[#0077FF] hover:bg-[#0062D6] text-white px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl font-bold text-xs sm:text-sm whitespace-nowrap transition-all shadow-sm hover:shadow-md"
            >
              <span>ফ্রি শুরু করুন</span>
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Documentation Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex-grow w-full">
        <DocsContent />
      </main>

      {/* Public Footer */}
      <footer className="bg-[#0B1E3F] text-slate-300 py-12 border-t border-[#163163] mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-8 border-b border-[#163163]">
            <Link href="/" className="group">
              <BrandLogo variant="dark" size="md" />
            </Link>

            <div className="flex flex-wrap items-center justify-center gap-6 text-sm font-medium">
              <Link href="/download" className="text-[#66B3FF] hover:text-white font-bold transition-colors">মোবাইল অ্যাপ APK</Link>
              <Link href="/#pricing" className="hover:text-[#66B3FF] transition-colors">প্রাইসিং প্যাকেজ</Link>
              <Link href="/dashboard" className="hover:text-[#66B3FF] transition-colors">মার্চেন্ট ড্যাশবোর্ড</Link>
              <Link href="/docs" className="text-[#66B3FF] font-bold hover:text-white transition-colors">ডেভেলপার API ডকস</Link>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <div className="flex flex-wrap items-center gap-6 font-medium">
              <Link href="/terms" className="hover:text-slate-300 transition-colors">Terms of Service</Link>
              <Link href="/privacy" className="hover:text-slate-300 transition-colors">Privacy Policy</Link>
              <Link href="/refund" className="hover:text-slate-300 transition-colors">Refund Policy</Link>
            </div>
            <p>&copy; {new Date().getFullYear()} Nirvor Pay. All rights reserved.</p>
          </div>
        </div>
      </footer>

    </div>
  );
}
