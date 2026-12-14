import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { type Page } from "@playwright/test";
import { parse } from "parse5";

type PauseAt =
  "_buildManifest" | "_ssgManifest" | "entry" | "resources" | "start";

const boundary = (source: string, point: PauseAt): number => {
  const doc = parse(source, { sourceCodeLocationInfo: true });
  const root = doc.childNodes.find((node) => node.nodeName === "html");
  const body =
    root &&
    "childNodes" in root &&
    root.childNodes.find((node) => node.nodeName === "body");
  if (!body || !("childNodes" in body)) {
    throw new Error("Missing document body");
  }
  const script = body.childNodes.find((node) => {
    if (!("tagName" in node) || node.tagName !== "script") return false;
    return node.attrs.some(({ name, value }) => {
      if (point === "start") return name === "id" && value === "__NEXT_DATA__";
      if (point === "resources") {
        return name === "data-boot-part" && value === "0";
      }
      if (name !== "data-boot-src") return false;
      return point === "entry"
        ? value.includes("/pages/index-")
        : value.endsWith(`/${point}.js`);
    });
  });
  const location = script?.sourceCodeLocation;
  if (
    !location ||
    !("startTag" in location) ||
    !location.startTag ||
    !location.endTag
  ) {
    throw new Error(`Missing boot delivery boundary: ${point}`);
  }
  if (point === "start") return location.endOffset;
  if (point === "entry") {
    return Math.floor(
      (location.startTag.endOffset + location.endTag.startOffset) / 2
    );
  }
  return location.startOffset;
};

// 本地构建延迟真实资源。Pages 构建按脚本边界暂停同一份 HTML，只拦截首次导航。
export const pauseBoot = async (
  page: Page,
  point: PauseAt = "start",
  interrupt?: "disconnect" | "truncate"
): Promise<{ pending: () => boolean; release: () => void }> => {
  const { promise, resolve: release } = Promise.withResolvers<void>();
  let pending = false;
  if (process.env.PUBLIC_DEPLOYMENT) {
    const source = await readFile("out/index.html", "utf8");
    const offset = boundary(source, point);
    const server = createServer((_req, response) => {
      response.writeHead(200, {
        Connection: "close",
        ...(interrupt === "disconnect" && {
          "Content-Length": Buffer.byteLength(source),
        }),
        "Content-Type": "text/html; charset=utf-8",
      });
      response.write(source.slice(0, offset));
      pending = true;
      promise.then(() => {
        pending = false;
        response.end(interrupt ? "" : source.slice(offset));
      });
    });
    page.once("close", () => {
      release();
      server.close();
    });
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("Missing test port");
    }
    await page.route(
      (url) => url.pathname === "/",
      (route) => route.continue({ url: `http://127.0.0.1:${address.port}/` }),
      { times: 1 }
    );
  } else {
    const asset =
      point === "start"
        ? "**"
        : point === "entry"
          ? "chunks/pages/index-*.js"
          : `*/${point}.js`;
    await page.route(`**/_next/static/${asset}`, async (route) => {
      pending = true;
      await promise;
      pending = false;
      await (interrupt ? route.abort() : route.continue());
    });
  }
  return { pending: () => pending, release };
};

// 为内嵌样式的页面另加真实的延迟样式，复用启动脚本对必需样式的检查。
export const addLateStyles = async (page: Page): Promise<void> => {
  if (!process.env.PUBLIC_DEPLOYMENT) return;
  await page.addInitScript(() => {
    const observer = new MutationObserver(() => {
      const style = document.querySelector<HTMLStyleElement>(
        "style[data-boot-href]"
      );
      if (!style?.dataset.bootHref) return;
      observer.disconnect();
      const link = document.createElement("link");
      link.href = style.dataset.bootHref;
      link.rel = "stylesheet";
      link.media = "print";
      link.dataset.bootStyles = "true";
      style.replaceWith(link);
    });
    observer.observe(document, { childList: true, subtree: true });
  });
};
