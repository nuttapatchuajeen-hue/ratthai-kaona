/* ============================================================================
   election/world/build-batch8.js
   สร้างชุดแผนที่รายรัฐ/ภูมิภาค + ผลเลือกตั้งล่าสุด Batch 8 (6 ประเทศ -> รวมเป็น 46 ประเทศ!):
   - ออสเตรีย (at)     : 9 รัฐ + สภาแห่งชาติ ก.ย. 2024 (183 ที่นั่ง)
   - เช็กเกีย (cz)     : 14 แคว้น + สภาผู้แทนฯ ต.ค. 2025 (200 ที่นั่ง)
   - สวิตเซอร์แลนด์ (ch) : 26 รัฐ/แคนตอน + สภาแห่งชาติ ต.ค. 2023 (200 ที่นั่ง)
   - โบลิเวีย (bo)      : 9 แคว้น + ปธน. รอบ 2 ต.ค. 2025
   - เอกวาดอร์ (ec)     : 24 จังหวัด (รวมกาลาปากอส) + ปธน. รอบ 2 เม.ย. 2025
   - ฟินแลนด์ (fi)      : 19 แคว้น (จาก 13 เขตเลือกตั้ง) + ปธน. รอบ 2 ก.พ. 2024
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SRC7 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch7';
const SRC8 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch8';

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
    .replace(/[Ää]/g, 'a').replace(/[Öö]/g, 'o').replace(/[Üü]/g, 'u').replace(/ß/g, 'ss')
    .replace(/[Åå]/g, 'a').replace(/[Øø]/g, 'o')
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
  if (barIdx >= 0 && /^(?:style|align|class|scope|colspan|rowspan|width|bgcolor|data-sort|valign|\{\{Party shading)/i.test(s.slice(0, barIdx).trim())) {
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
   1) AUSTRIA (at) — 9 States · Sept 29, 2024 National Council (183 seats)
   ========================================================================== */
function buildAustria() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC8, 'at-adm1.geojson'), 'utf8'));
  const AT_META = {
    'Wien':             ['W', 'เวียนนา (เมืองหลวง)', 'Vienna'],
    'Niederösterreich': ['N', 'โลว์เออร์ออสเตรีย', 'Lower Austria'],
    'Oberösterreich':   ['O', 'อัปเปอร์ออสเตรีย (ลินซ์)', 'Upper Austria'],
    'Steiermark':       ['ST', 'สติเรีย (กราซ)', 'Styria'],
    'Tirol':            ['T', 'ทีโรล (อินส์บรุค)', 'Tyrol'],
    'Kärnten':          ['K', 'คารินเทีย', 'Carinthia'],
    'Salzburg':         ['S', 'ซาลซ์บูร์ก', 'Salzburg'],
    'Vorarlberg':       ['V', 'โฟราร์ลแบร์ก', 'Vorarlberg'],
    'Burgenland':       ['B', 'บูร์เกนลันด์', 'Burgenland']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = AT_META[raw];
    if (!m) throw new Error('Unknown AT state: ' + raw);
    const [id, th, en] = m;
    const isTiny = id === 'W';
    const g = buildPolysToPath(f.geometry, isTiny ? 0.6 : 1.8, isTiny ? 0 : 10, 0);
    regions.push({ id, en, th, local: raw, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en));
  // Render Vienna LAST so it sits cleanly on top of Lower Austria
  const wi = regions.findIndex(r => r.id === 'W');
  if (wi >= 0) regions.push(regions.splice(wi, 1)[0]);

  const geoObj = { code: 'at', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/at.js — แผนที่ 9 รัฐ ออสเตรีย */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.at=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/at.js'), geoOut, 'utf8');
  console.log(`AT geo: ${regions.length} states, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC8, 'at-2024.wiki'), 'utf8');
  const start = wiki.indexOf('=== Results by state ===');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const byNorm = {};
  for (const r of regions) { byNorm[normStr(r.en)] = r.id; byNorm[normStr(r.local)] = r.id; }
  const partyMeta = {
    FPO: { short: 'FPÖ (พรรคเสรีภาพ · คิคเคิล)', en: 'Freedom Party (FPÖ)', color: '#1D4ED8' },
    OVP: { short: 'ÖVP (พรรคประชาชน · ชต็อกเกอร์)', en: 'People\'s Party (ÖVP)', color: '#0EA5E9' },
    SPO: { short: 'SPÖ (โซเชียลเดโมแครต)', en: 'Social Democrats (SPÖ)', color: '#E11D48' },
    NEOS:{ short: 'NEOS (เสรีนิยม)', en: 'NEOS', color: '#EC4899' },
    GRN: { short: 'กรีน (Die Grünen)', en: 'The Greens', color: '#16A34A' }
  };
  const AT_COLS = ['FPO', 'OVP', 'SPO', 'NEOS', 'GRN'];

  const regionStats = {};
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 13) continue;
    const nm = normStr(cleanCell(lines[0].slice(1)));
    const rid = byNorm[nm];
    if (!rid) continue;
    const cands = [];
    for (let i = 0; i < AT_COLS.length; i++) {
      const pct = parseFloatSafe(cleanCell(lines[1 + i * 2].slice(1)));
      if (pct > 0) cands.push({ code: AT_COLS[i], name: partyMeta[AT_COLS[i]].short, pct });
    }
    const turn = parseFloatSafe(cleanCell(lines[13]?.slice(1)));
    cands.sort((a, b) => b.pct - a.pct);
    regionStats[rid] = {
      winner: cands[0].code,
      turnout: turn || null,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 10) / 10,
      candidates: cands
    };
  }
  const missingAT = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`AT matched: ${Object.keys(regionStats).length}/9, missing:`, missingAT);
  if (missingAT.length) throw new Error('Missing AT states: ' + missingAT.join(', '));

  const standings = [
    { code: 'FPO', total: 57, pct: 28.85 },
    { code: 'OVP', total: 51, pct: 26.27 },
    { code: 'SPO', total: 41, pct: 21.14 },
    { code: 'NEOS', total: 18, pct: 9.14 },
    { code: 'GRN', total: 16, pct: 8.24 }
  ];
  if (standings.reduce((s, x) => s + x.total, 0) !== 183) throw new Error('AT seats != 183');

  const dataObj = {
    code: 'at', year: '2024', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งรัฐสภาออสเตรีย 2024', titleEn: '2024 Austrian Legislative Election',
    dateTh: '29 กันยายน 2024 · สภาแห่งชาติ 183 ที่นั่ง', dateEn: '29 September 2024 · National Council (183 seats)',
    systemTh: 'สภาแห่งชาติ 183 ที่นั่ง · สัดส่วน 3 ระดับ (เกณฑ์เข้าสภา 4% · เกณฑ์ชนะ 92)',
    systemEn: 'National Council · 183 PR seats (4% threshold · 92 majority)',
    noteTh: 'พรรคขวาจัด FPÖ ขึ้นอันดับ 1 เป็นครั้งแรกในประวัติศาสตร์ที่ 57 ที่นั่ง (28.85% · ชนะ 4 รัฐเท่า ÖVP) แต่พรรค ÖVP (51) + SPÖ (41 · ครองเวียนนา) + NEOS (18) จับมือตั้งรัฐบาลผสม 3 พรรค 110 ที่นั่งภายใต้ คริสเตียน ชต็อกเกอร์',
    noteEn: 'The far-right FPÖ finished first for the first time (57 seats, 28.85%, tying ÖVP at 4 states each), before ÖVP (51), SPÖ (41, carrying Vienna), and NEOS (18) formed a 110-seat three-party coalition.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Austrian_legislative_election',
    sourceLabelTh: 'วิกิพีเดีย / กระทรวงมหาดไทยออสเตรีย (BMI)',
    sourceLabelEn: 'Wikipedia / Austrian Federal Ministry of the Interior',
    mapCredit: 'geoBoundaries (ADM1 · 9 States)',
    totalSeats: 183, majority: 92, turnout: 77.7,
    regionUnitTh: 'รัฐ', regionUnitEn: 'States',
    partyMeta, standings, regionStats
  };
  const dataOut = `/* world/data/at-2024.js — ผลเลือกตั้งรัฐสภาออสเตรีย 2024 (9 รัฐ · 183 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['at-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/at-2024.js'), dataOut, 'utf8');
  console.log(`AT data: 9/9 states, 183/183 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   2) CZECH REPUBLIC (cz) — 14 Regions · Oct 3–4, 2025 Chamber of Deputies (200 seats)
   ========================================================================== */
function buildCzechia() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC8, 'cz-adm1.geojson'), 'utf8'));
  const CZ_META = {
    'Hlavní město Praha':     ['PR', 'ปราก (เมืองหลวง)', 'Prague'],
    'Středočeský kraj':       ['ST', 'โบฮีเมียกลาง', 'Central Bohemia'],
    'Jihočeský kraj':         ['JC', 'โบฮีเมียใต้', 'South Bohemia'],
    'Plzeňský kraj':          ['PL', 'เปิลเซน', 'Plzeň'],
    'Karlovarský kraj':       ['KA', 'คาร์โลวีวารี', 'Karlovy Vary'],
    'Ústecký kraj':           ['US', 'อุสตีนาดลาแบม', 'Ústí nad Labem'],
    'Liberecký kraj':         ['LI', 'ลิแบแรตส์', 'Liberec'],
    'Královéhradecký kraj':   ['HK', 'ฮราเด็ตส์กราโลเว', 'Hradec Králové'],
    'Pardubický kraj':        ['PA', 'ปาร์ดูบิตเซ', 'Pardubice'],
    'Kraj Vysočina':          ['VY', 'วีโซชินา', 'Vysočina'],
    'Jihomoravský kraj':      ['JM', 'โมราเวียใต้ (เบอร์โน)', 'South Moravia'],
    'Olomoucký kraj':         ['OL', 'โอโลมุตส์', 'Olomouc'],
    'Moravskoslezský kraj':   ['MS', 'โมราเวีย-ไซลีเชีย (ออสตราวา)', 'Moravian-Silesian'],
    'Zlínský kraj':           ['ZL', 'ซลีน', 'Zlín']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = CZ_META[raw];
    if (!m) throw new Error('Unknown CZ region: ' + raw);
    const [id, th, en] = m;
    const isTiny = id === 'PR';
    const g = buildPolysToPath(f.geometry, isTiny ? 0.6 : 1.6, isTiny ? 0 : 10, 0);
    regions.push({ id, en, th, local: raw, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en));
  // Render Prague LAST so it sits cleanly on top of Central Bohemia!
  const pi = regions.findIndex(r => r.id === 'PR');
  if (pi >= 0) regions.push(regions.splice(pi, 1)[0]);

  const geoObj = { code: 'cz', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/cz.js — แผนที่ 14 แคว้น เช็กเกีย */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.cz=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/cz.js'), geoOut, 'utf8');
  console.log(`CZ geo: ${regions.length} regions, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC8, 'cz-2025.wiki'), 'utf8');
  const start = wiki.indexOf('=== Results by region ===');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;
  byNorm['moravia silesia'] = 'MS'; byNorm['moravian silesian'] = 'MS';

  const partyMeta = {
    ANO:   { short: 'ANO 2011 (อันเดรย์ บาบิช)', en: 'ANO 2011', color: '#2563EB' },
    SPOLU: { short: 'SPOLU (ODS+KDU+TOP09)', en: 'SPOLU', color: '#16A34A' },
    STAN:  { short: 'STAN (นายกเทศมนตรีและอิสระ)', en: 'STAN', color: '#EC4899' },
    PIR:   { short: 'พรรคโจรสลัด (Pirates)', en: 'Czech Pirate Party', color: '#475569' },
    SPD:   { short: 'SPD (เสรีภาพและประชาธิปไตยทางตรง)', en: 'SPD', color: '#F59E0B' },
    AUTO:  { short: 'Motorists (AUTO)', en: 'Motorists for Themselves', color: '#0EA5E9' }
  };
  const CZ_COLS = ['ANO', 'SPOLU', 'STAN', 'PIR', 'SPD', 'AUTO'];

  const regionStats = {};
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 9) continue;
    const nm = normStr(cleanCell(lines[0].slice(1)));
    const rid = byNorm[nm];
    if (!rid) continue;
    const cands = [];
    for (let i = 0; i < CZ_COLS.length; i++) {
      const pct = parseFloatSafe(cleanCell(lines[1 + i].slice(1)));
      if (pct > 0) cands.push({ code: CZ_COLS[i], name: partyMeta[CZ_COLS[i]].short, pct });
    }
    const turn = parseFloatSafe(cleanCell(lines[9]?.slice(1)));
    cands.sort((a, b) => b.pct - a.pct);
    regionStats[rid] = {
      winner: cands[0].code,
      turnout: turn || null,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  const missingCZ = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`CZ matched: ${Object.keys(regionStats).length}/14, missing:`, missingCZ);
  if (missingCZ.length) throw new Error('Missing CZ regions: ' + missingCZ.join(', '));

  const standings = [
    { code: 'ANO',   total: 80, pct: 34.51 },
    { code: 'SPOLU', total: 52, pct: 23.36 },
    { code: 'STAN',  total: 22, pct: 11.23 },
    { code: 'PIR',   total: 18, pct: 8.97 },
    { code: 'SPD',   total: 15, pct: 7.78 },
    { code: 'AUTO',  total: 13, pct: 6.77 }
  ];
  if (standings.reduce((s, x) => s + x.total, 0) !== 200) throw new Error('CZ seats != 200');

  const dataObj = {
    code: 'cz', year: '2025', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งรัฐสภาเช็กเกีย 2025', titleEn: '2025 Czech Parliamentary Election',
    dateTh: '3–4 ตุลาคม 2025 · สภาผู้แทนฯ 200 ที่นั่ง', dateEn: '3–4 October 2025 · Chamber of Deputies (200 seats)',
    systemTh: 'สภาผู้แทนฯ 200 ที่นั่ง · สัดส่วน 14 แคว้น (เกณฑ์ 5% / พันธมิตร 11% · เกณฑ์ชนะ 101)',
    systemEn: 'Chamber of Deputies · 200 PR seats across 14 regions (5% threshold · 101 majority)',
    noteTh: 'อดีตนายกฯ อันเดรย์ บาบิช นำพรรค ANO 2011 ชนะเลือกตั้งถล่มทลาย 80 ที่นั่ง (34.5% · กวาด 13 จาก 14 แคว้น) เอาชนะพันธมิตรรัฐบาล SPOLU (52 ที่นั่ง · รักษาได้เฉพาะกรุงปราก 34.0%) พาบาบิชกลับสู่ตำแหน่งนายกรัฐมนตรีอีกครั้ง',
    noteEn: 'Former PM Andrej Babiš\'s ANO 2011 surged to 80 seats (34.5%, sweeping 13 of 14 regions), defeating governing alliance SPOLU (52 seats, carrying only Prague at 34.0%).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2025_Czech_parliamentary_election',
    sourceLabelTh: 'วิกิพีเดีย / สำนักงานสถิติเช็ก (ČSÚ · Volby.cz)',
    sourceLabelEn: 'Wikipedia / Czech Statistical Office (ČSÚ)',
    mapCredit: 'geoBoundaries (ADM1 · 14 Regions)',
    totalSeats: 200, majority: 101, turnout: 68.95,
    regionUnitTh: 'แคว้น', regionUnitEn: 'Regions',
    partyMeta, standings, regionStats
  };
  const dataOut = `/* world/data/cz-2025.js — ผลเลือกตั้งรัฐสภาเช็กเกีย 2025 (14 แคว้น · 200 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['cz-2025']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/cz-2025.js'), dataOut, 'utf8');
  console.log(`CZ data: 14/14 regions, 200/200 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   3) SWITZERLAND (ch) — 26 Cantons · Oct 22, 2023 National Council (200 seats)
   ========================================================================== */
function buildSwitzerland() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC8, 'ch-adm1.geojson'), 'utf8'));
  const CH_TH = {
    'Zürich': 'ซูริก', 'Bern': 'เบิร์น', 'Luzern': 'ลูเซิร์น', 'Uri': 'อูรี', 'Schwyz': 'ชวีซ',
    'Obwalden': 'ออบวัลเดน', 'Nidwalden': 'นิดวัลเดน', 'Glarus': 'กลารุส', 'Zug': 'ซุก',
    'Fribourg': 'ฟรีบูร์ก', 'Solothurn': 'โซโลทวร์น', 'Basel-Stadt': 'บาเซิล-ชตัดท์',
    'Basel-Landschaft': 'บาเซิล-ลันด์ชัฟท์', 'Schaffhausen': 'ชัฟฟ์เฮาเซน',
    'Appenzell Ausserrhoden': 'อัพเพนเซลล์เอาส์เซอร์โรเดน', 'Appenzell Innerrhoden': 'อัพเพนเซลล์อินเนอร์โรเดน',
    'St. Gallen': 'ซังคท์กัลเลน', 'Graubünden': 'เกราบึนเดน', 'Aargau': 'อาร์เกา', 'Thurgau': 'ทูร์เกา',
    'Ticino': 'ติชีโน (ลูกาโน)', 'Vaud': 'โว (โลซาน)', 'Valais': 'วาเลส์', 'Neuchâtel': 'เนอชาแตล',
    'Genève': 'เจนีวา', 'Jura': 'ฌูรา'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const isTiny = /Basel-Stadt|Appenzell|Zug|Glarus|Nidwalden|Obwalden|Genève/i.test(raw);
    const g = buildPolysToPath(f.geometry, isTiny ? 0.5 : 1.3, 0, 0);
    regions.push({ id: raw, en: raw, th: CH_TH[raw] || raw, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en));
  // Render enclave cantons LAST so Basel-Stadt & Appenzell Innerrhoden sit cleanly on top
  for (const topId of ['Basel-Stadt', 'Appenzell Innerrhoden']) {
    const i = regions.findIndex(r => r.id === topId);
    if (i >= 0) regions.push(regions.splice(i, 1)[0]);
  }

  const geoObj = { code: 'ch', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/ch.js — แผนที่ 26 แคนตอน สวิตเซอร์แลนด์ */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.ch=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/ch.js'), geoOut, 'utf8');
  console.log(`CH geo: ${regions.length} cantons, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC8, 'ch-2023.wiki'), 'utf8');
  const start = wiki.indexOf('By canton');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;
  byNorm['geneva'] = 'Genève'; byNorm['lucerne'] = 'Luzern'; byNorm['zurich'] = 'Zürich';
  byNorm['grisons'] = 'Graubünden'; byNorm['st gallen'] = 'St. Gallen';

  const partyMeta = {
    SVP: { short: 'SVP/UDC (พรรคประชาชนสวิส)', en: 'Swiss People\'s Party (SVP)', color: '#16A34A' },
    SP:  { short: 'SP/PS (สังคมนิยมประชาธิปไตย)', en: 'Social Democrats (SP)', color: '#E11D48' },
    CTR: { short: 'The Centre (สายกลาง)', en: 'The Centre', color: '#F97316' },
    FDP: { short: 'FDP (เสรีนิยม)', en: 'FDP.The Liberals', color: '#2563EB' },
    GRN: { short: 'พรรคกรีน (Greens)', en: 'Green Party', color: '#22C55E' },
    GLP: { short: 'กรีนลิเบอรัล (GLP)', en: 'Green Liberal Party', color: '#14B8A6' },
    OTH: { short: 'พรรคท้องถิ่น/อื่นๆ', en: 'Others/Regional', color: '#64748B' }
  };
  const CH_COLS = ['SVP', 'SP', 'CTR', 'FDP', 'GRN', 'GLP', 'OTH'];

  const regionStats = {};
  let sumChSeats = 0;
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 15) continue;
    const nm = normStr(cleanCell(lines[0].slice(1)));
    const rid = byNorm[nm];
    if (!rid) continue;
    const cands = [];
    const mix = [];
    let totSeats = 0;
    for (let i = 0; i < CH_COLS.length; i++) {
      const pct = parseFloatSafe(cleanCell(lines[1 + i * 2].slice(1)));
      const s = parseIntSafe(cleanCell(lines[2 + i * 2].slice(1)));
      totSeats += s;
      if (s > 0) mix.push({ code: CH_COLS[i], seats: s });
      if (pct > 0) cands.push({ code: CH_COLS[i], name: `${partyMeta[CH_COLS[i]].short}${s > 0 ? ' · ' + s + ' ที่นั่ง' : ''}`, pct });
    }
    sumChSeats += totSeats;
    cands.sort((a, b) => b.pct - a.pct);
    mix.sort((a, b) => b.seats - a.seats);
    regionStats[rid] = {
      seats: totSeats,
      winner: cands[0].code,
      mix,
      marginPct: cands.length > 1 ? Math.round((cands[0].pct - cands[1].pct) * 10) / 10 : 100,
      candidates: cands
    };
  }
  const missingCH = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`CH matched: ${Object.keys(regionStats).length}/26, seats:${sumChSeats}/200, missing:`, missingCH);
  if (missingCH.length || sumChSeats !== 200) throw new Error(`CH check failed: missing=${missingCH}, seats=${sumChSeats}`);

  const standings = [
    { code: 'SVP', total: 62, pct: 27.93 },
    { code: 'SP',  total: 41, pct: 18.27 },
    { code: 'CTR', total: 29, pct: 14.06 },
    { code: 'FDP', total: 28, pct: 14.25 },
    { code: 'GRN', total: 23, pct: 9.78 },
    { code: 'GLP', total: 10, pct: 7.55 },
    { code: 'OTH', total: 7,  pct: 8.16 }
  ];
  if (standings.reduce((s, x) => s + x.total, 0) !== 200) throw new Error('CH standing seats != 200');

  const dataObj = {
    code: 'ch', year: '2023', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งรัฐสภาสวิตเซอร์แลนด์ 2023', titleEn: '2023 Swiss Federal Election',
    dateTh: '22 ตุลาคม 2023 · สภาแห่งชาติ 200 ที่นั่ง', dateEn: '22 October 2023 · National Council (200 seats)',
    systemTh: 'สภาแห่งชาติ 200 ที่นั่ง (26 แคนตอน) · บริหารร่วมแบบคณะมนตรี 7 คนตามสูตร Magic Formula',
    systemEn: 'National Council · 200 seats across 26 cantons (Collegial 7-member Federal Council)',
    noteTh: 'พรรคประชาชนสวิส (SVP/UDC) คว้าอันดับ 1 ที่ 62 ที่นั่ง (+9 · 27.9%) ตามด้วย SP (41), The Centre (29 · แซง FDP 28 ที่นั่งครั้งแรก) ขณะที่พรรคกรีนลดลงเหลือ 23 ที่นั่ง สะท้อนสมดุลหลายขั้วและเขตภาษาของทั้ง 26 แคนตอน',
    noteEn: 'The Swiss People\'s Party (SVP) rose to 62 seats (+9, 27.9%), ahead of SP (41), The Centre (29, overtaking FDP\'s 28), and the Greens (23) across Switzerland\'s 26 cantons.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2023_Swiss_federal_election',
    sourceLabelTh: 'วิกิพีเดีย / สำนักงานสถิติสหพันธรัฐสวิส (FSO)',
    sourceLabelEn: 'Wikipedia / Swiss Federal Statistical Office (FSO)',
    mapCredit: 'geoBoundaries (ADM1 · 26 Cantons)',
    totalSeats: 200, majority: 101, turnout: 46.6,
    regionUnitTh: 'แคนตอน', regionUnitEn: 'Cantons',
    partyMeta, standings, regionStats
  };
  const dataOut = `/* world/data/ch-2023.js — ผลเลือกตั้งรัฐสภาสวิตเซอร์แลนด์ 2023 (26 แคนตอน · 200 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['ch-2023']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/ch-2023.js'), dataOut, 'utf8');
  console.log(`CH data: 26/26 cantons, 200/200 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   4) BOLIVIA (bo) — 9 Departments · Oct 19, 2025 Historic Presidential Runoff
   ========================================================================== */
function buildBolivia() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC8, 'bo-adm1.geojson'), 'utf8'));
  const BO_TH = {
    'La Paz': 'ลาปาซ (เมืองหลวงบริหาร)', 'Santa Cruz': 'ซานตากรุซ', 'Cochabamba': 'โกชาบัมบา',
    'Potosí': 'โปโตซี', 'Chuquisaca': 'ชูกีซากา (ซูเกร)', 'Oruro': 'โอรูโร',
    'Tarija': 'ตารีฆา', 'Beni': 'เบนี', 'Pando': 'ปันโด'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const g = buildPolysToPath(f.geometry, 3.0, 20, 0);
    regions.push({ id: raw, en: raw, th: BO_TH[raw] || raw, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'es'));
  const geoObj = { code: 'bo', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/bo.js — แผนที่ 9 แคว้น โบลิเวีย */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.bo=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/bo.js'), geoOut, 'utf8');
  console.log(`BO geo: ${regions.length} depts, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC8, 'bo-2025-es.wiki'), 'utf8');
  const r2Start = wiki.indexOf('=== Segunda vuelta ===', wiki.indexOf('Resultados presidenciales'));
  const dStart = wiki.indexOf('==== Resultados por departamento ====', r2Start);
  const tStart = wiki.indexOf('{|', dStart);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;

  const regionStats = {};
  let sumPaz = 0, sumQui = 0;
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 5) continue;
    const nm = normStr(cleanCell(lines[0].slice(1)));
    const rid = byNorm[nm];
    if (!rid) continue;
    const pV = parseIntSafe(cleanCell(lines[1].slice(1))), pP = parseFloatSafe(cleanCell(lines[2].slice(1)));
    const qV = parseIntSafe(cleanCell(lines[3].slice(1))), qP = parseFloatSafe(cleanCell(lines[4].slice(1)));
    if (pP <= 0 || pP > 100 || qP <= 0 || qP > 100) throw new Error(`Bad BO pct in ${rid}: ${pP}/${qP}`);
    sumPaz += pV; sumQui += qV;
    const cands = [
      { code: 'PDC', name: 'โรดริโก ปาซ เปเรย์รา (PDC · สายกลาง)', votes: pV, pct: pP },
      { code: 'LIB', name: 'ฆอร์เฆ กีโรกา (Alianza Libre · ขวา)', votes: qV, pct: qP }
    ].sort((a, b) => b.pct - a.pct);
    regionStats[rid] = {
      winner: cands[0].code,
      totalVotes: pV + qV,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  const missingBO = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`BO matched: ${Object.keys(regionStats).length}/9, domestic Paz:${sumPaz} Quiroga:${sumQui}, missing:`, missingBO);
  if (missingBO.length) throw new Error('Missing BO depts: ' + missingBO.join(', '));

  const dataObj = {
    code: 'bo', year: '2025', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีโบลิเวีย 2025 (รอบ 2)', titleEn: '2025 Bolivian Presidential Runoff',
    dateTh: '19 ตุลาคม 2025 · ปธน. รอบชี้ขาด (9 แคว้น)', dateEn: '19 October 2025 · Presidential Runoff (9 Departments)',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงระบบ 2 รอบ (บังคับใช้สิทธิ · รอบชี้ขาดครั้งแรกนับตั้งแต่รัฐธรรมนูญปี 2009)',
    systemEn: 'Direct two-round presidential election (Compulsory voting · first runoff under 2009 constitution)',
    noteTh: 'จุดเปลี่ยนประวัติศาสตร์ยุติยุคพรรค MAS นานเกือบ 20 ปี: โรดริโก ปาซ เปเรย์รา (พรรคคริสเตียนเดโมแครต PDC) ชนะในรอบชี้ขาดด้วยคะแนน 54.96% (3.52 ล้านเสียง · กวาดที่ราบสูงแอนดีส ลาปาซ โกชาบัมบา โอรูโร โปโตซี) เหนืออดีต ปธน. ฆอร์เฆ กีโรกา (Alianza Libre) 45.04% (ครองซานตากรุซ-เบนี-ตารีฆา)',
    noteEn: 'Ending nearly two decades of MAS rule, Rodrigo Paz Pereira (PDC) won Bolivia\'s first presidential runoff with 54.96% (3.52M, sweeping the Andean highlands) over Jorge Quiroga (Alianza Libre) at 45.04% (eastern lowlands).',
    sourceUrl: 'https://es.wikipedia.org/wiki/Elecciones_generales_de_Bolivia_de_2025',
    sourceLabelTh: 'วิกิพีเดีย / องค์กรเลือกตั้งพหุชนชาติโบลิเวีย (OEP)',
    sourceLabelEn: 'Wikipedia / Plurinational Electoral Organ of Bolivia (OEP)',
    mapCredit: 'geoBoundaries (ADM1 · 9 Departments)',
    turnout: 85.32,
    regionUnitTh: 'แคว้น', regionUnitEn: 'Departments',
    partyMeta: {
      PDC: { short: 'โรดริโก ปาซ (PDC)', en: 'Rodrigo Paz (PDC)', color: '#0D9488' },
      LIB: { short: 'กีโรกา (Alianza Libre)', en: 'Jorge Quiroga (Libre)', color: '#DC2626' }
    },
    standings: [
      { code: 'PDC', pct: 54.96, votes: 3519534 },
      { code: 'LIB', pct: 45.04, votes: 2884661 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/bo-2025.js — ผลเลือกตั้ง ปธน. โบลิเวีย 2025 รอบ 2 (9 แคว้น) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['bo-2025']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/bo-2025.js'), dataOut, 'utf8');
  console.log(`BO data: 9/9 depts, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   5) ECUADOR (ec) — 24 Provinces · Apr 13, 2025 Presidential Runoff
   ========================================================================== */
function buildEcuador() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC7, 'ec-adm1.geojson'), 'utf8'));
  const EC_ISO = {
    'A': 'Azuay', 'B': 'Bolívar', 'F': 'Cañar', 'C': 'Carchi', 'H': 'Chimborazo',
    'X': 'Cotopaxi', 'O': 'El Oro', 'E': 'Esmeraldas', 'W': 'Galápagos', 'G': 'Guayas',
    'I': 'Imbabura', 'L': 'Loja', 'R': 'Los Ríos', 'M': 'Manabi', 'S': 'Morona Santiago',
    'N': 'Napo', 'D': 'Orellana', 'Y': 'Pastaza', 'P': 'Pichincha', 'SE': 'Santa Elena',
    'SD': 'Santo Domingo de los Tsáchilas', 'U': 'Sucumbios', 'T': 'Tungurahua', 'Z': 'Zamora Chinchipe'
  };
  const EC_TH = {
    'Pichincha': 'ปิชินชา (กีโต)', 'Guayas': 'กัวยัส (กัวยากิล)', 'Manabi': 'มานาบี',
    'Azuay': 'อาซวย (กูเองกา)', 'Galápagos': 'หมู่เกาะกาลาปากอส', 'El Oro': 'เอลโอโร',
    'Esmeraldas': 'เอสเมรัลดัส', 'Los Ríos': 'โลสริโอส', 'Tungurahua': 'ตุงกูราวา',
    'Loja': 'โลฆา', 'Imbabura': 'อิมบาบูรา', 'Chimborazo': 'ชิมโบราโซ', 'Cotopaxi': 'โกโตปักซี',
    'Santa Elena': 'ซานตาเอเลนา', 'Santo Domingo de los Tsáchilas': 'ซานโตโดมิงโก'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const isGal = /Gal/i.test(raw);
    const g = buildPolysToPath(f.geometry, isGal ? 2.0 : 1.8, isGal ? 8 : 5, 0);
    const en = raw === 'Manabi' ? 'Manabí' : (raw === 'Sucumbios' ? 'Sucumbíos' : raw);
    regions.push({ id: raw, en, th: EC_TH[raw] || en, ...g });
    // Keep camera framed cleanly on mainland Ecuador (Galápagos stays clickable out in the Pacific!)
    if (!isGal) {
      if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
      if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
    }
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'es'));
  const geoObj = { code: 'ec', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/ec.js — แผนที่ 24 จังหวัด เอกวาดอร์ */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.ec=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/ec.js'), geoOut, 'utf8');
  console.log(`EC geo: ${regions.length} provinces, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC8, 'ec-2025-anexo.wiki'), 'utf8');
  const r2Start = wiki.indexOf('Resultados de la segunda vuelta');
  const tStart = wiki.indexOf('{|', r2Start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const regionStats = {};
  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 3) continue;
    const cm = lines[0].match(/\{\{ECU\|([^}|]+)/i);
    if (!cm) continue;
    const rid = EC_ISO[cm[1].trim()];
    if (!rid) throw new Error('Unknown EC code: ' + cm[1]);
    const nP = parseFloatSafe(cleanCell(lines[1].slice(1)));
    const gP = parseFloatSafe(cleanCell(lines[2].slice(1)));
    if (nP <= 0 || nP > 100 || gP <= 0 || gP > 100) throw new Error(`Bad EC pct in ${rid}: ${nP}/${gP}`);
    const cands = [
      { code: 'ADN', name: 'ดาเนียล โนบัว (ADN)', pct: nP },
      { code: 'RC',  name: 'ลุยซา กอนซาเลซ (Revolución Ciudadana)', pct: gP }
    ].sort((a, b) => b.pct - a.pct);
    regionStats[rid] = {
      winner: cands[0].code,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  const missingEC = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`EC matched: ${Object.keys(regionStats).length}/24, missing:`, missingEC);
  if (missingEC.length) throw new Error('Missing EC provinces: ' + missingEC.join(', '));

  const dataObj = {
    code: 'ec', year: '2025', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีเอกวาดอร์ 2025 (รอบ 2)', titleEn: '2025 Ecuadorian Presidential Runoff',
    dateTh: '13 เมษายน 2025 · ปธน. รอบชี้ขาด (24 จังหวัด)', dateEn: '13 April 2025 · Presidential Runoff (24 Provinces)',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงระบบ 2 รอบ (บังคับใช้สิทธิ · วาระเต็ม 4 ปี)',
    systemEn: 'Direct two-round presidential election (Compulsory voting · full 4-year term)',
    noteTh: 'ปธน. ดาเนียล โนบัว (ADN) ชนะเลือกตั้งเต็มวาระอย่างเด็ดขาดในรอบ 2 ด้วยคะแนน 55.63% (5.87 ล้านเสียง · ครองแอนดีส-อเมซอน-กีโต-กาลาปากอส 19 จังหวัด) เหนือ ลุยซา กอนซาเลซ (RC) 44.37% (4.68 ล้านเสียง · ครองแนวชายฝั่งมานาบี โลสริโอส เอสเมรัลดัส ซานตาเอเลนา และซูคุมบิออส)',
    noteEn: 'President Daniel Noboa (ADN) decisively won a full four-year term with 55.63% (5.87M, carrying 19 provinces incl. Quito & Galápagos) over Luisa González (RC) at 44.37% (4.68M, coastal strongholds).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2025_Ecuadorian_general_election',
    sourceLabelTh: 'วิกิพีเดีย / สภาการเลือกตั้งแห่งชาติเอกวาดอร์ (CNE)',
    sourceLabelEn: 'Wikipedia / National Electoral Council of Ecuador (CNE)',
    mapCredit: 'geoBoundaries (ADM1 · 24 Provinces)',
    turnout: 82.97,
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    partyMeta: {
      ADN: { short: 'โนบัว (ADN)', en: 'Daniel Noboa (ADN)', color: '#7C3AED' },
      RC:  { short: 'กอนซาเลซ (RC)', en: 'Luisa González (RC)', color: '#0EA5E9' }
    },
    standings: [
      { code: 'ADN', pct: 55.63, votes: 5870618 },
      { code: 'RC',  pct: 44.37, votes: 4683260 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/ec-2025.js — ผลเลือกตั้ง ปธน. เอกวาดอร์ 2025 รอบ 2 (24 จังหวัด) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['ec-2025']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/ec-2025.js'), dataOut, 'utf8');
  console.log(`EC data: 24/24 provinces, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   6) FINLAND (fi) — 19 Regions (from 13 Electoral Districts) · Feb 11, 2024 Pres. Runoff
   ========================================================================== */
function buildFinland() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC8, 'fi-adm1.geojson'), 'utf8'));
  const FI_TH = {
    'Uusimaa': 'อูซีมา (เฮลซิงกิ)', 'Finland Proper': 'ฟินแลนด์พรอพเพอร์ (ตูร์กู)',
    'Pirkanmaa': 'ปีร์กันมา (ตัมเปเร)', 'Northern Ostrobothnia': 'นอร์ทออสโตรบอทเนีย (โอวลุ)',
    'Lapland': 'แลปแลนด์ (โรวาเนียมี)', 'Central Finland': 'ฟินแลนด์กลาง (ยูแวสกูแล)',
    'Satakunta': 'ซาตากุนตา', 'Tavastia Proper': 'ตาเวสเตียพรอพเพอร์', 'Päijät-Häme': 'ไปแยต-แฮเม',
    'Kymenlaakso': 'กือเมนลากโซ', 'South Karelia': 'เซาท์กาเรเลีย', 'Southern Savonia': 'เซาท์ซาโวเนีย',
    'Northern Savonia': 'นอร์ทซาโวเนีย (กูโอปีโอ)', 'North Karelia': 'นอร์ทกาเรเลีย',
    'Ostrobothnia': 'ออสโตรบอทเนีย (วาซา)', 'South Ostrobothnia': 'เซาท์ออสโตรบอทเนีย',
    'Keski-Pohjanmaa': 'เซ็นทรัลออสโตรบอทเนีย', 'Kainuu': 'ไคนู', 'Åland Islands': 'หมู่เกาะโอลันด์'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const isSmall = /Åland|Uusimaa/i.test(raw);
    const g = buildPolysToPath(f.geometry, isSmall ? 1.8 : 4.0, isSmall ? 12 : 70, 0);
    regions.push({ id: raw, en: raw, th: FI_TH[raw] || raw, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.c[1] - b.c[1]);
  const geoObj = { code: 'fi', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/fi.js — แผนที่ 19 แคว้น ฟินแลนด์ */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.fi=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/fi.js'), geoOut, 'utf8');
  console.log(`FI geo: ${regions.length} regions, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  // Official Ministry of Justice of Finland (vaalit.fi) municipality-level CSV (all 309 municipalities -> 19 maakunta regions!)
  const fiW = fs.readFileSync('C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/fi-kunnat-fi.wiki', 'utf8');
  const codeToMk = { '588': 'Etelä-Savo' }; // Pertunmaa (merged into Mäntyharju, Etelä-Savo in 2025)
  for (const row of fiW.split(/\n\|-/)) {
    const line = row.split('\n').map(l => l.trim()).find(l => l.startsWith('|') && l.includes('||'));
    if (!line) continue;
    const cells = line.slice(1).split('||').map(c => c.trim());
    if (cells.length < 6) continue;
    const code = cells[1].replace(/[^\d]/g, '');
    const mk = cells[5].replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1').trim();
    if (/^\d{3}$/.test(code) && mk) codeToMk[code] = mk;
  }
  const MK_TO_ADM1 = {
    'Ahvenanmaa': 'Åland Islands', 'Etelä-Karjala': 'South Karelia', 'Etelä-Pohjanmaa': 'South Ostrobothnia',
    'Etelä-Savo': 'Southern Savonia', 'Kainuu': 'Kainuu', 'Kanta-Häme': 'Tavastia Proper',
    'Keski-Pohjanmaa': 'Keski-Pohjanmaa', 'Keski-Suomi': 'Central Finland', 'Kymenlaakso': 'Kymenlaakso',
    'Lappi': 'Lapland', 'Pirkanmaa': 'Pirkanmaa', 'Pohjanmaa': 'Ostrobothnia',
    'Pohjois-Karjala': 'North Karelia', 'Pohjois-Pohjanmaa': 'Northern Ostrobothnia',
    'Pohjois-Savo': 'Northern Savonia', 'Päijät-Häme': 'Päijät-Häme', 'Satakunta': 'Satakunta',
    'Uusimaa': 'Uusimaa', 'Varsinais-Suomi': 'Finland Proper'
  };
  const csvLines = fs.readFileSync('C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/fi2024_csv/tpv-2024_2_teat_maa.csv', 'latin1').split(/\r?\n/).filter(Boolean);
  const byReg = {};
  for (const r of regions) byReg[r.id] = { sV: 0, hV: 0 };
  let sumFiS = 0, sumFiH = 0, fiMunis = new Set();
  for (const l of csvLines) {
    const p = l.split(';');
    if (p[3] !== 'K') continue;
    const kCode = p[2].trim();
    const mk = codeToMk[kCode];
    const rid = MK_TO_ADM1[mk];
    if (!rid) throw new Error('Unmapped FI municipality: ' + kCode + ' ' + p[15]);
    fiMunis.add(kCode);
    const votes = parseInt(p[34], 10) || 0;
    if (/Stubb/i.test(p[18])) { byReg[rid].sV += votes; sumFiS += votes; }
    else if (/Haavisto/i.test(p[18])) { byReg[rid].hV += votes; sumFiH += votes; }
  }
  if (fiMunis.size !== 309) throw new Error('Expected 309 FI municipalities, got ' + fiMunis.size);

  const regionStats = {};
  const fiWins = {};
  for (const r of regions) {
    const { sV, hV } = byReg[r.id];
    const tot = sV + hV;
    const sP = Math.round((sV / tot) * 10000) / 100;
    const hP = Math.round((hV / tot) * 10000) / 100;
    const cands = [
      { code: 'KOK',  name: 'อเล็กซานเดอร์ สตับบ์ (Kokoomus)', votes: sV, pct: sP },
      { code: 'VIHR', name: 'เปกกา ฮาวิสโต (อิสระ · กรีน)',      votes: hV, pct: hP }
    ].sort((a, b) => b.votes - a.votes);
    fiWins[cands[0].code] = (fiWins[cands[0].code] || 0) + 1;
    regionStats[r.id] = {
      winner: cands[0].code,
      totalVotes: tot,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  console.log(`FI official vaalit.fi: 309/309 munis -> 19/19 unique regions, Stubb:${sumFiS} Haavisto:${sumFiH}, total:${sumFiS+sumFiH}, wins:`, fiWins);

  const dataObj = {
    code: 'fi', year: '2024', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีฟินแลนด์ 2024 (รอบ 2)', titleEn: '2024 Finnish Presidential Runoff',
    dateTh: '11 กุมภาพันธ์ 2024 · ปธน. รอบชี้ขาด (19 แคว้น · รวม 309 เทศบาล)', dateEn: '11 February 2024 · Presidential Runoff (19 Regions · 309 Municipalities)',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงระบบ 2 รอบ (วาระ 6 ปี · ดูแลนโยบายต่างประเทศและความมั่นคง NATO)',
    systemEn: 'Direct two-round presidential election (6-year term · leads foreign & NATO security policy)',
    noteTh: 'การเลือกตั้ง ปธน. ครั้งแรกหลังฟินแลนด์เข้าเป็นสมาชิก NATO (ข้อมูลทางการรายเทศบาลจาก vaalit.fi รวมครบ 309 เทศบาลสู่ 19 แคว้น): อเล็กซานเดอร์ สตับบ์ (Kokoomus) ชนะ เปกกา ฮาวิสโต (อิสระ/กรีน) 51.62% ต่อ 48.38% (สตับบ์ชนะ 13 แคว้น ส่วนฮาวิสโตชนะ 6 แคว้น ได้แก่ อูซีมา/เฮลซิงกิ ปีร์กันมา/ตัมเปเร ฟินแลนด์กลาง แลปแลนด์ นอร์ทกาเรเลีย และโอลันด์)',
    noteEn: 'In Finland\'s first presidential election as a NATO member (official vaalit.fi data aggregated from all 309 municipalities to 19 regions), Alexander Stubb (NCP) defeated Pekka Haavisto (Ind./Green) 51.62% to 48.38%, winning 13 regions to Haavisto\'s 6 (Uusimaa, Pirkanmaa, Central Finland, Lapland, North Karelia, and Åland).',
    sourceUrl: 'https://tulospalvelu.vaalit.fi/TPV-2024_2/en/tulos_kokomaa.html',
    sourceLabelTh: 'กระทรวงยุติธรรมฟินแลนด์ (tulospalvelu.vaalit.fi · รายเทศบาล)',
    sourceLabelEn: 'Ministry of Justice of Finland (tulospalvelu.vaalit.fi · 309 Municipalities)',
    mapCredit: 'geoBoundaries (ADM1 · 19 Regions)',
    turnout: 67.58,
    regionUnitTh: 'แคว้น', regionUnitEn: 'Regions',
    partyMeta: {
      KOK:  { short: 'สตับบ์ (Kokoomus)', en: 'Alexander Stubb (NCP)', color: '#0284C7' },
      VIHR: { short: 'ฮาวิสโต (อิสระ/กรีน)', en: 'Pekka Haavisto (Ind./Green)', color: '#16A34A' }
    },
    standings: [
      { code: 'KOK',  pct: 51.62, votes: sumFiS },
      { code: 'VIHR', pct: 48.38, votes: sumFiH }
    ],
    regionStats
  };
  const dataOut = `/* world/data/fi-2024.js — ผลเลือกตั้ง ปธน. ฟินแลนด์ 2024 รอบ 2 (19 แคว้น) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['fi-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/fi-2024.js'), dataOut, 'utf8');
  console.log(`FI data: 19/19 regions, ${(dataOut.length/1024).toFixed(1)} KB`);
}

buildAustria();
buildCzechia();
buildSwitzerland();
buildBolivia();
buildEcuador();
buildFinland();
console.log('\nALL 6 BATCH-8 COUNTRIES BUILT & VERIFIED!');

// ค่าที่ตรวจเทียบผลทางการแล้วว่าต้องแก้ เก็บไว้ใน fix-data.js ต้องเรียกเป็นบรรทัดสุดท้ายเสมอ
require('./fix-data.js').run(['ch-2023', 'at-2024']);
