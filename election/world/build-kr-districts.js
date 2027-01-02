/* election/world/build-kr-districts.js — สร้าง data/kr-2024.js และ data/kr-2024-cand.js (เลือกตั้งสภาแห่งชาติเกาหลีใต้ 2024 · 17 จังหวัด/มหานคร · 254 เขต + 46 บัญชีรายชื่อ = 300 ที่นั่ง)
   ใช้: node build-kr-districts.js <โฟลเดอร์ที่มี kr-2024-provinces.json>
   ที่มา: คณะกรรมการการเลือกตั้งเกาหลีใต้ (NEC) ผ่านวิกิพีเดียภาษาเกาหลี */
const fs = require('fs'), path = require('path');
const DATA = path.join(__dirname, 'data/kr-2024.js'), CAND = path.join(__dirname, 'data/kr-2024-cand.js');
const dir = process.argv[2];
if (!dir) { console.error('Usage: node build-kr-districts.js <dir>'); process.exit(1); }

const provs = JSON.parse(fs.readFileSync(path.join(dir, 'kr-2024-provinces.json'), 'utf8'));

const cleanWiki = s => (s || '')
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '')
  .replace(/<ref[^>]*\/>/g, '')
  .replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1')
  .replace(/'''?/g, '')
  .replace(/\s+/g, ' ').trim();

const parseNum = s => +(String(s || '').replace(/[^\d]/g, '')) || 0;
const r1 = x => Math.round(x * 1000) / 10;

// Party mapping (Korean NEC party names)
const PARTY_MAP = {
  '더불어민주당': { code: 'DPK', s: 'DPK (민주당)', color: '#004EA2' },
  '국민의힘':     { code: 'PPP', s: 'PPP (국민의힘)', color: '#E61E2B' },
  '개혁신당':     { code: 'NRP', s: 'Reform (개혁신당)', color: '#FF7210' },
  '새로운미래':   { code: 'NFP', s: 'New Future (새로운미래)', color: '#45BABD' },
  '진보당':       { code: 'PP',  s: 'Progressive (진보당)', color: '#D6001C' },
  '진보당2017':   { code: 'PP',  s: 'Progressive (진보당)', color: '#D6001C' },
  '녹색정의당':   { code: 'GJP', s: 'Green Justice (녹색정의당)', color: '#007C36' },
  '자유통일당':   { code: 'LUP', s: 'Liberty Unif. (자유통일당)', color: '#0958A7' },
  '소나무당':     { code: 'PINE', s: 'Pine Tree (소나무당)', color: '#1E6B52' },
  '기독당':       { code: 'CHP', s: 'Christian (기독당)', color: '#6366F1' },
  '내일로미래로': { code: 'NMF', s: 'Tomorrow (내일로미래로)', color: '#0EA5E9' },
  '우리공화당':   { code: 'ORP', s: 'Our Republican (우리공화당)', color: '#009944' },
  '무소속':       { code: 'IND', s: 'Independent', color: '#94A3B8' }
};

const partyMeta = {
  DPK: { short: 'ประชาธิปไตย (DPK · อี แจ-มยอง)', en: 'Democratic Party (DPK)', color: '#004EA2' },
  PPP: { short: 'พลังประชาชน (PPP · ยุน ซอก-ยอล)', en: 'People Power Party (PPP)', color: '#E61E2B' },
  RKP: { short: 'สร้างชาติใหม่ (Rebuilding Korea · โช กุก)', en: 'Rebuilding Korea Party (RKP)', color: '#0073CF' },
  NRP: { short: 'ปฏิรูปใหม่ (Reform · อี จุน-ซอก)', en: 'Reform Party (NRP)', color: '#FF7210' },
  NFP: { short: 'อนาคตใหม่ (New Future)', en: 'New Future Party (NFP)', color: '#45BABD' },
  PP:  { short: 'ก้าวหน้า (Progressive)', en: 'Progressive Party (PP)', color: '#D6001C' },
  IND: { short: 'อิสระ / พรรคอื่น', en: 'Independent / Others', color: '#94A3B8' }
};

const parties = {};
let minorIdx = 0;
const minorMap = {};
function mapParty(koName) {
  const k = cleanWiki(koName);
  const pm = PARTY_MAP[k];
  if (pm) {
    if (pm.code === 'IND') return { code: 'IND', key: 'IND' };
    if (!parties[pm.code]) parties[pm.code] = { s: pm.s, color: pm.color };
    const cardCode = ['DPK', 'PPP', 'NRP', 'NFP', 'PP'].includes(pm.code) ? pm.code : 'IND';
    return { code: cardCode, key: pm.code };
  }
  if (!minorMap[k]) {
    minorMap[k] = 'P' + (++minorIdx);
    parties[minorMap[k]] = { s: k };
  }
  return { code: 'IND', key: minorMap[k] };
}

function parseTemplateParams(inner) {
  const parts = [];
  let cur = '', d1 = 0, d2 = 0;
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i], nx = inner[i + 1];
    if (ch === '{' && nx === '{') { d1++; cur += '{{'; i++; }
    else if (ch === '}' && nx === '}') { d1--; cur += '}}'; i++; }
    else if (ch === '[' && nx === '[') { d2++; cur += '[['; i++; }
    else if (ch === ']' && nx === ']') { d2--; cur += ']]'; i++; }
    else if (ch === '|' && d1 === 0 && d2 === 0) { parts.push(cur); cur = ''; }
    else cur += ch;
  }
  parts.push(cur);
  const name = parts[0].trim();
  const params = {};
  for (let p = 1; p < parts.length; p++) {
    const eq = parts[p].indexOf('=');
    if (eq > -1) params[parts[p].slice(0, eq).trim()] = parts[p].slice(eq + 1).trim();
  }
  return { name, params };
}

const districts = [];
const candD = {};
const regionStats = {};
const natSmdSeats = {}, natSmdVotes = {};
let natSmdValid = 0, natCast = 0, natElec = 0;
const bad = [];

for (const [regId, pObj] of Object.entries(provs)) {
  const txt = pObj.text;
  // Extract all {{선거결과 시작 ...}} ... {{선거결과 끝}} blocks
  const reBlock = /\{\{선거결과 시작([\s\S]*?)\{\{선거결과 끝\}\}/g;
  let m, regNo = 0;
  const regSeats = {}, regVotes = {};
  let regValid = 0, regCast = 0, regElec = 0;

  while ((m = reBlock.exec(txt)) !== null) {
    const block = '{{선거결과 시작' + m[1] + '{{선거결과 끝}}';
    // Find all top-level {{ ... }} inside block
    const tpls = [];
    let i = 0;
    while (i < block.length) {
      const s = block.indexOf('{{', i);
      if (s < 0) break;
      let depth = 0, j = s;
      while (j < block.length) {
        if (block[j] === '{' && block[j + 1] === '{') { depth++; j += 2; }
        else if (block[j] === '}' && block[j + 1] === '}') { depth--; j += 2; if (depth === 0) break; }
        else j++;
      }
      tpls.push(parseTemplateParams(block.slice(s + 2, j - 2)));
      i = j;
    }

    const startT = tpls.find(t => t.name === '선거결과 시작');
    const sumT = tpls.find(t => t.name === '선거결과 합계');
    const candTs = tpls.filter(t => t.name === '당선 선거결과' || t.name === '선거결과');
    if (!startT || !candTs.length) continue;

    regNo++;
    const rawDist = cleanWiki(startT.params['선거구'] || '');
    // Strip leading province name if repeated
    const distName = rawDist.replace(new RegExp('^' + pObj.ko + '\\s*'), '').trim() || rawDist;
    const e = parseNum(startT.params['유권자']);
    const validReported = sumT ? parseNum(sumT.params['합계']) : 0;
    const invalidVotes = sumT ? parseNum(sumT.params['무효표']) : 0;

    const cands = candTs.map(t => {
      const nm = cleanWiki(t.params['후보'] || '');
      const pt = mapParty(t.params['정당'] || '');
      const votes = parseNum(t.params['득표수']);
      return { name: nm, code: pt.code, key: pt.key, votes, won: t.name === '당선 선거결과' };
    }).sort((a, b) => b.votes - a.votes);

    const validSum = cands.reduce((s, c) => s + c.votes, 0);
    const valid = validSum;
    const cast = valid + invalidVotes;
    const turnout = e > 0 ? Math.round(cast / e * 1e4) / 100 : 0;

    const w = cands[0], ru = cands[1];
    regSeats[w.code] = (regSeats[w.code] || 0) + 1;
    natSmdSeats[w.code] = (natSmdSeats[w.code] || 0) + 1;
    regValid += valid; regCast += cast; regElec += e;
    natSmdValid += valid; natCast += cast; natElec += e;
    for (const c of cands) {
      regVotes[c.code] = (regVotes[c.code] || 0) + c.votes;
      natSmdVotes[c.code] = (natSmdVotes[c.code] || 0) + c.votes;
    }

    const wikiUrl = 'https://ko.wikipedia.org/wiki/' + encodeURIComponent(pObj.title);
    candD[regId + '|' + regNo] = {
      e, t: turnout, v: valid, u: wikiUrl,
      c: cands.map(c => [c.name, '', c.key, c.votes, 0, 0])
    };
    districts.push({
      region: regId, no: regNo, name: distName,
      winner: w.name, code: w.code, votes: w.votes, pct: r1(w.votes / valid),
      runner: ru ? ru.name : '', runnerCode: ru ? ru.code : '', runnerPct: ru ? r1(ru.votes / valid) : null,
      lead: ru ? w.votes - ru.votes : w.votes
    });
  }

  const mix = Object.entries(regSeats).map(([code, seats]) => ({ code, seats })).sort((a, b) => b.seats - a.seats || (regVotes[b.code] || 0) - (regVotes[a.code] || 0));
  const candsArr = Object.entries(regVotes).map(([code, votes]) => ({
    code,
    name: `${partyMeta[code].short}${regSeats[code] ? ' · ' + regSeats[code] + ' ที่นั่ง' : ''}`,
    votes, pct: Math.round(votes / regValid * 1e4) / 100
  })).sort((a, b) => b.votes - a.votes);

  regionStats[regId] = {
    seats: regNo, winner: mix[0].code,
    turnout: regElec > 0 ? Math.round(regCast / regElec * 1e4) / 100 : 0,
    totalVotes: regValid, mix,
    marginPct: Math.round(Math.abs(candsArr[0].pct - (candsArr[1] ? candsArr[1].pct : 0)) * 100) / 100,
    candidates: candsArr.slice(0, 6)
  };
}

// Official 2024 National Assembly final standings (254 SMDs + 46 PR = 300 seats)
// PR seats: DPK/Democratic Alliance 14 (26.69%), PPP/People Future 18 (36.67%), RKP 12 (24.25%), NRP 2 (3.61%)
const WANT_SMD = { DPK: 161, PPP: 90, NRP: 1, NFP: 1, PP: 1 };
for (const [k, v] of Object.entries(WANT_SMD)) {
  if ((natSmdSeats[k] || 0) !== v) bad.push(`SMD ${k}: got ${natSmdSeats[k] || 0} ≠ want ${v}`);
}

const totalCandRows = Object.values(candD).reduce((s, x) => s + x.c.length, 0);
console.log(`KR 2024: ${districts.length}/254 SMDs · ${totalCandRows} candidates · SMD seats:`, natSmdSeats, '· errors:', bad.length);
bad.forEach(b => console.error(' ', b));
if (districts.length !== 254 || bad.length) process.exit(1);

const standings = [
  { code: 'DPK', total: 175, smd: 161, pr: 14, votes: natSmdVotes.DPK, pct: Math.round(natSmdVotes.DPK / natSmdValid * 1e4) / 100 },
  { code: 'PPP', total: 108, smd: 90,  pr: 18, votes: natSmdVotes.PPP, pct: Math.round(natSmdVotes.PPP / natSmdValid * 1e4) / 100 },
  { code: 'RKP', total: 12,  smd: 0,   pr: 12, pct: 24.25 },
  { code: 'NRP', total: 3,   smd: 1,   pr: 2,  votes: natSmdVotes.NRP, pct: Math.round(natSmdVotes.NRP / natSmdValid * 1e4) / 100 },
  { code: 'NFP', total: 1,   smd: 1,   pr: 0,  votes: natSmdVotes.NFP, pct: Math.round(natSmdVotes.NFP / natSmdValid * 1e4) / 100 },
  { code: 'PP',  total: 1,   smd: 1,   pr: 0,  votes: natSmdVotes.PP,  pct: Math.round(natSmdVotes.PP / natSmdValid * 1e4) / 100 }
];

const dataObj = {
  code: 'kr', year: '2024', type: 'parliamentary', metric: 'seats',
  titleTh: 'เลือกตั้งสภาแห่งชาติเกาหลีใต้ 2024', titleEn: '2024 South Korean Legislative Election',
  dateTh: '10 เมษายน 2024 · สภาแห่งชาติชุดที่ 22 (300 ที่นั่ง)', dateEn: '10 April 2024 · 22nd National Assembly (300 seats)',
  systemTh: 'สภาแห่งชาติ 300 ที่นั่ง · 254 เขตเดี่ยว (SMD) + 46 บัญชีรายชื่อ (PR) · เกณฑ์ข้างมาก 151',
  systemEn: 'National Assembly · 300 seats (254 single-member districts + 46 PR · 151 majority)',
  noteTh: 'พรรคประชาธิปไตย (DPK) และพันธมิตรกวาดชัยชนะถล่มทลาย 175 ที่นั่ง (161 เขต + 14 บัญชีรายชื่อ) ผนึกพรรคสร้างชาติใหม่ (RKP) ของโช กุก อีก 12 ที่นั่ง ทำให้ฝ่ายค้านครองเสียงข้างมากเด็ดขาดในสภา ขณะที่พรรคพลังประชาชน (PPP) ของ ปธน. ยุน ซอก-ยอล เหลือ 108 ที่นั่ง',
  noteEn: 'The opposition Democratic Party (DPK) and its alliance won a landslide 175 seats (161 SMDs + 14 PR), joined by Cho Kuk\'s Rebuilding Korea Party (12 PR seats), while President Yoon\'s People Power Party fell to 108 seats.',
  sourceUrl: 'https://info.nec.go.kr/',
  sourceLabelTh: 'ผลเลือกตั้งทางการ คณะกรรมการการเลือกตั้งเกาหลีใต้ (NEC) / วิกิพีเดียเกาหลี',
  sourceLabelEn: 'National Election Commission of Korea (NEC) via Korean Wikipedia',
  mapCredit: 'southkorea-maps (KOSTAT)',
  totalSeats: 300, majority: 151,
  totalVotes: natSmdValid,
  turnout: Math.round(natCast / natElec * 1e4) / 100,
  regionUnitTh: 'จังหวัด/เมือง', regionUnitEn: 'provinces',
  distUnitEn: 'SMDs',
  districtNoteTh: 'แสดงผลคะแนนระบบเขตเดี่ยว (지역구) ครบทั้ง 254 เขตใน 17 จังหวัด/มหานคร (ส่วน 46 ที่นั่งบัญชีรายชื่อคิดจากบัตรปาร์ตี้ลิสต์ระดับประเทศ)',
  districtNoteEn: 'Single-member constituency (SMD) results across all 254 districts in 17 provinces/cities (46 additional seats elected via national PR).',
  partyMeta, standings, regionStats, districts
};

fs.writeFileSync(DATA, '/* world/data/kr-2024.js — ผลเลือกตั้งสภาแห่งชาติเกาหลีใต้ 2024 (17 จังหวัด/มหานคร · 254 เขต + 46 บัญชีรายชื่อ = 300 ที่นั่ง) สร้างจาก build-kr-districts.js */\n' +
  "window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['kr-2024']=" + JSON.stringify(dataObj) + ';\n');
fs.writeFileSync(CAND, `/* world/data/kr-2024-cand.js — ผู้สมัครทุกคนรายเขต เลือกตั้งสภาแห่งชาติเกาหลีใต้ 2024 (${districts.length} เขต · ${totalCandRows} คน) โหลดตอนกดกางการ์ดเขตครั้งแรก
   ที่มา: คณะกรรมการการเลือกตั้งเกาหลีใต้ (NEC) ผ่านวิกิพีเดียภาษาเกาหลี
   d["จังหวัด|ลำดับ"] = { e: ผู้มีสิทธิ, t: ผู้มาใช้สิทธิ %, v: บัตรดี, u: ลิงก์หน้าผลจังหวัด, c: [ชื่อผู้สมัคร, '', พรรค, คะแนน, 0, 0] } */
window.EWORLD_CAND=window.EWORLD_CAND||{};window.EWORLD_CAND['kr-2024']={src:'https://info.nec.go.kr/',
page:'https://ko.wikipedia.org/',srcTh:'ผลเลือกตั้งรายจังหวัด (วิกิพีเดียเกาหลี / NEC)',srcEn:'provincial results (Korean Wikipedia / NEC)',
parties:${JSON.stringify(parties)},
d:{
${Object.entries(candD).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n')}
}};
`);
console.log('Wrote kr-2024.js and kr-2024-cand.js!');

