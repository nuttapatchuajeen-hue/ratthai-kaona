'use strict';
/**
 * api/_lib/voices.js — จัดการการ์ด "เสียงจากผู้ใช้งานจริง" + Audit Log + RBAC (admin|editor)
 */
const {
  getSql, applyCors, sendJson, getQuery, readJson,
  requireAdmin, logAudit, cleanStr,
} = require('./_db');

module.exports = async (req, res) => {
  const { handled } = applyCors(req, res, 'GET, POST, PATCH, DELETE, OPTIONS');
  if (handled) return;

  try {
    const sql = getSql();
    const q = getQuery(req);

    if (req.method === 'GET') {
      const isAdminMode = cleanStr(q.mode, 16).toLowerCase() === 'admin';
      if (isAdminMode) {
        const admin = await requireAdmin(req, res);
        if (!admin) return;
        const rows = await sql`SELECT id, slug, badge, name, role, text, sort_order, is_hidden, updated_at FROM voice_cards ORDER BY sort_order ASC, id ASC`;
        return sendJson(res, 200, { cards: rows });
      }
      const rows = await sql`SELECT id, slug, badge, name, role, text, sort_order FROM voice_cards WHERE is_hidden = FALSE ORDER BY sort_order ASC, id ASC`;
      return sendJson(res, 200, { cards: rows }, 'public, s-maxage=30, stale-while-revalidate=120');
    }

    if (req.method === 'POST') {
      const admin = await requireAdmin(req, res, ['admin', 'editor']);
      if (!admin) return;
      let body;
      try { body = await readJson(req); } catch (_) { return sendJson(res, 400, { error: 'รูปแบบ JSON ไม่ถูกต้อง' }); }

      const name = cleanStr(body.name, 200);
      const text = cleanStr(body.text, 1000);
      if (!name || !text) return sendJson(res, 400, { error: 'กรุณากรอกชื่อหัวข้อและข้อความในการ์ด' });
      const slug = cleanStr(body.slug, 64) || `v_${Date.now()}`;
      const badge = cleanStr(body.badge || '★', 16) || '★';
      const role = cleanStr(body.role || '', 200);
      const sortOrder = Number.isFinite(Number(body.sort_order)) ? Math.round(Number(body.sort_order)) : 5;
      const isHidden = !!body.is_hidden;

      const inserted = await sql`
        INSERT INTO voice_cards (slug, badge, name, role, text, sort_order, is_hidden, updated_by)
        VALUES (${slug}, ${badge}, ${name}, ${role}, ${text}, ${sortOrder}, ${isHidden}, ${admin.id})
        RETURNING id, slug, badge, name, role, text, sort_order, is_hidden, updated_at
      `;
      await logAudit(sql, admin, {
        action: 'create', resourceType: 'voice_card', resourceId: inserted[0].id,
        summary: `เพิ่มการ์ดเสียงผู้ใช้ "${name}"`, afterData: inserted[0],
      });
      return sendJson(res, 201, { ok: true, card: inserted[0] });
    }

    if (req.method === 'PATCH') {
      const admin = await requireAdmin(req, res, ['admin', 'editor']);
      if (!admin) return;
      let body;
      try { body = await readJson(req); } catch (_) { return sendJson(res, 400, { error: 'รูปแบบ JSON ไม่ถูกต้อง' }); }

      const id = Number(body.id || q.id);
      if (!Number.isInteger(id) || id <= 0) return sendJson(res, 400, { error: 'ระบุ id ไม่ถูกต้อง' });
      const existing = await sql`SELECT * FROM voice_cards WHERE id = ${id} LIMIT 1`;
      if (!existing[0]) return sendJson(res, 404, { error: 'ไม่พบการ์ดรายการนี้' });
      const cur = existing[0];

      const badge = body.badge !== undefined ? (cleanStr(body.badge, 16) || '★') : cur.badge;
      const name = body.name !== undefined ? cleanStr(body.name, 200) : cur.name;
      const role = body.role !== undefined ? cleanStr(body.role, 200) : cur.role;
      const text = body.text !== undefined ? cleanStr(body.text, 1000) : cur.text;
      const sortOrder = body.sort_order !== undefined && Number.isFinite(Number(body.sort_order)) ? Math.round(Number(body.sort_order)) : cur.sort_order;
      const isHidden = typeof body.is_hidden === 'boolean' ? body.is_hidden : cur.is_hidden;

      const updated = await sql`
        UPDATE voice_cards
        SET badge = ${badge}, name = ${name}, role = ${role}, text = ${text},
            sort_order = ${sortOrder}, is_hidden = ${isHidden}, updated_by = ${admin.id}, updated_at = NOW()
        WHERE id = ${id}
        RETURNING id, slug, badge, name, role, text, sort_order, is_hidden, updated_at
      `;
      await logAudit(sql, admin, {
        action: 'update', resourceType: 'voice_card', resourceId: id,
        summary: `แก้ไขการ์ดเสียงผู้ใช้ "${name}"`, beforeData: cur, afterData: updated[0],
      });
      return sendJson(res, 200, { ok: true, card: updated[0] });
    }

    if (req.method === 'DELETE') {
      const admin = await requireAdmin(req, res, ['admin', 'editor']);
      if (!admin) return;
      const id = Number(q.id);
      if (!Number.isInteger(id) || id <= 0) return sendJson(res, 400, { error: 'ระบุ id ไม่ถูกต้อง' });
      const deleted = await sql`DELETE FROM voice_cards WHERE id = ${id} RETURNING *`;
      if (!deleted[0]) return sendJson(res, 404, { error: 'ไม่พบการ์ดรายการนี้' });

      await logAudit(sql, admin, {
        action: 'delete', resourceType: 'voice_card', resourceId: id,
        summary: `ลบการ์ดเสียงผู้ใช้ "${deleted[0].name}"`, beforeData: deleted[0],
      });
      return sendJson(res, 200, { ok: true, id: deleted[0].id });
    }

    return sendJson(res, 405, { error: 'Method Not Allowed' });
  } catch (err) {
    console.error('[api/voices] error:', err.message);
    return sendJson(res, 500, { error: 'เกิดข้อผิดพลาดในการจัดการการ์ดเสียงผู้ใช้' });
  }
};