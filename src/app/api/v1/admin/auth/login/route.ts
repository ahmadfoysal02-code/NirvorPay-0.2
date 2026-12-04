import { NextRequest, NextResponse } from 'next/server';
import { verifyCurrentSuperAdminPin } from '@/lib/adminPin';
import {
  createAdminSessionToken,
  getAdminCookieOptions,
  getSuperAdminEmail,
} from '@/lib/auth';

const pinAttempts = new Map<string, { count: number; blockedUntil?: number }>();

function getClientIp(req: NextRequest): string {
  return (
    req.headers.get('cf-connecting-ip') ||
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown'
  );
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const now = Date.now();
    const record = pinAttempts.get(ip);

    if (record?.blockedUntil && now < record.blockedUntil) {
      const waitSec = Math.ceil((record.blockedUntil - now) / 1000);
      return NextResponse.json(
        { success: false, message: `অনেকবার ভুল পিন দেওয়া হয়েছে। ${waitSec} সেকেন্ড পর আবার চেষ্টা করুন।` },
        { status: 429 }
      );
    }

    const body = await req.json();
    const pin = String(body?.pin || '').trim();

    if (!/^\d{4,12}$/.test(pin)) {
      return NextResponse.json(
        { success: false, message: 'সঠিক ৪ থেকে ১২ সংখ্যার পিন কোড দিন।' },
        { status: 400 }
      );
    }

    const valid = await verifyCurrentSuperAdminPin(pin);
    if (!valid) {
      const nextCount = (record?.blockedUntil && now >= record.blockedUntil ? 0 : record?.count || 0) + 1;
      pinAttempts.set(ip, {
        count: nextCount,
        ...(nextCount >= 5 ? { blockedUntil: now + 5 * 60 * 1000 } : {}),
      });
      return NextResponse.json(
        { success: false, message: 'ভুল সুপার অ্যাডমিন পিন কোড!' },
        { status: 401 }
      );
    }

    pinAttempts.delete(ip);
    const adminEmail = getSuperAdminEmail();
    const token = createAdminSessionToken(adminEmail, 7);
    const cookieOpts = getAdminCookieOptions(req, 7 * 24 * 60 * 60);

    const res = NextResponse.json({
      success: true,
      message: 'পিন কোড যাচাই সফল হয়েছে! সুপার অ্যাডমিন প্যানেল খুলছে...',
      admin: { email: adminEmail },
    });
    res.cookies.set(cookieOpts.name, token, cookieOpts);
    return res;
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || 'পিন যাচাই সম্পন্ন করা যায়নি।' },
      { status: 500 }
    );
  }
}
