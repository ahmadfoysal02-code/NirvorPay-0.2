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
