'use strict';
/**
 * api/_lib/audit.js — ประวัติการแก้ไขทั้งหมด + ระบบย้อนกลับ (Audit Log & Rollback Engine)
 *   GET  /api/audit?resource=...&limit=80  → ดูประวัติการแก้ไขพร้อม before/after snapshot (Admin)
 *   POST /api/audit { action:'rollback', id } → ย้อนคืนค่าเดิม (before_data) กลับลงฐานข้อมูล (Admin: admin|editor)
 */
const {
  getSql, applyCors, sendJson, getQuery, readJson,
  requireAdmin, logAudit, setSiteSetting, cleanStr,
} = require('./_db');
const { invalidatePromptCache } = require('./ai-knowledge');

const ROLLBACKABLE = new Set([
  'cabinet_minister',
  'cabinet_ministry',
  'ai_knowledge',
  'voice_card',
  'site_banner',
  'site_setting',
  'survey_response',
]);

async function performRollback(sql, log, admin) {
  const b = log.before_data;
  if (!b || typeof b !== 'object') {
    throw new Error('รายการนี้ไม่มีข้อมูลก่อนแก้ไข (before_data) จึงไม่สามารถย้อนกลับได้');
  }
  const rt = log.resource_type;

  if (rt === 'cabinet_minister') {
    await sql`
      INSERT INTO cabinet_ministers (
        id, ministry_id, full_name, rank_title, role_code, is_deputy_pm, extra_title,
        party, birth_date_text, age_text, province, education, experience,
        photo_file, source_url, sort_order, is_active, updated_by, updated_at
      )
      VALUES (
        ${Number(b.id)}, ${b.ministry_id}, ${b.full_name}, ${b.rank_title || ''}, ${b.role_code},
        ${!!b.is_deputy_pm}, ${b.extra_title || ''}, ${b.party || ''}, ${b.birth_date_text || ''},
        ${b.age_text || ''}, ${b.province || ''}, ${b.education || ''}, ${b.experience || ''},
        ${b.photo_file || ''}, ${b.source_url || ''}, ${Number(b.sort_order) || 50},
        ${b.is_active !== false}, ${admin.id}, NOW()
      )
      ON CONFLICT (id) DO UPDATE SET
        ministry_id = EXCLUDED.ministry_id, full_name = EXCLUDED.full_name, rank_title = EXCLUDED.rank_title,
        role_code = EXCLUDED.role_code, is_deputy_pm = EXCLUDED.is_deputy_pm, extra_title = EXCLUDED.extra_title,
        party = EXCLUDED.party, birth_date_text = EXCLUDED.birth_date_text, age_text = EXCLUDED.age_text,
        province = EXCLUDED.province, education = EXCLUDED.education, experience = EXCLUDED.experience,
        photo_file = EXCLUDED.photo_file, source_url = EXCLUDED.source_url, sort_order = EXCLUDED.sort_order,
        is_active = EXCLUDED.is_active, updated_by = ${admin.id}, updated_at = NOW()
    `;
    invalidatePromptCache();
    return `ย้อนคืนข้อมูลรัฐมนตรี "${b.full_name}"`;
  }

  if (rt === 'cabinet_ministry') {
    await sql`
      UPDATE cabinet_ministries
      SET name = ${b.name}, short_name = ${b.short_name}, description = ${b.description || ''},
          org_count = ${Number(b.org_count) || 0}, updated_at = NOW()
      WHERE id = ${b.id}
    `;
    invalidatePromptCache();
    return `ย้อนคืนข้อมูลกระทรวง "${b.name}"`;
  }

  if (rt === 'ai_knowledge') {
    await sql`
      INSERT INTO ai_knowledge (id, topic_key, title, content, sort_order, is_active, updated_by, updated_at)
      VALUES (${Number(b.id)}, ${b.topic_key}, ${b.title}, ${b.content}, ${Number(b.sort_order) || 60}, ${b.is_active !== false}, ${admin.id}, NOW())
      ON CONFLICT (id) DO UPDATE SET
        title = EXCLUDED.title, content = EXCLUDED.content,
        sort_order = EXCLUDED.sort_order, is_active = EXCLUDED.is_active,
        updated_by = ${admin.id}, updated_at = NOW()
    `;
    invalidatePromptCache();
    return `ย้อนคืนหัวข้อคลัง AI "${b.title}"`;
  }

  if (rt === 'voice_card') {
    await sql`
      INSERT INTO voice_cards (id, slug, badge, name, role, text, sort_order, is_hidden, updated_by, updated_at)
      VALUES (${Number(b.id)}, ${b.slug}, ${b.badge || '★'}, ${b.name}, ${b.role || ''}, ${b.text}, ${Number(b.sort_order) || 50}, ${!!b.is_hidden}, ${admin.id}, NOW())
      ON CONFLICT (id) DO UPDATE SET
        badge = EXCLUDED.badge, name = EXCLUDED.name, role = EXCLUDED.role, text = EXCLUDED.text,
        sort_order = EXCLUDED.sort_order, is_hidden = EXCLUDED.is_hidden,
        updated_by = ${admin.id}, updated_at = NOW()
    `;
    return `ย้อนคืนการ์ดเสียงผู้ใช้ "${b.name}"`;
  }

  if (rt === 'site_banner') {
    await sql`
      INSERT INTO site_banners (
        id, title, message_th, message_en, link_url, link_label, image_key,
        tone, target_pages, starts_at, ends_at, dismissible, is_active, sort_order, updated_by, updated_at
      )
      VALUES (
        ${Number(b.id)}, ${b.title}, ${b.message_th}, ${b.message_en || ''}, ${b.link_url || ''},
        ${b.link_label || ''}, ${b.image_key || ''}, ${b.tone || 'info'}, ${b.target_pages || 'all'},
        ${b.starts_at || null}::timestamptz, ${b.ends_at || null}::timestamptz,
        ${b.dismissible !== false}, ${!!b.is_active}, ${Number(b.sort_order) || 50}, ${admin.id}, NOW()
      )
      ON CONFLICT (id) DO UPDATE SET
        title = EXCLUDED.title, message_th = EXCLUDED.message_th, message_en = EXCLUDED.message_en,
        link_url = EXCLUDED.link_url, link_label = EXCLUDED.link_label, image_key = EXCLUDED.image_key,
        tone = EXCLUDED.tone, target_pages = EXCLUDED.target_pages, starts_at = EXCLUDED.starts_at,
        ends_at = EXCLUDED.ends_at, dismissible = EXCLUDED.dismissible, is_active = EXCLUDED.is_active,
        sort_order = EXCLUDED.sort_order, updated_by = ${admin.id}, updated_at = NOW()
    `;
    return `ย้อนคืนแถบประกาศ "${b.title}"`;
  }

  if (rt === 'site_setting' && b.setting_key && b.value) {
    await setSiteSetting(sql, b.setting_key, b.value, admin.id);
    invalidatePromptCache();
    return `ย้อนคืนการตั้งค่าระบบ "${b.setting_key}"`;
  }

  if (rt === 'survey_response') {
    await sql`
      UPDATE survey_responses
      SET is_hidden = ${!!b.is_hidden}, edited_comment = ${b.edited_comment ?? null}, updated_at = NOW()
      WHERE id = ${Number(b.id)}
    `;
    return `ย้อนคืนสถานะแบบประเมิน #${b.id}`;
  }

  throw new Error('ยังไม่รองรับการย้อนกลับสำหรับประเภทข้อมูลนี้');
}

module.exports = async (req, res) => {
  const { handled } = applyCors(req, res, 'GET, POST, OPTIONS');
  if (handled) return;

  try {
    const sql = getSql();
    const q = getQuery(req);

    if (req.method === 'GET') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;

      const resource = cleanStr(q.resource || 'all', 40);
      const limit = Math.max(10, Math.min(200, Number(q.limit) || 80));

      const logs = resource && resource !== 'all'
        ? await sql`
            SELECT id, admin_id, admin_username, action, resource_type, resource_id, summary,
                   before_data, after_data, created_at
            FROM audit_logs
            WHERE resource_type = ${resource}
            ORDER BY id DESC
            LIMIT ${limit}
          `
        : await sql`
            SELECT id, admin_id, admin_username, action, resource_type, resource_id, summary,
                   before_data, after_data, created_at
            FROM audit_logs
            ORDER BY id DESC
            LIMIT ${limit}
          `;

      return sendJson(res, 200, {
        logs: logs.map((l) => ({
          ...l,
          can_rollback: !!(l.before_data && ROLLBACKABLE.has(l.resource_type) && (l.action === 'update' || l.action === 'delete')),
        })),
      });
    }

    if (req.method === 'POST') {
      const admin = await requireAdmin(req, res, ['admin', 'editor']);
      if (!admin) return;

      let body;
      try { body = await readJson(req); } catch (_) { return sendJson(res, 400, { error: 'รูปแบบ JSON ไม่ถูกต้อง' }); }
      if (cleanStr(body.action, 20) !== 'rollback') return sendJson(res, 400, { error: 'action ไม่ถูกต้อง' });

      const id = Number(body.id);
      if (!Number.isInteger(id) || id <= 0) return sendJson(res, 400, { error: 'ระบุ id ประวัติไม่ถูกต้อง' });

      const rows = await sql`SELECT * FROM audit_logs WHERE id = ${id} LIMIT 1`;
      if (!rows[0]) return sendJson(res, 404, { error: 'ไม่พบประวัติการแก้ไขรายการนี้' });
      const log = rows[0];
      if (log.resource_type === 'site_setting' && admin.role !== 'superadmin' && admin.role !== 'admin') {
        return sendJson(res, 403, { error: 'เฉพาะ Super Admin เท่านั้นที่ย้อนคืนการตั้งค่าระบบได้' });
      }

      const msg = await performRollback(sql, log, admin);
      await logAudit(sql, admin, {
        action: 'rollback',
        resourceType: log.resource_type,
        resourceId: log.resource_id,
        summary: `${msg} (ย้อนจากประวัติ #${log.id})`,
        afterData: log.before_data,
      });

      return sendJson(res, 200, { ok: true, message: msg });
    }

    return sendJson(res, 405, { error: 'Method Not Allowed' });
  } catch (err) {
    console.error('[api/audit] error:', err.message);
    return sendJson(res, 500, { error: err.message || 'เกิดข้อผิดพลาดในประวัติการแก้ไข' });
  }
};