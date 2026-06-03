/**
 * Print Razorpay webhook URL from a running ngrok tunnel (port 8787).
 * Run in a new terminal after: npm run demo:ngrok
 */

const NGROK_API = 'http://127.0.0.1:4040/api/tunnels';

async function main() {
  let data;
  try {
    const res = await fetch(NGROK_API);
    data = await res.json();
  } catch {
    console.error('ngrok is not running. Start it first:\n  npm run demo:ngrok\n');
    process.exit(1);
  }

  const tunnel =
    data.tunnels?.find((t) => t.public_url?.startsWith('https://')) ||
    data.tunnels?.[0];

  if (!tunnel?.public_url) {
    console.error('No ngrok tunnel found. Wait a few seconds and try again.');
    process.exit(1);
  }

  const webhookUrl = `${tunnel.public_url}/api/razorpay/webhook`;
  console.log('\nPaste this in Razorpay Dashboard → Webhooks → URL:\n');
  console.log(webhookUrl);
  console.log('\nEvents: payment.captured');
  console.log('Secret: copy into server/.env as RAZORPAY_WEBHOOK_SECRET=\n');
}

main();
