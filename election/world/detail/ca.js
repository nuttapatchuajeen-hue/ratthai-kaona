/* election/world/detail/ca.js — การ์ดละเอียด: แคนาดา */
(window.EWORLD_DETAIL = window.EWORLD_DETAIL || {})['124'] = {
  asOf: '2 ม.ค. 2570', asOfEn: '2 Jan 2027',
  seats: {
    t: 'ผลเลือกตั้งรัฐบาลกลาง 28 เม.ย. 2025 (343 เขต)', tEn: 'Federal Result, 28 Apr 2025 (343 seats)',
    majority: 172, top: 5,
    parties: [
      ['เสรีนิยม (Liberal)', 'Liberal Party', '#D71920', 169],
      ['อนุรักษนิยม (Conservative)', 'Conservative Party', '#1A4782', 144],
      ['บล็อกเกแบ็กกัว (BQ)', 'Bloc Québécois', '#33B2CC', 22],
      ['ประชาธิปไตยใหม่ (NDP)', 'New Democratic Party (NDP)', '#F37021', 7],
      ['กรีน (Green)', 'Green Party', '#3D9B35', 1]
    ],
    note: 'พรรคเสรีนิยมนำโดยนายกฯ มาร์ก คาร์นีย์ พลิกแซงชนะ 169 ที่นั่ง (ขาดเพียง 3 ที่นั่งจากเสียงข้างมาก 172) ตั้งรัฐบาลเสียงข้างน้อยต่อเป็นสมัยที่ 4',
    noteEn: 'PM Mark Carney’s Liberals rebounded to 169 seats (3 short of a 172 majority), forming a 4th consecutive Liberal government'
  },
  turnout: { t: 'ผู้มาใช้สิทธิ (28 เม.ย. 2025)', tEn: 'Turnout (28 Apr 2025)', pct: 69.0, note: 'สูงสุดนับตั้งแต่ปี 1993 · ต่ำกว่าไทย 2.4 จุด', noteEn: 'Highest since 1993 · 2.4 pts below Thailand' },
  system: {
    t: 'วิธีเลือกตั้งแคนาดา', tEn: 'How Canadian elections work',
    sub: 'กาบัตร 1 ใบ (FPTP 343 เขต)', subEn: 'Single ballot (343 FPTP ridings)',
    ballots: [
      { t: 'สภาสามัญชน (343 เขต)', tEn: 'House of Commons (343)', seats: 343, how: 'เขตละ 1 คน ผู้ได้คะแนนมากที่สุดชนะทันที (ขยายจาก 338 เป็น 343 เขตในปี 2025)', howEn: 'One MP per riding by plurality (expanded from 338 to 343 seats in 2025).' }
    ],
    facts: [
      { k: 'ใครเลือกได้', kEn: 'Who can vote', v: 'พลเมืองแคนาดาอายุ 18 ปีขึ้นไป', vEn: 'Canadian citizens aged 18+' },
      { k: 'วาระของสภา', kEn: 'Term', v: 'สูงสุด 4 ปีตามกฎหมาย (หรือยุบสภาก่อนกำหนด)', vEn: 'Fixed 4-year schedule, subject to earlier dissolution' },
      { k: 'วุฒิสภา (Senate)', kEn: 'Senate', v: '105 ที่นั่ง มาจากการแต่งตั้ง (ดำรงตำแหน่งถึงอายุ 75 ปี)', vEn: '105 appointed senators serving until age 75' }
    ]
  },
  timeline: {
    t: 'เส้นเวลาเลือกตั้งแคนาดา 2006–2025', tEn: 'Canadian Federal Elections, 2006–2025',
    legend: 'แดง = เสรีนิยม (Liberal) · น้ำเงิน = อนุรักษนิยม (Conservative)',
    legendEn: 'Red = Liberal · Blue = Conservative',
    items: function (h) {
      var E = h.EN;
      return [
        { kind: 'vote', year: 2006, date: E ? '23 Jan 2006' : '23 ม.ค. 2006', pct: 64.7, color: '#1A4782', title: E ? 'Conservatives win minority (124)' : 'อนุรักษนิยมชนะเสียงข้างน้อย 124', sub: E ? 'PM Stephen Harper · turnout 64.7%' : 'นายกฯ สตีเฟน ฮาร์เปอร์ · ใช้สิทธิ 64.7%' },
        { kind: 'vote', year: 2011, date: E ? '2 May 2011' : '2 พ.ค. 2011', pct: 61.1, color: '#1A4782', title: E ? 'Conservative majority (166/308)' : 'อนุรักษนิยมครองเสียงข้างมาก 166/308', sub: E ? 'PM Stephen Harper · NDP rose to 103 · turnout 61.1%' : 'ฮาร์เปอร์เสียงข้างมาก · ใช้สิทธิ 61.1%' },
        { kind: 'vote', year: 2015, date: E ? '19 Oct 2015' : '19 ต.ค. 2015', pct: 68.3, color: '#D71920', title: E ? 'Liberal majority (184/338)' : 'เสรีนิยมพลิกชนะขาด 184/338', sub: E ? 'PM Justin Trudeau · turnout 68.3%' : 'นายกฯ จัสติน ทรูโด · ใช้สิทธิ 68.3%' },
        { kind: 'vote', year: 2019, date: E ? '21 Oct 2019' : '21 ต.ค. 2019', pct: 67.0, color: '#D71920', title: E ? 'Liberal minority (157/338)' : 'เสรีนิยมเสียงข้างน้อย 157/338', sub: E ? 'PM Justin Trudeau · turnout 67.0%' : 'ทรูโดสมัย 2 · ใช้สิทธิ 67.0%' },
        { kind: 'vote', year: 2021, date: E ? '20 Sep 2021' : '20 ก.ย. 2021', pct: 62.6, color: '#D71920', title: E ? 'Liberal minority (160/338)' : 'เสรีนิยมเสียงข้างน้อย 160/338', sub: E ? 'PM Justin Trudeau 3rd term · turnout 62.6%' : 'ทรูโดสมัย 3 · ใช้สิทธิ 62.6%' },
        { kind: 'vote', year: 2025, date: E ? '28 Apr 2025' : '28 เม.ย. 2025', pct: 69.0, color: '#D71920', title: E ? 'Liberals rebound to 169/343' : 'เสรีนิยมพลิกชนะ 169/343 (คาร์นีย์)', sub: E ? 'PM Mark Carney · Con 144 · turnout 69.0%' : 'นายกฯ มาร์ก คาร์นีย์ · Con 144 · ใช้สิทธิ 69.0%', href: 'index.html?country=ca&cy=2025', hrefText: E ? 'See 2025 map' : 'ดูแผนที่ปี 2025' }
      ];
    }
  },
  sources: [
    { t: 'Elections Canada (ผลทางการเลือกตั้งครั้งที่ 45)', tEn: 'Elections Canada (45th General Election Results)', href: 'https://www.elections.ca/res/rep/off/ovrGE45/home.html' },
    { t: 'การเลือกตั้งแคนาดา 2025 (Wikipedia)', tEn: '2025 Canadian federal election (Wikipedia)', href: 'https://en.wikipedia.org/wiki/2025_Canadian_federal_election' }
  ]
};
