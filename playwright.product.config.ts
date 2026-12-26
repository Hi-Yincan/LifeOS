import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.LIFEOS_PORT ?? 4393);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("Invalid LIFEOS_PORT");
}
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  fullyParallel: true,
  projects: [{ name: "chromium", use: devices["Desktop Chrome"] }],
  reporter: [["list"], ["html", { open: "never" }]],
  retries: 0,
  testDir: "e2e",
  testMatch: [
    "boot.spec.ts",
    "first-visit.spec.ts",
    "startup-assets.spec.ts",
    "dashboard.spec.ts",
    "desktop-drag.spec.ts",
    "product.spec.ts",
    "lifeos-ui.spec.ts",
    "public.spec.ts",
    "messenger-*.spec.ts",
  ],
  use: {
    baseURL,
    locale: "en-US",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "python3 scripts/product/serve-static.py",
    env: { LIFEOS_PORT: String(port) },
    reuseExistingServer: false,
    url: `${baseURL}/release.json`,
  },
  // 无硬件加速时，并行渲染多份海面和星空会挤占启动测试的时间预算。
  workers: 1,
});
