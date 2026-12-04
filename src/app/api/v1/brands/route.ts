import { NextRequest, NextResponse } from 'next/server';
import { getBrandsAsync, createBrand, updateBrand, deleteBrandAsync, getBrandByIdAsync } from '@/lib/db';
import { syncBrandToSupabase } from '@/lib/supabaseSync';
import { getSessionFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ success: false, message: 'লগইন আবশ্যক।' }, { status: 401 });
  }

  const brands = await getBrandsAsync(session.merchantId);
  return NextResponse.json({ success: true, brands });
}

export async function POST(req: NextRequest) {
  try {
    const session = getSessionFromRequest(req);
    if (!session) {
      return NextResponse.json({ success: false, message: 'লগইন আবশ্যক।' }, { status: 401 });
    }

    const body = await req.json();
    if (!body.name || !body.name.trim()) {
      return NextResponse.json({ success: false, message: 'ব্র্যান্ড বা স্টোরের নাম আবশ্যক।' }, { status: 400 });
    }

    const brand = createBrand({
      ...body,
      merchant_id: session.merchantId,
    });
    await syncBrandToSupabase(brand);
    return NextResponse.json({ success: true, brand, message: 'নতুন ব্র্যান্ড সফলভাবে যুক্ত হয়েছে!' });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = getSessionFromRequest(req);
    if (!session) {
      return NextResponse.json({ success: false, message: 'লগইন আবশ্যক।' }, { status: 401 });
    }

    const body = await req.json();
    const { id, ...data } = body;
    if (!id) return NextResponse.json({ success: false, message: 'Brand ID required' }, { status: 400 });

    const existing = await getBrandByIdAsync(id);
    if (!existing || existing.merchant_id !== session.merchantId) {
      return NextResponse.json({ success: false, message: 'ব্র্যান্ডের অনুমতি নেই।' }, { status: 403 });
    }

    const brand = updateBrand(id, data);
    if (brand) await syncBrandToSupabase(brand);
    return NextResponse.json({ success: true, brand, message: 'ব্র্যান্ডের তথ্য সফলভাবে আপডেট হয়েছে!' });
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
    if (!id) return NextResponse.json({ success: false, message: 'Brand ID is required' }, { status: 400 });

    const existing = await getBrandByIdAsync(id);
    if (!existing || existing.merchant_id !== session.merchantId) {
      return NextResponse.json({ success: false, message: 'ব্র্যান্ডের অনুমতি নেই।' }, { status: 403 });
    }

    const ok = await deleteBrandAsync(id, session.merchantId);
    if (ok) {
      return NextResponse.json({ success: true, message: 'ব্র্যান্ড সফলভাবে মুছে ফেলা হয়েছে।' });
    } else {
      return NextResponse.json({ success: false, message: 'কমপক্ষে ১টি ব্র্যান্ড থাকতে হবে, মুছে ফেলা যাবে না।' }, { status: 400 });
    }
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
