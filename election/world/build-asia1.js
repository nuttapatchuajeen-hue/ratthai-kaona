/* ============================================================================
   election/world/build-asia1.js
   สร้างแผนที่รายรัฐ/จังหวัด (ฉายพิกัดเดียวกับ world-geo.js) + ผลเลือกตั้งปีล่าสุดของ 4 ประเทศเอเชีย:
   - in (2024) : อินเดีย 36 รัฐ/ดินแดน (Lok Sabha 543 ที่นั่ง)
   - id (2024) : อินโดนีเซีย 34/38 จังหวัด (เลือกตั้ง ปธน. 2024)
   - my (2022) : มาเลเซีย 16 รัฐ/เขตสหพันธรัฐ (GE15 · 222 ที่นั่ง)
   - ph (2022) : ฟิลิปปินส์ 17 ภูมิภาค (เลือกตั้ง ปธน. 2022)
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SRC = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/asia1';
// wikitext ของ https://en.wikipedia.org/wiki/Congressional_canvass_for_the_2022_Philippine_presidential_election
const PH_CANVASS = 'C:/Users/Admin/.gemini/antigravity/brain/6b026ca3-00b7-4d7f-b85f-89134d1a4edf/scratch/ph-canvass.wiki';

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
const project = (lon, lat) => [lon * K + OX, -mercY(lat) * K + OY];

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

function buildPolys(rawPolys, eps, dec, minArea) {
  const polyData = [];
  for (const poly of rawPolys) {
    const rings = [];
    let mainArea = 0, mainC = [0, 0];
    let pMinX = Infinity, pMinY = Infinity, pMaxX = -Infinity, pMaxY = -Infinity;
    for (let rIdx = 0; rIdx < poly.length; rIdx++) {
      const raw = poly[rIdx];
      if (!raw || raw.length < 3) continue;
      const proj = raw.map(([lon, lat]) => project(lon, lat));
      const simp = rdp(proj, eps);
      if (simp.length < 3) continue;
      const rc = ringAreaAndCentroid(simp);
      if (rIdx === 0) {
        if (rc.area < minArea && rawPolys.length > 1) continue;
        mainArea = rc.area; mainC = [rc.cx, rc.cy];
      }
      for (const [x, y] of simp) {
        if (x < pMinX) pMinX = x; if (x > pMaxX) pMaxX = x;
        if (y < pMinY) pMinY = y; if (y > pMaxY) pMaxY = y;
      }
      let d = 'M' + fmt(simp[0][0], dec) + ',' + fmt(simp[0][1], dec);
      for (let i = 1; i < simp.length; i++) d += 'L' + fmt(simp[i][0], dec) + ',' + fmt(simp[i][1], dec);
      d += 'Z';
      rings.push(d);
    }
    if (rings.length) polyData.push({ d: rings.join(''), area: mainArea, c: mainC, bb: [pMinX, pMinY, pMaxX, pMaxY] });
  }
  polyData.sort((a, b) => b.area - a.area);
  if (!polyData.length) return null;
  const main = polyData[0];
  const totalArea = polyData.reduce((s, p) => s + p.area, 0);
  let bMinX = main.bb[0], bMinY = main.bb[1], bMaxX = main.bb[2], bMaxY = main.bb[3];
  for (const p of polyData) {
    const near = Math.hypot(p.c[0] - main.c[0], p.c[1] - main.c[1]) < 450;
    if (near || p.area >= main.area * 0.12) {
      if (p.bb[0] < bMinX) bMinX = p.bb[0]; if (p.bb[2] > bMaxX) bMaxX = p.bb[2];
      if (p.bb[1] < bMinY) bMinY = p.bb[1]; if (p.bb[3] > bMaxY) bMaxY = p.bb[3];
    }
  }
  return {
    d: polyData.map(p => p.d).join(''),
    c: [+main.c[0].toFixed(1), +main.c[1].toFixed(1)],
    bb: [bMinX, bMinY, bMaxX, bMaxY].map(v => +v.toFixed(1)),
    a: Math.round(totalArea)
  };
}

function cleanWiki(s) {
  return String(s || '')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '')
    .replace(/<ref[^>]*\/>/g, '')
    .replace(/\{\{efn\|[^}]*\}\}/g, '')
    .replace(/\{\{white\|([^}]+)\}\}/g, '$1')
    .replace(/\{\{party color cell\|[^}]*\}\}/g, '')
    .replace(/\{\{flagicon image\|[^}]*\}\}/g, '')
    .replace(/\{\{n\/a\}\}/gi, '0')
    .replace(/\{\{Ndash\}\}/gi, '0')
    .replace(/\{\{[^}]*\}\}/g, '')
    .replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, '$2')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/'''?/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
function stripCellAttr(line) {
  const s = line.replace(/^[!|]/, '');
  let d = 0, splitAt = -1;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '[' && s[i + 1] === '[') { d++; i++; }
    else if (s[i] === ']' && s[i + 1] === ']') { d = Math.max(0, d - 1); i++; }
    else if (s[i] === '{' && s[i + 1] === '{') { d++; i++; }
    else if (s[i] === '}' && s[i + 1] === '}') { d = Math.max(0, d - 1); i++; }
    else if (d === 0 && s[i] === '|') { splitAt = i; break; }
  }
  return cleanWiki(splitAt >= 0 ? s.slice(splitAt + 1) : s);
}
function parseIntClean(s) {
  const m = String(s || '').replace(/,/g, '').match(/-?\d+/);
  return m ? parseInt(m[0], 10) : 0;
}
function parseFloatClean(s) {
  const m = String(s || '').replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
  return m ? parseFloat(m[0]) : 0;
}

/* ============================================================================
   1) INDIA (2024 Lok Sabha · 36 States/UTs · 543 Seats)
   ========================================================================== */
const IN_META = {
  'Andhra Pradesh': ['Andhra Pradesh', 'อานธรประเทศ'],
  'Arunachal Pradesh': ['Arunachal Pradesh', 'อรุณาจัลประเทศ'],
  'Assam': ['Assam', 'อัสสัม'],
  'Bihar': ['Bihar', 'พิหาร'],
  'Chhattisgarh': ['Chhattisgarh', 'ฉัตตีสครห์'],
  'Goa': ['Goa', 'กัว'],
  'Gujarat': ['Gujarat', 'คุชราต'],
  'Haryana': ['Haryana', 'หรยาณา'],
  'Himachal Pradesh': ['Himachal Pradesh', 'หิมาจัลประเทศ'],
  'Jharkhand': ['Jharkhand', 'ฌารขัณฑ์'],
  'Karnataka': ['Karnataka', 'กรณาฏกะ'],
  'Kerala': ['Kerala', 'เกรละ'],
  'Madhya Pradesh': ['Madhya Pradesh', 'มัธยประเทศ'],
  'Maharashtra': ['Maharashtra', 'มหาราษฏระ'],
  'Manipur': ['Manipur', 'มณีปุระ'],
  'Meghalaya': ['Meghalaya', 'เมฆาลัย'],
  'Mizoram': ['Mizoram', 'มิโซรัม'],
  'Nagaland': ['Nagaland', 'นาคาแลนด์'],
  'Odisha': ['Odisha', 'โอฑิศา'],
  'Punjab': ['Punjab', 'ปัญจาบ'],
  'Rajasthan': ['Rajasthan', 'ราชสถาน'],
  'Sikkim': ['Sikkim', 'สิกขิม'],
  'Tamil Nadu': ['Tamil Nadu', 'ทมิฬนาฑู'],
  'Telangana': ['Telangana', 'เตลังคานา'],
  'Tripura': ['Tripura', 'ตริปุระ'],
  'Uttar Pradesh': ['Uttar Pradesh', 'อุตตรประเทศ'],
  'Uttarakhand': ['Uttarakhand', 'อุตตราขัณฑ์'],
  'West Bengal': ['West Bengal', 'เบงกอลตะวันตก'],
  'Andaman & Nicobar': ['Andaman and Nicobar Islands', 'หมู่เกาะอันดามันและนิโคบาร์'],
  'Chandigarh': ['Chandigarh', 'จัณฑีครห์'],
  'Dadra and Nagar Haveli and Daman and Diu': ['Dadra and Nagar Haveli and Daman and Diu', 'ดาดราฯ และดามัน-ดีอู'],
  'Delhi': ['Delhi', 'เดลี'],
  'Jammu & Kashmir': ['Jammu and Kashmir', 'ชัมมูและกัศมีร์'],
  'Ladakh': ['Ladakh', 'ลาดักห์'],
  'Lakshadweep': ['Lakshadweep', 'ลักษทวีป'],
  'Puducherry': ['Puducherry', 'ปุทุจเจรี']
};

function buildIndia() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC, 'in-gb.geojson'), 'utf8'));
  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const meta = IN_META[raw];
    if (!meta) throw new Error('Unknown IN state: ' + raw);
    const [id, th] = meta;
    const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    const g = buildPolys(polys, raw === "Lakshadweep" ? 0.5 : 3.2, 1, raw === "Lakshadweep" ? 0 : 14);
    if (!g) continue;
    if (id !== 'Andaman and Nicobar Islands' && id !== 'Lakshadweep') {
      if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[2] > maxX) maxX = g.bb[2];
      if (g.bb[1] < minY) minY = g.bb[1]; if (g.bb[3] > maxY) maxY = g.bb[3];
    }
    regions.push({ id, en: id, th, local: '', ...g });
  }
  regions.sort((a, b) => a.en.localeCompare(b.en));
  const geoOut = { code: 'in', bbox: [minX, minY, maxX, maxY].map(Math.round), regions };
  const geoJs = '/* world/geo/in.js — แผนที่ 36 รัฐ/ดินแดน อินเดีย (geoBoundaries ADM1 · พิกัดเดียวกับแผนที่โลก) */\n' +
    'window.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.in=' + JSON.stringify(geoOut) + ';\n';
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/in.js'), geoJs, 'utf8');
  console.log('IN geo:', regions.length, 'states,', (geoJs.length / 1024).toFixed(1), 'KB, bbox:', geoOut.bbox);

  // Parse India 2024 By state or union territory table
  const wiki = fs.readFileSync(path.join(SRC, 'in-2024.wiki'), 'utf8');
  const start = wiki.indexOf('=== By state or union territory ===');
  const end = wiki.indexOf('|}', start);
  const sec = wiki.slice(start, end);
  const rows = sec.split(/\n\|-/);
  const validIds = new Set(Object.values(IN_META).map(v => v[0]));
  const alias = {
    'National Capital Territory of Delhi': 'Delhi',
    'NCT of Delhi': 'Delhi',
    'Andaman and Nicobar': 'Andaman and Nicobar Islands',
    'A & N Islands': 'Andaman and Nicobar Islands',
    'D & N Haveli and D & D': 'Dadra and Nagar Haveli and Daman and Diu',
    'Jammu & Kashmir': 'Jammu and Kashmir',
    'Dadra & Nagar Haveli and Daman & Diu': 'Dadra and Nagar Haveli and Daman and Diu'
  };
  const regionStats = {};
  let sumSeats = 0, sumNDA = 0, sumINDIA = 0, sumOTH = 0;

  for (const blk of rows) {
    const lines = blk.split('\n').map(l => l.trim()).filter(l => l.startsWith('!') || l.startsWith('|'));
    if (lines.length < 5) continue;
    let stName = stripCellAttr(lines[0]);
    if (alias[stName]) stName = alias[stName];
    if (!validIds.has(stName)) continue;
    const seats = parseIntClean(stripCellAttr(lines[1]));
    const nda = parseIntClean(stripCellAttr(lines[2]));
    const india = parseIntClean(stripCellAttr(lines[3]));
    const oth = parseIntClean(stripCellAttr(lines[4]));
    sumSeats += seats; sumNDA += nda; sumINDIA += india; sumOTH += oth;
    const arr = [
      { code: 'NDA', name: 'NDA (นำโดย BJP)', seats: nda, pct: seats ? +(nda * 100 / seats).toFixed(1) : 0 },
      { code: 'INDIA', name: 'INDIA (นำโดย INC)', seats: india, pct: seats ? +(india * 100 / seats).toFixed(1) : 0 },
      { code: 'OTH', name: 'พรรคท้องถิ่น / อิสระ', seats: oth, pct: seats ? +(oth * 100 / seats).toFixed(1) : 0 }
    ].filter(x => x.seats > 0).sort((a, b) => b.seats - a.seats);
    const tied = arr.length > 1 && arr[0].seats === arr[1].seats;
    regionStats[stName] = {
      seats,
      winner: arr[0].code,
      tie: tied ? arr.filter(x => x.seats === arr[0].seats).map(x => x.code) : null,
      mix: arr.map(x => ({ code: x.code, seats: x.seats })),
      candidates: arr.map(x => ({ code: x.code, name: `${x.name} · ${x.seats} ที่นั่ง`, pct: x.pct }))
    };
  }
  console.log('IN 2024 parsed:', Object.keys(regionStats).length, 'states, seats:', sumSeats, 'NDA:', sumNDA, 'INDIA:', sumINDIA, 'OTH:', sumOTH);
  if (Object.keys(regionStats).length !== 36 || sumSeats !== 543) {
    throw new Error(`IN 2024 validation failed: states=${Object.keys(regionStats).length}, seats=${sumSeats}`);
  }

  const dataOut = {
    code: 'in', year: '2024', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งสภาอินเดีย 2024', titleEn: '2024 Indian General Election',
    dateTh: '19 เม.ย. – 1 มิ.ย. 2024 (Lok Sabha ชุดที่ 18)', dateEn: '19 Apr – 1 Jun 2024 (18th Lok Sabha)',
    systemTh: 'สภาผู้แทนฯ (Lok Sabha) 543 ที่นั่ง · แบ่งเขตเสียงมากสุดชนะ (เกณฑ์เสียงข้างมาก 272)',
    systemEn: 'Lok Sabha · 543 FPTP seats (272 for majority)',
    noteTh: 'การเลือกตั้งที่ใหญ่ที่สุดในโลก (ผู้มีสิทธิกว่า 968 ล้านคน) พันธมิตร NDA นำโดยนายกฯ นเรนทรา โมดี คว้า 293 ที่นั่ง (BJP 240) จัดตั้งรัฐบาลผสมสมัยที่ 3 ขณะที่ฝ่ายค้าน INDIA พุ่งขึ้นเป็น 234 ที่นั่ง',
    noteEn: 'The world\'s largest election (968M+ eligible voters). PM Narendra Modi\'s NDA won 293 seats (BJP 240) to form a 3rd-term coalition, while the INDIA bloc surged to 234 seats.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Indian_general_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งอินเดีย (ECI)',
    sourceLabelEn: 'Wikipedia / Election Commission of India (ECI)',
    mapCredit: 'geoBoundaries (ADM1)',
    totalSeats: 543, majority: 272, turnout: 65.79,
    regionUnitTh: 'รัฐ/ดินแดน', regionUnitEn: 'States/UTs',
    partyMeta: {
      NDA: { short: 'NDA (BJP+พันธมิตร)', en: 'NDA (BJP-led)', color: '#F97316' },
      INDIA: { short: 'INDIA (INC+พันธมิตร)', en: 'INDIA (INC-led)', color: '#0284C7' },
      OTH: { short: 'อื่นๆ / อิสระ', en: 'Others / Ind.', color: '#64748B' }
    },
    standings: [
      { code: 'NDA', total: sumNDA, pct: 43.3 },
      { code: 'INDIA', total: sumINDIA, pct: 41.7 },
      { code: 'OTH', total: sumOTH, pct: 15.0 }
    ],
    regionStats
  };
  const dataJs = "/* world/data/in-2024.js — ผลเลือกตั้ง Lok Sabha อินเดีย 2024 (36 รัฐ/ดินแดน · 543 ที่นั่ง) */\n" +
    "window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['in-2024']=" + JSON.stringify(dataOut) + ';\n';
  fs.writeFileSync(path.join(ROOT, 'election/world/data/in-2024.js'), dataJs, 'utf8');
  console.log('  wrote world/data/in-2024.js', (dataJs.length / 1024).toFixed(1), 'KB');
  return geoOut.bbox;
}

/* ============================================================================
   2) INDONESIA (2024 Presidential Election · 34 Mapped Regions / 38 Provinces)
   ========================================================================== */
const ID_META = {
  'Aceh': ['Aceh', 'อาเจะห์'],
  'North Sumatra': ['North Sumatra', 'สุมาตราเหนือ'],
  'West Sumatra': ['West Sumatra', 'สุมาตราตะวันตก'],
  'Riau': ['Riau', 'รีเยา'],
  'Riau Islands': ['Riau Islands', 'หมู่เกาะรีเยา'],
  'Jambi': ['Jambi', 'จัมบี'],
  'Bengkulu': ['Bengkulu', 'เบิงกูลู'],
  'South Sumatra': ['South Sumatra', 'สุมาตราใต้'],
  'Bangka-Belitung Islands': ['Bangka Belitung Islands', 'บังกาเบอลีตุง'],
  'Lampung': ['Lampung', 'ลัมปุง'],
  'Banten': ['Banten', 'บันเติน'],
  'Jakarta Special Capital Region': ['Jakarta', 'จาการ์ตา'],
  'West Java': ['West Java', 'ชวาตะวันตก'],
  'Central Java': ['Central Java', 'ชวากลาง'],
  'Special Region of Yogyakarta': ['Yogyakarta', 'ยอกยาการ์ตา'],
  'East Java': ['East Java', 'ชวาตะวันออก'],
  'Bali': ['Bali', 'บาหลี'],
  'West Nusa Tenggara': ['West Nusa Tenggara', 'นูซาเติงการาตะวันตก'],
  'East Nusa Tenggara': ['East Nusa Tenggara', 'นูซาเติงการาตะวันออก'],
  'West Kalimantan': ['West Kalimantan', 'กาลิมันตันตะวันตก'],
  'Central Kalimantan': ['Central Kalimantan', 'กาลิมันตันกลาง'],
  'South Kalimantan': ['South Kalimantan', 'กาลิมันตันใต้'],
  'East Kalimantan': ['East Kalimantan', 'กาลิมันตันตะวันออก'],
  'North Kalimantan': ['North Kalimantan', 'กาลิมันตันเหนือ'],
  'North Sulawesi': ['North Sulawesi', 'ซูลาเวซีเหนือ'],
  'Gorontalo': ['Gorontalo', 'โกรอนตาโล'],
  'Central Sulawesi': ['Central Sulawesi', 'ซูลาเวซีกลาง'],
  'West Sulawesi': ['West Sulawesi', 'ซูลาเวซีตะวันตก'],
  'South Sulawesi': ['South Sulawesi', 'ซูลาเวซีใต้'],
  'Southeast Sulawesi': ['Southeast Sulawesi', 'ซูลาเวซีตะวันออกเฉียงใต้'],
  'Maluku': ['Maluku', 'มาลูกู'],
  'North Maluku': ['North Maluku', 'มาลูกูเหนือ'],
  'West Papua': ['West Papua', 'ปาปัวตะวันตก (รวม 2 จว.)'],
  'Papua': ['Papua', 'ปาปัว (รวม 4 จว.)']
};

function buildIndonesia() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC, 'id-gb.geojson'), 'utf8'));
  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

  for (const f of gj.features) {
    const meta = ID_META[f.properties.shapeName];
    if (!meta) throw new Error('Unknown ID prov: ' + f.properties.shapeName);
    const [id, th] = meta;
    const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    const g = buildPolys(polys, 3.0, 1, 12);
    if (!g) continue;
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[2] > maxX) maxX = g.bb[2];
    if (g.bb[1] < minY) minY = g.bb[1]; if (g.bb[3] > maxY) maxY = g.bb[3];
    regions.push({ id, en: id, th, local: '', ...g });
  }
  regions.sort((a, b) => a.en.localeCompare(b.en));
  const geoOut = { code: 'id', bbox: [minX, minY, maxX, maxY].map(Math.round), regions };
  const geoJs = '/* world/geo/id.js — แผนที่จังหวัดอินโดนีเซีย (geoBoundaries ADM1 · พิกัดเดียวกับแผนที่โลก) */\n' +
    'window.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.id=' + JSON.stringify(geoOut) + ';\n';
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/id.js'), geoJs, 'utf8');
  console.log('ID geo:', regions.length, 'provinces,', (geoJs.length / 1024).toFixed(1), 'KB, bbox:', geoOut.bbox);

  const wiki = fs.readFileSync(path.join(SRC, 'id-2024.wiki'), 'utf8');
  const start = wiki.indexOf('=== By province ===');
  const end = wiki.indexOf('|}', start);
  const sec = wiki.slice(start, end);
  const rows = sec.split(/\n\|-/);
  const validIds = new Set(Object.values(ID_META).map(v => v[0]));
  const alias = {
    'Special Region of Aceh': 'Aceh',
    'Bangka Belitung': 'Bangka Belitung Islands',
    'Bangka-Belitung': 'Bangka Belitung Islands',
    'DKI Jakarta': 'Jakarta',
    'Special Capital Region of Jakarta': 'Jakarta',
    'Special Region of Yogyakarta': 'Yogyakarta',
    'Central Papua': 'Papua',
    'Highland Papua': 'Papua',
    'South Papua': 'Papua',
    'Southwest Papua': 'West Papua'
  };
  const agg = {};
  for (const blk of rows) {
    const lines = blk.split('\n').map(l => l.trim()).filter(l => l.startsWith('!') || l.startsWith('|'));
    if (lines.length < 7) continue;
    // Some rows start with !rowspan="10"|[[Sumatra]] followed by ![[Aceh]]
    let off = 0;
    if (/rowspan\s*=/i.test(lines[0])) off = 1;
    let pName = stripCellAttr(lines[off]);
    if (alias[pName]) pName = alias[pName];
    if (!validIds.has(pName)) continue;
    const vAnies = parseIntClean(stripCellAttr(lines[off + 1]));
    const vPrab  = parseIntClean(stripCellAttr(lines[off + 3]));
    const vGanj  = parseIntClean(stripCellAttr(lines[off + 5]));
    if (!agg[pName]) agg[pName] = { ANIES: 0, PRAB: 0, GANJ: 0, n: 0 };
    agg[pName].ANIES += vAnies;
    agg[pName].PRAB  += vPrab;
    agg[pName].GANJ  += vGanj;
    agg[pName].n++;
  }
  const regionStats = {};
  for (const [pName, a] of Object.entries(agg)) {
    const tot = a.ANIES + a.PRAB + a.GANJ;
    const cands = [
      { code: 'PRAB',  name: 'Prabowo Subianto', votes: a.PRAB,  pct: +(a.PRAB  * 100 / tot).toFixed(2) },
      { code: 'ANIES', name: 'Anies Baswedan',   votes: a.ANIES, pct: +(a.ANIES * 100 / tot).toFixed(2) },
      { code: 'GANJ',  name: 'Ganjar Pranowo',   votes: a.GANJ,  pct: +(a.GANJ  * 100 / tot).toFixed(2) }
    ].sort((a, b) => b.votes - a.votes);
    regionStats[pName] = {
      winner: cands[0].code,
      totalVotes: tot,
      marginPct: +(cands[0].pct - cands[1].pct).toFixed(2),
      note: a.n > 1 ? `รวมผลจาก ${a.n} จังหวัดในภูมิภาคนี้ (หลังแยกจังหวัดใหม่ปี 2022)` : null,
      candidates: cands
    };
  }
  console.log('ID 2024 parsed:', Object.keys(regionStats).length, 'mapped regions (from 38 provinces)');
  if (Object.keys(regionStats).length !== 34) throw new Error('ID 2024 expected 34 mapped regions, got ' + Object.keys(regionStats).length);

  const dataOut = {
    code: 'id', year: '2024', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้ง ปธน. อินโดนีเซีย 2024', titleEn: '2024 Indonesian Presidential Election',
    dateTh: '14 กุมภาพันธ์ 2024', dateEn: '14 February 2024',
    systemTh: 'เลือกตั้งประธานาธิบดีโดยตรง (เกณฑ์ชนะรอบเดียว >50% + เกิน 20% ในครึ่งหนึ่งของจังหวัด)',
    systemEn: 'Direct Presidential Vote (>50% + >20% in half of provinces to win in Round 1)',
    noteTh: 'ปราโบโว ซูเบียนโต (จับคู่ กีบราน ลูกชายโจโกวี) ชนะขาดในรอบเดียว 58.59% (96.2 ล้านเสียง) ครองถึง 36 จาก 38 จังหวัด ขณะที่ อานีส บาสเวดัน ชนะในอาเจะห์และสุมาตราตะวันตก',
    noteEn: 'Prabowo Subianto won decisively in the first round with 58.59% (96.2M votes), carrying 36 of 38 provinces, while Anies Baswedan won Aceh and West Sumatra.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Indonesian_presidential_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งอินโดนีเซีย (KPU)',
    sourceLabelEn: 'Wikipedia / General Elections Commission (KPU)',
    mapCredit: 'geoBoundaries (ADM1)',
    turnout: 81.78,
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    partyMeta: {
      PRAB:  { short: 'Prabowo–Gibran (Gerindra)', en: 'Prabowo–Gibran (Gerindra)', color: '#38BDF8' },
      ANIES: { short: 'Anies–Muhaimin (อิสระ/พรรคร่วม)', en: 'Anies–Muhaimin', color: '#22C55E' },
      GANJ:  { short: 'Ganjar–Mahfud (PDI-P)', en: 'Ganjar–Mahfud (PDI-P)', color: '#EF4444' }
    },
    standings: [
      { code: 'PRAB',  name: 'Prabowo Subianto', pct: 58.59, votes: 96214691 },
      { code: 'ANIES', name: 'Anies Baswedan',   pct: 24.95, votes: 40971906 },
      { code: 'GANJ',  name: 'Ganjar Pranowo',   pct: 16.47, votes: 27040878 }
    ],
    regionStats
  };
  const dataJs = "/* world/data/id-2024.js — ผลเลือกตั้ง ปธน. อินโดนีเซีย 2024 */\n" +
    "window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['id-2024']=" + JSON.stringify(dataOut) + ';\n';
  fs.writeFileSync(path.join(ROOT, 'election/world/data/id-2024.js'), dataJs, 'utf8');
  console.log('  wrote world/data/id-2024.js', (dataJs.length / 1024).toFixed(1), 'KB');
  return geoOut.bbox;
}

/* ============================================================================
   3) MALAYSIA (2022 GE15 · 16 States/FTs · 222 Dewan Rakyat Seats)
   ========================================================================== */
const MY_META = {
  'Perlis': ['Perlis', 'ปะลิส'],
  'Kedah': ['Kedah', 'เกดะห์ (ไทรบุรี)'],
  'Kelantan': ['Kelantan', 'กลันตัน'],
  'Terengganu': ['Terengganu', 'ตรังกานู'],
  'Penang': ['Penang', 'ปีนัง'],
  'Perak': ['Perak', 'เปรัก'],
  'Pahang': ['Pahang', 'ปะหัง'],
  'Selangor': ['Selangor', 'สลังงอร์'],
  'Kuala Lumpur': ['Kuala Lumpur', 'กัวลาลัมเปอร์'],
  'Putrajaya': ['Putrajaya', 'ปุตราจายา'],
  'Negeri Sembilan': ['Negeri Sembilan', 'เนกรีเซมบีลัน'],
  'Malacca': ['Malacca', 'มะละกา'],
  'Johor': ['Johor', 'ยะโฮร์'],
  'Labuan': ['Labuan', 'ลาบวน'],
  'Sabah': ['Sabah', 'ซาบาห์'],
  'Sarawak': ['Sarawak', 'ซาราวัก']
};

function buildMalaysia() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC, 'my-gb.geojson'), 'utf8'));
  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

  for (const f of gj.features) {
    const meta = MY_META[f.properties.shapeName];
    if (!meta) throw new Error('Unknown MY state: ' + f.properties.shapeName);
    const [id, th] = meta;
    const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    const g = buildPolys(polys, 2.0, 1, 6);
    if (!g) continue;
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[2] > maxX) maxX = g.bb[2];
    if (g.bb[1] < minY) minY = g.bb[1]; if (g.bb[3] > maxY) maxY = g.bb[3];
    regions.push({ id, en: id, th, local: '', ...g });
  }
  const order = Object.keys(MY_META);
  regions.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  const geoOut = { code: 'my', bbox: [minX, minY, maxX, maxY].map(Math.round), regions };
  const geoJs = '/* world/geo/my.js — แผนที่ 16 รัฐและเขตสหพันธรัฐ มาเลเซีย (geoBoundaries ADM1 · พิกัดเดียวกับแผนที่โลก) */\n' +
    'window.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.my=' + JSON.stringify(geoOut) + ';\n';
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/my.js'), geoJs, 'utf8');
  console.log('MY geo:', regions.length, 'states,', (geoJs.length / 1024).toFixed(1), 'KB, bbox:', geoOut.bbox);

  const wiki = fs.readFileSync(path.join(SRC, 'my-2022.wiki'), 'utf8');
  const start = wiki.indexOf('By parliamentary seats ===');
  const end = wiki.indexOf('|}', start);
  const sec = wiki.slice(start, end);
  const rows = sec.split(/\n\|-/);
  const regionStats = {};
  let sumTotal = 0;

  for (const blk of rows) {
    const lines = blk.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 16) continue;
    let stName = stripCellAttr(lines[0]).replace(/^Federal Territory of\s+/i, '');
    if (stName === 'Melaka') stName = 'Malacca';
    if (!MY_META[stName]) continue;
    const ph  = parseIntClean(stripCellAttr(lines[1]));
    const pn  = parseIntClean(stripCellAttr(lines[4]));
    const bn  = parseIntClean(stripCellAttr(lines[7]));
    const gps = parseIntClean(stripCellAttr(lines[10]));
    const oth = parseIntClean(stripCellAttr(lines[13]));
    const tot = parseIntClean(stripCellAttr(lines[16]));
    sumTotal += tot;
    const arr = [
      { code: 'PH',  name: 'Pakatan Harapan (PH)', seats: ph,  pct: tot ? +(ph  * 100 / tot).toFixed(1) : 0 },
      { code: 'PN',  name: 'Perikatan Nasional (PN)', seats: pn, pct: tot ? +(pn * 100 / tot).toFixed(1) : 0 },
      { code: 'BN',  name: stName === 'Sabah' ? 'BN + GRS' : 'Barisan Nasional (BN)', seats: bn, pct: tot ? +(bn * 100 / tot).toFixed(1) : 0 },
      { code: 'GPS', name: 'Gabungan Parti Sarawak (GPS)', seats: gps, pct: tot ? +(gps * 100 / tot).toFixed(1) : 0 },
      { code: 'OTH', name: 'Warisan / อิสระ / อื่นๆ', seats: oth, pct: tot ? +(oth * 100 / tot).toFixed(1) : 0 }
    ].filter(x => x.seats > 0).sort((a, b) => b.seats - a.seats);
    regionStats[stName] = {
      seats: tot,
      winner: arr[0].code,
      mix: arr.map(x => ({ code: x.code, seats: x.seats })),
      candidates: arr.map(x => ({ code: x.code, name: `${x.name} · ${x.seats} ที่นั่ง`, pct: x.pct }))
    };
  }
  console.log('MY 2022 parsed:', Object.keys(regionStats).length, 'states, total seats:', sumTotal);
  if (Object.keys(regionStats).length !== 16 || sumTotal !== 222) {
    throw new Error(`MY 2022 validation failed: states=${Object.keys(regionStats).length}, seats=${sumTotal}`);
  }

  const dataOut = {
    code: 'my', year: '2022', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปมาเลเซีย 2022 (GE15)', titleEn: '2022 Malaysian General Election (GE15)',
    dateTh: '19 พฤศจิกายน 2022 (สภาชุดที่ 15)', dateEn: '19 November 2022 (15th Parliament)',
    systemTh: 'สภาผู้แทนราษฎร (Dewan Rakyat) 222 ที่นั่ง · แบ่งเขต FPTP (เกณฑ์เสียงข้างมาก 112)',
    systemEn: 'Dewan Rakyat · 222 FPTP seats (112 for majority)',
    noteTh: 'เกิดสภาแขวน (Hung Parliament) ครั้งแรกในประวัติศาสตร์มาเลเซีย: PH (อันวาร์ อิบราฮิม) ได้ 82 ที่นั่ง, PN ("คลื่นเขียว" กวาดภาคเหนือ-ตะวันออก) 74 ที่นั่ง ก่อนตั้งรัฐบาลเอกภาพ PH+BN+GPS+GRS',
    noteEn: 'Malaysia\'s first hung parliament: Anwar Ibrahim\'s PH won 82 seats, PN surged to 74 ("Green Wave"), before PH+BN+GPS+GRS formed a Unity Government.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2022_Malaysian_general_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งมาเลเซีย (SPR)',
    sourceLabelEn: 'Wikipedia / Election Commission of Malaysia (SPR)',
    mapCredit: 'geoBoundaries (ADM1)',
    totalSeats: 222, majority: 112, turnout: 74.71,
    regionUnitTh: 'รัฐ/เขตสหพันธรัฐ', regionUnitEn: 'States/FTs',
    partyMeta: {
      PH:  { short: 'PH (ปากาตัน ฮาราปัน)', en: 'Pakatan Harapan (PH)', color: '#E11D48' },
      PN:  { short: 'PN (เปอริกาตันฯ)', en: 'Perikatan Nasional (PN)', color: '#059669' },
      BN:  { short: 'BN / GRS', en: 'Barisan Nasional / GRS', color: '#1D4ED8' },
      GPS: { short: 'GPS (ซาราวัก)', en: 'GPS (Sarawak)', color: '#F59E0B' },
      OTH: { short: 'Warisan / อื่นๆ', en: 'Warisan / Others', color: '#64748B' }
    },
    standings: [
      { code: 'PH',  total: 82, pct: 37.5 },
      { code: 'PN',  total: 74, pct: 30.4 },
      { code: 'BN',  total: 36, pct: 22.4 },
      { code: 'GPS', total: 23, pct: 3.9 },
      { code: 'OTH', total: 7,  pct: 5.8 }
    ],
    regionStats
  };
  const dataJs = "/* world/data/my-2022.js — ผลเลือกตั้งทั่วไปมาเลเซีย 2022 (GE15 · 222 ที่นั่ง) */\n" +
    "window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['my-2022']=" + JSON.stringify(dataOut) + ';\n';
  fs.writeFileSync(path.join(ROOT, 'election/world/data/my-2022.js'), dataJs, 'utf8');
  console.log('  wrote world/data/my-2022.js', (dataJs.length / 1024).toFixed(1), 'KB');
  return geoOut.bbox;
}

/* ============================================================================
   4) PHILIPPINES (2022 Presidential Election · 17 Regions)
   ========================================================================== */
const PH_META = {
  'NCR': ['Metro Manila (NCR)', 'เมโทรมะนิลา (NCR)', 'NCR'],
  'CAR': ['Cordillera (CAR)', 'คอร์ดิลเลรา (CAR)', 'CAR'],
  'Ilocos Region': ['Ilocos Region', 'อีโลกอส (เขต 1)', 'Region I'],
  'Cagayan Valley': ['Cagayan Valley', 'หุบเขาคากายัน (เขต 2)', 'Region II'],
  'Central Luzon': ['Central Luzon', 'ลูซอนกลาง (เขต 3)', 'Region III'],
  'Calabarzon': ['Calabarzon', 'คาลาบาร์ซอน (เขต 4A)', 'Region IV-A'],
  'Mimaropa': ['Mimaropa', 'มิมาโรปา (เขต 4B)', 'MIMAROPA'],
  'Bicol Region': ['Bicol Region', 'บีโกล (เขต 5)', 'Region V'],
  'Western Visayas': ['Western Visayas', 'วิซายัสตะวันตก (เขต 6)', 'Region VI'],
  'Central Visayas': ['Central Visayas', 'วิซายัสกลาง (เขต 7)', 'Region VII'],
  'Eastern Visayas': ['Eastern Visayas', 'วิซายัสตะวันออก (เขต 8)', 'Region VIII'],
  'Zamboanga Peninsula': ['Zamboanga Peninsula', 'คาบสมุทรซัมบวงกา (เขต 9)', 'Region IX'],
  'Northern Mindanao': ['Northern Mindanao', 'มินดาเนาเหนือ (เขต 10)', 'Region X'],
  'Davao Region': ['Davao Region', 'ดาเวา (เขต 11)', 'Region XI'],
  'Soccsksargen': ['Soccsksargen', 'ซอกส์ซาร์เกน (เขต 12)', 'Region XII'],
  'Caraga': ['Caraga', 'คารากา (เขต 13)', 'Region XIII'],
  'ARMM': ['Bangsamoro (BARMM)', 'บังซาโมโร (BARMM)', 'BARMM']
};
const PH_WIKI_MAP = {
  'I': 'Ilocos Region', 'CAR': 'Cordillera (CAR)', 'II': 'Cagayan Valley', 'III': 'Central Luzon',
  'NCR': 'Metro Manila (NCR)', 'IV-A': 'Calabarzon', 'IV-B': 'Mimaropa', 'Mimaropa': 'Mimaropa',
  'V': 'Bicol Region', 'VI': 'Western Visayas', 'VII': 'Central Visayas', 'VIII': 'Eastern Visayas',
  'IX': 'Zamboanga Peninsula', 'X': 'Northern Mindanao', 'XI': 'Davao Region', 'XII': 'Soccsksargen',
  'XIII': 'Caraga', 'BARMM': 'Bangsamoro (BARMM)'
};

function buildPhilippines() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC, 'ph-gb.geojson'), 'utf8'));
  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

  for (const f of gj.features) {
    const meta = PH_META[f.properties.shapeName];
    if (!meta) throw new Error('Unknown PH region: ' + f.properties.shapeName);
    const [id, th, code] = meta;
    const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    const g = buildPolys(polys, 2.5, 1, 10);
    if (!g) continue;
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[2] > maxX) maxX = g.bb[2];
    if (g.bb[1] < minY) minY = g.bb[1]; if (g.bb[3] > maxY) maxY = g.bb[3];
    regions.push({ id, en: id, th, local: code, ...g });
  }
  const order = Object.values(PH_META).map(v => v[0]);
  regions.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  const geoOut = { code: 'ph', bbox: [minX, minY, maxX, maxY].map(Math.round), regions };
  const geoJs = '/* world/geo/ph.js — แผนที่ 17 ภูมิภาค ฟิลิปปินส์ (geoBoundaries ADM1 · พิกัดเดียวกับแผนที่โลก) */\n' +
    'window.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.ph=' + JSON.stringify(geoOut) + ';\n';
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/ph.js'), geoJs, 'utf8');
  console.log('PH geo:', regions.length, 'regions,', (geoJs.length / 1024).toFixed(1), 'KB, bbox:', geoOut.bbox);

  /* ผลรายภูมิภาคคิดใหม่จากตารางนับคะแนนของรัฐสภา (Congressional canvass) รายจังหวัด/นครเอกเทศ 108 หน่วย
     แทนตาราง "Result per region" ของวิกิที่ตัวเลขผิด 3 ภูมิภาค:
     - Mimaropa: ช่อง Others ใส่ 206,720 ที่ถูกคือ 131,307 (ผู้สมัครรวมเกินคะแนนรวม 1,597,425)
     - Western Visayas / Central Visayas: Others สลับกัน (เกิน/ขาด 46,406 เท่ากันพอดี)
     - Calabarzon: ตารางเดิมได้ 6,298,485 แต่ผลรวม 5 จังหวัดจริง 7,480,018
     จังหวัดจัดตามเขตการปกครองปี 2022 (เนกรอสออกซิเดนตัล + บาโคโลด อยู่ภาค 6, เนกรอสโอเรียนทัล อยู่ภาค 7)
     ไม่นับคะแนนนอกประเทศ / ผู้ใช้สิทธินอกเขต / ผู้ต้องขัง (732,397 เสียง) เพราะไม่มีพื้นที่บนแผนที่ */
  const canvass = fs.readFileSync(PH_CANVASS, 'utf8');
  const cs = canvass.indexOf('== Presidential election ==');
  const ctbl = canvass.slice(cs, canvass.indexOf('\n|}', cs));
  const cocVotes = {};
  for (const blk of ctbl.split(/\n\|-/).slice(1)) {
    const L = blk.split('\n').map(l => l.trim()).filter(l => l.startsWith('|') && !l.startsWith('|+'));
    if (L.length < 21) continue;
    const nm = stripCellAttr(L[0]).replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, '$1').replace(/'''/g, '').trim();
    const v = [];
    for (let k = 0; k < 10; k++) v.push(parseIntClean(stripCellAttr(L[1 + 2 * k])));
    cocVotes[nm] = v;
  }
  const PH_PROV = {
    'Ilocos Region': ['Ilocos Norte', 'Ilocos Sur', 'La Union', 'Pangasinan'],
    'Cordillera (CAR)': ['Abra', 'Apayao', 'Baguio', 'Benguet', 'Ifugao', 'Kalinga', 'Mountain Province'],
    'Cagayan Valley': ['Batanes', 'Cagayan', 'Isabela', 'Nueva Vizcaya', 'Quirino'],
    'Central Luzon': ['Aurora', 'Bataan', 'Bulacan', 'Nueva Ecija', 'Pampanga', 'Tarlac', 'Zambales'],
    'Metro Manila (NCR)': ['Caloocan', 'Las Piñas', 'Makati', 'Malabon', 'Mandaluyong', 'Manila', 'Marikina', 'Muntinlupa', 'Navotas', 'Parañaque', 'Pasay', 'Pasig', 'Quezon City', 'San Juan', 'Taguig&ndash;Pateros', 'Valenzuela'],
    'Calabarzon': ['Batangas', 'Cavite', 'Laguna', 'Quezon', 'Rizal'],
    'Mimaropa': ['Marinduque', 'Occidental Mindoro', 'Oriental Mindoro', 'Palawan', 'Romblon'],
    'Bicol Region': ['Albay', 'Camarines Norte', 'Camarines Sur', 'Catanduanes', 'Masbate', 'Sorsogon'],
    'Western Visayas': ['Aklan', 'Antique', 'Capiz', 'Guimaras', 'Iloilo', 'Iloilo City', 'Negros Occidental', 'Bacolod'],
    'Central Visayas': ['Bohol', 'Cebu', 'Cebu City', 'Lapu-Lapu City', 'Negros Oriental', 'Siquijor'],
    'Eastern Visayas': ['Biliran', 'Eastern Samar', 'Leyte', 'Northern Samar', 'Samar', 'Southern Leyte'],
    'Zamboanga Peninsula': ['Zamboanga City', 'Zamboanga del Norte', 'Zamboanga del Sur', 'Zamboanga Sibugay'],
    'Northern Mindanao': ['Bukidnon', 'Cagayan de Oro', 'Camiguin', 'Iligan', 'Lanao del Norte', 'Misamis Occidental', 'Misamis Oriental'],
    'Davao Region': ['Davao City', 'Davao de Oro', 'Davao del Norte', 'Davao del Sur', 'Davao Occidental', 'Davao Oriental'],
    'Soccsksargen': ['Cotabato', 'General Santos', 'Sarangani', 'South Cotabato', 'Sultan Kudarat'],
    'Caraga': ['Agusan del Norte', 'Agusan del Sur', 'Dinagat Islands', 'Surigao del Norte', 'Surigao del Sur'],
    'Bangsamoro (BARMM)': ['Basilan', 'Lanao del Sur', 'Maguindanao', 'Sulu', 'Tawi-Tawi', 'Special Geographic Area']
  };
  const natSum = Array(10).fill(0);
  for (const [nm, v] of Object.entries(cocVotes)) if (nm !== 'Total') v.forEach((x, i) => { natSum[i] += x; });
  if (natSum[0] !== 31629783 || natSum[1] !== 15035773 || natSum[2] !== 3663113) throw new Error('PH canvass national check failed: ' + natSum.slice(0, 3));
  const regionStats = {};
  for (const [id, provs] of Object.entries(PH_PROV)) {
    const t = Array(10).fill(0);
    for (const p of provs) {
      if (!cocVotes[p]) throw new Error('PH canvass missing province: ' + p);
      cocVotes[p].forEach((x, i) => { t[i] += x; });
    }
    const tot = t.reduce((s, x) => s + x, 0);
    const pc = x => Math.round(x / tot * 10000) / 100;
    const oV = tot - t[0] - t[1] - t[2];
    const cands = [
      { code: 'PFP',  name: 'Bongbong Marcos', votes: t[0], pct: pc(t[0]) },
      { code: 'LENI', name: 'Leni Robredo',    votes: t[1], pct: pc(t[1]) },
      { code: 'PACQ', name: 'Manny Pacquiao',  votes: t[2], pct: pc(t[2]) },
      { code: 'OTH',  name: 'ผู้สมัครอื่น (Moreno, Lacson ฯลฯ)', votes: oV, pct: pc(oV) }
    ].sort((a, b) => b.votes - a.votes);
    regionStats[id] = {
      winner: cands[0].code,
      totalVotes: tot,
      marginPct: +(cands[0].pct - cands[1].pct).toFixed(2),
      candidates: cands
    };
  }
  console.log('PH 2022 parsed:', Object.keys(regionStats).length, 'regions (from canvass, ' + Object.keys(cocVotes).length + ' COC rows)');
  if (Object.keys(regionStats).length !== 17) throw new Error('PH 2022 expected 17 regions, got ' + Object.keys(regionStats).length);

  const dataOut = {
    code: 'ph', year: '2022', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้ง ปธน. ฟิลิปปินส์ 2022', titleEn: '2022 Philippine Presidential Election',
    dateTh: '9 พฤษภาคม 2022', dateEn: '9 May 2022',
    systemTh: 'เลือกตั้งประธานาธิบดีโดยตรง (เสียงมากสุดชนะ · 17 ภูมิภาค)',
    systemEn: 'Direct Popular Vote (First-past-the-post · 17 regions)',
    noteTh: 'เฟอร์ดินานด์ "บองบอง" มาร์กอส จูเนียร์ ชนะถล่มทลาย 58.77% (31.6 ล้านเสียง — เสียงเกินกึ่งหนึ่งครั้งแรกตั้งแต่ปี 1986) ครอง 15 จาก 17 ภูมิภาค ขณะที่ เลนี โรเบรโด ชนะในบีโกลและวิซายัสตะวันตก',
    noteEn: 'Bongbong Marcos won a landslide 58.77% (31.6M votes — first majority since 1986) carrying 15 of 17 regions, while Leni Robredo won Bicol and Western Visayas.',
    sourceUrl: 'https://en.wikipedia.org/wiki/Congressional_canvass_for_the_2022_Philippine_presidential_election',
    sourceLabelTh: 'วิกิพีเดีย (ผลนับคะแนนของรัฐสภา รายจังหวัด) / คณะกรรมการการเลือกตั้งฟิลิปปินส์ (COMELEC)',
    sourceLabelEn: 'Wikipedia (Congressional canvass by province) / Commission on Elections (COMELEC)',
    mapCredit: 'geoBoundaries (ADM1)',
    turnout: 83.07,
    regionUnitTh: 'ภูมิภาค', regionUnitEn: 'Regions',
    partyMeta: {
      PFP:  { short: 'Marcos (PFP)', en: 'Bongbong Marcos (PFP)', color: '#DC2626' },
      LENI: { short: 'Robredo (อิสระ)', en: 'Leni Robredo (Ind.)', color: '#EC4899' },
      PACQ: { short: 'Pacquiao (PROMDI)', en: 'Manny Pacquiao', color: '#2563EB' },
      OTH:  { short: 'อื่นๆ', en: 'Others', color: '#64748B' }
    },
    standings: [
      { code: 'PFP',  name: 'Bongbong Marcos', pct: 58.77, votes: 31629783 },
      { code: 'LENI', name: 'Leni Robredo',    pct: 27.94, votes: 15035773 },
      { code: 'PACQ', name: 'Manny Pacquiao',  pct: 6.81,  votes: 3663113 },
      { code: 'OTH',  name: 'Others',          pct: 6.48,  votes: 3486815 }
    ],
    regionStats
  };
  const dataJs = "/* world/data/ph-2022.js — ผลเลือกตั้ง ปธน. ฟิลิปปินส์ 2022 (17 ภูมิภาค) */\n" +
    "window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['ph-2022']=" + JSON.stringify(dataOut) + ';\n';
  fs.writeFileSync(path.join(ROOT, 'election/world/data/ph-2022.js'), dataJs, 'utf8');
  console.log('  wrote world/data/ph-2022.js', (dataJs.length / 1024).toFixed(1), 'KB');
  return geoOut.bbox;
}

// node build-asia1.js ph  → สร้างเฉพาะประเทศที่ระบุ (ไม่ระบุ = ทั้ง 4 ประเทศ)
const ONLY = process.argv.slice(2);
const want = k => !ONLY.length || ONLY.includes(k);
const bIN = want('in') ? buildIndia() : null;
const bID = want('id') ? buildIndonesia() : null;
const bMY = want('my') ? buildMalaysia() : null;
const bPH = want('ph') ? buildPhilippines() : null;
console.log('\nALL 4 ASIAN COUNTRIES BUILT SUCCESSFULLY!');
console.log('BBOXES:', { in: bIN, id: bID, my: bMY, ph: bPH });

// ค่าที่ตรวจเทียบผลทางการแล้วว่าต้องแก้ เก็บไว้ใน fix-data.js ต้องเรียกเป็นบรรทัดสุดท้ายเสมอ
require('./fix-data.js').run(['in-2024']);
