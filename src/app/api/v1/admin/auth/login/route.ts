import { NextRequest, NextResponse } from 'next/server';
import { authenticateMerchantAsync } from '@/lib/db';
import {
  createAdminSessionToken,
  getAdminCookieOptions,
  getSuperAdminEmail,
} from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body?.email || '').trim().toLowerCase();
    const password = String(body?.password || '');

    if (!email || !password) {
      return NextResponse.json(
        { success: false, message: 'সুপার অ্যাডমিন ইমেইল এবং পাসওয়ার্ড দিন।' },
        { status: 400 }
      );
    }

    const allowedAdminEmail = getSuperAdminEmail();
    if (email !== allowedAdminEmail) {
      return NextResponse.json(
        { success: false, message: 'সুপার অ্যাডমিন অ্যাক্সেস অনুমোদিত নয়।' },
        { status: 403 }
      );
    }

    const configuredAdminPassword = process.env.SUPER_ADMIN_PASSWORD;
    let isValid = false;

    if (configuredAdminPassword && password === configuredAdminPassword) {
      isValid = true;
    } else {
      const authRes = await authenticateMerchantAsync(email, password);
      if (authRes.success) {
        isValid = true;
      }
    }

    if (!isValid) {
      return NextResponse.json(
        { success: false, message: 'ভুল সুপার অ্যাডমিন ইমেইল বা পাসওয়ার্ড।' },
        { status: 401 }
      );
    }

    const token = createAdminSessionToken(email, 7);
    const res = NextResponse.json({
      success: true,
      message: 'সুপার অ্যাডমিন লগইন সফল হয়েছে!',
      admin: { email },
    });
    res.cookies.set(getAdminCookieOptions(req, 7 * 24 * 60 * 60).name, token, getAdminCookieOptions(req, 7 * 24 * 60 * 60));
    return res;
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || 'লগইন সম্পন্ন করা যায়নি।' },
      { status: 500 }
    );
  }
}
