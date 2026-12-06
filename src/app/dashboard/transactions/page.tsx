'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Receipt, 
  Search, 
  CheckCircle2, 
  Clock, 
  RefreshCw, 
  ExternalLink, 
  Check, 
  AlertCircle,
  ShieldCheck,
  Edit3
} from 'lucide-react';
import { PaymentRequest } from '@/lib/types';
import { authFetch } from '@/lib/clientAuth';

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<PaymentRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Manual Verification Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedTx, setSelectedTx] = useState<PaymentRequest | null>(null);
  const [manualTrxId, setManualTrxId] = useState('');
  const [manualNote, setManualNote] = useState('');
  const [approving, setApproving] = useState(false);
  const [approvalMsg, setApprovalMsg] = useState<string | null>(null);
  const [canManualApprove, setCanManualApprove] = useState(true);

  const loadTransactions = async () => {
    try {
      const url = filterStatus !== 'ALL' 
        ? `/api/v1/transactions?status=${filterStatus}` 
        : '/api/v1/transactions';
      const res = await authFetch(url);
      const data = await res.json();
      if (data.success) {
        setTransactions(data.transactions || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTransactions();
    authFetch('/api/v1/subscription')
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.feature_keys)) {
          setCanManualApprove(d.feature_keys.includes('manual_trx_approval'));
        }
      })
      .catch(() => {});
  }, [filterStatus]);

  const handleManualApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTx || !manualTrxId.trim()) return;
    setApproving(true);
    setApprovalMsg(null);

    try {
      const res = await authFetch('/api/v1/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          payment_id: selectedTx.id,
          trx_id: manualTrxId.trim().toUpperCase(),
          note: manualNote,
        })
      });
      const data = await res.json();
      if (data.success) {
        setApprovalMsg('পেমেন্ট সফলভাবে ম্যানুয়ালি অ্যাপ্রুভ হয়েছে!');
        setTimeout(() => {
          setModalOpen(false);
          loadTransactions();
        }, 1000);
      } else {
        setApprovalMsg(data.message || 'ব্যর্থ হয়েছে');
      }
    } catch (e) {
      setApprovalMsg('নেটওয়ার্ক সমস্যা');
    } finally {
      setApproving(false);
    }
  };

  // Filtered transactions by search query
  const filtered = transactions.filter((tx) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      tx.order_id?.toLowerCase().includes(q) ||
      tx.trx_id?.toLowerCase().includes(q) ||
      tx.customer_phone?.toLowerCase().includes(q) ||
      tx.customer_name?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            লেনদেন ও ট্রানজেকশন হিস্ট্রি
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            সমস্ত ইনকামিং পেমেন্ট, TrxID রেকর্ড এবং অর্ডার স্ট্যাটাস
          </p>
        </div>

        <button
          onClick={loadTransactions}
          className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 self-start sm:self-auto"
          title="রিফ্রেশ করুন"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3 sm:gap-4">
        {/* Status Pills */}
        <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0 flex-nowrap scrollbar-none">
          {['ALL', 'COMPLETED', 'PENDING'].map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex-shrink-0 ${
                filterStatus === st
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st === 'ALL' ? 'সকল লেনদেন' : st === 'COMPLETED' ? 'সফল (Paid)' : 'অপেক্ষমাণ (Pending)'}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="অর্ডার আইডি, TrxID বা মোবাইল..."
            className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-4 py-2.5 sm:py-2 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      {/* Transactions Section */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Mobile View: Transaction Cards (< sm) */}
        <div className="sm:hidden divide-y divide-slate-100">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              কোনো লেনদেন পাওয়া যায়নি।
            </div>
          ) : (
            filtered.map((tx) => (
              <div key={tx.id} className="p-4 space-y-2.5 hover:bg-slate-50 transition-colors">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-slate-900 text-xs">{tx.order_id}</span>
                  {tx.status === 'COMPLETED' ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>পরিশোধিত</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                      <Clock className="w-3 h-3" />
                      <span>পেন্ডিং</span>
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium text-slate-900 text-xs">{tx.customer_name || 'N/A'}</div>
                    <div className="text-[11px] text-slate-400">{tx.customer_phone || '-'}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-extrabold text-slate-900 text-sm num-text">৳ {Number(tx.amount).toFixed(2)}</div>
                    <span className="font-bold text-[10px] uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {tx.payment_method || 'bKash'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 text-[11px] text-slate-500">
                  <span>{new Date(tx.created_at).toLocaleString('bn-BD')}</span>
                  {tx.trx_id ? (
                    <span className="font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-bold">
                      {tx.trx_id}
                    </span>
                  ) : (
                    <span className="text-slate-400">TrxID নেই</span>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                  <Link
                    href={`/pay/${tx.id}`}
                    target="_blank"
                    className="text-xs font-bold text-slate-600 hover:text-emerald-600 flex items-center gap-1"
                  >
                    <span>চেকআউট পেজ</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>

                  {tx.status !== 'COMPLETED' && (
                    canManualApprove ? (
                      <button
                        onClick={() => {
                          setSelectedTx(tx);
                          setManualTrxId('');
                          setApprovalMsg(null);
                          setModalOpen(true);
                        }}
                        className="text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg border border-emerald-200 flex items-center gap-1"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>ম্যানুয়াল অনুমোদন</span>
                      </button>
                    ) : (
                      <Link
                        href="/dashboard/billing"
                        className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200"
                      >
                        ম্যানুয়াল অ্যাপ্রুভাল • আপগ্রেড
                      </Link>
                    )
                  )}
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
                <th className="px-6 py-4">তারিখ ও সময়</th>
                <th className="px-6 py-4">স্ট্যাটাস</th>
                <th className="px-6 py-4">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-slate-400">
                    কোনো লেনদেন পাওয়া যায়নি।
                  </td>
                </tr>
              ) : (
                filtered.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-6 py-4 font-mono font-bold text-slate-900 text-xs">
                      {tx.order_id}
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-900">{tx.customer_name || 'N/A'}</div>
                      <div className="text-xs text-slate-400">{tx.customer_phone || '-'}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-bold text-xs uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-800">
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
                        <span className="text-slate-400 font-normal">অপেক্ষমাণ</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-500">
                      {new Date(tx.created_at).toLocaleString('bn-BD')}
                    </td>
                    <td className="px-6 py-4">
                      {tx.status === 'COMPLETED' ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>পরিশোধিত</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                          <Clock className="w-3.5 h-3.5" />
                          <span>পেন্ডিং</span>
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 flex items-center gap-3">
                      {tx.status !== 'COMPLETED' && (
                        canManualApprove ? (
                          <button
                            onClick={() => {
                              setSelectedTx(tx);
                              setManualTrxId('');
                              setApprovalMsg(null);
                              setModalOpen(true);
                            }}
                            className="text-xs font-bold text-emerald-600 hover:text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-lg border border-emerald-200 flex items-center gap-1"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>ম্যানুয়াল অনুমোদন</span>
                          </button>
                        ) : (
                          <Link
                            href="/dashboard/billing"
                            className="text-[11px] font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 px-2.5 py-1 rounded-lg border border-amber-200"
                          >
                            লকড • আপগ্রেড করুন
                          </Link>
                        )
                      )}
                      <Link
                        href={`/pay/${tx.id}`}
                        target="_blank"
                        className="text-xs text-slate-400 hover:text-slate-700"
                        title="পেমেন্ট লিংক ওপেন করুন"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manual Approval Modal */}
      {modalOpen && selectedTx && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-6 shadow-2xl border border-slate-200">
            <div>
              <h3 className="text-xl font-bold text-slate-900">ম্যানুয়াল পেমেন্ট অনুমোদন</h3>
              <p className="text-xs text-slate-500 mt-1">
                কোনো কারণে গ্রাহকের এসএমএস সার্ভারে আসতে সমস্যা হলে আপনি নিজে যাচাই করে অর্ডার কনফার্ম করতে পারেন।
              </p>
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">অর্ডার আইডি:</span>
                <span className="font-bold text-slate-900 font-mono">{selectedTx.order_id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">টাকার পরিমাণ:</span>
                <span className="font-extrabold text-slate-900 num-text text-sm">৳ {selectedTx.amount}</span>
              </div>
            </div>

            <form onSubmit={handleManualApprove} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  যাচাইকৃত TrxID:
                </label>
                <input
                  type="text"
                  value={manualTrxId}
                  onChange={(e) => setManualTrxId(e.target.value.toUpperCase())}
                  placeholder="যেমন: BKA12345678"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 font-mono text-sm font-bold text-slate-900 uppercase focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  নোট (ঐচ্ছিক):
                </label>
                <input
                  type="text"
                  value={manualNote}
                  onChange={(e) => setManualNote(e.target.value)}
                  placeholder="যেমন: কাস্টমার সরাসরি কল করে কনফার্ম করেছে"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-xs text-slate-800 focus:bg-white"
                />
              </div>

              {approvalMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                  {approvalMsg}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-100"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={approving}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md"
                >
                  {approving ? 'অ্যাপ্রুভ হচ্ছে...' : 'পেমেন্ট কনফার্ম করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
