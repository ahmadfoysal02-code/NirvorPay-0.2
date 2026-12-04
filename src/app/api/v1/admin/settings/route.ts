import { NextRequest, NextResponse } from 'next/server';
import { getSiteSettings, updateSiteSettings } from '@/lib/siteSettings';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const settings = await getSiteSettings();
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
  try {
    const body = await req.json();
    const { 
      logo_url, 
      logo_dark_url, 
      logo_height, 
      brand_name 
    } = body;

    const updated = await updateSiteSettings({
      ...(typeof logo_url === 'string' ? { logo_url } : {}),
      ...(typeof logo_dark_url === 'string' ? { logo_dark_url } : {}),
      ...(typeof logo_height === 'number' ? { logo_height } : {}),
      ...(typeof brand_name === 'string' ? { brand_name } : {}),
    });

    return NextResponse.json({
      success: true,
      message: 'ইমেজ লোগো সেটিংস সফলভাবে আপডেট করা হয়েছে।',
      settings: updated,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || 'সেটিংস আপডেট ব্যর্থ হয়েছে।' },
      { status: 500 }
    );
  }
}
