/* election/world/detail/my.js — การ์ดละเอียด: มาเลเซีย */
(window.EWORLD_DETAIL = window.EWORLD_DETAIL || {})['458'] = {
  asOf: '2 ม.ค. 2570', asOfEn: '2 Jan 2027',
  seats: {
    t: 'ผลเลือกตั้งทั่วไป 19 พ.ย. 2022 (GE15 · 222 เขต)', tEn: 'General Election Result, 19 Nov 2022 (GE15)',
    majority: 112, top: 6,
    parties: [
      ['PH (ปากาตัน ฮาราปัน)', 'Pakatan Harapan (PH)', '#E11D48', 82],
      ['PN (เปอริกาตัน นาซิโอนัล)', 'Perikatan Nasional (PN)', '#059669', 74],
      ['BN (บาริซาน นาซิโอนัล)', 'Barisan Nasional (BN)', '#1D4ED8', 30],
      ['GPS (ซาราวัก)', 'GPS (Sarawak)', '#F59E0B', 23],
      ['GRS (ซาบาห์)', 'GRS (Sabah)', '#38BDF8', 6],
      ['Warisan / อื่นๆ', 'Warisan / Others', '#64748B', 7]
    ],
    note: 'ครั้งแรกในประวัติศาสตร์มาเลเซียที่ไม่มีกลุ่มพันธมิตรใดถึง 112 ที่นั่ง ก่อนตั้งรัฐบาลเอกภาพ PH + BN + GPS + GRS นำโดยนายกฯ อันวาร์ อิบราฮิม',
    noteEn: 'First hung parliament in Malaysian history (112 needed); Anwar Ibrahim formed a unity government of PH + BN + GPS + GRS'
  },
  turnout: { t: 'ผู้มาใช้สิทธิ (GE15 · 19 พ.ย. 2022)', tEn: 'Turnout (GE15 · 19 Nov 2022)', pct: 74.7, note: 'ครั้งแรกที่ลดเกณฑ์อายุเหลือ 18 ปีและขึ้นทะเบียนอัตโนมัติ (Undi18)', noteEn: 'First election under Undi18 (voting age 18 + automatic registration)' },
  system: {
    t: 'วิธีเลือกตั้งมาเลเซีย (สหพันธรัฐ)', tEn: 'How Malaysian elections work',
    sub: 'กาบัตร 1 ใบ (FPTP 222 เขต)', subEn: 'Single ballot (222 FPTP seats)',
    ballots: [
      { t: 'สภาผู้แทนฯ (Dewan Rakyat)', tEn: 'House of Representatives', seats: 222, how: 'แบ่งเขตคนเดียว 222 เขตทั่ว 13 รัฐ + 3 ดินแดนสหพันธรัฐ ผู้ได้คะแนนมากสุดชนะ', howEn: '222 single-member constituencies across 13 states + 3 federal territories.' }
    ],
    facts: [
      { k: 'ใครเลือกได้', kEn: 'Who can vote', v: 'พลเมืองมาเลเซียอายุ 18 ปีขึ้นไป (ขึ้นทะเบียนอัตโนมัติตั้งแต่ GE15)', vEn: 'Malaysian citizens aged 18+ (automatically registered since GE15)' },
      { k: 'วาระของสภา', kEn: 'Term', v: 'สูงสุด 5 ปี (ครบวาระปลายปี 2027 หากไม่ยุบสภาก่อน)', vEn: 'Up to 5 years (due by late 2027 unless dissolved earlier)' },
      { k: 'ประมุขแห่งรัฐ', kEn: 'Head of State', v: 'ยังดีเปอตวนอากง (กษัตริย์หมุนเวียนทุก 5 ปี จากสุลต่าน 9 รัฐ)', vEn: 'Yang di-Pertuan Agong, rotating every 5 years among 9 Malay rulers' },
      { k: 'วุฒิสภา (Dewan Negara)', kEn: 'Senate', v: '70 ที่นั่ง (สภารัฐเลือก 26 · กษัตริย์แต่งตั้งตามคำแนะนำนายกฯ 44)', vEn: '70 seats (26 chosen by state assemblies, 44 appointed on PM’s advice)' }
    ]
  },
  timeline: {
    t: 'เส้นเวลาเลือกตั้งมาเลเซีย 1999–2022', tEn: 'Malaysian General Elections, 1999–2022',
    legend: 'น้ำเงิน = BN (ครองอำนาจ 61 ปี) · แดง = PH (ปฏิรูป)',
    legendEn: 'Blue = BN (61-year rule) · Red = PH (Reformist coalition)',
    items: function (h) {
      var E = h.EN;
      return [
        { kind: 'vote', year: 1999, date: E ? '29 Nov 1999' : '29 พ.ย. 1999', pct: 69.3, color: '#1D4ED8', title: E ? 'BN wins 148/193 seats' : 'BN ชนะ 148/193 ที่นั่ง', sub: E ? 'PM Mahathir Mohamad · turnout 69.3%' : 'นายกฯ มหาธีร์ · ใช้สิทธิ 69.3%' },
        { kind: 'vote', year: 2004, date: E ? '21 Mar 2004' : '21 มี.ค. 2004', pct: 73.9, color: '#1D4ED8', title: E ? 'BN landslide (198/219 seats)' : 'BN กวาดถล่มทลาย 198/219 ที่นั่ง', sub: E ? 'PM Abdullah Badawi · turnout 73.9%' : 'นายกฯ อับดุลลาห์ บาดาวี · ใช้สิทธิ 73.9%' },
        { kind: 'vote', year: 2008, date: E ? '8 Mar 2008' : '8 มี.ค. 2008', pct: 76.0, color: '#1D4ED8', title: E ? 'BN loses 2/3 supermajority (140/222)' : 'BN เสียเสียง 2 ใน 3 ครั้งแรก (140/222)', sub: E ? 'Political tsunami · turnout 76.0%' : 'สึนามิการเมือง · ใช้สิทธิ 76.0%' },
        { kind: 'vote', year: 2013, date: E ? '5 May 2013' : '5 พ.ค. 2013', pct: 84.8, color: '#1D4ED8', title: E ? 'BN holds 133/222 (lost popular vote)' : 'BN ได้ 133/222 (แพ้คะแนนนิยม)', sub: E ? 'PM Najib Razak · record turnout 84.8%' : 'นายกฯ นาจิบ ราซัก · ใช้สิทธิสูงสุด 84.8%' },
        { kind: 'vote', year: 2018, date: E ? '9 May 2018' : '9 พ.ค. 2018', pct: 82.3, color: '#E11D48', title: E ? 'PH historic handover (113/222)' : 'PH โค่น BN ครั้งแรกใน 61 ปี (113/222)', sub: E ? 'PM Mahathir returns · turnout 82.3%' : 'มหาธีร์คืนเก้าอี้นายกฯ · ใช้สิทธิ 82.3%' },
        { kind: 'vote', year: 2022, date: E ? '19 Nov 2022' : '19 พ.ย. 2022', pct: 74.7, color: '#E11D48', title: E ? 'Hung Parliament: PH 82 · PN 74 · BN 30' : 'สภาแขวนครั้งแรก: PH 82 · PN 74 · BN 30', sub: E ? 'PM Anwar Ibrahim unity coalition · turnout 74.7%' : 'นายกฯ อันวาร์ อิบราฮิม ตั้งรัฐบาลเอกภาพ · ใช้สิทธิ 74.7%', href: 'index.html?country=my&cy=2022', hrefText: E ? 'See 2022 map' : 'ดูแผนที่ GE15' }
      ];
    }
  },
  sources: [
    { t: 'ElectionData.MY (ฐานข้อมูลเลือกตั้งมาเลเซีย GE15)', tEn: 'ElectionData.MY (Malaysian Election Corpus)', href: 'https://electiondata.my/elections/mys/GE-15/' },
    { t: 'การเลือกตั้งทั่วไปมาเลเซีย 2022 (Wikipedia)', tEn: '2022 Malaysian general election (Wikipedia)', href: 'https://en.wikipedia.org/wiki/2022_Malaysian_general_election' }
  ]
};
