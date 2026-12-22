'use strict';
/**
 * api/_lib/_db.js — ตัวช่วยกลางสำหรับเชื่อมต่อ Neon Postgres, CORS, Auth, Rate Limit และ JSON
 * รองรับทั้ง:
 *   1. Neon Functions / Node.js long-lived process → ใช้ pg.Pool (max: 5) + attachDatabasePool (ตามแนวทาง Neon)
 *   2. Serverless fallback → ใช้ @neondatabase/serverless over HTTP
 */
const crypto = require('crypto');

// โหลด .env.local อัตโนมัติเฉพาะตอนรันทดสอบในเครื่อง (ไม่ใช่บน Vercel หรือ Neon Functions)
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
    // ป้องกัน unhandled error event กรณีไม่มี @neon/functions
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
  if (!origin) return true; // same-origin / curl / direct download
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

// แฮช IP พร้อมวันที่ (ไม่เก็บ IP จริง — เป็นมิตรต่อ PDPA)
function hashIpDaily(req) {
  const day = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
  const salt = process.env.IP_HASH_SALT || 'ratthai-kaona-pdpa-salt';
  return sha256(`${getClientIp(req)}|${day}|${salt}`).slice(0, 32);
}

function extractBearerToken(req) {
  const auth = String(req.headers.authorization || '');
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  return '';
}

async function getOptionalAdmin(req) {
  const token = extractBearerToken(req);
  if (!token || token.length < 32) return null;
  const tokenHash = sha256(token);
  const sql = getSql();
  const rows = await sql`
    SELECT u.id, u.username, u.display_name, u.role, s.id AS session_id, s.expires_at
    FROM admin_sessions s
    JOIN admin_users u ON u.id = s.admin_id
    WHERE s.token_hash = ${tokenHash} AND s.expires_at > NOW()
    LIMIT 1
  `;
  return rows[0] || null;
}

async function requireAdmin(req, res) {
  try {
    const admin = await getOptionalAdmin(req);
    if (!admin) {
      sendJson(res, 401, { error: 'กรุณาเข้าสู่ระบบผู้ดูแลระบบก่อนดำเนินการ' });
      return null;
    }
    return admin;
  } catch (err) {
    console.error('[auth] requireAdmin error:', err.message);
    sendJson(res, 500, { error: 'ตรวจสอบสิทธิ์ไม่สำเร็จ' });
    return null;
  }
}

// Rate limiter แบบ best-effort ในหน่วยความจำ (แยก bucket ตาม endpoint)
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
  extractBearerToken,
  getOptionalAdmin,
  requireAdmin,
  rateLimit,
  cleanStr,
};
