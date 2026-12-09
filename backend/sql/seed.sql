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

-- ============================================================================
-- 10. 往届已结赛事、扩展题库与多月历史记录（丰富能力雷达图、成长曲线与 52 周热力图）
-- ============================================================================

INSERT IGNORE INTO `games`
  (`id`, `title`, `summary`, `content`, `poster_url`, `game_type`, `team_member_limit`, `practice_mode`, `invite_code`, `writeup_required`, `hidden`, `start_at`, `end_at`, `created_at`)
VALUES
  (3, '纸上观测 · 秋季校内选拔赛',
   '本学期秋季校内综合选拔赛归档，覆盖 Web、Pwn、Reverse、Crypto、取证、OSINT 与综合八大方向。',
   '## 结赛归档

本场赛事已圆满结束，积分榜与解题时间轴已归档留存。',
   NULL, 'Jeopardy', 4, 0, NULL, 0, 0,
   @now_ms - 45 * @day_ms, @now_ms - 43 * @day_ms, @now_ms - 55 * @day_ms),
  (4, '星图杯 · 春季安全新人赛',
   '面向大二与大三同学的春季综合热身赛归档，注重基础协议解析、密码与逆向实战。',
   '## 结赛归档

春季新人赛已结束，欢迎复盘赛题与战绩记录。',
   NULL, 'Jeopardy', 4, 0, NULL, 0, 0,
   @now_ms - 135 * @day_ms, @now_ms - 133 * @day_ms, @now_ms - 150 * @day_ms);
INSERT IGNORE INTO `game_participations` (`id`, `game_id`, `team_id`, `status`, `joined_at`) VALUES
  (6, 3, 1, 'Accepted', @now_ms - 48 * @day_ms),
  (7, 3, 2, 'Accepted', @now_ms - 48 * @day_ms),
  (8, 3, 3, 'Accepted', @now_ms - 47 * @day_ms),
  (9, 3, 4, 'Accepted', @now_ms - 46 * @day_ms),
  (10, 4, 1, 'Accepted', @now_ms - 140 * @day_ms),
  (11, 4, 2, 'Accepted', @now_ms - 140 * @day_ms),
  (12, 4, 3, 'Accepted', @now_ms - 139 * @day_ms);
INSERT IGNORE INTO `game_challenges` (`id`, `game_id`, `title`, `category`, `challenge_type`, `score`, `content`, `hints_json`, `attachment_file`, `flag_answer`, `is_enabled`, `sort_order`) VALUES
  (101, 3, 'W1 · 请求头回声', 'Web', 'StaticAttachment', 150, '## 归档赛题说明\n\n该赛题为往届赛事归档题目，可用于复盘训练。', JSON_ARRAY('查阅赛事复盘手册即可核对思路。'), NULL, 'yinyu{header_echo}', 1, 1),
  (102, 3, 'W2 · 会话签名核验', 'Web', 'StaticAttachment', 250, '## 归档赛题说明\n\n该赛题为往届赛事归档题目，可用于复盘训练。', JSON_ARRAY('查阅赛事复盘手册即可核对思路。'), NULL, 'yinyu{hmac_verify}', 1, 2),
  (103, 3, 'C1 · 维吉尼亚笺条', 'Crypto', 'StaticAttachment', 200, '## 归档赛题说明\n\n该赛题为往届赛事归档题目，可用于复盘训练。', JSON_ARRAY('查阅赛事复盘手册即可核对思路。'), NULL, 'yinyu{vigenere_note}', 1, 3),
  (104, 3, 'F1 · 流量包中的时间戳', 'Forensics', 'StaticAttachment', 250, '## 归档赛题说明\n\n该赛题为往届赛事归档题目，可用于复盘训练。', JSON_ARRAY('查阅赛事复盘手册即可核对思路。'), NULL, 'yinyu{pcap_clock}', 1, 4),
  (105, 3, 'R1 · 简单异或校验', 'Reverse', 'StaticAttachment', 300, '## 归档赛题说明\n\n该赛题为往届赛事归档题目，可用于复盘训练。', JSON_ARRAY('查阅赛事复盘手册即可核对思路。'), NULL, 'yinyu{xor_check}', 1, 5),
  (106, 3, 'P1 · 栈帧边界定位', 'Pwn', 'StaticAttachment', 350, '## 归档赛题说明\n\n该赛题为往届赛事归档题目，可用于复盘训练。', JSON_ARRAY('查阅赛事复盘手册即可核对思路。'), NULL, 'yinyu{stack_frame}', 1, 6),
  (107, 3, 'O1 · 公开证书溯源', 'OSINT', 'StaticAttachment', 200, '## 归档赛题说明\n\n该赛题为往届赛事归档题目，可用于复盘训练。', JSON_ARRAY('查阅赛事复盘手册即可核对思路。'), NULL, 'yinyu{cert_trace}', 1, 7),
  (108, 3, 'M1 · 压缩包注释还原', 'Misc', 'StaticAttachment', 150, '## 归档赛题说明\n\n该赛题为往届赛事归档题目，可用于复盘训练。', JSON_ARRAY('查阅赛事复盘手册即可核对思路。'), NULL, 'yinyu{zip_comment}', 1, 8),
  (201, 4, 'S1 · 静态路由穿越', 'Web', 'StaticAttachment', 150, '## 归档赛题说明\n\n该赛题为往届赛事归档题目，可用于复盘训练。', JSON_ARRAY('查阅赛事复盘手册即可核对思路。'), NULL, 'yinyu{path_norm}', 1, 9),
  (202, 4, 'S2 · 模逆元计算', 'Crypto', 'StaticAttachment', 200, '## 归档赛题说明\n\n该赛题为往届赛事归档题目，可用于复盘训练。', JSON_ARRAY('查阅赛事复盘手册即可核对思路。'), NULL, 'yinyu{mod_inv}', 1, 10),
  (203, 4, 'S3 · 块密码填充观察', 'Crypto', 'StaticAttachment', 250, '## 归档赛题说明\n\n该赛题为往届赛事归档题目，可用于复盘训练。', JSON_ARRAY('查阅赛事复盘手册即可核对思路。'), NULL, 'yinyu{pkcs7_pad}', 1, 11),
  (204, 4, 'S4 · EXIF 拍摄档案', 'Forensics', 'StaticAttachment', 200, '## 归档赛题说明\n\n该赛题为往届赛事归档题目，可用于复盘训练。', JSON_ARRAY('查阅赛事复盘手册即可核对思路。'), NULL, 'yinyu{exif_lens}', 1, 12),
  (205, 4, 'S5 · 控制流还原', 'Reverse', 'StaticAttachment', 300, '## 归档赛题说明\n\n该赛题为往届赛事归档题目，可用于复盘训练。', JSON_ARRAY('查阅赛事复盘手册即可核对思路。'), NULL, 'yinyu{cfg_trace}', 1, 13),
  (206, 4, 'S6 · 整数溢出边界', 'Pwn', 'StaticAttachment', 350, '## 归档赛题说明\n\n该赛题为往届赛事归档题目，可用于复盘训练。', JSON_ARRAY('查阅赛事复盘手册即可核对思路。'), NULL, 'yinyu{int_bound}', 1, 14),
  (207, 4, 'S7 · 域名解析链核查', 'OSINT', 'StaticAttachment', 200, '## 归档赛题说明\n\n该赛题为往届赛事归档题目，可用于复盘训练。', JSON_ARRAY('查阅赛事复盘手册即可核对思路。'), NULL, 'yinyu{dns_chain}', 1, 15),
  (208, 4, 'S8 · 串口帧同步', 'Hardware', 'StaticAttachment', 250, '## 归档赛题说明\n\n该赛题为往届赛事归档题目，可用于复盘训练。', JSON_ARRAY('查阅赛事复盘手册即可核对思路。'), NULL, 'yinyu{uart_sync}', 1, 16);
INSERT IGNORE INTO `exercises` (`id`, `title`, `category`, `difficulty`, `challenge_type`, `credit`, `tags_json`, `content`, `hints_json`, `attachment_file`, `flag_answer`, `is_enabled`, `base_accepted_count`, `base_submission_count`, `created_at`) VALUES
  (14, 'Cookie 属性安全核查', 'Web', 'Easy', 'StaticAttachment', 0, '["HTTP","Cookie"]', '检查 Set-Cookie 响应头中防止脚本读取的属性名。提交格式：`yinyu{<答案>}`。', JSON_ARRAY('结合课程讲义与标准协议定义即可作答。'), NULL, 'yinyu{httponly}', 1, 112, 145, @now_ms - 160 * @day_ms),
  (15, 'CSP Nonce 策略读解', 'Web', 'Normal', 'StaticAttachment', 0, '["CSP","XSS防护"]', 'Content-Security-Policy 中用于限制内联脚本一次性令牌的指令前缀是什么？提交 `yinyu{<答案>}`。', JSON_ARRAY('结合课程讲义与标准协议定义即可作答。'), NULL, 'yinyu{nonce}', 1, 86, 118, @now_ms - 160 * @day_ms),
  (16, 'ELF 魔数识别', 'Reverse', 'Baby', 'StaticAttachment', 0, '["ELF","二进制"]', 'Linux 可执行文件开头的四个字节为 `7F 45 4C 46`，写出后三个 ASCII 字母小写。格式 `yinyu{<答案>}`。', JSON_ARRAY('结合课程讲义与标准协议定义即可作答。'), NULL, 'yinyu{elf}', 1, 140, 162, @now_ms - 160 * @day_ms),
  (17, '栈溢出返回地址偏移', 'Pwn', 'Normal', 'StaticAttachment', 0, '["栈帧","缓冲区"]', '64 位程序中局部缓冲区距 RBP 为 0x20 字节，覆盖到返回地址需填充多少十进制字节？格式 `yinyu{<答案>}`。', JSON_ARRAY('结合课程讲义与标准协议定义即可作答。'), NULL, 'yinyu{40}', 1, 64, 115, @now_ms - 160 * @day_ms),
  (18, 'DNS TXT 记录提取', 'OSINT', 'Easy', 'StaticAttachment', 0, '["DNS","情报"]', '常用于承载 SPF 与域名所有权校验的 DNS 记录类型缩写是什么（小写）？格式 `yinyu{<答案>}`。', JSON_ARRAY('结合课程讲义与标准协议定义即可作答。'), NULL, 'yinyu{txt}', 1, 95, 119, @now_ms - 160 * @day_ms),
  (19, 'HTTP 状态码排查', 'IR', 'Easy', 'StaticAttachment', 0, '["日志分析","应急响应"]', '在 Web 访问日志中，哪一个状态码代表服务端网关代理超时？提交三位数字。', JSON_ARRAY('结合课程讲义与标准协议定义即可作答。'), NULL, '504', 1, 77, 96, @now_ms - 160 * @day_ms),
  (20, 'RSA 欧拉函数练习', 'Crypto', 'Normal', 'StaticAttachment', 0, '["RSA","数论"]', '已知质数 p=11, q=13，求 φ(n) 的十进制值。格式 `yinyu{<答案>}`。', JSON_ARRAY('结合课程讲义与标准协议定义即可作答。'), NULL, 'yinyu{120}', 1, 108, 136, @now_ms - 160 * @day_ms),
  (21, 'SPI 时钟极性判读', 'Hardware', 'Normal', 'StaticAttachment', 0, '["硬件协议","SPI"]', 'SPI 总线中表示主发从收信号线的标准四字母缩写是什么（小写）？格式 `yinyu{<答案>}`。', JSON_ARRAY('结合课程讲义与标准协议定义即可作答。'), NULL, 'yinyu{mosi}', 1, 52, 74, @now_ms - 160 * @day_ms),
  (22, '目录遍历规范化测试', 'Pentest', 'Medium', 'StaticAttachment', 0, '["渗透测试","路径穿越"]', 'URL 编码中用于表示双点 `..` 的十六进制序列（不含斜杠，小写）是什么？格式 `yinyu{<答案>}`。', JSON_ARRAY('结合课程讲义与标准协议定义即可作答。'), NULL, 'yinyu{%2e%2e}', 1, 61, 98, @now_ms - 160 * @day_ms);
INSERT IGNORE INTO `submissions` (`id`, `source_type`, `game_id`, `team_id`, `challenge_id`, `exercise_id`, `course_id`, `user_id`, `submitted_flag`, `answer_result`, `blood_type`, `awarded_score`, `submitted_at`) VALUES
  (101, 'Game', 3, 2, 101, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a3', 'yinyu{header_echo}', 'Accepted', 'FirstBlood', 158, @now_ms - 45 * @day_ms + 1 * @hour_ms),
  (102, 'Game', 3, 2, 102, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a3', 'yinyu{hmac_verify}', 'Accepted', 'FirstBlood', 263, @now_ms - 45 * @day_ms + 2 * @hour_ms),
  (103, 'Game', 3, 2, 103, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a3', 'yinyu{vigenere_note}', 'Accepted', 'FirstBlood', 210, @now_ms - 45 * @day_ms + 3 * @hour_ms),
  (104, 'Game', 3, 2, 104, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a3', 'yinyu{pcap_clock}', 'Accepted', 'FirstBlood', 263, @now_ms - 45 * @day_ms + 4 * @hour_ms),
  (105, 'Game', 3, 2, 105, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a3', 'yinyu{xor_check}', 'Accepted', 'FirstBlood', 315, @now_ms - 45 * @day_ms + 5 * @hour_ms),
  (106, 'Game', 3, 2, 106, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a3', 'yinyu{stack_frame}', 'Accepted', 'FirstBlood', 368, @now_ms - 45 * @day_ms + 6 * @hour_ms),
  (107, 'Game', 3, 2, 107, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a3', 'yinyu{cert_trace}', 'Accepted', 'FirstBlood', 210, @now_ms - 45 * @day_ms + 7 * @hour_ms),
  (108, 'Game', 3, 1, 101, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{wrong}', 'WrongAnswer', 'Normal', 0, @now_ms - 45 * @day_ms + 1 * @hour_ms),
  (109, 'Game', 3, 1, 101, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{header_echo}', 'Accepted', 'SecondBlood', 155, @now_ms - 45 * @day_ms + 2 * @hour_ms),
  (110, 'Game', 3, 1, 102, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{hmac_verify}', 'Accepted', 'SecondBlood', 258, @now_ms - 45 * @day_ms + 4 * @hour_ms),
  (111, 'Game', 3, 1, 104, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{pcap_clock}', 'Accepted', 'SecondBlood', 258, @now_ms - 44 * @day_ms + 2 * @hour_ms),
  (112, 'Game', 3, 1, 107, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{cert_trace}', 'Accepted', 'SecondBlood', 206, @now_ms - 44 * @day_ms + 5 * @hour_ms),
  (113, 'Game', 3, 1, 108, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{zip_comment}', 'Accepted', 'FirstBlood', 158, @now_ms - 44 * @day_ms + 7 * @hour_ms),
  (114, 'Game', 3, 1, 103, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a2', 'yinyu{vigenere_note}', 'Accepted', 'SecondBlood', 206, @now_ms - 45 * @day_ms + 5 * @hour_ms),
  (115, 'Game', 3, 1, 105, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a2', 'yinyu{xor_check}', 'Accepted', 'SecondBlood', 309, @now_ms - 44 * @day_ms + 3 * @hour_ms),
  (116, 'Game', 3, 1, 106, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a2', 'yinyu{stack_frame}', 'Accepted', 'SecondBlood', 361, @now_ms - 44 * @day_ms + 8 * @hour_ms),
  (117, 'Game', 3, 3, 101, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a4', 'yinyu{header_echo}', 'Accepted', 'ThirdBlood', 152, @now_ms - 44 * @day_ms + 4 * @hour_ms),
  (118, 'Game', 3, 3, 103, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a4', 'yinyu{vigenere_note}', 'Accepted', 'ThirdBlood', 202, @now_ms - 44 * @day_ms + 6 * @hour_ms),
  (119, 'Game', 3, 3, 104, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a4', 'yinyu{pcap_clock}', 'Accepted', 'ThirdBlood', 253, @now_ms - 44 * @day_ms + 8 * @hour_ms),
  (120, 'Game', 3, 3, 108, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a4', 'yinyu{zip_comment}', 'Accepted', 'ThirdBlood', 155, @now_ms - 44 * @day_ms + 9 * @hour_ms),
  (121, 'Game', 4, 1, 201, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{path_norm}', 'Accepted', 'FirstBlood', 158, @now_ms - 135 * @day_ms + 1 * @hour_ms),
  (122, 'Game', 4, 1, 202, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{mod_inv}', 'Accepted', 'FirstBlood', 210, @now_ms - 135 * @day_ms + 3 * @hour_ms),
  (123, 'Game', 4, 1, 204, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{exif_lens}', 'Accepted', 'FirstBlood', 210, @now_ms - 135 * @day_ms + 5 * @hour_ms),
  (124, 'Game', 4, 1, 205, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{cfg_trace}', 'Accepted', 'FirstBlood', 315, @now_ms - 134 * @day_ms + 1 * @hour_ms),
  (125, 'Game', 4, 1, 206, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{int_bound}', 'Accepted', 'FirstBlood', 368, @now_ms - 134 * @day_ms + 4 * @hour_ms),
  (126, 'Game', 4, 1, 207, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{dns_chain}', 'Accepted', 'FirstBlood', 210, @now_ms - 134 * @day_ms + 6 * @hour_ms),
  (127, 'Game', 4, 1, 208, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{uart_sync}', 'Accepted', 'FirstBlood', 263, @now_ms - 134 * @day_ms + 8 * @hour_ms),
  (128, 'Game', 4, 1, 203, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a2', 'yinyu{pkcs7_pad}', 'Accepted', 'FirstBlood', 263, @now_ms - 135 * @day_ms + 4 * @hour_ms),
  (129, 'Game', 4, 2, 201, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a3', 'yinyu{path_norm}', 'Accepted', 'SecondBlood', 155, @now_ms - 134 * @day_ms + 3 * @hour_ms),
  (130, 'Game', 4, 2, 202, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a3', 'yinyu{mod_inv}', 'Accepted', 'SecondBlood', 206, @now_ms - 134 * @day_ms + 5 * @hour_ms),
  (131, 'Game', 4, 2, 203, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a3', 'yinyu{pkcs7_pad}', 'Accepted', 'SecondBlood', 258, @now_ms - 134 * @day_ms + 7 * @hour_ms),
  (132, 'Game', 4, 2, 204, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a3', 'yinyu{exif_lens}', 'Accepted', 'SecondBlood', 206, @now_ms - 134 * @day_ms + 9 * @hour_ms),
  (133, 'Game', 4, 2, 207, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a3', 'yinyu{dns_chain}', 'Accepted', 'SecondBlood', 206, @now_ms - 134 * @day_ms + 10 * @hour_ms),
  (134, 'Game', 4, 3, 201, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a4', 'yinyu{path_norm}', 'Accepted', 'ThirdBlood', 152, @now_ms - 134 * @day_ms + 6 * @hour_ms),
  (135, 'Game', 4, 3, 202, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a4', 'yinyu{mod_inv}', 'Accepted', 'ThirdBlood', 202, @now_ms - 134 * @day_ms + 8 * @hour_ms),
  (136, 'Game', 4, 3, 208, NULL, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a4', 'yinyu{uart_sync}', 'Accepted', 'ThirdBlood', 258, @now_ms - 134 * @day_ms + 10 * @hour_ms),
  (137, 'Exercise', NULL, NULL, NULL, 14, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{httponly}', 'Accepted', 'Normal', 0, @now_ms - 228 * @day_ms + 3 * @hour_ms),
  (138, 'Exercise', NULL, NULL, NULL, 16, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{elf}', 'Accepted', 'Normal', 0, @now_ms - 214 * @day_ms + 3 * @hour_ms),
  (139, 'Exercise', NULL, NULL, NULL, 20, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{try_1}', 'WrongAnswer', 'Normal', 0, @now_ms - 198 * @day_ms + 1 * @hour_ms),
  (140, 'Exercise', NULL, NULL, NULL, 20, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{try_2}', 'WrongAnswer', 'Normal', 0, @now_ms - 198 * @day_ms + 2 * @hour_ms),
  (141, 'Exercise', NULL, NULL, NULL, 20, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{120}', 'Accepted', 'Normal', 0, @now_ms - 198 * @day_ms + 3 * @hour_ms),
  (142, 'Exercise', NULL, NULL, NULL, 18, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{txt}', 'Accepted', 'Normal', 0, @now_ms - 182 * @day_ms + 3 * @hour_ms),
  (143, 'Exercise', NULL, NULL, NULL, 19, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', '504', 'Accepted', 'Normal', 0, @now_ms - 168 * @day_ms + 3 * @hour_ms),
  (144, 'Exercise', NULL, NULL, NULL, 15, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{try_1}', 'WrongAnswer', 'Normal', 0, @now_ms - 152 * @day_ms + 1 * @hour_ms),
  (145, 'Exercise', NULL, NULL, NULL, 15, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{try_2}', 'WrongAnswer', 'Normal', 0, @now_ms - 152 * @day_ms + 2 * @hour_ms),
  (146, 'Exercise', NULL, NULL, NULL, 15, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{nonce}', 'Accepted', 'Normal', 0, @now_ms - 152 * @day_ms + 3 * @hour_ms),
  (147, 'Exercise', NULL, NULL, NULL, 11, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', '120', 'Accepted', 'Normal', 0, @now_ms - 120 * @day_ms + 3 * @hour_ms),
  (148, 'Exercise', NULL, NULL, NULL, 5, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{stencil}', 'Accepted', 'Normal', 0, @now_ms - 104 * @day_ms + 3 * @hour_ms),
  (149, 'Exercise', NULL, NULL, NULL, 3, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{paper}', 'Accepted', 'Normal', 0, @now_ms - 88 * @day_ms + 3 * @hour_ms),
  (150, 'Exercise', NULL, NULL, NULL, 17, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{try_1}', 'WrongAnswer', 'Normal', 0, @now_ms - 74 * @day_ms + 1 * @hour_ms),
  (151, 'Exercise', NULL, NULL, NULL, 17, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{try_2}', 'WrongAnswer', 'Normal', 0, @now_ms - 74 * @day_ms + 2 * @hour_ms),
  (152, 'Exercise', NULL, NULL, NULL, 17, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{40}', 'Accepted', 'Normal', 0, @now_ms - 74 * @day_ms + 3 * @hour_ms),
  (153, 'Exercise', NULL, NULL, NULL, 21, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{mosi}', 'Accepted', 'Normal', 0, @now_ms - 60 * @day_ms + 3 * @hour_ms),
  (154, 'Exercise', NULL, NULL, NULL, 13, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'BCA', 'Accepted', 'Normal', 0, @now_ms - 34 * @day_ms + 3 * @hour_ms),
  (155, 'Exercise', NULL, NULL, NULL, 7, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{try_1}', 'WrongAnswer', 'Normal', 0, @now_ms - 26 * @day_ms + 1 * @hour_ms),
  (156, 'Exercise', NULL, NULL, NULL, 7, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{try_2}', 'WrongAnswer', 'Normal', 0, @now_ms - 26 * @day_ms + 2 * @hour_ms),
  (157, 'Exercise', NULL, NULL, NULL, 7, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{6}', 'Accepted', 'Normal', 0, @now_ms - 26 * @day_ms + 3 * @hour_ms),
  (158, 'Exercise', NULL, NULL, NULL, 22, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{try_1}', 'WrongAnswer', 'Normal', 0, @now_ms - 19 * @day_ms + 1 * @hour_ms),
  (159, 'Exercise', NULL, NULL, NULL, 22, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{try_2}', 'WrongAnswer', 'Normal', 0, @now_ms - 19 * @day_ms + 2 * @hour_ms),
  (160, 'Exercise', NULL, NULL, NULL, 22, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{%2e%2e}', 'Accepted', 'Normal', 0, @now_ms - 19 * @day_ms + 3 * @hour_ms),
  (161, 'Exercise', NULL, NULL, NULL, 12, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', '80', 'Accepted', 'Normal', 0, @now_ms - 14 * @day_ms + 3 * @hour_ms),
  (162, 'Exercise', NULL, NULL, NULL, 8, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{try_1}', 'WrongAnswer', 'Normal', 0, @now_ms - 7 * @day_ms + 1 * @hour_ms),
  (163, 'Exercise', NULL, NULL, NULL, 8, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{try_2}', 'WrongAnswer', 'Normal', 0, @now_ms - 7 * @day_ms + 2 * @hour_ms),
  (164, 'Exercise', NULL, NULL, NULL, 8, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{0011}', 'Accepted', 'Normal', 0, @now_ms - 7 * @day_ms + 3 * @hour_ms),
  (165, 'Exercise', NULL, NULL, NULL, 16, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a2', 'yinyu{elf}', 'Accepted', 'Normal', 0, @now_ms - 210 * @day_ms + 2 * @hour_ms),
  (166, 'Exercise', NULL, NULL, NULL, 5, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a2', 'yinyu{stencil}', 'Accepted', 'Normal', 0, @now_ms - 175 * @day_ms + 2 * @hour_ms),
  (167, 'Exercise', NULL, NULL, NULL, 17, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a2', 'yinyu{40}', 'Accepted', 'Normal', 0, @now_ms - 148 * @day_ms + 2 * @hour_ms),
  (168, 'Exercise', NULL, NULL, NULL, 6, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a2', 'yinyu{12345678}', 'Accepted', 'Normal', 0, @now_ms - 116 * @day_ms + 2 * @hour_ms),
  (169, 'Exercise', NULL, NULL, NULL, 21, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a2', 'yinyu{mosi}', 'Accepted', 'Normal', 0, @now_ms - 92 * @day_ms + 2 * @hour_ms),
  (170, 'Exercise', NULL, NULL, NULL, 20, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a2', 'yinyu{120}', 'Accepted', 'Normal', 0, @now_ms - 68 * @day_ms + 2 * @hour_ms),
  (171, 'Exercise', NULL, NULL, NULL, 8, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a2', 'yinyu{0011}', 'Accepted', 'Normal', 0, @now_ms - 38 * @day_ms + 2 * @hour_ms),
  (172, 'Exercise', NULL, NULL, NULL, 14, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a2', 'yinyu{httponly}', 'Accepted', 'Normal', 0, @now_ms - 22 * @day_ms + 2 * @hour_ms),
  (173, 'Exercise', NULL, NULL, NULL, 18, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a2', 'yinyu{txt}', 'Accepted', 'Normal', 0, @now_ms - 15 * @day_ms + 2 * @hour_ms),
  (174, 'Exercise', NULL, NULL, NULL, 19, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a2', '504', 'Accepted', 'Normal', 0, @now_ms - 10 * @day_ms + 2 * @hour_ms),
  (175, 'Exercise', NULL, NULL, NULL, 1, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a2', 'yinyu{d69}', 'Accepted', 'Normal', 0, @now_ms - 5 * @day_ms + 2 * @hour_ms),
  (176, 'Exercise', NULL, NULL, NULL, 6, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{check_endian}', 'WrongAnswer', 'Normal', 0, @now_ms - 3 * @day_ms + 4 * @hour_ms),
  (177, 'Exercise', NULL, NULL, NULL, 6, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{check_endian_2}', 'WrongAnswer', 'Normal', 0, @now_ms - 3 * @day_ms + 5 * @hour_ms),
  (178, 'Exercise', NULL, NULL, NULL, 6, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{check_endian_3}', 'WrongAnswer', 'Normal', 0, @now_ms - 3 * @day_ms + 6 * @hour_ms),
  (179, 'Exercise', NULL, NULL, NULL, 6, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{check_endian}', 'WrongAnswer', 'Normal', 0, @now_ms - 5 * @day_ms + 4 * @hour_ms),
  (180, 'Exercise', NULL, NULL, NULL, 6, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{check_endian}', 'WrongAnswer', 'Normal', 0, @now_ms - 11 * @day_ms + 4 * @hour_ms),
  (181, 'Exercise', NULL, NULL, NULL, 6, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{check_endian_2}', 'WrongAnswer', 'Normal', 0, @now_ms - 11 * @day_ms + 5 * @hour_ms),
  (182, 'Exercise', NULL, NULL, NULL, 6, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{check_endian_3}', 'WrongAnswer', 'Normal', 0, @now_ms - 11 * @day_ms + 6 * @hour_ms),
  (183, 'Exercise', NULL, NULL, NULL, 6, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{check_endian}', 'WrongAnswer', 'Normal', 0, @now_ms - 16 * @day_ms + 4 * @hour_ms),
  (184, 'Exercise', NULL, NULL, NULL, 6, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{check_endian}', 'WrongAnswer', 'Normal', 0, @now_ms - 21 * @day_ms + 4 * @hour_ms),
  (185, 'Exercise', NULL, NULL, NULL, 6, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{check_endian}', 'WrongAnswer', 'Normal', 0, @now_ms - 29 * @day_ms + 4 * @hour_ms),
  (186, 'Exercise', NULL, NULL, NULL, 6, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{check_endian}', 'WrongAnswer', 'Normal', 0, @now_ms - 39 * @day_ms + 4 * @hour_ms),
  (187, 'Exercise', NULL, NULL, NULL, 6, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{check_endian}', 'WrongAnswer', 'Normal', 0, @now_ms - 44 * @day_ms + 4 * @hour_ms),
  (188, 'Exercise', NULL, NULL, NULL, 6, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{check_endian_2}', 'WrongAnswer', 'Normal', 0, @now_ms - 44 * @day_ms + 5 * @hour_ms),
  (189, 'Exercise', NULL, NULL, NULL, 6, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{check_endian_3}', 'WrongAnswer', 'Normal', 0, @now_ms - 44 * @day_ms + 6 * @hour_ms),
  (190, 'Exercise', NULL, NULL, NULL, 6, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{check_endian}', 'WrongAnswer', 'Normal', 0, @now_ms - 45 * @day_ms + 4 * @hour_ms),
  (191, 'Exercise', NULL, NULL, NULL, 6, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{check_endian_2}', 'WrongAnswer', 'Normal', 0, @now_ms - 45 * @day_ms + 5 * @hour_ms),
  (192, 'Exercise', NULL, NULL, NULL, 6, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{check_endian_3}', 'WrongAnswer', 'Normal', 0, @now_ms - 45 * @day_ms + 6 * @hour_ms),
  (193, 'Exercise', NULL, NULL, NULL, 6, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{check_endian}', 'WrongAnswer', 'Normal', 0, @now_ms - 52 * @day_ms + 4 * @hour_ms),
  (194, 'Exercise', NULL, NULL, NULL, 6, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{check_endian}', 'WrongAnswer', 'Normal', 0, @now_ms - 65 * @day_ms + 4 * @hour_ms),
  (195, 'Exercise', NULL, NULL, NULL, 6, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{check_endian}', 'WrongAnswer', 'Normal', 0, @now_ms - 79 * @day_ms + 4 * @hour_ms),
  (196, 'Exercise', NULL, NULL, NULL, 6, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{check_endian}', 'WrongAnswer', 'Normal', 0, @now_ms - 95 * @day_ms + 4 * @hour_ms),
  (197, 'Exercise', NULL, NULL, NULL, 6, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{check_endian}', 'WrongAnswer', 'Normal', 0, @now_ms - 112 * @day_ms + 4 * @hour_ms),
  (198, 'Exercise', NULL, NULL, NULL, 6, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{check_endian}', 'WrongAnswer', 'Normal', 0, @now_ms - 134 * @day_ms + 4 * @hour_ms),
  (199, 'Exercise', NULL, NULL, NULL, 6, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{check_endian_2}', 'WrongAnswer', 'Normal', 0, @now_ms - 134 * @day_ms + 5 * @hour_ms),
  (200, 'Exercise', NULL, NULL, NULL, 6, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{check_endian_3}', 'WrongAnswer', 'Normal', 0, @now_ms - 134 * @day_ms + 6 * @hour_ms),
  (201, 'Exercise', NULL, NULL, NULL, 6, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{check_endian}', 'WrongAnswer', 'Normal', 0, @now_ms - 135 * @day_ms + 4 * @hour_ms),
  (202, 'Exercise', NULL, NULL, NULL, 6, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{check_endian_2}', 'WrongAnswer', 'Normal', 0, @now_ms - 135 * @day_ms + 5 * @hour_ms),
  (203, 'Exercise', NULL, NULL, NULL, 6, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{check_endian_3}', 'WrongAnswer', 'Normal', 0, @now_ms - 135 * @day_ms + 6 * @hour_ms),
  (204, 'Exercise', NULL, NULL, NULL, 6, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{check_endian}', 'WrongAnswer', 'Normal', 0, @now_ms - 160 * @day_ms + 4 * @hour_ms),
  (205, 'Exercise', NULL, NULL, NULL, 6, NULL, 'd3a0f1e2-0000-4000-8000-00000000d0a1', 'yinyu{check_endian}', 'WrongAnswer', 'Normal', 0, @now_ms - 190 * @day_ms + 4 * @hour_ms);
INSERT IGNORE INTO `training_checkins` (`user_id`, `checkin_date`, `checked_at`) VALUES
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 1 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 1 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 2 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 2 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 3 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 3 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 4 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 4 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 5 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 5 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 6 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 6 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 7 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 7 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 9 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 9 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 11 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 11 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 12 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 12 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 13 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 13 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 14 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 14 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 16 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 16 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 18 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 18 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 19 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 19 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 20 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 20 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 21 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 21 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 23 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 23 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 25 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 25 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 26 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 26 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 27 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 27 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 28 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 28 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 30 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 30 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 32 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 32 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 34 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 34 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 35 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 35 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 37 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 37 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 39 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 39 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 41 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 41 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 42 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 42 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 44 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 44 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 45 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 45 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 46 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 46 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 48 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 48 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 49 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 49 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 51 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 51 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 53 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 53 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 55 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 55 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 56 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 56 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 58 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 58 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 60 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 60 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 62 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 62 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 63 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 63 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 65 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 65 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 67 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 67 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 69 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 69 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 70 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 70 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 72 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 72 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 74 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 74 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 76 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 76 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 80 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 80 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 87 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 87 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 91 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 91 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 93 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 93 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 95 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 95 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 97 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 97 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 98 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 98 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 100 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 100 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 102 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 102 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 104 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 104 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 105 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 105 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 107 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 107 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 109 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 109 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 111 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 111 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 112 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 112 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 114 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 114 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 116 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 116 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 118 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 118 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 119 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 119 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 121 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 121 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 123 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 123 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 125 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 125 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 126 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 126 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 128 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 128 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 130 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 130 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 132 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 132 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 133 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 133 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 135 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 135 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 137 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 137 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 139 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 139 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 140 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 140 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 142 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 142 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 144 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 144 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 146 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 146 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 147 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 147 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 149 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 149 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 151 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 151 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 153 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 153 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 154 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 154 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 156 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 156 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 158 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 158 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 160 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 160 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 164 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 164 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 171 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 171 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 175 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 175 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 177 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 177 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 179 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 179 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 181 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 181 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 182 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 182 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 184 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 184 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 186 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 186 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 188 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 188 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 189 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 189 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 191 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 191 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 193 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 193 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 195 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 195 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 196 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 196 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 198 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 198 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 200 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 200 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 202 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 202 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 203 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 203 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 205 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 205 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 207 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 207 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 209 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 209 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 210 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 210 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 212 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 212 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 214 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 214 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 216 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 216 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 217 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 217 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 219 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 219 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 221 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 221 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 223 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 223 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 224 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 224 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 226 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 226 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 228 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 228 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 230 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 230 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 231 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 231 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 233 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 233 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 235 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 235 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 237 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 237 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 238 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 238 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 240 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 240 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 242 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 242 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 244 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 244 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 245 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 245 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 247 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 247 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 249 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 249 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 251 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 251 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 252 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 252 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 254 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 254 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 256 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 256 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 258 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 258 * @day_ms),
  ('d3a0f1e2-0000-4000-8000-00000000d0a1', DATE_FORMAT(CONVERT_TZ(NOW() - INTERVAL 259 DAY, '+00:00', '+08:00'), '%Y-%m-%d'), @now_ms - 259 * @day_ms);
