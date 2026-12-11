import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 60000,
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:8017', channel: 'msedge', actionTimeout: 10000, viewport: { width: 1440, height: 1000 }, trace: 'retain-on-failure' },
  webServer: {
    command: `"${process.platform === 'win32' ? '.venv\\Scripts\\python.exe' : '.venv/bin/python'}" tests/serve_e2e.py`,
    url: 'http://127.0.0.1:8017/health',
    reuseExistingServer: false,
    timeout: 30000,
  },
});
