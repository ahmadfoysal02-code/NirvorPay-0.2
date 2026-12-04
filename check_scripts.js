const http = require('http');

async function test() {
  const res = await fetch('http://localhost:3000');
  const html = await res.text();
  const scriptRegex = /src="(\/_next\/static\/[^"]+)"/g;
  let match;
  const scripts = [];
  while ((match = scriptRegex.exec(html)) !== null) {
    scripts.push(match[1]);
  }
  console.log('Total scripts found:', scripts.length);
  for (const s of scripts) {
    const r = await fetch('http://localhost:3000' + s);
    if (r.status !== 200) {
      console.error('Failed chunk:', s, r.status);
    }
  }
  console.log('Done checking scripts!');
}

test().catch(console.error);

