import { NextRequest, NextResponse } from 'next/server';
import { verifyOtpToken } from '@/lib/auth';
import { resetMerchantPasswordByEmailAsync } from '@/lib/db';
import {
  consumeOtpNonceOnceAsync,
  clearRateLimitAsync,
  extractClientIp,
} from '@/lib/securityStore';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const cleanEmail = String(body.email || '').trim().toLowerCase();
    const otpCode = String(body.otp_code || '').trim();
    const otpToken = String(body.otp_token || '').trim();
    const newPassword = String(body.new_password || '').trim();

    if (!cleanEmail || !otpCode || !otpToken || newPassword.length < 6) {
      return NextResponse.json(
        { success: false, message: 'ইমেইল, ভেরিফিকেশন কোড ও কমপক্ষে ৬ অক্ষরের নতুন পাসওয়ার্ড দিন।' },
        { status: 400 }
      );
    }

    const otpCheck = verifyOtpToken(otpToken, cleanEmail, otpCode, 'reset');
    if (!otpCheck.valid || !otpCheck.nonce || !otpCheck.exp) {
      return NextResponse.json(
        { success: false, message: otpCheck.message || 'ভেরিফিকেশন কোড সঠিক নয়।' },
        { status: 400 }
      );
    }

    const freshNonce = await consumeOtpNonceOnceAsync(otpCheck.nonce, otpCheck.exp);
    if (!freshNonce) {
      return NextResponse.json(
        { success: false, message: 'এই কোডটি ইতিমধ্যে ব্যবহার করা হয়েছে। নতুন কোড নিন।' },
        { status: 400 }
      );
    }

    const res = await resetMerchantPasswordByEmailAsync(cleanEmail, newPassword);
    if (!res.success) {
      return NextResponse.json({ success: false, message: res.message }, { status: 400 });
    }

    const ip = extractClientIp(req.headers);
    await clearRateLimitAsync('merchant_login', `${cleanEmail}:${ip}`);
    await clearRateLimitAsync('merchant_login', ip);

    return NextResponse.json({
      success: true,
      message: res.message,
    });
  } catch (error: any) {
    console.error('[reset-password API Error]:', error);
    return NextResponse.json(
      { success: false, message: 'পাসওয়ার্ড রিসেট সম্পন্ন করা যায়নি।' },
      { status: 500 }
    );
  }
}
