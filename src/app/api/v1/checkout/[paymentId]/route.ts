import { NextRequest, NextResponse } from 'next/server';
import { getPaymentRequestAsync, updatePaymentMethodSelectionAsync } from '@/lib/db';
import { getBrandCheckoutProfile } from '@/lib/brandProfiles';
import { PaymentMethodType } from '@/lib/types';

export async function GET(
  req: NextRequest,
  { params }: { params: { paymentId: string } }
) {
  try {
    const payment = await getPaymentRequestAsync(params.paymentId);
    if (!payment) {
      return NextResponse.json({ success: false, message: 'Payment request not found' }, { status: 404 });
    }

    const profile = payment.brand_id
      ? await getBrandCheckoutProfile(payment.brand_id)
      : {};

    // Mask secret keys from brand before returning to checkout client
    const safeBrand = payment.brand ? {
      name: payment.brand.name,
      bkash_number: payment.brand.bkash_number,
      bkash_type: payment.brand.bkash_type,
      nagad_number: payment.brand.nagad_number,
      nagad_type: payment.brand.nagad_type,
      rocket_number: payment.brand.rocket_number,
      upay_number: payment.brand.upay_number,
      logo_url: profile.logo_url || '',
      support_phone: profile.support_phone || '',
      support_whatsapp: profile.support_whatsapp || '',
      support_email: profile.support_email || '',
      bkash_qr_url: profile.bkash_qr_url || '',
      nagad_qr_url: profile.nagad_qr_url || '',
      rocket_qr_url: profile.rocket_qr_url || '',
      upay_qr_url: profile.upay_qr_url || '',
    } : null;

    return NextResponse.json({
      success: true,
      payment: {
        id: payment.id,
        order_id: payment.order_id,
        amount: payment.amount,
        currency: payment.currency,
        customer_name: payment.customer_name,
        customer_phone: payment.customer_phone,
        payment_method: payment.payment_method,
        target_number: payment.target_number,
        trx_id: payment.trx_id,
        status: payment.status,
        redirect_url: payment.redirect_url,
        cancel_url: payment.cancel_url,
        expires_at: payment.expires_at,
        paid_at: payment.paid_at,
        created_at: payment.created_at,
        brand: safeBrand,
      }
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { paymentId: string } }
) {
  try {
    const body = await req.json();
    const { payment_method, target_number } = body;

    if (!payment_method || !target_number) {
      return NextResponse.json({ success: false, message: 'Missing method or target number' }, { status: 400 });
    }

    await updatePaymentMethodSelectionAsync(params.paymentId, payment_method as PaymentMethodType, target_number);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
