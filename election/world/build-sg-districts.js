/* election/world/build-sg-districts.js — ใส่ผลรายเขต 33 เขต (18 GRC + 15 SMC = 97 ที่นั่ง) ของสิงคโปร์ (GE2025) ลงใน data/sg-2025.js และสร้าง data/sg-2025-cand.js
   ใช้: node build-sg-districts.js <โฟลเดอร์ json วิกิพีเดียที่มี sg-2025-wiki.json และ sg-divisions.json>
   ที่มา: Elections Department Singapore (ELD) / Singapore Government Gazette ผ่านวิกิพีเดียภาษาอังกฤษ
   ⚠ build-batch15.js เขียน sg-2025.js ใหม่ทั้งไฟล์ → รันไฟล์นั้นเมื่อไรต้องรันไฟล์นี้ตามทุกครั้ง */
const fs = require('fs'), path = require('path');
const DATA = path.join(__dirname, 'data/sg-2025.js'), CAND = path.join(__dirname, 'data/sg-2025-cand.js');
const dir = process.argv[2];
if (!dir) { console.error('Usage: node build-sg-districts.js <dir>'); process.exit(1); }

const cleanWiki = s => (s || '')
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '')
  .replace(/<ref[^>]*\/>/g, '')
  .replace(/\{\{small\|[^}]*\}\}/gi, '')
  .replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1')
  .replace(/'''?/g, '')
  .replace(/&nbsp;/g, ' ')
  .replace(/\s+/g, ' ').trim();

const normStr = s => cleanWiki(s).toLowerCase().replace(/[–—-]/g, ' ').replace(/\s+/g, ' ').trim();
const parseIntSafe = s => +(String(s || '').replace(/[^\d]/g, '')) || 0;

// Exact same 33-constituency → 5 URA Region mapping as build-batch15.js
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

// 1) Parse exact 2025 registered electorate per constituency from sg-divisions.json
const elecMap = {};
const divWiki = Object.values(JSON.parse(fs.readFileSync(path.join(dir, 'sg-divisions.json'), 'utf8')).query.pages)[0].revisions[0].slots.main['*'];
const curMapStart = divWiki.indexOf('==Current electoral map (2025');
const curMapTxt = divWiki.slice(curMapStart);
for (const blk of curMapTxt.split(/\n\|-/)) {
  const dm = blk.match(/\[\[([^\]|]*(?:Group Representation Constituency|Single Member Constituency|GRC|SMC)[^\]|]*)(?:\|([^\]]+))?\]\]/i);
  if (!dm) continue;
  const rawName = dm[1].replace(/Group Representation Constituency/i, 'GRC').replace(/Single Member Constituency/i, 'SMC').trim();
  const key = normStr(rawName);
  if (!DIV_TO_REG[key]) continue;
  const nums = [...blk.matchAll(/\|\|?\s*([\d,]{4,7})\s*(?:\n|\|\|)/g)].map(m => parseIntSafe(m[1])).filter(n => n > 5000);
  if (nums.length) elecMap[key] = nums[0];
}

// 2) Parse full constituency results & candidate slates from sg-2025-wiki.json
const sgW = Object.values(JSON.parse(fs.readFileSync(path.join(dir, 'sg-2025-wiki.json'), 'utf8')).query.pages)[0].revisions[0].slots.main['*'];
const tStart = sgW.indexOf('{| class="wikitable sortable"');
const tEnd = sgW.indexOf('\n|}', tStart);
const tbl = sgW.slice(tStart, tEnd);

const PARTY_RULES = [
  [/People's Action Party/i, 'PAP', 'PAP', '#2563EB', 'PAP'],
  [/Workers' Party/i, 'WP', 'WP', '#DC2626', 'WP'],
  [/Progress Singapore Party/i, 'PSP', 'PSP', '#F97316', 'PSP'],
  [/Red Dot United/i, 'RDU', 'RDU', '#E11D48', 'RDU'],
  [/Singapore Democratic Party/i, 'SDP', 'SDP', '#7C3AED', 'SDP'],
  [/People's Alliance for Reform/i, 'PAR', 'PAR', '#0D9488', 'PAR'],
  [/Singapore Democratic Alliance/i, 'SDA', 'SDA', '#65A30D', 'OTH'],
  [/Singapore People's Party/i, 'SPP', 'SPP', '#9333EA', 'OTH'],
  [/Singapore United Party/i, 'SUP', 'SUP', '#A57F4E', 'OTH'],
  [/People's Power Party/i, 'PPP', 'PPP', '#B91C1C', 'OTH'],
  [/National Solidarity Party/i, 'NSP', 'NSP', '#EA580C', 'OTH'],
  [/Independent/i, 'IND', 'Independent', '#94A3B8', 'OTH']
];

const win = {}; new Function('window', fs.readFileSync(DATA, 'utf8'))(win);
const data = win.EWORLD_DATA['sg-2025'];
const parties = {};
function mapParty(raw) {
  const t = cleanWiki(raw);
  for (const [re, key, s, color, bloc] of PARTY_RULES) {
    if (re.test(t)) {
      if (key !== 'IND' && !parties[key]) parties[key] = { s, color };
      return { key, bloc };
    }
  }
  throw new Error('Unknown SG party: ' + t);
}

function parseCandNames(rawCell) {
  return rawCell
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '')
    .split(/<br\s*\/?>/i)
    .map(s => cleanWiki(s))
    .filter(Boolean);
}

const divs = [];
let cur = null;
const flush = () => { if (cur) { divs.push(cur); cur = null; } };

for (const blk of tbl.split(/\n\|-/)) {
  if (/!\s*Division|!\s*colspan="12"/i.test(blk)) continue;
  const dm = blk.match(/\[\[([^\]|]*(?:Group Representation Constituency|Single Member Constituency|GRC|SMC)[^\]|]*)(?:\|([^\]]+))?\]\]/i);
  if (dm && /rowspan=|Uncontested|Walkover/i.test(blk)) {
    flush();
    const name = (dm[2] || dm[1]).replace(/Group Representation Constituency/i, 'GRC').replace(/Single Member Constituency/i, 'SMC').trim();
    const gazM = /https:\/\/assets\.egazette\.gov\.sg\/[^\s|}<]+/i.exec(blk);
    const lines = blk.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    const seatCell = cleanWiki((lines[1] || '').replace(/^\|[^|]*\|/, '').replace(/^\|/, ''));
    const seats = parseIntSafe(seatCell) || 1;
    const walkover = /Uncontested|Walkover/i.test(blk);
    let cast = 0, rejected = 0;
    if (!walkover) {
      cast = parseIntSafe((lines[2] || '').replace(/^\|[^|]*\|/, '').replace(/^\|/, ''));
      rejected = parseIntSafe((lines[3] || '').replace(/^\|[^|]*\|/, '').replace(/^\|/, ''));
    }
    cur = { name, key: normStr(name), seats, walkover, cast, rejected, gazUrl: gazM ? gazM[0] : '', slates: [] };
  }
  if (cur) {
    const rawLines = blk.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    const bgIdx = rawLines.findIndex(l => /^\|\s*bgcolor=/i.test(l));
    if (bgIdx >= 0 && rawLines[bgIdx + 1]) {
      const partyLine = rawLines[bgIdx + 1].slice(1);
      const candLine = (rawLines[bgIdx + 2] || '').replace(/^\|\|?/, '');
      const voteLine = (rawLines[bgIdx + 3] || '').replace(/^\|\|?/, '');
      const pTxt = cleanWiki(partyLine.split('||')[0]);
      const names = parseCandNames(candLine.split('||')[0]);
      const votes = cur.walkover ? 0 : parseIntSafe(voteLine.split('||')[0]);
      if (pTxt && (cur.walkover || votes > 0)) {
        cur.slates.push({ ...mapParty(pTxt), names, votes });
      }
    }
  }
}
flush();

divs.sort((a, b) => {
  const ra = DIV_TO_REG[a.key] || '', rb = DIV_TO_REG[b.key] || '';
  return ra.localeCompare(rb) || a.name.localeCompare(b.name, 'en');
});

const r1 = x => Math.round(x * 1000) / 10;
const no = {}, d = {}, bad = [];
const regSeats = {}, regVotes = {};

data.districts = divs.map(div => {
  const region = DIV_TO_REG[div.key];
  if (!region) { bad.push('Unmapped region: ' + div.name); return null; }
  const n = no[region] = (no[region] || 0) + 1;
  div.slates.sort((a, b) => b.votes - a.votes);
  const w = div.slates[0], ru = div.slates[1];

  regSeats[region] = regSeats[region] || {};
  regSeats[region][w.bloc] = (regSeats[region][w.bloc] || 0) + div.seats;
  regVotes[region] = regVotes[region] || {};

  const e = elecMap[div.key] || (div.walkover ? 131493 : Math.round(div.cast / 0.9283));
  const seatTagTh = div.seats > 1 ? `เขตทีม ${div.seats} ที่นั่ง (GRC)` : 'เขตเดี่ยว 1 ที่นั่ง (SMC)';
  const seatTagEn = div.seats > 1 ? `${div.seats}-seat GRC` : '1-seat SMC';

  if (div.walkover) {
    const teamStr = w.names.join(', ');
    d[region + '|' + n] = {
      e, t: 0, v: 0, un: 1, u: div.gazUrl, c: [],
      n: [
        `${seatTagTh} · ชนะโดยไม่มีคู่แข่ง (Walkover · ผู้มีสิทธิ ${e.toLocaleString('en-US')} คน) · ทีม ส.ส. PAP: ${teamStr}`,
        `${seatTagEn} · Uncontested walkover (${e.toLocaleString('en-US')} registered electors) · PAP MPs: ${teamStr}`
      ]
    };
    return {
      region, no: n, name: `${div.name} (${div.seats})`,
      winner: w.names[0] + (w.names.length > 1 ? ` +${w.names.length - 1}` : ''),
      code: w.bloc, un: 1, status: w.bloc + ' hold'
    };
  }

  const valid = div.slates.reduce((s, x) => s + x.votes, 0);
  if (!elecMap[div.key]) bad.push(`${div.name}: missing electorate`);
  for (const s of div.slates) regVotes[region][s.bloc] = (regVotes[region][s.bloc] || 0) + s.votes;

  const t = e > 0 ? Math.round((valid + div.rejected) / e * 1e4) / 100 : 0;
  const cands = div.slates.map(s => [s.names.join(', '), '', s.key, s.votes, 0, 0]);
  const noteTh = `${seatTagTh} · บัตรเสีย ${div.rejected.toLocaleString('en-US')} ใบ`;
  const noteEn = `${seatTagEn} · ${div.rejected.toLocaleString('en-US')} rejected ballots`;

  d[region + '|' + n] = { e, t, v: valid, u: div.gazUrl, c: cands, n: [noteTh, noteEn] };
  return {
    region, no: n, name: div.seats > 1 ? `${div.name} (${div.seats})` : div.name,
    winner: w.names[0] + (w.names.length > 1 ? ` +${w.names.length - 1}` : ''),
    code: w.bloc, votes: w.votes, pct: r1(w.votes / valid),
    runner: ru ? ru.names[0] + (ru.names.length > 1 ? ` +${ru.names.length - 1}` : '') : '',
    runnerCode: ru ? ru.bloc : '', runnerPct: ru ? r1(ru.votes / valid) : null,
    lead: ru ? w.votes - ru.votes : w.votes
  };
}).filter(Boolean);

// Audit seats & votes against sg-2025.js
const same = (label, got, want) => new Set([...Object.keys(got), ...Object.keys(want)]).forEach(k => {
  if ((got[k] || 0) !== (want[k] || 0)) bad.push(`${label} ${k}: ใหม่ ${got[k] || 0} ≠ เดิม ${want[k] || 0}`);
});
const totSeats = {};
Object.values(regSeats).forEach(m => Object.entries(m).forEach(([k, v]) => totSeats[k] = (totSeats[k] || 0) + v));
same('ทั้งประเทศ (ที่นั่ง)', totSeats, Object.fromEntries(data.standings.filter(s => s.total > 0).map(s => [s.code, s.total])));
Object.entries(data.regionStats).forEach(([id, st]) => {
  same(id + ' (ที่นั่ง)', regSeats[id] || {}, Object.fromEntries(st.mix.map(x => [x.code, x.seats])));
});

const totalSlates = Object.values(d).reduce((s, x) => s + x.c.length, 0);
const mappedElec = Object.keys(elecMap).length;
console.log(`SG: ${data.districts.length}/33 เขต · ${totalSlates} ทีม/ผู้สมัคร · Electorate พบ ${mappedElec}/33 · ไม่ตรง ${bad.length}`);
bad.forEach(b => console.log('  ' + b));
if (bad.length && !process.argv.includes('--force')) process.exit(1);

data.distUnitEn = 'constituencies';
data.districtNoteTh = 'ตัวเลขในวงเล็บท้ายชื่อเขต GRC คือจำนวน ส.ส. แบบทีม (4–5 ที่นั่ง) · กางออกเพื่อดูรายชื่อสมาชิกทั้งทีมและคู่แข่งทุกพรรค';
data.districtNoteEn = 'Numbers in parentheses after GRC names indicate multi-member team size (4–5 seats). Expand to view full team slates.';
data.sourceUrl = 'https://www.eld.gov.sg/elections_past_parliamentary.html';
data.sourceLabelTh = 'ผลเลือกตั้งทางการ กรมการเลือกตั้งสิงคโปร์ (ELD) / ราชกิจจานุเบกษาสิงคโปร์';
data.sourceLabelEn = 'Elections Department Singapore (ELD) / Singapore Government Gazette';

fs.writeFileSync(DATA, '/* world/data/sg-2025.js — ผลเลือกตั้งทั่วไปสิงคโปร์ 2025 (5 ภูมิภาค · 33 เขต · 97 ที่นั่ง) รายเขตสร้างจาก build-sg-districts.js */\n' +
  "window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['sg-2025']=" + JSON.stringify(data) + ';\n');
fs.writeFileSync(CAND, `/* world/data/sg-2025-cand.js — ผู้สมัคร/ทีมทุกคนรายเขต เลือกตั้งทั่วไปสิงคโปร์ 2025 (${data.districts.length} เขต · ${totalSlates} ทีม/ผู้สมัคร) โหลดตอนกดกางการ์ดเขตครั้งแรก
   ที่มา: Elections Department Singapore (ELD) & Singapore Government Gazette ผ่านวิกิพีเดียภาษาอังกฤษ
   d["ภูมิภาค|ลำดับ"] = { e: ผู้มีสิทธิเลือกตั้ง, t: ผู้มาใช้สิทธิ %, v: บัตรดี, u: ลิงก์ประกาศราชกิจจานุเบกษาสิงคโปร์, c: [รายชื่อทีม/ผู้สมัคร, '', พรรค, คะแนน, 0, 0] } */
window.EWORLD_CAND=window.EWORLD_CAND||{};window.EWORLD_CAND['sg-2025']={src:'https://www.eld.gov.sg/elections_past_parliamentary.html',
page:'https://www.eld.gov.sg/',srcTh:'ประกาศราชกิจจานุเบกษาสิงคโปร์ (เขตนี้)',srcEn:'Singapore Government Gazette notice (this division)',
parties:${JSON.stringify(parties)},
d:{
${Object.entries(d).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n')}
}};
`);
console.log('Wrote sg-2025.js and sg-2025-cand.js!');
require('./fix-data.js').run(['sg-2025']);   // 3 เขตต้องใช้ผลสุดท้ายของ ELD ที่รวมบัตรจากต่างประเทศแล้ว

