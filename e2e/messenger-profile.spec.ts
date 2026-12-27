import { expect, test } from "@playwright/test";
import { npubEncode } from "nostr-tools/nip19";

test.beforeEach(async ({ page }) => {
  // 测试不向公共中继发布资料或发送私信。
  await page.routeWebSocket(/wss?:\/\//, (socket) => socket.close());
  await page.goto("/?app=Messenger");
});

test("a fresh Messenger has no site contacts and accepts an explicit recipient", async ({
  context,
  page,
}) => {
  const chats = page.getByRole("list", { exact: true, name: "Chats" });
  await expect(chats).toBeVisible();
  await expect(chats.getByRole("figure")).toHaveCount(0);
  await page.getByRole("button", { exact: true, name: "New message" }).click();
  const to = page.getByRole("textbox", { exact: true, name: "To" });
  await expect(to).toBeVisible();
  await expect(page.getByRole("list", { name: "Suggestions" })).toHaveCount(0);

  // 只在隔离浏览器中打开合成地址，不发送消息。
  const address = npubEncode("10".repeat(32));
  await to.fill(address);
  await expect(to).toHaveCount(0);
  await expect(
    page
      .getByRole("list", { name: "Messages" })
      .getByText(`${address.slice(0, 10)}…${address.slice(-4)}`, {
        exact: true,
      })
  ).toBeVisible();
  await expect(page.locator('button[aria-label="Profile"] img')).toHaveCount(0);
  await page.getByRole("button", { exact: true, name: "Profile" }).click();
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByRole("menuitem", { name: "Copy npub address" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    address
  );
  await page.getByRole("button", { exact: true, name: "Profile" }).click();
  await page.getByRole("menuitem", { exact: true, name: "Block" }).click();
  await expect(chats).toBeVisible();
  await page.reload();
  await page.getByRole("button", { exact: true, name: "Profile" }).click();
  await expect(
    page.getByRole("menuitem", { exact: true, name: "Unblock All (1)" })
  ).toBeVisible();
  await expect(chats.getByRole("figure")).toHaveCount(0);
});

test("six banner presets preview without publishing and cancellation preserves the profile", async ({
  page,
}, testInfo) => {
  const banner = page
    .locator('button[aria-label="Profile"]')
    .locator("xpath=../..");
  const original = await banner.evaluate(
    (element) => getComputedStyle(element).backgroundImage
  );
  await page.getByRole("button", { exact: true, name: "Profile" }).click();
  await page.getByRole("menuitem", { name: "Edit Banner" }).click();
  const editor = page.getByRole("region", { name: "Edit banner" });
  const previews = new Set<string>();

  /* eslint-disable no-await-in-loop -- 同一预览必须逐项切换并核验。 */
  for (const name of [
    "Deep sea",
    "Aurora",
    "Sunset",
    "Pine forest",
    "Violet night",
    "Graphite",
  ]) {
    const preset = editor.getByRole("button", { exact: true, name });
    await preset.click();
    await expect(preset).toHaveAttribute("aria-pressed", "true");
    const background = await page
      .getByRole("img", { name: "Banner preview" })
      .evaluate((element) => (element as HTMLElement).style.backgroundImage);
    expect(background).toContain("data:image/jpeg;base64,");
    previews.add(background);
  }
  /* eslint-enable no-await-in-loop */
  expect(previews.size).toBe(6);
  await editor.getByRole("button", { exact: true, name: "Aurora" }).click();
  await page.screenshot({ path: testInfo.outputPath("banner-presets.png") });
  await editor.getByRole("button", { name: "Cancel" }).click();
  await expect(banner).toHaveCSS("background-image", original);
  await expect(
    page.getByRole("button", { exact: true, name: "Profile" })
  ).toBeFocused();
});

test("banner save errors retain the selection and invalid custom URLs cannot publish", async ({
  page,
}) => {
  await page.getByRole("button", { exact: true, name: "Profile" }).click();
  await page.getByRole("menuitem", { name: "Edit Banner" }).click();
  const editor = page.getByRole("region", { name: "Edit banner" });
  await editor.getByRole("button", { name: "Sunset" }).click();
  await editor.getByRole("button", { name: "Save banner" }).click();
  await expect(editor.getByRole("alert")).toHaveText(
    "The banner could not be saved. Check your relay connection and try again."
  );
  await expect(editor.getByRole("button", { name: "Sunset" })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await editor.locator("summary").click();
  await editor
    .getByRole("textbox", { name: "Custom image URL" })
    .fill("file:///invalid-banner.png");
  await editor.getByRole("button", { name: "Save banner" }).click();
  await expect(editor.getByRole("alert")).toHaveText(
    "Enter an HTTP or HTTPS image URL."
  );
});

test("Chinese banner presets fit a narrow window", async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ height: 667, width: 375 });
  await page.evaluate(() =>
    localStorage.setItem(
      "hyc.preferences.v1",
      JSON.stringify({ language: "zh" })
    )
  );
  await page.reload();
  await page.getByRole("button", { exact: true, name: "Profile" }).click();
  await page.getByRole("menuitem", { name: "修改背景图" }).click();
  const editor = page.getByRole("region", { name: "修改背景图" });
  await expect(editor.locator(".banner-presets button")).toHaveText([
    "深海",
    "极光",
    "晚霞",
    "松林",
    "紫夜",
    "石墨",
  ]);
  await editor.getByRole("button", { exact: true, name: "松林" }).click();
  await expect(
    editor.getByRole("button", { name: "保存背景图" })
  ).toBeInViewport();
  expect(
    await editor.evaluate(
      (element) => element.scrollWidth <= element.clientWidth
    )
  ).toBe(true);
  await page.screenshot({
    path: testInfo.outputPath("banner-presets-zh-narrow.png"),
  });
  await editor.getByRole("button", { exact: true, name: "取消" }).click();
  await expect(
    page.getByRole("list", { exact: true, name: "Chats" })
  ).toBeVisible();
});
