import { expect, test } from "@playwright/test";

test("native media and JavaScript tools resolve their resources in the browser", async ({
  page,
}) => {
  await page.goto("/?app=Terminal");
  await expect(page.locator("#lifeos-boot")).toBeHidden();
  const terminal = page.getByRole("dialog", { name: "Terminal" });
  const input = terminal.getByRole("textbox", { name: "Terminal input" });
  const rows = terminal.locator(".xterm-rows");
  const run = async (command: string): Promise<void> => {
    await input.pressSequentially(command);
    await input.press("Enter");
  };
  await expect(rows).toContainText("/Users/Public>");
  await run("mediainfo desktop.ini");
  await expect(rows).toContainText("General");
  await run("qjs 6*7");
  await expect(rows.getByText("42", { exact: true })).toBeVisible();
  // 在隔离的浏览器文件系统中转换一份站点图标，验证原生 Worker 与 WASM。
  await run("ffmpeg /System/LifeOS/favicon-48.png gif");
  await expect(rows).toContainText(/frame=\s*1.*\/Users\/Public>/s);
  await run("mediainfo /System/LifeOS/favicon-48.gif");
  await expect(rows).toContainText(/Format\s+: GIF/);
});

test("public snapshot excludes management fields and local service data", async ({
  request,
}) => {
  const response = await request.get("/content/projects.json");
  expect(response.ok()).toBe(true);
  const projects = (await response.json()) as {
    featured: boolean;
    id: string;
  }[];
  expect(projects.map(({ id }) => id)).toEqual([
    "aipm",
    "videonote",
    "agentero",
    "multica",
    "jobmap",
    "ocrsnip",
    "bililive-recorder-gui",
    "epay-observer-android",
    "neptune-aircon-client",
    "fanfan",
    "epay-go",
    "aris-geo",
    "vertical-hdd-power-mount",
    "idea",
    "agents-guidelines",
    "github-stats",
  ]);
  expect(
    projects.filter(({ featured }) => featured).map(({ id }) => id)
  ).toEqual(["aipm", "videonote", "agentero"]);
  expect(await response.text()).not.toMatch(
    /privateNote|updatedAt|"draft"|"version"|"published"/
  );
  const absentPaths = [
    "/content/profile.json",
    "/System/LifeOS/avatar.png",
    "/System/Icons/48x48/lifeos-avatar.webp",
    "/server/content/seed.json",
    "/server/.runtime/key.json",
    "/api/profile",
    "/api/projects",
    "/api/session",
    "/api/admin/projects",
  ];
  const responses = await Promise.all(
    absentPaths.map((path) => request.get(path))
  );
  responses.forEach((missingResponse) =>
    expect(missingResponse.status()).toBe(404)
  );
  expect(
    (
      await request.post("/api/session", { data: { key: "not-a-credential" } })
    ).status()
  ).toBe(501);
  expect((await request.get("/.index/fs.9p.json")).ok()).toBe(true);
  const release = (await (await request.get("/release.json")).json()) as {
    commit: string;
    content: string;
    mode: string;
  };
  expect(release.content).toBe("projects-only");
  expect(release.mode).toBe("static");
  expect(release.commit).toMatch(/^[a-f0-9]{40}$/);
});

test("public settings only expose preferences and never request a session", async ({
  page,
}) => {
  const apiRequests: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.startsWith("/api/")) {
      apiRequests.push(request.url());
    }
  });
  await page.goto("/?app=SystemSettings");
  const settings = page.locator(".hyc-settings");
  await expect(settings.locator('select[name="os-language"]')).toBeVisible();
  await expect(settings.locator("summary")).toHaveCount(0);
  await expect(settings.getByRole("button")).toHaveCount(0);
  await expect(
    settings.getByText(/maintenance|management|Administrator|Visitor/i)
  ).toHaveCount(0);
  await expect(page.locator('input[name="administrator-key"]')).toHaveCount(0);
  await page.locator('select[name="os-language"]').selectOption("zh");
  await expect(
    settings.getByRole("heading", { name: "系统设置" })
  ).toBeVisible();
  await expect(settings.getByText(/维护|管理|访客|密钥/)).toHaveCount(0);
  await page.goto("/?app=Portfolio&project=aipm");
  await expect(
    page.getByRole("heading", { exact: true, name: "AIPM" })
  ).toBeVisible();
  expect(apiRequests).toEqual([]);
});
