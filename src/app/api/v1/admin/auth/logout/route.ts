import { NextRequest, NextResponse } from 'next/server';
import { getAdminCookieOptions } from '@/lib/auth';

export async function POST(req: NextRequest) {
  const opts = getAdminCookieOptions(req, 0);
  const res = NextResponse.json({ success: true, message: 'লগআউট সম্পন্ন হয়েছে।' });
  res.cookies.set(opts.name, '', { ...opts, maxAge: 0 });
  return res;
}
