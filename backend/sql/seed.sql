-- YINYU 安全综合演练平台（课程版）初始种子数据
-- 使用 INSERT IGNORE 保证重复执行幂等，时间戳基于当前系统时间动态生成，确保演练赛长期处于进行中。

USE `yinyu_course`;

SET NAMES utf8mb4;
SET @now_ms := UNIX_TIMESTAMP() * 1000;
SET @day_ms := 86400000;
SET @hour_ms := 3600000;

-- 1. 初始用户（yinyu-demo 密码：yinyu-demo；其余学员密码：student123）
INSERT IGNORE INTO `users`
  (`id`, `user_name`, `email`, `password_hash`, `role`, `bio`, `phone`, `real_name`, `std_number`, `avatar_url`, `created_at`, `updated_at`)
VALUES
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu-demo', 'yinyu-demo@csu.edu.example',
   'scrypt$a1b2c3d4e5f60718293a4b5c6d7e8f90$15caab4cf76694ebe2eb93c8e738a7f75bba2d9f8c60e49dc2e639d9d7fadd64d89f9a4981f213ce85f4ae8eae2ae1656fe7470966d00bd2e040f18e87808c7f',
   'User', '网络空间安全学院 · 解题手账课程演示账户', '13800001001', '林墨', '2023080101', NULL,
   @now_ms - 180 * @day_ms, @now_ms - 1 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a2', 'lin-yan', 'lin-yan@csu.edu.example',
   'scrypt$b2c3d4e5f60718293a4b5c6d7e8f90a1$ffc54e932c7eaf594afeacd6a0c392d5092e4d5282730bb6fbaab9ab217fc1b9e2f316b43ed278999a6c02c72984ae4ffb7828325571184a70177a2c826ead2a',
   'User', 'Web 与密码学方向练习生', '13800001002', '林言', '2023080102', NULL,
   @now_ms - 150 * @day_ms, @now_ms - 2 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a3', 'chen-xi', 'chen-xi@csu.edu.example',
   'scrypt$c3d4e5f60718293a4b5c6d7e8f90a1b2$2c02cafbda979f01703bcf1a83cf8d5f7e9915cb8d498ae649f8e7176b59e03cc6f15813a60c94f0552b391b732d32e41ecf91b4b567881c0c5524237e0a591f',
   'User', '纸面研究社队长 · 取证与逆向', NULL, '陈希', '2023080103', NULL,
   @now_ms - 140 * @day_ms, @now_ms - 3 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a4', 'zhou-ming', 'zhou-ming@csu.edu.example',
   'scrypt$d4e5f60718293a4b5c6d7e8f90a1b2c3$5fe890fcee4dfaaf5fac8654aee79be8b55650ebde0263614c343bdcb35dc520985e997a67e5951d199713528f5d9b51649c3e595c7da757d92c3bd963a57199',
   'User', '黄铜字模队长 · 二进制与杂项', NULL, '周明', '2023080104', NULL,
   @now_ms - 120 * @day_ms, @now_ms - 4 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a5', 'wu-qing', 'wu-qing@csu.edu.example',
   'scrypt$e5f60718293a4b5c6d7e8f90a1b2c3d4$1746c3153be2c4a2fff7ae6b5f8a794e3d25d8c6e02dd3d1fe58893b92da220682f3ff8fe6a6cc59728d5ef26347719f357088458b7132698d6bcea60513d896',
   'User', '星图安全社 · 正在学习 Web 安全', NULL, '吴晴', '2023080105', NULL,
   @now_ms - 90 * @day_ms, @now_ms - 1 * @day_ms);

-- 2. 初始战队与成员
INSERT IGNORE INTO `teams`
  (`id`, `name`, `bio`, `avatar_url`, `invite_token`, `locked`, `created_at`, `updated_at`)
VALUES
  (1, '墨线工作台', '专注协议分析、日志取证与 Web 攻防复盘的小组工作台。', NULL, 'INK-BENCH-2026', 0, @now_ms - 60 * @day_ms, @now_ms - 2 * @day_ms),
  (2, '纸面研究社', '重视纸笔推导与复现笔记的安全研究小队。', NULL, 'PAPER-LAB-2026', 0, @now_ms - 55 * @day_ms, @now_ms - 2 * @day_ms),
  (3, '黄铜字模', '专注密码学、逆向与底层字节序分析。', NULL, 'BRASS-TYPE-2026', 0, @now_ms - 50 * @day_ms, @now_ms - 2 * @day_ms),
  (4, '星图安全社', '面向新生的综合练习与竞赛互助战队。', NULL, 'ATLAS-SEC-2026', 0, @now_ms - 40 * @day_ms, @now_ms - 2 * @day_ms);

INSERT IGNORE INTO `team_members` (`team_id`, `user_id`, `is_captain`, `joined_at`) VALUES
  (1, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 1, @now_ms - 60 * @day_ms),
  (1, 'd3a0f1e2-0000-4000-8000-00000000d0a2', 0, @now_ms - 58 * @day_ms),
  (2, 'd3a0f1e2-0000-4000-8000-00000000d0a3', 1, @now_ms - 55 * @day_ms),
  (3, 'd3a0f1e2-0000-4000-8000-00000000d0a4', 1, @now_ms - 50 * @day_ms),
  (4, 'd3a0f1e2-0000-4000-8000-00000000d0a5', 1, @now_ms - 40 * @day_ms);

-- 预置一条待审批的入队申请，方便演示队长审批流程
INSERT IGNORE INTO `team_join_requests`
  (`id`, `team_id`, `user_id`, `message`, `status`, `created_at`, `reviewed_at`)
VALUES
  (1, 1, 'd3a0f1e2-0000-4000-8000-00000000d0a5', '你好，我熟悉 Web 与日志取证，希望加入墨线工作台一起参加演练赛。', 'Pending', @now_ms - 6 * @hour_ms, NULL);

-- 3. 初始赛事（1 场进行中 + 1 场待开赛可报名）
INSERT IGNORE INTO `games`
  (`id`, `title`, `summary`, `content`, `poster_url`, `game_type`, `team_member_limit`, `practice_mode`, `invite_code`, `writeup_required`, `hidden`, `start_at`, `end_at`, `created_at`)
VALUES
  (1, 'YINYU 解题手账 · 校内演练赛',
   '面向网络空间安全学院的综合解题演练赛，覆盖 Misc、Web、Crypto、Forensics、Reverse、Pwn 与 OSINT 七大方向。',
   '## 赛事说明\n\n本场演练赛采用标准 Jeopardy 解题模式，所有赛题均配备可验证的静态 Flag 与配套 CSV/文本材料。\n\n### 计分与奖励\n- 赛题提交实时判题并持久化至 MySQL 数据库。\n- 每道题目按解题先后记录 **一血 / 二血 / 三血**（分别额外奖励 5% / 3% / 1% 积分）。\n- 严禁共享 Flag 或暴力爆破接口。',
   NULL, 'Jeopardy', 4, 0, NULL, 0, 0,
   @now_ms - 7 * @day_ms, @now_ms + 30 * @day_ms, @now_ms - 14 * @day_ms),
  (2, 'YINYU 冬季攻防新人热身赛',
   '面向本学期 Web 应用开发与安全入门同学的热身赛，支持战队自由报名与开放练习。',
   '## 赛事说明\n\n热身赛将在开赛后开放基础 Web、编码与取证题目，欢迎各战队提前完成报名准备。',
   NULL, 'Jeopardy', 4, 0, NULL, 0, 0,
   @now_ms + 5 * @day_ms, @now_ms + 25 * @day_ms, @now_ms - 3 * @day_ms);

INSERT IGNORE INTO `game_participations` (`id`, `game_id`, `team_id`, `status`, `joined_at`) VALUES
  (1, 1, 1, 'Accepted', @now_ms - 8 * @day_ms),
  (2, 1, 2, 'Accepted', @now_ms - 8 * @day_ms),
  (3, 1, 3, 'Accepted', @now_ms - 8 * @day_ms),
  (4, 1, 4, 'Accepted', @now_ms - 7 * @day_ms),
  (5, 2, 2, 'Accepted', @now_ms - 2 * @day_ms);

-- 4. 赛题（含真实可解 Flag）
INSERT IGNORE INTO `game_challenges`
  (`id`, `game_id`, `title`, `category`, `challenge_type`, `score`, `content`, `hints_json`, `attachment_file`, `flag_answer`, `is_enabled`, `sort_order`)
VALUES
  (1, 1, '01 · 第一枚书签', 'Misc', 'StaticAttachment', 100,
   '## 书签背面\n\n书签背面印着英文单词 **BOOKMARK**。把它改成小写，再放进题面的统一答案格式。\n\n答案格式为 `yinyu{<答案>}`。',
   JSON_ARRAY('全部转为小写英文字母即可。'), NULL, 'yinyu{bookmark}', 1, 1),
  (2, 1, '02 · 纸上的移位', 'Crypto', 'StaticAttachment', 200,
   '## 移动三个字母\n\n笔记上记着 `SDSHU`。把每个字母往字母表前移 3 位，得到一个英文单词。\n\n答案格式为 `yinyu{<答案>}`。',
   JSON_ARRAY('经典凯撒移位（Caesar Cipher），偏移量为 3，结果用小写。'), NULL, 'yinyu{paper}', 1, 2),
  (3, 1, '03 · 路由明信片', 'Web', 'StaticAttachment', 250,
   '## 拆开网址\n\n下载明信片目录，找到编号 `03` 的地址。只读取查询参数 `color` 的值，无需打开网址。\n\n答案格式为 `yinyu{<答案>}`。',
   JSON_ARRAY('先在 CSV 里按编号定位这一行。查询串从问号开始，在井号前结束，各项用 & 分隔。'), 'route-postcards.csv', 'yinyu{ink}', 1, 3),
  (4, 1, '04 · 像素档案', 'Forensics', 'StaticAttachment', 350,
   '## 识别文件签名\n\n一份导出的文件以 `89 50 4E 47 0D 0A 1A 0A` 开头。根据文件签名写出常用扩展名，去掉前导点。\n\n答案格式为 `yinyu{<答案>}`。',
   JSON_ARRAY('观察中间三个 ASCII 字节 50 4E 47 对应的字母。'), NULL, 'yinyu{png}', 1, 4),
  (5, 1, '05 · 倒着读的标签', 'Reverse', 'StaticAttachment', 450,
   '## 翻转标签\n\n工作台上的标签显示 `licnets`。把字符顺序倒过来，写出原始英文单词。\n\n答案格式为 `yinyu{<答案>}`。',
   JSON_ARRAY('从最后一个字符往前逐字拼接。'), NULL, 'yinyu{stencil}', 1, 5),
  (6, 1, '06 · 字节顺序', 'Pwn', 'StaticAttachment', 550,
   '## 读一组字节\n\n一个 16 位无符号整数以小端顺序保存为 `34 12`。依通常书写顺序给出它的四位十六进制值。\n\n答案格式为 `yinyu{<答案>}`，省略 0x。',
   JSON_ARRAY('小端序中低位字节在前、高位字节在后。'), NULL, 'yinyu{1234}', 1, 6),
  (7, 1, '07 · 虚构书展', 'OSINT', 'StaticAttachment', 650,
   '## 核对公开展签\n\n本题所有线索都是虚构的。展览目录记录：雾蓝展厅编号 C4，琥珀展厅编号 B7，银灰展厅编号 A2。查找 B7 的英文颜色名。\n\n答案格式为 `yinyu{<答案>}`。',
   JSON_ARRAY('琥珀对应的常见英文单词（全小写）。'), NULL, 'yinyu{amber}', 1, 7);

-- 赛内初始播报
INSERT IGNORE INTO `game_notices` (`id`, `game_id`, `notice_type`, `values_json`, `created_at`) VALUES
  (1, 1, 'Normal', JSON_ARRAY('欢迎参加 YINYU 解题手账校内演练赛，请合理安排答题节奏。'), @now_ms - 6 * @day_ms),
  (2, 1, 'FirstBlood', JSON_ARRAY('纸面研究社', '01 · 第一枚书签'), @now_ms - 5 * @day_ms + 1 * @hour_ms),
  (3, 1, 'FirstBlood', JSON_ARRAY('纸面研究社', '02 · 纸上的移位'), @now_ms - 4 * @day_ms + 2 * @hour_ms),
  (4, 1, 'FirstBlood', JSON_ARRAY('纸面研究社', '03 · 路由明信片'), @now_ms - 3 * @day_ms + 3 * @hour_ms);

-- 5. 自主练习题库（12 道真实可解题目）
INSERT IGNORE INTO `exercises`
  (`id`, `title`, `category`, `difficulty`, `challenge_type`, `credit`, `tags_json`, `content`, `hints_json`, `attachment_file`, `flag_answer`, `is_enabled`, `base_accepted_count`, `base_submission_count`, `created_at`)
VALUES
  (1, '方格纸上的三组数', 'Misc', 'Baby', 'StaticAttachment', 0,
   JSON_ARRAY('进制转换', '数位分组'),
   '把二进制数 `1101 0110 1001` 按四位一组转为十六进制（大写或小写均可）。提交格式：`yinyu{<答案>}`。',
   JSON_ARRAY('1101=D，0110=6，1001=9。'), NULL, 'yinyu{d69}', 1, 221, 234, @now_ms - 90 * @day_ms),
  (2, '路由明信片', 'Web', 'Trivial', 'StaticAttachment', 0,
   JSON_ARRAY('查询参数', '网址解析'),
   '从地址 `https://example.invalid/notebook?color=ink&sheet=3` 读取 `color` 的值。提交格式：`yinyu{<答案>}`。',
   JSON_ARRAY('查询参数位于 ? 之后，以键值对形式出现。'), NULL, 'yinyu{ink}', 1, 185, 203, @now_ms - 88 * @day_ms),
  (3, '纸上的移位', 'Crypto', 'Easy', 'StaticAttachment', 0,
   JSON_ARRAY('移位密码', '字母表'),
   '笔记写着 `SDSHU`。把字母各向前移三位，提交格式：`yinyu{<答案>}`。',
   JSON_ARRAY('S→P，D→A，H→E，U→R。'), NULL, 'yinyu{paper}', 1, 134, 183, @now_ms - 86 * @day_ms),
  (4, '像素档案', 'Forensics', 'Normal', 'StaticAttachment', 0,
   JSON_ARRAY('文件签名', '格式识别'),
   '文件头是 `89 50 4E 47 0D 0A 1A 0A`。识别格式并提交 `yinyu{<答案>}`。',
   JSON_ARRAY('常见无损位图格式。'), NULL, 'yinyu{png}', 1, 103, 165, @now_ms - 84 * @day_ms),
  (5, '倒着读的展签', 'Reverse', 'Medium', 'StaticAttachment', 0,
   JSON_ARRAY('字符串', '逆序还原'),
   '一张示例展签将每段字符倒序存储：`nets`、`lic`。逐段复原后保持原始段序拼接。提交格式：`yinyu{<答案>}`。',
   JSON_ARRAY('第一段复原为 sten，第二段复原为 cil。'), NULL, 'yinyu{stencil}', 1, 76, 142, @now_ms - 82 * @day_ms),
  (6, '便携记录器的字节序', 'Hardware', 'Hard', 'StaticAttachment', 0,
   JSON_ARRAY('字节序', '整数表示'),
   '记录器的四字节无符号整数以小端顺序写成 `78 56 34 12`。按高位到低位写出八个十六进制字符，格式 `yinyu{<答案>}`。',
   JSON_ARRAY('按字节逆序排列即可。'), NULL, 'yinyu{12345678}', 1, 39, 108, @now_ms - 80 * @day_ms),
  (7, '图书索引的最短路径', 'PPC', 'Expert', 'StaticAttachment', 0,
   JSON_ARRAY('图搜索', '最短路径'),
   '无向图边的权重：A–B 7，A–C 2，B–C 2，B–D 2，C–D 8，C–E 1，D–E 6。求 A 到 D 的最短路径长度，格式 `yinyu{<答案>}`。',
   JSON_ARRAY('尝试路径 A→C→B→D。'), NULL, 'yinyu{6}', 1, 15, 91, @now_ms - 78 * @day_ms),
  (8, '一位抄写误差', 'Crypto', 'Insane', 'StaticAttachment', 0,
   JSON_ARRAY('纠错码', '奇偶校验'),
   '七位 Hamming(7,4) 偶校验，位序从左到右，校验位在 1、2、4，收到 `1100011`。若至多一位出错，纠正后按 3、5、6、7 提取数据。提交格式 `yinyu{<答案>}`。',
   JSON_ARRAY('计算三组偶校验位，定位出错位置为第 2 位。'), NULL, 'yinyu{0011}', 1, 5, 83, @now_ms - 76 * @day_ms),
  (10, '纸带的采样率', 'Misc', 'Baby', 'StaticAttachment', 0,
   JSON_ARRAY('采样间隔', '时间序列', 'training:1'),
   '下载采样记录原表，利用相邻时间戳计算每秒采样次数。提交十进制整数，不填单位。可抽查末尾两行，验证时间步长是否一致。',
   JSON_ARRAY('相邻两行间隔 4 ms，1000 / 4 即为每秒采样率。'), 'sample-trace-4ms.csv', '250', 1, 65, 80, @now_ms - 70 * @day_ms),
  (11, '屏幕上的刻度尺', 'Mobile', 'Easy', 'StaticAttachment', 0,
   JSON_ARRAY('像素密度', '单位换算'),
   '设计稿中的标尺长 48 个逻辑像素，终端按每个逻辑像素对应 2.5 个物理像素绘制。导出的截图没有缩放。求标尺在截图中的像素长度，提交十进制整数。',
   JSON_ARRAY('直接计算 48 × 2.5。'), NULL, '120', 1, 88, 108, @now_ms - 68 * @day_ms),
  (12, '标注员的复核表', 'AI', 'Hard', 'StaticAttachment', 0,
   JSON_ARRAY('混淆矩阵', '分类评估'),
   '一次二分类实验记录了 36 个真阳性、4 个假阳性、14 个假阴性。按 `F1 = 2 × 真阳性 / (2 × 真阳性 + 假阳性 + 假阴性)` 计算并提交整数百分数，不写百分号。',
   JSON_ARRAY('分子为 72，分母为 90。'), NULL, '80', 1, 32, 88, @now_ms - 66 * @day_ms),
  (13, '跨时区的三张回执', 'IR', 'Normal', 'StaticAttachment', 0,
   JSON_ARRAY('日志排序', '时区换算'),
   '在同一天的模拟值班日志里，回执 A 是 17:04（UTC+8），B 是 08:57（UTC），C 是 10:02（UTC+1）。把时刻换算到同一时区，按从早到晚提交三个回执字母。',
   JSON_ARRAY('统一换算到 UTC：A=09:04，B=08:57，C=09:02。'), NULL, 'BCA', 1, 14, 21, @now_ms - 64 * @day_ms);

-- 6. 初始提交与解题记录（驱动积分榜、时间轴和学习足迹）
INSERT IGNORE INTO `submissions`
  (`id`, `source_type`, `game_id`, `team_id`, `challenge_id`, `exercise_id`, `course_id`, `user_id`, `submitted_flag`, `answer_result`, `blood_type`, `awarded_score`, `submitted_at`)
VALUES
  -- 纸面研究社（Team 2）解出 1, 2, 3, 4 题
  (1, 'Game', 1, 2, 1, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a3', 'yinyu{bookmark}', 'Accepted', 'FirstBlood', 105, @now_ms - 5 * @day_ms + 1 * @hour_ms),
  (2, 'Game', 1, 2, 2, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a3', 'yinyu{paper}', 'Accepted', 'FirstBlood', 210, @now_ms - 4 * @day_ms + 2 * @hour_ms),
  (3, 'Game', 1, 2, 3, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a3', 'yinyu{ink}', 'Accepted', 'FirstBlood', 263, @now_ms - 3 * @day_ms + 3 * @hour_ms),
  (4, 'Game', 1, 2, 4, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a3', 'yinyu{png}', 'Accepted', 'FirstBlood', 368, @now_ms - 2 * @day_ms + 2 * @hour_ms),
  -- 黄铜字模（Team 3）解出 1, 2, 4 题
  (5, 'Game', 1, 3, 1, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a4', 'yinyu{bookmark}', 'Accepted', 'SecondBlood', 103, @now_ms - 5 * @day_ms + 4 * @hour_ms),
  (6, 'Game', 1, 3, 2, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a4', 'yinyu{paper}', 'Accepted', 'SecondBlood', 206, @now_ms - 3 * @day_ms + 5 * @hour_ms),
  (7, 'Game', 1, 3, 4, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a4', 'yinyu{png}', 'Accepted', 'SecondBlood', 361, @now_ms - 1 * @day_ms + 3 * @hour_ms),
  -- 墨线工作台（Team 1，当前演示账户所在队）已解出 1, 2 题，留 3-7 题现场演示提交与排名反超
  (8, 'Game', 1, 1, 1, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{bookmark}', 'Accepted', 'ThirdBlood', 101, @now_ms - 4 * @day_ms + 6 * @hour_ms),
  (9, 'Game', 1, 1, 2, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a2', 'yinyu{paper}', 'Accepted', 'ThirdBlood', 202, @now_ms - 2 * @day_ms + 4 * @hour_ms),
  -- 星图安全社（Team 4）解出 1 题
  (10, 'Game', 1, 4, 1, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a5', 'yinyu{bookmark}', 'Accepted', 'Normal', 100, @now_ms - 3 * @day_ms + 1 * @hour_ms),
  -- 演示账户在自主练习的初始提交记录
  (11, 'Exercise', NULL, NULL, NULL, 2, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{ink}', 'Accepted', 'Normal', 0, @now_ms - 12 * @day_ms),
  (12, 'Exercise', NULL, NULL, NULL, 4, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{jpg}', 'WrongAnswer', 'Normal', 0, @now_ms - 9 * @day_ms),
  (13, 'Exercise', NULL, NULL, NULL, 4, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{png}', 'Accepted', 'Normal', 0, @now_ms - 9 * @day_ms + 600000),
  (14, 'Exercise', NULL, NULL, NULL, 6, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{78563412}', 'WrongAnswer', 'Normal', 0, @now_ms - 6 * @day_ms);

-- 7. 培训课程、章节、资源与实操关联
INSERT IGNORE INTO `courses`
  (`id`, `title`, `slug`, `summary`, `description`, `tags_json`, `teacher_name`, `status`, `created_at`, `updated_at`)
VALUES
  (1, '信号与编码实验手记', 'signal-and-coding-notebook',
   '用同一段采样记录，依次检查时间间隔、读出二进制数，再用奇偶校验复核抄录结果。',
   '## 材料\n一段带时间刻度的纸带、八位码字与两份短测。所有实验都可以用纸笔完成。\n\n## 学习路线\n从采样间隔入手，在第二章把码字还原成数值，最后用冗余位检验一份手抄记录。每章保留推导过程，方便回头核对。',
   JSON_ARRAY('实验手记', '数字信号', '编码'), '研习编辑部', 'Published',
   @now_ms - 60 * @day_ms, @now_ms - 5 * @day_ms),
  (2, '数据图表的阅读方法', 'reading-data-charts',
   '练习用六段模拟客流记录读懂柱状图，比较观测时长不同的时段，并写出一条带证据的结论。',
   '假设你为一座展馆设计开放日的导览。工作人员留下六段到访计数，但每次观察的时长并不相同。哪些时段接待最密集？原始总数足够说明吗？\n\n用课程资源中的 CSV 绘出两张图，一张比较计数，一张比较单位时间的到访率。完成后，用数据说明两张图为何会给出不同印象。',
   JSON_ARRAY('数据素养', '图表阅读'), '研习编辑部', 'Published',
   @now_ms - 45 * @day_ms, @now_ms - 3 * @day_ms);

INSERT IGNORE INTO `course_chapters`
  (`id`, `course_id`, `title`, `summary`, `sort_order`, `content_type`, `content`, `is_published`)
VALUES
  (1, 1, '在纸带上量出一个周期', '读懂时间刻度，辨别相邻采样点的间隔与波形周期。', 1, 'Markdown',
   '## 观测笔记\n纸带以毫秒为横轴。抄下五个样本：\n\n| 时刻（ms） | 0 | 2 | 4 | 6 | 8 |\n| --- | --- | --- | --- | --- | --- |\n| 幅度 | 0 | 1 | 0 | −1 | 0 |\n\n相邻两次读数相隔 2 ms。从向上经过零点，到下一次以相同方向经过零点，恰好 8 ms。\n\n## 自检\n在纸上再画五个采样点，延续同样的周期。标出采样间隔和波形周期，分别换算为秒。', 1),
  (2, 1, '从采样记录到二进制', '把间隔换算为采样率，再将纸带上的八位读数按位权还原。', 2, 'Markdown',
   '## 读出记录\n一台记录仪每隔 4 ms 采集一次读数。先把这个间隔换算成秒，再用它的倒数计算采样率，写出单位。\n\n## 拼回八位码字\n纸带留下 `0110 0101`。最高位在左，各位的权值依次为 128、64、32、16、8、4、2、1。把标为 1 的权值相加，再和按四位一组得到的十六进制读数对照。\n\n## 实验记录\n可下载课程资源中的 CSV 原表，并在实操题提交采样率。', 1),
  (3, 1, '用校验位复核抄录', '比较两份抄录，判断奇偶校验能发现哪些变化。', 3, 'Markdown',
   '## 两次抄录\n记录甲为 `1011 0010`，记录乙为 `1010 0010`。先数出各自包含多少个 1，再为每条记录补一个偶校验位，使整行 1 的数量为偶数。\n\n## 检验边界\n把甲的两个数据位同时翻转，保留原校验位，再检查奇偶性。为什么这次可能无法发现改动？', 1),
  (4, 2, '先看坐标轴，再读柱高', '识别观测对象、时间窗口和单位，绘制第一张客流计数图。', 1, 'Markdown',
   '## 在画图之前\n下载课程资源中的《展馆客流观察记录》。CSV 的三列依次为时段起点（start_time）、观测分钟数（observation_minutes）、到访人次（arrivals）。\n\n## 检查你的读法\n10:00 起的 15 分钟共记录 24 人次，10:15 起的 45 分钟共记录 54 人次。要判断哪一段客流更密，还需要把不同的观察时长放到同一个尺度上。', 1),
  (5, 2, '统一分母，比较到访速率', '将计数换算为每小时速率，用加权汇总解释两个图表的差异。', 2, 'Markdown',
   '## 给计数加上分母\n每小时到访率 = 到访人次 ÷ 观测分钟数 × 60。\n\n| 时段起点 | 记录到访人次 | 观测时长 | 换算到访率 |\n| --- | ---: | ---: | ---: |\n| 10:00 | 24 | 15 分钟 | 96 人次/小时 |\n| 10:15 | 54 | 45 分钟 | 72 人次/小时 |\n\n计数图中 10:15 的柱子最高，速率图中则是 10:00。', 1);

INSERT IGNORE INTO `course_resources`
  (`id`, `course_id`, `title`, `description`, `resource_type`, `file_name`, `sort_order`, `is_visible`, `created_at`)
VALUES
  (1, 1, '采样记录原表（CSV）', '25 次等间隔采样，含毫秒时间戳和幅度。', 'File', 'sample-trace-4ms.csv', 1, 1, @now_ms - 60 * @day_ms),
  (2, 2, '展馆客流观察记录（CSV）', '六行模拟客流，字段为时段起点、观测分钟数与到访人次。', 'File', 'gallery-observations.csv', 1, 1, @now_ms - 45 * @day_ms);

INSERT IGNORE INTO `course_challenges`
  (`id`, `course_id`, `chapter_id`, `exercise_id`, `sort_order`, `is_required`)
VALUES
  (1, 1, 3, 10, 1, 0);

INSERT IGNORE INTO `course_enrollments` (`course_id`, `user_id`, `status`, `apply_reason`, `enrolled_at`, `updated_at`) VALUES
  (1, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'Approved', '课程实验学习', @now_ms - 15 * @day_ms, @now_ms - 1 * @day_ms),
  (2, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'Approved', '数据分析选修', @now_ms - 10 * @day_ms, @now_ms - 2 * @day_ms);

INSERT IGNORE INTO `chapter_progress`
  (`chapter_id`, `user_id`, `course_id`, `progress_status`, `read_percent`, `opened_at`, `completed_at`)
VALUES
  (1, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 1, 'Completed', 100, @now_ms - 5 * @day_ms, @now_ms - 5 * @day_ms + 1800000),
  (2, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 1, 'Learning', 60, @now_ms - 1800000, NULL),
  (4, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 2, 'Learning', 40, @now_ms - 2 * @day_ms, NULL);

-- 8. 近期学习签到记录（用于培训页连续签到展示与首页足迹图）
INSERT IGNORE INTO `training_checkins` (`user_id`, `checkin_date`, `checked_at`) VALUES
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 3 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 3 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 2 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 2 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 1 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 1 * @day_ms);

-- 9. 平台公告
INSERT IGNORE INTO `posts`
  (`id`, `title`, `summary`, `content`, `is_pinned`, `tags_json`, `author_name`, `published_at`)
VALUES
  ('welcome-yinyu-course', '欢迎使用 YINYU 安全综合演练平台（课程版）',
   '本平台采用 React + Node.js Express + MySQL 三层架构，支持用户注册登录、赛事判题、积分榜、题库练习、课程学习与战队协作。',
   '## 平台简介\n\nYINYU 安全综合演练平台（课程版）围绕**网络空间安全实践教学**场景构建，完整打通以下功能模块：\n\n1. **用户与账户体系**：支持自主注册、加盐密码哈希认证、HttpOnly 会话管理、资料更新、密码修改与个人 API Token 管理。\n2. **赛事中心与实时积分榜**：支持战队报名、赛题卷宗查阅、附件下载、事务化 Flag 判题、一二三血积分奖励及解题时间轴可视化。\n3. **自主练习与培训课程**：支持多条件筛选分页、静态判题计数、课程报名、章节阅读进度持久化与每日学习签到。\n4. **战队协作**：支持创建与管理战队、邀请码入队、入队申请审批与成员战绩汇总。\n\n> 演示账户：`yinyu-demo` / 密码：`yinyu-demo`（也可在登录页直接注册新账号体验完整流程）。',
   1, JSON_ARRAY('平台指南', '课程版'), 'YINYU 教研组', @now_ms - 1 * @day_ms),
  ('solve-journal-game-open', 'YINYU 解题手账 · 校内演练赛已开放作答',
   '校内演练赛包含 7 道覆盖 Misc / Crypto / Web / Forensics / Reverse / Pwn / OSINT 方向的赛题，实时同步积分榜。',
   '## 参赛说明\n\n进入顶栏 **赛事** → **YINYU 解题手账 · 校内演练赛** 即可查看题目卷宗与实时积分榜。\n\n- 提示：`03 · 路由明信片` 附带 CSV 附件，请先下载后按编号查找查询参数 `color`。\n- 所有提交记录均实时落入 MySQL `submissions` 表，并同步更新个人首页的学习足迹贡献图。',
   0, JSON_ARRAY('赛事通知', 'CTF'), 'YINYU 教研组', @now_ms - 3 * @day_ms),
  ('training-notebooks-release', '「信号与编码实验手记」与「数据图表阅读」讲义上线',
   '两门实验课程现已开放自助选课，支持章节阅读进度记录、附件下载与课后实操提交。',
   '## 课程上新\n\n在顶栏 **培训** 中可以浏览全部课程、执行每日签到、一键报名并在线阅读 Markdown 讲义。\n\n完成章节阅读后可点击标记完成，课程进度条与首页「最近参加的项目」将实时联动更新。',
   0, JSON_ARRAY('课程公告', '实验讲义'), '研习编辑部', @now_ms - 5 * @day_ms);
