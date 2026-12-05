import { NextRequest, NextResponse } from 'next/server';
import { getAdminSessionFromRequest } from '@/lib/auth';
import { getAllMerchantsForAdminAsync } from '@/lib/db';
import { sendBroadcastBatch, BroadcastRecipient } from '@/lib/email';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

type AudienceType = 'all' | 'active' | 'trial' | 'expired';

interface BroadcastHistoryItem {
  id: string;
  subject: string;
  audience: AudienceType | 'test';
  total_targets: number;
  sent_count: number;
  failed_count: number;
  sent_at: string;
  sent_by: string;
}

const HISTORY_KEY = 'admin_email_broadcasts';

async function getBroadcastHistory(): Promise<BroadcastHistoryItem[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  try {
    const { data } = await supabase
      .from('site_settings')
      .select('value')
      .eq('key', HISTORY_KEY)
      .maybeSingle();
    return Array.isArray(data?.value) ? (data.value as BroadcastHistoryItem[]) : [];
  } catch {
    return [];
  }
}

async function appendBroadcastHistory(item: BroadcastHistoryItem): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  try {
    const current = await getBroadcastHistory();
    const updated = [item, ...current].slice(0, 20);
    await supabase.from('site_settings').upsert(
      {
        key: HISTORY_KEY,
        value: updated,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
  } catch (err) {
    console.warn('[broadcast-email history save error]:', err);
  }
}

export async function GET(req: NextRequest) {
  const admin = getAdminSessionFromRequest(req);
  if (!admin) {
    return NextResponse.json({ success: false, message: 'সুপার অ্যাডমিন লগইন আবশ্যক।' }, { status: 401 });
  }

  try {
    const [{ merchants }, history] = await Promise.all([
      getAllMerchantsForAdminAsync(),
      getBroadcastHistory(),
    ]);

    const counts = {
      all: merchants.filter((m: any) => Boolean(m.email && String(m.email).includes('@'))).length,
      active: merchants.filter((m: any) => m.subscription_status === 'active' && m.email).length,
      trial: merchants.filter((m: any) => m.subscription_status === 'trial' && m.email).length,
      expired: merchants.filter((m: any) => m.subscription_status === 'expired' && m.email).length,
    };

    return NextResponse.json({
      success: true,
      resend_configured: Boolean(process.env.RESEND_API_KEY),
      from_email: process.env.RESEND_FROM_EMAIL || 'Nirvor Pay <noreply@nirvorpay.xyz>',
      counts,
      history,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || 'তথ্য লোড করতে সমস্যা হয়েছে।' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const admin = getAdminSessionFromRequest(req);
  if (!admin) {
    return NextResponse.json({ success: false, message: 'সুপার অ্যাডমিন লগইন আবশ্যক।' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const subject = String(body.subject || '').trim();
    const message = String(body.message || '').trim();
    const ctaText = String(body.cta_text || '').trim();
    const ctaUrl = String(body.cta_url || '').trim();
    const testEmail = String(body.test_email || '').trim().toLowerCase();
    const rawAudience = String(body.audience || 'all').toLowerCase();
    const audience: AudienceType =
      rawAudience === 'active' || rawAudience === 'trial' || rawAudience === 'expired'
        ? rawAudience
        : 'all';

    if (!subject || subject.length < 2) {
      return NextResponse.json(
        { success: false, message: 'ইমেইলের বিষয় (Subject) লিখুন।' },
        { status: 400 }
      );
    }

    if (!message || message.length < 5) {
      return NextResponse.json(
        { success: false, message: 'ইমেইলের মূল বার্তা (Message) লিখুন।' },
        { status: 400 }
      );
    }

    let recipients: BroadcastRecipient[] = [];
    if (testEmail) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(testEmail)) {
        return NextResponse.json(
          { success: false, message: 'সঠিক টেস্ট ইমেইল ঠিকানা দিন।' },
          { status: 400 }
        );
      }
      recipients = [{ email: testEmail, name: 'অ্যাডমিন (টেস্ট)' }];
    } else {
      const { merchants } = await getAllMerchantsForAdminAsync();
      const filtered = merchants.filter((m: any) => {
        if (!m.email || !String(m.email).includes('@')) return false;
        if (audience === 'all') return true;
        return m.subscription_status === audience;
      });
      recipients = filtered.map((m: any) => ({
        email: String(m.email).trim().toLowerCase(),
        name: String(m.name || '').trim() || 'মার্চেন্ট',
      }));
    }

    if (recipients.length === 0) {
      return NextResponse.json(
        { success: false, message: 'নির্বাচিত ক্যাটাগরিতে কোনো মার্চেন্টের ইমেইল পাওয়া যায়নি।' },
        { status: 404 }
      );
    }

    const result = await sendBroadcastBatch({
      recipients,
      subject,
      message,
      ctaText: ctaText || undefined,
      ctaUrl: ctaUrl || undefined,
    });

    if (result.sentCount === 0) {
      return NextResponse.json(
        {
          success: false,
          message: result.errors[0] || 'ইমেইল পাঠানো যায়নি। Resend API সেটিংস যাচাই করুন।',
          errors: result.errors,
        },
        { status: 502 }
      );
    }

    await appendBroadcastHistory({
      id: `bc_${Date.now()}`,
      subject,
      audience: testEmail ? 'test' : audience,
      total_targets: recipients.length,
      sent_count: result.sentCount,
      failed_count: result.failedCount,
      sent_at: new Date().toISOString(),
      sent_by: admin.adminEmail || 'SuperAdmin',
    });

    const history = await getBroadcastHistory();

    return NextResponse.json({
      success: true,
      total_targets: recipients.length,
      sent_count: result.sentCount,
      failed_count: result.failedCount,
      errors: result.errors,
      history,
      message: testEmail
        ? `টেস্ট ইমেইল সফলভাবে ${testEmail} ঠিকানায় পাঠানো হয়েছে!`
        : `${result.sentCount} জন মার্চেন্টের কাছে সফলভাবে ইমেইল পাঠানো হয়েছে!${result.failedCount > 0 ? ` (${result.failedCount}টি ব্যর্থ)` : ''}`,
    });
  } catch (error: any) {
    console.error('[admin broadcast-email POST error]:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'সার্ভার ত্রুটির কারণে ইমেইল পাঠানো যায়নি।' },
      { status: 500 }
    );
  }
}
