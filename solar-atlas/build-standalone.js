/* ══════════════════════════════════════════════════════════════════════
   build-standalone.js — ประกอบ standalone.html จากไฟล์แยก
   วิธีใช้:  node build-standalone.js
   เอา style.css ไปแทน <link> และเอา .js แต่ละไฟล์ไปแทน <script src>
   ตามลำดับเดิม (ไฟล์ปลายทางต้องเทียบเท่า index.html แบบรวมร่าง)
   ══════════════════════════════════════════════════════════════════════ */
'use strict';
const fs = require('fs');
const path = require('path');

const dir = __dirname;
const read = f => fs.readFileSync(path.join(dir, f), 'utf8');

function replaceOnce(hay, re, replacement, what) {
  const m = hay.match(re);
  const n = m ? m.length : 0;
  if (n !== 1) throw new Error(`ต้องพบ "${what}" หนึ่งครั้ง แต่พบ ${n} ครั้ง`);
  return hay.replace(re, () => replacement);
}

let html = read('index.html');

// ตัดบล็อกที่ผูกกับเว็บแม่ออก (เสียง/เมนู) — ไฟล์เดียวจบต้องไม่พึ่งไฟล์อื่นเลย
const siteOnly = /[ \t]*<!-- md:site-only:start[\s\S]*?md:site-only:end -->\r?\n?/g;
const cut = (html.match(siteOnly) || []).length;
html = html.replace(siteOnly, '');

html = replaceOnce(
  html,
  /<link rel="stylesheet" href="style\.css(?:\?[^"]*)?">/g,
  '<style>\n' + read('style.css') + '\n</style>',
  'style.css'
);

for (const f of ['data.js', 'sats.js', 'stars.js', 'constellations.js', 'deep.js', 'exo.js', 'earth-land.js', 'textures.js', 'app.js']) {
  const re = new RegExp(`<script src="${f.replace('.', '\\.')}(?:\\?[^"]*)?"><\\/script>`, 'g');
  html = replaceOnce(html, re, '<script>\n' + read(f) + '\n</script>', f);
}

fs.writeFileSync(path.join(dir, 'standalone.html'), html);
const kb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(0);
console.log(`standalone.html เขียนแล้ว · ${kb} KB · ${html.split('\n').length} บรรทัด · ตัดบล็อกเว็บแม่ ${cut} บล็อก`);
