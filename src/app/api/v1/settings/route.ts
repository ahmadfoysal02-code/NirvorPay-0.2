import { NextResponse } from 'next/server';
import { getSiteSettings } from '@/lib/siteSettings';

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
