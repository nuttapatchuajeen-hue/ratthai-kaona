/* world/build-2026-updates.js — ผลเลือกตั้งรอบใหม่ปี 2026 ของ 8 ประเทศที่แผนที่เคยค้างอยู่รอบเก่า (เขียน 2 ม.ค. 2570)
   สเปน · เกรนาดา · แอนติกาและบาร์บูดา · เบนิน · บอสเนียฯ · เซาตูเมและปรินซิปี · เอธิโอเปีย · ยูกันดา

   ตัวเลขทุกตัวพิมพ์ไว้ในไฟล์นี้พร้อมลิงก์แหล่งที่มา ไม่ต้องโหลดอะไรเพิ่ม
   ยอดรายพื้นที่ต้องบวกได้เท่ายอดทั้งประเทศทุกพรรค ไม่เท่า = หยุดทันที ไม่เขียนไฟล์ไหนเลย
   ใช้: node build-2026-updates.js [โฟลเดอร์ปลายทาง]   (ไม่ใส่ = world/data) */
'use strict';
const fs = require('fs'), path = require('path');
const DATA = path.join(__dirname, 'data');
const OUT = process.argv[2] || DATA;

/* ───────── ตัวช่วย ───────── */
const fail = m => { throw new Error(m); };
const sum = a => a.reduce((x, y) => x + y, 0);
const rd = (x, n = 2) => Math.round((x + 1e-9) * 10 ** n) / 10 ** n;
const pc = (v, all) => rd(v / all * 100);
const same = (a, b, what) => { if (a !== b) fail(`${what}: ${a} ≠ ${b}`); };
const files = {};   // เก็บไว้ก่อน เขียนทีเดียวตอนทุกประเทศผ่านการตรวจแล้ว

/* การ์ดและสีของ 1 พื้นที่ · rows = { รหัสพรรค: [ที่นั่ง, คะแนน] } · valid = บัตรดี
   ผู้ชนะ = ที่นั่งมากสุด เท่ากันดูคะแนน · ไม่มีคะแนน = % คือสัดส่วนที่นั่งจาก shareOf (บอกไว้ในหมายเหตุของประเทศนั้น) */
function region(d, rows, { valid, shareOf, label = {}, ...rest } = {}) {
  const many = c => c === 'OTH' || c === 'NA';   // หลายพรรครวมกัน หรือยังไม่มีผล: ไปท้ายสุด
  const list = Object.entries(rows).map(([code, [seats, votes]]) => ({ code, seats, votes }))
    .sort((a, b) => many(a.code) - many(b.code) || b.seats - a.seats || (b.votes || 0) - (a.votes || 0));
  const top = list[0], pct = x => valid ? pc(x.votes, valid) : shareOf && x.code !== 'NA' ? pc(x.seats, shareOf) : null;
  const out = { seats: sum(list.map(x => x.seats)), winner: top.code };
  if (valid) out.totalVotes = valid;
  out.mix = list.filter(x => x.seats > 0).map(({ code, seats }) => ({ code, seats }));
  const gap = valid && rd(pct(top) - Math.max(...list.slice(1).filter(x => !many(x.code)).map(pct)));
  if (gap > 0) out.marginPct = gap;
  Object.assign(out, rest);
  out.candidates = list.filter(x => x.code !== 'NA').map(x => {
    const [th, en] = label[x.code] || [d.partyMeta[x.code].short, d.partyMeta[x.code].en];
    const c = { code: x.code, name: th + (x.seats ? ` · ${x.seats} ที่นั่ง` : ''), nameEn: en + (x.seats ? ` · ${x.seats} seat${x.seats === 1 ? '' : 's'}` : '') };
    if (x.votes != null) c.votes = x.votes;
    c.pct = pct(x);
    return c;
  });
  return out;
}

// ตรวจยอดรวมทุกพื้นที่กับยอดทั้งประเทศ แล้วเก็บไว้รอเขียน · offMap = ที่นั่งที่ไม่อยู่บนแผนที่ { พรรค: ที่นั่ง }
function put(d, { votes = true, offMap = {}, cand } = {}) {
  const id = `${d.code}-${d.year}`, seats = { ...offMap }, vote = {};
  for (const r of Object.values(d.regionStats)) {
    for (const m of r.mix || []) seats[m.code] = (seats[m.code] || 0) + m.seats;
    for (const c of r.candidates) if (c.votes) vote[c.code] = (vote[c.code] || 0) + c.votes;
  }
  for (const s of d.standings) {
    d.partyMeta[s.code] || fail(`${id}: ไม่มีชื่อพรรค ${s.code}`);
    same(seats[s.code] || 0, s.total, `${id} ที่นั่ง ${s.code}`);
    if (votes) same(vote[s.code] || 0, s.votes, `${id} คะแนน ${s.code}`);
  }
  same(sum(d.standings.map(s => s.total)), d.totalSeats, `${id} ที่นั่งรวม`);
  save(id, d);
  if (cand) files[id + '-cand.js'] = `/* world/data/${id}-cand.js — ผลทุกพรรครายเขต (สร้างจาก build-2026-updates.js) */\n` +
    `window.EWORLD_CAND=window.EWORLD_CAND||{};window.EWORLD_CAND['${id}']=${JSON.stringify(cand)};\n`;
}
const save = (id, d) => {
  files[id + '.js'] = `/* world/data/${id}.js — ${d.titleTh} (สร้างจาก build-2026-updates.js) */\n` +
    `window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['${id}']=${JSON.stringify(d)};\n`;
};
const winnerOf = list => list.slice().sort((a, b) => b.votes - a.votes);

/* ═════════ 1) สเปน · 29 พ.ย. 2026 ═════════
   คะแนน: หน้าวิกิพีเดียของ 52 เขต (อ้างกระทรวงมหาดไทยสเปน) บวกแล้วตรงกับตารางรายแคว้นทุกพรรค
   ⚠ คะแนนเป็นผลนับคืนเลือกตั้ง ยังไม่รวมบัตรจากต่างประเทศ (CERA) · ที่นั่งเป็นผลหลังนับ CERA แล้ว
     ต่างกันเขตเดียว: อากอรุญญา ที่นั่งสุดท้ายย้ายจาก BNG ไป PSOE (คิดสูตร D'Hondt ครบ 52 เขตแล้ว)
   ที่นั่งหลังนับ CERA: https://www.democrata.es/elecciones-generales-espana/nuevo-resultado-elecciones-29n-voto-cera/
   แถว: แคว้น|ลำดับเขต (ชุดเดียวกับปี 2023)|ชื่อเขต|ที่นั่ง|ผู้มีสิทธิ|ผู้มาใช้สิทธิ|บัตรดี|พรรค:ที่นั่ง:คะแนน,… */
const ES = `
AN|1|Almería|6|541093|379787|376992|PP:2:146997,PSOE:2:103836,VOX:2:98326,AA:0:8007,FA:0:5128
AN|2|Cádiz|8|1042157|763646|756604|PP:3:241889,PSOE:2:195205,VOX:2:149781,AA:1:117288,FA:0:14768
AN|3|Córdoba|6|648792|506230|499549|PP:3:183775,PSOE:2:138949,VOX:1:89237,AA:0:48715,FA:0:17172
AN|4|Granada|7|791066|584509|578347|PP:3:201709,PSOE:2:172788,VOX:2:121281,AA:0:46051,FA:0:13363
AN|5|Huelva|5|408911|308350|303873|PP:2:103287,PSOE:2:97525,VOX:1:61988,AA:0:21972,FA:0:5188
AN|6|Jaén|5|515524|405654|400275|PP:2:145634,PSOE:2:136908,VOX:1:80313,AA:0:14798,FA:0:8009
AN|7|Málaga|11|1292972|944056|934443|PP:4:332746,PSOE:3:219759,VOX:3:204825,AA:1:103562,FA:0:26617
AN|8|Sevilla|12|1606972|1262772|1248144|PP:4:398405,PSOE:4:359476,VOX:2:209966,AA:2:181034,FA:0:38043
AR|1|Huesca|3|175954|130803|129270|PP:2:49058,PSOE:1:44357,VOX:0:21930,FA:0:7844
AR|2|Teruel|3|106251|81176|80190|PP:1:28983,PSOE:1:26138,VOX:1:15196
AR|3|Zaragoza|7|760968|589716|584141|PP:3:212539,PSOE:2:156554,VOX:1:110733,FA:1:77083
AS|1|Asturias|7|979077|659247|652181|PP:3:220870,PSOE:3:214851,VOX:1:115804,FA:0:71496
CB|1|Cantabria|5|523083|384233|378554|PP:2:164195,PSOE:2:131289,VOX:1:62788,FA:0:9612
CE|1|Ceuta|1|65591|46088|45701|PP:1:20407,PSOE:0:17221,VOX:0:6921
CL|1|Ávila|3|136598|103841|102388|PP:2:46088,PSOE:1:29989,VOX:0:20561,FA:0:1892
CL|2|Burgos|4|300630|223891|220961|PP:2:88831,PSOE:2:77382,VOX:0:37819,FA:0:6593
CL|3|León|4|425983|293951|290425|PP:2:115155,PSOE:2:106084,VOX:0:49233,FA:0:6045
CL|4|Palencia|3|137466|104398|103062|PP:2:43753,PSOE:1:35412,VOX:0:17426,FA:0:2102
CL|5|Salamanca|4|304762|217068|214495|PP:2:101267,PSOE:1:64277,VOX:1:37424,FA:0:3843
CL|6|Segovia|3|121460|96818|95291|PP:2:41541,PSOE:1:30262,VOX:0:16867,FA:0:2636
CL|7|Soria|2|77069|54067|53569|PP:1:23794,PSOE:1:17191,VOX:0:6107,FA:0:753
CL|8|Valladolid|5|440219|350908|347263|PP:2:151515,PSOE:2:114075,VOX:1:55915,FA:0:9669
CL|9|Zamora|3|162251|108781|107311|PP:2:47724,PSOE:1:35018,VOX:0:18601,FA:0:1830
CM|1|Albacete|4|308541|246034|242635|PP:2:98758,PSOE:1:77440,VOX:1:50556,FA:0:5808
CM|2|Ciudad Real|5|393421|312385|306955|PP:2:130827,PSOE:2:100872,VOX:1:60371,FA:0:7259
CM|3|Cuenca|3|151410|121483|119685|PP:1:47174,PSOE:1:41932,VOX:1:23917,FA:0:2187
CM|4|Guadalajara|3|208773|166775|164375|PP:1:59291,PSOE:1:52797,VOX:1:37405,FA:0:6020
CM|5|Toledo|6|569549|449839|442221|PP:3:166392,PSOE:2:140454,VOX:1:104622,FA:0:12093
CN|1|Palmas, Las|8|939211|640958|634288|PSOE:3:183235,PP:2:178195,VOX:2:121091,CC:1:69624,FA:0:47309
CN|2|Santa Cruz de Tenerife|7|927138|593758|588253|PSOE:3:176703,PP:2:175015,VOX:1:114649,CC:1:59442,FA:0:30048
CT|1|Barcelona|32|4398757|3234356|3207147|PSOE:10:951757,ERC:7:621012,PP:6:550894,VOX:3:328180,FA:3:312642,JUNTS:3:282308
CT|2|Gerona|6|575269|403535|398261|PSOE:2:113122,ERC:1:81338,JUNTS:1:70905,PP:1:49878,VOX:1:49119,FA:0:16773
CT|3|Lérida|4|326300|222691|219963|PSOE:1:60244,ERC:1:51467,PP:1:37510,JUNTS:1:34823,VOX:0:22493,FA:0:5517
CT|4|Tarragona|6|626161|451512|446589|PSOE:2:131612,ERC:2:95703,PP:1:69946,VOX:1:65835,JUNTS:0:40859,FA:0:19167
EX|1|Badajoz|5|552081|430052|421943|PP:2:164729,PSOE:2:158903,VOX:1:70863,FA:0:9473
EX|2|Cáceres|4|339508|255837|251261|PSOE:2:96047,PP:2:95708,VOX:0:43715,FA:0:5268
GA|1|Coruña, La|8|1106690|740016|733009|PP:4:304829,PSOE:3:201429,BNG:1:135365,VOX:0:59774,FA:0:12507
GA|2|Lugo|4|341031|208566|205879|PP:3:102807,PSOE:1:61268,BNG:0:24284,VOX:0:11447,FA:0:1550
GA|3|Orense|4|360252|194425|192385|PP:3:96775,PSOE:1:56507,BNG:0:22282,VOX:0:11065,FA:0:1312
GA|4|Pontevedra|7|926408|622497|615373|PP:3:240551,PSOE:3:195824,BNG:1:105141,VOX:0:42628,FA:0:13161
IB|1|Baleares, Islas|8|870718|602136|595456|PP:3:205728,PSOE:2:163370,VOX:2:120627,FA:1:76139
MC|1|Murcia|10|1144308|882247|872788|PP:4:352523,PSOE:3:229612,VOX:3:217539,FA:0:32263
MD|1|Madrid|38|5536913|4182646|4146288|PP:17:1660453,PSOE:10:1044641,VOX:6:669480,FA:5:513897
ML|1|Melilla|1|63968|40335|39972|PSOE:1:19990,PP:0:15308,VOX:0:3681
NC|1|Navarra|5|537194|400084|396061|PSOE:2:125518,UPN:2:118540,BILDU:1:85558,VOX:0:32022,FA:0:13789
PV|1|Álava|4|267325|205528|203852|PSOE:2:59970,BILDU:1:54179,PP:1:40739,PNV:0:26726,VOX:0:10632,FA:0:5062
PV|2|Guipúzcoa|6|597859|444369|442035|BILDU:3:170527,PSOE:2:111646,PNV:1:80427,PP:0:48664,VOX:0:11602,FA:0:9497
PV|3|Vizcaya|8|959702|727886|722818|PSOE:3:205995,BILDU:2:204017,PNV:2:149914,PP:1:103256,VOX:0:25208,FA:0:19310
RI|1|Rioja, La|4|259798|195570|193011|PP:2:75654,PSOE:2:71070,VOX:0:34072,FA:0:4387
VC|1|Alicante|12|1359229|1037170|1025774|PP:5:372744,PSOE:3:283722,VOX:3:215610,FV:1:101615
VC|2|Castellón|5|448196|352258|348174|PP:2:117506,PSOE:2:103030,VOX:1:70908,FV:0:40258
VC|3|Valencia|16|2067797|1628910|1611059|PP:6:531535,PSOE:5:425685,VOX:3:317072,FV:2:253854
`.trim().split('\n').map(l => l.trim());
{
  const d = {
    code: 'es', year: '2026', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปสเปน 2026', titleEn: '2026 Spanish General Election',
    dateTh: '29 พฤศจิกายน 2026 · สภาผู้แทนฯ 350 ที่นั่ง', dateEn: '29 November 2026 · Congress of Deputies (350 seats)',
    systemTh: 'สภาผู้แทนฯ 350 ที่นั่ง · สัดส่วน D\'Hondt รายจังหวัด (เกณฑ์เสียงข้างมาก 176)',
    systemEn: 'Congress of Deputies · 350 D\'Hondt PR seats across 52 constituencies (176 majority)',
    noteTh: 'พรรค PP ของอัลเบร์โต นุญเญซ เฟย์โฆ ได้มากที่สุด 134 ที่นั่ง (รวมบัญชีร่วม UPN–PP ในนาวาร์รา 2 ที่นั่ง) เมื่อรวมกับ Vox ที่เพิ่มจาก 33 เป็น 52 จะได้ 186 ที่นั่ง เกินกึ่งหนึ่งที่ 176 ส่วน PSOE ของเปโดร ซานเชซ เหลือ 117 ที่นั่ง ปลายเดือนธันวาคม กษัตริย์เสนอชื่อเฟย์โฆเป็นนายกฯ ให้สภาลงมติ · คะแนนและ % เป็นผลนับคืนเลือกตั้ง ยังไม่รวมบัตรจากต่างประเทศ ส่วนที่นั่งเป็นผลหลังนับบัตรต่างประเทศแล้ว (ผู้มาใช้สิทธิในประเทศ 79.5%)',
    noteEn: 'Alberto Núñez Feijóo’s PP came first with 134 seats (including 2 from the joint UPN–PP list in Navarre). Together with Vox, up from 33 to 52, that makes 186 — above the 176 needed for a majority. Pedro Sánchez’s PSOE fell to 117. In late December the King nominated Feijóo as prime minister, pending a vote in Congress. Votes and percentages are the election-night count, without ballots from abroad; seats are the result after the overseas count (turnout in Spain 79.5%).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2026_Spanish_general_election',
    sourceLabelTh: 'วิกิพีเดีย / กระทรวงมหาดไทยสเปน', sourceLabelEn: 'Wikipedia / Spanish Ministry of the Interior',
    mapCredit: 'geoBoundaries (ADM1 · 19 Regions)', totalSeats: 350, majority: 176, turnout: 79.5, totalVotes: 28290539,
    regionUnitTh: 'แคว้น/นครปกครองตนเอง', regionUnitEn: 'Regions', distUnitEn: 'provinces',
    districtNoteTh: 'คะแนนเป็นผลนับคืนเลือกตั้ง ยังไม่รวมบัตรจากต่างประเทศ ส่วนที่นั่งเป็นผลหลังนับบัตรต่างประเทศแล้ว',
    districtNoteEn: 'Votes are the election-night count, without ballots from abroad; seats are the result after the overseas count.',
    partyMeta: {
      PP: { short: 'PP (พรรคประชาชน)', en: 'People\'s Party (PP)', color: '#0284C7' },
      PSOE: { short: 'PSOE (พรรคสังคมนิยมแรงงาน)', en: 'PSOE (Socialists)', color: '#E11D48' },
      VOX: { short: 'Vox (ว็อกซ์)', en: 'Vox', color: '#65A30D' },
      ERC: { short: 'ERC (กาตาลุญญา)', en: 'ERC (Catalonia)', color: '#F59E0B' },
      FA: { short: 'FA (แนวร่วมฝ่ายซ้าย)', en: 'Broad Front (FA)', color: '#EC4899' },
      BILDU: { short: 'EH Bildu (บาสก์)', en: 'EH Bildu (Basque)', color: '#22C55E' },
      JUNTS: { short: 'Junts (กาตาลุญญา)', en: 'Junts (Catalonia)', color: '#14B8A6' },
      AA: { short: 'Adelante Andalucía (อันดาลูเซีย)', en: 'Forward Andalusia (AA)', color: '#7C3AED' },
      FV: { short: 'Compromís–FV (บาเลนเซีย)', en: 'Compromís–Valencian Front (FV)', color: '#F97316' },
      PNV: { short: 'PNV (บาสก์)', en: 'PNV (Basque)', color: '#15803D' },
      BNG: { short: 'BNG (กาลิเซีย)', en: 'BNG (Galicia)', color: '#38BDF8' },
      CC: { short: 'CCa (หมู่เกาะคานารี)', en: 'Canarian Coalition (CCa)', color: '#FACC15' }
    },
    standings: [['PP', 134, 9322091], ['PSOE', 117, 8168941], ['VOX', 52, 4555225], ['ERC', 11, 849520], ['FA', 10, 1512124], ['BILDU', 7, 514281],
      ['JUNTS', 5, 428895], ['AA', 4, 541427], ['FV', 3, 395727], ['PNV', 3, 257067], ['BNG', 2, 287072], ['CC', 2, 129066]]
      .map(([code, total, votes]) => ({ code, total, pct: pc(votes, 28290539), votes })),
    regionStats: {}, districts: []
  };
  const NICE = { 'Baleares, Islas': 'Balearic Islands', 'Coruña, La': 'A Coruña', Gerona: 'Girona', 'Guipúzcoa': 'Gipuzkoa', 'Lérida': 'Lleida', Navarra: 'Navarre', Orense: 'Ourense', 'Palmas, Las': 'Las Palmas', 'Rioja, La': 'La Rioja', Vizcaya: 'Biscay' };
  const PAGE = { Sevilla: 'Seville' };
  const SHORT = { VOX: 'Vox', BILDU: 'EH Bildu', JUNTS: 'Junts', AA: 'Adelante Andalucía', FV: 'Compromís–FV', CC: 'CCa', UPN: 'UPN–PP' };
  // ชื่อผู้ชนะต้องสะกดเหมือนชุดปี 2023 การ์ดเขตจึงเทียบได้ว่าเป็นรายเดิมหรือไม่
  const WHO = { PSOE: 'Socialist Party (PSOE)', BILDU: 'EH Bildu', JUNTS: 'Junts per Catalunya', PNV: 'Basque Nationalist (PNV)', UPN: 'UPN–PP (joint list)' };
  const sh = c => SHORT[c] || c, full = c => WHO[c] || d.partyMeta[c].en;
  const wiki = nm => 'https://en.wikipedia.org/wiki/' + encodeURIComponent(`${PAGE[nm] || NICE[nm] || nm} (Congress of Deputies constituency)`.replace(/ /g, '_')) + '#2026';
  const cand = {
    src: 'https://en.wikipedia.org/wiki/Results_of_the_2026_Spanish_Congress_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลของเขตนี้ (วิกิพีเดีย อ้างกระทรวงมหาดไทยสเปน)', srcEn: 'results in this constituency (Wikipedia, citing the Interior Ministry)',
    parties: {}, d: {}
  };
  for (const [c, m] of Object.entries(d.partyMeta)) cand.parties[c] = { s: sh(c), color: m.color };
  cand.parties.UPN = { s: 'UPN–PP', color: d.partyMeta.PP.color };
  cand.parties.OTH = { s: 'Others', color: '#64748B' };
  const reg = {};
  for (const l of ES) {
    const [r, no, nm, tot, , , v, ps] = l.split('|'), valid = +v, name = NICE[nm] || nm;
    const P = winnerOf(ps.split(',').map(x => x.split(':')).map(([code, seats, votes]) => ({ code, seats: +seats, votes: +votes })));
    same(sum(P.map(p => p.seats)), +tot, `es ${nm} ที่นั่ง`);
    const R = reg[r] = reg[r] || { valid: 0, rows: {}, label: {} }, map = c => c === 'UPN' ? 'PP' : c;
    R.valid += valid;
    for (const p of P) {
      const x = R.rows[map(p.code)] = R.rows[map(p.code)] || [0, 0]; x[0] += p.seats; x[1] += p.votes;
      if (p.code === 'UPN') R.label.PP = ['UPN–PP (บัญชีร่วม)', 'UPN–PP (joint list)'];
    }
    const [a, b] = P;
    d.districts.push({ region: r, no: +no, name: `${name} (${tot})`, winner: full(a.code), code: map(a.code), votes: a.votes, pct: pc(a.votes, valid),
      runner: full(b.code), runnerCode: map(b.code), runnerPct: pc(b.votes, valid), lead: a.votes - b.votes });
    const won = P.filter(p => p.seats).sort((x, y) => y.seats - x.seats || y.votes - x.votes).map(p => `${sh(p.code)} ${p.seats}`).join(' · ');
    const extra = nm === 'Coruña, La' ? [' · ที่นั่งสุดท้ายของเขตนี้ย้ายจาก BNG ไปเป็นของ PSOE หลังนับบัตรจากต่างประเทศ', ' The last seat here moved from the BNG to the PSOE after the overseas count.'] : ['', ''];
    cand.d[`${r}|${no}`] = { e: 0, t: 0, v: valid, u: wiki(nm),
      c: [...P.map(p => [full(p.code) + (p.seats ? ` (${p.seats} seat${p.seats > 1 ? 's' : ''})` : ''), '', p.code, p.votes, 0, 0]),
        ['Others & blank ballots', '', 'OTH', valid - sum(P.map(p => p.votes)), 0, 0]],
      n: [`${+tot === 1 ? 'เขตนี้มี 1 ที่นั่ง' : `แบ่ง ${tot} ที่นั่งตามสัดส่วนคะแนน (D'Hondt)`}: ${won}${extra[0]}`, `${+tot === 1 ? 'One seat' : `${tot} seats shared by D'Hondt`}: ${won}.${extra[1]}`] };
  }
  for (const [r, R] of Object.entries(reg)) d.regionStats[r] = region(d, R.rows, { valid: R.valid, label: R.label });
  same(sum(Object.values(reg).map(R => R.valid)), d.totalVotes, 'es บัตรดี');
  same(d.districts.length, 52, 'es จำนวนเขต');
  put(d, { cand });
}

/* ═════════ 2) เกรนาดา · 5 พ.ย. 2026 (ผลเบื้องต้น) ═════════
   แถว: แพริช|เขตที่ (ชุดเดียวกับปี 2022)|ชื่อเขต|ผู้ชนะ|พรรค|ผู้มีสิทธิ|บัตรดี|NDC|NNP|DPM|อื่น
   แหล่งให้ชื่อเฉพาะผู้ชนะ · ชื่อผู้แพ้ใส่เฉพาะ 4 คนที่ยืนยันได้จาก 2 แหล่ง (GDNAME) นอกนั้นแสดงเป็นพรรค */
const GD = `
Saint Andrew|1|St. Andrew North East|Niecal Joseph|NDC|6009|4067|2171|1851|45|0
Saint Andrew|2|St. Andrew North West|Delma Thomas|NDC|5432|3738|2242|1457|39|0
Saint Andrew|3|St. Andrew South East|David Andrew|NDC|5425|3879|2011|1849|19|0
Saint Andrew|4|St. Andrew South West|Lennox Andrews|NDC|5962|3762|2428|1334|0|0
Saint David|1|St. David|Dickon Mitchell|NDC|11310|7456|5318|2138|0|0
Saint George|1|St. George North East|Ron Redhead|NDC|8617|5146|3575|1548|0|23
Saint George|2|St. George North West|Tawfiq Adrian Joseph|NNP|4966|2931|810|2052|0|69
Saint George|3|St. George South|Andy Williams|NDC|12103|6577|4637|1845|87|8
Saint George|4|St. George South East|Philip Telesford|NDC|5856|3710|2464|1170|66|10
Saint George|5|Town of St. George|Claudette Joseph|NDC|4242|2540|1269|536|730|5
Saint John|1|St. John|Kerryne James|NDC|7216|4613|2540|1967|82|24
Saint Mark|1|St. Mark|Caris Degannes|NDC|4200|2815|1538|1277|0|0
Saint Patrick|1|St. Patrick East|Carl Andall|NDC|4455|2839|1729|1042|68|0
Saint Patrick|2|St. Patrick West|Joseph Andall|NDC|5228|3383|2245|1085|53|0
Southern Grenadine Islands|1|Carriacou and Petite Martinique|Tevin Andrews|NDC|6010|3808|2392|1416|0|0`.trim().split('\n');
const GDNAME = { 'Saint Andrew|1|NNP': 'Kate Lewis-Peters', 'Saint Andrew|3|NNP': 'Emmalin Pierre', 'Saint George|5|DPM': 'Peter David', 'Saint George|3|DPM': 'Charmaine Gibbs' };

/* ═════════ 3) แอนติกาและบาร์บูดา · 30 เม.ย. 2026 ═════════
   คะแนน: https://abec.gov.ag/elections_2026/ · ชื่อผู้สมัคร: วิกิพีเดีย 2026 Antiguan general election
   แถว: แพริช|เขตที่ (ชุดเดียวกับปี 2023)|ชื่อเขต|บัตรดี|พรรค:ผู้สมัคร:คะแนน;… */
const AG = `
Barbuda|1|Barbuda|1007|BPM:Trevor Walker:616;ABLP:Kendra Beazer:391
Saint George|1|St. George|3615|ABLP:Michael Freeland:2198;UPP:Kelton Dalso:1359;IND:Gail Pero-Weston:58
Saint John|1|All Saints West|3506|ABLP:Anthony Smith Jr.:1945;UPP:Harold Lovell:1561
Saint John|2|St. John's City East|1330|ABLP:Melford Nicholas:863;UPP:Pearl Quinn-Williams:467
Saint John|3|St. John's City South|1237|ABLP:Steadroy Benjamin:887;UPP:Adrian Williams:350
Saint John|4|St. John's City West|1856|ABLP:Gaston Browne:1444;UPP:Alister Thomas:412
Saint John|5|St. John's Rural East|3121|ABLP:Maria Browne:2127;UPP:Ashworth Azille:994
Saint John|6|St. John's Rural North|2647|ABLP:Charles Fernandez:1592;UPP:Malaka Parker:1055
Saint John|7|St. John's Rural South|2400|ABLP:Daryll Mathew:1457;UPP:Emanuel Peters:943
Saint John|8|St. John's Rural West|3466|ABLP:Michael Joseph:1996;UPP:Richard Lewis:1466;IND:Nigel Bascus:4
Saint Mary|1|St. Mary's North|3007|ABLP:Philmore Benjamin:1741;UPP:Jonathan Joseph:1266
Saint Mary|2|St. Mary's South|1923|ABLP:Dwayne George:1002;UPP:Kelvin Simon:921
Saint Paul|1|All Saints East and St. Luke|2642|UPP:Jamale Pringle:1403;ABLP:Lamin Newton:1239
Saint Paul|2|St. Paul|2202|ABLP:Chet Greene:1328;UPP:Franz deFreitas:801;IND:Alan Weston:73
Saint Peter|1|St. Peter|2845|ABLP:Rawdon Turner:2054;UPP:George Wehner:791
Saint Philip|1|St. Philip North|1442|ABLP:Randy Baltimore:1061;UPP:Alex Browne:381
Saint Philip|2|St. Philip South|937|ABLP:Kiz Nathaniel-Johnson:493;UPP:Sherfield Bowen:444`.trim().split('\n');

// เขตละ 1 ที่นั่ง (FPTP): list = [{ region, no, name, e, valid, c: [{ code, name, votes }] }]
function fptp(d, list, cand) {
  const reg = {};
  d.districts = [];
  cand.parties = Object.fromEntries(Object.entries(d.partyMeta).map(([c, m]) => [c, { s: c === 'OTH' ? 'Others' : c === 'IND' ? 'Ind.' : c, color: m.color }]));
  cand.d = {};
  for (const x of list) {
    same(sum(x.c.map(c => c.votes)), x.valid, `${d.code} ${x.name} บัตรดี`);
    const C = winnerOf(x.c.filter(c => c.votes)), [a, b] = C;
    const R = reg[x.region] = reg[x.region] || { valid: 0, rows: {} };
    R.valid += x.valid;
    for (const c of C) { const y = R.rows[c.code] = R.rows[c.code] || [0, 0]; y[1] += c.votes; if (c === a) y[0]++; }
    d.districts.push({ region: x.region, no: x.no, name: x.name, winner: a.name, code: a.code, votes: a.votes, pct: pc(a.votes, x.valid),
      runner: b.name, runnerCode: b.code, runnerPct: pc(b.votes, x.valid), lead: a.votes - b.votes });
    cand.d[`${x.region}|${x.no}`] = { e: x.e || 0, t: 0, v: x.valid, u: cand.src, c: C.map(c => [c.name, '', c.code, c.votes, 0, 0]) };
  }
  for (const [r, R] of Object.entries(reg)) d.regionStats[r] = region(d, R.rows, { valid: R.valid });
  same(sum(Object.values(reg).map(R => R.valid)), d.totalVotes, `${d.code} บัตรดี`);
  put(d, { cand });
}
{
  const src = 'https://www.riotimesonline.com/ev-grenada-election-results-data-room/';
  const d = {
    code: 'gd', year: '2026', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปเกรนาดา 2026', titleEn: '2026 Grenadian General Election',
    dateTh: '5 พฤศจิกายน 2026 · สภาผู้แทนฯ 15 ที่นั่ง (ผลเบื้องต้น)', dateEn: '5 November 2026 · House of Representatives (15 seats · preliminary)',
    systemTh: 'สภาผู้แทนฯ 15 ที่นั่ง · แบ่งเขตเบอร์เดียว FPTP ใน 7 แพริช/หมู่เกาะ (เกณฑ์ข้างมาก 8)',
    systemEn: 'House of Representatives · 15 single-member FPTP constituencies across 7 parishes/dependencies (8 majority)',
    noteTh: 'พรรค NDC ของนายกฯ ดิกคอน มิตเชลล์ ชนะ 14 จาก 15 ที่นั่ง (61.0%) มากที่สุดเท่าที่พรรคเคยได้ และเป็นครั้งแรกที่ NDC ชนะ 2 สมัยติดกัน ฝ่ายค้าน NNP เหลือที่นั่งเดียวคือเซนต์จอร์จตะวันตกเฉียงเหนือ (จาก 6 ที่นั่งในปี 2022) โดยเอมมาลิน ปิแอร์ หัวหน้าพรรค NNP และปีเตอร์ เดวิด หัวหน้าพรรคใหม่ DPM ต่างแพ้ในเขตของตัวเอง · ตัวเลขเป็นผลเบื้องต้นของคืนเลือกตั้ง',
    noteEn: 'PM Dickon Mitchell’s NDC won 14 of 15 seats (61.0%), its best result ever and its first back-to-back win. The opposition NNP kept only St. George North West (down from 6 seats in 2022); NNP leader Emmalin Pierre and Peter David, leader of the new DPM, both lost their own seats. Figures are preliminary election-night results.',
    sourceUrl: src, sourceLabelTh: 'The Rio Times (ผลเบื้องต้นรายเขต)', sourceLabelEn: 'The Rio Times (preliminary constituency results)',
    mapCredit: 'geoBoundaries (ADM1 · 6 Parishes + Carriacou & Petite Martinique)', totalSeats: 15, majority: 8, totalVotes: 61264,
    regionUnitTh: 'แพริช/หมู่เกาะ', regionUnitEn: 'Parishes', distUnitEn: 'constituencies',
    districtNoteTh: 'ผลเบื้องต้น · แหล่งข้อมูลให้ชื่อเฉพาะผู้ชนะ ผู้สมัครอื่นที่ยังยืนยันชื่อไม่ได้จึงแสดงเป็นชื่อพรรค',
    districtNoteEn: 'Preliminary results. The source names only the winners; other candidates are shown by party unless a second source confirms the name.',
    partyMeta: {
      NDC: { short: 'สภาประชาธิปไตยแห่งชาติ (NDC · ดิกคอน มิตเชลล์)', en: 'National Democratic Congress (NDC)', color: '#EAB308' },
      NNP: { short: 'พรรคแห่งชาติใหม่ (NNP · เอมมาลิน ปิแอร์)', en: 'New National Party (NNP)', color: '#16A34A' },
      DPM: { short: 'ขบวนการประชาชนประชาธิปไตย (DPM · ปีเตอร์ เดวิด)', en: 'Democratic People\'s Movement (DPM)', color: '#2563EB' },
      OTH: { short: 'พรรคอื่น', en: 'Other parties', color: '#64748B' }
    },
    standings: [['NDC', 14, 37369], ['NNP', 1, 22567], ['DPM', 0, 1189], ['OTH', 0, 139]].map(([code, total, votes]) => ({ code, total, pct: pc(votes, 61264), votes })),
    regionStats: {}
  };
  const list = GD.map(l => {
    const [region, no, name, who, win, e, valid, ...v] = l.split('|');
    const c = ['NDC', 'NNP', 'DPM', 'OTH'].map((code, i) => ({ code, votes: +v[i], name: code === win ? who : GDNAME[`${region}|${no}|${code}`] || (code === 'OTH' ? 'Other candidates' : `${code} candidate`) }));
    if (winnerOf(c)[0].code !== win) fail('gd ผู้ชนะไม่ตรง ' + name);
    return { region, no: +no, name, e: +e, valid: +valid, c };
  });
  fptp(d, list, { src, page: 'https://www.riotimesonline.com/', srcTh: 'ผลเบื้องต้นรายเขต เกรนาดา (The Rio Times)', srcEn: 'preliminary constituency results (The Rio Times)' });
}
{
  const src = 'https://abec.gov.ag/elections_2026/';
  const d = {
    code: 'ag', year: '2026', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปแอนติกาและบาร์บูดา 2026', titleEn: '2026 Antiguan General Election',
    dateTh: '30 เมษายน 2026 · สภาผู้แทนฯ 17 ที่นั่ง', dateEn: '30 April 2026 · House of Representatives (17 seats)',
    systemTh: 'สภาผู้แทนฯ 17 ที่นั่ง · แบ่งเขตเบอร์เดียว FPTP ใน 6 แพริชบนเกาะแอนติกาและเกาะบาร์บูดา (เกณฑ์ข้างมาก 9)',
    systemEn: 'House of Representatives · 17 single-member FPTP constituencies across 6 Antigua parishes & Barbuda (9 majority)',
    noteTh: 'พรรค ABLP ของนายกฯ แกสตัน บราวน์ ชนะถล่มทลาย 15 จาก 17 ที่นั่ง (60.8%) เพิ่มจาก 9 ที่นั่งในปี 2023 เป็นรัฐบาลสมัยที่ 4 ติดต่อกัน ฝ่ายค้าน UPP ลดจาก 6 เหลือที่นั่งเดียวคือเขตออลเซนส์อีสต์และเซนต์ลุคของจามาล พริงเกิล หัวหน้าพรรค ส่วน BPM ของเทรเวอร์ วอล์กเกอร์ รักษาเกาะบาร์บูดาไว้ได้',
    noteEn: 'PM Gaston Browne’s ABLP won a landslide 15 of 17 seats (60.8%), up from 9 in 2023, for a fourth term in a row. The opposition UPP fell from 6 seats to one — leader Jamale Pringle’s All Saints East and St. Luke — while Trevor Walker’s BPM held Barbuda.',
    sourceUrl: src, sourceLabelTh: 'คณะกรรมการการเลือกตั้งแอนติกาและบาร์บูดา (ABEC)', sourceLabelEn: 'Antigua and Barbuda Electoral Commission (ABEC)',
    mapCredit: 'geoBoundaries (ADM1 · 6 Antigua Parishes + Barbuda)', totalSeats: 17, majority: 9, totalVotes: 39183, turnout: 62.41,
    regionUnitTh: 'แพริช/เกาะ', regionUnitEn: 'Parishes/Island', distUnitEn: 'constituencies',
    partyMeta: {
      ABLP: { short: 'พรรคแรงงานแอนติกาฯ (ABLP · แกสตัน บราวน์)', en: 'Antigua & Barbuda Labour Party (ABLP)', color: '#DC2626' },
      UPP: { short: 'พรรคก้าวหน้าเอกภาพ (UPP · จามาล พริงเกิล)', en: 'United Progressive Party (UPP)', color: '#2563EB' },
      BPM: { short: 'ขบวนการประชาชนบาร์บูดา (BPM)', en: 'Barbuda People\'s Movement (BPM)', color: '#16A34A' },
      IND: { short: 'ผู้สมัครอิสระ', en: 'Independents', color: '#0D9488' }
    },
    standings: [['ABLP', 15, 23818], ['UPP', 1, 14614], ['BPM', 1, 616], ['IND', 0, 135]].map(([code, total, votes]) => ({ code, total, pct: pc(votes, 39183), votes })),
    regionStats: {}
  };
  const list = AG.map(l => {
    const [region, no, name, valid, c] = l.split('|');
    return { region, no: +no, name, valid: +valid, c: c.split(';').map(x => x.split(':')).map(([code, nm, v]) => ({ code, name: nm, votes: +v })) };
  });
  fptp(d, list, { src, page: 'https://abec.gov.ag/', srcTh: 'ผลทางการ ABEC (ชื่อผู้สมัครจากวิกิพีเดีย)', srcEn: 'official ABEC results (candidate names from Wikipedia)' });
}

/* ═════════ 4) เบนิน · 11 ม.ค. 2026 ═════════
   คะแนนทางการ 24 เขตจากคำประกาศศาลรัฐธรรมนูญ EL26-001 (19 ม.ค. 2026) · เขต: [FCBE, LD, BR, MOELE, UP-R, บัตรดี] */
const BJ = {
  1: [15085, 17371, 34436, 403, 42463, 109758], 2: [5869, 35344, 36590, 415, 39683, 117901], 3: [2638, 5466, 42381, 274, 40202, 90961], 4: [5771, 25935, 38464, 743, 32429, 103342],
  5: [7100, 16965, 60295, 2635, 92058, 179053], 6: [7334, 43508, 67706, 3389, 89854, 211791], 7: [12960, 35646, 51043, 1400, 54029, 155078], 8: [8759, 47820, 45139, 2039, 36752, 140509],
  9: [4458, 21177, 43945, 2370, 42031, 113981], 10: [5361, 18081, 34838, 2537, 26668, 87485], 11: [1907, 3445, 54575, 1186, 56312, 117425], 12: [2323, 5165, 46715, 1698, 41972, 97873],
  13: [5249, 13510, 30554, 817, 14855, 64985], 14: [2366, 17292, 30390, 1070, 17868, 68986], 15: [2773, 20862, 13559, 1051, 25862, 64107], 16: [2530, 19727, 14793, 852, 22166, 60068],
  17: [970, 3089, 27467, 888, 38861, 71275], 18: [14433, 8447, 38456, 581, 43032, 104949], 19: [7002, 39367, 49810, 1686, 63726, 161591], 20: [4044, 19260, 63392, 1782, 77896, 166374],
  21: [2843, 6949, 47504, 549, 50076, 107921], 22: [4321, 10881, 21287, 476, 32320, 69285], 23: [4693, 11138, 63128, 2151, 81128, 162238], 24: [2474, 5375, 64992, 2207, 87008, 162056]
};
// จังหวัด: [เขตที่, เขตที่, ที่นั่ง BR, ที่นั่ง UP-R]
const BJDEP = { 'BJ-AL': [1, 2, 2, 6], 'BJ-AK': [3, 4, 6, 3], 'BJ-AQ': [5, 6, 5, 9], 'BJ-BO': [7, 8, 6, 5], 'BJ-CO': [9, 10, 6, 2], 'BJ-KO': [11, 12, 4, 4], 'BJ-DO': [13, 14, 5, 1],
  'BJ-LI': [15, 16, 3, 6], 'BJ-MO': [17, 18, 2, 5], 'BJ-OU': [19, 20, 4, 8], 'BJ-PL': [21, 22, 2, 5], 'BJ-ZO': [23, 24, 4, 6] };
{
  const d = {
    code: 'bj', year: '2026', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งสภาแห่งชาติเบนิน 2026', titleEn: '2026 Beninese Parliamentary Election',
    dateTh: '11 มกราคม 2026 · สภาแห่งชาติ ชุดที่ 10 (109 ที่นั่ง · 12 จังหวัด)', dateEn: '11 January 2026 · 10th National Assembly (109 seats · 12 Departments)',
    systemTh: 'สภาแห่งชาติ 109 ที่นั่ง วาระ 7 ปี · สัดส่วนบัญชีรายชื่อใน 24 เขตเลือกตั้ง (รวมที่นั่ง ส.ส. หญิงเขตละ 1 ที่นั่ง) · พรรคต้องได้อย่างน้อย 20% ในทุกเขตจึงมีสิทธิได้ที่นั่ง (เดิม 10% ทั้งประเทศ)',
    systemEn: 'National Assembly (109 seats, 7-year term) · List PR across 24 constituencies (incl. 1 reserved women’s seat each) · a party needs at least 20% in every constituency to win any seat (previously 10% nationwide)',
    noteTh: 'สองพรรคฝ่ายสนับสนุนรัฐบาลได้ครบทั้ง 109 ที่นั่ง: UP-R 60 ที่นั่ง (41.2%) และ BR 49 ที่นั่ง (36.6%) ส่วนพรรคฝ่ายค้าน Les Démocrates (LD) ได้ 16.2% ของทั้งประเทศแต่ไม่ได้ที่นั่งเลย (ปี 2023 ได้ 28 ที่นั่ง) เพราะกฎหมายปี 2024 บังคับให้ต้องได้อย่างน้อย 20% ในทุกเขตเลือกตั้ง และ LD ได้ไม่ถึงเกณฑ์ใน 13 จาก 24 เขต · ผู้มาใช้สิทธิ 36.7%',
    noteEn: 'The two pro-government parties took all 109 seats: UP-R 60 (41.2%) and BR 49 (36.6%). The opposition Les Démocrates (LD) polled 16.2% nationwide but won nothing (28 seats in 2023), because a 2024 law requires at least 20% in every constituency and LD fell short in 13 of 24. Turnout was 36.7%.',
    sourceUrl: 'https://courconstitutionnelle.bj/files/decisions/EL26-001_19_janvier_2026.pdf',
    sourceLabelTh: 'ศาลรัฐธรรมนูญเบนิน (คำประกาศ EL26-001)', sourceLabelEn: 'Constitutional Court of Benin (proclamation EL26-001)',
    mapCredit: 'geoBoundaries (ADM1 · 12 Departments)', totalSeats: 109, majority: 55, totalVotes: 2788992, turnout: 36.7, regionUnitTh: 'จังหวัด', regionUnitEn: 'Departments',
    partyMeta: {
      UPR: { short: 'สหภาพก้าวหน้าเพื่อการฟื้นฟู (UP-R)', en: 'Progressive Union for Renewal (UP-R)', color: '#EAB308', codeTh: 'UP-R', codeEn: 'UP-R' },
      BR: { short: 'กลุ่มสาธารณรัฐ (BR)', en: 'Republican Bloc (BR)', color: '#16A34A' },
      LD: { short: 'พรรคเดโมแครต (Les Démocrates · ฝ่ายค้าน)', en: 'The Democrats (LD · opposition)', color: '#F97316' },
      FCBE: { short: 'กองกำลังโกรีเพื่อเบนินเกิดใหม่ (FCBE)', en: 'Cowry Forces for an Emerging Benin (FCBE)', color: '#2563EB' },
      MOELE: { short: 'พรรค MOELE-Bénin', en: 'MOELE-Bénin', color: '#7C3AED' }
    },
    standings: [['UPR', 60, 1149251], ['BR', 49, 1021459], ['LD', 0, 451820], ['FCBE', 0, 133263], ['MOELE', 0, 33199]].map(([code, total, votes]) => ({ code, total, pct: pc(votes, 2788992), votes })),
    regionStats: {}
  };
  const CODE = ['FCBE', 'LD', 'BR', 'MOELE', 'UPR'];
  for (const [no, v] of Object.entries(BJ)) same(sum(v.slice(0, 5)), v[5], 'bj เขต ' + no);
  same(Object.values(BJ).filter(v => v[1] / v[5] < 0.2).length, 13, 'bj จำนวนเขตที่ LD ต่ำกว่า 20%');
  for (const [id, [a, b, br, upr]] of Object.entries(BJDEP)) {
    const seat = { BR: br, UPR: upr }, ld = [a, b].map(n => rd(BJ[n][1] / BJ[n][5] * 100, 1));
    d.regionStats[id] = region(d, Object.fromEntries(CODE.map((c, i) => [c, [seat[c] || 0, BJ[a][i] + BJ[b][i]]])), {
      valid: BJ[a][5] + BJ[b][5],
      noteTh: `รวมเขตเลือกตั้งที่ ${a} และ ${b} (${br + upr} ที่นั่ง) · พรรคฝ่ายค้าน LD ได้ ${ld[0]}% ในเขต ${a} และ ${ld[1]}% ในเขต ${b} แต่ไม่มีสิทธิได้ที่นั่ง เพราะต้องได้ถึง 20% ในทุกเขตทั่วประเทศ`,
      noteEn: `Constituencies ${a} and ${b} combined (${br + upr} seats). The opposition LD polled ${ld[0]}% in constituency ${a} and ${ld[1]}% in ${b}, but could not win seats: the law requires 20% in every constituency nationwide.`
    });
  }
  put(d);
}

/* ═════════ 5) บอสเนียและเฮอร์เซโกวีนา · 4 ต.ค. 2026 ═════════
   คะแนน: https://rezultati.izbori.ba · ที่นั่งที่ยืนยันแล้ว: https://www.klix.ba/vijesti/bih/utvrdena-konacna-raspodjela-mandata-na-svim-nivoima-potvrdeni-rezultati-izbora-slijedi-formiranje-vlasti/261103081 */
{
  const d = {
    code: 'ba', year: '2026', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปบอสเนียและเฮอร์เซโกวีนา 2026', titleEn: '2026 Bosnian General Election',
    dateTh: '4 ตุลาคม 2026 · สภาผู้แทนฯ 42 ที่นั่ง (2 เขตหลัก + บรัชโก)', dateEn: '4 October 2026 · House of Representatives (42 seats)',
    systemTh: 'สภาผู้แทนราษฎร 42 ที่นั่ง · สัดส่วนบัญชีเปิดแยกตาม 2 เขตการปกครอง (สหพันธรัฐ FBiH 28 ที่นั่ง + สาธารณรัฐเซิร์ปสกา RS 14 ที่นั่ง · เกณฑ์ข้างมาก 22)',
    systemEn: 'House of Representatives · 42 open-list PR seats allocated separately by entity (28 Federation of BiH + 14 Republika Srpska · 22 majority)',
    noteTh: 'สองพรรคใหญ่ได้ที่นั่งเท่าเดิม: SDA (บอสเนียก) 9 ที่นั่ง ได้ทั้งหมดจากสหพันธรัฐ FBiH (31.4%) และ SNSD ของมิโลรัด โดดิก 6 ที่นั่งในสาธารณรัฐเซิร์ปสกา (41.0%) · พรรค SBiH กลับเข้าสภาครั้งแรกนับจากปี 2010 ด้วย 3 ที่นั่ง ส่วนแนวร่วม Troika ที่เคยร่วมรัฐบาล (SDP 5 · NiP 2 · NS 1) ลดจาก 10 เหลือ 8 ที่นั่ง · ผู้มาใช้สิทธิ 43.4%',
    noteEn: 'The two largest parties kept their seat totals: the Bosniak SDA won 9, all in the Federation (31.4%), and Milorad Dodik’s SNSD won 6 in Republika Srpska (41.0%). SBiH returned to the House for the first time since 2010 with 3 seats, while the Troika bloc from the outgoing government (SDP 5, NiP 2, NS 1) slipped from 10 seats to 8. Turnout was 43.4%.',
    sourceUrl: 'https://rezultati.izbori.ba', sourceLabelTh: 'คณะกรรมการการเลือกตั้งกลางบอสเนียฯ (CIK BiH)', sourceLabelEn: 'Central Election Commission of Bosnia & Herzegovina (CIK)',
    mapCredit: 'geoBoundaries (ADM1 · 2 Entities + Brčko District)', totalSeats: 42, majority: 22, totalVotes: 1353366, turnout: 43.36, regionUnitTh: 'เขตการปกครอง', regionUnitEn: 'Entities',
    partyMeta: {
      SDA: { short: 'พรรค SDA (บอสเนียก · อิเซตเบโกวิช)', en: 'Party of Democratic Action (SDA)', color: '#16A34A' },
      SNSD: { short: 'พรรค SNSD (เซิร์บ · โดดิก)', en: 'Alliance of Independent Social Democrats (SNSD)', color: '#DC2626' },
      SDP: { short: 'พรรคสังคมประชาธิปไตย (SDP BiH)', en: 'Social Democratic Party (SDP)', color: '#E11D48' },
      HDZ: { short: 'พรรค HDZ BiH (โครแอต)', en: 'Croatian Democratic Union (HDZ BiH)', color: '#2563EB' },
      SBIH: { short: 'พรรคเพื่อบอสเนียฯ (SBiH)', en: 'Party for Bosnia and Herzegovina (SBiH)', color: '#06B6D4', codeTh: 'SBiH', codeEn: 'SBiH' },
      PSS: { short: 'ขบวนการ PSS (รวมพรรค PDP เดิม)', en: 'Safe Srpska Movement (PSS, incl. the former PDP)', color: '#0D9488' },
      SDS: { short: 'พรรคประชาธิปไตยเซิร์บ (SDS)', en: 'Serb Democratic Party (SDS)', color: '#1D4ED8' },
      NIP: { short: 'พรรค People and Justice (NiP–SD)', en: 'People and Justice (NiP–SD)', color: '#0284C7', codeTh: 'NiP', codeEn: 'NiP' },
      DF: { short: 'แนวร่วมประชาธิปไตย (DF–GS)', en: 'Democratic Front (DF–GS)', color: '#F97316' },
      C5: { short: 'แนวร่วมโครแอต 5 พรรค (C5)', en: 'Croatian Five (C5)', color: '#60A5FA' },
      NES: { short: 'พรรคสหภาพประชาชนยุโรป (NES)', en: 'People’s European Union (NES)', color: '#14B8A6' },
      NS: { short: 'พรรค Our Party (NS)', en: 'Our Party (NS)', color: '#7C3AED' },
      ZPR: { short: 'พรรค For Justice and Order (ZPR)', en: 'For Justice and Order (ZPR)', color: '#EAB308' },
      DNS: { short: 'พันธมิตรประชาธิปไตยประชาชน (DNS–NPS)', en: 'Democratic People’s Alliance (DNS–NPS)', color: '#B45309' },
      SPD: { short: 'พรรคสังคมนิยม–DEMOS (SP–DEMOS)', en: 'Socialist Party–DEMOS (SP–DEMOS)', color: '#9333EA', codeTh: 'SP–DEMOS', codeEn: 'SP–DEMOS' },
      US: { short: 'พรรค United Srpska (US)', en: 'United Srpska (US)', color: '#F59E0B' },
      OTH: { short: 'พรรคอื่น ๆ', en: 'Other Parties', color: '#64748B' },
      MIX: { short: 'เขตปกครองร่วม (ลงคะแนนผ่าน FBiH/RS)', en: 'Condominium (votes via FBiH/RS)', color: '#475569' }
    },
    standings: [['SDA', 9, 266930], ['SNSD', 6, 229513], ['SDP', 5, 122764], ['HDZ', 4, 110255], ['SBIH', 3, 74573], ['PSS', 2, 81851], ['SDS', 2, 71489], ['NIP', 2, 58837], ['DF', 2, 51088],
      ['C5', 1, 36637], ['NES', 1, 33324], ['NS', 1, 32310], ['ZPR', 1, 31582], ['DNS', 1, 29416], ['SPD', 1, 25769], ['US', 1, 23747], ['OTH', 0, 73281]]
      .map(([code, total, votes]) => ({ code, total, pct: pc(votes, 1353366), votes })),
    regionStats: {}
  };
  const F = { SDA: [9, 251776], SDP: [5, 122764], HDZ: [4, 108674], SBIH: [3, 70046], NIP: [2, 55326], DF: [2, 51088], C5: [1, 36637], NES: [1, 33324], NS: [1, 32310], OTH: [0, 40305] };
  const R = { SNSD: [6, 226142], PSS: [2, 81851], SDS: [2, 71489], ZPR: [1, 31284], DNS: [1, 29416], SPD: [1, 25769], US: [1, 23747], OTH: [0, 61418] };
  same(sum(Object.values(F).map(x => x[1])), 802250, 'ba FBiH บัตรดี');
  same(sum(Object.values(R).map(x => x[1])), 551116, 'ba RS บัตรดี');
  d.regionStats.FBiH = region(d, F, { valid: 802250 });
  d.regionStats.RS = region(d, R, { valid: 551116, noteTh: '"พรรคอื่น ๆ" รวม SDA 15,154 คะแนน (2.7%) ซึ่งไม่ได้ที่นั่งในเขตนี้', noteEn: '“Other Parties” includes the SDA’s 15,154 votes (2.7%), which won no seat here.' });
  d.regionStats.BRCKO = { seats: 0, winner: 'MIX',
    noteTh: 'เขตปกครองตนเองบรัชโกเป็นเขตปกครองร่วมของทั้ง 2 ฝ่าย ผู้มีสิทธิเลือกตั้งเลือกใช้สิทธิลงคะแนนในบัญชีของสหพันธรัฐ (FBiH) หรือสาธารณรัฐเซิร์ปสกา (RS) จึงถูกรวมอยู่ในยอดคะแนนของ 2 เขตหลักแล้วเพื่อไม่ให้นับซ้ำ',
    noteEn: 'Brčko District is a self-governing condominium; voters opt into either the FBiH or Republika Srpska ballot, so their votes are already tallied in the two entities to avoid double-counting',
    candidates: [{ code: 'MIX', name: 'ใช้สิทธิผ่านบัญชี FBiH หรือ RS (ไม่นับซ้ำ)', nameEn: 'Votes counted in the FBiH or RS lists', pct: null }] };
  // พรรคที่ลงทั้งสองเขตแต่ได้ที่นั่งเขตเดียว: คะแนนในอีกเขตอยู่ใน "พรรคอื่น" ของเขตนั้น (ยอดประเทศด้านบนรวมไว้แล้ว)
  const part = { SDA: 15154, SNSD: 3371, HDZ: 1581, SBIH: 4527, NIP: 3511, ZPR: 298 };
  for (const [c, v] of Object.entries(part)) same((F[c] || R[c])[1] + v, d.standings.find(s => s.code === c).votes, 'ba ' + c);
  same(40305 + 61418 - sum(Object.values(part)), 73281, 'ba พรรคอื่น');
  same(sum(d.standings.map(s => s.votes)), d.totalVotes, 'ba บัตรดี');
  put(d, { votes: false });
}

/* ═════════ 6) เซาตูเมและปรินซิปี · 27 ก.ย. 2026 ═════════
   ศาลรัฐธรรมนูญประกาศเฉพาะยอดรวมทั้งประเทศ ไม่มีผลรายอำเภอ แผนที่จึงเป็นสีเทาทั้งหมด (ไม่เดาแทน)
   https://rstp.st/2026/10/06/eleicoes26-tc-confirma-vitoria-do-mlstp-nas-legislativas-americo-barros-espera-ser-nomeado-pm/ */
{
  const valid = 49777;
  const d = {
    code: 'st', year: '2026', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งรัฐสภาเซาตูเมและปรินซิปี 2026', titleEn: '2026 São Tomé and Príncipe Parliamentary Election',
    dateTh: '27 กันยายน 2026 · สมัชชาแห่งชาติ 55 ที่นั่ง', dateEn: '27 September 2026 · National Assembly (55 seats)',
    systemTh: 'สมัชชาแห่งชาติ 55 ที่นั่ง · สัดส่วนบัญชีปิดใน 7 เขตอำเภอ (53 ที่นั่ง) + 2 เขตชาวโพ้นทะเล (ยุโรป/แอฟริกา · เกณฑ์ข้างมาก 28)',
    systemEn: 'National Assembly · 55 closed-list PR seats across 7 districts (53 domestic) + 2 diaspora constituencies (28 majority)',
    noteTh: 'MLSTP ชนะเป็นอันดับ 1 ครั้งแรกนับจากปี 2002 ด้วย 24 ที่นั่ง (37.4%) เหนือ ADI 23 ที่นั่ง (36.5%) แต่ไม่มีพรรคใดถึงเกณฑ์ข้างมาก 28 · MCI–PS/PUN 6 ที่นั่ง และ Basta 2 ที่นั่ง · หลังเลือกตั้ง MCI–PS ตกลงหนุนรัฐบาลของ ADI ประธานาธิบดีจึงแต่งตั้งอาเมรีโก รามอส (ADI) เป็นนายกฯ ต่อเมื่อ 12 พ.ย. 2026 · ผลทางการประกาศเฉพาะยอดรวมทั้งประเทศ แผนที่รายอำเภอจึงเป็นสีเทา กดปี 2022 เพื่อดูผลรายอำเภอครั้งก่อน',
    noteEn: 'MLSTP came first for the first time since 2002 with 24 seats (37.4%), ahead of ADI on 23 (36.5%), but nobody reached the 28 needed for a majority; MCI–PS/PUN won 6 and Basta 2. MCI–PS then agreed to support an ADI government, and the President reappointed Américo Ramos (ADI) as prime minister on 12 November 2026. Only national totals were published, so the districts are shown in grey; switch to 2022 for the last district results.',
    sourceUrl: 'https://tribunalconstitucional.st/noticia.php?slug=edital-do-apuramento-geral-das-elei-es-legislativas-de-27-de-setembro-de-2026-',
    sourceLabelTh: 'ศาลรัฐธรรมนูญเซาตูเมและปรินซิปี', sourceLabelEn: 'Constitutional Court of São Tomé and Príncipe',
    mapCredit: 'geoBoundaries (ADM2 · 7 Districts)', totalSeats: 55, majority: 28, totalVotes: valid, turnout: 37.26, regionUnitTh: 'อำเภอ', regionUnitEn: 'Districts',
    partyMeta: {
      MLSTP: { short: 'พรรค MLSTP–PSD (สังคมประชาธิปไตย)', en: 'MLSTP–PSD', color: '#DC2626' },
      ADI: { short: 'พรรคปฏิบัติการประชาธิปไตยอิสระ (ADI)', en: 'Independent Democratic Action (ADI)', color: '#EAB308' },
      MCIPS: { short: 'ขบวนการพลเมืองอิสระ (MCI–PS / PUN)', en: 'MCI–PS / PUN Coalition', color: '#0D9488', codeTh: 'MCI–PUN', codeEn: 'MCI–PUN' },
      BASTA: { short: 'ขบวนการ Basta', en: 'Basta Movement', color: '#2563EB', codeTh: 'Basta', codeEn: 'Basta' },
      OTH: { short: 'พรรคอื่น (Nossa Terra · PCD · MDFM)', en: 'Others (Nossa Terra, PCD, MDFM)', color: '#64748B' },
      NA: { short: 'ยังไม่มีผลรายอำเภอ', en: 'No district results', color: '#94A3B8', codeTh: 'ยังไม่มีผลรายอำเภอ', codeEn: 'No district results' }
    },
    standings: [['MLSTP', 24, 18639], ['ADI', 23, 18168], ['MCIPS', 6, 4224], ['BASTA', 2, 4626], ['OTH', 0, 1826 + 1449 + 845]].map(([code, total, votes]) => ({ code, total, pct: pc(votes, valid), votes })),
    regionStats: {}
  };
  same(sum(d.standings.map(s => s.votes)), valid, 'st บัตรดี');
  same(sum(d.standings.map(s => s.total)), 55, 'st ที่นั่ง');
  for (const id of ['Cantagalo', 'Caué', 'Lembá', 'Lobata', 'Mé-Zóchi', 'Príncipe', 'Água Grande']) d.regionStats[id] = { winner: 'NA',
    noteTh: 'ศาลรัฐธรรมนูญประกาศเฉพาะยอดรวมทั้งประเทศ ยังไม่มีผลของอำเภอนี้ กดปี 2022 เพื่อดูผลครั้งก่อน',
    noteEn: 'The Constitutional Court published national totals only, so there is no result for this district yet. Switch to 2022 to see the previous one.', candidates: [] };
  save('st-2026', d);
}

/* ═════════ 7) เอธิโอเปีย · 1 มิ.ย. 2026 ═════════
   https://nebe.org.et/am/7th-general-election-result-summary · ไม่มีคะแนนรายภูมิภาค % บนการ์ดจึงเป็นสัดส่วนที่นั่งที่มีผลแล้ว
   ภูมิภาค: [ที่นั่งทั้งหมด, { พรรค: ที่นั่ง }, พรรคเล็กที่ได้ที่นั่ง (ไทย), (อังกฤษ)] · ที่เหลือ = ยังไม่มีผล */
const ET = {
  Afar: [8, { PP: 7, OTH: 1 }, 'Afar People\'s Party 1', 'Afar People\'s Party 1'],
  Amhara: [138, { PP: 117, NMA: 6, ECSJ: 1, OTH: 6 }, 'Amhara Democratic Force Movement 3 · Argoba Nationality Democratic Organization 1 · Coalition for Unity and Democracy 1 · Freedom and Equality Party 1'],
  'Benishangul-Gumuz': [9, { PP: 8, OTH: 1 }, 'Gumuz National Movement 1'],
  Gambela: [3, { PP: 3 }],
  Oromia: [178, { PP: 167, IND: 5, OTH: 1 }, 'New Generation Party 1'],
  Somali: [23, { PP: 19, OTH: 3 }, 'Ogaden National Liberation Front (ONLF) 1 · Somali Federalist Party 1 · Unity for Democracy and Justice 1'],
  SNNPR: [123, { PP: 93, ECSJ: 10, IND: 2, OTH: 9 }, 'Medrek 3 · Freedom and Equality Party 2 · Coalition for Unity and Democracy 1 · Peace for Ethiopia Coalition 1 · Wolaita People\'s Democratic Movement 1 · Gedeo People\'s Democratic Party 1'],
  Tigray: [38, {}],
  'Dire Dawa': [2, { PP: 2 }],
  Harari: [2, { PP: 2 }],
  'Addis Ababa': [23, { PP: 20, ECSJ: 2, IND: 1 }]
};
{
  const d = {
    code: 'et', year: '2026', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งทั่วไปเอธิโอเปีย 2026', titleEn: '2026 Ethiopian General Election',
    dateTh: '1 มิถุนายน 2026 · สภาผู้แทนฯ 547 ที่นั่ง', dateEn: '1 June 2026 · House of Peoples’ Representatives (547 seats)',
    systemTh: 'สภาผู้แทนราษฎร 547 ที่นั่ง · ระบบแบ่งเขตเลือกตั้งคนเดียว (FPTP · เกณฑ์ข้างมาก 274)', systemEn: 'House of Peoples’ Representatives · 547 FPTP constituencies (274 majority)',
    noteTh: 'พรรคความรุ่งเรือง (PP) ของนายกฯ อาบีย์ อาห์เม็ด ได้ 438 จาก 486 ที่นั่งที่ประกาศผลแล้ว และนำครบทั้ง 10 ภูมิภาคที่จัดเลือกตั้ง พรรคอื่นกับผู้สมัครอิสระรวมกันได้ 48 ที่นั่ง มากกว่าปี 2021 (18 ที่นั่ง) · อีก 61 ที่นั่งยังไม่มีผล: ทิเกรย์ 38 เขตไม่ได้จัดเลือกตั้ง อัมฮารา 8 เขตไม่ปลอดภัย ที่เหลือ 15 เขตมีเหตุความมั่นคง รอนับ หรือต้องเลือกใหม่ · กกต.เอธิโอเปียยังไม่เผยแพร่คะแนนรายภูมิภาค % ในแต่ละภูมิภาคจึงเป็นสัดส่วนที่นั่งที่มีผลแล้ว',
    noteEn: 'PM Abiy Ahmed’s Prosperity Party won 438 of the 486 seats declared so far and leads all 10 regions that voted. Other parties and independents took 48 seats, up from 18 in 2021. Another 61 seats have no result: no vote was held in Tigray’s 38, 8 in Amhara were unsafe, and 15 elsewhere had security problems or await a count or re-run. The electoral board has not published regional vote totals, so the percentages for each region are shares of the seats declared.',
    sourceUrl: 'https://nebe.org.et/am/7th-general-election-result-summary', sourceLabelTh: 'คณะกรรมการการเลือกตั้งแห่งชาติเอธิโอเปีย (NEBE)', sourceLabelEn: 'National Election Board of Ethiopia (NEBE)',
    mapCredit: 'geoBoundaries (ADM1 · 11 Regions)', totalSeats: 547, majority: 274, turnout: pc(51734193, 54057861), regionUnitTh: 'ภูมิภาค', regionUnitEn: 'Regions',
    partyMeta: {
      PP: { short: 'พรรคความรุ่งเรือง (Prosperity Party · อาบีย์ อาห์เม็ด)', en: 'Prosperity Party (PP)', color: '#EAB308' },
      ECSJ: { short: 'พลเมืองเอธิโอเปียเพื่อความเป็นธรรม (Ezema)', en: 'Ethiopian Citizens for Social Justice (Ezema)', color: '#2563EB', codeTh: 'Ezema', codeEn: 'Ezema' },
      IND: { short: 'ผู้สมัครอิสระ', en: 'Independents', color: '#0D9488' },
      NMA: { short: 'ขบวนการแห่งชาติอัมฮารา (NaMA)', en: 'National Movement of Amhara (NaMA)', color: '#DC2626', codeTh: 'NaMA', codeEn: 'NaMA' },
      OTH: { short: 'พรรคเล็ก (พรรคละ 1–3 ที่นั่ง)', en: 'Smaller parties (1–3 seats each)', color: '#64748B', codeTh: 'พรรคเล็ก', codeEn: 'Others' },
      NA: { short: 'ยังไม่มีผล', en: 'No result yet', color: '#334155', codeTh: 'ยังไม่มีผล', codeEn: 'No result' }
    },
    standings: [['PP', 438], ['ECSJ', 13], ['IND', 8], ['NMA', 6], ['OTH', 21], ['NA', 61]].map(([code, total]) => ({ code, total })),
    regionStats: {}
  };
  const MORE = {   // ประโยคเสริมของภูมิภาค [ไทย, อังกฤษ]
    Amhara: ['8 เขตไม่ได้ลงคะแนนเพราะการสู้รบกับกลุ่มฟาโน', 'Eight constituencies could not vote because of fighting with Fano militias.'],
    SNNPR: ['แผนที่ใช้เขตเดิม รวมรัฐที่แยกใหม่ 4 รัฐ: เอธิโอเปียกลาง 35 ที่นั่ง (มีผล 33) · ซิดามา 19 (16) · เอธิโอเปียตะวันตกเฉียงใต้ 20 (20) · เอธิโอเปียใต้ 49 (45)',
      'The map keeps the old boundary, which now holds four regions: Central Ethiopia 35 seats (33 declared), Sidama 19 (16), South West 20 (20) and South Ethiopia 49 (45).']
  };
  for (const [id, [all, got, th, en]] of Object.entries(ET)) {
    const done = sum(Object.values(got)), na = all - done;
    if (!done) {
      d.regionStats[id] = { seats: all, winner: 'NA', none: true, mix: [{ code: 'NA', seats: all }], candidates: [],
        noteTh: `ไม่ได้จัดเลือกตั้งใน ${all} เขตของทิเกรย์ ซึ่งยังฟื้นตัวจากสงครามปี 2020–2022`, noteEn: `No vote was held in Tigray’s ${all} constituencies, still recovering from the 2020–2022 war.` };
      continue;
    }
    const rows = Object.fromEntries(Object.entries(got).map(([c, n]) => [c, [n]]));
    if (na) rows.NA = [na];
    const join = (a, s) => a.filter(Boolean).join(s);
    d.regionStats[id] = region(d, rows, { shareOf: done,
      noteTh: join([na ? `ประกาศผลแล้ว ${done} จาก ${all} ที่นั่ง` : `ประกาศผลครบ ${all} ที่นั่ง`, (MORE[id] || [])[0], th && `พรรคเล็กที่ได้ที่นั่ง: ${th}`, '% = สัดส่วนที่นั่งที่มีผลแล้ว'], ' · '),
      noteEn: join([na ? `${done} of ${all} seats declared.` : `All ${all} seats declared.`, (MORE[id] || [])[1], th && `Smaller parties with seats: ${en || th}.`, 'Percentages are shares of the seats declared.'], ' ') });
  }
  put(d, { votes: false });
}

/* ═════════ 8) ยูกันดา · 15 ม.ค. 2026 ═════════
   นับจากรายชื่อ ส.ส. ชุดที่ 12 ของรัฐสภา (PDF ก.ค. 2026) แล้วจัดอำเภอเข้า 4 ภาค · ย้อนผลเลือกตั้งซ่อมกลับเป็นผลวันเลือกตั้ง
   (ที่นั่งสตรีคาลังกาลา NUP → NRM 24 มิ.ย. 2026) · ไม่มีคะแนนรวมรายภาค % บนการ์ดจึงเป็นสัดส่วนที่นั่ง */
const UG = {
  'UG-C': { NRM: 58, NUP: 40, IND: 6, DP: 1 }, 'UG-E': { NRM: 100, IND: 28, NUP: 9, FDC: 4 },
  'UG-N': { NRM: 86, IND: 15, UPC: 12, FDC: 5, DP: 5, PFF: 1 }, 'UG-W': { NRM: 114, IND: 13, ANT: 1, PFF: 1 }
};
{
  const d = {
    code: 'ug', year: '2026', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งรัฐสภายูกันดา 2026 (ชุดที่ 12)', titleEn: '2026 Ugandan Parliamentary Election (12th Parliament)',
    dateTh: '15 มกราคม 2026 · รัฐสภา (499 ส.ส. พื้นที่ · 4 ภูมิภาค)', dateEn: '15 January 2026 · Parliament (499 Territorial MPs · 4 Regions)',
    systemTh: 'รัฐสภา 529 ที่นั่ง · ส.ส. เขต 353 + ผู้แทนสตรีประจำอำเภอ 146 = 499 ที่นั่งที่เลือกตามพื้นที่ (FPTP) + 30 ที่นั่งกลุ่มพิเศษ (กองทัพ เยาวชน แรงงาน ฯลฯ) ซึ่งไม่อยู่บนแผนที่',
    systemEn: 'Parliament (529 seats) · 353 constituency MPs + 146 district women MPs = 499 elected by area (FPTP), plus 30 special-interest seats (army, youth, workers and others) not shown on the map',
    noteTh: 'พรรครัฐบาล NRM ของประธานาธิบดีโยเวรี มูเซเวนี ได้ 358 จาก 499 ที่นั่งพื้นที่ (ทั้งสภา 372 จาก 529) และกลับมานำครบทุกภาค รวมถึงภาคกลางที่ NUP ของบ็อบบี ไวน์ เคยชนะในปี 2021 · NUP เหลือ 49 ที่นั่ง อิสระ 62 UPC 12 · มูเซเวนีชนะประธานาธิบดีสมัยที่ 7 ด้วย 71.65% ส่วนบ็อบบี ไวน์ได้ 24.72% และไม่ยอมรับผล · % ในแต่ละภาคเป็นสัดส่วนที่นั่ง · แผนที่เป็นผลวันเลือกตั้ง ไม่รวมเลือกตั้งซ่อมหลังจากนั้น',
    noteEn: 'President Yoweri Museveni’s ruling NRM won 358 of the 499 area seats (372 of 529 in the whole House) and now leads every region, including Central, which Bobi Wine’s NUP carried in 2021. NUP fell to 49 seats; independents won 62 and UPC 12. Museveni won a seventh term with 71.65% to Bobi Wine’s 24.72%, a result Wine rejected. Percentages in each region are shares of seats. The map shows election-day results, without later by-elections.',
    sourceUrl: 'https://www.parliament.go.ug/sites/default/files/MEMBERS_JULY_2026.pdf', sourceLabelTh: 'รัฐสภายูกันดา (รายชื่อ ส.ส. ก.ค. 2026)', sourceLabelEn: 'Parliament of Uganda (list of members, July 2026)',
    mapCredit: 'geoBoundaries (ADM1 · 4 Regions)', totalSeats: 499, majority: 250, regionUnitTh: 'ภูมิภาค', regionUnitEn: 'Regions',
    partyMeta: {
      NRM: { short: 'ขบวนการต่อต้านแห่งชาติ (NRM · มูเซเวนี)', en: 'National Resistance Movement (NRM)', color: '#EAB308' },
      NUP: { short: 'แพลตฟอร์มเอกภาพแห่งชาติ (NUP · บ็อบบี ไวน์)', en: 'National Unity Platform (NUP)', color: '#DC2626' },
      IND: { short: 'ผู้สมัครอิสระ', en: 'Independents', color: '#94A3B8' },
      UPC: { short: 'สภาประชาชนยูกันดา (UPC)', en: 'Uganda People’s Congress (UPC)', color: '#0284C7' },
      FDC: { short: 'เวทีเพื่อการเปลี่ยนแปลงประชาธิปไตย (FDC)', en: 'Forum for Democratic Change (FDC)', color: '#2563EB' },
      DP: { short: 'พรรคประชาธิปไตย (DP)', en: 'Democratic Party (DP)', color: '#16A34A' },
      PFF: { short: 'แนวร่วมประชาชนเพื่อเสรีภาพ (PFF)', en: 'People’s Front for Freedom (PFF)', color: '#8B5CF6' },
      ANT: { short: 'พันธมิตรเพื่อการเปลี่ยนแปลงแห่งชาติ (ANT)', en: 'Alliance for National Transformation (ANT)', color: '#F97316' }
    },
    standings: [['NRM', 358], ['IND', 62], ['NUP', 49], ['UPC', 12], ['FDC', 9], ['DP', 6], ['PFF', 2], ['ANT', 1]].map(([code, total]) => ({ code, total })),
    regionStats: {}
  };
  const SEATS = { 'UG-C': 105, 'UG-E': 141, 'UG-N': 124, 'UG-W': 129 };
  const TXT = {
    'UG-C': ['ภาคกลาง (รวมกรุงกัมปาลาและบูกานดา) NRM พลิกกลับมานำ 58 ต่อ 40 หลังแพ้ NUP ในปี 2021 (31 ต่อ 54)', 'In Central (Kampala and Buganda) the NRM came back to lead 58 to 40, after losing the region to NUP in 2021 (31 to 54).'],
    'UG-E': ['NRM ได้ 100 จาก 141 ที่นั่งของภาคตะวันออก', 'The NRM won 100 of the East’s 141 seats.'],
    'UG-N': ['NRM ได้ 86 จาก 124 ที่นั่ง ส่วน UPC ได้ครบทั้ง 12 ที่นั่งของพรรคจากภาคเหนือ', 'The NRM won 86 of 124 seats; all 12 of the UPC’s seats are in the North.'],
    'UG-W': ['ฐานเสียงของมูเซเวนี NRM ได้ 114 จาก 129 ที่นั่ง', 'In Museveni’s home region the NRM won 114 of 129 seats.']
  };
  for (const [id, got] of Object.entries(UG)) {
    same(sum(Object.values(got)), SEATS[id], 'ug ' + id);
    d.regionStats[id] = region(d, Object.fromEntries(Object.entries(got).map(([c, n]) => [c, [n]])), { shareOf: SEATS[id],
      noteTh: TXT[id][0] + ' · นับเฉพาะ ส.ส. เขตและผู้แทนสตรีประจำอำเภอ · % = สัดส่วนที่นั่ง', noteEn: TXT[id][1] + ' Constituency and district women MPs only. Percentages are shares of seats.' });
  }
  put(d, { votes: false });
}

for (const [f, s] of Object.entries(files)) fs.writeFileSync(path.join(OUT, f), s);
console.log('เขียนแล้ว ' + Object.entries(files).map(([f, s]) => `${f} (${Math.round(Buffer.byteLength(s) / 1024)} KB)`).join(' · '));
