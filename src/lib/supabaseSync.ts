import { supabase, isSupabaseConfigured } from './supabase';
import { PaymentRequest, RawSms, Device, Brand, Merchant } from './types';

/**
 * Background Cloud Synchronization with Supabase
 * Ensures zero-latency for local users while mirroring all real-time events to Supabase Cloud
 */

export async function syncMerchantToSupabase(
  merchant: Merchant & { password_hash?: string }
): Promise<{ ok: boolean; duplicate?: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: true };
  }
  try {
    const { error } = await supabase.from('merchants').upsert({
      id: merchant.id,
      email: merchant.email.trim().toLowerCase(),
      name: merchant.name,
      phone: merchant.phone || null,
      password_hash: merchant.password_hash || '',
      created_at: merchant.created_at,
    });
    if (error) {
      console.error('[Supabase Upsert Error - Merchant]:', error);
      return {
        ok: false,
        duplicate: error.code === '23505',
        error: error.message,
      };
    }
    return { ok: true };
  } catch (err: any) {
    console.error('[Supabase Sync Error - Merchant]:', err);
    return { ok: false, error: err?.message || 'Supabase sync error' };
  }
}

export async function syncPaymentCreatedToSupabase(payment: PaymentRequest): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { ok: true };
  try {
    const { error } = await supabase.from('payment_requests').upsert({
      id: payment.id,
      brand_id: payment.brand_id,
      order_id: payment.order_id,
      amount: payment.amount,
      currency: payment.currency || 'BDT',
      customer_name: payment.customer_name || null,
      customer_phone: payment.customer_phone || null,
      customer_email: payment.customer_email || null,
      payment_method: payment.payment_method || null,
      target_number: payment.target_number || null,
      trx_id: payment.trx_id || null,
      status: payment.status,
      redirect_url: payment.redirect_url || null,
      cancel_url: payment.cancel_url || null,
      expires_at: payment.expires_at,
      created_at: payment.created_at,
    });
    if (error) {
      console.error('[Supabase Upsert Error - Create Payment]:', error);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err: any) {
    console.error('[Supabase Sync Error - Create Payment]:', err);
    return { ok: false, error: err?.message || 'Supabase sync error' };
  }
}

export async function syncPaymentMethodToSupabase(
  paymentId: string,
  paymentMethod: string,
  targetNumber: string
) {
  if (!isSupabaseConfigured || !supabase) return;
  try {
    const { error } = await supabase
      .from('payment_requests')
      .update({
        payment_method: paymentMethod,
        target_number: targetNumber,
      })
      .eq('id', paymentId);
    if (error) console.error('[Supabase Update Error - Payment Method]:', error);
  } catch (err) {
    console.error('[Supabase Sync Error - Payment Method]:', err);
  }
}

export async function syncPaymentVerifiedToSupabase(
  paymentId: string,
  status: string,
  trxId: string,
  paidAt: string,
  extra?: { webhook_delivered?: boolean; webhook_response?: string }
) {
  if (!isSupabaseConfigured || !supabase) return;
  try {
    const payload: Record<string, any> = {
      status,
      trx_id: trxId,
      paid_at: paidAt,
    };
    if (typeof extra?.webhook_delivered === 'boolean') {
      payload.webhook_delivered = extra.webhook_delivered;
    }
    if (typeof extra?.webhook_response === 'string') {
      payload.webhook_response = extra.webhook_response;
    }
    const { error } = await supabase.from('payment_requests').update(payload).eq('id', paymentId);
    if (error) console.error('[Supabase Update Error - Verify Payment]:', error);
  } catch (err) {
    console.error('[Supabase Sync Error - Verify Payment]:', err);
  }
}

export async function deleteBrandFromSupabase(brandId: string) {
  if (!isSupabaseConfigured || !supabase) return;
  try {
    const { error } = await supabase.from('brands').delete().eq('id', brandId);
    if (error) console.error('[Supabase Delete Error - Brand]:', error);
  } catch (err) {
    console.error('[Supabase Sync Error - Delete Brand]:', err);
  }
}

export async function syncRawSmsToSupabase(sms: RawSms) {
  if (!isSupabaseConfigured || !supabase) return;
  try {
    const { error } = await supabase.from('raw_sms').upsert({
      id: sms.id,
      brand_id: sms.brand_id,
      device_id: sms.device_id || null,
      sender: sms.sender,
      raw_message: sms.raw_message,
      provider: sms.provider,
      amount: sms.amount || null,
      trx_id: sms.trx_id || null,
      customer_phone: sms.customer_phone || null,
      is_claimed: sms.is_claimed || false,
      claimed_by_payment_id: sms.claimed_by_payment_id || null,
      received_at: sms.received_at,
      created_at: sms.created_at,
    });
    if (error) console.error('[Supabase Upsert Error - Raw SMS]:', error);
  } catch (err) {
    console.error('[Supabase Sync Error - Raw SMS]:', err);
  }
}

export async function syncDeviceToSupabase(device: Device) {
  if (!isSupabaseConfigured || !supabase) return;
  try {
    const { error } = await supabase.from('devices').upsert({
      id: device.id,
      brand_id: device.brand_id || null,
      device_name: device.device_name,
      pairing_code: device.pairing_code || null,
      device_token: device.device_token || null,
      battery_level: device.battery_level,
      is_charging: device.is_charging,
      network_type: device.network_type,
      sim_operator: device.sim_operator || null,
      last_heartbeat: device.last_heartbeat || null,
      status: device.status,
      app_version: device.app_version || '2.0.0',
      created_at: device.created_at,
    });
    if (error) console.error('[Supabase Upsert Error - Device]:', error);
  } catch (err) {
    console.error('[Supabase Sync Error - Device]:', err);
  }
}

export async function syncBrandToSupabase(brand: Brand) {
  if (!isSupabaseConfigured || !supabase) return;
  try {
    const { error } = await supabase.from('brands').upsert({
      id: brand.id,
      merchant_id: brand.merchant_id,
      name: brand.name,
      app_id: brand.app_id,
      secret_key: brand.secret_key,
      webhook_url: brand.webhook_url || null,
      return_url: brand.return_url || null,
      cancel_url: brand.cancel_url || null,
      bkash_number: brand.bkash_number || null,
      bkash_type: brand.bkash_type || 'personal',
      nagad_number: brand.nagad_number || null,
      nagad_type: brand.nagad_type || 'personal',
      rocket_number: brand.rocket_number || null,
      upay_number: brand.upay_number || null,
      is_active: brand.is_active,
      created_at: brand.created_at,
    });
    if (error) console.error('[Supabase Upsert Error - Brand]:', error);
  } catch (err) {
    console.error('[Supabase Sync Error - Brand]:', err);
  }
}
