'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  BookOpen, 
  Code2, 
  Copy, 
  Check, 
  Terminal, 
  Download, 
  ShieldCheck, 
  Globe, 
  Key,
  ExternalLink,
  Play,
  RefreshCw,
  Layers,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Cpu,
  FileCode2,
  Server
} from 'lucide-react';

export default function DocsContent() {
  const [activeCodeTab, setActiveCodeTab] = useState<'curl' | 'nodejs' | 'php' | 'laravel' | 'python'>('curl');
  const [activeSection, setActiveSection] = useState<'overview' | 'api' | 'webhook' | 'woocommerce' | 'playground' | 'errors'>('overview');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Playground state
  const [sandboxAmount, setSandboxAmount] = useState('250');
  const [sandboxOrderId, setSandboxOrderId] = useState('ORD-' + Math.floor(1000 + Math.random() * 9000));
  const [sandboxCustomer, setSandboxCustomer] = useState('আসিফ করিম');
  const [sandboxPhone, setSandboxPhone] = useState('01711223344');
  const [sandboxLoading, setSandboxLoading] = useState(false);
  const [sandboxResponse, setSandboxResponse] = useState<any>(null);

  // Webhook Signature calculator state
  const [whSecret, setWhSecret] = useState('sec_live_nirvor123456789');
  const [whPayload, setWhPayload] = useState('{"event":"payment.completed","order_id":"ORD-1092","amount":750,"trx_id":"BKA89421A"}');
  const [whCalculatedSig, setWhCalculatedSig] = useState<string | null>(null);

  const handleCopy = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleRunSandbox = async () => {
    setSandboxLoading(true);
    setSandboxResponse(null);
    try {
      const res = await fetch('/api/v1/checkout/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-app-id': 'brand_live_demo',
          'x-secret-key': 'sec_live_nirvor123456789'
        },
        body: JSON.stringify({
          order_id: sandboxOrderId,
          amount: Number(sandboxAmount) || 250,
          customer_name: sandboxCustomer,
          customer_phone: sandboxPhone,
          redirect_url: 'https://nirvorpay.xyz/dashboard/docs?payment_status=success',
          cancel_url: 'https://nirvorpay.xyz/dashboard/docs?payment_status=cancelled'
        })
      });
      const data = await res.json();
      setSandboxResponse({
        status: res.status,
        statusText: res.statusText,
        data
      });
    } catch (e: any) {
      setSandboxResponse({
        status: 500,
        statusText: 'Network Error',
        data: { error: e.message }
      });
    } finally {
      setSandboxLoading(false);
    }
  };

  const calculateHmac = async () => {
    try {
      const enc = new TextEncoder();
      const keyData = enc.encode(whSecret);
      const msgData = enc.encode(whPayload);
      const cryptoKey = await window.crypto.subtle.importKey(
        'raw',
        keyData,
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
      );
      const signature = await window.crypto.subtle.sign('HMAC', cryptoKey, msgData);
      const hashArray = Array.from(new Uint8Array(signature));
      const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
      setWhCalculatedSig(hashHex);
    } catch (e) {
      setWhCalculatedSig('Error generating HMAC');
    }
  };

  // Code Snippets
  const codeSnippets = {
    curl: `curl -X POST https://nirvorpay.xyz/api/v1/checkout/create \\
  -H "Content-Type: application/json" \\
  -H "x-app-id: brand_live_demo" \\
  -H "x-secret-key: sec_live_nirvor123456789" \\
  -d '{
    "order_id": "ORD-9841",
    "amount": 750,
    "customer_name": "তানভীর আহমেদ",
    "customer_phone": "01711223344",
    "customer_email": "tanvir@example.com",
    "redirect_url": "https://mystore.com/order-received",
    "cancel_url": "https://mystore.com/cart"
  }'`,

    nodejs: `// Node.js (Fetch API / Axios)
const createPayment = async () => {
  const response = await fetch('https://nirvorpay.xyz/api/v1/checkout/create', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-app-id': 'brand_live_demo',
      'x-secret-key': 'sec_live_nirvor123456789'
    },
    body: JSON.stringify({
      order_id: 'ORD-9841',
      amount: 750,
      customer_name: 'তানভীর আহমেদ',
      customer_phone: '01711223344',
      redirect_url: 'https://mystore.com/order-received',
      cancel_url: 'https://mystore.com/cart'
    })
  });

  const result = await response.json();
  if (result.success) {
    // কাস্টমারকে পেমেন্ট পেজে রিডাইরেক্ট করুন
    window.location.href = result.checkout_url;
  }
};`,

    php: `<?php
// Native PHP cURL Example
$apiEndpoint = 'https://nirvorpay.xyz/api/v1/checkout/create';
$appId       = 'brand_live_demo';
$secretKey   = 'sec_live_nirvor123456789';

$payload = [
    'order_id'       => 'ORD-9841',
    'amount'         => 750,
    'customer_name'  => 'তানভীর আহমেদ',
    'customer_phone' => '01711223344',
    'redirect_url'   => 'https://mystore.com/order-received',
    'cancel_url'     => 'https://mystore.com/cart'
];

$ch = curl_init($apiEndpoint);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($payload));
curl_setopt($ch, CURLOPT_HTTPHEADER, [
    'Content-Type: application/json',
    'x-app-id: ' . $appId,
    'x-secret-key: ' . $secretKey
]);

$response = curl_exec($ch);
curl_close($ch);

$data = json_decode($response, true);
if (!empty($data['checkout_url'])) {
    header('Location: ' . $data['checkout_url']);
    exit;
}`,

    laravel: `<?php
namespace App\\Http\\Controllers;

use Illuminate\\Http\\Request;
use Illuminate\\Support\\Facades\\Http;

class PaymentController extends Controller
{
    public function initiatePayment(Request $request)
    {
        $response = Http::withHeaders([
            'x-app-id'     => config('services.nirvor.app_id'),
            'x-secret-key' => config('services.nirvor.secret_key'),
            'Content-Type' => 'application/json'
        ])->post('https://nirvorpay.xyz/api/v1/checkout/create', [
            'order_id'       => 'ORD-' . $request->order_id,
            'amount'         => $request->amount,
            'customer_name'  => $request->user()->name,
            'customer_phone' => $request->user()->phone,
            'redirect_url'   => route('payment.callback'),
            'cancel_url'     => route('cart.index'),
        ]);

        if ($response->successful() && isset($response['checkout_url'])) {
            return redirect($response['checkout_url']);
        }

        return back()->with('error', 'পেমেন্ট গেটওয়েতে সংযোগ করতে সমস্যা হয়েছে।');
    }

    public function handleWebhook(Request $request)
    {
        $signature = $request->header('X-Nirvor-Signature');
        $rawPayload = $request->getContent();
        $secret = config('services.nirvor.secret_key');

        $computedSignature = hash_hmac('sha256', $rawPayload, $secret);
        if (!hash_equals($computedSignature, $signature)) {
            return response()->json(['message' => 'Invalid signature'], 401);
        }

        $data = $request->all();
        if ($data['event'] === 'payment.completed') {
            // আপনার ডাটাবেসে অর্ডারকে Paid মার্ক করুন
            // Order::where('order_id', $data['order_id'])->update(['status' => 'paid', 'trx_id' => $data['trx_id']]);
        }

        return response()->json(['success' => true]);
    }
}`,

    python: `# Python 3 (Requests)
import requests

url = "https://nirvorpay.xyz/api/v1/checkout/create"
headers = {
    "Content-Type": "application/json",
    "x-app-id": "brand_live_demo",
    "x-secret-key": "sec_live_nirvor123456789"
}
payload = {
    "order_id": "ORD-9841",
    "amount": 750,
    "customer_name": "তানভীর আহমেদ",
    "customer_phone": "01711223344",
    "redirect_url": "https://mystore.com/order-received"
}

response = requests.post(url, json=payload, headers=headers)
data = response.json()

if data.get("success"):
    print("Redirect customer to:", data.get("checkout_url"))
else:
    print("Error:", data.get("message"))`
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      
      {/* Top Banner Header */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 text-white rounded-3xl p-8 border border-slate-800 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-64 h-64 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none"></div>

        <div className="relative z-10 max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold border border-emerald-500/30">
            <Code2 className="w-3.5 h-3.5" />
            <span>Nirvor Pay REST API v1.0 • Developer Hub</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            ডেভেলপার ডকুমেন্টেশন ও ইন্টিগ্রেশন গাইড
          </h1>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            যেকোনো ই-কমার্স ওয়েবসাইট, মোবাইল অ্যাপ্লিকেশন, ওয়ার্ডপ্রেস WooCommerce বা কাস্টম ব্যাকএন্ডে (PHP, Node.js, Python, Laravel) নির্ভর পে পেমেন্ট গেটওয়ে ইন্টিগ্রেট করার সম্পূর্ণ রেফারেন্স।
          </p>
        </div>

        {/* Quick Nav Pills */}
        <div className="flex flex-wrap gap-2 pt-6 mt-6 border-t border-slate-700/60">
          {[
            { id: 'overview', label: 'আর্কিটেকচার ফ্লো' },
            { id: 'api', label: 'API স্পেসিফিকেশন' },
            { id: 'playground', label: 'লাইভ API স্যান্ডবক্স' },
            { id: 'webhook', label: 'সিকিউর ওয়েবহুক (HMAC)' },
            { id: 'woocommerce', label: 'WooCommerce প্লাগইন' },
            { id: 'errors', label: 'এরর কোডস ও স্ট্যাটাস' },
          ].map((sec) => (
            <button
              key={sec.id}
              onClick={() => setActiveSection(sec.id as any)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeSection === sec.id
                  ? 'bg-emerald-500 text-slate-950 shadow-md'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white'
              }`}
            >
              {sec.label}
            </button>
          ))}
        </div>
      </div>

      {/* SECTION 1: ARCHITECTURE LIFECYCLE FLOW */}
      {activeSection === 'overview' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-5 h-5 text-emerald-600" />
              <span>পেমেন্ট গেটওয়ের সম্পূর্ণ লাইফসাইকেল (Integration Flow)</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-2">
                <span className="w-7 h-7 rounded-lg bg-emerald-600 text-white font-bold text-xs flex items-center justify-center">১</span>
                <h4 className="font-bold text-sm text-slate-900">ইনিশিয়েট রিকোয়েস্ট</h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  আপনার ওয়েবসাইট ব্যাকএন্ড থেকে <code className="bg-white px-1.5 py-0.5 rounded font-mono text-[11px]">POST /api/v1/checkout/create</code> এপিআই কল করে ইউনিক <code className="font-mono text-[11px]">checkout_url</code> তৈরি করে।
                </p>
              </div>

              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-2">
                <span className="w-7 h-7 rounded-lg bg-teal-600 text-white font-bold text-xs flex items-center justify-center">২</span>
                <h4 className="font-bold text-sm text-slate-900">কাস্টমার চেকআউট</h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  কাস্টমার নির্ভর পে পেজে গিয়ে বিকাশ/নগদে টাকা পাঠিয়ে ফিরতি মেসেজের TrxID লিখে "ভেরিফাই করুন" চাপেন।
                </p>
              </div>

              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-2">
                <span className="w-7 h-7 rounded-lg bg-indigo-600 text-white font-bold text-xs flex items-center justify-center">৩</span>
                <h4 className="font-bold text-sm text-slate-900">অ্যাপ সিঙ্ক ও ম্যাচিং</h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  আপনার ফোনে আসা এসএমএসটি নির্ভর পে অ্যাপ ব্যাকগ্রাউন্ডে ইনস্ট্যান্ট সিঙ্ক করে TrxID ও টাকার পরিমাণ ম্যাচ করে।
                </p>
              </div>

              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-2">
                <span className="w-7 h-7 rounded-lg bg-slate-900 text-white font-bold text-xs flex items-center justify-center">৪</span>
                <h4 className="font-bold text-sm text-slate-900">স্বয়ংক্রিয় ওয়েবহুক</h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  ম্যাচ সফল হলে নির্ভর পে সার্ভার আপনার <code className="bg-white px-1.5 py-0.5 rounded font-mono text-[11px]">webhook_url</code> এ HMAC সাইন্ড সিগন্যাল পাঠিয়ে অর্ডার কনফার্ম করে।
                </p>
              </div>
            </div>

            {/* Base URL Box */}
            <div className="bg-slate-900 text-white rounded-2xl p-5 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs text-slate-400 font-mono uppercase tracking-wider block">API Base URL</span>
                <span className="text-emerald-400 font-mono font-bold text-base sm:text-lg">
                  http://localhost:3000/api/v1
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-xs text-slate-300 font-mono">
                  Content-Type: application/json
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: API SPECIFICATIONS */}
      {activeSection === 'api' && (
        <div className="space-y-6">
          
          {/* Endpoint 1: Create Checkout */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-mono font-extrabold text-xs">
                POST
              </span>
              <span className="font-mono text-base font-bold text-slate-900">
                /api/v1/checkout/create
              </span>
              <span className="text-xs text-slate-500 font-semibold bg-slate-100 px-2.5 py-0.5 rounded-full">
                পেমেন্ট সেশন তৈরি করুন
              </span>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              এই এন্ডপয়েন্টে রিকোয়েস্ট পাঠিয়ে আপনি কাস্টমারের জন্য একটি নিরাপদ ও ইউনিক চেকআউট সেশন তৈরি করবেন। রেসপন্স হিসেবে একটি <code className="font-mono text-emerald-700 font-bold">checkout_url</code> পাবেন, যেখানে কাস্টমারকে রিডাইরেক্ট করতে হবে।
            </p>

            {/* Headers Table */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">রিকোয়েস্ট হেডার (Headers):</h4>
              <div className="border border-slate-200 rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-2.5">Header Name</th>
                      <th className="px-4 py-2.5">Type</th>
                      <th className="px-4 py-2.5">Requirement</th>
                      <th className="px-4 py-2.5">বর্ণনা</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono">
                    <tr>
                      <td className="px-4 py-2.5 font-bold text-slate-900">x-app-id</td>
                      <td className="px-4 py-2.5 text-slate-500">string</td>
                      <td className="px-4 py-2.5 text-rose-600 font-bold">Required</td>
                      <td className="px-4 py-2.5 font-sans text-slate-600">আপনার ব্র্যান্ডের পাবলিক App ID</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-bold text-slate-900">x-secret-key</td>
                      <td className="px-4 py-2.5 text-slate-500">string</td>
                      <td className="px-4 py-2.5 text-rose-600 font-bold">Required</td>
                      <td className="px-4 py-2.5 font-sans text-slate-600">আপনার ব্র্যান্ডের গোপনীয় Secret Key</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-bold text-slate-900">Content-Type</td>
                      <td className="px-4 py-2.5 text-slate-500">string</td>
                      <td className="px-4 py-2.5 text-rose-600 font-bold">Required</td>
                      <td className="px-4 py-2.5 text-slate-600">application/json</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Request Body Table */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">রিকোয়েস্ট বডি প্যারামিটার (JSON Payload):</h4>
              <div className="border border-slate-200 rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-2.5">Field</th>
                      <th className="px-4 py-2.5">Type</th>
                      <th className="px-4 py-2.5">Required</th>
                      <th className="px-4 py-2.5">বর্ণনা</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono">
                    <tr>
                      <td className="px-4 py-2.5 font-bold text-slate-900">order_id</td>
                      <td className="px-4 py-2.5 text-slate-500">string</td>
                      <td className="px-4 py-2.5 text-rose-600 font-bold">হ্যাঁ</td>
                      <td className="px-4 py-2.5 font-sans text-slate-600">আপনার ই-কমার্স সিস্টেমের ইউনিক অর্ডার আইডি (যেমন: ORD-1029)</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-bold text-slate-900">amount</td>
                      <td className="px-4 py-2.5 text-slate-500">number</td>
                      <td className="px-4 py-2.5 text-rose-600 font-bold">হ্যাঁ</td>
                      <td className="px-4 py-2.5 font-sans text-slate-600">টাকার মোট পরিমাণ (যেমন: 750)</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-bold text-slate-900">customer_name</td>
                      <td className="px-4 py-2.5 text-slate-500">string</td>
                      <td className="px-4 py-2.5 text-slate-400">ঐচ্ছিক</td>
                      <td className="px-4 py-2.5 font-sans text-slate-600">গ্রাহকের পূর্ণ নাম</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-bold text-slate-900">customer_phone</td>
                      <td className="px-4 py-2.5 text-slate-500">string</td>
                      <td className="px-4 py-2.5 text-slate-400">ঐচ্ছিক</td>
                      <td className="px-4 py-2.5 font-sans text-slate-600">গ্রাহকের মোবাইল নম্বর</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-bold text-slate-900">redirect_url</td>
                      <td className="px-4 py-2.5 text-slate-500">string</td>
                      <td className="px-4 py-2.5 text-slate-400">ঐচ্ছিক</td>
                      <td className="px-4 py-2.5 font-sans text-slate-600">পেমেন্ট সফল হলে গ্রাহক যেখানে ফিরে যাবে</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-bold text-slate-900">cancel_url</td>
                      <td className="px-4 py-2.5 text-slate-500">string</td>
                      <td className="px-4 py-2.5 text-slate-400">ঐচ্ছিক</td>
                      <td className="px-4 py-2.5 font-sans text-slate-600">পেমেন্ট বাতিল করলে যেখানে যাবে</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Response Example */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">সফল রেসপন্স (HTTP 200 OK):</h4>
              <pre className="bg-slate-950 text-emerald-400 p-4 rounded-2xl text-xs font-mono overflow-x-auto leading-relaxed">
{`{
  "success": true,
  "payment_id": "pay_9f81a720dc4a",
  "order_id": "ORD-9841",
  "amount": 750,
  "currency": "BDT",
  "checkout_url": "https://nirvorpay.xyz/pay/pay_9f81a720dc4a",
  "expires_at": "2026-11-20T13:40:00.000Z"
}`}
              </pre>
            </div>
          </div>

          {/* Endpoint 2: Check Status */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="px-3 py-1 rounded-lg bg-blue-600 text-white font-mono font-extrabold text-xs">
                GET
              </span>
              <span className="font-mono text-base font-bold text-slate-900">
                /api/v1/checkout/:paymentId
              </span>
              <span className="text-xs text-slate-500 font-semibold bg-slate-100 px-2.5 py-0.5 rounded-full">
                পেমেন্টের বর্তমান অবস্থা জানুন
              </span>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              যেকোনো সময় পেমেন্টের আইডি দিয়ে অর্ডারটি <code className="font-mono text-xs font-bold text-slate-800">PENDING</code>, <code className="font-mono text-xs font-bold text-emerald-700">COMPLETED</code>, নাকি <code className="font-mono text-xs font-bold text-rose-700">EXPIRED</code> তা চেক করতে পারবেন।
            </p>
          </div>

        </div>
      )}

      {/* SECTION 3: INTERACTIVE SANDBOX / PLAYGROUND */}
      {activeSection === 'playground' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          <div className="lg:col-span-6 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5">
            <div>
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Play className="w-5 h-5 text-emerald-600" />
                <span>সরাসরি টেস্ট API কল করুন (Sandbox)</span>
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                নিচের ফর্মে তথ্য পরিবর্তন করে সরাসরি এপিআই টেস্ট করুন
              </p>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">অর্ডার আইডি:</label>
                <input
                  type="text"
                  value={sandboxOrderId}
                  onChange={(e) => setSandboxOrderId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 font-mono font-bold text-slate-900"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">টাকার পরিমাণ (৳):</label>
                <input
                  type="number"
                  value={sandboxAmount}
                  onChange={(e) => setSandboxAmount(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 font-bold text-slate-900 text-sm"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">কাস্টমার নাম:</label>
                <input
                  type="text"
                  value={sandboxCustomer}
                  onChange={(e) => setSandboxCustomer(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-slate-900"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">কাস্টমার ফোন:</label>
                <input
                  type="text"
                  value={sandboxPhone}
                  onChange={(e) => setSandboxPhone(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 font-mono text-slate-900"
                />
              </div>

              <button
                type="button"
                onClick={handleRunSandbox}
                disabled={sandboxLoading}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-4 rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
              >
                {sandboxLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>কল পাঠানো হচ্ছে...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    <span>API রিকোয়েস্ট পাঠান</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Sandbox Response Output */}
          <div className="lg:col-span-6 bg-slate-900 text-white rounded-3xl p-6 sm:p-7 border border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-slate-400 uppercase tracking-wider">সার্ভার রেসপন্স (Response)</span>
              {sandboxResponse && (
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-mono font-bold ${
                  sandboxResponse.status === 200 ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-rose-500/20 text-rose-400'
                }`}>
                  HTTP {sandboxResponse.status} {sandboxResponse.statusText}
                </span>
              )}
            </div>

            {sandboxResponse ? (
              <div className="space-y-4">
                <pre className="bg-slate-950 p-4 rounded-2xl text-xs font-mono text-emerald-400 overflow-x-auto leading-relaxed border border-slate-800">
                  {JSON.stringify(sandboxResponse.data, null, 2)}
                </pre>

                {sandboxResponse.data?.checkout_url && (
                  <div className="bg-emerald-950/60 p-4 rounded-2xl border border-emerald-800/80 space-y-2">
                    <span className="text-xs text-emerald-300 font-semibold block">তৈরিকৃত টেস্ট চেকআউট লিংক:</span>
                    <a
                      href={sandboxResponse.data.checkout_url}
                      target="_blank"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 rounded-xl transition-all shadow-sm"
                    >
                      <span>ব্রাউজারে চেকআউট পেজ ওপেন করুন</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}
              </div>
            ) : (
              <div className="py-16 text-center text-slate-500 text-xs">
                বামের ফর্মে তথ্য দিয়ে "API রিকোয়েস্ট পাঠান" চাপলে এখানে লাইভ রেসপন্স দেখতে পাবেন।
              </div>
            )}
          </div>

        </div>
      )}

      {/* SECTION 4: WEBHOOK & HMAC SECURITY */}
      {activeSection === 'webhook' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              <span>ওয়েবহুক নিরাপত্তা ও HMAC-SHA256 সিগনেচার ভেরিফিকেশন</span>
            </h2>

            <p className="text-sm text-slate-600 leading-relaxed">
              পেমেন্ট সফল হওয়ার সাথে সাথেই নির্ভর পে আপনার কনফিগার করা <strong>Webhook URL</strong> এ একটি ব্যাকগ্রাউন্ড POST রিকোয়েস্ট পাঠাবে। আক্রমণকারী যেন ফেক পেমেন্ট পাঠাতে না পারে, সেজন্য প্রতি রিকোয়েস্টের হেডারে একটি <code className="bg-slate-100 font-mono text-emerald-700 font-bold px-1.5 py-0.5 rounded">X-Nirvor-Signature</code> পাঠানো হয়।
            </p>

            {/* Webhook Payload Spec */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">ওয়েবহুক পে-লোড ফরম্যাট (Incoming Webhook Body):</h4>
              <pre className="bg-slate-950 text-slate-200 p-4 rounded-2xl text-xs font-mono overflow-x-auto leading-relaxed">
{`{
  "event": "payment.completed",
  "payment_id": "pay_9f81a720dc4a",
  "order_id": "ORD-9841",
  "amount": 750,
  "currency": "BDT",
  "trx_id": "BKA876XYZ9",
  "payment_method": "bkash",
  "customer_phone": "01799887766",
  "paid_at": "2026-11-20T13:00:00.000Z",
  "brand_id": "brand_live_demo"
}`}
              </pre>
            </div>

            {/* Live HMAC Tester */}
            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 space-y-4">
              <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-600" />
                <span>HMAC সিগনেচার ভ্যালিডেশন টেস্টার</span>
              </h4>

              <div className="grid grid-cols-1 gap-3 text-xs">
                <div>
                  <label className="font-semibold text-slate-600 block mb-1">Secret Key:</label>
                  <input
                    type="text"
                    value={whSecret}
                    onChange={(e) => setWhSecret(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 font-mono"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-600 block mb-1">Raw JSON Payload:</label>
                  <textarea
                    rows={2}
                    value={whPayload}
                    onChange={(e) => setWhPayload(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 font-mono text-xs"
                  />
                </div>

                <button
                  type="button"
                  onClick={calculateHmac}
                  className="bg-slate-900 hover:bg-emerald-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs self-start transition-colors"
                >
                  HMAC-SHA256 সিগনেচার ক্যালকুলেট করুন
                </button>

                {whCalculatedSig && (
                  <div className="mt-2 p-3 bg-white border border-emerald-300 rounded-xl">
                    <span className="text-[11px] text-slate-500 font-mono block">প্রত্যাশিত X-Nirvor-Signature:</span>
                    <span className="font-mono text-xs font-bold text-emerald-700 break-all">{whCalculatedSig}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 5: WOOCOMMERCE PLUGIN */}
      {activeSection === 'woocommerce' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Globe className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">WordPress & WooCommerce প্লাগইন</h2>
                <p className="text-xs text-slate-500">কোনো কোডিং ছাড়া মাত্র ২ মিনিটে ইনস্টল করুন</p>
              </div>
            </div>

            <a
              href="/nirvor-pay-woocommerce.zip"
              download="nirvor-pay-woocommerce.zip"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl shadow-lg shadow-emerald-600/30 text-sm transition-all"
            >
              <Download className="w-4 h-4" />
              <span>প্লাগইন ডাউনলোড করুন (.ZIP)</span>
            </a>
          </div>

          <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-5 text-emerald-900 text-xs sm:text-sm space-y-3 leading-relaxed">
            <h4 className="font-bold text-slate-900">সহজ ইনস্টলেশন গাইড:</h4>
            <ol className="list-decimal pl-5 space-y-2 text-slate-700">
              <li>উপরের বাটনে চাপ দিয়ে <strong>nirvor-pay-woocommerce.zip</strong> ফাইলটি ডাউনলোড করুন।</li>
              <li>আপনার WordPress Admin প্যানেলে প্রবেশ করে <strong>Plugins &rarr; Add New &rarr; Upload Plugin</strong> এ গিয়ে জিপ ফাইলটি আপলোড করে <strong>Install Now</strong> ও <strong>Activate</strong> করুন।</li>
              <li><strong>WooCommerce &rarr; Settings &rarr; Payments</strong> ট্যাবে যান।</li>
              <li><strong>Nirvor Pay (বিকাশ / নগদ / রকেট)</strong> গেটওয়েটি Enable করুন।</li>
              <li>আপনার ড্যাশবোর্ড থেকে প্রাপ্ত <code className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-emerald-300">Brand App ID</code> ও <code className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-emerald-300">Secret Key</code> প্রদান করে Save করুন।</li>
              <li><strong>Webhook URL (ঐচ্ছিক তবে রিকমেন্ডেড):</strong> প্লাগইনের সেটিংস পেজে থাকা <code className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-emerald-300">https://yourstore.com/?wc-api=nirvor_pay_webhook</code> লিংকটি আপনার নির্ভর পে ড্যাশবোর্ডের ব্র্যান্ড সেটিংসে বসান (আর রিটার্ন পেজে অটো-ভেরিফিকেশন যুক্ত থাকায় সব প্ল্যানেই কাজ করবে)।</li>
              <li>ব্যাস! Classic ও নতুন WooCommerce Checkout Blocks — উভয় পেজেই গ্রাহকরা সরাসরি পেমেন্ট করতে পারবেন।</li>
            </ol>
          </div>
        </div>
      )}

      {/* SECTION 6: ERROR CODES & TROUBLESHOOTING */}
      {activeSection === 'errors' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            <span>HTTP স্ট্যাটাস কোড ও এরর হ্যান্ডলিং</span>
          </h2>

          <div className="border border-slate-200 rounded-2xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">Status Code</th>
                  <th className="px-5 py-3">Meaning</th>
                  <th className="px-5 py-3">কারণ ও প্রতিকার</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                <tr>
                  <td className="px-5 py-3 font-bold text-emerald-600">200 OK</td>
                  <td className="px-5 py-3 text-slate-700">Success</td>
                  <td className="px-5 py-3 font-sans text-slate-600">রিকোয়েস্ট সফলভাবে সম্পন্ন হয়েছে।</td>
                </tr>
                <tr>
                  <td className="px-5 py-3 font-bold text-amber-600">400 Bad Request</td>
                  <td className="px-5 py-3 text-slate-700">Missing Parameters</td>
                  <td className="px-5 py-3 font-sans text-slate-600">order_id বা amount দেওয়া হয়নি অথবা টাকার পরিমাণ ০ বা তার কম।</td>
                </tr>
                <tr>
                  <td className="px-5 py-3 font-bold text-rose-600">401 Unauthorized</td>
                  <td className="px-5 py-3 text-slate-700">Missing Credentials</td>
                  <td className="px-5 py-3 font-sans text-slate-600">রিকোয়েস্ট হেডারে x-app-id বা x-secret-key প্রদান করা হয়নি।</td>
                </tr>
                <tr>
                  <td className="px-5 py-3 font-bold text-rose-600">403 Forbidden</td>
                  <td className="px-5 py-3 text-slate-700">Invalid Keys</td>
                  <td className="px-5 py-3 font-sans text-slate-600">ভুল Secret Key প্রদান করা হয়েছে অথবা ব্র্যান্ডটি নিষ্ক্রিয় (Inactive)।</td>
                </tr>
                <tr>
                  <td className="px-5 py-3 font-bold text-purple-600">404 Not Found</td>
                  <td className="px-5 py-3 text-slate-700">Payment Not Found</td>
                  <td className="px-5 py-3 font-sans text-slate-600">প্রদত্ত payment_id সিস্টেমে পাওয়া যায়নি।</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MULTI-LANGUAGE CODE EXAMPLES SECTION */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
              <FileCode2 className="w-5 h-5 text-emerald-600" />
              <span>ইন্টিগ্রেশন কোড এক্সাম্পল (Multi-Language SDK)</span>
            </h3>
            <p className="text-xs text-slate-500">আপনার পছন্দের প্রোগ্রামিং ল্যাঙ্গুয়েজ বেছে নিয়ে কোড কপি করুন</p>
          </div>

          {/* Language Switcher */}
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-2xl overflow-x-auto">
            {[
              { id: 'curl', label: 'cURL' },
              { id: 'nodejs', label: 'Node.js' },
              { id: 'php', label: 'PHP Native' },
              { id: 'laravel', label: 'Laravel' },
              { id: 'python', label: 'Python' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveCodeTab(tab.id as any)}
                className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-all ${
                  activeCodeTab === tab.id
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 relative bg-slate-950">
          <div className="absolute right-8 top-8 z-10">
            <button
              onClick={() => handleCopy(codeSnippets[activeCodeTab], activeCodeTab)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-slate-800 hover:bg-slate-700 px-3.5 py-1.5 rounded-xl border border-slate-700 transition-colors shadow-sm"
            >
              {copiedId === activeCodeTab ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedId === activeCodeTab ? 'কপি হয়েছে!' : 'কোড কপি করুন'}</span>
            </button>
          </div>

          <pre className="text-slate-200 font-mono text-xs sm:text-sm overflow-x-auto leading-relaxed pt-2">
            {codeSnippets[activeCodeTab]}
          </pre>
        </div>
      </div>

    </div>
  );
}
