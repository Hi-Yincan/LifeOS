import {
  expect,
  type Locator,
  type Page,
  type Request,
  test,
} from "@playwright/test";

const expectNoManagement = async (scope: Locator): Promise<void> => {
  await expect(
    scope.getByRole("button", {
      name: /^(?:Enter management|New project|Edit project|Save draft|Publish saved version|Unpublish|Sign out|Manage content|Management|进入管理|新建作品|编辑作品|保存草稿|发布已保存版本|下架|退出管理|内容管理|管理模式)$/,
    })
  ).toHaveCount(0);
  await expect(
    scope.locator(
      'input[type="password"], input[name="administrator-key"], .hyc-editor, .hyc-maintenance, input[name="project-title"]'
    )
  ).toHaveCount(0);
  await expect(
    scope.locator("summary").filter({ hasText: /Site maintenance|站点维护/ })
  ).toHaveCount(0);
  await expect(
    scope.getByText(
      /^(?:Administrator|Visitor|Management|管理员|访客|管理模式)$/
    )
  ).toHaveCount(0);
};

test("plain visits show the desktop; portfolio remains opt-in", async ({
  page,
}) => {
  await page.goto("/");
  const shortcut = page.getByRole("button", { exact: true, name: "Portfolio" });
  await expect(shortcut).toBeVisible();
  await expect(page).toHaveTitle("LifeOS");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await shortcut.dblclick();
  await expect(page.getByRole("dialog", { name: "Portfolio" })).toBeVisible();
  await expect(
    page.getByRole("heading", { exact: true, name: "Selected work" })
  ).toBeVisible();
  await page.goto("/");
  await expect(shortcut).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("portfolio project links load public content", async ({ page }) => {
  await page.goto("/?app=Portfolio&project=aipm");
  await expect(
    page.getByRole("heading", { exact: true, name: "AIPM" })
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "View source" })).toHaveAttribute(
    "href",
    "https://github.com/AI-PM-Wiki/AIPM"
  );
  await expect(
    page.getByRole("link", { name: "Open project" })
  ).toHaveAttribute("href", "https://aipm.ac/");
});

// 核验真实 iframe 的导航请求，并在发往第三方前中止。拒绝嵌入也不应另开宿主标签页。
const expectBrowserWindow = async (
  page: Page,
  url: string,
  activate: () => Promise<void>,
  desktop = page.url()
): Promise<void> => {
  const target = new URL(url);
  target.hash = "";
  const pattern = `${target.origin}/**`;
  await page
    .context()
    .route(pattern, (route) => route.abort("blockedbyclient"));
  try {
    const navigation = page.waitForRequest(
      (request) =>
        request.isNavigationRequest() &&
        request.frame().parentFrame() === page.mainFrame() &&
        request.url().split("#")[0] === target.href
    );
    await Promise.all([navigation, activate()]);
    const address = page.getByLabel("Address and search bar", { exact: true });
    const browser = page.getByRole("dialog").filter({ has: address });
    await expect(address).toHaveValue(url);
    await expect(browser.locator("iframe")).toBeVisible();
    await expect(page).toHaveURL(desktop);
    expect(page.context().pages()).toHaveLength(1);
    await browser.getByRole("button", { exact: true, name: "Close" }).click();
    await expect(browser).toHaveCount(0);
  } finally {
    await page.context().unroute(pattern);
  }
};

test("project destinations open in LifeOS Browser without leaving the project", async ({
  page,
}) => {
  await page.goto("/?app=Portfolio");
  await page
    .locator('a[href$="project=aipm"]')
    .click({ modifiers: ["ControlOrMeta"] });
  const project = page.getByRole("link", { name: "Open project" });
  const source = page.getByRole("link", { name: "View source" });
  await expect(project).toBeVisible();
  await expectBrowserWindow(page, "https://aipm.ac/", () =>
    project.press("Enter")
  );
  await expectBrowserWindow(page, "https://github.com/AI-PM-Wiki/AIPM", () =>
    source.click()
  );
  await project.click({ button: "right" });
  await expect(
    page.getByRole("menuitem", { name: "Copy link address" })
  ).toBeVisible();
  await expectBrowserWindow(page, "https://aipm.ac/", () =>
    page.getByRole("menuitem", { name: "Open in LifeOS Browser" }).click()
  );
  await expect(page.getByRole("heading", { name: "AIPM" })).toBeVisible();
});

test.describe("Chinese project links", () => {
  test.use({ locale: "zh-CN", viewport: { height: 844, width: 390 } });

  test("copies a project URL from the desktop menu without navigating", async ({
    context,
    page,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/?app=Portfolio&project=aipm");
    const source = page.getByRole("link", { name: "查看源码" });
    await source.click({ button: "right" });
    await expect(
      page.getByRole("menuitem", { name: "在 LifeOS 浏览器中打开" })
    ).toBeVisible();
    await page.getByRole("menuitem", { name: "复制链接地址" }).click();
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toBe("https://github.com/AI-PM-Wiki/AIPM");
    await expect(source).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(1);
    expect(context.pages()).toHaveLength(1);
  });
});

test("public document links use the same desktop browser", async ({ page }) => {
  await page.goto("/?app=Marked&url=%2FCREDITS.md");
  const link = page.getByRole("link", { exact: true, name: "Next.js" });
  await expect(link).toBeVisible();
  await expectBrowserWindow(page, "https://github.com/vercel/next.js", () =>
    link.click()
  );
  await expectBrowserWindow(page, "https://github.com/vercel/next.js", () =>
    link.click({ button: "middle" })
  );
  await expect(link).toBeVisible();
});

test("a web deep link without an explicit app uses Browser", async ({
  page,
}) => {
  const url = "https://www.youtube.com/watch?v=abcd1234xyz";
  const entry = `/?url=${encodeURIComponent(url)}`;
  await expectBrowserWindow(
    page,
    url,
    async () => {
      await page.goto(entry);
    },
    entry
  );
});

test("web app details and card preserve encoded URLs in a LifeOS window", async ({
  page,
}) => {
  const destination = "https://example.com/test%2Fitem?q=a%26b%3D1#section";
  await page.goto("/?app=AppStore");
  await page.getByRole("button", { name: "Add web app" }).click();
  await page.locator('input[name="name"]').fill("Browser test fixture");
  await page.locator('input[name="url"]').fill(destination);
  await page.getByRole("button", { name: "Add to this browser" }).click();
  const detail = page.locator(".hyc-store-detail");
  await expect(detail).toContainText("LifeOS Browser");
  await expectBrowserWindow(page, destination, () =>
    detail
      .getByRole("link", { name: "Open" })
      .click({ modifiers: ["ControlOrMeta"] })
  );
  await page.getByRole("button", { name: "Back to apps" }).click();
  const card = page.locator('.hyc-store-card[data-app^="web-"]');
  await expectBrowserWindow(page, destination, () =>
    card
      .getByRole("link", { name: "Open: Browser test fixture" })
      .click({ button: "middle" })
  );
  await card
    .getByRole("button", { name: "Details: Browser test fixture" })
    .click();
  await detail.getByRole("button", { name: "Disable" }).click();
  await expect(detail.getByRole("link")).toHaveCount(0);
  await page.getByRole("button", { name: "Back to apps" }).click();
  await expect(card.locator(".hyc-store-launch")).toBeDisabled();
});

test("retired profile links open the project list without contact links or identity requests", async ({
  page,
}) => {
  const paths: string[] = [];
  page.on("request", (request) => paths.push(new URL(request.url()).pathname));
  await page.goto("/?app=Portfolio&view=about");
  const app = page.getByRole("dialog", { exact: true, name: "Portfolio" });
  await expect(app.locator(".hyc-project-card")).toHaveCount(16);
  await expect(app.getByRole("button", { name: /about|contact/i })).toHaveCount(
    0
  );
  await expect(
    app.locator('a[href^="mailto:"], .hyc-about-avatar')
  ).toHaveCount(0);
  const video = app.getByRole("link", { name: /VideoNote-MCP/ });
  await video.press("Enter");
  await expect(
    app.getByRole("heading", { name: "VideoNote-MCP" })
  ).toBeVisible();
  await expect(app.getByRole("link")).toHaveCount(0);
  await expect(page).toHaveURL(/project=videonote/);
  await page.goBack();
  await expect(video).toBeVisible();
  await page.goForward();
  await expect(
    app.getByRole("heading", { name: "VideoNote-MCP" })
  ).toBeVisible();
  await page.reload();
  await expect(
    app.getByRole("heading", { name: "VideoNote-MCP" })
  ).toBeVisible();
  expect(paths).not.toContain("/content/profile.json");
  expect(paths).not.toContain("/api/profile");
});

test("a project load failure can be retried and missing projects return to the list", async ({
  page,
}) => {
  await page.route("**/content/projects.json", (route) => route.abort(), {
    times: 1,
  });
  await page.goto("/?app=Portfolio&project=not-published");
  const app = page.getByRole("dialog", { exact: true, name: "Portfolio" });
  await expect(app.getByRole("alert")).toContainText("Could not load projects");
  await app.getByRole("button", { name: "Try again" }).click();
  await expect(
    app.getByRole("heading", { name: "This project is not available" })
  ).toBeVisible();
  await app.getByRole("button", { name: "Back to projects" }).click();
  await expect(app.locator(".hyc-project-card")).toHaveCount(16);
});

test("narrow Chinese gallery fits its window and keeps search and category state across details", async ({
  page,
}) => {
  await page.setViewportSize({ height: 844, width: 390 });
  await page.addInitScript(() =>
    localStorage.setItem(
      "hyc.preferences.v1",
      JSON.stringify({ language: "zh" })
    )
  );
  await page.goto("/?app=Portfolio");
  const app = page.getByRole("dialog", { exact: true, name: "作品集" });
  const main = app.locator(".portfolio-main");
  await expect(main.locator(".hyc-project-card h3")).toHaveText([
    "AIPM",
    "VideoNote-MCP",
    "Agentero",
  ]);
  await expect(main.locator(".portfolio-symbol svg")).toHaveCount(3);
  await expect(main.locator(".portfolio-art")).toHaveCount(0);
  await expect(app.getByRole("button", { name: /关于|联系/ })).toHaveCount(0);
  const fits = async (): Promise<boolean> =>
    main.evaluate((element) => element.scrollWidth <= element.clientWidth + 1);
  expect(await fits()).toBe(true);
  await app.getByRole("button", { name: /^工具/ }).click();
  const search = app.getByRole("textbox", { name: "搜索作品或技术" });
  await search.fill("MCP");
  await expect(app.locator(".hyc-project-card")).toHaveCount(1);
  await app.getByRole("link", { name: /VideoNote-MCP/ }).click();
  await expect(
    app.getByRole("heading", { name: "VideoNote-MCP" })
  ).toBeVisible();
  expect(await fits()).toBe(true);
  await app.getByRole("button", { name: "返回作品" }).click();
  await expect(search).toHaveValue("MCP");
  await expect(app.getByRole("button", { name: "工具" })).toHaveAttribute(
    "aria-pressed",
    "true"
  );
  await search.press("Escape");
  await expect(app.locator(".hyc-project-card")).toHaveCount(5);
  expect(await fits()).toBe(true);
  await app.getByRole("button", { name: "模型实验室" }).click();
  await app.getByRole("button", { name: "试用预览" }).click();
  await expect(app.getByText(/尚未接入模型/)).toBeVisible();
  await expect(app.locator("#portfolio-sample")).toBeVisible();
  expect(await fits()).toBe(true);
});

test("portfolio categories toggle independently of search", async ({
  page,
}) => {
  await page.goto("/?app=Portfolio");
  await expect(page.locator(".hyc-project-card h3")).toHaveText([
    "AIPM",
    "VideoNote-MCP",
    "Agentero",
  ]);
  await expect(
    page.locator('.hyc-project-card[href$="project=multica"]')
  ).toHaveCount(0);
  await expect(page.locator(".hyc-collection h2 .hyc-count")).toHaveText("03");
  await page.getByRole("button", { exact: true, name: "Explore work" }).click();
  const cards = page.locator(".hyc-project-card");
  const categories = page.locator(".hyc-segments button");
  const selected = page.locator('.hyc-segments [aria-pressed="true"]');
  await expect(categories).toHaveText([
    "Products",
    "Tools",
    "Contributions",
    "Other",
  ]);
  await expect(selected).toHaveCount(0);
  await expect(cards).toHaveCount(16);
  /* eslint-disable no-await-in-loop -- 同一页面的筛选与取消操作必须顺序验证。 */
  for (const [index, titles] of [
    [0, ["AIPM", "JobMap"]],
    [
      1,
      [
        "VideoNote-MCP",
        "ocrsnip",
        "BililiveRecorder GUI",
        "EPay Observer Android",
        "Neptune Aircon Client",
      ],
    ],
    [
      2,
      [
        "Agentero",
        "Multica",
        "FanFan",
        "epay-go",
        "ARIS · Geoscience extensions",
      ],
    ],
    [3, ["Vertical HDD Power Mount", "idea", "AGENTS.md", "GitHub Stats"]],
  ] as const) {
    await categories.nth(index).click();
    await expect(selected).toHaveCount(1);
    await expect(cards.locator("h3")).toHaveText([...titles]);
    await categories.nth(index).press("Enter");
    await expect(selected).toHaveCount(0);
    await expect(cards).toHaveCount(16);
  }
  /* eslint-enable no-await-in-loop */
  await categories.nth(0).click();
  await categories.nth(1).click();
  await expect(selected).toHaveCount(1);
  await expect(cards).toHaveCount(5);
  await page
    .getByRole("textbox", { name: "Search projects or technology" })
    .fill("AIPM");
  await expect(cards).toHaveCount(0);
  await categories.nth(1).click();
  await expect(cards.locator("h3")).toHaveText(["AIPM"]);
  await categories.nth(1).click();
  await page.getByRole("button", { exact: true, name: "All work" }).click();
  await expect(selected).toHaveCount(0);
  await expect(cards).toHaveCount(16);
});

test("store defaults to all and toggles its three categories", async ({
  page,
}) => {
  await page.goto("/?app=AppStore");
  const cards = page.locator(".hyc-store-card");
  const categories = page.locator(".hyc-segments button");
  await expect(cards).toHaveCount(34);
  await expect(categories).toHaveText([
    "System software",
    "Application software",
    "Third-party",
  ]);
  await expect(page.locator('.hyc-segments [aria-pressed="true"]')).toHaveCount(
    0
  );
  await categories.nth(0).click();
  await expect(cards).toHaveCount(28);
  await categories.nth(1).click();
  await expect(cards).toHaveCount(6);
  await expect(
    page.locator('.hyc-store-card[data-app="AppStore"]')
  ).toBeVisible();
  await expect(
    page.locator('.hyc-store-card[data-app="Dashboard"]')
  ).toBeVisible();
  await categories.nth(1).click();
  await expect(cards).toHaveCount(34);
  await page.getByRole("textbox", { name: "Search apps" }).fill("Paint");
  await expect(cards).toHaveCount(1);
  await categories.nth(1).click();
  await expect(cards).toHaveCount(0);
  await categories.nth(1).click();
  await expect(cards).toHaveCount(1);
});

for (const [appId, appTitle] of [
  ["Emulator", "Emulator"],
  ["JSDOS", "js-dos v7"],
  ["Marked", "Marked"],
  ["OpenType", "OpenType"],
  ["PDF", "PDF"],
  ["Photos", "Photos"],
  ["Ruffle", "Ruffle"],
  ["V86", "Virtual x86"],
  ["VideoPlayer", "Video Player"],
]) {
  test(`store opens file app ${appId} from its card and details`, async ({
    page,
  }) => {
    await page.goto("/?app=AppStore");
    const card = page.locator(`.hyc-store-card[data-app="${appId}"]`);
    await card.locator(".hyc-store-launch").click();
    const app = page.getByRole("dialog", { exact: true, name: appTitle });
    await expect(app).toBeVisible();
    await expect(
      page.getByRole("dialog", { exact: true, name: "My PC" })
    ).toHaveCount(0);
    // V86 首次输出文字时按屏幕大小调整窗口，关闭按钮会随之移动。
    if (appId === "V86") {
      await app
        .getByRole("group", { name: "Text screen" })
        .filter({ hasText: /\S/ })
        .waitFor();
    }
    await app.getByRole("button", { exact: true, name: "Close" }).click();
    await expect(app).toHaveCount(0);
    await card.getByRole("button", { name: `Details: ${appTitle}` }).click();
    await page.locator(".hyc-store-detail .hyc-primary").click();
    await expect(app).toBeVisible();
    await expect(app).toHaveCSS("opacity", "1");
    await expect(
      page.getByRole("dialog", { exact: true, name: "My PC" })
    ).toHaveCount(0);
  });
}

test("Start keeps settings and Power without folder shortcuts", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator('button[aria-label="Start"]').click();
  const sidebar = page.locator('nav[aria-label="Start"]');
  await expect(sidebar.getByRole("button")).toHaveCount(4);
  await expect(
    sidebar.getByRole("button", { name: "System settings" })
  ).toBeVisible();
  await expect(sidebar.getByRole("button", { name: "Power" })).toBeVisible();
  await expect(
    sidebar.getByRole("button", { name: /Documents|Pictures|Videos/ })
  ).toHaveCount(0);
  await sidebar.getByRole("button", { name: "System settings" }).click();
  await expect(page.locator('select[name="os-language"]')).toBeVisible();
  await page.locator('select[name="os-language"]').selectOption("zh");
  await expect(page).toHaveTitle("系统设置 - LifeOS");
});

test("native Paint and file browser still load", async ({ page }) => {
  await page.goto("/?app=Paint");
  await expect(
    page.getByRole("dialog", { name: "Untitled - Paint" })
  ).toBeVisible();
  await expect(page.frameLocator("iframe").getByRole("menubar")).toBeVisible();
  await page.goto("/?app=FileExplorer");
  await expect(page.getByRole("dialog", { name: "My PC" })).toBeVisible();
});

test("site metadata uses the LifeOS identity and old assets stay absent", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute(
    "href",
    "/System/LifeOS/favicon-48.png"
  );
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
    "content",
    "https://hyc.ac"
  );
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    "https://hyc.ac/System/LifeOS/lifeos.png"
  );
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    "content",
    "LifeOS"
  );
  expect((await request.get("/System/LifeOS/avatar.png")).status()).toBe(404);
  expect((await request.get("/favicon.ico")).status()).toBe(404);
  expect((await request.get("/screenshot.png")).status()).toBe(404);
  expect((await request.get("/rss.xml")).status()).toBe(404);
  expect((await request.get("/api/admin/projects")).status()).toBe(404);
});

test("retired browser identity keeps the same portfolio and cannot reveal management", async ({
  context,
  page,
}) => {
  const reads: Request[] = [];
  page.on("request", (request) => {
    if (["fetch", "xhr"].includes(request.resourceType())) reads.push(request);
  });
  await page.goto("/?app=Portfolio&view=projects");
  const portfolio = page.locator(".hyc-portfolio");
  const cards = portfolio.locator(".hyc-project-card h3");
  await expect(cards).toHaveCount(16);
  const titles = await cards.allTextContents();
  await expectNoManagement(portfolio);
  await context.addCookies([
    {
      name: "hyc_concept_session",
      url: new URL(page.url()).origin,
      value: "synthetic-retired-session",
    },
    { name: "role", url: new URL(page.url()).origin, value: "admin" },
  ]);
  await page.reload();
  await expect(cards).toHaveText(titles);
  await expectNoManagement(portfolio);
  await portfolio.locator('a[href="/?app=Portfolio&project=aipm"]').click();
  await expect(portfolio.getByRole("heading", { name: "AIPM" })).toBeVisible();
  await expectNoManagement(portfolio);
  await page.goto("/?app=SystemSettings");
  const settings = page.locator(".hyc-settings");
  await expect(settings.locator('select[name="os-language"]')).toBeVisible();
  await expectNoManagement(settings);
  await settings.locator('select[name="os-language"]').selectOption("zh");
  await expect(
    settings.getByRole("heading", { name: "系统设置" })
  ).toBeVisible();
  await expectNoManagement(settings);
  expect(
    (await context.cookies()).find(({ name }) => name === "hyc_concept_session")
      ?.value
  ).toBe("synthetic-retired-session");
  expect(
    reads.filter((request) =>
      /\/api\/(?:session|admin)(?:\/|$)/.test(new URL(request.url()).pathname)
    )
  ).toHaveLength(0);
  const contentReads = reads.filter((request) =>
    /\/(?:api|content)\/(?:projects|profile)(?:\.json)?$/.test(
      new URL(request.url()).pathname
    )
  );
  expect(contentReads).toHaveLength(2);
  expect(
    [
      ...new Set(
        contentReads.map((request) => new URL(request.url()).pathname)
      ),
    ].sort()
  ).toEqual(["/content/projects.json"]);
  const headers = await Promise.all(
    contentReads.map((request) => request.allHeaders())
  );
  expect(contentReads.every((request) => request.method() === "GET")).toBe(
    true
  );
  expect(
    headers.every((value) => !value.cookie && !value["x-csrf-token"])
  ).toBe(true);
});

test("retired endpoints reject old credentials and never change public content", async ({
  request,
}) => {
  const paths = ["/content/projects.json"];
  const readSnapshot = async (
    path: string,
    headers: Record<string, string> = {}
  ): Promise<unknown> => {
    const response = await request.get(path, { headers });
    expect(response.status()).toBe(200);
    return (await response.json()) as unknown;
  };
  const before = await Promise.all(paths.map((path) => readSnapshot(path)));
  const oldIdentity = {
    Authorization: "Bearer synthetic-retired-credential",
    Cookie: "hyc_concept_session=synthetic-retired-session; role=admin",
    "X-CSRF-Token": "synthetic-retired-csrf",
    "X-Role": "admin",
  };
  const claimed = await Promise.all(
    paths.map((path) => readSnapshot(path, oldIdentity))
  );
  expect(claimed).toEqual(before);
  expect(JSON.stringify(claimed)).not.toMatch(
    /privateNote|updatedAt|"draft"|"version"|"published"|"profile"|"email"|"education"|"bio"|mailto:/i
  );
  const attempts = await Promise.all(
    ["GET", "HEAD", "POST", "PATCH", "DELETE"].flatMap((method) =>
      [
        "/api/session",
        "/api/profile",
        "/content/profile.json",
        "/api/admin",
        "/api/admin/projects",
        "/api/admin/projects/aipm",
        "/api/admin/projects/aipm/publish",
        "/api/admin/projects/aipm/unpublish",
        "/api/admin/projects/aipm/image",
      ].map(async (path) => ({
        method,
        response: await request.fetch(path, {
          headers: oldIdentity,
          method,
          ...(["GET", "HEAD"].includes(method)
            ? {}
            : {
                data: {
                  key: "synthetic-retired-credential",
                  role: "admin",
                  version: 1,
                },
              }),
        }),
      }))
    )
  );
  for (const { method, response } of attempts) {
    expect(response.status()).toBe(
      ["GET", "HEAD"].includes(method) ? 404 : 501
    );
    expect(response.headers()["set-cookie"]).toBeUndefined();
  }
  const after = await Promise.all(paths.map((path) => readSnapshot(path)));
  expect(after).toEqual(before);
});
