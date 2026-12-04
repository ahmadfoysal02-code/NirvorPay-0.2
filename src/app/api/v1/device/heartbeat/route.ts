import { NextRequest, NextResponse } from 'next/server';
import { recordDeviceHeartbeatAsync } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization') || '';
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();

    if (!token) {
      return NextResponse.json({ success: false, message: 'Missing device authorization token' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const { battery_level, is_charging, network_type } = body;

    const ok = await recordDeviceHeartbeatAsync(token, {
      battery_level: battery_level !== undefined ? Number(battery_level) : undefined,
      is_charging: Boolean(is_charging),
      network_type,
    });

    if (ok) {
      return NextResponse.json({ success: true, timestamp: new Date().toISOString() });
    } else {
      return NextResponse.json({ success: false, message: 'Device token not recognized' }, { status: 403 });
    }
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
