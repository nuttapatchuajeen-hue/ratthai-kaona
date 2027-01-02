/* ============================================================================
   election/world/world-extra.js — ข้อมูลสภาสูง/บัญชีรายชื่อแยกบล็อก, ประชามติสำคัญของโลก,
   และระบบเลือกตั้งท้องถิ่น/ผู้ว่าการรัฐของประเทศหลัก (ใช้ใน world-analytics.html)
   ========================================================================== */
window.EWORLD_EXTRA = {
  upperHouses: [
    {
      cc: 'us', flag: '../stats/flags/us.svg',
      countryTh: 'สหรัฐอเมริกา', countryEn: 'United States',
      nameTh: 'วุฒิสภา (U.S. Senate)', nameEn: 'United States Senate',
      seats: 100, termTh: '6 ปี (เลือกตั้ง 1 ใน 3 ทุก 2 ปี)', termEn: '6 years (1/3 elected every 2 yrs)',
      methodTh: 'เลือกตั้งโดยตรง รัฐละ 2 คนเท่ากัน (50 รัฐ)', methodEn: 'Direct election, 2 per state (50 states)',
      powerTh: 'มีอำนาจเท่าสภาผู้แทนฯ ในการออกกฎหมาย และอำนาจเฉพาะในการรับรองผู้พิพากษาศาลสูงสุด รัฐมนตรี และสนธิสัญญา รวมถึงพิจารณาถอดถอน (Impeachment)',
      powerEn: 'Co-equal legislative power with the House, plus exclusive authority to confirm federal judges, cabinet nominees, treaties, and try impeachments.',
      latestTh: 'กลางเทอม พ.ย. 2026: เดโมแครต 56 (รวมอิสระ 2) · รีพับลิกัน 44', latestEn: 'Nov 2026 midterms: Democrats 56 (incl. 2 Ind.) · Republicans 44',
      blocs: [
        { kTh: 'เดโมแครต (+อิสระร่วมกลุ่ม)', kEn: 'Democrats (+2 Ind.)', seats: 56, color: '#2563EB' },
        { kTh: 'รีพับลิกัน', kEn: 'Republicans', seats: 44, color: '#E11D48' }
      ]
    },
    {
      cc: 'jp', flag: '../stats/flags/jp.svg',
      countryTh: 'ญี่ปุ่น', countryEn: 'Japan',
      nameTh: 'วุฒิสภา (House of Councillors) & บัญชีรายชื่อ 11 บล็อก', nameEn: 'House of Councillors & 11 PR Blocs',
      seats: 248, termTh: '6 ปี (เลือกตั้งครึ่งสภา 124 ที่นั่งทุก 3 ปี · ห้ามยุบสภา)', termEn: '6 years (half elected every 3 yrs · cannot be dissolved)',
      methodTh: 'ระบบคู่ขนาน: เขตจังหวัด (SNTV/FPTP) 148 + บัญชีรายชื่อระดับชาติแบบเปิด 100 (ส่วนสภาล่างแยกบัญชีรายชื่อเป็น 11 บล็อกภูมิภาค รวม 176 ที่นั่ง)',
      methodEn: 'Parallel voting: 148 prefectural seats + 100 open-list national PR (Lower House uses 11 regional PR blocs totaling 176 seats).',
      powerTh: 'ร่วมออกกฎหมายทุกฉบับ แต่มติสภาล่างมีอำนาจเหนือกว่าในการเลือกนายกรัฐมนตรี อนุมัติงบประมาณ และสนธิสัญญา (หรือลบล้างมติสภาสูงได้ด้วยเสียง 2 ใน 3)',
      powerEn: 'Passes legislation jointly; the Lower House prevails on PM selection, budgets, and treaties, and can override the Upper House with a 2/3 supermajority.',
      latestTh: 'สภาล่าง 11 บล็อก PR (176 ที่นั่ง): ฮอกไกโด 8 · โทโฮคุ 12 · คันโตเหนือ 19 · คันโตใต้ 23 · โตเกียว 19 · โฮคุริคุชินเอตสึ 10 · โทไค 21 · คิงกิ 28 · ชูโงคุ 10 · ชิโกกุ 6 · คิวชู 20',
      latestEn: 'Lower House 11 PR blocs (176): Hokkaido 8 · Tohoku 12 · N. Kanto 19 · S. Kanto 23 · Tokyo 19 · Hokuriku 10 · Tokai 21 · Kinki 28 · Chugoku 10 · Shikoku 6 · Kyushu 20'
    },
    {
      cc: 'de', flag: '../stats/flags/de.svg',
      countryTh: 'เยอรมนี', countryEn: 'Germany',
      nameTh: 'สภาบุนเดิสราท (Bundesrat)', nameEn: 'Bundesrat (Federal Council)',
      seats: 69, termTh: 'ต่อเนื่อง (เปลี่ยนองค์ประกอบตามผลเลือกตั้งรัฐทั้ง 16 รัฐ)', termEn: 'Continuous (shifts after each of the 16 state elections)',
      methodTh: 'ผู้แทนจากรัฐบาล 16 รัฐ รัฐละ 3–6 เสียงตามจำนวนประชากร และต้องลงมติเป็นเอกภาพ (Block vote) ต่อรัฐ',
      methodEn: 'Delegated by the 16 state governments (3–6 votes each by population); each state must cast its votes as a single block.',
      powerTh: 'มีสิทธิ์ยับยั้งเด็ดขาด (Zustimmungsgesetze) ในกฎหมายที่กระทบอำนาจหรืองบประมาณของรัฐ และต้องเห็นชอบ 2 ใน 3 เมื่อแก้รัฐธรรมนูญ',
      powerEn: 'Holds absolute veto over federal laws affecting state powers or finances, and requires a 2/3 vote for constitutional amendments.'
    },
    {
      cc: 'gb', flag: '../stats/flags/gb.svg',
      countryTh: 'สหราชอาณาจักร', countryEn: 'United Kingdom',
      nameTh: 'สภาขุนนาง (House of Lords)', nameEn: 'House of Lords',
      seats: 800, termTh: 'ตลอดชีพ (ไม่มีวาระเลือกตั้ง)', termEn: 'Life appointment (non-elected)',
      methodTh: 'แต่งตั้งตลอดชีพ (Life Peers) + บิชอปแห่งคริสตจักรอังกฤษ 26 รูป + ขุนนางสืบตระกูล (อยู่ระหว่างปฏิรูปยกเลิก)',
      methodEn: 'Appointed Life Peers, 26 Lords Spiritual (bishops), and remaining hereditary peers (subject to reform).',
      powerTh: 'กลั่นกรองและแก้ไขร่างกฎหมาย สามารถยับยั้งร่างกฎหมายทั่วไปได้ชั่วคราวไม่เกิน 1 ปี แต่ไม่มีอำนาจขวางร่างกฎหมายการเงิน (Money Bills)',
      powerEn: 'Revises and scrutinizes legislation; can delay most bills by up to 1 year, but cannot block Money Bills.'
    },
    {
      cc: 'fr', flag: '../stats/flags/fr.svg',
      countryTh: 'ฝรั่งเศส', countryEn: 'France',
      nameTh: 'วุฒิสภาฝรั่งเศส (Sénat)', nameEn: 'French Senate (Sénat)',
      seats: 348, termTh: '6 ปี (เลือกตั้งครึ่งสภาทุก 3 ปี)', termEn: '6 years (half renewed every 3 yrs)',
      methodTh: 'เลือกตั้งทางอ้อมโดยคณะผู้เลือกตั้งท้องถิ่น (Grands électeurs กว่า 160,000 คน ได้แก่ นายกเทศมนตรี สมาชิกสภาเทศบาล/จังหวัด/แคว้น)',
      methodEn: 'Indirectly elected by ~162,000 local elected officials (mayors, municipal/departmental/regional councillors).',
      powerTh: 'พิจารณาร่างกฎหมายร่วมกับสมัชชาแห่งชาติ หากเห็นต่างรัฐบาลสามารถให้สภาล่างลงมติชี้ขาดได้ ยกเว้นการแก้รัฐธรรมนูญที่ต้องเห็นชอบทั้ง 2 สภา',
      powerEn: 'Co-legislates with the National Assembly; the Assembly can have the final say on ordinary bills, while constitutional changes require both chambers.'
    },
    {
      cc: 'au', flag: '../stats/flags/au.svg',
      countryTh: 'ออสเตรเลีย', countryEn: 'Australia',
      nameTh: 'วุฒิสภาออสเตรเลีย (Australian Senate)', nameEn: 'Australian Senate',
      seats: 76, termTh: '6 ปี (เลือกครึ่งสภา 36 + 4 ดินแดนทุก 3 ปี)', termEn: '6 years (half-Senate every 3 yrs)',
      methodTh: 'ระบบสัดส่วนโอนเสียงได้ (STV): 6 รัฐ รัฐละ 12 ที่นั่งเท่ากัน + ACT และ NT แห่งละ 2 ที่นั่ง',
      methodEn: 'Proportional STV: 12 senators per state (6 states) + 2 each for ACT and Northern Territory.',
      powerTh: 'อำนาจนิติบัญญัติเกือบเท่าสภาผู้แทนฯ สามารถตีตกร่างกฎหมายและงบประมาณได้ หากขัดแย้งซ้ำ 2 ครั้งสามารถยุบพร้อมกันทั้ง 2 สภา (Double Dissolution)',
      powerEn: 'Nearly co-equal legislative power, including blocking supply; repeated deadlocks can trigger a Double Dissolution of both chambers.'
    },
    {
      cc: 'in', flag: '../stats/flags/in.svg',
      countryTh: 'อินเดีย', countryEn: 'India',
      nameTh: 'ราชยสภา (Rajya Sabha)', nameEn: 'Rajya Sabha (Council of States)',
      seats: 245, termTh: '6 ปี (หมุนเวียน 1 ใน 3 ทุก 2 ปี · ห้ามยุบสภา)', termEn: '6 years (1/3 retires every 2 yrs · permanent)',
      methodTh: '233 ที่นั่งเลือกทางอ้อมแบบ STV โดยสมาชิกสภารัฐ (MLAs) + ประธานาธิบดีแต่งตั้ง 12 ผู้ทรงคุณวุฒิ',
      methodEn: '233 indirectly elected via STV by state legislative assemblies + 12 nominated by the President.',
      powerTh: 'อำนาจเท่าโลกสภาในกฎหมายทั่วไปและการแก้รัฐธรรมนูญ แต่โลกสภามีอำนาจเด็ดขาดเรื่องร่างกฎหมายการเงินและมติไว้วางใจรัฐบาล',
      powerEn: 'Co-equal on ordinary bills and constitutional amendments, while the Lok Sabha controls Money Bills and cabinet confidence.'
    },
    {
      cc: 'br', flag: '../stats/flags/br.svg',
      countryTh: 'บราซิล', countryEn: 'Brazil',
      nameTh: 'วุฒิสภาสหพันธรัฐ (Senado Federal)', nameEn: 'Federal Senate (Senado Federal)',
      seats: 81, termTh: '8 ปี (เลือกสลับ 1/3 และ 2/3 ทุก 4 ปี)', termEn: '8 years (alternating 1/3 and 2/3 every 4 yrs)',
      methodTh: 'เลือกตั้งโดยตรง รัฐละ 3 คนเท่ากัน (26 รัฐ + เขตสหพันธ์บราซิเลีย)',
      methodEn: 'Directly elected, 3 per state across 26 states and the Federal District.',
      powerTh: 'พิจารณากฎหมายร่วมสภาล่าง รับรองผู้พิพากษาศาลสูงสุด เอกอัครราชทูต และประธานธนาคารกลาง รวมถึงมีอำนาจพิจารณาถอดถอนประธานาธิบดี',
      powerEn: 'Co-legislates, confirms Supreme Court justices, ambassadors, and central bank officials, and tries presidential impeachments.'
    },
    {
      cc: 'it', flag: '../stats/flags/it.svg',
      countryTh: 'อิตาลี', countryEn: 'Italy',
      nameTh: 'วุฒิสภาสาธารณรัฐ (Senato della Repubblica)', nameEn: 'Senate of the Republic',
      seats: 200, termTh: '5 ปี (ลดขนาดจาก 315 เหลือ 200 ตามประชามติ 2020)', termEn: '5 years (reduced from 315 to 200 by 2020 referendum)',
      methodTh: 'ระบบผสม Rosatellum (แบ่งเขต 74 + สัดส่วนภูมิภาค 122 + โพ้นทะเล 4) + วุฒิสมาชิกตลอดชีพไม่เกิน 5 คน',
      methodEn: 'Mixed Rosatellum (74 SMD + 122 regional PR + 4 overseas) plus up to 5 life senators.',
      powerTh: 'ระบบ 2 สภาอำนาจเท่าเทียมสมบูรณ์ (Perfect Bicameralism): รัฐบาลต้องได้รับความไว้วางใจจากทั้งสองสภา และกฎหมายต้องผ่านเหมือนกันทั้งคู่',
      powerEn: 'Perfect bicameralism: the government must maintain confidence of both chambers, and identical bills must pass both.'
    },
    {
      cc: 'ca', flag: '../stats/flags/ca.svg',
      countryTh: 'แคนาดา', countryEn: 'Canada',
      nameTh: 'วุฒิสภาแคนาดา (Senate of Canada)', nameEn: 'Senate of Canada',
      seats: 105, termTh: 'แต่งตั้งจนอายุครบ 75 ปี', termEn: 'Appointed until mandatory retirement at age 75',
      methodTh: 'ผู้สำเร็จราชการแต่งตั้งตามคำแนะนำนายกรัฐมนตรี แบ่งโควตาตาม 4 ภูมิภาคหลัก + นิวฟันด์แลนด์และ 3 ดินแดน',
      methodEn: 'Appointed by the Governor General on the PM’s advice, allocated across 4 regional divisions plus Newfoundland & 3 territories.',
      powerTh: 'ทบทวนและแก้ไขร่างกฎหมาย (Chamber of sober second thought) แต่ตามธรรมเนียมจะไม่ขวางกฎหมายนโยบายหลักที่สภาสามัญชนเลือกตั้งผ่าน',
      powerEn: 'Reviews and amends legislation ("sober second thought"), rarely blocking core bills passed by the elected House of Commons.'
    },
    {
      cc: 'es', flag: '../stats/flags/es.svg',
      countryTh: 'สเปน', countryEn: 'Spain',
      nameTh: 'วุฒิสภาสเปน (Senado)', nameEn: 'Senate of Spain (Senado)',
      seats: 267, termTh: '4 ปี', termEn: '4 years',
      methodTh: 'เลือกตั้งโดยตรง 208 คน (แบบเปิดตามจังหวัด) + สภาแคว้นปกครองตนเองแต่งตั้ง 59 คน',
      methodEn: '208 directly elected by province (open-list block vote) + 59 appointed by regional parliaments.',
      powerTh: 'สภาล่าง (Congress) ลบล้างมติยับยั้งของวุฒิสภาได้ แต่มาตรา 155 (เข้าควบคุมแคว้นปกครองตนเอง) ต้องได้รับอนุมัติจากวุฒิสภาโดยเฉพาะ',
      powerEn: 'The Congress can override Senate vetoes, but Article 155 (federal intervention in autonomous communities) requires exclusive Senate approval.'
    },
    {
      cc: 'ph', flag: '../stats/flags/ph.svg',
      countryTh: 'ฟิลิปปินส์', countryEn: 'Philippines',
      nameTh: 'วุฒิสภาฟิลิปปินส์ (Senate)', nameEn: 'Senate of the Philippines',
      seats: 24, termTh: '6 ปี (เลือกตั้ง 12 คนทุก 3 ปี · ไม่เกิน 2 สมัยติด)', termEn: '6 years (12 elected every 3 yrs · max 2 consecutive terms)',
      methodTh: 'เลือกตั้งโดยตรงแบบเขตเดียวทั้งประเทศ (At-large) ผู้มีสิทธิเลือกได้สูงสุด 12 คนในบัตรเดียว',
      methodEn: 'Directly elected nationwide at-large; voters choose up to 12 candidates on a single national ballot.',
      powerTh: 'มีอำนาจนิติบัญญัติเต็มรูปแบบเท่าสภาผู้แทนฯ อนุมัติสนธิสัญญาด้วยเสียง 2 ใน 3 และเป็นองค์คณะพิจารณาคดีถอดถอน (Impeachment)',
      powerEn: 'Co-equal legislative power, ratifies treaties by 2/3 majority, and serves as the sole court in impeachment trials.'
    }
  ],

  referendums: [
    {
      year: 2016, dateTh: '23 มิ.ย. 2016', dateEn: '23 Jun 2016', cc: 'gb', flag: '../stats/flags/gb.svg',
      countryTh: 'สหราชอาณาจักร', countryEn: 'United Kingdom', tag: 'sovereignty',
      titleTh: 'ประชามติ Brexit (อยู่ต่อหรือออกจากสหภาพยุโรป)', titleEn: 'Brexit — EU Membership Referendum',
      yesLabelTh: 'ออกจาก EU (Leave)', yesLabelEn: 'Leave EU', yesPct: 51.89,
      noLabelTh: 'อยู่ต่อ (Remain)', noLabelEn: 'Remain', noPct: 48.11,
      turnout: 72.21, passed: true,
      noteTh: 'อังกฤษและเวลส์โหวตออก ขณะที่สกอตแลนด์ (62%) และไอร์แลนด์เหนือ (55.8%) โหวตอยู่ต่อ นำไปสู่การถอนตัวจาก EU อย่างเป็นทางการใน ม.ค. 2020',
      noteEn: 'England and Wales voted Leave while Scotland (62%) and Northern Ireland (55.8%) voted Remain, leading to formal EU exit in Jan 2020.'
    },
    {
      year: 2014, dateTh: '18 ก.ย. 2014', dateEn: '18 Sep 2014', cc: 'gb', flag: '../stats/flags/gb.svg',
      countryTh: 'สกอตแลนด์ (UK)', countryEn: 'Scotland (UK)', tag: 'sovereignty',
      titleTh: 'ประชามติเอกราชสกอตแลนด์', titleEn: 'Scottish Independence Referendum',
      yesLabelTh: 'แยกเป็นเอกราช (Yes)', yesLabelEn: 'Yes (Independent)', yesPct: 44.70,
      noLabelTh: 'อยู่ใน UK ต่อ (No)', noLabelEn: 'No (Remain in UK)', noPct: 55.30,
      turnout: 84.59, passed: false,
      noteTh: 'ผู้มาใช้สิทธิ 84.59% สูงสุดในประวัติศาสตร์การเลือกตั้งยุคใหม่ของสหราชอาณาจักร (เปิดให้เยาวชนอายุ 16–17 ปีลงคะแนนได้ครั้งแรก)',
      noteEn: '84.59% turnout — highest in modern UK electoral history, with 16–17 year olds enfranchised for the first time.'
    },
    {
      year: 2023, dateTh: '14 ต.ค. 2023', dateEn: '14 Oct 2023', cc: 'au', flag: '../stats/flags/au.svg',
      countryTh: 'ออสเตรเลีย', countryEn: 'Australia', tag: 'constitution',
      titleTh: 'จัดตั้งองค์กรที่ปรึกษาชนพื้นเมืองในรัฐธรรมนูญ (The Voice)', titleEn: 'Indigenous Voice to Parliament',
      yesLabelTh: 'เห็นชอบ (Yes)', yesLabelEn: 'Yes', yesPct: 39.94,
      noLabelTh: 'ไม่เห็นชอบ (No)', noLabelEn: 'No', noPct: 60.06,
      turnout: 89.95, passed: false,
      noteTh: 'รัฐทั้ง 6 รัฐโหวตไม่เห็นชอบทั้งหมด (ผ่านเฉพาะเขตเมืองหลวง ACT 61.3%) ต้องผ่านเกณฑ์ "เสียงข้างมาก 2 ชั้น" ทั้งระดับชาติและอย่างน้อย 4/6 รัฐ',
      noteEn: 'Rejected in all 6 states (passed only in the ACT at 61.3%); Australian amendments require a double majority nationally and in at least 4 of 6 states.'
    },
    {
      year: 2022, dateTh: '4 ก.ย. 2022', dateEn: '4 Sep 2022', cc: 'cl', flag: '../stats/flags/cl.svg',
      countryTh: 'ชิลี', countryEn: 'Chile', tag: 'constitution',
      titleTh: 'ร่างรัฐธรรมนูญฉบับสภาร่างฯ 2022 (แนวทางก้าวหน้า)', titleEn: '2022 Constitutional Referendum',
      yesLabelTh: 'เห็นชอบ (Apruebo)', yesLabelEn: 'Approve', yesPct: 38.11,
      noLabelTh: 'ไม่เห็นชอบ (Rechazo)', noLabelEn: 'Reject', noPct: 61.89,
      turnout: 85.86, passed: false,
      noteTh: 'กลับมาบังคับใช้สิทธิเลือกตั้งอีกครั้งหลังประท้วงใหญ่ปี 2019 ร่างรัฐธรรมนูญถูกคว่ำครบทั้ง 16 แคว้น',
      noteEn: 'With compulsory voting restored, the draft constitution was rejected in all 16 regions.'
    },
    {
      year: 2023, dateTh: '17 ธ.ค. 2023', dateEn: '17 Dec 2023', cc: 'cl', flag: '../stats/flags/cl.svg',
      countryTh: 'ชิลี', countryEn: 'Chile', tag: 'constitution',
      titleTh: 'ร่างรัฐธรรมนูญรอบ 2 (แนวทางอนุรักษนิยม)', titleEn: '2023 Constitutional Referendum (2nd Draft)',
      yesLabelTh: 'เห็นชอบ (A favor)', yesLabelEn: 'For', yesPct: 44.24,
      noLabelTh: 'ไม่เห็นชอบ (En contra)', noLabelEn: 'Against', noPct: 55.76,
      turnout: 84.48, passed: false,
      noteTh: 'ประชาชนปฏิเสธร่างรัฐธรรมนูญเป็นครั้งที่ 2 ติดต่อกัน ทำให้ยังคงใช้รัฐธรรมนูญฉบับปี 1980 (ฉบับแก้ไข) ต่อไป',
      noteEn: 'Voters rejected a second, conservative-drafted charter as well, leaving the amended 1980 constitution in place.'
    },
    {
      year: 2024, dateTh: '20 ต.ค. 2024', dateEn: '20 Oct 2024', cc: 'md', flag: '../stats/flags/md.svg',
      countryTh: 'มอลโดวา', countryEn: 'Moldova', tag: 'sovereignty',
      titleTh: 'บรรจุเป้าหมายเข้าเป็นสมาชิกสหภาพยุโรปในรัฐธรรมนูญ', titleEn: 'EU Membership Constitutional Referendum',
      yesLabelTh: 'เห็นชอบ (Yes)', yesLabelEn: 'Yes', yesPct: 50.35,
      noLabelTh: 'ไม่เห็นชอบ (No)', noLabelEn: 'No', noPct: 49.65,
      turnout: 50.72, passed: true,
      noteTh: 'เฉือนชนะอย่างหวุดหวิดเพียงราว 10,600 คะแนน โดยได้แรงหนุนสำคัญจากคะแนนชาวมอลโดวาในต่างแดน',
      noteEn: 'Passed by a razor-thin ~10,600-vote margin after late diaspora ballots swung the tally.'
    },
    {
      year: 2024, dateTh: '5 พ.ย. 2024', dateEn: '5 Nov 2024', cc: 'qa', flag: '../stats/flags/qa.svg',
      countryTh: 'กาตาร์', countryEn: 'Qatar', tag: 'constitution',
      titleTh: 'ยกเลิกการเลือกตั้งสภาชูรา กลับไปแต่งตั้งทั้งสภา', titleEn: 'Constitutional Referendum (Abolishing Shura Elections)',
      yesLabelTh: 'เห็นชอบ (Yes)', yesLabelEn: 'Yes', yesPct: 90.6,
      noLabelTh: 'ไม่เห็นชอบ (No)', noLabelEn: 'No', noPct: 9.4,
      turnout: 84.0, passed: true,
      noteTh: 'ยกเลิกระบบเลือกตั้งสภาชูราที่เพิ่งเคยจัดเพียงครั้งเดียวในปี 2021 ให้เอมีร์แต่งตั้งสมาชิกทั้งสภาอีกครั้ง',
      noteEn: 'Reversed the 2021 partial election experiment, returning all Shura Council seats to appointment by the Emir.'
    },
    {
      year: 2020, dateTh: '20–21 ก.ย. 2020', dateEn: '20–21 Sep 2020', cc: 'it', flag: '../stats/flags/it.svg',
      countryTh: 'อิตาลี', countryEn: 'Italy', tag: 'constitution',
      titleTh: 'ลดจำนวนสมาชิกรัฐสภาอิตาลีลง 1 ใน 3 (945 → 600)', titleEn: 'Parliament Size Reduction Referendum',
      yesLabelTh: 'เห็นชอบ (Sì)', yesLabelEn: 'Yes', yesPct: 69.96,
      noLabelTh: 'ไม่เห็นชอบ (No)', noLabelEn: 'No', noPct: 30.04,
      turnout: 51.12, passed: true,
      noteTh: 'ลดสภาผู้แทนฯ จาก 630 เหลือ 400 ที่นั่ง และวุฒิสภาจาก 315 เหลือ 200 ที่นั่ง เริ่มใช้จริงในการเลือกตั้งปี 2022',
      noteEn: 'Cut the Chamber from 630 to 400 and the Senate from 315 to 200 seats, taking effect in the 2022 general election.'
    },
    {
      year: 2020, dateTh: '17 ต.ค. 2020', dateEn: '17 Oct 2020', cc: 'nz', flag: '../stats/flags/nz.svg',
      countryTh: 'นิวซีแลนด์', countryEn: 'New Zealand', tag: 'rights',
      titleTh: 'กฎหมายสิทธิการุณยฆาตผู้ป่วยระยะสุดท้าย (End of Life Choice)', titleEn: 'End of Life Choice Referendum',
      yesLabelTh: 'เห็นชอบ (Yes)', yesLabelEn: 'Yes', yesPct: 65.91,
      noLabelTh: 'ไม่เห็นชอบ (No)', noLabelEn: 'No', noPct: 34.09,
      turnout: 82.2, passed: true,
      noteTh: 'จัดพร้อมเลือกตั้งทั่วไปปี 2020 ทำให้กฎหมายมีผลบังคับใช้ พ.ย. 2021 (วันเดียวกันมีประชามติกัญชาที่แพ้เฉียดฉิว 48.4% ต่อ 50.7%)',
      noteEn: 'Held alongside the 2020 general election; took effect Nov 2021 (a simultaneous cannabis referendum narrowly failed 48.4%–50.7%).'
    },
    {
      year: 2018, dateTh: '25 พ.ค. 2018', dateEn: '25 May 2018', cc: 'ie', flag: '../stats/flags/ie.svg',
      countryTh: 'ไอร์แลนด์', countryEn: 'Ireland', tag: 'rights',
      titleTh: 'ยกเลิกบทบัญญัติห้ามทำแท้งในรัฐธรรมนูญ (Repeal the Eighth)', titleEn: 'Repeal of the Eighth Amendment',
      yesLabelTh: 'ยกเลิก (Yes)', yesLabelEn: 'Yes (Repeal)', yesPct: 66.40,
      noLabelTh: 'คงไว้ (No)', noLabelEn: 'No (Retain)', noPct: 33.60,
      turnout: 64.13, passed: true,
      noteTh: 'ชนะถึง 39 จาก 40 เขตเลือกตั้ง หลังผ่านกระบวนการสมัชชาพลเมือง (Citizens’ Assembly)',
      noteEn: 'Carried 39 of 40 constituencies following recommendations from Ireland’s Citizens’ Assembly.'
    },
    {
      year: 2015, dateTh: '22 พ.ค. 2015', dateEn: '22 May 2015', cc: 'ie', flag: '../stats/flags/ie.svg',
      countryTh: 'ไอร์แลนด์', countryEn: 'Ireland', tag: 'rights',
      titleTh: 'รับรองการสมรสเท่าเทียมในรัฐธรรมนูญ', titleEn: 'Marriage Equality Referendum',
      yesLabelTh: 'เห็นชอบ (Yes)', yesLabelEn: 'Yes', yesPct: 62.07,
      noLabelTh: 'ไม่เห็นชอบ (No)', noLabelEn: 'No', noPct: 37.93,
      turnout: 60.52, passed: true,
      noteTh: 'ประเทศแรกของโลกที่รับรองการสมรสเพศเดียวกันผ่านการลงประชามติระดับชาติ',
      noteEn: 'First country in the world to legalize same-sex marriage via a national popular referendum.'
    },
    {
      year: 2017, dateTh: '16 เม.ย. 2017', dateEn: '16 Apr 2017', cc: 'tr', flag: '../stats/flags/tr.svg',
      countryTh: 'ตุรกี', countryEn: 'Turkey', tag: 'constitution',
      titleTh: 'แก้รัฐธรรมนูญเปลี่ยนจากระบบรัฐสภาเป็นระบบประธานาธิบดีบริหาร', titleEn: 'Constitutional Referendum (Presidential System)',
      yesLabelTh: 'เห็นชอบ (Evet)', yesLabelEn: 'Yes', yesPct: 51.41,
      noLabelTh: 'ไม่เห็นชอบ (Hayır)', noLabelEn: 'No', noPct: 48.59,
      turnout: 85.43, passed: true,
      noteTh: 'ยกเลิกตำแหน่งนายกรัฐมนตรีและรวมศูนย์อำนาจฝ่ายบริหารไว้ที่ประธานาธิบดี (เมืองใหญ่อย่างอิสตันบูล อังการา อิซเมียร์ โหวตไม่เห็นชอบ)',
      noteEn: 'Abolished the office of Prime Minister and shifted to an executive presidency, though Istanbul, Ankara, and Izmir voted No.'
    },
    {
      year: 2016, dateTh: '2 ต.ค. 2016', dateEn: '2 Oct 2016', cc: 'co', flag: '../stats/flags/co.svg',
      countryTh: 'โคลอมเบีย', countryEn: 'Colombia', tag: 'sovereignty',
      titleTh: 'ประชามติรับรองข้อตกลงสันติภาพกับกลุ่มกบฏ FARC', titleEn: 'Colombian Peace Agreement Referendum',
      yesLabelTh: 'เห็นชอบ (Sí)', yesLabelEn: 'Yes', yesPct: 49.79,
      noLabelTh: 'ไม่เห็นชอบ (No)', noLabelEn: 'No', noPct: 50.21,
      turnout: 37.43, passed: false,
      noteTh: 'แพ้พลิกล็อกห่างกันเพียง ~54,000 เสียง รัฐบาลจึงเจรจาปรับแก้ข้อตกลงใหม่และผ่านสภาคองเกรสในเดือน พ.ย. 2016',
      noteEn: 'Narrowly defeated by ~54,000 votes; a revised peace deal was subsequently ratified by Congress in Nov 2016.'
    },
    {
      year: 2015, dateTh: '5 ก.ค. 2015', dateEn: '5 Jul 2015', cc: 'gr', flag: '../stats/flags/gr.svg',
      countryTh: 'กรีซ', countryEn: 'Greece', tag: 'sovereignty',
      titleTh: 'ประชามติรับ/ปฏิเสธเงื่อนไขเงินกู้เจ้าหนี้ยุโรป (Grexit Crisis)', titleEn: 'Greek Bailout Referendum',
      yesLabelTh: 'รับเงื่อนไข (Nai)', yesLabelEn: 'Yes (Accept)', yesPct: 38.69,
      noLabelTh: 'ปฏิเสธ (Oxi)', noLabelEn: 'No (Reject)', noPct: 61.31,
      turnout: 62.50, passed: false,
      noteTh: 'ประชาชนโหวตปฏิเสธทุกแคว้น แต่ภายในสัปดาห์ต่อมารัฐบาลจำต้องยอมรับข้อตกลงเงินกู้รอบที่ 3 เพื่อคงสถานะสมาชิกยูโรโซน',
      noteEn: 'Voters decisively rejected creditor terms in every region, though Greece later signed a 3rd bailout to remain in the Eurozone.'
    }
  ],

  subnational: [
    {
      cc: 'us', flag: '../stats/flags/us.svg', countryTh: 'สหรัฐอเมริกา', countryEn: 'United States',
      scopeTh: 'ผู้ว่าการรัฐ 50 รัฐ + สภานิติบัญญัติรัฐ + นายกเทศมนตรี', scopeEn: '50 State Governors + State Legislatures + Mayors',
      cycleTh: 'วาระ 4 ปี (ยกเว้น VT และ NH วาระ 2 ปี) · ส่วนใหญ่เลือกพร้อมกลางเทอม', cycleEn: '4-yr terms (2-yr in VT & NH); most coincide with midterms',
      noteTh: 'ผู้ว่าการรัฐมีอำนาจบริหารตำรวจรัฐ กองกำลังพิทักษ์มาตุภูมิ (National Guard) งบประมาณรัฐ และสิทธิ์ยับยั้งกฎหมายรัฐโดยตรง',
      noteEn: 'Governors command state agencies, budgets, state National Guards, and veto power over state legislatures.'
    },
    {
      cc: 'jp', flag: '../stats/flags/jp.svg', countryTh: 'ญี่ปุ่น', countryEn: 'Japan',
      scopeTh: 'ผู้ว่าการจังหวัด 47 จังหวัด + นายกเทศมนตรี 1,718 แห่ง', scopeEn: '47 Prefectural Governors + 1,718 Municipal Mayors',
      cycleTh: 'เลือกตั้งท้องถิ่นรวมทุก 4 ปี (Unified Local Elections · เช่น ผู้ว่าฯ โตเกียว 2024)', cycleEn: 'Unified Local Elections every 4 yrs (e.g., Tokyo Gov. 2024)',
      noteTh: 'ผู้ว่าฯ จังหวัดและนายกเทศมนตรีมาจากการเลือกตั้งโดยตรงแบบ FPTP แยกอิสระจากสภาจังหวัด (คล้ายระบบเลือกผู้ว่าฯ กทม. ของไทย)',
      noteEn: 'Governors and mayors are directly elected via FPTP separately from local assemblies — comparable to Bangkok’s gubernatorial model.'
    },
    {
      cc: 'kr', flag: '../stats/flags/kr.svg', countryTh: 'เกาหลีใต้', countryEn: 'South Korea',
      scopeTh: 'ผู้ว่าฯ / นายกเทศมนตรีนคร 17 แห่ง (รวมกรุงโซล ปูซาน) + สภาท้องถิ่น', scopeEn: '17 Metro Mayors & Governors (Seoul, Busan, etc.)',
      cycleTh: 'เลือกตั้งท้องถิ่นพร้อมกันทั่วประเทศทุก 4 ปี (ล่าสุด มิ.ย. 2026)', cycleEn: 'Nationwide local elections every 4 yrs (latest Jun 2026)',
      noteTh: 'ใช้บัตร 7 ใบในวันเดียวเลือกทั้งผู้ว่าฯ มหานคร นายกเขต/เมือง สภาท้องถิ่น และผู้บริหารสำนักงานเขตการศึกษา',
      noteEn: 'Voters cast up to 7 ballots on a single day covering metro mayors, district heads, councils, and education superintendents.'
    },
    {
      cc: 'tw', flag: '../stats/flags/tw.svg', countryTh: 'ไต้หวัน', countryEn: 'Taiwan',
      scopeTh: 'เลือกตั้งท้องถิ่น 9-in-1 (ผู้ว่าฯ/นายกเทศมนตรี 22 นคร-เทศมณฑล)', scopeEn: 'Nine-in-One Local Elections (22 Cities & Counties)',
      cycleTh: 'ทุก 4 ปี (กลางเทอม ปธน. · เช่น 2022, 2026)', cycleEn: 'Every 4 years (midway through presidential term: 2022, 2026)',
      noteTh: 'เป็นมาตรวัดความนิยมรัฐบาลกลางที่สำคัญที่สุด โดยเฉพาะ 6 มหานครหลัก (ไทเป นิวไทเป เถาหยวน ไถจง ไถหนาน เกาสง)',
      noteEn: 'Serves as the primary midterm barometer, led by the six special municipalities (Taipei, New Taipei, Taoyuan, Taichung, Tainan, Kaohsiung).'
    },
    {
      cc: 'de', flag: '../stats/flags/de.svg', countryTh: 'เยอรมนี', countryEn: 'Germany',
      scopeTh: 'สภาแห่งรัฐ 16 รัฐ (Landtag) & มุขมนตรีรัฐ', scopeEn: '16 State Parliaments (Landtage) & Minister-Presidents',
      cycleTh: 'วาระ 5 ปี (เบรเมิน 4 ปี) · กระจายวันเลือกตั้งตลอดปี', cycleEn: '5-yr terms (4 yrs in Bremen), staggered across the calendar',
      noteTh: 'ผลเลือกตั้งรัฐเปลี่ยนดุลเสียงในสภาสูง (Bundesrat) ทันที ทำให้การเลือกตั้งรัฐส่งผลตรงต่อกฎหมายระดับชาติ',
      noteEn: 'State election outcomes immediately shift party balance in the federal Bundesrat, directly shaping national legislation.'
    },
    {
      cc: 'gb', flag: '../stats/flags/gb.svg', countryTh: 'สหราชอาณาจักร', countryEn: 'United Kingdom',
      scopeTh: 'สภาสกอตแลนด์/เวลส์/ไอร์แลนด์เหนือ + นายกเทศมนตรีลอนดอนและภูมิภาค', scopeEn: 'Devolved Parliaments (Scotland, Wales, NI) + Mayor of London',
      cycleTh: 'ทุก 4–5 ปี (ลอนดอน พ.ค. 2024 · สภาสกอตแลนด์/เวลส์ พ.ค. 2026)', cycleEn: 'Every 4–5 yrs (London May 2024; Scotland/Wales May 2026)',
      noteTh: 'สภาท้องถิ่นในสกอตแลนด์และเวลส์ใช้ระบบผสม AMS (สัดส่วนมากขึ้นกว่าสภาเวสต์มินสเตอร์) ขณะที่นายกเทศมนตรีลอนดอนคุมขนส่งและตำรวจนครบาล',
      noteEn: 'Scotland and Wales use proportional AMS systems, while the Mayor of London oversees TfL transport and the Metropolitan Police.'
    },
    {
      cc: 'br', flag: '../stats/flags/br.svg', countryTh: 'บราซิล', countryEn: 'Brazil',
      scopeTh: 'ผู้ว่าการรัฐ 27 แห่ง (พร้อม ปธน.) + นายกเทศมนตรี 5,570 เมือง', scopeEn: '27 State Governors + 5,570 Municipal Mayors',
      cycleTh: 'ผู้ว่าฯ ทุก 4 ปีพร้อม ปธน. (2022, 2026) · เทศบาลสลับทุก 2 ปี (2024)', cycleEn: 'Governors every 4 yrs with presidential vote; mayors staggered by 2 yrs',
      noteTh: 'ผู้ว่าฯ รัฐและนายกเทศมนตรีเมืองใหญ่ (>200,000 ผู้มีสิทธิ) ใช้ระบบ 2 รอบ หากไม่มีผู้ได้เกิน 50% ในรอบแรก',
      noteEn: 'Governors and mayors of cities with >200,000 voters use a two-round majority runoff system.'
    },
    {
      cc: 'in', flag: '../stats/flags/in.svg', countryTh: 'อินเดีย', countryEn: 'India',
      scopeTh: 'สภานิติบัญญัติรัฐ 28 รัฐ + 3 ดินแดนสหภาพ (Vidhan Sabha)', scopeEn: '28 State Assemblies + 3 Union Territories (Vidhan Sabha)',
      cycleTh: 'วาระ 5 ปี หมุนเวียนจัดเลือกตั้งเกือบทุกปี (เช่น มหาราษฏระ 2024, เดลี/พิหาร 2025, เบงกอล/ทมิฬนาฑู 2026)', cycleEn: '5-yr terms staggered year-round across India',
      noteTh: 'รัฐบาลรัฐบริหารตำรวจ สาธารณสุข และเกษตรกรรม และสมาชิกสภารัฐเป็นผู้เลือกตั้งสมาชิกสภาสูง (Rajya Sabha)',
      noteEn: 'State governments control policing, health, and agriculture, and MLAs elect the national upper house (Rajya Sabha).'
    }
  ]
};
