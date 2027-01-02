/* election/world/build-hu-districts.js — ใส่ผลรายเขตเดี่ยว 106 เขต (OEVK) ของฮังการี (2026) ลงใน data/hu-2026.js และสร้าง data/hu-2026-cand.js
   ใช้: node build-hu-districts.js <โฟลเดอร์ที่มี hu-megye.json, hu-oevk-adatok.json, hu-jelolt.json, hu-sz-OevkJkv.json>
   ที่มา: สำนักงานการเลือกตั้งแห่งชาติฮังการี (Nemzeti Választási Iroda · vtr.valasztas.hu/ogy2026) */
const fs = require('fs'), path = require('path');
const DATA = path.join(__dirname, 'data/hu-2026.js'), CAND = path.join(__dirname, 'data/hu-2026-cand.js');
const dir = process.argv[2];
if (!dir) { console.error('Usage: node build-hu-districts.js <dir>'); process.exit(1); }

const megyek = JSON.parse(fs.readFileSync(path.join(dir, 'hu-megye.json'), 'utf8')).list;
const oevkMeta = JSON.parse(fs.readFileSync(path.join(dir, 'hu-oevk-adatok.json'), 'utf8')).list;
const jeloltek = JSON.parse(fs.readFileSync(path.join(dir, 'hu-jelolt.json'), 'utf8')).list;
const jkvList = JSON.parse(fs.readFileSync(path.join(dir, 'hu-sz-OevkJkv.json'), 'utf8')).list;

const titleCase = s => (s || '').toLocaleLowerCase('hu').replace(/(^|[\s.-])(\p{L})/gu, (m, a, b) => a + b.toLocaleUpperCase('hu')).trim();
const r1 = x => Math.round(x * 1000) / 10;

const megyeByMaz = {};
megyek.forEach(m => { megyeByMaz[m.leiro.maz] = m.leiro.nev; });

const oevkNameByKey = {};
oevkMeta.forEach(o => {
  const k = o.maz + '-' + o.evk;
  const szekhely = o.szekhely || o.leiro?.szekhely || '';
  oevkNameByKey[k] = szekhely ? `${megyeByMaz[o.maz]} ${+o.evk} (${szekhely})` : `${megyeByMaz[o.maz]} ${+o.evk}`;
});

const jeloltById = {};
jeloltek.forEach(j => { jeloltById[j.ej_id] = j; });

const win = {}; new Function('window', fs.readFileSync(DATA, 'utf8'))(win);
const data = win.EWORLD_DATA['hu-2026'];
if (!data.partyMeta.IND) data.partyMeta.IND = { short: 'อิสระ / พรรคอื่น', en: 'Independent / Others', color: '#94A3B8' };

const PARTY_RULES = [
  [/TISZA/i, 'TISZA', 'TISZA', '#2563EB', 'TISZA'],
  [/FIDESZ/i, 'FIDESZ', 'Fidesz–KDNP', '#F97316', 'FIDESZ'],
  [/Mi Hazánk/i, 'MH', 'Mi Hazánk', '#15803D', 'MH'],
  [/^DK$|Demokratikus Koalíció/i, 'DK', 'DK', '#0EA5E9', 'IND'],
  [/MKKP|Kétfarkú/i, 'MKKP', 'MKKP', '#64748B', 'IND'],
  [/Jobbik/i, 'JOBBIK', 'Jobbik', '#0F766E', 'IND'],
  [/MSZP/i, 'MSZP', 'MSZP', '#DC2626', 'IND'],
  [/Momentum/i, 'MOM', 'Momentum', '#7C3AED', 'IND'],
  [/LMP/i, 'LMP', 'LMP', '#22C55E', 'IND'],
  [/Független/i, 'IND', 'Independent', '#94A3B8', 'IND']
];

const parties = {};
let minorIdx = 0;
const minorMap = {};
function mapParty(raw) {
  const s = (raw || '').trim();
  for (const [re, key, lab, color, cardCode] of PARTY_RULES) {
    if (re.test(s)) {
      if (key === 'IND') return { code: 'IND', key: 'IND' };
      if (!parties[key]) parties[key] = { s: lab, color };
      return { code: cardCode, key };
    }
  }
  const clean = s || 'Független';
  if (!minorMap[clean]) {
    minorMap[clean] = 'P' + (++minorIdx);
    parties[minorMap[clean]] = { s: clean.slice(0, 26) };
  }
  return { code: 'IND', key: minorMap[clean] };
}

const d = {}, smdByCode = {}, bad = [];
jkvList.sort((a, b) => a.maz.localeCompare(b.maz) || a.evk.localeCompare(b.evk));

data.districts = jkvList.map(item => {
  const region = megyeByMaz[item.maz];
  const no = +item.evk;
  const key = item.maz + '-' + item.evk;
  const jkv = item.egyeni_jkv;
  const tetelek = [...jkv.tetelek].sort((a, b) => b.szavazat - a.szavazat);

  const validSum = tetelek.reduce((s, t) => s + t.szavazat, 0);
  if (validSum !== jkv.szl_ervenyes) bad.push(`${key}: sum ${validSum} ≠ valid ${jkv.szl_ervenyes}`);

  const cands = tetelek.map(t => {
    const j = jeloltById[t.ej_id];
    const name = j ? titleCase(j.neve) : `Candidate #${t.ej_id}`;
    const pt = mapParty(j ? j.jlcs_nev : '');
    return { name, code: pt.code, key: pt.key, votes: t.szavazat };
  });

  const w = cands[0], ru = cands[1];
  smdByCode[w.code] = (smdByCode[w.code] || 0) + 1;

  d[region + '|' + no] = {
    e: jkv.vp_osszes,
    t: jkv.szavazott_osszesen_szaz,
    v: jkv.szl_ervenyes,
    u: `${item.maz}-${item.evk}`,
    c: cands.map(c => [c.name, '', c.key, c.votes, 0, 0])
  };

  return {
    region, no, name: oevkNameByKey[key] || `${region} ${no}`,
    winner: w.name, code: w.code, votes: w.votes, pct: r1(w.votes / jkv.szl_ervenyes),
    runner: ru ? ru.name : '', runnerCode: ru ? ru.code : '', runnerPct: ru ? r1(ru.votes / jkv.szl_ervenyes) : null,
    lead: ru ? w.votes - ru.votes : w.votes
  };
});

const totalCands = Object.values(d).reduce((s, x) => s + x.c.length, 0);
console.log(`HU 2026: ${data.districts.length}/106 OEVKs · ${totalCands} candidates · SMD seats:`, smdByCode, '· errors:', bad.length);
bad.forEach(b => console.error(' ', b));
if (data.districts.length !== 106 || bad.length) process.exit(1);

data.distUnitEn = 'constituencies';
data.districtNoteTh = 'แสดงผลเขตเลือกตั้งเดี่ยว (OEVK) ครบทั้ง 106 เขตใน 19 เทศมณฑล + บูดาเปสต์ (ส่วนอีก 93 ที่นั่งมาจากระบบบัญชีรายชื่อระดับประเทศ รวม 199 ที่นั่ง)';
data.districtNoteEn = 'All 106 single-member constituencies (OEVK) across 19 counties + Budapest (plus 93 national list seats = 199 total).';
data.sourceUrl = 'https://vtr.valasztas.hu/ogy2026';
data.sourceLabelTh = 'ผลเลือกตั้งทางการ สำนักงานการเลือกตั้งแห่งชาติฮังการี (NVI)';
data.sourceLabelEn = 'National Election Office of Hungary (NVI)';

fs.writeFileSync(DATA, '/* world/data/hu-2026.js — ผลเลือกตั้งรัฐสภาฮังการี 2026 (20 เทศมณฑล/บูดาเปสต์ · 106 เขตเดี่ยว · รวม 199 ที่นั่ง) รายเขตสร้างจาก build-hu-districts.js */\n' +
  "window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['hu-2026']=" + JSON.stringify(data) + ';\n');
fs.writeFileSync(CAND, `/* world/data/hu-2026-cand.js — ผู้สมัครทุกคนรายเขต เลือกตั้งรัฐสภาฮังการี 2026 (${data.districts.length} เขต · ${totalCands} คน) โหลดตอนกดกางการ์ดเขตครั้งแรก
   ที่มา: สำนักงานการเลือกตั้งแห่งชาติฮังการี (NVI · vtr.valasztas.hu/ogy2026)
   d["เทศมณฑล|เขต"] = { e: ผู้มีสิทธิ, t: ผู้มาใช้สิทธิ %, v: บัตรดี, u: รหัสเขต maz-evk, c: [ชื่อผู้สมัคร, '', พรรค, คะแนน, 0, 0] } */
window.EWORLD_CAND=window.EWORLD_CAND||{};window.EWORLD_CAND['hu-2026']={src:'https://vtr.valasztas.hu/ogy2026',
page:'https://vtr.valasztas.hu/ogy2026/egyeni-valasztokeruletek/',srcTh:'ผลทางการของเขตนี้ สำนักงานการเลือกตั้งฮังการี (NVI)',srcEn:'official NVI result for this constituency',
parties:${JSON.stringify(parties)},
d:{
${Object.entries(d).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n')}
}};
`);
console.log('Wrote hu-2026.js and hu-2026-cand.js!');
