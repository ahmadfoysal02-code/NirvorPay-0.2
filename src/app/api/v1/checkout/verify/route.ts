import { NextRequest, NextResponse } from 'next/server';
import { verifyPaymentWithTrxIdAsync, getPaymentRequestAsync } from '@/lib/db';

// Rate Limiter Store: payment_id -> { attempts: number, lastAttempt: number, blockedUntil?: number }
const attemptsMap = new Map<string, { attempts: number; lastAttempt: number; blockedUntil?: number }>();

function checkRateLimit(paymentId: string): { allowed: boolean; message?: string } {
  const now = Date.now();
  const record = attemptsMap.get(paymentId);

  // If blocked, check if block expired
  if (record?.blockedUntil) {
    if (now < record.blockedUntil) {
      const waitSeconds = Math.ceil((record.blockedUntil - now) / 1000);
      return { 
        allowed: false, 
        message: `নিরাপত্তার স্বার্থে আপনার সাবমিশন সাময়িকভাবে ব্লক করা হয়েছে। অনুগ্রহ করে ${waitSeconds} সেকেন্ড পর চেষ্টা করুন।` 
      };
    } else {
      // Unblock and reset
      attemptsMap.delete(paymentId);
    }
  }

  return { allowed: true };
}

function recordFailedAttempt(paymentId: string) {
  const now = Date.now();
  const record = attemptsMap.get(paymentId) || { attempts: 0, lastAttempt: now };
  record.attempts += 1;
  record.lastAttempt = now;

  // If failed 5 times, block for 3 minutes
  if (record.attempts >= 5) {
    record.blockedUntil = now + 180000; // 3 minutes cooldown
  }

  attemptsMap.set(paymentId, record);
}

function clearAttempts(paymentId: string) {
  attemptsMap.delete(paymentId);
}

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

    // Rate Limit Check
    const rateCheck = checkRateLimit(payment_id);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { success: false, message: rateCheck.message },
        { status: 429 }
      );
    }

    const result = await verifyPaymentWithTrxIdAsync(payment_id, trx_id);

    if (result.success) {
      clearAttempts(payment_id);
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
      recordFailedAttempt(payment_id);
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
