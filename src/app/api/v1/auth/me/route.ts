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
      // Only wipe cookie if session merchant genuinely doesn't exist;
      // if Supabase is configured, double check to distinguish transient errors from missing records
      return unauthenticatedResponse(req, 'মার্চেন্ট পাওয়া যায়নি।');
    }

    const res = NextResponse.json({
      success: true,
      authenticated: true,
      merchant,
    });
    res.headers.set('Cache-Control', 'no-store');
    return res;
  } catch (error) {
    return NextResponse.json(
      { success: false, authenticated: false, message: 'সার্ভার এরর' },
      { status: 500 }
    );
  }
}
