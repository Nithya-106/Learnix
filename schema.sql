-- Run this file to set up your database
-- mysql -u root -p < schema.sql

CREATE DATABASE IF NOT EXISTS learning;
USE learning;

CREATE TABLE IF NOT EXISTS users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(50)  UNIQUE NOT NULL,
  email         VARCHAR(120) UNIQUE NOT NULL,
  password_hash VARCHAR(200) NOT NULL,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS learning_paths (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  user_id       INT NOT NULL,
  skill_goal    VARCHAR(500) NOT NULL,
  current_level VARCHAR(50)  NOT NULL,
  status        VARCHAR(20)  DEFAULT 'generating',
  llm_model     VARCHAR(100),
  tokens_used   INT          DEFAULT 0,
  error_message VARCHAR(1000),
  created_at    TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS milestones (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  path_id          INT  NOT NULL,
  milestone_order  INT  NOT NULL,
  title            VARCHAR(200) NOT NULL,
  description      TEXT,
  duration_weeks   INT  DEFAULT 1,
  skills_covered   JSON,
  resources        JSON,
  FOREIGN KEY (path_id) REFERENCES learning_paths(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS milestone_progress (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  path_id          INT     NOT NULL,
  milestone_order  INT     NOT NULL,
  completed        BOOLEAN DEFAULT FALSE,
  completed_at     TIMESTAMP NULL,
  UNIQUE KEY unique_progress (path_id, milestone_order),
  FOREIGN KEY (path_id) REFERENCES learning_paths(id) ON DELETE CASCADE
);
