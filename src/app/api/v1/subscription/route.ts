import { NextRequest, NextResponse } from 'next/server';
import { getMerchantSubscription, updateMerchantSubscription, getMerchantById } from '@/lib/db';
import { getSessionFromRequest } from '@/lib/auth';

const PLAN_CONFIG = {
  starter: {
    id: 'starter',
    name: 'Starter (স্টার্টার)',
    monthly_price: 499,
    yearly_price: 4990,
    store_limit: 1,
    device_limit: 1,
    features: [
      '১টি ওয়েবসাইট বা স্টোর কানেকশন',
      '১টি অ্যান্ড্রয়েড ফোন এসএমএস সিঙ্ক',
      'বিকাশ ও নগদ অটোমেটেড ভেরিফিকেশন',
      'আনলিমিটেড ট্রানজেকশন প্রসেসিং',
      '০% ট্রানজেকশন কমিশন',
      'বেসিক ইমেইল ও টেলিগ্রাম সাপোর্ট'
    ]
  },
  pro: {
    id: 'pro',
    name: 'Pro (প্রো - জনপ্রিয়)',
    monthly_price: 999,
    yearly_price: 9990,
    store_limit: 3,
    device_limit: 3,
    popular: true,
    features: [
      '৩টি ওয়েবসাইট বা স্টোর কানেকশন',
      '৩টি অ্যান্ড্রয়েড ফোন সাপোর্ট (মাল্টি-সিম)',
      'বিকাশ, নগদ, রকেট ও উপায় অল-ইন-ওয়ান',
      'ইনস্ট্যান্ট রিয়েল-টাইম ওয়েব হুক ডিসপ্যাচ',
      'WooCommerce রেডিমেড প্লাগইন সাপোর্ট',
      'ডাবল-স্পেন্ড প্রিভেনশন গার্ড',
      '২৪/৭ প্রায়োরিটি হোয়াটসঅ্যাপ সাপোর্ট'
    ]
  },
  enterprise: {
    id: 'enterprise',
    name: 'Enterprise (এন্টারপ্রাইজ)',
    monthly_price: 1999,
    yearly_price: 19990,
    store_limit: 999,
    device_limit: 999,
    features: [
      'আনলিমিটেড ওয়েবসাইট ও স্টোর',
      'আনলিমিটেড অ্যান্ড্রয়েড ডিভাইস পেয়ারিং',
      'সকল পেমেন্ট মেথড আনলিমিটেড ভলিউম',
      'ডেডিকেটেড একাউন্ট ম্যানেজার',
      'কাস্টম এপিআই ও ওয়েবহুক ইন্টিগ্রেশন সহায়তা',
      '৯৯.৯% আপটাইম SLA গ্যারান্টি'
    ]
  }
};

export async function GET(req: NextRequest) {
  try {
    const session = getSessionFromRequest(req);
    if (!session) {
      return NextResponse.json({ success: false, message: 'লগইন আবশ্যক।' }, { status: 401 });
    }
    const merchantId = session.merchantId;

    const sub = getMerchantSubscription(merchantId);
    const merchant = getMerchantById(merchantId);

    return NextResponse.json({
      success: true,
      subscription: sub,
      merchant: merchant ? { name: merchant.name, email: merchant.email } : null,
      plans: PLAN_CONFIG,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = getSessionFromRequest(req);
    if (!session) {
      return NextResponse.json({ success: false, message: 'লগইন আবশ্যক।' }, { status: 401 });
    }
    const merchantId = session.merchantId;

    const body = await req.json();
    const { plan, billing_cycle, payment_method, trx_id } = body;

    if (!plan || !['starter', 'pro', 'enterprise'].includes(plan)) {
      return NextResponse.json({ success: false, message: 'অনুগ্রহ করে সঠিক প্ল্যান নির্বাচন করুন।' }, { status: 400 });
    }

    const cycle = billing_cycle === 'yearly' ? 'yearly' : 'monthly';

    // Update merchant plan
    const updatedMerchant = updateMerchantSubscription(merchantId, plan, cycle, 'active');

    return NextResponse.json({
      success: true,
      message: `অভিনন্দন! আপনার ${plan.toUpperCase()} প্ল্যান সফলভাবে অ্যাক্টিভ হয়েছে।`,
      merchant: updatedMerchant,
      subscription: getMerchantSubscription(merchantId),
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
