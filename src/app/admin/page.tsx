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
  Check
} from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';
import { SiteSettings, defaultSiteSettings } from '@/lib/siteSettingsTypes';

export default function SuperAdminPage() {
  const [activeTab, setActiveTab] = useState<'merchants' | 'branding'>('merchants');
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

  // Pure Image Logo Settings State
  const [brandSettings, setBrandSettings] = useState<SiteSettings>(defaultSiteSettings);
  const [savingBranding, setSavingBranding] = useState(false);

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/v1/admin/merchants');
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
      const json = await res.json();
      if (json.success && json.settings) {
        setBrandSettings(json.settings);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchAdminData();
    fetchBrandingData();
  }, []);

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
    setToastMsg({ type: 'success', text: 'ডিফল্ট ইমেজ লোগোতে রিস্টোর করা হয়েছে। সেভ করতে বাটন চাপুন।' });
  };

  const filteredMerchants = (data?.merchants || []).filter((m: any) => {
    const matchesSearch = 
      m.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.phone?.includes(searchQuery);

    if (statusFilter === 'ALL') return matchesSearch;
    return matchesSearch && m.subscription_status === statusFilter;
  });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 selection:bg-emerald-500 selection:text-white">
      
      {/* Top Admin Header */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-40 px-4 sm:px-8 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="group">
              <BrandLogo variant="dark" size="sm" />
            </Link>
            <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              Super Admin
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <button
              onClick={() => { fetchAdminData(); fetchBrandingData(); }}
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors flex items-center gap-1.5 text-xs font-semibold"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">রিফ্রেশ</span>
            </button>

            <Link
              href="/dashboard"
              className="text-xs font-bold px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors flex items-center gap-1.5"
            >
              <span>মার্চেন্ট ড্যাশবোর্ড</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Global Admin Toast */}
      {toastMsg && (
        <div className="max-w-7xl mx-auto px-4 sm:px-8 mt-4">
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

      {/* Admin Tab Switcher */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-6">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          <button
            onClick={() => setActiveTab('merchants')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${
              activeTab === 'merchants'
                ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>মার্চেন্ট ও সাবস্ক্রিপশন</span>
          </button>

          <button
            onClick={() => setActiveTab('branding')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${
              activeTab === 'branding'
                ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <ImageIcon className="w-4 h-4" />
            <span>ইমেজ লোগো সেটিংস</span>
          </button>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-8">
        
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

      </main>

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

    </div>
  );
}
