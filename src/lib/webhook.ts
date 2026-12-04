import crypto from 'crypto';

export interface WebhookPayload {
  event: 'payment.completed' | 'payment.failed';
  payment_id: string;
  order_id: string;
  amount: number;
  currency: string;
  trx_id: string;
  payment_method: string;
  customer_phone?: string;
  paid_at: string;
  brand_id: string;
}

export function generateWebhookSignature(payload: string, secretKey: string): string {
  return crypto.createHmac('sha256', secretKey).update(payload).digest('hex');
}

export async function dispatchWebhook(webhookUrl: string, secretKey: string, payload: WebhookPayload): Promise<{ success: boolean; status?: number; response?: string }> {
  try {
    const rawBody = JSON.stringify(payload);
    const signature = generateWebhookSignature(rawBody, secretKey);

    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Nirvor-Signature': signature,
        'User-Agent': 'NirvorPay-Webhook-Engine/1.0',
      },
      body: rawBody,
    });

    const text = await res.text();
    return {
      success: res.ok,
      status: res.status,
      response: text.slice(0, 500),
    };
  } catch (err: any) {
    return {
      success: false,
      response: err?.message || 'Webhook network request failed',
    };
  }
}
