import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    success: true,
    latest_version_code: 3,
    latest_version_name: '2.1.0',
    apk_url: 'https://nirvorpay.xyz/app-release.apk',
    changelog: 'কানেক্টেড অবস্থায় সবুজ কী-আইকন UI, ধাপ ২ হাইড এবং ইন-অ্যাপ ১-ক্লিক আপডেট সুবিধা।',
    force_update: false,
  });
}
