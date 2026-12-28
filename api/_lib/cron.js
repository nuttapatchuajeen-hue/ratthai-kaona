'use strict';
/**
 * api/_lib/cron.js — ตัวรับงานตั้งเวลา (Neon Function Triggers + ปุ่มกดรันมือจากหน้า Admin)
 *   - job=health : ตรวจสุขภาพ API ทั้ง 16 ตัว + อัปเดตแคชสำรอง + ส่งเมลเตือนหากมีตัวล่ม
 *   - job=digest : ส่งอีเมลสรุปภาพรวมรายสัปดาห์ผ่าน Resend
 *   ยืนยันตัวตนได้ 2 ทาง:
 *     1. Neon Function Trigger delivery (x-neon-trigger-invocation-id ตรวจสอบผ่าน parseTriggerDelivery)
 *     2. Admin Bearer Token (role: admin|editor) สำหรับกด "ส่งสรุปรายสัปดาห์ทันที" หรือ "รันตรวจทันที"
 */
const {
  getSql, applyCors, sendJson, getQuery, readJson,
  requireAdmin, getSiteSetting, logAudit, cleanStr,
} = require('./_db');
const { sendAlert, alertStatus } = require('./_alert');
const { runHealthSweep } = require('./health');

async function verifyTrigger(req) {
  if (req._triggerVerified) return req._triggerVerified;
  // fallback สำหรับการตรวจจาก header + body กรณีเรียกผ่าน Node adapter
  const hdrId = String((req.headers && req.headers['x-neon-trigger-invocation-id']) || '').trim();
  if (!hdrId) return null;
  let body = {};
  try { body = await readJson(req); } catch (_) { return null; }
  if (body && body.invocation_id === hdrId && body.trigger && body.trigger.type === 'schedule') {
    return { invocationId: hdrId, triggerName: body.trigger.name || '' };
  }
  return null;
}

async function runWeeklyDigest(sql, forceSend) {
  const controls = await getSiteSetting(sql, 'site_controls', {});
  if (!forceSend && controls.weekly_digest_enabled === false) {
    return { ok: true, skipped: true, reason: 'weekly_digest_disabled' };
  }
  if (!alertStatus().ready) {
    return { ok: false, error: 'ยังไม่ได้ตั้งค่า RESEND_API_KEY / ALERT_EMAIL_TO' };
  }

  const [[pv], [sv], [rp], [ai], [lg], apiRows] = await Promise.all([
    sql`
      SELECT COALESCE(SUM(views), 0)::int AS total_views,
             COALESCE(SUM(CASE WHEN view_date >= (NOW() AT TIME ZONE 'Asia/Bangkok')::date - 6 THEN views ELSE 0 END), 0)::int AS views_7d
      FROM page_views_daily
    `,
    sql`
      SELECT COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '7 days')::int AS surveys_7d,
             COALESCE(AVG(avg_score), 0)::numeric(4,2) AS survey_avg
      FROM survey_responses
    `,
    sql`
      SELECT COUNT(*) FILTER (WHERE status IN ('open', 'in_review'))::int AS reports_open,
             COUNT(*) FILTER (WHERE status = 'resolved' AND updated_at >= NOW() - INTERVAL '7 days')::int AS reports_resolved_7d
      FROM data_reports
    `,
    sql`
      SELECT COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '7 days')::int AS ai_chats_7d,
             COUNT(*) FILTER (WHERE is_error = TRUE AND created_at >= NOW() - INTERVAL '7 days')::int AS ai_errors_7d,
             COUNT(*) FILTER (WHERE feedback = 1 AND created_at >= NOW() - INTERVAL '7 days')::int AS ai_up_7d,
             COUNT(*) FILTER (WHERE feedback = -1 AND created_at >= NOW() - INTERVAL '7 days')::int AS ai_down_7d
      FROM ai_chat_logs
    `,
    sql`
      SELECT COUNT(*) FILTER (WHERE event = 'success' AND created_at >= NOW() - INTERVAL '7 days')::int AS logins_ok_7d,
             COUNT(*) FILTER (WHERE event IN ('failed', 'blocked', 'password_failed') AND created_at >= NOW() - INTERVAL '7 days')::int AS logins_bad_7d
      FROM admin_login_events
    `,
    sql`
      SELECT DISTINCT ON (api_name) api_name, ok
      FROM api_health_checks
      ORDER BY api_name, checked_at DESC
    `,
  ]);

  const data = {
    total_views: pv.total_views,
    views_7d: pv.views_7d,
    surveys_7d: sv.surveys_7d,
    survey_avg: Number(sv.survey_avg || 0),
    reports_open: rp.reports_open,
    reports_resolved_7d: rp.reports_resolved_7d,
    ai_chats_7d: ai.ai_chats_7d,
    ai_errors_7d: ai.ai_errors_7d,
    ai_up_7d: ai.ai_up_7d,
    ai_down_7d: ai.ai_down_7d,
    logins_ok_7d: lg.logins_ok_7d,
    logins_bad_7d: lg.logins_bad_7d,
    api_total: apiRows.length,
    api_ok: apiRows.filter((x) => x.ok).length,
  };

  const weekKey = forceSend
    ? `digest-manual-${Date.now()}`
    : `digest-${new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10)}`;
  const sent = await sendAlert('weekly_digest', data, weekKey);
  if (!sent.ok) {
    return { ok: false, error: 'ส่งอีเมลไม่สำเร็จ (' + (sent.why || 'unknown') + ')', data };
  }
  return { ok: true, sent: true, data };
}

module.exports = async (req, res) => {
  const { handled } = applyCors(req, res, 'POST, OPTIONS');
  if (handled) return;
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method Not Allowed' });

  try {
    const sql = getSql();
    const q = getQuery(req);

    // ตรวจสอบว่าเป็น Neon Trigger หรือ Admin กดสั่งเอง
    const trigger = await verifyTrigger(req);
    let admin = null;
    if (!trigger) {
      admin = await requireAdmin(req, res, ['admin', 'editor']);
      if (!admin) return;
    }

    let body = {};
    if (!trigger) {
      try { body = await readJson(req); } catch (_) {}
    }

    const job = cleanStr(q.job || body.job || (trigger && trigger.triggerName) || 'health', 32).toLowerCase();

    if (job.includes('digest')) {
      const result = await runWeeklyDigest(sql, !!admin);
      await logAudit(sql, admin || { id: null, username: 'neon-cron' }, {
        action: 'cron',
        resourceType: 'weekly_digest',
        resourceId: job,
        summary: result.ok ? 'ส่งอีเมลสรุปภาพรวมรายสัปดาห์สำเร็จ' : `ส่งสรุปรายสัปดาห์ไม่สำเร็จ: ${result.error || ''}`,
      });
      return sendJson(res, result.ok ? 200 : 502, result);
    }

    // Default: health check sweep
    const result = await runHealthSweep(sql, { allowAlert: true });
    await logAudit(sql, admin || { id: null, username: 'neon-cron' }, {
      action: 'cron',
      resourceType: 'api_health',
      resourceId: job,
      summary: `ตรวจสุขภาพ API ${result.checked} รายการ (ปกติ ${result.okCount}, ขัดข้อง ${result.downCount})`,
    });
    return sendJson(res, 200, { ok: true, job: 'health', ...result });
  } catch (err) {
    console.error('[api/cron] error:', err.message);
    return sendJson(res, 500, { error: 'รันงานตั้งเวลาไม่สำเร็จ: ' + cleanStr(err.message, 120) });
  }
};