# YINYU Webserver 协作规范

本文件约束在本仓库工作的编码代理。这里只写必须遵守的规则和细节所在的位置；具体数值以代码和链接文档为准，本文件不重复抄写。

## 开始前

- 先读本文件、[README.md](README.md)、[docs/README.md](docs/README.md) 和与任务相关的任务记录。提取基线见 [EXTRACTION.json](EXTRACTION.json)。
- 规则冲突时按这个顺序取舍：用户当前的指示 > 本文件 > 最新提交的代码与 [docs/design-language.md](docs/design-language.md) > 较早的任务记录。任务记录只说明当时的决定，不是现行规范。
- 动手前看 `git status` 和 `git log`。要改回或推翻别人最近提交的设计、结构或文案时，先说明冲突并问用户，不按自己的偏好改回去。
- 需求不清、方案有多种走法、或要超出用户给的范围时，先问。范围以内的细节自己决定，并在交付时写明假设。

## 仓库边界

- 本仓库只维护 Web 客户端和 Web 服务。业务 API、数据库、Agent、Netlab 执行面仍属于原主站或独立底座。
- 不引回旧页面或旧壳层，不伪造业务数据与成功结果，不手工修改生成 API（`src/generated/`）。演示数据只写在 `scripts/demo-api.mjs`，不进入正式代码。
- 服务端代理保持同源 Cookie、上传流、SSE 和 WebSocket；不可记录凭据、Cookie、Flag 或完整请求体。
- `.env`、`node_modules`、`build`、截图和其他测试产物不得提交。保留已有第三方版权与许可证文件。

## Git

- 当前用户明确要求仅本地 Git 仓库：不创建远端、不推送、不创建 PR、不部署。改变这些动作需要用户新的授权。
- 每项任务使用独立的 `codex/` 分支，不覆盖他人改动，不 force push，不做 `git reset --hard` 一类丢弃改动的操作。并行任务使用不同工作目录。
- 只提交本任务的文件。工作区里已有的他人未提交改动不要连带提交，也不要还原。

## 前端

- 正式前端位于 `src/vnext`。依赖方向为 Route → controller/hook → panel → shared；业务请求集中在各 feature 的 `api/` 中；`shared/` 不引用 `features/` 或 `app/`。
- 先用 `src/vnext/shared` 的组件，清单以 `src/vnext/shared/index.ts` 为准。缺少能力时扩展共享组件，不在 feature 里另做一套页头、分页、表格或筛选栏。
- 样式用 CSS Module 和 `src/vnext/design/tokens.css` 的语义 Token。`pnpm check:architecture` 会检查十六进制颜色、内联 `style`、标签选择器、多级后代选择器、裸 `<svg>` / `<table>` 和 CSS 行数，阈值见 `scripts/check-frontend-architecture.mjs`。存量白名单 `scripts/frontend-architecture-baseline.json` 只减不增，不为通过检查而放宽基线。
- 视觉遵循 [docs/design-language.md](docs/design-language.md)：颜色用途、字体、控件、卡片、插图、文案和响应式断点都以它为准。它没有覆盖的新形制，先向用户说明再做，做完回写该文档。
- 以下几条最常被违反，单独列出：品牌绿只表示成功状态，链接和焦点用 `--yn-color-focus`；不加装饰性的全大写英文眉题；不恢复 `Caveat`、`Archivo`；不做自动轮播；不为了“丰富”而给已经去掉刊头的页面加回刊头或插图。
- TeamLab workspace 保留迁入的 `@mantine/*` 依赖与 `@scope ([data-netlab-workspace])` 局部样式，其余页面不引入 Mantine。

## 验证与交付

- 代码变更必须通过 `pnpm build`（多语言、oxlint、tsc、架构检查、vitest、Web 服务测试、Vite 构建、产物清单、体积预算）和 `git diff --check`。只改文档时可以跳过构建。
- 改动界面或交互时，jsdom 测试不能代替浏览器检查。用 `pnpm dev:demo` 启动后，在真实浏览器里检查日夜两种主题、键盘焦点顺序、减少动效，以及 390、1366、1920、2560 四档宽度没有横向溢出。截图放在仓库外。
- 汇报时写清改了什么、跑了哪些检查及结果、哪些没跑及原因。命令不可用或检查失败就照实写，不写“已通过”。

## 文档

- 文档使用简体中文。复杂任务在 `docs/records/` 下保留目标、决定、验证与交接，导航维护在 [docs/README.md](docs/README.md)。
- 改了设计规则就同步修改 `docs/design-language.md`，不在任务记录里另立一套规范。
