// @ts-check

const isProduction = process.env.NODE_ENV === "production";

const bundleAnalyzer = process.env.npm_config_argv?.includes(
  "build:bundle-analyzer"
);

const path = require("path");
const webpack = require("webpack");

// 这些模块还会把 import.meta.url 用作动态资源基址，默认值会包含构建机目录。
// 静态 new URL 和 Worker 依赖仍交给 webpack 的专用解析器。
/** @type {import("webpack").WebpackPluginInstance} */
const browserAssetBase = {
  apply(compiler) {
    const name = "LifeOSBrowserAssetBase";
    const { dependencies, RuntimeGlobals } = compiler.webpack;
    const browserPackages =
      /[\\/]node_modules[\\/](?:mediainfo\.js|@jitl[\\/]quickjs-wasmfile-release-sync|@ffmpeg[\\/]ffmpeg)[\\/]/;

    compiler.hooks.compilation.tap(
      name,
      (_compilation, { normalModuleFactory }) => {
        for (const type of ["javascript/auto", "javascript/esm"]) {
          normalModuleFactory.hooks.parser.for(type).tap(name, (parser) => {
            parser.hooks.expression
              .for("import.meta.url")
              .tap({ name, stage: -100 }, (expression) => {
                const { module } = parser.state;
                if (!browserPackages.test(module.resource || "")) return;
                const base = RuntimeGlobals.baseURI;
                const dependency = new dependencies.ConstDependency(
                  base,
                  expression.range,
                  [base]
                );
                dependency.loc = expression.loc;
                module.addPresentationalDependency(dependency);
                return true;
              });
          });
        }
      }
    );
  },
};

/**
 * @type {import("next").NextConfig}
 * */
const nextConfig = {
  agentRules: false,
  allowedDevOrigins: ["**.*"],
  compiler: {
    reactRemoveProperties: isProduction,
    removeConsole: isProduction,
    styledComponents: {
      displayName: false,
      fileName: false,
      minify: isProduction,
      pure: true,
      ssr: true,
      transpileTemplateLiterals: true,
    },
  },
  devIndicators: false,
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        {
          key: "Cross-Origin-Opener-Policy",
          value: "same-origin",
        },
        {
          key: "Cross-Origin-Embedder-Policy",
          value: "credentialless",
        },
      ],
    },
  ],
  output: "export",
  productionBrowserSourceMaps: false,
  reactCompiler: true,
  reactProductionProfiling: false,
  reactStrictMode: !isProduction,
  // These ship syntax newer than the browserslist targets (e.g. ??=, #private)
  transpilePackages: [
    "@ffmpeg/ffmpeg",
    "@jitl/quickjs-wasmfile-release-sync",
    "@noble/ciphers",
    "@noble/curves",
    "@noble/hashes",
    "@scure/base",
    "mediainfo.js",
    "multiformats",
    "nostr-tools",
    "prettier",
  ],
  webpack: (config, { dev, isServer }) => {
    if (!isServer) config.plugins.push(browserAssetBase);
    if (!dev && !isServer) {
      // 内嵌的银河 worker 使用 blob URL，渲染器须随 worker 一起交付。
      const { splitChunks } = config.optimization;
      const includeChunk = splitChunks.chunks;
      if (typeof includeChunk !== "function") {
        throw new Error("Expected a Next.js client chunk filter");
      }
      splitChunks.chunks = (/** @type {import("webpack").Chunk} */ chunk) =>
        chunk.name !== "Wallpaper (Galaxy)" && includeChunk(chunk);
    }

    config.plugins.push(
      new webpack.NormalModuleReplacementPlugin(/node:/, (resource) => {
        const mod = resource.request.replace(/^node:/, "");

        switch (mod) {
          case "buffer":
          case "module":
            resource.request = mod;
            break;
          case "stream":
            resource.request = "readable-stream";
            break;
          default:
            throw new Error(`Not found ${mod}`);
        }
      }),
      new webpack.DefinePlugin({
        __REACT_DEVTOOLS_GLOBAL_HOOK__: "({ isDisabled: true })",
      })
    );

    config.resolve.alias = config.resolve.alias || {};
    config.resolve.alias["MediaInfoModule.wasm"] = path.resolve(
      __dirname,
      "public/System/mediainfo.js/MediaInfoModule.wasm"
    );
    config.resolve.alias["ani-cursor/dist/parser"] = path.resolve(
      __dirname,
      "node_modules/ani-cursor/dist/parser.js"
    );

    config.resolve.fallback = config.resolve.fallback || {};
    config.resolve.fallback.module = false;
    config.resolve.fallback.perf_hooks = false;

    config.module.parser.javascript = config.module.parser.javascript || {};
    config.module.parser.javascript.dynamicImportFetchPriority = "high";

    config.module.rules.push(
      {
        include: path.resolve(__dirname, "node_modules/Burn-My-Windows"),
        test: /\.(frag|glsl|xml)$/,
        type: "asset/source",
      },
      {
        include: path.resolve(__dirname, "node_modules/stockfish/bin"),
        test: /\.(js|wasm)$/,
        type: "asset/resource",
      }
    );

    return config;
  },
};

module.exports = bundleAnalyzer
  ? require("@next/bundle-analyzer")({
      enabled: isProduction,
    })(nextConfig)
  : nextConfig;
