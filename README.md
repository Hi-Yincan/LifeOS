# LifeOS

基于 daedalOS 的个人站。正式前端源码直接位于此仓库；`research/` 是冻结研究归档，不参与产品构建。默认进入桌面，保留原生 App，增加作品集、应用商店及系统设置。

## 本地运行

使用 `.node-version` 指定的 Node 22.23.3 和 Yarn 1.22.22。静态预览和浏览器测试还需要 Python 3。

```sh
yarn install --frozen-lockfile --ignore-scripts
yarn build
yarn preview:local
```

访问 `http://127.0.0.1:4392`。本地预览、浏览器验收和 Pages 共用 `yarn build` 生成的 `out/`。作品集只读取 `/content/projects.json`，不提供个人资料快照。构建和预览都不读取 `server/.runtime/`。可用 `LIFEOS_PORT` 更改预览端口。

`yarn dev` 启动前生成相同的公开快照和索引，支持 Next 热更新。检查内嵌首页与断线恢复时请使用构建后的预览。需要单独调试旧数据读取时，见[本地只读服务](server/README.md)。

## 结构与检查

- `components/`、`contexts/`、`pages/`、`utils/`、`public/`：保留上游布局，产品源码的唯一维护位置。
- `components/apps/Portfolio`、`AppStore`：自有业务和系统应用。
- `components/system/LifeOS`、`lifeos.json`：站点配置、设置与接入。
- `server/`：本地只读 API、公开种子内容与合成数据测试。
- `scripts/product/`：干净构建、站点资源检查、上游差异检查。
- `maintenance/upstream/`：固定基线、维护说明和升级演练证据。
- `specs/`、`research/`：规格及历史研究；不作为运行时依赖。

```sh
yarn lint
yarn test:unit
yarn test:server
yarn playwright install chromium
yarn e2e:product
yarn upstream:check
```

LifeOS 只提供一套站点。所有人读取相同的公开内容，网站不提供登录或管理功能。原生编辑器、文件工具和商店本机清单继续保留。Messenger 保留访客自己的头像编辑和背景预设，取消站长预置联系人。实际收发与跨设备验证继续由 #20 跟踪。

首次进入时展示暴风海面。资源就绪后镜头抬向桌面星空。点击或按 Enter、Esc 可以跳过抬头过渡。开启系统的减少动态效果选项后使用静止画面。详见[启动说明](specs/development/resource-ready-boot.md)和[新版应用及隐私约定](specs/development/storm-and-apps.md)。

网页链接在 LifeOS 浏览器里打开。作品集、商店和看板的网页入口支持右键复制地址，便于访问限制嵌入的站点。网站和作品集图标使用本地保存的 GitHub 头像，社交分享图保留 LifeOS 标识。

## 发布到 hyc.ac

Product checks 在每次 PR 和 main 更新时各构建一次，运行同一套完整检查。只有 main 成功的提交才保存可供发布的站点。推送代码不会自动上线。

源码、Issues 和 PR 在 `Hi-Yincan/LifeOS` 维护。发布仓库 `Hi-Yincan/Hi-Yincan.github.io` 的 `deployment.json` 固定 LifeOS 完整提交 SHA。手动运行 **Publish LifeOS** 会优先使用该提交已经验收的站点。归档缺失或过期时才需要重新构建与测试。

作品来自已提交的 `server/content/seed.json`，只导出 `published=true` 的作品和允许公开的字段。修改内容后需重新发布。看板继续使用明确标记的合成数据，独立信息源方案见[可行性报告](specs/architecture/source-managed-content.md)。

已登录 GitHub CLI 的维护者可以运行 `node scripts/product/publish-pages.mjs <完整源码SHA>` 验证已固定的版本。显式加 `--pin` 会创建并合并更新发布版本的 PR，加 `--deploy` 才会部署到 hyc.ac。仅在获得相应授权后使用这两个选项。

发布步骤、限制与回退见 [Pages 发布手册](specs/deployment/pages.md)。

## 上游与维护

来源：`DustinBrett/daedalOS`；采用的精确提交与运行版本见 [baseline.json](maintenance/upstream/baseline.json)。Git 历史保留上游和原项目两条 ancestry，远端 `origin` 为本站、`upstream` 为 daedalOS。新克隆如需升级，可添加 upstream remote；正常构建不需要它。

升级必须固定目标 SHA、创建独立 Issue/PR、检查产品差异、执行回归后再发布；禁止直接覆盖产品源码或自动同步到生产。流程见 [维护手册](maintenance/upstream/README.md)。

基于 Dustin Brett 的 daedalOS；原 MIT 许可证见 [LICENSE](LICENSE)，第三方来源见 [CREDITS](public/CREDITS.md)。
