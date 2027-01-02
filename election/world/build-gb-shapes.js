/* election/world/build-gb-shapes.js — สร้างเส้นแบ่งเขตเลือกตั้ง 650 เขตของสหราชอาณาจักร → subgeo/gb.js และเส้นขอบ 12 ภาค → geo/gb.js
   ใช้: node build-gb-shapes.js <โฟลเดอร์ geojson>
   ไฟล์ต้นทาง = ONS Westminster_Parliamentary_Constituencies_July_2024_Boundaries_UK_BSC (Open Government Licence v3)
     https://services1.arcgis.com/ESMARspQHYMw9BZ9/arcgis/rest/services/Westminster_Parliamentary_Constituencies_July_2024_Boundaries_UK_BSC/FeatureServer/0/query
       ?where=1%3D1&outFields=PCON24CD,PCON24NM,LONG,LAT&outSR=4326&geometryPrecision=5&orderByFields=PCON24CD&f=geojson  (แบ่งดึงทีละ 130 ด้วย resultOffset)
   จับคู่กับ data/gb-2024.js ด้วยชื่อเขต · เส้นที่สองเขตใช้ร่วมกันลดจุดครั้งเดียว เขตที่ติดกันจึงไม่มีช่องว่าง
   เส้นขอบภาคต่อจากเส้นเขตชุดเดียวกัน เปิดภาคไหนเส้นก็ชนกับภาคข้าง ๆ พอดี · แก้ใน geo/gb.js เฉพาะช่อง d กับเครดิต ที่เหลือ (ชื่อ จุดวางชื่อ กรอบซูม) คงเดิม
   ผลลัพธ์: EWORLD_SUBGEO.gb.regions['ภาค'] = [{ no, d: path, c: [x, y] จุดวางหมุด }] อ่านโดย renderRegionDistricts ใน world-engine.js */
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'subgeo/gb.js'), GEO = path.join(__dirname, 'geo/gb.js');
const win = {}; win.window = win;
for (const f of ['world-geo.js', 'geo/gb.js', 'data/gb-2024.js']) new Function('window', fs.readFileSync(path.join(__dirname, f), 'utf8').replace(/^\uFEFF/, ''))(win);
const proj = Object.values(win).map(v => v && v.proj).find(Boolean);           // สูตรฉายเดียวกับแผนที่โลก
if (!proj) throw new Error('ไม่เจอค่า proj ใน world-geo.js');
const project = ([lon, lat]) => [lon * proj.K + proj.OX, -Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) * 180 / Math.PI * proj.K + proj.OY];

/* ---- 1) อ่านรูปเขต แล้วจับคู่กับเขตในข้อมูลผลเลือกตั้ง ---- */
const feats = fs.readdirSync(process.argv[2]).flatMap(f => JSON.parse(fs.readFileSync(path.join(process.argv[2], f), 'utf8')).features);
const norm = s => s.toLowerCase().replace(/&/g, 'and').normalize('NFD').replace(/[^a-z]/g, '');
const byName = new Map(feats.map(f => [norm(f.properties.PCON24NM), f]));
const shapes = win.EWORLD_DATA['gb-2024'].districts.map(d => {
  const f = byName.get(norm(d.name));
  if (!f) throw new Error('ไม่เจอรูปเขต: ' + d.name);
  byName.delete(norm(d.name));
  return { no: d.no, region: d.region,
    rings: (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).flat().map(r => r.slice(0, -1)) };
});
if (byName.size) throw new Error('มีรูปเขตที่ไม่มีในข้อมูล: ' + [...byName.keys()].join(', '));

/* ---- 2) ตัดเส้นขอบเป็นท่อนที่จุดซึ่งเขตมาชนกัน แล้วลดจุดทีละท่อน (ท่อนเดียวกัน = ผลเดียวกันเสมอ) ---- */
const id = p => p[0] + ',' + p[1];
const edge = (a, b) => a < b ? a + '|' + b : b + '|' + a;
const near = new Map();                                       // จุด → เพื่อนบ้านทั้งหมดจากทุกเขต เกิน 2 = จุดที่เส้นแยก
const touch = new Map();                                      // จุด → ภาคที่ใช้จุดนี้
const owners = new Map();                                     // เส้นย่อย → ภาคของเขตที่ใช้เส้นนี้ (1 = ชายฝั่ง, 2 = รอยต่อ)
const at = (map, k, make) => map.get(k) || map.set(k, make()).get(k);
for (const s of shapes) for (const r of s.rings) r.forEach((p, i) => {
  const k = id(p), next = id(r[(i + 1) % r.length]);
  at(near, k, () => new Set()).add(next).add(id(r[(i + r.length - 1) % r.length]));
  at(touch, k, () => new Set()).add(s.region);
  at(owners, edge(k, next), () => []).push(s.region);
});
function rdp(pts, eps) {
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const todo = [[0, pts.length - 1]];
  while (todo.length) {
    const [a, b] = todo.pop(), [x1, y1] = pts[a], dx = pts[b][0] - x1, dy = pts[b][1] - y1, len = dx * dx + dy * dy;
    let far = eps, at = -1;
    for (let i = a + 1; i < b; i++) {
      const t = len ? Math.max(0, Math.min(1, ((pts[i][0] - x1) * dx + (pts[i][1] - y1) * dy) / len)) : 0;
      const d = Math.hypot(pts[i][0] - x1 - t * dx, pts[i][1] - y1 - t * dy);
      if (d > far) { far = d; at = i; }
    }
    if (at > 0) { keep[at] = 1; todo.push([a, at], [at, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
// ระยะคลาดเคลื่อนที่ยอมได้ต่อภาค (1 หน่วยแผนที่ ≈ 0.7 กม.): ลอนดอนเขตเล็กและซูมลึกกว่า จึงเก็บละเอียดกว่า · สกอตแลนด์ชายฝั่งยาวมาก จึงเก็บหยาบกว่า
// เส้นที่สองภาคใช้ร่วมกันใช้ค่าละเอียดกว่าของสองฝั่ง ทั้งระยะคลาดเคลื่อนและทศนิยม
const fine = region => region === 'LDN';
const EPS = { LDN: .03, SCT: .18 };
const COAST = 1;                                              // ชายฝั่งของเส้นขอบภาค (ไม่ต้องชนกับอะไร) เก็บหยาบกว่าเส้นเขต ไฟล์จะได้ไม่หนัก
const put = p => Object.assign(project(p), { f: [...touch.get(id(p))].some(fine) ? 100 : 10 });
const snap = p => p.map(v => Math.round(v * p.f) / p.f);
// → ท่อนเส้นเรียงตามวง: pts = จุดที่ลดแล้ว, raw = จุดเต็ม, own = ภาคของเขตสองฝั่ง, from/to = จุดปลาย
function ringArcs(ring) {
  const n = ring.length;
  let start = ring.findIndex(p => near.get(id(p)).size > 2);
  const lone = start < 0;                                     // วงที่ไม่มีจุดแยก (เกาะ): แบ่งครึ่งที่จุดไกลสุดแทน
  if (lone) start = 0;
  const pts = ring.slice(start).concat(ring.slice(0, start), [ring[start]]);
  const cuts = pts.map((p, i) => i).filter(i => i === 0 || i === n || (!lone && near.get(id(pts[i])).size > 2));
  if (lone) cuts.splice(1, 0, pts.reduce((m, p, i) => Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]) > Math.hypot(pts[m][0] - pts[0][0], pts[m][1] - pts[0][1]) ? i : m, 0));
  const out = [];
  for (let i = 1; i < cuts.length; i++) {
    let arc = pts.slice(cuts[i - 1], cuts[i] + 1);
    const from = id(arc[0]), to = id(arc[arc.length - 1]), own = owners.get(edge(from, id(arc[1])));
    const back = from > to;                                   // ไล่ทางเดียวกันทั้งสองเขต ผลลดจุดจะตรงกัน
    if (back) arc = arc.reverse();
    const raw = arc.map(put), slim = rdp(raw, Math.min(...own.map(r => EPS[r] || .09))).map(snap);
    if (back) { raw.reverse(); slim.reverse(); }
    out.push({ from, to, own, raw, pts: slim });
  }
  return out;
}
const area = r => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;

/* ---- 3) จุดวางหมุด = จุดในเขตที่ห่างขอบมากที่สุด ---- */
function depth(rings, x, y) {
  let inside = false, best = Infinity;
  for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, ay] = r[j], dx = r[i][0] - ax, dy = r[i][1] - ay;
    if ((ay > y) !== (ay + dy > y) && x < dx * (y - ay) / dy + ax) inside = !inside;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return inside ? best : -best;
}
function pinPoint(rings, [x0, y0, x1, y1]) {
  let best = [-Infinity], step = Math.max(x1 - x0, y1 - y0) / 14, box = [x0, y0, x1, y1];
  for (let pass = 0; pass < 3; pass++) {
    for (let y = box[1]; y <= box[3]; y += step) for (let x = box[0]; x <= box[2]; x += step) { const d = depth(rings, x, y); if (d > best[0]) best = [d, x, y]; }
    box = [best[1] - step, best[2] - step, best[1] + step, best[2] + step]; step /= 4;
  }
  return best;
}

/* ---- 4) เขียนเส้นเขต: path แบบพิกัดต่อเนื่อง (l dx dy) ---- */
const regions = {}, edges = {}; let vertices = 0;
for (const s of shapes) {
  const arcs = s.rings.map(ringArcs), tiny = fine(s.region) ? .02 : .5;
  (edges[s.region] = edges[s.region] || []).push(...arcs.flat().filter(a => a.own.filter(r => r === s.region).length === 1));   // อีกฝั่งไม่ใช่เขตในภาคเดียวกัน = ขอบภาค
  const f = s.rings.flat().some(p => [...touch.get(id(p))].some(fine)) ? 100 : 10;
  let rings = arcs.map(r => r.flatMap(a => a.pts.slice(0, -1)).map(p => p.map(v => Math.round(v * f))))
    .map(r => r.filter((p, i) => { const q = r[(i + r.length - 1) % r.length]; return p[0] !== q[0] || p[1] !== q[1]; }))
    .filter(r => r.length > 2).sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
  rings = rings.filter((r, i) => !i || Math.abs(area(r)) / f / f >= tiny);   // เกาะเล็กกว่าที่จอแสดงได้ ไม่เก็บ
  const num = v => String(v / f).replace(/^(-?)0\./, '$1.');
  const join = a => a.reduce((t, v, i) => t + (i && v[0] !== '-' && !(v[0] === '.' && a[i - 1].includes('.')) ? ' ' : '') + v, '');   // ".5.7" = .5 กับ .7 ตามไวยากรณ์ SVG
  const p = rings.map(r => 'M' + join(r[0].map(num)) + 'l' + join(r.slice(1).flatMap((q, i) => [num(q[0] - r[i][0]), num(q[1] - r[i][1])])) + 'z').join('');
  const real = rings.map(r => r.map(q => q.map(v => v / f)));
  const box = pts => [Math.min(...pts.map(q => q[0])), Math.min(...pts.map(q => q[1])), Math.max(...pts.map(q => q[0])), Math.max(...pts.map(q => q[1]))];
  const mb = box(real[0]), hit = r => { const b = box(r); return b[0] < mb[2] && b[2] > mb[0] && b[1] < mb[3] && b[3] > mb[1]; };
  const c = pinPoint(real.filter(hit), mb).slice(1).map(v => Math.round(v * 100) / 100);   // รวมรูตรงกลาง (York Outer ล้อม York Central) แต่ไม่รวมเกาะไกล
  (regions[s.region] = regions[s.region] || []).push({ no: s.no, d: p, c });
  vertices += rings.flat().length;
}
// ONS บังคับข้อความเครดิตสองประโยคในหัวไฟล์ข้างล่าง (ห้ามแปลหรือย่อ) https://www.ons.gov.uk/methodology/geography/licences
fs.writeFileSync(OUT, `/* world/subgeo/gb.js — เส้นแบ่งเขตเลือกตั้ง 650 เขต สหราชอาณาจักร (ก.ค. 2024) · สร้างจาก build-gb-shapes.js
   Source: Office for National Statistics licensed under the Open Government Licence v.3.0
   Contains OS data © Crown copyright and database right 2024 */
window.EWORLD_SUBGEO=window.EWORLD_SUBGEO||{};window.EWORLD_SUBGEO.gb={credit:'ONS Open Geography Portal (OGL v3.0, July 2024)',regions:{
${Object.entries(regions).map(([k, v]) => k + ':[\n' + v.map(x => JSON.stringify(x)).join(',\n') + ']').join(',\n')}
}};
`);
console.log(`${path.basename(OUT)}: ${Object.values(regions).flat().length} เขต · ${vertices} จุด · ${(fs.statSync(OUT).size / 1024).toFixed(0)} KB`);

/* ---- 5) เขียนเส้นขอบภาค: ต่อท่อนขอบเป็นวง รอยต่อภาคใช้จุดเดียวกับเส้นเขต ชายฝั่งลดจุดเพิ่ม ---- */
const geo = win.EWORLD_COUNTRY_GEO.gb; let outline = 0;
geo.subCredit = 'ONS Open Geography Portal';              // ที่มาแผนที่ท้ายแผง ขึ้นแทน mapCredit ของทุกปี
for (const reg of geo.regions) {
  const from = new Map();
  for (const a of edges[reg.id]) at(from, a.from, () => []).push({ to: a.to, pts: a.own.length > 1 ? a.pts : rdp(a.raw, COAST).map(snap) });
  const rings = [];
  for (const k of from.keys()) while (from.get(k).length) {
    const ring = [];
    let a = from.get(k).pop(), end;
    do { ring.push(...a.pts.slice(0, -1)); end = a.to; } while (end !== k && (a = from.get(end).pop()));
    if (end !== k) throw new Error('เส้นขอบภาคต่อไม่ครบวง: ' + reg.id);
    rings.push(ring.filter((p, i) => { const q = ring[(i + ring.length - 1) % ring.length]; return p[0] !== q[0] || p[1] !== q[1]; }));
  }
  rings.sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
  const keep = rings.filter((r, i) => !i || (r.length > 2 && Math.abs(area(r)) >= 4));   // เกาะเล็กกว่า 4 ตารางหน่วย (≈ 2 ตร.กม.) ไม่เก็บ
  reg.d = keep.map(r => 'M' + r.map(p => p.join(',')).join('L') + 'Z').join('');
  outline += keep.flat().length;
}
fs.writeFileSync(GEO, `/* world/geo/gb.js — เส้นขอบ 12 ภาค สหราชอาณาจักร · ช่อง d สร้างจาก build-gb-shapes.js (ต่อจากเส้นเขตใน subgeo/gb.js)
   Source: Office for National Statistics licensed under the Open Government Licence v.3.0
   Contains OS data © Crown copyright and database right 2024 */
window.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.gb=${JSON.stringify(geo)};
`);
console.log(`geo/gb.js: ${geo.regions.length} ภาค · ${outline} จุด · ${(fs.statSync(GEO).size / 1024).toFixed(0)} KB`);
