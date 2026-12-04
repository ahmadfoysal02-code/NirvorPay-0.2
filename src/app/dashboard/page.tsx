'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  ArrowDownLeft,
  Wallet,
  CheckCircle2,
  Clock,
  Smartphone,
  Plus,
  ExternalLink,
  RefreshCw,
  Store,
  Sparkles,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';
import { authFetch } from '@/lib/clientAuth';

export default function DashboardOverviewPage() {
  const [metrics, setMetrics] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [devices, setDevices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreatingTest, setIsCreatingTest] = useState(false);

  const fetchData = async () => {
    try {
      const [txRes, devRes] = await Promise.all([
        authFetch('/api/v1/transactions?limit=10'),
        authFetch('/api/v1/devices')
      ]);
      const txData = await txRes.json();
      const devData = await devRes.json();

      if (txData.success) {
        setMetrics(txData.metrics);
        setTransactions(txData.transactions || []);
      }
      if (devData.success) {
        setDevices(devData.devices || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 8000);
    return () => clearInterval(interval);
  }, []);

  const handleCreateTestPayment = async () => {
    setIsCreatingTest(true);
    try {
      const brandRes = await authFetch('/api/v1/brands');
      const brandData = await brandRes.json();
      const firstBrand = brandData.brands?.[0];

      if (!firstBrand) {
        alert('আপনার কোনো সক্রিয় স্টোর বা ব্র্যান্ড নেই। অনুগ্রহ করে প্রথমে একটি ব্র্যান্ড তৈরি করুন।');
        return;
      }

      const res = await fetch('/api/v1/checkout/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-app-id': firstBrand.app_id,
          'x-secret-key': firstBrand.secret_key
        },
        body: JSON.stringify({
          order_id: 'TEST-' + Math.floor(1000 + Math.random() * 9000),
          amount: 250,
          customer_name: 'টেস্ট কাস্টমার',
          customer_phone: '01711223344',
        })
      });
      const data = await res.json();
      if (data.checkout_url) {
        window.open(data.checkout_url, '_blank');
      }
    } catch (e) {
      alert('টেস্ট পেমেন্ট তৈরি করা যায়নি');
    } finally {
      setIsCreatingTest(false);
    }
  };

  const onlinePhone = devices.find(d => d.status === 'online');

  return (
    <div className="space-y-8 max-w-7xl mx-auto">

      {/* Top Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            মার্চেন্ট ড্যাশবোর্ড
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            আপনার বিকাশ, নগদ ও রকেটের রিয়েলটাইম পেমেন্ট অটোমেশন সামারি
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchData}
            className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
            title="রিফ্রেশ করুন"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={handleCreateTestPayment}
            disabled={isCreatingTest}
            className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm px-4 py-2.5 rounded-xl shadow-md shadow-emerald-600/20 transition-all"
          >
            <Sparkles className="w-4 h-4" />
            <span>{isCreatingTest ? 'তৈরি হচ্ছে...' : 'টেস্ট পেমেন্ট লিংক তৈরি'}</span>
          </button>
        </div>
      </div>

      {/* Device Status Alert if Offline */}
      {!onlinePhone && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-sm">কোনো অ্যান্ড্রয়েড ফোন কানেক্টেড নেই!</h4>
              <p className="text-xs text-amber-800">
                স্বয়ংক্রিয় এসএমএস ডিটেক্ট করার জন্য আপনার ফোনে নির্ভর পে অ্যান্ডয়েড অ্যাপ ইনস্টল ও পেয়ার করুন।
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/devices"
            className="text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white px-3.5 py-2 rounded-xl shrink-0"
          >
            ফোন কানেক্ট করুন &rarr;
          </Link>
        </div>
      )}

      {/* 4 Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">

        {/* Card 1: Total Volume */}
        <div className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm space-y-1 sm:space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider truncate">মোট সংগৃহীত</span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
              <Wallet className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-3xl font-extrabold text-slate-900 num-text tracking-tight truncate">
            ৳ {Number(metrics?.totalVolume || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </div>
          <p className="text-[11px] sm:text-xs text-emerald-600 font-semibold flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            <span className="truncate">সরাসরি সিমে</span>
          </p>
        </div>

        {/* Card 2: Today's Volume */}
        <div className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm space-y-1 sm:space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider truncate">আজকের কালেকশন</span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center flex-shrink-0">
              <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-3xl font-extrabold text-slate-900 num-text tracking-tight truncate">
            ৳ {Number(metrics?.todayVolume || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </div>
          <p className="text-[11px] sm:text-xs text-slate-500 truncate">
            আজকে <span className="font-bold text-slate-800 num-text">{metrics?.todayTransactions || 0}</span> টি সম্পন্ন
          </p>
        </div>

        {/* Card 3: Completed Transactions */}
        <div className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm space-y-1 sm:space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider truncate">সফল লেনদেন</span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-3xl font-extrabold text-slate-900 num-text tracking-tight">
            {metrics?.totalTransactions || 0}
          </div>
          <p className="text-[11px] sm:text-xs text-slate-500 truncate">
            পেন্ডিং: <span className="font-bold text-amber-600 num-text">{metrics?.pendingCount || 0}</span> টি
          </p>
        </div>

        {/* Card 4: Connected Devices */}
        <div className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm space-y-1 sm:space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider truncate">সিঙ্ক ফোন</span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center flex-shrink-0">
              <Smartphone className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-1.5 sm:gap-2">
            <span>{metrics?.onlineDevicesCount || 0}</span>
            <span className="text-xs sm:text-sm font-bold text-slate-500">অনলাইন</span>
          </div>
          <p className="text-[11px] sm:text-xs text-slate-500 truncate">
            স্টোর: <span className="font-bold text-slate-800">{metrics?.brandsCount || 1}</span> টি
          </p>
        </div>

      </div>

      {/* Recent Transactions Section */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-base sm:text-lg">সাম্প্রতিক লেনদেনসমূহ</h3>
            <p className="text-[11px] sm:text-xs text-slate-500">কাস্টমারদের সর্বশেষ পেমেন্ট রিকোয়েস্ট ও স্ট্যাটাস</p>
          </div>
          <Link
            href="/dashboard/transactions"
            className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
          >
            <span>সব দেখুন</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Mobile View: Clean Transaction Cards (< sm) */}
        <div className="sm:hidden divide-y divide-slate-100">
          {transactions.length === 0 ? (
            <div className="p-6 text-center text-slate-400 text-xs">
              এখনো কোনো লেনদেন হয়নি।
            </div>
          ) : (
            transactions.map((tx) => (
              <div key={tx.id} className="p-4 space-y-2 hover:bg-slate-50 transition-colors">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-slate-900 text-xs">{tx.order_id}</span>
                  {tx.status === 'COMPLETED' ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>সফল</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                      <Clock className="w-3 h-3" />
                      <span>অপেক্ষমাণ</span>
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium text-slate-900 text-xs">{tx.customer_name || 'Anonymous'}</div>
                    <div className="text-[11px] text-slate-400">{tx.customer_phone || '-'}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-extrabold text-slate-900 text-sm num-text">
                      ৳ {Number(tx.amount).toFixed(2)}
                    </div>
                    <span className="font-bold text-[10px] uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {tx.payment_method || 'bKash'}
                    </span>
                  </div>
                </div>

                {tx.trx_id && (
                  <div className="text-[11px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 inline-block">
                    TrxID: {tx.trx_id}
                  </div>
                )}

                <div className="pt-1 flex justify-end">
                  <Link
                    href={`/pay/${tx.id}`}
                    target="_blank"
                    className="text-[11px] font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
                  >
                    <span>চেকআউট পেজ দেখুন</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop View: Wide Table (>= sm) */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider font-semibold border-b border-slate-200">
              <tr>
                <th className="px-6 py-4">অর্ডার আইডি</th>
                <th className="px-6 py-4">কাস্টমার</th>
                <th className="px-6 py-4">মাধ্যম</th>
                <th className="px-6 py-4">টাকার পরিমাণ</th>
                <th className="px-6 py-4">TrxID</th>
                <th className="px-6 py-4">স্ট্যাটাস</th>
                <th className="px-6 py-4">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-slate-400">
                    এখনো কোনো লেনদেন হয়নি। উপরে টেস্ট পেমেন্ট তৈরি করুন বোতামে চাপুন।
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-6 py-4 font-mono font-bold text-slate-800 text-xs">
                      {tx.order_id}
                    </td>
                    <td className="px-6 py-4 text-slate-700">
                      <div className="font-medium text-slate-900">{tx.customer_name || 'Anonymous'}</div>
                      <div className="text-xs text-slate-400">{tx.customer_phone || '-'}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-bold text-xs uppercase px-2.5 py-1 rounded-md bg-slate-100 text-slate-800">
                        {tx.payment_method || 'bKash'}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-extrabold text-slate-900 num-text">
                      ৳ {Number(tx.amount).toFixed(2)}
                    </td>
                    <td className="px-6 py-4 font-mono text-xs">
                      {tx.trx_id ? (
                        <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-bold">
                          {tx.trx_id}
                        </span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {tx.status === 'COMPLETED' ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>সফল</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                          <Clock className="w-3.5 h-3.5" />
                          <span>অপেক্ষমাণ</span>
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <Link
                        href={`/pay/${tx.id}`}
                        target="_blank"
                        className="text-xs font-bold text-slate-600 hover:text-emerald-600 flex items-center gap-1"
                      >
                        <span>চেকআউট পেজ</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
