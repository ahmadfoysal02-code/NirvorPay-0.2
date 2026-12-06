import { NextRequest, NextResponse } from 'next/server';
import { getMerchantByIdAsync, getMerchantSubscription } from '@/lib/db';
import { getSessionFromRequest } from '@/lib/auth';
import { getSiteSettings, PricingPlan, SYSTEM_FEATURES } from '@/lib/siteSettings';
import { getMerchantEffectivePlanLimitsAsync } from '@/lib/subscriptionLimits';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const session = getSessionFromRequest(req);
    if (!session) {
      return NextResponse.json({ success: false, message: 'লগইন আবশ্যক।' }, { status: 401 });
    }
    const merchantId = session.merchantId;

    const [merchant, settings] = await Promise.all([
      getMerchantByIdAsync(merchantId),
      getSiteSettings(true),
    ]);

    const defaultTrialEnd = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    let sub = getMerchantSubscription(merchantId) || {
      plan: merchant?.subscription_plan || 'pro',
      status: merchant?.subscription_status || 'trial',
      billing_cycle: merchant?.billing_cycle || 'monthly',
      trial_ends_at: merchant?.trial_ends_at || defaultTrialEnd,
      subscription_renews_at: merchant?.subscription_renews_at || null,
      is_trial_active: (merchant?.subscription_status || 'trial') === 'trial',
      trial_days_left: 7,
    };

    // Override with authoritative Supabase subscription state if present
    if (isSupabaseConfigured && supabase) {
      try {
        const { data } = await supabase
          .from('site_settings')
          .select('value')
          .eq('key', 'merchant_subscriptions')
          .maybeSingle();

        const override = (data?.value as Record<string, any>)?.[merchantId];
        if (override) {
          const nextStatus = override.subscription_status || sub.status;
          const baseDate = override.subscription_renews_at || override.trial_ends_at || sub.trial_ends_at;
          const daysLeft = baseDate
            ? Math.max(0, Math.ceil((new Date(baseDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
            : 0;
          sub = {
            plan: override.subscription_plan || sub.plan,
            status: nextStatus,
            billing_cycle: override.billing_cycle || sub.billing_cycle,
            trial_days_left: daysLeft,
            trial_ends_at: override.trial_ends_at || sub.trial_ends_at,
            subscription_renews_at: override.subscription_renews_at || sub.subscription_renews_at,
            is_trial_active: nextStatus === 'trial' && daysLeft > 0,
          };
        }
      } catch {}
    }

    const effectiveLimits = await getMerchantEffectivePlanLimitsAsync(merchantId);
    const baseDate = effectiveLimits.subscription_renews_at || effectiveLimits.trial_ends_at;
    const daysLeft = baseDate
      ? Math.max(0, Math.ceil((new Date(baseDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
      : 0;

    sub = {
      plan: effectiveLimits.planId,
      status: effectiveLimits.status,
      billing_cycle: effectiveLimits.billing_cycle,
      trial_days_left: daysLeft,
      trial_ends_at: effectiveLimits.trial_ends_at,
      subscription_renews_at: effectiveLimits.subscription_renews_at,
      is_trial_active: effectiveLimits.status === 'trial' && daysLeft > 0,
    };

    const activePlans = (settings.pricing_plans || []).filter((p) => p.is_active !== false);
    const plansMap: Record<string, PricingPlan> = {};
    for (const p of activePlans) {
      plansMap[p.id] = p;
    }

    const gatewayEnabled = Boolean(
      settings.platform_payment_api?.enabled &&
      settings.platform_payment_api?.app_id?.trim() &&
      settings.platform_payment_api?.secret_key?.trim()
    );

    return NextResponse.json({
      success: true,
      subscription: sub,
      feature_keys: effectiveLimits.feature_keys,
      available_features: SYSTEM_FEATURES,
      merchant: merchant ? { name: merchant.name, email: merchant.email, phone: merchant.phone } : null,
      plans: plansMap,
      plans_list: activePlans,
      gateway_enabled: gatewayEnabled,
      support: {
        phone: settings.support_phone || '',
        whatsapp: settings.support_whatsapp || '',
        email: settings.support_email || '',
        hours: settings.support_hours || '',
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function POST() {
  return NextResponse.json(
    {
      success: false,
      message: 'সরাসরি আপগ্রেডের বদলে অনুগ্রহ করে অটোমেটেড পেমেন্ট গেটওয়ে দিয়ে পেমেন্ট সম্পন্ন করুন।',
    },
    { status: 400 }
  );
}
