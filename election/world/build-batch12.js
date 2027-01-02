/* ============================================================================
   election/world/build-batch12.js
   สร้างชุดแผนที่รายภูมิภาค/จังหวัด + ผลเลือกตั้งล่าสุด Batch 12 (6 ประเทศ -> Milestone 70 ประเทศ!):
   - ซูรินาม (sr)            : 10 เขต + สมัชชาแห่งชาติ พ.ค. 2025 (51 ที่นั่ง · ปธน. หญิงคนแรก!)
   - ลักเซมเบิร์ก (lu)       : 4 เขตเลือกตั้ง (ยุบจาก 12 แคนตอน) + สภาผู้แทนฯ ต.ค. 2023 (60 ที่นั่ง)
   - จาเมกา (jm)             : 14 แพริช (รวมจาก 63 เขต) + สภาผู้แทนฯ ก.ย. 2025 (63 ที่นั่ง)
   - ตรินิแดดและโตเบโก (tt)  : 14 เขตบริหาร/โตเบโก (รวมจาก 41 เขต) + สภาผู้แทนฯ เม.ย. 2025 (41 ที่นั่ง)
   - กาบูเวร์ดี (cv)         : 10 เขตเกาะ (ยุบจาก 22 เทศบาล) + สมัชชาแห่งชาติ พ.ค. 2026 (72 ที่นั่ง)
   - มาลาวี (mw)             : 3 ภูมิภาค (รวมจาก 229 เขต) + สมัชชาแห่งชาติ ก.ย. 2025 (229 ที่นั่ง)
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SRC11 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch11';
const SRC12 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch12';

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
      const simp = rdp(proj, pi === 0 && rc.area < 400 ? Math.min(eps, 0.5) : eps);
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
    const k = `${Math.round(lon * 5000)},${Math.round(lat * 5000)}`;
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
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`–—-]/g, ' ')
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
    .replace(/\{\{(?:Abbrev|Full) party name with color\|([^|{}]+)(?:\|[^}]*)?\}\}/gi, '$1')
    .replace(/\{\{nowrap\|([^{}]+)\}\}/gi, '$1')
    .replace(/\[\[(?:File|Image|Archivo):[^\]]+\]\]/gi, '')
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

function parseIntSafe(s) { const m = String(s || '').replace(/[\s,.]/g, '').match(/-?\d+/); return m ? parseInt(m[0], 10) : 0; }
function parseFloatSafe(s) { const m = String(s || '').replace(/,/g, '.').match(/-?\d+(?:\.\d+)?/); return m ? parseFloat(m[0]) : 0; }

/* ============================================================================
   1) SURINAME (sr) — 10 Districts · May 25, 2025 National Assembly (51 seats)
   ========================================================================== */
function buildSuriname() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC11, 'sr-adm1.geojson'), 'utf8'));
  const SR_TH = {
    'Paramaribo': 'ปารามาริโบ (เมืองหลวง)', 'Wanica': 'วานิกา', 'Nickerie': 'นิกเคอรี',
    'Commewijne': 'คอมเมอไวน์', 'Para': 'ปารา', 'Marowijne': 'มาโรไวน์',
    'Saramacca': 'ซารามักกา', 'Sipaliwini': 'ซิปาลิวินี', 'Brokopondo': 'โบรโกปอนโด',
    'Coronie': 'โกโรนี'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const en = f.properties.shapeName;
    const g = buildPolysToPath(f.geometry, 1.0, 4, 0);
    regions.push({ id: en, en, th: SR_TH[en] || en, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  // Paint Paramaribo last so the tiny capital sits on top of Wanica/Commewijne
  regions.sort((a, b) => (a.id === 'Paramaribo' ? 1 : b.id === 'Paramaribo' ? -1 : a.en.localeCompare(b.en, 'en')));
  const geoObj = { code: 'sr', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/sr.js — แผนที่ 10 เขต ซูรินาม */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.sr=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/sr.js'), geoOut, 'utf8');
  console.log(`SR geo: ${regions.length} districts, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC11, 'sr-2025.wiki'), 'utf8');
  const start = wiki.indexOf('=== Results by district ===');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const SR_COLS = ['NDP', 'VHP', 'ABOP', 'NPS', 'PL', 'A20', 'BEP', 'OTH'];
  const partyMeta = {
    NDP:  { short: 'พรรค NDP (เจนนิเฟอร์ กีร์ลิงส์-ซีมอนส์)', en: 'National Democratic Party (NDP)', color: '#9333EA' },
    VHP:  { short: 'พรรคปฏิรูปก้าวหน้า (VHP · ซานโตคี)', en: 'Progressive Reform Party (VHP)', color: '#F97316' },
    ABOP: { short: 'พรรค ABOP (รอนนี บรุนส์ไวก์)', en: 'ABOP', color: '#EAB308' },
    NPS:  { short: 'พรรคแห่งชาติซูรินาม (NPS)', en: 'National Party of Suriname (NPS)', color: '#16A34A' },
    PL:   { short: 'พรรค PL (Pertjajah Luhur)', en: 'Pertjajah Luhur (PL)', color: '#DC2626' },
    A20:  { short: 'พรรค A20 (Alternative 2020)', en: 'Alternative 2020 (A20)', color: '#0EA5E9' },
    BEP:  { short: 'พรรค BEP', en: 'Brotherhood & Unity in Politics (BEP)', color: '#84CC16' },
    OTH:  { short: 'พรรคอื่นๆ', en: 'Others', color: '#64748B' }
  };

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;

  const regionStats = {};
  const winCount = {};
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 18) continue;
    const nm = normStr(cleanCell(lines[0].slice(1)));
    const rid = byNorm[nm];
    if (!rid) continue;
    const cands = [];
    for (let i = 0; i < SR_COLS.length; i++) {
      const code = SR_COLS[i];
      const v = parseIntSafe(cleanCell(lines[1 + i * 2].slice(1)));
      const p = parseFloatSafe(cleanCell(lines[2 + i * 2].slice(1)));
      cands.push({ code, name: partyMeta[code].short, votes: v, pct: p });
    }
    const totV = parseIntSafe(cleanCell(lines[17].slice(1)));
    cands.sort((a, b) => b.votes - a.votes);
    winCount[cands[0].code] = (winCount[cands[0].code] || 0) + 1;
    regionStats[rid] = {
      winner: cands[0].code,
      totalVotes: totV,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands.slice(0, 6)
    };
  }
  const missingSR = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`SR matched: ${Object.keys(regionStats).length}/10, winCount:`, winCount, 'missing:', missingSR);
  if (missingSR.length) throw new Error('Missing SR districts: ' + missingSR.join(', '));

  const dataObj = {
    code: 'sr', year: '2025', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปซูรินาม 2025', titleEn: '2025 Surinamese General Election',
    dateTh: '25 พฤษภาคม 2025 · สมัชชาแห่งชาติ 51 ที่นั่ง', dateEn: '25 May 2025 · National Assembly (51 seats)',
    systemTh: 'สมัชชาแห่งชาติ 51 ที่นั่ง · สัดส่วนเขตเดียวทั้งประเทศ (เปลี่ยนมาใช้ครั้งแรกในปี 2025 · เกณฑ์ชนะ 26 · เลือก ปธน. ใช้เสียง 2/3 = 34)',
    systemEn: 'National Assembly · 51 nationwide PR seats (first used in 2025 · 26 majority · 34 supermajority for President)',
    noteTh: 'พรรค NDP เฉือนชนะพรรครัฐบาล VHP เพียง 1 ที่นั่ง (18 ต่อ 17 ที่นั่ง · NDP ครอง 5 เขตรวมปารามาริโบ VHP ครอง 4 เขตชายฝั่ง และ ABOP ครองมาโรไวน์ 67.6%) ก่อน NDP จับมือ ABOP + NPS + PL + A20 + BEP ครบ 34/51 ที่นั่ง เลือก เจนนิเฟอร์ กีร์ลิงส์-ซีมอนส์ เป็นประธานาธิบดีหญิงคนแรกในประวัติศาสตร์ซูรินาม',
    noteEn: 'The NDP edged ruling VHP 18 seats to 17 (winning 5 districts to VHP\'s 4, with ABOP winning Marowijne), then forged a 34-seat supermajority coalition to elect Jennifer Geerlings-Simons as Suriname\'s first female president.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2025_Surinamese_general_election',
    sourceLabelTh: 'วิกิพีเดีย / สำนักงานการเลือกตั้งกลางซูรินาม (CHS)',
    sourceLabelEn: 'Wikipedia / Central Polling Bureau of Suriname (CHS)',
    mapCredit: 'geoBoundaries (ADM1 · 10 Districts)',
    totalSeats: 51, majority: 26, turnout: 69.36,
    regionUnitTh: 'เขต', regionUnitEn: 'Districts',
    partyMeta,
    standings: [
      { code: 'NDP',  total: 18, pct: 34.18, votes: 93459 },
      { code: 'VHP',  total: 17, pct: 31.78, votes: 86912 },
      { code: 'ABOP', total: 6,  pct: 11.63, votes: 31798 },
      { code: 'NPS',  total: 6,  pct: 11.42, votes: 31215 },
      { code: 'PL',   total: 2,  pct: 3.77,  votes: 10300 },
      { code: 'A20',  total: 1,  pct: 2.73,  votes: 7461 },
      { code: 'BEP',  total: 1,  pct: 2.61,  votes: 7128 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/sr-2025.js — ผลเลือกตั้งทั่วไปซูรินาม 2025 (10 เขต · 51 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['sr-2025']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/sr-2025.js'), dataOut, 'utf8');
  console.log(`SR data: 10/10 districts, 51/51 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   2) LUXEMBOURG (lu) — 4 Constituencies (dissolved from 12 Cantons) · Oct 8, 2023 (60 seats)
   ========================================================================== */
function buildLuxembourg() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC11, 'lu-adm1.geojson'), 'utf8'));
  const CANTON_TO_CONST = {
    'Canton Luxembourg': 'Centre', 'Canton Mersch': 'Centre',
    'Canton Echternach': 'East', 'Canton Grevenmacher': 'East', 'Canton Remich': 'East',
    'Canton Clervaux': 'North', 'Canton Diekirch': 'North', 'Canton Redange': 'North', 'Canton Vianden': 'North', 'Canton Wiltz': 'North',
    'Canton Capellen': 'South', 'Canton Esch-sur-Alzette': 'South'
  };
  const LU_META = {
    Centre: ['CE', 'เขตกลาง (นครลักเซมเบิร์ก–แมร์ช)', 'Centre (Luxembourg–Mersch)'],
    East:   ['EA', 'เขตตะวันออก (เอคเทอร์นัค–เกรเวนมาเคอร์)', 'East (Grevenmacher–Remich)'],
    North:  ['NO', 'เขตเหนือ (ดีเคียร์ช–คลาร์โวซ์–วิลตซ์)', 'North (Diekirch–Wiltz)'],
    South:  ['SO', 'เขตใต้ (เอช-ซูร์-อัลแซตต์–กาเปลเลน)', 'South (Esch-sur-Alzette)']
  };

  const grouped = { Centre: [], East: [], North: [], South: [] };
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const c = CANTON_TO_CONST[raw];
    if (!c) throw new Error('Unknown LU canton: ' + raw);
    grouped[c].push(f);
  }

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [k, feats] of Object.entries(grouped)) {
    const [id, th, en] = LU_META[k];
    const merged = unionOuterRings(feats);
    const g = buildPolysToPath(merged, 0.5, 2, 1);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  const geoObj = { code: 'lu', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/lu.js — แผนที่ 4 เขตเลือกตั้ง ลักเซมเบิร์ก (ยุบจาก 12 แคนตอน) */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.lu=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/lu.js'), geoOut, 'utf8');
  console.log(`LU geo: ${regions.length} constituencies, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC11, 'lu-2023.wiki'), 'utf8');
  const vStart = wiki.indexOf('{|', wiki.indexOf('===Votes by constituency==='));
  const vEnd = wiki.indexOf('\n|}', vStart);
  const sStart = wiki.indexOf('{|', wiki.indexOf('===Seats by constituency==='));
  const sEnd = wiki.indexOf('\n|}', sStart);

  const LU_COLS = ['CSV', 'LSAP', 'DP', 'ADR', 'GRENG', 'PPL', 'LENK'];
  const partyMeta = {
    CSV:   { short: 'พรรคคริสเตียนสังคม (CSV · ลุก ฟรีเดน)', en: "Christian Social People's Party (CSV)", color: '#F59E0B' },
    DP:    { short: 'พรรคประชาธิปไตย (DP · เบตเทล)', en: 'Democratic Party (DP)', color: '#2563EB' },
    LSAP:  { short: 'พรรคสังคมนิยมแรงงาน (LSAP)', en: "Luxembourg Socialist Workers' Party (LSAP)", color: '#DC2626' },
    ADR:   { short: 'พรรคปฏิรูป ADR', en: 'Alternative Democratic Reform Party (ADR)', color: '#1E3A8A' },
    GRENG: { short: 'พรรคกรีน (déi gréng)', en: 'The Greens (déi gréng)', color: '#16A34A' },
    PPL:   { short: 'พรรคไพเรต (PPL)', en: 'Pirate Party Luxembourg (PPL)', color: '#7C3AED' },
    LENK:  { short: 'พรรคฝ่ายซ้าย (déi Lénk)', en: 'The Left (déi Lénk)', color: '#991B1B' }
  };

  const votesBy = {}, seatsBy = {};
  for (const row of wiki.slice(vStart, vEnd).split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 15) continue;
    const nm = cleanCell(lines[0].slice(1));
    if (!LU_META[nm]) continue;
    votesBy[nm] = {};
    for (let i = 0; i < LU_COLS.length; i++) {
      votesBy[nm][LU_COLS[i]] = {
        votes: parseIntSafe(cleanCell(lines[1 + i * 2].slice(1))),
        pct: parseFloatSafe(cleanCell(lines[2 + i * 2].slice(1)))
      };
    }
  }
  let totalLUSeats = 0;
  for (const row of wiki.slice(sStart, sEnd).split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|') || l.startsWith('!'));
    if (lines.length < 9) continue;
    const nm = cleanCell(lines[0].slice(1));
    if (!LU_META[nm]) continue;
    seatsBy[nm] = {};
    for (let i = 0; i < LU_COLS.length; i++) {
      const s = parseIntSafe(cleanCell(lines[2 + i].slice(1)));
      seatsBy[nm][LU_COLS[i]] = s;
      totalLUSeats += s;
    }
  }
  if (totalLUSeats !== 60) throw new Error('Expected 60 LU seats, got ' + totalLUSeats);

  const regionStats = {};
  for (const [nm, [id]] of Object.entries(LU_META)) {
    const entries = LU_COLS.map(code => ({
      code,
      votes: votesBy[nm][code].votes,
      pct: votesBy[nm][code].pct,
      seats: seatsBy[nm][code]
    })).sort((a, b) => b.pct - a.pct);
    const totS = entries.reduce((s, x) => s + x.seats, 0);
    const mix = entries.filter(x => x.seats > 0).sort((a, b) => b.seats - a.seats).map(({ code, seats }) => ({ code, seats }));
    regionStats[id] = {
      seats: totS,
      winner: entries[0].code,
      mix,
      marginPct: Math.round((entries[0].pct - entries[1].pct) * 100) / 100,
      candidates: entries.map(x => ({
        code: x.code,
        name: `${partyMeta[x.code].short}${x.seats > 0 ? ' · ' + x.seats + ' ที่นั่ง' : ''}`,
        pct: x.pct
      }))
    };
  }

  const dataObj = {
    code: 'lu', year: '2023', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปลักเซมเบิร์ก 2023', titleEn: '2023 Luxembourg General Election',
    dateTh: '8 ตุลาคม 2023 · สภาผู้แทนฯ 60 ที่นั่ง', dateEn: '8 October 2023 · Chamber of Deputies (60 seats)',
    systemTh: 'สภาผู้แทนฯ 60 ที่นั่ง · สัดส่วน Panachage 4 เขตเลือกตั้ง (บังคับใช้สิทธิ · เลือกข้ามพรรคได้ · เกณฑ์ข้างมาก 31)',
    systemEn: 'Chamber of Deputies · 60 open-list PR (Panachage) seats across 4 constituencies (compulsory voting · 31 majority)',
    noteTh: 'พรรคคริสเตียนสังคม (CSV) นำโดย ลุก ฟรีเดน ครองอันดับ 1 ครบทั้ง 4 เขตเลือกตั้ง (21/60 ที่นั่ง · 29.2%) ก่อนจับมือพรรคประชาธิปไตย (DP · 14 ที่นั่ง) ตั้งรัฐบาลผสม 35/60 ที่นั่ง หลังพรรคกรีน (déi gréng) ร่วงลงถึง 5 ที่นั่งทำให้รัฐบาลผสม 3 พรรคเดิมเสียเสียงข้างมาก',
    noteEn: 'Luc Frieden\'s CSV finished first in all 4 constituencies (21/60 seats, 29.2%), forming a 35-seat coalition with Xavier Bettel\'s DP (14 seats) after The Greens lost 5 seats.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2023_Luxembourg_general_election',
    sourceLabelTh: 'วิกิพีเดีย / สำนักงานการเลือกตั้งลักเซมเบิร์ก (elections.public.lu)',
    sourceLabelEn: 'Wikipedia / Government of Luxembourg Elections Portal',
    mapCredit: 'geoBoundaries (ADM1 · 12 Cantons dissolved into 4 Constituencies)',
    totalSeats: 60, majority: 31, turnout: 87.20,
    regionUnitTh: 'เขตเลือกตั้ง', regionUnitEn: 'Constituencies',
    partyMeta,
    standings: [
      { code: 'CSV',   total: 21, pct: 29.21 },
      { code: 'DP',    total: 14, pct: 18.70 },
      { code: 'LSAP',  total: 11, pct: 18.91 },
      { code: 'ADR',   total: 5,  pct: 9.27 },
      { code: 'GRENG', total: 4,  pct: 8.55 },
      { code: 'PPL',   total: 3,  pct: 6.74 },
      { code: 'LENK',  total: 2,  pct: 3.93 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/lu-2023.js — ผลเลือกตั้งทั่วไปลักเซมเบิร์ก 2023 (4 เขต · 60 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['lu-2023']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/lu-2023.js'), dataOut, 'utf8');
  console.log(`LU data: 4/4 constituencies, 60/60 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   3) JAMAICA (jm) — 14 Parishes (from 63 constituencies) · Sept 3, 2025 (63 seats)
   ========================================================================== */
function buildJamaica() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC11, 'jm-adm1.geojson'), 'utf8'));
  const JM_TH = {
    'Kingston': 'คิงส์ตัน (เมืองหลวง)', 'Saint Andrew': 'เซนต์แอนดรูว์', 'Saint Catherine': 'เซนต์แคเทอรีน',
    'Clarendon': 'แคลเรนดอน', 'Manchester': 'แมนเชสเตอร์', 'Saint Elizabeth': 'เซนต์เอลิซาเบธ',
    'Westmoreland': 'เวสต์มอร์แลนด์', 'Hanover': 'ฮาโนเวอร์', 'Saint James': 'เซนต์เจมส์ (มอนเตโกเบย์)',
    'Trelawny': 'เทรลอว์นี', 'Saint Ann': 'เซนต์แอนน์', 'Saint Mary': 'เซนต์แมรี',
    'Portland': 'พอร์ตแลนด์', 'Saint Thomas': 'เซนต์โทมัส'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const en = f.properties.shapeName;
    const g = buildPolysToPath(f.geometry, 0.7, 3, 0);
    regions.push({ id: en, en, th: JM_TH[en] || en, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => (a.id === 'Kingston' ? 1 : b.id === 'Kingston' ? -1 : a.en.localeCompare(b.en, 'en')));
  const geoObj = { code: 'jm', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/jm.js — แผนที่ 14 แพริช จาเมกา */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.jm=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/jm.js'), geoOut, 'utf8');
  console.log(`JM geo: ${regions.length} parishes, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC11, 'jm-2025.wiki'), 'utf8');
  const start = wiki.indexOf('===By constituency===');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const parishList = Object.keys(JM_TH).sort((a, b) => b.length - a.length);
  const perParish = {};
  for (const p of parishList) perParish[p] = { seats: { JLP: 0, PNP: 0 }, votes: { JLP: 0, PNP: 0, OTH: 0 } };

  // Split by blank separator rows `! colspan=11|` or parse row-by-row tracking current constituency
  let curParish = null, curConst = '', curBest = null, parsedConst = 0;
  const flushConst = () => {
    if (curParish && curBest) {
      perParish[curParish].seats[curBest.code] = (perParish[curParish].seats[curBest.code] || 0) + 1;
      parsedConst++;
    }
    curParish = null; curBest = null;
  };
  for (const block of tbl.split(/\n\|-/)) {
    const lines = block.split('\n').map(l => l.trim()).filter(l => l.startsWith('|') || l.startsWith('!'));
    if (!lines.length || lines[0].startsWith('!')) continue;
    let pLine, vLine;
    if (/^\|.*rowspan=/.test(lines[0])) {
      flushConst();
      const cname = cleanCell(lines[0].slice(1));
      curConst = cname;
      curParish = parishList.find(p => cname.toLowerCase().startsWith(p.toLowerCase()));
      if (!curParish) throw new Error('Unmapped JM constituency: ' + cname);
      pLine = lines[5]; vLine = lines[6];
    } else if (curParish && lines.length >= 3) {
      pLine = lines[1]; vLine = lines[2];
    } else continue;
    const pTxt = cleanCell((pLine || '').slice(1));
    let votes = parseIntSafe(cleanCell((vLine || '').slice(1)));
    // Official ECJ final recount for Kingston Central (Wikipedia constituency table kept preliminary night count)
    if (curConst === 'Kingston Central') { if (/Jamaica Labour Party|JLP/i.test(pTxt)) votes = 4832; else if (/People\'s National Party|PNP/i.test(pTxt)) votes = 4753; }
    const code = /Jamaica Labour Party|JLP/i.test(pTxt) ? 'JLP' : /People's National Party|PNP/i.test(pTxt) ? 'PNP' : 'OTH';
    perParish[curParish].votes[code] += votes;
    if (!curBest || votes > curBest.votes) curBest = { code, votes };
  }
  flushConst();
  const sumJLP = Object.values(perParish).reduce((s, x) => s + x.seats.JLP, 0);
  const sumPNP = Object.values(perParish).reduce((s, x) => s + x.seats.PNP, 0);
  console.log(`JM parsed constituencies: ${parsedConst}/63 (JLP ${sumJLP}, PNP ${sumPNP})`);
  if (parsedConst !== 63 || sumJLP !== 35 || sumPNP !== 28) throw new Error(`JM mismatch: ${parsedConst} JLP=${sumJLP} PNP=${sumPNP}`);

  const partyMeta = {
    JLP: { short: 'พรรคแรงงานจาเมกา (JLP · แอนดรูว์ โฮลเนสส์)', en: 'Jamaica Labour Party (JLP)', color: '#16A34A' },
    PNP: { short: 'พรรคแห่งชาติประชาชน (PNP · มาร์ก โกลดิง)', en: "People's National Party (PNP)", color: '#F97316' },
    OTH: { short: 'พรรคอื่น / อิสระ', en: 'Others / Ind.', color: '#64748B' }
  };

  const regionStats = {};
  const winCount = {};
  for (const r of regions) {
    const pd = perParish[r.id];
    const totV = pd.votes.JLP + pd.votes.PNP + pd.votes.OTH;
    const totS = pd.seats.JLP + pd.seats.PNP;
    const entries = ['JLP', 'PNP', 'OTH']
      .filter(c => pd.votes[c] > 0 || pd.seats[c] > 0)
      .map(code => ({ code, votes: pd.votes[code], pct: Math.round((pd.votes[code] / totV) * 10000) / 100, seats: pd.seats[code] || 0 }))
      .sort((a, b) => (b.seats - a.seats) || (b.votes - a.votes));
    const mix = entries.filter(x => x.seats > 0).sort((a, b) => b.seats - a.seats).map(({ code, seats }) => ({ code, seats }));
    winCount[entries[0].code] = (winCount[entries[0].code] || 0) + 1;
    regionStats[r.id] = {
      seats: totS,
      winner: entries[0].code,
      totalVotes: totV,
      mix,
      marginPct: entries.length > 1 ? Math.round(Math.abs(entries[0].pct - entries[1].pct) * 100) / 100 : 100,
      candidates: entries.map(x => ({
        code: x.code,
        name: `${partyMeta[x.code].short}${x.seats > 0 ? ' · ' + x.seats + ' ที่นั่ง' : ''}`,
        votes: x.votes,
        pct: x.pct
      }))
    };
  }
  console.log('JM parish winners (14):', winCount);

  const dataObj = {
    code: 'jm', year: '2025', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปจาเมกา 2025', titleEn: '2025 Jamaican General Election',
    dateTh: '3 กันยายน 2025 · สภาผู้แทนฯ 63 ที่นั่ง', dateEn: '3 September 2025 · House of Representatives (63 seats)',
    systemTh: 'สภาผู้แทนฯ 63 ที่นั่ง · แบ่งเขตเสียงมากสุดชนะ (FPTP · 14 แพริช · เกณฑ์ข้างมาก 32)',
    systemEn: 'House of Representatives · 63 FPTP constituencies across 14 parishes (32 majority)',
    noteTh: `พรรคแรงงานจาเมกา (JLP) ของนายกฯ แอนดรูว์ โฮลเนสส์ รักษาเสียงข้างมากคว้าสมัยที่ 3 ติดต่อกันที่ 35/63 ที่นั่ง (50.54% · นำ ${winCount.JLP || 0} แพริช) แม้พรรคฝ่ายค้าน PNP ของ มาร์ก โกลดิง จะฟื้นตัวแรง +14 ที่นั่งขึ้นมาอยู่ที่ 28 ที่นั่ง (49.15% · นำ ${winCount.PNP || 0} แพริช ได้แก่ เวสต์มอร์แลนด์ ฮาโนเวอร์ และเซนต์แมรี)`,
    noteEn: `PM Andrew Holness's JLP won a third consecutive term with 35/63 seats (50.54%, leading ${winCount.JLP || 0} parishes), while Mark Golding's PNP rebounded by +14 seats to 28 (49.15%, leading ${winCount.PNP || 0} parishes).`,
    sourceUrl: 'https://en.wikipedia.org/wiki/2025_Jamaican_general_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งจาเมกา (ECJ)',
    sourceLabelEn: 'Wikipedia / Electoral Commission of Jamaica (ECJ)',
    mapCredit: 'geoBoundaries (ADM1 · 14 Parishes aggregated from 63 Constituencies)',
    totalSeats: 63, majority: 32, turnout: 39.96,
    regionUnitTh: 'แพริช', regionUnitEn: 'Parishes',
    partyMeta,
    standings: [
      { code: 'JLP', total: 35, pct: 50.54, votes: 412705 },
      { code: 'PNP', total: 28, pct: 49.15, votes: 401398 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/jm-2025.js — ผลเลือกตั้งทั่วไปจาเมกา 2025 (14 แพริช · 63 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['jm-2025']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/jm-2025.js'), dataOut, 'utf8');
  console.log(`JM data: 14/14 parishes, 63/63 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   4) TRINIDAD AND TOBAGO (tt) — 14 Corporations/Tobago (from 41 constituencies) · Apr 28, 2025 (41 seats)
   ========================================================================== */
function buildTrinidadTobago() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC12, 'tt-adm1.geojson'), 'utf8'));
  const TT_TH = {
    'Tobago': 'เกาะโตเบโก (Tobago)',
    'Port of Spain': 'พอร์ตออฟสเปน (เมืองหลวง)',
    'Diego Martin': 'ดิเอโกมาร์ติน',
    'San Juan-Laventille': 'ซานฮวน-ลาเวนทิลล์',
    'Tunapuna-Piarco': 'ตูนาปูนา-เปียร์โก (รวมอาริมา)',
    'Sangre Grande': 'ซังเกรกรานเด',
    'Chaguanas': 'ชากัวนาส',
    'Couva-Tabaquite-Talparo': 'กูวา-ตาบากีเต-ตัลปาโร',
    'San Fernando': 'ซานเฟอร์นันโด',
    'Princes Town': 'พรินเซสทาวน์',
    'Rio Claro-Mayaro': 'ริโอคลาโร-มายาโร',
    'Penal-Debe': 'ปีนัล-เดเบ',
    'Siparia': 'ซิพาเรีย',
    'Point Fortin': 'พอยต์ฟอร์ติน'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const en = f.properties.shapeName;
    const g = buildPolysToPath(f.geometry, 0.5, 2, 1);
    regions.push({ id: en, en, th: TT_TH[en] || en, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  const zOrder = { 'Port of Spain': 4, 'San Fernando': 3, 'Chaguanas': 2, 'Point Fortin': 1 };
  regions.sort((a, b) => (zOrder[a.id] || 0) - (zOrder[b.id] || 0) || a.en.localeCompare(b.en, 'en'));
  const geoObj = { code: 'tt', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/tt.js — แผนที่ 14 เขตบริหาร ตรินิแดดและโตเบโก */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.tt=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/tt.js'), geoOut, 'utf8');
  console.log(`TT geo: ${regions.length} divisions, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const CONST_TO_DIV = {
    'Tobago East': 'Tobago', 'Tobago West': 'Tobago',
    "Port-of-Spain North/St. Ann's West": 'Port of Spain', 'Port-of-Spain South': 'Port of Spain',
    'Diego Martin Central': 'Diego Martin', 'Diego Martin North/East': 'Diego Martin', 'Diego Martin West': 'Diego Martin',
    'Barataria/San Juan': 'San Juan-Laventille', 'Laventille East/Morvant': 'San Juan-Laventille',
    'Laventille West': 'San Juan-Laventille', "St. Ann's East": 'San Juan-Laventille',
    'Aranguez/St. Joseph': 'Tunapuna-Piarco', 'Arima': 'Tunapuna-Piarco', 'Arouca/Lopinot': 'Tunapuna-Piarco',
    'La Horquetta/Talparo': 'Tunapuna-Piarco', 'Malabar/Mausica': 'Tunapuna-Piarco',
    'St. Augustine': 'Tunapuna-Piarco', 'Trincity/Maloney': 'Tunapuna-Piarco', 'Tunapuna': 'Tunapuna-Piarco',
    'Cumuto/Manzanilla': 'Sangre Grande', 'Toco/Sangre Grande': 'Sangre Grande',
    'Chaguanas East': 'Chaguanas', 'Chaguanas West': 'Chaguanas',
    'Caroni Central': 'Couva-Tabaquite-Talparo', 'Caroni East': 'Couva-Tabaquite-Talparo',
    'Claxton Bay': 'Couva-Tabaquite-Talparo', 'Couva North': 'Couva-Tabaquite-Talparo',
    'Couva South': 'Couva-Tabaquite-Talparo', 'Tabaquite': 'Couva-Tabaquite-Talparo',
    'San Fernando East': 'San Fernando', 'San Fernando West': 'San Fernando',
    'Moruga/Tableland': 'Princes Town', 'Naparima': 'Princes Town', 'Princes Town': 'Princes Town',
    'Mayaro': 'Rio Claro-Mayaro',
    'Oropouche East': 'Penal-Debe', 'Oropouche West': 'Penal-Debe',
    'Fyzabad': 'Siparia', 'La Brea': 'Siparia', 'Siparia': 'Siparia',
    'Point Fortin': 'Point Fortin'
  };

  const wiki = fs.readFileSync(path.join(SRC11, 'tt-2025.wiki'), 'utf8');
  const start = wiki.indexOf('===By constituency===');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const perDiv = {};
  for (const r of regions) perDiv[r.id] = { seats: { UNC: 0, PNM: 0, TPP: 0 }, votes: { UNC: 0, PNM: 0, TPP: 0, PF: 0, OTH: 0 } };

  let curDiv = null, curBest = null, parsedConst = 0;
  const flushTT = () => {
    if (curDiv && curBest) {
      perDiv[curDiv].seats[curBest.code] = (perDiv[curDiv].seats[curBest.code] || 0) + 1;
      parsedConst++;
    }
    curDiv = null; curBest = null;
  };

  for (const block of tbl.split(/\n\|-/)) {
    const line = block.split('\n').map(l => l.trim()).filter(l => l.startsWith('|')).join(' || ');
    if (!line) continue;
    const rawCells = line.slice(1).split('||');
    let pRaw, vRaw;
    if (/rowspan=/.test(rawCells[0])) {
      flushTT();
      const cname = cleanCell(rawCells[0]);
      curDiv = CONST_TO_DIV[cname];
      if (!curDiv) throw new Error('Unmapped TT constituency: ' + cname);
      pRaw = rawCells[3]; vRaw = rawCells[4];
    } else if (curDiv && rawCells.length >= 3) {
      pRaw = rawCells[1]; vRaw = rawCells[2];
    } else continue;
    const pTxt = cleanCell(pRaw);
    const votes = parseIntSafe(cleanCell(vRaw));
    const code = /United National Congress/i.test(pTxt) ? 'UNC'
      : /People's National Movement/i.test(pTxt) ? 'PNM'
      : /Tobago People's Party/i.test(pTxt) ? 'TPP'
      : /Patriotic Front/i.test(pTxt) ? 'PF' : 'OTH';
    perDiv[curDiv].votes[code] += votes;
    if (!curBest || votes > curBest.votes) curBest = { code, votes };
  }
  flushTT();
  const sUNC = Object.values(perDiv).reduce((s, x) => s + x.seats.UNC, 0);
  const sPNM = Object.values(perDiv).reduce((s, x) => s + x.seats.PNM, 0);
  const sTPP = Object.values(perDiv).reduce((s, x) => s + x.seats.TPP, 0);
  console.log(`TT parsed: ${parsedConst}/41 (UNC ${sUNC}, PNM ${sPNM}, TPP ${sTPP})`);
  if (parsedConst !== 41 || sUNC !== 26 || sPNM !== 13 || sTPP !== 2) throw new Error(`TT seat mismatch: ${parsedConst} UNC=${sUNC} PNM=${sPNM} TPP=${sTPP}`);

  const partyMeta = {
    UNC: { short: 'พรรค UNC (กัมลา เพอร์ซัด-บิสเซสซาร์)', en: 'United National Congress (UNC)', color: '#EAB308' },
    PNM: { short: 'พรรค PNM (ขบวนการแห่งชาติประชาชน)', en: "People's National Movement (PNM)", color: '#DC2626' },
    TPP: { short: 'พรรคประชาชนโตเบโก (TPP)', en: "Tobago People's Party (TPP)", color: '#2563EB' },
    PF:  { short: 'แนวร่วมรักชาติ (PF)', en: 'Patriotic Front (PF)', color: '#7C3AED' },
    OTH: { short: 'พรรคอื่นๆ (COP / PEP / NTA)', en: 'Others (COP / PEP / NTA)', color: '#64748B' }
  };

  const regionStats = {};
  const winCount = {};
  for (const r of regions) {
    const pd = perDiv[r.id];
    const totV = Object.values(pd.votes).reduce((s, x) => s + x, 0);
    const totS = pd.seats.UNC + pd.seats.PNM + pd.seats.TPP;
    const entries = ['UNC', 'PNM', 'TPP', 'PF', 'OTH']
      .filter(c => pd.votes[c] > 0 || pd.seats[c] > 0)
      .map(code => ({ code, votes: pd.votes[code], pct: Math.round((pd.votes[code] / totV) * 10000) / 100, seats: pd.seats[code] || 0 }))
      .sort((a, b) => (b.seats - a.seats) || (b.votes - a.votes));
    const mix = entries.filter(x => x.seats > 0).sort((a, b) => b.seats - a.seats).map(({ code, seats }) => ({ code, seats }));
    winCount[entries[0].code] = (winCount[entries[0].code] || 0) + 1;
    regionStats[r.id] = {
      seats: totS,
      winner: entries[0].code,
      totalVotes: totV,
      mix,
      marginPct: entries.length > 1 ? Math.round(Math.abs(entries[0].pct - entries[1].pct) * 100) / 100 : 100,
      candidates: entries.map(x => ({
        code: x.code,
        name: `${partyMeta[x.code].short}${x.seats > 0 ? ' · ' + x.seats + ' ที่นั่ง' : ''}`,
        votes: x.votes,
        pct: x.pct
      }))
    };
  }
  console.log('TT division winners (14):', winCount);

  const dataObj = {
    code: 'tt', year: '2025', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปตรินิแดดและโตเบโก 2025', titleEn: '2025 Trinidad and Tobago General Election',
    dateTh: '28 เมษายน 2025 · สภาผู้แทนฯ 41 ที่นั่ง', dateEn: '28 April 2025 · House of Representatives (41 seats)',
    systemTh: 'สภาผู้แทนฯ 41 ที่นั่ง · แบ่งเขต FPTP (39 เขตในตรินิแดด + 2 เขตในโตเบโก · เกณฑ์ข้างมาก 21)',
    systemEn: 'House of Representatives · 41 FPTP constituencies (39 Trinidad + 2 Tobago · 21 majority)',
    noteTh: `พรรค UNC นำโดย กัมลา เพอร์ซัด-บิสเซสซาร์ พลิกกลับมาชนะเลือกตั้งถล่มทลาย 26/41 ที่นั่ง (54.0% · ครอง ${winCount.UNC || 0} เขตในตรินิแดด) โค่นพรรครัฐบาล PNM ที่ลดเหลือ 13 ที่นั่ง (${winCount.PNM || 0} เขตแถบพอร์ตออฟสเปน–ดิเอโกมาร์ติน–ลาเวนทิลล์) ขณะที่พรรคท้องถิ่น TPP กวาดทั้ง 2 ที่นั่งบนเกาะโตเบโก`,
    noteEn: `Kamla Persad-Bissessar's UNC returned to power with a decisive 26/41 majority (54.0%, winning ${winCount.UNC || 0} divisions), defeating ruling PNM (13 seats) while TPP swept both Tobago seats.`,
    sourceUrl: 'https://en.wikipedia.org/wiki/2025_Trinidad_and_Tobago_general_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งและเขตแดน (EBC)',
    sourceLabelEn: 'Wikipedia / Elections and Boundaries Commission (EBC)',
    mapCredit: 'geoBoundaries (ADM1 · 14 Divisions aggregated from 41 Constituencies)',
    totalSeats: 41, majority: 21, turnout: 53.92,
    regionUnitTh: 'เขตบริหาร/เกาะ', regionUnitEn: 'Divisions/Tobago',
    partyMeta,
    standings: [
      { code: 'UNC', total: 26, pct: 54.00, votes: 335161 },
      { code: 'PNM', total: 13, pct: 36.16, votes: 224403 },
      { code: 'TPP', total: 2,  pct: 2.23,  votes: 13857 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/tt-2025.js — ผลเลือกตั้งทั่วไปตรินิแดดและโตเบโก 2025 (14 เขต · 41 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['tt-2025']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/tt-2025.js'), dataOut, 'utf8');
  console.log(`TT data: 14/14 divisions, 41/41 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   5) CAPE VERDE (cv) — 10 Island Constituencies (from 22 municipalities) · May 17, 2026 (72 seats)
   ========================================================================== */
function buildCapeVerde() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC12, 'cv-adm1.geojson'), 'utf8'));
  const MUNI_TO_CONST = {
    'Porto Novo': 'Santo Antão', 'Ribeira Grande': 'Santo Antão', 'Paul': 'Santo Antão',
    'São Vicente': 'São Vicente',
    'Ribeira Brava': 'São Nicolau', 'Tarrafal de São Nicolau': 'São Nicolau',
    'Sal': 'Sal',
    'Boa Vista': 'Boa Vista',
    'Maio': 'Maio',
    'Tarrafal': 'Santiago Norte', 'São Miguel': 'Santiago Norte', 'Santa Catarina': 'Santiago Norte',
    'Santa Cruz': 'Santiago Norte', 'São Salvador do Mundo': 'Santiago Norte', 'São Lourenço dos Órgãos': 'Santiago Norte',
    'Praia': 'Santiago Sul', 'São Domingos': 'Santiago Sul', 'Ribeira Grande de Santiago': 'Santiago Sul',
    'Mosteiros': 'Fogo', 'Santa Catarina do Fogo': 'Fogo', 'São Filipe': 'Fogo',
    'Brava': 'Brava'
  };
  const CV_META = {
    'Santo Antão':    ['SA', 'เกาะซานโตอันเตา', 'Santo Antão'],
    'São Vicente':    ['SV', 'เกาะเซาวิเซนเต (มินเดโล)', 'São Vicente'],
    'São Nicolau':    ['SN', 'เกาะเซานิโคเลา', 'São Nicolau'],
    'Sal':            ['SL', 'เกาะซาล', 'Sal'],
    'Boa Vista':      ['BV', 'เกาะโบอาวิสตา', 'Boa Vista'],
    'Maio':           ['MA', 'เกาะไมโอ', 'Maio'],
    'Santiago Norte': ['STN', 'ซานติอาโกเหนือ', 'Santiago Norte'],
    'Santiago Sul':   ['STS', 'ซานติอาโกใต้ (ไปรอา · เมืองหลวง)', 'Santiago Sul (Praia)'],
    'Fogo':           ['FG', 'เกาะโฟโก', 'Fogo'],
    'Brava':          ['BR', 'เกาะบราวา', 'Brava']
  };

  const grouped = {};
  for (const k of Object.keys(CV_META)) grouped[k] = [];
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const c = MUNI_TO_CONST[raw];
    if (!c) throw new Error('Unknown CV municipality: ' + raw);
    grouped[c].push(f);
  }

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [k, feats] of Object.entries(grouped)) {
    const [id, th, en] = CV_META[k];
    const geom = feats.length > 1 ? unionOuterRings(feats) : feats[0].geometry;
    const g = buildPolysToPath(geom, 0.5, 1.5, 1);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  const geoObj = { code: 'cv', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/cv.js — แผนที่ 10 เขตเกาะ กาบูเวร์ดี (ยุบจาก 22 เทศบาล) */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.cv=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/cv.js'), geoOut, 'utf8');
  console.log(`CV geo: ${regions.length} island constituencies, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC12, 'cv-2026.wiki'), 'utf8');
  const start = wiki.indexOf('===Results by constituency===');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const partyMeta = {
    PAICV: { short: 'พรรค PAICV (ฟรานซิสโก คาร์วัลโญ)', en: 'African Party for the Independence of Cape Verde (PAICV)', color: '#EAB308' },
    MPD:   { short: 'ขบวนการเพื่อประชาธิปไตย (MpD · อุลิสเซส คอร์เรอา)', en: 'Movement for Democracy (MpD)', color: '#16A34A' },
    UCID:  { short: 'พรรค UCID (เซาวิเซนเต)', en: 'Democratic and Independent Cape Verdean Union (UCID)', color: '#2563EB' },
    PTS:   { short: 'พรรค PTS', en: 'People Work and Solidarity (PTS)', color: '#7C3AED' },
    PP:    { short: 'พรรคประชาชน (PP)', en: "People's Party (PP)", color: '#0EA5E9' }
  };
  const CV_PARTIES = ['PAICV', 'MPD', 'UCID', 'PTS', 'PP'];

  const regionStats = {};
  const winCount = {};
  let sumDomSeats = 0;
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 24) continue;
    const cname = cleanCell(lines[1].slice(1));
    const meta = CV_META[cname];
    if (!meta) continue;
    const [rid] = meta;
    const totS = parseIntSafe(cleanCell(lines[2].slice(1)));
    const validV = parseIntSafe(cleanCell(lines[3].slice(1)));
    sumDomSeats += totS;
    const entries = [];
    for (let i = 0; i < CV_PARTIES.length; i++) {
      const base = 12 + i * 3;
      let v = parseIntSafe(cleanCell((lines[base] || '').slice(1)));
      // ตารางวิกิพิมพ์ PAICV ซานโตอันเตา 7,798 (สลับหลัก) ที่ถูกคือ 7,978: ตรงกับ 43.8% ของบัตรดี 18,201
      // และทำให้ผลรวม PAICV ทั้ง 13 เขตเท่ากับยอดประเทศ 90,660 พอดี
      if (cname === 'Santo Antão' && CV_PARTIES[i] === 'PAICV' && v === 7798) v = 7978;
      const pWiki = parseFloatSafe(cleanCell((lines[base + 1] || '').slice(1)));
      // คิด % ใหม่จากคะแนน ÷ บัตรดีของเขต (ตารางวิกิพิมพ์ UCID เซานิโคเลา 670/4,581 เป็น 4.6% ที่ถูกคือ 14.6%)
      const p = validV > 0 ? Math.round(v / validV * 10000) / 100 : 0;
      if (v > 0 && Math.abs(p - pWiki) > 0.15) console.log(`  CV % fixed: ${cname} ${CV_PARTIES[i]} wiki ${pWiki} -> ${p}`);
      const s = parseIntSafe(cleanCell((lines[base + 2] || '').slice(1)));
      if (v > 0 || s > 0) entries.push({ code: CV_PARTIES[i], votes: v, pct: p, seats: s });
    }
    entries.sort((a, b) => b.votes - a.votes);
    const mix = entries.filter(x => x.seats > 0).sort((a, b) => b.seats - a.seats).map(({ code, seats }) => ({ code, seats }));
    winCount[entries[0].code] = (winCount[entries[0].code] || 0) + 1;
    regionStats[rid] = {
      seats: totS,
      winner: entries[0].code,
      totalVotes: validV,
      mix,
      marginPct: entries.length > 1 ? Math.round((entries[0].pct - entries[1].pct) * 100) / 100 : 100,
      candidates: entries.map(x => ({
        code: x.code,
        name: `${partyMeta[x.code].short}${x.seats > 0 ? ' · ' + x.seats + ' ที่นั่ง' : ''}`,
        votes: x.votes,
        pct: x.pct
      }))
    };
  }
  console.log(`CV matched: ${Object.keys(regionStats).length}/10, domSeats:${sumDomSeats}/66, winCount:`, winCount);
  if (Object.keys(regionStats).length !== 10 || sumDomSeats !== 66) throw new Error('CV check failed: ' + Object.keys(regionStats).length + ' seats=' + sumDomSeats);

  const dataObj = {
    code: 'cv', year: '2026', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งรัฐสภากาบูเวร์ดี 2026', titleEn: '2026 Cape Verdean Parliamentary Election',
    dateTh: '17 พฤษภาคม 2026 · สมัชชาแห่งชาติ 72 ที่นั่ง', dateEn: '17 May 2026 · National Assembly (72 seats)',
    systemTh: 'สมัชชาแห่งชาติ 72 ที่นั่ง · สัดส่วน D\'Hondt (66 ที่นั่งใน 10 เขตเกาะ + 6 ที่นั่งชาวกาบูเวร์ดีโพ้นทะเล · เกณฑ์ข้างมาก 37)',
    systemEn: 'National Assembly · 72 D\'Hondt PR seats (66 across 10 island constituencies + 6 diaspora · 37 majority)',
    noteTh: `พรรค PAICV นำโดย ฟรานซิสโก คาร์วัลโญ พุ่งขึ้น +7 ที่นั่งพลิกกลับมาครองเสียงข้างมากเด็ดขาดพอดีที่ 37/72 ที่นั่ง (48.04% · ชนะ ${winCount.PAICV || 0} จาก 10 เขตเกาะ รวมถึงซานติอาโกใต้/ไปรอา เซาวิเซนเต และโฟโก + คว้าเสียงโพ้นทะเล) โค่นพรรครัฐบาล MpD ที่ลดเหลือ 33 ที่นั่ง (ชนะ ${winCount.MPD || 0} เขตเกาะ) ส่วน UCID ได้ 2 ที่นั่งในเซาวิเซนเต`,
    noteEn: `Francisco Carvalho's PAICV gained +7 seats to win an exact 37/72 majority (48.04%, leading ${winCount.PAICV || 0} of 10 island constituencies plus diaspora seats), unseating MpD (33 seats) while UCID took 2 seats in São Vicente.`,
    sourceUrl: 'https://en.wikipedia.org/wiki/2026_Cape_Verde_parliamentary_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งแห่งชาติกาบูเวร์ดี (CNE)',
    sourceLabelEn: 'Wikipedia / National Electoral Commission of Cape Verde (CNE)',
    mapCredit: 'geoBoundaries (ADM1 · 22 Municipalities dissolved into 10 Island Constituencies)',
    totalSeats: 72, majority: 37, turnout: 46.46,
    regionUnitTh: 'เขตเกาะ', regionUnitEn: 'Island Constituencies',
    partyMeta,
    standings: [
      { code: 'PAICV', total: 37, pct: 48.04, votes: 90660 },
      { code: 'MPD',   total: 33, pct: 44.75, votes: 84458 },
      { code: 'UCID',  total: 2,  pct: 5.20,  votes: 9812 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/cv-2026.js — ผลเลือกตั้งรัฐสภากาบูเวร์ดี 2026 (10 เขตเกาะ · 72 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['cv-2026']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/cv-2026.js'), dataOut, 'utf8');
  console.log(`CV data: 10/10 island constituencies, 72/72 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   6) MALAWI (mw) — 3 Official Regions (from 229 constituencies) · Sept 16, 2025 (229 seats)
   ========================================================================== */
function buildMalawi() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC12, 'mw-adm1.geojson'), 'utf8'));
  const MW_META = {
    'Northern Region': ['NO', 'ภาคเหนือ (มซูซู · 38 เขต)', 'Northern Region (Mzuzu)'],
    'Central Region':  ['CE', 'ภาคกลาง (ลิลองเว · 93 เขต)', 'Central Region (Lilongwe)'],
    'Southern Region': ['SO', 'ภาคใต้ (แบลนไทร์–ซอมบา · 98 เขต)', 'Southern Region (Blantyre)']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = MW_META[raw];
    if (!m) throw new Error('Unknown MW region: ' + raw);
    const [id, th, en] = m;
    const g = buildPolysToPath(f.geometry, 1.4, 8, 0);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  const order = { NO: 0, CE: 1, SO: 2 };
  regions.sort((a, b) => order[a.id] - order[b.id]);
  const geoObj = { code: 'mw', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/mw.js — แผนที่ 3 ภูมิภาค มาลาวี */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.mw=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/mw.js'), geoOut, 'utf8');
  console.log(`MW geo: ${regions.length} regions, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC12, 'mw-2025.wiki'), 'utf8');
  const start = wiki.indexOf('==== Results by constituency ====');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const NORTH = new Set(['Chitipa','Karonga','Rumphi','Mzimba','Nkhata','Mzuzu','Likoma']);
  const CENT  = new Set(['Nkhotakota','Kasungu','Ntchisi','Dowa','Mchinji','Salima','Lilongwe','Dedza','Ntcheu']);
  const SOUTH = new Set(['Mangochi','Machinga','Balaka','Zomba','Neno','Blantyre','Mwanza','Phalombe','Chiradzulu','Mulanje','Thyolo','Chikwawa','Nsanje','Luchenza']);
  const COLS = ['DPP','MCP','UTM','UDF','PP','AFORD','OTH','OTH','OTH','OTH','OTH','OTH','OTH','OTH','OTH','OTH','OTH','OTH','OTH','IND'];

  const perReg = { NO: { seats: {}, votes: {} }, CE: { seats: {}, votes: {} }, SO: { seats: {}, votes: {} } };
  const natSeats = {}, natVotes = {};
  let parsedConst = 0;

  for (const row of tbl.split(/\n\|-/)) {
    const line = row.split('\n').map(l => l.trim()).find(l => /^\|\s*\d{3}\s*\|\|/.test(l));
    if (!line) continue;
    const cells = line.slice(1).split('||').map(c => cleanCell(c));
    const cname = cells[1];
    const first = cname.split(/\s+/)[0];
    const rid = NORTH.has(first) ? 'NO' : CENT.has(first) ? 'CE' : (SOUTH.has(first) || /Mulanje/i.test(cname)) ? 'SO' : null;
    if (!rid) throw new Error('Unmapped MW constituency: ' + cname);
    parsedConst++;

    // Handle Lilongwe Chilobwe unopposed MCP seat
    if (/unopposed/i.test(cells[3] || '')) {
      perReg[rid].seats.MCP = (perReg[rid].seats.MCP || 0) + 1;
      natSeats.MCP = (natSeats.MCP || 0) + 1;
      continue;
    }

    let bestP = null, bestV = -1;
    for (let i = 0; i < COLS.length; i++) {
      const rawCell = (line.slice(1).split('||')[i + 2] || '').trim();
      if (!rawCell) continue;
      // Independent column can list multiple candidates separated by <br/>
      const nums = rawCell.split(/<br\s*\/?>/i).map(x => parseIntSafe(cleanCell(x))).filter(n => n > 0);
      if (!nums.length) continue;
      const sum = nums.reduce((s, x) => s + x, 0);
      const mx = Math.max(...nums);
      const code = COLS[i];
      perReg[rid].votes[code] = (perReg[rid].votes[code] || 0) + sum;
      natVotes[code] = (natVotes[code] || 0) + sum;
      if (mx > bestV) { bestV = mx; bestP = code; }
    }
    if (bestP) {
      perReg[rid].seats[bestP] = (perReg[rid].seats[bestP] || 0) + 1;
      natSeats[bestP] = (natSeats[bestP] || 0) + 1;
    } else {
      perReg[rid].seats.VAC = (perReg[rid].seats.VAC || 0) + 1;
      natSeats.VAC = (natSeats.VAC || 0) + 1;
    }
  }
  const sumMWSeats = Object.values(natSeats).reduce((s, x) => s + x, 0);
  console.log(`MW parsed: ${parsedConst}/229, sumSeats:${sumMWSeats}, natSeats:`, natSeats);
  if (parsedConst !== 229 || sumMWSeats !== 229) throw new Error(`MW mismatch: parsed=${parsedConst} sumSeats=${sumMWSeats}`);

  const partyMeta = {
    DPP:   { short: 'พรรคประชาธิปไตยก้าวหน้า (DPP · ปีเตอร์ มูทาริกา)', en: 'Democratic Progressive Party (DPP)', color: '#2563EB' },
    IND:   { short: 'ผู้สมัครอิสระ (Independents)', en: 'Independents', color: '#0D9488' },
    MCP:   { short: 'พรรคมาลาวีคองเกรส (MCP · ชักเวรา)', en: 'Malawi Congress Party (MCP)', color: '#DC2626' },
    UTM:   { short: 'ขบวนการ UTM', en: 'United Transformation Movement (UTM)', color: '#7C3AED' },
    UDF:   { short: 'แนวร่วมประชาธิปไตย (UDF)', en: 'United Democratic Front (UDF)', color: '#EAB308' },
    PP:    { short: 'พรรคประชาชน (PP)', en: "People's Party (PP)", color: '#F97316' },
    AFORD: { short: 'พันธมิตร AFORD', en: 'Alliance for Democracy (AFORD)', color: '#16A34A' },
    OTH:   { short: 'พรรคขนาดเล็ก (PDP / FP / NDP)', en: 'Others (PDP / FP / NDP)', color: '#64748B' },
    VAC:   { short: 'ว่าง / รอเลือกตั้งซ่อม (Vacant)', en: 'Vacant (By-elections)', color: '#334155' }
  };

  const regionStats = {};
  for (const r of regions) {
    const rd = perReg[r.id];
    const totV = Object.values(rd.votes).reduce((s, x) => s + x, 0);
    const totS = Object.values(rd.seats).reduce((s, x) => s + x, 0);
    const keys = [...new Set([...Object.keys(rd.seats), ...Object.keys(rd.votes)])];
    const entries = keys.map(code => ({
      code,
      votes: rd.votes[code] || 0,
      pct: Math.round(((rd.votes[code] || 0) / totV) * 10000) / 100,
      seats: rd.seats[code] || 0
    })).sort((a, b) => (b.seats - a.seats) || (b.votes - a.votes));
    const mix = entries.filter(x => x.seats > 0).sort((a, b) => b.seats - a.seats).map(({ code, seats }) => ({ code, seats }));
    regionStats[r.id] = {
      seats: totS,
      winner: entries[0].code,
      totalVotes: totV,
      mix,
      marginPct: entries.length > 1 ? Math.round(Math.abs(entries[0].pct - entries[1].pct) * 100) / 100 : 100,
      candidates: entries.slice(0, 6).map(x => ({
        code: x.code,
        name: `${partyMeta[x.code].short}${x.seats > 0 ? ' · ' + x.seats + ' ที่นั่ง' : ''}`,
        votes: x.votes,
        pct: x.pct
      }))
    };
  }

  const grandVotes = Object.values(natVotes).reduce((s, x) => s + x, 0);
  const standings = Object.entries(natSeats)
    .sort((a, b) => b[1] - a[1])
    .map(([code, total]) => ({ code, total, pct: Math.round(((natVotes[code] || 0) / grandVotes) * 10000) / 100, votes: natVotes[code] || 0 }));

  const dataObj = {
    code: 'mw', year: '2025', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปมาลาวี 2025', titleEn: '2025 Malawian General Election',
    dateTh: '16 กันยายน 2025 · สมัชชาแห่งชาติ 229 ที่นั่ง', dateEn: '16 September 2025 · National Assembly (229 seats)',
    systemTh: 'สมัชชาแห่งชาติ 229 ที่นั่ง · แบ่งเขต FPTP ทั่ว 3 ภูมิภาค (พร้อมเลือกตั้ง ปธน. — ปีเตอร์ มูทาริกา ชนะ 56.76%)',
    systemEn: 'National Assembly · 229 FPTP constituencies across 3 regions (concurrent Presidential won by Peter Mutharika 56.76%)',
    noteTh: 'แผนที่สะท้อนภูมิศาสตร์การเมือง 3 ภูมิภาคของมาลาวีชัดเจน — ภาคใต้ (98 เขต) เป็นฐานใหญ่พรรค DPP ของ ปธน. ปีเตอร์ มูทาริกา กวาดถึง 63 เขต (รวมทั้งประเทศ 78 ที่นั่งจาก 224 เขตที่ประกาศผล + รอเลือกตั้งซ่อม 5 เขต) ภาคกลาง (93 เขต) พรรค MCP ของอดีต ปธน. ชักเวรา นำที่ 43 เขต (รวม 52 ที่นั่ง) ส่วนภาคเหนือ (38 เขต) ผู้สมัครอิสระนำ 13 เขต (รวม 73 ที่นั่งทั้งประเทศ)',
    noteEn: 'Malawi\'s sharp 3-region political divide: DPP swept Southern Region (63/98 seats; 78 nationwide + 5 pending re-runs, alongside Peter Mutharika\'s 56.8% presidential comeback), MCP led Central Region (43/93; 52 total), and Independents topped Northern Region (13/38; 73 total).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2025_Malawian_general_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งมาลาวี (MEC)',
    sourceLabelEn: 'Wikipedia / Malawi Electoral Commission (MEC)',
    mapCredit: 'geoBoundaries (ADM1 · 3 Regions aggregated from 229 Constituencies)',
    totalSeats: 229, majority: 115, turnout: 76.39,
    regionUnitTh: 'ภูมิภาค', regionUnitEn: 'Regions',
    partyMeta, standings, regionStats
  };
  const dataOut = `/* world/data/mw-2025.js — ผลเลือกตั้งทั่วไปมาลาวี 2025 (3 ภูมิภาค · 229 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['mw-2025']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/mw-2025.js'), dataOut, 'utf8');
  console.log(`MW data: 3/3 regions, 229/229 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

// node build-batch12.js cv  → สร้างเฉพาะประเทศที่ระบุ (ไม่ระบุ = ทั้ง 6 ประเทศ)
const ONLY = process.argv.slice(2);
const RUN = { sr: buildSuriname, lu: buildLuxembourg, jm: buildJamaica, tt: buildTrinidadTobago, cv: buildCapeVerde, mw: buildMalawi };
for (const [k, fn] of Object.entries(RUN)) if (!ONLY.length || ONLY.includes(k)) fn();
console.log('\nALL 6 BATCH-12 COUNTRIES BUILT & VERIFIED!');
