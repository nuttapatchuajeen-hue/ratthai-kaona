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
    military: { th: 'กองทัพคุมอำนาจ', en: 'Military in power' }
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
    listHead: () => (EN ? 'One-party states and military rule' : 'พรรคเดียว / กองทัพคุมอำนาจ'),
    kindName: (code, reg) => { const k = kindOf(code, reg); return EN ? k.en : k.th; }
  };
})();
