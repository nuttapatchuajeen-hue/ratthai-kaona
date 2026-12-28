'use strict';
/**
 * api/_lib/backup.js — ส่งออก CSV UTF-8 BOM ทุกตาราง + ดาวน์โหลด Backup JSON Snapshot ทั้งระบบ
 *   GET /api/backup?target=all&format=json            → สำรองฐานข้อมูลทั้งระบบ (Super Admin: admin เท่านั้น, ไม่รวมรหัสผ่าน/โทเคน)
 *   GET /api/backup?target=reports|cabinet|voices|ai_knowledge|analytics|ai_logs|audit|survey&format=csv|json (Admin)
 */
const {
  getSql, applyCors, sendJson, getQuery, requireAdmin, buildCsv, cleanStr,
} = require('./_db');

module.exports = async (req, res) => {
  const { handled } = applyCors(req, res, 'GET, OPTIONS');
  if (handled) return;
  if (req.method !== 'GET') return sendJson(res, 405, { error: 'Method Not Allowed' });

  try {
    const sql = getSql();
    const q = getQuery(req);
    const target = cleanStr(q.target || 'all', 32).toLowerCase();
    const format = cleanStr(q.format || (target === 'all' ? 'json' : 'csv'), 12).toLowerCase();

    const admin = await requireAdmin(req, res, target === 'all' ? ['admin'] : undefined);
    if (!admin) return;

    const stamp = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);

    if (target === 'all') {
      const [
        ministries, ministers, aiKnowledge, aiDocuments, voices, surveys,
        reports, banners, settings, pageViews, aiLogs, auditLogs, users,
      ] = await Promise.all([
        sql`SELECT * FROM cabinet_ministries ORDER BY sort_order ASC, id ASC`,
        sql`SELECT * FROM cabinet_ministers ORDER BY ministry_id ASC, sort_order ASC, id ASC`,
        sql`SELECT * FROM ai_knowledge ORDER BY sort_order ASC, id ASC`,
        sql`SELECT id, slug, title, category, source_name, object_key, chunk_count, is_active, raw_text, created_at, updated_at FROM ai_documents ORDER BY id ASC`,
        sql`SELECT * FROM voice_cards ORDER BY sort_order ASC, id ASC`,
        sql`SELECT id, gender, age, status, freq, ratings, avg_score, comment, edited_comment, is_hidden, created_at, updated_at FROM survey_responses ORDER BY id DESC LIMIT 5000`,
        sql`SELECT id, page_path, section_name, category, description, reference_url, reporter_name, attachment_key, status, admin_note, is_public_changelog, public_summary, created_at, updated_at FROM data_reports ORDER BY id DESC LIMIT 2000`,
        sql`SELECT * FROM site_banners ORDER BY sort_order ASC, id ASC`,
        sql`SELECT setting_key, value, updated_at FROM site_settings ORDER BY setting_key ASC`,
        sql`SELECT * FROM page_views_daily ORDER BY view_date DESC, page_path ASC LIMIT 5000`,
        sql`SELECT id, model, question_preview, reply_preview, page_path, response_ms, status_code, is_error, is_no_answer, feedback, created_at FROM ai_chat_logs ORDER BY id DESC LIMIT 2000`,
        sql`SELECT id, admin_username, action, resource_type, resource_id, summary, created_at FROM audit_logs ORDER BY id DESC LIMIT 1000`,
        sql`SELECT id, username, display_name, role, is_active, totp_enabled, created_at, last_login_at FROM admin_users ORDER BY id ASC`,
      ]);

      const snapshot = {
        schema: 'ratthai-kaona-backup-v2',
        exported_at: new Date().toISOString(),
        exported_by: admin.username,
        counts: {
          cabinet_ministries: ministries.length,
          cabinet_ministers: ministers.length,
          ai_knowledge: aiKnowledge.length,
          ai_documents: aiDocuments.length,
          voice_cards: voices.length,
          survey_responses: surveys.length,
          data_reports: reports.length,
          site_banners: banners.length,
          site_settings: settings.length,
          page_views_daily: pageViews.length,
          ai_chat_logs: aiLogs.length,
          audit_logs: auditLogs.length,
          admin_users: users.length,
        },
        data: {
          cabinet_ministries: ministries,
          cabinet_ministers: ministers,
          ai_knowledge: aiKnowledge,
          ai_documents: aiDocuments,
          voice_cards: voices,
          survey_responses: surveys,
          data_reports: reports,
          site_banners: banners,
          site_settings: settings,
          page_views_daily: pageViews,
          ai_chat_logs: aiLogs,
          audit_logs: auditLogs,
          admin_users: users,
        },
      };

      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="ratthai-kaona-backup-${stamp}.json"`);
      res.setHeader('Cache-Control', 'no-store');
      res.end(JSON.stringify(snapshot, null, 2));
      return;
    }

    let headers = [];
    let rows = [];
    let rawJson = null;

    if (target === 'reports') {
      rawJson = await sql`
        SELECT id, created_at, status, category, page_path, section_name, description,
               reference_url, reporter_name, attachment_key, admin_note, is_public_changelog, public_summary
        FROM data_reports ORDER BY id DESC LIMIT 2000
      `;
      headers = ['ID', 'วันที่แจ้ง', 'สถานะ', 'ประเภท', 'หน้าเว็บ', 'หัวข้อ', 'รายละเอียด', 'อ้างอิง', 'ผู้แจ้ง', 'ภาพแนบ', 'หมายเหตุแอดมิน', 'เผยแพร่สาธารณะ', 'สรุปสาธารณะ'];
      rows = rawJson.map((r) => [r.id, r.created_at, r.status, r.category, r.page_path, r.section_name, r.description, r.reference_url, r.reporter_name, r.attachment_key, r.admin_note, r.is_public_changelog ? 'ใช่' : 'ไม่', r.public_summary]);
    } else if (target === 'cabinet') {
      rawJson = await sql`
        SELECT m.id, m.ministry_id, mn.short_name AS ministry_name, m.rank_title, m.full_name,
               m.role_code, m.is_deputy_pm, m.extra_title, m.party, m.province, m.is_active, m.source_url, m.updated_at
        FROM cabinet_ministers m
        JOIN cabinet_ministries mn ON mn.id = m.ministry_id
        ORDER BY m.ministry_id ASC, m.sort_order ASC, m.id ASC
      `;
      headers = ['ID', 'รหัสกระทรวง', 'กระทรวง', 'ยศ', 'ชื่อ-นามสกุล', 'ตำแหน่ง', 'รองนายกฯ', 'ตำแหน่งควบ', 'พรรค', 'จังหวัด', 'Active', 'แหล่งอ้างอิง', 'อัปเดตล่าสุด'];
      rows = rawJson.map((r) => [r.id, r.ministry_id, r.ministry_name, r.rank_title, r.full_name, r.role_code, r.is_deputy_pm ? 'ใช่' : 'ไม่', r.extra_title, r.party, r.province, r.is_active ? 'แสดง' : 'ซ่อน', r.source_url, r.updated_at]);
    } else if (target === 'ai_knowledge') {
      rawJson = await sql`SELECT id, topic_key, title, content, sort_order, is_active, updated_at FROM ai_knowledge ORDER BY sort_order ASC, id ASC`;
      headers = ['ID', 'topic_key', 'ชื่อหัวข้อ', 'เนื้อหาอ้างอิง', 'ลำดับ', 'เปิดใช้งาน', 'อัปเดตล่าสุด'];
      rows = rawJson.map((r) => [r.id, r.topic_key, r.title, r.content, r.sort_order, r.is_active ? 'เปิด' : 'ปิด', r.updated_at]);
    } else if (target === 'analytics') {
      rawJson = await sql`SELECT TO_CHAR(view_date, 'YYYY-MM-DD') AS view_date, page_path, views, unique_sessions FROM page_views_daily ORDER BY view_date DESC, views DESC LIMIT 5000`;
      headers = ['วันที่', 'หน้าเว็บ', 'ยอดเข้าชม', 'เซสชันไม่ซ้ำ'];
      rows = rawJson.map((r) => [r.view_date, r.page_path, r.views, r.unique_sessions]);
    } else if (target === 'ai_logs') {
      rawJson = await sql`
        SELECT id, created_at, model, page_path, question_preview, response_ms, status_code, is_error, is_no_answer, feedback
        FROM ai_chat_logs ORDER BY id DESC LIMIT 2000
      `;
      headers = ['ID', 'เวลา', 'โมเดล', 'หน้าเว็บ', 'คำถาม', 'เวลาตอบ(ms)', 'สถานะ', 'Error', 'ตอบไม่ได้', 'Feedback'];
      rows = rawJson.map((r) => [r.id, r.created_at, r.model, r.page_path, r.question_preview, r.response_ms, r.status_code, r.is_error ? 'ใช่' : 'ไม่', r.is_no_answer ? 'ใช่' : 'ไม่', r.feedback === 1 ? 'ถูกใจ' : r.feedback === -1 ? 'ไม่ถูกใจ' : '']);
    } else if (target === 'audit') {
      rawJson = await sql`SELECT id, created_at, admin_username, action, resource_type, resource_id, summary FROM audit_logs ORDER BY id DESC LIMIT 1000`;
      headers = ['ID', 'เวลา', 'ผู้ดำเนินการ', 'การกระทำ', 'ประเภทข้อมูล', 'รหัสข้อมูล', 'สรุป'];
      rows = rawJson.map((r) => [r.id, r.created_at, r.admin_username, r.action, r.resource_type, r.resource_id, r.summary]);
    } else if (target === 'voices') {
      rawJson = await sql`SELECT id, slug, badge, name, role, text, sort_order, is_hidden, updated_at FROM voice_cards ORDER BY sort_order ASC, id ASC`;
      headers = ['ID', 'slug', 'ป้าย', 'หัวข้อ', 'คำอธิบาย', 'ข้อความ', 'ลำดับ', 'ซ่อน', 'อัปเดตล่าสุด'];
      rows = rawJson.map((r) => [r.id, r.slug, r.badge, r.name, r.role, r.text, r.sort_order, r.is_hidden ? 'ซ่อน' : 'แสดง', r.updated_at]);
    } else {
      return sendJson(res, 400, { error: 'target ไม่ถูกต้อง' });
    }

    if (format === 'json') {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="ratthai-${target}-${stamp}.json"`);
      res.setHeader('Cache-Control', 'no-store');
      res.end(JSON.stringify(rawJson, null, 2));
      return;
    }

    const csv = buildCsv(headers, rows);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="ratthai-${target}-${stamp}.csv"`);
    res.setHeader('Cache-Control', 'no-store');
    res.end(csv);
  } catch (err) {
    console.error('[api/backup] error:', err.message);
    return sendJson(res, 500, { error: 'เกิดข้อผิดพลาดในการส่งออกข้อมูล' });
  }
};