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

export interface SiteSettings {
  logo_url: string; // Custom image logo URL or base64 data URL
  logo_dark_url: string; // Optional dark version, or empty
  logo_height: number; // Image height in pixels (default 42)
  brand_name: string;
  top_banner_enabled: boolean;
  top_banner_interval_ms: number;
  top_banner_slides: BannerSlide[];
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

export const defaultSiteSettings: SiteSettings = {
  logo_url: '/logo.svg',
  logo_dark_url: '/logo-dark.svg',
  logo_height: 42,
  brand_name: 'নির্ভর পে (Nirvor Pay)',
  top_banner_enabled: true,
  top_banner_interval_ms: 4500,
  top_banner_slides: defaultBannerSlides,
};
