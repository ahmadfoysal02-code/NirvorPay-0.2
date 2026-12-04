import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  // Directly redirect to the static asset served by Cloudflare / Next.js static asset handler
  return NextResponse.redirect(new URL('/nirvorpay-sync.apk', req.url));
}
