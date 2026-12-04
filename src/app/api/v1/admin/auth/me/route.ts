import { NextRequest, NextResponse } from 'next/server';
import { getAdminSessionFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const session = getAdminSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ success: false, message: 'সুপার অ্যাডমিন লগইন আবশ্যক।' }, { status: 401 });
  }
  return NextResponse.json({
    success: true,
    admin: { email: session.adminEmail, role: session.role },
  });
}
