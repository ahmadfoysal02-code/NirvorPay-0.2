import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromRequest } from '@/lib/auth';
import { getMerchantByIdAsync } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const session = getSessionFromRequest(req);
    if (!session || !session.merchantId) {
      return NextResponse.json({
        success: false,
        authenticated: false,
        merchant: null,
      }, { status: 401 });
    }

    const merchant = await getMerchantByIdAsync(session.merchantId);
    if (!merchant) {
      return NextResponse.json({
        success: false,
        authenticated: false,
        merchant: null,
        message: 'মার্চেন্ট পাওয়া যায়নি।',
      }, { status: 401 });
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
