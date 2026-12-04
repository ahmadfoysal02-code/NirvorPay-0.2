import { NextRequest, NextResponse } from 'next/server';
import { getSessionCookieOptions, SESSION_COOKIE_NAME } from '@/lib/auth';

export async function POST(req: NextRequest) {
  const response = NextResponse.json({
    success: true,
    message: 'সফলভাবে লগআউট হয়েছে।',
  });

  // Expire session cookie (both domain-scoped and host-only)
  response.cookies.set({
    ...getSessionCookieOptions(req, 0),
    value: '',
  });
  response.cookies.delete(SESSION_COOKIE_NAME);

  return response;
}
