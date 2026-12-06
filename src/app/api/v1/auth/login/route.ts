import { NextRequest, NextResponse } from 'next/server';
import { authenticateMerchantAsync } from '@/lib/db';
import { createSessionToken, getSessionCookieOptions } from '@/lib/auth';
import {
  checkRateLimitAsync,
  recordRateLimitHitAsync,
  clearRateLimitAsync,
  extractClientIp,
} from '@/lib/securityStore';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const identifier = (body.identifier || body.email || body.phone || '').trim();
    const password = (body.password || '').trim();

    if (!identifier || !password) {
      return NextResponse.json(
        { success: false, message: 'ইমেইল বা মোবাইল নম্বর এবং পাসওয়ার্ড প্রদান করুন।' },
        { status: 400 }
      );
    }

    const ip = extractClientIp(req.headers);
    const rateKey = `${identifier.toLowerCase()}:${ip}`;
    const rateCheck = await checkRateLimitAsync('merchant_login', rateKey, 15 * 60 * 1000);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: `অনেকবার ভুল চেষ্টা করা হয়েছে। অনুগ্রহ করে ${rateCheck.waitSeconds} সেকেন্ড পর আবার চেষ্টা করুন।`,
        },
        { status: 429 }
      );
    }

    const result = await authenticateMerchantAsync(identifier, password);
    if (!result.success || !result.merchant) {
      await recordRateLimitHitAsync('merchant_login', rateKey, {
        maxAttempts: 5,
        windowMs: 15 * 60 * 1000,
        blockMs: 5 * 60 * 1000,
      });
      return NextResponse.json(
        { success: false, message: result.message },
        { status: 401 }
      );
    }

    await clearRateLimitAsync('merchant_login', rateKey);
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
    console.error('[Login API Error]:', error);
    return NextResponse.json(
      { success: false, message: 'লগইন করতে সমস্যা হয়েছে।' },
      { status: 500 }
    );
  }
}
