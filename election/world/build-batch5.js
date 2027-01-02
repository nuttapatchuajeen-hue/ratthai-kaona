/* ============================================================================
   election/world/build-batch5.js
   สร้างชุดแผนที่รายรัฐ/ภูมิภาค + ผลเลือกตั้งล่าสุด Batch 5 (5 ประเทศ -> รวมเป็น 30 ประเทศ!):
   - เนเธอร์แลนด์ (nl) : 12 จังหวัด + สภาผู้แทนฯ ต.ค. 2025 (150 ที่นั่ง)
   - นอร์เวย์ (no)     : 11 มณฑล (รวม 19 เขตเลือกตั้ง) + สภาสตอร์ทิง ก.ย. 2025 (169 ที่นั่ง)
   - เคนยา (ke)        : 47 เคาน์ตี + ปธน. ปี 2022
   - โคลอมเบีย (co)    : 33 จังหวัดและโบโกตา + ปธน. รอบ 2 มิ.ย. 2026
   - เปรู (pe)          : 25 แคว้น + ปธน. รอบ 2 มิ.ย. 2026
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SRC = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch5';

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

function buildPolysToPath(geoms, eps, minArea, dec, maxLat) {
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
    const proj = (poly[0] || []).map(([lon, lat]) => project(lon, maxLat != null ? Math.min(maxLat, lat) : lat));
    return { poly, rc: ringAreaAndCentroid(proj) };
  }).sort((a, b) => b.rc.area - a.rc.area);

  for (let pi = 0; pi < scored.length; pi++) {
    const { poly } = scored[pi];
    for (let rIdx = 0; rIdx < poly.length; rIdx++) {
      const proj = poly[rIdx].map(([lon, lat]) => project(lon, maxLat != null ? Math.min(maxLat, lat) : lat));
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
    .replace(/Ø/g, 'O').replace(/ø/g, 'o').replace(/Å/g, 'A').replace(/å/g, 'a').replace(/Æ/g, 'AE').replace(/æ/g, 'ae')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`–—-]/g, ' ')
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
    .replace(/\{\{flag\|([^|{}]+)(?:\|([^}]*))?\}\}/gi, (_, a, rest) => { const m = rest && rest.match(/(?:^|\|)name=([^|]+)/i); return m ? m[1] : a; })
    .replace(/\{\{color\|[^|{}]+\|([^{}]+)\}\}/gi, '$1')
    .replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, '$1')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/\{\{[^{}]*\}\}/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/'''?/g, '')
    .replace(/†/g, '')
    .replace(/&nbsp;/g, ' ')
    .trim();
}

function parseIntSafe(s) { const m = String(s || '').replace(/,/g, '').match(/-?\d+/); return m ? parseInt(m[0], 10) : 0; }
function parseFloatSafe(s) { const m = String(s || '').replace(/,/g, '').match(/-?\d+(?:\.\d+)?/); return m ? parseFloat(m[0]) : 0; }

/* ============================================================================
   1) NETHERLANDS (nl) — 12 Provinces · Oct 2025 General Election (150 seats)
   ========================================================================== */
function buildNetherlands() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC, 'nl-adm1.geojson'), 'utf8'));
  const NL_META = {
    'Drenthe': ['DR', 'เดรนเทอ', 'Drenthe'],
    'Flevoland': ['FL', 'เฟลโฟลันด์', 'Flevoland'],
    'Fryslân': ['FR', 'ฟรีสลันด์', 'Friesland'],
    'Friesland': ['FR', 'ฟรีสลันด์', 'Friesland'],
    'Gelderland': ['GE', 'เกลเดอร์ลันด์', 'Gelderland'],
    'Groningen': ['GR', 'โกรนิงเงิน', 'Groningen'],
    'Limburg': ['LI', 'ลิมบูร์ก', 'Limburg'],
    'Noord-Brabant': ['NB', 'นอร์ทบราบันต์', 'North Brabant'],
    'Noord-Holland': ['NH', 'นอร์ทฮอลแลนด์ (อัมสเตอร์ดัม)', 'North Holland'],
    'Overijssel': ['OV', 'โอเฟอไรส์เซิล', 'Overijssel'],
    'Utrecht': ['UT', 'ยูเทรกต์', 'Utrecht'],
    'Zeeland': ['ZE', 'เซแลนด์', 'Zeeland'],
    'Zuid-Holland': ['ZH', 'เซาท์ฮอลแลนด์ (รอตเทอร์ดัม-เฮก)', 'South Holland']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = NL_META[raw];
    if (!m) throw new Error('Unknown NL province: ' + raw);
    const [id, th, en] = m;
    const g = buildPolysToPath(f.geometry, 1.4, 5, 0);
    regions.push({ id, en, th, local: raw, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.th.localeCompare(b.th, 'th'));
  const geoObj = { code: 'nl', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/nl.js — แผนที่ 12 จังหวัด เนเธอร์แลนด์ */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.nl=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/nl.js'), geoOut, 'utf8');
  console.log(`NL geo: ${regions.length} provinces, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC, 'nl-2025.wiki'), 'utf8');
  const start = wiki.indexOf('===By province===');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const byNorm = {};
  for (const r of regions) { byNorm[normStr(r.en)] = r.id; byNorm[normStr(r.local)] = r.id; }
  byNorm['friesland'] = 'FR';

  const partyMeta = {
    D66: { short: 'D66 (เดโมแครต 66 · เยตเทน)', en: 'Democrats 66 (D66)', color: '#16A34A' },
    PVV: { short: 'PVV (พรรคเสรีภาพ · วิลเดอร์ส)', en: 'Party for Freedom (PVV)', color: '#1D4ED8' },
    VVD: { short: 'VVD (เสรีนิยมขวากลาง)', en: 'VVD', color: '#F97316' },
    GLP: { short: 'GL/PvdA (กรีน-แรงงาน)', en: 'GroenLinks–PvdA', color: '#DC2626' },
    CDA: { short: 'CDA (คริสเตียนเดโมแครต)', en: 'CDA', color: '#059669' },
    JA21:{ short: 'JA21', en: 'JA21', color: '#6366F1' },
    FVD: { short: 'FvD', en: 'Forum for Democracy', color: '#991B1B' },
    OTH: { short: 'พรรคอื่นๆ (BBB / Denk / SGP / ฯลฯ)', en: 'Others (BBB/SGP/etc.)', color: '#64748B' }
  };
  // Distinct vivid teal for CDA vs emerald D66
  partyMeta.CDA.color = '#0EA5E9';

  const regionStats = {};
  const COL_CODES = ['D66', 'PVV', 'VVD', 'GLP', 'CDA', 'JA21', 'FVD'];
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 8) continue;
    const nm = normStr(cleanCell(lines[0].slice(1)));
    const rid = byNorm[nm];
    if (!rid) continue;
    const cands = [];
    for (let i = 0; i < COL_CODES.length; i++) {
      const pct = parseFloatSafe(cleanCell(lines[1 + i].slice(1)));
      if (pct > 0 && pct <= 100) cands.push({ code: COL_CODES[i], name: partyMeta[COL_CODES[i]].short, pct });
    }
    cands.sort((a, b) => b.pct - a.pct);
    regionStats[rid] = {
      winner: cands[0].code,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  const missingNL = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`NL matched: ${Object.keys(regionStats).length}/12, missing:`, missingNL);
  if (missingNL.length) throw new Error('Missing NL provinces: ' + missingNL.join(', '));

  const dataObj = {
    code: 'nl', year: '2025', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปเนเธอร์แลนด์ 2025', titleEn: '2025 Dutch General Election',
    dateTh: '29 ตุลาคม 2025 · สภาผู้แทนฯ 150 ที่นั่ง', dateEn: '29 October 2025 · House of Representatives (150 seats)',
    systemTh: 'สภาผู้แทนฯ 150 ที่นั่ง · สัดส่วนเขตเดียวทั้งประเทศ เกณฑ์เข้าสภา 0.67% (เกณฑ์ชนะ 76)',
    systemEn: 'House of Representatives · 150 nationwide PR seats (0.67% threshold · 76 majority)',
    noteTh: 'พรรค D66 ภายใต้ ร็อบ เยตเทน พุ่งขึ้น 17 ที่นั่ง เฉือนชนะคะแนนนิยม 16.9% ต่อ 16.7% และได้ 26 ที่นั่งเท่ากับพรรค PVV ของเคียร์ต วิลเดอร์ส (ลดลง 11 ที่นั่ง) ก่อนที่ D66 + CDA + VVD จะร่วมกันจัดตั้งรัฐบาลผสมภายใต้ ร็อบ เยตเทน ใน ก.พ. 2026',
    noteEn: 'Rob Jetten\'s D66 surged (+17 seats) to narrowly lead popular vote (16.9% vs 16.7%), tying Geert Wilders\' PVV at 26 seats each, before forming a D66–CDA–VVD coalition government.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2025_Dutch_general_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งเนเธอร์แลนด์ (Kiesraad)',
    sourceLabelEn: 'Wikipedia / Electoral Council of the Netherlands',
    mapCredit: 'geoBoundaries (ADM1 · 12 Provinces)',
    totalSeats: 150, majority: 76, turnout: 78.3,
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    partyMeta,
    standings: [
      { code: 'D66', total: 26, pct: 16.9 },
      { code: 'PVV', total: 26, pct: 16.7 },
      { code: 'VVD', total: 22, pct: 14.2 },
      { code: 'GLP', total: 20, pct: 12.8 },
      { code: 'CDA', total: 18, pct: 11.8 },
      { code: 'JA21', total: 9, pct: 6.0 },
      { code: 'FVD', total: 7, pct: 4.5 },
      { code: 'OTH', total: 22, pct: 17.1 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/nl-2025.js — ผลเลือกตั้งทั่วไปเนเธอร์แลนด์ 2025 (12 จังหวัด · 150 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['nl-2025']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/nl-2025.js'), dataOut, 'utf8');
  console.log(`NL data: 12/12 provinces, 150 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   2) NORWAY (no) — 11 Counties (19 Constituencies) · Sept 2025 Storting (169 seats)
   ========================================================================== */
function buildNorway() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC, 'no-adm1.geojson'), 'utf8'));
  const NO_META = {
    'Oslo': ['OSL', 'ออสโล', 'Oslo'],
    'Viken': ['VIK', 'วิกเกน (อาเกอร์ชูส-เอิสต์โฟลด์-บุสเกอรุด)', 'Viken'],
    'Innlandet': ['INN', 'อินน์ลันเดต', 'Innlandet'],
    'Vestfold og Telemark': ['VT', 'เวสต์โฟลด์และเทเลมาร์ก', 'Vestfold & Telemark'],
    'Agder': ['AGD', 'อักเดอร์', 'Agder'],
    'Rogaland': ['ROG', 'โรกาลันด์ (สตาวันเงอร์)', 'Rogaland'],
    'Vestland': ['VSL', 'เวสต์ลันด์ (แบร์เกน)', 'Vestland'],
    'Møre og Romsdal': ['MR', 'เมอเรอและรุมส์ดาล', 'Møre og Romsdal'],
    'Trøndelag': ['TRD', 'เทรินเดอลาก (ทรอนด์ไฮม์)', 'Trøndelag'],
    'Nordland': ['NLD', 'นอร์ดลันด์', 'Nordland'],
    'Troms og Finnmark': ['TF', 'ทรอมส์และฟินน์มาร์ก', 'Troms & Finnmark']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = NO_META[raw];
    if (!m) throw new Error('Unknown NO county: ' + raw);
    const [id, th, en] = m;
    const isTiny = id === 'OSL';
    const g = buildPolysToPath(f.geometry, isTiny ? 1.0 : 5.5, isTiny ? 0 : 120, 0, 72);
    regions.push({ id, en, th, local: raw, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.th.localeCompare(b.th, 'th'));
  const geoObj = { code: 'no', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/no.js — แผนที่ 11 มณฑล นอร์เวย์ */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.no=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/no.js'), geoOut, 'utf8');
  console.log(`NO geo: ${regions.length} counties, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const CONST_TO_COUNTY = {
    'oslo': 'OSL', 'ostfold': 'VIK', 'akershus': 'VIK', 'buskerud': 'VIK',
    'hedmark': 'INN', 'oppland': 'INN', 'vestfold': 'VT', 'telemark': 'VT',
    'aust agder': 'AGD', 'vest agder': 'AGD', 'rogaland': 'ROG',
    'hordaland': 'VSL', 'sogn og fjordane': 'VSL', 'more og romsdal': 'MR',
    'sor trondelag': 'TRD', 'nord trondelag': 'TRD', 'nordland': 'NLD',
    'troms': 'TF', 'finnmark': 'TF'
  };

  const wiki = fs.readFileSync(path.join(SRC, 'no-2025.wiki'), 'utf8');
  const start = wiki.indexOf('=== Results by constituency ===');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  // Columns in no-2025 constituency table (pairs of %, seats): Ap, FrP, H, SV, Sp, R, MDG, KrF, V, Others
  const NO_COLS = ['AP', 'FRP', 'H', 'SV', 'SP', 'R', 'MDG', 'KRF', 'V'];
  const countySeats = {};
  for (const r of regions) countySeats[r.id] = {};
  const natSeats = {};
  let sumNO = 0;

  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 19) continue;
    const nm = normStr(cleanCell(lines[0].slice(1)));
    const cid = CONST_TO_COUNTY[nm];
    if (!cid) continue;
    for (let i = 0; i < NO_COLS.length; i++) {
      const pCode = NO_COLS[i];
      const seats = parseIntSafe(cleanCell(lines[2 + i * 2].slice(1)));
      if (seats > 0) {
        countySeats[cid][pCode] = (countySeats[cid][pCode] || 0) + seats;
        natSeats[pCode] = (natSeats[pCode] || 0) + seats;
        sumNO += seats;
      }
    }
  }
  console.log('NO parsed seats:', sumNO, natSeats);
  if (sumNO !== 169) throw new Error(`NO seat sum mismatch: expected 169, got ${sumNO}`);

  const partyMeta = {
    AP:  { short: 'แรงงาน (Ap · สเตอเรอ)', en: 'Labour Party (Ap)', color: '#E11D48' },
    FRP: { short: 'ก้าวหน้า (FrP · ลิสต์เฮาก์)', en: 'Progress Party (FrP)', color: '#1E40AF' },
    H:   { short: 'อนุรักษนิยม (Høyre)', en: 'Conservative Party (H)', color: '#0284C7' },
    SV:  { short: 'ซ้ายสังคมนิยม (SV)', en: 'Socialist Left (SV)', color: '#DB2777' },
    SP:  { short: 'เซ็นเตอร์ (Sp)', en: 'Centre Party (Sp)', color: '#16A34A' },
    R:   { short: 'เรด (Rødt)', en: 'Red Party (R)', color: '#991B1B' },
    MDG: { short: 'กรีน (MDG)', en: 'Green Party (MDG)', color: '#22C55E' },
    KRF: { short: 'คริสเตียนเดโมแครต (KrF)', en: 'Christian Democrats (KrF)', color: '#F59E0B' },
    V:   { short: 'เสรีนิยม (Venstre)', en: 'Liberal Party (V)', color: '#0D9488' }
  };

  const regionStats = {};
  for (const r of regions) {
    const sc = countySeats[r.id];
    const tot = Object.values(sc).reduce((a, b) => a + b, 0);
    const mix = Object.entries(sc).sort((a, b) => b[1] - a[1]).map(([code, seats]) => ({ code, seats }));
    regionStats[r.id] = {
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

  const natPcts = { AP: 28.0, FRP: 23.8, H: 14.6, SV: 5.6, SP: 5.6, R: 5.3, MDG: 4.7, KRF: 4.2, V: 3.7 };
  const standings = Object.entries(natSeats).sort((a, b) => b[1] - a[1]).map(([code, total]) => ({ code, total, pct: natPcts[code] || 0 }));

  const dataObj = {
    code: 'no', year: '2025', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งรัฐสภานอร์เวย์ 2025', titleEn: '2025 Norwegian Parliamentary Election',
    dateTh: '8 กันยายน 2025 · สภาสตอร์ทิง 169 ที่นั่ง', dateEn: '8 September 2025 · Storting (169 seats)',
    systemTh: 'สภาสตอร์ทิง 169 ที่นั่ง · สัดส่วน 19 เขต + 19 ชดเชย (เกณฑ์ 4% · เกณฑ์ชนะ 85)',
    systemEn: 'Storting · 169 PR seats across 19 constituencies (4% leveling · 85 majority)',
    noteTh: 'พรรคแรงงาน (Ap) ของนายกฯ โยนาส การ์ สเตอเรอ คว้าอันดับ 1 ที่ 53 ที่นั่ง (28.0%) พาขั้วซ้าย-เขียวรวม 88 ต่อ 81 ที่นั่งครองรัฐบาลต่อสมัยที่ 2 ขณะที่พรรค FrP พุ่งขึ้นเป็นแกนนำฝ่ายค้านที่ 47 ที่นั่ง (23.8%) แซงพรรคอนุรักษนิยม Høyre (24 ที่นั่ง)',
    noteEn: 'PM Jonas Gahr Støre\'s Labour Party (Ap) won 53 seats (28.0%), securing an 88–81 majority for the red-green bloc, while the Progress Party (FrP) surged to 47 seats as the main opposition.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2025_Norwegian_parliamentary_election',
    sourceLabelTh: 'วิกิพีเดีย / สำนักงานการเลือกตั้งนอร์เวย์ (Valgdirektoratet)',
    sourceLabelEn: 'Wikipedia / Norwegian Directorate of Elections',
    mapCredit: 'geoBoundaries (ADM1 · 11 Counties)',
    totalSeats: 169, majority: 85, turnout: 79.9,
    regionUnitTh: 'มณฑล', regionUnitEn: 'Counties',
    partyMeta, standings, regionStats
  };
  const dataOut = `/* world/data/no-2025.js — ผลเลือกตั้งรัฐสภานอร์เวย์ 2025 (11 มณฑล · 169 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['no-2025']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/no-2025.js'), dataOut, 'utf8');
  console.log(`NO data: 11/11 counties, 169/169 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   3) KENYA (ke) — 47 Counties · 2022 Presidential Election (Aug 9, 2022)
   ========================================================================== */
function buildKenya() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC, 'ke-adm1.geojson'), 'utf8'));
  const KE_TH = {
    'Nairobi': 'ไนโรบี', 'Mombasa': 'มอมบาซา', 'Kisumu': 'คิซูมู', 'Nakuru': 'นากูรู',
    'Kiambu': 'เคียมบู', 'Uasin Gishu': 'อูอาซินกิชู', 'Kakamega': 'คากาเมกา', 'Machakos': 'มาชาคอส',
    'Kilifi': 'คิลิฟี', 'Meru': 'เมรู', 'Turkana': 'ทูร์คานา', 'Garissa': 'การิสซา'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const isTiny = /Nairobi|Mombasa|Vihiga|Nyamira|Kirinyaga/i.test(raw);
    const g = buildPolysToPath(f.geometry, isTiny ? 0.8 : 2.2, 0, 0);
    regions.push({ id: raw, en: raw, th: KE_TH[raw] || raw, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en));
  const geoObj = { code: 'ke', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/ke.js — แผนที่ 47 เคาน์ตี เคนยา */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.ke=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/ke.js'), geoOut, 'utf8');
  console.log(`KE geo: ${regions.length} counties, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  // Official IEBC Form 34C (15 Aug 2022) county-by-county CSV — exact candidate totals for all 47 counties
  const csvLines = fs.readFileSync(path.join(SRC, 'ke-2022-form34c.csv'), 'utf8').trim().split(/\r?\n/).slice(1);
  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;
  const KE_ALIAS = {
    'murang a': 'muranga', 'muranga': 'muranga',
    'elgeyo marakwet': 'elgeyo marakwet', 'elgeyo/marakwet': 'elgeyo marakwet', 'keiyo marakwet': 'elgeyo marakwet',
    'tharaka nithi': 'tharaka', 'nairobi city': 'nairobi', 'taita taveta': 'taita taveta',
    'trans nzoia': 'trans nzoia', 'homa bay': 'homa bay', 'west pokot': 'west pokot'
  };

  const regionStats = {};
  let sumR = 0, sumO = 0, sumWj = 0, sumWi = 0, sumAll = 0;
  for (const line of csvLines) {
    const [,,rowType,,nameRaw,,odStr,ruStr,wiStr,wjStr] = line.split(',');
    if (rowType !== 'county') continue;
    const nm = normStr(nameRaw);
    const rid = byNorm[nm] || byNorm[KE_ALIAS[nm]] || Object.entries(byNorm).find(([k]) => k.replace(/\s+/g,'') === nm.replace(/\s+/g,''))?.[1];
    if (!rid) throw new Error('Unmatched KE Form 34C county: ' + nameRaw);
    const rV = parseInt(ruStr, 10), oV = parseInt(odStr, 10), wjV = parseInt(wjStr, 10), wiV = parseInt(wiStr, 10);
    const tot = rV + oV + wjV + wiV;
    sumR += rV; sumO += oV; sumWj += wjV; sumWi += wiV; sumAll += tot;
    const pctOf = v => Math.round((v / tot) * 10000) / 100;
    const cands = [
      { code: 'UDA',   name: 'วิลเลียม รูโต (Kenya Kwanza · UDA)', votes: rV,  pct: pctOf(rV) },
      { code: 'AZM',   name: 'ไรลา โอดิงกา (Azimio la Umoja)',       votes: oV,  pct: pctOf(oV) },
      { code: 'ROOT',  name: 'จอร์จ วาจักโกยาห์ (Roots Party)',      votes: wjV, pct: pctOf(wjV) },
      { code: 'AGANO', name: 'เดวิด ไวฮิกา มเวาเร (Agano Party)',    votes: wiV, pct: pctOf(wiV) }
    ].sort((a, b) => b.votes - a.votes);
    regionStats[rid] = {
      winner: cands[0].code,
      totalVotes: tot,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  const missingKE = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`KE Form 34C matched: ${Object.keys(regionStats).length}/47, domestic sum:${sumAll} (Ruto:${sumR} Odinga:${sumO}), missing:`, missingKE);
  if (missingKE.length || sumAll > 14213027) throw new Error('KE Form 34C audit failed: missing=' + missingKE.join(',') + ' sum=' + sumAll);

  const dataObj = {
    code: 'ke', year: '2022', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีเคนยา 2022', titleEn: '2022 Kenyan Presidential Election',
    dateTh: '9 สิงหาคม 2022 · 47 เคาน์ตี', dateEn: '9 August 2022 · 47 Counties',
    systemTh: 'ต้องได้คะแนนเกิน 50% ทั่วประเทศ และอย่างน้อย 25% ใน 24 จาก 47 เคาน์ตี',
    systemEn: '50%+1 nationwide and at least 25% in 24 of 47 counties',
    noteTh: 'การเลือกตั้งที่สูสีที่สุดในประวัติศาสตร์เคนยา (ข้อมูลทางการ IEBC Form 34C): วิลเลียม รูโต (Kenya Kwanza) เฉือนชนะ ไรลา โอดิงกา (Azimio) 50.49% ต่อ 48.85% (ห่างเพียง 233,211 เสียง) โดยรูโตครองริฟต์วัลเลย์และตอนกลาง (20 เคาน์ตี) ขณะที่โอดิงกาครองไนโรบี ชายฝั่งมอมบาซา ตะวันตก และภาคเหนือ (27 เคาน์ตี)',
    noteEn: 'Kenya\'s tightest presidential race (official IEBC Form 34C): William Ruto (Kenya Kwanza) narrowly edged Raila Odinga (Azimio) 50.49% to 48.85% (by 233,211 votes), winning 20 Central & Rift Valley counties while Odinga won 27 counties.',
    sourceUrl: 'https://github.com/munyingi/kenya-elections-data/blob/main/data/bronze/iebc_2022_form34c_president_county.csv',
    sourceLabelTh: 'คณะกรรมการการเลือกตั้งอิสระเคนยา (IEBC Form 34C)',
    sourceLabelEn: 'Independent Electoral and Boundaries Commission of Kenya (IEBC Form 34C)',
    mapCredit: 'geoBoundaries (ADM1 · 47 Counties)',
    turnout: 64.77,
    regionUnitTh: 'เคาน์ตี', regionUnitEn: 'Counties',
    partyMeta: {
      UDA:   { short: 'รูโต (Kenya Kwanza)', en: 'William Ruto (UDA)', color: '#EAB308' },
      AZM:   { short: 'โอดิงกา (Azimio)', en: 'Raila Odinga (Azimio)', color: '#2563EB' },
      ROOT:  { short: 'วาจักโกยาห์ (Roots)', en: 'George Wajackoyah (Roots)', color: '#16A34A' },
      AGANO: { short: 'ไวฮิกา (Agano)', en: 'David Waihiga (Agano)', color: '#8B5CF6' }
    },
    standings: [
      { code: 'UDA',   pct: 50.49, votes: 7176141 },
      { code: 'AZM',   pct: 48.85, votes: 6942930 },
      { code: 'ROOT',  pct: 0.44,  votes: 61969 },
      { code: 'AGANO', pct: 0.23,  votes: 31987 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/ke-2022.js — ผลเลือกตั้ง ปธน. เคนยา 2022 (47 เคาน์ตี) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['ke-2022']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/ke-2022.js'), dataOut, 'utf8');
  console.log(`KE data: 47/47 counties, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   4) COLOMBIA (co) — 33 Departments + Bogotá · June 2026 Presidential Runoff
   ========================================================================== */
function buildColombia() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC, 'co-adm1.geojson'), 'utf8'));
  const CO_TH = {
    'Distrito Capital de Bogotá': 'โบโกตา (เมืองหลวง)', 'Antioquia': 'อันติโอเกีย (เมเดยิน)',
    'Valle del Cauca': 'บาเยเดลเกากา (กาลี)', 'Atlántico': 'อัตลันติโก (บาร์รังกียา)',
    'Cundinamarca': 'กุนดินามาร์กา', 'Santander': 'ซานตันเดร์', 'Bolívar': 'โบลิบาร์ (การ์ตาเฮนา)',
    'Nariño': 'นาริญโญ', 'Córdoba': 'กอร์โดบา', 'Tolima': 'โตลิมา', 'Boyacá': 'โบยากา',
    'Amazonas': 'อามาโซนัส', 'Cauca': 'เกากา', 'Meta': 'เมตา', 'Chocó': 'โชโก'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const isTiny = /Bogot|San Andr|Quind|Risara|Atl/i.test(raw);
    const g = buildPolysToPath(f.geometry, isTiny ? 1.0 : 3.2, isTiny ? 0 : 25, 0);
    const en = /Bogot/i.test(raw) ? 'Bogotá' : raw;
    const th = CO_TH[raw] || en;
    regions.push({ id: en, en, th, local: raw, ...g });
    // Keep camera framed cleanly on mainland Colombia (San Andrés archipelago stays clickable in Caribbean)
    if (!/San Andr/i.test(raw)) {
      if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
      if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
    }
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'es'));
  const geoObj = { code: 'co', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/co.js — แผนที่ 33 จังหวัดและโบโกตา โคลอมเบีย */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.co=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/co.js'), geoOut, 'utf8');
  console.log(`CO geo: ${regions.length} depts, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC, 'co-2026.wiki'), 'utf8');
  const start = wiki.indexOf('==== Second round ====', wiki.indexOf('=== By department ==='));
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
    let rid = byNorm[nm];
    if (!rid && /san andres/i.test(nm)) rid = regions.find(r => /San Andr/i.test(r.en))?.id;
    if (!rid && /guajira/i.test(nm)) rid = regions.find(r => /Guajira/i.test(r.en))?.id;
    if (!rid && /bogota/i.test(nm)) rid = 'Bogotá';
    if (!rid) rid = Object.entries(byNorm).find(([k]) => k.includes(nm) || nm.includes(k))?.[1];
    if (!rid) continue;
    const dV = parseIntSafe(cleanCell(lines[1].slice(1))), dP = parseFloatSafe(cleanCell(lines[2].slice(1)));
    const cV = parseIntSafe(cleanCell(lines[3].slice(1))), cP = parseFloatSafe(cleanCell(lines[4].slice(1)));
    if (dP <= 0 || dP > 100 || cP <= 0 || cP > 100) throw new Error(`Bad CO pct in ${rid}`);
    const cands = [
      { code: 'MSN', name: 'อาเบลาร์โด เด ลา เอสปรีเอยา (Defenders / MSN)', votes: dV, pct: dP },
      { code: 'PH',  name: 'อีบัน เซเปดา (Historic Pact)', votes: cV, pct: cP }
    ].sort((a, b) => b.pct - a.pct);
    regionStats[rid] = {
      winner: cands[0].code,
      totalVotes: dV + cV,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  const missingCO = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`CO matched: ${Object.keys(regionStats).length}/33, missing:`, missingCO);
  if (missingCO.length) throw new Error('Missing CO depts: ' + missingCO.join(', '));

  const dataObj = {
    code: 'co', year: '2026', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีโคลอมเบีย 2026 (รอบ 2)', titleEn: '2026 Colombian Presidential Runoff',
    dateTh: 'มิถุนายน 2026 · ปธน. รอบชี้ขาด (32 จังหวัด + โบโกตา)', dateEn: 'June 2026 · Presidential Runoff (33 Depts)',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงระบบ 2 รอบ (วาระเดียว 4 ปี ห้ามลงสมัครซ้ำ)',
    systemEn: 'Direct two-round presidential election (single 4-year term)',
    noteTh: 'การเลือกตั้งรอบชี้ขาดที่สูสีมากในโคลอมเบีย: อาเบลาร์โด เด ลา เอสปรีเอยา (ขั้วอนุรักษนิยม) เฉือนชนะ อีบัน เซเปดา (แนวร่วม Historic Pact) ด้วยคะแนน 49.66% (12.96 ล้านเสียง) ต่อ 48.70% (12.71 ล้านเสียง) โดยครองแอนดีสตอนกลาง-อันติโอเกีย ขณะที่เซเปดาครองโบโกตา ชายฝั่งแคริบเบียน-แปซิฟิก และอเมซอน',
    noteEn: 'In a tight runoff, Abelardo de la Espriella narrowly defeated Iván Cepeda (Historic Pact) 49.66% (12.96M) to 48.70% (12.71M), winning the Andean heartland & Antioquia while Cepeda carried Bogotá, coasts, and the Amazon.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2026_Colombian_presidential_election',
    sourceLabelTh: 'วิกิพีเดีย / สำนักทะเบียนแห่งชาติโคลอมเบีย (Registraduría)',
    sourceLabelEn: 'Wikipedia / National Civil Registry of Colombia',
    mapCredit: 'geoBoundaries (ADM1 · 33 Depts)',
    turnout: 64.0,
    regionUnitTh: 'จังหวัด/โบโกตา', regionUnitEn: 'Departments/Bogotá',
    partyMeta: {
      MSN: { short: 'เด ลา เอสปรีเอยา (ฝ่ายขวา)', en: 'A. de la Espriella', color: '#2563EB' },
      PH:  { short: 'เซเปดา (Historic Pact)', en: 'Iván Cepeda (Historic Pact)', color: '#E11D48' }
    },
    standings: [
      { code: 'MSN', pct: 49.66, votes: 12960166 },
      { code: 'PH',  pct: 48.70, votes: 12708312 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/co-2026.js — ผลเลือกตั้ง ปธน. โคลอมเบีย 2026 รอบ 2 (33 จังหวัด) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['co-2026']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/co-2026.js'), dataOut, 'utf8');
  console.log(`CO data: 33/33 depts, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   5) PERU (pe) — 25 Regions (incl. Callao & Lima) · June 7, 2026 Presidential Runoff
   ========================================================================== */
function buildPeru() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC, 'pe-adm1.geojson'), 'utf8'));
  const PE_TH = {
    'Lima': 'ลิมา (เมืองหลวงและแคว้น)', 'Callao': 'กายาโอ', 'Arequipa': 'อาเรกิปา',
    'Cusco': 'กุสโก', 'La Libertad': 'ลาลิเบร์ตัด', 'Piura': 'ปิวรา', 'Puno': 'ปูโน',
    'Loreto': 'โลเรโต (อเมซอน)', 'Cajamarca': 'กาฮามาร์กา', 'Junín': 'ฮูนิน', 'Ancash': 'อังกัช',
    'Lambayeque': 'ลัมบาเยเก', 'Ica': 'อิกา', 'Tacna': 'ตักนา', 'Ucayali': 'อูกายาลี',
    'Ayacucho': 'อายากูโช', 'San Martín': 'ซานมาร์ติน', 'Huánuco': 'อัวโนโก',
    'Amazonas': 'อามาโซนัส', 'Apurímac': 'อาปูริมัก', 'Huancavelica': 'อวนกาเบลิกา',
    'Madre de Dios': 'มาเดรเดดิโอส', 'Moquegua': 'โมเกกัว', 'Pasco': 'ปัสโก', 'Tumbes': 'ตุมเบส'
  };

  // Merge Municipalidad Metropolitana de Lima + Lima into 1 Lima region, normalize El Callao -> Callao -> exact 25!
  const buckets = {};
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const key = /Lima/i.test(raw) ? 'Lima' : (/Callao/i.test(raw) ? 'Callao' : raw);
    (buckets[key] = buckets[key] || []).push(f.geometry);
  }

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [en, geoms] of Object.entries(buckets)) {
    const isTiny = en === 'Callao' || en === 'Tumbes';
    const g = buildPolysToPath(geoms, isTiny ? 0.8 : 3.2, isTiny ? 0 : 20, 0);
    regions.push({ id: en, en, th: PE_TH[en] || en, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'es'));
  if (regions.length !== 25) throw new Error('Expected 25 PE regions, got ' + regions.length);
  const geoObj = { code: 'pe', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/pe.js — แผนที่ 25 แคว้น เปรู */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.pe=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/pe.js'), geoOut, 'utf8');
  console.log(`PE geo: ${regions.length} regions, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC, 'pe-2026.wiki'), 'utf8');
  const start = wiki.indexOf('===== Second round =====', wiki.indexOf('==== By department ===='));
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;

  const regionStats = {};
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('!') || l.startsWith('|'));
    if (lines.length < 5) continue;
    const nm = normStr(cleanCell(lines[0].slice(1)));
    const rid = byNorm[nm];
    if (!rid) continue;
    const fV = parseIntSafe(cleanCell(lines[1].slice(1))), fP = parseFloatSafe(cleanCell(lines[2].slice(1)));
    const sV = parseIntSafe(cleanCell(lines[3].slice(1))), sP = parseFloatSafe(cleanCell(lines[4].slice(1)));
    const turn = lines[10] ? parseFloatSafe(cleanCell(lines[10].slice(1))) : null;
    if (fP <= 0 || fP > 100 || sP <= 0 || sP > 100) throw new Error(`Bad PE pct in ${rid}: ${fP}/${sP}`);
    const cands = [
      { code: 'FP', name: 'เคอิโกะ ฟูจิโมริ (Popular Force)', votes: fV, pct: fP },
      { code: 'JP', name: 'โรแบร์โต ซานเชซ (Together for Peru)', votes: sV, pct: sP }
    ].sort((a, b) => b.pct - a.pct);
    regionStats[rid] = {
      winner: cands[0].code,
      totalVotes: fV + sV,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      turnout: turn || null,
      candidates: cands
    };
  }
  const missingPE = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`PE matched: ${Object.keys(regionStats).length}/25, missing:`, missingPE);
  if (missingPE.length) throw new Error('Missing PE regions: ' + missingPE.join(', '));

  const dataObj = {
    code: 'pe', year: '2026', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีเปรู 2026 (รอบ 2)', titleEn: '2026 Peruvian Presidential Runoff',
    dateTh: '7 มิถุนายน 2026 · ปธน. รอบชี้ขาด (25 แคว้น)', dateEn: '7 June 2026 · Presidential Runoff (25 Regions)',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงระบบ 2 รอบ (บังคับใช้สิทธิ · วาระ 5 ปี)',
    systemEn: 'Direct two-round presidential election (Compulsory voting · 5-year term)',
    noteTh: 'เฉือนชนะด้วยส่วนต่างเพียง 49,641 เสียง: เคอิโกะ ฟูจิโมริ (Popular Force) ชนะเลือกตั้ง ปธน. เป็นครั้งแรกในการเข้าชิงรอบ 2 ครั้งที่ 4 ด้วยคะแนน 50.14% (9.22 ล้านเสียง · ครองลิมา กายาโอ และชายฝั่งตอนเหนือ) เหนือ โรแบร์โต ซานเชซ 49.86% (9.17 ล้านเสียง · ครองแอนดีสตอนใต้และกุสโก-ปูโน)',
    noteEn: 'In a photo finish decided by 49,641 votes, Keiko Fujimori (Popular Force) won on her fourth runoff attempt with 50.14% (9.22M, carrying Lima & northern coast) over Roberto Sánchez\'s 49.86% (9.17M, carrying the southern Andes).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2026_Peruvian_general_election',
    sourceLabelTh: 'วิกิพีเดีย / สำนักงานกระบวนการเลือกตั้งแห่งชาติเปรู (ONPE)',
    sourceLabelEn: 'Wikipedia / National Office of Electoral Processes of Peru (ONPE)',
    mapCredit: 'geoBoundaries (ADM1 · 25 Regions)',
    turnout: 74.5,
    regionUnitTh: 'แคว้น', regionUnitEn: 'Regions',
    partyMeta: {
      FP: { short: 'ฟูจิโมริ (Popular Force)', en: 'Keiko Fujimori (FP)', color: '#F97316' },
      JP: { short: 'ซานเชซ (Together for Peru)', en: 'Roberto Sánchez (JP)', color: '#16A34A' }
    },
    standings: [
      { code: 'FP', pct: 50.14, votes: 9223396 },
      { code: 'JP', pct: 49.86, votes: 9173755 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/pe-2026.js — ผลเลือกตั้ง ปธน. เปรู 2026 รอบ 2 (25 แคว้น) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['pe-2026']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/pe-2026.js'), dataOut, 'utf8');
  console.log(`PE data: 25/25 regions, ${(dataOut.length/1024).toFixed(1)} KB`);
}

buildNetherlands();
buildNorway();
buildKenya();
buildColombia();
buildPeru();
console.log('\nALL 5 BATCH-5 COUNTRIES BUILT & VERIFIED!');

// ค่าที่ตรวจเทียบผลทางการแล้วว่าต้องแก้ เก็บไว้ใน fix-data.js ต้องเรียกเป็นบรรทัดสุดท้ายเสมอ
require('./fix-data.js').run(['nl-2025']);
