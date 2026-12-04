import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    success: true,
    latest_version_code: 4,
    latest_version_name: '2.2.0',
    apk_url: 'https://nirvorpay.xyz/app-release.apk',
    changelog: 'অলওয়েজ-ভিজিবল অটো আপডেট চেকার, গ্রিন কী-আইকন কানেক্টেড UI এবং ১-ক্লিক ইন-অ্যাপ আপডেট।',
    force_update: false,
  });
}
