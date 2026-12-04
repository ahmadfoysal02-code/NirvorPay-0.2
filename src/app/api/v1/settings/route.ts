import { NextResponse } from 'next/server';
import { getSiteSettings, sanitizePublicSiteSettings } from '@/lib/siteSettings';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const settings = await getSiteSettings(true);
    return NextResponse.json(
      {
        success: true,
        settings: sanitizePublicSiteSettings(settings),
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        },
      }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}
