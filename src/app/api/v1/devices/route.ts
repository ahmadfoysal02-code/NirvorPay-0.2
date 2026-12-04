import { NextRequest, NextResponse } from 'next/server';
import { getDevicesAsync, generateDevicePairingCodeAsync, getRawSmsLogsAsync } from '@/lib/db';
import { getSessionFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ success: false, message: 'লগইন আবশ্যক।' }, { status: 401 });
  }

  const brandId = req.nextUrl.searchParams.get('brand_id') || undefined;
  const includeSms = req.nextUrl.searchParams.get('include_sms') === 'true';

  const devices = await getDevicesAsync(brandId, session.merchantId);
  const smsLogs = includeSms ? await getRawSmsLogsAsync(session.merchantId, brandId, 30) : [];

  return NextResponse.json({
    success: true,
    devices,
    sms_logs: smsLogs,
  });
}

export async function POST(req: NextRequest) {
  try {
    const session = getSessionFromRequest(req);
    if (!session) {
      return NextResponse.json({ success: false, message: 'লগইন আবশ্যক।' }, { status: 401 });
    }

    const body = await req.json();
    const { brand_id } = body;

    const code = await generateDevicePairingCodeAsync(brand_id, session.merchantId);
    return NextResponse.json({
      success: true,
      pairing_code: code,
      message: '৬-সংখ্যার পেয়ারিং কোড সফলভাবে তৈরি হয়েছে। এটি আপনার ফোনে প্রবেশ করান।',
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
