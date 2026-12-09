-- YINYU 安全综合演练平台（课程版）MySQL 8.0 数据库建表脚本
-- 字符集：utf8mb4 / 排序规则：utf8mb4_unicode_ci

CREATE DATABASE IF NOT EXISTS `yinyu_course`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE `yinyu_course`;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- 1. 用户表
CREATE TABLE IF NOT EXISTS `users` (
  `id` CHAR(36) NOT NULL COMMENT '用户 UUID',
  `user_name` VARCHAR(64) NOT NULL COMMENT '用户名（唯一）',
  `email` VARCHAR(128) DEFAULT NULL COMMENT '邮箱（唯一）',
  `password_hash` VARCHAR(255) NOT NULL COMMENT 'scrypt 加盐密码哈希',
  `role` ENUM('User', 'Monitor', 'Admin') NOT NULL DEFAULT 'User' COMMENT '用户角色',
  `bio` VARCHAR(255) DEFAULT NULL COMMENT '个人简介',
  `phone` VARCHAR(32) DEFAULT NULL COMMENT '联系电话',
  `real_name` VARCHAR(64) DEFAULT NULL COMMENT '真实姓名',
  `std_number` VARCHAR(64) DEFAULT NULL COMMENT '学号',
  `avatar_url` VARCHAR(255) DEFAULT NULL COMMENT '头像地址',
  `created_at` BIGINT NOT NULL COMMENT '注册时间戳（毫秒）',
  `updated_at` BIGINT NOT NULL COMMENT '更新时间戳（毫秒）',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_users_user_name` (`user_name`),
  UNIQUE KEY `uk_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='平台用户表';

-- 2. 会话表
CREATE TABLE IF NOT EXISTS `user_sessions` (
  `token` CHAR(64) NOT NULL COMMENT '随机会话令牌',
  `user_id` CHAR(36) NOT NULL COMMENT '所属用户 ID',
  `expires_at` BIGINT NOT NULL COMMENT '过期时间戳（毫秒）',
  `created_at` BIGINT NOT NULL COMMENT '创建时间戳（毫秒）',
  PRIMARY KEY (`token`),
  KEY `idx_user_sessions_user_expires` (`user_id`, `expires_at`),
  CONSTRAINT `fk_user_sessions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户登录会话表';

-- 3. API 访问令牌表
CREATE TABLE IF NOT EXISTS `api_tokens` (
  `id` CHAR(36) NOT NULL COMMENT '令牌 UUID',
  `creator_id` CHAR(36) NOT NULL COMMENT '创建者用户 ID',
  `name` VARCHAR(128) NOT NULL COMMENT '令牌名称',
  `token_hash` CHAR(64) NOT NULL COMMENT 'SHA-256 令牌摘要',
  `scopes_json` JSON NOT NULL COMMENT '权限范围数组',
  `resources_json` JSON NOT NULL COMMENT '资源授权范围数组',
  `requests_per_minute` INT NOT NULL DEFAULT 60 COMMENT '每分钟限流',
  `created_at` BIGINT NOT NULL COMMENT '创建时间戳（毫秒）',
  `expires_at` BIGINT DEFAULT NULL COMMENT '过期时间戳（毫秒）',
  `last_used_at` BIGINT DEFAULT NULL COMMENT '最近使用时间（毫秒）',
  `revoked_at` BIGINT DEFAULT NULL COMMENT '吊销时间（毫秒）',
  PRIMARY KEY (`id`),
  KEY `idx_api_tokens_creator` (`creator_id`, `created_at`),
  CONSTRAINT `fk_api_tokens_creator` FOREIGN KEY (`creator_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='个人 API 令牌表';

-- 4. 战队表
CREATE TABLE IF NOT EXISTS `teams` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '战队 ID',
  `name` VARCHAR(64) NOT NULL COMMENT '战队名称',
  `bio` VARCHAR(255) DEFAULT NULL COMMENT '战队简介',
  `avatar_url` VARCHAR(255) DEFAULT NULL COMMENT '战队头像',
  `invite_token` VARCHAR(64) NOT NULL COMMENT '战队邀请码（唯一）',
  `locked` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否锁定',
  `created_at` BIGINT NOT NULL COMMENT '创建时间戳（毫秒）',
  `updated_at` BIGINT NOT NULL COMMENT '更新时间戳（毫秒）',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_teams_name` (`name`),
  UNIQUE KEY `uk_teams_invite_token` (`invite_token`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='参赛战队表';

-- 5. 战队成员关联表（用户与战队多对多）
CREATE TABLE IF NOT EXISTS `team_members` (
  `team_id` INT NOT NULL COMMENT '战队 ID',
  `user_id` CHAR(36) NOT NULL COMMENT '用户 ID',
  `is_captain` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否队长',
  `joined_at` BIGINT NOT NULL COMMENT '加入时间戳（毫秒）',
  PRIMARY KEY (`team_id`, `user_id`),
  KEY `idx_team_members_user` (`user_id`),
  CONSTRAINT `fk_team_members_team` FOREIGN KEY (`team_id`) REFERENCES `teams` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_team_members_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='战队成员关系表';

-- 6. 入队申请表
CREATE TABLE IF NOT EXISTS `team_join_requests` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '申请记录 ID',
  `team_id` INT NOT NULL COMMENT '目标战队 ID',
  `user_id` CHAR(36) NOT NULL COMMENT '申请人用户 ID',
  `message` VARCHAR(255) DEFAULT NULL COMMENT '申请附言',
  `status` ENUM('Pending', 'Accepted', 'Rejected') NOT NULL DEFAULT 'Pending' COMMENT '审批状态',
  `created_at` BIGINT NOT NULL COMMENT '申请时间戳（毫秒）',
  `reviewed_at` BIGINT DEFAULT NULL COMMENT '审批时间戳（毫秒）',
  PRIMARY KEY (`id`),
  KEY `idx_team_join_req_team_status` (`team_id`, `status`),
  KEY `idx_team_join_req_user` (`user_id`),
  CONSTRAINT `fk_team_join_req_team` FOREIGN KEY (`team_id`) REFERENCES `teams` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_team_join_req_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='战队加入申请表';

-- 7. 赛事表
CREATE TABLE IF NOT EXISTS `games` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '赛事 ID',
  `title` VARCHAR(128) NOT NULL COMMENT '赛事名称',
  `summary` VARCHAR(512) NOT NULL COMMENT '赛事摘要',
  `content` TEXT NOT NULL COMMENT '赛事详细说明（Markdown）',
  `poster_url` VARCHAR(255) DEFAULT NULL COMMENT '赛事封面地址',
  `game_type` VARCHAR(32) NOT NULL DEFAULT 'Jeopardy' COMMENT '赛制类型',
  `team_member_limit` INT NOT NULL DEFAULT 4 COMMENT '战队人数上限',
  `practice_mode` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否练习模式',
  `invite_code` VARCHAR(64) DEFAULT NULL COMMENT '参赛邀请码（为空无需邀请码）',
  `writeup_required` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否要求提交 Writeup',
  `hidden` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否隐藏',
  `start_at` BIGINT NOT NULL COMMENT '开始时间戳（毫秒）',
  `end_at` BIGINT NOT NULL COMMENT '结束时间戳（毫秒）',
  `created_at` BIGINT NOT NULL COMMENT '创建时间戳（毫秒）',
  PRIMARY KEY (`id`),
  KEY `idx_games_time` (`hidden`, `start_at`, `end_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='安全演练赛事表';

-- 8. 赛事报名关联表（赛事与战队多对多）
CREATE TABLE IF NOT EXISTS `game_participations` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '报名 ID',
  `game_id` INT NOT NULL COMMENT '赛事 ID',
  `team_id` INT NOT NULL COMMENT '参赛战队 ID',
  `status` ENUM('Pending', 'Accepted', 'Rejected', 'Suspended') NOT NULL DEFAULT 'Accepted' COMMENT '审核状态',
  `joined_at` BIGINT NOT NULL COMMENT '报名时间戳（毫秒）',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_game_participations_game_team` (`game_id`, `team_id`),
  KEY `idx_game_participations_team` (`team_id`),
  CONSTRAINT `fk_game_participations_game` FOREIGN KEY (`game_id`) REFERENCES `games` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_game_participations_team` FOREIGN KEY (`team_id`) REFERENCES `teams` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='赛事报名记录表';

-- 9. 赛题表
CREATE TABLE IF NOT EXISTS `game_challenges` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '赛题 ID',
  `game_id` INT NOT NULL COMMENT '所属赛事 ID',
  `title` VARCHAR(128) NOT NULL COMMENT '赛题标题',
  `category` VARCHAR(32) NOT NULL COMMENT '题目方向（Misc/Web/Crypto/Forensics/Reverse/Pwn/OSINT）',
  `challenge_type` VARCHAR(32) NOT NULL DEFAULT 'StaticAttachment' COMMENT '题目类型',
  `score` INT NOT NULL DEFAULT 100 COMMENT '题目分值',
  `content` TEXT NOT NULL COMMENT '题面描述（Markdown）',
  `hints_json` JSON NOT NULL COMMENT '提示列表',
  `attachment_file` VARCHAR(255) DEFAULT NULL COMMENT '附件文件名',
  `flag_answer` VARCHAR(255) NOT NULL COMMENT '标准 Flag 答案',
  `is_enabled` TINYINT(1) NOT NULL DEFAULT 1 COMMENT '是否开放',
  `sort_order` INT NOT NULL DEFAULT 0 COMMENT '排序号',
  PRIMARY KEY (`id`),
  KEY `idx_game_challenges_game` (`game_id`, `is_enabled`, `sort_order`),
  CONSTRAINT `fk_game_challenges_game` FOREIGN KEY (`game_id`) REFERENCES `games` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='赛事题目表';

-- 10. 赛内通知表
CREATE TABLE IF NOT EXISTS `game_notices` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '通知 ID',
  `game_id` INT NOT NULL COMMENT '所属赛事 ID',
  `notice_type` VARCHAR(32) NOT NULL DEFAULT 'Normal' COMMENT '通知类型（Normal/FirstBlood/SecondBlood/ThirdBlood/NewChallenge）',
  `values_json` JSON NOT NULL COMMENT '通知模板参数数组',
  `created_at` BIGINT NOT NULL COMMENT '发布时间戳（毫秒）',
  PRIMARY KEY (`id`),
  KEY `idx_game_notices_game_time` (`game_id`, `created_at`),
  CONSTRAINT `fk_game_notices_game` FOREIGN KEY (`game_id`) REFERENCES `games` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='赛内播报与通知表';

-- 11. 自主练习题库表
CREATE TABLE IF NOT EXISTS `exercises` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '练习题 ID',
  `title` VARCHAR(128) NOT NULL COMMENT '题目标题',
  `category` VARCHAR(32) NOT NULL COMMENT '题目方向',
  `difficulty` VARCHAR(32) NOT NULL DEFAULT 'Normal' COMMENT '难度分级',
  `challenge_type` VARCHAR(32) NOT NULL DEFAULT 'StaticAttachment' COMMENT '题目类型',
  `credit` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否计入积分认证',
  `tags_json` JSON NOT NULL COMMENT '标签数组',
  `content` TEXT NOT NULL COMMENT '题面内容（Markdown）',
  `hints_json` JSON NOT NULL COMMENT '提示数组',
  `attachment_file` VARCHAR(255) DEFAULT NULL COMMENT '附件文件名',
  `flag_answer` VARCHAR(255) NOT NULL COMMENT '标准 Flag 答案',
  `is_enabled` TINYINT(1) NOT NULL DEFAULT 1 COMMENT '是否启用',
  `base_accepted_count` INT NOT NULL DEFAULT 0 COMMENT '初始历史解出人数',
  `base_submission_count` INT NOT NULL DEFAULT 0 COMMENT '初始历史提交次数',
  `created_at` BIGINT NOT NULL COMMENT '创建时间戳（毫秒）',
  PRIMARY KEY (`id`),
  KEY `idx_exercises_filter` (`is_enabled`, `category`, `difficulty`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='自主练习题库表';

-- 12. 判题提交记录表（统一记录赛事、练习与课程实操提交）
CREATE TABLE IF NOT EXISTS `submissions` (
  `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '提交 ID',
  `source_type` ENUM('Game', 'Exercise', 'Training') NOT NULL COMMENT '提交来源',
  `game_id` INT DEFAULT NULL COMMENT '赛事 ID（赛事来源）',
  `team_id` INT DEFAULT NULL COMMENT '战队 ID（赛事来源）',
  `challenge_id` INT DEFAULT NULL COMMENT '赛题 ID（赛事来源）',
  `exercise_id` INT DEFAULT NULL COMMENT '练习题 ID（练习/课程实操来源）',
  `course_id` INT DEFAULT NULL COMMENT '课程 ID（课程实操来源）',
  `user_id` CHAR(36) NOT NULL COMMENT '提交用户 ID',
  `submitted_flag` VARCHAR(255) NOT NULL COMMENT '用户提交的答案',
  `answer_result` ENUM('Accepted', 'WrongAnswer') NOT NULL COMMENT '判题结果',
  `blood_type` ENUM('Normal', 'FirstBlood', 'SecondBlood', 'ThirdBlood') NOT NULL DEFAULT 'Normal' COMMENT '一二三血标识',
  `awarded_score` INT NOT NULL DEFAULT 0 COMMENT '实得分值',
  `submitted_at` BIGINT NOT NULL COMMENT '提交时间戳（毫秒）',
  PRIMARY KEY (`id`),
  KEY `idx_submissions_game_team` (`game_id`, `team_id`, `challenge_id`, `answer_result`),
  KEY `idx_submissions_game_challenge` (`game_id`, `challenge_id`, `answer_result`, `submitted_at`),
  KEY `idx_submissions_exercise_user` (`exercise_id`, `user_id`, `answer_result`),
  KEY `idx_submissions_user_time` (`user_id`, `submitted_at`),
  CONSTRAINT `fk_submissions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_submissions_game` FOREIGN KEY (`game_id`) REFERENCES `games` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_submissions_team` FOREIGN KEY (`team_id`) REFERENCES `teams` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_submissions_challenge` FOREIGN KEY (`challenge_id`) REFERENCES `game_challenges` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_submissions_exercise` FOREIGN KEY (`exercise_id`) REFERENCES `exercises` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='判题提交记录表';

-- 13. 培训课程表
CREATE TABLE IF NOT EXISTS `courses` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '课程 ID',
  `title` VARCHAR(128) NOT NULL COMMENT '课程标题',
  `slug` VARCHAR(128) NOT NULL COMMENT '课程短标识',
  `summary` VARCHAR(512) NOT NULL COMMENT '课程摘要',
  `description` TEXT NOT NULL COMMENT '课程详细介绍',
  `tags_json` JSON NOT NULL COMMENT '课程标签数组',
  `teacher_name` VARCHAR(64) NOT NULL DEFAULT '安全研习编辑部' COMMENT '授课教师显示名',
  `status` VARCHAR(32) NOT NULL DEFAULT 'Published' COMMENT '发布状态',
  `created_at` BIGINT NOT NULL COMMENT '创建时间戳（毫秒）',
  `updated_at` BIGINT NOT NULL COMMENT '更新时间戳（毫秒）',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_courses_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='培训课程表';

-- 14. 课程章节表
CREATE TABLE IF NOT EXISTS `course_chapters` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '章节 ID',
  `course_id` INT NOT NULL COMMENT '所属课程 ID',
  `title` VARCHAR(128) NOT NULL COMMENT '章节标题',
  `summary` VARCHAR(512) NOT NULL COMMENT '章节摘要',
  `sort_order` INT NOT NULL DEFAULT 1 COMMENT '章序号',
  `content_type` VARCHAR(32) NOT NULL DEFAULT 'Markdown' COMMENT '内容类型',
  `content` LONGTEXT NOT NULL COMMENT '章节讲义正文',
  `is_published` TINYINT(1) NOT NULL DEFAULT 1 COMMENT '是否发布',
  PRIMARY KEY (`id`),
  KEY `idx_course_chapters_course_order` (`course_id`, `sort_order`),
  CONSTRAINT `fk_course_chapters_course` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='课程章节讲义表';

-- 15. 课程资源附件表
CREATE TABLE IF NOT EXISTS `course_resources` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '资源 ID',
  `course_id` INT NOT NULL COMMENT '所属课程 ID',
  `title` VARCHAR(128) NOT NULL COMMENT '资源名称',
  `description` VARCHAR(512) DEFAULT NULL COMMENT '资源说明',
  `resource_type` VARCHAR(32) NOT NULL DEFAULT 'File' COMMENT '资源类型',
  `file_name` VARCHAR(255) NOT NULL COMMENT '附件文件名',
  `sort_order` INT NOT NULL DEFAULT 1 COMMENT '排序号',
  `is_visible` TINYINT(1) NOT NULL DEFAULT 1 COMMENT '是否对学员可见',
  `created_at` BIGINT NOT NULL COMMENT '创建时间戳（毫秒）',
  PRIMARY KEY (`id`),
  KEY `idx_course_resources_course` (`course_id`, `sort_order`),
  CONSTRAINT `fk_course_resources_course` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='课程配套资源表';

-- 16. 课程章节实操题关联表
CREATE TABLE IF NOT EXISTS `course_challenges` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '关联 ID',
  `course_id` INT NOT NULL COMMENT '所属课程 ID',
  `chapter_id` INT NOT NULL COMMENT '所属章节 ID',
  `exercise_id` INT NOT NULL COMMENT '关联练习题 ID',
  `sort_order` INT NOT NULL DEFAULT 1 COMMENT '排序号',
  `is_required` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否本章必做',
  PRIMARY KEY (`id`),
  KEY `idx_course_challenges_course_chapter` (`course_id`, `chapter_id`),
  CONSTRAINT `fk_course_challenges_course` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_course_challenges_chapter` FOREIGN KEY (`chapter_id`) REFERENCES `course_chapters` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_course_challenges_exercise` FOREIGN KEY (`exercise_id`) REFERENCES `exercises` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='课程章节实操题关联表';

-- 17. 课程选课表
CREATE TABLE IF NOT EXISTS `course_enrollments` (
  `course_id` INT NOT NULL COMMENT '课程 ID',
  `user_id` CHAR(36) NOT NULL COMMENT '学员用户 ID',
  `status` ENUM('Pending', 'Approved', 'Rejected') NOT NULL DEFAULT 'Approved' COMMENT '选课状态',
  `apply_reason` VARCHAR(255) DEFAULT NULL COMMENT '报名说明',
  `enrolled_at` BIGINT NOT NULL COMMENT '选课时间戳（毫秒）',
  `updated_at` BIGINT NOT NULL COMMENT '更新时间戳（毫秒）',
  PRIMARY KEY (`course_id`, `user_id`),
  KEY `idx_course_enrollments_user` (`user_id`),
  CONSTRAINT `fk_course_enrollments_course` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_course_enrollments_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='学员选课记录表';

-- 18. 章节学习进度表
CREATE TABLE IF NOT EXISTS `chapter_progress` (
  `chapter_id` INT NOT NULL COMMENT '章节 ID',
  `user_id` CHAR(36) NOT NULL COMMENT '学员用户 ID',
  `course_id` INT NOT NULL COMMENT '所属课程 ID',
  `progress_status` ENUM('NotStarted', 'Learning', 'Completed') NOT NULL DEFAULT 'Learning' COMMENT '学习状态',
  `read_percent` INT NOT NULL DEFAULT 0 COMMENT '阅读进度百分比',
  `opened_at` BIGINT NOT NULL COMMENT '最近打开时间戳（毫秒）',
  `completed_at` BIGINT DEFAULT NULL COMMENT '完成时间戳（毫秒）',
  PRIMARY KEY (`chapter_id`, `user_id`),
  KEY `idx_chapter_progress_user_course` (`user_id`, `course_id`, `opened_at`),
  CONSTRAINT `fk_chapter_progress_chapter` FOREIGN KEY (`chapter_id`) REFERENCES `course_chapters` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_chapter_progress_course` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_chapter_progress_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='章节阅读与完成进度表';

-- 19. 每日学习签到表
CREATE TABLE IF NOT EXISTS `training_checkins` (
  `user_id` CHAR(36) NOT NULL COMMENT '用户 ID',
  `checkin_date` CHAR(10) NOT NULL COMMENT '签到日期（YYYY-MM-DD，东八区）',
  `checked_at` BIGINT NOT NULL COMMENT '签到时间戳（毫秒）',
  PRIMARY KEY (`user_id`, `checkin_date`),
  CONSTRAINT `fk_training_checkins_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='培训每日签到表';

-- 20. 平台公告表
CREATE TABLE IF NOT EXISTS `posts` (
  `id` VARCHAR(64) NOT NULL COMMENT '公告标识 ID',
  `title` VARCHAR(128) NOT NULL COMMENT '公告标题',
  `summary` VARCHAR(512) NOT NULL COMMENT '公告摘要',
  `content` LONGTEXT NOT NULL COMMENT '公告正文（Markdown）',
  `is_pinned` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否置顶',
  `tags_json` JSON NOT NULL COMMENT '公告标签数组',
  `author_name` VARCHAR(64) NOT NULL DEFAULT 'YINYU 教研组' COMMENT '发布者名称',
  `published_at` BIGINT NOT NULL COMMENT '发布时间戳（毫秒）',
  PRIMARY KEY (`id`),
  KEY `idx_posts_pinned_time` (`is_pinned`, `published_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='平台公告表';

SET FOREIGN_KEY_CHECKS = 1;
