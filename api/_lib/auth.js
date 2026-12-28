'use strict';
/**
 * api/_lib/auth.js — ระบบยืนยันตัวตนผู้ดูแลระบบฝั่งเซิร์ฟเวอร์ + Active Sessions + 2FA TOTP + SSE Ticket
 *   GET  /api/auth                 → ตรวจ session ปัจจุบัน
 *   GET  /api/auth?mode=history    → ประวัติเข้าสู่ระบบ + สถานะอีเมลเตือน (Admin)
 *   GET  /api/auth?mode=sessions   → รายการเซสชัน/อุปกรณ์ที่กำลังออนไลน์อยู่ (Admin)
 *   POST /api/auth { action:'login', username?, password, totp_code? } → ล็อกอิน (รองรับ 2FA)
 *   POST /api/auth { action:'logout' }                     → ลบ session ปัจจุบัน
 *   POST /api/auth { action:'revoke-session', session_id } → เตะอุปกรณ์ที่เลือก หรือ 'others' ออกทันที
 *   POST /api/auth { action:'stream-ticket' }              → ออกตั๋วชั่วคราว 90 วิ สำหรับ SSE /api/live
 *   POST /api/auth { action:'totp-setup' }                 → สร้าง secret 2FA (ยังไม่เปิดจนกว่าจะยืนยัน)
 *   POST /api/auth { action:'totp-verify', code }          → ยืนยันโค้ด 6 หลักเพื่อเปิดใช้งาน 2FA
 *   POST /api/auth { action:'totp-disable', currentPassword } → ปิดใช้งาน 2FA
 *   POST /api/auth { action:'test-alert' }                 → ส่งอีเมลเตือนฉบับทดสอบ (Admin)
 *   PUT  /api/auth { currentPassword, newPassword }        → เปลี่ยนรหัสผ่าน (scrypt + salt)
 */
const crypto = require('crypto');
const {
  getSql, applyCors, sendJson, getQuery, readJson,
  sha256, hashPassword, verifyPassword, networkHash,
  extractBearerToken, requireAdmin, logAudit, createStreamTicket,
  rateLimit, cleanStr,
} = require('./_db');
const { alertStatus, sendAlert } = require('./_alert');
const { generateSecret, verifyTotp, otpAuthUri } = require('./_totp');

const SESSION_TTL_HOURS = 12;
const MIN_PASSWORD_LENGTH = 12;
const HISTORY_DAYS = 90;
const MAX_FAILS = 8;
const FAIL_WINDOW_MIN = 15;
const ALERT_ERROR_TH = {
  setup: 'ยังไม่ได้ใส่คีย์ Resend',
  key: 'Resend ไม่รับคีย์นี้ อาจถูกลบหรือวางไม่ครบ ลองสร้างคีย์ใหม่แล้วใส่อีกครั้ง',
  recipient: 'Resend ส่งให้อีเมลนี้ไม่ได้ ต้องเป็นอีเมลเดียวกับที่ใช้สมัคร Resend',
  quota: 'โควตาอีเมลของ Resend เต็มแล้ว ลองใหม่พรุ่งนี้',
  network: 'ติดต่อ Resend ไม่ได้ ลองใหม่อีกครั้ง',
};

async function startAttempt(sql, req, event, adminId) {
  const net = networkHash(req);
  const [{ id }] = await sql`
    INSERT INTO admin_login_events (event, admin_id, ip_hash, user_agent)
    VALUES (${event}, ${adminId}, ${net}, ${cleanStr(req.headers['user-agent'], 250)})
    RETURNING id
  `;
  const [c] = await sql`
    SELECT COUNT(*)::int AS fails,
           CEIL(EXTRACT(EPOCH FROM MIN(created_at) + make_interval(mins => ${FAIL_WINDOW_MIN}) - NOW()) / 60)::int AS wait_min
    FROM admin_login_events
    WHERE ip_hash = ${net}
      AND event IN ('failed', 'password_failed')
      AND created_at > NOW() - make_interval(mins => ${FAIL_WINDOW_MIN})
      AND id > COALESCE((SELECT MAX(id) FROM admin_login_events WHERE ip_hash = ${net} AND event = 'success'), 0)
  `;
  if (c.fails <= MAX_FAILS) return { id };
  await setEvent(sql, id, 'blocked');
  await alertLockout(sql);
  return { id, waitMin: Math.max(1, c.wait_min) };
}

function setEvent(sql, id, event) {
  return sql`UPDATE admin_login_events SET event = ${event} WHERE id = ${id}`;
}

async function alertNewNetwork(sql, req, user) {
  if (!alertStatus().ready) return;
  try {
    const [known] = await sql`
      SELECT id FROM admin_login_events
      WHERE ip_hash = ${networkHash(req)} AND event = 'success'
        AND created_at > NOW() - make_interval(days => ${HISTORY_DAYS})
      LIMIT 1
    `;
    if (!known) await sendAlert('network', who(req, user));
  } catch (err) {
    console.error('[api/auth] alert:', err.message);
  }
}

let lockoutDay = '';
async function alertLockout(sql) {
  const today = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
  if (lockoutDay === today || !alertStatus().ready) return;
  lockoutDay = today;
  try {
    const [day] = await sql`
      SELECT COUNT(*)::int AS fails, COUNT(DISTINCT ip_hash)::int AS networks
      FROM admin_login_events
      WHERE event IN ('failed', 'blocked', 'password_failed')
        AND created_at > NOW() - INTERVAL '24 hours'
    `;
    await sendAlert('lockout', day, `lockout-${today}`);
  } catch (err) {
    console.error('[api/auth] alert:', err.message);
  }
}

function who(req, user) {
  return { username: user.username, userAgent: req.headers['user-agent'], network: networkHash(req).slice(0, 6) };
}

function sendTooMany(res, waitMin) {
  return sendJson(res, 429, { error: `ใส่รหัสผิดหลายครั้งเกินไป กรุณารออีก ${waitMin} นาทีแล้วลองใหม่ครับ` });
}

module.exports = async (req, res) => {
  const { handled } = applyCors(req, res, 'GET, POST, PUT, OPTIONS');
  if (handled) return;

  try {
    const sql = getSql();
    const q = getQuery(req);

    // ── GET ──
    if (req.method === 'GET') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;
      const mode = cleanStr(q.mode, 16).toLowerCase();

      if (mode === 'history') {
        const here = networkHash(req);
        const [events, [recent]] = await Promise.all([
          sql`
            SELECT e.id, e.event, u.username, e.ip_hash, e.user_agent, e.created_at
            FROM (
              (SELECT * FROM admin_login_events WHERE event IN ('success', 'password_changed') ORDER BY id DESC LIMIT 50)
              UNION ALL
              (SELECT * FROM admin_login_events WHERE event NOT IN ('success', 'password_changed') ORDER BY id DESC LIMIT 50)
            ) e
            LEFT JOIN admin_users u ON u.id = e.admin_id
            ORDER BY e.id DESC
          `,
          sql`
            SELECT COUNT(*)::int AS n
            FROM admin_login_events
            WHERE event IN ('failed', 'blocked', 'password_failed')
              AND ip_hash <> ${here}
              AND created_at > NOW() - INTERVAL '24 hours'
          `,
        ]);
        return sendJson(res, 200, {
          failed_24h: recent.n,
          alerts: alertStatus(),
          events: events.map(({ ip_hash: net, ...e }) => ({ ...e, network: net.slice(0, 6), same_network: net === here })),
        });
      }

      if (mode === 'sessions') {
        const here = networkHash(req);
        const rows = (admin.role === 'superadmin' || admin.role === 'admin')
          ? await sql`
              SELECT s.id, s.admin_id, u.username, u.role, s.user_agent, s.ip_hash,
                     s.created_at, s.last_seen_at, s.expires_at
              FROM admin_sessions s
              JOIN admin_users u ON u.id = s.admin_id
              WHERE s.expires_at > NOW()
              ORDER BY s.last_seen_at DESC, s.created_at DESC
              LIMIT 60
            `
          : await sql`
              SELECT s.id, s.admin_id, u.username, u.role, s.user_agent, s.ip_hash,
                     s.created_at, s.last_seen_at, s.expires_at
              FROM admin_sessions s
              JOIN admin_users u ON u.id = s.admin_id
              WHERE s.admin_id = ${admin.id} AND s.expires_at > NOW()
              ORDER BY s.last_seen_at DESC, s.created_at DESC
              LIMIT 30
            `;
        return sendJson(res, 200, {
          sessions: rows.map((r) => ({
            id: r.id,
            username: r.username,
            role: r.role,
            user_agent: r.user_agent,
            network: (r.ip_hash || '').slice(0, 6) || '------',
            same_network: r.ip_hash === here,
            is_current: r.id === admin.session_id,
            created_at: r.created_at,
            last_seen_at: r.last_seen_at,
            expires_at: r.expires_at,
          })),
        });
      }

      return sendJson(res, 200, {
        ok: true,
        user: {
          id: admin.id,
          username: admin.username,
          display_name: admin.display_name,
          role: admin.role,
          totp_enabled: !!admin.totp_enabled,
          expires_at: admin.expires_at,
        },
      });
    }

    // ── POST ──
    if (req.method === 'POST') {
      let body;
      try { body = await readJson(req); } catch (_) { return sendJson(res, 400, { error: 'รูปแบบ JSON ไม่ถูกต้อง' }); }
      const action = cleanStr(body.action || q.action || 'login', 24).toLowerCase();

      if (action === 'logout') {
        const token = extractBearerToken(req) || cleanStr(body.token, 128);
        if (token) await sql`DELETE FROM admin_sessions WHERE token_hash = ${sha256(token)}`;
        return sendJson(res, 200, { ok: true });
      }

      if (action === 'stream-ticket') {
        const admin = await requireAdmin(req, res);
        if (!admin) return;
        return sendJson(res, 200, { ok: true, ticket: createStreamTicket(admin) });
      }

      if (action === 'revoke-session') {
        const admin = await requireAdmin(req, res);
        if (!admin) return;
        const targetSid = cleanStr(body.session_id, 64);
        if (targetSid === 'others') {
          await sql`DELETE FROM admin_sessions WHERE admin_id = ${admin.id} AND id <> ${admin.session_id}::uuid`;
          await logAudit(sql, admin, { action: 'security', resourceType: 'admin_session', resourceId: 'others', summary: 'บังคับออกจากระบบเครื่องอื่นทั้งหมด' });
          return sendJson(res, 200, { ok: true, message: 'ออกจากระบบเครื่องอื่นทั้งหมดแล้ว' });
        }
        if (!/^[0-9a-f-]{36}$/i.test(targetSid)) return sendJson(res, 400, { error: 'รหัสเซสชันไม่ถูกต้อง' });
        const deleted = (admin.role === 'superadmin' || admin.role === 'admin')
          ? await sql`DELETE FROM admin_sessions WHERE id = ${targetSid}::uuid RETURNING id`
          : await sql`DELETE FROM admin_sessions WHERE id = ${targetSid}::uuid AND admin_id = ${admin.id} RETURNING id`;
        if (!deleted[0]) return sendJson(res, 404, { error: 'ไม่พบเซสชันนี้หรือไม่มีสิทธิ์ลบ' });
        await logAudit(sql, admin, { action: 'security', resourceType: 'admin_session', resourceId: targetSid, summary: 'บังคับออกจากระบบ 1 เครื่อง' });
        return sendJson(res, 200, { ok: true, revoked: targetSid });
      }

      if (action === 'totp-setup') {
        const admin = await requireAdmin(req, res);
        if (!admin) return;
        const secret = generateSecret();
        await sql`UPDATE admin_users SET totp_secret = ${secret}, totp_enabled = FALSE WHERE id = ${admin.id}`;
        return sendJson(res, 200, {
          ok: true,
          secret,
          otpauth_uri: otpAuthUri(admin.username, secret),
        });
      }

      if (action === 'totp-verify') {
        const admin = await requireAdmin(req, res);
        if (!admin) return;
        const code = cleanStr(body.code, 12);
        const rows = await sql`SELECT totp_secret FROM admin_users WHERE id = ${admin.id} LIMIT 1`;
        const secret = rows[0] && rows[0].totp_secret;
        if (!secret) return sendJson(res, 400, { error: 'กรุณากดสร้างรหัส 2FA ใหม่ก่อนยืนยัน' });
        if (!verifyTotp(secret, code)) return sendJson(res, 400, { error: 'รหัส 6 หลักไม่ถูกต้องหรือหมดอายุ ลองกรอกรหัสล่าสุดอีกครั้ง' });
        await sql`UPDATE admin_users SET totp_enabled = TRUE WHERE id = ${admin.id}`;
        await logAudit(sql, admin, { action: 'security', resourceType: 'totp', resourceId: admin.id, summary: 'เปิดใช้งานยืนยันตัวตน 2 ชั้น (2FA TOTP)' });
        return sendJson(res, 200, { ok: true, totp_enabled: true });
      }

      if (action === 'totp-disable') {
        const admin = await requireAdmin(req, res);
        if (!admin) return;
        const currentPassword = String(body.currentPassword || '').trim();
        const rows = await sql`SELECT password_hash FROM admin_users WHERE id = ${admin.id} LIMIT 1`;
        if (!rows[0] || !verifyPassword(currentPassword, rows[0].password_hash)) {
          return sendJson(res, 403, { error: 'รหัสผ่านเดิมไม่ถูกต้อง' });
        }
        await sql`UPDATE admin_users SET totp_secret = NULL, totp_enabled = FALSE WHERE id = ${admin.id}`;
        await logAudit(sql, admin, { action: 'security', resourceType: 'totp', resourceId: admin.id, summary: 'ปิดใช้งานยืนยันตัวตน 2 ชั้น (2FA)' });
        return sendJson(res, 200, { ok: true, totp_enabled: false });
      }

      if (action === 'test-alert') {
        const admin = await requireAdmin(req, res);
        if (!admin) return;
        if (!rateLimit('alert-test', String(admin.id), 5, 600)) {
          return sendJson(res, 429, { error: 'กดส่งบ่อยเกินไป รอ 10 นาทีแล้วลองใหม่' });
        }
        const sent = await sendAlert('test');
        return sent.ok ? sendJson(res, 200, { ok: true }) : sendJson(res, 502, { error: ALERT_ERROR_TH[sent.why] });
      }

      if (action !== 'login') return sendJson(res, 400, { error: 'action ไม่ถูกต้อง' });

      if (!rateLimit('auth-login', networkHash(req), 30, FAIL_WINDOW_MIN * 60)) {
        return sendTooMany(res, FAIL_WINDOW_MIN);
      }

      const username = cleanStr(body.username || 'admin', 64).toLowerCase();
      const password = String(body.password || '').trim();
      const totpCode = cleanStr(body.totp_code || '', 12);
      if (!password) return sendJson(res, 400, { error: 'กรุณากรอกรหัสผ่าน' });

      const rows = await sql`
        SELECT id, username, password_hash, display_name, role, is_active, totp_secret, totp_enabled
        FROM admin_users WHERE username = ${username} LIMIT 1
      `;
      const user = rows[0];
      const attempt = await startAttempt(sql, req, 'failed', user ? user.id : null);
      if (attempt.waitMin) return sendTooMany(res, attempt.waitMin);

      if (!user || !user.is_active || !verifyPassword(password, user.password_hash)) {
        return sendJson(res, 401, { error: user && !user.is_active ? 'บัญชีนี้ถูกระงับการใช้งาน' : 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' });
      }

      // ถ้าบัญชีเปิด 2FA → ต้องยืนยันรหัส 6 หลักก่อนออกเซสชัน
      if (user.totp_enabled && user.totp_secret) {
        if (!totpCode) {
          // ไม่นับการถามรหัส 2FA เป็นความผิดพลาด
          await sql`DELETE FROM admin_login_events WHERE id = ${attempt.id}`.catch(() => {});
          return sendJson(res, 200, { ok: false, require_totp: true, message: 'กรุณากรอกรหัส 6 หลักจากแอป Authenticator' });
        }
        if (!verifyTotp(user.totp_secret, totpCode)) {
          return sendJson(res, 401, { error: 'รหัส 2FA (6 หลัก) ไม่ถูกต้องหรือหมดอายุ', require_totp: true });
        }
      }

      await alertNewNetwork(sql, req, user);
      await setEvent(sql, attempt.id, 'success');

      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = sha256(rawToken);
      const expiresAt = new Date(Date.now() + SESSION_TTL_HOURS * 3600 * 1000).toISOString();
      const ua = cleanStr(req.headers['user-agent'] || '', 250);
      const net = networkHash(req);

      await sql`
        INSERT INTO admin_sessions (admin_id, token_hash, user_agent, ip_hash, expires_at)
        VALUES (${user.id}, ${tokenHash}, ${ua}, ${net}, ${expiresAt}::timestamptz)
      `;
      await sql`UPDATE admin_users SET last_login_at = NOW() WHERE id = ${user.id}`;
      await sql`DELETE FROM admin_sessions WHERE expires_at < NOW()`;
      await sql`DELETE FROM admin_login_events WHERE created_at < NOW() - make_interval(days => ${HISTORY_DAYS})`;

      return sendJson(res, 200, {
        ok: true,
        token: rawToken,
        expiresAt,
        user: {
          id: user.id,
          username: user.username,
          display_name: user.display_name,
          role: user.role,
          totp_enabled: !!user.totp_enabled,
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
      const attempt = await startAttempt(sql, req, 'password_failed', admin.id);
      if (attempt.waitMin) return sendTooMany(res, attempt.waitMin);
      if (!rows[0] || !verifyPassword(currentPassword, rows[0].password_hash)) {
        return sendJson(res, 403, { error: 'รหัสผ่านเดิมไม่ถูกต้อง' });
      }

      const nextHash = hashPassword(newPassword);
      await sendAlert('password', who(req, admin));
      await setEvent(sql, attempt.id, 'password_changed');
      await sql`UPDATE admin_users SET password_hash = ${nextHash} WHERE id = ${admin.id}`;
      await sql`DELETE FROM admin_sessions WHERE admin_id = ${admin.id} AND id <> ${admin.session_id}::uuid`;

      return sendJson(res, 200, { ok: true, message: 'เปลี่ยนรหัสผ่านเรียบร้อยแล้ว' });
    }

    return sendJson(res, 405, { error: 'Method Not Allowed' });
  } catch (err) {
    console.error('[api/auth] error:', err.message);
    return sendJson(res, 500, { error: 'เกิดข้อผิดพลาดฝั่งเซิร์ฟเวอร์' });
  }
};