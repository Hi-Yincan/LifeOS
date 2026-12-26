# Personal applications UI · 2026-12-19

本轮改动聚焦应用软件与应用注册，没有修改系统设置、桌面窗口机制或原生系统工具。历史交付保持有效，后续 UI 质量修复记录见 [LifeOS 应用界面质量规范](ui-quality-2026-12-20.md)。

## 已交付

- Portfolio 重做为个人创作工作台，增加 Studio、Projects、Model lab、About 页面，保留公开内容读取、搜索、分类、详情、源码和在线体验入口。详情可显示项目图片和视频，模型实验区以只读原型状态呈现。
- App Store 增加个人应用生态概览，继续保留三分类、搜索、本机网页应用库和原生应用启动语义。
- Dashboard 增加 Wallet、Journal、Status 快捷入口，原有服务器、服务可用性、会员和个人状态模块继续保留。
- 新增 Wallet，展示模型 Token、服务器、会员和域名支出，明确使用示例数据和只读边界。
- 新增 Journal，展示技术随手记、主题筛选、搜索、正文和 AI 发布桥接占位状态。
- 新增 Status，展示在线状态、当前工作、听歌、活动和模糊位置，并标注公开示例与隐私边界。
- 更新应用目录、应用商店描述、应用图标和现有产品验收中的应用数量。

## 2026-12-20 UI 复查与修复范围

浏览器复查发现 Portfolio Model Lab 和 Journal 卡片的标签、元信息区域超出边框，部分自有应用缺少共享 `hyc-surface` 类名，导致基础字号、按钮和输入控件样式没有应用。系统设置语言选项实际存在「跟随浏览器」「简体中文」和 `English`，中英文策略不属于缺陷。

已在应用层修复以下内容。

- Portfolio、Journal、Status 和 Wallet 的根 Shell 统一挂载 `hyc-surface`。
- `Surface` 补充基础背景、文本色、字号和行高，确保 styled-component 根壳在未依赖全局类规则时仍有正确的基础表面。
- Portfolio 网格和 Journal 列表使用内容高度行，卡片使用 `min-height: max-content`，使标签和元信息保留在边框内。
- 主操作恢复 LifeOS 深色控件样式，避免浅色浏览器默认按钮配浅色文字。

## 当前边界

- 新应用没有读取真实账单、服务器监控、播放器、位置或健康数据。
- Journal 的发布桥接和 Portfolio 的 WebGPU 模型端点没有连接独立信息源，界面只保留后续接入位置。
- 本轮没有实现管理面板、认证、后端 API 或 WebMCP 工具。
- 尚未完成真机、系统缩放、高对比度和完整 Playwright 产品回归。

## 验证记录

2026-12-20 使用 ego-browser 检查本地预览 `http://127.0.0.1:4392`，实际打开桌面、系统设置、Portfolio、App Store、Journal 和 Portfolio Model Lab，并检查 1500×716 与 390×844 视口。确认了语言选项、卡片溢出位置和按钮样式问题。修复已合入 `main`，并重新完成桌面截图、DOM 边界检查、移动视口检查和定向 Playwright 回归。

以下历史检查仍然保留，不能当作本次修复后的验收结果。

- `node_modules/.bin/oxlint`、TypeScript、Next Webpack 构建和站点审计曾在 2026-12-19 记录为通过。
- `LIFEOS_PORT=4393 ./node_modules/.bin/playwright test e2e/lifeos-ui.spec.ts --config=playwright.product.config.ts --project=chromium --workers=1` 通过，3 个用例通过。
- 390×844 视口下 Portfolio 和 Journal 的根容器宽度与视口一致，卡片标签和元信息没有越界。
- 尚未执行包含所有原生应用的完整 Playwright 产品回归。
- 当前环境没有可用的 `yarn` 或 `corepack`，未重复执行 `yarn lint`。后续集成记录需要区分工具链不可用、仓库基线错误和本次改动错误。
