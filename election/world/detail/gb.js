/* election/world/detail/gb.js — การ์ดละเอียด: สหราชอาณาจักร */
(window.EWORLD_DETAIL = window.EWORLD_DETAIL || {})['826'] = {
  asOf: '2 ม.ค. 2570', asOfEn: '2 Jan 2027',
  seats: {
    t: 'ผลเลือกตั้ง 4 ก.ค. 2024 (สภาสามัญชน)', tEn: 'Result, 4 Jul 2024 (House of Commons)',
    majority: 326, top: 8,
    parties: [
      ['แรงงาน (Labour)', 'Labour', '#E4003B', 411],
      ['อนุรักษนิยม (Conservative)', 'Conservative', '#0087DC', 121],
      ['เสรีประชาธิปไตย (Lib Dem)', 'Liberal Democrats', '#FAA61A', 72],
      ['SNP (สกอตแลนด์)', 'SNP', '#FDF38E', 9],
      ['ชินน์เฟน (Sinn Féin)', 'Sinn Féin', '#326760', 7],
      ['รีฟอร์ม (Reform UK)', 'Reform UK', '#12B6CF', 5],
      ['DUP (ไอร์แลนด์เหนือ)', 'DUP', '#D46A4C', 5],
      ['กรีน (Green)', 'Green', '#02A95B', 4],
      ['ไพลด์ คัมรี (Plaid Cymru)', 'Plaid Cymru', '#005B54', 4],
      ['พรรคอื่น / อิสระ / ประธานสภา', 'Others / Ind. / Speaker', '#64748B', 12]
    ],
    note: 'แรงงานได้ 33.7% ของคะแนนรวม แต่ระบบแบ่งเขต FPTP ส่งให้คว้าถึง 411/650 ที่นั่ง (63.2%) · Reform UK ได้ 14.3% แต่ได้ 5 ที่นั่ง',
    noteEn: 'Labour won 411 of 650 seats (63.2%) on 33.7% of votes under FPTP; Reform UK won 5 seats on 14.3%'
  },
  turnout: { t: 'ผู้มาใช้สิทธิ (4 ก.ค. 2024)', tEn: 'Turnout (4 Jul 2024)', pct: 59.7, votes: 28809340, note: 'จากผู้มีสิทธิ 48,224,212 คน · คิดจากบัตรดี ไม่รวมบัตรเสีย 116,253 ใบ', noteEn: 'out of 48,224,212 registered voters · based on valid votes, leaving out 116,253 invalid ballots' },
  system: {
    t: 'วิธีเลือกตั้งสหราชอาณาจักร', tEn: 'How UK general elections work',
    sub: 'กาบัตร 1 ใบ (FPTP เขตเดียว)', subEn: 'Single ballot (First-Past-the-Post)',
    ballots: [
      { t: 'สภาสามัญชน 650 เขต', tEn: 'House of Commons (650 seats)', seats: 650, how: 'เขตละ 1 คน ใครได้คะแนนมากที่สุดในเขตชนะทันที ไม่มีบัญชีรายชื่อ', howEn: 'One MP per constituency; plurality wins with no party-list tier.' }
    ],
    facts: [
      { k: 'ใครเลือกได้', kEn: 'Who can vote', v: 'พลเมืองอังกฤษ ไอร์แลนด์ และเครือจักรภพที่พำนักใน UK อายุ 18 ปีขึ้นไป', vEn: 'British, Irish, and qualifying Commonwealth citizens resident in the UK aged 18+' },
      { k: 'วาระของสภา', kEn: 'Parliament term', v: 'สูงสุด 5 ปี นายกฯ กราบบังคมทูลยุบสภาเพื่อเลือกตั้งก่อนกำหนดได้', vEn: 'Up to 5 years; the PM may request earlier dissolution' },
      { k: 'เลือกนายกฯ', kEn: 'Prime minister', v: 'พระมหากษัตริย์ทรงแต่งตั้งหัวหน้าพรรคที่ครองเสียงข้างมากในสภาสามัญชน', vEn: 'Appointed by the Monarch as the leader able to command a Commons majority' },
      { k: 'สภาขุนนาง', kEn: 'House of Lords', v: 'สภาสูงมาจากการแต่งตั้งตลอดชีพ/สืบตระกูล/บิชอป ไม่มีเลือกตั้งโดยตรง', vEn: 'Unelected upper chamber of life peers, bishops, and hereditary peers' }
    ]
  },
  timeline: {
    t: 'เส้นเวลาเลือกตั้งอังกฤษ 1997–2024', tEn: 'UK General Elections, 1997–2024',
    legend: 'แท่งสูง = มาใช้สิทธิมาก · แดง = แรงงาน · น้ำเงิน = อนุรักษนิยม · เส้นตั้ง = ประชามติ Brexit',
    legendEn: 'Taller bar = higher turnout · Red = Labour · Blue = Conservative · Line = Brexit vote',
    items: function (h) {
      var E = h.EN;
      return [
        { kind: 'vote', year: 1997, date: E ? '1 May 1997' : '1 พ.ค. 1997', pct: 71.4, color: '#E4003B', title: E ? 'Labour landslide (418 seats)' : 'แรงงานชนะถล่มทลาย 418 ที่นั่ง', sub: E ? 'PM Tony Blair · turnout 71.4%' : 'นายกฯ โทนี แบลร์ · ใช้สิทธิ 71.4%' },
        { kind: 'vote', year: 2001, date: E ? '7 Jun 2001' : '7 มิ.ย. 2001', pct: 59.4, color: '#E4003B', title: E ? 'Labour 2nd landslide (413 seats)' : 'แรงงานชนะต่อ 413 ที่นั่ง', sub: E ? 'PM Tony Blair · turnout 59.4%' : 'นายกฯ โทนี แบลร์ · ใช้สิทธิ 59.4%' },
        { kind: 'vote', year: 2005, date: E ? '5 May 2005' : '5 พ.ค. 2005', pct: 61.4, color: '#E4003B', title: E ? 'Labour 3rd term (355 seats)' : 'แรงงานชนะสมัย 3 (355 ที่นั่ง)', sub: E ? 'PM Tony Blair, later Gordon Brown · turnout 61.4%' : 'นายกฯ โทนี แบลร์ ต่อด้วยกอร์ดอน บราวน์ · ใช้สิทธิ 61.4%' },
        { kind: 'vote', year: 2010, date: E ? '6 May 2010' : '6 พ.ค. 2010', pct: 65.1, color: '#0087DC', title: E ? 'Conservative–Lib Dem coalition (306)' : 'อนุรักษนิยม 306 ที่นั่ง ตั้งรัฐบาลผสม', sub: E ? 'PM David Cameron · turnout 65.1%' : 'นายกฯ เดวิด คาเมรอน · ร่วมกับ Lib Dem · ใช้สิทธิ 65.1%' },
        { kind: 'vote', year: 2015, date: E ? '7 May 2015' : '7 พ.ค. 2015', pct: 66.2, color: '#0087DC', title: E ? 'Conservative majority (330 seats)' : 'อนุรักษนิยมเสียงข้างมาก 330 ที่นั่ง', sub: E ? 'PM David Cameron · turnout 66.2%' : 'นายกฯ เดวิด คาเมรอน · ใช้สิทธิ 66.2%' },
        { kind: 'event', year: 2016, date: E ? '23 Jun 2016' : '23 มิ.ย. 2016', title: E ? 'Brexit Referendum (51.9% Leave)' : 'ประชามติ Brexit (51.9% ออกจาก EU)', sub: E ? '72.2% turnout · reshaped UK politics' : 'ผู้มาใช้สิทธิ 72.2% · เปลี่ยนโฉมการเมืองอังกฤษ' },
        { kind: 'vote', year: 2017, date: E ? '8 Jun 2017' : '8 มิ.ย. 2017', pct: 68.8, color: '#0087DC', title: E ? 'Hung parliament (Con 317)' : 'อนุรักษนิยม 317 ที่นั่ง (สภาแขวน)', sub: E ? 'PM Theresa May · turnout 68.8%' : 'นายกฯ เทเรซา เมย์ · ใช้สิทธิ 68.8%' },
        { kind: 'vote', year: 2019, date: E ? '12 Dec 2019' : '12 ธ.ค. 2019', pct: 67.3, color: '#0087DC', title: E ? 'Conservative landslide (365 seats)' : 'อนุรักษนิยมชนะขาด 365 ที่นั่ง', sub: E ? 'PM Boris Johnson · turnout 67.3%' : 'นายกฯ บอริส จอห์นสัน · ใช้สิทธิ 67.3%' },
        { kind: 'vote', year: 2024, date: E ? '4 Jul 2024' : '4 ก.ค. 2024', pct: 59.7, color: '#E4003B', title: E ? 'Labour landslide (411 seats)' : 'แรงงานถล่มทลาย 411 ที่นั่ง', sub: E ? 'Led by Keir Starmer · turnout 59.7%' : 'เคียร์ สตาร์เมอร์ นำแรงงานคืนอำนาจ · ใช้สิทธิ 59.7%', href: 'index.html?country=gb&cy=2024', hrefText: E ? 'See 2024 map' : 'ดูแผนที่ปี 2024' }
      ];
    }
  },
  sources: [
    { t: 'ผลเลือกตั้งทางการ รัฐสภาสหราชอาณาจักร (ผู้มีสิทธิและบัตรดี)', tEn: 'UK Parliament election results (electorate and valid votes)', href: 'https://electionresults.parliament.uk/general-elections/6' },
    { t: 'หอสมุดสภาสามัญชน (House of Commons Library · ผลปี 2024)', tEn: 'House of Commons Library (2024 General Election Results)', href: 'https://commonslibrary.parliament.uk/research-briefings/cbp-10009/' },
    { t: 'การเลือกตั้งทั่วไปสหราชอาณาจักร 2024 (Wikipedia)', tEn: '2024 United Kingdom general election (Wikipedia)', href: 'https://en.wikipedia.org/wiki/2024_United_Kingdom_general_election' }
  ]
};
