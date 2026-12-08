# Anthropic「学术 · 博物 · 工程」设计宪法与 Shared 底座建设

> 这份记录保留 2026 年 11 月 27 日当时的实现、分支与验收范围。现行约定见[设计语言](../design-language.md)，本机预览见[项目说明](../../README.md)。

## 目标

解决仓库长期存在的两类根因问题：
1. **设计方向口径分裂**：`AGENTS.md` 缺失视觉原则，历史手账描述、旧后台风与新指导文件并存，导致后续实现容易混杂多种画风；
2. **实现缺乏护栏与底座**：`src/vnext/shared/` 缺少版式级与工程表级标准组件，且 `check-frontend-architecture.mjs` 对 `.module.css` 的嵌套、行数、硬编码颜色及业务页私写裸 `<svg>`/`<table>` 缺乏拦截，导致多个页面重复造轮子且 CSS 膨胀至 500–850 行。

本次在新建本地分支 `codex/anthropic-foundation`（基于 `origin/codex/vnext-redesign`）一次性落盘设计宪法、标准组件底座与静态棘轮门禁，同时**完整保留全部现有 SVG 插画组件、个人档案拍立得装裱头像与赛事详情票根撕口**。

## 决定

- **Token 与字体升级**（`vite.config.mts`、`src/vnext/design/tokens.css`、`globals.css`）：
  - 日间主画布对齐 `#FAF9F5`，夜间对齐 `#141413`，主操作维持纯墨反差，第一信号色统一为赤陶 `#D97757`，新增焦点色 `--yn-color-focus`（日 `#154C92` / 夜 `#90C3F6`），森林绿 `--yn-color-brand` 收口为仅限语义成功态。
  - 字体栈升级为 `Plus Jakarta Sans` + `Newsreader` + `Noto Serif SC`（补充 500 字重）+ `JetBrains Mono`；停用 `Caveat` 手写体与 `Archivo` 宽扁字体（`--yn-font-hand` / `--yn-font-display` 保留为兼容别名）；UI 基准字号升至 `14px`，长文阅读字号 `--yn-font-reading` 设为 `16.5px`。
  - 完整保留既有 `--yn-art-*` 印刷色，新增 `--yn-mineral-*` 矿物辅色与 `--yn-art-frame-bg`/`--yn-art-frame-border` 双模槽位变量。
- **大一统 `src/vnext/shared/` 标准积木库**：
  - 新增 `Layout.tsx`（`PageShell`、`SplitWorkspace`、`SurfaceCard`、`EditorSection`、`EditorActionBar`）、`Toolbar.tsx`（`FilterBar`、`ToolbarGroup`、`SearchInput`、`IconButton`）、`SpecStrip.tsx`（`SpecStrip`、`SpecItem`、`ResourceMeter`）、`DataView.tsx`（`HairlineList`、`HairlineItem`、`DataTable`，内置 `@media (hover: hover)` 同级退让与键盘行激活）、`art/EditorialPlate.tsx`（强类型插画配额槽位，支持保留 SVG 与静态图覆盖）、`index.ts` 统一导出桶及 `SharedKit.test.tsx`。
  - 升级 `Primitives.tsx`（`PageHeader`/`PageHeading`、`SectionHeader`/`SectionHeading` 改为 `eyebrow` 可选；`StatusBadge`/`StatusPill` 合一）、`CatalogPagination.tsx`（合一收敛 `PaginationBar`、`CursorPaginationBar`）、`Interaction.tsx`（拆出 `Overlay.module.css`，`VNextDialog`/`VNextDrawer`/`DetailDrawer` 改为 `eyebrow` 可选，移除 `CONFIRM ACTION` 硬编码）、`FormControls.tsx`、`ActionMenu.tsx`、`MarkdownContent.module.css`（阅读尺度升至 `16.5px`、链接与引用接轨赤陶色），**`shared/` 内全部 CSS Module（除 `MarkdownContent.module.css` 外）实现 0 个裸 HTML 标签耦合选择器与 0 个硬编码 `#hex`**。
  - 收编 `src/vnext/features/admin/shared/AdminWorkbench.tsx` 为向后兼容转发层，`AdminWorkbench.module.css` 由 548 行精简至仅保留移动端菜单按钮的 ~25 行。
  - 清理 `FlagSubmission.module.css` 中 1 处硬编码 `#ffffff`。
- **架构棘轮硬门禁**（`scripts/check-frontend-architecture.mjs` & `scripts/frontend-architecture-baseline.json`）：
  - 禁止 `src/vnext/shared/` 反向引用 `features/` 或 `app/`；
  - CSS 行数限制：`shared/**/*.module.css <= 220` 行（零豁免），业务 `.module.css <= 180` 行（存量 38 个超标文件冻结于 `legacyCssLineBudgets` 只减不增）；
  - CSS 选择器限制：禁止裸 HTML 标签后代耦合与超过 1 跳的类层级链，存量 81 个旧文件冻结于 `legacyCssSelectorBudgets` 只减不增，`shared/` 与所有新文件必须为 0；
  - CSS 硬编码颜色限制：除 `tokens.css` 与 `legacyCssHexBudgets`（5 个旧文件）外禁止出现 `#hex`；
  - TSX 限制：除 `shared/` 及冻结白名单（11 个现有插画/图表文件、6 个存量原生表格文件）外，业务页禁止新写裸 `<svg>` 或 `<table>`。
- **规范宪法统一**：重写 `AGENTS.md` 并同步更新 `docs/yinyu-anthropic-redesign-guide.md` 与 `docs/README.md`。

## 验证

- `pnpm build` 通过（包含 `validate:locales`、`oxlint --deny-warnings src/vnext` 0 warnings/errors、`tsc --noEmit --strict` 0 errors、`check:architecture` 通过且 `vnext-inline=0`、`vitest` 87 个测试文件全部通过、`test:webserver` 11 项通过、Vite 生产打包与体积预算通过）。
- `git diff --check` 通过，工作区原有 `docs/` 文件及全部现有 SVG 组件完整保留。
- 本次未修改具体业务页面的最终排版，故未在浏览器端对业务页做截图巡检；后续各业务批次按 `AGENTS.md` 执行 `pnpm dev:demo` 四档视口与日夜双模实测。

## 未完成与交接

- 剩余 Batch 2–7（已重构页精修 + 约 75% 未重构业务页重构）交由本地 Agent 按 `docs/yinyu-anthropic-redesign-guide.md` 分批推进；
- 本分支仅保留在本地 `codex/anthropic-foundation`，未执行远端推送。
