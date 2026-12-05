'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import BrandLogo from '@/components/BrandLogo';
import { usePathname } from 'next/navigation';
import { 
  ShieldCheck, 
  LayoutDashboard, 
  Store, 
  Smartphone, 
  Receipt, 
  BookOpen, 
  ExternalLink,
  Menu,
  X,
  Sparkles,
  Wifi,
  WifiOff,
  Download,
  LogOut,
  User,
  CreditCard
} from 'lucide-react';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [onlineDevices, setOnlineDevices] = useState(0);
  const [merchant, setMerchant] = useState<any>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const redirectToLogin = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('nirvor_token');
      sessionStorage.removeItem('nirvor_token');
      window.location.replace('/login');
    }
  };

  useEffect(() => {
    let active = true;
    const token = typeof window !== 'undefined' ? localStorage.getItem('nirvor_token') : null;
    const authHeaders: Record<string, string> = {};
    if (token) authHeaders['Authorization'] = `Bearer ${token}`;

    // Verify merchant session once on dashboard mount — never wipe token on transient network errors
    fetch('/api/v1/auth/me', {
      headers: authHeaders,
      credentials: 'include',
    })
      .then(async (r) => {
        if (!active) return null;
        if (r.status === 401) {
          redirectToLogin();
          return null;
        }
        if (!r.ok) {
          // Transient error (5xx): avoid logging out an authenticated user
          setAuthChecked(true);
          return null;
        }
        return r.json();
      })
      .then((d) => {
        if (!active || !d) return;
        if (d.authenticated && d.merchant) {
          setMerchant(d.merchant);
          setAuthChecked(true);
        } else if (d.authenticated === false) {
          redirectToLogin();
        }
      })
      .catch(() => {
        // Keep session intact on temporary offline/abort during client navigation
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('nirvor_token') : null;
    const authHeaders: Record<string, string> = {};
    if (token) authHeaders['Authorization'] = `Bearer ${token}`;

    fetch('/api/v1/devices', {
      headers: authHeaders,
      credentials: 'include',
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.success && d.devices) {
          const count = d.devices.filter((x: any) => x.status === 'online').length;
          setOnlineDevices(count);
        }
      })
      .catch(() => {});
  }, [pathname]);

  const handleLogout = async () => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('nirvor_token');
        sessionStorage.removeItem('nirvor_token');
      }
      await fetch('/api/v1/auth/logout', { method: 'POST' });
    } finally {
      window.location.href = '/login';
    }
  };

  const navItems = [
    { label: 'ড্যাশবোর্ড ওভারভিউ', href: '/dashboard', icon: LayoutDashboard },
    { label: 'ব্র্যান্ড, নম্বর ও QR কোড', href: '/dashboard/brands', icon: Store },
    { label: 'কানেক্টেড মোবাইল ফোন', href: '/dashboard/devices', icon: Smartphone, badge: onlineDevices > 0 ? `${onlineDevices} অনলাইন` : undefined },
    { label: 'লেনদেন ও ট্রানজেকশন', href: '/dashboard/transactions', icon: Receipt },
    { label: 'সাবস্ক্রিপশন ও বিলিং', href: '/dashboard/billing', icon: CreditCard },
    { label: 'মোবাইল অ্যাপ APK ডাউনলোড', href: '/download', icon: Download },
    { label: 'ডেভেলপার API ও প্লাগইন', href: '/dashboard/docs', icon: BookOpen },
  ];

  if (!authChecked || !merchant) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white gap-3">
        <div className="w-9 h-9 border-2 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin" />
        <p className="text-sm text-slate-300 font-medium">অ্যাকাউন্ট যাচাই করা হচ্ছে...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row">
      
      {/* Mobile Header */}
      <header className="md:hidden bg-slate-900 text-white px-4 py-3 flex items-center justify-between sticky top-0 z-40 border-b border-slate-800 shadow-sm">
        <Link href="/" className="flex items-center gap-2">
          <BrandLogo variant="dark" size="sm" showSubtitle={false} />
        </Link>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800 text-[11px] border border-slate-700">
            <span className={`w-2 h-2 rounded-full ${onlineDevices > 0 ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'}`} />
            <span className={onlineDevices > 0 ? 'text-emerald-300 font-bold' : 'text-slate-400'}>
              {onlineDevices > 0 ? `${onlineDevices} অনলাইন` : 'অফলাইন'}
            </span>
          </div>

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
            aria-label="Toggle navigation drawer"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </header>

      {/* Mobile Backdrop Overlay */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-40 md:hidden transition-opacity"
        />
      )}

      {/* Sidebar Navigation (Desktop Fixed / Mobile Slide-in Drawer) */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-72 bg-slate-900 text-slate-300 border-r border-slate-800 flex flex-col justify-between overflow-y-auto transform transition-transform duration-300 ease-in-out
        ${mobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'}
        md:translate-x-0 md:static md:w-72 md:min-h-screen md:flex-shrink-0 md:shadow-none
      `}>
        <div>
          {/* Mobile Drawer Header with Close Button */}
          <div className="p-4 border-b border-slate-800 flex md:hidden items-center justify-between">
            <BrandLogo variant="dark" size="sm" showSubtitle={false} />
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Desktop Logo Brand */}
          <div className="p-6 border-b border-slate-800 hidden md:flex items-center justify-between">
            <Link href="/" className="group">
              <BrandLogo variant="dark" size="md" />
            </Link>
          </div>

          {/* Device Heartbeat Indicator Banner */}
          <div className="mx-4 my-4 p-3 rounded-2xl bg-slate-800/80 border border-slate-700/60 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              {onlineDevices > 0 ? (
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></div>
              ) : (
                <div className="w-2.5 h-2.5 rounded-full bg-rose-500"></div>
              )}
              <span className="text-slate-300 font-medium">মোবাইল অ্যাপ সিঙ্ক:</span>
            </div>
            <span className={`font-bold ${onlineDevices > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {onlineDevices > 0 ? 'চালু আছে' : 'অফলাইন'}
            </span>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              if (!authChecked || !merchant) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white gap-3">
        <div className="w-9 h-9 border-2 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin" />
        <p className="text-sm text-slate-300 font-medium">অ্যাকাউন্ট যাচাই করা হচ্ছে...</p>
      </div>
    );
  }

  return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-4 py-3 rounded-xl font-semibold text-sm transition-all ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                      : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-5 h-5" />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Logged in Merchant Info & Logout */}
        <div className="p-3 mx-4 mb-2 rounded-2xl bg-slate-800/80 border border-slate-700/80">
          <div className="flex items-center gap-2.5 mb-2.5">
            <div className="w-8 h-8 rounded-full bg-emerald-600/30 border border-emerald-500/40 text-emerald-400 font-bold text-xs flex items-center justify-center flex-shrink-0">
              {merchant?.name ? merchant.name.charAt(0).toUpperCase() : 'M'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-white truncate">{merchant?.name || 'মার্চেন্ট'}</p>
              <p className="text-[10px] text-slate-400 truncate">{merchant?.email || ''}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-medium transition-colors border border-rose-500/20"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>লগআউট</span>
          </button>
        </div>

        {/* Footer info */}
        <div className="p-4 border-t border-slate-800 text-xs text-slate-500 space-y-2">
          <div className="flex items-center justify-between">
            <span>সিস্টেম সংস্করণ</span>
            <span className="font-mono text-emerald-400 font-bold">v2.0 (Supabase Ready)</span>
          </div>
          <div className="flex items-center justify-between pt-1">
            <Link
              href="/"
              className="flex items-center gap-1.5 text-slate-400 hover:text-emerald-400 transition-colors"
            >
              <span>ওয়েবসাইট দেখুন</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 overflow-y-auto p-4 sm:p-6 lg:p-8">
        {children}
      </main>

    </div>
  );
}
