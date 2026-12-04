'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Users, 
  CreditCard, 
  TrendingUp, 
  Clock, 
  Search, 
  CheckCircle2, 
  AlertCircle, 
  Edit3, 
  PlusCircle, 
  RefreshCw, 
  Sparkles, 
  ArrowRight, 
  Palette, 
  Upload, 
  RotateCcw, 
  Eye, 
  ImageIcon,
  Sliders,
  Check,
  Megaphone,
  Trash2,
  ArrowUp,
  ArrowDown,
  Plus,
  LogOut,
  ExternalLink,
  KeyRound,
  LayoutDashboard,
  Smartphone,
  ShieldCheck,
  Menu,
  X,
  BatteryCharging,
  Wifi,
  WifiOff,
  Store
} from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';
import TopSlideBanner from '@/components/TopSlideBanner';
import ImageSlideBanner from '@/components/ImageSlideBanner';
import {
  SiteSettings,
  BannerSlide,
  BannerTheme,
  ImageBannerSlide,
  defaultSiteSettings,
  defaultBannerSlides,
  defaultImageBannerSlides,
} from '@/lib/siteSettingsTypes';

export default function SuperAdminPage() {
  const [activeTab, setActiveTab] = useState<
    'overview' | 'image_banner' | 'top_banner' | 'merchants' | 'devices' | 'branding' | 'security'
  >('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string>('');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'trial' | 'active' | 'expired'>('ALL');
  
  // Modal for modifying merchant plan
  const [selectedMerchant, setSelectedMerchant] = useState<any>(null);
  const [modalPlan, setModalPlan] = useState<'starter' | 'pro' | 'enterprise'>('pro');
  const [modalStatus, setModalStatus] = useState<'trial' | 'active' | 'expired'>('active');
  const [modalBilling, setModalBilling] = useState<'monthly' | 'yearly'>('monthly');
  const [extendDays, setExtendDays] = useState('7');
  const [isUpdating, setIsUpdating] = useState(false);
  const [toastMsg, setToastMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Change Super Admin PIN Modal State
  const [showPinModal, setShowPinModal] = useState(false);
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [savingPin, setSavingPin] = useState(false);

  // Pure Image Logo Settings State
  const [brandSettings, setBrandSettings] = useState<SiteSettings>(defaultSiteSettings);
  const [savingBranding, setSavingBranding] = useState(false);

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/v1/admin/merchants');
      if (res.status === 401) {
        window.location.href = '/admin/login';
        return;
      }
      const json = await res.json();
      if (json.success) {
        setData(json);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchBrandingData = async () => {
    try {
      const res = await fetch('/api/v1/admin/settings');
      if (res.status === 401) {
        window.location.href = '/admin/login';
        return;
      }
      const json = await res.json();
      if (json.success && json.settings) {
        setBrandSettings({ ...defaultSiteSettings, ...json.settings });
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    const initAdmin = async () => {
      try {
        const meRes = await fetch('/api/v1/admin/auth/me');
        if (meRes.status === 401) {
          window.location.href = '/admin/login';
          return;
        }
        const meJson = await meRes.json();
        if (meJson?.admin?.email) {
          setAdminEmail(meJson.admin.email);
        }
      } catch {}
      fetchAdminData();
      fetchBrandingData();
    };
    initAdmin();
  }, []);

  const handleAdminLogout = async () => {
    await fetch('/api/v1/admin/auth/logout', { method: 'POST' });
    window.location.href = '/admin/login';
  };

  const handleChangeAdminPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPin(true);
    try {
      const res = await fetch('/api/v1/admin/auth/pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          current_pin: currentPinInput,
          new_pin: newPinInput,
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setToastMsg({ type: 'success', text: json.message || 'নতুন পিন কোড সফলভাবে সেট হয়েছে!' });
        setCurrentPinInput('');
        setNewPinInput('');
        setShowPinModal(false);
      } else {
        setToastMsg({ type: 'error', text: json.message || 'পিন পরিবর্তন করা যায়নি।' });
      }
    } catch {
      setToastMsg({ type: 'error', text: 'সার্ভার এরর।' });
    } finally {
      setSavingPin(false);
    }
  };

  const handleUpdateMerchant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMerchant) return;

    try {
      setIsUpdating(true);
      const res = await fetch('/api/v1/admin/merchants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchant_id: selectedMerchant.id,
          subscription_plan: modalPlan,
          subscription_status: modalStatus,
          billing_cycle: modalBilling,
          extend_trial_days: modalStatus === 'trial' ? parseInt(extendDays) || 0 : undefined
        })
      });

      const json = await res.json();
      if (json.success) {
        setToastMsg({ type: 'success', text: 'মার্চেন্ট প্ল্যান সফলভাবে আপডেট করা হয়েছে।' });
        await fetchAdminData();
        setTimeout(() => setSelectedMerchant(null), 1200);
      } else {
        setToastMsg({ type: 'error', text: json.message || 'আপডেট করতে সমস্যা হয়েছে।' });
      }
    } catch {
      setToastMsg({ type: 'error', text: 'সার্ভার এরর।' });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleQuickExtend = async (merchantId: string) => {
    try {
      const res = await fetch('/api/v1/admin/merchants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchant_id: merchantId,
          extend_trial_days: 7,
          subscription_status: 'trial'
        })
      });
      const json = await res.json();
      if (json.success) {
        fetchAdminData();
      }
    } catch {}
  };

  // Upload Primary Image Logo
  const handlePrimaryLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 3 * 1024 * 1024) {
      setToastMsg({ type: 'error', text: 'লোগো ইমেজ সাইজ সর্বোচ্চ ৩MB হতে পারবে।' });
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64Url = event.target?.result as string;
      setBrandSettings((prev) => ({
        ...prev,
        logo_url: base64Url,
      }));
      setToastMsg({ type: 'success', text: 'মূল লোগো ইমেজ সিলেক্ট হয়েছে! সেভ করতে নিচের বাটনে চাপুন।' });
    };
    reader.readAsDataURL(file);
  };

  // Upload Dark Mode Logo (Optional)
  const handleDarkLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 3 * 1024 * 1024) {
      setToastMsg({ type: 'error', text: 'লোগো ইমেজ সাইজ সর্বোচ্চ ৩MB হতে পারবে।' });
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64Url = event.target?.result as string;
      setBrandSettings((prev) => ({
        ...prev,
        logo_dark_url: base64Url,
      }));
      setToastMsg({ type: 'success', text: 'ডার্ক লোগো সিলেক্ট হয়েছে! সেভ করতে নিচের বাটনে চাপুন।' });
    };
    reader.readAsDataURL(file);
  };

  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBranding(true);
    try {
      const res = await fetch('/api/v1/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(brandSettings),
      });
      const json = await res.json();
      if (json.success) {
        setToastMsg({ type: 'success', text: 'ইমেজ লোগো সফলভাবে সেভ ও লাইভ করা হয়েছে!' });
        window.dispatchEvent(new CustomEvent('brand-settings-changed', { detail: json.settings }));
        try {
          localStorage.setItem('nirvorpay_branding_image', JSON.stringify(json.settings));
        } catch {}
      } else {
        setToastMsg({ type: 'error', text: json.message || 'সেভ করতে সমস্যা হয়েছে।' });
      }
    } catch {
      setToastMsg({ type: 'error', text: 'সার্ভার এরর।' });
    } finally {
      setSavingBranding(false);
    }
  };

  const handleResetBranding = () => {
    setBrandSettings(defaultSiteSettings);
    setToastMsg({ type: 'success', text: 'ডিফল্ট সেটিংস রিস্টোর করা হয়েছে। সেভ করতে বাটন চাপুন।' });
  };

  // Slide Banner Management Helpers
  const slides = brandSettings.top_banner_slides || defaultBannerSlides;
  const imageSlides = brandSettings.image_banner_slides || defaultImageBannerSlides;

  const handleAddImageSlide = () => {
    const newSlide: ImageBannerSlide = {
      id: `img_slide_${Date.now()}`,
      image_url: '/banners/slide-1.svg',
      title: 'নতুন ইমেজ ব্যানার',
      link_url: '/signup',
      is_active: true,
    };
    setBrandSettings((prev) => ({
      ...prev,
      image_banner_slides: [...(prev.image_banner_slides || []), newSlide],
    }));
  };

  const handleUpdateImageSlide = (index: number, patch: Partial<ImageBannerSlide>) => {
    setBrandSettings((prev) => {
      const next = [...(prev.image_banner_slides || [])];
      next[index] = { ...next[index], ...patch };
      return { ...prev, image_banner_slides: next };
    });
  };

  const handleMoveImageSlide = (index: number, dir: -1 | 1) => {
    setBrandSettings((prev) => {
      const next = [...(prev.image_banner_slides || [])];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, image_banner_slides: next };
    });
  };

  const handleDeleteImageSlide = (index: number) => {
    setBrandSettings((prev) => {
      const next = (prev.image_banner_slides || []).filter((_, idx) => idx !== index);
      return { ...prev, image_banner_slides: next };
    });
  };

  const handleUploadImageSlideFile = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setToastMsg({ type: 'error', text: 'ইমেজ সাইজ সর্বোচ্চ ৫MB হতে পারবে।' });
      return;
    }

    if (file.type === 'image/svg+xml') {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const result = ev.target?.result as string;
        if (result) {
          handleUpdateImageSlide(index, { image_url: result });
          setToastMsg({ type: 'success', text: 'SVG ব্যানার যুক্ত হয়েছে! সেভ বাটনে চাপ দিন।' });
        }
      };
      reader.readAsDataURL(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 1440;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/webp', 0.85);
        handleUpdateImageSlide(index, { image_url: compressed });
        setToastMsg({ type: 'success', text: 'ইমেজ অপ্টিমাইজ করে যুক্ত করা হয়েছে! সেভ বাটনে চাপ দিন।' });
      };
      img.src = ev.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleSaveImageBanner = async () => {
    setSavingBranding(true);
    try {
      const res = await fetch('/api/v1/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image_banner_enabled: brandSettings.image_banner_enabled,
          image_banner_interval_ms: brandSettings.image_banner_interval_ms,
          image_banner_slides: brandSettings.image_banner_slides,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setBrandSettings((prev) => ({ ...prev, ...json.settings }));
        setToastMsg({ type: 'success', text: 'হেডারের নিচের ইমেজ স্লাইড ব্যানার সফলভাবে সেভ ও লাইভ করা হয়েছে!' });
        window.dispatchEvent(new CustomEvent('brand-settings-changed', { detail: json.settings }));
      } else {
        setToastMsg({ type: 'error', text: json.message || 'সেভ করতে সমস্যা হয়েছে।' });
      }
    } catch {
      setToastMsg({ type: 'error', text: 'সার্ভার এরর।' });
    } finally {
      setSavingBranding(false);
    }
  };

  const handleAddSlide = () => {
    const newSlide: BannerSlide = {
      id: `slide_${Date.now()}`,
      badge: 'নতুন অফার',
      title: 'এখানে আপনার নতুন ঘোষণা বা অফার লিখুন...',
      cta_text: 'বিস্তারিত দেখুন',
      cta_link: '/signup',
      theme: 'emerald',
      is_active: true,
    };
    setBrandSettings((prev) => ({
      ...prev,
      top_banner_slides: [...(prev.top_banner_slides || []), newSlide],
    }));
  };

  const handleUpdateSlide = (index: number, patch: Partial<BannerSlide>) => {
    setBrandSettings((prev) => {
      const next = [...(prev.top_banner_slides || [])];
      next[index] = { ...next[index], ...patch };
      return { ...prev, top_banner_slides: next };
    });
  };

  const handleMoveSlide = (index: number, dir: -1 | 1) => {
    setBrandSettings((prev) => {
      const next = [...(prev.top_banner_slides || [])];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, top_banner_slides: next };
    });
  };

  const handleDeleteSlide = (index: number) => {
    setBrandSettings((prev) => {
      const next = (prev.top_banner_slides || []).filter((_, idx) => idx !== index);
      return { ...prev, top_banner_slides: next };
    });
  };

  const handleSaveBanner = async () => {
    setSavingBranding(true);
    try {
      const res = await fetch('/api/v1/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          top_banner_enabled: brandSettings.top_banner_enabled,
          top_banner_interval_ms: brandSettings.top_banner_interval_ms,
          top_banner_slides: brandSettings.top_banner_slides,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setBrandSettings((prev) => ({ ...prev, ...json.settings }));
        setToastMsg({ type: 'success', text: 'হোমপেজ স্লাইড ব্যানার সফলভাবে সেভ ও লাইভ করা হয়েছে!' });
        window.dispatchEvent(new CustomEvent('brand-settings-changed', { detail: json.settings }));
      } else {
        setToastMsg({ type: 'error', text: json.message || 'সেভ করতে সমস্যা হয়েছে।' });
      }
    } catch {
      setToastMsg({ type: 'error', text: 'সার্ভার এরর।' });
    } finally {
      setSavingBranding(false);
    }
  };

  const filteredMerchants = (data?.merchants || []).filter((m: any) => {
    const matchesSearch = 
      m.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.phone?.includes(searchQuery);

    if (statusFilter === 'ALL') return matchesSearch;
    return matchesSearch && m.subscription_status === statusFilter;
  });

  const sidebarItems: {
    id: 'overview' | 'image_banner' | 'top_banner' | 'merchants' | 'devices' | 'branding' | 'security';
    label: string;
    icon: any;
    badge?: string;
  }[] = [
    { id: 'overview', label: 'ওভারভিউ ড্যাশবোর্ড', icon: LayoutDashboard },
    { id: 'image_banner', label: 'ইমেজ স্লাইড ব্যানার', icon: ImageIcon, badge: `${imageSlides.filter(s => s.is_active !== false).length}` },
    { id: 'top_banner', label: 'টপ অ্যানাউন্সমেন্ট বার', icon: Megaphone, badge: `${slides.filter(s => s.is_active !== false).length}` },
    { id: 'merchants', label: 'মার্চেন্ট ও সাবস্ক্রিপশন', icon: Users, badge: `${data?.stats?.total_merchants ?? 0}` },
    { id: 'devices', label: 'কানেক্টেড ডিভাইস', icon: Smartphone, badge: `${data?.stats?.online_devices ?? 0} অনলাইন` },
    { id: 'branding', label: 'ইমেজ লোগো ও ব্র্যান্ডিং', icon: Palette },
    { id: 'security', label: 'পিন কোড ও নিরাপত্তা', icon: ShieldCheck },
  ];

  const activeMenuLabel = sidebarItems.find((i) => i.id === activeTab)?.label || 'সুপার অ্যাডমিন';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 selection:bg-emerald-500 selection:text-white flex">

      {/* Desktop Fixed Left Sidebar Menu Bar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-72 lg:fixed lg:inset-y-0 bg-slate-900 border-r border-slate-800 z-40">
        <div className="p-6 border-b border-slate-800 flex items-center justify-between gap-2">
          <Link href="/" className="group">
            <BrandLogo variant="dark" size="sm" />
          </Link>
          <span className="text-[10px] font-black uppercase px-2 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shrink-0">
            Admin
          </span>
        </div>

        <nav className="flex-1 px-4 py-5 space-y-1.5 overflow-y-auto">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-950/50'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                <span className="flex items-center gap-3 truncate">
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold shrink-0 ${
                      isActive ? 'bg-white/20 text-white' : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2">
          <Link
            href="/"
            target="_blank"
            className="w-full px-4 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 text-xs font-bold flex items-center justify-between transition-colors"
          >
            <span>লাইভ হোমপেজ দেখুন</span>
            <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
          </Link>

          <Link
            href="/dashboard"
            className="w-full px-4 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 text-xs font-bold flex items-center justify-between transition-colors"
          >
            <span>মার্চেন্ট প্যানেল</span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
          </Link>

          <button
            type="button"
            onClick={handleAdminLogout}
            className="w-full px-4 py-2.5 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 border border-rose-800/70 text-xs font-bold flex items-center justify-center gap-2 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>সুপার অ্যাডমিন লগআউট</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] bg-slate-900 border-r border-slate-800 flex flex-col z-10 h-full">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BrandLogo variant="dark" size="sm" />
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400">
                  Admin
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-xl bg-slate-800 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
              {sidebarItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl text-xs font-bold transition-all ${
                      isActive
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="p-4 border-t border-slate-800 space-y-2">
              <Link
                href="/"
                target="_blank"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950 text-slate-300 border border-slate-800 text-xs font-bold flex items-center justify-between"
              >
                <span>হোমপেজ দেখুন</span>
                <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
              </Link>
              <button
                type="button"
                onClick={handleAdminLogout}
                className="w-full px-4 py-2.5 rounded-xl bg-rose-950/60 text-rose-300 border border-rose-800/70 text-xs font-bold flex items-center justify-center gap-2"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>লগআউট</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-72 flex flex-col min-w-0">

        {/* Sticky Top Action Bar */}
        <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-30 px-4 sm:px-8 py-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200"
                aria-label="Open admin menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="truncate">
                <h1 className="text-base sm:text-lg font-extrabold text-white truncate">{activeMenuLabel}</h1>
                <p className="text-[11px] text-slate-400 hidden sm:block">নির্ভর পে সুপার অ্যাডমিন কন্ট্রোল সেন্টার</p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {adminEmail && (
                <span className="hidden md:inline-block text-xs text-slate-400 font-mono px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800">
                  {adminEmail}
                </span>
              )}
              <button
                type="button"
                onClick={() => { fetchAdminData(); fetchBrandingData(); }}
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors flex items-center gap-1.5 text-xs font-semibold"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">রিফ্রেশ</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('security')}
                className="text-xs font-bold px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 transition-colors flex items-center gap-1.5"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">পিন পরিবর্তন</span>
              </button>

              <button
                type="button"
                onClick={handleAdminLogout}
                className="text-xs font-bold px-3.5 py-2.5 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 border border-rose-800/70 transition-colors flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">লগআউট</span>
              </button>
            </div>
          </div>
        </header>

        {/* Global Admin Toast */}
        {toastMsg && (
          <div className="max-w-6xl w-full mx-auto px-4 sm:px-8 mt-4">
            <div className={`p-4 rounded-2xl flex items-center justify-between gap-3 text-xs font-bold border ${
              toastMsg.type === 'success' 
                ? 'bg-emerald-950/60 border-emerald-800/80 text-emerald-300' 
                : 'bg-rose-950/60 border-rose-800/80 text-rose-300'
            }`}>
              <div className="flex items-center gap-2">
                {toastMsg.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <AlertCircle className="w-4 h-4 text-rose-400" />}
                <span>{toastMsg.text}</span>
              </div>
              <button onClick={() => setToastMsg(null)} className="opacity-70 hover:opacity-100">✕</button>
            </div>
          </div>
        )}

        <main className="max-w-6xl w-full mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-8 flex-1">

        {/* ================= TAB: OVERVIEW ================= */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6">
                <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-3">
                  <span>মোট মার্চেন্ট</span>
                  <Users className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-3xl font-black text-white">{data?.stats?.total_merchants || 0}</div>
                <div className="text-[11px] text-slate-500 mt-1">নিবন্ধিত অ্যাকাউন্ট</div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6">
                <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-3">
                  <span>মোট ব্র্যান্ড / স্টোর</span>
                  <Store className="w-4 h-4 text-amber-400" />
                </div>
                <div className="text-3xl font-black text-amber-400">{data?.stats?.total_brands || 0}</div>
                <div className="text-[11px] text-slate-500 mt-1">সক্রিয় স্টোর ও API</div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6">
                <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-3">
                  <span>কানেক্টেড ডিভাইস</span>
                  <Smartphone className="w-4 h-4 text-cyan-400" />
                </div>
                <div className="text-3xl font-black text-cyan-400">
                  {data?.stats?.online_devices || 0} / {data?.stats?.total_devices || 0}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">অনলাইন / মোট ফোন</div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6">
                <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-3">
                  <span>মোট ভলিউম</span>
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-3xl font-black text-emerald-400">
                  ৳{(data?.stats?.total_volume || 0).toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">{data?.stats?.total_orders || 0}টি অর্ডার</div>
              </div>
            </div>

            {/* Quick Navigation Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <button
                type="button"
                onClick={() => setActiveTab('image_banner')}
                className="text-left bg-slate-900 hover:bg-slate-800/80 border border-slate-800 hover:border-emerald-500/50 rounded-3xl p-6 space-y-3 transition-all group"
              >
                <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <ImageIcon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-white text-base flex items-center justify-between">
                  <span>ইমেজ স্লাইড ব্যানার</span>
                  <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-400 group-hover:translate-x-1 transition-all" />
                </h3>
                <p className="text-xs text-slate-400">
                  হেডারের নিচের ইমেজ স্লাইডার আপলোড ও পরিবর্তন করুন
                </p>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('merchants')}
                className="text-left bg-slate-900 hover:bg-slate-800/80 border border-slate-800 hover:border-emerald-500/50 rounded-3xl p-6 space-y-3 transition-all group"
              >
                <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                  <Users className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-white text-base flex items-center justify-between">
                  <span>মার্চেন্ট ও সাবস্ক্রিপশন</span>
                  <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-amber-400 group-hover:translate-x-1 transition-all" />
                </h3>
                <p className="text-xs text-slate-400">
                  মার্চেন্টদের প্যাকেজ, স্ট্যাটাস ও ট্রায়াল দিন ম্যানেজ করুন
                </p>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('devices')}
                className="text-left bg-slate-900 hover:bg-slate-800/80 border border-slate-800 hover:border-emerald-500/50 rounded-3xl p-6 space-y-3 transition-all group"
              >
                <div className="w-11 h-11 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                  <Smartphone className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-white text-base flex items-center justify-between">
                  <span>কানেক্টেড ডিভাইস মনিটর</span>
                  <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-400 group-hover:translate-x-1 transition-all" />
                </h3>
                <p className="text-xs text-slate-400">
                  সব পেয়ার্ড অ্যান্ড্রয়েড ফোনের অনলাইন স্ট্যাটাস ও ব্যাটারি দেখুন
                </p>
              </button>
            </div>
          </div>
        )}

        {/* ================= TAB: HEADER-BELOW IMAGE SLIDE BANNER ================= */}
        {activeTab === 'image_banner' && (
          <div className="space-y-6">
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
                    <ImageIcon className="w-5 h-5 text-emerald-400" />
                    <span>হেডারের নিচের ইমেজ স্লাইড ব্যানার (Homepage Image Slider)</span>
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    হোমপেজ হেডারের ঠিক নিচে যে ইমেজ স্লাইডার দেখাবে তা এখান থেকে নিয়ন্ত্রণ করুন (প্রস্তাবিত সাইজ: 1440×360px / 16:4 ওয়াইড)
                  </p>
                </div>
              </div>

              {/* Image Slider Live Preview */}
              <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden">
                <div className="px-6 py-3.5 border-b border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-white">
                    <Eye className="w-4 h-4 text-emerald-400" />
                    <span>ইমেজ স্লাইড ব্যানার লাইভ প্রিভিউ</span>
                  </div>
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-800 text-slate-300">
                    {brandSettings.image_banner_enabled !== false ? 'চালু আছে' : 'বন্ধ রয়েছে'}
                  </span>
                </div>
                <div className="bg-white pb-3">
                  {brandSettings.image_banner_enabled !== false ? (
                    <ImageSlideBanner
                      overrideConfig={{
                        enabled: true,
                        intervalMs: brandSettings.image_banner_interval_ms || 4500,
                        slides: imageSlides,
                      }}
                    />
                  ) : (
                    <p className="text-xs text-slate-500 py-5 text-center font-medium">
                      ইমেজ স্লাইড ব্যানার বর্তমানে বন্ধ আছে — হোমপেজে দেখাবে না
                    </p>
                  )}
                </div>
              </div>

              {/* Image Slider Controls */}
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-4">
                  <label className="flex items-center gap-3 cursor-pointer bg-slate-950 border border-slate-800 px-4 py-2.5 rounded-2xl">
                    <input
                      type="checkbox"
                      checked={brandSettings.image_banner_enabled !== false}
                      onChange={(e) =>
                        setBrandSettings((prev) => ({ ...prev, image_banner_enabled: e.target.checked }))
                      }
                      className="w-4 h-4 accent-emerald-500"
                    />
                    <span className="text-xs font-bold text-white">ইমেজ স্লাইড ব্যানার চালু রাখুন</span>
                  </label>

                  <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 px-4 py-2 rounded-2xl text-xs">
                    <span className="text-slate-400 font-semibold">স্লাইড সময়:</span>
                    <select
                      value={brandSettings.image_banner_interval_ms || 4500}
                      onChange={(e) =>
                        setBrandSettings((prev) => ({
                          ...prev,
                          image_banner_interval_ms: Number(e.target.value),
                        }))
                      }
                      className="bg-transparent text-emerald-400 font-bold focus:outline-none"
                    >
                      <option value={2500} className="bg-slate-900">২.৫ সেকেন্ড</option>
                      <option value={4500} className="bg-slate-900">৪.৫ সেকেন্ড</option>
                      <option value={6000} className="bg-slate-900">৬ সেকেন্ড</option>
                      <option value={8000} className="bg-slate-900">৮ সেকেন্ড</option>
                      <option value={10000} className="bg-slate-900">১০ সেকেন্ড</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleAddImageSlide}
                    className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold border border-slate-700 flex items-center gap-1.5 transition-colors"
                  >
                    <Plus className="w-4 h-4 text-emerald-400" />
                    <span>নতুন ইমেজ স্লাইড যোগ করুন</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveImageBanner}
                    disabled={savingBranding}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shadow-lg shadow-emerald-900/40 flex items-center gap-2 transition-all"
                  >
                    {savingBranding ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                    <span>ইমেজ স্লাইড ব্যানার সেভ ও লাইভ করুন</span>
                  </button>
                </div>
              </div>

              {/* Image Slides Editor List */}
              <div className="space-y-4">
                {imageSlides.map((slide, idx) => (
                  <div
                    key={slide.id || idx}
                    className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
                      <div className="flex items-center gap-3">
                        <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-mono text-xs font-bold">
                          ইমেজ স্লাইড #{idx + 1}
                        </span>
                        <label className="flex items-center gap-2 cursor-pointer text-xs">
                          <input
                            type="checkbox"
                            checked={slide.is_active !== false}
                            onChange={(e) => handleUpdateImageSlide(idx, { is_active: e.target.checked })}
                            className="w-3.5 h-3.5 accent-emerald-500"
                          />
                          <span className={slide.is_active !== false ? 'text-emerald-400 font-bold' : 'text-slate-500 font-bold'}>
                            {slide.is_active !== false ? 'সক্রিয়' : 'বন্ধ'}
                          </span>
                        </label>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleMoveImageSlide(idx, -1)}
                          disabled={idx === 0}
                          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-300"
                          title="উপরে নিন"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveImageSlide(idx, 1)}
                          disabled={idx === imageSlides.length - 1}
                          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-300"
                          title="নিচে নিন"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteImageSlide(idx)}
                          className="p-2 rounded-lg bg-rose-950/60 hover:bg-rose-900 text-rose-400 border border-rose-900/50"
                          title="স্লাইড মুছুন"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                      <div className="lg:col-span-4 space-y-2">
                        <div className="aspect-[16/5] rounded-2xl overflow-hidden bg-slate-950 border border-slate-800">
                          {slide.image_url ? (
                            <img
                              src={slide.image_url}
                              alt={slide.title || 'Banner preview'}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs text-slate-500">
                              কোনো ইমেজ নেই
                            </div>
                          )}
                        </div>
                        <label className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white flex items-center justify-center gap-2 cursor-pointer transition-colors">
                          <Upload className="w-3.5 h-3.5 text-emerald-400" />
                          <span>ডিভাইস থেকে ইমেজ আপলোড করুন</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleUploadImageSlideFile(idx, e)}
                            className="hidden"
                          />
                        </label>
                      </div>

                      <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="sm:col-span-2">
                          <label className="block text-slate-400 font-bold mb-1">ইমেজ URL (অথবা আপলোড করুন):</label>
                          <input
                            type="text"
                            value={slide.image_url}
                            onChange={(e) => handleUpdateImageSlide(idx, { image_url: e.target.value })}
                            placeholder="https://... বা /banners/slide-1.svg"
                            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white font-mono"
                          />
                        </div>

                        <div>
                          <label className="block text-slate-400 font-bold mb-1">টাইটেল / Alt টেক্সট (অপশনাল):</label>
                          <input
                            type="text"
                            value={slide.title}
                            onChange={(e) => handleUpdateImageSlide(idx, { title: e.target.value })}
                            placeholder="ব্যানারের বিবরণ..."
                            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white"
                          />
                        </div>

                        <div>
                          <label className="block text-slate-400 font-bold mb-1">ক্লিক লিংক URL (অপশনাল):</label>
                          <input
                            type="text"
                            value={slide.link_url}
                            onChange={(e) => handleUpdateImageSlide(idx, { link_url: e.target.value })}
                            placeholder="/signup বা https://..."
                            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white font-mono"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB: TOP TEXT ANNOUNCEMENT SLIDE BAR ================= */}
        {activeTab === 'top_banner' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-amber-400" />
                <span>সবার উপরের টেক্সট অ্যানাউন্সমেন্ট স্লাইড বার</span>
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                ওয়েবসাইটের একদম উপরে (হেডারের উপরে) ঘূর্ণায়মান টেক্সট অ্যানাউন্সমেন্ট বার নিয়ন্ত্রণ করুন
              </p>
            </div>
              {/* Live Preview */}
              <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Eye className="w-4 h-4 text-emerald-400" />
                  <span>হোমপেজ টপ স্লাইড ব্যানার লাইভ প্রিভিউ</span>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-800 text-slate-300">
                  {brandSettings.top_banner_enabled ? 'ব্যানার চালু আছে' : 'ব্যানার বন্ধ রয়েছে'}
                </span>
              </div>
              <div className="bg-slate-100 min-h-[54px] flex items-center justify-center">
                {brandSettings.top_banner_enabled ? (
                  <TopSlideBanner
                    overrideConfig={{
                      enabled: brandSettings.top_banner_enabled,
                      intervalMs: brandSettings.top_banner_interval_ms,
                      slides,
                    }}
                  />
                ) : (
                  <p className="text-xs text-slate-500 py-3 font-medium">
                    ব্যানার বর্তমানে বন্ধ আছে — হোমপেজে দেখাবে না
                  </p>
                )}
              </div>
            </div>

            {/* Banner Global Controls */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-3 cursor-pointer bg-slate-950 border border-slate-800 px-4 py-2.5 rounded-2xl">
                  <input
                    type="checkbox"
                    checked={brandSettings.top_banner_enabled !== false}
                    onChange={(e) =>
                      setBrandSettings((prev) => ({ ...prev, top_banner_enabled: e.target.checked }))
                    }
                    className="w-4 h-4 accent-emerald-500"
                  />
                  <span className="text-xs font-bold text-white">হোমপেজে টপ স্লাইড ব্যানার চালু রাখুন</span>
                </label>

                <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 px-4 py-2 rounded-2xl text-xs">
                  <span className="text-slate-400 font-semibold">স্লাইড পরিবর্তনের সময়:</span>
                  <select
                    value={brandSettings.top_banner_interval_ms || 4500}
                    onChange={(e) =>
                      setBrandSettings((prev) => ({
                        ...prev,
                        top_banner_interval_ms: Number(e.target.value),
                      }))
                    }
                    className="bg-transparent text-emerald-400 font-bold focus:outline-none"
                  >
                    <option value={2500} className="bg-slate-900">২.৫ সেকেন্ড</option>
                    <option value={4500} className="bg-slate-900">৪.৫ সেকেন্ড</option>
                    <option value={6000} className="bg-slate-900">৬ সেকেন্ড</option>
                    <option value={8000} className="bg-slate-900">৮ সেকেন্ড</option>
                    <option value={10000} className="bg-slate-900">১০ সেকেন্ড</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleAddSlide}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold border border-slate-700 flex items-center gap-1.5 transition-colors"
                >
                  <Plus className="w-4 h-4 text-emerald-400" />
                  <span>নতুন স্লাইড যোগ করুন</span>
                </button>

                <button
                  type="button"
                  onClick={handleSaveBanner}
                  disabled={savingBranding}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shadow-lg shadow-emerald-900/40 flex items-center gap-2 transition-all"
                >
                  {savingBranding ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  <span>স্লাইড ব্যানার সেভ ও লাইভ করুন</span>
                </button>
              </div>
            </div>

            {/* Slides Editor List */}
            <div className="space-y-4">
              {slides.length === 0 ? (
                <div className="bg-slate-900 border border-slate-800 rounded-3xl p-10 text-center text-slate-400 text-sm">
                  কোনো স্লাইড নেই। উপরের &ldquo;নতুন স্লাইড যোগ করুন&rdquo; বাটনে চাপ দিন।
                </div>
              ) : (
                slides.map((slide, idx) => (
                  <div
                    key={slide.id || idx}
                    className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
                      <div className="flex items-center gap-3">
                        <span className="px-3 py-1 rounded-full bg-slate-800 text-white font-mono text-xs font-bold">
                          স্লাইড #{idx + 1}
                        </span>
                        <label className="flex items-center gap-2 cursor-pointer text-xs">
                          <input
                            type="checkbox"
                            checked={slide.is_active !== false}
                            onChange={(e) => handleUpdateSlide(idx, { is_active: e.target.checked })}
                            className="w-3.5 h-3.5 accent-emerald-500"
                          />
                          <span className={slide.is_active !== false ? 'text-emerald-400 font-bold' : 'text-slate-500 font-bold'}>
                            {slide.is_active !== false ? 'সক্রিয়' : 'বন্ধ'}
                          </span>
                        </label>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleMoveSlide(idx, -1)}
                          disabled={idx === 0}
                          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-300"
                          title="উপরে নিন"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveSlide(idx, 1)}
                          disabled={idx === slides.length - 1}
                          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-300"
                          title="নিচে নিন"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSlide(idx)}
                          className="p-2 rounded-lg bg-rose-950/60 hover:bg-rose-900 text-rose-400 border border-rose-900/50"
                          title="স্লাইড মুছুন"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 text-xs">
                      <div className="md:col-span-3">
                        <label className="block text-slate-400 font-bold mb-1">ব্যাজ টেক্সট (ছোট ট্যাগ):</label>
                        <input
                          type="text"
                          value={slide.badge}
                          onChange={(e) => handleUpdateSlide(idx, { badge: e.target.value })}
                          placeholder="যেমন: নতুন / অফার"
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white font-semibold"
                        />
                      </div>

                      <div className="md:col-span-9">
                        <label className="block text-slate-400 font-bold mb-1">মূল স্লাইড বার্তা / ঘোষণা:</label>
                        <input
                          type="text"
                          value={slide.title}
                          onChange={(e) => handleUpdateSlide(idx, { title: e.target.value })}
                          placeholder="হোমপেজের একদম উপরে যে লেখাটি স্লাইড হবে..."
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white font-semibold"
                        />
                      </div>

                      <div className="md:col-span-4">
                        <label className="block text-slate-400 font-bold mb-1">বাটন টেক্সট (CTA):</label>
                        <input
                          type="text"
                          value={slide.cta_text}
                          onChange={(e) => handleUpdateSlide(idx, { cta_text: e.target.value })}
                          placeholder="যেমন: এখনই শুরু করুন"
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white"
                        />
                      </div>

                      <div className="md:col-span-5">
                        <label className="block text-slate-400 font-bold mb-1">বাটন লিংক (URL বা রুট):</label>
                        <input
                          type="text"
                          value={slide.cta_link}
                          onChange={(e) => handleUpdateSlide(idx, { cta_link: e.target.value })}
                          placeholder="/signup বা https://..."
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white font-mono"
                        />
                      </div>

                      <div className="md:col-span-3">
                        <label className="block text-slate-400 font-bold mb-1">ব্যানার কালার থিম:</label>
                        <select
                          value={slide.theme}
                          onChange={(e) => handleUpdateSlide(idx, { theme: e.target.value as BannerTheme })}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white font-bold"
                        >
                          <option value="emerald">সবুজ (Emerald)</option>
                          <option value="indigo">নীল (Indigo)</option>
                          <option value="amber">কমলা (Amber)</option>
                          <option value="rose">লালচে (Rose)</option>
                          <option value="slate">ডার্ক (Slate)</option>
                        </select>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
        
        {/* ================= TAB 1: MERCHANTS & STATS ================= */}
        {activeTab === 'merchants' && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 relative overflow-hidden">
                <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-3">
                  <span>মোট মার্চেন্ট</span>
                  <Users className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-3xl font-black text-white">
                  {data?.stats?.total_merchants || 0}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">প্ল্যাটফর্মে নিবন্ধিত মার্চেন্ট</div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 relative overflow-hidden">
                <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-3">
                  <span>সক্রিয় পেইড সাবস্ক্রিপশন</span>
                  <CreditCard className="w-4 h-4 text-amber-400" />
                </div>
                <div className="text-3xl font-black text-amber-400">
                  {data?.stats?.active_subscriptions || 0}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">প্যাকেজ একটিভ রয়েছে</div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 relative overflow-hidden">
                <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-3">
                  <span>৭-দিনের ট্রায়াল ইউজার</span>
                  <Clock className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-3xl font-black text-emerald-400">
                  {data?.stats?.trial_subscriptions || 0}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">ফ্রি ট্রায়াল উপভোগ করছেন</div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 relative overflow-hidden">
                <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-3">
                  <span>মোট ট্রানজেকশন ভলিউম</span>
                  <TrendingUp className="w-4 h-4 text-cyan-400" />
                </div>
                <div className="text-3xl font-black text-cyan-400">
                  ৳{(data?.stats?.total_volume || 0).toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">{data?.stats?.total_orders || 0}টি সফল অর্ডারের যোগফল</div>
              </div>
            </div>

            {/* Filter and Search Bar */}
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="relative w-full md:w-96">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  placeholder="মার্চেন্টের নাম, ইমেইল বা ফোন নম্বর..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
                {(['ALL', 'trial', 'active', 'expired'] as const).map((st) => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                      statusFilter === st
                        ? 'bg-emerald-500 text-slate-950 font-black'
                        : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {st === 'ALL' ? 'সকল' : st === 'trial' ? 'ফ্রি ট্রায়াল' : st === 'active' ? 'সক্রিয়' : 'মেয়াদোত্তীর্ণ'}
                  </button>
                ))}
              </div>
            </div>

            {/* Merchants Table */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
              <div className="p-6 border-b border-slate-800 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <Users className="w-5 h-5 text-emerald-400" />
                    <span>মার্চেন্ট অ্যাকাউন্ট তালিকা ({filteredMerchants.length})</span>
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">প্যাকেজ পরিবর্তন ও মেয়াদ বৃদ্ধির সম্পূর্ণ নিয়ন্ত্রণ</p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider font-semibold border-b border-slate-800">
                    <tr>
                      <th className="px-6 py-4">মার্চেন্ট তথ্য</th>
                      <th className="px-6 py-4">বর্তমান প্যাকেজ</th>
                      <th className="px-6 py-4">সাবস্ক্রিপশন স্ট্যাটাস</th>
                      <th className="px-6 py-4">ট্রায়াল / মেয়াদ</th>
                      <th className="px-6 py-4 text-right">ম্যানেজমেন্ট অ্যাকশন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-medium">
                    {filteredMerchants.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                          কোনো মার্চেন্ট পাওয়া যায়নি।
                        </td>
                      </tr>
                    ) : (
                      filteredMerchants.map((m: any) => {
                        const isExpired = m.subscription_status === 'expired';
                        const isTrial = m.subscription_status === 'trial';
                        const isActive = m.subscription_status === 'active';

                        return (
                          <tr key={m.id} className="hover:bg-slate-800/30 transition-colors">
                            <td className="px-6 py-4">
                              <div className="font-bold text-white text-sm">{m.name}</div>
                              <div className="text-slate-400 font-mono text-[11px]">{m.email}</div>
                              {m.phone && <div className="text-slate-500 text-[11px]">{m.phone}</div>}
                            </td>

                            <td className="px-6 py-4">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 font-bold uppercase text-[10px]">
                                <Sparkles className="w-3 h-3 text-amber-400" />
                                <span>{m.subscription_plan || 'Pro'}</span>
                              </span>
                              <div className="text-[10px] text-slate-500 mt-0.5">
                                {m.billing_cycle === 'yearly' ? 'বাৎসরিক বিলিং' : 'মাসিক বিলিং'}
                              </div>
                            </td>

                            <td className="px-6 py-4">
                              <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                                isActive 
                                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                  : isTrial 
                                  ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                                  : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                              }`}>
                                {isActive ? 'সক্রিয় পেইড' : isTrial ? '৭-দিন ট্রায়াল' : 'মেয়াদ শেষ'}
                              </span>
                            </td>

                            <td className="px-6 py-4 text-slate-300">
                              <div>
                                {isTrial ? (
                                  m.trial_ends_at ? new Date(m.trial_ends_at).toLocaleDateString('bn-BD') : 'চলমান'
                                ) : (
                                  m.subscription_renews_at ? new Date(m.subscription_renews_at).toLocaleDateString('bn-BD') : 'অসীম'
                                )}
                              </div>
                              <div className="text-[10px] text-slate-500">
                                জয়েন: {new Date(m.created_at).toLocaleDateString('bn-BD')}
                              </div>
                            </td>

                            <td className="px-6 py-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => handleQuickExtend(m.id)}
                                  className="px-2.5 py-1.5 rounded-lg bg-emerald-950/60 hover:bg-emerald-900 border border-emerald-800 text-emerald-300 font-bold text-[11px] transition-colors flex items-center gap-1"
                                >
                                  <PlusCircle className="w-3.5 h-3.5" />
                                  <span>+৭ দিন ট্রায়াল</span>
                                </button>

                                <button
                                  onClick={() => {
                                    setSelectedMerchant(m);
                                    setModalPlan(m.subscription_plan || 'pro');
                                    setModalStatus(m.subscription_status || 'active');
                                    setModalBilling(m.billing_cycle || 'monthly');
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-[11px] transition-colors flex items-center gap-1"
                                >
                                  <Edit3 className="w-3.5 h-3.5 text-slate-400" />
                                  <span>প্ল্যান পরিবর্তন</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* ================= TAB 2: PURE IMAGE LOGO SETTINGS ================= */}
        {activeTab === 'branding' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Left: Pure Image Logo Upload Form */}
            <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <ImageIcon className="w-5 h-5 text-emerald-400" />
                  <span>ওয়েবসাইট ইমেজ লোগো পরিবর্তন (Pure Image Logo)</span>
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  এখানে লোগো আপলোড করলে কোনো বাড়তি টেক্সট বা চারকোণা বক্স থাকবে না—সরাসরি প্রফেশনাল ইমেজ লোগো হিসেবে পুরো ওয়েবসাইটের হেডারে দেখাবে।
                </p>
              </div>

              <form onSubmit={handleSaveBranding} className="space-y-6 text-xs">
                
                {/* 1. Primary Logo Upload (Light Background) */}
                <div className="space-y-3 p-5 rounded-2xl bg-slate-950 border border-slate-800">
                  <div className="flex items-center justify-between">
                    <label className="text-slate-200 font-bold text-sm flex items-center gap-2">
                      <Upload className="w-4 h-4 text-emerald-400" />
                      <span>১. মূল ওয়েবসাইটের ইমেজ লোগো (হোয়াইট/লাইট হেডারের জন্য):</span>
                    </label>
                  </div>

                  {/* Drag / Click Upload Area */}
                  <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-700 hover:border-emerald-500 rounded-2xl cursor-pointer bg-slate-900/40 hover:bg-slate-900 transition-all">
                    <Upload className="w-8 h-8 text-emerald-400 mb-2" />
                    <span className="font-bold text-white text-sm">কম্পিউটার থেকে লোগো সিলেক্ট করতে ক্লিক করুন</span>
                    <span className="text-[11px] text-slate-400 mt-1">
                      সমর্থিত ফাইল: PNG (Transparent), SVG, WebP, JPG (সর্বোচ্চ 3MB)
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePrimaryLogoUpload}
                      className="hidden"
                    />
                  </label>

                  <div>
                    <label className="block text-slate-400 font-semibold mb-1">অথবা ইমেজ লোগোর অনলাইন লিংক (URL):</label>
                    <input
                      type="text"
                      placeholder="https://yourdomain.com/logo.png"
                      value={brandSettings.logo_url}
                      onChange={(e) => setBrandSettings(prev => ({ ...prev, logo_url: e.target.value }))}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white font-mono text-xs focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                {/* 2. Dark Logo Upload (Optional) */}
                <div className="space-y-3 p-5 rounded-2xl bg-slate-950 border border-slate-800">
                  <div className="flex items-center justify-between">
                    <label className="text-slate-200 font-bold text-sm flex items-center gap-2">
                      <ImageIcon className="w-4 h-4 text-cyan-400" />
                      <span>২. ডার্ক ব্যাকগ্রাউন্ড লোগো (ড্যাশবোর্ড সাইডবার ও ফুটারের জন্য - অপশনাল):</span>
                    </label>
                  </div>

                  <label className="flex flex-col items-center justify-center p-5 border-2 border-dashed border-slate-800 hover:border-cyan-500 rounded-2xl cursor-pointer bg-slate-900/40 hover:bg-slate-900 transition-all">
                    <Upload className="w-6 h-6 text-cyan-400 mb-1" />
                    <span className="font-bold text-white text-xs">ডার্ক ভার্সন ইমেজ আপলোড (সাদা/আলোকিত টেক্সট লোগো)</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleDarkLogoUpload}
                      className="hidden"
                    />
                  </label>

                  <div>
                    <input
                      type="text"
                      placeholder="https://yourdomain.com/logo-dark.png (খালি রাখলে মূল লোগোই ব্যবহার হবে)"
                      value={brandSettings.logo_dark_url}
                      onChange={(e) => setBrandSettings(prev => ({ ...prev, logo_dark_url: e.target.value }))}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-white font-mono text-xs focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={savingBranding}
                    className="flex-1 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold rounded-2xl shadow-lg shadow-emerald-900/40 transition-all flex items-center justify-center gap-2 text-sm"
                  >
                    {savingBranding ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                    <span>ইমেজ লোগো সেভ ও লাইভ করুন</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleResetBranding}
                    className="px-4 py-3.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-2xl border border-slate-700 transition-all flex items-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>ডিফল্ট</span>
                  </button>
                </div>
              </form>
            </div>

            {/* Right: Live Real-Time Image Logo Previews */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Eye className="w-4 h-4 text-emerald-400" />
                    <span>ইমেজ লোগো লাইভ প্রিভিউ</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">আপনার সাইটের হেডারে যেভাবে দেখাচ্ছে:</p>
                </div>

                {/* Light Navbar Preview */}
                <div className="space-y-2">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    ১. মূল ওয়েবসাইটের লাইট হেডার (Light Header)
                  </span>
                  <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-md flex items-center justify-between">
                    <BrandLogo variant="light" size="md" overrideSettings={brandSettings} />
                    <div className="text-[10px] font-bold px-2 py-1 rounded bg-slate-100 text-slate-600">
                      মেনুবার প্রিভিউ
                    </div>
                  </div>
                </div>

                {/* Dark Sidebar Preview */}
                <div className="space-y-2">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    ২. ডার্ক সাইডবার ও ফুটার (Dark View)
                  </span>
                  <div className="p-6 rounded-2xl bg-slate-950 border border-slate-800 shadow-inner flex items-center justify-between">
                    <BrandLogo variant="dark" size="md" overrideSettings={brandSettings} />
                    <div className="text-[10px] font-bold px-2 py-1 rounded bg-slate-900 text-slate-400">
                      সাইডবার
                    </div>
                  </div>
                </div>

                {/* Mobile Preview */}
                <div className="space-y-2">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    ৩. মোবাইল ও কম্প্যাক্ট ভিউ (Mobile Header)
                  </span>
                  <div className="p-4 rounded-xl bg-white border border-slate-200 flex items-center justify-between">
                    <BrandLogo variant="light" size="sm" overrideSettings={brandSettings} />
                    <span className="text-[10px] text-slate-500 font-mono">📱 Mobile View</span>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-900/40 text-[11px] text-emerald-300">
                  ✨ <strong>পরামর্শ:</strong> সেরা ফলাফলের জন্য Transparent Background (স্বচ্ছ ব্যাকগ্রাউন্ড) যুক্ত PNG বা SVG লোগো ব্যবহার করুন।
                </div>
              </div>
            </div>

          </div>
        )}

        {/* ================= TAB: CONNECTED DEVICES MONITOR ================= */}
        {activeTab === 'devices' && (
          <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
              <div className="p-6 border-b border-slate-800 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <Smartphone className="w-5 h-5 text-cyan-400" />
                    <span>সকল কানেক্টেড অ্যান্ড্রয়েড ডিভাইস ({(data?.devices || []).length})</span>
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">প্রতিটি পেয়ার্ড ফোনের লাইভ স্ট্যাটাস, ব্যাটারি ও অ্যাপ ভার্সন</p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider font-semibold border-b border-slate-800">
                    <tr>
                      <th className="px-6 py-4">ডিভাইসের নাম</th>
                      <th className="px-6 py-4">স্ট্যাটাস</th>
                      <th className="px-6 py-4">ব্যাটারি / নেটওয়ার্ক</th>
                      <th className="px-6 py-4">অ্যাপ ভার্সন</th>
                      <th className="px-6 py-4">সর্বশেষ হার্টবিট</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-medium">
                    {(data?.devices || []).length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                          কোনো ডিভাইস পাওয়া যায়নি।
                        </td>
                      </tr>
                    ) : (
                      (data?.devices || []).map((dev: any) => (
                        <tr key={dev.id} className="hover:bg-slate-800/30 transition-colors">
                          <td className="px-6 py-4">
                            <div className="font-bold text-white text-sm">{dev.device_name || 'Android Sync Phone'}</div>
                            <div className="text-[11px] text-slate-500 font-mono">{dev.brand_id || '-'}</div>
                          </td>
                          <td className="px-6 py-4">
                            {dev.status === 'online' ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                                <Wifi className="w-3 h-3" />
                                <span>অনলাইন</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-800 text-slate-400 border border-slate-700">
                                <WifiOff className="w-3 h-3" />
                                <span>অফলাইন</span>
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-slate-300">
                            <div className="flex items-center gap-2">
                              <BatteryCharging className="w-3.5 h-3.5 text-amber-400" />
                              <span>{dev.battery_level ?? 100}% • {dev.network_type || 'WIFI'}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 font-mono text-emerald-400 font-bold">
                            v{dev.app_version || '2.0.0'}
                          </td>
                          <td className="px-6 py-4 text-slate-400">
                            {dev.last_heartbeat ? new Date(dev.last_heartbeat).toLocaleString('bn-BD') : 'এখনো আসেনি'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB: ADMIN PIN & SECURITY ================= */}
        {activeTab === 'security' && (
          <div className="max-w-xl space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  <span>সুপার অ্যাডমিন পিন কোড ও নিরাপত্তা</span>
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  সুপার অ্যাডমিন প্যানেল পিন কোড দিয়ে লক করা আছে। এখান থেকে আপনার পিন পরিবর্তন করতে পারবেন।
                </p>
              </div>

              <form onSubmit={handleChangeAdminPin} className="space-y-4 text-xs">
                <div>
                  <label className="block text-slate-300 font-bold mb-1.5">বর্তমান পিন কোড:</label>
                  <input
                    type="password"
                    inputMode="numeric"
                    required
                    value={currentPinInput}
                    onChange={(e) => setCurrentPinInput(e.target.value.replace(/\D/g, '').slice(0, 12))}
                    placeholder="বর্তমান পিন"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white font-mono text-sm tracking-widest"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1.5">নতুন পিন কোড (৪–১২ সংখ্যা):</label>
                  <input
                    type="password"
                    inputMode="numeric"
                    required
                    minLength={4}
                    maxLength={12}
                    value={newPinInput}
                    onChange={(e) => setNewPinInput(e.target.value.replace(/\D/g, '').slice(0, 12))}
                    placeholder="নতুন পিন দিন"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white font-mono text-sm tracking-widest"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingPin}
                  className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold rounded-2xl shadow-lg shadow-emerald-900/40 transition-all flex items-center justify-center gap-2"
                >
                  {savingPin ? <RefreshCw className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
                  <span>নতুন পিন সেভ করুন</span>
                </button>
              </form>
            </div>
          </div>
        )}

      </main>
      </div>

      {/* Subscription Plan Modify Modal */}
      {selectedMerchant && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl relative">
            
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-bold text-white">মার্চেন্ট সাবস্ক্রিপশন পরিবর্তন</h3>
                <p className="text-xs text-slate-400">{selectedMerchant.name} ({selectedMerchant.email})</p>
              </div>
              <button
                onClick={() => setSelectedMerchant(null)}
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdateMerchant} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 font-bold mb-1.5">প্যাকেজ নির্বাচন করুন:</label>
                <select
                  value={modalPlan}
                  onChange={(e: any) => setModalPlan(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white font-bold"
                >
                  <option value="starter">Starter (স্টার্টার - ১টি স্টোর)</option>
                  <option value="pro">Pro (প্রো - ৩টি স্টোর ও প্রায়োরিটি)</option>
                  <option value="enterprise">Enterprise (এন্টারপ্রাইজ - আনলিমিটেড)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1.5">সাবস্ক্রিপশন স্ট্যাটাস:</label>
                <select
                  value={modalStatus}
                  onChange={(e: any) => setModalStatus(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white font-bold"
                >
                  <option value="active">Active (সক্রিয় পেইড)</option>
                  <option value="trial">Trial (ফ্রি ট্রায়াল)</option>
                  <option value="expired">Expired (মেয়াদ শেষ)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1.5">বিলিং সাইকেল:</label>
                <select
                  value={modalBilling}
                  onChange={(e: any) => setModalBilling(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white font-bold"
                >
                  <option value="monthly">মাসিক বিলিং</option>
                  <option value="yearly">বাৎসরিক বিলিং (২০% ছাড়)</option>
                </select>
              </div>

              {modalStatus === 'trial' && (
                <div>
                  <label className="block text-slate-400 font-bold mb-1.5">ট্রায়ালের দিন সংখ্যা বাড়ান:</label>
                  <input
                    type="number"
                    value={extendDays}
                    onChange={(e) => setExtendDays(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white font-bold"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={isUpdating}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold rounded-2xl shadow-lg shadow-emerald-900/40 transition-all flex items-center justify-center gap-2 mt-4"
              >
                {isUpdating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                <span>সাবস্ক্রিপশন পরিবর্তন নিশ্চিত করুন</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Change Super Admin PIN Modal */}
      {showPinModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl relative">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <KeyRound className="w-5 h-5 text-amber-400" />
                  <span>সুপার অ্যাডমিন পিন পরিবর্তন</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">৪ থেকে ১২ সংখ্যার নিরাপদ ডিজিট পিন সেট করুন</p>
              </div>
              <button
                onClick={() => setShowPinModal(false)}
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleChangeAdminPin} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 font-bold mb-1.5">বর্তমান পিন কোড:</label>
                <input
                  type="password"
                  inputMode="numeric"
                  required
                  value={currentPinInput}
                  onChange={(e) => setCurrentPinInput(e.target.value.replace(/\D/g, '').slice(0, 12))}
                  placeholder="বর্তমান পিন"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white font-mono text-sm tracking-widest"
                />
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1.5">নতুন পিন কোড (৪–১২ সংখ্যা):</label>
                <input
                  type="password"
                  inputMode="numeric"
                  required
                  minLength={4}
                  maxLength={12}
                  value={newPinInput}
                  onChange={(e) => setNewPinInput(e.target.value.replace(/\D/g, '').slice(0, 12))}
                  placeholder="নতুন পিন দিন"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white font-mono text-sm tracking-widest"
                />
              </div>

              <button
                type="submit"
                disabled={savingPin}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold rounded-2xl shadow-lg shadow-emerald-900/40 transition-all flex items-center justify-center gap-2 mt-2"
              >
                {savingPin ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                <span>নতুন পিন সেভ করুন</span>
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
