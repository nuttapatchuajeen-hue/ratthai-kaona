/* ============================================================================
   election/world/build-batch15.js
   สร้างชุดแผนที่รายจังหวัด/เขต + ผลเลือกตั้งล่าสุด Batch 15 (6 ประเทศ -> รวม 88 ประเทศ!):
   - อิรัก (iq)        : 18 เขตผู้ว่าราชการ + สภาผู้แทนฯ พ.ย. 2025 (329 ที่นั่ง)
   - สิงคโปร์ (sg)     : 5 ภูมิภาค (จาก 33 เขต GRC/SMC) + รัฐสภา พ.ค. 2025 (97 ที่นั่งเลือกตั้ง)
   - มอนเตเนโกร (me)   : 23 เทศบาล + ปธน. รอบ 2 เม.ย. 2023 (มิลาโตวิช 58.88% vs ดูคาโนวิช 41.12%)
   - นามิเบีย (na)     : 13 แคว้น (รวม 121 เขตเลือกตั้ง) + สมัชชาแห่งชาติ พ.ย. 2024 (96 ที่นั่งเลือกตั้ง)
   - เซนต์ลูเซีย (lc)  : 10 เขต (จาก 17 เขตเลือกตั้ง) + สภาผู้แทนฯ ธ.ค. 2025 (17 ที่นั่ง)
   - บาร์เบโดส (bb)   : 11 แพริช (จาก 30 เขตเลือกตั้ง) + สภาผู้แทนฯ ก.พ. 2026 (30 ที่นั่ง · BLP กวาด 30–0!)
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SRC12 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch12';
const SRC13 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch13';
const SRC15 = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch/batch15';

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
      const simp = rdp(proj, pi === 0 && rc.area < 400 ? Math.min(eps, 0.3) : eps);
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
    .replace(/[ǁ!]/g, '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`–—\-/]/g, ' ')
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
    .replace(/\{\{ill\|([^|{}]+)(?:\|[^}]*)?\}\}/gi, '$1')
    .replace(/\{\{small\|([^{}]+)\}\}/gi, '$1')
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
   1) IRAQ (iq) — 18 Governorates · Nov 11, 2025 Parliamentary Election (329 seats)
   ========================================================================== */
function buildIraq() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC15, 'iq-adm1.geojson'), 'utf8'));
  const IQ_META = {
    'Al-Anbar':        ['ANB', 'อัลอันบาร์', 'Anbar'],
    'Babil':           ['BAB', 'บาบิลอน (บาบิล)', 'Babylon'],
    'Baghdad':         ['BGD', 'แบกแดด (เมืองหลวง)', 'Baghdad'],
    'Al-Basrah':       ['BAS', 'บัสรา', 'Basra'],
    'Dhi Qar':         ['DHQ', 'ซีการ์', 'Dhi Qar'],
    'Diyala':          ['DIY', 'ดิยาลา', 'Diyala'],
    'Dohuk':           ['DOH', 'โดฮุก (เคอร์ดิสถาน)', 'Duhok'],
    'Erbil':           ['ERB', 'เออร์บิล (เคอร์ดิสถาน)', 'Erbil'],
    'Karbala':         ['KAR', 'กัรบะลาอ์', 'Karbala'],
    'Kirkuk':          ['KIR', 'เคอร์คุก', 'Kirkuk'],
    'Maysan':          ['MAY', 'มัยซาน', 'Maysan'],
    'Al-Muthanna':     ['MUT', 'อัลมุซันนา', 'Muthanna'],
    'An-Najaf':        ['NAJ', 'นะญัฟ', 'Najaf'],
    'Ninawa':          ['NIN', 'นิเนเวห์ (โมซูล)', 'Nineveh'],
    'Al-Qadisiyah':    ['QAD', 'อัลกอดิซียะห์', 'Qadisiyyah'],
    'Salah al-Din':    ['SAL', 'ซาลาห์อุดดิน', 'Saladin'],
    'Al-Sulaimaniyah': ['SUL', 'สุไลมานียะห์ (เคอร์ดิสถาน)', 'Sulaymaniyah'],
    'Wasit':           ['WAS', 'วาซิต', 'Wasit']
  };
  const CAP_TO_ID = {
    'anbar': 'ANB', 'babylon': 'BAB', 'baghdad': 'BGD', 'basra': 'BAS', 'dhi qar': 'DHQ',
    'diyala': 'DIY', 'duhok': 'DOH', 'erbil': 'ERB', 'karbala': 'KAR', 'kirkuk': 'KIR',
    'maysan': 'MAY', 'muthanna': 'MUT', 'najaf': 'NAJ', 'nineveh': 'NIN', 'qadisiyyah': 'QAD',
    'saladin': 'SAL', 'sulaymaniyah': 'SUL', 'wasit': 'WAS'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = IQ_META[raw];
    if (!m) throw new Error('Unknown IQ gov: ' + raw);
    const [id, th, en] = m;
    const g = buildPolysToPath(f.geometry, id === 'BGD' ? 1.0 : 2.2, 5, 0);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => (a.id === 'BGD' ? 1 : b.id === 'BGD' ? -1 : a.en.localeCompare(b.en, 'en')));
  const geoObj = { code: 'iq', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/iq.js — แผนที่ 18 เขตผู้ว่าราชการ อิรัก */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.iq=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/iq.js'), geoOut, 'utf8');
  console.log(`IQ geo: ${regions.length} governorates, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const mapIQParty = name => {
    const n = name.toLowerCase();
    if (/reconstruction and development/i.test(n)) return 'RDC';
    if (/kurdistan democratic party/i.test(n)) return 'KDP';
    if (/progress party|takadum|taqaddum/i.test(n)) return 'TAK';
    if (/state of law/i.test(n)) return 'SOL';
    if (/sadiqoun/i.test(n)) return 'SAD';
    if (/badr organization/i.test(n)) return 'BADR';
    if (/patriotic union of kurdistan/i.test(n)) return 'PUK';
    if (/nation state forces/i.test(n)) return 'NSF';
    if (/azem/i.test(n)) return 'AZM';
    if (/tasmim/i.test(n)) return 'TAS';
    if (/sovereignty/i.test(n)) return 'SOV';
    if (/wasit al-ajmal|wasit/i.test(n)) return 'WAS';
    return 'OTH';
  };

  const partyMeta = {
    RDC:  { short: 'แนวร่วมฟื้นฟูและพัฒนา (RDC · อัล-ซูดานี)', en: 'Reconstruction & Development (Al-Sudani)', color: '#16A34A' },
    SOL:  { short: 'แนวร่วมรัฐแห่งกฎหมาย (State of Law · มาลิกี)', en: 'State of Law Coalition (Al-Maliki)', color: '#1D4ED8' },
    TAK:  { short: 'พรรคก้าวหน้า (Takadum · อัล-ฮัลบูซี)', en: 'Progress Party (Takadum)', color: '#F59E0B' },
    SAD:  { short: 'กลุ่มอัล-ซาดิกูน (Al-Sadiqoun)', en: 'Al-Sadiqoun Bloc', color: '#0D9488' },
    KDP:  { short: 'พรรคประชาธิปไตยเคอร์ดิสถาน (KDP)', en: 'Kurdistan Democratic Party (KDP)', color: '#EAB308' },
    BADR: { short: 'องค์กรบัดร์ (Badr Organization)', en: 'Badr Organization', color: '#059669' },
    NSF:  { short: 'พันธมิตรกำลังรัฐชาติ (NSF · ฮาคิม)', en: 'Alliance of Nation State Forces (NSF)', color: '#0284C7' },
    PUK:  { short: 'สหภาพรักชาติเคอร์ดิสถาน (PUK)', en: 'Patriotic Union of Kurdistan (PUK)', color: '#22C55E' },
    AZM:  { short: 'พันธมิตรอาเซม (Azem Alliance)', en: 'Azem Alliance', color: '#EA580C' },
    TAS:  { short: 'พันธมิตรทัสมิม (Tasmim · บัสรา)', en: 'Tasmim Alliance (Basra)', color: '#7C3AED' },
    SOV:  { short: 'พันธมิตรอธิปไตยแห่งชาติ (Sovereignty)', en: 'National Sovereignty Alliance', color: '#475569' },
    WAS:  { short: 'แนวร่วมวาซิต (Wasit Al-Ajmal)', en: 'Wasit Al-Ajmal Alliance', color: '#EC4899' },
    OTH:  { short: 'พรรคและพันธมิตรท้องถิ่นอื่นๆ', en: 'Other Lists & Minorities', color: '#64748B' }
  };

  const wiki = fs.readFileSync(path.join(SRC15, 'en-2025-iraqi-parliamentary-election.wiki'), 'utf8');
  const sec = wiki.slice(wiki.indexOf('=== Results by governorate ==='));
  const boxes = [...sec.matchAll(/\{\{Election results([\s\S]*?)\n\}\}/g)];

  const regionStats = {};
  let sumGovSeats = 0, sumGovValid = 0;
  const winCount = {};

  for (const m of boxes) {
    const body = m[1];
    const capM = body.match(/\|caption=\[\[([^\]|]+?)\s+Governorate(?:\|[^\]]+)?\]\]/i);
    if (!capM) continue;
    const rid = CAP_TO_ID[normStr(capM[1])];
    if (!rid) throw new Error('Unmapped IQ caption: ' + capM[1]);

    const valid = parseInt((body.match(/\|valid=(\d+)/) || [])[1] || '0', 10);
    const invalid = parseInt((body.match(/\|invalid=(\d+)/) || [])[1] || '0', 10);
    const elec = parseInt((body.match(/\|electorate=(\d+)/) || [])[1] || '0', 10);

    const pNames = {}, pVotes = {}, pSeats = {};
    for (const pm of body.matchAll(/\|party(\d+)\s*=([^|\n}]+)/g)) pNames[pm[1]] = cleanCell(pm[2]);
    for (const vm of body.matchAll(/\|votes(\d+)\s*=\s*(\d+)/g)) pVotes[vm[1]] = parseInt(vm[2], 10);
    for (const sm of body.matchAll(/\|seats(\d+)\s*=\s*(\d+)/g)) pSeats[sm[1]] = parseInt(sm[2], 10);

    const aggVotes = {}, aggSeats = {};
    let boxVoteSum = 0, boxSeatSum = 0;
    for (const idx of Object.keys(pNames)) {
      const isMinority = /minority|quota|christian|yazidi|shabak|sabean|mandaean|feyli/i.test(pNames[idx]);
      const code = mapIQParty(pNames[idx]);
      const v = isMinority ? 0 : (pVotes[idx] || 0);
      const st = pSeats[idx] || 0;
      aggVotes[code] = (aggVotes[code] || 0) + v;
      aggSeats[code] = (aggSeats[code] || 0) + st;
      boxVoteSum += v;
      boxSeatSum += st;
    }
    const denom = Math.max(valid, boxVoteSum);
    if (denom > boxVoteSum) aggVotes.OTH = (aggVotes.OTH || 0) + (denom - boxVoteSum);

    const entries = Object.keys(aggVotes)
      .map(code => ({
        code,
        votes: aggVotes[code],
        seats: aggSeats[code] || 0,
        pct: Math.round((aggVotes[code] / denom) * 10000) / 100
      }))
      .sort((a, b) => b.votes - a.votes);

    const namedLead = entries.find(e => e.code !== 'OTH' && e.seats > 0) || entries.find(e => e.code !== 'OTH') || entries[0];
    const runner = entries.filter(e => e.code !== namedLead.code && e.code !== 'OTH')[0] || entries[1] || namedLead;
    const mix = entries.filter(e => e.seats > 0).sort((a, b) => b.seats - a.seats || b.votes - a.votes).map(({ code, seats }) => ({ code, seats }));

    sumGovSeats += boxSeatSum;
    sumGovValid += denom;
    winCount[namedLead.code] = (winCount[namedLead.code] || 0) + 1;

    regionStats[rid] = {
      seats: boxSeatSum,
      winner: namedLead.code,
      totalVotes: denom,
      turnout: elec > 0 ? Math.round(((valid + invalid) / elec) * 10000) / 100 : null,
      mix,
      marginPct: Math.round(Math.abs(namedLead.pct - runner.pct) * 100) / 100,
      candidates: entries.slice(0, 6).map(x => ({
        code: x.code,
        name: `${partyMeta[x.code].short}${x.seats > 0 ? ' · ' + x.seats + ' ที่นั่ง' : ''}`,
        votes: x.votes,
        pct: x.pct
      }))
    };
  }
  const missingIQ = regions.filter(r => !regionStats[r.id]).map(r => r.en);
  console.log(`IQ matched: ${Object.keys(regionStats).length}/18, govSeats:${sumGovSeats}/329, valid:${sumGovValid}, wins:`, winCount, 'missing:', missingIQ);
  if (missingIQ.length || sumGovSeats !== 329 || sumGovValid > 11400000) {
    throw new Error(`IQ audit failed: missing=${missingIQ}, seats=${sumGovSeats}, valid=${sumGovValid}`);
  }

  const standings = [
    { code: 'RDC',  total: 46, pct: 11.74, votes: 1318687 },
    { code: 'SOL',  total: 29, pct: 6.49,  votes: 728446 },
    { code: 'TAK',  total: 27, pct: 8.37,  votes: 939810 },
    { code: 'SAD',  total: 27, pct: 6.12,  votes: 686902 },
    { code: 'KDP',  total: 26, pct: 9.81,  votes: 1101357 },
    { code: 'BADR', total: 18, pct: 4.96,  votes: 556850 },
    { code: 'NSF',  total: 18, pct: 4.57,  votes: 513715 },
    { code: 'PUK',  total: 15, pct: 4.89,  votes: 548928 },
    { code: 'AZM',  total: 15, pct: 4.31,  votes: 483737 },
    { code: 'SOV',  total: 9,  pct: 2.82,  votes: 316415 },
    { code: 'TAS',  total: 6,  pct: 1.54,  votes: 173761 },
    { code: 'OTH',  total: 93, pct: 34.38, votes: sumGovValid - 7368608 }
  ];
  if (standings.reduce((s, x) => s + x.total, 0) !== 329) throw new Error('IQ standings != 329');

  const dataObj = {
    code: 'iq', year: '2025', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งรัฐสภาอิรัก 2025', titleEn: '2025 Iraqi Parliamentary Election',
    dateTh: '11 พฤศจิกายน 2025 · สภาผู้แทนฯ 329 ที่นั่ง', dateEn: '11 November 2025 · Council of Representatives (329 seats)',
    systemTh: 'สภาผู้แทนฯ 329 ที่นั่ง · สัดส่วน Sainte-Laguë ใน 18 เขตผู้ว่าราชการ (320 เขต + 9 โควตาชนกลุ่มน้อย · เกณฑ์ข้างมาก 165)',
    systemEn: 'Council of Representatives · 329 PR seats across 18 governorates (320 general + 9 minority quota · 165 majority)',
    noteTh: 'แนวร่วมฟื้นฟูและพัฒนา (RDC) ของนายกฯ โมฮัมเหม็ด ชีอะฮ์ อัล-ซูดานี คว้าอันดับ 1 ที่ 46 ที่นั่ง (11.74% · นำแบกแดด บาบิลอน ซีการ์ กัรบะลาอ์ นะญัฟ กอดิซียะห์ และมัยซาน) ขณะที่พรรค KDP ครองเออร์บิล-โดฮุก-นิเนเวห์ (26 ที่นั่ง), พรรค PUK ครองสุไลมานียะห์-เคอร์คุก (15), พรรค Takadum ครองอัลอันบาร์ (27) และ State of Law ได้ 29 ที่นั่ง',
    noteEn: 'PM Mohammed Shia\' al-Sudani\'s Reconstruction & Development Coalition finished first with 46/329 seats (11.74%, leading Baghdad and southern governorates), ahead of State of Law (29), Takadum (27, winning Anbar), Al-Sadiqoun (27), and KDP (26, carrying Erbil, Duhok & Nineveh).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2025_Iraqi_parliamentary_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งอิสระสูงสุดอิรัก (IHEC)',
    sourceLabelEn: 'Wikipedia / Independent High Electoral Commission of Iraq (IHEC)',
    mapCredit: 'geoBoundaries (ADM1 · 18 Governorates)',
    totalSeats: 329, majority: 165, totalVotes: sumGovValid, turnout: 56.04,
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Governorates',
    partyMeta, standings, regionStats
  };
  const dataOut = `/* world/data/iq-2025.js — ผลเลือกตั้งรัฐสภาอิรัก 2025 (18 จังหวัด · 329 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['iq-2025']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/iq-2025.js'), dataOut, 'utf8');
  console.log(`IQ data: 18/18 governorates, 329/329 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   2) SINGAPORE (sg) — 5 URA Regions (from 33 GRCs/SMCs) · May 3, 2025 (97 elected seats)
   ========================================================================== */
function buildSingapore() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC15, 'sg-adm1.geojson'), 'utf8'));
  const SG_META = {
    'CENTRAL REGION':    ['CR', 'ภาคกลาง (Central · มารีนาเบย์–ออร์ชาร์ด)', 'Central Region'],
    'EAST REGION':       ['ER', 'ภาคตะวันออก (East · แทมปินิส–ชางงี)', 'East Region'],
    'NORTH-EAST REGION': ['NE', 'ภาคตะวันออกเฉียงเหนือ (North-East · อัลจูนีด–เซงกัง)', 'North-East Region'],
    'NORTH REGION':      ['NR', 'ภาคเหนือ (North · วูดแลนด์ส–ยี่ซุ่น)', 'North Region'],
    'WEST REGION':       ['WR', 'ภาคตะวันตก (West · จูรง–บูกิตบาตอก)', 'West Region']
  };
  const DIV_TO_REG = {
    'aljunied grc': 'NE', 'hougang smc': 'NE', 'sengkang grc': 'NE', 'punggol grc': 'NE', 'ang mo kio grc': 'NE', 'jalan kayu smc': 'NE',
    'east coast grc': 'ER', 'tampines grc': 'ER', 'tampines changkat smc': 'ER', 'pasir ris changi grc': 'ER',
    'sembawang grc': 'NR', 'sembawang west smc': 'NR', 'nee soon grc': 'NR', 'marsiling yew tee grc': 'NR', 'yio chu kang smc': 'NR',
    'west coast jurong west grc': 'WR', 'jurong east bukit batok grc': 'WR', 'jurong central smc': 'WR',
    'chua chu kang grc': 'WR', 'bukit gombak smc': 'WR', 'bukit panjang smc': 'WR', 'pioneer smc': 'WR',
    'tanjong pagar grc': 'CR', 'jalan besar grc': 'CR', 'bishan toa payoh grc': 'CR', 'holland bukit timah grc': 'CR',
    'marine parade braddell heights grc': 'CR', 'marymount smc': 'CR', 'mountbatten smc': 'CR',
    'potong pasir smc': 'CR', 'queenstown smc': 'CR', 'radin mas smc': 'CR', 'kebun baru smc': 'CR'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = SG_META[raw];
    if (!m) throw new Error('Unknown SG region: ' + raw);
    const [id, th, en] = m;
    const g = buildPolysToPath(f.geometry, 0.08, 0.2, 2);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'en'));
  const geoObj = { code: 'sg', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/sg.js — แผนที่ 5 ภูมิภาค สิงคโปร์ */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.sg=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/sg.js'), geoOut, 'utf8');
  console.log(`SG geo: ${regions.length} regions, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const mapSGParty = txt => {
    if (/People's Action Party/i.test(txt)) return 'PAP';
    if (/Workers' Party/i.test(txt)) return 'WP';
    if (/Progress Singapore Party/i.test(txt)) return 'PSP';
    if (/Red Dot United/i.test(txt)) return 'RDU';
    if (/Singapore Democratic Party/i.test(txt)) return 'SDP';
    if (/People's Alliance for Reform/i.test(txt)) return 'PAR';
    return 'OTH';
  };
  const partyMeta = {
    PAP: { short: 'พรรคกิจประชาชน (PAP · ลอว์เรนซ์ หว่อง)', en: "People's Action Party (PAP)", color: '#2563EB' },
    WP:  { short: 'พรรคแรงงาน (Workers\' Party · พริทัม ซิงห์)', en: "Workers' Party (WP)", color: '#DC2626' },
    PSP: { short: 'พรรคก้าวหน้าสิงคโปร์ (PSP)', en: 'Progress Singapore Party (PSP)', color: '#F97316' },
    RDU: { short: 'เรดดอตยูไนเต็ด (RDU)', en: 'Red Dot United (RDU)', color: '#E11D48' },
    SDP: { short: 'พรรคประชาธิปไตยสิงคโปร์ (SDP)', en: 'Singapore Democratic Party (SDP)', color: '#7C3AED' },
    PAR: { short: 'พันธมิตรประชาชนเพื่อการปฏิรูป (PAR)', en: "People's Alliance for Reform (PAR)", color: '#0D9488' },
    OTH: { short: 'พรรคอื่น / อิสระ (SDA/SPP/SUP/PPP/IND)', en: 'Others / Independents', color: '#64748B' }
  };

  const sgW = fs.readFileSync(path.join(SRC15, 'en-results-of-the-2025-singaporean-general-election.wiki'), 'utf8');
  const tStart = sgW.indexOf('{| class="wikitable sortable"');
  const tEnd = sgW.indexOf('\n|}', tStart);
  const tbl = sgW.slice(tStart, tEnd);

  const perReg = {};
  for (const r of regions) perReg[r.id] = { seats: {}, votes: {}, divs: [] };

  let curDiv = null;
  const parsedDivs = [];
  const flushDiv = () => {
    if (!curDiv) return;
    const rid = DIV_TO_REG[normStr(curDiv.name)];
    if (!rid) throw new Error('Unmapped SG division: ' + curDiv.name);
    perReg[rid].divs.push(curDiv.name);
    if (curDiv.walkover) {
      perReg[rid].seats.PAP = (perReg[rid].seats.PAP || 0) + curDiv.seats;
    } else if (curDiv.cands.length) {
      curDiv.cands.sort((a, b) => b.votes - a.votes);
      const winCode = curDiv.cands[0].code;
      perReg[rid].seats[winCode] = (perReg[rid].seats[winCode] || 0) + curDiv.seats;
      for (const c of curDiv.cands) perReg[rid].votes[c.code] = (perReg[rid].votes[c.code] || 0) + c.votes;
    }
    parsedDivs.push(curDiv);
    curDiv = null;
  };

  for (const blk of tbl.split(/\n\|-/)) {
    if (/!\s*Division|!\s*colspan/i.test(blk)) continue;
    const dm = blk.match(/\[\[([^\]|]*(?:Group Representation Constituency|Single Member Constituency|GRC|SMC)[^\]|]*)(?:\|([^\]]+))?\]\]/i);
    if (dm && /rowspan=|Walkover|Uncontested/i.test(blk)) {
      flushDiv();
      const name = (dm[2] || dm[1]).replace(/Group Representation Constituency/i, 'GRC').replace(/Single Member Constituency/i, 'SMC').trim();
      const lines = blk.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
      const seatCell = cleanCell((lines[1] || '').slice(1));
      const seats = parseIntSafe(seatCell) || 1;
      curDiv = { name, seats, cands: [], walkover: /Walkover|Uncontested/i.test(blk) };
    }
    if (curDiv && !curDiv.walkover) {
      const rawLines = blk.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
      const bgIdx = rawLines.findIndex(l => /^\|\s*bgcolor=/i.test(l));
      const flat = blk.replace(/\n/g, ' ');
      const vm = flat.match(/\|\|\s*(?:'''?)?\s*([\d,]+)\s*(?:'''?)?\s*\|\|\s*\{\{composition bar\|/i);
      if (bgIdx >= 0 && rawLines[bgIdx + 1] && vm) {
        const pTxt = cleanCell(rawLines[bgIdx + 1].slice(1).split('||')[0]);
        const v = parseIntSafe(vm[1]);
        if (v > 0) curDiv.cands.push({ code: mapSGParty(pTxt), votes: v });
      }
    }
  }
  flushDiv();
  if (!parsedDivs.some(d => /Marine Parade/i.test(d.name))) {
    perReg.CR.seats.PAP = (perReg.CR.seats.PAP || 0) + 5;
    perReg.CR.divs.push('Marine Parade–Braddell Heights GRC (walkover)');
    parsedDivs.push({ name: 'Marine Parade–Braddell Heights GRC', seats: 5, walkover: true });
  }

  const totSGSeats = Object.values(perReg).reduce((s, r) => s + Object.values(r.seats).reduce((a, b) => a + b, 0), 0);
  const totSGVotes = Object.values(perReg).reduce((s, r) => s + Object.values(r.votes).reduce((a, b) => a + b, 0), 0);
  console.log(`SG parsed: ${parsedDivs.length}/33 divisions, seats:${totSGSeats}/97, validVotes:${totSGVotes}`);
  const papS = Object.values(perReg).reduce((s, r) => s + (r.seats.PAP || 0), 0), wpS = Object.values(perReg).reduce((s, r) => s + (r.seats.WP || 0), 0);
  console.log(`SG seats exact: PAP=${papS}, WP=${wpS}`);
  if (totSGSeats !== 97 || papS !== 87 || wpS !== 10 || totSGVotes > 2400000) throw new Error(`SG audit failed: seats=${totSGSeats} (PAP=${papS},WP=${wpS}), votes=${totSGVotes}`);

  const regionStats = {};
  const winCount = {};
  for (const r of regions) {
    const rd = perReg[r.id];
    const totV = Object.values(rd.votes).reduce((s, x) => s + x, 0);
    const totS = Object.values(rd.seats).reduce((s, x) => s + x, 0);
    const keys = [...new Set([...Object.keys(rd.seats), ...Object.keys(rd.votes)])];
    const entries = keys.map(code => ({
      code,
      votes: rd.votes[code] || 0,
      seats: rd.seats[code] || 0,
      pct: totV > 0 ? Math.round(((rd.votes[code] || 0) / totV) * 10000) / 100 : 0
    })).sort((a, b) => b.votes - a.votes);
    const seatLead = [...entries].sort((a, b) => (b.seats - a.seats) || (b.votes - a.votes))[0];
    const mix = entries.filter(e => e.seats > 0).sort((a, b) => b.seats - a.seats).map(({ code, seats }) => ({ code, seats }));
    winCount[seatLead.code] = (winCount[seatLead.code] || 0) + 1;
    const extraNote = r.id === 'CR' ? {
      noteTh: `รวม ${rd.divs.length} เขตเลือกตั้ง (รวม Marine Parade–Braddell Heights GRC 5 ที่นั่งที่พรรค PAP ชนะโดยไม่มีคู่แข่ง)`,
      noteEn: `Aggregates ${rd.divs.length} constituencies (incl. Marine Parade–Braddell Heights GRC, 5-seat PAP walkover)`
    } : {
      noteTh: `รวมผลจาก ${rd.divs.length} เขตเลือกตั้ง (GRC/SMC) ในภูมิภาค`,
      noteEn: `Aggregates ${rd.divs.length} GRC/SMC constituencies in the region`
    };
    regionStats[r.id] = {
      seats: totS,
      winner: seatLead.code,
      totalVotes: totV,
      mix,
      marginPct: Math.round(Math.abs(entries[0].pct - (entries[1]?.pct || 0)) * 100) / 100,
      ...extraNote,
      candidates: entries.slice(0, 6).map(x => ({
        code: x.code,
        name: `${partyMeta[x.code].short}${x.seats > 0 ? ' · ' + x.seats + ' ที่นั่ง' : ''}`,
        votes: x.votes,
        pct: x.pct
      }))
    };
  }
  console.log('SG region winners (5):', winCount);

  const dataObj = {
    code: 'sg', year: '2025', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปสิงคโปร์ 2025', titleEn: '2025 Singaporean General Election',
    dateTh: '3 พฤษภาคม 2025 · รัฐสภา 97 ที่นั่งเลือกตั้ง', dateEn: '3 May 2025 · Parliament (97 Elected Seats)',
    systemTh: 'รัฐสภา 97 ที่นั่งเลือกตั้ง (18 เขต GRC หลายเบอร์ + 15 เขตเดี่ยว SMC · บังคับใช้สิทธิ · บวก ส.ส. NCMP ฝ่ายค้าน 2 ที่นั่ง · เกณฑ์ข้างมาก 49)',
    systemEn: 'Parliament · 97 elected seats (18 multi-member GRCs + 15 SMCs · compulsory voting · plus 2 opposition NCMPs · 49 majority)',
    noteTh: 'ศึกเลือกตั้งครั้งแรกภายใต้การนำของนายกฯ ลอว์เรนซ์ หว่อง: พรรคกิจประชาชน (PAP) คืนฟอร์มแกร่งพุ่งขึ้น +4.35% เป็น 65.57% กวาด 87 จาก 97 ที่นั่งเลือกตั้ง (รวมชนะบาย Marine Parade 5 ที่นั่ง) ขณะที่พรรคแรงงาน (Workers\' Party) รักษาฐานที่มั่นภาคตะวันออกเฉียงเหนือ (อัลจูนีด 5 + เซงกัง 4 + เฮากัง 1 = 10 ที่นั่งเลือกตั้ง และได้ ส.ส. NCMP เพิ่มอีก 2 ที่นั่งรวม 12 ที่นั่ง)',
    noteEn: 'In PM Lawrence Wong\'s first electoral mandate, the ruling PAP surged +4.35pp to 65.57% and won 87 of 97 elected seats (incl. Marine Parade walkover), while the Workers\' Party held its 10 North-East seats (Aljunied, Sengkang & Hougang) and gained 2 NCMPs (12 total).',
    sourceUrl: 'https://en.wikipedia.org/wiki/Results_of_the_2025_Singaporean_general_election',
    sourceLabelTh: 'วิกิพีเดีย / กรมการเลือกตั้งสิงคโปร์ (ELD)',
    sourceLabelEn: 'Wikipedia / Elections Department Singapore (ELD)',
    mapCredit: 'geoBoundaries (ADM1 · 5 URA Regions aggregated from 33 Constituencies)',
    totalSeats: 97, majority: 49, totalVotes: 2395665, turnout: 92.83,
    regionUnitTh: 'ภูมิภาค', regionUnitEn: 'Regions',
    partyMeta,
    standings: [
      { code: 'PAP', total: 87, pct: 65.57, votes: 1570803 },
      { code: 'WP',  total: 10, pct: 14.99, votes: 359161 },
      { code: 'PSP', total: 0,  pct: 4.88,  votes: 117005 },
      { code: 'RDU', total: 0,  pct: 3.96,  votes: 94955 },
      { code: 'SDP', total: 0,  pct: 3.72,  votes: 89053 },
      { code: 'PAR', total: 0,  pct: 2.51,  votes: 60207 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/sg-2025.js — ผลเลือกตั้งทั่วไปสิงคโปร์ 2025 (5 ภูมิภาค · 97 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['sg-2025']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/sg-2025.js'), dataOut, 'utf8');
  console.log(`SG data: 5/5 regions, 97/97 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   3) MONTENEGRO (me) — 23 Municipalities · Apr 2, 2023 Presidential Runoff
   ========================================================================== */
function buildMontenegro() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC13, 'me-adm1.geojson'), 'utf8'));
  const ME_TH = {
    'Podgorica': 'พอดกอรีตซา (เมืองหลวง · รวม Tuzi–Zeta)', 'Nikšić': 'นิกชิช', 'Cetinje': 'เซติเญ',
    'Bar': 'บาร์', 'Herceg Novi': 'เฮอร์เซกโนวี', 'Budva': 'บุดวา', 'Kotor': 'กอตอร์',
    'Tivat': 'ติวัต', 'Ulcinj': 'อุลซินจ์', 'Bijelo Polje': 'บีเยโล โปลเย', 'Pljevlja': 'พลเยฟลยา',
    'Berane': 'เบราเน', 'Rožaje': 'รอซาเย', 'Danilovgrad': 'ดานิโลฟกราด', 'Kolašin': 'โกลาชิน',
    'Plav': 'ปลาฟ', 'Mojkovac': 'มอยโควัตส์', 'Žabljak': 'ซาบลยัก', 'Andrijevica': 'อันดรีเยวิตซา',
    'Petnjica': 'เปตญิตซา', 'Gusinje': 'กูซิเญ', 'Plužine': 'ปลูซิเน', 'Šavnik': 'ชาฟนิก'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const en = f.properties.shapeName.replace(/\s+Municipality$/i, '').trim();
    const g = buildPolysToPath(f.geometry, 0.5, 2, 1);
    regions.push({ id: en, en, th: ME_TH[en] || en, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'en'));
  const geoObj = { code: 'me', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/me.js — แผนที่ 23 เทศบาล มอนเตเนโกร */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.me=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/me.js'), geoOut, 'utf8');
  console.log(`ME geo: ${regions.length} municipalities, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const wiki = fs.readFileSync(path.join(SRC15, 'en-2023-montenegrin-presidential-election.wiki'), 'utf8');
  const start = wiki.indexOf('====Second round====', wiki.indexOf('By subdivision'));
  const tbl = wiki.slice(wiki.indexOf('{|', start), wiki.indexOf('\n|}', start));

  const byNorm = {};
  for (const r of regions) byNorm[normStr(r.en)] = r.id;
  byNorm['tuzi'] = 'Podgorica';
  byNorm['golubovci'] = 'Podgorica';
  byNorm['zeta'] = 'Podgorica';

  const acc = {};
  for (const r of regions) acc[r.id] = { dV: 0, mV: 0, reg: 0, wTurn: 0 };
  let parsedRows = 0;

  for (const row of tbl.split(/\n\|-/)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 7) continue;
    const rawNm = cleanCell(lines[0].slice(1));
    if (/Region|Total/i.test(rawNm)) continue;
    const rid = byNorm[normStr(rawNm)];
    if (!rid) throw new Error('Unmapped ME muni: ' + rawNm);
    const dV = parseIntSafe(cleanCell(lines[1].slice(1)));
    const mV = parseIntSafe(cleanCell(lines[3].slice(1)));
    const regV = parseIntSafe(cleanCell(lines[5].slice(1)));
    const turn = parseFloatSafe(cleanCell(lines[6].slice(1)));
    acc[rid].dV += dV; acc[rid].mV += mV; acc[rid].reg += regV;
    acc[rid].wTurn += turn * regV;
    parsedRows++;
  }
  console.log(`ME parsed rows: ${parsedRows}/25 -> 23 municipalities`);
  if (parsedRows !== 25) throw new Error(`Expected 25 ME muni rows, got ${parsedRows}`);

  const regionStats = {};
  let sumM = 0, sumD = 0;
  const winCount = {};
  for (const r of regions) {
    const a = acc[r.id];
    const tot = a.dV + a.mV;
    sumM += a.mV; sumD += a.dV;
    const mP = Math.round((a.mV / tot) * 10000) / 100;
    const dP = Math.round((a.dV / tot) * 10000) / 100;
    const cands = [
      { code: 'PES', name: 'ยาคอฟ มิลาโตวิช (Europe Now! · PES)', votes: a.mV, pct: mP },
      { code: 'DPS', name: 'มิโล ดูคาโนวิช (DPS)', votes: a.dV, pct: dP }
    ].sort((a, b) => b.votes - a.votes);
    winCount[cands[0].code] = (winCount[cands[0].code] || 0) + 1;
    const noteObj = r.id === 'Podgorica' ? {
      noteTh: 'รวมคะแนนเทศบาล Tuzi และ Zeta (Golubovci) ซึ่งแยกเขตปกครองออกจากพอดกอรีตซาภายหลัง',
      noteEn: 'Includes Tuzi and Zeta (Golubovci), which separated administratively from Podgorica Municipality'
    } : {};
    regionStats[r.id] = {
      winner: cands[0].code,
      totalVotes: tot,
      turnout: a.reg > 0 ? Math.round((a.wTurn / a.reg) * 100) / 100 : null,
      marginPct: Math.round((cands[0].pct - cands[1].pct) * 100) / 100,
      ...noteObj,
      candidates: cands
    };
  }
  console.log(`ME totals: Milatovic=${sumM} Djukanovic=${sumD} sum=${sumM+sumD}, wins:`, winCount);
  if (sumM + sumD > 376361) throw new Error('ME sum exceeds national valid total');

  const dataObj = {
    code: 'me', year: '2023', type: 'presidential', metric: 'votes',
    titleTh: 'เลือกตั้งประธานาธิบดีมอนเตเนโกร 2023 (รอบ 2)', titleEn: '2023 Montenegrin Presidential Runoff',
    dateTh: '2 เมษายน 2023 · ปธน. รอบชี้ขาด (23 เทศบาล)', dateEn: '2 April 2023 · Presidential Runoff (23 Municipalities)',
    systemTh: 'เลือกตั้ง ปธน. โดยตรงระบบ 2 รอบ (วาระ 5 ปี สูงสุด 2 วาระ)',
    systemEn: 'Direct two-round presidential election (5-year term, two-term limit)',
    noteTh: `ปิดฉากยุค 30 ปีของ มิโล ดูคาโนวิช! ยาคอฟ มิลาโตวิช (ขบวนการ Europe Now!) ชนะถล่มทลายในรอบชี้ขาดด้วยคะแนน 58.88% (221,592 เสียง · ชนะ ${winCount.PES || 0} จาก 23 เทศบาล รวมเมืองหลวงพอดกอรีตซา นิกชิช และแนวชายฝั่งบุดวา-เฮอร์เซกโนวี) ขณะที่ ปธน. เดิม ดูคาโนวิช (DPS) ได้ 41.12% (154,769 เสียง · รักษาเซติเญ บาร์ อุลซินจ์ และเขตชนกลุ่มน้อยทางตะวันออก)`,
    noteEn: `Ending Milo Đukanović's three-decade dominance, Jakov Milatović (Europe Now!) won the runoff decisively with 58.88% (221,592 votes, carrying ${winCount.PES || 0} of 23 municipalities incl. Podgorica & Nikšić) vs Đukanović's 41.12% (154,769).`,
    sourceUrl: 'https://en.wikipedia.org/wiki/2023_Montenegrin_presidential_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งแห่งรัฐมอนเตเนโกร (DIK)',
    sourceLabelEn: 'Wikipedia / State Electoral Commission of Montenegro (DIK)',
    mapCredit: 'geoBoundaries (ADM1 · 23 Municipalities)',
    totalVotes: 376361, turnout: 70.14,
    regionUnitTh: 'เทศบาล', regionUnitEn: 'Municipalities',
    partyMeta: {
      PES: { short: 'มิลาโตวิช (Europe Now!)', en: 'Jakov Milatović (PES)', color: '#EAB308' },
      DPS: { short: 'ดูคาโนวิช (DPS)', en: 'Milo Đukanović (DPS)', color: '#2563EB' }
    },
    standings: [
      { code: 'PES', pct: 58.88, votes: 221592 },
      { code: 'DPS', pct: 41.12, votes: 154769 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/me-2023.js — ผลเลือกตั้ง ปธน. มอนเตเนโกร 2023 รอบ 2 (23 เทศบาล) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['me-2023']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/me-2023.js'), dataOut, 'utf8');
  console.log(`ME data: 23/23 municipalities, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   4) NAMIBIA (na) — 13 Regions (from 121 constituencies) · Nov 27–30, 2024 National Assembly
   ========================================================================== */
function buildNamibia() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC12, 'na-adm1.geojson'), 'utf8'));
  const NA_META = {
    'Khomas':       ['KH', 'โคมัส (วินด์ฮุก · เมืองหลวง)', 'Khomas (Windhoek)'],
    'Erongo':       ['ER', 'เอรองโก (วอลวิสเบย์)', 'Erongo'],
    'Hardap':       ['HA', 'ฮาร์ดับ', 'Hardap'],
    'Karas':        ['KA', 'คารัส (ǁKaras)', 'ǁKaras'],
    'Kunene':       ['KU', 'คูเนเน', 'Kunene'],
    'Ohangwena':    ['OW', 'โอฮังเวนา', 'Ohangwena'],
    'Omaheke':      ['OH', 'โอมาเฮเก', 'Omaheke'],
    'Omusati':      ['OS', 'โอมูซาติ', 'Omusati'],
    'Oshana':       ['ON', 'โอชานา', 'Oshana'],
    'Oshikoto':     ['OT', 'โอชิโกโต', 'Oshikoto'],
    'Otjozondjupa': ['OD', 'ออตโจซอนด์จูปา', 'Otjozondjupa'],
    'Kavango':      ['KV', 'คาวังโก (ตะวันออกและตะวันตก)', 'Kavango (East & West)'],
    'Caprivi':      ['CA', 'ซัมเบซี (คาปรีวี)', 'Zambezi']
  };
  const REG_NAME_TO_ID = {
    'khomas': 'KH', 'erongo': 'ER', 'hardap': 'HA', 'karas': 'KA', 'kunene': 'KU',
    'ohangwena': 'OW', 'omaheke': 'OH', 'omusati': 'OS', 'oshana': 'ON', 'oshikoto': 'OT',
    'otjozondjupa': 'OD', 'kavango east': 'KV', 'kavango west': 'KV', 'zambezi': 'CA'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    if (raw === 'Cunene') continue;
    const m = NA_META[raw];
    if (!m) throw new Error('Unknown NA region: ' + raw);
    const [id, th, en] = m;
    const g = buildPolysToPath(f.geometry, 2.5, 5, 0);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'en'));
  const geoObj = { code: 'na', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/na.js — แผนที่ 13 แคว้น นามิเบีย */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.na=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/na.js'), geoOut, 'utf8');
  console.log(`NA geo: ${regions.length} regions, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const naList = fs.readFileSync(path.join(SRC15, 'en-list-of-constituencies-of-namibia.wiki'), 'utf8');
  const nlStart = naList.indexOf('== List of constituencies ==');
  const nlTbl = naList.slice(naList.indexOf('{|', nlStart), naList.indexOf('\n|}', nlStart));
  const constToReg = {};
  let curR = '';
  for (const row of nlTbl.split(/\n\|-/).slice(1)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (!lines.length) continue;
    let cCell;
    if (/rowspan=/i.test(lines[0])) {
      const rm = lines[0].match(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/);
      curR = rm ? rm[1].replace(/\s+Region$/i, '').trim() : '';
      cCell = lines[1] || '';
    } else cCell = lines[0];
    const cm = cCell.match(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/) || cCell.match(/^\|(.*)/);
    if (curR && cm) {
      const cname = cm[1].replace(/\s+Constituency$/i, '').replace(/<ref[\s\S]*$/i, '').trim();
      const rid = REG_NAME_TO_ID[normStr(curR)];
      if (!rid) throw new Error('Unmapped NA region in list: ' + curR);
      constToReg[normStr(cname)] = rid;
    }
  }

  const NA_COLS = ['SWAPO', 'IPC', 'AR', 'PDM', 'LPM', 'UDF', 'SWANU', 'RP', 'NDP', 'OTH'];
  const partyMeta = {
    SWAPO: { short: 'พรรค SWAPO (นันดี-เอ็นไดต์วาห์)', en: 'SWAPO', color: '#DC2626' },
    IPC:   { short: 'ผู้รักชาติอิสระ (IPC · อิตูลา)', en: 'Independent Patriots for Change (IPC)', color: '#2563EB' },
    AR:    { short: 'ขบวนการ AR (โจบ อามูปันดา)', en: 'Affirmative Repositioning (AR)', color: '#F97316' },
    PDM:   { short: 'ขบวนการประชาธิปไตย (PDM)', en: 'Popular Democratic Movement (PDM)', color: '#0284C7' },
    LPM:   { short: 'ขบวนการคนไร้ที่ดิน (LPM)', en: "Landless People's Movement (LPM)", color: '#EA580C' },
    UDF:   { short: 'แนวร่วมประชาธิปไตย UDF', en: 'United Democratic Front (UDF)', color: '#16A34A' },
    OTH:   { short: 'พรรคอื่น (SWANU/RP/NUDO/NEFF/NDP)', en: 'Others (SWANU/RP/NUDO/NEFF)', color: '#64748B' }
  };

  const naW = fs.readFileSync(path.join(SRC12, 'na-2024.wiki'), 'utf8');
  const naS = naW.indexOf('====By constituency====');
  const naT = naW.slice(naW.indexOf('{|', naS), naW.indexOf('\n|}', naS));

  const perReg = {};
  for (const r of regions) perReg[r.id] = { count: 0, votes: {} };
  let matchedNA = 0, sumNAValid = 0;

  for (const row of naT.split(/\n\|-/).slice(1)) {
    const lines = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (lines.length < 11) continue;
    const rawNm = cleanCell(lines[0].slice(1));
    if (!rawNm || /Total|Percent|Constituencies|Abroad|Diplomatic|Source/i.test(rawNm)) continue;
    const rid = constToReg[normStr(rawNm.replace(/\s+Constituency$/i, ''))];
    if (!rid) throw new Error('Unmapped NA 2024 constituency: ' + rawNm);
    matchedNA++;
    perReg[rid].count++;
    for (let i = 0; i < NA_COLS.length; i++) {
      const code = ['SWANU', 'RP', 'NDP'].includes(NA_COLS[i]) ? 'OTH' : NA_COLS[i];
      const v = parseIntSafe(cleanCell(lines[1 + i].slice(1)));
      perReg[rid].votes[code] = (perReg[rid].votes[code] || 0) + v;
      sumNAValid += v;
    }
  }
  console.log(`NA parsed: ${matchedNA}/121 constituencies, domestic validVotes:${sumNAValid}`);
  if (matchedNA !== 121 || sumNAValid > 1094000) throw new Error(`NA audit failed: matched=${matchedNA}, votes=${sumNAValid}`);

  const regionStats = {};
  const winCount = {};
  for (const r of regions) {
    const rd = perReg[r.id];
    const tot = Object.values(rd.votes).reduce((s, x) => s + x, 0);
    const cands = Object.entries(rd.votes)
      .map(([code, votes]) => ({ code, name: partyMeta[code].short, votes, pct: Math.round((votes / tot) * 10000) / 100 }))
      .sort((a, b) => b.votes - a.votes);
    const lead = cands.find(c => c.code !== 'OTH') || cands[0];
    const runner = cands.find(c => c.code !== lead.code && c.code !== 'OTH') || cands[1];
    winCount[lead.code] = (winCount[lead.code] || 0) + 1;
    const kvNote = r.id === 'KV' ? {
      noteTh: `รวมผลแคว้นคาวังโกตะวันออกและคาวังโกตะวันตก (${rd.count} เขตเลือกตั้ง)`,
      noteEn: `Combines Kavango East and Kavango West regions (${rd.count} constituencies)`
    } : {
      noteTh: `รวมผลจาก ${rd.count} เขตเลือกตั้งในแคว้น`,
      noteEn: `Aggregated from ${rd.count} constituencies in the region`
    };
    regionStats[r.id] = {
      winner: lead.code,
      totalVotes: tot,
      marginPct: Math.round(Math.abs(lead.pct - runner.pct) * 100) / 100,
      ...kvNote,
      candidates: cands.slice(0, 6)
    };
  }
  console.log('NA region winners (13):', winCount);

  const dataObj = {
    code: 'na', year: '2024', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปนามิเบีย 2024', titleEn: '2024 Namibian General Election',
    dateTh: '27–30 พฤศจิกายน 2024 · สมัชชาแห่งชาติ 96 ที่นั่งเลือกตั้ง', dateEn: '27–30 November 2024 · National Assembly (96 Elected Seats)',
    systemTh: 'สมัชชาแห่งชาติ 96 ที่นั่งเลือกตั้ง (สัดส่วนเขตเดียวทั้งประเทศ · เกณฑ์ข้างมาก 49 · บวก 8 ที่นั่งแต่งตั้งโดย ปธน.) พร้อมเลือก ปธน. โดยตรง',
    systemEn: 'National Assembly · 96 nationwide PR seats (49 majority · plus 8 presidentially appointed), held alongside presidential election',
    noteTh: 'พรรค SWAPO รักษาเสียงข้างมากไว้ได้อย่างหวุดหวิดที่สุดนับแต่เอกราชปี 1990 ด้วย 51/96 ที่นั่ง (53.38% · ลดลง 12 ที่นั่ง · นำ 12 จาก 13 แคว้น) พร้อมส่ง เนตุมโบ นันดี-เอ็นไดต์วาห์ เป็นประธานาธิบดีหญิงคนแรกของนามิเบีย ขณะที่พรรคฝ่ายค้านน้องใหม่ IPC พุ่งขึ้นอันดับ 2 ที่ 20 ที่นั่ง (20.21% · ชนะแคว้นเอรองโก 35.86%) และพรรค AR (6), PDM (5), LPM (5)',
    noteEn: 'Ruling SWAPO retained its narrowest majority since 1990 independence with 51/96 seats (53.38%, down 12) as Netumbo Nandi-Ndaitwah became Namibia\'s first female president, leading 12 of 13 regions, while newcomer IPC surged to 20 seats (winning Erongo at 35.86%).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Namibian_general_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งนามิเบีย (ECN)',
    sourceLabelEn: 'Wikipedia / Electoral Commission of Namibia (ECN)',
    mapCredit: 'geoBoundaries (ADM1 · 13 Regions aggregated from 121 Constituencies)',
    totalSeats: 96, majority: 49, totalVotes: 1092662, turnout: 76.62,
    regionUnitTh: 'แคว้น', regionUnitEn: 'Regions',
    partyMeta,
    standings: [
      { code: 'SWAPO', total: 51, pct: 53.38, votes: 583300 },
      { code: 'IPC',   total: 20, pct: 20.21, votes: 220809 },
      { code: 'AR',    total: 6,  pct: 6.61,  votes: 72227 },
      { code: 'PDM',   total: 5,  pct: 5.48,  votes: 59839 },
      { code: 'LPM',   total: 5,  pct: 5.21,  votes: 56971 },
      { code: 'UDF',   total: 2,  pct: 1.54,  votes: 16828 },
      { code: 'OTH',   total: 7,  pct: 7.57,  votes: 82688 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/na-2024.js — ผลเลือกตั้งทั่วไปนามิเบีย 2024 (13 แคว้น · 96 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['na-2024']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/na-2024.js'), dataOut, 'utf8');
  console.log(`NA data: 13/13 regions, 96/96 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   5) SAINT LUCIA (lc) — 10 Quarters (from 17 constituencies) · Dec 1, 2025 (17 seats)
   ========================================================================== */
function buildSaintLucia() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC15, 'lc-adm1.geojson'), 'utf8'));
  const LC_META = {
    'Castries':     ['CA', 'แคสตรีส์ (เมืองหลวง)', 'Castries'],
    'Gros Islet':   ['GI', 'โกรส ไอส์เล็ต', 'Gros Islet'],
    'Vieux Fort':   ['VF', 'วิวซ์ ฟอร์ต', 'Vieux Fort'],
    'Micoud':       ['MI', 'มีกูด์', 'Micoud'],
    'Dennery':      ['DE', 'เดนเนอรี', 'Dennery'],
    'Soufrière':    ['SO', 'ซูฟรีแยร์', 'Soufrière'],
    'Laborie':      ['LA', 'ลาบอรี', 'Laborie'],
    'Choiseul':     ['CH', 'ชัวเซิล', 'Choiseul'],
    'Anse la Raya': ['AR', 'อ็องส์ ลา เรย์', 'Anse la Raye'],
    'Canaries':     ['CN', 'กานารีส์', 'Canaries']
  };
  const CONST_TO_Q = {
    'anse la raye canaries': 'SHARED_ARCN',
    'babonneau': 'CA', 'castries central': 'CA', 'castries east': 'CA',
    'castries north': 'CA', 'castries south': 'CA', 'castries south east': 'CA',
    'choiseul': 'CH', 'dennery north': 'DE', 'dennery south': 'DE',
    'gros islet': 'GI', 'laborie': 'LA', 'micoud north': 'MI', 'micoud south': 'MI',
    'soufriere': 'SO', 'vieux fort north': 'VF', 'vieux fort south': 'VF'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const raw = f.properties.shapeName;
    const m = LC_META[raw];
    if (!m) throw new Error('Unknown LC quarter: ' + raw);
    const [id, th, en] = m;
    const g = buildPolysToPath(f.geometry, 0.08, 0.1, 2);
    regions.push({ id, en, th, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'en'));
  const geoObj = { code: 'lc', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/lc.js — แผนที่ 10 เขต เซนต์ลูเซีย */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.lc=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/lc.js'), geoOut, 'utf8');
  console.log(`LC geo: ${regions.length} quarters, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const mapLCParty = txt => {
    if (/Saint Lucia Labour Party/i.test(txt)) return 'SLP';
    if (/United Workers Party/i.test(txt)) return 'UWP';
    if (/Independent/i.test(txt)) return 'IND';
    return 'OTH';
  };
  const partyMeta = {
    SLP: { short: 'พรรคแรงงานเซนต์ลูเซีย (SLP · ฟิลิป ปิแอร์)', en: 'Saint Lucia Labour Party (SLP)', color: '#DC2626' },
    UWP: { short: 'พรรคสหแรงงาน (UWP · อัลเลน แชสตาเน็ต)', en: 'United Workers Party (UWP)', color: '#EAB308' },
    IND: { short: 'ผู้สมัครอิสระ (Independents)', en: 'Independents', color: '#0D9488' },
    OTH: { short: 'พรรคอื่นๆ (NCP)', en: 'Others (NCP)', color: '#64748B' }
  };

  const lcW = fs.readFileSync(path.join(SRC15, 'en-2025-saint-lucian-general-election.wiki'), 'utf8');
  const lcS = lcW.indexOf('===By constituency===');
  const tbl = lcW.slice(lcW.indexOf('{|', lcS), lcW.indexOf('\n|}', lcS));

  const perQ = {};
  for (const r of regions) perQ[r.id] = { seats: {}, votes: {}, elec: 0, cast: 0 };
  const sharedArcn = { seats: {}, votes: {}, elec: 0, cast: 0 };

  let curTarget = null, curCands = [], parsedConst = 0;
  const flushLC = () => {
    if (!curTarget || !curCands.length) return;
    curCands.sort((a, b) => b.votes - a.votes);
    const w = curCands[0].code;
    curTarget.seats[w] = (curTarget.seats[w] || 0) + 1;
    for (const c of curCands) curTarget.votes[c.code] = (curTarget.votes[c.code] || 0) + c.votes;
    parsedConst++;
    curTarget = null; curCands = [];
  };

  for (const blk of tbl.split(/\n\|-/)) {
    const lines = blk.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (!lines.length || /!\s*colspan/i.test(blk)) continue;
    if (/rowspan=\d+/.test(lines[0])) {
      flushLC();
      const cname = cleanCell(lines[0].slice(1));
      const qk = CONST_TO_Q[normStr(cname)];
      if (!qk) throw new Error('Unmapped LC constituency: ' + cname);
      curTarget = qk === 'SHARED_ARCN' ? sharedArcn : perQ[qk];
      curTarget.elec += parseIntSafe(cleanCell((lines[1] || '').slice(1)));
      curTarget.cast += parseIntSafe(cleanCell((lines[2] || '').slice(1)));
      const pTxt = cleanCell((lines[5] || '').slice(1));
      const v = parseIntSafe(cleanCell((lines[7] || '').slice(1)));
      if (v > 0) curCands.push({ code: mapLCParty(pTxt), votes: v });
    } else if (curTarget && lines.length >= 4) {
      const pTxt = cleanCell((lines[1] || '').slice(1));
      const v = parseIntSafe(cleanCell((lines[3] || '').slice(1)));
      if (v > 0) curCands.push({ code: mapLCParty(pTxt), votes: v });
    }
  }
  flushLC();
  console.log(`LC parsed: ${parsedConst}/17 constituencies`);
  if (parsedConst !== 17) throw new Error('Expected 17 LC constituencies, got ' + parsedConst);

  const regionStats = {};
  let sumLCVotes = 0;
  const arcnTot = Object.values(sharedArcn.votes).reduce((s, x) => s + x, 0);
  const arcnTurn = sharedArcn.elec > 0 ? Math.round((sharedArcn.cast / sharedArcn.elec) * 10000) / 100 : null;

  for (const r of regions) {
    const isShared = (r.id === 'AR' || r.id === 'CN');
    const src = isShared ? sharedArcn : perQ[r.id];
    const tot = Object.values(src.votes).reduce((s, x) => s + x, 0);
    const totS = Object.values(src.seats).reduce((s, x) => s + x, 0);
    const entries = Object.keys(src.votes).map(code => ({
      code,
      votes: src.votes[code],
      seats: src.seats[code] || 0,
      pct: Math.round((src.votes[code] / tot) * 10000) / 100
    })).sort((a, b) => (b.seats - a.seats) || (b.votes - a.votes));
    const mix = entries.filter(e => e.seats > 0).sort((a, b) => b.seats - a.seats).map(({ code, seats }) => ({ code, seats }));
    if (!isShared) sumLCVotes += tot;
    const noteObj = isShared ? {
      noteTh: `ใช้ผลรวมเขตเลือกตั้ง Anse la Raye/Canaries (${arcnTot.toLocaleString('en-US')} เสียงดี · 1 ที่นั่ง) ซึ่งครอบคลุมทั้งเขตอ็องส์ ลา เรย์และกานารีส์ร่วมกัน`,
      noteEn: `Shared result for the Anse la Raye/Canaries constituency (${arcnTot.toLocaleString('en-US')} valid votes · 1 seat), covering both Anse la Raye and Canaries quarters`
    } : {};
    regionStats[r.id] = {
      seats: totS,
      winner: entries[0].code,
      ...(isShared ? {} : { totalVotes: tot }),
      turnout: isShared ? arcnTurn : (src.elec > 0 ? Math.round((src.cast / src.elec) * 10000) / 100 : null),
      mix,
      marginPct: entries.length > 1 ? Math.round(Math.abs(entries[0].pct - entries[1].pct) * 100) / 100 : 100,
      ...noteObj,
      candidates: entries.map(x => ({
        code: x.code,
        name: `${partyMeta[x.code].short}${x.seats > 0 ? ' · ' + x.seats + ' ที่นั่ง' : ''}`,
        ...(isShared ? {} : { votes: x.votes }),
        pct: x.pct
      }))
    };
  }
  console.log(`LC unique votes sum: ${sumLCVotes} (+ shared ${arcnTot} = ${sumLCVotes + arcnTot} vs national 87,602)`);
  if (sumLCVotes > 87602) throw new Error('LC vote sum exceeds national total');

  const dataObj = {
    code: 'lc', year: '2025', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปเซนต์ลูเซีย 2025', titleEn: '2025 Saint Lucian General Election',
    dateTh: '1 ธันวาคม 2025 · สภาผู้แทนฯ 17 ที่นั่ง', dateEn: '1 December 2025 · House of Assembly (17 seats)',
    systemTh: 'สภาผู้แทนฯ 17 ที่นั่ง · แบ่งเขตเบอร์เดียว FPTP ใน 17 เขตเลือกตั้ง (เกณฑ์ข้างมาก 9)',
    systemEn: 'House of Assembly · 17 single-member FPTP constituencies (9 majority)',
    noteTh: 'นายกฯ ฟิลิป เจ. ปิแอร์ นำพรรคแรงงานเซนต์ลูเซีย (SLP) คว้าชัยถล่มทลายสมัยที่ 2 ติดต่อกันด้วย 14/17 ที่นั่ง (55.77% · 48,855 เสียง · ชนะ 9 จาก 10 เขต และชิงเขตชัวเซิลคืนจากฝ่ายค้านได้สำเร็จ) ขณะที่พรรค UWP ของอดีตนายกฯ แชสตาเน็ต เหลือเพียง 1 ที่นั่ง (มีกูด์ใต้) และผู้สมัครอิสระครอง 2 ที่นั่งในแคสตรีส์',
    noteEn: 'PM Philip J. Pierre led the Saint Lucia Labour Party (SLP) to a decisive second-term landslide with 14/17 seats (55.77%), flipping Choiseul while reducing the opposition UWP to 1 seat (Micoud South) alongside 2 Castries independents.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2025_Saint_Lucian_general_election',
    sourceLabelTh: 'วิกิพีเดีย / กรมการเลือกตั้งเซนต์ลูเซีย (Saint Lucia Electoral Department)',
    sourceLabelEn: 'Wikipedia / Saint Lucia Electoral Department',
    mapCredit: 'geoBoundaries (ADM1 · 10 Quarters aggregated from 17 Constituencies)',
    totalSeats: 17, majority: 9, totalVotes: 87602, turnout: 48.45,
    regionUnitTh: 'เขต', regionUnitEn: 'Quarters',
    partyMeta,
    standings: [
      { code: 'SLP', total: 14, pct: 55.77, votes: 48855 },
      { code: 'IND', total: 2,  pct: 6.97,  votes: 6108 },
      { code: 'UWP', total: 1,  pct: 37.21, votes: 32597 }
    ],
    regionStats
  };
  const dataOut = `/* world/data/lc-2025.js — ผลเลือกตั้งทั่วไปเซนต์ลูเซีย 2025 (10 เขต · 17 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['lc-2025']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/lc-2025.js'), dataOut, 'utf8');
  console.log(`LC data: 10/10 quarters, 17/17 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

/* ============================================================================
   6) BARBADOS (bb) — 11 Parishes (from 30 constituencies) · Feb 11, 2026 (30 seats)
   ========================================================================== */
function buildBarbados() {
  const gj = JSON.parse(fs.readFileSync(path.join(SRC15, 'bb-adm1.geojson'), 'utf8'));
  const BB_TH = {
    'Saint Michael': 'เซนต์ไมเคิล (บริดจ์ทาวน์ · เมืองหลวง)',
    'Christ Church': 'ไครสต์เชิร์ช', 'Saint Philip': 'เซนต์ฟิลิป', 'Saint James': 'เซนต์เจมส์',
    'Saint George': 'เซนต์จอร์จ', 'Saint Thomas': 'เซนต์โทมัส', 'Saint Peter': 'เซนต์ปีเตอร์',
    'Saint Lucy': 'เซนต์ลูซี', 'Saint John': 'เซนต์จอห์น', 'Saint Joseph': 'เซนต์โจเซฟ',
    'Saint Andrew': 'เซนต์แอนดรูว์'
  };

  const regions = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of gj.features) {
    const en = f.properties.shapeName;
    const g = buildPolysToPath(f.geometry, 0.08, 0.1, 2);
    regions.push({ id: en, en, th: BB_TH[en] || en, ...g });
    if (g.bb[0] < minX) minX = g.bb[0]; if (g.bb[1] < minY) minY = g.bb[1];
    if (g.bb[2] > maxX) maxX = g.bb[2]; if (g.bb[3] > maxY) maxY = g.bb[3];
  }
  regions.sort((a, b) => a.en.localeCompare(b.en, 'en'));
  const geoObj = { code: 'bb', bbox: [minX, minY, maxX, maxY], regions };
  const geoOut = `/* world/geo/bb.js — แผนที่ 11 แพริช บาร์เบโดส */\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO.bb=${JSON.stringify(geoObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/geo/bb.js'), geoOut, 'utf8');
  console.log(`BB geo: ${regions.length} parishes, ${(geoOut.length/1024).toFixed(1)} KB, bbox:${JSON.stringify(geoObj.bbox)}`);

  const mapConstToParish = cname => {
    if (/Bridgetown|St\.?\s*Michael/i.test(cname)) return 'Saint Michael';
    if (/Christ Church/i.test(cname)) return 'Christ Church';
    if (/St\.?\s*Philip/i.test(cname)) return 'Saint Philip';
    if (/St\.?\s*James/i.test(cname)) return 'Saint James';
    if (/St\.?\s*George/i.test(cname)) return 'Saint George';
    if (/St\.?\s*Thomas/i.test(cname)) return 'Saint Thomas';
    if (/St\.?\s*Peter/i.test(cname)) return 'Saint Peter';
    if (/St\.?\s*Lucy/i.test(cname)) return 'Saint Lucy';
    if (/St\.?\s*John/i.test(cname)) return 'Saint John';
    if (/St\.?\s*Joseph/i.test(cname)) return 'Saint Joseph';
    if (/St\.?\s*Andrew/i.test(cname)) return 'Saint Andrew';
    throw new Error('Unmapped BB constituency: ' + cname);
  };
  const mapBBParty = txt => {
    if (/Barbados Labour Party/i.test(txt)) return 'BLP';
    if (/Democratic Labour Party/i.test(txt)) return 'DLP';
    if (/Friends of Democracy/i.test(txt)) return 'FOD';
    if (/People's Coalition for Progress/i.test(txt)) return 'PCP';
    return 'OTH';
  };
  const partyMeta = {
    BLP: { short: 'พรรคแรงงานบาร์เบโดส (BLP · มีอา มอตต์ลีย์)', en: 'Barbados Labour Party (BLP)', color: '#DC2626' },
    DLP: { short: 'พรรคแรงงานประชาธิปไตย (DLP)', en: 'Democratic Labour Party (DLP)', color: '#EAB308' },
    FOD: { short: 'พรรค Friends of Democracy (FOD)', en: 'Friends of Democracy (FOD)', color: '#0284C7' },
    PCP: { short: 'แนวร่วม People\'s Coalition for Progress (PCP)', en: "People's Coalition for Progress (PCP)", color: '#16A34A' },
    OTH: { short: 'พรรคอื่น / อิสระ', en: 'Others / Independents', color: '#64748B' }
  };

  const bbW = fs.readFileSync(path.join(SRC15, 'en-2026-barbadian-general-election.wiki'), 'utf8');
  const sec = bbW.slice(bbW.indexOf('=== Results by constituency ==='));
  const perP = {};
  for (const r of regions) perP[r.id] = { seats: {}, votes: {}, count: 0 };

  let parsedBB = 0, natVotes = {};
  for (const m of sec.matchAll(/====\s*([^=]+?)\s*====[\s\S]*?\{\{Election results([\s\S]*?)\n\}\}/g)) {
    const cname = m[1].trim(), body = m[2];
    const pid = mapConstToParish(cname);
    perP[pid].count++;
    parsedBB++;
    let bestCode = '', bestV = -1;
    for (let i = 1; i <= 8; i++) {
      const pm = body.match(new RegExp(`\\|party${i}\\s*=([^|\\n}]+)`));
      const vm = body.match(new RegExp(`\\|votes${i}\\s*=\\s*(\\d[\\d,]*)`));
      if (pm && vm) {
        const code = mapBBParty(cleanCell(pm[1]));
        const v = parseInt(vm[1].replace(/,/g, ''), 10);
        perP[pid].votes[code] = (perP[pid].votes[code] || 0) + v;
        natVotes[code] = (natVotes[code] || 0) + v;
        if (v > bestV) { bestV = v; bestCode = code; }
      }
    }
    if (bestCode) perP[pid].seats[bestCode] = (perP[pid].seats[bestCode] || 0) + 1;
  }
  const bbValidTotal = Object.values(natVotes).reduce((a, b) => a + b, 0);
  console.log(`BB parsed: ${parsedBB}/30 constituencies, totalValid:${bbValidTotal}`, natVotes);
  if (parsedBB !== 30) throw new Error('Expected 30 BB constituencies, got ' + parsedBB);

  const regionStats = {};
  for (const r of regions) {
    const pd = perP[r.id];
    const totV = Object.values(pd.votes).reduce((s, x) => s + x, 0);
    const totS = Object.values(pd.seats).reduce((s, x) => s + x, 0);
    const entries = Object.keys(pd.votes).map(code => ({
      code,
      votes: pd.votes[code],
      seats: pd.seats[code] || 0,
      pct: Math.round((pd.votes[code] / totV) * 10000) / 100
    })).sort((a, b) => b.votes - a.votes);
    const mix = entries.filter(e => e.seats > 0).map(({ code, seats }) => ({ code, seats }));
    regionStats[r.id] = {
      seats: totS,
      winner: entries[0].code,
      totalVotes: totV,
      mix,
      marginPct: entries.length > 1 ? Math.round((entries[0].pct - entries[1].pct) * 100) / 100 : 100,
      candidates: entries.map(x => ({
        code: x.code,
        name: `${partyMeta[x.code].short}${x.seats > 0 ? ' · ' + x.seats + ' ที่นั่ง' : ''}`,
        votes: x.votes,
        pct: x.pct
      }))
    };
  }

  const standings = ['BLP', 'DLP', 'FOD', 'PCP', 'OTH'].map(code => ({
    code,
    total: code === 'BLP' ? 30 : 0,
    pct: Math.round(((natVotes[code] || 0) / bbValidTotal) * 10000) / 100,
    votes: natVotes[code] || 0
  }));

  const dataObj = {
    code: 'bb', year: '2026', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปบาร์เบโดส 2026', titleEn: '2026 Barbadian General Election',
    dateTh: '11 กุมภาพันธ์ 2026 · สภาผู้แทนฯ 30 ที่นั่ง', dateEn: '11 February 2026 · House of Assembly (30 seats)',
    systemTh: 'สภาผู้แทนฯ 30 ที่นั่ง · แบ่งเขตเบอร์เดียว FPTP ครอบคลุม 11 แพริช (เกณฑ์ข้างมาก 16)',
    systemEn: 'House of Assembly · 30 single-member FPTP constituencies across 11 parishes (16 majority)',
    noteTh: 'สร้างสถิติประวัติศาสตร์แคริบเบียน! นายกฯ มีอา มอตต์ลีย์ นำพรรคแรงงานบาร์เบโดส (BLP) กวาดเรียบครบทั้ง 30/30 ที่นั่ง เป็นสมัยที่ 3 ติดต่อกัน (2018, 2022 และ 2026) ด้วยคะแนนนิยม 68.87% ครองแชมป์ครบทั้ง 11 แพริช เหนือพรรคฝ่ายค้าน DLP (27.98% · 0 ที่นั่ง)',
    noteEn: 'Making Caribbean electoral history, PM Mia Mottley\'s Barbados Labour Party (BLP) achieved an unprecedented third consecutive 30–0 clean sweep (2018, 2022, 2026) with 68.87% across all 11 parishes over the DLP (27.98%, 0 seats).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2026_Barbadian_general_election',
    sourceLabelTh: 'วิกิพีเดีย / คณะกรรมการการเลือกตั้งและเขตแดนบาร์เบโดส (EBC)',
    sourceLabelEn: 'Wikipedia / Electoral and Boundaries Commission of Barbados',
    mapCredit: 'geoBoundaries (ADM1 · 11 Parishes aggregated from 30 Constituencies)',
    totalSeats: 30, majority: 16, totalVotes: bbValidTotal, turnout: 37.55,
    regionUnitTh: 'แพริช', regionUnitEn: 'Parishes',
    partyMeta, standings, regionStats
  };
  const dataOut = `/* world/data/bb-2026.js — ผลเลือกตั้งทั่วไปบาร์เบโดส 2026 (11 แพริช · 30 ที่นั่ง) */\nwindow.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['bb-2026']=${JSON.stringify(dataObj)};`;
  fs.writeFileSync(path.join(ROOT, 'election/world/data/bb-2026.js'), dataOut, 'utf8');
  console.log(`BB data: 11/11 parishes, 30/30 seats, ${(dataOut.length/1024).toFixed(1)} KB`);
}

buildIraq();
buildSingapore();
buildMontenegro();
buildNamibia();
buildSaintLucia();
buildBarbados();
console.log('\nALL 6 BATCH-15 COUNTRIES BUILT & VERIFIED!');

// ค่าที่ตรวจเทียบผลทางการแล้วว่าต้องแก้ เก็บไว้ใน fix-data.js ต้องเรียกเป็นบรรทัดสุดท้ายเสมอ
require('./fix-data.js').run(['bb-2026', 'sg-2025']);
