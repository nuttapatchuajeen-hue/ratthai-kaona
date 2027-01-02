/* ============================================================================
   election/world/profiles-europe.js — ข้อมูลระบบการปกครอง ผู้นำ และการเลือกตั้งล่าสุด
   ครอบคลุมครบ 100% ของยุโรป 43 ประเทศ (+ เยอรมนี ใน profiles-asia.js = 44/44 ประเทศ UN)
   ========================================================================== */
window.EWORLD_PROFILES = window.EWORLD_PROFILES || {};
Object.assign(window.EWORLD_PROFILES, {
  /* ===== ยุโรปเหนือ (10 ประเทศ) ===== */
  '826': {
    cont: 'europe', subTh: 'ยุโรปเหนือ', subEn: 'Northern Europe', gov: 'parl_mon', hasMap: 'gb',
    detail: 'world/detail/gb.js', flag: '../stats/flags/gb.svg',
    govDetailTh: 'ราชาธิปไตยภายใต้รัฐธรรมนูญ · รัฐสภา 2 สภา (ต้นแบบระบบเวสต์มินสเตอร์)', govDetailEn: 'Constitutional monarchy · Bicameral parliament (the original Westminster system)',
    headState: 'สมเด็จพระเจ้าชาร์ลส์ที่ 3', headStateEn: 'King Charles III',
    headGov: 'นายกรัฐมนตรี แอนดี เบิร์นแฮม (รับตำแหน่ง ก.ค. 2026)', headGovEn: 'Prime Minister Andy Burnham (since Jul 2026)',
    ruling: 'พรรคแรงงาน (Labour Party)', rulingEn: 'Labour Party',
    legislature: 'สภาสามัญชน 650 (แบ่งเขต FPTP) · สภาขุนนาง (แต่งตั้ง)', legislatureEn: 'House of Commons 650 (FPTP districts) · House of Lords (appointed)',
    lastElection: '4 ก.ค. 2024 — พรรคแรงงานชนะถล่มทลาย 411/650 ที่นั่ง (เปลี่ยนหัวหน้าพรรคใน ก.ค. 2026)', lastElectionEn: '4 Jul 2024: Labour landslide, 411 of 650 seats (the party changed leader in Jul 2026)',
    summary: 'ต้นแบบระบบรัฐสภาเวสต์มินสเตอร์ที่ไม่มีรัฐธรรมนูญลายลักษณ์อักษรฉบับเดียว เลือกตั้งแบ่งเขตเสียงมากสุดชนะทั้ง 650 เขต',
    summaryEn: 'The original Westminster parliamentary system, without a single written constitution. All 650 districts vote by first past the post.'
  },
  '372': {
    cont: 'europe', subTh: 'ยุโรปเหนือ', subEn: 'Northern Europe', gov: 'parl_rep', hasMap: 'ie', flag: '../stats/flags/ie.svg',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภา 2 สภา (ระบบโอนคะแนนเสียง STV)', govDetailEn: 'Parliamentary republic, 2 chambers (single transferable vote, STV)',
    headState: 'ประธานาธิบดี แคเทอรีน คอนนอลลี (ชนะเลือกตั้ง ต.ค. 2025)', headStateEn: 'President Catherine Connolly (elected Oct 2025)',
    headGov: 'นายกรัฐมนตรี (Taoiseach) มิฮอล มาร์ติน', headGovEn: 'Prime Minister (Taoiseach) Micheál Martin',
    ruling: 'รัฐบาลผสม Fianna Fáil + Fine Gael + ส.ส. อิสระ', rulingEn: 'Fianna Fáil + Fine Gael + independent MPs coalition',
    legislature: 'สภาล่าง (Dáil Éireann) 174 · วุฒิสภา (Seanad) 60', legislatureEn: 'Lower house (Dáil Éireann) 174 · Senate (Seanad) 60',
    lastElection: 'พ.ย. 2024 (สภา) Fianna Fáil นำ · ต.ค. 2025 (ปธน.) คอนนอลลีชนะขาด', lastElectionEn: 'Nov 2024 (parliament): Fianna Fáil came first · Oct 2025 (president): Connolly won clearly',
    summary: 'ใช้ระบบเลือกตั้งแบบโอนคะแนนเสียง (PR-STV) ทั้งการเลือกตั้งสภาผู้แทนฯ และประธานาธิบดี (วาระ 7 ปี)',
    summaryEn: 'Both the lower house and the president (7-year term) are elected by the single transferable vote (PR-STV).'
  },
  '352': {
    cont: 'europe', subTh: 'ยุโรปเหนือ', subEn: 'Northern Europe', gov: 'parl_rep', hasMap: 'is', flag: '../stats/flags/is.svg',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภาสภาเดียว (หนึ่งในรัฐสภาเก่าแก่ที่สุดในโลก Althing)', govDetailEn: 'Parliamentary republic, single chamber (the Althing is one of the world\'s oldest parliaments)',
    headState: 'ประธานาธิบดี ฮัลลา โทมาสดอตตีร์', headStateEn: 'President Halla Tómasdóttir',
    headGov: 'นายกรัฐมนตรี คริสตรูน ฟรอสตาตอตตีร์', headGovEn: 'Prime Minister Kristrún Frostadóttir',
    ruling: 'รัฐบาลผสมพันธมิตรสังคมนิยมประชาธิปไตย (Samfylkingin) + Viðreisn + พรรคประชาชน', rulingEn: 'Social Democratic Alliance (Samfylkingin) + Viðreisn + People\'s Party coalition',
    legislature: 'สภาอัลทิงกิ (Althing) 63 ที่นั่ง (สัดส่วน · วาระ 4 ปี)', legislatureEn: 'Althing 63 seats (proportional · 4-year terms)',
    lastElection: '30 พ.ย. 2024 (สภา) Samfylkingin ชนะมากสุด · มิ.ย. 2024 (ปธน.)', lastElectionEn: '30 Nov 2024 (parliament): Samfylkingin came first · Jun 2024 (president)',
    summary: 'เลือกตั้ง ส.ส. 63 ที่นั่งแบบสัดส่วน 6 เขต + ที่นั่งชดเชยระดับชาติ และเลือกตั้ง ปธน. โดยตรงทุก 4 ปี',
    summaryEn: 'The 63 MPs are elected proportionally in 6 districts, with national levelling seats. The president is directly elected every 4 years.'
  },
  '578': {
    cont: 'europe', subTh: 'ยุโรปเหนือ', subEn: 'Northern Europe', gov: 'parl_mon', hasMap: 'no', flag: '../stats/flags/no.svg',
    govDetailTh: 'ราชาธิปไตยภายใต้รัฐธรรมนูญ · รัฐสภาสภาเดียว (วาระตายตัว 4 ปี ยุบสภาไม่ได้)', govDetailEn: 'Constitutional monarchy · Single-chamber parliament (fixed 4-year term, no early dissolution)',
    headState: 'สมเด็จพระราชาธิบดีโฮกุนที่ 8 (King Haakon VIII)', headStateEn: 'King Haakon VIII',
    headGov: 'นายกรัฐมนตรี โยนาส การ์ สเตอเรอ', headGovEn: 'Prime Minister Jonas Gahr Støre',
    ruling: 'พรรคแรงงาน (Labour Party) และพันธมิตรฝ่ายซ้ายกลาง', rulingEn: 'Labour Party and centre-left allies',
    legislature: 'สภาสตอร์ทิง (Storting) 169 ที่นั่ง (สัดส่วน 19 เขต + 19 ชดเชย)', legislatureEn: 'Storting 169 seats (proportional in 19 districts + 19 levelling seats)',
    lastElection: '8 ก.ย. 2025 — ขั้วพรรคแรงงานของสเตอเรอคว้าเสียงข้างมากต่อสมัยที่ 2', lastElectionEn: '8 Sep 2025: Støre\'s Labour-led bloc won a majority for a 2nd term',
    summary: 'เอกลักษณ์สำคัญคือรัฐสภาวาระตายตัว 4 ปี ไม่สามารถยุบสภาก่อนกำหนดได้ และใช้ระบบสัดส่วนบัญชีรายชื่อ',
    summaryEn: 'Parliament sits for a fixed 4-year term and cannot be dissolved early. MPs are elected from proportional party lists.'
  },
  '752': {
    cont: 'europe', subTh: 'ยุโรปเหนือ', subEn: 'Northern Europe', gov: 'parl_mon', hasMap: 'se', flag: '../stats/flags/se.svg',
    govDetailTh: 'ราชาธิปไตยภายใต้รัฐธรรมนูญ · รัฐสภาสภาเดียว (ระบบสัดส่วนเกณฑ์ 4%)', govDetailEn: 'Constitutional monarchy · Single-chamber parliament (proportional, 4% threshold)',
    headState: 'สมเด็จพระราชาธิบดีคาร์ลที่ 16 กุสตาฟ', headStateEn: 'King Carl XVI Gustaf',
    headGov: 'นายกรัฐมนตรี อุลฟ์ คริสเตอชอน', headGovEn: 'Prime Minister Ulf Kristersson',
    ruling: 'แนวร่วมสายกลางขวา (Moderate + KD + Liberals + Centre)', rulingEn: 'Centre-right coalition (Moderate + KD + Liberals + Centre)',
    legislature: 'สภาริกส์ดาก (Riksdag) 349 ที่นั่ง (วาระ 4 ปี)', legislatureEn: 'Riksdag 349 seats (4-year terms)',
    lastElection: 'ก.ย. 2026 — การเลือกตั้งทั่วไปสวีเดนครบวาระ 4 ปี', lastElectionEn: 'Sep 2026: general election after a full 4-year term',
    summary: 'พระมหากษัตริย์ทรงมีบทบาททางพิธีการอย่างสมบูรณ์ สภาเลือกนายกรัฐมนตรีด้วยระบบ "การยอมรับเชิงลบ" (ไม่ถูกเสียงข้างมากค้าน)',
    summaryEn: 'The king\'s role is purely ceremonial. Parliament approves the prime minister by "negative parliamentarism": it is enough that no majority votes against.'
  },
  '246': {
    cont: 'europe', subTh: 'ยุโรปเหนือ', subEn: 'Northern Europe', gov: 'parl_rep', hasMap: 'fi', flag: '../stats/flags/fi.svg',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภา (ประธานาธิบดีเลือกตั้งโดยตรงคุมด้านต่างประเทศร่วมกับรัฐบาล)', govDetailEn: 'Parliamentary republic (a directly elected president runs foreign policy with the government)',
    headState: 'ประธานาธิบดี อเล็กซานเดอร์ สตับบ์', headStateEn: 'President Alexander Stubb',
    headGov: 'นายกรัฐมนตรี เพตเตรี ออร์โป', headGovEn: 'Prime Minister Petteri Orpo',
    ruling: 'รัฐบาลผสม Kokoomus + Finns Party + Swedish People\'s Party + KD', rulingEn: 'Kokoomus + Finns Party + Swedish People\'s Party + KD coalition',
    legislature: 'รัฐสภาฟินแลนด์ (Eduskunta) 200 ที่นั่ง (สัดส่วนเปิด · วาระ 4 ปี)', legislatureEn: 'Parliament of Finland (Eduskunta) 200 seats (open-list proportional · 4-year terms)',
    lastElection: 'เม.ย. 2023 (สภา) Kokoomus ชนะมากสุด · ก.พ. 2024 (ปธน.) สตับบ์ชนะรอบ 2', lastElectionEn: 'Apr 2023 (parliament): Kokoomus came first · Feb 2024 (president): Stubb won the 2nd round',
    summary: 'ใช้ระบบเลือกตั้งสัดส่วนบัญชีรายชื่อเปิด (เลือกตัวบุคคลโดยตรง) และเลือกตั้งประธานาธิบดีระบบ 2 รอบทุก 6 ปี',
    summaryEn: 'Voters choose individual candidates from open party lists, and elect the president in 2 rounds every 6 years.'
  },
  '208': {
    cont: 'europe', subTh: 'ยุโรปเหนือ', subEn: 'Northern Europe', gov: 'parl_mon', hasMap: 'dk', flag: '../stats/flags/dk.svg',
    govDetailTh: 'ราชาธิปไตยภายใต้รัฐธรรมนูญ · รัฐสภาสภาเดียว (เกณฑ์เข้าสภาต่ำ 2%)', govDetailEn: 'Constitutional monarchy · Single-chamber parliament (low 2% threshold)',
    headState: 'สมเด็จพระราชาธิบดีเฟรเดอริกที่ 10', headStateEn: 'King Frederik X',
    headGov: 'นายกรัฐมนตรี เมตเต เฟรเดอริกเซน', headGovEn: 'Prime Minister Mette Frederiksen',
    ruling: 'รัฐบาลผสมเสียงข้างน้อยฝ่ายกลางซ้าย (Social Democrats + Green Left + Moderates + Social Liberals)', rulingEn: 'Centre-left minority coalition (Social Democrats + Green Left + Moderates + Social Liberals)',
    legislature: 'สภาโฟล์เกอทิง (Folketing) 179 ที่นั่ง (รวมกรีนแลนด์ 2 + แฟโร 2)', legislatureEn: 'Folketing 179 seats (including 2 from Greenland and 2 from the Faroe Islands)',
    lastElection: '24 มี.ค. 2026 — Social Democrats ได้มากสุด 38/179 ที่นั่ง (21.9% ต่ำสุดตั้งแต่ปี 1903) · รัฐบาลใหม่เริ่มงาน 3 มิ.ย. 2026', lastElectionEn: '24 Mar 2026: the Social Democrats came first with 38 of 179 seats (21.9%, their lowest share since 1903) · New government since 3 Jun 2026',
    summary: 'มีวัฒนธรรมรัฐบาลเสียงข้างน้อยและรัฐบาลผสมที่มั่นคง เพราะเกณฑ์คะแนนขั้นต่ำเพียง 2% ทำให้มีพรรคในสภากว่า 10 พรรค',
    summaryEn: 'Denmark has a tradition of stable minority and coalition governments. With a threshold of only 2%, more than 10 parties sit in parliament.'
  },
  '233': {
    cont: 'europe', subTh: 'ยุโรปเหนือ', subEn: 'Northern Europe', gov: 'parl_rep', hasMap: 'ee', flag: '../stats/flags/ee.svg',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภาสภาเดียว (ผู้นำโลกด้านการเลือกตั้งออนไลน์ i-Voting)', govDetailEn: 'Parliamentary republic, single chamber (a world leader in online voting, i-Voting)',
    headState: 'ประธานาธิบดี อึลเล มาดิเซ (Ülle Madise)', headStateEn: 'President Ülle Madise',
    headGov: 'นายกรัฐมนตรี คริสเตน มิคาล', headGovEn: 'Prime Minister Kristen Michal',
    ruling: 'รัฐบาลผสม Reform Party + Estonia 200', rulingEn: 'Reform Party + Estonia 200 coalition',
    legislature: 'สภารีกิโกกู (Riigikogu) 101 ที่นั่ง (สัดส่วนเกณฑ์ 5% · วาระ 4 ปี)', legislatureEn: 'Riigikogu 101 seats (proportional, 5% threshold · 4-year terms)',
    lastElection: 'มี.ค. 2023 (สภา) Reform Party ชนะ 37/101 ที่นั่ง · 2026 (เลือก ปธน. โดยสภา)', lastElectionEn: 'Mar 2023 (parliament): Reform Party won 37 of 101 seats · 2026 (president elected by parliament)',
    summary: 'ประเทศแรกของโลกที่เปิดให้ประชาชนลงคะแนนเลือกตั้งระดับชาติผ่านอินเทอร์เน็ต (i-Voting) ตั้งแต่ปี 2005',
    summaryEn: 'The first country in the world to offer online voting nationwide (i-Voting), since 2005.'
  },
  '428': {
    cont: 'europe', subTh: 'ยุโรปเหนือ', subEn: 'Northern Europe', gov: 'parl_rep', hasMap: 'lv', flag: '../stats/flags/lv.svg',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภาสภาเดียว (สภาเลือกประธานาธิบดี)', govDetailEn: 'Parliamentary republic, single chamber (parliament elects the president)',
    headState: 'ประธานาธิบดี เอดการ์ส รินเกวิชส์', headStateEn: 'President Edgars Rinkēvičs',
    headGov: 'นายกรัฐมนตรี อันดริส คุลแบร์กส์ (หลังเลือกตั้ง 2026)', headGovEn: 'Prime Minister Andris Kulbergs (in office since 2026)',
    ruling: 'แนวร่วม United List + National Alliance', rulingEn: 'United List + National Alliance',
    legislature: 'สภาไซมา (Saeima) 100 ที่นั่ง (สัดส่วน 5 เขต · เกณฑ์ 5%)', legislatureEn: 'Saeima 100 seats (proportional in 5 districts · 5% threshold)',
    lastElection: 'ต.ค. 2026 — เลือกตั้งสภาไซมาครบวาระ 4 ปี นำไปสู่รัฐบาลผสมชุดใหม่', lastElectionEn: 'Oct 2026: scheduled Saeima election after a 4-year term, leading to a new coalition',
    summary: 'ใช้ระบบสัดส่วนเปิดที่ผู้มีสิทธิสามารถทำเครื่องหมายบวก (+) หรือขีดฆ่า (-) ผู้สมัครในบัญชีพรรคที่เลือกได้',
    summaryEn: 'In this open-list system, voters can mark a plus (+) next to candidates on their chosen party list or cross them out (-).'
  },
  '440': {
    cont: 'europe', subTh: 'ยุโรปเหนือ', subEn: 'Northern Europe', gov: 'semi_pres', hasMap: 'lt', flag: '../stats/flags/lt.svg',
    govDetailTh: 'สาธารณรัฐกึ่งประธานาธิบดี (เลือกตั้งสภาแบบคู่ขนาน 71 เขต + 70 บัญชี)', govDetailEn: 'Semi-presidential republic (parallel elections: 71 districts + 70 list seats)',
    headState: 'ประธานาธิบดี กิตานัส นาวเซดา', headStateEn: 'President Gitanas Nausėda',
    headGov: 'นายกรัฐมนตรี มินเดากัส ซินเกวิชุส', headGovEn: 'Prime Minister Mindaugas Sinkevičius',
    ruling: 'รัฐบาลผสมนำโดยพรรคสังคมนิยมประชาธิปไตย (LSDP)', rulingEn: 'Coalition led by the Social Democrats (LSDP)',
    legislature: 'สภาไซมัส (Seimas) 141 ที่นั่ง (71 เขต 2 รอบ + 70 สัดส่วน)', legislatureEn: 'Seimas 141 seats (71 two-round districts + 70 proportional)',
    lastElection: 'พ.ค. 2024 (ปธน.) นาวเซดาชนะสมัย 2 · ต.ค. 2024 (สภา) LSDP ชนะมากสุด 52 ที่นั่ง', lastElectionEn: 'May 2024 (president): Nausėda won a 2nd term · Oct 2024 (parliament): LSDP came first with 52 seats',
    summary: 'ประธานาธิบดีได้รับเลือกตั้งโดยตรงมีบทบาทด้านต่างประเทศ-กลาโหม ขณะที่นายกรัฐมนตรีบริหารราชการแผ่นดินผ่านสภาไซมัส',
    summaryEn: 'The directly elected president leads on foreign and defence policy, while the prime minister runs the government through the Seimas.'
  },

  /* ===== ยุโรปตะวันตก (8 ประเทศใหม่ + เยอรมนีใน profiles-asia.js = 9) ===== */
  '250': {
    cont: 'europe', subTh: 'ยุโรปตะวันตก', subEn: 'Western Europe', gov: 'semi_pres', hasMap: 'fr',
    detail: 'world/detail/fr.js', flag: '../stats/flags/fr.svg',
    govDetailTh: 'สาธารณรัฐกึ่งประธานาธิบดี (ต้นแบบสาธารณรัฐที่ 5 · ระบบเลือกตั้ง 2 รอบ)', govDetailEn: 'Semi-presidential republic (the Fifth Republic model · two-round elections)',
    headState: 'ประธานาธิบดี เอ็มมานูเอล มาครง', headStateEn: 'President Emmanuel Macron',
    headGov: 'นายกรัฐมนตรี เซบาสเตียง เลอกอร์นู (แต่งตั้ง ก.ย. 2025)', headGovEn: 'Prime Minister Sébastien Lecornu (appointed Sep 2025)',
    ruling: 'รัฐบาลผสมสายกลาง-ขวา (Ensemble + LR) ในสภาแขวน 3 ขั้ว', rulingEn: 'Centre-right coalition (Ensemble + LR) in a hung parliament split 3 ways',
    legislature: 'สมัชชาแห่งชาติ 577 (แบ่งเขต 2 รอบ) · วุฒิสภา 348 (ทางอ้อม)', legislatureEn: 'National Assembly 577 (two-round districts) · Senate 348 (indirect)',
    lastElection: 'เม.ย. 2022 (ปธน.) มาครงชนะ 58.5% · ก.ค. 2024 (สภา) สภาแขวน 3 ขั้ว (NFP / Ensemble / RN)', lastElectionEn: 'Apr 2022 (president): Macron won 58.5% · Jul 2024 (parliament): hung between 3 blocs (NFP / Ensemble / RN)',
    summary: 'ต้นแบบระบบกึ่งประธานาธิบดีของโลก ปธน. กุมอำนาจต่างประเทศ-กลาโหมและยุบสภาได้ ส่วนนายกฯ ต้องรับผิดชอบต่อสมัชชาแห่งชาติ',
    summaryEn: 'The world\'s model for semi-presidential systems. The president leads foreign and defence policy and can dissolve parliament, while the prime minister answers to the National Assembly.'
  },
  '528': {
    cont: 'europe', subTh: 'ยุโรปตะวันตก', subEn: 'Western Europe', gov: 'parl_mon', hasMap: 'nl', flag: '../stats/flags/nl.svg',
    govDetailTh: 'ราชาธิปไตยภายใต้รัฐธรรมนูญ · รัฐสภา 2 สภา (สัดส่วนบริสุทธิ์ที่สุดในโลก)', govDetailEn: 'Constitutional monarchy · Bicameral parliament (the purest proportional system in the world)',
    headState: 'สมเด็จพระราชาธิบดีวิลเลม-อเล็กซานเดอร์', headStateEn: 'King Willem-Alexander',
    headGov: 'นายกรัฐมนตรี ร็อบ เยตเทน (Rob Jetten · รับตำแหน่ง ก.พ. 2026)', headGovEn: 'Prime Minister Rob Jetten (since Feb 2026)',
    ruling: 'รัฐบาลผสม D66 + CDA + VVD', rulingEn: 'D66 + CDA + VVD coalition',
    legislature: 'สภาผู้แทนฯ 150 (เขตเดียวทั้งประเทศ เกณฑ์ 0.67%) · วุฒิสภา 75', legislatureEn: 'House of Representatives 150 (one nationwide district, 0.67% threshold) · Senate 75',
    lastElection: 'ต.ค. 2025 — เลือกตั้งก่อนกำหนด นำไปสู่รัฐบาลผสมชุดใหม่ภายใต้ ร็อบ เยตเทน', lastElectionEn: 'Oct 2025: a snap election led to a new coalition under Rob Jetten',
    summary: 'ใช้ระบบสัดส่วนทั้งประเทศเป็นเขตเดียวโดยมีเกณฑ์เข้าสภาเพียง 1/150 (0.67%) ทำให้ต้องตั้งรัฐบาลผสมหลายพรรคเสมอ',
    summaryEn: 'The whole country votes as one proportional district. A party needs only 1/150 of the vote (0.67%) to enter parliament, so every government is a multi-party coalition.'
  },
  '056': {
    cont: 'europe', subTh: 'ยุโรปตะวันตก', subEn: 'Western Europe', gov: 'parl_mon', hasMap: 'be', flag: '../stats/flags/be.svg',
    govDetailTh: 'สหพันธรัฐราชาธิปไตยภายใต้รัฐธรรมนูญ (แบ่ง 3 แคว้นและ 3 ชุมชนภาษา · บังคับใช้สิทธิ)', govDetailEn: 'Federal constitutional monarchy (3 regions and 3 language communities · compulsory voting)',
    headState: 'สมเด็จพระราชาธิบดีฟิลิปป์', headStateEn: 'King Philippe',
    headGov: 'นายกรัฐมนตรีรักษาการ บาร์ต เดอ เวเฟอร์', headGovEn: 'Caretaker Prime Minister Bart De Wever',
    ruling: 'แนวร่วม Arizona (N-VA + MR + Les Engagés + Vooruit + CD&V)', rulingEn: 'Arizona coalition (N-VA + MR + Les Engagés + Vooruit + CD&V)',
    legislature: 'สภาผู้แทนฯ 150 (สัดส่วนเกณฑ์ 5%) · วุฒิสภา 60', legislatureEn: 'Chamber of Representatives 150 (proportional, 5% threshold) · Senate 60',
    lastElection: '9 มิ.ย. 2024 — พรรค N-VA และ MR นำจัดตั้งรัฐบาลผสม 5 พรรค', lastElectionEn: '9 Jun 2024: N-VA and MR led the formation of a 5-party coalition',
    summary: 'สหพันธรัฐที่แบ่งพรรคการเมืองแยกตามชุมชนภาษา (ดัตช์-ฝรั่งเศส-เยอรมัน) และกฎหมายบังคับให้พลเมืองออกไปใช้สิทธิเลือกตั้ง',
    summaryEn: 'Parties are split by language community (Dutch, French and German), and citizens are legally required to vote.'
  },
  '442': {
    cont: 'europe', subTh: 'ยุโรปตะวันตก', subEn: 'Western Europe', gov: 'parl_mon', hasMap: 'lu', flag: '../stats/flags/lu.svg',
    govDetailTh: 'แกรนด์ดัชชี (ราชาธิปไตยภายใต้รัฐธรรมนูญแห่งเดียวที่เป็นแกรนด์ดัชชี · บังคับใช้สิทธิ)', govDetailEn: 'Grand duchy (the only constitutional monarchy that is a grand duchy · compulsory voting)',
    headState: 'แกรนด์ดยุก กีโยมที่ 5 (ขึ้นครองราชย์ ต.ค. 2025)', headStateEn: 'Grand Duke Guillaume V (acceded Oct 2025)',
    headGov: 'นายกรัฐมนตรี ลุก ฟรีเดน', headGovEn: 'Prime Minister Luc Frieden',
    ruling: 'รัฐบาลผสม CSV + พรรคประชาธิปไตย (DP)', rulingEn: 'CSV + Democratic Party (DP) coalition',
    legislature: 'สภาผู้แทนราษฎร 60 ที่นั่ง (ระบบ Panachage เลือกข้ามพรรคได้ · วาระ 5 ปี)', legislatureEn: 'Chamber of Deputies 60 seats (panachage lets voters mix parties · 5-year terms)',
    lastElection: '8 ต.ค. 2023 — พรรค CSV ชนะ 21/60 ที่นั่ง จับมือพรรค DP ตั้งรัฐบาลผสม', lastElectionEn: '8 Oct 2023: CSV won 21 of 60 seats and formed a coalition with the DP',
    summary: 'ผู้มีสิทธิเลือกตั้งสามารถกระจายคะแนนโหวตข้ามพรรค (Panachage) และให้คะแนนผู้สมัครคนเดิมได้สูงสุด 2 เสียง',
    summaryEn: 'Voters can spread their votes across parties (panachage) and give one candidate up to 2 votes.'
  },
  '756': {
    cont: 'europe', subTh: 'ยุโรปตะวันตก', subEn: 'Western Europe', gov: 'parl_rep', hasMap: 'ch', flag: '../stats/flags/ch.svg',
    govDetailTh: 'สหพันธรัฐสาธารณรัฐระบบคณะผู้นำ (Directorial) + ประชาธิปไตยทางตรงผ่านประชามติ', govDetailEn: 'Federal republic led by a council (directorial system) + direct democracy through referendums',
    headState: 'คณะมนตรีแห่งสหพันธรัฐ 7 คน (หมุนเวียนประธานาธิบดีปีละ 1 คน)', headStateEn: 'Federal Council of 7 (the presidency rotates to 1 member each year)',
    headGov: 'คณะมนตรีแห่งสหพันธรัฐ 7 คน (สูตร 4 พรรคหลัก)', headGovEn: 'Federal Council of 7 (shared by 4 main parties)',
    ruling: 'รัฐบาลผสมฉันทามติ 4 พรรค (SVP + SP + FDP + The Centre)', rulingEn: 'Consensus coalition of 4 parties (SVP + SP + FDP + The Centre)',
    legislature: 'สภาแห่งชาติ 200 (สัดส่วน) · สภาแห่งรัฐ 46 (26 รัฐแคนตัน)', legislatureEn: 'National Council 200 (proportional) · Council of States 46 (26 cantons)',
    lastElection: '22 ต.ค. 2023 — พรรค SVP ชนะ 27.9% (62 ที่นั่ง) · ทำประชามติประชาชนปีละ 4 ครั้ง', lastElectionEn: '22 Oct 2023: SVP won 27.9% (62 seats) · Referendums are held 4 times a year',
    summary: 'ระบบเอกลักษณ์ของโลกที่ไม่มีประมุขคนเดียว แต่บริหารโดยคณะมนตรี 7 คนร่วมกัน และประชาชนลงประชามติตัดสินนโยบายสำคัญตลอดปี',
    summaryEn: 'A unique system with no single head of state. A council of 7 governs together, and citizens vote on major policies throughout the year.'
  },
  '040': {
    cont: 'europe', subTh: 'ยุโรปตะวันตก', subEn: 'Western Europe', gov: 'semi_pres', hasMap: 'at', flag: '../stats/flags/at.svg',
    govDetailTh: 'สหพันธรัฐสาธารณรัฐกึ่งประธานาธิบดี (9 รัฐ · ประธานาธิบดีเลือกตั้งโดยตรง)', govDetailEn: 'Federal semi-presidential republic (9 states · directly elected president)',
    headState: 'ประธานาธิบดี อเล็กซานเดอร์ ฟาน แดร์ เบลเลน', headStateEn: 'President Alexander Van der Bellen',
    headGov: 'นายกรัฐมนตรี คริสเตียน ชต็อกเกอร์', headGovEn: 'Chancellor Christian Stocker',
    ruling: 'รัฐบาลผสม 3 พรรค (ÖVP + SPÖ + NEOS)', rulingEn: 'Coalition of 3 parties (ÖVP + SPÖ + NEOS)',
    legislature: 'สภาแห่งชาติ 183 (สัดส่วนเกณฑ์ 4%) · สภาแห่งสหพันธรัฐ 60', legislatureEn: 'National Council 183 (proportional, 4% threshold) · Federal Council 60',
    lastElection: '29 ก.ย. 2024 — พรรค FPÖ มาอันดับ 1 (28.8%) แต่ ÖVP+SPÖ+NEOS จับมือตั้งรัฐบาลผสม', lastElectionEn: '29 Sep 2024: the FPÖ came first (28.8%), but ÖVP + SPÖ + NEOS formed a coalition',
    summary: 'สหพันธรัฐ 9 รัฐที่เปิดให้เยาวชนอายุ 16 ปีขึ้นไปมีสิทธิเลือกตั้งระดับชาติเป็นประเทศแรกในสหภาพยุโรป',
    summaryEn: 'A federation of 9 states, and the first EU country to let people vote in national elections from the age of 16.'
  },
  '492': {
    cont: 'europe', subTh: 'ยุโรปตะวันตก', subEn: 'Western Europe', gov: 'parl_mon', flag: '../stats/flags/mc.svg', hasMap: 'mc',
    govDetailTh: 'ราชรัฐราชาธิปไตยภายใต้รัฐธรรมนูญแบบกึ่งอำนาจนำ (เจ้าชายมีอำนาจบริหารร่วมกับรัฐมนตรีแห่งรัฐ)', govDetailEn: 'Principality, a semi-constitutional monarchy (the prince shares executive power with the minister of state)',
    headState: 'เจ้าชายอัลแบร์ที่ 2 แห่งโมนาโก', headStateEn: 'Prince Albert II of Monaco',
    headGov: 'รัฐมนตรีแห่งรัฐ คริสตอฟ มีร์มองด์', headGovEn: 'Minister of State Christophe Mirmand',
    ruling: 'กลุ่มพันธมิตร Union Nationale Monégasque (UNM)', rulingEn: 'Monegasque National Union (UNM)',
    legislature: 'สภาแห่งชาติ (Conseil National) 24 ที่นั่ง (วาระ 5 ปี)', legislatureEn: 'National Council (Conseil National) 24 seats (5-year terms)',
    lastElection: '5 ก.พ. 2023 — กลุ่ม UNM กวาดชัยชนะทั้ง 24/24 ที่นั่ง', lastElectionEn: '5 Feb 2023: the UNM won all 24 of 24 seats',
    summary: 'นครรัฐขนาดเล็กอันดับ 2 ของโลก เจ้าชายทรงแต่งตั้งรัฐมนตรีแห่งรัฐและคณะรัฐบาล ขณะที่สภาแห่งชาติมีอำนาจออกกฎหมายและอนุมัติงบประมาณ',
    summaryEn: 'The world\'s second-smallest state. The prince appoints the minister of state and the government, while the National Council passes laws and approves the budget.'
  },
  '438': {
    cont: 'europe', subTh: 'ยุโรปตะวันตก', subEn: 'Western Europe', gov: 'parl_mon', hasMap: 'li', flag: '../stats/flags/li.svg',
    govDetailTh: 'ราชรัฐราชาธิปไตยภายใต้รัฐธรรมนูญแบบกึ่งอำนาจนำ + ประชาธิปไตยทางตรง', govDetailEn: 'Principality, a semi-constitutional monarchy with direct democracy',
    headState: 'เจ้าชายฮันส์-อาดัมที่ 2 (เจ้าชายอาล็อยส์ทรงสำเร็จราชการ)', headStateEn: 'Prince Hans-Adam II (Hereditary Prince Alois acts as regent)',
    headGov: 'นายกรัฐมนตรี บริกิทเทอ ฮาส (นายกฯ หญิงคนแรก · รับตำแหน่ง เม.ย. 2025)', headGovEn: 'Prime Minister Brigitte Haas (first woman in the post · since Apr 2025)',
    ruling: 'รัฐบาลผสม Patriotic Union (VU) + Progressive Citizens\' Party (FBP)', rulingEn: 'Patriotic Union (VU) + Progressive Citizens\' Party (FBP) coalition',
    legislature: 'สภาลันท์ทาค (Landtag) 25 ที่นั่ง (สัดส่วนเกณฑ์ 8% · วาระ 4 ปี)', legislatureEn: 'Landtag 25 seats (proportional, 8% threshold · 4-year terms)',
    lastElection: '9 ก.พ. 2025 — พรรค VU ชนะ 10 ที่นั่ง จัดตั้งรัฐบาลผสมโดยมีนายกรัฐมนตรีหญิงคนแรก', lastElectionEn: '9 Feb 2025: VU won 10 seats and formed a coalition under the first female prime minister',
    summary: 'เจ้าชายมีอำนาจยับยั้งกฎหมายและยุบสภาได้ตามรัฐธรรมนูญ คู่ขนานกับสิทธิของประชาชนในการเข้าชื่อทำประชามติ',
    summaryEn: 'Under the constitution the prince can veto laws and dissolve parliament, while citizens can petition for a referendum.'
  },

  /* ===== ยุโรปใต้ (15 ประเทศ) ===== */
  '724': {
    cont: 'europe', subTh: 'ยุโรปใต้', subEn: 'Southern Europe', gov: 'parl_mon', hasMap: 'es', flag: '../stats/flags/es.svg',
    govDetailTh: 'ราชาธิปไตยภายใต้รัฐธรรมนูญ · รัฐสภา 2 สภา (17 แคว้นปกครองตนเอง)', govDetailEn: 'Constitutional monarchy · Bicameral parliament (17 autonomous communities)',
    headState: 'สมเด็จพระราชาธิบดีเฟลิเปที่ 6', headStateEn: 'King Felipe VI',
    headGov: 'นายกรัฐมนตรีรักษาการ เปโดร ซานเชซ (หลังเลือกตั้ง พ.ย. 2026)', headGovEn: 'Caretaker Prime Minister Pedro Sánchez (after the Nov 2026 election)',
    ruling: 'รัฐบาลรักษาการ PSOE + Sumar · อัลเบร์โต นุญเญซ เฟย์โฆ (PP) ได้รับเสนอชื่อเป็นนายกฯ สภาอภิปรายและลงมติ 12–13 ม.ค. 2027', rulingEn: 'Caretaker PSOE + Sumar government · Alberto Núñez Feijóo (PP) is nominated as prime minister, debate and vote on 12–13 Jan 2027',
    legislature: 'สภาผู้แทนฯ 350 (สัดส่วน D\'Hondt 52 เขต) · วุฒิสภา 267', legislatureEn: 'Congress of Deputies 350 (proportional, D\'Hondt in 52 districts) · Senate 267',
    lastElection: '29 พ.ย. 2026 — พรรค PP ได้ที่นั่งมากสุด 134 (รวมบัญชีร่วม UPN–PP 2) · PSOE 117 · Vox 52 (PP + Vox รวม 186 เกินกึ่งหนึ่งที่ 176)', lastElectionEn: '29 Nov 2026: PP 134 seats (incl. 2 from the joint UPN–PP list), PSOE 117, Vox 52 (PP and Vox together have 186, above the 176 needed for a majority)',
    summary: 'ระบบกึ่งสหพันธรัฐที่กระจายอำนาจสูงให้แคว้นปกครองตนเอง เช่น กาตาลุญญาและบาสก์ ทำให้พรรคท้องถิ่นมักมีบทบาทชี้ขาดการจัดตั้งรัฐบาล',
    summaryEn: 'Autonomous communities such as Catalonia and the Basque Country have wide powers, and regional parties often decide who can form a government.'
  },
  '620': {
    cont: 'europe', subTh: 'ยุโรปใต้', subEn: 'Southern Europe', gov: 'semi_pres', hasMap: 'pt', flag: '../stats/flags/pt.svg',
    govDetailTh: 'สาธารณรัฐกึ่งประธานาธิบดี (สภาเดียวระบบสัดส่วน · ปธน. เลือกตั้ง 2 รอบ)', govDetailEn: 'Semi-presidential republic (single proportional chamber · president elected in 2 rounds)',
    headState: 'ประธานาธิบดี อันโตนีโอ โจเซ เซกูโร (ชนะเลือกตั้ง ก.พ. 2026)', headStateEn: 'President António José Seguro (elected Feb 2026)',
    headGov: 'นายกรัฐมนตรี ลุยส์ มอนเตเนโกร', headGovEn: 'Prime Minister Luís Montenegro',
    ruling: 'พันธมิตรประชาธิปไตย (AD: PSD + CDS-PP)', rulingEn: 'Democratic Alliance (AD: PSD + CDS-PP)',
    legislature: 'สมัชชาแห่งสาธารณรัฐ 230 ที่นั่ง (สัดส่วน D\'Hondt · วาระ 4 ปี)', legislatureEn: 'Assembly of the Republic 230 seats (proportional, D\'Hondt · 4-year terms)',
    lastElection: 'พ.ค. 2025 (สภา) AD ชนะมากสุด · ก.พ. 2026 (ปธน.) เซกูโรชนะเลือกตั้ง', lastElectionEn: 'May 2025 (parliament): AD came first · Feb 2026 (president): Seguro won',
    summary: 'ประธานาธิบดีมีอำนาจยับยั้งกฎหมายและยุบสภาเพื่อปลดล็อกวิกฤตการเมือง ส่วนนายกรัฐมนตรีบริหารประเทศผ่านสภา',
    summaryEn: 'The president can veto laws and dissolve parliament to break a political crisis. The prime minister governs through parliament.'
  },
  '380': {
    cont: 'europe', subTh: 'ยุโรปใต้', subEn: 'Southern Europe', gov: 'parl_rep', hasMap: 'it', flag: '../stats/flags/it.svg',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภา 2 สภาอำนาจเท่าเทียม (Perfect Bicameralism)', govDetailEn: 'Parliamentary republic with 2 equal chambers (perfect bicameralism)',
    headState: 'ประธานาธิบดี แซร์โจ มัตตาเรลลา', headStateEn: 'President Sergio Mattarella',
    headGov: 'นายกรัฐมนตรี จอร์จา เมโลนี', headGovEn: 'Prime Minister Giorgia Meloni',
    ruling: 'รัฐบาลผสมฝ่ายขวา (Brothers of Italy + League + Forza Italia)', rulingEn: 'Right-wing coalition (Brothers of Italy + League + Forza Italia)',
    legislature: 'สภาผู้แทนฯ 400 · วุฒิสภา 200 (ระบบผสม Rosatellum)', legislatureEn: 'Chamber of Deputies 400 · Senate 200 (mixed Rosatellum system)',
    lastElection: '25 ก.ย. 2022 — แนวร่วมฝ่ายขวานำโดย Brothers of Italy (26%) ชนะเสียงข้างมากทั้ง 2 สภา', lastElectionEn: '25 Sep 2022: the right-wing alliance led by Brothers of Italy (26%) won a majority in both chambers',
    summary: 'ระบบ 2 สภาที่มีอำนาจเท่าเทียมกันในการโหวตไว้วางใจรัฐบาลและผ่านกฎหมาย ประธานาธิบดีได้รับเลือกโดยที่ประชุมร่วม 2 สภา',
    summaryEn: 'The 2 chambers have equal power over confidence votes and laws. A joint session of both elects the president.'
  },
  '300': {
    cont: 'europe', subTh: 'ยุโรปใต้', subEn: 'Southern Europe', gov: 'parl_rep', hasMap: 'gr', flag: '../stats/flags/gr.svg',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภาสภาเดียว (ระบบสัดส่วนแบบมีโบนัสพรรคอันดับ 1)', govDetailEn: 'Parliamentary republic, single chamber (proportional with a bonus for the first party)',
    headState: 'ประธานาธิบดี คอนสแตนตินอส ทาซูลาส', headStateEn: 'President Konstantinos Tasoulas',
    headGov: 'นายกรัฐมนตรี คีเรียกอส มิตโซทาคิส', headGovEn: 'Prime Minister Kyriakos Mitsotakis',
    ruling: 'พรรคประชาธิปไตยใหม่ (New Democracy)', rulingEn: 'New Democracy',
    legislature: 'รัฐสภาเฮลเลนิก 300 ที่นั่ง (เกณฑ์ 3% + โบนัสสูงสุด 50 ที่นั่ง)', legislatureEn: 'Hellenic Parliament 300 seats (3% threshold + bonus of up to 50 seats)',
    lastElection: '25 มิ.ย. 2023 — พรรค New Democracy ชนะ 40.56% ครองเสียงข้างมากเด็ดขาด 158/300 ที่นั่ง', lastElectionEn: '25 Jun 2023: New Democracy won 40.56% and an outright majority, 158 of 300 seats',
    summary: 'ใช้ระบบสัดส่วนเสริมโบนัส (Reinforced Proportionality) เพิ่มที่นั่งให้พรรคอันดับ 1 เพื่อสร้างเสถียรภาพรัฐบาล',
    summaryEn: '"Reinforced proportionality" gives extra seats to the first party to make governments more stable.'
  },
  '470': {
    cont: 'europe', subTh: 'ยุโรปใต้', subEn: 'Southern Europe', gov: 'parl_rep', hasMap: 'mt', flag: '../stats/flags/mt.svg',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภาสภาเดียว (ระบบ 2 พรรคใหญ่ + โอนคะแนน STV)',
    govDetailEn: 'Unicameral parliamentary republic (two-party system · Single Transferable Vote)',
    headState: 'ประธานาธิบดี มีเรียม สปิเตอรี เดโบโน', headStateEn: 'President Myriam Spiteri Debono',
    headGov: 'นายกรัฐมนตรี โรเบิร์ต อาเบลา', headGovEn: 'Prime Minister Robert Abela',
    ruling: 'พรรคแรงงานมอลตา (Labour Party)', rulingEn: 'Labour Party (PL)',
    legislature: 'สภาผู้แทนราษฎร 79 ที่นั่ง (STV 13 เขต + กลไกปรับสมดุลสัดส่วนหญิง)',
    legislatureEn: 'House of Representatives: 79 seats (STV across 13 districts + gender-corrective mechanism)',
    lastElection: '30 พ.ค. 2026 — พรรคแรงงาน (PL) ชนะสมัยที่ 4 ด้วย 51.77% (42/79 ที่นั่ง) เหนือ PN (44.68% · 37 ที่นั่ง)',
    lastElectionEn: '30 May 2026 — Labour Party won a 4th consecutive term with 51.77% (42/79 seats) over Nationalist Party (44.68%, 37 seats)',
    summary: 'มีอัตราผู้มาใช้สิทธิเลือกตั้งสูงที่สุดแห่งหนึ่งในยุโรป (85%+) และเปิดให้เยาวชนอายุ 16 ปีมีสิทธิเลือกตั้งระดับชาติ',
    summaryEn: 'Has one of the highest voter turnouts in Europe (85%+) and grants national voting rights from age 16.'
  },
  '020': {
    cont: 'europe', subTh: 'ยุโรปใต้', subEn: 'Southern Europe', gov: 'parl_mon', hasMap: 'ad', flag: '../stats/flags/ad.svg',
    govDetailTh: 'ราชรัฐคู่ (Co-Principality: ประมุขร่วม 2 พระองค์ · รัฐสภาสภาเดียว)', govDetailEn: 'Co-principality (2 joint heads of state · single-chamber parliament)',
    headState: 'ประมุขร่วม: บิชอปแห่งอูร์เฌลล์ (โจเซป-ลุยส์ แซร์ราโน) และ ปธน. ฝรั่งเศส', headStateEn: 'Co-princes: the Bishop of Urgell (Josep-Lluís Serrano) and the President of France',
    headGov: 'นายกรัฐมนตรี ชาเวียร์ เอสพอต ซาโมรา', headGovEn: 'Prime Minister Xavier Espot Zamora',
    ruling: 'พรรค Democrats for Andorra และพันธมิตร', rulingEn: 'Democrats for Andorra and allies',
    legislature: 'สภาสามัญ (Consell General) 28 ที่นั่ง (14 เขตตำบล + 14 บัญชีชาติ)', legislatureEn: 'General Council (Consell General) 28 seats (14 from parishes + 14 national list)',
    lastElection: '2 เม.ย. 2023 — พรรค Democrats for Andorra ชนะเสียงข้างมาก 16/28 ที่นั่ง', lastElectionEn: '2 Apr 2023: Democrats for Andorra won a majority, 16 of 28 seats',
    summary: 'ประเทศเดียวในโลกที่มีประมุขร่วมโดยตำแหน่ง 2 คนจากต่างชาติ (บิชอปสเปน + ประธานาธิบดีฝรั่งเศส) ขณะที่อำนาจบริหารเป็นของนายกฯ',
    summaryEn: 'The only country whose 2 joint heads of state are foreign office-holders: a Spanish bishop and the French president. Executive power belongs to the prime minister.'
  },
  '674': {
    cont: 'europe', subTh: 'ยุโรปใต้', subEn: 'Southern Europe', gov: 'parl_rep', flag: '../stats/flags/sm.svg', hasMap: 'sm',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภาเก่าแก่ที่สุดในโลก (ประมุขร่วม 2 คนหมุนเวียนทุก 6 เดือน)', govDetailEn: 'The world\'s oldest parliamentary republic (2 heads of state, replaced every 6 months)',
    headState: 'ผู้สำเร็จราชการร่วม 2 คน (Captains Regent · เปลี่ยนทุก เม.ย. และ ต.ค.)', headStateEn: '2 Captains Regent (change every April and October)',
    headGov: 'สภาแห่งรัฐ (Congress of State)', headGovEn: 'Congress of State',
    ruling: 'รัฐบาลผสม PDCS + Libera + PSD + พันธมิตร', rulingEn: 'PDCS + Libera + PSD + allies coalition',
    legislature: 'สภาใหญ่และสามัญ (Grand and General Council) 60 ที่นั่ง (วาระ 5 ปี)', legislatureEn: 'Grand and General Council 60 seats (5-year terms)',
    lastElection: '9 มิ.ย. 2024 — พรรคคริสเตียนเดโมแครต (PDCS) นำจัดตั้งรัฐบาลผสม', lastElectionEn: '9 Jun 2024: the Christian Democrats (PDCS) led a new coalition',
    summary: 'ก่อตั้งตั้งแต่ปี ค.ศ. 301 และสืบทอดระบบประมุขคู่ (Captains Regent) วาระ 6 เดือนมาอย่างต่อเนื่องหลายศตวรรษ',
    summaryEn: 'Founded in AD 301. The republic has kept its pair of Captains Regent, who serve 6-month terms, for centuries.'
  },
  '336': {
    cont: 'europe', subTh: 'ยุโรปใต้', subEn: 'Southern Europe', gov: 'theocracy', flag: '../stats/flags/va.svg',
    govDetailTh: 'นครรัฐสมบูรณาญาสิทธิราชย์ทางศาสนาแบบเลือกตั้ง (องค์พระสันตะปาปาเป็นประมุขสูงสุด)', govDetailEn: 'Elective theocratic absolute monarchy (a city-state with the pope as supreme ruler)',
    headState: 'สมเด็จพระสันตะปาปาเลโอที่ 14 (Pope Leo XIV · ได้รับเลือก พ.ค. 2025)', headStateEn: 'Pope Leo XIV (elected May 2025)',
    headGov: 'ซิสเตอร์ ราฟฟาเอลลา เปตรินี (ประธานเขตผู้ว่าการนครรัฐวาติกัน)', headGovEn: 'Sister Raffaella Petrini (President of the Governorate of Vatican City State)',
    ruling: 'สันตะสำนัก (Holy See · ไม่มีพรรคการเมือง)', rulingEn: 'Holy See (no political parties)',
    legislature: 'คณะกรรมาธิการสันตะสำนัก (Pontifical Commission) 7 รูป (แต่งตั้ง)', legislatureEn: 'Pontifical Commission, 7 members (appointed)',
    lastElection: '8 พ.ค. 2025 — การประชุมคอนเคลฟเลือกคาร์ดินัล โรเบิร์ต เปรโวสต์ เป็นพระสันตะปาปาเลโอที่ 14', lastElectionEn: '8 May 2025: the conclave elected Cardinal Robert Prevost, who became Pope Leo XIV',
    summary: 'รัฐเอกราชขนาดเล็กที่สุดในโลก ประมุขได้รับเลือกตั้งตลอดชีพจากคณะพระคาร์ดินัลในคอนเคลฟ (Papal Conclave)',
    summaryEn: 'The world\'s smallest independent state. Its ruler is elected for life by the cardinals in a papal conclave.'
  },
  '191': {
    cont: 'europe', subTh: 'ยุโรปใต้', subEn: 'Southern Europe', gov: 'parl_rep', hasMap: 'hr', flag: '../stats/flags/hr.svg',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภาสภาเดียว (ปธน. เลือกตั้งโดยตรง 2 รอบ)', govDetailEn: 'Parliamentary republic, single chamber (president directly elected in 2 rounds)',
    headState: 'ประธานาธิบดี โซรัน มิลานอวิช (ชนะสมัย 2 ม.ค. 2025)', headStateEn: 'President Zoran Milanović (won a 2nd term in Jan 2025)',
    headGov: 'นายกรัฐมนตรี อันเดรย์ เปลนโควิช', headGovEn: 'Prime Minister Andrej Plenković',
    ruling: 'รัฐบาลผสม HDZ + Homeland Movement (DP)', rulingEn: 'HDZ + Homeland Movement (DP) coalition',
    legislature: 'รัฐสภาโครเอเชีย (Sabor) 151 ที่นั่ง (สัดส่วน 10 เขต + ชนกลุ่มน้อย 8 + โพ้นทะเล 3)', legislatureEn: 'Croatian Parliament (Sabor) 151 seats (proportional in 10 districts + 8 minority + 3 overseas)',
    lastElection: 'เม.ย. 2024 (สภา) HDZ ชนะ 61 ที่นั่ง · ม.ค. 2025 (ปธน.) มิลานอวิชชนะขาด 74.7%', lastElectionEn: 'Apr 2024 (parliament): HDZ won 61 seats · Jan 2025 (president): Milanović won 74.7%',
    summary: 'ระบบการเมืองที่ประธานาธิบดีและนายกรัฐมนตรีมักอยู่คนละขั้ว ("การอยู่ร่วมกัน") ทำหน้าที่ถ่วงดุลอำนาจซึ่งกันและกัน',
    summaryEn: 'The president and the prime minister often come from opposing camps ("cohabitation") and check each other\'s power.'
  },
  '705': {
    cont: 'europe', subTh: 'ยุโรปใต้', subEn: 'Southern Europe', gov: 'parl_rep', flag: '../stats/flags/si.svg', hasMap: 'si',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภา 2 สภา (สภาล่างเลือกตั้งสัดส่วน · สภาสูงตัวแทนกลุ่มอาชีพ)', govDetailEn: 'Parliamentary republic, 2 chambers (proportional lower house · upper house of interest groups)',
    headState: 'ประธานาธิบดี นาตาชา เปียร์ก มูซาร์', headStateEn: 'President Nataša Pirc Musar',
    headGov: 'นายกรัฐมนตรี ยาเนซ ยันชา (หลังเลือกตั้ง 2026)', headGovEn: 'Prime Minister Janez Janša (since the 2026 election)',
    ruling: 'รัฐบาลผสมฝ่ายขวากลางนำโดยพรรค SDS + NSi + Democrats', rulingEn: 'Centre-right coalition led by SDS + NSi + Democrats',
    legislature: 'สมัชชาแห่งชาติ 90 (สัดส่วนเกณฑ์ 4%) · สภาแห่งชาติ 40', legislatureEn: 'National Assembly 90 (proportional, 4% threshold) · National Council 40',
    lastElection: 'มี.ค. 2026 (สภา) พรรค SDS นำจัดตั้งรัฐบาลใหม่ · พ.ย. 2022 (ปธน.)', lastElectionEn: 'Mar 2026 (parliament): SDS led the new government · Nov 2022 (president)',
    summary: 'มีเอกลักษณ์ที่สภาสูง (National Council) มาจากตัวแทนกลุ่มวิชาชีพ นายจ้าง แรงงาน เกษตรกร และองค์กรท้องถิ่น',
    summaryEn: 'The upper house (National Council) is unusual: it represents professions, employers, workers, farmers and local communities.'
  },
  '688': {
    cont: 'europe', subTh: 'ยุโรปใต้', subEn: 'Southern Europe', gov: 'parl_rep', hasMap: 'rs', flag: '../stats/flags/rs.svg',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภาสภาเดียว (สัดส่วนทั้งประเทศเป็นเขตเดียว เกณฑ์ 3%)',
    govDetailEn: 'Unicameral parliamentary republic (single nationwide PR constituency, 3% threshold)',
    headState: 'รักษาการประธานาธิบดี อเล็กซานดาร์ ชูปิช', headStateEn: 'Acting President Aleksandar Čupić',
    headGov: 'นายกรัฐมนตรี จูโร มาชุต (Đuro Macut)', headGovEn: 'Prime Minister Đuro Macut (transition post-Oct 2026)',
    ruling: 'บัญชี Student List ชนะเสียงข้างมาก 140/250 ที่นั่ง (เปลี่ยนผ่านหลังยุค SNS)',
    rulingEn: 'Student List won 140/250 majority (post-SNS political transition)',
    legislature: 'สมัชชาแห่งชาติ 250 ที่นั่ง (สัดส่วนเขตเดียว · เกณฑ์ 3%)',
    legislatureEn: 'National Assembly: 250 seats (single nationwide PR · 3% threshold)',
    lastElection: '25 ต.ค. 2026 — Student List ชนะถล่มทลาย 53.69% (140 ที่นั่ง) โค่น United Serbia (103 ที่นั่ง)',
    lastElectionEn: '25 Oct 2026 — Student List won a 53.69% landslide (140/250 seats), defeating United Serbia (103 seats)',
    summary: 'ใช้ระบบบัญชีรายชื่อสัดส่วนทั้งประเทศเป็นเขตเดียว โดยยกเว้นเกณฑ์ 3% ให้พรรคชนกลุ่มน้อย',
    summaryEn: 'Uses single-constituency nationwide proportional representation with the 3% threshold waived for national minority lists.'
  },
  '070': {
    cont: 'europe', subTh: 'ยุโรปใต้', subEn: 'Southern Europe', gov: 'parl_rep', hasMap: 'ba', flag: '../stats/flags/ba.svg',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภาร่วมแบ่งปันอำนาจ 3 ชาติพันธุ์ (ข้อตกลงเดย์ตัน)', govDetailEn: 'Parliamentary republic with power shared by 3 ethnic groups (Dayton Agreement)',
    headState: 'คณะประธานาธิบดีร่วม 3 คน (บอสนีแอก + โครแอต + เซิร์บ หมุนเวียนประธานทุก 8 เดือน)', headStateEn: 'Presidency of 3 members (Bosniak + Croat + Serb, the chair rotates every 8 months)',
    headGov: 'ประธานคณะรัฐมนตรี บอร์ยานา คริชโต', headGovEn: 'Chair of the Council of Ministers Borjana Krišto',
    ruling: 'รัฐบาลผสมแบ่งโควตา 3 ชุมชนชาติพันธุ์หลัก', rulingEn: 'Coalition shared among the 3 main ethnic communities',
    legislature: 'สภาผู้แทนฯ 42 · สภาประชาชน 15 (แบ่ง 3 ชาติพันธุ์เท่ากัน)', legislatureEn: 'House of Representatives 42 · House of Peoples 15 (split equally among the 3 groups)',
    lastElection: '4 ต.ค. 2026 — คณะประธานาธิบดี: เดนิส เบชีโรวิช (บอสนีแอก) · เซลย์กา ซวิยาโนวิช (เซิร์บ) · ดาริยานา ฟิลิโปวิช (โครแอต) · (สภา 42 ที่นั่ง) SDA 9 · SNSD 6 · SDP 5 · HDZ 4', lastElectionEn: '4 Oct 2026: presidency members Denis Bećirović (Bosniak), Željka Cvijanović (Serb) and Darijana Filipović (Croat) · (House, 42 seats): SDA 9, SNSD 6, SDP 5, HDZ 4',
    summary: 'โครงสร้างรัฐซับซ้อนที่สุดแห่งหนึ่งในยุโรป แบ่งเป็น 2 หน่วยปกครอง (สหพันธรัฐบอสเนียฯ + สาธารณรัฐเซิร์ปสกา) โดยมีผู้แทนระดับสูงนานาชาติกำกับ',
    summaryEn: 'One of the most complex state structures in Europe: 2 entities (the Federation of Bosnia and Herzegovina, and Republika Srpska) overseen by an international High Representative.'
  },
  '499': {
    cont: 'europe', subTh: 'ยุโรปใต้', subEn: 'Southern Europe', gov: 'parl_rep', flag: '../stats/flags/me.svg', hasMap: 'me',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภาสภาเดียว (สัดส่วนเขตเดียว · ปธน. เลือกตั้งโดยตรง)', govDetailEn: 'Parliamentary republic, single chamber (one proportional district · directly elected president)',
    headState: 'ประธานาธิบดี ยาคอฟ มิลาโตวิช', headStateEn: 'President Jakov Milatović',
    headGov: 'นายกรัฐมนตรี มิลอยโก สปายิช', headGovEn: 'Prime Minister Milojko Spajić',
    ruling: 'รัฐบาลผสมนำโดยพรรค Europe Now! (PES)', rulingEn: 'Coalition led by Europe Now! (PES)',
    legislature: 'รัฐสภามอนเตเนโกร 81 ที่นั่ง (สัดส่วนเกณฑ์ 3% · วาระ 4 ปี)', legislatureEn: 'Parliament of Montenegro 81 seats (proportional, 3% threshold · 4-year terms)',
    lastElection: 'เม.ย. 2023 (ปธน.) มิลาโตวิชชนะ 58.9% · มิ.ย. 2023 (สภา) Europe Now! ชนะมากสุด', lastElectionEn: 'Apr 2023 (president): Milatović won 58.9% · Jun 2023 (parliament): Europe Now! came first',
    summary: 'ประเทศที่กำลังเจรจาเข้าเป็นสมาชิกสหภาพยุโรป เปลี่ยนผ่านอำนาจจากพรรค DPS ที่ครองเมืองนาน 30 ปีตั้งแต่ปี 2020–2023',
    summaryEn: 'Montenegro is negotiating EU membership. Between 2020 and 2023 power passed from the DPS, which had ruled for 30 years.'
  },
  '807': {
    cont: 'europe', subTh: 'ยุโรปใต้', subEn: 'Southern Europe', gov: 'parl_rep', hasMap: 'mk', flag: '../stats/flags/mk.svg',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภาสภาเดียว (ระบบสัดส่วน 6 เขตเลือกตั้ง)', govDetailEn: 'Parliamentary republic, single chamber (proportional in 6 districts)',
    headState: 'ประธานาธิบดี กอร์ดานา ซิลยานอฟสกา-ดาฟโควา (ปธน. หญิงคนแรก)', headStateEn: 'President Gordana Siljanovska-Davkova (first female president)',
    headGov: 'นายกรัฐมนตรี คริสติยัน มิกคอสกี', headGovEn: 'Prime Minister Hristijan Mickoski',
    ruling: 'รัฐบาลผสมนำโดยพรรค VMRO-DPMNE', rulingEn: 'Coalition led by VMRO-DPMNE',
    legislature: 'สมัชชามาซิโดเนียเหนือ 120 ที่นั่ง (6 เขต เขตละ 20 ที่นั่ง · วาระ 4 ปี)', legislatureEn: 'Assembly of North Macedonia 120 seats (6 districts of 20 seats each · 4-year terms)',
    lastElection: 'พ.ค. 2024 — พรรค VMRO-DPMNE กวาดชัยชนะทั้ง ปธน. และสภา (58/120 ที่นั่ง)', lastElectionEn: 'May 2024: VMRO-DPMNE won both the presidency and parliament (58 of 120 seats)',
    summary: 'เลือกตั้ง ส.ส. แบบสัดส่วนใน 6 เขตขนาดเท่ากัน และเลือกตั้งประธานาธิบดีระบบ 2 รอบทุก 5 ปี',
    summaryEn: 'MPs are elected proportionally in 6 districts of equal size, and the president in 2 rounds every 5 years.'
  },
  '008': {
    cont: 'europe', subTh: 'ยุโรปใต้', subEn: 'Southern Europe', gov: 'parl_rep', hasMap: 'al', flag: '../stats/flags/al.svg',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภาสภาเดียว (สัดส่วนระดับเขต 12 มณฑล)', govDetailEn: 'Parliamentary republic, single chamber (proportional in 12 counties)',
    headState: 'ประธานาธิบดี บัยราม เบไก', headStateEn: 'President Bajram Begaj',
    headGov: 'นายกรัฐมนตรี เอดี รามา', headGovEn: 'Prime Minister Edi Rama',
    ruling: 'พรรคสังคมนิยมแอลเบเนีย (PS)', rulingEn: 'Socialist Party of Albania (PS)',
    legislature: 'รัฐสภาแอลเบเนีย (Kuvendi) 140 ที่นั่ง (สัดส่วน 12 มณฑล · วาระ 4 ปี)', legislatureEn: 'Parliament of Albania (Kuvendi) 140 seats (proportional in 12 counties · 4-year terms)',
    lastElection: 'พ.ค. 2025 — พรรคสังคมนิยมของเอดี รามา ชนะเลือกตั้งครองเสียงข้างมากต่อเป็นสมัยที่ 4', lastElectionEn: 'May 2025: Edi Rama\'s Socialist Party won a majority for a 4th term',
    summary: 'ประธานาธิบดีได้รับเลือกโดยรัฐสภาในวาระ 5 ปี ขณะที่นายกรัฐมนตรีและพรรคเสียงข้างมากกุมอำนาจบริหารเต็มรูปแบบ',
    summaryEn: 'Parliament elects the president for a 5-year term, while the prime minister and the majority party hold full executive power.'
  },

  /* ===== ยุโรปตะวันออก (10 ประเทศ) ===== */
  '643': {
    cont: 'europe', subTh: 'ยุโรปตะวันออก', subEn: 'Eastern Europe', gov: 'semi_pres', hasMap: 'ru', flag: '../stats/flags/ru.svg',
    govDetailTh: 'สหพันธรัฐกึ่งประธานาธิบดีแบบรวมศูนย์อำนาจ (ประธานาธิบดีกุมอำนาจสูงสุด)', govDetailEn: 'Federation with a centralised semi-presidential system (the president holds supreme power)',
    headState: 'ประธานาธิบดี วลาดิเมียร์ ปูติน', headStateEn: 'President Vladimir Putin',
    headGov: 'นายกรัฐมนตรี มิคาอิล มิชุสติน', headGovEn: 'Prime Minister Mikhail Mishustin',
    ruling: 'พรรคสหภาพรัสเซีย (United Russia)', rulingEn: 'United Russia',
    legislature: 'สภาดูมา 450 (225 เขต + 225 บัญชี) · สภาสหพันธรัฐ 170+', legislatureEn: 'State Duma 450 (225 districts + 225 party list) · Federation Council 170+',
    lastElection: 'มี.ค. 2024 (ปธน.) ปูตินชนะสมัยที่ 5 · ก.ย. 2026 (สภาดูมา) United Russia ครองเสียงข้างมาก', lastElectionEn: 'Mar 2024 (president): Putin won a 5th term · Sep 2026 (State Duma): United Russia won a majority',
    summary: 'สหพันธรัฐขนาดใหญ่ที่สุดในโลก อำนาจการเมืองรวมศูนย์ที่ทำเนียบเครมลินและพรรค United Russia โดยฝ่ายค้านอิสระถูกจำกัดบทบาทอย่างหนัก',
    summaryEn: 'The world\'s largest federation. Power is centred on the Kremlin and United Russia, and the independent opposition is severely restricted.'
  },
  '804': {
    cont: 'europe', subTh: 'ยุโรปตะวันออก', subEn: 'Eastern Europe', gov: 'semi_pres', hasMap: 'ua', flag: '../stats/flags/ua.svg',
    govDetailTh: 'สาธารณรัฐกึ่งประธานาธิบดี (อยู่ภายใต้กฎอัยการศึกจากสงครามรัสเซีย-ยูเครน)', govDetailEn: 'Semi-presidential republic (under martial law because of the Russia–Ukraine war)',
    headState: 'ประธานาธิบดี โวโลดีเมียร์ เซเลนสกี', headStateEn: 'President Volodymyr Zelenskyy',
    headGov: 'นายกรัฐมนตรี เซอร์ฮีย์ โคเรตสกี', headGovEn: 'Prime Minister Serhii Koretskyi',
    ruling: 'พรรคผู้รับใช้ประชาชน (Servant of the People)', rulingEn: 'Servant of the People',
    legislature: 'สภาแวร์คอฟนา ราดา (Verkhovna Rada) 450 ที่นั่ง', legislatureEn: 'Verkhovna Rada 450 seats',
    lastElection: 'เม.ย.–ก.ค. 2019 (การเลือกตั้งรอบใหม่เลื่อนออกไปตามรัฐธรรมนูญระหว่างประกาศกฎอัยการศึก)', lastElectionEn: 'Apr–Jul 2019 (new elections are postponed under the constitution during martial law)',
    summary: 'รัฐธรรมนูญยูเครนห้ามจัดการเลือกตั้งระหว่างกฎอัยการศึก ทำให้ ปธน. เซเลนสกี และสภาชุดปี 2019 ปฏิบัติหน้าที่ต่อเนื่องในภาวะสงคราม',
    summaryEn: 'Ukraine\'s constitution bars elections under martial law, so President Zelenskyy and the parliament elected in 2019 stay in office during the war.'
  },
  '616': {
    cont: 'europe', subTh: 'ยุโรปตะวันออก', subEn: 'Eastern Europe', gov: 'parl_rep', hasMap: 'pl', flag: '../stats/flags/pl.svg',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภา 2 สภา (ปธน. เลือกตั้งโดยตรงมีอำนาจยับยั้งกฎหมาย)', govDetailEn: 'Parliamentary republic, 2 chambers (a directly elected president can veto laws)',
    headState: 'ประธานาธิบดี คารอล นาวรอตสกี (ชนะเลือกตั้ง มิ.ย. 2025 · ฝ่ายอนุรักษนิยม)', headStateEn: 'President Karol Nawrocki (elected Jun 2025 · conservative)',
    headGov: 'นายกรัฐมนตรี โดนัลด์ ทัสก์', headGovEn: 'Prime Minister Donald Tusk',
    ruling: 'รัฐบาลผสมสายกลาง-ซ้าย (Civic Coalition + Third Way + The Left)', rulingEn: 'Centre-left coalition (Civic Coalition + Third Way + The Left)',
    legislature: 'สภาเซย์ม (Sejm) 460 (สัดส่วน) · วุฒิสภา 100 (แบ่งเขต FPTP)', legislatureEn: 'Sejm 460 (proportional) · Senate 100 (FPTP districts)',
    lastElection: 'ต.ค. 2023 (สภา) ขั้วทัสก์ตั้งรัฐบาล · มิ.ย. 2025 (ปธน.) นาวรอตสกีชนะรอบ 2', lastElectionEn: 'Oct 2023 (parliament): Tusk\'s bloc formed the government · Jun 2025 (president): Nawrocki won the 2nd round',
    summary: 'เกิดภาวะ "การอยู่ร่วมกัน" ทางการเมืองระหว่างนายกรัฐมนตรีฝ่ายโปรยุโรป (ทัสก์) และประธานาธิบดีฝ่ายอนุรักษนิยม (นาวรอตสกี)',
    summaryEn: 'A pro-European prime minister (Tusk) and a conservative president (Nawrocki) have to govern side by side, known as "cohabitation".'
  },
  '203': {
    cont: 'europe', subTh: 'ยุโรปตะวันออก', subEn: 'Eastern Europe', gov: 'parl_rep', hasMap: 'cz', flag: '../stats/flags/cz.svg',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภา 2 สภา (สภาล่างสัดส่วน · วุฒิสภาแบ่งเขต 2 รอบ)', govDetailEn: 'Parliamentary republic, 2 chambers (proportional lower house · Senate elected in two-round districts)',
    headState: 'ประธานาธิบดี เปตาร์ พาเวล', headStateEn: 'President Petr Pavel',
    headGov: 'นายกรัฐมนตรี อันเดรย์ บาบิช (กลับมารับตำแหน่งหลังเลือกตั้งปลาย 2025)', headGovEn: 'Prime Minister Andrej Babiš (returned after the late-2025 election)',
    ruling: 'พรรค ANO 2011 และพันธมิตร', rulingEn: 'ANO 2011 and allies',
    legislature: 'สภาผู้แทนฯ 200 (สัดส่วนเกณฑ์ 5%) · วุฒิสภา 81 (เลือก 1/3 ทุก 2 ปี)', legislatureEn: 'Chamber of Deputies 200 (proportional, 5% threshold) · Senate 81 (1/3 elected every 2 years)',
    lastElection: 'ต.ค. 2025 (สภา) พรรค ANO ของบาบิชชนะอันดับ 1 · ม.ค. 2023 (ปธน.) พาเวลชนะ', lastElectionEn: 'Oct 2025 (parliament): Babiš\'s ANO came first · Jan 2023 (president): Pavel won',
    summary: 'เลือกตั้งสภาผู้แทนฯ ทุก 4 ปีแบบสัดส่วน และเลือกตั้งประธานาธิบดีโดยตรงระบบ 2 รอบทุก 5 ปี',
    summaryEn: 'The Chamber of Deputies is elected every 4 years by proportional vote, and the president directly in 2 rounds every 5 years.'
  },
  '703': {
    cont: 'europe', subTh: 'ยุโรปตะวันออก', subEn: 'Eastern Europe', gov: 'parl_rep', hasMap: 'sk', flag: '../stats/flags/sk.svg',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภาสภาเดียว (สัดส่วนทั้งประเทศเป็นเขตเดียว เกณฑ์ 5%)', govDetailEn: 'Parliamentary republic, single chamber (one nationwide proportional district, 5% threshold)',
    headState: 'ประธานาธิบดี เปเตร์ เปลเลกรินี', headStateEn: 'President Peter Pellegrini',
    headGov: 'นายกรัฐมนตรี โรเบิร์ต ฟิโซ', headGovEn: 'Prime Minister Robert Fico',
    ruling: 'รัฐบาลผสม Smer-SD + Hlas-SD + SNS', rulingEn: 'Smer-SD + Hlas-SD + SNS coalition',
    legislature: 'สภาแห่งชาติ 150 ที่นั่ง (สัดส่วนเขตเดียว · วาระ 4 ปี)', legislatureEn: 'National Council 150 seats (one proportional district · 4-year terms)',
    lastElection: 'ก.ย. 2023 (สภา) Smer ชนะ 22.9% · เม.ย. 2024 (ปธน.) เปลเลกรินีชนะรอบ 2 (53.1%)', lastElectionEn: 'Sep 2023 (parliament): Smer won 22.9% · Apr 2024 (president): Pellegrini won the 2nd round (53.1%)',
    summary: 'ขั้วรัฐบาลผสมของฟิโซและเปลเลกรินีครองทั้งทำเนียบนายกฯ และทำเนียบประธานาธิบดี',
    summaryEn: 'The coalition of Fico and Pellegrini holds both the prime minister\'s office and the presidency.'
  },
  '348': {
    cont: 'europe', subTh: 'ยุโรปตะวันออก', subEn: 'Eastern Europe', gov: 'parl_rep', hasMap: 'hu', flag: '../stats/flags/hu.svg',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภาสภาเดียว (ระบบคู่ขนาน 106 เขต + 93 บัญชีรายชื่อ)', govDetailEn: 'Parliamentary republic, single chamber (parallel system: 106 districts + 93 party list)',
    headState: 'ประธานาธิบดี อันดราช บากา', headStateEn: 'President András Baka',
    headGov: 'นายกรัฐมนตรี เปแตร์ มอดยอร์ (Péter Magyar · ชนะเลือกตั้ง 2026)', headGovEn: 'Prime Minister Péter Magyar (won the 2026 election)',
    ruling: 'พรรคทิสซา (Tisza Party)', rulingEn: 'Tisza Party',
    legislature: 'สมัชชาแห่งชาติ 199 ที่นั่ง (106 เขต FPTP + 93 บัญชีรายชื่อ)', legislatureEn: 'National Assembly 199 seats (106 FPTP districts + 93 party list)',
    lastElection: 'เม.ย. 2026 — พรรค Tisza ของเปแตร์ มอดยอร์ ชนะถล่มทลาย ยุติการครองอำนาจ 16 ปีของวิกตอร์ ออร์บาน', lastElectionEn: 'Apr 2026: landslide for Péter Magyar\'s Tisza, ending Viktor Orbán\'s 16 years in power',
    summary: 'จุดเปลี่ยนประวัติศาสตร์การเมืองฮังการีในปี 2026 เมื่อพรรค Tisza ล้มพรรค Fidesz ของออร์บานได้สำเร็จในการเลือกตั้งสภา',
    summaryEn: 'A turning point in Hungarian politics: in 2026 Tisza beat Orbán\'s Fidesz in the parliamentary election.'
  },
  '642': {
    cont: 'europe', subTh: 'ยุโรปตะวันออก', subEn: 'Eastern Europe', gov: 'semi_pres', hasMap: 'ro', flag: '../stats/flags/ro.svg',
    govDetailTh: 'สาธารณรัฐกึ่งประธานาธิบดี 2 สภา (ปธน. เลือกตั้งโดยตรง 2 รอบ)', govDetailEn: 'Semi-presidential republic, 2 chambers (president directly elected in 2 rounds)',
    headState: 'ประธานาธิบดี นิกูชอร์ ดาน (ชนะเลือกตั้ง พ.ค. 2025)', headStateEn: 'President Nicușor Dan (elected May 2025)',
    headGov: 'นายกรัฐมนตรี ลูกา นิกูเลสคู (แต่งตั้ง ต.ค. 2026)', headGovEn: 'Prime Minister Luca Niculescu (appointed Oct 2026)',
    ruling: 'รัฐบาลเสียงข้างน้อยนำโดย PSD (PNL + UDMR ช่วยหนุนในสภา)', rulingEn: 'Minority government led by the PSD (backed in parliament by the PNL and UDMR)',
    legislature: 'สภาผู้แทนฯ 329 · วุฒิสภา 137 (ระบบสัดส่วนเกณฑ์ 5%)', legislatureEn: 'Chamber of Deputies 329 · Senate 137 (proportional, 5% threshold)',
    lastElection: 'ธ.ค. 2024 (สภา) · พ.ค. 2025 (เลือกตั้ง ปธน. รอบใหม่หลังศาลยกเลิกผลปี 2024) ดานชนะ', lastElectionEn: 'Dec 2024 (parliament) · May 2025 (president, rerun after a court annulled the 2024 result): Dan won',
    summary: 'หลังศาลรัฐธรรมนูญยกเลิกการเลือกตั้ง ปธน. ปลายปี 2024 โรมาเนียจัดเลือกตั้งใหม่ใน พ.ค. 2025 และได้ผู้ว่าฯ บูคาเรสต์ นิกูชอร์ ดาน เป็น ปธน.',
    summaryEn: 'The Constitutional Court annulled the presidential election in late 2024. Romania voted again in May 2025 and elected Bucharest mayor Nicușor Dan.'
  },
  '100': {
    cont: 'europe', subTh: 'ยุโรปตะวันออก', subEn: 'Eastern Europe', gov: 'parl_rep', flag: '../stats/flags/bg.svg', hasMap: 'bg',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภาสภาเดียว (ปธน. เลือกตั้งโดยตรง · ผ่านการเลือกตั้งหลายรอบ)', govDetailEn: 'Parliamentary republic, single chamber (directly elected president · repeated elections)',
    headState: 'ประธานาธิบดี อิลิยานา อิโอโตวา', headStateEn: 'President Iliana Iotova',
    headGov: 'นายกรัฐมนตรี รูเมน ราเดฟ (หลังเลือกตั้งสภา 2026)', headGovEn: 'Prime Minister Rumen Radev (since the 2026 parliamentary election)',
    ruling: 'กลุ่ม Progressive Bulgaria และพันธมิตร', rulingEn: 'Progressive Bulgaria and allies',
    legislature: 'สมัชชาแห่งชาติ 240 ที่นั่ง (สัดส่วน 31 เขต · เกณฑ์ 4%)', legislatureEn: 'National Assembly 240 seats (proportional in 31 districts · 4% threshold)',
    lastElection: '2026 — เลือกตั้งทั้งสภาและประธานาธิบดี พลิกโฉมการเมืองหลังวิกฤตสภาแขวนหลายสมัย', lastElectionEn: '2026: elections for both parliament and president reshaped politics after years of hung parliaments',
    summary: 'เผชิญภาวะเลือกตั้งสภาซ้ำหลายครั้งในช่วงปี 2021–2026 ก่อนอดีต ปธน. รูเมน ราเดฟ ก้าวลงสู่สนามรัฐสภา',
    summaryEn: 'Bulgaria voted for parliament again and again in 2021–2026, before former president Rumen Radev moved into parliamentary politics.'
  },
  '112': {
    cont: 'europe', subTh: 'ยุโรปตะวันออก', subEn: 'Eastern Europe', gov: 'semi_pres', flag: '../stats/flags/by.svg', hasMap: 'by',
    govDetailTh: 'สาธารณรัฐประธานาธิบดีรวมศูนย์อำนาจเบ็ดเสร็จ (ครองอำนาจต่อเนื่องตั้งแต่ 1994)', govDetailEn: 'Authoritarian presidential republic (same ruler since 1994)',
    headState: 'ประธานาธิบดี อเล็กซานเดอร์ ลูกาเชนโก', headStateEn: 'President Alexander Lukashenko',
    headGov: 'ประธานาธิบดี อเล็กซานเดอร์ ลูกาเชนโก (ควบประธานสมัชชาประชาชนฯ)', headGovEn: 'President Alexander Lukashenko (also chairs the All-Belarusian People\'s Assembly)',
    ruling: 'กลุ่มสนับสนุนรัฐบาล (พรรค Belaya Rus และเครือข่าย)', rulingEn: 'Pro-government groups (the Belaya Rus party and its network)',
    legislature: 'สภาผู้แทนฯ 110 · สภาแห่งสาธารณรัฐ 64 · สมัชชาประชาชนเบลารุส', legislatureEn: 'House of Representatives 110 · Council of the Republic 64 · All-Belarusian People\'s Assembly',
    lastElection: 'ก.พ. 2024 (สภา) · ม.ค. 2025 (ปธน.) ลูกาเชนโกประกาศชนะสมัยที่ 7 (ไม่มีฝ่ายค้านลงแข่ง)', lastElectionEn: 'Feb 2024 (parliament) · Jan 2025 (president): Lukashenko was declared winner of a 7th term (no opposition candidates)',
    summary: 'ลูกาเชนโกปกครองเบลารุสมาตั้งแต่ปี 1994 และแก้รัฐธรรมนูญตั้ง "สมัชชาประชาชนเบลารุส" เป็นองค์กรสูงสุดเหนือรัฐสภา',
    summaryEn: 'Lukashenko has ruled Belarus since 1994. He changed the constitution to place the All-Belarusian People\'s Assembly above parliament.'
  },
  '498': {
    cont: 'europe', subTh: 'ยุโรปตะวันออก', subEn: 'Eastern Europe', gov: 'parl_rep', hasMap: 'md', flag: '../stats/flags/md.svg',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภาสภาเดียว (สัดส่วนทั้งประเทศ · เส้นทางสมัครสมาชิก EU)', govDetailEn: 'Parliamentary republic, single chamber (nationwide proportional · on the path to EU membership)',
    headState: 'ประธานาธิบดี มายา ซานดู (ชนะสมัย 2 พ.ย. 2024)', headStateEn: 'President Maia Sandu (won a 2nd term in Nov 2024)',
    headGov: 'นายกรัฐมนตรี วาซีเล โตฟาน', headGovEn: 'Prime Minister Vasile Tofan',
    ruling: 'พรรคปฏิบัติการและความเป็นน้ำหนึ่งใจเดียวกัน (PAS)', rulingEn: 'Party of Action and Solidarity (PAS)',
    legislature: 'รัฐสภามอลโดวา 101 ที่นั่ง (สัดส่วนเกณฑ์ 5% · วาระ 4 ปี)', legislatureEn: 'Parliament of Moldova 101 seats (proportional, 5% threshold · 4-year terms)',
    lastElection: 'พ.ย. 2024 (ปธน.+ประชามติ EU) ซานดูชนะ 55.3% · ก.ย. 2025 (สภา) พรรค PAS ชนะต่อ', lastElectionEn: 'Nov 2024 (president + EU referendum): Sandu won 55.3% · Sep 2025 (parliament): PAS won again',
    summary: 'ประชาชนลงประชามติเห็นชอบบรรจุเป้าหมายการเข้าเป็นสมาชิกสหภาพยุโรปไว้ในรัฐธรรมนูญในปี 2024 และพรรค PAS ครองเสียงต่อในปี 2025',
    summaryEn: 'In a 2024 referendum, voters agreed to write the goal of EU membership into the constitution. PAS kept its majority in 2025.'
  },
  'xk': {
    cont: 'europe',
    subTh: 'ยุโรปใต้', subEn: 'Southern Europe',
    gov: 'parl_rep',
    territory: true, tagTh: 'นอก UN', tagEn: 'Non-UN',
    flag: '../stats/flags/xk.svg',
    govDetailTh: 'สาธารณรัฐระบบรัฐสภา · รัฐที่ได้รับการรับรองบางส่วน (มากกว่า 100 ประเทศ UN)',
    govDetailEn: 'Parliamentary republic · partially recognized state (over 100 UN members)',
    headState: 'ประธานาธิบดี ยุสตินา ชิโรกา ปูลา (รับตำแหน่ง ต.ค. 2026)',
    headStateEn: 'President Justina Shiroka Pula (elected Oct 2026)',
    headGov: 'นายกรัฐมนตรี อัลบิน คูร์ตี',
    headGovEn: 'Prime Minister Albin Kurti',
    ruling: 'พรรคเวเตเวนโดสเย (Vetëvendosje · LVV · 53/120 ที่นั่ง)',
    rulingEn: 'Vetëvendosje (LVV · 53 of 120 seats)',
    legislature: 'สภาแห่งสาธารณรัฐคอซอวอ 120 ที่นั่ง (กันไว้ 20 ที่นั่งให้ชนกลุ่มน้อย)',
    legislatureEn: 'Assembly of the Republic of Kosovo, 120 seats (20 reserved for minorities)',
    lastElection: '7 มิ.ย. 2026 — เลือกตั้งสภาครั้งที่ 3 ในรอบ 16 เดือน LVV ชนะ 53 ที่นั่ง ก่อนสภาโหวตเลือก ปธน. ได้ใน ต.ค. 2026',
    lastElectionEn: '7 Jun 2026: third parliamentary vote in 16 months, LVV won 53 seats; parliament elected a new president in Oct 2026',
    summary: 'ประกาศเอกราชจากเซอร์เบียในปี 2008 มีการเลือกตั้งแบบสัดส่วนบัญชีเปิดครบทั้งประเทศ แต่ยังไม่ได้เป็นสมาชิก UN เพราะเซอร์เบียและรัสเซียคัดค้าน',
    summaryEn: 'Declared independence from Serbia in 2008 and holds nationwide open-list proportional elections, though Serbia and Russia oppose its UN membership.'
  }
});
