import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { createOtpToken } from '@/lib/auth';
import { sendRegistrationOtpEmail } from '@/lib/email';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { getMerchantByEmail } from '@/lib/db';
import { checkRateLimitAsync, recordRateLimitHitAsync, extractClientIp } from '@/lib/securityStore';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const cleanEmail = String(body.email || '').trim().toLowerCase();
    const name = String(body.name || '').trim();

    if (!cleanEmail || !cleanEmail.includes('@')) {
      return NextResponse.json(
        { success: false, message: 'অনুগ্রহ করে সঠিক ইমেইল ঠিকানা দিন।' },
        { status: 400 }
      );
    }

    const ip = extractClientIp(req.headers);
    const rateKey = `${cleanEmail}:${ip}`;
    const rateCheck = await checkRateLimitAsync('otp_signup', rateKey, 15 * 60 * 1000);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { success: false, message: `অনেকবার কোড চাওয়া হয়েছে। অনুগ্রহ করে ${rateCheck.waitSeconds} সেকেন্ড পর চেষ্টা করুন।` },
        { status: 429 }
      );
    }

    // Prevent sending OTP if email is already registered (1 email = 1 account)
    if (getMerchantByEmail(cleanEmail)) {
      return NextResponse.json(
        { success: false, message: 'এই ইমেইল ঠিকানা দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট রয়েছে। লগইন করুন।' },
        { status: 400 }
      );
    }

    if (isSupabaseConfigured && supabase) {
      const { data: existing, error } = await supabase
        .from('merchants')
        .select('id, email')
        .eq('email', cleanEmail)
        .limit(1);

      if (error) {
        console.error('[send-otp Supabase check error]:', error);
        return NextResponse.json(
          { success: false, message: 'ডাটাবেজ যাচাই করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।' },
          { status: 500 }
        );
      }

      if (existing && existing.length > 0) {
        return NextResponse.json(
          { success: false, message: 'এই ইমেইল ঠিকানা দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট রয়েছে। লগইন করুন।' },
          { status: 400 }
        );
      }
    }

    await recordRateLimitHitAsync('otp_signup', rateKey, {
      maxAttempts: 5,
      windowMs: 15 * 60 * 1000,
      blockMs: 15 * 60 * 1000,
    });

    const otpCode = crypto.randomInt(100000, 1000000).toString();
    const sendRes = await sendRegistrationOtpEmail(cleanEmail, otpCode, name);

    if (!sendRes.ok) {
      return NextResponse.json(
        { success: false, message: sendRes.error || 'ইমেইলে ভেরিফিকেশন কোড পাঠানো যায়নি।' },
        { status: 500 }
      );
    }

    const otpToken = createOtpToken(cleanEmail, otpCode);
    return NextResponse.json({
      success: true,
      otp_token: otpToken,
      message: `${cleanEmail} ঠিকানায় ৬-সংখ্যার ভেরিফিকেশন কোড পাঠানো হয়েছে।`,
    });
  } catch (error: any) {
    console.error('[send-otp API Error]:', error);
    return NextResponse.json(
      { success: false, message: 'ভেরিফিকেশন কোড পাঠাতে সমস্যা হয়েছে।' },
      { status: 500 }
    );
  }
}
