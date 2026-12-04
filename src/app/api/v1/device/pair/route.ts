import { NextRequest, NextResponse } from 'next/server';
import { pairDeviceWithCodeAsync } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { pairing_code, device_name, sim_operator, app_version } = body;

    if (!pairing_code) {
      return NextResponse.json(
        { success: false, message: 'Pairing code is required.' },
        { status: 400 }
      );
    }

    const result = await pairDeviceWithCodeAsync(String(pairing_code).trim(), {
      device_name: device_name || 'Android Device',
      sim_operator,
      app_version,
    });

    if (result.success) {
      return NextResponse.json({
        success: true,
        message: result.message,
        device_token: result.device_token,
        brand_name: result.brand?.name,
        brand_id: result.brand?.id,
      });
    } else {
      return NextResponse.json(
        { success: false, message: result.message },
        { status: 400 }
      );
    }
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
