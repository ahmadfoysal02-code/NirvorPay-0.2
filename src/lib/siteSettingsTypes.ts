export interface SiteSettings {
  logo_url: string; // Custom image logo URL or base64 data URL
  logo_dark_url: string; // Optional dark version, or empty
  logo_height: number; // Image height in pixels (default 42)
  brand_name: string;
}

export const defaultSiteSettings: SiteSettings = {
  logo_url: '/logo.svg',
  logo_dark_url: '/logo-dark.svg',
  logo_height: 42,
  brand_name: 'নির্ভর পে (Nirvor Pay)',
};
