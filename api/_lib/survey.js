'use strict';
/**
 * api/_lib/survey.js — ระบบแบบประเมินความพึงพอใจบน Neon Postgres
 *   GET    /api/survey              → สรุปผลสถิติรวม + ข้อเสนอแนะที่เผยแพร่ (Public)
 *   GET    /api/survey?mode=admin   → สรุปผล + รายการผู้ตอบรายคนครบทุกฟิลด์ (Admin)
 *   GET    /api/survey?format=csv   → ดาวน์โหลด CSV UTF-8 BOM (Admin)
 *   POST   /api/survey              → ส่งคำตอบแบบประเมินใหม่ (Public + honeypot + rate limit)
 *   PATCH  /api/survey              → ซ่อน/แสดง หรือแก้ไขข้อความข้อเสนอแนะ (Admin)
 *   DELETE /api/survey?id=123       → ลบคำตอบสแปม/ทดสอบ (Admin)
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
  logAudit,
  rateLimit,
  cleanStr,
} = require('./_db');

const DEMO_CHOICES = {
  gender: ['ชาย', 'หญิง', 'ไม่ระบุ'],
  age: ['ต่ำกว่า 18 ปี', '18 – 25 ปี', '26 – 35 ปี', '36 – 45 ปี', '46 ปีขึ้นไป'],
  status: ['นักเรียน / นักศึกษา', 'ข้าราชการ / พนักงานของรัฐ', 'พนักงานบริษัทเอกชน', 'ประกอบอาชีพอิสระ / ค้าขาย', 'อื่น ๆ'],
  freq: ['ใช้งานครั้งแรก', 'เดือนละ 1 – 2 ครั้ง', 'สัปดาห์ละ 1 – 2 ครั้ง', 'เกือบทุกวัน'],
};

function computeSummary(rows) {
  const n = rows.length;
  const items = Array.from({ length: 16 }, () => ({ counts: [0, 0, 0, 0, 0], sum: 0, sumSq: 0 }));
  const demoMap = {};
  for (const [k, choices] of Object.entries(DEMO_CHOICES)) {
    demoMap[k] = Object.fromEntries(choices.map((c) => [c, 0]));
  }
  const comments = [];

  for (const r of rows) {
    const arr = Array.isArray(r.ratings) ? r.ratings : [];
    for (let i = 0; i < 16; i++) {
      const v = Number(arr[i]);
      if (v >= 1 && v <= 5) {
        items[i].counts[v - 1]++;
        items[i].sum += v;
        items[i].sumSq += v * v;
      }
    }
    for (const k of Object.keys(DEMO_CHOICES)) {
      const val = r[k];
      if (val && Object.prototype.hasOwnProperty.call(demoMap[k], val)) {
        demoMap[k][val]++;
      }
    }
    const rawComment = (r.comment || '').trim();
    const displayComment = ((r.edited_comment != null && r.edited_comment.trim() !== '') ? r.edited_comment : rawComment).trim();
    if (displayComment && !r.is_hidden) {
      comments.push({
        id: r.id,
        ts: r.created_at,
        text: displayComment,
      });
    }
  }

  const outItems = items.map((it) => {
    const mean = n ? it.sum / n : 0;
    const sd = n > 1 ? Math.sqrt(Math.max(0, (it.sumSq - (it.sum * it.sum) / n) / (n - 1))) : 0;
    return {
      counts: it.counts,
      mean: Number(mean.toFixed(4)),
      sd: Number(sd.toFixed(4)),
    };
  });

  const demographics = {};
  for (const [k, choices] of Object.entries(DEMO_CHOICES)) {
    demographics[k] = choices.map((label) => ({
      label,
      count: demoMap[k][label] || 0,
      percent: n ? Number((((demoMap[k][label] || 0) / n) * 100).toFixed(2)) : 0,
    }));
  }

  return { n, items: outItems, demographics, comments };
}

function csvCell(v) {
  const s = String(v == null ? '' : v);
  if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

module.exports = async (req, res) => {
  const { handled } = applyCors(req, res, 'GET, POST, PATCH, DELETE, OPTIONS');
  if (handled) return;

  try {
    const sql = getSql();
    const q = getQuery(req);

    // ── GET ──
    if (req.method === 'GET') {
      const format = cleanStr(q.format, 16).toLowerCase();
      const mode = cleanStr(q.mode, 16).toLowerCase();

      if (format === 'csv' || mode === 'admin') {
        const admin = await requireAdmin(req, res);
        if (!admin) return;

        const rows = await sql`
          SELECT id, gender, age, status, freq, ratings, avg_score, comment, edited_comment, is_hidden, created_at
          FROM survey_responses
          ORDER BY created_at DESC, id DESC
          LIMIT 2000
        `;

        if (format === 'csv') {
          const header = [
            'timestamp', 'gender', 'age', 'status', 'freq',
            ...Array.from({ length: 16 }, (_, i) => `q${i + 1}`),
            'comment', 'edited_comment', 'is_hidden',
          ];
          // เรียงเก่า -> ใหม่ใน CSV ให้ตรงรูปแบบเดิม
          const ordered = [...rows].reverse();
          const lines = [header.join(',')];
          for (const r of ordered) {
            const arr = Array.isArray(r.ratings) ? r.ratings : [];
            const cols = [
              new Date(r.created_at).toISOString(),
              r.gender, r.age, r.status, r.freq,
              ...Array.from({ length: 16 }, (_, i) => arr[i] ?? ''),
              r.comment || '',
              r.edited_comment || '',
              r.is_hidden ? 'true' : 'false',
            ];
            lines.push(cols.map(csvCell).join(','));
          }
          res.statusCode = 200;
          res.setHeader('Content-Type', 'text/csv; charset=utf-8');
          res.setHeader('Content-Disposition', 'attachment; filename="ratthai-survey-responses.csv"');
          res.setHeader('Cache-Control', 'no-store');
          res.end('\uFEFF' + lines.join('\r\n'));
          return;
        }

        const summary = computeSummary(rows);
        return sendJson(res, 200, {
          ...summary,
          responses: rows.map((r) => ({
            id: r.id,
            ts: r.created_at,
            gender: r.gender,
            age: r.age,
            status: r.status,
            freq: r.freq,
            ratings: Array.isArray(r.ratings) ? r.ratings : [],
            avg_score: Number(r.avg_score),
            comment: r.comment || '',
            edited_comment: r.edited_comment || '',
            is_hidden: !!r.is_hidden,
          })),
        });
      }

      // Public GET: เฉพาะผลสรุปและคอมเมนต์ที่ไม่ถูกซ่อน
      const rows = await sql`
        SELECT id, gender, age, status, freq, ratings, comment, edited_comment, is_hidden, created_at
        FROM survey_responses
        ORDER BY created_at DESC, id DESC
        LIMIT 2000
      `;
      const summary = computeSummary(rows);
      return sendJson(res, 200, summary, 'public, s-maxage=15, stale-while-revalidate=60');
    }

    // ── POST: ส่งแบบประเมินใหม่ (Public) ──
    if (req.method === 'POST') {
      const ip = getClientIp(req);
      if (!rateLimit('survey-post', ip, 12, 3600)) {
        return sendJson(res, 429, { error: 'ส่งแบบประเมินถี่เกินไป กรุณาลองใหม่ภายหลังครับ' });
      }

      let body;
      try { body = await readJson(req); } catch (_) { return sendJson(res, 400, { error: 'รูปแบบ JSON ไม่ถูกต้อง' }); }

      // Honeypot กันบอต
      if (body.website && String(body.website).trim() !== '') {
        return sendJson(res, 200, { ok: true, id: 0 });
      }

      const gender = cleanStr(body.gender, 40);
      const age = cleanStr(body.age, 40);
      const status = cleanStr(body.status, 80);
      const freq = cleanStr(body.freq, 60);

      if (!DEMO_CHOICES.gender.includes(gender) ||
          !DEMO_CHOICES.age.includes(age) ||
          !DEMO_CHOICES.status.includes(status) ||
          !DEMO_CHOICES.freq.includes(freq)) {
        return sendJson(res, 400, { error: 'ข้อมูลทั่วไปตอนที่ 1 ไม่ครบหรือไม่ถูกต้อง' });
      }

      const rawRatings = body.ratings;
      if (!Array.isArray(rawRatings) || rawRatings.length !== 16) {
        return sendJson(res, 400, { error: 'ต้องส่งคะแนนความพึงพอใจครบทั้ง 16 ข้อ' });
      }
      const ratings = rawRatings.map((x) => Number(x));
      if (ratings.some((v) => !Number.isInteger(v) || v < 1 || v > 5)) {
        return sendJson(res, 400, { error: 'คะแนนแต่ละข้อต้องเป็นจำนวนเต็ม 1 ถึง 5' });
      }

      const avg = Number((ratings.reduce((a, b) => a + b, 0) / 16).toFixed(2));
      const comment = cleanStr(body.comment || '', 1500);
      const ipHash = hashIpDaily(req);

      const inserted = await sql`
        INSERT INTO survey_responses (gender, age, status, freq, ratings, avg_score, comment, ip_hash)
        VALUES (${gender}, ${age}, ${status}, ${freq}, ${JSON.stringify(ratings)}::jsonb, ${avg}, ${comment}, ${ipHash})
        RETURNING id, avg_score, created_at
      `;

      return sendJson(res, 201, {
        ok: true,
        id: inserted[0].id,
        avg_score: Number(inserted[0].avg_score),
        created_at: inserted[0].created_at,
      });
    }

    // ── PATCH: ซ่อน/แสดง หรือแก้ไขข้อความคอมเมนต์ (Admin) ──
    if (req.method === 'PATCH') {
      const admin = await requireAdmin(req, res, ['admin', 'editor', 'moderator']);
      if (!admin) return;

      let body;
      try { body = await readJson(req); } catch (_) { return sendJson(res, 400, { error: 'รูปแบบ JSON ไม่ถูกต้อง' }); }

      const id = Number(body.id || q.id);
      if (!Number.isInteger(id) || id <= 0) {
        return sendJson(res, 400, { error: 'ระบุ id ไม่ถูกต้อง' });
      }

      const existing = await sql`SELECT id, is_hidden, edited_comment FROM survey_responses WHERE id = ${id} LIMIT 1`;
      if (!existing[0]) return sendJson(res, 404, { error: 'ไม่พบคำตอบรายการนี้' });

      const nextHidden = typeof body.is_hidden === 'boolean' ? body.is_hidden : existing[0].is_hidden;
      const nextEdited = body.edited_comment !== undefined
        ? (cleanStr(body.edited_comment, 1500) || null)
        : existing[0].edited_comment;

      const updated = await sql`
        UPDATE survey_responses
        SET is_hidden = ${nextHidden},
            edited_comment = ${nextEdited},
            updated_at = NOW()
        WHERE id = ${id}
        RETURNING id, is_hidden, edited_comment, updated_at
      `;

      await logAudit(sql, admin, {
        action: 'update', resourceType: 'survey_response', resourceId: id,
        summary: `อัปเดตคำตอบแบบประเมิน #${id} (${nextHidden ? 'ซ่อน' : 'แสดง'})`,
        beforeData: existing[0], afterData: updated[0],
      });
      return sendJson(res, 200, { ok: true, item: updated[0] });
    }

    // ── DELETE: ลบคำตอบ (Admin) ──
    if (req.method === 'DELETE') {
      const admin = await requireAdmin(req, res, ['admin', 'editor', 'moderator']);
      if (!admin) return;

      const id = Number(q.id);
      if (!Number.isInteger(id) || id <= 0) {
        return sendJson(res, 400, { error: 'ระบุ id ไม่ถูกต้อง' });
      }
      const deleted = await sql`DELETE FROM survey_responses WHERE id = ${id} RETURNING id`;
      if (!deleted[0]) return sendJson(res, 404, { error: 'ไม่พบคำตอบรายการนี้' });

      await logAudit(sql, admin, {
        action: 'delete', resourceType: 'survey_response', resourceId: id,
        summary: `ลบคำตอบแบบประเมิน #${id}`,
      });
      return sendJson(res, 200, { ok: true, id: deleted[0].id });
    }

    return sendJson(res, 405, { error: 'Method Not Allowed' });
  } catch (err) {
    console.error('[api/survey] error:', err.message);
    return sendJson(res, 500, { error: 'เกิดข้อผิดพลาดในการเชื่อมต่อฐานข้อมูล' });
  }
};
