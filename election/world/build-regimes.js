/* ============================================================================
   election/world/build-regimes.js
   สร้างแผนที่รายจังหวัด/รัฐของประเทศ "พรรคเดียว / ทหารคุมอำนาจ" → world/geo/<รหัส>.js
   ใช้:  node build-regimes.js <โฟลเดอร์ไฟล์ต้นทาง> [รหัสประเทศ ...]      ไม่ใส่รหัส = สร้างทุกประเทศ
   ตัวอย่าง:  node build-regimes.js C:/src9 kp cu er

   ไฟล์ต้นทาง (ตั้งชื่อตามนี้ในโฟลเดอร์):
     CHN.geojson   geoBoundaries gbOpen CHN ADM1 simplified  (Public Domain · Wikimedia Commons)
     VNM.geojson   geoBoundaries gbOpen VNM ADM1 simplified  (Public Domain · Wikipedia · เขตปี 2008 → รวมเป็น 34 หน่วยที่นี่)
     LAO.geojson   geoBoundaries gbOpen LAO ADM1 simplified  (ODbL 1.0 · © OpenStreetMap contributors)
     mmr.topo.json github.com/markmarkoh/datamaps src/js/data (Natural Earth · Public Domain)
     MMR2.geojson  geoBoundaries gbOpen MMR ADM2 simplified  (CC BY 4.0 · Myanmar Analytics Project) — ใช้เฉพาะเนปยีดอ
     prk_admin2 · cub_admin1 · eri_admin1 · sdn_admin1 · mli_admin1 · bfa_admin1 · ner_admin1 · gnb_admin1 (.geojson)
                   OCHA COD-AB จาก data.humdata.org ชุด <iso>_admin_boundaries.geojson.zip  (CC BY-IGO)
     MDG2.geojson  geoBoundaries gbOpen MDG ADM2 simplified  (CC BY 3.0 IGO · BNGRC / OCHA ROSA)
   ⚠ อย่าใช้ MMR ADM1/ADM2 simplified ทั้งไฟล์: เขตพะโคกลืนรัฐกะเหรี่ยงกับกะยา และเขตสะกายกลืนรัฐชิน

   เส้นเขตแดนยึดพื้นที่ที่ปกครองอยู่จริงแบบเดียวกับแผนที่โลกของเว็บ (Natural Earth):
     - ไฟล์จีนรวมอรุณาจัลประเทศไว้ในทิเบต → เปลี่ยนช่วงนั้นเป็นเส้นเดียวกับ geo/in.js
     - ไต้หวันมีแผนที่ของตัวเองแล้ว (geo/tw.js) จึงไม่อยู่ใน cn.js รวมถึงเกาะจินเหมินที่ไฟล์จีนใส่ไว้ในฝูเจี้ยน
     - หมู่เกาะพิพาทในทะเลจีนใต้ไม่วาดทั้งในแผนที่จีนและเวียดนาม (หลายประเทศอ้างสิทธิ์ซ้อนกัน)
     - สามเหลี่ยมฮะลาอิบไม่อยู่ใน sd.js (อียิปต์ปกครองอยู่จริง) ส่วนอับเยวาดเป็นพื้นที่พิพาทแยกจาก 18 รัฐ
   ========================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');

const SRC = process.argv[2];
if (!SRC) { console.error('ใช้: node build-regimes.js <โฟลเดอร์ไฟล์ต้นทาง>'); process.exit(1); }
const OUT = path.join(__dirname, 'geo');
const readJSON = f => JSON.parse(fs.readFileSync(path.join(SRC, f), 'utf8'));

/* ---- พิกัดเดียวกับแผนที่โลก ---- */
global.window = {};
eval(fs.readFileSync(path.join(__dirname, 'world-geo.js'), 'utf8'));
eval(fs.readFileSync(path.join(OUT, 'in.js'), 'utf8'));
const { K, OX, OY } = window.EWORLD_GEO.proj;
const D = Math.PI / 180;
const project = ([lo, la]) => [lo * K + OX, -Math.log(Math.tan(Math.PI / 4 + la * D / 2)) / D * K + OY];
const unproject = ([x, y]) => [(x - OX) / K, (2 * Math.atan(Math.exp((OY - y) / K * D)) - Math.PI / 2) / D];

/* ---- เครื่องมือรูปทรง ---- */
const polysOf = g => g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
const signed = r => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return a / 2; };
const open = r => (r.length > 1 && r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1]) ? r.slice(0, -1) : r.slice();
const key = p => p[0].toFixed(6) + ',' + p[1].toFixed(6);
const km2 = r => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * D * Math.sin(r[i][1] * D) - r[i][0] * D * Math.sin(r[j][1] * D); return a / 2 * 6371.0088 ** 2; };
const inRing = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [d, e] = r[j]; if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
function nearOnRing(p, r) {
  let best = Infinity, q = null;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [x1, y1] = r[j], [x2, y2] = r[i], dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy;
    const t = L ? Math.max(0, Math.min(1, ((p[0] - x1) * dx + (p[1] - y1) * dy) / L)) : 0;
    const c = [x1 + t * dx, y1 + t * dy], d = Math.hypot(p[0] - c[0], p[1] - c[1]);
    if (d < best) { best = d; q = c; }
  }
  return { d: best, q };
}

/* วงนอกทวนเข็ม วงในตามเข็ม → ขอบร่วมของเพื่อนบ้านจะสวนทิศกันเสมอ */
function ringsOf(geoms) {
  const out = [];
  geoms.forEach(g => polysOf(g).forEach(poly => poly.forEach((r, i) => {
    let o = open(r);
    if (o.length < 3) return;
    if ((signed(o) > 0) !== (i === 0)) o = o.reverse();
    out.push(o);
  })));
  return out;
}

/* รวมหลายเขตเป็นเขตเดียว: ตัดขอบที่ใช้ร่วมกันทิ้ง แล้วร้อยขอบที่เหลือเป็นวง */
function dissolve(rings) {
  const edges = new Map(), pt = new Map();
  rings.forEach(r => r.forEach((p, i) => {
    const q = r[(i + 1) % r.length], a = key(p), b = key(q);
    pt.set(a, p); pt.set(b, q);
    if (a === b) return;
    if (edges.has(b + '|' + a)) edges.delete(b + '|' + a); else edges.set(a + '|' + b, 1);
  }));
  const next = new Map();
  for (const e of edges.keys()) { const [a, b] = e.split('|'); (next.get(a) || next.set(a, []).get(a)).push(b); }
  const out = [];
  while (next.size) {
    const s = next.keys().next().value; let cur = s; const ring = [];
    do {
      const n = next.get(cur);
      if (!n) throw new Error('ขอบไม่ปิดวงที่ ' + cur);
      ring.push(pt.get(cur));
      const b = n.pop(); if (!n.length) next.delete(cur);
      cur = b;
    } while (cur !== s);
    if (ring.length >= 3) out.push(ring);
  }
  return out;
}

function rdp(pts, eps) {
  if (pts.length <= 2 || eps <= 0) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const st = [[0, pts.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(), [x1, y1] = pts[a], [x2, y2] = pts[b], dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy;
    let m = 0, k = -1;
    for (let i = a + 1; i < b; i++) {
      const t = L ? Math.max(0, Math.min(1, ((pts[i][0] - x1) * dx + (pts[i][1] - y1) * dy) / L)) : 0;
      const d = (pts[i][0] - x1 - t * dx) ** 2 + (pts[i][1] - y1 - t * dy) ** 2;
      if (d > m) { m = d; k = i; }
    }
    if (m > eps * eps) { keep[k] = 1; st.push([a, k], [k, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

/* ลดจุดแบบขอบร่วมตรงกัน: ตัดวงที่จุดบรรจบ 3 เขต แล้วลดจุดทีละช่วงในทิศเดียวกันทั้งสองฝั่ง
   (ลดจุดแยกทีละเขตจะเกิดช่องว่างระหว่างเขต ซึ่งเห็นชัดเมื่อทั้งประเทศใช้โทนสีเดียว) */
function simplifyShared(groups, eps) {
  const nb = new Map();
  const link = (a, b) => (nb.get(a) || nb.set(a, new Set()).get(a)).add(b);
  groups.forEach(g => g.rings.forEach(r => r.forEach((p, i) => { const a = key(p), b = key(r[(i + 1) % r.length]); link(a, b); link(b, a); })));
  const isNode = p => nb.get(key(p)).size > 2;
  const cache = new Map();
  const arc = pts => {
    const a = key(pts[0]), b = key(pts[pts.length - 1]), a2 = key(pts[1]), b2 = key(pts[pts.length - 2]);
    const fwd = a !== b ? a < b : a2 <= b2;
    const c = fwd ? pts : pts.slice().reverse();
    const id = c.map(key).join(';');
    if (!cache.has(id)) {
      let s = rdp(c, eps);
      if (a === b && s.length < 5) s = rdp(c, eps / 4);        // เกาะเล็ก: กันยุบเป็นเส้น
      cache.set(id, s);
    }
    const s = cache.get(id);
    return fwd ? s : s.slice().reverse();
  };
  groups.forEach(g => {
    g.rings = g.rings.map(r => {
      let cut = r.findIndex(isNode);
      if (cut < 0) { cut = 0; r.forEach((p, i) => { if (key(p) < key(r[cut])) cut = i; }); }
      const ring = r.slice(cut).concat(r.slice(0, cut), [r[cut]]);
      const out = []; let from = 0;
      for (let i = 1; i < ring.length; i++) {
        if (i === ring.length - 1 || isNode(ring[i])) { out.push(...arc(ring.slice(from, i + 1)).slice(0, -1)); from = i; }
      }
      return out;
    }).filter(r => r.length >= 3);
  });
}

/* จุดวางชื่อ: จุดที่ห่างขอบที่สุดในวงใหญ่สุด (จุดศูนย์ถ่วงของมณฑลรูปโค้งอย่างกานซู่ตกนอกเขต) */
function labelPoint(rings, avoid) {
  const big = rings.slice().sort((a, b) => Math.abs(signed(b)) - Math.abs(signed(a)))[0];
  const xs = big.map(p => p[0]), ys = big.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  let best = null, bd = -1;
  const test = (x, y) => {
    if (!inRing(x, y, big) || (avoid && inRing(x, y, avoid))) return;
    // ชื่อเป็นแนวนอน → ให้น้ำหนักที่ว่างด้านข้างมากกว่าด้านบน-ล่าง
    const sq = big.map(p => [p[0] * 0.72, p[1]]);
    let d = nearOnRing([x * 0.72, y], sq).d;
    if (avoid) d = Math.min(d, nearOnRing([x * 0.72, y], avoid.map(p => [p[0] * 0.72, p[1]])).d);
    if (d > bd) { bd = d; best = [x, y]; }
  };
  const N = 22; let sx = (x1 - x0) / N, sy = (y1 - y0) / N;
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) test(x0 + i * sx, y0 + j * sy);
  for (let k = 0; k < 4; k++) { const [cx, cy] = best; sx /= 2.5; sy /= 2.5; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) test(cx + i * sx, cy + j * sy); }
  return best.map(Math.round);
}

const f1 = n => { const v = Math.round(n * 10) / 10; return Object.is(v, -0) ? '0' : String(v); };

function write(code, titleTh, groups, opt) {
  const real = opt.km2 || {};
  const before = Object.fromEntries(groups.map(g => [g.id, g.rings.reduce((s, r) => s + km2(r), 0)]));
  groups.forEach(g => { g.rings = g.rings.map(r => r.map(project).reverse()); });   // แกน y กลับหัว → กลับทิศวงให้วงนอกยังทวนเข็ม
  simplifyShared(groups, opt.eps);
  const bbox = [Infinity, Infinity, -Infinity, -Infinity];
  const regions = groups.map(g => {
    const main = Math.max(...g.rings.map(r => Math.abs(signed(r))));
    const rings = g.rings.filter(r => Math.abs(signed(r)) >= Math.min(opt.minArea, main));
    const bb = [Infinity, Infinity, -Infinity, -Infinity];
    rings.forEach(r => r.forEach(([x, y]) => { bb[0] = Math.min(bb[0], x); bb[1] = Math.min(bb[1], y); bb[2] = Math.max(bb[2], x); bb[3] = Math.max(bb[3], y); }));
    [0, 1].forEach(i => { bbox[i] = Math.min(bbox[i], bb[i]); bbox[i + 2] = Math.max(bbox[i + 2], bb[i + 2]); });
    const avoid = opt.avoid && opt.avoid[g.id] && groups.find(x => x.id === opt.avoid[g.id]).rings[0];
    const o = { id: g.id, en: g.en, th: g.th, local: g.local, kind: g.kind };
    if (g.noteTh) { o.noteTh = g.noteTh; o.noteEn = g.noteEn; }
    o.d = rings.map(r => 'M' + r.map(p => f1(p[0]) + ',' + f1(p[1])).join('L') + 'Z').join('');
    o.c = labelPoint(rings, avoid);
    o.bb = bb.map(Math.round);
    o.a = Math.round(Math.abs(rings.reduce((s, r) => s + signed(r), 0)));
    return o;
  });
  const obj = { code, bbox: bbox.map(Math.round), regions };
  const js = `/* world/geo/${code}.js — ${titleTh}\n   ที่มาเส้นเขต: ${opt.credit}\n   สร้างด้วย world/build-regimes.js (อย่าแก้มือ) */\n` +
    `window.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.${code}=${JSON.stringify(obj)};\n`;
  fs.writeFileSync(path.join(OUT, code + '.js'), js, 'utf8');
  const tot = Object.values(before).reduce((a, b) => a + b, 0);
  console.log(`${code}: ${regions.length} หน่วย · ${(js.length / 1024).toFixed(1)} KB · bbox ${JSON.stringify(obj.bbox)} · รวม ${Math.round(tot).toLocaleString()} ตร.กม.`);
  Object.entries(real).forEach(([id, a]) => {
    const off = (before[id] / a - 1) * 100;
    console.log(`   ${id} ${Math.round(before[id]).toLocaleString()} เทียบจริง ${a.toLocaleString()} (${off > 0 ? '+' : ''}${off.toFixed(1)}%)`);
  });
}

/* ============================================================================ จีน (33 = 22 มณฑล + 5 เขตปกครองตนเอง + 4 นคร + 2 เขตบริหารพิเศษ) */
function buildChina() {
  const M = {
    'Beijing Municipality': ['BJ', 'ปักกิ่ง', 'Beijing', '北京', 'muni'],
    'Tianjin Municipality': ['TJ', 'เทียนจิน', 'Tianjin', '天津', 'muni'],
    'Shanghai Municipality': ['SH', 'เซี่ยงไฮ้', 'Shanghai', '上海', 'muni'],
    'Chongqing Municipality': ['CQ', 'ฉงชิ่ง', 'Chongqing', '重庆', 'muni'],
    'Hebei Province': ['HE', 'เหอเป่ย์', 'Hebei', '河北', 'prov'],
    'Shanxi Province': ['SX', 'ซานซี', 'Shanxi', '山西', 'prov'],
    'Liaoning Province': ['LN', 'เหลียวหนิง', 'Liaoning', '辽宁', 'prov'],
    'Jilin Province': ['JL', 'จี๋หลิน', 'Jilin', '吉林', 'prov'],
    'Heilongjiang Province': ['HL', 'เฮยหลงเจียง', 'Heilongjiang', '黑龙江', 'prov'],
    'Jiangsu Province': ['JS', 'เจียงซู', 'Jiangsu', '江苏', 'prov'],
    'Zhejiang Province': ['ZJ', 'เจ้อเจียง', 'Zhejiang', '浙江', 'prov'],
    'Anhui Province': ['AH', 'อันฮุย', 'Anhui', '安徽', 'prov'],
    'Fujian Province': ['FJ', 'ฝูเจี้ยน', 'Fujian', '福建', 'prov'],
    'Jiangxi Province': ['JX', 'เจียงซี', 'Jiangxi', '江西', 'prov'],
    'Shandong Province': ['SD', 'ซานตง', 'Shandong', '山东', 'prov'],
    'Henan Province': ['HA', 'เหอหนาน', 'Henan', '河南', 'prov'],
    'Hubei Province': ['HB', 'หูเป่ย์', 'Hubei', '湖北', 'prov'],
    'Hunan Province': ['HN', 'หูหนาน', 'Hunan', '湖南', 'prov'],
    'Guangzhou Province': ['GD', 'กวางตุ้ง', 'Guangdong', '广东', 'prov'],      // ไฟล์ต้นทางสะกดชื่อผิดเป็น Guangzhou
    'Hainan Province': ['HI', 'ไหหลำ', 'Hainan', '海南', 'prov'],
    'Sichuan Province': ['SC', 'เสฉวน', 'Sichuan', '四川', 'prov'],
    'Guizhou Province': ['GZ', 'กุ้ยโจว', 'Guizhou', '贵州', 'prov'],
    'Yunnan Province': ['YN', 'ยูนนาน', 'Yunnan', '云南', 'prov'],
    'Shaanxi Province': ['SN', 'ส่านซี', 'Shaanxi', '陕西', 'prov'],
    'Gansu Province': ['GS', 'กานซู่', 'Gansu', '甘肃', 'prov'],
    'Qinghai Province': ['QH', 'ชิงไห่', 'Qinghai', '青海', 'prov'],
    'Inner Mongolia Autonomous Region': ['NM', 'มองโกเลียใน', 'Inner Mongolia', '内蒙古', 'ar'],
    'Guangxi Zhuang Autonomous Region': ['GX', 'กว่างซี', 'Guangxi', '广西', 'ar'],
    'Tibet Autonomous Region': ['XZ', 'ทิเบต', 'Tibet', '西藏', 'ar'],
    'Ningxia Ningxia Hui Autonomous Region': ['NX', 'หนิงเซี่ย', 'Ningxia', '宁夏', 'ar'],
    'Xinjiang Uyghur Autonomous Region': ['XJ', 'ซินเจียง', 'Xinjiang', '新疆', 'ar'],
    'Hong Kong Special Administrative Region': ['HK', 'ฮ่องกง', 'Hong Kong', '香港', 'sar'],
    'Macau Special Administrative Region': ['MO', 'มาเก๊า', 'Macau', '澳门', 'sar']
  };
  const SAR = {
    HK: ['หัวหน้าคณะผู้บริหารมาจากคณะกรรมการเลือกตั้ง 1,500 คน · สภานิติบัญญัติ 90 ที่นั่ง เลือกตั้งโดยตรง 20 ที่นั่ง',
      'The Chief Executive is picked by a 1,500-member Election Committee. The Legislative Council has 90 seats, 20 of them directly elected.'],
    MO: ['หัวหน้าคณะผู้บริหารมาจากคณะกรรมการเลือกตั้ง 400 คน · สภานิติบัญญัติ 33 ที่นั่ง เลือกตั้งโดยตรง 14 ที่นั่ง',
      'The Chief Executive is picked by a 400-member Election Committee. The Legislative Assembly has 33 seats, 14 of them directly elected.']
  };
  const groups = [];
  readJSON('CHN.geojson').features.forEach(f => {
    const n = f.properties.shapeName.trim();
    if (n === 'Taiwan Province') return;
    if (!M[n]) throw new Error('ไม่รู้จัก ' + n);
    const [id, th, en, local, kind] = M[n];
    const g = { id, th, en, local, kind, rings: ringsOf([f.geometry]) };
    if (SAR[id]) [g.noteTh, g.noteEn] = SAR[id];
    groups.push(g);
  });
  const ORDER = ['muni', 'prov', 'ar', 'sar'];
  groups.sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || a.en.localeCompare(b.en));
  // จินเหมินอยู่ใต้การปกครองของไต้หวัน (วาดแล้วใน geo/tw.js)
  const FJ = groups.find(g => g.id === 'FJ'), nFJ = FJ.rings.length;
  FJ.rings = FJ.rings.filter(r => !r.every(p => p[0] > 118.2 && p[0] < 118.55 && p[1] > 24.3 && p[1] < 24.55));
  if (FJ.rings.length !== nFJ - 1) throw new Error('หาเกาะจินเหมินในฝูเจี้ยนไม่เจอ');
  // ทิเบต: ช่วงอรุณาจัลประเทศ ใช้เส้นเดียวกับแผนที่อินเดียของเว็บ
  const near = (r, p) => r.reduce((b, q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return d < b[0] ? [d, i] : b; }, [Infinity, -1])[1];
  const ap = window.EWORLD_COUNTRY_GEO.in.regions.find(r => r.en === 'Arunachal Pradesh').d.replace(/^M|Z$/g, '').split('L').map(s => unproject(s.split(',').map(Number)));
  const W = [91.55, 27.84], E = [97.38, 28.22];                       // จุดบรรจบกับภูฏาน / เมียนมา
  const aE = near(ap, E), aW = near(ap, W);
  const north = ap.slice(aE, aW + 1).reverse();                         // ตะวันตก → ตะวันออก
  if (north.length < 40 || Math.max(...north.map(p => p[1])) < 29) throw new Error('หาเส้นเหนือของอรุณาจัลไม่เจอ');
  const T = groups.find(g => g.id === 'XZ');
  let r = T.rings[0];
  const tW = near(r, W), tE = near(r, E);
  r = r.slice(tW).concat(r.slice(0, tW));                               // เริ่มที่จุดตะวันตก
  const k = (tE - tW + r.length) % r.length;
  const mid = r.slice(1, k), south = mid.reduce((s, p) => s + p[1], 0) / mid.length < 28.6;
  T.rings[0] = south ? [r[0], ...north, ...r.slice(k)] : [...r.slice(0, k + 1), ...north.slice().reverse()];
  write('cn', 'แผนที่ 33 มณฑล/เขต จีน', groups, {
    eps: 0.6, minArea: 6, credit: 'geoBoundaries (Public Domain) · ช่วงอรุณาจัลประเทศใช้เส้นเดียวกับ geo/in.js',
    km2: { XZ: 1140000, XJ: 1664900, SC: 486000, GD: 179700, HI: 35400, BJ: 16411 }
  });
}

/* ============================================================================ เวียดนาม (34 หน่วยหลังควบรวม 1 ก.ค. 2025) */
function buildVietnam() {
  const OLD = {
    'Hà Giang': 'ห่าซาง', 'Yên Bái': 'เอียนบ๊าย', 'Bắc Kạn': 'บั๊กกั่น', 'Vĩnh Phúc': 'หวิญฟุก', 'Hòa Bình': 'ฮหว่าบิ่ญ', 'Bắc Giang': 'บั๊กซาง',
    'Thái Bình': 'ท้ายบิ่ญ', 'Hải Dương': 'หายเซือง', 'Hà Nam': 'ห่านาม', 'Nam Định': 'นามดิ่ญ', 'Quảng Bình': 'กว๋างบิ่ญ', 'Quảng Nam': 'กว๋างนาม',
    'Kon Tum': 'กอนตูม', 'Bình Định': 'บิ่ญดิ่ญ', 'Phú Yên': 'ฟู้เอียน', 'Ninh Thuận': 'นิญถ่วน', 'Đắk Nông': 'ดั๊กนง', 'Bình Thuận': 'บิ่ญถ่วน',
    'Bình Phước': 'บิ่ญเฟื้อก', 'Bình Dương': 'บิ่ญเซือง', 'Bà Rịa–Vũng Tàu': 'บ่าเสียะ-หวุงเต่า', 'Long An': 'ล็องอาน', 'Tiền Giang': 'เตี่ยนซาง',
    'Kiên Giang': 'เกียนซาง', 'Bến Tre': 'เบ๊นแจ', 'Trà Vinh': 'จ่าวิญ', 'Sóc Trăng': 'ซ้อกจัง', 'Hậu Giang': 'เหิ่วซาง', 'Bạc Liêu': 'บักเลียว'
  };
  // [id, ไทย, ชื่อทางการ, ชนิด, จังหวัดเดิมที่รวมเข้ามา, ชื่อในไฟล์ต้นทางถ้าต่างกัน]
  const U = [
    ['HN', 'ฮานอย', 'Hà Nội', 'city', []], ['HP', 'ไฮฟอง', 'Hải Phòng', 'city', ['Hải Dương']],
    ['HUE', 'เว้', 'Huế', 'city', [], 'Thừa Thiên Huế'], ['DN', 'ดานัง', 'Đà Nẵng', 'city', ['Quảng Nam']],
    ['HCM', 'นครโฮจิมินห์', 'Hồ Chí Minh City', 'city', ['Bình Dương', 'Bà Rịa–Vũng Tàu'], 'Ho Chi Minh'],
    ['CT', 'เกิ่นเทอ', 'Cần Thơ', 'city', ['Sóc Trăng', 'Hậu Giang']], ['DNA', 'ด่งนาย', 'Đồng Nai', 'city', ['Bình Phước']],
    ['QN', 'กว๋างนิญ', 'Quảng Ninh', 'city', []], ['BN', 'บั๊กนิญ', 'Bắc Ninh', 'city', ['Bắc Giang']],
    ['TQ', 'เตวียนกวาง', 'Tuyên Quang', 'prov', ['Hà Giang']], ['CB', 'กาวบั่ง', 'Cao Bằng', 'prov', []], ['LCH', 'ลายเจิว', 'Lai Châu', 'prov', []],
    ['LCA', 'หล่าวกาย', 'Lào Cai', 'prov', ['Yên Bái']], ['TN', 'ท้ายเงวียน', 'Thái Nguyên', 'prov', ['Bắc Kạn']], ['DB', 'เดี่ยนเบียน', 'Điện Biên', 'prov', []],
    ['LS', 'หลั่งเซิน', 'Lạng Sơn', 'prov', []], ['SL', 'เซินลา', 'Sơn La', 'prov', []], ['PT', 'ฟู้เถาะ', 'Phú Thọ', 'prov', ['Vĩnh Phúc', 'Hòa Bình']],
    ['HY', 'ฮึงเอียน', 'Hưng Yên', 'prov', ['Thái Bình']], ['NB', 'นิญบิ่ญ', 'Ninh Bình', 'prov', ['Hà Nam', 'Nam Định']], ['TH', 'ทัญฮว้า', 'Thanh Hóa', 'prov', []],
    ['NA', 'เหงะอาน', 'Nghệ An', 'prov', []], ['HT', 'ห่าติ๋ญ', 'Hà Tĩnh', 'prov', []], ['QT', 'กว๋างจิ', 'Quảng Trị', 'prov', ['Quảng Bình']],
    ['QNG', 'กว๋างหงาย', 'Quảng Ngãi', 'prov', ['Kon Tum']], ['GL', 'ซาลาย', 'Gia Lai', 'prov', ['Bình Định']], ['DL', 'ดั๊กลัก', 'Đắk Lắk', 'prov', ['Phú Yên']],
    ['KH', 'คั้ญฮหว่า', 'Khánh Hòa', 'prov', ['Ninh Thuận']], ['LD', 'เลิมด่ง', 'Lâm Đồng', 'prov', ['Đắk Nông', 'Bình Thuận']], ['TNI', 'เต็ยนิญ', 'Tây Ninh', 'prov', ['Long An']],
    ['DT', 'ด่งท้าป', 'Đồng Tháp', 'prov', ['Tiền Giang']], ['AG', 'อานซาง', 'An Giang', 'prov', ['Kiên Giang']],
    ['VL', 'หวิญล็อง', 'Vĩnh Long', 'prov', ['Bến Tre', 'Trà Vinh']], ['CM', 'ก่าเมา', 'Cà Mau', 'prov', ['Bạc Liêu']]
  ];
  // เมืองที่เพิ่งยกฐานะ (วันที่มีผล)
  const UP = {
    HUE: ['ยกฐานะจากจังหวัดเถื่อเทียน-เว้ เมื่อ 1 ม.ค. 2025', 'Upgraded from Thừa Thiên Huế province on 1 Jan 2025'],
    DNA: ['ยกฐานะเป็นนครเมื่อ 30 เม.ย. 2026', 'Became a centrally run city on 30 Apr 2026'],
    QN: ['ยกฐานะเป็นนครเมื่อ 1 ก.ย. 2026', 'Became a centrally run city on 1 Sep 2026'],
    BN: ['ยกฐานะเป็นนครเมื่อ 20 ก.ย. 2026', 'Became a centrally run city on 20 Sep 2026']
  };
  const src = {};
  readJSON('VNM.geojson').features.forEach(f => { src[f.properties.shapeName.trim().normalize('NFC')] = f.geometry; });
  const used = new Set();
  const take = n => { const k = n.normalize('NFC'); if (!src[k]) throw new Error('ไม่พบ ' + n); if (used.has(k)) throw new Error('ใช้ซ้ำ ' + n); used.add(k); return src[k]; };
  const groups = U.map(([id, th, en, kind, old, from]) => {
    const geoms = [take(from || en), ...old.map(take)];
    if (old.includes('Bà Rịa–Vũng Tàu')) geoms.push(take('Côn Đảo'));
    const nTh = [], nEn = [];
    if (old.length) {
      nTh.push(`รวม${old.map(o => OLD[o]).join('และ')}เข้ามา เมื่อ 1 ก.ค. 2025`);
      nEn.push(`Absorbed ${old.join(' and ')} on 1 Jul 2025`);
    }
    if (UP[id]) { nTh.push(UP[id][0]); nEn.push(UP[id][1]); }
    return { id, th, en, local: en, kind, noteTh: nTh.join(' · '), noteEn: nEn.join(' · '), rings: dissolve(ringsOf(geoms)).filter(r => r[0][0] < 110.5) };   // ตะวันออกของ 110.5° = หมู่เกาะพิพาท
  });
  const left = Object.keys(src).filter(k => !used.has(k));
  if (left.length || groups.length !== 34) throw new Error('จังหวัดไม่ครบ: ' + left.join());
  write('vn', 'แผนที่ 34 จังหวัด/นคร เวียดนาม (หลังควบรวมปี 2025)', groups, {
    eps: 0.45, minArea: 2, credit: 'geoBoundaries (Public Domain) · รวมเขตเดิมเป็น 34 หน่วยตามมติ 202/2025/QH15',
    km2: { LD: 24233, GL: 21577, HCM: 6773, DN: 11860, CT: 6361, AG: 9889 }
  });
}

/* ============================================================================ ลาว (17 แขวง + นครหลวง) */
function buildLaos() {
  const M = {
    'Phongsaly': ['PH', 'พงสาลี', 'Phongsaly', 'ຜົ້ງສາລີ'], 'Luang Namtha': ['LM', 'หลวงน้ำทา', 'Luang Namtha', 'ຫຼວງນ້ຳທາ'],
    'Oudomxay': ['OU', 'อุดมไซ', 'Oudomxay', 'ອຸດົມໄຊ'], 'Bokeo': ['BK', 'บ่อแก้ว', 'Bokeo', 'ບໍ່ແກ້ວ'],
    'Luang Prabang': ['LP', 'หลวงพระบาง', 'Luang Prabang', 'ຫຼວງພະບາງ'], 'Houaphan': ['HO', 'หัวพัน', 'Houaphanh', 'ຫົວພັນ'],
    'Xaignabouli': ['XA', 'ไซยะบุลี', 'Xayaboury', 'ໄຊຍະບູລີ'], 'Xiangkhouang': ['XI', 'เชียงขวาง', 'Xiengkhouang', 'ຊຽງຂວາງ'],
    'Vientiane': ['VI', 'แขวงเวียงจันทน์', 'Vientiane Province', 'ວຽງຈັນ'], 'Vientiane Capital': ['VT', 'นครหลวงเวียงจันทน์', 'Vientiane Capital', 'ນະຄອນຫຼວງວຽງຈັນ'],
    'Xaisomboun': ['XN', 'ไซสมบูน', 'Xaysomboun', 'ໄຊສົມບູນ'], 'Bolikhamsai': ['BL', 'บอลิคำไซ', 'Bolikhamxay', 'ບໍລິຄຳໄຊ'],
    'Khammouane': ['KH', 'คำม่วน', 'Khammouane', 'ຄຳມ່ວນ'], 'Savannakhet': ['SV', 'สะหวันนะเขต', 'Savannakhet', 'ສະຫວັນນະເຂດ'],
    'Salavan': ['SL', 'สาละวัน', 'Salavan', 'ສາລະວັນ'], 'Xekong': ['XE', 'เซกอง', 'Sekong', 'ເຊກອງ'],
    'Champasak': ['CH', 'จำปาสัก', 'Champasak', 'ຈຳປາສັກ'], 'Attapeu': ['AT', 'อัตตะปือ', 'Attapeu', 'ອັດຕະປື']
  };
  const by = {};
  readJSON('LAO.geojson').features.forEach(f => { by[f.properties.shapeName.trim()] = f.geometry; });
  const groups = Object.entries(M).map(([n, [id, th, en, local]]) => {
    if (!by[n]) throw new Error('ไม่พบ ' + n);
    return { id, th, en, local, kind: id === 'VT' ? 'cap' : 'prov', rings: ringsOf([by[n]]) };
  });
  if (groups.length !== Object.keys(by).length) throw new Error('แขวงไม่ครบ');
  write('la', 'แผนที่ 17 แขวง + นครหลวงเวียงจันทน์ ลาว', groups, {
    eps: 0.5, minArea: 2, credit: 'geoBoundaries · © OpenStreetMap contributors (ODbL 1.0)',
    km2: { SV: 21774, LP: 16875, VT: 3920, CH: 15415 }
  });
}

/* ============================================================================ เมียนมา (7 รัฐ + 7 ภูมิภาค + เนปยีดอ) */
function buildMyanmar() {
  const M = {
    'Kachin': ['KC', 'กะฉิ่น', 'Kachin', 'ကချင်', 'state'], 'Kayah': ['KY', 'กะยา', 'Kayah', 'ကယား', 'state'],
    'Kayin': ['KN', 'กะเหรี่ยง', 'Kayin', 'ကရင်', 'state'], 'Chin': ['CN', 'ชิน', 'Chin', 'ချင်း', 'state'],
    'Mon': ['MO', 'มอญ', 'Mon', 'မွန်', 'state'], 'Rakhine': ['RK', 'ยะไข่', 'Rakhine', 'ရခိုင်', 'state'],
    'Shan': ['SH', 'ฉาน', 'Shan', 'ရှမ်း', 'state'], 'Sagaing': ['SG', 'สะกาย', 'Sagaing', 'စစ်ကိုင်း', 'region'],
    'Tanintharyi': ['TN', 'ตะนาวศรี', 'Tanintharyi', 'တနင်္သာရီ', 'region'], 'Bago': ['BG', 'พะโค', 'Bago', 'ပဲခူး', 'region'],
    'Magway': ['MG', 'มะกเว', 'Magway', 'မကွေး', 'region'], 'Mandalay': ['MD', 'มัณฑะเลย์', 'Mandalay', 'မန္တလေး', 'region'],
    'Yangon': ['YG', 'ย่างกุ้ง', 'Yangon', 'ရန်ကုန်', 'region'], 'Ayeyarwady': ['AY', 'อิรวดี', 'Ayeyarwady', 'ဧရာဝတီ', 'region']
  };
  // [อำเภอที่กำหนดให้ลงคะแนนรวม 3 รอบ, อำเภอทั้งหมด] · Wikipedia "2025–26 Myanmar general election" (Timing) + "Townships of Myanmar" (MIMU)
  // ผลรวม 265 จาก 330 (รอบละ 102 + 100 + 63) · ลงคะแนนได้จริง 263
  const T = {
    KC: [14, 18], KY: [4, 7], KN: [7, 7], CN: [2, 9], MO: [10, 10], RK: [3, 17], SH: [38, 55], SG: [25, 37],
    TN: [10, 10], BG: [28, 28], MG: [20, 25], MD: [25, 28], YG: [45, 45], AY: [26, 26], NPT: [8, 8]
  };
  if (Object.values(T).reduce((n, v) => n + v[0], 0) !== 265 || Object.values(T).reduce((n, v) => n + v[1], 0) !== 330) throw new Error('จำนวนอำเภอไม่ตรงยอดรวม');
  const t = readJSON('mmr.topo.json'), s = t.transform.scale, o = t.transform.translate;
  const arcs = t.arcs.map(a => { let x = 0, y = 0; return a.map(p => { x += p[0]; y += p[1]; return [x * s[0] + o[0], y * s[1] + o[1]]; }); });
  const ring = ix => ix.reduce((out, i) => { const a = i < 0 ? arcs[~i].slice().reverse() : arcs[i]; return out.concat(out.length ? a.slice(1) : a); }, []);
  const groups = [];
  t.objects.mmr.geometries.forEach(g => {
    const n = g.properties.name;
    if (!n) return;                                                     // เกาะเล็กไม่มีชื่อ รวมไม่ถึง 200 ตร.กม.
    if (!M[n]) throw new Error('ไม่รู้จัก ' + n);
    const [id, th, en, local, kind] = M[n];
    const coords = g.type === 'Polygon' ? [g.arcs.map(ring)] : g.arcs.map(p => p.map(ring));
    groups.push({ id, th, en, local, kind, rings: ringsOf([{ type: 'MultiPolygon', coordinates: coords }]) });
  });
  if (groups.length !== 14) throw new Error('รัฐ/ภูมิภาคไม่ครบ 14');
  // เนปยีดอ = เขตอุตตระ + เขตทักขิณะ · คนละแหล่งกับเส้นรัฐ จึงดึงขอบที่ชิดหรือเลยออกไปให้เกาะขอบมัณฑะเลย์ แล้ววาดทับ
  const d2 = readJSON('MMR2.geojson').features.filter(f => ['Det Khi Na', 'Oke Ta Ra'].includes(f.properties.shapeName)).map(f => f.geometry);
  if (d2.length !== 2) throw new Error('หาเนปยีดอไม่เจอ');
  const mdl = groups.find(g => g.id === 'MD').rings.slice().sort((a, b) => signed(b) - signed(a))[0];
  const npt = dissolve(ringsOf(d2)).sort((a, b) => signed(b) - signed(a))[0];
  const snapped = npt.map(p => { const n = nearOnRing(p, mdl); return (n.d < 0.045 || !inRing(p[0], p[1], mdl)) ? n.q : p; })
    .filter((p, i, a) => !i || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-5);
  console.log(`   เนปยีดอ: ${npt.length} จุด · พื้นที่ก่อน/หลังเกาะขอบ ${Math.round(km2(npt))}/${Math.round(km2(snapped))} ตร.กม. (จริง 7,054)`);
  groups.push({
    id: 'NPT', th: 'เนปยีดอ', en: 'Naypyidaw', local: 'နေပြည်တော်', kind: 'union', rings: [snapped]
  });
  groups.forEach(g => {
    const [n, all] = T[g.id];
    g.noteTh = `กำหนดให้ลงคะแนน ${n} จาก ${all} อำเภอ รวม 3 รอบ (ธ.ค. 2025 – ม.ค. 2026)`;
    g.noteEn = `Voting was scheduled in ${n} of ${all} townships over the three rounds (Dec 2025 – Jan 2026)`;
  });
  const ORDER = ['state', 'region', 'union'];
  groups.sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || a.en.localeCompare(b.en));
  write('mm', 'แผนที่ 7 รัฐ 7 ภูมิภาค + เนปยีดอ เมียนมา', groups, {
    eps: 0.5, minArea: 3, avoid: { MD: 'NPT' },
    credit: 'Natural Earth (Public Domain) · เนปยีดอ: Myanmar Analytics Project / geoBoundaries (CC BY 4.0)',
    km2: { SH: 155801, KN: 30383, KY: 11732, CN: 36019, SG: 93705, TN: 43345 }
  });
}

/* ============================================================================ ชุดปี 2026 รอบสอง (9 ประเทศ) — ไฟล์ OCHA COD-AB ใช้ชื่อช่อง adm1_name เหมือนกันทุกประเทศ */

/* rows = [ชื่อในไฟล์, id, ไทย, อังกฤษ, ชื่อท้องถิ่น, ชนิด, หมายเหตุไทย, หมายเหตุอังกฤษ] · skip = เขตที่ตั้งใจไม่วาด */
function fromAdmin1(file, rows, skip = []) {
  const by = {};
  readJSON(file).features.forEach(f => { by[f.properties.adm1_name.normalize('NFC')] = f.geometry; });
  const take = n => { const k = n.normalize('NFC'); if (!by[k]) throw new Error(`${file}: ไม่พบ ${n}`); const g = by[k]; delete by[k]; return g; };
  skip.forEach(take);
  const groups = rows.map(([n, id, th, en, local, kind, noteTh, noteEn]) => ({ id, th, en, local, kind, noteTh, noteEn, rings: ringsOf([take(n)]) }));
  if (Object.keys(by).length) throw new Error(`${file}: มีเขตที่ยังไม่ได้จับคู่ ${Object.keys(by)}`);
  return groups;
}
const seat = (th, en) => [`เมืองหลัก: ${th} (${en})`, `Capital: ${en}`];
const also = ([th, en], th2, en2) => [`${th} · ${th2}`, `${en} · ${en2}`];

/* ---------------------------------------------------------------- เกาหลีเหนือ (9 จังหวัด + 4 นครพิเศษ) */
function buildNorthKorea() {
  // ไฟล์ใช้เขตเก่า: ราซ็อนอยู่ในฮัมกย็องเหนือ แคซ็องกับชังพุงอยู่ในฮวังแฮเหนือ และคังนัมยังไม่คืนเปียงยาง (คืนปี 2011)
  const MOVE = { 'Rason City': 'RS', 'Kaesong City': 'KS', 'Jangphung': 'KS', 'Kangnam': 'PY' };
  const U = [
    ['PY', 'เปียงยาง', 'Pyongyang', '평양', 'city', 'Pyongyang', 'เมืองหลวงของประเทศ', 'The national capital'],
    ['KS', 'แคซ็อง', 'Kaesong', '개성', 'city', null, 'แยกจากจังหวัดฮวังแฮเหนือมาเป็นนครพิเศษเมื่อ ต.ค. 2019 · ติดเขตปลอดทหารที่กั้นกับเกาหลีใต้', 'Separated from North Hwanghae as a special city in Oct 2019 · Next to the demilitarised zone with South Korea'],
    ['NP', 'นัมโพ', 'Nampo', '남포', 'city', 'Nampo', 'เมืองท่าปากแม่น้ำแทดง · เป็นนครพิเศษตั้งแต่ปี 2010', 'A port at the mouth of the Taedong River · Special city since 2010'],
    ['RS', 'ราซ็อน', 'Rason', '라선', 'city', null, 'เมืองท่าสุดปลายตะวันออกเฉียงเหนือ และเป็นที่ตั้งเขตเศรษฐกิจพิเศษราซ็อน', 'A port at the far northeastern tip, home to the Rason Special Economic Zone'],
    ['CH', 'ชากัง', 'Chagang', '자강도', 'prov', 'Jagang', ...seat('คังกเย', 'Kanggye')],
    ['PN', 'พย็องอันเหนือ', 'North Pyongan', '평안북도', 'prov', 'North Pyongan', ...seat('ชินอึยจู', 'Sinuiju')],
    ['PS', 'พย็องอันใต้', 'South Pyongan', '평안남도', 'prov', 'South Pyongan', ...seat('พย็องซ็อง', 'Pyongsong')],
    ['HWN', 'ฮวังแฮเหนือ', 'North Hwanghae', '황해북도', 'prov', 'North Hwanghae', ...seat('ซารีว็อน', 'Sariwon')],
    ['HWS', 'ฮวังแฮใต้', 'South Hwanghae', '황해남도', 'prov', 'South Hwanghae', ...seat('แฮจู', 'Haeju')],
    ['KW', 'คังว็อน', 'Kangwon', '강원도', 'prov', 'Kangwon', ...seat('ว็อนซัน', 'Wonsan')],
    ['HMN', 'ฮัมกย็องเหนือ', 'North Hamgyong', '함경북도', 'prov', 'North Hamgyong', ...seat('ช็องจิน', 'Chongjin')],
    ['HMS', 'ฮัมกย็องใต้', 'South Hamgyong', '함경남도', 'prov', 'South Hamgyong', ...seat('ฮัมฮึง', 'Hamhung')],
    ['RG', 'รยังกัง', 'Ryanggang', '량강도', 'prov', 'Ryanggang', ...seat('ฮเยซัน', 'Hyesan')]
  ];
  const idOf = Object.fromEntries(U.filter(u => u[5]).map(u => [u[5], u[0]]));
  const parts = Object.fromEntries(U.map(u => [u[0], []])), moved = new Set();
  readJSON('prk_admin2.geojson').features.forEach(f => {
    const { adm1_name: a, adm2_name: b } = f.properties;
    const id = MOVE[b] || idOf[a];
    if (!id) throw new Error('ไม่รู้จัก ' + a);
    if (MOVE[b]) moved.add(b);
    parts[id].push(f.geometry);
  });
  if (moved.size !== Object.keys(MOVE).length) throw new Error('หาเมืองที่ต้องย้ายไม่ครบ');
  const groups = U.map(([id, th, en, local, kind, , noteTh, noteEn]) => ({ id, th, en, local, kind, noteTh, noteEn, rings: dissolve(ringsOf(parts[id])) }));
  write('kp', 'แผนที่ 9 จังหวัด + 4 นครพิเศษ เกาหลีเหนือ', groups, {
    eps: 0.3, minArea: 1, credit: 'WFP / OCHA COD-AB (CC BY-IGO) · รวมอำเภอเป็น 13 หน่วยตามเขตปัจจุบัน',
    km2: { KS: 1309, NP: 1281, RS: 746, PS: 11891, PN: 12680, CH: 16765, HWS: 8450, HWN: 8154, KW: 11091, HMS: 18534, HMN: 15980, RG: 13880 }
  });
}

/* ---------------------------------------------------------------- คิวบา (15 จังหวัด + เทศบาลพิเศษ) */
function buildCuba() {
  const groups = fromAdmin1('cub_admin1.geojson', [
    ['Pinar Del Río', 'PRI', 'ปินาร์เดลริโอ', 'Pinar del Río', 'Pinar del Río', 'prov', ...seat('ปินาร์เดลริโอ', 'Pinar del Río')],
    ['Artemisa', 'ART', 'อาร์เตมิซา', 'Artemisa', 'Artemisa', 'prov', ...seat('อาร์เตมิซา', 'Artemisa')],
    ['La Habana', 'LHA', 'ฮาวานา', 'Havana', 'La Habana', 'prov', 'เมืองหลวงของประเทศ มีฐานะเป็นจังหวัด', 'The national capital, with the rank of a province'],
    ['Mayabeque', 'MAY', 'มายาเบเก', 'Mayabeque', 'Mayabeque', 'prov', ...seat('ซันโฮเซเดลาสลาฮัส', 'San José de las Lajas')],
    ['Matanzas', 'MTZ', 'มาตันซัส', 'Matanzas', 'Matanzas', 'prov', ...seat('มาตันซัส', 'Matanzas')],
    ['Cienfuegos', 'CFG', 'ซิเอนฟูเอโกส', 'Cienfuegos', 'Cienfuegos', 'prov', ...seat('ซิเอนฟูเอโกส', 'Cienfuegos')],
    ['Villa Clara', 'VCL', 'บิยากลารา', 'Villa Clara', 'Villa Clara', 'prov', ...seat('ซันตากลารา', 'Santa Clara')],
    ['Sancti Spíritus', 'SSP', 'ซังก์ติเอสปิริตุส', 'Sancti Spíritus', 'Sancti Spíritus', 'prov', ...seat('ซังก์ติเอสปิริตุส', 'Sancti Spíritus')],
    ['Ciego De Ávila', 'CAV', 'ซิเอโกเดอาบิลา', 'Ciego de Ávila', 'Ciego de Ávila', 'prov', ...seat('ซิเอโกเดอาบิลา', 'Ciego de Ávila')],
    ['Camagüey', 'CMG', 'กามาเกวย์', 'Camagüey', 'Camagüey', 'prov', ...seat('กามาเกวย์', 'Camagüey')],
    ['Las Tunas', 'LTU', 'ลัสตูนัส', 'Las Tunas', 'Las Tunas', 'prov', ...seat('ลัสตูนัส', 'Las Tunas')],
    ['Holguín', 'HOL', 'โอลกิน', 'Holguín', 'Holguín', 'prov', ...seat('โอลกิน', 'Holguín')],
    ['Granma', 'GRA', 'กรันมา', 'Granma', 'Granma', 'prov', ...seat('บายาโม', 'Bayamo')],
    ['Santiago De Cuba', 'SCU', 'ซานเตียโกเดกูบา', 'Santiago de Cuba', 'Santiago de Cuba', 'prov', ...seat('ซานเตียโกเดกูบา', 'Santiago de Cuba')],
    ['Guantánamo', 'GTM', 'กวนตานาโม', 'Guantánamo', 'Guantánamo', 'prov', ...also(seat('กวนตานาโม', 'Guantánamo'), 'มีฐานทัพเรือสหรัฐฯ ที่อ่าวกวนตานาโม', 'The US naval base at Guantánamo Bay is here')],
    ['Isla De La Juventud', 'IJV', 'อิสลาเดลาฮูเบนตุด', 'Isla de la Juventud', 'Isla de la Juventud', 'special', ...seat('นูเอบาเฆโรนา', 'Nueva Gerona')]
  ]);
  write('cu', 'แผนที่ 15 จังหวัด + เทศบาลพิเศษ คิวบา', groups, {
    eps: 0.3, minArea: 1.5, credit: 'OCHA COD-AB (CC BY-IGO)',
    km2: { PRI: 8884, ART: 4003, LHA: 728, MAY: 3744, MTZ: 11792, CFG: 4189, VCL: 8442, SSP: 6777, CAV: 6972, CMG: 15386, LTU: 6593, HOL: 9216, GRA: 8374, SCU: 6228, GTM: 6168, IJV: 2419 }
  });
}

/* ---------------------------------------------------------------- เอริเทรีย (6 แคว้น) */
function buildEritrea() {
  const groups = fromAdmin1('eri_admin1.geojson', [
    ['Maekel', 'MA', 'มาเกล (กลาง)', 'Maekel (Central)', 'ዞባ ማእከል', 'zoba', 'เมืองหลัก: แอสมารา (Asmara) เมืองหลวงของประเทศ', 'Capital: Asmara, also the national capital'],
    ['Anseba', 'AN', 'อันเซบา', 'Anseba', 'ዞባ ዓንሰባ', 'zoba', ...seat('เคเรน', 'Keren')],
    ['Gash Barka', 'GB', 'กาช-บาร์กา', 'Gash-Barka', 'ዞባ ጋሽ ባርካ', 'zoba', ...seat('บาเรนตู', 'Barentu')],
    ['Debub', 'DU', 'เดบุบ (ใต้)', 'Debub (Southern)', 'ዞባ ደቡብ', 'zoba', ...seat('เมนเดเฟรา', 'Mendefera')],
    ['Semienawi Keih Bahri', 'SK', 'ทะเลแดงเหนือ', 'Northern Red Sea', 'ዞባ ሰሜናዊ ቀይሕ ባሕሪ', 'zoba', ...seat('มัสซาวา', 'Massawa')],
    ['Debubawi Keih Bahri', 'DK', 'ทะเลแดงใต้', 'Southern Red Sea', 'ዞባ ደቡባዊ ቀይሕ ባሕሪ', 'zoba', ...seat('อัสซับ', 'Assab')]
  ]);
  write('er', 'แผนที่ 6 แคว้น เอริเทรีย', groups, {
    eps: 0.3, minArea: 1.2, credit: 'OCHA ROSEA COD-AB (CC BY-IGO)',
    km2: { MA: 1300, AN: 23200, GB: 33200, DU: 8000 }              // เนื้อที่สองแคว้นทะเลแดงในแหล่งอ้างอิงแบ่งไม่ตรงกับไฟล์ ตรวจด้วยเมืองจริง 7 เมืองแทน (ติโอ-เอ็ดดี-อัสซับ อยู่ใต้)
  });
}

/* ---------------------------------------------------------------- ซูดาน (18 รัฐ + อับเย) · ระบายตามฝ่ายที่คุมพื้นที่ ณ ธ.ค. 2026 */
function buildSudan() {
  // สามเหลี่ยมฮะลาอิบไม่วาด: อียิปต์ปกครองอยู่จริง และแผนที่โลกของเว็บระบายเป็นอียิปต์
  const groups = fromAdmin1('sdn_admin1.geojson', [
    ['Khartoum', 'KH', 'คาร์ทูม', 'Khartoum', 'الخرطوم', 'army', 'เมืองหลวงของประเทศ · กองทัพยึดคืนได้ในปี 2025 แต่ยังถูกโดรนโจมตี', 'The national capital · Retaken by the army in 2025 but still hit by drones'],
    ['Northern', 'NO', 'รัฐเหนือ', 'Northern', 'الشمالية', 'army', ...also(seat('ดองโกลา', 'Dongola'), 'RSF เข้าพื้นที่ชายแดนติดลิเบียและอียิปต์เมื่อ มิ.ย. 2025', 'The RSF entered the border area with Libya and Egypt in Jun 2025')],
    ['River Nile', 'NR', 'แม่น้ำไนล์', 'River Nile', 'نهر النيل', 'army', ...seat('อัดดาเมร์', 'Ed Damer')],
    ['Red Sea', 'RS', 'ทะเลแดง', 'Red Sea', 'البحر الأحمر', 'army', ...also(seat('พอร์ตซูดาน', 'Port Sudan'), 'เป็นที่ตั้งรัฐบาลชั่วคราวช่วงที่สู้รบกันในคาร์ทูม', 'The government moved here during the fighting in Khartoum')],
    ['Kassala', 'KA', 'กัสซาลา', 'Kassala', 'كسلا', 'army', ...seat('กัสซาลา', 'Kassala')],
    ['Gedaref', 'GD', 'เกดาเรฟ', 'Gedaref', 'القضارف', 'army', ...also(seat('เกดาเรฟ', 'Gedaref'), 'มีการปะทะใกล้ด่านชายแดนเอธิโอเปียเมื่อ 25 ธ.ค. 2026', 'Clashes near the Ethiopian border crossing on 25 Dec 2026')],
    ['Sennar', 'SI', 'เซนนาร์', 'Sennar', 'سنار', 'army', ...seat('ซินญา', 'Singa')],
    ['Aj Jazirah', 'GZ', 'เกซีรา', 'Gezira', 'الجزيرة', 'army', ...seat('วัดมะดานี', 'Wad Madani')],
    ['White Nile', 'NW', 'ไวต์ไนล์', 'White Nile', 'النيل الأبيض', 'army', ...seat('รอบัก', 'Rabak')],
    ['Blue Nile', 'NB', 'บลูไนล์', 'Blue Nile', 'النيل الأزرق', 'fight', ...also(seat('อัดดามาซีน', 'Ed Damazin'), 'กองทัพสู้กับ RSF และกลุ่ม SPLM-N', 'The army is fighting the RSF and the SPLM-N')],
    ['North Kordofan', 'KN', 'คอร์โดฟานเหนือ', 'North Kordofan', 'شمال كردفان', 'fight', ...also(seat('อัลอุบัยยิด', 'El Obeid'), 'กองทัพคุมส่วนใหญ่ ยกเว้นทางตะวันตกเฉียงเหนือ', 'The army holds most of it, except the northwest')],
    ['West Kordofan', 'GK', 'คอร์โดฟานตะวันตก', 'West Kordofan', 'غرب كردفان', 'fight', ...also(seat('อัลฟูลา', 'Al-Fulah'), 'กองทัพยึดเมืองอัลคุวัยคืนได้เมื่อ 13 พ.ย. 2026 ส่วน RSF ตั้งผู้ว่าการของตัวเองเมื่อ 17 พ.ย. 2026', 'The army retook the town of Al-Khuwai on 13 Nov 2026; the RSF named its own governor on 17 Nov 2026')],
    ['South Kordofan', 'KS', 'คอร์โดฟานใต้', 'South Kordofan', 'جنوب كردفان', 'fight', ...also(seat('กาดูกลี', 'Kadugli'), 'กลุ่ม SPLM-N ของอัลฮิลู พันธมิตรของ RSF คุมพื้นที่บางส่วน', 'Parts are held by al-Hilu\'s SPLM-N, an ally of the RSF')],
    ['North Darfur', 'DN', 'ดาร์ฟูร์เหนือ', 'North Darfur', 'شمال دارفور', 'rsf', ...also(seat('อัลฟาชีร์', 'El Fasher'), 'RSF ยึดเมืองหลักได้เมื่อ 26 ต.ค. 2025 กองทัพและพันธมิตรยังคุมบางส่วน', 'The RSF took the capital on 26 Oct 2025; the army and its allies still hold some areas')],
    ['West Darfur', 'DW', 'ดาร์ฟูร์ตะวันตก', 'West Darfur', 'غرب دارفور', 'rsf', ...also(seat('อัลจะนีนา', 'El Geneina'), 'กองทัพและพันธมิตรยังคุมบางส่วน', 'The army and its allies still hold some areas')],
    ['Central Darfur', 'DC', 'ดาร์ฟูร์กลาง', 'Central Darfur', 'وسط دارفور', 'rsf', ...seat('ซาลินเจ', 'Zalingei')],
    ['South Darfur', 'DS', 'ดาร์ฟูร์ใต้', 'South Darfur', 'جنوب دارفور', 'rsf', ...also(seat('นยาลา', 'Nyala'), 'ที่ตั้งรัฐบาลคู่ขนานที่ RSF ตั้งขึ้นในปี 2025', 'Seat of the rival government the RSF set up in 2025')],
    ['East Darfur', 'DE', 'ดาร์ฟูร์ตะวันออก', 'East Darfur', 'شرق دارفور', 'rsf', ...seat('อัดดุอัยน์', 'Ed Daein')],
    ['Abyei', 'AB', 'อับเย', 'Abyei', 'أبيي', 'abyei', 'ยังไม่เคยจัดประชามติว่าจะอยู่กับประเทศใด', 'The vote on which country it joins has never been held']
  ], ['Hala\'ib Triangle']);
  const ORDER = ['army', 'fight', 'rsf', 'abyei'];
  groups.sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));
  write('sd', 'แผนที่ 18 รัฐ + อับเย ซูดาน (ระบายตามฝ่ายที่คุมพื้นที่ ธ.ค. 2026)', groups, {
    eps: 0.6, minArea: 3, credit: 'IMWG / OCHA COD-AB (CC BY-IGO)',
    km2: { KH: 22142, NR: 122123, RS: 218887, KA: 52949, GD: 75263, SI: 37844, GZ: 27549, NW: 39701, NB: 45844, KN: 185302, GK: 111373, DW: 23550, DC: 46729, DE: 52867, AB: 10546 }
  });
}

/* ---------------------------------------------------------------- มาลี (19 แคว้น + เขตนครหลวง) */
function buildMali() {
  const nw = (th, en, fromTh, fromEn) => also(seat(th, en), `แยกจากแคว้น${fromTh}เดิม`, `Split from the former ${fromEn} region`);
  const groups = fromAdmin1('mli_admin1.geojson', [
    ['Kayes', 'KAY', 'กาเยส', 'Kayes', 'Kayes', 'reg', ...seat('กาเยส', 'Kayes')],
    ['Koulikoro', 'KKO', 'กูลีกอโร', 'Koulikoro', 'Koulikoro', 'reg', ...seat('กูลีกอโร', 'Koulikoro')],
    ['Sikasso', 'SIK', 'ซีกาโซ', 'Sikasso', 'Sikasso', 'reg', ...seat('ซีกาโซ', 'Sikasso')],
    ['Segou', 'SEG', 'เซกู', 'Ségou', 'Ségou', 'reg', ...seat('เซกู', 'Ségou')],
    ['Mopti', 'MOP', 'ม็อปตี', 'Mopti', 'Mopti', 'reg', ...seat('ม็อปตี', 'Mopti')],
    ['Timbuktu', 'TOM', 'ทิมบักตู', 'Timbuktu', 'Tombouctou', 'reg', ...seat('ทิมบักตู', 'Timbuktu')],
    ['Gao', 'GAO', 'กาโอ', 'Gao', 'Gao', 'reg', ...seat('กาโอ', 'Gao')],
    ['Kidal', 'KID', 'กีดาล', 'Kidal', 'Kidal', 'reg', ...also(seat('กีดาล', 'Kidal'), 'กลุ่มกบฏยึดเมืองได้ใน เม.ย. 2026 แล้วถอนออกเมื่อ 6 ต.ค. 2026 หลังกองทัพตีโต้', 'Rebels took the town in Apr 2026 and withdrew on 6 Oct 2026 after an army counteroffensive')],
    ['Taoudenni', 'TAO', 'ตาอูเดนี', 'Taoudénit', 'Taoudénit', 'reg', ...also(seat('ตาอูเดนี', 'Taoudénit'), 'แยกจากแคว้นทิมบักตู เริ่มใช้จริงปี 2016', 'Split from Timbuktu, in operation since 2016')],
    ['Ménaka', 'MEN', 'เมนากา', 'Ménaka', 'Ménaka', 'reg', ...also(seat('เมนากา', 'Ménaka'), 'แยกจากแคว้นกาโอ เริ่มใช้จริงปี 2016', 'Split from Gao, in operation since 2016')],
    ['Nioro', 'NIO', 'นีโอโร', 'Nioro', 'Nioro', 'new', ...nw('นีโอโร', 'Nioro', 'กาเยส', 'Kayes')],
    ['Kita', 'KIT', 'กีตา', 'Kita', 'Kita', 'new', ...nw('กีตา', 'Kita', 'กาเยส', 'Kayes')],
    ['Dioïla', 'DIO', 'ดีโออีลา', 'Dioïla', 'Dioïla', 'new', ...nw('ดีโออีลา', 'Dioïla', 'กูลีกอโร', 'Koulikoro')],
    ['Nara', 'NAR', 'นารา', 'Nara', 'Nara', 'new', ...nw('นารา', 'Nara', 'กูลีกอโร', 'Koulikoro')],
    ['Bougouni', 'BOU', 'บูกูนี', 'Bougouni', 'Bougouni', 'new', ...nw('บูกูนี', 'Bougouni', 'ซีกาโซ', 'Sikasso')],
    ['Koutiala', 'KOU', 'กูเตียลา', 'Koutiala', 'Koutiala', 'new', ...nw('กูเตียลา', 'Koutiala', 'ซีกาโซ', 'Sikasso')],
    ['San', 'SAN', 'ซาน', 'San', 'San', 'new', ...nw('ซาน', 'San', 'เซกู', 'Ségou')],
    ['Douentza', 'DOU', 'ดูเอนซา', 'Douentza', 'Douentza', 'new', ...nw('ดูเอนซา', 'Douentza', 'ม็อปตี', 'Mopti')],
    ['Bandiagara', 'BAN', 'บันเดียการา', 'Bandiagara', 'Bandiagara', 'new', ...nw('บันเดียการา', 'Bandiagara', 'ม็อปตี', 'Mopti')],
    ['Bamako', 'BKO', 'บามาโก', 'Bamako', 'Bamako', 'dist', 'เมืองหลวงของประเทศ', 'The national capital']
  ]);
  write('ml', 'แผนที่ 19 แคว้น + เขตนครหลวงบามาโก มาลี', groups, {
    eps: 0.6, minArea: 3, credit: 'IGM / OCHA COD-AB (CC BY-IGO)',
    km2: { KAY: 63210, KKO: 47040, SIK: 20800, SEG: 52100, MOP: 26550, GAO: 94846, KID: 151430, MEN: 78100, NIO: 23350, KIT: 35680, DIO: 12330, NAR: 31250, KOU: 14600, SAN: 14200, DOU: 23310, BAN: 24850 }
  });
}

/* ---------------------------------------------------------------- บูร์กินาฟาโซ (17 แคว้น หลังปรับเขต ก.ค. 2025) */
function buildBurkina() {
  const old = (th, en, was) => also(seat(th, en), `ชื่อเดิม: ${was}`, `Formerly ${was}`);
  const nw = (th, en, was) => also(seat(th, en), `แคว้นใหม่ แยกจากแคว้น ${was} เดิม`, `New region, split from the former ${was}`);
  const groups = fromAdmin1('bfa_admin1.geojson', [
    ['Bankui', 'BAN', 'บันกุย', 'Bankui', 'Bankui', 'old', ...old('เดดูกู', 'Dédougou', 'Boucle du Mouhoun')],
    ['Djoro', 'DJO', 'โจโร', 'Djôrô', 'Djôrô', 'old', ...old('กาวา', 'Gaoua', 'Sud-Ouest')],
    ['Goulmou', 'GOU', 'กูลมู', 'Goulmou', 'Goulmou', 'old', ...old('ฟาดากูร์มา', 'Fada N\'gourma', 'Est')],
    ['Guiriko', 'GUI', 'กีรีโก', 'Guiriko', 'Guiriko', 'old', ...old('โบโบ-ดียูลัสโซ', 'Bobo-Dioulasso', 'Hauts-Bassins')],
    ['Kadiogo', 'KAD', 'กาดีโอโก', 'Kadiogo', 'Kadiogo', 'old', 'เมืองหลัก: วากาดูกู (Ouagadougou) เมืองหลวงของประเทศ · ชื่อเดิม: Centre', 'Capital: Ouagadougou, also the national capital · Formerly Centre'],
    ['Koulse', 'KLS', 'กูลเซ', 'Koulsé', 'Koulsé', 'old', ...old('กายา', 'Kaya', 'Centre-Nord')],
    ['Liptako', 'LIP', 'ลิปตาโก', 'Liptako', 'Liptako', 'old', ...old('โดรี', 'Dori', 'Sahel')],
    ['Nakambe', 'NAK', 'นากัมเบ', 'Nakambé', 'Nakambé', 'old', ...old('เทนโกโดโก', 'Tenkodogo', 'Centre-Est')],
    ['Nando', 'NAN', 'นันโด', 'Nando', 'Nando', 'old', ...old('คูดูกู', 'Koudougou', 'Centre-Ouest')],
    ['Nazinon', 'NAZ', 'นาซีนอน', 'Nazinon', 'Nazinon', 'old', ...old('มังกา', 'Manga', 'Centre-Sud')],
    ['Oubri', 'OUB', 'อูบรี', 'Oubri', 'Oubri', 'old', ...old('ซีเนียเร', 'Ziniaré', 'Plateau-Central')],
    ['Tannounyan', 'TAN', 'ตันนูเนียน', 'Tannounyan', 'Tannounyan', 'old', ...old('บันโฟรา', 'Banfora', 'Cascades')],
    ['Yaadga', 'YAA', 'ยาดกา', 'Yaadga', 'Yaadga', 'old', ...old('วาอีกูยา', 'Ouahigouya', 'Nord')],
    ['Sirba', 'SIR', 'ซีร์บา', 'Sirba', 'Sirba', 'new', ...nw('โบกันเด', 'Bogandé', 'Est')],
    ['Soum', 'SOU', 'ซูม', 'Soum', 'Soum', 'new', ...nw('จีโบ', 'Djibo', 'Sahel')],
    ['Sourou', 'SRO', 'ซูรู', 'Sourou', 'Sourou', 'new', ...nw('ตูกาน', 'Tougan', 'Boucle du Mouhoun')],
    ['Tapoa', 'TAP', 'ตาโปอา', 'Tapoa', 'Tapoa', 'new', ...nw('เดียปากา', 'Diapaga', 'Est')]
  ]);
  write('bf', 'แผนที่ 17 แคว้น บูร์กินาฟาโซ (หลังปรับเขต ก.ค. 2025)', groups, {
    eps: 0.35, minArea: 2, credit: 'IGB / OCHA COD-AB (CC BY-IGO)',
    km2: { BAN: 19722, DJO: 16153, GOU: 18143, GUI: 25343, KAD: 2869, KLS: 19677, LIP: 23155, NAK: 14710, NAN: 21752, NAZ: 11457, OUB: 8545, SIR: 13513, SOU: 12205, SRO: 14611, TAN: 18424, TAP: 14572, YAA: 16414 }
  });
}

/* ---------------------------------------------------------------- ไนเจอร์ (7 แคว้น + นครหลวง) */
function buildNiger() {
  // แผนแบ่งใหม่เป็น 19 แคว้น (นำเสนอ 12 พ.ค. 2026) ยังเป็นร่าง จึงวาดเขตปัจจุบัน แล้วบอกแผนไว้ในหมายเหตุ
  const plan = (st, th, en) => also(st, `ร่างแบ่งเขตใหม่ปี 2026: จะแยกเป็น ${th}`, `Draft 2026 plan: would split into ${en}`);
  const groups = fromAdmin1('ner_admin1.geojson', [
    ['Agadez', 'AGA', 'อากาเดซ', 'Agadez', 'Agadez', 'reg', ...plan(seat('อากาเดซ', 'Agadez'), 'Abzine กับ Kawar', 'Abzine and Kawar')],
    ['Diffa', 'DIF', 'ดิฟฟา', 'Diffa', 'Diffa', 'reg', ...plan(seat('ดิฟฟา', 'Diffa'), 'Mangari กับ Komadougou', 'Mangari and Komadougou')],
    ['Dosso', 'DOS', 'ดอสโซ', 'Dosso', 'Dosso', 'reg', ...plan(seat('ดอสโซ', 'Dosso'), 'Arewa กับ Zigui', 'Arewa and Zigui')],
    ['Maradi', 'MAR', 'มาราดี', 'Maradi', 'Maradi', 'reg', ...plan(seat('มาราดี', 'Maradi'), 'Katsina, Tazar และ Gobir', 'Katsina, Tazar and Gobir')],
    ['Tahoua', 'TAH', 'ตาอัว', 'Tahoua', 'Tahoua', 'reg', ...plan(seat('ตาอัว', 'Tahoua'), 'Azawak, Ader และ Magia', 'Azawak, Ader and Magia')],
    ['Tillabéri', 'TIL', 'ตีลาเบรี', 'Tillabéri', 'Tillabéri', 'reg', ...plan(seat('ตีลาเบรี', 'Tillabéri'), 'Issa, Tougana และ Kourfey', 'Issa, Tougana and Kourfey')],
    ['Zinder', 'ZIN', 'ซินเดอร์', 'Zinder', 'Zinder', 'reg', ...plan(seat('ซินเดอร์', 'Zinder'), 'Damagaram, Daoura และ Damergou', 'Damagaram, Daoura and Damergou')],
    ['Niamey', 'NIA', 'นีอาเม', 'Niamey', 'Niamey', 'city', 'เมืองหลวงของประเทศ · ร่างแบ่งเขตใหม่ปี 2026 ไม่เปลี่ยนเขตนครหลวง', 'The national capital · Unchanged in the draft 2026 plan']
  ]);
  write('ne', 'แผนที่ 7 แคว้น + นครหลวงนีอาเม ไนเจอร์', groups, {
    eps: 0.5, minArea: 3, credit: 'IGNN / OCHA COD-AB (CC BY-IGO)',
    km2: { AGA: 667799, DIF: 156906, DOS: 33850, MAR: 41796, TAH: 113371, TIL: 97251, ZIN: 155778 }
  });
}

/* ---------------------------------------------------------------- กินี-บิสเซา (8 แคว้น + เขตปกครองตนเองบิสเซา) */
function buildGuineaBissau() {
  const groups = fromAdmin1('gnb_admin1.geojson', [
    ['Bafata', 'BA', 'บาฟาตา', 'Bafatá', 'Bafatá', 'reg', ...seat('บาฟาตา', 'Bafatá')],
    ['Biombo', 'BM', 'บียงบู', 'Biombo', 'Biombo', 'reg', ...seat('กีญาเมล', 'Quinhámel')],
    ['Bolama/Bijagos', 'BL', 'โบลามา', 'Bolama', 'Bolama', 'reg', ...also(seat('โบลามา', 'Bolama'), 'รวมหมู่เกาะบิจาโกส', 'Includes the Bijagós islands')],
    ['Cacheu', 'CA', 'กาเชว', 'Cacheu', 'Cacheu', 'reg', ...seat('กาเชว', 'Cacheu')],
    ['Gabu', 'GA', 'กาบู', 'Gabú', 'Gabú', 'reg', ...seat('กาบู', 'Gabú')],
    ['Oio', 'OI', 'โอยู', 'Oio', 'Oio', 'reg', ...seat('ฟาริง', 'Farim')],
    ['Quinara', 'QU', 'กีนารา', 'Quinara', 'Quinara', 'reg', ...seat('บูบา', 'Buba')],
    ['Tombali', 'TO', 'ตงบาลี', 'Tombali', 'Tombali', 'reg', ...seat('กาเตียว', 'Catió')],
    ['Bissau', 'BS', 'บิสเซา', 'Bissau', 'Bissau', 'sector', 'เมืองหลวงของประเทศ', 'The national capital']
  ]);
  write('gw', 'แผนที่ 8 แคว้น + เขตปกครองตนเองบิสเซา กินี-บิสเซา', groups, {
    eps: 0.15, minArea: 0.5, credit: 'UN SALB / OCHA COD-AB (CC BY-IGO)',
    km2: { BA: 5981, BM: 839, CA: 5175, GA: 9150, OI: 5403, QU: 3138, TO: 3377, BS: 78 }
  });
}

/* ---------------------------------------------------------------- มาดากัสการ์ (24 แคว้น รวมจาก 119 เขต) */
function buildMadagascar() {
  const NEW21 = ['แยกจากแคว้นวาโตวาวี-ฟีโตวีนานีเมื่อ 16 มิ.ย. 2021', 'Split from Vatovavy-Fitovinany on 16 Jun 2021'];
  // [id, ไทย, อังกฤษ, ชื่อท้องถิ่น, หมายเหตุ [ไทย, อังกฤษ], เขตในไฟล์ต้นทาง]
  const U = [
    ['DIA', 'ดีอานา', 'Diana', 'Diana', seat('อันต์ซีรานานา', 'Antsiranana'), ['Ambanja', 'Ambilobe', 'Antsiranana I', 'Antsiranana II', 'Nosy-Be']],
    ['SAV', 'ซาวา', 'Sava', 'Sava', seat('ซัมบาวา', 'Sambava'), ['Andapa', 'Antalaha', 'Sambava', 'Vohemar']],
    ['ITA', 'อีตาซี', 'Itasy', 'Itasy', seat('มีอารีนารีโว', 'Miarinarivo'), ['Arivonimamo', 'Miarinarivo', 'Soavinandriana']],
    ['ANA', 'อานาลามังกา', 'Analamanga', 'Analamanga', ['เมืองหลัก: อันตานานารีโว (Antananarivo) เมืองหลวงของประเทศ', 'Capital: Antananarivo, also the national capital'],
      ['1er Arrondissement', '2e Arrondissement', '3e Arrondissement', '4e Arrondissement', '5e Arrondissement', '6e Arrondissement',
        'Ambohidratrimo', 'Andramasina', 'Anjozorobe', 'Ankazobe', 'Antananarivo Atsimondrano', 'Antananarivo Avaradrano', 'Manjakandriana']],
    ['VAK', 'วากีนันการาตรา', 'Vakinankaratra', 'Vakinankaratra', seat('อันต์ซีราเบ', 'Antsirabe'), ['Ambatolampy', 'Antanifotsy', 'Antsirabe I', 'Antsirabe II', 'Betafo', 'Faratsiho', 'Mandoto']],
    ['BON', 'บงโกลาวา', 'Bongolava', 'Bongolava', seat('ซีรัวโนมันดีดี', 'Tsiroanomandidy'), ['Fenoarivobe', 'Tsiroanomandidy']],
    ['SOF', 'โซเฟีย', 'Sofia', 'Sofia', seat('อันต์โซฮีฮี', 'Antsohihy'), ['Analalava', 'Antsohihy', 'Bealanana', 'Befandriana Nord', 'Mampikony', 'Mandritsara', 'Port-Berge (Boriziny-Vaovao)']],
    ['BOE', 'โบเอนี', 'Boeny', 'Boeny', seat('มาฮาจังกา', 'Mahajanga'), ['Ambato Boeni', 'Mahajanga I', 'Mahajanga II', 'Marovoay', 'Mitsinjo', 'Soalala']],
    ['BET', 'เบตซีโบกา', 'Betsiboka', 'Betsiboka', seat('มาเอวาตานานา', 'Maevatanana'), ['Kandreho', 'Maevatanana', 'Tsaratanana']],
    ['MEL', 'เมลากี', 'Melaky', 'Melaky', seat('ไมน์ตีราโน', 'Maintirano'), ['Ambatomainty', 'Antsalova', 'Besalampy', 'Maintirano', 'Morafenobe']],
    ['ALA', 'อาลาโอตรา-มังโกโร', 'Alaotra-Mangoro', 'Alaotra-Mangoro', seat('อัมบาตอนดราซากา', 'Ambatondrazaka'), ['Ambatondrazaka', 'Amparafaravola', 'Andilamena', 'Anosibe-An\'ala', 'Moramanga']],
    ['ATS', 'อัตซีนานานา', 'Atsinanana', 'Atsinanana', seat('โตอามาซีนา', 'Toamasina'), ['Antanambao Manampontsy', 'Brickaville', 'Mahanoro', 'Marolambo', 'Toamasina I', 'Toamasina II', 'Vatomandry']],
    ['AMB', 'อัมบาโตโซอา', 'Ambatosoa', 'Ambatosoa', also(seat('มารัวเซตรา', 'Maroantsetra'), 'แคว้นใหม่ล่าสุด แยกจากอานาลันจีโรโฟ เริ่มใช้เมื่อ 26 ก.ค. 2025', 'The newest region, split from Analanjirofo and inaugurated on 26 Jul 2025'), ['Mananara-Avaratra', 'Maroantsetra']],
    ['ANJ', 'อานาลันจีโรโฟ', 'Analanjirofo', 'Analanjirofo', seat('เฟโนอารีโว อัตซีนานานา', 'Fenoarivo Atsinanana'), ['Fenerive Est', 'Sainte Marie', 'Soanierana Ivongo', 'Vavatenina']],
    ['AMO', 'อาโมโรนีมาเนีย', 'Amoron\'i Mania', 'Amoron\'i Mania', seat('อัมบูซีตรา', 'Ambositra'), ['Ambatofinandrahana', 'Ambositra', 'Fandriana', 'Manandriana']],
    ['MAT', 'มัตเซียตราอัมโบนี', 'Matsiatra Ambony', 'Haute Matsiatra', seat('ฟีอานารันต์โซอา', 'Fianarantsoa'), ['Ambalavao', 'Ambohimahasoa', 'Fianarantsoa I', 'Ikalamavony', 'Isandra', 'Lalangina', 'Vohibato']],
    ['VAT', 'วาโตวาวี', 'Vatovavy', 'Vatovavy', also(seat('มานันจารี', 'Mananjary'), ...NEW21), ['Ifanadiana', 'Mananjary', 'Nosy-Varika']],
    ['FIT', 'ฟีโตวีนานี', 'Fitovinany', 'Fitovinany', also(seat('มานาการา', 'Manakara'), ...NEW21), ['Ikongo', 'Manakara Atsimo', 'Vohipeno']],
    ['ATT', 'อัตซีโม-อัตซีนานานา', 'Atsimo-Atsinanana', 'Atsimo-Atsinanana', seat('ฟาราฟันกานา', 'Farafangana'), ['Befotaka', 'Farafangana', 'Midongy-Atsimo', 'Vangaindrano', 'Vondrozo']],
    ['IHO', 'อีโฮรอมเบ', 'Ihorombe', 'Ihorombe', seat('อีโฮซี', 'Ihosy'), ['Iakora', 'Ihosy', 'Ivohibe']],
    ['MEN', 'เมนาเบ', 'Menabe', 'Menabe', seat('โมรอนดาวา', 'Morondava'), ['Belo Sur Tsiribihina', 'Mahabo', 'Manja', 'Miandrivazo', 'Morondava']],
    ['ATA', 'อัตซีโม-อันเดรฟานา', 'Atsimo-Andrefana', 'Atsimo-Andrefana', seat('โตลีอารา', 'Toliara'), ['Ampanihy Ouest', 'Ankazoabo', 'Benenitra', 'Beroroha', 'Betioky Atsimo', 'Morombe', 'Sakaraha', 'Toliary-I', 'Toliary-II']],
    ['AND', 'อันดรอย', 'Androy', 'Androy', seat('อัมบูวอมเบ', 'Ambovombe'), ['Ambovombe-Androy', 'Bekily', 'Beloha', 'Tsihombe']],
    ['ANO', 'อาโนซี', 'Anosy', 'Anosy', seat('โตลานาโร', 'Tôlanaro'), ['Amboasary-Atsimo', 'Betroka', 'Taolagnaro']]
  ];
  const by = {};
  readJSON('MDG2.geojson').features.forEach(f => { by[f.properties.shapeName.trim().normalize('NFC')] = f.geometry; });
  const n = Object.keys(by).length, used = new Set();
  const groups = U.map(([id, th, en, local, note, ds]) => ({
    id, th, en, local, kind: 'reg', noteTh: note[0], noteEn: note[1],
    rings: dissolve(ringsOf(ds.map(d => { if (!by[d]) throw new Error('ไม่พบเขต ' + d); if (used.has(d)) throw new Error('ใช้เขตซ้ำ ' + d); used.add(d); return by[d]; })))
  }));
  if (used.size !== n || groups.length !== 24) throw new Error(`รวมเขตไม่ครบ ${used.size}/${n} · ${groups.length} แคว้น`);
  write('mg', 'แผนที่ 24 แคว้น มาดากัสการ์ (รวมจาก 119 เขต)', groups, {
    eps: 0.6, minArea: 2, credit: 'BNGRC / OCHA ROSA ผ่าน geoBoundaries (CC BY 3.0 IGO) · รวมเขตเป็น 24 แคว้นตามเขตปัจจุบัน',
    km2: { DIA: 19266, SAV: 25518, ITA: 6993, ANA: 16911, VAK: 16599, BON: 16688, SOF: 50100, BOE: 31046, BET: 30025, MEL: 38852, ALA: 31948, ATS: 21934, AMB: 11196, ANJ: 11188, AMO: 16141, MAT: 21080, VAT: 11662, FIT: 7943, ATT: 18863, IHO: 26391, MEN: 46121, ATA: 66236, AND: 19317, ANO: 25731 }
  });
}

/* ============================================================================ */
const BUILD = {
  cn: buildChina, vn: buildVietnam, la: buildLaos, mm: buildMyanmar,
  kp: buildNorthKorea, cu: buildCuba, er: buildEritrea,
  sd: buildSudan, ml: buildMali, bf: buildBurkina, ne: buildNiger, gw: buildGuineaBissau, mg: buildMadagascar
};
const CODES = process.argv.slice(3);
CODES.filter(c => !BUILD[c]).forEach(c => { throw new Error('ไม่รู้จักรหัสประเทศ ' + c + ' (มี ' + Object.keys(BUILD).join(' ') + ')'); });
(CODES.length ? CODES : Object.keys(BUILD)).forEach(c => BUILD[c]());
