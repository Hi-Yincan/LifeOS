import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { parseArgs } from "node:util";

const source = "Hi-Yincan/LifeOS";
const publisher = "Hi-Yincan/Hi-Yincan.github.io";
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    pin: { type: "boolean" },
    deploy: { type: "boolean" },
    rebuild: { type: "boolean" },
    help: { type: "boolean" },
  },
});

if (values.help) {
  console.log(`node scripts/product/publish-pages.mjs <LifeOS 40 位 SHA> [--pin] [--deploy] [--rebuild]
默认只验证发布仓库当前固定的版本。--pin 允许创建并合并仅更新 deployment.json 的 PR。
--deploy 允许上线。--rebuild 强制重新构建站点并运行完整测试。`);
  process.exit(0);
}

const [commit] = positionals;
assert.equal(
  positionals.length,
  1,
  "需要一个 LifeOS 提交，使用 --help 查看用法"
);
assert.match(commit, /^[0-9a-f]{40}$/, "请指定完整的 LifeOS 提交 SHA");
const gh = (args, input) =>
  execFileSync("gh", args, {
    encoding: "utf8",
    input,
    stdio: ["pipe", "pipe", "inherit"],
  }).trim();
const api = (repo, path, method = "GET", body) => {
  const args = ["api", `repos/${repo}/${path}`, "--method", method];
  if (body) args.push("--input", "-");
  const result = gh(args, JSON.stringify(body));
  return result && JSON.parse(result);
};
const ref = (branch) => api(publisher, `git/ref/heads/${branch}`).object.sha;
const watch = (repo, id) =>
  execFileSync(
    "gh",
    [
      "run",
      "watch",
      String(id),
      "-R",
      repo,
      "--exit-status",
      "--compact",
      "--interval",
      "5",
    ],
    { stdio: "inherit" }
  );

function readPin(sha) {
  const file = api(publisher, `contents/deployment.json?ref=${sha}`);
  const lock = JSON.parse(Buffer.from(file.content, "base64").toString());
  assert.equal(lock.repository, source);
  assert.match(lock.commit, /^[0-9a-f]{40}$/);
  return { file, lock };
}

function pin(base, { file, lock }) {
  const branch = `release/lifeos-${commit.slice(0, 12)}-${Date.now()}`;
  const title = `release: 更新 LifeOS 到 ${commit.slice(0, 12)}`;
  api(publisher, "git/refs", "POST", {
    ref: `refs/heads/${branch}`,
    sha: base,
  });
  const updated = api(publisher, "contents/deployment.json", "PUT", {
    branch,
    sha: file.sha,
    content: Buffer.from(
      JSON.stringify({ ...lock, commit }, null, 2) + "\n"
    ).toString("base64"),
    message: title,
  });
  const pr = api(publisher, "pulls", "POST", {
    base: "main",
    head: branch,
    title,
    body: `将 [LifeOS](https://github.com/${source}/commit/${commit}) 固定到 \`${commit}\`。回退版本为 \`${lock.commit}\`。`,
  });
  console.log(pr.html_url);
  // 只合并刚刚创建并核对过的版本变更，保持仓库的评审与分支保护规则。
  assert.equal(pr.base.sha, base);
  assert.equal(pr.head.sha, updated.commit.sha);
  assert.equal(updated.commit.parents[0].sha, base);
  const files = api(publisher, `pulls/${pr.number}/files`);
  assert.deepEqual(
    files.map(({ filename }) => filename),
    ["deployment.json"]
  );
  assert.equal(files[0].sha, updated.content.sha);
  assert.equal(ref("main"), base, "发布配置已变化，请审阅 PR");
  const merged = api(publisher, `pulls/${pr.number}/merge`, "PUT", {
    merge_method: "merge",
    sha: pr.head.sha,
  });
  assert.equal(merged.merged, true);
  const refs = api(publisher, `git/matching-refs/heads/${branch}`);
  if (
    refs.some(
      (item) =>
        item.ref === `refs/heads/${branch}` && item.object.sha === pr.head.sha
    )
  )
    api(publisher, `git/refs/heads/${branch}`, "DELETE");
  return merged.sha;
}

let config = ref("main");
const current = readPin(config);
if (current.lock.commit !== commit && !values.pin)
  throw new Error(
    "deployment.json 固定了另一版本。如需更新配置，请显式指定 --pin"
  );

let checks;
for (let attempt = 0; attempt < 6; attempt++) {
  [checks] = api(
    source,
    `actions/workflows/main.yml/runs?event=push&branch=main&head_sha=${commit}&per_page=1`
  ).workflow_runs;
  if (checks) break;
  await delay(2000);
}
assert.ok(checks, "未找到此 SHA 的 main 检查。历史版本回退请按发布手册操作");
assert.equal(checks.head_sha, commit);
assert.equal(checks.head_repository.full_name, source);
if (checks.status !== "completed") watch(source, checks.id);
else assert.equal(checks.conclusion, "success", checks.html_url);

if (current.lock.commit !== commit) {
  config = pin(config, current);
  assert.equal(readPin(config).lock.commit, commit);
}
assert.equal(ref("main"), config, "发布配置已变化，停止触发工作流");
const url = gh([
  "workflow",
  "run",
  "deploy.yml",
  "-R",
  publisher,
  "--ref",
  "main",
  "-f",
  `expected_config=${config}`,
  "-f",
  `expected_commit=${commit}`,
  "-f",
  `deploy=${Boolean(values.deploy)}`,
  "-f",
  `rebuild=${Boolean(values.rebuild)}`,
]);
console.log(url);
const id = url.match(/\/actions\/runs\/(\d+)/)?.[1];
assert.ok(
  id,
  "工作流已提交，当前 gh 未返回运行编号。请查看 Actions，避免重复触发"
);
watch(publisher, id);
const run = api(publisher, `actions/runs/${id}`);
assert.equal(run.head_sha, config);
assert.equal(run.conclusion, "success");
const { jobs } = api(publisher, `actions/runs/${id}/jobs`);
assert.equal(jobs.find((job) => job.name === "build")?.conclusion, "success");
assert.equal(
  jobs.find((job) => job.name === "deploy")?.conclusion,
  values.deploy ? "success" : "skipped"
);
if (!values.deploy) {
  console.log(`已验证 ${commit}，未上线。`);
  process.exit(0);
}

for (let attempt = 0; attempt < 24; attempt++) {
  const json = execFileSync(
    "curl",
    [
      "--fail",
      "--silent",
      "--show-error",
      "--retry",
      "2",
      "--max-time",
      "15",
      `https://hyc.ac/release.json?run=${id}&check=${attempt}`,
    ],
    { encoding: "utf8" }
  );
  const release = JSON.parse(json);
  if (release.publisher?.runId === id) {
    assert.ok(
      !("repository" in release.publisher),
      "公开版本信息中包含仓库账号"
    );
    assert.equal(release.publisher.commit, config);
    assert.equal(release.commit, commit);
    assert.equal(release.dirty, false);
    assert.equal(release.mode, "static");
    console.log(`hyc.ac 已确认发布 ${commit}，配置 ${config}。`);
    process.exit(0);
  }
  await delay(5000);
}
throw new Error("Pages 部署结束，但尚未在 hyc.ac 核实本次版本");
