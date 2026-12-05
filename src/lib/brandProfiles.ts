import { supabase, isSupabaseConfigured } from './supabase';

export interface BrandCheckoutProfile {
  logo_url?: string;
  support_phone?: string;
  support_whatsapp?: string;
  support_email?: string;
  bkash_qr_url?: string;
  nagad_qr_url?: string;
  rocket_qr_url?: string;
  upay_qr_url?: string;
}

const PROFILES_KEY = 'brand_checkout_profiles';

// Local isolate fallback store
let memoryProfiles: Record<string, BrandCheckoutProfile> = {};

export function sanitizeBrandLogoUrl(raw?: string): string {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (val.startsWith('data:image/')) {
    return val.length <= 2_000_000 ? val : '';
  }
  if (/^https?:\/\//i.test(val) || val.startsWith('/')) {
    return val.slice(0, 1000);
  }
  return '';
}

function normalizeProfile(input: any): BrandCheckoutProfile {
  return {
    logo_url: sanitizeBrandLogoUrl(input?.logo_url),
    support_phone: String(input?.support_phone || '').trim().slice(0, 60),
    support_whatsapp: String(input?.support_whatsapp || '').trim().slice(0, 60),
    support_email: String(input?.support_email || '').trim().slice(0, 120),
    bkash_qr_url: sanitizeBrandLogoUrl(input?.bkash_qr_url),
    nagad_qr_url: sanitizeBrandLogoUrl(input?.nagad_qr_url),
    rocket_qr_url: sanitizeBrandLogoUrl(input?.rocket_qr_url),
    upay_qr_url: sanitizeBrandLogoUrl(input?.upay_qr_url),
  };
}

export async function getAllBrandCheckoutProfiles(): Promise<Record<string, BrandCheckoutProfile>> {
  if (!isSupabaseConfigured || !supabase) {
    return memoryProfiles;
  }

  try {
    const { data, error } = await supabase
      .from('site_settings')
      .select('value')
      .eq('key', PROFILES_KEY)
      .maybeSingle();

    if (!error && data?.value && typeof data.value === 'object') {
      memoryProfiles = data.value as Record<string, BrandCheckoutProfile>;
      return memoryProfiles;
    }
  } catch (err) {
    console.warn('[brandProfiles read fallback]:', err);
  }

  return memoryProfiles;
}

export async function getBrandCheckoutProfile(brandId: string): Promise<BrandCheckoutProfile> {
  if (!brandId) return {};
  const all = await getAllBrandCheckoutProfiles();
  return normalizeProfile(all[brandId] || {});
}

export async function saveBrandCheckoutProfile(
  brandId: string,
  patch: Partial<BrandCheckoutProfile>
): Promise<BrandCheckoutProfile> {
  const all = await getAllBrandCheckoutProfiles();
  const nextProfile = normalizeProfile({
    ...(all[brandId] || {}),
    ...patch,
  });

  const nextAll: Record<string, BrandCheckoutProfile> = {
    ...all,
    [brandId]: nextProfile,
  };
  memoryProfiles = nextAll;

  if (isSupabaseConfigured && supabase) {
    try {
      const { error } = await supabase.from('site_settings').upsert(
        {
          key: PROFILES_KEY,
          value: nextAll,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'key' }
      );
      if (error) {
        console.error('[brandProfiles Supabase upsert error]:', error);
      }
    } catch (err) {
      console.warn('[brandProfiles save error]:', err);
    }
  }

  return nextProfile;
}

export async function deleteBrandCheckoutProfile(brandId: string): Promise<void> {
  if (!brandId) return;
  const all = await getAllBrandCheckoutProfiles();
  if (!(brandId in all)) return;

  const nextAll = { ...all };
  delete nextAll[brandId];
  memoryProfiles = nextAll;

  if (isSupabaseConfigured && supabase) {
    try {
      await supabase.from('site_settings').upsert(
        {
          key: PROFILES_KEY,
          value: nextAll,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'key' }
      );
    } catch {}
  }
}
