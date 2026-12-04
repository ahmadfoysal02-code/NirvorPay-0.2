/**
 * Virtual Android Phone Simulator for Nirvor Pay
 * Allows testing device heartbeat & SMS sync from terminal
 * Run: node scripts/simulate-device.js
 */

const readline = require('readline');

const BASE_URL = process.env.API_URL || 'http://localhost:3000';
let deviceToken = 'token_android_live_phone_99';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

console.log('====================================================');
console.log('  📱 Nirvor Pay - Virtual Android Phone Simulator');
console.log('====================================================');
console.log(`Connecting to: ${BASE_URL}`);

// Heartbeat function
async function sendHeartbeat() {
  try {
    const res = await fetch(`${BASE_URL}/api/v1/device/heartbeat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${deviceToken}`
      },
      body: JSON.stringify({
        battery_level: Math.floor(80 + Math.random() * 15),
        is_charging: true,
        network_type: '4G (Grameenphone)'
      })
    });
    const d = await res.json();
    if (d.success) {
      console.log(`[${new Date().toLocaleTimeString()}] 💓 Heartbeat sent successfully (Device Online)`);
    }
  } catch (e) {
    console.error('Heartbeat error:', e.message);
  }
}

// Start continuous heartbeat every 30 seconds
setInterval(sendHeartbeat, 30000);
sendHeartbeat();

console.log('\nOptions:');
console.log('1. Type "pair <code>" to pair a new device');
console.log('2. Type "bkash <amount> <trxId>" to simulate incoming bKash SMS');
console.log('3. Type "nagad <amount> <trxId>" to simulate incoming Nagad SMS');
console.log('4. Type "exit" to quit\n');

rl.prompt();

rl.on('line', async (line) => {
  const parts = line.trim().split(' ');
  const cmd = parts[0]?.toLowerCase();

  if (cmd === 'exit') {
    process.exit(0);
  } else if (cmd === 'pair') {
    const code = parts[1];
    if (!code) {
      console.log('Usage: pair 123456');
    } else {
      try {
        const res = await fetch(`${BASE_URL}/api/v1/device/pair`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pairing_code: code,
            device_name: 'Virtual CLI Phone',
            sim_operator: 'Banglalink 4G'
          })
        });
        const data = await res.json();
        if (data.success) {
          deviceToken = data.device_token;
          console.log(`✅ Paired successfully with brand: ${data.brand_name}`);
        } else {
          console.log(`❌ Pairing failed: ${data.message}`);
        }
      } catch (err) {
        console.error('Error:', err.message);
      }
    }
  } else if (cmd === 'bkash' || cmd === 'nagad') {
    const amount = parts[1] || '500';
    const trx = parts[2] || (cmd.toUpperCase().slice(0, 3) + Math.random().toString(36).substring(2, 7).toUpperCase());

    const rawMessage = cmd === 'bkash'
      ? `You have received Tk ${Number(amount).toFixed(2)} from 01799887766. Fee Tk 0.00. Balance Tk 15,200.00. TrxID ${trx} at ${new Date().toLocaleDateString('en-GB')}`
      : `Money Received. Amount: Tk ${Number(amount).toFixed(2)} Sender: 01811223344 TxnID: ${trx} at ${new Date().toISOString()}`;

    try {
      const res = await fetch(`${BASE_URL}/api/v1/device/sms-sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${deviceToken}`
        },
        body: JSON.stringify({
          sender: cmd === 'bkash' ? 'bKash' : '16167',
          raw_message: rawMessage
        })
      });
      const data = await res.json();
      if (data.success) {
        console.log(`✅ SMS Synced: TrxID=${trx}, Amount=৳${amount}`);
      } else {
        console.log(`❌ Sync failed: ${data.message}`);
      }
    } catch (e) {
      console.error('Error:', e.message);
    }
  }

  rl.prompt();
});
