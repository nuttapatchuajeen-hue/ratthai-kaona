/* election/world/build-us-districts.js — สร้าง data/us-2024h.js และ data/us-2024h-cand.js (เลือกตั้งสภาผู้แทนราษฎรสหรัฐฯ 2024 · 50 รัฐ · 435 เขต)
   ใช้: node build-us-districts.js <โฟลเดอร์ที่มี us-2024-house-states.json>
   ที่มา: ผลเลือกตั้งทางการรัฐต่างๆ ของสหรัฐฯ (State Secretaries of State / FEC) ผ่านวิกิพีเดียภาษาอังกฤษ */
const fs = require('fs'), path = require('path');
const DATA = path.join(__dirname, 'data/us-2024h.js'), CAND = path.join(__dirname, 'data/us-2024h-cand.js');
const dir = process.argv[2];
if (!dir) { console.error('Usage: node build-us-districts.js <dir>'); process.exit(1); }

const states = JSON.parse(fs.readFileSync(path.join(dir, 'us-2024-house-states.json'), 'utf8'));

const cleanWiki = s => (s || '')
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '')
  .replace(/<ref[^>]*\/>/g, '')
  .replace(/\{\{nowrap\|([^}]+)\}\}/gi, '$1').replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1')
  .replace(/'''?/g, '')
  .replace(/&nbsp;/g, ' ')
  .replace(/\s+/g, ' ').trim();

const parseNum = s => +(String(s || '').replace(/[^\d]/g, '')) || 0;
const r1 = x => Math.round(x * 1000) / 10;

function parseTemplates(block) {
  const out = [];
  let i = 0;
  while (i < block.length) {
    const start = block.indexOf('{{', i);
    if (start < 0) break;
    let depth = 0, j = start;
    while (j < block.length) {
      if (block[j] === '{' && block[j + 1] === '{') { depth++; j += 2; }
      else if (block[j] === '}' && block[j + 1] === '}') { depth--; j += 2; if (depth === 0) break; }
      else j++;
    }
    const inner = block.slice(start + 2, j - 2);
    const parts = [];
    let cur = '', d1 = 0, d2 = 0;
    for (let k = 0; k < inner.length; k++) {
      const ch = inner[k], nx = inner[k + 1];
      if (ch === '{' && nx === '{') { d1++; cur += '{{'; k++; }
      else if (ch === '}' && nx === '}') { d1--; cur += '}}'; k++; }
      else if (ch === '[' && nx === '[') { d2++; cur += '[['; k++; }
      else if (ch === ']' && nx === ']') { d2--; cur += ']]'; k++; }
      else if (ch === '|' && d1 === 0 && d2 === 0) { parts.push(cur); cur = ''; }
      else cur += ch;
    }
    parts.push(cur);
    const name = parts[0].trim();
    const params = {};
    for (let p = 1; p < parts.length; p++) {
      const eq = parts[p].indexOf('=');
      if (eq > -1) params[parts[p].slice(0, eq).trim().toLowerCase()] = parts[p].slice(eq + 1).trim();
    }
    out.push({ name, params, raw: inner });
    i = j;
  }
  return out;
}

const partyMeta = {
  GOP: { short: 'รีพับลิกัน (Republican)', en: 'Republican Party', color: '#DC2626' },
  DEM: { short: 'เดโมแครต (Democratic)', en: 'Democratic Party', color: '#2563EB' },
  IND: { short: 'อิสระ / พรรคอื่น', en: 'Independent / Others', color: '#64748B' }
};

const parties = {
  GOP: { s: 'Republican', color: '#DC2626' },
  DEM: { s: 'Democratic', color: '#2563EB' },
  LIB: { s: 'Libertarian', color: '#EAB308' },
  GRN: { s: 'Green', color: '#16A34A' },
  CON: { s: 'Constitution', color: '#7C3AED' },
  AKIP:{ s: 'Alaskan Ind.', color: '#0D9488' },
  WI:  { s: 'Write-in', color: '#94A3B8' },
  OTH: { s: 'Other', color: '#64748B' }
};

function mapParty(raw) {
  const s = cleanWiki(raw).toLowerCase();
  if (/republican/.test(s)) return { code: 'GOP', key: 'GOP' };
  if (/democratic|dfl|democratic–farmer–labor/.test(s)) return { code: 'DEM', key: 'DEM' };
  if (/libertarian/.test(s)) return { code: 'IND', key: 'LIB' };
  if (/green|pacific green|mountain party/.test(s)) return { code: 'IND', key: 'GRN' };
  if (/constitution/.test(s)) return { code: 'IND', key: 'CON' };
  if (/alaskan independence/.test(s)) return { code: 'IND', key: 'AKIP' };
  if (/write-?in/.test(s)) return { code: 'IND', key: 'WI' };
  if (/independent|nonpartisan|no party|unaffiliated/.test(s)) return { code: 'IND', key: 'IND' };
  return { code: 'IND', key: 'OTH' };
}

const AT_LARGE = new Set(['Alaska','Delaware','North Dakota','South Dakota','Vermont','Wyoming']);
const EXPECTED_SEATS = {
  Alabama:7, Alaska:1, Arizona:9, Arkansas:4, California:52, Colorado:8, Connecticut:5, Delaware:1, Florida:28, Georgia:14,
  Hawaii:2, Idaho:2, Illinois:17, Indiana:9, Iowa:4, Kansas:4, Kentucky:6, Louisiana:6, Maine:2, Maryland:8,
  Massachusetts:9, Michigan:13, Minnesota:8, Mississippi:4, Missouri:8, Montana:2, Nebraska:3, Nevada:4, 'New Hampshire':2, 'New Jersey':12,
  'New Mexico':3, 'New York':26, 'North Carolina':14, 'North Dakota':1, Ohio:15, Oklahoma:5, Oregon:6, Pennsylvania:17, 'Rhode Island':2, 'South Carolina':7,
  'South Dakota':1, Tennessee:9, Texas:38, Utah:4, Vermont:1, Virginia:11, Washington:10, 'West Virginia':2, Wisconsin:8, Wyoming:1
};

function parseGeneralBox(block) {
  const tpls = parseTemplates(block);
  const rawCands = [];
  let statusRaw = '';
  for (const t of tpls) {
    const nm = t.name.toLowerCase();
    if (nm.includes('write-in')) {
      const v = parseNum(t.params.votes);
      if (v > 0) rawCands.push({ name: 'Write-in', code: 'IND', key: 'WI', votes: v, inc: 0, winMark: false, isTotal: false });
    } else if (nm.includes('candidate')) {
      const rawCand = cleanWiki(t.params.candidate || '');
      const inc = /\(incumbent\)/i.test(rawCand) ? 1 : 0;
      const name = rawCand.replace(/\s*\(incumbent\)\s*/gi, '').replace(/\s*\(write-in\)\s*/gi, '').trim();
      const votes = parseNum(t.params.votes);
      const isTotal = /^total$/i.test(cleanWiki(t.params.party || ''));
      const pt = mapParty(t.params.party || '');
      if (name) rawCands.push({ name, code: pt.code, key: pt.key, votes, inc, winMark: nm.includes('winning'), isTotal });
    } else if (nm.includes('hold')) {
      const w = mapParty(t.params.winner || '').code;
      statusRaw = w + ' hold';
    } else if (nm.includes('gain')) {
      const w = mapParty(t.params.winner || '').code;
      const l = mapParty(t.params.loser || '').code;
      statusRaw = w + ' gain from ' + l;
    }
  }

  // Handle NY/CT fusion voting: merge rows with same candidate name (keep major party + Total votes)
  const byName = new Map();
  for (const c of rawCands) {
    const k = c.name.toLowerCase();
    const prev = byName.get(k);
    if (!prev) {
      byName.set(k, { ...c });
    } else {
      if (c.code !== 'IND' && prev.code === 'IND') { prev.code = c.code; prev.key = c.key; }
      if (c.inc) prev.inc = 1;
      if (c.winMark) prev.winMark = true;
      if (c.isTotal) { prev.votes = c.votes; prev.isTotal = true; }
      else if (!prev.isTotal) { prev.votes += c.votes; }
    }
  }
  return { cands: [...byName.values()], statusRaw };
}

const districts = [];
const candD = {};
const regAgg = {};
const natSeats = { GOP: 0, DEM: 0, IND: 0 }, natVotes = { GOP: 0, DEM: 0, IND: 0 };
let natValid = 0;
const bad = [];

function recordDist(stName, distNo, cands, statusRaw, wikiUrl, note) {
  const agg = regAgg[stName] = regAgg[stName] || { seats: {}, votes: {}, valid: 0 };
  const hasVotes = cands.some(c => c.votes > 0);
  const validCands = hasVotes ? cands.filter(c => c.votes > 0) : cands;
  validCands.sort((a, b) => b.votes - a.votes || (b.winMark ? 1 : 0) - (a.winMark ? 1 : 0));
  if (!validCands.length) { bad.push(`${stName}-${distNo}: empty cands`); return; }

  const w = validCands[0], ru = validCands[1];
  agg.seats[w.code] = (agg.seats[w.code] || 0) + 1;
  natSeats[w.code] = (natSeats[w.code] || 0) + 1;

  const dName = AT_LARGE.has(stName) ? `${stName} At-Large` : `${stName}-${distNo}`;
  if (!hasVotes) {
    candD[stName + '|' + distNo] = {
      e: 0, t: 0, v: 0, un: 1, u: wikiUrl, c: [],
      n: ['ได้รับเลือกโดยไม่มีคู่แข่ง (Uncontested)', 'Elected unopposed (uncontested)']
    };
    districts.push({
      region: stName, no: distNo, name: dName,
      winner: w.name, code: w.code, un: 1, status: statusRaw || (w.code + ' hold')
    });
    return;
  }

  const valid = validCands.reduce((s, c) => s + c.votes, 0);
  agg.valid += valid; natValid += valid;
  for (const c of validCands) {
    agg.votes[c.code] = (agg.votes[c.code] || 0) + c.votes;
    natVotes[c.code] = (natVotes[c.code] || 0) + c.votes;
  }

  const entry = {
    e: 0, t: 0, v: valid, u: wikiUrl,
    c: validCands.map(c => [c.name, '', c.key, c.votes, 0, c.inc])
  };
  if (note) entry.n = note;
  candD[stName + '|' + distNo] = entry;
  districts.push({
    region: stName, no: distNo, name: dName,
    winner: w.name, code: w.code, votes: w.votes, pct: r1(w.votes / valid),
    runner: ru ? ru.name : '', runnerCode: ru ? ru.code : '', runnerPct: ru ? r1(ru.votes / valid) : null,
    lead: ru ? w.votes - ru.votes : w.votes,
    status: statusRaw || (w.code + ' hold')
  });
}

for (const [stName, obj] of Object.entries(states)) {
  const txt = obj.text;
  const wikiUrl = 'https://en.wikipedia.org/wiki/' + encodeURIComponent(obj.title);

  // Special 1: Alaska At-Large (Ranked-Choice Voting — official Alaska Division of Elections final RCV Round 3)
  if (stName === 'Alaska') {
    recordDist('Alaska', 1, [
      { name: 'Nick Begich III', code: 'GOP', key: 'GOP', votes: 164861, inc: 0, winMark: true },
      { name: 'Mary Peltola', code: 'DEM', key: 'DEM', votes: 156985, inc: 1, winMark: false }
    ], 'GOP gain from DEM', wikiUrl, [
      'ผลรอบสุดท้ายระบบจัดอันดับ (RCV รอบ 3): รอบแรก Nick Begich III 159,550 (48.4%) · Mary Peltola 152,828 (46.4%) · John Wayne Howe (AKIP) 13,010 (4.0%)',
      'Final Ranked-Choice Voting Round 3 (Round 1 first choices: Begich 159,550 [48.4%], Peltola 152,828 [46.4%], Howe [AKIP] 13,010 [4.0%]).'
    ]);
    continue;
  }

  // Special 2: California (52 top-two general elections via ==District N== {{Infobox election}})
  if (stName === 'California') {
    const secRe = /==\s*District\s+(\d+)\s*==([\s\S]*?)(?=\n==\s*District\s+\d+\s*==|\n==\s*See also|\n==\s*References|$)/gi;
    let sm;
    const found = new Set();
    while ((sm = secRe.exec(txt)) !== null) {
      const distNo = +sm[1];
      const tpls = parseTemplates(sm[2]);
      const ib = tpls.find(t => /^Infobox election/i.test(t.name));
      if (!ib) continue;
      const cands = [];
      for (let k = 1; k <= 4; k++) {
        const nm = cleanWiki(ib.params['candidate' + k] || '');
        const votes = parseNum(ib.params['popular_vote' + k]);
        if (!nm || !votes) continue;
        const pt = mapParty(ib.params['party' + k] || '');
        cands.push({ name: nm, code: pt.code, key: pt.key, votes, inc: 0, winMark: k === 1 });
      }
      if (cands.length) {
        found.add(distNo);
        recordDist('California', distNo, cands, '', wikiUrl + `#District_${distNo}`);
      }
    }
    if (found.size !== 52) bad.push(`California: parsed ${found.size}/52`);
    continue;
  }

  // Standard 48 states: parse all {{Election box begin ...}} ... {{Election box end}}
  const boxes = [];
  const boxRe = /\{\{Election box begin[\s\S]*?\{\{Election box end\}\}/gi;
  let bm;
  while ((bm = boxRe.exec(txt)) !== null) {
    const rawBox = bm[0];
    const titleM = /\|\s*title\s*=\s*([^\n}]+)/i.exec(rawBox);
    const title = cleanWiki(titleM ? titleM[1] : '');
    if (/primary|runoff|special|convention|caucus|straw/i.test(title)) continue;
    let distNo = 0;
    if (AT_LARGE.has(stName)) {
      if (/at-large|congressional district|general election/i.test(title)) distNo = 1;
    } else {
      const dm = /(\d+)(?:st|nd|rd|th)\s+congressional\s+district/i.exec(title);
      if (dm) distNo = +dm[1];
    }
    if (distNo > 0) boxes.push({ distNo, title, rawBox });
  }

  const byDist = new Map();
  for (const b of boxes) byDist.set(b.distNo, b);

  // Add the 2 uncontested districts without general-election boxes (FL-20 & OK-3)
  if (stName === 'Florida' && !byDist.has(20)) {
    recordDist('Florida', 20, [{ name: 'Sheila Cherfilus-McCormick', code: 'DEM', key: 'DEM', votes: 0, inc: 1, winMark: true }], 'DEM hold', wikiUrl);
  }
  if (stName === 'Oklahoma' && !byDist.has(3)) {
    recordDist('Oklahoma', 3, [{ name: 'Frank Lucas', code: 'GOP', key: 'GOP', votes: 0, inc: 1, winMark: true }], 'GOP hold', wikiUrl);
  }

  for (const [distNo, b] of [...byDist.entries()].sort((a, b) => a[0] - b[0])) {
    const { cands, statusRaw } = parseGeneralBox(b.rawBox);
    recordDist(stName, distNo, cands, statusRaw, wikiUrl);
  }

  const exp = EXPECTED_SEATS[stName];
  const gotCount = districts.filter(x => x.region === stName).length;
  if (gotCount !== exp) bad.push(`${stName}: got ${gotCount}/${exp}`);
}

districts.sort((a, b) => a.region.localeCompare(b.region) || a.no - b.no);

const regionStats = {};
for (const [stName, agg] of Object.entries(regAgg)) {
  const mix = Object.entries(agg.seats).map(([code, seats]) => ({ code, seats })).sort((a, b) => b.seats - a.seats || (agg.votes[b.code] || 0) - (agg.votes[a.code] || 0));
  const totS = mix.reduce((s, x) => s + x.seats, 0);
  const candsArr = Object.entries(agg.votes).map(([code, votes]) => ({
    code,
    name: `${partyMeta[code].short}${agg.seats[code] ? ' · ' + agg.seats[code] + ' ที่นั่ง' : ''}`,
    votes, pct: agg.valid > 0 ? Math.round(votes / agg.valid * 1e4) / 100 : 0
  })).sort((a, b) => b.votes - a.votes);
  regionStats[stName] = {
    seats: totS, winner: mix[0].code,
    totalVotes: agg.valid, mix,
    marginPct: candsArr.length >= 2 ? Math.round(Math.abs(candsArr[0].pct - candsArr[1].pct) * 100) / 100 : 100,
    candidates: candsArr.slice(0, 4)
  };
}
// DC has no voting House seat (non-voting delegate)
regionStats['District of Columbia'] = {
  seats: 0, winner: 'DEM', totalVotes: 0, mix: [],
  noteTh: 'วอชิงตัน ดี.ซี. ไม่มีผู้แทนที่มีสิทธิออกเสียงในสภาผู้แทนราษฎร (มีผู้แทนแบบไม่มีสิทธิโหวต 1 คน)',
  noteEn: 'Washington, D.C. has no voting House seat (represented by 1 non-voting delegate).',
  candidates: []
};

const standings = [
  { code: 'GOP', total: natSeats.GOP, votes: natVotes.GOP, pct: Math.round(natVotes.GOP / natValid * 1e4) / 100 },
  { code: 'DEM', total: natSeats.DEM, votes: natVotes.DEM, pct: Math.round(natVotes.DEM / natValid * 1e4) / 100 }
];
if (natSeats.IND > 0) standings.push({ code: 'IND', total: natSeats.IND, votes: natVotes.IND, pct: Math.round(natVotes.IND / natValid * 1e4) / 100 });

const totalCandRows = Object.values(candD).reduce((s, x) => s + x.c.length, 0);
console.log(`US House 2024: ${districts.length}/435 districts · ${totalCandRows} candidates · seats:`, natSeats, '· errors:', bad.length);
bad.forEach(b => console.error(' ', b));
if (districts.length !== 435 || natSeats.GOP !== 220 || natSeats.DEM !== 215 || bad.length) process.exit(1);

const dataObj = {
  code: 'us', year: '2024h', type: 'parliamentary', metric: 'seats',
  titleTh: 'เลือกตั้งสภาผู้แทนราษฎรสหรัฐฯ 2024', titleEn: '2024 U.S. House of Representatives Elections',
  dateTh: '5 พฤศจิกายน 2024 · สภาผู้แทนฯ 435 เขต (50 รัฐ)', dateEn: '5 November 2024 · House of Representatives (435 seats)',
  systemTh: 'สภาผู้แทนราษฎร 435 เขตเดี่ยว (FPTP · อะแลสกา/เมนใช้ RCV · เกณฑ์ข้างมาก 218)',
  systemEn: 'House of Representatives · 435 single-member districts (218 majority)',
  noteTh: 'พรรครีพับลิกันรักษาเสียงข้างมากในสภาผู้แทนราษฎรได้แบบเฉียดฉิว 220 ต่อ 215 ที่นั่ง (คะแนนรวมทั่วประเทศ รีพับลิกัน ~49.8% vs เดโมแครต ~47.3%) ทำให้ครองอำนาจเบ็ดเสร็จทั้งทำเนียบขาว วุฒิสภา และสภาผู้แทนฯ',
  noteEn: 'Republicans retained a narrow 220–215 House majority, completing a federal trifecta alongside the presidency and Senate.',
  sourceUrl: 'https://en.wikipedia.org/wiki/2024_United_States_House_of_Representatives_elections',
  sourceLabelTh: 'ผลเลือกตั้งทางการรัฐต่างๆ ของสหรัฐฯ (ผ่านวิกิพีเดีย)',
  sourceLabelEn: 'Official U.S. State Election Results (via Wikipedia)',
  mapCredit: 'us-atlas (50 States + DC)',
  totalSeats: 435, majority: 218,
  totalVotes: natValid,
  regionUnitTh: 'รัฐ', regionUnitEn: 'States',
  distUnitEn: 'districts',
  districtNoteTh: 'แสดงผลครบทั้ง 435 เขตเลือกตั้งใน 50 รัฐ (วอชิงตัน ดี.ซี. ไม่มี ส.ส. ที่มีสิทธิโหวต)',
  districtNoteEn: 'All 435 voting congressional districts across 50 states (D.C. has a non-voting delegate).',
  partyMeta, standings, regionStats, districts
};

fs.writeFileSync(DATA, '/* world/data/us-2024h.js — ผลเลือกตั้งสภาผู้แทนราษฎรสหรัฐฯ 2024 (50 รัฐ · 435 เขต) สร้างจาก build-us-districts.js */\n' +
  "window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['us-2024h']=" + JSON.stringify(dataObj) + ';\n');
fs.writeFileSync(CAND, `/* world/data/us-2024h-cand.js — ผู้สมัครทุกคนรายเขต เลือกตั้งสภาผู้แทนฯ สหรัฐฯ 2024 (${districts.length} เขต · ${totalCandRows} คน) โหลดตอนกดกางการ์ดเขตครั้งแรก
   ที่มา: ผลเลือกตั้งทางการรัฐต่างๆ ของสหรัฐฯ ผ่านวิกิพีเดียภาษาอังกฤษ
   d["รัฐ|เขต"] = { e: 0, t: 0, v: คะแนนรวม, u: ลิงก์หน้ารัฐ, c: [ชื่อผู้สมัคร, '', พรรค, คะแนน, 0, 1 ส.ส.เดิม] } */
window.EWORLD_CAND=window.EWORLD_CAND||{};window.EWORLD_CAND['us-2024h']={src:'https://en.wikipedia.org/wiki/2024_United_States_House_of_Representatives_elections',
page:'https://en.wikipedia.org/',srcTh:'ผลเลือกตั้งรายเขตของรัฐนี้ (วิกิพีเดีย)',srcEn:'state congressional results (Wikipedia)',
validTh:'คะแนนรวมในเขต',validEn:'Total votes',
parties:${JSON.stringify(parties)},
d:{
${Object.entries(candD).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n')}
}};
`);
console.log('Wrote us-2024h.js and us-2024h-cand.js!');


