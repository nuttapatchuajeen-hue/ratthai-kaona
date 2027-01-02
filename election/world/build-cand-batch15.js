/* election/world/build-cand-batch15.js — ระบบประธานาธิบดี ชุดที่ 2: ลาตินอเมริกาครบทุกประเทศ (16 ประเทศ -> ปิดจ็อบทวีปอเมริกา 100%!)
   ประเทศ (16): br-2026, ar-2023, co-2026, pe-2026, cl-2025, uy-2024, bo-2025, ec-2025,
                py-2023, ve-2024, cr-2026, sv-2024, hn-2025, gt-2023, pa-2024, ni-2021
   ใช้: node build-cand-batch15.js */
const fs = require('fs'), path = require('path');
const r1 = x => Math.round(x * 1000) / 10;

function writeCountry(cc, yr, data, candObj, headerTh, candHeaderTh) {
  fs.writeFileSync(path.join(__dirname, `data/${cc}-${yr}.js`),
    `/* world/data/${cc}-${yr}.js — ${headerTh} รายเขตสร้างจาก build-cand-batch15.js */\n` +
    `window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['${cc}-${yr}']=${JSON.stringify(data)};\n`);
  fs.writeFileSync(path.join(__dirname, `data/${cc}-${yr}-cand.js`),
    `/* world/data/${cc}-${yr}-cand.js — ${candHeaderTh} */\n` +
    `window.EWORLD_CAND=window.EWORLD_CAND||{};window.EWORLD_CAND['${cc}-${yr}']=${JSON.stringify(candObj)};\n`);
}

function cleanCandName(c, partyMeta) {
  return (c.nameEn || partyMeta[c.code]?.en || c.name || c.code).trim();
}

function buildPresVotes(cc, yr, unitEn, srcTh, srcEn, headerTh, candHeaderTh) {
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, `data/${cc}-${yr}.js`), 'utf8'))(win);
  const data = win.EWORLD_DATA[`${cc}-${yr}`];
  const gWin = {}; new Function('window', fs.readFileSync(path.join(__dirname, `geo/${cc}.js`), 'utf8'))(gWin);
  const parties = {};
  for (const [k, v] of Object.entries(data.partyMeta)) parties[k] = { s: k === 'OTH' ? 'Others' : (v.short || k), color: v.color };
  const candD = {}, districts = [];
  for (const r of gWin.EWORLD_COUNTRY_GEO[cc].regions) {
    const rs = data.regionStats[r.id];
    const rows = (rs?.candidates || []).filter(c => c.votes > 0);
    if (!rows.length) continue;
    const major = rows.filter(c => c.code !== 'OTH').sort((a, b) => b.votes - a.votes);
    const allC = [...major, ...rows.filter(c => c.code === 'OTH')];
    const sumV = allC.reduce((a, b) => a + b.votes, 0);
    const valid = Math.max(rs.totalVotes || 0, sumV);
    const w = major[0] || allC[0], ru = major[1] || allC[1] || null;
    const extraTh = rs.noteTh ? ` · ${rs.noteTh}` : '';
    const extraEn = rs.noteEn ? ` ${rs.noteEn}` : '';
    candD[r.id + '|1'] = {
      e: 0, t: rs.turnout || 0, v: valid, u: data.sourceUrl,
      c: allC.map(c => [cleanCandName(c, data.partyMeta), '', c.code, c.votes, 0, 0]),
      n: [
        `ผลคะแนนเลือกตั้งประธานาธิบดีใน${r.th || r.en} · รวม ${valid.toLocaleString('en-US')} คะแนน${rs.turnout ? ` · ใช้สิทธิ ${rs.turnout}%` : ''}${extraTh}`,
        `Presidential vote totals in ${r.en} · ${valid.toLocaleString('en-US')} valid votes${rs.turnout ? ` · ${rs.turnout}% turnout` : ''}.${extraEn}`
      ]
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

/* SOUTH AMERICA (10) */
buildPresVotes('br', '2026', 'states/DF',
  'ผลเลือกตั้ง ปธน. รายรัฐ บราซิล 2026 (TSE / วิกิพีเดีย)', 'results across 27 states & DF (TSE Brazil / Wikipedia)',
  'ผลเลือกตั้ง ปธน. บราซิล 2026 (27 รัฐ/เขตสหพันธรัฐ)', 'คะแนน ปธน. รายรัฐ บราซิล 2026 (27 รัฐ)');
buildPresVotes('ar', '2023', 'provinces/CABA',
  'ผลเลือกตั้ง ปธน. รอบ 2 รายจังหวัด อาร์เจนตินา 2023 (DINE / วิกิพีเดีย)', 'runoff results across 24 provinces/CABA (DINE Argentina / Wikipedia)',
  'ผลเลือกตั้ง ปธน. อาร์เจนตินา 2023 (24 จังหวัด/เมืองหลวง · รอบ 2)', 'คะแนน ปธน. รายจังหวัด อาร์เจนตินา 2023 (24 จังหวัด)');
buildPresVotes('co', '2026', 'departments/DC',
  'ผลเลือกตั้ง ปธน. รายจังหวัด โคลอมเบีย 2026 (Registraduría / วิกิพีเดีย)', 'results across 33 departments & Bogotá (Registraduría / Wikipedia)',
  'ผลเลือกตั้ง ปธน. โคลอมเบีย 2026 (33 จังหวัด/โบโกตา)', 'คะแนน ปธน. รายจังหวัด โคลอมเบีย 2026 (33 จังหวัด)');
buildPresVotes('pe', '2026', 'regions',
  'ผลเลือกตั้ง ปธน. รายภูมิภาค เปรู 2026 (ONPE / วิกิพีเดีย)', 'results across 25 regions (ONPE Peru / Wikipedia)',
  'ผลเลือกตั้ง ปธน. เปรู 2026 (25 ภูมิภาค)', 'คะแนน ปธน. รายภูมิภาค เปรู 2026 (25 ภูมิภาค)');
buildPresVotes('cl', '2025', 'regions',
  'ผลเลือกตั้ง ปธน. รอบ 2 รายแคว้น ชิลี 2025 (SERVEL / วิกิพีเดีย)', 'runoff results across 16 regions (SERVEL Chile / Wikipedia)',
  'ผลเลือกตั้ง ปธน. ชิลี 2025 (16 แคว้น · รอบ 2)', 'คะแนน ปธน. รายแคว้น ชิลี 2025 (16 แคว้น)');
buildPresVotes('uy', '2024', 'departments',
  'ผลเลือกตั้ง ปธน. รอบ 2 รายจังหวัด อุรุกวัย 2024 (Corte Electoral / วิกิพีเดีย)', 'runoff results across 19 departments (Corte Electoral / Wikipedia)',
  'ผลเลือกตั้ง ปธน. อุรุกวัย 2024 (19 จังหวัด · รอบ 2)', 'คะแนน ปธน. รายจังหวัด อุรุกวัย 2024 (19 จังหวัด)');
buildPresVotes('bo', '2025', 'departments',
  'ผลเลือกตั้ง ปธน. รอบ 2 รายจังหวัด โบลิเวีย 2025 (OEP / วิกิพีเดีย)', 'runoff results across 9 departments (OEP Bolivia / Wikipedia)',
  'ผลเลือกตั้ง ปธน. โบลิเวีย 2025 (9 จังหวัด · รอบ 2)', 'คะแนน ปธน. รายจังหวัด โบลิเวีย 2025 (9 จังหวัด)');
buildPresPct('ec', '2025', 'provinces',
  'ผลเลือกตั้ง ปธน. รอบ 2 รายจังหวัด เอกวาดอร์ 2025 (CNE / วิกิพีเดีย)', 'runoff shares across 24 provinces (CNE Ecuador / Wikipedia)',
  'ผลเลือกตั้ง ปธน. เอกวาดอร์ 2025 (24 จังหวัด · รอบ 2)', 'สัดส่วน ปธน. รายจังหวัด เอกวาดอร์ 2025 (24 จังหวัด)');
buildPresVotes('py', '2023', 'departments/DC',
  'ผลเลือกตั้ง ปธน. รายจังหวัด ปารากวัย 2023 (TSJE / วิกิพีเดีย)', 'results across 18 departments/Asunción (TSJE Paraguay / Wikipedia)',
  'ผลเลือกตั้ง ปธน. ปารากวัย 2023 (18 จังหวัด · 3 ผู้สมัครหลัก)', 'คะแนน ปธน. รายจังหวัด ปารากวัย 2023 (18 จังหวัด)');
buildPresVotes('ve', '2024', 'states/DC',
  'ผลเลือกตั้ง ปธน. รายรัฐ เวเนซุเอลา 2024 (Macedo / ใบขีดคะแนนฝ่ายค้าน / วิกิพีเดีย)', 'results across 24 states & DC (Tally-sheet count / Wikipedia)',
  'ผลเลือกตั้ง ปธน. เวเนซุเอลา 2024 (24 รัฐ/เขตเมืองหลวง)', 'คะแนน ปธน. รายรัฐ เวเนซุเอลา 2024 (24 รัฐ)');

/* CENTRAL AMERICA (6) */
buildPresPct('cr', '2026', 'provinces',
  'ผลเลือกตั้ง ปธน. รายจังหวัด คอสตาริกา 2026 (TSE / วิกิพีเดีย)', 'vote shares across 7 provinces (TSE Costa Rica / Wikipedia)',
  'ผลเลือกตั้ง ปธน. คอสตาริกา 2026 (7 จังหวัด · 4 ผู้สมัคร)', 'สัดส่วน ปธน. รายจังหวัด คอสตาริกา 2026 (7 จังหวัด)');
buildPresVotes('sv', '2024', 'departments',
  'ผลเลือกตั้ง ปธน. รายจังหวัด เอลซัลวาดอร์ 2024 (TSE / วิกิพีเดีย)', 'results across 14 departments (TSE El Salvador / Wikipedia)',
  'ผลเลือกตั้ง ปธน. เอลซัลวาดอร์ 2024 (14 จังหวัด · 3 ผู้สมัครหลัก)', 'คะแนน ปธน. รายจังหวัด เอลซัลวาดอร์ 2024 (14 จังหวัด)');
buildPresVotes('hn', '2025', 'departments',
  'ผลเลือกตั้ง ปธน. รายจังหวัด ฮอนดูรัส 2025 (CNE / วิกิพีเดีย)', 'results across 18 departments (CNE Honduras / Wikipedia)',
  'ผลเลือกตั้ง ปธน. ฮอนดูรัส 2025 (18 จังหวัด · 5 ผู้สมัคร)', 'คะแนน ปธน. รายจังหวัด ฮอนดูรัส 2025 (18 จังหวัด)');
buildPresVotes('gt', '2023', 'departments',
  'ผลเลือกตั้ง ปธน. รอบ 2 รายจังหวัด กัวเตมาลา 2023 (TSE / วิกิพีเดีย)', 'runoff results across 22 departments (TSE Guatemala / Wikipedia)',
  'ผลเลือกตั้ง ปธน. กัวเตมาลา 2023 (22 จังหวัด · รอบ 2)', 'คะแนน ปธน. รายจังหวัด กัวเตมาลา 2023 (22 จังหวัด)');
buildPresVotes('pa', '2024', 'provinces/comarcas',
  'ผลเลือกตั้ง ปธน. รายจังหวัด ปานามา 2024 (TE / วิกิพีเดีย)', 'results across 13 provinces/comarcas (TE Panama / Wikipedia)',
  'ผลเลือกตั้ง ปธน. ปานามา 2024 (13 จังหวัด/เขตปกครอง · 6 ผู้สมัคร)', 'คะแนน ปธน. รายจังหวัด ปานามา 2024 (13 จังหวัด)');
buildPresVotes('ni', '2021', 'national constituency',
  'ผลเลือกตั้ง ปธน. ระดับชาติ นิการากัว 2021 (CSE / วิกิพีเดีย)', 'national results (CSE Nicaragua / Wikipedia)',
  'ผลเลือกตั้ง ปธน. นิการากัว 2021 (ระดับชาติ · 6 ผู้สมัคร)', 'คะแนน ปธน. นิการากัว 2021 (6 ผู้สมัคร)');
