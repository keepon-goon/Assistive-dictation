-- ============================================================
-- 小智写伴 · 后端数据库初始化脚本
-- 用途：新电脑 / 空数据库一键建表并初始化角色，保证注册流程可用
-- 用法：mysql -u root -p < init.sql
--       （库名默认 project1，与 application.yml 的 DB_URL 默认值一致）
-- 说明：全部使用 IF NOT EXISTS / ON DUPLICATE KEY，可在已有库上重复执行
-- ============================================================

CREATE DATABASE IF NOT EXISTS `project1`
    DEFAULT CHARACTER SET utf8mb4
    COLLATE utf8mb4_general_ci;

USE `project1`;

-- ---------- 用户表 ----------
CREATE TABLE IF NOT EXISTS `sys_user`
(
    `id`          BIGINT       NOT NULL AUTO_INCREMENT COMMENT '主键',
    `username`    VARCHAR(64)  NOT NULL COMMENT '登录名',
    `password`    VARCHAR(100) NOT NULL COMMENT 'BCrypt 密码哈希',
    `nickname`    VARCHAR(64)           DEFAULT NULL COMMENT '昵称',
    `phone`       VARCHAR(20)           DEFAULT NULL COMMENT '手机号',
    `email`       VARCHAR(128)          DEFAULT NULL COMMENT '邮箱',
    `status`      TINYINT      NOT NULL DEFAULT 1 COMMENT '1=启用 0=禁用',
    `create_time` DATETIME              DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    `update_time` DATETIME              DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_sys_user_username` (`username`)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4 COMMENT ='用户表';

-- ---------- 角色表 ----------
CREATE TABLE IF NOT EXISTS `sys_role`
(
    `id`          BIGINT      NOT NULL AUTO_INCREMENT COMMENT '主键',
    `role_name`   VARCHAR(64) NOT NULL COMMENT '角色名称',
    `role_code`   VARCHAR(64) NOT NULL COMMENT '角色编码',
    `create_time` DATETIME             DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    `update_time` DATETIME             DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_sys_role_code` (`role_code`)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4 COMMENT ='角色表';

-- ---------- 用户-角色关联表 ----------
CREATE TABLE IF NOT EXISTS `sys_user_role`
(
    `id`      BIGINT NOT NULL AUTO_INCREMENT COMMENT '主键',
    `user_id` BIGINT NOT NULL COMMENT '用户ID',
    `role_id` BIGINT NOT NULL COMMENT '角色ID',
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_sys_user_role` (`user_id`, `role_id`)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4 COMMENT ='用户-角色关联表';

-- ---------- 初始化角色 ----------
-- 注册流程依赖 USER 角色，缺失会导致注册失败，必须初始化
INSERT INTO `sys_role` (`role_code`, `role_name`)
VALUES ('USER', '普通用户')
ON DUPLICATE KEY UPDATE `role_name` = VALUES(`role_name`);

INSERT INTO `sys_role` (`role_code`, `role_name`)
VALUES ('ADMIN', '管理员')
ON DUPLICATE KEY UPDATE `role_name` = VALUES(`role_name`);
