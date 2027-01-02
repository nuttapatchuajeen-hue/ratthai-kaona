/* ============================================================================
   election/world/registry.js — ทะเบียนประเทศที่มีแผนที่ผลเลือกตั้งรายจังหวัด/รัฐ (Layer 2)
   ปัจจุบัน: 58 ประเทศครบทั้ง 5 ทวีป (เอเชีย 13 + ยุโรป 24 + อเมริกา 14 + แอฟริกา 5 + โอเชียเนีย 2) · ระบบการปกครองครบ 195/195 ประเทศ UN + ไต้หวัน
   ========================================================================== */
window.EWORLD_REGISTRY = {
  th: {
    id: 'th', worldId: '764', iso2: 'th', native: true, asia: true,
    nameTh: 'ประเทศไทย', shortTh: 'ไทย', nameEn: 'Thailand', shortEn: 'TH',
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    badgeTh: '28 ครั้ง · 2476–2569', badgeEn: '28 elections · 1933–2026',
    headlineTh: 'แผนที่รายเขต 77 จังหวัด · 400 เขต + ท้องถิ่น',
    headlineEn: '77 provinces · 400 districts + local elections',
    accent: '#FF6A13', bbox: [12, 12, 748, 1365], labelOffset: [-18, -10]
  },
  jp: {
    id: 'jp', worldId: '392', iso2: 'jp', asia: true, flag: '../stats/flags/jp.svg',
    nameTh: 'ญี่ปุ่น', shortTh: 'ญี่ปุ่น', nameEn: 'Japan', shortEn: 'JP',
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Prefectures',
    badgeTh: '2017–2026 · 4 สมัย', badgeEn: '2017–2026 · 4 elections',
    headlineTh: 'สภาผู้แทนฯ 47 จังหวัด · 289 เขต + 176 สัดส่วน',
    headlineEn: 'House of Reps · 47 prefectures · 465 seats',
    accent: '#E63946', bbox: [2344, -2675, 4374, -352], labelOffset: [28, 6],
    years: [
      { id: '2026', label: '2026', dateTh: '8 ก.พ. 2026 · ครั้งที่ 51', dateEn: '8 Feb 2026 · 51st', subTh: 'LDP 316 · CRA 49 · Ishin 36', subEn: 'LDP 316 · CRA 49 · Ishin 36' },
      { id: '2024', label: '2024', dateTh: '27 ต.ค. 2024 · ครั้งที่ 50', dateEn: '27 Oct 2024 · 50th', subTh: 'LDP 191 · CDP 148 · Ishin 38', subEn: 'LDP 191 · CDP 148 · Ishin 38' },
      { id: '2021', label: '2021', dateTh: '31 ต.ค. 2021 · ครั้งที่ 49', dateEn: '31 Oct 2021 · 49th', subTh: 'LDP 261 · CDP 96 · Ishin 41', subEn: 'LDP 261 · CDP 96 · Ishin 41' },
      { id: '2017', label: '2017', dateTh: '22 ต.ค. 2017 · ครั้งที่ 48', dateEn: '22 Oct 2017 · 48th', subTh: 'LDP 284 · CDP 55 · Kibō 50', subEn: 'LDP 284 · CDP 55 · Kibō 50' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/jp.js', dataSrc: y => 'world/data/jp-' + y + '.js',
    candSrc: y => 'world/data/jp-' + y + '-cand.js'  // ผู้สมัครทุกคนรายเขต โหลดตอนกดกางการ์ดเขต
  },
  kr: {
    id: 'kr', worldId: '410', iso2: 'kr', asia: true, flag: '../stats/flags/kr.svg',
    nameTh: 'เกาหลีใต้', shortTh: 'เกาหลีใต้', nameEn: 'South Korea', shortEn: 'KR',
    regionUnitTh: 'จังหวัด/เมือง', regionUnitEn: 'Provinces/Cities',
    badgeTh: '2017–2025 · 4 ครั้ง', badgeEn: '2017–2025 · 4 elections',
    headlineTh: 'ปธน. 2025 อี แจ-มยอง 49.4% · สภา 2024 DPK 175 / PPP 108',
    headlineEn: 'Pres. 2025 Lee 49.4% · NA 2024 DPK 175 / PPP 108',
    accent: '#004EA2', bbox: [2429, -1850, 2987, -1257], labelOffset: [-26, -12],
    years: [
      { id: '2025', label: '2025', dateTh: '3 มิ.ย. 2025 · ปธน. ครั้งที่ 21', dateEn: '3 Jun 2025 · 21st Pres.', subTh: 'DPK 49.4% · PPP 41.2% · Reform 8.3%', subEn: 'DPK 49.4% · PPP 41.2% · Reform 8.3%' },
      { id: '2024', label: '2024', dateTh: '10 เม.ย. 2024 · สภาแห่งชาติ 300 ที่นั่ง (254 เขต)', dateEn: '10 Apr 2024 · National Assembly (254 SMDs)', subTh: 'DPK 175 · PPP 108 · RKP 12', subEn: 'DPK 175 · PPP 108 · RKP 12' },
      { id: '2022', label: 'ปธน. 2022', dateTh: '9 มี.ค. 2022 · ปธน. ครั้งที่ 20', dateEn: '9 Mar 2022 · 20th Pres.', subTh: 'PPP ยุน 48.56% · DPK อี 47.83% (ห่าง 0.73%)', subEn: 'PPP Yoon 48.56% · DPK Lee 47.83%' },
      { id: '2017', label: 'ปธน. 2017', dateTh: '9 พ.ค. 2017 · ปธน. ครั้งที่ 19', dateEn: '9 May 2017 · 19th Pres.', subTh: 'DPK มุน 41.08% · LKP ฮง 24.03% · PP อัน 21.41%', subEn: 'DPK Moon 41.08% · LKP Hong 24.03%' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/kr.js', dataSrc: y => 'world/data/kr-' + y + '.js',
    candSrc: y => 'world/data/kr-' + y + '-cand.js'  // ผู้สมัครทุกคนรายเขต 254 เขต (สภา 2024) โหลดตอนกดกางการ์ดเขต
  },
  tw: {
    id: 'tw', worldId: '158', iso2: 'tw', asia: true, flag: '../stats/flags/tw.svg',
    nameTh: 'ไต้หวัน', shortTh: 'ไต้หวัน', nameEn: 'Taiwan', shortEn: 'TW',
    regionUnitTh: 'เมือง/เทศมณฑล', regionUnitEn: 'Counties/Cities',
    badgeTh: '2016–2024 · 4 ครั้ง', badgeEn: '2016–2024 · 4 elections',
    headlineTh: 'ปธน. ไล่ ชิงเต๋อ 40.1% · สภา KMT 52 / DPP 51 / TPP 8',
    headlineEn: 'Pres. Lai 40.1% · Leg. KMT 52 / DPP 51 / TPP 8',
    accent: '#1B9431', bbox: [1967, -453, 2197, -125], labelOffset: [22, -4],
    years: [
      { id: '2024', label: 'ปธน. 2024', dateTh: '13 ม.ค. 2024 · ปธน. ครั้งที่ 16', dateEn: '13 Jan 2024 · 16th Pres.', subTh: 'DPP 40.1% · KMT 33.5% · TPP 26.5%', subEn: 'DPP 40.1% · KMT 33.5% · TPP 26.5%' },
      { id: '2024l', label: 'สภา 2024', dateTh: '13 ม.ค. 2024 · สภานิติบัญญัติ 113 ที่นั่ง (73 เขต)', dateEn: '13 Jan 2024 · Legislative Yuan (73 SMDs)', subTh: 'KMT 52 · DPP 51 · TPP 8 · อิสระ 2', subEn: 'KMT 52 · DPP 51 · TPP 8 · Ind 2' },
      { id: '2020', label: 'ปธน. 2020', dateTh: '11 ม.ค. 2020 · ปธน. ครั้งที่ 15', dateEn: '11 Jan 2020 · 15th Pres.', subTh: 'DPP ไช่ 57.13% (8.17M) · KMT หาน 38.61%', subEn: 'DPP Tsai 57.13% (8.17M) · KMT Han 38.61%' },
      { id: '2016', label: 'ปธน. 2016', dateTh: '16 ม.ค. 2016 · ปธน. ครั้งที่ 14', dateEn: '16 Jan 2016 · 14th Pres.', subTh: 'DPP ไช่ 56.12% · KMT จู 31.04% · PFP ซ่ง 12.83%', subEn: 'DPP Tsai 56.12% · KMT Chu 31.04%' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/tw.js', dataSrc: y => 'world/data/tw-' + y + '.js',
    candSrc: y => 'world/data/tw-' + y + '-cand.js'  // ผู้สมัครทุกคนรายเขต 73 เขต (สภา 2024) โหลดตอนกดกางการ์ดเขต
  },
  in: {
    id: 'in', worldId: '356', iso2: 'in', asia: true, flag: '../stats/flags/in.svg',
    nameTh: 'อินเดีย', shortTh: 'อินเดีย', nameEn: 'India', shortEn: 'IN',
    regionUnitTh: 'รัฐ/ดินแดน', regionUnitEn: 'States/UTs',
    badgeTh: '2019–2024 · 2 สมัย', badgeEn: '2019–2024 · 2 elections',
    headlineTh: '36 รัฐ/ดินแดน · NDA 293 vs INDIA 234 ที่นั่ง',
    headlineEn: '36 states/UTs · NDA 293 vs INDIA 234 seats',
    accent: '#F97316', bbox: [-2579, -1678, 19, 1146], labelOffset: [0, 0],
    years: [
      { id: '2024', label: '2024', dateTh: 'เม.ย.–มิ.ย. 2024 · Lok Sabha ชุดที่ 18', dateEn: 'Apr–Jun 2024 · 18th Lok Sabha', subTh: 'NDA 293 (BJP 240) · INDIA 234 (INC 99)', subEn: 'NDA 293 (BJP 240) · INDIA 234 (INC 99)' },
      { id: '2019', label: '2019', dateTh: 'เม.ย.–พ.ค. 2019 · Lok Sabha ชุดที่ 17', dateEn: 'Apr–May 2019 · 17th Lok Sabha', subTh: 'NDA 353 (BJP 303) · UPA 91 (INC 52)', subEn: 'NDA 353 (BJP 303) · UPA 91 (INC 52)' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/in.js', dataSrc: y => 'world/data/in-' + y + '.js', candSrc: y => 'world/data/in-' + y + '-cand.js'
  },
  id: {
    id: 'id', worldId: '360', iso2: 'id', asia: true, flag: '../stats/flags/id.svg',
    nameTh: 'อินโดนีเซีย', shortTh: 'อินโดฯ', nameEn: 'Indonesia', shortEn: 'ID',
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    badgeTh: '2019–2024 · 2 สมัย', badgeEn: '2019–2024 · 2 elections',
    headlineTh: 'ปราโบโว 58.6% · อานีส 24.9% · กันจาร์ 16.5%',
    headlineEn: 'Prabowo 58.6% · Anies 24.9% · Ganjar 16.5%',
    accent: '#38BDF8', bbox: [-193, 1340, 3882, 2838], labelOffset: [0, 20],
    years: [
      { id: '2024', label: '2024', dateTh: '14 ก.พ. 2024 · เลือกตั้ง ปธน.', dateEn: '14 Feb 2024 · Presidential', subTh: 'Prabowo 58.6% (36 จว.) · Anies 25.0% · Ganjar 16.5%', subEn: 'Prabowo 58.6% · Anies 25.0% · Ganjar 16.5%' },
      { id: '2019', label: '2019', dateTh: '17 เม.ย. 2019 · เลือกตั้ง ปธน.', dateEn: '17 Apr 2019 · Presidential', subTh: 'Jokowi 55.50% (21 จว.) · Prabowo 44.50%', subEn: 'Jokowi 55.50% · Prabowo 44.50%' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/id.js', dataSrc: y => 'world/data/id-' + y + '.js', candSrc: y => 'world/data/id-' + y + '-cand.js'
  },
  my: {
    id: 'my', worldId: '458', iso2: 'my', asia: true, flag: '../stats/flags/my.svg',
    nameTh: 'มาเลเซีย', shortTh: 'มาเลเซีย', nameEn: 'Malaysia', shortEn: 'MY',
    regionUnitTh: 'รัฐ/เขตสหพันธรัฐ', regionUnitEn: 'States/FTs',
    badgeTh: '2018–2022 · 2 สมัย', badgeEn: '2018–2022 · 2 elections',
    headlineTh: '16 รัฐ/เขตฯ · PH 82 · PN 74 · BN 30 · GPS 23',
    headlineEn: '16 states/FTs · PH 82 · PN 74 · BN 30 · GPS 23',
    accent: '#EC4899', bbox: [216, 1211, 1955, 1788], labelOffset: [-24, 16],
    years: [
      { id: '2022', label: '2022', dateTh: '19 พ.ย. 2022 · GE15', dateEn: '19 Nov 2022 · GE15', subTh: 'PH 82 · PN 74 · BN 30 · GPS 23 · GRS 6', subEn: 'PH 82 · PN 74 · BN 30 · GPS 23 · GRS 6' },
      { id: '2018', label: '2018', dateTh: '9 พ.ค. 2018 · GE14 (เปลี่ยนขั้วครั้งแรกใน 61 ปี)', dateEn: '9 May 2018 · GE14', subTh: 'PH+Warisan 121 · BN 79 · PAS 18', subEn: 'PH+Warisan 121 · BN 79 · PAS 18' }
    ],
    defaultYear: '2022', geoSrc: 'world/geo/my.js', dataSrc: y => 'world/data/my-' + y + '.js',
    candSrc: y => 'world/data/my-' + y + '-cand.js'  // ผู้สมัครทุกคนรายเขต โหลดตอนกดกางการ์ดเขต
  },
  ph: {
    id: 'ph', worldId: '608', iso2: 'ph', asia: true, flag: '../stats/flags/ph.svg',
    nameTh: 'ฟิลิปปินส์', shortTh: 'ฟิลิปปินส์', nameEn: 'Philippines', shortEn: 'PH',
    regionUnitTh: 'ภูมิภาค', regionUnitEn: 'Regions',
    badgeTh: '2016–2022 · 2 สมัย', badgeEn: '2016–2022 · 2 elections',
    headlineTh: 'มาร์กอส 58.8% vs โรเบรโด 27.9% · ปาเกียว 6.8%',
    headlineEn: 'Marcos 58.8% vs Robredo 27.9% · Pacquiao 6.8%',
    accent: '#DC2626', bbox: [1748, -24, 2605, 1416], labelOffset: [26, 12],
    years: [
      { id: '2022', label: '2022', dateTh: '9 พ.ค. 2022 · เลือกตั้ง ปธน.', dateEn: '9 May 2022 · Presidential', subTh: 'Marcos 58.8% (15 ภูมิภาค) · Robredo 27.9%', subEn: 'Marcos 58.8% · Robredo 27.9%' },
      { id: '2016', label: '2016', dateTh: '9 พ.ค. 2016 · เลือกตั้ง ปธน.', dateEn: '9 May 2016 · Presidential', subTh: 'Duterte 39.01% · Roxas 23.45% · Poe 21.39%', subEn: 'Duterte 39.01% · Roxas 23.45% · Poe 21.39%' }
    ],
    defaultYear: '2022', geoSrc: 'world/geo/ph.js', dataSrc: y => 'world/data/ph-' + y + '.js', candSrc: y => 'world/data/ph-' + y + '-cand.js'
  },
  us: {
    id: 'us', worldId: '840', iso2: 'us', asia: false, flag: '../stats/flags/us.svg',
    nameTh: 'สหรัฐอเมริกา', shortTh: 'สหรัฐฯ', nameEn: 'United States', shortEn: 'US',
    regionUnitTh: 'รัฐ', regionUnitEn: 'States + DC',
    badgeTh: '2008–2024 · 6 ชุด', badgeEn: '2008–2024 · 6 sets',
    headlineTh: 'ปธน. Trump 312 EV · สภา GOP 220 / DEM 215',
    headlineEn: 'Pres. Trump 312 EV · House GOP 220 / DEM 215',
    accent: '#E11D48', bbox: [-19663, -3182, -14546, -382],
    years: [
      { id: '2024', label: 'ปธน. 2024', dateTh: '5 พ.ย. 2024 · ปธน. ครั้งที่ 60', dateEn: '5 Nov 2024 · 60th Pres.', subTh: 'Trump 312 EV (49.8%) · Harris 226 EV (48.3%)', subEn: 'Trump 312 EV (49.8%) · Harris 226 EV (48.3%)' },
      { id: '2024h', label: 'สภา 2024', dateTh: '5 พ.ย. 2024 · สภาผู้แทนฯ 435 เขต (50 รัฐ)', dateEn: '5 Nov 2024 · House of Reps (435)', subTh: 'GOP 220 · DEM 215', subEn: 'GOP 220 · DEM 215' },
      { id: '2020', label: 'ปธน. 2020', dateTh: '3 พ.ย. 2020 · ปธน. ครั้งที่ 59', dateEn: '3 Nov 2020 · 59th Pres.', subTh: 'Biden 306 EV (51.3%) · Trump 232 EV (46.9%)', subEn: 'Biden 306 EV (51.3%) · Trump 232 EV (46.9%)' },
      { id: '2016', label: 'ปธน. 2016', dateTh: '8 พ.ย. 2016 · ปธน. ครั้งที่ 58', dateEn: '8 Nov 2016 · 58th Pres.', subTh: 'Trump 304 EV (46.1%) · Clinton 227 EV (48.2%)', subEn: 'Trump 304 EV (46.1%) · Clinton 227 EV (48.2%)' },
      { id: '2012', label: 'ปธน. 2012', dateTh: '6 พ.ย. 2012 · ปธน. ครั้งที่ 57', dateEn: '6 Nov 2012 · 57th Pres.', subTh: 'Obama 332 EV (51.1%) · Romney 206 EV (47.2%)', subEn: 'Obama 332 EV (51.1%) · Romney 206 EV (47.2%)' },
      { id: '2008', label: 'ปธน. 2008', dateTh: '4 พ.ย. 2008 · ปธน. ครั้งที่ 56', dateEn: '4 Nov 2008 · 56th Pres.', subTh: 'Obama 365 EV (52.9%) · McCain 173 EV (45.7%)', subEn: 'Obama 365 EV (52.9%) · McCain 173 EV (45.7%)' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/us.js', dataSrc: y => 'world/data/us-' + y + '.js',
    candSrc: y => 'world/data/us-' + y + '-cand.js'  // ผู้สมัครทุกคนรายเขต 435 เขต (สภา 2024) โหลดตอนกดกางการ์ดเขต
  },
  de: {
    id: 'de', worldId: '276', iso2: 'de', asia: false, flag: '../stats/flags/de.svg',
    nameTh: 'เยอรมนี', shortTh: 'เยอรมนี', nameEn: 'Germany', shortEn: 'DE',
    regionUnitTh: 'รัฐ', regionUnitEn: 'States',
    badgeTh: '2017–2025 · 3 สมัย', badgeEn: '2017–2025 · 3 elections',
    headlineTh: '16 รัฐ · CDU/CSU 208 · AfD 152 · SPD 120',
    headlineEn: '16 states · CDU/CSU 208 · AfD 152 · SPD 120',
    accent: '#009EE0', bbox: [-8092, -4002, -7279, -2900],
    years: [
      { id: '2025', label: '2025', dateTh: '23 ก.พ. 2025 · Bundestag ชุดที่ 21', dateEn: '23 Feb 2025 · 21st Bundestag', subTh: 'CDU/CSU 208 · AfD 152 · SPD 120 · Grüne 85', subEn: 'CDU/CSU 208 · AfD 152 · SPD 120 · Greens 85' },
      { id: '2021', label: '2021', dateTh: '26 ก.ย. 2021 · Bundestag ชุดที่ 20', dateEn: '26 Sep 2021 · 20th Bundestag', subTh: 'SPD 206 · CDU/CSU 197 · Grüne 118 · FDP 92', subEn: 'SPD 206 · CDU/CSU 197 · Greens 118 · FDP 92' },
      { id: '2017', label: '2017', dateTh: '24 ก.ย. 2017 · Bundestag ชุดที่ 19', dateEn: '24 Sep 2017 · 19th Bundestag', subTh: 'CDU/CSU 246 · SPD 153 · AfD 94 · FDP 80', subEn: 'CDU/CSU 246 · SPD 153 · AfD 94 · FDP 80' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/de.js', dataSrc: y => 'world/data/de-' + y + '.js',
    candSrc: y => 'world/data/de-' + y + '-cand.js'  // ผู้สมัครทุกคนรายเขต 299 เขต โหลดตอนกดกางการ์ดเขต
  },
  gb: {
    id: 'gb', worldId: '826', iso2: 'gb', asia: false, flag: '../stats/flags/gb.svg',
    nameTh: 'สหราชอาณาจักร', shortTh: 'อังกฤษ', nameEn: 'United Kingdom', shortEn: 'UK',
    regionUnitTh: 'ภูมิภาค/แคว้น', regionUnitEn: 'Regions/Nations',
    badgeTh: '2015–2024 · 4 สมัย', badgeEn: '2015–2024 · 4 elections',
    headlineTh: '12 ภูมิภาค · Labour 411 · Con 121 · Lib Dem 72',
    headlineEn: '12 regions · Labour 411 · Con 121 · Lib Dem 72',
    accent: '#E4003B', bbox: [-9335, -4973, -8456, -3261], labelOffset: [-32, -14],
    years: [
      { id: '2024', label: '2024', dateTh: '4 ก.ค. 2024 · สภาสามัญชน 650 เขต', dateEn: '4 Jul 2024 · House of Commons', subTh: 'Labour 411 · Con 121 · LD 72 · SNP 9', subEn: 'Labour 411 · Con 121 · LD 72 · SNP 9' },
      { id: '2019', label: '2019', dateTh: '12 ธ.ค. 2019 · สภาสามัญชน 650 เขต', dateEn: '12 Dec 2019 · House of Commons', subTh: 'Con 365 · Labour 202 · SNP 48 · LD 11', subEn: 'Con 365 · Labour 202 · SNP 48 · LD 11' },
      { id: '2017', label: '2017', dateTh: '8 มิ.ย. 2017 · สภาสามัญชน 650 เขต', dateEn: '8 Jun 2017 · House of Commons', subTh: 'Con 317 · Labour 262 · SNP 35 · LD 12', subEn: 'Con 317 · Labour 262 · SNP 35 · LD 12' },
      { id: '2015', label: '2015', dateTh: '7 พ.ค. 2015 · สภาสามัญชน 650 เขต', dateEn: '7 May 2015 · House of Commons', subTh: 'Con 330 · Labour 232 · SNP 56 · LD 8', subEn: 'Con 330 · Labour 232 · SNP 56 · LD 8' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/gb.js', dataSrc: y => 'world/data/gb-' + y + '.js',
    candSrc: y => 'world/data/gb-' + y + '-cand.js',  // ผู้สมัครทุกคนรายเขต โหลดตอนกดกางการ์ดเขต
    namePins: true  // เลข no เป็นแค่ลำดับตัวอักษรในภาค ไม่ใช่เลขเขตจริง → บนแผนที่ใช้ชื่อเขตแทนเลข
  },
  fr: {
    id: 'fr', worldId: '250', iso2: 'fr', asia: false, flag: '../stats/flags/fr.svg',
    nameTh: 'ฝรั่งเศส', shortTh: 'ฝรั่งเศส', nameEn: 'France', shortEn: 'FR',
    regionUnitTh: 'จังหวัด (Département)', regionUnitEn: 'Départements',
    badgeTh: 'สภา 2024 · ปธน. 2022', badgeEn: 'Leg. 2024 · Pres. 2022',
    headlineTh: 'สภา 2024 NFP 180 · ENS 165 · RN 142 (577 ที่นั่ง)',
    headlineEn: 'Leg. 2024 NFP 180 · ENS 165 · RN 142 (577 seats)',
    accent: '#E11D48', bbox: [-9067, -3418, -7765, -2168], labelOffset: [-22, 16],
    years: [
      { id: '2024', label: '2024', dateTh: '30 มิ.ย.–7 ก.ค. 2024 · สภาผู้แทนฯ 577 ที่นั่ง', dateEn: '30 Jun–7 Jul 2024 · National Assembly (577)', subTh: 'NFP 180 · ENS 165 · RN 142 · LR 66', subEn: 'NFP 180 · ENS 165 · RN 142 · LR 66' },
      { id: '2022', label: '2022', dateTh: '24 เม.ย. 2022 · ปธน. รอบ 2', dateEn: '24 Apr 2022 · Pres. Runoff', subTh: 'Macron 58.55% · Le Pen 41.45%', subEn: 'Macron 58.55% · Le Pen 41.45%' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/fr.js', dataSrc: y => 'world/data/fr-' + y + '.js',
    candSrc: y => 'world/data/fr-' + y + '-cand.js'  // ผู้สมัครรายเขต 539 เขตแผ่นดินใหญ่ (สภา 2024) โหลดตอนกดกางการ์ดเขต
  },
  ca: {
    id: 'ca', worldId: '124', iso2: 'ca', asia: false, flag: '../stats/flags/ca.svg',
    nameTh: 'แคนาดา', shortTh: 'แคนาดา', nameEn: 'Canada', shortEn: 'CA',
    regionUnitTh: 'รัฐ/ดินแดน', regionUnitEn: 'Provinces/Territories',
    badgeTh: '2019–2025 · 3 สมัย', badgeEn: '2019–2025 · 3 elections',
    headlineTh: '13 รัฐ/ดินแดน · Liberal 169 · Con 144 · BQ 22',
    headlineEn: '13 prov./terr. · Liberal 169 · Con 144 · BQ 22',
    accent: '#D71920', bbox: [-21105, -8097, -13274, -2233], labelOffset: [0, -8],
    years: [
      { id: '2025', label: '2025', dateTh: '28 เม.ย. 2025 · สภาสามัญชน 343 เขต', dateEn: '28 Apr 2025 · House of Commons', subTh: 'LIB 169 (43.8%) · CON 144 (41.3%) · BQ 22', subEn: 'LIB 169 (43.8%) · CON 144 (41.3%) · BQ 22' },
      { id: '2021', label: '2021', dateTh: '20 ก.ย. 2021 · สภาสามัญชน 338 เขต', dateEn: '20 Sep 2021 · House of Commons', subTh: 'LIB 160 · CON 119 · BQ 32 · NDP 25', subEn: 'LIB 160 · CON 119 · BQ 32 · NDP 25' },
      { id: '2019', label: '2019', dateTh: '21 ต.ค. 2019 · สภาสามัญชน 338 เขต', dateEn: '21 Oct 2019 · House of Commons', subTh: 'LIB 157 · CON 121 · BQ 32 · NDP 24', subEn: 'LIB 157 · CON 121 · BQ 32 · NDP 24' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/ca.js', dataSrc: y => 'world/data/ca-' + y + '.js',
    candSrc: y => 'world/data/ca-' + y + '-cand.js',  // ผู้สมัครทุกคนรายเขต โหลดตอนกดกางการ์ดเขต
    namePins: true  // เลข no เป็นแค่ลำดับตัวอักษรในภาค ไม่ใช่เลขเขตจริง → บนแผนที่ใช้ชื่อเขตแทนเลข
  },
  au: {
    id: 'au', worldId: '036', iso2: 'au', asia: false, flag: '../stats/flags/au.svg',
    nameTh: 'ออสเตรเลีย', shortTh: 'ออสเตรเลีย', nameEn: 'Australia', shortEn: 'AU',
    regionUnitTh: 'รัฐ/ดินแดน', regionUnitEn: 'States/Territories',
    badgeTh: '2019–2025 · 3 สมัย', badgeEn: '2019–2025 · 3 elections',
    headlineTh: '8 รัฐ/ดินแดน · Labor 94 · Coalition 43 · Ind 12',
    headlineEn: '8 states/terr. · Labor 94 · Coalition 43 · Ind 12',
    accent: '#E11D48', bbox: [1393, 2808, 4997, 6169], labelOffset: [0, 0],
    years: [
      { id: '2025', label: '2025', dateTh: '3 พ.ค. 2025 · สภาผู้แทนฯ 150 เขต', dateEn: '3 May 2025 · House of Reps', subTh: 'Labor 94 · Coalition 43 · Ind 12 · Greens 1', subEn: 'Labor 94 · Coalition 43 · Ind 12 · Greens 1' },
      { id: '2022', label: '2022', dateTh: '21 พ.ค. 2022 · สภาผู้แทนฯ 151 เขต', dateEn: '21 May 2022 · House of Reps', subTh: 'Labor 77 · Coalition 58 · Ind 10 · Greens 4', subEn: 'Labor 77 · Coalition 58 · Ind 10 · Greens 4' },
      { id: '2019', label: '2019', dateTh: '18 พ.ค. 2019 · สภาผู้แทนฯ 151 เขต', dateEn: '18 May 2019 · House of Reps', subTh: 'Coalition 77 · Labor 68 · Ind 3 · Greens 1', subEn: 'Coalition 77 · Labor 68 · Ind 3 · Greens 1' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/au.js', dataSrc: y => 'world/data/au-' + y + '.js',
    candSrc: y => 'world/data/au-' + y + '-cand.js',  // ผู้สมัครทุกคนรายเขต 150 เขต โหลดตอนกดกางการ์ดเขต
    namePins: true  // เลข no เป็นแค่ลำดับตัวอักษรในภาค ไม่ใช่เลขเขตจริง → บนแผนที่ใช้ชื่อเขตแทนเลข
  },
  br: {
    id: 'br', worldId: '076', iso2: 'br', asia: false, flag: '../stats/flags/br.svg',
    nameTh: 'บราซิล', shortTh: 'บราซิล', nameEn: 'Brazil', shortEn: 'BR',
    regionUnitTh: 'รัฐ/เขตสหพันธรัฐ', regionUnitEn: 'States/DF',
    badgeTh: '2018–2026 · 3 สมัย', badgeEn: '2018–2026 · 3 elections',
    headlineTh: 'ลูลา 51.8% vs ฟลาวิโอ บอลโซนาโร 48.2% (รอบ 2)',
    headlineEn: 'Lula 51.8% vs Flávio Bolsonaro 48.2% (Runoff)',
    accent: '#DC2626', bbox: [-15171, 1405, -11682, 5042], labelOffset: [0, 0],
    years: [
      { id: '2026', label: '2026', dateTh: '25 ต.ค. 2026 · ปธน. รอบ 2', dateEn: '25 Oct 2026 · Pres. Runoff', subTh: 'Lula 51.79% (64.3M) · Bolsonaro 48.21% (59.8M)', subEn: 'Lula 51.79% (64.3M) · Bolsonaro 48.21% (59.8M)' },
      { id: '2022', label: '2022', dateTh: '30 ต.ค. 2022 · ปธน. รอบ 2', dateEn: '30 Oct 2022 · Pres. Runoff', subTh: 'Lula 50.90% (60.3M) · Bolsonaro 49.10% (58.2M)', subEn: 'Lula 50.90% · Bolsonaro 49.10%' },
      { id: '2018', label: '2018', dateTh: '28 ต.ค. 2018 · ปธน. รอบ 2', dateEn: '28 Oct 2018 · Pres. Runoff', subTh: 'Bolsonaro 55.13% (57.8M) · Haddad 44.87% (47.0M)', subEn: 'Bolsonaro 55.13% · Haddad 44.87%' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/br.js', dataSrc: y => 'world/data/br-' + y + '.js', candSrc: y => 'world/data/br-' + y + '-cand.js'
  },
  za: {
    id: 'za', worldId: '710', iso2: 'za', asia: false, flag: '../stats/flags/za.svg',
    nameTh: 'แอฟริกาใต้', shortTh: 'แอฟริกาใต้', nameEn: 'South Africa', shortEn: 'ZA',
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    badgeTh: '2014–2024 · 3 สมัย', badgeEn: '2014–2024 · 3 elections',
    headlineTh: '9 จังหวัด · ANC 159 · DA 87 · MK 58 · EFF 39',
    headlineEn: '9 provinces · ANC 159 · DA 87 · MK 58 · EFF 39',
    accent: '#EAB308', bbox: [-7154, 3875, -5693, 5160], labelOffset: [0, 0],
    years: [
      { id: '2024', label: '2024', dateTh: '29 พ.ค. 2024 · สมัชชาแห่งชาติ 400 ที่นั่ง', dateEn: '29 May 2024 · National Assembly', subTh: 'ANC 159 (40.2%) · DA 87 · MK 58 · EFF 39', subEn: 'ANC 159 (40.2%) · DA 87 · MK 58 · EFF 39' },
      { id: '2019', label: '2019', dateTh: '8 พ.ค. 2019 · สมัชชาแห่งชาติ 400 ที่นั่ง', dateEn: '8 May 2019 · National Assembly', subTh: 'ANC 230 (57.5%) · DA 84 · EFF 44 · IFP 14', subEn: 'ANC 230 (57.5%) · DA 84 · EFF 44 · IFP 14' },
      { id: '2014', label: '2014', dateTh: '7 พ.ค. 2014 · สมัชชาแห่งชาติ 400 ที่นั่ง', dateEn: '7 May 2014 · National Assembly', subTh: 'ANC 249 (62.2%) · DA 89 · EFF 25 · IFP 10', subEn: 'ANC 249 (62.2%) · DA 89 · EFF 25 · IFP 10' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/za.js', dataSrc: y => 'world/data/za-' + y + '.js',
    candSrc: y => 'world/data/za-' + y + '-cand.js'  // คะแนนจริงและที่นั่งภูมิภาค 9 จังหวัด (200 ที่นั่งภูมิภาค) โหลดตอนกดกางการ์ดเขต
  },
  tr: {
    id: 'tr', worldId: '792', iso2: 'tr', asia: true, flag: '../stats/flags/tr.svg',
    nameTh: 'ตุรกี', shortTh: 'ตุรกี', nameEn: 'Turkey', shortEn: 'TR',
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    badgeTh: 'ปธน. 2023 · 81 จว.', badgeEn: 'Pres. 2023 · 81 prov.',
    headlineTh: 'แอร์โดอัน 52.2% vs คิลิชดาโรกลู 47.8% (รอบ 2)',
    headlineEn: 'Erdoğan 52.2% vs Kılıçdaroğlu 47.8% (Runoff)',
    accent: '#F59E0B', bbox: [-6338, -2255, -4641, -1538], labelOffset: [0, 14],
    years: [
      { id: '2023', label: '2023', dateTh: '28 พ.ค. 2023 · ปธน. รอบ 2', dateEn: '28 May 2023 · Pres. Runoff', subTh: 'Erdoğan 52.18% · Kılıçdaroğlu 47.82%', subEn: 'Erdoğan 52.18% · Kılıçdaroğlu 47.82%' }
    ],
    defaultYear: '2023', geoSrc: 'world/geo/tr.js', dataSrc: y => 'world/data/tr-' + y + '.js', candSrc: y => 'world/data/tr-' + y + '-cand.js'
  },
  mx: {
    id: 'mx', worldId: '484', iso2: 'mx', asia: false, flag: '../stats/flags/mx.svg',
    nameTh: 'เม็กซิโก', shortTh: 'เม็กซิโก', nameEn: 'Mexico', shortEn: 'MX',
    regionUnitTh: 'รัฐ', regionUnitEn: 'States',
    badgeTh: 'ปธน. 2024 · สภา 2021', badgeEn: 'Pres. 2024 · Deputies 2021',
    headlineTh: 'ปธน. 2024 ไชน์บาวม์ 59.8% · สภา 2021 Morena 278 / VXM 199 (300 เขต)',
    headlineEn: 'Pres. 2024 Sheinbaum 59.8% · Deputies 2021 Morena 278 (300 SMDs)',
    accent: '#991B1B', bbox: [-19096, -1207, -16295, 562], labelOffset: [-10, 14],
    years: [
      { id: '2024', label: 'ปธน. 2024', dateTh: '2 มิ.ย. 2024 · เลือกตั้ง ปธน.', dateEn: '2 Jun 2024 · Presidential', subTh: 'Sheinbaum 59.75% (31 รัฐ) · Gálvez 27.45%', subEn: 'Sheinbaum 59.75% (31 states) · Gálvez 27.45%' },
      { id: '2021l', label: 'สภา 2021', dateTh: '6 มิ.ย. 2021 · สภาผู้แทนฯ 500 ที่นั่ง (300 เขต)', dateEn: '6 Jun 2021 · Chamber of Deputies (300 SMDs)', subTh: 'Morena–PT–PVEM 278 · VXM 199 · MC 23', subEn: 'Morena–PT–PVEM 278 · VXM 199 · MC 23' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/mx.js', dataSrc: y => 'world/data/mx-' + y + '.js',
    candSrc: y => 'world/data/mx-' + y + '-cand.js'  // ผู้สมัครรายเขต 300 เขต (สภา 2021) โหลดตอนกดกางการ์ดเขต
  },
  it: {
    id: 'it', worldId: '380', iso2: 'it', asia: false, flag: '../stats/flags/it.svg',
    nameTh: 'อิตาลี', shortTh: 'อิตาลี', nameEn: 'Italy', shortEn: 'IT',
    regionUnitTh: 'แคว้น', regionUnitEn: 'Regions',
    badgeTh: 'สภา 2022 · 400 ที่นั่ง', badgeEn: 'Chamber 2022 · 400',
    headlineTh: '20 แคว้น · ฝ่ายขวา CDX 237 · ซ้าย CSX 85 · M5S 52',
    headlineEn: '20 regions · CDX 237 · CSX 85 · M5S 52',
    accent: '#2563EB', bbox: [-8024, -2876, -6971, -1630], labelOffset: [16, 16],
    years: [
      { id: '2022', label: '2022', dateTh: '25 ก.ย. 2022 · สภาผู้แทนฯ 400 ที่นั่ง', dateEn: '25 Sep 2022 · Chamber of Deputies', subTh: 'CDX 237 · CSX 85 · M5S 52 · A-IV 21', subEn: 'CDX 237 · CSX 85 · M5S 52 · A-IV 21' }
    ],
    defaultYear: '2022', geoSrc: 'world/geo/it.js', dataSrc: y => 'world/data/it-' + y + '.js',
    candSrc: y => 'world/data/it-' + y + '-cand.js'  // ผู้สมัครทุกคนรายเขตเดี่ยว 147 เขต โหลดตอนกดกางการ์ดเขต
  },
  es: {
    id: 'es', worldId: '724', iso2: 'es', asia: false, flag: '../stats/flags/es.svg',
    nameTh: 'สเปน', shortTh: 'สเปน', nameEn: 'Spain', shortEn: 'ES',
    regionUnitTh: 'แคว้น/นครปกครองตนเอง', regionUnitEn: 'Regions',
    badgeTh: 'สภา 2026 · 350 ที่นั่ง', badgeEn: 'Congress 2026 · 350',
    headlineTh: '19 แคว้น · PP 134 (รวม UPN 2) · PSOE 117 · Vox 52 · ERC 11 · FA 10',
    headlineEn: '19 regions · PP 134 (incl. UPN 2) · PSOE 117 · Vox 52 · ERC 11 · FA 10',
    accent: '#0284C7', bbox: [-9436, -2460, -8228, -1479], labelOffset: [-26, 18],
    years: [
      { id: '2026', label: '2026', dateTh: '29 พ.ย. 2026 · สภาผู้แทนฯ 350 ที่นั่ง', dateEn: '29 Nov 2026 · Congress of Deputies', subTh: 'PP 134 · PSOE 117 · Vox 52 · ERC 11 · FA 10', subEn: 'PP 134 · PSOE 117 · Vox 52 · ERC 11 · FA 10' },
      { id: '2023', label: '2023', dateTh: '23 ก.ค. 2023 · สภาผู้แทนฯ 350 ที่นั่ง', dateEn: '23 Jul 2023 · Congress of Deputies', subTh: 'PP 137 · PSOE 121 · Vox 33 · Sumar 31', subEn: 'PP 137 · PSOE 121 · Vox 33 · Sumar 31' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/es.js', dataSrc: y => 'world/data/es-' + y + '.js',
    candSrc: y => 'world/data/es-' + y + '-cand.js'  // คะแนนพรรคและที่นั่งรายจังหวัด 52 จังหวัด (350 ที่นั่งสภาผู้แทนฯ) โหลดตอนกดกางการ์ดเขต
  },
  pl: {
    id: 'pl', worldId: '616', iso2: 'pl', asia: false, flag: '../stats/flags/pl.svg',
    nameTh: 'โปแลนด์', shortTh: 'โปแลนด์', nameEn: 'Poland', shortEn: 'PL',
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Voivodeships',
    badgeTh: 'ปธน. 2025 · สภา 2023', badgeEn: 'Pres. 2025 · Sejm 2023',
    headlineTh: 'ปธน. 2025 นาวรอตสกี 50.89% · สภา 2023 PiS 194 / KO 157 / TD 65',
    headlineEn: 'Pres. 2025 Nawrocki 50.89% · Sejm 2023 PiS 194 / KO 157 / TD 65',
    accent: '#2563EB', bbox: [-7360, -3970, -6473, -3130], labelOffset: [22, -16],
    years: [
      { id: '2025', label: 'ปธน. 2025', dateTh: '1 มิ.ย. 2025 · ปธน. รอบ 2', dateEn: '1 Jun 2025 · Pres. Runoff', subTh: 'Nawrocki 50.89% · Trzaskowski 49.11%', subEn: 'Nawrocki 50.89% · Trzaskowski 49.11%' },
      { id: '2023', label: 'สภา 2023', dateTh: '15 ต.ค. 2023 · สภา Sejm 460 ที่นั่ง (41 เขต)', dateEn: '15 Oct 2023 · Sejm (460 seats · 41 dists)', subTh: 'PiS 194 · KO 157 · Third Way 65 · Left 26 · Konf 18', subEn: 'PiS 194 · KO 157 · TD 65 · Left 26 · Konf 18' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/pl.js', dataSrc: y => 'world/data/pl-' + y + '.js',
    candSrc: y => 'world/data/pl-' + y + '-cand.js'  // คะแนนพรรครายเขต 41 เขต Sejm (สภา 2023 · 460 ที่นั่ง) โหลดตอนกดกางการ์ดเขต
  },
  ar: {
    id: 'ar', worldId: '032', iso2: 'ar', asia: false, flag: '../stats/flags/ar.svg',
    nameTh: 'อาร์เจนตินา', shortTh: 'อาร์เจนตินา', nameEn: 'Argentina', shortEn: 'AR',
    regionUnitTh: 'รัฐ/เขตปกครอง', regionUnitEn: 'Provinces/CABA',
    badgeTh: 'ปธน. 2023 · 24 รัฐ', badgeEn: 'Pres. 2023 · 24 prov.',
    headlineTh: 'มิเลย์ (LLA) 55.65% vs มัสซา (UP) 44.35%',
    headlineEn: 'Milei (LLA) 55.65% vs Massa (UP) 44.35%',
    accent: '#7C3AED', bbox: [-15125, 3844, -13361, 7699], labelOffset: [0, 10],
    years: [
      { id: '2023', label: '2023', dateTh: '19 พ.ย. 2023 · ปธน. รอบ 2', dateEn: '19 Nov 2023 · Pres. Runoff', subTh: 'Milei 55.65% (20 รัฐ) · Massa 44.35% (4 รัฐ)', subEn: 'Milei 55.65% (20) · Massa 44.35% (4)' }
    ],
    defaultYear: '2023', geoSrc: 'world/geo/ar.js', dataSrc: y => 'world/data/ar-' + y + '.js', candSrc: y => 'world/data/ar-' + y + '-cand.js'
  },
  ng: {
    id: 'ng', worldId: '566', iso2: 'ng', asia: false, flag: '../stats/flags/ng.svg',
    nameTh: 'ไนจีเรีย', shortTh: 'ไนจีเรีย', nameEn: 'Nigeria', shortEn: 'NG',
    regionUnitTh: 'รัฐ/FCT', regionUnitEn: 'States/FCT',
    badgeTh: 'ปธน. 2023 · 37 รัฐ', badgeEn: 'Pres. 2023 · 37 states',
    headlineTh: 'ทินูบู (APC) 36.6% · อาตีกู 29.1% · โอบี 25.4%',
    headlineEn: 'Tinubu 36.6% · Atiku 29.1% · Obi 25.4%',
    accent: '#0EA5E9', bbox: [-8373, 621, -7312, 1485], labelOffset: [0, 0],
    years: [
      { id: '2023', label: '2023', dateTh: '25 ก.พ. 2023 · เลือกตั้ง ปธน.', dateEn: '25 Feb 2023 · Presidential', subTh: 'APC 36.6% · PDP 29.1% · LP 25.4% · NNPP 6.2%', subEn: 'APC 36.6% · PDP 29.1% · LP 25.4% · NNPP 6.2%' }
    ],
    defaultYear: '2023', geoSrc: 'world/geo/ng.js', dataSrc: y => 'world/data/ng-' + y + '.js', candSrc: y => 'world/data/ng-' + y + '-cand.js'
  },
  lk: {
    id: 'lk', worldId: '144', iso2: 'lk', asia: true, flag: '../stats/flags/lk.svg',
    nameTh: 'ศรีลังกา', shortTh: 'ศรีลังกา', nameEn: 'Sri Lanka', shortEn: 'LK',
    regionUnitTh: 'เขตเลือกตั้ง', regionUnitEn: 'Electoral Districts',
    badgeTh: 'ปธน. 2024 · 22 เขต', badgeEn: 'Pres. 2024 · 22 dist.',
    headlineTh: 'ดิสสานายาเก (NPP) 42.3% (รอบ 2: 55.9%) vs SJB 32.8%',
    headlineEn: 'Dissanayake (NPP) 42.3% (R2: 55.9%) vs SJB 32.8%',
    accent: '#C026D3', bbox: [-1555, 989, -1358, 1339], labelOffset: [22, 18],
    years: [
      { id: '2024', label: '2024', dateTh: '21 ก.ย. 2024 · เลือกตั้ง ปธน.', dateEn: '21 Sep 2024 · Presidential', subTh: 'NPP 42.3% (15 เขต) · SJB 32.8% (7 เขต) · Ranil 17.3%', subEn: 'NPP 42.3% · SJB 32.8% · Ranil 17.3%' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/lk.js', dataSrc: y => 'world/data/lk-' + y + '.js', candSrc: y => 'world/data/lk-' + y + '-cand.js'
  },
  pk: {
    id: 'pk', worldId: '586', iso2: 'pk', asia: true, flag: '../stats/flags/pk.svg',
    nameTh: 'ปากีสถาน', shortTh: 'ปากีสถาน', nameEn: 'Pakistan', shortEn: 'PK',
    regionUnitTh: 'แคว้น/เขตนครหลวง', regionUnitEn: 'Provinces/ICT',
    badgeTh: 'สภา 2024 · 266 เขต', badgeEn: 'NA 2024 · 266 seats',
    headlineTh: '5 แคว้น · PTI 93 · PML-N 75 · PPP 54 · MQM 17',
    headlineEn: '5 regions · PTI 93 · PML-N 75 · PPP 54 · MQM 17',
    accent: '#16A34A', bbox: [-3218, -1653, -1933, -301], labelOffset: [-26, -12],
    years: [
      { id: '2024', label: '2024', dateTh: '8 ก.พ. 2024 · สภาแห่งชาติ 266 เขต', dateEn: '8 Feb 2024 · National Assembly', subTh: 'PTI 93 · PML-N 75 · PPP 54 · MQM 17', subEn: 'PTI 93 · PML-N 75 · PPP 54 · MQM 17' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/pk.js', dataSrc: y => 'world/data/pk-' + y + '.js',
    candSrc: y => 'world/data/pk-' + y + '-cand.js'  // ผู้สมัครรายเขต 266 เขต โหลดตอนกดกางการ์ดเขต
  },
  nl: {
    id: 'nl', worldId: '528', iso2: 'nl', asia: false, flag: '../stats/flags/nl.svg',
    nameTh: 'เนเธอร์แลนด์', shortTh: 'เนเธอร์แลนด์', nameEn: 'Netherlands', shortEn: 'NL',
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    badgeTh: '2023–2025 · 2 สมัย', badgeEn: '2023–2025 · 2 elections',
    headlineTh: '12 จังหวัด · D66 26 · PVV 26 · VVD 22 · GL/PvdA 20',
    headlineEn: '12 provinces · D66 26 · PVV 26 · VVD 22 · GL/PvdA 20',
    accent: '#16A34A', bbox: [-8319, -3779, -7971, -3371], labelOffset: [-26, -12],
    years: [
      { id: '2025', label: '2025', dateTh: '29 ต.ค. 2025 · สภาผู้แทนฯ 150 ที่นั่ง', dateEn: '29 Oct 2025 · House of Reps', subTh: 'D66 26 (16.9%) · PVV 26 (16.7%) · VVD 22 · GL/PvdA 20', subEn: 'D66 26 · PVV 26 · VVD 22 · GL/PvdA 20' },
      { id: '2023', label: '2023', dateTh: '22 พ.ย. 2023 · สภาล่าง 150 ที่นั่ง', dateEn: '22 Nov 2023 · 150 Seats', subTh: 'PVV 37 · GL/PvdA 25 · VVD 24 · NSC 20', subEn: 'PVV 37 · GL/PvdA 25 · VVD 24 · NSC 20' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/nl.js', dataSrc: y => 'world/data/nl-' + y + '.js',
    candSrc: y => 'world/data/nl-' + y + '-cand.js'  // คะแนน 15 พรรค + อื่นๆ ราย 12 จังหวัด (สภา 150 ที่นั่ง) โหลดตอนกดกางการ์ดเขต
  },
  no: {
    id: 'no', worldId: '578', iso2: 'no', asia: false, flag: '../stats/flags/no.svg',
    nameTh: 'นอร์เวย์', shortTh: 'นอร์เวย์', nameEn: 'Norway', shortEn: 'NO',
    regionUnitTh: 'มณฑล', regionUnitEn: 'Counties',
    badgeTh: 'สภา 2025 · 169 ที่นั่ง', badgeEn: 'Storting 2025 · 169',
    headlineTh: '11 มณฑล · แรงงาน Ap 53 · FrP 47 · Høyre 24',
    headlineEn: '11 counties · Ap 53 · FrP 47 · Høyre 24',
    accent: '#E11D48', bbox: [-8186, -7262, -5860, -4474], labelOffset: [-34, -10],
    years: [
      { id: '2025', label: '2025', dateTh: '8 ก.ย. 2025 · สภาสตอร์ทิง 169 ที่นั่ง', dateEn: '8 Sep 2025 · Storting', subTh: 'Ap 53 (28.0%) · FrP 47 (23.8%) · Høyre 24 (14.6%)', subEn: 'Ap 53 · FrP 47 · H 24' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/no.js', dataSrc: y => 'world/data/no-' + y + '.js',
    candSrc: y => 'world/data/no-' + y + '-cand.js'  // ผลคะแนนรายเขต 19 เขต โหลดตอนกดกางการ์ดเขต
  },
  ke: {
    id: 'ke', worldId: '404', iso2: 'ke', asia: false, flag: '../stats/flags/ke.svg',
    nameTh: 'เคนยา', shortTh: 'เคนยา', nameEn: 'Kenya', shortEn: 'KE',
    regionUnitTh: 'เคาน์ตี', regionUnitEn: 'Counties',
    badgeTh: 'ปธน. 2022 · 47 เคาน์ตี', badgeEn: 'Pres. 2022 · 47 counties',
    headlineTh: 'รูโต (UDA) 50.49% vs โอดิงกา (Azimio) 48.85%',
    headlineEn: 'Ruto (UDA) 50.49% vs Odinga (Azimio) 48.85%',
    accent: '#EAB308', bbox: [-5607, 1382, -4899, 2278], labelOffset: [16, 0],
    years: [
      { id: '2022', label: '2022', dateTh: '9 ส.ค. 2022 · เลือกตั้ง ปธน.', dateEn: '9 Aug 2022 · Presidential', subTh: 'Ruto 50.49% (21 เคาน์ตี) · Odinga 48.85% (26 เคาน์ตี)', subEn: 'Ruto 50.49% · Odinga 48.85%' }
    ],
    defaultYear: '2022', geoSrc: 'world/geo/ke.js', dataSrc: y => 'world/data/ke-' + y + '.js', candSrc: y => 'world/data/ke-' + y + '-cand.js'
  },
  co: {
    id: 'co', worldId: '170', iso2: 'co', asia: false, flag: '../stats/flags/co.svg',
    nameTh: 'โคลอมเบีย', shortTh: 'โคลอมเบีย', nameEn: 'Colombia', shortEn: 'CO',
    regionUnitTh: 'จังหวัด/โบโกตา', regionUnitEn: 'Departments/Bogotá',
    badgeTh: 'ปธน. 2026 · 33 จว.', badgeEn: 'Pres. 2026 · 33 depts',
    headlineTh: 'เด ลา เอสปรีเอยา 49.66% vs เซเปดา 48.70% (รอบ 2)',
    headlineEn: 'De la Espriella 49.66% vs Cepeda 48.70% (Runoff)',
    accent: '#2563EB', bbox: [-15612, 752, -14535, 2238], labelOffset: [-18, -10],
    years: [
      { id: '2026', label: '2026', dateTh: 'มิ.ย. 2026 · ปธน. รอบ 2', dateEn: 'Jun 2026 · Pres. Runoff', subTh: 'De la Espriella 49.66% · Cepeda 48.70%', subEn: 'De la Espriella 49.66% · Cepeda 48.70%' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/co.js', dataSrc: y => 'world/data/co-' + y + '.js', candSrc: y => 'world/data/co-' + y + '-cand.js'
  },
  pe: {
    id: 'pe', worldId: '604', iso2: 'pe', asia: false, flag: '../stats/flags/pe.svg',
    nameTh: 'เปรู', shortTh: 'เปรู', nameEn: 'Peru', shortEn: 'PE',
    regionUnitTh: 'แคว้น', regionUnitEn: 'Regions',
    badgeTh: 'ปธน. 2026 · 25 แคว้น', badgeEn: 'Pres. 2026 · 25 regions',
    headlineTh: 'ฟูจิโมริ 50.14% vs ซานเชซ 49.86% (ห่าง 49,641 เสียง)',
    headlineEn: 'Fujimori 50.14% vs Sánchez 49.86% (Runoff)',
    accent: '#F97316', bbox: [-15817, 1865, -14693, 3519], labelOffset: [-24, 10],
    years: [
      { id: '2026', label: '2026', dateTh: '7 มิ.ย. 2026 · ปธน. รอบ 2', dateEn: '7 Jun 2026 · Pres. Runoff', subTh: 'Fujimori 50.14% (9.22M) · Sánchez 49.86% (9.17M)', subEn: 'Fujimori 50.14% · Sánchez 49.86%' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/pe.js', dataSrc: y => 'world/data/pe-' + y + '.js', candSrc: y => 'world/data/pe-' + y + '-cand.js'
  },
  cl: {
    id: 'cl', worldId: '152', iso2: 'cl', asia: false, flag: '../stats/flags/cl.svg',
    nameTh: 'ชิลี', shortTh: 'ชิลี', nameEn: 'Chile', shortEn: 'CL',
    regionUnitTh: 'แคว้น', regionUnitEn: 'Regions',
    badgeTh: 'ปธน. 2025 · 16 แคว้น', badgeEn: 'Pres. 2025 · 16 regions',
    headlineTh: 'กัสต์ 58.17% (16/16 แคว้น) vs ฮารา 41.83% (รอบ 2)',
    headlineEn: 'Kast 58.17% (16/16) vs Jara 41.83% (Runoff)',
    accent: '#1D4ED8', bbox: [-15318, 3439, -14496, 7866], labelOffset: [-48, 8],
    years: [
      { id: '2025', label: '2025', dateTh: '14 ธ.ค. 2025 · ปธน. รอบ 2', dateEn: '14 Dec 2025 · Pres. Runoff', subTh: 'Kast 58.17% (7.26M) · Jara 41.83% (5.22M)', subEn: 'Kast 58.17% · Jara 41.83%' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/cl.js', dataSrc: y => 'world/data/cl-' + y + '.js', candSrc: y => 'world/data/cl-' + y + '-cand.js'
  },
  se: {
    id: 'se', worldId: '752', iso2: 'se', asia: false, flag: '../stats/flags/se.svg',
    nameTh: 'สวีเดน', shortTh: 'สวีเดน', nameEn: 'Sweden', shortEn: 'SE',
    regionUnitTh: 'มณฑล', regionUnitEn: 'Counties',
    badgeTh: 'สภา 2026 · 349 ที่นั่ง', badgeEn: 'Riksdag 2026 · 349',
    headlineTh: '21 มณฑล · S 99 · M 70 · SD 62 · V 30 · C 25',
    headlineEn: '21 counties · S 99 · M 70 · SD 62 · V 30',
    accent: '#E11D48', bbox: [-7627, -6707, -6472, -4048], labelOffset: [32, -16],
    years: [
      { id: '2026', label: '2026', dateTh: '13 ก.ย. 2026 · สภาริกส์ดาก 349 ที่นั่ง', dateEn: '13 Sep 2026 · Riksdag', subTh: 'S 99 (28.0%) · M 70 (19.9%) · SD 62 (17.5%)', subEn: 'S 99 · M 70 · SD 62' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/se.js', dataSrc: y => 'world/data/se-' + y + '.js',
    candSrc: y => 'world/data/se-' + y + '-cand.js'  // ผลคะแนนรายเขต 29 เขต โหลดตอนกดกางการ์ดเขต
  },
  gh: {
    id: 'gh', worldId: '288', iso2: 'gh', asia: false, flag: '../stats/flags/gh.svg',
    nameTh: 'กานา', shortTh: 'กานา', nameEn: 'Ghana', shortEn: 'GH',
    regionUnitTh: 'ภูมิภาค', regionUnitEn: 'Regions',
    badgeTh: 'ปธน. 2024 · 16 ภูมิภาค', badgeEn: 'Pres. 2024 · 16 regions',
    headlineTh: 'มาฮามา (NDC) 56.42% (13 ภาค) vs บาวูเมีย (NPP) 41.75%',
    headlineEn: 'Mahama (NDC) 56.42% vs Bawumia (NPP) 41.75%',
    accent: '#16A34A', bbox: [-8901, 867, -8506, 1443], labelOffset: [-18, 12],
    years: [
      { id: '2024', label: '2024', dateTh: '7 ธ.ค. 2024 · เลือกตั้ง ปธน.', dateEn: '7 Dec 2024 · Presidential', subTh: 'Mahama 56.42% (6.59M) · Bawumia 41.75% (4.88M)', subEn: 'Mahama 56.42% · Bawumia 41.75%' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/gh.js', dataSrc: y => 'world/data/gh-' + y + '.js', candSrc: y => 'world/data/gh-' + y + '-cand.js'
  },
  bd: {
    id: 'bd', worldId: '050', iso2: 'bd', asia: true, flag: '../stats/flags/bd.svg',
    nameTh: 'บังกลาเทศ', shortTh: 'บังกลาเทศ', nameEn: 'Bangladesh', shortEn: 'BD',
    regionUnitTh: 'ภาค', regionUnitEn: 'Divisions',
    badgeTh: 'สภา 2026 · 300 เขต', badgeEn: 'GE 2026 · 300 seats',
    headlineTh: '8 ภาค · BNP+ 213 ที่นั่ง vs แนวร่วม 11 พรรค (Jamaat+) 77',
    headlineEn: '8 divisions · BNP+ 213 vs 11-Party Alliance 77',
    accent: '#16A34A', bbox: [-814, -584, -400, -14], labelOffset: [12, -16],
    years: [
      { id: '2026', label: '2026', dateTh: '12 ก.พ. 2026 · จาติยา สังสัด', dateEn: '12 Feb 2026 · Jatiya Sangsad', subTh: 'BNP+ 213 (49.97%) · Jamaat/11P 77 · Ind 7 · IAB 1', subEn: 'BNP+ 213 · 11-Party 77 · Ind 7 · IAB 1' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/bd.js', dataSrc: y => 'world/data/bd-' + y + '.js',
    candSrc: y => 'world/data/bd-' + y + '-cand.js'  // ผู้สมัครรายเขต 299 เขต โหลดตอนกดกางการ์ดเขต
  },
  hu: {
    id: 'hu', worldId: '348', iso2: 'hu', asia: false, flag: '../stats/flags/hu.svg',
    nameTh: 'ฮังการี', shortTh: 'ฮังการี', nameEn: 'Hungary', shortEn: 'HU',
    regionUnitTh: 'มณฑล/เมืองหลวง', regionUnitEn: 'Counties/Capital',
    badgeTh: 'สภา 2026 · 199 ที่นั่ง', badgeEn: 'NA 2026 · 199 seats',
    headlineTh: '20 เขต · Tisza 141 (2 ใน 3!) · Fidesz 52 · MH 6',
    headlineEn: '20 regions · Tisza 141 · Fidesz 52 · MH 6',
    accent: '#0EA5E9', bbox: [-7183, -3073, -6584, -2706], labelOffset: [22, 6],
    years: [
      { id: '2026', label: '2026', dateTh: '12 เม.ย. 2026 · สมัชชาแห่งชาติ 199 ที่นั่ง', dateEn: '12 Apr 2026 · National Assembly', subTh: 'Tisza 141 (53.2%) · Fidesz–KDNP 52 (38.6%) · MH 6', subEn: 'Tisza 141 · Fidesz 52 · MH 6' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/hu.js', dataSrc: y => 'world/data/hu-' + y + '.js',
    candSrc: y => 'world/data/hu-' + y + '-cand.js'  // ผู้สมัครทุกคนรายเขตเดี่ยว 106 เขต โหลดตอนกดกางการ์ดเขต
  },
  nz: {
    id: 'nz', worldId: '554', iso2: 'nz', asia: false, flag: '../stats/flags/nz.svg',
    nameTh: 'นิวซีแลนด์', shortTh: 'นิวซีแลนด์', nameEn: 'New Zealand', shortEn: 'NZ',
    regionUnitTh: 'แคว้น', regionUnitEn: 'Regions',
    badgeTh: 'สภา 2026 · 130 ที่นั่ง', badgeEn: 'GE 2026 · 130 seats',
    headlineTh: '16 แคว้น · National 40 · Labour 36 (29.9%) · Green 17',
    headlineEn: '16 regions · Nat 40 · Lab 36 (29.9%) · Grn 17',
    accent: '#0284C7', bbox: [6135, 5114, 7206, 6630], labelOffset: [10, 0],
    years: [
      { id: '2026', label: '2026', dateTh: '7 พ.ย. 2026 · สภาผู้แทนฯ MMP 130 ที่นั่ง', dateEn: '7 Nov 2026 · House of Reps', subTh: 'NAT 40 · LAB 36 · GRN 17 · ACT 13 · NZF 12 · TOP 7 · TPM 5', subEn: 'NAT 40 · LAB 36 · GRN 17 · ACT 13 · NZF 12 · TOP 7 · TPM 5' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/nz.js', dataSrc: y => 'world/data/nz-' + y + '.js',
    candSrc: y => 'world/data/nz-' + y + '-cand.js',  // ผู้สมัครทุกคนรายเขต 71 เขต โหลดตอนกดกางการ์ดเขต
    namePins: true  // เลข no เป็นแค่ลำดับตัวอักษรในภาค ไม่ใช่เลขเขตจริง → บนแผนที่ใช้ชื่อเขตแทนเลข
  },
  pt: {
    id: 'pt', worldId: '620', iso2: 'pt', asia: false, flag: '../stats/flags/pt.svg',
    nameTh: 'โปรตุเกส', shortTh: 'โปรตุเกส', nameEn: 'Portugal', shortEn: 'PT',
    regionUnitTh: 'เขต/หมู่เกาะ', regionUnitEn: 'Districts/Regions',
    badgeTh: 'ปธน. 2026 · สภา 2025', badgeEn: 'Pres. 2026 · Parl. 2025',
    headlineTh: 'ปธน. 2026 เซกูรู 66.84% · สภา 2025 AD 91 / Chega 60 / PS 58',
    headlineEn: 'Pres. 2026 Seguro 66.84% · Parl. 2025 AD 91 / Chega 60 / PS 58',
    accent: '#E11D48', bbox: [-9454, -2262, -9160, -1665], labelOffset: [-42, 4],
    years: [
      { id: '2026', label: 'ปธน. 2026', dateTh: '8 ก.พ. 2026 · ปธน. รอบ 2', dateEn: '8 Feb 2026 · Pres. Runoff', subTh: 'Seguro 66.84% (3.50M) · Ventura 33.16% (1.74M)', subEn: 'Seguro 66.84% · Ventura 33.16%' },
      { id: '2025', label: 'สภา 2025', dateTh: '18 พ.ค. 2025 · สภาผู้แทนฯ 230 ที่นั่ง (20 เขตในประเทศ)', dateEn: '18 May 2025 · Assembly (230 seats · 20 districts)', subTh: 'AD 91 · Chega 60 · PS 58 · IL 9 · L 6', subEn: 'AD 91 · Chega 60 · PS 58 · IL 9 · L 6' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/pt.js', dataSrc: y => 'world/data/pt-' + y + '.js',
    candSrc: y => 'world/data/pt-' + y + '-cand.js'  // คะแนนพรรครายเขต 20 เขตในประเทศ (สภา 2025 · 226/230 ที่นั่ง) โหลดตอนกดกางการ์ดเขต
  },
  ro: {
    id: 'ro', worldId: '642', iso2: 'ro', asia: false, flag: '../stats/flags/ro.svg',
    nameTh: 'โรมาเนีย', shortTh: 'โรมาเนีย', nameEn: 'Romania', shortEn: 'RO',
    regionUnitTh: 'มณฑล', regionUnitEn: 'Counties',
    badgeTh: 'ปธน. 2025 · 42 มณฑล', badgeEn: 'Pres. 2025 · 42 counties',
    headlineTh: 'นีกูชอร์ ดัน 53.60% vs ซีมีออน (AUR) 46.40% (รอบ 2)',
    headlineEn: 'Nicușor Dan 53.60% vs Simion (AUR) 46.40%',
    accent: '#16A34A', bbox: [-6817, -3031, -5979, -2439], labelOffset: [26, -6],
    years: [
      { id: '2025', label: '2025', dateTh: '18 พ.ค. 2025 · ปธน. รอบ 2', dateEn: '18 May 2025 · Pres. Runoff', subTh: 'Dan 53.60% (6.17M) · Simion 46.40% (5.34M)', subEn: 'Dan 53.60% · Simion 46.40%' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/ro.js', dataSrc: y => 'world/data/ro-' + y + '.js', candSrc: y => 'world/data/ro-' + y + '-cand.js'
  },
  uy: {
    id: 'uy', worldId: '858', iso2: 'uy', asia: false, flag: '../stats/flags/uy.svg',
    nameTh: 'อุรุกวัย', shortTh: 'อุรุกวัย', nameEn: 'Uruguay', shortEn: 'UY',
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Departments',
    badgeTh: 'ปธน. 2024 · 19 จว.', badgeEn: 'Pres. 2024 · 19 depts',
    headlineTh: 'ออร์ซี (Frente Amplio) 52.00% vs เดลกาโด 48.00% (รอบ 2)',
    headlineEn: 'Orsi (Broad Front) 52.00% vs Delgado 48.00%',
    accent: '#E11D48', bbox: [-13794, 4661, -13324, 5175], labelOffset: [36, 10],
    years: [
      { id: '2024', label: '2024', dateTh: '24 พ.ย. 2024 · ปธน. รอบ 2', dateEn: '24 Nov 2024 · Pres. Runoff', subTh: 'Orsi 52.00% (1.21M) · Delgado 48.00% (1.12M)', subEn: 'Orsi 52.00% · Delgado 48.00%' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/uy.js', dataSrc: y => 'world/data/uy-' + y + '.js', candSrc: y => 'world/data/uy-' + y + '-cand.js'
  },
  np: {
    id: 'np', worldId: '524', iso2: 'np', asia: true, flag: '../stats/flags/np.svg',
    nameTh: 'เนปาล', shortTh: 'เนปาล', nameEn: 'Nepal', shortEn: 'NP',
    regionUnitTh: 'รัฐ', regionUnitEn: 'Provinces',
    badgeTh: 'สภา 2026 · 275 ที่นั่ง', badgeEn: 'HoR 2026 · 275 seats',
    headlineTh: '7 รัฐ · RSP 182 (6 รัฐ) · คองเกรส NC 38 · UML 25',
    headlineEn: '7 provinces · RSP 182 · NC 38 · UML 25',
    accent: '#0EA5E9', bbox: [-1519, -970, -798, -557], labelOffset: [4, -22],
    years: [
      { id: '2026', label: '2026', dateTh: '5 มี.ค. 2026 · สภาผู้แทนฯ 275 ที่นั่ง', dateEn: '5 Mar 2026 · House of Reps', subTh: 'RSP 182 (47.8%) · NC 38 · UML 25 · NCP 17 · SSP 7', subEn: 'RSP 182 · NC 38 · UML 25 · NCP 17' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/np.js', dataSrc: y => 'world/data/np-' + y + '.js', candSrc: y => 'world/data/np-' + y + '-cand.js'
  },
  at: {
    id: 'at', worldId: '040', iso2: 'at', asia: false, flag: '../stats/flags/at.svg',
    nameTh: 'ออสเตรีย', shortTh: 'ออสเตรีย', nameEn: 'Austria', shortEn: 'AT',
    regionUnitTh: 'รัฐ', regionUnitEn: 'States',
    badgeTh: 'สภา 2024 · 183 ที่นั่ง', badgeEn: 'NC 2024 · 183 seats',
    headlineTh: '9 รัฐ · FPÖ 57 · ÖVP 51 · SPÖ 41 · NEOS 18',
    headlineEn: '9 states · FPÖ 57 · ÖVP 51 · SPÖ 41 · NEOS 18',
    accent: '#1D4ED8', bbox: [-7767, -3133, -7091, -2784], labelOffset: [-6, 12],
    years: [
      { id: '2024', label: '2024', dateTh: '29 ก.ย. 2024 · สภาแห่งชาติ 183 ที่นั่ง', dateEn: '29 Sep 2024 · National Council', subTh: 'FPÖ 57 (28.9%) · ÖVP 51 · SPÖ 41 · NEOS 18 · Grüne 16', subEn: 'FPÖ 57 · ÖVP 51 · SPÖ 41 · NEOS 18 · Grüne 16' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/at.js', dataSrc: y => 'world/data/at-' + y + '.js',
    candSrc: y => 'world/data/at-' + y + '-cand.js'  // คะแนนพรรคและที่นั่งรายรัฐ 9 รัฐ (148 ที่นั่งระดับรัฐ) โหลดตอนกดกางการ์ดเขต
  },
  cz: {
    id: 'cz', worldId: '203', iso2: 'cz', asia: false, flag: '../stats/flags/cz.svg',
    nameTh: 'เช็กเกีย', shortTh: 'เช็กเกีย', nameEn: 'Czechia', shortEn: 'CZ',
    regionUnitTh: 'แคว้น', regionUnitEn: 'Regions',
    badgeTh: 'สภา 2025 · 200 ที่นั่ง', badgeEn: 'CoD 2025 · 200 seats',
    headlineTh: '14 แคว้น · ANO 80 (13 แคว้น) · SPOLU 52 (ปราก) · STAN 22',
    headlineEn: '14 regions · ANO 80 · SPOLU 52 · STAN 22',
    accent: '#2563EB', bbox: [-7540, -3414, -6941, -3070], labelOffset: [8, -14],
    years: [
      { id: '2025', label: '2025', dateTh: '3–4 ต.ค. 2025 · สภาผู้แทนฯ 200 ที่นั่ง', dateEn: '3–4 Oct 2025 · Chamber of Deputies', subTh: 'ANO 80 (34.5%) · SPOLU 52 · STAN 22 · Pirates 18', subEn: 'ANO 80 · SPOLU 52 · STAN 22 · Pirates 18' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/cz.js', dataSrc: y => 'world/data/cz-' + y + '.js',
    candSrc: y => 'world/data/cz-' + y + '-cand.js'  // คะแนนพรรค 14 แคว้น (รวมพรรคไม่ผ่าน 5% และ Turnout) โหลดตอนกดกางการ์ดเขต
  },
  ch: {
    id: 'ch', worldId: '756', iso2: 'ch', asia: false, flag: '../stats/flags/ch.svg',
    nameTh: 'สวิตเซอร์แลนด์', shortTh: 'สวิส', nameEn: 'Switzerland', shortEn: 'CH',
    regionUnitTh: 'แคนตอน', regionUnitEn: 'Cantons',
    badgeTh: 'สภา 2023 · 200 ที่นั่ง', badgeEn: 'NC 2023 · 200 seats',
    headlineTh: '26 แคนตอน · SVP 62 · SP 41 · Centre 29 · FDP 28',
    headlineEn: '26 cantons · SVP 62 · SP 41 · Centre 29 · FDP 28',
    accent: '#16A34A', bbox: [-8084, -2971, -7682, -2714], labelOffset: [-28, 12],
    years: [
      { id: '2023', label: '2023', dateTh: '22 ต.ค. 2023 · สภาแห่งชาติ 200 ที่นั่ง', dateEn: '22 Oct 2023 · National Council', subTh: 'SVP 62 (27.9%) · SP 41 · Centre 29 · FDP 28 · Grn 23', subEn: 'SVP 62 · SP 41 · Centre 29 · FDP 28 · Grn 23' }
    ],
    defaultYear: '2023', geoSrc: 'world/geo/ch.js', dataSrc: y => 'world/data/ch-' + y + '.js',
    candSrc: y => 'world/data/ch-' + y + '-cand.js'  // คะแนนพรรคและที่นั่งรายแคนตอน 26 แคนตอน (200 ที่นั่ง) โหลดตอนกดกางการ์ดเขต
  },
  bo: {
    id: 'bo', worldId: '068', iso2: 'bo', asia: false, flag: '../stats/flags/bo.svg',
    nameTh: 'โบลิเวีย', shortTh: 'โบลิเวีย', nameEn: 'Bolivia', shortEn: 'BO',
    regionUnitTh: 'แคว้น', regionUnitEn: 'Departments',
    badgeTh: 'ปธน. 2025 · 9 แคว้น', badgeEn: 'Pres. 2025 · 9 depts',
    headlineTh: 'โรดริโก ปาซ (PDC) 54.96% (6 แคว้น) vs กีโรกา 45.04%',
    headlineEn: 'Rodrigo Paz (PDC) 54.96% vs Quiroga 45.04%',
    accent: '#0D9488', bbox: [-14782, 2725, -13702, 3950], labelOffset: [0, 0],
    years: [
      { id: '2025', label: '2025', dateTh: '19 ต.ค. 2025 · ปธน. รอบ 2', dateEn: '19 Oct 2025 · Pres. Runoff', subTh: 'Paz 54.96% (3.52M) · Quiroga 45.04% (2.88M)', subEn: 'Paz 54.96% · Quiroga 45.04%' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/bo.js', dataSrc: y => 'world/data/bo-' + y + '.js', candSrc: y => 'world/data/bo-' + y + '-cand.js'
  },
  ec: {
    id: 'ec', worldId: '218', iso2: 'ec', asia: false, flag: '../stats/flags/ec.svg',
    nameTh: 'เอกวาดอร์', shortTh: 'เอกวาดอร์', nameEn: 'Ecuador', shortEn: 'EC',
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    badgeTh: 'ปธน. 2025 · 24 จว.', badgeEn: 'Pres. 2025 · 24 prov.',
    headlineTh: 'โนบัว (ADN) 55.63% (19 จว.) vs กอนซาเลซ (RC) 44.37%',
    headlineEn: 'Noboa (ADN) 55.63% vs González (RC) 44.37%',
    accent: '#7C3AED', bbox: [-15795, 1735, -15273, 2308], labelOffset: [-42, 0],
    years: [
      { id: '2025', label: '2025', dateTh: '13 เม.ย. 2025 · ปธน. รอบ 2', dateEn: '13 Apr 2025 · Pres. Runoff', subTh: 'Noboa 55.63% (5.87M) · González 44.37% (4.68M)', subEn: 'Noboa 55.63% · González 44.37%' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/ec.js', dataSrc: y => 'world/data/ec-' + y + '.js', candSrc: y => 'world/data/ec-' + y + '-cand.js'
  },
  fi: {
    id: 'fi', worldId: '246', iso2: 'fi', asia: false, flag: '../stats/flags/fi.svg',
    nameTh: 'ฟินแลนด์', shortTh: 'ฟินแลนด์', nameEn: 'Finland', shortEn: 'FI',
    regionUnitTh: 'แคว้น', regionUnitEn: 'Regions',
    badgeTh: 'ปธน. 2024 · สภา 2023', badgeEn: 'Pres. 2024 · Parl. 2023',
    headlineTh: 'ปธน. 2024 สตับบ์ 51.62% · สภา 2023 KOK 48 / PS 46 / SDP 43',
    headlineEn: 'Pres. 2024 Stubb 51.62% · Parl. 2023 KOK 48 / PS 46 / SDP 43',
    accent: '#0284C7', bbox: [-6887, -6969, -5813, -4787], labelOffset: [34, -8],
    years: [
      { id: '2024', label: 'ปธน. 2024', dateTh: '11 ก.พ. 2024 · ปธน. รอบ 2', dateEn: '11 Feb 2024 · Pres. Runoff', subTh: 'Stubb 51.62% (1.58M) · Haavisto 48.38% (1.48M)', subEn: 'Stubb 51.62% · Haavisto 48.38%' },
      { id: '2023', label: 'สภา 2023', dateTh: '2 เม.ย. 2023 · สภาผู้แทนฯ 200 ที่นั่ง (13 เขต)', dateEn: '2 Apr 2023 · Eduskunta (200 seats · 13 dists)', subTh: 'KOK 48 · PS 46 · SDP 43 · KESK 23 · VIHR 13', subEn: 'KOK 48 · PS 46 · SDP 43 · KESK 23' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/fi.js', dataSrc: y => 'world/data/fi-' + y + '.js',
    candSrc: y => 'world/data/fi-' + y + '-cand.js'  // คะแนนพรรครายเขต 13 เขตเลือกตั้ง (สภา 2023 · 200 ที่นั่ง) โหลดตอนกดกางการ์ดเขต
  },
  py: {
    id: 'py', worldId: '600', iso2: 'py', asia: false, flag: '../stats/flags/py.svg',
    nameTh: 'ปารากวัย', shortTh: 'ปารากวัย', nameEn: 'Paraguay', shortEn: 'PY',
    regionUnitTh: 'จังหวัด/เมืองหลวง', regionUnitEn: 'Departments/Capital',
    badgeTh: 'ปธน. 2023 · 18 เขต', badgeEn: 'Pres. 2023 · 18 regions',
    headlineTh: 'เปญา (ANR) 43.93% (17 เขต) · อาเลเกร 28.3% · กูบัส 23.6%',
    headlineEn: 'Peña (ANR) 43.93% · Alegre 28.3% · Cubas 23.6%',
    accent: '#DC2626', bbox: [-14161, 3606, -13419, 4409], labelOffset: [22, 6],
    years: [
      { id: '2023', label: '2023', dateTh: '30 เม.ย. 2023 · เลือกตั้ง ปธน.', dateEn: '30 Apr 2023 · Presidential', subTh: 'Peña 43.93% · Alegre 28.25% · Cubas 23.59%', subEn: 'Peña 43.93% · Alegre 28.25% · Cubas 23.59%' }
    ],
    defaultYear: '2023', geoSrc: 'world/geo/py.js', dataSrc: y => 'world/data/py-' + y + '.js', candSrc: y => 'world/data/py-' + y + '-cand.js'
  },
  hr: {
    id: 'hr', worldId: '191', iso2: 'hr', asia: false, flag: '../stats/flags/hr.svg',
    nameTh: 'โครเอเชีย', shortTh: 'โครเอเชีย', nameEn: 'Croatia', shortEn: 'HR',
    regionUnitTh: 'มณฑล', regionUnitEn: 'Counties',
    badgeTh: 'ปธน. 2025 · สภา 2024', badgeEn: 'Pres. 2025 · Sabor 2024',
    headlineTh: 'ปธน. 2025 มิลานอวิช 74.68% · สภา 2024 HDZ 61 / SDP 42 / DP 14',
    headlineEn: 'Pres. 2025 Milanović 74.68% · Sabor 2024 HDZ 61 / SDP 42 / DP 14',
    accent: '#E11D48', bbox: [-7417, -2807, -6889, -2291], labelOffset: [-44, 14],
    years: [
      { id: '2025', label: 'ปธน. 2025', dateTh: '12 ม.ค. 2025 · ปธน. รอบ 2', dateEn: '12 Jan 2025 · Pres. Runoff', subTh: 'Milanović 74.68% (1.12M) · Primorac 25.32%', subEn: 'Milanović 74.68% · Primorac 25.32%' },
      { id: '2024', label: 'สภา 2024', dateTh: '17 เม.ย. 2024 · สภา Sabor 151 ที่นั่ง (10 เขตในประเทศ)', dateEn: '17 Apr 2024 · Sabor (151 seats · 10 dists)', subTh: 'HDZ 61 · SDP 42 · DP 14 · Most 11 · Možemo 10', subEn: 'HDZ 61 · SDP 42 · DP 14 · Most 11 · Možemo 10' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/hr.js', dataSrc: y => 'world/data/hr-' + y + '.js',
    candSrc: y => 'world/data/hr-' + y + '-cand.js'  // คะแนนพรรครายเขต 10 เขตในประเทศ (สภา 2024 · 140/151 ที่นั่ง) โหลดตอนกดกางการ์ดเขต
  },
  sk: {
    id: 'sk', worldId: '703', iso2: 'sk', asia: false, flag: '../stats/flags/sk.svg',
    nameTh: 'สโลวาเกีย', shortTh: 'สโลวาเกีย', nameEn: 'Slovakia', shortEn: 'SK',
    regionUnitTh: 'แคว้น', regionUnitEn: 'Regions',
    badgeTh: 'ปธน. 2024 · 8 แคว้น', badgeEn: 'Pres. 2024 · 8 regions',
    headlineTh: 'เปลเลกรินี 53.12% (7 แคว้น) vs คอร์ชอก 46.88% (บราติสลาวา)',
    headlineEn: 'Pellegrini 53.12% vs Korčok 46.88% (Runoff)',
    accent: '#E11D48', bbox: [-7120, -3214, -6613, -2961], labelOffset: [24, -10],
    years: [
      { id: '2024', label: '2024', dateTh: '6 เม.ย. 2024 · ปธน. รอบ 2', dateEn: '6 Apr 2024 · Pres. Runoff', subTh: 'Pellegrini 53.12% (1.41M) · Korčok 46.88%', subEn: 'Pellegrini 53.12% · Korčok 46.88%' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/sk.js', dataSrc: y => 'world/data/sk-' + y + '.js', candSrc: y => 'world/data/sk-' + y + '-cand.js'
  },
  gr: {
    id: 'gr', worldId: '300', iso2: 'gr', asia: false, flag: '../stats/flags/gr.svg',
    nameTh: 'กรีซ', shortTh: 'กรีซ', nameEn: 'Greece', shortEn: 'GR',
    regionUnitTh: 'แคว้น', regionUnitEn: 'Regions',
    badgeTh: 'สภา 2023 · 300 ที่นั่ง', badgeEn: 'Parl. 2023 · 300 seats',
    headlineTh: '13 แคว้น · New Democracy 158 · SYRIZA 47 · PASOK 32',
    headlineEn: '13 regions · ND 158 · SYRIZA 47 · PASOK 32',
    accent: '#1D4ED8', bbox: [-6895, -2214, -5989, -1429], labelOffset: [-6, 18],
    years: [
      { id: '2023', label: '2023', dateTh: '25 มิ.ย. 2023 · รัฐสภาเฮลเลนิก 300 ที่นั่ง', dateEn: '25 Jun 2023 · Hellenic Parliament', subTh: 'ND 158 (40.6%) · SYRIZA 47 · PASOK 32 · KKE 21', subEn: 'ND 158 · SYRIZA 47 · PASOK 32 · KKE 21' }
    ],
    defaultYear: '2023', geoSrc: 'world/geo/gr.js', dataSrc: y => 'world/data/gr-' + y + '.js',
    candSrc: y => 'world/data/gr-' + y + '-cand.js'  // ผลคะแนนรายเขต 59 เขต โหลดตอนกดกางการ์ดเขต
  },
  cr: {
    id: 'cr', worldId: '188', iso2: 'cr', asia: false, flag: '../stats/flags/cr.svg',
    nameTh: 'คอสตาริกา', shortTh: 'คอสตาริกา', nameEn: 'Costa Rica', shortEn: 'CR',
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    badgeTh: 'ปธน. 2026 · 7 จว.', badgeEn: 'Pres. 2026 · 7 prov.',
    headlineTh: 'เฟร์นันเดซ (PPSO) 48.53% (6 จว.) vs รามอส (PLN) 33.64%',
    headlineEn: 'Fernández (PPSO) 48.53% vs Ramos (PLN) 33.64%',
    accent: '#0D9488', bbox: [-16328, 863, -15926, 1376], labelOffset: [-44, 12],
    years: [
      { id: '2026', label: '2026', dateTh: '1 ก.พ. 2026 · เลือกตั้ง ปธน.', dateEn: '1 Feb 2026 · Presidential', subTh: 'Fernández 48.53% (1.24M) · Ramos 33.64% (0.86M)', subEn: 'Fernández 48.53% · Ramos 33.64%' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/cr.js', dataSrc: y => 'world/data/cr-' + y + '.js', candSrc: y => 'world/data/cr-' + y + '-cand.js'
  },
  ie: {
    id: 'ie', worldId: '372', iso2: 'ie', asia: false, flag: '../stats/flags/ie.svg',
    nameTh: 'ไอร์แลนด์', shortTh: 'ไอร์แลนด์', nameEn: 'Ireland', shortEn: 'IE',
    regionUnitTh: 'เคาน์ตี', regionUnitEn: 'Counties',
    badgeTh: 'ปธน. 2025 · สภา 2024', badgeEn: 'Pres. 2025 · Dáil 2024',
    headlineTh: 'ปธน. 2025 คอนนอลลี 63.4% · สภา 2024 FF 48 / SF 39 / FG 38',
    headlineEn: 'Pres. 2025 Connolly 63.4% · Dáil 2024 FF 48 / SF 39 / FG 38',
    accent: '#16A34A', bbox: [-9540, -4054, -9143, -3466], labelOffset: [-48, -6],
    years: [
      { id: '2025', label: 'ปธน. 2025', dateTh: '24 ต.ค. 2025 · เลือกตั้ง ปธน.', dateEn: '24 Oct 2025 · Presidential', subTh: 'Connolly 63.36% (914k) · Humphreys 29.46% (425k)', subEn: 'Connolly 63.36% · Humphreys 29.46%' },
      { id: '2024', label: 'สภา 2024', dateTh: '29 พ.ย. 2024 · สภา Dáil 174 ที่นั่ง (43 เขต STV)', dateEn: '29 Nov 2024 · Dáil Éireann (43 STV)', subTh: 'FF 48 · SF 39 · FG 38 · Ind 16', subEn: 'FF 48 · SF 39 · FG 38 · Ind 16' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/ie.js', dataSrc: y => 'world/data/ie-' + y + '.js',
    candSrc: y => 'world/data/ie-' + y + '-cand.js'  // ผู้สมัครทุกคนรายเขต 43 เขต STV (สภา 2024) โหลดตอนกดกางการ์ดเขต
  },
  bw: {
    id: 'bw', worldId: '072', iso2: 'bw', asia: false, flag: '../stats/flags/bw.svg',
    nameTh: 'บอตสวานา', shortTh: 'บอตสวานา', nameEn: 'Botswana', shortEn: 'BW',
    regionUnitTh: 'เขต/จังหวัด', regionUnitEn: 'Districts',
    badgeTh: 'สภา 2024 · 61 เขต', badgeEn: 'NA 2024 · 61 seats',
    headlineTh: '10 เขต · UDC 36 (โค่น BDP 58 ปี!) · BCP 15 · BPF 5 · BDP 4',
    headlineEn: '10 districts · UDC 36 · BCP 15 · BPF 5 · BDP 4',
    accent: '#2563EB', bbox: [-6840, 3465, -6009, 4340], labelOffset: [0, -14],
    years: [
      { id: '2024', label: '2024', dateTh: '30 ต.ค. 2024 · สมัชชาแห่งชาติ 61 เขต', dateEn: '30 Oct 2024 · National Assembly', subTh: 'UDC 36 (8 เขต) · BCP 15 (2 เขต) · BPF 5 · BDP 4', subEn: 'UDC 36 · BCP 15 · BPF 5 · BDP 4' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/bw.js', dataSrc: y => 'world/data/bw-' + y + '.js',
    candSrc: y => 'world/data/bw-' + y + '-cand.js'  // ผลคะแนนรายเขต 61 เขต โหลดตอนกดกางการ์ดเขต
  },
  ee: {
    id: 'ee', worldId: '233', iso2: 'ee', asia: false, flag: '../stats/flags/ee.svg',
    nameTh: 'เอสโตเนีย', shortTh: 'เอสโตเนีย', nameEn: 'Estonia', shortEn: 'EE',
    regionUnitTh: 'มณฑล', regionUnitEn: 'Counties',
    badgeTh: 'สภา 2023 · 101 ที่นั่ง', badgeEn: 'Riigikogu 2023 · 101',
    headlineTh: '15 มณฑล · Reform 37 · EKRE 17 · Centre 16 · E200 14',
    headlineEn: '15 counties · Reform 37 · EKRE 17 · Centre 16',
    accent: '#EAB308', bbox: [-6680, -4764, -6113, -4396], labelOffset: [34, -4],
    years: [
      { id: '2023', label: '2023', dateTh: '5 มี.ค. 2023 · สภารีกิโกกู 101 ที่นั่ง', dateEn: '5 Mar 2023 · Riigikogu', subTh: 'REF 37 (31.2%) · EKRE 17 · KESK 16 · E200 14', subEn: 'REF 37 · EKRE 17 · KESK 16 · E200 14' }
    ],
    defaultYear: '2023', geoSrc: 'world/geo/ee.js', dataSrc: y => 'world/data/ee-' + y + '.js',
    candSrc: y => 'world/data/ee-' + y + '-cand.js'  // ผลคะแนนรายเขต 12 เขต โหลดตอนกดกางการ์ดเขต
  },
  lv: {
    id: 'lv', worldId: '428', iso2: 'lv', asia: false, flag: '../stats/flags/lv.svg',
    nameTh: 'ลัตเวีย', shortTh: 'ลัตเวีย', nameEn: 'Latvia', shortEn: 'LV',
    regionUnitTh: 'ภูมิภาคเลือกตั้ง', regionUnitEn: 'Regions',
    badgeTh: 'สภา 2026 · 100 ที่นั่ง', badgeEn: 'Saeima 2026 · 100',
    headlineTh: '5 ภูมิภาค · United List 41 · LPV 17 · SV–AJ 15 · NA 10',
    headlineEn: '5 regions · AS 41 · LPV 17 · SV–AJ 15 · NA 10',
    accent: '#F59E0B', bbox: [-6755, -4491, -6110, -4101], labelOffset: [34, 4],
    years: [
      { id: '2026', label: '2026', dateTh: '3 ต.ค. 2026 · สภาไซมา 100 ที่นั่ง', dateEn: '3 Oct 2026 · Saeima', subTh: 'AS 41 (35.8%) · LPV 17 (ลัตกาเล) · SV–AJ 15 · NA 10', subEn: 'AS 41 · LPV 17 · SV–AJ 15 · NA 10' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/lv.js', dataSrc: y => 'world/data/lv-' + y + '.js',
    candSrc: y => 'world/data/lv-' + y + '-cand.js'  // คะแนนพรรครายเขต 5 เขตเลือกตั้ง (100 ที่นั่ง) โหลดตอนกดกางการ์ดเขต
  },
  lt: {
    id: 'lt', worldId: '440', iso2: 'lt', asia: false, flag: '../stats/flags/lt.svg',
    nameTh: 'ลิทัวเนีย', shortTh: 'ลิทัวเนีย', nameEn: 'Lithuania', shortEn: 'LT',
    regionUnitTh: 'มณฑล', regionUnitEn: 'Counties',
    badgeTh: 'ปธน. & สภา 2024 · 70 เขต', badgeEn: 'Pres. & Seimas 2024 · 70 SMDs',
    headlineTh: 'ปธน. นาวเซดา 75.3% · สภา LSDP 52 / TS-LKD 28 / PPNA 20',
    headlineEn: 'Pres. Nausėda 75.3% · Seimas LSDP 52 / TS-LKD 28',
    accent: '#0EA5E9', bbox: [-6755, -4223, -6235, -3827], labelOffset: [34, 12],
    years: [
      { id: '2024', label: 'ปธน. 2024', dateTh: '26 พ.ค. 2024 · ปธน. รอบ 2', dateEn: '26 May 2024 · Pres. Runoff', subTh: 'Nausėda 75.29% (887k) · Šimonytė 24.71% (291k)', subEn: 'Nausėda 75.29% · Šimonytė 24.71%' },
      { id: '2024l', label: 'สภา 2024', dateTh: '13 & 27 ต.ค. 2024 · สภาเซมัส 141 ที่นั่ง (70 เขตในประเทศ)', dateEn: '13 & 27 Oct 2024 · Seimas (70 domestic SMDs)', subTh: 'LSDP 52 · TS-LKD 28 · PPNA 20 · DSVL 14', subEn: 'LSDP 52 · TS-LKD 28 · PPNA 20 · DSVL 14' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/lt.js', dataSrc: y => 'world/data/lt-' + y + '.js', candSrc: y => 'world/data/lt-' + y + '-cand.js'
  },
  sv: {
    id: 'sv', worldId: '222', iso2: 'sv', asia: false, flag: '../stats/flags/sv.svg',
    nameTh: 'เอลซัลวาดอร์', shortTh: 'เอลซัลวาดอร์', nameEn: 'El Salvador', shortEn: 'SV',
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Departments',
    badgeTh: 'ปธน. 2024 · 14 จว.', badgeEn: 'Pres. 2024 · 14 depts',
    headlineTh: 'บูเคเล (Nuevas Ideas) 84.65% (กวาด 14/14 จว.)',
    headlineEn: 'Bukele (Nuevas Ideas) 84.65% (14/14)',
    accent: '#0EA5E9', bbox: [-16598, 570, -16381, 689], labelOffset: [-52, 6],
    years: [
      { id: '2024', label: '2024', dateTh: '4 ก.พ. 2024 · เลือกตั้ง ปธน.', dateEn: '4 Feb 2024 · Presidential', subTh: 'Bukele 84.65% (2.70M) · FMLN 6.4% · ARENA 5.6%', subEn: 'Bukele 84.65% · FMLN 6.4% · ARENA 5.6%' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/sv.js', dataSrc: y => 'world/data/sv-' + y + '.js', candSrc: y => 'world/data/sv-' + y + '-cand.js'
  },
  be: {
    id: 'be', worldId: '056', iso2: 'be', asia: false, flag: '../stats/flags/be.svg',
    nameTh: 'เบลเยียม', shortTh: 'เบลเยียม', nameEn: 'Belgium', shortEn: 'BE',
    regionUnitTh: 'จังหวัด/บรัสเซลส์', regionUnitEn: 'Provinces/Brussels',
    badgeTh: 'สภา 2024 · 150 ที่นั่ง', badgeEn: 'Fed. 2024 · 150 seats',
    headlineTh: '11 เขต · N-VA 24 · MR 20 · VB 20 · PS 16 · PTB 15 · LE 14',
    headlineEn: '11 constituencies · N-VA 24 · MR 20 · VB 20 · PS 16',
    accent: '#EAB308', bbox: [-8386, -3477, -8044, -3198], labelOffset: [-30, 0],
    years: [
      { id: '2024', label: '2024', dateTh: '9 มิ.ย. 2024 · สภาผู้แทนฯ 150 ที่นั่ง', dateEn: '9 Jun 2024 · Chamber of Reps', subTh: 'N-VA 24 · MR 20 · VB 20 · PS 16 · PTB 15 · LE 14', subEn: 'N-VA 24 · MR 20 · VB 20 · PS 16' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/be.js', dataSrc: y => 'world/data/be-' + y + '.js',
    candSrc: y => 'world/data/be-' + y + '-cand.js'  // คะแนนพรรคและที่นั่งรายเขต 11 เขตเลือกตั้ง (150 ที่นั่ง) โหลดตอนกดกางการ์ดเขต
  },
  is: {
    id: 'is', worldId: '352', iso2: 'is', asia: false, flag: '../stats/flags/is.svg',
    nameTh: 'ไอซ์แลนด์', shortTh: 'ไอซ์แลนด์', nameEn: 'Iceland', shortEn: 'IS',
    regionUnitTh: 'ภูมิภาค', regionUnitEn: 'Regions',
    badgeTh: 'สภา 2024 · 63 ที่นั่ง', badgeEn: 'Althing 2024 · 63',
    headlineTh: '8 ภูมิภาค · พันธมิตรสังคมนิยม (S) 15 · D 14 · C 11 · F 10',
    headlineEn: '8 regions · S 15 · D 14 · C 11 · F 10',
    accent: '#E11D48', bbox: [-10785, -6122, -9807, -5456], labelOffset: [0, -14],
    years: [
      { id: '2024', label: '2024', dateTh: '30 พ.ย. 2024 · สภาอัลทิงกิ 63 ที่นั่ง', dateEn: '30 Nov 2024 · Althing (63 seats)', subTh: 'S 15 (20.8%) · D 14 · C 11 · F 10 · M 8 · B 5', subEn: 'S 15 · D 14 · C 11 · F 10 · M 8 · B 5' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/is.js', dataSrc: y => 'world/data/is-' + y + '.js',
    candSrc: y => 'world/data/is-' + y + '-cand.js'  // ผลคะแนนรายเขต 6 เขต โหลดตอนกดกางการ์ดเขต
  },
  al: {
    id: 'al', worldId: '008', iso2: 'al', asia: false, flag: '../stats/flags/al.svg',
    nameTh: 'แอลเบเนีย', shortTh: 'แอลเบเนีย', nameEn: 'Albania', shortEn: 'AL',
    regionUnitTh: 'มณฑล', regionUnitEn: 'Counties',
    badgeTh: 'สภา 2025 · 140 ที่นั่ง', badgeEn: 'Parl. 2025 · 140',
    headlineTh: '12 มณฑล · PS (รามา) 83 (9 มณฑล) · PD–ASHM 50 (3 มณฑล)',
    headlineEn: '12 counties · PS 83 · PD–ASHM 50 · PSD 3',
    accent: '#C026D3', bbox: [-6905, -2323, -6746, -1967], labelOffset: [-26, 8],
    years: [
      { id: '2025', label: '2025', dateTh: '11 พ.ค. 2025 · รัฐสภา 140 ที่นั่ง', dateEn: '11 May 2025 · Parliament (140)', subTh: 'PS 83 (53.3%) · PD 50 (32.9%) · PSD 3 · PM 2', subEn: 'PS 83 · PD 50 · PSD 3 · PM 2' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/al.js', dataSrc: y => 'world/data/al-' + y + '.js',
    candSrc: y => 'world/data/al-' + y + '-cand.js'  // คะแนนพรรครายมณฑล 12 มณฑล (140 ที่นั่ง) โหลดตอนกดกางการ์ดเขต
  },
  hn: {
    id: 'hn', worldId: '340', iso2: 'hn', asia: false, flag: '../stats/flags/hn.svg',
    nameTh: 'ฮอนดูรัส', shortTh: 'ฮอนดูรัส', nameEn: 'Honduras', shortEn: 'HN',
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Departments',
    badgeTh: 'ปธน. 2025 · 18 จว.', badgeEn: 'Pres. 2025 · 18 depts',
    headlineTh: 'อัสฟูรา (PNH) 40.27% (11 จว.) vs นัสรัลลา (PLH) 39.54% (7 จว.)',
    headlineEn: 'Asfura (PNH) 40.27% vs Nasralla (PLH) 39.54%',
    accent: '#007DBC', bbox: [-16528, 381, -15977, 704], labelOffset: [34, -6],
    years: [
      { id: '2025', label: '2025', dateTh: '30 พ.ย. 2025 · เลือกตั้ง ปธน.', dateEn: '30 Nov 2025 · Presidential', subTh: 'Asfura 40.27% (1.48M) · Nasralla 39.54% (1.45M) · Moncada 19.20%', subEn: 'Asfura 40.27% · Nasralla 39.54% · Moncada 19.20%' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/hn.js', dataSrc: y => 'world/data/hn-' + y + '.js', candSrc: y => 'world/data/hn-' + y + '-cand.js'
  },
  il: {
    id: 'il', worldId: '376', iso2: 'il', asia: true, flag: '../stats/flags/il.svg',
    nameTh: 'อิสราเอล', shortTh: 'อิสราเอล', nameEn: 'Israel', shortEn: 'IL',
    regionUnitTh: 'เขตบริหาร', regionUnitEn: 'Districts',
    badgeTh: 'เนสเซต 2026 · 120 ที่นั่ง', badgeEn: 'Knesset 2026 · 120',
    headlineTh: '6 เขต · กลุ่มแห่งชาติ 53 · กลุ่มเปลี่ยนแปลง 48 · อาหรับ 19',
    headlineEn: '6 districts · National 53 · Change 48 · Arab 19',
    accent: '#1D4ED8', bbox: [-5576, -1267, -5450, -873], labelOffset: [-34, 4],
    years: [
      { id: '2026', label: '2026', dateTh: '27 ต.ค. 2026 · สภาเนสเซตสมัยที่ 26', dateEn: '27 Oct 2026 · 26th Knesset (120)', subTh: 'National 53 (42.1%) · Change 48 (37.8%) · Arab 19 (14.7%)', subEn: 'National 53 · Change 48 · Arab 19' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/il.js', dataSrc: y => 'world/data/il-' + y + '.js',
    candSrc: y => 'world/data/il-' + y + '-cand.js'  // คะแนนจริงราย 6 เขต (สภาคเนสเซต 120 ที่นั่ง) โหลดตอนกดกางการ์ดเขต
  },
  mn: {
    id: 'mn', worldId: '496', iso2: 'mn', asia: true, flag: '../stats/flags/mn.svg',
    nameTh: 'มองโกเลีย', shortTh: 'มองโกเลีย', nameEn: 'Mongolia', shortEn: 'MN',
    regionUnitTh: 'จังหวัด/เมืองหลวง', regionUnitEn: 'Aimags/Capital',
    badgeTh: 'สภา 2024 · 126 ที่นั่ง', badgeEn: 'Khural 2024 · 126',
    headlineTh: '22 จังหวัด/UB · MPP 68 · DP 42 · HUN 8 · NC 4 · CWGP 4',
    headlineEn: '22 aimags/UB · MPP 68 · DP 42 · HUN 8',
    accent: '#DC2626', bbox: [-838, -3570, 2014, -2194], labelOffset: [0, 0],
    years: [
      { id: '2024', label: '2024', dateTh: '28 มิ.ย. 2024 · สภาเกรตฮูรัล 126 ที่นั่ง', dateEn: '28 Jun 2024 · State Great Khural', subTh: 'MPP 68 (50 เขต+18) · DP 42 · HUN 8 · NC 4 · CWGP 4', subEn: 'MPP 68 · DP 42 · HUN 8 · NC 4 · CWGP 4' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/mn.js', dataSrc: y => 'world/data/mn-' + y + '.js',
    candSrc: y => 'world/data/mn-' + y + '-cand.js'  // ผู้สมัครทุกคน 13 เขตเลือกตั้ง (969 ผู้สมัคร · 78 ส.ส. เขต) โหลดตอนกดกางการ์ดเขต
  },
  gy: {
    id: 'gy', worldId: '328', iso2: 'gy', asia: false, flag: '../stats/flags/gy.svg',
    nameTh: 'กายอานา', shortTh: 'กายอานา', nameEn: 'Guyana', shortEn: 'GY',
    regionUnitTh: 'ภูมิภาค', regionUnitEn: 'Regions',
    badgeTh: 'สภา 2025 · 65 ที่นั่ง', badgeEn: 'NA 2025 · 65 seats',
    headlineTh: '10 ภูมิภาค · PPP/C 36 (8 เขต) · WIN 16 (2 เขต) · APNU 12',
    headlineEn: '10 regions · PPP/C 36 · WIN 16 · APNU 12 · FGM 1',
    accent: '#DC2626', bbox: [-14053, 1105, -13615, 1760], labelOffset: [16, -8],
    years: [
      { id: '2025', label: '2025', dateTh: '1 ก.ย. 2025 · สมัชชาแห่งชาติ 65 ที่นั่ง', dateEn: '1 Sep 2025 · National Assembly', subTh: 'PPP/C 36 (55.3%) · WIN 16 (24.9%) · APNU 12 · FGM 1', subEn: 'PPP/C 36 · WIN 16 · APNU 12 · FGM 1' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/gy.js', dataSrc: y => 'world/data/gy-' + y + '.js',
    candSrc: y => 'world/data/gy-' + y + '-cand.js'  // คะแนนจริงและที่นั่งภูมิภาค 10 ภูมิภาค (25 ที่นั่งภูมิภาค) โหลดตอนกดกางการ์ดเขต
  },
  sr: {
    id: 'sr', worldId: '740', iso2: 'sr', asia: false, flag: '../stats/flags/sr.svg',
    nameTh: 'ซูรินาม', shortTh: 'ซูรินาม', nameEn: 'Suriname', shortEn: 'SR',
    regionUnitTh: 'เขต', regionUnitEn: 'Districts',
    badgeTh: 'สภา 2025 · 51 ที่นั่ง', badgeEn: 'NA 2025 · 51 seats',
    headlineTh: '10 เขต · NDP 18 (5 เขต) · VHP 17 (4 เขต) · ABOP 6 (มาโรไวน์)',
    headlineEn: '10 districts · NDP 18 · VHP 17 · ABOP 6 · NPS 6',
    accent: '#9333EA', bbox: [-13757, 1330, -13394, 1702], labelOffset: [26, 6],
    years: [
      { id: '2025', label: '2025', dateTh: '25 พ.ค. 2025 · สมัชชาแห่งชาติ 51 ที่นั่ง', dateEn: '25 May 2025 · National Assembly', subTh: 'NDP 18 (34.2%) · VHP 17 (31.8%) · ABOP 6 · NPS 6', subEn: 'NDP 18 · VHP 17 · ABOP 6 · NPS 6' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/sr.js', dataSrc: y => 'world/data/sr-' + y + '.js',
    candSrc: y => 'world/data/sr-' + y + '-cand.js'  // คะแนนจริงรายเขต 10 เขต (สภา 51 ที่นั่ง) โหลดตอนกดกางการ์ดเขต
  },
  lu: {
    id: 'lu', worldId: '442', iso2: 'lu', asia: false, flag: '../stats/flags/lu.svg',
    nameTh: 'ลักเซมเบิร์ก', shortTh: 'ลักเซมเบิร์ก', nameEn: 'Luxembourg', shortEn: 'LU',
    regionUnitTh: 'เขตเลือกตั้ง', regionUnitEn: 'Constituencies',
    badgeTh: 'สภา 2023 · 60 ที่นั่ง', badgeEn: 'CoD 2023 · 60 seats',
    headlineTh: '4 เขต · CSV 21 (กวาด 4/4 เขต) · DP 14 · LSAP 11 · ADR 5',
    headlineEn: '4 constituencies · CSV 21 · DP 14 · LSAP 11 · ADR 5',
    accent: '#F59E0B', bbox: [-8104, -3292, -8033, -3191], labelOffset: [-26, 12],
    years: [
      { id: '2023', label: '2023', dateTh: '8 ต.ค. 2023 · สภาผู้แทนฯ 60 ที่นั่ง', dateEn: '8 Oct 2023 · Chamber of Deputies', subTh: 'CSV 21 (29.2%) · DP 14 · LSAP 11 · ADR 5 · Grn 4', subEn: 'CSV 21 · DP 14 · LSAP 11 · ADR 5' }
    ],
    defaultYear: '2023', geoSrc: 'world/geo/lu.js', dataSrc: y => 'world/data/lu-' + y + '.js',
    candSrc: y => 'world/data/lu-' + y + '-cand.js'  // ผลคะแนนรายเขต 4 เขต โหลดตอนกดกางการ์ดเขต
  },
  jm: {
    id: 'jm', worldId: '388', iso2: 'jm', asia: false, flag: '../stats/flags/jm.svg',
    nameTh: 'จาเมกา', shortTh: 'จาเมกา', nameEn: 'Jamaica', shortEn: 'JM',
    regionUnitTh: 'แพริช', regionUnitEn: 'Parishes',
    badgeTh: 'สภา 2025 · 63 เขต', badgeEn: 'HoR 2025 · 63 seats',
    headlineTh: '14 แพริช · JLP (โฮลเนสส์) 35 (11 แพริช) vs PNP 28 (3 แพริช)',
    headlineEn: '14 parishes · JLP 35 (50.5%) vs PNP 28 (49.2%)',
    accent: '#16A34A', bbox: [-15555, 193, -15361, 269], labelOffset: [0, 14],
    years: [
      { id: '2025', label: '2025', dateTh: '3 ก.ย. 2025 · สภาผู้แทนฯ 63 ที่นั่ง', dateEn: '3 Sep 2025 · House of Reps (63)', subTh: 'JLP 35 (50.54%) · PNP 28 (49.15%)', subEn: 'JLP 35 (50.54%) · PNP 28 (49.15%)' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/jm.js', dataSrc: y => 'world/data/jm-' + y + '.js',
    candSrc: y => 'world/data/jm-' + y + '-cand.js'  // ผู้สมัครทุกคนรายเขต 63 เขต โหลดตอนกดกางการ์ดเขต
  },
  tt: {
    id: 'tt', worldId: '780', iso2: 'tt', asia: false, flag: '../stats/flags/tt.svg',
    nameTh: 'ตรินิแดดและโตเบโก', shortTh: 'ตรินิแดดฯ', nameEn: 'Trinidad and Tobago', shortEn: 'TT',
    regionUnitTh: 'เขตบริหาร/เกาะ', regionUnitEn: 'Divisions/Tobago',
    badgeTh: 'สภา 2025 · 41 เขต', badgeEn: 'HoR 2025 · 41 seats',
    headlineTh: '14 เขต · UNC 26 (10 เขต) · PNM 13 (3 เขต) · TPP โตเบโก 2',
    headlineEn: '14 divisions · UNC 26 · PNM 13 · TPP 2',
    accent: '#EAB308', bbox: [-14099, 852, -13974, 969], labelOffset: [28, -10],
    years: [
      { id: '2025', label: '2025', dateTh: '28 เม.ย. 2025 · สภาผู้แทนฯ 41 ที่นั่ง', dateEn: '28 Apr 2025 · House of Reps (41)', subTh: 'UNC 26 (54.0%) · PNM 13 (36.2%) · TPP 2', subEn: 'UNC 26 · PNM 13 · TPP 2' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/tt.js', dataSrc: y => 'world/data/tt-' + y + '.js',
    candSrc: y => 'world/data/tt-' + y + '-cand.js'  // ผู้สมัครทุกคนรายเขต 41 เขต โหลดตอนกดกางการ์ดเขต
  },
  cv: {
    id: 'cv', worldId: '132', iso2: 'cv', asia: false, flag: '../stats/flags/cv.svg',
    nameTh: 'กาบูเวร์ดี', shortTh: 'กาบูเวร์ดี', nameEn: 'Cape Verde', shortEn: 'CV',
    regionUnitTh: 'เขตเกาะ', regionUnitEn: 'Island Constituencies',
    badgeTh: 'สภา 2026 · 72 ที่นั่ง', badgeEn: 'NA 2026 · 72 seats',
    headlineTh: '10 เขตเกาะ · PAICV 37 (6 เกาะ · พลิกขั้ว!) · MpD 33 · UCID 2',
    headlineEn: '10 island const. · PAICV 37 · MpD 33 · UCID 2',
    accent: '#EAB308', bbox: [-10859, 316, -10620, 537], labelOffset: [-34, 4],
    years: [
      { id: '2026', label: '2026', dateTh: '17 พ.ค. 2026 · สมัชชาแห่งชาติ 72 ที่นั่ง', dateEn: '17 May 2026 · National Assembly', subTh: 'PAICV 37 (48.0%) · MpD 33 (44.8%) · UCID 2', subEn: 'PAICV 37 · MpD 33 · UCID 2' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/cv.js', dataSrc: y => 'world/data/cv-' + y + '.js',
    candSrc: y => 'world/data/cv-' + y + '-cand.js'  // คะแนนพรรครายเขตเกาะ 10 เขต (66 ที่นั่งในประเทศ) โหลดตอนกดกางการ์ดเขต
  },
  mw: {
    id: 'mw', worldId: '454', iso2: 'mw', asia: false, flag: '../stats/flags/mw.svg',
    nameTh: 'มาลาวี', shortTh: 'มาลาวี', nameEn: 'Malawi', shortEn: 'MW',
    regionUnitTh: 'ภูมิภาค', regionUnitEn: 'Regions',
    badgeTh: 'สภา 2025 · 229 เขต', badgeEn: 'NA 2025 · 229 seats',
    headlineTh: '3 ภูมิภาค · DPP 78 (ใต้) · อิสระ 73 (เหนือ) · MCP 52 (กลาง)',
    headlineEn: '3 regions · DPP 78 (South) · Ind. 73 (North) · MCP 52 (Central)',
    accent: '#2563EB', bbox: [-5717, 2698, -5430, 3405], labelOffset: [26, 0],
    years: [
      { id: '2025', label: '2025', dateTh: '16 ก.ย. 2025 · สมัชชาแห่งชาติ 229 ที่นั่ง', dateEn: '16 Sep 2025 · National Assembly', subTh: 'DPP 78 · อิสระ 73 · MCP 52 · UTM 8 · UDF 4 · ว่าง 5', subEn: 'DPP 78 · Ind. 73 · MCP 52 · UTM 8 · Vacant 5' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/mw.js', dataSrc: y => 'world/data/mw-' + y + '.js',
    candSrc: y => 'world/data/mw-' + y + '-cand.js'  // คะแนนรายเขต 224/229 เขต FPTP (19 พรรค + อิสระรายคน + Turnout) โหลดตอนกดกางการ์ดเขต
  },
  md: {
    id: 'md', worldId: '498', iso2: 'md', asia: false, flag: '../stats/flags/md.svg',
    nameTh: 'มอลโดวา', shortTh: 'มอลโดวา', nameEn: 'Moldova', shortEn: 'MD',
    regionUnitTh: 'เขตบริหาร', regionUnitEn: 'Districts',
    badgeTh: 'สภา 2025 · 101 ที่นั่ง', badgeEn: 'Parl. 2025 · 101',
    headlineTh: '37 เขต · PAS 55 (26 เขต · 50.2%) · BEP 26 (11 เขต) · BA 8',
    headlineEn: '37 districts · PAS 55 · BEP 26 · BA 8 · PN 6 · PPDA 6',
    accent: '#EAB308', bbox: [-6254, -3062, -5939, -2669], labelOffset: [28, -8],
    years: [
      { id: '2025', label: '2025', dateTh: '28 ก.ย. 2025 · รัฐสภา 101 ที่นั่ง', dateEn: '28 Sep 2025 · Parliament (101)', subTh: 'PAS 55 (50.2%) · BEP 26 (24.2%) · BA 8 · PN 6 · PPDA 6', subEn: 'PAS 55 · BEP 26 · BA 8 · PN 6 · PPDA 6' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/md.js', dataSrc: y => 'world/data/md-' + y + '.js',
    candSrc: y => 'world/data/md-' + y + '-cand.js'  // คะแนนพรรครายเขต 37 เขต/เทศบาล (สภา 101 ที่นั่ง) โหลดตอนกดกางการ์ดเขต
  },
  gt: {
    id: 'gt', worldId: '320', iso2: 'gt', asia: false, flag: '../stats/flags/gt.svg',
    nameTh: 'กัวเตมาลา', shortTh: 'กัวเตมาลา', nameEn: 'Guatemala', shortEn: 'GT',
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Departments',
    badgeTh: 'ปธน. 2023 · 22 จว.', badgeEn: 'Pres. 2023 · 22 depts',
    headlineTh: 'อาเรบาโล (Semilla) 60.91% (17 จว.) vs ตอร์เรส (UNE) 39.09%',
    headlineEn: 'Arévalo (Semilla) 60.91% vs Torres (UNE) 39.09%',
    accent: '#EAB308', bbox: [-16783, 259, -16428, 635], labelOffset: [-34, -8],
    years: [
      { id: '2023', label: '2023', dateTh: '20 ส.ค. 2023 · ปธน. รอบ 2', dateEn: '20 Aug 2023 · Pres. Runoff', subTh: 'Arévalo 60.91% (2.44M) · Torres 39.09% (1.57M)', subEn: 'Arévalo 60.91% · Torres 39.09%' }
    ],
    defaultYear: '2023', geoSrc: 'world/geo/gt.js', dataSrc: y => 'world/data/gt-' + y + '.js', candSrc: y => 'world/data/gt-' + y + '-cand.js'
  },
  bt: {
    id: 'bt', worldId: '064', iso2: 'bt', asia: true, flag: '../stats/flags/bt.svg',
    nameTh: 'ภูฏาน', shortTh: 'ภูฏาน', nameEn: 'Bhutan', shortEn: 'BT',
    regionUnitTh: 'มณฑล (ซองคา)', regionUnitEn: 'Dzongkhags',
    badgeTh: 'สภา 2024 · 47 ที่นั่ง', badgeEn: 'NA 2024 · 47 seats',
    headlineTh: '20 มณฑล · PDP (ตอบเกย์) 30 (14 มณฑล) vs BTP 17 (6 มณฑล)',
    headlineEn: '20 dzongkhags · PDP 30 (55.0%) vs BTP 17 (45.0%)',
    accent: '#2563EB', bbox: [-749, -756, -450, -590], labelOffset: [26, -12],
    years: [
      { id: '2024', label: '2024', dateTh: '9 ม.ค. 2024 · สภาผู้แทนฯ 47 ที่นั่ง', dateEn: '9 Jan 2024 · National Assembly', subTh: 'PDP 30 (54.98%) · BTP 17 (45.02%)', subEn: 'PDP 30 (54.98%) · BTP 17 (45.02%)' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/bt.js', dataSrc: y => 'world/data/bt-' + y + '.js',
    candSrc: y => 'world/data/bt-' + y + '-cand.js'  // ผู้สมัครทุกคนรายเขต 47 เขต โหลดตอนกดกางการ์ดเขต
  },
  mv: {
    id: 'mv', worldId: '462', iso2: 'mv', asia: true, flag: '../stats/flags/mv.svg',
    nameTh: 'มัลดีฟส์', shortTh: 'มัลดีฟส์', nameEn: 'Maldives', shortEn: 'MV',
    regionUnitTh: 'อะทอลล์/เมือง', regionUnitEn: 'Atolls/Cities',
    badgeTh: 'ปธน. 2023 · 21 อะทอลล์', badgeEn: 'Pres. 2023 · 21 atolls',
    headlineTh: 'มุยซู (PNC) 54.04% (19 เขต) vs โซลิห์ (MDP) 45.96% (2 เขต)',
    headlineEn: 'Muizzu (PNC) 54.04% vs Solih (MDP) 45.96%',
    accent: '#0D9488', bbox: [-2200, 1234, -2058, 1926], labelOffset: [-34, 8],
    years: [
      { id: '2023', label: '2023', dateTh: '30 ก.ย. 2023 · ปธน. รอบ 2', dateEn: '30 Sep 2023 · Pres. Runoff', subTh: 'Muizzu 54.04% (129k) · Solih 45.96% (110k)', subEn: 'Muizzu 54.04% · Solih 45.96%' }
    ],
    defaultYear: '2023', geoSrc: 'world/geo/mv.js', dataSrc: y => 'world/data/mv-' + y + '.js', candSrc: y => 'world/data/mv-' + y + '-cand.js'
  },
  sn: {
    id: 'sn', worldId: '686', iso2: 'sn', asia: false, flag: '../stats/flags/sn.svg',
    nameTh: 'เซเนกัล', shortTh: 'เซเนกัล', nameEn: 'Senegal', shortEn: 'SN',
    regionUnitTh: 'แคว้น', regionUnitEn: 'Regions',
    badgeTh: 'สภา 2024 · 165 ที่นั่ง', badgeEn: 'NA 2024 · 165 seats',
    headlineTh: '14 แคว้น · PASTEF 130 (13 แคว้น) · Takku Wallu 16 (มาตัม)',
    headlineEn: '14 regions · PASTEF 130 · Takku Wallu 16 · JN 7',
    accent: '#DC2626', bbox: [-10165, 363, -9617, 765], labelOffset: [-32, 0],
    years: [
      { id: '2024', label: '2024', dateTh: '17 พ.ย. 2024 · สมัชชาแห่งชาติ 165 ที่นั่ง', dateEn: '17 Nov 2024 · National Assembly', subTh: 'PASTEF 130 (55.0%) · Takku Wallu 16 · JN 7', subEn: 'PASTEF 130 · Takku Wallu 16 · JN 7' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/sn.js', dataSrc: y => 'world/data/sn-' + y + '.js', candSrc: y => 'world/data/sn-' + y + '-cand.js'
  },
  vu: {
    id: 'vu', worldId: '548', iso2: 'vu', asia: false, flag: '../stats/flags/vu.svg',
    nameTh: 'วานูอาตู', shortTh: 'วานูอาตู', nameEn: 'Vanuatu', shortEn: 'VU',
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    badgeTh: 'สภา 2025 · 52 ที่นั่ง', badgeEn: 'Parl. 2025 · 52 seats',
    headlineTh: '6 จังหวัด · LPV 9 · VP 7 · UMP 6 · IG 6 · RDP 6 · RMC 5',
    headlineEn: '6 provinces · LPV 9 · VP 7 · UMP 6 · IG 6 · RDP 6',
    accent: '#2563EB', bbox: [6143, 3032, 6471, 3697], labelOffset: [28, 0],
    years: [
      { id: '2025', label: '2025', dateTh: '16 ม.ค. 2025 · รัฐสภา 52 ที่นั่ง', dateEn: '16 Jan 2025 · Parliament (52)', subTh: 'LPV 9 · VP 7 · UMP 6 · IG 6 · RDP 6 · RMC 5 · GJP 5', subEn: 'LPV 9 · VP 7 · UMP 6 · IG 6 · RDP 6' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/vu.js', dataSrc: y => 'world/data/vu-' + y + '.js',
    candSrc: y => 'world/data/vu-' + y + '-cand.js'  // ผู้สมัครทุกคน 18 เขตเลือกตั้ง (216 ผู้สมัคร · 52 ส.ส.) โหลดตอนกดกางการ์ดเขต
  },
  dk: {
    id: 'dk', worldId: '208', iso2: 'dk', asia: false, flag: '../stats/flags/dk.svg',
    nameTh: 'เดนมาร์ก', shortTh: 'เดนมาร์ก', nameEn: 'Denmark', shortEn: 'DK',
    regionUnitTh: 'ภูมิภาค', regionUnitEn: 'Regions',
    badgeTh: 'สภา 2026 · 179 ที่นั่ง', badgeEn: 'Folketing 2026 · 179',
    headlineTh: '5 ภูมิภาค · สังคมนิยมฯ (A) 38 · SF 20 · V 18 · LA 16 · DF 16',
    headlineEn: '5 regions · A 38 · F 20 · V 18 · I 16 · O 16 · M 14',
    accent: '#DC2626', bbox: [-7896, -4435, -7269, -3933], labelOffset: [-26, -10],
    years: [
      { id: '2026', label: '2026', dateTh: '24 มี.ค. 2026 · สภาโฟล์เกอทิง 179 ที่นั่ง', dateEn: '24 Mar 2026 · Folketing (179)', subTh: 'A 38 (21.8%) · SF 20 · V 18 · LA 16 · DF 16 · M 14', subEn: 'A 38 · F 20 · V 18 · I 16 · O 16 · M 14' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/dk.js', dataSrc: y => 'world/data/dk-' + y + '.js',
    candSrc: y => 'world/data/dk-' + y + '-cand.js'  // คะแนนพรรครายเขตใหญ่ 10 Storkredse (Danmarks Statistik) โหลดตอนกดกางการ์ดเขต
  },
  pa: {
    id: 'pa', worldId: '591', iso2: 'pa', asia: false, flag: '../stats/flags/pa.svg',
    nameTh: 'ปานามา', shortTh: 'ปานามา', nameEn: 'Panama', shortEn: 'PA',
    regionUnitTh: 'จังหวัด/โคมาร์กา', regionUnitEn: 'Provinces/Comarcas',
    badgeTh: 'ปธน. 2024 · 13 เขต', badgeEn: 'Pres. 2024 · 13 areas',
    headlineTh: 'มูลิโน (RM) 34.23% (9 จว.) · ลอมบานา 24.59% · ตอร์ริโคส 16.0%',
    headlineEn: 'Mulino (RM) 34.23% · Lombana 24.59% · Torrijos 16.0%',
    accent: '#0284C7', bbox: [-15970, 1006, -15446, 1224], labelOffset: [22, 16],
    years: [
      { id: '2024', label: '2024', dateTh: '5 พ.ค. 2024 · เลือกตั้ง ปธน.', dateEn: '5 May 2024 · Presidential', subTh: 'Mulino 34.23% (9 จว.) · Lombana 24.59% · Torrijos 16.02%', subEn: 'Mulino 34.23% · Lombana 24.59% · Torrijos 16.02%' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/pa.js', dataSrc: y => 'world/data/pa-' + y + '.js', candSrc: y => 'world/data/pa-' + y + '-cand.js'
  },
  mu: {
    id: 'mu', worldId: '480', iso2: 'mu', asia: false, flag: '../stats/flags/mu.svg',
    nameTh: 'มอริเชียส', shortTh: 'มอริเชียส', nameEn: 'Mauritius', shortEn: 'MU',
    regionUnitTh: 'เขต', regionUnitEn: 'Districts',
    badgeTh: 'สภา 2024 · 66 ที่นั่ง', badgeEn: 'NA 2024 · 66 seats',
    headlineTh: '10 เขต · Alliance du Changement กวาด 60–0 เกาะหลัก · OPR โรดริเกส 2',
    headlineEn: '10 districts · AdC 60–0 mainland sweep · OPR Rodrigues 2',
    accent: '#DC2626', bbox: [-3535, 3671, -3490, 3722], labelOffset: [32, 6],
    years: [
      { id: '2024', label: '2024', dateTh: '10 พ.ย. 2024 · สมัชชาแห่งชาติ 66 ที่นั่ง', dateEn: '10 Nov 2024 · National Assembly', subTh: 'AdC 60 (61.4%) · OPR 2 · Alliance Lepep 2 (BL) · AL 2', subEn: 'AdC 60 · OPR 2 · Lepep 2 · AL 2' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/mu.js', dataSrc: y => 'world/data/mu-' + y + '.js', candSrc: y => 'world/data/mu-' + y + '-cand.js'
  },
  sb: {
    id: 'sb', worldId: '090', iso2: 'sb', asia: false, flag: '../stats/flags/sb.svg',
    nameTh: 'หมู่เกาะโซโลมอน', shortTh: 'โซโลมอน', nameEn: 'Solomon Islands', shortEn: 'SB',
    regionUnitTh: 'จังหวัด/เมืองหลวง', regionUnitEn: 'Provinces/Honiara',
    badgeTh: 'สภา 2024 · 50 เขต', badgeEn: 'Parl. 2024 · 50 seats',
    headlineTh: '10 จังหวัด · OUR 15 · SIDP 11 · อิสระ 11 · SIUP 6 · PFP 3',
    headlineEn: '10 provinces · OUR 15 · SIDP 11 · Ind. 11 · SIUP 6',
    accent: '#EAB308', bbox: [5166, 2450, 6345, 2961], labelOffset: [24, -12],
    years: [
      { id: '2024', label: '2024', dateTh: '17 เม.ย. 2024 · รัฐสภา 50 ที่นั่ง', dateEn: '17 Apr 2024 · National Parliament', subTh: 'OUR 15 · SIDP 11 · อิสระ 11 · SIUP 6 · PFP 3', subEn: 'OUR 15 · SIDP 11 · Ind. 11 · SIUP 6 · PFP 3' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/sb.js', dataSrc: y => 'world/data/sb-' + y + '.js',
    candSrc: y => 'world/data/sb-' + y + '-cand.js'  // ผู้สมัครรายเขต 50 เขต โหลดตอนกดกางการ์ดเขต
  },
  ws: {
    id: 'ws', worldId: '882', iso2: 'ws', asia: false, flag: '../stats/flags/ws.svg',
    nameTh: 'ซามัว', shortTh: 'ซามัว', nameEn: 'Samoa', shortEn: 'WS',
    regionUnitTh: 'เขต', regionUnitEn: 'Districts',
    badgeTh: 'สภา 2025 · 51 เขต', badgeEn: 'Fono 2025 · 51 seats',
    headlineTh: '11 เขต · FAST 30 (9 เขต) · HRPP 14 (ตัวมาซากา) · อิสระ 4 · SUP 3',
    headlineEn: '11 districts · FAST 30 · HRPP 14 · Ind. 4 · SUP 3',
    accent: '#DC2626', bbox: [7973, 3066, 8095, 3121], labelOffset: [24, 0],
    years: [
      { id: '2025', label: '2025', dateTh: '29 ส.ค. 2025 · สภานิติบัญญัติ 51 ที่นั่ง', dateEn: '29 Aug 2025 · Legislative Assembly', subTh: 'FAST 30 (40.9%) · HRPP 14 · อิสระ 4 · SUP 3', subEn: 'FAST 30 · HRPP 14 · Ind. 4 · SUP 3' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/ws.js', dataSrc: y => 'world/data/ws-' + y + '.js',
    candSrc: y => 'world/data/ws-' + y + '-cand.js'  // ผู้สมัครรายเขต 51 เขต โหลดตอนกดกางการ์ดเขต
  },
  ge: {
    id: 'ge', worldId: '268', iso2: 'ge', asia: true, flag: '../stats/flags/ge.svg',
    nameTh: 'จอร์เจีย', shortTh: 'จอร์เจีย', nameEn: 'Georgia', shortEn: 'GE',
    regionUnitTh: 'แคว้น', regionUnitEn: 'Regions',
    badgeTh: 'สภา 2024 · 150 ที่นั่ง', badgeEn: 'Parl. 2024 · 150 seats',
    headlineTh: '12 แคว้น · Georgian Dream 89 (53.9%) · CfC 19 · UNM 16 · SG 14',
    headlineEn: '12 regions · GD 89 (53.9%) · CfC 19 · UNM 16 · SG 14',
    accent: '#1D4ED8', bbox: [-5067, -2435, -4471, -2132], labelOffset: [28, -10],
    years: [
      { id: '2024', label: '2024', dateTh: '26 ต.ค. 2024 · รัฐสภา 150 ที่นั่ง', dateEn: '26 Oct 2024 · Parliament (150)', subTh: 'GD 89 (53.9%) · CfC 19 · UNM 16 · SG 14 · GFG 12', subEn: 'GD 89 · CfC 19 · UNM 16 · SG 14 · GFG 12' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/ge.js', dataSrc: y => 'world/data/ge-' + y + '.js',
    candSrc: y => 'world/data/ge-' + y + '-cand.js'  // คะแนน 8 พรรค + อื่นๆ + Turnout 73 เขตเลือกตั้ง ใน 11 แคว้น โหลดตอนกดกางการ์ดเขต
  },
  iq: {
    id: 'iq', worldId: '368', iso2: 'iq', asia: true, flag: '../stats/flags/iq.svg',
    nameTh: 'อิรัก', shortTh: 'อิรัก', nameEn: 'Iraq', shortEn: 'IQ',
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Governorates',
    badgeTh: 'สภา 2025 · 329 ที่นั่ง', badgeEn: 'Parl. 2025 · 329 seats',
    headlineTh: '18 จังหวัด · RDC 46 (ซูดานี) · State of Law 29 · Takadum 27 · KDP 26',
    headlineEn: '18 governorates · RDC 46 · State of Law 29 · Takadum 27 · KDP 26',
    accent: '#16A34A', bbox: [-5175, -1706, -4305, -823], labelOffset: [32, -8],
    years: [
      { id: '2025', label: '2025', dateTh: '11 พ.ย. 2025 · สภาผู้แทนฯ 329 ที่นั่ง', dateEn: '11 Nov 2025 · Parliament (329)', subTh: 'RDC 46 · SOL 29 · Takadum 27 · Sadiqoun 27 · KDP 26', subEn: 'RDC 46 · SOL 29 · Takadum 27 · KDP 26' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/iq.js', dataSrc: y => 'world/data/iq-' + y + '.js',
    candSrc: y => 'world/data/iq-' + y + '-cand.js'  // คะแนนบัญชีรายเขตผู้ว่าการ 18 เขต (314 พันธมิตร/พรรค · 329 ที่นั่ง) โหลดตอนกดกางการ์ดเขต
  },
  sg: {
    id: 'sg', worldId: '702', iso2: 'sg', asia: true, flag: '../stats/flags/sg.svg',
    nameTh: 'สิงคโปร์', shortTh: 'สิงคโปร์', nameEn: 'Singapore', shortEn: 'SG',
    regionUnitTh: 'ภูมิภาค', regionUnitEn: 'Regions',
    badgeTh: '2020–2025 · 2 สมัย', badgeEn: '2020–2025 · 2 elections',
    headlineTh: '5 ภูมิภาค (33 เขต) · PAP 87 (65.6% · ลอว์เรนซ์ หว่อง) · WP 10',
    headlineEn: '5 regions (33 divs) · PAP 87 (65.6%) · WP 10 (+2 NCMP)',
    accent: '#2563EB', bbox: [567, 1734, 610, 1760], labelOffset: [22, 6],
    years: [
      { id: '2025', label: '2025', dateTh: '3 พ.ค. 2025 · รัฐสภา 97 ที่นั่งเลือกตั้ง', dateEn: '3 May 2025 · Parliament (97)', subTh: 'PAP 87 (65.6%) · WP 10 (+2 NCMP)', subEn: 'PAP 87 (65.6%) · WP 10 (+2 NCMP)' },
      { id: '2020', label: '2020', dateTh: '10 ก.ค. 2020 · รัฐสภา 93 ที่นั่ง', dateEn: '10 Jul 2020 · 93 Seats', subTh: 'PAP 83 (61.2%) · WP 10 (11.2%) · PSP 0 (10.2%)', subEn: 'PAP 83 (61.2%) · WP 10 · PSP 0' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/sg.js', dataSrc: y => 'world/data/sg-' + y + '.js',
    candSrc: y => 'world/data/sg-' + y + '-cand.js'  // ผู้สมัคร/ทีมทุกคนรายเขต 33 เขต โหลดตอนกดกางการ์ดเขต
  },
  me: {
    id: 'me', worldId: '499', iso2: 'me', asia: false, flag: '../stats/flags/me.svg',
    nameTh: 'มอนเตเนโกร', shortTh: 'มอนเตเนโกร', nameEn: 'Montenegro', shortEn: 'ME',
    regionUnitTh: 'เทศบาล', regionUnitEn: 'Municipalities',
    badgeTh: 'ปธน. 2023 · 23 เทศบาล', badgeEn: 'Pres. 2023 · 23 munis',
    headlineTh: '23 เทศบาล · มิลาโตวิช (PES) 58.9% ชนะ 16 เทศบาล · ดูคาโนวิช 41.1%',
    headlineEn: '23 munis · Milatović (PES) 58.9% (16) vs Đukanović 41.1% (7)',
    accent: '#EAB308', bbox: [-6979, -2432, -6809, -2225], labelOffset: [24, 0],
    years: [
      { id: '2023', label: '2023', dateTh: '2 เม.ย. 2023 · ปธน. รอบ 2', dateEn: '2 Apr 2023 · Pres. Runoff', subTh: 'มิลาโตวิช 58.9% vs ดูคาโนวิช 41.1%', subEn: 'Milatović 58.9% vs Đukanović 41.1%' }
    ],
    defaultYear: '2023', geoSrc: 'world/geo/me.js', dataSrc: y => 'world/data/me-' + y + '.js', candSrc: y => 'world/data/me-' + y + '-cand.js'
  },
  na: {
    id: 'na', worldId: '516', iso2: 'na', asia: false, flag: '../stats/flags/na.svg',
    nameTh: 'นามิเบีย', shortTh: 'นามิเบีย', nameEn: 'Namibia', shortEn: 'NA',
    regionUnitTh: 'แคว้น', regionUnitEn: 'Regions',
    badgeTh: 'สภา 2024 · 96 ที่นั่ง', badgeEn: 'NA 2024 · 96 seats',
    headlineTh: '13 แคว้น (121 เขต) · SWAPO 51 (53.4% · 12 แคว้น) · IPC 20 (เอรองโก)',
    headlineEn: '13 regions (121 consts) · SWAPO 51 (53.4%) · IPC 20 · AR 6',
    accent: '#DC2626', bbox: [-7573, 3388, -6374, 4546], labelOffset: [34, 0],
    years: [
      { id: '2024', label: '2024', dateTh: '27–30 พ.ย. 2024 · สมัชชาแห่งชาติ 96 ที่นั่ง', dateEn: '27–30 Nov 2024 · National Assembly', subTh: 'SWAPO 51 (53.4%) · IPC 20 · AR 6 · PDM 5 · LPM 5', subEn: 'SWAPO 51 · IPC 20 · AR 6 · PDM 5 · LPM 5' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/na.js', dataSrc: y => 'world/data/na-' + y + '.js',
    candSrc: y => 'world/data/na-' + y + '-cand.js'  // คะแนนพรรคราย 121 เขตเลือกตั้ง ใน 13 แคว้น (9 พรรค + อื่นๆ) โหลดตอนกดกางการ์ดเขต
  },
  lc: {
    id: 'lc', worldId: '662', iso2: 'lc', asia: false, flag: '../stats/flags/lc.svg',
    nameTh: 'เซนต์ลูเซีย', shortTh: 'เซนต์ลูเซีย', nameEn: 'Saint Lucia', shortEn: 'LC',
    regionUnitTh: 'เขต', regionUnitEn: 'Quarters',
    badgeTh: 'สภา 2025 · 17 เขต', badgeEn: 'GE 2025 · 17 seats',
    headlineTh: '10 เขต · SLP 14 (55.8% · ฟิลิป ปิแอร์) · อิสระ 2 · UWP 1',
    headlineEn: '10 quarters · SLP 14 (55.8%) · Ind. 2 · UWP 1',
    accent: '#DC2626', bbox: [-14023, 601, -14005, 638], labelOffset: [24, 0],
    years: [
      { id: '2025', label: '2025', dateTh: '1 ธ.ค. 2025 · สภาผู้แทนฯ 17 ที่นั่ง', dateEn: '1 Dec 2025 · House of Assembly', subTh: 'SLP 14 (55.8%) · อิสระ 2 · UWP 1', subEn: 'SLP 14 · Ind. 2 · UWP 1' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/lc.js', dataSrc: y => 'world/data/lc-' + y + '.js',
    candSrc: y => 'world/data/lc-' + y + '-cand.js'  // ผู้สมัครทุกคนรายเขต 17 เขต โหลดตอนกดกางการ์ดเขต
  },
  bb: {
    id: 'bb', worldId: '052', iso2: 'bb', asia: false, flag: '../stats/flags/bb.svg',
    nameTh: 'บาร์เบโดส', shortTh: 'บาร์เบโดส', nameEn: 'Barbados', shortEn: 'BB',
    regionUnitTh: 'แพริช', regionUnitEn: 'Parishes',
    badgeTh: 'สภา 2026 · 30 เขต', badgeEn: 'GE 2026 · 30 seats',
    headlineTh: '11 แพริช · BLP กวาด 30–0 (68.9% ผลเบื้องต้น · มีอา มอตต์ลีย์ 3 สมัยติด!) · DLP 0',
    headlineEn: '11 parishes · BLP 30–0 sweep (68.9% provisional · 3rd straight!) · DLP 0',
    accent: '#DC2626', bbox: [-13897, 672, -13876, 698], labelOffset: [24, 0],
    years: [
      { id: '2026', label: '2026', dateTh: '11 ก.พ. 2026 · สภาผู้แทนฯ 30 ที่นั่ง', dateEn: '11 Feb 2026 · House of Assembly', subTh: 'BLP 30 (68.9%) · DLP 0 (28.0%) · % เบื้องต้น', subEn: 'BLP 30–0 (68.9%) · DLP 0 (28.0%) · provisional %' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/bb.js', dataSrc: y => 'world/data/bb-' + y + '.js',
    candSrc: y => 'world/data/bb-' + y + '-cand.js'  // ผู้สมัครทุกคนรายเขต 30 เขต โหลดตอนกดกางการ์ดเขต
  },
  bg: {
    id: 'bg', worldId: '100', iso2: 'bg', asia: false, flag: '../stats/flags/bg.svg',
    nameTh: 'บัลแกเรีย', shortTh: 'บัลแกเรีย', nameEn: 'Bulgaria', shortEn: 'BG',
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Oblasts',
    badgeTh: 'สภา 2026 · 240 ที่นั่ง', badgeEn: 'Parl. 2026 · 240 seats',
    headlineTh: '28 จังหวัด · PB 131 (44.6% · รูเมน ราเดฟ เกินครึ่งสภา!) · GERB 39 · PP–DB 37 · DPS 21',
    headlineEn: '28 oblasts · PB 131 (44.6% majority!) · GERB 39 · PP–DB 37 · DPS 21',
    accent: '#16A34A', bbox: [-6632, -2512, -6077, -2153], labelOffset: [28, -4],
    years: [
      { id: '2026', label: '2026', dateTh: '19 เม.ย. 2026 · สมัชชาแห่งชาติ 240 ที่นั่ง', dateEn: '19 Apr 2026 · National Assembly (240)', subTh: 'PB 131 (44.6%) · GERB 39 · PP–DB 37 · DPS 21 · REV 12', subEn: 'PB 131 · GERB 39 · PP–DB 37 · DPS 21 · REV 12' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/bg.js', dataSrc: y => 'world/data/bg-' + y + '.js',
    candSrc: y => 'world/data/bg-' + y + '-cand.js'  // คะแนนพรรครายเขต 31 เขต MIR ทางการ CIK (240 ที่นั่ง) โหลดตอนกดกางการ์ดเขต
  },
  si: {
    id: 'si', worldId: '705', iso2: 'si', asia: false, flag: '../stats/flags/si.svg',
    nameTh: 'สโลวีเนีย', shortTh: 'สโลวีเนีย', nameEn: 'Slovenia', shortEn: 'SI',
    regionUnitTh: 'เขตเลือกตั้ง', regionUnitEn: 'Constituencies',
    badgeTh: 'สภา 2026 · 90 ที่นั่ง', badgeEn: 'Parl. 2026 · 90 seats',
    headlineTh: '8 เขตเลือกตั้ง · GS 29 (28.7% · ลูบลิยานา) · SDS 28 (27.9% · 5 เขต) · SA 9',
    headlineEn: '8 constituencies · GS 29 (28.7%) · SDS 28 (27.9%) · SA 9 · SD 6',
    accent: '#0284C7', bbox: [-7427, -2849, -7141, -2663], labelOffset: [24, 0],
    years: [
      { id: '2026', label: '2026', dateTh: '22 มี.ค. 2026 · สภาแห่งชาติ 90 ที่นั่ง', dateEn: '22 Mar 2026 · National Assembly (90)', subTh: 'GS 29 (28.7%) · SDS 28 (27.9%) · SA 9 · SD 6 · DEM 6', subEn: 'GS 29 · SDS 28 · SA 9 · SD 6 · DEM 6' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/si.js', dataSrc: y => 'world/data/si-' + y + '.js',
    candSrc: y => 'world/data/si-' + y + '-cand.js'  // คะแนนพรรครายเขต 8 เขตเลือกตั้ง (DVK · 88 ที่นั่งเขต) โหลดตอนกดกางการ์ดเขต
  },
  lr: {
    id: 'lr', worldId: '430', iso2: 'lr', asia: false, flag: '../stats/flags/lr.svg',
    nameTh: 'ไลบีเรีย', shortTh: 'ไลบีเรีย', nameEn: 'Liberia', shortEn: 'LR',
    regionUnitTh: 'เคาน์ตี', regionUnitEn: 'Counties',
    badgeTh: 'วุฒิสภา 2023 · 15 เคาน์ตี', badgeEn: 'Senate 2023 · 15 counties',
    headlineTh: '15 เคาน์ตี · CDC 6 · อิสระ 6 · UP 1 · MDR 1 · LRP 1',
    headlineEn: '15 counties · CDC 6 · Ind. 6 · UP 1 · MDR 1 · LRP 1',
    accent: '#2563EB', bbox: [-9631, 1103, -9265, 1477], labelOffset: [28, 0],
    years: [
      { id: '2023', label: '2023', dateTh: '10 ต.ค. 2023 · วุฒิสภา 15 เคาน์ตี', dateEn: '10 Oct 2023 · Senate (15 Counties)', subTh: 'CDC 6 · อิสระ 6 · UP 1 · MDR 1 · LRP 1', subEn: 'CDC 6 · Ind. 6 · UP 1 · MDR 1 · LRP 1' }
    ],
    defaultYear: '2023', geoSrc: 'world/geo/lr.js', dataSrc: y => 'world/data/lr-' + y + '.js',
    candSrc: y => 'world/data/lr-' + y + '-cand.js'  // ผู้สมัครวุฒิสภาทุกคน 15 เคาน์ตี (99 ผู้สมัคร + คะแนนจริง NEC) โหลดตอนกดกางการ์ดเขต
  },
  vc: {
    id: 'vc', worldId: '670', iso2: 'vc', asia: false, flag: '../stats/flags/vc.svg',
    nameTh: 'เซนต์วินเซนต์ฯ', shortTh: 'เซนต์วินเซนต์ฯ', nameEn: 'Saint Vincent & Grenadines', shortEn: 'VC',
    regionUnitTh: 'แพริช', regionUnitEn: 'Parishes',
    badgeTh: 'สภา 2025 · 15 เขต', badgeEn: 'GE 2025 · 15 seats',
    headlineTh: '6 แพริช · NDP 14 (57.7% · โค่น ULP หลัง 24 ปี!) · ULP 1',
    headlineEn: '6 parishes · NDP 14 (57.7% landslide!) · ULP 1',
    accent: '#EAB308', bbox: [-14057, 667, -14026, 740], labelOffset: [24, 0],
    years: [
      { id: '2025', label: '2025', dateTh: '27 พ.ย. 2025 · สภาผู้แทนฯ 15 ที่นั่ง', dateEn: '27 Nov 2025 · House of Assembly', subTh: 'NDP 14 (57.7%) · ULP 1 (42.1%)', subEn: 'NDP 14 (57.7%) · ULP 1 (42.1%)' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/vc.js', dataSrc: y => 'world/data/vc-' + y + '.js',
    candSrc: y => 'world/data/vc-' + y + '-cand.js'  // ผู้สมัครทุกคนรายเขต 15 เขต โหลดตอนกดกางการ์ดเขต
  },
  gd: {
    id: 'gd', worldId: '308', iso2: 'gd', asia: false, flag: '../stats/flags/gd.svg',
    nameTh: 'เกรนาดา', shortTh: 'เกรนาดา', nameEn: 'Grenada', shortEn: 'GD',
    regionUnitTh: 'แพริช/หมู่เกาะ', regionUnitEn: 'Parishes',
    badgeTh: 'สภา 2026 · 15 เขต', badgeEn: 'GE 2026 · 15 seats',
    headlineTh: '7 แพริช/หมู่เกาะ · NDC 14 (61.0% · ดิกคอน มิตเชลล์) · NNP 1 (36.8%)',
    headlineEn: '7 parishes · NDC 14 (61.0%) · NNP 1 (36.8%)',
    accent: '#EAB308', bbox: [-14087, 745, -14050, 794], labelOffset: [24, 0],
    years: [
      { id: '2026', label: '2026', dateTh: '5 พ.ย. 2026 · สภาผู้แทนฯ 15 ที่นั่ง', dateEn: '5 Nov 2026 · House of Representatives', subTh: 'NDC 14 (61.0%) · NNP 1 (36.8%)', subEn: 'NDC 14 (61.0%) · NNP 1 (36.8%)' },
      { id: '2022', label: '2022', dateTh: '23 มิ.ย. 2022 · สภาผู้แทนฯ 15 ที่นั่ง', dateEn: '23 Jun 2022 · House of Representatives', subTh: 'NDC 9 (51.8%) · NNP 6 (47.8%)', subEn: 'NDC 9 (51.8%) · NNP 6 (47.8%)' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/gd.js', dataSrc: y => 'world/data/gd-' + y + '.js',
    candSrc: y => 'world/data/gd-' + y + '-cand.js'  // ผู้สมัครทุกคนรายเขต 15 เขต โหลดตอนกดกางการ์ดเขต
  },
  ag: {
    id: 'ag', worldId: '028', iso2: 'ag', asia: false, flag: '../stats/flags/ag.svg',
    nameTh: 'แอนติกาและบาร์บูดา', shortTh: 'แอนติกาฯ', nameEn: 'Antigua & Barbuda', shortEn: 'AG',
    regionUnitTh: 'แพริช/เกาะ', regionUnitEn: 'Parishes/Island',
    badgeTh: 'สภา 2026 · 17 เขต', badgeEn: 'GE 2026 · 17 seats',
    headlineTh: '7 แพริช/บาร์บูดา · ABLP 15 (60.8%) · UPP 1 (37.3%) · BPM 1',
    headlineEn: '7 divisions · ABLP 15 (60.8%) · UPP 1 (37.3%) · BPM 1',
    accent: '#DC2626', bbox: [-14097, 267, -14074, 335], labelOffset: [24, 0],
    years: [
      { id: '2026', label: '2026', dateTh: '30 เม.ย. 2026 · สภาผู้แทนฯ 17 ที่นั่ง', dateEn: '30 Apr 2026 · House of Representatives', subTh: 'ABLP 15 · UPP 1 · BPM 1 (บาร์บูดา)', subEn: 'ABLP 15 · UPP 1 · BPM 1' },
      { id: '2023', label: '2023', dateTh: '18 ม.ค. 2023 · สภาผู้แทนฯ 17 ที่นั่ง', dateEn: '18 Jan 2023 · House of Representatives', subTh: 'ABLP 9 · UPP 6 · BPM 1 (บาร์บูดา) · อิสระ 1', subEn: 'ABLP 9 · UPP 6 · BPM 1 · Ind. 1' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/ag.js', dataSrc: y => 'world/data/ag-' + y + '.js',
    candSrc: y => 'world/data/ag-' + y + '-cand.js'  // ผลคะแนนรายเขต 17 เขต โหลดตอนกดกางการ์ดเขต
  },
  ua: {
    id: 'ua', worldId: '804', iso2: 'ua', asia: false, flag: '../stats/flags/ua.svg',
    nameTh: 'ยูเครน', shortTh: 'ยูเครน', nameEn: 'Ukraine', shortEn: 'UA',
    regionUnitTh: 'แคว้น/เมือง', regionUnitEn: 'Regions',
    badgeTh: 'ปธน. 2019 · 27 พื้นที่', badgeEn: 'Pres. 2019 · 27 regions',
    headlineTh: '24 แคว้น + เคียฟ + 2 ไครเมีย · เซเลนสกี 74.96% (24 พื้นที่) vs โปโรเชนโก 25.04% (ลวีฟ)',
    headlineEn: '25 polled + 2 NA · Zelenskyy 74.96% (24 regions) vs Poroshenko 25.04% (Lviv)',
    accent: '#16A34A', bbox: [-6650, -3603, -5048, -2509], labelOffset: [32, 0],
    years: [
      { id: '2019', label: '2019', dateTh: '21 เม.ย. 2019 · ปธน. รอบ 2', dateEn: '21 Apr 2019 · Presidential Runoff', subTh: 'เซเลนสกี 74.96% (13.54M) · โปโรเชนโก 25.04% (4.52M)', subEn: 'Zelenskyy 74.96% · Poroshenko 25.04%' }
    ],
    defaultYear: '2019', geoSrc: 'world/geo/ua.js', dataSrc: y => 'world/data/ua-' + y + '.js', candSrc: y => 'world/data/ua-' + y + '-cand.js'
  },
  ir: {
    id: 'ir', worldId: '364', iso2: 'ir', asia: true, flag: '../stats/flags/ir.svg',
    nameTh: 'อิหร่าน', shortTh: 'อิหร่าน', nameEn: 'Iran', shortEn: 'IR',
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    badgeTh: 'ปธน. 2024 · 31 จังหวัด', badgeEn: 'Pres. 2024 · 31 provinces',
    headlineTh: '31 จังหวัด · เปเซชเคียน (ปฏิรูป) 54.76% (16 จ.) vs จาลิลี (อนุรักษนิยม) 45.24% (15 จ.)',
    headlineEn: '31 provinces · Pezeshkian 54.76% (16 prov.) vs Jalili 45.24% (15 prov.)',
    accent: '#16A34A', bbox: [-4711, -1984, -3001, -431], labelOffset: [30, 0],
    years: [
      { id: '2024', label: '2024', dateTh: '5 ก.ค. 2024 · ปธน. รอบ 2', dateEn: '5 Jul 2024 · Presidential Runoff', subTh: 'เปเซชเคียน 54.76% (16.38M) · จาลิลี 45.24% (13.54M)', subEn: 'Pezeshkian 54.76% · Jalili 45.24%' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/ir.js', dataSrc: y => 'world/data/ir-' + y + '.js', candSrc: y => 'world/data/ir-' + y + '-cand.js'
  },
  kh: {
    id: 'kh', worldId: '116', iso2: 'kh', asia: true, flag: '../stats/flags/kh.svg',
    nameTh: 'กัมพูชา', shortTh: 'กัมพูชา', nameEn: 'Cambodia', shortEn: 'KH',
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    badgeTh: 'สภา 2023 · 125 ที่นั่ง', badgeEn: 'NA 2023 · 125 seats',
    headlineTh: '25 จังหวัด · CPP 120 (82.3% · ฮุน มาเนต) · FUNCINPEC 5',
    headlineEn: '25 provinces · CPP 120 (82.3%) · FUNCINPEC 5',
    accent: '#2563EB', bbox: [455, 548, 924, 937], labelOffset: [26, 0],
    years: [
      { id: '2023', label: '2023', dateTh: '23 ก.ค. 2023 · สภาแห่งชาติ 125 ที่นั่ง', dateEn: '23 Jul 2023 · National Assembly (125)', subTh: 'CPP 120 (82.3%) · FUNCINPEC 5 (9.2%)', subEn: 'CPP 120 · FUNCINPEC 5' }
    ],
    defaultYear: '2023', geoSrc: 'world/geo/kh.js', dataSrc: y => 'world/data/kh-' + y + '.js', candSrc: y => 'world/data/kh-' + y + '-cand.js'
  },
  ao: {
    id: 'ao', worldId: '024', iso2: 'ao', asia: false, flag: '../stats/flags/ao.svg',
    nameTh: 'แองโกลา', shortTh: 'แองโกลา', nameEn: 'Angola', shortEn: 'AO',
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    badgeTh: 'สภา 2022 · 220 ที่นั่ง', badgeEn: 'GE 2022 · 220 seats',
    headlineTh: '18 จังหวัด · MPLA 124 (51.2% · 15 จ.) vs UNITA 90 (44.0% · ยึดลูอันดา/คาบินดา/ซาอีร์)',
    headlineEn: '18 provinces · MPLA 124 (51.2%) vs UNITA 90 (44.0% · won Luanda)',
    accent: '#DC2626', bbox: [-7578, 2253, -6478, 3489], labelOffset: [28, 0],
    years: [
      { id: '2022', label: '2022', dateTh: '24 ส.ค. 2022 · สมัชชาแห่งชาติ 220 ที่นั่ง', dateEn: '24 Aug 2022 · National Assembly (220)', subTh: 'MPLA 124 (51.2%) · UNITA 90 (44.0%) · PRS/FNLA/PHA 6', subEn: 'MPLA 124 · UNITA 90 · Others 6' }
    ],
    defaultYear: '2022', geoSrc: 'world/geo/ao.js', dataSrc: y => 'world/data/ao-' + y + '.js',
    candSrc: y => 'world/data/ao-' + y + '-cand.js'  // คะแนนพรรคและที่นั่งรายจังหวัด 18 จังหวัด (90 ที่นั่งจังหวัด) โหลดตอนกดกางการ์ดเขต
  },
  zw: {
    id: 'zw', worldId: '716', iso2: 'zw', asia: false, flag: '../stats/flags/zw.svg',
    nameTh: 'ซิมบับเว', shortTh: 'ซิมบับเว', nameEn: 'Zimbabwe', shortEn: 'ZW',
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    badgeTh: 'ปธน. 2023 · 10 จังหวัด', badgeEn: 'Pres. 2023 · 10 provinces',
    headlineTh: '10 จังหวัด · เอ็มนังกากวา ZANU–PF 52.6% (7 จ.) vs ชามีซา CCC 44.0% (ฮาราเร/บูลาวาโย)',
    headlineEn: '10 provinces · Mnangagwa 52.6% (7 prov.) vs Chamisa 44.0% (Harare/Bulawayo)',
    accent: '#16A34A', bbox: [-6376, 3264, -5682, 3903], labelOffset: [28, 0],
    years: [
      { id: '2023', label: '2023', dateTh: '23–24 ส.ค. 2023 · ประธานาธิบดี', dateEn: '23–24 Aug 2023 · Presidential', subTh: 'ZANU–PF 52.60% (2.35M) · CCC 44.03% (1.97M)', subEn: 'ZANU–PF 52.60% · CCC 44.03%' }
    ],
    defaultYear: '2023', geoSrc: 'world/geo/zw.js', dataSrc: y => 'world/data/zw-' + y + '.js', candSrc: y => 'world/data/zw-' + y + '-cand.js'
  },
  ad: {
    id: 'ad', worldId: '020', iso2: 'ad', asia: false, flag: '../stats/flags/ad.svg',
    nameTh: 'อันดอร์รา', shortTh: 'อันดอร์รา', nameEn: 'Andorra', shortEn: 'AD',
    regionUnitTh: 'แพริช', regionUnitEn: 'Parishes',
    badgeTh: 'สภา 2023 · 28 ที่นั่ง', badgeEn: 'Parl. 2023 · 28 seats',
    headlineTh: '7 แพริช · DA 14 + CC 2 (16 เสียงข้างมาก) · Concòrdia 5 · PS 3 · AE 3 · Acció 1',
    headlineEn: '7 parishes · DA 14 + CC 2 (16 maj.) · Concòrdia 5 · PS 3 · AE 3 · Acció 1',
    accent: '#F97316', bbox: [-8487, -2322, -8454, -2295], labelOffset: [24, 0],
    years: [
      { id: '2023', label: '2023', dateTh: '2 เม.ย. 2023 · สภาทั่วไป 28 ที่นั่ง', dateEn: '2 Apr 2023 · General Council (28)', subTh: 'DA 14 · Concòrdia 5 · PS 3 · AE 3 · CC 2 · Acció 1', subEn: 'DA 14 · Concòrdia 5 · PS 3 · AE 3 · CC 2 · Acció 1' }
    ],
    defaultYear: '2023', geoSrc: 'world/geo/ad.js', dataSrc: y => 'world/data/ad-' + y + '.js',
    candSrc: y => 'world/data/ad-' + y + '-cand.js'  // คะแนนบัญชีรายแพริช 7 แพริช + ผู้มีสิทธิ/Turnout (14 ที่นั่งแพริช) โหลดตอนกดกางการ์ดเขต
  },
  ru: {
    id: 'ru', worldId: '643', iso2: 'ru', asia: false, flag: '../stats/flags/ru.svg',
    nameTh: 'รัสเซีย', shortTh: 'รัสเซีย', nameEn: 'Russia', shortEn: 'RU',
    regionUnitTh: 'เขตการปกครอง', regionUnitEn: 'Federal Subjects',
    badgeTh: 'ปธน. 2024 · 83 เขต', badgeEn: 'Pres. 2024 · 83 subjects',
    headlineTh: '83 เขตสหพันธรัฐ · ปูติน 88.48% (76.28M) · คาริโตนอฟ 4.37% · ดาวานคอฟ 3.90% · สลุตสกี 3.24%',
    headlineEn: '83 federal subjects · Putin 88.48% · Kharitonov 4.37% · Davankov 3.90% · Slutsky 3.24%',
    accent: '#2563EB', bbox: [-6857, -11549, 8307, -2149], labelOffset: [32, 0],
    years: [
      { id: '2024', label: '2024', dateTh: '15–17 มี.ค. 2024 · ประธานาธิบดี', dateEn: '15–17 Mar 2024 · Presidential', subTh: 'ปูติน 88.48% · คาริโตนอฟ 4.37% · ดาวานคอฟ 3.90%', subEn: 'Putin 88.48% · Kharitonov 4.37% · Davankov 3.90%' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/ru.js', dataSrc: y => 'world/data/ru-' + y + '.js', candSrc: y => 'world/data/ru-' + y + '-cand.js'
  },
  kz: {
    id: 'kz', worldId: '398', iso2: 'kz', asia: true, flag: '../stats/flags/kz.svg',
    nameTh: 'คาซัคสถาน', shortTh: 'คาซัคสถาน', nameEn: 'Kazakhstan', shortEn: 'KZ',
    regionUnitTh: 'แคว้น/เมือง', regionUnitEn: 'Regions',
    badgeTh: 'ปธน. 2022 · 16 เขต', badgeEn: 'Pres. 2022 · 16 regions',
    headlineTh: '16 เขตแผนที่ (20 เขตทางการ) · โตคาเยฟ 81.31% (6.46M) · ไม่ประสงค์ลงคะแนน 5.80% · ไดราบาเยฟ 3.42%',
    headlineEn: '16 ADM1 (20 regions) · Tokayev 81.31% · Against all 5.80% · Dairabaev 3.42%',
    accent: '#0D9488', bbox: [-4493, -4070, -876, -2075], labelOffset: [30, 0],
    years: [
      { id: '2022', label: '2022', dateTh: '20 พ.ย. 2022 · ประธานาธิบดี', dateEn: '20 Nov 2022 · Presidential', subTh: 'โตคาเยฟ 81.31% · Against all 5.80% · ไดราบาเยฟ 3.42%', subEn: 'Tokayev 81.31% · Against all 5.80% · Dairabaev 3.42%' }
    ],
    defaultYear: '2022', geoSrc: 'world/geo/kz.js', dataSrc: y => 'world/data/kz-' + y + '.js', candSrc: y => 'world/data/kz-' + y + '-cand.js'
  },
  dz: {
    id: 'dz', worldId: '012', iso2: 'dz', asia: false, flag: '../stats/flags/dz.svg',
    nameTh: 'แอลจีเรีย', shortTh: 'แอลจีเรีย', nameEn: 'Algeria', shortEn: 'DZ',
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Wilayas',
    badgeTh: 'ปธน. 2024 · 48 เขต', badgeEn: 'Pres. 2024 · 48 wilayas',
    headlineTh: '48 เขตแผนที่ (58 วิลายา) · เตบบูน 84.30% (7.98M) · เชอริฟ MSP 9.56% · อาอูชิช FFS 6.14%',
    headlineEn: '48 ADM1 (58 wilayas) · Tebboune 84.30% · Cherif 9.56% · Aouchiche 6.14%',
    accent: '#DC2626', bbox: [-9380, -1679, -7549, 152], labelOffset: [30, 0],
    years: [
      { id: '2024', label: '2024', dateTh: '7 ก.ย. 2024 · ประธานาธิบดี', dateEn: '7 Sep 2024 · Presidential', subTh: 'เตบบูน 84.30% · MSP 9.56% · FFS 6.14%', subEn: 'Tebboune 84.30% · MSP 9.56% · FFS 6.14%' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/dz.js', dataSrc: y => 'world/data/dz-' + y + '.js', candSrc: y => 'world/data/dz-' + y + '-cand.js'
  },
  tn: {
    id: 'tn', worldId: '788', iso2: 'tn', asia: false, flag: '../stats/flags/tn.svg',
    nameTh: 'ตูนิเซีย', shortTh: 'ตูนิเซีย', nameEn: 'Tunisia', shortEn: 'TN',
    regionUnitTh: 'เขตผู้ว่าการ', regionUnitEn: 'Governorates',
    badgeTh: 'ปธน. 2024 · 24 เขต', badgeEn: 'Pres. 2024 · 24 govs',
    headlineTh: '24 เขตผู้ว่าการ · ไกส์ ซาอิด 90.69% (2.44M) · อายาชี ซัมเมล 7.35% · มักซาวี 1.97%',
    headlineEn: '24 governorates · Kais Saied 90.69% · Ayachi Zammel 7.35% · Maghzaoui 1.97%',
    accent: '#DC2626', bbox: [-7945, -1729, -7584, -948], labelOffset: [26, 0],
    years: [
      { id: '2024', label: '2024', dateTh: '6 ต.ค. 2024 · ประธานาธิบดี', dateEn: '6 Oct 2024 · Presidential', subTh: 'ไกส์ ซาอิด 90.69% · ซัมเมล 7.35% · มักซาวี 1.97%', subEn: 'Kais Saied 90.69% · Zammel 7.35% · Maghzaoui 1.97%' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/tn.js', dataSrc: y => 'world/data/tn-' + y + '.js', candSrc: y => 'world/data/tn-' + y + '-cand.js'
  },
  mr: {
    id: 'mr', worldId: '478', iso2: 'mr', asia: false, flag: '../stats/flags/mr.svg',
    nameTh: 'มอริเตเนีย', shortTh: 'มอริเตเนีย', nameEn: 'Mauritania', shortEn: 'MR',
    regionUnitTh: 'แคว้น', regionUnitEn: 'Regions',
    badgeTh: 'ปธน. 2024 · 13 แคว้น', badgeEn: 'Pres. 2024 · 13 regions',
    headlineTh: '13 แคว้น (15 วิลายา) · กาซัวนี 56.12% (12 แคว้น) vs บีราม อาเบอิด 22.10% (ชนะนูอาดีบู)',
    headlineEn: '13 regions (15 wilayas) · Ghazouani 56.12% (12) vs Abeid 22.10% (won Nouadhibou)',
    accent: '#16A34A', bbox: [-10124, -652, -9040, 546], labelOffset: [28, 0],
    years: [
      { id: '2024', label: '2024', dateTh: '29 มิ.ย. 2024 · ประธานาธิบดี', dateEn: '29 Jun 2024 · Presidential', subTh: 'กาซัวนี 56.12% · อาเบอิด 22.10% · Tewassoul 12.78%', subEn: 'Ghazouani 56.12% · Abeid 22.10% · Tewassoul 12.78%' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/mr.js', dataSrc: y => 'world/data/mr-' + y + '.js', candSrc: y => 'world/data/mr-' + y + '-cand.js'
  },
  li: {
    id: 'li', worldId: '438', iso2: 'li', asia: false, flag: '../stats/flags/li.svg',
    nameTh: 'ลิกเตนสไตน์', shortTh: 'ลิกเตนสไตน์', nameEn: 'Liechtenstein', shortEn: 'LI',
    regionUnitTh: 'เทศบาล', regionUnitEn: 'Municipalities',
    badgeTh: 'สภา 2025 · 25 ที่นั่ง', badgeEn: 'GE 2025 · 25 seats',
    headlineTh: '11 เทศบาล · VU 10 (38.3% · 10 เทศบาล · นายกฯ หญิงคนแรก) · FBP 7 (ชนะพลังเคิน) · DpL 6 · FL 2',
    headlineEn: '11 munis · VU 10 (38.3% · 10 munis) · FBP 7 (won Planken) · DpL 6 · FL 2',
    accent: '#DC2626', bbox: [-7773, -2901, -7758, -2872], labelOffset: [24, 0],
    years: [
      { id: '2025', label: '2025', dateTh: '9 ก.พ. 2025 · สภาลันด์ทาก 25 ที่นั่ง', dateEn: '9 Feb 2025 · Landtag (25 seats)', subTh: 'VU 10 (38.3%) · FBP 7 (27.5%) · DpL 6 (23.3%) · FL 2', subEn: 'VU 10 · FBP 7 · DpL 6 · FL 2' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/li.js', dataSrc: y => 'world/data/li-' + y + '.js',
    candSrc: y => 'world/data/li-' + y + '-cand.js'  // ผู้สมัครทุกคน 2 เขต Oberland & Unterland (69 ผู้สมัคร · 25 ส.ส.) โหลดตอนกดกางการ์ดเขต
  },
  ve: {
    id: 've', worldId: '862', iso2: 've', asia: false, flag: '../stats/flags/ve.svg',
    nameTh: 'เวเนซุเอลา', shortTh: 'เวเนซุเอลา', nameEn: 'Venezuela', shortEn: 'VE',
    regionUnitTh: 'รัฐ', regionUnitEn: 'States',
    badgeTh: 'ปธน. 2024 · 24 รัฐ', badgeEn: 'Pres. 2024 · 24 states',
    headlineTh: '24 รัฐ (ใบนับคะแนนสาธารณะ 85.18%) · กอนซาเลซ PUD 67.1% vs มาดูโร PSUV 30.5% (ผลพิพาท)',
    headlineEn: '24 states (85.18% tally sheets) · González 67.1% vs Maduro 30.5% (disputed)',
    accent: '#2563EB', bbox: [-15112, 775, -13905, 1808], labelOffset: [28, 0],
    years: [
      { id: '2024', label: '2024', dateTh: '28 ก.ค. 2024 · ปธน. (ใบนับคะแนน 85.18%)', dateEn: '28 Jul 2024 · Presidential (85.18% tallies)', subTh: 'กอนซาเลซ 67.05% (7.44M) · มาดูโร 30.49% (3.39M)', subEn: 'González 67.05% · Maduro 30.49%' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/ve.js', dataSrc: y => 'world/data/ve-' + y + '.js', candSrc: y => 'world/data/ve-' + y + '-cand.js'
  },
  et: {
    id: 'et', worldId: '231', iso2: 'et', asia: false, flag: '../stats/flags/et.svg',
    nameTh: 'เอธิโอเปีย', shortTh: 'เอธิโอเปีย', nameEn: 'Ethiopia', shortEn: 'ET',
    regionUnitTh: 'ภูมิภาค', regionUnitEn: 'Regions',
    badgeTh: 'สภา 2026 · 547 ที่นั่ง', badgeEn: 'GE 2026 · 547 seats',
    headlineTh: '11 ภูมิภาค · PP (อาบีย์) 438 จาก 486 ที่นั่งที่มีผล · Ezema 13 · อิสระ 8 · NaMA 6 · ยังไม่มีผล 61 (ทิเกรย์ 38)',
    headlineEn: '11 regions · PP 438 of 486 seats declared · Ezema 13 · Ind. 8 · NaMA 6 · no result 61 (Tigray 38)',
    accent: '#EAB308', bbox: [-5688, 534, -4363, 1562], labelOffset: [28, 0],
    years: [
      { id: '2026', label: '2026', dateTh: '1 มิ.ย. 2026 · สภาผู้แทนฯ 547 ที่นั่ง', dateEn: '1 Jun 2026 · House of Peoples’ Reps', subTh: 'PP 438 · Ezema 13 · อิสระ 8 · NaMA 6 · ยังไม่มีผล 61', subEn: 'PP 438 · Ezema 13 · Ind. 8 · NaMA 6 · no result 61' },
      { id: '2021', label: '2021', dateTh: 'มิ.ย.–ก.ย. 2021 (+ รอบเสริม 2024) · สภาผู้แทนฯ', dateEn: '2021 (+ 2024 deferred) · House of Peoples’ Reps', subTh: 'PP 464 · Ezema 5 · NaMA 5 · GPDP 2 · อื่นๆ 6', subEn: 'PP 464 · Ezema 5 · NaMA 5 · GPDP 2' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/et.js', dataSrc: y => 'world/data/et-' + y + '.js', candSrc: y => 'world/data/et-' + y + '-cand.js'
  },
  cd: {
    id: 'cd', worldId: '180', iso2: 'cd', asia: false, flag: '../stats/flags/cd.svg',
    nameTh: 'ดีอาร์คองโก', shortTh: 'ดีอาร์คองโก', nameEn: 'DR Congo', shortEn: 'CD',
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    badgeTh: 'สภาจังหวัด 2023 · 26 จ.', badgeEn: 'Prov. 2023 · 26 provs',
    headlineTh: '26 จังหวัด (688 ที่นั่ง · 11 กลุ่มชนะใน 19 จังหวัด อีก 7 เสมอ) · UDPS ชีเซเกดี 102 · AFDC–A 66 · UNC 48 · Ensemble กาตุมบี 23',
    headlineEn: '26 provinces (688 seats · 11 groups won 19, 7 tied) · UDPS 102 · AFDC–A 66 · UNC 48 · Ensemble 23',
    accent: '#EAB308', bbox: [-7530, 1386, -5838, 3067], labelOffset: [30, 0],
    years: [
      { id: '2023', label: '2023', dateTh: '20 ธ.ค. 2023 · สภาจังหวัด 26 จังหวัด', dateEn: '20 Dec 2023 · 26 Provincial Assemblies', subTh: 'UDPS 102 · AFDC–A 66 · UNC 48 · 2A/TDC 39 · AB 34 · Ensemble 23', subEn: 'UDPS 102 · AFDC–A 66 · UNC 48 · AB 34 · Ensemble 23' }
    ],
    defaultYear: '2023', geoSrc: 'world/geo/cd.js', dataSrc: y => 'world/data/cd-' + y + '.js', candSrc: y => 'world/data/cd-' + y + '-cand.js'
  },
  lb: {
    id: 'lb', worldId: '422', iso2: 'lb', asia: true, flag: '../stats/flags/lb.svg',
    nameTh: 'เลบานอน', shortTh: 'เลบานอน', nameEn: 'Lebanon', shortEn: 'LB',
    regionUnitTh: 'เขตผู้ว่าการ', regionUnitEn: 'Governorates',
    badgeTh: 'สภา 2022 · 128 ที่นั่ง', badgeEn: 'Parl. 2022 · 128 seats',
    headlineTh: '9 เขตผู้ว่าการ (15 เขต) · LF 18 · FPM 17 · ฮิซบอลเลาะห์ 15 · อามาล 15 · กลุ่ม 17 ตุลา 12 · PSP 8',
    headlineEn: '9 governorates (15 districts · 128 seats) · LF 18 · FPM 17 · Hezbollah 15 · Amal 15 · Oct 17 Change 12 · PSP 8',
    accent: '#EAB308', bbox: [-5502, -1417, -5368, -1242], labelOffset: [26, 0],
    years: [
      { id: '2022', label: '2022', dateTh: '15 พ.ค. 2022 · สภาผู้แทนฯ 128 ที่นั่ง', dateEn: '15 May 2022 · Parliament (128 seats)', subTh: 'LF 18 · FPM 17 · ฮิซบอลเลาะห์ 15 · อามาล 15 · 17 ตุลา 12 · PSP 8', subEn: 'LF 18 · FPM 17 · Hezbollah 15 · Amal 15 · Change 12 · PSP 8' }
    ],
    defaultYear: '2022', geoSrc: 'world/geo/lb.js', dataSrc: y => 'world/data/lb-' + y + '.js',
    candSrc: y => 'world/data/lb-' + y + '-cand.js'  // สัดส่วนพรรคและที่นั่ง 9 เขตผู้ว่าการ (128 ที่นั่ง) โหลดตอนกดกางการ์ดเขต
  },
  do: {
    id: 'do', worldId: '214', iso2: 'do', asia: false, flag: '../stats/flags/do.svg',
    nameTh: 'โดมินิกัน', shortTh: 'โดมินิกัน', nameEn: 'Dominican Republic', shortEn: 'DO',
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    badgeTh: 'วุฒิสภา 2024 · 32 จ.', badgeEn: 'Senate 2024 · 32 provs',
    headlineTh: '32 จังหวัด · PRM อาบินาเดร์ 24 + พันธมิตร 5 (รวม 29/32) · FP ฝ่ายค้าน 3 (ชนะซานโตโดมิงโก)',
    headlineEn: '32 provinces · PRM 24 + 5 allies (29/32) · FP Opposition 3 (won Distrito Nacional)',
    accent: '#2563EB', bbox: [-14992, 61, -14665, 284], labelOffset: [26, 0],
    years: [
      { id: '2024', label: '2024', dateTh: '19 พ.ค. 2024 · วุฒิสภา 32 จังหวัด', dateEn: '19 May 2024 · Senate (32 Provinces)', subTh: 'PRM 24 · พันธมิตร PRM 5 · FP 3', subEn: 'PRM 24 · PRM Allies 5 · FP 3' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/do.js', dataSrc: y => 'world/data/do-' + y + '.js', candSrc: y => 'world/data/do-' + y + '-cand.js'
  },
  st: {
    id: 'st', worldId: '678', iso2: 'st', asia: false, flag: '../stats/flags/st.svg',
    nameTh: 'เซาตูเมฯ', shortTh: 'เซาตูเมฯ', nameEn: 'São Tomé & Príncipe', shortEn: 'ST',
    regionUnitTh: 'อำเภอ', regionUnitEn: 'Districts',
    badgeTh: 'สภา 2026 · 55 ที่นั่ง', badgeEn: 'Parl. 2026 · 55 seats',
    headlineTh: 'MLSTP 24 · ADI 23 · MCI–PUN 6 · Basta 2 · ผลทางการมีเฉพาะยอดรวมทั้งประเทศ',
    headlineEn: 'MLSTP 24 · ADI 23 · MCI–PUN 6 · Basta 2 · only national totals published',
    accent: '#DC2626', bbox: [-8039, 1713, -7951, 1865], labelOffset: [24, 0],
    years: [
      { id: '2026', label: '2026', dateTh: '27 ก.ย. 2026 · สมัชชาแห่งชาติ 55 ที่นั่ง', dateEn: '27 Sep 2026 · National Assembly (55)', subTh: 'MLSTP 24 (37.4%) · ADI 23 (36.5%) · MCI–PUN 6 · Basta 2', subEn: 'MLSTP 24 · ADI 23 · MCI–PUN 6 · Basta 2' },
      { id: '2022', label: '2022', dateTh: '25 ก.ย. 2022 · สมัชชาแห่งชาติ 55 ที่นั่ง', dateEn: '25 Sep 2022 · National Assembly (55)', subTh: 'ADI 30 (46.9%) · MLSTP 18 · MCI–PS 5 · Basta 2', subEn: 'ADI 30 · MLSTP 18 · MCI–PS 5 · Basta 2' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/st.js', dataSrc: y => 'world/data/st-' + y + '.js',
    candSrc: y => 'world/data/st-' + y + '-cand.js'  // สัดส่วนพรรคและที่นั่ง 7 เขต (53/55 ที่นั่ง) โหลดตอนกดกางการ์ดเขต
  },
  jo: {
    id: 'jo', worldId: '400', iso2: 'jo', asia: true, flag: '../stats/flags/jo.svg',
    nameTh: 'จอร์แดน', shortTh: 'จอร์แดน', nameEn: 'Jordan', shortEn: 'JO',
    regionUnitTh: 'เขตผู้ว่าการ', regionUnitEn: 'Governorates',
    badgeTh: 'สภา 2024 · 138 ที่นั่ง', badgeEn: 'Parl. 2024 · 138 seats',
    headlineTh: '12 เขตผู้ว่าการ · พรรคฝ่ายค้านอิสลามิสต์ IAF พุ่งอันดับ 1 ที่ 31/138 ที่นั่ง · บัญชีท้องถิ่น/สายกลางครองเสียงข้างมาก',
    headlineEn: '12 govs · Islamist IAF surged to 1st (31/138 seats) · Local/Centrist lists hold majority',
    accent: '#16A34A', bbox: [-5515, -1277, -5130, -841], labelOffset: [26, 0],
    years: [
      { id: '2024', label: '2024', dateTh: '10 ก.ย. 2024 · สภาผู้แทนฯ 138 ที่นั่ง', dateEn: '10 Sep 2024 · House of Representatives (138)', subTh: 'IAF 31 · National Charter 21 · Eradah 19 · ท้องถิ่น/อื่นๆ', subEn: 'IAF 31 · National Charter 21 · Eradah 19' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/jo.js', dataSrc: y => 'world/data/jo-' + y + '.js',
    candSrc: y => 'world/data/jo-' + y + '-cand.js'  // คะแนนบัญชีรายเขตท้องถิ่น 18 เขต (97 ที่นั่งเขต) โหลดตอนกดกางการ์ดเขต
  },
  ba: {
    id: 'ba', worldId: '070', iso2: 'ba', asia: false, flag: '../stats/flags/ba.svg',
    nameTh: 'บอสเนียฯ', shortTh: 'บอสเนียฯ', nameEn: 'Bosnia & Herzegovina', shortEn: 'BA',
    regionUnitTh: 'เขตการปกครอง', regionUnitEn: 'Entities',
    badgeTh: 'สภา 2026 · 42 ที่นั่ง', badgeEn: 'GE 2026 · 42 seats',
    headlineTh: '3 เขต (FBiH 28 · RS 14 · บรัชโก) · SDA 9 (นำ FBiH) · SNSD 6 (นำ RS) · SDP 5 · HDZ 4 · SBiH 3',
    headlineEn: '3 entities · SDA 9 (won FBiH) · SNSD 6 (won RS) · SDP 5 · HDZ 4 · SBiH 3',
    accent: '#16A34A', bbox: [-7218, -2644, -6874, -2310], labelOffset: [26, 0],
    years: [
      { id: '2026', label: '2026', dateTh: '4 ต.ค. 2026 · สภาผู้แทนฯ 42 ที่นั่ง', dateEn: '4 Oct 2026 · House of Representatives (42)', subTh: 'SDA 9 · SNSD 6 · SDP 5 · HDZ 4 · SBiH 3', subEn: 'SDA 9 · SNSD 6 · SDP 5 · HDZ 4 · SBiH 3' },
      { id: '2022', label: '2022', dateTh: '2 ต.ค. 2022 · สภาผู้แทนฯ 42 ที่นั่ง', dateEn: '2 Oct 2022 · House of Representatives (42)', subTh: 'SDA 9 · SNSD 6 · SDP 5 · HDZ 4 · DF 3 · NiP 3', subEn: 'SDA 9 · SNSD 6 · SDP 5 · HDZ 4 · DF 3 · NiP 3' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/ba.js', dataSrc: y => 'world/data/ba-' + y + '.js',
    candSrc: y => 'world/data/ba-' + y + '-cand.js'  // คะแนนพรรคและ Turnout 8 เขตเลือกตั้งย่อย (FBiH 5 + RS 3) โหลดตอนกดกางการ์ดเขต
  },
  to: {
    id: 'to', worldId: '776', iso2: 'to', asia: false, flag: '../stats/flags/to.svg',
    nameTh: 'ตองกา', shortTh: 'ตองกา', nameEn: 'Tonga', shortEn: 'TO',
    regionUnitTh: 'หมู่เกาะ/มณฑล', regionUnitEn: 'Divisions',
    badgeTh: 'สภา 2025 · 17 เขตประชาชน', badgeEn: 'GE 2025 · 17 seats',
    headlineTh: '5 หมู่เกาะ (17 เขตอิสระ) · ไอซาเก เอเก (นายกฯ ในวันเลือกตั้ง) ชนะขาดโตงาตาปู 72.9% · ส.ส. เดิม 10 · หน้าใหม่ 6',
    headlineEn: '5 divisions (17 independent seats) · then-PM Eke 72.9% in Tongatapu · 10 incumbents · 6 newcomers',
    accent: '#EAB308', bbox: [7671, 3246, 7890, 3896], labelOffset: [24, 0],
    years: [
      { id: '2025', label: '2025', dateTh: '20 พ.ย. 2025 · สภานิติบัญญัติ 17 เขตประชาชน', dateEn: '20 Nov 2025 · Legislative Assembly (17)', subTh: 'ระบบอิสระไร้พรรค · โตงาตาปู 10 · วาวาอู 3 · ฮาอะไป 2 · เออัว 1 · นิวอา 1', subEn: 'Non-partisan · Tongatapu 10 · Vava’u 3 · Ha’apai 2 · ‘Eua 1 · Niuas 1' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/to.js', dataSrc: y => 'world/data/to-' + y + '.js',
    candSrc: y => 'world/data/to-' + y + '-cand.js'  // ผู้สมัครรายเขต 17 เขต โหลดตอนกดกางการ์ดเขต
  },
  nr: {
    id: 'nr', worldId: '520', iso2: 'nr', asia: false, flag: '../stats/flags/nr.svg',
    nameTh: 'นาอูรู', shortTh: 'นาอูรู', nameEn: 'Nauru', shortEn: 'NR',
    regionUnitTh: 'เขตเลือกตั้ง', regionUnitEn: 'Constituencies',
    badgeTh: 'สภา 2025 · 19 ที่นั่ง', badgeEn: 'Parl. 2025 · 19 seats',
    headlineTh: '8 เขตเลือกตั้ง (Dowdall) · ปธน. เดวิด อะเดอัง นำอูเบนิเด · ส.ส. เดิม 16 · หน้าใหม่ 3',
    headlineEn: '8 constituencies (Dowdall) · Pres. Adeang topped Ubenide · 16 incumbents · 3 newcomers',
    accent: '#EAB308', bbox: [6176, 1908, 6180, 1913], labelOffset: [22, 0],
    years: [
      { id: '2025', label: '2025', dateTh: '11 ต.ค. 2025 · รัฐสภา 19 ที่นั่ง', dateEn: '11 Oct 2025 · Parliament (19 seats)', subTh: 'ระบบ Dowdall ไร้พรรค · เดิม 16 (ปธน. อะเดอัง) · หน้าใหม่ 3', subEn: 'Non-partisan Dowdall · 16 incumbents · 3 newcomers' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/nr.js', dataSrc: y => 'world/data/nr-' + y + '.js',
    candSrc: y => 'world/data/nr-' + y + '-cand.js'  // ผู้สมัครทุกคนรายเขต 8 เขต โหลดตอนกดกางการ์ดเขต
  },
  fm: {
    id: 'fm', worldId: '583', iso2: 'fm', asia: false, flag: '../stats/flags/fm.svg',
    nameTh: 'ไมโครนีเซีย', shortTh: 'ไมโครนีเซีย', nameEn: 'Micronesia', shortEn: 'FM',
    regionUnitTh: 'รัฐ', regionUnitEn: 'States',
    badgeTh: 'คองเกรส 2023 · 14 ที่นั่ง', badgeEn: 'Congress 2023 · 14 seats',
    headlineTh: '4 รัฐ (ชุก 6 · ปอนเปย์ 4 · แยป 2 · โคสไร 2) · เวสลีย์ ซิมินา นำชุกขึ้น ปธน. · เดิม 12 · ใหม่ 2',
    headlineEn: '4 states (14 seats) · Wesley Simina (Chuuk) elected President · 12 incumbents · 2 newcomers',
    accent: '#EAB308', bbox: [3550, 941, 5902, 1772], labelOffset: [24, 0],
    years: [
      { id: '2023', label: '2023', dateTh: '7 มี.ค. 2023 · สภาคองเกรส 14 ที่นั่ง', dateEn: '7 Mar 2023 · Congress (14 seats)', subTh: 'ระบบอิสระไร้พรรค · เดิม 12 (ปธน. ซิมินา) · หน้าใหม่ 2', subEn: 'Non-partisan · 12 incumbents · 2 newcomers' }
    ],
    defaultYear: '2023', geoSrc: 'world/geo/fm.js', dataSrc: y => 'world/data/fm-' + y + '.js',
    candSrc: y => 'world/data/fm-' + y + '-cand.js'  // ผู้สมัครทุกคน 14 เขตเลือกตั้ง ใน 4 รัฐ (29 ผู้สมัคร · 14 ส.ส.) โหลดตอนกดกางการ์ดเขต
  },
  tv: {
    id: 'tv', worldId: '798', iso2: 'tv', asia: false, flag: '../stats/flags/tv.svg',
    nameTh: 'ตูวาลู', shortTh: 'ตูวาลู', nameEn: 'Tuvalu', shortEn: 'TV',
    regionUnitTh: 'เกาะ/อะทอลล์', regionUnitEn: 'Islands',
    badgeTh: 'สภา 2024 · 16 ที่นั่ง', badgeEn: 'GE 2024 · 16 seats',
    headlineTh: '8 เกาะ (เกาะละ 2 ที่นั่ง) · เฟเลติ เตโอ (นีอูเตา) ขึ้นนายกฯ เอกฉันท์ · เดิม 10 · หน้าใหม่ 6',
    headlineEn: '8 islands (2 seats each) · Feleti Teo (Niutao) elected PM · 10 incumbents · 6 newcomers',
    accent: '#EAB308', bbox: [6976, 2352, 7340, 2826], labelOffset: [24, 0],
    years: [
      { id: '2024', label: '2024', dateTh: '26 ม.ค. 2024 · รัฐสภา 16 ที่นั่ง', dateEn: '26 Jan 2024 · Parliament (16 seats)', subTh: 'ระบบ Block Vote ไร้พรรค · เดิม 10 · หน้าใหม่ 6 (นายกฯ เตโอ)', subEn: 'Non-partisan · 10 incumbents · 6 newcomers' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/tv.js', dataSrc: y => 'world/data/tv-' + y + '.js',
    candSrc: y => 'world/data/tv-' + y + '-cand.js'  // ผู้สมัครทุกคนรายเกาะ 8 เกาะ โหลดตอนกดกางการ์ดเขต
  },
  cy: {
    id: 'cy', worldId: '196', iso2: 'cy', asia: true, flag: '../stats/flags/cy.svg',
    nameTh: 'ไซปรัส', shortTh: 'ไซปรัส', nameEn: 'Cyprus', shortEn: 'CY',
    regionUnitTh: 'เขต', regionUnitEn: 'Districts',
    badgeTh: 'สภา 2026 · 56 ที่นั่ง', badgeEn: 'Parl. 2026 · 56 seats',
    headlineTh: '6 เขต · DISY 17 (27.1%) · AKEL 15 (23.9%) · ELAM 8 · DIKO 8 · ALMA 4 · ADK 4',
    headlineEn: '6 districts · DISY 17 · AKEL 15 · ELAM 8 · DIKO 8 · ALMA 4 · ADK 4',
    accent: '#1D4ED8', bbox: [-5753, -1526, -5547, -1410], labelOffset: [20, 0],
    years: [
      { id: '2026', label: '2026', dateTh: '24 พ.ค. 2026 · สภาผู้แทนฯ 56 ที่นั่ง', dateEn: '24 May 2026 · House of Reps (56 seats)', subTh: 'DISY 17 · AKEL 15 · ELAM 8 · DIKO 8 · ALMA 4 · ADK 4', subEn: 'DISY 17 · AKEL 15 · ELAM 8 · DIKO 8 · ALMA 4 · ADK 4' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/cy.js', dataSrc: y => 'world/data/cy-' + y + '.js',
    candSrc: y => 'world/data/cy-' + y + '-cand.js'  // คะแนนพรรคและที่นั่งรายเขต 6 เขตเลือกตั้ง (56 ที่นั่ง) โหลดตอนกดกางการ์ดเขต
  },
  am: {
    id: 'am', worldId: '051', iso2: 'am', asia: true, flag: '../stats/flags/am.svg',
    nameTh: 'อาร์เมเนีย', shortTh: 'อาร์เมเนีย', nameEn: 'Armenia', shortEn: 'AM',
    regionUnitTh: 'แคว้น/เมืองหลวง', regionUnitEn: 'Marzes/Yerevan',
    badgeTh: 'สภา 2026 · 105 ที่นั่ง', badgeEn: 'Parl. 2026 · 105 seats',
    headlineTh: '11 แคว้น · Civil Contract (ปาชินยัน) 49.8% (64 ที่นั่ง) นำทุกแคว้น vs Strong Armenia 23.3% (29)',
    headlineEn: '11 regions · Civil Contract 49.8% (64 seats) led all regions vs Strong Armenia 23.3% (29)',
    accent: '#2563EB', bbox: [-4761, -2160, -4480, -1877], labelOffset: [20, 0],
    years: [
      { id: '2026', label: '2026', dateTh: '7 มิ.ย. 2026 · รัฐสภา 105 ที่นั่ง', dateEn: '7 Jun 2026 · National Assembly (105 seats)', subTh: 'Civil Contract 64 · Strong Armenia 29 · Armenia Alliance 12', subEn: 'Civil Contract 64 · Strong Armenia 29 · Armenia Alliance 12' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/am.js', dataSrc: y => 'world/data/am-' + y + '.js',
    candSrc: y => 'world/data/am-' + y + '-cand.js'  // คะแนนจริงรายแคว้น 11 แคว้น (CEC อาร์เมเนีย · 105 ที่นั่ง) โหลดตอนกดกางการ์ดเขต
  },
  rs: {
    id: 'rs', worldId: '688', iso2: 'rs', asia: false, flag: '../stats/flags/rs.svg',
    nameTh: 'เซอร์เบีย', shortTh: 'เซอร์เบีย', nameEn: 'Serbia', shortEn: 'RS',
    regionUnitTh: 'ภูมิภาคสถิติ', regionUnitEn: 'Statistical Regions',
    badgeTh: 'สภา 2026 · 250 ที่นั่ง', badgeEn: 'Parl. 2026 · 250 seats',
    headlineTh: '4 ภูมิภาค · Student List พลิกชนะถล่มทลาย 53.7% (140 ที่นั่ง) โค่น United Serbia (103)',
    headlineEn: '4 regions · Student List won 53.7% (140 seats) majority over United Serbia (103)',
    accent: '#E11D48', bbox: [-6943, -2761, -6574, -2271], labelOffset: [18, 0],
    years: [
      { id: '2026', label: '2026', dateTh: '25 ต.ค. 2026 · รัฐสภา 250 ที่นั่ง', dateEn: '25 Oct 2026 · National Assembly (250 seats)', subTh: 'Student List 140 · United Serbia 103 · ชนกลุ่มน้อย 7', subEn: 'Student List 140 · United Serbia 103 · Minorities 7' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/rs.js', dataSrc: y => 'world/data/rs-' + y + '.js', candSrc: y => 'world/data/rs-' + y + '-cand.js'
  },
  mt: {
    id: 'mt', worldId: '470', iso2: 'mt', asia: false, flag: '../stats/flags/mt.svg',
    nameTh: 'มอลตา', shortTh: 'มอลตา', nameEn: 'Malta', shortEn: 'MT',
    regionUnitTh: 'เขตเลือกตั้ง', regionUnitEn: 'Electoral Districts',
    badgeTh: 'สภา 2026 · 79 ที่นั่ง', badgeEn: 'GE 2026 · 79 seats',
    headlineTh: '13 เขต · Labour (อาเบลา) 51.8% (42 ที่นั่ง) ชนะสมัย 4 vs PN 44.7% (37 · พลิกคว้าโกโซ)',
    headlineEn: '13 districts · Labour 51.8% (42 seats) won 4th term vs PN 44.7% (37, flipped Gozo)',
    accent: '#DC2626', bbox: [-7355, -1568, -7320, -1538], labelOffset: [20, 0],
    years: [
      { id: '2026', label: '2026', dateTh: '30 พ.ค. 2026 · สภาผู้แทนฯ 79 ที่นั่ง', dateEn: '30 May 2026 · House of Reps (79 seats)', subTh: 'Labour (PL) 42 · Nationalist (PN) 37', subEn: 'Labour (PL) 42 · Nationalist (PN) 37' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/mt.js', dataSrc: y => 'world/data/mt-' + y + '.js',
    candSrc: y => 'world/data/mt-' + y + '-cand.js'  // คะแนนอันดับแรก 13 เขตเลือกตั้ง STV (67 ที่นั่งเขต) โหลดตอนกดกางการ์ดเขต
  },
  pw: {
    id: 'pw', worldId: '585', iso2: 'pw', asia: false, flag: '../stats/flags/pw.svg',
    nameTh: 'ปาเลา', shortTh: 'ปาเลา', nameEn: 'Palau', shortEn: 'PW',
    regionUnitTh: 'รัฐ', regionUnitEn: 'States',
    badgeTh: 'สภา 2024 · 16 ที่นั่ง', badgeEn: 'GE 2024 · 16 seats',
    headlineTh: '16 รัฐ (รัฐละ 1 ที่นั่งอิสระไร้พรรค) · ปธน. วิปส์ จูเนียร์ ชนะสมัย 2 (57.7%)',
    headlineEn: '16 states (1 non-partisan delegate each) · Pres. Whipps Jr. re-elected (57.7%)',
    accent: '#0284C7', bbox: [3005, 1144, 3324, 1598], labelOffset: [22, 0],
    years: [
      { id: '2024', label: '2024', dateTh: '5 พ.ย. 2024 · สภาผู้แทนฯ 16 รัฐ', dateEn: '5 Nov 2024 · House of Delegates (16 states)', subTh: 'ระบบอิสระไร้พรรค 16 รัฐ · ปธน. วิปส์ 57.7%', subEn: 'Non-partisan 16 states · Pres. Whipps 57.7%' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/pw.js', dataSrc: y => 'world/data/pw-' + y + '.js',
    candSrc: y => 'world/data/pw-' + y + '-cand.js'  // ผู้สมัครสภาผู้แทนฯ 16 รัฐ (45 ผู้สมัคร · 16 ส.ส.) โหลดตอนกดกางการ์ดเขต
  },
  kn: {
    id: 'kn', worldId: '659', iso2: 'kn', asia: false, flag: '../stats/flags/kn.svg',
    nameTh: 'เซนต์คิตส์และเนวิส', shortTh: 'เซนต์คิตส์ฯ', nameEn: 'Saint Kitts and Nevis', shortEn: 'KN',
    regionUnitTh: 'เขตเลือกตั้ง', regionUnitEn: 'Constituencies',
    badgeTh: 'สภา 2022 · 11 เขต', badgeEn: 'GE 2022 · 11 seats',
    headlineTh: '9 เขต (11 ที่นั่งเลือกตั้ง) · SKNLP (ดรูว์) 6 · CCM กวาดเนวิส 3 · PAM 1 · PLP 1',
    headlineEn: '9 zones (11 elected seats) · SKNLP 6 · CCM swept Nevis 3 · PAM 1 · PLP 1',
    accent: '#DC2626', bbox: [-14181, 296, -14153, 326], labelOffset: [22, 0],
    years: [
      { id: '2022', label: '2022', dateTh: '5 ส.ค. 2022 · สภาแห่งชาติ 11 เขตเลือกตั้ง', dateEn: '5 Aug 2022 · National Assembly (11 elected)', subTh: 'SKNLP 6 · CCM 3 · PAM 1 · PLP 1', subEn: 'SKNLP 6 · CCM 3 · PAM 1 · PLP 1' }
    ],
    defaultYear: '2022', geoSrc: 'world/geo/kn.js', dataSrc: y => 'world/data/kn-' + y + '.js', candSrc: y => 'world/data/kn-' + y + '-cand.js'
  },
  kg: {
    id: 'kg', worldId: '417', iso2: 'kg', asia: true, flag: '../stats/flags/kg.svg',
    nameTh: 'คีร์กีซสถาน', shortTh: 'คีร์กีซสถาน', nameEn: 'Kyrgyzstan', shortEn: 'KG',
    regionUnitTh: 'ภูมิภาคเลือกตั้ง', regionUnitEn: 'Electoral Regions',
    badgeTh: 'สภา 2025 · 90 ที่นั่ง', badgeEn: 'Parl. 2025 · 90 seats',
    headlineTh: '6 ภูมิภาค (30 เขต SNTV) · ส.ส. อิสระ 87 · Yntymak 3',
    headlineEn: '6 regions (30 SNTV districts) · Independents 87 · Yntymak 3',
    accent: '#0284C7', bbox: [-2475, -2396, -1504, -1914], labelOffset: [20, 0],
    years: [
      { id: '2025', label: '2025', dateTh: '30 พ.ย. 2025 · สภาสูงสุด 90 ที่นั่ง', dateEn: '30 Nov 2025 · Supreme Council (90 seats)', subTh: 'ระบบใหม่ SNTV 30 เขต · อิสระ 87 · Yntymak 3', subEn: 'New 30-district SNTV · Ind. 87 · Yntymak 3' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/kg.js', dataSrc: y => 'world/data/kg-' + y + '.js', candSrc: y => 'world/data/kg-' + y + '-cand.js'
  },
  mh: {
    id: 'mh', worldId: '584', iso2: 'mh', asia: false, flag: '../stats/flags/mh.svg',
    nameTh: 'หมู่เกาะมาร์แชลล์', shortTh: 'มาร์แชลล์', nameEn: 'Marshall Islands', shortEn: 'MH',
    regionUnitTh: 'อะทอลล์', regionUnitEn: 'Atolls',
    badgeTh: 'สภา 2023 · 33 ที่นั่ง', badgeEn: 'GE 2023 · 33 seats',
    headlineTh: '24 อะทอลล์ (33 ที่นั่งอิสระไร้พรรค · มาจูโร 5 · ควาจาเลน 3) · สภาเลือก ฮิลดา ไฮเน เป็น ปธน.',
    headlineEn: '24 atolls (33 non-partisan seats · Majuro 5, Kwajalein 3) · Parliament elected Hilda Heine President',
    accent: '#0284C7', bbox: [5647, 553, 6642, 1458], labelOffset: [22, 0],
    years: [
      { id: '2023', label: '2023', dateTh: '20 พ.ย. 2023 · รัฐสภา 33 ที่นั่ง', dateEn: '20 Nov 2023 · Nitijeḷā (33 seats)', subTh: 'ระบบอิสระไร้พรรค 24 อะทอลล์ · ปธน. ฮิลดา ไฮเน', subEn: 'Non-partisan 24 atolls · Pres. Hilda Heine' }
    ],
    defaultYear: '2023', geoSrc: 'world/geo/mh.js', dataSrc: y => 'world/data/mh-' + y + '.js',
    candSrc: y => 'world/data/mh-' + y + '-cand.js'  // ผู้สมัครทุกคน 24 อะทอลล์ (117 ผู้สมัคร · 33 ส.ส.) โหลดตอนกดกางการ์ดเขต
  },
  ki: {
    id: 'ki', worldId: '296', iso2: 'ki', asia: false, flag: '../stats/flags/ki.svg',
    nameTh: 'คิริบาส', shortTh: 'คิริบาส', nameEn: 'Kiribati', shortEn: 'KI',
    regionUnitTh: 'หมู่เกาะ', regionUnitEn: 'Island Groups',
    badgeTh: 'สภา 2024 · 44 ที่นั่ง', badgeEn: 'Parl. 2024 · 44 seats',
    headlineTh: '3 หมู่เกาะ (23 เขต · กิลเบิร์ต 38 · ไลน์ 6 รวมแคนตัน/ฟีนิกซ์) · ขั้ว TKP ปธน. มาอามู ครองเสียงข้างมาก',
    headlineEn: '3 island groups (23 districts · Gilbert 38, Line 6 incl. Kanton/Phoenix) · TKP bloc majority',
    accent: '#0284C7', bbox: [6407, 1447, 9976, 2885], labelOffset: [22, 0],
    years: [
      { id: '2024', label: '2024', dateTh: '14–19 ส.ค. 2024 · รัฐสภา 44 ที่นั่งเลือกตั้ง', dateEn: '14–19 Aug 2024 · House of Assembly (44 elected)', subTh: 'กิลเบิร์ต 38 · ไลน์ 6 (รวมฟีนิกซ์) · ขั้วรัฐบาล TKP', subEn: 'Gilbert 38 · Line 6 (incl. Phoenix) · TKP majority' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/ki.js', dataSrc: y => 'world/data/ki-' + y + '.js',
    candSrc: y => 'world/data/ki-' + y + '-cand.js'  // ผู้สมัครทุกคน 23 เขตเกาะ (44 ส.ส. · รวม 3 เขตไร้คู่แข่ง) โหลดตอนกดกางการ์ดเขต
  },
  bz: {
    id: 'bz', worldId: '084', iso2: 'bz', asia: false, flag: '../stats/flags/bz.svg',
    nameTh: 'เบลีซ', shortTh: 'เบลีซ', nameEn: 'Belize', shortEn: 'BZ',
    regionUnitTh: 'เขตปกครอง', regionUnitEn: 'Districts',
    badgeTh: 'สภา 2025 · 31 ที่นั่ง', badgeEn: 'GE 2025 · 31 seats',
    headlineTh: '6 เขต · PUP (บริเซนโญ) ชนะถล่มทลาย 26/31 ที่นั่ง (67.9%) นำครบทุกเขต vs UDP 5 ที่นั่ง',
    headlineEn: '6 districts · PUP (Briceño) won 26/31 landslide (67.9%), leading all 6 districts vs UDP 5',
    accent: '#2563EB', bbox: [-16517, 196, -16387, 438], labelOffset: [20, 0],
    years: [
      { id: '2025', label: '2025', dateTh: '12 มี.ค. 2025 · สภาผู้แทนฯ 31 ที่นั่ง', dateEn: '12 Mar 2025 · House of Reps (31 seats)', subTh: 'PUP 26 (67.9%) · UDP 5 (2 ปีก)', subEn: 'PUP 26 (67.9%) · UDP 5 (2 factions)' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/bz.js', dataSrc: y => 'world/data/bz-' + y + '.js',
    candSrc: y => 'world/data/bz-' + y + '-cand.js'  // ผู้สมัครทุกคน 31 เขต FPTP ผลทางการ EBC (90 ผู้สมัคร · รวม 2 เขตไร้คู่แข่ง) โหลดตอนกดกางการ์ดเขต
  },
  dm: {
    id: 'dm', worldId: '212', iso2: 'dm', asia: false, flag: '../stats/flags/dm.svg',
    nameTh: 'ดอมินีกา', shortTh: 'ดอมินีกา', nameEn: 'Dominica', shortEn: 'DM',
    regionUnitTh: 'แพริช', regionUnitEn: 'Parishes',
    badgeTh: 'สภา 2026 · 21 เขต', badgeEn: 'GE 2026 · 21 seats',
    headlineTh: '9 แพริช · DLP (สเกอร์ริต) ชนะ 16/21 ที่นั่ง (58.2%) vs UWP 4 · อิสระ 1 (มาโอต์)',
    headlineEn: '9 parishes · DLP (Skerrit) won 16/21 elected seats (58.2%) vs UWP 4 · Ind. 1',
    accent: '#DC2626', bbox: [-14059, 461, -14037, 500], labelOffset: [22, 0],
    years: [
      { id: '2026', label: '2026', dateTh: '16 ธ.ค. 2026 · สภาผู้แทนฯ 21 ที่นั่งเลือกตั้ง', dateEn: '16 Dec 2026 · House of Assembly (21 elected)', subTh: 'DLP 16 · UWP 4 · อิสระ 1', subEn: 'DLP 16 · UWP 4 · Ind. 1' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/dm.js', dataSrc: y => 'world/data/dm-' + y + '.js',
    candSrc: y => 'world/data/dm-' + y + '-cand.js'  // ผู้สมัครทุกคน 21 เขต FPTP ผลทางการ Electoral Office (44 ผู้สมัคร + 1 ไร้คู่แข่ง) โหลดตอนกดกางการ์ดเขต
  },
  bs: {
    id: 'bs', worldId: '044', iso2: 'bs', asia: false, flag: '../stats/flags/bs.svg',
    nameTh: 'บาฮามาส', shortTh: 'บาฮามาส', nameEn: 'Bahamas', shortEn: 'BS',
    regionUnitTh: 'หมู่เกาะ', regionUnitEn: 'Island Groups',
    badgeTh: 'สภา 2026 · 41 ที่นั่ง', badgeEn: 'GE 2026 · 41 seats',
    headlineTh: '10 หมู่เกาะ · PLP (ฟิลิป เดวิส) ชนะถล่มทลาย 33/41 ที่นั่ง (51.2%) vs FNM 8 ที่นั่ง',
    headlineEn: '10 island groups · PLP (Philip Davis) won 33/41 landslide (51.2%) vs FNM 8',
    accent: '#EAB308', bbox: [-15734, -646, -15054, -31], labelOffset: [22, 0],
    years: [
      { id: '2026', label: '2026', dateTh: '12 พ.ค. 2026 · สภาผู้แทนฯ 41 ที่นั่ง', dateEn: '12 May 2026 · House of Assembly (41 seats)', subTh: 'PLP 33 (51.2%) · FNM 8 (35.3%)', subEn: 'PLP 33 (51.2%) · FNM 8 (35.3%)' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/bs.js', dataSrc: y => 'world/data/bs-' + y + '.js', candSrc: y => 'world/data/bs-' + y + '-cand.js'
  },
  zm: {
    id: 'zm', worldId: '894', iso2: 'zm', asia: false, flag: '../stats/flags/zm.svg',
    nameTh: 'แซมเบีย', shortTh: 'แซมเบีย', nameEn: 'Zambia', shortEn: 'ZM',
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    badgeTh: 'ปธน. 2026 · 10 จังหวัด', badgeEn: 'Pres. 2026 · 10 provinces',
    headlineTh: 'ฮิชิเลมา (UPND) ชนะสมัย 2 รอบเดียว 60.6% (3.01 ล้านเสียง) vs มุนดูบิเล (NRPUP) 37.7%',
    headlineEn: 'Hichilema (UPND) won 2nd term in 1st round 60.6% vs Mundubile (NRPUP) 37.7%',
    accent: '#DC2626', bbox: [-6663, 2599, -5625, 3493], labelOffset: [20, 0],
    years: [
      { id: '2026', label: '2026', dateTh: '13 ส.ค. 2026 · ปธน. 10 จังหวัด', dateEn: '13 Aug 2026 · Pres. (10 provinces)', subTh: 'ฮิชิเลมา (UPND) 60.6% · มุนดูบิเล (NRPUP) 37.7%', subEn: 'Hichilema (UPND) 60.6% · Mundubile (NRPUP) 37.7%' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/zm.js', dataSrc: y => 'world/data/zm-' + y + '.js', candSrc: y => 'world/data/zm-' + y + '-cand.js'
  },
  gm: {
    id: 'gm', worldId: '270', iso2: 'gm', asia: false, flag: '../stats/flags/gm.svg',
    nameTh: 'แกมเบีย', shortTh: 'แกมเบีย', nameEn: 'The Gambia', shortEn: 'GM',
    regionUnitTh: 'เขตบริหาร', regionUnitEn: 'Admin. Areas',
    badgeTh: 'ปธน. 2026 · 7 เขตบริหาร', badgeEn: 'Pres. 2026 · 7 areas',
    headlineTh: 'บาร์โรว์ (NPP) ชนะสมัย 3 ด้วย 39.3% เฉือนดาร์โบ (UDP) 34.5% · เบนซูดา 13.2% · กิบบา 11.4%',
    headlineEn: 'Barrow (NPP) won 3rd term with 39.3% over Darboe (UDP) 34.5% · Bensouda 13.2%',
    accent: '#1E40AF', bbox: [-10101, 627, -9834, 698], labelOffset: [20, 0],
    years: [
      { id: '2026', label: '2026', dateTh: '5 ธ.ค. 2026 · ปธน. 7 เขตบริหาร', dateEn: '5 Dec 2026 · Pres. (7 areas)', subTh: 'บาร์โรว์ 39.3% · ดาร์โบ 34.5% · เบนซูดา 13.2% · กิบบา 11.4%', subEn: 'Barrow 39.3% · Darboe 34.5% · Bensouda 13.2% · Gibba 11.4%' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/gm.js', dataSrc: y => 'world/data/gm-' + y + '.js', candSrc: y => 'world/data/gm-' + y + '-cand.js'
  },
  ma: {
    id: 'ma', worldId: '504', iso2: 'ma', asia: false, flag: '../stats/flags/ma.svg',
    nameTh: 'โมร็อกโก', shortTh: 'โมร็อกโก', nameEn: 'Morocco', shortEn: 'MA',
    regionUnitTh: 'แคว้น', regionUnitEn: 'Regions',
    badgeTh: 'สภา 2026 · 395 ที่นั่ง', badgeEn: 'Parl. 2026 · 395 seats',
    headlineTh: '12 แคว้น · PAM 97 (นายกฯ หญิงคนแรก เอล มันซูรี) · RNI 66 · PI 65 · PJD 54',
    headlineEn: '12 regions · PAM 97 (first female PM El Mansouri) · RNI 66 · PI 65 · PJD 54',
    accent: '#1D4ED8', bbox: [-10127, -1550, -8700, -18], labelOffset: [20, 0],
    years: [
      { id: '2026', label: '2026', dateTh: '23 ก.ย. 2026 · สภาผู้แทนฯ 395 ที่นั่ง', dateEn: '23 Sep 2026 · House of Reps (395 seats)', subTh: 'PAM 97 · RNI 66 · PI 65 · PJD 54 · MP 29', subEn: 'PAM 97 · RNI 66 · PI 65 · PJD 54 · MP 29' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/ma.js', dataSrc: y => 'world/data/ma-' + y + '.js',
    candSrc: y => 'world/data/ma-' + y + '-cand.js'  // สัดส่วนพรรคและที่นั่ง 12 แคว้น (395 ที่นั่ง) โหลดตอนกดกางการ์ดเขต
  },
  pg: {
    id: 'pg', worldId: '598', iso2: 'pg', asia: false, flag: '../stats/flags/pg.svg',
    nameTh: 'ปาปัวนิวกินี', shortTh: 'ปาปัวนิวกินี', nameEn: 'Papua New Guinea', shortEn: 'PG',
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    badgeTh: 'สภา 2022 · 118 ที่นั่ง', badgeEn: 'GE 2022 · 118 seats',
    headlineTh: '22 จังหวัด · Pangu Pati (มาราเป) 41 ที่นั่ง นำตั้งรัฐบาลผสม vs PNC 16 · URP 13',
    headlineEn: '22 provinces · Pangu Pati (Marape) 41 seats led coalition vs PNC 16 · URP 13',
    accent: '#16A34A', bbox: [3866, 1980, 5517, 2904], labelOffset: [20, 0],
    years: [
      { id: '2022', label: '2022', dateTh: 'ก.ค. 2022 · รัฐสภา 118 ที่นั่ง', dateEn: 'Jul 2022 · Parliament (118 seats)', subTh: 'Pangu 41 · PNC 16 · URP 13 · อิสระ 8', subEn: 'Pangu 41 · PNC 16 · URP 13 · Ind. 8' }
    ],
    defaultYear: '2022', geoSrc: 'world/geo/pg.js', dataSrc: y => 'world/data/pg-' + y + '.js', candSrc: y => 'world/data/pg-' + y + '-cand.js'
  },
  mk: {
    id: 'mk', worldId: '807', iso2: 'mk', asia: false, flag: '../stats/flags/mk.svg',
    nameTh: 'มาซิโดเนียเหนือ', shortTh: 'มาซิโดเนียเหนือ', nameEn: 'North Macedonia', shortEn: 'MK',
    regionUnitTh: 'เขตเลือกตั้ง', regionUnitEn: 'Electoral Units',
    badgeTh: 'สภา 2024 · 120 ที่นั่ง', badgeEn: 'Parl. 2024 · 120 seats',
    headlineTh: '6 เขต · VMRO-DPMNE ชนะถล่มทลาย 58/120 ที่นั่ง (44.6%) vs SDSM 18 · EF 18 · VLEN 14',
    headlineEn: '6 units · VMRO-DPMNE won 58/120 landslide (44.6%) vs SDSM 18 · EF 18 · VLEN 14',
    accent: '#DC2626', bbox: [-6800, -2288, -6571, -2108], labelOffset: [20, 0],
    years: [
      { id: '2024', label: '2024', dateTh: '8–22 พ.ค. 2024 · รัฐสภา 120 ที่นั่ง', dateEn: '8–22 May 2024 · Assembly (120 seats)', subTh: 'VMRO 58 · SDSM 18 · EF 18 · VLEN 14 · Levica 6 · ZNAM 6', subEn: 'VMRO 58 · SDSM 18 · EF 18 · VLEN 14 · Levica 6 · ZNAM 6' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/mk.js', dataSrc: y => 'world/data/mk-' + y + '.js',
    candSrc: y => 'world/data/mk-' + y + '-cand.js'  // คะแนนพรรคและที่นั่งรายเขต 6 เขตเลือกตั้ง (120 ที่นั่ง) โหลดตอนกดกางการ์ดเขต
  },
  bi: {
    id: 'bi', worldId: '108', iso2: 'bi', asia: false, flag: '../stats/flags/bi.svg',
    nameTh: 'บุรุนดี', shortTh: 'บุรุนดี', nameEn: 'Burundi', shortEn: 'BI',
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    badgeTh: 'สภา 2025 · 100 ที่นั่ง', badgeEn: 'Parl. 2025 · 100 seats',
    headlineTh: '5 จังหวัดใหม่ · พรรครัฐบาล CNDD-FDD กวาดเรียบ 100/100 ที่นั่งเลือกตั้ง (96.5%)',
    headlineEn: '5 reformed provinces · Ruling CNDD-FDD swept all 100/100 elected seats (96.5%)',
    accent: '#DC2626', bbox: [-6042, 2069, -5878, 2260], labelOffset: [20, 0],
    years: [
      { id: '2025', label: '2025', dateTh: '5 มิ.ย. 2025 · สมัชชาแห่งชาติ 100 ที่นั่งเลือกตั้ง', dateEn: '5 Jun 2025 · National Assembly (100 elected)', subTh: 'CNDD-FDD กวาด 100/100 (96.5% · ฝ่ายค้านไม่ผ่านเกณฑ์ 2%)', subEn: 'CNDD-FDD swept 100/100 (96.5% · opposition below 2%)' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/bi.js', dataSrc: y => 'world/data/bi-' + y + '.js', candSrc: y => 'world/data/bi-' + y + '-cand.js'
  },
  sl: {
    id: 'sl', worldId: '694', iso2: 'sl', asia: false, flag: '../stats/flags/sl.svg',
    nameTh: 'เซียร์ราลีโอน', shortTh: 'เซียร์ราลีโอน', nameEn: 'Sierra Leone', shortEn: 'SL',
    regionUnitTh: 'ภูมิภาค', regionUnitEn: 'Provinces',
    badgeTh: 'ปธน. 2023 · 4 ภูมิภาค', badgeEn: 'Pres. 2023 · 4 provinces',
    headlineTh: 'บีโอ (SLPP) 56.2% (ใต้–ตะวันออก) vs คามารา (APC) 41.2% (เหนือ–ฟรีทาวน์) รวม 16 เขต',
    headlineEn: 'Bio (SLPP) 56.2% (South–East) vs Kamara (APC) 41.2% (North–Freetown) across 16 districts',
    accent: '#16A34A', bbox: [-9791, 973, -9522, 1249], labelOffset: [20, 0],
    years: [
      { id: '2023', label: '2023', dateTh: '24 มิ.ย. 2023 · ปธน. 4 ภูมิภาค (16 เขต)', dateEn: '24 Jun 2023 · Pres. (4 provinces)', subTh: 'บีโอ (SLPP) 56.2% · คามารา (APC) 41.2%', subEn: 'Bio (SLPP) 56.2% · Kamara (APC) 41.2%' }
    ],
    defaultYear: '2023', geoSrc: 'world/geo/sl.js', dataSrc: y => 'world/data/sl-' + y + '.js', candSrc: y => 'world/data/sl-' + y + '-cand.js'
  },
  rw: {
    id: 'rw', worldId: '646', iso2: 'rw', asia: false, flag: '../stats/flags/rw.svg',
    nameTh: 'รวันดา', shortTh: 'รวันดา', nameEn: 'Rwanda', shortEn: 'RW',
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    badgeTh: 'ปธน. 2024 · 5 จังหวัด', badgeEn: 'Pres. 2024 · 5 provinces',
    headlineTh: 'พอล คากาเม (RPF) ชนะสมัย 4 ด้วย 99.18% (เกิน 98.5% ทุกจังหวัด · ใช้สิทธิ 98.2%)',
    headlineEn: 'Paul Kagame (RPF) won 4th term with 99.18% (>98.5% in all 5 provinces)',
    accent: '#1D4ED8', bbox: [-6055, 1957, -5874, 2116], labelOffset: [20, 0],
    years: [
      { id: '2024', label: '2024', dateTh: '15 ก.ค. 2024 · ปธน. 5 จังหวัด', dateEn: '15 Jul 2024 · Pres. (5 provinces)', subTh: 'คากาเม (RPF) 99.18% · ฮาบิเนซา 0.50% · อึมปายิมานา 0.32%', subEn: 'Kagame (RPF) 99.18% · Habineza 0.50% · Mpayimana 0.32%' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/rw.js', dataSrc: y => 'world/data/rw-' + y + '.js', candSrc: y => 'world/data/rw-' + y + '-cand.js'
  },
  dj: {
    id: 'dj', worldId: '262', iso2: 'dj', asia: false, flag: '../stats/flags/dj.svg',
    nameTh: 'จิบูตี', shortTh: 'จิบูตี', nameEn: 'Djibouti', shortEn: 'DJ',
    regionUnitTh: 'แคว้น', regionUnitEn: 'Regions',
    badgeTh: 'สภา 2023 · 65 ที่นั่ง', badgeEn: 'Parl. 2023 · 65 seats',
    headlineTh: '6 แคว้น · แนวร่วมรัฐบาล UMP 58 ที่นั่ง (กวาด 5 แคว้นนอกเมืองหลวง) vs UDJ 7 ที่นั่งในกรุงจิบูตี',
    headlineEn: '6 regions · Ruling UMP won 58/65 seats vs UDJ 7 seats in Djibouti City',
    accent: '#16A34A', bbox: [-4913, 729, -4765, 890], labelOffset: [20, 0],
    years: [
      { id: '2023', label: '2023', dateTh: '24 ก.พ. 2023 · สมัชชาแห่งชาติ 65 ที่นั่ง', dateEn: '24 Feb 2023 · National Assembly (65 seats)', subTh: 'UMP 58 · UDJ 7 (กรุงจิบูตี)', subEn: 'UMP 58 · UDJ 7 (Djibouti City)' }
    ],
    defaultYear: '2023', geoSrc: 'world/geo/dj.js', dataSrc: y => 'world/data/dj-' + y + '.js', candSrc: y => 'world/data/dj-' + y + '-cand.js'
  },
  sm: {
    id: 'sm', worldId: '674', iso2: 'sm', asia: false, flag: '../stats/flags/sm.svg',
    nameTh: 'ซานมารีโน', shortTh: 'ซานมารีโน', nameEn: 'San Marino', shortEn: 'SM',
    regionUnitTh: 'ปราสาท/เทศบาล', regionUnitEn: 'Castelli',
    badgeTh: 'สภาทั่วไป 2024 · 60 ที่นั่ง', badgeEn: 'General 2024 · 60 seats',
    headlineTh: '9 ปราสาท · แนวร่วม DEL (PDCS–AR) 26 ที่นั่งนำ 8 ปราสาท vs LPSD 18 ที่นั่งพลิกฟาเอตาโน 2 คะแนน',
    headlineEn: '9 Castelli · DEL (PDCS–AR) 26 seats led 8 Castelli vs LPSD 18 seats flipping Faetano by 2 votes',
    accent: '#2563EB', bbox: [-7512.93, -2484.96, -7502.94, -2472.87], labelOffset: [0, 0],
    years: [
      { id: '2024', label: '2024', dateTh: '9 มิ.ย. 2024 · สภาทั่วไป (60 ที่นั่ง)', dateEn: '9 Jun 2024 · Grand and General Council (60 seats)', subTh: 'DEL 26 · LPSD 18 · RF 8 · DML 5 · RETE 3', subEn: 'DEL 26 · LPSD 18 · RF 8 · DML 5 · RETE 3' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/sm.js', dataSrc: y => 'world/data/sm-' + y + '.js',
    candSrc: y => 'world/data/sm-' + y + '-cand.js'  // คะแนนพรรคและ Turnout 9 ปราสาท/เทศบาล (60 ที่นั่ง) โหลดตอนกดกางการ์ดเขต
  },
  mc: {
    id: 'mc', worldId: '492', iso2: 'mc', asia: false, flag: '../stats/flags/mc.svg',
    nameTh: 'โมนาโก', shortTh: 'โมนาโก', nameEn: 'Monaco', shortEn: 'MC',
    regionUnitTh: 'เขตเลือกตั้ง', regionUnitEn: 'Constituency',
    badgeTh: 'สภา 2023 · 24 ที่นั่ง', badgeEn: 'General 2023 · 24 seats',
    headlineTh: 'เขตเดียวทั้งประเทศ · UNM กวาดครบ 24/24 ที่นั่ง (89.63%) vs NIM 10.37%',
    headlineEn: 'Single national constituency · UNM swept all 24/24 seats (89.63%) vs NIM 10.37%',
    accent: '#E11D48', bbox: [-7955.4, -2455.21, -7952.73, -2452.12], labelOffset: [0, 0],
    years: [
      { id: '2023', label: '2023', dateTh: '5 ก.พ. 2023 · สภาแห่งชาติ (24 ที่นั่ง)', dateEn: '5 Feb 2023 · National Council (24 seats)', subTh: 'UNM 24 (89.63%) · NIM 0 (10.37%)', subEn: 'UNM 24 (89.63%) · NIM 0 (10.37%)' }
    ],
    defaultYear: '2023', geoSrc: 'world/geo/mc.js', dataSrc: y => 'world/data/mc-' + y + '.js',
    candSrc: y => 'world/data/mc-' + y + '-cand.js'  // ผู้สมัครทุกคน 38 คน + คะแนน Panachage จริง (UNM กวาด 24/24 ที่นั่ง) โหลดตอนกดกางการ์ดเขต
  },
  sc: {
    id: 'sc', worldId: '690', iso2: 'sc', asia: false, flag: '../stats/flags/sc.svg',
    nameTh: 'เซเชลส์', shortTh: 'เซเชลส์', nameEn: 'Seychelles', shortEn: 'SC',
    regionUnitTh: 'เขตเลือกตั้ง', regionUnitEn: 'Electoral Areas',
    badgeTh: 'สภา 2025 · 34 ที่นั่ง', badgeEn: 'Assembly 2025 · 34 seats',
    headlineTh: '26 เขต · สหเซเชลส์ (US) พลิกครองเสียงข้างมาก 19 ที่นั่ง (15 เขต+4 PR) vs LDS 15 ที่นั่ง',
    headlineEn: '26 districts · United Seychelles (US) won 19 seats (15+4 PR) over LDS 15 seats',
    accent: '#DC2626', bbox: [-3706.68, 2243.09, -3663.16, 2290.22], labelOffset: [0, 0],
    years: [
      { id: '2025', label: '2025', dateTh: '25–27 ก.ย. 2025 · สภาแห่งชาติ (34 ที่นั่ง)', dateEn: '25–27 Sep 2025 · National Assembly (34 seats)', subTh: 'US 19 (49.14%) · LDS 15 (44.81%)', subEn: 'US 19 (49.14%) · LDS 15 (44.81%)' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/sc.js', dataSrc: y => 'world/data/sc-' + y + '.js',
    candSrc: y => 'world/data/sc-' + y + '-cand.js'  // คะแนนทางการ ECS 26 เขต FPTP (34 ที่นั่งรวม PR) โหลดตอนกดกางการ์ดเขต
  },
  ug: {
    id: 'ug', worldId: '800', iso2: 'ug', asia: false, flag: '../stats/flags/ug.svg',
    nameTh: 'ยูกันดา', shortTh: 'ยูกันดา', nameEn: 'Uganda', shortEn: 'UG',
    regionUnitTh: 'ภูมิภาค', regionUnitEn: 'Regions',
    badgeTh: 'สภาชุดที่ 12 · 499 ส.ส. พื้นที่', badgeEn: '12th Parl. · 499 MPs',
    headlineTh: '4 ภูมิภาค · NRM 358 ที่นั่ง นำครบทุกภาครวมภาคกลาง · อิสระ 62 · NUP 49 (ภาคกลาง 40) · UPC 12',
    headlineEn: '4 regions · NRM 358 seats, ahead in every region incl. Central · Ind. 62 · NUP 49 (40 in Central) · UPC 12',
    accent: '#EAB308', bbox: [-5992, 1489, -5511, 1995], labelOffset: [0, 0],
    years: [
      { id: '2026', label: '2026', dateTh: '15 ม.ค. 2026 · รัฐสภา ชุดที่ 12 (499 ส.ส. พื้นที่)', dateEn: '15 Jan 2026 · 12th Parliament (499 Territorial MPs)', subTh: 'NRM 358 · อิสระ 62 · NUP 49 · UPC 12', subEn: 'NRM 358 · Ind 62 · NUP 49 · UPC 12' },
      { id: '2021', label: '2021', dateTh: '14 ม.ค. 2021 · สภาผู้แทนฯ ชุดที่ 11 (499 ส.ส. พื้นที่)', dateEn: '14 Jan 2021 · 11th Parliament (499 Territorial MPs)', subTh: 'NRM 309 · อิสระ 79 · NUP 57 · FDC 34', subEn: 'NRM 309 · Ind 79 · NUP 57 · FDC 34' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/ug.js', dataSrc: y => 'world/data/ug-' + y + '.js', candSrc: y => 'world/data/ug-' + y + '-cand.js'
  },
  cm: {
    id: 'cm', worldId: '120', iso2: 'cm', asia: false, flag: '../stats/flags/cm.svg',
    nameTh: 'แคเมอรูน', shortTh: 'แคเมอรูน', nameEn: 'Cameroon', shortEn: 'CM',
    regionUnitTh: 'ภูมิภาค', regionUnitEn: 'Regions',
    badgeTh: 'ปธน. 2025 · 10 ภูมิภาค', badgeEn: 'Pres. 2025 · 10 Regions',
    headlineTh: '10 ภูมิภาค · ปอล บิยา (RDPC) 53.66% ชนะ 6 ภาค vs อิสซา จิโรมา (FSNC) 35.19% พลิก 4 ภาค',
    headlineEn: '10 regions · Paul Biya (RDPC) 53.66% won 6 regions vs Issa Tchiroma (FSNC) 35.19% flipping 4',
    accent: '#0284C7', bbox: [-7859, 695, -7178, 1717], labelOffset: [0, 0],
    years: [
      { id: '2025', label: '2025', dateTh: '12 ต.ค. 2025 · ประธานาธิบดี (รอบเดียว)', dateEn: '12 Oct 2025 · Presidential (Single Round)', subTh: 'ปอล บิยา 53.66% · อิสซา จิโรมา 35.19%', subEn: 'Paul Biya 53.66% · Issa Tchiroma 35.19%' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/cm.js', dataSrc: y => 'world/data/cm-' + y + '.js', candSrc: y => 'world/data/cm-' + y + '-cand.js'
  },
  tg: {
    id: 'tg', worldId: '768', iso2: 'tg', asia: false, flag: '../stats/flags/tg.svg',
    nameTh: 'โตโก', shortTh: 'โตโก', nameEn: 'Togo', shortEn: 'TG',
    regionUnitTh: 'ภูมิภาค', regionUnitEn: 'Regions',
    badgeTh: 'สภา 2024 · 113 ที่นั่ง', badgeEn: 'Parl. 2024 · 113 seats',
    headlineTh: '5 ภูมิภาค · UNIR กวาด 108/113 ที่นั่งครบทุกภาค vs ฝ่ายค้าน 5 ที่นั่ง (ADDI 2 · ANC/DMP/FDR 3)',
    headlineEn: '5 regions · Ruling UNIR won 108/113 seats across all regions vs 5 opposition seats',
    accent: '#0284C7', bbox: [-8625, 871, -8452, 1321], labelOffset: [0, 0],
    years: [
      { id: '2024', label: '2024', dateTh: '29 เม.ย. 2024 · สภาแห่งชาติ (113 ที่นั่ง)', dateEn: '29 Apr 2024 · National Assembly (113 seats)', subTh: 'UNIR 108 · ADDI 2 · ANC 1 · DMP 1 · FDR 1', subEn: 'UNIR 108 · ADDI 2 · ANC 1 · DMP 1 · FDR 1' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/tg.js', dataSrc: y => 'world/data/tg-' + y + '.js', candSrc: y => 'world/data/tg-' + y + '-cand.js'
  },
  ls: {
    id: 'ls', worldId: '426', iso2: 'ls', asia: false, flag: '../stats/flags/ls.svg',
    nameTh: 'เลโซโท', shortTh: 'เลโซโท', nameEn: 'Lesotho', shortEn: 'LS',
    regionUnitTh: 'อำเภอ', regionUnitEn: 'Districts',
    badgeTh: 'สภา 2022 · 120 ที่นั่ง', badgeEn: 'General 2022 · 120 seats',
    headlineTh: '10 อำเภอ · พรรคหน้าใหม่ RFP กวาด 57/80 เขต (8 อำเภอ) vs DC 18 เขต (โมฮาเลส์ฮุก-คาชาส์เนก)',
    headlineEn: '10 districts · Newcomer RFP swept 57/80 FPTP seats vs DC 18 seats (Mohale’s Hoek & Qacha’s Nek)',
    accent: '#7C3AED', bbox: [-6219, 4507, -6002, 4722], labelOffset: [0, 0],
    years: [
      { id: '2022', label: '2022', dateTh: '7 ต.ค. 2022 · สภาแห่งชาติ (120 ที่นั่ง · 80 เขต)', dateEn: '7 Oct 2022 · National Assembly (120 seats · 80 FPTP)', subTh: 'RFP 57 · DC 29 · ABC 8 · BAP 6 · AD 5', subEn: 'RFP 57 · DC 29 · ABC 8 · BAP 6 · AD 5' }
    ],
    defaultYear: '2022', geoSrc: 'world/geo/ls.js', dataSrc: y => 'world/data/ls-' + y + '.js', candSrc: y => 'world/data/ls-' + y + '-cand.js'
  },
  mz: {
    id: 'mz', worldId: '508', iso2: 'mz', asia: false, flag: '../stats/flags/mz.svg',
    nameTh: 'โมซัมบิก', shortTh: 'โมซัมบิก', nameEn: 'Mozambique', shortEn: 'MZ',
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    badgeTh: 'สภา 2024 · 250 ที่นั่ง', badgeEn: 'Assembly 2024 · 250 seats',
    headlineTh: '11 จังหวัด · FRELIMO 171 ที่นั่งนำทุกจังหวัด vs PODEMOS แจ้งเกิด 43 ที่นั่งแซง RENAMO (28)',
    headlineEn: '11 provinces · FRELIMO 171 seats led all provinces vs newcomer PODEMOS 43 & RENAMO 28',
    accent: '#DC2626', bbox: [-5935, 2797, -4994, 4337], labelOffset: [0, 0],
    years: [
      { id: '2024', label: '2024', dateTh: '9 ต.ค. 2024 · สภาแห่งสาธารณรัฐ (250 ที่นั่ง)', dateEn: '9 Oct 2024 · Assembly of the Republic (250 seats)', subTh: 'FRELIMO 171 · PODEMOS 43 · RENAMO 28 · MDM 8', subEn: 'FRELIMO 171 · PODEMOS 43 · RENAMO 28 · MDM 8' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/mz.js', dataSrc: y => 'world/data/mz-' + y + '.js',
    candSrc: y => 'world/data/mz-' + y + '-cand.js'  // สัดส่วนคะแนนและที่นั่ง 11 จังหวัด (248/250 ที่นั่ง) โหลดตอนกดกางการ์ดเขต
  },
  bj: {
    id: 'bj', worldId: '204', iso2: 'bj', asia: false, flag: '../stats/flags/bj.svg',
    nameTh: 'เบนิน', shortTh: 'เบนิน', nameEn: 'Benin', shortEn: 'BJ',
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Departments',
    badgeTh: 'สภา 2026 · 109 ที่นั่ง', badgeEn: 'Assembly 2026 · 109 seats',
    headlineTh: '12 จังหวัด · UP-R 60 · BR 49 · ฝ่ายค้าน LD ได้ 16.2% แต่ไม่ได้ที่นั่ง (ต้องได้ 20% ทุกเขต)',
    headlineEn: '12 departments · UP-R 60 · BR 49 · opposition LD 16.2% but no seats (20% needed in every constituency)',
    accent: '#EAB308', bbox: [-8543, 757, -8272, 1311], labelOffset: [0, 0],
    years: [
      { id: '2026', label: '2026', dateTh: '11 ม.ค. 2026 · สภาแห่งชาติ ชุดที่ 10 (109 ที่นั่ง)', dateEn: '11 Jan 2026 · 10th National Assembly (109 seats)', subTh: 'UP-R 60 · BR 49 · Les Démocrates 0', subEn: 'UP-R 60 · BR 49 · Les Démocrates 0' },
      { id: '2023', label: '2023', dateTh: '8 ม.ค. 2023 · สภาแห่งชาติ ชุดที่ 9 (109 ที่นั่ง)', dateEn: '8 Jan 2023 · 9th National Assembly (109 seats)', subTh: 'UP-R 53 · BR 28 · Les Démocrates 28', subEn: 'UP-R 53 · BR 28 · Les Démocrates 28' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/bj.js', dataSrc: y => 'world/data/bj-' + y + '.js',
    candSrc: y => 'world/data/bj-' + y + '-cand.js'  // สัดส่วนพรรคและที่นั่ง 12 จังหวัด (109 ที่นั่ง) โหลดตอนกดกางการ์ดเขต
  },
  km: {
    id: 'km', worldId: '174', iso2: 'km', asia: false, flag: '../stats/flags/km.svg',
    nameTh: 'คอโมโรส', shortTh: 'คอโมโรส', nameEn: 'Comoros', shortEn: 'KM',
    regionUnitTh: 'เกาะปกครองตนเอง', regionUnitEn: 'Islands',
    badgeTh: 'สภา 2025 · 33 ที่นั่ง', badgeEn: 'Assembly 2025 · 33 seats',
    headlineTh: '3 เกาะ · CRC กวาด 31/33 ที่นั่ง (69.60%) เหลือ PARI 1 (กร็องด์กอมอร์) และอิสระ 1 (อ็องฌูอ็อง)',
    headlineEn: '3 islands · Ruling CRC swept 31/33 seats (69.60%) vs PARI 1 (Grande Comore) & Ind 1 (Anjouan)',
    accent: '#0284C7', bbox: [-4781.9, 2877.4, -4665.7, 2973.1], labelOffset: [0, 0],
    years: [
      { id: '2025', label: '2025', dateTh: '12 & 30 ม.ค. 2025 · สภาสหภาพ (33 ที่นั่ง)', dateEn: '12 & 30 Jan 2025 · Assembly of the Union (33 seats)', subTh: 'CRC 31 · PARI 1 · อิสระ 1', subEn: 'CRC 31 · PARI 1 · Ind 1' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/km.js', dataSrc: y => 'world/data/km-' + y + '.js',
    candSrc: y => 'world/data/km-' + y + '-cand.js'  // ผู้สมัครทุกคน 33 เขต ใน 3 เกาะ (105 ผู้สมัคร + ยอดผู้มีสิทธิ/บัตรเสีย) โหลดตอนกดกางการ์ดเขต
  },
  fj: {
    id: 'fj', worldId: '242', iso2: 'fj', asia: false, flag: '../stats/flags/fj.svg',
    nameTh: 'ฟิจิ', shortTh: 'ฟิจิ', nameEn: 'Fiji', shortEn: 'FJ',
    regionUnitTh: 'เขตเลือกตั้ง', regionUnitEn: 'Constituency',
    badgeTh: 'สภา 2022 · 55 ที่นั่ง', badgeEn: 'General 2022 · 55 seats',
    headlineTh: 'เขตเดียวทั้งประเทศ · FijiFirst 26 ที่นั่ง (42.55%) แต่พันธมิตร PA 21 + NFP 5 + SODELPA 3 (29 ที่นั่ง) พลิกตั้งรัฐบาล',
    headlineEn: 'Single constituency · FijiFirst 26 seats (42.55%), but PA 21 + NFP 5 + SODELPA 3 (29) formed coalition',
    accent: '#06B6D4', bbox: [7062, 2977, 7492, 3771], labelOffset: [0, 0],
    years: [
      { id: '2022', label: '2022', dateTh: '14 ธ.ค. 2022 · รัฐสภา (55 ที่นั่ง)', dateEn: '14 Dec 2022 · Parliament (55 seats)', subTh: 'FF 26 · PA 21 · NFP 5 · SODELPA 3', subEn: 'FF 26 · PA 21 · NFP 5 · SODELPA 3' }
    ],
    defaultYear: '2022', geoSrc: 'world/geo/fj.js', dataSrc: y => 'world/data/fj-' + y + '.js', candSrc: y => 'world/data/fj-' + y + '-cand.js'
  },
  tl: {
    id: 'tl', worldId: '626', iso2: 'tl', asia: true, flag: '../stats/flags/tl.svg',
    nameTh: 'ติมอร์-เลสเต', shortTh: 'ติมอร์-เลสเต', nameEn: 'Timor-Leste', shortEn: 'TL',
    regionUnitTh: 'เขตเลือกตั้ง', regionUnitEn: 'Constituency',
    badgeTh: 'สภา 2023 · 65 ที่นั่ง', badgeEn: 'Parl. 2023 · 65 seats',
    headlineTh: 'เขตเดียวทั้งประเทศ · CNRT 31 ที่นั่ง (41.63%) จับมือ PD (6) ตั้งรัฐบาลผสมเหนือ FRETILIN (19)',
    headlineEn: 'Single constituency · CNRT 31 seats (41.63%) allied with PD (6) over FRETILIN (19)',
    accent: '#2563EB', bbox: [2378, 2586, 2670, 2710], labelOffset: [0, 0],
    years: [
      { id: '2023', label: '2023', dateTh: '21 พ.ค. 2023 · รัฐสภาแห่งชาติ (65 ที่นั่ง)', dateEn: '21 May 2023 · National Parliament (65 seats)', subTh: 'CNRT 31 · FRETILIN 19 · PD 6 · KHUNTO 5 · PLP 4', subEn: 'CNRT 31 · FRETILIN 19 · PD 6 · KHUNTO 5 · PLP 4' }
    ],
    defaultYear: '2023', geoSrc: 'world/geo/tl.js', dataSrc: y => 'world/data/tl-' + y + '.js', candSrc: y => 'world/data/tl-' + y + '-cand.js'
  },
  by: {
    id: 'by', worldId: '112', iso2: 'by', asia: false, flag: '../stats/flags/by.svg',
    nameTh: 'เบลารุส', shortTh: 'เบลารุส', nameEn: 'Belarus', shortEn: 'BY',
    regionUnitTh: 'ประเทศ', regionUnitEn: 'Nationwide',
    badgeTh: 'ปธน. 2025 · ยอดรวมชาติ', badgeEn: 'Pres. 2025 · National',
    headlineTh: 'ลูคาเชนโก 86.82% (5.14 ล้านเสียง) · ใช้สิทธิ 85.69% (ปิดครบ 100% ยุโรปเลือกตั้ง)',
    headlineEn: 'Lukashenko 86.82% (5.14M votes) · 85.69% turnout (Completes 100% Electoral Europe)',
    accent: '#DC2626', bbox: [-6559, -4178, -5711, -3441], labelOffset: [0, 0],
    years: [
      { id: '2025', label: '2025', dateTh: '26 ม.ค. 2025 · ประธานาธิบดี (CEC)', dateEn: '26 Jan 2025 · Presidential (CEC)', subTh: 'ลูคาเชนโก 86.82% · ไม่เลือกผู้ใด 3.60% · ซีรานคอฟ 3.21%', subEn: 'Lukashenko 86.82% · Against All 3.60% · Syrankov 3.21%' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/by.js', dataSrc: y => 'world/data/by-' + y + '.js', candSrc: y => 'world/data/by-' + y + '-cand.js'
  },
  ni: {
    id: 'ni', worldId: '558', iso2: 'ni', asia: false, flag: '../stats/flags/ni.svg',
    nameTh: 'นิการากัว', shortTh: 'นิการากัว', nameEn: 'Nicaragua', shortEn: 'NI',
    regionUnitTh: 'ประเทศ', regionUnitEn: 'Nationwide',
    badgeTh: 'ปธน. 2021 · ยอดรวมชาติ', badgeEn: 'Pres. 2021 · National',
    headlineTh: 'ออร์เตกา (FSLN) 75.87% vs เอสปิโนซา (PLC) 14.33% (ปิดครบ 100% อเมริกาเลือกตั้ง)',
    headlineEn: 'Ortega (FSLN) 75.87% vs Espinoza (PLC) 14.33% (Completes 100% Electoral Americas)',
    accent: '#B91C1C', bbox: [-16382, 517, -15944, 900], labelOffset: [0, 0],
    years: [
      { id: '2021', label: '2021', dateTh: '7 พ.ย. 2021 · ประธานาธิบดีและสภา (CSE)', dateEn: '7 Nov 2021 · Presidential & Assembly (CSE)', subTh: 'FSLN 75.87% · PLC 14.33% · CCN 3.26%', subEn: 'FSLN 75.87% · PLC 14.33% · CCN 3.26%' }
    ],
    defaultYear: '2021', geoSrc: 'world/geo/ni.js', dataSrc: y => 'world/data/ni-' + y + '.js', candSrc: y => 'world/data/ni-' + y + '-cand.js'
  },
  az: {
    id: 'az', worldId: '031', iso2: 'az', asia: true, flag: '../stats/flags/az.svg',
    nameTh: 'อาเซอร์ไบจาน', shortTh: 'อาเซอร์ไบจาน', nameEn: 'Azerbaijan', shortEn: 'AZ',
    regionUnitTh: 'ประเทศ', regionUnitEn: 'Nationwide',
    badgeTh: 'ปธน. 2024 · ยอดรวมชาติ', badgeEn: 'Pres. 2024 · National',
    headlineTh: 'อิลฮัม อาลีเยฟ (YAP) 92.12% (4.57 ล้านเสียง) · ใช้สิทธิ 76.26%',
    headlineEn: 'Ilham Aliyev (YAP) 92.12% (4.57M votes) · 76.26% turnout',
    accent: '#0284C7', bbox: [-4646, -2233, -4103, -1825], labelOffset: [0, 0],
    years: [
      { id: '2024', label: '2024', dateTh: '7 ก.พ. 2024 · ประธานาธิบดี (CEC)', dateEn: '7 Feb 2024 · Presidential (CEC)', subTh: 'อาลีเยฟ 92.12% · โอรุจ 2.17% · มุสตาฟา 1.99%', subEn: 'Aliyev 92.12% · Oruj 2.17% · Mustafa 1.99%' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/az.js', dataSrc: y => 'world/data/az-' + y + '.js', candSrc: y => 'world/data/az-' + y + '-cand.js'
  },
  uz: {
    id: 'uz', worldId: '860', iso2: 'uz', asia: true, flag: '../stats/flags/uz.svg',
    nameTh: 'อุซเบกิสถาน', shortTh: 'อุซเบกิสถาน', nameEn: 'Uzbekistan', shortEn: 'UZ',
    regionUnitTh: 'ประเทศ', regionUnitEn: 'Nationwide',
    badgeTh: 'สภา 2024 · 150 ที่นั่ง', badgeEn: 'Parl. 2024 · 150 seats',
    headlineTh: 'ระบบผสมครั้งแรก (75 เขต+75 PR) · OʻzLiDeP 64 · MT 29 · Adolat 21 · XDP 20 · Eco 16',
    headlineEn: 'First mixed vote (75+75) · OʻzLiDeP 64 · MT 29 · Adolat 21 · XDP 20 · Eco 16',
    accent: '#0284C7', bbox: [-3651, -2684, -2125, -1688], labelOffset: [0, 0],
    years: [
      { id: '2024', label: '2024', dateTh: '27 ต.ค. 2024 · สภาผู้แทนฯ (150 ที่นั่ง)', dateEn: '27 Oct 2024 · Legislative Chamber (150 seats)', subTh: 'OʻzLiDeP 64 · MT 29 · Adolat 21 · XDP 20 · Eco 16', subEn: 'OʻzLiDeP 64 · MT 29 · Adolat 21 · XDP 20 · Eco 16' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/uz.js', dataSrc: y => 'world/data/uz-' + y + '.js', candSrc: y => 'world/data/uz-' + y + '-cand.js'
  },
  tj: {
    id: 'tj', worldId: '762', iso2: 'tj', asia: true, flag: '../stats/flags/tj.svg',
    nameTh: 'ทาจิกิสถาน', shortTh: 'ทาจิกิสถาน', nameEn: 'Tajikistan', shortEn: 'TJ',
    regionUnitTh: 'ประเทศ', regionUnitEn: 'Nationwide',
    badgeTh: 'สภา 2025 · 63 ที่นั่ง', badgeEn: 'Parl. 2025 · 63 seats',
    headlineTh: 'PDPT 49/63 ที่นั่ง (52.45%) · APT 7 · PER 5 · ใช้สิทธิ 85.35%',
    headlineEn: 'PDPT 49/63 seats (52.45%) · APT 7 · PER 5 · 85.35% turnout',
    accent: '#EAB308', bbox: [-2647, -2131, -1953, -1633], labelOffset: [0, 0],
    years: [
      { id: '2025', label: '2025', dateTh: '2 มี.ค. 2025 · สภาผู้แทนฯ (63 ที่นั่ง)', dateEn: '2 Mar 2025 · Assembly of Representatives (63 seats)', subTh: 'PDPT 49 · APT 7 · PER 5 · SPT 1 · DPT 1', subEn: 'PDPT 49 · APT 7 · PER 5 · SPT 1 · DPT 1' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/tj.js', dataSrc: y => 'world/data/tj-' + y + '.js', candSrc: y => 'world/data/tj-' + y + '-cand.js'
  },
  tm: {
    id: 'tm', worldId: '795', iso2: 'tm', asia: true, flag: '../stats/flags/tm.svg',
    nameTh: 'เติร์กเมนิสถาน', shortTh: 'เติร์กเมนิสถาน', nameEn: 'Turkmenistan', shortEn: 'TM',
    regionUnitTh: 'ประเทศ', regionUnitEn: 'Nationwide',
    badgeTh: 'สภา 2023 · 125 ที่นั่ง', badgeEn: 'Mejlis 2023 · 125 seats',
    headlineTh: 'TDP 65/125 ที่นั่ง · TAP 24 · TSTP 18 · อิสระ 18 (ปิดครบ 100% เอเชียเลือกตั้ง)',
    headlineEn: 'TDP 65/125 seats · TAP 24 · TSTP 18 · Ind 18 (Completes 100% Electoral Asia)',
    accent: '#16A34A', bbox: [-3968, -2330, -2706, -1459], labelOffset: [0, 0],
    years: [
      { id: '2023', label: '2023', dateTh: '26 มี.ค. 2023 · รัฐสภาเมจลิส (125 ที่นั่ง)', dateEn: '26 Mar 2023 · Mejlis (125 seats)', subTh: 'TDP 65 · TAP 24 · TSTP 18 · อิสระ 18', subEn: 'TDP 65 · TAP 24 · TSTP 18 · Ind 18' }
    ],
    defaultYear: '2023', geoSrc: 'world/geo/tm.js', dataSrc: y => 'world/data/tm-' + y + '.js', candSrc: y => 'world/data/tm-' + y + '-cand.js'
  },
  ci: {
    id: 'ci', worldId: '384', iso2: 'ci', asia: false, flag: '../stats/flags/ci.svg',
    nameTh: 'โกตดิวัวร์', shortTh: 'โกตดิวัวร์', nameEn: "Côte d'Ivoire", shortEn: 'CI',
    regionUnitTh: 'เขตปกครอง', regionUnitEn: 'Districts',
    badgeTh: 'สภา 2025 · 255 ที่นั่ง', badgeEn: 'Assembly 2025 · 255 seats',
    headlineTh: '14 เขตปกครอง · RHDP กวาด 196 ที่นั่งนำ 13 เขต vs ฝ่ายค้าน PDCI-RDA (32) พลิกยึดเขตลักส์!',
    headlineEn: '14 districts · Ruling RHDP won 196 seats leading 13 districts vs PDCI-RDA (32) flipping Lacs',
    accent: '#F97316', bbox: [-9372, 906, -8833, 1477], labelOffset: [0, 0],
    years: [
      { id: '2025', label: '2025', dateTh: '27 ธ.ค. 2025 · สภาแห่งชาติ (255 ที่นั่ง · CEI)', dateEn: '27 Dec 2025 · National Assembly (255 seats · CEI)', subTh: 'RHDP 196 · PDCI 32 · อิสระ 24 · FPI 1', subEn: 'RHDP 196 · PDCI 32 · Ind 24 · FPI 1' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/ci.js', dataSrc: y => 'world/data/ci-' + y + '.js',
    candSrc: y => 'world/data/ci-' + y + '-cand.js'  // คะแนนจริงและที่นั่งรายเขต 14 เขตปกครอง (205 ที่นั่ง) โหลดตอนกดกางการ์ดเขต
  },
  gq: {
    id: 'gq', worldId: '226', iso2: 'gq', asia: false, flag: '../stats/flags/gq.svg',
    nameTh: 'อิเควทอเรียลกินี', shortTh: 'อิเควทอเรียลกินี', nameEn: 'Equatorial Guinea', shortEn: 'GQ',
    regionUnitTh: 'จังหวัด', regionUnitEn: 'Provinces',
    badgeTh: 'สภา 2022 · 100 ที่นั่ง', badgeEn: 'Chamber 2022 · 100 seats',
    headlineTh: '7 จังหวัด · แนวร่วมรัฐบาล PDGE ของ ปธน. โอเบียง กวาดครบ 100/100 ที่นั่งทุกจังหวัด',
    headlineEn: '7 provinces · Ruling PDGE coalition swept all 100/100 Chamber seats across every province',
    accent: '#2563EB', bbox: [-8114, 1528, -7605, 1994], labelOffset: [0, 0],
    years: [
      { id: '2022', label: '2022', dateTh: '20 พ.ย. 2022 · สภาผู้แทนฯ (100 ที่นั่ง)', dateEn: '20 Nov 2022 · Chamber of Deputies (100 seats)', subTh: 'PDGE 100/100 · ปธน. 97.00%', subEn: 'PDGE 100/100 · Pres. 97.00%' }
    ],
    defaultYear: '2022', geoSrc: 'world/geo/gq.js', dataSrc: y => 'world/data/gq-' + y + '.js', candSrc: y => 'world/data/gq-' + y + '-cand.js'
  },
  eg: {
    id: 'eg', worldId: '818', iso2: 'eg', asia: false, flag: '../stats/flags/eg.svg',
    nameTh: 'อียิปต์', shortTh: 'อียิปต์', nameEn: 'Egypt', shortEn: 'EG',
    regionUnitTh: 'ประเทศ', regionUnitEn: 'Nationwide',
    badgeTh: 'ปธน. 2023 · 44.3M เสียง', badgeEn: 'Pres. 2023 · 44.3M votes',
    headlineTh: 'อัล-ซีซี ชนะสมัยที่ 3 ด้วย 89.65% (39.70 ล้านเสียง) · ใช้สิทธิ 66.80%',
    headlineEn: 'el-Sisi won 3rd term with 89.65% (39.70M votes) · 66.80% turnout',
    accent: '#DC2626', bbox: [-6424, -1097, -5343, -135], labelOffset: [0, 0],
    years: [
      { id: '2023', label: '2023', dateTh: '10–12 ธ.ค. 2023 · ประธานาธิบดี (NEA)', dateEn: '10–12 Dec 2023 · Presidential (NEA)', subTh: 'อัล-ซีซี 89.65% · โอมาร์ 4.49% · ซาห์ราน 4.01%', subEn: 'el-Sisi 89.65% · Omar 4.49% · Zahran 4.01%' }
    ],
    defaultYear: '2023', geoSrc: 'world/geo/eg.js', dataSrc: y => 'world/data/eg-' + y + '.js', candSrc: y => 'world/data/eg-' + y + '-cand.js'
  },
  td: {
    id: 'td', worldId: '148', iso2: 'td', asia: false, flag: '../stats/flags/td.svg',
    nameTh: 'ชาด', shortTh: 'ชาด', nameEn: 'Chad', shortEn: 'TD',
    regionUnitTh: 'ประเทศ', regionUnitEn: 'Nationwide',
    badgeTh: 'สภา 2024 · 188 ที่นั่ง', badgeEn: 'Assembly 2024 · 188 seats',
    headlineTh: 'MPS ครองเสียงข้างมาก 124/188 ที่นั่ง (45.18%) · RNDT 11 · RDP 8 · UNDR 7',
    headlineEn: 'Ruling MPS won 124/188 majority (45.18%) · RNDT 11 · RDP 8 · UNDR 7',
    accent: '#2563EB', bbox: [-7418, -275, -6485, 1202], labelOffset: [0, 0],
    years: [
      { id: '2024', label: '2024', dateTh: '29 ธ.ค. 2024 · สภาแห่งชาติ (188 ที่นั่ง)', dateEn: '29 Dec 2024 · National Assembly (188 seats)', subTh: 'MPS 124 · RNDT 11 · RDP 8 · UNDR 7', subEn: 'MPS 124 · RNDT 11 · RDP 8 · UNDR 7' }
    ],
    defaultYear: '2024', geoSrc: 'world/geo/td.js', dataSrc: y => 'world/data/td-' + y + '.js', candSrc: y => 'world/data/td-' + y + '-cand.js'
  },
  ga: {
    id: 'ga', worldId: '266', iso2: 'ga', asia: false, flag: '../stats/flags/ga.svg',
    nameTh: 'กาบอง', shortTh: 'กาบอง', nameEn: 'Gabon', shortEn: 'GA',
    regionUnitTh: 'ประเทศ', regionUnitEn: 'Nationwide',
    badgeTh: 'สภา 2025 · 140 ที่นั่ง', badgeEn: 'Assembly 2025 · 140 seats',
    headlineTh: 'พรรคใหม่ UDB ของ ปธน. โอลีกี กวาด 102/140 ที่นั่ง ล้ม PDG เหลือ 16 ที่นั่ง',
    headlineEn: 'Oligui Nguema’s new UDB swept 102/140 seats vs former ruling PDG 16 seats',
    accent: '#2563EB', bbox: [-7839, 1658, -7325, 2214], labelOffset: [0, 0],
    years: [
      { id: '2025', label: '2025', dateTh: '27 ก.ย.–2 พ.ย. 2025 · สภาแห่งชาติ (140 ที่นั่ง)', dateEn: '27 Sep–2 Nov 2025 · National Assembly (140 seats)', subTh: 'UDB 102 · PDG 16 · อิสระ 10 · UN 4', subEn: 'UDB 102 · PDG 16 · Ind 10 · UN 4' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/ga.js', dataSrc: y => 'world/data/ga-' + y + '.js', candSrc: y => 'world/data/ga-' + y + '-cand.js'
  },
  cf: {
    id: 'cf', worldId: '140', iso2: 'cf', asia: false, flag: '../stats/flags/cf.svg',
    nameTh: 'แอฟริกากลาง', shortTh: 'แอฟริกากลาง', nameEn: 'Central African Rep.', shortEn: 'CF',
    regionUnitTh: 'ประเทศ', regionUnitEn: 'Nationwide',
    badgeTh: 'ปธน. 2025 · รอบแรก', badgeEn: 'Pres. 2025 · R1',
    headlineTh: 'ทูอาเดรา (MCU) ชนะรอบแรก 76.15% vs โดโลกูเอเล (URCA) 14.66%',
    headlineEn: 'Touadéra (MCU) won R1 76.15% vs Dologuélé (URCA) 14.66%',
    accent: '#0284C7', bbox: [-7334, 883, -6180, 1667], labelOffset: [0, 0],
    years: [
      { id: '2025', label: '2025', dateTh: '28 ธ.ค. 2025 · ประธานาธิบดี (ศาล รธน. ม.ค. 2026)', dateEn: '28 Dec 2025 · Presidential (Certified Jan 2026)', subTh: 'ทูอาเดรา 76.15% · โดโลกูเอเล 14.66% · ดงดรา 3.19%', subEn: 'Touadéra 76.15% · Dologuélé 14.66% · Dondra 3.19%' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/cf.js', dataSrc: y => 'world/data/cf-' + y + '.js', candSrc: y => 'world/data/cf-' + y + '-cand.js'
  },
  tz: {
    id: 'tz', worldId: '834', iso2: 'tz', asia: false, flag: '../stats/flags/tz.svg',
    nameTh: 'แทนซาเนีย', shortTh: 'แทนซาเนีย', nameEn: 'Tanzania', shortEn: 'TZ',
    regionUnitTh: 'ประเทศ', regionUnitEn: 'Nationwide',
    badgeTh: 'ปธน./สภา 2025 · INEC', badgeEn: 'General 2025 · INEC',
    headlineTh: 'ซาเมีย ซูลูฮู ฮัสซัน (CCM) 97.66% (31.91M) · สภา CCM กวาด 270/272 เขต',
    headlineEn: 'Samia Suluhu Hassan (CCM) 97.66% (31.91M) · CCM swept 270/272 constituencies',
    accent: '#16A34A', bbox: [-5990, 1951, -5030, 2912], labelOffset: [0, 0],
    years: [
      { id: '2025', label: '2025', dateTh: '29 ต.ค. 2025 · ประธานาธิบดีและรัฐสภา (INEC)', dateEn: '29 Oct 2025 · General Election (INEC)', subTh: 'CCM 97.66% · สภา CCM 383 · ACT 2 · CHAUMMA 2', subEn: 'CCM 97.66% · Parl CCM 383 · ACT 2 · CHAUMMA 2' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/tz.js', dataSrc: y => 'world/data/tz-' + y + '.js', candSrc: y => 'world/data/tz-' + y + '-cand.js'
  },
  gn: {
    id: 'gn', worldId: '324', iso2: 'gn', asia: false, flag: '../stats/flags/gn.svg',
    nameTh: 'กินี', shortTh: 'กินี', nameEn: 'Guinea', shortEn: 'GN',
    regionUnitTh: 'ประเทศ', regionUnitEn: 'Nationwide',
    badgeTh: 'ปธน. 2025 · รอบแรก', badgeEn: 'Pres. 2025 · R1',
    headlineTh: 'มามาดือ ดูมบูยา (GMD) ชนะรอบแรก 86.72% (4.59 ล้านเสียง) vs บัลเด 6.59%',
    headlineEn: 'Mamady Doumbouya (GMD) won R1 86.72% (4.59M votes) vs Baldé 6.59%',
    accent: '#EAB308', bbox: [-9948, 732, -9289, 1225], labelOffset: [0, 0],
    years: [
      { id: '2025', label: '2025', dateTh: '28 ธ.ค. 2025 · ประธานาธิบดี (ศาลสูงสุด ม.ค. 2026)', dateEn: '28 Dec 2025 · Presidential (Certified Jan 2026)', subTh: 'ดูมบูยา 86.72% · บัลเด 6.59% · มิลลิโมโน 2.04%', subEn: 'Doumbouya 86.72% · Baldé 6.59% · Millimono 2.04%' }
    ],
    defaultYear: '2025', geoSrc: 'world/geo/gn.js', dataSrc: y => 'world/data/gn-' + y + '.js', candSrc: y => 'world/data/gn-' + y + '-cand.js'
  },
  cg: {
    id: 'cg', worldId: '178', iso2: 'cg', asia: false, flag: '../stats/flags/cg.svg',
    nameTh: 'สาธารณรัฐคองโก', shortTh: 'คองโก', nameEn: 'Republic of the Congo', shortEn: 'CG',
    regionUnitTh: 'ประเทศ', regionUnitEn: 'Nationwide',
    badgeTh: 'ปธน. 2026 · 94.90%', badgeEn: 'Pres. 2026 · 94.90%',
    headlineTh: 'เดอนีส์ ซัสซู อึงเกสโซ (PCT) ชนะสมัยที่ 5 ด้วย 94.90% (ปิดครบ 100% แอฟริกาเลือกตั้ง!)',
    headlineEn: 'Denis Sassou Nguesso (PCT) won 5th term 94.90% (Completes 100% Electoral Africa!)',
    accent: '#DC2626', bbox: [-7629, 1533, -6957, 2309], labelOffset: [0, 0],
    years: [
      { id: '2026', label: '2026', dateTh: '15 มี.ค. 2026 · ประธานาธิบดี (ศาล รธน. 28 มี.ค. 2026)', dateEn: '15 Mar 2026 · Presidential (Certified 28 Mar 2026)', subTh: 'ซัสซู อึงเกสโซ 94.90% · มาบีโอ 1.40% · มาฟูลา 1.03%', subEn: 'Sassou Nguesso 94.90% · Mabio 1.40% · Mafoula 1.03%' }
    ],
    defaultYear: '2026', geoSrc: 'world/geo/cg.js', dataSrc: y => 'world/data/cg-' + y + '.js', candSrc: y => 'world/data/cg-' + y + '-cand.js'
  }
};













