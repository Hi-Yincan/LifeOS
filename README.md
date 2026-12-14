# LifeOS · Yincan Huang

基于 daedalOS 的个人站。正式前端源码直接位于此仓库；`research/` 是冻结研究归档，不参与产品构建。默认进入桌面，保留原生 App，增加作品集、应用商店及系统设置。

## 本地运行

使用 `.node-version` 指定的 Node 22.23.3 和 Yarn 1.22.22：

```sh
yarn install --frozen-lockfile --ignore-scripts
yarn build
yarn preview:local
```

访问 `http://127.0.0.1:4392`。本地服务仅提供公开内容读取和静态文件：已有 `server/.runtime/data/content.json` 时读取其已发布快照，否则读取种子内容；不会创建或写入运行目录，也不生成或读取管理员密钥。已有运行数据原样保留，不迁移研究原型数据。该服务仅供本地联调。

`yarn dev` 保留上游 Next 开发服务器能力；它本身不提供内容 API。完整同源体验使用上述构建＋本地服务命令。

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

构建从当前仓库直接生成 `out/`，不会覆盖上游源码、下载移动分支或调用研究 overlay。Product checks 只检查；独立发布仓库的手动工作流 Publish visitor OS 发布通过验收的静态产物。LifeOS 已取消站点管理功能；所有浏览者看到同一内容，站长后续通过独立的信息源系统维护，见 [可行性报告](specs/architecture/source-managed-content.md)。原生编辑器、文件工具和商店本机清单继续保留。Messenger 支持本地头像编辑、背景图预设和 Yincan Huang 预置联系人；实际收发与跨设备验证继续由 #20 跟踪，详见 [Messenger 资料编辑](specs/development/messenger-picture.md)。

## 访客版发布

`node scripts/product/build.mjs --public` 生成 Pages 静态展示版，作品集读取公开快照，不读取 `server/.runtime`。默认 `yarn build` 使用本地只读 API。两种模式都没有站点登录、管理员会话或内容编辑；看板目前继续使用明确标记的合成数据。

源码、Issues 和 PR 统一在 `Hi-Yincan/LifeOS` 维护。`Hi-Yincan/Hi-Yincan.github.io` 保存发布配置和工作流，`deployment.json` 固定 LifeOS 的完整提交 SHA。发布仓库优先复用该提交在 main 通过完整验收的访客产物。旧版本或过期产物按固定 SHA 重新构建与测试。推送代码不会自动上线。作品内容更新目前需修改已提交的 `server/content/seed.json` 中明确 published=true 的内容并重新发布。独立源管理、公开数据出口和自动更新仅完成方案研究。

已登录 GitHub CLI 的维护者可以运行 `node scripts/product/publish-pages.mjs <完整源码SHA>` 验证已固定的版本。显式加 `--pin` 会创建并合并更新发布版本的 PR，加 `--deploy` 才会部署到 hyc.ac。仅在获得相应授权后使用这两个选项。

发布步骤、限制与回退见 [Pages 发布手册](specs/deployment/pages.md)。

## 上游与维护

来源：`DustinBrett/daedalOS`；采用的精确提交与运行版本见 [baseline.json](maintenance/upstream/baseline.json)。Git 历史保留上游和原项目两条 ancestry，远端 `origin` 为本站、`upstream` 为 daedalOS。新克隆如需升级，可添加 upstream remote；正常构建不需要它。

升级必须固定目标 SHA、创建独立 Issue/PR、检查产品差异、执行回归后再发布；禁止直接覆盖产品源码或自动同步到生产。流程见 [维护手册](maintenance/upstream/README.md)。

基于 Dustin Brett 的 daedalOS；原 MIT 许可证见 [LICENSE](LICENSE)，第三方来源见 [CREDITS](public/CREDITS.md)。
