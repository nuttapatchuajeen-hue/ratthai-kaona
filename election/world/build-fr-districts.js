/* election/world/build-fr-districts.js — สร้าง data/fr-2024.js และ data/fr-2024-cand.js (เลือกตั้งสภาผู้แทนฯ ฝรั่งเศส 2024 · 577 ที่นั่ง · 539 เขตใน 96 จังหวัดแผ่นดินใหญ่)
   ใช้: node build-fr-districts.js <โฟลเดอร์ที่มี fr-2024-t1.csv และ fr-2024-t2.csv>
   ที่มา: กระทรวงมหาดไทยฝรั่งเศส (data.gouv.fr · Licence Ouverte 2.0) */
const fs = require('fs'), path = require('path');
const GEO = path.join(__dirname, 'geo/fr.js');
const DATA = path.join(__dirname, 'data/fr-2024.js'), CAND = path.join(__dirname, 'data/fr-2024-cand.js');
const dir = process.argv[2];
if (!dir) { console.error('Usage: node build-fr-districts.js <dir>'); process.exit(1); }

function readSemiCsv(file) {
  const t = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  const out = []; let row = [], cell = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const h = t[i];
    if (q) { if (h !== '"') cell += h; else if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; }
    else if (h === '"') q = true;
    else if (h === ';') { row.push(cell); cell = ''; }
    else if (h === '\n') { row.push(cell.replace(/\r$/, '')); out.push(row); row = []; cell = ''; }
    else cell += h;
  }
  if (cell || row.length) { row.push(cell); out.push(row); }
  const head = out.shift();
  return { head, rows: out.filter(r => r.length >= 18) };
}

const norm = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const titleCase = s => (s || '').toLowerCase().replace(/(^|[\s'-])([a-z\u00e0-\u00ff])/g, (m, a, b) => a + b.toUpperCase());
const parsePct = s => +(String(s || '').replace('%', '').replace(',', '.').trim()) || 0;
const r1 = x => Math.round(x * 1000) / 10;

// Map normalized département name → exact geo.regions[].id
const win = {}; new Function('window', fs.readFileSync(GEO, 'utf8'))(win);
const geoByNorm = {};
win.EWORLD_COUNTRY_GEO.fr.regions.forEach(r => { geoByNorm[norm(r.id)] = r.id; });

// Nuance → Bloc (for standings / regionStats / district card) + exact nuance label (for cand.parties)
const NUANCE_INFO = {
  UG:   { bloc: 'NFP', s: 'NFP (UG)',      color: '#E11D48' },
  FI:   { bloc: 'NFP', s: 'LFI',           color: '#DC2626' },
  SOC:  { bloc: 'NFP', s: 'PS',            color: '#EC4899' },
  VEC:  { bloc: 'NFP', s: 'Écologistes',   color: '#16A34A' },
  COM:  { bloc: 'NFP', s: 'PCF',           color: '#B91C1C' },
  DVG:  { bloc: 'DVG', s: 'Divers gauche', color: '#F43F5E' },
  RDG:  { bloc: 'DVG', s: 'PRG',           color: '#FB7185' },
  ENS:  { bloc: 'ENS', s: 'Ensemble',      color: '#F59E0B' },
  HOR:  { bloc: 'ENS', s: 'Horizons',      color: '#0EA5E9' },
  UDI:  { bloc: 'ENS', s: 'UDI',           color: '#38BDF8' },
  DVC:  { bloc: 'ENS', s: 'Divers centre', color: '#FBBF24' },
  RN:   { bloc: 'RN',  s: 'RN',            color: '#1E3A8A' },
  UXD:  { bloc: 'RN',  s: 'LR–RN (UXD)',   color: '#1D4ED8' },
  LR:   { bloc: 'LR',  s: 'LR',            color: '#2563EB' },
  DVD:  { bloc: 'LR',  s: 'Divers droite', color: '#60A5FA' },
  REG:  { bloc: 'OTH', s: 'Régionaliste',  color: '#0D9488' },
  ECO:  { bloc: 'OTH', s: 'Écologiste',    color: '#22C55E' },
  REC:  { bloc: 'OTH', s: 'Reconquête',    color: '#312E81' },
  EXG:  { bloc: 'OTH', s: 'Extrême gauche',color: '#991B1B' },
  EXD:  { bloc: 'OTH', s: 'Extrême droite',color: '#1E293B' },
  DSV:  { bloc: 'OTH', s: 'Souverainiste', color: '#475569' },
  DIV:  { bloc: 'OTH', s: 'Divers',        color: '#94A3B8' }
};

const partyMeta = {
  NFP: { short: 'แนวร่วมประชาชนใหม่ (NFP)', en: 'New Popular Front (NFP)', color: '#E11D48' },
  ENS: { short: 'อองซ็องบล์ (Ensemble · มาครง)', en: 'Ensemble (Macron)', color: '#F59E0B' },
  RN:  { short: 'RN & พันธมิตร (เลอ แปน/ซิออตติ)', en: 'National Rally & allies (RN/UXD)', color: '#1E3A8A' },
  LR:  { short: 'รีพับลิกัน & ขวา (LR/DVD)', en: 'The Republicans & Right (LR/DVD)', color: '#2563EB' },
  DVG: { short: 'ซ้ายอิสระ (DVG)', en: 'Miscellaneous Left (DVG)', color: '#F43F5E' },
  OTH: { short: 'ท้องถิ่น / อิสระ / อื่นๆ', en: 'Regionalists / Others', color: '#64748B' }
};

const parties = {};
const nuanceKey = nu => {
  const info = NUANCE_INFO[nu] || { bloc: 'OTH', s: nu || 'Divers', color: '#64748B' };
  if (!parties[nu]) parties[nu] = { s: info.s, color: info.color };
  return { key: nu, bloc: info.bloc };
};

function parseCircRows(file) {
  const { rows } = readSemiCsv(file);
  const map = new Map();
  for (const r of rows) {
    const depCode = r[0].padStart(2, '0');
    const depName = r[1].trim();
    const circCode = r[2].padStart(4, '0');
    const circLabel = r[3].trim();
    const inscrits = +r[4] || 0, votants = +r[5] || 0, turnout = parsePct(r[6]), exprimes = +r[9] || 0;
    const cands = [];
    for (let i = 18; i + 8 < r.length; i += 9) {
      const nu = (r[i + 1] || '').trim();
      const nom = (r[i + 2] || '').trim();
      const prenom = (r[i + 3] || '').trim();
      const voix = +r[i + 5] || 0;
      const elu = (r[i + 8] || '').trim();
      if (!nom && !voix) continue;
      cands.push({ nu, name: `${prenom} ${titleCase(nom)}`.trim(), voix, elu: /^élu/i.test(elu) });
    }
    cands.sort((a, b) => b.voix - a.voix);
    map.set(circCode, { depCode, depName, circCode, circLabel, inscrits, votants, turnout, exprimes, cands });
  }
  return map;
}

const t1 = parseCircRows(path.join(dir, 'fr-2024-t1.csv'));
const t2 = parseCircRows(path.join(dir, 'fr-2024-t2.csv'));

const natSeats = {}, natT1Votes = {};
let natT1Valid = 0, natT1Votants = 0, natT1Inscrits = 0;
let r1Elected = 0, r2Elected = 0, metroCount = 0, overseasCount = 0;

const regAgg = {}; // regionId -> { seats: {}, votes: {}, inscrits, votants, valid, circs: [] }
const districts = [];
const candD = {};
const bad = [];

for (const [circCode, r1Obj] of [...t1.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  const r2Obj = t2.get(circCode);
  const dec = r2Obj || r1Obj;
  const winCand = dec.cands.find(c => c.elu) || dec.cands[0];
  const wb = nuanceKey(winCand.nu).bloc;
  natSeats[wb] = (natSeats[wb] || 0) + 1;
  if (r2Obj) r2Elected++; else r1Elected++;

  natT1Valid += r1Obj.exprimes;
  natT1Votants += r1Obj.votants;
  natT1Inscrits += r1Obj.inscrits;
  for (const c of r1Obj.cands) {
    const b = nuanceKey(c.nu).bloc;
    natT1Votes[b] = (natT1Votes[b] || 0) + c.voix;
  }

  const geoId = geoByNorm[norm(r1Obj.depName)];
  if (!geoId) { overseasCount++; continue; }
  metroCount++;

  const agg = regAgg[geoId] = regAgg[geoId] || { seats: {}, votes: {}, inscrits: 0, votants: 0, valid: 0, circs: [] };
  agg.seats[wb] = (agg.seats[wb] || 0) + 1;
  agg.inscrits += r1Obj.inscrits;
  agg.votants += r1Obj.votants;
  agg.valid += r1Obj.exprimes;
  for (const c of r1Obj.cands) {
    const b = nuanceKey(c.nu).bloc;
    agg.votes[b] = (agg.votes[b] || 0) + c.voix;
  }

  const circNum = +circCode.slice(-2);
  const validDec = dec.cands.reduce((s, c) => s + c.voix, 0);
  if (Math.abs(validDec - dec.exprimes) > 2) bad.push(`${circCode}: sum ${validDec} ≠ exprimes ${dec.exprimes}`);

  const ru = dec.cands[1];
  const wPct = r1(winCand.voix / validDec);
  const ruPct = ru ? r1(ru.voix / validDec) : null;

  // Build candidate table from decisive round + Round 1 summary note
  const cRows = dec.cands.map(c => [c.name, '', nuanceKey(c.nu).key, c.voix, 0, 0]);
  const r1Lead = r1Obj.cands[0];
  const r1LeadPct = r1(r1Lead.voix / r1Obj.exprimes);
  const noteTh = r2Obj
    ? `ผลรอบชี้ขาด (รอบ 2 · 7 ก.ค. 2024) · รอบแรก (30 มิ.ย.) มีผู้สมัคร ${r1Obj.cands.length} คน ผู้นำรอบแรก: ${r1Lead.name} (${r1Lead.nu}) ${r1LeadPct}%`
    : `ชนะขาดตั้งแต่รอบแรก (30 มิ.ย. 2024 · ได้เกิน 50% ของบัตรดีและเกิน 25% ของผู้มีสิทธิ)`;
  const noteEn = r2Obj
    ? `Second-round runoff (7 Jul 2024). Round 1 (30 Jun) had ${r1Obj.cands.length} candidates; R1 leader: ${r1Lead.name} (${r1Lead.nu}) ${r1LeadPct}%.`
    : `Elected outright in Round 1 (30 Jun 2024 · >50% of valid votes and >25% of registered voters).`;

  // Official French Ministry of the Interior result URL format: https://www.resultats-elections.interieur.gouv.fr/legislatives2024/ensemble_geographique/index.html
  candD[geoId + '|' + circNum] = {
    e: dec.inscrits, t: dec.turnout, v: validDec,
    u: 'https://www.resultats-elections.interieur.gouv.fr/legislatives2024/index.html',
    c: cRows, n: [noteTh, noteEn]
  };

  districts.push({
    region: geoId, no: circNum,
    name: `${r1Obj.depName} · ${r1Obj.circLabel}`,
    winner: winCand.name, code: wb, votes: winCand.voix, pct: wPct,
    runner: ru ? ru.name : '', runnerCode: ru ? nuanceKey(ru.nu).bloc : '', runnerPct: ruPct,
    lead: ru ? winCand.voix - ru.voix : winCand.voix
  });
}

districts.sort((a, b) => a.region.localeCompare(b.region) || a.no - b.no);

const regionStats = {};
for (const [geoId, agg] of Object.entries(regAgg)) {
  const mix = Object.entries(agg.seats).map(([code, seats]) => ({ code, seats })).sort((a, b) => b.seats - a.seats || (agg.votes[b.code] || 0) - (agg.votes[a.code] || 0));
  const totS = mix.reduce((s, x) => s + x.seats, 0);
  const cands = Object.entries(agg.votes).map(([code, votes]) => ({
    code,
    name: `${partyMeta[code].short}${agg.seats[code] ? ' · ' + agg.seats[code] + ' ที่นั่ง' : ''}`,
    votes, pct: Math.round(votes / agg.valid * 1e4) / 100
  })).sort((a, b) => b.votes - a.votes);
  regionStats[geoId] = {
    seats: totS, winner: mix[0].code,
    turnout: Math.round(agg.votants / agg.inscrits * 1e4) / 100,
    totalVotes: agg.valid, mix,
    marginPct: Math.round(Math.abs(cands[0].pct - (cands[1] ? cands[1].pct : 0)) * 100) / 100,
    candidates: cands.slice(0, 6)
  };
}

const standings = Object.entries(natSeats)
  .map(([code, total]) => ({ code, total, votes: natT1Votes[code] || 0, pct: Math.round((natT1Votes[code] || 0) / natT1Valid * 1e4) / 100 }))
  .sort((a, b) => b.total - a.total);

const totalSeats = standings.reduce((s, x) => s + x.total, 0);
const totalCandRows = Object.values(candD).reduce((s, x) => s + x.c.length, 0);
console.log(`FR 2024: ${totalSeats} total seats (R1=${r1Elected}, R2=${r2Elected}) · Metro ${metroCount} circs in ${Object.keys(regionStats).length}/96 depts · Overseas/Abroad ${overseasCount} · ${totalCandRows} cand rows · errors ${bad.length}`);
console.log('Standings:', standings);
if (totalSeats !== 577 || Object.keys(regionStats).length !== 96 || bad.length) {
  bad.forEach(b => console.error(' ', b));
  process.exit(1);
}

const dataObj = {
  code: 'fr', year: '2024', type: 'parliamentary', metric: 'seats',
  titleTh: 'เลือกตั้งสภาผู้แทนฯ ฝรั่งเศส 2024', titleEn: '2024 French Legislative Election',
  dateTh: '30 มิ.ย. & 7 ก.ค. 2024 · สภาผู้แทนฯ 577 ที่นั่ง', dateEn: '30 Jun & 7 Jul 2024 · National Assembly (577 seats)',
  systemTh: 'สภาผู้แทนราษฎร (Assemblée nationale) 577 เขต · ระบบ 2 รอบ (เกณฑ์เสียงข้างมาก 289)',
  systemEn: 'National Assembly · 577 single-member constituencies · Two-round system (289 majority)',
  noteTh: 'เลือกตั้งยุบสภาก่อนกำหนดของ ปธน. มาครง ส่งผลให้เกิดสภาแขวน 3 ขั้วใหญ่: แนวร่วมซ้าย NFP ขึ้นอันดับ 1 (180+ ที่นั่ง) ตามด้วย Ensemble ของมาครง และ RN+พันธมิตรของเลอ แปน (แผนที่แสดง 96 จังหวัดแผ่นดินใหญ่ 539 เขต · อีก 38 เขตเป็นดินแดนโพ้นทะเลและชาวฝรั่งเศสในต่างแดน)',
  noteEn: 'Macron\'s snap legislative election produced a three-way hung parliament: the left-wing New Popular Front (NFP) finished first ahead of Ensemble and RN/allies. Map covers all 96 metropolitan départements (539 seats; 38 additional seats are overseas/abroad).',
  sourceUrl: 'https://www.data.gouv.fr/fr/datasets/elections-legislatives-des-30-juin-et-7-juillet-2024-resultats-definitifs-du-2nd-tour/',
  sourceLabelTh: 'ผลเลือกตั้งทางการ กระทรวงมหาดไทยฝรั่งเศส (data.gouv.fr)',
  sourceLabelEn: 'French Ministry of the Interior (data.gouv.fr)',
  mapCredit: 'geoBoundaries (ADM2 · 96 Départements)',
  totalSeats: 577, majority: 289,
  totalVotes: natT1Valid,
  turnout: Math.round(natT1Votants / natT1Inscrits * 1e4) / 100,
  regionUnitTh: 'จังหวัด (Département)', regionUnitEn: 'Départements',
  distUnitEn: 'constituencies',
  districtNoteTh: 'แสดงผลรอบชี้ขาด (รอบ 2 หรือรอบ 1 กรณีชนะขาดเกิน 50%) ของทั้ง 539 เขตใน 96 จังหวัดแผ่นดินใหญ่',
  districtNoteEn: 'Shows decisive-round results (Round 2 runoff, or Round 1 where elected outright) across all 539 metropolitan constituencies.',
  partyMeta, standings, regionStats, districts
};

fs.writeFileSync(DATA, '/* world/data/fr-2024.js — ผลเลือกตั้งสภาผู้แทนฯ ฝรั่งเศส 2024 (96 จังหวัด · 539 เขตแผ่นดินใหญ่ · รวมทั้งประเทศ 577 ที่นั่ง) สร้างจาก build-fr-districts.js */\n' +
  "window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['fr-2024']=" + JSON.stringify(dataObj) + ';\n');
fs.writeFileSync(CAND, `/* world/data/fr-2024-cand.js — ผู้สมัครรายเขตรอบชี้ขาด เลือกตั้งสภาผู้แทนฯ ฝรั่งเศส 2024 (${districts.length} เขต · ${totalCandRows} คน) โหลดตอนกดกางการ์ดเขตครั้งแรก
   ที่มา: กระทรวงมหาดไทยฝรั่งเศส (data.gouv.fr · Licence Ouverte 2.0)
   d["จังหวัด|เขต"] = { e: ผู้มีสิทธิ, t: ผู้มาใช้สิทธิ %, v: บัตรดี, u: ลิงก์ทางการ, c: [ชื่อ, '', รหัสกลุ่มการเมือง, คะแนน, 0, 0], n: [หมายเหตุรอบ 1/2] } */
window.EWORLD_CAND=window.EWORLD_CAND||{};window.EWORLD_CAND['fr-2024']={src:'https://www.resultats-elections.interieur.gouv.fr/legislatives2024/index.html',
page:'https://www.resultats-elections.interieur.gouv.fr/legislatives2024/index.html',srcTh:'ผลเลือกตั้งทางการ กระทรวงมหาดไทยฝรั่งเศส',srcEn:'official results, French Ministry of the Interior',
parties:${JSON.stringify(parties)},
d:{
${Object.entries(candD).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n')}
}};
`);
console.log('Wrote fr-2024.js and fr-2024-cand.js!');
