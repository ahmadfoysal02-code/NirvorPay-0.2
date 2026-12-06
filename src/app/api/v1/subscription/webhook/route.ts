import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getSiteSettings } from '@/lib/siteSettings';
import { safeTimingEqual } from '@/lib/auth';
import { adminUpdateMerchantPlanAsync } from '@/lib/db';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = (req.headers.get('x-nirvor-signature') || '').trim();
    const settings = await getSiteSettings(true);
    const secretKey = (settings.platform_payment_api?.secret_key || '').trim();

    if (!secretKey || !signature) {
      return NextResponse.json({ success: false, message: 'Missing webhook signature or secret key' }, { status: 401 });
    }

    const expectedSig = crypto.createHmac('sha256', secretKey).update(rawBody).digest('hex');
    if (!safeTimingEqual(signature, expectedSig)) {
      return NextResponse.json({ success: false, message: 'Invalid webhook signature' }, { status: 401 });
    }

    const payload = JSON.parse(rawBody);
    const orderId = String(payload?.order_id || '').trim();
    if (payload?.event !== 'payment.completed' || !orderId) {
      return NextResponse.json({ success: true, ignored: true });
    }

    if (!isSupabaseConfigured || !supabase) {
      return NextResponse.json({ success: false }, { status: 500 });
    }

    const { data: ordersRow } = await supabase
      .from('site_settings')
      .select('value')
      .eq('key', 'subscription_orders')
      .maybeSingle();

    const ordersMap: Record<string, any> = { ...((ordersRow?.value as Record<string, any>) || {}) };
    const order = ordersMap[orderId];
    if (!order || order.status === 'COMPLETED') {
      return NextResponse.json({ success: true, already_processed: true });
    }

    if (Number(payload.amount || 0) < Number(order.amount || 0)) {
      return NextResponse.json({ success: false, message: 'Amount mismatch' }, { status: 400 });
    }

    await adminUpdateMerchantPlanAsync(order.merchant_id, {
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

    return NextResponse.json({ success: true, activated: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error?.message || 'Webhook error' }, { status: 500 });
  }
}
