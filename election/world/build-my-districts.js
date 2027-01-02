/* election/world/build-my-districts.js — ใส่ผลรายเขต 222 เขตของมาเลเซีย (GE15) ลงใน data/my-2022.js และสร้าง data/my-2022-cand.js
   ใช้: node build-my-districts.js <โฟลเดอร์ csv>   ต้องมี consol_ballots.csv, consol_stats.csv, lookup_party.csv
   ที่มา: Malaysian Election Corpus https://github.com/Thevesh/paper-meco-results/tree/main/data (CC0 · doi.org/10.1038/s41597-025-06502-7)
   ⚠ build-asia1.js เขียน my-2022.js ใหม่ทั้งไฟล์ → รันไฟล์นั้นเมื่อไรต้องรันไฟล์นี้ตามทุกครั้ง */
const fs = require('fs'), path = require('path');
const DATA = path.join(__dirname, 'data/my-2022.js'), CAND = path.join(__dirname, 'data/my-2022-cand.js');

function readCsv(file) {
  const t = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  const out = []; let row = [], cell = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const h = t[i];
    if (q) { if (h !== '"') cell += h; else if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; }
    else if (h === '"') q = true;
    else if (h === ',') { row.push(cell); cell = ''; }
    else if (h === '\n') { row.push(cell.replace(/\r$/, '')); out.push(row); row = []; cell = ''; }
    else cell += h;
  }
  if (cell || row.length) { row.push(cell); out.push(row); }
  const head = out.shift();
  return out.filter(r => r.length === head.length).map(r => Object.fromEntries(head.map((k, i) => [k, r[i]])));
}
const dir = process.argv[2];
const federal = f => readCsv(path.join(dir, f)).filter(r => /^P\.\d/.test(r.seat));
const ballots = federal('consol_ballots.csv'), stats = federal('consol_stats.csv');
const partyName = Object.fromEntries(readCsv(path.join(dir, 'lookup_party.csv')).map(p => [p.party_uid, p.party_name_en]));

const REGION = { 'Pulau Pinang': 'Penang', 'Melaka': 'Malacca', 'W.P. Kuala Lumpur': 'Kuala Lumpur', 'W.P. Putrajaya': 'Putrajaya', 'W.P. Labuan': 'Labuan' };
const EXTRA = {
  BN: { short: 'BN (บาริซาน นาซิโอนัล)', en: 'Barisan Nasional (BN)', color: '#1D4ED8' },
  GRS: { short: 'GRS (ซาบาห์)', en: 'Gabungan Rakyat Sabah (GRS)', color: '#38BDF8' },
  WARISAN: { short: 'Warisan (ซาบาห์)', en: 'Heritage Party (Warisan)', color: '#0891B2' },
  KDM: { short: 'KDM (ซาบาห์)', en: 'Social Democratic Harmony Party (KDM)', color: '#A16207' },
  PBM: { short: 'PBM', en: "Parti Bangsa Malaysia (PBM)", color: '#7C3AED' },
  IND: { short: 'อิสระ', en: 'Independent', color: '#94A3B8' },
  GTA: { short: 'GTA (เกอรากัน ตานะห์ ไอร์)', en: 'Gerakan Tanah Air (GTA)', color: '#78716C' }
};
const MAIN = ['PH', 'PN', 'BN', 'GPS', 'GRS'];

const win = {}; new Function('window', fs.readFileSync(DATA, 'utf8'))(win);
const data = win.EWORLD_DATA['my-2022'];
Object.assign(data.partyMeta, EXTRA);

// รหัสขั้วของผู้สมัคร: ขั้ว > พรรคเดี่ยว > อิสระ
const codeOf = r => r.coalition !== 'ALONE' ? r.coalition : r.party === 'BEBAS' ? 'IND' : r.party;
const clean = s => s.replace(/[\s\u00a0\u200b]+/g, ' ').trim();
const parties = {};
const keyOf = r => {
  const c = codeOf(r), meta = data.partyMeta[c];
  if (c === 'IND') return 'IND';   // เอนจินแปลเป็น "อิสระ" เอง
  const inBloc = r.coalition !== 'ALONE', direct = inBloc && r.party === 'BEBAS';   // ลงในนามขั้วโดยตรง ไม่สังกัดพรรค
  const key = inBloc && !direct ? r.party + '/' + r.coalition : c;
  if (!parties[key]) {
    parties[key] = { s: direct ? c : label(r.party) };
    if (inBloc && !direct) parties[key].sub = r.coalition;
    if (!direct) parties[key].full = partyName[r.party_uid];
    if (meta && meta.color) parties[key].color = meta.color;
  }
  return key;
};
// ชื่อพรรคที่เป็นคำ (ไม่ใช่ตัวย่อ) เขียนตัวพิมพ์ปกติ ให้พอดีช่องในตาราง
const WORD = ['BERSATU', 'PEJUANG', 'AMANAH', 'WARISAN', 'GERAKAN', 'PUTRA', 'BERJASA', 'IMAN', 'MUDA', 'SEDAR'];
const label = p => WORD.includes(p) ? p[0] + p.slice(1).toLowerCase() : p;
const r1 = x => Math.round(x * 1000) / 10;
const won = r => /^won/.test(r.result);

const ge15 = ballots.filter(r => r.election === 'GE-15'), st15 = Object.fromEntries(stats.filter(r => r.election === 'GE-15').map(r => [r.seat, r]));
const num = s => +s.slice(2, 5);
const prev = {}; ballots.filter(r => r.election === 'GE-14' && won(r)).forEach(r => { prev[num(r.seat)] = r; });
// ส.ส. เดิม = ผู้ชนะล่าสุดของเขตใดเขตหนึ่งก่อน GE15 (รวมเลือกตั้งซ่อม) · อดีต ส.ส. = เคยชนะก่อนหน้านั้น
const sitting = {}, ever = new Set();
ballots.filter(r => won(r) && r.date < '2022-11-01').sort((a, b) => a.date < b.date ? -1 : 1).forEach(r => {
  ever.add(r.candidate_uid); if (r.date >= '2018-05-09') sitting[num(r.seat)] = r.candidate_uid;
});
const inc = new Set(Object.values(sitting));
const bye = {}; ballots.filter(r => r.election === 'BY-ELECTION' && won(r) && r.date > '2022-12-08').forEach(r => { bye[num(r.seat)] = r; });

const MTH = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const MEN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const day = (d, m) => { const [y, mo, dd] = d.split('-'); return `${+dd} ${m[mo - 1]} ${y}`; };

const seats = {}; ge15.forEach(r => (seats[r.seat] = seats[r.seat] || []).push(r));
const d = {}, bad = [];
data.districts = Object.entries(seats).sort((a, b) => num(a[0]) - num(b[0])).map(([seat, c]) => {
  c.sort((a, b) => a.rank - b.rank || b.votes - a.votes);
  const s = st15[seat], valid = +s.votes_valid, n = num(seat), region = REGION[c[0].state] || c[0].state;
  const sum = c.reduce((t, r) => t + +r.votes, 0), lead = c[0].votes - c[1].votes;
  if (sum !== valid) bad.push(`${seat}: รวมผู้สมัคร ${sum} ≠ บัตรดี ${valid}`);
  if (lead !== +s.majority) bad.push(`${seat}: ส่วนต่าง ${lead} ≠ ${s.majority}`);
  if (!won(c[0]) || c.filter(won).length !== 1) bad.push(seat + ': ผู้ชนะ');
  const x = { e: +s.voters_total, t: Math.round(s.voter_turnout * 100) / 100, v: valid,
    c: c.map(r => [clean(r.name), '', keyOf(r), +r.votes, Math.max(0, +r.age), inc.has(r.candidate_uid) ? 1 : ever.has(r.candidate_uid) ? 2 : 0]) };
  const p = prev[n];
  x.p = [clean(p.name), keyOf(p), +p.votes, Math.round(p.votes_perc * 10) / 10, p.candidate_uid === c[0].candidate_uid ? 1 : 0];
  const note = [[], []];
  if (c[0].date !== '2022-11-19') {
    note[0].push(`เขตนี้ลงคะแนนทีหลัง วันที่ ${day(c[0].date, MTH)}`); note[1].push(`This seat voted later, on ${day(c[0].date, MEN)}`);
  }
  const b = bye[n];
  if (b) {
    const k = keyOf(b), lab = parties[k].s + (parties[k].sub ? `/${parties[k].sub}` : '');
    note[0].push(`เลือกตั้งซ่อม ${day(b.date, MTH)}: ${clean(b.name)} (${lab}) ชนะ ได้ ${(+b.votes_perc).toFixed(1)}%`);
    note[1].push(`By-election ${day(b.date, MEN)}: won by ${clean(b.name)} (${lab}) with ${(+b.votes_perc).toFixed(1)}%`);
  }
  if (note[0].length) x.n = [note[0].join(' · '), note[1].join(' · ')];
  d[region + '|' + n] = x;
  const o = { region, no: n, name: clean(seat), winner: clean(c[0].name), code: codeOf(c[0]), votes: +c[0].votes, pct: r1(c[0].votes / valid),
    runner: clean(c[1].name), runnerCode: codeOf(c[1]), runnerPct: r1(c[1].votes / valid), lead };
  if (c[0].coalition !== 'ALONE' && c[0].party !== 'BEBAS') o.party = label(c[0].party);
  return o;
});

/* ตรวจกับที่นั่งเดิมในเว็บ (ไฟล์เดิมรวม GRS ไว้ใน BN) */
const tally = (ds, f) => ds.reduce((m, x) => { const k = f(x.code); m[k] = (m[k] || 0) + 1; return m; }, {});
const same = (label, got, want) => new Set([...Object.keys(got), ...Object.keys(want)]).forEach(k => {
  if ((got[k] || 0) !== (want[k] || 0)) bad.push(`${label} ${k}: ชุดใหม่ ${got[k] || 0} · ไฟล์เดิม ${want[k] || 0}`);
});
const old = c => c === 'GRS' ? 'BN' : MAIN.includes(c) ? c : 'OTH', now = c => MAIN.includes(c) ? c : 'OTH';
const fold = l => l.reduce((m, [c, n]) => { m[old(c)] = (m[old(c)] || 0) + n; return m; }, {});
same('ทั้งประเทศ', tally(data.districts, old), fold(data.standings.map(s => [s.code, s.total])));
Object.entries(data.regionStats).forEach(([id, st]) => {
  const ds = data.districts.filter(x => x.region === id);
  if (ds.length !== st.seats) bad.push(`${id}: ${ds.length} เขต ≠ ${st.seats}`);
  same(id, tally(ds, old), fold(st.mix.map(x => [x.code, x.seats])));
});
console.log(`${data.districts.length} เขต · ${ge15.length} ผู้สมัคร · ไม่ตรง ${bad.length}`); bad.forEach(b => console.log('  ' + b));
if (bad.length && !process.argv.includes('--force')) process.exit(1);

/* ยอดประเทศและรายรัฐจากชุดเดียวกัน แยก GRS ออกจาก BN */
const votes = {}; let all = 0;
ge15.forEach(r => { const k = now(codeOf(r)); votes[k] = (votes[k] || 0) + +r.votes; all += +r.votes; });
const rank = t => Object.entries(t).sort((a, b) => (a[0] === 'OTH') - (b[0] === 'OTH') || b[1] - a[1]);
data.standings = rank(tally(data.districts, now)).map(([code, total]) => ({ code, total, pct: r1(votes[code] / all) }));
Object.entries(data.regionStats).forEach(([id, st]) => {
  const mix = rank(tally(data.districts.filter(x => x.region === id), now));
  if (!mix.some(([c, n]) => c === st.winner && n === mix[0][1])) throw new Error(id + ': ขั้วนำเปลี่ยน');
  mix.sort((a, b) => (b[0] === st.winner) - (a[0] === st.winner));
  st.mix = mix.map(([code, n]) => ({ code, seats: n }));
  st.candidates = mix.map(([code, n]) => ({ code, name: `${data.partyMeta[code].en} · ${n} ที่นั่ง`, pct: r1(n / st.seats) }));
});
const S = Object.values(st15), tot = k => S.reduce((t, r) => t + +r[k], 0);
data.turnout = Math.round(tot('ballots_issued') / tot('voters_total') * 1e4) / 100;
data.distUnitEn = 'seats';
data.sourceUrl = 'https://electiondata.my/elections/mys/GE-15/';
data.sourceLabelTh = 'ElectionData.MY (Malaysian Election Corpus)'; data.sourceLabelEn = data.sourceLabelTh;
console.log(JSON.stringify(data.standings), data.turnout, 'เลือกตั้งซ่อม', Object.keys(bye).length);

fs.writeFileSync(DATA, '/* world/data/my-2022.js — ผลเลือกตั้งทั่วไปมาเลเซีย 2022 (GE15 · 222 เขต) รายเขตสร้างจาก build-my-districts.js */\n' +
  "window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['my-2022']=" + JSON.stringify(data) + ';\n');
fs.writeFileSync(CAND, `/* world/data/my-2022-cand.js — ผู้สมัครทุกคนรายเขต เลือกตั้งทั่วไปมาเลเซีย 2022 (222 เขต · ${ge15.length} คน) โหลดตอนกดกางการ์ดเขตครั้งแรก
   ที่มา: Malaysian Election Corpus (MECo) https://electiondata.my · CC0 · doi.org/10.1038/s41597-025-06502-7
   d["รัฐ|เลขเขต"] = { e: ผู้มีสิทธิ, t: อัตราใช้สิทธิ %, v: บัตรดี, c: [ชื่อ, '', พรรค/ขั้ว, คะแนน, อายุ (0 = ไม่ทราบ), 0 หน้าใหม่ / 1 ส.ส. เดิม / 2 อดีต ส.ส.],
   p: ผู้ชนะปี 2018 [ชื่อ, พรรค/ขั้ว, คะแนน, %, 1 = คนเดียวกับปี 2022], n: [หมายเหตุไทย, อังกฤษ] } */
window.EWORLD_CAND=window.EWORLD_CAND||{};window.EWORLD_CAND['my-2022']={src:'https://electiondata.my/elections/mys/GE-15/',
page:'https://electiondata.my/elections/mys/GE-15/',srcTh:'ElectionData.MY ชุดข้อมูลวิจัยผลเลือกตั้งมาเลเซีย',srcEn:'ElectionData.MY, Malaysian Election Corpus',
showNew:1,prevYear:'2018',
parties:${JSON.stringify(parties)},
d:{
${Object.entries(d).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n')}
}};
`);
