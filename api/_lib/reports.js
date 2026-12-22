'use strict';
/**
 * api/_lib/reports.js — ระบบแจ้งข้อมูลผิด / เสนอแก้ไขจากผู้ใช้งาน (Neon Postgres)
 *   POST   /api/reports             → ส่งแจ้งข้อมูลผิดจากหน้าใดก็ได้ (Public + honeypot + rate limit)
 *   GET    /api/reports             → รายการแจ้งเตือนทั้งหมด + จำนวนแยกตามสถานะ (Admin)
 *   PATCH  /api/reports             → อัปเดตสถานะ (open|in_review|resolved|dismissed) และหมายเหตุ (Admin)
 *   DELETE /api/reports?id=123      → ลบรายการแจ้งเตือน (Admin)
 */
const {
  getSql,
  applyCors,
  sendJson,
  getQuery,
  readJson,
  getClientIp,
  hashIpDaily,
  requireAdmin,
  rateLimit,
  cleanStr,
} = require('./_db');

const VALID_STATUSES = new Set(['open', 'in_review', 'resolved', 'dismissed']);
const VALID_CATEGORIES = new Set([
  'ข้อมูลคลาดเคลื่อน',
  'ข้อมูลไม่อัปเดต',
  'ลิงก์/รูปภาพเสีย',
  'การแสดงผล/บั๊กหน้าเว็บ',
  'เสนอเพิ่มข้อมูล',
  'อื่น ๆ',
]);

module.exports = async (req, res) => {
  const { handled } = applyCors(req, res, 'GET, POST, PATCH, DELETE, OPTIONS');
  if (handled) return;

  try {
    const sql = getSql();
    const q = getQuery(req);

    // ── POST: แจ้งข้อมูลผิด (Public) ──
    if (req.method === 'POST') {
      const ip = getClientIp(req);
      if (!rateLimit('reports-post', ip, 10, 3600)) {
        return sendJson(res, 429, { error: 'ส่งรายงานถี่เกินไป กรุณารอสักครู่แล้วลองใหม่ครับ' });
      }

      let body;
      try { body = await readJson(req); } catch (_) { return sendJson(res, 400, { error: 'รูปแบบ JSON ไม่ถูกต้อง' }); }

      // Honeypot กันบอต
      if (body.website && String(body.website).trim() !== '') {
        return sendJson(res, 200, { ok: true, id: 0 });
      }

      const pagePath = cleanStr(body.page_path || '/', 255) || '/';
      const sectionName = cleanStr(body.section_name || '', 200);
      const rawCat = cleanStr(body.category || 'ข้อมูลคลาดเคลื่อน', 60);
      const category = VALID_CATEGORIES.has(rawCat) ? rawCat : 'ข้อมูลคลาดเคลื่อน';
      const description = cleanStr(body.description || '', 2000);
      const referenceUrl = cleanStr(body.reference_url || '', 500);
      const reporterName = cleanStr(body.reporter_name || '', 120);

      if (description.length < 5) {
        return sendJson(res, 400, { error: 'กรุณาระบุรายละเอียดอย่างน้อย 5 ตัวอักษร' });
      }
      if (referenceUrl && !/^https?:\/\//i.test(referenceUrl)) {
        return sendJson(res, 400, { error: 'ลิงก์อ้างอิงต้องขึ้นต้นด้วย http:// หรือ https://' });
      }

      const ipHash = hashIpDaily(req);
      const inserted = await sql`
        INSERT INTO data_reports (page_path, section_name, category, description, reference_url, reporter_name, ip_hash)
        VALUES (${pagePath}, ${sectionName}, ${category}, ${description}, ${referenceUrl}, ${reporterName}, ${ipHash})
        RETURNING id, status, created_at
      `;

      return sendJson(res, 201, { ok: true, report: inserted[0] });
    }

    // ── GET (Admin) ──
    if (req.method === 'GET') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;

      const statusFilter = cleanStr(q.status || 'all', 24).toLowerCase();
      const [countsRows, items] = await Promise.all([
        sql`
          SELECT status, COUNT(*)::int AS cnt
          FROM data_reports
          GROUP BY status
        `,
        VALID_STATUSES.has(statusFilter)
          ? sql`
              SELECT id, page_path, section_name, category, description, reference_url,
                     reporter_name, status, admin_note, created_at, updated_at
              FROM data_reports
              WHERE status = ${statusFilter}
              ORDER BY created_at DESC, id DESC
              LIMIT 200
            `
          : sql`
              SELECT id, page_path, section_name, category, description, reference_url,
                     reporter_name, status, admin_note, created_at, updated_at
              FROM data_reports
              ORDER BY
                CASE status WHEN 'open' THEN 1 WHEN 'in_review' THEN 2 WHEN 'resolved' THEN 3 ELSE 4 END,
                created_at DESC, id DESC
              LIMIT 200
            `,
      ]);

      const counts = { open: 0, in_review: 0, resolved: 0, dismissed: 0, total: 0 };
      for (const r of countsRows) {
        if (Object.prototype.hasOwnProperty.call(counts, r.status)) {
          counts[r.status] = r.cnt;
          counts.total += r.cnt;
        }
      }
      return sendJson(res, 200, { counts, items });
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

      const curRows = await sql`SELECT id, status, admin_note FROM data_reports WHERE id = ${id} LIMIT 1`;
      if (!curRows[0]) return sendJson(res, 404, { error: 'ไม่พบรายงานรายการนี้' });

      const nextStatus = body.status !== undefined ? cleanStr(body.status, 24) : curRows[0].status;
      if (!VALID_STATUSES.has(nextStatus)) {
        return sendJson(res, 400, { error: 'สถานะไม่ถูกต้อง' });
      }
      const nextNote = body.admin_note !== undefined ? cleanStr(body.admin_note, 1000) : curRows[0].admin_note;

      const updated = await sql`
        UPDATE data_reports
        SET status = ${nextStatus},
            admin_note = ${nextNote},
            resolved_by = ${admin.id},
            updated_at = NOW()
        WHERE id = ${id}
        RETURNING id, status, admin_note, updated_at
      `;
      return sendJson(res, 200, { ok: true, report: updated[0] });
    }

    // ── DELETE (Admin) ──
    if (req.method === 'DELETE') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;

      const id = Number(q.id);
      if (!Number.isInteger(id) || id <= 0) {
        return sendJson(res, 400, { error: 'ระบุ id ไม่ถูกต้อง' });
      }
      const deleted = await sql`DELETE FROM data_reports WHERE id = ${id} RETURNING id`;
      if (!deleted[0]) return sendJson(res, 404, { error: 'ไม่พบรายงานรายการนี้' });

      return sendJson(res, 200, { ok: true, id: deleted[0].id });
    }

    return sendJson(res, 405, { error: 'Method Not Allowed' });
  } catch (err) {
    console.error('[api/reports] error:', err.message);
    return sendJson(res, 500, { error: 'เกิดข้อผิดพลาดในการจัดการรายงานแจ้งข้อมูลผิด' });
  }
};
