import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    success: true,
    latest_version_code: 5,
    latest_version_name: '2.3.0',
    apk_url: 'https://nirvorpay.xyz/app-release.apk',
    changelog: 'নতুন Navy & Electric Blue ব্র্যান্ড থিম, আপডেটেড NirvorPay N অ্যাপ লোগো আইকন এবং উন্নত UI/পারফরম্যান্স।',
    force_update: false,
  });
}
