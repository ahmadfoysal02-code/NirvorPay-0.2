import { ParsedSmsResult, PaymentMethodType } from './types';

export function parseIncomingSms(sender: string, rawMessage: string): ParsedSmsResult {
  const cleanSender = sender.trim().toUpperCase();
  const text = rawMessage.trim();

  // Helper to extract clean amount
  const parseAmount = (val: string): number => {
    return parseFloat(val.replace(/,/g, ''));
  };

  // 1. bKash SMS Detection
  // Common bKash senders: 'BKASH', '16247', or messages containing 'bKash' or 'TrxID'
  if (cleanSender.includes('BKASH') || cleanSender.includes('16247') || text.toLowerCase().includes('trxid') && text.toLowerCase().includes('tk')) {
    // Pattern 1: Received Money / Send Money In: "You have received Tk 1,200.00 from 01712345678. ... TrxID 9K87ABCXYZ at ..."
    const bkashReceived = /received(?: payment of| payment)? Tk\s*([0-9,.]+)\s*from\s*(01[0-9]{9})/i.exec(text);
    const bkashTrx = /TrxID\s+([A-Za-z0-9]+)/i.exec(text);

    if (bkashTrx) {
      let amount = 0;
      let customerPhone = '';

      if (bkashReceived) {
        amount = parseAmount(bkashReceived[1]);
        customerPhone = bkashReceived[2];
      } else {
        // Fallback for Cash In or Alternate format: "Cash In Tk 500.00 from 017XXXXXXXX"
        const altAmount = /Tk\s*([0-9,.]+)/i.exec(text);
        const altPhone = /(?:from|sender:?)\s*(01[0-9]{9})/i.exec(text);
        if (altAmount) amount = parseAmount(altAmount[1]);
        if (altPhone) customerPhone = altPhone[1];
      }

      if (amount > 0) {
        return {
          isValid: true,
          provider: 'bkash',
          amount,
          trxId: bkashTrx[1].toUpperCase(),
          customerPhone: customerPhone || undefined,
          rawMessage: text,
          sender: cleanSender || 'bKash',
        };
      }
    }
  }

  // 2. Nagad SMS Detection
  // Senders: 'NAGAD', '16167'
  if (cleanSender.includes('NAGAD') || cleanSender.includes('16167') || text.toLowerCase().includes('nagad') || (text.toLowerCase().includes('txnid') && text.toLowerCase().includes('amount:'))) {
    // Pattern: "Money Received. Amount: Tk 1,200.00 Sender: 017XXXXXXXX TxnID: 71F29C35"
    const nagadAmount = /Amount:\s*Tk\s*([0-9,.]+)/i.exec(text);
    const nagadTxn = /TxnID:\s*([A-Za-z0-9]+)/i.exec(text);
    const nagadSender = /Sender:\s*(01[0-9]{9})/i.exec(text);

    if (nagadTxn && nagadAmount) {
      return {
        isValid: true,
        provider: 'nagad',
        amount: parseAmount(nagadAmount[1]),
        trxId: nagadTxn[1].toUpperCase(),
        customerPhone: nagadSender ? nagadSender[1] : undefined,
        rawMessage: text,
        sender: cleanSender || 'Nagad',
      };
    }
  }

  // 3. Rocket SMS Detection
  // Senders: '16216', 'ROCKET', 'DBBL'
  if (cleanSender.includes('ROCKET') || cleanSender.includes('16216') || cleanSender.includes('DBBL') || text.toLowerCase().includes('rocket')) {
    // Pattern: "Cash In from 017XXXXXXXX Tk 1000.00 ... TxnId: 1948275193"
    const rocketTxn = /TxnId:\s*([A-Za-z0-9]+)/i.exec(text);
    const rocketAmount = /Tk\s*([0-9,.]+)/i.exec(text);
    const rocketSender = /from\s*(01[0-9]{9})/i.exec(text);

    if (rocketTxn && rocketAmount) {
      return {
        isValid: true,
        provider: 'rocket',
        amount: parseAmount(rocketAmount[1]),
        trxId: rocketTxn[1].toUpperCase(),
        customerPhone: rocketSender ? rocketSender[1] : undefined,
        rawMessage: text,
        sender: cleanSender || 'Rocket',
      };
    }
  }

  // 4. Upay SMS Detection
  // Senders: 'UPAY', '16268', 'UCB'
  if (cleanSender.includes('UPAY') || cleanSender.includes('16268') || text.toLowerCase().includes('upay')) {
    // Pattern: "Received Tk 500.00 from 017XXXXXXXX. TrxID: UP948214"
    const upayTrx = /TrxID:?\s*([A-Za-z0-9]+)/i.exec(text);
    const upayAmount = /Tk\s*([0-9,.]+)/i.exec(text);
    const upayPhone = /from\s*(01[0-9]{9})/i.exec(text);

    if (upayTrx && upayAmount) {
      return {
        isValid: true,
        provider: 'upay',
        amount: parseAmount(upayAmount[1]),
        trxId: upayTrx[1].toUpperCase(),
        customerPhone: upayPhone ? upayPhone[1] : undefined,
        rawMessage: text,
        sender: cleanSender || 'Upay',
      };
    }
  }

  // 5. Generic / Fallback Scanner
  const genericTrx = /(?:TrxID|TxnID|Transaction ID|Txn Id|Trx ID)[:\s]+([A-Za-z0-9]+)/i.exec(text);
  const genericAmount = /(?:Tk|BDT|Amount)[:\s]*([0-9,.]+)/i.exec(text);
  const genericPhone = /(01[3-9][0-9]{8})/.exec(text);

  if (genericTrx && genericAmount) {
    const amt = parseAmount(genericAmount[1]);
    if (amt > 0) {
      return {
        isValid: true,
        provider: 'other',
        amount: amt,
        trxId: genericTrx[1].toUpperCase(),
        customerPhone: genericPhone ? genericPhone[1] : undefined,
        rawMessage: text,
        sender: cleanSender || 'SMS',
      };
    }
  }

  return {
    isValid: false,
    provider: 'other',
    amount: 0,
    trxId: '',
    rawMessage: text,
    sender: cleanSender,
  };
}
