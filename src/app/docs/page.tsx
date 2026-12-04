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
    <div className="min-h-screen bg-slate-50 text-slate-900 selection:bg-emerald-500 selection:text-white flex flex-col justify-between">
      
      {/* Public Sticky Header */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
          <Link href="/" className="group">
            <BrandLogo variant="light" size="md" />
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-600">
            <Link href="/#features" className="hover:text-emerald-600 transition-colors">সুবিধাসমূহ</Link>
            <Link href="/#pricing" className="hover:text-emerald-600 transition-colors">প্রাইসিং</Link>
            <Link href="/#how-it-works" className="hover:text-emerald-600 transition-colors">কীভাবে কাজ করে</Link>
            <Link href="/download" className="hover:text-emerald-600 transition-colors flex items-center gap-1">
              <Smartphone className="w-4 h-4 text-emerald-600" />
              <span>মোবাইল অ্যাপ</span>
            </Link>
            <Link href="/docs" className="text-emerald-600 font-bold flex items-center gap-1">
              <BookOpen className="w-4 h-4" />
              <span>ডেভেলপার API</span>
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link 
              href="/login"
              className="text-slate-700 hover:text-emerald-600 font-semibold text-sm px-3 py-2 transition-colors"
            >
              লগইন
            </Link>
            <Link 
              href="/signup"
              className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl font-bold text-sm transition-all shadow-sm hover:shadow-md"
            >
              <span>ফ্রি শুরু করুন</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Documentation Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex-grow w-full">
        <DocsContent />
      </main>

      {/* Public Footer */}
      <footer className="bg-slate-900 text-slate-400 py-12 border-t border-slate-800 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-8 border-b border-slate-800">
            <Link href="/" className="group">
              <BrandLogo variant="dark" size="md" />
            </Link>

            <div className="flex flex-wrap items-center justify-center gap-6 text-sm font-medium">
              <Link href="/download" className="text-emerald-400 hover:text-emerald-300 font-bold transition-colors">মোবাইল অ্যাপ APK</Link>
              <Link href="/#pricing" className="hover:text-emerald-400 transition-colors">প্রাইসিং প্যাকেজ</Link>
              <Link href="/dashboard" className="hover:text-emerald-400 transition-colors">মার্চেন্ট ড্যাশবোর্ড</Link>
              <Link href="/dashboard/simulator" className="hover:text-emerald-400 transition-colors">এসএমএস সিমুলেটর</Link>
              <Link href="/docs" className="text-emerald-400 font-bold hover:text-emerald-300 transition-colors">ডেভেলপার API ডকস</Link>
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
