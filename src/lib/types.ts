export type SubscriptionPlan = 'starter' | 'pro' | 'enterprise';
export type SubscriptionStatus = 'trial' | 'active' | 'expired';
export type BillingCycle = 'monthly' | 'yearly';

export interface Merchant {
  id: string;
  email: string;
  name: string;
  phone?: string;
  password_hash?: string;
  created_at: string;
  subscription_plan?: SubscriptionPlan;
  subscription_status?: SubscriptionStatus;
  trial_ends_at?: string;
  subscription_renews_at?: string;
  billing_cycle?: BillingCycle;
}

export type PaymentMethodType = 'bkash' | 'nagad' | 'rocket' | 'upay';
export type AccountType = 'personal' | 'merchant';

export interface Brand {
  id: string;
  merchant_id: string;
  name: string;
  app_id: string;
  secret_key: string;
  webhook_url?: string;
  return_url?: string;
  cancel_url?: string;
  bkash_number?: string;
  bkash_type: AccountType;
  nagad_number?: string;
  nagad_type: AccountType;
  rocket_number?: string;
  upay_number?: string;
  logo_url?: string;
  support_phone?: string;
  support_whatsapp?: string;
  support_email?: string;
  bkash_qr_url?: string;
  nagad_qr_url?: string;
  rocket_qr_url?: string;
  upay_qr_url?: string;
  is_active: boolean;
  created_at: string;
}

export interface Device {
  id: string;
  brand_id: string;
  device_name: string;
  pairing_code?: string;
  device_token?: string;
  battery_level: number;
  is_charging: boolean;
  network_type: string;
  sim_operator?: string;
  last_heartbeat?: string;
  status: 'online' | 'offline';
  app_version: string;
  created_at: string;
}

export type PaymentStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'EXPIRED' | 'FAILED';

export interface PaymentRequest {
  id: string;
  brand_id: string;
  order_id: string;
  amount: number;
  currency: string;
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string;
  payment_method?: PaymentMethodType;
  target_number?: string;
  trx_id?: string;
  status: PaymentStatus;
  redirect_url?: string;
  cancel_url?: string;
  webhook_delivered: boolean;
  webhook_response?: string;
  expires_at: string;
  paid_at?: string;
  created_at: string;
  // Included relations for UI
  brand?: Brand;
}

export interface RawSms {
  id: string;
  brand_id: string;
  device_id?: string;
  sender: string;
  raw_message: string;
  provider: PaymentMethodType | 'other';
  amount: number;
  trx_id: string;
  customer_phone?: string;
  is_claimed: boolean;
  claimed_by_payment_id?: string;
  received_at: string;
  created_at: string;
}

export interface ParsedSmsResult {
  isValid: boolean;
  provider: PaymentMethodType | 'other';
  amount: number;
  trxId: string;
  customerPhone?: string;
  rawMessage: string;
  sender: string;
}

export interface VerificationResult {
  success: boolean;
  message: string;
  status?: PaymentStatus;
  amount?: number;
  trxId?: string;
  paidAt?: string;
}
