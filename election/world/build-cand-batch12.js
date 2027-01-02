/* election/world/build-cand-batch12.js — สร้าง districts + *-cand.js ให้ Batch 12 (10 ประเทศ):
   1) โดมินิกา (dm-2026 · 21 เขต FPTP · 44 ผู้สมัคร + 1 ไร้คู่แข่ง · PDF ทางการ ตรวจยอดตรง 100%)
   2) คอโมโรส (km-2025 · 33 เขต ใน 3 เกาะ · 106 ผู้สมัคร + ผู้มีสิทธิ/บัตรเสีย)
   3) จอร์เจีย (ge-2024 · 73 เขตเลือกตั้ง ใน 11 แคว้น · 8 พรรค + อื่นๆ + Turnout)
   4) มาลาวี (mw-2025 · 224 เขตเลือกตั้ง FPTP ใน 3 ภาค · 19 พรรค + อิสระรายคน + ผู้มีสิทธิ/Turnout)
   5) ไอวอรีโคสต์ (ci-2025 · 14 เขต · คะแนนจริง)
   6) โมซัมบิก (mz-2024 · 11 จังหวัด · 248/250 ที่นั่ง)
   7) เบนิน (bj-2023 · 12 จังหวัด · 109 ที่นั่ง)
   8) โมร็อกโก (ma-2026 · 12 แคว้น · 395 ที่นั่ง)
   9) เซาตูเมและปรินซิปี (st-2022 · 7 เขต · 53/55 ที่นั่ง)
  10) เลบานอน (lb-2022 · 9 เขตผู้ว่าการ · 128 ที่นั่ง)
   ใช้: node build-cand-batch12.js <scratch dir> */
const fs = require('fs'), path = require('path');
const dir = process.argv[2];
if (!dir) { console.error('Usage: node build-cand-batch12.js <dir>'); process.exit(1); }

const b12 = JSON.parse(fs.readFileSync(path.join(dir, 'b12-wiki.json'), 'utf8'));

const cleanCell = s => {
  let t = String(s || '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '').replace(/<ref[^>]*\/>/g, '')
    .replace(/\{\{nowrap\|([^}]+)\}\}/gi, '$1')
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
    `/* world/data/${cc}-${yr}.js — ${headerTh} รายเขตสร้างจาก build-cand-batch12.js */\n` +
    `window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['${cc}-${yr}']=${JSON.stringify(data)};\n`);
  fs.writeFileSync(path.join(__dirname, `data/${cc}-${yr}-cand.js`),
    `/* world/data/${cc}-${yr}-cand.js — ${candHeaderTh} */\n` +
    `window.EWORLD_CAND=window.EWORLD_CAND||{};window.EWORLD_CAND['${cc}-${yr}']=${JSON.stringify(candObj)};\n`);
}

/* 1) DOMINICA (dm-2026) — 21 FPTP Constituencies · Official 4-Page Electoral Office PDF */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/dm-2026.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['dm-2026'];
  if (!data.partyMeta.UPP) data.partyMeta.UPP = { short: 'พรรคสหก้าวหน้า (UPP)', en: 'United Progressive Party (UPP)', color: '#F97316' };

  const DM_PARTIES = {
    DLP: { s: 'DLP', color: data.partyMeta.DLP.color },
    UWP: { s: 'UWP', color: data.partyMeta.UWP.color },
    UPP: { s: 'UPP', color: '#F97316' },
    TUD: { s: 'TUD', color: '#7C3AED' }
  };
  const DM_DIVS = [
    ['SD', 'Castle Bruce', [['Dwain Austelle Lockhart', 'DLP', 755], ['Ernie Lawrence John-Finn', 'UWP', 566], ['Sherian Kecia Austrie', 'TUD', 11], ['Ted Billy Sanderson', 'IND', 4]]],
    ['SPT', 'Colihaut', [['Daren Pinard', 'DLP', 529], ['Danphil J. Daniel', 'UWP', 205]]],
    ['SJN', 'Cottage', [['Roland Royer', 'DLP', 0]], 1],
    ['SPK', 'Grand Bay', [['Techar Cuffy', 'DLP', 1141], ['Julius Gabriel', 'IND', 129]]],
    ['SPK', 'La Plaine', [['Frances C. Williams', 'DLP', 598], ['Kerwin G. Hodge', 'UWP', 523]]],
    ['SPL', 'Mahaut', [['Gregor Nassief', 'IND', 1726], ['Cassanni Laville', 'DLP', 1667]]],
    ['SA', 'Marigot', [['Delbert Paris', 'UWP', 605], ['Anthony Charles', 'DLP', 243]]],
    ['SD', 'Morne Jaune/Riviere Cyrique', [['Thomson Fontaine', 'UWP', 501], ['Gretta Roberts', 'DLP', 478]]],
    ['SA', 'Paix Bouche', [['Roselyn Paul', 'DLP', 737], ['Wendy Wallace', 'UWP', 379]]],
    ['SPK', 'Petite Savanne', [['Jullan Defoe', 'DLP', 1039], ['Lemuel Corriette', 'UPP', 255]]],
    ['SJN', 'Portsmouth', [['Rudaille Thomas', 'DLP', 986], ['Lynworth Mitchell', 'UWP', 314]]],
    ['SG', 'Roseau Central', [['Melissa Poponne-Skerrit', 'DLP', 1002], ['Juliette Marcella Shillingford', 'UWP', 626]]],
    ['SG', 'Roseau North', [['Lyndon Marlon Auguiste', 'UWP', 1577], ['Ashma McDougall', 'DLP', 1354], ['Sherman H. Boston', 'IND', 20]]],
    ['SG', 'Roseau South', [['Chekira Lockhart', 'DLP', 1634], ['Martha Augustus', 'UWP', 1400]]],
    ['SG', 'Roseau Valley', [['Irvin Francis McIntyre', 'DLP', 889], ['Ronald Charles', 'UWP', 720]]],
    ['SJ', 'Salisbury', [['Cara Charissa Shillingford', 'UWP', 729], ['Malcolm St. Rose', 'DLP', 369], ['Jesma Paul Victor', 'IND', 8]]],
    ['SD', 'Salybia', [['Donalson Frederick', 'DLP', 850], ['Joshua Francis', 'UPP', 797]]],
    ['SJ', 'St. Joseph', [['Darron Lloyd', 'DLP', 1013], ['Irving Pascal', 'UWP', 604]]],
    ['SOU', 'Soufriere', [['Denise Charles-Pemberton', 'DLP', 1102], ['Nissa Williams', 'UWP', 526]]],
    ['SA', 'Vieille Case', [['Roosevelt Skerrit', 'DLP', 911], ['Kirmy Thomas', 'UWP', 149]]],
    ['SA', 'Wesley', [['Fidel Grant', 'DLP', 685], ['Soana Benjamin', 'UWP', 540]]]
  ];

  // Exact single-vote checksum against official national party totals
  const chk = { DLP: 0, UWP: 0, UPP: 0, TUD: 0, IND: 0 };
  for (const [, , cands] of DM_DIVS) for (const [, pk, v] of cands) chk[pk] = (chk[pk] || 0) + v;
  const exp = { DLP: 17982, UWP: 9964, UPP: 1052, TUD: 11, IND: 1887 };
  for (const [k, ev] of Object.entries(exp)) if (chk[k] !== ev) throw new Error(`DM checksum fail ${k}: ${chk[k]} vs ${ev}`);

  const no = {}, candD = {};
  data.districts = DM_DIVS.map(([reg, name, cands, un]) => {
    const n = no[reg] = (no[reg] || 0) + 1;
    if (un) {
      candD[reg + '|' + n] = {
        e: 0, t: 0, v: 0, un: 1,
        u: 'https://electoraloffice.gov.dm/images/General_Elections_2026_Final_Results.pdf',
        c: [], n: [`${cands[0][0]} (DLP) ได้รับเลือกโดยไม่มีคู่แข่งเป็นสมัยที่ 2 ติดต่อกัน`, `${cands[0][0]} (DLP) re-elected unopposed.`]
      };
      return { region: reg, no: n, name, winner: cands[0][0], code: 'DLP', un: 1 };
    }
    const sorted = [...cands].sort((a, b) => b[2] - a[2]);
    const valid = sorted.reduce((s, c) => s + c[2], 0);
    const w = sorted[0], ru = sorted[1];
    candD[reg + '|' + n] = {
      e: 0, t: 0, v: valid,
      u: 'https://electoraloffice.gov.dm/images/General_Elections_2026_Final_Results.pdf',
      c: sorted.map(([nm, pk, v]) => [nm, '', pk, v, 0, 0]),
      n: [`เขตเลือกตั้งเดี่ยวระบบ FPTP (ผลนับคะแนนทางการ Electoral Office of Dominica)`, `Single-member FPTP constituency (official Final Count, Electoral Office of Dominica).`]
    };
    return {
      region: reg, no: n, name,
      winner: w[0], code: w[1], votes: w[2], pct: r1(w[2] / valid),
      runner: ru[0], runnerCode: ru[1], runnerPct: r1(ru[2] / valid), lead: w[2] - ru[2]
    };
  });
  console.log(`DM-2026: ${data.districts.length}/21 constituencies · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} contested cands (+1 unopposed) · 100% CHECKSUM PASS!`);
  data.distUnitEn = 'constituencies';
  writeCountry('dm', '2026', data, {
    src: 'https://electoraloffice.gov.dm/images/General_Elections_2026_Final_Results.pdf', page: 'https://electoraloffice.gov.dm/',
    srcTh: 'ผลนับคะแนนทางการ โดมินิกา 2026 (Electoral Office of Dominica)', srcEn: 'official Final Count (Electoral Office of Dominica)',
    parties: DM_PARTIES, d: candD
  }, 'ผลเลือกตั้งสภาโดมินิกา 2026 (9 แพริช · 21 เขต FPTP · 21 ที่นั่ง)', 'คะแนนผู้สมัครรายเขต โดมินิกา 2026 (21 เขต · ผลทางการ)');
}

/* 2) COMOROS (km-2025) — 33 Constituencies across 3 Islands · 106 Named Candidates */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/km-2025.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['km-2025'];
  const KM_PARTIES = {
    CRC: { s: 'CRC', color: data.partyMeta.CRC.color },
    PARI: { s: 'PARI', color: data.partyMeta.PARI.color },
    ORANGE: { s: 'Orange', color: data.partyMeta.ORANGE.color },
    RDCE: { s: 'RDCE', color: '#0EA5E9' },
    OTH: { s: 'Other', color: data.partyMeta.OTH.color }
  };
  const mapKMParty = raw => {
    const t = cleanCell(raw);
    if (/Convention for the Renewal/i.test(t)) return { code: 'CRC', key: 'CRC' };
    if (/Party for the Reform/i.test(t)) return { code: 'PARI', key: 'PARI' };
    if (/Orange Party/i.test(t)) return { code: 'ORANGE', key: 'ORANGE' };
    if (/^Independent$/i.test(t)) return { code: 'IND', key: 'IND' };
    if (/Democratic Rally/i.test(t)) return { code: 'OTH', key: 'RDCE' };
    return { code: 'OTH', key: 'OTH' };
  };
  const km = b12['2025 Comorian parliamentary election'].text;
  const kmRe = /\{\{Election results\s*\n\|caption=([^\n]+)([\s\S]*?)\n\}\}/g;
  const no = {}, candD = {}, districts = [];
  let m;
  while ((m = kmRe.exec(km)) !== null) {
    const cap = cleanCell(m[1]), body = m[2];
    const numM = /Nº\s*(\d+)\s*(.+)/.exec(cap);
    if (!numM) continue;
    const cNum = +numM[1], cname = `${cNum} · ${numM[2].trim()}`;
    const reg = cNum <= 5 ? 'KM-M' : cNum <= 17 ? 'KM-A' : 'KM-G';
    const inv = parseNum((body.match(/\|invalid\s*=\s*([\d,]+)/i) || [])[1]);
    const elec = parseNum((body.match(/\|electorate\s*=\s*([\d,]+)/i) || [])[1]);
    const cands = [];
    for (const ln of body.split('\n')) {
      const cm = /^\|cand(\d+)=(.+?)\|party\1=(.+?)\|votes\1=(\d+)/.exec(ln.trim());
      if (!cm) continue;
      const name = cleanCell(cm[2]), pt = mapKMParty(cm[3]), votes = +cm[4];
      if (name && votes > 0) cands.push({ name, code: pt.code, key: pt.key, votes });
    }
    cands.sort((a, b) => b.votes - a.votes);
    const valid = cands.reduce((s, c) => s + c.votes, 0);
    const t = elec > 0 ? r2((valid + inv) / elec * 100) : 0;
    const n = no[reg] = (no[reg] || 0) + 1;
    const w = cands[0], ru = cands[1];
    candD[reg + '|' + n] = {
      e: elec, t, v: valid,
      u: 'https://en.wikipedia.org/wiki/2025_Comorian_parliamentary_election#By_constituency',
      c: cands.map(c => [c.name, '', c.key, c.votes, 0, 0]),
      n: [`เขตเลือกตั้งเดี่ยวระบบ 2 รอบ (${cname}${inv ? ` · บัตรเสีย ${inv.toLocaleString()}` : ''})`, `Single-member two-round constituency (${cname}${inv ? ` · ${inv.toLocaleString()} invalid ballots` : ''}).`]
    };
    districts.push({
      region: reg, no: n, name: cname,
      winner: w.name, code: w.code, votes: w.votes, pct: r1(w.votes / valid),
      ...(ru ? { runner: ru.name, runnerCode: ru.code, runnerPct: r1(ru.votes / valid), lead: w.votes - ru.votes } : {})
    });
  }
  if (districts.length !== 33) throw new Error('KM expected 33, got ' + districts.length);
  data.districts = districts;
  data.distUnitEn = 'constituencies';
  console.log(`KM-2025: ${districts.length}/33 constituencies · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} candidates`);
  writeCountry('km', '2025', data, {
    src: 'https://en.wikipedia.org/wiki/2025_Comorian_parliamentary_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายผู้สมัคร 33 เขต คอโมโรส 2025 (CENI / วิกิพีเดีย)', srcEn: 'candidate results across 33 constituencies (CENI / Wikipedia)',
    parties: KM_PARTIES, d: candD
  }, 'ผลเลือกตั้งสภาคอโมโรส 2025 (3 เกาะ · 33 เขต · 33 ที่นั่ง)', 'คะแนนผู้สมัครรายเขต คอโมโรส 2025 (33 เขต)');
}

/* 3) GEORGIA (ge-2024) — 73 Election Districts across 11 Controlled Regions */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/ge-2024.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['ge-2024'];
  const DIST_TO_REG = {
    Mtatsminda:'TB', Vake:'TB', Saburtalo:'TB', Krtsanisi:'TB', Isani:'TB', Samgori:'TB', Chughureti:'TB', Didube:'TB', Nadzaladevi:'TB', Gldani:'TB',
    Sagarejo:'KA', Gurjaani:'KA', Sighnaghi:'KA', Dedoplistskaro:'KA', Lagodekhi:'KA', Kvareli:'KA', Telavi:'KA', Akhmeta:'KA',
    Rustavi:'KK', Gardabani:'KK', Marneuli:'KK', Bolnisi:'KK', Dmanisi:'KK', Tsalka:'KK', Tetritskaro:'KK',
    Tianeti:'MM', Mtskheta:'MM', Dusheti:'MM', Kazbegi:'MM',
    Kaspi:'SK', Gori:'SK', Kareli:'SK', Khashuri:'SK',
    Borjomi:'SJ', Akhaltsikhe:'SJ', Adigeni:'SJ', Aspindza:'SJ', Akhalkalaki:'SJ', Ninotsminda:'SJ',
    Oni:'RL', Ambrolauri:'RL', Tsageri:'RL', Lentekhi:'RL',
    Kharagauli:'IM', Terjola:'IM', Sachkhere:'IM', Zestaponi:'IM', Baghdati:'IM', Vani:'IM', Samtredia:'IM', Khoni:'IM', Chiatura:'IM', Tkibuli:'IM', Tskaltubo:'IM', Kutaisi:'IM',
    Ozurgeti:'GU', Lanchkhuti:'GU', Chokhatauri:'GU',
    Mestia:'SZ', Abasha:'SZ', Senaki:'SZ', Martvili:'SZ', Khobi:'SZ', Zugdidi:'SZ', Tsalenjikha:'SZ', Chkhorotsqu:'SZ', Poti:'SZ',
    Batumi:'AJ', Keda:'AJ', Kobuleti:'AJ', Shuakhevi:'AJ', Khelvachauri:'AJ', Khulo:'AJ'
  };
  const GE_COLS = ['GD', 'CFC', 'UNM', 'SG', 'GFG', 'GIR', 'APG', 'GLP', 'OTH'];
  const GE_FULL = {
    GD: 'Georgian Dream (GD)', CFC: 'Coalition for Change (CfC)', UNM: 'Unity – National Movement (UNM)',
    SG: 'Strong Georgia (SG)', GFG: 'For Georgia (GFG)', GIR: 'Girchi', APG: 'Alliance of Patriots (APG)',
    GLP: 'Georgian Labour Party (GLP)', OTH: 'Others'
  };
  const parties = {
    GD: { s: 'GD', color: data.partyMeta.GD.color }, CFC: { s: 'CfC', color: data.partyMeta.CFC.color },
    UNM: { s: 'UNM', color: data.partyMeta.UNM.color }, SG: { s: 'SG', color: data.partyMeta.SG.color },
    GFG: { s: 'GFG', color: data.partyMeta.GFG.color }, GIR: { s: 'Girchi', color: '#16A34A' },
    APG: { s: 'APG', color: '#B45309' }, GLP: { s: 'GLP', color: '#EC4899' }, OTH: { s: 'Others', color: '#64748B' }
  };

  const ge = b12['2024 Georgian parliamentary election'].text;
  const gIdx = ge.indexOf('=== By constituency ===');
  const gTbl = ge.slice(ge.indexOf('{|', gIdx), ge.indexOf('\n|}', gIdx));
  const rawDivs = [];
  for (const row of gTbl.split(/\n\|-/).slice(2)) {
    const ls = row.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (ls.length < 11) continue;
    const nm = cleanCell(ls[0].slice(1)), reg = DIST_TO_REG[nm];
    if (!reg) continue;
    const turnout = parseFloatSafe(cleanCell(ls[1].slice(1)));
    const major = [];
    for (let i = 0; i < 8; i++) {
      const code = GE_COLS[i], pct = parseFloatSafe(cleanCell(ls[2 + i].slice(1)));
      if (pct > 0) major.push({ code, name: GE_FULL[code], pct, vScaled: Math.round(pct * 100) });
    }
    const othPct = parseFloatSafe(cleanCell(ls[10].slice(1)));
    major.sort((a, b) => b.pct - a.pct);
    const allC = [...major, ...(othPct > 0 ? [{ code: 'OTH', name: 'Others', pct: othPct, vScaled: Math.round(othPct * 100) }] : [])];
    rawDivs.push({ reg, nm, turnout, major, allC });
  }
  if (rawDivs.length !== 73) throw new Error('GE expected 73 districts, got ' + rawDivs.length);
  rawDivs.sort((a, b) => a.reg.localeCompare(b.reg) || a.nm.localeCompare(b.nm, 'en'));
  const no = {}, candD = {};
  const cc = c => data.partyMeta[c] ? c : 'OTH';
  data.districts = rawDivs.map(div => {
    const n = no[div.reg] = (no[div.reg] || 0) + 1;
    const w = div.major[0], ru = div.major[1];
    candD[div.reg + '|' + n] = {
      e: 0, t: div.turnout, v: 10000,
      u: 'https://en.wikipedia.org/wiki/2024_Georgian_parliamentary_election#By_constituency',
      c: div.allC.map(c => [c.name, '', c.code, c.vScaled, 0, 0]),
      n: [`เขตเลือกตั้ง ${div.nm} (จอร์เจีย 2024 เปลี่ยนเป็นระบบบัญชีรายชื่อระดับชาติ 150 ที่นั่ง) · คอลัมน์คะแนนแสดง % × 100`, `Election district ${div.nm} (Georgia's 2024 150-seat fully proportional election) · Votes column shows % × 100.`]
    };
    return {
      region: div.reg, no: n, name: div.nm,
      winner: w.name, code: cc(w.code), pct: w.pct,
      runner: ru.name, runnerCode: cc(ru.code), runnerPct: ru.pct
    };
  });
  console.log(`GE-2024: ${data.districts.length}/73 election districts · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} party rows`);
  data.distUnitEn = 'election districts';
  writeCountry('ge', '2024', data, {
    src: 'https://en.wikipedia.org/wiki/2024_Georgian_parliamentary_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้ง 73 เขต จอร์เจีย 2024 (CEC Georgia / วิกิพีเดีย)', srcEn: 'results across 73 election districts (CEC Georgia / Wikipedia)',
    validTh: 'ฐานสัดส่วน (×100)', validEn: 'Share basis (×100)',
    parties, d: candD
  }, 'ผลเลือกตั้งสภาจอร์เจีย 2024 (12 แคว้น · 73 เขต · 150 ที่นั่ง)', 'คะแนนพรรครายเขต จอร์เจีย 2024 (73 เขต)');
}

/* 4) MALAWI (mw-2025) — 224 Contested FPTP Constituencies across 3 Regions */
{
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'data/mw-2025.js'), 'utf8'))(win);
  const data = win.EWORLD_DATA['mw-2025'];
  const MW_COLS = ['DPP','MCP','UTM','UDF','PP','AFORD','PDP','ODZ','FP','NDP','NPP','LEFP','PPM','PCP','SA','NC','MAF','PETRA','ADD'];
  const MW_FULL = {
    DPP: 'Democratic Progressive Party (DPP)', MCP: 'Malawi Congress Party (MCP)', UTM: 'UTM Party',
    UDF: 'United Democratic Front (UDF)', PP: "People's Party (PP)", AFORD: 'Alliance for Democracy (AFORD)',
    PDP: "People's Development Party", ODZ: 'Odya Zake', FP: 'Freedom Party', NDP: 'National Democratic Party',
    NPP: 'Nationalist Patriotic Party', LEFP: 'LEFP', PPM: 'PPM', PCP: 'PCP', SA: 'Solidarity Alliance',
    NC: 'National Congress', MAF: 'MAFUNDE', PETRA: 'PETRA', ADD: 'ADD'
  };
  const parties = {
    DPP: { s: 'DPP', color: data.partyMeta.DPP.color }, MCP: { s: 'MCP', color: data.partyMeta.MCP.color },
    UTM: { s: 'UTM', color: data.partyMeta.UTM.color }, UDF: { s: 'UDF', color: data.partyMeta.UDF.color },
    PP: { s: 'PP', color: data.partyMeta.PP.color }, AFORD: { s: 'AFORD', color: data.partyMeta.AFORD.color },
    PDP: { s: 'PDP', color: '#0EA5E9' }, ODZ: { s: 'Odya Zake', color: '#F97316' }, FP: { s: 'FP', color: '#14B8A6' },
    NDP: { s: 'NDP', color: '#8B5CF6' }, NPP: { s: 'NPP', color: '#EC4899' }, LEFP: { s: 'LEFP', color: '#78716C' },
    PPM: { s: 'PPM', color: '#6366F1' }, PCP: { s: 'PCP', color: '#84CC16' }, SA: { s: 'SA', color: '#0D9488' },
    NC: { s: 'NC', color: '#B45309' }, MAF: { s: 'MAFUNDE', color: '#D97706' }, PETRA: { s: 'PETRA', color: '#9333EA' },
    ADD: { s: 'ADD', color: '#475569' }
  };
  const cc = c => data.partyMeta[c] ? c : 'OTH';
  const mw = b12['2025 Malawian general election'].text;
  const mwIdx = mw.indexOf('==== Results by constituency ====');
  const mwTbl = mw.slice(mw.indexOf('{|', mwIdx), mw.indexOf('\n|}', mwIdx));
  const no = {}, candD = {}, districts = [];
  for (const r of mwTbl.split(/\n\|-/).slice(2)) {
    const ln = r.split('\n').map(l => l.trim()).find(l => l.startsWith('|'));
    if (!ln) continue;
    const cs = ln.slice(1).split('||');
    if (cs.length < 23) continue;
    const codeStr = cs[0].trim();
    if (!/^\d{3}$/.test(codeStr)) continue;
    const cNum = +codeStr;
    const reg = cNum <= 38 ? 'NO' : cNum <= 131 ? 'CE' : 'SO';
    const cname = cleanCell(cs[1]);
    const cands = [];
    for (let i = 0; i < MW_COLS.length; i++) {
      const v = parseNum(cleanCell(cs[2 + i]));
      if (v > 0) cands.push({ code: MW_COLS[i], name: MW_FULL[MW_COLS[i]], v });
    }
    // Independents cell can contain multiple <br/>-separated independent candidates!
    const indParts = String(cs[21] || '').split(/<br\s*\/?>/i).map(s => parseNum(cleanCell(s))).filter(v => v > 0);
    indParts.sort((a, b) => b - a);
    indParts.forEach((v, idx) => cands.push({ code: 'IND', name: indParts.length > 1 ? `Independent #${idx + 1}` : 'Independent', v }));
    if (!cands.length) {
      const unIdx = cs.slice(2, 21).findIndex(x => /Unopposed/i.test(x));
      if (unIdx >= 0) {
        const uCode = MW_COLS[unIdx];
        const n = no[reg] = (no[reg] || 0) + 1;
        candD[reg + '|' + n] = {
          e: 0, t: 0, v: 0, un: 1,
          u: 'https://en.wikipedia.org/wiki/2025_Malawian_general_election#Results_by_constituency',
          c: [], n: [`ผู้สมัครพรรค ${MW_FULL[uCode]} ได้รับเลือกโดยไม่มีคู่แข่ง (เขต ${codeStr} · ${cname})`, `${MW_FULL[uCode]} elected unopposed in constituency #${codeStr} (${cname}).`]
        };
        districts.push({ region: reg, no: n, name: `${codeStr} · ${cname}`, winner: MW_FULL[uCode], code: cc(uCode), un: 1 });
      }
      continue;
    }
    cands.sort((a, b) => b.v - a.v);
    const valid = cands.reduce((s, c) => s + c.v, 0);
    const inv = parseNum(cleanCell(cs[22])), regV = parseNum(cleanCell(cs[23]));
    const t = regV > 0 ? r2((valid + inv) / regV * 100) : 0;
    const n = no[reg] = (no[reg] || 0) + 1;
    const w = cands[0], ru = cands[1];
    candD[reg + '|' + n] = {
      e: regV, t, v: valid,
      u: 'https://en.wikipedia.org/wiki/2025_Malawian_general_election#Results_by_constituency',
      c: cands.map(c => [c.name, '', c.code, c.v, 0, 0]),
      n: [`เขตเลือกตั้งเดี่ยวระบบ FPTP รหัส ${codeStr} (${cname}${inv ? ` · บัตรเสีย ${inv.toLocaleString()}` : ''})`, `Single-member FPTP constituency #${codeStr} (${cname}${inv ? ` · ${inv.toLocaleString()} invalid` : ''}).`]
    };
    districts.push({
      region: reg, no: n, name: `${codeStr} · ${cname}`,
      winner: w.name, code: cc(w.code), votes: w.v, pct: r1(w.v / valid),
      ...(ru ? { runner: ru.name, runnerCode: cc(ru.code), runnerPct: r1(ru.v / valid), lead: w.v - ru.v } : {})
    });
  }
  if (districts.length !== 224) throw new Error('MW expected 224 contested, got ' + districts.length);
  data.districts = districts;
  data.distUnitEn = 'constituencies';
  console.log(`MW-2025: ${districts.length}/224 contested constituencies (+5 postponed = 229) · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} candidate/party rows`);
  writeCountry('mw', '2025', data, {
    src: 'https://en.wikipedia.org/wiki/2025_Malawian_general_election', page: 'https://en.wikipedia.org/',
    srcTh: 'ผลเลือกตั้งรายเขต 224 เขต มาลาวี 2025 (MEC / วิกิพีเดีย)', srcEn: 'constituency results across 224 contested seats (MEC Malawi / Wikipedia)',
    parties, d: candD
  }, 'ผลเลือกตั้งสภามาลาวี 2025 (3 ภาค · 224/229 เขต FPTP)', 'คะแนนรายเขต มาลาวี 2025 (224 เขต)');
}

/* 5-10) Exact-vote & Regional PR parliamentary countries: CI, MZ, BJ, MA, ST, LB */
const normMix = mix => Array.isArray(mix) ? mix : Object.entries(mix || {}).map(([code, seats]) => ({ code, seats }));
function buildFromRegionVotes(cc, yr, distUnitEn, noteThFn, noteEnFn, srcTh, srcEn, headerTh, candHeaderTh) {
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, `data/${cc}-${yr}.js`), 'utf8'))(win);
  const data = win.EWORLD_DATA[`${cc}-${yr}`];
  const gWin = {}; new Function('window', fs.readFileSync(path.join(__dirname, `geo/${cc}.js`), 'utf8'))(gWin);
  const parties = {};
  for (const [k, v] of Object.entries(data.partyMeta)) {
    parties[k] = { s: k === 'OTH' ? 'Others' : (k.length <= 6 ? k : (v.en || k).slice(0, 12)), color: v.color };
  }
  const candD = {};
  let sumSeats = 0;
  data.districts = gWin.EWORLD_COUNTRY_GEO[cc].regions.map(r => {
    const rs = data.regionStats[r.id];
    const seatByCode = {};
    for (const m of normMix(rs.mix)) seatByCode[m.code] = m.seats;
    sumSeats += rs.seats || 0;
    const rows = (rs.candidates || []).filter(c => c.votes > 0).map(c => ({
      code: c.code, name: data.partyMeta[c.code]?.en || c.code, v: c.votes,
      s: seatByCode[c.code] || 0, isOth: c.code === 'OTH'
    }));
    const major = rows.filter(c => !c.isOth).sort((a, b) => b.v - a.v);
    const allC = [...major, ...rows.filter(c => c.isOth)];
    const valid = rs.totalVotes || allC.reduce((a, b) => a + b.v, 0);
    const w = major[0] || allC[0], ru = major[1] || allC[1] || null;
    const seatStr = normMix(rs.mix).map(m => `${m.code} ${m.seats}`).join(' · ');
    candD[r.id + '|1'] = {
      e: 0, t: rs.turnout || 0, v: valid, u: data.sourceUrl,
      c: allC.map(c => [c.name + (c.s ? ` (${c.s} seat${c.s > 1 ? 's' : ''})` : ''), '', c.code, c.v, 0, 0]),
      n: [noteThFn(r, rs, seatStr), noteEnFn(r, rs, seatStr)]
    };
    return {
      region: r.id, no: 1, name: rs.seats ? `${r.en} (${rs.seats})` : r.en,
      winner: w.name, code: w.code, votes: w.v, pct: r1(w.v / valid),
      ...(ru ? { runner: ru.name, runnerCode: ru.code, runnerPct: r1(ru.v / valid), lead: w.v - ru.v } : {})
    };
  });
  console.log(`${cc.toUpperCase()}-${yr}: ${data.districts.length} units · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} rows${sumSeats ? ` · ${sumSeats} seats` : ''}`);
  data.distUnitEn = distUnitEn;
  writeCountry(cc, yr, data, { src: data.sourceUrl, page: 'https://en.wikipedia.org/', srcTh, srcEn, parties, d: candD }, headerTh, candHeaderTh);
}

function buildFromRegionPct(cc, yr, distUnitEn, noteThFn, noteEnFn, srcTh, srcEn, headerTh, candHeaderTh) {
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, `data/${cc}-${yr}.js`), 'utf8'))(win);
  const data = win.EWORLD_DATA[`${cc}-${yr}`];
  const gWin = {}; new Function('window', fs.readFileSync(path.join(__dirname, `geo/${cc}.js`), 'utf8'))(gWin);
  const parties = {};
  for (const [k, v] of Object.entries(data.partyMeta)) {
    parties[k] = { s: k === 'OTH' ? 'Others' : (k.length <= 6 ? k : (v.en || k).slice(0, 12)), color: v.color };
  }
  const candD = {};
  let sumSeats = 0;
  data.districts = gWin.EWORLD_COUNTRY_GEO[cc].regions.map(r => {
    const rs = data.regionStats[r.id];
    const seatByCode = {};
    for (const m of normMix(rs.mix)) seatByCode[m.code] = m.seats;
    sumSeats += rs.seats || 0;
    const rows = (rs.candidates || []).filter(c => c.pct > 0 || (seatByCode[c.code] || 0) > 0).map(c => ({
      code: c.code, name: data.partyMeta[c.code]?.en || c.code, pct: c.pct,
      s: seatByCode[c.code] || 0, vScaled: Math.round((c.pct || 0) * 100), isOth: c.code === 'OTH'
    })).filter(c => c.vScaled > 0);
    const major = rows.filter(c => !c.isOth).sort((a, b) => b.pct - a.pct);
    const allC = [...major, ...rows.filter(c => c.isOth)];
    const w = major[0] || allC[0], ru = major[1] || allC[1] || null;
    const seatStr = normMix(rs.mix).map(m => `${m.code} ${m.seats}`).join(' · ');
    candD[r.id + '|1'] = {
      e: 0, t: rs.turnout || 0, v: 10000, u: data.sourceUrl,
      c: allC.map(c => [c.name + (c.s ? ` (${c.s} seat${c.s > 1 ? 's' : ''})` : ''), '', c.code, c.vScaled, 0, 0]),
      n: [noteThFn(r, rs, seatStr), noteEnFn(r, rs, seatStr)]
    };
    return {
      region: r.id, no: 1, name: rs.seats ? `${r.en} (${rs.seats})` : r.en,
      winner: w.name, code: w.code, pct: w.pct,
      ...(ru ? { runner: ru.name, runnerCode: ru.code, runnerPct: ru.pct } : {})
    };
  });
  console.log(`${cc.toUpperCase()}-${yr}: ${data.districts.length} units · ${Object.values(candD).reduce((s, x) => s + x.c.length, 0)} rows${sumSeats ? ` · ${sumSeats} seats` : ''}`);
  data.distUnitEn = distUnitEn;
  writeCountry(cc, yr, data, {
    src: data.sourceUrl, page: 'https://en.wikipedia.org/', srcTh, srcEn,
    validTh: 'ฐานสัดส่วน (×100)', validEn: 'Share basis (×100)', parties, d: candD
  }, headerTh, candHeaderTh);
}

buildFromRegionVotes('ci', '2025', 'districts',
  (r, rs) => `ผลคะแนนรวมระดับเขตปกครอง ${r.en} (${rs.seats || 0} ที่นั่งสภาแห่งชาติ)`,
  (r, rs) => `District aggregate tally in ${r.en} (${rs.seats || 0} National Assembly seats).`,
  'ผลเลือกตั้งรายเขต ไอวอรีโคสต์ 2025 (CEI / วิกิพีเดีย)', 'district results (CEI / Wikipedia)',
  'ผลเลือกตั้งสภาไอวอรีโคสต์ 2025 (14 เขต · 255 ที่นั่ง)', 'คะแนนพรรครายเขต ไอวอรีโคสต์ 2025 (14 เขต)');

buildFromRegionPct('mz', '2024', 'provinces',
  (r, rs) => `เขตเลือกตั้งจังหวัด ${r.en} (${rs.seats} ที่นั่ง · คอลัมน์คะแนนแสดงสัดส่วนที่นั่ง/คะแนน % × 100)`,
  (r, rs) => `Provincial PR constituency ${r.en} (${rs.seats} seats · votes column shows % × 100).`,
  'ผลเลือกตั้งรายจังหวัด โมซัมบิก 2024 (CNE / วิกิพีเดีย)', 'provincial results (CNE Mozambique / Wikipedia)',
  'ผลเลือกตั้งสภาโมซัมบิก 2024 (11 จังหวัด · 250 ที่นั่ง)', 'คะแนน/สัดส่วนรายจังหวัด โมซัมบิก 2024 (11 จังหวัด)');

buildFromRegionPct('bj', '2023', 'departments',
  (r, rs) => `จังหวัด ${r.en} (${rs.seats} ที่นั่งจาก 24 เขตเลือกตั้งทั่วประเทศ) · คอลัมน์คะแนนแสดง % × 100`,
  (r, rs) => `Department ${r.en} (${rs.seats} seats out of 109 nationwide) · Votes column shows % × 100.`,
  'ผลเลือกตั้งรายจังหวัด เบนิน 2023 (CENA / วิกิพีเดีย)', 'departmental results (CENA Benin / Wikipedia)',
  'ผลเลือกตั้งสภาเบนิน 2023 (12 จังหวัด · 109 ที่นั่ง)', 'สัดส่วนพรรครายจังหวัด เบนิน 2023 (12 จังหวัด)');

buildFromRegionPct('ma', '2026', 'regions',
  (r, rs, ss) => `แคว้น ${r.en} (${rs.seats} ที่นั่ง · ${ss}) · คอลัมน์คะแนนแสดงสัดส่วน % × 100`,
  (r, rs, ss) => `Region ${r.en} (${rs.seats} seats · ${ss}) · Votes column shows % × 100.`,
  'ผลเลือกตั้งรายแคว้น โมร็อกโก 2026 (กระทรวงมหาดไทยโมร็อกโก / วิกิพีเดีย)', 'regional results (Morocco Interior Ministry / Wikipedia)',
  'ผลเลือกตั้งสภาโมร็อกโก 2026 (12 แคว้น · 395 ที่นั่ง)', 'สัดส่วนพรรครายแคว้น โมร็อกโก 2026 (12 แคว้น)');

buildFromRegionPct('st', '2022', 'districts',
  (r, rs, ss) => `เขตเลือกตั้ง ${r.en} (${rs.seats} ที่นั่ง · ${ss}) · คอลัมน์คะแนนแสดงสัดส่วน % × 100`,
  (r, rs, ss) => `District constituency ${r.en} (${rs.seats} seats · ${ss}) · Votes column shows % × 100.`,
  'ผลเลือกตั้งรายเขต เซาตูเมฯ 2022 (CEN / วิกิพีเดีย)', 'district results (CEN São Tomé / Wikipedia)',
  'ผลเลือกตั้งสภาเซาตูเมฯ 2022 (7 เขต · 55 ที่นั่ง)', 'สัดส่วนพรรครายเขต เซาตูเมฯ 2022 (7 เขต)');

buildFromRegionPct('lb', '2022', 'governorates',
  (r, rs, ss) => `เขตผู้ว่าการ ${r.en} (${rs.seats} ที่นั่ง · ${ss}) · คอลัมน์คะแนนแสดงสัดส่วน % × 100`,
  (r, rs, ss) => `Governorate ${r.en} (${rs.seats} seats · ${ss}) · Votes column shows % × 100.`,
  'ผลเลือกตั้งรายเขตผู้ว่าการ เลบานอน 2022 (กระทรวงมหาดไทยเลบานอน / วิกิพีเดีย)', 'governorate results (Lebanon Interior Ministry / Wikipedia)',
  'ผลเลือกตั้งสภาเลบานอน 2022 (9 เขตผู้ว่าการ · 128 ที่นั่ง)', 'สัดส่วนพรรครายเขตผู้ว่าการ เลบานอน 2022 (9 เขต)');
