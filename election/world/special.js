/* ============================================================================
   election/world/special.js — 17 ประเทศที่ไม่มีผลเลือกตั้งรายจังหวัดให้แสดง
   (กษัตริย์กุมอำนาจบริหาร 8 · รัฐศาสนา 2 · เปลี่ยนผ่าน/สงคราม/เลื่อนเลือกตั้ง 7)
   ลำดับโหลด: registry.js → regimes.js → special.js → world-engine.js   (สีและหน้าตาอยู่ใน special.css)

   - ไฟล์นี้เก็บเฉพาะ "ป้ายสถานะ · ที่มาของแต่ละตำแหน่ง · ประวัติการเลือกตั้ง · แหล่งอ้างอิง"
     ผู้นำ พรรค สภา อ่านจาก EWORLD_PROFILES (profiles-<ทวีป>.js) ที่เดียว ไม่เก็บซ้ำที่นี่
   - ประเทศไหนได้แผนที่เลือกตั้งแล้ว (มีใน registry.js) จะหลุดจากกลุ่มนี้เอง ไม่ต้องลบข้อความ
   - จุดต่อใน world-engine.js ค้นคำว่า SPC ถ้า engine ถูกเขียนทับด้วยฉบับเก่า ประเทศเหล่านี้จะแค่กลับเป็นสีพื้น

   วันที่: 'YYYY' · 'YYYY-MM' · 'YYYY-MM-DD' · ช่วงวัน '2006-12-16..20' · สองวัน '2022-11-12,19' · ปลายปี '2027-late' · โดยประมาณใส่ ~ นำหน้า
   แก้ข้อความไทยเมื่อไร ต้องแก้อังกฤษช่องถัดไปด้วย · ตรวจข่าวใหม่แล้วให้เปลี่ยน CHECKED
   ========================================================================== */
(function () {
  'use strict';

  const CHECKED = '2027-01-01';
  const EN = !!(window.MDI18N && window.MDI18N.lang === 'en');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pick = (th, en) => (EN ? en : th);
  const NS = 'http://www.w3.org/2000/svg';

  /* ---- กลุ่มสถานะ: แยกด้วยรูปทรงของหมุด ไม่ได้แยกด้วยสีอย่างเดียว ---- */
  const G = {
    mon: { th: 'สมบูรณาญาสิทธิ์', en: 'Ruling monarchy', shape: 'M0,-7.4L7.4,0L0,7.4L-7.4,0Z' },
    theo: { th: 'รัฐศาสนา', en: 'Theocracy', shape: 'M-5.5,-5.5H5.5V5.5H-5.5Z' },
    trans: { th: 'เปลี่ยนผ่าน/สงคราม', en: 'Transition or war', shape: 'M0,-7.2L7.4,5.6H-7.4Z' }
  };

  /* ---- แต่ละตำแหน่งได้มาอย่างไร ---- */
  const HOW = {
    inherit: ['สืบทอด', 'Inherited'],
    appoint: ['แต่งตั้ง', 'Appointed'],
    elect: ['เลือกตั้ง', 'Elected'],
    part: ['เลือกตั้งบางส่วน', 'Partly elected'],
    indirect: ['เลือกทางอ้อม', 'Indirect vote'],
    peers: ['เลือกกันเอง', 'Chosen by peers'],
    force: ['ยึดอำนาจ', 'Took by force'],
    over: ['เลยวาระ', 'Past its term'],
    vacant: ['ว่าง', 'Vacant'],
    halt: ['ระงับ', 'Suspended']
  };

  /* ---- ชนิดของเหตุการณ์ในประวัติการเลือกตั้ง ---- */
  const KIND = {
    plan: ['กำหนดไว้', 'Scheduled'],
    due: ['ครบวาระ', 'Term ends'],
    talk: ['ข้อตกลง', 'Deal'],
    vote: ['ระดับชาติ', 'National'],
    region: ['ระดับภูมิภาค', 'Regional'],
    indirect: ['ทางอ้อม', 'Indirect'],
    local: ['ท้องถิ่น', 'Local'],
    ref: ['ประชามติ', 'Referendum'],
    pope: ['คอนเคลฟ', 'Conclave'],
    void: ['โมฆะ', 'Annulled'],
    off: ['เลื่อน', 'Postponed'],
    stop: ['ยุติ/ระงับ', 'Halted'],
    name: ['แต่งตั้ง', 'Appointed']
  };

  const wiki = t => 'https://en.wikipedia.org/wiki/' + t;

  /* g = กลุ่ม · tag = ป้ายสั้น · why = ทำไมไม่มีแผนที่ผลเลือกตั้ง
     posts = [ตำแหน่ง ไทย, อังกฤษ, วิธีได้มา, อธิบาย ไทย, อังกฤษ]
     hist  = [วันที่, ชนิด, เหตุการณ์ ไทย, อังกฤษ] ใหม่ไปเก่า
     src   = [ชื่อ ไทย, อังกฤษ, ลิงก์] · at = ตำแหน่งหมุด (ใส่เฉพาะเมื่อจุดกลางตกนอกประเทศ)
     nameEn = ชื่ออังกฤษเต็ม (ใส่เฉพาะเมื่อชุดข้อมูลแผนที่ใช้ชื่อย่อ) */
  const C = {
    '682': {
      g: 'mon', tag: ['ไม่มีเลือกตั้งระดับชาติ', 'No national vote'],
      why: ['ประชาชนไม่ได้เลือกผู้นำหรือสภาระดับชาติ จึงไม่มีผลคะแนนรายจังหวัดให้แสดง',
        'Voters do not choose the national leaders or the Shura Council, so there are no results by province to show.'],
      posts: [
        ['กษัตริย์', 'King', 'inherit', 'สืบทอดในราชวงศ์ซะอูด', 'Passes within the House of Saud'],
        ['นายกรัฐมนตรีและคณะรัฐมนตรี', 'Prime minister and cabinet', 'appoint', 'กษัตริย์ทรงแต่งตั้ง นายกฯ คนปัจจุบันคือมกุฎราชกุมาร', 'Named by the king. The current prime minister is the crown prince'],
        ['สภาชูรา 150 คน', 'Shura Council (150)', 'appoint', 'กษัตริย์ทรงแต่งตั้งทั้งหมด วาระ 4 ปี ให้คำปรึกษาเท่านั้น', 'All named by the king for 4 years, in an advisory role'],
        ['สภาเทศบาล', 'Municipal councils', 'part', 'เลือกตั้ง 2 ใน 3 ของที่นั่งในปี 2015 และไม่พบการเลือกตั้งหลังจากนั้น', 'Two-thirds of the seats were elected in 2015. We found no vote since then']
      ],
      hist: [
        ['2015-12-12', 'local', 'เลือกตั้งสภาเทศบาล 284 แห่ง ครั้งแรกที่ผู้หญิงลงคะแนนและลงสมัครได้', 'Vote for 284 municipal councils, the first open to women as voters and candidates'],
        ['2011', 'local', 'เลือกตั้งสภาเทศบาลครึ่งหนึ่งของที่นั่ง เฉพาะผู้ชาย', 'Men only, for half of the municipal council seats'],
        ['2005', 'local', 'เลือกตั้งสภาเทศบาลครึ่งหนึ่งของที่นั่ง เฉพาะผู้ชาย', 'Men only, for half of the municipal council seats']
      ],
      src: [
        ['การเลือกตั้งในซาอุดีอาระเบีย (Wikipedia)', 'Elections in Saudi Arabia (Wikipedia)', wiki('Elections_in_Saudi_Arabia')],
        ['สภาชูราซาอุดีอาระเบีย (Wikipedia)', 'Consultative Assembly of Saudi Arabia (Wikipedia)', wiki('Consultative_Assembly_of_Saudi_Arabia')]
      ]
    },

    '784': {
      g: 'mon', tag: ['เลือกตั้งครึ่งสภา', 'Half elected'],
      why: ['มีเฉพาะผู้ที่รัฐคัดชื่อไว้ที่ลงคะแนนได้ เลือกสมาชิกสภาที่ปรึกษาครึ่งหนึ่ง และไม่มีพรรคการเมือง',
        'Only people on a list drawn up by the state can vote. They choose half of an advisory council, and there are no parties.'],
      posts: [
        ['เจ้าผู้ครองแต่ละเอมิเรต', 'Ruler of each emirate', 'inherit', 'สืบทอดในราชวงศ์ของแต่ละเอมิเรต', 'Passes within each ruling family'],
        ['ประธานาธิบดี', 'President', 'peers', 'เจ้าผู้ครองทั้ง 7 เอมิเรตเลือก ตามธรรมเนียมคือเจ้าผู้ครองอาบูดาบี', 'Chosen by the 7 rulers, by custom the ruler of Abu Dhabi'],
        ['นายกรัฐมนตรีและคณะรัฐมนตรี', 'Prime minister and cabinet', 'appoint', 'ประธานาธิบดีแต่งตั้ง ตามธรรมเนียมนายกฯ คือเจ้าผู้ครองดูไบ', 'Named by the president. By custom the prime minister is the ruler of Dubai'],
        ['สภาแห่งชาติสหพันธรัฐ 40 คน', 'Federal National Council (40)', 'part', 'เลือกตั้ง 20 คน เจ้าผู้ครองแต่งตั้งอีก 20 คน', '20 are elected and the rulers appoint the other 20']
      ],
      hist: [
        ['~2027-10', 'due', 'สภาชุดปัจจุบันครบวาระ 4 ปี', 'The current council reaches the end of its 4-year term'],
        ['2023-10-07', 'vote', 'มีสิทธิเลือกตั้ง 398,879 คน ใช้สิทธิ 44%', '398,879 people could vote. Turnout was 44%'],
        ['2019-10-05', 'vote', 'เพิ่มผู้มีสิทธิเป็น 337,738 คน', 'The list of voters grew to 337,738'],
        ['2006-12-16..20', 'vote', 'เลือกตั้งครั้งแรก มีสิทธิเพียงราว 6,600 คน', 'First election, with only about 6,600 people allowed to vote']
      ],
      src: [
        ['เลือกตั้งสหรัฐอาหรับเอมิเรตส์ 2023 (Wikipedia)', '2023 Emirati parliamentary election (Wikipedia)', wiki('2023_Emirati_parliamentary_election')],
        ['สภาแห่งชาติสหพันธรัฐ (Wikipedia)', 'Federal National Council (Wikipedia)', wiki('Federal_National_Council')],
        ['ประธานาธิบดีสหรัฐอาหรับเอมิเรตส์ (Wikipedia)', 'President of the UAE (Wikipedia)', wiki('President_of_the_United_Arab_Emirates')]
      ]
    },

    '634': {
      g: 'mon', tag: ['แต่งตั้งทั้งสภา', 'All appointed'],
      why: ['เคยเลือกตั้งสภาชูราครั้งเดียวในปี 2021 แล้วประชามติปี 2024 ให้กลับไปแต่งตั้งทั้งสภา',
        'The Shura Council was elected only once, in 2021. A 2024 referendum made all its members appointed again.'],
      posts: [
        ['เอมีร์', 'Emir', 'inherit', 'สืบทอดในราชวงศ์อัล ธานี', 'Passes within the House of Al Thani'],
        ['นายกรัฐมนตรีและคณะรัฐมนตรี', 'Prime minister and cabinet', 'appoint', 'เอมีร์ทรงแต่งตั้ง', 'Named by the emir'],
        ['สภาชูรา', 'Shura Council', 'appoint', 'เอมีร์ทรงแต่งตั้งทั้งหมดตั้งแต่แก้รัฐธรรมนูญปี 2024', 'All named by the emir since the 2024 constitutional change'],
        ['สภาเทศบาลกลาง 29 คน', 'Central Municipal Council (29)', 'elect', 'ประชาชนเลือกตั้งแต่ปี 1999 ให้คำปรึกษาเรื่องท้องถิ่น', 'Elected since 1999, advises on local matters']
      ],
      hist: [
        ['2024-11-05', 'ref', 'เห็นชอบแก้รัฐธรรมนูญ 90.6% ใช้สิทธิ 84% ยกเลิกการเลือกตั้งสภาชูรา', '90.6% backed the change that ended Shura Council elections. Turnout was 84%'],
        ['2023-06-22', 'local', 'เลือกตั้งสภาเทศบาลกลางครั้งล่าสุด', 'Most recent Central Municipal Council election'],
        ['2021-10-02', 'vote', 'เลือกตั้งสภาชูราครั้งเดียวที่เคยมี 30 จาก 45 ที่นั่ง', 'The only Shura Council election so far, for 30 of 45 seats'],
        ['1999', 'local', 'เลือกตั้งสภาเทศบาลกลางครั้งแรก', 'First Central Municipal Council election']
      ],
      src: [
        ['ประชามติกาตาร์ 2024 (Wikipedia)', '2024 Qatari constitutional referendum (Wikipedia)', wiki('2024_Qatari_constitutional_referendum')],
        ['เลือกตั้งกาตาร์ 2021 (Wikipedia)', '2021 Qatari general election (Wikipedia)', wiki('2021_Qatari_general_election')],
        ['ผลเลือกตั้งสภาเทศบาลกลาง 2023 (สำนักข่าวกาตาร์)', '2023 municipal council winners (Qatar News Agency)', 'https://www.qna.org.qa/en/News-Area/News/2023-06/22/0068-7th-cmc-elections-winners-announced'],
        ['การเมืองกาตาร์ (Wikipedia)', 'Politics of Qatar (Wikipedia)', wiki('Politics_of_Qatar')]
      ]
    },

    '096': {
      g: 'mon', tag: ['แต่งตั้งทั้งสภา', 'All appointed'],
      why: ['ไม่มีการเลือกตั้งมาตั้งแต่ปี 1965 สมาชิกสภามาจากการแต่งตั้งทั้งหมด',
        'There has been no election since 1965. Every member of the council is appointed.'],
      posts: [
        ['สุลต่าน', 'Sultan', 'inherit', 'สืบทอดในราชวงศ์โบลเกียห์ และทรงเป็นนายกรัฐมนตรีด้วย', 'Passes within the House of Bolkiah. The sultan is also prime minister'],
        ['คณะรัฐมนตรี', 'Cabinet', 'appoint', 'สุลต่านทรงแต่งตั้ง', 'Named by the sultan'],
        ['สภานิติบัญญัติ', 'Legislative Council', 'appoint', 'สุลต่านทรงแต่งตั้งทั้งหมด', 'All named by the sultan']
      ],
      hist: [
        ['2004-09-25', 'name', 'เปิดสภาอีกครั้ง แต่ใช้การแต่งตั้งแทนการเลือกตั้ง', 'The council reopened with appointed members instead of elected ones'],
        ['1965-03-20', 'vote', 'เลือกตั้งครั้งสุดท้าย 10 ที่นั่ง ผู้สมัคร 36 คน ใช้สิทธิราว 80%', 'Last election, with 36 candidates for 10 seats. Turnout was about 80%'],
        ['1962', 'vote', 'พรรคประชาชนบรูไนชนะทุกที่นั่งที่แข่งขัน ก่อนเกิดกบฏในเดือน ธ.ค.', 'The Brunei People\'s Party won every contested seat, before the revolt in December']
      ],
      src: [
        ['เลือกตั้งบรูไน 1965 (Wikipedia)', '1965 Bruneian general election (Wikipedia)', wiki('1965_Bruneian_general_election')],
        ['สภานิติบัญญัติบรูไน (Wikipedia)', 'Legislative Council of Brunei (Wikipedia)', wiki('Legislative_Council_of_Brunei')]
      ]
    },

    '048': {
      g: 'mon', tag: ['เลื่อนเลือกตั้ง', 'Vote postponed'],
      why: ['เลือกตั้งสภาล่างได้ แต่สมาชิกกลุ่มฝ่ายค้านเดิมลงสมัครไม่ได้ และการเลือกตั้งที่ควรจัดปลายปี 2026 เลื่อนไปราวปลายปี 2027',
        'The lower house is elected, but members of former opposition groups cannot run. The vote due in late 2026 has moved to late 2027.'],
      posts: [
        ['กษัตริย์', 'King', 'inherit', 'สืบทอดในราชวงศ์อัล เคาะลีฟะฮ์', 'Passes within the House of Al Khalifa'],
        ['นายกรัฐมนตรีและคณะรัฐมนตรี', 'Prime minister and cabinet', 'appoint', 'กษัตริย์ทรงแต่งตั้ง นายกฯ คนปัจจุบันคือมกุฎราชกุมาร', 'Named by the king. The current prime minister is the crown prince'],
        ['สภาผู้แทนราษฎร 40 คน', 'Council of Representatives (40)', 'elect', 'ประชาชนเลือกเขตละ 1 คน', 'One member elected per district'],
        ['สภาชูรา 40 คน', 'Shura Council (40)', 'appoint', 'กษัตริย์ทรงแต่งตั้งทั้งหมด', 'All named by the king']
      ],
      hist: [
        ['2027-late', 'plan', 'เลือกตั้งรอบใหม่ หลังกษัตริย์ทรงขยายวาระสภา 1 ปีด้วยพระราชโองการ 29 เม.ย. 2026', 'Next election, after a royal order of 29 Apr 2026 extended the term by a year'],
        ['2022-11-12,19', 'vote', '40 ที่นั่ง ผู้สมัคร 330 คน มีสิทธิเลือกตั้ง 344,713 คน', '330 candidates for 40 seats, with 344,713 eligible voters'],
        ['2002-10-24,31', 'vote', 'ครั้งแรกที่ผู้หญิงมีสิทธิ ใช้สิทธิ 53.2% อัล-เวฟากและกลุ่มอื่นคว่ำบาตร', 'First vote open to women. Turnout was 53.2%, and al-Wefaq and others boycotted it'],
        ['1973-12-12', 'vote', 'เลือกตั้งสภาครั้งแรก 30 จาก 44 ที่นั่ง เฉพาะผู้ชาย สภาถูกยุบในปี 1975', 'First election, men only, for 30 of 44 seats. The assembly was dissolved in 1975']
      ],
      src: [
        ['พระราชโองการขยายวาระสภา (News of Bahrain)', 'Royal order extending the term (News of Bahrain)', 'https://www.newsofbahrain.com/bahrain/131686.html'],
        ['ติดตามประชาธิปไตยบาห์เรน เม.ย. 2026 (International IDEA)', 'Bahrain, April 2026 (International IDEA)', 'https://www.idea.int/democracytracker/report/bahrain/april-2026'],
        ['กำหนดเลือกตั้งบาห์เรน (ElectionGuide)', 'Bahrain election date (ElectionGuide)', 'https://www.electionguide.org/elections/id/5100/'],
        ['เลือกตั้งบาห์เรน 2022 (Wikipedia)', '2022 Bahraini general election (Wikipedia)', wiki('2022_Bahraini_general_election')],
        ['เลือกตั้งบาห์เรน 2002 (Wikipedia)', '2002 Bahraini general election (Wikipedia)', wiki('2002_Bahraini_general_election')],
        ['สภาแห่งชาติบาห์เรน (Wikipedia)', 'National Assembly of Bahrain (Wikipedia)', wiki('National_Assembly_(Bahrain)')]
      ]
    },

    '414': {
      g: 'mon', tag: ['ระงับสภา', 'Parliament suspended'],
      why: ['สภาถูกยุบและระงับตั้งแต่ พ.ค. 2024 เป็นเวลาไม่เกิน 4 ปี ก่อนหน้านี้เคยถูกระงับมาแล้วสองช่วง คือ 1976–1981 และ 1986–1991',
        'Parliament was dissolved and suspended in May 2024 for up to 4 years. It had been suspended twice before, in 1976–1981 and 1986–1991.'],
      posts: [
        ['เอมีร์', 'Emir', 'inherit', 'สืบทอดในราชวงศ์อัล-ซาบาห์', 'Passes within the House of Al-Sabah'],
        ['นายกรัฐมนตรีและคณะรัฐมนตรี', 'Prime minister and cabinet', 'appoint', 'เอมีร์ทรงแต่งตั้ง', 'Named by the emir'],
        ['สมัชชาแห่งชาติ 50 คน', 'National Assembly (50)', 'halt', 'เคยมาจากการเลือกตั้ง ตอนนี้เอมีร์และคณะรัฐมนตรีใช้อำนาจแทน', 'Used to be elected. The emir and the cabinet now use its powers']
      ],
      hist: [
        ['2024-05-10', 'stop', 'เอมีร์ทรงยุบสภาและระงับไว้ไม่เกิน 4 ปี', 'The emir dissolved parliament and suspended it for up to 4 years'],
        ['2024-04-04', 'vote', 'เลือกตั้งครั้งล่าสุด สภาถูกยุบใน 36 วันต่อมา', 'Most recent election. The assembly was dissolved 36 days later'],
        ['2023-06-06', 'vote', 'เลือกตั้งใหม่หลังผลปี 2022 เป็นโมฆะ', 'New election after the 2022 result was annulled'],
        ['2022-09-29', 'void', 'ศาลสั่งให้ผลเป็นโมฆะเมื่อ 19 มี.ค. 2023', 'A court annulled the result on 19 Mar 2023'],
        ['2009', 'vote', 'ผู้หญิงได้รับเลือกครั้งแรก 4 คน หลังได้สิทธิเลือกตั้งในปี 2005', 'The first 4 women were elected, after women gained the vote in 2005'],
        ['1963-01-23', 'vote', 'เลือกสมัชชาแห่งชาติครั้งแรก ผู้สมัคร 205 คน ใช้สิทธิ 85%', 'First National Assembly election, with 205 candidates and 85% turnout']
      ],
      src: [
        ['ติดตามประชาธิปไตยคูเวต พ.ค. 2024 (International IDEA)', 'Kuwait, May 2024 (International IDEA)', 'https://www.idea.int/democracytracker/report/kuwait/may-2024'],
        ['การระงับสภาคูเวต (Carnegie)', 'Kuwait\'s parliament suspension (Carnegie)', 'https://carnegieendowment.org/research/2025/03/kuwaits-parliament-suspension-emir-democracy'],
        ['สมัชชาแห่งชาติคูเวต (Wikipedia)', 'National Assembly of Kuwait (Wikipedia)', wiki('National_Assembly_(Kuwait)')],
        ['เลือกตั้งคูเวต 2022 (Wikipedia)', '2022 Kuwaiti general election (Wikipedia)', wiki('2022_Kuwaiti_general_election')]
      ]
    },

    '512': {
      g: 'mon', tag: ['เลือกตั้งไม่มีพรรค', 'No-party vote'],
      why: ['ประชาชนเลือกสภาชูราได้ทั้งหมด แต่ไม่มีพรรคการเมือง และอำนาจตัดสินใจสุดท้ายอยู่ที่สุลต่าน',
        'Voters elect the whole Shura Council, but there are no parties and the sultan has the final say.'],
      posts: [
        ['สุลต่าน', 'Sultan', 'inherit', 'สืบทอดในราชวงศ์อัล ซะอีด และทรงเป็นหัวหน้ารัฐบาล', 'Passes within the House of Al Said. The sultan also heads the government'],
        ['คณะรัฐมนตรี', 'Cabinet', 'appoint', 'สุลต่านทรงแต่งตั้ง', 'Named by the sultan'],
        ['สภาชูรา 90 คน', 'Shura Council (90)', 'elect', 'ประชาชนเลือกทั้งหมด รอบหน้าเพิ่มที่นั่งผู้หญิงอีก 11 ที่นั่ง', 'Fully elected. The next council adds 11 seats for women'],
        ['สภาแห่งรัฐ', 'State Council', 'appoint', 'สุลต่านทรงแต่งตั้งทั้งหมด', 'All named by the sultan']
      ],
      hist: [
        ['~2027-10', 'due', 'สภาชูราครบวาระ 4 ปี', 'The Shura Council reaches the end of its 4-year term'],
        ['2026-12-27', 'local', 'เลือกตั้งสภาเทศบาล ใช้สิทธิราว 52–53% (ตัวเลขเบื้องต้น)', 'Municipal council elections. Turnout was about 52–53% (early figures)'],
        ['2023-10-29', 'vote', '90 ที่นั่ง ผู้สมัคร 843 คน เป็นผู้หญิง 32 คนแต่ไม่มีใครได้รับเลือก ใช้สิทธิ 66%', '843 candidates for 90 seats. None of the 32 women won. Turnout was 66%'],
        ['2003-10-04', 'vote', 'ครั้งแรกที่ผู้ใหญ่ทุกคนมีสิทธิเลือกตั้ง (83 ที่นั่ง)', 'First vote open to all adult citizens (83 seats)']
      ],
      src: [
        ['เพิ่มที่นั่งผู้หญิงในสภาชูรา (The National)', 'Extra Shura seats for women (The National)', 'https://www.thenationalnews.com/news/gulf/2026/06/16/omans-sultan-haitham-allocates-11-additional-shura-council-seats-for-women/'],
        ['เลือกตั้งสภาเทศบาล 27 ธ.ค. 2026 (Oman Observer)', 'Municipal elections, 27 Dec 2026 (Oman Observer)', 'https://www.omanobserver.om/article/1201718/oman/community/voting-concludes-inside-oman-in-fourth-term-municipal-councils-elections'],
        ['เลือกตั้งโอมาน 2023 (Wikipedia)', '2023 Omani general election (Wikipedia)', wiki('2023_Omani_general_election')],
        ['เลือกตั้งโอมาน 2003 (Wikipedia)', '2003 Omani general election (Wikipedia)', wiki('2003_Omani_general_election')]
      ]
    },

    '748': {
      g: 'mon', tag: ['เลือกตั้งไม่มีพรรค', 'No-party vote'], nameEn: 'Eswatini',
      why: ['เลือก ส.ส. รายเขตได้ แต่ผู้สมัครทุกคนต้องลงในนามตัวเอง พรรคการเมืองลงแข่งไม่ได้ตั้งแต่ปี 1973',
        'Voters elect local MPs, but every candidate runs as an individual. Parties have been barred from contesting since 1973.'],
      posts: [
        ['กษัตริย์', 'King', 'inherit', 'สืบทอดในราชวงศ์ดลามีนี', 'Passes within the House of Dlamini'],
        ['นายกรัฐมนตรีและคณะรัฐมนตรี', 'Prime minister and cabinet', 'appoint', 'กษัตริย์ทรงแต่งตั้ง', 'Named by the king'],
        ['สภาผู้แทนราษฎร', 'House of Assembly', 'part', 'เลือกตั้ง 59 คน กษัตริย์ทรงแต่งตั้งเพิ่มได้ไม่เกิน 10 คน', '59 are elected and the king can appoint up to 10 more'],
        ['วุฒิสภา 30 คน', 'Senate (30)', 'appoint', 'กษัตริย์ทรงแต่งตั้ง 20 คน สภาผู้แทนฯ เลือก 10 คน', 'The king names 20 and the House of Assembly picks 10']
      ],
      hist: [
        ['~2028-10', 'due', 'สภาครบวาระ 5 ปี', 'Parliament reaches the end of its 5-year term'],
        ['2023-09-29', 'vote', 'เลือก 59 ที่นั่ง หลังคัดผู้สมัครรอบแรกใน 385 ชุมชน', '59 seats, after a first round of selection in 385 chiefdoms'],
        ['1978-10-27', 'indirect', 'ใช้ระบบเลือกตั้งแบบไม่มีพรรค (Tinkhundla) ครั้งแรก', 'First vote under the no-party Tinkhundla system'],
        ['1973-04-12', 'stop', 'กษัตริย์ทรงระงับรัฐธรรมนูญและห้ามพรรคการเมือง', 'The king suspended the constitution and banned parties'],
        ['1972-05-16..17', 'vote', 'เลือกตั้งแบบมีพรรคครั้งสุดท้าย พรรค INM ฝ่ายกษัตริย์ได้ 21 จาก 24 ที่นั่ง', 'Last election with parties. The royalist INM won 21 of 24 seats']
      ],
      src: [
        ['เลือกตั้งเอสวาตินี 2023 (Wikipedia)', '2023 Eswatini general election (Wikipedia)', wiki('2023_Swazi_general_election')],
        ['เลือกตั้งสวาซิแลนด์ 1978 (Wikipedia)', '1978 Swazi general election (Wikipedia)', wiki('1978_Swazi_general_election')],
        ['เลือกตั้งสวาซิแลนด์ 1972 (Wikipedia)', '1972 Swazi general election (Wikipedia)', wiki('1972_Swazi_general_election')]
      ]
    },

    '004': {
      g: 'theo', tag: ['ไม่มีเลือกตั้ง', 'No elections'],
      why: ['ตาลีบันไม่จัดการเลือกตั้งเลยตั้งแต่ยึดอำนาจในเดือน ส.ค. 2021',
        'The Taliban have held no elections since they took power in August 2021.'],
      posts: [
        ['ผู้นำสูงสุด', 'Supreme leader', 'force', 'ผู้นำของตาลีบัน ขึ้นปกครองประเทศหลังยึดอำนาจ ส.ค. 2021', 'The Taliban\'s leader, in charge since they took power in Aug 2021'],
        ['นายกรัฐมนตรีและคณะรัฐมนตรี', 'Prime minister and cabinet', 'appoint', 'ผู้นำสูงสุดแต่งตั้ง', 'Named by the supreme leader'],
        ['รัฐสภา', 'Parliament', 'vacant', 'ไม่มีรัฐสภาตั้งแต่ ส.ค. 2021', 'No parliament since Aug 2021']
      ],
      hist: [
        ['2021-08', 'stop', 'ตาลีบันยึดอำนาจ การเลือกตั้งสิ้นสุดลง', 'The Taliban took power and elections ended'],
        ['2019-09-28', 'vote', 'เลือกประธานาธิบดีครั้งสุดท้าย อัชราฟ กานี ได้ 50.64% ใช้สิทธิไม่ถึง 20%', 'Last presidential election. Ashraf Ghani won 50.64%, with turnout below 20%'],
        ['2018-10-20', 'vote', 'เลือกตั้งสภาครั้งสุดท้าย', 'Last parliamentary election'],
        ['2004-10-09', 'vote', 'เลือกประธานาธิบดีโดยตรงครั้งแรก ฮามิด คาร์ไซ ได้ 55%', 'First direct presidential election. Hamid Karzai won 55%']
      ],
      src: [
        ['การเลือกตั้งในอัฟกานิสถาน (Wikipedia)', 'Elections in Afghanistan (Wikipedia)', wiki('Elections_in_Afghanistan')],
        ['เลือกตั้งอัฟกานิสถาน 2019 (Wikipedia)', '2019 Afghan presidential election (Wikipedia)', wiki('2019_Afghan_presidential_election')],
        ['รัสเซียรับรองรัฐบาลตาลีบัน (ABC News)', 'Russia recognises the Taliban government (ABC News)', 'https://www.abc.net.au/news/2025-07-05/russia-becomes-first-country-to-recognise-taliban-government/105497384']
      ]
    },

    '336': {
      g: 'theo', tag: ['พระคาร์ดินัลเลือก', 'Chosen by cardinals'],
      why: ['ไม่มีการเลือกตั้งของประชาชน ผู้เลือกประมุขคือพระคาร์ดินัลอายุต่ำกว่า 80 ปี',
        'There is no public vote. Cardinals under the age of 80 choose the head of state.'],
      posts: [
        ['พระสันตะปาปา', 'Pope', 'peers', 'พระคาร์ดินัลลงคะแนนในคอนเคลฟ ต้องได้เสียง 2 ใน 3 ดำรงตำแหน่งตลอดชีพ', 'Cardinals vote in a conclave. The winner needs two-thirds and serves for life'],
        ['ประธานเขตผู้ว่าการ', 'President of the Governorate', 'appoint', 'พระสันตะปาปาทรงแต่งตั้ง ดูแลการบริหารนครรัฐ', 'Named by the pope to run the city-state'],
        ['คณะกรรมาธิการสันตะสำนัก 7 คน', 'Pontifical Commission (7)', 'appoint', 'พระสันตะปาปาทรงแต่งตั้ง ทำหน้าที่ออกกฎหมาย', 'Named by the pope to make laws']
      ],
      hist: [
        ['2025-05-07..08', 'pope', 'พระคาร์ดินัล 133 องค์ ลงคะแนนรอบที่ 4 ได้พระสันตะปาปาเลโอที่ 14', '133 cardinals elected Pope Leo XIV on the 4th ballot'],
        ['2013-03-12..13', 'pope', 'พระคาร์ดินัล 115 องค์ ลงคะแนนรอบที่ 5 ได้พระสันตะปาปาฟรานซิส', '115 cardinals elected Pope Francis on the 5th ballot']
      ],
      src: [
        ['คอนเคลฟ 2025 (Wikipedia)', '2025 conclave (Wikipedia)', wiki('2025_conclave')],
        ['คอนเคลฟ 2013 (Wikipedia)', '2013 conclave (Wikipedia)', wiki('2013_conclave')],
        ['คณะกรรมาธิการสันตะสำนัก (Wikipedia)', 'Pontifical Commission (Wikipedia)', wiki('Pontifical_Commission_for_Vatican_City_State')]
      ]
    },

    '434': {
      g: 'trans', tag: ['ยังไม่มีวันเลือกตั้ง', 'No election date'],
      why: ['ประเทศแบ่งเป็นสองฝ่ายและยังตกลงเรื่องการเลือกตั้งไม่ได้ สภาที่ยังทำงานอยู่เลือกตั้งมาตั้งแต่ปี 2014',
        'Two rival sides still cannot agree on how to hold elections. The sitting parliament was elected in 2014.'],
      posts: [
        ['สภาประธานาธิบดี', 'Presidential Council', 'indirect', 'เวทีเจรจาที่ UN จัดเลือกในปี 2021 ให้ทำหน้าที่ชั่วคราว', 'Picked by UN-led talks in 2021 as an interim body'],
        ['รัฐบาลในตริโปลี (GNU)', 'Government in Tripoli (GNU)', 'indirect', 'มาจากเวทีเจรจาเดียวกัน และยังอยู่ในตำแหน่ง', 'Came out of the same talks and is still in office'],
        ['รัฐบาลฝั่งตะวันออก (GNS)', 'Government in the east (GNS)', 'appoint', 'สภาผู้แทนฯ ตั้งขึ้น มีกองกำลัง LNA หนุนหลัง', 'Named by the House of Representatives and backed by the LNA forces'],
        ['สภาผู้แทนราษฎร', 'House of Representatives', 'over', 'เลือกตั้งปี 2014 และไม่มีการเลือกใหม่', 'Elected in 2014, with no new election since']
      ],
      hist: [
        ['2026-08-30', 'talk', 'ข้อตกลง 4+4 ให้จัดเลือกตั้งภายใน 24 เดือน สภาผู้แทนฯ รับแล้ว แต่สภาสูงแห่งรัฐลงมติไม่รับ', 'The 4+4 deal calls for a vote within 24 months. The House approved it, but the High Council of State voted against it'],
        ['2021-12-24', 'off', 'การเลือกประธานาธิบดีและสภาถูกเลื่อนก่อนถึงวันลงคะแนน', 'The presidential and parliamentary vote was called off before polling day'],
        ['2014-06-25', 'vote', 'เลือกสภาผู้แทนฯ ใช้สิทธิราว 18%', 'House of Representatives election. Turnout was about 18%'],
        ['2012-07-07', 'vote', 'เลือกตั้งครั้งแรกหลังยุคกัดดาฟี ใช้สิทธิราว 60%', 'First election after Gaddafi. Turnout was about 60%']
      ],
      src: [
        ['ข้อตกลง 4+4 ของลิเบีย (Stimson Center)', 'Libya\'s 4+4 accord (Stimson Center)', 'https://www.stimson.org/2026/built-to-fail-libyas-self-defeating-44-accord/'],
        ['ความคืบหน้าข้อตกลง 4+4 (Libyan Express)', '4+4 committee update (Libyan Express)', 'https://www.libyanexpress.com/44-committee-renews-election-pledge-as-approval-remains-contested/'],
        ['การเลือกตั้งในลิเบีย (Wikipedia)', 'Elections in Libya (Wikipedia)', wiki('Elections_in_Libya')],
        ['เลือกตั้งลิเบีย 2014 (Wikipedia)', '2014 Libyan parliamentary election (Wikipedia)', wiki('2014_Libyan_parliamentary_election')]
      ]
    },

    '706': {
      g: 'trans', tag: ['กำหนด เม.ย.–พ.ค. 2027', 'Due Apr–May 2027'],
      why: ['ที่ผ่านมาตัวแทนตระกูลเลือกสภา แล้วสภาเลือกประธานาธิบดี ปี 2027 กำหนดให้ประชาชนเลือกผู้นำระดับชาติเองเป็นครั้งแรกตั้งแต่ปี 1969',
        'Clan delegates have picked parliament, which then picked the president. In 2027 voters are due to elect national leaders directly for the first time since 1969.'],
      posts: [
        ['ประธานาธิบดี', 'President', 'indirect', 'สภาเลือกในปี 2022 มีข้อพิพาทว่าหมดวาระแล้วหรือยัง', 'Chosen by parliament in 2022. Whether his term has ended is disputed'],
        ['นายกรัฐมนตรี', 'Prime minister', 'appoint', 'ประธานาธิบดีแต่งตั้งและสภารับรอง', 'Named by the president and approved by parliament'],
        ['สภาประชาชน 275 · วุฒิสภา 54', 'House of the People (275) · Upper House (54)', 'indirect', 'ตัวแทนตระกูลและรัฐสมาชิกเลือก', 'Chosen by clan delegates and the member states']
      ],
      hist: [
        ['2027-05-15', 'plan', 'ประชาชนเลือกประธานาธิบดีโดยตรง', 'Direct presidential election'],
        ['2027-04-15', 'plan', 'ประชาชนเลือกสภาโดยตรง', 'Direct parliamentary election'],
        ['2025-12-25', 'local', 'ชาวโมกาดิชูเลือกสภาเขต 390 ที่นั่งด้วยตัวเอง ฝ่ายค้านไม่ยอมรับ', 'Mogadishu voters directly elected 390 district seats. The opposition rejected the vote'],
        ['2022-05-15', 'indirect', 'สภาเลือกฮัสซัน ชีค โมฮามุด เป็นประธานาธิบดี', 'Parliament elected Hassan Sheikh Mohamud president'],
        ['2017-02-08', 'indirect', 'สภาเลือกประธานาธิบดี', 'Parliament elected the president'],
        ['1969-03-26', 'vote', 'เลือกตั้งระดับชาติครั้งล่าสุดที่ประชาชนลงคะแนนเอง ก่อนรัฐประหาร 21 ต.ค. 1969', 'The last national election by direct vote, before the coup of 21 Oct 1969']
      ],
      src: [
        ['ศาลสูงสุดกลับคำตัดสินเรื่องวาระประธานาธิบดี (Somalia Today)', 'Supreme Court overturns ruling on the term (Somalia Today)', 'https://somaliatoday.com/politics/somalias-supreme-court-overturns-ruling-on-presidents-term-2026-12-22/'],
        ['กำหนดเลือกตั้งประธานาธิบดี พ.ค. 2027 (TimesLIVE)', 'Presidential election set for May 2027 (TimesLIVE)', 'https://www.timeslive.co.za/news/africa/2026-10-16-somalia-says-it-will-hold-a-presidential-election-in-may-2027/'],
        ['เลือกตั้งท้องถิ่นโมกาดิชู (NBC News)', 'Mogadishu local election (NBC News)', 'https://www.nbcnews.com/world/africa/somalia-vote-first-local-election-decades-rcna250915'],
        ['การเลือกตั้งในโซมาเลีย (Wikipedia)', 'Elections in Somalia (Wikipedia)', wiki('Elections_in_Somalia')]
      ]
    },

    '728': {
      g: 'trans', tag: ['กำหนด 11 ก.พ. 2027', 'Due 11 Feb 2027'], nameEn: 'South Sudan',
      why: ['ยังไม่เคยเลือกตั้งทั่วไปเลยตั้งแต่เป็นเอกราชในปี 2011 ครั้งแรกกำหนดไว้ 11 ก.พ. 2027 แต่ยังต้องรอคำตัดสินศาล',
        'There has been no general election since independence in 2011. The first is set for 11 Feb 2027, pending a court ruling.'],
      posts: [
        ['ประธานาธิบดี', 'President', 'over', 'ซัลวา กีร์ ชนะเลือกตั้งปี 2010 ก่อนเป็นเอกราช แล้วขยายวาระเรื่อยมา', 'Salva Kiir won in 2010, before independence. His term has been extended ever since'],
        ['คณะรัฐมนตรีรักษาการ', 'Caretaker cabinet', 'appoint', 'ประธานาธิบดีตั้งเองหลังยุบรัฐบาลเอกภาพ', 'Named by the president after the unity government was dissolved'],
        ['รัฐสภา', 'Parliament', 'vacant', 'ถูกยุบเมื่อ 22 ก.ย. 2026', 'Dissolved on 22 Sep 2026']
      ],
      hist: [
        ['2027-02-11', 'plan', 'เลือกตั้งทั่วไปครั้งแรก เลื่อนจาก 22 ธ.ค. 2026 ศาลสูงสุดนัดตัดสินเรื่องการเลื่อน 12 ม.ค. 2027', 'First general election, moved from 22 Dec 2026. The Supreme Court rules on the delay on 12 Jan 2027'],
        ['2011-01-09..15', 'ref', 'ประชามติแยกประเทศ เห็นชอบ 98.83%', 'Independence referendum, with 98.83% in favour'],
        ['2010-04', 'region', 'เลือกประธานาธิบดีเขตซูดานใต้ก่อนเป็นเอกราช ซัลวา กีร์ ได้ราว 93%', 'Regional presidential vote before independence. Salva Kiir won about 93%']
      ],
      src: [
        ['กีร์ยุบรัฐบาล ตั้งคณะรักษาการ (Radio Tamazuj)', 'Kiir dissolves government (Radio Tamazuj)', 'https://www.radiotamazuj.org/en/news/article/kiir-dissolves-government-appoints-caretaker-administration'],
        ['วันนัดตัดสินเรื่องเลื่อนเลือกตั้ง (Radio Tamazuj)', 'Court date for the postponement ruling (Radio Tamazuj)', 'https://www.radiotamazuj.org/en/news/article/supreme-court-sets-date-for-election-postponement-ruling'],
        ['นับถอยหลังสู่ 11 ก.พ. (CIR)', 'Countdown to 11 February (CIR)', 'https://www.info-res.org/south-sudan/reports/countdown-to-11-february-the-state-of-south-sudans-electoral-field/'],
        ['ประชามติเอกราช 2011 (Wikipedia)', '2011 independence referendum (Wikipedia)', wiki('2011_South_Sudanese_independence_referendum')],
        ['เลือกตั้งซูดาน 2010 (Wikipedia)', '2010 Sudanese general election (Wikipedia)', wiki('2010_Sudanese_general_election')]
      ]
    },

    '332': {
      g: 'trans', tag: ['กำหนด 18 ก.ค. 2027', 'Due 18 Jul 2027'], at: [-15007, 123],
      why: ['ไม่มีผู้ดำรงตำแหน่งระดับชาติที่มาจากการเลือกตั้งเหลืออยู่ การเลือกตั้งรอบใหม่กำหนดไว้ 18 ก.ค. 2027',
        'No elected national officials are left in office. New elections are set for 18 Jul 2027.'],
      posts: [
        ['ประธานาธิบดี', 'President', 'vacant', 'ว่างตั้งแต่ประธานาธิบดีมออิสถูกลอบสังหารเมื่อ 7 ก.ค. 2021', 'Vacant since President Moïse was assassinated on 7 Jul 2021'],
        ['นายกรัฐมนตรีรักษาการ', 'Acting prime minister', 'appoint', 'ใช้อำนาจบริหารคนเดียวตั้งแต่สภาเปลี่ยนผ่านหมดวาระ 7 ก.พ. 2026', 'Sole executive since the transitional council ended on 7 Feb 2026'],
        ['สภาผู้แทนฯ และวุฒิสภา', 'Chamber of Deputies and Senate', 'vacant', 'ไม่มีสมาชิกเหลืออยู่ตั้งแต่ ม.ค. 2023', 'No members left since Jan 2023']
      ],
      hist: [
        ['2027-10-04', 'plan', 'เลือกตั้งรอบสอง พร้อมเลือกตั้งท้องถิ่น', 'Second round, together with local elections'],
        ['2027-07-18', 'plan', 'รอบแรกของประธานาธิบดีและสภา เลื่อนจาก 13 ธ.ค. 2026 มีชื่อผู้สมัครประธานาธิบดีเบื้องต้น 19 คน', 'First round for president and parliament, moved from 13 Dec 2026. The preliminary list for president has 19 names'],
        ['2016-11-20', 'vote', 'ฌอเวอแนล มออิส ชนะเลือกตั้งประธานาธิบดี ใช้สิทธิ 21%', 'Jovenel Moïse won the presidential election. Turnout was 21%'],
        ['2015', 'vote', 'เลือกตั้ง 9 ส.ค. และ 25 ต.ค. มีข้อกล่าวหาทุจริตและเลื่อนหลายครั้ง', 'Votes on 9 Aug and 25 Oct were hit by fraud claims and repeated delays']
      ],
      src: [
        ['เฮติเลื่อนเลือกตั้งเป็น ก.ค. 2027 (Reuters/The Star)', 'Haiti moves election to July 2027 (Reuters/The Star)', 'https://www.thestar.com.my/news/world/2026/10/29/haiti-postpones-first-presidential-election-in-a-decade-to-july-2027'],
        ['รายชื่อผู้สมัครเบื้องต้น (The Haitian Times)', 'Preliminary candidate list (The Haitian Times)', 'https://haitiantimes.com/2026/12/27/haiti-14-presidential-candidates-excluded-presidential-race/'],
        ['การเลือกตั้งในเฮติ (Wikipedia)', 'Elections in Haiti (Wikipedia)', wiki('Elections_in_Haiti')]
      ]
    },

    '760': {
      g: 'trans', tag: ['เลือกทางอ้อม', 'Indirect vote'],
      why: ['สภาชุดปัจจุบันมาจากคณะผู้เลือกตั้งและการแต่งตั้ง ประชาชนยังไม่ได้ลงคะแนนเองหลังยุคอัสซาด',
        'The current parliament comes from electoral colleges and appointments. The public has not yet voted directly since Assad fell.'],
      posts: [
        ['ประธานาธิบดีช่วงเปลี่ยนผ่าน', 'Interim president', 'force', 'นำฝ่ายที่โค่นรัฐบาลอัสซาดในเดือน ธ.ค. 2024', 'Led the forces that toppled the Assad government in Dec 2024'],
        ['คณะรัฐมนตรี', 'Cabinet', 'appoint', 'ประธานาธิบดีแต่งตั้ง ไม่มีตำแหน่งนายกรัฐมนตรี', 'Named by the president. There is no prime minister'],
        ['สภาประชาชน 210 คน', 'People\'s Assembly (210)', 'indirect', 'คณะผู้เลือกตั้งเลือก 140 คน ประธานาธิบดีแต่งตั้ง 70 คน วาระ 30 เดือน', 'Electoral colleges pick 140 and the president names 70, for a 30-month term']
      ],
      hist: [
        ['2026-05-24', 'indirect', 'เลือกเพิ่มจนได้ 137 จาก 140 ที่นั่ง ยังว่าง 3 ที่นั่งในซูเวดา', 'Later rounds brought the total to 137 of 140 seats. Three Suwayda seats are still empty'],
        ['2025-10-05', 'indirect', 'คณะผู้เลือกตั้งเลือกสมาชิกรอบแรก 119 คน', 'Electoral colleges picked the first 119 members'],
        ['2024-07-15', 'vote', 'เลือกตั้งสภาครั้งสุดท้ายในยุคอัสซาด', 'Last parliamentary election under Assad'],
        ['2021-05-26', 'vote', 'เลือกประธานาธิบดีครั้งสุดท้ายในยุคอัสซาด', 'Last presidential election under Assad']
      ],
      src: [
        ['เลือกตั้งสภาซีเรีย 2025 (Wikipedia)', '2025 Syrian parliamentary election (Wikipedia)', wiki('2025_Syrian_parliamentary_election')],
        ['สภาประชาชนซีเรีย (Wikipedia)', 'People\'s Assembly of Syria (Wikipedia)', wiki('People%27s_Assembly_of_Syria')],
        ['การเลือกตั้งในซีเรีย (Wikipedia)', 'Elections in Syria (Wikipedia)', wiki('Elections_in_Syria')]
      ]
    },

    '887': {
      g: 'trans', tag: ['ยังไม่มีวันเลือกตั้ง', 'No election date'],
      why: ['สงครามแบ่งประเทศเป็นสองฝ่าย และไม่มีการเลือกตั้งระดับชาติมาตั้งแต่ปี 2012',
        'War has split the country in two, and there has been no national election since 2012.'],
      posts: [
        ['สภาผู้นำประธานาธิบดี', 'Presidential Leadership Council', 'appoint', 'ประธานาธิบดีฮาดีโอนอำนาจให้เมื่อ 7 เม.ย. 2022', 'President Hadi handed over his powers to it on 7 Apr 2022'],
        ['นายกรัฐมนตรีและคณะรัฐมนตรี', 'Prime minister and cabinet', 'appoint', 'สภาผู้นำประธานาธิบดีแต่งตั้ง ชุดปัจจุบันเริ่ม 6 ก.พ. 2026', 'Named by the leadership council. The current cabinet dates from 6 Feb 2026'],
        ['ฝ่ายฮูตีในกรุงซานา', 'Houthis in Sana\'a', 'force', 'ยึดกรุงซานาตั้งแต่ปี 2014 และตั้งรัฐบาลของตัวเอง', 'Seized Sana\'a in 2014 and run their own government'],
        ['สภาผู้แทนราษฎร 301 คน', 'House of Representatives (301)', 'over', 'เลือกตั้งปี 2003 และไม่มีการเลือกใหม่', 'Elected in 2003, with no new election since']
      ],
      hist: [
        ['2012-02-21', 'vote', 'เลือกประธานาธิบดีช่วงเปลี่ยนผ่าน มีฮาดีเป็นผู้สมัครคนเดียว', 'Transitional presidential vote with Hadi as the only candidate'],
        ['2006-09-20', 'vote', 'อาลี อับดุลลาห์ ซอและห์ ชนะเลือกตั้งประธานาธิบดี 77%', 'Ali Abdullah Saleh won the presidential election with 77%'],
        ['2003-04-27', 'vote', 'เลือกตั้งสภาครั้งสุดท้าย พรรค GPC ได้ 229 จาก 301 ที่นั่ง', 'Last parliamentary election. The GPC won 229 of 301 seats']
      ],
      src: [
        ['เยเมนตั้งรัฐบาลใหม่ (Al Jazeera)', 'New Yemen government formed (Al Jazeera)', 'https://www.aljazeera.com/news/2026/2/6/new-yemen-government-formed-with-shaya-mohsin-al-zindani-as-prime-minister'],
        ['อนาคตของสภาผู้นำประธานาธิบดี (Al Jazeera)', 'Future of the leadership council (Al Jazeera)', 'https://www.aljazeera.com/news/2026/12/1/military-setbacks-cloud-future-of-yemens-presidential-leadership-council'],
        ['การเลือกตั้งในเยเมน (Wikipedia)', 'Elections in Yemen (Wikipedia)', wiki('Elections_in_Yemen')],
        ['เลือกตั้งเยเมน 2003 (Wikipedia)', '2003 Yemeni parliamentary election (Wikipedia)', wiki('2003_Yemeni_parliamentary_election')]
      ]
    },

    '275': {
      g: 'trans', tag: ['กำหนด 11 ก.ย. 2027', 'Due 11 Sep 2027'],
      why: ['ไม่มีการเลือกตั้งระดับชาติมาตั้งแต่ปี 2006 กำหนดครั้งใหม่คือ 11 ก.ย. 2027',
        'There has been no national election since 2006. The next is set for 11 Sep 2027.'],
      posts: [
        ['ประธานาธิบดี', 'President', 'over', 'มาห์มูด อับบาส ชนะเลือกตั้งปี 2005 และไม่มีการเลือกใหม่', 'Mahmoud Abbas won in 2005, with no new election since'],
        ['นายกรัฐมนตรีและคณะรัฐมนตรี', 'Prime minister and cabinet', 'appoint', 'ประธานาธิบดีแต่งตั้ง', 'Named by the president'],
        ['สภานิติบัญญัติ 132 คน', 'Legislative Council (132)', 'vacant', 'เลือกตั้งปี 2006 และหยุดทำงานตั้งแต่ปี 2007', 'Elected in 2006 and not functioning since 2007']
      ],
      hist: [
        ['2027-09-11', 'plan', 'เลือกประธานาธิบดีและสภาวันเดียวกัน ตามกฤษฎีกา 10 ต.ค. 2026 แทนกำหนดเดิม 28 พ.ย. 2026', 'President and legislature on the same day, under a decree of 10 Oct 2026. It replaces the earlier date of 28 Nov 2026'],
        ['2026-04-25', 'local', 'เลือกตั้งท้องถิ่น รวมเมืองเดียร์อัลบาลาห์ในฉนวนกาซา', 'Local elections, including Deir al-Balah in the Gaza Strip'],
        ['2021-05-22', 'off', 'การเลือกตั้งสภาถูกเลื่อนไม่มีกำหนด', 'The legislative election was postponed indefinitely'],
        ['2006-01-25', 'vote', 'เลือกสภาครั้งสุดท้าย ฮามาสได้ 74 ฟาตาห์ได้ 45 จาก 132 ที่นั่ง', 'Last legislative election. Hamas won 74 and Fatah 45 of 132 seats'],
        ['2005-01-09', 'vote', 'เลือกประธานาธิบดีครั้งสุดท้าย มาห์มูด อับบาส ชนะ', 'Last presidential election, won by Mahmoud Abbas'],
        ['1996-01-20', 'vote', 'เลือกตั้งครั้งแรก ยัสเซอร์ อาราฟัต ชนะตำแหน่งประธานาธิบดี', 'First elections. Yasser Arafat won the presidency']
      ],
      src: [
        ['กฤษฎีกากำหนดวันเลือกตั้ง (สำนักข่าว WAFA)', 'Decree setting the election date (WAFA)', 'https://english.wafa.ps/Pages/Details/175699'],
        ['เลือกตั้งท้องถิ่นปาเลสไตน์ 2026 (Wikipedia)', '2026 Palestinian local elections (Wikipedia)', wiki('2026_Palestinian_local_elections')],
        ['การรับรองรัฐปาเลสไตน์ (Wikipedia)', 'International recognition of Palestine (Wikipedia)', wiki('International_recognition_of_Palestine')],
        ['การเลือกตั้งในปาเลสไตน์ (Wikipedia)', 'Elections in Palestine (Wikipedia)', wiki('Elections_in_Palestine')]
      ]
    }
  };

  // ประเทศที่มีแผนที่เลือกตั้งหรือแผนที่ระบอบแล้ว ไม่นับซ้ำในกลุ่มนี้
  const mapped = new Set(Object.values(window.EWORLD_REGISTRY || {}).concat(Object.values((window.EWORLD_REGIME || {}).entries || {})).map(r => r.worldId));
  const ids = Object.keys(G).flatMap(g => Object.keys(C).filter(id => C[id].g === g && !mapped.has(id)));
  const on = new Set(ids);
  const has = id => on.has(id);
  const group = id => C[id].g;
  const tag = id => pick(...C[id].tag);
  const nameEn = id => (has(id) && C[id].nameEn) || '';

  /* ---- วันที่ ---- */
  const MTH = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const MEN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function dateTx(s) {
    if (s.endsWith('-late')) return pick('ปลายปี ', 'Late ') + s.slice(0, 4);
    const m = /^(~?)(\d{4})(?:-(\d\d))?(?:-(\d\d)(?:(\.\.|,)(\d\d))?)?$/.exec(s);
    if (!m) return s;
    const mon = m[3] ? (EN ? MEN : MTH)[+m[3] - 1] + ' ' : '';
    const day = m[4] ? +m[4] + (m[6] ? (m[5] === ',' ? pick(' และ ', ' and ') : '–') + +m[6] : '') + ' ' : '';
    return (m[1] ? pick('ราว ', 'About ') : '') + day + mon + m[2];
  }

  /* ---- ชิ้นส่วนหน้าตา ---- */
  const icon = g => `<svg class="sp-ico sp-${g}" viewBox="-9 -9 18 18" aria-hidden="true"><path d="${G[g].shape}"/></svg>`;

  function legendHTML() {
    return Object.keys(G).map(g => {
      const n = ids.filter(id => C[id].g === g).length;
      return n ? `<span class="li">${icon(g)}${esc(pick(G[g].th, G[g].en))}<b>${n}</b></span>` : '';
    }).join('');
  }

  function tipHTML(id) {
    const g = group(id);
    return `<div class="tt-win">${icon(g)}${esc(pick(G[g].th, G[g].en))} · ${esc(tag(id))}</div>` +
      `<div class="tt-mix">${pick('คลิกดูโครงสร้างอำนาจและประวัติการเลือกตั้ง →', 'Click for who holds power and past elections →')}</div>`;
  }

  // ใต้ชื่อประเทศในการ์ด
  function statusHTML(id) {
    const c = C[id];
    return `<div class="wc-spst sp-${c.g}"><div class="wc-spst-h">${icon(c.g)}<b>${esc(pick(G[c.g].th, G[c.g].en))}</b><em>${esc(tag(id))}</em></div><p>${esc(pick(...c.why))}</p></div>`;
  }

  // ท้ายการ์ด: ที่มาของตำแหน่ง → ประวัติการเลือกตั้ง → แหล่งอ้างอิง
  function moreHTML(id) {
    const c = C[id];
    const posts = c.posts.map(([th, en, how, xTh, xEn]) =>
      `<li><div class="pn">${esc(pick(th, en))}<span class="pm pm-${how}">${esc(pick(...HOW[how]))}</span></div><div class="px">${esc(pick(xTh, xEn))}</div></li>`).join('');
    const hist = c.hist.map(([d, k, th, en]) =>
      `<li class="k-${k}"><div class="hd">${esc(dateTx(d))}<span>${esc(pick(...KIND[k]))}</span></div><div class="hx">${esc(pick(th, en))}</div></li>`).join('');
    return `<section class="wc-spsec sp-${c.g}"><h4>${pick('ตำแหน่งสำคัญได้มาอย่างไร', 'How each post is filled')}</h4><ul class="wc-sppost">${posts}</ul></section>
      <section class="wc-spsec sp-${c.g}"><h4>${pick('ประวัติการเลือกตั้ง', 'Election history')}</h4><ol class="wc-sphist">${hist}</ol></section>
      <div class="wc-rgsrc"><p>${pick('ที่มา', 'Sources')}: ${c.src.map(s => `<a href="${esc(s[2])}" target="_blank" rel="noopener">${esc(pick(s[0], s[1]))}</a>`).join(' · ')}</p><p>${pick('ตรวจข้อมูลเมื่อ', 'Checked on')} ${dateTx(CHECKED)}</p></div>`;
  }

  // ค้นหา: พิมพ์ชื่อกลุ่มหรือป้ายสถานะแล้วเจอประเทศ (q เป็นตัวพิมพ์เล็กแล้ว)
  const match = (id, q) => has(id) && [...C[id].tag, G[C[id].g].th, G[C[id].g].en, nameEn(id)].some(v => v.toLowerCase().includes(q));

  /* ---- แผนที่โลก ---- */
  // หมุด + ชื่อประเทศ (โครงเดียวกับประเทศที่เปิดไฟ จะได้ใช้ตัวจัดป้ายชื่อชุดเดียวกัน)
  /* หมุดที่ชิดจุดเพื่อนบ้าน: ขยับกี่พิกเซลจอ [ขวา, ลง] ตอนเห็นทั้งโลก พอซูมเข้าจะค่อย ๆ กลับเข้าตำแหน่งจริง */
  const SHIFT = { '336': [-7, 5], '096': [-1, -8], '760': [3, -2], '332': [-5, -1], '275': [-9, 3], '634': [6, -6], '048': [-3, 1] };
  const shifted = [];

  function pin(c) {
    const el = (n, cls) => { const e = document.createElementNS(NS, n); e.setAttribute('class', cls); return e; };
    const g = el('g', 'wl-lit wl-sp sp-' + group(c.id));
    g.dataset.wid = c.id;
    const dot = el('path', 'wl-pin');
    dot.setAttribute('d', G[group(c.id)].shape);
    const txt = document.createElementNS(NS, 'text');
    txt.textContent = EN ? nameEn(c.id) || c.en : c.th;
    g.append(dot, txt);
    const at = C[c.id].at || c.c;
    const item = { el: g, dot, txt, isLit: true, sp: true, cx: at[0], cy: at[1], area: c.a || 0, id: c.id, off: [0, 0] };
    if (SHIFT[c.id]) shifted.push({ item, at, by: SHIFT[c.id] });
    return item;
  }
  const movePin = (item, px) => item.dot.setAttribute('transform', `translate(${item.cx} ${item.cy}) scale(${px})`);

  // ลายจุดบนพื้นประเทศ: ขนาดคงที่ตามพิกเซลจอ (ลายทแยงเป็นของ regimes.js = มีแผนที่รายจังหวัด)
  let pats = null;
  function onScale(sc, E) {
    const svg = E.svg, b = svg.getBoundingClientRect();
    const fit = (b.width && b.height && Math.min(b.width / E.M.width, b.height / E.M.height)) || 1;
    if (!pats) {
      const d = document.createElementNS(NS, 'defs');
      d.innerHTML = Object.keys(G).map(g =>
        `<pattern id="spp-${g}" class="sp-${g}" patternUnits="userSpaceOnUse" width="7" height="7"><rect class="spp-land" width="7" height="7"/><circle class="spp-dot" cx="1.75" cy="1.75" r="1.15"/><circle class="spp-dot" cx="5.25" cy="5.25" r="1.15"/></pattern>`).join('');
      svg.insertBefore(d, svg.firstChild);
      pats = [...d.querySelectorAll('pattern')];
    }
    const px = 1 / (Math.max(sc, 0.01) * fit);
    pats.forEach(p => p.setAttribute('patternTransform', `scale(${px})`));
    const k = px * Math.min(1, 0.1 / sc);
    shifted.forEach(s => { s.item.cx = s.at[0] + s.by[0] * k; s.item.cy = s.at[1] + s.by[1] * k; });
  }

  window.EWORLD_SPECIAL = {
    ids, has, group, tag, nameEn, icon: id => icon(group(id)), match,
    legendHTML, tipHTML, statusHTML, moreHTML, detailsHTML: id => (C[id] ? moreHTML(id) : ''),
    pin, movePin, onScale,
    chip: () => pick(`ระบอบพิเศษ (${ids.length})`, `Special status (${ids.length})`),
    groups: () => Object.keys(G).map(g => ({ key: g, title: pick(G[g].th, G[g].en), ids: ids.filter(id => C[id].g === g) })).filter(x => x.ids.length)
  };
})();
