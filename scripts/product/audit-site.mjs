import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, extname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "ini";

const checkout = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const site = JSON.parse(readFileSync(resolve(checkout, "lifeos.json"), "utf8"));
const textExtensions = new Set([
  ".txt",
  ".json",
  ".xml",
  ".html",
  ".js",
  ".cjs",
  ".mjs",
  ".ts",
  ".tsx",
  ".css",
  ".svg",
  ".md",
  ".url",
  ".ini",
  ".map",
  ".webmanifest",
]);
// 仅报告相对文件名。站点的虚拟文件系统保留 /Users/Public/。
const identity =
  /yin[ ._-]?can|lifeos-avatar|System\/LifeOS\/avatar\.png|content\/profile\.json/i;
const localPath =
  /\/Users\/(?!Public\/)[\w.-]+\/|\/home\/runner\/work\/|\/private\/var\/folders\/|[a-z]:\\+Users\\+[^\\]+\\+/i;
const leftovers = [];
const baseline = JSON.parse(
  readFileSync(resolve(checkout, "maintenance/upstream/baseline.json"), "utf8")
);
const directory = readFileSync(
  resolve(checkout, "contexts/process/directory.ts"),
  "utf8"
);
const processIds = [...directory.matchAll(/^  (\w+): \{/gm)].map(
  (match) => match[1]
);
assert.deepEqual(
  processIds.toSorted(),
  [...baseline.nativeProcesses, ...baseline.productProcesses].toSorted(),
  "Native and product process registry must stay complete"
);
let scanned = 0;
function scan(path, client) {
  for (const entry of readdirSync(path, { withFileTypes: true })) {
    const file = resolve(path, entry.name);
    // 检查器本身包含被禁止的模式，不属于站点资源。
    if (file === fileURLToPath(import.meta.url)) continue;
    if (client && identity.test(entry.name))
      leftovers.push(relative(checkout, file));
    if (entry.isDirectory()) scan(file, client);
    else if (
      entry.isFile() &&
      textExtensions.has(extname(file).toLowerCase())
    ) {
      scanned++;
      const content = readFileSync(file, "utf8");
      if (
        /dustinbrett\.com|dustinbrett@gmail\.com|npub1[a-z0-9]{58}/i.test(
          content
        ) ||
        (client && (identity.test(content) || localPath.test(content)))
      ) {
        leftovers.push(relative(checkout, file));
      }
    }
  }
}
for (const name of [
  "public",
  "out",
  "components",
  "contexts",
  "utils",
  "hooks",
  "pages",
  "scripts",
])
  scan(resolve(checkout, name), name !== "scripts");
assert.deepEqual(
  leftovers,
  [],
  "Personal identifiers or build paths found in site files"
);
const manifest = JSON.parse(
  readFileSync(resolve(checkout, "package.json"), "utf8")
);
assert.equal(site.name, "LifeOS");
assert.equal(
  "messenger" in site,
  false,
  "Site must not configure a default contact"
);
assert.ok(
  !identity.test(JSON.stringify(site)) && !localPath.test(JSON.stringify(site)),
  "Site configuration contains identifying metadata"
);
assert.equal(manifest.author.name, site.name);
assert.equal(manifest.author.url, site.url);
assert.equal(manifest.description, site.description);
for (const tree of ["public", "out"]) {
  for (const name of [
    "favicon.ico",
    "screenshot.png",
    "rss.xml",
    "System/LifeOS/settings.svg",
    "System/LifeOS/capture.js",
    "System/LifeOS/avatar.png",
    "content/profile.json",
  ]) {
    assert.equal(
      existsSync(resolve(checkout, tree, name)),
      false,
      `Retired artifact: ${tree}/${name}`
    );
  }
  const robots = readFileSync(resolve(checkout, tree, "robots.txt"), "utf8");
  assert.ok(robots.includes(`Sitemap: ${site.url}/sitemap.xml`));
  const sitemap = readFileSync(resolve(checkout, tree, "sitemap.xml"), "utf8");
  const links = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(
    (match) => match[1]
  );
  assert.deepEqual(
    links,
    site.entryPoints.map((path) => new URL(path, site.url).href)
  );
  assert.ok(existsSync(resolve(checkout, tree, `.${site.shareImage}`)));
  assert.ok(
    readFileSync(resolve(checkout, tree, `.${site.favicon}`)).length < 4096,
    "Favicon must stay below 4 KiB"
  );
  const emblem = readFileSync(
    resolve(checkout, tree, "System/LifeOS/portfolio.svg"),
    "utf8"
  );
  assert.ok(
    Buffer.byteLength(emblem) < 32768,
    "Portfolio icon must stay below 32 KiB"
  );
  const iconDirectory = site.appIcon.slice(0, site.appIcon.lastIndexOf("/"));
  const iconName = site.appIcon
    .split("/")
    .pop()
    .replace(/\.webp$/, "");
  for (const size of [16, 32, 48, 96, 144]) {
    for (const [extension, limit] of [
      ["webp", 8192],
      ["png", 32768],
    ]) {
      const icon = readFileSync(
        resolve(
          checkout,
          tree,
          `.${iconDirectory}/${size}x${size}/${iconName}.${extension}`
        )
      );
      assert.ok(
        icon.length < limit,
        `LifeOS icon exceeds its budget: ${size} ${extension}`
      );
      if (extension === "png" && size === 48) {
        assert.ok(
          readFileSync(resolve(checkout, tree, `.${site.favicon}`)).equals(
            icon
          ),
          "Favicon and Portfolio must use the same 48px icon"
        );
      }
      if (extension === "png" && size === 144) {
        assert.equal(
          emblem.trim(),
          `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 144 144"><image width="144" height="144" href="data:image/png;base64,${icon.toString("base64")}"/></svg>`,
          "The legacy shortcut must contain only the local Portfolio icon"
        );
      }
    }
  }
  for (const folder of ["Desktop", "Start Menu"]) {
    const shortcut = parse(
      readFileSync(
        resolve(checkout, tree, `Users/Public/${folder}/Portfolio.url`),
        "utf8"
      )
    );
    assert.equal(
      shortcut.InternetShortcut.IconFile,
      site.appIcon,
      "Portfolio shortcut must use the configured compact icon"
    );
  }
  for (const index of [
    "fs.9p",
    "search.lunr",
    "shortcutCache",
    "desktopIcons",
    "startMenuIcons",
    "iniIcons",
  ]) {
    JSON.parse(
      readFileSync(resolve(checkout, tree, `.index/${index}.json`), "utf8")
    );
  }
}
const html = readFileSync(resolve(checkout, "out/index.html"), "utf8");
assert.ok(
  html.includes(site.name) && html.includes(`${site.url}${site.shareImage}`)
);
assert.ok(!html.includes("rss.xml") && !html.includes("screenshot.png"));
console.log(
  JSON.stringify(
    {
      status: "passed",
      scannedTextFiles: scanned,
      site: site.url,
      retiredArtifactsAbsent: true,
      requiredIndexesPresent: true,
    },
    null,
    2
  )
);
