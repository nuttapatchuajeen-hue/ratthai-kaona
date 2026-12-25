// static file server for the รวมงานเว็บ md site (root = parent folder, so ../js etc. work)
const http = require('http');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const PORT = 4599;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.gif': 'image/gif', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };

// ห้ามส่งไฟล์/โฟลเดอร์ที่ชื่อขึ้นต้นด้วยจุด (.env.local มีรหัสฐานข้อมูล · .git …) และทุกอย่างที่อยู่นอก ROOT
// ต้องเทียบจากชื่อจริงบนดิสก์ ไม่ใช่จาก URL เพราะ Windows เปิดไฟล์เดียวกันด้วยชื่อย่อได้ (ENV~1.LOC = .env.local)
const REAL_ROOT = fs.realpathSync.native(ROOT);
const isPrivate = fp => {
  let real;
  try { real = fs.realpathSync.native(fp); } catch (e) { return true; }
  const rel = path.relative(REAL_ROOT, real);
  return path.isAbsolute(rel) || rel.split(path.sep).some(name => name.startsWith('.'));
};
const onRequest = (req, res) => {
  let rel = decodeURIComponent(req.url.split('?')[0]);
  if (rel === '/' || rel === '') { res.writeHead(302, { Location: '/election/' }); res.end(); return; }
  if (rel.endsWith('/')) rel += 'index.html';
  const fp = path.normalize(path.join(ROOT, rel));
  if (!fp.startsWith(path.normalize(ROOT))) { res.writeHead(403); res.end('forbidden'); return; }
  if (isPrivate(fp)) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('not found: ' + rel); return; }
  fs.readFile(fp, (e, buf) => {
    if (e) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('not found: ' + rel); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(fp).toLowerCase()] || 'application/octet-stream' });
    res.end(buf);
  });
};
// รับเฉพาะคอมเครื่องนี้ เครื่องอื่นใน Wi-Fi เดียวกันเปิดไม่ได้ · เปิดทั้ง 127.0.0.1 และ ::1 เพราะ localhost บน Windows ชี้ได้ทั้งคู่
http.createServer(onRequest).listen(PORT, '127.0.0.1', () => console.log('serving รวมงานเว็บ md/ on http://localhost:' + PORT + ' (/ → election/)'));
http.createServer(onRequest)
  .on('error', e => { if (e.code !== 'EADDRNOTAVAIL' && e.code !== 'EAFNOSUPPORT') throw e; }) // เครื่องที่ปิด IPv6 ใช้แค่ 127.0.0.1
  .listen(PORT, '::1');
