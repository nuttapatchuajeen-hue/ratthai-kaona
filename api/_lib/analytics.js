'use strict';
/**
 * api/_lib/analytics.js — สถิติยอดเข้าชม (PDPA-friendly) + สถิติคำถาม AI + Feedback 👍/👎 + ส่งต่อคำถามเข้าคลัง AI
 */
const {
  getSql, applyCors, sendJson, readJson, getClientIp,
  requireAdmin, logAudit, rateLimit, cleanStr,
} = require('./_db');
const { invalidatePromptCache } = require('./ai-knowledge');

function normalizePagePath(raw) {
  let p = String(raw || '/').trim();
  p = p.split('?')[0].split('#')[0];
  p = p.replace(/^\/ratthai-kaona(?=\/|$)/i, '');
  if (!p.startsWith('/')) p = '/' + p;
  p = p.replace(/\/index\.html$/i, '/');
  if (p.length > 1 && p.endsWith('/')) p = p.slice(0, -1);
  if (p === '') p = '/';
  return p.slice(0, 160);
}

function detectNoAnswer(reply) {
  const s = String(reply || '').slice(0, 260);
  return /ไม่มีข้อมูล|ไม่พบข้อมูล|ไม่ทราบข้อมูล|ไม่มีรายชื่อ|ไม่ปรากฏข้อมูล|ไม่ได้ระบุไว้ในข้อมูล/.test(s);
}

// ใช้สำหรับ SSE (/api/live) ตรวจจับความเปลี่ยนแปลงในฐานข้อมูลด้วย 1 query เบา ๆ
async function getLiveFingerprint(sql) {
  const [row] = await sql`
    SELECT
      (SELECT COALESCE(MAX(id), 0)::int FROM survey_responses) AS last_survey_id,
      (SELECT COUNT(*)::int FROM survey_responses) AS survey_count,
      (SELECT COALESCE(MAX(id), 0)::int FROM data_reports) AS last_report_id,
      (SELECT COUNT(*) FILTER (WHERE status IN ('open', 'in_review'))::int FROM data_reports) AS open_reports,
      (SELECT COALESCE(SUM(views), 0)::int FROM page_views_daily WHERE view_date = (NOW() AT TIME ZONE 'Asia/Bangkok')::date) AS today_views,
      (SELECT COALESCE(MAX(id), 0)::int FROM ai_chat_logs) AS last_ai_id,
      (SELECT COALESCE(MAX(id), 0)::int FROM audit_logs) AS last_audit_id
  `;
  return row || {};
}

async function handler(req, res) {
  const { handled } = applyCors(req, res, 'GET, POST, OPTIONS');
  if (handled) return;

  try {
    const sql = getSql();

    // ── POST ──
    if (req.method === 'POST') {
      const ip = getClientIp(req);
      let body = {};
      try { body = await readJson(req, 16 * 1024); } catch (_) { body = {}; }

      // 1) Admin 1-Click Promote: ส่งคำถามจาก log เข้าคลังความรู้ ai_knowledge
      if (body.type === 'promote_knowledge') {
        const admin = await requireAdmin(req, res, ['admin', 'editor']);
        if (!admin) return;
        const logId = Number(body.log_id);
        const title = cleanStr(body.title, 200);
        const content = cleanStr(body.content, 4000);
        if (!title || !content) return sendJson(res, 400, { error: 'กรุณากรอกชื่อหัวข้อและคำตอบอ้างอิง' });
        const topicKey = `faq_${Date.now().toString(36)}`;
        const inserted = await sql`
          INSERT INTO ai_knowledge (topic_key, title, content, sort_order, is_active, updated_by)
          VALUES (${topicKey}, ${title}, ${content}, 70, TRUE, ${admin.id})
          RETURNING id, topic_key, title, content, sort_order, is_active, updated_at
        `;
        if (Number.isInteger(logId) && logId > 0) {
          await sql`UPDATE ai_chat_logs SET promoted_knowledge_id = ${inserted[0].id} WHERE id = ${logId}`.catch(() => {});
        }
        invalidatePromptCache();
        await logAudit(sql, admin, {
          action: 'create',
          resourceType: 'ai_knowledge',
          resourceId: inserted[0].id,
          summary: `เพิ่มหัวข้อคลัง AI จากคำถามผู้ใช้: "${title}"`,
          afterData: inserted[0],
        });
        return sendJson(res, 201, { ok: true, item: inserted[0] });
      }

      // 2) Public AI Feedback (👍 / 👎)
      if (body.type === 'ai_feedback') {
        if (!rateLimit('analytics-fb', ip, 60, 600)) {
          return sendJson(res, 429, { error: 'ส่งคำติชมถี่เกินไป' });
        }
        const logId = Number(body.log_id);
        const fb = Number(body.feedback);
        if (!Number.isInteger(logId) || logId <= 0 || (fb !== 1 && fb !== -1)) {
          return sendJson(res, 400, { error: 'ข้อมูลคำติชมไม่ถูกต้อง' });
        }
        const note = cleanStr(body.note || '', 280);
        await sql`
          UPDATE ai_chat_logs
          SET feedback = ${fb}, feedback_note = CASE WHEN ${note} <> '' THEN ${note} ELSE feedback_note END
          WHERE id = ${logId} AND created_at >= NOW() - INTERVAL '24 hours'
        `;
        return sendJson(res, 200, { ok: true, log_id: logId, feedback: fb });
      }

      if (!rateLimit('analytics-pv', ip, 120, 60)) {
        return sendJson(res, 200, { ok: true, throttled: true });
      }

      // 3) บันทึกสถิติแชต AI (ทั้งจาก /api/chat และฝั่ง client ThaiLLM)
      if (body.type === 'ai') {
        const model = cleanStr(body.model || 'unknown', 80);
        const question = cleanStr(body.question || '', 220);
        const replyPreview = cleanStr(body.reply_preview || '', 300);
        const pagePath = normalizePagePath(body.page_path || '/');
        const responseMs = Math.max(0, Math.min(180000, Math.round(Number(body.response_ms) || 0)));
        const statusCode = Math.max(0, Math.min(599, Math.round(Number(body.status_code) || 200)));
        const isError = !!body.is_error || statusCode >= 400;
        const isNoAnswer = body.is_no_answer !== undefined ? !!body.is_no_answer : (!isError && detectNoAnswer(replyPreview));
        const inserted = await sql`
          INSERT INTO ai_chat_logs (model, question_preview, reply_preview, page_path, response_ms, status_code, is_error, is_no_answer)
          VALUES (${model}, ${question}, ${replyPreview}, ${pagePath}, ${responseMs}, ${statusCode}, ${isError}, ${isNoAnswer})
          RETURNING id
        `;
        return sendJson(res, 200, { ok: true, logged: 'ai', id: inserted[0] ? inserted[0].id : null });
      }

      // 4) บันทึกยอดเข้าชมรายวัน
      const pagePath = normalizePagePath(body.page_path || '/');
      if (/survey-admin/i.test(pagePath)) return sendJson(res, 200, { ok: true, skipped: true });
      const incSession = body.is_new_session ? 1 : 0;

      await sql`
        INSERT INTO page_views_daily (page_path, view_date, views, unique_sessions, updated_at)
        VALUES (${pagePath}, (NOW() AT TIME ZONE 'Asia/Bangkok')::date, 1, ${incSession}, NOW())
        ON CONFLICT (page_path, view_date) DO UPDATE
        SET views = page_views_daily.views + 1,
            unique_sessions = page_views_daily.unique_sessions + EXCLUDED.unique_sessions,
            updated_at = NOW()
      `;
      return sendJson(res, 200, { ok: true, page_path: pagePath });
    }

    // ── GET: สรุปสถิติเว็บ & AI (Admin) ──
    if (req.method === 'GET') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;

      const [totalsRows, dailyViews, topPages, aiSummaryRows, aiByModel, recentAiLogs, aiGapLogs, openReportsRows] = await Promise.all([
        sql`
          SELECT
            COALESCE(SUM(views), 0)::int AS total_views,
            COALESCE(SUM(CASE WHEN view_date = (NOW() AT TIME ZONE 'Asia/Bangkok')::date THEN views ELSE 0 END), 0)::int AS today_views,
            COALESCE(SUM(CASE WHEN view_date >= (NOW() AT TIME ZONE 'Asia/Bangkok')::date - 6 THEN views ELSE 0 END), 0)::int AS views_7d,
            COALESCE(SUM(CASE WHEN view_date >= (NOW() AT TIME ZONE 'Asia/Bangkok')::date - 29 THEN views ELSE 0 END), 0)::int AS views_30d,
            COALESCE(SUM(CASE WHEN view_date >= (NOW() AT TIME ZONE 'Asia/Bangkok')::date - 29 THEN unique_sessions ELSE 0 END), 0)::int AS sessions_30d
          FROM page_views_daily
        `,
        sql`
          SELECT TO_CHAR(view_date, 'YYYY-MM-DD') AS date, SUM(views)::int AS views, SUM(unique_sessions)::int AS unique_sessions
          FROM page_views_daily
          WHERE view_date >= (NOW() AT TIME ZONE 'Asia/Bangkok')::date - 29
          GROUP BY view_date ORDER BY view_date ASC
        `,
        sql`
          SELECT page_path, SUM(views)::int AS views, SUM(unique_sessions)::int AS unique_sessions
          FROM page_views_daily
          WHERE view_date >= (NOW() AT TIME ZONE 'Asia/Bangkok')::date - 29
          GROUP BY page_path ORDER BY views DESC LIMIT 15
        `,
        sql`
          SELECT
            COUNT(*)::int AS total_chats,
            COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '30 days')::int AS chats_30d,
            COUNT(*) FILTER (WHERE is_error = TRUE AND created_at >= NOW() - INTERVAL '30 days')::int AS errors_30d,
            COUNT(*) FILTER (WHERE is_no_answer = TRUE AND created_at >= NOW() - INTERVAL '30 days')::int AS no_answer_30d,
            COUNT(*) FILTER (WHERE feedback = 1 AND created_at >= NOW() - INTERVAL '30 days')::int AS feedback_up_30d,
            COUNT(*) FILTER (WHERE feedback = -1 AND created_at >= NOW() - INTERVAL '30 days')::int AS feedback_down_30d,
            COALESCE(ROUND(AVG(response_ms) FILTER (WHERE is_error = FALSE AND created_at >= NOW() - INTERVAL '30 days')), 0)::int AS avg_ms_30d
          FROM ai_chat_logs
        `,
        sql`
          SELECT model, COUNT(*)::int AS count,
                 COALESCE(ROUND(AVG(response_ms)), 0)::int AS avg_ms,
                 COUNT(*) FILTER (WHERE is_error = TRUE)::int AS errors,
                 COUNT(*) FILTER (WHERE feedback = 1)::int AS up_cnt,
                 COUNT(*) FILTER (WHERE feedback = -1)::int AS down_cnt
          FROM ai_chat_logs
          WHERE created_at >= NOW() - INTERVAL '30 days'
          GROUP BY model ORDER BY count DESC
        `,
        sql`
          SELECT id, model, question_preview, reply_preview, page_path, response_ms,
                 status_code, is_error, is_no_answer, feedback, promoted_knowledge_id, created_at
          FROM ai_chat_logs
          ORDER BY created_at DESC LIMIT 40
        `,
        sql`
          SELECT id, model, question_preview, reply_preview, page_path,
                 is_no_answer, feedback, is_error, promoted_knowledge_id, created_at
          FROM ai_chat_logs
          WHERE (is_no_answer = TRUE OR feedback = -1)
            AND question_preview <> ''
          ORDER BY created_at DESC LIMIT 30
        `,
        sql`
          SELECT COUNT(*) FILTER (WHERE status = 'open')::int AS open_reports,
                 COUNT(*) FILTER (WHERE status = 'in_review')::int AS review_reports
          FROM data_reports
        `,
      ]);

      const t = totalsRows[0] || {};
      const a = aiSummaryRows[0] || {};
      const r = openReportsRows[0] || {};

      return sendJson(res, 200, {
        summary: {
          total_views: t.total_views || 0,
          today_views: t.today_views || 0,
          views_7d: t.views_7d || 0,
          views_30d: t.views_30d || 0,
          sessions_30d: t.sessions_30d || 0,
          total_chats: a.total_chats || 0,
          chats_30d: a.chats_30d || 0,
          ai_errors_30d: a.errors_30d || 0,
          ai_no_answer_30d: a.no_answer_30d || 0,
          ai_feedback_up_30d: a.feedback_up_30d || 0,
          ai_feedback_down_30d: a.feedback_down_30d || 0,
          ai_avg_ms_30d: a.avg_ms_30d || 0,
          open_reports: r.open_reports || 0,
          review_reports: r.review_reports || 0,
        },
        dailyViews,
        topPages,
        aiByModel,
        recentAiLogs,
        aiGapLogs,
      });
    }

    return sendJson(res, 405, { error: 'Method Not Allowed' });
  } catch (err) {
    console.error('[api/analytics] error:', err.message);
    return sendJson(res, 500, { error: 'เกิดข้อผิดพลาดในการจัดการสถิติเว็บไซต์' });
  }
}

handler.getLiveFingerprint = getLiveFingerprint;
handler.detectNoAnswer = detectNoAnswer;
module.exports = handler;