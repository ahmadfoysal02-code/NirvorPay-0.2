'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  ArrowRight, 
  Smartphone, 
  BookOpen, 
  Menu,
  X
} from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';
import DocsContent from '@/components/DocsContent';

export default function PublicDocsPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F4F9FF] text-[#0B1E3F] selection:bg-[#0077FF] selection:text-white flex flex-col justify-between">
      
      {/* Public Sticky Header */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-[#B8DCFF]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[4.5rem] flex items-center justify-between gap-3">
          <Link href="/" className="group flex-shrink-0">
            <BrandLogo variant="light" size="md" />
          </Link>

          <nav className="hidden md:flex items-center gap-6 lg:gap-8 text-sm font-semibold text-slate-600">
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

          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            <Link 
              href="/login"
              className="hidden sm:inline-flex text-[#0B1E3F] hover:text-[#0077FF] font-semibold text-sm px-3 py-2 whitespace-nowrap transition-colors"
            >
              লগইন
            </Link>
            <Link 
              href="/signup"
              className="hidden sm:inline-flex items-center gap-2 bg-[#0077FF] hover:bg-[#0062D6] text-white px-4 py-2.5 rounded-xl font-bold text-sm whitespace-nowrap transition-all shadow-sm hover:shadow-md"
            >
              <span>ফ্রি শুরু করুন</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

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

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white/95 backdrop-blur px-4 pt-3 pb-5 space-y-3 shadow-xl">
            <nav className="flex flex-col space-y-2 text-sm font-semibold text-slate-700">
              <Link href="/#features" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-xl hover:bg-slate-50 hover:text-[#0077FF]">সুবিধাসমূহ</Link>
              <Link href="/#pricing" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-xl hover:bg-slate-50 hover:text-[#0077FF]">প্রাইসিং</Link>
              <Link href="/#how-it-works" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-xl hover:bg-slate-50 hover:text-[#0077FF]">কীভাবে কাজ করে</Link>
              <Link href="/download" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-xl hover:bg-[#E6F3FF] text-[#0077FF] font-bold flex items-center gap-2">
                <Smartphone className="w-4 h-4" />
                <span>মোবাইল অ্যাপ</span>
              </Link>
              <Link href="/docs" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-xl bg-[#E6F3FF] text-[#0B1E3F] font-bold flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#0077FF]" />
                <span>ডেভেলপার API</span>
              </Link>
            </nav>
            <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center py-2.5 rounded-xl border border-slate-200 font-bold text-sm text-[#0B1E3F] hover:bg-slate-50"
              >
                লগইন
              </Link>
              <Link
                href="/signup"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center py-2.5 rounded-xl bg-[#0077FF] hover:bg-[#0062D6] text-white font-bold text-sm"
              >
                ফ্রি শুরু করুন
              </Link>
            </div>
          </div>
        )}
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
