'use strict';
/**
 * api/_lib/_alert.js — อีเมลเตือนความปลอดภัยของหลังบ้าน ส่งผ่าน Resend
 *   ต้องมีค่า 2 ตัวใน Neon: RESEND_API_KEY (คีย์แบบส่งได้อย่างเดียว) และ ALERT_EMAIL_TO (อีเมลที่ใช้สมัคร Resend)
 *   ยังไม่ใส่ค่า หรือ Resend ล่ม → ล็อกอินใช้ได้ตามปกติ แค่ไม่มีเมล
 *   ในเมลไม่มีลิงก์ (เมลปลอมที่ชวนกดลิงก์จะได้ดูออก) ไม่มี IP และไม่มีข้อความที่คนล็อกอินเขียนเองได้
 */
const crypto = require('crypto');

const RESEND_URL = 'https://api.resend.com/emails';
// ผู้ส่งกลางของ Resend: ไม่ต้องมีโดเมนเอง แต่ส่งถึงได้เฉพาะอีเมลเจ้าของบัญชี Resend
const FROM = 'Ratthai Kaona Admin <onboarding@resend.dev>';
const TIMEOUT_MS = 5000; // ล็อกอินรอเมลได้นานสุดราวนี้ ถ้า Resend ไม่ตอบ
const RETRY_WAIT_MS = 1000;

function config() {
  const key = (process.env.RESEND_API_KEY || '').trim();
  const to = (process.env.ALERT_EMAIL_TO || '').trim();
  return /^[\x21-\x7e]+$/.test(key) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to) ? { key, to } : null;
}

// สถานะสำหรับหน้าแอดมิน — ปิดบางส่วนของอีเมล และไม่ส่งคีย์ออกไป
function alertStatus() {
  const c = config();
  return c ? { ready: true, to: c.to.replace(/^(.).*(@.*)$/, '$1•••$2') } : { ready: false };
}

// User-Agent เป็นข้อความที่ผู้โจมตีตั้งเองได้ → ใส่ในเมลเฉพาะชื่อที่รู้จัก
const BROWSERS = [['Edge', /Edg/], ['Opera', /OPR\//], ['Samsung Internet', /SamsungBrowser/], ['Firefox', /Firefox|FxiOS/], ['Chrome', /Chrome|CriOS/], ['Safari', /Safari/]];
const SYSTEMS = [['Windows', /Windows/], ['Android', /Android/], ['iPhone', /iPhone/], ['iPad', /iPad/], ['Mac', /Mac OS X/], ['ChromeOS', /CrOS/], ['Linux', /Linux/]];
function deviceName(ua) {
  const [browser, system] = [BROWSERS, SYSTEMS].map((list) => list.find(([, re]) => re.test(ua || '')));
  return browser && system ? `${browser[0]} · ${system[0]}` : 'ไม่ใช่เบราว์เซอร์ทั่วไป';
}

const details = ({ username, userAgent, network }) => [
  '',
  `เวลา: ${new Date().toLocaleString('th-TH', { timeZone: 'Asia/Bangkok', dateStyle: 'medium', timeStyle: 'short' })} น.`,
  `บัญชี: ${username}`,
  `อุปกรณ์: ${deviceName(userAgent)}`,
  `เครือข่าย: #${network}`,
  '',
];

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
  test: () => ['ทดสอบอีเมลเตือน', [
    'ระบบอีเมลเตือนใช้งานได้แล้ว คุณจะได้รับอีเมลเมื่อ',
    '1. มีการเข้าสู่ระบบจากเครือข่ายใหม่',
    '2. รหัสผ่านถูกเปลี่ยน',
    '3. มีการใส่รหัสผิดจนถูกระงับ (ไม่เกินวันละ 1 ฉบับ)',
  ]],
};
const FOOTER = '— ระบบเตือนของเว็บรัฐไทยก้าวหน้า · อีเมลนี้ไม่มีลิงก์ให้กด และจะไม่ขอรหัสผ่านของคุณ';

async function post(request) {
  try {
    const r = await fetch(RESEND_URL, { ...request, signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (r.ok || r.status === 409) return { ok: true }; // 409 = เมลที่ใช้รหัสกันซ้ำนี้ส่งไปแล้ว
    const { name } = await r.json().catch(() => ({}));
    console.error('[alert] Resend ไม่รับ:', r.status, name);
    if (r.status >= 500 || name === 'rate_limit_exceeded') return { why: 'network', retry: true };
    if (r.status === 429) return { why: 'quota' };
    return { why: r.status === 422 || (r.status === 403 && name === 'validation_error') ? 'recipient' : 'key' };
  } catch (err) {
    console.error('[alert] ติดต่อ Resend ไม่ได้:', err.name); // ไม่พิมพ์ err.message — อาจมีคีย์ติดมา
    return { why: 'network', retry: err.name !== 'TimeoutError' }; // รอจนหมดเวลาแล้วไม่ลองซ้ำ ล็อกอินจะช้าเกินไป
  }
}

// ส่งเมล 1 ฉบับ · ไม่ throw · คืน { ok } หรือ { why: 'setup' | 'key' | 'recipient' | 'quota' | 'network' }
// สะดุดชั่วคราว → ลองซ้ำ 1 ครั้งด้วยรหัสกันซ้ำ (onceKey) เดิม จึงไม่ได้เมลสองฉบับ
async function sendAlert(kind, data, onceKey = crypto.randomUUID()) {
  const c = config();
  if (!c) return { why: 'setup' };
  const [subject, lines] = MAILS[kind](data);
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

module.exports = { alertStatus, sendAlert };
