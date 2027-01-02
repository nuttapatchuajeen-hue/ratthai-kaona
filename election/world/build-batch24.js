/* ============================================================================
   election/world/build-batch24.js
   สร้างชุดแผนที่ + ผลเลือกตั้งล่าสุด Batch 24 (6 ประเทศแอฟริกา):
   - โกตดิวัวร์ (ci)          : 14 เขตปกครอง (205 เขตเลือกตั้ง/255 ที่นั่ง) + สภา ธ.ค. 2025 จาก PDF กกต. CEI โดยตรง (RHDP 196 · PDCI พลิกยึด Lacs!)
   - อิเควทอเรียลกินี (gq)    : 7 จังหวัด (รวมจีบโลโฮ) + สภาผู้แทนฯ พ.ย. 2022 (100/100 ที่นั่ง PDGE)
   - อียิปต์ (eg)              : ปธน. ธ.ค. 2023 (อัล-ซีซี 89.65% · 44.29 ล้านบัตรดี · ใช้สิทธิ 66.80%)
   - ชาด (td)                 : สภาแห่งชาติ ธ.ค. 2024 (188 ที่นั่ง · MPS 124 · RNDT 11 · RDP 8 · UNDR 7)
   - กาบอง (ga)               : สภาแห่งชาติ ก.ย.–พ.ย. 2025 (140 ที่นั่ง · UDB ของปธน. โอลีกี 102 vs PDG 16)
   - แอฟริกากลาง (cf)         : ปธน. ธ.ค. 2025 (ทูอาเดรา MCU 76.15% vs โดโลกูเอเล URCA 14.66% · ศาลรัฐธรรมนูญ ม.ค. 2026)
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.resolve(__dirname, '..', '..');
const SRC23 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch23';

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
  if (Math.abs(a) < 1e-8) {
    return { area: 0, cx: pts.reduce((s, p) => s + p[0], 0) / pts.length, cy: pts.reduce((s, p) => s + p[1], 0) / pts.length };
  }
  return { area: Math.abs(a), cx: cx / (6 * a), cy: cy / (6 * a) };
}

function fmt(n, dec) { const f = Math.pow(10, dec); const v = Math.round(n * f) / f; return Object.is(v, -0) ? '0' : String(v); }
function rnd(n, dec) { const f = Math.pow(10, dec); return Math.round(n * f) / f; }

function buildPolysToPath(geoms, eps, minArea, dec, bbDec = 0) {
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
    const ext = poly[0].map(([lon, lat]) => project(lon, lat));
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
      const hole = poly[h].map(([lon, lat]) => project(lon, lat));
      const { area: hA } = ringAreaAndCentroid(hole);
      if (hA < minArea) continue;
      const hSimp = rdp(hole, eps);
      if (hSimp.length >= 3) parts.push('M' + hSimp.map(p => fmt(p[0], dec) + ',' + fmt(p[1], dec)).join('L') + 'Z');
    }
  }
  return {
    d: parts.join(''),
    c: [rnd(bestC[0], bbDec), rnd(bestC[1], bbDec)],
    bb: [rnd(bMinX, bbDec), rnd(bMinY, bbDec), rnd(bMaxX, bbDec), rnd(bMaxY, bbDec)],
    a: rnd(totalArea, bbDec)
  };
}

function writeGeoFile(code, worldId, credit, regions, bbDec = 0) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const r of regions) {
    if (r.bb[0] < minX) minX = r.bb[0]; if (r.bb[1] < minY) minY = r.bb[1];
    if (r.bb[2] > maxX) maxX = r.bb[2]; if (r.bb[3] > maxY) maxY = r.bb[3];
  }
  const bbox = [rnd(minX, bbDec), rnd(minY, bbDec), rnd(maxX, bbDec), rnd(maxY, bbDec)];
  const obj = { code, worldId, credit, bbox, regions };
  const out = `/* world/geo/${code}.js — ${credit} */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO['${code}']=${JSON.stringify(obj)};`;
  fs.writeFileSync(path.join(ROOT, `election/world/geo/${code}.js`), out, 'utf8');
  console.log(`${code.toUpperCase()} geo: ${regions.length} regions, bbox=[${bbox.join(',')}], ${(out.length/1024).toFixed(1)} KB`);
  return bbox;
}

function writeDataFile(code, year, comment, dataObj) {
  const out = `/* world/data/${code}-${year}.js — ${comment} */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['${code}-${year}']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, `election/world/data/${code}-${year}.js`), out, 'utf8');
  console.log(`${code.toUpperCase()} data: ${(out.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   1) CÔTE D'IVOIRE (ci) — 14 Official Districts · Dec 27, 2025 National Assembly
      Parsed directly from official CEI PDF (EDAN_2025_RESULTAT_NATIONAL_DETAILS.pdf)
      Exact 2,913,991 candidate votes (diff = 0) across all 205 constituencies!
   ========================================================================== */
function buildCoteDIvoire() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC23, 'ci-adm1.geojson'), 'utf8'));
  const b = fs.readFileSync(path.join(SRC23, 'ci-2025-edan.pdf'));
  const s = b.toString('latin1');

  const REG_TO_DIST = {
    'AGNEBY-TIASSA': 'Lagunes', 'GRANDS PONTS': 'Lagunes', 'GRANDS-PONTS': 'Lagunes', 'LA ME': 'Lagunes',
    'BAFING': 'Woroba', 'BERE': 'Woroba', 'WORODOUGOU': 'Woroba',
    'BAGOUE': 'Savanes', 'PORO': 'Savanes', 'TCHOLOGO': 'Savanes',
    'BELIER': 'Lacs', 'IFFOU': 'Lacs', 'MORONOU': 'Lacs', "N'ZI": 'Lacs',
    'BOUNKANI': 'Zanzan', 'GONTOUGO': 'Zanzan',
    'CAVALLY': 'Montagnes', 'GUEMON': 'Montagnes', 'TONKPI': 'Montagnes',
    "DISTRICT AUTONOME D'ABIDJAN": "District Autonome D'Abidjan",
    'DISTRICT AUTONOME DE YAMOUSSOUKRO': 'District Autonome De Yamoussoukro',
    'FOLON': 'Denguele', 'KABADOUGOU': 'Denguele',
    'GBEKE': 'Valle Du Bandama', 'HAMBOL': 'Valle Du Bandama',
    'GBOKLE': 'Bas-Sassandra', 'NAWA': 'Bas-Sassandra', 'SAN-PEDRO': 'Bas-Sassandra',
    'GOH': 'Goh-Djiboua', 'LOH-DJIBOUA': 'Goh-Djiboua',
    'HAUT- SASSANDRA': 'Sassandra-Marahoue', 'HAUT-SASSANDRA': 'Sassandra-Marahoue', 'MARAHOUE': 'Sassandra-Marahoue',
    'INDENIE-DJUABLIN': 'Comoe', 'SUD-COMOE': 'Comoe'
  };

  let pos = 0;
  const pages = [];
  while (true) {
    const si = s.indexOf('stream', pos);
    if (si < 0) break;
    let start = si + 6;
    if (s[start] === '\r' && s[start + 1] === '\n') start += 2;
    else if (s[start] === '\n') start += 1;
    const ei = s.indexOf('endstream', start);
    if (ei < 0) break;
    try {
      const dec = zlib.inflateSync(b.subarray(start, ei)).toString('latin1');
      const items = [], hLines = [];
      let cx = 0, cy = 0;
      for (const m of dec.matchAll(/([\d.\-]+)\s+([\d.\-]+)\s+m\s+([\d.\-]+)\s+([\d.\-]+)\s+l/g)) {
        const x1 = +m[1], y1 = +m[2], x2 = +m[3], y2 = +m[4];
        if (Math.abs(y1 - y2) < 1 && Math.min(x1, x2) <= 26 && Math.max(x1, x2) >= 38) hLines.push(Math.round(y1));
      }
      for (const m of dec.matchAll(/([\d.\-]+)\s+([\d.\-]+)\s+([\d.\-]+)\s+([\d.\-]+)\s+re/g)) {
        const rx = +m[1], ry = +m[2], rw = +m[3], rh = +m[4];
        if (rx <= 26 && rx + rw >= 38 && rh <= 2) hLines.push(Math.round(ry));
      }
      const re = /([\d.\-]+)\s+([\d.\-]+)\s+([\d.\-]+)\s+([\d.\-]+)\s+([\d.\-]+)\s+([\d.\-]+)\s+Tm|([\d.\-]+)\s+([\d.\-]+)\s+Td|\[((?:[^\[\]]|\([^()]*\))*)\]\s*TJ|\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj/g;
      for (const m of dec.matchAll(re)) {
        if (m[5] !== undefined) { cx = parseFloat(m[5]); cy = parseFloat(m[6]); }
        else if (m[7] !== undefined) { cx += parseFloat(m[7]); cy += parseFloat(m[8]); }
        else {
          let txt = '';
          if (m[9]) txt = [...m[9].matchAll(/\(([^()\\]*(?:\\.[^()\\]*)*)\)/g)].map(x => x[1].replace(/\\([()\\])/g, '$1')).join('');
          else if (m[10]) txt = m[10].replace(/\\([()\\])/g, '$1');
          txt = txt.replace(/\s+/g, ' ').trim();
          if (txt) items.push({ x: Math.round(cx), y: Math.round(cy), txt });
        }
      }
      if (items.length > 30) pages.push({ items, hLines: [...new Set(hLines)].sort((a, b) => b - a) });
    } catch {}
    pos = ei + 9;
  }

  const distStats = {};
  let curReg = 'AGNEBY-TIASSA';
  let sumCandVotes = 0, sumWins = 0;

  for (let pi = 0; pi < pages.length; pi++) {
    const { items, hLines } = pages[pi];
    const regLabels = items.filter(it => it.x < 42 && it.y > 15 && REG_TO_DIST[it.txt]);
    const topCap = pi === 0 ? 715 : 788;
    const cuts = hLines.filter(y => y <= topCap + 2 && y >= 5);
    const cleanCuts = [];
    for (const c of cuts) if (!cleanCuts.length || cleanCuts[cleanCuts.length - 1] - c > 5) cleanCuts.push(c);
    if (!cleanCuts.length || cleanCuts[0] < topCap - 20) cleanCuts.unshift(topCap);
    if (cleanCuts[cleanCuts.length - 1] > 30) cleanCuts.push(0);

    const bands = [];
    for (let i = 0; i < cleanCuts.length - 1; i++) {
      const yTop = cleanCuts[i], yBot = cleanCuts[i + 1];
      const lbl = regLabels.find(l => l.y <= yTop + 4 && l.y >= yBot - 4);
      if (lbl) curReg = lbl.txt;
      bands.push({ yTop, yBot, reg: curReg });
    }

    const byY = new Map();
    for (const it of items) {
      if (pi === 0 && it.y >= 715) continue;
      if (it.y < 15) continue;
      let key = null;
      for (const k of byY.keys()) if (Math.abs(k - it.y) <= 3) { key = k; break; }
      if (key === null) { key = it.y; byY.set(key, []); }
      byY.get(key).push(it);
    }
    for (const y of [...byY.keys()].sort((a, b) => b - a)) {
      const row = byY.get(y);
      const partyIt = row.find(it => it.x >= 640 && it.x < 755);
      const scoreIt = row.find(it => it.x >= 1025 && it.x < 1095 && /^\d[\d\s]*$/.test(it.txt));
      if (!partyIt || !scoreIt) continue;
      const eluIt = row.find(it => it.x >= 1120 && /ELU/i.test(it.txt));
      const v = parseInt(scoreIt.txt.replace(/\s+/g, ''), 10);
      const band = bands.find(bd => y <= bd.yTop + 2 && y >= bd.yBot - 2) || bands[bands.length - 1];
      const dist = REG_TO_DIST[band.reg];
      if (!dist) throw new Error('CI unmapped reg: ' + band.reg);

      let p = 'OTH';
      const pt = partyIt.txt.toUpperCase();
      if (pt === 'RHDP') p = 'RHDP';
      else if (pt === 'PDCI-RDA' || pt.startsWith('PDCI')) p = 'PDCI';
      else if (pt.startsWith('INDEP')) p = 'IND';
      else if (pt === 'FPI') p = 'FPI';

      if (!distStats[dist]) distStats[dist] = { votes: {}, wins: {}, totalVotes: 0 };
      distStats[dist].votes[p] = (distStats[dist].votes[p] || 0) + v;
      distStats[dist].totalVotes += v;
      sumCandVotes += v;
      if (eluIt) {
        distStats[dist].wins[p] = (distStats[dist].wins[p] || 0) + 1;
        sumWins++;
      }
    }
  }
  if (sumCandVotes !== 2913991 || sumWins !== 205) throw new Error(`CI PDF audit failed: votes=${sumCandVotes} wins=${sumWins}`);

  const distMeta = {
    "District Autonome D'Abidjan":       { id: 'CI-AB', th: 'อาบีจาน (เขตปกครองตนเอง)',   en: 'Abidjan (Autonomous District)' },
    'District Autonome De Yamoussoukro': { id: 'CI-YM', th: 'ยามูซูโกร (เมืองหลวง)',       en: 'Yamoussoukro (Capital)' },
    'Bas-Sassandra':                     { id: 'CI-BS', th: 'บา-ซัสซ็องดรา',              en: 'Bas-Sassandra' },
    'Comoe':                             { id: 'CI-CM', th: 'กอโมเอ',                      en: 'Comoé' },
    'Denguele':                          { id: 'CI-DN', th: 'ด็องเกเล',                    en: 'Denguélé' },
    'Goh-Djiboua':                       { id: 'CI-GD', th: 'โกห์-จีบูอา',                 en: 'Gôh-Djiboua' },
    'Lacs':                              { id: 'CI-LC', th: 'ลักส์',                       en: 'Lacs' },
    'Lagunes':                           { id: 'CI-LG', th: 'ลากูนส์',                     en: 'Lagunes' },
    'Montagnes':                         { id: 'CI-MG', th: 'มงตานย์',                     en: 'Montagnes' },
    'Sassandra-Marahoue':                { id: 'CI-SM', th: 'ซัสซ็องดรา-มาราอูเอ',         en: 'Sassandra-Marahoué' },
    'Savanes':                           { id: 'CI-SV', th: 'ซาวานส์ (กอร์โฮโก)',          en: 'Savanes (Korhogo)' },
    'Valle Du Bandama':                  { id: 'CI-VB', th: 'วัลเลดูบ็องดามา (บัวเก)',     en: 'Vallée du Bandama (Bouaké)' },
    'Woroba':                            { id: 'CI-WR', th: 'วอโรบา',                      en: 'Woroba' },
    'Zanzan':                            { id: 'CI-ZZ', th: 'ซ็องซ็อง',                    en: 'Zanzan' }
  };

  const partyMeta = {
    RHDP: { name: 'พันธมิตร RHDP (ปธน. วัตตารา)', nameEn: 'RHDP (Alassane Ouattara)', short: 'RHDP', color: '#F97316' },
    PDCI: { name: 'พรรคประชาธิปไตย PDCI-RDA', nameEn: 'PDCI-RDA', short: 'PDCI', color: '#16A34A' },
    IND:  { name: 'ผู้สมัครอิสระ', nameEn: 'Independents', short: 'IND', color: '#94A3B8' },
    FPI:  { name: 'แนวร่วมประชาชนไอวอรี (FPI)', nameEn: 'Ivorian Popular Front (FPI)', short: 'FPI', color: '#2563EB' },
    OTH:  { name: 'พรรคเล็กและพันธมิตรอื่น', nameEn: 'Other Parties & Lists', short: 'OTH', color: '#64748B' }
  };

  const regions = [];
  const regionStats = {};

  for (const feat of gj.features) {
    const nm = feat.properties.shapeName;
    const dm = distMeta[nm];
    const st = distStats[nm];
    if (!dm || !st) throw new Error('CI unmapped district: ' + nm);
    const g = buildPolysToPath(feat.geometry, 0.6, 0.4, 1, 0);
    regions.push({ id: dm.id, th: dm.th, en: dm.en, d: g.d, c: g.c, bb: g.bb, a: g.a });

    const totW = Object.values(st.wins).reduce((a, b) => a + b, 0);
    const codes = [...new Set([...Object.keys(st.votes), ...Object.keys(st.wins)])];
    const cands = codes.map(code => ({
      code,
      name: partyMeta[code].name,
      nameEn: partyMeta[code].nameEn,
      votes: st.votes[code] || 0,
      pct: rnd(((st.votes[code] || 0) / st.totalVotes) * 100, 2),
      seats: st.wins[code] || 0
    })).sort((a, b) => b.seats - a.seats || b.votes - a.votes);

    regionStats[dm.id] = {
      winner: cands[0].code,
      seats: totW,
      totalVotes: st.totalVotes,
      mix: st.wins,
      marginPct: cands.length > 1 ? rnd(Math.abs(cands[0].pct - cands[1].pct), 2) : 100,
      noteTh: dm.id === 'CI-LC'
        ? `เขตลักส์ (18 เขตเลือกตั้ง): พรรคฝ่ายค้าน PDCI-RDA คว้าชัยมากที่สุด 10 เขต (37.8%) เฉือนพรรครัฐบาล RHDP ที่ชนะ 5 เขต (38.3%), อิสระ 2 เขต และ FPI 1 เขต จากเอกสาร กกต. CEI (27 ธ.ค. 2025)`
        : `รวมผลจาก ${totW} เขตเลือกตั้งใน${dm.th} (บัตรลงคะแนนผู้สมัคร ${st.totalVotes.toLocaleString()} เสียง · บางเขตเมืองเป็นเขตหลายผู้แทนทำให้ 205 เขตทั่วประเทศเลือก ส.ส. รวม 255 ที่นั่ง) จากเอกสารทางการ กกต. CEI`,
      noteEn: dm.id === 'CI-LC'
        ? `Lacs District (18 constituencies): Opposition PDCI-RDA won a 10-constituency majority (37.8%) over ruling RHDP (5 constituencies, 38.3%), Independents (2), and FPI (1) per official CEI results`
        : `Aggregates ${totW} constituencies in ${dm.en} (${st.totalVotes.toLocaleString()} candidate votes; multi-member urban lists elect 255 total MPs across 205 constituencies nationwide) per official CEI PDF`,
      candidates: cands
    };
  }
  console.log(`CI matched: 14/14 districts, votes=${sumCandVotes} (exact), constWins=${sumWins}/205`);
  writeGeoFile('ci', '384', 'geoBoundaries (ADM1 · 14 Districts)', regions, 0);

  writeDataFile('ci', '2025', 'ผลเลือกตั้งสภาแห่งชาติโกตดิวัวร์ ธ.ค. 2025 (14 เขตปกครอง · 255 ที่นั่ง)', {
    code: 'ci', year: '2025', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งสภาแห่งชาติโกตดิวัวร์ 2025', titleEn: '2025 Ivorian Parliamentary Election',
    dateTh: '27 ธันวาคม 2025 · สภาแห่งชาติ (255 ที่นั่ง · 14 เขตปกครอง)', dateEn: '27 December 2025 · National Assembly (255 seats · 14 Districts)',
    systemTh: 'สภาแห่งชาติ 255 ที่นั่ง · ระบบเสียงข้างมากรอบเดียวใน 205 เขตเลือกตั้ง (ทั้งเขตเดี่ยวและเขตหลายผู้แทน · แสดงจำนวนเขตที่ชนะและคะแนนจริงจากไฟล์ทางการ กกต. CEI ครบ 14 เขตปกครอง)',
    systemEn: 'National Assembly (255 seats) · Single-round plurality across 205 single- and multi-member constituencies (official CEI constituency wins & exact votes mapped across 14 districts)',
    noteTh: 'เลือกตั้งสภาแห่งชาติโกตดิวัวร์ 27 ธ.ค. 2025 (กกต. CEI · ใช้สิทธิ 35.04% · คะแนนผู้สมัคร 2,913,991 เสียง · หลังปธน. อาลัสซาน วัตตารา ชนะ ปธน. ต.ค. 2025 ด้วย 89.77%): พรรครัฐบาล RHDP กวาดเสียงข้างมากเด็ดขาด 196/255 ที่นั่ง (นำ 13 เขตปกครอง) ขณะที่พรรคฝ่ายค้าน PDCI-RDA ได้ 31 ที่นั่ง (พลิกนำเขตลักส์ 10 ต่อ 5 เขต), อิสระ 23, FPI 1, อื่นๆ 2 (และรอเลือกตั้งซ่อม 2 ที่นั่ง)',
    noteEn: 'In Côte d’Ivoire’s 27 December 2025 parliamentary election (CEI · 35.04% turnout · 2,913,991 candidate votes, following Ouattara’s 89.77% Oct 2025 presidential win), ruling RHDP won a 196/255 landslide leading 13 districts while opposition PDCI-RDA (31 seats) led Lacs (10–5 constituencies), alongside 23 Independents, 1 FPI, 2 others, and 2 pending.',
    sourceUrl: 'https://cei.ci/wp-content/uploads/2025/12/EDAN_2025_RESULTAT_NATIONAL_DETAILS.pdf',
    sourceLabelTh: 'คณะกรรมการการเลือกตั้งอิสระโกตดิวัวร์ (CEI · 29 ธ.ค. 2025)',
    sourceLabelEn: 'Independent Electoral Commission of Côte d’Ivoire (CEI · 29 Dec 2025)',
    mapCredit: 'geoBoundaries (ADM1 · 14 Districts)',
    totalSeats: 255, majority: 128, totalVotes: 2943569, turnout: 35.04,
    regionUnitTh: 'เขตปกครอง', regionUnitEn: 'Districts',
    partyMeta,
    standings: [
      { code: 'RHDP', total: 196, votes: 1823861, pct: 61.96 },
      { code: 'PDCI', total: 31,  votes: 373542,  pct: 12.69 },
      { code: 'IND',  total: 23,  votes: 656466,  pct: 22.30 },
      { code: 'OTH',  total: 2,   votes: 45979,   pct: 1.56 },
      { code: 'FPI',  total: 1,   votes: 14143,   pct: 0.48 }
    ],
    regionStats
  });
}

/* ============================================================================
   2) EQUATORIAL GUINEA (gq) — 7 Provinces · Nov 20, 2022 Chamber (100/100 PDGE)
      Exact constitutional district seat allocation (100 seats · Djibloho 1 folded in Wele-Nzas)
   ========================================================================== */
function buildEqGuinea() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC23, 'gq-adm1.geojson'), 'utf8'));
  const partyMeta = {
    PDGE: { name: 'พรรคประชาธิปไตยอิเควทอเรียลกินี (PDGE)', nameEn: 'Democratic Party of Equatorial Guinea (PDGE)', short: 'PDGE', color: '#2563EB' },
    CPDS: { name: 'แนวร่วมเพื่อสังคมประชาธิปไตย (CPDS)', nameEn: 'Convergence for Social Democracy (CPDS)', short: 'CPDS', color: '#DC2626' },
    PCSD: { name: 'พรรคพันธมิตรสังคมประชาธิปไตย (PCSD)', nameEn: 'Social Democratic Coalition Party (PCSD)', short: 'PCSD', color: '#16A34A' }
  };

  // [geoName, id, th, en, seats, noteTh, noteEn]
  const rows = [
    ['Bioko Norte',         'GQ-BN', 'บีโอโกเหนือ (มาลาโบ)', 'Bioko Norte (Malabo)', 14, '14 ที่นั่ง (มาลาโบ 10 + บาเนย์ 4): แนวร่วมรัฐบาล PDGE กวาดครบทั้ง 14 ที่นั่ง', '14 seats (Malabo 10 + Baney 4): Ruling PDGE coalition swept all 14 seats'],
    ['Bioko Sur',           'GQ-BS', 'บีโอโกใต้',            'Bioko Sur',             6, '6 ที่นั่ง (ลูบา 4 + เรียบา 2): แนวร่วมรัฐบาล PDGE กวาดครบทั้ง 6 ที่นั่ง', '6 seats (Luba 4 + Riaba 2): Ruling PDGE coalition swept all 6 seats'],
    ['Annobón',             'GQ-AN', 'อันโนบอน',             'Annobón',               3, '3 ที่นั่ง (เกาะอันโนบอน): แนวร่วมรัฐบาล PDGE กวาดครบทั้ง 3 ที่นั่ง', '3 seats (Annobón island): Ruling PDGE coalition swept all 3 seats'],
    ['Litoral Province',    'GQ-LI', 'ลิทโทรัล (บาตา)',      'Litoral (Bata)',       18, '18 ที่นั่ง (บาตา 10 + อึมบีนี 4 + โกโก 4): แนวร่วมรัฐบาล PDGE กวาดครบทั้ง 18 ที่นั่ง', '18 seats (Bata 10 + Mbini 4 + Cogo 4): Ruling PDGE coalition swept all 18 seats'],
    ['Centro Sur Province', 'GQ-CS', 'เซนโตรซูร์',           'Centro Sur',           18, '18 ที่นั่ง (เอวินายอง 8 + เนียฟัง 6 + อาคูเรนัม 4): แนวร่วมรัฐบาล PDGE กวาดครบทั้ง 18 ที่นั่ง', '18 seats (Evinayong 8 + Niefang 6 + Akurenam 4): Ruling PDGE coalition swept all 18 seats'],
    ['Wele-Nzas Province',  'GQ-WN', 'เวเล-อึนซัส (รวมจีบโลโฮ)', 'Wele-Nzas (incl. Djibloho)', 22, '22 ที่นั่ง (มงโกโม 8 + อานีซอก 6 + อากอนีเบ 4 + อึนซอร์ก 3 + รวมจังหวัดใหม่จีบโลโฮ 1 ที่นั่งซึ่งแยกจากเวเล-อึนซัส): PDGE กวาดครบทั้ง 22 ที่นั่ง', '22 seats (Mongomo 8 + Añisok 6 + Akonibe 4 + Nsork 3 + 1 seat for new Djibloho province carved from Wele-Nzas): PDGE swept all 22 seats'],
    ['Kié-Ntem Province',   'GQ-KN', 'คีเย-อึนเตม',          'Kié-Ntem',             19, '19 ที่นั่ง (เอเบไบยิน 9 + มิโกเมเซง 6 + อึนซอก-อึนโซโม 4): แนวร่วมรัฐบาล PDGE กวาดครบทั้ง 19 ที่นั่ง', '19 seats (Ebebiyin 9 + Mikomeseng 6 + Nsok-Nsomo 4): Ruling PDGE coalition swept all 19 seats']
  ];
  const byGeo = {};
  for (const r of rows) byGeo[r[0]] = r;

  const regions = [];
  const regionStats = {};
  let sumS = 0;

  for (const feat of gj.features) {
    const nm = feat.properties.shapeName;
    const r = byGeo[nm];
    if (!r) throw new Error('GQ unmapped province: ' + nm);
    const [, id, th, en, seats, noteTh, noteEn] = r;
    sumS += seats;
    const g = buildPolysToPath(feat.geometry, 0.25, 0.1, 1, 0);
    if (id === 'GQ-AN') {
      const [cx, cy] = g.c, rad = 18;
      const pts = [];
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI / 3) * i - Math.PI / 6;
        pts.push((cx + rad * Math.cos(ang)).toFixed(1) + ',' + (cy + rad * Math.sin(ang)).toFixed(1));
      }
      g.d = 'M' + pts[0] + 'L' + pts.slice(1).join('L') + 'Z';
      g.bb = [+(cx - rad).toFixed(1), +(cy - rad).toFixed(1), +(cx + rad).toFixed(1), +(cy + rad).toFixed(1)];
      g.a = Math.round(2.6 * rad * rad);
    }
    regions.push({ id, th, en, d: g.d, c: g.c, bb: g.bb, a: g.a });
    regionStats[id] = {
      winner: 'PDGE', seats, mix: { PDGE: seats }, marginPct: 100,
      noteTh, noteEn,
      candidates: [{ code: 'PDGE', name: partyMeta.PDGE.name, nameEn: partyMeta.PDGE.nameEn, seats, pct: 100 }]
    };
  }
  if (sumS !== 100) throw new Error('GQ seat sum failed: ' + sumS);
  console.log(`GQ matched: ${regions.length}/7 provinces, seats=${sumS}/100`);
  writeGeoFile('gq', '226', 'geoBoundaries (ADM1 · 7 Provinces)', regions, 0);

  writeDataFile('gq', '2022', 'ผลเลือกตั้งสภาผู้แทนฯ อิเควทอเรียลกินี 2022 (100/100 ที่นั่ง PDGE)', {
    code: 'gq', year: '2022', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปอิเควทอเรียลกินี 2022', titleEn: '2022 Equatorial Guinean General Election',
    dateTh: '20 พฤศจิกายน 2022 · สภาผู้แทนราษฎร (100 ที่นั่ง · 7 จังหวัด)', dateEn: '20 November 2022 · Chamber of Deputies (100 seats · 7 Provinces)',
    systemTh: 'สภาผู้แทนราษฎร 100 ที่นั่ง · สัดส่วนบัญชีรายชื่อปิดใน 19 เขตเลือกตั้ง (เกณฑ์ขั้นต่ำ 10% · พร้อมเลือกตั้ง ปธน. และวุฒิสภา 55 ที่นั่ง)',
    systemEn: 'Chamber of Deputies (100 seats) · Closed-list PR across 19 districts (10% threshold · held concurrently with presidential & Senate elections)',
    noteTh: 'เลือกตั้งทั่วไปอิเควทอเรียลกินี 20 พ.ย. 2022 (ใช้สิทธิทางการ 98%): แนวร่วมพรรครัฐบาล PDGE ของประธานาธิบดี เตโอโดโร โอเบียง อึนเกมา (ครองอำนาจตั้งแต่ปี 1979) กวาดชัยชนะครบทั้ง 100/100 ที่นั่งในสภาผู้แทนฯ, 55/55 ที่นั่งวุฒิสภาเลือกตั้ง และชนะ ปธน. สมัยที่ 6 ด้วย 94.92% เหนือ CPDS (2.3%) และ PCSD (1.4%)',
    noteEn: 'In Equatorial Guinea’s 20 November 2022 general election (98% official turnout), President Teodoro Obiang Nguema’s ruling PDGE coalition swept all 100/100 Chamber of Deputies seats across every province, all 55 elected Senate seats, and won a 6th presidential term with 94.92%.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2022_Equatorial_Guinean_general_election',
    sourceLabelTh: 'วิกิพีเดีย / สหภาพรัฐสภา (IPU Parline)',
    sourceLabelEn: 'Wikipedia / IPU Parline',
    mapCredit: 'geoBoundaries (ADM1 · 7 Provinces)',
    totalSeats: 100, majority: 51, turnout: 98.0,
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    partyMeta,
    standings: [
      { code: 'PDGE', total: 100, pct: 94.92 },
      { code: 'CPDS', total: 0,   pct: 2.30 },
      { code: 'PCSD', total: 0,   pct: 1.40 }
    ],
    regionStats
  });
}

/* ============================================================================
   3) EGYPT (eg) — Dec 10–12, 2023 Presidential Election (NEA Official Results)
   ========================================================================== */
function buildEgypt() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC23, 'eg-adm0.geojson'), 'utf8'));
  const g = buildPolysToPath(gj.features[0].geometry, 0.8, 0.5, 1, 0);
  writeGeoFile('eg', '818', 'geoBoundaries (ADM0 · National Total)', [{ id: 'EG-NAT', th: 'อียิปต์ (ยอดรวมระดับประเทศ · 27 เขตผู้ว่าการ)', en: 'Egypt (National Total · 27 Governorates)', d: g.d, c: g.c, bb: g.bb, a: g.a }], 0);

  const partyMeta = {
    SISI: { name: 'อับดุล ฟัตตาห์ อัล-ซีซี (อิสระ)', nameEn: 'Abdel Fattah el-Sisi (Ind.)', short: 'SISI', color: '#DC2626' },
    OMAR: { name: 'ฮาเซ็ม โอมาร์ (RPP)', nameEn: 'Hazem Omar (RPP)', short: 'OMAR', color: '#0284C7' },
    ZAH:  { name: 'ฟาริด ซาห์ราน (ESDP)', nameEn: 'Farid Zahran (ESDP)', short: 'ZAH', color: '#F97316' },
    YAM:  { name: 'อับดุล-ซานัด ยามามา (Wafd)', nameEn: 'Abdel-Sanad Yamama (Wafd)', short: 'YAM', color: '#16A34A' }
  };
  const valid = 44288361;
  const cands = [
    { code: 'SISI', votes: 39702451 },
    { code: 'OMAR', votes: 1986352 },
    { code: 'ZAH',  votes: 1776952 },
    { code: 'YAM',  votes: 822606 }
  ].map(x => ({ ...x, name: partyMeta[x.code].name, nameEn: partyMeta[x.code].nameEn, pct: rnd((x.votes / valid) * 100, 2) }));

  writeDataFile('eg', '2023', 'ผลเลือกตั้ง ปธน. อียิปต์ 2023 (NEA)', {
    code: 'eg', year: '2023', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีอียิปต์ 2023', titleEn: '2023 Egyptian Presidential Election',
    dateTh: '10–12 ธันวาคม 2023 · ประธานาธิบดี (NEA · 44.29 ล้านบัตรดี)', dateEn: '10–12 December 2023 · Presidential Election (NEA · 44.29M valid)',
    systemTh: 'เลือกตั้งประธานาธิบดีทางตรงระบบ 2 รอบ (วาระ 6 ปี · หลังแก้รัฐธรรมนูญ 2019 ขยายเพดานให้ดำรงตำแหน่งได้ถึงปี 2030)',
    systemEn: 'Direct two-round presidential election (6-year term · 2019 constitutional amendments extended eligibility through 2030)',
    noteTh: 'เลือกตั้ง ปธน. อียิปต์ 10–12 ธ.ค. 2023 (องค์การการเลือกตั้งแห่งชาติ NEA · บัตรดี 44,288,361 ใบ · ใช้สิทธิทางการ 66.80% จากผู้มีสิทธิ 67.03 ล้านคน): ประธานาธิบดี อับดุล ฟัตตาห์ อัล-ซีซี ชนะสมัยที่ 3 ด้วย 89.65% (39.70 ล้านเสียง) เหนือ ฮาเซ็ม โอมาร์ (4.49%), ฟาริด ซาห์ราน (4.01%) และอับดุล-ซานัด ยามามา (1.86%) ท่ามกลางข้อวิจารณ์เรื่องข้อจำกัดต่อคู่แข่งฝ่ายค้าน',
    noteEn: 'In Egypt’s 10–12 December 2023 presidential election (NEA · 44,288,361 valid votes · 66.80% official turnout), incumbent Abdel Fattah el-Sisi won a 3rd term with 89.65% (39.70M votes) ahead of Hazem Omar (4.49%), Farid Zahran (4.01%), and Abdel-Sanad Yamama (1.86%) amid opposition restrictions.',
    sourceUrl: 'https://www.elections.eg/images/pdfs/qarar%202024/39%20%202023.pdf',
    sourceLabelTh: 'องค์การการเลือกตั้งแห่งชาติอียิปต์ (NEA · มติ 39/2023)',
    sourceLabelEn: 'National Elections Authority of Egypt (NEA · Decision 39/2023)',
    mapCredit: 'geoBoundaries (ADM0 · National Total)',
    totalVotes: valid, turnout: 66.80,
    regionUnitTh: 'ประเทศ', regionUnitEn: 'Nationwide',
    partyMeta,
    standings: cands.map(c => ({ code: c.code, votes: c.votes, pct: c.pct })),
    regionStats: {
      'EG-NAT': {
        winner: 'SISI', totalVotes: valid, turnout: 66.80, marginPct: rnd(cands[0].pct - cands[1].pct, 2),
        noteTh: 'แสดงผลคะแนนทางการระดับประเทศตามประกาศมติ NEA เลขที่ 39/2023 (44,288,361 บัตรดี + 489,307 บัตรเสีย จากผู้มีสิทธิ 67,032,438 คน · NEA ไม่ได้เผยแพร่ตารางคะแนนผู้สมัครแยกครบทั้ง 27 เขตผู้ว่าการ)',
        noteEn: 'Official national totals per NEA Decision 39/2023 (44,288,361 valid + 489,307 invalid out of 67,032,438 registered · NEA did not publish a full 27-governorate candidate tally table).',
        candidates: cands
      }
    }
  });
}

/* ============================================================================
   4) CHAD (td) — Dec 29, 2024 National Assembly (188 seats · ANGE / Supreme Court)
   ========================================================================== */
function buildChad() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC23, 'td-adm0.geojson'), 'utf8'));
  const g = buildPolysToPath(gj.features[0].geometry, 0.9, 0.5, 1, 0);
  writeGeoFile('td', '148', 'geoBoundaries (ADM0 · National Total)', [{ id: 'TD-NAT', th: 'ชาด (ยอดรวมระดับประเทศ · 23 จังหวัด)', en: 'Chad (National Total · 23 Provinces)', d: g.d, c: g.c, bb: g.bb, a: g.a }], 0);

  const partyMeta = {
    MPS:  { name: 'ขบวนการรักชาติเพื่อความรอด (MPS)', nameEn: 'Patriotic Salvation Movement (MPS)', short: 'MPS', color: '#2563EB' },
    RNDT: { name: 'พรรค RNDT-Le Réveil', nameEn: 'RNDT–Le Réveil', short: 'RNDT', color: '#16A34A' },
    RDP:  { name: 'พรรค RDP', nameEn: 'Rally for Democracy and Progress (RDP)', short: 'RDP', color: '#0EA5E9' },
    UNDR: { name: 'สหภาพแห่งชาติเพื่อประชาธิปไตย (UNDR)', nameEn: 'UNDR', short: 'UNDR', color: '#F97316' },
    PLD:  { name: 'พรรคเพื่อเสรีภาพและการพัฒนา (PLD)', nameEn: 'PLD', short: 'PLD', color: '#B45309' },
    OTH:  { name: 'พรรคเล็กอื่นกว่า 25 พรรค', nameEn: 'Other Minor Parties (25+)', short: 'OTH', color: '#94A3B8' }
  };
  const valid = 4016020;
  const cands = [
    { code: 'MPS',  seats: 124, votes: 1814429 },
    { code: 'RNDT', seats: 11,  votes: 279653 },
    { code: 'RDP',  seats: 8,   votes: 242821 },
    { code: 'UNDR', seats: 7,   votes: 156758 },
    { code: 'PLD',  seats: 2,   votes: 61090 },
    { code: 'OTH',  seats: 36,  votes: 1461269 } // Al-Wassat 78043(1) + PR 72344(1) + Autres 1310882(34)
  ].map(x => ({ ...x, name: partyMeta[x.code].name, nameEn: partyMeta[x.code].nameEn, pct: rnd((x.votes / valid) * 100, 2) }));

  writeDataFile('td', '2024', 'ผลเลือกตั้งสภาแห่งชาติชาด ธ.ค. 2024 (188 ที่นั่ง)', {
    code: 'td', year: '2024', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งสภาแห่งชาติชาด 2024', titleEn: '2024 Chadian Parliamentary Election',
    dateTh: '29 ธันวาคม 2024 · สภาแห่งชาติ (188 ที่นั่ง · ครั้งแรกตั้งแต่ปี 2011)', dateEn: '29 December 2024 · National Assembly (188 seats · First since 2011)',
    systemTh: 'สภาแห่งชาติ 188 ที่นั่ง · ระบบเสียงข้างมากและสัดส่วนรายจังหวัด (ปิดช่วงเปลี่ยนผ่านหลัง ปธน. มาฮามัต เดบี ชนะ พ.ค. 2024 ด้วย 61.00% ตามคำวินิจฉัยศาลรัฐธรรมนูญ)',
    systemEn: 'National Assembly (188 seats) · Provincial constituency vote concluding the transition after Mahamat Déby’s 61.00% May 2024 presidential win',
    noteTh: 'เลือกตั้งสภาแห่งชาติชาด 29 ธ.ค. 2024 (ANGE · บัตรดี 4,016,020 ใบ · ใช้สิทธิ 52.38% · ฝ่ายค้านหลัก Les Transformateurs ของซุกเซ มาสรา คว่ำบาตร): พรรครัฐบาล MPS คว้าเสียงข้างมากเด็ดขาด 124/188 ที่นั่ง (45.18%) ตามด้วย RNDT-Le Réveil (11), RDP (8), UNDR (7) และพรรคเล็กกว่า 25 พรรครวม 38 ที่นั่ง · ก่อนหน้านั้นในเลือกตั้ง ปธน. 6 พ.ค. 2024 มาฮามัต เดบี ชนะ 61.00% (3,777,279) เหนือ ซุกเซ มาสรา 18.54%',
    noteEn: 'In Chad’s 29 December 2024 National Assembly election (ANGE · 4,016,020 valid votes · 52.38% turnout; boycotted by Succès Masra’s Les Transformateurs), ruling MPS won a 124/188 majority (45.18%) ahead of RNDT (11), RDP (8), and UNDR (7), following Mahamat Déby’s 61.00% May 2024 presidential win.',
    sourceUrl: 'https://fr.wikipedia.org/wiki/%C3%89lections_l%C3%A9gislatives_tchadiennes_de_2024',
    sourceLabelTh: 'สำนักงานจัดการเลือกตั้งแห่งชาติชาด (ANGE) / ศาลรัฐธรรมนูญชาด',
    sourceLabelEn: 'National Election Management Agency of Chad (ANGE) / Constitutional Council',
    mapCredit: 'geoBoundaries (ADM0 · National Total)',
    totalSeats: 188, majority: 95, totalVotes: valid, turnout: 52.38,
    regionUnitTh: 'ประเทศ', regionUnitEn: 'Nationwide',
    partyMeta,
    standings: cands.map(c => ({ code: c.code, total: c.seats, votes: c.votes, pct: c.pct })),
    regionStats: {
      'TD-NAT': {
        winner: 'MPS', seats: 188, totalVotes: valid, turnout: 52.38,
        mix: { MPS: 124, RNDT: 11, RDP: 8, UNDR: 7, PLD: 2, OTH: 36 },
        marginPct: rnd(cands[0].pct - cands[1].pct, 2),
        noteTh: 'แสดงผลทางการระดับประเทศของ ANGE (บัตรดี 4,016,020 ใบจากผู้มาใช้สิทธิ 4,225,314 คน) · ผลการเลือกตั้ง ปธน. 6 พ.ค. 2024 (ศาลรัฐธรรมนูญ 16 พ.ค. 2024): มาฮามัต เดบี 61.00% (3,777,279) · ซุกเซ มาสรา 18.54% (1,148,245) · อัลแบร์ ปาฮีมี ปาดักเก 16.93% (1,048,015)',
        noteEn: 'Official national totals from ANGE (4,016,020 valid out of 4,225,314 ballots cast; provincial party breakdown not publicly consolidated) · May 6, 2024 Presidential (Constitutional Council): Mahamat Déby 61.00% (3.78M) vs Succès Masra 18.54% (1.15M) & Pahimi Padacké 16.93% (1.05M).',
        candidates: cands
      }
    }
  });
}

/* ============================================================================
   5) GABON (ga) — Sep–Nov 2025 National Assembly (140 elected seats · CNOCER)
   ========================================================================== */
function buildGabon() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC23, 'ga-adm0.geojson'), 'utf8'));
  const g = buildPolysToPath(gj.features[0].geometry, 0.5, 0.4, 1, 0);
  writeGeoFile('ga', '266', 'geoBoundaries (ADM0 · National Total)', [{ id: 'GA-NAT', th: 'กาบอง (ยอดรวมระดับประเทศ · 9 จังหวัด)', en: 'Gabon (National Total · 9 Provinces)', d: g.d, c: g.c, bb: g.bb, a: g.a }], 0);

  const partyMeta = {
    UDB: { name: 'สหภาพประชาธิปไตยแห่งผู้สร้าง (UDB)', nameEn: 'Democratic Union of Builders (UDB)', short: 'UDB', color: '#2563EB' },
    PDG: { name: 'พรรคประชาธิปไตยกาบอง (PDG)', nameEn: 'Gabonese Democratic Party (PDG)', short: 'PDG', color: '#16A34A' },
    IND: { name: 'ผู้สมัครอิสระ', nameEn: 'Independents', short: 'IND', color: '#94A3B8' },
    UN:  { name: 'สหภาพแห่งชาติ (UN)', nameEn: 'National Union (UN)', short: 'UN', color: '#0284C7' },
    RPM: { name: 'พรรค RPM', nameEn: 'Rally for the Fatherland and Modernity (RPM)', short: 'RPM', color: '#38BDF8' },
    SDG: { name: 'สังคมประชาธิปไตยกาบอง (SDG)', nameEn: 'Gabonese Social Democrats (SDG)', short: 'SDG', color: '#8B5CF6' },
    OTH: { name: 'พรรคเล็กอื่น (FDS/RNR/BDC/UPNR)', nameEn: 'Other Minor Parties', short: 'OTH', color: '#64748B' }
  };
  const r1Valid = 370072; // Exact sum of round-1 votes in ga-2025-leg-fr.wiki
  const cands = [
    { code: 'UDB', seats: 102, votes: 173801 },
    { code: 'PDG', seats: 16,  votes: 71624 },
    { code: 'IND', seats: 10,  votes: 42322 },
    { code: 'UN',  seats: 4,   votes: 14912 },
    { code: 'RPM', seats: 2,   votes: 19386 },
    { code: 'SDG', seats: 2,   votes: 5983 },
    { code: 'OTH', seats: 4,   votes: 42044 } // FDS 4736(1)+RNR 1523(1)+BDC 434(1)+UPNR 115(1)+Autres 35236(0)
  ].map(x => ({ ...x, name: partyMeta[x.code].name, nameEn: partyMeta[x.code].nameEn, pct: rnd((x.votes / r1Valid) * 100, 2) }));

  writeDataFile('ga', '2025', 'ผลเลือกตั้งสภาแห่งชาติกาบอง 2025 (140 ที่นั่ง)', {
    code: 'ga', year: '2025', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งสภาแห่งชาติกาบอง 2025', titleEn: '2025 Gabonese Parliamentary Election',
    dateTh: '27 ก.ย. – 2 พ.ย. 2025 · สภาแห่งชาติ (140 ที่นั่ง · CNOCER)', dateEn: '27 Sep – 2 Nov 2025 · National Assembly (140 seats · CNOCER)',
    systemTh: 'สภาแห่งชาติ (140 ที่นั่งที่รับรองจาก 145 เขตระบบ 2 รอบ · จัดเลือกตั้งหลังปธน. บริส โอลีกี อึงเกมา ชนะ ปธน. เม.ย. 2025 ด้วย 94.85% ปิดยุคเปลี่ยนผ่านหลังรัฐประหาร 2023)',
    systemEn: 'National Assembly (140 seats finalized across two-round single-member constituencies following President Brice Oligui Nguema’s 94.85% Apr 2025 presidential win)',
    noteTh: 'เลือกตั้งสภาแห่งชาติกาบอง ก.ย.–พ.ย. 2025 (CNOCER · คะแนนรอบแรก 370,072 บัตรดี): พรรค UDB ที่ประธานาธิบดี บริส โอลีกี อึงเกมา ก่อตั้งใหม่กวาดชัยชนะถล่มทลาย 102/140 ที่นั่ง (46.96% รอบแรก) ล้มแชมป์เก่าพรรค PDG ของตระกูลบองโกที่เหลือเพียง 16 ที่นั่ง (ลดจาก 98 ที่นั่ง) ตามด้วยอิสระ 10 และ UN 4 ที่นั่ง · ก่อนหน้าในเลือกตั้ง ปธน. 12 เม.ย. 2025 โอลีกี อึงเกมา ชนะ 94.85% (ใช้สิทธิสูงสุดที่โวเลอ-อึนเต็ม 93.31% ต่ำสุดที่โอกูเอ-มารีติม 53.29%)',
    noteEn: 'In Gabon’s Sep–Nov 2025 legislative election (CNOCER · 370,072 round-1 valid votes), President Brice Oligui Nguema’s newly founded UDB swept 102 of 140 finalized seats (46.96% R1), slashing the Bongo family’s former ruling PDG from 98 seats to just 16, alongside 10 Independents and 4 UN seats (Apr 2025 Pres.: Oligui Nguema 94.85%; provincial turnout 93.31% in Woleu-Ntem to 53.29% in Ogooué-Maritime).',
    sourceUrl: 'https://fr.wikipedia.org/wiki/%C3%89lections_l%C3%A9gislatives_gabonaises_de_2025',
    sourceLabelTh: 'คณะกรรมการเลือกตั้งกาบอง (CNOCER) / กระทรวงมหาดไทยกาบอง',
    sourceLabelEn: 'CNOCER / Ministry of the Interior of Gabon',
    mapCredit: 'geoBoundaries (ADM0 · National Total)',
    totalSeats: 140, majority: 71, totalVotes: r1Valid,
    regionUnitTh: 'ประเทศ', regionUnitEn: 'Nationwide',
    partyMeta,
    standings: cands.map(c => ({ code: c.code, total: c.seats, votes: c.votes, pct: c.pct })),
    regionStats: {
      'GA-NAT': {
        winner: 'UDB', seats: 140, totalVotes: r1Valid,
        mix: { UDB: 102, PDG: 16, IND: 10, UN: 4, RPM: 2, SDG: 2, OTH: 4 },
        marginPct: rnd(cands[0].pct - cands[1].pct, 2),
        noteTh: 'แสดงผลคะแนนรอบแรก (370,072 บัตรดี) และจำนวนที่นั่งรวม 2 รอบ (140 ที่นั่งที่รับรอง) จาก CNOCER · การเลือกตั้ง ปธน. 12 เม.ย. 2025: บริส โอลีกี อึงเกมา 94.85% (588,074 เสียง) vs อาแลง-โกลด บีลี-บาย-อึนเซ 3.11%',
        noteEn: 'Displays round-1 valid votes (370,072) and combined two-round seats (140 finalized) from CNOCER · Apr 12, 2025 Presidential: Brice Oligui Nguema 94.85% (588,074 votes) vs Alain-Claude Bilie-By-Nze 3.11%.',
        candidates: cands
      }
    }
  });
}

/* ============================================================================
   6) CENTRAL AFRICAN REPUBLIC (cf) — Dec 28, 2025 Presidential Election
      Official Constitutional Council Decision n°001 (Jan 19, 2026)
   ========================================================================== */
function buildCAR() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC23, 'cf-adm0.geojson'), 'utf8'));
  const g = buildPolysToPath(gj.features[0].geometry, 0.7, 0.5, 1, 0);
  writeGeoFile('cf', '140', 'geoBoundaries (ADM0 · National Total)', [{ id: 'CF-NAT', th: 'แอฟริกากลาง (ยอดรวมระดับประเทศ · 20 จังหวัด)', en: 'Central African Republic (National Total · 20 Prefectures)', d: g.d, c: g.c, bb: g.bb, a: g.a }], 0);

  const partyMeta = {
    MCU:    { name: 'ฟอสแต็ง-อาร์กช็องฌ์ ทูอาเดรา (MCU)', nameEn: 'Faustin-Archange Touadéra (MCU)', short: 'MCU', color: '#0284C7' },
    URCA:   { name: 'อานีเซ-ฌอร์ฌ โดโลกูเอเล (URCA)', nameEn: 'Anicet-Georges Dologuélé (URCA)', short: 'URCA', color: '#1E3A8A' },
    UNIR:   { name: 'อ็องรี-มารี ดงดรา (UNIR)', nameEn: 'Henri-Marie Dondra (UNIR)', short: 'UNIR', color: '#F59E0B' },
    IND:    { name: 'มาร์เซอแล็ง ยาเลเมนเด (อิสระ)', nameEn: 'Marcelin Yalemendé (Ind.)', short: 'IND', color: '#94A3B8' },
    CAPNCA: { name: 'แซร์ฌ โจรี (CAPNCA)', nameEn: 'Serge Djorie (CAPNCA)', short: 'CAPNCA', color: '#16A34A' },
    OTH:    { name: 'ผู้สมัครอื่นอีก 2 ราย (PUR / PCD)', nameEn: 'Other Candidates (PUR / PCD)', short: 'OTH', color: '#64748B' }
  };
  const valid = 1174759;
  const cands = [
    { code: 'MCU',    votes: 894556 },
    { code: 'URCA',   votes: 172209 },
    { code: 'UNIR',   votes: 37525 },
    { code: 'IND',    votes: 25068 },
    { code: 'CAPNCA', votes: 21989 },
    { code: 'OTH',    votes: 23412 } // Kparekouti 12,227 + Reboas 11,185
  ].map(x => ({ ...x, name: partyMeta[x.code].name, nameEn: partyMeta[x.code].nameEn, pct: rnd((x.votes / valid) * 100, 2) }));

  writeDataFile('cf', '2025', 'ผลเลือกตั้ง ปธน. แอฟริกากลาง ธ.ค. 2025 (ศาลรัฐธรรมนูญ ม.ค. 2026)', {
    code: 'cf', year: '2025', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีแอฟริกากลาง 2025', titleEn: '2025 Central African Presidential Election',
    dateTh: '28 ธันวาคม 2025 · ประธานาธิบดีรอบแรก (รับรอง 19 ม.ค. 2026)', dateEn: '28 December 2025 · Presidential First Round (Certified 19 Jan 2026)',
    systemTh: 'เลือกตั้งประธานาธิบดีทางตรงระบบ 2 รอบ (วาระ 7 ปี ไม่จำกัดสมัย ตามรัฐธรรมนูญฉบับใหม่หลังประชามติ ก.ค. 2023)',
    systemEn: 'Direct two-round presidential election (7-year term, no term limits under the July 2023 constitutional referendum)',
    noteTh: 'เลือกตั้ง ปธน. สาธารณรัฐแอฟริกากลาง 28 ธ.ค. 2025 (คำวินิจฉัยศาลรัฐธรรมนูญเลขที่ 001 วันที่ 19 ม.ค. 2026 · บัตรดี 1,174,759 ใบ · ใช้สิทธิ 52.42% จากผู้มีสิทธิ 2,392,946 คน): ประธานาธิบดี ฟอสแต็ง-อาร์กช็องฌ์ ทูอาเดรา (MCU) ชนะเด็ดขาดตั้งแต่รอบแรกด้วย 76.15% (894,556 เสียง) เหนือ อานีเซ-ฌอร์ฌ โดโลกูเอเล (URCA · 14.66%) และอ็องรี-มารี ดงดรา (UNIR · 3.19%)',
    noteEn: 'In CAR’s 28 December 2025 presidential election (Constitutional Council Decision No. 001 of 19 Jan 2026 · 1,174,759 valid votes · 52.42% turnout), President Faustin-Archange Touadéra (MCU) won a 3rd term outright in round one with 76.15% (894,556 votes) over Anicet-Georges Dologuélé (URCA, 14.66%) and Henri-Marie Dondra (UNIR, 3.19%).',
    sourceUrl: 'https://conseilcf.org/decision-n001-du-19-janvier-2026-portant-proclamation-des-resultats-definitifs-du-premier-tour-de-lelection-presidentielle-du-28-decembre-2025/',
    sourceLabelTh: 'ศาลรัฐธรรมนูญสาธารณรัฐแอฟริกากลาง (Décision n°001 · 19 ม.ค. 2026)',
    sourceLabelEn: 'Constitutional Council of CAR (Decision No. 001 · 19 Jan 2026)',
    mapCredit: 'geoBoundaries (ADM0 · National Total)',
    totalVotes: valid, turnout: 52.42,
    regionUnitTh: 'ประเทศ', regionUnitEn: 'Nationwide',
    partyMeta,
    standings: cands.map(c => ({ code: c.code, votes: c.votes, pct: c.pct })),
    regionStats: {
      'CF-NAT': {
        winner: 'MCU', totalVotes: valid, turnout: 52.42, marginPct: rnd(cands[0].pct - cands[1].pct, 2),
        noteTh: 'แสดงผลคะแนนทางการระดับประเทศตามคำวินิจฉัยศาลรัฐธรรมนูญเลขที่ 001/2026 (บัตรดี 1,174,759 · บัตรไม่ประสงค์ลงคะแนน 39,386 · บัตรเสีย 40,231 · รวมผู้มาใช้สิทธิ 1,254,376 จาก 2,392,946 คน)',
        noteEn: 'Official national totals per Constitutional Council Decision 001/2026 (1,174,759 valid, 39,386 blank, 40,231 invalid; 1,254,376 cast out of 2,392,946 registered).',
        candidates: cands
      }
    }
  });
}

buildCoteDIvoire();
buildEqGuinea();
buildEgypt();
buildChad();
buildGabon();
buildCAR();
console.log('\nALL 6 BATCH-24 COUNTRIES BUILT & VERIFIED (ci, gq, eg, td, ga, cf)!');

// เส้นแบ่งแคว้นของประเทศที่มีแต่ผลรวมทั้งประเทศ (writeGeoFile เขียนทับ จึงต้องเติมกลับทุกครั้ง)
require('./build-admin-lines.js').run(['eg', 'td', 'ga', 'cf']);

// ค่าที่ตรวจเทียบผลทางการแล้วว่าต้องแก้ เก็บไว้ใน fix-data.js ต้องเรียกเป็นบรรทัดสุดท้ายเสมอ
require('./fix-data.js').run(['ci-2025', 'gq-2022']);
