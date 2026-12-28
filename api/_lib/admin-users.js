'use strict';
/**
 * api/_lib/admin-users.js — จัดการบัญชีผู้ดูแลหลายคน & แบ่งสิทธิ์ (RBAC: admin, editor, moderator, viewer)
 *   GET    /api/admin-users          → รายชื่อผู้ดูแลทั้งหมด + จำนวนเซสชันที่ออนไลน์ (Admin)
 *   POST   /api/admin-users          → สร้างบัญชีผู้ดูแลใหม่ (Super Admin: admin เท่านั้น)
 *   PATCH  /api/admin-users          → แก้ไขชื่อ/บทบาท/สถานะเปิด-ปิด/รีเซ็ตรหัสผ่าน (Super Admin: admin เท่านั้น)
 *   DELETE /api/admin-users?id=123   → ลบบัญชีผู้ดูแล (Super Admin: admin เท่านั้น, ห้ามลบตัวเองหรือแอดมินคนสุดท้าย)
 */
const {
  getSql, applyCors, sendJson, getQuery, readJson,
  hashPassword, requireAdmin, VALID_ADMIN_ROLES, logAudit, cleanStr,
} = require('./_db');

const MIN_PASSWORD_LENGTH = 12;

module.exports = async (req, res) => {
  const { handled } = applyCors(req, res, 'GET, POST, PATCH, DELETE, OPTIONS');
  if (handled) return;

  try {
    const sql = getSql();
    const q = getQuery(req);

    if (req.method === 'GET') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;

      const users = await sql`
        SELECT u.id, u.username, u.display_name, u.role, u.is_active, u.totp_enabled,
               u.created_at, u.last_login_at,
               (SELECT COUNT(*)::int FROM admin_sessions s WHERE s.admin_id = u.id AND s.expires_at > NOW()) AS active_sessions
        FROM admin_users u
        ORDER BY u.id ASC
      `;
      return sendJson(res, 200, { users, current_role: admin.role, current_id: admin.id });
    }

    // ตั้งแต่ POST / PATCH / DELETE ต้องเป็น role 'admin' (Super Admin) เท่านั้น
    const admin = await requireAdmin(req, res, ['admin']);
    if (!admin) return;

    if (req.method === 'POST') {
      let body;
      try { body = await readJson(req); } catch (_) { return sendJson(res, 400, { error: 'รูปแบบ JSON ไม่ถูกต้อง' }); }

      const username = cleanStr(body.username, 64).toLowerCase();
      if (!/^[a-z0-9._-]{3,40}$/.test(username)) {
        return sendJson(res, 400, { error: 'ชื่อผู้ใช้ต้องเป็นตัวอักษรภาษาอังกฤษเล็ก ตัวเลข หรือ . _ - ความยาว 3–40 ตัวอักษร' });
      }
      const password = String(body.password || '').trim();
      if (password.length < MIN_PASSWORD_LENGTH) {
        return sendJson(res, 400, { error: `รหัสผ่านต้องมีอย่างน้อย ${MIN_PASSWORD_LENGTH} ตัวอักษร` });
      }
      const displayName = cleanStr(body.display_name || username, 120) || username;
      const role = cleanStr(body.role || 'editor', 32).toLowerCase();
      if (!VALID_ADMIN_ROLES.has(role)) {
        return sendJson(res, 400, { error: 'บทบาทไม่ถูกต้อง (admin, editor, moderator, viewer)' });
      }

      const passwordHash = hashPassword(password);
      const inserted = await sql`
        INSERT INTO admin_users (username, password_hash, display_name, role, is_active)
        VALUES (${username}, ${passwordHash}, ${displayName}, ${role}, TRUE)
        RETURNING id, username, display_name, role, is_active, totp_enabled, created_at
      `;
      await logAudit(sql, admin, {
        action: 'create',
        resourceType: 'admin_user',
        resourceId: inserted[0].id,
        summary: `สร้างบัญชีผู้ดูแล "${username}" (บทบาท: ${role})`,
        afterData: inserted[0],
      });
      return sendJson(res, 201, { ok: true, user: inserted[0] });
    }

    if (req.method === 'PATCH') {
      let body;
      try { body = await readJson(req); } catch (_) { return sendJson(res, 400, { error: 'รูปแบบ JSON ไม่ถูกต้อง' }); }

      const id = Number(body.id || q.id);
      if (!Number.isInteger(id) || id <= 0) return sendJson(res, 400, { error: 'ระบุ id ผู้ดูแลไม่ถูกต้อง' });

      const rows = await sql`
        SELECT id, username, display_name, role, is_active, totp_enabled
        FROM admin_users WHERE id = ${id} LIMIT 1
      `;
      const target = rows[0];
      if (!target) return sendJson(res, 404, { error: 'ไม่พบบัญชีผู้ดูแลนี้' });

      const nextDisplay = body.display_name !== undefined ? cleanStr(body.display_name, 120) : target.display_name;
      const nextRole = body.role !== undefined ? cleanStr(body.role, 32).toLowerCase() : target.role;
      const nextActive = typeof body.is_active === 'boolean' ? body.is_active : target.is_active;

      if (!VALID_ADMIN_ROLES.has(nextRole)) {
        return sendJson(res, 400, { error: 'บทบาทไม่ถูกต้อง (admin, editor, moderator, viewer)' });
      }

      // ป้องกันการลดสิทธิ์หรือระงับ Super Admin คนสุดท้ายที่ยังเปิดใช้งานอยู่
      if ((target.role === 'superadmin' || target.role === 'admin') && (!(nextRole === 'superadmin' || nextRole === 'admin') || !nextActive)) {
        const [{ cnt }] = await sql`
          SELECT COUNT(*)::int AS cnt FROM admin_users WHERE role IN ('superadmin', 'admin') AND is_active = TRUE AND id <> ${id}
        `;
        if (cnt < 1) {
          return sendJson(res, 400, { error: 'ไม่สามารถระงับหรือลดสิทธิ์ Super Admin คนสุดท้ายของระบบได้' });
        }
      }

      let resetPass = false;
      if (body.new_password && String(body.new_password).trim()) {
        const pw = String(body.new_password).trim();
        if (pw.length < MIN_PASSWORD_LENGTH) {
          return sendJson(res, 400, { error: `รหัสผ่านใหม่ต้องมีอย่างน้อย ${MIN_PASSWORD_LENGTH} ตัวอักษร` });
        }
        await sql`UPDATE admin_users SET password_hash = ${hashPassword(pw)} WHERE id = ${id}`;
        await sql`DELETE FROM admin_sessions WHERE admin_id = ${id}`;
        resetPass = true;
      }

      if (body.reset_totp === true) {
        await sql`UPDATE admin_users SET totp_secret = NULL, totp_enabled = FALSE WHERE id = ${id}`;
      }

      const updated = await sql`
        UPDATE admin_users
        SET display_name = ${nextDisplay}, role = ${nextRole}, is_active = ${nextActive}
        WHERE id = ${id}
        RETURNING id, username, display_name, role, is_active, totp_enabled, last_login_at
      `;
      if (!nextActive) {
        await sql`DELETE FROM admin_sessions WHERE admin_id = ${id}`;
      }

      await logAudit(sql, admin, {
        action: 'update',
        resourceType: 'admin_user',
        resourceId: id,
        summary: `แก้ไขบัญชี "${target.username}" (บทบาท: ${nextRole}, สถานะ: ${nextActive ? 'เปิด' : 'ระงับ'}${resetPass ? ', รีเซ็ตรหัสผ่าน' : ''})`,
        beforeData: target,
        afterData: updated[0],
      });
      return sendJson(res, 200, { ok: true, user: updated[0] });
    }

    if (req.method === 'DELETE') {
      const id = Number(q.id);
      if (!Number.isInteger(id) || id <= 0) return sendJson(res, 400, { error: 'ระบุ id ไม่ถูกต้อง' });
      if (id === admin.id) return sendJson(res, 400, { error: 'ไม่สามารถลบบัญชีที่กำลังใช้งานอยู่ได้' });

      const rows = await sql`SELECT id, username, role FROM admin_users WHERE id = ${id} LIMIT 1`;
      if (!rows[0]) return sendJson(res, 404, { error: 'ไม่พบบัญชีผู้ดูแลนี้' });
      if (rows[0].role === 'superadmin' || rows[0].role === 'admin') {
        const [{ cnt }] = await sql`SELECT COUNT(*)::int AS cnt FROM admin_users WHERE role IN ('superadmin', 'admin') AND is_active = TRUE AND id <> ${id}`;
        if (cnt < 1) return sendJson(res, 400, { error: 'ไม่สามารถลบ Super Admin คนสุดท้ายของระบบได้' });
      }

      await sql`DELETE FROM admin_users WHERE id = ${id}`;
      await logAudit(sql, admin, {
        action: 'delete',
        resourceType: 'admin_user',
        resourceId: id,
        summary: `ลบบัญชีผู้ดูแล "${rows[0].username}"`,
        beforeData: rows[0],
      });
      return sendJson(res, 200, { ok: true, id });
    }

    return sendJson(res, 405, { error: 'Method Not Allowed' });
  } catch (err) {
    console.error('[api/admin-users] error:', err.message);
    if (err.code === '23505') return sendJson(res, 409, { error: 'ชื่อผู้ใช้นี้มีอยู่ในระบบแล้ว' });
    return sendJson(res, 500, { error: 'เกิดข้อผิดพลาดในการจัดการบัญชีผู้ดูแล' });
  }
};