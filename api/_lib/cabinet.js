'use strict';
/**
 * api/_lib/cabinet.js — จัดการข้อมูล 20 กระทรวง + คณะรัฐมนตรี + Audit Log + RBAC (admin|editor)
 */
const {
  getSql, applyCors, sendJson, getQuery, readJson,
  requireAdmin, logAudit, cleanStr,
} = require('./_db');
const { invalidatePromptCache } = require('./ai-knowledge');

const VALID_ROLES = new Set(['pm', 'dpm', 'pmo', 'minister', 'deputy']);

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
      }

      const [ministries, ministers] = await Promise.all([
        sql`SELECT id, name, short_name, description, org_count, emblem_file, sort_order, updated_at FROM cabinet_ministries ORDER BY sort_order ASC, id ASC`,
        isAdminMode
          ? sql`
              SELECT id, ministry_id, full_name, rank_title, role_code, is_deputy_pm, extra_title,
                     party, birth_date_text, age_text, province, education, experience,
                     photo_file, source_url, sort_order, is_active, updated_at
              FROM cabinet_ministers ORDER BY ministry_id ASC, sort_order ASC, id ASC
            `
          : sql`
              SELECT id, ministry_id, full_name, rank_title, role_code, is_deputy_pm, extra_title,
                     party, birth_date_text, age_text, province, education, experience,
                     photo_file, source_url, sort_order, is_active, updated_at
              FROM cabinet_ministers WHERE is_active = TRUE ORDER BY ministry_id ASC, sort_order ASC, id ASC
            `,
      ]);

      const latestUpdated = ministers.reduce((max, r) => {
        const t = r.updated_at ? new Date(r.updated_at).getTime() : 0;
        return t > max ? t : max;
      }, 0);

      return sendJson(
        res, 200,
        { updatedAt: latestUpdated ? new Date(latestUpdated).toISOString() : new Date().toISOString(), ministries, ministers },
        isAdminMode ? 'no-store' : 'public, s-maxage=60, stale-while-revalidate=300'
      );
    }

    if (req.method === 'POST') {
      const admin = await requireAdmin(req, res, ['admin', 'editor']);
      if (!admin) return;

      let body;
      try { body = await readJson(req); } catch (_) { return sendJson(res, 400, { error: 'รูปแบบ JSON ไม่ถูกต้อง' }); }

      const ministryId = cleanStr(body.ministry_id, 4);
      const fullName = cleanStr(body.full_name, 160);
      const roleCode = cleanStr(body.role_code || 'minister', 20);
      if (!ministryId || !fullName || !VALID_ROLES.has(roleCode)) {
        return sendJson(res, 400, { error: 'กรุณาระบุกระทรวง ชื่อ-นามสกุล และตำแหน่งให้ถูกต้อง' });
      }

      const inserted = await sql`
        INSERT INTO cabinet_ministers (
          ministry_id, full_name, rank_title, role_code, is_deputy_pm, extra_title,
          party, birth_date_text, age_text, province, education, experience,
          photo_file, source_url, sort_order, is_active, updated_by
        )
        VALUES (
          ${ministryId}, ${fullName}, ${cleanStr(body.rank_title, 60)}, ${roleCode},
          ${!!body.is_deputy_pm}, ${cleanStr(body.extra_title, 200)}, ${cleanStr(body.party, 160)},
          ${cleanStr(body.birth_date_text, 80)}, ${cleanStr(body.age_text, 40)}, ${cleanStr(body.province, 120)},
          ${cleanStr(body.education, 1500)}, ${cleanStr(body.experience, 1500)}, ${cleanStr(body.photo_file, 240)},
          ${cleanStr(body.source_url, 500)}, ${Number.isFinite(Number(body.sort_order)) ? Math.round(Number(body.sort_order)) : 50},
          ${body.is_active === undefined ? true : !!body.is_active}, ${admin.id}
        )
        RETURNING *
      `;
      invalidatePromptCache();
      await logAudit(sql, admin, {
        action: 'create',
        resourceType: 'cabinet_minister',
        resourceId: inserted[0].id,
        summary: `เพิ่มรัฐมนตรี "${fullName}"`,
        afterData: inserted[0],
      });
      return sendJson(res, 201, { ok: true, minister: inserted[0] });
    }

    if (req.method === 'PATCH') {
      const admin = await requireAdmin(req, res, ['admin', 'editor']);
      if (!admin) return;

      let body;
      try { body = await readJson(req); } catch (_) { return sendJson(res, 400, { error: 'รูปแบบ JSON ไม่ถูกต้อง' }); }

      if (body.target === 'ministry') {
        const mid = cleanStr(body.id, 4);
        if (!mid) return sendJson(res, 400, { error: 'ระบุรหัสกระทรวงไม่ถูกต้อง' });
        const curRows = await sql`SELECT * FROM cabinet_ministries WHERE id = ${mid} LIMIT 1`;
        if (!curRows[0]) return sendJson(res, 404, { error: 'ไม่พบกระทรวงนี้' });
        const c = curRows[0];
        const updated = await sql`
          UPDATE cabinet_ministries
          SET name = ${body.name !== undefined ? cleanStr(body.name, 200) : c.name},
              short_name = ${body.short_name !== undefined ? cleanStr(body.short_name, 80) : c.short_name},
              description = ${body.description !== undefined ? cleanStr(body.description, 500) : c.description},
              org_count = ${body.org_count !== undefined && Number.isFinite(Number(body.org_count)) ? Math.max(0, Math.round(Number(body.org_count))) : c.org_count},
              updated_at = NOW()
          WHERE id = ${mid}
          RETURNING *
        `;
        invalidatePromptCache();
        await logAudit(sql, admin, {
          action: 'update', resourceType: 'cabinet_ministry', resourceId: mid,
          summary: `แก้ไขกระทรวง "${updated[0].name}"`, beforeData: c, afterData: updated[0],
        });
        return sendJson(res, 200, { ok: true, ministry: updated[0] });
      }

      const id = Number(body.id || q.id);
      if (!Number.isInteger(id) || id <= 0) return sendJson(res, 400, { error: 'ระบุ id รัฐมนตรีไม่ถูกต้อง' });
      const curRows = await sql`SELECT * FROM cabinet_ministers WHERE id = ${id} LIMIT 1`;
      if (!curRows[0]) return sendJson(res, 404, { error: 'ไม่พบข้อมูลรัฐมนตรีรายการนี้' });
      const c = curRows[0];

      const nextRole = body.role_code !== undefined ? cleanStr(body.role_code, 20) : c.role_code;
      if (!VALID_ROLES.has(nextRole)) return sendJson(res, 400, { error: 'role_code ไม่ถูกต้อง' });

      const updated = await sql`
        UPDATE cabinet_ministers
        SET ministry_id = ${body.ministry_id !== undefined ? cleanStr(body.ministry_id, 4) : c.ministry_id},
            full_name = ${body.full_name !== undefined ? cleanStr(body.full_name, 160) : c.full_name},
            rank_title = ${body.rank_title !== undefined ? cleanStr(body.rank_title, 60) : c.rank_title},
            role_code = ${nextRole},
            is_deputy_pm = ${typeof body.is_deputy_pm === 'boolean' ? body.is_deputy_pm : c.is_deputy_pm},
            extra_title = ${body.extra_title !== undefined ? cleanStr(body.extra_title, 200) : c.extra_title},
            party = ${body.party !== undefined ? cleanStr(body.party, 160) : c.party},
            birth_date_text = ${body.birth_date_text !== undefined ? cleanStr(body.birth_date_text, 80) : c.birth_date_text},
            age_text = ${body.age_text !== undefined ? cleanStr(body.age_text, 40) : c.age_text},
            province = ${body.province !== undefined ? cleanStr(body.province, 120) : c.province},
            education = ${body.education !== undefined ? cleanStr(body.education, 1500) : c.education},
            experience = ${body.experience !== undefined ? cleanStr(body.experience, 1500) : c.experience},
            photo_file = ${body.photo_file !== undefined ? cleanStr(body.photo_file, 240) : c.photo_file},
            source_url = ${body.source_url !== undefined ? cleanStr(body.source_url, 500) : c.source_url},
            sort_order = ${body.sort_order !== undefined && Number.isFinite(Number(body.sort_order)) ? Math.round(Number(body.sort_order)) : c.sort_order},
            is_active = ${typeof body.is_active === 'boolean' ? body.is_active : c.is_active},
            updated_by = ${admin.id},
            updated_at = NOW()
        WHERE id = ${id}
        RETURNING *
      `;
      invalidatePromptCache();
      await logAudit(sql, admin, {
        action: 'update', resourceType: 'cabinet_minister', resourceId: id,
        summary: `แก้ไขข้อมูลรัฐมนตรี "${updated[0].full_name}"`, beforeData: c, afterData: updated[0],
      });
      return sendJson(res, 200, { ok: true, minister: updated[0] });
    }

    if (req.method === 'DELETE') {
      const admin = await requireAdmin(req, res, ['admin', 'editor']);
      if (!admin) return;
      const id = Number(q.id);
      if (!Number.isInteger(id) || id <= 0) return sendJson(res, 400, { error: 'ระบุ id ไม่ถูกต้อง' });
      const deleted = await sql`DELETE FROM cabinet_ministers WHERE id = ${id} RETURNING *`;
      if (!deleted[0]) return sendJson(res, 404, { error: 'ไม่พบข้อมูลรัฐมนตรีรายการนี้' });

      invalidatePromptCache();
      await logAudit(sql, admin, {
        action: 'delete', resourceType: 'cabinet_minister', resourceId: id,
        summary: `ลบชื่อรัฐมนตรี "${deleted[0].full_name}"`, beforeData: deleted[0],
      });
      return sendJson(res, 200, { ok: true, id: deleted[0].id });
    }

    return sendJson(res, 405, { error: 'Method Not Allowed' });
  } catch (err) {
    console.error('[api/cabinet] error:', err.message);
    if (err.code === '23505') return sendJson(res, 409, { error: 'มีรายชื่อรัฐมนตรีนี้ในกระทรวงเดียวกันอยู่แล้ว' });
    return sendJson(res, 500, { error: 'เกิดข้อผิดพลาดในการจัดการข้อมูลคณะรัฐมนตรี' });
  }
};