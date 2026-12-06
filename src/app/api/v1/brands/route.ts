import { NextRequest, NextResponse } from 'next/server';
import { getBrandsAsync, createBrand, updateBrand, deleteBrandAsync, getBrandByIdAsync } from '@/lib/db';
import { syncBrandToSupabase } from '@/lib/supabaseSync';
import { getSessionFromRequest } from '@/lib/auth';
import { checkStoreLimitForMerchant } from '@/lib/subscriptionLimits';
import {
  getAllBrandCheckoutProfiles,
  saveBrandCheckoutProfile,
  deleteBrandCheckoutProfile,
  BrandCheckoutProfile,
} from '@/lib/brandProfiles';

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ success: false, message: 'লগইন আবশ্যক।' }, { status: 401 });
  }

  const [brands, profiles] = await Promise.all([
    getBrandsAsync(session.merchantId),
    getAllBrandCheckoutProfiles(),
  ]);

  const enrichedBrands = brands.map((b) => ({
    ...b,
    logo_url: profiles[b.id]?.logo_url || '',
    support_phone: profiles[b.id]?.support_phone || '',
    support_whatsapp: profiles[b.id]?.support_whatsapp || '',
    support_email: profiles[b.id]?.support_email || '',
    bkash_qr_url: profiles[b.id]?.bkash_qr_url || '',
    nagad_qr_url: profiles[b.id]?.nagad_qr_url || '',
    rocket_qr_url: profiles[b.id]?.rocket_qr_url || '',
    upay_qr_url: profiles[b.id]?.upay_qr_url || '',
  }));

  return NextResponse.json({ success: true, brands: enrichedBrands });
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

    const limitCheck = await checkStoreLimitForMerchant(session.merchantId);
    if (!limitCheck.allowed) {
      return NextResponse.json({ success: false, message: limitCheck.message }, { status: 403 });
    }

    const {
      logo_url,
      support_phone,
      support_whatsapp,
      support_email,
      bkash_qr_url,
      nagad_qr_url,
      rocket_qr_url,
      upay_qr_url,
      ...brandPayload
    } = body;

    const brand = createBrand({
      ...brandPayload,
      merchant_id: session.merchantId,
    });
    await syncBrandToSupabase(brand);

    const profilePatch: BrandCheckoutProfile = {};
    if (logo_url !== undefined) profilePatch.logo_url = logo_url;
    if (support_phone !== undefined) profilePatch.support_phone = support_phone;
    if (support_whatsapp !== undefined) profilePatch.support_whatsapp = support_whatsapp;
    if (support_email !== undefined) profilePatch.support_email = support_email;
    if (bkash_qr_url !== undefined) profilePatch.bkash_qr_url = bkash_qr_url;
    if (nagad_qr_url !== undefined) profilePatch.nagad_qr_url = nagad_qr_url;
    if (rocket_qr_url !== undefined) profilePatch.rocket_qr_url = rocket_qr_url;
    if (upay_qr_url !== undefined) profilePatch.upay_qr_url = upay_qr_url;

    const savedProfile =
      Object.keys(profilePatch).length > 0
        ? await saveBrandCheckoutProfile(brand.id, profilePatch)
        : {};

    return NextResponse.json({
      success: true,
      brand: { ...brand, ...savedProfile },
      message: 'নতুন ব্র্যান্ড সফলভাবে যুক্ত হয়েছে!',
    });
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
    const {
      id,
      logo_url,
      support_phone,
      support_whatsapp,
      support_email,
      bkash_qr_url,
      nagad_qr_url,
      rocket_qr_url,
      upay_qr_url,
      ...data
    } = body;
    if (!id) return NextResponse.json({ success: false, message: 'Brand ID required' }, { status: 400 });

    const existing = await getBrandByIdAsync(id);
    if (!existing || existing.merchant_id !== session.merchantId) {
      return NextResponse.json({ success: false, message: 'ব্র্যান্ডের অনুমতি নেই।' }, { status: 403 });
    }

    const brand = updateBrand(id, data) || existing;
    await syncBrandToSupabase(brand);

    const profilePatch: BrandCheckoutProfile = {};
    if (logo_url !== undefined) profilePatch.logo_url = logo_url;
    if (support_phone !== undefined) profilePatch.support_phone = support_phone;
    if (support_whatsapp !== undefined) profilePatch.support_whatsapp = support_whatsapp;
    if (support_email !== undefined) profilePatch.support_email = support_email;
    if (bkash_qr_url !== undefined) profilePatch.bkash_qr_url = bkash_qr_url;
    if (nagad_qr_url !== undefined) profilePatch.nagad_qr_url = nagad_qr_url;
    if (rocket_qr_url !== undefined) profilePatch.rocket_qr_url = rocket_qr_url;
    if (upay_qr_url !== undefined) profilePatch.upay_qr_url = upay_qr_url;

    const savedProfile = await saveBrandCheckoutProfile(id, profilePatch);

    return NextResponse.json({
      success: true,
      brand: { ...brand, ...savedProfile },
      message: 'ব্র্যান্ডের তথ্য সফলভাবে আপডেট হয়েছে!',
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
    if (!id) return NextResponse.json({ success: false, message: 'Brand ID is required' }, { status: 400 });

    const existing = await getBrandByIdAsync(id);
    if (!existing || existing.merchant_id !== session.merchantId) {
      return NextResponse.json({ success: false, message: 'ব্র্যান্ডের অনুমতি নেই।' }, { status: 403 });
    }

    const ok = await deleteBrandAsync(id, session.merchantId);
    if (ok) {
      await deleteBrandCheckoutProfile(id);
      return NextResponse.json({ success: true, message: 'ব্র্যান্ড সফলভাবে মুছে ফেলা হয়েছে।' });
    } else {
      return NextResponse.json({ success: false, message: 'কমপক্ষে ১টি ব্র্যান্ড থাকতে হবে, মুছে ফেলা যাবে না।' }, { status: 400 });
    }
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
