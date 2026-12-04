import { NextRequest, NextResponse } from 'next/server';
import { getAdminSessionFromRequest } from '@/lib/auth';
import { getBrandByAppIdAsync } from '@/lib/db';

export async function POST(req: NextRequest) {
  const admin = getAdminSessionFromRequest(req);
  if (!admin) {
    return NextResponse.json({ success: false, message: 'সুপার অ্যাডমিন লগইন আবশ্যক।' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const appId = String(body?.app_id || '').trim();
    const secretKey = String(body?.secret_key || '').trim();

    if (!appId || !secretKey) {
      return NextResponse.json(
        { success: false, message: 'App ID এবং Secret Key উভয়ই দিন।' },
        { status: 400 }
      );
    }

    const brand = await getBrandByAppIdAsync(appId);
    if (!brand) {
      return NextResponse.json(
        { success: false, message: 'এই App ID দিয়ে কোনো সক্রিয় ব্র্যান্ড পাওয়া যায়নি।' },
        { status: 404 }
      );
    }

    if (brand.secret_key.trim() !== secretKey) {
      return NextResponse.json(
        { success: false, message: 'Secret Key সঠিক নয়।' },
        { status: 403 }
      );
    }

    if (!brand.is_active) {
      return NextResponse.json(
        { success: false, message: 'ব্র্যান্ডটি বর্তমানে নিষ্ক্রিয় আছে।' },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      brand_name: brand.name,
      message: `সংযোগ সফল! "${brand.name}" ব্র্যান্ডের সাথে নির্ভর পে অটো গেটওয়ে যাচাই হয়েছে।`,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || 'টেস্ট ব্যর্থ হয়েছে।' },
      { status: 500 }
    );
  }
}
