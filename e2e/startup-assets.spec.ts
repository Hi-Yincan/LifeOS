import { expect, test } from "@playwright/test";

for (const ratio of [1, 2, 3]) {
  test.describe(`${ratio}x LifeOS icons`, () => {
    test.use({ deviceScaleFactor: ratio });

    test("desktop and Portfolio share the local avatar without requesting a profile", async ({
      page,
      request,
    }, testInfo) => {
      const requested = new Set<string>();
      page.on("request", (resource) => {
        requested.add(new URL(resource.url()).pathname);
      });
      await page.goto("/");
      await expect(page.locator("#lifeos-boot")).toBeHidden({ timeout: 20000 });
      expect([...requested]).not.toContain("/System/LifeOS/portfolio.svg");
      expect([...requested]).not.toContain("/System/LifeOS/avatar.png");
      expect([...requested]).not.toContain("/System/LifeOS/lifeos.png");

      const shortcut = page.getByRole("button", {
        exact: true,
        name: "Portfolio",
      });
      const icon = shortcut.locator("figure > picture:first-child img");
      await expect(icon).toBeVisible();
      const expectedSize = 48 * ratio;
      const expectedPath = `/System/Icons/${expectedSize}x${expectedSize}/lifeos.webp`;
      expect((await request.get("/System/LifeOS/avatar.png")).status()).toBe(
        404
      );
      expect(
        (
          await request.get(
            `/System/Icons/${expectedSize}x${expectedSize}/lifeos-avatar.webp`
          )
        ).status()
      ).toBe(404);
      const src = await icon.evaluate(
        (image: HTMLImageElement) => image.currentSrc
      );
      const original = await request.get(expectedPath);
      expect(original.ok()).toBe(true);
      expect(src).toBe(
        `data:image/webp;base64,${(await original.body()).toString("base64")}`
      );
      expect(requested.has(expectedPath)).toBe(false);
      const favicon = page.locator('link[rel="icon"]');
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
        "content",
        "https://hyc.ac/System/LifeOS/lifeos.png"
      );
      await expect(favicon).toHaveAttribute(
        "href",
        "/System/LifeOS/favicon-48.png"
      );
      const faviconResponse = await request.get(
        "/System/LifeOS/favicon-48.png"
      );
      expect(faviconResponse.ok()).toBe(true);
      const iconBytes = await faviconResponse.body();
      expect(iconBytes.byteLength).toBeLessThan(4096);
      const portfolioPng = await request.get("/System/Icons/48x48/lifeos.png");
      expect(portfolioPng.ok()).toBe(true);
      expect(iconBytes.equals(await portfolioPng.body())).toBe(true);
      if (ratio === 2) {
        await page.screenshot({ path: testInfo.outputPath("desktop-2x.png") });
      }

      await shortcut.dblclick();
      const portfolio = page.getByRole("dialog", { name: "Portfolio" });
      await expect(portfolio.locator(".hyc-project-card")).toHaveCount(3);
      const addressIcon = portfolio.locator(".hyc-address img");
      await expect(addressIcon).toBeVisible();
      await expect
        .poll(() =>
          addressIcon.evaluate((img: HTMLImageElement) => img.naturalWidth)
        )
        .toBeGreaterThan(0);
      await expect(
        portfolio.getByRole("button", { name: /^About/ })
      ).toHaveCount(0);
      await expect(portfolio.locator(".hyc-about-avatar")).toHaveCount(0);
      if (ratio === 2) {
        await page.screenshot({
          path: testInfo.outputPath("portfolio-overview-2x.png"),
        });
      }
      await portfolio.getByRole("button", { name: "Explore work" }).click();
      await expect(portfolio.locator(".hyc-project-card")).toHaveCount(16);
      expect([...requested]).not.toContain("/content/profile.json");
      expect([...requested]).not.toContain("/System/LifeOS/lifeos.png");
      expect([...requested]).not.toContain("/System/LifeOS/avatar.png");
      expect([...requested]).not.toContain("/System/LifeOS/portfolio.svg");
      await expect(favicon).toHaveAttribute(
        "href",
        "/System/LifeOS/favicon-48.png"
      );
      if (ratio === 2) {
        await page.screenshot({
          path: testInfo.outputPath("portfolio-projects-2x.png"),
        });
      }
    });
  });
}
