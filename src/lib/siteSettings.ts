import fs from 'fs';
import path from 'path';
import { supabase, isSupabaseConfigured } from './supabase';
import { SiteSettings, defaultSiteSettings } from './siteSettingsTypes';

export * from './siteSettingsTypes';

const dataFilePath = path.join(process.cwd(), 'nirvorpay-data.json');

let cachedSettings: SiteSettings = defaultSiteSettings;
let isLoaded = false;

export async function getSiteSettings(): Promise<SiteSettings> {
  if (isLoaded) {
    return cachedSettings;
  }

  // 1. Try Supabase
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('site_settings')
        .select('value')
        .eq('key', 'global_branding')
        .maybeSingle();

      if (!error && data?.value) {
        cachedSettings = { ...defaultSiteSettings, ...(data.value as Partial<SiteSettings>) };
        isLoaded = true;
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
        cachedSettings = { ...defaultSiteSettings, ...(parsed.site_settings as Partial<SiteSettings>) };
        isLoaded = true;
        return cachedSettings;
      }
    }
  } catch (e) {}

  cachedSettings = defaultSiteSettings;
  isLoaded = true;
  return defaultSiteSettings;
}

export async function updateSiteSettings(settings: Partial<SiteSettings>): Promise<SiteSettings> {
  const current = await getSiteSettings();
  const updated: SiteSettings = {
    ...current,
    ...settings,
  };

  cachedSettings = updated;
  isLoaded = true;

  // 1. Update Supabase
  if (isSupabaseConfigured && supabase) {
    try {
      await supabase.from('site_settings').upsert({
        key: 'global_branding',
        value: updated,
        updated_at: new Date().toISOString(),
      });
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
  } catch (e) {}

  return updated;
}
