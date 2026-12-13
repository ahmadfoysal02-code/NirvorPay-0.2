'use client';

import React, { useState, useEffect } from 'react';
import {
  Smartphone,
  Wifi,
  Battery,
  BatteryCharging,
  Clock,
  Plus,
  QrCode,
  RefreshCw,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  ShieldCheck,
  Cpu,
  Trash2
} from 'lucide-react';
import { Device, RawSms } from '@/lib/types';
import { authFetch } from '@/lib/clientAuth';

export default function DevicesPage() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [smsLogs, setSmsLogs] = useState<RawSms[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPairModal, setShowPairModal] = useState(false);
  const [pairingCode, setPairingCode] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const loadData = async () => {
    try {
      const res = await authFetch('/api/v1/devices?include_sms=true');
      const data = await res.json();
      if (data.success) {
        setDevices(data.devices || []);
        setSmsLogs(data.sms_logs || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleGeneratePairingCode = async () => {
    setIsGenerating(true);
    try {
      const brandRes = await authFetch('/api/v1/brands');
      const brandData = await brandRes.json();
      const firstBrand = brandData.brands?.[0];

      const res = await authFetch('/api/v1/devices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ brand_id: firstBrand?.id || '' })
      });
      const data = await res.json();
      if (data.success) {
        setPairingCode(data.pairing_code);
        setShowPairModal(true);
        loadData();
      }
    } catch (e) {
      alert('কোড তৈরি করা যায়নি');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyCode = () => {
    if (!pairingCode) return;
    navigator.clipboard.writeText(pairingCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleDisconnectDevice = async (device: Device) => {
    if (!window.confirm(`"${device.device_name}" ডিভাইসটি ডিসকানেক্ট করতে চান?`)) {
      return;
    }
    try {
      const res = await authFetch(`/api/v1/devices?id=${device.id}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (json.success) {
        setDevices((prev) => prev.filter((d) => d.id !== device.id));
      } else {
        alert(json.message || 'ডিসকানেক্ট করা যায়নি।');
      }
    } catch {
      alert('সার্ভার এরর।');
    }
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto">

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            কানেক্টেড মোবাইল ফোন ও এসএমএস সিঙ্ক
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            আপনার বিকাশ ও নগদ সিমের ফোনগুলোকে নির্ভর পে এর সাথে যুক্ত রাখুন
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadData}
            className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
            title="রিফ্রেশ করুন"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={handleGeneratePairingCode}
            disabled={isGenerating}
            className="inline-flex items-center gap-2 bg-[#0077FF] hover:bg-[#0062D6] text-white font-bold text-sm px-4 py-2.5 rounded-xl shadow-md shadow-[#0077FF]/25 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>নতুন ফোন যুক্ত করুন</span>
          </button>
        </div>
      </div>

      {/* Shared Architecture Banner */}
      <div className="bg-[#E6F3FF] border border-[#B8DCFF] rounded-2xl p-4 flex items-start gap-3.5 text-[#0B1E3F] text-xs sm:text-sm">
        <ShieldCheck className="w-5 h-5 text-[#0077FF] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <strong className="font-bold text-[#0B1E3F]">একাধিক ওয়েবসাইট, কিন্তু ১টি মাত্র মোবাইল অ্যাপ:</strong>
          <p className="text-[#0B1E3F]/85 text-xs leading-relaxed">
            আপনার বিভিন্ন ক্যাটাগরির একাধিক ই-কমার্স ওয়েবসাইট থাকতে পারে। আপনার ফোনে বিকাশ বা নগদ সিম ভরা থাকলে এই ১টি ফোনেই অ্যাপ ইন্সটল করে রাখুন। কাস্টমার যে ওয়েবসাইট থেকেই অর্ডার করুক না কেন, এসএমএস আসার সাথে সাথে নির্ভর পে সঠিক ওয়েবসাইটের সাথে TrxID ম্যাচ করে দেবে।
          </p>
        </div>
      </div>

      {/* Connected Phones Grid */}
      {devices.length === 0 && !loading ? (
        <div className="bg-white rounded-3xl p-10 border border-dashed border-slate-300 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
            <Smartphone className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">কোনো ডিভাইস কানেক্টেড নেই</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              এই মুহূর্তে কোনো অনলাইন মোবাইল ফোন যুক্ত নেই। আপনার ফোনে নির্ভর পে অ্যাপ খুলে &ldquo;নতুন ফোন যুক্ত করুন&rdquo; বাটনে ক্লিক করে পেয়ার করুন।
            </p>
          </div>
          <button
            type="button"
            onClick={handleGeneratePairingCode}
            disabled={isGenerating}
            className="inline-flex items-center gap-2 bg-[#0077FF] hover:bg-[#0062D6] text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>নতুন ফোন যুক্ত করুন</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {devices.map((device) => {
            const isOnline = device.status === 'online';
            return (
              <div
                key={device.id}
                className={`bg-white rounded-3xl p-6 border shadow-sm relative overflow-hidden transition-all ${isOnline ? 'border-emerald-300 ring-1 ring-emerald-400/20' : 'border-slate-200'
                  }`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-700">
                    <Smartphone className="w-6 h-6" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className={`w-2.5 h-2.5 rounded-full ${isOnline ? 'bg-emerald-500 animate-ping' : 'bg-slate-400'}`}></span>
                    <span className={`text-xs font-bold uppercase tracking-wider ${isOnline ? 'text-emerald-600' : 'text-slate-400'}`}>
                      {isOnline ? 'অনলাইন' : 'অফলাইন'}
                    </span>
                  </div>
                </div>

                <h3 className="font-bold text-base text-slate-900 mb-1">{device.device_name}</h3>
                <p className="text-xs text-slate-500 mb-4">{device.sim_operator || 'সিম ডিটেক্টেড'}</p>

                <div className="bg-slate-50 rounded-2xl p-3.5 space-y-2 border border-slate-100 text-xs">
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="flex items-center gap-1.5">
                      {device.is_charging ? (
                        <BatteryCharging className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Battery className="w-4 h-4 text-slate-500" />
                      )}
                      <span>ব্যাটারি:</span>
                    </span>
                    <span className="font-bold text-slate-900 num-text">{device.battery_level}% {device.is_charging && '(চার্জিং)'}</span>
                  </div>

                  <div className="flex items-center justify-between text-slate-600">
                    <span className="flex items-center gap-1.5">
                      <Wifi className="w-4 h-4 text-slate-500" />
                      <span>নেটওয়ার্ক:</span>
                    </span>
                    <span className="font-semibold text-slate-800">{device.network_type || 'WIFI'}</span>
                  </div>

                  <div className="flex items-center justify-between text-slate-600">
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-slate-500" />
                      <span>সর্বশেষ পিং:</span>
                    </span>
                    <span className="text-[11px] font-medium text-slate-700">
                      {device.last_heartbeat ? new Date(device.last_heartbeat).toLocaleTimeString('bn-BD') : 'অপেক্ষমাণ'}
                    </span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                  <span className="font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    সকল ব্র্যান্ডে সক্রিয়
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDisconnectDevice(device)}
                    className="inline-flex items-center gap-1 text-rose-600 hover:text-rose-700 font-bold hover:bg-rose-50 px-2.5 py-1 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>ডিসকানেক্ট</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Live Incoming SMS Influx Feed */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-lg">ইনকামিং এসএমএস লাইভ স্ট্রিম (SMS Feed)</h3>
              <p className="text-xs text-slate-500">আপনার মোবাইল অ্যাপ থেকে সার্ভারে পৌঁছানো সর্বশেষ এসএমএসসমূহ</p>
            </div>
          </div>
          <span className="text-xs font-bold text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
            স্বয়ংক্রিয় আপডেট
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {smsLogs.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-sm">
              এখনো কোনো পেমেন্ট নোটিফিকেশন/এসএমএস রেকর্ড আসেনি।
            </div>
          ) : (
            smsLogs.map((sms) => (
              <div key={sms.id} className="p-4 sm:p-6 hover:bg-slate-50/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5 max-w-2xl">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs uppercase px-2.5 py-0.5 rounded-md bg-slate-900 text-white font-mono">
                      {sms.sender}
                    </span>
                    {(sms as any).brand_name && (
                      <span className="text-[11px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                        স্টোর: {(sms as any).brand_name}
                      </span>
                    )}
                    <span className="text-xs text-slate-400">
                      {new Date(sms.received_at).toLocaleTimeString('bn-BD')}
                    </span>
                    {sms.is_claimed ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>অর্ডারে ব্যবহৃত (Claimed)</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                        <Clock className="w-3 h-3" />
                        <span>আন-ক্লেইমড (ম্যাচের অপেক্ষায়)</span>
                      </span>
                    )}
                  </div>

                  <p className="text-xs sm:text-sm text-slate-700 font-mono bg-slate-50 p-2 rounded-xl border border-slate-200">
                    {sms.raw_message}
                  </p>
                </div>

                <div className="text-left sm:text-right shrink-0">
                  <div className="text-xs text-slate-400 font-medium">শনাক্তকৃত টাকা ও TrxID</div>
                  <div className="text-base sm:text-lg font-extrabold text-slate-900 num-text">
                    ৳ {Number(sms.amount).toFixed(2)}
                  </div>
                  <div className="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded inline-block mt-1">
                    {sms.trx_id || 'N/A'}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Pairing Code Modal */}
      {showPairModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-6 shadow-2xl border border-slate-200 relative animate-scale-up">

            <div className="text-center space-y-2">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-2">
                <QrCode className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">অ্যান্ড্রয়েড ফোন পেয়ারিং</h3>
              <p className="text-xs text-slate-500">
                আপনার অ্যান্ড্রয়েড ফোনে নির্ভর পে অ্যাপ ওপেন করে নিচের কোডটি লিখুন:
              </p>
            </div>

            {/* 6 Digit Code Box */}
            <div className="bg-slate-900 text-white rounded-2xl p-6 text-center space-y-3">
              <span className="text-xs text-slate-400 uppercase tracking-widest font-mono">৬-সংখ্যার পেয়ারিং কোড</span>
              <div className="text-4xl font-extrabold font-mono tracking-widest text-emerald-400">
                {pairingCode}
              </div>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-white bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700 transition-colors"
              >
                {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCode ? 'কপি হয়েছে' : 'কোড কপি করুন'}</span>
              </button>
            </div>

            <div className="text-xs text-slate-600 space-y-1.5 leading-relaxed bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <p className="font-bold text-slate-800">সহজ নিয়ম:</p>
              <p>১. ফোনে নির্ভর পে APK ইনস্টল করুন।</p>
              <p>২. নোটিফিকেশন অ্যাক্সেস অনুমতি (Notification Access) চালু করুন।</p>
              <p>৩. এই পেয়ারিং কোডটি দিয়ে "কানেক্ট করুন" চাপুন।</p>
            </div>

            <button
              type="button"
              onClick={() => setShowPairModal(false)}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-3 rounded-xl text-sm"
            >
              সম্পন্ন হয়েছে
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
