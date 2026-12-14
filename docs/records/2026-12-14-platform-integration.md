# 原平台联调与管理端改造评估

## 范围与结论

新前端可通过已有 Web 服务接入主站。在本机独立运行，保留原站和演示站。此次连接的是现有业务环境，操作会影响真实数据。验证仅涉及平台登录、浏览、实时日志连接和退出。未更改部署、虚拟机、业务配置或数据，未发布新前端。

前端基线为 `c1def6f`。[从提取版本到原仓库 2d970cb4 的差异](https://github.com/Y3X1L2/newGZCTF/compare/2d1d236f5eabb7d69eef1fd4ee77861ec51ce260...2d970cb43381bf5d4ce6d3a1b4f7696009442a2b)有 8 个提交、13 个文件。主要涉及培训进度、课程详情和容器端口映射，唯一变动的控制器是培训课程，路由声明未变。源码比较不能证明线上所有组件与仓库主线版本相同。

## 本地复现

两个终端都在前端仓库所在环境运行。第一个终端把主控本机的业务端口转到本地回环地址。将命令中的用户和主控地址替换为实际值，首次连接时核对主机指纹。

```sh
ssh -N -o ExitOnForwardFailure=yes -o ServerAliveInterval=45 \
  -L 127.0.0.1:18080:127.0.0.1:8080 'SSH用户@主控地址'
```

第二个终端在仓库根目录启动已构建的前端。首次运行或前端有改动时先执行 `pnpm build`。构建会更新带哈希的文件名，重建后需重新启动 Web 服务以加载新入口。

```sh
HOST=127.0.0.1 PORT=3000 BACKEND_URL=http://127.0.0.1:18080 pnpm start
```

- [联调站](http://localhost:3000/)使用平台账户。[直接登录管理工作台](http://localhost:3000/account/login?returnUrl=%2Fadmin%2Fdashboard)可在登录后返回管理页。
- [演示站](http://127.0.0.1:5189/)仍用 `pnpm dev:demo`。两站分别使用 `localhost` 和 `127.0.0.1`，避免同一主机不同端口共享 Cookie。演示脚本会加载种子数据，不用于业务验收。
- 结束联调时依次停止本地 Web 服务和 SSH 隧道。没有对外开放监听端口。联调站没有禁用写入，测试编辑、上传、开机和删除应使用隔离环境。

## 验证结果

- 主控、两个 Worker 和镜像服务器在 PVE 中均处于运行状态。应用报告三个在线且可调度的节点，其中包括主控。虚拟机运行状态与调度节点状态应分开展示。
- Chromium 验证了访客访问、超级管理员登录、刷新保留会话、退出后账户接口返回 401。已浏览首页、赛事、练习、培训、战队、公告，抽查赛事、练习和课程详情。
- 逐项打开 14 个管理入口，验证赛事信息深链接和日志 SignalR 实时连接。未执行管理写入、学员提交、实例生命周期或 TeamLab 控制台操作，未验证普通管理员、教师与学员的实际授权差异。
- `/web-healthz` 和 `/api/config` 均为 200。后者可用于检查业务接口是否连通。业务端口的 `/healthz` 为 404，符合[独立监控端口的路由约束](https://github.com/Y3X1L2/newGZCTF/blob/2d970cb43381bf5d4ce6d3a1b4f7696009442a2b/src/GZCTF/Extensions/Startup/TelemetryExtension.cs#L114-L120)。未验证监控端口或全部依赖项的健康状态。

## 改造建议

### 先保证搜索和权限表达准确

| 已确认的行为 | 改造和验收要点 |
| --- | --- |
| [赛事接口](https://github.com/Y3X1L2/newGZCTF/blob/2d970cb43381bf5d4ce6d3a1b4f7696009442a2b/src/GZCTF/Controllers/EditController.cs#L207-L213)只接收分页参数。[前端](../../src/vnext/features/admin/games/AdminGamesPage.tsx)在当前 30 条里筛选，分页总数仍指向全部比赛。 | 后端先按关键词、赛制和状态筛选，再计算总数和分页。用仅第二页有匹配项的样本验证搜索。 |
| [战队搜索](https://github.com/Y3X1L2/newGZCTF/blob/2d970cb43381bf5d4ce6d3a1b4f7696009442a2b/src/GZCTF/Repositories/TeamRepository.cs#L63-L71)最多取 30 条，[前端](../../src/vnext/features/admin/api/commonAdminApi.ts)将结果作为单页。 | 在原列表接口增加可选关键词和匹配总数。旧搜索保留兼容，验证超过 30 条时能访问下一页。 |
| 访客访问培训目录时 401 被显示成加载失败。直接打开管理入口时未登录和无权访问共用一条提示。 | 前端区分 401、403 和服务故障。登录后返回原路径及查询条件。 |

### 再减少重复读取

- [环境模板](../../src/vnext/features/admin/images/useAdminImages.ts)每批读 100 条，运行概览和模板页都会读取全部分页。本次冷启动概览观察到 7 次模板列表请求。[后端现有接口](https://github.com/Y3X1L2/newGZCTF/blob/2d970cb43381bf5d4ce6d3a1b4f7696009442a2b/src/GZCTF/Controllers/ImageTemplateController.cs#L116-L157)已支持按名称、类型、系统筛选。补充状态、检索范围和按权限统计后，列表按需取页，概览只取汇总，题目编辑器按需搜索。
- [培训目录](https://github.com/Y3X1L2/newGZCTF/blob/2d970cb43381bf5d4ce6d3a1b4f7696009442a2b/src/GZCTF/Controllers/TrainingCourseController.cs#L562-L595)复用了[详情查询和权限方法](https://github.com/Y3X1L2/newGZCTF/blob/2d970cb43381bf5d4ce6d3a1b4f7696009442a2b/src/GZCTF/Controllers/TrainingCourseController.cs#L36-L80)。目录加载成员、章节、资源和题目关联，非管理员还可能逐课查询多次权限。改为摘要投影并批量计算当前用户权限。使用教师、学员账户比较查询数和返回字段，管理员有短路逻辑，单用管理员无法衡量影响。此次未压测。
- [部署队列](../../src/vnext/features/admin/api/deploymentQueueAdminApi.ts)首次访问先请求旧接口，实测返回 200 HTML，随后自动切换到有效的 [deployment-queue](https://github.com/Y3X1L2/newGZCTF/blob/2d970cb43381bf5d4ce6d3a1b4f7696009442a2b/src/GZCTF/Controllers/DeploymentQueueController.cs#L13-L31)。优先使用现行接口，保留旧版本兼容。后端应将未知 API 排除在 [SPA 回退](https://github.com/Y3X1L2/newGZCTF/blob/2d970cb43381bf5d4ce6d3a1b4f7696009442a2b/src/GZCTF/Extensions/HandlerExtension.cs#L185-L237)之外，返回明确的 404。

### 独立管理入口与切换

建议保留同域 `/admin` 和现有深链接，将管理路由从 `PlatformShell` 中移出。顶部留工作台、返回前台、主题和账户，左侧复用管理导航，移动端保留抽屉。复用原登录和权限检查，保留键盘跳转主内容、滚动复位和切换编辑对象时的状态重置。教师的课程编辑仍从培训区进入，独立控制台保留全屏路由。

后续在隔离环境补齐角色、写入和回滚验证。可利用原项目已有的 [FrontendBuildMode](https://github.com/Y3X1L2/newGZCTF/blob/2d970cb43381bf5d4ce6d3a1b4f7696009442a2b/src/GZCTF/GZCTF.csproj#L165-L194) 分离发布，先并行运行两版，验证网关、附件、登录和实时连接后再切换。由后端 CI 导出版本匹配的内部 OpenAPI 供前端检查，生产业务端口的内部定义当前返回 404。
