/* election/world/build-cand-batch2.js — สร้าง districts + *-cand.js ให้ Batch 2 (แคริบเบียนตะวันออก): เซนต์ลูเซีย (lc-2025 · 17 เขต), เซนต์วินเซนต์ฯ (vc-2025 · 15 เขต), เกรนาดา (gd-2022 · 15 เขต)
   ใช้: node build-cand-batch2.js <โฟลเดอร์ที่มี b2-wiki.json> */
const fs = require('fs'), path = require('path');
const dir = process.argv[2];
if (!dir) { console.error('Usage: node build-cand-batch2.js <dir>'); process.exit(1); }
const b2 = JSON.parse(fs.readFileSync(path.join(dir, 'b2-wiki.json'), 'utf8'));

const cleanCell = s => (s || '')
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '')
  .replace(/<ref[^>]*\/>/g, '')
  .replace(/\{\{[^}]+\}\}/g, '')
  .replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1')
  .replace(/'''?/g, '')
  .replace(/^(?:[^|]*\|)/, '')
  .replace(/&nbsp;/g, ' ')
  .replace(/\s+/g, ' ').trim();

const normStr = s => cleanCell(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const parseNum = s => +(String(s || '').replace(/[^\d]/g, '')) || 0;
const parsePct = s => +(String(s || '').replace(/[^\d.]/g, '')) || 0;
const r1 = x => Math.round(x * 1000) / 10;

function writeCountry(cc, yr, data, candObj, headerTh, candHeaderTh) {
  fs.writeFileSync(path.join(__dirname, `data/${cc}-${yr}.js`),
    `/* world/data/${cc}-${yr}.js — ${headerTh} รายเขตสร้างจาก build-cand-batch2.js */\n` +
    `window.EWORLD_DATA=window.EWORLD_DATA||{};window.EWORLD_DATA['${cc}-${yr}']=${JSON.stringify(data)};\n`);
  fs.writeFileSync(path.join(__dirname, `data/${cc}-${yr}-cand.js`),
    `/* world/data/${cc}-${yr}-cand.js — ${candHeaderTh} */\n` +
    `window.EWORLD_CAND=window.EWORLD_CAND||{};window.EWORLD_CAND['${cc}-${yr}']=${JSON.stringify(candObj)};\n`);
}

function buildStandard9Col(cfg) {
  const win = {}; new Function('window', fs.readFileSync(path.join(__dirname, `data/${cfg.cc}-${cfg.yr}.js`), 'utf8'))(win);
  const data = win.EWORLD_DATA[`${cfg.cc}-${cfg.yr}`];
  const wiki = b2[cfg.cc].text;
  const sIdx = wiki.indexOf('===By constituency===');
  const tbl = wiki.slice(wiki.indexOf('{|', sIdx), wiki.indexOf('\n|}', sIdx));

  const rawDivs = [];
  let cur = null;
  const flush = () => { if (cur && cur.cands.length) rawDivs.push(cur); cur = null; };
  for (const blk of tbl.split(/\n\|-/)) {
    const lines = blk.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
    if (!lines.length || /!\s*colspan/i.test(blk)) continue;
    let pLine, cLine, vLine;
    if (/rowspan="?\d+"?/.test(lines[0])) {
      flush();
      const cname = cleanCell(lines[0].slice(1));
      const region = cfg.mapRegion(cname);
      const e = parseNum(cleanCell((lines[1] || '').slice(1)));
      const cast = parseNum(cleanCell((lines[2] || '').slice(1)));
      const t = parsePct(cleanCell((lines[3] || '').slice(1))) || (e > 0 ? Math.round(cast / e * 1e4) / 100 : 0);
      cur = { region, name: cname, e, t, cands: [] };
      pLine = lines[5]; cLine = lines[6]; vLine = lines[7];
    } else if (cur && lines.length >= 4) {
      pLine = lines[1]; cLine = lines[2]; vLine = lines[3];
    } else continue;
    const pTxt = cleanCell((pLine || '').slice(1));
    const name = cleanCell((cLine || '').slice(1));
    const votes = parseNum(cleanCell((vLine || '').slice(1)));
    if (name && votes > 0) {
      const pt = cfg.mapParty(pTxt);
      cur.cands.push({ name, code: pt.code, key: pt.key, votes });
    }
  }
  flush();

  rawDivs.sort((a, b) => a.region.localeCompare(b.region) || a.name.localeCompare(b.name, 'en'));
  const no = {}, candD = {};
  data.districts = rawDivs.map(div => {
    const n = no[div.region] = (no[div.region] || 0) + 1;
    div.cands.sort((a, b) => b.votes - a.votes);
    const valid = div.cands.reduce((s, c) => s + c.votes, 0);
    const w = div.cands[0], ru = div.cands[1];
    candD[div.region + '|' + n] = {
      e: div.e, t: div.t, v: valid, u: cfg.srcUrl + '#By_constituency',
      c: div.cands.map(c => [c.name, '', c.key, c.votes, 0, 0])
    };
    return {
      region: div.region, no: n, name: div.name,
      winner: w.name, code: w.code, votes: w.votes, pct: r1(w.votes / valid),
      runner: ru ? ru.name : '', runnerCode: ru ? ru.code : '', runnerPct: ru ? r1(ru.votes / valid) : null,
      lead: ru ? w.votes - ru.votes : w.votes
    };
  });

  const got = {};
  data.districts.forEach(x => { got[x.code] = (got[x.code] || 0) + 1; });
  const bad = [];
  new Set([...Object.keys(got), ...Object.keys(cfg.want)]).forEach(k => {
    if ((got[k] || 0) !== (cfg.want[k] || 0)) bad.push(`${cfg.cc} ${k}: got ${got[k] || 0} ≠ want ${cfg.want[k] || 0}`);
  });
  const totalC = Object.values(candD).reduce((s, x) => s + x.c.length, 0);
  console.log(`${cfg.cc.toUpperCase()}-${cfg.yr}: ${data.districts.length} districts · ${totalC} candidates · errors: ${bad.length}`);
  bad.forEach(b => console.error(' ', b));
  if (bad.length) process.exit(1);

  data.distUnitEn = 'constituencies';
  writeCountry(cfg.cc, cfg.yr, data, {
    src: cfg.srcUrl, page: 'https://en.wikipedia.org/',
    srcTh: cfg.srcTh, srcEn: cfg.srcEn, parties: cfg.parties, d: candD
  }, cfg.headerTh, cfg.candHeaderTh);
}

/* 1) SAINT LUCIA (lc-2025) — 17 Constituencies */
const LC_MAP = {
  'anse la raye canaries': 'AR',
  'babonneau': 'CA', 'castries central': 'CA', 'castries east': 'CA',
  'castries north': 'CA', 'castries south': 'CA', 'castries south east': 'CA',
  'choiseul': 'CH', 'dennery north': 'DE', 'dennery south': 'DE',
  'gros islet': 'GI', 'laborie': 'LA', 'micoud north': 'MI', 'micoud south': 'MI',
  'soufriere': 'SO', 'vieux fort north': 'VF', 'vieux fort south': 'VF'
};
buildStandard9Col({
  cc: 'lc', yr: '2025',
  srcUrl: 'https://en.wikipedia.org/wiki/2025_Saint_Lucian_general_election',
  srcTh: 'ผลเลือกตั้งรายเขต เซนต์ลูเซีย (วิกิพีเดีย)', srcEn: 'constituency results (Wikipedia)',
  headerTh: 'ผลเลือกตั้งทั่วไปเซนต์ลูเซีย 2025 (10 เขต · 17 ที่นั่ง)',
  candHeaderTh: 'ผู้สมัครทุกคนรายเขต เซนต์ลูเซีย 2025 (17 เขต)',
  mapRegion: c => { const r = LC_MAP[normStr(c)]; if (!r) throw new Error('Unmapped LC: ' + c); return r; },
  mapParty: t => /Saint Lucia Labour Party/i.test(t) ? { code: 'SLP', key: 'SLP' }
    : /United Workers Party/i.test(t) ? { code: 'UWP', key: 'UWP' }
    : /Independent/i.test(t) ? { code: 'IND', key: 'IND' } : { code: 'OTH', key: 'OTH' },
  parties: { SLP: { s: 'SLP', color: '#DC2626' }, UWP: { s: 'UWP', color: '#EAB308' }, OTH: { s: 'Other', color: '#64748B' } },
  want: { SLP: 14, IND: 2, UWP: 1 }
});

/* 2) SAINT VINCENT & THE GRENADINES (vc-2025) — 15 Constituencies */
const VC_MAP = {
  'central kingstown': 'Saint George', 'east kingstown': 'Saint George', 'west kingstown': 'Saint George',
  'east saint george': 'Saint George', 'west saint george': 'Saint George', 'marriaqua': 'Saint George',
  'north windward': 'Charlotte', 'north central windward': 'Charlotte',
  'south central windward': 'Charlotte', 'south windward': 'Charlotte',
  'south leeward': 'Saint Andrew', 'central leeward': 'Saint Patrick', 'north leeward': 'Saint David',
  'northern grenadines': 'Grenadines', 'southern grenadines': 'Grenadines'
};
buildStandard9Col({
  cc: 'vc', yr: '2025',
  srcUrl: 'https://en.wikipedia.org/wiki/2025_Vincentian_general_election',
  srcTh: 'ผลเลือกตั้งรายเขต เซนต์วินเซนต์ฯ (วิกิพีเดีย)', srcEn: 'constituency results (Wikipedia)',
  headerTh: 'ผลเลือกตั้งทั่วไปเซนต์วินเซนต์ฯ 2025 (6 แพริช · 15 ที่นั่ง)',
  candHeaderTh: 'ผู้สมัครทุกคนรายเขต เซนต์วินเซนต์ฯ 2025 (15 เขต)',
  mapRegion: c => { const r = VC_MAP[normStr(c)]; if (!r) throw new Error('Unmapped VC: ' + c); return r; },
  mapParty: t => /New Democratic Party/i.test(t) ? { code: 'NDP', key: 'NDP' }
    : /Unity Labour Party/i.test(t) ? { code: 'ULP', key: 'ULP' } : { code: 'IND', key: 'IND' },
  parties: { NDP: { s: 'NDP', color: '#EAB308' }, ULP: { s: 'ULP', color: '#DC2626' } },
  want: { NDP: 14, ULP: 1 }
});

/* 3) GRENADA (gd-2022) — 15 Constituencies */
buildStandard9Col({
  cc: 'gd', yr: '2022',
  srcUrl: 'https://en.wikipedia.org/wiki/2022_Grenadian_general_election',
  srcTh: 'ผลเลือกตั้งรายเขต เกรนาดา (วิกิพีเดีย)', srcEn: 'constituency results (Wikipedia)',
  headerTh: 'ผลเลือกตั้งทั่วไปเกรนาดา 2022 (7 แพริช · 15 ที่นั่ง)',
  candHeaderTh: 'ผู้สมัครทุกคนรายเขต เกรนาดา 2022 (15 เขต)',
  mapRegion: c => {
    if (/Carriacou/i.test(c)) return 'Southern Grenadine Islands';
    if (/Andrew/i.test(c)) return 'Saint Andrew';
    if (/David/i.test(c)) return 'Saint David';
    if (/George/i.test(c)) return 'Saint George';
    if (/John/i.test(c)) return 'Saint John';
    if (/Mark/i.test(c)) return 'Saint Mark';
    if (/Patrick/i.test(c)) return 'Saint Patrick';
    throw new Error('Unmapped GD: ' + c);
  },
  mapParty: t => /National Democratic Congress/i.test(t) ? { code: 'NDC', key: 'NDC' }
    : /New National Party/i.test(t) ? { code: 'NNP', key: 'NNP' }
    : /Independent/i.test(t) ? { code: 'OTH', key: 'IND' } : { code: 'OTH', key: 'OTH' },
  parties: { NDC: { s: 'NDC', color: '#EAB308' }, NNP: { s: 'NNP', color: '#16A34A' }, OTH: { s: 'Other', color: '#64748B' } },
  want: { NDC: 9, NNP: 6 }
});
