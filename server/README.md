# 本地只读内容预览

`yarn preview:local` 仅提供 `out/` 静态文件。作品集在本地和 Pages 都只读取 `/content/projects.json`，无需启动内容 API。更新旧构建时请先执行 `yarn build`，确保生成目录不再保留旧资料。

如需独立调试只读 API，在 `yarn build` 后运行 `LIFEOS_PORT=4494 node server/start.mjs`。这项服务在 `127.0.0.1` 同时提供静态文件和下述接口，省略端口时使用 4392。它不提供管理员身份、登录、写入或生产发布能力。

公开读取接口为 `GET/HEAD /api/projects` 和 `/api/projects/:id`。旧 `/api/profile`、`/api/session`、`/api/admin` 及其子路径对所有请求方法返回 404。服务不处理 Cookie、角色或 CSRF 头，不设置会话 Cookie。所有访问者得到相同的公开内容。

启动时若存在 `server/.runtime/data/content.json`，只使用已发布作品快照。忽略旧资料对象、草稿、私有备注和管理字段。没有内容文件时使用已提交的 `server/content/seed.json`，不会创建运行目录、内容文件或密钥。旧密钥文件不读取、不修改。研究原型数据不读取、不迁移。

本地 API 和静态导出共用 [作品字段白名单](public-project.mjs)。含已知站长标识、邮箱或 Nostr 公钥的外链以空字符串返回，界面不会提供相应入口。公开正文或技术标签命中这些标识时，服务启动或构建会报错退出。上线前仍需人工核对站外链接和作品正文。来源核验记录保存在[作品归类记录](../specs/development/github-portfolio-classification.md)，不会随页面分发。

`/media/:id` 只提供已发布快照引用的 PNG、JPEG 或 WebP 文件，保留原有大小和签名边界，并拒绝符号链接或越界路径。静态文件仅从指定 `out/` 目录读取，不跟随指向目录外的符号链接。图片签名检查不包含完整图片解码和身份信息检查。内容投影在启动时固定。外部更新已发布快照后，需要重新启动相应本地预览才能加载新内容。服务不会修改数据或部署上线。

`yarn test:server` 使用临时合成数据测试退休接口、身份无差异、文件不变及公开媒体边界，不使用个人运行目录或真实密钥。`server/test/serve.mjs` 直接读取公开 seed，不创建测试 runtime；默认端口仍为 4392，验收可以使用 `LIFEOS_PORT=4494 node server/test/serve.mjs`。已有预览服务须先核实占用，不能为测试直接重启其他端口的服务。
