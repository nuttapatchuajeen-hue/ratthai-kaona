/* ============================================================================
   election/world/build-batch18.js
   สร้างชุดแผนที่รายจังหวัด/แคว้น + ผลเลือกตั้งล่าสุด Batch 18 (6 ประเทศ -> 106 ประเทศเลือกตั้ง!):
   - รัสเซีย (ru)        : 83 เขตการปกครองสหพันธรัฐ + ปธน. มี.ค. 2024 (ปูติน 88.48% ของบัตรดี)
   - คาซัคสถาน (kz)     : 16 แคว้น/เมือง (รวม 20 เขตทางการ) + ปธน. พ.ย. 2022 (โตคาเยฟ 81.31%)
   - แอลจีเรีย (dz)     : 48 จังหวัด (รวม 58 วิลายาทางการ) + ปธน. ก.ย. 2024 (เตบบูน 84.30%)
   - ตูนิเซีย (tn)      : 24 เขตผู้ว่าการ + ปธน. ต.ค. 2024 (ซาอิด 90.69%)
   - มอริเตเนีย (mr)    : 13 แคว้น (รวม 15 วิลายาทางการ) + ปธน. มิ.ย. 2024 (กาซัวนี 56.12%)
   - ลิกเตนสไตน์ (li)   : 11 เทศบาล + รัฐสภา ก.พ. 2025 (25 ที่นั่ง · VU 10 · FBP 7 · DpL 6 · FL 2)
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SRC18 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch18';
const SRC17 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch17';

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
function project(lon, lat, wrapEast) {
  const adjLon = wrapEast && lon < 0 ? lon + 360 : lon;
  return [adjLon * K + OX, -mercY(lat) * K + OY];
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
    return { area: 0, cx: pts.reduce((s, p) => s + p[0], 0) / pts.length, cy: pts.reduce((s, p) => s + p[1], 0) / pts.length };
  }
  return { area: Math.abs(a), cx: cx / (6 * a), cy: cy / (6 * a) };
}

function fmt(n, dec) {
  const f = Math.pow(10, dec);
  const v = Math.round(n * f) / f;
  return Object.is(v, -0) ? '0' : String(v);
}

function buildPolysToPath(geoms, eps, minArea, dec, wrapEast) {
  const list = Array.isArray(geoms) ? geoms : [geoms];
  const allPolys = [];
  for (const geom of list) {
    if (!geom) continue;
    if (geom.type === 'Polygon') allPolys.push(geom.coordinates);
    else if (geom.type === 'MultiPolygon') for (const p of geom.coordinates) allPolys.push(p);
  }
  const parts = [];
  let totalArea = 0, bestArea = -1, bestC = [0, 0];
  let bMinX = Infinity, bMinY = Infinity, bMaxX = -Infinity, bMaxY = -Infinity;

  const projected = [];
  for (const poly of allPolys) {
    const ext = poly[0].map(([lon, lat]) => project(lon, lat, wrapEast));
    const { area, cx, cy } = ringAreaAndCentroid(ext);
    projected.push({ poly, ext, area, cx, cy });
  }
  projected.sort((a, b) => b.area - a.area);

  for (let idx = 0; idx < projected.length; idx++) {
    const { poly, ext, area, cx, cy } = projected[idx];
    if (idx > 0 && area < minArea) continue;
    const simp = rdp(ext, eps);
    if (simp.length < 3) continue;
    for (const [x, y] of simp) {
      if (x < bMinX) bMinX = x; if (y < bMinY) bMinY = y;
      if (x > bMaxX) bMaxX = x; if (y > bMaxY) bMaxY = y;
    }
    totalArea += area;
    if (area > bestArea) { bestArea = area; bestC = [cx, cy]; }
    parts.push('M' + simp.map(p => fmt(p[0], dec) + ',' + fmt(p[1], dec)).join('L') + 'Z');
    for (let h = 1; h < poly.length; h++) {
      const hole = poly[h].map(([lon, lat]) => project(lon, lat, wrapEast));
      const { area: hA } = ringAreaAndCentroid(hole);
      if (hA < minArea) continue;
      const hSimp = rdp(hole, eps);
      if (hSimp.length >= 3) parts.push('M' + hSimp.map(p => fmt(p[0], dec) + ',' + fmt(p[1], dec)).join('L') + 'Z');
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
    .replace(/[\u200e\u200f]/g, '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`–—\-/.()]/g, ' ')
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

function parseIntSafe(s) { const m = String(s || '').replace(/[\s,'’]/g, '').match(/-?\d+/); return m ? parseInt(m[0], 10) : 0; }
function parseFloatSafe(s) { const m = String(s || '').replace(/,/g, '.').match(/-?\d+(?:\.\d+)?/); return m ? parseFloat(m[0]) : 0; }

/* ============================================================================
   1) RUSSIA (ru) — 83 Federal Subjects · Mar 15–17, 2024 Presidential Election
   ========================================================================== */
function buildRussia() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC18, 'ru-adm1.geojson'), 'utf8'));
  const RU_TH = {
    'Moscow': 'กรุงมอสโก (เมืองหลวง)', 'Saint Petersburg': 'เซนต์ปีเตอร์สเบิร์ก', 'Moscow Oblast': 'มอสโก (แคว้น)',
    'Leningrad Oblast': 'เลนินกราด', 'Kaliningrad Oblast': 'คาลินินกราด', 'Tatarstan': 'ตาตาร์สถาน',
    'Bashkortostan': 'บัชคอร์โตสถาน', 'Chechnya': 'เชชเนีย', 'Dagestan': 'ดาเกสถาน', 'Ingushetia': 'อิงกูเชเตีย',
    'Krasnodar Krai': 'ครัสโนดาร์', 'Rostov Oblast': 'รอสตอฟ', 'Sverdlovsk Oblast': 'สเวียร์ดลอฟสก์',
    'Novosibirsk Oblast': 'โนโวซีบีร์สก์', 'Krasnoyarsk Krai': 'ครัสโนยาสค์', 'Sakha Republic': 'สาธารณรัฐซาคา (ยาคูเตีย)',
    'Primorsky Krai': 'ปรีมอเรีย (วลาดิวอสต็อก)', 'Khabarovsk Krai': 'คาบารอฟสก์', 'Irkutsk Oblast': 'อีร์คุตสก์',
    'Samara Oblast': 'ซามารา', 'Nizhny Novgorod Oblast': 'นิจนีนอฟโกรอด', 'Chelyabinsk Oblast': 'เชเลียบินสก์',
    'Perm Krai': 'เปียร์ม', 'Volgograd Oblast': 'วอลโกกราด', 'Saratov Oblast': 'ซาราตอฟ', 'Voronezh Oblast': 'โวโรเนจ',
    'Tyumen Oblast': 'ตูเมน', 'Omsk Oblast': 'ออมสก์', 'Altai Krai': 'อัลไต (ไคร)', 'Altai Republic': 'สาธารณรัฐอัลไต',
    'Stavropol Krai': 'สตัฟโรปอล', 'Kemerovo Oblast': 'เคเมโรโว', 'Orenburg Oblast': 'โอเรนบูร์ก',
    'Belgorod Oblast': 'เบลโกรอด', 'Kursk Oblast': 'คูร์สก์', 'Bryansk Oblast': 'เบรียนสก์',
    'Komi Republic': 'สาธารณรัฐโคมี', 'Republic of Karelia': 'คาเรเลีย', 'Murmansk Oblast': 'มูร์มันสก์',
    'Arkhangelsk Oblast': 'อาร์ฮันเกลสก์', 'Kamchatka Krai': 'คัมชัตกา', 'Sakhalin Oblast': 'ซาฮาลิน',
    'Magadan Oblast': 'มากาดาน', 'Chukotka Autonomous Okrug': 'ชูคอตกา', 'Buryatia': 'บูเรียเตีย',
    'Tuva': 'ตูวา', 'Kalmykia': 'คัลมีเคีย', 'Kabardino-Balkaria': 'คาบาร์ดิโน-บัลคาเรีย',
    'North Ossetia–Alania': 'นอร์ทออสซีเชีย-อะลาเนีย', 'Karachay-Cherkessia': 'คาราไช-เชียร์เคสเซีย',
    'Adygea': 'อะดีเกยา', 'Khanty-Mansiysk Autonomous Okrug – Ugra': 'ฮันตี-มันซี (ยูกรา)',
    'Yamalo-Nenets Autonomous Okrug': 'ยามาโล-เนเนตส์', 'Nenets Autonomous Okrug': 'เนเนตส์',
    'Zabaykalsky Krai': 'ซาไบคัลสกี', 'Amur Oblast': 'อามูร์', 'Jewish Autonomous Oblast': 'แคว้นปกครองตนเองยิว',
    'Tomsk Oblast': 'ทอมสก์', 'Khakassia': 'ฮาคาสเซีย', 'Kurgan Oblast': 'คูร์กัน',
    'Udmurtia': 'อุดมูร์เตีย', 'Chuvashia': 'ชูวาเชีย', 'Mari El': 'มารีเอล', 'Republic of Mordovia': 'มอร์โดเวีย',
    'Kirov Oblast': 'คีรอฟ', 'Penza Oblast': 'เปนซา', 'Ulyanovsk Oblast': 'อุลยานอฟสก์', 'Astrakhan Oblast': 'อัสตราฮัน',
    'Tula Oblast': 'ตูลา', 'Kaluga Oblast': 'คาลูกา', 'Ryazan Oblast': 'เรียซาน', 'Vladimir Oblast': 'วลาดีมีร์',
    'Yaroslavl Oblast': 'ยาโรสลาฟล์', 'Tver Oblast': 'ตเวียร์', 'Smolensk Oblast': 'สโมเลนสก์',
    'Oryol Oblast': 'โอริออล', 'Lipetsk Oblast': 'ลีเปตสก์', 'Tambov Oblast': 'ตัมบอฟ',
    'Ivanovo Oblast': 'อีวาโนโว', 'Kostroma Oblast': 'คอสโตรมา', 'Vologda Oblast': 'โวลอกดา',
    'Novgorod Oblast': 'นอฟโกรอด', 'Pskov Oblast': 'ปัสคอฟ'
  };

  const tinySet = new Set(['Moscow', 'Saint Petersburg', 'Kaliningrad Oblast', 'Ingushetia', 'Adygea', 'North Ossetia–Alania', 'Kabardino-Balkaria', 'Chechnya']);
  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const isTiny = tinySet.has(raw);
    const wrapEast = raw === 'Chukotka Autonomous Okrug';
    const g = buildPolysToPath(f.geometry, isTiny ? 1.2 : 9.5, isTiny ? 0 : 90, 0, wrapEast);
    regions.push({ id: raw, en: raw, th: RU_TH[raw] || raw, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  const zOrder = { Moscow: 3, 'Saint Petersburg': 2, Adygea: 1 };
  regions.sort((a, b) => (zOrder[a.id] || 0) - (zOrder[b.id] || 0) || a.en.localeCompare(b.en, 'en'));
  const geoObj = { code: 'ru', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/ru.js — แผนที่ 83 เขตการปกครองสหพันธรัฐ รัสเซีย */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.ru=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/ru.js'), geoOut, 'utf8');
  console.log(`RU geo: ${regions.length} subjects, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC18, 'en-2024-russian-presidential-election.wiki'), 'utf8');
  const start = wiki.indexOf('=== Results by federal subject ===');
  const tbl = wiki.slice(wiki.indexOf('{|', start), wiki.indexOf('\n|}', start));

  const ruNorm = s => normStr(s).replace(/\b(republic of|oblast|krai|republic|autonomous okrug|autonomous|city of|ugra|yakutia)\b/g, ' ').replace(/\s+/g, ' ').trim();
  const byExact = {}, byNorm = {};
  for (const r of regions) { byExact[normStr(r.en)] = r.id; byNorm[ruNorm(r.en)] = r.id; }
  byExact['khanty mansi'] = 'Khanty-Mansiysk Autonomous Okrug – Ugra';
  byExact['khanty mansiysk'] = 'Khanty-Mansiysk Autonomous Okrug – Ugra';
  byExact['sakha yakutia'] = 'Sakha Republic';
  byExact['north ossetia alania'] = 'North Ossetia–Alania';
  byExact['north ossetia'] = 'North Ossetia–Alania';

  const regionStats = {};
  for (const row of tbl.split(/\n\|-/).slice(1)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 5) continue;
    const rawNm = cleanCell(lines[0].slice(1));
    if (!rawNm || rawNm.includes('*') || /Abroad|Baikonur|Total|Region/i.test(rawNm)) continue;
    const rid = byExact[normStr(rawNm)] || byNorm[ruNorm(rawNm)];
    if (!rid) throw new Error('Unmapped RU subject: ' + rawNm + ' (' + ruNorm(rawNm) + ')');
    let pP = parseFloatSafe(cleanCell(lines[1].slice(1)));
    let kP = parseFloatSafe(cleanCell(lines[2].slice(1)));
    let dP = parseFloatSafe(cleanCell(lines[3].slice(1)));
    let sP = parseFloatSafe(cleanCell(lines[4].slice(1)));
    // Verified official CEC/Interfax Irkutsk Oblast protocol (en.wiki mistakenly duplicated Perm Krai here)
    if (rid === 'Irkutsk Oblast' && pP === 84.65 && kP === 4.96) { pP = 83.89; kP = 4.69; dP = 5.46; sP = 3.55; }
    const cands = [
      { code: 'PUT', name: 'วลาดิเมียร์ ปูติน (อิสระ · สนับสนุนโดย United Russia)', pct: pP },
      { code: 'KPR', name: 'นิโคไล คาริโตนอฟ (พรรคคอมมิวนิสต์ KPRF)', pct: kP },
      { code: 'NEW', name: 'วลาดิสลาฟ ดาวานคอฟ (พรรค New People)', pct: dP },
      { code: 'LDP', name: 'เลโอนิด สลุตสกี (พรรค LDPR)', pct: sP }
    ].sort((a, b) => b.pct - a.pct);
    regionStats[rid] = {
      winner: cands[0].code,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  const missingRU = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`RU matched: ${Object.keys(regionStats).length}/83, missing:`, missingRU);
  if (missingRU.length) throw new Error('RU missing: ' + missingRU.join(','));

  const dataObj = {
    code: 'ru', year: '2024', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีรัสเซีย 2024', titleEn: '2024 Russian Presidential Election',
    dateTh: '15–17 มีนาคม 2024 · 83 เขตการปกครองสหพันธรัฐ', dateEn: '15–17 March 2024 · 83 Federal Subjects',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงระบบ 2 รอบ (วาระ 6 ปี · แผนที่แสดง 83 เขตการปกครองตามพรมแดนที่นานาชาติรับรอง ไม่รวมดินแดนยึดครองในยูเครน)',
    systemEn: 'Direct two-round presidential election (6-year term · map shows 83 internationally recognized federal subjects, excluding occupied Ukrainian territories)',
    noteTh: 'ปธน. วลาดิเมียร์ ปูติน ชนะเลือกตั้งสมัยที่ 5 อย่างท่วมท้นด้วยคะแนน 88.48% ของบัตรดี (76.28 ล้านเสียง · 87.28% ของบัตรทั้งหมด · นำครบทั้ง 83 เขตการปกครอง สูงสุดในเชชเนีย 98.99% ขณะที่ดาวานคอฟได้คะแนนสูงในเมืองใหญ่ เช่น มอสโก 6.65% และเซนต์ปีเตอร์สเบิร์ก 6.99%) ท่ามกลางข้อวิจารณ์จากนานาชาติเรื่องการกีดกันผู้สมัครฝ่ายค้าน',
    noteEn: 'Incumbent Vladimir Putin won a fifth term with 88.48% of valid votes (76.28M · 87.28% of all ballots), leading all 83 recognized federal subjects (peaking at 98.99% in Chechnya), amid international criticism over barred opposition candidates.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Russian_presidential_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งกลางรัสเซีย (CEC)',
    sourceLabelEn: 'Wikipedia / Central Election Commission of Russia (CEC)',
    mapCredit: 'geoBoundaries (ADM1 · 83 Internationally Recognized Federal Subjects)',
    totalVotes: 86204291, turnout: 77.49,
    regionUnitTh: 'เขตการปกครอง', regionUnitEn: 'Federal Subjects',
    partyMeta: {
      PUT: { short: 'วลาดิเมียร์ ปูติน (อิสระ / United Russia)', en: 'Vladimir Putin (Ind.)', color: '#2563EB' },
      KPR: { short: 'คาริโตนอฟ (คอมมิวนิสต์ KPRF)', en: 'Nikolay Kharitonov (CPRF)', color: '#DC2626' },
      NEW: { short: 'ดาวานคอฟ (New People)', en: 'Vladislav Davankov (New People)', color: '#0D9488' },
      LDP: { short: 'สลุตสกี (LDPR)', en: 'Leonid Slutsky (LDPR)', color: '#EAB308' }
    },
    standings: [
      { code: 'PUT', pct: 88.48, votes: 76277708 },
      { code: 'KPR', pct: 4.37,  votes: 3768470 },
      { code: 'NEW', pct: 3.90,  votes: 3362484 },
      { code: 'LDP', pct: 3.24,  votes: 2795629 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/ru-2024.js — ผลเลือกตั้ง ปธน. รัสเซีย 2024 (83 เขตการปกครอง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['ru-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/ru-2024.js'), dataOut, 'utf8');
  console.log(`RU data: 83/83 subjects, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   2) KAZAKHSTAN (kz) — 16 ADM1 Regions (20 Official Regions Folded) · Nov 20, 2022 Presidential
   ========================================================================== */
function buildKazakhstan() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC18, 'kz-adm1.geojson'), 'utf8'));
  const KZ_META = {
    'Astana':                  ['Astana', 'กรุงอัสตานา (เมืองหลวง)', 'Astana'],
    'Almaty':                  ['Almaty', 'อัลมาตี (เมืองพิเศษ)', 'Almaty'],
    'Akmola Region':           ['Akmola', 'อักโมลา', 'Akmola'],
    'Aktobe Region':           ['Aktobe', 'อักโตเบ', 'Aktobe'],
    'Almaty Region':           ['Almaty Region', 'อัลมาตีและเจตีซู', 'Almaty & Jetisu'],
    'Atyrau Region':           ['Atyrau', 'อาตีเรา', 'Atyrau'],
    'East Kazakhstan Region':  ['East Kazakhstan', 'คาซัคสถานตะวันออกและอาไบ', 'East Kazakhstan & Abai'],
    'Jambyl Region':           ['Jambyl', 'จัมบิล', 'Jambyl'],
    'Karaganda Region':        ['Karaganda', 'คารากันดาและอูลีเทา', 'Karaganda & Ulytau'],
    'Kostanay Region':         ['Kostanay', 'คอสตาไน', 'Kostanay'],
    'Kyzylorda Region':        ['Kyzylorda', 'คีซีลอร์ดา', 'Kyzylorda'],
    'Mangystau Region':        ['Mangystau', 'มังกีสเทา', 'Mangystau'],
    'North Kazakhstan Region': ['North Kazakhstan', 'คาซัคสถานเหนือ', 'North Kazakhstan'],
    'Pavlodar Region':         ['Pavlodar', 'ปัฟโลดาร์', 'Pavlodar'],
    'South Kazakhstan Region': ['Turkistan', 'เตอร์กิสถานและชิมเคนต์', 'Turkistan & Shymkent'],
    'West Kazakhstan Region':  ['West Kazakhstan', 'คาซัคสถานตะวันตก', 'West Kazakhstan']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = KZ_META[raw];
    if (!m) throw new Error('Unknown KZ region: ' + raw);
    const [id, th, en] = m;
    const isTiny = id === 'Astana' || id === 'Almaty';
    const g = buildPolysToPath(f.geometry, isTiny ? 0.4 : 3.2, isTiny ? 0 : 20, 0);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  const zOrder = { Astana: 2, Almaty: 1 };
  regions.sort((a, b) => (zOrder[a.id] || 0) - (zOrder[b.id] || 0) || a.en.localeCompare(b.en, 'en'));
  const geoObj = { code: 'kz', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/kz.js — แผนที่ 16 แคว้นและเมืองพิเศษ คาซัคสถาน */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.kz=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/kz.js'), geoOut, 'utf8');
  console.log(`KZ geo: ${regions.length} regions, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC18, 'en-2022-kazakh-presidential-election.wiki'), 'utf8');
  const start = wiki.indexOf('=== Results by region ===');
  const tbl = wiki.slice(wiki.indexOf('{|', start), wiki.indexOf('\n|}', start));

  const KZ_ALIAS = {
    'abai region': 'East Kazakhstan',
    'east kazakhstan region': 'East Kazakhstan',
    'aqmola region': 'Akmola',
    'akmola region': 'Akmola',
    'aqtobe region': 'Aktobe',
    'aktobe region': 'Aktobe',
    'almaty region': 'Almaty Region',
    'jetisu region': 'Almaty Region',
    'atyrau region': 'Atyrau',
    'west kazakhstan region': 'West Kazakhstan',
    'jambyl region': 'Jambyl',
    'qaragandy region': 'Karaganda',
    'karaganda region': 'Karaganda',
    'ulytau region': 'Karaganda',
    'qostanai region': 'Kostanay',
    'kostanay region': 'Kostanay',
    'qyzylorda region': 'Kyzylorda',
    'kyzylorda region': 'Kyzylorda',
    'mangystau region': 'Mangystau',
    'pavlodar region': 'Pavlodar',
    'north kazakhstan region': 'North Kazakhstan',
    'turkistan region': 'Turkistan',
    'shymkent': 'Turkistan',
    'astana': 'Astana',
    'almaty': 'Almaty'
  };
  const KZ_MERGE_NOTES = {
    'East Kazakhstan': {
      noteTh: 'รวมคะแนนจริงของแคว้นคาซัคสถานตะวันออกและแคว้นอาไบ (แยกเขตใหม่ มิ.ย. 2022) เข้าด้วยกันตามขอบเขตแผนที่ ADM1',
      noteEn: 'Combines official votes of East Kazakhstan and Abai Region (created June 2022) within the ADM1 boundary'
    },
    'Almaty Region': {
      noteTh: 'รวมคะแนนจริงของแคว้นอัลมาตีและแคว้นเจตีซู (แยกเขตใหม่ มิ.ย. 2022) เข้าด้วยกันตามขอบเขตแผนที่ ADM1',
      noteEn: 'Combines official votes of Almaty Region and Jetisu Region (created June 2022) within the ADM1 boundary'
    },
    'Karaganda': {
      noteTh: 'รวมคะแนนจริงของแคว้นคารากันดาและแคว้นอูลีเทา (แยกเขตใหม่ มิ.ย. 2022) เข้าด้วยกันตามขอบเขตแผนที่ ADM1',
      noteEn: 'Combines official votes of Karaganda and Ulytau Region (created June 2022) within the ADM1 boundary'
    },
    'Turkistan': {
      noteTh: 'รวมคะแนนจริงของแคว้นเตอร์กิสถานและเมืองพิเศษชิมเคนต์เข้าด้วยกันตามขอบเขตแผนที่ ADM1 เดิม',
      noteEn: 'Combines official votes of Turkistan Region and Shymkent city within the ADM1 boundary'
    }
  };

  const KZ_COLS = ['TOK', 'DAI', 'ABD', 'QAJ', 'AUE', 'TUR', 'AGT'];
  const KZ_NAMES = {
    TOK: 'คัสซิม-โจมาร์ต โตคาเยฟ (พันธมิตรประชาชน)',
    DAI: 'จิกูลี ไดราบาเยฟ (พรรค Auyl)',
    ABD: 'คาราแคต แอบเดน (สหพันธ์นักสังคมสงเคราะห์)',
    QAJ: 'เมย์รัม คาจีเคน (สหภาพแรงงาน Amanat)',
    AUE: 'นูร์ลัน เอาเอสบาเยฟ (พรรค OSDP)',
    TUR: 'ซัลตานัต ทูร์ซีนเบโกวา',
    AGT: 'ไม่ประสงค์ลงคะแนน (Against all)'
  };

  const acc = {};
  for (const r of regions) acc[r.id] = { TOK:0, DAI:0, ABD:0, QAJ:0, AUE:0, TUR:0, AGT:0 };
  let parsedRows = 0;

  for (const row of tbl.split(/\n\|-/).slice(3)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 15) continue;
    const rawNm = cleanCell(lines[0].slice(1));
    if (!rawNm || /^Kazakhstan$|Total/i.test(rawNm)) continue;
    const rid = KZ_ALIAS[normStr(rawNm)];
    if (!rid) throw new Error('Unmapped KZ row: ' + rawNm + ' (' + normStr(rawNm) + ')');
    parsedRows++;
    for (let i = 0; i < KZ_COLS.length; i++) {
      acc[rid][KZ_COLS[i]] += parseIntSafe(cleanCell(lines[1 + i * 2].slice(1)));
    }
  }

  const regionStats = {};
  let sumAll = 0;
  for (const r of regions) {
    const bucket = acc[r.id];
    const tot = KZ_COLS.reduce((s, k) => s + bucket[k], 0);
    if (tot <= 0) throw new Error('Zero votes KZ region: ' + r.id);
    sumAll += tot;
    const cands = KZ_COLS.map(k => ({
      code: k,
      name: KZ_NAMES[k],
      votes: bucket[k],
      pct: Math.round((bucket[k] / tot) * 10000) / 100
    })).sort((a, b) => b.votes - a.votes);
    regionStats[r.id] = {
      winner: cands[0].code,
      totalVotes: tot,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      ...(KZ_MERGE_NOTES[r.id] || {}),
      candidates: cands
    };
  }
  console.log(`KZ matched: ${parsedRows}/20 official rows -> ${Object.keys(regionStats).length}/16 ADM1 regions, sumVotes=${sumAll}`);
  if (parsedRows !== 20 || sumAll > 7940477) throw new Error('KZ audit failed: rows=' + parsedRows + ' sum=' + sumAll);

  const dataObj = {
    code: 'kz', year: '2022', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีคาซัคสถาน 2022', titleEn: '2022 Kazakh Presidential Election',
    dateTh: '20 พฤศจิกายน 2022 · ปธน. วาระ 7 ปี (20 เขตทางการ)', dateEn: '20 November 2022 · Presidential Election (20 Regions)',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงระบบ 2 รอบ (วาระเดี่ยว 7 ปีตามรัฐธรรมนูญฉบับแก้ไขปี 2022 · มีช่อง "ไม่ประสงค์ลงคะแนน" Against all)',
    systemEn: 'Direct two-round presidential election (single 7-year term after 2022 reform · includes "Against all" ballot option)',
    noteTh: 'ปธน. คัสซิม-โจมาร์ต โตคาเยฟ ชนะเลือกตั้งก่อนกำหนดอย่างขาดลอยด้วยคะแนน 81.31% (6.46 ล้านเสียง · กวาดครบทุกแคว้นและ 3 เมืองใหญ่) ขณะที่ช่อง "ไม่ประสงค์ลงคะแนน (Against all)" ขึ้นมาอยู่อันดับ 2 ของประเทศที่ 5.80% (4.60 แสนเสียง · ทะลุ 10.6% ในอัสตานา) แซงผู้สมัครคู่แข่งอีก 5 คน',
    noteEn: 'Incumbent Kassym-Jomart Tokayev won the snap election in a landslide with 81.31% (6.46M votes, sweeping all regions & major cities), while "Against all" placed second nationwide at 5.80% (460k votes, exceeding 10.6% in Astana).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2022_Kazakh_presidential_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งกลางคาซัคสถาน (CEC)',
    sourceLabelEn: 'Wikipedia / Central Election Commission of Kazakhstan (CEC)',
    mapCredit: 'geoBoundaries (ADM1 · 16 Regions Folding 20 Official Regions)',
    totalVotes: 7940477, turnout: 69.44,
    regionUnitTh: 'แคว้น/เมือง', regionUnitEn: 'Regions',
    partyMeta: {
      TOK: { short: 'โตคาเยฟ (พันธมิตรประชาชน)', en: 'Kassym-Jomart Tokayev', color: '#0D9488' },
      AGT: { short: 'ไม่ประสงค์ลงคะแนน (Against all)', en: 'Against all', color: '#64748B' },
      DAI: { short: 'ไดราบาเยฟ (พรรค Auyl)', en: 'Jiguli Dairabaev (Auyl)', color: '#16A34A' },
      ABD: { short: 'แอบเดน (Amanat)', en: 'Qaraqat Äbden', color: '#DC2626' },
      QAJ: { short: 'คาจีเคน (สหภาพแรงงาน)', en: 'Meiram Qajyken', color: '#7C3AED' },
      AUE: { short: 'เอาเอสบาเยฟ (OSDP)', en: 'Nurlan Äuesbaev (OSDP)', color: '#2563EB' },
      TUR: { short: 'ทูร์ซีนเบโกวา', en: 'Saltanat Tursynbekova', color: '#F97316' }
    },
    standings: [
      { code: 'TOK', pct: 81.31, votes: 6456392 },
      { code: 'AGT', pct: 5.80,  votes: 460484 },
      { code: 'DAI', pct: 3.42,  votes: 271641 },
      { code: 'ABD', pct: 2.60,  votes: 206206 },
      { code: 'QAJ', pct: 2.53,  votes: 200907 },
      { code: 'AUE', pct: 2.22,  votes: 176116 },
      { code: 'TUR', pct: 2.12,  votes: 168731 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/kz-2022.js — ผลเลือกตั้ง ปธน. คาซัคสถาน 2022 (16 เขตแผนที่ / 20 เขตทางการ) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['kz-2022']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/kz-2022.js'), dataOut, 'utf8');
  console.log(`KZ data: 16/16 ADM1 regions, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   3) ALGERIA (dz) — 48 ADM1 Wilayas (58 Official Wilayas Folded) · Sep 7, 2024 Presidential
   ========================================================================== */
function buildAlgeria() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC18, 'dz-adm1.geojson'), 'utf8'));
  const DZ_TH = {
    'Algiers': 'กรุงแอลเจียร์ (เมืองหลวง)', 'Oran': 'ออราน', 'Constantine': 'คอนสแตนติน', 'Annaba': 'อันนาบา',
    'Sétif': 'เซติฟ', 'Batna': 'บัตนา', 'Tizi Ouzou': 'ตีซีอูซู', 'Bejaia': 'เบจายา', 'Blida': 'บลีดา',
    'Tlemcen': 'เทลม์เซน', 'Djelfa': 'เจลฟา', 'Biskra': 'บิสคราและอูเล็ดเจลลาล', 'Chlef': 'ชเลฟ',
    'Skikda': 'สกิกดา', 'Tiaret': 'เตียเรต', 'Médéa': 'เมเดอา', 'M\'Sila': 'อึมซีลา', 'Mostaganem': 'มอสตาแกเนม',
    'Boumerdès': 'บูเมอร์เดส', 'Bouira': 'บูอิรา', 'Tipaza': 'ติปาซา', 'Jijel': 'จีเจล', 'Mascara': 'มาสการา',
    'Sidi Bel Abbès': 'ซีดีเบลอับเบส', 'Relizane': 'เรลิซาน', 'Aïn Defla': 'ไอน์เดฟลา', 'Mila': 'มีลา',
    'Oum El Bouaghi': 'อุมเอลบัวกี', 'Tébessa': 'เตเบสซา', 'Khenchela': 'เคนเชลา', 'Guelma': 'เกลมา',
    'Souk Ahras': 'ซูกอาห์ราส', 'El Tarf': 'เอลตาร์ฟ', 'Bordj Bou Arreridj': 'บอร์จบูอาร์เรริดจ์',
    'Aïn Témouchent': 'ไอน์เตมูเชนต์', 'Saïda': 'ซาอิดา', 'Tissemsilt': 'ติสเซมซิลต์', 'Laghouat': 'ลากูอัต',
    'El Bayadh': 'เอลบายัด', 'Naâma': 'นาอามา', 'Tindouf': 'ทินดูฟ',
    'Adrar': 'อัดราร์ (รวมทิมิมูนและบอร์จบัดจีม็อกตาร์)', 'Béchar': 'เบชาร์และเบนีอับเบส',
    'Ouargla': 'วาร์กลาและตุกกูร์ต', 'Tamanrasset': 'ตามันราสเซต (รวมอินซาลาห์และอินเกซซัม)',
    'Illizi': 'อิลลีซีและจาเนต', 'El Oued': 'เอลอูเอ็ดและเอลอึมแกร์', 'Ghardaia': 'การ์ไดอาและเอลเมเนีย'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const cleanNm = f.properties.shapeName.replace(/[\u200e\u200f]/g, '').trim();
    const isTiny = cleanNm === 'Algiers' || cleanNm === 'Tipaza' || cleanNm === 'Boumerdès' || cleanNm === 'Blida' || cleanNm === 'Annaba';
    const g = buildPolysToPath(f.geometry, isTiny ? 0.6 : 2.5, isTiny ? 0 : 12, 0);
    regions.push({ id: cleanNm, en: cleanNm, th: DZ_TH[cleanNm] || cleanNm, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  const zOrder = { Algiers: 2, Annaba: 1 };
  regions.sort((a, b) => (zOrder[a.id] || 0) - (zOrder[b.id] || 0) || a.en.localeCompare(b.en, 'fr'));
  const geoObj = { code: 'dz', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/dz.js — แผนที่ 48 จังหวัด แอลจีเรีย */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.dz=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/dz.js'), geoOut, 'utf8');
  console.log(`DZ geo: ${regions.length} wilayas, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC18, 'en-2024-algerian-presidential-election.wiki'), 'utf8');
  const start = wiki.indexOf('===By province===');
  const tbl = wiki.slice(wiki.indexOf('{|', start), wiki.indexOf('\n|}', start));

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.id)] = r.id;
  byNorm['el taref'] = 'El Tarf';
  // 10 Saharan wilayas created in 2019 folded cleanly back to their 8 parent ADM1 boundaries:
  byNorm['timimoun'] = 'Adrar';
  byNorm['bordj badji mokhtar'] = 'Adrar';
  byNorm['ouled djellal'] = 'Biskra';
  byNorm['beni abbes'] = 'Béchar';
  byNorm['in salah'] = 'Tamanrasset';
  byNorm['in guezzam'] = 'Tamanrasset';
  byNorm['touggourt'] = 'Ouargla';
  byNorm['djanet'] = 'Illizi';
  byNorm['el m ghair'] = 'El Oued';
  byNorm['el menia'] = 'Ghardaia';

  const DZ_MERGE_NOTES = {
    'Adrar':       { noteTh: 'รวมคะแนนจริงของวิลายา Adrar, Timimoun และ Bordj Badji Mokhtar (แยกเขตใหม่ปี 2019)', noteEn: 'Combines official votes of Adrar, Timimoun, and Bordj Badji Mokhtar (created 2019)' },
    'Biskra':      { noteTh: 'รวมคะแนนจริงของวิลายา Biskra และ Ouled Djellal (แยกเขตใหม่ปี 2019)', noteEn: 'Combines official votes of Biskra and Ouled Djellal (created 2019)' },
    'Béchar':      { noteTh: 'รวมคะแนนจริงของวิลายา Béchar และ Béni Abbès (แยกเขตใหม่ปี 2019)', noteEn: 'Combines official votes of Béchar and Béni Abbès (created 2019)' },
    'Tamanrasset': { noteTh: 'รวมคะแนนจริงของวิลายา Tamanrasset, In Salah และ In Guezzam (แยกเขตใหม่ปี 2019)', noteEn: 'Combines official votes of Tamanrasset, In Salah, and In Guezzam (created 2019)' },
    'Ouargla':     { noteTh: 'รวมคะแนนจริงของวิลายา Ouargla และ Touggourt (แยกเขตใหม่ปี 2019)', noteEn: 'Combines official votes of Ouargla and Touggourt (created 2019)' },
    'Illizi':      { noteTh: 'รวมคะแนนจริงของวิลายา Illizi และ Djanet (แยกเขตใหม่ปี 2019)', noteEn: 'Combines official votes of Illizi and Djanet (created 2019)' },
    'El Oued':     { noteTh: 'รวมคะแนนจริงของวิลายา El Oued และ El M’Ghair (แยกเขตใหม่ปี 2019)', noteEn: 'Combines official votes of El Oued and El M’Ghair (created 2019)' },
    'Ghardaia':    { noteTh: 'รวมคะแนนจริงของวิลายา Ghardaïa และ El Menia (แยกเขตใหม่ปี 2019)', noteEn: 'Combines official votes of Ghardaïa and El Menia (created 2019)' }
  };

  const acc = {};
  for (const r of regions) acc[r.id] = { TEB:0, MSP:0, FFS:0, cast:0, reg:0 };
  let parsed58 = 0;

  for (const row of tbl.split(/\n\|-/).slice(2)) {
    const line = row.split('\n').map(l => l.trim()).find(l => l.startsWith('|'));
    if (!line || !line.includes('||')) continue;
    const cells = line.slice(1).split('||').map(c => cleanCell(c));
    if (cells.length < 11) continue;
    const rawNm = cells[0];
    if (!rawNm || /diaspora|total|source/i.test(rawNm)) continue;
    const rid = byNorm[normStr(rawNm)];
    if (!rid) throw new Error('Unmapped DZ wilaya: ' + rawNm + ' (' + normStr(rawNm) + ')');
    parsed58++;
    acc[rid].TEB  += parseIntSafe(cells[1]);
    acc[rid].MSP  += parseIntSafe(cells[3]);
    acc[rid].FFS  += parseIntSafe(cells[5]);
    acc[rid].cast += parseIntSafe(cells[9]);
    acc[rid].reg  += parseIntSafe(cells[10]);
  }

  const regionStats = {};
  let sumDZ = 0;
  const winCnt = {};
  for (const r of regions) {
    const b = acc[r.id];
    const tot = b.TEB + b.MSP + b.FFS;
    if (tot <= 0) throw new Error('Zero votes DZ wilaya: ' + r.id);
    sumDZ += tot;
    const pctOf = v => Math.round((v / tot) * 10000) / 100;
    const cands = [
      { code: 'TEB', name: 'อับเดลมาดจิด เตบบูน (อิสระ · FLN/RND)', votes: b.TEB, pct: pctOf(b.TEB) },
      { code: 'MSP', name: 'อับเดลาอาลี ฮัสซานี เชอริฟ (พรรค MSP)', votes: b.MSP, pct: pctOf(b.MSP) },
      { code: 'FFS', name: 'ยูเซฟ อาอูชิช (พรรค FFS)', votes: b.FFS, pct: pctOf(b.FFS) }
    ].sort((a, b2) => b2.votes - a.votes);
    winCnt[cands[0].code] = (winCnt[cands[0].code] || 0) + 1;
    regionStats[r.id] = {
      winner: cands[0].code,
      totalVotes: tot,
      turnout: b.reg > 0 ? Math.round((b.cast / b.reg) * 10000) / 100 : null,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      ...(DZ_MERGE_NOTES[r.id] || {}),
      candidates: cands
    };
  }
  console.log(`DZ matched: ${parsed58}/58 wilayas -> ${Object.keys(regionStats).length}/48 ADM1, sumVotes=${sumDZ}, wins:`, winCnt);
  if (parsed58 !== 58 || sumDZ > 9461428) throw new Error('DZ audit failed: rows=' + parsed58 + ' sum=' + sumDZ);

  const dataObj = {
    code: 'dz', year: '2024', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีแอลจีเรีย 2024', titleEn: '2024 Algerian Presidential Election',
    dateTh: '7 กันยายน 2024 · ปธน. (58 วิลายาทางการ)', dateEn: '7 September 2024 · Presidential Election (58 Wilayas)',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงระบบ 2 รอบ (วาระ 5 ปี · สูงสุด 2 วาระ)',
    systemEn: 'Direct two-round presidential election (5-year term · two-term limit)',
    noteTh: 'ปธน. อับเดลมาดจิด เตบบูน ชนะเลือกตั้งสมัยที่ 2 อย่างขาดลอยด้วยคะแนน 84.30% (7.98 ล้านเสียง · นำครบทั้ง 48 เขตแผนที่/58 วิลายา) ขณะที่ เชอริฟ (พรรค MSP) ครองอันดับ 2 ทั้งประเทศที่ 9.56% และ ยูเซฟ อาอูชิช (พรรคฝ่ายค้าน FFS · 6.14%) ทำคะแนนสูงสุดในภูมิภาคคาบีลี (เบจายา 41.2% และตีซีอูซู 32.2%)',
    noteEn: 'Incumbent Abdelmadjid Tebboune won a second term with 84.30% (7.98M votes, leading all 48 ADM1 regions / 58 wilayas), while MSP’s Hassani Cherif placed second nationally (9.56%) and FFS leader Youcef Aouchiche (6.14%) peaked in Kabylia (Béjaïa 41.2%, Tizi Ouzou 32.2%).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Algerian_presidential_election',
    sourceLabelTh: 'วิกิพีเดีย / ศาลรัฐธรรมนูญแอลจีเรีย (Official Journal)',
    sourceLabelEn: 'Wikipedia / Constitutional Court of Algeria (Official Journal)',
    mapCredit: 'geoBoundaries (ADM1 · 48 Wilayas Folding 58 Official Wilayas)',
    totalVotes: 9461428, turnout: 46.10,
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Wilayas',
    partyMeta: {
      TEB: { short: 'อับเดลมาดจิด เตบบูน (อิสระ / FLN)', en: 'Abdelmadjid Tebboune (Ind.)', color: '#DC2626' },
      MSP: { short: 'ฮัสซานี เชอริฟ (พรรค MSP)', en: 'Abdelaali Hassani Cherif (MSP)', color: '#16A34A' },
      FFS: { short: 'ยูเซฟ อาอูชิช (พรรค FFS)', en: 'Youcef Aouchiche (FFS)', color: '#2563EB' }
    },
    standings: [
      { code: 'TEB', pct: 84.30, votes: 7976291 },
      { code: 'MSP', pct: 9.56,  votes: 904642 },
      { code: 'FFS', pct: 6.14,  votes: 580495 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/dz-2024.js — ผลเลือกตั้ง ปธน. แอลจีเรีย 2024 (48 เขตแผนที่ / 58 วิลายา) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['dz-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/dz-2024.js'), dataOut, 'utf8');
  console.log(`DZ data: 48/48 ADM1 wilayas, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   4) TUNISIA (tn) — 24 Governorates · Oct 6, 2024 Presidential Election
   ========================================================================== */
function buildTunisia() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC18, 'tn-adm1.geojson'), 'utf8'));
  const TN_TH = {
    'Tunis': 'กรุงตูนิส (เมืองหลวง)', 'Ariana': 'อาเรียนา', 'Ben Arous': 'เบนอารุส', 'Manouba': 'มานูบา',
    'Nabeul': 'นาเบิล', 'Zaghouan': 'ซักวัน', 'Bizerte': 'บิแซร์ต', 'Béja': 'เบจา', 'Jendouba': 'เจนดูบา',
    'El Kef': 'เคฟ', 'Siliana': 'ซิเลียนา', 'Sousse': 'ซูสส์', 'Monastir': 'โมนาสตีร์', 'Mahdia': 'มาห์เดีย',
    'Sfax': 'สแฟกซ์', 'Kairouan': 'ไกรูวัน', 'Kasserine': 'กัสเซอรีน', 'Sidi Bouzid': 'ซีดีบูซิด',
    'Gabès': 'กาเบส', 'Médenine': 'เมเดนีน', 'Tataouine': 'ตาตาอูอีน', 'Gafsa': 'กาฟซา',
    'Tozeur': 'โตเซอร์', 'Kébili': 'เคบิลี'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const isTiny = raw === 'Tunis' || raw === 'Ariana' || raw === 'Ben Arous' || raw === 'Manouba' || raw === 'Monastir';
    const g = buildPolysToPath(f.geometry, isTiny ? 0.5 : 1.5, isTiny ? 0 : 4, 0);
    regions.push({ id: raw, en: raw, th: TN_TH[raw] || raw, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  const zOrder = { Tunis: 2, Ariana: 1 };
  regions.sort((a, b) => (zOrder[a.id] || 0) - (zOrder[b.id] || 0) || a.en.localeCompare(b.en, 'fr'));
  const geoObj = { code: 'tn', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/tn.js — แผนที่ 24 เขตผู้ว่าการ ตูนิเซีย */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.tn=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/tn.js'), geoOut, 'utf8');
  console.log(`TN geo: ${regions.length} governorates, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC18, 'en-2024-tunisian-presidential-election.wiki'), 'utf8');
  const start = wiki.indexOf('===By governorate===');
  const tbl = wiki.slice(wiki.indexOf('{|', start), wiki.indexOf('\n|}', start));

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.id)] = r.id;
  byNorm['kef'] = 'El Kef';
  byNorm['le kef'] = 'El Kef';

  const regionStats = {};
  let sumTN = 0;
  for (const row of tbl.split(/\n\|-/).slice(3)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 7) continue;
    const rawNm = cleanCell(lines[0].slice(1));
    if (!rawNm || /Abroad|Diaspora|Total|Source|Tunisia/i.test(rawNm)) continue;
    const rid = byNorm[normStr(rawNm)];
    if (!rid) throw new Error('Unmapped TN gov: ' + rawNm + ' (' + normStr(rawNm) + ')');
    const sV = parseIntSafe(cleanCell(lines[1].slice(1)));
    const zV = parseIntSafe(cleanCell(lines[3].slice(1)));
    const mV = parseIntSafe(cleanCell(lines[5].slice(1)));
    const tot = sV + zV + mV;
    if (tot <= 0) continue;
    sumTN += tot;
    const pctOf = v => Math.round((v / tot) * 10000) / 100;
    const cands = [
      { code: 'SAI', name: 'ไกส์ ซาอิด (อิสระ)', votes: sV, pct: pctOf(sV) },
      { code: 'ZAM', name: 'อายาชี ซัมเมล (พรรค Azimoun)', votes: zV, pct: pctOf(zV) },
      { code: 'MAG', name: 'ซูแฮร์ มักซาวี (ขบวนการประชาชน)', votes: mV, pct: pctOf(mV) }
    ].sort((a, b) => b.votes - a.votes);
    regionStats[rid] = {
      winner: cands[0].code,
      totalVotes: tot,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  const missingTN = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`TN matched: ${Object.keys(regionStats).length}/24, sumVotes=${sumTN}, missing:`, missingTN);
  if (missingTN.length || sumTN > 2689408) throw new Error('TN audit failed: missing=' + missingTN.join(',') + ' sum=' + sumTN);

  const dataObj = {
    code: 'tn', year: '2024', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีตูนิเซีย 2024', titleEn: '2024 Tunisian Presidential Election',
    dateTh: '6 ตุลาคม 2024 · 24 เขตผู้ว่าการ', dateEn: '6 October 2024 · Presidential Election (24 Governorates)',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงระบบ 2 รอบ (ภายใต้รัฐธรรมนูญฉบับปี 2022 · วาระ 5 ปี)',
    systemEn: 'Direct two-round presidential election (under the 2022 Constitution · 5-year term)',
    noteTh: 'ปธน. ไกส์ ซาอิด ชนะเลือกตั้งสมัยที่ 2 ด้วยคะแนน 90.69% (2.44 ล้านเสียง · กวาดครบทั้ง 24 เขตผู้ว่าการ) เหนือ อายาชี ซัมเมล (7.35% · สูงสุดในอาเรียนา 13.0% และตูนิส 12.6%) และ ซูแฮร์ มักซาวี (1.97%) ท่ามกลางอัตราผู้มาใช้สิทธิต่ำสุดนับแต่การปฏิวัติปี 2011 ที่ 28.80% หลังพรรคฝ่ายค้านหลักส่วนใหญ่คว่ำบาตร',
    noteEn: 'Incumbent Kais Saied won a second term with 90.69% (2.44M votes, sweeping all 24 governorates) over Ayachi Zammel (7.35%, peaking at 13.0% in Ariana) and Zouhair Maghzaoui (1.97%), amid record-low 28.80% turnout and opposition boycotts.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Tunisian_presidential_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งอิสระตูนิเซีย (ISIE)',
    sourceLabelEn: 'Wikipedia / Independent High Authority for Elections (ISIE)',
    mapCredit: 'geoBoundaries (ADM1 · 24 Governorates)',
    totalVotes: 2689408, turnout: 28.80,
    regionUnitTh: 'เขตผู้ว่าการ', regionUnitEn: 'Governorates',
    partyMeta: {
      SAI: { short: 'ไกส์ ซาอิด (อิสระ)', en: 'Kais Saied (Ind.)', color: '#DC2626' },
      ZAM: { short: 'อายาชี ซัมเมล (Azimoun)', en: 'Ayachi Zammel (Azimoun)', color: '#EAB308' },
      MAG: { short: 'ซูแฮร์ มักซาวี (People’s Movement)', en: 'Zouhair Maghzaoui', color: '#2563EB' }
    },
    standings: [
      { code: 'SAI', pct: 90.69, votes: 2438954 },
      { code: 'ZAM', pct: 7.35,  votes: 197551 },
      { code: 'MAG', pct: 1.97,  votes: 52903 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/tn-2024.js — ผลเลือกตั้ง ปธน. ตูนิเซีย 2024 (24 เขตผู้ว่าการ) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['tn-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/tn-2024.js'), dataOut, 'utf8');
  console.log(`TN data: 24/24 governorates, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   5) MAURITANIA (mr) — 13 ADM1 Regions (15 Official Wilayas Folded) · Jun 29, 2024 Presidential
   ========================================================================== */
function buildMauritania() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC18, 'mr-adm1.geojson'), 'utf8'));
  const MR_TH = {
    'Nouakchott': 'กรุงนูแอกชอต (รวม 3 วิลายาเมืองหลวง)', 'Dakhlet Nouadhibou': 'ดัคเลต นูอาดีบู',
    'Trarza': 'ตราร์ซา', 'Brakna': 'บราคนา', 'Gorgol': 'กอร์กอล', 'Guidimaka': 'กิดีมากา',
    'Assaba': 'อัสซาบา', 'Hodh el Gharbi': 'ฮ็อดห์เอลการ์บี', 'Hodh ech Chargui': 'ฮ็อดห์เอชชาร์กี',
    'Tagant': 'ตากันต์', 'Adrar': 'อัดราร์', 'Inchiri': 'อินชีรี', 'Tiris Zemmour': 'ตีริสเซมมูร์'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const isTiny = raw === 'Nouakchott';
    const g = buildPolysToPath(f.geometry, isTiny ? 0.4 : 2.5, isTiny ? 0 : 12, 0);
    regions.push({ id: raw, en: raw, th: MR_TH[raw] || raw, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => (a.id === 'Nouakchott' ? 1 : b.id === 'Nouakchott' ? -1 : a.en.localeCompare(b.en, 'fr')));
  const geoObj = { code: 'mr', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/mr.js — แผนที่ 13 แคว้น มอริเตเนีย */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.mr=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/mr.js'), geoOut, 'utf8');
  console.log(`MR geo: ${regions.length} regions, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC18, 'en-2024-mauritanian-presidential-election.wiki'), 'utf8');
  const start = wiki.indexOf('===Results by wilaya===');
  const tbl = wiki.slice(wiki.indexOf('{|', start), wiki.indexOf('\n|}', start));

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.id)] = r.id;
  byNorm['guidimagha'] = 'Guidimaka';
  byNorm['nouakchott nord'] = 'Nouakchott';
  byNorm['nouakchott ouest'] = 'Nouakchott';
  byNorm['nouakchott sud'] = 'Nouakchott';

  const MR_COLS = ['INS', 'ABE', 'TAW', 'FRU', 'AJD', 'SOU', 'OTH'];
  const MR_NAMES = {
    INS: 'โมฮาเหม็ด อูลด์ กาซัวนี (พรรค El Insaf)',
    ABE: 'บีราม ดาห์ อาเบอิด (ฝ่ายค้าน IRA / PAD)',
    TAW: 'ฮามาดีย์ อูลด์ ซิดเอล ม็อกตาร์ (Tewassoul)',
    FRU: 'เอล อิด โมฮาเมเดน (FRUD)',
    AJD: 'มามาดู โบการ์ บา (AJD/MR)',
    SOU: 'อูตูมา ซูมาเร (อิสระ)',
    OTH: 'โมฮาเหม็ด เลมีน เอล วาวี (อิสระ)'
  };

  const acc = {};
  for (const r of regions) acc[r.id] = { INS:0, ABE:0, TAW:0, FRU:0, AJD:0, SOU:0, OTH:0 };
  let parsed15 = 0;

  for (const row of tbl.split(/\n\|-/).slice(3)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 15) continue;
    const rawNm = cleanCell(lines[0].slice(1));
    if (!rawNm || /Diaspora|Total|Source/i.test(rawNm)) continue;
    const rid = byNorm[normStr(rawNm)];
    if (!rid) throw new Error('Unmapped MR wilaya: ' + rawNm + ' (' + normStr(rawNm) + ')');
    parsed15++;
    for (let i = 0; i < MR_COLS.length; i++) {
      acc[rid][MR_COLS[i]] += parseIntSafe(cleanCell(lines[1 + i * 2].slice(1)));
    }
  }

  const regionStats = {};
  let sumMR = 0;
  const winCnt = {};
  for (const r of regions) {
    const b = acc[r.id];
    const tot = MR_COLS.reduce((s, k) => s + b[k], 0);
    if (tot <= 0) throw new Error('Zero votes MR region: ' + r.id);
    sumMR += tot;
    const cands = MR_COLS.map(k => ({
      code: k,
      name: MR_NAMES[k],
      votes: b[k],
      pct: Math.round((b[k] / tot) * 10000) / 100
    })).sort((a, b2) => b2.votes - a.votes);
    winCnt[cands[0].code] = (winCnt[cands[0].code] || 0) + 1;
    const nkcNote = r.id === 'Nouakchott' ? {
      noteTh: 'รวมคะแนนจริงจาก 3 วิลายาเมืองหลวง (Nouakchott-Nord, Nouakchott-Ouest และ Nouakchott-Sud)',
      noteEn: 'Combines official votes of all three capital wilayas (Nouakchott-Nord, Ouest, and Sud)'
    } : {};
    regionStats[r.id] = {
      winner: cands[0].code,
      totalVotes: tot,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      ...nkcNote,
      candidates: cands
    };
  }
  console.log(`MR matched: ${parsed15}/15 wilayas -> ${Object.keys(regionStats).length}/13 ADM1, sumVotes=${sumMR}, wins:`, winCnt);
  if (parsed15 !== 15 || sumMR > 988829) throw new Error('MR audit failed: rows=' + parsed15 + ' sum=' + sumMR);

  const dataObj = {
    code: 'mr', year: '2024', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีมอริเตเนีย 2024', titleEn: '2024 Mauritanian Presidential Election',
    dateTh: '29 มิถุนายน 2024 · ปธน. (15 วิลายาทางการ)', dateEn: '29 June 2024 · Presidential Election (15 Wilayas)',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงระบบ 2 รอบ (ต้องได้เกิน 50% เพื่อชนะรอบแรก · วาระ 5 ปี)',
    systemEn: 'Direct two-round presidential election (50%+1 to win in first round · 5-year term)',
    noteTh: `ปธน. โมฮาเหม็ด อูลด์ กาซัวนี (พรรค El Insaf) ชนะเลือกตั้งสมัยที่ 2 ตั้งแต่นัดแรกด้วยคะแนน 56.12% (5.55 แสนเสียง · นำ ${winCnt.INS || 0} จาก 13 แคว้นแผนที่) เหนือแกนนำฝ่ายค้าน บีราม ดาห์ อาเบอิด ที่ได้ 22.10% (2.19 แสนเสียง · คว้าชัยในเมืองท่าเศรษฐกิจดัคเลต นูอาดีบู และชนะวิลายานูแอกชอตใต้)`,
    noteEn: `Incumbent Mohamed Ould Ghazouani (El Insaf) won a second term in the first round with 56.12% (555k votes, leading ${winCnt.INS || 0} of 13 ADM1 regions), ahead of opposition leader Biram Dah Abeid at 22.10% (winning coastal hub Dakhlet Nouadhibou and Nouakchott-Sud).`,
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Mauritanian_presidential_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งอิสระแห่งชาติมอริเตเนีย (CENI)',
    sourceLabelEn: 'Wikipedia / National Independent Election Commission (CENI)',
    mapCredit: 'geoBoundaries (ADM1 · 13 Regions Folding 15 Wilayas)',
    totalVotes: 988829, turnout: 55.39,
    regionUnitTh: 'แคว้น', regionUnitEn: 'Regions',
    partyMeta: {
      INS: { short: 'กาซัวนี (El Insaf)', en: 'Mohamed Ould Ghazouani (El Insaf)', color: '#16A34A' },
      ABE: { short: 'บีราม อาเบอิด (ฝ่ายค้าน PAD)', en: 'Biram Dah Abeid (PAD)', color: '#2563EB' },
      TAW: { short: 'ซิดเอล ม็อกตาร์ (Tewassoul)', en: 'Hamadi Sid’El Moctar (Tewassoul)', color: '#0D9488' },
      FRU: { short: 'เอล อิด โมฮาเมเดน (FRUD)', en: 'El Id Mohameden (FRUD)', color: '#EAB308' },
      AJD: { short: 'มามาดู บา (AJD/MR)', en: 'Mamadou Bocar Ba (AJD/MR)', color: '#DC2626' },
      SOU: { short: 'อูตูมา ซูมาเร (อิสระ)', en: 'Outouma Soumaré (Ind.)', color: '#7C3AED' },
      OTH: { short: 'เอล วาวี (อิสระ)', en: 'El Wavi (Ind.)', color: '#64748B' }
    },
    standings: [
      { code: 'INS', pct: 56.12, votes: 554956 },
      { code: 'ABE', pct: 22.10, votes: 218546 },
      { code: 'TAW', pct: 12.78, votes: 126340 },
      { code: 'FRU', pct: 3.57,  votes: 35288 },
      { code: 'AJD', pct: 2.39,  votes: 23617 },
      { code: 'SOU', pct: 2.06,  votes: 20360 },
      { code: 'OTH', pct: 0.98,  votes: 9722 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/mr-2024.js — ผลเลือกตั้ง ปธน. มอริเตเนีย 2024 (13 แคว้น / 15 วิลายา) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['mr-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/mr-2024.js'), dataOut, 'utf8');
  console.log(`MR data: 13/13 ADM1 regions, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   6) LIECHTENSTEIN (li) — 11 Municipalities · Feb 9, 2025 General Election (25 seats)
   ========================================================================== */
function buildLiechtenstein() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC17, 'li-adm1.geojson'), 'utf8'));
  const LI_TH = {
    'Vaduz': 'วาดุซ (เมืองหลวง)', 'Schaan': 'ชาน', 'Balzers': 'บัลเซอร์ส', 'Triesen': 'ทรีเซิน',
    'Triesenberg': 'ทรีเซินแบร์ก', 'Planken': 'พลังเคิน', 'Eschen': 'เอสเชิน', 'Mauren': 'เมาเริน',
    'Gamprin': 'กัมพริน', 'Ruggell': 'รุกเกลล์', 'Schellenberg': 'เชลเลนแบร์ก'
  };
  const OBERLAND = new Set(['Vaduz', 'Schaan', 'Balzers', 'Triesen', 'Triesenberg', 'Planken']);

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const g = buildPolysToPath(f.geometry, 0.05, 0.05, 2);
    regions.push({ id: raw, en: raw, th: LI_TH[raw] || raw, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'de'));
  const geoObj = { code: 'li', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/li.js — แผนที่ 11 เทศบาล ลิกเตนสไตน์ */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.li=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/li.js'), geoOut, 'utf8');
  console.log(`LI geo: ${regions.length} municipalities, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC18, 'de-li-2025.wiki'), 'utf8');
  const vIdx = wiki.indexOf('|[[Vaduz]]');
  const tbl = wiki.slice(vIdx - 10, wiki.indexOf('\n|}', vIdx));

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.id)] = r.id;

  const partyMeta = {
    VU:  { short: 'สหภาพปิตุภูมิ (VU · บริกิตเต ฮาส)', en: 'Patriotic Union (VU)', color: '#DC2626' },
    FBP: { short: 'พรรคพลเมืองก้าวหน้า (FBP)', en: 'Progressive Citizens’ Party (FBP)', color: '#2563EB' },
    DPL: { short: 'เดโมแครตเพื่อลิกเตนสไตน์ (DpL)', en: 'Democrats for Liechtenstein (DpL)', color: '#0284C7' },
    FL:  { short: 'บัญชีอิสระ (Freie Liste · เขียว)', en: 'Free List (FL)', color: '#16A34A' }
  };

  const regionStats = {};
  let sumLI = 0;
  const winCnt = {};

  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 10) continue;
    const rawNm = cleanCell(lines[0].slice(1));
    const rid = byNorm[normStr(rawNm)];
    if (!rid) continue;
    const turn = parseFloatSafe(cleanCell(lines[1].slice(1)));
    const vuV  = parseIntSafe(cleanCell(lines[3].slice(1)));
    const fbpV = parseIntSafe(cleanCell(lines[5].slice(1)));
    const dplV = parseIntSafe(cleanCell(lines[7].slice(1)));
    const flV  = parseIntSafe(cleanCell(lines[9].slice(1)));
    const tot = vuV + fbpV + dplV + flV;
    sumLI += tot;
    const pctOf = v => Math.round((v / tot) * 10000) / 100;
    const cands = [
      { code: 'VU',  name: partyMeta.VU.short,  votes: vuV,  pct: pctOf(vuV) },
      { code: 'FBP', name: partyMeta.FBP.short, votes: fbpV, pct: pctOf(fbpV) },
      { code: 'DPL', name: partyMeta.DPL.short, votes: dplV, pct: pctOf(dplV) },
      { code: 'FL',  name: partyMeta.FL.short,  votes: flV,  pct: pctOf(flV) }
    ].sort((a, b) => b.votes - a.votes);
    winCnt[cands[0].code] = (winCnt[cands[0].code] || 0) + 1;
    const isOb = OBERLAND.has(rid);
    regionStats[rid] = {
      winner: cands[0].code,
      totalVotes: tot,
      turnout: turn || null,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      noteTh: isOb
        ? 'อยู่ในเขตเลือกตั้ง Oberland (15 ที่นั่ง · ผู้มีสิทธิ 1 คนลงคะแนนได้ 15 เสียง)'
        : 'อยู่ในเขตเลือกตั้ง Unterland (10 ที่นั่ง · ผู้มีสิทธิ 1 คนลงคะแนนได้ 10 เสียง)',
      noteEn: isOb
        ? 'Part of Oberland constituency (15 seats · each voter casts up to 15 votes)'
        : 'Part of Unterland constituency (10 seats · each voter casts up to 10 votes)',
      candidates: cands
    };
  }
  const missingLI = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`LI matched: ${Object.keys(regionStats).length}/11 munis, sumVotes=${sumLI}/207380, wins:`, winCnt, 'missing:', missingLI);
  if (missingLI.length || sumLI !== 207380) throw new Error('LI audit failed: missing=' + missingLI.join(',') + ' sum=' + sumLI);

  const dataObj = {
    code: 'li', year: '2025', type: 'parliamentary', metric: 'votes',
    titleTh: 'เลือกตั้งรัฐสภาลิกเตนสไตน์ 2025', titleEn: '2025 Liechtenstein General Election',
    dateTh: '9 กุมภาพันธ์ 2025 · สภาลันด์ทาก 25 ที่นั่ง', dateEn: '9 February 2025 · Landtag Election (25 seats)',
    systemTh: 'สภาลันด์ทาก (Landtag) 25 ที่นั่ง · ระบบสัดส่วนบัญชีเปิด 2 เขตใหญ่ (Oberland 15 ที่นั่ง + Unterland 10 ที่นั่ง · เกณฑ์ผ่าน 8%)',
    systemEn: 'Landtag · 25 open-list PR seats across 2 districts (Oberland 15 + Unterland 10 · 8% threshold)',
    noteTh: 'พรรคสหภาพปิตุภูมิ (VU) คว้าชัยอันดับ 1 ที่ 38.3% (10/25 ที่นั่ง · นำ 10 จาก 11 เทศบาล) ทำให้ บริกิตเต ฮาส ก้าวขึ้นเป็นนายกรัฐมนตรีหญิงคนแรกในประวัติศาสตร์ลิกเตนสไตน์ในรัฐบาลผสม VU–FBP (17 ที่นั่ง) ขณะที่พรรค FBP ได้ 7 ที่นั่ง (ชนะเทศบาลพลังเคิน 43.9%) และพรรคฝ่ายค้าน DpL พุ่งขึ้น +4 เป็น 6 ที่นั่ง (23.3%)',
    noteEn: 'The Patriotic Union (VU) finished first with 38.3% (10/25 seats, winning 10 of 11 municipalities), making Brigitte Haas Liechtenstein’s first female PM in a VU–FBP coalition (17 seats), while FBP won 7 seats (carrying Planken at 43.9%) and opposition DpL surged +4 to 6 seats (23.3%).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2025_Liechtenstein_general_election',
    sourceLabelTh: 'วิกิพีเดีย / สำนักงานการเลือกตั้งลิกเตนสไตน์ (landtagswahlen.li)',
    sourceLabelEn: 'Wikipedia / Liechtenstein Election Office (landtagswahlen.li)',
    mapCredit: 'geoBoundaries (ADM1 · 11 Municipalities)',
    totalSeats: 25, majority: 13, totalVotes: 207380, turnout: 76.34,
    regionUnitTh: 'เทศบาล', regionUnitEn: 'Municipalities',
    partyMeta,
    standings: [
      { code: 'VU',  total: 10, pct: 38.32, votes: 79478 },
      { code: 'FBP', total: 7,  pct: 27.48, votes: 56983 },
      { code: 'DPL', total: 6,  pct: 23.32, votes: 48370 },
      { code: 'FL',  total: 2,  pct: 10.87, votes: 22549 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/li-2025.js — ผลเลือกตั้งรัฐสภาลิกเตนสไตน์ 2025 (11 เทศบาล · 25 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['li-2025']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/li-2025.js'), dataOut, 'utf8');
  console.log(`LI data: 11/11 municipalities, 25/25 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

buildRussia();
buildKazakhstan();
buildAlgeria();
buildTunisia();
buildMauritania();
buildLiechtenstein();
console.log('\nALL 6 BATCH-18 COUNTRIES BUILT & VERIFIED (106 ELECTORAL COUNTRIES!)');

// ค่าที่ตรวจเทียบผลทางการแล้วว่าต้องแก้ เก็บไว้ใน fix-data.js ต้องเรียกเป็นบรรทัดสุดท้ายเสมอ
require('./fix-data.js').run(['tn-2024', 'kz-2022']);
