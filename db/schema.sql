-- =============================================================================
-- รัฐไทยก้าวหน้า — PostgreSQL Schema (Neon Postgres 18)
-- 19 ตาราง: Auth/Security (3), Survey & Voices (2), Cabinet & AI/RAG (5),
--           Reports & Analytics (3), Storage/Site CMS/Health/Audit (6)
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS vector;

-- 1. ผู้ดูแลระบบ (Admin Users)
CREATE TABLE IF NOT EXISTS admin_users (
  id            SERIAL PRIMARY KEY,
  username      VARCHAR(64)  NOT NULL UNIQUE,
  password_hash TEXT         NOT NULL,
  display_name  VARCHAR(120) NOT NULL DEFAULT 'ผู้ดูแลระบบ',
  role          VARCHAR(32)  NOT NULL DEFAULT 'admin',
  is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
  totp_secret   TEXT,
  totp_enabled  BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  last_login_at TIMESTAMPTZ
);
ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS is_active    BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS totp_secret  TEXT;
ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS totp_enabled BOOLEAN NOT NULL DEFAULT FALSE;

-- 2. เซสชันล็อกอินฝั่งเซิร์ฟเวอร์ (Admin Sessions — Opaque Bearer Token Hash)
CREATE TABLE IF NOT EXISTS admin_sessions (
  id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id     INTEGER      NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  token_hash   VARCHAR(64)  NOT NULL UNIQUE,
  user_agent   VARCHAR(255) NOT NULL DEFAULT '',
  ip_hash      VARCHAR(64)  NOT NULL DEFAULT '',
  last_seen_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  expires_at   TIMESTAMPTZ  NOT NULL,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
ALTER TABLE admin_sessions ADD COLUMN IF NOT EXISTS ip_hash      VARCHAR(64) NOT NULL DEFAULT '';
ALTER TABLE admin_sessions ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
CREATE INDEX IF NOT EXISTS idx_admin_sessions_admin_id   ON admin_sessions (admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires_at ON admin_sessions (expires_at);

-- 2.1 ประวัติเข้าสู่ระบบแอดมิน (Admin Login Events)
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

-- 4. การ์ดเสียงผู้ใช้หน้าแรก (Voice Cards)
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
  photo_file      VARCHAR(240) NOT NULL DEFAULT '',
  source_url      TEXT         NOT NULL DEFAULT '',
  sort_order      INTEGER      NOT NULL DEFAULT 100,
  is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
  updated_by      INTEGER      REFERENCES admin_users(id) ON DELETE SET NULL,
  updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE (ministry_id, full_name)
);
ALTER TABLE cabinet_ministers ALTER COLUMN photo_file TYPE VARCHAR(240);
CREATE INDEX IF NOT EXISTS idx_cabinet_ministers_ministry ON cabinet_ministers (ministry_id, sort_order ASC);
CREATE INDEX IF NOT EXISTS idx_cabinet_ministers_active   ON cabinet_ministers (is_active);

-- 7. คลังข้อมูลอ้างอิงกลางของผู้ช่วย AI (AI Knowledge Base)
CREATE TABLE IF NOT EXISTS ai_knowledge (
  id              SERIAL       PRIMARY KEY,
  topic_key       VARCHAR(64)  NOT NULL UNIQUE,
  title           VARCHAR(200) NOT NULL,
  content         TEXT         NOT NULL,
  search_keywords TEXT         NOT NULL DEFAULT '',
  doc_source      VARCHAR(120) NOT NULL DEFAULT '',
  sort_order      INTEGER      NOT NULL DEFAULT 100,
  is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
  updated_by      INTEGER      REFERENCES admin_users(id) ON DELETE SET NULL,
  updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
ALTER TABLE ai_knowledge ADD COLUMN IF NOT EXISTS search_keywords TEXT NOT NULL DEFAULT '';
ALTER TABLE ai_knowledge ADD COLUMN IF NOT EXISTS doc_source      VARCHAR(120) NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS idx_ai_knowledge_sort ON ai_knowledge (sort_order ASC, id ASC);

-- 8. รายงานแจ้งข้อมูลผิด / เสนอแก้ไขจากผู้ใช้ (Data Reports)
CREATE TABLE IF NOT EXISTS data_reports (
  id                  SERIAL       PRIMARY KEY,
  page_path           VARCHAR(255) NOT NULL,
  section_name        VARCHAR(200) NOT NULL DEFAULT '',
  category            VARCHAR(60)  NOT NULL DEFAULT 'ข้อมูลคลาดเคลื่อน',
  description         TEXT         NOT NULL,
  reference_url       TEXT         NOT NULL DEFAULT '',
  reporter_name       VARCHAR(120) NOT NULL DEFAULT '',
  attachment_key      VARCHAR(255) NOT NULL DEFAULT '',
  status              VARCHAR(24)  NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_review', 'resolved', 'dismissed')),
  admin_note          TEXT         NOT NULL DEFAULT '',
  is_public_changelog BOOLEAN      NOT NULL DEFAULT FALSE,
  public_summary      TEXT         NOT NULL DEFAULT '',
  resolved_by         INTEGER      REFERENCES admin_users(id) ON DELETE SET NULL,
  ip_hash             VARCHAR(64),
  created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
ALTER TABLE data_reports ADD COLUMN IF NOT EXISTS attachment_key      VARCHAR(255) NOT NULL DEFAULT '';
ALTER TABLE data_reports ADD COLUMN IF NOT EXISTS is_public_changelog BOOLEAN      NOT NULL DEFAULT FALSE;
ALTER TABLE data_reports ADD COLUMN IF NOT EXISTS public_summary      TEXT         NOT NULL DEFAULT '';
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

-- 10. สถิติคำถามผู้ช่วย AI + ผลตอบรับ 👍/👎 (AI Chat Analytics Logs)
CREATE TABLE IF NOT EXISTS ai_chat_logs (
  id                    SERIAL       PRIMARY KEY,
  model                 VARCHAR(80)  NOT NULL,
  question_preview      VARCHAR(240) NOT NULL DEFAULT '',
  reply_preview         VARCHAR(320) NOT NULL DEFAULT '',
  page_path             VARCHAR(255) NOT NULL DEFAULT '',
  response_ms           INTEGER      NOT NULL DEFAULT 0,
  status_code           INTEGER      NOT NULL DEFAULT 200,
  is_error              BOOLEAN      NOT NULL DEFAULT FALSE,
  is_no_answer          BOOLEAN      NOT NULL DEFAULT FALSE,
  feedback              SMALLINT     CHECK (feedback IN (-1, 1)),
  feedback_note         VARCHAR(300) NOT NULL DEFAULT '',
  promoted_knowledge_id INTEGER      REFERENCES ai_knowledge(id) ON DELETE SET NULL,
  created_at            TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
ALTER TABLE ai_chat_logs ADD COLUMN IF NOT EXISTS reply_preview         VARCHAR(320) NOT NULL DEFAULT '';
ALTER TABLE ai_chat_logs ADD COLUMN IF NOT EXISTS is_no_answer          BOOLEAN      NOT NULL DEFAULT FALSE;
ALTER TABLE ai_chat_logs ADD COLUMN IF NOT EXISTS feedback              SMALLINT;
ALTER TABLE ai_chat_logs ADD COLUMN IF NOT EXISTS feedback_note         VARCHAR(300) NOT NULL DEFAULT '';
ALTER TABLE ai_chat_logs ADD COLUMN IF NOT EXISTS promoted_knowledge_id INTEGER      REFERENCES ai_knowledge(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_ai_chat_logs_created ON ai_chat_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_chat_logs_model   ON ai_chat_logs (model);

-- 11. ทะเบียนไฟล์ที่อัปโหลดขึ้น Neon Object Storage (Bucket: uploads)
CREATE TABLE IF NOT EXISTS uploaded_files (
  id            SERIAL       PRIMARY KEY,
  object_key    VARCHAR(255) NOT NULL UNIQUE,
  scope         VARCHAR(32)  NOT NULL CHECK (scope IN ('cabinet', 'report', 'banner', 'doc')),
  original_name VARCHAR(200) NOT NULL DEFAULT '',
  content_type  VARCHAR(80)  NOT NULL DEFAULT 'application/octet-stream',
  byte_size     INTEGER      NOT NULL DEFAULT 0,
  uploaded_by   INTEGER      REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_uploaded_files_scope ON uploaded_files (scope, created_at DESC);

-- 12. แถบประกาศ / โหมดพิเศษหน้าเว็บ (Site Banners)
CREATE TABLE IF NOT EXISTS site_banners (
  id           SERIAL       PRIMARY KEY,
  title        VARCHAR(180) NOT NULL,
  message_th   TEXT         NOT NULL,
  message_en   TEXT         NOT NULL DEFAULT '',
  link_url     TEXT         NOT NULL DEFAULT '',
  link_label   VARCHAR(100) NOT NULL DEFAULT '',
  image_key    VARCHAR(255) NOT NULL DEFAULT '',
  tone         VARCHAR(24)  NOT NULL DEFAULT 'info' CHECK (tone IN ('info', 'warn', 'urgent', 'mourning', 'success')),
  target_pages VARCHAR(180) NOT NULL DEFAULT 'all',
  starts_at    TIMESTAMPTZ,
  ends_at      TIMESTAMPTZ,
  dismissible  BOOLEAN      NOT NULL DEFAULT TRUE,
  is_active    BOOLEAN      NOT NULL DEFAULT TRUE,
  sort_order   INTEGER      NOT NULL DEFAULT 50,
  updated_by   INTEGER      REFERENCES admin_users(id) ON DELETE SET NULL,
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_site_banners_active ON site_banners (is_active, sort_order ASC);

-- 13. การตั้งค่าระบบกลาง / AI Config / Static Overrides (Site Settings JSONB)
CREATE TABLE IF NOT EXISTS site_settings (
  setting_key VARCHAR(64) PRIMARY KEY,
  value       JSONB       NOT NULL DEFAULT '{}'::jsonb,
  updated_by  INTEGER     REFERENCES admin_users(id) ON DELETE SET NULL,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO site_settings (setting_key, value)
VALUES (
  'site_controls',
  '{"maintenance_mode":false,"maintenance_message":"เว็บไซต์อยู่ระหว่างปรับปรุงข้อมูลบางส่วน ขออภัยในความไม่สะดวกครับ","alert_on_report":true,"alert_on_api_down":true,"weekly_digest_enabled":true,"data_updated_labels":{"cabinet":"","election":"","structure":"","stats":""}}'::jsonb
)
ON CONFLICT (setting_key) DO NOTHING;

INSERT INTO site_settings (setting_key, value)
VALUES (
  'ai_config',
  '{"primary_model":"gemini-3.6-flash","fallback_model":"gemini-flash-latest","daily_limit":400,"rag_enabled":true,"rag_top_k":4,"maintenance_ai":false,"prompt_header":""}'::jsonb
)
ON CONFLICT (setting_key) DO NOTHING;

INSERT INTO site_settings (setting_key, value)
VALUES (
  'static_overrides',
  '{"parliament_speaker":"โสภณ ซารัมย์ (ภูมิใจไทย)","deputy_speaker_1":"มัลลิกา จิระพันธุ์วาณิช","deputy_speaker_2":"เลิศศักดิ์ พัฒนชัยกุล","senate_president":"มงคล สุระสัจจะ","bkk_governor":"ชัชชาติ สิทธิพันธุ์","custom_note":""}'::jsonb
)
ON CONFLICT (setting_key) DO NOTHING;

-- 14. เอกสารคลังความรู้ RAG (AI Documents)
CREATE TABLE IF NOT EXISTS ai_documents (
  id          SERIAL       PRIMARY KEY,
  slug        VARCHAR(80)  NOT NULL UNIQUE,
  title       VARCHAR(220) NOT NULL,
  category    VARCHAR(80)  NOT NULL DEFAULT 'เอกสารอ้างอิง',
  source_name VARCHAR(200) NOT NULL DEFAULT '',
  object_key  VARCHAR(255) NOT NULL DEFAULT '',
  raw_text    TEXT         NOT NULL DEFAULT '',
  chunk_count INTEGER      NOT NULL DEFAULT 0,
  is_active   BOOLEAN      NOT NULL DEFAULT TRUE,
  updated_by  INTEGER      REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 15. ชิ้นส่วนเอกสาร RAG สำหรับค้นหา (AI Document Chunks — pg_trgm + optional pgvector)
CREATE TABLE IF NOT EXISTS ai_doc_chunks (
  id          SERIAL       PRIMARY KEY,
  document_id INTEGER      NOT NULL REFERENCES ai_documents(id) ON DELETE CASCADE,
  chunk_index INTEGER      NOT NULL,
  heading     VARCHAR(220) NOT NULL DEFAULT '',
  content     TEXT         NOT NULL,
  keywords    TEXT         NOT NULL DEFAULT '',
  char_len    INTEGER      NOT NULL DEFAULT 0,
  embedding   vector(768),
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE (document_id, chunk_index)
);
CREATE INDEX IF NOT EXISTS idx_ai_doc_chunks_doc     ON ai_doc_chunks (document_id, chunk_index);
CREATE INDEX IF NOT EXISTS idx_ai_doc_chunks_trgm    ON ai_doc_chunks USING GIN (content gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_ai_doc_chunks_kw_trgm ON ai_doc_chunks USING GIN (keywords gin_trgm_ops);

-- 16. ประวัติตรวจสุขภาพ API ภายนอก (API Health Checks)
CREATE TABLE IF NOT EXISTS api_health_checks (
  id          SERIAL       PRIMARY KEY,
  api_name    VARCHAR(40)  NOT NULL,
  ok          BOOLEAN      NOT NULL DEFAULT FALSE,
  status_code INTEGER      NOT NULL DEFAULT 0,
  latency_ms  INTEGER      NOT NULL DEFAULT 0,
  error_msg   VARCHAR(300) NOT NULL DEFAULT '',
  checked_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_api_health_name_time ON api_health_checks (api_name, checked_at DESC);
CREATE INDEX IF NOT EXISTS idx_api_health_time      ON api_health_checks (checked_at DESC);

-- 17. แคชสำรองข้อมูล API ภายนอก (API Fallback Cache)
CREATE TABLE IF NOT EXISTS api_fallback_cache (
  api_name     VARCHAR(40)  NOT NULL,
  cache_key    VARCHAR(160) NOT NULL DEFAULT 'default',
  payload      JSONB        NOT NULL,
  content_type VARCHAR(80)  NOT NULL DEFAULT 'application/json',
  byte_size    INTEGER      NOT NULL DEFAULT 0,
  fetched_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  PRIMARY KEY (api_name, cache_key)
);

-- 18. ประวัติการแก้ไขและข้อมูลก่อนแก้สำหรับย้อนกลับ (Audit Logs & Version Snapshots)
CREATE TABLE IF NOT EXISTS audit_logs (
  id             SERIAL       PRIMARY KEY,
  admin_id       INTEGER      REFERENCES admin_users(id) ON DELETE SET NULL,
  admin_username VARCHAR(64)  NOT NULL DEFAULT '',
  action         VARCHAR(24)  NOT NULL CHECK (action IN ('create', 'update', 'delete', 'rollback', 'security', 'cron')),
  resource_type  VARCHAR(40)  NOT NULL,
  resource_id    VARCHAR(80)  NOT NULL DEFAULT '',
  summary        VARCHAR(300) NOT NULL DEFAULT '',
  before_data    JSONB,
  after_data     JSONB,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created  ON audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_resource ON audit_logs (resource_type, created_at DESC);
