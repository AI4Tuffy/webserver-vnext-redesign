# YINYU 课程版后端与 MySQL 架构说明

本分支（`codex/course-project`）面向《Web 应用开发》课程结业报告与答辩演示：
- 前端保留完整学员端功能：**首页（个人足迹与最近项目）、赛事中心（赛题卷宗与实时积分榜）、自主练习、培训课程、战队协作、平台公告、登录注册与账户设置**；隐藏后台管理与课程教师编辑入口。
- 后端位于 [backend/](../backend/)，采用 **Node.js + Express 5 + MySQL 8（`mysql2`）** 实现真实业务接口与数据持久化。

## 一、三层系统架构

```mermaid
flowchart LR
  Browser["浏览器（React 19 + TypeScript + Vite）"]
  Webserver["Web 接入层 :3000<br/>Express 静态托管 / CSP nonce / 同源反向代理"]
  Backend["业务后端层 :8080<br/>Express 5 RESTful API / 会话认证 / 事务判题"]
  MySQL[("数据持久层 :3306<br/>MySQL 8.4（InnoDB / utf8mb4 / 20 张表）")]

  Browser -->|"HTTPS/HTTP 同源访问"| Webserver
  Webserver -->|"静态资源 build/"| Browser
  Webserver -->|"/api/* /assets/* /healthz"| Backend
  Backend -->|"mysql2 参数化查询与事务"| MySQL
```

## 二、数据库 ER 图（核心实体关系）

```mermaid
erDiagram
  users ||--o{ user_sessions : "拥有会话"
  users ||--o{ api_tokens : "签发令牌"
  users ||--o{ team_members : "加入"
  teams ||--o{ team_members : "包含成员"
  users ||--o{ team_join_requests : "提交入队申请"
  teams ||--o{ team_join_requests : "审核申请"

  games ||--o{ game_participations : "接受报名"
  teams ||--o{ game_participations : "代表参赛"
  games ||--o{ game_challenges : "包含赛题"
  games ||--o{ game_notices : "发布赛内播报"

  users ||--o{ submissions : "提交判题"
  games ||--o{ submissions : "赛事提交"
  game_challenges ||--o{ submissions : "赛题判题"
  exercises ||--o{ submissions : "练习/实操判题"

  courses ||--o{ course_chapters : "包含章节"
  courses ||--o{ course_resources : "配套资源"
  courses ||--o{ course_enrollments : "选课记录"
  users ||--o{ course_enrollments : "报名课程"
  course_chapters ||--o{ chapter_progress : "阅读进度"
  users ||--o{ chapter_progress : "记录进度"
  course_chapters ||--o{ course_challenges : "关联实操题"
  exercises ||--o{ course_challenges : "复用题库"
  users ||--o{ training_checkins : "每日签到"
```

完整建表语句与索引设计见 [backend/sql/schema.sql](../backend/sql/schema.sql)，初始种子数据见 [backend/sql/seed.sql](../backend/sql/seed.sql)。

## 三、启动方式

### 方式 1：Docker Compose 一键启动三层全栈（推荐）

```bash
docker compose up --build -d
```

启动完成后访问 `http://127.0.0.1:3000`：
- `mysql` 自动执行 `01-schema.sql` 与 `02-seed.sql` 初始化 20 张表及初始数据；
- `backend` 监听 `8080` 并暴露 `/healthz`；
- `webserver` 监听 `3000` 托管前端并同源代理 `/api/*` 至 `backend:8080`。

### 方式 2：本地开发模式（Docker 只起 MySQL，或直连本机 MySQL）

1. 启动 MySQL（使用 Docker 起数据库，或在本机 MySQL 中导入 `backend/sql/schema.sql` 与 `backend/sql/seed.sql`）：
   ```bash
   docker compose up -d mysql
   ```
2. 启动 Express 业务后端：
   ```bash
   cd backend
   cp .env.example .env
   npm install
   npm start
   ```
3. 启动前端开发服务器（仓库根目录）：
   ```bash
   cp .env.example .env
   # 确认 .env 中 BACKEND_URL=http://127.0.0.1:8080
   pnpm install
   pnpm dev
   ```
   访问 `http://localhost:63000`（或构建后 `pnpm start` 访问 `http://127.0.0.1:3000`）。

## 四、答辩演示账户与 Flag 答案速查

### 预置账户（也可在登录页直接注册新用户）
| 用户名 | 密码 | 所属战队 | 角色说明 |
| --- | --- | --- | --- |
| `yinyu-demo` | `yinyu-demo` | 墨线工作台（队长） | 主演示账号，已报名课程与演练赛，队内含 1 条待审批入队申请 |
| `lin-yan` | `student123` | 墨线工作台（队员） | 同队队友账号 |
| `chen-xi` | `student123` | 纸面研究社（队长） | 积分榜第 1 名战队队长 |
| `zhou-ming` | `student123` | 黄铜字模（队长） | 积分榜第 2 名战队队长 |
| `wu-qing` | `student123` | 星图安全社（队长） | 已向墨线工作台发送入队申请 |

- 战队邀请码示例：`INK-BENCH-2026`（墨线工作台）、`ATLAS-SEC-2026`（星图安全社）。

### 赛事《YINYU 解题手账 · 校内演练赛》真实 Flag
| 题号 | 赛题名称 | 方向 | Flag 答案 |
| --- | --- | --- | --- |
| 1 | 01 · 第一枚书签 | Misc | `yinyu{bookmark}` |
| 2 | 02 · 纸上的移位 | Crypto | `yinyu{paper}` |
| 3 | 03 · 路由明信片（含 CSV 附件） | Web | `yinyu{ink}` |
| 4 | 04 · 像素档案 | Forensics | `yinyu{png}` |
| 5 | 05 · 倒着读的标签 | Reverse | `yinyu{stencil}` |
| 6 | 06 · 字节顺序 | Pwn | `yinyu{1234}` |
| 7 | 07 · 虚构书展 | OSINT | `yinyu{amber}` |

### 自主练习题库真实 Flag
| 题号 | 题目名称 | Flag 答案 |
| --- | --- | --- |
| 1 | 方格纸上的三组数 | `yinyu{d69}` |
| 2 | 路由明信片 | `yinyu{ink}` |
| 3 | 纸上的移位 | `yinyu{paper}` |
| 4 | 像素档案 | `yinyu{png}` |
| 5 | 倒着读的展签 | `yinyu{stencil}` |
| 6 | 便携记录器的字节序 | `yinyu{12345678}` |
| 7 | 图书索引的最短路径 | `yinyu{6}` |
| 8 | 一位抄写误差 | `yinyu{0011}` |
| 10 | 纸带的采样率（同时关联课程 1 实操） | `250` |
| 11 | 屏幕上的刻度尺 | `120` |
| 12 | 标注员的复核表 | `80` |
| 13 | 跨时区的三张回执 | `BCA` |
