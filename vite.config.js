import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const razorpayKeyId = env.RAZORPAY_KEY_ID || env.VITE_RAZORPAY_KEY_ID || '';

  return {
    define: {
      'import.meta.env.VITE_RAZORPAY_KEY_ID': JSON.stringify(razorpayKeyId),
      'import.meta.env.VITE_USE_LOCAL_PAYMENTS': JSON.stringify(
        env.VITE_USE_LOCAL_PAYMENTS === 'true'
      ),
    },
    server: {
      port: 3000,
      host: true, // same Wi‑Fi: open http://YOUR_LAN_IP:3000 on phone
      open: true,
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:8787',
          changeOrigin: true,
        },
      },
    },
  };
});
