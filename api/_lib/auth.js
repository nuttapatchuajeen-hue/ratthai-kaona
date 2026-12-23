'use strict';
/**
 * api/_lib/auth.js — ระบบยืนยันตัวตนผู้ดูแลระบบฝั่งเซิร์ฟเวอร์ (Neon Postgres)
 *   GET  /api/auth                 → ตรวจ session ปัจจุบัน (ต้องส่ง Authorization: Bearer <token>)
 *   GET  /api/auth?mode=history    → ประวัติเข้าสู่ระบบ + จำนวนครั้งที่ไม่สำเร็จจากเครือข่ายอื่นใน 24 ชม. (Admin)
 *   POST /api/auth { action:'login', username?, password } → ล็อกอิน + ออก Opaque Bearer Token (12 ชม.)
 *   POST /api/auth { action:'logout' }                     → ลบ session ออกจาก DB ทันที
 *   POST /api/auth { action:'test-alert' }                 → ส่งอีเมลเตือนฉบับทดสอบ (Admin)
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
const { alertStatus, sendAlert } = require('./_alert');

const SESSION_TTL_HOURS = 12;
const MIN_PASSWORD_LENGTH = 12;
const HISTORY_DAYS = 90;
// ใส่รหัสผิดได้ 8 ครั้งต่อ 15 นาทีต่อเครือข่าย — นับจากตาราง admin_login_events จึงไม่เริ่มใหม่เมื่อเซิร์ฟเวอร์รีสตาร์ต
const MAX_FAILS = 8;
const FAIL_WINDOW_MIN = 15;
const ALERT_ERROR_TH = {
  setup: 'ยังไม่ได้ใส่คีย์ Resend',
  key: 'Resend ไม่รับคีย์นี้ อาจถูกลบหรือวางไม่ครบ ลองสร้างคีย์ใหม่แล้วใส่อีกครั้ง',
  recipient: 'Resend ส่งให้อีเมลนี้ไม่ได้ ต้องเป็นอีเมลเดียวกับที่ใช้สมัคร Resend',
  quota: 'โควตาอีเมลของ Resend เต็มแล้ว ลองใหม่พรุ่งนี้',
  network: 'ติดต่อ Resend ไม่ได้ ลองใหม่อีกครั้ง',
};

// รหัสเครือข่าย: แฮช IP ด้วยกุญแจลับ (ไม่เก็บ IP จริง) · คงที่ข้ามวัน แอดมินจึงเทียบได้ว่าเป็นเครือข่ายเดิมไหม
// IPv6 หนึ่งรายได้ทั้งช่วง /64 → นับรวมเป็นเครือข่ายเดียว ไม่งั้นเปลี่ยนเลขท้ายก็หลุดตัวจำกัด
function networkHash(req) {
  let ip = getClientIp(req);
  if (ip.includes(':') && !ip.includes('.')) {
    const [left, right] = ip.split('::').map((s) => (s ? s.split(':') : []));
    const gap = right ? Array(Math.max(0, 8 - left.length - right.length)).fill('0') : [];
    ip = [...left, ...gap, ...(right || [])].slice(0, 4).join(':');
  }
  const key = process.env.IP_HASH_SALT || process.env.DATABASE_URL;
  return crypto.createHmac('sha256', key).update(ip).digest('hex').slice(0, 32);
}

// บันทึกเป็น "ไม่สำเร็จ" ก่อน แล้วค่อยนับ — ถ้านับก่อนบันทึก คำขอที่ยิงพร้อมกันจะเห็นเลขเก่าและหลุดเพดานทั้งหมด
// คืน waitMin เมื่อถูกระงับ · ถ้ารหัสถูก ผู้เรียกต้องเปลี่ยนสถานะด้วย setEvent()
async function startAttempt(sql, req, event, adminId) {
  const net = networkHash(req);
  const [{ id }] = await sql`
    INSERT INTO admin_login_events (event, admin_id, ip_hash, user_agent)
    VALUES (${event}, ${adminId}, ${net}, ${cleanStr(req.headers['user-agent'], 250)})
    RETURNING id
  `;
  // ไม่นับครั้งที่ผิดก่อนล็อกอินสำเร็จครั้งล่าสุด (พิมพ์ผิดเองแล้วเข้าได้ = เริ่มนับใหม่)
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

// รหัสผ่านถูกใช้จากเครือข่ายที่ไม่เคยล็อกอินสำเร็จ (ประวัติเก็บ 90 วัน) → ส่งเมล
// เรียกก่อนบันทึกว่า "สำเร็จ" เสมอ: ถ้าคำขอถูกตัดกลางทาง เครือข่ายนี้ยังนับเป็นเครือข่ายใหม่ ครั้งหน้าก็เตือนอีก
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

// โดนเดารหัสจนถูกระงับ → ส่งเมลวันละไม่เกิน 1 ฉบับ (เวลาไทย) ยิงทั้งวันก็ไม่ท่วมกล่องจดหมาย
// ตัวกันซ้ำจริงคือรหัส lockout-<วันที่> ที่ Resend จำไว้ 24 ชม. (ไม่ซ้ำแม้เซิร์ฟเวอร์รีสตาร์ต) · lockoutDay แค่ไม่ให้เรียก Resend ทุกครั้งที่ระงับ
let lockoutDay = '';
async function alertLockout(sql) {
  const today = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
  if (lockoutDay === today || !alertStatus().ready) return;
  lockoutDay = today; // จองก่อน await — คำขอที่ยิงมาพร้อมกันจะไม่ส่งซ้ำ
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

    // ── GET: ตรวจสอบ session ปัจจุบัน ──
    if (req.method === 'GET') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;

      if (cleanStr(q.mode, 16).toLowerCase() === 'history') {
        const here = networkHash(req);
        // แยกดึงสองกลุ่ม: ถ้าโดนยิงเดารหัสเป็นร้อยครั้ง รายการล็อกอินสำเร็จต้องไม่ถูกดันจนมองไม่เห็น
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

    // ── POST: login / logout / test-alert ──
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

      if (action === 'test-alert') {
        const admin = await requireAdmin(req, res);
        if (!admin) return;
        if (!rateLimit('alert-test', String(admin.id), 5, 600)) {
          return sendJson(res, 429, { error: 'กดส่งบ่อยเกินไป รอ 10 นาทีแล้วลองใหม่' });
        }
        const sent = await sendAlert('test');
        return sent.ok ? sendJson(res, 200, { ok: true }) : sendJson(res, 502, { error: ALERT_ERROR_TH[sent.why] });
      }

      if (action !== 'login') {
        return sendJson(res, 400, { error: 'action ไม่ถูกต้อง' });
      }

      // ด่านแรกในหน่วยความจำ กันยิงถล่มฐานข้อมูล · ตัวจำกัดจริงคือ startAttempt()
      if (!rateLimit('auth-login', networkHash(req), 30, FAIL_WINDOW_MIN * 60)) {
        return sendTooMany(res, FAIL_WINDOW_MIN);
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
      const attempt = await startAttempt(sql, req, 'failed', user ? user.id : null);
      if (attempt.waitMin) return sendTooMany(res, attempt.waitMin);
      if (!user || !verifyPassword(password, user.password_hash)) {
        return sendJson(res, 401, { error: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' });
      }
      await alertNewNetwork(sql, req, user);
      await setEvent(sql, attempt.id, 'success'); // ก่อนออก session เสมอ: ไม่มีการล็อกอินที่ไม่ถูกบันทึก

      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = sha256(rawToken);
      const expiresAt = new Date(Date.now() + SESSION_TTL_HOURS * 3600 * 1000).toISOString();
      const ua = cleanStr(req.headers['user-agent'] || '', 250);

      // เก็บ session + อัปเดตเวลาล็อกอินล่าสุด + ล้าง session ที่หมดอายุและประวัติที่เก่าเกินกำหนด
      await sql`
        INSERT INTO admin_sessions (admin_id, token_hash, user_agent, expires_at)
        VALUES (${user.id}, ${tokenHash}, ${ua}, ${expiresAt}::timestamptz)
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
        // 403 ไม่ใช่ 401 — หน้าแอดมินถือว่า 401 = เซสชันหมดอายุ แล้วจะเด้งออกจากระบบ
        return sendJson(res, 403, { error: 'รหัสผ่านเดิมไม่ถูกต้อง' });
      }

      const nextHash = hashPassword(newPassword);
      await sendAlert('password', who(req, admin)); // ก่อนเปลี่ยนจริง: ไม่มีการเปลี่ยนรหัสที่ไม่ได้พยายามแจ้ง
      await setEvent(sql, attempt.id, 'password_changed');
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
