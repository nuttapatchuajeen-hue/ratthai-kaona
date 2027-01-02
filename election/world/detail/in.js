/* election/world/detail/in.js — การ์ดละเอียด: อินเดีย */
(window.EWORLD_DETAIL = window.EWORLD_DETAIL || {})['356'] = {
  asOf: '2 ม.ค. 2570', asOfEn: '2 Jan 2027',
  seats: {
    t: 'ผลเลือกตั้ง Lok Sabha 2024 (543 เขต)', tEn: 'Lok Sabha Result, 2024 (543 seats)',
    majority: 272, top: 4,
    parties: [
      ['แนวร่วม NDA (นำโดย BJP)', 'NDA (BJP-led)', '#F97316', 293],
      ['แนวร่วม INDIA (นำโดย INC)', 'INDIA (INC-led)', '#0284C7', 234],
      ['พรรคอื่น / อิสระ', 'Others / Independents', '#64748B', 16]
    ],
    note: 'พรรค BJP ได้ 240 ที่นั่ง (ลดจาก 303 ในปี 2019 · ต่ำกว่าเกณฑ์พรรคเดียว 272) จึงตั้งรัฐบาลผสม NDA นำโดยนายกฯ นเรนทรา โมดี สมัยที่ 3',
    noteEn: 'BJP won 240 seats (down from 303 in 2019), forming a third-term NDA coalition under PM Narendra Modi (293 seats)'
  },
  turnout: { t: 'ผู้มาใช้สิทธิ (19 เม.ย. – 1 มิ.ย. 2024)', tEn: 'Turnout (19 Apr – 1 Jun 2024)', pct: 66.1, note: 'มาใช้สิทธิ 646,420,869 คน จากผู้มีสิทธิ 979,751,847 คน · กกต. อินเดียคิด % โดยไม่รวมเขตสุรัต ซึ่งมีผู้สมัครคนเดียวจึงไม่ต้องลงคะแนน', noteEn: '646,420,869 people voted out of 979,751,847 registered electors · the Election Commission’s % leaves out Surat, which was uncontested' },
  system: {
    t: 'วิธีเลือกตั้งอินเดีย (ใหญ่ที่สุดในโลก)', tEn: 'How Indian elections work (World’s largest)',
    sub: '7 เฟส · เครื่องลงคะแนน EVM', subEn: '7 phases · Electronic Voting (EVM)',
    ballots: [
      { t: 'สภาโลกสภา (Lok Sabha)', tEn: 'House of the People (Lok Sabha)', seats: 543, how: 'แบ่งเขตคนเดียว FPTP 543 เขต ทยอยลงคะแนน 7 ระยะตลอด 6 สัปดาห์', howEn: '543 single-member FPTP constituencies voting across 7 phases over 6 weeks.' }
    ],
    facts: [
      { k: 'ผู้มีสิทธิเลือกตั้ง', kEn: 'Electorate', v: 'ราว 980 ล้านคน (ใหญ่ที่สุดในโลก · อายุ 18 ปีขึ้นไป)', vEn: 'About 980 million eligible voters (world’s largest, aged 18+)' },
      { k: 'วาระของสภา', kEn: 'Term', v: '5 ปี (สภาสูง Rajya Sabha 245 ที่นั่ง วาระ 6 ปี เลือกทางอ้อมโดยสภารัฐ)', vEn: '5 years (Upper house Rajya Sabha: 245 seats, 6-year indirect terms)' },
      { k: 'ปุ่ม NOTA', kEn: 'NOTA option', v: 'เครื่องลงคะแนน EVM ทุกเครื่องมีปุ่ม "ไม่เลือกใครเลย" (None of the Above)', vEn: 'Every EVM includes a “None of the Above” (NOTA) button' }
    ]
  },
  timeline: {
    t: 'เส้นเวลาเลือกตั้งอินเดีย 1999–2024', tEn: 'Indian General Elections, 1999–2024',
    legend: 'ส้ม = BJP/NDA · ฟ้า = Congress (INC)/UPA',
    legendEn: 'Orange = BJP/NDA · Blue = Congress (INC)/UPA',
    items: function (h) {
      var E = h.EN;
      return [
        { kind: 'vote', year: 1999, date: E ? 'Sep–Oct 1999' : 'ก.ย.–ต.ค. 1999', pct: 60.0, color: '#F97316', title: E ? 'NDA coalition wins (298 seats)' : 'NDA ชนะ 298 ที่นั่ง', sub: E ? 'PM Atal Bihari Vajpayee · turnout 60.0%' : 'นายกฯ วาชปายี · ใช้สิทธิ 60.0%' },
        { kind: 'vote', year: 2004, date: E ? 'Apr–May 2004' : 'เม.ย.–พ.ค. 2004', pct: 58.1, color: '#0284C7', title: E ? 'Congress/UPA upset win' : 'คองเกรส (UPA) พลิกชนะ', sub: E ? 'PM Manmohan Singh · turnout 58.1%' : 'นายกฯ มันโมฮัน ซิงห์ · ใช้สิทธิ 58.1%' },
        { kind: 'vote', year: 2009, date: E ? 'Apr–May 2009' : 'เม.ย.–พ.ค. 2009', pct: 58.2, color: '#0284C7', title: E ? 'Congress/UPA 2nd term (262 seats)' : 'คองเกรส (UPA) ชนะสมัย 2', sub: E ? 'PM Manmohan Singh · turnout 58.2%' : 'นายกฯ มันโมฮัน ซิงห์ · ใช้สิทธิ 58.2%' },
        { kind: 'vote', year: 2014, date: E ? 'Apr–May 2014' : 'เม.ย.–พ.ค. 2014', pct: 66.4, color: '#F97316', title: E ? 'BJP landslide (282 · NDA 336)' : 'BJP ชนะพรรคเดียว 282 ที่นั่ง (NDA 336)', sub: E ? 'PM Narendra Modi · turnout 66.4%' : 'นายกฯ นเรนทรา โมดี · ใช้สิทธิ 66.4%' },
        { kind: 'vote', year: 2019, date: E ? 'Apr–May 2019' : 'เม.ย.–พ.ค. 2019', pct: 67.4, color: '#F97316', title: E ? 'BJP expands to 303 (NDA 353)' : 'BJP พุ่ง 303 ที่นั่ง (NDA 353)', sub: E ? 'PM Narendra Modi 2nd term · turnout 67.4%' : 'โมดีสมัย 2 · ใช้สิทธิ 67.4%' },
        { kind: 'vote', year: 2024, date: E ? 'Apr–Jun 2024' : 'เม.ย.–มิ.ย. 2024', pct: 66.1, color: '#F97316', title: E ? 'NDA 293 · INDIA surges to 234' : 'NDA 293 · ฝ่ายค้าน INDIA พุ่ง 234 ที่นั่ง', sub: E ? 'Modi 3rd term in coalition · turnout 66.1%' : 'โมดีตั้งรัฐบาลผสมสมัย 3 · ใช้สิทธิ 66.1%', href: 'index.html?country=in&cy=2024', hrefText: E ? 'See 2024 map' : 'ดูแผนที่ปี 2024' }
      ];
    }
  },
  sources: [
    { t: 'กกต. อินเดีย · Atlas 2024 หน้า 27 (% ผู้มาใช้สิทธิ)', tEn: 'ECI Atlas 2024, page 27 (turnout %)', href: 'https://www.eci.gov.in/EBooks/atlas-2024/files/basic-html/page27.html' },
    { t: 'กกต. อินเดีย · จำนวนผู้มีสิทธิและผู้มาใช้สิทธิ 2024 (PIB)', tEn: 'ECI release on electors and votes polled, 2024 (PIB)', href: 'https://pib.gov.in/PressReleasePage.aspx?PRID=2088064' },
    { t: 'คณะกรรมการการเลือกตั้งอินเดีย (ECI)', tEn: 'Election Commission of India (ECI)', href: 'https://results.eci.gov.in/' },
    { t: 'การเลือกตั้งทั่วไปอินเดีย 2024 (Wikipedia)', tEn: '2024 Indian general election (Wikipedia)', href: 'https://en.wikipedia.org/wiki/2024_Indian_general_election' }
  ]
};
