import { defineConfig } from '@playwright/test';

const port = 5199;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  use: { baseURL: `http://localhost:${port}`, browserName: 'chromium' },
  // Tests drive a real build, so they can run while `npm run dev` is open.
  webServer: {
    command: `npx vite build --outDir node_modules/.e2e-build && npx vite preview --outDir node_modules/.e2e-build --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
  },
});
