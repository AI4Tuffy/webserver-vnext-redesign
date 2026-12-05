# 2026-12-01 色彩、图块与练习访客态对齐

分支：`codex/anthropic-alignment`（基于 `4666944`），仅本地提交。

## 目标

- 语义色向 Anthropic 品牌色靠拢：成功绿改为橄榄绿（`#788c5d` 一族），信息蓝改为 `#6a9bcc` 一族，去掉薰衣草紫点缀。
- 键盘焦点统一用 `--yn-color-focus`，不再用成功绿。
- 练习网格的 14 个方向各有一枚不重复的图块，不跑位移滤镜，夜间不出现亮白徽章。
- 修复练习页未登录时显示「题库加载失败」的问题。

## 决定

- **刊头保持 `4666944` 的做法。** 曾试过给赛事中心和练习题库加回 `PageHeader`、题跋数字和置顶「当前赛事」块，用户认为刊头过空，决定保留 HuajiFruit 的无刊头版式。这些改动已撤回，`PracticeJournalArt.tsx` 不恢复，`useSolvedExerciseCount` 一并删除。
- **练习图块改为 `LineSpotTile`。** 保留 `SpotTile` 的色底、1.85:1 比例和圆角，换成 `currentColor` 线描图形（`shared/art/lineSpotIcons.tsx`）。`SpotTile` 仍用于首页、赛事海报占位和公告。
- **题跋只放在每道题下方。** 「N 人解出 · 通过率 X%」来自列表接口已有字段，没有提交时写「暂无人解出」。
- **401 单独处理。** `practiceApi` 抛出带状态码的 `PracticeRequestError`，401 不重试，页面显示「登录后查看题库」和带 `returnUrl` 的登录按钮；其他错误仍显示「题库加载失败」。
- `DataState` 新增可选 `action`。
- `scripts/demo-api.mjs` 改为读取前端实际发送的 `Categories`、`Difficulties`、`Solved`，演示环境里的分类筛选之前不生效。
- `.display` 去掉宽体残留；`GameNoticePoster` 的 20px、`SegmentedControl` 竖排的 25px 圆角改为 `--yn-radius-lg`。
- 重写 `AGENTS.md`，理由见下文。

## 对比

截图在仓库外：`D:\Work\newGZCTF_PreviewReviews\2026-12-01-alignment\{before,after}\`，命名为 `<页面>-<主题>-<宽度>.png`。

| 项 | 之前 | 之后 | 截图 |
| --- | --- | --- | --- |
| 成功绿（日 / 夜） | `#2e6f4e` / `#8fd6a6` | `#5c6e44` / `#a3b585` | `games-light-1366.png`（进行中徽章） |
| 信息蓝 / 焦点（日 / 夜） | 蓝 `#3263b8`，焦点为绿 | `#3f6e9e` / `#8db6dd` | `focus-entry-{light,dark}.png` |
| 薰衣草点缀 | `#827dbd` | `#6a9bcc` | `icons-grid-light.png` |
| 练习图块 | 14 个方向共用约 8 种徽章图形，每张一个 `feTurbulence` 滤镜，夜间徽章是亮块 | 14 枚不重复的线描图形，无滤镜，夜间墨线随正文色变浅 | `icons-grid-{light,dark}.png`、`practice-dark-1366.png` |
| 练习卡信息 | 方向、难度 | 另加一行解出人数与通过率 | `practice-light-1366.png` |
| 练习 · 未登录 | 「题库加载失败」 | 「登录后查看题库」与登录按钮 | `practice-guest-light-1366.png` |
| 赛事中心与练习的版式 | 无刊头 | 不变 | `games-*.png` |
| 首个内容 y（1366） | 赛事 189，练习 181 | 赛事 189，练习 181 | `metrics.json` |
| 横向溢出 | 无 | 无，四档宽度、日夜主题均为 −15（滚动条） | `after/metrics.json` |

对比度（WCAG）：成功绿在页面底色上 5.3，在浅底上 4.7；信息蓝分别为 5.1 和 4.6；夜间两者都在 6.5 以上。

## AGENTS.md 的评价与改动

当时有两份 `AGENTS.md`：

- **仓库里的短版（15 行）**：边界和 Git 规则清楚，但只写了「使用语义 Token」，没有说视觉规范在哪里，也没有讲怎么取舍冲突。
- **`newGZCTF_Design` 里未提交的长版「设计宪法」**：门禁写得很具体，但有三个问题。
  1. 抄写了具体色值和组件清单，和 `tokens.css`、`shared/index.ts` 会各自演变，很快过期。
  2. 部分规则和已提交的 `docs/design-language.md` 冲突，例如「禁止卡片、只用发丝线」与横向卡片，以及「模块刊头用 `PageHeader`」与去掉刊头。
  3. 「宪法」「唯一」「禁止自创」这类绝对措辞会让代理在冲突时坚持文件，而不是去问用户。本次加刊头正是照这种思路做的，然后被撤回。

新版做了这些调整：

- 写明取舍顺序：用户当前指示 > `AGENTS.md` > 最新代码与 `docs/design-language.md` > 旧任务记录。
- 要求在推翻别人最近提交的设计之前先问用户。
- 视觉细节只指向 `docs/design-language.md`，门禁阈值只指向检查脚本，不再重复写数值。
- 只单独列出最常被违反的几条：绿色只表示成功，焦点用 focus token，不加眉题，不恢复刊头。
- 交付时必须如实报告没有跑的检查。

`newGZCTF_Design` 里的长版和那几份未提交文档没有改动，是否保留由用户决定。

## 验证

- `validate:locales`、`oxlint --deny-warnings`（0 警告）、`tsc --strict`、`check:architecture`（`vnext-inline=0`）：通过。
- `vitest run`：101 个文件、382 个测试通过。
- `node --test server/*.test.mjs`：11 个通过。
- `vite build`、产物清单、体积预算：通过。
- `git diff --check`：通过。
- 真实浏览器（Chrome headless，`dev:demo`）：
  - 日夜主题，390、1366、1920、2560 四档宽度，均无横向溢出。
  - 键盘 Tab 顺序：搜索、难度、视图、分类、题目，顺序正确；焦点色稳定后日间为 `rgb(63,110,158)`、夜间为 `rgb(141,182,221)`。刚聚焦的一瞬读到的是旧颜色，原因是全局 `transition: all`，属于正常现象。
  - 减少动效下过渡时长为 `1e-05s`。

## 未完成

- 约 15 个管理后台文件仍把 `--yn-color-brand` 用作链接或文字色，需要逐个判断是否属于成功语义，本次没有动。
- 夜间首页的 `EditorialPlate` 仍然偏亮，没有处理。
- `docs/assets/design-language/` 里的色板和练习卡截图摄于调色之前，文档中已注明，需要重拍。
- 演示数据里只有 1 场赛事，所有题目都是 0 次提交，因此通过率一行只能在单元测试里验证。
