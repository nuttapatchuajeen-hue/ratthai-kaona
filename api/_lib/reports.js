'use strict';
/**
 * api/_lib/reports.js — ระบบแจ้งข้อมูลผิด / เสนอแก้ไขจากผู้ใช้งาน + แนบภาพหลักฐาน + แจ้งเตือนอีเมล + บันทึกแก้ไขสาธารณะ
 */
const {
  getSql, applyCors, sendJson, getQuery, readJson,
  getClientIp, hashIpDaily, requireAdmin, getSiteSetting,
  logAudit, rateLimit, cleanStr,
} = require('./_db');
const { sendAlert } = require('./_alert');

const VALID_STATUSES = new Set(['open', 'in_review', 'resolved', 'dismissed']);
const VALID_CATEGORIES = new Set([
  'ข้อมูลคลาดเคลื่อน', 'ข้อมูลไม่อัปเดต', 'ลิงก์/รูปภาพเสีย',
  'การแสดงผล/บั๊กหน้าเว็บ', 'เสนอเพิ่มข้อมูล', 'อื่น ๆ',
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
      const rawAtt = cleanStr(body.attachment_key || '', 220).replace(/^s3:/, '');
      const attachmentKey = /^report\/[a-zA-Z0-9._-]+$/.test(rawAtt) ? rawAtt : '';

      if (description.length < 5) {
        return sendJson(res, 400, { error: 'กรุณาระบุรายละเอียดอย่างน้อย 5 ตัวอักษร' });
      }
      if (referenceUrl && !/^https?:\/\//i.test(referenceUrl)) {
        return sendJson(res, 400, { error: 'ลิงก์อ้างอิงต้องขึ้นต้นด้วย http:// หรือ https://' });
      }

      const ipHash = hashIpDaily(req);
      const inserted = await sql`
        INSERT INTO data_reports (page_path, section_name, category, description, reference_url, reporter_name, attachment_key, ip_hash)
        VALUES (${pagePath}, ${sectionName}, ${category}, ${description}, ${referenceUrl}, ${reporterName}, ${attachmentKey}, ${ipHash})
        RETURNING id, status, created_at
      `;

      // ส่งอีเมลเตือนแอดมินแบบไม่บล็อกผู้ใช้ (ตรวจการตั้งค่า site_controls.alert_on_report)
      const notifyTask = (async () => {
        const controls = await getSiteSetting(sql, 'site_controls', { alert_on_report: true });
        if (controls.alert_on_report !== false) {
          await sendAlert('report', {
            id: inserted[0].id, page_path: pagePath, section_name: sectionName,
            category, description, attachment_key: attachmentKey,
          }, `report-${inserted[0].id}`);
        }
      })().catch(() => {});

      try {
        const { waitUntil } = require('@neon/functions');
        if (typeof waitUntil === 'function') waitUntil(notifyTask);
      } catch (_) {}

      return sendJson(res, 201, { ok: true, report: inserted[0] });
    }

    // ── GET (Admin) ──
    if (req.method === 'GET') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;

      const statusFilter = cleanStr(q.status || 'all', 24).toLowerCase();
      const [countsRows, items] = await Promise.all([
        sql`SELECT status, COUNT(*)::int AS cnt FROM data_reports GROUP BY status`,
        VALID_STATUSES.has(statusFilter)
          ? sql`
              SELECT id, page_path, section_name, category, description, reference_url,
                     reporter_name, attachment_key, status, admin_note,
                     is_public_changelog, public_summary, created_at, updated_at
              FROM data_reports
              WHERE status = ${statusFilter}
              ORDER BY created_at DESC, id DESC LIMIT 200
            `
          : sql`
              SELECT id, page_path, section_name, category, description, reference_url,
                     reporter_name, attachment_key, status, admin_note,
                     is_public_changelog, public_summary, created_at, updated_at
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

    // ── PATCH (Admin: admin|editor|moderator) ──
    if (req.method === 'PATCH') {
      const admin = await requireAdmin(req, res, ['admin', 'editor', 'moderator']);
      if (!admin) return;

      let body;
      try { body = await readJson(req); } catch (_) { return sendJson(res, 400, { error: 'รูปแบบ JSON ไม่ถูกต้อง' }); }

      const id = Number(body.id || q.id);
      if (!Number.isInteger(id) || id <= 0) return sendJson(res, 400, { error: 'ระบุ id ไม่ถูกต้อง' });

      const curRows = await sql`SELECT * FROM data_reports WHERE id = ${id} LIMIT 1`;
      if (!curRows[0]) return sendJson(res, 404, { error: 'ไม่พบรายงานรายการนี้' });
      const c = curRows[0];

      const nextStatus = body.status !== undefined ? cleanStr(body.status, 24) : c.status;
      if (!VALID_STATUSES.has(nextStatus)) return sendJson(res, 400, { error: 'สถานะไม่ถูกต้อง' });
      const nextNote = body.admin_note !== undefined ? cleanStr(body.admin_note, 1000) : c.admin_note;
      const nextPub = typeof body.is_public_changelog === 'boolean' ? body.is_public_changelog : c.is_public_changelog;
      const nextPubSum = body.public_summary !== undefined ? cleanStr(body.public_summary, 500) : c.public_summary;

      const updated = await sql`
        UPDATE data_reports
        SET status = ${nextStatus},
            admin_note = ${nextNote},
            is_public_changelog = ${nextPub},
            public_summary = ${nextPubSum},
            resolved_by = ${admin.id},
            updated_at = NOW()
        WHERE id = ${id}
        RETURNING id, status, admin_note, is_public_changelog, public_summary, updated_at
      `;
      await logAudit(sql, admin, {
        action: 'update',
        resourceType: 'data_report',
        resourceId: id,
        summary: `อัปเดตรายงาน #${id} → ${nextStatus}${nextPub ? ' (เผยแพร่ Changelog)' : ''}`,
        beforeData: { status: c.status, admin_note: c.admin_note, is_public_changelog: c.is_public_changelog },
        afterData: updated[0],
      });
      return sendJson(res, 200, { ok: true, report: updated[0] });
    }

    // ── DELETE (Admin: admin|editor|moderator) ──
    if (req.method === 'DELETE') {
      const admin = await requireAdmin(req, res, ['admin', 'editor', 'moderator']);
      if (!admin) return;
      const id = Number(q.id);
      if (!Number.isInteger(id) || id <= 0) return sendJson(res, 400, { error: 'ระบุ id ไม่ถูกต้อง' });
      const deleted = await sql`DELETE FROM data_reports WHERE id = ${id} RETURNING id, description`;
      if (!deleted[0]) return sendJson(res, 404, { error: 'ไม่พบรายงานรายการนี้' });

      await logAudit(sql, admin, {
        action: 'delete',
        resourceType: 'data_report',
        resourceId: id,
        summary: `ลบรายงานแจ้งข้อมูลผิด #${id}`,
      });
      return sendJson(res, 200, { ok: true, id: deleted[0].id });
    }

    return sendJson(res, 405, { error: 'Method Not Allowed' });
  } catch (err) {
    console.error('[api/reports] error:', err.message);
    return sendJson(res, 500, { error: 'เกิดข้อผิดพลาดในการจัดการรายงานแจ้งข้อมูลผิด' });
  }
};