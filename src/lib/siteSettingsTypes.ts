export type BannerTheme = 'emerald' | 'indigo' | 'amber' | 'rose' | 'slate';
export type PlanTier = 'free' | 'starter' | 'pro' | 'enterprise';

export interface BannerSlide {
  id: string;
  badge: string;
  title: string;
  cta_text: string;
  cta_link: string;
  theme: BannerTheme;
  is_active: boolean;
}

export interface ImageBannerSlide {
  id: string;
  image_url: string;
  title: string;
  link_url: string;
  is_active: boolean;
}

export interface PricingPlan {
  id: string;
  name: string;
  tagline: string;
  monthly_price: number;
  yearly_price: number;
  store_limit: number;
  device_limit: number;
  monthly_tx_limit?: number; // 0 or undefined = unlimited
  recommended_tier?: PlanTier;
  popular: boolean;
  cta_text: string;
  features: string[];
  is_active: boolean;
}

export interface PlanFeatureCatalogItem {
  key: string;
  category: 'capacity' | 'payment' | 'automation' | 'support';
  categoryLabel: string;
  label: string;
  recommendedFor: PlanTier[];
  dynamicType?: 'store' | 'device' | 'monthly_tx';
}

export const PLAN_TIER_META: Record<
  PlanTier,
  {
    label: string;
    shortLabel: string;
    description: string;
    defaultMonthlyPrice: number;
    defaultYearlyPrice: number;
    defaultStoreLimit: number;
    defaultDeviceLimit: number;
    defaultMonthlyTxLimit: number;
  }
> = {
  free: {
    label: 'Free (ফ্রি)',
    shortLabel: 'Free',
    description: 'সীমিত স্টোর, ১টি ডিভাইস ও মাসিক ৫০ অর্ডার লিমিট',
    defaultMonthlyPrice: 0,
    defaultYearlyPrice: 0,
    defaultStoreLimit: 1,
    defaultDeviceLimit: 1,
    defaultMonthlyTxLimit: 50,
  },
  starter: {
    label: 'Starter (স্টার্টার)',
    shortLabel: 'Starter',
    description: 'নতুন উদ্যোক্তা ও ১টি স্টোরের আনলিমিটেড অর্ডার',
    defaultMonthlyPrice: 499,
    defaultYearlyPrice: 4990,
    defaultStoreLimit: 1,
    defaultDeviceLimit: 1,
    defaultMonthlyTxLimit: 0,
  },
  pro: {
    label: 'Pro (প্রো)',
    shortLabel: 'Pro',
    description: 'মাল্টি-স্টোর, সব পেমেন্ট মেথড, API ও ওয়েবহুক',
    defaultMonthlyPrice: 999,
    defaultYearlyPrice: 9990,
    defaultStoreLimit: 3,
    defaultDeviceLimit: 3,
    defaultMonthlyTxLimit: 0,
  },
  enterprise: {
    label: 'Enterprise (এন্টারপ্রাইজ)',
    shortLabel: 'Enterprise',
    description: 'আনলিমিটেড স্টোর ও ডিভাইস, SLA এবং ডেডিকেটেড সাপোর্ট',
    defaultMonthlyPrice: 1999,
    defaultYearlyPrice: 19990,
    defaultStoreLimit: 999,
    defaultDeviceLimit: 999,
    defaultMonthlyTxLimit: 0,
  },
};

export const PLAN_FEATURE_CATALOG: PlanFeatureCatalogItem[] = [
  // Capacity & Quotas
  {
    key: 'store_quota',
    category: 'capacity',
    categoryLabel: 'স্টোর, ডিভাইস ও অর্ডার লিমিট',
    label: 'ওয়েবসাইট বা অনলাইন স্টোর লিমিট',
    recommendedFor: ['free', 'starter', 'pro', 'enterprise'],
    dynamicType: 'store',
  },
  {
    key: 'device_quota',
    category: 'capacity',
    categoryLabel: 'স্টোর, ডিভাইস ও অর্ডার লিমিট',
    label: 'অ্যান্ড্রয়েড এসএমএস সিঙ্ক ডিভাইস',
    recommendedFor: ['free', 'starter', 'pro', 'enterprise'],
    dynamicType: 'device',
  },
  {
    key: 'monthly_tx_quota',
    category: 'capacity',
    categoryLabel: 'স্টোর, ডিভাইস ও অর্ডার লিমিট',
    label: 'মাসিক অর্ডার / পেমেন্ট রিকোয়েস্ট লিমিট',
    recommendedFor: ['free', 'starter', 'pro', 'enterprise'],
    dynamicType: 'monthly_tx',
  },
  // Payment Methods & Pricing
  {
    key: 'bkash_nagad_auto',
    category: 'payment',
    categoryLabel: 'পেমেন্ট মেথড ও চার্জ',
    label: 'বিকাশ ও নগদ অটোমেটিক SMS ভেরিফিকেশন',
    recommendedFor: ['free', 'starter', 'pro', 'enterprise'],
  },
  {
    key: 'rocket_upay',
    category: 'payment',
    categoryLabel: 'পেমেন্ট মেথড ও চার্জ',
    label: 'রকেট ও উপায় পেমেন্ট সাপোর্ট',
    recommendedFor: ['pro', 'enterprise'],
  },
  {
    key: 'qr_payment',
    category: 'payment',
    categoryLabel: 'পেমেন্ট মেথড ও চার্জ',
    label: 'প্রতিটি নাম্বারে QR কোড পেমেন্ট ডিসপ্লে',
    recommendedFor: ['free', 'starter', 'pro', 'enterprise'],
  },
  {
    key: 'zero_fee',
    category: 'payment',
    categoryLabel: 'পেমেন্ট মেথড ও চার্জ',
    label: '০% গেটওয়ে চার্জ (সরাসরি নিজের সিমে পেমেন্ট)',
    recommendedFor: ['free', 'starter', 'pro', 'enterprise'],
  },
  // Automation & API
  {
    key: 'woo_plugin',
    category: 'automation',
    categoryLabel: 'অটোমেশন, API ও কাস্টমাইজেশন',
    label: 'WooCommerce / WordPress প্লাগইন',
    recommendedFor: ['starter', 'pro', 'enterprise'],
  },
  {
    key: 'rest_api',
    category: 'automation',
    categoryLabel: 'অটোমেশন, API ও কাস্টমাইজেশন',
    label: 'ডেভেলপার REST API অ্যাক্সেস',
    recommendedFor: ['pro', 'enterprise'],
  },
  {
    key: 'realtime_webhook',
    category: 'automation',
    categoryLabel: 'অটোমেশন, API ও কাস্টমাইজেশন',
    label: 'ইনস্ট্যান্ট রিয়েল-টাইম ওয়েবহুক (Webhook)',
    recommendedFor: ['pro', 'enterprise'],
  },
  {
    key: 'webhook_retry',
    category: 'automation',
    categoryLabel: 'অটোমেশন, API ও কাস্টমাইজেশন',
    label: 'অটোমেটিক ওয়েবহুক রিট্রাই ও লগ',
    recommendedFor: ['pro', 'enterprise'],
  },
  {
    key: 'custom_branding',
    category: 'automation',
    categoryLabel: 'অটোমেশন, API ও কাস্টমাইজেশন',
    label: 'কাস্টম চেকআউট লোগো, নাম ও সাপোর্ট নম্বর',
    recommendedFor: ['starter', 'pro', 'enterprise'],
  },
  {
    key: 'multi_sim',
    category: 'automation',
    categoryLabel: 'অটোমেশন, API ও কাস্টমাইজেশন',
    label: 'মাল্টি-সিম ও অটো ডিভাইস সিঙ্ক',
    recommendedFor: ['pro', 'enterprise'],
  },
  // Support & Reliability
  {
    key: 'community_support',
    category: 'support',
    categoryLabel: 'সাপোর্ট ও নির্ভরযোগ্যতা',
    label: 'কমিউনিটি ও ডকুমেন্টেশন সাপোর্ট',
    recommendedFor: ['free', 'starter'],
  },
  {
    key: 'email_support',
    category: 'support',
    categoryLabel: 'সাপোর্ট ও নির্ভরযোগ্যতা',
    label: 'ইমেইল ও টিকিট সাপোর্ট',
    recommendedFor: ['starter', 'pro', 'enterprise'],
  },
  {
    key: 'priority_whatsapp',
    category: 'support',
    categoryLabel: 'সাপোর্ট ও নির্ভরযোগ্যতা',
    label: '২৪/৭ প্রায়োরিটি হোয়াটসঅ্যাপ সহায়তা',
    recommendedFor: ['pro', 'enterprise'],
  },
  {
    key: 'analytics_report',
    category: 'support',
    categoryLabel: 'সাপোর্ট ও নির্ভরযোগ্যতা',
    label: 'বিস্তারিত ট্রানজেকশন রিপোর্ট ও অ্যানালিটিক্স',
    recommendedFor: ['pro', 'enterprise'],
  },
  {
    key: 'dedicated_manager',
    category: 'support',
    categoryLabel: 'সাপোর্ট ও নির্ভরযোগ্যতা',
    label: 'ডেডিকেটেড একাউন্ট ম্যানেজার',
    recommendedFor: ['enterprise'],
  },
  {
    key: 'sla_uptime',
    category: 'support',
    categoryLabel: 'সাপোর্ট ও নির্ভরযোগ্যতা',
    label: '৯৯.৯% আপটাইম SLA গ্যারান্টি',
    recommendedFor: ['enterprise'],
  },
];

export function inferPlanTier(plan: Partial<PricingPlan>): PlanTier {
  if (
    plan.recommended_tier === 'free' ||
    plan.recommended_tier === 'starter' ||
    plan.recommended_tier === 'pro' ||
    plan.recommended_tier === 'enterprise'
  ) {
    return plan.recommended_tier;
  }
  const key = `${plan.id || ''} ${plan.name || ''}`.toLowerCase();
  if (key.includes('free') || Number(plan.monthly_price) === 0) return 'free';
  if (key.includes('enterprise')) return 'enterprise';
  if (key.includes('starter')) return 'starter';
  if (key.includes('pro')) return 'pro';
  const price = Number(plan.monthly_price) || 0;
  if (price === 0) return 'free';
  if (price <= 600) return 'starter';
  if (price <= 1500) return 'pro';
  return 'enterprise';
}

export function resolvePlanFeatureLabel(
  item: PlanFeatureCatalogItem,
  plan: Pick<PricingPlan, 'store_limit' | 'device_limit' | 'monthly_tx_limit'>
): string {
  if (item.dynamicType === 'store') {
    const count = Number(plan.store_limit) || 1;
    return count >= 999
      ? 'আনলিমিটেড ওয়েবসাইট বা ব্র্যান্ড'
      : `সর্বোচ্চ ${count}টি ওয়েবসাইট বা অনলাইন স্টোর`;
  }
  if (item.dynamicType === 'device') {
    const count = Number(plan.device_limit) || 1;
    return count >= 999
      ? 'আনলিমিটেড অ্যান্ড্রয়েড ডিভাইস পেয়ারিং'
      : `সর্বোচ্চ ${count}টি অ্যান্ড্রয়েড এসএমএস সিঙ্ক ডিভাইস`;
  }
  if (item.dynamicType === 'monthly_tx') {
    const limit = Number(plan.monthly_tx_limit) || 0;
    return limit <= 0
      ? 'আনলিমিটেড মাসিক অর্ডার ও ট্রানজেকশন'
      : `মাসে সর্বোচ্চ ${limit}টি পেমেন্ট রিকোয়েস্ট`;
  }
  return item.label;
}

export function getRecommendedFeatureLabelsForPlan(
  plan: Pick<PricingPlan, 'store_limit' | 'device_limit' | 'monthly_tx_limit' | 'recommended_tier' | 'id' | 'name' | 'monthly_price'>,
  explicitTier?: PlanTier
): string[] {
  const tier = explicitTier || inferPlanTier(plan);
  return PLAN_FEATURE_CATALOG.filter((item) => item.recommendedFor.includes(tier)).map((item) =>
    resolvePlanFeatureLabel(item, plan)
  );
}

export interface PlatformPaymentApiConfig {
  enabled: boolean;
  api_base_url: string;
  app_id: string;
  secret_key: string;
}

export interface SiteSettings {
  logo_url: string; // Custom image logo URL or base64 data URL
  logo_dark_url: string; // Optional dark version, or empty
  logo_height: number; // Image height in pixels (default 42)
  favicon_url: string; // Site favicon URL or data URL
  brand_name: string;
  support_phone: string;
  support_whatsapp: string;
  support_email: string;
  support_hours: string;
  top_banner_enabled: boolean;
  top_banner_interval_ms: number;
  top_banner_slides: BannerSlide[];
  image_banner_enabled: boolean;
  image_banner_interval_ms: number;
  image_banner_slides: ImageBannerSlide[];
  pricing_plans: PricingPlan[];
  platform_payment_api: PlatformPaymentApiConfig;
}

export const defaultBannerSlides: BannerSlide[] = [
  {
    id: 'slide_1',
    badge: 'নতুন',
    title: 'নির্ভর পে ২.০ উন্মুক্ত! আপনার পার্সোনাল বিকাশ ও নগদ সিমেই নিন ইনস্ট্যান্ট অটোমেটেড পেমেন্ট।',
    cta_text: 'এখনই শুরু করুন',
    cta_link: '/signup',
    theme: 'emerald',
    is_active: true,
  },
  {
    id: 'slide_2',
    badge: 'অ্যাপ v2.2',
    title: 'অ্যান্ড্রয়েড অটো-সিঙ্ক অ্যাপ v2.2 এখন লাইভ — Google Play Protect Safe ও ১-ক্লিক অটো আপডেট সুবিধা!',
    cta_text: 'APK ডাউনলোড',
    cta_link: '/download',
    theme: 'indigo',
    is_active: true,
  },
  {
    id: 'slide_3',
    badge: '০% গেটওয়ে ফি',
    title: 'কোনো আলাদা গেটওয়ে চার্জ ছাড়াই সরাসরি নিজের পার্সোনাল বা এজেন্ট সিমে ১০০% পেমেন্ট নিন।',
    cta_text: 'প্যাকেজ দেখুন',
    cta_link: '/#pricing',
    theme: 'amber',
    is_active: true,
  },
];

export const defaultImageBannerSlides: ImageBannerSlide[] = [
  {
    id: 'img_slide_1',
    image_url: '/banners/slide-1.svg',
    title: 'বিকাশ ও নগদে স্বয়ংক্রিয় পেমেন্ট সমাধান — নির্ভর পে ২.০',
    link_url: '/signup',
    is_active: true,
  },
  {
    id: 'img_slide_2',
    image_url: '/banners/slide-2.svg',
    title: 'নির্ভর পে অ্যান্ড্রয়েড অ্যাপ v2.2 ডাউনলোড করুন',
    link_url: '/download',
    is_active: true,
  },
];

export const defaultPricingPlans: PricingPlan[] = [
  {
    id: 'free',
    name: 'Free',
    tagline: 'শুরু করার জন্য ফ্রি প্ল্যান',
    monthly_price: 0,
    yearly_price: 0,
    store_limit: 1,
    device_limit: 1,
    monthly_tx_limit: 50,
    popular: false,
    cta_text: 'ফ্রি প্ল্যান বেছে নিন',
    features: [
      'সর্বোচ্চ ১টি ওয়েবসাইট বা স্টোর',
      'সর্বোচ্চ ১টি অ্যান্ড্রয়েড ফোন কানেক্ট',
      'মাসে সর্বোচ্চ ৫০টি অর্ডার লিমিট',
      'বিকাশ ও নগদ অটো ভেরিফিকেশন',
      'কমিউনিটি সাপোর্ট',
    ],
    is_active: true,
  },
  {
    id: 'starter',
    name: 'Starter',
    tagline: 'স্টার্টআপ ও নতুনদের জন্য',
    monthly_price: 499,
    yearly_price: 4990,
    store_limit: 1,
    device_limit: 1,
    popular: false,
    cta_text: '৭ দিনের ফ্রি ট্রায়াল শুরু করুন',
    features: [
      '১টি ওয়েবসাইট বা অনলাইন স্টোর',
      '১টি অ্যান্ড্রয়েড এসএমএস সিঙ্ক ফোন',
      'বিকাশ ও নগদ অটোমেটেড ভেরিফিকেশন',
      'আনলিমিটেড ট্রানজেকশন প্রসেসিং',
      '০% কোনো গেটওয়ে কমিশন নেই',
    ],
    is_active: true,
  },
  {
    id: 'pro',
    name: 'Pro',
    tagline: 'গ্রোয়িং ব্যবসার জন্য',
    monthly_price: 999,
    yearly_price: 9990,
    store_limit: 3,
    device_limit: 3,
    popular: true,
    cta_text: '৭ দিনের ফ্রি ট্রায়াল শুরু করুন',
    features: [
      '৩টি ওয়েবসাইট বা অনলাইন স্টোর',
      '৩টি অ্যান্ড্রয়েড ফোন (মাল্টি-সিম)',
      'বিকাশ, নগদ, রকেট ও উপায় অল-ইন-ওয়ান',
      'ইনস্ট্যান্ট রিয়েল-টাইম ওয়েব হুক ও রিট্রাই',
      'WooCommerce প্লাগইন ও REST API',
      '২৪/৭ প্রায়োরিটি হোয়াটসঅ্যাপ সহায়তা',
    ],
    is_active: true,
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    tagline: 'বড় প্রতিষ্ঠান ও হাই ভলিউম',
    monthly_price: 1999,
    yearly_price: 19990,
    store_limit: 999,
    device_limit: 999,
    popular: false,
    cta_text: '৭ দিনের ফ্রি ট্রায়াল শুরু করুন',
    features: [
      'আনলিমিটেড ওয়েবসাইট বা ব্র্যান্ড',
      'আনলিমিটেড অ্যান্ড্রয়েড ফোন পেয়ারিং',
      'সকল পেমেন্ট গেটওয়ে আনলিমিটেড ভলিউম',
      'ডেডিকেটেড একাউন্ট ম্যানেজার',
      '৯৯.৯% আপটাইম SLA গ্যারান্টি',
    ],
    is_active: true,
  },
];

export const defaultPlatformPaymentApi: PlatformPaymentApiConfig = {
  enabled: false,
  api_base_url: 'https://nirvorpay.xyz',
  app_id: '',
  secret_key: '',
};

export const defaultSiteSettings: SiteSettings = {
  logo_url: '/logo.svg',
  logo_dark_url: '/logo-dark.svg',
  logo_height: 42,
  favicon_url: '/logo.svg',
  brand_name: 'নির্ভর পে (Nirvor Pay)',
  support_phone: '',
  support_whatsapp: '',
  support_email: 'support@nirvorpay.xyz',
  support_hours: 'সকাল ১০টা – রাত ১০টা (২৪/৭ অনলাইন)',
  top_banner_enabled: true,
  top_banner_interval_ms: 4500,
  top_banner_slides: defaultBannerSlides,
  image_banner_enabled: true,
  image_banner_interval_ms: 4500,
  image_banner_slides: defaultImageBannerSlides,
  pricing_plans: defaultPricingPlans,
  platform_payment_api: defaultPlatformPaymentApi,
};
