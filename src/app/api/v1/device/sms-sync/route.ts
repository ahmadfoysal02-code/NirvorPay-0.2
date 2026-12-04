import { NextRequest, NextResponse } from 'next/server';
import { recordIncomingSmsAsync } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization') || '';
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();

    if (!token) {
      return NextResponse.json({ success: false, message: 'Missing device authorization token' }, { status: 401 });
    }

    const body = await req.json();
    const { sender, raw_message } = body;

    if (!sender || !raw_message) {
      return NextResponse.json({ success: false, message: 'sender and raw_message are required' }, { status: 400 });
    }

    const result = await recordIncomingSmsAsync(token, sender, raw_message);

    if (result.success) {
      return NextResponse.json({
        success: true,
        message: result.message,
        parsed: result.parsed,
      });
    } else {
      return NextResponse.json({ success: false, message: result.message }, { status: 400 });
    }
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
