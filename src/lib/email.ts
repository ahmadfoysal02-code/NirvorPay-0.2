export interface BroadcastRecipient {
  email: string;
  name?: string;
}

function escapeHtml(input: string): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeEmailCtaUrl(rawUrl?: string): string {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) {
    const rawBase = (process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || '').trim();
    const base = (!rawBase || /localhost|127\.0\.0\.1/i.test(rawBase)
      ? 'https://nirvorpay.xyz'
      : rawBase
    ).replace(/\/$/, '');
    return `${base}${trimmed}`;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return '';
}

export function buildBroadcastEmailHtml(params: {
  recipientName?: string;
  subject: string;
  message: string;
  ctaText?: string;
  ctaUrl?: string;
}): string {
  const safeName = escapeHtml(params.recipientName?.trim() || 'মার্চেন্ট');
  const safeSubject = escapeHtml(params.subject);
  const personalizedMsg = String(params.message || '').replace(/\{name\}/gi, params.recipientName?.trim() || 'মার্চেন্ট');
  const paragraphsHtml = personalizedMsg
    .split(/\r?\n\r?\n/)
    .map((block) => {
      const lines = block
        .split(/\r?\n/)
        .map((line) => escapeHtml(line))
        .join('<br />');
      return `<p style="margin:0 0 14px;color:#334155;font-size:14px;line-height:1.7;">${lines}</p>`;
    })
    .join('');

  const safeCtaUrl = sanitizeEmailCtaUrl(params.ctaUrl);
  const safeCtaText = escapeHtml(params.ctaText?.trim() || '');
  const ctaHtml =
    safeCtaUrl && safeCtaText
      ? `<div style="margin:24px 0 8px;text-align:center;">
          <a href="${escapeHtml(safeCtaUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:linear-gradient(135deg,#0B1E3F,#0077FF);color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;padding:12px 26px;border-radius:12px;">
            ${safeCtaText}
          </a>
        </div>`
      : '';

  return `
<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeSubject}</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:580px;margin:32px auto;background:#ffffff;border-radius:18px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 6px 24px rgba(15,23,42,0.06);">
    <div style="background:linear-gradient(135deg,#0B1E3F,#0077FF);padding:24px 28px;text-align:center;">
      <h1 style="margin:0;color:#ffffff;font-size:21px;font-weight:800;letter-spacing:-0.3px;">নির্ভর পে (Nirvor Pay)</h1>
      <p style="margin:6px 0 0;color:#E6F3FF;font-size:12px;">অফিসিয়াল মার্চেন্ট নোটিশ ও আপডেট</p>
    </div>
    <div style="padding:28px;">
      <p style="margin:0 0 16px;color:#0f172a;font-size:15px;font-weight:700;">আসসালামু আলাইকুম, ${safeName}</p>
      ${paragraphsHtml}
      ${ctaHtml}
    </div>
    <div style="background:#f8fafc;padding:16px 28px;border-top:1px solid #e2e8f0;text-align:center;">
      <p style="margin:0 0 4px;color:#64748b;font-size:11px;">এই ইমেইলটি আপনার নিবন্ধিত Nirvor Pay মার্চেন্ট অ্যাকাউন্টের জন্য পাঠানো হয়েছে।</p>
      <p style="margin:0;color:#94a3b8;font-size:11px;">&copy; ${new Date().getFullYear()} Nirvor Pay • nirvorpay.xyz</p>
    </div>
  </div>
</body>
</html>`;
}

export async function sendBroadcastBatch(params: {
  recipients: BroadcastRecipient[];
  subject: string;
  message: string;
  ctaText?: string;
  ctaUrl?: string;
}): Promise<{
  ok: boolean;
  sentCount: number;
  failedCount: number;
  errors: string[];
}> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return {
      ok: false,
      sentCount: 0,
      failedCount: params.recipients.length,
      errors: ['Resend API Key কনফিগার করা হয়নি। অনুগ্রহ করে RESEND_API_KEY সেট করুন।'],
    };
  }

  const fromEmail = process.env.RESEND_FROM_EMAIL || 'Nirvor Pay <noreply@nirvorpay.xyz>';
  const uniqueMap = new Map<string, BroadcastRecipient>();
  for (const r of params.recipients) {
    const clean = String(r.email || '').trim().toLowerCase();
    if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) continue;
    if (!uniqueMap.has(clean)) {
      uniqueMap.set(clean, { email: clean, name: r.name });
    }
  }

  const uniqueRecipients = Array.from(uniqueMap.values());
  if (uniqueRecipients.length === 0) {
    return {
      ok: false,
      sentCount: 0,
      failedCount: 0,
      errors: ['কোনো বৈধ ইমেইল ঠিকানা পাওয়া যায়নি।'],
    };
  }

  let sentCount = 0;
  let failedCount = 0;
  const errors: string[] = [];

  // Single recipient: direct Resend send API
  if (uniqueRecipients.length === 1) {
    const r = uniqueRecipients[0];
    try {
      const html = buildBroadcastEmailHtml({
        recipientName: r.name,
        subject: params.subject,
        message: params.message,
        ctaText: params.ctaText,
        ctaUrl: params.ctaUrl,
      });
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [r.email],
          subject: params.subject,
          html,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        sentCount = 1;
      } else {
        failedCount = 1;
        errors.push(data?.message || `HTTP ${res.status}`);
      }
    } catch (err: any) {
      failedCount = 1;
      errors.push(err?.message || 'Network error');
    }

    return {
      ok: sentCount > 0 && failedCount === 0,
      sentCount,
      failedCount,
      errors,
    };
  }

  // Multiple recipients: chunk into Resend batch requests (max 100 emails per batch)
  const CHUNK_SIZE = 100;
  for (let i = 0; i < uniqueRecipients.length; i += CHUNK_SIZE) {
    const chunk = uniqueRecipients.slice(i, i + CHUNK_SIZE);
    const payload = chunk.map((r) => ({
      from: fromEmail,
      to: [r.email],
      subject: params.subject,
      html: buildBroadcastEmailHtml({
        recipientName: r.name,
        subject: params.subject,
        message: params.message,
        ctaText: params.ctaText,
        ctaUrl: params.ctaUrl,
      }),
    }));

    try {
      const res = await fetch('https://api.resend.com/emails/batch', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        const batchResults = Array.isArray(data?.data) ? data.data.length : chunk.length;
        sentCount += batchResults;
        if (batchResults < chunk.length) {
          failedCount += chunk.length - batchResults;
        }
      } else {
        failedCount += chunk.length;
        errors.push(data?.message || `Batch HTTP ${res.status}`);
      }
    } catch (err: any) {
      failedCount += chunk.length;
      errors.push(err?.message || 'Batch fetch error');
    }
  }

  return {
    ok: sentCount > 0,
    sentCount,
    failedCount,
    errors,
  };
}

async function sendOtpEmail(params: {
  toEmail: string;
  otpCode: string;
  merchantName?: string;
  subtitle: string;
  introText: string;
  subject: string;
}): Promise<{ ok: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return {
      ok: false,
      error: 'Resend API Key কনফিগার করা হয়নি। অনুগ্রহ করে RESEND_API_KEY সেট করুন।',
    };
  }

  const fromEmail = process.env.RESEND_FROM_EMAIL || 'Nirvor Pay <noreply@nirvorpay.xyz>';
  const safeName = escapeHtml(params.merchantName?.trim() || 'মার্চেন্ট');

  const html = `
<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:520px;margin:32px auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 4px 20px rgba(15,23,42,0.06);">
    <div style="background:linear-gradient(135deg,#0B1E3F,#0077FF);padding:24px 28px;text-align:center;">
      <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:800;letter-spacing:-0.3px;">নির্ভর পে (Nirvor Pay)</h1>
      <p style="margin:6px 0 0;color:#E6F3FF;font-size:13px;">${escapeHtml(params.subtitle)}</p>
    </div>
    <div style="padding:28px;">
      <p style="margin:0 0 12px;color:#0B1E3F;font-size:15px;font-weight:600;">আসসালামু আলাইকুম, ${safeName}</p>
      <p style="margin:0 0 22px;color:#475569;font-size:14px;line-height:1.6;">
        ${escapeHtml(params.introText)}
      </p>
      <div style="background:#E6F3FF;border:2px dashed #0077FF;border-radius:14px;padding:18px;text-align:center;margin-bottom:22px;">
        <span style="font-family:'Courier New',monospace;font-size:34px;font-weight:800;letter-spacing:8px;color:#0B1E3F;">${escapeHtml(params.otpCode)}</span>
      </div>
      <p style="margin:0 0 8px;color:#64748b;font-size:12px;">
        • এই কোডটি আগামী <strong>১০ মিনিট</strong> পর্যন্ত কার্যকর থাকবে।
      </p>
      <p style="margin:0;color:#64748b;font-size:12px;">
        • আপনি যদি এই অনুরোধ না করে থাকেন, তবে অনুগ্রহ করে এই ইমেইলটি উপেক্ষা করুন।
      </p>
    </div>
    <div style="background:#f8fafc;padding:16px 28px;border-top:1px solid #e2e8f0;text-align:center;">
      <p style="margin:0;color:#94a3b8;font-size:11px;">&copy; ${new Date().getFullYear()} Nirvor Pay • nirvorpay.xyz</p>
    </div>
  </div>
</body>
</html>`;

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [params.toEmail],
        subject: params.subject,
        html,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.error('[Resend API Error]:', res.status, data);
      return {
        ok: false,
        error: data?.message || 'ইমেইলে কোড পাঠাতে সমস্যা হয়েছে।',
      };
    }

    return { ok: true };
  } catch (err: any) {
    console.error('[Resend Fetch Error]:', err);
    return { ok: false, error: err?.message || 'ইমেইল সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে।' };
  }
}

export async function sendRegistrationOtpEmail(
  toEmail: string,
  otpCode: string,
  merchantName?: string
): Promise<{ ok: boolean; error?: string }> {
  return sendOtpEmail({
    toEmail,
    otpCode,
    merchantName,
    subtitle: 'ইমেইল ভেরিফিকেশন কোড',
    introText: 'নির্ভর পে মার্চেন্ট অ্যাকাউন্ট নিবন্ধন সম্পন্ন করতে নিচের ৬-সংখ্যার ভেরিফিকেশন কোডটি ব্যবহার করুন:',
    subject: `নির্ভর পে — আপনার ভেরিফিকেশন কোড: ${otpCode}`,
  });
}

export async function sendPasswordResetOtpEmail(
  toEmail: string,
  otpCode: string,
  merchantName?: string
): Promise<{ ok: boolean; error?: string }> {
  return sendOtpEmail({
    toEmail,
    otpCode,
    merchantName,
    subtitle: 'পাসওয়ার্ড রিসেট ভেরিফিকেশন কোড',
    introText: 'আপনার নির্ভর পে অ্যাকাউন্টের পাসওয়ার্ড রিসেট করতে নিচের ৬-সংখ্যার ভেরিফিকেশন কোডটি ব্যবহার করুন:',
    subject: `নির্ভর পে — পাসওয়ার্ড রিসেট কোড: ${otpCode}`,
  });
}
