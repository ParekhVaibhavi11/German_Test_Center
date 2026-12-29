import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const backendUrl = env.VITE_DEV_BACKEND_URL || 'http://localhost:5000';

  return {
    plugins: [react()],
    server: {
      fs: {
        deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/backend/**', '**/German-tests/**', '**/tests/*/**'],
      },
      host: env.VITE_DEV_SERVER_HOST || '0.0.0.0',
      port: Number(env.VITE_DEV_SERVER_PORT) || 5173,
      proxy: {
        '/api': {
          target: backendUrl,
          changeOrigin: true,
        },
      },
    },
  };
});
