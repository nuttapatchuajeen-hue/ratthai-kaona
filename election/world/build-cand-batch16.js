/* election/world/build-cand-batch16.js — ชุดสุดท้าย! แอฟริกาครบทุกประเทศที่เหลือ (17 ประเทศ -> ครบ 100% ทั้งโลก 165/165 ประเทศ + ไทย th แยกแอป 400 เขต!)
   ประเทศ (17): ng-2023, ke-2022, gh-2024, zw-2023, dz-2024, tn-2024, mr-2024, zm-2026, gm-2026, sl-2023,
                rw-2024, cm-2025, eg-2023, cf-2025, tz-2025, gn-2025, cg-2026
   ใช้: node build-cand-batch16.js */
const fs = require('fs'), path = require('path');
const r1 = x => Math.round(x * 1000) / 10;

function writeCountry(cc, yr, data, candObj, headerTh, candHeaderTh) {
  fs.writeFileSync(path.join(__dirname, `data/${cc}-${yr}.js`),
    `/* world/data/${cc}-${yr}.js — ${headerTh} รายเขตสร้างจาก build-cand-batch16.js */\n` +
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

/* AFRICA SUB-NATIONAL EXACT VOTES (10) */
buildPresVotes('ng', '2023', 'states/FCT',
  'ผลเลือกตั้ง ปธน. รายรัฐ ไนจีเรีย 2023 (INEC / วิกิพีเดีย)', 'results across 37 states & FCT (INEC Nigeria / Wikipedia)',
  'ผลเลือกตั้ง ปธน. ไนจีเรีย 2023 (37 รัฐ/FCT · 4 ผู้สมัครหลัก)', 'คะแนน ปธน. รายรัฐ ไนจีเรีย 2023 (37 รัฐ)');
buildPresVotes('ke', '2022', 'counties',
  'ผลเลือกตั้ง ปธน. รายเทศมณฑล เคนยา 2022 (IEBC / วิกิพีเดีย)', 'results across 47 counties (IEBC Kenya / Wikipedia)',
  'ผลเลือกตั้ง ปธน. เคนยา 2022 (47 เทศมณฑล · 4 ผู้สมัคร)', 'คะแนน ปธน. รายเทศมณฑล เคนยา 2022 (47 เทศมณฑล)');
buildPresVotes('gh', '2024', 'regions',
  'ผลเลือกตั้ง ปธน. รายภูมิภาค กานา 2024 (EC Ghana / วิกิพีเดีย)', 'results across 16 regions (EC Ghana / Wikipedia)',
  'ผลเลือกตั้ง ปธน. กานา 2024 (16 ภูมิภาค)', 'คะแนน ปธน. รายภูมิภาค กานา 2024 (16 ภูมิภาค)');
buildPresVotes('zw', '2023', 'provinces',
  'ผลเลือกตั้ง ปธน. รายจังหวัด ซิมบับเว 2023 (ZEC / วิกิพีเดีย)', 'results across 10 provinces (ZEC Zimbabwe / Wikipedia)',
  'ผลเลือกตั้ง ปธน. ซิมบับเว 2023 (10 จังหวัด · 5 ผู้สมัคร)', 'คะแนน ปธน. รายจังหวัด ซิมบับเว 2023 (10 จังหวัด)');
buildPresVotes('dz', '2024', 'wilayas',
  'ผลเลือกตั้ง ปธน. รายจังหวัด แอลจีเรีย 2024 (ANIE / วิกิพีเดีย)', 'results across 48 wilayas (ANIE Algeria / Wikipedia)',
  'ผลเลือกตั้ง ปธน. แอลจีเรีย 2024 (48 จังหวัด · 3 ผู้สมัคร)', 'คะแนน ปธน. รายจังหวัด แอลจีเรีย 2024 (48 จังหวัด)');
buildPresVotes('tn', '2024', 'governorates',
  'ผลเลือกตั้ง ปธน. รายจังหวัด ตูนิเซีย 2024 (ISIE / วิกิพีเดีย)', 'results across 24 governorates (ISIE Tunisia / Wikipedia)',
  'ผลเลือกตั้ง ปธน. ตูนิเซีย 2024 (24 จังหวัด · 3 ผู้สมัคร)', 'คะแนน ปธน. รายจังหวัด ตูนิเซีย 2024 (24 จังหวัด)');
buildPresVotes('mr', '2024', 'regions',
  'ผลเลือกตั้ง ปธน. รายภูมิภาค มอริเตเนีย 2024 (CENI / วิกิพีเดีย · ครบ 7 ผู้สมัคร)', 'results across 13 regions (CENI Mauritania / Wikipedia)',
  'ผลเลือกตั้ง ปธน. มอริเตเนีย 2024 (13 ภูมิภาค · 7 ผู้สมัคร)', 'คะแนน ปธน. รายภูมิภาค มอริเตเนีย 2024 (13 ภูมิภาค)');
buildPresVotes('zm', '2026', 'provinces',
  'ผลเลือกตั้ง ปธน. รายจังหวัด แซมเบีย 2026 (ECZ / วิกิพีเดีย)', 'results across 10 provinces (ECZ Zambia / Wikipedia)',
  'ผลเลือกตั้ง ปธน. แซมเบีย 2026 (10 จังหวัด)', 'คะแนน ปธน. รายจังหวัด แซมเบีย 2026 (10 จังหวัด)');
buildPresVotes('gm', '2026', 'regions',
  'ผลเลือกตั้ง ปธน. รายภูมิภาค แกมเบีย 2026 (IEC / วิกิพีเดีย · 5 ผู้สมัคร)', 'results across 7 regions (IEC Gambia / Wikipedia)',
  'ผลเลือกตั้ง ปธน. แกมเบีย 2026 (7 ภูมิภาค · 5 ผู้สมัคร)', 'คะแนน ปธน. รายภูมิภาค แกมเบีย 2026 (7 ภูมิภาค)');
buildPresVotes('sl', '2023', 'provinces',
  'ผลเลือกตั้ง ปธน. รายภูมิภาค เซียร์ราลีโอน 2023 (ECSL / วิกิพีเดีย)', 'results across 4 provinces (ECSL Sierra Leone / Wikipedia)',
  'ผลเลือกตั้ง ปธน. เซียร์ราลีโอน 2023 (4 ภูมิภาค)', 'คะแนน ปธน. รายภูมิภาค เซียร์ราลีโอน 2023 (4 ภูมิภาค)');

/* AFRICA SUB-NATIONAL SHARES (2) */
buildPresPct('rw', '2024', 'provinces',
  'ผลเลือกตั้ง ปธน. รายจังหวัด รวันดา 2024 (NEC / วิกิพีเดีย)', 'vote shares across 5 provinces (NEC Rwanda / Wikipedia)',
  'ผลเลือกตั้ง ปธน. รวันดา 2024 (5 จังหวัด · 3 ผู้สมัคร)', 'สัดส่วน ปธน. รายจังหวัด รวันดา 2024 (5 จังหวัด)');
buildPresPct('cm', '2025', 'regions',
  'ผลเลือกตั้ง ปธน. รายภูมิภาค แคเมอรูน 2025 (ELECAM / วิกิพีเดีย)', 'vote shares across 10 regions (ELECAM Cameroon / Wikipedia)',
  'ผลเลือกตั้ง ปธน. แคเมอรูน 2025 (10 ภูมิภาค)', 'สัดส่วน ปธน. รายภูมิภาค แคเมอรูน 2025 (10 ภูมิภาค)');

/* AFRICA NATIONAL EXACT VOTES (5) */
buildPresVotes('eg', '2023', 'national constituency',
  'ผลเลือกตั้ง ปธน. ระดับชาติ อียิปต์ 2023 (NEA / วิกิพีเดีย)', 'national results (NEA Egypt / Wikipedia)',
  'ผลเลือกตั้ง ปธน. อียิปต์ 2023 (ระดับชาติ · 4 ผู้สมัคร)', 'คะแนน ปธน. อียิปต์ 2023 (4 ผู้สมัคร)');
buildPresVotes('cf', '2025', 'national constituency',
  'ผลเลือกตั้ง ปธน. ระดับชาติ สาธารณรัฐแอฟริกากลาง 2025 (ANE / วิกิพีเดีย)', 'national results (ANE CAR / Wikipedia)',
  'ผลเลือกตั้ง ปธน. แอฟริกากลาง 2025 (ระดับชาติ · 6 ตัวเลือก)', 'คะแนน ปธน. แอฟริกากลาง 2025 (6 ตัวเลือก)');
buildPresVotes('tz', '2025', 'national constituency',
  'ผลเลือกตั้ง ปธน. ระดับชาติ แทนซาเนีย 2025 (INEC / วิกิพีเดีย)', 'national results (INEC Tanzania / Wikipedia)',
  'ผลเลือกตั้ง ปธน. แทนซาเนีย 2025 (ระดับชาติ · 5 ตัวเลือก)', 'คะแนน ปธน. แทนซาเนีย 2025 (5 ตัวเลือก)');
buildPresVotes('gn', '2025', 'national constituency',
  'ผลเลือกตั้ง ปธน. ระดับชาติ กินี 2025 (DGE / วิกิพีเดีย)', 'national results (DGE Guinea / Wikipedia)',
  'ผลเลือกตั้ง ปธน. กินี 2025 (ระดับชาติ · 5 ตัวเลือก)', 'คะแนน ปธน. กินี 2025 (5 ตัวเลือก)');
buildPresVotes('cg', '2026', 'national constituency',
  'ผลเลือกตั้ง ปธน. ระดับชาติ คองโก-บราซซาวิล 2026 (CNEI / วิกิพีเดีย)', 'national results (CNEI Republic of the Congo / Wikipedia)',
  'ผลเลือกตั้ง ปธน. คองโก-บราซซาวิล 2026 (ระดับชาติ · 6 ตัวเลือก)', 'คะแนน ปธน. คองโก-บราซซาวิล 2026 (6 ตัวเลือก)');
