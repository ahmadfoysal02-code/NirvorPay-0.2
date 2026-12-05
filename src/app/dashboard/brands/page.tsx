'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Store, 
  Copy, 
  Check, 
  Save, 
  Plus, 
  ShieldCheck, 
  Key, 
  Link as LinkIcon, 
  Smartphone,
  Eye,
  EyeOff,
  AlertCircle,
  ExternalLink,
  Trash2,
  CheckCircle2,
  Sparkles,
  Layers,
  Upload,
  Headphones,
  PhoneCall,
  MessageCircle,
  Mail,
  QrCode
} from 'lucide-react';
import { Brand } from '@/lib/types';
import { authFetch } from '@/lib/clientAuth';

export default function BrandsPage() {
  const [brands, setBrands] = useState<(Brand & { order_count?: number; total_volume?: number })[]>([]);
  const [selectedBrand, setSelectedBrand] = useState<(Brand & { order_count?: number; total_volume?: number }) | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showSecret, setShowSecret] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Modal State for New Brand
  const [showNewBrandModal, setShowNewBrandModal] = useState(false);
  const [newBrandName, setNewBrandName] = useState('');
  const [newWebhookUrl, setNewWebhookUrl] = useState('');
  const [newReturnUrl, setNewReturnUrl] = useState('');
  const [newCancelUrl, setNewCancelUrl] = useState('');
  const [copyNumbersFromCurrent, setCopyNumbersFromCurrent] = useState(true);
  const [newBkashNumber, setNewBkashNumber] = useState('');
  const [newBkashType, setNewBkashType] = useState<'personal' | 'merchant'>('personal');
  const [newBkashQr, setNewBkashQr] = useState('');
  const [newNagadNumber, setNewNagadNumber] = useState('');
  const [newNagadType, setNewNagadType] = useState<'personal' | 'merchant'>('personal');
  const [newNagadQr, setNewNagadQr] = useState('');
  const [newRocketNumber, setNewRocketNumber] = useState('');
  const [newRocketQr, setNewRocketQr] = useState('');
  const [newUpayNumber, setNewUpayNumber] = useState('');
  const [newUpayQr, setNewUpayQr] = useState('');
  const [isCreatingBrand, setIsCreatingBrand] = useState(false);
  const [isPreviewingCheckout, setIsPreviewingCheckout] = useState(false);

  // Edit form states for selected brand
  const [name, setName] = useState('');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [returnUrl, setReturnUrl] = useState('');
  const [cancelUrl, setCancelUrl] = useState('');
  const [bkashNumber, setBkashNumber] = useState('');
  const [bkashType, setBkashType] = useState<'personal' | 'merchant'>('personal');
  const [nagadNumber, setNagadNumber] = useState('');
  const [nagadType, setNagadType] = useState<'personal' | 'merchant'>('personal');
  const [rocketNumber, setRocketNumber] = useState('');
  const [upayNumber, setUpayNumber] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [supportPhone, setSupportPhone] = useState('');
  const [supportWhatsapp, setSupportWhatsapp] = useState('');
  const [supportEmail, setSupportEmail] = useState('');
  const [bkashQrUrl, setBkashQrUrl] = useState('');
  const [nagadQrUrl, setNagadQrUrl] = useState('');
  const [rocketQrUrl, setRocketQrUrl] = useState('');
  const [upayQrUrl, setUpayQrUrl] = useState('');
  const [isActive, setIsActive] = useState(true);

  const loadBrands = async (preferredId?: string) => {
    try {
      const res = await authFetch('/api/v1/brands');
      const data = await res.json();
      if (data.success && data.brands.length > 0) {
        setBrands(data.brands);
        const target = preferredId 
          ? data.brands.find((b: any) => b.id === preferredId) || data.brands[0]
          : selectedBrand 
            ? data.brands.find((b: any) => b.id === selectedBrand.id) || data.brands[0]
            : data.brands[0];

        setSelectedBrand(target);
        populateForm(target);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const populateForm = (b: Brand) => {
    setName(b.name || '');
    setWebhookUrl(b.webhook_url || '');
    setReturnUrl(b.return_url || '');
    setCancelUrl(b.cancel_url || '');
    setBkashNumber(b.bkash_number || '');
    setBkashType(b.bkash_type || 'personal');
    setNagadNumber(b.nagad_number || '');
    setNagadType(b.nagad_type || 'personal');
    setRocketNumber(b.rocket_number || '');
    setUpayNumber(b.upay_number || '');
    setLogoUrl(b.logo_url || '');
    setSupportPhone(b.support_phone || '');
    setSupportWhatsapp(b.support_whatsapp || '');
    setSupportEmail(b.support_email || '');
    setBkashQrUrl(b.bkash_qr_url || '');
    setNagadQrUrl(b.nagad_qr_url || '');
    setRocketQrUrl(b.rocket_qr_url || '');
    setUpayQrUrl(b.upay_qr_url || '');
    setIsActive(b.is_active);
  };

  useEffect(() => {
    loadBrands();
  }, []);

  const handleSelectBrand = (brand: Brand & { order_count?: number; total_volume?: number }) => {
    setSelectedBrand(brand);
    populateForm(brand);
    setSaveMsg(null);
    setErrorMsg(null);
  };

  const handleCopy = (text: string, keyName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(keyName);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleBrandLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setErrorMsg('প্রোফাইল পিক / লোগোর সাইজ সর্বোচ্চ ১MB হতে পারবে।');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setLogoUrl(base64);
      setSaveMsg('প্রোফাইল পিক সিলেক্ট হয়েছে — সংরক্ষণ করতে নিচের বাটনে চাপুন।');
    };
    reader.readAsDataURL(file);
  };

  const handleWalletQrUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string) => void,
    label: string
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setErrorMsg(`${label} QR কোডের সাইজ সর্বোচ্চ ১MB হতে পারবে।`);
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setter(base64);
      setSaveMsg(`${label} QR কোড সিলেক্ট হয়েছে — সংরক্ষণ করতে নিচের বাটনে চাপুন।`);
    };
    reader.readAsDataURL(file);
  };

  // Save changes to current selected brand
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBrand) return;
    setSaving(true);
    setSaveMsg(null);
    setErrorMsg(null);

    try {
      const res = await authFetch('/api/v1/brands', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selectedBrand.id,
          name,
          webhook_url: webhookUrl,
          return_url: returnUrl,
          cancel_url: cancelUrl,
          bkash_number: bkashNumber,
          bkash_type: bkashType,
          nagad_number: nagadNumber,
          nagad_type: nagadType,
          rocket_number: rocketNumber,
          upay_number: upayNumber,
          logo_url: logoUrl,
          support_phone: supportPhone,
          support_whatsapp: supportWhatsapp,
          support_email: supportEmail,
          bkash_qr_url: bkashQrUrl,
          nagad_qr_url: nagadQrUrl,
          rocket_qr_url: rocketQrUrl,
          upay_qr_url: upayQrUrl,
          is_active: isActive,
        })
      });
      const data = await res.json();
      if (data.success) {
        setSaveMsg('ব্র্যান্ডের তথ্য ও পেমেন্ট নম্বর সফলভাবে সংরক্ষিত হয়েছে!');
        loadBrands(selectedBrand.id);
      } else {
        setErrorMsg(data.message || 'সংরক্ষণ ব্যর্থ হয়েছে');
      }
    } catch (e) {
      setErrorMsg('সার্ভারে সংযোগে সমস্যা হয়েছে');
    } finally {
      setSaving(false);
    }
  };

  // Create New Brand
  const handleCreateNewBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBrandName.trim()) return;
    setIsCreatingBrand(true);
    setErrorMsg(null);

    try {
      const payload: any = {
        name: newBrandName.trim(),
        webhook_url: newWebhookUrl,
        return_url: newReturnUrl,
        cancel_url: newCancelUrl,
      };

      if (copyNumbersFromCurrent && selectedBrand) {
        payload.bkash_number = selectedBrand.bkash_number;
        payload.bkash_type = selectedBrand.bkash_type;
        payload.bkash_qr_url = selectedBrand.bkash_qr_url;
        payload.nagad_number = selectedBrand.nagad_number;
        payload.nagad_type = selectedBrand.nagad_type;
        payload.nagad_qr_url = selectedBrand.nagad_qr_url;
        payload.rocket_number = selectedBrand.rocket_number;
        payload.rocket_qr_url = selectedBrand.rocket_qr_url;
        payload.upay_number = selectedBrand.upay_number;
        payload.upay_qr_url = selectedBrand.upay_qr_url;
      } else {
        payload.bkash_number = newBkashNumber;
        payload.bkash_type = newBkashType;
        payload.bkash_qr_url = newBkashQr;
        payload.nagad_number = newNagadNumber;
        payload.nagad_type = newNagadType;
        payload.nagad_qr_url = newNagadQr;
        payload.rocket_number = newRocketNumber;
        payload.rocket_qr_url = newRocketQr;
        payload.upay_number = newUpayNumber;
        payload.upay_qr_url = newUpayQr;
      }

      const res = await authFetch('/api/v1/brands', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (data.success) {
        setShowNewBrandModal(false);
        setNewBrandName('');
        setNewWebhookUrl('');
        setNewReturnUrl('');
        setNewCancelUrl('');
        setNewBkashNumber('');
        setNewBkashQr('');
        setNewNagadNumber('');
        setNewNagadQr('');
        setNewRocketNumber('');
        setNewRocketQr('');
        setNewUpayNumber('');
        setNewUpayQr('');
        setSaveMsg(`নতুন ব্র্যান্ড "${data.brand.name}" সফলভাবে যুক্ত হয়েছে!`);
        loadBrands(data.brand.id);
      } else {
        setErrorMsg(data.message || 'ব্র্যান্ড তৈরিতে সমস্যা হয়েছে');
      }
    } catch (e) {
      setErrorMsg('সার্ভার এরর');
    } finally {
      setIsCreatingBrand(false);
    }
  };

  // Delete Brand
  const handleDeleteBrand = async () => {
    if (!selectedBrand) return;
    if (!window.confirm(`আপনি কি নিশ্চিত যে "${selectedBrand.name}" ব্র্যান্ডটি মুছে ফেলতে চান?`)) {
      return;
    }

    try {
      const res = await authFetch(`/api/v1/brands?id=${selectedBrand.id}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (data.success) {
        setSaveMsg(data.message);
        loadBrands();
      } else {
        setErrorMsg(data.message);
      }
    } catch (e) {
      setErrorMsg('মুছে ফেলতে সমস্যা হয়েছে');
    }
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            ব্র্যান্ড ও স্টোর ম্যানেজমেন্ট
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            আপনার যতগুলো ওয়েবসাইট আছে, প্রত্যেকটির জন্য আলাদা ব্র্যান্ড ও API কি তৈরি করুন
          </p>
        </div>

        <button
          onClick={() => setShowNewBrandModal(true)}
          className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm px-4 py-2.5 rounded-xl shadow-md transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>+ নতুন ব্র্যান্ড যোগ করুন</span>
        </button>
      </div>

      {/* Shared Single Phone Architecture Highlight Card */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white p-5 rounded-3xl border border-emerald-800/80 shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0">
            <Smartphone className="w-6 h-6" />
          </div>
          <div>
            <h4 className="font-bold text-sm sm:text-base flex items-center gap-2">
              <span>১টি মাত্র মোবাইল অ্যাপেই সকল ওয়েবসাইটের পেমেন্ট ভেরিফাই হবে</span>
              <span className="text-[10px] bg-emerald-500 text-slate-950 font-extrabold px-2 py-0.5 rounded-full">
                অটোমেটিক
              </span>
            </h4>
            <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
              আপনার ১০টি ওয়েবসাইট থাকলেও আলাদা ১০টি ফোন লাগবে না। আপনার বিকাশ/নগদ সিম থাকা ফোনে নির্ভর পে অ্যাপ ১ বার কানেক্ট করলেই আপনার তৈরি করা সকল ব্র্যান্ডের পেমেন্ট অটোম্যাচ হবে।
            </p>
          </div>
        </div>

        <Link
          href="/dashboard/devices"
          className="text-xs font-bold bg-white/10 hover:bg-white/20 text-emerald-200 border border-white/20 px-3.5 py-2 rounded-xl shrink-0 transition-colors"
        >
          কানেক্টেড ফোন দেখুন &rarr;
        </Link>
      </div>

      {/* Success / Error Messages */}
      {saveMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{saveMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Brands Cards / Selector */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            আপনার সক্রিয় ব্র্যান্ডসমূহ ({brands.length} টি স্টোর)
          </span>
          <span className="text-xs text-slate-400">যেকোনো ব্র্যান্ডে ক্লিক করে কনফিগার করুন</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {brands.map((b) => {
            const isSelected = selectedBrand?.id === b.id;
            return (
              <div
                key={b.id}
                onClick={() => handleSelectBrand(b)}
                className={`p-5 rounded-3xl border text-left transition-all cursor-pointer relative overflow-hidden ${
                  isSelected
                    ? 'bg-white border-emerald-500 ring-2 ring-emerald-500/20 shadow-md'
                    : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-sm'
                }`}
              >
                {isSelected && (
                  <div className="absolute top-0 right-0 bg-emerald-600 text-white text-[10px] font-bold px-3 py-0.5 rounded-bl-xl uppercase tracking-wider">
                    সিলেক্টেড
                  </div>
                )}

                <div className="flex items-center gap-3 mb-3">
                  <div className={`w-10 h-10 rounded-2xl overflow-hidden flex items-center justify-center font-bold text-sm shrink-0 ${
                    isSelected ? 'bg-emerald-600 text-white shadow-sm' : 'bg-slate-100 text-slate-700'
                  }`}>
                    {b.logo_url ? (
                      <img src={b.logo_url} alt={b.name} className="w-full h-full object-cover" />
                    ) : (
                      <Store className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-slate-900 truncate max-w-[170px]">{b.name}</h3>
                    <span className="text-[11px] font-mono text-slate-400 block truncate max-w-[170px]">{b.app_id}</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>মোট অর্ডার: <strong className="text-slate-900 num-text">{b.order_count || 0}</strong></span>
                  <span>সংগ্রহ: <strong className="text-emerald-700 font-bold num-text">৳ {Number(b.total_volume || 0).toLocaleString()}</strong></span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Brand Configuration Settings */}
      {selectedBrand && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pt-2">
          
          {/* Left Column: API Credentials for Selected Brand */}
          <div className="space-y-6">
            <div className="bg-slate-900 text-white rounded-3xl p-6 shadow-xl border border-slate-800 space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                  <Key className="w-4 h-4" />
                  <span>ইন্টিগ্রেশন কী (Credentials)</span>
                </div>
                <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                  {selectedBrand.name}
                </span>
              </div>

              {/* App ID */}
              <div>
                <span className="text-xs text-slate-400 block mb-1 font-mono">App ID (পাবলিক)</span>
                <div className="flex items-center justify-between bg-slate-800 rounded-xl px-3 py-2 border border-slate-700">
                  <span className="font-mono text-xs text-white truncate max-w-[170px]">
                    {selectedBrand.app_id}
                  </span>
                  <button
                    onClick={() => handleCopy(selectedBrand.app_id, 'app_id')}
                    className="text-xs text-emerald-400 hover:text-emerald-300 font-bold ml-2 shrink-0"
                  >
                    {copiedKey === 'app_id' ? 'কপি!' : 'কপি'}
                  </button>
                </div>
              </div>

              {/* Secret Key */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-slate-400 font-mono">Secret Key (গোপনীয়)</span>
                  <button
                    onClick={() => setShowSecret(!showSecret)}
                    className="text-slate-400 hover:text-white"
                  >
                    {showSecret ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
                <div className="flex items-center justify-between bg-slate-800 rounded-xl px-3 py-2 border border-slate-700">
                  <span className="font-mono text-xs text-white truncate max-w-[170px]">
                    {showSecret ? selectedBrand.secret_key : '••••••••••••••••••••••••'}
                  </span>
                  <button
                    onClick={() => handleCopy(selectedBrand.secret_key, 'secret_key')}
                    className="text-xs text-emerald-400 hover:text-emerald-300 font-bold ml-2 shrink-0"
                  >
                    {copiedKey === 'secret_key' ? 'কপি!' : 'কপি'}
                  </button>
                </div>
              </div>

              <div className="pt-2 text-[11px] text-slate-400 leading-relaxed border-t border-slate-800">
                এই ওয়েবসাইটের WooCommerce প্লাগইন অথবা কোডে এই নির্দিষ্ট <strong>App ID</strong> ও <strong>Secret Key</strong> ব্যবহার করুন।
              </div>
            </div>

            {/* Quick Test Checkout Link */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-3">
              <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                <span>টেস্ট পেমেন্ট পেজ</span>
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                এই ব্র্যান্ডের চেকআউট স্ক্রিন কেমন দেখাবে তা এখনই পরীক্ষা করতে পারেন।
              </p>
              <button
                type="button"
                disabled={isPreviewingCheckout}
                onClick={async () => {
                  if (!selectedBrand) return;
                  setIsPreviewingCheckout(true);
                  try {
                    const res = await fetch('/api/v1/checkout/create', {
                      method: 'POST',
                      headers: {
                        'Content-Type': 'application/json',
                        'x-app-id': selectedBrand.app_id,
                        'x-secret-key': selectedBrand.secret_key,
                      },
                      body: JSON.stringify({
                        order_id: 'TEST-' + Math.floor(1000 + Math.random() * 9000),
                        amount: 100,
                        customer_name: 'টেস্ট ক্রেতা',
                        customer_phone: '01700000000',
                      }),
                    });
                    const data = await res.json();
                    if (data.success && data.payment_id) {
                      window.open(`/pay/${data.payment_id}`, '_blank');
                    } else {
                      alert(data.message || 'টেস্ট চেকআউট লিংক তৈরি করা যায়নি।');
                    }
                  } catch {
                    alert('সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে।');
                  } finally {
                    setIsPreviewingCheckout(false);
                  }
                }}
                className="w-full inline-flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold py-2.5 rounded-xl text-xs transition-colors disabled:opacity-50"
              >
                <span>{isPreviewingCheckout ? 'তৈরি হচ্ছে...' : 'চেকআউট প্রিভিউ দেখুন'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Right Column: Edit Brand Settings Form */}
          <div className="lg:col-span-2 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm">
            <form onSubmit={handleSave} className="space-y-6">
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="w-full">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    ব্র্যান্ড বা স্টোরের নাম:
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    required
                  />
                </div>

                <div className="sm:w-44 shrink-0">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    স্ট্যাটাস:
                  </label>
                  <select
                    value={isActive ? 'active' : 'inactive'}
                    onChange={(e) => setIsActive(e.target.value === 'active')}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-900"
                  >
                    <option value="active">সক্রিয় (Active)</option>
                    <option value="inactive">নিষ্ক্রিয় (Inactive)</option>
                  </select>
                </div>
              </div>

              {/* Checkout Profile Pic / Logo */}
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-16 h-16 rounded-full border-2 border-slate-200 bg-white overflow-hidden flex items-center justify-center shrink-0 shadow-xs text-lg font-extrabold text-slate-700">
                      {logoUrl ? (
                        <img src={logoUrl} alt={name || 'Logo'} className="w-full h-full object-cover" />
                      ) : (
                        <span>{(name || 'NP').trim().slice(0, 2).toUpperCase()}</span>
                      )}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">
                        চেকআউট প্রোফাইল পিক / স্টোর লোগো
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        কাস্টমার পেমেন্ট পেজে ঢুকলে এই নাম ও প্রোফাইল ছবিটি দেখাবে (সর্বোচ্চ ১MB)
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors">
                      <Upload className="w-3.5 h-3.5" />
                      <span>ছবি আপলোড</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleBrandLogoUpload}
                        className="hidden"
                      />
                    </label>
                    {logoUrl && (
                      <button
                        type="button"
                        onClick={() => setLogoUrl('')}
                        className="px-3 py-2 rounded-xl bg-white border border-slate-300 hover:bg-rose-50 hover:text-rose-600 text-slate-600 font-bold text-xs transition-colors"
                      >
                        মুছুন
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    অথবা লোগো ইমেজের লিংক (URL):
                  </label>
                  <input
                    type="text"
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    placeholder="https://yourwebsite.com/logo.png"
                    className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* Payment Methods Numbers */}
              <div className="pt-2 border-t border-slate-200">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                    <Smartphone className="w-5 h-5 text-emerald-600" />
                    <span>এই ওয়েবসাইটের পেমেন্ট নম্বরসমূহ</span>
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    (আপনি চাইলে সব ব্র্যান্ডেই একই সিম নম্বর রাখতে পারেন)
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  
                  {/* bKash */}
                  <div className="bg-pink-50/50 p-4 rounded-2xl border border-pink-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-pink-700 uppercase">bKash নম্বর</span>
                      <select
                        value={bkashType}
                        onChange={(e: any) => setBkashType(e.target.value)}
                        className="text-xs bg-white border border-pink-300 rounded-lg px-2 py-1 font-semibold text-pink-900"
                      >
                        <option value="personal">পার্সোনাল</option>
                        <option value="merchant">মার্চেন্ট</option>
                      </select>
                    </div>
                    <input
                      type="text"
                      value={bkashNumber}
                      onChange={(e) => setBkashNumber(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className="w-full bg-white border border-pink-300 rounded-xl px-3 py-2 text-sm font-bold text-slate-900 font-mono"
                    />
                    <div className="pt-2 border-t border-pink-200/70 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-pink-800 flex items-center gap-1">
                          <QrCode className="w-3.5 h-3.5" />
                          <span>bKash QR কোড (ঐচ্ছিক):</span>
                        </span>
                        <div className="flex items-center gap-1.5">
                          <label className="cursor-pointer px-2.5 py-1 rounded-lg bg-pink-600 hover:bg-pink-700 text-white text-[11px] font-bold">
                            আপলোড
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleWalletQrUpload(e, setBkashQrUrl, 'bKash')}
                              className="hidden"
                            />
                          </label>
                          {bkashQrUrl && (
                            <button
                              type="button"
                              onClick={() => setBkashQrUrl('')}
                              className="px-2 py-1 rounded-lg bg-white border border-pink-200 text-rose-600 text-[11px] font-bold"
                            >
                              মুছুন
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {bkashQrUrl && (
                          <img src={bkashQrUrl} alt="bKash QR" className="w-10 h-10 rounded-lg border border-pink-200 bg-white object-contain shrink-0" />
                        )}
                        <input
                          type="text"
                          value={bkashQrUrl}
                          onChange={(e) => setBkashQrUrl(e.target.value)}
                          placeholder="অথবা QR ইমেজের URL দিন..."
                          className="w-full bg-white border border-pink-200 rounded-lg px-2.5 py-1.5 text-[11px] font-mono text-slate-800"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Nagad */}
                  <div className="bg-orange-50/50 p-4 rounded-2xl border border-orange-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-orange-700 uppercase">Nagad নম্বর</span>
                      <select
                        value={nagadType}
                        onChange={(e: any) => setNagadType(e.target.value)}
                        className="text-xs bg-white border border-orange-300 rounded-lg px-2 py-1 font-semibold text-orange-900"
                      >
                        <option value="personal">পার্সোনাল</option>
                        <option value="merchant">মার্চেন্ট</option>
                      </select>
                    </div>
                    <input
                      type="text"
                      value={nagadNumber}
                      onChange={(e) => setNagadNumber(e.target.value)}
                      placeholder="018XXXXXXXX"
                      className="w-full bg-white border border-orange-300 rounded-xl px-3 py-2 text-sm font-bold text-slate-900 font-mono"
                    />
                    <div className="pt-2 border-t border-orange-200/70 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-orange-800 flex items-center gap-1">
                          <QrCode className="w-3.5 h-3.5" />
                          <span>Nagad QR কোড (ঐচ্ছিক):</span>
                        </span>
                        <div className="flex items-center gap-1.5">
                          <label className="cursor-pointer px-2.5 py-1 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-[11px] font-bold">
                            আপলোড
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleWalletQrUpload(e, setNagadQrUrl, 'Nagad')}
                              className="hidden"
                            />
                          </label>
                          {nagadQrUrl && (
                            <button
                              type="button"
                              onClick={() => setNagadQrUrl('')}
                              className="px-2 py-1 rounded-lg bg-white border border-orange-200 text-rose-600 text-[11px] font-bold"
                            >
                              মুছুন
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {nagadQrUrl && (
                          <img src={nagadQrUrl} alt="Nagad QR" className="w-10 h-10 rounded-lg border border-orange-200 bg-white object-contain shrink-0" />
                        )}
                        <input
                          type="text"
                          value={nagadQrUrl}
                          onChange={(e) => setNagadQrUrl(e.target.value)}
                          placeholder="অথবা QR ইমেজের URL দিন..."
                          className="w-full bg-white border border-orange-200 rounded-lg px-2.5 py-1.5 text-[11px] font-mono text-slate-800"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Rocket */}
                  <div className="bg-purple-50/50 p-4 rounded-2xl border border-purple-200 space-y-2">
                    <span className="font-bold text-xs text-purple-700 uppercase block">Rocket নম্বর</span>
                    <input
                      type="text"
                      value={rocketNumber}
                      onChange={(e) => setRocketNumber(e.target.value)}
                      placeholder="019XXXXXXXX"
                      className="w-full bg-white border border-purple-300 rounded-xl px-3 py-2 text-sm font-bold text-slate-900 font-mono"
                    />
                    <div className="pt-2 border-t border-purple-200/70 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-purple-800 flex items-center gap-1">
                          <QrCode className="w-3.5 h-3.5" />
                          <span>Rocket QR কোড (ঐচ্ছিক):</span>
                        </span>
                        <div className="flex items-center gap-1.5">
                          <label className="cursor-pointer px-2.5 py-1 rounded-lg bg-purple-700 hover:bg-purple-800 text-white text-[11px] font-bold">
                            আপলোড
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleWalletQrUpload(e, setRocketQrUrl, 'Rocket')}
                              className="hidden"
                            />
                          </label>
                          {rocketQrUrl && (
                            <button
                              type="button"
                              onClick={() => setRocketQrUrl('')}
                              className="px-2 py-1 rounded-lg bg-white border border-purple-200 text-rose-600 text-[11px] font-bold"
                            >
                              মুছুন
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {rocketQrUrl && (
                          <img src={rocketQrUrl} alt="Rocket QR" className="w-10 h-10 rounded-lg border border-purple-200 bg-white object-contain shrink-0" />
                        )}
                        <input
                          type="text"
                          value={rocketQrUrl}
                          onChange={(e) => setRocketQrUrl(e.target.value)}
                          placeholder="অথবা QR ইমেজের URL দিন..."
                          className="w-full bg-white border border-purple-200 rounded-lg px-2.5 py-1.5 text-[11px] font-mono text-slate-800"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Upay */}
                  <div className="bg-blue-50/50 p-4 rounded-2xl border border-blue-200 space-y-2">
                    <span className="font-bold text-xs text-blue-800 uppercase block">Upay নম্বর</span>
                    <input
                      type="text"
                      value={upayNumber}
                      onChange={(e) => setUpayNumber(e.target.value)}
                      placeholder="016XXXXXXXX"
                      className="w-full bg-white border border-blue-300 rounded-xl px-3 py-2 text-sm font-bold text-slate-900 font-mono"
                    />
                    <div className="pt-2 border-t border-blue-200/70 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-blue-900 flex items-center gap-1">
                          <QrCode className="w-3.5 h-3.5" />
                          <span>Upay QR কোড (ঐচ্ছিক):</span>
                        </span>
                        <div className="flex items-center gap-1.5">
                          <label className="cursor-pointer px-2.5 py-1 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-[11px] font-bold">
                            আপলোড
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleWalletQrUpload(e, setUpayQrUrl, 'Upay')}
                              className="hidden"
                            />
                          </label>
                          {upayQrUrl && (
                            <button
                              type="button"
                              onClick={() => setUpayQrUrl('')}
                              className="px-2 py-1 rounded-lg bg-white border border-blue-200 text-rose-600 text-[11px] font-bold"
                            >
                              মুছুন
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {upayQrUrl && (
                          <img src={upayQrUrl} alt="Upay QR" className="w-10 h-10 rounded-lg border border-blue-200 bg-white object-contain shrink-0" />
                        )}
                        <input
                          type="text"
                          value={upayQrUrl}
                          onChange={(e) => setUpayQrUrl(e.target.value)}
                          placeholder="অথবা QR ইমেজের URL দিন..."
                          className="w-full bg-white border border-blue-200 rounded-lg px-2.5 py-1.5 text-[11px] font-mono text-slate-800"
                        />
                      </div>
                    </div>
                  </div>

                </div>
              </div>

              {/* Merchant Checkout Support Info */}
              <div className="pt-2 border-t border-slate-200 space-y-4">
                <div>
                  <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                    <Headphones className="w-5 h-5 text-emerald-600" />
                    <span>কাস্টমার সাপোর্ট যোগাযোগ তথ্য (চেকআউট পেজের জন্য)</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    পেমেন্ট পেজের &ldquo;সাপোর্ট&rdquo; বাটনে ক্লিক করলে কাস্টমার আপনার এখানে দেওয়া সাপোর্ট নম্বর ও তথ্য দেখতে পাবে।
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                      <PhoneCall className="w-3.5 h-3.5 text-emerald-600" />
                      <span>সাপোর্ট কল নাম্বার:</span>
                    </label>
                    <input
                      type="text"
                      value={supportPhone}
                      onChange={(e) => setSupportPhone(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-mono font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                      <MessageCircle className="w-3.5 h-3.5 text-green-600" />
                      <span>হোয়াটসঅ্যাপ নাম্বার:</span>
                    </label>
                    <input
                      type="text"
                      value={supportWhatsapp}
                      onChange={(e) => setSupportWhatsapp(e.target.value)}
                      placeholder="88017XXXXXXXX"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-mono font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-blue-600" />
                      <span>সাপোর্ট ইমেইল (ঐচ্ছিক):</span>
                    </label>
                    <input
                      type="email"
                      value={supportEmail}
                      onChange={(e) => setSupportEmail(e.target.value)}
                      placeholder="support@yourstore.com"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              </div>

              {/* Redirect & Webhook URLs */}
              <div className="pt-2 border-t border-slate-200 space-y-4">
                <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                  <LinkIcon className="w-5 h-5 text-emerald-600" />
                  <span>ওয়েবহুক ও রিডাইরেক্ট লিংক (এই ওয়েবসাইটের জন্য)</span>
                </h3>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Webhook URL (পেমেন্ট সম্পন্ন হলে সিগন্যাল পাঠানো হবে):
                  </label>
                  <input
                    type="url"
                    value={webhookUrl}
                    onChange={(e) => setWebhookUrl(e.target.value)}
                    placeholder="https://yourwebsite.com/api/webhook"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-xs font-mono text-slate-900 focus:bg-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Return URL (সফল হলে কাস্টমার এখানে যাবে):
                    </label>
                    <input
                      type="url"
                      value={returnUrl}
                      onChange={(e) => setReturnUrl(e.target.value)}
                      placeholder="https://yourwebsite.com/checkout/success"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-xs font-mono text-slate-900 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Cancel URL:
                    </label>
                    <input
                      type="url"
                      value={cancelUrl}
                      onChange={(e) => setCancelUrl(e.target.value)}
                      placeholder="https://yourwebsite.com/checkout/cancel"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-xs font-mono text-slate-900 focus:bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* Save & Delete Buttons */}
              <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-8 py-3.5 rounded-xl shadow-md transition-all"
                >
                  <Save className="w-5 h-5" />
                  <span>{saving ? 'সংরক্ষণ হচ্ছে...' : 'সেটিংস সংরক্ষণ করুন'}</span>
                </button>

                {brands.length > 1 && (
                  <button
                    type="button"
                    onClick={handleDeleteBrand}
                    className="text-xs font-bold text-rose-600 hover:text-rose-700 flex items-center gap-1.5 p-2 rounded-lg hover:bg-rose-50 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>এই ব্র্যান্ড মুছে ফেলুন</span>
                  </button>
                )}
              </div>

            </form>
          </div>

        </div>
      )}

      {/* CREATE NEW BRAND MODAL */}
      {showNewBrandModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-5 shadow-2xl border border-slate-200 relative animate-scale-up my-auto max-h-[92vh] overflow-y-auto">
            
            <div className="text-center space-y-1">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-2">
                <Store className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">নতুন ব্র্যান্ড বা স্টোর যুক্ত করুন</h3>
              <p className="text-xs text-slate-500">
                আপনার দ্বিতীয় বা পরবর্তী ওয়েবসাইটের জন্য এই ব্র্যান্ডটি তৈরি হবে
              </p>
            </div>

            <form onSubmit={handleCreateNewBrand} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  ব্র্যান্ডের নাম (ওয়েবসাইটের নাম):
                </label>
                <input
                  type="text"
                  value={newBrandName}
                  onChange={(e) => setNewBrandName(e.target.value)}
                  placeholder="যেমন: গ্যাজেট বাজ (Gadget Buzz) বা অর্গানিক বিডি"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  রিটার্ন URL (সফল হলে কাস্টমার এখানে যাবে):
                </label>
                <input
                  type="url"
                  value={newReturnUrl}
                  onChange={(e) => setNewReturnUrl(e.target.value)}
                  placeholder="https://mysecondsite.com/checkout/success"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2 text-xs font-mono text-slate-900 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  ওয়েবহুক URL (ঐচ্ছিক):
                </label>
                <input
                  type="url"
                  value={newWebhookUrl}
                  onChange={(e) => setNewWebhookUrl(e.target.value)}
                  placeholder="https://mysecondsite.com/api/webhook"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2 text-xs font-mono text-slate-900 focus:bg-white"
                />
              </div>

              <div className="bg-emerald-50 p-3.5 rounded-2xl border border-emerald-200 flex items-center justify-between text-xs text-emerald-950">
                <span className="font-semibold">বর্তমান ব্র্যান্ডের বিকাশ, নগদ নম্বর ও QR কোড কপি করবেন?</span>
                <input
                  type="checkbox"
                  checked={copyNumbersFromCurrent}
                  onChange={(e) => setCopyNumbersFromCurrent(e.target.checked)}
                  className="w-4 h-4 text-emerald-600 rounded"
                />
              </div>

              {!copyNumbersFromCurrent && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {/* New bKash + QR */}
                  <div className="bg-pink-50/60 p-3 rounded-2xl border border-pink-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-pink-700">bKash নম্বর ও QR</span>
                      <select
                        value={newBkashType}
                        onChange={(e: any) => setNewBkashType(e.target.value)}
                        className="text-[11px] bg-white border border-pink-200 rounded px-1.5 py-0.5 font-semibold text-pink-900"
                      >
                        <option value="personal">পার্সোনাল</option>
                        <option value="merchant">মার্চেন্ট</option>
                      </select>
                    </div>
                    <input
                      type="text"
                      value={newBkashNumber}
                      onChange={(e) => setNewBkashNumber(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className="w-full bg-white border border-pink-200 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900"
                    />
                    <div className="flex items-center gap-1.5">
                      <label className="cursor-pointer px-2.5 py-1.5 rounded-lg bg-pink-600 hover:bg-pink-700 text-white text-[11px] font-bold shrink-0">
                        QR আপলোড
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleWalletQrUpload(e, setNewBkashQr, 'bKash')}
                          className="hidden"
                        />
                      </label>
                      <input
                        type="text"
                        value={newBkashQr}
                        onChange={(e) => setNewBkashQr(e.target.value)}
                        placeholder="অথবা QR লিংক..."
                        className="w-full bg-white border border-pink-200 rounded-lg px-2 py-1.5 text-[11px] font-mono text-slate-800"
                      />
                    </div>
                  </div>

                  {/* New Nagad + QR */}
                  <div className="bg-orange-50/60 p-3 rounded-2xl border border-orange-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-orange-700">Nagad নম্বর ও QR</span>
                      <select
                        value={newNagadType}
                        onChange={(e: any) => setNewNagadType(e.target.value)}
                        className="text-[11px] bg-white border border-orange-200 rounded px-1.5 py-0.5 font-semibold text-orange-900"
                      >
                        <option value="personal">পার্সোনাল</option>
                        <option value="merchant">মার্চেন্ট</option>
                      </select>
                    </div>
                    <input
                      type="text"
                      value={newNagadNumber}
                      onChange={(e) => setNewNagadNumber(e.target.value)}
                      placeholder="018XXXXXXXX"
                      className="w-full bg-white border border-orange-200 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900"
                    />
                    <div className="flex items-center gap-1.5">
                      <label className="cursor-pointer px-2.5 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-[11px] font-bold shrink-0">
                        QR আপলোড
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleWalletQrUpload(e, setNewNagadQr, 'Nagad')}
                          className="hidden"
                        />
                      </label>
                      <input
                        type="text"
                        value={newNagadQr}
                        onChange={(e) => setNewNagadQr(e.target.value)}
                        placeholder="অথবা QR লিংক..."
                        className="w-full bg-white border border-orange-200 rounded-lg px-2 py-1.5 text-[11px] font-mono text-slate-800"
                      />
                    </div>
                  </div>

                  {/* New Rocket + QR */}
                  <div className="bg-purple-50/60 p-3 rounded-2xl border border-purple-200 space-y-2">
                    <span className="font-bold text-xs text-purple-700 block">Rocket নম্বর ও QR</span>
                    <input
                      type="text"
                      value={newRocketNumber}
                      onChange={(e) => setNewRocketNumber(e.target.value)}
                      placeholder="019XXXXXXXX"
                      className="w-full bg-white border border-purple-200 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900"
                    />
                    <div className="flex items-center gap-1.5">
                      <label className="cursor-pointer px-2.5 py-1.5 rounded-lg bg-purple-700 hover:bg-purple-800 text-white text-[11px] font-bold shrink-0">
                        QR আপলোড
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleWalletQrUpload(e, setNewRocketQr, 'Rocket')}
                          className="hidden"
                        />
                      </label>
                      <input
                        type="text"
                        value={newRocketQr}
                        onChange={(e) => setNewRocketQr(e.target.value)}
                        placeholder="অথবা QR লিংক..."
                        className="w-full bg-white border border-purple-200 rounded-lg px-2 py-1.5 text-[11px] font-mono text-slate-800"
                      />
                    </div>
                  </div>

                  {/* New Upay + QR */}
                  <div className="bg-blue-50/60 p-3 rounded-2xl border border-blue-200 space-y-2">
                    <span className="font-bold text-xs text-blue-800 block">Upay নম্বর ও QR</span>
                    <input
                      type="text"
                      value={newUpayNumber}
                      onChange={(e) => setNewUpayNumber(e.target.value)}
                      placeholder="016XXXXXXXX"
                      className="w-full bg-white border border-blue-200 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900"
                    />
                    <div className="flex items-center gap-1.5">
                      <label className="cursor-pointer px-2.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-[11px] font-bold shrink-0">
                        QR আপলোড
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleWalletQrUpload(e, setNewUpayQr, 'Upay')}
                          className="hidden"
                        />
                      </label>
                      <input
                        type="text"
                        value={newUpayQr}
                        onChange={(e) => setNewUpayQr(e.target.value)}
                        placeholder="অথবা QR লিংক..."
                        className="w-full bg-white border border-blue-200 rounded-lg px-2 py-1.5 text-[11px] font-mono text-slate-800"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewBrandModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-100"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={isCreatingBrand}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-all"
                >
                  {isCreatingBrand ? 'তৈরি হচ্ছে...' : 'ব্র্যান্ড তৈরি করুন'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}
