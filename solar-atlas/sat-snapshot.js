/* sat-snapshot.js — อบข้อมูลวงโคจรสำรองของชั้น "ดาวเทียมรอบโลก"
   หน้าเว็บดึง TLE ล่าสุดผ่าน /api/tle ทุกครั้งที่เปิด ข้อมูลที่อบไว้ใช้เมื่อดึงไม่ได้ (ออฟไลน์ / ไฟล์ standalone)

   ใช้:  node sat-snapshot.js                 ดึงจาก CelesTrak (GROUP=active ~2–3 MB ครั้งเดียว)
         node sat-snapshot.js a.tle b.tle …   ใช้ไฟล์ TLE ที่ดาวน์โหลดไว้แล้ว (เวลาของข้อมูล = เวลาแก้ไขไฟล์ล่าสุด)
   เขียนทับ: บรรทัด `const SAT_TLE = …` ใน sats.js (เฉพาะดวงที่อยู่ใน SATS) และไฟล์ starlink.js ทั้งไฟล์
   ตัวแยก TLE ใช้ตัวเดียวกับ /api/tle (../api/_lib/tle.js) รูปแบบข้อมูลจึงตรงกันเสมอ
   แก้แล้วต้องรัน node build-standalone.js ใหม่ (sats.js ถูกฝังในไฟล์ standalone · starlink.js ไม่ฝัง โหลดตอนเปิดชั้น) */
'use strict';
const fs = require('fs'), path = require('path'), https = require('https');
const api = require(path.join(__dirname, '..', 'api', '_lib', 'tle.js'));

function get(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { timeout: 60000, headers: { 'User-Agent': 'ratthai-kaona solar-atlas snapshot' } }, (res) => {
      if (res.statusCode !== 200) { res.resume(); return reject(new Error('HTTP ' + res.statusCode)); }
      let d = ''; res.setEncoding('utf8'); res.on('data', c => d += c); res.on('end', () => resolve(d));
    }).on('error', reject);
  });
}

(async () => {
  const files = process.argv.slice(2);
  let text = '', at = Date.now();
  if (files.length) {
    at = 0;
    for (const f of files) { text += fs.readFileSync(f, 'utf8') + '\n'; at = Math.max(at, fs.statSync(f).mtimeMs); }
  } else {
    text = await get('https://celestrak.org/NORAD/elements/gp.php?GROUP=active&FORMAT=tle');
  }
  const map = api.parseTle(text);
  console.log('TLE', map.size, 'ดวง · เวลาข้อมูล', new Date(at).toISOString());

  const sf = path.join(__dirname, 'sats.js');
  let src = fs.readFileSync(sf, 'utf8').replace(/\r\n/g, '\n');
  const ids = [...src.matchAll(/norad:\s*(\d+)/g)].map(m => m[1]).concat([...src.matchAll(/CYG\(\d+,\s*(\d+)\)/g)].map(m => m[1]));
  const tle = {}, miss = [];
  for (const id of ids) { const r = map.get(String(+id)); if (r) tle[+id] = [r[1], r[2]]; else miss.push(id); }
  if (miss.length) console.log('⚠ ไม่พบ TLE:', miss.join(', '));
  const line = 'const SAT_TLE = ' + JSON.stringify({ at: Math.round(at), src: 'CelesTrak', tle })
    .replace(/\],"/g, '],\n  "').replace('"tle":{"', '"tle":{\n  "') + ';';
  const re = /^const SAT_TLE = [\s\S]*?\};$/m;
  if (!re.test(src)) throw new Error('ไม่พบบรรทัด SAT_TLE ใน sats.js');
  src = src.replace(re, () => line);
  fs.writeFileSync(sf, src.replace(/\n/g, '\r\n'));
  console.log('sats.js:', Object.keys(tle).length, 'ดวง');

  const pk = api.packStarlink(map);
  const body = Object.assign({ at: Math.round(at), src: 'CelesTrak' }, pk);
  fs.writeFileSync(path.join(__dirname, 'starlink.js'),
    '/* starlink.js — วงโคจรดาวเทียม Starlink ทุกดวง (CelesTrak) สำหรับชั้น "ฝูงดาวเทียมสตาร์ลิงก์" — สร้างด้วย node sat-snapshot.js อย่าแก้มือ\r\n' +
    '   d = base64 ของ Float32 ดวงละ 6 ค่า: [นาทีจาก ref ถึง epoch, ความเอียง, RAAN, ω+M (เรเดียน), การเคลื่อนที่เฉลี่ย (rad/นาที), B*] — รูปแบบเดียวกับ /api/tle?set=starlink */\r\n' +
    'window.STARLINK = ' + JSON.stringify(body) + ';\r\n');
  console.log('starlink.js:', pk.n, 'ดวง ·', (pk.d.length / 1024).toFixed(0), 'KB');
})().catch(e => { console.error(e.message || e); process.exit(1); });
