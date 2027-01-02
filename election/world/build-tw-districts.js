/* election/world/build-tw-districts.js — สร้าง data/tw-2024l.js และ data/tw-2024l-cand.js (เลือกตั้งสภาไต้หวัน Legislative Yuan 2024 · 22 เมือง/เทศมณฑล · 73 เขตเดี่ยว + 6 ชนเผ่า + 34 บัญชีรายชื่อ = 113 ที่นั่ง)
   ใช้: node build-tw-districts.js <โฟลเดอร์ที่มี tw-2024-leg-zh.json>
   ที่มา: คณะกรรมการการเลือกตั้งกลางไต้หวัน (CEC) ผ่านวิกิพีเดียภาษาจีน */
const fs = require('fs'), path = require('path');
const DATA = path.join(__dirname, 'data/tw-2024l.js'), CAND = path.join(__dirname, 'data/tw-2024l-cand.js');
const dir = process.argv[2];
if (!dir) { console.error('Usage: node build-tw-districts.js <dir>'); process.exit(1); }

const twWiki = Object.values(JSON.parse(fs.readFileSync(path.join(dir, 'tw-2024-leg-zh.json'), 'utf8')).query.pages)[0].revisions[0].slots.main['*'];

// Exact 22 cities/counties mapping to geo/tw.js region IDs
const CITY_MAP = {
  '臺北市': 'Taipei City', '台北市': 'Taipei City',
  '新北市': 'New Taipei City',
  '基隆市': 'Keelung City',
  '桃園市': 'Taoyuan City',
  '新竹市': 'Hsinchu City',
  '新竹縣': 'Hsinchu County',
  '苗栗縣': 'Miaoli County',
  '臺中市': 'Taichung City', '台中市': 'Taichung City',
  '彰化縣': 'Changhua County',
  '南投縣': 'Nantou County',
  '雲林縣': 'Yunlin County',
  '嘉義市': 'Chiayi City',
  '嘉義縣': 'Chiayi County',
  '臺南市': 'Tainan City', '台南市': 'Tainan City',
  '高雄市': 'Kaohsiung City',
  '屏東縣': 'Pingtung County',
  '宜蘭縣': 'Yilan County',
  '花蓮縣': 'Hualien County',
  '臺東縣': 'Taitung County', '台東縣': 'Taitung County',
  '澎湖縣': 'Penghu County',
  '金門縣': 'Kinmen County',
  '連江縣': 'Lienchiang County'
};

const cleanWiki = s => (s || '')
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '')
  .replace(/<ref[^>]*\/>/g, '')
  .replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1')
  .replace(/'''?/g, '')
  .replace(/\s+/g, ' ').trim();

const parseNum = s => +(String(s || '').replace(/[^\d]/g, '')) || 0;
const r1 = x => Math.round(x * 1000) / 10;

// Party template / text → code
const PARTY_RULES = [
  [/\{\{DPP\}\}|民主進步黨/i, 'DPP', 'DPP (民進黨)', '#1B9431', 'DPP'],
  [/\{\{KMT\}\}|中國國民黨/i, 'KMT', 'KMT (國民黨)', '#000095', 'KMT'],
  [/\{\{TPP\}\}|台灣民眾黨|臺灣民眾黨/i, 'TPP', 'TPP (民眾黨)', '#28C8C8', 'TPP'],
  [/\{\{NPP\}\}|時代力量/i, 'NPP', 'NPP (時代力量)', '#F9BE01', 'IND'],
  [/\{\{TSP\}\}|台灣基進|臺灣基進/i, 'TSP', 'TSP (台灣基進)', '#A73F24', 'IND'],
  [/\{\{GP\}\}|\{\{GPT\}\}|台灣綠黨|綠黨/i, 'GP', 'Green (綠黨)', '#16A34A', 'IND'],
  [/\{\{SDP\}\}|社會民主黨/i, 'SDP', 'SDP (社民黨)', '#E11D48', 'IND'],
  [/\{\{NP\}\}|新黨/i, 'NP', 'New Party (新黨)', '#FACC15', 'IND'],
  [/\{\{PFP\}\}|親民黨/i, 'PFP', 'PFP (親民黨)', '#F97316', 'IND'],
  [/\{\{TSU\}\}|台灣團結聯盟/i, 'TSU', 'TSU (台聯)', '#B45309', 'IND'],
  [/\{\{OM\}\}|小民參政歐巴桑聯盟/i, 'OM', 'Obāsan (歐巴桑聯盟)', '#EC4899', 'IND'],
  [/\{\{TWP\}\}|勞動黨/i, 'LAB', 'Labor (勞動黨)', '#DC2626', 'IND'],
  [/\{\{CUPP\}\}|中華統一促進黨/i, 'CUPP', 'CUPP (統促黨)', '#1E3A8A', 'IND'],
  [/\{\{Nonp\}\}|無黨籍/i, 'IND', 'Independent', '#94A3B8', 'IND']
];

const partyMeta = {
  KMT: { short: 'ก๊กมินตั๋ง (KMT)', en: 'Kuomintang (KMT)', color: '#000095' },
  DPP: { short: 'ประชาธิปไตยก้าวหน้า (DPP)', en: 'Democratic Progressive Party (DPP)', color: '#1B9431' },
  TPP: { short: 'ประชาชนไต้หวัน (TPP)', en: 'Taiwan People\'s Party (TPP)', color: '#28C8C8' },
  IND: { short: 'อิสระ / พรรคอื่น', en: 'Independent / Others', color: '#94A3B8' }
};

const parties = {};
let minorIdx = 0;
const minorMap = {};
function mapParty(raw) {
  for (const [re, key, s, color, cardCode] of PARTY_RULES) {
    if (re.test(raw)) {
      if (key === 'IND') return { code: 'IND', key: 'IND' };
      if (!parties[key]) parties[key] = { s, color };
      return { code: cardCode, key };
    }
  }
  // Clean template {{XYZ}} or text
  const label = cleanWiki(raw).replace(/\{\{([^|}]+)(?:\|[^}]*)?\}\}/g, '$1').trim() || 'Other';
  if (!minorMap[label]) {
    minorMap[label] = 'P' + (++minorIdx);
    parties[minorMap[label]] = { s: label };
  }
  return { code: 'IND', key: minorMap[label] };
}

// Parse sections before 原住民 (Indigenous)
const indigIdx = twWiki.indexOf('== 平地原住民');
const body = indigIdx > 0 ? twWiki.slice(0, indigIdx) : twWiki;

const districts = [];
const candD = {};
const regAgg = {};
const natSmdSeats = {}, natSmdVotes = {};
let natSmdValid = 0, natCast = 0, natElec = 0;
const bad = [];

// Split by === <City>...選舉區 ===
const secRe = /===+\s*([^=\n]+?選舉區)\s*===+([\s\S]*?)(?=\n===+|\n==\s|$)/g;
let m;
const regNo = {};

while ((m = secRe.exec(body)) !== null) {
  const distTitle = cleanWiki(m[1]);
  const content = m[2];
  // Match city prefix (first 3 chars)
  const cityPrefix = Object.keys(CITY_MAP).find(k => distTitle.startsWith(k));
  if (!cityPrefix) {
    if (/原住民/.test(distTitle)) continue;
    bad.push('Unmapped city: ' + distTitle);
    continue;
  }
  const region = CITY_MAP[cityPrefix];
  const no = regNo[region] = (regNo[region] || 0) + 1;

  const elecM = /選舉人數[：:]\s*([\d,]+)/.exec(content);
  const castM = /投票數（投票率）[：:]\s*([\d,]+)（([\d.]+)%）/.exec(content);
  const validM = /有效票（比率）[：:]\s*([\d,]+)/.exec(content);
  const e = elecM ? parseNum(elecM[1]) : 0;
  const cast = castM ? parseNum(castM[1]) : 0;
  const turnout = castM ? +castM[2] : 0;
  const validReported = validM ? parseNum(validM[1]) : 0;

  const tblStart = content.indexOf('{|');
  const tblEnd = content.indexOf('\n|}', tblStart);
  if (tblStart < 0 || tblEnd < 0) { bad.push('No table: ' + distTitle); continue; }
  const tbl = content.slice(tblStart, tblEnd);

  const cands = [];
  for (const rowBlk of tbl.split(/\n\|-/)) {
    if (/!\s*號次|!\s*scope=/i.test(rowBlk)) continue;
    const cells = rowBlk.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (cells.length < 5) continue;
    const stripAttr = s => s.replace(/^\|(?:[^|]*\|)?/, '').trim();
    const nm = cleanWiki(stripAttr(cells[1]));
    const ptRaw = stripAttr(cells[3]);
    const votes = parseNum(stripAttr(cells[4]));
    if (!nm || !votes) continue;
    const pt = mapParty(ptRaw);
    cands.push({ name: nm, code: pt.code, key: pt.key, votes });
  }
  cands.sort((a, b) => b.votes - a.votes);
  if (!cands.length) { bad.push('No cands: ' + distTitle); continue; }

  const validSum = cands.reduce((s, c) => s + c.votes, 0);
  const valid = validSum;
  const t = turnout || (e > 0 ? Math.round(cast / e * 1e4) / 100 : 0);

  const w = cands[0], ru = cands[1];
  const agg = regAgg[region] = regAgg[region] || { seats: {}, votes: {}, valid: 0, cast: 0, elec: 0 };
  agg.seats[w.code] = (agg.seats[w.code] || 0) + 1;
  agg.valid += valid; agg.cast += cast; agg.elec += e;
  natSmdSeats[w.code] = (natSmdSeats[w.code] || 0) + 1;
  natSmdValid += valid; natCast += cast; natElec += e;
  for (const c of cands) {
    agg.votes[c.code] = (agg.votes[c.code] || 0) + c.votes;
    natSmdVotes[c.code] = (natSmdVotes[c.code] || 0) + c.votes;
  }

  candD[region + '|' + no] = {
    e, t, v: valid,
    u: 'https://zh.wikipedia.org/wiki/' + encodeURIComponent('2024年中華民國立法委員選舉區域暨原住民選舉區投票結果列表') + '#' + encodeURIComponent(distTitle),
    c: cands.map(c => [c.name, '', c.key, c.votes, 0, 0])
  };
  districts.push({
    region, no, name: distTitle,
    winner: w.name, code: w.code, votes: w.votes, pct: r1(w.votes / valid),
    runner: ru ? ru.name : '', runnerCode: ru ? ru.code : '', runnerPct: ru ? r1(ru.votes / valid) : null,
    lead: ru ? w.votes - ru.votes : w.votes
  });
}

// Audit official 2024 CEC 73 SMDs: DPP 36, KMT 36, IND 1 (苗栗一 陳超明, 金門 陳玉珍=KMT -> wait: 陳超明=IND, 高金素梅=IND indigenous)
const WANT_SMD = { DPP: 36, KMT: 36, IND: 1 };
for (const [k, v] of Object.entries(WANT_SMD)) {
  if ((natSmdSeats[k] || 0) !== v) bad.push(`SMD ${k}: got ${natSmdSeats[k] || 0} ≠ want ${v}`);
}

const regionStats = {};
for (const [region, agg] of Object.entries(regAgg)) {
  const mix = Object.entries(agg.seats).map(([code, seats]) => ({ code, seats })).sort((a, b) => b.seats - a.seats || (agg.votes[b.code] || 0) - (agg.votes[a.code] || 0));
  const totS = mix.reduce((s, x) => s + x.seats, 0);
  const candsArr = Object.entries(agg.votes).map(([code, votes]) => ({
    code,
    name: `${partyMeta[code].short}${agg.seats[code] ? ' · ' + agg.seats[code] + ' ที่นั่ง' : ''}`,
    votes, pct: Math.round(votes / agg.valid * 1e4) / 100
  })).sort((a, b) => b.votes - a.votes);
  regionStats[region] = {
    seats: totS, winner: mix[0].code,
    turnout: agg.elec > 0 ? Math.round(agg.cast / agg.elec * 1e4) / 100 : 0,
    totalVotes: agg.valid, mix,
    marginPct: Math.round(Math.abs(candsArr[0].pct - (candsArr[1] ? candsArr[1].pct : 0)) * 100) / 100,
    candidates: candsArr.slice(0, 6)
  };
}

const totalCandRows = Object.values(candD).reduce((s, x) => s + x.c.length, 0);
console.log(`TW 2024 Leg: ${districts.length}/73 SMDs in ${Object.keys(regionStats).length}/22 regions · ${totalCandRows} candidates · SMD seats:`, natSmdSeats, '· errors:', bad.length);
bad.forEach(b => console.error(' ', b));
if (districts.length !== 73 || Object.keys(regionStats).length !== 22 || bad.length) process.exit(1);

// Official 113-seat standings: KMT 52 (36 SMD + 3 Indig + 13 PR), DPP 51 (36 SMD + 2 Indig + 13 PR), TPP 8 (8 PR), IND 2 (1 SMD + 1 Indig)
const standings = [
  { code: 'KMT', total: 52, smd: 36, pr: 16, votes: natSmdVotes.KMT, pct: Math.round(natSmdVotes.KMT / natSmdValid * 1e4) / 100 },
  { code: 'DPP', total: 51, smd: 36, pr: 15, votes: natSmdVotes.DPP, pct: Math.round(natSmdVotes.DPP / natSmdValid * 1e4) / 100 },
  { code: 'TPP', total: 8,  smd: 0,  pr: 8,  votes: natSmdVotes.TPP || 0, pct: 22.07 },
  { code: 'IND', total: 2,  smd: 1,  pr: 1,  votes: natSmdVotes.IND, pct: Math.round(natSmdVotes.IND / natSmdValid * 1e4) / 100 }
];

const dataObj = {
  code: 'tw', year: '2024l', type: 'parliamentary', metric: 'seats',
  titleTh: 'เลือกตั้งสภานิติบัญญัติไต้หวัน 2024', titleEn: '2024 Taiwanese Legislative Election',
  dateTh: '13 มกราคม 2024 · สภานิติบัญญัติชุดที่ 11 (113 ที่นั่ง)', dateEn: '13 January 2024 · 11th Legislative Yuan (113 seats)',
  systemTh: 'สภานิติบัญญัติ 113 ที่นั่ง · 73 เขตเดี่ยว (SMD) + 6 ชนเผ่าพื้นเมือง + 34 บัญชีรายชื่อ (เกณฑ์ข้างมาก 57)',
  systemEn: 'Legislative Yuan · 113 seats (73 SMDs + 6 Indigenous + 34 PR · 57 majority)',
  noteTh: 'ไม่มีพรรคใดได้เสียงข้างมากเด็ดขาด: พรรคก๊กมินตั๋ง (KMT) ขึ้นเป็นพรรคอันดับ 1 ในสภาด้วย 52 ที่นั่ง เฉือนพรรคประชาธิปไตยก้าวหน้า (DPP) 51 ที่นั่ง ขณะที่พรรคประชาชนไต้หวัน (TPP) ได้ 8 ที่นั่งจากบัญชีรายชื่อเป็นตัวแปรสำคัญ',
  noteEn: 'No party won a majority: the KMT became the largest party with 52 seats narrowly ahead of the ruling DPP (51), while the TPP won 8 PR seats holding the balance of power.',
  sourceUrl: 'https://www.cec.gov.tw/',
  sourceLabelTh: 'ผลเลือกตั้งทางการ คณะกรรมการการเลือกตั้งกลางไต้หวัน (CEC) / วิกิพีเดียจีน',
  sourceLabelEn: 'Central Election Commission of Taiwan (CEC) via Chinese Wikipedia',
  mapCredit: 'geoBoundaries (ADM2 · 22 Counties/Cities)',
  totalSeats: 113, majority: 57,
  totalVotes: natSmdValid,
  turnout: Math.round(natCast / natElec * 1e4) / 100,
  regionUnitTh: 'เมือง/เทศมณฑล', regionUnitEn: 'Counties/Cities',
  distUnitEn: 'SMDs',
  districtNoteTh: 'แสดงผลคะแนนเขตเดี่ยวครบทั้ง 73 เขตใน 22 เมือง/เทศมณฑล (ไม่รวม 6 ที่นั่งชนเผ่าพื้นเมืองและ 34 บัญชีรายชื่อระดับประเทศ)',
  districtNoteEn: 'All 73 single-member constituencies across 22 counties/cities (excluding 6 national indigenous and 34 PR seats).',
  partyMeta, standings, regionStats, districts
};

fs.writeFileSync(DATA, '/* world/data/tw-2024l.js — ผลเลือกตั้งสภานิติบัญญัติไต้หวัน 2024 (22 เมือง/เทศมณฑล · 73 เขตเดี่ยว · รวม 113 ที่นั่ง) สร้างจาก build-tw-districts.js */\n' +
  "window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['tw-2024l']=" + JSON.stringify(dataObj) + ';\n');
fs.writeFileSync(CAND, `/* world/data/tw-2024l-cand.js — ผู้สมัครทุกคนรายเขต เลือกตั้งสภาไต้หวัน 2024 (${districts.length} เขต · ${totalCandRows} คน) โหลดตอนกดกางการ์ดเขตครั้งแรก
   ที่มา: คณะกรรมการการเลือกตั้งกลางไต้หวัน (CEC) ผ่านวิกิพีเดียภาษาจีน
   d["เมือง|ลำดับ"] = { e: ผู้มีสิทธิ, t: ผู้มาใช้สิทธิ %, v: บัตรดี, u: ลิงก์ผลเขต, c: [ชื่อผู้สมัคร, '', พรรค, คะแนน, 0, 0] } */
window.EWORLD_CAND=window.EWORLD_CAND||{};window.EWORLD_CAND['tw-2024l']={src:'https://www.cec.gov.tw/',
page:'https://zh.wikipedia.org/',srcTh:'ผลเลือกตั้งรายเขต (CEC / วิกิพีเดียจีน)',srcEn:'constituency result (CEC / Chinese Wikipedia)',
parties:${JSON.stringify(parties)},
d:{
${Object.entries(candD).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n')}
}};
`);
console.log('Wrote tw-2024l.js and tw-2024l-cand.js!');

