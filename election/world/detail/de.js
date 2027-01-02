/* election/world/detail/de.js — การ์ดละเอียด: เยอรมนี */
(window.EWORLD_DETAIL = window.EWORLD_DETAIL || {})['276'] = {
  asOf: '2 ม.ค. 2570', asOfEn: '2 Jan 2027',
  seats: {
    t: 'ผลเลือกตั้ง 23 ก.พ. 2025 (Bundestag ชุดที่ 21)', tEn: 'Result, 23 Feb 2025 (21st Bundestag)',
    majority: 316, top: 6,
    parties: [
      ['CDU/CSU', 'CDU/CSU (Union)', '#475569', 172, 36],
      ['AfD', 'AfD', '#009EE0', 42, 110],
      ['SPD', 'SPD', '#E3000F', 44, 76],
      ['กรีน (Grüne)', 'Alliance 90/The Greens', '#1AA037', 12, 73],
      ['ฝ่ายซ้าย (Die Linke)', 'The Left (Die Linke)', '#BE3075', 6, 58],
      ['SSW (ชนกลุ่มน้อย)', 'SSW', '#003C8F', 0, 1]
    ],
    note: 'ในวงเล็บ = ส.ส. เขต + บัญชีรายชื่อรัฐ · กฎหมายใหม่ปี 2023 ตรึงขนาดสภาไว้ที่ 630 ที่นั่งพอดี (BSW 4.97% และ FDP 4.3% ต่ำกว่าเกณฑ์ 5%)',
    noteEn: 'In brackets: district + state list seats · 2023 reform fixed parliament at 630 seats (BSW 4.97% and FDP 4.3% missed the 5% threshold)'
  },
  turnout: { t: 'ผู้มาใช้สิทธิ (23 ก.พ. 2025)', tEn: 'Turnout (23 Feb 2025)', eligible: 60510631, voted: 49928653 },
  system: {
    t: 'วิธีเลือกตั้งสภาเยอรมนี (MMP)', tEn: 'How the Bundestag is elected (MMP)',
    sub: 'กาบัตร 2 ใบ (จัดสรรปันส่วนผสม)', subEn: 'Two votes (Mixed-Member Proportional)',
    ballots: [
      { t: 'เสียงที่ 1 เลือกคน (Erststimme)', tEn: 'First vote: district candidate', seats: 299, how: 'เลือกผู้แทน 299 เขต แต่จะเข้าสภาได้เฉพาะเท่าโควตาสัดส่วนที่พรรคได้จากเสียงที่ 2', howEn: '299 constituencies; winners take seats only up to their party’s second-vote share.' },
      { t: 'เสียงที่ 2 เลือกพรรค (Zweitstimme)', tEn: 'Second vote: party list', seats: 630, how: 'ตัวชี้ขาดสัดส่วนที่นั่งรวมทั้ง 630 ที่นั่งของสภา ต้องผ่านเกณฑ์ 5% หรือชนะ 3 เขต', howEn: 'Determines total share of all 630 seats; 5% threshold or 3 district wins required.' }
    ],
    facts: [
      { k: 'ใครเลือกได้', kEn: 'Who can vote', v: 'พลเมืองเยอรมัน อายุ 18 ปีขึ้นไป', vEn: 'German citizens aged 18 or older' },
      { k: 'วาระของสภา', kEn: 'Bundestag term', v: '4 ปี ยุบสภาได้เมื่อนายกฯ แพ้มติไว้วางใจและ ปธน. เห็นชอบ', vEn: '4 years; early dissolution only after a lost confidence vote approved by the President' },
      { k: 'เลือกนายกรัฐมนตรี', kEn: 'Federal Chancellor', v: 'สภา Bundestag ลงมติลับด้วยเสียงข้างมากเด็ดขาด (316+ เสียง)', vEn: 'Elected by secret ballot of an absolute Bundestag majority (316+)' },
      { k: 'สภาแห่งสหพันธรัฐ', kEn: 'Bundesrat', v: '69 เสียง เป็นผู้แทนจากรัฐบาล 16 รัฐ ไม่ได้เลือกตั้งโดยตรง', vEn: '69 votes representing the 16 state governments' }
    ]
  },
  timeline: {
    t: 'เส้นเวลาเลือกตั้งเยอรมนี 1998–2025', tEn: 'German Federal Elections, 1998–2025',
    legend: 'แท่งสูง = มาใช้สิทธิมาก · เทาเข้ม = CDU/CSU · แดง = SPD',
    legendEn: 'Taller bar = higher turnout · Slate = CDU/CSU · Red = SPD',
    items: function (h) {
      var E = h.EN;
      return [
        { kind: 'vote', year: 1998, date: E ? '27 Sep 1998' : '27 ก.ย. 1998', pct: 82.2, color: '#E3000F', title: E ? 'SPD wins (298 seats)' : 'SPD ชนะ 298 ที่นั่ง', sub: E ? 'Chancellor Gerhard Schröder · turnout 82.2%' : 'นายกฯ แกร์ฮาร์ด ชโรเดอร์ · ใช้สิทธิ 82.2%' },
        { kind: 'vote', year: 2002, date: E ? '22 Sep 2002' : '22 ก.ย. 2002', pct: 79.1, color: '#E3000F', title: E ? 'SPD narrowly holds (251 seats)' : 'SPD เฉือนชนะต่อ 251 ที่นั่ง', sub: E ? 'Chancellor Gerhard Schröder · turnout 79.1%' : 'นายกฯ แกร์ฮาร์ด ชโรเดอร์ · ใช้สิทธิ 79.1%' },
        { kind: 'vote', year: 2005, date: E ? '18 Sep 2005' : '18 ก.ย. 2005', pct: 77.7, color: '#475569', title: E ? 'CDU/CSU leads (226 seats)' : 'CDU/CSU นำ 226 ที่นั่ง (เริ่มยุคแมร์เคิล)', sub: E ? 'Chancellor Angela Merkel · turnout 77.7%' : 'นายกฯ อังเกลา แมร์เคิล · ใช้สิทธิ 77.7%' },
        { kind: 'vote', year: 2009, date: E ? '27 Sep 2009' : '27 ก.ย. 2009', pct: 70.8, color: '#475569', title: E ? 'CDU/CSU wins 239 seats' : 'CDU/CSU ชนะ 239 ที่นั่ง', sub: E ? 'Chancellor Angela Merkel · turnout 70.8%' : 'นายกฯ อังเกลา แมร์เคิล · ใช้สิทธิ 70.8%' },
        { kind: 'vote', year: 2013, date: E ? '22 Sep 2013' : '22 ก.ย. 2013', pct: 71.5, color: '#475569', title: E ? 'CDU/CSU surges to 311 seats' : 'CDU/CSU พุ่งคว้า 311 ที่นั่ง', sub: E ? 'Chancellor Angela Merkel · turnout 71.5%' : 'นายกฯ อังเกลา แมร์เคิล · ใช้สิทธิ 71.5%' },
        { kind: 'vote', year: 2017, date: E ? '24 Sep 2017' : '24 ก.ย. 2017', pct: 76.2, color: '#475569', title: E ? 'CDU/CSU 246 · AfD enters Bundestag' : 'CDU/CSU 246 · AfD เข้าสภาครั้งแรก', sub: E ? 'Chancellor Angela Merkel (4th term) · turnout 76.2%' : 'นายกฯ อังเกลา แมร์เคิล สมัยที่ 4 · ใช้สิทธิ 76.2%' },
        { kind: 'vote', year: 2021, date: E ? '26 Sep 2021' : '26 ก.ย. 2021', pct: 76.6, color: '#E3000F', title: E ? 'SPD wins 206 seats' : 'SPD คว้า 206 ที่นั่ง ตั้งรัฐบาลไฟจราจร', sub: E ? 'Chancellor Olaf Scholz · turnout 76.6% (76.4% after the Feb 2024 partial re-run in Berlin)' : 'นายกฯ โอลาฟ ชอลซ์ · ใช้สิทธิ 76.6% (หลังเลือกตั้งใหม่บางหน่วยในเบอร์ลิน ก.พ. 2024 เป็น 76.4%)' },
        { kind: 'vote', year: 2025, date: E ? '23 Feb 2025' : '23 ก.พ. 2025', pct: 82.5, color: '#475569', title: E ? 'CDU/CSU 208 · AfD rises to 152' : 'CDU/CSU ชนะ 208 · AfD พุ่งอันดับสอง 152', sub: E ? 'Highest turnout since reunification (82.5%)' : 'ใช้สิทธิสูงสุดนับตั้งแต่รวมประเทศ (82.5%)', href: 'index.html?country=de&cy=2025', hrefText: E ? 'See 2025 map' : 'ดูแผนที่ปี 2025' }
      ];
    }
  },
  sources: [
    { t: 'คณะกรรมการการเลือกตั้งสหพันธรัฐเยอรมนี (Die Bundeswahlleiterin)', tEn: 'Federal Returning Officer (Die Bundeswahlleiterin)', href: 'https://www.bundeswahlleiterin.de/en/bundestagswahlen/2025/ergebnisse.html' },
    { t: 'การเลือกตั้งสหพันธรัฐเยอรมนี 2025 (Wikipedia)', tEn: '2025 German federal election (Wikipedia)', href: 'https://en.wikipedia.org/wiki/2025_German_federal_election' }
  ]
};
