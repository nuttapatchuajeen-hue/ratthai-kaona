'use strict';
/**
 * api/_lib/_alert.js — อีเมลเตือนหลังบ้าน ส่งผ่าน Resend
 *   รองรับ: ความปลอดภัยล็อกอิน (network, password, lockout, test),
 *           แจ้งข้อมูลผิดรายการใหม่ (report), API ภายนอกล่ม (api_down), สรุปรายสัปดาห์ (weekly_digest)
 *   ต้องมีค่า 2 ตัวใน Neon: RESEND_API_KEY และ ALERT_EMAIL_TO
 *   ในเมลไม่มีลิงก์ให้กด (กันฟิชชิง) ไม่มี IP จริง
 */
const crypto = require('crypto');

const RESEND_URL = 'https://api.resend.com/emails';
const FROM = 'Ratthai Kaona Admin <onboarding@resend.dev>';
const TIMEOUT_MS = 5000;
const RETRY_WAIT_MS = 1000;

function config() {
  const key = (process.env.RESEND_API_KEY || '').trim();
  const to = (process.env.ALERT_EMAIL_TO || '').trim();
  return /^[\x21-\x7e]+$/.test(key) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to) ? { key, to } : null;
}

function alertStatus() {
  const c = config();
  return c ? { ready: true, to: c.to.replace(/^(.).*(@.*)$/, '$1•••$2') } : { ready: false };
}

const BROWSERS = [['Edge', /Edg/], ['Opera', /OPR\//], ['Samsung Internet', /SamsungBrowser/], ['Firefox', /Firefox|FxiOS/], ['Chrome', /Chrome|CriOS/], ['Safari', /Safari/]];
const SYSTEMS = [['Windows', /Windows/], ['Android', /Android/], ['iPhone', /iPhone/], ['iPad', /iPad/], ['Mac', /Mac OS X/], ['ChromeOS', /CrOS/], ['Linux', /Linux/]];
function deviceName(ua) {
  const [browser, system] = [BROWSERS, SYSTEMS].map((list) => list.find(([, re]) => re.test(ua || '')));
  return browser && system ? `${browser[0]} · ${system[0]}` : 'ไม่ใช่เบราว์เซอร์ทั่วไป';
}

function thNow() {
  return new Date().toLocaleString('th-TH', { timeZone: 'Asia/Bangkok', dateStyle: 'medium', timeStyle: 'short' }) + ' น.';
}

const details = ({ username, userAgent, network }) => [
  '',
  `เวลา: ${thNow()}`,
  `บัญชี: ${username}`,
  `อุปกรณ์: ${deviceName(userAgent)}`,
  `เครือข่าย: #${network}`,
  '',
];

const safeLine = (s, n) => String(s == null ? '' : s).replace(/[\r\n]+/g, ' ').replace(/https?:\/\/\S+/gi, '[ลิงก์]').trim().slice(0, n || 160);

const MAILS = {
  network: (d) => ['มีการเข้าสู่ระบบแอดมินจากเครือข่ายใหม่', [
    'มีคนใส่รหัสผ่านแอดมินถูกต้อง จากอินเทอร์เน็ตที่ไม่เคยใช้เข้าสู่ระบบใน 90 วันที่ผ่านมา',
    ...details(d),
    'ถ้าเป็นคุณ (เช่น เปลี่ยนไปใช้เน็ตมือถือ) ไม่ต้องทำอะไร',
    'ถ้าไม่ใช่คุณ ให้เปิดหน้าแอดมินแล้วเปลี่ยนรหัสผ่านทันที เครื่องอื่นจะหลุดออกทั้งหมด',
  ]],
  password: (d) => ['รหัสผ่านแอดมินถูกเปลี่ยน', [
    'มีการเปลี่ยนรหัสผ่านแอดมิน เครื่องอื่นที่เข้าสู่ระบบค้างไว้จะหลุดออกทั้งหมด',
    ...details(d),
    'ถ้าเป็นคุณ ไม่ต้องทำอะไร',
    'ถ้าไม่ใช่คุณ ให้รีเซ็ตรหัสจากคอมพิวเตอร์ของคุณทันที: ตั้ง ADMIN_BOOTSTRAP_PASSWORD ใน .env.local แล้วรัน node db/seed.js --reset-admin',
  ]],
  lockout: ({ fails, networks }) => ['มีการใส่รหัสผ่านแอดมินผิดจนถูกระงับ', [
    'มีการใส่รหัสผ่านแอดมินผิดติดกันหลายครั้ง ระบบระงับเครือข่ายนั้นไว้ 15 นาทีแล้ว',
    '',
    `24 ชั่วโมงที่ผ่านมา: ใส่ผิด ${fails} ครั้ง จาก ${networks} เครือข่าย`,
    '',
    'ถ้าเป็นคุณพิมพ์ผิดเอง รอครบ 15 นาทีแล้วลองใหม่ได้',
    'ถ้าไม่ใช่คุณ การเดารอบนี้ยังไม่ถูก ดูรายละเอียดได้ที่หน้าแอดมิน แท็บ "7. ความปลอดภัย"',
    'อีเมลเรื่องนี้ส่งไม่เกินวันละ 1 ฉบับ',
  ]],
  report: (d) => [`มีรายงานแจ้งข้อมูลผิดใหม่ #${d.id}`, [
    'มีผู้ใช้งานส่งรายงานแจ้งข้อมูลผิด / เสนอแก้ไขเข้ามาในระบบ',
    '',
    `เวลา: ${thNow()}`,
    `เลขที่รายงาน: #${d.id}`,
    `ประเภท: ${safeLine(d.category, 60)}`,
    `หน้าเว็บ: ${safeLine(d.page_path, 120)}`,
    `หัวข้อ: ${safeLine(d.section_name || '-', 120)}`,
    `รายละเอียดโดยย่อ: ${safeLine(d.description, 220)}`,
    `ภาพแนบ: ${d.attachment_key ? 'มีภาพแนบ (เปิดดูได้ในหน้าแอดมิน)' : 'ไม่มี'}`,
    '',
    'เปิดดูและอัปเดตสถานะได้ที่หน้าแอดมิน แท็บ "5. แจ้งข้อมูลผิด"',
  ]],
  api_down: (d) => [`เตือน API ข้อมูลสดขัดข้อง (${d.down.length} รายการ)`, [
    'ระบบตรวจสุขภาพ API อัตโนมัติพบว่า API ภายนอกบางตัวไม่ตอบสนองหรือส่งค่าผิดพลาด:',
    '',
    `เวลาตรวจ: ${thNow()}`,
    ...d.down.slice(0, 12).map((x) => `• /api/${safeLine(x.api_name, 30)} — HTTP ${x.status_code || 0} (${x.latency_ms} ms) ${safeLine(x.error_msg, 90)}`),
    '',
    `ปกติ: ${d.okCount} รายการ · ขัดข้อง: ${d.down.length} รายการ`,
    'ถ้าเว็บต้นทางล่ม ระบบจะใช้แคชสำรองใน Neon Postgres ให้โดยอัตโนมัติ (ถ้ามี)',
    'ดูรายละเอียดได้ที่หน้าแอดมิน แท็บ "9. สถานะ API & แคชสำรอง"',
  ]],
  weekly_digest: (d) => ['สรุปภาพรวมรายสัปดาห์ — รัฐไทยก้าวหน้า', [
    'รายงานสรุปสถานะเว็บไซต์รอบ 7 วันที่ผ่านมา',
    '',
    `เวลาสรุป: ${thNow()}`,
    `• ยอดเข้าชม 7 วันล่าสุด: ${Number(d.views_7d || 0).toLocaleString('th-TH')} ครั้ง (สะสมทั้งหมด ${Number(d.total_views || 0).toLocaleString('th-TH')} ครั้ง)`,
    `• แบบประเมินใหม่ใน 7 วัน: ${d.surveys_7d || 0} คน (คะแนนเฉลี่ยรวมออนไลน์ ${Number(d.survey_avg || 0).toFixed(2)})`,
    `• รายงานแจ้งข้อมูลผิด: รอตรวจ ${d.reports_open || 0} รายการ · แก้ไขแล้วใน 7 วัน ${d.reports_resolved_7d || 0} รายการ`,
    `• ผู้ช่วย AI (7 วัน): ${d.ai_chats_7d || 0} คำถาม · ผิดพลาด ${d.ai_errors_7d || 0} · 👍 ${d.ai_up_7d || 0} / 👎 ${d.ai_down_7d || 0}`,
    `• สถานะ API ล่าสุด: ปกติ ${d.api_ok || 0} / ${d.api_total || 0} รายการ`,
    `• ความปลอดภัย (7 วัน): ล็อกอินสำเร็จ ${d.logins_ok_7d || 0} · ไม่สำเร็จ ${d.logins_bad_7d || 0} ครั้ง`,
    '',
    'ดูรายละเอียดทั้งหมดได้ที่หน้าแอดมิน รัฐไทยก้าวหน้า',
  ]],
  test: () => ['ทดสอบอีเมลเตือน', [
    'ระบบอีเมลเตือนใช้งานได้แล้ว คุณจะได้รับอีเมลเมื่อ:',
    '1. มีการเข้าสู่ระบบจากเครือข่ายใหม่ หรือเปลี่ยนรหัสผ่าน หรือใส่รหัสผิดจนถูกระงับ',
    '2. มีรายงานแจ้งข้อมูลผิดรายการใหม่ (เปิด-ปิดได้ในแท็บ 8)',
    '3. API ข้อมูลสดขัดข้อง (ตรวจอัตโนมัติทุกชั่วโมง)',
    '4. สรุปภาพรวมรายสัปดาห์ทุกเช้าวันจันทร์',
  ]],
};
const FOOTER = '— ระบบเตือนของเว็บรัฐไทยก้าวหน้า · อีเมลนี้ไม่มีลิงก์ให้กด และจะไม่ขอรหัสผ่านของคุณ';

async function post(request) {
  try {
    const r = await fetch(RESEND_URL, { ...request, signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (r.ok || r.status === 409) return { ok: true };
    const { name } = await r.json().catch(() => ({}));
    console.error('[alert] Resend ไม่รับ:', r.status, name);
    if (r.status >= 500 || name === 'rate_limit_exceeded') return { why: 'network', retry: true };
    if (r.status === 429) return { why: 'quota' };
    return { why: r.status === 422 || (r.status === 403 && name === 'validation_error') ? 'recipient' : 'key' };
  } catch (err) {
    console.error('[alert] ติดต่อ Resend ไม่ได้:', err.name);
    return { why: 'network', retry: err.name !== 'TimeoutError' };
  }
}

async function sendAlert(kind, data, onceKey = crypto.randomUUID()) {
  const c = config();
  if (!c) return { why: 'setup' };
  if (!MAILS[kind]) return { why: 'setup' };
  const [subject, lines] = MAILS[kind](data || {});
  const request = {
    method: 'POST',
    headers: { Authorization: `Bearer ${c.key}`, 'Content-Type': 'application/json', 'Idempotency-Key': onceKey },
    body: JSON.stringify({ from: FROM, to: [c.to], subject: `[รัฐไทยก้าวหน้า] ${subject}`, text: [...lines, '', FOOTER].join('\n') }),
  };
  const first = await post(request);
  if (!first.retry) return first;
  await new Promise((resolve) => setTimeout(resolve, RETRY_WAIT_MS));
  return post(request);
}

module.exports = { alertStatus, sendAlert, deviceName };
