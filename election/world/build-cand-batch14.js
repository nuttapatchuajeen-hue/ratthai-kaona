/* election/world/build-cand-batch14.js — ระบบประธานาธิบดี ชุดที่ 1: ยุโรป 7 + เอเชีย/ตะวันออกกลาง 8 (15 ประเทศ · 16 ชุดข้อมูล รวมสภาลิทัวเนีย 70 เขต SMD)
   ประเทศ: ro-2025, lt-2024 (+ lt-2024l), me-2023, sk-2024, ua-2019, ru-2024, by-2025,
           id-2024, ph-2022, tr-2023 (พร้อมคะแนนรอบ 1 ทั้ง 4 ผู้สมัครจาก YSK CSV), lk-2024, mv-2023, ir-2024, kz-2022, az-2024
   ใช้: node build-cand-batch14.js <scratch dir> */
const fs = require('fs'), path = require('path');
const dir = process.argv[2];
if (!dir) { console.error('Usage: node build-cand-batch14.js <dir>'); process.exit(1); }

const OLD = 'C:/Users/Admin/.gemini/antigravity/brain/223e2fcb-3a7c-4bdd-b99e-dcc9076ab718/scratch';
const b10 = JSON.parse(fs.readFileSync(path.join(dir, 'b10-eu-wiki.json'), 'utf8'));
const r1 = x => Math.round(x * 1000) / 10;

function writeCountry(cc, yr, data, candObj, headerTh, candHeaderTh) {
  fs.writeFileSync(path.join(__dirname, `data/${cc}-${yr}.js`),
    `/* world/data/${cc}-${yr}.js — ${headerTh} รายเขตสร้างจาก build-cand-batch14.js */\n` +
    `window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['${cc}-${yr}']=${JSON.stringify(data)};\n`);
  fs.writeFileSync(path.join(__dirname, `data/${cc}-${yr}-cand.js`),
    `/* world/data/${cc}-${yr}-cand.js — ${candHeaderTh} */\n` +
    `window.EWORLD_CAND=window.EWORLD_CAND||{};window.EWORLD_CAND['${cc}-${yr}']=${JSON.stringify(candObj)};\n`);
}

function cleanCandName(c, partyMeta) {
  return (c.nameEn || partyMeta[c.code]?.en || c.name || c.code).trim();
}

/* Generic Presidential Exact-Vote Builder */
function buildPresVotes(cc, yr, unitEn, srcTh, srcEn, headerTh, candHeaderTh, opts = {}) {
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, `data/${cc}-${yr}.js`), 'utf8'))(win);
  const data = win.EWORLD_DATA[`${cc}-${yr}`];
  const gWin = {}; new Function('window', fs.readFileSync(path.join(__dirname, `geo/${cc}.js`), 'utf8'))(gWin);
  const parties = {};
  for (const [k, v] of Object.entries(data.partyMeta)) parties[k] = { s: k === 'OTH' ? 'Others' : (v.short || k), color: v.color };
  const candD = {}, districts = [];
  for (const r of gWin.EWORLD_COUNTRY_GEO[cc].regions) {
    const rs = data.regionStats[r.id];
    const rows = (rs?.candidates || []).filter(c => c.votes > 0);
    if (!rows.length) continue; // e.g., Crimea & Sevastopol in ua-2019 (no polling held)
    const major = rows.filter(c => c.code !== 'OTH').sort((a, b) => b.votes - a.votes);
    const allC = [...major, ...rows.filter(c => c.code === 'OTH')];
    const sumV = allC.reduce((a, b) => a + b.votes, 0);
    const valid = Math.max(rs.totalVotes || 0, sumV);
    const w = major[0] || allC[0], ru = major[1] || allC[1] || null;
    const extra = opts.extraNote ? opts.extraNote(r, rs) : null;
    const baseTh = `ผลคะแนนเลือกตั้งประธานาธิบดีใน${r.th || r.en} · รวม ${valid.toLocaleString('en-US')} คะแนน${rs.turnout ? ` · ใช้สิทธิ ${rs.turnout}%` : ''}`;
    const baseEn = `Presidential vote totals in ${r.en} · ${valid.toLocaleString('en-US')} valid votes${rs.turnout ? ` · ${rs.turnout}% turnout` : ''}.`;
    candD[r.id + '|1'] = {
      e: 0, t: rs.turnout || 0, v: valid, u: data.sourceUrl,
      c: allC.map(c => [cleanCandName(c, data.partyMeta), c.name && c.name !== cleanCandName(c, data.partyMeta) ? '' : '', c.code, c.votes, 0, 0]),
      n: [extra ? `${baseTh} · ${extra[0]}` : baseTh, extra ? `${baseEn} ${extra[1]}` : baseEn]
    };
    districts.push({
      region: r.id, no: 1, name: r.en,
      winner: cleanCandName(w, data.partyMeta), code: w.code, votes: w.votes, pct: r1(w.votes / valid),
      ...(ru ? { runner: cleanCandName(ru, data.partyMeta), runnerCode: ru.code, runnerPct: r1(ru.votes / valid), lead: w.votes - ru.votes } : {})
    });
  }
  data.districts = districts;
  data.distUnitEn = unitEn;
  const nRows = Object.values(candD).reduce((s, x) => s + x.c.length, 0);
  console.log(`${cc.toUpperCase()}-${yr}: ${districts.length} ${unitEn} · ${nRows} exact-vote rows`);
  writeCountry(cc, yr, data, {
    src: data.sourceUrl, page: 'https://en.wikipedia.org/',
    srcTh, srcEn, parties, d: candD
  }, headerTh, candHeaderTh);
}

/* Generic Presidential Share Builder (sk-2024, ru-2024) */
function buildPresPct(cc, yr, unitEn, srcTh, srcEn, headerTh, candHeaderTh) {
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, `data/${cc}-${yr}.js`), 'utf8'))(win);
  const data = win.EWORLD_DATA[`${cc}-${yr}`];
  const gWin = {}; new Function('window', fs.readFileSync(path.join(__dirname, `geo/${cc}.js`), 'utf8'))(gWin);
  const parties = {};
  for (const [k, v] of Object.entries(data.partyMeta)) parties[k] = { s: k === 'OTH' ? 'Others' : (v.short || k), color: v.color };
  const candD = {}, districts = [];
  for (const r of gWin.EWORLD_COUNTRY_GEO[cc].regions) {
    const rs = data.regionStats[r.id];
    const rows = (rs?.candidates || []).filter(c => c.pct > 0);
    if (!rows.length) continue;
    const major = rows.filter(c => c.code !== 'OTH').sort((a, b) => b.pct - a.pct);
    const allC = [...major, ...rows.filter(c => c.code === 'OTH')];
    const scaled = allC.map(c => Math.max(1, Math.round(c.pct * 100)));
    const valid = Math.max(10000, scaled.reduce((a, b) => a + b, 0));
    const w = major[0] || allC[0], ru = major[1] || allC[1] || null;
    candD[r.id + '|1'] = {
      e: 0, t: rs.turnout || 0, v: valid, u: data.sourceUrl,
      c: allC.map((c, idx) => [cleanCandName(c, data.partyMeta), '', c.code, scaled[idx], 0, 0]),
      n: [
        `สัดส่วนคะแนนเลือกตั้งประธานาธิบดีใน${r.th || r.en} · คอลัมน์คะแนนแสดงสัดส่วน % × 100`,
        `Presidential vote shares in ${r.en} · Votes column shows % × 100.`
      ]
    };
    districts.push({
      region: r.id, no: 1, name: r.en,
      winner: cleanCandName(w, data.partyMeta), code: w.code, pct: w.pct,
      ...(ru ? { runner: cleanCandName(ru, data.partyMeta), runnerCode: ru.code, runnerPct: ru.pct } : {})
    });
  }
  data.districts = districts;
  data.distUnitEn = unitEn;
  const nRows = Object.values(candD).reduce((s, x) => s + x.c.length, 0);
  console.log(`${cc.toUpperCase()}-${yr}: ${districts.length} ${unitEn} · ${nRows} share rows`);
  writeCountry(cc, yr, data, {
    src: data.sourceUrl, page: 'https://en.wikipedia.org/',
    srcTh, srcEn, validTh: 'ฐานสัดส่วน (×100)', validEn: 'Share basis (×100)',
    parties, d: candD
  }, headerTh, candHeaderTh);
}

/* 1) EUROPE PRESIDENTIAL (7) */
buildPresVotes('ro', '2025', 'counties',
  'ผลเลือกตั้ง ปธน. รอบ 2 รายเทศมณฑล โรมาเนีย 2025 (AEP / วิกิพีเดีย)', 'runoff results across 42 counties (AEP Romania / Wikipedia)',
  'ผลเลือกตั้ง ปธน. โรมาเนีย 2025 (42 เทศมณฑล · รอบ 2)', 'คะแนน ปธน. รายเทศมณฑล โรมาเนีย 2025 (42 เทศมณฑล)');
buildPresVotes('lt', '2024', 'counties',
  'ผลเลือกตั้ง ปธน. รอบ 2 รายมณฑล ลิทัวเนีย 2024 (VRK / วิกิพีเดีย)', 'runoff results across 10 counties (VRK Lithuania / Wikipedia)',
  'ผลเลือกตั้ง ปธน. ลิทัวเนีย 2024 (10 มณฑล · รอบ 2)', 'คะแนน ปธน. รายมณฑล ลิทัวเนีย 2024 (10 มณฑล)');
buildPresVotes('me', '2023', 'municipalities',
  'ผลเลือกตั้ง ปธน. รอบ 2 รายเทศบาล มอนเตเนโกร 2023 (DIK / วิกิพีเดีย)', 'runoff results across 23 municipalities (DIK Montenegro / Wikipedia)',
  'ผลเลือกตั้ง ปธน. มอนเตเนโกร 2023 (23 เทศบาล · รอบ 2)', 'คะแนน ปธน. รายเทศบาล มอนเตเนโกร 2023 (23 เทศบาล)');
buildPresPct('sk', '2024', 'regions',
  'ผลเลือกตั้ง ปธน. รอบ 2 รายแคว้น สโลวาเกีย 2024 (ŠÚ SR / วิกิพีเดีย)', 'runoff shares across 8 regions (ŠÚ SR / Wikipedia)',
  'ผลเลือกตั้ง ปธน. สโลวาเกีย 2024 (8 แคว้น · รอบ 2)', 'สัดส่วน ปธน. รายแคว้น สโลวาเกีย 2024 (8 แคว้น)');
buildPresVotes('ua', '2019', 'polled oblasts',
  'ผลเลือกตั้ง ปธน. รอบ 2 รายแคว้น ยูเครน 2019 (CVK / วิกิพีเดีย · ยกเว้นไครเมีย/เซวัสโตปอล)', 'runoff results across 25 polled regions (CEC Ukraine / Wikipedia)',
  'ผลเลือกตั้ง ปธน. ยูเครน 2019 (25/27 แคว้น · รอบ 2)', 'คะแนน ปธน. รายแคว้น ยูเครน 2019 (25 แคว้น)');
buildPresPct('ru', '2024', 'federal subjects',
  'ผลเลือกตั้ง ปธน. รายเขตสหพันธรัฐ รัสเซีย 2024 (CEC / วิกิพีเดีย)', 'vote shares across 83 federal subjects (CEC Russia / Wikipedia)',
  'ผลเลือกตั้ง ปธน. รัสเซีย 2024 (83 เขตสหพันธรัฐ · 4 ผู้สมัคร)', 'สัดส่วน ปธน. รายเขตสหพันธรัฐ รัสเซีย 2024 (83 เขต)');
buildPresVotes('by', '2025', 'national constituency',
  'ผลเลือกตั้ง ปธน. ระดับชาติ เบลารุส 2025 (CEC / วิกิพีเดีย)', 'national results (CEC Belarus / Wikipedia)',
  'ผลเลือกตั้ง ปธน. เบลารุส 2025 (ระดับชาติ · 6 ตัวเลือก)', 'คะแนน ปธน. เบลารุส 2025 (6 ตัวเลือก)');

/* 1b) BONUS PARLIAMENTARY YEAR: LITHUANIA SEIMAS 2024 (lt-2024l) — 70 Domestic SMDs across 10 Counties */
{
  const lt = b10['2024 Lithuanian parliamentary election'].text;
  const gWin = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'geo/lt.js'), 'utf8'))(gWin);
  const cleanLT = s => String(s || '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '').replace(/<ref[^>]*\/>/g, '')
    .replace(/\{\{anchor\|[^}]*\}\}/gi, '')
    .replace(/\{\{sortname(?:\s+ill)?\|([^|}]+)\|([^|}]+)[^}]*\}\}/gi, '$1 $2')
    .replace(/\{\{Splitspan\|/gi, '')
    .replace(/\{\{ill\|([^|}]+)[^}]*\}\}/gi, '$1')
    .replace(/\{\{[^}]+\}\}/g, '')
    .replace(/\}\}/g, '')
    .replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1').replace(/\[\[|\]\]/g, '')
    .replace(/'''?/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

  const SMD_TO_COUNTY = {
    1:'VL',2:'VL',3:'VL',4:'VL',5:'VL',6:'VL',7:'VL',8:'VL',9:'VL',10:'VL',11:'VL',12:'VL',13:'VL',14:'VL',
    15:'KU',16:'KU',17:'KU',18:'KU',19:'KU',20:'KU',21:'KU',
    22:'KL',23:'KL',24:'KL',25:'KL', 26:'SA',27:'SA', 28:'PN',29:'PN', 30:'AL',
    31:'KL',32:'KL', 33:'PN', 34:'TA', 35:'TE', 36:'KL',37:'KL', 38:'TE', 39:'SA', 40:'TE',
    41:'SA', 42:'KU',43:'KU', 44:'SA',45:'SA',46:'SA',47:'SA', 48:'PN', 49:'UT', 50:'PN',
    51:'UT',52:'UT',53:'UT', 54:'MR', 55:'VL',56:'VL',57:'VL',58:'VL', 59:'KU',60:'KU',
    61:'VL', 62:'TA', 63:'MR',64:'MR', 65:'KU',66:'KU',67:'KU', 68:'MR', 69:'AL',70:'AL'
  };

  const mapParty = res => {
    if (/^LSDP\b/i.test(res)) return 'LSDP';
    if (/^TS-LKD\b/i.test(res)) return 'TSLKD';
    if (/^PPNA\b/i.test(res)) return 'PPNA';
    if (/^DSVL\b/i.test(res)) return 'DSVL';
    if (/^LS\b/i.test(res)) return 'LS';
    if (/^LVŽS\b/i.test(res)) return 'LVZS';
    if (/^LLRA/i.test(res)) return 'LLRA';
    if (/^NS\b/i.test(res)) return 'NS';
    if (/^PLT\b/i.test(res)) return 'PLT';
    if (/^Independent\b/i.test(res)) return 'IND';
    throw new Error('Unknown LT party: ' + res);
  };

  const partyMeta = {
    LSDP:  { name: 'โซเชียลเดโมแครต (LSDP)', short: 'LSDP', en: 'Social Democratic Party (LSDP)', color: '#DC2626' },
    TSLKD: { name: 'โฮมแลนด์ยูเนียน (TS-LKD)', short: 'TS-LKD', en: 'Homeland Union (TS-LKD)', color: '#00A59B' },
    PPNA:  { name: 'ดอว์นออฟเนมูนัส (PPNA)', short: 'PPNA', en: 'Dawn of Nemunas (PPNA)', color: '#B45309' },
    DSVL:  { name: 'เพื่อลิทัวเนีย (DSVL)', short: 'DSVL', en: 'For Lithuania (DSVL)', color: '#1E3A8A' },
    LS:    { name: 'ขบวนการเสรีนิยม (LS)', short: 'LS', en: "Liberals' Movement (LS)", color: '#F59E0B' },
    LVZS:  { name: 'เกษตรกรและสีเขียว (LVŽS)', short: 'LVŽS', en: 'Farmers and Greens Union (LVŽS)', color: '#16A34A' },
    LLRA:  { name: 'กลุ่มชาวโปแลนด์ (LLRA-KŠS)', short: 'LLRA', en: 'Electoral Action of Poles (LLRA-KŠS)', color: '#9333EA' },
    NS:    { name: 'พันธมิตรแห่งชาติ (NS)', short: 'NS', en: 'National Alliance (NS)', color: '#991B1B' },
    PLT:   { name: 'เสรีภาพและความยุติธรรม (PLT)', short: 'PLT', en: 'Freedom and Justice (PLT)', color: '#0EA5E9' },
    IND:   { name: 'อิสระ (Independent)', short: 'IND', en: 'Independent', color: '#64748B' }
  };
  const parties = {};
  for (const [k, v] of Object.entries(partyMeta)) parties[k] = { s: v.short, color: v.color };

  const i = lt.indexOf('====By constituency====');
  const tbl = lt.slice(lt.indexOf('{|', i), lt.indexOf('\n|}', i));
  const no = {}, candD = {}, districts = [], regCounts = {};
  for (const r of tbl.split(/\n\|-/).slice(2)) {
    const lines = r.split('\n').map(l => l.trim()).filter(l => /^[!|]/.test(l));
    const mNum = lines[0]?.match(/^!\s*(?:rowspan="[^"]*"\s*\|)?\s*(\d+)\./);
    if (!mNum) continue;
    const num = +mNum[1];
    if (num > 70) continue; // exclude #71 Worldwide diaspora SMD
    const reg = SMD_TO_COUNTY[num];
    if (!reg) throw new Error('Unmapped LT SMD #' + num);
    const cname = cleanLT(lines[1]?.replace(/^!\s*(?:[^|]*\|)?/, '') || '');
    let mp = '', result = '';
    for (const c of lines.slice(2)) {
      if (/bgcolor/i.test(c)) continue;
      if (/hold|gain|wins|formerly/i.test(c)) result = cleanLT(c.replace(/^\|\s*(?:rowspan="[^"]*"\s*\|)?/, ''));
      if (/'''/.test(c)) mp = cleanLT(c.replace(/^\|(?:[^|]*\|)?/, ''));
    }
    const code = mapParty(result);
    const n = no[reg] = (no[reg] || 0) + 1;
    regCounts[reg] = regCounts[reg] || {};
    regCounts[reg][code] = (regCounts[reg][code] || 0) + 1;
    const status = /\bhold\b/i.test(result) ? `${code} hold`
      : /\bgain from\s+(.+)$/i.test(result) ? `${code} gain from ${result.match(/\bgain from\s+(.+)$/i)[1]}` : '';
    candD[reg + '|' + n] = {
      e: 0, t: 0, v: 100,
      u: 'https://en.wikipedia.org/wiki/2024_Lithuanian_parliamentary_election#By_constituency',
      c: [[mp, '', code, 100, 0, /\bhold\b|formerly/i.test(result) ? 1 : 0]],
      n: [
        `เขตเลือกตั้งเดี่ยวระบบ 2 รอบ (#${num} ${cname}) · ส.ส. ผู้ได้รับเลือก: ${mp} (${result})`,
        `Single-member two-round constituency (#${num} ${cname}) · Elected MP: ${mp} (${result}).`
      ]
    };
    districts.push({ region: reg, no: n, name: `#${num} · ${cname}`, winner: mp, code, ...(status ? { status } : {}) });
  }
  if (districts.length !== 70) throw new Error(`LT-2024l expected 70 domestic SMDs, got ${districts.length}`);

  const regionStats = {};
  for (const r of gWin.EWORLD_COUNTRY_GEO.lt.regions) {
    const cnts = regCounts[r.id] || {};
    const mix = Object.entries(cnts).sort((a, b) => b[1] - a[1]).map(([code, seats]) => ({ code, seats }));
    const tot = mix.reduce((s, m) => s + m.seats, 0);
    regionStats[r.id] = {
      winner: mix[0]?.code || 'LSDP', seats: tot, mix,
      candidates: mix.map(m => ({ code: m.code, name: partyMeta[m.code].name, nameEn: partyMeta[m.code].en, seats: m.seats, pct: r1(m.seats / tot) }))
    };
  }
  const ltData = {
    country: 'lt', year: '2024l', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งสภาเซมัส ลิทัวเนีย 2024 (141 ที่นั่ง · 70 เขตในประเทศ)',
    titleEn: '2024 Lithuanian Seimas Election (141 seats · 70 domestic SMDs)',
    dateTh: '13 & 27 ต.ค. 2024', dateEn: '13 & 27 Oct 2024',
    totalSeats: 141, majority: 71, turnout: 52.18,
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Lithuanian_parliamentary_election',
    noteTh: 'พรรคโซเชียลเดโมแครต (LSDP) พลิกชนะถล่มทลาย 52 ที่นั่ง (+39) โค่นรัฐบาล TS-LKD (28 ที่นั่ง) แผนที่แสดง 70 เขตเลือกตั้งเดี่ยวใน 10 มณฑล (ไม่รวมเขต #71 ชาวลิทัวเนียต่างแดนที่ TS-LKD ชนะ)',
    noteEn: 'Social Democrats (LSDP) won a landslide 52 of 141 Seimas seats (+39), defeating TS-LKD (28). Map details all 70 domestic single-member constituencies across 10 counties (excluding #71 Worldwide diaspora).',
    partyMeta,
    standings: [
      { code: 'LSDP', total: 52, smd: 34, pr: 18, pct: 19.70, votes: 240503 },
      { code: 'TSLKD', total: 28, smd: 11, pr: 17, pct: 18.35, votes: 224026 },
      { code: 'PPNA', total: 20, smd: 6, pr: 14, pct: 15.26, votes: 186305 },
      { code: 'DSVL', total: 14, smd: 6, pr: 8, pct: 9.40, votes: 114792 },
      { code: 'LS', total: 12, smd: 5, pr: 7, pct: 7.85, votes: 95868 },
      { code: 'LVZS', total: 8, smd: 2, pr: 6, pct: 7.16, votes: 87374 },
      { code: 'LLRA', total: 3, smd: 3, pr: 0, pct: 3.96, votes: 48288 },
      { code: 'IND', total: 2, smd: 2, pr: 0, pct: 0 },
      { code: 'NS', total: 1, smd: 1, pr: 0, pct: 2.93, votes: 35726 },
      { code: 'PLT', total: 1, smd: 1, pr: 0, pct: 0.77, votes: 9367 }
    ],
    regionStats, districts, distUnitEn: 'SMDs'
  };
  console.log(`LT-2024L (NEW PARL): ${districts.length}/70 domestic SMDs across 10 counties · 70 named MPs`);
  writeCountry('lt', '2024l', ltData, {
    src: 'https://en.wikipedia.org/wiki/2024_Lithuanian_parliamentary_election', page: 'https://en.wikipedia.org/',
    srcTh: 'รายชื่อ ส.ส. เขตเดี่ยว 70 เขตในประเทศ ลิทัวเนีย 2024 (VRK / วิกิพีเดีย)', srcEn: 'elected MPs across 70 domestic SMDs (VRK Lithuania / Wikipedia)',
    validTh: 'ที่นั่งผู้ชนะ (×100)', validEn: 'Winning seat (×100)',
    parties, d: candD
  }, 'ผลเลือกตั้งสภาเซมัส ลิทัวเนีย 2024 (10 มณฑล · 70 เขตในประเทศ · 141 ที่นั่ง)', 'รายชื่อ ส.ส. เขตเดี่ยว ลิทัวเนีย 2024 (70 เขต)');
}

/* 2) ASIA & MIDDLE EAST PRESIDENTIAL (8) */
buildPresVotes('id', '2024', 'provinces',
  'ผลเลือกตั้ง ปธน. รายจังหวัด อินโดนีเซีย 2024 (KPU / วิกิพีเดีย)', 'provincial results across 34 provinces (KPU Indonesia / Wikipedia)',
  'ผลเลือกตั้ง ปธน. อินโดนีเซีย 2024 (34 จังหวัด · 3 คู่ชิง)', 'คะแนน ปธน. รายจังหวัด อินโดนีเซีย 2024 (34 จังหวัด)');
buildPresVotes('ph', '2022', 'regions',
  'ผลเลือกตั้ง ปธน. รายภูมิภาค ฟิลิปปินส์ 2022 (COMELEC / Congress Canvass)', 'regional canvass results across 17 regions (COMELEC / Congress)',
  'ผลเลือกตั้ง ปธน. ฟิลิปปินส์ 2022 (17 ภูมิภาค)', 'คะแนน ปธน. รายภูมิภาค ฟิลิปปินส์ 2022 (17 ภูมิภาค)');

/* Turkey (tr-2023) enriched with Round 1 4-candidate YSK CSV notes for all 81 provinces! */
{
  const csv = fs.readFileSync(path.join(OLD, 'batch3/tr-2023-secim.csv'), 'utf8').trim().split(/\r?\n/).slice(1);
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[^a-z]/g, '');
  const trR1 = {};
  for (const line of csv) {
    const p = line.split(',');
    let k = norm(p[0]);
    if (k === 'afyon') k = 'afyonkarahisar';
    if (k === 'ktahya') k = 'kutahya';
    const parseDot = s => parseInt(String(s || '0').replace(/\./g, ''), 10) || 0;
    trR1[k] = {
      rtePct: p[5], rteV: parseDot(p[6]),
      kkPct: p[7], kkV: parseDot(p[8]),
      miPct: p[9], miV: parseDot(p[10]),
      soPct: p[11], soV: parseDot(p[12])
    };
  }
  buildPresVotes('tr', '2023', 'provinces',
    'ผลเลือกตั้ง ปธน. รอบ 2 + รอบ 1 รายจังหวัด ตุรกี 2023 (YSK)', 'runoff & R1 results across 81 provinces (YSK Turkey)',
    'ผลเลือกตั้ง ปธน. ตุรกี 2023 (81 จังหวัด · รอบ 2 พร้อมเทียบ รอบ 1)', 'คะแนน ปธน. รายจังหวัด ตุรกี 2023 (81 จังหวัด)',
    {
      extraNote: r => {
        const d = trR1[norm(r.en)];
        if (!d) return null;
        return [
          `รอบแรก: Erdoğan ${d.rtePct}% (${d.rteV.toLocaleString('en-US')}) · Kılıçdaroğlu ${d.kkPct}% (${d.kkV.toLocaleString('en-US')}) · Oğan ${d.soPct}% (${d.soV.toLocaleString('en-US')}) · İnce ${d.miPct}%`,
          `Round 1: Erdoğan ${d.rtePct}% (${d.rteV.toLocaleString('en-US')}), Kılıçdaroğlu ${d.kkPct}% (${d.kkV.toLocaleString('en-US')}), Oğan ${d.soPct}% (${d.soV.toLocaleString('en-US')}), İnce ${d.miPct}%.`
        ];
      }
    });
}

buildPresVotes('lk', '2024', 'electoral districts',
  'ผลเลือกตั้ง ปธน. รายเขตเลือกตั้ง ศรีลังกา 2024 (EC Sri Lanka / วิกิพีเดีย)', 'results across 22 electoral districts (EC Sri Lanka / Wikipedia)',
  'ผลเลือกตั้ง ปธน. ศรีลังกา 2024 (22 เขตเลือกตั้ง)', 'คะแนน ปธน. รายเขตเลือกตั้ง ศรีลังกา 2024 (22 เขต)');
buildPresVotes('mv', '2023', 'atolls/cities',
  'ผลเลือกตั้ง ปธน. รอบ 2 รายอะทอลล์ มัลดีฟส์ 2023 (ECM / วิกิพีเดีย)', 'runoff results across 21 atolls & cities (ECM Maldives / Wikipedia)',
  'ผลเลือกตั้ง ปธน. มัลดีฟส์ 2023 (21 อะทอลล์/เมือง · รอบ 2)', 'คะแนน ปธน. รายอะทอลล์ มัลดีฟส์ 2023 (21 เขต)');
buildPresVotes('ir', '2024', 'provinces',
  'ผลเลือกตั้ง ปธน. รอบ 2 รายจังหวัด อิหร่าน 2024 (กระทรวงมหาดไทย / วิกิพีเดีย)', 'runoff results across 31 provinces (MOI Iran / Wikipedia)',
  'ผลเลือกตั้ง ปธน. อิหร่าน 2024 (31 จังหวัด · รอบ 2)', 'คะแนน ปธน. รายจังหวัด อิหร่าน 2024 (31 จังหวัด)');
buildPresVotes('kz', '2022', 'regions/cities',
  'ผลเลือกตั้ง ปธน. รายแคว้น คาซัคสถาน 2022 (CEC / วิกิพีเดีย · ครบ 7 ตัวเลือก)', 'results across 16 regions/cities (CEC Kazakhstan / Wikipedia)',
  'ผลเลือกตั้ง ปธน. คาซัคสถาน 2022 (16 แคว้น/เมือง · 7 ตัวเลือก)', 'คะแนน ปธน. รายแคว้น คาซัคสถาน 2022 (16 แคว้น)');
buildPresVotes('az', '2024', 'national constituency',
  'ผลเลือกตั้ง ปธน. ระดับชาติ อาเซอร์ไบจาน 2024 (CEC / วิกิพีเดีย)', 'national results (CEC Azerbaijan / Wikipedia)',
  'ผลเลือกตั้ง ปธน. อาเซอร์ไบจาน 2024 (ระดับชาติ · 6 ผู้สมัคร)', 'คะแนน ปธน. อาเซอร์ไบจาน 2024 (6 ผู้สมัคร)');
