/* election/world/build-au-districts.js — ใส่ผลรายเขต 150 เขตของออสเตรเลีย (2025) ลงใน data/au-2025.js และสร้าง data/au-2025-cand.js
   ใช้: node build-au-districts.js <โฟลเดอร์ json วิกิพีเดีย 7 ไฟล์>
   ที่มา: Australian Electoral Commission (AEC) 2025 Tally Room (Event 31496) ผ่านวิกิพีเดียภาษาอังกฤษ
   ⚠ build-batch2.js เขียน au-2025.js ใหม่ทั้งไฟล์ → รันไฟล์นั้นเมื่อไรต้องรันไฟล์นี้ตามทุกครั้ง */
const fs = require('fs'), path = require('path');
const DATA = path.join(__dirname, 'data/au-2025.js'), CAND = path.join(__dirname, 'data/au-2025-cand.js');
const dir = process.argv[2];
if (!dir) { console.error('Usage: node build-au-districts.js <dir>'); process.exit(1); }

const FILES = [
  ['NSW', 'au-Results_of_the_2025_Australian_federal_election_in_New_South_Wales.json'],
  ['VIC', 'au-Results_of_the_2025_Australian_federal_election_in_Victoria.json'],
  ['QLD', 'au-Results_of_the_2025_Australian_federal_election_in_Queensland.json'],
  ['WA',  'au-Results_of_the_2025_Australian_federal_election_in_Western_Australia.json'],
  ['SA',  'au-Results_of_the_2025_Australian_federal_election_in_South_Australia.json'],
  ['TAS', 'au-Results_of_the_2025_Australian_federal_election_in_Tasmania.json'],
  ['TERR','au-Results_of_the_2025_Australian_federal_election_in_the_territories.json']
];

const cleanWiki = s => (s || '')
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '')
  .replace(/<ref[^>]*\/>/g, '')
  .replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1')
  .replace(/'''?/g, '')
  .replace(/&nbsp;/g, ' ')
  .replace(/\s+/g, ' ').trim();

const parseNum = s => +(String(s || '').replace(/[^\d.]/g, '')) || 0;

// Map AEC/Wikipedia party label → code (coalition sub-parties preserve sub-label in cand.parties)
const PARTY_MAP = [
  [/^Labor\b/i, 'LAB', 'Labor', '#E11D48'],
  [/^Liberal National\b/i, 'LNP', 'LNP', '#1D4ED8', 'COAL'],
  [/^Liberal\b/i, 'LIB', 'Liberal', '#1D4ED8', 'COAL'],
  [/^National\b/i, 'NAT', 'National', '#15803D', 'COAL'],
  [/^Country Liberal\b/i, 'CLP', 'CLP', '#F97316', 'COAL'],
  [/^Greens$/i, 'GRN', 'Greens', '#16A34A'],
  [/^Independent$/i, 'IND', 'Independent', '#14B8A6'],
  [/^Katter/i, 'KAP', "Katter's", '#B91C1C', 'IND'],
  [/^Centre Alliance$/i, 'CA', 'Centre Alliance', '#EA580C', 'IND'],
  [/^One Nation$/i, 'ONP', 'One Nation', '#F59E0B'],
  [/^Trumpet of Patriots$/i, 'TOP', 'Trumpet of Patriots', '#CA8A04'],
  [/^Family First$/i, 'FFP', 'Family First', '#3B82F6'],
  [/^Libertarian$/i, 'LDP', 'Libertarian', '#0284C7'],
  [/^Legalise Cannabis$/i, 'LCA', 'Legalise Cannabis', '#22C55E'],
  [/^Animal Justice$/i, 'AJP', 'Animal Justice', '#A855F7'],
  [/^Victorian Socialists$/i, 'VS', 'Vic. Socialists', '#DC2626'],
  [/^Socialist Alliance$/i, 'SA', 'Socialist Alliance', '#B91C1C'],
  [/^Shooters/i, 'SFF', 'Shooters', '#78350F'],
  [/^Sustainable Australia$/i, 'SAP', 'Sustainable Aus.', '#059669'],
  [/^Australian Citizens$/i, 'CEC', 'Citizens', '#64748B'],
  [/^Gerard Rennick/i, 'PFA', 'People First', '#475569'],
  [/^HEART$/i, 'HRT', 'HEART', '#EC4899'],
  [/^Fusion$/i, 'FUS', 'Fusion', '#8B5CF6'],
  [/^Indigenous/i, 'INDP', 'Indigenous-Aboriginal', '#92400E'],
  [/^Australian Christians$/i, 'ACP', 'Aus. Christians', '#0EA5E9'],
  [/^Better Together$/i, 'BT', 'Better Together', '#6366F1'],
  [/^Great Australian$/i, 'GAP', 'Great Australian', '#64748B'],
  [/^Australia's Voice$/i, 'AV', "Australia's Voice", '#0D9488']
];

const win = {}; new Function('window', fs.readFileSync(DATA, 'utf8'))(win);
const data = win.EWORLD_DATA['au-2025'];

// Add sub-parties to partyMeta so district cards show exact Coalition party (Liberal / National / LNP / CLP) or KAP / CA
const EXTRA_META = {
  LIB: { short: 'เสรีนิยม (Liberal · Coalition)', en: 'Liberal Party (Coalition)', color: '#1D4ED8' },
  LNP: { short: 'LNP ควีนส์แลนด์ (Coalition)', en: 'Liberal National Party (Coalition)', color: '#1E40AF' },
  NAT: { short: 'พรรคชาติ (National · Coalition)', en: 'National Party (Coalition)', color: '#15803D' },
  CLP: { short: 'CLP (Coalition)', en: 'Country Liberal Party (Coalition)', color: '#EA580C' },
  KAP: { short: "Katter's Australian Party", en: "Katter's Australian Party", color: '#B91C1C' },
  CA:  { short: 'Centre Alliance', en: 'Centre Alliance', color: '#F97316' }
};
Object.assign(data.partyMeta, EXTRA_META);

const parties = {};
let minorIdx = 0;
const minorKeyMap = {};
function mapParty(raw) {
  const p = cleanWiki(raw).replace(/^Australian\s+/i, '').trim();
  for (const [re, key, s, color, bloc] of PARTY_MAP) {
    if (re.test(p) || re.test(cleanWiki(raw))) {
      if (key === 'IND') return { key: 'IND', cardCode: 'IND', bloc: 'IND' };
      if (!parties[key]) {
        parties[key] = { s };
        if (color) parties[key].color = color;
        if (bloc && bloc !== 'IND') parties[key].sub = bloc === 'COAL' ? 'Coalition' : bloc;
      }
      const cardCode = ['LAB', 'LIB', 'LNP', 'NAT', 'CLP', 'GRN', 'IND', 'KAP', 'CA'].includes(key) ? key : 'IND';
      const seatBloc = bloc || (['LAB', 'GRN'].includes(key) ? key : 'IND');
      return { key, cardCode, bloc: seatBloc };
    }
  }
  const cleanP = cleanWiki(raw);
  if (!minorKeyMap[cleanP]) {
    minorKeyMap[cleanP] = 'M' + (++minorIdx);
    parties[minorKeyMap[cleanP]] = { s: cleanP };
  }
  return { key: minorKeyMap[cleanP], cardCode: 'IND', bloc: 'IND' };
}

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
    // Split top-level |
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

const divs = [];
for (const [stateKey, fname] of FILES) {
  const j = JSON.parse(fs.readFileSync(path.join(dir, fname), 'utf8'));
  const txt = Object.values(j.query.pages)[0].revisions[0].slots.main['*'];
  // Track state for territories page (ACT vs NT)
  let curState = stateKey;
  const lines = txt.split('\n');
  let curDivName = null, curBuf = [];
  const flush = () => {
    if (!curDivName || !curBuf.length) return;
    const block = curBuf.join('\n');
    if (!/Election box begin/i.test(block)) { curDivName = null; curBuf = []; return; }
    const tpls = parseTemplates(block);
    const begin = tpls.find(t => /^Election box begin/i.test(t.name));
    const aecM = /HouseDivisionPage-31496-(\d+)\.htm/i.exec(begin ? begin.raw : block);
    const aecId = aecM ? +aecM[1] : 0;

    let mode = 'fp';
    const fp = [], tcp = [];
    let formal = 0, informal = 0, turnoutVotes = 0, turnoutPct = 0;
    let statusRaw = '';
    for (const t of tpls) {
      const nm = t.name.toLowerCase();
      if (nm.includes('n2pp') || nm.includes('notional')) { mode = 'skip'; continue; }
      if (nm.includes('2cp') || nm.includes('two-candidate')) { mode = 'tcp'; tcp.length = 0; continue; }
      if (nm.includes('2pp') || nm.includes('two-party')) { mode = 'tcp'; continue; }
      if (nm.includes('candidate')) {
        if (mode === 'skip') continue;
        const cand = {
          partyRaw: t.params.party || '',
          name: cleanWiki(t.params.candidate || ''),
          votes: parseNum(t.params.votes),
          pct: parseNum(t.params.percentage)
        };
        if (cand.name && cand.votes > 0) (mode === 'tcp' ? tcp : fp).push(cand);
      } else if (nm.includes('formal') && !nm.includes('informal')) {
        formal = parseNum(t.params.votes);
      } else if (nm.includes('informal')) {
        informal = parseNum(t.params.votes);
      } else if (nm.includes('turnout')) {
        turnoutVotes = parseNum(t.params.votes);
        turnoutPct = parseNum(t.params.percentage);
      } else if (nm.includes('hold')) {
        const w = mapParty(t.params.winner || '').cardCode;
        statusRaw = w + ' hold';
      } else if (nm.includes('gain')) {
        const w = mapParty(t.params.winner || '').cardCode;
        const l = mapParty(t.params.loser || '').cardCode;
        statusRaw = w + ' gain from ' + l;
      }
    }
    if (fp.length && tcp.length >= 2) {
      divs.push({ region: curState, name: curDivName, aecId, fp, tcp, formal, informal, turnoutVotes, turnoutPct, statusRaw });
    }
    curDivName = null; curBuf = [];
  };

  for (const line of lines) {
    if (stateKey === 'TERR') {
      if (/^==\s*Australian Capital Territory\s*==/i.test(line)) { flush(); curState = 'ACT'; continue; }
      if (/^==\s*Northern Territory\s*==/i.test(line)) { flush(); curState = 'NT'; continue; }
    }
    const hm = (stateKey === 'TERR' ? /^====\s*([^=]+?)\s*====$/ : /^===\s*([^=]+?)\s*===$/).exec(line);
    if (hm) {
      flush();
      const nm = cleanWiki(hm[1]);
      if (!/^(Summary|Results|Statewide|Territory|Analysis|References|Notes|See also)/i.test(nm)) {
        curDivName = nm;
      }
      continue;
    }
    if (curDivName) curBuf.push(line);
  }
  flush();
}

divs.sort((a, b) => a.region.localeCompare(b.region) || a.name.localeCompare(b.name, 'en'));

const r1 = x => Math.round(x * 1000) / 10;
const no = {}, d = {}, bad = [];
data.districts = divs.map(div => {
  const { region, name, aecId, fp, tcp, formal, turnoutVotes, turnoutPct, statusRaw } = div;
  const n = no[region] = (no[region] || 0) + 1;
  fp.sort((a, b) => b.votes - a.votes);
  tcp.sort((a, b) => b.votes - a.votes);

  const fpSum = fp.reduce((s, c) => s + c.votes, 0);
  const valid = formal || fpSum;
  if (formal && Math.abs(fpSum - formal) > 5) bad.push(`${name}: fpSum ${fpSum} ≠ formal ${formal}`);
  const tcpSum = tcp[0].votes + tcp[1].votes;
  if (formal && Math.abs(tcpSum - formal) > 5) bad.push(`${name}: tcpSum ${tcpSum} ≠ formal ${formal}`);

  const w = tcp[0], ru = tcp[1];
  const wm = mapParty(w.partyRaw), rum = mapParty(ru.partyRaw);
  const e = turnoutPct > 0 ? Math.round(turnoutVotes / (turnoutPct / 100)) : turnoutVotes;
  const t = turnoutPct || (e > 0 ? Math.round(turnoutVotes / e * 1e4) / 100 : 0);

  // Order candidate table: winner first (if IRV winner was not #1 on first prefs, still sort by first prefs? No: engine highlights row 0 as .win!)
  // Let's put IRV winner at index 0 if they weren't #1 on 1st prefs, or keep winner #1 so green highlight matches actual winner, and note 2CP result clearly!
  const cands = fp.map(c => {
    const pm = mapParty(c.partyRaw);
    return [c.name, '', pm.key, c.votes, 0, 0];
  });
  const winIdx = cands.findIndex(c => c[0].toLowerCase() === w.name.toLowerCase());
  const cameFromBehind = winIdx > 0;
  if (cameFromBehind) {
    const [winRow] = cands.splice(winIdx, 1);
    cands.unshift(winRow);
  }

  const wTcpPct = r1(w.votes / tcpSum), ruTcpPct = r1(ru.votes / tcpSum);
  const noteTh = `ผลรอบจัดอันดับสุดท้าย (2CP): ${w.name} ${wTcpPct}% (${w.votes.toLocaleString('en-US')}) ชนะ ${ru.name} ${ruTcpPct}% (${ru.votes.toLocaleString('en-US')}) · ตารางด้านบนแสดงคะแนนลำดับแรก (First preferences)` + (cameFromBehind ? ' · ผู้ชนะแซงจากคะแนนลำดับถัดไป' : '');
  const noteEn = `Final two-candidate-preferred (2CP): ${w.name} ${wTcpPct}% (${w.votes.toLocaleString('en-US')}) vs ${ru.name} ${ruTcpPct}% (${ru.votes.toLocaleString('en-US')}). Table above shows first preferences.` + (cameFromBehind ? ' Winner won on preferences.' : '');

  d[region + '|' + n] = { e, t, v: valid, u: aecId ? 'HouseDivisionPage-31496-' + aecId + '.htm' : '', c: cands, n: [noteTh, noteEn] };

  return {
    region, no: n, name, winner: w.name, code: wm.cardCode,
    votes: w.votes, pct: wTcpPct,
    runner: ru.name, runnerCode: rum.cardCode, runnerPct: ruTcpPct,
    lead: w.votes - ru.votes,
    status: statusRaw || (wm.cardCode + ' hold'),
    _bloc: wm.bloc
  };
});

// Audit against au-2025.js standings & regionStats
const tally = ds => ds.reduce((m, x) => (m[x._bloc] = (m[x._bloc] || 0) + 1, m), {});
const same = (label, got, want) => new Set([...Object.keys(got), ...Object.keys(want)]).forEach(k => {
  if ((got[k] || 0) !== (want[k] || 0)) bad.push(`${label} ${k}: ใหม่ ${got[k] || 0} ≠ เดิม ${want[k] || 0}`);
});
same('ทั้งประเทศ', tally(data.districts), Object.fromEntries(data.standings.map(s => [s.code, s.total])));
Object.entries(data.regionStats).forEach(([id, st]) => {
  const ds = data.districts.filter(x => x.region === id);
  if (ds.length !== st.seats) bad.push(`${id}: ${ds.length} เขต ≠ ${st.seats}`);
  same(id, tally(ds), Object.fromEntries(st.mix.map(x => [x.code, x.seats])));
});
// Strip helper _bloc
data.districts.forEach(x => delete x._bloc);

const totalCands = Object.values(d).reduce((s, x) => s + x.c.length, 0);
console.log(`AU: ${data.districts.length} เขต · ${totalCands} ผู้สมัคร · ไม่ตรง ${bad.length}`);
bad.forEach(b => console.log('  ' + b));
if (bad.length && !process.argv.includes('--force')) process.exit(1);

data.distUnitEn = 'divisions';
data.districtNoteTh = 'เปอร์เซ็นต์บนการ์ดเขตเป็นคะแนนรอบสุดท้ายสองคน (2CP/IRV) ส่วนตารางเมื่อกางออกแสดงคะแนนลำดับแรก (First preferences)';
data.districtNoteEn = 'Card percentages show final Two-Candidate-Preferred (2CP) IRV result; expanded table shows first-preference votes.';
data.sourceUrl = 'https://results.aec.gov.au/31496/Website/HouseDefault-31496.htm';
data.sourceLabelTh = 'ผลเลือกตั้งทางการ คณะกรรมการการเลือกตั้งออสเตรเลีย (AEC)';
data.sourceLabelEn = 'Australian Electoral Commission (AEC) 2025 Tally Room';

fs.writeFileSync(DATA, '/* world/data/au-2025.js — ผลเลือกตั้งรัฐบาลกลางออสเตรเลีย 2025 (8 รัฐ/ดินแดน · 150 เขต) รายเขตสร้างจาก build-au-districts.js */\n' +
  "window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['au-2025']=" + JSON.stringify(data) + ';\n');
fs.writeFileSync(CAND, `/* world/data/au-2025-cand.js — ผู้สมัครทุกคนรายเขต เลือกตั้งรัฐบาลกลางออสเตรเลีย 2025 (${data.districts.length} เขต · ${totalCands} คน) โหลดตอนกดกางการ์ดเขตครั้งแรก
   ที่มา: Australian Electoral Commission (AEC) 2025 Tally Room (Event 31496) ผ่านวิกิพีเดียภาษาอังกฤษ
   d["รัฐ|ลำดับ"] = { e: ผู้มีสิทธิโดยประมาณ, t: ผู้มาใช้สิทธิ %, v: บัตรดี (formal), u: หน้าผลเขต AEC, c: [ชื่อ, '', พรรค, คะแนนลำดับแรก, 0, 0], n: [หมายเหตุ 2CP ไทย, อังกฤษ] } */
window.EWORLD_CAND=window.EWORLD_CAND||{};window.EWORLD_CAND['au-2025']={src:'https://results.aec.gov.au/31496/Website/HouseDefault-31496.htm',
page:'https://results.aec.gov.au/31496/Website/',srcTh:'ผลทางการของเขตนี้ กกต. ออสเตรเลีย (AEC)',srcEn:'official AEC Tally Room result for this division',
validTh:'บัตรดี (ลำดับแรก)',validEn:'Formal votes (1st pref.)',
parties:${JSON.stringify(parties)},
d:{
${Object.entries(d).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n')}
}};
`);
console.log('Wrote au-2025.js and au-2025-cand.js!');


