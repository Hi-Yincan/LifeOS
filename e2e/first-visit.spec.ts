import { expect, test } from "@playwright/test";
import { pauseBoot } from "e2e/bootDelivery";

test("a broken connection offers an early retry even when parsing never finishes", async ({
  page,
}) => {
  await page.clock.install();
  const { release } = await pauseBoot(page, "entry", "disconnect");
  const failed = page.waitForEvent("requestfailed", (request) =>
    request.isNavigationRequest()
  );
  await page.goto("/", { waitUntil: "commit" });
  await expect(page.locator("#lifeos-boot")).toBeVisible();
  release();
  await failed;
  await page.clock.fastForward(5100);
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
