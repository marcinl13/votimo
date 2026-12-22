import { defineConfig } from '@playwright/test';

export default defineConfig({
  webServer: {
    command: 'pnpm run build && pnpm exec vite preview --host localhost --port 5173',
    url: 'http://localhost:5173',
    env: {
      PUBLIC_CONVEX_URL: 'http://127.0.0.1:3210',
      PUBLIC_CONVEX_SITE_URL: 'http://127.0.0.1:3211',
      PUBLIC_SITE_URL: 'http://localhost:5173'
    }
  },
  use: {
    baseURL: 'http://localhost:5173'
  },
  testMatch: '**/*.e2e.{ts,js}'
});
