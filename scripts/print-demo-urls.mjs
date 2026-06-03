/**
 * Print URLs for local client demo (laptop + phone on same Wi‑Fi).
 * Run while npm run demo:local is up.
 */

import os from 'os';

function lanAddresses() {
  const addrs = [];
  for (const ifaces of Object.values(os.networkInterfaces())) {
    for (const iface of ifaces || []) {
      if (iface.family === 'IPv4' && !iface.internal) {
        addrs.push(iface.address);
      }
    }
  }
  return addrs;
}

const ips = lanAddresses();

console.log('\n--- TD Physics local demo URLs ---\n');
console.log('Laptop:     http://localhost:3000/');
console.log('Pay fees:   http://localhost:3000/#/pay');
console.log('API check:  http://127.0.0.1:8787/api/health\n');

if (ips.length) {
  const hotspot = ips.some((ip) => ip.startsWith('172.20.10.'));
  const networkLabel = hotspot
    ? 'Phone hotspot (laptop tethered to iPhone — same network)'
    : 'Same Wi‑Fi as laptop (NOT localhost on phone)';
  console.log(`Phone — ${networkLabel}:`);
  for (const ip of ips) {
    console.log(`  http://${ip}:3000/`);
    console.log(`  http://${ip}:3000/#/pay`);
    console.log(`  http://${ip}:3000/#/admin`);
  }
} else {
  console.log('No LAN IP found. Use: npm run demo:tunnel (ngrok) for phone.');
}

console.log('\nPhone on mobile data / different Wi‑Fi?');
console.log('  Terminal 3: npm run demo:tunnel');
console.log('  Open the https://xxxx.ngrok-free.app link on iPhone.\n');
