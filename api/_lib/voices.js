'use strict';
/**
 * api/_lib/voices.js — จัดการการ์ด "เสียงจากผู้ใช้งานจริง" บนหน้าแรก (แทน hub/data/voices-config.json)
 *   GET    /api/voices              → การ์ดที่เปิดแสดง (Public)
 *   GET    /api/voices?mode=admin   → การ์ดทั้งหมดรวมที่ซ่อนอยู่ (Admin)
 *   POST   /api/voices              → เพิ่มการ์ดใหม่ (Admin)
 *   PATCH  /api/voices              → แก้ไข/ซ่อน/จัดลำดับการ์ด (Admin)
 *   DELETE /api/voices?id=123       → ลบการ์ด (Admin)
 */
const {
  getSql,
  applyCors,
  sendJson,
  getQuery,
  readJson,
  requireAdmin,
  cleanStr,
} = require('./_db');

module.exports = async (req, res) => {
  const { handled } = applyCors(req, res, 'GET, POST, PATCH, DELETE, OPTIONS');
  if (handled) return;

  try {
    const sql = getSql();
    const q = getQuery(req);

    // ── GET ──
    if (req.method === 'GET') {
      const isAdminMode = cleanStr(q.mode, 16).toLowerCase() === 'admin';
      if (isAdminMode) {
        const admin = await requireAdmin(req, res);
        if (!admin) return;
        const rows = await sql`
          SELECT id, slug, badge, name, role, text, sort_order, is_hidden, updated_at
          FROM voice_cards
          ORDER BY sort_order ASC, id ASC
        `;
        return sendJson(res, 200, { cards: rows });
      }

      const rows = await sql`
        SELECT id, slug, badge, name, role, text, sort_order
        FROM voice_cards
        WHERE is_hidden = FALSE
        ORDER BY sort_order ASC, id ASC
      `;
      return sendJson(res, 200, { cards: rows }, 'public, s-maxage=30, stale-while-revalidate=120');
    }

    // ── POST (Admin) ──
    if (req.method === 'POST') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;

      let body;
      try { body = await readJson(req); } catch (_) { return sendJson(res, 400, { error: 'รูปแบบ JSON ไม่ถูกต้อง' }); }

      const name = cleanStr(body.name, 200);
      const text = cleanStr(body.text, 1000);
      if (!name || !text) {
        return sendJson(res, 400, { error: 'กรุณากรอกชื่อหัวข้อและข้อความในการ์ด' });
      }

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
      return sendJson(res, 201, { ok: true, card: inserted[0] });
    }

    // ── PATCH (Admin) ──
    if (req.method === 'PATCH') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;

      let body;
      try { body = await readJson(req); } catch (_) { return sendJson(res, 400, { error: 'รูปแบบ JSON ไม่ถูกต้อง' }); }

      const id = Number(body.id || q.id);
      if (!Number.isInteger(id) || id <= 0) {
        return sendJson(res, 400, { error: 'ระบุ id ไม่ถูกต้อง' });
      }

      const existing = await sql`SELECT * FROM voice_cards WHERE id = ${id} LIMIT 1`;
      if (!existing[0]) return sendJson(res, 404, { error: 'ไม่พบการ์ดรายการนี้' });
      const cur = existing[0];

      const badge = body.badge !== undefined ? (cleanStr(body.badge, 16) || '★') : cur.badge;
      const name = body.name !== undefined ? cleanStr(body.name, 200) : cur.name;
      const role = body.role !== undefined ? cleanStr(body.role, 200) : cur.role;
      const text = body.text !== undefined ? cleanStr(body.text, 1000) : cur.text;
      const sortOrder = body.sort_order !== undefined && Number.isFinite(Number(body.sort_order))
        ? Math.round(Number(body.sort_order))
        : cur.sort_order;
      const isHidden = typeof body.is_hidden === 'boolean' ? body.is_hidden : cur.is_hidden;

      const updated = await sql`
        UPDATE voice_cards
        SET badge = ${badge}, name = ${name}, role = ${role}, text = ${text},
            sort_order = ${sortOrder}, is_hidden = ${isHidden},
            updated_by = ${admin.id}, updated_at = NOW()
        WHERE id = ${id}
        RETURNING id, slug, badge, name, role, text, sort_order, is_hidden, updated_at
      `;
      return sendJson(res, 200, { ok: true, card: updated[0] });
    }

    // ── DELETE (Admin) ──
    if (req.method === 'DELETE') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;

      const id = Number(q.id);
      if (!Number.isInteger(id) || id <= 0) {
        return sendJson(res, 400, { error: 'ระบุ id ไม่ถูกต้อง' });
      }
      const deleted = await sql`DELETE FROM voice_cards WHERE id = ${id} RETURNING id`;
      if (!deleted[0]) return sendJson(res, 404, { error: 'ไม่พบการ์ดรายการนี้' });

      return sendJson(res, 200, { ok: true, id: deleted[0].id });
    }

    return sendJson(res, 405, { error: 'Method Not Allowed' });
  } catch (err) {
    console.error('[api/voices] error:', err.message);
    return sendJson(res, 500, { error: 'เกิดข้อผิดพลาดในการจัดการการ์ดเสียงผู้ใช้' });
  }
};
