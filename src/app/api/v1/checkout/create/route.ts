import { NextRequest, NextResponse } from 'next/server';
import { getBrandByAppIdAsync, createPaymentRequestAsync } from '@/lib/db';
import { checkMonthlyTxLimitForMerchant, checkFeatureAccessForMerchant } from '@/lib/subscriptionLimits';

export async function POST(req: NextRequest) {
  try {
    const appId = req.headers.get('x-app-id')?.trim();
    const secretKey = req.headers.get('x-secret-key')?.trim();

    if (!appId || !secretKey) {
      return NextResponse.json(
        { success: false, message: 'Authentication failed. Please provide x-app-id and x-secret-key headers.' },
        { status: 401 }
      );
    }

    const brand = await getBrandByAppIdAsync(appId);
    if (!brand || brand.secret_key.trim() !== secretKey || !brand.is_active) {
      return NextResponse.json(
        { success: false, message: 'Invalid API credentials or inactive brand.' },
        { status: 403 }
      );
    }

    if (brand.merchant_id) {
      const apiAccess = await checkFeatureAccessForMerchant(brand.merchant_id, 'rest_api_access');
      if (!apiAccess.allowed) {
        return NextResponse.json(
          { success: false, message: apiAccess.message || 'REST API access is disabled on your current plan.' },
          { status: 403 }
        );
      }

      const txCheck = await checkMonthlyTxLimitForMerchant(brand.merchant_id);
      if (!txCheck.allowed) {
        return NextResponse.json(
          { success: false, message: txCheck.message || 'Monthly transaction limit reached.' },
          { status: 403 }
        );
      }
    }

    const body = await req.json();
    const { order_id, amount, customer_name, customer_phone, customer_email, redirect_url, cancel_url } = body;

    if (!order_id || !amount || Number(amount) <= 0) {
      return NextResponse.json(
        { success: false, message: 'order_id and valid amount are required.' },
        { status: 400 }
      );
    }

    const payment = await createPaymentRequestAsync({
      brand_id: brand.id,
      order_id: String(order_id),
      amount: Number(amount),
      customer_name,
      customer_phone,
      customer_email,
      redirect_url: redirect_url || brand.return_url,
      cancel_url: cancel_url || brand.cancel_url,
    });

    const host = req.nextUrl.origin;
    const checkout_url = `${host}/pay/${payment.id}`;

    return NextResponse.json({
      success: true,
      payment_id: payment.id,
      order_id: payment.order_id,
      amount: payment.amount,
      currency: payment.currency,
      checkout_url,
      expires_at: payment.expires_at,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
