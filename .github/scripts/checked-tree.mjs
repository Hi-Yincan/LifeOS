import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";

const { GITHUB_OUTPUT, GITHUB_REPOSITORY, GITHUB_SHA, GITHUB_STEP_SUMMARY } =
  process.env;

const api = (path) =>
  JSON.parse(
    execFileSync("gh", ["api", `repos/${GITHUB_REPOSITORY}/${path}`], {
      encoding: "utf8",
    })
  );

// 只复用同仓库 PR 的普通版检查结果。访客产物始终来自 main 的实际提交。
function checkedRun() {
  const { parents, tree } = api(`git/commits/${GITHUB_SHA}`);
  if (parents.length !== 2) return;
  const head = parents[1].sha;
  const { workflow_runs: runs } = api(
    `actions/workflows/main.yml/runs?event=pull_request&head_sha=${head}&per_page=1`
  );
  const [run] = runs;
  if (
    run?.conclusion !== "success" ||
    run.head_repository?.full_name !== GITHUB_REPOSITORY ||
    run.head_sha !== head ||
    run.event !== "pull_request"
  )
    return;

  const name = `product-tree-${tree.sha}`;
  const { artifacts } = api(`actions/runs/${run.id}/artifacts?name=${name}`);
  if (artifacts.some((item) => !item.expired && item.name === name)) return run;
}

let run;
try {
  run = checkedRun();
} catch (error) {
  console.warn(
    "::warning::无法核实 PR 检查记录，将完整运行普通版验收",
    error.message
  );
}

if (run) {
  console.log(`Reusing product checks from ${run.html_url}`);
  appendFileSync(GITHUB_OUTPUT, "reused=true\n");
  appendFileSync(
    GITHUB_STEP_SUMMARY,
    `普通版源码树与[已通过的 PR 检查](${run.html_url})一致。\n`
  );
}
