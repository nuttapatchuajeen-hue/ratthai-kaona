/* election/world/detail/ph.js — การ์ดละเอียด: ฟิลิปปินส์ */
(window.EWORLD_DETAIL = window.EWORLD_DETAIL || {})['608'] = {
  asOf: '2 ม.ค. 2570', asOfEn: '2 Jan 2027',
  seats: {
    t: 'ผลเลือกตั้ง ปธน. 9 พ.ค. 2022', tEn: 'Presidential Result, 9 May 2022',
    isPct: true, top: 4,
    parties: [
      ['บองบอง มาร์กอส (PFP)', 'Bongbong Marcos (PFP)', '#DC2626', 58.77, '31.63M'],
      ['เลนี โรเบรโด (อิสระ)', 'Leni Robredo (Ind.)', '#EC4899', 27.94, '15.04M'],
      ['แมนนี ปาเกียว (PROMDI)', 'Manny Pacquiao', '#2563EB', 6.81, '3.66M'],
      ['ผู้สมัครอื่น', 'Others', '#64748B', 6.48, '3.49M']
    ],
    note: 'มาร์กอส จูเนียร์ เป็นผู้สมัคร ปธน. คนแรกตั้งแต่ปี 1986 ที่ได้คะแนนเกิน 50% · รอง ปธน. เลือกแยกใบต่างหาก (ซารา ดูแตร์เต ชนะ 61.5%)',
    noteEn: 'First presidential winner since 1986 to cross 50% · Vice President is elected on a separate ballot (Sara Duterte won 61.5%)'
  },
  turnout: { t: 'ผู้มาใช้สิทธิ (9 พ.ค. 2022)', tEn: 'Turnout (9 May 2022)', pct: 83.07, votes: 53815284, note: 'สูงกว่าไทย +11.7 จุด (ไทย 71.42%)', noteEn: '+11.7 pts above Thailand (71.42%)' },
  system: {
    t: 'วิธีเลือกตั้งฟิลิปปินส์', tEn: 'How Philippine elections work',
    sub: 'ปธน. วาระเดียว 6 ปี · เลือกรอง ปธน. แยกใบ', subEn: 'Single 6-year President · Separate VP ballot',
    ballots: [
      { t: 'ประธานาธิบดี & รอง ปธน.', tEn: 'President & Vice President', seats: 2, how: 'เลือกตรงรอบเดียว แยกใบกัน (ปธน. และรอง ปธน. อาจมาจากคนละพรรคได้) วาระ 6 ปี', howEn: 'Elected separately by simple plurality for a single 6-year term.' },
      { t: 'รัฐสภา 2 สภา (316 + 24)', tEn: 'Bicameral Congress (316 + 24)', seats: 340, how: 'สภาผู้แทนฯ 316 ที่นั่ง (แบ่งเขต + ปาร์ตี้ลิสต์ 20% · วาระ 3 ปี) · วุฒิสภา 24 ที่นั่ง (เลือกทั่วประเทศ · วาระ 6 ปี)', howEn: 'House (316 seats, 3-year term) + Senate (24 nationally elected seats, 6-year term).' }
    ],
    facts: [
      { k: 'ใครเลือกได้', kEn: 'Who can vote', v: 'พลเมืองฟิลิปปินส์อายุ 18 ปีขึ้นไป (ลงทะเบียนกับ COMELEC)', vEn: 'Filipino citizens aged 18+ registered with COMELEC' },
      { k: 'การจำกัดวาระ', kEn: 'Term limits', v: 'ประธานาธิบดีดำรงตำแหน่งได้เพียง 1 สมัย (6 ปี) ตามรัฐธรรมนูญ 1987', vEn: 'President is strictly limited to one 6-year term under the 1987 Constitution' }
    ]
  },
  timeline: {
    t: 'เส้นเลือกตั้ง ปธน. ฟิลิปปินส์ 1992–2022', tEn: 'Philippine Presidential Elections, 1992–2022',
    legend: 'จัดทุก 6 ปีในเดือนพฤษภาคม (เลือกตั้งครั้งถัดไป พ.ค. 2028)',
    legendEn: 'Held every 6 years in May (next presidential election: May 2028)',
    items: function (h) {
      var E = h.EN;
      return [
        { kind: 'vote', year: 1992, date: E ? '11 May 1992' : '11 พ.ค. 1992', pct: 75.5, color: '#2563EB', title: E ? 'Fidel V. Ramos (23.6%)' : 'ฟิเดล รามอส ชนะ 23.6%', sub: E ? '7-way race · turnout 75.5%' : 'แข่ง 7 คน · ใช้สิทธิ 75.5%' },
        { kind: 'vote', year: 1998, date: E ? '11 May 1998' : '11 พ.ค. 1998', pct: 86.4, color: '#F59E0B', title: E ? 'Joseph Estrada (39.9%)' : 'โจเซฟ เอสตราดา ชนะ 39.9%', sub: E ? 'Turnout 86.4%' : 'ใช้สิทธิ 86.4%' },
        { kind: 'vote', year: 2004, date: E ? '10 May 2004' : '10 พ.ค. 2004', pct: 76.3, color: '#2563EB', title: E ? 'Gloria Macapagal Arroyo (40.0%)' : 'กลอเรีย อาร์โรโย ชนะ 40.0%', sub: E ? 'Turnout 76.3%' : 'ใช้สิทธิ 76.3%' },
        { kind: 'vote', year: 2010, date: E ? '10 May 2010' : '10 พ.ค. 2010', pct: 74.3, color: '#EAB308', title: E ? 'Benigno Aquino III (42.1%)' : 'เบนิญโญ อากิโน ที่ 3 ชนะ 42.1%', sub: E ? 'First automated national vote · turnout 74.3%' : 'นับคะแนนอัตโนมัติครั้งแรก · ใช้สิทธิ 74.3%' },
        { kind: 'vote', year: 2016, date: E ? '9 May 2016' : '9 พ.ค. 2016', pct: 81.9, color: '#1D4ED8', title: E ? 'Rodrigo Duterte (39.0%)' : 'โรดริโก ดูแตร์เต ชนะ 39.0%', sub: E ? 'PDP-Laban · turnout 81.9%' : 'PDP-Laban · ใช้สิทธิ 81.9%' },
        { kind: 'vote', year: 2022, date: E ? '9 May 2022' : '9 พ.ค. 2022', pct: 83.1, color: '#DC2626', title: E ? 'Bongbong Marcos (58.8%)' : 'บองบอง มาร์กอส ชนะขาด 58.77%', sub: E ? 'First outright majority since 1986 · turnout 83.1%' : 'ได้เกินครึ่งคนแรกตั้งแต่ปี 1986 · ใช้สิทธิ 83.1%', href: 'index.html?country=ph&cy=2022', hrefText: E ? 'See 2022 map' : 'ดูแผนที่ปี 2022' }
      ];
    }
  },
  sources: [
    { t: 'คณะกรรมการการเลือกตั้งฟิลิปปินส์ (COMELEC)', tEn: 'Commission on Elections (COMELEC)', href: 'https://comelec.gov.ph/' },
    { t: 'การเลือกตั้ง ปธน. ฟิลิปปินส์ 2022 (Wikipedia)', tEn: '2022 Philippine presidential election (Wikipedia)', href: 'https://en.wikipedia.org/wiki/2022_Philippine_presidential_election' }
  ]
};
