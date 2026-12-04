# vNext 设计语言

以下入口可用于对照 vNext 的页面布局、卡片和插画。

| 页面 | 路由 | 主要代码 |
| --- | --- | --- |
| 首页（个人主页） | `/` | `features/home/HomePage.tsx`、`HomeRecentProjects.tsx`、`HomeFootprint.tsx` |
| 赛事中心 | `/games` | `features/games/GamesPage.tsx` |
| 练习题库 | `/practice`、`/practice/browse` | `features/practice/PracticeBrowsePage.tsx` |
| 赛题工作台 | `/games/:id/challenges` | `features/games/challenges/ChallengesPage.tsx` |
| 比赛积分榜 | `/games/:id/scoreboard` | `features/games/scoreboard/ScoreboardPage.tsx` |
| 培训目录 | `/training` | `features/training/catalog/TrainingPage.tsx` |
| 战队档案与引导 | `/teams` | `features/teams/TeamsPage.tsx` |
| 公告目录 | `/posts` | `features/posts/PostsPage.tsx` |

本文记录当前前端实现。色彩与尺寸以语义 Token 和共享组件为准。

页面示例来自本机 `pnpm dev:demo` 预览。首页足迹、课程和战队画像使用同源演示接口。

## 1. 页面示例

| 培训目录：继续学习与课程筛选 | 战队档案：身份与团队图表 |
| --- | --- |
| ![培训目录](assets/design-language/training-light.webp) | ![战队档案](assets/design-language/teams-light.webp) |

![首页，日间](assets/design-language/home-light.webp)

![赛事中心，日间](assets/design-language/games-light.webp)

![练习题库，日间](assets/design-language/practice-light.webp)

| 首页 · 夜间 | 赛事中心 · 夜间 | 练习题库 · 夜间 |
| --- | --- | --- |
| ![首页夜间](assets/design-language/home-dark.webp) | ![赛事中心夜间](assets/design-language/games-dark.webp) | ![练习题库夜间](assets/design-language/practice-dark.webp) |

三页的共同做法：

- **一级目录从任务入口开始。** 赛事、练习和公告以工具栏开篇；培训有未完成课程时先展示继续学习横幅，否则直接展示筛选。战队访客和未入队用户直接看到欢迎面板。这些入口保留读屏用的一级标题。
- **实体用名称建立身份。** 课程与赛事详情保留名称题头。已入队时，把队徽、队名、切换器、宣言和成员统计排成一组，管理动作靠右，随后即可查看团队雷达与成长趋势。
- **纸与墨占九成。** 暖白底、墨色字，彩色只出现在状态文字、点睛圆点和图标卡色块里。
- **衬线标题，无衬线界面字。** 问候、卡片标题、分类标题用衬线；搜索、筛选、元信息用无衬线；计数用等宽。
- **同一种控件只有一种样子。** 顶栏导航、赛事状态筛选、练习的视图切换和分类菜单，都是同一个胶囊切换组件。
- **题名决定阅读顺序。** 练习卡用矿物色小印章标出学科，题名下放知识点票签。赛事和课程的上传图缺失时，用方格纸上的原理图标记内容，首页最近项目沿用同一封面。
- **只写必要的字。** 不写英文眉题，不在标题下重复数量（赛事数量只在状态筛选里出现一次），空的入口不显示（首页「从上次的地方开始」只有在有站内入口时才出现）。

## 2. 颜色

所有颜色都来自 `tokens.css` 的语义 Token。三页的 CSS Module 里没有十六进制颜色，共享模块的十六进制预算为 0。

### 2.1 纸与墨

| 日间 | 夜间 |
| --- | --- |
| ![中性色日间](assets/design-language/spec-palette-light.webp) | ![中性色夜间](assets/design-language/spec-palette-dark.webp) |

三页中各 Token 的实际用途：

| Token | 用在哪里 |
| --- | --- |
| `canvas` | 页面底色、顶栏半透明底的来源 |
| `surface` | 首页两张面板、项目卡、赛事卡、搜索框 |
| `surface-muted` | 搜索框悬停底；胶囊切换选中块的底色混合基色 |
| `border` | 卡片描边、顶栏底线、胶囊选项悬停底 |
| `border-strong` | 搜索框与胶囊长条的描边、卡片悬停与聚焦时的描边 |
| `control-strong` | 首页主按钮（「从上次的地方开始」「登录」）、头像底 |
| `text` | 标题、选中项文字、章节进度条填充、足迹最深一档 |
| `text-secondary` | 未选中的胶囊选项、赛事简介、每日一言 |
| `muted` | 元信息、计数、箭头、足迹的月份与星期、搜索占位字 |

层级规则：底色从 `canvas` 到 `surface` 逐级抬起，文字从 `text` 到 `muted` 逐级减弱。同一张卡片里最多用三级文字颜色。

### 2.2 语义色

| 日间 | 夜间 |
| --- | --- |
| ![语义色日间](assets/design-language/spec-semantic-light.webp) | ![语义色夜间](assets/design-language/spec-semantic-dark.webp) |

- **成功绿（`brand`）**：橄榄绿，向 `#788c5d` 靠拢。日间 `#5c6e44`，夜间 `#a3b585`。用于赛事「进行中」徽章，首页项目卡里「赛事 · 进行中」的状态字，练习题目的「已完成」徽章。只表示成功状态，不用于普通链接、输入框描边或焦点。
- **信息蓝（`info`）**：`#6a9bcc` 一族。日间 `#3f6e9e`，夜间 `#8db6dd`。用于赛事「即将开始」徽章。
- **焦点（`focus`）**：与信息蓝同值，所有键盘焦点环都用它。
- **中性（`surface-stone`）**：赛事「已结束」徽章。
- **信号橙（`signal`）**：一屏只出现在一两处，回答「现在要看哪里」。例如顶栏通知铃铛上的未读圆点。封面线描沿用正文墨色。
- 状态不能只靠颜色区分，每个色块都配有文字。
- 文字对比度：成功绿、信息蓝在页面底色上日间为 5.3、5.1，在各自浅底上为 4.7、4.6；夜间都在 6.5 以上，均满足 WCAG AA。
- 上方色板截图摄于 2026-12-01 调色之前，绿与蓝的色相以本节文字和 `tokens.css` 为准。

### 2.3 墨阶（学习足迹）

足迹方格不用彩色，用正文色按透明度分五档（`shared/HeatmapInk.module.css`）：8%、24%、46%、70%、100%。日夜主题下自动反转为浅墨。

| 日间 | 夜间 |
| --- | --- |
| ![足迹日间](assets/design-language/home-footprint.webp) | ![足迹夜间](assets/design-language/home-footprint-dark.webp) |

## 3. 字体

![字体层级](assets/design-language/spec-type.webp)

| Token | 字体 | 三页中的用途 |
| --- | --- | --- |
| `--yn-font-serif` | Newsreader Variable + Noto Serif SC | 问候、每日一言、面板标题、卡片标题、「题目分类」、难度弹层的当前值 |
| `--yn-font-sans` | Plus Jakarta Sans Variable + 系统中文黑体 | 导航、按钮、搜索、元信息、徽章 |
| `--yn-font-mono` | JetBrains Mono Variable | 状态筛选后的数量、字标后的 `/ctf` |

字体用 `@fontsource` 打包进构建，不请求外部服务。

衬线一律用字重 400，靠字号拉开层级：

| 层级 | 字号 | 位置 |
| --- | --- | --- |
| 问候 | 四档，最大 96px，随容器宽度（`cqi`）和视口高度（`vh`）缩放 | `HomePage.module.css` 的 `.hero[data-size]` |
| 每日一言 | `clamp(18px, 1.7vw, 24px)`，一屏布局时 `clamp(15px, 2.5vh, 22px)` | `.quoteText` |
| 面板标题 | `clamp(20px, 2vw, 26px)` | `SectionHeader` |
| 题目分类标题 | 24px | `.desktopCategoryTitle` |
| 练习卡标题 | `clamp(18px, 1.4vw, 21px)` | `.entryTitle` |
| 赛事卡标题 | `clamp(17px, 1.4vw, 21px)` | `.title` |
| 首页项目卡标题 | `clamp(15px, 2.3vh, 18px)` | `.title` |

无衬线：界面正文 14px（`--yn-font-md`），元信息 13px（`--yn-font-sm`），徽章 12px（`--yn-font-xs`）。

排版规则：

- 字距为 0，只有页面大标题收紧到 -0.015em。中文不加字距。
- 单行标题与简介超长时用省略号，不换行撑高卡片。
- 元信息写成「状态 · 说明」，用中间点分隔。
- 问候标题按长度分四档字号（中文按 1em、其他字符按 0.55em 估算宽度），规则在 `homeGreeting.ts`。

## 4. 空间、圆角与阴影

![间距与圆角](assets/design-language/spec-space.webp)

- **间距**：8 档，4、8、12、16、20、24、32、40、56px。卡片之间 12px，面板内边距 `clamp(18px, 2vw, 24px)`，练习网格间距随视口取 14–20px。
- **页面宽度**：`PageShell` 最宽 1440px，左右边距 `clamp(16px, 4vw, 64px)`。首页在一屏布局时放宽到 `clamp(1440px, 86vw, 1880px)`。
- **圆角**：卡片、面板、图块 14px（`--yn-radius-lg`）；所有控件为胶囊（`--yn-radius-pill`）；足迹方格 2px。
- **阴影**：静止时没有阴影。只有卡片在悬停时加一道很淡的下投影：`0 8px 20px -14px`，颜色为墨色 38%。弹层用 `--yn-shadow-overlay`。

## 5. 壳层：顶栏

| 日间 | 夜间 |
| --- | --- |
| ![顶栏日间](assets/design-language/topbar-light.webp) | ![顶栏夜间](assets/design-language/topbar-dark.webp) |

- 固定在顶部，高 72px（`--yn-context-height`）。底色是 92% 不透明的页面底色加 14px 背景模糊，下边一条 1px 细线。
- 三段网格 `1fr auto 1fr`：左边字标，中间主导航，右边工具条。主导航始终在视口正中。
- 主导航就是标准胶囊切换（第 6.1 节）。
- 右侧工具条是同款描边长条，里面是主题、通知、头像三个 44px 圆形按钮。有未读公告时，铃铛右上角显示一个信号橙圆点。
- 1000px 及以下改为两行，高 112px：首行字标和工具条，次行导航，导航在自己内部横向滚动。

![顶栏窄屏](assets/design-language/topbar-mobile.webp)

## 6. 组件

### 6.1 标准胶囊切换 `SegmentedControl`

页面上凡是「几个选项选一个」的控件都用它，不要另写样式。三页中用了四次：

| 位置 | 形态 |
| --- | --- |
| 顶栏主导航 | 横排，44px，链接以 `aria-current` 标记 |
| 赛事状态筛选 | 横排，44px，按钮以 `aria-pressed` 标记，数量用等宽小字跟在后面 |
| 练习视图切换（网格 / 列表） | 横排，`size="sm"` 34px，带 16px 图标 |
| 练习题目分类 | 竖排 `keepVertical`，15px 文字、40px 行高，选中行保留胶囊底色 |

![赛事工具条](assets/design-language/games-toolbar.webp)

![练习工具条](assets/design-language/practice-toolbar.webp)

结构：外层是 1px `border-strong` 描边的胶囊长条，内边距 3px；里面是等宽网格；网格的 `::before` 是选中块。

| 状态 | 外观 |
| --- | --- |
| 选中 | 选中块底色为正文色 11% 混入 `surface-muted`，带 1px 加深描边，文字为正文色 |
| 悬停（未选中） | 底色变为 `border`，用 `box-shadow` 外扩 1px 同色描边，文字转为正文色，160ms |
| 键盘焦点 | 2px 焦点色描边，内收 2px（`outline-offset: -2px`），不压住相邻选项 |
| 切换 | 选中块平移到新位置，240ms，`--yn-ease-emphasized` |

![胶囊切换：选中「赛事」，悬停「练习」](assets/design-language/segmented-hover.webp)

上图中「赛事」是选中项，「练习」是悬停态。选项之间留 `--segment-gap`（横排 2px、竖排 4px），选中块的位移按「序号 ×（100% + 间距）」计算，所以选中、悬停、焦点三种外圈互不重叠。

题库的竖排目录采用 24px 圆角，选中块沿文字目录纵向滑动。

![练习分类](assets/design-language/practice-category.webp)

可调参数：`--segment-height`、`--segment-padding`、`--segment-font`、`--segment-gap`。最多 15 个选项。选项溢出时只在长条内部横向滚动，切换选中项时把它滚入可见区，不带动整页。

### 6.2 搜索框

赛事与练习页最左侧都是搜索框（`SearchInput`），最宽 420px。

- 44px 高的胶囊，1px `border-strong` 描边，`surface` 底，左侧放大镜图标，占位字为 `muted`。
- 悬停时底色变为 `surface-muted`。
- 聚焦时整个胶囊显示 2px 焦点色外圈（内收 1px），输入框本身不再画焦点：

![搜索框聚焦](assets/design-language/games-search-focus.webp)

- 输入后 250ms 写入地址参数 `q`，并回到第一页。

### 6.3 按钮

首页问候下方是一组胶囊按钮（`ActionLink shape="pill"`）：

![首页按钮](assets/design-language/home-actions.webp)

| 语气 | 外观 | 首页中的例子 |
| --- | --- | --- |
| `primary` | 墨色实底、反色字 | 「从上次的地方开始」、访客的「登录」，每屏最多一个 |
| `secondary` | `surface` 底、`border` 描边 | 「个人档案」「账户设置」 |

按钮高 40px，13px 600 字重，图标 16px。悬停只改底色和描边，按下缩到 0.985。

练习页的难度筛选（`DiscreteFilter`）是一个描边胶囊按钮，点开后是 14px 圆角的弹层，里面用衬线字显示当前值，下方是带刻度的滑杆：

![难度筛选](assets/design-language/practice-difficulty.webp)

### 6.4 横向卡片（首页项目卡、赛事卡）

这是列表卡片的标准形制：描边卡面，左边图块，右边文字，整张卡片是一个链接。

**首页「最近参加的项目」**

![首页项目卡结构](assets/design-language/home-project-anatomy.webp)

- 网格：图块 `clamp(64px, 22%, 104px)` + 文字。
- 高度随视口高度变化：`clamp(62px, 8.5vh, 88px)`，三张平分面板高度。
- 文字两行：衬线标题单行省略；下一行是「类型 · 状态 · 说明」，课程则是一条 3px 的章节进度条加「已完成 x / y 章」。进行中赛事的状态字用成功绿。
- 图块：首页沿用各自目录的封面。课程按同一组标签、标题和编号选择原理图，赛事沿用相同的进行状态。
- 最多 3 张；一张都没有时，「没有最近参加的项目」在面板内水平垂直居中。

**赛事中心列表**

![赛事卡结构](assets/design-language/games-card-anatomy.webp)

- 网格：海报 `clamp(112px, 18%, 208px)` + 文字 + 箭头，最小高度 128px，海报撑满卡片高度。
- 文字三行：衬线标题加状态徽章（可换行）；简介单行省略（没填时写「赛事介绍尚未填写。」）；人数与时间，各带 15px 线性图标。
- 尾部是 18px 右箭头，520px 以下隐藏，海报缩为 96px。
- 上传海报优先；缺图或加载失败时，进行中和即将开始的赛事使用对阵图，结束的赛事使用得分复盘曲线。
- 每页 10 场，分页按钮在列表下方。

**两种卡片共同的状态**

| 状态 | 外观 |
| --- | --- |
| 静止 | 1px `border` 描边、14px 圆角、`surface` 底、`overflow: hidden` |
| 指针悬停 | 描边加深并出现浅影，封面位置固定 |
| 键盘聚焦 | 描边加深，焦点环标出整张链接卡 |
| 减少动效 | 不位移、不过渡 |

![首页项目卡悬停](assets/design-language/home-project-hover.webp)

![赛事卡悬停](assets/design-language/games-card-hover.webp)

夜间主题下，卡片与方格纸分别使用深灰和蓝灰底色，图线随纸色切换为浅墨。

![首页项目卡夜间](assets/design-language/home-projects-dark.webp)

![赛事卡夜间](assets/design-language/games-cards-dark.webp)

### 6.5 有框书目卡（练习题目）

![练习书目卡](assets/design-language/practice-card-anatomy.webp)

先读题头的学科和难度，再读衬线题名与知识点，最后比较题跋上的解出人数与通过率。桌面固定三列，12 道题排为四行。宽度 ≤960px 时排两列，≤560px 时排一列。列间距与行间距均取 `clamp(14px, 1.6vw, 20px)`。

双栏时，「题目分类」标题放在两栏上方。分类框的上边线与第一排题卡、列表的起始线对齐。单栏时将分类收进结果上方的折叠目录。搜索框旁的题数随当前筛选更新。

- 题头用 44 × 44px 矿物色方印章，10px 圆角，26px 学科线描居中，主墨线保持 1.5px。右侧用暖砂表达入门与进阶，更深的暖色表达挑战与专家。最右端显示橄榄绿「已完成」或 16px 斜箭头。
- 题名下最多展示三个公开知识点。12px 文字印在暖米灰的小票签上，使用卡面的同色系中性色。`training:` 前缀属于内部课程关联，仅用于数据匹配。
- 题跋两端对齐。左侧读解出人数，右侧读通过率；没有提交记录时显示首解提示。数字取自当前题的接口记录。
- 鼠标悬停和键盘聚焦时，边框加深，卡面轻微混入 `surface-muted`，斜箭头向右上移动 2px。印章及知识点静止，减少动效时箭头也固定。

![悬停时的边框与斜箭头](assets/design-language/practice-card-hover.webp)

切换列表后，22px 学科印记随题名同行排列，横向空间留给题跋与分类。

![练习列表视图](assets/design-language/practice-list-light.webp)

![夜间书目卡](assets/design-language/practice-grid-dark.webp)

### 6.6 首页面板

首页下方两块是纸面卡片（`SurfaceCard`）：1px `border` 描边、14px 圆角、`surface` 底，内边距 `clamp(18px, 2vw, 24px)`。面板标题用 `SectionHeader`，衬线 20–26px，右侧可放一行弱色说明（「最近 50 周」）。

**学习足迹**（`HomeFootprint`）仿 GitHub 贡献图：

- 方格 11px、间距 3px、圆角 2px。每列一周（周一到周日），最后一列为本周，未到的日期隐藏。
- 上方在每月第一个周一所在列标月份，左侧标「一、三、五」，右下是「较少 … 较多」图例。字号 10–11px，`muted` 色。
- 显示的周数由面板宽度决定（8–52 周，`ResizeObserver` 测量），标题右侧的「最近 N 周」随之变化。
- 整组在面板内居中。

### 6.7 状态徽章

`StatusBadge`：24px 高的胶囊，12px 550 字重，浅底配同色系文字。三页中用到 `success`（进行中、已完成）、`info`（即将开始）、`neutral`（已结束）。

### 6.8 空状态与加载

![赛事搜索无结果](assets/design-language/games-empty.webp)

`DataState`：14px 圆角描边框，最小高 180px，内容居中。标题为衬线 18px，说明为 13px `muted`。空状态使用 56px 线描。访客练习入口使用钥匙与锁，检索无结果使用档案与放大镜，暂无记录、公告或申请使用光标与节点。加载中的区域保留三个 6px 进度圆点。文案写清发生了什么、下一步做什么：

| 页面 | 标题 | 说明 |
| --- | --- | --- |
| 赛事无结果 | 没有符合条件的赛事 | 调整关键词或状态筛选后重试。 |
| 赛事加载失败 | 赛事加载失败 | 请稍后刷新重试。 |
| 练习无结果 | 没有符合条件的题目 | 调整关键词或筛选条件后重试。 |
| 练习加载失败 | 题库加载失败 | 练习题库暂时不可用，请稍后刷新。 |
| 练习 · 未登录（接口返回 401） | 登录后查看题库 | 练习题库对已登录账户开放。登录后可以按分类和难度挑题，解题进度会计入个人练习统计。下方是墨色「登录」按钮，登录后回到原地址。 |
| 足迹加载失败 | 学习记录加载失败 | 数据暂时无法读取，请稍后重试。 |

首页某一来源加载失败时，保留已加载的项目并单独提示，不让整块消失。

### 6.9 比赛工作区

页面滚动时只固定全站导航。比赛上下文栏与正文同宽，返回赛事详情的胶囊沿用二级页样式。参赛队伍的名称、名次和得分跟在返回入口之后，右侧留给赛制模块与倒计时。首次连接及静默轮询期间保持安静，重新连接时显示「重连中」。

| 赛题工作台 | 积分榜 |
| --- | --- |
| ![赛题目录、题头方印与已解状态](assets/design-language/match-challenges.webp) | ![赛况摘要、得分趋势与积分矩阵](assets/design-language/match-scoreboard.webp) |
| ![夜间的赛题主工作卡](assets/design-language/match-challenges-dark.webp) | ![夜间的得分趋势与排名矩阵](assets/design-language/match-scoreboard-dark.webp) |

赛题页用 272px 目录和一张主工作卡承载阅读。960px 以内，目录收进「题目列表」抽屉。题头汇集方印章、分值与解题队伍数，前三血按时间横排，通知和提交历史按需打开。单 Flag 题完成后，输入位置显示已计入总分的确认信息。

积分榜依次展示赛况和本队差距、前十队得分趋势、统一排名矩阵。趋势图突出本队，表格在同一行展示总分、已解数和逐题结果。小屏只在矩阵区域横向滚动，搜索和赛区筛选始终可用。

## 7. 插图与图标

目录、引导与专题各有自己的用图方式。参考资料见 [Anthropic Research](https://www.anthropic.com/research)。横幅的一体底面与折纸、空状态的光标与圆节点，均对照本机 Claude Desktop 18.19841.1 的 Skills 和 Local MCP servers 面板。

| 层级 | 放置位置 | 视觉与动作 |
| --- | --- | --- |
| L1 · `SchematicPlate` | 课程与赛事封面、首页最近项目 | 在方格纸上排布图线、节点和标注。插图静止，上传图优先。 |
| L2 · `LineStamp` | 练习题卡、赛题题头、章节实操卡 | 44px 矿物色方印章，10px 圆角，26px 线描。密排时可用 36px 小号。 |
| L3 · `CraftedSpot` | 引导横幅、`DataState` 空态 | 当前页面路径内首次可见时播放一次，随后保持完成帧。 |
| L4 · Lucide | 导航、按钮、表单、搜索和状态 | 尺寸跟随控件，相邻文字说明操作，纯图标按钮提供可访问名称。 |

首页主视觉等专题插图保留独立叙事构图。

### 7.1 大幅图版：首页主视觉

![首页主视觉](assets/design-language/home-hero-art.webp)

只有首页有大幅插图（`HomeHeroArt`，放在 `EditorialPlate slot="home-hero"` 里，16:10）。它是一幅「年代拼贴」，讲「夺旗」这个名字的来历：

- 左半（c. 1900）是户外夺旗游戏的场地示意图，一面红旗插在接缝旁。
- 同一面旗跨过接缝，到右半（2026）旗面变成十六进制字节，下方终端读出 `yinyu{hello_ctf}`。
- 下方图注条：图版编号 PL. 0 与一句英文说明。

画法规则（零件在 `shared/art/print.tsx`）：

- 沿接缝切成左右两个年代，同一个物体跨过接缝延续，顶角标年份，不确定的年份写 `c.`。
- 加纸张颗粒、排线和孔版套色错位，像一本杂志里的图版。
- 印刷色固定（`PRINT` 常量），不随日夜主题变化；外框 `EditorialPlate` 的底色和描边随主题切换，所以夜间也不会出现白块。
- 插图里的文字只用拉丁字符，整幅图有一条中文读屏说明（「夺旗游戏的演变」）。
- 图案 id 用 `useArtId` 生成，同一页多张插图不冲突。
- 宽度：一屏布局时取 `min(40%, 52vh, 704px)`，靠右，不裁切。

赛事中心与练习题库不放大幅插图。

### 7.2 目录封面与钢笔线宽

| 日间 | 夜间 |
| --- | --- |
| ![课程目录的静态封面，日间](assets/design-language/spec-spot-light.webp) | ![课程目录的静态封面，夜间](assets/design-language/spec-spot-dark.webp) |

课程从标签与标题识别主题，无法匹配时按稳定编号选图。首页最近项目、目录和详情使用同一张封面。图版的 10 单位方格以 0.6 宽度、15% 不透明度铺底；深浅主题分别用浅墨或深墨画主线。用单一矿物色强调一个关键路径或节点，等宽字只标注图中的量与关系。

| 模板 | 图中的阅读线索 | 主题 |
| --- | --- | --- |
| `residues` | 七个余数刻度与相连的模运算路径 | 密码学、数学 |
| `requests` | 客户端与服务端之间的请求和响应 | Web、协议 |
| `bytes` | 十二格十六进制字节，框出文件签名 | 逆向、二进制 |
| `timeline` | 不同时区的轨道与对齐采样点 | 取证、日志 |
| `topology` | 子网间的路由与跳数 | 组网、开源情报 |
| `circuit` | 总线波形、引脚和逻辑门 | 硬件、信号 |
| `bracket` | 队伍沿对阵线汇入决胜节点 | 即将开始、进行中的赛事 |
| `scorecurve` | 多队得分在同一时间轴上的阶梯曲线 | 已结束赛事 |

封面里的得分曲线是示意图。赛中积分榜另外读取实际榜单数据绘制趋势图。

| 八幅原理图 · 日间 | 八幅原理图 · 夜间 |
| --- | --- |
| ![暖米方格纸上的八幅原理图](assets/design-language/schematic-gallery-light.webp) | ![深蓝灰方格纸上的八幅原理图](assets/design-language/schematic-gallery-dark.webp) |

### 7.3 练习分类的图形索引

网格题头用下表为印章选择矿物底色。日间取淡色纸面，夜间切换为同色系的深底，墨线跟随正文色。侧栏只排分类文字，题卡保留图形作为扫描线索。

| 方向 | 图形 | 色调 |
| --- | --- | --- |
| Web | 浏览器窗口，标题栏排线，`</>` | sage |
| Pwn | 叠合的两层堆块 | sand |
| Reverse | 打开的盒子 | lavender |
| Crypto | 3/4 视角挂锁，侧面排线 | peach |
| Misc | 单枚四分之三视角骰子 | sand |
| Forensics | 放大镜压在指纹上 | sky |
| Mobile | 3/4 视角手机 | peach |
| Blockchain | 三块相连的立方体 | lavender |
| Hardware | 带引脚的芯片 | sage |
| PPC | 写着花括号的纸与铅笔 | sky |
| AI | 四角星 | lavender |
| Pentest | 插头与插座 | peach |
| OSINT | 双筒望远镜 | sand |
| IR | 警灯 | sage |

`LineSpot` 也可以不带色底单独使用（尺寸由外层 CSS 决定），适合列表和说明文字旁的小图。

## 8. 动效

### 8.1 引导横幅与空状态的叙事动作

`GuidanceBanner` 把正文、行动和速写放在同一张暖灰纸面上。左侧先读题名、摘要与操作，右侧独立的线描无底板。续读横幅的章节进度跟在「继续上次学习」旁，80px 稿纸在宽度小于 640px 时隐藏。战队引导使用 84px 折纸，三个入口均支持键盘操作。

| 培训续读 · 日间 | 战队入口 · 夜间 |
| --- | --- |
| ![续读横幅](assets/design-language/training-banner-light.webp) | ![战队欢迎横幅](assets/design-language/team-entry-dark.webp) |

| 速写 | 首次可见时的动作 |
| --- | --- |
| 稿纸与笔 · 750ms | 笔尖沿第三行手写轨迹落墨，末笔完成后轻抬。揭墨遮罩与可见细线共用同一条路径。 |
| 折纸飞机 · 700ms | 从左下滑向右上，尾迹沿曲线同步展开。 |
| 光标与节点 · 740ms | 光标先轻按主节点，再显出浅墨面和两根连接线。 |
| 钥匙与锁 · 700ms | 钥匙先向锁孔推进、拧动，锁梁随后弹起。 |
| 档案与放大镜 · 720ms | 检索线显现，镜片沿弧线扫过后停在对焦点。 |

![同一路径上的落笔、行笔与收笔](assets/design-language/writing-sequence.webp)

![暂无公告时的节点与光标](assets/design-language/posts-empty-light.webp)

引导速写按「页面路径 + 插图种类」记录在当前页面会话的内存中。首次可见时正向播放一次，完成后停在最终画面。同一路径上移动指针、切换键盘焦点、更换筛选，或从其他页面返回，都沿用完成帧。查询参数不另算一次访问。刷新整个网页或另开标签页会开始新的记录。开启减少动效时，初次可见也直接显示完成帧。键盘焦点留给页面本身的操作。

### 8.2 控件反馈

![缓动曲线](assets/design-language/spec-motion.webp)

| 动效 | 时长 | 缓动 |
| --- | --- | --- |
| 胶囊选中块滑动 | 240ms | `--yn-ease-emphasized` |
| 胶囊悬停、搜索框悬停 | 160ms | ease-in-out |
| 目录卡描边与投影 | 160ms | `--yn-ease-standard` |
| 路由进入时内容淡入（0.6 → 1） | 240ms | `--yn-ease-standard` |
| 顶栏菜单展开（90% → 100%，淡入） | 160ms | — |
| 难度弹层箭头旋转 | 160ms | ease |

- 练习卡悬停只移动入口箭头，按钮按下缩至 0.985。
- 筛选、搜索、翻页时列表直接替换，不播入场动画，也不做位置重排动画，避免每次输入都抖动。
- 每个带过渡的组件都写了 `@media (prefers-reduced-motion: reduce)`，关闭过渡与位移；`globals.css` 另有全局兜底。

## 9. 响应式

### 9.1 首页的一屏布局

宽度大于 1000、高度至少 560 的横屏下，首页正好一屏：

- 页面高度为视口减顶栏，内容整体垂直居中。
- 上行左右约 7:5：左边问候、每日一言和按钮，右边主视觉。
- 下行两块面板 2:3，足迹更宽，可放下更多周。
- 字号、按钮、卡片高度和行距都随视口高度缩放；高度在 560–680 之间时再收紧一档间距。

其他尺寸纵向排列，可以滚动。

### 9.2 窄屏（390px）

| 首页 | 赛事中心 | 练习题库 |
| --- | --- | --- |
| ![首页窄屏](assets/design-language/home-mobile.webp) | ![赛事窄屏](assets/design-language/games-mobile.webp) | ![练习窄屏](assets/design-language/practice-mobile.webp) |

### 9.3 断点

| 断点 | 变化 |
| --- | --- |
| ≤1000px | 顶栏改为两行（112px）；首页取消一屏布局 |
| ≤960px | 练习分类收进可展开的文字目录，网格改为两列 |
| ≤900px | 未设 `keepVertical` 的竖排胶囊切换转为横排 |
| <640px | 续读横幅隐藏右侧稿纸 |
| ≤560px | 练习题卡改为单列 |
| ≤720px | 首页主视觉移到问候与按钮下方，问候改用窄屏字号 |
| ≤520px | 赛事卡海报缩为 96px、隐藏箭头；状态筛选占满宽度，字号 13px，内边距 6px |

规则：页面整体不能横向滚动，只有切换条可以在自身内部横向滚动。悬停样式写在 `@media (hover: hover)` 里，触屏上不会停在悬停态。

## 10. 可访问性

- 每页一个 `<h1>`。一级列表与战队引导使用视觉隐藏的标题；实体页用名称作可见标题。
- 键盘焦点统一为 2px `--yn-color-focus`。相邻选项紧挨时焦点环内收，独立控件外扩。
- 常用操作的点击区域为 44×44px。题库分类每行 40px，紧凑视图切换高 34px。
- 选中状态用 `aria-current`、`aria-pressed` 表达，样式从 ARIA 属性派生，不另设 active 类。
- 列表用带 `aria-label` 的 `<ul>`（「赛事列表」「练习题目网格」「最近参加的项目」）。
- 装饰图块和图标加 `aria-hidden`；足迹网格是 `role="img"`，读屏名称为「最近 N 周的学习足迹，共 M 天有记录」；章节进度条是 `role="progressbar"`。
- 加载中的区域用 `aria-busy` 或 `role="status"`。
- 页面最前面有「跳到主要内容」链接。

## 11. 文案

- 简体中文，句子短，只写结果。
- 只写真实数据。没有的入口不显示，加载失败如实写失败。
- 同一个数字或入口在一屏内只出现一次。
- 时间：当年日期省略年份（`11/14 10:55 - 12/14 11:17`）；剩余时间写「剩余 13 天 4 时」。
- 状态与说明用「 · 」连接。
- 不写装饰性的英文眉题。英文只出现在插图里和技术名词上（Web、Pwn、Crypto）。

## 12. 迁移其他页面时的清单

- [ ] 去掉与顶栏重复的刊头标题和模块插图，页面从内容或筛选开始，保留隐藏 `<h1>`。
- [ ] 选项切换改用 `SegmentedControl`，删掉页面自己的仿制样式。
- [ ] 搜索用 `SearchInput` 胶囊样式，放在工具条最左侧。
- [ ] 赛事与最近项目使用横卡（6.4），题库使用书目卡（6.5），紧凑视图使用细线列表。
- [ ] 封面回退使用 `SchematicPlate`，题目和实操卡使用 `LineStamp`，引导与空态使用 `CraftedSpot`，操作控件使用 Lucide。
- [ ] 标题用衬线 400，界面文字用无衬线，计数用等宽。
- [ ] 颜色只用语义 Token，信号橙只用于点睛。
- [ ] 检查日夜主题，以及 390、1366、1920、2560 宽度。
- [ ] 检查键盘焦点、减少动效。
- [ ] 删除重复信息和英文眉题。
- [ ] 运行 `pnpm build` 与 `git diff --check`，没跑通的检查写进任务记录。

## 13. 已知问题

- 赛事和练习页各写了一份 `.srOnly`，后续迁移更多页面时应提到共享层。
- `ModulePageArt` 中赛事与练习的模块插图已没有页面使用，可以清理。
- `--yn-font-display` 与 `--yn-font-hand` 目前只是无衬线与衬线的别名。
