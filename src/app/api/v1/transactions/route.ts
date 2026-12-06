import { NextRequest, NextResponse } from 'next/server';
import { getTransactionsAsync, manualVerifyPaymentAsync, getDashboardMetricsAsync, getPaymentRequestAsync } from '@/lib/db';
import { getSessionFromRequest } from '@/lib/auth';
import { checkFeatureAccessForMerchant } from '@/lib/subscriptionLimits';

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ success: false, message: 'লগইন আবশ্যক।' }, { status: 401 });
  }

  const brandId = req.nextUrl.searchParams.get('brand_id') || undefined;
  const status = req.nextUrl.searchParams.get('status') || undefined;
  const metricsOnly = req.nextUrl.searchParams.get('metrics') === 'true';

  const metrics = await getDashboardMetricsAsync(session.merchantId);

  if (metricsOnly) {
    return NextResponse.json({ success: true, metrics });
  }

  const transactions = await getTransactionsAsync({
    merchant_id: session.merchantId,
    brand_id: brandId,
    status
  });

  return NextResponse.json({
    success: true,
    transactions,
    metrics,
  });
}

export async function POST(req: NextRequest) {
  try {
    const session = getSessionFromRequest(req);
    if (!session) {
      return NextResponse.json({ success: false, message: 'লগইন আবশ্যক।' }, { status: 401 });
    }

    const featureCheck = await checkFeatureAccessForMerchant(session.merchantId, 'manual_trx_approval');
    if (!featureCheck.allowed) {
      return NextResponse.json(
        { success: false, message: featureCheck.message || 'আপনার প্ল্যানে ম্যানুয়াল অ্যাপ্রুভাল চালু নেই।' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { payment_id, trx_id, note } = body;

    if (!payment_id || !trx_id) {
      return NextResponse.json({ success: false, message: 'payment_id and trx_id required' }, { status: 400 });
    }

    const payment = await getPaymentRequestAsync(payment_id);
    if (!payment) {
      return NextResponse.json({ success: false, message: 'পেমেন্ট পাওয়া যায়নি।' }, { status: 404 });
    }

    const ok = await manualVerifyPaymentAsync(payment_id, trx_id, session.merchantId);
    if (ok) {
      return NextResponse.json({ success: true, message: 'পেমেন্ট সফলভাবে ম্যানুয়ালি অ্যাপ্রুভ করা হয়েছে।' });
    } else {
      return NextResponse.json({ success: false, message: 'ম্যানুয়াল ভেরিফিকেশন ব্যর্থ হয়েছে।' }, { status: 400 });
    }
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
