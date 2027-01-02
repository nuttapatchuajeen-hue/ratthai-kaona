/* ============================================================================
   election/world/build-batch6.js
   สร้างชุดแผนที่รายรัฐ/ภูมิภาค + ผลเลือกตั้งล่าสุด Batch 6 (5 ประเทศ -> รวมเป็น 35 ประเทศ!):
   - ชิลี (cl)        : 16 แคว้น + ปธน. รอบ 2 ธ.ค. 2025 (Tricel)
   - สวีเดน (se)      : 21 มณฑล (รวม 29 เขตเลือกตั้ง) + สภาริกส์ดาก ก.ย. 2026 (349 ที่นั่ง)
   - กานา (gh)        : 16 ภูมิภาค + ปธน. ธ.ค. 2024 (EC Ghana)
   - บังกลาเทศ (bd)   : 8 ภาค + จาติยา สังสัด ก.พ. 2026 (298 เขตประกาศผลหลัก / 300 ที่นั่ง)
   - ฮังการี (hu)     : 19 มณฑล + บูดาเปสต์ (20 เขต) + สมัชชาแห่งชาติ เม.ย. 2026 (199 ที่นั่ง)
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SRC5 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch5';
const SRC6 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch6';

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

function buildPolysToPath(geoms, eps, minArea, dec, opts = {}) {
  const geomList = Array.isArray(geoms) ? geoms : [geoms];
  const rawPolys = [];
  for (const geom of geomList) {
    if (geom.type === 'Polygon') rawPolys.push(geom.coordinates);
    else if (geom.type === 'MultiPolygon') rawPolys.push(...geom.coordinates);
  }
  const filtered = opts.minLon != null
    ? rawPolys.filter(poly => (poly[0] || []).some(([lon]) => lon >= opts.minLon))
    : rawPolys;
  const parts = [];
  let bestArea = -1, bestC = [0, 0], totalArea = 0;
  let bMinX = Infinity, bMinY = Infinity, bMaxX = -Infinity, bMaxY = -Infinity;

  const scored = filtered.map(poly => {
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
    .replace(/Ø/g, 'O').replace(/ø/g, 'o').replace(/Å/g, 'A').replace(/å/g, 'a')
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

function parseIntSafe(s) { const m = String(s || '').replace(/[\s,]/g, '').match(/-?\d+/); return m ? parseInt(m[0], 10) : 0; }
function parseFloatSafe(s) { const m = String(s || '').replace(/,/g, '.').match(/-?\d+(?:\.\d+)?/); return m ? parseFloat(m[0]) : 0; }

/* ============================================================================
   1) CHILE (cl) — 16 Regions · Dec 14, 2025 Presidential Runoff (Tricel)
   ========================================================================== */
function buildChile() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC5, 'cl-adm1.geojson'), 'utf8'));
  const CL_META = [
    [/Arica/i, 'AP', 'อาริกาและปารินาโกตา', 'Arica y Parinacota'],
    [/Tarapac/i, 'TA', 'ตาราปากา', 'Tarapacá'],
    [/Antofagasta/i, 'AN', 'อันโตฟากัสตา', 'Antofagasta'],
    [/Atacama/i, 'AT', 'อาตากามา', 'Atacama'],
    [/Coquimbo/i, 'CO', 'โกกิมโบ', 'Coquimbo'],
    [/Valpara/i, 'VS', 'บัลปาไรโซ', 'Valparaíso'],
    [/Metropolitana|Santiago/i, 'RM', 'ซันติอาโก (เขตนครหลวง)', 'Metropolitana de Santiago'],
    [/Higgins/i, 'LI', 'โอฮิกกินส์', "O'Higgins"],
    [/Maule/i, 'ML', 'เมาเล', 'Maule'],
    [/uble/i, 'NB', 'ญูเบล', 'Ñuble'],
    [/o-B|Biob/i, 'BI', 'บิโอบิโอ (กอนเซปซิออน)', 'Biobío'],
    [/Araucan/i, 'AR', 'อาเราการิอา', 'La Araucanía'],
    [/Los R/i, 'LR', 'โลสริโอส', 'Los Ríos'],
    [/Los Lagos/i, 'LL', 'โลสลาโกส', 'Los Lagos'],
    [/Ays/i, 'AI', 'ไอเซน', 'Aysén'],
    [/Magallanes/i, 'MA', 'มากายาเนส (ปาตาโกเนีย)', 'Magallanes']
  ];

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const fixed = Buffer.from(f.properties.shapeName, 'latin1').toString('utf8');
    const row = CL_META.find(([rx]) => rx.test(fixed));
    if (!row) throw new Error('Unknown CL region: ' + fixed);
    const [, id, th, en] = row;
    const isTiny = id === 'RM' || id === 'VS';
    // Filter Easter Island & Juan Fernández (lon < -77) out of Valparaíso so mainland Chile frames cleanly
    const g = buildPolysToPath(f.geometry, isTiny ? 1.5 : 4.2, isTiny ? 0 : 90, 0, id === 'VS' ? { minLon: -77 } : {});
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.c[1] - b.c[1]); // North -> South order (iconic for Chile!)
  const geoObj = { code: 'cl', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/cl.js — แผนที่ 16 แคว้น ชิลี */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.cl=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/cl.js'), geoOut, 'utf8');
  console.log(`CL geo: ${regions.length} regions, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC6, 'cl-2025-es.wiki'), 'utf8');
  const r2Start = wiki.indexOf('=== Segunda vuelta ===', wiki.indexOf('== Resultados =='));
  const regHead = wiki.indexOf('==== Resultados por región ====', r2Start);
  // Second wikitable under Resultados por región (first is the 2-row legend box)
  const t1 = wiki.indexOf('{|', regHead);
  const tStart = wiki.indexOf('{|', t1 + 5);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const regionStats = {};
  let sumJara = 0, sumKast = 0;
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 5) continue;
    const rawName = cleanCell(lines[0].slice(1));
    if (/total|extranjero/i.test(rawName)) continue;
    const m = CL_META.find(([rx]) => rx.test(rawName));
    if (!m) continue;
    const rid = m[1];
    const jV = parseIntSafe(cleanCell(lines[1].slice(1))), jP = parseFloatSafe(cleanCell(lines[2].slice(1)));
    const kV = parseIntSafe(cleanCell(lines[3].slice(1))), kP = parseFloatSafe(cleanCell(lines[4].slice(1)));
    if (jP <= 0 || jP > 100 || kP <= 0 || kP > 100) throw new Error(`Bad CL pct in ${rid}: ${jP}/${kP}`);
    sumJara += jV; sumKast += kV;
    const cands = [
      { code: 'PRCH', name: 'โฮเซ อันโตนีโอ กัสต์ (Republican Party)', votes: kV, pct: kP },
      { code: 'UPC',  name: 'ฌาเน็ตต์ ฮารา (Unidad por Chile)', votes: jV, pct: jP }
    ].sort((a, b) => b.pct - a.pct);
    regionStats[rid] = {
      winner: cands[0].code,
      totalVotes: kV + jV,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  const missingCL = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`CL matched: ${Object.keys(regionStats).length}/16, domestic Kast:${sumKast} Jara:${sumJara}, missing:`, missingCL);
  if (missingCL.length) throw new Error('Missing CL regions: ' + missingCL.join(', '));

  const dataObj = {
    code: 'cl', year: '2025', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีชิลี 2025 (รอบ 2)', titleEn: '2025 Chilean Presidential Runoff',
    dateTh: '14 ธันวาคม 2025 · ปธน. รอบชี้ขาด (16 แคว้น)', dateEn: '14 December 2025 · Presidential Runoff (16 Regions)',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงระบบ 2 รอบ (บังคับใช้สิทธิ · วาระ 4 ปี ห้ามลงสมัครติดต่อกัน)',
    systemEn: 'Direct two-round presidential election (Compulsory voting · non-consecutive 4-yr term)',
    noteTh: 'ในการชิงตำแหน่งรอบ 2 ครั้งที่ 3 ของตน โฮเซ อันโตนีโอ กัสต์ (พรรครีพับลิกัน) ชนะขาดลอย 58.17% (7.26 ล้านเสียง) กวาดชัยครบทั้ง 16 แคว้นเหนือ ฌาเน็ตต์ ฮารา (แนวร่วมรัฐบาล Unidad por Chile) 41.83% (5.22 ล้านเสียง) ด้วยยอดผู้ใช้สิทธิสูงถึง 85.1%',
    noteEn: 'In his third presidential bid, José Antonio Kast (Republican Party) defeated Jeannette Jara (Unidad por Chile) 58.17% (7.26M) to 41.83% (5.22M), sweeping all 16 regions on 85.1% turnout.',
    sourceUrl: 'https://es.wikipedia.org/wiki/Elecci%C3%B3n_presidencial_de_Chile_de_2025',
    sourceLabelTh: 'วิกิพีเดีย / ศาลเลือกตั้งชิลี (Tricel · Servel)',
    sourceLabelEn: 'Wikipedia / Electoral Court of Chile (Tricel · Servel)',
    mapCredit: 'geoBoundaries (ADM1 · 16 Regions)',
    turnout: 85.14,
    regionUnitTh: 'แคว้น', regionUnitEn: 'Regions',
    partyMeta: {
      PRCH: { short: 'กัสต์ (Republican)', en: 'José Antonio Kast (PRCh)', color: '#1D4ED8' },
      UPC:  { short: 'ฮารา (Unidad por Chile)', en: 'Jeannette Jara (UpCh)', color: '#E11D48' }
    },
    standings: [
      { code: 'PRCH', pct: 58.17, votes: 7263236 },
      { code: 'UPC',  pct: 41.83, votes: 5222558 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/cl-2025.js — ผลเลือกตั้ง ปธน. ชิลี 2025 รอบ 2 (16 แคว้น) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['cl-2025']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/cl-2025.js'), dataOut, 'utf8');
  console.log(`CL data: 16/16 regions, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   2) SWEDEN (se) — 21 Counties (29 Constituencies) · Sept 13, 2026 Riksdag (349 seats)
   ========================================================================== */
function buildSweden() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC6, 'se-adm1.geojson'), 'utf8'));
  const SE_META = {
    'Stockholms län': ['AB', 'สตอกโฮล์ม', 'Stockholm'],
    'Uppsala län': ['C', 'อุปซอลา', 'Uppsala'],
    'Södermanlands län': ['D', 'เซอเดอร์มันลันด์', 'Södermanland'],
    'Östergötlands län': ['E', 'เอิสเตร์เยิตลันด์', 'Östergötland'],
    'Jönköpings län': ['F', 'เยินเชอปิง', 'Jönköping'],
    'Kronobergs län': ['G', 'ครูโนแบร์ย', 'Kronoberg'],
    'Kalmar län': ['H', 'คัลมาร์', 'Kalmar'],
    'Gotlands län': ['I', 'กอตลันด์', 'Gotland'],
    'Blekinge län': ['K', 'เบลคิงเงอ', 'Blekinge'],
    'Skåne län': ['M', 'สโกเนอ (มัลเมอ)', 'Skåne'],
    'Hallands län': ['N', 'ฮัลลันด์', 'Halland'],
    'Västra Götalands län': ['O', 'เวสตราเยิตตาลันด์ (กอเทนเบิร์ก)', 'Västra Götaland'],
    'Värmlands län': ['S', 'แวร์มลันด์', 'Värmland'],
    'Örebro län': ['T', 'เออเรอบรู', 'Örebro'],
    'Västmanlands län': ['U', 'เวสต์มันลันด์', 'Västmanland'],
    'Dalarnas län': ['W', 'ดาลาร์นา', 'Dalarna'],
    'Gävleborgs län': ['X', 'เยฟเลอบอร์ย', 'Gävleborg'],
    'Västernorrlands län': ['Y', 'เวสเตร์นอร์ลันด์', 'Västernorrland'],
    'Jämtlands län': ['Z', 'เยมต์ลันด์', 'Jämtland'],
    'Västerbottens län': ['AC', 'เวสเตร์บอตเทน', 'Västerbotten'],
    'Norrbottens län': ['BD', 'นอร์บอตเทน', 'Norrbotten']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = SE_META[raw];
    if (!m) throw new Error('Unknown SE county: ' + raw);
    const [id, th, en] = m;
    const isTiny = id === 'K' || id === 'I' || id === 'AB';
    const g = buildPolysToPath(f.geometry, isTiny ? 1.8 : 4.2, isTiny ? 0 : 80, 0);
    regions.push({ id, en, th, local: raw, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.th.localeCompare(b.th, 'th'));
  const geoObj = { code: 'se', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/se.js — แผนที่ 21 มณฑล สวีเดน */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.se=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/se.js'), geoOut, 'utf8');
  console.log(`SE geo: ${regions.length} counties, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const CONST_TO_LAN = {
    'stockholm municipality': 'AB', 'stockholm county': 'AB',
    'uppsala': 'C', 'sodermanland': 'D', 'ostergotland': 'E', 'jonkoping': 'F',
    'kronoberg': 'G', 'kalmar': 'H', 'gotland': 'I', 'blekinge': 'K',
    'malmo municipality': 'M', 'skane w': 'M', 'skane s': 'M', 'skane ne': 'M',
    'halland': 'N', 'goteborg municipality': 'O', 'vastra gotaland w': 'O',
    'vastra gotaland n': 'O', 'vastra gotaland s': 'O', 'vastra gotaland e': 'O',
    'varmland': 'S', 'orebro': 'T', 'vastmanland': 'U', 'dalarna': 'W',
    'gavleborg': 'X', 'vasternorrland': 'Y', 'jamtland': 'Z', 'vasterbotten': 'AC', 'norrbotten': 'BD'
  };

  const wiki = fs.readFileSync(path.join(SRC6, 'se-2026.wiki'), 'utf8');
  const start = wiki.indexOf('Results by constituency ===');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const SE_COLS = ['S', 'M', 'SD', 'V', 'C', 'KD', 'MP', 'L'];
  const acc = {};
  for (const r of regions) acc[r.id] = { valid: 0, wTurn: 0, votes: {} };
  let parsedConst = 0;

  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 11) continue;
    const nm = normStr(cleanCell(lines[0].slice(1)));
    const cid = CONST_TO_LAN[nm];
    if (!cid) continue;
    const turn = parseFloatSafe(cleanCell(lines[1].slice(1)));
    const valid = parseIntSafe(cleanCell(lines[2].slice(1)));
    if (valid <= 0) continue;
    parsedConst++;
    acc[cid].valid += valid;
    acc[cid].wTurn += turn * valid;
    for (let i = 0; i < SE_COLS.length; i++) {
      const pct = parseFloatSafe(cleanCell(lines[3 + i].slice(1)));
      const pCode = SE_COLS[i];
      acc[cid].votes[pCode] = (acc[cid].votes[pCode] || 0) + (valid * pct / 100);
    }
  }
  console.log(`SE parsed constituencies: ${parsedConst}/29`);
  if (parsedConst !== 29) throw new Error(`Expected 29 SE constituencies, got ${parsedConst}`);

  const partyMeta = {
    S:  { short: 'โซเชียลเดโมแครต (S · อันเดอร์ชอน)', en: 'Social Democrats (S)', color: '#E11D48' },
    M:  { short: 'โมเดอเรต (M · คริสเตอชอน)', en: 'Moderate Party (M)', color: '#0284C7' },
    SD: { short: 'สวีเดนเดโมแครต (SD · โอเคชอน)', en: 'Sweden Democrats (SD)', color: '#EAB308' },
    V:  { short: 'พรรคฝ่ายซ้าย (V)', en: 'Left Party (V)', color: '#991B1B' },
    C:  { short: 'พรรคเซ็นเตอร์ (C)', en: 'Centre Party (C)', color: '#16A34A' },
    KD: { short: 'คริสเตียนเดโมแครต (KD)', en: 'Christian Democrats (KD)', color: '#1D4ED8' },
    MP: { short: 'พรรคกรีน (MP)', en: 'Green Party (MP)', color: '#22C55E' },
    L:  { short: 'เสรีนิยม (L)', en: 'Liberals (L)', color: '#38BDF8' }
  };

  const regionStats = {};
  for (const r of regions) {
    const a = acc[r.id];
    const cands = SE_COLS.map(code => {
      const v = Math.round(a.votes[code] || 0);
      const pct = Math.round(((a.votes[code] || 0) / a.valid) * 1000) / 10;
      return { code, name: partyMeta[code].short, votes: v, pct };
    }).sort((a, b) => b.pct - a.pct);
    regionStats[r.id] = {
      winner: cands[0].code,
      totalVotes: a.valid,
      turnout: Math.round((a.wTurn / a.valid) * 10) / 10,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 10) / 10,
      candidates: cands
    };
  }

  const standings = [
    { code: 'S',  total: 99, pct: 28.02 },
    { code: 'M',  total: 70, pct: 19.85 },
    { code: 'SD', total: 62, pct: 17.48 },
    { code: 'V',  total: 30, pct: 8.40 },
    { code: 'C',  total: 25, pct: 7.03 },
    { code: 'KD', total: 22, pct: 6.17 },
    { code: 'MP', total: 22, pct: 6.12 },
    { code: 'L',  total: 19, pct: 5.34 }
  ];
  const seSum = standings.reduce((s, x) => s + x.total, 0);
  if (seSum !== 349) throw new Error('SE seat sum mismatch: ' + seSum);

  const dataObj = {
    code: 'se', year: '2026', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปสวีเดน 2026', titleEn: '2026 Swedish General Election',
    dateTh: '13 กันยายน 2026 · สภาริกส์ดาก 349 ที่นั่ง', dateEn: '13 September 2026 · Riksdag (349 seats)',
    systemTh: 'สภาริกส์ดาก 349 ที่นั่ง · สัดส่วน 29 เขต + 39 ชดเชย (เกณฑ์ 4% · เกณฑ์ชนะ 175)',
    systemEn: 'Riksdag · 349 PR seats across 29 constituencies (4% threshold · 175 majority)',
    noteTh: 'พรรคโซเชียลเดโมแครต (S) นำเป็นอันดับ 1 ที่ 99 ที่นั่ง (28.0%) พาขั้วฝ่ายค้าน (S+V+C+MP) เฉือนเสียงข้างมาก 176 ต่อ 173 ที่นั่ง แต่ความขัดแย้งระหว่างพรรค V และ C ทำให้ขั้วกลาง-ขวาของนายกฯ อุลฟ์ คริสเตอชอน (M 70) ได้รับเลือกเป็นนายกฯ ต่อโดยมีแรงหนุนจาก SD (62)',
    noteEn: 'Social Democrats (S) led with 99 seats (28.0%) as the opposition bloc edged 176–173, but a V–C impasse enabled PM Ulf Kristersson (M, 70) to win re-election with Sweden Democrats (62) backing.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2026_Swedish_general_election',
    sourceLabelTh: 'วิกิพีเดีย / สำนักงานการเลือกตั้งสวีเดน (Valmyndigheten)',
    sourceLabelEn: 'Wikipedia / Swedish Election Authority (Valmyndigheten)',
    mapCredit: 'geoBoundaries (ADM1 · 21 Counties)',
    totalSeats: 349, majority: 175, turnout: 84.9,
    regionUnitTh: 'มณฑล', regionUnitEn: 'Counties',
    partyMeta, standings, regionStats
  };
  const dataOut = `/* world/data/se-2026.js — ผลเลือกตั้งทั่วไปสวีเดน 2026 (21 มณฑล · 349 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['se-2026']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/se-2026.js'), dataOut, 'utf8');
  console.log(`SE data: 21/21 counties, 349/349 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   3) GHANA (gh) — 16 Regions · Dec 7, 2024 Presidential Election (EC Ghana)
   ========================================================================== */
function buildGhana() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC6, 'gh-adm1.geojson'), 'utf8'));
  const GH_TH = {
    'Greater Accra': 'เกรตเตอร์อักกรา (เมืองหลวง)', 'Ashanti': 'อาชานติ (กูมาซี)',
    'Northern': 'ภาคเหนือ (ทามาเล)', 'Central': 'ภาคกลาง', 'Eastern': 'ภาคตะวันออก',
    'Western': 'ภาคตะวันตก', 'Western North': 'ตะวันตกเหนือ', 'Volta': 'วอลตา',
    'Oti': 'โอติ', 'Bono': 'โบโน', 'Bono East': 'โบโนตะวันออก', 'Ahafo': 'อาฮาโฟ',
    'Savannah': 'ซาวันนา', 'North East': 'ตะวันออกเฉียงเหนือ',
    'Upper East': 'อัปเปอร์อีสต์', 'Upper West': 'อัปเปอร์เวสต์'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const en = raw.replace(/\s+Region$/i, '').trim();
    const isTiny = en === 'Greater Accra';
    const g = buildPolysToPath(f.geometry, isTiny ? 0.9 : 2.0, 0, 0);
    regions.push({ id: en, en, th: GH_TH[en] || en, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en));
  const geoObj = { code: 'gh', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/gh.js — แผนที่ 16 ภูมิภาค กานา */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.gh=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/gh.js'), geoOut, 'utf8');
  console.log(`GH geo: ${regions.length} regions, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC6, 'gh-2024.wiki'), 'utf8');
  const start = wiki.indexOf('By region====');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;

  const regionStats = {};
  let sumM = 0, sumB = 0;
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('!') || l.startsWith('|'));
    if (lines.length < 2) continue;
    const nm = normStr(cleanCell(lines[0].slice(1)));
    const rid = byNorm[nm];
    if (!rid) continue;
    // Second line has `||`-separated candidate votes: Mahama || Bawumia || Bediako || Kyerematen || ... (12 cands + Rejected)
    const cells = lines.slice(1).join(' || ').replace(/^\|+/, '').split('||').map(x => parseIntSafe(cleanCell(x)));
    const mV = cells[0] || 0, bV = cells[1] || 0, bedV = cells[2] || 0;
    const valid = cells.slice(0, 12).reduce((a, b) => a + b, 0);
    if (valid <= 0) throw new Error('Bad GH votes in ' + rid);
    sumM += mV; sumB += bV;
    const cands = [
      { code: 'NDC', name: 'จอห์น มาฮามา (NDC)', votes: mV, pct: Math.round(mV / valid * 10000) / 100 },
      { code: 'NPP', name: 'มาฮามูดู บาวูเมีย (NPP)', votes: bV, pct: Math.round(bV / valid * 10000) / 100 },
      { code: 'IND', name: 'นานา ควาเม เบเดียโก (New Force)', votes: bedV, pct: Math.round(bedV / valid * 10000) / 100 }
    ].sort((a, b) => b.pct - a.pct);
    regionStats[rid] = {
      winner: cands[0].code,
      totalVotes: valid,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  const missingGH = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`GH matched: ${Object.keys(regionStats).length}/16, Mahama:${sumM} Bawumia:${sumB}, missing:`, missingGH);
  if (missingGH.length) throw new Error('Missing GH regions: ' + missingGH.join(', '));

  const dataObj = {
    code: 'gh', year: '2024', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีกานา 2024', titleEn: '2024 Ghanaian Presidential Election',
    dateTh: '7 ธันวาคม 2024 · 16 ภูมิภาค', dateEn: '7 December 2024 · 16 Regions',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงระบบ 2 รอบ (ต้องได้เกิน 50% · วาระ 4 ปี)',
    systemEn: 'Direct two-round presidential election (50%+1 majority · 4-year term)',
    noteTh: 'อดีต ปธน. จอห์น ดรามานี มาฮามา (พรรค NDC) คัมแบ็กชนะเด็ดขาดตั้งแต่รอบแรกด้วยคะแนน 56.55% (6.33 ล้านเสียง) กวาดชัย 13 จาก 16 ภูมิภาค เหนือรอง ปธน. มาฮามูดู บาวูเมีย (พรรค NPP) 41.61% (4.66 ล้านเสียง · ชนะอาชานติ ตะวันออก และตะวันออกเฉียงเหนือ)',
    noteEn: 'Former President John Dramani Mahama (NDC) won a decisive first-round comeback with 56.55% (6.33M), carrying 13 of 16 regions over VP Mahamudu Bawumia (NPP) at 41.61% (4.66M).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Ghanaian_general_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งกานา (EC Ghana)',
    sourceLabelEn: 'Wikipedia / Electoral Commission of Ghana',
    mapCredit: 'geoBoundaries (ADM1 · 16 Regions)',
    turnout: 60.9,
    regionUnitTh: 'ภูมิภาค', regionUnitEn: 'Regions',
    partyMeta: {
      NDC: { short: 'มาฮามา (NDC)', en: 'John Mahama (NDC)', color: '#16A34A' },
      NPP: { short: 'บาวูเมีย (NPP)', en: 'Mahamudu Bawumia (NPP)', color: '#2563EB' },
      IND: { short: 'เบเดียโก (อิสระ)', en: 'Nana Kwame Bediako', color: '#F59E0B' }
    },
    standings: [
      { code: 'NDC', pct: 56.55, votes: 6328397 },
      { code: 'NPP', pct: 41.61, votes: 4657304 },
      { code: 'IND', pct: 0.75,  votes: 84478 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/gh-2024.js — ผลเลือกตั้ง ปธน. กานา 2024 (16 ภูมิภาค) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['gh-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/gh-2024.js'), dataOut, 'utf8');
  console.log(`GH data: 16/16 regions, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   4) BANGLADESH (bd) — 8 Divisions · Feb 12, 2026 Jatiya Sangsad (298+2 seats)
   ========================================================================== */
function buildBangladesh() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC6, 'bd-adm1.geojson'), 'utf8'));
  const BD_META = {
    'Dhaka':      ['DHK', 'ธากา (เมืองหลวง)', 'Dhaka'],
    'Chittagong': ['CTG', 'จิตตะกอง', 'Chittagong'],
    'Rajshani':   ['RAJ', 'ราชชาฮี', 'Rajshahi'],
    'Rajshahi':   ['RAJ', 'ราชชาฮี', 'Rajshahi'],
    'Khulna':     ['KHL', 'ขุลนา', 'Khulna'],
    'Rangpur':    ['RNG', 'รังปุระ', 'Rangpur'],
    'Mymensingh': ['MYM', 'มัยมันสิงห์', 'Mymensingh'],
    'Sylhet':     ['SYL', 'สิเลฏ', 'Sylhet'],
    'Barisal':    ['BAR', 'บาริชาล', 'Barishal'],
    'Barishal':   ['BAR', 'บาริชาล', 'Barishal']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = BD_META[raw];
    if (!m) throw new Error('Unknown BD division: ' + raw);
    const [id, th, en] = m;
    const g = buildPolysToPath(f.geometry, 2.2, 20, 0);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.th.localeCompare(b.th, 'th'));
  const geoObj = { code: 'bd', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/bd.js — แผนที่ 8 ภาค บังกลาเทศ */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.bd=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/bd.js'), geoOut, 'utf8');
  console.log(`BD geo: ${regions.length} divisions, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC6, 'bd-2026.wiki'), 'utf8');
  const divHead = wiki.indexOf('Results by division ===');
  // Table 1: Vote share by division; Table 2: Seat share by division
  const t1Start = wiki.indexOf('{|', divHead);
  const t1End = wiki.indexOf('\n|}', t1Start);
  const t2Start = wiki.indexOf('{|', t1End + 3);
  const t2End = wiki.indexOf('\n|}', t2Start);
  const voteTbl = wiki.slice(t1Start, t1End);
  const seatTbl = wiki.slice(t2Start, t2End);

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;
  byNorm['barisal'] = 'BAR'; byNorm['barishal'] = 'BAR'; byNorm['chattogram'] = 'CTG';

  const voteMap = {};
  for (const row of voteTbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|') || l.startsWith('!'));
    if (lines.length < 6) continue;
    const nm = normStr(cleanCell(lines[0].slice(1)));
    const rid = byNorm[nm];
    if (!rid) continue;
    voteMap[rid] = {
      BNP: parseFloatSafe(cleanCell(lines[1].slice(1))),
      JAM: parseFloatSafe(cleanCell(lines[2].slice(1))),
      NCP: parseFloatSafe(cleanCell(lines[3].slice(1))),
      IAB: parseFloatSafe(cleanCell(lines[4].slice(1))),
      IND: parseFloatSafe(cleanCell(lines[5].slice(1)))
    };
  }

  const partyMeta = {
    BNP: { short: 'แนวร่วม BNP+ (ทาริก เราะห์มาน)', en: 'BNP+ Alliance', color: '#16A34A' },
    JAM: { short: 'แนวร่วม 11 พรรค (Jamaat-e-Islami + NCP)', en: '11-Party Alliance (Jamaat+)', color: '#0EA5E9' },
    IND: { short: 'อิสระ (Independent)', en: 'Independents', color: '#64748B' },
    IAB: { short: 'อิสลามี อันโดลัน (IAB)', en: 'Islami Andolan (IAB)', color: '#F59E0B' }
  };

  const regionStats = {};
  let sumSeats = 0;
  const natSeats = { BNP: 0, JAM: 0, IAB: 0, IND: 0 };
  for (const row of seatTbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|') || l.startsWith('!'));
    if (lines.length < 6) continue;
    const nm = normStr(cleanCell(lines[0].slice(1)));
    const rid = byNorm[nm];
    if (!rid) continue;
    const tot = parseIntSafe(cleanCell(lines[1].slice(1)));
    const sBNP = parseIntSafe(cleanCell(lines[2].slice(1)));
    const sJAM = parseIntSafe(cleanCell(lines[3].slice(1)));
    const sIAB = parseIntSafe(cleanCell(lines[4].slice(1)));
    const sIND = parseIntSafe(cleanCell(lines[5].slice(1)));
    if (sBNP + sJAM + sIAB + sIND !== tot) throw new Error(`BD seat sum mismatch in ${rid}: ${sBNP}+${sJAM}+${sIAB}+${sIND} != ${tot}`);
    sumSeats += tot;
    natSeats.BNP += sBNP; natSeats.JAM += sJAM; natSeats.IAB += sIAB; natSeats.IND += sIND;
    const mix = [
      { code: 'BNP', seats: sBNP },
      { code: 'JAM', seats: sJAM },
      { code: 'IND', seats: sIND },
      { code: 'IAB', seats: sIAB }
    ].filter(x => x.seats > 0).sort((a, b) => b.seats - a.seats);
    const vm = voteMap[rid] || {};
    regionStats[rid] = {
      seats: tot,
      winner: mix[0].code,
      mix,
      candidates: mix.map(m => ({
        code: m.code,
        name: `${partyMeta[m.code].short} · ${m.seats} ที่นั่ง`,
        pct: m.code === 'BNP' && vm.BNP ? vm.BNP
           : m.code === 'JAM' && vm.JAM ? Math.round((vm.JAM + (vm.NCP || 0)) * 100) / 100
           : Math.round(m.seats / tot * 1000) / 10
      }))
    };
  }
  const missingBD = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`BD matched: ${Object.keys(regionStats).length}/8, seats:${sumSeats}`, natSeats, 'missing:', missingBD);
  if (missingBD.length || sumSeats !== 298) throw new Error(`BD validation failed: missing=${missingBD}, seats=${sumSeats}`);

  const dataObj = {
    code: 'bd', year: '2026', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปบังกลาเทศ 2026', titleEn: '2026 Bangladeshi General Election',
    dateTh: '12 กุมภาพันธ์ 2026 · จาติยา สังสัด (298 เขตหลัก / 300 เขต)', dateEn: '12 February 2026 · Jatiya Sangsad (298 declared / 300)',
    systemTh: 'สภาจาติยา สังสัด 300 เขตเลือกตั้งโดยตรง (FPTP · เกณฑ์ชนะ 151) + 50 โควตาสตรี',
    systemEn: 'Jatiya Sangsad · 300 single-member FPTP seats (151 majority) + 50 women reserved',
    noteTh: 'การเลือกตั้งประวัติศาสตร์ครั้งแรกหลังการลุกฮือปี 2024: แนวร่วม BNP+ ของ ทาริก เราะห์มาน ชนะถล่มทลาย 213 ที่นั่ง (เฉพาะพรรค BNP 209–210 ที่นั่ง · คะแนนนิยม 49.97%) กวาด 6 จาก 8 ภาค ขณะที่แนวร่วม 11 พรรคนำโดย Jamaat-e-Islami คว้า 77 ที่นั่งเป็นฝ่ายค้านหลักโดยครองภาคขุลนาและรังปุระ',
    noteEn: 'In Bangladesh\'s historic post-2024 uprising election, Tarique Rahman\'s BNP+ alliance won a landslide 213 seats (49.97% BNP vote), sweeping 6 of 8 divisions, while the Jamaat-led 11-Party Alliance won 77 seats, leading Khulna and Rangpur.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2026_Bangladeshi_general_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งบังกลาเทศ (EC Bangladesh)',
    sourceLabelEn: 'Wikipedia / Bangladesh Election Commission',
    mapCredit: 'geoBoundaries (ADM1 · 8 Divisions)',
    totalSeats: 298, majority: 151, turnout: 59.44,
    regionUnitTh: 'ภาค', regionUnitEn: 'Divisions',
    partyMeta,
    standings: [
      { code: 'BNP', total: natSeats.BNP, pct: 49.97 },
      { code: 'JAM', total: natSeats.JAM, pct: 34.84 },
      { code: 'IND', total: natSeats.IND, pct: 12.63 },
      { code: 'IAB', total: natSeats.IAB, pct: 2.70 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/bd-2026.js — ผลเลือกตั้งทั่วไปบังกลาเทศ 2026 (8 ภาค · 298/300 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['bd-2026']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/bd-2026.js'), dataOut, 'utf8');
  console.log(`BD data: 8/8 divisions, 298 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   5) HUNGARY (hu) — 19 Counties + Budapest (20) · Apr 12, 2026 National Assembly (199 seats)
   ========================================================================== */
function unionOuterRings(features) {
  // Cancel interior shared edges between Budapest's 23 districts to produce a single clean outer boundary!
  const edgeMap = new Map();
  const ptStore = new Map();
  const keyOf = ([lon, lat]) => {
    const k = `${Math.round(lon * 10000)},${Math.round(lat * 10000)}`;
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
    let cur = start, nxt = next;
    let guard = 0;
    while (nxt && guard++ < 50000) {
      used.add(`${cur}|${nxt}`);
      chain.push(nxt);
      if (nxt === start) break;
      const outs = (adj.get(nxt) || []).filter(v => !used.has(`${nxt}|${v}`));
      cur = nxt;
      nxt = outs[0];
    }
    if (chain.length >= 4 && chain[0] === chain[chain.length - 1]) {
      rings.push(chain.map(id => ptStore.get(id)));
    }
  }
  if (!rings.length) {
    // Fallback: return multi-polygon directly
    return { type: 'MultiPolygon', coordinates: features.flatMap(f => f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) };
  }
  return { type: 'MultiPolygon', coordinates: rings.map(r => [r]) };
}

function buildHungary() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC6, 'hu-adm1.geojson'), 'utf8'));
  const bpRaw = JSON.parse(fs.readFileSync(path.join(SRC6, 'hu-budapest-districts.geojson'), 'utf8'));
  const bpFeatures = bpRaw.features.filter(f => /kerület/i.test(f.properties.shapeName));
  const bpGeom = unionOuterRings(bpFeatures);

  const HU_TH = {
    'Budapest': 'บูดาเปสต์ (เมืองหลวง)', 'Pest': 'เปสต์',
    'Bács-Kiskun': 'บาช-กิชกุน', 'Baranya': 'บอรอญอ (เปช)', 'Békés': 'เบเกช',
    'Borsod-Abaúj-Zemplén': 'บอร์โชด-ออบออุย-แซมเปลน', 'Csongrád-Csanád': 'ชงกราด-ชอนาด (เซเกด)',
    'Fejér': 'แฟเยร์', 'Győr-Moson-Sopron': 'เยอร์-โมโชน-โชปรอน', 'Hajdú-Bihar': 'ฮอยดู-บีฮาร์ (แดแบรตแซน)',
    'Heves': 'แฮแวช', 'Jász-Nagykun-Szolnok': 'ยาส-นอดย์กุน-โซลน็อก',
    'Komárom-Esztergom': 'โกมาโรม-แอสแตร์โกม', 'Nógrád': 'โนกราด', 'Somogy': 'โชโมดย์',
    'Szabolcs-Szatmár-Bereg': 'ซอโบลช์-ซอตมาร์-แบแร็ก', 'Tolna': 'โตลนอ', 'Vas': 'วอช',
    'Veszprém': 'แวสเปรม', 'Zala': 'ซอลอ'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const g = buildPolysToPath(f.geometry, 1.4, 10, 0);
    regions.push({ id: raw, en: raw, th: HU_TH[raw] || raw, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'hu'));
  // Append Budapest LAST so it renders cleanly ON TOP of Pest County!
  const bpG = buildPolysToPath(bpGeom, 0.8, 0, 0);
  regions.push({ id: 'Budapest', en: 'Budapest', th: HU_TH['Budapest'], ...bpG });
  console.log(`HU Budapest outer-ring area:${bpG.a}, center:${JSON.stringify(bpG.c)}`);

  const geoObj = { code: 'hu', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/hu.js — แผนที่ 19 มณฑล + บูดาเปสต์ ฮังการี */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.hu=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/hu.js'), geoOut, 'utf8');
  console.log(`HU geo: ${regions.length} regions, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC6, 'hu-2026.wiki'), 'utf8');
  const start = wiki.indexOf('=== Party list results by county');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;

  const partyMeta = {
    TISZA:  { short: 'ทิสซา (Tisza · เปแตร์ มอดยอร์)', en: 'Tisza Party (Péter Magyar)', color: '#0EA5E9' },
    FIDESZ: { short: 'ฟิเดสซ์–KDNP (วิกตอร์ ออร์บาน)', en: 'Fidesz–KDNP (Viktor Orbán)', color: '#F97316' },
    MH:     { short: 'มาตุภูมิของเรา (Mi Hazánk)', en: 'Our Homeland (MH)', color: '#16A34A' },
    DK:     { short: 'แนวร่วมประชาธิปไตย (DK)', en: 'Democratic Coalition (DK)', color: '#2563EB' },
    MKKP:   { short: 'พรรคสุนัขสองหาง (MKKP)', en: 'Two-Tailed Dog (MKKP)', color: '#94A3B8' }
  };

  const HU_COLS = ['TISZA', 'FIDESZ', 'MH', 'DK', 'MKKP'];
  const regionStats = {};
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 6) continue;
    const nm = normStr(cleanCell(lines[0].slice(1)));
    const rid = byNorm[nm];
    if (!rid) continue;
    const cands = [];
    for (let i = 0; i < HU_COLS.length; i++) {
      const pct = parseFloatSafe(cleanCell(lines[1 + i].slice(1)));
      if (pct > 0 && pct <= 100) cands.push({ code: HU_COLS[i], name: partyMeta[HU_COLS[i]].short, pct });
    }
    cands.sort((a, b) => b.pct - a.pct);
    regionStats[rid] = {
      winner: cands[0].code,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  const missingHU = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`HU matched: ${Object.keys(regionStats).length}/20, missing:`, missingHU);
  if (missingHU.length) throw new Error('Missing HU regions: ' + missingHU.join(', '));

  const dataObj = {
    code: 'hu', year: '2026', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งรัฐสภาฮังการี 2026', titleEn: '2026 Hungarian Parliamentary Election',
    dateTh: '12 เมษายน 2026 · สมัชชาแห่งชาติ 199 ที่นั่ง', dateEn: '12 April 2026 · National Assembly (199 seats)',
    systemTh: 'ระบบคู่ขนาน 199 ที่นั่ง (106 เขต FPTP + 93 บัญชีรายชื่อ · เกณฑ์ 5% · เกณฑ์ชนะ 100 / เสียง 2 ใน 3 = 133)',
    systemEn: 'Mixed parallel 199 seats (106 FPTP + 93 PR list · 5% threshold · 100 majority / 133 supermajority)',
    noteTh: 'จุดเปลี่ยนประวัติศาสตร์ยุติการครองอำนาจ 16 ปีของวิกตอร์ ออร์บาน: พรรคทิสซา (Tisza) ของ เปแตร์ มอดยอร์ ชนะถล่มทลาย 141 จาก 199 ที่นั่ง (เกิน 2 ใน 3 · ชนะ 96/106 เขต และนำทุกมณฑลรวมบูดาเปสต์ 63.9%) ขณะที่ Fidesz–KDNP ร่วงเหลือ 52 ที่นั่ง และ Mi Hazánk ได้ 6 ที่นั่ง',
    noteEn: 'Ending Viktor Orbán\'s 16-year rule, Péter Magyar\'s Tisza Party won a landslide 141/199 two-thirds supermajority (96/106 constituencies, sweeping all 19 counties + Budapest at 63.9%), while Fidesz–KDNP fell to 52 seats and Mi Hazánk won 6.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2026_Hungarian_parliamentary_election',
    sourceLabelTh: 'วิกิพีเดีย / สำนักงานการเลือกตั้งแห่งชาติฮังการี (NVI)',
    sourceLabelEn: 'Wikipedia / National Election Office of Hungary (NVI)',
    mapCredit: 'geoBoundaries (ADM1+ADM2 · 19 Counties + Budapest)',
    totalSeats: 199, majority: 100, turnout: 79.6,
    regionUnitTh: 'มณฑล/เมืองหลวง', regionUnitEn: 'Counties/Capital',
    partyMeta,
    standings: [
      { code: 'TISZA',  total: 141, pct: 53.17 },
      { code: 'FIDESZ', total: 52,  pct: 38.60 },
      { code: 'MH',     total: 6,   pct: 5.63 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/hu-2026.js — ผลเลือกตั้งรัฐสภาฮังการี 2026 (20 มณฑล/บูดาเปสต์ · 199 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['hu-2026']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/hu-2026.js'), dataOut, 'utf8');
  console.log(`HU data: 20/20 regions, 199/199 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

buildChile();
buildSweden();
buildGhana();
buildBangladesh();
buildHungary();
console.log('\nALL 5 BATCH-6 COUNTRIES BUILT & VERIFIED!');

// ค่าที่ตรวจเทียบผลทางการแล้วว่าต้องแก้ เก็บไว้ใน fix-data.js ต้องเรียกเป็นบรรทัดสุดท้ายเสมอ
require('./fix-data.js').run(['gh-2024', 'se-2026', 'hu-2026']);
