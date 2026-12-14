const { createHash } = require("node:crypto");
const {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} = require("fs");
const { minify } = require("terser");
const { extname, join } = require("path");

const OUT_PATH = "out";

const JS_MINIFIER_CONFIG = {
  compress: true,
  ecma: 2020,
  mangle: true,
  output: {
    comments: false,
  },
  sourceMap: false,
};

// 只缓存随站点分发的静态脚本。每次构建都重新处理 Next 生成的代码和内联 Worker。
const cache =
  process.env.LIFEOS_MINIFY_CACHE === "1"
    ? join(
        ".cache",
        "terser",
        createHash("sha256")
          .update(process.version)
          .update(readFileSync(__filename))
          .update(readFileSync("yarn.lock"))
          .digest("hex")
      )
    : undefined;
if (cache) mkdirSync(cache, { recursive: true });

const digest = (data) => createHash("sha256").update(data).digest("hex");
let cacheHits = 0;
const minifyScript = async (path) => {
  const source = readFileSync(path);
  const cached =
    cache &&
    ["Program Files", "System"].some((dir) =>
      path.startsWith(join(OUT_PATH, dir, "/"))
    )
      ? join(cache, digest(source))
      : undefined;

  if (cached && existsSync(cached)) {
    const data = readFileSync(cached);
    const code = data.subarray(64);
    if (data.subarray(0, 64).toString() === digest(code)) {
      cacheHits++;
      return code.toString();
    }
    console.warn(`压缩缓存校验失败，重新压缩 ${path}`);
  }
  const { code } = await minify(source.toString(), JS_MINIFIER_CONFIG);
  if (cached && code) writeFileSync(cached, digest(code) + code);
  return code;
};

const workerRegEx =
  /new Worker\(\w+\.\w+\(new URL\(\w+\.\w+\+\w+\.\w+\(\d+\),\w+\.\w+\)\),\{name:"([\w\s]+)"\}\)/;

const inlineIndexWorkers = (code) => {
  const [, workerName] = code.match(workerRegEx) || [];

  if (workerName) {
    const workerFilename = readdirSync(
      join(OUT_PATH, "_next/static/chunks")
    ).find((entry) => entry.startsWith(`${workerName}.`));

    if (!workerFilename) {
      throw new Error(`Worker file not found for '${workerName}'`);
    }

    const workerSource = readFileSync(
      join(OUT_PATH, "_next/static/chunks", workerFilename)
    );

    return code.replace(
      workerRegEx,
      () =>
        `new Worker(URL.createObjectURL(new Blob([${JSON.stringify(
          workerSource.toString()
        )}],{type:"text/javascript"})),{name:"${workerName}"})`
    );
  }

  return code;
};

const minifyJsFiles = (path) =>
  Promise.all(
    readdirSync(path).map(async (entry) => {
      const fullPath = join(path, entry);
      const stats = statSync(fullPath);

      if (stats.isDirectory()) {
        await minifyJsFiles(fullPath);
      } else if (extname(entry).toLowerCase() === ".js") {
        let minifiedJs = await minifyScript(fullPath);
        if (minifiedJs?.length > 0) {
          if (entry.startsWith("index-")) {
            const changedCode = inlineIndexWorkers(minifiedJs);

            if (minifiedJs === changedCode) {
              throw new Error("Inlining worker failed!");
            }

            minifiedJs = changedCode;
          }

          writeFileSync(fullPath, minifiedJs);
        }
      }
    })
  );

minifyJsFiles(OUT_PATH).then(() => {
  if (cache) console.log(`复用 ${cacheHits} 个静态脚本的压缩结果`);
});
