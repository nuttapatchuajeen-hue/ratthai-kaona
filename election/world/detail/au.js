/* election/world/detail/au.js — การ์ดละเอียด: ออสเตรเลีย */
(window.EWORLD_DETAIL = window.EWORLD_DETAIL || {})['036'] = {
  asOf: '2 ม.ค. 2570', asOfEn: '2 Jan 2027',
  seats: {
    t: 'ผลเลือกตั้งรัฐบาลกลาง 3 พ.ค. 2025 (150 เขต)', tEn: 'Federal Result, 3 May 2025 (150 seats)',
    majority: 76, top: 4,
    parties: [
      ['แรงงาน (Labor)', 'Australian Labor Party', '#E11D48', 94],
      ['แนวร่วมเสรีนิยม-ชาติ (Coalition)', 'Liberal–National Coalition', '#1D4ED8', 43],
      ['อิสระ / พรรคเล็ก', 'Independents / Others', '#14B8A6', 12],
      ['กรีนส์ (Greens)', 'Australian Greens', '#16A34A', 1]
    ],
    note: 'พรรคแรงงานของนายกฯ แอนโทนี แอลบาเนซี ชนะถล่มทลาย 94/150 ที่นั่ง สูงสุดในประวัติศาสตร์พรรค (ลดขนาดสภาจาก 151 เหลือ 150 เขต)',
    noteEn: 'PM Anthony Albanese’s Labor won a historic 94 of 150 seats, reducing the Coalition to 43'
  },
  turnout: { t: 'ผู้มาใช้สิทธิ (บังคับตามกฎหมาย · พ.ค. 2025)', tEn: 'Turnout (Compulsory · May 2025)', pct: 90.7, note: 'บังคับลงคะแนนตั้งแต่ปี 1924 (ไม่ไปถูกปรับ) · สูงกว่าไทย +19.3 จุด', noteEn: 'Compulsory voting since 1924 · +19.3 pts above Thailand' },
  system: {
    t: 'วิธีเลือกตั้งออสเตรเลีย (เรียงลำดับ)', tEn: 'How Australian elections work (Preferential)',
    sub: 'บังคับใช้สิทธิ + เรียงอันดับความชอบ', subEn: 'Compulsory + Ranked-Choice',
    ballots: [
      { t: 'สภาผู้แทนฯ (150 เขต · IRV)', tEn: 'House (150 seats · IRV)', seats: 150, how: 'ผู้มีสิทธิเรียงลำดับ 1, 2, 3… ครบทุกคน โอนคะแนนอันดับรองจนมีผู้ชนะเกิน 50%', howEn: 'Full preferential voting; preferences transfer until a candidate passes 50%.' },
      { t: 'วุฒิสภา (76 ที่นั่ง · STV)', tEn: 'Senate (76 seats · STV)', seats: 76, how: 'สัดส่วนแบบโอนคะแนนได้ (รัฐละ 12 · ดินแดนละ 2) วาระ 6 ปี เลือกครึ่งสภาทุก 3 ปี', howEn: 'Single Transferable Vote (12 per state, 2 per territory); half elected every 3 years.' }
    ],
    facts: [
      { k: 'ใครเลือกได้', kEn: 'Who can vote', v: 'พลเมืองออสเตรเลียอายุ 18 ปีขึ้นไป (บังคับลงทะเบียนและลงคะแนน)', vEn: 'Australian citizens aged 18+ (compulsory enrolment and voting)' },
      { k: 'วาระของสภา', kEn: 'House term', v: 'สูงสุด 3 ปี (สั้นที่สุดแห่งหนึ่งของโลก)', vEn: 'Up to 3 years (one of the shortest national terms)' }
    ]
  },
  timeline: {
    t: 'เส้นเวลาเลือกตั้งออสเตรเลีย 2004–2025', tEn: 'Australian Federal Elections, 2004–2025',
    legend: 'แดง = แรงงาน (Labor) · น้ำเงิน = แนวร่วมเสรีนิยม-ชาติ (Coalition)',
    legendEn: 'Red = Labor · Blue = Liberal–National Coalition',
    items: function (h) {
      var E = h.EN;
      return [
        { kind: 'vote', year: 2004, date: E ? '9 Oct 2004' : '9 ต.ค. 2004', pct: 94.3, color: '#1D4ED8', title: E ? 'Coalition wins 4th term (87/150)' : 'Coalition ชนะสมัย 4 (87/150)', sub: E ? 'PM John Howard · turnout 94.3%' : 'นายกฯ จอห์น โฮเวิร์ด · ใช้สิทธิ 94.3%' },
        { kind: 'vote', year: 2007, date: E ? '24 Nov 2007' : '24 พ.ย. 2007', pct: 94.8, color: '#E11D48', title: E ? 'Labor landslide (83/150)' : 'แรงงานชนะ 83/150 (เควิน รัดด์)', sub: E ? 'PM Kevin Rudd · turnout 94.8%' : 'นายกฯ เควิน รัดด์ · ใช้สิทธิ 94.8%' },
        { kind: 'vote', year: 2013, date: E ? '7 Sep 2013' : '7 ก.ย. 2013', pct: 93.2, color: '#1D4ED8', title: E ? 'Coalition returns (90/150)' : 'Coalition ทวงคืน 90/150', sub: E ? 'PM Tony Abbott · turnout 93.2%' : 'นายกฯ โทนี แอบบอตต์ · ใช้สิทธิ 93.2%' },
        { kind: 'vote', year: 2019, date: E ? '18 May 2019' : '18 พ.ค. 2019', pct: 91.9, color: '#1D4ED8', title: E ? 'Coalition surprise win (77/151)' : 'Coalition พลิกชนะต่อ 77/151', sub: E ? 'PM Scott Morrison · turnout 91.9%' : 'นายกฯ สก็อตต์ มอร์ริสัน · ใช้สิทธิ 91.9%' },
        { kind: 'vote', year: 2022, date: E ? '21 May 2022' : '21 พ.ค. 2022', pct: 89.8, color: '#E11D48', title: E ? 'Labor wins 77/151' : 'แรงงานชนะ 77/151 (แอลบาเนซี)', sub: E ? 'PM Anthony Albanese · Teal wave · turnout 89.8%' : 'นายกฯ แอลบาเนซี · คลื่นผู้สมัครอิสระ · ใช้สิทธิ 89.8%' },
        { kind: 'vote', year: 2025, date: E ? '3 May 2025' : '3 พ.ค. 2025', pct: 90.7, color: '#E11D48', title: E ? 'Labor historic landslide (94/150)' : 'แรงงานถล่มทลาย 94/150 ที่นั่ง', sub: E ? 'PM Anthony Albanese 2nd term · turnout 90.7%' : 'แอลบาเนซีสมัย 2 สูงสุดในประวัติศาสตร์พรรค · ใช้สิทธิ 90.7%', href: 'index.html?country=au&cy=2025', hrefText: E ? 'See 2025 map' : 'ดูแผนที่ปี 2025' }
      ];
    }
  },
  sources: [
    { t: 'คณะกรรมการการเลือกตั้งออสเตรเลีย (AEC · ผลทางการ 2025)', tEn: 'Australian Electoral Commission (AEC 2025)', href: 'https://results.aec.gov.au/31496/Website/HouseDefault-31496.htm' },
    { t: 'การเลือกตั้งออสเตรเลีย 2025 (Wikipedia)', tEn: '2025 Australian federal election (Wikipedia)', href: 'https://en.wikipedia.org/wiki/2025_Australian_federal_election' }
  ]
};
