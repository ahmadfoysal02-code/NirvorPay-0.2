import { NextRequest, NextResponse } from 'next/server';
import { getPaymentRequestAsync, updatePaymentMethodSelectionAsync } from '@/lib/db';
import { getBrandCheckoutProfile } from '@/lib/brandProfiles';
import { getMerchantEffectivePlanLimitsAsync } from '@/lib/subscriptionLimits';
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

    const [profile, effectivePlan] = await Promise.all([
      payment.brand_id ? getBrandCheckoutProfile(payment.brand_id) : Promise.resolve({} as any),
      payment.brand?.merchant_id
        ? getMerchantEffectivePlanLimitsAsync(payment.brand.merchant_id)
        : Promise.resolve(null),
    ]);

    const featureSet = new Set(effectivePlan?.feature_keys || ['bkash_nagad_auto', 'rocket_upay', 'qr_code_payment', 'custom_checkout_branding']);
    const allowBkashNagad = !effectivePlan || featureSet.has('bkash_nagad_auto');
    const allowRocketUpay = !effectivePlan || featureSet.has('rocket_upay');
    const allowQr = !effectivePlan || featureSet.has('qr_code_payment');
    const allowBranding = !effectivePlan || featureSet.has('custom_checkout_branding');

    // Mask secret keys and enforce active plan feature flags before returning to checkout client
    const safeBrand = payment.brand ? {
      name: payment.brand.name,
      bkash_number: allowBkashNagad ? payment.brand.bkash_number : '',
      bkash_type: payment.brand.bkash_type,
      nagad_number: allowBkashNagad ? payment.brand.nagad_number : '',
      nagad_type: payment.brand.nagad_type,
      rocket_number: allowRocketUpay ? payment.brand.rocket_number : '',
      upay_number: allowRocketUpay ? payment.brand.upay_number : '',
      logo_url: allowBranding ? profile.logo_url || '' : '',
      support_phone: allowBranding ? profile.support_phone || '' : '',
      support_whatsapp: allowBranding ? profile.support_whatsapp || '' : '',
      support_email: allowBranding ? profile.support_email || '' : '',
      bkash_qr_url: allowQr && allowBkashNagad ? profile.bkash_qr_url || '' : '',
      nagad_qr_url: allowQr && allowBkashNagad ? profile.nagad_qr_url || '' : '',
      rocket_qr_url: allowQr && allowRocketUpay ? profile.rocket_qr_url || '' : '',
      upay_qr_url: allowQr && allowRocketUpay ? profile.upay_qr_url || '' : '',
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
