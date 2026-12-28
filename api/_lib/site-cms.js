'use strict';
/**
 * api/_lib/site-cms.js — ควบคุมหน้าเว็บ & เนื้อหาโดยไม่ต้องแก้โค้ด (Site CMS & Controls)
 *   GET    /api/site-cms?public=1  → แบนเนอร์ที่เปิดอยู่ + site_controls + static_overrides + บันทึกแก้ไขสาธารณะ (Public)
 *   GET    /api/site-cms           → ข้อมูลทั้งหมดสำหรับหน้า Admin (banners, settings)
 *   POST   /api/site-cms           → สร้างแบนเนอร์ประกาศใหม่ (Admin: admin|editor)
 *   PATCH  /api/site-cms           → แก้ไขแบนเนอร์ หรือตั้งค่าระบบเมื่อ target='setting' (Admin: admin|editor)
 *   DELETE /api/site-cms?id=123    → ลบแบนเนอร์ (Admin: admin|editor)
 */
const {
  getSql, applyCors, sendJson, getQuery, readJson,
  requireAdmin, logAudit, getSiteSetting, setSiteSetting, cleanStr,
} = require('./_db');
const { invalidatePromptCache } = require('./ai-knowledge');

const VALID_TONES = new Set(['info', 'warn', 'urgent', 'mourning', 'success']);
const ALLOWED_SETTINGS = new Set(['site_controls', 'ai_config', 'static_overrides']);

function parseOptionalTimestamp(v) {
  if (v === null || v === undefined || String(v).trim() === '') return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

module.exports = async (req, res) => {
  const { handled } = applyCors(req, res, 'GET, POST, PATCH, DELETE, OPTIONS');
  if (handled) return;

  try {
    const sql = getSql();
    const q = getQuery(req);

    if (req.method === 'GET' && String(q.public || '') === '1') {
      const [banners, controls, overrides, changelog] = await Promise.all([
        sql`
          SELECT id, title, message_th, message_en, link_url, link_label, image_key,
                 tone, target_pages, starts_at, ends_at, dismissible, sort_order, updated_at
          FROM site_banners
          WHERE is_active = TRUE
            AND (starts_at IS NULL OR starts_at <= NOW())
            AND (ends_at IS NULL OR ends_at >= NOW())
          ORDER BY sort_order ASC, id DESC
          LIMIT 10
        `,
        getSiteSetting(sql, 'site_controls', {}),
        getSiteSetting(sql, 'static_overrides', {}),
        sql`
          SELECT id, page_path, section_name, category, public_summary, admin_note, updated_at
          FROM data_reports
          WHERE status = 'resolved' AND is_public_changelog = TRUE
          ORDER BY updated_at DESC
          LIMIT 25
        `,
      ]);

      return sendJson(
        res,
        200,
        {
          banners,
          controls: {
            maintenance_mode: !!controls.maintenance_mode,
            maintenance_message: cleanStr(controls.maintenance_message || '', 300),
            data_updated_labels: controls.data_updated_labels || {},
          },
          overrides,
          changelog: changelog.map((c) => ({
            id: c.id,
            page_path: c.page_path,
            section_name: c.section_name,
            category: c.category,
            summary: (c.public_summary || c.admin_note || '').trim(),
            updated_at: c.updated_at,
          })),
        },
        'public, s-maxage=60, stale-while-revalidate=300'
      );
    }

    if (req.method === 'GET') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;

      const [banners, settingRows] = await Promise.all([
        sql`
          SELECT id, title, message_th, message_en, link_url, link_label, image_key,
                 tone, target_pages, starts_at, ends_at, dismissible, is_active, sort_order, updated_at, created_at
          FROM site_banners
          ORDER BY sort_order ASC, id DESC
        `,
        sql`SELECT setting_key, value, updated_at FROM site_settings`,
      ]);

      const settings = {};
      for (const r of settingRows) settings[r.setting_key] = r.value;
      return sendJson(res, 200, { banners, settings });
    }

    if (req.method === 'POST') {
      const admin = await requireAdmin(req, res, ['admin', 'editor']);
      if (!admin) return;

      let body;
      try { body = await readJson(req); } catch (_) { return sendJson(res, 400, { error: 'รูปแบบ JSON ไม่ถูกต้อง' }); }

      const title = cleanStr(body.title, 180);
      const messageTh = cleanStr(body.message_th, 1000);
      if (!title || !messageTh) {
        return sendJson(res, 400, { error: 'กรุณากรอกหัวข้อและข้อความประกาศภาษาไทย' });
      }
      const messageEn = cleanStr(body.message_en || '', 1000);
      const linkUrl = cleanStr(body.link_url || '', 500);
      if (linkUrl && !/^(https?:\/\/|\/)/i.test(linkUrl)) {
        return sendJson(res, 400, { error: 'ลิงก์ต้องขึ้นต้นด้วย https://, http:// หรือ /' });
      }
      const linkLabel = cleanStr(body.link_label || '', 100);
      const imageKey = cleanStr(body.image_key || '', 240);
      const tone = VALID_TONES.has(body.tone) ? body.tone : 'info';
      const targetPages = cleanStr(body.target_pages || 'all', 180) || 'all';
      const startsAt = parseOptionalTimestamp(body.starts_at);
      const endsAt = parseOptionalTimestamp(body.ends_at);
      const dismissible = body.dismissible === undefined ? true : !!body.dismissible;
      const isActive = body.is_active === undefined ? true : !!body.is_active;
      const sortOrder = Number.isFinite(Number(body.sort_order)) ? Math.round(Number(body.sort_order)) : 50;

      const inserted = await sql`
        INSERT INTO site_banners (
          title, message_th, message_en, link_url, link_label, image_key,
          tone, target_pages, starts_at, ends_at, dismissible, is_active, sort_order, updated_by
        )
        VALUES (
          ${title}, ${messageTh}, ${messageEn}, ${linkUrl}, ${linkLabel}, ${imageKey},
          ${tone}, ${targetPages}, ${startsAt}::timestamptz, ${endsAt}::timestamptz,
          ${dismissible}, ${isActive}, ${sortOrder}, ${admin.id}
        )
        RETURNING *
      `;
      await logAudit(sql, admin, {
        action: 'create',
        resourceType: 'site_banner',
        resourceId: inserted[0].id,
        summary: `สร้างแถบประกาศ "${title}"`,
        afterData: inserted[0],
      });
      return sendJson(res, 201, { ok: true, banner: inserted[0] });
    }

    if (req.method === 'PATCH') {
      const admin = await requireAdmin(req, res, ['admin', 'editor']);
      if (!admin) return;

      let body;
      try { body = await readJson(req); } catch (_) { return sendJson(res, 400, { error: 'รูปแบบ JSON ไม่ถูกต้อง' }); }

      if (body.target === 'setting') {
        const key = cleanStr(body.setting_key || body.key, 64);
        if (!ALLOWED_SETTINGS.has(key)) return sendJson(res, 400, { error: 'setting_key ไม่ถูกต้อง' });
        if (!body.value || typeof body.value !== 'object' || Array.isArray(body.value)) {
          return sendJson(res, 400, { error: 'ค่าการตั้งค่าต้องเป็น JSON object' });
        }
        const before = await getSiteSetting(sql, key, {});
        const merged = Object.assign({}, before, body.value);
        await setSiteSetting(sql, key, merged, admin.id);
        if (key === 'ai_config' || key === 'static_overrides') invalidatePromptCache();
        await logAudit(sql, admin, {
          action: 'update',
          resourceType: 'site_setting',
          resourceId: key,
          summary: `อัปเดตการตั้งค่าระบบ "${key}"`,
          beforeData: { setting_key: key, value: before },
          afterData: { setting_key: key, value: merged },
        });
        return sendJson(res, 200, { ok: true, setting_key: key, value: merged });
      }

      const id = Number(body.id || q.id);
      if (!Number.isInteger(id) || id <= 0) return sendJson(res, 400, { error: 'ระบุ id แบนเนอร์ไม่ถูกต้อง' });
      const curRows = await sql`SELECT * FROM site_banners WHERE id = ${id} LIMIT 1`;
      if (!curRows[0]) return sendJson(res, 404, { error: 'ไม่พบแถบประกาศนี้' });
      const c = curRows[0];

      const linkUrl = body.link_url !== undefined ? cleanStr(body.link_url, 500) : c.link_url;
      if (linkUrl && !/^(https?:\/\/|\/)/i.test(linkUrl)) {
        return sendJson(res, 400, { error: 'ลิงก์ต้องขึ้นต้นด้วย https://, http:// หรือ /' });
      }
      const tone = body.tone !== undefined ? (VALID_TONES.has(body.tone) ? body.tone : c.tone) : c.tone;
      const startsAt = body.starts_at !== undefined ? parseOptionalTimestamp(body.starts_at) : c.starts_at;
      const endsAt = body.ends_at !== undefined ? parseOptionalTimestamp(body.ends_at) : c.ends_at;

      const updated = await sql`
        UPDATE site_banners
        SET title        = ${body.title !== undefined ? cleanStr(body.title, 180) : c.title},
            message_th   = ${body.message_th !== undefined ? cleanStr(body.message_th, 1000) : c.message_th},
            message_en   = ${body.message_en !== undefined ? cleanStr(body.message_en, 1000) : c.message_en},
            link_url     = ${linkUrl},
            link_label   = ${body.link_label !== undefined ? cleanStr(body.link_label, 100) : c.link_label},
            image_key    = ${body.image_key !== undefined ? cleanStr(body.image_key, 240) : c.image_key},
            tone         = ${tone},
            target_pages = ${body.target_pages !== undefined ? (cleanStr(body.target_pages, 180) || 'all') : c.target_pages},
            starts_at    = ${startsAt}::timestamptz,
            ends_at      = ${endsAt}::timestamptz,
            dismissible  = ${typeof body.dismissible === 'boolean' ? body.dismissible : c.dismissible},
            is_active    = ${typeof body.is_active === 'boolean' ? body.is_active : c.is_active},
            sort_order   = ${body.sort_order !== undefined && Number.isFinite(Number(body.sort_order)) ? Math.round(Number(body.sort_order)) : c.sort_order},
            updated_by   = ${admin.id},
            updated_at   = NOW()
        WHERE id = ${id}
        RETURNING *
      `;
      await logAudit(sql, admin, {
        action: 'update',
        resourceType: 'site_banner',
        resourceId: id,
        summary: `แก้ไขแถบประกาศ "${updated[0].title}"`,
        beforeData: c,
        afterData: updated[0],
      });
      return sendJson(res, 200, { ok: true, banner: updated[0] });
    }

    if (req.method === 'DELETE') {
      const admin = await requireAdmin(req, res, ['admin', 'editor']);
      if (!admin) return;
      const id = Number(q.id);
      if (!Number.isInteger(id) || id <= 0) return sendJson(res, 400, { error: 'ระบุ id ไม่ถูกต้อง' });
      const deleted = await sql`DELETE FROM site_banners WHERE id = ${id} RETURNING *`;
      if (!deleted[0]) return sendJson(res, 404, { error: 'ไม่พบแถบประกาศนี้' });

      await logAudit(sql, admin, {
        action: 'delete',
        resourceType: 'site_banner',
        resourceId: id,
        summary: `ลบแถบประกาศ "${deleted[0].title}"`,
        beforeData: deleted[0],
      });
      return sendJson(res, 200, { ok: true, id });
    }

    return sendJson(res, 405, { error: 'Method Not Allowed' });
  } catch (err) {
    console.error('[api/site-cms] error:', err.message);
    return sendJson(res, 500, { error: 'เกิดข้อผิดพลาดในการจัดการเนื้อหาหน้าเว็บ' });
  }
};