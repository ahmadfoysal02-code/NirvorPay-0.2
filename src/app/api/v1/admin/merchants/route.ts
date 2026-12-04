import { NextRequest, NextResponse } from 'next/server';
import { getAllMerchantsForAdminAsync, adminUpdateMerchantPlanAsync } from '@/lib/db';
import { getAdminSessionFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const admin = getAdminSessionFromRequest(req);
  if (!admin) {
    return NextResponse.json({ success: false, message: 'সুপার অ্যাডমিন লগইন আবশ্যক।' }, { status: 401 });
  }

  try {
    const { merchants, devices, brandsCount } = await getAllMerchantsForAdminAsync();

    const totalVolume = merchants.reduce((acc: number, m: any) => acc + (m.total_volume || 0), 0);
    const totalOrders = merchants.reduce((acc: number, m: any) => acc + (m.total_orders || 0), 0);
    const activeSubs = merchants.filter((m: any) => m.subscription_status === 'active').length;
    const trialSubs = merchants.filter((m: any) => m.subscription_status === 'trial').length;
    const onlineDevices = devices.filter((d: any) => d.status === 'online').length;

    return NextResponse.json({
      success: true,
      stats: {
        total_merchants: merchants.length,
        active_subscriptions: activeSubs,
        trial_subscriptions: trialSubs,
        total_volume: totalVolume,
        total_orders: totalOrders,
        total_devices: devices.length,
        online_devices: onlineDevices,
        total_brands: brandsCount,
      },
      merchants,
      devices,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const admin = getAdminSessionFromRequest(req);
  if (!admin) {
    return NextResponse.json({ success: false, message: 'সুপার অ্যাডমিন লগইন আবশ্যক।' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { merchant_id, subscription_plan, subscription_status, billing_cycle, extend_trial_days } = body;

    if (!merchant_id) {
      return NextResponse.json({ success: false, message: 'Merchant ID is required.' }, { status: 400 });
    }

    const updated = await adminUpdateMerchantPlanAsync(merchant_id, {
      subscription_plan,
      subscription_status,
      billing_cycle,
      extend_trial_days: extend_trial_days ? Number(extend_trial_days) : undefined,
    });

    if (!updated) {
      return NextResponse.json({ success: false, message: 'মার্চেন্ট খুঁজে পাওয়া যায়নি।' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: 'মার্চেন্ট সাবস্ক্রিপশন সফলভাবে আপডেট করা হয়েছে।',
      merchant: updated,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
