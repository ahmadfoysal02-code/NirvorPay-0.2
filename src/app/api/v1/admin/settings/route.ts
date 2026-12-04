import { NextRequest, NextResponse } from 'next/server';
import {
  getSiteSettings,
  updateSiteSettings,
  BannerSlide,
  BannerTheme,
  ImageBannerSlide,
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
      brand_name,
      top_banner_enabled,
      top_banner_interval_ms,
      top_banner_slides,
      image_banner_enabled,
      image_banner_interval_ms,
      image_banner_slides,
    } = body;

    const cleanSlides = sanitizeSlides(top_banner_slides);
    const cleanImageSlides = sanitizeImageSlides(image_banner_slides);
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
      ...(typeof brand_name === 'string' ? { brand_name } : {}),
      ...(typeof top_banner_enabled === 'boolean' ? { top_banner_enabled } : {}),
      ...(typeof interval === 'number' ? { top_banner_interval_ms: interval } : {}),
      ...(cleanSlides ? { top_banner_slides: cleanSlides } : {}),
      ...(typeof image_banner_enabled === 'boolean' ? { image_banner_enabled } : {}),
      ...(typeof imageInterval === 'number' ? { image_banner_interval_ms: imageInterval } : {}),
      ...(cleanImageSlides ? { image_banner_slides: cleanImageSlides } : {}),
    });

    return NextResponse.json({
      success: true,
      message: 'সুপার অ্যাডমিন সেটিংস সফলভাবে সেভ ও লাইভ করা হয়েছে।',
      settings: updated,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || 'সেটিংস আপডেট ব্যর্থ হয়েছে।' },
      { status: 500 }
    );
  }
}
