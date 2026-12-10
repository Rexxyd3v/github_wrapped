-- TiDB 6.6+ / MySQL 8 compatible. Run with: npm run db:migrate
-- All timestamps are UTC epoch milliseconds, avoiding server timezone ambiguity.
-- Run these two statements for a standalone setup in MySQL Workbench.
CREATE DATABASE IF NOT EXISTS github_wrapped DEFAULT CHARACTER SET utf8mb4;
USE github_wrapped;

-- Table definitions
CREATE TABLE IF NOT EXISTS users (
  firebase_uid VARCHAR(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL PRIMARY KEY,
  github_id VARCHAR(32) NOT NULL UNIQUE,
  github_username VARCHAR(39) NOT NULL,
  display_name VARCHAR(255) NOT NULL,
  avatar_url VARCHAR(2048) NOT NULL,
  deletion_pending BOOLEAN NOT NULL DEFAULT FALSE,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS reports (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id VARCHAR(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  github_username VARCHAR(39) NOT NULL,
  year SMALLINT NOT NULL,
  payload JSON NOT NULL,
  visibility VARCHAR(7) NOT NULL DEFAULT 'private',
  listed BOOLEAN NOT NULL DEFAULT FALSE,
  share_id CHAR(36) UNIQUE,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL,
  UNIQUE KEY reports_owner_developer_year (user_id,github_username,year),
  INDEX reports_owner_year (user_id,year),
  INDEX reports_discovery (visibility,listed,updated_at),
  CONSTRAINT reports_user FOREIGN KEY (user_id) REFERENCES users(firebase_uid) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS github_credentials (
  user_id VARCHAR(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL PRIMARY KEY,
  encrypted_token TEXT NOT NULL,
  updated_at BIGINT NOT NULL,
  CONSTRAINT credentials_user FOREIGN KEY (user_id) REFERENCES users(firebase_uid) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS report_cache (
  cache_key VARCHAR(160) NOT NULL PRIMARY KEY,
  payload JSON NOT NULL,
  expires_at BIGINT NOT NULL,
  INDEX cache_expiry (expires_at)
);

CREATE TABLE IF NOT EXISTS rate_limits (
  bucket_key CHAR(64) NOT NULL PRIMARY KEY,
  requests INT NOT NULL,
  expires_at BIGINT NOT NULL,
  INDEX rate_limit_expiry (expires_at)
);
