import { expect, type Locator, type Page, test } from "@playwright/test";

const surface = (page: Page, name: string): Locator =>
  page.locator(`[role="dialog"] section[aria-label="${name}"]`);

const assertContained = async (
  cards: Locator,
  selector: string
): Promise<void> => {
  await expect(cards.first()).toBeVisible();
  const results = await cards.evaluateAll(
    (items, target) =>
      items.map((card) => {
        const bounds = card.getBoundingClientRect();
        const children = [...card.querySelectorAll(target)];

        return {
          children: children.length,
          contained: children.every((child) => {
            const rect = child.getBoundingClientRect();

            return (
              rect.height > 0 &&
              rect.top >= bounds.top - 0.5 &&
              rect.bottom <= bounds.bottom + 0.5 &&
              rect.left >= bounds.left - 0.5 &&
              rect.right <= bounds.right + 0.5
            );
          }),
          overflowX: card.scrollWidth - card.clientWidth,
          overflowY: card.scrollHeight - card.clientHeight,
        };
      }),
    selector
  );

  expect(results.length).toBeGreaterThan(0);
  for (const item of results) {
    expect(item.children).toBeGreaterThan(0);
    expect(item.contained).toBe(true);
    expect(item.overflowY).toBeLessThanOrEqual(1);
    expect(item.overflowX).toBeLessThanOrEqual(1);
  }
};

const checkSystemSurface = async (panel: Locator): Promise<void> => {
  await expect(panel).toBeVisible();
  await expect(panel).not.toHaveClass(/\bhyc-app\b/);
  await expect(panel).toHaveCSS("font-size", "13px");
  await expect(panel).toHaveCSS("background-color", "rgb(17, 24, 32)");
};

test("custom app styles leave Messenger editors and system settings unchanged", async ({
  page,
}) => {
  await page.routeWebSocket(/wss?:\/\//, (socket) => socket.close());
  const openEditor = async (name: string): Promise<void> => {
    await page.getByRole("button", { exact: true, name: "Profile" }).click();
    await page.getByRole("menuitem", { name }).click();
    const editor = page.getByRole("region", { name });
    await checkSystemSurface(editor);
    await page.keyboard.press("Escape");
    await expect(editor).toHaveCount(0);
  };
  await page.goto("/?app=Messenger");
  await openEditor("Edit Picture");
  await openEditor("Edit Banner");
  await page.goto("/?app=SystemSettings");
  await checkSystemSurface(page.locator(".hyc-settings"));
});

test("model lab keeps its tags and primary action legible", async ({
  page,
}) => {
  await page.goto("/?app=Portfolio");
  const portfolio = surface(page, "Portfolio");
  await expect(portfolio).toHaveClass(/hyc-surface/);
  await expect(portfolio).toHaveClass(/\bhyc-app\b/);
  await expect(portfolio).toHaveCSS("background-color", "rgb(32, 32, 32)");
  await portfolio.getByRole("button", { name: "Model lab" }).click();
  await expect(
    portfolio.getByRole("heading", { name: "Model lab" })
  ).toBeVisible();
  await assertContained(
    portfolio.locator(".portfolio-card"),
    ".portfolio-tags"
  );
  const preview = portfolio.getByRole("button", { name: "Try preview" });
  await expect(preview).toHaveCSS("background-color", "rgb(51, 51, 51)");
  await expect(preview).toHaveCSS("color", "rgba(255, 255, 255, 0.9)");
  await preview.click();
  await expect(portfolio.locator("#portfolio-sample")).toBeVisible();
  await portfolio.getByRole("button", { name: "Close preview" }).click();
  await expect(portfolio.locator("#portfolio-sample")).toBeHidden();
});

test("journal list and article fit side by side and support keyboard reading", async ({
  page,
}) => {
  await page.goto("/?app=Journal");
  const journal = surface(page, "Journal");
  await expect(journal).toHaveClass(/hyc-surface/);
  const cards = journal.locator(".journal-entry");
  await expect(cards).toHaveCount(4);
  await assertContained(cards, ".journal-meta");
  await assertContained(cards, ".journal-summary");

  const article = journal.getByRole("article");
  await expect(article.getByRole("heading", { name: /WebGPU/ })).toBeVisible();
  const layout = await journal.evaluate((app) => {
    const list = app.querySelector(".journal-library")?.getBoundingClientRect();
    const reader = app
      .querySelector(".journal-detail")
      ?.getBoundingClientRect();
    const status = app.querySelector(".hyc-statusbar")?.getBoundingClientRect();
    if (!list || !reader || !status) {
      throw new Error("Incomplete journal layout");
    }

    return {
      gap: reader.left - list.right,
      space: status.top - Math.max(reader.bottom, list.bottom),
    };
  });
  expect(layout.gap).toBeGreaterThanOrEqual(-0.5);
  expect(layout.space).toBeGreaterThanOrEqual(-0.5);

  const entry = journal.getByRole("button", { name: /systemd/ });
  await entry.press("Enter");
  await expect(article).toBeFocused();
  await expect(article.getByRole("heading", { name: /systemd/ })).toBeVisible();
  await expect(article).toContainText("WorkingDirectory");
  await expect(entry).toHaveAttribute("aria-current", "true");
  await page.keyboard.press("Escape");
  await expect(article).toBeHidden();
  await expect(entry).toBeFocused();
});

test("journal filters can be cleared even when no note matches", async ({
  page,
}) => {
  await page.goto("/?app=Journal");
  const journal = surface(page, "Journal");
  const topics = journal.getByRole("combobox", { name: "Topics" });
  const search = journal.getByRole("searchbox", { name: "Search notes" });
  const entries = journal.locator(".journal-entry");

  await topics.selectOption("CSS");
  await expect(entries).toHaveCount(1);
  await expect(entries).toContainText("CSS");
  await search.fill("WebGPU");
  await expect(entries).toHaveCount(0);
  await expect(
    journal.getByRole("heading", { name: "No notes found" })
  ).toBeVisible();
  await expect(search).toBeEditable();
  await journal.getByRole("button", { name: "Clear filters" }).click();
  await expect(search).toBeFocused();
  await expect(search).toHaveValue("");
  await expect(topics).toHaveValue("");
  await expect(entries).toHaveCount(4);
  await search.fill("  workingdirectory  ");
  await expect(entries).toHaveCount(1);
  await expect(entries).toContainText("systemd");
});

test.describe("compact Chinese journal", () => {
  test.use({ locale: "zh-CN", viewport: { height: 844, width: 390 } });

  test("moves between the list and the selected note without losing the filter", async ({
    page,
  }) => {
    await page.goto("/?app=Journal");
    const journal = surface(page, "技术随手记");
    await expect(journal).toBeVisible();
    const article = journal.getByRole("article");
    await expect(article).toBeHidden();
    await assertContained(journal.locator(".journal-entry"), ".journal-meta");
    const topics = journal.getByRole("combobox", { name: "主题" });
    await topics.selectOption("CSS");
    const entry = journal.getByRole("button", {
      name: "用 CSS 适配可缩放窗口",
    });

    await entry.press("Space");
    await expect(article).toBeFocused();
    await expect(article).toContainText("可用空间");
    await expect(topics).toBeHidden();
    expect(
      await article.evaluate((el) => el.scrollWidth - el.clientWidth)
    ).toBeLessThanOrEqual(1);
    await journal.getByRole("button", { name: "返回笔记列表" }).click();
    await expect(entry).toBeFocused();
    await expect(topics).toHaveValue("CSS");
    await expect(article).toBeHidden();
  });
});

test("wallet summary and filtered entries reflect the selected period", async ({
  page,
}) => {
  await page.goto("/?app=Wallet");
  const wallet = surface(page, "Wallet");
  await expect(wallet).toHaveClass(/hyc-surface/);
  const cards = wallet.locator(".wallet-card");
  await expect(cards).toHaveCount(4);
  await assertContained(cards, "p");
  await expect(wallet.locator(".wallet-ring")).toBeVisible();
  const total = wallet.locator(".wallet-total");
  await expect(total).toContainText("$139.00");
  const servers = wallet.getByRole("button", { name: /Servers/ });
  await servers.click();
  await expect(servers).toHaveAttribute("aria-pressed", "true");
  const rows = wallet.locator(".wallet-table tbody tr");
  await expect(rows).toHaveCount(2);
  const quarter = wallet.getByRole("button", { name: "Quarter" });
  await quarter.click();
  await expect(quarter).toHaveAttribute("aria-pressed", "true");
  await expect(total).toContainText("$396.00");
  await expect(rows).toHaveCount(4);
});

test("status identifies sample data and shows a dated activity list", async ({
  page,
}) => {
  await page.goto("/?app=Status");
  const status = surface(page, "Status");
  await expect(status).toHaveClass(/hyc-surface/);
  await expect(status.getByText(/Sample data/)).toBeVisible();
  await expect(status.getByText("Location hidden")).toBeVisible();
  const dial = status.getByRole("meter", { name: "Focus session" });
  await expect(dial).toHaveAttribute("aria-valuenow", "38");
  await expect(dial).toHaveAttribute("aria-valuemax", "50");
  const timeline = status.getByRole("list", { name: "Activity timeline" });
  await expect(timeline).toBeVisible();
  const events = timeline.locator(".status-event");
  await expect(events).toHaveCount(3);
  await expect(events.locator("time")).toHaveText(["14:20", "11:15", "09:40"]);
});

test("settings exposes automatic and explicit language choices", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator('button[aria-label="Start"]').click();
  await page.getByRole("button", { name: "System settings" }).click();
  const language = page.locator('select[name="os-language"]');
  await expect(language).toBeVisible();
  await expect(language.locator("option")).toHaveText([
    "Follow browser",
    "简体中文",
    "English",
  ]);
});
