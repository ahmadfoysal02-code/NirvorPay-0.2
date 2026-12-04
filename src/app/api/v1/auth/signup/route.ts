import { NextRequest, NextResponse } from 'next/server';
import { registerMerchantAsync } from '@/lib/db';
import { createSessionToken, SESSION_COOKIE_NAME } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, phone, password, store_name } = body;

    if (!name || !email || !password) {
      return NextResponse.json(
        { success: false, message: 'নাম, ইমেইল এবং পাসওয়ার্ড পূরণ করা আবশ্যক।' },
        { status: 400 }
      );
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

    const isHttps = req.nextUrl.protocol === 'https:' || req.headers.get('x-forwarded-proto') === 'https';

    // Set HTTP-only cookie
    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: isHttps,
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60, // 30 days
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
