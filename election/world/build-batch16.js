/* ============================================================================
   election/world/build-batch16.js
   สร้างชุดแผนที่รายจังหวัด/เขต + ผลเลือกตั้งล่าสุด Batch 16 (6 ประเทศ -> รวม 94 ประเทศ!):
   - บัลแกเรีย (bg)             : 28 จังหวัด (จาก 31 MIR ทางการ CIK) + รัฐสภา เม.ย. 2026 (240 ที่นั่ง · PB 131!)
   - สโลวีเนีย (si)             : 8 เขตเลือกตั้ง (ยุบจาก 212 เทศบาล) + รัฐสภา มี.ค. 2026 (90 ที่นั่ง · GS 29 vs SDS 28)
   - ไลบีเรีย (lr)              : 15 เคาน์ตี + วุฒิสภา ต.ค. 2023 (15 ที่นั่งเลือกตั้งรายเคาน์ตี)
   - เซนต์วินเซนต์ฯ (vc)       : 6 แพริช (จาก 15 เขตเลือกตั้ง) + สภา พ.ย. 2025 (15 ที่นั่ง · NDP โค่น ULP 14–1!)
   - เกรนาดา (gd)              : 7 แพริช/หมู่เกาะ (จาก 15 เขต) + สภา มิ.ย. 2022 (15 ที่นั่ง · NDC 9 vs NNP 6)
   - แอนติกาและบาร์บูดา (ag)   : 7 แพริช/บาร์บูดา (จาก 17 เขต) + สภา ม.ค. 2023 (17 ที่นั่ง · ABLP 9 vs UPP 6)
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SRC10 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch10';
const SRC11 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch11';
const SRC12 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch12';
const SRC15 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch15';
const SRC16 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch16';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
function mercY(lat) {
  const cl = Math.max(-62, Math.min(82, lat));
  return Math.log(Math.tan(Math.PI / 4 + (cl * DEG2RAD) / 2)) * RAD2DEG;
}
const TH_MIN_LON = 97.3452, TH_MAX_LON = 105.6394;
const TH_MIN_LAT = 5.6129,  TH_MAX_LAT = 20.4648;
const K = ((748 - 12) / (TH_MAX_LON - TH_MIN_LON) + (1364.7 - 12) / (mercY(TH_MAX_LAT) - mercY(TH_MIN_LAT))) / 2;
const OX = 380 - ((TH_MIN_LON + TH_MAX_LON) / 2) * K;
const OY = 688.35 + ((mercY(TH_MIN_LAT) + mercY(TH_MAX_LAT)) / 2) * K;
function project(lon, lat) { return [lon * K + OX, -mercY(lat) * K + OY]; }

function rdp(pts, eps) {
  if (pts.length <= 3 || eps <= 0) return pts;
  const sqEps = eps * eps;
  const keep = new Uint8Array(pts.length);
  keep[0] = 1; keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [x1, y1] = pts[a], [x2, y2] = pts[b];
    const dx = x2 - x1, dy = y2 - y1, len2 = dx * dx + dy * dy;
    let maxD = 0, idx = -1;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = pts[i];
      let d2;
      if (len2 === 0) d2 = (px - x1) ** 2 + (py - y1) ** 2;
      else {
        const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
        d2 = (px - (x1 + t * dx)) ** 2 + (py - (y1 + t * dy)) ** 2;
      }
      if (d2 > maxD) { maxD = d2; idx = i; }
    }
    if (maxD > sqEps && idx !== -1) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  const out = [];
  for (let i = 0; i < pts.length; i++) if (keep[i]) out.push(pts[i]);
  return out;
}

function ringAreaAndCentroid(pts) {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [x0, y0] = pts[j], [x1, y1] = pts[i];
    const f = x0 * y1 - x1 * y0;
    a += f; cx += (x0 + x1) * f; cy += (y0 + y1) * f;
  }
  a *= 0.5;
  if (Math.abs(a) < 1e-6) {
    return { area: 0, cx: pts.reduce((s, p) => s + p[0], 0) / pts.length, cy: pts.reduce((s, p) => s + p[1], 0) / pts.length };
  }
  return { area: Math.abs(a), cx: cx / (6 * a), cy: cy / (6 * a) };
}

function fmt(n, dec) {
  const f = Math.pow(10, dec);
  const v = Math.round(n * f) / f;
  return Object.is(v, -0) ? '0' : String(v);
}

function buildPolysToPath(geoms, eps, minArea, dec) {
  const geomList = Array.isArray(geoms) ? geoms : [geoms];
  const rawPolys = [];
  for (const geom of geomList) {
    if (geom.type === 'Polygon') rawPolys.push(geom.coordinates);
    else if (geom.type === 'MultiPolygon') rawPolys.push(...geom.coordinates);
  }
  const parts = [];
  let bestArea = -1, bestC = [0, 0], totalArea = 0;
  let bMinX = Infinity, bMinY = Infinity, bMaxX = -Infinity, bMaxY = -Infinity;

  const scored = rawPolys.map(poly => {
    const proj = (poly[0] || []).map(([lon, lat]) => project(lon, lat));
    return { poly, rc: ringAreaAndCentroid(proj) };
  }).sort((a, b) => b.rc.area - a.rc.area);

  for (let pi = 0; pi < scored.length; pi++) {
    const { poly } = scored[pi];
    for (let rIdx = 0; rIdx < poly.length; rIdx++) {
      const proj = poly[rIdx].map(([lon, lat]) => project(lon, lat));
      const rc = ringAreaAndCentroid(proj);
      if (pi > 0 && rIdx === 0 && rc.area < minArea) continue;
      if (rIdx > 0 && rc.area < minArea * 2) continue;
      const simp = rdp(proj, pi === 0 && rc.area < 400 ? Math.min(eps, 0.3) : eps);
      if (simp.length < 3) continue;
      if (rIdx === 0) {
        totalArea += rc.area;
        if (rc.area > bestArea) { bestArea = rc.area; bestC = [rc.cx, rc.cy]; }
      }
      for (const [x, y] of simp) {
        if (x < bMinX) bMinX = x; if (x > bMaxX) bMaxX = x;
        if (y < bMinY) bMinY = y; if (y > bMaxY) bMaxY = y;
      }
      let d = 'M' + fmt(simp[0][0], dec) + ',' + fmt(simp[0][1], dec);
      for (let i = 1; i < simp.length; i++) d += 'L' + fmt(simp[i][0], dec) + ',' + fmt(simp[i][1], dec);
      d += 'Z';
      parts.push(d);
    }
  }
  return {
    d: parts.join(''),
    c: [Math.round(bestC[0]), Math.round(bestC[1])],
    bb: [Math.round(bMinX), Math.round(bMinY), Math.round(bMaxX), Math.round(bMaxY)],
    a: Math.round(totalArea)
  };
}

function unionOuterRings(features) {
  const edgeMap = new Map();
  const ptStore = new Map();
  const keyOf = ([lon, lat]) => {
    const k = `${Math.round(lon * 4000)},${Math.round(lat * 4000)}`;
    if (!ptStore.has(k)) ptStore.set(k, [lon, lat]);
    return k;
  };
  for (const f of features) {
    const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    for (const poly of polys) {
      const ring = poly[0];
      for (let i = 0; i < ring.length - 1; i++) {
        const a = keyOf(ring[i]), b = keyOf(ring[i + 1]);
        if (a === b) continue;
        const rev = `${b}|${a}`, fwd = `${a}|${b}`;
        if (edgeMap.has(rev)) edgeMap.delete(rev);
        else edgeMap.set(fwd, [a, b]);
      }
    }
  }
  const adj = new Map();
  for (const [a, b] of edgeMap.values()) {
    if (!adj.has(a)) adj.set(a, []);
    adj.get(a).push(b);
  }
  const rings = [];
  const used = new Set();
  for (const [k, [start, next]] of edgeMap.entries()) {
    if (used.has(k)) continue;
    const chain = [start];
    let cur = start, nxt = next, guard = 0;
    while (nxt && guard++ < 80000) {
      used.add(`${cur}|${nxt}`);
      chain.push(nxt);
      if (nxt === start) break;
      const outs = (adj.get(nxt) || []).filter(v => !used.has(`${nxt}|${v}`));
      cur = nxt; nxt = outs[0];
    }
    if (chain.length >= 4 && chain[0] === chain[chain.length - 1]) rings.push(chain.map(id => ptStore.get(id)));
  }
  if (!rings.length) return { type: 'MultiPolygon', coordinates: features.flatMap(f => f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) };
  return { type: 'MultiPolygon', coordinates: rings.map(r => [r]) };
}

function normStr(s) {
  return String(s || '')
    .replace(/[Đđ]/g, 'd').replace(/[ČĆčć]/g, 'c').replace(/[Šš]/g, 's').replace(/[Žž]/g, 'z')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`–—\-/.]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanCell(raw) {
  let s = String(raw || '').replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*\/>/gi, '').replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '').replace(/\{\{efn\|[\s\S]*?\}\}/gi, '').trim();
  let depth = 0, barIdx = -1;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '{' || ch === '[') depth++;
    else if (ch === '}' || ch === ']') depth = Math.max(0, depth - 1);
    else if (ch === '|' && depth === 0) { barIdx = i; break; }
  }
  if (barIdx >= 0 && /^(?:style|align|class|scope|colspan|rowspan|width|bgcolor|data-sort|valign)/i.test(s.slice(0, barIdx).trim())) {
    s = s.slice(barIdx + 1);
  }
  return s
    .replace(/\[\[(?:File|Image):[^\]]+\]\]/gi, '')
    .replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, '$1')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/\{\{[^{}]*\}\}/g, '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/'''?/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseIntSafe(s) { const m = String(s || '').replace(/[\s,]/g, '').match(/-?\d+/); return m ? parseInt(m[0], 10) : 0; }
function parseFloatSafe(s) { const m = String(s || '').replace(/,/g, '.').match(/-?\d+(?:\.\d+)?/); return m ? parseFloat(m[0]) : 0; }

/* ============================================================================
   1) BULGARIA (bg) — 28 Oblasts (from 31 official CIK MIRs) · Apr 19, 2026 (240 seats)
   ========================================================================== */
function buildBulgaria() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC10, 'bg-adm1.geojson'), 'utf8'));
  const BG_TH = {
    'Sofia City': 'กรุงโซเฟีย (เมืองหลวง)', 'Sofia': 'จังหวัดโซเฟีย', 'Plovdiv': 'พลอฟดิฟ',
    'Varna': 'วาร์นา', 'Burgas': 'บูร์กัส', 'Stara Zagora': 'สตาราซาโกรา', 'Blagoevgrad': 'บลาโกเอฟกราด',
    'Ruse': 'รูเซ', 'Pleven': 'เพลเวน', 'Veliko Tarnovo': 'เวลิโกทาร์โนโว', 'Pazardzhik': 'ปาซาร์จิก',
    'Haskovo': 'ฮาสโกโว', 'Sliven': 'สลีเวน', 'Shumen': 'ชูเมน', 'Dobrich': 'โดบริช',
    'Kardzhali': 'คาร์จาลี', 'Vratsa': 'วรัตซา', 'Montana': 'มอนทานา', 'Lovech': 'โลเวช',
    'Kyustendil': 'คิวสเตนดิล', 'Pernik': 'แปร์นิก', 'Gabrovo': 'กาโบรโว', 'Yambol': 'ยัมบอล',
    'Razgrad': 'รัซกราด', 'Targovishte': 'ทาร์โกวิชเต', 'Silistra': 'ซิลิสตรา', 'Smolyan': 'สโมลยัน', 'Vidin': 'วิดิน'
  };
  const MIR_TO_OBL = {
    '01':'Blagoevgrad','02':'Burgas','03':'Varna','04':'Veliko Tarnovo','05':'Vidin','06':'Vratsa',
    '07':'Gabrovo','08':'Dobrich','09':'Kardzhali','10':'Kyustendil','11':'Lovech','12':'Montana',
    '13':'Pazardzhik','14':'Pernik','15':'Pleven','16':'Plovdiv','17':'Plovdiv','18':'Razgrad',
    '19':'Ruse','20':'Silistra','21':'Sliven','22':'Smolyan','23':'Sofia City','24':'Sofia City',
    '25':'Sofia City','26':'Sofia','27':'Stara Zagora','28':'Targovishte','29':'Haskovo','30':'Shumen','31':'Yambol'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const en = f.properties.shapeName;
    const isTiny = en === 'Sofia City';
    const g = buildPolysToPath(f.geometry, isTiny ? 0.6 : 1.5, 4, 0);
    regions.push({ id: en, en, th: BG_TH[en] || en, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => (a.id === 'Sofia City' ? 1 : b.id === 'Sofia City' ? -1 : a.en.localeCompare(b.en, 'en')));
  const geoObj = { code: 'bg', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/bg.js — แผนที่ 28 จังหวัด บัลแกเรีย */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.bg=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/bg.js'), geoOut, 'utf8');
  console.log(`BG geo: ${regions.length} oblasts, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const mapBGParty = txt => {
    if (/ПРОГРЕСИВНА БЪЛГАРИЯ/i.test(txt)) return 'PB';
    if (/ГЕРБ-СДС/i.test(txt)) return 'GERB';
    if (/ПРОДЪЛЖАВАМЕ ПРОМЯНАТА/i.test(txt)) return 'PPDB';
    if (/Движение за права и свободи/i.test(txt)) return 'DPS';
    if (/ВЪЗРАЖДАНЕ/i.test(txt)) return 'REV';
    if (/ПП МЕЧ/i.test(txt)) return 'MECH';
    if (/БСП/i.test(txt)) return 'BSP';
    if (/ВЕЛИЧИЕ/i.test(txt)) return 'VEL';
    return 'OTH';
  };
  const partyMeta = {
    PB:   { short: 'บัลแกเรีย ก้าวหน้า (PB · รูเมน ราเดฟ)', en: 'Progressive Bulgaria (PB)', color: '#16A34A' },
    GERB: { short: 'พรรค GERB–SDS (บอริซอฟ)', en: 'GERB–SDS', color: '#0284C7' },
    PPDB: { short: 'แนวร่วม PP–DB (ปฏิรูปโปร-อียู)', en: 'PP–DB', color: '#2563EB' },
    DPS:  { short: 'พรรค DPS (สิทธิและเสรีภาพ)', en: 'Movement for Rights & Freedoms (DPS)', color: '#7C3AED' },
    REV:  { short: 'พรรคฟื้นฟู (Revival / Vazrazhdane)', en: 'Revival (Vazrazhdane)', color: '#1E293B' },
    MECH: { short: 'พรรค MECh', en: 'MECh', color: '#F97316' },
    BSP:  { short: 'พรรคสังคมนิยม BSP', en: 'BSP – United Left', color: '#DC2626' },
    VEL:  { short: 'พรรค Velichie', en: 'Velichie', color: '#EAB308' },
    OTH:  { short: 'พรรคอื่นๆ', en: 'Others', color: '#64748B' }
  };

  const mirs = JSON.parse(fs.readFileSync(path.join(SRC16, 'bg-2026-mirs.json'), 'utf8'));
  const perObl = {};
  for (const r of regions) perObl[r.id] = { votes: {}, seats: {} };
  let sumBGSeats = 0, sumBGVotes = 0;

  for (const [mid, html] of Object.entries(mirs)) {
    const obl = MIR_TO_OBL[mid];
    if (!obl) throw new Error('Unmapped BG MIR: ' + mid);
    for (const m of html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const cells = [...m[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(c => c[1].replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim());
      if (cells.length >= 4 && /^\d+$/.test(cells[0])) {
        const pName = cells[1].replace(/\s*разпределение на предпочитанията\s*$/i, '').trim();
        const code = mapBGParty(pName);
        const v = parseInt(cells[2].replace(/[^\d]/g, ''), 10) || 0;
        const s = cells[4] ? (parseInt(cells[4].replace(/[^\d]/g, ''), 10) || 0) : 0;
        perObl[obl].votes[code] = (perObl[obl].votes[code] || 0) + v;
        if (s > 0) perObl[obl].seats[code] = (perObl[obl].seats[code] || 0) + s;
        sumBGVotes += v; sumBGSeats += s;
      }
    }
  }
  console.log(`BG 2026 CIK parsed: 31 MIRs -> 28 oblasts, seats=${sumBGSeats}/240, domesticVotes=${sumBGVotes}`);
  if (sumBGSeats !== 240 || sumBGVotes > 3238063) throw new Error(`BG audit failed: seats=${sumBGSeats}, votes=${sumBGVotes}`);

  const regionStats = {};
  const winCount = {};
  for (const r of regions) {
    const pd = perObl[r.id];
    const totV = Object.values(pd.votes).reduce((s, x) => s + x, 0);
    const totS = Object.values(pd.seats).reduce((s, x) => s + x, 0);
    const entries = Object.keys(pd.votes).map(code => ({
      code,
      votes: pd.votes[code],
      seats: pd.seats[code] || 0,
      pct: Math.round((pd.votes[code] / totV) * 10000) / 100
    })).sort((a, b) => b.votes - a.votes);
    const lead = entries.find(e => e.code !== 'OTH') || entries[0];
    const runner = entries.find(e => e.code !== lead.code && e.code !== 'OTH') || entries[1];
    const mix = entries.filter(e => e.seats > 0).sort((a, b) => b.seats - a.seats).map(({ code, seats }) => ({ code, seats }));
    winCount[lead.code] = (winCount[lead.code] || 0) + 1;
    const extra = r.id === 'Sofia City' ? {
      noteTh: 'รวมผล 3 เขตเลือกตั้งกรุงโซเฟีย (MIR 23, 24 และ 25)',
      noteEn: 'Combines all 3 Sofia City multi-member districts (MIR 23, 24 & 25)'
    } : r.id === 'Plovdiv' ? {
      noteTh: 'รวมผลเขตเมืองพลอฟดิฟ (MIR 16) และจังหวัดพลอฟดิฟ (MIR 17)',
      noteEn: 'Combines Plovdiv City (MIR 16) and Plovdiv Province (MIR 17)'
    } : {};
    regionStats[r.id] = {
      seats: totS,
      winner: lead.code,
      totalVotes: totV,
      mix,
      marginPct: Math.round(Math.abs(lead.pct - runner.pct) * 100) / 100,
      ...extra,
      candidates: entries.slice(0, 6).map(x => ({
        code: x.code,
        name: `${partyMeta[x.code].short}${x.seats > 0 ? ' · ' + x.seats + ' ที่นั่ง' : ''}`,
        votes: x.votes,
        pct: x.pct
      }))
    };
  }
  console.log('BG oblast winners (28):', winCount);

  const dataObj = {
    code: 'bg', year: '2026', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งรัฐสภาบัลแกเรีย 2026', titleEn: '2026 Bulgarian Parliamentary Election',
    dateTh: '19 เมษายน 2026 · สมัชชาแห่งชาติ 240 ที่นั่ง', dateEn: '19 April 2026 · National Assembly (240 seats)',
    systemTh: 'สมัชชาแห่งชาติ 240 ที่นั่ง · สัดส่วนบัญชีรายชื่อใน 31 เขตเลือกตั้ง (28 จังหวัด · เกณฑ์เข้าสภา 4% · เกณฑ์ข้างมาก 121)',
    systemEn: 'National Assembly · 240 PR seats across 31 MIRs / 28 oblasts (4% threshold · 121 majority)',
    noteTh: `จุดเปลี่ยนยุติวิกฤตการเมือง 5 ปีของบัลแกเรีย (ข้อมูลทางการ CIK): แนวร่วม "บัลแกเรีย ก้าวหน้า" (Progressive Bulgaria) ของอดีต ปธน. รูเมน ราเดฟ ชนะถล่มทลายเกินครึ่งสภา 131/240 ที่นั่ง (44.59% · กวาด ${winCount.PB || 0} จาก 28 จังหวัดทั่วประเทศ) เหนือพรรค GERB–SDS (39 ที่นั่ง · 13.39%), PP–DB (37 ที่นั่ง · 12.62%), DPS (21 ที่นั่ง · ครองจังหวัดคาร์จาลี) และ Revival (12 ที่นั่ง)`,
    noteEn: `Ending five years of parliamentary deadlock (official CIK results): former president Rumen Radev's Progressive Bulgaria won an outright majority with 131/240 seats (44.59%, carrying ${winCount.PB || 0} of 28 oblasts), ahead of GERB–SDS (39), PP–DB (37), DPS (21, winning Kardzhali), and Revival (12).`,
    sourceUrl: 'https://results.cik.bg/pe202604/rezultati/index.html',
    sourceLabelTh: 'คณะกรรมการการเลือกตั้งกลางบัลแกเรีย (CIK · ข้อมูลทางการ)',
    sourceLabelEn: 'Central Electoral Commission of Bulgaria (CIK · Official Results)',
    mapCredit: 'geoBoundaries (ADM1 · 28 Oblasts aggregated from 31 MIRs)',
    totalSeats: 240, majority: 121, totalVotes: 3238063, turnout: 50.8,
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Oblasts',
    partyMeta,
    standings: [
      { code: 'PB',   total: 131, pct: 44.59, votes: 1444920 },
      { code: 'GERB', total: 39,  pct: 13.39, votes: 433755 },
      { code: 'PPDB', total: 37,  pct: 12.62, votes: 408846 },
      { code: 'DPS',  total: 21,  pct: 7.12,  votes: 230693 },
      { code: 'REV',  total: 12,  pct: 4.26,  votes: 137940 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/bg-2026.js — ผลเลือกตั้งรัฐสภาบัลแกเรีย 2026 (28 จังหวัด · 240 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['bg-2026']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/bg-2026.js'), dataOut, 'utf8');
  console.log(`BG data: 28/28 oblasts, 240/240 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   2) SLOVENIA (si) — 8 Electoral Constituencies (dissolved from 213 ADM2) · Mar 22, 2026 (90 seats)
   ========================================================================== */
function buildSlovenia() {
  const lev = (a, b) => {
    const m = a.length, n = b.length;
    const dp = Array.from({ length: m + 1 }, (_, i) => [i]);
    for (let j = 1; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
      dp[i][j] = Math.min(dp[i-1][j]+1, dp[i][j-1]+1, dp[i-1][j-1] + (a[i-1]===b[j-1]?0:1));
    return dp[m][n];
  };

  const UE_TO_VE = {
    'idrija':1,'jesenice':1,'kamnik':1,'kranj':1,'radovljica':1,'skofja loka':1,'tolmin':1,'trzic':1,
    'ajdovscina':2,'ilirska bistrica':2,'izola':2,'koper':2,'nova gorica':2,'piran':2,'postojna':2,'sezana':2,
    'cerknica':3,'logatec':3,'vrhnika':3,'ljubljana':3,
    'domzale':4,'grosuplje':4,'kocevje':4,'litija':4,'ribnica':4,'zagorje ob savi':4,
    'celje':5,'dravograd':5,'mozirje':5,'radlje ob dravi':5,'ravne na koroskem':5,'slovenj gradec':5,'smarje pri jelsah':5,'velenje':5,'zalec':5,
    'brezice':6,'crnomelj':6,'hrastnik':6,'krsko':6,'lasko':6,'metlika':6,'novo mesto':6,'sevnica':6,'sentjur pri celju':6,'sentjur':6,'trbovlje':6,'trebnje':6,
    'maribor':7,'ruse':7,'slovenska bistrica':7,'slovenske konjice':7,
    'gornja radgona':8,'lenart':8,'lendava':8,'ljutomer':8,'murska sobota':8,'ormoz':8,'pesnica':8,'ptuj':8
  };
  const MANUAL_MUNI_VE = {
    'loski potok': 4, 'mezica': 5, 'prevalje': 5, 'ribnica na pohorju': 5, 'poljcane': 7,
    'sveti andrac v slov goricah': 8, 'destrnik': 8, 'trnovska vas': 8, 'cetale': 8,
    'star e': 7, 'siri': 1, 'velike la': 4, 'ormo': 8, 'sredikce ob dravi': 8,
    'mkofja loka': 1, 'gelezniki': 1, 'vencur': 1, 'trsic': 1, 'tirovnica': 1,
    'domcale': 4, 'mengel': 4, 'rmartno pri litiji': 4, 'ikofljica': 4, 'sodracica': 4,
    'valec': 5, 'voatanj': 5, 'vmartno ob paki': 5, 'ravne na korokkem': 5, 'crna na koroakem': 5,
    'lmarje pri jelcah': 5, 'podcetrtek': 5, 'rogatec': 5, 'rogatka slatina': 5, 'kozje': 5, 'bistrica ob sotli': 5,
    'lentjur': 6, 'labko': 6, 'ltore': 5, 'bretice': 6, 'krcko': 6, 'centjernej': 6, 'ckocjan': 6,
    'smarjepke toplice': 6, 'straca': 6, 'suremberk': 6, 'rube': 7, 'miklavl na dravskem polju': 7,
    'senana': 2, 'ajdovtcina': 2, 'nempeter vrtojba': 2, 'pentilj': 8, 'majrperk': 8,
    'jurkinci': 8, 'sveti tomaa': 8, 'sveti jurij ob lcavnici': 8, 'kritevci': 8, 'vertej': 8,
    'turnicce': 8, 'rogaoovci': 8, 'tigina': 8, 'hodoj': 8, 'kalovci': 8, 'goriunica': 8, 'razkrirje': 8, 'crencovci': 8
  };

  const muniToVe = { ...MANUAL_MUNI_VE };
  const ueW = fs.readFileSync(path.join(SRC16, 'sl-upravne-enote-slovenije.wiki'), 'utf8');
  for (const sec of ueW.split(/\n===\s*Upravna enota\s+/i).slice(1)) {
    const ueName = sec.slice(0, sec.indexOf('===')).trim();
    const ve = UE_TO_VE[normStr(ueName)];
    if (!ve) continue;
    muniToVe[normStr(ueName)] = ve;
    const para = sec.slice(sec.indexOf('===') + 3).split('\n\n')[0];
    for (const m of para.matchAll(/\[\[(?:Mestna\s+)?[Oo]bčina\s+([^\]|]+)(?:\|[^\]]+)?\]\]/gi)) muniToVe[normStr(m[1])] = ve;
  }
  const sez = fs.readFileSync(path.join(SRC16, 'sl-seznam-ob-in-v-sloveniji.wiki'), 'utf8');
  const sTbl = sez.slice(sez.indexOf('{|'), sez.indexOf('\n|}', sez.indexOf('{|')));
  for (let pass = 0; pass < 2; pass++) {
    for (const row of sTbl.split(/\n\|-/).slice(1)) {
      const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
      if (lines.length < 9) continue;
      const mName = normStr(cleanCell(lines[0].slice(1)));
      const parent = normStr(cleanCell(lines[8].slice(1)).split(',')[0]);
      if (!muniToVe[mName]) {
        const ve = UE_TO_VE[mName] || UE_TO_VE[parent] || muniToVe[parent];
        if (ve) muniToVe[mName] = ve;
      }
    }
  }

  const SI_META = {
    1: ['VE1', 'กรานย์ (Kranj · เขต 1)', 'Kranj (VE 1)'],
    2: ['VE2', 'ปอสตอยนา (Postojna · เขต 2)', 'Postojna (VE 2)'],
    3: ['VE3', 'ลูบลิยานา เซ็นเตอร์ (เขต 3)', 'Ljubljana Center (VE 3)'],
    4: ['VE4', 'ลูบลิยานา เบซิกราด (เขต 4)', 'Ljubljana Bežigrad (VE 4)'],
    5: ['VE5', 'เซลเย (Celje · เขต 5)', 'Celje (VE 5)'],
    6: ['VE6', 'โนโวเมสโต (Novo Mesto · เขต 6)', 'Novo Mesto (VE 6)'],
    7: ['VE7', 'มาริบอร์ (Maribor · เขต 7)', 'Maribor (VE 7)'],
    8: ['VE8', 'พทุย (Ptuj · เขต 8)', 'Ptuj (VE 8)']
  };
  const ROW_TO_VE = {
    'kranj': 'VE1', 'postojna': 'VE2', 'ljubljana center': 'VE3', 'ljubljana bezigrad': 'VE4',
    'celje': 'VE5', 'novo mesto': 'VE6', 'maribor': 'VE7', 'ptuj': 'VE8'
  };

  const siGj = JSON.parse(fs.readFileSync(path.join(SRC15, 'si-adm2.geojson'), 'utf8'));
  const buckets = { 1:[], 2:[], 3:[], 4:[], 5:[], 6:[], 7:[], 8:[] };
  const refKeys = Object.keys(muniToVe);
  for (const f of siGj.features) {
    const raw = f.properties.shapeName;
    const k = normStr(raw.split('/')[0]);
    let ve = muniToVe[k];
    if (!ve) {
      let bestK = '', bestD = 999;
      for (const c of refKeys) { const d = lev(k, c); if (d < bestD) { bestD = d; bestK = c; } }
      if (bestD <= Math.max(2, Math.floor(k.length * 0.35))) ve = muniToVe[bestK];
    }
    if (!ve) throw new Error('Unmapped SI muni: ' + raw);
    buckets[ve].push(f);
  }

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let v = 1; v <= 8; v++) {
    const [id, th, en] = SI_META[v];
    const dissolved = unionOuterRings(buckets[v]);
    const g = buildPolysToPath(dissolved, 0.8, 3, 1);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  const geoObj = { code: 'si', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/si.js — แผนที่ 8 เขตเลือกตั้ง สโลวีเนีย */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.si=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/si.js'), geoOut, 'utf8');
  console.log(`SI geo: ${regions.length} constituencies (from 213 munis), ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  // Parse turnout by constituency from sl.wiki
  const slW = fs.readFileSync(path.join(SRC15, 'sl-dr-avnozborske-volitve-v-sloveniji-2026.wiki'), 'utf8');
  const tSec = slW.indexOf('Po volilnih enotah');
  const tTbl = slW.slice(slW.indexOf('{|', tSec), slW.indexOf('\n|}', tSec));
  const turnMap = {};
  for (const row of tTbl.split(/\n\|-/).slice(1)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 4) continue;
    const vid = ROW_TO_VE[normStr(cleanCell(lines[0].slice(1)))];
    if (vid) turnMap[vid] = parseFloatSafe(cleanCell(lines[3].slice(1)));
  }

  // Parse exact constituency votes from si-2026.wiki
  const siW = fs.readFileSync(path.join(SRC11, 'si-2026.wiki'), 'utf8');
  const csStart = siW.indexOf('=== Constituency results ===');
  const csTbl = siW.slice(siW.indexOf('{|', csStart), siW.indexOf('\n|}', csStart));
  const SI_COLS = ['GS', 'SDS', 'SA', 'SD', 'DEM', 'LV', 'RES', 'OTH'];
  const partyMeta = {
    GS:  { short: 'ขบวนการเสรีภาพ (GS · โรเบิร์ต โกลอบ)', en: 'Freedom Movement (GS)', color: '#0284C7' },
    SDS: { short: 'ประชาธิปไตยสโลวีเนีย (SDS · ยานชา)', en: 'Slovenian Democratic Party (SDS)', color: '#EAB308' },
    SA:  { short: 'กลุ่ม Skupaj v Akcijo (NSi–SLS–FOKUS)', en: 'Skupaj v Akcijo (NSi–SLS–FOKUS)', color: '#06B6D4' },
    SD:  { short: 'โซเชียลเดโมแครต (SD)', en: 'Social Democrats (SD)', color: '#DC2626' },
    DEM: { short: 'เดโมแครต (Democrats · โลการ์)', en: 'Democrats (Anže Logar)', color: '#2563EB' },
    LV:  { short: 'แนวร่วมซ้าย-กรีน (Levica–Vesna)', en: 'Levica & Vesna', color: '#E11D48' },
    RES: { short: 'พรรค Resni.ca', en: 'Resni.ca', color: '#7C3AED' },
    OTH: { short: 'พรรคอื่นๆ (Prerod/Pirates/SNS)', en: 'Others / Minorities', color: '#64748B' }
  };

  const regionStats = {};
  const winCount = {};
  let sumSIVotes = 0;

  for (const row of csTbl.split(/\n\|-/).slice(3)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 17) continue;
    const cname = cleanCell(lines[0].slice(1));
    const vid = ROW_TO_VE[normStr(cname)];
    if (!vid) continue;
    const rawCands = [];
    let rowTot = 0;
    for (let i = 0; i < SI_COLS.length; i++) {
      const v = parseIntSafe(cleanCell(lines[1 + i * 2].slice(1)));
      rowTot += v;
      rawCands.push({ code: SI_COLS[i], votes: v });
    }
    sumSIVotes += rowTot;
    const cands = rawCands.map(c => ({
      code: c.code,
      name: partyMeta[c.code].short,
      votes: c.votes,
      pct: Math.round((c.votes / rowTot) * 10000) / 100
    })).sort((a, b) => b.votes - a.votes);
    const lead = cands.find(c => c.code !== 'OTH') || cands[0];
    const runner = cands.find(c => c.code !== lead.code && c.code !== 'OTH') || cands[1];
    winCount[lead.code] = (winCount[lead.code] || 0) + 1;
    const ljNote = vid === 'VE3' ? {
      noteTh: 'เขตเลือกตั้งที่ 3 (ลูบลิยานา เซ็นเตอร์ · 11 ที่นั่ง · เมืองหลวงลูบลิยานาแบ่งพื้นที่ระหว่างเขต 3 และเขต 4)',
      noteEn: 'Electoral Unit 3 (Ljubljana Center · 11 seats · Ljubljana municipality is split between VE 3 and VE 4)'
    } : vid === 'VE4' ? {
      noteTh: 'เขตเลือกตั้งที่ 4 (ลูบลิยานา เบซิกราด · 11 ที่นั่ง · ครอบคลุมตอนเหนือ-ตะวันออกของกรุงลูบลิยานาและปริมณฑล)',
      noteEn: 'Electoral Unit 4 (Ljubljana Bežigrad · 11 seats · covers northern/eastern Ljubljana and suburbs)'
    } : {};
    regionStats[vid] = {
      seats: 11,
      winner: lead.code,
      totalVotes: rowTot,
      turnout: turnMap[vid] || null,
      marginPct: Math.round(Math.abs(lead.pct - runner.pct) * 100) / 100,
      ...ljNote,
      candidates: cands.slice(0, 7)
    };
  }
  console.log(`SI matched: ${Object.keys(regionStats).length}/8 constituencies, domesticVotes=${sumSIVotes}, wins:`, winCount);
  if (Object.keys(regionStats).length !== 8 || sumSIVotes > 1176000) throw new Error('SI audit failed');

  const dataObj = {
    code: 'si', year: '2026', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งรัฐสภาสโลวีเนีย 2026', titleEn: '2026 Slovenian Parliamentary Election',
    dateTh: '22 มีนาคม 2026 · สภาแห่งชาติ 90 ที่นั่ง', dateEn: '22 March 2026 · National Assembly (90 seats)',
    systemTh: 'สภาแห่งชาติ 90 ที่นั่ง · สัดส่วน 8 เขตเลือกตั้ง (เขตละ 11 ที่นั่ง = 88 + โควตาชนกลุ่มน้อยอิตาลี-ฮังการี 2 · เกณฑ์ 4% · เกณฑ์ข้างมาก 46)',
    systemEn: 'National Assembly · 88 PR seats across 8 constituencies (11 each) + 2 Italian/Hungarian minority seats (4% threshold · 46 majority)',
    noteTh: 'ศึกเลือกตั้งสุดสูสีในยุโรปกลาง: พรรคขบวนการเสรีภาพ (GS) ของนายกฯ โรเบิร์ต โกลอบ เฉือนคว้าอันดับ 1 ที่ 29/90 ที่นั่ง (28.76% · ครองกรุงลูบลิยานาทั้ง 2 เขตและภาคตะวันตกปอสตอยนา) เหนือพรรค SDS ของอดีตนายกฯ ยาเนซ ยานชา ที่ได้ 28 ที่นั่ง (27.98% · นำ 5 เขตทางเหนือ-ตะวันออก: เซลเย กรานย์ มาริบอร์ โนโวเมสโต และพทุย)',
    noteEn: 'In a photo finish, PM Robert Golob\'s Freedom Movement (GS) edged ahead with 29/90 seats (28.76%, winning both Ljubljana constituencies & Postojna) vs Janez Janša\'s SDS on 28 seats (27.98%, leading 5 constituencies: Celje, Kranj, Maribor, Novo Mesto & Ptuj).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2026_Slovenian_parliamentary_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งแห่งรัฐสโลวีเนีย (DVK)',
    sourceLabelEn: 'Wikipedia / State Election Commission of Slovenia (DVK)',
    mapCredit: 'geoBoundaries (ADM2 dissolved into 8 Official Electoral Constituencies)',
    totalSeats: 90, majority: 46, totalVotes: 1175650, turnout: 70.00,
    regionUnitTh: 'เขตเลือกตั้ง', regionUnitEn: 'Constituencies',
    partyMeta,
    standings: [
      { code: 'GS',  total: 29, pct: 28.76, votes: 338102 },
      { code: 'SDS', total: 28, pct: 27.98, votes: 328923 },
      { code: 'SA',  total: 9,  pct: 9.29,  votes: 109201 },
      { code: 'SD',  total: 6,  pct: 6.73,  votes: 79175 },
      { code: 'DEM', total: 6,  pct: 6.71,  votes: 78902 },
      { code: 'LV',  total: 5,  pct: 5.71,  votes: 67183 },
      { code: 'RES', total: 5,  pct: 5.51,  votes: 64799 },
      { code: 'OTH', total: 2,  pct: 9.31,  votes: 109365 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/si-2026.js — ผลเลือกตั้งรัฐสภาสโลวีเนีย 2026 (8 เขตเลือกตั้ง · 90 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['si-2026']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/si-2026.js'), dataOut, 'utf8');
  console.log(`SI data: 8/8 constituencies, 90/90 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   3) LIBERIA (lr) — 15 Counties · Oct 10, 2023 Senate Election (15 contested seats)
   ========================================================================== */
function buildLiberia() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC10, 'lr-adm1.geojson'), 'utf8'));
  const LR_TH = {
    'Montserrado': 'มอนต์เซอร์ราโด (มอนโรเวีย · เมืองหลวง)', 'Nimba': 'นิมบา', 'Bong': 'บอง',
    'Lofa': 'โลฟา', 'Grand Bassa': 'แกรนด์บาสซา', 'Margibi': 'มาร์กีบี', 'Grand Cape Mount': 'แกรนด์เคปเมาต์',
    'Grand Gedeh': 'แกรนด์เกเดห์', 'Bomi': 'โบมี', 'Maryland': 'แมรีแลนด์', 'Sinoe': 'ซิโนเอ',
    'Gbarpolu': 'กบาร์โปลู', 'Rivercess': 'ริเวอร์เซสส์', 'River Gee': 'ริเวอร์กี', 'Grand Kru': 'แกรนด์ครู'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const en = f.properties.shapeName;
    const g = buildPolysToPath(f.geometry, 0.8, 3, 1);
    regions.push({ id: en, en, th: LR_TH[en] || en, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'en'));
  const geoObj = { code: 'lr', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/lr.js — แผนที่ 15 เคาน์ตี ไลบีเรีย */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.lr=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/lr.js'), geoOut, 'utf8');
  console.log(`LR geo: ${regions.length} counties, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const mapLRParty = txt => {
    if (/Coalition for Democratic Change/i.test(txt)) return 'CDC';
    if (/Unity Party/i.test(txt)) return 'UP';
    if (/Movement for Democracy and Reconstruction/i.test(txt)) return 'MDR';
    if (/Liberia Restoration Party/i.test(txt)) return 'LRP';
    if (/Collaborating Political Parties/i.test(txt)) return 'CPP';
    if (/People's Unification Party/i.test(txt)) return 'PUP';
    if (/Independent/i.test(txt)) return 'IND';
    return 'OTH';
  };
  const partyMeta = {
    CDC: { short: 'แนวร่วมเพื่อการเปลี่ยนแปลง (CDC · เวอาห์)', en: 'Coalition for Democratic Change (CDC)', color: '#2563EB' },
    IND: { short: 'ผู้สมัครอิสระ (Independents)', en: 'Independents', color: '#0D9488' },
    UP:  { short: 'พรรคเอกภาพ (Unity Party · โบอาไก)', en: 'Unity Party (UP)', color: '#16A34A' },
    MDR: { short: 'ขบวนการเพื่อประชาธิปไตย (MDR · นิมบา)', en: 'Movement for Democracy & Reconstruction (MDR)', color: '#F97316' },
    LRP: { short: 'พรรคฟื้นฟูไลบีเรีย (LRP)', en: 'Liberia Restoration Party (LRP)', color: '#EAB308' },
    CPP: { short: 'กลุ่มพรรคการเมืองร่วม (CPP)', en: 'Collaborating Political Parties (CPP)', color: '#7C3AED' },
    PUP: { short: 'พรรคเอกภาพประชาชน (PUP)', en: "People's Unification Party (PUP)", color: '#DC2626' },
    OTH: { short: 'พรรคอื่นๆ', en: 'Others', color: '#64748B' }
  };

  const lrW = fs.readFileSync(path.join(SRC12, 'lr-2023.wiki'), 'utf8');
  const lrSec = lrW.slice(lrW.indexOf('Senate election results by county'));
  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;

  const regionStats = {};
  const natVotes = {}, natSeats = {};
  let sumLRValid = 0, parsedLR = 0;

  const boxRe = /\{\{Election box begin[^}]*\| title = 2023 ([^\n]+?) County Senatorial[\s\S]*?\{\{Election box end\}\}/gi;
  for (const m of lrSec.matchAll(boxRe)) {
    const rid = byNorm[normStr(m[1])];
    if (!rid) throw new Error('Unmapped LR county: ' + m[1]);
    parsedLR++;
    const body = m[0];
    const pVotes = {};
    let cTot = 0, bestCode = '', bestV = -1;
    for (const cm of body.matchAll(/\{\{Election box (?:winning )?candidate[\s\S]*?\}\}/gi)) {
      const pTxt = cleanCell((cm[0].match(/\| party\s*=\s*([^\n}]+)/i) || [])[1] || '');
      const v = parseIntSafe((cm[0].match(/\| votes\s*=\s*([\d,]+)/i) || [])[1] || '0');
      const code = mapLRParty(pTxt);
      pVotes[code] = (pVotes[code] || 0) + v;
      natVotes[code] = (natVotes[code] || 0) + v;
      cTot += v;
      if (v > bestV) { bestV = v; bestCode = code; }
    }
    sumLRValid += cTot;
    natSeats[bestCode] = (natSeats[bestCode] || 0) + 1;
    const cands = Object.entries(pVotes)
      .map(([code, votes]) => ({ code, name: partyMeta[code].short, votes, pct: Math.round((votes / cTot) * 10000) / 100 }))
      .sort((a, b) => b.votes - a.votes);
    // Keep winner as the actual top individual candidate's party!
    const runner = cands.find(c => c.code !== bestCode) || cands[1] || cands[0];
    const winEntry = cands.find(c => c.code === bestCode) || cands[0];
    regionStats[rid] = {
      seats: 1,
      winner: bestCode,
      totalVotes: cTot,
      mix: [{ code: bestCode, seats: 1 }],
      marginPct: Math.round(Math.abs(winEntry.pct - runner.pct) * 100) / 100,
      candidates: cands.slice(0, 6)
    };
  }
  console.log(`LR parsed: ${parsedLR}/15 counties, valid=${sumLRValid}, seatWins:`, natSeats);
  if (parsedLR !== 15) throw new Error('Expected 15 LR counties, got ' + parsedLR);

  const standings = ['CDC', 'IND', 'UP', 'MDR', 'LRP', 'PUP', 'CPP', 'OTH']
    .filter(c => (natVotes[c] || 0) > 0)
    .map(code => ({
      code,
      total: natSeats[code] || 0,
      pct: Math.round(((natVotes[code] || 0) / sumLRValid) * 10000) / 100,
      votes: natVotes[code] || 0
    }))
    .sort((a, b) => (b.total - a.total) || (b.votes - a.votes));

  const dataObj = {
    code: 'lr', year: '2023', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งวุฒิสภาไลบีเรีย 2023 (15 เคาน์ตี)', titleEn: '2023 Liberian Senate Election (15 Counties)',
    dateTh: '10 ตุลาคม 2023 · วุฒิสภา 15 ที่นั่ง (เคาน์ตีละ 1 ที่นั่ง)', dateEn: '10 October 2023 · Senate (15 Elected Seats)',
    systemTh: 'วุฒิสภา 30 ที่นั่ง (เลือกตั้งครั้งละครึ่งสภา 15 ที่นั่ง · เคาน์ตีละ 1 ที่นั่งแบบ FPTP วาระ 9 ปี) จัดพร้อมเลือกตั้ง ปธน. (โจเซฟ โบอาไก ชนะรอบ 2 เฉือน จอร์จ เวอาห์ 50.64% ต่อ 49.36%)',
    systemEn: 'Senate · 15 of 30 seats elected (1 per county via FPTP · 9-year term), held alongside the 2023 presidential election (Joseph Boakai won runoff 50.64% vs George Weah 49.36%)',
    noteTh: 'ในการเลือกตั้งทั่วไปไลบีเรีย 2023 (ซึ่ง โจเซฟ โบอาไก พรรค UP ชนะชิง ปธน. รอบ 2 เฉือนอดีต ปธน. จอร์จ เวอาห์ 50.64% ต่อ 49.36%) การเลือกตั้งวุฒิสภา 15 เคาน์ตีปรากฏว่าแนวร่วม CDC คว้า 6 เคาน์ตี (รวมเมืองหลวงมอนต์เซอร์ราโด) ผู้สมัครอิสระคว้า 6 เคาน์ตี ส่วน UP, MDR (นิมบา) และ LRP ได้พรรคละ 1 เคาน์ตี',
    noteEn: 'Held alongside Liberia\'s razor-close 2023 presidential election (won by Joseph Boakai 50.64%–49.36%), the 15-county Senate race saw CDC win 6 counties (incl. Montserrado), Independents win 6, and UP, MDR (Nimba), and LRP take 1 each.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2023_Liberian_general_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งแห่งชาติไลบีเรีย (NEC)',
    sourceLabelEn: 'Wikipedia / National Elections Commission of Liberia (NEC)',
    mapCredit: 'geoBoundaries (ADM1 · 15 Counties)',
    totalSeats: 15, majority: 8, totalVotes: sumLRValid, turnout: 78.52,
    regionUnitTh: 'เคาน์ตี', regionUnitEn: 'Counties',
    partyMeta, standings, regionStats
  };
  const dataOut = `/* world/data/lr-2023.js — ผลเลือกตั้งวุฒิสภาไลบีเรีย 2023 (15 เคาน์ตี · 15 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['lr-2023']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/lr-2023.js'), dataOut, 'utf8');
  console.log(`LR data: 15/15 counties, 15/15 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   4) SAINT VINCENT & THE GRENADINES (vc) — 6 Parishes (15 seats) · Nov 27, 2025
   ========================================================================== */
function buildSaintVincent() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC16, 'vc-adm1.geojson'), 'utf8'));
  const VC_TH = {
    'Saint George': 'เซนต์จอร์จ (คิงส์ทาวน์ · เมืองหลวง)',
    'Charlotte': 'ชาร์ลอตต์', 'Saint Andrew': 'เซนต์แอนดรูว์',
    'Saint Patrick': 'เซนต์แพทริก', 'Saint David': 'เซนต์เดวิด', 'Grenadines': 'หมู่เกาะเกรนาดีนส์'
  };
  const CONST_TO_P = {
    'central kingstown': 'Saint George', 'east kingstown': 'Saint George', 'west kingstown': 'Saint George',
    'east saint george': 'Saint George', 'west saint george': 'Saint George', 'marriaqua': 'Saint George',
    'north windward': 'Charlotte', 'north central windward': 'Charlotte',
    'south central windward': 'Charlotte', 'south windward': 'Charlotte',
    'south leeward': 'Saint Andrew', 'central leeward': 'Saint Patrick', 'north leeward': 'Saint David',
    'northern grenadines': 'Grenadines', 'southern grenadines': 'Grenadines'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const en = f.properties.shapeName;
    const g = buildPolysToPath(f.geometry, 0.08, 0.1, 2);
    regions.push({ id: en, en, th: VC_TH[en] || en, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'en'));
  const geoObj = { code: 'vc', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/vc.js — แผนที่ 6 แพริช เซนต์วินเซนต์และเกรนาดีนส์ */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.vc=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/vc.js'), geoOut, 'utf8');
  console.log(`VC geo: ${regions.length} parishes, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const mapVCParty = txt => {
    if (/New Democratic Party/i.test(txt)) return 'NDP';
    if (/Unity Labour Party/i.test(txt)) return 'ULP';
    return 'IND';
  };
  const partyMeta = {
    NDP: { short: 'พรรคประชาธิปไตยใหม่ (NDP · ก็อดวิน ฟรายเดย์)', en: 'New Democratic Party (NDP)', color: '#EAB308' },
    ULP: { short: 'พรรคแรงงานเอกภาพ (ULP · กอนซัลเวส)', en: 'Unity Labour Party (ULP)', color: '#DC2626' },
    IND: { short: 'ผู้สมัครอิสระ (Independents)', en: 'Independents', color: '#64748B' }
  };

  const vcW = fs.readFileSync(path.join(SRC16, 'en-2025-vincentian-general-election.wiki'), 'utf8');
  const vcS = vcW.indexOf('===By constituency===');
  const tbl = vcW.slice(vcW.indexOf('{|', vcS), vcW.indexOf('\n|}', vcS));

  const perP = {};
  for (const r of regions) perP[r.id] = { seats: {}, votes: {}, elec: 0, cast: 0 };
  let curP = null, curCands = [], parsedVC = 0;
  const flushVC = () => {
    if (!curP || !curCands.length) return;
    curCands.sort((a, b) => b.votes - a.votes);
    perP[curP].seats[curCands[0].code] = (perP[curP].seats[curCands[0].code] || 0) + 1;
    for (const c of curCands) perP[curP].votes[c.code] = (perP[curP].votes[c.code] || 0) + c.votes;
    parsedVC++; curP = null; curCands = [];
  };

  for (const blk of tbl.split(/\n\|-/)) {
    const lines = blk.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (!lines.length || /!\s*colspan/i.test(blk)) continue;
    if (/rowspan=\d+/.test(lines[0])) {
      flushVC();
      const cname = cleanCell(lines[0].slice(1));
      const pid = CONST_TO_P[normStr(cname)];
      if (!pid) throw new Error('Unmapped VC const: ' + cname);
      curP = pid;
      perP[pid].elec += parseIntSafe(cleanCell((lines[1] || '').slice(1)));
      perP[pid].cast += parseIntSafe(cleanCell((lines[2] || '').slice(1)));
      const pTxt = cleanCell((lines[5] || '').slice(1));
      const v = parseIntSafe(cleanCell((lines[7] || '').slice(1)));
      if (v > 0) curCands.push({ code: mapVCParty(pTxt), votes: v });
    } else if (curP && lines.length >= 4) {
      const pTxt = cleanCell((lines[1] || '').slice(1));
      const v = parseIntSafe(cleanCell((lines[3] || '').slice(1)));
      if (v > 0) curCands.push({ code: mapVCParty(pTxt), votes: v });
    }
  }
  flushVC();
  console.log(`VC parsed: ${parsedVC}/15 constituencies`);
  if (parsedVC !== 15) throw new Error('Expected 15 VC consts, got ' + parsedVC);

  const regionStats = {};
  let sumVC = 0;
  for (const r of regions) {
    const pd = perP[r.id];
    const totV = Object.values(pd.votes).reduce((s, x) => s + x, 0);
    const totS = Object.values(pd.seats).reduce((s, x) => s + x, 0);
    sumVC += totV;
    const entries = Object.keys(pd.votes).map(code => ({
      code, votes: pd.votes[code], seats: pd.seats[code] || 0,
      pct: Math.round((pd.votes[code] / totV) * 10000) / 100
    })).sort((a, b) => (b.seats - a.seats) || (b.votes - a.votes));
    const mix = entries.filter(e => e.seats > 0).map(({ code, seats }) => ({ code, seats }));
    regionStats[r.id] = {
      seats: totS, winner: entries[0].code, totalVotes: totV,
      turnout: pd.elec > 0 ? Math.round((pd.cast / pd.elec) * 10000) / 100 : null,
      mix, marginPct: entries.length > 1 ? Math.round(Math.abs(entries[0].pct - entries[1].pct) * 100) / 100 : 100,
      candidates: entries.map(x => ({ code: x.code, name: `${partyMeta[x.code].short}${x.seats > 0 ? ' · ' + x.seats + ' ที่นั่ง' : ''}`, votes: x.votes, pct: x.pct }))
    };
  }
  console.log(`VC valid sum=${sumVC} vs national 64,439`);
  if (sumVC > 64450) throw new Error('VC sum exceeds national');

  const dataObj = {
    code: 'vc', year: '2025', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปเซนต์วินเซนต์และเกรนาดีนส์ 2025', titleEn: '2025 Vincentian General Election',
    dateTh: '27 พฤศจิกายน 2025 · สภาผู้แทนฯ 15 ที่นั่ง', dateEn: '27 November 2025 · House of Assembly (15 seats)',
    systemTh: 'สภาผู้แทนฯ 15 ที่นั่งเลือกตั้ง · แบ่งเขตเบอร์เดียว FPTP ใน 6 แพริช (เกณฑ์ข้างมาก 8)',
    systemEn: 'House of Assembly · 15 elected FPTP constituencies across 6 parishes (8 majority)',
    noteTh: 'แผ่นดินไหวทางการเมืองแคริบเบียน! พรรคประชาธิปไตยใหม่ (NDP) นำโดย ก็อดวิน ฟรายเดย์ ชนะถล่มทลาย 14 จาก 15 ที่นั่ง (57.74% · กวาดแชมป์ครบทั้ง 6 แพริช) ยุติการครองอำนาจยาวนาน 24 ปีของนายกฯ ราล์ฟ กอนซัลเวส แห่งพรรค ULP ซึ่งรักษาไว้ได้เพียง 1 ที่นั่ง (เขต North Central Windward ของตัวนายกฯ เอง)',
    noteEn: 'In a Caribbean political earthquake, Godwin Friday\'s New Democratic Party (NDP) won a landslide 14/15 seats (57.74%, leading all 6 parishes), ending PM Ralph Gonsalves\'s 24-year rule as ULP retained only his own North Central Windward seat.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2025_Vincentian_general_election',
    sourceLabelTh: 'วิกิพีเดีย / สำนักงานการเลือกตั้งเซนต์วินเซนต์และเกรนาดีนส์',
    sourceLabelEn: 'Wikipedia / Electoral Office of Saint Vincent and the Grenadines',
    mapCredit: 'geoBoundaries (ADM1 · 6 Parishes aggregated from 15 Constituencies)',
    totalSeats: 15, majority: 8, totalVotes: 64439, turnout: 62.53,
    regionUnitTh: 'แพริช', regionUnitEn: 'Parishes',
    partyMeta,
    standings: [
      { code: 'NDP', total: 14, pct: 57.74, votes: 37207 },
      { code: 'ULP', total: 1,  pct: 42.14, votes: 27152 },
      { code: 'IND', total: 0,  pct: 0.12,  votes: 80 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/vc-2025.js — ผลเลือกตั้งทั่วไปเซนต์วินเซนต์ฯ 2025 (6 แพริช · 15 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['vc-2025']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/vc-2025.js'), dataOut, 'utf8');
  console.log(`VC data: 6/6 parishes, 15/15 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   5) GRENADA (gd) — 7 Parishes/Dependencies (15 seats) · June 23, 2022
   ========================================================================== */
function buildGrenada() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC16, 'gd-adm1.geojson'), 'utf8'));
  const GD_TH = {
    'Saint George': 'เซนต์จอร์จ (เมืองหลวง)', 'Saint Andrew': 'เซนต์แอนดรูว์',
    'Saint David': 'เซนต์เดวิด', 'Saint Patrick': 'เซนต์แพทริก',
    'Saint John': 'เซนต์จอห์น', 'Saint Mark': 'เซนต์มาร์ก',
    'Southern Grenadine Islands': 'คาร์เรียคูและเปอตีตมาร์ตีนิก'
  };
  const GD_EN = { 'Southern Grenadine Islands': 'Carriacou & Petite Martinique' };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const g = buildPolysToPath(f.geometry, 0.08, 0.1, 2);
    regions.push({ id: raw, en: GD_EN[raw] || raw, th: GD_TH[raw] || raw, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'en'));
  const geoObj = { code: 'gd', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/gd.js — แผนที่ 7 แพริช/หมู่เกาะ เกรนาดา */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.gd=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/gd.js'), geoOut, 'utf8');
  console.log(`GD geo: ${regions.length} parishes, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const mapGDConst = c => {
    if (/Carriacou/i.test(c)) return 'Southern Grenadine Islands';
    if (/Andrew/i.test(c)) return 'Saint Andrew';
    if (/David/i.test(c)) return 'Saint David';
    if (/George/i.test(c)) return 'Saint George';
    if (/John/i.test(c)) return 'Saint John';
    if (/Mark/i.test(c)) return 'Saint Mark';
    if (/Patrick/i.test(c)) return 'Saint Patrick';
    throw new Error('Unmapped GD const: ' + c);
  };
  const mapGDParty = txt => {
    if (/National Democratic Congress/i.test(txt)) return 'NDC';
    if (/New National Party/i.test(txt)) return 'NNP';
    return 'OTH';
  };
  const partyMeta = {
    NDC: { short: 'สภาประชาธิปไตยแห่งชาติ (NDC · ดิกคอน มิตเชลล์)', en: 'National Democratic Congress (NDC)', color: '#EAB308' },
    NNP: { short: 'พรรคแห่งชาติใหม่ (NNP · คีธ มิตเชลล์)', en: 'New National Party (NNP)', color: '#16A34A' },
    OTH: { short: 'พรรคอื่น / อิสระ', en: 'Others / Independents', color: '#64748B' }
  };

  const gdW = fs.readFileSync(path.join(SRC16, 'en-2022-grenadian-general-election.wiki'), 'utf8');
  const gdS = gdW.indexOf('===By constituency===');
  const tbl = gdW.slice(gdW.indexOf('{|', gdS), gdW.indexOf('\n|}', gdS));

  const perP = {};
  for (const r of regions) perP[r.id] = { seats: {}, votes: {}, elec: 0, cast: 0 };
  let curP = null, curCands = [], parsedGD = 0;
  const flushGD = () => {
    if (!curP || !curCands.length) return;
    curCands.sort((a, b) => b.votes - a.votes);
    perP[curP].seats[curCands[0].code] = (perP[curP].seats[curCands[0].code] || 0) + 1;
    for (const c of curCands) perP[curP].votes[c.code] = (perP[curP].votes[c.code] || 0) + c.votes;
    parsedGD++; curP = null; curCands = [];
  };

  for (const blk of tbl.split(/\n\|-/)) {
    const lines = blk.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (!lines.length || /!\s*colspan/i.test(blk)) continue;
    if (/rowspan="?\d+"?/.test(lines[0])) {
      flushGD();
      const cname = cleanCell(lines[0].slice(1));
      curP = mapGDConst(cname);
      perP[curP].elec += parseIntSafe(cleanCell((lines[1] || '').slice(1)));
      perP[curP].cast += parseIntSafe(cleanCell((lines[2] || '').slice(1)));
      const pTxt = cleanCell((lines[5] || '').slice(1));
      const v = parseIntSafe(cleanCell((lines[7] || '').slice(1)));
      if (v > 0) curCands.push({ code: mapGDParty(pTxt), votes: v });
    } else if (curP && lines.length >= 4) {
      const pTxt = cleanCell((lines[1] || '').slice(1));
      const v = parseIntSafe(cleanCell((lines[3] || '').slice(1)));
      if (v > 0) curCands.push({ code: mapGDParty(pTxt), votes: v });
    }
  }
  flushGD();
  console.log(`GD parsed: ${parsedGD}/15 constituencies`);
  if (parsedGD !== 15) throw new Error('Expected 15 GD consts, got ' + parsedGD);

  const regionStats = {};
  let sumGD = 0;
  const winCount = {};
  for (const r of regions) {
    const pd = perP[r.id];
    const totV = Object.values(pd.votes).reduce((s, x) => s + x, 0);
    const totS = Object.values(pd.seats).reduce((s, x) => s + x, 0);
    sumGD += totV;
    const entries = Object.keys(pd.votes).map(code => ({
      code, votes: pd.votes[code], seats: pd.seats[code] || 0,
      pct: Math.round((pd.votes[code] / totV) * 10000) / 100
    })).sort((a, b) => (b.seats - a.seats) || (b.votes - a.votes));
    const mix = entries.filter(e => e.seats > 0).map(({ code, seats }) => ({ code, seats }));
    winCount[entries[0].code] = (winCount[entries[0].code] || 0) + 1;
    regionStats[r.id] = {
      seats: totS, winner: entries[0].code, totalVotes: totV,
      turnout: pd.elec > 0 ? Math.round((pd.cast / pd.elec) * 10000) / 100 : null,
      mix, marginPct: entries.length > 1 ? Math.round(Math.abs(entries[0].pct - entries[1].pct) * 100) / 100 : 100,
      candidates: entries.map(x => ({ code: x.code, name: `${partyMeta[x.code].short}${x.seats > 0 ? ' · ' + x.seats + ' ที่นั่ง' : ''}`, votes: x.votes, pct: x.pct }))
    };
  }
  console.log(`GD valid sum=${sumGD} vs national 60,630, wins:`, winCount);
  if (sumGD > 60640) throw new Error('GD sum exceeds national');

  const dataObj = {
    code: 'gd', year: '2022', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปเกรนาดา 2022', titleEn: '2022 Grenadian General Election',
    dateTh: '23 มิถุนายน 2022 · สภาผู้แทนฯ 15 ที่นั่ง', dateEn: '23 June 2022 · House of Representatives (15 seats)',
    systemTh: 'สภาผู้แทนฯ 15 ที่นั่ง · แบ่งเขตเบอร์เดียว FPTP ใน 7 แพริช/หมู่เกาะ (เกณฑ์ข้างมาก 8)',
    systemEn: 'House of Representatives · 15 single-member FPTP constituencies across 7 parishes/dependencies (8 majority)',
    noteTh: 'พรรค NDC นำโดย ดิกคอน มิตเชลล์ พลิกกลับมาคว้าชัย 9 จาก 15 ที่นั่ง (51.84% · จาก 0 ที่นั่งในสมัยก่อน!) ครองเมืองหลวงเซนต์จอร์จ เซนต์เดวิด เซนต์แพทริก และหมู่เกาะคาร์เรียคู เอาชนะพรรครัฐบาลเดิม NNP ของ คีธ มิตเชลล์ ที่ลดจาก 15 เหลือ 6 ที่นั่ง (47.76%)',
    noteEn: 'Dickon Mitchell\'s National Democratic Congress (NDC) staged a dramatic comeback from 0 to 9/15 seats (51.84%), winning St. George, St. David, St. Patrick & Carriacou to oust Keith Mitchell\'s NNP (6 seats, 47.76%).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2022_Grenadian_general_election',
    sourceLabelTh: 'วิกิพีเดีย / สำนักงานการเลือกตั้งรัฐสภาเกรนาดา (PEO)',
    sourceLabelEn: 'Wikipedia / Parliamentary Elections Office of Grenada',
    mapCredit: 'geoBoundaries (ADM1 · 6 Parishes + Carriacou & Petite Martinique)',
    totalSeats: 15, majority: 8, totalVotes: 60630, turnout: 70.32,
    regionUnitTh: 'แพริช/หมู่เกาะ', regionUnitEn: 'Parishes',
    partyMeta,
    standings: [
      { code: 'NDC', total: 9, pct: 51.84, votes: 31430 },
      { code: 'NNP', total: 6, pct: 47.76, votes: 28959 },
      { code: 'OTH', total: 0, pct: 0.40,  votes: 241 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/gd-2022.js — ผลเลือกตั้งทั่วไปเกรนาดา 2022 (7 แพริช · 15 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['gd-2022']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/gd-2022.js'), dataOut, 'utf8');
  console.log(`GD data: 7/7 parishes, 15/15 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   6) ANTIGUA & BARBUDA (ag) — 7 Parishes/Barbuda (17 seats) · Jan 18, 2023
   ========================================================================== */
function buildAntigua() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC16, 'ag-adm1.geojson'), 'utf8'));
  const AG_TH = {
    'Saint John': 'เซนต์จอห์น (เซนต์จอห์นส์ · เมืองหลวง)', 'Saint George': 'เซนต์จอร์จ',
    'Saint Peter': 'เซนต์ปีเตอร์', 'Saint Philip': 'เซนต์ฟิลิป',
    'Saint Paul': 'เซนต์พอล', 'Saint Mary': 'เซนต์แมรี', 'Barbuda': 'เกาะบาร์บูดา'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const en = f.properties.shapeName;
    if (en === 'Redonda') continue; // Uninhabited volcanic islet with 0 voters
    const g = buildPolysToPath(f.geometry, 0.08, 0.1, 2);
    regions.push({ id: en, en, th: AG_TH[en] || en, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'en'));
  const geoObj = { code: 'ag', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/ag.js — แผนที่ 7 แพริชและเกาะบาร์บูดา แอนติกาและบาร์บูดา */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.ag=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/ag.js'), geoOut, 'utf8');
  console.log(`AG geo: ${regions.length} divisions, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const mapAGConst = c => {
    if (/Barbuda/i.test(c)) return 'Barbuda';
    if (/All Saints East/i.test(c) || /St\.?\s*Paul/i.test(c)) return 'Saint Paul';
    if (/All Saints West/i.test(c) || /St\.?\s*John/i.test(c)) return 'Saint John';
    if (/St\.?\s*George/i.test(c)) return 'Saint George';
    if (/St\.?\s*Mary/i.test(c)) return 'Saint Mary';
    if (/St\.?\s*Peter/i.test(c)) return 'Saint Peter';
    if (/St\.?\s*Phil/i.test(c)) return 'Saint Philip';
    throw new Error('Unmapped AG const: ' + c);
  };
  const AG_COLS = ['ABLP', 'UPP', 'DNA', 'BPM', 'IND'];
  const partyMeta = {
    ABLP: { short: 'พรรคแรงงานแอนติกาฯ (ABLP · แกสตัน บราวน์)', en: 'Antigua & Barbuda Labour Party (ABLP)', color: '#DC2626' },
    UPP:  { short: 'พรรคก้าวหน้าเอกภาพ (UPP)', en: 'United Progressive Party (UPP)', color: '#2563EB' },
    BPM:  { short: 'ขบวนการประชาชนบาร์บูดา (BPM)', en: "Barbuda People's Movement (BPM)", color: '#16A34A' },
    IND:  { short: 'ผู้สมัครอิสระ (อาซอต ไมเคิล · เซนต์ปีเตอร์)', en: 'Independents', color: '#0D9488' },
    DNA:  { short: 'พันธมิตรประชาธิปไตยแห่งชาติ (DNA)', en: 'Democratic National Alliance (DNA)', color: '#F97316' }
  };

  const agW = fs.readFileSync(path.join(SRC16, 'en-2023-antiguan-general-election.wiki'), 'utf8');
  const agS = agW.indexOf('=== By constituency ===');
  const tbl = agW.slice(agW.indexOf('{|', agS), agW.indexOf('\n|}', agS));

  const perP = {};
  for (const r of regions) perP[r.id] = { seats: {}, votes: {} };
  let parsedAG = 0, sumAG = 0;

  for (const row of tbl.split(/\n\|-/).slice(3)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 11) continue;
    const cname = cleanCell(lines[0].slice(1));
    if (!cname || /Total|Source/i.test(cname)) continue;
    const pid = mapAGConst(cname);
    parsedAG++;
    let bestC = '', bestV = -1;
    for (let i = 0; i < AG_COLS.length; i++) {
      const v = parseIntSafe(cleanCell(lines[1 + i * 2].slice(1)));
      if (v > 0) {
        perP[pid].votes[AG_COLS[i]] = (perP[pid].votes[AG_COLS[i]] || 0) + v;
        sumAG += v;
        if (v > bestV) { bestV = v; bestC = AG_COLS[i]; }
      }
    }
    if (bestC) perP[pid].seats[bestC] = (perP[pid].seats[bestC] || 0) + 1;
  }
  console.log(`AG parsed: ${parsedAG}/17 constituencies, sumValid=${sumAG} vs national 42,611`);
  if (parsedAG !== 17 || sumAG > 42620) throw new Error('AG audit failed');

  const regionStats = {};
  const winCount = {};
  for (const r of regions) {
    const pd = perP[r.id];
    const totV = Object.values(pd.votes).reduce((s, x) => s + x, 0);
    const totS = Object.values(pd.seats).reduce((s, x) => s + x, 0);
    const entries = Object.keys(pd.votes).map(code => ({
      code, votes: pd.votes[code], seats: pd.seats[code] || 0,
      pct: Math.round((pd.votes[code] / totV) * 10000) / 100
    })).sort((a, b) => (b.seats - a.seats) || (b.votes - a.votes));
    const mix = entries.filter(e => e.seats > 0).map(({ code, seats }) => ({ code, seats }));
    winCount[entries[0].code] = (winCount[entries[0].code] || 0) + 1;
    regionStats[r.id] = {
      seats: totS, winner: entries[0].code, totalVotes: totV,
      mix, marginPct: entries.length > 1 ? Math.round(Math.abs(entries[0].pct - entries[1].pct) * 100) / 100 : 100,
      candidates: entries.map(x => ({ code: x.code, name: `${partyMeta[x.code].short}${x.seats > 0 ? ' · ' + x.seats + ' ที่นั่ง' : ''}`, votes: x.votes, pct: x.pct }))
    };
  }
  console.log('AG parish winners (7):', winCount);

  const dataObj = {
    code: 'ag', year: '2023', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปแอนติกาและบาร์บูดา 2023', titleEn: '2023 Antiguan General Election',
    dateTh: '18 มกราคม 2023 · สภาผู้แทนฯ 17 ที่นั่ง', dateEn: '18 January 2023 · House of Representatives (17 seats)',
    systemTh: 'สภาผู้แทนฯ 17 ที่นั่ง · แบ่งเขตเบอร์เดียว FPTP ใน 6 แพริชบนเกาะแอนติกาและเกาะบาร์บูดา (เกณฑ์ข้างมาก 9)',
    systemEn: 'House of Representatives · 17 single-member FPTP constituencies across 6 Antigua parishes & Barbuda (9 majority)',
    noteTh: 'การเลือกตั้งที่สูสีที่สุดในรอบหลายทศวรรษ: พรรค ABLP ของนายกฯ แกสตัน บราวน์ รักษาเสียงข้างมากหวุดหวิดพอดีเกณฑ์ที่ 9/17 ที่นั่ง (47.06% · ลดลง 6 ที่นั่ง) เหนือพรรคฝ่ายค้าน UPP ที่พุ่งขึ้นเป็น 6 ที่นั่ง (45.22% · ครองเซนต์จอร์จ เซนต์พอล และเซนต์ฟิลิป) ขณะที่พรรค BPM รักษาเกาะบาร์บูดา (1 ที่นั่ง) และอิสระคว้าเซนต์ปีเตอร์ (1 ที่นั่ง)',
    noteEn: 'In a razor-thin race, PM Gaston Browne\'s ABLP narrowly held a 9/17 majority (47.06%, down 6) against a surging UPP on 6 seats (45.22%), while BPM held Barbuda (1) and an Independent won St. Peter (1).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2023_Antiguan_general_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งแอนติกาและบาร์บูดา (ABEC)',
    sourceLabelEn: 'Wikipedia / Antigua and Barbuda Electoral Commission (ABEC)',
    mapCredit: 'geoBoundaries (ADM1 · 6 Antigua Parishes + Barbuda)',
    totalSeats: 17, majority: 9, totalVotes: 42611, turnout: 70.34,
    regionUnitTh: 'แพริช/เกาะ', regionUnitEn: 'Parishes/Island',
    partyMeta,
    standings: [
      { code: 'ABLP', total: 9, pct: 47.06, votes: 20052 },
      { code: 'UPP',  total: 6, pct: 45.22, votes: 19267 },
      { code: 'IND',  total: 1, pct: 5.17,  votes: 2202 },
      { code: 'BPM',  total: 1, pct: 1.46,  votes: 624 },
      { code: 'DNA',  total: 0, pct: 1.09,  votes: 466 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/ag-2023.js — ผลเลือกตั้งทั่วไปแอนติกาและบาร์บูดา 2023 (7 แพริช/เกาะ · 17 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['ag-2023']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/ag-2023.js'), dataOut, 'utf8');
  console.log(`AG data: 7/7 divisions, 17/17 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

buildBulgaria();
buildSlovenia();
buildLiberia();
buildSaintVincent();
buildGrenada();
buildAntigua();
console.log('\nALL 6 BATCH-16 COUNTRIES BUILT & VERIFIED!');

// ค่าที่ตรวจเทียบผลทางการแล้วว่าต้องแก้ เก็บไว้ใน fix-data.js ต้องเรียกเป็นบรรทัดสุดท้ายเสมอ
require('./fix-data.js').run(['si-2026']);
