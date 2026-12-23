'use strict';
/**
 * api/_lib/auth.js — ระบบยืนยันตัวตนผู้ดูแลระบบฝั่งเซิร์ฟเวอร์ (Neon Postgres)
 *   GET  /api/auth                 → ตรวจ session ปัจจุบัน (ต้องส่ง Authorization: Bearer <token>)
 *   POST /api/auth { action:'login', username?, password } → ล็อกอิน + ออก Opaque Bearer Token (12 ชม.)
 *   POST /api/auth { action:'logout' }                     → ลบ session ออกจาก DB ทันที
 *   PUT  /api/auth { currentPassword, newPassword }        → เปลี่ยนรหัสผ่านแอดมิน (scrypt + salt)
 */
const crypto = require('crypto');
const {
  getSql,
  applyCors,
  sendJson,
  getQuery,
  readJson,
  sha256,
  hashPassword,
  verifyPassword,
  getClientIp,
  extractBearerToken,
  requireAdmin,
  rateLimit,
  cleanStr,
} = require('./_db');

const SESSION_TTL_HOURS = 12;
const MIN_PASSWORD_LENGTH = 12;

module.exports = async (req, res) => {
  const { handled } = applyCors(req, res, 'GET, POST, PUT, OPTIONS');
  if (handled) return;

  try {
    const sql = getSql();
    const q = getQuery(req);

    // ── GET: ตรวจสอบ session ปัจจุบัน ──
    if (req.method === 'GET') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;
      return sendJson(res, 200, {
        ok: true,
        user: {
          id: admin.id,
          username: admin.username,
          display_name: admin.display_name,
          role: admin.role,
          expires_at: admin.expires_at,
        },
      });
    }

    // ── POST: login / logout ──
    if (req.method === 'POST') {
      let body;
      try { body = await readJson(req); } catch (_) { return sendJson(res, 400, { error: 'รูปแบบ JSON ไม่ถูกต้อง' }); }
      const action = cleanStr(body.action || q.action || 'login', 20).toLowerCase();

      if (action === 'logout') {
        const token = extractBearerToken(req) || cleanStr(body.token, 128);
        if (token) {
          await sql`DELETE FROM admin_sessions WHERE token_hash = ${sha256(token)}`;
        }
        return sendJson(res, 200, { ok: true });
      }

      if (action !== 'login') {
        return sendJson(res, 400, { error: 'action ไม่ถูกต้อง' });
      }

      const ip = getClientIp(req);
      if (!rateLimit('auth-login', ip, 12, 300)) {
        return sendJson(res, 429, { error: 'พยายามเข้าสู่ระบบบ่อยเกินไป กรุณารอ 5 นาทีแล้วลองใหม่ครับ' });
      }

      const username = cleanStr(body.username || 'admin', 64).toLowerCase();
      const password = String(body.password || '').trim();
      if (!password) {
        return sendJson(res, 400, { error: 'กรุณากรอกรหัสผ่าน' });
      }

      const rows = await sql`
        SELECT id, username, password_hash, display_name, role
        FROM admin_users
        WHERE username = ${username}
        LIMIT 1
      `;
      const user = rows[0];
      if (!user || !verifyPassword(password, user.password_hash)) {
        return sendJson(res, 401, { error: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' });
      }

      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = sha256(rawToken);
      const expiresAt = new Date(Date.now() + SESSION_TTL_HOURS * 3600 * 1000).toISOString();
      const ua = cleanStr(req.headers['user-agent'] || '', 250);

      // เก็บ session + ล้าง session ที่หมดอายุแล้ว + อัปเดตเวลาล็อกอินล่าสุด
      await sql`
        INSERT INTO admin_sessions (admin_id, token_hash, user_agent, expires_at)
        VALUES (${user.id}, ${tokenHash}, ${ua}, ${expiresAt}::timestamptz)
      `;
      await sql`UPDATE admin_users SET last_login_at = NOW() WHERE id = ${user.id}`;
      await sql`DELETE FROM admin_sessions WHERE expires_at < NOW()`;

      return sendJson(res, 200, {
        ok: true,
        token: rawToken,
        expiresAt,
        user: {
          id: user.id,
          username: user.username,
          display_name: user.display_name,
          role: user.role,
        },
      });
    }

    // ── PUT: เปลี่ยนรหัสผ่านแอดมิน ──
    if (req.method === 'PUT') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;

      let body;
      try { body = await readJson(req); } catch (_) { return sendJson(res, 400, { error: 'รูปแบบ JSON ไม่ถูกต้อง' }); }

      const currentPassword = String(body.currentPassword || '').trim();
      const newPassword = String(body.newPassword || '').trim();
      if (!currentPassword || newPassword.length < MIN_PASSWORD_LENGTH) {
        return sendJson(res, 400, { error: `รหัสผ่านใหม่ต้องมีอย่างน้อย ${MIN_PASSWORD_LENGTH} ตัวอักษร` });
      }

      const rows = await sql`SELECT password_hash FROM admin_users WHERE id = ${admin.id} LIMIT 1`;
      if (!rows[0] || !verifyPassword(currentPassword, rows[0].password_hash)) {
        return sendJson(res, 401, { error: 'รหัสผ่านเดิมไม่ถูกต้อง' });
      }

      const nextHash = hashPassword(newPassword);
      await sql`UPDATE admin_users SET password_hash = ${nextHash} WHERE id = ${admin.id}`;
      // ลบ session อื่นทั้งหมดของบัญชีนี้ (คง session ปัจจุบันไว้)
      await sql`DELETE FROM admin_sessions WHERE admin_id = ${admin.id} AND id <> ${admin.session_id}::uuid`;

      return sendJson(res, 200, { ok: true, message: 'เปลี่ยนรหัสผ่านเรียบร้อยแล้ว' });
    }

    return sendJson(res, 405, { error: 'Method Not Allowed' });
  } catch (err) {
    console.error('[api/auth] error:', err.message);
    return sendJson(res, 500, { error: 'เกิดข้อผิดพลาดฝั่งเซิร์ฟเวอร์' });
  }
};
