import { NextRequest, NextResponse } from 'next/server';
import { getDevicesAsync, generateDevicePairingCodeAsync, getRawSmsLogsAsync, deleteDeviceAsync } from '@/lib/db';
import { getSessionFromRequest } from '@/lib/auth';
import { checkDeviceLimitForMerchant } from '@/lib/subscriptionLimits';

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ success: false, message: 'লগইন আবশ্যক।' }, { status: 401 });
  }

  const brandId = req.nextUrl.searchParams.get('brand_id') || undefined;
  const includeSms = req.nextUrl.searchParams.get('include_sms') === 'true';

  const allDevices = await getDevicesAsync(brandId, session.merchantId);
  // Show only currently connected (online) devices; hide disconnected/offline ones
  const devices = allDevices.filter((d) => d.status === 'online');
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

    const limitCheck = await checkDeviceLimitForMerchant(session.merchantId);
    if (!limitCheck.allowed) {
      return NextResponse.json({ success: false, message: limitCheck.message }, { status: 403 });
    }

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

export async function DELETE(req: NextRequest) {
  try {
    const session = getSessionFromRequest(req);
    if (!session) {
      return NextResponse.json({ success: false, message: 'লগইন আবশ্যক।' }, { status: 401 });
    }

    const id = req.nextUrl.searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, message: 'Device ID required' }, { status: 400 });
    }

    const removed = await deleteDeviceAsync(id, session.merchantId);
    if (!removed) {
      return NextResponse.json({ success: false, message: 'ডিভাইস খুঁজে পাওয়া যায়নি বা অনুমতি নেই।' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: 'ডিভাইস সফলভাবে ডিসকানেক্ট করা হয়েছে।',
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
