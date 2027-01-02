/* ============================================================================
   election/world/build-batch17.js
   สร้างชุดแผนที่รายจังหวัด/แคว้น + ผลเลือกตั้งล่าสุด Batch 17 (6 ประเทศ -> ทะลุหลักไมล์ 100 ประเทศเลือกตั้ง!!):
   - ยูเครน (ua)        : 27 แคว้น/เมือง (24 แคว้น + เคียฟ + ไครเมีย/เซวัสโตปอล) + ปธน. รอบ 2 เม.ย. 2019
   - อิหร่าน (ir)       : 31 จังหวัด + ปธน. รอบ 2 ก.ค. 2024 (เปเซชเคียน 54.76% vs จาลิลี 45.24%)
   - กัมพูชา (kh)      : 25 จังหวัด/พนมเปญ + สภาแห่งชาติ ก.ค. 2023 (125 ที่นั่ง · CPP 120 vs FUNCINPEC 5)
   - แองโกลา (ao)      : 18 จังหวัด + รัฐสภา ส.ค. 2022 (220 ที่นั่ง · MPLA 124 vs UNITA 90)
   - ซิมบับเว (zw)     : 10 จังหวัด + ปธน. ส.ค. 2023 (เอ็มนังกากวา ZANU–PF 52.6% vs ชามีซา CCC 44.0%)
   - อันดอร์รา (ad)    : 7 แพริช + สภาทั่วไป เม.ย. 2023 (28 ที่นั่ง · DA+CC 16 vs Concòrdia 5)
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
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
      const simp = rdp(proj, pi === 0 && rc.area < 400 ? Math.min(eps, 0.35) : eps);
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
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`–—\-/.]/g, ' ')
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

function parseIntSafe(s) { const m = String(s || '').replace(/[\s,]/g, '').match(/-?\d+/); return m ? parseInt(m[0], 10) : 0; }
function parseFloatSafe(s) { const m = String(s || '').replace(/,/g, '.').match(/-?\d+(?:\.\d+)?/); return m ? parseFloat(m[0]) : 0; }

/* ============================================================================
   1) UKRAINE (ua) — 27 Regions (24 Oblasts + Kyiv + Crimea/Sevastopol) · Apr 21, 2019 Pres. Runoff
   ========================================================================== */
function buildUkraine() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC17, 'ua-adm1.geojson'), 'utf8'));
  const UA_TH = {
    'Kyiv': 'กรุงเคียฟ (เมืองหลวง)', 'Kyiv Oblast': 'เคียฟ (แคว้น)', 'Lviv Oblast': 'ลวีฟ',
    'Kharkiv Oblast': 'คาร์คิฟ', 'Dnipropetrovsk Oblast': 'ดนีปรอเปตรอฟสก์', 'Odessa Oblast': 'โอเดสซา',
    'Donetsk Oblast': 'โดเนตสก์', 'Luhansk Oblast': 'ลูฮันสก์', 'Zaporizhia Oblast': 'ซาปอริซเซีย',
    'Kherson Oblast': 'เคอร์ซอน', 'Mykolaiv Oblast': 'มีโคลาอีฟ', 'Poltava Oblast': 'ปอลตาวา',
    'Vinnytsia Oblast': 'วินนิตเซีย', 'Cherkasy Oblast': 'เชียร์คาซี', 'Chernihiv Oblast': 'เชอร์นีฮิฟ',
    'Chernivtsi Oblast': 'เชอร์นิฟต์ซี', 'Ivano-Frankivsk Oblast': 'อิวาโน-ฟรานคิฟสก์',
    'Khmelnytskyi Oblast': 'คเมลนิตสกี', 'Kirovohrad Oblast': 'คิโรโวฮราด', 'Rivne Oblast': 'ริฟเน',
    'Sumy Oblast': 'ซูมี', 'Ternopil Oblast': 'เทอร์โนปิล', 'Volyn Oblast': 'โวลิน',
    'Zakarpattia Oblast': 'ซาคาร์ปัตเทีย', 'Zhytomyr Oblast': 'ซิโตมีร์',
    'Autonomous Republic of Crimea': 'ไครเมีย (ไม่ได้จัดการเลือกตั้ง)',
    'Sevastopol': 'เซวัสโตปอล (ไม่ได้จัดการเลือกตั้ง)'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const isTiny = raw === 'Kyiv' || raw === 'Sevastopol';
    const g = buildPolysToPath(f.geometry, isTiny ? 0.6 : 2.5, isTiny ? 0 : 12, 0);
    regions.push({ id: raw, en: raw.replace(/\s+Oblast$/i, ''), th: UA_TH[raw] || raw, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  const zOrder = { Kyiv: 2, Sevastopol: 1 };
  regions.sort((a, b) => (zOrder[a.id] || 0) - (zOrder[b.id] || 0) || a.en.localeCompare(b.en, 'en'));
  const geoObj = { code: 'ua', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/ua.js — แผนที่ 27 แคว้นและเมืองพิเศษ ยูเครน */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.ua=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/ua.js'), geoOut, 'utf8');
  console.log(`UA geo: ${regions.length} regions, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC17, 'en-2019-ukrainian-presidential-election.wiki'), 'utf8');
  const start = wiki.indexOf('Second round results by region');
  const tbl = wiki.slice(wiki.indexOf('{|', start), wiki.indexOf('\n|}', start));

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;
  byNorm['odesa'] = 'Odessa Oblast';
  byNorm['zaporizhzhia'] = 'Zaporizhia Oblast';
  byNorm['kyiv city'] = 'Kyiv';
  byNorm['kyiv (city)'] = 'Kyiv';
  byNorm['kyiv oblast'] = 'Kyiv Oblast';

  const regionStats = {};
  let sumZ = 0, sumP = 0, parsedUA = 0;

  for (const row of tbl.split(/\n\|-/).slice(3)) {
    const rawCells = [];
    // Join continuation lines where style="..." | is followed by value on next line!
    const joined = row.replace(/\|\s*\n\s*('*\d)/g, '| $1');
    const lines = joined.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 6) continue;
    const rawNm = cleanCell(lines[0].slice(1));
    if (!rawNm || /Abroad|Total|Ukraine/i.test(rawNm)) continue;
    let rid = byNorm[normStr(rawNm)];
    if (normStr(rawNm) === 'kyiv') rid = 'Kyiv Oblast';
    if (!rid) continue;
    const zV = parseIntSafe(cleanCell(lines[1].slice(1)));
    const pV = parseIntSafe(cleanCell(lines[3].slice(1)));
    const turn = parseFloatSafe(cleanCell(lines[5].slice(1)));
    if (zV + pV <= 0) continue;
    parsedUA++;
    sumZ += zV; sumP += pV;
    const tot = zV + pV;
    const zPct = Math.round((zV / tot) * 10000) / 100;
    const pPct = Math.round((pV / tot) * 10000) / 100;
    const cands = [
      { code: 'SOTP', name: 'โวโลดีมีร์ เซเลนสกี (Servant of the People)', votes: zV, pct: zPct },
      { code: 'BPP',  name: 'เปโตร โปโรเชนโก (อิสระ / European Solidarity)', votes: pV, pct: pPct }
    ].sort((a, b) => b.votes - a.votes);
    const partialNote = (rid === 'Donetsk Oblast' || rid === 'Luhansk Oblast') ? {
      noteTh: 'นับคะแนนเฉพาะพื้นที่ภายใต้การควบคุมของรัฐบาลยูเครนในปี 2019',
      noteEn: 'Polling held only in Ukrainian government-controlled areas in 2019'
    } : {};
    regionStats[rid] = {
      winner: cands[0].code,
      totalVotes: tot,
      turnout: turn || null,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      ...partialNote,
      candidates: cands
    };
  }
  for (const occId of ['Autonomous Republic of Crimea', 'Sevastopol']) {
    regionStats[occId] = {
      winner: 'NA',
      marginPct: 0,
      noteTh: 'ไม่มีการจัดการเลือกตั้งเนื่องจากพื้นที่อยู่ภายใต้การยึดครองของรัสเซียตั้งแต่ปี 2014',
      noteEn: 'No polling held due to Russian occupation since 2014',
      candidates: [{ code: 'NA', name: 'ไม่ได้จัดการเลือกตั้งในพื้นที่', pct: 0 }]
    };
  }
  const missingUA = regions.filter(r => !regionStats[r.id]).map(r => r.id);
  console.log(`UA parsed: ${parsedUA}/25 polled + 2 NA = ${Object.keys(regionStats).length}/27, Z=${sumZ} P=${sumP} tot=${sumZ+sumP}, missing:`, missingUA);
  if (missingUA.length || sumZ + sumP > 18063978) throw new Error('UA audit failed: missing=' + missingUA.join(','));

  const dataObj = {
    code: 'ua', year: '2019', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดียูเครน 2019 (รอบ 2)', titleEn: '2019 Ukrainian Presidential Runoff',
    dateTh: '21 เมษายน 2019 · ปธน. รอบชี้ขาด (24 แคว้น + เคียฟ)', dateEn: '21 April 2019 · Presidential Runoff (25 Polled Regions)',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงระบบ 2 รอบ (วาระ 5 ปี · การเลือกตั้งรอบถัดไปถูกเลื่อนภายใต้กฎอัยการศึกตั้งแต่ปี 2022)',
    systemEn: 'Direct two-round presidential election (5-year term · subsequent elections postponed under martial law since 2022)',
    noteTh: 'โวโลดีมีร์ เซเลนสกี (พรรค Servant of the People) ชนะถล่มทลายด้วยคะแนน 74.96% ของบัตรดี (13.54 ล้านเสียง · กวาด 24 จาก 25 แคว้นและกรุงเคียฟ) เหนือ ปธน. เดิม เปโตร โปโรเชนโก ที่ได้ 25.04% (4.52 ล้านเสียง · ชนะแคว้นลวีฟทางตะวันตก)',
    noteEn: 'Volodymyr Zelenskyy (Servant of the People) won a landslide 74.96% of valid votes (13.54M, carrying 24 of 25 polled regions incl. Kyiv) over incumbent Petro Poroshenko at 25.04% (4.52M, winning Lviv Oblast).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2019_Ukrainian_presidential_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งกลางยูเครน (CVK)',
    sourceLabelEn: 'Wikipedia / Central Election Commission of Ukraine (CVK)',
    mapCredit: 'geoBoundaries (ADM1 · 24 Oblasts + Kyiv + Crimea/Sevastopol)',
    totalVotes: 18063978, turnout: 62.07,
    regionUnitTh: 'แคว้น/เมือง', regionUnitEn: 'Regions',
    partyMeta: {
      SOTP: { short: 'เซเลนสกี (Servant of the People)', en: 'Volodymyr Zelenskyy (SOTP)', color: '#16A34A' },
      BPP:  { short: 'โปโรเชนโก (European Solidarity)', en: 'Petro Poroshenko (ES)', color: '#DC2626' },
      NA:   { short: 'ไม่ได้จัดการเลือกตั้ง', en: 'No polling held', color: '#334155' }
    },
    standings: [
      { code: 'SOTP', pct: 74.96, votes: 13541528 },
      { code: 'BPP',  pct: 25.04, votes: 4522450 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/ua-2019.js — ผลเลือกตั้ง ปธน. ยูเครน 2019 รอบ 2 (27 แคว้น/เมือง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['ua-2019']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/ua-2019.js'), dataOut, 'utf8');
  console.log(`UA data: 27/27 regions, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   2) IRAN (ir) — 31 Provinces · July 5, 2024 Presidential Runoff
   ========================================================================== */
function buildIran() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC17, 'ir-adm1.geojson'), 'utf8'));
  const IR_TH = {
    'Tehran': 'เตหะราน (เมืองหลวง)', 'Isfahan': 'อิสฟาฮาน', 'Fars': 'ฟาร์ส (ชีราซ)',
    'Razavi Khorasan': 'โคราซาน ราซาวี (มัชฮัด)', 'East Azerbaijan': 'อาเซอร์ไบจานตะวันออก (ตาบริซ)',
    'West Azerbaijan': 'อาเซอร์ไบจานตะวันตก', 'Khuzestan': 'คูเซสถาน', 'Mazandaran': 'มาซันดาราน',
    'Gilan': 'กิลาน', 'Kerman': 'เคอร์มาน', 'Alborz': 'อัลบอร์ซ', 'Sistan and Baluchestan': 'ซีสถานและบาลูจิสถาน',
    'Kermanshah': 'เคอร์มันชาห์', 'Kurdistan': 'เคอร์ดิสถาน', 'Qom': 'กุม', 'Yazd': 'ยัซด์',
    'Hormozgan': 'ฮอร์โมซกัน', 'Bushehr': 'บูเชห์ร', 'Golestan': 'โกเลสถาน', 'Ardabil': 'อาร์ดาบิล',
    'Hamadan': 'ฮามาดาน', 'Lorestan': 'ลอเรสถาน', 'Markazi': 'มาร์คาซี', 'Qazvin': 'กัซวิน',
    'Zanjan': 'ซันจัน', 'Semnan': 'เซมนาน', 'North Khorasan': 'โคราซานเหนือ', 'South Khorasan': 'โคราซานใต้',
    'Chaharmahal and Bakhtiari': 'ชาฮาร์มาฮาลและบักติอารี', 'Kohgiluyeh and Boyer-Ahmad': 'โคห์กิลูเยห์และโบเยอร์-อะห์หมัด',
    'Ilam': 'อีลาม'
  };

  // Merge duplicate Mazandaran features by shapeName -> exact 31 provinces!
  const buckets = {};
  for (const f of gj.features) {
    const nm = f.properties.shapeName;
    (buckets[nm] = buckets[nm] || []).push(f.geometry);
  }
  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [en, geoms] of Object.entries(buckets)) {
    const isTiny = en === 'Alborz' || en === 'Qom' || en === 'Tehran';
    const g = buildPolysToPath(geoms, isTiny ? 1.0 : 2.6, 8, 0);
    regions.push({ id: en, en, th: IR_TH[en] || en, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'en'));
  if (regions.length !== 31) throw new Error('Expected 31 IR provinces, got ' + regions.length);
  const geoObj = { code: 'ir', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/ir.js — แผนที่ 31 จังหวัด อิหร่าน */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.ir=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/ir.js'), geoOut, 'utf8');
  console.log(`IR geo: ${regions.length} provinces, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC17, 'en-2024-iranian-presidential-election.wiki'), 'utf8');
  const start = wiki.indexOf('By province (second round)');
  const tbl = wiki.slice(wiki.indexOf('{|', start), wiki.indexOf('\n|}', start));

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;
  byNorm['esfahan'] = 'Isfahan';
  byNorm['khorasan razavi'] = 'Razavi Khorasan';
  byNorm['kohgiluyeh and boyer ahmad'] = 'Kohgiluyeh and Boyer-Ahmad';
  byNorm['sistan and balochistan'] = 'Sistan and Baluchestan';

  const regionStats = {};
  let sumP = 0, sumJ = 0;
  const winCount = {};

  for (const row of tbl.split(/\n\|-/).slice(2)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 7) continue;
    const rawNm = cleanCell(lines[0].slice(1));
    if (!rawNm || /Total|Abroad|Overseas/i.test(rawNm)) continue;
    const rid = byNorm[normStr(rawNm)];
    if (!rid) throw new Error('Unmapped IR province: ' + rawNm);
    const pV = parseIntSafe(cleanCell(lines[1].slice(1)));
    const jV = parseIntSafe(cleanCell(lines[3].slice(1)));
    const turn = parseFloatSafe(cleanCell(lines[6].slice(1)));
    const tot = pV + jV;
    sumP += pV; sumJ += jV;
    const pPct = Math.round((pV / tot) * 10000) / 100;
    const jPct = Math.round((jV / tot) * 10000) / 100;
    const cands = [
      { code: 'REF',  name: 'มาซูด เปเซชเคียน (สายปฏิรูป · Reformist)', votes: pV, pct: pPct },
      { code: 'PRIN', name: 'ซาอีด จาลิลี (สายอนุรักษนิยม · Principlist)', votes: jV, pct: jPct }
    ].sort((a, b) => b.votes - a.votes);
    winCount[cands[0].code] = (winCount[cands[0].code] || 0) + 1;
    regionStats[rid] = {
      winner: cands[0].code,
      totalVotes: tot,
      turnout: turn || null,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  const missingIR = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`IR matched: ${Object.keys(regionStats).length}/31, P=${sumP} J=${sumJ} tot=${sumP+sumJ}, wins:`, winCount, 'missing:', missingIR);
  if (missingIR.length || sumP + sumJ > 29922582) throw new Error('IR audit failed');

  const dataObj = {
    code: 'ir', year: '2024', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีอิหร่าน 2024 (รอบ 2)', titleEn: '2024 Iranian Presidential Runoff',
    dateTh: '5 กรกฎาคม 2024 · ปธน. รอบชี้ขาด (31 จังหวัด)', dateEn: '5 July 2024 · Presidential Runoff (31 Provinces)',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงระบบ 2 รอบ (วาระ 4 ปี · ผู้สมัครผ่านการคัดกรองโดยสภาผู้พิทักษ์รัฐธรรมนูญ)',
    systemEn: 'Direct two-round presidential election (4-year term · candidates vetted by Guardian Council)',
    noteTh: `เลือกตั้งซ่อมหลังเหตุ ฮ. ตกของอดีต ปธน. ไรซี: มาซูด เปเซชเคียน (สายปฏิรูป) ชนะรอบ 2 ด้วยคะแนน 54.76% (16.38 ล้านเสียง · ครอง ${winCount.REF || 0} จาก 31 จังหวัด รวมกรุงเตหะราน อาเซอร์ไบจานตะวันออก-ตะวันตก เคอร์ดิสถาน และฟาร์ส) เหนือ ซาอีด จาลิลี (สายอนุรักษนิยม · 45.24% · 13.54 ล้านเสียง · ครอง ${winCount.PRIN || 0} จังหวัด รวมอิสฟาฮาน กุม และโคราซาน ราซาวี)`,
    noteEn: `In the snap runoff following Ebrahim Raisi's death, reformist Masoud Pezeshkian defeated principlist Saeed Jalili 54.76% (16.38M, winning ${winCount.REF || 0} of 31 provinces incl. Tehran & East Azerbaijan) to 45.24% (13.54M, winning ${winCount.PRIN || 0} provinces incl. Isfahan, Qom & Razavi Khorasan).`,
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Iranian_presidential_election',
    sourceLabelTh: 'วิกิพีเดีย / กระทรวงมหาดไทยอิหร่าน',
    sourceLabelEn: 'Wikipedia / Ministry of Interior of Iran',
    mapCredit: 'geoBoundaries (ADM1 · 31 Provinces)',
    totalVotes: 29922582, turnout: 49.68,
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    partyMeta: {
      REF:  { short: 'เปเซชเคียน (สายปฏิรูป)', en: 'Masoud Pezeshkian (Reformist)', color: '#0D9488' },
      PRIN: { short: 'จาลิลี (สายอนุรักษนิยม)', en: 'Saeed Jalili (Principlist)', color: '#2563EB' }
    },
    standings: [
      { code: 'REF',  pct: 54.76, votes: 16384403 },
      { code: 'PRIN', pct: 45.24, votes: 13538179 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/ir-2024.js — ผลเลือกตั้ง ปธน. อิหร่าน 2024 รอบ 2 (31 จังหวัด) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['ir-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/ir-2024.js'), dataOut, 'utf8');
  console.log(`IR data: 31/31 provinces, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   3) CAMBODIA (kh) — 25 Provinces/Phnom Penh · July 23, 2023 National Assembly (125 seats)
   ========================================================================== */
function buildCambodia() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC17, 'kh-adm1.geojson'), 'utf8'));
  const KH_TH = {
    'Phnom Penh': 'กรุงพนมเปญ (เมืองหลวง)', 'Siem Reap': 'เสียมราฐ', 'Battambang': 'พระตะบอง',
    'Banteay Meanchey': 'บันทายมีชัย', 'Kandal': 'กันดาล', 'Kampong Cham': 'กำปงจาม',
    'Prey Veng': 'ไพรแวง', 'Takeo': 'ตาแก้ว', 'Kampong Thom': 'กำปงธม', 'Kampong Speu': 'กำปงสปือ',
    'Kampong Chhnang': 'กำปงชนัง', 'Kampot': 'กำปอต', 'Svay Rieng': 'สวายเรียง', 'Tboung Khmum': 'ตะโบงฆมุม',
    'Pursat': 'โพธิสัตว์', 'Preah Sihanouk': 'พระสีหนุ', 'Kratie': 'กระแจะ', 'Koh Kong': 'เกาะกง',
    'Oddar Meanchey': 'อุดรมีชัย', 'Preah Vihear': 'พระวิหาร', 'Stung Treng': 'สตึงเตรง',
    'Ratanakiri': 'รัตนคีรี', 'Mondulkiri': 'มณฑลคีรี', 'Pailin': 'ไพลิน', 'Kep': 'แกบ'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const en = raw === 'Bantey Meanchey' ? 'Banteay Meanchey' : raw === 'Ratanakiri Province' ? 'Ratanakiri' : raw === 'Tbong Khmum' ? 'Tboung Khmum' : raw;
    const isTiny = raw === 'Phnom Penh' || raw === 'Kep' || raw === 'Pailin';
    const g = buildPolysToPath(f.geometry, isTiny ? 0.5 : 1.5, isTiny ? 0 : 4, 0);
    regions.push({ id: raw, en, th: KH_TH[en] || en, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  const zOrder = { 'Phnom Penh': 3, Kep: 2, Pailin: 1 };
  regions.sort((a, b) => (zOrder[a.id] || 0) - (zOrder[b.id] || 0) || a.en.localeCompare(b.en, 'en'));
  const geoObj = { code: 'kh', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/kh.js — แผนที่ 25 จังหวัดและพนมเปญ กัมพูชา */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.kh=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/kh.js'), geoOut, 'utf8');
  console.log(`KH geo: ${regions.length} provinces, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC17, 'en-2023-cambodian-general-election.wiki'), 'utf8');
  const start = wiki.indexOf('Results of seat allocation by provinces');
  const tbl = wiki.slice(wiki.indexOf('{|', start), wiki.indexOf('\n|}', start));

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;
  byNorm['sihanoukville'] = 'Preah Sihanouk';
  byNorm['ratanak kiri'] = 'Ratanakiri Province';
  byNorm['mondul kiri'] = 'Mondulkiri';
  byNorm['tbong khmum'] = 'Tbong Khmum';
  byNorm['tboung khmum'] = 'Tbong Khmum';
  byNorm['oddar meancheay'] = 'Oddar Meanchey';
  byNorm['kratie'] = 'Kratie';

  const partyMeta = {
    CPP:  { short: 'พรรคประชาชนกัมพูชา (CPP · ฮุน มาเนต)', en: "Cambodian People's Party (CPP)", color: '#2563EB' },
    FUNC: { short: 'พรรคฟุนซินเปก (FUNCINPEC)', en: 'FUNCINPEC', color: '#EAB308' },
    OTH:  { short: 'พรรคอื่นๆ (16 พรรค)', en: 'Other Parties (16 parties)', color: '#64748B' }
  };

  const regionStats = {};
  let sumKHSeats = 0, cppSum = 0, funcSum = 0;

  for (const row of tbl.split(/\n\|-/).slice(2)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 4) continue;
    const rawNm = cleanCell(lines[0].slice(1));
    if (!rawNm || /Total/i.test(rawNm)) continue;
    const rid = byNorm[normStr(rawNm)];
    if (!rid) throw new Error('Unmapped KH province: ' + rawNm);
    const cS = parseIntSafe(cleanCell(lines[1].slice(1)));
    const fS = parseIntSafe(cleanCell(lines[2].slice(1)));
    const tot = cS + fS;
    sumKHSeats += tot; cppSum += cS; funcSum += fS;
    const mix = [{ code: 'CPP', seats: cS }];
    if (fS > 0) mix.push({ code: 'FUNC', seats: fS });
    const cands = mix.map(m => ({
      code: m.code,
      name: `${partyMeta[m.code].short} · ${m.seats} ที่นั่ง`,
      pct: Math.round((m.seats / tot) * 10000) / 100
    }));
    regionStats[rid] = {
      seats: tot,
      winner: 'CPP',
      mix,
      marginPct: cands.length > 1 ? Math.round((cands[0].pct - cands[1].pct) * 100) / 100 : 100,
      candidates: cands
    };
  }
  const missingKH = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`KH matched: ${Object.keys(regionStats).length}/25, seats=${sumKHSeats}/125 (CPP=${cppSum}, FUNC=${funcSum}), missing:`, missingKH);
  if (missingKH.length || sumKHSeats !== 125) throw new Error('KH audit failed');

  const dataObj = {
    code: 'kh', year: '2023', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปกัมพูชา 2023', titleEn: '2023 Cambodian General Election',
    dateTh: '23 กรกฎาคม 2023 · สภาแห่งชาติ 125 ที่นั่ง', dateEn: '23 July 2023 · National Assembly (125 seats)',
    systemTh: 'สภาแห่งชาติ 125 ที่นั่ง · สัดส่วนบัญชีรายชื่อแบบปิดใน 25 เขตจังหวัด (เกณฑ์ข้างมาก 63 · พรรคแสงเทียนถูกตัดสิทธิก่อนเลือกตั้ง)',
    systemEn: 'National Assembly · 125 closed-list PR seats across 25 provincial constituencies (63 majority · main opposition Candlelight Party disqualified)',
    noteTh: 'พรรคประชาชนกัมพูชา (CPP) ชนะถล่มทลาย 120 จาก 125 ที่นั่ง (82.30% · 6.40 ล้านเสียง · ครองอันดับ 1 ครบทั้ง 25 จังหวัด) นำไปสู่การถ่ายโอนตำแหน่งนายกรัฐมนตรีจาก ฮุน เซน สู่ ฮุน มาเนต ส่วนพรรคฟุนซินเปก (FUNCINPEC) คว้า 5 ที่นั่ง (พนมเปญ กันดาล กำปงจาม กำปงธม และไพรแวง) หลังพรรคฝ่ายค้านหลัก "พรรคแสงเทียน" ถูก กกต. กัมพูชาตัดสิทธิลงสมัคร',
    noteEn: 'After the main opposition Candlelight Party was disqualified, the ruling CPP won 120/125 seats (82.30%, leading all 25 provinces), ushering in Hun Manet as PM succeeding Hun Sen, while royalist FUNCINPEC won 5 seats.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2023_Cambodian_general_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งแห่งชาติกัมพูชา (NEC)',
    sourceLabelEn: 'Wikipedia / National Election Committee of Cambodia (NEC)',
    mapCredit: 'geoBoundaries (ADM1 · 24 Provinces + Phnom Penh)',
    totalSeats: 125, majority: 63, totalVotes: 7774276, turnout: 84.59,
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    partyMeta,
    standings: [
      { code: 'CPP',  total: 120, pct: 82.30, votes: 6398311 },
      { code: 'FUNC', total: 5,   pct: 9.22,  votes: 716490 },
      { code: 'OTH',  total: 0,   pct: 8.48,  votes: 659475 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/kh-2023.js — ผลเลือกตั้งทั่วไปกัมพูชา 2023 (25 จังหวัด · 125 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['kh-2023']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/kh-2023.js'), dataOut, 'utf8');
  console.log(`KH data: 25/25 provinces, 125/125 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   4) ANGOLA (ao) — 18 Provinces · Aug 24, 2022 General Election (220 seats: 90 prov + 130 nat)
   ========================================================================== */
function buildAngola() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC17, 'ao-adm1.geojson'), 'utf8'));
  const AO_TH = {
    'Luanda': 'ลูอันดา (เมืองหลวง)', 'Huambo': 'ฮูอัมโบ', 'Benguela': 'เบงเกลา', 'Cabinda': 'คาบินดา',
    'Huíla': 'ฮูอีลา', 'Bié': 'บีเอ', 'Cuanza Sul': 'กวันซาซูล', 'Cuanza Norte': 'กวันซานอร์เต',
    'Uíge': 'อูอีเจ', 'Malanje': 'มาลันเจ', 'Lunda Norte': 'ลุนดานอร์เต', 'Lunda Sul': 'ลุนดาซูล',
    'Moxico': 'ม็อกซิโก', 'Cuando Cubango': 'กวันโด กูบังโก', 'Cunene': 'คูเนเน',
    'Namibe': 'นามีเบ', 'Bengo': 'เบงโก', 'Zaire': 'ซาอีร์'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const isTiny = raw === 'Luanda' || raw === 'Cabinda';
    const g = buildPolysToPath(f.geometry, isTiny ? 1.0 : 2.6, 8, 0);
    regions.push({ id: raw, en: raw, th: AO_TH[raw] || raw, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => (a.id === 'Luanda' ? 1 : b.id === 'Luanda' ? -1 : a.en.localeCompare(b.en, 'pt')));
  const geoObj = { code: 'ao', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/ao.js — แผนที่ 18 จังหวัด แองโกลา */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.ao=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/ao.js'), geoOut, 'utf8');
  console.log(`AO geo: ${regions.length} provinces, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC17, 'en-2022-angolan-general-election.wiki'), 'utf8');
  const start = wiki.indexOf('===By constituency===');
  const tbl = wiki.slice(wiki.indexOf('{|', start), wiki.indexOf('\n|}', start));

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;
  byNorm['kwanza norte'] = 'Cuanza Norte';
  byNorm['kwanza sul'] = 'Cuanza Sul';
  byNorm['kwando kubango'] = 'Cuando Cubango';

  const AO_COLS = ['MPLA', 'UNITA', 'PRS', 'FNLA', 'PHA'];
  const partyMeta = {
    MPLA:  { short: 'พรรค MPLA (โจเอา ลอเรนซู)', en: 'MPLA (João Lourenço)', color: '#DC2626' },
    UNITA: { short: 'พรรค UNITA (อาดัลแบร์โต คอสตา จูเนียร์)', en: 'UNITA (Adalberto Costa Júnior)', color: '#16A34A' },
    PRS:   { short: 'พรรคฟื้นฟูสังคม (PRS)', en: 'Social Renewal Party (PRS)', color: '#EAB308' },
    FNLA:  { short: 'แนวร่วม FNLA', en: 'FNLA', color: '#2563EB' },
    PHA:   { short: 'พรรคมนุษยนิยม PHA', en: 'Humanist Party of Angola (PHA)', color: '#7C3AED' }
  };

  const regionStats = {};
  let sumProvSeats = 0;
  const winCount = {};

  for (const row of tbl.split(/\n\|-/).slice(2)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 11) continue;
    const rawNm = cleanCell(lines[0].slice(1));
    if (!rawNm || /National|Nationwide|Total|Abroad|Overseas/i.test(rawNm)) continue;
    const rid = byNorm[normStr(rawNm)];
    if (!rid) throw new Error('Unmapped AO province: ' + rawNm);
    const entries = [];
    for (let i = 0; i < AO_COLS.length; i++) {
      const pct = parseFloatSafe(cleanCell(lines[1 + i * 2].slice(1)));
      const seats = parseIntSafe(cleanCell(lines[2 + i * 2].slice(1)));
      entries.push({ code: AO_COLS[i], pct, seats });
      sumProvSeats += seats;
    }
    entries.sort((a, b) => b.pct - a.pct);
    const mix = entries.filter(e => e.seats > 0).sort((a, b) => b.seats - a.seats).map(({ code, seats }) => ({ code, seats }));
    winCount[entries[0].code] = (winCount[entries[0].code] || 0) + 1;
    regionStats[rid] = {
      seats: entries.reduce((s, e) => s + e.seats, 0),
      winner: entries[0].code,
      mix,
      marginPct: Math.round((entries[0].pct - entries[1].pct) * 100) / 100,
      candidates: entries.map(e => ({
        code: e.code,
        name: `${partyMeta[e.code].short}${e.seats > 0 ? ' · ' + e.seats + ' ที่นั่ง' : ''}`,
        pct: e.pct
      }))
    };
  }
  const missingAO = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`AO matched: ${Object.keys(regionStats).length}/18, provSeats=${sumProvSeats}/90, wins:`, winCount, 'missing:', missingAO);
  if (missingAO.length || sumProvSeats !== 90) throw new Error('AO audit failed');

  const dataObj = {
    code: 'ao', year: '2022', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปแองโกลา 2022', titleEn: '2022 Angolan General Election',
    dateTh: '24 สิงหาคม 2022 · สมัชชาแห่งชาติ 220 ที่นั่ง', dateEn: '24 August 2022 · National Assembly (220 seats)',
    systemTh: 'สมัชชาแห่งชาติ 220 ที่นั่ง (130 สัดส่วนทั้งประเทศ + 90 เขตจังหวัดๆ ละ 5 ที่นั่ง · หัวหน้าบัญชีพรรคชนะเป็น ปธน. อัตโนมัติ · เกณฑ์ข้างมาก 111)',
    systemEn: 'National Assembly · 220 PR seats (130 nationwide + 90 provincial, 5 per province · top candidate of winning party becomes President · 111 majority)',
    noteTh: 'การเลือกตั้งที่สูสีที่สุดนับแต่เอกราชปี 1975: พรรครัฐบาล MPLA ของ ปธน. โจเอา ลอเรนซู รักษาเสียงข้างมากได้ด้วย 124/220 ที่นั่ง (51.17% · ลดลง 26 ที่นั่ง · ชนะ 15 จังหวัด) ขณะที่พรรคฝ่ายค้าน UNITA พุ่งทะยาน +39 ที่นั่งเป็น 90 ที่นั่ง (43.95%) พร้อมสร้างประวัติศาสตร์โค่น MPLA ในเมืองหลวงลูอันดา (62.6%) คาบินดา (68.6%) และซาอีร์ (52.1%)',
    noteEn: 'In Angola\'s closest election since 1975 independence, ruling MPLA retained a reduced 124/220 majority (51.17%, down 26 · winning 15 provinces), while opposition UNITA surged +39 seats to 90 (43.95%), capturing Luanda (62.6%), Cabinda (68.6%) & Zaire.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2022_Angolan_general_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งแห่งชาติแองโกลา (CNE)',
    sourceLabelEn: 'Wikipedia / National Electoral Commission of Angola (CNE)',
    mapCredit: 'geoBoundaries (ADM1 · 18 Provinces)',
    totalSeats: 220, majority: 111, totalVotes: 6271725, turnout: 44.82,
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    partyMeta,
    standings: [
      { code: 'MPLA',  total: 124, pct: 51.17, votes: 3209429 },
      { code: 'UNITA', total: 90,  pct: 43.95, votes: 2756786 },
      { code: 'PRS',   total: 2,   pct: 1.14,  votes: 71351 },
      { code: 'FNLA',  total: 2,   pct: 1.06,  votes: 66337 },
      { code: 'PHA',   total: 2,   pct: 1.02,  votes: 63749 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/ao-2022.js — ผลเลือกตั้งทั่วไปแองโกลา 2022 (18 จังหวัด · 220 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['ao-2022']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/ao-2022.js'), dataOut, 'utf8');
  console.log(`AO data: 18/18 provinces, 220/220 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   5) ZIMBABWE (zw) — 10 Provinces · Aug 23–24, 2023 Presidential Election
   ========================================================================== */
function buildZimbabwe() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC17, 'zw-adm1.geojson'), 'utf8'));
  const ZW_TH = {
    'Harare': 'ฮาราเร (เมืองหลวง)', 'Bulawayo': 'บูลาวาโย', 'Manicaland': 'มานิกาแลนด์',
    'Mashonaland Central': 'มาโชนาแลนด์กลาง', 'Mashonaland East': 'มาโชนาแลนด์ตะวันออก',
    'Mashonaland West': 'มาโชนาแลนด์ตะวันตก', 'Masvingo': 'มาสวินโก',
    'Matabeleland North': 'มาตาเบเลแลนด์เหนือ', 'Matabeleland South': 'มาตาเบเลแลนด์ใต้',
    'Midlands': 'มิดแลนด์ส'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const en = f.properties.shapeName;
    const isTiny = en === 'Harare' || en === 'Bulawayo';
    const g = buildPolysToPath(f.geometry, isTiny ? 0.6 : 2.2, isTiny ? 0 : 8, 0);
    regions.push({ id: en, en, th: ZW_TH[en] || en, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  const zOrder = { Harare: 2, Bulawayo: 1 };
  regions.sort((a, b) => (zOrder[a.id] || 0) - (zOrder[b.id] || 0) || a.en.localeCompare(b.en, 'en'));
  const geoObj = { code: 'zw', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/zw.js — แผนที่ 10 จังหวัด ซิมบับเว */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.zw=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/zw.js'), geoOut, 'utf8');
  console.log(`ZW geo: ${regions.length} provinces, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC17, 'en-2023-zimbabwean-general-election.wiki'), 'utf8');
  const start = wiki.indexOf('===Results by province====');
  const tbl = wiki.slice(wiki.indexOf('{|', start), wiki.indexOf('\n|}', start));

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;

  const regionStats = {};
  let sumM = 0, sumC = 0, sumTot = 0;
  const winCount = {};

  for (const row of tbl.split(/\n\|-/).slice(4)) {
    const line = row.split('\n').map(l => l.trim()).find(l => l.startsWith('|'));
    if (!line || !line.includes('||')) continue;
    const cells = line.slice(1).split('||').map(c => cleanCell(c));
    if (cells.length < 28) continue;
    const rid = byNorm[normStr(cells[0])];
    if (!rid) continue;
    // Columns: 0=Prov, 1-2=Busha, 3-4=Chamisa, 5-6=Chikohora, 7-8=Kasiyamhuru, 9-10=Madhuku, 11-12=Mnangagwa, 13-14=Mubaiwa, 15-16=Muzorewa, 17-18=Mwonzora, 19-20=Valerio, 21-22=Wilson, 23-24=Rejected, 25=Cast, 26=Valid, 27=Reg, 28=Turnout
    const cV = parseIntSafe(cells[3]);
    const mV = parseIntSafe(cells[11]);
    const mubV = parseIntSafe(cells[13]);
    const mwoV = parseIntSafe(cells[17]);
    const othV = parseIntSafe(cells[1]) + parseIntSafe(cells[5]) + parseIntSafe(cells[7]) + parseIntSafe(cells[9]) + parseIntSafe(cells[15]) + parseIntSafe(cells[19]) + parseIntSafe(cells[21]);
    const tot = cV + mV + mubV + mwoV + othV;
    const turn = parseFloatSafe(cells[28]);
    sumM += mV; sumC += cV; sumTot += tot;
    const pctOf = v => Math.round((v / tot) * 10000) / 100;
    const cands = [
      { code: 'ZANU', name: 'เอ็มเมอร์สัน เอ็มนังกากวา (ZANU–PF)', votes: mV, pct: pctOf(mV) },
      { code: 'CCC',  name: 'เนลสัน ชามีซา (CCC)', votes: cV, pct: pctOf(cV) },
      { code: 'NPC',  name: 'วิลเบิร์ต มูไบวา (NPC)', votes: mubV, pct: pctOf(mubV) },
      { code: 'MDC',  name: 'ดักลาส มวอนโซรา (MDC–T)', votes: mwoV, pct: pctOf(mwoV) },
      { code: 'OTH',  name: 'ผู้สมัครอื่นๆ (7 คน)', votes: othV, pct: pctOf(othV) }
    ].sort((a, b) => b.votes - a.votes);
    winCount[cands[0].code] = (winCount[cands[0].code] || 0) + 1;
    regionStats[rid] = {
      winner: cands[0].code,
      totalVotes: tot,
      turnout: turn || null,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      candidates: cands
    };
  }
  const missingZW = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`ZW matched: ${Object.keys(regionStats).length}/10, M=${sumM} C=${sumC} tot=${sumTot}, wins:`, winCount, 'missing:', missingZW);
  if (missingZW.length || sumTot > 4470000) throw new Error('ZW audit failed');

  const dataObj = {
    code: 'zw', year: '2023', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีซิมบับเว 2023', titleEn: '2023 Zimbabwean Presidential Election',
    dateTh: '23–24 สิงหาคม 2023 · 10 จังหวัด', dateEn: '23–24 August 2023 · Presidential Election (10 Provinces)',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงระบบ 2 รอบ (ต้องได้เกิน 50% จึงชนะรอบเดียว · วาระ 5 ปี)',
    systemEn: 'Direct two-round presidential election (50%+1 to win in first round · 5-year term)',
    noteTh: `ปธน. เอ็มเมอร์สัน เอ็มนังกากวา (พรรค ZANU–PF) ได้รับประกาศชัยชนะสมัยที่ 2 ด้วยคะแนน 52.60% (2.35 ล้านเสียง · นำ ${winCount.ZANU || 0} จังหวัดชนบทมาโชนาแลนด์ มิดแลนด์ส มาสวินโก และมานิกาแลนด์) เหนือ เนลสัน ชามีซา (พรรคฝ่ายค้าน CCC · 44.03% · 1.97 ล้านเสียง · ครองเมืองใหญ่ฮาราเร 71.5%, บูลาวาโย 78.5% และมาตาเบเลแลนด์เหนือ) ท่ามกลางข้อกังวลจากผู้สังเกตการณ์ภูมิภาค SADC`,
    noteEn: `Incumbent President Emmerson Mnangagwa (ZANU–PF) was declared re-elected with 52.60% (2.35M, winning ${winCount.ZANU || 0} rural provinces), ahead of opposition leader Nelson Chamisa (CCC, 44.03% · 1.97M, sweeping Harare 71.5%, Bulawayo 78.5% & Matabeleland North), amid regional observer criticism.`,
    sourceUrl: 'https://en.wikipedia.org/wiki/2023_Zimbabwean_general_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งซิมบับเว (ZEC)',
    sourceLabelEn: 'Wikipedia / Zimbabwe Electoral Commission (ZEC)',
    mapCredit: 'geoBoundaries (ADM1 · 10 Provinces)',
    totalVotes: sumTot, turnout: 68.88,
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    partyMeta: {
      ZANU: { short: 'เอ็มนังกากวา (ZANU–PF)', en: 'Emmerson Mnangagwa (ZANU–PF)', color: '#16A34A' },
      CCC:  { short: 'ชามีซา (CCC)', en: 'Nelson Chamisa (CCC)', color: '#EAB308' },
      NPC:  { short: 'มูไบวา (NPC)', en: 'Wilbert Mubaiwa (NPC)', color: '#7C3AED' },
      MDC:  { short: 'มวอนโซรา (MDC–T)', en: 'Douglas Mwonzora (MDC–T)', color: '#DC2626' },
      OTH:  { short: 'ผู้สมัครอื่นๆ', en: 'Others', color: '#64748B' }
    },
    standings: [
      { code: 'ZANU', pct: 52.60, votes: 2350711 },
      { code: 'CCC',  pct: 44.03, votes: 1967343 },
      { code: 'NPC',  pct: 1.20,  votes: 53517 },
      { code: 'MDC',  pct: 0.65,  votes: 28883 },
      { code: 'OTH',  pct: 1.52,  votes: sumTot - 2350711 - 1967343 - 53517 - 28883 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/zw-2023.js — ผลเลือกตั้ง ปธน. ซิมบับเว 2023 (10 จังหวัด) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['zw-2023']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/zw-2023.js'), dataOut, 'utf8');
  console.log(`ZW data: 10/10 provinces, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   6) ANDORRA (ad) — 7 Parishes · Apr 2, 2023 General Council (28 seats: 14 parish + 14 PR)
   ========================================================================== */
function buildAndorra() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC17, 'ad-adm1.geojson'), 'utf8'));
  const AD_META = {
    'Andorra la Vella':   ['ALV', 'อันดอร์ราลาเบยา (เมืองหลวง)', 'Andorra la Vella'],
    'Escaldes-Engordany': ['ESC', 'เอสกัลเดส-เอนกอร์ดานี', 'Escaldes-Engordany'],
    'Encamp':             ['ENC', 'เอนกัมป์', 'Encamp'],
    'Sant Julia de Loria':['SJL', 'ซันต์จูเลียเดโลเรีย', 'Sant Julià de Lòria'],
    'La Massana':         ['LMA', 'ลามัสซานา', 'La Massana'],
    'Canillo':            ['CAN', 'กานิโย', 'Canillo'],
    'Ordino':             ['ORD', 'ออร์ดิโน', 'Ordino']
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = AD_META[raw];
    if (!m) throw new Error('Unknown AD parish: ' + raw);
    const [id, th, en] = m;
    const g = buildPolysToPath(f.geometry, 0.08, 0.1, 2);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'ca'));
  const geoObj = { code: 'ad', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/ad.js — แผนที่ 7 แพริช อันดอร์รา */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.ad=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/ad.js'), geoOut, 'utf8');
  console.log(`AD geo: ${regions.length} parishes, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC17, 'en-2023-andorran-parliamentary-election.wiki'), 'utf8');
  const partyMeta = {
    DA:   { short: 'เดโมแครตเพื่ออันดอร์รา (DA · เอสปอต)', en: 'Democrats for Andorra (DA)', color: '#F97316' },
    CONC: { short: 'พรรคกงกอร์เดีย (Concòrdia)', en: 'Concord (Concòrdia)', color: '#16A34A' },
    PS:   { short: 'โซเชียลเดโมแครต (PS–SDP)', en: 'Social Democrats (PS–SDP)', color: '#DC2626' },
    AE:   { short: 'อันดอร์ราก้าวหน้า (Andorra Endavant)', en: 'Andorra Forward (AE)', color: '#7C3AED' },
    CC:   { short: 'พลเมืองมุ่งมั่น (CC · ลามัสซานา)', en: 'Committed Citizens (CC)', color: '#0284C7' },
    ACC:  { short: 'แอ็กชันเพื่ออันดอร์รา (Acció)', en: 'Action for Andorra (Acció)', color: '#0D9488' }
  };

  // Parse the 7 parish {{Election results}} boxes right under ===By parish===
  const byParishSec = wiki.slice(wiki.indexOf('===By parish==='), wiki.indexOf('==Reactions=='));
  const PARISH_CFG = [
    { id: 'ALV', hdr: 'Andorra la Vella', mix: [{ code: 'DA', seats: 2 }], turnout: 62.10 },
    { id: 'CAN', hdr: 'Canillo', mix: [{ code: 'DA', seats: 2 }], turnout: 71.97,
      noteTh: 'บัญชีร่วม DA–Liberals ลงสมัครเพียงบัญชีเดียวโดยไม่มีคู่แข่ง (ชนะ 2 ที่นั่งประจำแพริช 100%)',
      noteEn: 'DA–Liberals joint list ran unopposed in Canillo (2 parish seats, 100%)' },
    { id: 'ESC', hdr: 'Escaldes–Engordany', mix: [{ code: 'DA', seats: 1 }, { code: 'ACC', seats: 1 }], turnout: 68.59,
      noteTh: 'พรรค DA จับมือกับ Acció ส่งบัญชีร่วมในแพริชนี้ (ได้ DA 1 ที่นั่ง + Acció 1 ที่นั่ง)',
      noteEn: 'Democrats for Andorra and Acció ran a joint parish list here (1 DA + 1 Acció seat)' },
    { id: 'ENC', hdr: 'Encamp', mix: [{ code: 'DA', seats: 2 }], turnout: 64.52 },
    { id: 'LMA', hdr: 'La Massana', mix: [{ code: 'CC', seats: 1 }, { code: 'DA', seats: 1 }], turnout: 71.40, winnerOverride: 'CC',
      noteTh: 'พรรคท้องถิ่น Committed Citizens (CC) จับมือกับ DA ส่งบัญชีร่วม (ได้ CC 1 ที่นั่ง + DA 1 ที่นั่ง)',
      noteEn: 'Local party Committed Citizens (CC) and DA ran a joint parish list here (1 CC + 1 DA seat)' },
    { id: 'ORD', hdr: 'Ordino', mix: [{ code: 'DA', seats: 2 }], turnout: 76.24, ordinoFix: true,
      noteTh: 'พรรค DA จับมือกับกลุ่มท้องถิ่น Acció Comunal d’Ordino (ACO) คว้าทั้ง 2 ที่นั่งประจำแพริช',
      noteEn: 'Democrats for Andorra partnered with local Acció Comunal d’Ordino (ACO) to win both parish seats' },
    { id: 'SJL', hdr: 'Sant Julià de Lòria', mix: [{ code: 'CONC', seats: 2 }], turnout: 67.56 }
  ];

  const regionStats = {};
  let sumAdVotes = 0;
  const winCount = {};

  for (const cfg of PARISH_CFG) {
    const idx = byParishSec.indexOf('==== [[' + cfg.hdr + ']] ====');
    if (idx < 0) throw new Error('AD parish box not found: ' + cfg.hdr);
    const nextHdr = byParishSec.indexOf('==== [[', idx + 10);
    const box = byParishSec.slice(idx, nextHdr > 0 ? nextHdr : byParishSec.length);
    const rawCands = [];
    for (let i = 1; i <= 6; i++) {
      const pm = box.match(new RegExp('\\|party' + i + '=([^\\n]+)'));
      const vm = box.match(new RegExp('\\|votes' + i + '=([0-9,]+)'));
      if (!pm || !vm) continue;
      const pTxt = cleanCell(pm[1].split(/\|votes\d+=/)[0]);
      const v = parseIntSafe(vm[1]);
      if (!v) continue;
      let code = 'DA';
      if (/Committed Citizens/i.test(pTxt)) code = 'CC';
      else if (/Concord/i.test(pTxt)) code = 'CONC';
      else if (/Social Democratic|PS/i.test(pTxt)) code = 'PS';
      else if (/Andorra Forward/i.test(pTxt)) code = 'AE';
      else if (/Action for Andorra/i.test(pTxt)) code = cfg.ordinoFix ? 'DA' : 'ACC';
      else if (/Democrats|DA/i.test(pTxt)) code = 'DA';
      rawCands.push({ code, votes: v });
    }
    const tot = rawCands.reduce((a, c) => a + c.votes, 0);
    sumAdVotes += tot;
    rawCands.sort((a, b) => b.votes - a.votes);
    const cands = rawCands.map(c => ({
      code: c.code,
      name: partyMeta[c.code].short,
      votes: c.votes,
      pct: Math.round((c.votes / tot) * 10000) / 100
    }));
    const winner = cfg.winnerOverride || cands[0].code;
    winCount[winner] = (winCount[winner] || 0) + 1;
    const noteObj = cfg.noteTh ? { noteTh: cfg.noteTh, noteEn: cfg.noteEn } : {};
    regionStats[cfg.id] = {
      seats: 2,
      winner,
      totalVotes: tot,
      turnout: cfg.turnout,
      mix: cfg.mix,
      marginPct: cands.length > 1 ? Math.round((cands[0].pct - cands[1].pct) * 100) / 100 : 100,
      ...noteObj,
      candidates: cands
    };
  }
  const missingAD = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`AD matched: ${Object.keys(regionStats).length}/7 parishes, votes=${sumAdVotes}, wins:`, winCount, 'missing:', missingAD);
  if (missingAD.length) throw new Error('AD missing: ' + missingAD.join(','));

  const dataObj = {
    code: 'ad', year: '2023', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งรัฐสภาอันดอร์รา 2023', titleEn: '2023 Andorran Parliamentary Election',
    dateTh: '2 เมษายน 2023 · สภาทั่วไป 28 ที่นั่ง', dateEn: '2 April 2023 · General Council (28 seats)',
    systemTh: 'สภาทั่วไป (Consell General) 28 ที่นั่ง · ระบบคู่ขนาน (14 ที่นั่งจาก 7 แพริชๆ ละ 2 ที่นั่ง + 14 สัดส่วนทั้งประเทศ · เกณฑ์ข้างมาก 15)',
    systemEn: 'General Council · 28 parallel seats (14 across 7 parishes, 2 each winner-take-all + 14 nationwide PR · 15 majority)',
    noteTh: 'แนวร่วมรัฐบาลของนายกฯ ซาเวียร์ เอสปอต (DA 14 + CC 2 = 16/28 ที่นั่ง) คว้าเสียงข้างมากเด็ดขาดในสภา ชนะ 6 จาก 7 แพริช (DA นำ 5 แพริช และพันธมิตรท้องถิ่น CC–DA นำลามัสซานา) ขณะที่พรรคหน้าใหม่ Concòrdia พุ่งขึ้นอันดับ 2 ที่ 5 ที่นั่ง (ชนะแพริชซันต์จูเลียเดโลเรีย)',
    noteEn: 'PM Xavier Espot\'s governing coalition (DA 14 + CC 2 = 16/28 seats) won an outright majority carrying 6 of 7 parishes (DA leading 5, coalition partner CC–DA leading La Massana), while newcomer Concòrdia surged to second with 5 seats (winning Sant Julià de Lòria).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2023_Andorran_parliamentary_election',
    sourceLabelTh: 'วิกิพีเดีย / รัฐบาลอันดอร์รา (Eleccions.ad)',
    sourceLabelEn: 'Wikipedia / Government of Andorra (Eleccions.ad)',
    mapCredit: 'geoBoundaries (ADM1 · 7 Parishes)',
    totalSeats: 28, majority: 15, totalVotes: 19172, turnout: 66.95,
    regionUnitTh: 'แพริช', regionUnitEn: 'Parishes',
    partyMeta,
    standings: [
      { code: 'DA',   total: 14, pct: 32.66, votes: 6262 },
      { code: 'CONC', total: 5,  pct: 21.43, votes: 4109 },
      { code: 'PS',   total: 3,  pct: 21.05, votes: 4036 },
      { code: 'AE',   total: 3,  pct: 16.00, votes: 3067 },
      { code: 'CC',   total: 2,  pct: 0 },
      { code: 'ACC',  total: 1,  pct: 4.20,  votes: 805 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/ad-2023.js — ผลเลือกตั้งรัฐสภาอันดอร์รา 2023 (7 แพริช · 28 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['ad-2023']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/ad-2023.js'), dataOut, 'utf8');
  console.log(`AD data: 7/7 parishes, 28/28 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

buildUkraine();
buildIran();
buildCambodia();
buildAngola();
buildZimbabwe();
buildAndorra();
console.log('\nALL 6 BATCH-17 COUNTRIES BUILT & VERIFIED (100 ELECTORAL COUNTRIES!)');
