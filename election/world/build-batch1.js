/* ============================================================================
   election/world/build-batch1.js
   สร้างแผนที่รายรัฐ/จังหวัด (ฉายพิกัดเดียวกับ world-geo.js) + ผลเลือกตั้งปีล่าสุดของ 4 ประเทศ:
   - us (2024) : สหรัฐอเมริกา 50 รัฐ + DC (Electoral College 538 เสียง)
   - kr (2025) : เกาหลีใต้ 17 จังหวัด/มหานคร (เลือกตั้ง ปธน. 3 มิ.ย. 2025)
   - de (2025) : เยอรมนี 16 รัฐ (เลือกตั้งสภา Bundestag 23 ก.พ. 2025 · 630 ที่นั่ง)
   - tw (2024) : ไต้หวัน 22 เมือง/เทศมณฑล (เลือกตั้ง ปธน. 13 ม.ค. 2024)
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SRC = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch1';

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

function decodeTopo(topo, objName) {
  const { scale: [sx, sy], translate: [tx, ty] } = topo.transform;
  const decodedArcs = topo.arcs.map(arc => {
    let x = 0, y = 0;
    return arc.map(([dx, dy]) => { x += dx; y += dy; return [x * sx + tx, y * sy + ty]; });
  });
  function stitchRing(arcIdxs) {
    const pts = [];
    for (const idx of arcIdxs) {
      const rev = idx < 0;
      const a = decodedArcs[rev ? ~idx : idx];
      const seq = rev ? a.slice().reverse() : a;
      for (let i = (pts.length ? 1 : 0); i < seq.length; i++) pts.push(seq[i]);
    }
    return pts;
  }
  const obj = topo.objects[objName];
  return obj.geometries.map(g => {
    const rawPolys = g.type === 'Polygon' ? [g.arcs] : (g.type === 'MultiPolygon' ? g.arcs : []);
    return { id: g.id != null ? String(g.id) : null, props: g.properties || {}, polys: rawPolys.map(p => p.map(stitchRing)) };
  });
}

function decodeGeoJSON(gj) {
  return gj.features.map(f => {
    const g = f.geometry;
    const polys = g.type === 'Polygon' ? [g.coordinates] : (g.type === 'MultiPolygon' ? g.coordinates : []);
    return { id: f.id != null ? String(f.id) : null, props: f.properties || {}, polys };
  });
}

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
    return {
      area: 0,
      cx: pts.reduce((s, p) => s + p[0], 0) / pts.length,
      cy: pts.reduce((s, p) => s + p[1], 0) / pts.length
    };
  }
  return { area: Math.abs(a), cx: cx / (6 * a), cy: cy / (6 * a) };
}

function fmt(n, dec) {
  const f = Math.pow(10, dec);
  const v = Math.round(n * f) / f;
  return Object.is(v, -0) ? '0' : String(v);
}

function buildPolys(rawPolys, eps, dec, minArea, filterRingFn) {
  const polyData = [];
  for (const poly of rawPolys) {
    const rings = [];
    let mainArea = 0, mainC = [0, 0];
    let pMinX = Infinity, pMinY = Infinity, pMaxX = -Infinity, pMaxY = -Infinity;
    for (let rIdx = 0; rIdx < poly.length; rIdx++) {
      const raw = poly[rIdx];
      if (!raw || raw.length < 3) continue;
      if (filterRingFn && !filterRingFn(raw)) continue;
      let bad = false;
      for (let i = 1; i < raw.length; i++) {
        if (Math.abs(raw[i][0] - raw[i - 1][0]) > 180) { bad = true; break; }
      }
      if (bad) continue;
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
    .replace(/\{\{flag\|([^|}]+)[^}]*\}\}/g, '$1')
    .replace(/\{\{[^}]*\}\}/g, '')
    .replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, '$2')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/'''?/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/†/g, '')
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

const US_STATES = {
  'Alabama': ['AL', 'แอละแบมา'], 'Alaska': ['AK', 'อะแลสกา'], 'Arizona': ['AZ', 'แอริโซนา'],
  'Arkansas': ['AR', 'อาร์คันซอ'], 'California': ['CA', 'แคลิฟอร์เนีย'], 'Colorado': ['CO', 'โคโลราโด'],
  'Connecticut': ['CT', 'คอนเนตทิคัต'], 'Delaware': ['DE', 'เดลาแวร์'],
  'District of Columbia': ['DC', 'วอชิงตัน ดี.ซี.'], 'Florida': ['FL', 'ฟลอริดา'],
  'Georgia': ['GA', 'จอร์เจีย'], 'Hawaii': ['HI', 'ฮาวาย'], 'Idaho': ['ID', 'ไอดาโฮ'],
  'Illinois': ['IL', 'อิลลินอยส์'], 'Indiana': ['IN', 'อินดีแอนา'], 'Iowa': ['IA', 'ไอโอวา'],
  'Kansas': ['KS', 'แคนซัส'], 'Kentucky': ['KY', 'เคนทักกี'], 'Louisiana': ['LA', 'ลุยเซียนา'],
  'Maine': ['ME', 'เมน'], 'Maryland': ['MD', 'แมริแลนด์'], 'Massachusetts': ['MA', 'แมสซาชูเซตส์'],
  'Michigan': ['MI', 'มิชิแกน'], 'Minnesota': ['MN', 'มินนิโซตา'], 'Mississippi': ['MS', 'มิสซิสซิปปี'],
  'Missouri': ['MO', 'มิสซูรี'], 'Montana': ['MT', 'มอนแทนา'], 'Nebraska': ['NE', 'เนแบรสกา'],
  'Nevada': ['NV', 'เนวาดา'], 'New Hampshire': ['NH', 'นิวแฮมป์เชียร์'], 'New Jersey': ['NJ', 'นิวเจอร์ซีย์'],
  'New Mexico': ['NM', 'นิวเม็กซิโก'], 'New York': ['NY', 'นิวยอร์ก'], 'North Carolina': ['NC', 'นอร์ทแคโรไลนา'],
  'North Dakota': ['ND', 'นอร์ทดาโคตา'], 'Ohio': ['OH', 'โอไฮโอ'], 'Oklahoma': ['OK', 'โอคลาโฮมา'],
  'Oregon': ['OR', 'ออริกอน'], 'Pennsylvania': ['PA', 'เพนซิลเวเนีย'], 'Rhode Island': ['RI', 'โรดไอแลนด์'],
  'South Carolina': ['SC', 'เซาท์แคโรไลนา'], 'South Dakota': ['SD', 'เซาท์ดาโคตา'], 'Tennessee': ['TN', 'เทนเนสซี'],
  'Texas': ['TX', 'เท็กซัส'], 'Utah': ['UT', 'ยูทาห์'], 'Vermont': ['VT', 'เวอร์มอนต์'],
  'Virginia': ['VA', 'เวอร์จิเนีย'], 'Washington': ['WA', 'วอชิงตัน'], 'West Virginia': ['WV', 'เวสต์เวอร์จิเนีย'],
  'Wisconsin': ['WI', 'วิสคอนซิน'], 'Wyoming': ['WY', 'ไวโอมิง']
};

function buildUS() {
  const topo = JSON.parse(fs.readFileSync(path.join(SRC, 'us-states-10m.topojson'), 'utf8'));
  const feats = decodeTopo(topo, 'states');
  const regions = [];
  let cMinX = Infinity, cMinY = Infinity, cMaxX = -Infinity, cMaxY = -Infinity;

  for (const f of feats) {
    const en = f.props.name;
    const meta = US_STATES[en];
    if (!meta) continue;
    const [abbr, th] = meta;
    const filterFn = en === 'Alaska' ? (ring => ring.every(p => p[0] < 0)) : null;
    const g = buildPolys(f.polys, 3.2, 1, 25, filterFn);
    if (!g) continue;
    if (en !== 'Alaska' && en !== 'Hawaii') {
      if (g.bb[0] < cMinX) cMinX = g.bb[0]; if (g.bb[2] > cMaxX) cMaxX = g.bb[2];
      if (g.bb[1] < cMinY) cMinY = g.bb[1]; if (g.bb[3] > cMaxY) cMaxY = g.bb[3];
    }
    regions.push({ id: en, en, th, local: abbr, ...g });
  }
  regions.sort((a, b) => a.en.localeCompare(b.en));
  const geoOut = { code: 'us', bbox: [cMinX, cMinY, cMaxX, cMaxY].map(Math.round), regions };
  const geoJs = '/* world/geo/us.js — แผนที่ 50 รัฐ + DC สหรัฐอเมริกา (us-atlas 10m · พิกัดเดียวกับแผนที่โลก) */\n' +
    'window.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.us=' + JSON.stringify(geoOut) + ';\n';
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/us.js'), geoJs, 'utf8');
  console.log('US geo:', regions.length, 'states,', (geoJs.length / 1024).toFixed(1), 'KB, contiguous bbox:', geoOut.bbox);

  const wiki = fs.readFileSync(path.join(SRC, 'us-2024.wiki'), 'utf8');
  const start = wiki.indexOf('===Results by state===');
  const end = wiki.indexOf('===Close states===', start);
  const sec = wiki.slice(start, end > start ? end : start + 45000);
  const rowBlocks = sec.split(/\n\|-/);
  const regionStats = {};

  for (const blk of rowBlocks) {
    const lines = blk.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 18) continue;
    const lm = lines[0].match(/\[\[[^|\]]+\|([^\]]+)\]\]/);
    let stName = lm ? lm[1].trim() : cleanWiki(lines[0].replace(/^\|[^|]*\|/, ''));
    if (stName === 'D.C.') stName = 'District of Columbia';
    if (!US_STATES[stName]) continue;
    const vals = lines.slice(1).map(l => stripCellAttr(l));
    const repVotes = parseIntClean(vals[0]), repPct = parseFloatClean(vals[1]), repEV = parseIntClean(vals[2]);
    const demVotes = parseIntClean(vals[3]), demPct = parseFloatClean(vals[4]), demEV = parseIntClean(vals[5]);
    const grnVotes = parseIntClean(vals[6]), grnPct = parseFloatClean(vals[7]);
    const indVotes = parseIntClean(vals[9]), indPct = parseFloatClean(vals[10]);
    const libVotes = parseIntClean(vals[12]), libPct = parseFloatClean(vals[13]);
    const totalVotes = parseIntClean(vals[vals.length - 1]);

    let evRep = repEV, evDem = demEV, splitNote = null;
    if (stName === 'Maine') { evDem = 3; evRep = 1; splitNote = 'แบ่งคะแนนคณะผู้เลือกตั้ง: Harris 3 · Trump 1 (ME-2)'; }
    if (stName === 'Nebraska') { evRep = 4; evDem = 1; splitNote = 'แบ่งคะแนนคณะผู้เลือกตั้ง: Trump 4 · Harris 1 (NE-2)'; }

    const cands = [
      { code: 'REP', name: 'Donald Trump', votes: repVotes, pct: repPct, ev: evRep },
      { code: 'DEM', name: 'Kamala Harris', votes: demVotes, pct: demPct, ev: evDem }
    ];
    if (indVotes > 0) cands.push({ code: 'IND', name: 'Robert F. Kennedy Jr.', votes: indVotes, pct: indPct });
    if (grnVotes > 0) cands.push({ code: 'GRN', name: 'Jill Stein', votes: grnVotes, pct: grnPct });
    if (libVotes > 0) cands.push({ code: 'LIB', name: 'Chase Oliver', votes: libVotes, pct: libPct });
    cands.sort((a, b) => b.votes - a.votes);

    regionStats[stName] = {
      winner: cands[0].code,
      ev: evRep + evDem,
      evSplit: (evRep > 0 && evDem > 0) ? { REP: evRep, DEM: evDem } : null,
      note: splitNote,
      totalVotes,
      marginPct: +(Math.abs(repPct - demPct)).toFixed(2),
      candidates: cands
    };
  }

  const parsedCount = Object.keys(regionStats).length;
  const sumRep = Object.values(regionStats).reduce((s, r) => s + (r.candidates.find(c => c.code === 'REP').ev || 0), 0);
  const sumDem = Object.values(regionStats).reduce((s, r) => s + (r.candidates.find(c => c.code === 'DEM').ev || 0), 0);
  console.log('US 2024 parsed:', parsedCount, 'states, EVs -> REP:', sumRep, 'DEM:', sumDem, 'total:', sumRep + sumDem);
  if (parsedCount !== 51 || sumRep !== 312 || sumDem !== 226) {
    throw new Error(`US 2024 validation failed: count=${parsedCount}, REP=${sumRep}, DEM=${sumDem}`);
  }

  const dataOut = {
    code: 'us',
    year: '2024',
    type: 'presidential',
    metric: 'ev',
    titleTh: 'เลือกตั้ง ปธน. สหรัฐฯ 2024',
    titleEn: '2024 US Presidential Election',
    dateTh: '5 พฤศจิกายน 2024 (ครั้งที่ 60)',
    dateEn: '5 November 2024 (60th Presidential Election)',
    systemTh: 'คณะผู้เลือกตั้ง (Electoral College) 538 เสียง · เกณฑ์ชนะ 270 เสียง',
    systemEn: 'Electoral College · 538 electoral votes (270 to win)',
    noteTh: 'โดนัลด์ ทรัมป์ (รีพับลิกัน) ชนะทั้งคณะผู้เลือกตั้ง 312–226 เสียง และคะแนนมหาชน 49.8% โดยกวาดครบทั้ง 7 รัฐสมรภูมิ (Swing States)',
    noteEn: 'Donald Trump (Republican) defeated Kamala Harris 312–226 in the Electoral College and won the popular vote (49.8%), sweeping all 7 battleground states.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_United_States_presidential_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งสหรัฐฯ (FEC)',
    sourceLabelEn: 'Wikipedia / Federal Election Commission (FEC)',
    mapCredit: 'us-atlas (US Census)',
    totalSeats: 538,
    majority: 270,
    unitTh: 'EV',
    unitEn: 'EV',
    regionUnitTh: 'รัฐ',
    regionUnitEn: 'states',
    partyMeta: {
      REP: { short: 'รีพับลิกัน (Trump)', en: 'Republican (Trump)', color: '#E11D48' },
      DEM: { short: 'เดโมแครต (Harris)', en: 'Democratic (Harris)', color: '#2563EB' },
      GRN: { short: 'กรีน (Stein)', en: 'Green (Stein)', color: '#16A34A' },
      LIB: { short: 'ลิเบอร์ทาเรียน (Oliver)', en: 'Libertarian (Oliver)', color: '#D97706' },
      IND: { short: 'อิสระ (RFK Jr.)', en: 'Independent (RFK Jr.)', color: '#64748B' }
    },
    standings: [
      { code: 'REP', name: 'Donald Trump', total: 312, pct: 49.80, votes: 77302580 },
      { code: 'DEM', name: 'Kamala Harris', total: 226, pct: 48.32, votes: 75017613 }
    ],
    regionStats
  };
  const dataJs = '/* world/data/us-2024.js — ผลเลือกตั้ง ปธน. สหรัฐฯ 2024 (50 รัฐ + DC · 538 EVs) */\n' +
    "window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['us-2024']=" + JSON.stringify(dataOut) + ';\n';
  fs.writeFileSync(path.join(ROOT, 'election/world/data/us-2024.js'), dataJs, 'utf8');
  console.log('  wrote world/data/us-2024.js', (dataJs.length / 1024).toFixed(1), 'KB');
  return geoOut.bbox;
}

const KR_MAP = {
  'Seoul': ['Seoul', 'โซล', '서울특별시'],
  'Busan': ['Busan', 'ปูซาน', '부산광역시'],
  'Daegu': ['Daegu', 'แทกู', '대구광역시'],
  'Incheon': ['Incheon', 'อินชอน', '인천광역시'],
  'Gwangju': ['Gwangju', 'ควังจู', '광주광역시'],
  'Daejeon': ['Daejeon', 'แทจอน', '대전광역시'],
  'Ulsan': ['Ulsan', 'อุลซาน', '울산광역시'],
  'Sejongsi': ['Sejong', 'เซจง', '세종특별자치시'],
  'Gyeonggi-do': ['Gyeonggi', 'คยองกี', '경기도'],
  'Gangwon-do': ['Gangwon', 'คังวอน', '강원특별자치도'],
  'Chungcheongbuk-do': ['North Chungcheong', 'ชุงชองเหนือ', '충청북도'],
  'Chungcheongnam-do': ['South Chungcheong', 'ชุงชองใต้', '충청남도'],
  'Jeollabuk-do': ['North Jeolla', 'ช็อลลาเหนือ (ชอนบุก)', '전북특별자치도'],
  'Jeollanam-do': ['South Jeolla', 'ช็อลลาใต้', '전라남도'],
  'Gyeongsangbuk-do': ['North Gyeongsang', 'คยองซังเหนือ', '경상북도'],
  'Gyeongsangnam-do': ['South Gyeongsang', 'คยองซังใต้', '경상남도'],
  'Jeju-do': ['Jeju', 'เชจู', '제주특별자치도']
};
const KR_WIKI_ALIAS = {
  'Seoul': 'Seoul', 'Busan': 'Busan', 'Daegu': 'Daegu', 'Incheon': 'Incheon',
  'Gwangju': 'Gwangju', 'Daejeon': 'Daejeon', 'Ulsan': 'Ulsan', 'Sejong': 'Sejong',
  'Gyeonggi': 'Gyeonggi', 'Gangwon': 'Gangwon',
  'North Chungcheong': 'North Chungcheong', 'South Chungcheong': 'South Chungcheong',
  'North Jeolla': 'North Jeolla', 'Jeonbuk': 'North Jeolla', 'South Jeolla': 'South Jeolla',
  'North Gyeongsang': 'North Gyeongsang', 'South Gyeongsang': 'South Gyeongsang',
  'Jeju': 'Jeju'
};

function buildKR() {
  const topo = JSON.parse(fs.readFileSync(path.join(SRC, 'kr-provinces.topojson'), 'utf8'));
  const objName = Object.keys(topo.objects)[0];
  const feats = decodeTopo(topo, objName);
  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

  for (const f of feats) {
    const meta = KR_MAP[f.props.name_eng];
    if (!meta) throw new Error('Unknown KR province: ' + f.props.name_eng);
    const [id, th, ko] = meta;
    const g = buildPolys(f.polys, 1.5, 1, 6);
    if (!g) continue;
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[2] > maxX) maxX = g.bb[2];
    if (g.bb[1] < minY) minY = g.bb[1]; if (g.bb[3] > maxY) maxY = g.bb[3];
    regions.push({ id, en: id, th, local: ko, ...g });
  }
  const geoOut = { code: 'kr', bbox: [minX, minY, maxX, maxY].map(Math.round), regions };
  const geoJs = '/* world/geo/kr.js — แผนที่ 17 จังหวัด/มหานคร เกาหลีใต้ (southkorea-maps · พิกัดเดียวกับแผนที่โลก) */\n' +
    'window.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.kr=' + JSON.stringify(geoOut) + ';\n';
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/kr.js'), geoJs, 'utf8');
  console.log('KR geo:', regions.length, 'provinces,', (geoJs.length / 1024).toFixed(1), 'KB, bbox:', geoOut.bbox);

  const wiki = fs.readFileSync(path.join(SRC, 'kr-2025.wiki'), 'utf8');
  const start = wiki.indexOf('By province and city');
  const end = wiki.indexOf('|}', start);
  const sec = wiki.slice(start, end);
  const rows = sec.split(/\n\|-/);
  const regionStats = {};

  for (const blk of rows) {
    const lines = blk.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 9) continue;
    const rawName = stripCellAttr(lines[0]);
    const id = KR_WIKI_ALIAS[rawName];
    if (!id) continue;
    const vals = lines.slice(1).map(stripCellAttr);
    const cands = [
      { code: 'DPK', name: 'Lee Jae-myung', votes: parseIntClean(vals[0]), pct: parseFloatClean(vals[1]) },
      { code: 'PPP', name: 'Kim Moon-soo', votes: parseIntClean(vals[2]), pct: parseFloatClean(vals[3]) },
      { code: 'NRP', name: 'Lee Jun-seok', votes: parseIntClean(vals[4]), pct: parseFloatClean(vals[5]) },
      { code: 'DLP', name: 'Kwon Yeong-guk', votes: parseIntClean(vals[6]), pct: parseFloatClean(vals[7]) }
    ].sort((a, b) => b.votes - a.votes);
    const totalVotes = cands.reduce((s, c) => s + c.votes, 0) + parseIntClean(vals[8]);
    regionStats[id] = {
      winner: cands[0].code,
      totalVotes,
      marginPct: +(cands[0].pct - cands[1].pct).toFixed(2),
      candidates: cands
    };
  }
  console.log('KR 2025 parsed:', Object.keys(regionStats).length, 'provinces');
  if (Object.keys(regionStats).length !== 17) throw new Error('KR 2025 expected 17 provinces, got ' + Object.keys(regionStats).length);
  for (const [k, v] of Object.entries(regionStats)) { for (const c of v.candidates) { if (c.pct < 0 || c.pct > 100) throw new Error('Invalid KR pct in ' + k + ': ' + c.pct); } }

  const dataOut = {
    code: 'kr',
    year: '2025',
    type: 'presidential',
    metric: 'votes',
    titleTh: 'เลือกตั้ง ปธน. เกาหลีใต้ 2025',
    titleEn: '2025 South Korean Presidential Election',
    dateTh: '3 มิถุนายน 2025 (ครั้งที่ 21)',
    dateEn: '3 June 2025 (21st Presidential Election)',
    systemTh: 'เลือกตั้งประธานาธิบดีโดยตรง (เสียงมากสุดชนะ · 17 จังหวัด/มหานคร)',
    systemEn: 'Direct Popular Vote (First-past-the-post · 17 provinces/cities)',
    noteTh: 'อี แจ-มยอง (พรรคประชาธิปไตย DPK) ชนะเลือกตั้งก่อนกำหนดด้วยคะแนน 49.42% เหนือ คิม มุน-ซู (PPP) 41.15% โดยมีผู้มาใช้สิทธิสูงถึง 79.38%',
    noteEn: 'Lee Jae-myung (DPK) won the snap election with 49.42% over Kim Moon-soo (PPP, 41.15%) on a 79.38% turnout — the highest since 1997.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2025_South_Korean_presidential_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งเกาหลีใต้ (NEC)',
    sourceLabelEn: 'Wikipedia / National Election Commission of Korea (NEC)',
    mapCredit: 'southkorea-maps (KOSTAT)',
    turnout: 79.38,
    regionUnitTh: 'จังหวัด/เมือง',
    regionUnitEn: 'provinces',
    partyMeta: {
      DPK: { short: 'DPK (อี แจ-มยอง)', en: 'Democratic (Lee Jae-myung)', color: '#004EA2' },
      PPP: { short: 'PPP (คิม มุน-ซู)', en: 'People Power (Kim Moon-soo)', color: '#E61E2B' },
      NRP: { short: 'Reform (อี จุน-ซอก)', en: 'Reform (Lee Jun-seok)', color: '#FF7210' },
      DLP: { short: 'DLP (ควอน ยอง-กุก)', en: 'Democratic Labor', color: '#FACC15' }
    },
    standings: [
      { code: 'DPK', name: 'Lee Jae-myung', pct: 49.42, votes: 17287513 },
      { code: 'PPP', name: 'Kim Moon-soo', pct: 41.15, votes: 14395639 },
      { code: 'NRP', name: 'Lee Jun-seok', pct: 8.34, votes: 2917523 },
      { code: 'DLP', name: 'Kwon Yeong-guk', pct: 0.98, votes: 344150 }
    ],
    regionStats
  };
  const dataJs = '/* world/data/kr-2025.js — ผลเลือกตั้ง ปธน. เกาหลีใต้ 2025 (17 จังหวัด/มหานคร) */\n' +
    "window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['kr-2025']=" + JSON.stringify(dataOut) + ';\n';
  fs.writeFileSync(path.join(ROOT, 'election/world/data/kr-2025.js'), dataJs, 'utf8');
  console.log('  wrote world/data/kr-2025.js', (dataJs.length / 1024).toFixed(1), 'KB');
  return geoOut.bbox;
}

const DE_STATES = {
  'Baden-Württemberg': ['Baden-Württemberg', 'บาเดิน-เวือร์ทเทิมแบร์ค', 'Baden-Württemberg'],
  'Bayern': ['Bavaria', 'บาวาเรีย', 'Bayern'],
  'Berlin': ['Berlin', 'เบอร์ลิน', 'Berlin'],
  'Brandenburg': ['Brandenburg', 'บรันเดินบวร์ค', 'Brandenburg'],
  'Bremen': ['Bremen', 'เบรเมิน', 'Bremen'],
  'Hamburg': ['Hamburg', 'ฮัมบวร์ค', 'Hamburg'],
  'Hessen': ['Hesse', 'เฮ็สเซิน', 'Hessen'],
  'Mecklenburg-Vorpommern': ['Mecklenburg-Vorpommern', 'เมคเลินบวร์ค-ฟอร์พ็อมเมิร์น', 'Mecklenburg-Vorpommern'],
  'Niedersachsen': ['Lower Saxony', 'นีเดอร์ซัคเซิน', 'Niedersachsen'],
  'Nordrhein-Westfalen': ['North Rhine-Westphalia', 'นอร์ทไรน์-เว็สท์ฟาเลิน', 'Nordrhein-Westfalen'],
  'Rheinland-Pfalz': ['Rhineland-Palatinate', 'ไรน์ลันท์-ฟัลทซ์', 'Rheinland-Pfalz'],
  'Saarland': ['Saarland', 'ซาร์ลันท์', 'Saarland'],
  'Sachsen-Anhalt': ['Saxony-Anhalt', 'ซัคเซิน-อันฮัลท์', 'Sachsen-Anhalt'],
  'Sachsen': ['Saxony', 'ซัคเซิน', 'Sachsen'],
  'Schleswig-Holstein': ['Schleswig-Holstein', 'ชเลสวิช-ฮ็อลชไตน์', 'Schleswig-Holstein'],
  'Thüringen': ['Thuringia', 'ทือริงเงิน', 'Thüringen']
};

function buildDE() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC, 'de-states.geojson'), 'utf8'));
  const feats = decodeGeoJSON(gj);
  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

  for (const f of feats) {
    const meta = DE_STATES[f.props.name];
    if (!meta) throw new Error('Unknown DE state: ' + f.props.name);
    const [id, th, de] = meta;
    const g = buildPolys(f.polys, 1.5, 1, 8);
    if (!g) continue;
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[2] > maxX) maxX = g.bb[2];
    if (g.bb[1] < minY) minY = g.bb[1]; if (g.bb[3] > maxY) maxY = g.bb[3];
    regions.push({ id, en: id, th, local: de, ...g });
  }
  regions.sort((a, b) => a.en.localeCompare(b.en));
  const geoOut = { code: 'de', bbox: [minX, minY, maxX, maxY].map(Math.round), regions };
  const geoJs = '/* world/geo/de.js — แผนที่ 16 รัฐเยอรมนี (deutschlandGeoJSON · พิกัดเดียวกับแผนที่โลก) */\n' +
    'window.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.de=' + JSON.stringify(geoOut) + ';\n';
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/de.js'), geoJs, 'utf8');
  console.log('DE geo:', regions.length, 'states,', (geoJs.length / 1024).toFixed(1), 'KB, bbox:', geoOut.bbox);

  const wiki = fs.readFileSync(path.join(SRC, 'de-2025.wiki'), 'utf8');
  const start = wiki.lastIndexOf('=== Results by state ===');
  const end = wiki.indexOf('|}', start);
  const sec = wiki.slice(start, end);
  const rows = sec.split(/\n\|-/);
  const validEn = new Set(Object.values(DE_STATES).map(v => v[0]));
  const regionStats = {};

  for (const blk of rows) {
    const lines = blk.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 9) continue;
    const stName = cleanWiki(lines[0].replace(/^\|(?:[^|]*\|)?/, ''));
    if (!validEn.has(stName)) continue;
    const vals = lines.slice(1).map(l => stripCellAttr(l));
    const cands = [
      { code: 'UNION', name: stName === 'Bavaria' ? 'CSU (สหภาพสังคมคริสเตียน)' : 'CDU (สหภาพประชาธิปไตยคริสเตียน)', pct: parseFloatClean(vals[0]) },
      { code: 'AFD',   name: 'AfD (ทางเลือกเพื่อเยอรมนี)', pct: parseFloatClean(vals[1]) },
      { code: 'SPD',   name: 'SPD (สังคมประชาธิปไตย)', pct: parseFloatClean(vals[2]) },
      { code: 'GRN',   name: 'Grüne (พรรคกรีน)', pct: parseFloatClean(vals[3]) },
      { code: 'LINKE', name: 'Die Linke (ฝ่ายซ้าย)', pct: parseFloatClean(vals[4]) },
      { code: 'BSW',   name: 'BSW (พันธมิตรซารา วาเกินคเน็คท์)', pct: parseFloatClean(vals[5]) },
      { code: 'FDP',   name: 'FDP (ประชาธิปไตยเสรี)', pct: parseFloatClean(vals[6]) }
    ].sort((a, b) => b.pct - a.pct);
    const turnout = parseFloatClean(vals[8]);
    regionStats[stName] = {
      winner: cands[0].code,
      turnout,
      marginPct: +(cands[0].pct - cands[1].pct).toFixed(1),
      candidates: cands
    };
  }
  console.log('DE 2025 parsed:', Object.keys(regionStats).length, 'states');
  if (Object.keys(regionStats).length !== 16) throw new Error('DE 2025 expected 16 states, got ' + Object.keys(regionStats).length);

  const dataOut = {
    code: 'de',
    year: '2025',
    type: 'parliamentary',
    metric: 'seats',
    titleTh: 'เลือกตั้งสภาเยอรมนี 2025',
    titleEn: '2025 German Federal Election',
    dateTh: '23 กุมภาพันธ์ 2025 (Bundestag ชุดที่ 21)',
    dateEn: '23 February 2025 (21st Bundestag)',
    systemTh: 'สภาผู้แทนราษฎร (Bundestag) 630 ที่นั่ง · บัตร 2 ใบ MMP (เกณฑ์เสียงข้างมาก 316)',
    systemEn: 'Bundestag · 630 seats · Mixed-member proportional (316 for majority)',
    noteTh: 'กลุ่ม CDU/CSU นำโดยฟรีดริช แมร์ซ ชนะอันดับ 1 (208 ที่นั่ง · 28.5%) ขณะที่ AfD พุ่งขึ้นอันดับ 2 (152 ที่นั่ง) ครองครบทั้ง 5 รัฐเยอรมนีตะวันออก ส่วน Die Linke คว้าอันดับ 1 ในเบอร์ลิน',
    noteEn: 'CDU/CSU led by Friedrich Merz finished first with 208 seats (28.5%), AfD surged to second (152 seats) sweeping all 5 eastern states, while Die Linke won Berlin.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2025_German_federal_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการเลือกตั้งเยอรมนี (Bundeswahlleiterin)',
    sourceLabelEn: 'Wikipedia / Federal Returning Officer (Bundeswahlleiterin)',
    mapCredit: 'deutschlandGeoJSON',
    totalSeats: 630,
    majority: 316,
    turnout: 82.5,
    regionUnitTh: 'รัฐ',
    regionUnitEn: 'states',
    partyMeta: {
      UNION: { short: 'CDU/CSU', en: 'CDU/CSU (Union)', color: '#475569' },
      AFD:   { short: 'AfD', en: 'AfD', color: '#009EE0' },
      SPD:   { short: 'SPD', en: 'SPD', color: '#E3000F' },
      GRN:   { short: 'Grüne (กรีน)', en: 'Alliance 90/The Greens', color: '#1AA037' },
      LINKE: { short: 'Die Linke', en: 'The Left (Die Linke)', color: '#BE3075' },
      BSW:   { short: 'BSW', en: 'BSW', color: '#792354' },
      FDP:   { short: 'FDP', en: 'FDP', color: '#FACC15' },
      SSW:   { short: 'SSW', en: 'SSW', color: '#003C8F' }
    },
    standings: [
      { code: 'UNION', total: 208, smd: 172, pr: 36, pct: 28.5, delta: '+11' },
      { code: 'AFD',   total: 152, smd: 42,  pr: 110, pct: 20.8, delta: '+69' },
      { code: 'SPD',   total: 120, smd: 44,  pr: 76, pct: 16.4, delta: '-86' },
      { code: 'GRN',   total: 85,  smd: 12,  pr: 73, pct: 11.6, delta: '-33' },
      { code: 'LINKE', total: 64,  smd: 6,   pr: 58, pct: 8.8,  delta: '+25' },
      { code: 'SSW',   total: 1,   smd: 0,   pr: 1,  pct: 0.2,  delta: '0' }
    ],
    regionStats
  };
  const dataJs = '/* world/data/de-2025.js — ผลเลือกตั้งสภาเยอรมนี 2025 (16 รัฐ · 630 ที่นั่ง) */\n' +
    "window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['de-2025']=" + JSON.stringify(dataOut) + ';\n';
  fs.writeFileSync(path.join(ROOT, 'election/world/data/de-2025.js'), dataJs, 'utf8');
  console.log('  wrote world/data/de-2025.js', (dataJs.length / 1024).toFixed(1), 'KB');
  return geoOut.bbox;
}

const TW_MAP = {
  '台北市': ['Taipei City', 'ไทเป', '臺北市'],
  '新北市': ['New Taipei City', 'นิวไทเป', '新北市'],
  '基隆市': ['Keelung City', 'จีหลง', '基隆市'],
  '桃園縣': ['Taoyuan City', 'เถาหยวน', '桃園市'],
  '新竹市': ['Hsinchu City', 'ซินจู๋ (เมือง)', '新竹市'],
  '新竹縣': ['Hsinchu County', 'ซินจู๋ (เทศมณฑล)', '新竹縣'],
  '苗栗縣': ['Miaoli County', 'เหมียวลี่', '苗栗縣'],
  '台中市': ['Taichung City', 'ไถจง', '臺中市'],
  '彰化縣': ['Changhua County', 'จางฮั่ว', '彰化縣'],
  '南投縣': ['Nantou County', 'หนานโถว', '南投縣'],
  '雲林縣': ['Yunlin County', 'หยุนหลิน', '雲林縣'],
  '嘉義市': ['Chiayi City', 'เจียอี้ (เมือง)', '嘉義市'],
  '嘉義縣': ['Chiayi County', 'เจียอี้ (เทศมณฑล)', '嘉義縣'],
  '台南市': ['Tainan City', 'ไถหนาน', '臺南市'],
  '高雄市': ['Kaohsiung City', 'เกาสง', '高雄市'],
  '屏東縣': ['Pingtung County', 'ผิงตง', '屏東縣'],
  '宜蘭縣': ['Yilan County', 'อี๋หลาน', '宜蘭縣'],
  '花蓮縣': ['Hualien County', 'ฮวาเหลียน', '花蓮縣'],
  '台東縣': ['Taitung County', 'ไถตง', '臺東縣'],
  '澎湖縣': ['Penghu County', 'เผิงหู', '澎湖縣'],
  '金門縣': ['Kinmen County', 'จินเหมิน', '金門縣'],
  '連江縣': ['Lienchiang County', 'เหลียนเจียง (หมาจู่)', '連江縣']
};

function buildTW() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC, 'tw-counties.geojson'), 'utf8'));
  const feats = decodeGeoJSON(gj);
  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

  for (const f of feats) {
    const rawZh = f.props.COUNTYNAME || f.props.name;
    const meta = TW_MAP[rawZh];
    if (!meta) throw new Error('Unknown TW county: ' + rawZh);
    const [id, th, zh] = meta;
    const filterFn = id === 'Kaohsiung City' ? (ring => ring.every(p => p[1] > 21.5)) : null;
    const g = buildPolys(f.polys, 1.4, 1, 2.5, filterFn);
    if (!g) continue;
    if (id !== 'Kinmen County' && id !== 'Lienchiang County') {
      if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[2] > maxX) maxX = g.bb[2];
      if (g.bb[1] < minY) minY = g.bb[1]; if (g.bb[3] > maxY) maxY = g.bb[3];
    }
    regions.push({ id, en: id, th, local: zh, ...g });
  }
  const order = Object.values(TW_MAP).map(v => v[0]);
  regions.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  const geoOut = { code: 'tw', bbox: [minX, minY, maxX, maxY].map(Math.round), regions };
  const geoJs = '/* world/geo/tw.js — แผนที่ 22 เมือง/เทศมณฑล ไต้หวัน (g0v twgeojson · พิกัดเดียวกับแผนที่โลก) */\n' +
    'window.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.tw=' + JSON.stringify(geoOut) + ';\n';
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/tw.js'), geoJs, 'utf8');
  console.log('TW geo:', regions.length, 'counties,', (geoJs.length / 1024).toFixed(1), 'KB, bbox:', geoOut.bbox);

  const wiki = fs.readFileSync(path.join(SRC, 'tw-2024.wiki'), 'utf8');
  const start = wiki.indexOf('=== By administrative division ===');
  const end = wiki.indexOf('|}', start);
  const sec = wiki.slice(start, end);
  const rows = sec.split(/\n\|-/);
  const validIds = new Set(order);
  const regionStats = {};

  for (const blk of rows) {
    const lines = blk.split('\n').map(l => l.trim()).filter(l => l.startsWith('!') || l.startsWith('|'));
    if (lines.length < 10) continue;
    const rawName = cleanWiki(lines[0].replace(/^[!|](?:[^|]*\|)?/, ''));
    if (!validIds.has(rawName)) continue;
    const vals = lines.slice(1).map(l => stripCellAttr(l));
    const cands = [
      { code: 'DPP', name: 'Lai Ching-te', votes: parseIntClean(vals[3]), pct: parseFloatClean(vals[4]) },
      { code: 'KMT', name: 'Hou Yu-ih', votes: parseIntClean(vals[5]), pct: parseFloatClean(vals[6]) },
      { code: 'TPP', name: 'Ko Wen-je', votes: parseIntClean(vals[1]), pct: parseFloatClean(vals[2]) }
    ].sort((a, b) => b.votes - a.votes);
    const totalVotes = cands.reduce((s, c) => s + c.votes, 0);
    const turnout = parseFloatClean(vals[8]);
    regionStats[rawName] = {
      winner: cands[0].code,
      totalVotes,
      turnout,
      marginPct: +(cands[0].pct - cands[1].pct).toFixed(2),
      candidates: cands
    };
  }
  console.log('TW 2024 parsed:', Object.keys(regionStats).length, 'counties');
  if (Object.keys(regionStats).length !== 22) throw new Error('TW 2024 expected 22 counties, got ' + Object.keys(regionStats).length);

  const dataOut = {
    code: 'tw',
    year: '2024',
    type: 'presidential',
    metric: 'votes',
    titleTh: 'เลือกตั้ง ปธน. ไต้หวัน 2024',
    titleEn: '2024 Taiwanese Presidential Election',
    dateTh: '13 มกราคม 2024 (ครั้งที่ 16)',
    dateEn: '13 January 2024 (16th Presidential Election)',
    systemTh: 'เลือกตั้งประธานาธิบดีโดยตรง (เสียงมากสุดชนะ · 22 เมือง/เทศมณฑล)',
    systemEn: 'Direct Popular Vote (First-past-the-post · 22 counties/cities)',
    noteTh: 'ไล่ ชิงเต๋อ (พรรค DPP) ชนะด้วยคะแนน 40.05% เหนือ โหว โหย่วอี๋ (KMT · 33.49%) และ เคอ เหวินเจ๋อ (TPP · 26.46%) สร้างสถิติพรรค DPP ครองทำเนียบ 3 สมัยซ้อน',
    noteEn: 'Lai Ching-te (DPP) won with 40.05% over Hou Yu-ih (KMT, 33.49%) and Ko Wen-je (TPP, 26.46%), giving the DPP an unprecedented third consecutive presidential term.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Taiwanese_presidential_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งไต้หวัน (CEC)',
    sourceLabelEn: 'Wikipedia / Central Election Commission of Taiwan (CEC)',
    mapCredit: 'g0v/twgeojson',
    turnout: 71.86,
    regionUnitTh: 'เมือง/เทศมณฑล',
    regionUnitEn: 'counties/cities',
    partyMeta: {
      DPP: { short: 'DPP (ไล่ ชิงเต๋อ)', en: 'DPP (Lai Ching-te)', color: '#1B9431' },
      KMT: { short: 'KMT (โหว โหย่วอี๋)', en: 'KMT (Hou Yu-ih)', color: '#0052CC' },
      TPP: { short: 'TPP (เคอ เหวินเจ๋อ)', en: 'TPP (Ko Wen-je)', color: '#14B8A6' }
    },
    standings: [
      { code: 'DPP', name: 'Lai Ching-te', pct: 40.05, votes: 5586019 },
      { code: 'KMT', name: 'Hou Yu-ih', pct: 33.49, votes: 4671021 },
      { code: 'TPP', name: 'Ko Wen-je', pct: 26.46, votes: 3690466 }
    ],
    regionStats
  };
  const dataJs = '/* world/data/tw-2024.js — ผลเลือกตั้ง ปธน. ไต้หวัน 2024 (22 เมือง/เทศมณฑล) */\n' +
    "window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['tw-2024']=" + JSON.stringify(dataOut) + ';\n';
  fs.writeFileSync(path.join(ROOT, 'election/world/data/tw-2024.js'), dataJs, 'utf8');
  console.log('  wrote world/data/tw-2024.js', (dataJs.length / 1024).toFixed(1), 'KB');
  return geoOut.bbox;
}

const bUS = buildUS();
const bKR = buildKR();
const bDE = buildDE();
const bTW = buildTW();
console.log('\nALL 4 BUILT SUCCESSFULLY!');
console.log('BBOXES:', { us: bUS, kr: bKR, de: bDE, tw: bTW });

// ค่าที่ตรวจเทียบผลทางการแล้วว่าต้องแก้ เก็บไว้ใน fix-data.js ต้องเรียกเป็นบรรทัดสุดท้ายเสมอ
require('./fix-data.js').run(['us-2024', 'tw-2024']);
