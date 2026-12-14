import { setTimeout as delay } from "node:timers/promises";
import { expect, type Page, test } from "@playwright/test";
import { pauseBoot } from "e2e/bootDelivery";

const recoveryFile = "**/_next/static/desktop-*/part-*.json";

const cacheDesktop = async (page: Page): Promise<void> => {
  await page.goto("/");
  await expect(page.locator("#lifeos-boot")).toBeHidden();
  await page.waitForFunction(async () => {
    const cache = await caches.open("lifeos-desktop");
    return Boolean(await cache.match("/_next/static/desktop"));
  });
};

test("a slow but progressing document does not start a second download", async ({
  page,
}) => {
  const requests: string[] = [];
  await page.route(recoveryFile, async (route) => {
    requests.push(route.request().url());
    await route.abort();
  });
  const session = await page.context().newCDPSession(page);
  await session.send("Network.emulateNetworkConditions", {
    downloadThroughput: 250000,
    latency: 100,
    offline: false,
    uploadThroughput: 500000,
  });
  await page.goto("/");
  expect(await page.evaluate(() => performance.now())).toBeGreaterThan(3000);
  const icon = page.getByRole("button", { exact: true, name: "Portfolio" });
  await icon.click();
  await expect(icon).toHaveAttribute("aria-pressed", "true");
  expect(requests).toEqual([]);
});

for (const { bandwidth, expected, mode } of [
  { bandwidth: 80000, expected: 2, mode: "normal" },
  { bandwidth: 45000, expected: 0, mode: "limited" },
  { bandwidth: 80000, expected: 0, mode: "saveData" },
  { bandwidth: 80000, expected: 0, mode: "unknown" },
]) {
  test(`a late first byte and slow body schedule ${expected} early requests with ${mode} connection`, async ({
    page,
  }) => {
    if (mode === "saveData" || mode === "unknown") {
      await page.addInitScript((saveData) => {
        Object.defineProperty(navigator, "connection", {
          value: saveData ? { downlink: 1, saveData } : undefined,
        });
      }, mode === "saveData");
    }
    // 只延迟首页首字节，此后持续交付正文。暂停补读，检查并发数。
    await page.route("/", async (route) => {
      await delay(4200);
      await route.continue();
    });
    const pending = Promise.withResolvers<void>();
    const requests: string[] = [];
    await page.route(recoveryFile, async (route) => {
      requests.push(route.request().url());
      await pending.promise;
      await route.continue();
    });
    const session = await page.context().newCDPSession(page);
    await session.send("Network.emulateNetworkConditions", {
      downloadThroughput: bandwidth,
      latency: 100,
      offline: false,
      uploadThroughput: 500000,
    });
    try {
      await page.goto("/", { waitUntil: "commit" });
      await expect(page.getByRole("status")).toHaveText("Starting up…");
      await expect(
        page.locator('script[data-boot-src*="/main-"]')
      ).toBeAttached({
        timeout: 12000,
      });
      expect(await page.evaluate(() => document.readyState)).toBe("loading");
      expect(requests).toHaveLength(expected);
      expect(requests.some((url) => url.endsWith("/part-0.json"))).toBe(false);
    } finally {
      pending.resolve();
      await session.send("Network.emulateNetworkConditions", {
        downloadThroughput: -1,
        latency: 0,
        offline: false,
        uploadThroughput: -1,
      });
    }
    const icon = page.getByRole("button", { exact: true, name: "Portfolio" });
    await icon.click();
    await expect(icon).toHaveAttribute("aria-pressed", "true");
  });
}

test("a stalled entry resumes from its last part without remounting the desktop", async ({
  page,
}) => {
  const requests: string[] = [];
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route(recoveryFile, async (route) => {
    requests.push(new URL(route.request().url()).pathname);
    await route.continue();
  });
  const { pending, release } = await pauseBoot(page, "entry");
  try {
    await page.goto("/", { waitUntil: "commit" });
    const icon = page.getByRole("button", { exact: true, name: "Portfolio" });
    await expect(icon).toBeVisible({ timeout: 8500 });
    await icon.click();
    await expect(icon).toHaveAttribute("aria-pressed", "true");
    expect(pending()).toBe(true);
    expect(requests).toHaveLength(1);
    expect(requests[0]).not.toContain("part-0.json");
  } finally {
    release();
  }
  await page.waitForLoadState("load");
  const selected = page.getByRole("button", { exact: true, name: "Portfolio" });
  await expect(selected).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("main > canvas")).toHaveCount(1);
  await selected.dblclick();
  await expect(page.getByRole("dialog", { name: "Portfolio" })).toBeFocused();
  expect(errors).toEqual([]);
});

test("the original response cancels an in-flight recovery and opens a single window", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const { promise, resolve: unblock } = Promise.withResolvers<void>();
  const { release } = await pauseBoot(page, "entry");
  await page.route(recoveryFile, async (route) => {
    await promise;
    await route.continue();
  });
  const started = page.waitForRequest(recoveryFile);
  const cancelled = page.waitForEvent("requestfailed", (request) =>
    request.url().includes("/part-")
  );
  try {
    await page.goto("/?app=Portfolio", { waitUntil: "commit" });
    await started;
    release();
    await cancelled;
    await expect(page.getByRole("dialog", { name: "Portfolio" })).toBeFocused();
  } finally {
    release();
    unblock();
    await page.unrouteAll({ behavior: "wait" });
  }
  await expect(page.getByRole("dialog")).toHaveCount(1);
  await expect(page.locator("main > canvas")).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("a broken response can recover before the first desktop resource arrives", async ({
  page,
}) => {
  const { release } = await pauseBoot(page, "resources", "disconnect");
  const failed = page.waitForEvent("requestfailed", (request) =>
    request.isNavigationRequest()
  );
  await page.goto("/", { waitUntil: "commit" });
  await expect(page.getByRole("status")).toHaveText("Starting up…");
  release();
  await failed;
  const icon = page.getByRole("button", { exact: true, name: "Portfolio" });
  await expect(icon).toBeVisible({ timeout: 10000 });
  await icon.click();
  await expect(icon).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator('[data-boot-icon-ready="true"]')).toHaveCount(6);
  await expect(page.locator("#clock")).toBeVisible();
  await expect(page.locator('main > canvas[aria-hidden="true"]')).toBeVisible();
});

test("a lost recovery request gets one more chance without reloading the page", async ({
  page,
}) => {
  const { pending, release } = await pauseBoot(page, "entry");
  const requests: string[] = [];
  await page.route(recoveryFile, async (route) => {
    requests.push(route.request().url());
    await (requests.length === 1
      ? route.abort("connectionreset")
      : route.continue());
  });
  try {
    await page.goto("/", { waitUntil: "commit" });
    const icon = page.getByRole("button", { exact: true, name: "Portfolio" });
    await icon.click({ timeout: 8000 });
    await expect(icon).toHaveAttribute("aria-pressed", "true");
    expect(pending()).toBe(true);
    expect(requests).toHaveLength(2);
    expect(requests[1]).toBe(requests[0]);
  } finally {
    release();
  }
});

test("a late navigation retries a silent recovery connection before the full transfer timeout", async ({
  page,
}) => {
  const { pending, release } = await pauseBoot(page, "entry");
  const first = Promise.withResolvers<void>();
  const requests: string[] = [];
  await page.route("/", async (route) => {
    await delay(4200);
    await route.fallback();
  });
  await page.route(recoveryFile, async (route) => {
    requests.push(route.request().url());
    if (requests.length === 1) await first.promise;
    await route.continue();
  });
  try {
    const started = page.waitForRequest(recoveryFile);
    await page.goto("/", { waitUntil: "commit" });
    await started;
    const icon = page.getByRole("button", { exact: true, name: "Portfolio" });
    await icon.click({ timeout: 6000 });
    await expect(icon).toHaveAttribute("aria-pressed", "true");
    expect(requests).toHaveLength(2);
    expect(requests[0]).toBe(requests[1]);
    expect(pending()).toBe(true);
  } finally {
    release();
    first.resolve();
    await page.unrouteAll({ behavior: "wait" });
  }
});

test("corrupt recovery content cannot open the desktop and the original stream can finish", async ({
  page,
}) => {
  const { release } = await pauseBoot(page, "entry");
  const integrity = page.waitForEvent(
    "console",
    (message) =>
      message.type() === "error" &&
      message.text().includes("Desktop integrity check failed")
  );
  await page.route(recoveryFile, async (route) => {
    const response = await route.fetch();
    const source = (await response.json()) as string;
    await route.fulfill({
      json: source.replace("entryLoaded=true", "entryLoaded=null"),
      response,
    });
  });
  try {
    await page.goto("/", { waitUntil: "commit" });
    await expect(page.getByRole("status")).toContainText("could not load", {
      timeout: 9000,
    });
    await integrity;
    await expect(page.locator("#lifeos-root")).toHaveAttribute("inert", "");
    await expect(page.getByRole("link", { name: "Reload" })).toBeVisible();
  } finally {
    release();
  }
  await expect(
    page.getByRole("button", { exact: true, name: "Portfolio" })
  ).toBeVisible();
});

test("a deep link reuses the verified desktop before the new response finishes", async ({
  page,
}) => {
  await cacheDesktop(page);
  const { pending, release } = await pauseBoot(page, "resources");
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await page.route(recoveryFile, (route) => route.abort());
  try {
    await page.goto("/?app=Portfolio", { waitUntil: "commit" });
    await expect(page.getByRole("dialog", { name: "Portfolio" })).toBeFocused();
    expect(pending()).toBe(true);
    expect(requests.filter((url) => url.includes("/part-"))).toEqual([]);
  } finally {
    release();
  }
  await page.waitForLoadState("load");
  await expect(page.getByRole("dialog")).toHaveCount(1);
});

test("a corrupt cache entry is rejected while the original document stays usable", async ({
  page,
}) => {
  await cacheDesktop(page);
  await page.evaluate(async () => {
    const cache = await caches.open("lifeos-desktop");
    const key = "/_next/static/desktop";
    const cached = await cache.match(key);
    if (!cached) throw new Error("Missing desktop cache");
    await cache.put(
      key,
      new Response("window.name = 'broken'", { headers: cached.headers })
    );
  });
  const { release } = await pauseBoot(page, "resources");
  const ignored = page.waitForEvent("console", (message) =>
    message.text().includes("Desktop integrity check failed")
  );
  try {
    await page.goto("/", { waitUntil: "commit" });
    await ignored;
    expect(await page.evaluate(() => window.name)).not.toBe("broken");
    await expect(page.locator("#lifeos-root")).toHaveAttribute("inert", "");
  } finally {
    release();
  }
  await expect(
    page.getByRole("button", { exact: true, name: "Portfolio" })
  ).toBeVisible();
});

test("without Web Crypto a stalled entry offers reload and waits for the original stream", async ({
  page,
}) => {
  await page.clock.install();
  await page.addInitScript(() => {
    Reflect.deleteProperty(Crypto.prototype, "subtle");
  });
  const requests: string[] = [];
  await page.route(recoveryFile, async (route) => {
    requests.push(route.request().url());
    await route.abort();
  });
  const { release } = await pauseBoot(page, "entry");
  try {
    await page.goto("/", { waitUntil: "commit" });
    await expect(page.locator("#lifeos-boot")).toBeVisible();
    await page.clock.runFor(5100);
    await expect(page.getByRole("status")).toContainText(
      "Still loading resources"
    );
    await expect(page.getByRole("link", { name: "Reload" })).toBeVisible();
    await expect(page.locator("#lifeos-root")).toHaveAttribute("inert", "");
    expect(requests).toEqual([]);
  } finally {
    release();
  }
  await expect(page.getByRole("button", { name: "Portfolio" })).toBeVisible();
});

test("the first document works when cache storage is blocked", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "caches", {
      get() {
        throw new DOMException("Access denied", "SecurityError");
      },
    });
  });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  const icon = page.getByRole("button", { exact: true, name: "Portfolio" });
  await icon.click();
  await expect(icon).toHaveAttribute("aria-pressed", "true");
  expect(errors).toEqual([]);
});

test("a broken connection offers an early retry even when parsing never finishes", async ({
  page,
}) => {
  await page.clock.install();
  let attempts = 0;
  await page.route(recoveryFile, async (route) => {
    attempts += 1;
    await route.abort();
  });
  const { release } = await pauseBoot(page, "entry", "disconnect");
  const failed = page.waitForEvent("requestfailed", (request) =>
    request.isNavigationRequest()
  );
  await page.goto("/", { waitUntil: "commit" });
  await expect(page.locator("#lifeos-boot")).toBeVisible();
  release();
  await failed;
  await page.clock.runFor(5100);
  await expect(page.getByRole("status")).toContainText("could not load");
  expect(attempts).toBe(2);
  await expect(page.locator("#lifeos-root")).toHaveAttribute("inert", "");
  const retry = page.getByRole("link", { exact: true, name: "Reload" });
  await expect(retry).toBeVisible({ timeout: 1000 });
  await retry.click();
  const icon = page.getByRole("button", { exact: true, name: "Portfolio" });
  await icon.click();
  await expect(icon).toHaveAttribute("aria-pressed", "true");
});

for (const { mainThread, ratio } of [
  { ratio: 1 },
  { ratio: 2 },
  { ratio: 3 },
  { mainThread: true, ratio: 2 },
]) {
  test.describe(`${ratio}x first visit${mainThread ? " without OffscreenCanvas" : ""}`, () => {
    test.use({ deviceScaleFactor: ratio });

    test("the default desktop works with only the first document", async ({
      page,
    }) => {
      const errors: string[] = [];
      const extraRequests: string[] = [];
      let navigated = false;
      if (mainThread) {
        await page.addInitScript(() => {
          Reflect.deleteProperty(window, "OffscreenCanvas");
        });
      }
      page.on("pageerror", (error) => errors.push(error.message));
      await page.context().route("**/*", async (route) => {
        const request = route.request();
        if (
          !navigated &&
          request.isNavigationRequest() &&
          new URL(request.url()).pathname === "/"
        ) {
          navigated = true;
          await route.continue();
          return;
        }
        extraRequests.push(new URL(request.url()).pathname);
        await route.abort();
      });
      await page.goto("/", { waitUntil: "commit" });
      await expect(page.locator("#lifeos-boot")).toBeHidden();
      await expect(page.locator("#lifeos-root")).not.toHaveAttribute("inert");
      await expect(page.locator("#lifeos-root")).not.toHaveAttribute(
        "aria-hidden"
      );
      await expect(page.locator('[data-boot-icon-ready="true"]')).toHaveCount(
        6
      );
      await expect(page.locator("#clock")).toBeVisible();
      await expect(
        page.locator('main > canvas[aria-hidden="true"]')
      ).toBeVisible();
      const shortcut = page.getByRole("button", {
        exact: true,
        name: "Portfolio",
      });
      await shortcut.click();
      await expect(shortcut).toHaveAttribute("aria-pressed", "true");
      expect(navigated).toBe(true);
      expect(await page.evaluate(() => window.LifeOSBoot?.ready)).toBe(true);
      expect(errors).toEqual([]);
      expect(extraRequests).toEqual([]);
    });
  });
}
