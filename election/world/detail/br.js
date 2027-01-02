/* election/world/detail/br.js — การ์ดละเอียด: บราซิล */
(window.EWORLD_DETAIL = window.EWORLD_DETAIL || {})['076'] = {
  asOf: '2 ม.ค. 2570', asOfEn: '2 Jan 2027',
  seats: {
    t: 'ผลเลือกตั้ง ปธน. 25 ต.ค. 2026 (รอบ 2 ชี้ขาด)', tEn: 'Presidential Runoff, 25 Oct 2026',
    isPct: true, top: 2,
    parties: [
      ['ลูลา ดา ซิลวา (PT)', 'Lula da Silva (PT)', '#DC2626', 51.79, '64.26M'],
      ['ฟลาวิโอ บอลโซนาโร (PL)', 'Flávio Bolsonaro (PL)', '#2563EB', 48.21, '59.83M']
    ],
    note: 'ลูลาชนะสมัยที่ 4 ด้วยส่วนต่าง 3.58 จุด (ราว 4.43 ล้านเสียง) ในระบบลงคะแนนอิเล็กทรอนิกส์ที่ประกาศผลได้ภายในคืนเดียว',
    noteEn: 'Lula da Silva won a 4th term by 3.58 points (~4.43M votes) using Brazil’s nationwide electronic voting machines'
  },
  turnout: { t: 'ผู้มาใช้สิทธิ (บังคับ · รอบ 2 ต.ค. 2026)', tEn: 'Turnout (Compulsory · Oct 2026)', pct: 80.78, votes: 124082273, note: 'บังคับใช้สิทธิอายุ 18–70 ปี · สูงกว่าไทย +9.4 จุด', noteEn: 'Compulsory for ages 18–70 · +9.4 pts above Thailand' },
  system: {
    t: 'วิธีเลือกตั้งบราซิล', tEn: 'How Brazilian elections work',
    sub: 'ระบบ ปธน. 2 รอบ + เครื่องลงคะแนนไฟฟ้า', subEn: 'Two-round President + Electronic voting',
    ballots: [
      { t: 'ประธานาธิบดี (2 รอบ)', tEn: 'President (2 rounds)', seats: 1, how: 'ต้องได้ >50% ของบัตรดีในรอบแรก หากไม่ถึง จัดรอบชี้ขาด 2 คนสุดท้าย', howEn: 'Majority required in round 1; otherwise top two face off in a runoff.' },
      { t: 'สภาผู้แทนฯ (513 ที่นั่ง)', tEn: 'Chamber of Deputies (513)', seats: 513, how: 'ระบบสัดส่วนบัญชีเปิดแยกตาม 26 รัฐ + เขตเมืองหลวง วาระ 4 ปี', howEn: 'Open-list proportional across 26 states + Federal District; 4-year term.' }
    ],
    facts: [
      { k: 'ใครเลือกได้', kEn: 'Who can vote', v: 'บังคับใช้อายุ 18–70 ปี · สมัครใจสำหรับอายุ 16–17 และเกิน 70 ปี', vEn: 'Compulsory for ages 18–70; optional for 16–17 and over 70' },
      { k: 'วุฒิสภา (81 ที่นั่ง)', kEn: 'Federal Senate (81)', v: 'รัฐละ 3 คนเท่ากัน วาระ 8 ปี (เลือกตั้งสลับ 1/3 และ 2/3 ทุก 4 ปี)', vEn: '3 senators per state, 8-year staggered terms' }
    ]
  },
  timeline: {
    t: 'เส้นเลือกตั้ง ปธน. บราซิล 2002–2026', tEn: 'Brazilian Presidential Elections, 2002–2026',
    legend: 'แดง = พรรคแรงงาน (PT) · น้ำเงิน = ฝ่ายขวา (PSL/PL)',
    legendEn: 'Red = Workers’ Party (PT) · Blue = Right-wing (PSL/PL)',
    items: function (h) {
      var E = h.EN;
      return [
        { kind: 'vote', year: 2002, date: E ? '27 Oct 2002' : '27 ต.ค. 2002', pct: 79.5, color: '#DC2626', title: E ? 'Lula da Silva (61.3%)' : 'ลูลา ชนะครั้งแรก 61.3%', sub: E ? 'Workers’ Party (PT) · turnout 79.5%' : 'พรรคแรงงาน PT · ใช้สิทธิ 79.5%' },
        { kind: 'vote', year: 2006, date: E ? '29 Oct 2006' : '29 ต.ค. 2006', pct: 81.0, color: '#DC2626', title: E ? 'Lula re-elected (60.8%)' : 'ลูลา ชนะสมัย 2 (60.8%)', sub: E ? 'Turnout 81.0%' : 'ใช้สิทธิ 81.0%' },
        { kind: 'vote', year: 2010, date: E ? '31 Oct 2010' : '31 ต.ค. 2010', pct: 78.5, color: '#DC2626', title: E ? 'Dilma Rousseff (56.1%)' : 'ดิลมา รูสเซฟฟ์ (ปธน. หญิงคนแรก)', sub: E ? 'PT · turnout 78.5%' : 'PT · 56.1% · ใช้สิทธิ 78.5%' },
        { kind: 'vote', year: 2014, date: E ? '26 Oct 2014' : '26 ต.ค. 2014', pct: 78.9, color: '#DC2626', title: E ? 'Dilma Rousseff (51.6%)' : 'รูสเซฟฟ์ เฉือนชนะสมัย 2 (51.6%)', sub: E ? 'Turnout 78.9%' : 'ใช้สิทธิ 78.9%' },
        { kind: 'vote', year: 2018, date: E ? '28 Oct 2018' : '28 ต.ค. 2018', pct: 78.7, color: '#2563EB', title: E ? 'Jair Bolsonaro (55.1%)' : 'ฌาอีร์ บอลโซนาโร ชนะ 55.1%', sub: E ? 'Ended 13-year PT era · turnout 78.7%' : 'ขั้วขวาชนะ · ใช้สิทธิ 78.7%' },
        { kind: 'vote', year: 2022, date: E ? '30 Oct 2022' : '30 ต.ค. 2022', pct: 79.4, color: '#DC2626', title: E ? 'Lula returns (50.9%)' : 'ลูลา คืนอำนาจเฉือนชนะ 50.9%', sub: E ? 'Closest runoff in history · turnout 79.4%' : 'เฉือนบอลโซนาโร 1.8 จุด · ใช้สิทธิ 79.4%' },
        { kind: 'vote', year: 2026, date: E ? '25 Oct 2026' : '25 ต.ค. 2026', pct: 80.8, color: '#DC2626', title: E ? 'Lula wins 4th term (51.8%)' : 'ลูลา ชนะสมัยที่ 4 (51.79%)', sub: E ? 'Defeated Flávio Bolsonaro · turnout 80.8%' : 'ชนะฟลาวิโอ บอลโซนาโร · ใช้สิทธิ 80.8%', href: 'index.html?country=br&cy=2026', hrefText: E ? 'See 2026 map' : 'ดูแผนที่ปี 2026' }
      ];
    }
  },
  sources: [
    { t: 'ศาลเลือกตั้งสูงสุดบราซิล (TSE)', tEn: 'Superior Electoral Court of Brazil (TSE)', href: 'https://resultados.tse.jus.br/' },
    { t: 'การเลือกตั้ง ปธน. บราซิล 2026 (Wikipedia)', tEn: '2026 Brazilian presidential election (Wikipedia)', href: 'https://en.wikipedia.org/wiki/2026_Brazilian_presidential_election' }
  ]
};
