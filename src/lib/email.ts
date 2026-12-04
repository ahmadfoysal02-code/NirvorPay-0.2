export async function sendRegistrationOtpEmail(
  toEmail: string,
  otpCode: string,
  merchantName?: string
): Promise<{ ok: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return {
      ok: false,
      error: 'Resend API Key কনফিগার করা হয়নি। অনুগ্রহ করে RESEND_API_KEY সেট করুন।',
    };
  }

  const fromEmail = process.env.RESEND_FROM_EMAIL || 'Nirvor Pay <noreply@nirvorpay.xyz>';
  const safeName = merchantName?.trim() || 'মার্চেন্ট';

  const html = `
<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:520px;margin:32px auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 4px 20px rgba(15,23,42,0.06);">
    <div style="background:linear-gradient(135deg,#059669,#0d9488);padding:24px 28px;text-align:center;">
      <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:800;letter-spacing:-0.3px;">নির্ভর পে (Nirvor Pay)</h1>
      <p style="margin:6px 0 0;color:#d1fae5;font-size:13px;">ইমেইল ভেরিফিকেশন কোড</p>
    </div>
    <div style="padding:28px;">
      <p style="margin:0 0 12px;color:#0f172a;font-size:15px;font-weight:600;">আসসালামু আলাইকুম, ${safeName}</p>
      <p style="margin:0 0 22px;color:#475569;font-size:14px;line-height:1.6;">
        নির্ভর পে মার্চেন্ট অ্যাকাউন্ট নিবন্ধন সম্পন্ন করতে নিচের ৬-সংখ্যার ভেরিফিকেশন কোডটি ব্যবহার করুন:
      </p>
      <div style="background:#f8fafc;border:2px dashed #10b981;border-radius:14px;padding:18px;text-align:center;margin-bottom:22px;">
        <span style="font-family:'Courier New',monospace;font-size:34px;font-weight:800;letter-spacing:8px;color:#059669;">${otpCode}</span>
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
        to: [toEmail],
        subject: `নির্ভর পে — আপনার ভেরিফিকেশন কোড: ${otpCode}`,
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
