/* election/world/build-cand-batch10.js — สร้าง districts + *-cand.js ให้ Batch 10 (7 ประเทศยุโรป):
   1) สเปน (es-2023 · 52 จังหวัด ใน 19 แคว้นปกครองตนเอง · 350 ที่นั่งสภาผู้แทนฯ)
   2) โครเอเชีย (hr-2024 · ปีเลือกตั้งสภาใหม่ · 10 เขตในประเทศ ใน 21 มณฑล · 140/151 ที่นั่ง)
   3) โมนาโก (mc-2023 · 38 ผู้สมัครทุกคน + คะแนน Panachage จริง · 24 ส.ส.)
   4) อันดอร์รา (ad-2023 · 7 แพริช · คะแนนจริง + ผู้มีสิทธิ/Turnout · 14/28 ที่นั่ง)
   5) บอสเนียและเฮอร์เซโกวีนา (ba-2022 · 8 เขตเลือกตั้งย่อย FBiH 5 + RS 3 · Turnout ครบ)
   6) มาซิโดเนียเหนือ (mk-2024 · 6 เขตเลือกตั้ง · 120 ที่นั่ง)
   7) ซานมารีโน (sm-2024 · 9 ปราสาท/เทศบาล · คะแนนจริง + Turnout · 60 ที่นั่ง)
   ใช้: node build-cand-batch10.js <scratch dir> */
const fs = require('fs'), path = require('path');
const dir = process.argv[2];
if (!dir) { console.error('Usage: node build-cand-batch10.js <dir>'); process.exit(1); }

const b10 = JSON.parse(fs.readFileSync(path.join(dir, 'b10-eu-wiki.json'), 'utf8'));
const extra = JSON.parse(fs.readFileSync(path.join(dir, 'b10-extra.json'), 'utf8'));

const cleanCell = s => {
  let t = String(s || '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '').replace(/<ref[^>]*\/>/g, '')
    .replace(/\{\{[^}]+\}\}/g, '')
    .trim();
  const bar = t.indexOf('|');
  if (bar >= 0 && /^(?:style|align|class|scope|colspan|rowspan|width|bgcolor|data-sort)/i.test(t.slice(0, bar).trim())) {
    t = t.slice(bar + 1);
  }
  return t.replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1').replace(/<[^>]+>/g, '').replace(/'''?/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
};
const parseNum = s => +(String(s || '').replace(/[^\d]/g, '')) || 0;
const parseFloatSafe = s => +(String(s || '').replace(/,/g, '.').match(/-?\d+(?:\.\d+)?/) || [0])[0];
const r1 = x => Math.round(x * 1000) / 10;
const r2 = x => Math.round(x * 100) / 100;

function writeCountry(cc, yr, data, candObj, headerTh, candHeaderTh) {
  fs.writeFileSync(path.join(__dirname, `data/${cc}-${yr}.js`),
    `/* world/data/${cc}-${yr}.js — ${headerTh} รายเขตสร้างจาก build-cand-batch10.js */\n` +
    `window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['${cc}-${yr}']=${JSON.stringify(data)};\n`);
  fs.writeFileSync(path.join(__dirname, `data/${cc}-${yr}-cand.js`),
    `/* world/data/${cc}-${yr}-cand.js — ${candHeaderTh} */\n` +
    `window.EWORLD_CAND=window.EWORLD_CAND||{};window.EWORLD_CAND['${cc}-${yr}']=${JSON.stringify(candObj)};\n`);
}

/* 1) SPAIN (es-2023) — 52 Provincial Constituencies across 19 Autonomous Communities · 350 Seats */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/es-2023.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['es-2023'];

  const CA_TO_GEO = {
    AND: 'AN', ARA: 'AR', AST: 'AS', CAN: 'CB', CAT: 'CT', CEU: 'CE', CLM: 'CM', CVA: 'VC',
    CYL: 'CL', EXT: 'EX', GAL: 'GA', IBA: 'IB', ICA: 'CN', MAD: 'MD', MEL: 'ML', NAV: 'NC',
    PVA: 'PV', RIO: 'RI', RMU: 'MC'
  };
  const ES_COLS = ['PP', 'PSOE', 'VOX', 'SUMAR', 'ERC', 'JUNTS', 'BILDU', 'PNV', 'BNG', 'CC', 'UPN'];
  const ES_FULL = {
    PP: "People's Party (PP)", PSOE: 'Socialist Party (PSOE)', VOX: 'Vox', SUMAR: 'Sumar',
    ERC: 'ERC (Catalonia)', JUNTS: 'Junts per Catalunya', BILDU: 'EH Bildu', PNV: 'Basque Nationalist (PNV)',
    BNG: 'Galician Nationalist Bloc (BNG)', CC: 'Canarian Coalition (CC)', UPN: 'Navarrese People\'s Union (UPN)'
  };
  const parties = {
    PP: { s: 'PP', color: '#0284C7' }, PSOE: { s: 'PSOE', color: '#DC2626' }, VOX: { s: 'Vox', color: '#16A34A' },
    SUMAR: { s: 'Sumar', color: '#EC4899' }, ERC: { s: 'ERC', color: '#F59E0B' }, JUNTS: { s: 'Junts', color: '#0EA5E9' },
    BILDU: { s: 'EH Bildu', color: '#22C55E' }, PNV: { s: 'PNV', color: '#15803D' }, BNG: { s: 'BNG', color: '#60A5FA' },
    CC: { s: 'CC', color: '#EAB308' }, UPN: { s: 'UPN', color: '#1D4ED8' }, OTH: { s: 'Others', color: '#64748B' }
  };

  const es = extra.es;
  const idx = es.indexOf('Tabla de Diputados electos por candidatura y circunscripción');
  const tbl = es.slice(idx, es.indexOf('\n|}', idx));
  const rawDivs = [];
  let sumSeats = 0;

  for (const row of tbl.split(/\n\|-/).slice(2)) {
    const ls = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (ls.length < 14) continue;
    const prov = cleanCell(ls[0].slice(1)), ca = cleanCell(ls[1].slice(1));
    const geoId = CA_TO_GEO[ca];
    if (!geoId || /Total/i.test(prov)) continue;
    const totSeats = parseNum(cleanCell(ls[13].slice(1)));
    const cands = [];
    let sumP = 0;
    for (let i = 0; i < ES_COLS.length; i++) {
      const raw = ls[2 + i];
      if (!/Renglóndoble/i.test(raw)) continue;
      const pm = /\|([\d,]+)\s*%\s*\}\}/i.exec(raw);
      if (!pm) continue;
      const sm = /Renglóndoble\|\s*(?:'''?)?(\d+)/i.exec(raw);
      const seats = sm ? +sm[1] : 0;
      const pct = parseFloat(pm[1].replace(',', '.')) || 0;
      sumP += pct;
      if (pct > 0 || seats > 0) cands.push({ code: ES_COLS[i], name: ES_FULL[ES_COLS[i]], pct, seats, vScaled: Math.round(pct * 100) });
    }
    const othPct = r2(Math.max(0, 100 - sumP));
    cands.sort((a, b) => b.pct - a.pct);
    const allC = [...cands, ...(othPct >= 0.5 ? [{ code: 'OTH', name: 'Others', pct: othPct, seats: 0, vScaled: Math.round(othPct * 100) }] : [])];
    sumSeats += totSeats;
    rawDivs.push({ prov, geoId, totSeats, cands, allC });
  }
  if (rawDivs.length !== 52 || sumSeats !== 350) throw new Error(`ES-2023 check failed: ${rawDivs.length} provs, ${sumSeats} seats`);

  rawDivs.sort((a, b) => a.geoId.localeCompare(b.geoId) || a.prov.localeCompare(b.prov, 'es'));
  const no = {}, candD = {};
  data.districts = rawDivs.map(div => {
    const n = no[div.geoId] = (no[div.geoId] || 0) + 1;
    const w = div.cands[0], ru = div.cands[1];
    const cardCode = c => data.partyMeta[c] ? c : 'OTH';
    const seatStr = div.cands.filter(c => c.seats > 0).map(c => `${c.code} ${c.seats}`).join(' · ');
    candD[div.geoId + '|' + n] = {
      e: 0, t: 0, v: 10000,
      u: 'https://es.wikipedia.org/wiki/Elecciones_generales_de_Espa%C3%B1a_de_2023#Por_circunscripciones',
      c: div.allC.map(c => [c.name + (c.seats ? ` (${c.seats} seat${c.seats > 1 ? 's' : ''})` : ''), '', c.code, c.vScaled, 0, 0]),
      n: [`เขตเลือกตั้งจังหวัด (${div.totSeats} ที่นั่ง · ${seatStr}) · คอลัมน์คะแนนแสดงสัดส่วน % × 100`, `Provincial D'Hondt PR constituency (${div.totSeats} seats · ${seatStr}) · Votes column shows % × 100.`]
    };
    return {
      region: div.geoId, no: n, name: `${div.prov} (${div.totSeats})`,
      winner: w.name, code: cardCode(w.code), pct: w.pct,
      runner: ru.name, runnerCode: cardCode(ru.code), runnerPct: ru.pct
    };
  });
  console.log(`ES-2023: ${data.districts.length}/52 provinces · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} party rows · ${sumSeats}/350 seats`);
  data.distUnitEn = 'provinces';
  writeCountry('es', '2023', data, {
    src: 'https://es.wikipedia.org/wiki/Elecciones_generales_de_Espa%C3%B1a_de_2023', page: 'https://es.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายจังหวัด 52 เขต สเปน 2023 (กระทรวงมหาดไทยสเปน / วิกิพีเดีย)', srcEn: 'provincial results across 52 constituencies (Interior Ministry / Wikipedia)',
    validTh: 'ฐานสัดส่วน (×100)', validEn: 'Share basis (×100)',
    parties, d: candD
  }, 'ผลเลือกตั้งสภาสเปน 2023 (19 แคว้น · 52 จังหวัด · 350 ที่นั่ง)', 'คะแนนพรรครายจังหวัด สเปน 2023 (52 จังหวัด)');
}

/* 2) CROATIA (hr-2024) — NEW Parliamentary Year · 10 Domestic Constituencies · 140/151 Seats */
{
  const partyMeta = {
    HDZ: { short: 'สหภาพประชาธิปไตยโครเอเชีย (HDZ · เปล็นคอวิช)', en: 'Croatian Democratic Union (HDZ)', color: '#1D4ED8' },
    SDP: { short: 'แนวร่วมแม่น้ำแห่งความยุติธรรม (SDP / Rivers)', en: 'Rivers of Justice (SDP)', color: '#DC2626' },
    DP:  { short: 'ขบวนการมาตุภูมิ (DP)', en: 'Homeland Movement (DP)', color: '#1E3A8A' },
    MOST:{ short: 'พรรคสะพาน (Most–Sovereignists)', en: 'Most–Sovereignists', color: '#EA580C' },
    MOZ: { short: 'พรรคโมเชโม! (Možemo! · เขียว)', en: 'We can! (Možemo!)', color: '#16A34A' },
    IDS: { short: 'พันธมิตรท้องถิ่น (IDS / NPS)', en: 'Our Croatia (IDS / NPS)', color: '#0D9488' },
    FOC: { short: 'พรรคโฟกัส (Focus–Republic)', en: 'Focus–Republic', color: '#0EA5E9' },
    MIN: { short: 'ชนกลุ่มน้อย (8 ที่นั่งเฉพาะ)', en: 'National Minorities (8 seats)', color: '#64748B' }
  };
  const HR_PARTIES = {
    HDZ: { s: 'HDZ', color: '#1D4ED8' }, SDP: { s: 'SDP', color: '#DC2626' }, DP: { s: 'DP', color: '#1E3A8A' },
    MOST: { s: 'Most', color: '#EA580C' }, MOZ: { s: 'Možemo!', color: '#16A34A' }, IDS: { s: 'IDS/NPS', color: '#0D9488' },
    FOC: { s: 'Focus', color: '#0EA5E9' }, OTH: { s: 'Others', color: '#64748B' }
  };
  const HR_COLS = ['HDZ', 'SDP', 'DP', 'MOST', 'MOZ', 'IDS', 'FOC'];
  const HR_FULL = {
    HDZ: 'HDZ Coalition', SDP: 'Rivers of Justice (SDP)', DP: 'Homeland Movement (DP)',
    MOST: 'Most–Sovereignists', MOZ: 'Možemo!', IDS: 'Our Croatia (IDS / NPS)', FOC: 'Focus–Republic', OTH: 'Others'
  };
  const HR_DIST_META = {
    'I':    { region: 'City of Zagreb',      shared: ['City of Zagreb'], label: 'District I · Central/East Zagreb & Velika Gorica' },
    'II':   { region: 'Bjelovar-Bilogora',   shared: ['Bjelovar-Bilogora', 'Koprivnica-Križevci'], label: 'District II · Bjelovar-Bilogora, Koprivnica & East Zagreb' },
    'III':  { region: 'Varaždin',            shared: ['Varaždin', 'Međimurje', 'Krapina-Zagorje'], label: 'District III · Varaždin, Međimurje & Krapina-Zagorje' },
    'IV':   { region: 'Osijek-Baranja',      shared: ['Osijek-Baranja', 'Virovitica-Podravina'], label: 'District IV · Osijek-Baranja & Virovitica-Podravina' },
    'V':    { region: 'Vukovar-Syrmia',      shared: ['Vukovar-Syrmia', 'Brod-Posavina', 'Požega-Slavonia'], label: 'District V · Vukovar-Syrmia, Brod & Požega (Slavonia)' },
    'VI':   { region: 'Zagreb County',       shared: ['Zagreb County'], label: 'District VI · West Zagreb & Zagreb County' },
    'VII':  { region: 'Karlovac',            shared: ['Karlovac', 'Sisak-Moslavina', 'Lika-Senj'], label: 'District VII · Karlovac, Sisak-Moslavina & Lika-Senj' },
    'VIII': { region: 'Istria',              shared: ['Istria', 'Primorje-Gorski Kotar'], label: 'District VIII · Istria & Rijeka (Primorje-Gorski Kotar)' },
    'IX':   { region: 'Zadar County',        shared: ['Zadar County', 'Šibenik-Knin'], label: 'District IX · Zadar & Šibenik-Knin (North Dalmatia)' },
    'X':    { region: 'Split-Dalmatia',      shared: ['Split-Dalmatia', 'Dubrovnik-Neretva'], label: 'District X · Split-Dalmatia & Dubrovnik-Neretva' }
  };

  const hr = b10['2024 Croatian parliamentary election'].text;
  const hrC = hr.indexOf('=== Results by constituency ===');
  const hrTbl = hr.slice(hr.indexOf('{|', hrC), hr.indexOf('\n|}', hrC));
  const candD = {}, districts = [], regionStats = {};
  let sumDomSeats = 0;

  for (const row of hrTbl.split(/\n\|-/).slice(3)) {
    const ls = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (ls.length < 15) continue;
    const dId = cleanCell(ls[0].slice(1));
    const meta = HR_DIST_META[dId];
    if (!meta) continue;
    const cands = [];
    let dSeats = 0, sumP = 0;
    for (let i = 0; i < HR_COLS.length; i++) {
      const code = HR_COLS[i];
      const pct = parseFloatSafe(cleanCell(ls[1 + i * 2].slice(1)));
      const seats = parseNum(cleanCell(ls[2 + i * 2].slice(1)));
      dSeats += seats; sumP += pct;
      if (pct > 0 || seats > 0) cands.push({ code, name: HR_FULL[code], pct, seats, vScaled: Math.round(pct * 100) });
    }
    const othPct = r2(Math.max(0, 100 - sumP));
    cands.sort((a, b) => b.pct - a.pct);
    const allC = [...cands, ...(othPct >= 0.5 ? [{ code: 'OTH', name: 'Others', pct: othPct, seats: 0, vScaled: Math.round(othPct * 100) }] : [])];
    sumDomSeats += dSeats;
    const w = cands[0], ru = cands[1];
    const seatStr = cands.filter(c => c.seats > 0).map(c => `${c.code} ${c.seats}`).join(' · ');
    candD[meta.region + '|1'] = {
      e: 0, t: 0, v: 10000,
      u: 'https://en.wikipedia.org/wiki/2024_Croatian_parliamentary_election#Results_by_constituency',
      c: allC.map(c => [c.name + (c.seats ? ` (${c.seats} seat${c.seats > 1 ? 's' : ''})` : ''), '', c.code, c.vScaled, 0, 0]),
      n: [`เขตเลือกตั้งในประเทศ ${dId} (${dSeats} ที่นั่ง · ${seatStr}) · คอลัมน์คะแนนแสดงสัดส่วน % × 100`, `Domestic PR constituency ${dId} (${dSeats} seats · ${seatStr}) · Votes column shows % × 100.`]
    };
    districts.push({
      region: meta.region, no: 1, name: `${meta.label} (${dSeats})`,
      winner: w.name, code: w.code, pct: w.pct, runner: ru.name, runnerCode: ru.code, runnerPct: ru.pct
    });
    const mix = cands.filter(c => c.seats > 0).sort((a, b) => b.seats - a.seats || b.pct - a.pct).map(c => ({ code: c.code, seats: c.seats }));
    const rStat = {
      seats: dSeats, winner: w.code, mix, marginPct: r2(w.pct - ru.pct),
      candidates: cands.map(c => ({ code: c.code, name: `${partyMeta[c.code].short}${c.seats ? ' · ' + c.seats + ' ที่นั่ง' : ''}`, pct: c.pct })),
      ...(meta.shared.length > 1 ? { noteTh: `อยู่ในเขตเลือกตั้งร่วม ${meta.label} (14 ที่นั่ง)`, noteEn: `Part of shared constituency ${meta.label} (14 seats)` } : {})
    };
    for (const rid of meta.shared) regionStats[rid] = rStat;
  }
  if (districts.length !== 10 || sumDomSeats !== 140) throw new Error(`HR-2024 check failed: ${districts.length} dists, ${sumDomSeats} seats`);

  const hrData = {
    code: 'hr', year: '2024', type: 'parliamentary', metric: 'seats',
    titleTh: 'เลือกตั้งสภาผู้แทนราษฎร (Sabor) โครเอเชีย 2024', titleEn: '2024 Croatian Parliamentary Election',
    dateTh: '17 เมษายน 2024', dateEn: 'April 17, 2024',
    systemTh: 'สัดส่วนบัญชีเปิด (D’Hondt) · 10 เขตในประเทศ (เขตละ 14 = 140) + ต่างแดน 3 + ชนกลุ่มน้อย 8 = 151 ที่นั่ง',
    systemEn: 'Open-list PR (D’Hondt) · 10 domestic districts (140) + diaspora (3) + minorities (8) = 151 seats',
    noteTh: 'พรรค HDZ ของนายกฯ อังเดร เปล็นคอวิช คว้าอันดับ 1 ที่ 61 ที่นั่ง (ชนะ 8/10 เขตในประเทศ + กวาดต่างแดน 3) ก่อนจับมือพรรคขวาจัด Homeland Movement (14) จัดตั้งรัฐบาลสมัยที่ 3',
    noteEn: 'PM Andrej Plenković’s HDZ coalition won 61 seats (leading 8 of 10 domestic districts + all 3 diaspora seats) and formed a third-term coalition with Homeland Movement (14).',
    sourceUrl: 'https://en.wikipedia.org/wiki/2024_Croatian_parliamentary_election',
    sourceLabelTh: 'กกต. โครเอเชีย (DIP) / วิกิพีเดีย', sourceLabelEn: 'State Electoral Commission (DIP) / Wikipedia',
    mapCredit: 'geoBoundaries ADM1 (21 Counties)',
    totalSeats: 151, majority: 76, totalVotes: 2120779, turnout: 62.31,
    regionUnitTh: 'มณฑล', regionUnitEn: 'Counties', distUnitEn: 'electoral districts',
    partyMeta,
    standings: [
      { code: 'HDZ', seats: 61, votes: 729949, pct: 34.42 },
      { code: 'SDP', seats: 42, votes: 538748, pct: 25.40 },
      { code: 'DP', seats: 14, votes: 202714, pct: 9.56 },
      { code: 'MOST', seats: 11, votes: 169988, pct: 8.02 },
      { code: 'MOZ', seats: 10, votes: 193051, pct: 9.10 },
      { code: 'MIN', seats: 8, votes: 33914, pct: 1.60 },
      { code: 'IDS', seats: 4, votes: 73485, pct: 3.47 },
      { code: 'FOC', seats: 1, votes: 47715, pct: 2.25 }
    ],
    regionStats, districts
  };
  console.log(`HR-2024: ${districts.length}/10 domestic districts · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} party rows · ${sumDomSeats}/140 domestic seats · ${Object.keys(regionStats).length}/21 counties`);
  writeCountry('hr', '2024', hrData, {
    src: 'https://en.wikipedia.org/wiki/2024_Croatian_parliamentary_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งสภา Sabor 10 เขต โครเอเชีย 2024 (DIP / วิกิพีเดีย)', srcEn: 'Sabor results across 10 domestic constituencies (DIP / Wikipedia)',
    validTh: 'ฐานสัดส่วน (×100)', validEn: 'Share basis (×100)',
    parties: HR_PARTIES, d: candD
  }, 'ผลเลือกตั้งสภาโครเอเชีย 2024 (21 มณฑล · 10 เขต · 151 ที่นั่ง)', 'คะแนนพรรครายเขต โครเอเชีย 2024 (10 เขต)');
}

/* 3) MONACO (mc-2023) — 38 Candidates (24 UNM Elected + 14 NIM) · Exact Panachage Votes */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/mc-2023.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['mc-2023'];
  const parties = {
    UNM: { s: 'UNM', color: data.partyMeta.UNM.color },
    NIM: { s: 'NIM', color: data.partyMeta.NIM.color }
  };
  const mc = extra.mc, idx = mc.indexOf('===By candidate===');
  const tbl = mc.slice(mc.indexOf('{|', idx), mc.indexOf('\n|}', idx));
  const cands = [];
  let curParty = 'UNM';
  for (const row of tbl.split(/\n\|-/).slice(1)) {
    const ls = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (ls.length < 2) continue;
    if (ls.some(l => /New Ideas for Monaco/i.test(l))) curParty = 'NIM';
    if (ls.some(l => /Monegasque National Union/i.test(l))) curParty = 'UNM';
    if (ls.some(l => /Source:/i.test(l))) continue;
    // Candidate cell is right before the votes cell
    let nameIdx = ls.length >= 6 ? 2 : 0;
    const rawNm = ls[nameIdx].slice(1), el = /'''/.test(rawNm);
    const name = cleanCell(rawNm), votes = parseNum(cleanCell(ls[nameIdx + 1].slice(1)));
    if (name && votes > 0) cands.push({ name, code: curParty, votes, el });
  }
  cands.sort((a, b) => b.votes - a.votes);
  const elected = cands.filter(c => c.el);
  if (cands.length !== 38 || elected.length !== 24) throw new Error(`MC-2023 check failed: ${cands.length} cands, ${elected.length} elected`);
  const validBallots = 3948, elec = 7594, turnout = r2((3948 + 146 + 254) / 7594 * 100);
  const w = cands[0], ru = cands.find(c => c.code === 'NIM');
  const candD = {
    'MC-NAT|1': {
      e: elec, t: turnout, v: validBallots,
      u: 'https://en.wikipedia.org/wiki/2023_Monegasque_general_election#By_candidate',
      c: cands.map(c => [c.name, '', c.code, c.votes, 0, 0]),
      n: [
        `เขตเลือกตั้งระดับชาติเดียว (24 ที่นั่งระบบ Panachage · ผู้มีสิทธิ 1 คนเลือกได้สูงสุด 24 ชื่อ) · บัญชี UNM กวาดเรียบครบทั้ง 24 ที่นั่ง (อันดับ 1–24 ได้รับเลือกทุกคน) · % คิดเทียบจำนวนบัตรดี 3,948 ใบ`,
        `Single nationwide constituency (24 seats, panachage voting — up to 24 votes per voter) · UNM swept all 24 seats (top 24 elected) · % is share of 3,948 valid ballots.`
      ]
    }
  };
  data.districts = [{
    region: 'MC-NAT', no: 1, name: 'Principality of Monaco (24)',
    winner: `${w.name} +23 MPs`, code: 'UNM', votes: w.votes, pct: r1(w.votes / validBallots),
    runner: ru.name, runnerCode: 'NIM', runnerPct: r1(ru.votes / validBallots), lead: w.votes - ru.votes
  }];
  console.log(`MC-2023: 1 national constituency · ${cands.length}/38 candidates · ${elected.length}/24 elected MPs`);
  data.distUnitEn = 'constituency';
  writeCountry('mc', '2023', data, {
    src: 'https://en.wikipedia.org/wiki/2023_Monegasque_general_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายผู้สมัคร โมนาโก 2023 (Journal de Monaco / วิกิพีเดีย)', srcEn: 'candidate results (Journal de Monaco / Wikipedia)',
    validTh: 'บัตรดี (เลือกได้ 24 คน)', validEn: 'Valid ballots (24 votes each)',
    parties, d: candD
  }, 'ผลเลือกตั้งสภาแห่งชาติโมนาโก 2023 (38 ผู้สมัคร · 24 ที่นั่ง)', 'คะแนนผู้สมัครรายคน โมนาโก 2023 (38 ผู้สมัคร)');
}

/* 4) ANDORRA (ad-2023) — 7 Parish Constituencies · 14 Parish Seats (+14 PR = 28) */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/ad-2023.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['ad-2023'];
  const gWin = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'geo/ad.js'), 'utf8'))(gWin);
  const AD_ELEC = { ALV: 8693, CAN: 1199, ENC: 4341, ESC: 5863, LMA: 3483, ORD: 1903, SJL: 4476 };
  const AD_FULL = {
    DA: 'Democrats for Andorra (DA)', CONC: 'Concord (Concòrdia)', PS: 'Social Democrats (PS–SDP)',
    AE: 'Andorra Forward (AE)', CC: 'Committed Citizens (CC–DA)', ACC: 'Action for Andorra (Acció)'
  };
  const parties = {};
  for (const [k, v] of Object.entries(data.partyMeta)) parties[k] = { s: k === 'CONC' ? 'Concòrdia' : k, color: v.color };

  const candD = {};
  data.districts = gWin.EWORLD_COUNTRY_GEO.ad.regions.map(r => {
    const rs = data.regionStats[r.id];
    const cands = [...rs.candidates].sort((a, b) => b.votes - a.votes);
    const w = cands[0], ru = cands[1];
    const seatStr = (rs.mix || []).map(m => `${m.code} ${m.seats}`).join(' · ');
    candD[r.id + '|1'] = {
      e: AD_ELEC[r.id] || 0, t: rs.turnout || 0, v: rs.totalVotes,
      u: 'https://en.wikipedia.org/wiki/2023_Andorran_parliamentary_election#By_parish',
      c: cands.map(c => [AD_FULL[c.code] || c.code, '', c.code, c.votes, 0, 0]),
      n: [
        rs.noteTh || `เขตแพริชระบบ Block Vote (${rs.seats} ที่นั่ง · ${seatStr})`,
        rs.noteEn || `Parish block-vote constituency (${rs.seats} seats · ${seatStr}).`
      ]
    };
    return {
      region: r.id, no: 1, name: `${r.en} (2)`,
      winner: AD_FULL[w.code], code: w.code, votes: w.votes, pct: r1(w.votes / rs.totalVotes),
      ...(ru ? { runner: AD_FULL[ru.code], runnerCode: ru.code, runnerPct: r1(ru.votes / rs.totalVotes), lead: w.votes - ru.votes } : {})
    };
  });
  console.log(`AD-2023: ${data.districts.length}/7 parishes · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} list rows · 14 parish seats`);
  data.distUnitEn = 'parishes';
  writeCountry('ad', '2023', data, {
    src: 'https://en.wikipedia.org/wiki/2023_Andorran_parliamentary_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายแพริช อันดอร์รา 2023 (Eleccions.ad / วิกิพีเดีย)', srcEn: 'parish results (Eleccions.ad / Wikipedia)',
    parties, d: candD
  }, 'ผลเลือกตั้งสภาอันดอร์รา 2023 (7 แพริช · 28 ที่นั่ง)', 'คะแนนบัญชีรายแพริช อันดอร์รา 2023 (7 แพริช)');
}

/* 5) BOSNIA & HERZEGOVINA (ba-2022) — 8 Electoral Units (5 FBiH + 3 RS) · 42 Seats */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/ba-2022.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['ba-2022'];
  const parties = {};
  for (const [k, v] of Object.entries(data.partyMeta)) parties[k] = { s: k, color: v.color };
  parties.BHI = { s: 'BHI', color: '#0EA5E9' };
  parties.US = { s: 'US', color: '#1E3A8A' };
  const BA_FULL = {
    SDA: 'SDA', HDZ: 'HDZ BiH', SDP: 'SDP BiH', DF: 'Democratic Front (DF–GS)', NIP: 'People & Justice (NiP)',
    NS: 'Our Party (NS)', NES: 'NES–ZNG', BHI: 'Bosnian-Herzegovinian Initiative (BHI)',
    SNSD: 'SNSD', SDS: 'Serb Democratic Party (SDS)', PDP: 'PDP', ZPR: 'For Justice & Order (ZPR)',
    DEM: 'DEMOS', US: 'United Srpska (US)', OTH: 'Others'
  };

  const ba = b10['2022 Bosnian general election'].text;
  const uIdx = ba.indexOf('===By electoral unit===');
  const fbihIdx = ba.indexOf('{|', uIdx);
  const fbihTbl = ba.slice(fbihIdx, ba.indexOf('\n|}', fbihIdx));
  const rsHead = ba.indexOf('====Republika Srpska====', uIdx);
  const rsIdx = ba.indexOf('{|', rsHead);
  const rsTbl = ba.slice(rsIdx, ba.indexOf('\n|}', rsIdx));

  const FBIH_COLS = ['SDA', 'HDZ', 'SDP', 'DF', 'NIP', 'NS', 'NES', 'BHI'];
  const RS_COLS = ['SNSD', 'SDS', 'PDP', 'ZPR', 'DEM', 'SDA', 'US'];
  const FBIH_NAMES = {
    '1st': 'FBiH Unit 1 (Una-Sana & Canton 10)', '2nd': 'FBiH Unit 2 (Herzegovina-Neretva & West Herz.)',
    '3rd': 'FBiH Unit 3 (Sarajevo & Bosnian-Podrinje)', '4th': 'FBiH Unit 4 (Zenica-Doboj & Central Bosnia)',
    '5th': 'FBiH Unit 5 (Tuzla & Posavina)'
  };
  const RS_NAMES = {
    '1st': 'RS Unit 1 (Banja Luka & Prijedor)', '2nd': 'RS Unit 2 (Doboj & Bijeljina)',
    '3rd': 'RS Unit 3 (East Sarajevo, Zvornik & Trebinje)'
  };

  const districts = [], candD = {};
  function parseBATable(tbl, cols, regId, nameMap) {
    let n = 0;
    for (const row of tbl.split(/\n\|-/).slice(2)) {
      const ls = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
      if (ls.length < cols.length + 2) continue;
      const unitKey = cleanCell(ls[0].slice(1));
      if (!nameMap[unitKey]) continue;
      n++;
      const cands = [];
      let sumP = 0;
      for (let i = 0; i < cols.length; i++) {
        const pct = parseFloatSafe(cleanCell(ls[1 + i].slice(1)));
        sumP += pct;
        if (pct > 0) cands.push({ code: cols[i], name: BA_FULL[cols[i]], pct, vScaled: Math.round(pct * 100) });
      }
      const turnout = parseFloatSafe(cleanCell(ls[cols.length + 1].slice(1)));
      const othPct = r2(Math.max(0, 100 - sumP));
      cands.sort((a, b) => b.pct - a.pct);
      const allC = [...cands, ...(othPct >= 0.5 ? [{ code: 'OTH', name: 'Others', pct: othPct, vScaled: Math.round(othPct * 100) }] : [])];
      const w = cands[0], ru = cands[1];
      const cc = c => data.partyMeta[c] ? c : 'OTH';
      candD[regId + '|' + n] = {
        e: 0, t: turnout, v: 10000,
        u: 'https://en.wikipedia.org/wiki/2022_Bosnian_general_election#By_electoral_unit',
        c: allC.map(c => [c.name, '', c.code, c.vScaled, 0, 0]),
        n: [`เขตเลือกตั้งย่อย ${nameMap[unitKey]} · คอลัมน์คะแนนแสดงสัดส่วน % × 100 (ข้อมูล CIK BiH)`, `Electoral unit ${nameMap[unitKey]} · Votes column shows % × 100 (CIK BiH).`]
      };
      districts.push({
        region: regId, no: n, name: nameMap[unitKey],
        winner: w.name, code: cc(w.code), pct: w.pct,
        runner: ru.name, runnerCode: cc(ru.code), runnerPct: ru.pct
      });
    }
  }
  parseBATable(fbihTbl, FBIH_COLS, 'FBiH', FBIH_NAMES);
  parseBATable(rsTbl, RS_COLS, 'RS', RS_NAMES);
  data.districts = districts;
  console.log(`BA-2022: ${districts.length}/8 electoral units · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} party rows`);
  if (districts.length !== 8) process.exit(1);
  data.distUnitEn = 'electoral units';
  writeCountry('ba', '2022', data, {
    src: 'https://en.wikipedia.org/wiki/2022_Bosnian_general_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้ง 8 เขตเลือกตั้งย่อย บอสเนียฯ 2022 (CIK BiH / วิกิพีเดีย)', srcEn: 'results across 8 electoral units (CIK BiH / Wikipedia)',
    validTh: 'ฐานสัดส่วน (×100)', validEn: 'Share basis (×100)',
    parties, d: candD
  }, 'ผลเลือกตั้งสภาบอสเนียฯ 2022 (3 เขตการปกครอง · 8 เขตย่อย · 42 ที่นั่ง)', 'คะแนนพรรครายเขตย่อย บอสเนียฯ 2022 (8 เขต)');
}

/* 6) NORTH MACEDONIA (mk-2024) — 6 Electoral Units (IE1–IE6) · 20 Seats Each = 120 Seats */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/mk-2024.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['mk-2024'];
  const gWin = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'geo/mk.js'), 'utf8'))(gWin);
  const parties = {};
  for (const [k, v] of Object.entries(data.partyMeta)) parties[k] = { s: k === 'OTH' ? 'Others' : k, color: v.color };
  const candD = {};
  let sumSeats = 0;
  data.districts = gWin.EWORLD_COUNTRY_GEO.mk.regions.map(r => {
    const rs = data.regionStats[r.id];
    const seatByCode = {};
    for (const m of (rs.mix || [])) seatByCode[m.code] = m.seats;
    sumSeats += rs.seats || 0;
    const rows = rs.candidates.filter(c => c.pct > 0 || (seatByCode[c.code] || 0) > 0).map(c => ({
      code: c.code, name: data.partyMeta[c.code]?.en || c.code, pct: c.pct,
      seats: seatByCode[c.code] || 0, vScaled: Math.round(c.pct * 100), isOth: c.code === 'OTH'
    }));
    const major = rows.filter(c => !c.isOth).sort((a, b) => b.pct - a.pct);
    const allC = [...major, ...rows.filter(c => c.isOth)].filter(c => c.vScaled > 0);
    const w = major[0], ru = major[1];
    const seatStr = (rs.mix || []).map(m => `${m.code} ${m.seats}`).join(' · ');
    candD[r.id + '|1'] = {
      e: 0, t: rs.turnout || 0, v: 10000, u: data.sourceUrl,
      c: allC.map(c => [c.name + (c.seats ? ` (${c.seats} seat${c.seats > 1 ? 's' : ''})` : ''), '', c.code, c.vScaled, 0, 0]),
      n: [`เขตเลือกตั้งระบบสัดส่วน (${rs.seats} ที่นั่ง · ${seatStr}) · คอลัมน์คะแนนแสดงสัดส่วน % × 100`, `PR electoral unit (${rs.seats} seats · ${seatStr}) · Votes column shows % × 100.`]
    };
    return {
      region: r.id, no: 1, name: `${r.en} (${rs.seats})`,
      winner: w.name, code: w.code, pct: w.pct, runner: ru.name, runnerCode: ru.code, runnerPct: ru.pct
    };
  });
  console.log(`MK-2024: ${data.districts.length}/6 electoral units · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} party rows · ${sumSeats}/120 seats`);
  if (data.districts.length !== 6 || sumSeats !== 120) process.exit(1);
  data.distUnitEn = 'electoral units';
  writeCountry('mk', '2024', data, {
    src: data.sourceUrl, page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายเขต มาซิโดเนียเหนือ 2024 (SEC / วิกิพีเดีย)', srcEn: 'electoral unit results (SEC / Wikipedia)',
    validTh: 'ฐานสัดส่วน (×100)', validEn: 'Share basis (×100)',
    parties, d: candD
  }, 'ผลเลือกตั้งสภามาซิโดเนียเหนือ 2024 (6 เขต · 120 ที่นั่ง)', 'คะแนนพรรครายเขต มาซิโดเนียเหนือ 2024 (6 เขต)');
}

/* 7) SAN MARINO (sm-2024) — 9 Castelli · Exact Votes & Turnout */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/sm-2024.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['sm-2024'];
  const gWin = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'geo/sm.js'), 'utf8'))(gWin);
  const parties = {};
  for (const [k, v] of Object.entries(data.partyMeta)) parties[k] = { s: k, color: v.color };
  const candD = {};
  data.districts = gWin.EWORLD_COUNTRY_GEO.sm.regions.map(r => {
    const rs = data.regionStats[r.id];
    const cands = [...rs.candidates].filter(c => c.votes > 0).sort((a, b) => b.votes - a.votes);
    const w = cands[0], ru = cands[1];
    candD[r.id + '|1'] = {
      e: 0, t: rs.turnout || 0, v: rs.totalVotes, u: data.sourceUrl,
      c: cands.map(c => [data.partyMeta[c.code]?.en || c.code, '', c.code, c.votes, 0, 0]),
      n: [`คะแนนรายปราสาท/เทศบาล (${r.en}) ในระบบบัญชีรายชื่อระดับชาติ (60 ที่นั่ง)`, `Castello (${r.en}) vote counts within San Marino's 60-seat national PR system.`]
    };
    return {
      region: r.id, no: 1, name: r.en,
      winner: data.partyMeta[w.code]?.en || w.code, code: w.code, votes: w.votes, pct: r1(w.votes / rs.totalVotes),
      runner: data.partyMeta[ru.code]?.en || ru.code, runnerCode: ru.code, runnerPct: r1(ru.votes / rs.totalVotes), lead: w.votes - ru.votes
    };
  });
  console.log(`SM-2024: ${data.districts.length}/9 Castelli · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} list rows`);
  if (data.districts.length !== 9) process.exit(1);
  data.distUnitEn = 'Castelli';
  writeCountry('sm', '2024', data, {
    src: data.sourceUrl, page: 'https://www.elezioni.sm/',
    srcTh: 'ผลเลือกตั้งรายปราสาท ซานมารีโน 2024 (Segreteria di Stato / วิกิพีเดีย)', srcEn: 'Castello results (Segreteria di Stato / Wikipedia)',
    parties, d: candD
  }, 'ผลเลือกตั้งสภาซานมารีโน 2024 (9 ปราสาท · 60 ที่นั่ง)', 'คะแนนพรรครายปราสาท ซานมารีโน 2024 (9 ปราสาท)');
}
