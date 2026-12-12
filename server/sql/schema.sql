-- ============================================================
-- 趣聚 · 数据库建表脚本
-- MySQL 8.0+，字符集 utf8mb4
-- 用法：mysql -u root -p < sql/schema.sql
-- ============================================================

CREATE DATABASE IF NOT EXISTS `quju`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE `quju`;

-- ------------------------------------------------------------
-- 用户表
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id`         VARCHAR(32)  NOT NULL COMMENT '内部用户ID',
  `openid`     VARCHAR(64)  NOT NULL COMMENT '微信 openid',
  `unionid`    VARCHAR(64)  DEFAULT NULL COMMENT '微信 unionid（开放平台才有）',
  `nickname`   VARCHAR(64)  NOT NULL DEFAULT '' COMMENT '昵称',
  `avatar`     VARCHAR(512) NOT NULL DEFAULT '' COMMENT '头像URL',
  `created_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_openid` (`openid`),
  KEY `idx_unionid` (`unionid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户';

-- ------------------------------------------------------------
-- 活动表
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `events` (
  `id`            VARCHAR(32)   NOT NULL COMMENT '活动ID',
  `host_id`       VARCHAR(32)   NOT NULL COMMENT '发起人 users.id',
  `title`         VARCHAR(80)   NOT NULL COMMENT '标题',
  `cover`         VARCHAR(512)  NOT NULL DEFAULT '' COMMENT '封面图URL',
  `category`      VARCHAR(16)   NOT NULL COMMENT '分类',
  `location_name` VARCHAR(100)  NOT NULL COMMENT '展示地名',
  `address`       VARCHAR(200)  NOT NULL DEFAULT '' COMMENT '详细地址',
  `latitude`      DECIMAL(10,6) DEFAULT NULL,
  `longitude`     DECIMAL(10,6) DEFAULT NULL,
  `start_time`    DATETIME      NOT NULL COMMENT '开始时间',
  `end_time`      DATETIME      NOT NULL COMMENT '结束时间',
  `capacity`      INT           NOT NULL DEFAULT 0 COMMENT '人数上限',
  `joined_count`  INT           NOT NULL DEFAULT 0 COMMENT '已报名数（冗余加速字段）',
  `fee`           INT           NOT NULL DEFAULT 0 COMMENT '人均费用（元），0为免费',
  `description`   TEXT          NOT NULL COMMENT '活动详情',
  `status`        VARCHAR(16)   NOT NULL DEFAULT 'published' COMMENT 'published/cancelled/deleted',
  `created_at`    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_status_start` (`status`, `start_time`),
  KEY `idx_category` (`category`),
  KEY `idx_host` (`host_id`),
  KEY `idx_end_time` (`end_time`),
  CONSTRAINT `fk_events_host` FOREIGN KEY (`host_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='活动';

-- ------------------------------------------------------------
-- 报名表
-- 唯一索引 uk_event_user 是防重复报名的最后一道防线
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `enrollments` (
  `id`         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `event_id`   VARCHAR(32) NOT NULL,
  `user_id`    VARCHAR(32) NOT NULL,
  `status`     VARCHAR(16) NOT NULL DEFAULT 'joined' COMMENT 'joined/cancelled',
  `created_at` DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '首次报名时间',
  `updated_at` DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_event_user` (`event_id`, `user_id`),
  KEY `idx_event_status` (`event_id`, `status`),
  KEY `idx_user_status` (`user_id`, `status`),
  CONSTRAINT `fk_enroll_event` FOREIGN KEY (`event_id`) REFERENCES `events` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_enroll_user`  FOREIGN KEY (`user_id`)  REFERENCES `users` (`id`)  ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='报名记录';
