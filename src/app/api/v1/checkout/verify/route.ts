import { NextRequest, NextResponse } from 'next/server';
import { verifyPaymentWithTrxIdAsync, getPaymentRequestAsync } from '@/lib/db';
import {
  checkRateLimitAsync,
  recordRateLimitHitAsync,
  clearRateLimitAsync,
  extractClientIp,
} from '@/lib/securityStore';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { payment_id, trx_id } = body;

    if (!payment_id || !trx_id) {
      return NextResponse.json(
        { success: false, message: 'পেমেন্ট আইডি এবং TrxID প্রয়োজন।' },
        { status: 400 }
      );
    }

    const ip = extractClientIp(req.headers);
    const rateKey = `${payment_id}:${ip}`;
    const rateCheck = await checkRateLimitAsync('checkout_verify', rateKey, 10 * 60 * 1000);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: `নিরাপত্তার স্বার্থে আপনার সাবমিশন সাময়িকভাবে ব্লক করা হয়েছে। অনুগ্রহ করে ${rateCheck.waitSeconds} সেকেন্ড পর চেষ্টা করুন।`,
        },
        { status: 429 }
      );
    }

    const result = await verifyPaymentWithTrxIdAsync(payment_id, trx_id);

    if (result.success) {
      await clearRateLimitAsync('checkout_verify', rateKey);
      const payment = await getPaymentRequestAsync(payment_id);
      return NextResponse.json({
        success: true,
        message: result.message,
        status: result.status,
        amount: result.amount,
        trx_id: result.trxId,
        paid_at: result.paidAt,
        redirect_url: payment?.redirect_url || null,
      });
    } else {
      await recordRateLimitHitAsync('checkout_verify', rateKey, {
        maxAttempts: 5,
        windowMs: 10 * 60 * 1000,
        blockMs: 3 * 60 * 1000,
      });
      return NextResponse.json(
        { success: false, message: result.message },
        { status: 400 }
      );
    }
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || 'ভেরিফিকেশন প্রক্রিয়া সম্পন্ন করা যায়নি।' },
      { status: 500 }
    );
  }
}
