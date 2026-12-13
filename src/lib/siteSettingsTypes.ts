import {
  PlanTier,
  SystemFeatureKey,
  normalizePlanFeatureConfig,
} from './planFeatures';

export * from './planFeatures';

export type BannerTheme = 'emerald' | 'indigo' | 'amber' | 'rose' | 'slate';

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
  feature_keys?: SystemFeatureKey[];
  known_feature_keys?: SystemFeatureKey[];
  popular: boolean;
  cta_text: string;
  features: string[];
  is_active: boolean;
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
  normalizePlanFeatureConfig({
    id: 'free',
    name: 'Free',
    tagline: 'শুরু করার জন্য ফ্রি প্ল্যান',
    monthly_price: 0,
    yearly_price: 0,
    store_limit: 1,
    device_limit: 1,
    monthly_tx_limit: 50,
    recommended_tier: 'free',
    popular: false,
    cta_text: 'ফ্রি প্ল্যান বেছে নিন',
    features: [],
    is_active: true,
  }),
  normalizePlanFeatureConfig({
    id: 'starter',
    name: 'Starter',
    tagline: 'স্টার্টআপ ও নতুনদের জন্য',
    monthly_price: 499,
    yearly_price: 4990,
    store_limit: 1,
    device_limit: 1,
    monthly_tx_limit: 0,
    recommended_tier: 'starter',
    popular: false,
    cta_text: 'প্যাকেজটি নিন',
    features: [],
    is_active: true,
  }),
  normalizePlanFeatureConfig({
    id: 'pro',
    name: 'Pro',
    tagline: 'গ্রোয়িং ব্যবসার জন্য',
    monthly_price: 999,
    yearly_price: 9990,
    store_limit: 3,
    device_limit: 3,
    monthly_tx_limit: 0,
    recommended_tier: 'pro',
    popular: true,
    cta_text: 'প্যাকেজটি নিন',
    features: [],
    is_active: true,
  }),
  normalizePlanFeatureConfig({
    id: 'enterprise',
    name: 'Enterprise',
    tagline: 'বড় প্রতিষ্ঠান ও হাই ভলিউম',
    monthly_price: 1999,
    yearly_price: 19990,
    store_limit: 999,
    device_limit: 999,
    monthly_tx_limit: 0,
    recommended_tier: 'enterprise',
    popular: false,
    cta_text: 'প্যাকেজটি নিন',
    features: [],
    is_active: true,
  }),
];

export const defaultPlatformPaymentApi: PlatformPaymentApiConfig = {
  enabled: false,
  api_base_url: 'https://nirvorpay.xyz',
  app_id: '',
  secret_key: '',
};

export const defaultSiteSettings: SiteSettings = {
  logo_url: '/logo.png',
  logo_dark_url: '/logo-dark.png',
  logo_height: 40,
  favicon_url: '/logo-icon.png',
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
