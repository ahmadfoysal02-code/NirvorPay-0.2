import fs from 'fs';
import path from 'path';
import { supabase, isSupabaseConfigured } from './supabase';
import {
  SiteSettings,
  defaultSiteSettings,
  defaultBannerSlides,
  defaultImageBannerSlides,
} from './siteSettingsTypes';

export * from './siteSettingsTypes';

const dataFilePath = path.join(process.cwd(), 'nirvorpay-data.json');

let cachedSettings: SiteSettings = defaultSiteSettings;
let lastLoadedAt = 0;

function mergeWithDefaults(partial?: Partial<SiteSettings> | null): SiteSettings {
  if (!partial) return defaultSiteSettings;
  return {
    ...defaultSiteSettings,
    ...partial,
    top_banner_slides: Array.isArray(partial.top_banner_slides)
      ? partial.top_banner_slides
      : defaultBannerSlides,
    image_banner_slides: Array.isArray(partial.image_banner_slides)
      ? partial.image_banner_slides
      : defaultImageBannerSlides,
  };
}

export async function getSiteSettings(forceFresh: boolean = false): Promise<SiteSettings> {
  // Short 3-second micro-cache so concurrent page renders are fast, while Admin updates reflect immediately across Cloudflare isolates
  if (!forceFresh && lastLoadedAt > 0 && Date.now() - lastLoadedAt < 3000) {
    return cachedSettings;
  }

  // 1. Try Supabase (Authoritative across all Cloudflare Worker isolates)
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('site_settings')
        .select('value')
        .eq('key', 'global_branding')
        .maybeSingle();

      if (!error && data?.value) {
        cachedSettings = mergeWithDefaults(data.value as Partial<SiteSettings>);
        lastLoadedAt = Date.now();
        return cachedSettings;
      }
    } catch (e) {
      console.warn('[Supabase getSiteSettings error]:', e);
    }
  }

  // 2. Try Local File
  try {
    if (fs.existsSync(dataFilePath)) {
      const content = fs.readFileSync(dataFilePath, 'utf-8');
      const parsed = JSON.parse(content);
      if (parsed.site_settings) {
        cachedSettings = mergeWithDefaults(parsed.site_settings as Partial<SiteSettings>);
        lastLoadedAt = Date.now();
        return cachedSettings;
      }
    }
  } catch { }

  cachedSettings = defaultSiteSettings;
  lastLoadedAt = Date.now();
  return defaultSiteSettings;
}

export async function updateSiteSettings(settings: Partial<SiteSettings>): Promise<SiteSettings> {
  const current = await getSiteSettings(true);
  const updated: SiteSettings = mergeWithDefaults({
    ...current,
    ...settings,
  });

  cachedSettings = updated;
  lastLoadedAt = Date.now();

  // 1. Update Supabase
  if (isSupabaseConfigured && supabase) {
    try {
      const { error } = await supabase.from('site_settings').upsert({
        key: 'global_branding',
        value: updated,
        updated_at: new Date().toISOString(),
      });
      if (error) {
        console.error('[Supabase updateSiteSettings error]:', error);
      }
    } catch (e) {
      console.error('[Supabase updateSiteSettings error]:', e);
    }
  }

  // 2. Update Local File
  try {
    if (fs.existsSync(dataFilePath)) {
      const content = fs.readFileSync(dataFilePath, 'utf-8');
      const parsed = JSON.parse(content);
      parsed.site_settings = updated;
      fs.writeFileSync(dataFilePath, JSON.stringify(parsed, null, 2), 'utf-8');
    }
  } catch { }

  return updated;
}
