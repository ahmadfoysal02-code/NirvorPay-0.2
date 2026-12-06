import { NextRequest, NextResponse } from 'next/server';
import { registerMerchantAsync } from '@/lib/db';
import { createSessionToken, getSessionCookieOptions, verifyOtpToken } from '@/lib/auth';
import { consumeOtpNonceOnceAsync } from '@/lib/securityStore';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, phone, password, store_name, otp_code, otp_token } = body;

    if (!name || !email || !password) {
      return NextResponse.json(
        { success: false, message: 'নাম, ইমেইল এবং পাসওয়ার্ড পূরণ করা আবশ্যক।' },
        { status: 400 }
      );
    }

    // Require email OTP verification whenever Resend is configured
    if (process.env.RESEND_API_KEY) {
      if (!otp_code || !otp_token) {
        return NextResponse.json(
          { success: false, message: 'ইমেইলে পাঠানো ৬-সংখ্যার ভেরিফিকেশন কোডটি প্রদান করুন।' },
          { status: 400 }
        );
      }

      const otpCheck = verifyOtpToken(String(otp_token), String(email), String(otp_code), 'signup');
      if (!otpCheck.valid || !otpCheck.nonce || !otpCheck.exp) {
        return NextResponse.json(
          { success: false, message: otpCheck.message || 'ভেরিফিকেশন কোড সঠিক নয়।' },
          { status: 400 }
        );
      }

      const freshNonce = await consumeOtpNonceOnceAsync(otpCheck.nonce, otpCheck.exp);
      if (!freshNonce) {
        return NextResponse.json(
          { success: false, message: 'এই কোডটি ইতিমধ্যে ব্যবহার করা হয়েছে। নতুন কোড নিন।' },
          { status: 400 }
        );
      }
    }

    const result = await registerMerchantAsync({
      name,
      email,
      phone,
      password,
      store_name,
    });

    if (!result.success || !result.merchant) {
      return NextResponse.json(
        { success: false, message: result.message },
        { status: 400 }
      );
    }

    // Create session token
    const token = createSessionToken(result.merchant.id);

    const response = NextResponse.json({
      success: true,
      message: result.message,
      merchant: result.merchant,
      token,
    });

    response.cookies.set({
      ...getSessionCookieOptions(req, 30 * 24 * 60 * 60),
      value: token,
    });

    return response;
  } catch (error: any) {
    console.error('[Signup API Error]:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'সার্ভারে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।' },
      { status: 500 }
    );
  }
}
