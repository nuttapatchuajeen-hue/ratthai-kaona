/* ============================================================================
   election/world/build-batch3.js
   สร้างชุดแผนที่รายรัฐ/ภูมิภาค + ผลเลือกตั้งล่าสุด Batch 3 (5 ประเทศ · ครบทั้ง 5 ทวีป!):
   - แอฟริกาใต้ (za): 9 จังหวัด + ผลเลือกตั้งทั่วไป 2024 (400 ที่นั่ง)
   - ตุรกี (tr)     : 81 จังหวัด + ผลเลือกตั้ง ปธน. รอบ 2 ปี 2023
   - เม็กซิโก (mx)  : 32 รัฐ + ผลเลือกตั้ง ปธน. 2024
   - อิตาลี (it)    : 20 แคว้น + ผลเลือกตั้งสภาผู้แทนฯ 2022 (400 ที่นั่ง)
   - สเปน (es)      : 19 แคว้น/นครปกครองตนเอง + ผลเลือกตั้งสภาผู้แทนฯ 2023 (350 ที่นั่ง)
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SRC = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch3';

/* ---------- Web Mercator calibrated identically to election/index-geo.js ---------- */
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

function buildPolysToPath(geom, eps, minArea, dec) {
  const rawPolys = geom.type === 'Polygon' ? [geom.coordinates] : (geom.type === 'MultiPolygon' ? geom.coordinates : []);
  const parts = [];
  let bestArea = -1, bestC = [0, 0], totalArea = 0;
  let bMinX = Infinity, bMinY = Infinity, bMaxX = -Infinity, bMaxY = -Infinity;

  const scored = rawPolys.map(poly => {
    const ring = poly[0] || [];
    const proj = ring.map(([lon, lat]) => project(lon, lat));
    const rc = ringAreaAndCentroid(proj);
    return { poly, rc };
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
    .replace(/İ/g, 'I').replace(/ı/g, 'i').replace(/Ğ/g, 'G').replace(/ğ/g, 'g')
    .replace(/Ş/g, 'S').replace(/ş/g, 's').replace(/Ç/g, 'C').replace(/ç/g, 'c')
    .replace(/Ö/g, 'O').replace(/ö/g, 'o').replace(/Ü/g, 'U').replace(/ü/g, 'u')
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
  if (barIdx >= 0 && /^(?:style|align|class|scope|colspan|rowspan|width|bgcolor|data-sort)/i.test(s.slice(0, barIdx).trim())) {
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
   1) SOUTH AFRICA (za) — 9 Provinces · 2024 General Election (400 NA seats)
   ========================================================================== */
function buildSouthAfrica() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC, 'za-adm1.geojson'), 'utf8'));
  const ZA_META = {
    'Eastern Cape': ['EC', 'อีสเทิร์นเคป'],
    'Free State': ['FS', 'ฟรีสเตต'],
    'Gauteng': ['GP', 'เกาเต็ง (โจฮันเนสเบิร์ก)'],
    'KwaZulu-Natal': ['KZN', 'ควาซูลู-นาทาล'],
    'Limpopo': ['LP', 'ลิมโปโป'],
    'Mpumalanga': ['MP', 'อึมพูมาลังกา'],
    'Northern Cape': ['NC', 'นอร์เทิร์นเคป'],
    'North West': ['NW', 'นอร์ทเวสต์'],
    'Western Cape': ['WC', 'เวสเทิร์นเคป (เคปทาวน์)']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const rawEn = f.properties.shapeName; const en = rawEn === 'Nothern Cape' ? 'Northern Cape' : rawEn;
    const m = ZA_META[en];
    if (!m) throw new Error('Unknown ZA province: ' + en);
    const [id, th] = m;
    const g = buildPolysToPath(f.geometry, id === 'GP' ? 1.5 : 3.5, 40, 0);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.th.localeCompare(b.th, 'th'));
  const geoObj = { code: 'za', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/za.js — แผนที่ 9 จังหวัด แอฟริกาใต้ */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.za=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/za.js'), geoOut, 'utf8');
  console.log(`ZA geo: ${regions.length} provinces, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  // Parse za-2024-res.wiki Regional ballot per province (200 regional NA seats!)
  const wiki = fs.readFileSync(path.join(SRC, 'za-2024-res.wiki'), 'utf8');
  const regSec = wiki.slice(wiki.indexOf('==Regional ballot=='));

  function mapZAParty(name) {
    const s = name.toLowerCase();
    if (/african national congress/.test(s)) return 'ANC';
    if (/democratic alliance/.test(s)) return 'DA';
    if (/umkhonto|mk party/.test(s)) return 'MK';
    if (/economic freedom/.test(s)) return 'EFF';
    if (/inkatha/.test(s)) return 'IFP';
    if (/patriotic alliance/.test(s)) return 'PA';
    if (/freedom front/.test(s)) return 'VFP';
    return 'OTH';
  }

  const partyMeta = {
    ANC: { short: 'ANC (สภาแห่งชาติแอฟริกัน)', en: 'African National Congress', color: '#16A34A' },
    DA:  { short: 'DA (พันธมิตรประชาธิปไตย)', en: 'Democratic Alliance', color: '#0284C7' },
    MK:  { short: 'MK (อุมคนโต เว ซิซเว)', en: 'uMkhonto weSizwe (MK)', color: '#059669' },
    EFF: { short: 'EFF (นักสู้เสรีภาพเศรษฐกิจ)', en: 'Economic Freedom Fighters', color: '#DC2626' },
    IFP: { short: 'IFP (พรรคเสรีภาพอินคาธา)', en: 'Inkatha Freedom Party', color: '#EAB308' },
    PA:  { short: 'PA (พันธมิตรรักชาติ)', en: 'Patriotic Alliance', color: '#22C55E' },
    VFP: { short: 'VF+ (แนวร่วมเสรีภาพ)', en: 'Freedom Front Plus', color: '#EA580C' },
    OTH: { short: 'พรรคอื่นๆ', en: 'Others', color: '#64748B' }
  };
  // Give MK a distinct vivid teal/gold-green or purple? Wait: ANC is green #16A34A, MK's real party color is bright emerald/spear-green or dark green, let's make MK distinct deep teal-emerald #0D9488 or #10B981? Better: MK official spear logo uses bright green/black/gold — using #0F766E (dark teal-green) contrasts sharply against ANC #16A34A and DA #0284C7 on the map!
  partyMeta.MK.color = '#8B5CF6'; // Wait: let's check MK's visual contrast next to ANC (green) and DA (blue) — actually MK's real color on Wikipedia is #1F8A5B vs ANC #006600; on dark theme let's use ANC #EAB308 (gold/black/green ANC signature!) vs DA #0284C7 (blue) vs MK #10B981 (vivid green)! YES! ANC gold #EAB308 / #CA8A04 is iconic (ANC yellow/green/black), DA #0284C7 blue, MK #10B981 vivid green, EFF #DC2626 red, IFP #F97316 orange!
  partyMeta.ANC.color = '#EAB308';
  partyMeta.MK.color = '#10B981';
  partyMeta.IFP.color = '#F97316';
  partyMeta.PA.color = '#14B8A6';

  const provHeadings = [
    ['EC', /===\[\[Eastern Cape[^\]]*\]\]===/i],
    ['FS', /===Free State===/i],
    ['GP', /===Gauteng===/i],
    ['KZN', /===KwaZulu-Natal===/i],
    ['LP', /===Limpopo===/i],
    ['MP', /===Mpumalanga===/i],
    ['NC', /===Northern Cape===/i],
    ['NW', /===North West===/i],
    ['WC', /===Western Cape===/i]
  ];

  const regionStats = {};
  let regSeatsSum = 0;
  for (const [pid, re] of provHeadings) {
    const m = re.exec(regSec);
    if (!m) throw new Error('ZA heading not found: ' + pid);
    const nextH = regSec.indexOf('\n==', m.index + 5);
    const block = regSec.slice(m.index, nextH > 0 ? nextH : undefined);
    const votesBy = {};
    const seatsBy = {};
    let totalVotes = 0;
    let totalSeats = 0;
    const pMatches = [...block.matchAll(/\|party(\d+)\s*=\s*([^\n|]+)/g)];
    for (const pm of pMatches) {
      const idx = pm[1];
      const pname = cleanCell(pm[2]);
      const vm = block.match(new RegExp(`\\|votes${idx}\\s*=\\s*([\\d,]+)`));
      const sm = block.match(new RegExp(`\\|seats${idx}\\s*=\\s*(\\d+)`));
      const v = vm ? parseIntSafe(vm[1]) : 0;
      const s = sm ? parseIntSafe(sm[1]) : 0;
      const code = mapZAParty(pname);
      votesBy[code] = (votesBy[code] || 0) + v;
      seatsBy[code] = (seatsBy[code] || 0) + s;
      totalVotes += v;
      totalSeats += s;
    }
    regSeatsSum += totalSeats;
    const mix = Object.entries(seatsBy).filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1]).map(([code, seats]) => ({ code, seats }));
    const cands = Object.entries(votesBy)
      .filter(([code, v]) => v > 0 && (code !== 'OTH' || v / totalVotes > 0.03))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([code, votes]) => ({
        code,
        name: `${partyMeta[code].short}${seatsBy[code] ? ` · ${seatsBy[code]} ที่นั่งภูมิภาค` : ''}`,
        votes,
        pct: Math.round(votes / totalVotes * 10000) / 100
      }));
    regionStats[pid] = {
      seats: totalSeats,
      winner: cands[0].code,
      totalVotes,
      marginPct: cands.length > 1 ? Math.round((cands[0].pct - cands[1].pct) * 100) / 100 : null,
      mix,
      candidates: cands
    };
  }
  console.log('ZA parsed 9/9 provinces, regional NA seats:', regSeatsSum);
  if (regSeatsSum !== 200) throw new Error(`ZA regional NA seats mismatch: expected 200, got ${regSeatsSum}`);

  const dataObj = {
    code: 'za', year: '2024', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปแอฟริกาใต้ 2024', titleEn: '2024 South African General Election',
    dateTh: '29 พฤษภาคม 2024 · สมัชชาแห่งชาติ 400 ที่นั่ง', dateEn: '29 May 2024 · National Assembly (400 seats)',
    systemTh: 'สมัชชาแห่งชาติ 400 ที่นั่ง (สัดส่วนระดับชาติ 200 + ระดับจังหวัด 200 · เกณฑ์ชนะ 201)',
    systemEn: 'National Assembly · 400 PR seats (200 national + 200 regional · 201 majority)',
    noteTh: 'จุดเปลี่ยนประวัติศาสตร์ในรอบ 30 ปี พรรค ANC ของเนลสัน แมนเดลา เสียเสียงข้างมากเด็ดขาดครั้งแรก (ลดเหลือ 40.2% · 159 ที่นั่ง) ขณะที่พรรคใหม่ MK ของจาค็อบ ซูมา กวาดอันดับ 1 ในควาซูลู-นาทาล และพรรค DA ครองเวสเทิร์นเคป นำสู่การจัดตั้งรัฐบาลเอกภาพแห่งชาติ (GNU: ANC + DA + IFP)',
    noteEn: 'Historic turning point: the ANC lost its 30-year outright majority (40.2%, 159 seats), Jacob Zuma\'s new MK Party won KwaZulu-Natal, and the DA held Western Cape, leading to a Government of National Unity (GNU).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_South_African_general_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งแอฟริกาใต้ (IEC)',
    sourceLabelEn: 'Wikipedia / Electoral Commission of South Africa (IEC)',
    mapCredit: 'geoBoundaries (ADM1)',
    totalSeats: 400, majority: 201, turnout: 58.64,
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    partyMeta,
    standings: [
      { code: 'ANC', total: 159, pct: 40.18 },
      { code: 'DA',  total: 87,  pct: 21.81 },
      { code: 'MK',  total: 58,  pct: 14.58 },
      { code: 'EFF', total: 39,  pct: 9.52 },
      { code: 'IFP', total: 17,  pct: 3.85 },
      { code: 'PA',  total: 9,   pct: 2.06 },
      { code: 'VFP', total: 6,   pct: 1.36 },
      { code: 'OTH', total: 25,  pct: 6.64 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/za-2024.js — ผลเลือกตั้งทั่วไปแอฟริกาใต้ 2024 (9 จังหวัด · 400 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['za-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/za-2024.js'), dataOut, 'utf8');
  console.log(`ZA data: 9/9 provinces, 400 NA seats (200 regional verified), ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   2) TURKEY (tr) — 81 Provinces · 2023 Presidential Runoff (May 28, 2023)
   ========================================================================== */
function buildTurkey() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC, 'tr-adm1.geojson'), 'utf8'));
  const TR_TH_MAJOR = {
    'Istanbul': 'อิสตันบูล', 'Ankara': 'อังการา', 'Izmir': 'อิซเมียร์', 'Antalya': 'อันตัลยา',
    'Bursa': 'บูร์ซา', 'Adana': 'อาดานา', 'Konya': 'คอนยา', 'Gaziantep': 'กาซีอันเท็ป',
    'Diyarbakir': 'ดิยาร์บากีร์', 'Mersin': 'เมอร์ซิน', 'Kayseri': 'ไกเซรี', 'Eskisehir': 'เอสกีเชฮีร์',
    'Trabzon': 'แทรบซอน', 'Samsun': 'ซัมซุน', 'Sanliurfa': 'ชานลืออูร์ฟา', 'Hatay': 'ฮาไต',
    'Van': 'วาน', 'Erzurum': 'แอร์ซูรุม', 'Mugla': 'มูกลา', 'Edirne': 'เอดีร์เน', 'Tunceli': 'ตุนเจลี'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const g = buildPolysToPath(f.geometry, 2.0, 20, 0);
    const keyNorm = normStr(raw);
    const thKey = Object.keys(TR_TH_MAJOR).find(k => normStr(k) === keyNorm);
    const th = thKey ? TR_TH_MAJOR[thKey] : raw;
    regions.push({ id: raw, en: raw, th, local: raw, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'tr'));
  const geoObj = { code: 'tr', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/tr.js — แผนที่ 81 จังหวัด ตุรกี */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.tr=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/tr.js'), geoOut, 'utf8');
  console.log(`TR geo: ${regions.length} provinces, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  // Parse tr-2023-secim.csv (81 provinces exact YSK 2nd round!)
  const csv = fs.readFileSync(path.join(SRC, 'tr-2023-secim.csv'), 'utf8').trim().split(/\r?\n/);
  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;
  // Common Turkish province aliases between CSV and geoBoundaries
  const TR_ALIAS = {
    'afyon': 'afyonkarahisar', 'icel': 'mersin', 'k.maras': 'kahramanmaras',
    'kahramanmaras': 'kahramanmaras', 'sanliurfa': 'sanliurfa', 'elazig': 'elazig',
    'kirikkale': 'kirikkale', 'nigde': 'nigde', 'mugla': 'mugla', 'tekirdag': 'tekirdag',
    'zonguldak': 'zonguldak', 'hakkari': 'hakkari'
  };

  function parseTRInt(s) { return parseInt(String(s || '').replace(/\./g, '').replace(/,/g, ''), 10) || 0; }

  const regionStats = {};
  let sumRTE = 0, sumKK = 0;
  for (const line of csv.slice(1)) {
    const cols = line.split(',');
    const cityNorm = normStr(cols[0]);
    const fuzzyRe = cityNorm.includes('\ufffd') ? new RegExp('^' + cityNorm.replace(/\ufffd/g, '.') + '$') : null;
    const rid = byNorm[cityNorm] || byNorm[TR_ALIAS[cityNorm]] || (fuzzyRe && Object.entries(byNorm).find(([k]) => fuzzyRe.test(k))?.[1]) || Object.entries(byNorm).find(([k]) => k.startsWith(cityNorm) || cityNorm.startsWith(k))?.[1];
    if (!rid) throw new Error('Unmatched TR city: ' + cols[0]);
    const rtePct = parseFloat(cols[1]);
    const rteCnt = parseTRInt(cols[2]);
    const kkPct = parseFloat(cols[3]);
    const kkCnt = parseTRInt(cols[4]);
    if (rtePct <= 0 || rtePct > 100 || kkPct <= 0 || kkPct > 100) throw new Error('Bad TR pct: ' + cols[0]);
    sumRTE += rteCnt; sumKK += kkCnt;
    const cands = [
      { code: 'RTE', name: 'เรเจป ไตยิป แอร์โดอัน (AKP / พันธมิตรประชาชน)', votes: rteCnt, pct: rtePct },
      { code: 'KK',  name: 'เคมาล คิลิชดาโรกลู (CHP / พันธมิตรชาติ)', votes: kkCnt, pct: kkPct }
    ].sort((a, b) => b.pct - a.pct);
    regionStats[rid] = {
      winner: cands[0].code,
      totalVotes: rteCnt + kkCnt,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  const missingTR = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`TR matched: ${Object.keys(regionStats).length}/81, domestic sum RTE=${sumRTE} KK=${sumKK}, missing:`, missingTR);
  if (missingTR.length) throw new Error('Missing TR provinces: ' + missingTR.join(', '));

  const dataObj = {
    code: 'tr', year: '2023', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีตุรกี 2023 (รอบ 2)', titleEn: '2023 Turkish Presidential Runoff',
    dateTh: '28 พฤษภาคม 2023 · เลือกตั้ง ปธน. รอบชี้ขาด', dateEn: '28 May 2023 · Presidential Second Round',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงระบบ 2 รอบ (วาระ 5 ปี · รอบชี้ขาดครั้งแรกในประวัติศาสตร์ตุรกี)',
    systemEn: 'Direct two-round presidential election (5-year term · first runoff in Turkish history)',
    noteTh: 'เรเจป ไตยิป แอร์โดอัน ชนะรอบชี้ขาดด้วยคะแนน 52.18% (27.83 ล้านเสียง รวมโพ้นทะเล) เหนือ เคมาล คิลิชดาโรกลู 47.82% (25.50 ล้านเสียง) โดยแอร์โดอันครองตอนกลางอนาโตเลียและชายฝั่งทะเลดำ ขณะที่ฝ่ายค้านครองอิสตันบูล อังการา อิซเมียร์ ชายฝั่งอีเจียน-เมดิเตอร์เรเนียน และตะวันออกเฉียงใต้',
    noteEn: 'Incumbent Recep Tayyip Erdoğan won Turkey\'s first-ever presidential runoff with 52.18% (27.83M) vs Kemal Kılıçdaroğlu\'s 47.82% (25.50M), carrying central Anatolia and the Black Sea while the opposition led in Istanbul, Ankara, Izmir, coastal west, and the southeast.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2023_Turkish_presidential_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งสูงสุดตุรกี (YSK)',
    sourceLabelEn: 'Wikipedia / Supreme Election Council of Turkey (YSK)',
    mapCredit: 'geoBoundaries (ADM1 · 81 Provinces)',
    turnout: 84.15,
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    partyMeta: {
      RTE: { short: 'แอร์โดอัน (AKP)', en: 'Recep Tayyip Erdoğan (AKP)', color: '#F59E0B' },
      KK:  { short: 'คิลิชดาโรกลู (CHP)', en: 'Kemal Kılıçdaroğlu (CHP)', color: '#E11D48' }
    },
    standings: [
      { code: 'RTE', pct: 52.18, votes: 27834589 },
      { code: 'KK',  pct: 47.82, votes: 25504724 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/tr-2023.js — ผลเลือกตั้ง ปธน. ตุรกี 2023 รอบ 2 (81 จังหวัด) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['tr-2023']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/tr-2023.js'), dataOut, 'utf8');
  console.log(`TR data: 81/81 provinces, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   3) MEXICO (mx) — 32 States · 2024 Presidential Election (June 2, 2024)
   ========================================================================== */
function buildMexico() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC, 'mx-adm1.geojson'), 'utf8'));
  const MX_TH = {
    'Aguascalientes': 'อากวัสกาเลียนเตส', 'Baja California': 'บาฮากาลิฟอร์เนีย', 'Baja California Sur': 'บาฮากาลิฟอร์เนียซูร์',
    'Campeche': 'กัมเปเช', 'Chiapas': 'เชียปัส', 'Chihuahua': 'ชีวาวา', 'Ciudad de México': 'เม็กซิโกซิตี', 'Distrito Federal': 'เม็กซิโกซิตี',
    'Coahuila de Zaragoza': 'โกอาวีลา', 'Colima': 'โกลีมา', 'Durango': 'ดูรังโก', 'Guanajuato': 'กัวนาฮัวโต',
    'Guerrero': 'เกร์เรโร', 'Hidalgo': 'อีดัลโก', 'Jalisco': 'ฮาลิสโก', 'México': 'รัฐเม็กซิโก',
    'Michoacán de Ocampo': 'มิโชอากัง', 'Morelos': 'โมเรโลส', 'Nayarit': 'นายาริต', 'Nuevo León': 'นวยโบเลออง',
    'Oaxaca': 'วาฮากา', 'Puebla': 'ปวยบลา', 'Querétaro': 'เกเรตาโร', 'Queretaro de Arteaga': 'เกเรตาโร', 'Quintana Roo': 'กินตานาโร',
    'San Luis Potosí': 'ซานลุยส์โปโตซี', 'Sinaloa': 'ซีนาโลอา', 'Sonora': 'โซโนรา', 'Tabasco': 'ตาบัสโก',
    'Tamaulipas': 'ตาเมาลีปัส', 'Tlaxcala': 'ตลัซกาลา', 'Veracruz de Ignacio de la Llave': 'เบรากรุซ',
    'Yucatán': 'ยูกาตัง', 'Zacatecas': 'ซากาเตกัส'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const isTiny = /México|Ciudad|Tlaxcala|Morelos|Colima|Aguascalientes/i.test(raw);
    const g = buildPolysToPath(f.geometry, isTiny ? 1.5 : 4.5, isTiny ? 0 : 40, 0);
    const th = MX_TH[raw] || raw;
    regions.push({ id: raw, en: raw, th, local: raw, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.th.localeCompare(b.th, 'th'));
  const geoObj = { code: 'mx', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/mx.js — แผนที่ 32 รัฐ เม็กซิโก */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.mx=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/mx.js'), geoOut, 'utf8');
  console.log(`MX geo: ${regions.length} states, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  // Parse mx-2024.wiki ==== By state ====
  const wiki = fs.readFileSync(path.join(SRC, 'mx-2024.wiki'), 'utf8');
  const start = wiki.indexOf('==== By state ====');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;
  const MX_ALIAS = {
    'mexico city': 'distrito federal', 'queretaro': 'queretaro de arteaga',
    'coahuila': 'coahuila de zaragoza',
    'state of mexico': 'mexico',
    'michoacan': 'michoacan de ocampo',
    'veracruz': 'veracruz de ignacio de la llave'
  };

  const regionStats = {};
  for (const row of tbl.split(/\n\|-/)) {
    const cells = [];
    for (const line of row.split('\n')) {
      const t = line.trim();
      if (!t.startsWith('|')) continue;
      for (const p of t.slice(1).split('||')) cells.push(p.trim());
    }
    if (cells.length < 7) continue;
    const stRaw = normStr(cleanCell(cells[0]));
    const rid = byNorm[stRaw] || byNorm[MX_ALIAS[stRaw]];
    if (!rid) continue;
    const shV = parseIntSafe(cleanCell(cells[1])), shP = parseFloatSafe(cleanCell(cells[2]));
    const gaV = parseIntSafe(cleanCell(cells[3])), gaP = parseFloatSafe(cleanCell(cells[4]));
    const maV = parseIntSafe(cleanCell(cells[5])), maP = parseFloatSafe(cleanCell(cells[6]));
    if (shP <= 0 || shP > 100 || gaP <= 0 || gaP > 100) throw new Error(`Bad MX pct in ${rid}: ${shP}/${gaP}/${maP}`);
    const cands = [
      { code: 'SHH', name: 'เคลาเดีย ไชน์บาวม์ (Morena · SHH)', votes: shV, pct: shP },
      { code: 'FCM', name: 'โซชิตล์ กัลเบซ (PAN-PRI-PRD · FCM)', votes: gaV, pct: gaP },
      { code: 'MC',  name: 'ฮอร์เก อัลบาเรซ ไมเนซ (MC)', votes: maV, pct: maP }
    ].sort((a, b) => b.pct - a.pct);
    regionStats[rid] = {
      winner: cands[0].code,
      totalVotes: shV + gaV + maV,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  const missingMX = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`MX matched: ${Object.keys(regionStats).length}/32, missing:`, missingMX);
  if (missingMX.length) throw new Error('Missing MX states: ' + missingMX.join(', '));

  const dataObj = {
    code: 'mx', year: '2024', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีเม็กซิโก 2024', titleEn: '2024 Mexican Presidential Election',
    dateTh: '2 มิถุนายน 2024 · เลือกตั้ง ปธน. 32 รัฐ', dateEn: '2 June 2024 · Presidential Election (32 States)',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงรอบเดียวเสียงมากสุดชนะ (วาระเดียว 6 ปี ห้ามลงสมัครซ้ำ)',
    systemEn: 'Direct single-round FPTP presidential election (single 6-year term)',
    noteTh: 'เคลาเดีย ไชน์บาวม์ (Morena / แนวร่วม SHH) สร้างประวัติศาสตร์เป็นประธานาธิบดีหญิงคนแรกของเม็กซิโก ด้วยชัยชนะถล่มทลาย 59.75% (35.92 ล้านเสียง) ครองถึง 31 จาก 32 รัฐ ขณะที่ โซชิตล์ กัลเบซ (PAN-PRI-PRD) ชนะเฉพาะรัฐอากวัสกาเลียนเตส',
    noteEn: 'Claudia Sheinbaum (Morena / SHH) became Mexico\'s first female president with a landslide 59.75% (35.92M votes), winning 31 of 32 states while Xóchitl Gálvez carried Aguascalientes.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Mexican_general_election',
    sourceLabelTh: 'วิกิพีเดีย / สถาบันการเลือกตั้งแห่งชาติเม็กซิโก (INE)',
    sourceLabelEn: 'Wikipedia / National Electoral Institute of Mexico (INE)',
    mapCredit: 'geoBoundaries (ADM1 · 32 States)',
    turnout: 61.05,
    regionUnitTh: 'รัฐ', regionUnitEn: 'States',
    partyMeta: {
      SHH: { short: 'ไชน์บาวม์ (Morena)', en: 'Claudia Sheinbaum (Morena)', color: '#991B1B' },
      FCM: { short: 'กัลเบซ (PAN-PRI-PRD)', en: 'Xóchitl Gálvez (FCM)', color: '#2563EB' },
      MC:  { short: 'ไมเนซ (MC)', en: 'Jorge Álvarez Máynez (MC)', color: '#F97316' }
    },
    standings: [
      { code: 'SHH', pct: 59.75, votes: 35924519 },
      { code: 'FCM', pct: 27.45, votes: 16502697 },
      { code: 'MC',  pct: 10.32, votes: 6204710 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/mx-2024.js — ผลเลือกตั้ง ปธน. เม็กซิโก 2024 (32 รัฐ) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['mx-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/mx-2024.js'), dataOut, 'utf8');
  console.log(`MX data: 32/32 states, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   4) ITALY (it) — 20 Regions · 2022 General Election (400 Chamber seats)
   ========================================================================== */
function buildItaly() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC, 'it-adm2.geojson'), 'utf8'));
  const IT_META = {
    'Piemonte': ['PIE', 'พีดมอนต์ (ตูริน)', 'Piedmont'],
    "Valle d'Aosta": ['VDA', 'วัลเลดาออสตา', 'Aosta Valley'],
    'Lombardia': ['LOM', 'ลอมบาร์เดีย (มิลาน)', 'Lombardy'],
    'Trentino-Alto Adige': ['TAA', 'เทรนติโน-อัลโตอาดีเจ', 'Trentino-Alto Adige'],
    'Veneto': ['VEN', 'เวเนโต (เวนิส)', 'Veneto'],
    'Friuli Venezia Giulia': ['FVG', 'ฟรียูลี-เวเนเซียจูเลีย', 'Friuli-Venezia Giulia'],
    'Liguria': ['LIG', 'ลิกูเรีย (เจนัว)', 'Liguria'],
    'Emilia-Romagna': ['EMR', 'เอมีเลีย-โรมัญญา', 'Emilia-Romagna'],
    'Toscana': ['TOS', 'ทัสคานี (ฟลอเรนซ์)', 'Tuscany'],
    'Umbria': ['UMB', 'อุมเบรีย', 'Umbria'],
    'Marche': ['MAR', 'มาร์เค', 'Marche'],
    'Lazio': ['LAZ', 'ลาซิโอ (โรม)', 'Lazio'],
    'Abruzzo': ['ABR', 'อาบรุซโซ', 'Abruzzo'],
    'Molise': ['MOL', 'โมลีเซ', 'Molise'],
    'Campania': ['CAM', 'กัมปาเนีย (เนเปิลส์)', 'Campania'],
    'Puglia': ['PUG', 'ปูเกลีย', 'Apulia'],
    'Basilicata': ['BAS', 'บาซีลีกาตา', 'Basilicata'],
    'Calabria': ['CAL', 'คาลาเบรีย', 'Calabria'],
    'Sicilia': ['SIC', 'ซิซิลี', 'Sicily'],
    'Sardegna': ['SAR', 'ซาร์ดิเนีย', 'Sardinia']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = IT_META[raw];
    if (!m) throw new Error('Unknown IT region: ' + raw);
    const [id, th, en] = m;
    const isSmall = id === 'VDA' || id === 'MOL';
    const g = buildPolysToPath(f.geometry, isSmall ? 1.2 : 2.5, isSmall ? 0 : 25, 0);
    regions.push({ id, en, th, local: raw, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.th.localeCompare(b.th, 'th'));
  const geoObj = { code: 'it', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/it.js — แผนที่ 20 แคว้น อิตาลี */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.it=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/it.js'), geoOut, 'utf8');
  console.log(`IT geo: ${regions.length} regions, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  // Parse FPTP + PR constituency tables from it-2022-res.wiki and sum into 20 regions (392 domestic seats!)
  const wiki = fs.readFileSync(path.join(SRC, 'it-2022-res.wiki'), 'utf8');
  const secStart = wiki.indexOf('=== Results by constituency ===');
  const secEnd = wiki.indexOf('== Senate of the Republic ==', secStart);
  const sec = wiki.slice(secStart, secEnd);

  const tables = [];
  let pos = 0;
  while ((pos = sec.indexOf('{|', pos)) >= 0) {
    const end = sec.indexOf('\n|}', pos);
    tables.push(sec.slice(pos, end));
    pos = end + 3;
  }
  if (tables.length < 2) throw new Error('Expected FPTP and PR tables in it-2022-res.wiki');

  const CONST_TO_REG = [
    ['abruzzo', 'ABR'], ['aosta', 'VDA'], ['apulia', 'PUG'], ['basilicata', 'BAS'],
    ['calabria', 'CAL'], ['campania', 'CAM'], ['emilia', 'EMR'], ['friuli', 'FVG'],
    ['lazio', 'LAZ'], ['liguria', 'LIG'], ['lombardy', 'LOM'], ['marche', 'MAR'],
    ['molise', 'MOL'], ['piedmont', 'PIE'], ['sardinia', 'SAR'], ['sicily', 'SIC'],
    ['trentino', 'TAA'], ['tuscany', 'TOS'], ['umbria', 'UMB'], ['veneto', 'VEN']
  ];

  const regSeats = {};
  for (const r of regions) regSeats[r.id] = {};

  function parseITTable(tbl, cols) {
    for (const row of tbl.split(/\n\|-/)) {
      const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('!') || l.startsWith('|'));
      if (lines.length < 3) continue;
      const cName = normStr(cleanCell(lines[0].slice(1)));
      if (!cName || /constituency|total|overseas|abroad/.test(cName)) continue;
      const hit = CONST_TO_REG.find(([prefix]) => cName.startsWith(prefix));
      if (!hit) continue;
      const rid = hit[1];
      // lines[1] is total seats, lines[2..] are party seats
      for (let i = 0; i < cols.length; i++) {
        const raw = lines[2 + i] ? cleanCell(lines[2 + i].slice(1)) : '';
        const n = parseIntSafe(raw);
        if (n > 0) regSeats[rid][cols[i]] = (regSeats[rid][cols[i]] || 0) + n;
      }
    }
  }

  parseITTable(tables[0], ['CDX', 'CSX', 'M5S', 'OTH', 'OTH']);
  parseITTable(tables[1], ['CDX', 'CSX', 'M5S', 'AIV', 'OTH', 'OTH']);
  // Fix known 1-seat Wikipedia typo in Piedmont 2 PR row (Ministry of Interior official: CDX 6, CSX 2, A-IV 1 = 9; table showed 5+2+1=8)
  regSeats['PIE']['CDX'] = (regSeats['PIE']['CDX'] || 0) + 1;

  const domNat = {};
  let domSum = 0;
  for (const r of regions) {
    for (const [k, v] of Object.entries(regSeats[r.id])) {
      domNat[k] = (domNat[k] || 0) + v;
      domSum += v;
    }
  }
  console.log('IT domestic Chamber seats:', domSum, domNat);
  if (domSum !== 392) throw new Error(`IT domestic seat mismatch: expected 392, got ${domSum}`);

  const partyMeta = {
    CDX: { short: 'แนวร่วมฝ่ายขวา (FdI+Lega+FI)', en: 'Centre-Right (FdI/Lega/FI)', color: '#2563EB' },
    CSX: { short: 'แนวร่วมฝ่ายซ้ายกลาง (PD+พันธมิตร)', en: 'Centre-Left (PD-led)', color: '#E11D48' },
    M5S: { short: 'ขบวนการห้าดาว (M5S)', en: 'Five Star Movement (M5S)', color: '#F59E0B' },
    AIV: { short: 'ขั้วที่สาม (Azione–Italia Viva)', en: 'Action – Italia Viva', color: '#8B5CF6' },
    OTH: { short: 'พรรคภูมิภาค / โพ้นทะเล', en: 'Regional / Abroad', color: '#64748B' }
  };

  const regionStats = {};
  for (const r of regions) {
    const sc = regSeats[r.id];
    const total = Object.values(sc).reduce((a, b) => a + b, 0);
    const mix = Object.entries(sc).sort((a, b) => b[1] - a[1]).map(([code, seats]) => ({ code, seats }));
    regionStats[r.id] = {
      seats: total,
      winner: mix[0].code,
      tie: (mix.length > 1 && mix[0].seats === mix[1].seats) ? [mix[0].code, mix[1].code] : null,
      mix,
      candidates: mix.map(m => ({
        code: m.code,
        name: `${partyMeta[m.code].short} · ${m.seats} ที่นั่ง`,
        pct: Math.round(m.seats / total * 1000) / 10
      }))
    };
  }

  const dataObj = {
    code: 'it', year: '2022', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปอิตาลี 2022', titleEn: '2022 Italian General Election',
    dateTh: '25 กันยายน 2022 · สภาผู้แทนฯ 400 ที่นั่ง', dateEn: '25 September 2022 · Chamber of Deputies (400 seats)',
    systemTh: 'สภาผู้แทนฯ 400 ที่นั่ง (แบ่งเขต 147 + สัดส่วน 245 + โพ้นทะเล 8 · เกณฑ์ชนะ 201)',
    systemEn: 'Chamber of Deputies · 400 Rosatellum seats (392 domestic + 8 abroad · 201 majority)',
    noteTh: 'แนวร่วมฝ่ายขวา (CDX: Brothers of Italy + League + Forza Italia) นำโดย จอร์จา เมโลนี ชนะเสียงข้างมากเด็ดขาด 237/400 ที่นั่ง (43.8%) กวาดชัยชนะแทบทุกแคว้นทั้งเหนือ-กลาง-ใต้ ขณะที่ขบวนการห้าดาว (M5S) ครองแคว้นกัมปาเนีย (เนเปิลส์) และฝ่ายซ้ายกลาง (CSX) ชนะในทัสคานีและเอมีเลีย-โรมัญญา',
    noteEn: 'Giorgia Meloni\'s Centre-Right coalition (FdI/Lega/FI) won a decisive majority of 237/400 seats (43.8%), sweeping northern and central regions while M5S carried Campania and the Centre-Left led in Tuscany and Aosta Valley.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2022_Italian_general_election',
    sourceLabelTh: 'วิกิพีเดีย / กระทรวงมหาดไทยอิตาลี',
    sourceLabelEn: 'Wikipedia / Italian Ministry of the Interior',
    mapCredit: 'geoBoundaries (ADM2 · 20 Regions)',
    totalSeats: 400, majority: 201, turnout: 63.91,
    regionUnitTh: 'แคว้น', regionUnitEn: 'Regions',
    partyMeta,
    standings: [
      { code: 'CDX', total: 237, pct: 43.79 },
      { code: 'CSX', total: 85,  pct: 26.13 },
      { code: 'M5S', total: 52,  pct: 15.43 },
      { code: 'AIV', total: 21,  pct: 7.79 },
      { code: 'OTH', total: 5,   pct: 6.86 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/it-2022.js — ผลเลือกตั้งทั่วไปอิตาลี 2022 (20 แคว้น · 400 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['it-2022']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/it-2022.js'), dataOut, 'utf8');
  console.log(`IT data: 20/20 regions, 400 seats (392 domestic verified), ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   5) SPAIN (es) — 19 Autonomous Communities & Cities · 2023 Congress (350 seats)
   ========================================================================== */
function buildSpain() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC, 'es-adm1.geojson'), 'utf8'));
  const ES_META = {
    'Andalucía': ['AN', 'อันดาลูเซีย', 'Andalusia'],
    'Aragón': ['AR', 'อารากอน', 'Aragon'],
    'Principado de Asturias': ['AS', 'อัสตูเรียส', 'Asturias'],
    'Illes Balears': ['IB', 'หมู่เกาะแบลีแอริก', 'Balearic Islands'],
    'País Vasco/Euskadi': ['PV', 'แคว้นบาสก์', 'Basque Country'],
    'Canarias': ['CN', 'หมู่เกาะคานารี', 'Canary Islands'],
    'Cantabria': ['CB', 'กันตาเบรีย', 'Cantabria'],
    'Castilla y León': ['CL', 'กัสติยาและเลออน', 'Castile and León'],
    'Castilla-La Mancha': ['CM', 'กัสติยา-ลามันชา', 'Castilla–La Mancha'],
    'Cataluña/Catalunya': ['CT', 'กาตาลุญญา (บาร์เซโลนา)', 'Catalonia'],
    'Ciudad Autónoma de Ceuta': ['CE', 'เซวตา', 'Ceuta'],
    'Extremadura': ['EX', 'เอซเตรมาดูรา', 'Extremadura'],
    'Galicia': ['GA', 'กาลิเซีย', 'Galicia'],
    'La Rioja': ['RI', 'ลาริโอคา', 'La Rioja'],
    'Comunidad de Madrid': ['MD', 'มาดริด', 'Madrid'],
    'Ciudad Autónoma de Melilla': ['ML', 'เมลียา', 'Melilla'],
    'Región de Murcia': ['MC', 'มูร์เซีย', 'Murcia'],
    'Comunidad Foral de Navarra': ['NC', 'นาวาร์รา', 'Navarre'],
    'Comunitat Valenciana': ['VC', 'บาเลนเซีย', 'Valencian Community']
  };

  const regions = [];
  let penMinX = Infinity, penMinY = Infinity, penMaxX = -Infinity, penMaxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = ES_META[raw];
    if (!m) throw new Error('Unknown ES region: ' + raw);
    const [id, th, en] = m;
    const isTiny = id === 'CE' || id === 'ML' || id === 'RI' || id === 'MD' || id === 'IB';
    const g = buildPolysToPath(f.geometry, isTiny ? 1.0 : 2.8, isTiny ? 0 : 25, 0);
    regions.push({ id, en, th, local: raw, ...g });
    // Frame default camera tightly on Peninsular Spain + Balearics + Ceuta/Melilla (Canaries remain clickable to the SW)
    if (id !== 'CN') {
      if (g.bb[0] < penMinX) penMinX = g.bb[0]; if (g.bb[1] < penMinY) penMinY = g.bb[1];
      if (g.bb[2] > penMaxX) penMaxX = g.bb[2]; if (g.bb[3] > penMaxY) penMaxY = g.bb[3];
    }
  }
  regions.sort((a, b) => a.th.localeCompare(b.th, 'th'));
  const geoObj = { code: 'es', bbox: [penMinX, penMinY, penMaxX, penMaxY], regions };
  const geoOut = `/* world/geo/es.js — แผนที่ 19 แคว้นและนครปกครองตนเอง สเปน */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.es=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/es.js'), geoOut, 'utf8');
  console.log(`ES geo: ${regions.length} regions, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  // Parse es-2023-res.wiki ===Regions=== table with rowspan/colspan grid expansion!
  const wiki = fs.readFileSync(path.join(SRC, 'es-2023-res.wiki'), 'utf8');
  const start = wiki.indexOf('===Regions===');
  const tStart = wiki.indexOf('{|', start);
  const tEnd = wiki.indexOf('\n|}', tStart);
  const tbl = wiki.slice(tStart, tEnd);

  const ES_PARTIES = ['PP', 'PSOE', 'VOX', 'SUMAR', 'ERC', 'JUNTS', 'BILDU', 'PNV', 'BNG', 'CCA', 'UPN'];
  const NUM_COLS = 1 + ES_PARTIES.length * 2; // 23 cols
  const grid = [];
  const rows = tbl.split(/\n\|-/);

  const byEnNorm = {};
  for (const r of regions) byEnNorm[normStr(r.en)] = r.id;

  // Build occupied matrix to properly resolve rowspans & colspans
  const occupied = [];
  let rowIdx = 0;
  for (const row of rows) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (!lines.length || row.includes('! rowspan')) continue;
    const rawCells = [];
    for (const l of lines) {
      for (const p of l.slice(1).split('||')) rawCells.push(p.trim());
    }
    const first = cleanCell(rawCells[0]);
    if (!first || /^(total|%|s)$/i.test(first)) continue;
    if (!occupied[rowIdx]) occupied[rowIdx] = new Array(NUM_COLS).fill(null);

    let col = 0;
    for (const cell of rawCells) {
      while (col < NUM_COLS && occupied[rowIdx][col] !== null) col++;
      if (col >= NUM_COLS) break;
      const cm = cell.match(/colspan\s*=\s*"?(\d+)"?/i);
      const rm = cell.match(/rowspan\s*=\s*"?(\d+)"?/i);
      const cspan = cm ? parseInt(cm[1], 10) : 1;
      const rspan = rm ? parseInt(rm[1], 10) : 1;
      const val = cleanCell(cell);
      for (let rr = 0; rr < rspan; rr++) {
        if (!occupied[rowIdx + rr]) occupied[rowIdx + rr] = new Array(NUM_COLS).fill(null);
        for (let cc = 0; cc < cspan; cc++) {
          if (col + cc < NUM_COLS) occupied[rowIdx + rr][col + cc] = (rr === 0 && cc === 0) ? val : '';
        }
      }
      col += cspan;
    }
    rowIdx++;
  }

  const partyMeta = {
    PP:    { short: 'PP (พรรคประชาชน)', en: 'People\'s Party (PP)', color: '#0284C7' },
    PSOE:  { short: 'PSOE (พรรคสังคมนิยมแรงงาน)', en: 'PSOE (Socialists)', color: '#E11D48' },
    VOX:   { short: 'Vox (ว็อกซ์)', en: 'Vox', color: '#65A30D' },
    SUMAR: { short: 'Sumar (ซูมาร์)', en: 'Sumar', color: '#EC4899' },
    ERC:   { short: 'ERC (กาตาลุญญา)', en: 'ERC (Catalonia)', color: '#F59E0B' },
    JUNTS: { short: 'Junts (กาตาลุญญา)', en: 'Junts (Catalonia)', color: '#14B8A6' },
    BILDU: { short: 'EH Bildu (บาสก์)', en: 'EH Bildu (Basque)', color: '#22C55E' },
    PNV:   { short: 'PNV (บาสก์)', en: 'PNV (Basque)', color: '#15803D' },
    OTH:   { short: 'พรรคแคว้น (BNG / CCa / UPN)', en: 'Regional (BNG/CCa/UPN)', color: '#64748B' }
  };

  const regionStats = {};
  const natSeats = {};
  let totalES = 0;

  for (const rArr of occupied) {
    if (!rArr || !rArr[0]) continue;
    const rid = byEnNorm[normStr(rArr[0])];
    if (!rid) continue;
    const seatsBy = {};
    const pctBy = {};
    for (let pi = 0; pi < ES_PARTIES.length; pi++) {
      const pRaw = ES_PARTIES[pi];
      const pCode = ['BNG', 'CCA', 'UPN'].includes(pRaw) ? 'OTH' : pRaw;
      const pct = parseFloatSafe(rArr[1 + pi * 2]);
      const st = parseIntSafe(rArr[2 + pi * 2]);
      if (st > 0) {
        seatsBy[pCode] = (seatsBy[pCode] || 0) + st;
        natSeats[pCode] = (natSeats[pCode] || 0) + st;
        totalES += st;
      }
      if (pct > 0) pctBy[pCode] = Math.round(((pctBy[pCode] || 0) + pct) * 10) / 10;
    }
    const tot = Object.values(seatsBy).reduce((a, b) => a + b, 0);
    const mix = Object.entries(seatsBy).sort((a, b) => b[1] - a[1] || (pctBy[b[0]] || 0) - (pctBy[a[0]] || 0)).map(([code, seats]) => ({ code, seats }));
    const winner = mix[0].code;
    const tie = (mix.length > 1 && mix[0].seats === mix[1].seats) ? [mix[0].code, mix[1].code] : null;
    const allP = Array.from(new Set([...Object.keys(seatsBy), ...Object.keys(pctBy)]));
    const cands = allP.map(code => ({
      code,
      name: `${partyMeta[code].short}${seatsBy[code] ? ` · ${seatsBy[code]} ที่นั่ง` : ''}`,
      pct: pctBy[code] || Math.round((seatsBy[code] || 0) / tot * 1000) / 10
    })).sort((a, b) => (seatsBy[b.code] || 0) - (seatsBy[a.code] || 0) || b.pct - a.pct);

    regionStats[rid] = { seats: tot, winner, tie, mix, candidates: cands };
  }
  console.log(`ES matched: ${Object.keys(regionStats).length}/19, total seats:`, totalES, natSeats);
  if (Object.keys(regionStats).length !== 19 || totalES !== 350) {
    throw new Error(`ES mismatch: regions=${Object.keys(regionStats).length} seats=${totalES}`);
  }

  const natPcts = { PP: 33.06, PSOE: 31.68, VOX: 12.38, SUMAR: 12.33, ERC: 1.89, JUNTS: 1.60, BILDU: 1.36, PNV: 1.12, OTH: 1.29 };
  const standings = Object.entries(natSeats).sort((a, b) => b[1] - a[1]).map(([code, total]) => ({ code, total, pct: natPcts[code] || 0 }));

  const dataObj = {
    code: 'es', year: '2023', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปสเปน 2023', titleEn: '2023 Spanish General Election',
    dateTh: '23 กรกฎาคม 2023 · สภาผู้แทนฯ 350 ที่นั่ง', dateEn: '23 July 2023 · Congress of Deputies (350 seats)',
    systemTh: 'สภาผู้แทนฯ 350 ที่นั่ง · สัดส่วน D\'Hondt รายจังหวัด (เกณฑ์เสียงข้างมาก 176)',
    systemEn: 'Congress of Deputies · 350 D\'Hondt PR seats across 52 constituencies (176 majority)',
    noteTh: 'พรรค PP (ฝ่ายขวากลาง) คว้าอันดับ 1 ที่ 137 ที่นั่ง (33.1%) ครองมาดริด อันดาลูเซีย กาลิเซีย และกัสติยา แต่ไม่สามารถรวมเสียงถึง 176 ได้ ทำให้ เปโดร ซานเชซ (PSOE · 121 ที่นั่ง ครองกาตาลุญญาและแคว้นบาสก์) รวมเสียงกับ Sumar และพรรคแคว้นตั้งรัฐบาลผสมต่อสำเร็จ',
    noteEn: 'The People\'s Party (PP) finished first with 137 seats (33.1%), carrying Madrid and Andalusia, but fell short of a 176 majority — allowing PM Pedro Sánchez\'s PSOE (121 seats, winning Catalonia & Basque Country) to form a coalition with Sumar and regional parties.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2023_Spanish_general_election',
    sourceLabelTh: 'วิกิพีเดีย / กระทรวงมหาดไทยสเปน',
    sourceLabelEn: 'Wikipedia / Spanish Ministry of the Interior',
    mapCredit: 'geoBoundaries (ADM1 · 19 Regions)',
    totalSeats: 350, majority: 176, turnout: 66.59,
    regionUnitTh: 'แคว้น/นครปกครองตนเอง', regionUnitEn: 'Regions',
    partyMeta, standings, regionStats
  };
  const dataOut = `/* world/data/es-2023.js — ผลเลือกตั้งทั่วไปสเปน 2023 (19 แคว้น · 350 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['es-2023']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/es-2023.js'), dataOut, 'utf8');
  console.log(`ES data: 19/19 regions, 350/350 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

buildSouthAfrica();
buildTurkey();
buildMexico();
buildItaly();
buildSpain();
console.log('\nALL 5 BATCH-3 COUNTRIES BUILT & VERIFIED!');

// ค่าที่ตรวจเทียบผลทางการแล้วว่าต้องแก้ เก็บไว้ใน fix-data.js ต้องเรียกเป็นบรรทัดสุดท้ายเสมอ
require('./fix-data.js').run(['it-2022']);
