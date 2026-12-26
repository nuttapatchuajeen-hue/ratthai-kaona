/**
 * /api/ships — ปิดแล้ว ตอบทันทีว่าบริการต้นทางหยุดให้ข้อมูล
 *
 * เดิมส่งตำแหน่งเรือจริง (AIS) จาก aisstream.io ให้ชั้น "ท่าเรือ 3 มิติ" (stats/bkk-port3d.js) · aisstream.io หยุดส่งข้อมูล 31 ธ.ค. 2569
 * หน้าเว็บรุ่นใหม่ไม่เรียก API นี้แล้ว — เรือในฉากเป็นเรือจำลอง และเปิดแผนที่เรือจริงของ VesselFinder แยกต่างหาก
 *
 * ที่ยังต้องตอบ เพราะหน้าเว็บรุ่นเก่า (เว็บหลักบน Netlify ที่ยังไม่ได้ deploy ใหม่ และแท็บที่เปิดค้างไว้) เรียกอยู่ทุก 20 วินาที
 * และเอาข้อความใน error ไปแสดงให้ผู้ชมเห็นตรง ๆ
 * ⚠ ห้ามตอบ ok: true ที่มีเรือ 0 ลำ หรือ "no-key" — หน้ารุ่นเก่าจะขึ้นว่า "ตำแหน่งเรือจริงแบบสด" หรือชวนไปสมัครคีย์ ซึ่งไม่จริงแล้ว
 *
 * โค้ดเดิม: git show d37bbce:api/_lib/ships.js
 */
module.exports = (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=86400');
  res.statusCode = 200;
  res.end(JSON.stringify({ ok: false, error: 'aisstream.io service ends 31 Dec 2026' }));
};
