'use strict';
/**
 * api/_lib/analytics.js — สถิติยอดเข้าชมรายหน้า (PDPA-friendly) + สถิติคำถามผู้ช่วย AI
 *   POST /api/analytics              → บันทึกยอดเข้าชมรายวัน (Public, ไม่เก็บ IP/ข้อมูลส่วนบุคคล)
 *   GET  /api/analytics              → แดชบอร์ดสรุปยอดเข้าชม 30 วัน, หน้ายอดนิยม, สถิติ AI (Admin)
 */
const {
  getSql,
  applyCors,
  sendJson,
  readJson,
  getClientIp,
  requireAdmin,
  rateLimit,
  cleanStr,
} = require('./_db');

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

module.exports = async (req, res) => {
  const { handled } = applyCors(req, res, 'GET, POST, OPTIONS');
  if (handled) return;

  try {
    const sql = getSql();

    // ── POST: บันทึกยอดเข้าชม (Public, ส่งผ่าน sendBeacon / fetch keepalive) ──
    if (req.method === 'POST') {
      const ip = getClientIp(req);
      if (!rateLimit('analytics-pv', ip, 120, 60)) {
        return sendJson(res, 200, { ok: true, throttled: true });
      }

      let body = {};
      try { body = await readJson(req, 8 * 1024); } catch (_) { body = {}; }

      // รองรับบันทึกสถิติแชต AI จากฝั่ง client (สำหรับโมเดลที่วิ่งผ่าน proxy อื่น เช่น ThaiLLM บน Netlify)
      if (body.type === 'ai') {
        const model = cleanStr(body.model || 'unknown', 80);
        const question = cleanStr(body.question || '', 220);
        const pagePath = normalizePagePath(body.page_path || '/');
        const responseMs = Math.max(0, Math.min(180000, Math.round(Number(body.response_ms) || 0)));
        const statusCode = Math.max(0, Math.min(599, Math.round(Number(body.status_code) || 200)));
        const isError = !!body.is_error || statusCode >= 400;
        await sql`
          INSERT INTO ai_chat_logs (model, question_preview, page_path, response_ms, status_code, is_error)
          VALUES (${model}, ${question}, ${pagePath}, ${responseMs}, ${statusCode}, ${isError})
        `;
        return sendJson(res, 200, { ok: true, logged: 'ai' });
      }

      // ข้ามหน้า admin
      const pagePath = normalizePagePath(body.page_path || '/');
      if (/survey-admin/i.test(pagePath)) {
        return sendJson(res, 200, { ok: true, skipped: true });
      }
      const incSession = body.is_new_session ? 1 : 0;

      // ใช้ปฏิทินเวลาไทย (Asia/Bangkok) เพื่อให้ตัวเลขรายวันตรงกับเวลาในไทย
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

      const [totalsRows, dailyViews, topPages, aiSummaryRows, aiByModel, recentAiLogs, openReportsRows] = await Promise.all([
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
          SELECT TO_CHAR(view_date, 'YYYY-MM-DD') AS date,
                 SUM(views)::int AS views,
                 SUM(unique_sessions)::int AS unique_sessions
          FROM page_views_daily
          WHERE view_date >= (NOW() AT TIME ZONE 'Asia/Bangkok')::date - 29
          GROUP BY view_date
          ORDER BY view_date ASC
        `,
        sql`
          SELECT page_path,
                 SUM(views)::int AS views,
                 SUM(unique_sessions)::int AS unique_sessions
          FROM page_views_daily
          WHERE view_date >= (NOW() AT TIME ZONE 'Asia/Bangkok')::date - 29
          GROUP BY page_path
          ORDER BY views DESC
          LIMIT 15
        `,
        sql`
          SELECT
            COUNT(*)::int AS total_chats,
            COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '30 days')::int AS chats_30d,
            COUNT(*) FILTER (WHERE is_error = TRUE AND created_at >= NOW() - INTERVAL '30 days')::int AS errors_30d,
            COALESCE(ROUND(AVG(response_ms) FILTER (WHERE is_error = FALSE AND created_at >= NOW() - INTERVAL '30 days')), 0)::int AS avg_ms_30d
          FROM ai_chat_logs
        `,
        sql`
          SELECT model,
                 COUNT(*)::int AS count,
                 COALESCE(ROUND(AVG(response_ms)), 0)::int AS avg_ms,
                 COUNT(*) FILTER (WHERE is_error = TRUE)::int AS errors
          FROM ai_chat_logs
          WHERE created_at >= NOW() - INTERVAL '30 days'
          GROUP BY model
          ORDER BY count DESC
        `,
        sql`
          SELECT id, model, question_preview, page_path, response_ms, status_code, is_error, created_at
          FROM ai_chat_logs
          ORDER BY created_at DESC, id DESC
          LIMIT 40
        `,
        sql`
          SELECT COUNT(*)::int AS open_reports
          FROM data_reports
          WHERE status IN ('open', 'in_review')
        `,
      ]);

      const tv = totalsRows[0] || {};
      const ai = aiSummaryRows[0] || {};
      const rep = openReportsRows[0] || {};

      return sendJson(res, 200, {
        summary: {
          total_views: tv.total_views || 0,
          today_views: tv.today_views || 0,
          views_7d: tv.views_7d || 0,
          views_30d: tv.views_30d || 0,
          sessions_30d: tv.sessions_30d || 0,
          total_chats: ai.total_chats || 0,
          chats_30d: ai.chats_30d || 0,
          ai_errors_30d: ai.errors_30d || 0,
          ai_avg_ms_30d: ai.avg_ms_30d || 0,
          open_reports: rep.open_reports || 0,
        },
        dailyViews,
        topPages,
        aiByModel,
        recentAiLogs,
      });
    }

    return sendJson(res, 405, { error: 'Method Not Allowed' });
  } catch (err) {
    console.error('[api/analytics] error:', err.message);
    return sendJson(res, 500, { error: 'เกิดข้อผิดพลาดในการโหลดสถิติการใช้งาน' });
  }
};
