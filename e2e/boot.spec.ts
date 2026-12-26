import { expect, type Page, test } from "@playwright/test";
import { addLateStyles, pauseBoot } from "e2e/bootDelivery";

declare global {
  interface Window {
    waitForGalaxy: () => Promise<void>;
    waitForIcon: () => Promise<void>;
  }
}

const fontPath =
  "/Program%20Files/kiwiirc/static/fonts/fontawesome-webfont.af7ae505.woff2";

test("startup paints before application scripts and styles arrive", async ({
  page,
}, testInfo) => {
  const { release } = await pauseBoot(page);
  await page.goto("/", { waitUntil: "commit" });
  const boot = page.locator("#lifeos-boot");
  await expect(boot).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("Starting up…");
  await expect(page.locator("#lifeos-root")).toHaveAttribute("inert", "");
  await expect(page.getByRole("navigation", { name: "Taskbar" })).toHaveCount(
    0
  );
  await expect(boot.locator(".boot-name")).toHaveText("LifeOS");
  await expect(boot.locator("#lifeos-sea")).toHaveAttribute(
    "data-view",
    "surface"
  );
  await expect(boot.locator("#lifeos-sea")).toHaveCSS("opacity", "1");
  await page.screenshot({ path: testInfo.outputPath("startup-desktop.png") });
  release();
  await expect(boot).toBeHidden({ timeout: 20000 });
  await expect(
    page.getByRole("button", { exact: true, name: "Portfolio" })
  ).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator("#lifeos-sea")).toHaveCount(0);
});

test("waves submerge the camera, resurface and give way to the real wallpaper", async ({
  page,
}, testInfo) => {
  const { release } = await pauseBoot(page);
  const water = page.locator("#lifeos-sea");
  const root = page.locator("#lifeos-root");
  try {
    await page.goto("/", { waitUntil: "commit" });
    await expect(water).toHaveAttribute("data-view", "underwater", {
      timeout: 9000,
    });
    await expect(root).toHaveAttribute("inert", "");
    await page.screenshot({ path: testInfo.outputPath("underwater.png") });
    await expect(water).toHaveAttribute("data-view", "surface");
  } finally {
    release();
  }
  await expect(water).toHaveAttribute("data-view", "rising");
  await expect(root).toHaveAttribute("inert", "");
  await expect(root.locator('main > canvas[aria-hidden="true"]')).toBeVisible();
  const desktop = root.locator('main > ol[aria-label="Desktop"]');
  await expect(desktop).toHaveCSS("opacity", "0");
  await page.keyboard.press("Escape");
  await expect(water).toHaveCount(0);
  await expect(root).not.toHaveAttribute("inert");
  await expect(desktop).toHaveCSS("opacity", "1");
  await expect(page.locator("#lifeos-boot")).toBeHidden();
});

test("the static seascape can complete without an ocean WebGL context", async ({
  page,
}) => {
  const { release } = await pauseBoot(page);
  await page.addInitScript(() => {
    const native = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      configurable: true,
      value(this: HTMLCanvasElement, ...args: Parameters<typeof native>) {
        // eslint-disable-next-line unicorn/no-null -- 浏览器不支持所请求的上下文时返回 null。
        return this.id === "lifeos-sea" ? null : native.apply(this, args);
      },
      writable: true,
    });
  });
  try {
    await page.goto("/", { waitUntil: "commit" });
    await expect(page.locator(".boot-coast")).toBeVisible();
    await expect(page.locator("#lifeos-sea")).toHaveCSS("opacity", "0");
    await expect(page.locator("#lifeos-root")).toHaveAttribute("inert", "");
  } finally {
    release();
  }
  await expect(page.locator("#lifeos-boot")).toBeHidden();
  await expect(page.getByRole("button", { name: "My PC" })).toBeVisible();
});

for (const manifest of ["_ssgManifest", "_buildManifest"] as const) {
  test(`desktop is interactive while ${manifest} is pending`, async ({
    page,
  }) => {
    const { pending, release } = await pauseBoot(page, manifest);
    const deepLink = manifest === "_buildManifest";
    try {
      await page.goto(deepLink ? "/?app=Dashboard" : "/", {
        waitUntil: "commit",
      });
      await expect(page.locator('[data-boot-icon-ready="true"]')).toHaveCount(
        6
      );
      expect(pending()).toBe(true);
      await expect(page.locator("#lifeos-boot")).toBeHidden();
      await expect(page.locator("#lifeos-root")).not.toHaveAttribute("inert");
      if (!deepLink) {
        await page
          .getByRole("button", { exact: true, name: "Portfolio" })
          .dblclick();
      }
      await expect(
        page.getByRole("dialog", { name: deepLink ? "Dashboard" : "Portfolio" })
      ).toBeFocused();
      expect(await page.evaluate(() => document.readyState)).toBe("loading");
      expect(pending()).toBe(true);
    } finally {
      release();
      await page.unrouteAll({ behavior: "wait" });
    }
    await page.waitForLoadState("load");
    await expect(page.getByRole("dialog")).toHaveCount(1);
  });
}

test("startup ignores an unrelated document font still loading", async ({
  page,
}) => {
  const { promise: blocked, resolve: release } = Promise.withResolvers<void>();
  await page.route(fontPath, async (route) => {
    await blocked;
    await route.continue();
  });
  await page.addInitScript((path) => {
    const face = new FontFace("Unrelated", `url('${path}')`);
    document.fonts.add(face);
    face.load();
  }, fontPath);
  try {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("#lifeos-boot")).toBeHidden();
    expect(await page.evaluate(() => document.fonts.status)).toBe("loading");
    await expect(page.getByRole("button", { name: "My PC" })).toBeVisible();
  } finally {
    release();
    await page.unrouteAll({ behavior: "wait" });
  }
});

// 只让 Dashboard 标题里的 D 匹配测试字体，验证检查使用了实际文字。
const addDesktopFont = async (
  page: Page,
  styles?: Promise<void>
): Promise<void> => {
  await addLateStyles(page);
  await page.route("**/_next/static/css/*.css", async (route) => {
    const response = await route.fetch();
    await styles;
    await route.fulfill({
      body: `${await response.text()}
        @font-face {
          font-family: BootLabel;
          src: url('${fontPath}') format('woff2');
          unicode-range: U+0044;
        }
        main > ol[aria-label="Desktop"] figcaption {
          font-family: BootLabel, system-ui !important;
        }`,
      response,
    });
  });
};

test("startup waits for desktop fonts supplied by late styles", async ({
  page,
}) => {
  const styles = Promise.withResolvers<void>();
  const font = Promise.withResolvers<void>();
  await addDesktopFont(page, styles.promise);
  await page.route(fontPath, async (route) => {
    await font.promise;
    await route.continue();
  });
  try {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator('[data-boot-icon-ready="true"]')).toHaveCount(6);
    styles.resolve();
    await expect(page.locator("#lifeos-boot-status")).toHaveText(
      "Preparing desktop…"
    );
    await expect
      .poll(() => page.evaluate(() => document.fonts.status))
      .toBe("loading");
    await expect(page.locator("#lifeos-root")).toHaveAttribute("inert", "");
  } finally {
    styles.resolve();
    font.resolve();
    await page.unrouteAll({ behavior: "wait" });
  }
  await expect(page.locator("#lifeos-boot")).toBeHidden();
  expect(
    await page.evaluate(() => document.fonts.check("12px BootLabel", "D"))
  ).toBe(true);
});

test("a failed desktop font offers a retry and recovers on reload", async ({
  page,
}) => {
  await addDesktopFont(page);
  await page.route(fontPath, (route) => route.abort());
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("status")).toContainText("could not load");
  await expect(page.locator("#lifeos-root")).toHaveAttribute("inert", "");
  await page.unroute(fontPath);
  await page.getByRole("link", { name: "Reload" }).click();
  await expect(page.locator("#lifeos-boot")).toBeHidden();
  await expect(page.getByRole("button", { name: "My PC" })).toBeVisible();
});

test("startup stays within an iPad viewport and enters as soon as resources arrive", async ({
  page,
}, testInfo) => {
  const { release } = await pauseBoot(page);
  await page.setViewportSize({ height: 1024, width: 768 });
  await page.goto("/", { waitUntil: "commit" });
  await expect(page.locator("#lifeos-boot")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("startup-ipad.png") });
  expect(
    await page.locator("#lifeos-boot").evaluate((el) => el.scrollWidth)
  ).toBe(768);
  release();
  await expect(page.locator("#lifeos-boot")).toBeHidden({ timeout: 20000 });
});

test("startup waits for the desktop icon to load and decode", async ({
  page,
}) => {
  const { promise: blocked, resolve: release } = Promise.withResolvers<void>();
  await page.exposeFunction("waitForIcon", () => blocked);
  await page.addInitScript(() => {
    const { decode: nativeDecode } = HTMLImageElement.prototype;
    HTMLImageElement.prototype.decode = async function decode() {
      if (this.closest('button[aria-label="Portfolio"]')) {
        await window.waitForIcon();
      }
      await nativeDecode.call(this);
    };
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#lifeos-boot-status")).toHaveText(
    "Preparing desktop…"
  );
  await expect(page.locator("#lifeos-root")).toHaveAttribute(
    "aria-hidden",
    "true"
  );
  await page.keyboard.press("Shift+Escape");
  await expect(page.locator("#startMenu")).toHaveCount(0);
  release();
  await expect(page.locator("#lifeos-boot")).toBeHidden({ timeout: 20000 });
  await expect(page.locator("#lifeos-root")).not.toHaveAttribute("inert");
  await page.getByRole("button", { exact: true, name: "Portfolio" }).dblclick();
  await expect(page.getByRole("dialog", { name: "Portfolio" })).toBeVisible();
});

test("application styles remain required after scripts initialize the desktop", async ({
  page,
}) => {
  await addLateStyles(page);
  const { promise: blocked, resolve: release } = Promise.withResolvers<void>();
  await page.route("**/_next/static/css/**", async (route) => {
    await blocked;
    await route.continue();
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator('[data-boot-icon-ready="true"]')).toHaveCount(6);
  await expect(page.locator("#clock")).toBeAttached();
  await expect(page.locator("#lifeos-boot-status")).toHaveText("Starting up…");
  await expect(page.locator("#lifeos-root")).toHaveAttribute("inert", "");
  release();
  await expect(page.locator("#lifeos-boot")).toBeHidden({ timeout: 20000 });
});

test("startup waits for the wallpaper worker to render", async ({ page }) => {
  const { promise: blocked, resolve: release } = Promise.withResolvers<void>();
  let workerRequests = 0;
  await page.exposeFunction("waitForGalaxy", () => {
    workerRequests += 1;
    return blocked;
  });
  await page.addInitScript(() => {
    const NativeWorker = window.Worker;
    window.Worker = class extends NativeWorker {
      public constructor(scriptURL: string | URL, options?: WorkerOptions) {
        super(scriptURL, options);
        if (options?.name === "Wallpaper (Galaxy)") {
          const ready = window.waitForGalaxy();
          this.postMessage = (
            message: unknown,
            transfers?: StructuredSerializeOptions | Transferable[]
          ) => {
            ready.then(() =>
              super.postMessage(
                message,
                Array.isArray(transfers) ? { transfer: transfers } : transfers
              )
            );
          };
        }
      }
    };
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#lifeos-boot-status")).toHaveText(
    "Loading wallpaper…"
  );
  expect(workerRequests).toBeGreaterThan(0);
  release();
  await expect(page.locator("#lifeos-boot")).toBeHidden({ timeout: 20000 });
  await expect(
    page.locator('main > canvas[aria-hidden="true"]')
  ).toBeAttached();
});

test("failed application resources keep the gate closed and allow reload", async ({
  page,
}) => {
  const { release } = await pauseBoot(page, "entry", "truncate");
  await page.goto("/", { waitUntil: "commit" });
  await expect(page.locator("#lifeos-boot")).toBeVisible();
  release();
  await expect(page.getByRole("status")).toContainText("could not load");
  await expect(page.locator("#lifeos-root")).toHaveAttribute("inert", "");
  await page.unrouteAll({ behavior: "wait" });
  await page.getByRole("link", { exact: true, name: "Reload" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#lifeos-boot")).toBeHidden({ timeout: 20000 });
  await expect(
    page.getByRole("button", { exact: true, name: "Portfolio" })
  ).toBeVisible();
});

test("long waits offer recovery without opening an unfinished desktop", async ({
  page,
}) => {
  const { release } = await pauseBoot(page);
  await page.clock.install();
  await page.goto("/", { waitUntil: "commit" });
  await expect(page.locator("#lifeos-boot")).toBeVisible();
  await page.clock.fastForward(5000);
  await expect(page.getByRole("status")).toContainText(
    "Still loading resources"
  );
  await expect(page.locator("#lifeos-boot")).toBeVisible();
  await expect(
    page.getByRole("link", { exact: true, name: "Reload" })
  ).toBeVisible();
  await expect(page.locator("#lifeos-root")).toHaveAttribute(
    "aria-hidden",
    "true"
  );
  release();
  await page.unrouteAll({ behavior: "wait" });
  await expect(page.locator("#lifeos-boot")).toBeHidden({ timeout: 20000 });
  await expect(page.locator("#lifeos-root")).not.toHaveAttribute("inert");
});

test.describe("Chinese startup and reduced motion", () => {
  test.use({
    locale: "zh-CN",
    reducedMotion: "reduce",
    viewport: { height: 844, width: 390 },
  });

  test("uses saved language immediately and fits a phone", async ({
    page,
  }, testInfo) => {
    const { release } = await pauseBoot(page, "start", "truncate");
    await page.addInitScript(() =>
      localStorage.setItem(
        "hyc.preferences.v1",
        JSON.stringify({ language: "zh" })
      )
    );
    await page.goto("/", { waitUntil: "commit" });
    await expect(page.getByRole("status")).toHaveText("正在启动系统…");
    expect(
      await page
        .locator(".boot-tide i")
        .first()
        .evaluate((el) => getComputedStyle(el).animationName)
    ).toBe("none");
    await expect(page.locator("#lifeos-sea")).toHaveAttribute(
      "data-view",
      "still"
    );
    expect(
      await page.locator("#lifeos-boot").evaluate((el) => el.scrollWidth)
    ).toBe(390);
    await page.screenshot({
      path: testInfo.outputPath("startup-phone.png"),
    });
    release();
    await expect(page.getByRole("status")).toContainText("启动资源加载失败");
    await expect(page.getByRole("link", { name: "重新加载" })).toBeVisible();
  });
});

test("missing pages show their error page without a startup gate", async ({
  page,
}) => {
  await page.goto("/404.html");
  await expect(page.locator("#lifeos-boot")).toHaveCount(0);
});

test("startup also completes with main-thread wallpaper and clock rendering", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, "OffscreenCanvas");
  });
  await page.goto("/");
  await expect(page.locator("#lifeos-boot")).toBeHidden({ timeout: 20000 });
  await expect(page.locator("#clock")).toContainText(/\d+:\d+/);
  await expect(
    page.locator('main > canvas[aria-hidden="true"]')
  ).toBeAttached();
});

test("deep-linked windows regain native focus after startup", async ({
  page,
}) => {
  await page.goto("/?app=Dashboard&dashboard=personal&dashboardItem=heartRate");
  await expect(page.locator("#lifeos-boot")).toBeHidden({ timeout: 20000 });
  const dashboard = page.getByRole("dialog", {
    exact: true,
    name: "Dashboard",
  });
  await expect(dashboard).toBeFocused();
  await page.getByRole("button", { exact: true, name: "Start" }).click();
  await page
    .locator('nav[aria-label="Start"]')
    .getByRole("button", { name: "System settings" })
    .click();
  const settings = page.getByRole("dialog", {
    exact: true,
    name: "System settings",
  });
  await settings.locator('select[name="os-language"]').selectOption("zh");
  await page
    .getByRole("dialog", { exact: true, name: "系统设置" })
    .getByRole("button", { exact: true, name: "关闭" })
    .click();
  await expect(
    page.getByRole("dialog", { exact: true, name: "系统设置" })
  ).toHaveCount(0);
});
