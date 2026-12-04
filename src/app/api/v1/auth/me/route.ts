import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromRequest, getSessionCookieOptions } from '@/lib/auth';
import { getMerchantByIdAsync } from '@/lib/db';

function unauthenticatedResponse(req: NextRequest, message?: string) {
  const res = NextResponse.json(
    {
      success: false,
      authenticated: false,
      merchant: null,
      ...(message ? { message } : {}),
    },
    { status: 401 }
  );
  res.cookies.set({
    ...getSessionCookieOptions(req, 0),
    value: '',
  });
  return res;
}

export async function GET(req: NextRequest) {
  try {
    const session = getSessionFromRequest(req);
    if (!session || !session.merchantId) {
      return unauthenticatedResponse(req);
    }

    const merchant = await getMerchantByIdAsync(session.merchantId);
    if (!merchant) {
      return unauthenticatedResponse(req, 'মার্চেন্ট পাওয়া যায়নি।');
    }

    return NextResponse.json({
      success: true,
      authenticated: true,
      merchant,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, authenticated: false, message: 'সার্ভার এরর' },
      { status: 500 }
    );
  }
}
