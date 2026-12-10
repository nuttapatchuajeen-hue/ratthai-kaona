/* ══════════════════════════════════════════════════════════════════════
   sats.js — ดาวเทียมรอบโลก (ชั้น "ดาวเทียม" ในแท็บมุมมอง)
     · ตำแหน่งคิดจากข้อมูลวงโคจร TLE ด้วยแบบจำลอง SGP4 (ไลบรารี satellite.js ใน app.js)
     · TLE ล่าสุดดึงผ่าน /api/tle (เซิร์ฟเวอร์ถาม CelesTrak ให้) ถ้าดึงไม่ได้ใช้ชุดที่อบไว้ท้ายไฟล์นี้
     · อัปเดตชุดที่อบไว้: node sat-snapshot.js  (เขียนทับเฉพาะบรรทัด SAT_TLE + ไฟล์ starlink.js)
   ช่อง:
     norad  = รหัสดาวเทียมในแค็ตตาล็อก NORAD · grp = กลุ่ม (SAT_GROUPS)
     nm     = ชื่อสั้นบนป้าย · full = ชื่อเต็มในแผงข้อมูล
     span   = ขนาดตัวดาวเทียมด้านที่ยาวที่สุดตอนกางแผงแล้ว (เมตร) ใช้ย่อ/ขยายโมเดลตามจริง
              spanEst = ไม่พบตัวเลขที่เผยแพร่ ใช้ค่าประมาณจากรูปทรงเพื่อวาดเท่านั้น (ไม่แสดงในแผงข้อมูล)
     mass   = มวลตอนปล่อย (กก.) · launch = วันปล่อย (UTC)
     model  = โมเดลสามมิติของ NASA (SAT_GLTF ใน app.js) · shape = แบบที่ปั้นเองด้วยโค้ด (ใช้ระหว่างรอ/เมื่อไม่มีโมเดล)
     point  = ท่าของตัวดาวเทียม: nadir = ด้านเครื่องมือหันลงโลก · zenith = หันออกจากโลก · sun = แผงโซลาร์หันเข้าดวงอาทิตย์
   ══════════════════════════════════════════════════════════════════════ */
'use strict';

const SAT_GROUPS = {
  station: { color: 0xffd98a, nm: { th: 'สถานีอวกาศ', en: 'Space station' } },
  scope:   { color: 0xc9a6ff, nm: { th: 'กล้องโทรทรรศน์อวกาศ', en: 'Space telescope' } },
  earth:   { color: 0x6fd6ff, nm: { th: 'ดาวเทียมสำรวจโลก', en: 'Earth-observing satellite' } },
  thai:    { color: 0xff9e6e, nm: { th: 'ดาวเทียมของไทย', en: 'Thai satellite' } }
};

const CYG_DESC = {
  th: 'หนึ่งในดาวเทียมจิ๋วชุด CYGNSS แปดดวงที่ปล่อยพร้อมกันเมื่อ 15 ธ.ค. 2559 (ยังโคจรอยู่เจ็ดดวง) แต่ละดวงหนักเพียง 29 กก. รับสัญญาณ GPS ที่สะท้อนจากผิวทะเลแล้วคำนวณความเร็วลมผิวน้ำ ทำงานได้แม้ใต้ฝนหนักกลางพายุหมุนเขตร้อน ซึ่งดาวเทียมแบบอื่นมองทะลุไม่ได้ ทั้งชุดกระจายกันอยู่ในวงโคจรเดียวกันเพื่อให้ผ่านพายุลูกเดียวกันได้บ่อย ตอนนี้วงโคจรค่อย ๆ ต่ำลงจนจะตกกลับสู่บรรยากาศในอีกไม่นาน',
  en: 'One of eight CYGNSS microsatellites launched together on 15 December 2016 (seven are still in orbit). Each weighs only 29 kg and listens for GPS signals reflected off the sea to work out surface wind speed — even under the heavy rain inside tropical cyclones, which blinds other satellites. They are spread around the same orbit so storms are revisited often. Their orbits are now sinking, and they will re-enter before long.'
};
const CYG = (n, norad) => ({
  id: 'cygnss' + n, norad, grp: 'earth', nm: { th: 'CYGNSS FM0' + n, en: 'CYGNSS FM0' + n },
  full: { th: 'CYGNSS FM0' + n + ' (ดาวเทียมวัดลมในพายุ)', en: 'CYGNSS FM0' + n },
  span: 1.65, mass: 29, launch: '2016-12-15', model: 'cygnss', shape: 'smallsat', point: 'nadir',
  op: { th: 'NASA · มหาวิทยาลัยมิชิแกน', en: 'NASA · University of Michigan' },
  origin: { th: 'Cyclone Global Navigation Satellite System — ระบบดาวเทียมนำทางสำหรับพายุไซโคลน', en: 'Cyclone Global Navigation Satellite System' },
  desc: CYG_DESC
});

const SATS = [
/* ── สถานีอวกาศ ───────────────────────────────────────────────────── */
{
  id: 'iss', norad: 25544, grp: 'station',
  nm: { th: 'สถานีอวกาศ ISS', en: 'ISS' }, full: { th: 'สถานีอวกาศนานาชาติ (ISS)', en: 'International Space Station' },
  span: 109, mass: 420000, launch: '1998-11-20', model: 'iss', shape: 'station', point: 'nadir',
  op: { th: 'NASA · รอสคอสมอส · ESA · JAXA · CSA', en: 'NASA · Roscosmos · ESA · JAXA · CSA' },
  desc: {
    th: 'ห้องทดลองที่มีคนอยู่ประจำตลอดเวลามาตั้งแต่ 2 พ.ย. 2543 ประกอบจากโมดูลของห้าหน่วยงานอวกาศ (สหรัฐฯ รัสเซีย ยุโรป ญี่ปุ่น แคนาดา) โคจรสูงราว 400 กม. วนรอบโลกทุก ~93 นาที หรือวันละราว 15.5 รอบ ด้วยความเร็ว 7.7 กม./วินาที มองเห็นด้วยตาเปล่าเป็นจุดสว่างเคลื่อนที่เร็วข้ามฟ้าช่วงหัวค่ำหรือก่อนรุ่ง NASA วางแผนปลดระวางและนำลงสู่มหาสมุทรแปซิฟิกราวปี 2573',
    en: 'Continuously crewed since 2 November 2000, assembled from modules built by five space agencies (US, Russia, Europe, Japan, Canada). It flies about 400 km up and circles Earth every ~93 minutes — about 15.5 orbits a day at 7.7 km/s — and is easy to spot by eye as a bright, fast-moving point after dusk or before dawn. NASA plans to retire it and steer it into the Pacific around 2030.'
  }
},
{
  id: 'tiangong', norad: 48274, grp: 'station',
  nm: { th: 'สถานีเทียนกง', en: 'Tiangong' }, full: { th: 'สถานีอวกาศเทียนกงของจีน', en: 'Tiangong space station' },
  span: 55.6, mass: 100000, launch: '2021-04-29', model: null, shape: 'tiangong', point: 'nadir',
  op: { th: 'สำนักงานวิศวกรรมอวกาศมีมนุษย์ของจีน (CMSA)', en: 'China Manned Space Agency (CMSA)' },
  origin: { th: '“เทียนกง” แปลว่า “วังสวรรค์”', en: '“Tiangong” means “Heavenly Palace”' },
  desc: {
    th: 'สถานีอวกาศของจีน รูปตัว T ประกอบจากโมดูลแกนกลางเทียนเหอ (ปล่อย 29 เม.ย. 2564) กับโมดูลทดลองเวิ่นเทียนและเมิ่งเทียน (2565) มีนักบินอวกาศประจำสามคน สลับเวรราวทุกหกเดือน โคจรสูงราว 380–390 กม. เอียง 41.5° จากศูนย์สูตร จึงผ่านเหนือประเทศไทยบ่อย มวลราว 100 ตันรวมยานที่มาเทียบท่า',
    en: 'China’s T-shaped station: the Tianhe core module (launched 29 April 2021) plus the Wentian and Mengtian lab modules (2022). Three taikonauts live aboard, rotating roughly every six months. It orbits 380–390 km up at a 41.5° inclination, so it passes over Thailand often, and weighs about 100 tonnes with visiting craft docked.'
  }
},
/* ── กล้องโทรทรรศน์อวกาศ ─────────────────────────────────────────── */
{
  id: 'hubble', norad: 20580, grp: 'scope',
  nm: { th: 'ฮับเบิล', en: 'Hubble' }, full: { th: 'กล้องโทรทรรศน์อวกาศฮับเบิล', en: 'Hubble Space Telescope' },
  span: 13.2, mass: 11110, launch: '1990-04-24', model: 'hubble', shape: 'scope', point: 'sun',
  op: { th: 'NASA · ESA', en: 'NASA · ESA' },
  origin: { th: 'ตั้งชื่อตามเอ็ดวิน ฮับเบิล ผู้พบว่าเอกภพกำลังขยายตัว', en: 'Named after Edwin Hubble, who found that the universe is expanding' },
  desc: {
    th: 'กล้องที่เปลี่ยนวิธีที่มนุษย์มองเอกภพ กระจกหลักกว้าง 2.4 ม. กระสวยอวกาศดิสคัฟเวอรีนำขึ้นไปเมื่อ 24 เม.ย. 2533 ภาพชุดแรกเบลอเพราะกระจกถูกขัดผิดรูปไปราว 2 ไมโครเมตร นักบินอวกาศขึ้นไปติดชุดเลนส์แก้ในปี 2536 และซ่อมบำรุงรวมห้าครั้งจนถึงปี 2552 ฮับเบิลช่วยวัดอัตราการขยายตัวของเอกภพ ตอนนี้วงโคจรค่อย ๆ ต่ำลงเพราะแรงต้านจากบรรยากาศชั้นบนที่เบาบาง',
    en: 'The telescope that changed how we see the universe. Its 2.4 m mirror went up aboard Space Shuttle Discovery on 24 April 1990; the first images were blurred because the mirror had been ground about 2 micrometres out of shape. Astronauts installed corrective optics in 1993 and serviced it five times through 2009. Hubble helped pin down how fast the universe expands; its orbit is now slowly sinking from the drag of the thin upper atmosphere.'
  }
},
{
  id: 'chandra', norad: 25867, grp: 'scope',
  nm: { th: 'จันทรา', en: 'Chandra' }, full: { th: 'หอดูดาวรังสีเอกซ์จันทรา', en: 'Chandra X-ray Observatory' },
  span: 19.5, mass: 4790, launch: '1999-07-23', model: 'chandra', shape: 'scope', point: 'sun',
  op: { th: 'NASA · หอดูดาวดาราศาสตร์ฟิสิกส์สมิทโซเนียน', en: 'NASA · Smithsonian Astrophysical Observatory' },
  origin: { th: 'ตั้งชื่อตามสุพรหมัณยัน จันทรเศขร นักฟิสิกส์ดาราศาสตร์รางวัลโนเบล', en: 'Named after Nobel laureate astrophysicist Subrahmanyan Chandrasekhar' },
  desc: {
    th: 'กล้องรังสีเอกซ์ที่คมชัดที่สุดที่เคยสร้าง กระสวยอวกาศโคลัมเบียนำขึ้นไปเมื่อ 23 ก.ค. 2542 ในภารกิจแรกของกระสวยที่ผู้บังคับการเป็นผู้หญิง คือ ไอลีน คอลลินส์ วงโคจรรีมาก ไกลโลกสุดกว่าหนึ่งในสามของทางไปดวงจันทร์ วนครบรอบราว 64 ชั่วโมง จึงอยู่พ้นแถบรังสีแวนอัลเลนได้เกือบตลอดรอบ ใช้ศึกษาหลุมดำ ซากซูเปอร์โนวา และก๊าซร้อนในกระจุกกาแล็กซี',
    en: 'The sharpest X-ray telescope ever built, carried up by Space Shuttle Columbia on 23 July 1999 on the first shuttle mission commanded by a woman, Eileen Collins. Its very elongated orbit reaches more than a third of the way to the Moon and takes about 64 hours, keeping it clear of the Van Allen radiation belts for most of each loop. It studies black holes, supernova remnants and the hot gas in galaxy clusters.'
  }
},
{
  id: 'fermi', norad: 33053, grp: 'scope',
  nm: { th: 'แฟร์มี', en: 'Fermi' }, full: { th: 'กล้องโทรทรรศน์อวกาศรังสีแกมมาแฟร์มี', en: 'Fermi Gamma-ray Space Telescope' },
  span: 15, mass: 4303, launch: '2008-06-11', model: 'fermi', shape: 'bus2', point: 'zenith',
  op: { th: 'NASA · กระทรวงพลังงานสหรัฐฯ', en: 'NASA · US Department of Energy' },
  origin: { th: 'ตั้งชื่อตามเอนรีโก แฟร์มี นักฟิสิกส์ผู้บุกเบิกฟิสิกส์พลังงานสูง', en: 'Named after physicist Enrico Fermi, a pioneer of high-energy physics' },
  desc: {
    th: 'กล้องรังสีแกมมาที่กวาดดูท้องฟ้าทั้งผืนทุกสามชั่วโมง ปล่อยเมื่อ 11 มิ.ย. 2551 มีเครื่องมือหลักสองชิ้น: LAT จับรังสีแกมมาพลังงานสูง และ GBM เฝ้าจับการระเบิดรังสีแกมมา ในปี 2560 GBM จับแสงวาบจากการชนกันของดาวนิวตรอนได้ราวสองวินาทีหลังคลื่นความโน้มถ่วงจากเหตุการณ์เดียวกันมาถึงโลก ด้านกล้องหันออกจากโลกตลอดเวลา',
    en: 'A gamma-ray telescope that scans the whole sky every three hours. Launched on 11 June 2008, it carries the Large Area Telescope for high-energy gamma rays and the Gamma-ray Burst Monitor. In 2017 the GBM caught the flash of a neutron-star collision about two seconds after the same event’s gravitational waves reached Earth. Its telescope side always faces away from Earth.'
  }
},
/* ── ดาวเทียมสำรวจโลก ─────────────────────────────────────────────── */
{
  id: 'terra', norad: 25994, grp: 'earth',
  nm: { th: 'เทอร์รา', en: 'Terra' }, full: { th: 'ดาวเทียมเทอร์รา (EOS AM-1)', en: 'Terra (EOS AM-1)' },
  span: 12, spanEst: true, mass: 5190, launch: '1999-12-18', model: 'terra', shape: 'bus', point: 'nadir',
  op: { th: 'NASA ร่วมกับญี่ปุ่นและแคนาดา', en: 'NASA with Japan and Canada' },
  origin: { th: 'terra แปลว่า “แผ่นดิน” ในภาษาละติน', en: '“Terra” is Latin for land, the Earth' },
  desc: {
    th: 'ดาวเทียมเรือธงของระบบสังเกตการณ์โลก (EOS) ของ NASA ปล่อยเมื่อ 18 ธ.ค. 2542 มีเครื่องมือห้าชิ้น (ASTER, CERES, MISR, MODIS, MOPITT) ภาพจาก MODIS ใช้ติดตามไฟป่า หมอกควัน ฝุ่น และสีของมหาสมุทรมากว่า 25 ปี เดิมผ่านเส้นศูนย์สูตรตอนสิบโมงครึ่งเช้าทุกวัน แต่เมื่อเชื้อเพลิงใกล้หมดก็ปล่อยให้วงโคจรค่อย ๆ ต่ำลงและเวลาที่ผ่านเลื่อนออกไป',
    en: 'Flagship of NASA’s Earth Observing System, launched on 18 December 1999 with five instruments (ASTER, CERES, MISR, MODIS and MOPITT). Its MODIS imagery has tracked wildfires, smoke, dust and ocean colour for more than 25 years. Terra used to cross the equator at 10:30 every morning; with its fuel nearly spent, its orbit is being allowed to sink and that crossing time to drift.'
  }
},
{
  id: 'aqua', norad: 27424, grp: 'earth',
  nm: { th: 'อควา', en: 'Aqua' }, full: { th: 'ดาวเทียมอควา (EOS PM-1)', en: 'Aqua (EOS PM-1)' },
  span: 16.7, mass: 3117, launch: '2002-05-04', model: 'aqua', shape: 'bus', point: 'nadir',
  op: { th: 'NASA ร่วมกับญี่ปุ่นและบราซิล', en: 'NASA with Japan and Brazil' },
  origin: { th: 'aqua แปลว่า “น้ำ” ในภาษาละติน', en: '“Aqua” is Latin for water' },
  desc: {
    th: 'พี่น้องของเทอร์รา ปล่อยเมื่อ 4 พ.ค. 2545 เน้นศึกษาวัฏจักรน้ำ ทั้งไอน้ำในอากาศ เมฆ ฝน หิมะ น้ำแข็งทะเล และอุณหภูมิผิวน้ำทะเล เดิมผ่านเส้นศูนย์สูตรช่วงบ่ายโมงครึ่ง และเป็นหัวขบวนของ “เอ-เทรน” กลุ่มดาวเทียมที่บินตามกันเป็นแถวเพื่อมองจุดเดียวกันในเวลาไล่เลี่ยกัน',
    en: 'Terra’s sibling, launched on 4 May 2002 to study the water cycle: water vapour, clouds, rain, snow, sea ice and sea-surface temperature. It crossed the equator at 13:30 and led the “A-Train”, a line of satellites flying one behind another to look at the same places minutes apart.'
  }
},
{
  id: 'landsat8', norad: 39084, grp: 'earth',
  nm: { th: 'แลนด์แซต 8', en: 'Landsat 8' }, full: { th: 'ดาวเทียมแลนด์แซต 8', en: 'Landsat 8' },
  span: 13, spanEst: true, mass: 2623, launch: '2013-02-11', model: 'landsat8', shape: 'bus', point: 'nadir',
  op: { th: 'NASA · สำนักงานสำรวจธรณีวิทยาสหรัฐฯ (USGS)', en: 'NASA · US Geological Survey' },
  desc: {
    th: 'ดาวเทียมถ่ายภาพผิวโลกของ NASA กับ USGS ปล่อยเมื่อ 11 ก.พ. 2556 ถ่ายภาพทั่วโลกซ้ำทุก 16 วันด้วยรายละเอียด 30 ม. พร้อมช่วงคลื่นความร้อน ภาพทุกภาพเปิดให้ดาวน์โหลดฟรี เป็นส่วนหนึ่งของบันทึกภาพผิวโลกต่อเนื่องที่ยาวที่สุดซึ่งเริ่มตั้งแต่ปี 2515',
    en: 'A land-imaging satellite run by NASA and the US Geological Survey, launched on 11 February 2013. It images the whole planet every 16 days at 30 m resolution plus thermal bands, and every scene is free to download — part of the longest continuous record of Earth’s surface, begun in 1972.'
  }
},
{
  id: 'landsat9', norad: 49260, grp: 'earth',
  nm: { th: 'แลนด์แซต 9', en: 'Landsat 9' }, full: { th: 'ดาวเทียมแลนด์แซต 9', en: 'Landsat 9' },
  span: 13, spanEst: true, mass: 2710, launch: '2021-09-27', model: 'landsat9', shape: 'bus', point: 'nadir',
  op: { th: 'NASA · สำนักงานสำรวจธรณีวิทยาสหรัฐฯ (USGS)', en: 'NASA · US Geological Survey' },
  desc: {
    th: 'ปล่อยเมื่อ 27 ก.ย. 2564 เกือบเป็นฝาแฝดของแลนด์แซต 8 แต่บินอยู่คนละฝั่งของวงโคจรเดียวกัน สองดวงรวมกันจึงถ่ายจุดเดิมบนโลกได้ทุก 8 วัน ภาพใช้ติดตามพื้นที่เพาะปลูก ป่าไม้ ธารน้ำแข็ง และการขยายตัวของเมือง รวมถึงในประเทศไทย',
    en: 'Launched on 27 September 2021, a near-twin of Landsat 8 flying on the opposite side of the same orbit, so together they revisit every spot on Earth every 8 days. Their images track crops, forests, glaciers and growing cities — Thailand included.'
  }
},
{
  id: 'snpp', norad: 37849, grp: 'earth',
  nm: { th: 'ซูโอมิ NPP', en: 'Suomi NPP' }, full: { th: 'ดาวเทียมซูโอมิ NPP', en: 'Suomi National Polar-orbiting Partnership' },
  span: 9, spanEst: true, mass: 2128, launch: '2011-10-28', model: 'snpp', shape: 'bus', point: 'nadir',
  op: { th: 'NASA · NOAA', en: 'NASA · NOAA' },
  origin: { th: 'ตั้งชื่อตามเวอร์เนอร์ อี. ซูโอมิ ผู้บุกเบิกอุตุนิยมวิทยาจากดาวเทียม', en: 'Named after Verner E. Suomi, a pioneer of satellite meteorology' },
  desc: {
    th: 'ดาวเทียมอุตุนิยมวิทยาวงโคจรขั้วโลกของ NASA กับ NOAA ปล่อยเมื่อ 28 ต.ค. 2554 เดิมสร้างเพื่อทดลองเครื่องมือรุ่นใหม่ แต่ถูกใช้พยากรณ์อากาศจริงมากว่าสิบปี กล้อง VIIRS ถ่ายภาพ “โลกยามค่ำคืน” ที่เห็นแสงไฟเมืองทั่วโลก และจับจุดความร้อนจากไฟป่า ซึ่งเป็นแหล่งข้อมูลหนึ่งของรายงานจุดความร้อนและหมอกควันในไทย',
    en: 'A polar-orbiting weather satellite from NASA and NOAA, launched on 28 October 2011 as a bridge for new instruments and used for real forecasting for over a decade. Its VIIRS camera made the famous “Earth at Night” city-lights maps and detects wildfire hot spots — one of the sources behind Thailand’s hot-spot and haze reports.'
  }
},
{
  id: 'noaa20', norad: 43013, grp: 'earth',
  nm: { th: 'NOAA-20', en: 'NOAA-20' }, full: { th: 'ดาวเทียม NOAA-20 (JPSS-1)', en: 'NOAA-20 (JPSS-1)' },
  span: 9, spanEst: true, mass: 2540, launch: '2017-11-18', model: 'snpp', shape: 'bus', point: 'nadir',
  op: { th: 'NOAA · NASA', en: 'NOAA · NASA' },
  desc: {
    th: 'ดาวเทียมดวงแรกของโครงการ JPSS (สร้างในชื่อ JPSS-1) ปล่อยเมื่อ 18 พ.ย. 2560 ใช้แบบเดียวกับซูโอมิ NPP และบินในวงโคจรเดียวกันห่างกันราวครึ่งรอบ ข้อมูลไมโครเวฟกับอินฟราเรดจากดาวเทียมกลุ่มนี้เป็นข้อมูลนำเข้าที่มีค่าที่สุดอย่างหนึ่งของแบบจำลองพยากรณ์อากาศทั่วโลก (โมเดลสามมิติใช้ของซูโอมิ NPP ซึ่งหน้าตาเหมือนกัน)',
    en: 'First of the JPSS series (built as JPSS-1), launched on 18 November 2017. It shares Suomi NPP’s design and flies in the same orbit about half a revolution away. Microwave and infrared soundings from this family are among the most valuable inputs to global weather-forecast models. (The 3-D model shown is Suomi NPP’s, which looks the same.)'
  }
},
{
  id: 'noaa21', norad: 54234, grp: 'earth',
  nm: { th: 'NOAA-21', en: 'NOAA-21' }, full: { th: 'ดาวเทียม NOAA-21 (JPSS-2)', en: 'NOAA-21 (JPSS-2)' },
  span: 9, spanEst: true, mass: 2930, launch: '2022-11-10', model: null, shape: 'bus', point: 'nadir',
  op: { th: 'NOAA · NASA', en: 'NOAA · NASA' },
  desc: {
    th: 'ดาวเทียมดวงที่สองของ JPSS (สร้างในชื่อ JPSS-2) ปล่อยเมื่อ 10 พ.ย. 2565 จากฐานทัพอวกาศแวนเดนเบิร์ก พร้อมแผ่นกันความร้อนแบบเป่าลมทดลอง LOFTID ที่ขึ้นไปในเที่ยวเดียวกัน ใช้โครง LEOStar-3 ของนอร์ทรอป กรัมแมน จึงหน้าตาต่างจากซูโอมิ NPP แต่มีเครื่องมือชุดเดียวกัน',
    en: 'Second of the JPSS series (built as JPSS-2), launched from Vandenberg on 10 November 2022 together with NASA’s LOFTID inflatable heat-shield test. It uses Northrop Grumman’s LEOStar-3 bus, so it looks different from Suomi NPP, but carries the same set of instruments.'
  }
},
{
  id: 'jason3', norad: 41240, grp: 'earth',
  nm: { th: 'เจสัน-3', en: 'Jason-3' }, full: { th: 'ดาวเทียมวัดระดับน้ำทะเลเจสัน-3', en: 'Jason-3' },
  span: 10, mass: 553, launch: '2016-01-17', model: 'jason', shape: 'bus2', point: 'nadir',
  op: { th: 'NOAA · NASA · EUMETSAT · CNES', en: 'NOAA · NASA · EUMETSAT · CNES' },
  desc: {
    th: 'ดาวเทียมวัดระดับน้ำทะเลด้วยเรดาร์ ปล่อยเมื่อ 17 ม.ค. 2559 เป็นความร่วมมือของสหรัฐฯ (NOAA, NASA) กับยุโรป (EUMETSAT, CNES) วัดความสูงผิวทะเลแม่นระดับเซนติเมตร ต่อจากบันทึกที่เริ่มตั้งแต่ปี 2535 ซึ่งแสดงว่าระดับน้ำทะเลเฉลี่ยของโลกสูงขึ้นแล้วราว 10 ซม. (โมเดลสามมิติใช้ของเจสัน-2 ซึ่งสร้างบนโครงแบบเดียวกัน)',
    en: 'A radar-altimeter satellite launched on 17 January 2016 by the US (NOAA, NASA) and Europe (EUMETSAT, CNES). It measures sea-surface height to within centimetres, extending a record begun in 1992 that shows global mean sea level has risen by about 10 cm. (The 3-D model shown is Jason-2’s, built on the same platform.)'
  }
},
{
  id: 'sentinel6a', norad: 46984, grp: 'earth',
  nm: { th: 'เซนติเนล-6A', en: 'Sentinel-6A' }, full: { th: 'เซนติเนล-6 ไมเคิล ไฟรลิช', en: 'Sentinel-6 Michael Freilich' },
  span: 5.13, mass: 1192, launch: '2020-11-21', model: 'sentinel6', shape: 'bus2', point: 'nadir',
  op: { th: 'ESA · EUMETSAT · NASA · NOAA (โครงการโคเปอร์นิคัสของสหภาพยุโรป)', en: 'ESA · EUMETSAT · NASA · NOAA (EU Copernicus)' },
  origin: { th: 'ตั้งชื่อตามไมเคิล ไฟรลิช อดีตผู้อำนวยการฝ่ายวิทยาศาสตร์โลกของ NASA', en: 'Named after Michael Freilich, former director of NASA’s Earth Science Division' },
  desc: {
    th: 'ดาวเทียมวัดระดับน้ำทะเลรุ่นใหม่ที่รับช่วงต่อจากเจสัน-3 ปล่อยเมื่อ 21 พ.ย. 2563 เป็นงานร่วมของยุโรปกับสหรัฐฯ บินสูงราว 1,340 กม. วัดความสูงผิวทะเลเกือบทั้งมหาสมุทรที่ไม่มีน้ำแข็งปกคลุมทุก 10 วัน และใช้สัญญาณ GPS ที่ผ่านบรรยากาศวัดอุณหภูมิกับความชื้นของอากาศไปด้วย',
    en: 'The next-generation sea-level satellite that took over from Jason-3, launched on 21 November 2020 by Europe and the US. Flying about 1,340 km up, it maps the height of almost the entire ice-free ocean every 10 days, and uses GPS signals passing through the atmosphere to measure air temperature and humidity as well.'
  }
},
{
  id: 'sentinel6b', norad: 66514, grp: 'earth',
  nm: { th: 'เซนติเนล-6B', en: 'Sentinel-6B' }, full: { th: 'ดาวเทียมเซนติเนล-6B', en: 'Sentinel-6B' },
  span: 5.13, mass: 1192, launch: '2025-11-17', model: 'sentinel6', shape: 'bus2', point: 'nadir',
  op: { th: 'ESA · EUMETSAT · NASA · NOAA (โครงการโคเปอร์นิคัสของสหภาพยุโรป)', en: 'ESA · EUMETSAT · NASA · NOAA (EU Copernicus)' },
  desc: {
    th: 'ฝาแฝดของเซนติเนล-6A ปล่อยเมื่อ 17 พ.ย. 2568 เพื่อให้บันทึกระดับน้ำทะเลที่เริ่มตั้งแต่ปี 2535 ต่อเนื่องไปจนถึงทศวรรษ 2570 ช่วงแรกบินตามหลังดวง A ในวงโคจรเดียวกันเพื่อเทียบค่าของสองดวงให้ตรงกันก่อนรับช่วงต่อ',
    en: 'The identical twin of Sentinel-6A, launched on 17 November 2025 to carry the sea-level record that began in 1992 into the 2030s. At first it flies just behind 6A in the same orbit so the two can be cross-calibrated before the hand-over.'
  }
},
{
  id: 'icesat2', norad: 43613, grp: 'earth',
  nm: { th: 'ICESat-2', en: 'ICESat-2' }, full: { th: 'ดาวเทียมวัดน้ำแข็งด้วยเลเซอร์ ICESat-2', en: 'Ice, Cloud and land Elevation Satellite-2' },
  span: 10, mass: 1514, launch: '2018-09-15', model: 'icesat2', shape: 'bus', point: 'nadir',
  op: { th: 'NASA', en: 'NASA' },
  desc: {
    th: 'ดาวเทียมวัดความสูงด้วยเลเซอร์ ปล่อยเมื่อ 15 ก.ย. 2561 เครื่อง ATLAS ยิงพัลส์เลเซอร์สีเขียววินาทีละ 10,000 ครั้ง แยกเป็นหกลำ แล้วจับเวลาที่โฟตอนสะท้อนกลับมา จึงวัดความหนาของแผ่นน้ำแข็ง น้ำแข็งทะเล ความสูงของต้นไม้ ไปจนถึงความลึกของน้ำตื้นชายฝั่งได้ละเอียดระดับเซนติเมตร',
    en: 'A laser-altimetry satellite launched on 15 September 2018. Its ATLAS instrument fires green laser pulses 10,000 times a second, split into six beams, and times the photons that bounce back — measuring ice sheets, sea ice, tree heights and even shallow coastal water depths down to centimetres.'
  }
},
{
  id: 'smap', norad: 40376, grp: 'earth',
  nm: { th: 'SMAP', en: 'SMAP' }, full: { th: 'ดาวเทียมวัดความชื้นในดิน SMAP', en: 'Soil Moisture Active Passive' },
  span: 9.7, spanEst: true, mass: 944, launch: '2015-01-31', model: null, shape: 'smap', point: 'nadir',
  op: { th: 'NASA', en: 'NASA' },
  desc: {
    th: 'ดาวเทียมวัดความชื้นในดิน ปล่อยเมื่อ 31 ม.ค. 2558 จุดเด่นคือจานตาข่ายกว้าง 6 ม. ที่หมุนนาทีละราว 14.6 รอบ กวาดแนวภาพกว้างราว 1,000 กม. จึงวัดความชื้นของดินชั้นบน 5 ซม. ได้ทั่วโลกทุก 2–3 วัน ใช้เตือนภัยแล้ง น้ำท่วม และคาดผลผลิตการเกษตร เรดาร์ของดาวเสียไปตั้งแต่ปี 2558 แต่เครื่องวัดคลื่นไมโครเวฟยังทำงาน',
    en: 'A soil-moisture satellite launched on 31 January 2015. Its signature 6 m mesh antenna spins at about 14.6 revolutions per minute, sweeping a swath about 1,000 km wide to map moisture in the top 5 cm of soil worldwide every 2–3 days — used for drought, flood and crop forecasts. Its radar failed in 2015, but the microwave radiometer still works.'
  }
},
{
  id: 'gpm', norad: 39574, grp: 'earth',
  nm: { th: 'GPM', en: 'GPM' }, full: { th: 'ดาวเทียมหลักของภารกิจวัดฝนทั่วโลก (GPM)', en: 'GPM Core Observatory' },
  span: 13, mass: 3850, launch: '2014-02-27', model: 'gpm', shape: 'bus2', point: 'nadir',
  op: { th: 'NASA · JAXA', en: 'NASA · JAXA' },
  desc: {
    th: 'ดาวเทียมหลักของภารกิจวัดฝนทั่วโลกระหว่าง NASA กับ JAXA ปล่อยเมื่อ 27 ก.พ. 2557 จากศูนย์อวกาศทาเนงาชิมะ ประเทศญี่ปุ่น เรดาร์สองความถี่มองเห็นฝนและหิมะเป็นสามมิติ และใช้เป็นมาตรฐานเทียบให้ดาวเทียมพันธมิตรอีกหลายดวง จนได้แผนที่ฝนทั่วโลกทุกครึ่งชั่วโมง (IMERG)',
    en: 'Core of the NASA–JAXA Global Precipitation Measurement mission, launched on 27 February 2014 from Tanegashima, Japan. Its dual-frequency radar sees rain and snow in 3-D and calibrates a whole constellation of partner satellites, yielding global rainfall maps every half hour (IMERG).'
  }
},
{
  id: 'oco2', norad: 40059, grp: 'earth',
  nm: { th: 'OCO-2', en: 'OCO-2' }, full: { th: 'ดาวเทียมวัดคาร์บอนไดออกไซด์ OCO-2', en: 'Orbiting Carbon Observatory-2' },
  span: 9, spanEst: true, mass: 454, launch: '2014-07-02', model: 'oco2', shape: 'bus2', point: 'nadir',
  op: { th: 'NASA', en: 'NASA' },
  desc: {
    th: 'ดาวเทียมวัดคาร์บอนไดออกไซด์ในอากาศ ปล่อยเมื่อ 2 ก.ค. 2557 แทนดวงแรก (OCO) ที่สูญหายเพราะจรวดล้มเหลวเมื่อปี 2552 สเปกโตรมิเตอร์แยกแสงอาทิตย์ที่สะท้อนจากผิวโลก วัด CO₂ ได้ละเอียดราว 1 ส่วนในล้านส่วน จึงเห็นว่าโลกปล่อยและดูดซับคาร์บอนที่ไหนบ้าง',
    en: 'A carbon-dioxide mapper launched on 2 July 2014 to replace the original OCO, lost to a launch failure in 2009. Its spectrometers split sunlight reflected from Earth’s surface to measure CO₂ to about one part per million, revealing where the planet emits and absorbs carbon.'
  }
},
CYG(1, 41887), CYG(2, 41886), CYG(3, 41891), CYG(4, 41885), CYG(5, 41884), CYG(7, 41890), CYG(8, 41888),
{
  id: 'swot', norad: 54754, grp: 'earth',
  nm: { th: 'SWOT', en: 'SWOT' }, full: { th: 'ดาวเทียมสำรวจน้ำผิวดินและมหาสมุทร SWOT', en: 'Surface Water and Ocean Topography' },
  span: 15, mass: 2200, launch: '2022-12-16', model: null, shape: 'swot', point: 'nadir',
  op: { th: 'NASA · CNES (ฝรั่งเศส)', en: 'NASA · CNES (France)' },
  desc: {
    th: 'NASA กับองค์การอวกาศฝรั่งเศสปล่อยเมื่อ 16 ธ.ค. 2565 เรดาร์ KaRIn มีเสาอากาศสองชุดที่ปลายก้านห่างกัน 10 ม. วัดความสูงผิวน้ำเป็นแถบกว้าง 120 กม. เป็นการสำรวจระดับน้ำในแม่น้ำและทะเลสาบทั่วโลกจากอวกาศครั้งแรก รวมถึงแม่น้ำโขงและแม่น้ำเจ้าพระยา',
    en: 'Launched by NASA and France’s CNES on 16 December 2022. Its KaRIn radar has two antennas at the ends of a 10 m mast and maps water heights across a 120 km-wide swath — the first global survey of river and lake levels from space, the Mekong and Chao Phraya included.'
  }
},
{
  id: 'pace', norad: 58928, grp: 'earth',
  nm: { th: 'PACE', en: 'PACE' }, full: { th: 'ดาวเทียมศึกษาแพลงก์ตอน ละอองลอย และเมฆ PACE', en: 'Plankton, Aerosol, Cloud, ocean Ecosystem' },
  span: 6, spanEst: true, mass: 1700, launch: '2024-02-08', model: null, shape: 'bus', point: 'nadir',
  op: { th: 'NASA', en: 'NASA' },
  desc: {
    th: 'ดาวเทียมศึกษาแพลงก์ตอน ละอองลอย เมฆ และระบบนิเวศมหาสมุทรของ NASA ปล่อยเมื่อ 8 ก.พ. 2567 กล้อง OCI แยกแสงได้ต่อเนื่องตั้งแต่อัลตราไวโอเลตถึงอินฟราเรดใกล้กว่า 200 ช่วงคลื่น จึงบอกได้ว่าแพลงก์ตอนพืชที่กำลังบานในทะเลเป็นชนิดไหน ไม่ใช่แค่ว่ามีมากหรือน้อย',
    en: 'NASA’s Plankton, Aerosol, Cloud, ocean Ecosystem satellite, launched on 8 February 2024. Its Ocean Color Instrument records a continuous spectrum of more than 200 wavelengths from ultraviolet to near-infrared, so it can tell which kinds of phytoplankton are blooming — not just how much.'
  }
},
{
  id: 'nisar', norad: 65053, grp: 'earth',
  nm: { th: 'NISAR', en: 'NISAR' }, full: { th: 'ดาวเทียมเรดาร์ NISAR (NASA–อินเดีย)', en: 'NASA-ISRO Synthetic Aperture Radar' },
  span: 16, spanEst: true, mass: 2380, launch: '2025-07-30', model: null, shape: 'nisar', point: 'nadir',
  op: { th: 'NASA · องค์การวิจัยอวกาศอินเดีย (ISRO)', en: 'NASA · Indian Space Research Organisation' },
  desc: {
    th: 'ดาวเทียมเรดาร์ร่วมระหว่าง NASA กับองค์การวิจัยอวกาศอินเดีย ปล่อยเมื่อ 30 ก.ค. 2568 จากศรีหริโกฏา จานสะท้อนแบบตาข่ายกว้าง 12 ม. เป็นจานเรดาร์ใหญ่ที่สุดที่ NASA เคยส่งขึ้นไป เรดาร์สองความถี่ (L และ S) จับการเคลื่อนตัวของพื้นดินได้ระดับเซนติเมตร ใช้ติดตามแผ่นดินไหว ดินถล่ม แผ่นดินทรุด และธารน้ำแข็ง ครอบคลุมพื้นดินและน้ำแข็งเกือบทั้งโลกทุก 12 วัน',
    en: 'A joint radar satellite from NASA and the Indian Space Research Organisation, launched on 30 July 2025 from Sriharikota. Its 12 m mesh reflector is the largest radar reflector NASA has ever launched. Two radars (L-band and S-band) detect ground motion down to centimetres — earthquakes, landslides, subsidence and glaciers — covering nearly all of Earth’s land and ice every 12 days.'
  }
},
/* ── ดาวเทียมของไทย ───────────────────────────────────────────────── */
{
  id: 'theos', norad: 33396, grp: 'thai',
  nm: { th: 'ไทยโชต (THEOS)', en: 'THEOS' }, full: { th: 'ดาวเทียมไทยโชต (THEOS)', en: 'THEOS (Thaichote)' },
  span: 5, spanEst: true, mass: 750, launch: '2008-10-01', model: null, shape: 'theos', point: 'nadir',
  op: { th: 'สำนักงานพัฒนาเทคโนโลยีอวกาศและภูมิสารสนเทศ (สทอภ.)', en: 'GISTDA (Geo-Informatics and Space Technology Development Agency)' },
  origin: { th: 'ชื่อ “ไทยโชต” เป็นชื่อพระราชทานจากในหลวงรัชกาลที่ 9 · THEOS ย่อมาจาก Thailand Earth Observation System', en: 'Its Thai name, Thaichote, was bestowed by King Bhumibol (Rama IX); THEOS stands for Thailand Earth Observation System' },
  desc: {
    th: 'ดาวเทียมสำรวจทรัพยากรดวงแรกของไทย ปล่อยเมื่อ 1 ต.ค. 2551 ด้วยจรวดนีเปอร์จากฐานยาสนี ประเทศรัสเซีย สร้างโดยบริษัท EADS Astrium ของฝรั่งเศส ถ่ายภาพขาวดำละเอียด 2 ม. และภาพสี 15 ม. ใช้ทำแผนที่และติดตามน้ำท่วม ไฟป่า และพื้นที่เกษตรของไทยมาตลอด ใช้งานเกินอายุออกแบบ 5 ปีไปมาก',
    en: 'Thailand’s first Earth-observation satellite, launched on 1 October 2008 on a Dnepr rocket from Yasny, Russia. Built by EADS Astrium in France, it takes 2 m black-and-white and 15 m colour images used for mapping and for tracking Thai floods, fires and farmland — long past its five-year design life.'
  }
},
{
  id: 'theos2', norad: 58016, grp: 'thai',
  nm: { th: 'THEOS-2', en: 'THEOS-2' }, full: { th: 'ดาวเทียม THEOS-2', en: 'THEOS-2' },
  span: 4, spanEst: true, mass: 425, launch: '2023-10-09', model: null, shape: 'theos', point: 'nadir',
  op: { th: 'สำนักงานพัฒนาเทคโนโลยีอวกาศและภูมิสารสนเทศ (สทอภ.)', en: 'GISTDA (Geo-Informatics and Space Technology Development Agency)' },
  desc: {
    th: 'ดาวเทียมสำรวจโลกดวงที่สองของ สทอภ. ปล่อยเมื่อ 9 ต.ค. 2566 ด้วยจรวดเวกาจากเฟรนช์เกียนา สร้างโดยแอร์บัสพร้อมถ่ายทอดเทคโนโลยีให้วิศวกรไทยที่ร่วมงาน ถ่ายภาพละเอียด 0.5 ม. ใช้ทำแผนที่ ติดตามภัยพิบัติ การเกษตร และการใช้ที่ดิน',
    en: 'GISTDA’s second Earth-observation satellite, launched on 9 October 2023 on a Vega rocket from French Guiana. Built by Airbus with technology transfer to Thai engineers on the project, it takes 0.5 m-resolution images for mapping, disaster monitoring, agriculture and land use.'
  }
},
{
  id: 'thaicom4', norad: 28786, grp: 'thai',
  nm: { th: 'ไทยคม 4', en: 'Thaicom 4' }, full: { th: 'ไทยคม 4 (ไอพีสตาร์)', en: 'Thaicom 4 (IPSTAR)' },
  span: 26, mass: 6486, launch: '2005-08-11', model: 'ssl1300', shape: 'geo', point: 'nadir',
  op: { th: 'บริษัท ไทยคม จำกัด (มหาชน)', en: 'Thaicom PCL' },
  origin: { th: 'ไทยคม ย่อมาจาก Thai Communications', en: '“Thaicom” is short for Thai Communications' },
  desc: {
    th: 'ดาวเทียมสื่อสารไอพีสตาร์ ปล่อยเมื่อ 11 ส.ค. 2548 ด้วยจรวดอาริอาน 5 หนัก 6,486 กก. เป็นดาวเทียมสื่อสารเชิงพาณิชย์ที่หนักที่สุดในโลกตอนนั้น และเป็นดาวเทียมอินเทอร์เน็ตความจุสูงดวงแรก ๆ ของโลก เคยประจำที่ลองจิจูด 119.5° ตะวันออก ข้อมูลวงโคจรปลายปี 2569 แสดงว่าถูกยกขึ้นไปอยู่สูงกว่าวงโคจรค้างฟ้าราว 300 กม. ซึ่งเป็น “วงโคจรสุสาน” สำหรับดาวเทียมที่ปลดระวาง จึงค่อย ๆ เลื่อนไปทางตะวันตกวันละราว 4°',
    en: 'The IPSTAR broadband satellite, launched on 11 August 2005 on an Ariane 5. At 6,486 kg it was the heaviest commercial communications satellite yet launched, and one of the first high-throughput internet satellites. It used to sit at 119.5° East; orbit data from late 2026 show it raised about 300 km above the geostationary belt — the “graveyard orbit” for retired satellites — so it now drifts west by about 4° a day.'
  }
},
{
  id: 'thaicom6', norad: 39500, grp: 'thai',
  nm: { th: 'ไทยคม 6', en: 'Thaicom 6' }, full: { th: 'ดาวเทียมไทยคม 6', en: 'Thaicom 6' },
  span: 22, spanEst: true, mass: 3325, launch: '2014-01-06', model: null, shape: 'geo', point: 'nadir',
  op: { th: 'บริษัท ไทยคม จำกัด (มหาชน)', en: 'Thaicom PCL' },
  desc: {
    th: 'ดาวเทียมสื่อสารของไทยคม ปล่อยเมื่อ 6 ม.ค. 2557 ด้วยจรวดฟัลคอน 9 ของสเปซเอ็กซ์ ซึ่งเป็นภารกิจแรก ๆ ที่สเปซเอ็กซ์ส่งดาวเทียมขึ้นสู่วงโคจรค้างฟ้า ให้บริการโทรทัศน์และการสื่อสารในเอเชียและแอฟริกา ประจำที่ลองจิจูด 78.5° ตะวันออก',
    en: 'A Thaicom communications satellite launched on 6 January 2014 on a SpaceX Falcon 9 — one of SpaceX’s first missions to geostationary orbit. It serves television and communications across Asia and Africa from 78.5° East.'
  }
},
{
  id: 'thaicom7', norad: 40141, grp: 'thai',
  nm: { th: 'ไทยคม 7', en: 'Thaicom 7' }, full: { th: 'ไทยคม 7 (เอเชียแซต 6)', en: 'Thaicom 7 (AsiaSat 6)' },
  span: 26, spanEst: true, mass: 3700, launch: '2014-09-07', model: 'ssl1300', shape: 'geo', point: 'nadir',
  op: { th: 'เอเชียแซต · ไทยคม', en: 'AsiaSat · Thaicom' },
  desc: {
    th: 'ดาวเทียมดวงเดียวที่มีสองชื่อ คือ เอเชียแซต 6 กับไทยคม 7 ปล่อยเมื่อ 7 ก.ย. 2557 ด้วยจรวดฟัลคอน 9 ช่องสัญญาณย่าน C แบ่งกันใช้ระหว่างเอเชียแซตกับไทยคม ประจำที่ลองจิจูด 120° ตะวันออก สร้างบนโครง SSL 1300 แบบเดียวกับไทยคม 4',
    en: 'One satellite with two names: AsiaSat 6 and Thaicom 7. Launched on 7 September 2014 on a Falcon 9, its C-band capacity is shared between AsiaSat and Thaicom. It sits at 120° East and is built on the same SSL 1300 platform as Thaicom 4.'
  }
},
{
  id: 'thaicom8', norad: 41552, grp: 'thai',
  nm: { th: 'ไทยคม 8', en: 'Thaicom 8' }, full: { th: 'ดาวเทียมไทยคม 8', en: 'Thaicom 8' },
  span: 22, spanEst: true, mass: 3100, launch: '2016-05-27', model: null, shape: 'geo', point: 'nadir',
  op: { th: 'บริษัท ไทยคม จำกัด (มหาชน)', en: 'Thaicom PCL' },
  desc: {
    th: 'ดาวเทียมสื่อสารของไทยคม ปล่อยเมื่อ 27 พ.ค. 2559 ด้วยจรวดฟัลคอน 9 ซึ่งท่อนแรกของจรวดเที่ยวนั้นกลับลงจอดบนเรือโดรนกลางทะเลได้สำเร็จ ให้บริการโทรทัศน์ย่าน Ku ครอบคลุมไทย อินเดีย และแอฟริกา ประจำที่ลองจิจูด 78.5° ตะวันออก ร่วมตำแหน่งกับไทยคม 6',
    en: 'A Thaicom communications satellite launched on 27 May 2016 on a Falcon 9 whose first stage then landed on a drone ship at sea. It provides Ku-band television over Thailand, India and Africa from 78.5° East, co-located with Thaicom 6.'
  }
}
];

/* ข้อมูลวงโคจรสำรอง (อบไว้) — เขียนทับด้วย node sat-snapshot.js เท่านั้น */
const SAT_TLE = {"at":1796819707752,"src":"CelesTrak","tle":{
  "20580":["1 20580U 90037B   26343.09162096  .00006860  00000+0  20448-3 0  9995","2 20580  28.4749 323.5450 0001773 292.4776  67.5633 15.32566167815419"],
  "25544":["1 25544U 98067A   26342.93840586  .00007265  00000+0  13607-3 0  9999","2 25544  51.6296 155.2355 0007295 109.3959 250.7819 15.49794853598847"],
  "25867":["1 25867U 99040B   26343.91280100  .00000607  00000+0  00000+0 0  9990","2 25867  58.5503 112.1841 7564901 308.4139   0.3952  0.37796061 17998"],
  "25994":["1 25994U 99068A   26343.25658951  .00000342  00000+0  77014-4 0  9991","2 25994  97.9229  25.6571 0002558 137.7396 296.3412 14.62038433435172"],
  "27424":["1 27424U 02022A   26343.24716491  .00000713  00000+0  15107-3 0  9994","2 27424  98.4519 316.2632 0001648  93.8763  31.4827 14.62312138308855"],
  "28786":["1 28786U 05028A   26343.24626134 -.00000100  00000+0  00000+0 0  9992","2 28786   0.6947  83.6099 0001233 250.5534 201.4552  0.99119841 54007"],
  "33053":["1 33053U 08029A   26342.94415142  .00003371  00000+0  11879-3 0  9992","2 33053  25.5831  70.3046 0007587 227.5066 132.4832 15.24763209 22382"],
  "33396":["1 33396U 08049A   26343.33220338  .00000107  00000+0  70174-4 0  9997","2 33396  98.5353  34.7133 0001128  98.4470 261.6835 14.20153484942822"],
  "37849":["1 37849U 11061A   26343.30247480  .00002037  00000+0  16669-3 0  9998","2 37849  98.8159 283.5856 0262163 234.8834 122.7548 14.77715477783313"],
  "39084":["1 39084U 13008A   26343.27002016  .00000290  00000+0  74517-4 0  9990","2 39084  98.2121  51.1388 0001205  92.5314 267.6022 14.57106740723391"],
  "39500":["1 39500U 14002A   26343.31012617 -.00000104  00000+0  00000+0 0  9997","2 39500   0.0666 127.9097 0001637 109.8951  30.3697  1.00271072 47214"],
  "39574":["1 39574U 14009C   26343.25084457  .00010155  00000+0  21767-3 0  9992","2 39574  64.9712  81.5144 0010758 267.4096  92.5813 15.45162090724854"],
  "40059":["1 40059U 14035A   26343.26208815  .00000360  00000+0  89954-4 0  9998","2 40059  98.2215 282.0287 0001491  83.5453 276.5915 14.57080119661542"],
  "40141":["1 40141U 14052A   26343.26818815 -.00000345  00000+0  00000+0 0  9990","2 40141   0.0412  76.5560 0000360 165.5486  52.3789  1.00271009 44835"],
  "40376":["1 40376U 15003A   26343.25906877  .00000362  00000+0  79055-4 0  9991","2 40376  98.1292 347.8990 0001383  82.6120 277.5239 14.63370501633228"],
  "41240":["1 41240U 16002A   26343.30370847 -.00000075  00000+0 -49013-4 0  9994","2 41240  66.0399 117.6658 0007840 268.6547  91.3574 12.87625521509795"],
  "41552":["1 41552U 16031A   26343.29947892 -.00000105  00000+0  00000+0 0  9991","2 41552   0.0706  49.6153 0002696 277.8387 296.9332  1.00271328 38475"],
  "41884":["1 41884U 16078A   26342.80611818  .00036047  00000+0  34648-3 0  9994","2 41884  34.9522 177.2884 0006494  10.0241 350.0615 15.65475707556058"],
  "41885":["1 41885U 16078B   26342.69873435  .00063342  00000+0  41831-3 0  9997","2 41885  34.9278 134.1550 0005099  65.7234 294.4027 15.74379393556397"],
  "41886":["1 41886U 16078C   26342.72634362  .00123325  00000+0  46551-3 0  9998","2 41886  34.9353 119.0108 0005764  66.1410 293.9927 15.86342799556669"],
  "41887":["1 41887U 16078D   26342.82688338  .00036898  00000+0  33888-3 0  9999","2 41887  34.9351 176.4753 0006485   7.9718 352.1111 15.66599891556024"],
  "41888":["1 41888U 16078E   26343.14892279  .00044822  00000+0  33022-3 0  9993","2 41888  34.9386 147.6444 0006756  48.9774 311.1538 15.71881166556403"],
  "41890":["1 41890U 16078G   26342.78748029  .00054538  00000+0  40806-3 0  9991","2 41890  34.9402 138.4011 0005347  63.8123 296.3155 15.71495162556374"],
  "41891":["1 41891U 16078H   26343.14191259  .00042586  00000+0  31914-3 0  9990","2 41891  34.9359 137.9100 0005261  54.6161 305.5059 15.71499380556400"],
  "43013":["1 43013U 17073A   26343.29901382  .00000063  00000+0  50849-4 0  9999","2 43013  98.7382 281.2253 0001810 102.0042 258.1337 14.19553815469316"],
  "43613":["1 43613U 18070A   26343.24571180  .00002574  00000+0  93310-4 0  9996","2 43613  91.9925 338.1302 0004717 127.6797 232.4881 15.28293154459198"],
  "46984":["1 46984U 20086A   26343.13170886 -.00000084  00000+0 -10083-3 0  9997","2 46984  66.0394 131.6861 0007714 270.2961  89.7171 12.80929714282731"],
  "48274":["1 48274U 21035A   26343.01746562  .00020807  00000+0  25145-3 0  9991","2 48274  41.4711 339.4841 0007311  28.5759 331.5480 15.60191546320473"],
  "49260":["1 49260U 21088A   26343.16707095  .00000315  00000+0  80003-4 0  9996","2 49260  98.2101  51.0405 0001073  99.3680 260.7639 14.57108495276489"],
  "54234":["1 54234U 22150A   26343.25877355  .00000039  00000+0  39396-4 0  9993","2 54234  98.7245 279.2213 0002734  65.5836 294.5625 14.19562933211381"],
  "54754":["1 54754U 22173A   26343.26548506  .00000045  00000+0  32221-4 0  9996","2 54754  77.6085 158.9704 0000484   2.2185 357.8969 14.00172076203659"],
  "58016":["1 58016U 23155A   26343.29252299  .00000713  00000+0  97158-4 0  9998","2 58016  97.9027  51.8060 0001562  94.9477 265.1914 14.81682937171354"],
  "58928":["1 58928U 24025A   26341.40192420  .00000409  00000+0  83929-4 0  9990","2 58928  98.1077 270.2358 0003217  76.5406 283.6156 14.65666442151309"],
  "65053":["1 65053U 25163A   26343.10143440  .00000531  00000+0  17323-3 0  9998","2 65053  98.4057 168.2520 0001248  90.1051 270.0281 14.42503921 71604"],
  "66514":["1 66514U 25264A   26343.13205948 -.00000063  00000+0 -10155-4 0  9997","2 66514  66.0394 131.8116 0007603 269.4837  90.5307 12.80931477 49579"]}};
