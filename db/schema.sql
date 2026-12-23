-- =============================================================================
-- รัฐไทยก้าวหน้า — PostgreSQL Schema (Neon Postgres)
-- 11 ตาราง: Auth (3), Survey & Voices (2), Cabinet & AI (3), Reports & Analytics (3)
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. ผู้ดูแลระบบ (Admin Users)
CREATE TABLE IF NOT EXISTS admin_users (
  id            SERIAL PRIMARY KEY,
  username      VARCHAR(64)  NOT NULL UNIQUE,
  password_hash TEXT         NOT NULL,
  display_name  VARCHAR(120) NOT NULL DEFAULT 'ผู้ดูแลระบบ',
  role          VARCHAR(32)  NOT NULL DEFAULT 'admin',
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  last_login_at TIMESTAMPTZ
);

-- 2. เซสชันล็อกอินฝั่งเซิร์ฟเวอร์ (Admin Sessions — Opaque Bearer Token Hash)
CREATE TABLE IF NOT EXISTS admin_sessions (
  id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id    INTEGER      NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  token_hash  VARCHAR(64)  NOT NULL UNIQUE,
  user_agent  VARCHAR(255) NOT NULL DEFAULT '',
  expires_at  TIMESTAMPTZ  NOT NULL,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_admin_id   ON admin_sessions (admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires_at ON admin_sessions (expires_at);

-- 2.1 ประวัติเข้าสู่ระบบแอดมิน (Admin Login Events) — ใช้นับเพื่อจำกัดการเดารหัสด้วย
--     ไม่เก็บ IP จริง (แฮชด้วยกุญแจลับ) ไม่เก็บชื่อผู้ใช้ที่พิมพ์ผิด · เกิน 90 วันลบเองตอนล็อกอิน
CREATE TABLE IF NOT EXISTS admin_login_events (
  id         SERIAL       PRIMARY KEY,
  event      VARCHAR(24)  NOT NULL CHECK (event IN ('success', 'failed', 'blocked', 'password_changed', 'password_failed')),
  admin_id   INTEGER      REFERENCES admin_users(id) ON DELETE SET NULL,
  ip_hash    VARCHAR(64)  NOT NULL,
  user_agent VARCHAR(255) NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_admin_login_events_ip ON admin_login_events (ip_hash, created_at DESC);

-- 3. คำตอบแบบประเมินความพึงพอใจ (Survey Responses)
CREATE TABLE IF NOT EXISTS survey_responses (
  id             SERIAL       PRIMARY KEY,
  gender         VARCHAR(40)  NOT NULL,
  age            VARCHAR(40)  NOT NULL,
  status         VARCHAR(80)  NOT NULL,
  freq           VARCHAR(60)  NOT NULL,
  ratings        JSONB        NOT NULL CHECK (jsonb_typeof(ratings) = 'array' AND jsonb_array_length(ratings) = 16),
  avg_score      NUMERIC(3,2) NOT NULL,
  comment        TEXT         NOT NULL DEFAULT '',
  edited_comment TEXT,
  is_hidden      BOOLEAN      NOT NULL DEFAULT FALSE,
  ip_hash        VARCHAR(64),
  legacy_key     VARCHAR(128) UNIQUE,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_survey_responses_created_at ON survey_responses (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_survey_responses_is_hidden  ON survey_responses (is_hidden);

-- 4. การ์ดเสียงผู้ใช้หน้าแรก (Voice Cards — แทน hub/data/voices-config.json)
CREATE TABLE IF NOT EXISTS voice_cards (
  id         SERIAL       PRIMARY KEY,
  slug       VARCHAR(64)  NOT NULL UNIQUE,
  badge      VARCHAR(16)  NOT NULL DEFAULT '★',
  name       VARCHAR(200) NOT NULL,
  role       VARCHAR(200) NOT NULL DEFAULT '',
  text       TEXT         NOT NULL,
  sort_order INTEGER      NOT NULL DEFAULT 100,
  is_hidden  BOOLEAN      NOT NULL DEFAULT FALSE,
  updated_by INTEGER      REFERENCES admin_users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_voice_cards_sort ON voice_cards (sort_order ASC, id ASC);

-- 5. กระทรวง 20 กระทรวง (Cabinet Ministries)
CREATE TABLE IF NOT EXISTS cabinet_ministries (
  id          VARCHAR(4)   PRIMARY KEY,
  name        VARCHAR(200) NOT NULL,
  short_name  VARCHAR(80)  NOT NULL,
  description TEXT         NOT NULL DEFAULT '',
  org_count   INTEGER      NOT NULL DEFAULT 0,
  emblem_file VARCHAR(80)  NOT NULL DEFAULT '',
  sort_order  INTEGER      NOT NULL DEFAULT 0,
  updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 6. คณะรัฐมนตรี + ประวัติรายบุคคล (Cabinet Ministers)
CREATE TABLE IF NOT EXISTS cabinet_ministers (
  id              SERIAL       PRIMARY KEY,
  ministry_id     VARCHAR(4)   NOT NULL REFERENCES cabinet_ministries(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  full_name       VARCHAR(160) NOT NULL,
  rank_title      VARCHAR(60)  NOT NULL DEFAULT '',
  role_code       VARCHAR(20)  NOT NULL CHECK (role_code IN ('pm', 'dpm', 'pmo', 'minister', 'deputy')),
  is_deputy_pm    BOOLEAN      NOT NULL DEFAULT FALSE,
  extra_title     VARCHAR(200) NOT NULL DEFAULT '',
  party           VARCHAR(160) NOT NULL DEFAULT '',
  birth_date_text VARCHAR(80)  NOT NULL DEFAULT '',
  age_text        VARCHAR(40)  NOT NULL DEFAULT '',
  province        VARCHAR(120) NOT NULL DEFAULT '',
  education       TEXT         NOT NULL DEFAULT '',
  experience      TEXT         NOT NULL DEFAULT '',
  photo_file      VARCHAR(160) NOT NULL DEFAULT '',
  source_url      TEXT         NOT NULL DEFAULT '',
  sort_order      INTEGER      NOT NULL DEFAULT 100,
  is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
  updated_by      INTEGER      REFERENCES admin_users(id) ON DELETE SET NULL,
  updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE (ministry_id, full_name)
);
CREATE INDEX IF NOT EXISTS idx_cabinet_ministers_ministry ON cabinet_ministers (ministry_id, sort_order ASC);
CREATE INDEX IF NOT EXISTS idx_cabinet_ministers_active   ON cabinet_ministers (is_active);

-- 7. คลังข้อมูลอ้างอิงกลางของผู้ช่วย AI (AI Knowledge Base)
CREATE TABLE IF NOT EXISTS ai_knowledge (
  id         SERIAL       PRIMARY KEY,
  topic_key  VARCHAR(64)  NOT NULL UNIQUE,
  title      VARCHAR(200) NOT NULL,
  content    TEXT         NOT NULL,
  sort_order INTEGER      NOT NULL DEFAULT 100,
  is_active  BOOLEAN      NOT NULL DEFAULT TRUE,
  updated_by INTEGER      REFERENCES admin_users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ai_knowledge_sort ON ai_knowledge (sort_order ASC, id ASC);

-- 8. รายงานแจ้งข้อมูลผิด / เสนอแก้ไขจากผู้ใช้ (Data Reports)
CREATE TABLE IF NOT EXISTS data_reports (
  id            SERIAL       PRIMARY KEY,
  page_path     VARCHAR(255) NOT NULL,
  section_name  VARCHAR(200) NOT NULL DEFAULT '',
  category      VARCHAR(60)  NOT NULL DEFAULT 'ข้อมูลคลาดเคลื่อน',
  description   TEXT         NOT NULL,
  reference_url TEXT         NOT NULL DEFAULT '',
  reporter_name VARCHAR(120) NOT NULL DEFAULT '',
  status        VARCHAR(24)  NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_review', 'resolved', 'dismissed')),
  admin_note    TEXT         NOT NULL DEFAULT '',
  resolved_by   INTEGER      REFERENCES admin_users(id) ON DELETE SET NULL,
  ip_hash       VARCHAR(64),
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_data_reports_status_created ON data_reports (status, created_at DESC);

-- 9. สถิติยอดเข้าชมรายวันแบบไม่เก็บข้อมูลส่วนบุคคล (Page Views Daily — PDPA Friendly)
CREATE TABLE IF NOT EXISTS page_views_daily (
  page_path       VARCHAR(255) NOT NULL,
  view_date       DATE         NOT NULL,
  views           INTEGER      NOT NULL DEFAULT 0,
  unique_sessions INTEGER      NOT NULL DEFAULT 0,
  updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  PRIMARY KEY (page_path, view_date)
);
CREATE INDEX IF NOT EXISTS idx_page_views_daily_date ON page_views_daily (view_date DESC);

-- 10. สถิติคำถามผู้ช่วย AI (AI Chat Analytics Logs)
CREATE TABLE IF NOT EXISTS ai_chat_logs (
  id               SERIAL       PRIMARY KEY,
  model            VARCHAR(80)  NOT NULL,
  question_preview VARCHAR(240) NOT NULL DEFAULT '',
  page_path        VARCHAR(255) NOT NULL DEFAULT '',
  response_ms      INTEGER      NOT NULL DEFAULT 0,
  status_code      INTEGER      NOT NULL DEFAULT 200,
  is_error         BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ai_chat_logs_created ON ai_chat_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_chat_logs_model   ON ai_chat_logs (model);
