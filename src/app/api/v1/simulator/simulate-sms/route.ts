import { NextRequest, NextResponse } from 'next/server';
import { getBrandsAsync, getDevicesAsync, recordIncomingSmsAsync } from '@/lib/db';
import { getSessionFromRequest } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const session = getSessionFromRequest(req);
    if (!session) {
      return NextResponse.json({ success: false, message: 'লগইন আবশ্যক।' }, { status: 401 });
    }

    const body = await req.json();
    const { brand_id, provider = 'bkash', amount = 500, trx_id, sender_phone = '01711002233' } = body;

    const brands = await getBrandsAsync(session.merchantId);
    const targetBrand = brand_id ? brands.find(b => b.id === brand_id) : brands[0];

    if (!targetBrand) {
      return NextResponse.json({ success: false, message: 'No active brand found' }, { status: 404 });
    }

    const devices = await getDevicesAsync(targetBrand.id, session.merchantId);
    const deviceToken = devices.find(d => d.device_token)?.device_token || '';

    if (!deviceToken) {
      return NextResponse.json(
        { success: false, message: 'এই ব্র্যান্ডের সাথে কোনো পেয়ার্ড ডিভাইস পাওয়া যায়নি। প্রথমে একটি ডিভাইস পেয়ার করুন।' },
        { status: 400 }
      );
    }

    const generatedTrx = trx_id ? String(trx_id).trim().toUpperCase() : (provider.toUpperCase().slice(0, 3) + Math.random().toString(36).substring(2, 8).toUpperCase());

    let rawMessage = '';
    let sender = '';

    if (provider === 'bkash') {
      sender = 'bKash';
      rawMessage = `You have received Tk ${Number(amount).toFixed(2)} from ${sender_phone}. Fee Tk 0.00. Balance Tk 14,890.00. TrxID ${generatedTrx} at ${new Date().toLocaleDateString('en-GB')} ${new Date().toLocaleTimeString('en-GB')}`;
    } else if (provider === 'nagad') {
      sender = '16167';
      rawMessage = `Money Received. Amount: Tk ${Number(amount).toFixed(2)} Sender: ${sender_phone} TxnID: ${generatedTrx} at ${new Date().toISOString()}`;
    } else if (provider === 'rocket') {
      sender = '16216';
      rawMessage = `Cash In from ${sender_phone} Tk ${Number(amount).toFixed(2)} Fee 0.00 Bal 8900.00 TxnId: ${generatedTrx}`;
    } else {
      sender = 'Upay';
      rawMessage = `Received Tk ${Number(amount).toFixed(2)} from ${sender_phone}. TrxID: ${generatedTrx}`;
    }

    const syncRes = await recordIncomingSmsAsync(deviceToken, sender, rawMessage);

    return NextResponse.json({
      success: true,
      message: 'সিমুলেটেড এসএমএস সফলভাবে সিস্টেমে যুক্ত হয়েছে!',
      generatedTrx,
      amount: Number(amount),
      provider,
      sender,
      rawMessage,
      parsed: syncRes.parsed,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
