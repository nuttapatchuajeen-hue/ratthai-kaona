/* ============================================================================
   election/world/build-batch9.js
   สร้างชุดแผนที่รายรัฐ/ภูมิภาค + ผลเลือกตั้งล่าสุด Batch 9 (6 ประเทศ -> ทะลุหลักไมล์ 52 ประเทศ!):
   - ปารากวัย (py)   : 18 จังหวัด/กรุงอาซุนซิออน + ปธน. เม.ย. 2023 (ปิดจบอเมริกาใต้ครบ!)
   - โครเอเชีย (hr)  : 21 มณฑล (รวมซาเกร็บ) + ปธน. รอบ 2 ม.ค. 2025
   - สโลวาเกีย (sk)  : 8 แคว้น + ปธน. รอบ 2 เม.ย. 2024
   - กรีซ (gr)       : 13 แคว้น + รัฐสภาเฮลเลนิก มิ.ย. 2023 (300 ที่นั่ง)
   - คอสตาริกา (cr) : 7 จังหวัด + ปธน. ก.พ. 2026 (ประเทศแรกในอเมริกากลาง!)
   - ไอร์แลนด์ (ie)  : 26 เคาน์ตี (จาก 43 เขต) + ปธน. ต.ค. 2025
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SRC8 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch8';
const SRC9 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch9';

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
    .replace(/[Đđ]/g, 'd').replace(/[ČĆčć]/g, 'c').replace(/[Šš]/g, 's').replace(/[Žž]/g, 'z')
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
    .replace(/\{\{flag\|([^|{}]+)(?:\|([^}]*))?\}\}/gi, (_, a, rest) => {
      const m = rest && rest.match(/(?:^|\|)name=([^|]+)/i);
      return m ? m[1] : a;
    })
    .replace(/\{\{color\|[^|{}]+\|([^{}]+)\}\}/gi, '$1')
    .replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, '$1')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/\{\{[^{}]*\}\}/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/'''?/g, '')
    .replace(/&nbsp;/g, ' ')
    .trim();
}

function parseIntSafe(s) { const m = String(s || '').replace(/[\s,.]/g, '').match(/-?\d+/); return m ? parseInt(m[0], 10) : 0; }
function parseFloatSafe(s) { const m = String(s || '').replace(/,/g, '.').match(/-?\d+(?:\.\d+)?/); return m ? parseFloat(m[0]) : 0; }

/* ============================================================================
   1) PARAGUAY (py) — 18 Regions (17 Depts + Asunción) · Apr 30, 2023 Presidential
   ========================================================================== */
function buildParaguay() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC9, 'py-adm1.geojson'), 'utf8'));
  const PY_META = {
    'ASUNCION':         ['ASU', 'อาซุนซิออน (เมืองหลวง)', 'Asunción'],
    'CONCEPCION':       ['CON', 'กอนเซปซิออน', 'Concepción'],
    'SAN PEDRO':        ['SPE', 'ซานเปโดร', 'San Pedro'],
    'CORDILLERA':       ['COR', 'กอร์ดิเยรา', 'Cordillera'],
    'GUAIRA':           ['GUA', 'กวยรา', 'Guairá'],
    'CAAGUAZU':         ['CAG', 'กากัวซู', 'Caaguazú'],
    'CAAZAPA':          ['CAZ', 'กาซาปา', 'Caazapá'],
    'ITAPUA':           ['ITA', 'อิตาปัว (เอนการ์นาซิออน)', 'Itapúa'],
    'MISIONES':         ['MIS', 'มิซิโอเนส', 'Misiones'],
    'PARAGUARI':        ['PAR', 'ปารากัวรี', 'Paraguarí'],
    'ALTO PARANA':      ['APA', 'อัลโตปารานา (ซิวดัดเดลเอสเต)', 'Alto Paraná'],
    'CENTRAL':          ['CEN', 'เซ็นทรัล', 'Central'],
    'ÑEEMBUCU':         ['NEE', 'เญเอมบูกู', 'Ñeembucú'],
    'AMAMBAY':          ['AMA', 'อามัมไบ', 'Amambay'],
    'CANINDEYU':        ['CAN', 'กานินเดยู', 'Canindeyú'],
    'PRESIDENTE HAYES': ['PHA', 'เปรซิเดนเต อาเยส', 'Presidente Hayes'],
    'BOQUERON':         ['BOQ', 'โบเกรอน (ชาโก)', 'Boquerón'],
    'ALTO PARAGUAY':    ['APY', 'อัลโตปารากวัย', 'Alto Paraguay']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = PY_META[raw];
    if (!m) throw new Error('Unknown PY dept: ' + raw);
    const [id, th, en] = m;
    const isTiny = id === 'ASU';
    const g = buildPolysToPath(f.geometry, isTiny ? 0.6 : 2.2, 0, 0);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'es'));
  const ai = regions.findIndex(r => r.id === 'ASU');
  if (ai >= 0) regions.push(regions.splice(ai, 1)[0]);

  const geoObj = { code: 'py', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/py.js — แผนที่ 18 จังหวัดและอาซุนซิออน ปารากวัย */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.py=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/py.js'), geoOut, 'utf8');
  console.log(`PY geo: ${regions.length} depts, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC9, 'py-2023-es.wiki'), 'utf8');
  const start = wiki.indexOf('=== Resultados por departamento =====');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;
  byNorm['capital'] = 'ASU'; byNorm['asuncion'] = 'ASU'; byNorm['p. hayes'] = 'PHA'; byNorm['p hayes'] = 'PHA';

  const regionStats = {};
  let sumP = 0, sumA = 0, sumC = 0;
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 7) continue;
    const nm = normStr(cleanCell(lines[0].slice(1)));
    const rid = byNorm[nm];
    if (!rid) continue;
    const pV = parseIntSafe(cleanCell(lines[1].slice(1))), pP = parseFloatSafe(cleanCell(lines[2].slice(1)));
    const aV = parseIntSafe(cleanCell(lines[3].slice(1))), aP = parseFloatSafe(cleanCell(lines[4].slice(1)));
    const cV = parseIntSafe(cleanCell(lines[5].slice(1))), cP = parseFloatSafe(cleanCell(lines[6].slice(1)));
    sumP += pV; sumA += aV; sumC += cV;
    const cands = [
      { code: 'ANR', name: 'ซานเตียโก เปญา (พรรคโคโลราโด ANR)', votes: pV, pct: pP },
      { code: 'CN',  name: 'เอฟราอิน อาเลเกร (Concertación)', votes: aV, pct: aP },
      { code: 'PCN', name: 'ปารากัวโย กูบัส (Cruzada Nacional)', votes: cV, pct: cP }
    ].sort((a, b) => b.pct - a.pct);
    regionStats[rid] = {
      winner: cands[0].code,
      totalVotes: pV + aV + cV,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  const missingPY = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`PY matched: ${Object.keys(regionStats).length}/18, Peña:${sumP} Alegre:${sumA} Cubas:${sumC}, missing:`, missingPY);
  if (missingPY.length) throw new Error('Missing PY depts: ' + missingPY.join(', '));

  const dataObj = {
    code: 'py', year: '2023', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีปารากวัย 2023', titleEn: '2023 Paraguayan Presidential Election',
    dateTh: '30 เมษายน 2023 · ปธน. รอบเดียว (17 จังหวัด + อาซุนซิออน)', dateEn: '30 April 2023 · Presidential (18 Regions)',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงรอบเดียว (ใครได้เสียงสูงสุดชนะเลย · วาระเดียว 5 ปี)',
    systemEn: 'Direct single-round plurality presidential election (single 5-year term)',
    noteTh: 'ซานเตียโก เปญา จากพรรคโคโลราโด (ANR) ชนะขาดลอย 43.93% (1.29 ล้านเสียง) กวาด 17 จาก 18 เขต (รวมกรุงอาซุนซิออนและเซ็นทรัล) เหนือ เอฟราอิน อาเลเกร (28.25%) และผู้สมัครประชานิยม ปารากัวโย กูบัส (23.59% · คว้าชัยในอัลโตปารานา)',
    noteEn: 'Santiago Peña (Colorado Party / ANR) won cleanly with 43.93% (1.29M), carrying 17 of 18 regions ahead of Efraín Alegre (28.25%) and populist Paraguayo Cubas (23.59%, winning Alto Paraná).',
    sourceUrl: 'https://es.wikipedia.org/wiki/Elecciones_generales_de_Paraguay_de_2023',
    sourceLabelTh: 'วิกิพีเดีย / ศาลยุติธรรมการเลือกตั้งปารากวัย (TSJE)',
    sourceLabelEn: 'Wikipedia / Superior Court of Electoral Justice of Paraguay (TSJE)',
    mapCredit: 'geoBoundaries (ADM1 · 18 Regions)',
    turnout: 63.24,
    regionUnitTh: 'จังหวัด/เมืองหลวง', regionUnitEn: 'Departments/Capital',
    partyMeta: {
      ANR: { short: 'เปญา (Colorado ANR)', en: 'Santiago Peña (ANR)', color: '#DC2626' },
      CN:  { short: 'อาเลเกร (Concertación)', en: 'Efraín Alegre (CN)', color: '#2563EB' },
      PCN: { short: 'กูบัส (Cruzada Nacional)', en: 'Paraguayo Cubas (PCN)', color: '#F59E0B' }
    },
    standings: [
      { code: 'ANR', pct: 43.93, votes: 1291209 },
      { code: 'CN',  pct: 28.25, votes: 830302 },
      { code: 'PCN', pct: 23.59, votes: 692429 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/py-2023.js — ผลเลือกตั้ง ปธน. ปารากวัย 2023 (18 เขต) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['py-2023']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/py-2023.js'), dataOut, 'utf8');
  console.log(`PY data: 18/18 regions, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   2) CROATIA (hr) — 21 Counties (incl. City of Zagreb) · Jan 12, 2025 Pres. Runoff
   ========================================================================== */
function buildCroatia() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC9, 'hr-adm1.geojson'), 'utf8'));
  const HR_TH = {
    'City of Zagreb': 'กรุงซาเกร็บ (เมืองหลวง)', 'Zagreb County': 'ซาเกร็บเคาน์ตี',
    'Split-Dalmatia': 'สปลิต-ดัลเมเชีย', 'Istria': 'อิสเตรีย', 'Dubrovnik-Neretva': 'ดูบรอฟนิก-เนเรตวา',
    'Primorje-Gorski Kotar': 'ริเยกา (ปรีมอเรีย)', 'Osijek-Baranja': 'โอซีเยก-บาราญา',
    'Zadar County': 'ซาดาร์', 'Šibenik-Knin': 'ชิเบนิก-คนิน', 'Varaždin': 'วาราซดิน',
    'Međimurje': 'เมจีมูเรีย', 'Karlovac': 'คาร์โลวัตส์', 'Vukovar-Syrmia': 'วูโควาร์-เซอร์เมีย'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const isTiny = raw === 'City of Zagreb' || raw === 'Međimurje';
    const g = buildPolysToPath(f.geometry, isTiny ? 0.6 : 1.6, isTiny ? 0 : 12, 0);
    regions.push({ id: raw, en: raw, th: HR_TH[raw] || raw, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en));
  const zi = regions.findIndex(r => r.id === 'City of Zagreb');
  if (zi >= 0) regions.push(regions.splice(zi, 1)[0]);

  const geoObj = { code: 'hr', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/hr.js — แผนที่ 21 มณฑล โครเอเชีย */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.hr=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/hr.js'), geoOut, 'utf8');
  console.log(`HR geo: ${regions.length} counties, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC9, 'hr-2025.wiki'), 'utf8');
  const start = wiki.indexOf('====Second Round====');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;
  byNorm['zagreb'] = 'Zagreb County'; byNorm['zadar'] = 'Zadar County';
  byNorm['vukovar srijem'] = 'Vukovar-Syrmia';

  const regionStats = {};
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 3) continue;
    const nm = normStr(cleanCell(lines[0].slice(1)));
    const rid = byNorm[nm];
    if (!rid) continue;
    const mP = parseFloatSafe(cleanCell(lines[1].slice(1)));
    const pP = parseFloatSafe(cleanCell(lines[2].slice(1)));
    if (mP <= 0 || mP > 100 || pP <= 0 || pP > 100) throw new Error(`Bad HR pct in ${rid}`);
    const cands = [
      { code: 'SDP', name: 'โซรัน มิลานอวิช (SDP/อิสระ)', pct: mP },
      { code: 'HDZ', name: 'ดรากัน ปรีมอรัตส์ (HDZ/อิสระ)', pct: pP }
    ].sort((a, b) => b.pct - a.pct);
    regionStats[rid] = {
      winner: cands[0].code,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  const missingHR = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`HR matched: ${Object.keys(regionStats).length}/21, missing:`, missingHR);
  if (missingHR.length) throw new Error('Missing HR counties: ' + missingHR.join(', '));

  const dataObj = {
    code: 'hr', year: '2025', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีโครเอเชีย 2025 (รอบ 2)', titleEn: '2025 Croatian Presidential Runoff',
    dateTh: '12 มกราคม 2025 · ปธน. รอบชี้ขาด (21 มณฑล)', dateEn: '12 January 2025 · Presidential Runoff (21 Counties)',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงระบบ 2 รอบ (วาระ 5 ปี · สูงสุด 2 สมัย)',
    systemEn: 'Direct two-round presidential election (5-year term · max 2 terms)',
    noteTh: 'ปธน. โซรัน มิลานอวิช (สายกลางซ้าย SDP) ชนะเลือกตั้งสมัยที่ 2 อย่างถล่มทลายที่สุดในประวัติศาสตร์โครเอเชียด้วยคะแนน 74.68% (1.12 ล้านเสียง) กวาดชัยครบทั้ง 21 มณฑล (ทะลุ 90.2% ในอิสเตรีย) เหนือ ดรากัน ปรีมอรัตส์ (ตัวแทนพรรครัฐบาล HDZ) 25.32%',
    noteEn: 'Incumbent President Zoran Milanović won a historic landslide re-election with 74.68% (1.12M), sweeping all 21 counties (peaking at 90.2% in Istria) over HDZ-backed Dragan Primorac (25.32%).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2024%E2%80%9325_Croatian_presidential_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งโครเอเชีย (DIP)',
    sourceLabelEn: 'Wikipedia / State Electoral Commission of Croatia (DIP)',
    mapCredit: 'geoBoundaries (ADM1 · 21 Counties)',
    turnout: 44.17,
    regionUnitTh: 'มณฑล', regionUnitEn: 'Counties',
    partyMeta: {
      SDP: { short: 'มิลานอวิช (SDP)', en: 'Zoran Milanović', color: '#E11D48' },
      HDZ: { short: 'ปรีมอรัตส์ (HDZ)', en: 'Dragan Primorac', color: '#1D4ED8' }
    },
    standings: [
      { code: 'SDP', pct: 74.68, votes: 1122859 },
      { code: 'HDZ', pct: 25.32, votes: 380752 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/hr-2025.js — ผลเลือกตั้ง ปธน. โครเอเชีย 2025 รอบ 2 (21 มณฑล) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['hr-2025']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/hr-2025.js'), dataOut, 'utf8');
  console.log(`HR data: 21/21 counties, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   3) SLOVAKIA (sk) — 8 Regions (Kraj) · Apr 6, 2024 Presidential Runoff
   ========================================================================== */
function buildSlovakia() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC8, 'sk-adm1.geojson'), 'utf8'));
  const SK_META = {
    'Region of Bratislava':      ['BL', 'บราติสลาวา (เมืองหลวง)', 'Bratislava'],
    'Region of Trnava':          ['TA', 'เตอร์นาวา', 'Trnava'],
    'Region of Trenčín':         ['TC', 'เตรนชิน', 'Trenčín'],
    'Region of Nitra':           ['NI', 'นิตรา', 'Nitra'],
    'Region of Žilina':          ['ZI', 'ซิลินา', 'Žilina'],
    'Region of Banská Bystrica': ['BC', 'บันสกาบิสตรีตซา', 'Banská Bystrica'],
    'Region of Prešov':          ['PV', 'เปรอชอฟ', 'Prešov'],
    'Region of Košice':          ['KI', 'กอชีตเซ', 'Košice']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = SK_META[raw];
    if (!m) throw new Error('Unknown SK region: ' + raw);
    const [id, th, en] = m;
    const g = buildPolysToPath(f.geometry, 1.5, 5, 0);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.c[0] - b.c[0]);
  const geoObj = { code: 'sk', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/sk.js — แผนที่ 8 แคว้น สโลวาเกีย */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.sk=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/sk.js'), geoOut, 'utf8');
  console.log(`SK geo: ${regions.length} regions, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC9, 'sk-2024-sk.wiki'), 'utf8');
  const start = wiki.indexOf('==== Druhé kolo ====', wiki.indexOf('Výsledky podľa krajov'));
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const SK_MAP = [
    [/bratislav/i, 'BL'], [/trnav/i, 'TA'], [/trenci|trenč/i, 'TC'], [/nitri|nitr/i, 'NI'],
    [/zilin|žilin/i, 'ZI'], [/bansk/i, 'BC'], [/presov|prešov/i, 'PV'], [/kosic|košic/i, 'KI']
  ];
  const regionStats = {};
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 3) continue;
    const rawName = cleanCell(lines[0].slice(1));
    const m = SK_MAP.find(([rx]) => rx.test(rawName));
    if (!m) continue;
    const rid = m[1];
    const pP = parseFloatSafe(cleanCell(lines[1].slice(1)));
    const kP = parseFloatSafe(cleanCell(lines[2].slice(1)));
    const cands = [
      { code: 'HLAS', name: 'เปเตร์ เปลเลกรินี (Hlas-SD)', pct: pP },
      { code: 'KOR',  name: 'อีวาน คอร์ชอก (อิสระ · โปรยุโรป)', pct: kP }
    ].sort((a, b) => b.pct - a.pct);
    regionStats[rid] = {
      winner: cands[0].code,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  const missingSK = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`SK matched: ${Object.keys(regionStats).length}/8, missing:`, missingSK);
  if (missingSK.length) throw new Error('Missing SK regions: ' + missingSK.join(', '));

  const dataObj = {
    code: 'sk', year: '2024', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีสโลวาเกีย 2024 (รอบ 2)', titleEn: '2024 Slovak Presidential Runoff',
    dateTh: '6 เมษายน 2024 · ปธน. รอบชี้ขาด (8 แคว้น)', dateEn: '6 April 2024 · Presidential Runoff (8 Regions)',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงระบบ 2 รอบ (วาระ 5 ปี · สูงสุด 2 สมัยติดต่อกัน)',
    systemEn: 'Direct two-round presidential election (5-year term · max 2 consecutive terms)',
    noteTh: 'เปเตร์ เปลเลกรินี (พรรค Hlas · พันธมิตรรัฐบาลนายกฯ โรเบิร์ต ฟิโซ) พลิกกลับมาชนะรอบ 2 ด้วยคะแนน 53.12% (1.41 ล้านเสียง · กวาด 7 จาก 8 แคว้น) เหนือ อีวาน คอร์ชอก (สายโปรยุโรป · 46.88% · ชนะขาดในแคว้นกรุงบราติสลาวา 65.97%)',
    noteEn: 'Peter Pellegrini (Hlas) rallied in the runoff to win 53.12% (1.41M, carrying 7 of 8 regions) over pro-EU Ivan Korčok at 46.88% (who carried Bratislava at 65.97%).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Slovak_presidential_election',
    sourceLabelTh: 'วิกิพีเดีย / สำนักงานสถิติสาธารณรัฐสโลวัก (ŠÚ SR)',
    sourceLabelEn: 'Wikipedia / Statistical Office of the Slovak Republic',
    mapCredit: 'geoBoundaries (ADM1 · 8 Regions)',
    turnout: 61.14,
    regionUnitTh: 'แคว้น', regionUnitEn: 'Regions',
    partyMeta: {
      HLAS: { short: 'เปลเลกรินี (Hlas)', en: 'Peter Pellegrini (Hlas)', color: '#E11D48' },
      KOR:  { short: 'คอร์ชอก (อิสระ)', en: 'Ivan Korčok (Ind.)', color: '#2563EB' }
    },
    standings: [
      { code: 'HLAS', pct: 53.12, votes: 1409255 },
      { code: 'KOR',  pct: 46.88, votes: 1243709 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/sk-2024.js — ผลเลือกตั้ง ปธน. สโลวาเกีย 2024 รอบ 2 (8 แคว้น) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['sk-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/sk-2024.js'), dataOut, 'utf8');
  console.log(`SK data: 8/8 regions, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   4) GREECE (gr) — 13 Administrative Regions · June 25, 2023 Hellenic Parliament (300 seats)
   ========================================================================== */
function buildGreece() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC9, 'gr-adm2.geojson'), 'utf8'));
  const GR_META = {
    'Attikis':                      ['ATT', 'อัตติกา (เอเธนส์)', 'Attica'],
    'Kentrikis Makedonias':         ['CMK', 'มาซิโดเนียกลาง (เทสซาโลนีกี)', 'Central Macedonia'],
    'Agion Oros':                   ['CMK', 'มาซิโดเนียกลาง (เทสซาโลนีกี)', 'Central Macedonia'],
    'Anatolikis Makedonias kai Thr*': ['EMT', 'มาซิโดเนียตะวันออกและเทรซ', 'Eastern Macedonia and Thrace'],
    'Dytikis Makedonias':           ['WMK', 'มาซิโดเนียตะวันตก', 'Western Macedonia'],
    'Ipeiroy':                      ['EPI', 'เอพิรุส', 'Epirus'],
    'Thessalias':                   ['THE', 'เทสซาลี (ลาริสซา)', 'Thessaly'],
    'Stereas Elladas':              ['CGR', 'กรีซกลาง', 'Central Greece'],
    'Ionion Nison':                 ['ION', 'หมู่เกาะไอโอเนียน', 'Ionian Islands'],
    'Dytikis Elladas':              ['WGR', 'กรีซตะวันตก (ปาตรัส)', 'Western Greece'],
    'Peloponnisoy':                 ['PEL', 'เพโลพอนนีส', 'Peloponnese'],
    'Voreioy Aigaioy':              ['NAE', 'ทะเลอีเจียนเหนือ', 'North Aegean'],
    'Notioy Aigaioy':               ['SAE', 'ทะเลอีเจียนใต้ (โรดส์-ซานโตรินี)', 'South Aegean'],
    'Kritis':                       ['CRE', 'เกาะครีต', 'Crete']
  };

  const buckets = {};
  const metaById = {};
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = GR_META[raw] || (raw.startsWith('Anatolikis') ? GR_META['Anatolikis Makedonias kai Thr*'] : null);
    if (!m) throw new Error('Unknown GR region: ' + raw);
    const [id, th, en] = m;
    (buckets[id] = buckets[id] || []).push(f.geometry);
    metaById[id] = { id, th, en };
  }

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [id, geoms] of Object.entries(buckets)) {
    const isIsland = id === 'ION' || id === 'NAE' || id === 'SAE';
    const g = buildPolysToPath(geoms, isIsland ? 1.5 : 2.2, isIsland ? 6 : 15, 0);
    regions.push({ ...metaById[id], ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en));
  if (regions.length !== 13) throw new Error('Expected 13 GR regions, got ' + regions.length);
  const geoObj = { code: 'gr', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/gr.js — แผนที่ 13 แคว้น กรีซ */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.gr=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/gr.js'), geoOut, 'utf8');
  console.log(`GR geo: ${regions.length} regions, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC9, 'gr-2023.wiki'), 'utf8');
  const start = wiki.indexOf('By region===');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;

  const partyMeta = {
    ND:     { short: 'นิวเดโมแครซี (ND · มิตโซทาคิส)', en: 'New Democracy (ND)', color: '#1D4ED8' },
    SYRIZA: { short: 'ซีรีซา (SYRIZA)', en: 'SYRIZA', color: '#EC4899' },
    PASOK:  { short: 'ปาซอก (PASOK–KINAL)', en: 'PASOK–KINAL', color: '#16A34A' },
    KKE:    { short: 'พรรคคอมมิวนิสต์กรีซ (KKE)', en: 'KKE', color: '#DC2626' },
    SPAR:   { short: 'สปาร์ตันส์ (Spartans)', en: 'Spartans', color: '#B45309' },
    EL:     { short: 'Greek Solution (EL)', en: 'Greek Solution', color: '#0EA5E9' },
    NIKI:   { short: 'Victory (Niki)', en: 'Victory (Niki)', color: '#78716C' },
    PE:     { short: 'Course of Freedom (PE)', en: 'Course of Freedom', color: '#9333EA' }
  };
  const GR_COLS = ['ND', 'SYRIZA', 'PASOK', 'KKE', 'SPAR', 'EL', 'NIKI', 'PE'];

  const regionStats = {};
  let sumRegSeats = 0;
  for (const row of tbl.split(/\n\|-/)) {
    const rawLine = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|')).join('||');
    if (!rawLine) continue;
    const cells = rawLine.replace(/^\|/, '').split('||');
    if (cells.length < 17) continue;
    const nm = normStr(cleanCell(cells[0]));
    const rid = byNorm[nm];
    if (!rid) continue;
    const cands = [];
    const mix = [];
    let totSeats = 0;
    for (let i = 0; i < GR_COLS.length; i++) {
      const pct = parseFloatSafe(cleanCell(cells[1 + i * 2]));
      const s = parseIntSafe(cleanCell(cells[2 + i * 2]));
      totSeats += s;
      if (s > 0) mix.push({ code: GR_COLS[i], seats: s });
      if (pct > 0) cands.push({ code: GR_COLS[i], name: `${partyMeta[GR_COLS[i]].short}${s > 0 ? ' · ' + s + ' ที่นั่ง' : ''}`, pct });
    }
    sumRegSeats += totSeats;
    cands.sort((a, b) => b.pct - a.pct);
    mix.sort((a, b) => b.seats - a.seats);
    regionStats[rid] = {
      seats: totSeats,
      winner: cands[0].code,
      mix,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  const missingGR = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`GR matched: ${Object.keys(regionStats).length}/13, regional seats:${sumRegSeats}/285, missing:`, missingGR);
  if (missingGR.length) throw new Error('Missing GR regions: ' + missingGR.join(', '));

  const standings = [
    { code: 'ND',     total: 158, pct: 40.56 },
    { code: 'SYRIZA', total: 47,  pct: 17.83 },
    { code: 'PASOK',  total: 32,  pct: 11.84 },
    { code: 'KKE',    total: 21,  pct: 7.69 },
    { code: 'SPAR',   total: 12,  pct: 4.68 },
    { code: 'EL',     total: 12,  pct: 4.44 },
    { code: 'NIKI',   total: 10,  pct: 3.70 },
    { code: 'PE',     total: 8,   pct: 3.17 }
  ];
  if (standings.reduce((s, x) => s + x.total, 0) !== 300) throw new Error('GR seats != 300');

  const dataObj = {
    code: 'gr', year: '2023', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งรัฐสภากรีซ มิ.ย. 2023', titleEn: 'June 2023 Greek Legislative Election',
    dateTh: '25 มิถุนายน 2023 · รัฐสภาเฮลเลนิก 300 ที่นั่ง', dateEn: '25 June 2023 · Hellenic Parliament (300 seats)',
    systemTh: 'ระบบสัดส่วนเสริมโบนัสพรรคอันดับ 1 (285 ที่นั่งเขต + 15 บัญชีชาติ · เกณฑ์ 3% · เกณฑ์ชนะ 151)',
    systemEn: 'Reinforced PR (285 constituency + 15 nationwide · 3% threshold · 151 majority)',
    noteTh: 'พรรคนิวเดโมแครซี (ND) ของนายกฯ คีเรียกอส มิตโซทาคิส ชนะถล่มทลาย 40.56% กวาดชัยครบทั้ง 13 แคว้นและครองเสียงข้างมากเด็ดขาด 158 จาก 300 ที่นั่ง ทิ้งห่าง SYRIZA (47) และ PASOK (32) อย่างขาดลอย',
    noteEn: 'PM Kyriakos Mitsotakis\' New Democracy won a decisive 40.56% majority with 158/300 seats, carrying all 13 regions well ahead of SYRIZA (47) and PASOK (32).',
    sourceUrl: 'https://en.wikipedia.org/wiki/June_2023_Greek_parliamentary_election',
    sourceLabelTh: 'วิกิพีเดีย / กระทรวงมหาดไทยกรีซ (ypes.gr)',
    sourceLabelEn: 'Wikipedia / Greek Ministry of the Interior',
    mapCredit: 'geoBoundaries (ADM2 · 13 Regions)',
    totalSeats: 300, majority: 151, turnout: 53.74,
    regionUnitTh: 'แคว้น', regionUnitEn: 'Regions',
    partyMeta, standings, regionStats
  };
  const dataOut = `/* world/data/gr-2023.js — ผลเลือกตั้งรัฐสภากรีซ มิ.ย. 2023 (13 แคว้น · 300 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['gr-2023']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/gr-2023.js'), dataOut, 'utf8');
  console.log(`GR data: 13/13 regions, 300/300 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   5) COSTA RICA (cr) — 7 Provinces · Feb 1, 2026 Presidential Election
   ========================================================================== */
function buildCostaRica() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC9, 'cr-adm1.geojson'), 'utf8'));
  const CR_TH = {
    'San José': 'ซานโฮเซ (เมืองหลวง)', 'Alajuela': 'อาลาฆวยลา', 'Cartago': 'การ์ตาโก',
    'Heredia': 'เอเรเดีย', 'Guanacaste': 'กัวนาคัสเต', 'Puntarenas': 'ปุนตาเรนัส', 'Limón': 'ลิมอน'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const en = raw.replace(/^Provincia\s+/i, '').trim();
    const g = buildPolysToPath(f.geometry, 1.5, 10, 0);
    regions.push({ id: en, en, th: CR_TH[en] || en, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'es'));
  const geoObj = { code: 'cr', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/cr.js — แผนที่ 7 จังหวัด คอสตาริกา */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.cr=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/cr.js'), geoOut, 'utf8');
  console.log(`CR geo: ${regions.length} provinces, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC9, 'cr-2026-es.wiki'), 'utf8');
  const start = wiki.indexOf('====Por provincia====');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  // Transposed table: columns = San José, Alajuela, Cartago, Heredia, Guanacaste, Puntarenas, Limón, Total
  const PROV_COLS = ['San José', 'Alajuela', 'Cartago', 'Heredia', 'Guanacaste', 'Puntarenas', 'Limón'];
  const partyMeta = {
    PPSO: { short: 'เฟร์นันเดซ (PPSO)', en: 'Laura Fernández (PPSO)', color: '#0D9488' },
    PLN:  { short: 'รามอส (PLN)', en: 'Álvaro Ramos (PLN)', color: '#16A34A' },
    CAC:  { short: 'โดเบลส (Agenda Ciudadana)', en: 'Claudia Dobles (CAC)', color: '#E11D48' },
    FA:   { short: 'โรเบลส (Frente Amplio)', en: 'Ariel Robles (FA)', color: '#EAB308' }
  };
  const perProv = {};
  for (const p of PROV_COLS) perProv[p] = [];

  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 8) continue;
    const pCode = cleanCell(lines[0].slice(1)).toUpperCase();
    if (!partyMeta[pCode]) continue;
    for (let i = 0; i < PROV_COLS.length; i++) {
      const pct = parseFloatSafe(cleanCell(lines[1 + i].slice(1)));
      if (pct > 0) perProv[PROV_COLS[i]].push({ code: pCode, name: partyMeta[pCode].short, pct });
    }
  }

  const regionStats = {};
  for (const r of regions) {
    const cands = (perProv[r.id] || []).sort((a, b) => b.pct - a.pct);
    if (cands.length < 2) throw new Error('Missing CR data for ' + r.id);
    regionStats[r.id] = {
      winner: cands[0].code,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  console.log(`CR matched: ${Object.keys(regionStats).length}/7 provinces`);

  const dataObj = {
    code: 'cr', year: '2026', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีคอสตาริกา 2026', titleEn: '2026 Costa Rican Presidential Election',
    dateTh: '1 กุมภาพันธ์ 2026 · ปธน. รอบเดียว (7 จังหวัด)', dateEn: '1 February 2026 · Presidential Election (7 Provinces)',
    systemTh: 'เลือกตั้ง ปธน. โดยตรง (ต้องได้คะแนนเกิน 40% จึงชนะในรอบเดียว · วาระ 4 ปี)',
    systemEn: 'Direct presidential election (40% threshold to win in first round · 4-year term)',
    noteTh: 'ลอรา เฟร์นันเดซ เดลกาโด (พรรค PPSO) ชนะขาดตั้งแต่รอบแรกด้วยคะแนน 48.53% (1.24 ล้านเสียง · กวาด 6 จาก 7 จังหวัด ทะลุ 63% ในปุนตาเรนัสและลิมอน) เหนือ อัลบาโร รามอส (PLN · 33.64% · ชนะจังหวัดการ์ตาโก 40.85%)',
    noteEn: 'Laura Fernández Delgado (PPSO) won outright in the first round with 48.53% (1.24M, carrying 6 of 7 provinces), ahead of Álvaro Ramos (PLN, 33.64%, winning Cartago).',
    sourceUrl: 'https://es.wikipedia.org/wiki/Elecciones_generales_de_Costa_Rica_de_2026',
    sourceLabelTh: 'วิกิพีเดีย / ศาลเลือกตั้งสูงสุดคอสตาริกา (TSE)',
    sourceLabelEn: 'Wikipedia / Supreme Electoral Tribunal of Costa Rica (TSE)',
    mapCredit: 'geoBoundaries (ADM1 · 7 Provinces)',
    turnout: 69.1,
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    partyMeta,
    standings: [
      { code: 'PPSO', pct: 48.53, votes: 1243141 },
      { code: 'PLN',  pct: 33.64, votes: 861879 },
      { code: 'CAC',  pct: 4.90,  votes: 125714 },
      { code: 'FA',   pct: 3.76,  votes: 96384 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/cr-2026.js — ผลเลือกตั้ง ปธน. คอสตาริกา 2026 (7 จังหวัด) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['cr-2026']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/cr-2026.js'), dataOut, 'utf8');
  console.log(`CR data: 7/7 provinces, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   6) IRELAND (ie) — 26 Counties (from 43 Constituencies) · Oct 24, 2025 Pres.
   ========================================================================== */
function buildIreland() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC9, 'ie-adm1.geojson'), 'utf8'));
  const IE_TH = {
    'Dublin': 'ดับลิน (เมืองหลวง)', 'Cork': 'คอร์ก', 'Galway': 'กัลเวย์', 'Limerick': 'ลิเมอริก',
    'Waterford': 'วอเตอร์ฟอร์ด', 'Kerry': 'เคอร์รี', 'Donegal': 'โดเนกัล', 'Mayo': 'มาโย',
    'Clare': 'แคลร์', 'Kildare': 'คิลแดร์', 'Meath': 'มีธ', 'Wicklow': 'วิกโลว์', 'Wexford': 'เวกซ์ฟอร์ด',
    'Tipperary': 'ทิปเปอรารี', 'Kilkenny': 'คิลเคนนี', 'Louth': 'เลาธ์', 'Sligo': 'สไลโก'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const isTiny = raw === 'Dublin' || raw === 'Louth' || raw === 'Carlow';
    const g = buildPolysToPath(f.geometry, isTiny ? 0.7 : 1.8, isTiny ? 0 : 10, 0);
    regions.push({ id: raw, en: raw, th: IE_TH[raw] || raw, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en));
  const geoObj = { code: 'ie', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/ie.js — แผนที่ 26 เคาน์ตี ไอร์แลนด์ */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.ie=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/ie.js'), geoOut, 'utf8');
  console.log(`IE geo: ${regions.length} counties, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  // Map each of 43 Dáil constituencies without double-counting raw votes across two counties:
  // - Pure 2-county shared constituencies (Carlow-Kilkenny, Cavan-Monaghan, Longford-Westmeath, Sligo-Leitrim)
  //   display exact shared percentages + bilingual notes (and omit duplicated totalVotes/votes on county cards).
  // - Galway uses Galway East + West; Roscommon uses Roscommon-Galway; Wicklow & Wexford use their own constituencies
  //   while citing shared Wicklow-Wexford in bilingual notes so sum(totalVotes) <= national valid votes (1,442,698).
  const CONST_TO_CO = {
    'carlow kilkenny': ['Carlow', 'Kilkenny'], 'cavan monaghan': ['Cavan', 'Monaghan'],
    'clare': ['Clare'], 'cork east': ['Cork'], 'cork north central': ['Cork'], 'cork north west': ['Cork'],
    'cork south central': ['Cork'], 'cork south west': ['Cork'], 'donegal': ['Donegal'],
    'dublin bay south': ['Dublin'], 'dublin bay north': ['Dublin'], 'dublin central': ['Dublin'],
    'dublin fingal east': ['Dublin'], 'dublin fingal west': ['Dublin'], 'dublin mid west': ['Dublin'],
    'dublin north west': ['Dublin'], 'dublin rathdown': ['Dublin'], 'dublin south central': ['Dublin'],
    'dublin south west': ['Dublin'], 'dublin west': ['Dublin'], 'dun laoghaire': ['Dublin'],
    'galway east': ['Galway'], 'galway west': ['Galway'], 'kerry': ['Kerry'],
    'kildare north': ['Kildare'], 'kildare south': ['Kildare'], 'laois': ['Laois'],
    'limerick county': ['Limerick'], 'limerick city': ['Limerick'],
    'longford westmeath': ['Longford', 'Westmeath'], 'louth': ['Louth'], 'mayo': ['Mayo'],
    'meath east': ['Meath'], 'meath west': ['Meath'], 'offaly': ['Offaly'],
    'roscommon galway': ['Roscommon'], 'sligo leitrim': ['Sligo', 'Leitrim'],
    'tipperary north': ['Tipperary'], 'tipperary south': ['Tipperary'],
    'waterford': ['Waterford'], 'wexford': ['Wexford'], 'wicklow': ['Wicklow'],
    'wicklow wexford': []
  };
  const SHARED_PAIRS = {
    Carlow: 'carlow kilkenny', Kilkenny: 'carlow kilkenny',
    Cavan: 'cavan monaghan', Monaghan: 'cavan monaghan',
    Longford: 'longford westmeath', Westmeath: 'longford westmeath',
    Sligo: 'sligo leitrim', Leitrim: 'sligo leitrim'
  };
  const SHARED_META = {
    'carlow kilkenny':    ['Carlow–Kilkenny', 'คาร์โลว์และคิลเคนนี', 'Carlow and Kilkenny'],
    'cavan monaghan':     ['Cavan–Monaghan', 'คาวานและโมนาฮัน', 'Cavan and Monaghan'],
    'longford westmeath': ['Longford–Westmeath', 'ลองฟอร์ดและเวสต์มีธ', 'Longford and Westmeath'],
    'sligo leitrim':      ['Sligo–Leitrim', 'สไลโกและลีทริม', 'Sligo and Leitrim']
  };

  const wiki = fs.readFileSync(path.join(SRC9, 'ie-2025.wiki'), 'utf8');
  const start = wiki.indexOf('Results by constituency');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const acc = {};
  for (const r of regions) acc[r.id] = { c: 0, h: 0, g: 0 };
  const constTotals = {};
  let matched = 0, wwConst = null;

  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 7) continue;
    const nm = normStr(cleanCell(lines[0].slice(1)));
    const cos = CONST_TO_CO[nm];
    if (!cos) continue;
    matched++;
    const cV = parseIntSafe(cleanCell(lines[1].slice(1)));
    const hV = parseIntSafe(cleanCell(lines[3].slice(1)));
    const gV = parseIntSafe(cleanCell(lines[5].slice(1)));
    constTotals[nm] = cV + hV + gV;
    if (nm === 'wicklow wexford') wwConst = { tot: cV + hV + gV, cPct: Math.round(cV / (cV + hV + gV) * 10000) / 100 };
    for (const co of cos) { acc[co].c += cV; acc[co].h += hV; acc[co].g += gV; }
  }
  console.log(`IE matched constituencies: ${matched}/43`);
  if (matched !== 43) throw new Error(`Expected 43 IE constituencies, got ${matched}`);

  const regionStats = {};
  let sumUniqueIE = 0;
  for (const r of regions) {
    const a = acc[r.id];
    const tot = a.c + a.h + a.g;
    if (tot <= 0) throw new Error('Zero IE votes for ' + r.id);
    const sharedKey = SHARED_PAIRS[r.id];
    const isSharedPair = Boolean(sharedKey);
    const cands = [
      { code: 'CON', name: 'แคเทอรีน คอนนอลลี (อิสระ · แนวร่วมฝ่ายซ้าย)', ...(isSharedPair ? {} : { votes: a.c }), pct: Math.round(a.c / tot * 10000) / 100 },
      { code: 'FG',  name: 'เฮเธอร์ ฮัมฟรีย์ส (Fine Gael)', ...(isSharedPair ? {} : { votes: a.h }), pct: Math.round(a.h / tot * 10000) / 100 },
      { code: 'FF',  name: 'จิม กาวิน (Fianna Fáil)', ...(isSharedPair ? {} : { votes: a.g }), pct: Math.round(a.g / tot * 10000) / 100 }
    ].sort((a, b) => b.pct - a.pct);
    const noteFields = {};
    if (isSharedPair) {
      const [cname, thPair, enPair] = SHARED_META[sharedKey];
      noteFields.noteTh = `ใช้ผลรวมของเขตเลือกตั้ง ${cname} (${tot.toLocaleString('en-US')} เสียงดี) ซึ่งครอบคลุมทั้งเคาน์ตี${thPair}ร่วมกัน (ไม่นับยอดดิบซ้ำในผลรวมประเทศ)`;
      noteFields.noteEn = `Shared Dáil constituency result for ${cname} (${tot.toLocaleString('en-US')} valid votes), covering both ${enPair} counties`;
    } else if (r.id === 'Roscommon') {
      noteFields.noteTh = `ผลรวมของเขตเลือกตั้ง Roscommon–Galway (${tot.toLocaleString('en-US')} เสียงดี) ซึ่งครอบคลุมเคาน์ตีรอสคอมมอนและบางส่วนทางตะวันออกของกัลเวย์`;
      noteFields.noteEn = `Results for the Roscommon–Galway constituency (${tot.toLocaleString('en-US')} valid votes), covering County Roscommon and part of east Galway`;
    } else if (r.id === 'Galway') {
      noteFields.noteTh = 'รวมผลเขตเลือกตั้ง Galway East และ Galway West (พื้นที่ส่วนตะวันออกของกัลเวย์อยู่ในเขตร่วม Roscommon–Galway)';
      noteFields.noteEn = 'Combined results of Galway East and Galway West constituencies (east Galway is counted in Roscommon–Galway)';
    } else if (r.id === 'Wicklow' && wwConst) {
      noteFields.noteTh = `ผลจากเขตเลือกตั้ง Wicklow (พื้นที่ตอนใต้ของเคาน์ตีอยู่ในเขตร่วม Wicklow–Wexford · ${wwConst.tot.toLocaleString('en-US')} เสียงดี คอนนอลลี ${wwConst.cPct}%)`;
      noteFields.noteEn = `Results for the Wicklow constituency (southern Wicklow votes in shared Wicklow–Wexford: ${wwConst.tot.toLocaleString('en-US')} valid votes, Connolly ${wwConst.cPct}%)`;
    } else if (r.id === 'Wexford' && wwConst) {
      noteFields.noteTh = `ผลจากเขตเลือกตั้ง Wexford (พื้นที่ตอนเหนือของเคาน์ตีอยู่ในเขตร่วม Wicklow–Wexford · ${wwConst.tot.toLocaleString('en-US')} เสียงดี คอนนอลลี ${wwConst.cPct}%)`;
      noteFields.noteEn = `Results for the Wexford constituency (northern Wexford votes in shared Wicklow–Wexford: ${wwConst.tot.toLocaleString('en-US')} valid votes, Connolly ${wwConst.cPct}%)`;
    }
    if (!isSharedPair) sumUniqueIE += tot;
    regionStats[r.id] = {
      winner: cands[0].code,
      ...(isSharedPair ? {} : { totalVotes: tot }),
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      ...noteFields,
      candidates: cands
    };
  }
  if (sumUniqueIE > 1442698) throw new Error('IE unique county vote sum exceeds national total: ' + sumUniqueIE);

  const dataObj = {
    code: 'ie', year: '2025', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีไอร์แลนด์ 2025', titleEn: '2025 Irish Presidential Election',
    dateTh: '24 ตุลาคม 2025 · 26 เคาน์ตี (43 เขต)', dateEn: '24 October 2025 · 26 Counties (43 Constituencies)',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงระบบจัดอันดับความชอบ (Instant-runoff STV · วาระ 7 ปี)',
    systemEn: 'Direct instant-runoff (STV) presidential election (7-year term)',
    noteTh: 'แคเทอรีน คอนนอลลี (ผู้สมัครอิสระที่ได้รับแรงหนุนจาก Sinn Féin, Labour, Social Democrats และ Green) ชนะขาดลอยตั้งแต่การนับรอบแรกด้วยคะแนน 63.36% (914,143 เสียง) กวาดเกือบทั้งเกาะไอร์แลนด์ เหนือ เฮเธอร์ ฮัมฟรีย์ส (Fine Gael · 29.46% · ชนะบ้านเกิด คาวาน-โมนาฮัน)',
    noteEn: 'Independent Catherine Connolly (backed by Sinn Féin, Labour, Social Democrats & Greens) won a first-count landslide with 63.36% (914,143 votes) over Fine Gael\'s Heather Humphreys (29.46%, winning Cavan–Monaghan).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2025_Irish_presidential_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งไอร์แลนด์ (Presidential Returning Officer)',
    sourceLabelEn: 'Wikipedia / Irish Presidential Returning Officer',
    mapCredit: 'geoBoundaries (ADM1 · 26 Counties)',
    turnout: 45.8,
    regionUnitTh: 'เคาน์ตี', regionUnitEn: 'Counties',
    partyMeta: {
      CON: { short: 'คอนนอลลี (อิสระ)', en: 'Catherine Connolly (Ind.)', color: '#16A34A' },
      FG:  { short: 'ฮัมฟรีย์ส (Fine Gael)', en: 'Heather Humphreys (FG)', color: '#0284C7' },
      FF:  { short: 'กาวิน (Fianna Fáil)', en: 'Jim Gavin (FF)', color: '#F97316' }
    },
    standings: [
      { code: 'CON', pct: 63.36, votes: 914143 },
      { code: 'FG',  pct: 29.46, votes: 424987 },
      { code: 'FF',  pct: 7.18,  votes: 103568 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/ie-2025.js — ผลเลือกตั้ง ปธน. ไอร์แลนด์ 2025 (26 เคาน์ตี) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['ie-2025']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/ie-2025.js'), dataOut, 'utf8');
  console.log(`IE data: 26/26 counties, ${(dataOut.length/1024).toFixed(1)} KB`);
}

buildParaguay();
buildCroatia();
buildSlovakia();
buildGreece();
buildCostaRica();
buildIreland();
console.log('\nALL 6 BATCH-9 COUNTRIES BUILT & VERIFIED!');

// ค่าที่ตรวจเทียบผลทางการแล้วว่าต้องแก้ เก็บไว้ใน fix-data.js ต้องเรียกเป็นบรรทัดสุดท้ายเสมอ
require('./fix-data.js').run(['py-2023', 'cr-2026', 'hr-2025']);
