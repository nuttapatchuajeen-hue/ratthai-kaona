/* election/world/build-de-districts.js — ใส่ผลรายเขต 299 เขต (Wahlkreise) ของเยอรมนี (Bundestag 2025) ลงใน data/de-2025.js และสร้าง data/de-2025-cand.js
   ใช้: node build-de-districts.js <โฟลเดอร์ที่มี de-kerg2.csv, de-aw-160.json, de-aw-161.json, de-aw-132.json>
   ที่มา: ผลคะแนนทางการ Die Bundeswahlleiterin (kerg2.csv · DL-DE-BY-2.0) + รายชื่อผู้สมัคร Abgeordnetenwatch API v2 (CC0)
   ⚠ build-batch1.js เขียน de-2025.js ใหม่ทั้งไฟล์ → รันไฟล์นั้นเมื่อไรต้องรันไฟล์นี้ตามทุกครั้ง */
const fs = require('fs'), path = require('path');
const DATA = path.join(__dirname, 'data/de-2025.js'), CAND = path.join(__dirname, 'data/de-2025-cand.js');
const dir = process.argv[2];
if (!dir) { console.error('Usage: node build-de-districts.js <dir>'); process.exit(1); }

const LAND_KEY = {
  '01': 'Schleswig-Holstein', '02': 'Hamburg', '03': 'Lower Saxony', '04': 'Bremen',
  '05': 'North Rhine-Westphalia', '06': 'Hesse', '07': 'Rhineland-Palatinate',
  '08': 'Baden-Württemberg', '09': 'Bavaria', '10': 'Saarland', '11': 'Berlin',
  '12': 'Brandenburg', '13': 'Mecklenburg-Vorpommern', '14': 'Saxony',
  '15': 'Saxony-Anhalt', '16': 'Thuringia'
};

const win = {}; new Function('window', fs.readFileSync(DATA, 'utf8'))(win);
const data = win.EWORLD_DATA['de-2025'];

// Party mapping: Bundeswahlleiterin kerg2 Gruppenname → code & display
const PARTY_MAP = {
  'CDU':      { code: 'UNION', key: 'CDU',   s: 'CDU',        color: '#475569' },
  'CSU':      { code: 'UNION', key: 'CSU',   s: 'CSU',        color: '#0284C7' },
  'AfD':      { code: 'AFD',   key: 'AFD',   s: 'AfD',        color: '#009EE0' },
  'SPD':      { code: 'SPD',   key: 'SPD',   s: 'SPD',        color: '#E3000F' },
  'GRÜNE':    { code: 'GRN',   key: 'GRN',   s: 'Grüne',      color: '#1AA037' },
  'Die Linke':{ code: 'LINKE', key: 'LINKE', s: 'Die Linke',  color: '#BE3075' },
  'FDP':      { code: 'FDP',   key: 'FDP',   s: 'FDP',        color: '#EAB308' },
  'BSW':      { code: 'BSW',   key: 'BSW',   s: 'BSW',        color: '#792354' },
  'SSW':      { code: 'SSW',   key: 'SSW',   s: 'SSW',        color: '#003C8F' },
  'FREIE WÄHLER': { code: 'FW', key: 'FW',   s: 'Freie Wähler', color: '#F97316' },
  'Volt':     { code: 'VOLT',  key: 'VOLT',  s: 'Volt',       color: '#7C3AED' },
  'Die PARTEI': { code: 'PARTEI', key: 'PARTEI', s: 'Die PARTEI', color: '#991B1B' },
  'MLPD':     { code: 'MLPD',  key: 'MLPD',  s: 'MLPD',       color: '#DC2626' },
  'Tierschutzpartei': { code: 'TSP', key: 'TSP', s: 'Tierschutz', color: '#0D9488' },
  'dieBasis': { code: 'BASIS', key: 'BASIS', s: 'dieBasis',   color: '#64748B' },
  'BÜNDNIS DEUTSCHLAND': { code: 'BD', key: 'BD', s: 'Bündnis D.', color: '#334155' },
  'ÖDP':      { code: 'ODP',   key: 'ODP',   s: 'ÖDP',        color: '#EA580C' },
  'PIRATEN':  { code: 'PIR',   key: 'PIR',   s: 'Piraten',    color: '#F59E0B' },
  'MERA25':   { code: 'MERA',  key: 'MERA',  s: 'MERA25',     color: '#E11D48' },
  'Bündnis C':{ code: 'BC',    key: 'BC',    s: 'Bündnis C',  color: '#6366F1' },
  'PDH':      { code: 'PDH',   key: 'PDH',   s: 'PdH',        color: '#06B6D4' },
  'Verjüngungsforschung': { code: 'VJ', key: 'VJ', s: 'Verjüngung', color: '#64748B' },
  'BüSo':     { code: 'BUSO',  key: 'BUSO',  s: 'BüSo',       color: '#64748B' },
  'SGP':      { code: 'SGP',   key: 'SGP',   s: 'SGP',        color: '#B91C1C' },
  'WerteUnion': { code: 'WU',  key: 'WU',    s: 'WerteUnion', color: '#1E3A8A' }
};

// Normalize Abgeordnetenwatch party label → kerg2 Gruppenname
const AW_PARTY_NORM = p => {
  const s = (p || '').replace(/\u00ad/g, '').trim();
  if (/^BÜNDNIS 90\/DIE GRÜNEN|DIE GRÜNEN|GRÜNE/i.test(s)) return 'GRÜNE';
  if (/^Die Linke|DIE LINKE/i.test(s)) return 'Die Linke';
  if (/^FREIE WÄHLER/i.test(s)) return 'FREIE WÄHLER';
  if (/^Volt/i.test(s)) return 'Volt';
  if (/^Bündnis Sahra Wagenknecht|^BSW/i.test(s)) return 'BSW';
  if (/^Die PARTEI/i.test(s)) return 'Die PARTEI';
  if (/^Tierschutzpartei/i.test(s)) return 'Tierschutzpartei';
  if (/^BÜNDNIS DEUTSCHLAND/i.test(s)) return 'BÜNDNIS DEUTSCHLAND';
  if (/^dieBasis/i.test(s)) return 'dieBasis';
  if (/^ÖDP/i.test(s)) return 'ÖDP';
  if (/^PIRATEN/i.test(s)) return 'PIRATEN';
  if (/^BAYERNPARTEI/i.test(s)) return 'BP';
  if (/^Partei der Humanisten/i.test(s)) return 'PdH';
  if (/Team Todenhöfer/i.test(s)) return 'Team Todenhöfer';
  if (/^Sozialistische Gleichheitspartei/i.test(s)) return 'SGP';
  if (/^parteilos|^Einzelbewerbung/i.test(s)) return 'IND';
  return s;
};

// 1) Load Abgeordnetenwatch 2025 candidacies (160), 2025-2029 elected MPs (161), 2021-2025 incumbents (132)
const aw160 = JSON.parse(fs.readFileSync(path.join(dir, 'de-aw-160.json'), 'utf8'));
const aw161 = JSON.parse(fs.readFileSync(path.join(dir, 'de-aw-161.json'), 'utf8'));
const aw132 = JSON.parse(fs.readFileSync(path.join(dir, 'de-aw-132.json'), 'utf8'));

const electedIds = new Set(aw161.map(x => x.politician && x.politician.id).filter(Boolean));
const incIds = new Set(aw132.map(x => x.politician && x.politician.id).filter(Boolean));

// Index aw160 by wkrNo -> list of candidates
const awByWkr = {};
for (const c of aw160) {
  const ed = c.electoral_data;
  if (!ed || !ed.constituency) continue;
  const m = /^(\d+)\s*-/.exec(ed.constituency.label || '');
  if (!m) continue;
  const wkr = +m[1];
  const pNorm = AW_PARTY_NORM(c.party ? c.party.label : '');
  (awByWkr[wkr] = awByWkr[wkr] || []).push({
    name: c.politician ? c.politician.label : '',
    polId: c.politician ? c.politician.id : 0,
    party: pNorm,
    rawParty: c.party ? c.party.label : '',
    pct: ed.constituency_result,
    mandateWon: ed.mandate_won
  });
}

// 2) Parse kerg2.csv
const lines = fs.readFileSync(path.join(dir, 'de-kerg2.csv'), 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/);
const hdrIdx = lines.findIndex(l => l.startsWith('Wahlart;'));
const wks = {};
for (let i = hdrIdx + 1; i < lines.length; i++) {
  if (!lines[i]) continue;
  const r = lines[i].split(';');
  if (r[2] !== 'Wahlkreis') continue;
  const wkrNo = +r[3];
  const landCode = r[6].padStart(2, '0');
  const wk = wks[wkrNo] = wks[wkrNo] || {
    no: wkrNo, name: r[4], landCode, region: LAND_KEY[landCode],
    e: 0, voters: 0, valid1: 0, cands: []
  };
  const gType = r[7], gName = r[8], stimme = r[10], anzahl = +r[11] || 0;
  if (gType === 'System-Gruppe') {
    if (gName === 'Wahlberechtigte') wk.e = anzahl;
    else if (gName === 'Wählende') wk.voters = anzahl;
    else if (gName === 'Gültige' && stimme === '1') wk.valid1 = anzahl;
  } else if (stimme === '1' && anzahl > 0 && (gType === 'Partei' || gType === 'Einzelbewerber/Wählergruppe')) {
    wk.cands.push({ gType, gName, votes: anzahl, pct: +(r[12].replace(',', '.')) || 0, elected: (r[18] || '').trim() });
  }
}

const parties = {};
let minorIdx = 0;
const minorMap = {};
const getParty = (gType, gName) => {
  if (gType === 'Einzelbewerber/Wählergruppe') return { code: 'IND', key: 'IND' };
  const pm = PARTY_MAP[gName];
  if (pm) {
    if (!parties[pm.key]) parties[pm.key] = { s: pm.s, color: pm.color };
    return { code: pm.code, key: pm.key };
  }
  if (!minorMap[gName]) {
    minorMap[gName] = 'P' + (++minorIdx);
    parties[minorMap[gName]] = { s: gName };
  }
  return { code: 'OTH', key: minorMap[gName] };
};

// Add IND/OTH fallback to partyMeta if needed
if (!data.partyMeta.IND) data.partyMeta.IND = { short: 'อิสระ', en: 'Independent', color: '#94A3B8' };

const r1 = x => Math.round(x * 1000) / 10;
const wkList = Object.values(wks).sort((a, b) => a.region.localeCompare(b.region) || a.no - b.no);
const d = {}, bad = [];
let matchedNames = 0, totalCands = 0, unseatedWinners = 0, listRescued = 0;
const smdSeatedByParty = {};

data.districts = wkList.map(wk => {
  wk.cands.sort((a, b) => b.votes - a.votes);
  const sum = wk.cands.reduce((s, c) => s + c.votes, 0);
  if (sum !== wk.valid1) bad.push(`WK ${wk.no} (${wk.name}): sum ${sum} ≠ valid1 ${wk.valid1}`);

  const awPool = [...(awByWkr[wk.no] || [])];
  const cands = wk.cands.map((c, idx) => {
    totalCands++;
    const pm = getParty(c.gType, c.gName);
    // Match candidate name in awPool
    let awIdx = -1;
    if (c.gType === 'Einzelbewerber/Wählergruppe') {
      const sur = c.gName.replace(/^EB:/i, '').toLowerCase();
      awIdx = awPool.findIndex(a => a.party === 'IND' && a.name.toLowerCase().includes(sur));
      if (awIdx < 0) awIdx = awPool.findIndex(a => a.party === 'IND' && (a.pct == null || Math.abs(a.pct - c.pct) < 0.2));
      if (awIdx < 0) awIdx = awPool.findIndex(a => a.party === 'IND');
    } else {
      awIdx = awPool.findIndex(a => a.party === c.gName);
      if (awIdx < 0) awIdx = awPool.findIndex(a => a.rawParty.toLowerCase() === c.gName.toLowerCase());
    }
    let name = c.gType === 'Einzelbewerber/Wählergruppe' ? c.gName : c.gName + ' candidate';
    let inc = 0, mark = 0, polId = 0, mandateWon = null;
    if (awIdx >= 0) {
      const aw = awPool.splice(awIdx, 1)[0];
      name = aw.name;
      polId = aw.polId;
      mandateWon = aw.mandateWon;
      matchedNames++;
      if (incIds.has(aw.polId)) inc = 1;
      if (idx > 0 && (aw.mandateWon === 'list' || electedIds.has(aw.polId))) { mark = 1; listRescued++; }
    }
    return { row: [name, '', pm.key, c.votes, 0, inc, mark], code: pm.code, key: pm.key, name, votes: c.votes, elected: c.elected };
  });

  const w = cands[0], ru = cands[1];
  const isSeated = Boolean(w.elected && w.elected !== '–' && w.elected !== '-');
  // Check if seated via kerg2 Gewählt column or aw161
  if (isSeated) {
    smdSeatedByParty[w.code] = (smdSeatedByParty[w.code] || 0) + 1;
  } else {
    unseatedWinners++;
  }

  const t = wk.e > 0 ? Math.round(wk.voters / wk.e * 1e4) / 100 : 0;
  const pagePath = `land-${+wk.landCode}/wahlkreis-${wk.no}.html`;
  const entry = {
    e: wk.e, t, v: wk.valid1, u: pagePath,
    c: cands.map(x => x.row[6] ? x.row : x.row.slice(0, 6))
  };
  if (!isSeated) {
    entry.n = [
      `เขตนี้ชนะคะแนนเขต (Erststimme) แต่ไม่ได้รับจัดสรรที่นั่งในสภา (Zweitstimmendeckung) ตามกฎหมายเลือกตั้งใหม่ปี 2023 เนื่องจากคะแนนปาร์ตี้ลิสต์ของพรรคในรัฐไม่ครอบคลุม`,
      `Won first-vote plurality, but did not receive a Bundestag seat under the 2023 electoral reform (Zweitstimmendeckung) because the party's state list share was already filled.`
    ];
  }
  d[wk.region + '|' + wk.no] = entry;

  return {
    region: wk.region, no: wk.no, name: `${String(wk.no).padStart(3, '0')} ${wk.name}`,
    winner: w.name, code: w.code, votes: w.votes, pct: r1(w.votes / wk.valid1),
    runner: ru.name, runnerCode: ru.code, runnerPct: r1(ru.votes / wk.valid1),
    lead: w.votes - ru.votes
  };
});

// Audit seated SMDs against de-2025.js standings smd counts (276 seated + 23 unseated = 299)
const wantSmd = Object.fromEntries(data.standings.filter(s => s.smd != null).map(s => [s.code, s.smd]));
console.log(`DE: ${data.districts.length}/299 เขต · ${totalCands} ผู้สมัคร · จับคู่ชื่อได้ ${matchedNames}/${totalCands} (${(matchedNames/totalCands*100).toFixed(1)}%)`);
console.log(`DE seated SMDs:`, smdSeatedByParty, '| want:', wantSmd, '| unseated (Zweitstimmendeckung):', unseatedWinners, '| list-rescued:', listRescued);
console.log(`Errors: ${bad.length}`);
bad.slice(0, 20).forEach(b => console.log('  ' + b));

data.distUnitEn = 'constituencies';
data.districtNoteTh = 'แสดงผลคะแนนเขต (Erststimme) ทั้ง 299 เขต (Wahlkreise) · กฎหมายใหม่ปี 2023 ทำให้ผู้ชนะเขต 23 เขตไม่ได้รับที่นั่งหากคะแนนบัญชีรายชื่อของพรรคในรัฐไม่พอ';
data.districtNoteEn = 'First-vote (Erststimme) results across all 299 Wahlkreise. Under the 2023 reform, 23 district winners did not receive a seat due to Zweitstimmendeckung.';
data.sourceUrl = 'https://www.bundeswahlleiterin.de/en/bundestagswahlen/2025/ergebnisse.html';
data.sourceLabelTh = 'ผลเลือกตั้งทางการ คณะกรรมการเลือกตั้งเยอรมนี (Die Bundeswahlleiterin)';
data.sourceLabelEn = 'Federal Returning Officer (Die Bundeswahlleiterin)';

fs.writeFileSync(DATA, '/* world/data/de-2025.js — ผลเลือกตั้งสภาเยอรมนี 2025 (16 รัฐ · 299 เขต · 630 ที่นั่ง) รายเขตสร้างจาก build-de-districts.js */\n' +
  "window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['de-2025']=" + JSON.stringify(data) + ';\n');
fs.writeFileSync(CAND, `/* world/data/de-2025-cand.js — ผู้สมัครทุกคนรายเขต เลือกตั้งสภาเยอรมนี 2025 (${data.districts.length} เขต · ${totalCands} คน) โหลดตอนกดกางการ์ดเขตครั้งแรก
   ที่มา: ผลคะแนนทางการ Die Bundeswahlleiterin (kerg2.csv · DL-DE-BY-2.0) + รายชื่อผู้สมัคร Abgeordnetenwatch API v2 (CC0)
   d["รัฐ|เลขเขต"] = { e: ผู้มีสิทธิ, t: ผู้มาใช้สิทธิ %, v: บัตรดี (Erststimme), u: หน้าผลเขตทางการ, c: [ชื่อ, '', พรรค, คะแนน, 0, 1 ส.ส.เดิม, 1 ได้เข้าสภาจากปาร์ตี้ลิสต์] } */
window.EWORLD_CAND=window.EWORLD_CAND||{};window.EWORLD_CAND['de-2025']={src:'https://www.bundeswahlleiterin.de/en/bundestagswahlen/2025/ergebnisse.html',
page:'https://www.bundeswahlleiterin.de/bundestagswahlen/2025/ergebnisse/bund-99/',srcTh:'ผลทางการของเขตนี้ (Die Bundeswahlleiterin)',srcEn:'official constituency result (Die Bundeswahlleiterin)',
validTh:'บัตรดี (บัตรเขต)',validEn:'Valid first votes',
parties:${JSON.stringify(parties)},
d:{
${Object.entries(d).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n')}
}};
`);
console.log('Wrote de-2025.js and de-2025-cand.js!');



