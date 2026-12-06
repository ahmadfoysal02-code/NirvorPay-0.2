import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromRequest } from '@/lib/auth';
import { getSiteSettings } from '@/lib/siteSettings';
import {
  getMerchantByIdAsync,
  getBrandByAppIdAsync,
  createPaymentRequestAsync,
  adminUpdateMerchantPlanAsync,
} from '@/lib/db';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  try {
    const session = getSessionFromRequest(req);
    if (!session) {
      return NextResponse.json({ success: false, message: 'লগইন আবশ্যক।' }, { status: 401 });
    }

    const body = await req.json();
    const planId = String(body?.plan_id || '').trim().toLowerCase();
    const billingCycle: 'monthly' | 'yearly' = body?.billing_cycle === 'yearly' ? 'yearly' : 'monthly';

    const [settings, merchant] = await Promise.all([
      getSiteSettings(true),
      getMerchantByIdAsync(session.merchantId),
    ]);

    const plan = (settings.pricing_plans || []).find(
      (p) => p.id.toLowerCase() === planId && p.is_active !== false
    );
    if (!plan) {
      return NextResponse.json({ success: false, message: 'সঠিক প্যাকেজ খুঁজে পাওয়া যায়নি।' }, { status: 404 });
    }

    const amount = billingCycle === 'yearly' ? Number(plan.yearly_price) : Number(plan.monthly_price);

    // ৳0 Free Plan: activate directly without requiring payment checkout
    if (amount === 0) {
      await adminUpdateMerchantPlanAsync(session.merchantId, {
        subscription_plan: plan.id,
        subscription_status: 'active',
        billing_cycle: billingCycle,
      });

      return NextResponse.json({
        success: true,
        free_activated: true,
        plan_id: plan.id,
        message: `অভিনন্দন! আপনার ${plan.name} (ফ্রি) প্ল্যান সফলভাবে চালু হয়েছে।`,
      });
    }

    if (amount < 0 || Number.isNaN(amount)) {
      return NextResponse.json({ success: false, message: 'প্যাকেজের মূল্য সঠিক নয়।' }, { status: 400 });
    }

    const gateway = settings.platform_payment_api;
    if (!gateway?.enabled || !gateway.app_id?.trim() || !gateway.secret_key?.trim()) {
      return NextResponse.json(
        {
          success: false,
          message: 'সাইটের অটো পেমেন্ট গেটওয়ে এখনো কনফিগার করা হয়নি। অনুগ্রহ করে অ্যাডমিনের সাথে যোগাযোগ করুন।',
        },
        { status: 400 }
      );
    }

    const orderId = 'SUB-' + crypto.randomBytes(5).toString('hex').toUpperCase();
    const origin = req.nextUrl.origin;
    const redirectBase = `${origin}/dashboard/billing?payment_status=success&order_id=${encodeURIComponent(orderId)}`;
    const cancelUrl = `${origin}/dashboard/billing?payment_status=cancelled&order_id=${encodeURIComponent(orderId)}`;

    let paymentId = '';
    let checkoutUrl = '';

    // Fast in-process path if the configured App ID belongs to this same Nirvor Pay instance
    const localBrand = await getBrandByAppIdAsync(gateway.app_id.trim());
    if (localBrand && localBrand.secret_key.trim() === gateway.secret_key.trim() && localBrand.is_active) {
      const payment = await createPaymentRequestAsync({
        brand_id: localBrand.id,
        order_id: orderId,
        amount,
        customer_name: merchant?.name || 'Merchant',
        customer_phone: merchant?.phone || '',
        customer_email: merchant?.email || '',
        redirect_url: redirectBase,
        cancel_url: cancelUrl,
      });
      paymentId = payment.id;
      checkoutUrl = `${origin}/pay/${payment.id}`;
    } else {
      // External Nirvor Pay API instance call
      const apiBase = (gateway.api_base_url || 'https://nirvorpay.xyz').replace(/\/+$/, '');
      const apiRes = await fetch(`${apiBase}/api/v1/checkout/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-app-id': gateway.app_id.trim(),
          'x-secret-key': gateway.secret_key.trim(),
        },
        body: JSON.stringify({
          order_id: orderId,
          amount,
          customer_name: merchant?.name || 'Merchant',
          customer_phone: merchant?.phone || '',
          customer_email: merchant?.email || '',
          redirect_url: redirectBase,
          cancel_url: cancelUrl,
        }),
      });
      const apiData = await apiRes.json();
      if (!apiRes.ok || !apiData.success || !apiData.checkout_url) {
        return NextResponse.json(
          { success: false, message: apiData.message || 'পেমেন্ট গেটওয়ে থেকে চেকআউট তৈরি ব্যর্থ হয়েছে।' },
          { status: 400 }
        );
      }
      paymentId = apiData.payment_id;
      checkoutUrl = apiData.checkout_url;
    }

    // Store pending subscription order in Supabase site_settings
    if (isSupabaseConfigured && supabase) {
      const { data: existingRow } = await supabase
        .from('site_settings')
        .select('value')
        .eq('key', 'subscription_orders')
        .maybeSingle();

      const ordersMap: Record<string, any> = { ...((existingRow?.value as Record<string, any>) || {}) };
      ordersMap[orderId] = {
        order_id: orderId,
        payment_id: paymentId,
        merchant_id: session.merchantId,
        plan_id: plan.id,
        plan_name: plan.name,
        billing_cycle: billingCycle,
        amount,
        status: 'PENDING',
        created_at: new Date().toISOString(),
      };

      await supabase.from('site_settings').upsert({
        key: 'subscription_orders',
        value: ordersMap,
        updated_at: new Date().toISOString(),
      });
    }

    return NextResponse.json({
      success: true,
      order_id: orderId,
      payment_id: paymentId,
      checkout_url: checkoutUrl,
      amount,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || 'চেকআউট তৈরি করতে সমস্যা হয়েছে।' },
      { status: 500 }
    );
  }
}
