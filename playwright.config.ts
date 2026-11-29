import { defineConfig, devices } from '@playwright/test';

const PREVIEW_PORT = 4173;
const PREVIEW_URL = `http://localhost:${String(PREVIEW_PORT)}`;
const SERVER_START_TIMEOUT_MILLISECONDS = 180_000;

/**
 * End-to-end tests against the production build (with its service worker),
 * on a phone-sized Chromium. Google is switched off so the runs do not depend
 * on credentials or the network (Google and Firebase are switched off).
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: PREVIEW_URL,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'mobile-chromium', use: { ...devices['Pixel 7'] } }],
  webServer: {
    command: `npm run build && npm run preview -- --port ${String(PREVIEW_PORT)} --strictPort`,
    url: PREVIEW_URL,
    reuseExistingServer: !process.env.CI,
    timeout: SERVER_START_TIMEOUT_MILLISECONDS,
    env: {
      VITE_GOOGLE_CLIENT_ID: '',
      VITE_GOOGLE_API_KEY: '',
      VITE_GOOGLE_PROJECT_NUMBER: '',
      VITE_FIREBASE_API_KEY: '',
      VITE_FIREBASE_AUTH_DOMAIN: '',
      VITE_FIREBASE_PROJECT_ID: '',
      VITE_FIREBASE_APP_ID: '',
      VITE_FIREBASE_GOOGLE_CLIENT_ID: '',
      VITE_BASE_PATH: '/',
    },
  },
});
