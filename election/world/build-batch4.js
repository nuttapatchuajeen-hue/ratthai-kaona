/* ============================================================================
   election/world/build-batch4.js
   สร้างชุดแผนที่รายรัฐ/ภูมิภาค + ผลเลือกตั้งล่าสุด Batch 4 (5 ประเทศ -> รวมเป็น 25 ประเทศ!):
   - โปแลนด์ (pl)     : 16 จังหวัด (Voivodeships) + ปธน. รอบ 2 ปี 2025
   - อาร์เจนตินา (ar)  : 24 รัฐ/กรุงบัวโนสไอเรส + ปธน. รอบ 2 ปี 2023
   - ไนจีเรีย (ng)     : 37 รัฐ/อาบูจา FCT + ปธน. ปี 2023
   - ศรีลังกา (lk)     : 22 เขตเลือกตั้ง (25 อำเภอ) + ปธน. ปี 2024
   - ปากีสถาน (pk)    : 5 แคว้น/เขตนครหลวง + สภาแห่งชาติ ปี 2024 (266 ที่นั่งเลือกตั้งตรง)
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SRC = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch4';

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
      const simp = rdp(proj, pi === 0 && rc.area < 400 ? Math.min(eps, 0.7) : eps);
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

function normStr(s) {
  return String(s || '')
    .replace(/Ł/g, 'L').replace(/ł/g, 'l')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanCell(raw) {
  let s = String(raw || '').replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*\/>/gi, '').replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '').trim();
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
    .replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, '$1')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/\{\{[^{}]*\}\}/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/'''?/g, '')
    .replace(/&nbsp;/g, ' ')
    .trim();
}

function parseIntSafe(s) { const m = String(s || '').replace(/,/g, '').match(/-?\d+/); return m ? parseInt(m[0], 10) : 0; }
function parseFloatSafe(s) { const m = String(s || '').replace(/,/g, '').match(/-?\d+(?:\.\d+)?/); return m ? parseFloat(m[0]) : 0; }

/* ============================================================================
   1) POLAND (pl) — 16 Voivodeships · 2025 Presidential Runoff (June 1, 2025)
   ========================================================================== */
function buildPoland() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC, 'pl-adm1.geojson'), 'utf8'));
  const PL_META = {
    'Lower Silesian Voivodeship': ['DS', 'โลว์เออร์ไซลีเชีย (วรอตสวัฟ)', 'Lower Silesian'],
    'Kuyavian-Pomeranian Voivodeship': ['KP', 'คูยาเวียน-พอเมอเรเนียน', 'Kuyavian-Pomeranian'],
    'Lublin Voivodeship': ['LU', 'ลูบลิน', 'Lublin'],
    'Lubusz Voivodeship': ['LB', 'ลูบุช', 'Lubusz'],
    'Łódź Voivodeship': ['LD', 'วูช (Łódź)', 'Łódź'],
    'Lesser Poland Voivodeship': ['MA', 'เลสเซอร์โปแลนด์ (กรากุฟ)', 'Lesser Poland'],
    'Masovian Voivodeship': ['MZ', 'มาโซเวียน (วอร์ซอ)', 'Masovian'],
    'Opole Voivodeship': ['OP', 'โอโปเล', 'Opole'],
    'Subcarpathian Voivodeship': ['PK', 'ซับคาร์เพเทียน', 'Subcarpathian'],
    'Podlaskie Voivodeship': ['PD', 'ปอดลาสกี', 'Podlaskie'],
    'Pomeranian Voivodeship': ['PM', 'พอเมอเรเนียน (กดัญสก์)', 'Pomeranian'],
    'Silesian Voivodeship': ['SL', 'ไซลีเชีย (คาโตวีตเซ)', 'Silesian'],
    'Świętokrzyskie Voivodeship': ['SK', 'ชเวียงตอกชึสกี', 'Świętokrzyskie'],
    'Warmian-Masurian Voivodeship': ['WN', 'วาร์เมียน-มาซูเรียน', 'Warmian-Masurian'],
    'Greater Poland Voivodeship': ['WP', 'เกรตเตอร์โปแลนด์ (พอซนัญ)', 'Greater Poland'],
    'West Pomeranian Voivodeship': ['ZP', 'เวสต์พอเมอเรเนียน', 'West Pomeranian']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = PL_META[raw];
    if (!m) throw new Error('Unknown PL voivodeship: ' + raw);
    const [id, th, en] = m;
    const g = buildPolysToPath(f.geometry, 2.2, 10, 0);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.th.localeCompare(b.th, 'th'));
  const geoObj = { code: 'pl', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/pl.js — แผนที่ 16 จังหวัด (Voivodeships) โปแลนด์ */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.pl=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/pl.js'), geoOut, 'utf8');
  console.log(`PL geo: ${regions.length} voivodeships, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC, 'pl-2025.wiki'), 'utf8');
  const start = wiki.indexOf('==== Second round ====', wiki.indexOf('=== By voivodeship'));
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;

  const regionStats = {};
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 5) continue;
    const nm = normStr(cleanCell(lines[0].slice(1)));
    const rid = byNorm[nm];
    if (!rid) continue;
    const nV = parseIntSafe(cleanCell(lines[1].slice(1))), nP = parseFloatSafe(cleanCell(lines[2].slice(1)));
    const tV = parseIntSafe(cleanCell(lines[3].slice(1))), tP = parseFloatSafe(cleanCell(lines[4].slice(1)));
    if (nP <= 0 || nP > 100 || tP <= 0 || tP > 100) throw new Error(`Bad PL pct in ${rid}`);
    const cands = [
      { code: 'NAW', name: 'คารอล นาวรอตสกี (PiS · อิสระหนุนโดยฝ่ายอนุรักษนิยม)', votes: nV, pct: nP },
      { code: 'TRZ', name: 'ราฟัล ตรัชคอฟสกี (KO · แนวร่วมพลเมือง)', votes: tV, pct: tP }
    ].sort((a, b) => b.pct - a.pct);
    regionStats[rid] = {
      winner: cands[0].code,
      totalVotes: nV + tV,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  const missingPL = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`PL matched: ${Object.keys(regionStats).length}/16, missing:`, missingPL);
  if (missingPL.length) throw new Error('Missing PL voivodeships: ' + missingPL.join(', '));

  const dataObj = {
    code: 'pl', year: '2025', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีโปแลนด์ 2025 (รอบ 2)', titleEn: '2025 Polish Presidential Runoff',
    dateTh: '1 มิถุนายน 2025 · เลือกตั้ง ปธน. รอบชี้ขาด', dateEn: '1 June 2025 · Presidential Second Round',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงระบบ 2 รอบ (วาระ 5 ปี · สูสีที่สุดในประวัติศาสตร์โปแลนด์)',
    systemEn: 'Direct two-round presidential election (5-year term)',
    noteTh: 'คารอล นาวรอตสกี (ฝ่ายอนุรักษนิยมหนุนโดยพรรค PiS) เฉือนชนะ ราฟัล ตรัชคอฟสกี (นายกเทศมนตรีวอร์ซอ · แนวร่วม KO) ด้วยคะแนน 50.89% ต่อ 49.11% สะท้อนเส้นแบ่งภูมิรัฐศาสตร์โปแลนด์ตะวันออก (สีน้ำเงิน · 6 จังหวัด) vs ตะวันตกและเมืองใหญ่ (สีส้ม · 10 จังหวัด)',
    noteEn: 'Conservative Karol Nawrocki (backed by PiS) narrowly defeated Warsaw mayor Rafał Trzaskowski (KO) 50.89% to 49.11%, highlighting Poland\'s classic east–west political divide (6 eastern voivodeships vs 10 western/northern voivodeships).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2025_Polish_presidential_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งแห่งชาติโปแลนด์ (PKW)',
    sourceLabelEn: 'Wikipedia / National Electoral Commission of Poland (PKW)',
    mapCredit: 'geoBoundaries (ADM1 · 16 Voivodeships)',
    turnout: 71.63,
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Voivodeships',
    partyMeta: {
      NAW: { short: 'นาวรอตสกี (PiS)', en: 'Karol Nawrocki (PiS)', color: '#2563EB' },
      TRZ: { short: 'ตรัชคอฟสกี (KO)', en: 'Rafał Trzaskowski (KO)', color: '#F97316' }
    },
    standings: [
      { code: 'NAW', pct: 50.89, votes: 10606877 },
      { code: 'TRZ', pct: 49.11, votes: 10237286 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/pl-2025.js — ผลเลือกตั้ง ปธน. โปแลนด์ 2025 รอบ 2 (16 จังหวัด) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['pl-2025']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/pl-2025.js'), dataOut, 'utf8');
  console.log(`PL data: 16/16 voivodeships, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   2) ARGENTINA (ar) — 24 Provinces + CABA · 2023 Presidential Runoff (Nov 19, 2023)
   ========================================================================== */
function buildArgentina() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC, 'ar-adm1.geojson'), 'utf8'));
  const AR_META = {
    'Buenos Aires': ['BA', 'จังหวัดบัวโนสไอเรส', 'Buenos Aires Province'],
    'Ciudad Autónoma de Buenos Aires': ['CABA', 'กรุงบัวโนสไอเรส (CABA)', 'Buenos Aires City'],
    'Catamarca': ['CT', 'กาตามาร์กา', 'Catamarca'],
    'Chaco': ['CC', 'ชาโก', 'Chaco'],
    'Chubut': ['CH', 'ชูบุต', 'Chubut'],
    'Córdoba': ['CB', 'กอร์โดบา', 'Córdoba'],
    'Corrientes': ['CN', 'กอร์เรียนเตส', 'Corrientes'],
    'Entre Rios': ['ER', 'เอนเตรรีโอส', 'Entre Ríos'],
    'Formosa': ['FM', 'ฟอร์โมซา', 'Formosa'],
    'Jujuy': ['JY', 'คูคุย', 'Jujuy'],
    'La Pampa': ['LP', 'ลาปัมปา', 'La Pampa'],
    'La Roja': ['LR', 'ลาริโอคา', 'La Rioja'],
    'Mendoza': ['MZ', 'เมนโดซา', 'Mendoza'],
    'Misiones': ['MN', 'มิซิโอเนส', 'Misiones'],
    'Neuquén': ['NQ', 'เนวเกน', 'Neuquén'],
    'Río Negro': ['RN', 'รีโอเนโกร', 'Río Negro'],
    'Salta': ['SA', 'ซัลตา', 'Salta'],
    'San Juan': ['SJ', 'ซานฮวน', 'San Juan'],
    'San Luis': ['SL', 'ซานลุยส์', 'San Luis'],
    'Santa Cruz': ['SC', 'ซานตากรุซ', 'Santa Cruz'],
    'Santa Fe': ['SF', 'ซานตาเฟ', 'Santa Fe'],
    'Santiago del Estero': ['SE', 'ซานเตียโกเดลเอสเตโร', 'Santiago del Estero'],
    'Tierra del Fuego': ['TF', 'เตียร์ราเดลฟวยโก', 'Tierra del Fuego'],
    'Tucumán': ['TM', 'ตูกูมัน', 'Tucumán']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = AR_META[raw];
    if (!m) throw new Error('Unknown AR province: ' + raw);
    const [id, th, en] = m;
    const isTiny = id === 'CABA' || id === 'TM';
    const g = buildPolysToPath(f.geometry, isTiny ? 0.8 : 4.0, isTiny ? 0 : 40, 0);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.th.localeCompare(b.th, 'th'));
  const geoObj = { code: 'ar', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/ar.js — แผนที่ 24 รัฐและกรุงบัวโนสไอเรส อาร์เจนตินา */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.ar=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/ar.js'), geoOut, 'utf8');
  console.log(`AR geo: ${regions.length} provinces, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC, 'ar-2023.wiki'), 'utf8');
  const sec = wiki.indexOf('====Results by province, second round====');
  const tStart = wiki.indexOf('{|', wiki.indexOf('\n|}', sec));
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;
  byNorm['buenos aires'] = 'BA';

  const regionStats = {};
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 5) continue;
    const nm = normStr(cleanCell(lines[0].slice(1)));
    const rid = byNorm[nm];
    if (!rid) continue;
    const mV = parseIntSafe(cleanCell(lines[1].slice(1))), mP = parseFloatSafe(cleanCell(lines[2].slice(1)));
    const sV = parseIntSafe(cleanCell(lines[3].slice(1))), sP = parseFloatSafe(cleanCell(lines[4].slice(1)));
    const turn = lines[10] ? parseFloatSafe(cleanCell(lines[10].slice(1))) : null;
    if (mP <= 0 || mP > 100 || sP <= 0 || sP > 100) throw new Error(`Bad AR pct in ${rid}`);
    const cands = [
      { code: 'LLA', name: 'ฆาเวียร์ มิเลย์ (La Libertad Avanza)', votes: mV, pct: mP },
      { code: 'UP',  name: 'เซร์คิโอ มัสซา (Unión por la Patria)', votes: sV, pct: sP }
    ].sort((a, b) => b.pct - a.pct);
    regionStats[rid] = {
      winner: cands[0].code,
      totalVotes: mV + sV,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      turnout: turn || null,
      candidates: cands
    };
  }
  const missingAR = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`AR matched: ${Object.keys(regionStats).length}/24, missing:`, missingAR);
  if (missingAR.length) throw new Error('Missing AR provinces: ' + missingAR.join(', '));

  const dataObj = {
    code: 'ar', year: '2023', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีอาร์เจนตินา 2023 (รอบ 2)', titleEn: '2023 Argentine Presidential Runoff',
    dateTh: '19 พฤศจิกายน 2023 · เลือกตั้ง ปธน. รอบชี้ขาด', dateEn: '19 November 2023 · Presidential Runoff',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงระบบ 2 รอบ (บังคับใช้สิทธิ · วาระ 4 ปี)',
    systemEn: 'Direct two-round presidential election (Compulsory voting · 4-year term)',
    noteTh: 'ฆาเวียร์ มิเลย์ (La Libertad Avanza · เสรีนิยมขวาจัด) ชนะถล่มทลาย 55.65% (14.55 ล้านเสียง) เหนือ เซร์คิโอ มัสซา 44.35% (11.60 ล้านเสียง) กวาดชัยชนะถึง 20 จาก 24 รัฐ (รวมกอร์โดบา 74% และเมนโดซา 71%) ขณะที่มัสซาชนะเฉพาะบัวโนสไอเรส ชาโก ฟอร์โมซา และซานเตียโกเดลเอสเตโร',
    noteEn: 'Libertarian outsider Javier Milei (LLA) won a sweeping 55.65% (14.55M votes) over Sergio Massa (UP) with 44.35% (11.60M), carrying 20 of 24 provinces/CABA including 74% in Córdoba.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2023_Argentine_general_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งแห่งชาติอาร์เจนตินา (DINE)',
    sourceLabelEn: 'Wikipedia / National Electoral Directorate of Argentina (DINE)',
    mapCredit: 'geoBoundaries (ADM1 · 24 Provinces)',
    turnout: 76.32,
    regionUnitTh: 'รัฐ/เขตปกครอง', regionUnitEn: 'Provinces/CABA',
    partyMeta: {
      LLA: { short: 'มิเลย์ (LLA)', en: 'Javier Milei (LLA)', color: '#7C3AED' },
      UP:  { short: 'มัสซา (UP)', en: 'Sergio Massa (UP)', color: '#0EA5E9' }
    },
    standings: [
      { code: 'LLA', pct: 55.65, votes: 14554560 },
      { code: 'UP',  pct: 44.35, votes: 11598720 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/ar-2023.js — ผลเลือกตั้ง ปธน. อาร์เจนตินา 2023 รอบ 2 (24 รัฐ) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['ar-2023']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/ar-2023.js'), dataOut, 'utf8');
  console.log(`AR data: 24/24 provinces, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   3) NIGERIA (ng) — 37 States + FCT · 2023 Presidential Election (Feb 25, 2023)
   ========================================================================== */
function buildNigeria() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC, 'ng-adm1.geojson'), 'utf8'));
  const NG_TH = {
    'Abuja Federal Capital Territory': 'อาบูจา (FCT)', 'Lagos': 'ลากอส', 'Kano': 'คาโน',
    'Rivers': 'ริเวอร์ส', 'Kaduna': 'คาดูนา', 'Oyo': 'โอโย', 'Borno': 'บอร์โน',
    'Katsina': 'คัตซีนา', 'Anambra': 'อานัมบรา', 'Enugu': 'เอนูกู', 'Delta': 'เดลตา',
    'Ogun': 'โอกุน', 'Imo': 'อิโม', 'Abia': 'อาเบีย', 'Sokoto': 'โซโคโต', 'Plateau': 'ปลาโต'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const isTiny = /Lagos|Abuja/i.test(raw);
    const g = buildPolysToPath(f.geometry, isTiny ? 1.0 : 2.5, 0, 0);
    const en = raw === 'Abuja Federal Capital Territory' ? 'Federal Capital Territory' : raw;
    const th = NG_TH[raw] || en;
    regions.push({ id: en, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en));
  const geoObj = { code: 'ng', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/ng.js — แผนที่ 37 รัฐและอาบูจา FCT ไนจีเรีย */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.ng=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/ng.js'), geoOut, 'utf8');
  console.log(`NG geo: ${regions.length} states, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC, 'ng-2023.wiki'), 'utf8');
  const start = wiki.indexOf('==== By state ====');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;
  byNorm['fct'] = 'Federal Capital Territory';
  byNorm['abuja'] = 'Federal Capital Territory';
  byNorm['nasarawa'] = 'Nasarawa';
  byNorm['nassarawa'] = 'Nasarawa';

  const regionStats = {};
  for (const row of tbl.split(/\n\|-/)) {
    const cells = [];
    for (const line of row.split('\n')) {
      const t = line.trim();
      if (!t.startsWith('|')) continue;
      for (const p of t.slice(1).split('||')) cells.push(p.trim());
    }
    if (cells.length < 15) continue;
    const stRaw = normStr(cleanCell(cells[0]));
    const rid = byNorm[stRaw] || (/Federal Capital Territory|F\.C\.T/i.test(cells[0]) ? 'Federal Capital Territory' : null);
    if (!rid) continue;
    // Columns: 0:State, 1..3:Tinubu(v,%,25%), 4..6:Atiku(v,%,25%), 7..9:Obi(v,%,25%), 10..12:Kwankwaso(v,%,25%), 13..14:Others, 15:Total, 16:Turnout
    const tV = parseIntSafe(cleanCell(cells[1])), tP = parseFloatSafe(cleanCell(cells[2]));
    const aV = parseIntSafe(cleanCell(cells[4])), aP = parseFloatSafe(cleanCell(cells[5]));
    const oV = parseIntSafe(cleanCell(cells[7])), oP = parseFloatSafe(cleanCell(cells[8]));
    const kV = parseIntSafe(cleanCell(cells[10])), kP = parseFloatSafe(cleanCell(cells[11]));
    const tot = parseIntSafe(cleanCell(cells[15]));
    const turn = cells[16] ? parseFloatSafe(cleanCell(cells[16])) : null;
    if (tP < 0 || tP > 100 || aP < 0 || aP > 100 || oP < 0 || oP > 100) throw new Error(`Bad NG pct in ${rid}`);
    const cands = [
      { code: 'APC',  name: 'โบลา ทินูบู (APC)', votes: tV, pct: tP },
      { code: 'PDP',  name: 'อาตีกู อาบูบาการ์ (PDP)', votes: aV, pct: aP },
      { code: 'LP',   name: 'ปีเตอร์ โอบี (LP)', votes: oV, pct: oP },
      { code: 'NNPP', name: 'ราบิอู กวันกวาโซ (NNPP)', votes: kV, pct: kP }
    ].sort((a, b) => b.pct - a.pct);
    regionStats[rid] = {
      winner: cands[0].code,
      totalVotes: tot || (tV + aV + oV + kV),
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      turnout: turn || null,
      candidates: cands
    };
  }
  const missingNG = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`NG matched: ${Object.keys(regionStats).length}/37, missing:`, missingNG);
  if (missingNG.length) throw new Error('Missing NG states: ' + missingNG.join(', '));

  const dataObj = {
    code: 'ng', year: '2023', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีไนจีเรีย 2023', titleEn: '2023 Nigerian Presidential Election',
    dateTh: '25 กุมภาพันธ์ 2023 · เลือกตั้ง ปธน. 36 รัฐ + FCT', dateEn: '25 February 2023 · Presidential (36 States + FCT)',
    systemTh: 'ต้องได้คะแนนรวมสูงสุด และเกิน 25% ในอย่างน้อย 24 จาก 36 รัฐ (ประชาธิปไตยใหญ่สุดในแอฟริกา)',
    systemEn: 'Plurality + at least 25% in 2/3 of states (24 of 36 states)',
    noteTh: 'การแข่งขัน 4 ขั้วที่สูสีที่สุดตั้งแต่ปี 1999: โบลา ทินูบู (APC) ชนะ 36.61% (12 รัฐ) เหนือ อาตีกู อาบูบาการ์ (PDP) 29.07% (12 รัฐ), ปีเตอร์ โอบี (LP · กระแสคนรุ่นใหม่) 25.40% (12 รัฐรวมลากอสและอาบูจา!) และ ราบิอู กวันกวาโซ (NNPP) ชนะรัฐคาโน',
    noteEn: 'Nigeria\'s closest 4-way race since 1999: Bola Tinubu (APC) won 36.61% (12 states) ahead of Atiku Abubakar (PDP, 29.07%, 12 states), Peter Obi (LP, 25.40%, 12 states incl. Lagos & Abuja), and Rabiu Kwankwaso (NNPP, Kano).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2023_Nigerian_presidential_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งอิสระแห่งชาติไนจีเรีย (INEC)',
    sourceLabelEn: 'Wikipedia / Independent National Electoral Commission (INEC)',
    mapCredit: 'geoBoundaries (ADM1 · 37 States)',
    turnout: 26.71,
    regionUnitTh: 'รัฐ/FCT', regionUnitEn: 'States/FCT',
    partyMeta: {
      APC:  { short: 'ทินูบู (APC)', en: 'Bola Tinubu (APC)', color: '#0EA5E9' },
      PDP:  { short: 'อาตีกู (PDP)', en: 'Atiku Abubakar (PDP)', color: '#16A34A' },
      LP:   { short: 'ปีเตอร์ โอบี (LP)', en: 'Peter Obi (LP)', color: '#E11D48' },
      NNPP: { short: 'กวันกวาโซ (NNPP)', en: 'Rabiu Kwankwaso (NNPP)', color: '#9333EA' }
    },
    standings: [
      { code: 'APC',  pct: 36.61, votes: 8794726 },
      { code: 'PDP',  pct: 29.07, votes: 6984520 },
      { code: 'LP',   pct: 25.40, votes: 6101533 },
      { code: 'NNPP', pct: 6.23,  votes: 1496687 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/ng-2023.js — ผลเลือกตั้ง ปธน. ไนจีเรีย 2023 (37 รัฐ/FCT) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['ng-2023']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/ng-2023.js'), dataOut, 'utf8');
  console.log(`NG data: 37/37 states, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   4) SRI LANKA (lk) — 22 Electoral Districts · 2024 Presidential Election
   ========================================================================== */
function buildSriLanka() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC, 'lk-adm2.geojson'), 'utf8'));
  // Merge the 5 northern admin districts into Sri Lanka's 2 official electoral districts (Jaffna & Vanni) -> exact 22!
  const LK_GROUP = {
    'Jaffna District': 'Jaffna', 'Kilinochchi District': 'Jaffna',
    'Mannar District': 'Vanni', 'Mullaitivu District': 'Vanni', 'Vavuniya District': 'Vanni'
  };
  const LK_TH = {
    'Colombo': 'โคลัมโบ', 'Gampaha': 'กัมปาฮา', 'Kalutara': 'กาลูตารา', 'Kandy': 'แคนดี',
    'Galle': 'กอลล์', 'Matara': 'มาตารา', 'Hambantota': 'ฮัมบันโตตา', 'Jaffna': 'จาฟนา',
    'Vanni': 'วันนี (มันนาร์-มุลไลติวู-วาวูนิยา)', 'Trincomalee': 'ตรินโคมาลี', 'Batticaloa': 'บัตติคาโลอา',
    'Ampara': 'อัมปารา', 'Anuradhapura': 'อนุราธปุระ', 'Polonnaruwa': 'โปโลนนารุวะ',
    'Kurunegala': 'กุรุเนกาลา', 'Puttalam': 'ปุตตาลัม', 'Matale': 'มาตาเล', 'Nuwara Eliya': 'นูวาระเอลิยา',
    'Badulla': 'บาดุลลา', 'Monaragala': 'โมนารากาลา', 'Ratnapura': 'รัตนปุระ', 'Kegalle': 'เคกัลเล'
  };

  const buckets = {};
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const ed = LK_GROUP[raw] || raw.replace(/\s+District$/i, '').trim();
    (buckets[ed] = buckets[ed] || []).push(f.geometry);
  }

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [ed, geoms] of Object.entries(buckets)) {
    const g = buildPolysToPath(geoms, 1.2, 0, 0);
    regions.push({ id: ed, en: ed, th: LK_TH[ed] || ed, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.th.localeCompare(b.th, 'th'));
  if (regions.length !== 22) throw new Error('Expected 22 LK electoral districts, got ' + regions.length);
  const geoObj = { code: 'lk', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/lk.js — แผนที่ 22 เขตเลือกตั้ง ศรีลังกา */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.lk=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/lk.js'), geoOut, 'utf8');
  console.log(`LK geo: ${regions.length} electoral districts, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC, 'lk-2024.wiki'), 'utf8');
  const sec = wiki.indexOf('===By district===');
  const tStart = wiki.indexOf('{|', wiki.indexOf('\n|}', sec));
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;
  byNorm['digamadulla'] = 'Ampara';
  byNorm['mahanuwara'] = 'Kandy';
  byNorm['moneragala'] = 'Monaragala';

  const regionStats = {};
  for (const row of tbl.split(/\n\|-/)) {
    const cells = [];
    for (const line of row.split('\n')) {
      const t = line.trim();
      if (!t.startsWith('|')) continue;
      for (const p of t.slice(1).split('||')) cells.push(p.trim());
    }
    if (cells.length < 10) continue;
    const nm = normStr(cleanCell(cells[0]));
    const rid = byNorm[nm];
    if (!rid) continue;
    // 0:District, 1:Province, 2:AKD V, 3:AKD %, 4:Sajith V, 5:Sajith %, 6:Ranil V, 7:Ranil %, 8:Oth V, 9:Oth %, 10:Valid, ..., 14:Turnout
    const aV = parseIntSafe(cleanCell(cells[2])), aP = parseFloatSafe(cleanCell(cells[3]));
    const sV = parseIntSafe(cleanCell(cells[4])), sP = parseFloatSafe(cleanCell(cells[5]));
    const rV = parseIntSafe(cleanCell(cells[6])), rP = parseFloatSafe(cleanCell(cells[7]));
    const tot = parseIntSafe(cleanCell(cells[10]));
    const turn = cells[14] ? parseFloatSafe(cleanCell(cells[14])) : null;
    if (aP <= 0 || aP > 100 || sP <= 0 || sP > 100) throw new Error(`Bad LK pct in ${rid}`);
    const cands = [
      { code: 'NPP', name: 'อนุรา กุมาระ ดิสสานายาเก (NPP)', votes: aV, pct: aP },
      { code: 'SJB', name: 'ซาจิต เปรมาดาสา (SJB)', votes: sV, pct: sP },
      { code: 'IND', name: 'รานิล วิกรมสิงเห (อิสระ)', votes: rV, pct: rP }
    ].sort((a, b) => b.pct - a.pct);
    regionStats[rid] = {
      winner: cands[0].code,
      totalVotes: tot || (aV + sV + rV),
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      turnout: turn || null,
      candidates: cands
    };
  }
  const missingLK = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`LK matched: ${Object.keys(regionStats).length}/22, missing:`, missingLK);
  if (missingLK.length) throw new Error('Missing LK districts: ' + missingLK.join(', '));

  const dataObj = {
    code: 'lk', year: '2024', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีศรีลังกา 2024', titleEn: '2024 Sri Lankan Presidential Election',
    dateTh: '21 กันยายน 2024 · 22 เขตเลือกตั้ง', dateEn: '21 September 2024 · 22 Electoral Districts',
    systemTh: 'จัดอันดับคะแนน 3 ลำดับ (Contingent Vote · นับคะแนนอันดับ 2 ครั้งแรกในประวัติศาสตร์)',
    systemEn: 'Sri Lankan contingent vote (first-ever second-preference count)',
    noteTh: 'อนุรา กุมาระ ดิสสานายาเก (NPP · ฝ่ายซ้ายปฏิรูป) พลิกโฉมการเมืองศรีลังกาหลังวิกฤตเศรษฐกิจ นำรอบแรก 42.31% (15 เขต) ก่อนชนะขาด 55.89% ในการนับคะแนนอันดับ 2 เหนือ ซาจิต เปรมาดาสา (SJB · 32.76% ครอง 7 เขตภาคเหนือ-ตะวันออก-ตอนกลาง)',
    noteEn: 'Anura Kumara Dissanayake (NPP) led the first count with 42.31% (15 districts) and won 55.89% in Sri Lanka\'s first-ever second-preference count over Sajith Premadasa (SJB, 32.76%, 7 districts).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Sri_Lankan_presidential_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งศรีลังกา',
    sourceLabelEn: 'Wikipedia / Election Commission of Sri Lanka',
    mapCredit: 'geoBoundaries (ADM2 · 22 Districts)',
    turnout: 79.46,
    regionUnitTh: 'เขตเลือกตั้ง', regionUnitEn: 'Electoral Districts',
    partyMeta: {
      NPP: { short: 'ดิสสานายาเก (NPP)', en: 'A. K. Dissanayake (NPP)', color: '#C026D3' },
      SJB: { short: 'เปรมาดาสา (SJB)', en: 'Sajith Premadasa (SJB)', color: '#16A34A' },
      IND: { short: 'วิกรมสิงเห (อิสระ)', en: 'Ranil Wickremesinghe (Ind.)', color: '#F59E0B' }
    },
    standings: [
      { code: 'NPP', pct: 42.31, votes: 5634915 },
      { code: 'SJB', pct: 32.76, votes: 4363035 },
      { code: 'IND', pct: 17.27, votes: 2299767 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/lk-2024.js — ผลเลือกตั้ง ปธน. ศรีลังกา 2024 (22 เขตเลือกตั้ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['lk-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/lk-2024.js'), dataOut, 'utf8');
  console.log(`LK data: 22/22 districts, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   5) PAKISTAN (pk) — 5 Provinces/ICT · 2024 National Assembly (266 General Seats)
   ========================================================================== */
function buildPakistan() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC, 'pk-adm1.geojson'), 'utf8'));
  const PK_META = {
    'Punjab': ['PB', 'ปัญจาบ', 'Punjab'],
    'Sindh': ['SD', 'สินธ์ (การาจี)', 'Sindh'],
    'Khyber Pakhtunkhwa': ['KP', 'ไคเบอร์ปัคตูนควา', 'Khyber Pakhtunkhwa'],
    'Balochistan': ['BL', 'บาลูจิสถาน', 'Balochistan'],
    'Islamabad Capital Territory': ['ICT', 'อิสลามาบัด (ICT)', 'Islamabad Capital Territory']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = PK_META[raw];
    if (!m) continue; // skip Gilgit-Baltistan & Azad Kashmir (no National Assembly seats)
    const [id, th, en] = m;
    const isTiny = id === 'ICT';
    const g = buildPolysToPath(f.geometry, isTiny ? 0.6 : 3.2, isTiny ? 0 : 25, 0);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.th.localeCompare(b.th, 'th'));
  const geoObj = { code: 'pk', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/pk.js — แผนที่ 5 แคว้นและเขตนครหลวง ปากีสถาน */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.pk=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/pk.js'), geoOut, 'utf8');
  console.log(`PK geo: ${regions.length} provinces/ICT, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC, 'pk-2024.wiki'), 'utf8');
  const start = wiki.indexOf('=== Results by province or territory ===');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;

  const partyMeta = {
    PTI:  { short: 'อิสระสาย PTI (อิมราน ข่าน)', en: 'PTI-backed Independents', color: '#E11D48' },
    PMLN: { short: 'PML-N (สันนิบาตมุสลิมปากีสถาน)', en: 'PML-N', color: '#16A34A' },
    PPP:  { short: 'PPP (พรรคประชาชนปากีสถาน)', en: 'Pakistan Peoples Party (PPP)', color: '#334155' },
    MQM:  { short: 'MQM-P (การาจี/สินธ์)', en: 'MQM-P', color: '#F59E0B' },
    OTH:  { short: 'JUI-F / PML-Q / อิสระ / อื่นๆ', en: 'JUI-F / Others', color: '#64748B' }
  };
  // Use crisp slate-violet #8B5CF6 for PPP on dark map so Sindh pops vividly instead of dark gray!
  partyMeta.PPP.color = '#8B5CF6';

  const regionStats = {};
  const natSeats = {};
  let totalPK = 0;

  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('!') || l.startsWith('|'));
    if (lines.length < 11) continue;
    const nm = normStr(cleanCell(lines[0].slice(1)));
    const rid = byNorm[nm];
    if (!rid) continue;
    // 0:Prov, 1:Seats, 2:PTI, 3:PMLN, 4:PPP, 5:MQM, 6:JUIF, 7:PMLQ, 8:IPP, 9:IND, 10:Others
    const tot = parseIntSafe(cleanCell(lines[1].slice(1)));
    const pti = parseIntSafe(cleanCell(lines[2].slice(1)));
    const pmln = parseIntSafe(cleanCell(lines[3].slice(1)));
    const ppp = parseIntSafe(cleanCell(lines[4].slice(1)));
    const mqm = parseIntSafe(cleanCell(lines[5].slice(1)));
    const oth = parseIntSafe(cleanCell(lines[6].slice(1))) + parseIntSafe(cleanCell(lines[7].slice(1))) +
                parseIntSafe(cleanCell(lines[8].slice(1))) + parseIntSafe(cleanCell(lines[9].slice(1))) +
                parseIntSafe(cleanCell(lines[10].slice(1)));
    if (pti + pmln + ppp + mqm + oth !== tot) throw new Error(`PK ${rid} seat mismatch`);
    const counts = { PTI: pti, PMLN: pmln, PPP: ppp, MQM: mqm, OTH: oth };
    for (const [k, v] of Object.entries(counts)) if (v > 0) natSeats[k] = (natSeats[k] || 0) + v;
    totalPK += tot;

    const mix = Object.entries(counts).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([code, seats]) => ({ code, seats }));
    regionStats[rid] = {
      seats: tot,
      winner: mix[0].code,
      tie: (mix.length > 1 && mix[0].seats === mix[1].seats) ? [mix[0].code, mix[1].code] : null,
      mix,
      candidates: mix.map(m => ({
        code: m.code,
        name: `${partyMeta[m.code].short} · ${m.seats} ที่นั่ง`,
        pct: Math.round(m.seats / tot * 1000) / 10
      }))
    };
  }
  console.log(`PK matched: ${Object.keys(regionStats).length}/5, general seats:`, totalPK, natSeats);
  if (Object.keys(regionStats).length !== 5 || totalPK !== 266) throw new Error(`PK mismatch: ${totalPK}`);

  const standings = Object.entries(natSeats).sort((a, b) => b[1] - a[1]).map(([code, total]) => ({
    code, total, pct: Math.round(total / 266 * 1000) / 10
  }));

  const dataObj = {
    code: 'pk', year: '2024', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปปากีสถาน 2024', titleEn: '2024 Pakistani General Election',
    dateTh: '8 กุมภาพันธ์ 2024 · สภาแห่งชาติ 266 เขตเลือกตั้งตรง', dateEn: '8 February 2024 · National Assembly (266 General Seats)',
    systemTh: 'สภาแห่งชาติ 336 ที่นั่ง (แบ่งเขตเลือกตั้งตรง 266 + โควตาสตรี/ชนกลุ่มน้อย 70)',
    systemEn: 'National Assembly · 266 directly elected FPTP seats (+ 70 reserved seats)',
    noteTh: 'ผู้สมัครอิสระสายพรรค PTI ของอดีตนายกฯ อิมราน ข่าน ชนะที่นั่งเลือกตั้งตรงมากที่สุด 93 เขต (กวาดไคเบอร์ปัคตูนควา 37/45) ขณะที่ PML-N ครองปัญจาบ (67/141) และ PPP ครองสินธ์ (44/61) ก่อนที่ PML-N + PPP + MQM-P จะจับมือจัดตั้งรัฐบาลผสม',
    noteEn: 'PTI-backed independents won the most directly elected seats (93, sweeping KP 37/45), while PML-N led Punjab (67/141) and PPP led Sindh (44/61), before PML-N and PPP formed a coalition government.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Pakistani_general_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งปากีสถาน (ECP)',
    sourceLabelEn: 'Wikipedia / Election Commission of Pakistan (ECP)',
    mapCredit: 'geoBoundaries (ADM1)',
    totalSeats: 266, majority: 134, turnout: 47.6,
    regionUnitTh: 'แคว้น/เขตนครหลวง', regionUnitEn: 'Provinces/ICT',
    partyMeta, standings, regionStats
  };
  const dataOut = `/* world/data/pk-2024.js — ผลเลือกตั้งทั่วไปปากีสถาน 2024 (5 แคว้น/ICT · 266 เขตเลือกตั้งตรง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['pk-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/pk-2024.js'), dataOut, 'utf8');
  console.log(`PK data: 5/5 regions, 266/266 general seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

buildPoland();
buildArgentina();
buildNigeria();
buildSriLanka();
buildPakistan();
console.log('\nALL 5 BATCH-4 COUNTRIES BUILT & VERIFIED!');

// ค่าที่ตรวจเทียบผลทางการแล้วว่าต้องแก้ เก็บไว้ใน fix-data.js ต้องเรียกเป็นบรรทัดสุดท้ายเสมอ
require('./fix-data.js').run(['pk-2024', 'ng-2023']);
