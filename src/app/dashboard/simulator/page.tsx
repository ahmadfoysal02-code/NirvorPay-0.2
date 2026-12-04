'use client';

import React, { useState, useEffect } from 'react';
import {
  Terminal,
  Send,
  Sparkles,
  CheckCircle2,
  Copy,
  Check,
  ExternalLink,
  MessageSquare,
  AlertCircle
} from 'lucide-react';
import { PaymentMethodType } from '@/lib/types';
import { authFetch } from '@/lib/clientAuth';

export default function SimulatorPage() {
  const [provider, setProvider] = useState<PaymentMethodType>('bkash');
  const [amount, setAmount] = useState('500');
  const [senderPhone, setSenderPhone] = useState('01711223344');
  const [customTrx, setCustomTrx] = useState('');
  const [targetBrandId, setTargetBrandId] = useState('');
  const [brands, setBrands] = useState<any[]>([]);
  const [simulating, setSimulating] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [copiedTrx, setCopiedTrx] = useState(false);

  useEffect(() => {
    authFetch('/api/v1/brands')
      .then(r => r.json())
      .then(d => {
        if (d.success && d.brands.length > 0) {
          setBrands(d.brands);
          setTargetBrandId(d.brands[0].id);
        }
      }).catch(() => { });
  }, []);

  const handleSimulate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSimulating(true);
    setResult(null);

    try {
      const res = await authFetch('/api/v1/simulator/simulate-sms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brand_id: targetBrandId || undefined,
          provider,
          amount: Number(amount) || 500,
          sender_phone: senderPhone,
          trx_id: customTrx ? customTrx.trim().toUpperCase() : undefined,
        })
      });

      const data = await res.json();
      setResult(data);
    } catch (e) {
      alert('সিমুলেশন ব্যর্থ হয়েছে');
    } finally {
      setSimulating(false);
    }
  };

  const handleCopyTrx = () => {
    if (!result?.generatedTrx) return;
    navigator.clipboard.writeText(result.generatedTrx);
    setCopiedTrx(true);
    setTimeout(() => setCopiedTrx(false), 2000);
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto">

      {/* Top Header */}
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold mb-2">
          <Terminal className="w-3.5 h-3.5" />
          <span>ডেভেলপার ও মার্চেন্ট টেস্টিং টুল</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          লাইভ এসএমএস সিমুলেটর (Live SMS Simulator)
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          বিকাশ বা নগদে সত্যিকারের টাকা খরচ না করেই টেস্ট এসএমএস পাঠিয়ে চেকআউট ভেরিফিকেশন পরীক্ষা করুন
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

        {/* Left Form */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <form onSubmit={handleSimulate} className="space-y-5">

            {/* Target Brand Selector */}
            {brands.length > 0 && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  টার্গেট ব্র্যান্ড বা ওয়েবসাইট:
                </label>
                <select
                  value={targetBrandId}
                  onChange={(e) => setTargetBrandId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-900 focus:bg-white"
                >
                  {brands.map(b => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.app_id})
                    </option>
                  ))}
                </select>
                <span className="text-[11px] text-slate-400 mt-1 block">
                  (১টি ফোন দিয়েই আপনি যেকোনো ব্র্যান্ডের জন্য পেমেন্ট পরীক্ষা করতে পারেন)
                </span>
              </div>
            )}

            {/* Provider Selector */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                পেমেন্ট মাধ্যম বেছে নিন:
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { id: 'bkash', label: 'বিকাশ', color: 'pink' },
                  { id: 'nagad', label: 'নগদ', color: 'orange' },
                  { id: 'rocket', label: 'রকেট', color: 'purple' },
                  { id: 'upay', label: 'উপায়', color: 'blue' },
                ].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setProvider(p.id as PaymentMethodType)}
                    className={`py-2.5 px-3 rounded-xl border text-center text-xs font-bold transition-all ${provider === p.id
                        ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Amount */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                টাকার পরিমাণ (৳):
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold">৳</span>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="500"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-8 pr-4 py-2.5 text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>
            </div>

            {/* Sender Phone */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                সেন্ডার কাস্টমার মোবাইল নম্বর:
              </label>
              <input
                type="text"
                value={senderPhone}
                onChange={(e) => setSenderPhone(e.target.value)}
                placeholder="01711223344"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-mono font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                required
              />
            </div>

            {/* Custom TrxID or Random */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                কাস্টম TrxID (ফাঁকা রাখলে অটোমেটিক জেনারেট হবে):
              </label>
              <input
                type="text"
                value={customTrx}
                onChange={(e) => setCustomTrx(e.target.value.toUpperCase())}
                placeholder="যেমন: BKA998877"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-mono font-bold text-slate-900 uppercase focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <button
              type="submit"
              disabled={simulating}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3.5 px-4 rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span>{simulating ? 'এসএমএস পাঠানো হচ্ছে...' : 'এসএমএস সিমুলেট করুন'}</span>
            </button>
          </form>
        </div>

        {/* Right Output Panel */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-7 shadow-xl border border-slate-800 space-y-5">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
              <MessageSquare className="w-4 h-4" />
              <span>সিমুলেশন আউটপুট</span>
            </div>

            {result ? (
              <div className="space-y-4 animate-fade-in">
                <div className="p-3 bg-emerald-950/60 border border-emerald-800/80 rounded-2xl text-emerald-300 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{result.message}</span>
                </div>

                {/* Generated TrxID Box */}
                <div className="bg-slate-800 p-4 rounded-2xl border border-slate-700 space-y-2">
                  <div className="flex justify-between items-center text-xs text-slate-400">
                    <span>তৈরিকৃত TrxID:</span>
                    <button
                      onClick={handleCopyTrx}
                      className="text-emerald-400 hover:text-emerald-300 font-bold flex items-center gap-1"
                    >
                      {copiedTrx ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedTrx ? 'কপি হয়েছে' : 'কপি করুন'}</span>
                    </button>
                  </div>
                  <div className="text-xl font-mono font-extrabold text-white tracking-widest">
                    {result.generatedTrx}
                  </div>
                  <div className="text-xs text-emerald-400 font-bold">
                    পরিমাণ: ৳ {result.amount}
                  </div>
                </div>

                {/* Raw SMS Box */}
                <div>
                  <span className="text-[11px] text-slate-400 block mb-1 font-mono">সিমুলেটেড এসএমএস টেক্সট:</span>
                  <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 font-mono text-xs text-slate-300 leading-relaxed break-words">
                    {result.rawMessage}
                  </div>
                </div>

                <div className="pt-2 text-xs text-slate-400">
                  💡 এখন যেকোনো সক্রিয় চেকআউট পেজে গিয়ে এই <strong className="text-white font-mono">{result.generatedTrx}</strong> বসালেই পেমেন্ট সাথে সাথে কনফার্ম হয়ে যাবে!
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-slate-500 text-xs space-y-2">
                <Sparkles className="w-8 h-8 mx-auto text-slate-700" />
                <p>বামের ফর্মে তথ্য দিয়ে "এসএমএস সিমুলেট করুন" চাপলে এখানে ফলাফল দেখতে পাবেন।</p>
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
