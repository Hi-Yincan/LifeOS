import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const site = JSON.parse(readFileSync(resolve(root, "lifeos.json"), "utf8"));
// 只发布界面需要的尺寸。头像源图不进入公开文件系统，分享图单独保留。
const source = readFileSync(new URL("./assets/site-icon.png", import.meta.url));
const iconDirectory = resolve(root, "public", `.${dirname(site.appIcon)}`);
const iconName = basename(site.appIcon, extname(site.appIcon));
const sizes = [16, 32, 48, 96, 144];
const assets = [];

for (const size of sizes) {
  const directory = resolve(iconDirectory, `${size}x${size}`);
  const webp = resolve(directory, `${iconName}.webp`);
  const png = resolve(directory, `${iconName}.png`);
  mkdirSync(directory, { recursive: true });
  const icon = sharp(source).resize(size, size);
  await icon.clone().webp({ effort: 6, quality: 90 }).toFile(webp);
  await icon.clone().png({ compressionLevel: 9 }).toFile(png);
  assets.push({
    size,
    webpBytes: readFileSync(webp).length,
    pngBytes: readFileSync(png).length,
  });
}

copyFileSync(
  resolve(iconDirectory, "48x48", `${iconName}.png`),
  resolve(root, "public", `.${site.favicon}`)
);

// 已保存的旧快捷方式仍使用独立的 SVG，内嵌同一份三倍图标。
const legacyImage = readFileSync(
  resolve(iconDirectory, "144x144", `${iconName}.png`),
  "base64"
);
writeFileSync(
  resolve(root, "public/System/LifeOS/portfolio.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 144 144"><image width="144" height="144" href="data:image/png;base64,${legacyImage}"/></svg>\r\n`
);

console.log(
  JSON.stringify(
    {
      sourceSha256: createHash("sha256").update(source).digest("hex"),
      assets,
    },
    null,
    2
  )
);
