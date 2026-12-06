import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { createOtpToken } from '@/lib/auth';
import { sendPasswordResetOtpEmail } from '@/lib/email';
import { getMerchantByEmailAsync } from '@/lib/db';
import {
  checkRateLimitAsync,
  recordRateLimitHitAsync,
  extractClientIp,
} from '@/lib/securityStore';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const cleanEmail = String(body.email || '').trim().toLowerCase();

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return NextResponse.json(
        { success: false, message: 'অনুগ্রহ করে সঠিক ইমেইল ঠিকানা দিন।' },
        { status: 400 }
      );
    }

    const ip = extractClientIp(req.headers);
    const rateKey = `${cleanEmail}:${ip}`;
    const rateCheck = await checkRateLimitAsync('otp_reset', rateKey, 15 * 60 * 1000);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: `অনেকবার কোড চাওয়া হয়েছে। অনুগ্রহ করে ${rateCheck.waitSeconds} সেকেন্ড পর চেষ্টা করুন।`,
        },
        { status: 429 }
      );
    }

    const merchant = await getMerchantByEmailAsync(cleanEmail);
    if (!merchant) {
      await recordRateLimitHitAsync('otp_reset', rateKey, {
        maxAttempts: 5,
        windowMs: 15 * 60 * 1000,
        blockMs: 15 * 60 * 1000,
      });
      return NextResponse.json(
        { success: false, message: 'এই ইমেইল ঠিকানা দিয়ে কোনো মার্চেন্ট অ্যাকাউন্ট পাওয়া যায়নি।' },
        { status: 404 }
      );
    }

    await recordRateLimitHitAsync('otp_reset', rateKey, {
      maxAttempts: 5,
      windowMs: 15 * 60 * 1000,
      blockMs: 15 * 60 * 1000,
    });

    const otpCode = crypto.randomInt(100000, 1000000).toString();
    const sendRes = await sendPasswordResetOtpEmail(cleanEmail, otpCode, merchant.name);
    if (!sendRes.ok) {
      return NextResponse.json(
        { success: false, message: sendRes.error || 'ইমেইলে রিসেট কোড পাঠানো যায়নি।' },
        { status: 500 }
      );
    }

    const otpToken = createOtpToken(cleanEmail, otpCode, 10 * 60 * 1000, 'reset');
    return NextResponse.json({
      success: true,
      otp_token: otpToken,
      message: `${cleanEmail} ঠিকানায় ৬-সংখ্যার পাসওয়ার্ড রিসেট কোড পাঠানো হয়েছে।`,
    });
  } catch (error: any) {
    console.error('[forgot-password API Error]:', error);
    return NextResponse.json(
      { success: false, message: 'রিসেট কোড পাঠাতে সমস্যা হয়েছে।' },
      { status: 500 }
    );
  }
}
