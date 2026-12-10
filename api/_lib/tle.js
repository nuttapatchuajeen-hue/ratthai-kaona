/**
 * /api/tle — ข้อมูลวงโคจรดาวเทียม (TLE) จาก CelesTrak สำหรับชั้น "ดาวเทียมรอบโลก" ใน solar-atlas/
 *
 * ต้นทาง (ข้อมูลเปิด ไม่ต้องสมัคร · CelesTrak อัปเดตทุก 2 ชั่วโมง)
 *   celestrak.org/NORAD/elements/gp.php?GROUP=active&FORMAT=tle   — ดาวเทียมที่ยังทำงานทั้งหมด (~2–3 MB) ใช้กับ ?ids=
 *   celestrak.org/NORAD/elements/gp.php?GROUP=starlink&FORMAT=tle — ฝูงสตาร์ลิงก์ ใช้กับ ?set=starlink
 *     (แยกไฟล์กัน: ถ้าสองแบบใช้ไฟล์ active ร่วมกัน เซิร์ฟเวอร์สองตัวบน Vercel จะโหลดไฟล์เดียวกันซ้ำ และตัวที่สองโดน 403)
 *   ดวงที่ขอแต่ไม่อยู่ในชุด active (เลิกใช้งานแล้วแต่ยังโคจรอยู่) ถามทีละดวงด้วย CATNR (ไม่เกิน 8 ดวงต่อครั้ง)
 *
 * มารยาทกับ CelesTrak (celestrak.org/usage-policy.php): ไฟล์เดิมโหลดซ้ำจาก IP เดิมภายใน 2 ชม. ได้ 403
 * และถ้าเจอ error แล้วยังยิงต่อ IP อาจโดนบล็อก ไฟล์นี้จึง
 *   - จำแต่ละไฟล์ไว้ในหน่วยความจำ 2 ชม. · คำขอที่มาพร้อมกันรอผลจากการโหลดครั้งเดียวกัน
 *   - CelesTrak ตอบ error (403/404/5xx หรือข้อมูลผิดรูป) → ไม่ถามอีกเลย 2 ชม. · เน็ตล่มหรือหมดเวลา → พัก 10 นาที
 *   - ระหว่างนั้นใช้ชุดล่าสุดที่โหลดได้ (อายุไม่เกิน 12 ชม.) ถ้าไม่มีเลยตอบ 200 + { error } ให้ CDN เก็บไว้ 15 นาที
 *     (CDN ของ Vercel เก็บเฉพาะ 200/404/410/30x ไม่เก็บ 5xx) ผู้ใช้คนอื่นและการลองใหม่ของหน้าเว็บจึงไม่ไปถึง CelesTrak
 *   - ได้ข้อมูลแล้วให้ CDN แคช 6 ชม.
 *
 * GET /api/tle?ids=25544,20580,…   → { at, src, tle: { "25544": ["1 …", "2 …"], … }, miss: [รหัสที่หาไม่เจอ] }
 * GET /api/tle?set=starlink         → { at, src, ref, n, f: 6, d: base64 ของ Float32 × 6n }
 *     ต่อดวง: [นาทีจาก ref ถึง epoch ของ TLE, ความเอียง (rad), ลองจิจูดโหนดขึ้น (rad), ω+M (rad),
 *              การเคลื่อนที่เฉลี่ยแบบโคไซ (rad/นาที), B*] — หน้าเว็บคิดวงโคจรแบบย่อเอง (ดู slInit ใน solar-atlas/app.js)
 * ไม่มีข้อมูลให้ (CelesTrak ไม่ตอบและไม่มีชุดเก่าในมือ) → 200 { error, retryAt } หน้าเว็บใช้ชุดสำรองที่ฝังไว้แทน
 *
 * ฟังก์ชันแยกส่วน (parseTle / packStarlink) ใช้ซ้ำใน solar-atlas/sat-snapshot.js ที่อบข้อมูลสำรองลงไฟล์
 */
const https = require('https');

const GP = 'https://celestrak.org/NORAD/elements/gp.php';
const UA = 'ratthai-kaona solar-atlas satellite layer';
const MEMO_MS = 2 * 3600000;          // CelesTrak อัปเดตทุก 2 ชม. — โหลดไฟล์เดิมถี่กว่านี้จะได้ 403
const STALE_MS = 12 * 3600000;        // ต้นทางใช้ไม่ได้: ยังใช้ชุดเก่าที่อายุไม่เกินนี้
const PAUSE_HTTP_MS = 2 * 3600000;    // CelesTrak ตอบ error หรือข้อมูลผิดรูป → ไม่ถามอีกเลยช่วงนี้
const PAUSE_NET_MS = 10 * 60000;      // เน็ตล่มหรือหมดเวลา → พักสั้นกว่า
const ERROR_CDN_S = 900;              // คำตอบ "ไม่มีข้อมูล" ให้ CDN เก็บไว้ 15 นาที
const MIN_SIZE = { active: 1000, starlink: 1000 };   // น้อยกว่านี้ถือว่าได้ข้อความแปลก ๆ ไม่ใช่ข้อมูล
const groups = new Map();             // ชื่อกลุ่ม → { at, map: Map(รหัส → [ชื่อ, บรรทัด 1, บรรทัด 2]), p: การโหลดที่ค้างอยู่, pack }
const extra = new Map();              // ดวงที่ถามทีละดวง: รหัส → { at, rec|null }
let pauseUntil = 0, pauseWhy = '';    // ก่อนเวลานี้ห้ามถาม CelesTrak

function pause(ms, why) {
  const until = Date.now() + ms;
  if (until > pauseUntil) { pauseUntil = until; pauseWhy = why; }
}

function get(url) {
  if (Date.now() < pauseUntil) {
    return Promise.reject(new Error('not asking CelesTrak until ' + new Date(pauseUntil).toISOString() + ' (after ' + pauseWhy + ')'));
  }
  return new Promise((resolve, reject) => {
    let done = false;
    const fail = (ms, why, err) => { if (done) return; done = true; pause(ms, why); reject(err); };
    const req = https.get(url, { timeout: 30000, headers: { 'User-Agent': UA } }, (res) => {
      if (res.statusCode !== 200) {
        res.resume();
        return fail(PAUSE_HTTP_MS, 'HTTP ' + res.statusCode, new Error('HTTP ' + res.statusCode + ' ' + url));
      }
      let data = '';
      res.setEncoding('utf8');
      res.on('data', c => data += c);
      res.on('end', () => { if (!done) { done = true; resolve(data); } });
      res.on('error', e => fail(PAUSE_NET_MS, 'network error', e));
    });
    req.on('error', e => fail(PAUSE_NET_MS, 'network error', e));
    req.on('timeout', () => { fail(PAUSE_NET_MS, 'timeout', new Error('timeout ' + url)); req.destroy(); });
  });
}

/* ข้อความ TLE แบบสามบรรทัด → Map(รหัส NORAD → [ชื่อ, บรรทัด 1, บรรทัด 2]) — ตรวจ checksum ทุกบรรทัด */
function checksumOk(l) {
  let s = 0;
  for (let i = 0; i < 68; i++) { const c = l[i]; if (c >= '0' && c <= '9') s += +c; else if (c === '-') s += 1; }
  return s % 10 === +l[68];
}
function parseTle(text) {
  const L = String(text).split(/\r?\n/).map(s => s.trimEnd());
  const map = new Map();
  for (let i = 0; i < L.length; i++) {
    const a = L[i], b = L[i + 1];
    if (!a || !b || a[0] !== '1' || b[0] !== '2' || a.length < 69 || b.length < 69) continue;
    if (!checksumOk(a) || !checksumOk(b) || a.slice(2, 7) !== b.slice(2, 7)) continue;
    const name = (i > 0 && L[i - 1] && L[i - 1][0] !== '1' && L[i - 1][0] !== '2') ? L[i - 1].trim() : '';
    map.set(String(parseInt(a.slice(2, 7), 10)), [name, a.slice(0, 69), b.slice(0, 69)]);
    i++;
  }
  return map;
}

/* epoch ของ TLE (บรรทัด 1 คอลัมน์ 19–32) → มิลลิวินาที UTC */
function epochMs(l1) {
  const yy = +l1.slice(18, 20), doy = parseFloat(l1.slice(20, 32));
  return Date.UTC(yy < 57 ? 2000 + yy : 1900 + yy, 0, 1) + (doy - 1) * 86400000;
}
function expo(s) {            // " 15693-2" → 0.15693e-2 (รูปแบบเลขยกกำลังย่อของ TLE)
  const m = String(s).trim().match(/^([+-]?)(\d+)([+-]\d)$/);
  return m ? (m[1] === '-' ? -1 : 1) * parseFloat('0.' + m[2]) * Math.pow(10, +m[3]) : 0;
}

/* Starlink ทุกดวงใน map → Float32 แบบกะทัดรัด (ดูหัวไฟล์) */
function packStarlink(map) {
  const rows = [];
  for (const [, [name, l1, l2]] of map) if (/^STARLINK/i.test(name)) rows.push([epochMs(l1), l1, l2]);
  rows.sort((p, q) => p[0] - q[0]);
  const ref = rows.length ? rows[0][0] : 0, D = Math.PI / 180, TWO = 2 * Math.PI;
  const f = new Float32Array(rows.length * 6);
  rows.forEach(([ep, l1, l2], k) => {
    const o = k * 6;
    f[o] = (ep - ref) / 60000;
    f[o + 1] = parseFloat(l2.slice(8, 16)) * D;
    f[o + 2] = parseFloat(l2.slice(17, 25)) * D;
    f[o + 3] = ((parseFloat(l2.slice(34, 42)) + parseFloat(l2.slice(43, 51))) * D) % TWO;
    f[o + 4] = parseFloat(l2.slice(52, 63)) * TWO / 1440;
    f[o + 5] = expo(l1.slice(53, 61));
  });
  return { ref, n: rows.length, f: 6, d: Buffer.from(f.buffer).toString('base64') };
}

/* ไฟล์หนึ่งกลุ่มของ CelesTrak (active · starlink) — โหลดไม่เกินหนึ่งครั้งต่อ 2 ชม. และไม่โหลดซ้อนกัน */
function group(name) {
  let g = groups.get(name);
  if (!g) groups.set(name, (g = { at: 0, map: null, p: null, pack: null }));
  if (g.map && Date.now() - g.at < MEMO_MS) return Promise.resolve(g);
  if (g.p) return g.p;                                   // มีคำขออื่นกำลังโหลดไฟล์นี้อยู่ — รอผลเดียวกัน
  g.p = get(GP + '?GROUP=' + name + '&FORMAT=tle')
    .then(text => {
      const map = parseTle(text);
      if (map.size < MIN_SIZE[name]) {
        pause(PAUSE_HTTP_MS, 'only ' + map.size + ' records in ' + name);
        throw new Error('celestrak ' + name + ': only ' + map.size + ' records');
      }
      Object.assign(g, { at: Date.now(), map, pack: null });
      return g;
    })
    .catch(e => {
      if (g.map && Date.now() - g.at < STALE_MS) return g;    // ต้นทางใช้ไม่ได้ชั่วคราว — ใช้ชุดล่าสุดไปก่อน
      throw e;
    })
    .finally(() => { g.p = null; });
  return g.p;
}

async function named(ids) {
  const m = await group('active'), tle = {}, miss = [];
  let asked = 0;
  for (const id of ids) {
    const r = m.map.get(id);
    if (r) { tle[id] = [r[1], r[2]]; continue; }
    let x = extra.get(id);
    if ((!x || (!x.p && Date.now() - x.at > MEMO_MS)) && asked < 8) {
      asked++;
      x = { at: Date.now(), rec: (x && x.rec) || null, p: null };     // ตั้ง at ก่อน คำขออื่นจะได้ไม่ถามดวงเดียวกันซ้ำ
      const one = x;
      one.p = get(GP + '?CATNR=' + id + '&FORMAT=tle')
        .then(text => { one.rec = parseTle(text).get(id) || null; }, () => {})   // error: เก็บชุดเดิมไว้
        .then(() => { one.at = Date.now(); one.p = null; });
      extra.set(id, x);
    }
    if (x && x.p) await x.p;                                         // มีคำขออื่นกำลังถามดวงนี้อยู่ — รอผลเดียวกัน
    if (x && x.rec) tle[id] = [x.rec[1], x.rec[2]]; else miss.push(id);
  }
  return { at: m.at, src: 'CelesTrak', tle, miss };
}

async function starlink() {
  const g = await group('starlink');
  if (!g.pack || g.pack.at !== g.at) g.pack = Object.assign({ at: g.at, src: 'CelesTrak' }, packStarlink(g.map));
  return g.pack;
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method === 'OPTIONS') { res.statusCode = 204; res.end(); return; }
  try {
    const q = new URL(req.url, 'http://x').searchParams;
    let body;
    if (q.get('set') === 'starlink') body = await starlink();
    else {
      const ids = [...new Set(String(q.get('ids') || '').split(',').filter(s => /^\d{1,6}$/.test(s)).map(s => String(+s)))].slice(0, 60);
      if (!ids.length) { res.statusCode = 400; res.end(JSON.stringify({ error: 'ids=<NORAD,…> or set=starlink' })); return; }
      body = await named(ids);
    }
    res.setHeader('Cache-Control', 'public, s-maxage=21600, stale-while-revalidate=43200');
    res.statusCode = 200;
    res.end(JSON.stringify(body));
  } catch (e) {
    // ตอบ 200 เพราะ CDN ของ Vercel ไม่เก็บ 5xx — ถ้าไม่เก็บ ผู้ใช้ทุกคนจะยิงต่อไปถึง CelesTrak
    // หน้าเว็บเห็นว่าไม่มี tle / d ก็ใช้ชุดสำรองที่ฝังไว้เอง
    res.setHeader('Cache-Control', 'public, s-maxage=' + ERROR_CDN_S);
    res.statusCode = 200;
    res.end(JSON.stringify({ error: String(e.message || e), retryAt: pauseUntil > Date.now() ? pauseUntil : null }));
  }
};
module.exports.parseTle = parseTle;
module.exports.packStarlink = packStarlink;
module.exports.epochMs = epochMs;
