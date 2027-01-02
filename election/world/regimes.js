/* ============================================================================
   election/world/regimes.js — ประเทศพรรคเดียว / กองทัพคุมอำนาจ ที่เปิดแผนที่รายจังหวัดแล้ว
   ลำดับโหลด: registry.js → regimes.js → world-engine.js   (สีอยู่ใน regimes.css)

   - world-engine.js เป็นฝ่ายดึง entries ไปรวมกับทะเบียนประเทศเอง ถ้า engine ถูกเขียนทับด้วยฉบับเก่า
     ที่ไม่รู้จักไฟล์นี้ ประเทศเหล่านี้จะแค่ไม่ติดไฟ จะไม่ไปโผล่เป็น "ผลเลือกตั้ง" ปลอม
   - ไม่มีคะแนนรายจังหวัดในไฟล์นี้โดยตั้งใจ เพราะไม่มีการเลือกตั้งแบบแข่งขันให้เทียบ
   - ผู้นำ พรรค สภา อ่านจาก EWORLD_PROFILES (profiles-<ทวีป>.js) ที่เดียว ไม่เก็บซ้ำที่นี่

   เพิ่มประเทศ: สร้าง geo ด้วย build-regimes.js → เพิ่มก้อนใน C → ใส่ hasMap / mapTh / mapEn / flag ในโปรไฟล์ → ธงใน stats/flags
   ========================================================================== */
(function () {
  'use strict';

  const EN = !!(window.MDI18N && window.MDI18N.lang === 'en');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tx = (o, k) => (EN ? o[k + 'En'] : o[k + 'Th']) || '';
  const YEAR = '2026';

  /* สีของระบอบ + เฉดของชนิดเขต (ค่าจริงอยู่ใน regimes.css เพราะโหมดมืด/สว่างใช้คนละเฉด) */
  const tone = (regime, n) => (n === 0 ? 'var(--rg-other)' : `var(--rg-${regime}${n > 1 ? '-' + n : ''})`);

  const R = {
    one_party: { th: 'พรรคเดียว', en: 'One-party state' },
    military: { th: 'กองทัพคุมอำนาจ', en: 'Military in power' },
    monarchy: { th: 'สมบูรณาญาสิทธิ์', en: 'Ruling monarchy' },
    theocracy: { th: 'รัฐศาสนา', en: 'Theocracy' },
    transition: { th: 'เปลี่ยนผ่าน/สงคราม', en: 'Transition or war' }
  };

  const C = {
    cn: {
      wid: '156', regime: 'one_party', nameTh: 'จีน', nameEn: 'China', unitTh: 'มณฑล/เขต', unitEn: 'Provinces & regions', n: 33,
      bbox: [-2091, -3778, 3326, 226],
      lineTh: '33 มณฑล/เขต · ประชาชนไม่ได้เลือกสภาแห่งชาติโดยตรง', lineEn: '33 provinces and regions · national legislature not directly elected',
      whyTh: 'ประชาชนเลือกได้แค่สภาประชาชนระดับอำเภอและตำบล จากนั้นสภาแต่ละชั้นเลือกชั้นที่สูงกว่าจนถึงสภาแห่งชาติ',
      whyEn: 'Voters only elect county and township congresses. Each level then picks the one above it, up to the national legislature.',
      noteLbTh: 'ผู้นำและสภา', noteLbEn: 'Leader and legislature',
      kinds: {
        prov: { tone: 1, th: 'มณฑล', en: 'Province',
          txTh: 'ผู้มีอำนาจสูงสุดคือเลขาธิการพรรคประจำมณฑลที่พรรคส่วนกลางแต่งตั้ง ส่วนผู้ว่าการมณฑล สภาประชาชนมณฑลเป็นผู้เลือก',
          txEn: 'The provincial Party secretary, appointed by the central Party leadership, holds the most power. The provincial people\'s congress elects the governor.' },
        ar: { tone: 2, th: 'เขตปกครองตนเอง', en: 'Autonomous region',
          txTh: 'เขตของชนกลุ่มน้อย รัฐธรรมนูญกำหนดให้ประธานเขตเป็นคนชนชาตินั้น แต่เลขาธิการพรรคประจำเขตมีอำนาจสูงกว่า',
          txEn: 'An ethnic-minority region. The constitution says its chair must belong to that ethnic group, but the regional Party secretary outranks the chair.' },
        muni: { tone: 3, th: 'นครขึ้นตรงส่วนกลาง', en: 'Municipality',
          txTh: 'นครที่มีฐานะเท่ามณฑลและขึ้นตรงต่อรัฐบาลกลาง เลขาธิการพรรคประจำนครมีอำนาจสูงกว่านายกเทศมนตรี',
          txEn: 'A city with the rank of a province, directly under the central government. Its Party secretary outranks the mayor.' },
        sar: { tone: 4, th: 'เขตบริหารพิเศษ', en: 'Special administrative region',
          txTh: 'มีรัฐบาล กฎหมาย และสภานิติบัญญัติของตัวเอง แยกจากระบบของแผ่นดินใหญ่ แต่รัฐบาลกลางเป็นผู้แต่งตั้งหัวหน้าคณะผู้บริหาร',
          txEn: 'It has its own government, laws and legislature, separate from the mainland, but the central government appoints its Chief Executive.' }
      },
      creditTh: 'geoBoundaries (สาธารณสมบัติ)', creditEn: 'geoBoundaries (public domain)',
      borderTh: 'เส้นเขตแดนวาดตามพื้นที่ที่ปกครองอยู่จริง ไม่ได้รับรองการอ้างสิทธิ์ของฝ่ายใด ไต้หวันมีแผนที่แยก และไม่ได้วาดหมู่เกาะพิพาทในทะเลจีนใต้',
      borderEn: 'Borders follow actual control and do not endorse any claim. Taiwan has its own map, and disputed islands in the South China Sea are not drawn.',
      src: [
        ['สภาประชาชนแห่งชาติจีน (Wikipedia)', 'National People\'s Congress (Wikipedia)', 'https://en.wikipedia.org/wiki/National_People%27s_Congress'],
        ['การเลือกตั้งในฮ่องกง (Wikipedia)', 'Elections in Hong Kong (Wikipedia)', 'https://en.wikipedia.org/wiki/Elections_in_Hong_Kong'],
        ['การเลือกตั้งในมาเก๊า (Wikipedia)', 'Elections in Macau (Wikipedia)', 'https://en.wikipedia.org/wiki/Elections_in_Macau']
      ]
    },

    vn: {
      wid: '704', regime: 'one_party', nameTh: 'เวียดนาม', nameEn: 'Vietnam', unitTh: 'จังหวัด/นคร', unitEn: 'Provinces & cities', n: 34,
      bbox: [438, -268, 1086, 1113], labelOffset: [40, 26],
      lineTh: '34 จังหวัด/นคร หลังควบรวมปี 2025 · มีพรรคเดียวตามกฎหมาย', lineEn: '34 provinces and cities after the 2025 merger · one legal party',
      whyTh: 'มีการเลือกตั้งสภาแห่งชาติทุก 5 ปี แต่มีพรรคเดียวตามกฎหมาย และแนวร่วมปิตุภูมิเป็นผู้คัดกรองผู้สมัคร',
      whyEn: 'The National Assembly is elected every five years, but only one party is legal and the Fatherland Front screens the candidates.',
      noteLbTh: 'เปลี่ยนแปลงล่าสุด', noteLbEn: 'Recent changes',
      kinds: {
        city: { tone: 3, th: 'นครขึ้นตรงส่วนกลาง', en: 'Centrally run city',
          txTh: 'เลขาธิการพรรคประจำนครมีอำนาจสูงสุด ส่วนประธานคณะกรรมการประชาชนทำหน้าที่ผู้ว่าฯ โดยสภาประชาชนนครเป็นผู้เลือก สภาชุดนี้เลือกตั้งเมื่อ 15 มี.ค. 2026',
          txEn: 'The city Party secretary holds the most power. The People\'s Committee chair acts as governor and is chosen by the city People\'s Council, last elected on 15 Mar 2026.' },
        prov: { tone: 1, th: 'จังหวัด', en: 'Province',
          txTh: 'เลขาธิการพรรคประจำจังหวัดมีอำนาจสูงสุด ส่วนประธานคณะกรรมการประชาชนทำหน้าที่ผู้ว่าฯ โดยสภาประชาชนจังหวัดเป็นผู้เลือก สภาชุดนี้เลือกตั้งเมื่อ 15 มี.ค. 2026',
          txEn: 'The provincial Party secretary holds the most power. The People\'s Committee chair acts as governor and is chosen by the provincial People\'s Council, last elected on 15 Mar 2026.' }
      },
      seats: { th: 'สภาแห่งชาติ 500 ที่นั่ง', en: 'National Assembly, 500 seats', total: 500, asTh: 'เลือกตั้ง 15 มี.ค. 2026', asEn: 'Elected 15 Mar 2026',
        parts: [[1, 'พรรคคอมมิวนิสต์', 'Communist Party', 482], [0, 'ไม่สังกัดพรรค', 'Non-party', 18]] },
      creditTh: 'geoBoundaries (สาธารณสมบัติ)', creditEn: 'geoBoundaries (public domain)',
      borderTh: 'รวมเส้นเขตจังหวัดเดิมเป็น 34 หน่วยตามมติสภาแห่งชาติ 202/2025/QH15 ไม่ได้วาดหมู่เกาะพิพาทในทะเลจีนใต้',
      borderEn: 'The former provinces are merged into 34 units under National Assembly Resolution 202/2025/QH15. Disputed islands in the South China Sea are not drawn.',
      src: [
        ['ผลเลือกตั้งสภาแห่งชาติ 2026 (Wikipedia)', '2026 legislative election (Wikipedia)', 'https://en.wikipedia.org/wiki/2026_Vietnamese_legislative_election'],
        ['นายกฯ คนใหม่ (รัฐบาลเวียดนาม)', 'New prime minister (Government of Viet Nam)', 'https://en.baochinhphu.vn/le-minh-hung-unanimously-elected-as-new-prime-minister-of-viet-nam-111260407121245654.htm'],
        ['เขตการปกครองเวียดนาม (Wikipedia)', 'Subdivisions of Vietnam (Wikipedia)', 'https://en.wikipedia.org/wiki/First-level_subdivisions_of_Vietnam']
      ]
    },

    la: {
      wid: '418', regime: 'one_party', nameTh: 'ลาว', nameEn: 'Laos', unitTh: 'แขวง/นครหลวง', unitEn: 'Provinces & capital', n: 18,
      bbox: [255, -183, 924, 619],
      lineTh: '17 แขวง + นครหลวงเวียงจันทน์ · มีพรรคเดียวตามกฎหมาย', lineEn: '17 provinces + Vientiane Capital · one legal party',
      whyTh: 'มีการเลือกตั้งสภาแห่งชาติทุก 5 ปี แต่มีพรรคเดียวตามกฎหมาย ผู้สมัครที่ไม่สังกัดพรรคได้ที่นั่งเพียงไม่กี่คน',
      whyEn: 'The National Assembly is elected every five years, but only one party is legal and only a few seats go to independents.',
      noteLbTh: 'หมายเหตุ', noteLbEn: 'Note',
      kinds: {
        prov: { tone: 1, th: 'แขวง', en: 'Province',
          txTh: 'ผู้นำแขวงคือประธานคณะกรรมการปกครองแขวง (เดิมเรียกเจ้าแขวง) นายกรัฐมนตรีแต่งตั้งหลังสภาประชาชนแขวงรับรอง สภาชุดนี้เลือกตั้งพร้อมสภาแห่งชาติเมื่อ 22 ก.พ. 2026',
          txEn: 'The province is led by the chair of its Administrative Committee (formerly the governor), appointed by the prime minister once the Provincial People\'s Assembly confirms. That assembly was elected alongside the National Assembly on 22 Feb 2026.' },
        cap: { tone: 3, th: 'นครหลวง', en: 'Capital',
          txTh: 'มีฐานะเท่าแขวง ผู้นำคือประธานคณะกรรมการปกครองนครหลวง นายกรัฐมนตรีแต่งตั้งหลังสภาประชาชนนครหลวงรับรอง',
          txEn: 'It has the rank of a province. The chair of its Administrative Committee is appointed by the prime minister once the capital\'s People\'s Assembly confirms.' }
      },
      seats: { th: 'สภาแห่งชาติ 175 ที่นั่ง', en: 'National Assembly, 175 seats', total: 175, asTh: 'เลือกตั้ง 22 ก.พ. 2026', asEn: 'Elected 22 Feb 2026',
        parts: [[1, 'พรรคประชาชนปฏิวัติลาว', 'Lao People\'s Revolutionary Party', 169], [0, 'อิสระ', 'Independents', 6]] },
      creditTh: 'geoBoundaries · © OpenStreetMap contributors (ODbL)', creditEn: 'geoBoundaries · © OpenStreetMap contributors (ODbL)',
      src: [
        ['ผลเลือกตั้งสภาแห่งชาติ 2026 (Wikipedia)', '2026 parliamentary election (Wikipedia)', 'https://en.wikipedia.org/wiki/2026_Laotian_parliamentary_election'],
        ['นายกฯ คนใหม่ ต.ค. 2026 (The Star/ANN)', 'New prime minister, Oct 2026 (The Star/ANN)', 'https://www.thestar.com.my/aseanplus/aseanplus-news/2026/10/05/sonexay-siphandone-elected-president-of-lao-national-assembly-saleumxay-kommasith-made-prime-minister'],
        ['รัฐธรรมนูญลาว ฉบับแก้ไข 2025', 'Constitution of the Lao PDR, 2025 revision', 'https://britchamlaos.org/wp-content/uploads/2025/06/Constitution-of-the-Lao-PDR-Revised-2025.docx.pdf']
      ]
    },

    mm: {
      wid: '104', regime: 'military', nameTh: 'เมียนมา', nameEn: 'Myanmar', unitTh: 'รัฐ/ภูมิภาค', unitEn: 'States & regions', n: 15,
      bbox: [-445, -776, 352, 992],
      lineTh: '7 รัฐ 7 ภูมิภาค + เนปยีดอ · กองทัพยึดอำนาจตั้งแต่ปี 2021', lineEn: '7 states, 7 regions + Naypyidaw · military in power since 2021',
      whyTh: 'กองทัพจัดการเลือกตั้งเองหลังพรรค NLD ที่ชนะครั้งก่อนถูกยุบ และลงคะแนนได้แค่ 263 จาก 330 อำเภอ',
      whyEn: 'The military ran the election itself after the NLD, winner of the previous vote, was dissolved. Voting took place in only 263 of 330 townships.',
      noteLbTh: 'การเลือกตั้งรอบล่าสุด', noteLbEn: 'Latest election',
      kinds: {
        state: { tone: 2, th: 'รัฐ', en: 'State',
          txTh: 'รัฐตั้งชื่อตามชนกลุ่มน้อยหลักในพื้นที่ ประธานาธิบดีเลือกมุขมนตรีแล้วให้สภารัฐรับรอง และกองทัพแต่งตั้งสมาชิกสภารัฐเอง 1 ใน 4',
          txEn: 'States are named after the main ethnic minority of the area. The president picks the chief minister, the state assembly confirms, and the military appoints a quarter of that assembly.' },
        region: { tone: 1, th: 'ภูมิภาค', en: 'Region',
          txTh: 'มีฐานะเท่ารัฐ ประธานาธิบดีเลือกมุขมนตรีแล้วให้สภาภูมิภาครับรอง และกองทัพแต่งตั้งสมาชิกสภาภูมิภาคเอง 1 ใน 4',
          txEn: 'Regions have the same rank as states. The president picks the chief minister, the regional assembly confirms, and the military appoints a quarter of that assembly.' },
        union: { tone: 3, th: 'ดินแดนสหภาพ', en: 'Union territory',
          txTh: 'เมืองหลวงของประเทศ ขึ้นตรงต่อประธานาธิบดี ไม่มีมุขมนตรีและไม่มีสภาของตัวเอง',
          txEn: 'The national capital, directly under the president. It has no chief minister and no assembly of its own.' }
      },
      seats: { th: 'สภาผู้แทนราษฎร 440 ที่นั่ง', en: 'Lower house, 440 seats', total: 440, asTh: 'ธ.ค. 2025 – ม.ค. 2026', asEn: 'Dec 2025 – Jan 2026',
        parts: [[1, 'USDP (กองทัพหนุนหลัง)', 'USDP (military-backed)', 231], [2, 'กองทัพแต่งตั้ง', 'Appointed by the military', 110],
          [0, 'พรรคอื่น', 'Other parties', 32], [-1, 'ยกเลิกการเลือกตั้ง', 'Voting cancelled', 67]] },
      creditTh: 'Natural Earth · เนปยีดอ: Myanmar Analytics Project ผ่าน geoBoundaries (CC BY 4.0)', creditEn: 'Natural Earth · Naypyidaw: Myanmar Analytics Project via geoBoundaries (CC BY 4.0)',
      borderTh: 'สีบอกว่าใครคุมรัฐบาลกลาง ไม่ได้แปลว่ากองทัพคุมได้ทุกพื้นที่ หลายอำเภออยู่ใต้กลุ่มติดอาวุธที่สู้รบกับกองทัพ',
      borderEn: 'The colour shows who runs the central government. It does not mean the army controls every area: many townships are held by armed groups fighting it.',
      src: [
        ['ผลเลือกตั้งเมียนมา 2025–26 (Wikipedia)', '2025–26 general election (Wikipedia)', 'https://en.wikipedia.org/wiki/2025%E2%80%9326_Myanmar_general_election'],
        ['มิน อ่อง หล่าย สาบานตน (Al Jazeera)', 'Min Aung Hlaing sworn in (Al Jazeera)', 'https://www.aljazeera.com/news/2026/4/10/myanmars-coup-leader-min-aung-hlaing-sworn-in-as-president'],
        ['จำนวนอำเภอรายรัฐ (MIMU ผ่าน Wikipedia)', 'Townships by state (MIMU via Wikipedia)', 'https://en.wikipedia.org/wiki/Townships_of_Myanmar']
      ]
    },

    /* ---------------- ชุดที่สอง 31 ธ.ค. 2026 ---------------- */
    kp: {
      wid: '408', regime: 'one_party', nameTh: 'เกาหลีเหนือ', nameEn: 'North Korea', unitTh: 'จังหวัด/นครพิเศษ', unitEn: 'Provinces & special cities', n: 13,
      bbox: [2391, -2365, 2967, -1744],
      lineTh: '9 จังหวัด + 4 นครพิเศษ · มีผู้สมัครเขตละคนเดียว', lineEn: '9 provinces + 4 special cities · one candidate per seat',
      whyTh: 'มีการเลือกตั้งสภา แต่แต่ละเขตมีผู้สมัครคนเดียวที่ผ่านการคัดเลือกมาแล้ว ผู้มีสิทธิ์ทำได้แค่เห็นชอบหรือไม่เห็นชอบ',
      whyEn: 'Assembly elections are held, but each seat has one pre-selected candidate. Voters can only approve or reject.',
      noteLbTh: 'ข้อมูลเขต', noteLbEn: 'About this area',
      kinds: {
        prov: { tone: 1, th: 'จังหวัด', en: 'Province',
          txTh: 'คณะกรรมการประชาชนจังหวัดบริหารงานใต้การกำกับของคณะรัฐมนตรี สภาประชาชนจังหวัดเลือกตั้งล่าสุดเมื่อ 26 พ.ย. 2023 โดยเหลือผู้สมัครเขตละคนเดียวในวันลงคะแนน',
          txEn: 'The provincial people\'s committee runs the area under the Cabinet\'s guidance. The provincial people\'s assembly was last elected on 26 Nov 2023, with one final candidate per seat.' },
        city: { tone: 3, th: 'นครพิเศษ', en: 'Special city',
          txTh: 'แยกออกจากจังหวัดเดิมและมีฐานะเท่าจังหวัด สภาประชาชนนครเลือกตั้งพร้อมสภาจังหวัดเมื่อ 26 พ.ย. 2023',
          txEn: 'Separated from its former province and given the rank of one. The city people\'s assembly was elected with the provincial ones on 26 Nov 2023.' }
      },
      seats: { th: 'สมัชชาประชาชนสูงสุด 687 ที่นั่ง', en: 'Supreme People\'s Assembly, 687 seats', total: 687, asTh: 'เลือกตั้ง 15 มี.ค. 2026', asEn: 'Elected 15 Mar 2026',
        parts: [[1, 'พรรคแรงงานเกาหลี', 'Workers\' Party of Korea', 671], [2, 'องค์กรทางสังคม', 'Social organisations', 10], [0, 'พรรคพันธมิตรและกลุ่มศาสนา', 'Allied parties and religious groups', 6]] },
      creditTh: 'WFP / OCHA (CC BY-IGO)', creditEn: 'WFP / OCHA (CC BY-IGO)',
      src: [
        ['ผลเลือกตั้งสภา มี.ค. 2026 (Wikipedia)', 'March 2026 parliamentary election (Wikipedia)', 'https://en.wikipedia.org/wiki/2026_North_Korean_parliamentary_election'],
        ['เลือกตั้งท้องถิ่น พ.ย. 2023 (Wikipedia)', 'November 2023 local elections (Wikipedia)', 'https://en.wikipedia.org/wiki/2023_North_Korean_local_elections'],
        ['เขตการปกครองเกาหลีเหนือ (Wikipedia)', 'Administrative divisions (Wikipedia)', 'https://en.wikipedia.org/wiki/Administrative_divisions_of_North_Korea']
      ]
    },

    cu: {
      wid: '192', cont: 'americas', regime: 'one_party', nameTh: 'คิวบา', nameEn: 'Cuba', unitTh: 'จังหวัด', unitEn: 'Provinces', n: 16,
      bbox: [-16138, -257, -15180, 71],
      lineTh: '15 จังหวัด + เทศบาลพิเศษ · มีพรรคเดียวตามกฎหมาย', lineEn: '15 provinces + a special municipality · one legal party',
      whyTh: 'มีการเลือกตั้งสภาทุก 5 ปี แต่มีผู้สมัครเท่ากับจำนวนที่นั่งพอดี และมีพรรคเดียวตามกฎหมาย',
      whyEn: 'Parliament is elected every five years, but there are exactly as many candidates as seats and only one legal party.',
      noteLbTh: 'ข้อมูลจังหวัด', noteLbEn: 'About this area',
      kinds: {
        prov: { tone: 1, th: 'จังหวัด', en: 'Province',
          txTh: 'ประธานาธิบดีเสนอชื่อผู้ว่าการจังหวัด แล้วผู้แทนสภาเทศบาลในจังหวัดนั้นลงคะแนนรับรอง วาระ 5 ปี ครั้งล่าสุดเมื่อ 28 พ.ค. 2023',
          txEn: 'The president proposes the governor, and delegates of the province\'s municipal assemblies vote on the nominee for a five-year term. The last vote was on 28 May 2023.' },
        special: { tone: 3, th: 'เทศบาลพิเศษ', en: 'Special municipality',
          txTh: 'เกาะที่ไม่ได้ขึ้นกับจังหวัดใด ขึ้นตรงต่อรัฐบาลกลาง',
          txEn: 'An island outside every province, directly under the central government.' }
      },
      creditTh: 'OCHA (CC BY-IGO)', creditEn: 'OCHA (CC BY-IGO)',
      src: [
        ['ผลเลือกตั้งสภา 2023 (Wikipedia)', '2023 parliamentary election (Wikipedia)', 'https://en.wikipedia.org/wiki/2023_Cuban_parliamentary_election'],
        ['รัฐธรรมนูญคิวบา 2019 (Constitute)', 'Constitution of Cuba, 2019 (Constitute)', 'https://www.constituteproject.org/constitution/Cuba_2019'],
        ['สหรัฐฯ โจมตีฮาวานา ธ.ค. 2026 (Wikipedia)', 'December 2026 US strikes (Wikipedia)', 'https://en.wikipedia.org/wiki/2026_Cuba_missile_strikes'],
        ['ท่าทีผู้นำคิวบา 31 ธ.ค. 2026 (ABC News)', 'Cuban president responds, 31 Dec 2026 (ABC News)', 'https://www.abc.net.au/news/2026-12-31/cuba-vows-not-to-kneel-before-us/107546626']
      ]
    },

    er: {
      wid: '232', cont: 'africa', regime: 'one_party', nameTh: 'เอริเทรีย', nameEn: 'Eritrea', unitTh: 'แคว้น', unitEn: 'Regions', n: 6,
      bbox: [-5383, 242, -4791, 761],
      lineTh: '6 แคว้น · ไม่เคยมีการเลือกตั้งระดับชาติ', lineEn: '6 regions · no national election has ever been held',
      whyTh: 'ไม่เคยมีการเลือกตั้งระดับชาติเลยตั้งแต่ได้เอกราชในปี 1993 และมีพรรคเดียวตามกฎหมายคือ PFDJ',
      whyEn: 'No national election has been held since independence in 1993, and the PFDJ is the only legal party.',
      noteLbTh: 'ข้อมูลแคว้น', noteLbEn: 'About this region',
      kinds: {
        zoba: { tone: 1, th: 'แคว้น', en: 'Region',
          txTh: 'ประธานาธิบดีแต่งตั้งผู้บริหารแคว้น สภาแคว้นเคยมาจากการเลือกตั้ง แต่ไม่ได้จัดเลือกตั้งอีกเลยตั้งแต่ปี 2003–2004',
          txEn: 'The president appoints the regional administrator. Regional assemblies were once elected, but no such election has been held since 2003–2004.' }
      },
      creditTh: 'OCHA (CC BY-IGO)', creditEn: 'OCHA (CC BY-IGO)',
      src: [
        ['สมัชชาแห่งชาติเอริเทรีย (Wikipedia)', 'National Assembly of Eritrea (Wikipedia)', 'https://en.wikipedia.org/wiki/National_Assembly_(Eritrea)'],
        ['การเลือกตั้งในเอริเทรีย (Wikipedia)', 'Elections in Eritrea (Wikipedia)', 'https://en.wikipedia.org/wiki/Elections_in_Eritrea'],
        ['ผู้บริหารแคว้น (Wikipedia)', 'Regional administrators (Wikipedia)', 'https://en.wikipedia.org/wiki/Regional_Administrators_of_Eritrea'],
        ['แคว้นของเอริเทรีย (Wikipedia)', 'Regions of Eritrea (Wikipedia)', 'https://en.wikipedia.org/wiki/Regions_of_Eritrea']
      ]
    },

    sd: {
      wid: '729', cont: 'africa', regime: 'military', nameTh: 'ซูดาน', nameEn: 'Sudan', unitTh: 'รัฐ', unitEn: 'States', n: 19,
      bbox: [-6679, -157, -5194, 1096],
      lineTh: '18 รัฐ + อับเย · กองทัพสู้รบกับ RSF ตั้งแต่ปี 2023', lineEn: '18 states + Abyei · army at war with the RSF since 2023',
      whyTh: 'กองทัพยึดอำนาจในปี 2021 แล้วแตกหักกับกองกำลัง RSF จนเป็นสงครามตั้งแต่ เม.ย. 2023 แผนที่นี้ระบายตามฝ่ายที่คุมพื้นที่',
      whyEn: 'The military seized power in 2021, then went to war with the paramilitary RSF in April 2023. This map is coloured by who holds each state.',
      noteLbTh: 'สถานการณ์ ธ.ค. 2026', noteLbEn: 'Situation, Dec 2026',
      kinds: {
        army: { tone: 1, th: 'กองทัพคุม', en: 'Held by the army',
          txTh: 'อยู่ใต้รัฐบาลที่กองทัพเป็นแกนนำ ผู้ว่าการรัฐมาจากการแต่งตั้ง ไม่ได้มาจากการเลือกตั้ง',
          txEn: 'Under the army-led government. The state governor is appointed, not elected.' },
        fight: { tone: 5, th: 'แนวรบหลัก', en: 'Main front line',
          txTh: 'กองทัพกับ RSF และพันธมิตรยังสู้รบแย่งพื้นที่กันอยู่ ต่างฝ่ายต่างคุมบางส่วนของรัฐ',
          txEn: 'The army is still fighting the RSF and its allies here, and each side holds part of the state.' },
        rsf: { tone: 4, th: 'RSF คุมเป็นส่วนใหญ่', en: 'Mostly held by the RSF',
          txTh: 'RSF คุมพื้นที่ส่วนใหญ่ ผู้นำ RSF แต่งตั้งผู้ว่าการรัฐของฝ่ายตัวเองเมื่อ 17 พ.ย. 2026',
          txEn: 'The RSF holds most of the state. Its leader named his own state governor on 17 Nov 2026.' },
        abyei: { tone: 0, th: 'พื้นที่พิพาท', en: 'Disputed area',
          txTh: 'ซูดานและซูดานใต้อ้างสิทธิ์ทั้งคู่ มีกองกำลังสหประชาชาติ (UNISFA) ประจำอยู่ ต่ออายุภารกิจถึง พ.ย. 2027',
          txEn: 'Claimed by both Sudan and South Sudan. A UN force (UNISFA) is stationed here, with a mandate until Nov 2027.' }
      },
      creditTh: 'OCHA (CC BY-IGO)', creditEn: 'OCHA (CC BY-IGO)',
      borderTh: 'สีบอกฝ่ายที่คุมพื้นที่ส่วนใหญ่ของแต่ละรัฐ ณ ธ.ค. 2026 ไม่ใช่เส้นแนวรบจริงซึ่งเปลี่ยนได้ตลอด และไม่ได้วาดสามเหลี่ยมฮะลาอิบที่อียิปต์ปกครองอยู่',
      borderEn: 'Colours show who holds most of each state as of Dec 2026. They are not the exact front lines, which keep moving. The Hala\'ib Triangle, run by Egypt, is not drawn.',
      src: [
        ['ใครคุมพื้นที่ไหน 18 ธ.ค. 2026 (Anadolu)', 'Who holds what, 18 Dec 2026 (Anadolu)', 'https://www.aa.com.tr/en/africa/sudan-s-army-reports-advances-in-kordofan-blue-nile-as-defections-hit-rsf/4163991'],
        ['แผนที่การคุมพื้นที่ ต.ค. 2026 (Arabic Post)', 'Map of control, Oct 2026 (Arabic Post)', 'https://story360.arabicpost.net/sudan-map/index-en.html'],
        ['RSF ตั้งผู้ว่าการ 6 รัฐ (The Rio Times)', 'RSF names six governors (The Rio Times)', 'https://www.riotimesonline.com/sudan-paramilitary-names-6-darfur-governors/'],
        ['ภารกิจ UN ในอับเย (Radio Tamazuj)', 'UN mission in Abyei (Radio Tamazuj)', 'https://www.radiotamazuj.org/en/news/article/un-extends-abyei-peacekeeping-mandate-to-november-2027']
      ]
    },

    ml: {
      wid: '466', cont: 'africa', regime: 'military', nameTh: 'มาลี', nameEn: 'Mali', unitTh: 'แคว้น', unitEn: 'Regions', n: 20,
      bbox: [-9696, -425, -8236, 960],
      lineTh: '19 แคว้น + บามาโก · กองทัพคุมอำนาจตั้งแต่ปี 2020', lineEn: '19 regions + Bamako · military in power since 2020',
      whyTh: 'กองทัพรัฐประหารในปี 2020 และ 2021 ยุบพรรคการเมืองทั้งหมดเมื่อ พ.ค. 2025 แล้วให้ผู้นำอยู่ต่อได้โดยไม่ต้องเลือกตั้ง',
      whyEn: 'The military staged coups in 2020 and 2021, dissolved all political parties in May 2025, then let its leader stay on without an election.',
      noteLbTh: 'ข้อมูลแคว้น', noteLbEn: 'About this region',
      kinds: {
        reg: { tone: 1, th: 'แคว้นเดิม', en: 'Existing region',
          txTh: 'คณะรัฐมนตรีของรัฐบาลทหารเป็นผู้แต่งตั้งผู้ว่าการแคว้น',
          txEn: 'The regional governor is appointed by the military government\'s Council of Ministers.' },
        new: { tone: 2, th: 'แคว้นใหม่ปี 2023', en: 'New region (2023)',
          txTh: 'ยกฐานะเป็นแคว้นในปี 2023 คณะรัฐมนตรีของรัฐบาลทหารเป็นผู้แต่งตั้งผู้ว่าการ บางแคว้นได้นายพลเป็นผู้ว่าการ เช่น ดีโออีลาและกูเตียลา (ก.ค. 2026)',
          txEn: 'Became a region in 2023. The military government\'s Council of Ministers appoints the governor; Dioïla and Koutiala were given generals in Jul 2026.' },
        dist: { tone: 3, th: 'เขตนครหลวง', en: 'Capital district',
          txTh: 'แยกจากแคว้นทั้ง 19 และมีผู้ว่าการของตัวเอง',
          txEn: 'Separate from the 19 regions, with a governor of its own.' }
      },
      creditTh: 'IGM / OCHA (CC BY-IGO)', creditEn: 'IGM / OCHA (CC BY-IGO)',
      borderTh: 'สีบอกว่าใครคุมรัฐบาลกลาง ไม่ได้แปลว่ากองทัพคุมได้ทุกพื้นที่ ทางเหนือยังมีกลุ่มกบฏและกลุ่มติดอาวุธเคลื่อนไหวอยู่',
      borderEn: 'The colour shows who runs the central government. It does not mean the army controls every area: rebels and armed groups are still active in the north.',
      src: [
        ['อัสซีมี โกอิตา (Wikipedia)', 'Assimi Goïta (Wikipedia)', 'https://en.wikipedia.org/wiki/Assimi_Go%C3%AFta'],
        ['แต่งตั้งผู้ว่าการ ก.ค. 2026 (Alwihda Info)', 'Governors appointed, Jul 2026 (Alwihda Info, French)', 'https://www.alwihdainfo.com/mali-une-nouvelle-societe-pour-transformer-le-coton-local/'],
        ['แคว้นของมาลี (Wikipedia)', 'Regions of Mali (Wikipedia)', 'https://en.wikipedia.org/wiki/Regions_of_Mali'],
        ['เมืองกีดาล (Wikipedia)', 'Kidal (Wikipedia)', 'https://en.wikipedia.org/wiki/Kidal']
      ]
    },

    bf: {
      wid: '854', cont: 'africa', regime: 'military', nameTh: 'บูร์กินาฟาโซ', nameEn: 'Burkina Faso', unitTh: 'แคว้น', unitEn: 'Regions', n: 17,
      bbox: [-9100, 512, -8399, 1026],
      lineTh: '17 แคว้นหลังปรับเขตปี 2025 · กองทัพคุมอำนาจตั้งแต่ปี 2022', lineEn: '17 regions after the 2025 redrawing · military in power since 2022',
      whyTh: 'กองทัพรัฐประหารสองครั้งในปี 2022 ขยายเวลาอยู่ในอำนาจอีก 60 เดือนนับจาก ก.ค. 2024 และสั่งยุบพรรคการเมืองทั้งหมดเมื่อต้นปี 2026',
      whyEn: 'The military staged two coups in 2022, extended its rule by 60 months from Jul 2024, and ordered all political parties dissolved in early 2026.',
      noteLbTh: 'ข้อมูลแคว้น', noteLbEn: 'About this region',
      kinds: {
        old: { tone: 1, th: 'แคว้นเดิม เปลี่ยนชื่อ', en: 'Renamed region',
          txTh: 'คณะรัฐมนตรีเป็นผู้แต่งตั้งผู้ว่าการแคว้น เปลี่ยนจากชื่อภาษาฝรั่งเศสมาใช้ชื่อท้องถิ่นเมื่อ ก.ค. 2025',
          txEn: 'The Council of Ministers appoints the governor. The French name was replaced with a local one in Jul 2025.' },
        new: { tone: 2, th: 'แคว้นใหม่ปี 2025', en: 'New region (2025)',
          txTh: 'แยกจากแคว้นเดิมเมื่อ ก.ค. 2025 คณะรัฐมนตรีแต่งตั้งผู้ว่าการของแคว้นใหม่ทั้ง 4 แห่งเมื่อ 8 ต.ค. 2026',
          txEn: 'Split from an older region in Jul 2025. The Council of Ministers named governors for all four new regions on 8 Oct 2026.' }
      },
      creditTh: 'IGB / OCHA (CC BY-IGO)', creditEn: 'IGB / OCHA (CC BY-IGO)',
      borderTh: 'สีบอกว่าใครคุมรัฐบาลกลาง ไม่ได้แปลว่ากองทัพคุมได้ทุกพื้นที่',
      borderEn: 'The colour shows who runs the central government. It does not mean the army controls every area.',
      src: [
        ['แคว้นของบูร์กินาฟาโซ (Wikipedia)', 'Regions of Burkina Faso (Wikipedia)', 'https://en.wikipedia.org/wiki/Regions_of_Burkina_Faso'],
        ['อิบราฮิม ตราโอเร (Wikipedia)', 'Ibrahim Traoré (Wikipedia)', 'https://en.wikipedia.org/wiki/Ibrahim_Traor%C3%A9'],
        ['มติแต่งตั้งผู้ว่าการ 8 ต.ค. 2026 (Burkina 24)', 'Governors appointed, 8 Oct 2026 (Burkina 24, French)', 'https://burkina24.com/2026/10/08/compte-rendu-du-conseil-des-ministres-du-jeudi-08-octobre-2026/'],
        ['สภานิติบัญญัติชุดใหม่ (Wakat Séra)', 'New legislative assembly (Wakat Séra, French)', 'https://www.wakatsera.com/parlement-burkinabe-le-bureau-de-lalp-a-une-nouvelle-composition/']
      ]
    },

    ne: {
      wid: '562', cont: 'africa', regime: 'military', nameTh: 'ไนเจอร์', nameEn: 'Niger', unitTh: 'แคว้น', unitEn: 'Regions', n: 8,
      bbox: [-8597, -281, -7195, 820],
      lineTh: '7 แคว้น + นครหลวงนีอาเม · กองทัพคุมอำนาจตั้งแต่ปี 2023', lineEn: '7 regions + Niamey · military in power since 2023',
      whyTh: 'กองทัพยึดอำนาจเมื่อ ก.ค. 2023 ยุบพรรคการเมืองทั้งหมดเมื่อ มี.ค. 2025 และวางช่วงเปลี่ยนผ่านไว้ 5 ปี โดยยังไม่มีกำหนดเลือกตั้ง',
      whyEn: 'The military seized power in Jul 2023, dissolved all political parties in Mar 2025 and set a five-year transition with no election date.',
      noteLbTh: 'ข้อมูลแคว้น', noteLbEn: 'About this region',
      kinds: {
        reg: { tone: 1, th: 'แคว้น', en: 'Region',
          txTh: 'หลังรัฐประหาร หัวหน้าคณะทหารแต่งตั้งนายทหารและตำรวจเป็นผู้ว่าการแคว้น ส่วนสภาแคว้นที่เคยมาจากการเลือกตั้งถูกยุบในปี 2024',
          txEn: 'After the coup the junta leader appointed military and police officers as governors. The elected regional councils were dissolved in 2024.' },
        city: { tone: 3, th: 'นครหลวง', en: 'Capital',
          txTh: 'มีฐานะเท่าแคว้น ผู้ว่าการมาจากการแต่งตั้งของหัวหน้าคณะทหารเช่นเดียวกัน',
          txEn: 'It has the rank of a region, and its governor is also appointed by the junta leader.' }
      },
      creditTh: 'IGNN / OCHA (CC BY-IGO)', creditEn: 'IGNN / OCHA (CC BY-IGO)',
      borderTh: 'มีแผนแบ่งประเทศใหม่เป็น 19 แคว้น นำเสนอเมื่อ พ.ค. 2026 แต่ยังไม่พบประกาศใช้ แผนที่นี้จึงใช้เขตปัจจุบัน',
      borderEn: 'A plan to redraw the country into 19 regions was presented in May 2026, but no adoption has been found, so this map uses the current ones.',
      src: [
        ['ผู้นำสาบานตน ยุบพรรค มี.ค. 2025 (IDEA)', 'Leader sworn in, parties dissolved, Mar 2025 (IDEA)', 'https://www.idea.int/democracytracker/report/niger/march-2025'],
        ['สภาที่ปรึกษา มิ.ย. 2025 (IDEA)', 'Advisory council, Jun 2025 (IDEA)', 'https://www.idea.int/democracytracker/report/niger/june-2025'],
        ['ร่างแบ่ง 19 แคว้น พ.ค. 2026 (Le Sahel)', 'Draft plan for 19 regions, May 2026 (Le Sahel, French)', 'https://www.lesahel.org/presentation-du-projet-de-redecoupage-administratif-le-niger-redessine-sa-carte-administrative-avec-19-regions-82-departements-255-communes-et-15-arrondissements-communaux/'],
        ['ยุบสภาแคว้น 2024 (Niamey Info)', 'Regional councils abolished, 2024 (Niamey Info, French)', 'https://niameyinfo.com/niger-le-gouvernement-supprime-les-regions-collectivites-territoriales/'],
        ['ตั้งนายทหารเป็นผู้ว่าการ 2023 (Tchadinfos)', 'Officers named governors, 2023 (Tchadinfos, French)', 'https://tchadinfos.com/2023/08/02/niger-le-president-du-cnsp-nomme-des-officiers-superieurs-de-larmee-comme-gouverneurs-des-regions/']
      ]
    },

    gw: {
      wid: '624', cont: 'africa', regime: 'military', nameTh: 'กินี-บิสเซา', nameEn: 'Guinea-Bissau', unitTh: 'แคว้น', unitEn: 'Regions', n: 9,
      bbox: [-10092, 731, -9820, 896],
      lineTh: '8 แคว้น + บิสเซา · กองทัพยึดอำนาจเมื่อ พ.ย. 2025', lineEn: '8 regions + Bissau · military takeover in Nov 2025',
      tagTh: 'ยังไม่มีการเลือกตั้งหลังรัฐประหาร', tagEn: 'No election since the coup',
      whyTh: 'กองทัพยึดอำนาจเมื่อ 26 พ.ย. 2025 หนึ่งวันก่อนประกาศผลเลือกตั้ง แล้วเลื่อนการเลือกตั้งรอบใหม่ไปเป็น 26 พ.ย. 2028',
      whyEn: 'The military seized power on 26 Nov 2025, a day before election results were due, then moved the next election to 26 Nov 2028.',
      noteLbTh: 'ข้อมูลแคว้น', noteLbEn: 'About this region',
      kinds: {
        reg: { tone: 1, th: 'แคว้น', en: 'Region',
          txTh: 'ผู้ว่าการแคว้นเป็นผู้แทนสูงสุดของรัฐบาลกลางในพื้นที่',
          txEn: 'The regional governor is the central government\'s top representative in the area.' },
        sector: { tone: 3, th: 'เขตปกครองตนเอง', en: 'Autonomous sector',
          txTh: 'เมืองหลวงแยกเป็นเขตของตัวเอง ไม่ขึ้นกับแคว้นใด รัฐบาลเปลี่ยนผ่านแต่งตั้งนายกเทศมนตรีคนใหม่เมื่อ ต.ค. 2026',
          txEn: 'The capital is a sector of its own, outside the regions. The transitional government named a new mayor in Oct 2026.' }
      },
      creditTh: 'UN SALB / OCHA (CC BY-IGO)', creditEn: 'UN SALB / OCHA (CC BY-IGO)',
      src: [
        ['เลื่อนเลือกตั้งไปปี 2028 (The Rio Times)', 'Elections postponed to 2028 (The Rio Times)', 'https://www.riotimesonline.com/guinea-bissau-junta-delays-election-to-2028/'],
        ['ประชามติ ส.ค. 2026 (Wikipedia)', 'August 2026 referendum (Wikipedia)', 'https://en.wikipedia.org/wiki/2026_Guinea-Bissau_constitutional_referendum'],
        ['รัฐประหาร พ.ย. 2025 (Wikipedia)', 'November 2025 coup (Wikipedia)', 'https://en.wikipedia.org/wiki/2025_Guinea-Bissau_coup_d%27%C3%A9tat'],
        ['ตั้งผู้บริหารกรุงบิสเซา ต.ค. 2026 (Executive Digest)', 'New Bissau mayor, Oct 2026 (Executive Digest, Portuguese)', 'https://executivedigest.sapo.pt/?p=821978']
      ]
    },

    mg: {
      wid: '450', cont: 'africa', regime: 'military', nameTh: 'มาดากัสการ์', nameEn: 'Madagascar', unitTh: 'แคว้น', unitEn: 'Regions', n: 24,
      bbox: [-4786, 2930, -4139, 4212],
      lineTh: '24 แคว้น · กองทัพยึดอำนาจเมื่อ ต.ค. 2025', lineEn: '24 regions · military takeover in Oct 2025',
      tagTh: 'ยังไม่มีการเลือกตั้งหลังรัฐประหาร', tagEn: 'No election since the coup',
      whyTh: 'กองทัพเข้ายึดอำนาจเมื่อ ต.ค. 2025 หลังการประท้วงใหญ่ และยังไม่ประกาศวันเลือกตั้งประธานาธิบดีอย่างเป็นทางการ',
      whyEn: 'The military took power in Oct 2025 after mass protests, and no official date has been set for a presidential election.',
      noteLbTh: 'ข้อมูลแคว้น', noteLbEn: 'About this region',
      kinds: {
        reg: { tone: 1, th: 'แคว้น', en: 'Region',
          txTh: 'รัฐธรรมนูญกำหนดให้หัวหน้าแคว้นมาจากการเลือกตั้ง แต่หลังรัฐประหารรัฐบาลยกเลิกผู้ว่าการชุดเดิม แล้วทยอยแต่งตั้งหัวหน้าแคว้นชั่วคราวตั้งแต่ ธ.ค. 2025 ระหว่างรอเลือกตั้ง',
          txEn: 'The constitution says heads of region are elected. After the coup the government revoked the previous governors and, since Dec 2025, has been appointing interim heads until elections are held.' }
      },
      creditTh: 'BNGRC / OCHA ผ่าน geoBoundaries (CC BY 3.0 IGO)', creditEn: 'BNGRC / OCHA via geoBoundaries (CC BY 3.0 IGO)',
      src: [
        ['มิคาเอล รันเดรียนิรินา (Wikipedia)', 'Michael Randrianirina (Wikipedia)', 'https://en.wikipedia.org/wiki/Michael_Randrianirina'],
        ['แผนประชามติและเลือกตั้ง (The Rio Times)', 'Referendum and election plans (The Rio Times)', 'https://www.riotimesonline.com/madagascar-court-allows-constitutional-referendum-before-presidential-vote/'],
        ['ตั้งหัวหน้าแคว้นชั่วคราว ธ.ค. 2025 (Newsmada)', 'Interim heads of region, Dec 2025 (Newsmada, French)', 'https://newsmada.com/2025/12/04/ministere-de-linterieur-les-chefs-de-region-sont-nommes-a-titre-provisoire/'],
        ['แคว้นของมาดากัสการ์ (Wikipedia)', 'Regions of Madagascar (Wikipedia)', 'https://en.wikipedia.org/wiki/Regions_of_Madagascar']
      ]
    },

    /* ---------------- ชุดที่สาม: 16 ประเทศระบอบพิเศษ (สมบูรณาญาสิทธิ์ / รัฐศาสนา / เปลี่ยนผ่าน) ---------------- */
    sa: {
      wid: '682', regime: 'monarchy', nameTh: 'ซาอุดีอาระเบีย', nameEn: 'Saudi Arabia', unitTh: 'แคว้น', unitEn: 'Provinces', n: 13,
      bbox: [-5549, -1144, -3682, 394],
      lineTh: '13 แคว้น (149 เขตผู้ว่าการ) · สมบูรณาญาสิทธิ์', lineEn: '13 provinces (149 governorates) · absolute monarchy',
      tagTh: 'ไม่มีเลือกตั้งระดับชาติ', tagEn: 'No national vote',
      whyTh: 'ประชาชนไม่ได้เลือกผู้นำหรือสภาชูราระดับชาติ กษัตริย์ทรงแต่งตั้งผู้ว่าการแคว้นทั้ง 13 แห่งโดยตรง',
      whyEn: 'Voters do not elect national leaders or the Shura Council. The king appoints all 13 provincial governors.',
      noteLbTh: 'ข้อมูลแคว้น', noteLbEn: 'About this province',
      kinds: {
        cap: { tone: 3, th: 'แคว้นเมืองหลวง', en: 'Capital province',
          txTh: 'ที่ตั้งกรุงริยาดและศูนย์กลางรัฐบาล ผู้ว่าการแคว้นเป็นเจ้าชายในราชวงศ์ที่กษัตริย์ทรงแต่งตั้ง',
          txEn: 'Home to Riyadh, the national capital. Governed by a royal governor appointed by the king.' },
        holy: { tone: 2, th: 'แคว้นเมืองศักดิ์สิทธิ์', en: 'Holy city province',
          txTh: 'แคว้นที่ตั้งนครศักดิ์สิทธิ์มักกะฮ์หรือมะดีนะฮ์ กษัตริย์ทรงแต่งตั้งผู้ว่าการแคว้นและสภาแคว้น',
          txEn: 'Province of the holy cities of Makkah or Madinah. The king appoints its governor and provincial council.' },
        reg: { tone: 1, th: 'แคว้น (Emirate)', en: 'Province',
          txTh: 'บริหารโดยผู้ว่าการแคว้น (เอมีร์) ที่กษัตริย์ทรงแต่งตั้ง พร้อมสภาแคว้นที่แต่งตั้งจากข้าราชการและตัวแทนท้องถิ่น',
          txEn: 'Led by a governor (emir) appointed by the king, assisted by an appointed provincial council.' }
      },
      creditTh: 'geoBoundaries ADM1/ADM2 (CC BY 4.0)', creditEn: 'geoBoundaries ADM1/ADM2 (CC BY 4.0)',
      src: [['การเลือกตั้งในซาอุดีอาระเบีย (Wikipedia)', 'Elections in Saudi Arabia (Wikipedia)', 'https://en.wikipedia.org/wiki/Elections_in_Saudi_Arabia']]
    },

    ae: {
      wid: '784', regime: 'monarchy', nameTh: 'สหรัฐอาหรับเอมิเรตส์', nameEn: 'United Arab Emirates', unitTh: 'รัฐเอมิเรต', unitEn: 'Emirates', n: 7,
      bbox: [-4043, -530, -3616, -195],
      lineTh: '7 รัฐเอมิเรต · สหพันธรัฐกษัตริย์ (ไม่มีพรรคการเมือง)', lineEn: '7 emirates · federal ruling monarchy (no political parties)',
      tagTh: 'เลือกตั้งครึ่งสภา (คัดรายชื่อ)', tagEn: 'Half elected (selected voters)',
      whyTh: 'แต่ละเอมิเรตปกครองโดยเจ้าผู้ครองที่สืบทอดในราชวงศ์ การเลือกตั้งสภาแห่งชาติสหพันธรัฐจำกัดเฉพาะผู้มีชื่อที่รัฐคัดเลือก และไม่มีพรรคการเมือง',
      whyEn: 'Each emirate is ruled by a hereditary monarch. Federal National Council elections use a state-selected electoral college with no parties.',
      noteLbTh: 'ข้อมูลเอมิเรต', noteLbEn: 'About this emirate',
      kinds: {
        cap: { tone: 3, th: 'เอมิเรตเมืองหลวง', en: 'Capital emirate',
          txTh: 'เอมิเรตที่ใหญ่ที่สุดและที่ตั้งเมืองหลวง ตามธรรมเนียมเจ้าผู้ครองอาบูดาบีดำรงตำแหน่งประธานาธิบดีสหพันธรัฐ',
          txEn: 'Largest emirate and seat of the federal capital. By custom its ruler serves as UAE president.' },
        hub: { tone: 2, th: 'เอมิเรตศูนย์กลางเศรษฐกิจ', en: 'Commercial hub emirate',
          txTh: 'ปกครองโดยราชวงศ์อัลมักตูม ตามธรรมเนียมเจ้าผู้ครองดูไบดำรงตำแหน่งนายกรัฐมนตรีสหพันธรัฐ',
          txEn: 'Ruled by the Al Maktoum family. By custom the ruler of Dubai serves as UAE prime minister.' },
        reg: { tone: 1, th: 'รัฐเอมิเรต', en: 'Emirate',
          txTh: 'มีเจ้าผู้ครองเอมิเรตสืบทอดในราชวงศ์ของตน และร่วมเป็นสมาชิกสภาสูงสุดแห่งสหพันธรัฐ',
          txEn: 'Governed by its own hereditary ruling family, with a seat on the Federal Supreme Council.' }
      },
      creditTh: 'geoBoundaries ADM1 · OpenStreetMap (ODbL)', creditEn: 'geoBoundaries ADM1 · OpenStreetMap (ODbL)',
      src: [['สภาแห่งชาติสหพันธรัฐ UAE (Wikipedia)', 'Federal National Council (Wikipedia)', 'https://en.wikipedia.org/wiki/Federal_National_Council']]
    },

    qa: {
      wid: '634', regime: 'monarchy', nameTh: 'กาตาร์', nameEn: 'Qatar', unitTh: 'เทศบาล', unitEn: 'Municipalities', n: 8,
      bbox: [-4116, -539, -4034, -373],
      lineTh: '8 เทศบาล (90 โซน) · แต่งตั้งสภาชูราทั้งหมดตั้งแต่ปี 2024', lineEn: '8 municipalities (90 zones) · Shura Council fully appointed since 2024',
      tagTh: 'แต่งตั้งทั้งสภา', tagEn: 'All appointed',
      whyTh: 'ประชามติปี 2024 ยกเลิกการเลือกตั้งสภาชูราให้กลับไปแต่งตั้งทั้งหมดโดยเอมีร์ เหลือเพียงสภาเทศบาลกลางที่ปรึกษาที่มาจากการเลือกตั้ง',
      whyEn: 'A 2024 referendum ended Shura Council elections so all members are appointed by the emir; only an advisory municipal council is elected.',
      noteLbTh: 'ข้อมูลเทศบาล', noteLbEn: 'About this municipality',
      kinds: {
        cap: { tone: 3, th: 'เทศบาลเมืองหลวง', en: 'Capital municipality',
          txTh: 'กรุงโดฮา ศูนย์กลางรัฐบาลและการปกครอง บริหารภายใต้กระทรวงเทศบาลของรัฐบาลกลาง',
          txEn: 'Doha, the national capital, administered under the Ministry of Municipality.' },
        reg: { tone: 1, th: 'เทศบาล (Baladiyah)', en: 'Municipality',
          txTh: 'เขตบริหารท้องถิ่นภายใต้กระทรวงเทศบาล มีผู้แทนในสภาเทศบาลกลางเพื่อให้คำปรึกษาเรื่องสาธารณูปโภค',
          txEn: 'Local administrative municipality under the central ministry, represented on the advisory Central Municipal Council.' }
      },
      creditTh: 'geoBoundaries ADM1/ADM2', creditEn: 'geoBoundaries ADM1/ADM2',
      src: [['ประชามติกาตาร์ 2024 (Wikipedia)', '2024 Qatari constitutional referendum (Wikipedia)', 'https://en.wikipedia.org/wiki/2024_Qatari_constitutional_referendum']]
    },

    kw: {
      wid: '414', regime: 'monarchy', nameTh: 'คูเวต', nameEn: 'Kuwait', unitTh: 'เขตผู้ว่าการ', unitEn: 'Governorates', n: 6,
      bbox: [-4488, -936, -4320, -774],
      lineTh: '6 เขตผู้ว่าการ (138 ย่าน/เขต) · ยุบสภาและระงับรัฐธรรมนูญชั่วคราวตั้งแต่ พ.ค. 2024', lineEn: '6 governorates (138 areas) · parliament dissolved since May 2024',
      tagTh: 'ระงับรัฐสภา 4 ปี', tagEn: 'Parliament suspended',
      whyTh: 'เอมีร์ทรงยุบสภาแห่งชาติและระงับบางมาตราของรัฐธรรมนูญเป็นเวลาไม่เกิน 4 ปีตั้งแต่ พ.ค. 2024 จึงไม่มีสภาที่มาจากการเลือกตั้งในปัจจุบัน',
      whyEn: 'The emir dissolved the National Assembly and suspended parts of the constitution for up to four years in May 2024.',
      noteLbTh: 'ข้อมูลเขตผู้ว่าการ', noteLbEn: 'About this governorate',
      kinds: {
        cap: { tone: 3, th: 'เขตเมืองหลวง', en: 'Capital governorate',
          txTh: 'ที่ตั้งกรุงคูเวตซิตีและหน่วยงานรัฐบาลกลาง ผู้ว่าการมาจากการแต่งตั้งของเอมีร์',
          txEn: 'Home to Kuwait City and central ministries; its governor is appointed by the emir.' },
        reg: { tone: 1, th: 'เขตผู้ว่าการ', en: 'Governorate',
          txTh: 'บริหารโดยผู้ว่าการที่เอมีร์ทรงแต่งตั้งตามคำแนะนำของนายกรัฐมนตรี มีวาระ 4 ปี',
          txEn: 'Administered by a governor appointed by the emir on the prime minister\'s recommendation.' }
      },
      creditTh: 'geoBoundaries ADM1/ADM2', creditEn: 'geoBoundaries ADM1/ADM2',
      src: [['การเมืองคูเวต (Wikipedia)', 'Politics of Kuwait (Wikipedia)', 'https://en.wikipedia.org/wiki/Politics_of_Kuwait']]
    },

    om: {
      wid: '512', regime: 'monarchy', nameTh: 'โอมาน', nameEn: 'Oman', unitTh: 'เขตผู้ว่าการ', unitEn: 'Governorates', n: 11,
      bbox: [-4005, -562, -3310, 368],
      lineTh: '11 เขตผู้ว่าการ (63 อำเภอ) · สุลต่านทรงกุมอำนาจบริหาร ไม่มีพรรคการเมือง', lineEn: '11 governorates (63 wilayats) · ruling sultanate, no political parties',
      tagTh: 'สภาที่ปรึกษา (ไร้พรรค)', tagEn: 'Advisory assembly (no parties)',
      whyTh: 'สุลต่านทรงเป็นทั้งประมุขและนายกรัฐมนตรี ประชาชนเลือกสมาชิกสภาชูราที่ปรึกษาเป็นรายบุคคลโดยห้ามตั้งพรรคการเมือง',
      whyEn: 'The sultan is both head of state and prime minister. Citizens elect individuals to a consultative Shura Council with no parties.',
      noteLbTh: 'ข้อมูลเขตผู้ว่าการ', noteLbEn: 'About this governorate',
      kinds: {
        cap: { tone: 3, th: 'เขตเมืองหลวง', en: 'Capital governorate',
          txTh: 'กรุงมัสกัต มีผู้ว่าการระดับรัฐมนตรีที่สุลต่านทรงแต่งตั้งดูแลโดยตรง',
          txEn: 'Muscat, administered by a minister-rank governor appointed by the sultan.' },
        reg: { tone: 1, th: 'เขตผู้ว่าการ (Muhafazah)', en: 'Governorate',
          txTh: 'บริหารโดยผู้ว่าการที่สุลต่านทรงแต่งตั้ง แบ่งย่อยเป็นอำเภอ (Wilayat) ที่มีข้าหลวง (Wali) ประจำเขต',
          txEn: 'Led by a sultan-appointed governor and subdivided into wilayats run by appointed walis.' }
      },
      creditTh: 'geoBoundaries ADM1/ADM2', creditEn: 'geoBoundaries ADM1/ADM2',
      src: [['เลือกตั้งโอมาน 2023 (Wikipedia)', '2023 Omani general election (Wikipedia)', 'https://en.wikipedia.org/wiki/2023_Omani_general_election']]
    },

    bh: {
      wid: '048', regime: 'monarchy', nameTh: 'บาห์เรน', nameEn: 'Bahrain', unitTh: 'เขตผู้ว่าการ', unitEn: 'Governorates', n: 4,
      bbox: [-4149, -556, -4109, -480],
      lineTh: '4 เขตผู้ว่าการ · กษัตริย์ทรงแต่งตั้งรัฐบาลและวุฒิสภา พรรคฝ่ายค้านหลักถูกยุบ', lineEn: '4 governorates · king appoints cabinet & upper house; main opposition banned',
      tagTh: 'ฝ่ายค้านหลักถูกห้าม', tagEn: 'Main opposition banned',
      whyTh: 'มีการเลือกตั้งสภาผู้แทนราษฎร 40 ที่นั่ง แต่พรรคฝ่ายค้านหลักถูกสั่งยุบและห้ามลงสมัคร ส่วนรัฐบาลและสภาสูงมาจากการแต่งตั้งของกษัตริย์',
      whyEn: 'An elected 40-seat lower house exists, but major opposition societies are dissolved and barred; the king appoints the cabinet and upper house.',
      noteLbTh: 'ข้อมูลเขตผู้ว่าการ', noteLbEn: 'About this governorate',
      kinds: {
        cap: { tone: 3, th: 'เขตเมืองหลวง', en: 'Capital governorate',
          txTh: 'ครอบคลุมกรุงมานามา ศูนย์กลางการปกครองและการเงิน ผู้ว่าการมาจากการแต่งตั้งของกษัตริย์',
          txEn: 'Covers Manama, the national capital, under a governor appointed by the king.' },
        reg: { tone: 1, th: 'เขตผู้ว่าการ', en: 'Governorate',
          txTh: 'ผู้ว่าการมาจากการแต่งตั้งของรัฐบาลกลาง โดยมีสภาเทศบาลท้องถิ่นทำหน้าที่ประสานงานบริการชุมชน',
          txEn: 'Led by a centrally appointed governor alongside a local municipal council.' }
      },
      creditTh: 'geoBoundaries ADM1', creditEn: 'geoBoundaries ADM1',
      src: [['เลือกตั้งบาห์เรน 2022 (Wikipedia)', '2022 Bahraini general election (Wikipedia)', 'https://en.wikipedia.org/wiki/2022_Bahraini_general_election']]
    },

    bn: {
      wid: '096', regime: 'monarchy', nameTh: 'บรูไน', nameEn: 'Brunei', unitTh: 'เขต', unitEn: 'Districts', n: 4,
      bbox: [1495, 1416, 1610, 1510],
      lineTh: '4 เขต (38 ตำบล/มูกิม) · สมบูรณาญาสิทธิ์ ไม่มีการเลือกตั้งระดับชาติตั้งแต่ปี 1962', lineEn: '4 districts (38 mukims) · absolute monarchy, no national vote since 1962',
      tagTh: 'ไม่มีเลือกตั้งระดับชาติ', tagEn: 'No national vote',
      whyTh: 'สุลต่านทรงเป็นทั้งประมุขและนายกรัฐมนตรี สภานิติบัญญัติมาจากการแต่งตั้งทั้งหมด ไม่มีการเลือกตั้งระดับชาติตั้งแต่ปี 1962',
      whyEn: 'The sultan is both head of state and prime minister; the Legislative Council is appointed, with no national election since 1962.',
      noteLbTh: 'ข้อมูลเขต', noteLbEn: 'About this district',
      kinds: {
        cap: { tone: 3, th: 'เขตเมืองหลวง', en: 'Capital district',
          txTh: 'ที่ตั้งกรุงบันดาร์เสรีเบกาวัน เขตที่มีประชากรมากที่สุด บริหารโดยนายอำเภอที่กระทรวงมหาดไทยแต่งตั้ง',
          txEn: 'Home to Bandar Seri Begawan, the capital, run by a district officer under the Ministry of Home Affairs.' },
        reg: { tone: 1, th: 'เขต (Daerah)', en: 'District',
          txTh: 'บริหารโดยสำนักงานเขตภายใต้กระทรวงมหาดไทย แบ่งย่อยเป็นตำบล (Mukim) และหมู่บ้าน (Kampong)',
          txEn: 'Administered by a district office under the Ministry of Home Affairs, divided into mukims and kampongs.' }
      },
      creditTh: 'geoBoundaries ADM1/ADM2', creditEn: 'geoBoundaries ADM1/ADM2',
      src: [['การเมืองบรูไน (Wikipedia)', 'Politics of Brunei (Wikipedia)', 'https://en.wikipedia.org/wiki/Politics_of_Brunei']]
    },

    af: {
      wid: '004', regime: 'theocracy', nameTh: 'อัฟกานิสถาน', nameEn: 'Afghanistan', unitTh: 'จังหวัด', unitEn: 'Provinces', n: 34,
      bbox: [-3246, -1837, -1976, -858],
      lineTh: '34 จังหวัด (398 อำเภอ) · รัฐศาสนาภายใต้กลุ่มตอลิบานตั้งแต่ ส.ค. 2021', lineEn: '34 provinces (398 districts) · Taliban theocratic emirate since Aug 2021',
      tagTh: 'ไม่มีเลือกตั้งและไม่มีรัฐสภา', tagEn: 'No elections or parliament',
      whyTh: 'กลุ่มตอลิบานยึดอำนาจในเดือน ส.ค. 2021 ยกเลิกรัฐธรรมนูญและรัฐสภา ผู้นำสูงสุดแต่งตั้งคณะรัฐมนตรีและผู้ว่าการจังหวัดทั้งหมด',
      whyEn: 'The Taliban took power in Aug 2021, abolished the constitution and parliament, and the Supreme Leader appoints all ministers and governors.',
      noteLbTh: 'ข้อมูลจังหวัด', noteLbEn: 'About this province',
      kinds: {
        cap: { tone: 3, th: 'จังหวัดเมืองหลวง', en: 'Capital province',
          txTh: 'ที่ตั้งกรุงคาบูลและกระทรวงหลักของรัฐบาลตอลิบาน ผู้ว่าการจังหวัดมาจากการแต่งตั้งของผู้นำสูงสุด',
          txEn: 'Home to Kabul and central ministries; its governor is appointed by the Supreme Leader.' },
        core: { tone: 2, th: 'ศูนย์กลางผู้นำสูงสุด', en: 'Supreme Leader seat',
          txTh: 'กันดาฮาร์เป็นฐานที่มั่นหลักและที่พำนักของผู้นำสูงสุดตอลิบาน ซึ่งออกคำสั่งนโยบายระดับชาติจากที่นี่',
          txEn: 'Kandahar is the ideological base and seat of the Taliban Supreme Leader.' },
        reg: { tone: 1, th: 'จังหวัด (Wilayat)', en: 'Province',
          txTh: 'บริหารโดยผู้ว่าการจังหวัดและสภาอุละมาอ์ระดับจังหวัดที่ผู้นำสูงสุดแต่งตั้ง',
          txEn: 'Led by a provincial governor and clerical council appointed by the Supreme Leader.' }
      },
      creditTh: 'geoBoundaries ADM1/ADM2', creditEn: 'geoBoundaries ADM1/ADM2',
      src: [['เอมิเรตอิสลามอัฟกานิสถาน (Wikipedia)', 'Taliban government of Afghanistan (Wikipedia)', 'https://en.wikipedia.org/wiki/Islamic_Emirate_of_Afghanistan']]
    },

    sy: {
      wid: '760', regime: 'transition', nameTh: 'ซีเรีย', nameEn: 'Syria', unitTh: 'เขตผู้ว่าการ', unitEn: 'Governorates', n: 14,
      bbox: [-5457, -1705, -4856, -1164],
      lineTh: '14 เขตผู้ว่าการ (61 อำเภอ) · รัฐบาลเปลี่ยนผ่านหลังการล่มสลายของระบอบอัสซาด', lineEn: '14 governorates (61 districts) · transitional government after Assad\'s fall',
      tagTh: 'รัฐบาลเปลี่ยนผ่าน', tagEn: 'Transitional rule',
      whyTh: 'หลังระบอบอัสซาดล่มสลายเมื่อ ธ.ค. 2024 ซีเรียอยู่ภายใต้รัฐบาลเปลี่ยนผ่านและประกาศรัฐธรรมนูญชั่วคราว รอจัดการเลือกตั้งทั่วไปตามกรอบเปลี่ยนผ่าน',
      whyEn: 'Following the fall of the Assad regime in Dec 2024, Syria is under a transitional government pending future nationwide elections.',
      noteLbTh: 'ข้อมูลเขตผู้ว่าการ', noteLbEn: 'About this governorate',
      kinds: {
        cap: { tone: 3, th: 'เขตเมืองหลวง', en: 'Capital governorate',
          txTh: 'กรุงดามัสกัส ศูนย์กลางรัฐบาลเปลี่ยนผ่าน ผู้ว่าการมาจากการแต่งตั้งของประธานาธิบดีเปลี่ยนผ่าน',
          txEn: 'Damascus, seat of the transitional government, with an appointed governor.' },
        reg: { tone: 1, th: 'เขตผู้ว่าการ (Muhafazah)', en: 'Governorate',
          txTh: 'ผู้ว่าการมาจากการแต่งตั้งของรัฐบาลกลางเปลี่ยนผ่าน บางพื้นที่ทางตะวันออกเฉียงเหนือและใต้ยังคงอยู่ระหว่างการบูรณาการอำนาจบริหาร',
          txEn: 'Governors are appointed by the transitional leadership, while full administrative integration across all regions remains ongoing.' }
      },
      creditTh: 'geoBoundaries ADM1/ADM2', creditEn: 'geoBoundaries ADM1/ADM2',
      borderTh: 'เส้นเขตแดนแสดงเขตผู้ว่าการตามกรอบทางการ บางพื้นที่ภาคเหนือและตะวันออกเฉียงเหนือมีสถานะการควบคุมพิเศษระหว่างเปลี่ยนผ่าน',
      borderEn: 'Borders show official governorates; parts of the north and northeast remain under transitional security arrangements.',
      src: [['รัฐบาลเปลี่ยนผ่านซีเรีย (Wikipedia)', 'Syrian transitional government (Wikipedia)', 'https://en.wikipedia.org/wiki/Syrian_transitional_government']]
    },

    ye: {
      wid: '887', regime: 'transition', nameTh: 'เยเมน', nameEn: 'Yemen', unitTh: 'เขตผู้ว่าการ', unitEn: 'Governorates', n: 22,
      bbox: [-4844, 148, -3780, 782],
      lineTh: '22 เขตผู้ว่าการ (335 อำเภอ) · สงครามกลางเมืองและแบ่งอำนาจปกครอง', lineEn: '22 governorates (335 districts) · civil war and divided control',
      tagTh: 'สงครามกลางเมือง', tagEn: 'Civil war',
      whyTh: 'ไม่มีการเลือกตั้งระดับชาติตั้งแต่ปี 2012 พื้นที่ประเทศแบ่งการควบคุมระหว่างกลุ่มฮูตีในภาคเหนือกับรัฐบาลที่นานาชาติรับรองในภาคใต้',
      whyEn: 'No national election has been held since 2012; territorial control is split between the Houthi movement in the north and the internationally recognized government in the south.',
      noteLbTh: 'ข้อมูลเขตผู้ว่าการ', noteLbEn: 'About this governorate',
      kinds: {
        cap: { tone: 3, th: 'กรุงซานา (เมืองหลวงตามรัฐธรรมนูญ)', en: 'Constitutional capital',
          txTh: 'เมืองหลวงตามรัฐธรรมนูญ ปัจจุบันอยู่ภายใต้การควบคุมของกลุ่มฮูตีตั้งแต่ปี 2014',
          txEn: 'Constitutional capital, held by the Houthi movement since 2014.' },
        south: { tone: 2, th: 'เมืองหลวงชั่วคราว (เอเดน)', en: 'Interim capital (Aden)',
          txTh: 'ที่ตั้งชั่วคราวของสภาผู้นำประธานาธิบดีและรัฐบาลเยเมนที่นานาชาติรับรอง',
          txEn: 'Interim seat of the internationally recognized Presidential Leadership Council.' },
        reg: { tone: 1, th: 'เขตผู้ว่าการ', en: 'Governorate',
          txTh: 'การปกครองจริงขึ้นกับฝ่ายที่ควบคุมพื้นที่ในแต่ละเขตผู้ว่าการระหว่างความขัดแย้ง',
          txEn: 'Effective local administration depends on the faction controlling each governorate during the conflict.' }
      },
      creditTh: 'geoBoundaries ADM1/ADM2', creditEn: 'geoBoundaries ADM1/ADM2',
      borderTh: 'แสดงเส้นเขตผู้ว่าการทางการทั้ง 22 แห่ง สีไม่ได้จำแนกแนวรบทางทหารที่เปลี่ยนแปลงตลอดเวลา',
      borderEn: 'Shows the 22 official governorates; colours do not depict shifting military frontlines.',
      src: [['สงครามกลางเมืองเยเมน (Wikipedia)', 'Yemeni civil war (Wikipedia)', 'https://en.wikipedia.org/wiki/Yemeni_civil_war_(2014%E2%80%93present)']]
    },

    ps: {
      wid: '275', regime: 'transition', nameTh: 'ปาเลสไตน์', nameEn: 'Palestine', unitTh: 'พื้นที่', unitEn: 'Territories', n: 2,
      bbox: [-5581, -1190, -5460, -1050],
      lineTh: '2 พื้นที่ (เวสต์แบงก์ & ฉนวนกาซา · 16 เขตผู้ว่าการ) · เลื่อนเลือกตั้งระดับชาติตั้งแต่ปี 2021', lineEn: '2 territories (West Bank & Gaza · 16 governorates) · national vote postponed since 2021',
      tagTh: 'เลื่อนเลือกตั้งระดับชาติ', tagEn: 'National vote postponed',
      whyTh: 'ไม่มีการเลือกตั้งสภาหรือประธานาธิบดีตั้งแต่ปี 2005–2006 การบริหารแบ่งแยกระหว่างองค์การบริหารปาเลสไตน์ในเวสต์แบงก์กับสถานการณ์ความขัดแย้งในฉนวนกาซา',
      whyEn: 'No presidential or parliamentary election has been held since 2005–2006; governance is split between the Palestinian Authority in the West Bank and conflict in Gaza.',
      noteLbTh: 'ข้อมูลพื้นที่', noteLbEn: 'About this territory',
      kinds: {
        wb: { tone: 1, th: 'เวสต์แบงก์ (11 เขตผู้ว่าการ)', en: 'West Bank (11 governorates)',
          txTh: 'องค์การบริหารปาเลสไตน์ (PA) บริหารพลเรือนในเขต A และ B ขณะที่อิสราเอลควบคุมความมั่นคงและเขต C (คลิกดู 11 เขตผู้ว่าการด้านล่าง)',
          txEn: 'The Palestinian Authority administers civil affairs in Areas A and B while Israel controls security and Area C (see 11 governorates below).' },
        gaza: { tone: 2, th: 'ฉนวนกาซา (5 เขตผู้ว่าการ)', en: 'Gaza Strip (5 governorates)',
          txTh: 'พื้นที่ชายฝั่งทะเลเมดิเตอร์เรเนียน 5 เขตผู้ว่าการ ซึ่งเผชิญสงครามและการพลัดถิ่นอย่างรุนแรงตั้งแต่ ต.ค. 2023',
          txEn: 'Coastal territory of 5 governorates severely affected by war and displacement since Oct 2023.' }
      },
      creditTh: 'geoBoundaries ADM1/ADM2', creditEn: 'geoBoundaries ADM1/ADM2',
      src: [['การเลือกตั้งในปาเลสไตน์ (Wikipedia)', 'Elections in Palestine (Wikipedia)', 'https://en.wikipedia.org/wiki/Elections_in_Palestine']]
    },

    ly: {
      wid: '434', cont: 'africa', regime: 'transition', nameTh: 'ลิเบีย', nameEn: 'Libya', unitTh: 'เขต (Shabiyah)', unitEn: 'Districts', n: 22,
      bbox: [-7790, -1256, -6383, 103],
      lineTh: '22 เขต · รัฐบาลคู่ขนานตะวันตก–ตะวันออก เลื่อนเลือกตั้งตั้งแต่ปี 2021', lineEn: '22 districts · rival west/east governments, elections delayed since 2021',
      tagTh: 'สองรัฐบาลคู่ขนาน', tagEn: 'Rival governments',
      whyTh: 'การเลือกตั้งระดับชาติถูกเลื่อนอย่างไม่มีกำหนดตั้งแต่ ธ.ค. 2021 โดยมีรัฐบาลเอกภาพแห่งชาติในตริโปลี (ตะวันตก) และรัฐบาลฝั่งสภาผู้แทนราษฎรในเบงกาซี (ตะวันออก)',
      whyEn: 'National elections have been delayed since Dec 2021, with rival administrations based in Tripoli (west) and Benghazi (east).',
      noteLbTh: 'ข้อมูลเขต', noteLbEn: 'About this district',
      kinds: {
        cap: { tone: 3, th: 'กรุงตริโปลี (รัฐบาลตะวันตก)', en: 'Tripoli (western seat)',
          txTh: 'ที่ตั้งรัฐบาลเอกภาพแห่งชาติ (GNU) ที่สหประชาชาติรับรอง',
          txEn: 'Seat of the UN-recognized Government of National Unity (GNU).' },
        east: { tone: 2, th: 'ภูมิภาคตะวันออก (ไซรีไนกา)', en: 'Eastern region (Cyrenaica)',
          txTh: 'พื้นที่ฝั่งตะวันออกซึ่งสภาผู้แทนราษฎรและกองทัพแห่งชาติลิเบีย (LNA) มีอิทธิพลหลัก',
          txEn: 'Eastern districts aligned primarily with the House of Representatives and Libyan National Army (LNA).' },
        reg: { tone: 1, th: 'เขต (Shabiyah)', en: 'District',
          txTh: 'มีการเลือกตั้งสภาเทศบาลท้องถิ่นเป็นระยะในหลายเมือง แม้ยังไม่มีการเลือกตั้งระดับชาติ',
          txEn: 'Local municipal council elections occur periodically in many towns despite stalled national polls.' }
      },
      creditTh: 'geoBoundaries ADM1', creditEn: 'geoBoundaries ADM1',
      src: [['วิกฤตการณ์ลิเบีย (Wikipedia)', 'Libyan crisis (Wikipedia)', 'https://en.wikipedia.org/wiki/Libyan_crisis']]
    },

    so: {
      wid: '706', cont: 'africa', regime: 'transition', nameTh: 'โซมาเลีย', nameEn: 'Somalia', unitTh: 'แคว้น', unitEn: 'Regions', n: 18,
      bbox: [-4981, 794, -4056, 2012],
      lineTh: '18 แคว้น (118 อำเภอ) · เลือกตั้งทางอ้อมตามสัดส่วนชนเผ่า + ความขัดแย้งในพื้นที่', lineEn: '18 regions (118 districts) · indirect clan-based elections & insurgency',
      tagTh: 'เลือกตั้งทางอ้อมตามชนเผ่า', tagEn: 'Indirect clan vote',
      whyTh: 'รัฐสภาและประธานาธิบดีสหพันธรัฐมาจากการคัดเลือกทางอ้อมผ่านผู้แทนชนเผ่า ยังไม่สามารถจัดเลือกตั้งทางตรงหนึ่งคนหนึ่งเสียงได้ทั่วประเทศ',
      whyEn: 'Federal lawmakers and the president are chosen indirectly through clan delegates rather than nationwide direct voting.',
      noteLbTh: 'ข้อมูลแคว้น', noteLbEn: 'About this region',
      kinds: {
        cap: { tone: 3, th: 'แคว้นเมืองหลวง', en: 'Capital region',
          txTh: 'แคว้นบานาดีร์ (กรุงโมกาดิชู) ที่ตั้งรัฐบาลสหพันธรัฐโซมาเลีย',
          txEn: 'Banaadir region (Mogadishu), seat of the Federal Government of Somalia.' },
        sl: { tone: 2, th: 'พื้นที่โซมาลิแลนด์ (ปกครองตนเองโดยพฤตินัย)', en: 'Somaliland (de facto self-governing)',
          txTh: 'ภาคเหนือที่ประกาศเอกราชฝ่ายเดียวตั้งแต่ปี 1991 มีรัฐบาล รัฐธรรมนูญ และการเลือกตั้งประธานาธิบดีของตัวเองแยกจากโมกาดิชู',
          txEn: 'Northern regions operating as the self-declared Republic of Somaliland since 1991, with its own direct elections.' },
        reg: { tone: 1, th: 'แคว้น (Gobol)', en: 'Region',
          txTh: 'จัดตั้งเป็นรัฐสมาชิกสหพันธรัฐ (เช่น พุนต์แลนด์ จูบาแลนด์ กัลมูดุก) โดยบางพื้นที่ชนบทยังเผชิญกลุ่มติดอาวุธอัลชาบับ',
          txEn: 'Grouped into federal member states (such as Puntland, Jubaland, Galmudug), while some rural districts face Al-Shabaab insurgency.' }
      },
      creditTh: 'geoBoundaries ADM1/ADM2', creditEn: 'geoBoundaries ADM1/ADM2',
      borderTh: 'แสดง 18 แคว้นตามกรอบสหพันธรัฐ (รวม 5 แคว้นทางเหนือที่โซมาลิแลนด์ปกครองอยู่จริง)',
      borderEn: 'Shows the 18 federal regions (highlighting northern regions administered de facto by Somaliland).',
      src: [['การเลือกตั้งในโซมาเลีย (Wikipedia)', 'Elections in Somalia (Wikipedia)', 'https://en.wikipedia.org/wiki/Elections_in_Somalia']]
    },

    ss: {
      wid: '728', cont: 'africa', regime: 'transition', nameTh: 'ซูดานใต้', nameEn: 'South Sudan', unitTh: 'รัฐ', unitEn: 'States', n: 10,
      bbox: [-6473, 771, -5426, 1556],
      lineTh: '10 รัฐ (78 เคาน์ตี) · รัฐบาลเปลี่ยนผ่าน ยังไม่เคยเลือกตั้งตั้งแต่แยกเอกราชปี 2011', lineEn: '10 states (78 counties) · transitional government, no election since independence in 2011',
      tagTh: 'เลื่อนเลือกตั้งหลายครั้ง', tagEn: 'Elections repeatedly delayed',
      whyTh: 'ซูดานใต้ยังไม่เคยจัดการเลือกตั้งทั่วไปเลยนับตั้งแต่ประกาศเอกราชปี 2011 โดยรัฐบาลเปลี่ยนผ่านเลื่อนกำหนดเลือกตั้งออกไปหลายครั้ง',
      whyEn: 'South Sudan has not held a general election since independence in 2011; its transitional unity government has repeatedly postponed the vote.',
      noteLbTh: 'ข้อมูลรัฐ', noteLbEn: 'About this state',
      kinds: {
        cap: { tone: 3, th: 'รัฐที่ตั้งเมืองหลวง', en: 'Capital state',
          txTh: 'รัฐอิเควทอเรียกลาง ที่ตั้งกรุงจูบาและรัฐบาลเปลี่ยนผ่านเอกภาพแห่งชาติ ผู้ว่าการรัฐมาจากการแต่งตั้งตามโควต้าข้อตกลงสันติภาพ',
          txEn: 'Central Equatoria, home to Juba; state governor appointed under the peace agreement power-sharing formula.' },
        reg: { tone: 1, th: 'รัฐ (State)', en: 'State',
          txTh: 'ผู้ว่าการรัฐและสมาชิกสภานิติบัญญัติรัฐมาจากการแต่งตั้งตามสัดส่วนข้อตกลงสันติภาพระหว่างฝ่ายต่าง ๆ',
          txEn: 'State governors and assemblies are appointed under the power-sharing peace agreement pending elections.' }
      },
      creditTh: 'geoBoundaries ADM1/ADM2', creditEn: 'geoBoundaries ADM1/ADM2',
      src: [['การเลือกตั้งทั่วไปซูดานใต้ (Wikipedia)', 'Next South Sudanese general election (Wikipedia)', 'https://en.wikipedia.org/wiki/Next_South_Sudanese_general_election']]
    },

    sz: {
      wid: '748', cont: 'africa', regime: 'monarchy', nameTh: 'เอสวาตินี', nameEn: 'Eswatini', unitTh: 'ภูมิภาค', unitEn: 'Regions', n: 4,
      bbox: [-5884, 4222, -5764, 4382],
      lineTh: '4 ภูมิภาค (53 เขตทิงคุนด์ลา) · สมบูรณาญาสิทธิ์ ห้ามพรรคการเมืองลงสมัคร', lineEn: '4 regions (53 tinkhundla) · absolute monarchy, political parties barred',
      tagTh: 'ห้ามพรรคการเมือง', tagEn: 'Political parties barred',
      whyTh: 'กษัตริย์ทรงแต่งตั้งนายกรัฐมนตรีและมีอำนาจยับยั้งกฎหมาย แม้ประชาชนเลือก ส.ส. ใน 59 เขตทิงคุนด์ลาแต่ห้ามพรรคการเมืองส่งผู้สมัคร',
      whyEn: 'The king appoints the prime minister and holds veto power; voters elect MPs in tinkhundla constituencies only as non-party individuals.',
      noteLbTh: 'ข้อมูลภูมิภาค', noteLbEn: 'About this region',
      kinds: {
        cap: { tone: 3, th: 'ภูมิภาคเมืองหลวง', en: 'Capital region',
          txTh: 'ภูมิภาคโฮโฮ ที่ตั้งกรุงอึมบาบาเนและพระราชวังโลบัมบา บริหารโดยผู้บริหารภูมิภาคที่กษัตริย์ทรงแต่งตั้ง',
          txEn: 'Hhohho region, home to Mbabane and Lobamba, led by a regionally appointed administrator.' },
        reg: { tone: 1, th: 'ภูมิภาค (Region)', en: 'Region',
          txTh: 'บริหารโดยผู้บริหารภูมิภาคที่กษัตริย์ทรงแต่งตั้ง แบ่งย่อยเป็นเขตทิงคุนด์ลา (Tinkhundla) สำหรับเลือกผู้แทนอิสระ',
          txEn: 'Led by an appointed regional administrator and subdivided into tinkhundla constituencies.' }
      },
      creditTh: 'geoBoundaries ADM1/ADM2', creditEn: 'geoBoundaries ADM1/ADM2',
      src: [['เลือกตั้งเอสวาตินี 2023 (Wikipedia)', '2023 Eswatini general election (Wikipedia)', 'https://en.wikipedia.org/wiki/2023_Eswatini_general_election']]
    },

    ht: {
      wid: '332', cont: 'americas', regime: 'transition', nameTh: 'เฮติ', nameEn: 'Haiti', unitTh: 'จังหวัด', unitEn: 'Departments', n: 10,
      bbox: [-15211, 46, -14957, 241],
      lineTh: '10 จังหวัด (42 อำเภอ) · รัฐบาลเปลี่ยนผ่าน ไม่มีผู้ดำรงตำแหน่งที่มาจากการเลือกตั้ง', lineEn: '10 departments (42 arrondissements) · transitional rule, no elected officials left',
      tagTh: 'ไม่มีตำแหน่งเลือกตั้งเหลืออยู่', tagEn: 'No elected officials in office',
      whyTh: 'ไม่มีการเลือกตั้งระดับชาติตั้งแต่ปี 2016 วาระของประธานาธิบดีและรัฐสภาสิ้นสุดลงทั้งหมด ประเทศบริหารโดยกลไกเปลี่ยนผ่านท่ามกลางวิกฤตความมั่นคง',
      whyEn: 'No national election has been held since 2016; all elected national mandates expired and transitional authorities govern amid a severe security crisis.',
      noteLbTh: 'ข้อมูลจังหวัด', noteLbEn: 'About this department',
      kinds: {
        cap: { tone: 3, th: 'จังหวัดเมืองหลวง', en: 'Capital department',
          txTh: 'จังหวัดแวสต์ ที่ตั้งกรุงปอร์โตแปรงซ์ ศูนย์กลางรัฐบาลเปลี่ยนผ่านและพื้นที่ที่ได้รับผลกระทบจากกลุ่มติดอาวุธหนักที่สุด',
          txEn: 'Ouest department, home to Port-au-Prince, seat of transitional authorities and epicenter of the security crisis.' },
        reg: { tone: 1, th: 'จังหวัด (Département)', en: 'Department',
          txTh: 'บริหารโดยผู้แทนรัฐบาลกลาง (Délégué) ที่แต่งตั้งขึ้น แบ่งย่อยเป็นอำเภอ (Arrondissement) และเทศบาล',
          txEn: 'Administered by a centrally appointed delegate and divided into arrondissements and communes.' }
      },
      creditTh: 'geoBoundaries ADM1/ADM2', creditEn: 'geoBoundaries ADM1/ADM2',
      src: [['วิกฤตการณ์เฮติ (Wikipedia)', 'Haitian crisis (Wikipedia)', 'https://en.wikipedia.org/wiki/Haitian_crisis_(2018%E2%80%93present)']]
    }
  };

  /* ---- ก้อนที่ world-engine.js ใช้: ทะเบียนประเทศ + ข้อมูลรูปแบบเดียวกับผลเลือกตั้ง (metric = 'regime') ---- */
  const entries = {};
  window.EWORLD_DATA = window.EWORLD_DATA || {};
  Object.entries(C).forEach(([id, c]) => {
    const r = R[c.regime];
    entries[id] = {
      id, worldId: c.wid, iso2: id, asia: !c.cont, regime: c.regime, flag: `../stats/flags/${id}.svg`,
      nameTh: c.nameTh, shortTh: c.nameTh, nameEn: c.nameEn, shortEn: id.toUpperCase(),
      regionUnitTh: c.unitTh, regionUnitEn: c.unitEn, badgeTh: r.th, badgeEn: r.en, headlineTh: c.lineTh, headlineEn: c.lineEn,
      accent: tone(c.regime, 1), bbox: c.bbox, labelOffset: c.labelOffset || [0, 0],
      years: [{ id: YEAR, label: YEAR, dateTh: 'ระบบการปกครอง ณ ธ.ค. 2026', dateEn: 'System of government, Dec 2026', subTh: '', subEn: '' }],
      defaultYear: YEAR, geoSrc: `world/geo/${id}.js`, dataSrc: () => ''
    };
    const partyMeta = {};
    Object.entries(c.kinds).forEach(([k, v]) => { partyMeta[k] = { short: v.th, en: v.en, color: tone(c.regime, v.tone) }; });
    let stats = null;
    window.EWORLD_DATA[id + '-' + YEAR] = {
      code: id, year: YEAR, metric: 'regime', partyMeta,
      titleTh: `ระบบการปกครอง${c.nameTh}`, titleEn: `${c.nameEn}: system of government`,
      sourceLabelTh: c.src[0][0], sourceLabelEn: c.src[0][1], sourceUrl: c.src[0][2], mapCredit: tx(c, 'credit'),
      // เขต → ชนิดของเขต (ใช้ช่อง winner เดียวกับผลเลือกตั้ง engine จึงระบายสีและทำคำอธิบายสีให้เอง)
      get regionStats() {
        const g = window.EWORLD_COUNTRY_GEO && window.EWORLD_COUNTRY_GEO[id];
        if (!stats && g) stats = Object.fromEntries(g.regions.map(x => [x.id, { winner: x.kind }]));
        return stats || {};
      }
    };
  });

  /* ---- ข้อความและการ์ด ---- */
  const kindOf = (code, reg) => C[code].kinds[reg.kind];
  const sw = color => `<span class="sw" style="background:${color}"></span>`;

  // แถบสีมุมแผง (หน้าโลก): ลายทแยงตรงกับบนแผนที่ แยกจากสีแดงของประเทศที่มีผลเลือกตั้ง
  function legendHTML(list) {
    return Object.keys(R).map(k => {
      const n = list.filter(r => r.regime === k).length;
      return n ? `<span class="li"><span class="sw wc-rgsw" style="--rg:${tone(k, 1)}"></span>${esc(EN ? R[k].en : R[k].th)}<b>${n}</b></span>` : '';
    }).join('');
  }

  function tipHTML(code, reg) {
    const k = kindOf(code, reg), loc = reg.local || '';
    const title = EN ? (loc && loc !== reg.en ? `${reg.en} (${loc})` : reg.en) : (loc ? `${reg.th} · ${loc}` : reg.th);
    const note = tx(reg, 'note');
    return `<div class="tt-prov">${esc(title)}</div><div class="tt-win">${sw(tone(C[code].regime, k.tone))}${esc(EN ? k.en : k.th)}</div>` +
      (note ? `<div class="tt-mix wc-rgtipnote">${esc(note)}</div>` : '');
  }

  function seatsHTML(c) {
    const s = c.seats;
    if (!s) return '';
    const col = t => (t > 0 ? tone(c.regime, t) : 'var(--rg-other)');
    const cls = t => (t < 0 ? ' wc-rgvoid' : '');
    return `<div class="wc-natbox">
      <div class="wc-nathd">${esc(EN ? s.en : s.th)}<span>${esc(tx(s, 'as'))}</span></div>
      <div class="wc-seatbar">${s.parts.map(([t, th, en, n]) => `<div class="seg${cls(t)}" style="width:${(n / s.total * 100).toFixed(2)}%;background-color:${col(t)}" title="${esc(EN ? en : th)}: ${n}"></div>`).join('')}</div>
      <div class="wc-natgrid wc-rgseats">${s.parts.map(([t, th, en, n]) => `<div class="wc-natitem"><span class="sw${cls(t)}" style="background-color:${col(t)}"></span><span class="nm">${esc(EN ? en : th)}</span><span class="val">${n}</span></div>`).join('')}</div>
    </div>`;
  }

  const FACTS = [
    ['govDetailTh', 'รูปแบบการปกครอง', 'System of government'], ['headState', 'ประมุขแห่งรัฐ', 'Head of state'], ['headGov', 'ผู้นำรัฐบาล', 'Head of government'],
    ['ruling', 'พรรค / กลุ่มผู้ปกครอง', 'Ruling party / bloc'], ['legislature', 'รัฐสภา', 'Legislature'], ['lastElection', 'การเลือกตั้งล่าสุด', 'Latest election']
  ];
  function factsHTML(wid) {
    const p = (window.EWORLD_PROFILES || {})[wid];
    if (!p) return '';
    return `<div class="wc-profgrid">` + FACTS.map(([k, th, en]) => {
      const v = String((EN && p[k.replace(/Th$/, '') + 'En']) || p[k] || '').split('\n');
      return v[0] ? `<div class="wc-profi"><label>${EN ? en : th}</label>${esc(v[0])}${v[1] ? `<small>${esc(v[1])}</small>` : ''}</div>` : '';
    }).join('') + `</div>`;
  }

  // แผงของประเทศ: ป้ายระบอบ + เหตุผล + ผู้นำ/พรรค/สภา (รายชื่อเขต engine วาดต่อให้)
  function summaryHTML(code) {
    const c = C[code], r = R[c.regime];
    return `<div class="wc-rgcard" style="--rg:${tone(c.regime, 1)}">
        <div class="wc-rghead"><b>${sw('var(--rg)')}${esc(EN ? r.en : r.th)}</b><em>${esc(tx(c, 'tag') || (EN ? 'No competitive elections' : 'ไม่มีการเลือกตั้งแบบแข่งขัน'))}</em></div>
        <p>${esc(tx(c, 'why'))}</p>
        ${factsHTML(c.wid)}
      </div>` + seatsHTML(c);
  }

  function sourcesHTML(code) {
    const c = C[code], b = tx(c, 'border');
    const spMore = window.EWORLD_SPECIAL && window.EWORLD_SPECIAL.detailsHTML ? window.EWORLD_SPECIAL.detailsHTML(c.wid) : '';
    if (spMore) return (b ? `<div class="wc-rgsrc"><p>${esc(b)}</p></div>` : '') + spMore;
    return `<div class="wc-rgsrc">${b ? `<p>${esc(b)}</p>` : ''}<p>${EN ? 'Sources' : 'ที่มา'}: ` +
      c.src.map(s => `<a href="${esc(s[2])}" target="_blank" rel="noopener">${esc(EN ? s[1] : s[0])}</a>`).join(' · ') + `</p></div>`;
  }

  // หน้ารายเขต (ไม่มีคะแนน: บอกว่าเขตนี้ปกครองกันอย่างไร)
  function regionHTML(code, reg) {
    const c = C[code], k = kindOf(code, reg), loc = reg.local || '', note = tx(reg, 'note');
    const sub = EN ? (loc !== reg.en ? loc : '') : [loc, reg.en].filter((v, i, a) => v && a.indexOf(v) === i).join(' · ');
    return `<div class="dhead">
        <div class="dn">${esc(EN ? reg.en : reg.th)}${sub ? ` <span class="wc-rgloc">${esc(sub)}</span>` : ''}</div>
        <div class="dmeta"><span>${esc(EN ? c.nameEn : c.nameTh)}</span><span class="dwin">${sw(tone(c.regime, k.tone))}<b>${esc(EN ? k.en : k.th)}</b></span></div>
      </div>
      <div class="wc-rgcard" style="--rg:${tone(c.regime, k.tone)}"><div class="wc-profgrid">
        <div class="wc-profi"><label>${EN ? 'How it is governed' : 'ปกครองอย่างไร'}</label>${esc(tx(k, 'tx'))}</div>
        ${note ? `<div class="wc-profi"><label>${esc(tx(c, 'noteLb'))}</label>${note.split(' · ').map(esc).join('<br>')}</div>` : ''}
      </div></div>`;
  }

  /* ---- ลายทแยงบนแผนที่โลก: ความถี่คงที่ตามพิกเซลจอไม่ว่าซูมเท่าไร ---- */
  let pats = null;
  function onScale(sc, E) {
    const svg = E.svg, b = svg.getBoundingClientRect();
    const fit = (b.width && b.height && Math.min(b.width / E.M.width, b.height / E.M.height)) || 1;
    const px = 1 / (Math.max(sc, 0.01) * fit);
    if (!pats) {
      const d = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
      d.innerHTML = Object.keys(R).map(k =>
        `<pattern id="rgp-${k}" patternUnits="userSpaceOnUse" width="8" height="8"><rect class="rgp-base rgp-${k}" width="8" height="8"/><rect class="rgp-line rgp-${k}" width="4" height="8"/></pattern>`).join('');
      svg.insertBefore(d, svg.firstChild);
      pats = [...d.querySelectorAll('pattern')];
    }
    pats.forEach(p => p.setAttribute('patternTransform', `scale(${px}) rotate(45)`));
  }

  window.EWORLD_REGIME = {
    entries, legendHTML, tipHTML, summaryHTML, sourcesHTML, regionHTML, onScale, meta: code => C[code] || null,
    listHead: () => (EN ? 'One-party, military & special regimes' : 'พรรคเดียว / กองทัพ / ระบอบพิเศษ'),
    kindName: (code, reg) => { const k = kindOf(code, reg); return EN ? k.en : k.th; }
  };
})();
