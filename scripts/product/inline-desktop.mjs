import assert from "node:assert/strict";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, dirname, join } from "node:path";
import { gzipSync } from "node:zlib";
import { defaultTreeAdapter as tree, html, parse, serialize } from "parse5";
import { desktopRecovery } from "./desktop-recovery.mjs";

const { getSupportedPixelRatios } = createRequire(import.meta.url)(
  "../../utils/iconSizes.ts"
);

// 只处理访客版首页。先保留原有启动界面和控制脚本，再按 Next 的顺序执行桌面代码。
const read = (path) => readFileSync(path, "utf8");
const readJSON = (path) => JSON.parse(read(path));
const file = "out/index.html";
const doc = parse(read(file));
const child = (parent, tag) =>
  parent.childNodes.find((node) => node.tagName === tag);
const root = child(doc, "html");
const head = child(root, "head");
const body = child(root, "body");
const attr = (node, name) => node.attrs?.find((a) => a.name === name)?.value;
const element = (tag, code, attrs = []) => {
  // 拒绝可提前结束原始文本或改变 HTML 解析状态的内容。
  assert.doesNotMatch(code, /<\/(?:style|script)|<!--/i);
  const node = tree.createElement(tag, html.NS.HTML, attrs);
  tree.insertText(node, code);
  return node;
};

const desktopIcons = readJSON("out/.index/desktopIcons.json");
const image = (path, type) =>
  "data:image/" +
  type +
  ";base64," +
  readFileSync(join("out", path)).toString("base64");
const icons = Object.fromEntries(
  desktopIcons.map((path) => {
    assert.match(path, /^\/System\/(?:LifeOS|Icons)\/[\w-]+\.(?:svg|webp)$/);
    if (path.endsWith(".svg")) return [path, { 1: image(path, "svg+xml") }];
    const ratios = getSupportedPixelRatios(basename(path, ".webp"));
    const sizes = ratios.map((ratio) => {
      const size = 48 * ratio;
      return [
        ratio,
        image(join(dirname(path), `${size}x${size}`, basename(path)), "webp"),
      ];
    });
    return [path, Object.fromEntries(sizes)];
  })
);

const chunks = "out/_next/static/chunks";
const workers = readdirSync(chunks).filter((name) =>
  /^Wallpaper \(Galaxy\)\.[\da-f]+\.js$/.test(name)
);
assert.equal(workers.length, 1);
const galaxyWorker = read(join(chunks, workers[0]));
assert.doesNotMatch(galaxyWorker, /\bimportScripts\b/);
const resources = JSON.stringify({ icons, galaxyWorker }).replaceAll(
  "<",
  "\\u003c"
);
assert.ok(body.childNodes.some((node) => attr(node, "id") === "__NEXT_DATA__"));
const payload = [
  { code: "Object.assign(window.LifeOSBoot," + resources + ")" },
];

const { pages, lowPriorityFiles } = readJSON(".next/build-manifest.json");
const expected = new Set([
  ...pages["/_app"],
  ...pages["/"],
  ...lowPriorityFiles,
]);
const scripts = [];
const appendScript = (path) => {
  assert.match(path, /^static\/[\w./-]+\.js$/);
  const src = "/_next/" + path;
  payload.push({ code: read(join("out", src)), src });
};
for (const node of [...head.childNodes]) {
  const src = attr(node, "src");
  const href = attr(node, "href");
  if (node.tagName === "script" && src?.startsWith("/_next/")) {
    const path = src.slice("/_next/".length);
    assert.ok(expected.delete(path) && attr(node, "defer") !== undefined, src);
    tree.detachNode(node);
    scripts.push(path);
  } else if (
    node.tagName === "link" &&
    href?.startsWith("/_next/static/css/")
  ) {
    if (attr(node, "rel") === "stylesheet") {
      assert.ok(expected.delete(href.slice("/_next/".length)), href);
      const css = read(join("out", href));
      assert.doesNotMatch(
        css,
        /@import|url\(/i,
        "Check relative URLs before embedding styles"
      );
      tree.insertBefore(
        head,
        element("style", css, [{ name: "data-boot-href", value: href }]),
        node
      );
    } else {
      assert.equal(attr(node, "rel"), "preload");
    }
    tree.detachNode(node);
  }
}
assert.deepEqual([...expected], [], "Missing Next startup resources");

// 在入口运行前注册主线程版银河，避免没有 OffscreenCanvas 时抢先发起下载。
const loadable = readJSON(".next/react-loadable-manifest.json");
const galaxy = "components/system/Desktop/Wallpapers/Galaxy";
const fallback = Object.entries(loadable).filter(
  ([key]) =>
    key.endsWith(" -> " + galaxy) || key.endsWith(" -> " + galaxy + "/renderer")
);
assert.equal(fallback.length, 2);
for (const path of new Set(fallback.flatMap(([, entry]) => entry.files)))
  appendScript(path);

// 只有必需代码被截断时才报告失败。末尾的 Next 清单无需阻塞桌面交互。
assert.deepEqual(scripts.slice(-lowPriorityFiles.length), lowPriorityFiles);
for (const path of scripts.slice(0, -lowPriorityFiles.length))
  appendScript(path);
payload.push({ code: "window.LifeOSBoot.entryLoaded=true" });
for (const path of lowPriorityFiles) appendScript(path);

const parts = payload.map(
  ({ code }, index) => `window.LifeOSBoot.run(${index},function(){${code}\n});`
);
tree.appendChild(body, element("script", await desktopRecovery(parts)));
parts.forEach((code, index) => {
  const attrs = [{ name: "data-boot-part", value: String(index) }];
  const { src } = payload[index];
  if (src) attrs.push({ name: "data-boot-src", value: src });
  tree.appendChild(body, element("script", code, attrs));
});

const output = serialize(doc);
const compressed = gzipSync(output).length;
// 每秒 200,000 字节的受控慢网中，压缩正文的传输预算约为两秒。
assert.ok(compressed <= 384 * 1024, "Desktop HTML exceeds 384 KiB gzip");
writeFileSync(file, output);
console.log("Desktop HTML (gzip):", compressed, "bytes");
