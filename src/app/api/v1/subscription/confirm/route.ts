import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromRequest } from '@/lib/auth';
import { getSiteSettings } from '@/lib/siteSettings';
import { getPaymentRequestAsync, adminUpdateMerchantPlanAsync } from '@/lib/db';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  try {
    const session = getSessionFromRequest(req);
    if (!session) {
      return NextResponse.json({ success: false, message: 'লগইন আবশ্যক।' }, { status: 401 });
    }

    const body = await req.json();
    const orderId = String(body?.order_id || '').trim();
    if (!orderId) {
      return NextResponse.json({ success: false, message: 'অর্ডার আইডি প্রয়োজন।' }, { status: 400 });
    }

    if (!isSupabaseConfigured || !supabase) {
      return NextResponse.json({ success: false, message: 'ডাটাবেস কনফিগার করা নেই।' }, { status: 500 });
    }

    const { data: ordersRow } = await supabase
      .from('site_settings')
      .select('value')
      .eq('key', 'subscription_orders')
      .maybeSingle();

    const ordersMap: Record<string, any> = { ...((ordersRow?.value as Record<string, any>) || {}) };
    const order = ordersMap[orderId];

    if (!order || order.merchant_id !== session.merchantId) {
      return NextResponse.json({ success: false, message: 'সাবস্ক্রিপশন অর্ডার খুঁজে পাওয়া যায়নি।' }, { status: 404 });
    }

    if (order.status === 'COMPLETED') {
      return NextResponse.json({
        success: true,
        already_activated: true,
        message: `আপনার ${order.plan_name || order.plan_id} প্যাকেজ ইতিমধ্যেই অ্যাক্টিভ আছে!`,
      });
    }

    // Verify payment completion server-side
    let isPaid = false;
    let paidAmount = 0;

    const localPayment = order.payment_id ? await getPaymentRequestAsync(order.payment_id) : null;
    if (localPayment) {
      isPaid = localPayment.status === 'COMPLETED';
      paidAmount = Number(localPayment.amount || 0);
    } else if (order.payment_id) {
      const settings = await getSiteSettings(true);
      const apiBase = (settings.platform_payment_api?.api_base_url || 'https://nirvorpay.xyz').replace(/\/+$/, '');
      const checkRes = await fetch(`${apiBase}/api/v1/checkout/${encodeURIComponent(order.payment_id)}`);
      const checkJson = await checkRes.json();
      if (checkJson?.success && checkJson?.payment) {
        isPaid = checkJson.payment.status === 'COMPLETED';
        paidAmount = Number(checkJson.payment.amount || 0);
      }
    }

    if (!isPaid || paidAmount < Number(order.amount || 0)) {
      return NextResponse.json(
        { success: false, message: 'পেমেন্ট এখনো ভেরিফাই সম্পন্ন হয়নি। অনুগ্রহ করে কিছুক্ষণ পর আবার রিফ্রেশ করুন।' },
        { status: 400 }
      );
    }

    // Activate subscription cleanly
    await adminUpdateMerchantPlanAsync(session.merchantId, {
      subscription_plan: order.plan_id,
      subscription_status: 'active',
      billing_cycle: order.billing_cycle,
    });

    ordersMap[orderId] = {
      ...order,
      status: 'COMPLETED',
      completed_at: new Date().toISOString(),
    };
    await supabase.from('site_settings').upsert({
      key: 'subscription_orders',
      value: ordersMap,
      updated_at: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      message: `অভিনন্দন! পেমেন্ট ভেরিফাই হয়ে আপনার ${order.plan_name || order.plan_id} প্যাকেজ অ্যাক্টিভ হয়েছে।`,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || 'সাবস্ক্রিপশন ভেরিফাই করা যায়নি।' },
      { status: 500 }
    );
  }
}
