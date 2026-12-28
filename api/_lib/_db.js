'use strict';
/**
 * api/_lib/_db.js — ตัวช่วยกลางสำหรับ Neon Postgres, CORS, Auth + RBAC, Audit Log, Site Settings, Rate Limit, CSV
 */
const crypto = require('crypto');

if (!process.env.VERCEL && !process.env.DATABASE_URL) {
  try { require('../../db/env-loader').loadEnvFiles(); } catch (_) {}
}

let _sql = null;
function createPgTaggedSql(url) {
  const { Pool } = require('pg');
  const pool = new Pool({
    connectionString: url,
    max: 5,
    ssl: /sslmode=disable/i.test(url) ? false : { rejectUnauthorized: false },
  });
  try {
    const { attachDatabasePool } = require('@neon/functions');
    attachDatabasePool(pool);
  } catch (_) {
    pool.on('error', (err) => console.error('[pg pool] idle error:', err.message));
  }

  function sql(strings, ...values) {
    let text = strings[0];
    for (let i = 0; i < values.length; i++) {
      text += '$' + (i + 1) + strings[i + 1];
    }
    return pool.query(text, values).then((r) => r.rows);
  }
  sql.query = (text, params) => pool.query(text, params).then((r) => r.rows);
  sql.pool = pool;
  return sql;
}

function getSql() {
  if (!_sql) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('ยังไม่ได้ตั้งค่า DATABASE_URL ใน Environment Variables');
    try {
      _sql = createPgTaggedSql(url);
    } catch (_) {
      const { neon } = require('@neondatabase/serverless');
      _sql = neon(url);
    }
  }
  return _sql;
}

const ALLOWED_ORIGINS = new Set([
  'https://nuttapatchuajeen-hue.github.io',
  'https://ratthai-kaona.vercel.app',
  'https://thaigovernmentdata.netlify.app',
  'https://ratthai-kaona.netlify.app',
  'http://localhost:3333',
  'http://127.0.0.1:3333',
  'http://localhost:5599',
  'http://localhost:8123',
  'http://localhost:8888',
]);

function isAllowedOrigin(origin) {
  if (!origin) return true;
  if (ALLOWED_ORIGINS.has(origin)) return true;
  if (/^https:\/\/ratthai-kaona[a-z0-9-]*\.vercel\.app$/i.test(origin)) return true;
  if (/^http:\/\/(localhost|127\.0\.0\.1):\d{2,5}$/i.test(origin)) return true;
  return false;
}

function applyCors(req, res, methods) {
  const origin = String(req.headers.origin || '');
  const allowed = isAllowedOrigin(origin);
  if (origin && allowed) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  } else if (!origin) {
    res.setHeader('Access-Control-Allow-Origin', '*');
  }
  res.setHeader('Access-Control-Allow-Methods', methods || 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Max-Age', '86400');

  if (req.method === 'OPTIONS') {
    res.statusCode = allowed ? 204 : 403;
    res.end();
    return { handled: true, allowed };
  }
  if (origin && !allowed) {
    sendJson(res, 403, { error: 'Origin not allowed' });
    return { handled: true, allowed: false };
  }
  return { handled: false, allowed: true };
}

function sendJson(res, status, obj, cacheControl) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', cacheControl || 'no-store');
  res.end(JSON.stringify(obj));
}

function getQuery(req) {
  const out = Object.assign({}, req.query || {});
  try {
    const u = new URL(req.url || '/', 'http://localhost');
    for (const [k, v] of u.searchParams.entries()) {
      if (out[k] === undefined) out[k] = v;
    }
  } catch (_) {}
  return out;
}

async function readJson(req, maxBytes) {
  const cap = maxBytes || 256 * 1024;
  const b = req.body;
  if (b && typeof b === 'object' && !Buffer.isBuffer(b)) return b;
  let raw = typeof b === 'string' ? b : Buffer.isBuffer(b) ? b.toString('utf8') : '';
  if (!raw && b === undefined && typeof req.on === 'function') {
    raw = await new Promise((resolve, reject) => {
      const chunks = [];
      let total = 0;
      req.on('data', (c) => {
        total += c.length;
        if (total > cap) { reject(new Error('PAYLOAD_TOO_LARGE')); return; }
        chunks.push(c);
      });
      req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
      req.on('error', reject);
    });
  }
  if (!raw || !raw.trim()) return {};
  return JSON.parse(raw);
}

function sha256(str) {
  return crypto.createHash('sha256').update(String(str)).digest('hex');
}

function hashPassword(plain) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(plain), salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

function verifyPassword(plain, stored) {
  if (!stored || typeof stored !== 'string') return false;
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hex] = parts;
  const derived = crypto.scryptSync(String(plain), salt, 64);
  const expected = Buffer.from(hex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function getClientIp(req) {
  const xff = String(req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || '');
  if (xff) return xff.split(',')[0].trim();
  return (req.socket && req.socket.remoteAddress) || 'unknown';
}

function hashIpDaily(req) {
  const day = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
  const salt = process.env.IP_HASH_SALT || 'ratthai-kaona-pdpa-salt';
  return sha256(`${getClientIp(req)}|${day}|${salt}`).slice(0, 32);
}

function networkHash(req) {
  let ip = getClientIp(req);
  if (ip.includes(':') && !ip.includes('.')) {
    const [left, right] = ip.split('::').map((s) => (s ? s.split(':') : []));
    const gap = right ? Array(Math.max(0, 8 - left.length - right.length)).fill('0') : [];
    ip = [...left, ...gap, ...(right || [])].slice(0, 4).join(':');
  }
  const key = process.env.IP_HASH_SALT || process.env.DATABASE_URL || 'ratthai-kaona-net-key';
  return crypto.createHmac('sha256', key).update(ip).digest('hex').slice(0, 32);
}

function extractBearerToken(req) {
  const auth = String(req.headers.authorization || '');
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  return '';
}

const VALID_ADMIN_ROLES = new Set(['superadmin', 'admin', 'editor', 'moderator', 'viewer']);
const isSuperAdmin = (role) => role === 'superadmin' || role === 'admin';
const lastSeenTouch = new Map();

async function getOptionalAdmin(req) {
  const token = extractBearerToken(req);
  if (!token || token.length < 32) return null;
  const tokenHash = sha256(token);
  const sql = getSql();
  const rows = await sql`
    SELECT u.id, u.username, u.display_name, u.role, u.is_active, u.totp_enabled,
           s.id AS session_id, s.expires_at
    FROM admin_sessions s
    JOIN admin_users u ON u.id = s.admin_id
    WHERE s.token_hash = ${tokenHash} AND s.expires_at > NOW() AND u.is_active = TRUE
    LIMIT 1
  `;
  const row = rows[0] || null;
  if (row) {
    const now = Date.now();
    const prev = lastSeenTouch.get(row.session_id) || 0;
    if (now - prev > 120000) {
      lastSeenTouch.set(row.session_id, now);
      if (lastSeenTouch.size > 1000) lastSeenTouch.clear();
      sql`UPDATE admin_sessions SET last_seen_at = NOW() WHERE id = ${row.session_id}::uuid`.catch(() => {});
    }
  }
  return row;
}

/**
 * ตรวจสอบสิทธิ์ผู้ดูแลระบบ พร้อมรองรับ RBAC (allowedRoles: array เช่น ['admin', 'editor'])
 * ถ้าไม่ระบุ allowedRoles = ทุกบทบาทที่ล็อกอินอยู่เข้าได้ (รวม viewer สำหรับอ่าน)
 */
async function requireAdmin(req, res, allowedRoles) {
  try {
    const admin = await getOptionalAdmin(req);
    if (!admin) {
      sendJson(res, 401, { error: 'กรุณาเข้าสู่ระบบผู้ดูแลระบบก่อนดำเนินการ' });
      return null;
    }
    if (Array.isArray(allowedRoles) && allowedRoles.length > 0 && !isSuperAdmin(admin.role) && !allowedRoles.includes(admin.role)) {
      sendJson(res, 403, { error: `บทบาท "${admin.role}" ไม่มีสิทธิ์ดำเนินการในส่วนนี้` });
      return null;
    }
    return admin;
  } catch (err) {
    console.error('[auth] requireAdmin error:', err.message);
    sendJson(res, 500, { error: 'ตรวจสอบสิทธิ์ไม่สำเร็จ' });
    return null;
  }
}

// ── Audit Log Helper (ไม่ throw เพื่อไม่ให้ขัดจังหวะงานหลัก) ──
async function logAudit(sql, admin, { action, resourceType, resourceId = '', summary = '', beforeData = null, afterData = null }) {
  try {
    const safeBefore = beforeData !== undefined && beforeData !== null ? JSON.stringify(beforeData) : null;
    const safeAfter = afterData !== undefined && afterData !== null ? JSON.stringify(afterData) : null;
    await sql`
      INSERT INTO audit_logs (admin_id, admin_username, action, resource_type, resource_id, summary, before_data, after_data)
      VALUES (
        ${admin && admin.id ? admin.id : null},
        ${cleanStr((admin && admin.username) || 'system', 64)},
        ${cleanStr(action, 24)},
        ${cleanStr(resourceType, 40)},
        ${cleanStr(String(resourceId), 80)},
        ${cleanStr(summary, 300)},
        ${safeBefore}::jsonb,
        ${safeAfter}::jsonb
      )
    `;
  } catch (err) {
    console.warn('[audit] log failed:', err.message);
  }
}

// ── Site Settings Cache ──
const settingsCache = new Map();
const SETTINGS_TTL_MS = 30 * 1000;

function invalidateSettingsCache(key) {
  if (key) settingsCache.delete(key);
  else settingsCache.clear();
}

async function getSiteSetting(sql, key, fallback = {}) {
  const hit = settingsCache.get(key);
  if (hit && Date.now() - hit.at < SETTINGS_TTL_MS) return hit.value;
  try {
    const rows = await sql`SELECT value FROM site_settings WHERE setting_key = ${key} LIMIT 1`;
    const val = (rows[0] && rows[0].value && typeof rows[0].value === 'object') ? rows[0].value : fallback;
    settingsCache.set(key, { at: Date.now(), value: val });
    return val;
  } catch (_) {
    return fallback;
  }
}

async function setSiteSetting(sql, key, value, adminId) {
  await sql`
    INSERT INTO site_settings (setting_key, value, updated_by, updated_at)
    VALUES (${key}, ${JSON.stringify(value || {})}::jsonb, ${adminId || null}, NOW())
    ON CONFLICT (setting_key) DO UPDATE
    SET value = EXCLUDED.value, updated_by = EXCLUDED.updated_by, updated_at = NOW()
  `;
  invalidateSettingsCache(key);
  return value;
}

// ── Short-lived signed SSE ticket (อายุ 90 วิ เพื่อไม่ให้ส่ง Bearer token ลง query string) ──
function ticketSecret() {
  return sha256('ratthai-sse|' + (process.env.IP_HASH_SALT || process.env.DATABASE_URL || 'local-dev'));
}

function createStreamTicket(admin) {
  const payload = Buffer.from(JSON.stringify({
    uid: admin.id,
    u: admin.username,
    r: admin.role,
    sid: admin.session_id,
    exp: Date.now() + 90 * 1000,
  })).toString('base64url');
  const sig = crypto.createHmac('sha256', ticketSecret()).update(payload).digest('base64url');
  return payload + '.' + sig;
}

function verifyStreamTicket(ticket) {
  const parts = String(ticket || '').split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', ticketSecret()).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data || !data.exp || Date.now() > data.exp) return null;
    return data;
  } catch (_) {
    return null;
  }
}

// ── Rate limiter (best-effort per isolate) ──
const buckets = new Map();
function rateLimit(bucket, key, limit, windowSec) {
  const now = Date.now();
  const fullKey = `${bucket}:${key}`;
  if (buckets.size > 8000) {
    for (const [k, v] of buckets) {
      if (now - v.start > v.win) buckets.delete(k);
    }
  }
  const win = windowSec * 1000;
  let rec = buckets.get(fullKey);
  if (!rec || now - rec.start > win) {
    rec = { start: now, count: 0, win };
    buckets.set(fullKey, rec);
  }
  rec.count++;
  return rec.count <= limit;
}

function cleanStr(val, maxLen) {
  return String(val == null ? '' : val).trim().slice(0, maxLen || 500);
}

function csvCell(v) {
  let s = String(v == null ? '' : v);
  // กัน CSV formula injection ใน Excel (=, +, -, @)
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

function buildCsv(headers, rows) {
  const lines = [headers.map(csvCell).join(',')];
  for (const r of rows) lines.push(r.map(csvCell).join(','));
  return '\uFEFF' + lines.join('\r\n');
}

module.exports = {
  getSql,
  applyCors,
  sendJson,
  getQuery,
  readJson,
  sha256,
  hashPassword,
  verifyPassword,
  getClientIp,
  hashIpDaily,
  networkHash,
  extractBearerToken,
  getOptionalAdmin,
  requireAdmin,
  VALID_ADMIN_ROLES,
  isSuperAdmin,
  logAudit,
  getSiteSetting,
  setSiteSetting,
  invalidateSettingsCache,
  createStreamTicket,
  verifyStreamTicket,
  rateLimit,
  cleanStr,
  csvCell,
  buildCsv,
};
