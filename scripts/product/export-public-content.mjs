import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { publicSnapshot } from "./public-content.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
// 只从已提交的种子内容生成展示快照。
const source = JSON.parse(
  readFileSync(resolve(root, "server/content/seed.json"), "utf8")
);
const { projects } = publicSnapshot(source);
const target = resolve(root, "public/content");
mkdirSync(target, { recursive: true });
// 单独运行导出命令也要清理旧版本生成的资料文件。
rmSync(resolve(target, "profile.json"), { force: true });
writeFileSync(
  resolve(target, "projects.json"),
  JSON.stringify(projects, null, 2) + "\n"
);
console.log(
  `Exported ${projects.length} published projects; no runtime data or credentials included`
);
