import { NextRequest, NextResponse } from 'next/server';
import {
  getSiteSettings,
  updateSiteSettings,
  BannerSlide,
  BannerTheme,
  ImageBannerSlide,
  PricingPlan,
  PlatformPaymentApiConfig,
  SYSTEM_FEATURES,
  SYSTEM_FEATURE_KEYS,
  sanitizeFeatureKeys,
  buildFeatureLabelsFromKeys,
  inferLegacyFeatureKeys,
  inferPlanTier,
} from '@/lib/siteSettings';
import { getAdminSessionFromRequest } from '@/lib/auth';

const ALLOWED_THEMES: BannerTheme[] = ['emerald', 'indigo', 'amber', 'rose', 'slate'];

function sanitizeSlides(input: any): BannerSlide[] | undefined {
  if (!Array.isArray(input)) return undefined;
  return input
    .filter((item) => item && typeof item === 'object')
    .slice(0, 12)
    .map((item, idx) => {
      const rawTheme = String(item.theme || 'emerald') as BannerTheme;
      const theme: BannerTheme = ALLOWED_THEMES.includes(rawTheme) ? rawTheme : 'emerald';
      return {
        id: String(item.id || `slide_${Date.now()}_${idx}`).slice(0, 60),
        badge: String(item.badge || '').trim().slice(0, 40),
        title: String(item.title || '').trim().slice(0, 260),
        cta_text: String(item.cta_text || '').trim().slice(0, 50),
        cta_link: String(item.cta_link || '/signup').trim().slice(0, 300),
        theme,
        is_active: item.is_active !== false,
      };
    })
    .filter((s) => s.title.length > 0);
}

function sanitizeImageSlides(input: any): ImageBannerSlide[] | undefined {
  if (!Array.isArray(input)) return undefined;
  return input
    .filter((item) => item && typeof item === 'object')
    .slice(0, 10)
    .map((item, idx) => ({
      id: String(item.id || `img_slide_${Date.now()}_${idx}`).slice(0, 60),
      image_url: String(item.image_url || '').trim(),
      title: String(item.title || '').trim().slice(0, 180),
      link_url: String(item.link_url || '').trim().slice(0, 400),
      is_active: item.is_active !== false,
    }))
    .filter((s) => s.image_url.length > 0);
}

function sanitizePlans(input: any): PricingPlan[] | undefined {
  if (!Array.isArray(input)) return undefined;
  const validTiers = ['free', 'starter', 'pro', 'enterprise'];
  const cleaned = input
    .filter((item) => item && typeof item === 'object')
    .slice(0, 12)
    .map((item, idx) => {
      const rawId = String(item.id || `plan_${idx + 1}`)
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '');

      const recommendedTier =
        typeof item.recommended_tier === 'string' && validTiers.includes(item.recommended_tier)
          ? (item.recommended_tier as PricingPlan['recommended_tier'])
          : undefined;

      const storeLimit = Math.max(1, Number(item.store_limit) || 1);
      const deviceLimit = Math.max(1, Number(item.device_limit) || 1);
      const monthlyTxLimit = Math.max(0, Number(item.monthly_tx_limit) || 0);
      const monthlyPrice = Math.max(0, Number(item.monthly_price) || 0);
      const name = String(item.name || 'Package').trim().slice(0, 60);
      const planId = rawId || `plan_${idx + 1}`;

      // Only accept valid feature_keys from the system registry; derive canonical display labels
      const featureKeys = Array.isArray(item.feature_keys)
        ? sanitizeFeatureKeys(item.feature_keys)
        : inferLegacyFeatureKeys({
            id: planId,
            name,
            monthly_price: monthlyPrice,
            recommended_tier: recommendedTier,
            features: Array.isArray(item.features) ? item.features : [],
          });

      const resolvedLabels = buildFeatureLabelsFromKeys(featureKeys, {
        store_limit: storeLimit,
        device_limit: deviceLimit,
        monthly_tx_limit: monthlyTxLimit,
      });

      return {
        id: planId,
        name,
        tagline: String(item.tagline || '').trim().slice(0, 100),
        monthly_price: monthlyPrice,
        yearly_price: Math.max(0, Number(item.yearly_price) || 0),
        store_limit: storeLimit,
        device_limit: deviceLimit,
        monthly_tx_limit: monthlyTxLimit,
        recommended_tier: recommendedTier || inferPlanTier({ id: planId, name, monthly_price: monthlyPrice }),
        feature_keys: featureKeys,
        known_feature_keys: [...SYSTEM_FEATURE_KEYS],
        popular: Boolean(item.popular),
        cta_text: String(item.cta_text || 'প্ল্যান বেছে নিন').trim().slice(0, 60),
        features: resolvedLabels,
        is_active: item.is_active !== false,
      };
    })
    .filter((p) => p.name.length > 0);

  return cleaned.length > 0 ? cleaned : undefined;
}

function sanitizePlatformApi(input: any): PlatformPaymentApiConfig | undefined {
  if (!input || typeof input !== 'object') return undefined;
  return {
    enabled: Boolean(input.enabled),
    api_base_url: String(input.api_base_url || 'https://nirvorpay.xyz')
      .trim()
      .replace(/\/+$/, ''),
    app_id: String(input.app_id || '').trim().slice(0, 120),
    secret_key: String(input.secret_key || '').trim().slice(0, 200),
  };
}

export async function GET(req: NextRequest) {
  const admin = getAdminSessionFromRequest(req);
  if (!admin) {
    return NextResponse.json({ success: false, message: 'সুপার অ্যাডমিন লগইন আবশ্যক।' }, { status: 401 });
  }

  try {
    const settings = await getSiteSettings(true);
    return NextResponse.json({
      success: true,
      settings,
      available_features: SYSTEM_FEATURES,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const admin = getAdminSessionFromRequest(req);
  if (!admin) {
    return NextResponse.json({ success: false, message: 'সুপার অ্যাডমিন লগইন আবশ্যক।' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const {
      logo_url,
      logo_dark_url,
      logo_height,
      favicon_url,
      brand_name,
      support_phone,
      support_whatsapp,
      support_email,
      support_hours,
      top_banner_enabled,
      top_banner_interval_ms,
      top_banner_slides,
      image_banner_enabled,
      image_banner_interval_ms,
      image_banner_slides,
      pricing_plans,
      platform_payment_api,
    } = body;

    const cleanSlides = sanitizeSlides(top_banner_slides);
    const cleanImageSlides = sanitizeImageSlides(image_banner_slides);
    const cleanPlans = sanitizePlans(pricing_plans);
    const cleanPlatformApi = sanitizePlatformApi(platform_payment_api);

    const interval =
      typeof top_banner_interval_ms === 'number'
        ? Math.min(15000, Math.max(2000, Math.round(top_banner_interval_ms)))
        : undefined;
    const imageInterval =
      typeof image_banner_interval_ms === 'number'
        ? Math.min(15000, Math.max(2000, Math.round(image_banner_interval_ms)))
        : undefined;

    const updated = await updateSiteSettings({
      ...(typeof logo_url === 'string' ? { logo_url } : {}),
      ...(typeof logo_dark_url === 'string' ? { logo_dark_url } : {}),
      ...(typeof logo_height === 'number' ? { logo_height } : {}),
      ...(typeof favicon_url === 'string' ? { favicon_url: favicon_url.trim() } : {}),
      ...(typeof brand_name === 'string' ? { brand_name: brand_name.trim() } : {}),
      ...(typeof support_phone === 'string' ? { support_phone: support_phone.trim().slice(0, 40) } : {}),
      ...(typeof support_whatsapp === 'string' ? { support_whatsapp: support_whatsapp.trim().slice(0, 40) } : {}),
      ...(typeof support_email === 'string' ? { support_email: support_email.trim().slice(0, 120) } : {}),
      ...(typeof support_hours === 'string' ? { support_hours: support_hours.trim().slice(0, 120) } : {}),
      ...(typeof top_banner_enabled === 'boolean' ? { top_banner_enabled } : {}),
      ...(typeof interval === 'number' ? { top_banner_interval_ms: interval } : {}),
      ...(cleanSlides ? { top_banner_slides: cleanSlides } : {}),
      ...(typeof image_banner_enabled === 'boolean' ? { image_banner_enabled } : {}),
      ...(typeof imageInterval === 'number' ? { image_banner_interval_ms: imageInterval } : {}),
      ...(cleanImageSlides ? { image_banner_slides: cleanImageSlides } : {}),
      ...(cleanPlans ? { pricing_plans: cleanPlans } : {}),
      ...(cleanPlatformApi ? { platform_payment_api: cleanPlatformApi } : {}),
    });

    return NextResponse.json({
      success: true,
      message: 'সুপার অ্যাডমিন সেটিংস সফলভাবে সেভ ও লাইভ করা হয়েছে।',
      settings: updated,
      available_features: SYSTEM_FEATURES,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || 'সেটিংস আপডেট ব্যর্থ হয়েছে।' },
      { status: 500 }
    );
  }
}
