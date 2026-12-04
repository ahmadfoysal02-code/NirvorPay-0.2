import { NextRequest, NextResponse } from 'next/server';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { getAdminSessionFromRequest, hashPassword } from '@/lib/auth';
import { verifyCurrentSuperAdminPin } from '@/lib/adminPin';

export async function POST(req: NextRequest) {
  const admin = getAdminSessionFromRequest(req);
  if (!admin) {
    return NextResponse.json(
      { success: false, message: 'সুপার অ্যাডমিন লগইন আবশ্যক।' },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const currentPin = String(body?.current_pin || '').trim();
    const newPin = String(body?.new_pin || '').trim();

    if (!currentPin || !newPin) {
      return NextResponse.json(
        { success: false, message: 'বর্তমান পিন এবং নতুন পিন উভয়ই প্রদান করুন।' },
        { status: 400 }
      );
    }

    if (!/^\d{4,12}$/.test(newPin)) {
      return NextResponse.json(
        { success: false, message: 'নতুন পিন অবশ্যই ৪ থেকে ১২ সংখ্যার হতে হবে (শুধু ডিজিট)।' },
        { status: 400 }
      );
    }

    const currentValid = await verifyCurrentSuperAdminPin(currentPin);
    if (!currentValid) {
      return NextResponse.json(
        { success: false, message: 'বর্তমান পিন কোডটি সঠিক নয়।' },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured || !supabase) {
      return NextResponse.json(
        { success: false, message: 'Supabase কনফিগার করা নেই।' },
        { status: 500 }
      );
    }

    const pinHash = hashPassword(newPin);
    const { error } = await supabase.from('site_settings').upsert({
      key: 'super_admin_security',
      value: {
        pin_hash: pinHash,
        updated_at: new Date().toISOString(),
        updated_by: admin.adminEmail,
      },
      updated_at: new Date().toISOString(),
    });

    if (error) {
      return NextResponse.json(
        { success: false, message: `পিন সংরক্ষণ করা যায়নি: ${error.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'সুপার অ্যাডমিন পিন কোড সফলভাবে পরিবর্তন করা হয়েছে!',
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || 'পিন পরিবর্তন ব্যর্থ হয়েছে।' },
      { status: 500 }
    );
  }
}
