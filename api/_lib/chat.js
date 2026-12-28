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

let getSql = null;
let cleanStr = (v, n) => String(v == null ? '' : v).trim().slice(0, n || 200);
let buildDynamicSystemPrompt = null;
try {
  ({ getSql, cleanStr } = require('./_db'));
  ({ buildDynamicSystemPrompt } = require('./ai-knowledge'));
} catch (e) {
  // โมดูลฐานข้อมูล Neon เป็นทางเลือก — ถ้ายังไม่ได้ deploy ให้ใช้ SYSTEM_PROMPT เดิมได้โดยไม่แครช
}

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
  'https://benevolent-meringue-dadd46.netlify.app',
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

const NEON_API_BASE = (process.env.NEON_API_BASE || 'https://br-proud-bird-bir1mvcs-ratthaiapi.compute.c-5.ap-southeast-1.aws.neon.tech').replace(/\/+$/, '');
let remotePromptCache = null;
let dailyCount = { day: '', count: 0 };

function detectNoAnswer(reply) {
  const s = String(reply || '').slice(0, 260);
  return /ไม่มีข้อมูล|ไม่พบข้อมูล|ไม่ทราบข้อมูล|ไม่มีรายชื่อ|ไม่ปรากฏข้อมูล|ไม่ได้ระบุไว้ในข้อมูล/.test(s);
}

// ดึง SYSTEM_PROMPT + ชิ้นส่วนเอกสาร RAG + ai_config สดจาก Neon
async function getPromptAndConfig(question) {
  const defaultCfg = { primary_model: 'gemini-3.6-flash', fallback_model: 'gemini-flash-latest', daily_limit: 400, rag_enabled: true, maintenance_ai: false };
  if (process.env.DATABASE_URL && buildDynamicSystemPrompt) {
    try {
      const { getSiteSetting } = require('./_db');
      const sql = getSql();
      const [dyn, rawCfg] = await Promise.race([
        Promise.all([
          buildDynamicSystemPrompt(false, question),
          getSiteSetting(sql, 'ai_config', defaultCfg),
        ]),
        new Promise((_, reject) => setTimeout(() => reject(new Error('prompt timeout')), 2800)),
      ]);
      if (dyn) return { prompt: dyn, aiConfig: Object.assign({}, defaultCfg, rawCfg) };
    } catch (e) {
      console.warn('[api/chat] dynamic prompt fallback:', e.message);
    }
  }
  const hasQ = !!(question && String(question).trim());
  if (!hasQ && remotePromptCache && Date.now() - remotePromptCache.at < 5 * 60 * 1000) {
    return remotePromptCache.data;
  }
  try {
    const qs = hasQ ? '&q=' + encodeURIComponent(String(question).trim().slice(0, 260)) : '';
    const r = await fetch(NEON_API_BASE + '/api/ai-knowledge?public=1' + qs, {
      signal: AbortSignal.timeout(2800),
    });
    if (r.ok) {
      const d = await r.json();
      if (d && d.prompt) {
        const resObj = { prompt: d.prompt, aiConfig: Object.assign({}, defaultCfg, d.ai_config || {}) };
        if (!hasQ) remotePromptCache = { at: Date.now(), data: resObj };
        return resObj;
      }
    }
  } catch (e) {
    console.warn('[api/chat] remote prompt fallback:', e.message);
  }
  return { prompt: SYSTEM_PROMPT, aiConfig: defaultCfg };
}

// บันทึกสถิติคำถาม AI พร้อมคืน log id เพื่อผูกปุ่ม 👍/👎
async function logAiChat(entry) {
  const isNoAns = !entry.isError && detectNoAnswer(entry.replyPreview);
  if (process.env.DATABASE_URL && getSql) {
    try {
      const sql = getSql();
      const rows = await Promise.race([
        sql`
          INSERT INTO ai_chat_logs (model, question_preview, reply_preview, page_path, response_ms, status_code, is_error, is_no_answer)
          VALUES (
            ${cleanStr(entry.model, 80)},
            ${cleanStr(entry.question, 220)},
            ${cleanStr(entry.replyPreview || '', 300)},
            ${cleanStr(entry.pagePath, 200)},
            ${Math.max(0, Math.round(entry.responseMs || 0))},
            ${Number(entry.statusCode) || 200},
            ${!!entry.isError},
            ${!!isNoAns}
          )
          RETURNING id
        `,
        new Promise((resolve) => setTimeout(() => resolve([]), 1200)),
      ]);
      return rows && rows[0] ? rows[0].id : null;
    } catch (e) {
      console.warn('[api/chat] logAiChat db skipped:', e.message);
    }
  }
  try {
    const r = await fetch(NEON_API_BASE + '/api/analytics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'ai',
        model: cleanStr(entry.model, 80),
        question: cleanStr(entry.question, 220),
        reply_preview: cleanStr(entry.replyPreview || '', 300),
        page_path: cleanStr(entry.pagePath, 200),
        response_ms: Math.max(0, Math.round(entry.responseMs || 0)),
        status_code: Number(entry.statusCode) || 200,
        is_error: !!entry.isError,
        is_no_answer: !!isNoAns,
      }),
      signal: AbortSignal.timeout(1500),
    });
    if (r.ok) {
      const d = await r.json().catch(() => ({}));
      return d.id || null;
    }
  } catch (e) {
    console.warn('[api/chat] logAiChat remote skipped:', e.message);
  }
  return null;
}

async function callGeminiOnce(key, modelName, systemPrompt, history, maxTokens, temperature, timeoutMs) {
  const r = await fetch(GEMINI_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
    body: JSON.stringify({
      model: modelName,
      messages: [{ role: 'system', content: systemPrompt }, ...history],
      max_tokens: Math.min(maxTokens + 3072, 8192),
      temperature,
      reasoning_effort: 'low',
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const text = await r.text();
  return { upstream: r, text };
}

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

  const ip = String(req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || 'unknown').split(',')[0].trim();
  if (!rateLimit(ip, 25, 60)) return send(res, 429, { error: 'ส่งคำถามถี่เกินไป กรุณารอสักครู่แล้วลองใหม่อีกครั้งครับ' });

  let body;
  try { body = await readJson(req); } catch (e) { return send(res, 400, { error: 'body ไม่ใช่ JSON' }); }

  const messages = body && body.messages;
  if (!Array.isArray(messages) || messages.length === 0) return send(res, 400, { error: 'ต้องส่ง messages เป็น array' });

  let target = MODELS[String(body.model || '').trim().toLowerCase()];
  if (!target) return send(res, 400, { error: 'ปลายทางนี้รับเฉพาะรุ่น Gemini' });

  const key = geminiKey();
  if (!key) return send(res, 500, { error: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY ใน Vercel Environment Variables ครับ' });

  const maxTokens = Math.min(Number(body.max_tokens) || 1536, 4096);
  const temperature = clamp(Number(body.temperature ?? 0.25), 0, 1);
  const history = messages.filter((m) => m && m.role !== 'system').slice(-12);

  const base = siteBase(origin);
  const lastUserAt = history.map((m) => m.role).lastIndexOf('user');
  const civil = lastUserAt >= 0 ? civilRoleQuestion(textOf(history[lastUserAt].content)) : null;
  if (civil) history[lastUserAt] = withHint(history[lastUserAt], OFFICIAL_HINT);

  const t0 = Date.now();
  const rawQuestion = lastUserAt >= 0 ? textOf(history[lastUserAt].content) : '';
  const pagePath = cleanStr(body.page_path || '', 200);
  const { prompt: activeSystemPrompt, aiConfig } = await getPromptAndConfig(rawQuestion);

  if (aiConfig && aiConfig.maintenance_ai) {
    return send(res, 503, { error: 'ผู้ช่วย AI กำลังปิดปรับปรุงชั่วคราว กรุณาลองใหม่ภายหลังครับ' });
  }

  // ตรวจเพดานรายวันตามตั้งค่าในหลังบ้าน
  const today = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
  if (dailyCount.day !== today) dailyCount = { day: today, count: 0 };
  const dailyLimit = Math.max(50, Number(aiConfig && aiConfig.daily_limit) || 400);
  if (dailyCount.count >= dailyLimit) {
    return send(res, 429, { error: 'โควตาผู้ช่วย AI ประจำวันนี้เต็มแล้ว กรุณาลองใหม่วันพรุ่งนี้ครับ' });
  }
  dailyCount.count++;

  let usedModel = target;
  let upstream, text;
  try {
    ({ upstream, text } = await callGeminiOnce(key, usedModel, activeSystemPrompt, history, maxTokens, temperature, UPSTREAM_TIMEOUT_MS));
    // ถ้า model หลักล่มหรือ 429 และมี fallback_model คนละตัว → สลับลองอัตโนมัติ
    const fb = MODELS[String((aiConfig && aiConfig.fallback_model) || '').trim().toLowerCase()];
    if (!upstream.ok && (upstream.status === 429 || upstream.status >= 500) && fb && fb !== usedModel && Date.now() - t0 < 30000) {
      usedModel = fb;
      ({ upstream, text } = await callGeminiOnce(key, usedModel, activeSystemPrompt, history, maxTokens, temperature, Math.max(15000, UPSTREAM_TIMEOUT_MS - (Date.now() - t0))));
    }
  } catch (e) {
    const isTimeout = e && (e.name === 'TimeoutError' || e.name === 'AbortError');
    await logAiChat({ model: usedModel, question: rawQuestion, pagePath, responseMs: Date.now() - t0, statusCode: isTimeout ? 504 : 502, isError: true });
    if (isTimeout) return send(res, 504, { error: 'Gemini ตอบช้าเกินไป ลองส่งอีกครั้ง หรือถามให้สั้นลงครับ' });
    return send(res, 502, { error: 'เชื่อมต่อกับ Gemini ไม่สำเร็จ' });
  }

  if (!upstream.ok) {
    let msg = '';
    try { const d = JSON.parse(text); msg = (d && d.error && (d.error.message || d.error)) || ''; } catch (e) {}
    msg = String(msg || text || 'HTTP ' + upstream.status).slice(0, 300);
    await logAiChat({ model: usedModel, question: rawQuestion, pagePath, responseMs: Date.now() - t0, statusCode: upstream.status, isError: true });
    return send(res, upstream.status, { error: 'เรียกโมเดล Gemini ไม่สำเร็จ: ' + msg });
  }

  let data = null;
  try { data = JSON.parse(text); } catch (e) {}
  const msg = data && data.choices && data.choices[0] && data.choices[0].message;
  if (msg) {
    msg.content = cleanReply(msg.content, civil, base);
    if (typeof msg.reasoning_content === 'string') msg.reasoning_content = fixLinks(msg.reasoning_content, base);
  }

  const replyText = msg ? stripThink(msg.content) : '';
  const logId = await logAiChat({
    model: usedModel,
    question: rawQuestion,
    replyPreview: replyText,
    pagePath,
    responseMs: Date.now() - t0,
    statusCode: 200,
    isError: false,
  });
  if (data && logId) data._ratthai_log_id = logId;

  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(data ? JSON.stringify(data) : text);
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

// ════ ชุดตัวกรองด้านล่างคัดมาทั้งก้อนจาก md-ai-proxy/netlify/functions/chat.js (commit e188d94) ════
// ห้ามแก้ที่นี่ที่เดียว — แก้ทั้งสองไฟล์ให้ตรงกันทุกตัวอักษร (ตั้งแต่หัวข้อถัดไปจนจบ cleanReply())

// ── กันโมเดลแต่งลิงก์และแต่งชื่อข้าราชการ (16 ธ.ค. 69) ──
// วัดจริง ThaiLLM 8B: แต่งลิงก์ปลอม 11/15 คำตอบ (ชี้หน้า "โครงสร้างรัฐไทย" ไป ratchakitcha.soc.go.th ฯลฯ)
// และตอบชื่อรัฐมนตรีเป็นปลัด/อธิบดี/ผู้ว่าการ ธปท. 12/20 คำตอบ ทั้งที่คำสั่งระบบห้ามไว้แล้ว
// → ตรวจคำตอบที่นี่แทนการเพิ่มคำสั่งระบบ (ThaiLLM เหลือที่ให้คำสั่งระบบแค่ ~2,000 โทเคน)

const SITE_BASE_GH = "https://nuttapatchuajeen-hue.github.io/ratthai-kaona/";
const SITE_BASE_VERCEL = "https://ratthai-kaona.vercel.app/";
const SITE_HOSTS = ALLOWED_ORIGINS.map((o) => new URL(o).host);

// ลิงก์ไปหน้าในเว็บที่ตรงกับโดเมนที่ผู้ใช้เปิดอยู่ (github.io มีโฟลเดอร์ /ratthai-kaona/ นำหน้า)
function siteBase(origin) {
  return origin === "https://nuttapatchuajeen-hue.github.io" ? SITE_BASE_GH : SITE_BASE_VERCEL;
}

// ชื่อหน้าที่โมเดลพูดถึง (ตามรายการ "หน้าในเว็บนี้" ใน SYSTEM_PROMPT) → path จริง · ตัวแรกที่ตรงชนะ
const SITE_PAGES = [
  [/human\s*atlas|กายวิภาค|สรีรวิทยา|ร่างกายมนุษย์/i, "stats/human-atlas.html", "แผนที่ร่างกายมนุษย์ 3 มิติ (Human Atlas)"],
  [/ทางด่วน|ป้ายทางแยก|มอเตอร์เวย์|โทลล์เวย์|tollway/i, "stats/bkk-city.html#toll", "แผนที่ทางด่วนและป้ายทางแยก"],
  [/ศูนย์ข้อมูลโลก|explore/i, "stats/explore.html", "ศูนย์ข้อมูลโลก"],
  [/สถิติ|\bstats\b/i, "stats/", "สถิติข้อมูลรัฐ"],
  [/ทำเนียบ|คณะรัฐมนตรี|ครม\.|cabinet/i, "cabinet/", "ทำเนียบคณะรัฐมนตรี"],
  [/ผังที่นั่ง|รัฐสภา|parliament/i, "election/parliament.html", "ผังที่นั่งรัฐสภา"],
  [/บัญชีรายชื่อ|partylist/i, "election/partylist.html", "บัญชีรายชื่อ"],
  [/คะแนนพรรค|standings/i, "election/standings.html", "คะแนนพรรค"],
  [/เลือกตั้ง|รายเขต|election/i, "election/", "เลือกตั้ง"],
  [/โครงสร้าง|แผนผังกระทรวง|structure/i, "structure.html", "โครงสร้างรัฐไทย"],
  [/แบบประเมิน|survey/i, "hub/survey.html", "แบบประเมิน"],
  [/เกี่ยวกับเรา|ผู้จัดทำ|about/i, "hub/about.html", "เกี่ยวกับเรา"],
  [/หน้าหลัก|หน้าแรก/i, "", "หน้าหลัก"],
];

// หน้าที่มีจริงบนเว็บ (ตัด .html / index.html / / ท้ายออกแล้ว) — ลิงก์โดเมนเราที่ path ไม่อยู่ในนี้ = แต่งขึ้น
const SITE_PATHS = new Set([
  "", "hub", "hub/about", "hub/survey", "hub/video", "structure", "cabinet",
  "election", "election/parliament", "election/partylist", "election/standings",
  "election/bangkok", "election/timeline", "election/referendum", "election/committees",
  "election/sso", "election/credits", "stats", "stats/explore", "stats/bkk-city", "stats/bkk-tollway",
  "stats/tax-simulator", "stats/tactical-explorer", "stats/ai-future-explorer",
  "stats/design-building", "stats/design-house", "stats/eng-bim-mep", "stats/human-atlas", "solar-atlas",
]);

// แหล่งข้อมูลที่เว็บอ้างอยู่แล้ว (ผู้ใช้เลือกให้เก็บไว้) — นอกนั้นตัดทิ้งทั้งหมด
function isSourceHost(host) {
  return /(^|\.)data\.go\.th$/.test(host) || /(^|\.)worldbank\.org$/.test(host);
}

function pageFor(s) {
  let t = String(s || "");
  try { t = decodeURIComponent(t); } catch {}
  return SITE_PAGES.find(([re]) => re.test(t)) || null;
}

// หน้าที่ถูกพูดถึง "หลังสุด" ในข้อความ (ใช้หาว่าลิงก์ลอย ๆ ในบรรทัดนั้นตั้งใจชี้หน้าไหน)
function lastPageIn(s) {
  let best = null, at = -1;
  for (const p of SITE_PAGES) {
    const re = new RegExp(p[0].source, "gi");
    let m;
    while ((m = re.exec(s))) if (m.index >= at) { at = m.index; best = p; }
  }
  return best;
}

const pageLink = (p, base) => `[${p[2]}](${base}${p[1]})`;

// ลิงก์โดเมนเรา: path มีจริงไหม
function isRealSitePath(u) {
  let path;
  let host;
  try { ({ pathname: path, host } = new URL(u)); } catch { return false; }
  try { path = decodeURIComponent(path); } catch {}
  // github.io ต้องมี /ratthai-kaona/ นำหน้า ไม่งั้น 404
  if (host.endsWith("github.io") && !/^\/ratthai-kaona(\/|$)/.test(path)) return false;
  path = path.replace(/^\/ratthai-kaona(?=\/|$)/, "").replace(/^\/+/, "")
    .replace(/(^|\/)index\.html$/, "").replace(/\.html$/, "").replace(/\/+$/, "");
  return SITE_PATHS.has(path);
}

// "own" = ลิงก์เว็บเราที่มีจริง · "source" = แหล่งที่เว็บอ้าง · null = แต่งขึ้น/ภายนอก
function linkKind(u) {
  const full = /^https?:\/\//i.test(u) ? u : "https://" + u.replace(/^[^@\/]*@/, "");
  let host;
  try { host = new URL(full).host.toLowerCase().replace(/^www\./, ""); } catch { return null; }
  if (/@/.test(u.split("/")[0])) return isSourceHost(host) ? "source" : null; // อีเมล
  if (SITE_HOSTS.includes(host)) return isRealSitePath(full) ? "own" : null;
  return isSourceHost(host) ? "source" : null;
}

const LINK_RE = new RegExp(
  String.raw`\[([^\]\n]+)\]\(([^)\s]+)\)` + // 1,2 = [ข้อความ](ลิงก์)
    String.raw`|<?(https?:\/\/[^\s<>()\[\]"'\x60]+)>?` + // 3 = URL เต็ม
    String.raw`|(?<![\w.@\/-])((?:[\w.%+-]+@)?(?:[a-z0-9-]+\.)+(?:go\.th|or\.th|ac\.th|co\.th|in\.th|mi\.th|net\.th|com|org|net|info|io|app|gov|edu|int|th)(?![\w-])(?:\/[^\s<>()\[\]"'\x60]*)?)`, // 4 = โดเมนเปล่า เช่น mol.go.th
  "gi"
);

// เก็บลิงก์เว็บเรา + แหล่งที่เว็บอ้าง · ลิงก์ที่ชื่อเป็นหน้าในเว็บ → ชี้หน้าจริง · นอกนั้นตัดทิ้ง
function fixLinks(text, base) {
  if (typeof text !== "string" || !text) return text;
  const out = text.replace(LINK_RE, (m, label, href, url, dom, offset) => {
    if (label !== undefined) {
      const kind = linkKind(href);
      if (kind === "own") return m;
      // ชื่อลิงก์เป็นหน้าในเว็บเรา → ชี้หน้านั้น แม้ปลายทางเป็นแหล่งที่เว็บอ้าง ([สถิติข้อมูลรัฐ](https://data.go.th/))
      const p = pageFor(label) || (kind ? null : pageFor(href));
      if (kind === "source" && !p) return m;
      if (p) return `[${label}](${base}${p[1]})`;
      const plain = fixLinks(label, base); // ข้อความของลิงก์อาจเป็น URL ปลอมอีกชั้น
      return plain.trim() ? plain : CUT;
    }
    let u = url || dom;
    const tail = (u.match(/[.,;:!?'")\]]+$/) || [""])[0]; // วรรคตอนท้ายไม่ใช่ส่วนของลิงก์
    u = u.slice(0, u.length - tail.length);
    if (linkKind(u)) return m;
    const line = text.slice(text.lastIndexOf("\n", offset) + 1, offset);
    const p = pageFor(u) || lastPageIn(line);
    return (p ? pageLink(p, base) : CUT) + tail;
  });
  // เก็บกวาดเฉพาะตรงที่ตัดลิงก์ออก (ที่อื่นไม่แตะ — ย่อหน้า/รายการซ้อนต้องคงช่องว่างเดิม)
  return out
    .replace(/\(\s*\u0001\s*\)|\[\s*\u0001\s*\]/g, CUT)
    .replace(/(^|\n)[ \t]*\u0001+[ \t]*/g, "$1")
    .replace(/[ \t]*\u0001+[ \t]*(?=\n|$)/g, "")
    .replace(/[ \t]*\u0001+[ \t]*/g, " ");
}
const CUT = "\u0001"; // ที่หมายตำแหน่งลิงก์ที่ตัดทิ้ง ระหว่างเก็บกวาด

// ── คำถาม "ใครเป็น <ข้าราชการประจำ>" ── [ข้อมูลอ้างอิง] มีแค่ ครม. ส.ส. ประธานรัฐสภา ไม่มีชื่อคนพวกนี้
const CIVIL_ROLE =
  "ปลัด(?:กระทรวง|กรุงเทพมหานคร|สำนักนายกรัฐมนตรี|อำเภอ)?|อธิบดี|ผู้ว่าการ|ผู้ว่า(?:ฯ)?\\s*(?:ธปท|แบงก์ชาติ|ธนาคารแห่งประเทศไทย)" +
  "|ผู้ว่า(?:ราชการ|ฯ)?\\s*จังหวัด|เลขาธิการ|ผู้บัญชาการ|ผบ\\.\\s*\\S|อัยการสูงสุด|ผู้อำนวยการ|ประธานศาล|ผู้ตรวจการแผ่นดิน|ผู้ว่าการตรวจเงินแผ่นดิน";
const CIVIL_ROLE_RE = new RegExp(CIVIL_ROLE);
// ถามหาตัวคน (ไม่ใช่ "ปลัดมีหน้าที่อะไร" หรือ "ใครแต่งตั้งปลัด")
const WHO_RE =
  /คนปัจจุบัน|ปัจจุบันคือ|ปัจจุบันเป็น|คือใคร|เป็นใคร|ใครเป็น|ใครคือ|ใครดำรง|ใครนั่ง|ตอนนี้ใคร|ชื่ออะไร|ชื่อว่า|ชื่อจริง|รายชื่อ|ทำเนียบ|คนที่\s*\d/;
// ถามตำแหน่งที่มีในข้อมูลอ้างอิงมาด้วย → แนบคำเตือนอย่างเดียว ไม่แทนคำตอบทั้งก้อน
const KNOWN_ROLE_RE = /รัฐมนตรี|นายก|รมว|รมช|รมต|ประธานสภา|ประธานรัฐสภา|ประธานวุฒิสภา|ส\.ส\./;

const OFFICIAL_HINT =
  "[หมายเหตุระบบ: ข้อมูลอ้างอิงไม่มีชื่อข้าราชการประจำ (ปลัด อธิบดี ผู้ว่าการ ฯลฯ) ห้ามเดาชื่อ " +
  "รัฐมนตรีไม่ใช่ปลัดหรืออธิบดี ให้ตอบว่าไม่มีข้อมูล]";

function textOf(c) {
  if (typeof c === "string") return c;
  if (Array.isArray(c)) return c.map((p) => (p && p.type === "text" ? p.text : "")).join("\n");
  return "";
}

function civilRoleQuestion(q) {
  q = String(q || "").slice(-600); // คำถามจริงอยู่ท้าย (ไฟล์แนบต่อไว้ข้างหน้า/ใน part อื่น)
  const m = CIVIL_ROLE_RE.exec(q);
  if (!m || !WHO_RE.test(q)) return null;
  // ชื่อตำแหน่งเต็มจากคำถาม เช่น "ปลัดกระทรวงการคลัง" (ตัดที่ "คนปัจจุบัน/คือ/ชื่อ/ใคร")
  const rest = q.slice(m.index);
  const cut = rest.search(/คนปัจจุบัน|ปัจจุบัน|คนที่|คือ|ชื่อ|เป็นใคร|ใคร|ตอนนี้|[\s?？,]/);
  const role = (cut > 0 ? rest.slice(0, Math.max(cut, m[0].length)) : rest.slice(0, 40)).trim();
  return { role, mixed: KNOWN_ROLE_RE.test(q.replace(CIVIL_ROLE_RE, "")) };
}

function withHint(msg, hint) {
  if (typeof msg.content === "string") return { ...msg, content: msg.content + "\n\n" + hint };
  if (Array.isArray(msg.content)) return { ...msg, content: [...msg.content, { type: "text", text: hint }] };
  return msg;
}

const stripThink = (s) => String(s || "").replace(/<think>[\s\S]*?(<\/think>|$)/g, "").trim();

// ตาข่าย: ถ้าโมเดลยังตอบชื่อคนแทนที่จะบอกว่าไม่มีข้อมูล → ใช้คำตอบที่เขียนไว้แทนทั้งก้อน
function officialAnswerIsBad(content) {
  const ans = stripThink(content);
  const denies = /ไม่มีข้อมูล|ไม่มีรายชื่อ|ไม่มีชื่อ|ไม่ทราบ|ไม่สามารถ(?:ระบุ|ให้ข้อมูล|ยืนยัน|ตอบ)|ไม่ได้ระบุ/.test(ans.slice(0, 200));
  // "<ตำแหน่ง> ... คือ นายX" (ไม่นับ "...รัฐมนตรีว่าการคือ นายX" ที่ถูกอยู่แล้ว)
  const names = new RegExp(
    "(?:" + CIVIL_ROLE + ")(?:(?!รัฐมนตรี|รมว|รมช|นายก)[^\\n]){0,80}?(?:คือ|ได้แก่|ชื่อ)[\\s:*|]*" +
      "(?:นาย|นาง|น\\.ส\\.|ดร\\.|พล\\.|พ\\.ต|ศ\\.|รศ\\.|ผศ\\.|ม\\.ร\\.ว\\.)"
  ).test(ans);
  return !denies || names;
}

function officialFallback(role, base) {
  return (
    `ขออภัยครับ ข้อมูลอ้างอิงของเว็บนี้ไม่มีรายชื่อ${role}คนปัจจุบัน (มีเฉพาะคณะรัฐมนตรี ส.ส. และประธานรัฐสภา) ` +
    `จึงไม่ขอเดาชื่อ โปรดตรวจสอบจากเว็บไซต์ทางการของหน่วยงานนั้นโดยตรง\n\n` +
    `ส่วนรัฐมนตรีที่กำกับดูแลแต่ละกระทรวง ดูได้ที่หน้า [ทำเนียบคณะรัฐมนตรี](${base}cabinet/) ` +
    `และผังหน่วยงานที่หน้า [โครงสร้างรัฐไทย](${base}structure.html)`
  );
}

function cleanReply(content, civil, base) {
  if (typeof content !== "string") return content;
  if (civil && !civil.mixed && officialAnswerIsBad(content)) return officialFallback(civil.role, base);
  return fixLinks(content, base);
}
