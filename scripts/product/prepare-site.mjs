import { execFileSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
if (existsSync(resolve(root, "public/private")))
  throw new Error("Keep private files outside public/ before starting LifeOS");

// 开发服务器和站点构建都从相同的公开快照生成索引。
for (const file of [".index", "robots.txt", "sitemap.xml", "content"]) {
  rmSync(resolve(root, "public", file), { recursive: true, force: true });
}
const run = (script, ...args) =>
  execFileSync(process.execPath, [resolve(root, "scripts", script), ...args], {
    cwd: root,
    stdio: "inherit",
  });

run("product/export-public-content.mjs");
run("lifeos.cjs");
run("searchIndex.js");
run("preloadIcons.js");
run("cacheShortcuts.js");
run(
  "fs2json.js",
  "--exclude",
  ".index,private",
  "--out",
  "public/.index/fs.9p.json",
  "./public"
);
