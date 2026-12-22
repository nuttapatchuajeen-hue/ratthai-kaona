'use strict';
/**
 * api/_lib/ai-knowledge.js — จัดการคลังข้อมูลอ้างอิงกลางของ ผู้ช่วย AI + ตัวสร้าง SYSTEM_PROMPT แบบไดนามิก
 *   - สร้างส่วนรายชื่อ ครม. อัตโนมัติจากตาราง cabinet_ministers + cabinet_ministries
 *   - รวมกับหัวข้ออื่นในตาราง ai_knowledge
 *   - แคชในหน่วยความจำ 5 นาที และล้างแคชทันทีเมื่อ Admin แก้ไข ครม. หรือคลัง AI
 *
 *   GET    /api/ai-knowledge        → รายการทั้งหมด + preview prompt จริง (Admin)
 *   POST   /api/ai-knowledge        → เพิ่มหัวข้อความรู้ใหม่ (Admin)
 *   PATCH  /api/ai-knowledge        → แก้ไขหัวข้อ / เปิด-ปิดใช้งาน (Admin)
 *   DELETE /api/ai-knowledge?id=123 → ลบหัวข้อ (Admin)
 */
const {
  getSql,
  applyCors,
  sendJson,
  getQuery,
  readJson,
  requireAdmin,
  cleanStr,
} = require('./_db');

const PROMPT_CACHE_TTL_MS = 5 * 60 * 1000;
let promptCache = null;

function invalidatePromptCache() {
  promptCache = null;
}

const PROMPT_HEADER =
  'คุณคือ "ผู้ช่วย AI ข้อมูลรัฐ" ของเว็บ "รัฐไทยก้าวหน้า" ตอบภาษาไทย กระชับ สุภาพ ตรงประเด็น ไม่ต้องแนะนำตัว\n' +
  'กฎ 1 ข้อเท็จจริงเรื่องรัฐไทย (บุคคล ตำแหน่ง ที่นั่ง ตัวเลข): ยึด [ข้อมูลอ้างอิง] ด้านล่างเสมอ (ใหม่กว่าความรู้เดิมของคุณ) ถ้าไม่มีในนั้นให้บอกว่าไม่มีข้อมูล อย่าเดา และแนะนำหน้าในเว็บนี้แทน (ห้ามแต่งลิงก์)\n' +
  'กฎ 2 ความรู้ทั่วไปและคำขอให้อธิบายกราฟในเว็บ (วิทยาศาสตร์ เศรษฐกิจ AI ฯลฯ): อธิบายจากความรู้ทั่วไปได้ แต่คุณไม่เห็นตัวเลขบนกราฟ ห้ามแต่งตัวเลขเอง';

function formatCabinetBlock(ministries, ministers, headerText) {
  const mMap = Object.fromEntries(ministries.map((m) => [m.id, m]));
  const pm = ministers.find((r) => r.role_code === 'pm');
  const dpms = ministers.filter((r) => r.role_code === 'dpm' || r.is_deputy_pm);
  const pmos = ministers.filter((r) => r.role_code === 'pmo');
  const leadMinisters = ministers.filter((r) => r.role_code === 'minister' && !r.is_deputy_pm);
  const deputiesByMin = new Map();
  for (const r of ministers) {
    if (r.role_code === 'deputy') {
      const mShort = (mMap[r.ministry_id] && mMap[r.ministry_id].short_name) || r.ministry_id;
      if (!deputiesByMin.has(mShort)) deputiesByMin.set(mShort, []);
      deputiesByMin.get(mShort).push(r.full_name);
    }
  }

  const lines = [];
  lines.push(`■ คณะรัฐมนตรี (${ministers.length} คน): ${headerText || 'คณะรัฐมนตรีชุดปัจจุบัน'}`);
  if (pm) {
    lines.push(`· นายกรัฐมนตรี: ${pm.full_name}${pm.extra_title ? ` (ควบ ${pm.extra_title})` : ''}`);
  }
  if (dpms.length) {
    const dpmList = dpms.map((d) => {
      if (d.role_code === 'minister') {
        const mShort = (mMap[d.ministry_id] && mMap[d.ministry_id].short_name) || '';
        return `${d.full_name} (ควบ รมว.${mShort})`;
      }
      return d.full_name;
    });
    lines.push(`· รองนายกรัฐมนตรี ${dpms.length} คน: ${dpmList.join(', ')}`);
  }
  if (leadMinisters.length) {
    const mList = leadMinisters.map((r) => {
      const mShort = (mMap[r.ministry_id] && mMap[r.ministry_id].short_name) || r.ministry_id;
      return `${mShort}=${r.full_name}`;
    });
    lines.push(`· รมว.กระทรวงอื่น: ${mList.join(' · ')}`);
  }
  if (pmos.length) {
    lines.push(`· รมต.ประจำสำนักนายกฯ ${pmos.length} คน: ${pmos.map((r) => r.full_name).join(', ')}`);
  }
  if (deputiesByMin.size) {
    const depList = Array.from(deputiesByMin.entries()).map(([ms, names]) => `${ms} (${names.join(', ')})`);
    lines.push(`· รมช.: ${depList.join(' · ')}`);
  }
  return lines.join('\n');
}

async function buildDynamicSystemPrompt(bypassCache) {
  if (!bypassCache && promptCache && Date.now() - promptCache.at < PROMPT_CACHE_TTL_MS) {
    return promptCache.text;
  }

  const sql = getSql();
  const [knowledge, ministries, ministers] = await Promise.all([
    sql`
      SELECT topic_key, title, content, sort_order
      FROM ai_knowledge
      WHERE is_active = TRUE
      ORDER BY sort_order ASC, id ASC
    `,
    sql`
      SELECT id, name, short_name
      FROM cabinet_ministries
      ORDER BY sort_order ASC, id ASC
    `,
    sql`
      SELECT ministry_id, full_name, role_code, is_deputy_pm, extra_title
      FROM cabinet_ministers
      WHERE is_active = TRUE
      ORDER BY ministry_id ASC, sort_order ASC, id ASC
    `,
  ]);

  const sections = [];
  let cabinetInserted = false;
  for (const item of knowledge) {
    if (item.topic_key === 'cabinet_header') {
      sections.push(formatCabinetBlock(ministries, ministers, item.content));
      cabinetInserted = true;
    } else {
      sections.push(`■ ${item.title}: ${item.content}`);
    }
  }
  if (!cabinetInserted && ministers.length) {
    sections.push(formatCabinetBlock(ministries, ministers, ''));
  }

  const prompt = `${PROMPT_HEADER}\n\n[ข้อมูลอ้างอิงจากฐานข้อมูลกลาง]\n${sections.join('\n')}`;
  promptCache = { at: Date.now(), text: prompt };
  return prompt;
}

async function handler(req, res) {
  const { handled } = applyCors(req, res, 'GET, POST, PATCH, DELETE, OPTIONS');
  if (handled) return;

  const q = getQuery(req);

  // Public read-only prompt (เฉพาะข้อเท็จจริงสาธารณะของเว็บ เช่น รายชื่อ ครม. / กระทรวง / ส.ส. สำหรับให้ /api/chat ดึงไปใช้เมื่ออยู่คนละโฮสต์)
  if (req.method === 'GET' && String(q.public || '') === '1') {
    try {
      const prompt = await buildDynamicSystemPrompt(false);
      return sendJson(res, 200, { prompt }, 'public, s-maxage=120, stale-while-revalidate=300');
    } catch (err) {
      console.error('[api/ai-knowledge] public prompt error:', err.message);
      return sendJson(res, 500, { error: 'สร้างข้อมูลอ้างอิงไม่สำเร็จ' });
    }
  }

  const admin = await requireAdmin(req, res);
  if (!admin) return;

  try {
    const sql = getSql();

    // ── GET ──
    if (req.method === 'GET') {
      const items = await sql`
        SELECT id, topic_key, title, content, sort_order, is_active, updated_at
        FROM ai_knowledge
        ORDER BY sort_order ASC, id ASC
      `;
      const previewPrompt = await buildDynamicSystemPrompt(true);
      return sendJson(res, 200, { items, previewPrompt });
    }

    // ── POST ──
    if (req.method === 'POST') {
      let body;
      try { body = await readJson(req); } catch (_) { return sendJson(res, 400, { error: 'รูปแบบ JSON ไม่ถูกต้อง' }); }

      const title = cleanStr(body.title, 200);
      const content = cleanStr(body.content, 4000);
      if (!title || !content) {
        return sendJson(res, 400, { error: 'กรุณากรอกชื่อหัวข้อและเนื้อหาอ้างอิง' });
      }
      const topicKey = cleanStr(body.topic_key, 64)
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '_') || `topic_${Date.now()}`;
      const sortOrder = Number.isFinite(Number(body.sort_order)) ? Math.round(Number(body.sort_order)) : 60;
      const isActive = body.is_active === undefined ? true : !!body.is_active;

      const inserted = await sql`
        INSERT INTO ai_knowledge (topic_key, title, content, sort_order, is_active, updated_by)
        VALUES (${topicKey}, ${title}, ${content}, ${sortOrder}, ${isActive}, ${admin.id})
        RETURNING id, topic_key, title, content, sort_order, is_active, updated_at
      `;
      invalidatePromptCache();
      return sendJson(res, 201, { ok: true, item: inserted[0] });
    }

    // ── PATCH ──
    if (req.method === 'PATCH') {
      let body;
      try { body = await readJson(req); } catch (_) { return sendJson(res, 400, { error: 'รูปแบบ JSON ไม่ถูกต้อง' }); }

      const id = Number(body.id || q.id);
      if (!Number.isInteger(id) || id <= 0) {
        return sendJson(res, 400, { error: 'ระบุ id ไม่ถูกต้อง' });
      }
      const curRows = await sql`SELECT * FROM ai_knowledge WHERE id = ${id} LIMIT 1`;
      if (!curRows[0]) return sendJson(res, 404, { error: 'ไม่พบหัวข้อนี้' });
      const c = curRows[0];

      const updated = await sql`
        UPDATE ai_knowledge
        SET title = ${body.title !== undefined ? cleanStr(body.title, 200) : c.title},
            content = ${body.content !== undefined ? cleanStr(body.content, 4000) : c.content},
            sort_order = ${body.sort_order !== undefined && Number.isFinite(Number(body.sort_order)) ? Math.round(Number(body.sort_order)) : c.sort_order},
            is_active = ${typeof body.is_active === 'boolean' ? body.is_active : c.is_active},
            updated_by = ${admin.id},
            updated_at = NOW()
        WHERE id = ${id}
        RETURNING id, topic_key, title, content, sort_order, is_active, updated_at
      `;
      invalidatePromptCache();
      return sendJson(res, 200, { ok: true, item: updated[0] });
    }

    // ── DELETE ──
    if (req.method === 'DELETE') {
      const id = Number(q.id);
      if (!Number.isInteger(id) || id <= 0) {
        return sendJson(res, 400, { error: 'ระบุ id ไม่ถูกต้อง' });
      }
      const deleted = await sql`DELETE FROM ai_knowledge WHERE id = ${id} RETURNING id`;
      if (!deleted[0]) return sendJson(res, 404, { error: 'ไม่พบหัวข้อนี้' });

      invalidatePromptCache();
      return sendJson(res, 200, { ok: true, id: deleted[0].id });
    }

    return sendJson(res, 405, { error: 'Method Not Allowed' });
  } catch (err) {
    console.error('[api/ai-knowledge] error:', err.message);
    if (err.code === '23505') {
      return sendJson(res, 409, { error: 'รหัสหัวข้อ (topic_key) ซ้ำกับที่มีอยู่แล้ว' });
    }
    return sendJson(res, 500, { error: 'เกิดข้อผิดพลาดในการจัดการคลังข้อมูล AI' });
  }
}

handler.buildDynamicSystemPrompt = buildDynamicSystemPrompt;
handler.invalidatePromptCache = invalidatePromptCache;
module.exports = handler;
