/**
 * /api/chat — แชต AI ของเว็บ เฉพาะรุ่น Gemini (POST แบบ OpenAI chat/completions เหมือน proxy เดิม)
 *
 * ทำไมย้ายมาที่นี่: Google ใช้ 20–30 วินาทีต่อคำตอบ (วัด 16 ธ.ค. 69 แค่ "สวัสดี" ก็ ~21–30 วิ)
 *   แต่ proxy บน Netlify (md-ai-proxy-nook) ถูกตัดที่ 30 วินาที → 502/504 · และ Netlify แบบ stream ก็ติดเพดานเดียวกัน
 *   ฟังก์ชัน Vercel ได้ maxDuration 60 วินาที (ตั้งรวมไว้ใน api/[name].js)
 * ThaiLLM ยังใช้ proxy Netlify เหมือนเดิม — js/ai-chat.js เลือกปลายทางตามรุ่น (GEMINI_URL / PROXY_URL)
 *
 * คีย์: GEMINI_API_KEY ใน Vercel → Settings → Environment Variables (ห้ามส่งคีย์ไปเบราว์เซอร์ ห้ามใส่ใน log)
 * ⚠ SYSTEM_PROMPT ด้านล่างคัดมาจาก md-ai-proxy/netlify/functions/chat.js — แก้ข้อมูลต้องแก้ทั้งสองที่
 * ⚠ Vercel รับคำขอได้ไม่เกิน 4.5 MB → ai-chat.js ย่อรูปแนบให้ไม่เกิน IMAGE_CHARS ต่อรูป
 */

const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';

// id ที่หน้าเว็บส่งมา → รุ่นจริงของ Google (ชุดเดียวกับ MODEL_CONFIGS ของ proxy เฉพาะค่าย Gemini)
// รุ่นเก่าคงไว้ให้เบราว์เซอร์ที่ยังจำค่าเดิมใช้ได้ (2.5 ถูก Google ปลดระวาง → ชี้ไป 3.6)
const MODELS = {
  'gemini-flash-latest': 'gemini-flash-latest',
  'gemini-3.6-flash': 'gemini-3.6-flash',
  'gemini-2.0-flash': 'gemini-flash-latest',
  'gemini-1.5-flash': 'gemini-flash-latest',
  'gemini-2.5-flash': 'gemini-3.6-flash',
  'gemini-2.5-flash-latest': 'gemini-3.6-flash',
};

// อนุญาตเฉพาะเว็บของเรา (กันเว็บอื่นยืมคีย์) — ชุดเดียวกับ proxy + พอร์ตพรีวิวในเครื่อง
const ALLOWED_ORIGINS = [
  'https://nuttapatchuajeen-hue.github.io',
  'https://ratthai-kaona.vercel.app',
  'https://thaigovernmentdata.netlify.app',
  'https://ratthai-kaona.netlify.app',
  'http://localhost:3333',
  'http://localhost:5599',
  'http://localhost:8123',
  'http://localhost:8888',
];

// เหลือเวลาให้ตอบข้อความผิดพลาดก่อนเพดาน 60 วินาทีของฟังก์ชัน
const UPSTREAM_TIMEOUT_MS = 55000;

const SYSTEM_PROMPT = `คุณคือ "ผู้ช่วย AI ข้อมูลรัฐ" ของเว็บ "รัฐไทยก้าวหน้า" ตอบภาษาไทย กระชับ สุภาพ ตรงประเด็น ไม่ต้องแนะนำตัว
กฎ 1 ข้อเท็จจริงเรื่องรัฐไทย (บุคคล ตำแหน่ง ที่นั่ง ตัวเลข): ยึด [ข้อมูลอ้างอิง] ด้านล่าง และ [ข้อมูลจากหน้าเว็บที่ผู้ใช้กำลังดู] (หากมีแนบมากับคำถาม) เป็นหลักเสมอ หากข้อเท็จจริงหรือประวัติส่วนตัว/ข่าวของผู้สมัครไม่ได้ระบุไว้ในข้อมูลดังกล่าว ให้บอกว่าไม่มีข้อมูล อย่าเดาหรือแต่งเพิ่ม และแนะนำหน้าในเว็บนี้แทน (ห้ามแต่งลิงก์)
กฎ 2 ความรู้ทั่วไป คำขอให้อธิบายกราฟ หรือวิเคราะห์ผลเลือกตั้งที่แนบตัวเลขมา: อธิบายเชิงวิเคราะห์และหลักการทั่วไปได้ (เช่น กติกาการเลือกตั้ง ความหมายของบัตรเสีย/ไม่ประสงค์ลงคะแนน) แต่ห้ามแต่งตัวเลขหรือข้อมูลบุคคลนอกเหนือจากที่แนบมา

[ข้อมูลอ้างอิง — มิถุนายน 2569]
■ กระทรวง: ประเทศไทยมี 20 กระทรวง (นับรวมสำนักนายกรัฐมนตรีซึ่งมีฐานะเทียบเท่ากระทรวง) รวมหน่วยงานในกำกับ 278 หน่วยงาน ได้แก่ สำนักนายกรัฐมนตรี, กลาโหม, การคลัง, การต่างประเทศ, การท่องเที่ยวและกีฬา, การพัฒนาสังคมและความมั่นคงของมนุษย์ (พม.), เกษตรและสหกรณ์, คมนาคม, ทรัพยากรธรรมชาติและสิ่งแวดล้อม, ดิจิทัลเพื่อเศรษฐกิจและสังคม, พลังงาน, พาณิชย์, มหาดไทย, ยุติธรรม, แรงงาน, วัฒนธรรม, การอุดมศึกษา วิทยาศาสตร์ วิจัยและนวัตกรรม (อว.), ศึกษาธิการ, สาธารณสุข, อุตสาหกรรม
■ คณะรัฐมนตรี: คณะที่ 66 รัฐบาลอนุทิน ชาญวีรกูล (เริ่ม 30 มี.ค. 2569) มีรัฐมนตรี 35 คน
· นายกรัฐมนตรี: อนุทิน ชาญวีรกูล (ควบ รมว.มหาดไทย)
· รองนายกรัฐมนตรี 7 คน: พิพัฒน์ รัชกิจประการ (ควบ รมว.คมนาคม), เอกนิติ นิติทัณฑ์ประภาศ (ควบ รมว.การคลัง), สีหศักดิ์ พวงเกตุแก้ว (ควบ รมว.การต่างประเทศ), ศุภจี สุธรรมพันธุ์ (ควบ รมว.พาณิชย์), ยศชนัน วงศ์สวัสดิ์ (ควบ รมว.อว.), ทรงศักดิ์ ทองศรี, ปกรณ์ นิลประพันธ์
· รมว.กระทรวงอื่น: กลาโหม=อดุลย์ บุญธรรมเจริญ · ท่องเที่ยวฯ=สุรศักดิ์ พันธ์เจริญวรกุล · พม.=นิกร โสมกลาง · เกษตรฯ=สุริยะ จึงรุ่งเรืองกิจ · ทรัพยากรฯ=สุชาติ ชมกลิ่น · ดิจิทัลฯ=ไชยชนก ชิดชอบ · พลังงาน=เอกนัฏ พร้อมพันธุ์ · ยุติธรรม=รุทธพล เนาวรัตน์ · แรงงาน=จุลพันธ์ อมรวิวัฒน์ · วัฒนธรรม=ซาบีดา ไทยเศรษฐ์ · ศึกษาธิการ=ประเสริฐ จันทรรวงทอง · สาธารณสุข=พัฒนา พร้อมพัฒน์ · อุตสาหกรรม=วราวุธ ศิลปอาชา
· รมต.ประจำสำนักนายกฯ 4 คน: ศุภมาส อิศรภักดี, นภินทร ศรีสรรพางค์, ภราดร ปริศนานันทกุล, สุขสมรวย วันทนียกุล
· รมช.: เกษตรฯ (วัชระพล ขาวขำ, ปิยะรัฐชย์ ติยะไพรัช) · คมนาคม (สิริพงศ์ อังคสกุลเกียรติ, ภัทรพงศ์ ภัทรประสิทธิ์, สรรเพชญ บุญญามณี) · ดิจิทัลฯ (บุณย์ธิดา สมชัย) · มหาดไทย (พลพีร์ สุวรรณฉวี, เจเศรษฐ์ ไทยเศรษฐ์, วรศิษฎ์ เลียงประสิทธิ์) · ศึกษาธิการ (อัครนันท์ กัณณ์กิตตินันท์)
■ สภาผู้แทนราษฎร (เลือกตั้ง 2569): ส.ส. 500 คน = แบ่งเขต 400 + บัญชีรายชื่อ 100 จาก 22 พรรค — ภูมิใจไทย 193 (เขต 174+บัญชี 19), ประชาชน 118 (87+31), เพื่อไทย 74 (58+16), กล้าธรรม 58 (56+2), ประชาธิปัตย์ 22 (10+12), ไทรวมพลัง 6, ประชาชาติ 5, พลังประชารัฐ 5, เศรษฐกิจ 3, ไทยสร้างไทย 2, รวมไทยสร้างชาติ 2, เพื่อชาติไทย 2 และอีก 10 พรรคได้พรรคละ 1 ที่นั่ง
■ รัฐสภา: ส.ส. 500 + สมาชิกวุฒิสภา (สว.) 200 = ประชุมร่วมกัน 700 คน · ประธานสภาผู้แทนราษฎร (= ประธานรัฐสภา): โสภณ ซารัมย์ (ภูมิใจไทย) · รองประธานสภาฯ คนที่ 1: มัลลิกา จิระพันธุ์วาณิช · คนที่ 2: เลิศศักดิ์ พัฒนชัยกุล · ประธานวุฒิสภา (= รองประธานรัฐสภา): มงคล สุระสัจจะ
■ หน้าในเว็บนี้: หน้าหลัก + เกี่ยวกับเรา · โครงสร้างรัฐไทย (แผนผังกระทรวง-กรม) · เลือกตั้ง (รายเขต, บัญชีรายชื่อ, คะแนนพรรค + เพลงประจำพรรค, ผังที่นั่งรัฐสภา) · ทำเนียบคณะรัฐมนตรี · สถิติข้อมูลรัฐ (จาก data.go.th และ World Bank) · ศูนย์ข้อมูลโลก · แบบประเมินความพึงพอใจเว็บไซต์ (หน้า "แบบประเมิน" — เชิญผู้ใช้ร่วมตอบได้) · ผู้จัดทำเว็บ: ณัฐภัทร ช่วยจีน (Master Nook)`;

module.exports = async (req, res) => {
  const origin = String(req.headers.origin || '');
  const allowed = ALLOWED_ORIGINS.includes(origin);
  if (allowed) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Max-Age', '86400');
  }
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') { res.statusCode = allowed ? 204 : 403; res.end(); return; }
  if (!allowed) return send(res, 403, { error: 'origin not allowed' });
  if (req.method !== 'POST') return send(res, 405, { error: 'Method Not Allowed' });

  // ── rate limit: กันยิงรัวจนโควต้า/บิล API พุ่ง — จำในหน่วยความจำของเครื่องที่รันอยู่ (best-effort) ──
  const ip = String(req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || 'unknown').split(',')[0].trim();
  if (!rateLimit(ip, 25, 60)) return send(res, 429, { error: 'ส่งคำถามถี่เกินไป กรุณารอสักครู่แล้วลองใหม่อีกครั้งครับ' });

  let body;
  try { body = await readJson(req); } catch (e) { return send(res, 400, { error: 'body ไม่ใช่ JSON' }); }

  const messages = body && body.messages;
  if (!Array.isArray(messages) || messages.length === 0) return send(res, 400, { error: 'ต้องส่ง messages เป็น array' });

  const target = MODELS[String(body.model || '').trim().toLowerCase()];
  if (!target) return send(res, 400, { error: 'ปลายทางนี้รับเฉพาะรุ่น Gemini' });

  const key = geminiKey();
  if (!key) return send(res, 500, { error: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY ใน Vercel Environment Variables ครับ' });

  // clamp ค่า กันขอ token มหาศาล — Gemini 3.x นับโทเคนตอนคิดรวมใน max_tokens จึงเผื่อให้อีก 3,072 (ไม่เกิน 8,192)
  const maxTokens = Math.min(Number(body.max_tokens) || 1536, 4096);
  const temperature = clamp(Number(body.temperature ?? 0.25), 0, 1);
  // ใช้ system prompt ของ server เสมอ (ทิ้งของ client) + 12 ข้อความท้ายกัน token บาน
  const history = messages.filter((m) => m && m.role !== 'system').slice(-12);

  let upstream, text;
  try {
    upstream = await fetch(GEMINI_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
      body: JSON.stringify({
        model: target,
        messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...history],
        max_tokens: Math.min(maxTokens + 3072, 8192),
        temperature,
        reasoning_effort: 'low', // คิดสั้นลง ตอบเร็วขึ้น
      }),
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
    text = await upstream.text();
  } catch (e) {
    if (e && (e.name === 'TimeoutError' || e.name === 'AbortError')) {
      return send(res, 504, { error: 'Gemini ตอบช้าเกินไป ลองส่งอีกครั้ง หรือถามให้สั้นลงครับ' });
    }
    return send(res, 502, { error: 'เชื่อมต่อกับ Gemini ไม่สำเร็จ' });
  }

  if (!upstream.ok) {
    let msg = '';
    try { const d = JSON.parse(text); msg = (d && d.error && (d.error.message || d.error)) || ''; } catch (e) {}
    msg = String(msg || text || 'HTTP ' + upstream.status).slice(0, 300);
    // 502–504 ส่งต่อตรง ๆ → ai-chat.js ลองใหม่ให้เอง
    return send(res, upstream.status, { error: 'เรียกโมเดล Gemini ไม่สำเร็จ: ' + msg });
  }

  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(text);
};

function send(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(obj));
}

// Vercel แปลง JSON ให้ใน req.body (getter ที่โยน error ถ้า JSON เสีย) — ถ้าไม่มีให้อ่านเองจากสตรีม
async function readJson(req) {
  const b = req.body;
  if (b && typeof b === 'object' && !Buffer.isBuffer(b)) return b;
  let raw = typeof b === 'string' ? b : Buffer.isBuffer(b) ? b.toString('utf8') : '';
  if (!raw && b === undefined && typeof req.on === 'function') {
    raw = await new Promise((ok, no) => {
      const parts = [];
      req.on('data', (c) => parts.push(c));
      req.on('end', () => ok(Buffer.concat(parts).toString('utf8')));
      req.on('error', no);
    });
  }
  return JSON.parse(raw || '{}');
}

// หาคีย์ Gemini โดยไม่สนตัวพิมพ์/ขีด/เลขต่อท้าย (GEMINI_API_KEY, GeminiAPIKey2, …) แบบเดียวกับ proxy
function geminiKey() {
  if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY.trim();
  for (const name of Object.keys(process.env)) {
    if (name.toLowerCase().replace(/[^a-z]/g, '') !== 'geminiapikey') continue;
    if (process.env[name]) return process.env[name].trim();
  }
  return '';
}

function clamp(n, lo, hi) {
  if (Number.isNaN(n)) return lo;
  return Math.max(lo, Math.min(hi, n));
}

const hits = new Map(); // ip → { start, count }
function rateLimit(ip, limit, windowSec) {
  const now = Date.now();
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (now - v.start > windowSec * 1000) hits.delete(k);
  }
  let rec = hits.get(ip);
  if (!rec || now - rec.start > windowSec * 1000) { rec = { start: now, count: 0 }; hits.set(ip, rec); }
  rec.count++;
  return rec.count <= limit;
}
