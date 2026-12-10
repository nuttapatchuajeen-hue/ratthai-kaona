/* ══════════════════════════════════════════════════════════════════════
   data.js — ตัวเลขล้วน: องค์ประกอบวงโคจร ข้อมูลกายภาพ และข้อความสองภาษา
   ที่มาของตัวเลข: ค่ามาตรฐานทางดาราศาสตร์ที่เผยแพร่สาธารณะ
   (องค์ประกอบวงโคจรโดยประมาณของ JPL ยุค J2000, ช่วงใช้งาน ค.ศ. 1800–2050)
   ตัวเลขข้อเท็จจริงไม่มีลิขสิทธิ์ — คำบรรยายทั้งหมดเขียนขึ้นใหม่เอง
   ══════════════════════════════════════════════════════════════════════ */
'use strict';

const AU = 149597870.7;      // กิโลเมตรต่อ 1 หน่วยดาราศาสตร์
const KMU = 1000;            // 1 หน่วยในฉาก 3 มิติ = 1000 กม.
const DEG = Math.PI / 180;
const J2000 = Date.UTC(2000, 0, 1, 12, 0, 0);   // 2000-01-01 12:00 UTC

/* ── ดาวเคราะห์: a, e, I, L, ϖ (ลองจิจูดจุดใกล้ที่สุด), Ω และอัตราต่อศตวรรษ
      หน่วย: AU และองศา  ‖  [ค่า, อัตรา/ศตวรรษ] ───────────────────────── */
const ELEMENTS = {
  mercury: { a:[0.38709927, 0.00000037], e:[0.20563593, 0.00001906], i:[7.00497902,-0.00594749],
             L:[252.25032350, 149472.67411175], w:[77.45779628, 0.16047689], n:[48.33076593,-0.12534081] },
  venus:   { a:[0.72333566, 0.00000390], e:[0.00677672,-0.00004107], i:[3.39467605,-0.00078890],
             L:[181.97909950, 58517.81538729], w:[131.60246718, 0.00268329], n:[76.67984255,-0.27769418] },
  earth:   { a:[1.00000261, 0.00000562], e:[0.01671123,-0.00004392], i:[-0.00001531,-0.01294668],
             L:[100.46457166, 35999.37244981], w:[102.93768193, 0.32327364], n:[0.0, 0.0] },
  mars:    { a:[1.52371034, 0.00001847], e:[0.09339410, 0.00007882], i:[1.84969142,-0.00813131],
             L:[-4.55343205, 19140.30268499], w:[-23.94362959, 0.44441088], n:[49.55953891,-0.29257343] },
  jupiter: { a:[5.20288700,-0.00011607], e:[0.04838624,-0.00013253], i:[1.30439695,-0.00183714],
             L:[34.39644051, 3034.74612775], w:[14.72847983, 0.21252668], n:[100.47390909, 0.20469106] },
  saturn:  { a:[9.53667594,-0.00125060], e:[0.05386179,-0.00050991], i:[2.48599187, 0.00193609],
             L:[49.95424423, 1222.49362201], w:[92.59887831,-0.41897216], n:[113.66242448,-0.28867794] },
  uranus:  { a:[19.18916464,-0.00196176], e:[0.04725744,-0.00004397], i:[0.77263783,-0.00242939],
             L:[313.23810451, 428.48202785], w:[170.95427630, 0.40805281], n:[74.01692503, 0.04240589] },
  neptune: { a:[30.06992276, 0.00026291], e:[0.00859048, 0.00005105], i:[1.77004347, 0.00035372],
             L:[-55.12002969, 218.45945325], w:[44.96476227,-0.32241464], n:[131.78422574,-0.00508664] },
  pluto:   { a:[39.48211675,-0.00031596], e:[0.24882730, 0.00005170], i:[17.14001206, 0.00004818],
             L:[238.92903833, 145.20780515], w:[224.06891629,-0.04062942], n:[110.30393684,-0.01183482] }
};

/* ── ดวงอาทิตย์ ดาวเคราะห์ ดาวเคราะห์แคระ ──────────────────────────── */
const BODIES = [
{
  id:'sun', kind:'star', color:0xffb454, glow:'#ffb454',
  nm:{th:'ดวงอาทิตย์', en:'Sun'},
  radius:695700, mass:1.989e30, gravity:274, rotH:609.12, tilt:7.25, axisNode:75.6,
  moons:'—', temp:'5,500 °C (ผิว)', tempEn:'5,500 °C (surface)', orbitDays:null, aAU:0,
  origin:{th:'พระอาทิตย์ (สูรยะ) — ที่มาของ “วันอาทิตย์”', en:'Sol, the Roman sun — root of “Sunday”'},
  desc:{
    th:'ดาวฤกษ์ดวงเดียวของเรา มีมวลราว 99.86% ของทั้งระบบสุริยะ แรงโน้มถ่วงของมันคือสิ่งที่ยึดทุกวงโคจรในแผนที่นี้ไว้ ใจกลางเกิดปฏิกิริยาหลอมไฮโดรเจนเป็นฮีเลียม ปล่อยพลังงานที่ใช้เวลาหลายแสนปีกว่าจะไต่ออกมาถึงผิว แล้วใช้เวลาอีกเพียง 8 นาทีเดินทางถึงโลก',
    en:'Our only star holds about 99.86% of the mass in the solar system; its gravity is what pins every orbit on this map in place. Hydrogen fuses to helium in its core, and that energy takes hundreds of thousands of years to crawl to the surface — then just 8 minutes to reach Earth.'}
},
{
  id:'mercury', kind:'planet', color:0xa8a29a, glow:'#a8a29a',
  nm:{th:'ดาวพุธ', en:'Mercury'},
  radius:2439.7, mass:3.301e23, gravity:3.7, rotH:1407.6, tilt:0.034, axisNode:0,
  moons:0, temp:'−173 ถึง 427 °C', tempEn:'−173 to 427 °C', orbitDays:87.969, aAU:0.387,
  origin:{th:'พระพุธ (พุธะ) — ที่มาของ “วันพุธ”', en:'Mercury, the swift Roman messenger — “Wednesday” in Latin tongues'},
  desc:{
    th:'ดาวเคราะห์ที่เล็กที่สุดและอยู่ใกล้ดวงอาทิตย์ที่สุด ใหญ่กว่าดวงจันทร์ของเราไม่มาก ไม่มีชั้นบรรยากาศจริงจังคอยเก็บความร้อน ด้านกลางวันจึงร้อนพอจะหลอมตะกั่ว ส่วนด้านกลางคืนหนาวติดลบเกือบสองร้อยองศา หนึ่งวันบนดาวพุธยาวกว่าหนึ่งปีของมันเสียอีก',
    en:'The smallest planet and the closest to the Sun, only a little larger than our Moon. With almost no atmosphere to hold heat, its dayside is hot enough to melt lead while its nightside plunges nearly 200 degrees below zero. A single solar day there outlasts its own year.'}
},
{
  id:'venus', kind:'planet', color:0xe8c07a, glow:'#e8c07a',
  nm:{th:'ดาวศุกร์', en:'Venus'},
  radius:6051.8, mass:4.867e24, gravity:8.87, rotH:-5832.5, tilt:177.4, axisNode:0,
  moons:0, temp:'464 °C', tempEn:'464 °C', orbitDays:224.701, aAU:0.723,
  origin:{th:'พระศุกร์ (ศุกระ) — ที่มาของ “วันศุกร์”', en:'Venus, Roman goddess of love — “Friday” in Latin tongues'},
  desc:{
    th:'ฝาแฝดของโลกโดยขนาด แต่คนละโลกโดยสิ้นเชิง บรรยากาศคาร์บอนไดออกไซด์หนาทึบกดทับผิวด้วยความดันเทียบเท่าใต้ทะเลลึก 900 เมตร และกักความร้อนไว้จนร้อนกว่าดาวพุธทั้งที่อยู่ไกลกว่า มันยังหมุนรอบตัวเองถอยหลังอย่างเชื่องช้าที่สุดในบรรดาดาวเคราะห์',
    en:'Earth’s twin in size and nothing like it in temperament. A crushing carbon-dioxide atmosphere presses down with the force of 900 metres of seawater and traps enough heat to make Venus hotter than Mercury, despite sitting further out. It also turns backwards, and slower than any other planet.'}
},
{
  id:'earth', kind:'planet', color:0x4a9be0, glow:'#4a9be0',
  nm:{th:'โลก', en:'Earth'},
  radius:6371.0, mass:5.972e24, gravity:9.81, rotH:23.9345, tilt:23.44, axisNode:90,
  moons:1, temp:'15 °C', tempEn:'15 °C', orbitDays:365.256, aAU:1.000,
  origin:{th:'“โลก” จากภาษาบาลี-สันสกฤต โลก/loka แปลว่าโลกหรือภพ', en:'The only planet not named for a god — from Old English eorþe, “ground”'},
  desc:{
    th:'โลกใบเดียวที่เรารู้ว่ามีสิ่งมีชีวิต และเป็นดาวเคราะห์เดียวที่มีน้ำเหลวปกคลุมพื้นผิวอย่างถาวร ความเอียงของแกน 23.4 องศาคือสาเหตุของฤดูกาล ส่วนสนามแม่เหล็กจากแกนเหล็กหลอมเหลวคอยเบี่ยงลมสุริยะให้พ้นชั้นบรรยากาศ',
    en:'The only world we know that carries life, and the only planet with liquid water standing permanently on its surface. Its 23.4-degree tilt gives us seasons, while a magnetic field generated in its molten iron core deflects the solar wind away from the air we breathe.'}
},
{
  id:'mars', kind:'planet', color:0xd2694a, glow:'#d2694a',
  nm:{th:'ดาวอังคาร', en:'Mars'},
  radius:3389.5, mass:6.417e23, gravity:3.71, rotH:24.6229, tilt:25.19, axisNode:352.9,
  moons:2, temp:'−65 °C', tempEn:'−65 °C', orbitDays:686.980, aAU:1.524,
  origin:{th:'พระอังคาร (มังคละ) — ที่มาของ “วันอังคาร”', en:'Mars, Roman god of war — “Tuesday” in Latin tongues'},
  desc:{
    th:'สีแดงของมันมาจากสนิมเหล็กในฝุ่นที่ปกคลุมทั้งดวง ดาวอังคารมีหุบเหวยาวกว่าทวีป มีภูเขาไฟสูงที่สุดในระบบสุริยะ และมีน้ำแข็งสะสมอยู่ที่ขั้วทั้งสอง หนึ่งวันของมันยาวกว่าของโลกเพียง 40 นาที ทำให้เป็นเป้าหมายการสำรวจที่คุ้นเคยผิดปกติ',
    en:'Its red comes from rusted iron in the dust that coats the entire globe. Mars holds a canyon longer than a continent, the tallest volcano in the solar system, and water ice banked at both poles. Its day runs just 40 minutes longer than ours, which makes it strangely familiar ground.'}
},
{
  id:'jupiter', kind:'planet', color:0xd9a678, glow:'#d9a678',
  nm:{th:'ดาวพฤหัสบดี', en:'Jupiter'},
  radius:69911, mass:1.898e27, gravity:24.79, rotH:9.925, tilt:3.13, axisNode:-22.2,
  moons:95, temp:'−110 °C', tempEn:'−110 °C', orbitDays:4332.589, aAU:5.203,
  origin:{th:'พระพฤหัสบดี (พฤหัสปติ) — ที่มาของ “วันพฤหัสบดี”', en:'Jupiter, king of the Roman gods — “Thursday” in Latin tongues'},
  desc:{
    th:'ยักษ์ใหญ่ที่มีมวลมากกว่าดาวเคราะห์ที่เหลือรวมกันสองเท่าครึ่ง ไม่มีพื้นผิวแข็งให้ยืน มีแต่ชั้นแก๊สที่ลึกลงไปจนกลายเป็นไฮโดรเจนเหลวคล้ายโลหะ แถบสีที่เห็นคือกระแสลมที่วิ่งสวนทางกัน และจุดแดงใหญ่คือพายุที่หมุนต่อเนื่องมานานกว่าที่มนุษย์เฝ้าดูมันเสียอีก',
    en:'A giant with two and a half times the mass of every other planet combined. There is no surface to stand on — only gas that thickens downward until hydrogen behaves like liquid metal. The stripes are jet streams running in opposite directions, and the Great Red Spot is a storm older than our record of watching it.'}
},
{
  id:'saturn', kind:'planet', color:0xe3c88a, glow:'#e3c88a', ring:[1.20, 2.27],
  nm:{th:'ดาวเสาร์', en:'Saturn'},
  radius:58232, mass:5.683e26, gravity:10.44, rotH:10.656, tilt:26.73, axisNode:80.5,
  moons:274, temp:'−140 °C', tempEn:'−140 °C', orbitDays:10759.22, aAU:9.537,
  origin:{th:'พระเสาร์ (ศนิ) — ที่มาของ “วันเสาร์”', en:'Saturn, Roman god of the harvest — “Saturday”'},
  desc:{
    th:'วงแหวนของมันไม่ใช่แผ่นทึบ แต่คือก้อนน้ำแข็งนับไม่ถ้วนตั้งแต่เม็ดทรายจนถึงขนาดบ้าน โคจรเรียงตัวกันเป็นแผ่นบางเพียงไม่กี่สิบเมตรแต่กว้างเกือบสามแสนกิโลเมตร ตัวดาวมีความหนาแน่นน้อยกว่าน้ำ — ถ้าหาอ่างใหญ่พอได้ มันจะลอย',
    en:'The rings are not solid sheets but countless chunks of ice, from sand grains to houses, orbiting in a sheet only tens of metres thick and nearly 300,000 km wide. The planet itself is less dense than water — given a big enough bath, Saturn would float.'}
},
{
  id:'uranus', kind:'planet', color:0x7fd4d8, glow:'#7fd4d8', ring:[1.64, 2.00],
  nm:{th:'ดาวยูเรนัส', en:'Uranus'},
  radius:25362, mass:8.681e25, gravity:8.87, rotH:-17.24, tilt:97.77, axisNode:257.3,
  moons:28, temp:'−195 °C', tempEn:'−195 °C', orbitDays:30685.4, aAU:19.191,
  origin:{th:'ทับศัพท์จาก Uranus เทพแห่งฟ้าของกรีก ค้นพบปี 1781 หลังยุคตั้งชื่อวันในสัปดาห์', en:'Ouranos, the Greek sky god — discovered in 1781, long after the weekdays were named'},
  desc:{
    th:'ดาวเคราะห์ที่นอนตะแคงหมุน แกนเอียงเกือบ 98 องศาจนขั้วหันเข้าหาดวงอาทิตย์สลับกันข้างละ 42 ปี น่าจะเป็นผลจากการชนครั้งใหญ่ในอดีต สีเขียวอมฟ้ามาจากมีเทนในบรรยากาศที่ดูดกลืนแสงสีแดงไว้',
    en:'A planet that rolls on its side: tilted almost 98 degrees, it points one pole at the Sun for 42 years at a stretch, most likely after an enormous ancient collision. The blue-green comes from methane in its air, which swallows red light.'}
},
{
  id:'neptune', kind:'planet', color:0x5a72d8, glow:'#5a72d8',
  nm:{th:'ดาวเนปจูน', en:'Neptune'},
  radius:24622, mass:1.024e26, gravity:11.15, rotH:16.11, tilt:28.32, axisNode:299.4,
  moons:16, temp:'−200 °C', tempEn:'−200 °C', orbitDays:60189, aAU:30.070,
  origin:{th:'ทับศัพท์จาก Neptune เทพแห่งทะเลของโรมัน', en:'Neptune, Roman god of the sea'},
  desc:{
    th:'ดาวเคราะห์ดวงไกลที่สุด และเป็นดวงแรกที่ถูก “คำนวณเจอ” ก่อนจะส่องกล้องไปดู — จากความผิดปกติในวงโคจรของยูเรนัส ที่นี่มีลมแรงที่สุดในระบบสุริยะ พัดได้เกิน 2,000 กิโลเมตรต่อชั่วโมง ทั้งที่ได้รับแสงอาทิตย์เพียงหนึ่งในพันของโลก',
    en:'The outermost planet, and the first found with mathematics before a telescope — deduced from wobbles in the orbit of Uranus. It carries the fastest winds in the solar system, over 2,000 km/h, on a thousandth of the sunlight Earth receives.'}
},
{
  id:'pluto', kind:'dwarf', color:0xb09a8a, glow:'#b09a8a',
  nm:{th:'ดาวพลูโต', en:'Pluto'},
  radius:1188.3, mass:1.303e22, gravity:0.62, rotH:-153.3, tilt:122.53, axisNode:223.0,
  moons:5, temp:'−225 °C', tempEn:'−225 °C', orbitDays:90560, aAU:39.482,
  origin:{th:'ทับศัพท์จาก Pluto เทพแห่งโลกบาดาล เสนอชื่อโดยเด็กหญิงวัย 11 ปีในปี 1930', en:'Pluto, god of the underworld — named by an 11-year-old girl in 1930'},
  desc:{
    th:'ถูกจัดเป็นดาวเคราะห์แคระตั้งแต่ปี 2006 เพราะวงโคจรของมันยังมีวัตถุอื่นปะปนอยู่มาก วงโคจรเอียงและรีมากพอที่บางช่วงมันจะเข้ามาใกล้ดวงอาทิตย์กว่าเนปจูน พื้นผิวมีที่ราบน้ำแข็งไนโตรเจนรูปหัวใจกว้างพอ ๆ กับประเทศไทย',
    en:'Reclassified as a dwarf planet in 2006 because its orbital neighbourhood is still crowded with other bodies. That orbit is tilted and stretched enough that Pluto sometimes rides closer to the Sun than Neptune. Its surface carries a heart-shaped plain of frozen nitrogen the size of Thailand.'}
}
];

/* ── ดวงจันทร์: วงโคจรเคปเลอร์รอบดาวแม่ (a กม., คาบวัน, เอียงจากศูนย์สูตรแม่) ── */
const MOONS = [
{ id:'moon', parent:'earth', nm:{th:'ดวงจันทร์', en:'Moon'}, color:0xd8d3c8,
  radius:1737.4, mass:7.346e22, gravity:1.62, a:384400, period:27.321661, e:0.0549, inc:5.145, node:125.0, ecl:true,
  desc:{th:'บริวารดวงเดียวของโลก ใหญ่ผิดส่วนเมื่อเทียบกับดาวแม่ แรงไทดัลของมันคือสาเหตุของน้ำขึ้นน้ำลง และช่วยพยุงแกนโลกให้เอียงคงที่ ด้านที่หันเข้าหาเราคือด้านเดิมเสมอ เพราะคาบหมุนรอบตัวเองเท่ากับคาบโคจรพอดี',
        en:'Earth’s only natural satellite, oddly large for its parent. Its tidal pull drives the tides and steadies our axial tilt, and it always shows the same face because it spins exactly once per orbit.'} },
{ id:'phobos', parent:'mars', nm:{th:'โฟบอส', en:'Phobos'}, color:0x9a8c80,
  radius:11.3, mass:1.066e16, gravity:0.0057, a:9376, period:0.31891, e:0.0151, inc:1.08, node:0, poleFromParent:true,
  desc:{th:'ดวงจันทร์รูปทรงมันฝรั่งที่โคจรใกล้ดาวอังคารมากจนขึ้นทางทิศตะวันตกวันละสามรอบ และกำลังค่อย ๆ ตกลงสู่ดาวแม่',
        en:'A potato-shaped moon orbiting so close it rises in the west three times a Martian day — and it is slowly spiralling in.'} },
{ id:'deimos', parent:'mars', nm:{th:'ไดมอส', en:'Deimos'}, color:0xa89a8c,
  radius:6.2, mass:1.476e15, gravity:0.003, a:23463, period:1.26244, e:0.00033, inc:1.79, node:0, poleFromParent:true,
  desc:{th:'ดวงจันทร์ดวงเล็กกว่าของดาวอังคาร เล็กจนแรงโน้มถ่วงแทบไม่รู้สึก คนที่ยืนบนนั้นกระโดดแรง ๆ อาจหลุดออกไปได้',
        en:'The smaller Martian moon, with gravity so faint that a hard jump could carry you off it.'} },
{ id:'io', parent:'jupiter', nm:{th:'ไอโอ', en:'Io'}, color:0xe8d98a,
  radius:1821.6, mass:8.93e22, gravity:1.80, a:421800, period:1.769138, e:0.0041, inc:0.036, node:0, poleFromParent:true,
  desc:{th:'วัตถุที่มีภูเขาไฟคุกรุ่นที่สุดในระบบสุริยะ ถูกแรงไทดัลของดาวพฤหัสบดีนวดจนภายในหลอมเหลว พ่นกำมะถันขึ้นสูงหลายร้อยกิโลเมตร',
        en:'The most volcanically active world we know, kneaded molten by Jupiter’s tides and throwing sulphur hundreds of kilometres high.'} },
{ id:'europa', parent:'jupiter', nm:{th:'ยูโรปา', en:'Europa'}, color:0xe6dccb,
  radius:1560.8, mass:4.8e22, gravity:1.31, a:671100, period:3.551181, e:0.0094, inc:0.466, node:0, poleFromParent:true,
  desc:{th:'เปลือกน้ำแข็งเรียบลื่นมีรอยแตกสีสนิมพาดทั่วดวง ใต้ลงไปน่าจะเป็นมหาสมุทรน้ำเค็มที่มีน้ำมากกว่ามหาสมุทรโลกรวมกัน',
        en:'A smooth ice shell laced with rust-coloured cracks, almost certainly hiding a salt ocean with more water than all of Earth’s seas combined.'} },
{ id:'ganymede', parent:'jupiter', nm:{th:'แกนีมีด', en:'Ganymede'}, color:0xa9a49c,
  radius:2634.1, mass:1.48e23, gravity:1.43, a:1070400, period:7.154553, e:0.0013, inc:0.177, node:0, poleFromParent:true,
  desc:{th:'ดวงจันทร์ที่ใหญ่ที่สุดในระบบสุริยะ ใหญ่กว่าดาวพุธ และเป็นดวงจันทร์ดวงเดียวที่มีสนามแม่เหล็กของตัวเอง',
        en:'The largest moon in the solar system — bigger than Mercury — and the only one with a magnetic field of its own.'} },
{ id:'callisto', parent:'jupiter', nm:{th:'คัลลิสโต', en:'Callisto'}, color:0x7d7268,
  radius:2410.3, mass:1.08e23, gravity:1.24, a:1882700, period:16.689017, e:0.0074, inc:0.192, node:0, poleFromParent:true,
  desc:{th:'พื้นผิวเก่าแก่ที่สุดเท่าที่รู้จัก เต็มไปด้วยหลุมอุกกาบาตทับซ้อนกันจนแทบไม่เหลือที่ว่าง เพราะไม่มีการเปลี่ยนแปลงทางธรณีมานานหลายพันล้านปี',
        en:'The most heavily cratered surface known — so old and geologically still that impacts have had billions of years to fill every space.'} },
{ id:'enceladus', parent:'saturn', nm:{th:'เอนเซลาดัส', en:'Enceladus'}, color:0xf0f2f4,
  radius:252.1, mass:1.08e20, gravity:0.113, a:238040, period:1.370218, e:0.0047, inc:0.019, node:0, poleFromParent:true,
  desc:{th:'ดวงจันทร์น้ำแข็งเล็ก ๆ ที่พ่นไอน้ำจากรอยแยกขั้วใต้ขึ้นสู่อวกาศตลอดเวลา ไอน้ำเหล่านั้นเติมวงแหวน E ของดาวเสาร์',
        en:'A small icy moon venting water vapour from cracks at its south pole — the spray that keeps Saturn’s E ring supplied.'} },
{ id:'rhea', parent:'saturn', nm:{th:'รีอา', en:'Rhea'}, color:0xcfcac2,
  radius:763.8, mass:2.31e21, gravity:0.264, a:527070, period:4.518212, e:0.001, inc:0.345, node:0, poleFromParent:true,
  desc:{th:'ดวงจันทร์น้ำแข็งขนาดกลางของดาวเสาร์ พื้นผิวสว่างเต็มไปด้วยหลุมอุกกาบาตและรอยแยกสีจาง',
        en:'A mid-sized icy Saturnian moon, bright and cratered with pale fracture streaks.'} },
{ id:'titan', parent:'saturn', nm:{th:'ไททัน', en:'Titan'}, color:0xd9a24a,
  radius:2574.7, mass:1.345e23, gravity:1.35, a:1221870, period:15.945, e:0.0288, inc:0.348, node:0, poleFromParent:true,
  desc:{th:'ดวงจันทร์ดวงเดียวที่มีบรรยากาศหนาแน่นจริงจัง หมอกส้มบดบังพื้นผิวที่มีทะเลสาบมีเทนเหลว แม่น้ำ และฝน — วัฏจักรของเหลวแบบเดียวกับโลกแต่คนละสาร',
        en:'The only moon with a substantial atmosphere. Orange haze hides lakes of liquid methane, rivers and rain — a liquid cycle like Earth’s, run on a different chemical.'} },
{ id:'titania', parent:'uranus', nm:{th:'ไททาเนีย', en:'Titania'}, color:0xa89e96,
  radius:788.4, mass:3.4e21, gravity:0.367, a:435910, period:8.706234, e:0.0011, inc:0.34, node:0, poleFromParent:true,
  desc:{th:'ดวงจันทร์ที่ใหญ่ที่สุดของยูเรนัส มีหุบเหวยาวหลายร้อยกิโลเมตรจากการที่เปลือกน้ำแข็งขยายตัวแล้วแตก',
        en:'Uranus’s largest moon, scarred by canyons hundreds of kilometres long where its icy crust expanded and split.'} },
{ id:'oberon', parent:'uranus', nm:{th:'โอเบอรอน', en:'Oberon'}, color:0x968c86,
  radius:761.4, mass:3.08e21, gravity:0.346, a:583520, period:13.463234, e:0.0014, inc:0.058, node:0, poleFromParent:true,
  desc:{th:'ดวงจันทร์วงนอกสุดในกลุ่มใหญ่ของยูเรนัส พื้นผิวมืดและเต็มไปด้วยหลุมอุกกาบาตที่มีก้นสีคล้ำ',
        en:'The outermost of Uranus’s major moons, dark and cratered with curiously black crater floors.'} },
{ id:'triton', parent:'neptune', nm:{th:'ไทรทัน', en:'Triton'}, color:0xd7cfc6,
  radius:1353.4, mass:2.14e22, gravity:0.779, a:354759, period:-5.876854, e:0.000016, inc:156.885, node:0,
  desc:{th:'โคจรสวนทางกับการหมุนของเนปจูน สัญญาณว่ามันคือวัตถุแถบไคเปอร์ที่ถูกจับไว้ พื้นผิวไนโตรเจนแข็งเย็นจัดและยังมีน้ำพุเย็นพ่นอยู่',
        en:'It orbits backwards against Neptune’s spin — the signature of a captured Kuiper Belt object. Its frozen nitrogen surface still vents cold geysers.'} },
// ไดมอร์ฟอสโคจรรอบดาวเคราะห์น้อย ไม่ใช่ดาวเคราะห์ — ค่าวงโคจรเป็นค่า "หลังโดนชน" (Thomas et al. 2023)
// ก่อนยานดาร์ตชนเมื่อ 26 ก.ย. 2565 คาบเท่ากับ 11.921 ชั่วโมง สั้นลงเหลือ 11.372 ชั่วโมง คือ 33 นาที
{ id:'dimorphos', parent:'didymos', nm:{th:'ไดมอร์ฟอส', en:'Dimorphos'}, color:0x8a8073,
  radius:0.0749, mass:4.3e9, gravity:0.000057, a:1.189, period:0.473833, e:0.03, inc:0, node:0, poleFromParent:true,
  desc:{th:'ก้อนหินกว้างไม่ถึง 200 เมตรที่กลายเป็นเป้าหมายแรกของมนุษย์ในการเปลี่ยนวงโคจรวัตถุในอวกาศ ยานดาร์ตพุ่งชนด้วยความเร็ว 6.1 กิโลเมตรต่อวินาทีเมื่อปี 2565 คาบโคจรรอบดิดีมอสสั้นลง 33 นาที มากกว่าที่คาดไว้สิบเท่า เพราะเศษหินที่กระเด็นออกมาช่วยผลักซ้ำอีกแรง รูปทรงที่เห็นนี้วัดจากภาพช่วงสุดท้ายก่อนยานชน จึงละเอียดเฉพาะซีกที่ยานมองเห็น',
        en:'A rock under 200 m across — the first object whose orbit humans deliberately changed. DART hit it at 6.1 km/s in 2022 and shortened its orbit around Didymos by 33 minutes, ten times more than predicted, because the debris thrown off gave a second push. This shape comes from the final approach images, so only the hemisphere the spacecraft saw is well resolved.'} },
{ id:'charon', parent:'pluto', nm:{th:'แครอน', en:'Charon'}, color:0x9a9088,
  radius:606, mass:1.586e21, gravity:0.288, a:19591, period:6.3872, e:0.0002, inc:0.08, node:0, poleFromParent:true,
  desc:{th:'ใหญ่กว่าครึ่งหนึ่งของพลูโต ทั้งคู่จึงหมุนรอบจุดศูนย์กลางมวลร่วมที่อยู่นอกตัวพลูโต นับเป็นระบบดาวคู่มากกว่าดาวกับบริวาร',
        en:'Over half Pluto’s width, so the two swing around a shared centre of mass that sits outside Pluto itself — a binary more than a moon.'} }
];

/* ── วัตถุขนาดเล็ก: ดาวเคราะห์น้อย · ดาวหาง · วัตถุพ้นดาวเนปจูน · วัตถุจากนอกระบบ
      องค์ประกอบวงโคจรและข้อมูลกายภาพมาจากฐานข้อมูลวัตถุขนาดเล็กของ JPL (SBDB)
      ซึ่งเป็นค่าที่วัดได้และเผยแพร่สาธารณะ — อบไว้ในไฟล์นี้ ไม่ได้เรียกตอนรัน
      el: a (AU) · e · i, om (Ω), w (ω) องศา · tp = เวลาผ่านจุดใกล้ที่สุด (JD)
          n = อัตราการเคลื่อนที่เฉลี่ย องศา/วัน  ‖  ตำแหน่ง = n × (JD − tp)
      a < 0 และ e > 1 คือวงโคจรไฮเพอร์โบลา (วัตถุจากนอกระบบ ผ่านมาแล้วไปเลย)
      rEst:true = รัศมีเป็นค่าประมาณ  ‖  ไม่มี mass/gravity = ยังวัดไม่ได้ ────── */
const SMALL = [
{
  id:'ceres', kind:'dwarf', layer:'dwarfs', color:0x9c948a, glow:'#9c948a',
  nm:{th:'ซีรีส', en:'Ceres'}, sb:'1 Ceres (A801 AA)', cls:'Main-belt Asteroid',
  el:{a:2.7655526, e:0.079692295, i:10.588028, om:80.248627, w:73.294215, tp:2461599.841467, n:0.2143044506}, epoch:2461200.5,
  radius:469.7, mass:9.3835e+20, gravity:0.284, rotH:9.07417, aAU:2.76555, q:2.54516, ad:2.9859, orbitDays:1679.85,
  origin:{th:'เซเรส เทพีแห่งพืชพันธุ์ของโรมัน — รากศัพท์เดียวกับคำ cereal',
          en:'Ceres, Roman goddess of grain — the root of the word “cereal”'},
  desc:{th:'วัตถุที่ใหญ่ที่สุดในแถบดาวเคราะห์น้อย และเป็นดาวเคราะห์แคระดวงเดียวที่โคจรใกล้กว่าดาวเนปจูน ใต้เปลือกหินปนน้ำแข็งน่าจะมีน้ำเกลือหลงเหลืออยู่ ยานสำรวจพบจุดขาวจ้าในหลุมออกเคเตอร์ซึ่งเป็นเกลือโซเดียมคาร์บอเนตที่ซึมขึ้นมาจากข้างใต้แล้วแห้งไป',
        en:'The largest object in the asteroid belt and the only dwarf planet orbiting closer than Neptune. Brine probably still lingers under its icy rock crust — the glaring white patches in Occator crater are sodium carbonate salts that seeped up and dried.'}
},
{
  id:'pallas', kind:'asteroid', layer:'asteroids', color:0x8e8880, glow:'#8e8880',
  nm:{th:'พัลลัส', en:'Pallas'}, sb:'2 Pallas (A802 FA)', cls:'Main-belt Asteroid',
  el:{a:2.76955901, e:0.2307001, i:34.932793, om:172.886619, w:310.969916, tp:2461695.031164, n:0.2138396029}, epoch:2461200.5,
  radius:256.5, mass:2.0422e+20, gravity:0.207, rotH:7.8132214, aAU:2.76956, q:2.13062, ad:3.4085, orbitDays:1683.5,
  origin:{th:'พัลลัส อาเธนา เทพีแห่งปัญญาของกรีก',
          en:'Pallas Athena, Greek goddess of wisdom'},
  desc:{th:'วัตถุใหญ่อันดับสามของแถบดาวเคราะห์น้อย วงโคจรเอียงจากระนาบสุริยวิถีถึง 35 องศา มากกว่าเพื่อนร่วมแถบอย่างชัดเจน จึงพุ่งขึ้น-ลงตัดผ่านแถบปีละหลายครั้ง และเข้าถึงยากกว่าที่ควรเมื่อคิดจากระยะทาง',
        en:'The third-largest body in the belt, on an orbit tilted a full 35° out of the ecliptic — far more than its neighbours. It punches up and down through the belt rather than lying in it, which makes it much harder to reach than its distance suggests.'}
},
{
  id:'vesta', kind:'asteroid', layer:'asteroids', color:0xa9a096, glow:'#a9a096',
  nm:{th:'เวสตา', en:'Vesta'}, sb:'4 Vesta (A807 FA)', cls:'Main-belt Asteroid',
  el:{a:2.36136597, e:0.090203744, i:7.143926, om:103.701293, w:151.468648, tp:2460901.58738, n:0.2716183614}, epoch:2461200.5,
  radius:261.385, mass:2.5903e+20, gravity:0.253, rotH:5.3421276322, aAU:2.36137, q:2.14836, ad:2.5744, orbitDays:1325.39,
  origin:{th:'เวสตา เทพีแห่งเตาไฟและครัวเรือนของโรมัน',
          en:'Vesta, Roman goddess of the hearth'},
  desc:{th:'ดาวเคราะห์น้อยที่สว่างที่สุด บางช่วงมองเห็นได้ด้วยตาเปล่า ภายในแยกชั้นเป็นแกนเหล็กกับเปลือกหินบะซอลต์เหมือนดาวเคราะห์ยุคแรกที่โตไม่ทัน ขั้วใต้มีแอ่งชนขนาดยักษ์ที่กระเด็นเป็นอุกกาบาตมาตกถึงโลก',
        en:'The brightest asteroid, occasionally visible to the naked eye. It separated into an iron core and a basalt crust like a planet that never finished growing, and the giant impact basin at its south pole flung out debris that still falls on Earth as meteorites.'}
},
{
  id:'hygiea', kind:'asteroid', layer:'asteroids', color:0x6f6a66, glow:'#6f6a66',
  nm:{th:'ไฮเจีย', en:'Hygiea'}, sb:'10 Hygiea (A849 GA)', cls:'Main-belt Asteroid',
  el:{a:3.15097403, e:0.106709274, i:3.82953, om:283.119893, w:312.424239, tp:2461813.200829, n:0.1762125506}, epoch:2461200.5,
  radius:203.56, mass:1.0488e+20, gravity:0.169, rotH:13.828, aAU:3.15097, q:2.81474, ad:3.4872, orbitDays:2042.99,
  origin:{th:'ไฮเจีย เทพีแห่งสุขภาพของกรีก — รากศัพท์ของคำ hygiene',
          en:'Hygieia, Greek goddess of health — the root of “hygiene”'},
  desc:{th:'วัตถุใหญ่อันดับสี่ของแถบ ผิวคล้ำและสะท้อนแสงน้อยเพราะมีคาร์บอนสูง ภาพถ่ายความละเอียดสูงพบว่ามันกลมกว่าที่คิด จนมีข้อเสนอว่าอาจนับเป็นดาวเคราะห์แคระได้',
        en:'The fourth-largest belt object, dark and dull because it is rich in carbon. Sharp images showed it is rounder than expected, which is why some argue it should count as a dwarf planet.'}
},
{
  id:'psyche', kind:'asteroid', layer:'asteroids', color:0xa89880, glow:'#a89880',
  nm:{th:'ไซคี', en:'Psyche'}, sb:'16 Psyche (A852 FA)', cls:'Main-belt Asteroid',
  el:{a:2.92572047, e:0.134932474, i:3.098749, om:149.975386, w:230.032678, tp:2460795.475337, n:0.1969494758}, epoch:2461200.5,
  radius:111, mass:2.3988e+19, gravity:0.13, rotH:4.196, aAU:2.92572, q:2.53095, ad:3.3205, orbitDays:1827.88,
  origin:{th:'ไซคี หญิงสาวในตำนานกรีกที่กลายเป็นเทพีแห่งดวงวิญญาณ',
          en:'Psyche, the mortal of Greek myth who became goddess of the soul'},
  desc:{th:'ดาวเคราะห์น้อยที่มีโลหะมากผิดปกติ เคยถูกเสนอว่าเป็นแกนเหล็กเปลือย ๆ ของดาวเคราะห์ที่ถูกชนจนเปลือกหลุดหมด ค่าความหนาแน่นที่วัดได้ภายหลังบอกว่ามันโปร่งกว่านั้น เป็นเป้าหมายของยานสำรวจที่กำลังเดินทางไปถึงในทศวรรษนี้',
        en:'An unusually metal-rich asteroid, once proposed to be the stripped iron core of a shattered protoplanet. Later density estimates suggest something more porous than solid metal; a spacecraft is on its way to settle it.'}
},
{
  id:'ida', kind:'asteroid', layer:'asteroids', color:0x9a8c7c, glow:'#9a8c7c',
  nm:{th:'ไอดา', en:'Ida'}, sb:'243 Ida (A884 SB)', cls:'Main-belt Asteroid',
  el:{a:2.86334803, e:0.046109628, i:1.130363, om:323.536661, w:113.257183, tp:2460956.434616, n:0.2034196329}, epoch:2461200.5,
  radius:16, mass:4.1203e+16, gravity:0.0107, rotH:4.634, aAU:2.86335, q:2.73132, ad:2.9954, orbitDays:1769.74,
  origin:{th:'ไอดา นางไม้ผู้เลี้ยงดูซุสในตำนานกรีก',
          en:'Ida, the nymph who raised Zeus in Greek myth'},
  desc:{th:'ดาวเคราะห์น้อยดวงแรกที่พบว่ามีดวงจันทร์ของตัวเอง ยานที่บินผ่านเมื่อปี 2536 ถ่ายภาพก้อนเล็กชื่อแดกทิลโคจรอยู่ข้าง ๆ ซึ่งยืนยันว่าวัตถุขนาดเท่านี้ก็จับบริวารไว้ได้',
        en:'The first asteroid found to have a moon of its own: a 1993 flyby caught the little companion Dactyl orbiting alongside it, proving bodies this small can hold satellites.'}
},
{
  id:'mathilde', kind:'asteroid', layer:'asteroids', color:0x584f48, glow:'#584f48',
  nm:{th:'มาทิลด์', en:'Mathilde'}, sb:'253 Mathilde (A885 VA)', cls:'Main-belt Asteroid',
  el:{a:2.64690122, e:0.264347859, i:6.740468, om:179.494208, w:157.564023, tp:2461578.288316, n:0.2288745332}, epoch:2461200.5,
  radius:26.4, mass:1.0323e+17, gravity:0.00989, rotH:417.7, aAU:2.6469, q:1.9472, ad:3.3466, orbitDays:1572.91,
  origin:{th:'ตั้งตามชื่อภรรยาของนักดาราศาสตร์ชาวฝรั่งเศส โมริทซ์ เลิบ',
          en:'Named after the wife of astronomer Moritz Loewy'},
  desc:{th:'ก้อนคาร์บอนสีดำที่หมุนรอบตัวเองช้ามาก รอบหนึ่งกินเวลากว่า 17 วัน ความหนาแน่นต่ำกว่าน้ำเสียอีก แปลว่าข้างในเป็นเศษหินกองหลวม ๆ ที่มีช่องว่างเกือบครึ่งหนึ่งของปริมาตร',
        en:'A pitch-dark carbon-rich lump that takes over 17 days to turn once. Its density is lower than water, meaning nearly half its volume is empty space between loose rubble.'}
},
{
  id:'eros', kind:'asteroid', layer:'asteroids', color:0xb09070, glow:'#b09070',
  nm:{th:'อีรอส', en:'Eros'}, sb:'433 Eros (A898 PA)', cls:'Amor',
  el:{a:1.45824372, e:0.222877963, i:10.828544, om:304.267971, w:178.918132, tp:2461088.813494, n:0.5597046347}, epoch:2461200.5,
  radius:8.42, mass:6.6868e+15, gravity:0.0063, rotH:5.27, aAU:1.45824, q:1.13323, ad:1.7833, orbitDays:643.2,
  origin:{th:'อีรอส เทพแห่งความรักของกรีก',
          en:'Eros, Greek god of love'},
  desc:{th:'ดาวเคราะห์น้อยใกล้โลกรูปทรงเหมือนถั่วลิสง และเป็นดวงแรกที่มียานลงไปแตะผิว ยานที่ออกแบบมาเพื่อโคจรรอบเท่านั้นถูกสั่งให้ร่อนลงจอดเมื่อปี 2544 แล้วยังส่งสัญญาณต่อได้อีกสองสัปดาห์',
        en:'A peanut-shaped near-Earth asteroid and the first ever touched by a spacecraft: a probe built only to orbit was talked down onto the surface in 2001 and kept transmitting for another two weeks.'}
},
{
  id:'toutatis', kind:'asteroid', layer:'asteroids', color:0x8a7c6c, glow:'#8a7c6c',
  nm:{th:'ตูตาติส', en:'Toutatis'}, sb:'4179 Toutatis (1989 AC)', cls:'Apollo',
  el:{a:2.54304716, e:0.624630225, i:0.448084, om:125.36548, w:277.861538, tp:2460684.051308, n:0.2430370325}, epoch:2461200.5,
  radius:2.7, rotH:176, aAU:2.54305, q:0.95458, ad:4.1315, orbitDays:1481.26,
  origin:{th:'เตอูตาติส เทพนักรบของชาวเคลต์',
          en:'Teutatis, a Celtic war god'},
  desc:{th:'ก้อนหินสองก้อนติดกันที่ไม่ได้หมุนรอบแกนเดียวแบบวัตถุทั่วไป แต่ตีลังกาไปเรื่อย ๆ จนไม่มี “วัน” ที่แน่นอน วงโคจรของมันเกือบแนบระนาบสุริยวิถีและถูกดาวพฤหัสบดีกวนตลอด ทำให้เส้นทางในอนาคตคาดเดายากผิดปกติ',
        en:'Two rocks stuck together, tumbling rather than spinning about one axis, so it has no fixed “day”. Its orbit hugs the ecliptic and is constantly nudged by Jupiter, making its long-term path unusually hard to predict.'}
},
{
  id:'itokawa', kind:'asteroid', layer:'asteroids', color:0xa1937f, glow:'#a1937f',
  nm:{th:'อิโตกาวะ', en:'Itokawa'}, sb:'25143 Itokawa (1998 SF36)', cls:'Apollo',
  el:{a:1.32405228, e:0.280177641, i:1.620941, om:69.074497, w:162.840902, tp:2460936.702994, n:0.6469137343}, epoch:2461200.5,
  radius:0.165, mass:3.1464e+10, gravity:0.0000771, rotH:12.132, aAU:1.32405, q:0.95308, ad:1.695, orbitDays:556.49,
  origin:{th:'ฮิเดโอะ อิโตกาวะ ผู้บุกเบิกจรวดของญี่ปุ่น',
          en:'Hideo Itokawa, pioneer of Japanese rocketry'},
  desc:{th:'กองกรวดในอวกาศที่ไม่มีเนื้อหินเป็นก้อนเดียว ยานฮายาบูซะเก็บตัวอย่างกลับมาได้ราวหนึ่งพันเม็ดฝุ่นเมื่อปี 2553 ซึ่งเป็นครั้งแรกที่มนุษย์ได้ฝุ่นจากผิวดาวเคราะห์น้อยมาส่องในห้องปฏิบัติการ',
        en:'A pile of gravel in space with no solid bedrock at all. In 2010 the Hayabusa mission brought home about a thousand grains from it — the first asteroid surface dust ever examined in a laboratory.'}
},
{
  id:'ryugu', kind:'asteroid', layer:'asteroids', color:0x4e4b48, glow:'#4e4b48',
  nm:{th:'ริวงู', en:'Ryugu'}, sb:'162173 Ryugu (1999 JU3)', cls:'Apollo',
  el:{a:1.19091893, e:0.191073005, i:5.866442, om:251.289712, w:211.608994, tp:2461118.296422, n:0.7583693539}, epoch:2461200.5,
  radius:0.448, mass:4.4949e+11, gravity:0.000149, rotH:7.63262, aAU:1.19092, q:0.96337, ad:1.4185, orbitDays:474.7,
  origin:{th:'ริวงูโจ วังมังกรใต้ทะเลในนิทานญี่ปุ่น ที่ชาวประมงได้กล่องเป็นของกำนัลกลับมา',
          en:'Ryūgū-jō, the undersea dragon palace of Japanese folklore, from which a fisherman returned with a box'},
  desc:{th:'ก้อนหินคาร์บอนสีดำรูปลูกข่างที่ยานฮายาบูซะ 2 ยิงกระสุนใส่เพื่อเก็บเศษใต้ผิวกลับมา ในตัวอย่างพบน้ำและกรดอะมิโนหลายชนิด รวมถึงยูราซิลซึ่งเป็นหนึ่งในองค์ประกอบของอาร์เอ็นเอ',
        en:'A spinning-top-shaped black carbon rock that Hayabusa2 shot with a projectile to grab subsurface debris. The samples hold water and a range of amino acids, plus uracil — one of the building blocks of RNA.'}
},
{
  id:'bennu', kind:'asteroid', layer:'asteroids', color:0x46433f, glow:'#46433f',
  nm:{th:'เบนนู', en:'Bennu'}, sb:'101955 Bennu (1999 RQ36)', cls:'Apollo',
  el:{a:1.12639103, e:0.203745076, i:6.034944, om:2.060866, w:66.223061, tp:2455439.141941, n:0.8244613503}, epoch:2455562.5,
  radius:0.24222, mass:7.3272e+10, gravity:0.0000834, rotH:4.296061, aAU:1.12639, q:0.89689, ad:1.3559, orbitDays:436.65,
  origin:{th:'เบนนู นกศักดิ์สิทธิ์ในความเชื่ออียิปต์โบราณ สัญลักษณ์ของการเกิดใหม่',
          en:'Bennu, the sacred bird of ancient Egypt, a symbol of rebirth'},
  desc:{th:'ดาวเคราะห์น้อยที่ยานโอไซริส-เร็กซ์เก็บตัวอย่างกลับมาถึงโลกในปี 2566 ตอนแตะผิวยานจมลงไปเหมือนแตะบ่อลูกบอลพลาสติก เพราะผิวหลวมกว่าที่ทุกคนคาด และมันยังเป็นวัตถุที่ถูกจับตาเรื่องโอกาสพุ่งเข้าหาโลกในศตวรรษหน้า',
        en:'The asteroid OSIRIS-REx sampled and returned to Earth in 2023. The spacecraft sank into the surface like a ball pit — the ground was far looser than anyone expected — and Bennu is also watched closely for a small chance of hitting Earth next century.'}
},
{
  id:'apophis', kind:'asteroid', layer:'asteroids', color:0x9c7f66, glow:'#9c7f66',
  nm:{th:'อะโพฟิส', en:'Apophis'}, sb:'99942 Apophis (2004 MN4)', cls:'Aten',
  el:{a:0.92235922, e:0.191149228, i:3.340997, om:203.893651, w:126.679571, tp:2461042.919201, n:1.1126381153}, epoch:2461200.5,
  radius:0.17, rotH:30.56, aAU:0.92236, q:0.74605, ad:1.0987, orbitDays:323.56,
  origin:{th:'อาโปฟิส งูยักษ์แห่งความมืดที่ต่อสู้กับเทพสุริยะในความเชื่ออียิปต์',
          en:'Apophis, the Egyptian serpent of darkness that fought the sun god'},
  desc:{th:'ดาวเคราะห์น้อยที่ตอนค้นพบเมื่อปี 2547 ถูกคำนวณว่าอาจชนโลกในปี 2572 จนขึ้นข่าวทั่วโลก การวัดเพิ่มภายหลังตัดโอกาสนั้นออกไปแล้วอย่างน้อยหนึ่งศตวรรษ แต่วันที่ 13 เมษายน 2572 มันจะเฉียดโลกใกล้กว่าดาวเทียมค้างฟ้า และคนในยุโรปกับแอฟริกาจะมองเห็นได้ด้วยตาเปล่า',
        en:'When it was found in 2004, calculations gave it a chance of striking Earth in 2029 and it made headlines worldwide. Later measurements ruled that out for at least a century — but on 13 April 2029 it will pass closer than the geostationary satellites, bright enough to see with the naked eye from Europe and Africa.'}
},
{
  id:'didymos', kind:'asteroid', layer:'asteroids', color:0x8f8578, glow:'#8f8578',
  nm:{th:'ดิดีมอส', en:'Didymos'}, sb:'65803 Didymos (1996 GT)', cls:'Apollo',
  el:{a:1.64270961, e:0.383123324, i:3.413877, om:72.985824, w:319.5807, tp:2461412.27778, n:0.4681261239}, epoch:2461200.5,
  radius:0.39, rotH:2.2593, aAU:1.64271, q:1.01335, ad:2.2721, orbitDays:769.02,
  // ขั้วหมุนอยู่ใกล้ขั้วใต้ของสุริยวิถี (λ 310° β −84°, Naidu et al. 2020) ระนาบที่ไดมอร์ฟอสโคจรจึงเกือบตั้งฉากกับสุริยวิถี
  tilt:174, axisNode:310,
  origin:{th:'ดิดิมอส แปลว่า “ฝาแฝด” ในภาษากรีก เพราะมันเป็นระบบสองก้อน',
          en:'Didymos means “twin” in Greek — it is a two-body system'},
  desc:{th:'ระบบดาวเคราะห์น้อยคู่ที่มนุษย์เคยลงมือเปลี่ยนวงโคจรจริง ยานดาร์ตพุ่งเข้าชนดวงเล็กชื่อไดมอร์ฟอสเมื่อปี 2565 ทำให้คาบโคจรรอบดวงใหญ่สั้นลง 32 นาที เป็นการทดสอบว่าถ้าวันหนึ่งต้องเบนวัตถุที่จะชนโลก วิธีนี้ใช้ได้จริงหรือไม่',
        en:'The double asteroid whose orbit humans have actually changed: in 2022 the DART spacecraft rammed the smaller body, Dimorphos, shortening its orbit around the primary by 32 minutes — a live test of whether we could deflect an incoming object.'}
},
{
  id:'eris', kind:'dwarf', layer:'dwarfs', color:0xd8d4cc, glow:'#d8d4cc',
  nm:{th:'อีริส', en:'Eris'}, sb:'136199 Eris (2003 UB313)', cls:'TransNeptunian Object',
  el:{a:67.93394688, e:0.438238535, i:43.925828, om:36.00477, w:150.794924, tp:2545407.716847, n:0.0017602478}, epoch:2461200.5,
  radius:1163, mass:1.6380e+22, gravity:0.808, rotH:25.9, aAU:67.93395, q:38.16267, ad:97.7052, orbitDays:204516.66,
  origin:{th:'เอริส เทพีแห่งความบาดหมางของกรีก — ตั้งชื่อประชดการถกเถียงที่มันจุดขึ้น',
          en:'Eris, Greek goddess of discord — a wry nod to the argument it started'},
  desc:{th:'วัตถุที่ทำให้พลูโตถูกปลดจากการเป็นดาวเคราะห์ เพราะมันมีมวลมากกว่าพลูโตแต่อยู่ไกลกว่า ถ้านับพลูโตเป็นดาวเคราะห์ก็ต้องนับอีริสด้วย สหพันธ์ดาราศาสตร์สากลจึงสร้างหมวด “ดาวเคราะห์แคระ” ขึ้นในปี 2549 ผิวของมันเป็นน้ำแข็งมีเทนที่สะท้อนแสงเกือบทั้งหมด',
        en:'The object that got Pluto demoted: it is more massive than Pluto but further out, so if Pluto counted as a planet then Eris had to as well. The IAU created the “dwarf planet” class in 2006 instead. Its surface is methane ice that reflects almost all the light falling on it.'}
},
{
  id:'makemake', kind:'dwarf', layer:'dwarfs', color:0xc8a894, glow:'#c8a894',
  nm:{th:'มาเกมาเก', en:'Makemake'}, sb:'136472 Makemake (2005 FY9)', cls:'TransNeptunian Object',
  el:{a:45.57093317, e:0.158888995, i:29.027856, om:79.294834, w:297.092273, tp:2408158.694099, n:0.0032038501}, epoch:2461200.5,
  radius:715, rotH:22.8266, aAU:45.57093, q:38.33021, ad:52.8117, orbitDays:112364.81,
  origin:{th:'มาเกมาเก เทพผู้สร้างมนุษย์ในความเชื่อของชาวราปานูอี เกาะอีสเตอร์',
          en:'Makemake, creator of humanity in the Rapa Nui religion of Easter Island'},
  desc:{th:'ดาวเคราะห์แคระในแถบไคเปอร์ที่สว่างเป็นอันดับสองรองจากพลูโต ผิวปกคลุมด้วยน้ำแข็งมีเทนเม็ดหยาบซึ่งใหญ่กว่าที่พบบนพลูโต และมีดวงจันทร์จาง ๆ หนึ่งดวงที่เพิ่งพบในปี 2559',
        en:'The second-brightest Kuiper belt dwarf after Pluto. Its surface is coated in coarse-grained methane ice — the grains are larger than Pluto’s — and it has one faint moon, spotted only in 2016.'}
},
{
  id:'haumea', kind:'dwarf', layer:'dwarfs', color:0xe0dcd4, glow:'#e0dcd4',
  nm:{th:'เฮาเมอา', en:'Haumea'}, sb:'136108 Haumea (2003 EL61)', cls:'TransNeptunian Object',
  el:{a:43.06029024, e:0.194443015, i:28.208474, om:121.786056, w:240.690547, tp:2500416.599615, n:0.0034880977}, epoch:2461200.5,
  radius:780, mass:4.0060e+21, gravity:0.439, rotH:3.9154, aAU:43.06029, q:34.68752, ad:51.4331, orbitDays:103208.12,
  origin:{th:'เฮาเมอา เทพีแห่งการให้กำเนิดของชาวฮาวาย',
          en:'Haumea, Hawaiian goddess of childbirth'},
  desc:{th:'ดาวเคราะห์แคระที่หมุนรอบตัวเองเร็วจนถูกเหวี่ยงเป็นทรงรูปไข่ยาว รอบหนึ่งใช้เวลาไม่ถึงสี่ชั่วโมง และเป็นวัตถุพ้นดาวเนปจูนดวงแรกที่พบว่ามีวงแหวน มีดวงจันทร์สองดวงชื่อฮีอิอากะและนามากา',
        en:'It spins so fast — under four hours per turn — that it has been flung into an elongated egg shape, and it was the first object beyond Neptune found to have a ring. Two moons, Hiʻiaka and Namaka, orbit it.'}
},
{
  id:'quaoar', kind:'tno', layer:'dwarfs', color:0xb89a8c, glow:'#b89a8c',
  nm:{th:'ควาโออาร์', en:'Quaoar'}, sb:'50000 Quaoar (2002 LM60)', cls:'TransNeptunian Object',
  el:{a:43.15617649, e:0.035200237, i:7.991576, om:188.919125, w:163.209051, tp:2480516.376493, n:0.0034764792}, epoch:2461200.5,
  radius:545, rotH:8.84, aAU:43.15618, q:41.63707, ad:44.6753, orbitDays:103553.04,
  origin:{th:'ควาโออาร์ เทพผู้สร้างในความเชื่อของชาวตองวา แถบลอสแอนเจลิส',
          en:'Quaoar, the creator deity of the Tongva people of the Los Angeles basin'},
  desc:{th:'วัตถุแถบไคเปอร์ที่มีวงแหวนอยู่ไกลจากตัวมันเกินกว่าที่ทฤษฎีเดิมบอกว่าวงแหวนจะอยู่ได้ ซึ่งบังคับให้นักดาราศาสตร์ทบทวนว่าวงแหวนก่อตัวและคงอยู่ได้อย่างไร มีดวงจันทร์หนึ่งดวงชื่อไวว็อต',
        en:'A Kuiper belt object with a ring sitting further out than theory says a ring should survive, forcing a rethink of how rings form and persist. It has one moon, Weywot.'}
},
{
  id:'orcus', kind:'tno', layer:'dwarfs', color:0xa8b0b8, glow:'#a8b0b8',
  nm:{th:'ออร์คัส', en:'Orcus'}, sb:'90482 Orcus (2004 DW)', cls:'TransNeptunian Object',
  el:{a:39.37686538, e:0.220524063, i:20.55681, om:268.405352, w:73.568486, tp:2504046.134962, n:0.0039888009}, epoch:2461200.5,
  radius:455, mass:6.3500e+20, gravity:0.205, rotH:13.188, aAU:39.37687, q:30.69332, ad:48.0604, orbitDays:90252.69,
  origin:{th:'ออร์คัส เทพผู้ลงโทษคนผิดคำสาบานในนรกของโรมัน',
          en:'Orcus, the Roman underworld god who punished broken oaths'},
  desc:{th:'วัตถุที่โคจรเป็นจังหวะเดียวกับพลูโตพอดี คือสองรอบต่อการโคจรของดาวเนปจูนสามรอบ แต่อยู่ตรงข้ามกันเสมอ จึงถูกเรียกเล่น ๆ ว่า “พลูโตตรงข้าม” มีดวงจันทร์ใหญ่เทียบตัวเองชื่อแวนธ์',
        en:'It keeps exactly the same rhythm as Pluto — two orbits for every three of Neptune’s — but always on the opposite side, earning it the nickname “anti-Pluto”. Its moon Vanth is large relative to it.'}
},
{
  id:'gonggong', kind:'tno', layer:'dwarfs', color:0xc08878, glow:'#c08878',
  nm:{th:'กงกง', en:'Gonggong'}, sb:'225088 Gonggong (2007 OR10)', cls:'TransNeptunian Object',
  el:{a:66.86666568, e:0.504251, i:30.899067, om:336.838316, w:206.623284, tp:2399252.724654, n:0.0018025593}, epoch:2461200.5,
  radius:615, mass:1.7500e+21, gravity:0.309, rotH:22.4, aAU:66.86667, q:33.14908, ad:100.5842, orbitDays:199716.03,
  origin:{th:'กงกง เทพน้ำผู้ก่อน้ำท่วมในตำนานจีน',
          en:'Gonggong, the Chinese water god who caused floods'},
  desc:{th:'หนึ่งในวัตถุที่ไกลที่สุดที่รู้ขนาดชัดเจน ผิวออกสีแดงเพราะมีน้ำแข็งมีเทนที่ถูกรังสีย่อยจนกลายเป็นสารประกอบคาร์บอนสีคล้ำ วงโคจรรีมากและตอนนี้อยู่ใกล้จุดไกลสุด',
        en:'One of the most distant objects whose size we know well. Its reddish tint comes from methane ice broken down by radiation into dark carbon compounds. Its orbit is highly elliptical and it is currently near its far point.'}
},
{
  id:'sedna', kind:'tno', layer:'dwarfs', color:0xc4705a, glow:'#c4705a',
  nm:{th:'เซดนา', en:'Sedna'}, sb:'90377 Sedna (2003 VB12)', cls:'TransNeptunian Object',
  el:{a:543.71952891, e:0.859882459, i:11.925276, om:144.506166, w:311.098773, tp:2479264.750687, n:0.0000777395}, epoch:2461200.5,
  radius:500, rEst:true, rotH:10.273, aAU:543.71953, q:76.18464, ad:1011.2544, orbitDays:4630851.18,
  origin:{th:'เซดนา เทพีแห่งทะเลของชาวอินูอิต ผู้อยู่ในมหาสมุทรอาร์กติกอันเยือกเย็น',
          en:'Sedna, the Inuit sea goddess who dwells in the frozen Arctic ocean'},
  desc:{th:'วัตถุที่วงโคจรรีจัดจนไกลออกไปเกือบพันหน่วยดาราศาสตร์ ใช้เวลาโคจรรอบดวงอาทิตย์กว่าหนึ่งหมื่นปี ระยะใกล้สุดของมันก็ยังไกลกว่าดาวเนปจูนเกือบสามเท่า ซึ่งอธิบายด้วยแรงโน้มถ่วงของดาวเคราะห์ที่รู้จักไม่ได้ และเป็นหนึ่งในหลักฐานที่ทำให้บางคนสงสัยว่ามีอะไรใหญ่ ๆ ซ่อนอยู่ไกลออกไป',
        en:'Its orbit is so stretched that it swings out towards a thousand astronomical units and takes over ten thousand years to go round once. Even its closest approach is nearly three times further than Neptune — something the known planets cannot explain, and one of the hints that keeps the search for a distant massive body alive.'}
},
{
  id:'arrokoth', kind:'tno', layer:'dwarfs', color:0xb07a68, glow:'#b07a68',
  nm:{th:'อาร์โรคอท', en:'Arrokoth'}, sb:'486958 Arrokoth (2014 MU69)', cls:'TransNeptunian Object',
  el:{a:44.05257836, e:0.035557176, i:2.450614, om:159.037727, w:188.850746, tp:2475741.403873, n:0.0033709094}, epoch:2461200.5,
  radius:9, rEst:true, rotH:15.918, aAU:44.05258, q:42.48619, ad:45.619, orbitDays:106796.11,
  origin:{th:'อาร์โรคอท แปลว่า “ท้องฟ้า” ในภาษาโพว์ฮาแทน ของชนพื้นเมืองอเมริกา',
          en:'Arrokoth means “sky” in the Powhatan language'},
  desc:{th:'วัตถุที่ไกลที่สุดที่ยานอวกาศเคยบินผ่าน เมื่อวันขึ้นปีใหม่ 2562 ภาพที่ได้เผยรูปร่างเหมือนตุ๊กตาหิมะสองก้อนเชื่อมกันแบบนุ่มนวล ไม่ใช่การชนแรง ๆ ซึ่งเป็นหลักฐานตรงที่สุดว่าก้อนแรกเริ่มของดาวเคราะห์ก่อตัวด้วยการค่อย ๆ มาบรรจบกัน',
        en:'The most distant object a spacecraft has ever visited, on New Year’s Day 2019. The images showed two lobes joined gently rather than smashed together — the most direct evidence yet that the first planetary building blocks formed by drifting quietly into contact.'}
},
{
  id:'halley', kind:'comet', layer:'comets', color:0x9fdcd4, glow:'#9fdcd4',
  nm:{th:'ฮัลเลย์ (1P)', en:'Halley (1P)'}, sb:'1P/Halley', cls:'Halley-type Comet*',
  el:{a:17.92863505, e:0.967935996, i:162.19053, om:59.098947, w:112.241431, tp:2446469.973616, n:0.0129832444}, epoch:2439875.5,
  radius:5.5, aAU:17.92864, q:0.57486, ad:35.2824, orbitDays:27728.05, active:true,
  origin:{th:'เอ็ดมันด์ ฮัลเลย์ ผู้คำนวณว่าดาวหางปี 1682 คือดวงเดียวกับที่เคยเห็นในปี 1607 และ 1531',
          en:'Edmond Halley, who worked out that the comets of 1682, 1607 and 1531 were one object'},
  desc:{th:'ดาวหางที่ทำให้มนุษย์เข้าใจว่าดาวหางไม่ใช่ลางร้ายที่มาแล้วหายไป แต่โคจรกลับมาตามกำหนด ฮัลเลย์ทำนายการกลับมาปี 1758 ได้ถูก แต่เสียชีวิตก่อนเห็น มันโคจรสวนทางกับดาวเคราะห์ทั้งระบบ กลับมาทุก 75–76 ปี ครั้งล่าสุดปี 2529 และจะกลับมาอีกปี 2604',
        en:'The comet that taught us comets are not omens but repeat visitors. Halley predicted its 1758 return correctly but died before seeing it. It runs backwards against the planets, returns every 75–76 years, last came by in 1986 and is due again in 2061.'}
},
{
  id:'encke', kind:'comet', layer:'comets', color:0x9fd8cc, glow:'#9fd8cc',
  nm:{th:'เองเคอ (2P)', en:'Encke (2P)'}, sb:'2P/Encke', cls:'Encke-type Comet',
  el:{a:2.2196209, e:0.847311424, i:11.368183, om:334.112805, w:187.205991, tp:2460239.895222, n:0.2980477621}, epoch:2459936.5,
  radius:2.4, rotH:11.083, aAU:2.21962, q:0.33891, ad:4.1003, orbitDays:1207.86, active:true,
  origin:{th:'โยฮันน์ ฟรันซ์ เองเคอ ผู้คำนวณว่าดาวหางที่เห็นหลายครั้งคือดวงเดียวกัน',
          en:'Johann Franz Encke, who showed several sightings were the same comet'},
  desc:{th:'ดาวหางที่มีคาบสั้นที่สุดในบรรดาดาวหางที่รู้จักดี เพียง 3.3 ปี วนเข้าออกถี่จนสารระเหยแทบหมด หัวจึงจางลงเรื่อย ๆ ฝุ่นที่มันทิ้งไว้ตามทางคือต้นเหตุของฝนดาวตกทอริดส์ในเดือนพฤศจิกายน',
        en:'The shortest period of any well-known comet — just 3.3 years. Cycling in and out so often has left it nearly stripped of volatiles and steadily fainter. The dust it has strewn along its path gives us the Taurid meteor shower each November.'}
},
{
  id:'tempeltuttle', kind:'comet', layer:'comets', color:0x8fd0d8, glow:'#8fd0d8',
  nm:{th:'เทมเพล–ทัตเทิล (55P)', en:'Tempel–Tuttle (55P)'}, sb:'55P/Tempel-Tuttle', cls:'Halley-type Comet*',
  el:{a:10.33833823, e:0.905552721, i:162.486575, om:235.270989, w:172.500274, tp:2450872.597734, n:0.0296502234}, epoch:2451040.5,
  radius:1.8, aAU:10.33834, q:0.97643, ad:19.7002, orbitDays:12141.56, active:true,
  origin:{th:'วิลเฮลม์ เทมเพล และ ฮอเรซ ทัตเทิล ผู้ค้นพบแยกกันในปี 1865–1866',
          en:'Wilhelm Tempel and Horace Tuttle, independent discoverers in 1865–66'},
  desc:{th:'ต้นตอของฝนดาวตกลีโอนิดส์ ทุก 33 ปีที่มันโคจรผ่านเข้ามาใหม่ ธารฝุ่นสด ๆ จะทำให้ฝนดาวตกกลางเดือนพฤศจิกายนกลายเป็น “พายุดาวตก” ที่นับได้หลายพันดวงต่อชั่วโมง อย่างที่เกิดในปี 2509 และ 2544',
        en:'The parent of the Leonid meteors. Every 33 years, when it swings back through, the fresh dust turns the mid-November shower into a storm of thousands of meteors an hour — as it did in 1966 and 2001.'}
},
{
  id:'churyumov', kind:'comet', layer:'comets', color:0xa8ccd8, glow:'#a8ccd8',
  nm:{th:'ชูรีอูมอฟ–เกราซีเมนโค (67P)', en:'Churyumov–Gerasimenko (67P)'}, sb:'67P/Churyumov-Gerasimenko', cls:'Jupiter-family Comet',
  el:{a:3.46224949, e:0.640908131, i:7.040295, om:50.135574, w:12.79825, tp:2457247.588658, n:0.1529912292}, epoch:2457305.5,
  radius:1.7, mass:9.9216e+12, gravity:0.000229, rotH:12.76129, aAU:3.46225, q:1.24327, ad:5.6812, orbitDays:2353.08, active:true,
  origin:{th:'คลิม ชูรีอูมอฟ และ สเวตลานา เกราซีเมนโค ผู้ค้นพบในปี 1969',
          en:'Klim Churyumov and Svetlana Gerasimenko, who found it in 1969'},
  desc:{th:'ดาวหางดวงแรกที่มียานโคจรตามไปด้วยเป็นปี ๆ และหย่อนยานลูกลงไปแตะผิว ภาพที่ได้เผยรูปร่างเหมือนเป็ดยางสองก้อนติดกัน มีหน้าผาสูง เนินทราย และไอพุ่งออกมาเป็นลำ ๆ เมื่อเข้าใกล้ดวงอาทิตย์',
        en:'The first comet escorted for years by an orbiter, which dropped a lander onto its surface. The images revealed a rubber-duck shape of two joined lobes, with cliffs, dune fields and jets that switched on as it neared the Sun.'}
},
{
  id:'hartley2', kind:'comet', layer:'comets', color:0x9cd4c8, glow:'#9cd4c8',
  nm:{th:'ฮาร์ตลีย์ 2 (103P)', en:'Hartley 2 (103P)'}, sb:'103P/Hartley 2', cls:'Jupiter-family Comet',
  el:{a:3.47565249, e:0.693597857, i:13.599468, om:219.742174, w:181.321844, tp:2457863.957983, n:0.1521071235}, epoch:2457152.5,
  radius:0.8, rotH:18.1, aAU:3.47565, q:1.06495, ad:5.8864, orbitDays:2366.75, active:true,
  origin:{th:'มัลคอล์ม ฮาร์ตลีย์ ผู้ค้นพบจากภาพถ่ายในปี 1986',
          en:'Malcolm Hartley, who found it on photographic plates in 1986'},
  desc:{th:'ดาวหางเล็กแต่คึกคักผิดขนาด ยานที่บินผ่านในปี 2553 เห็นไอน้ำพุ่งออกมาพร้อมก้อนน้ำแข็งลอยล่องอยู่รอบตัว และพบว่าน้ำในดาวหางดวงนี้มีอัตราส่วนไอโซโทปใกล้เคียงน้ำในมหาสมุทรโลก',
        en:'A small comet that is far more active than its size suggests. A 2010 flyby saw jets of water vapour with chunks of ice drifting around the nucleus, and found its water has an isotope ratio close to Earth’s oceans.'}
},
{
  id:'swifttuttle', kind:'comet', layer:'comets', color:0x8fc8d8, glow:'#8fc8d8',
  nm:{th:'สวิฟต์–ทัตเทิล (109P)', en:'Swift–Tuttle (109P)'}, sb:'109P/Swift-Tuttle', cls:'Halley-type Comet*',
  el:{a:26.0920695, e:0.963225755, i:113.453817, om:139.381192, w:152.982168, tp:2448968.499785, n:0.0073950529}, epoch:2450000.5,
  radius:13, aAU:26.09207, q:0.95952, ad:51.2246, orbitDays:48681.19, active:true,
  origin:{th:'ลูอิส สวิฟต์ และ ฮอเรซ ทัตเทิล ผู้ค้นพบในปี 1862',
          en:'Lewis Swift and Horace Tuttle, discoverers in 1862'},
  desc:{th:'ต้นตอของฝนดาวตกเพอร์เซอิดส์กลางเดือนสิงหาคม และเป็นวัตถุขนาดใหญ่ที่โคจรตัดวงโคจรโลก นิวเคลียสกว้างราว 26 กิโลเมตร ใหญ่กว่าวัตถุที่ทำให้ไดโนเสาร์สูญพันธุ์ แต่วงโคจรถูกคำนวณไว้แล้วว่าไม่ชนโลกในอีกหลายพันปีข้างหน้า',
        en:'The source of the mid-August Perseids and the largest object known to cross Earth’s orbit. Its nucleus is about 26 km across — bigger than the impactor that ended the dinosaurs — though its path is charted well enough to rule out a hit for millennia.'}
},
{
  id:'halebopp', kind:'comet', layer:'comets', color:0xb8e0e8, glow:'#b8e0e8',
  nm:{th:'เฮล–บอปป์', en:'Hale–Bopp'}, sb:'C/1995 O1 (Hale-Bopp)', cls:'Comet',
  el:{a:177.43338391, e:0.994981003, i:89.287594, om:282.733421, w:130.414667, tp:2450537.134907, n:0.0004170144}, epoch:2459837.5,
  radius:30, aAU:177.43338, q:0.89054, ad:353.9762, orbitDays:863279.5, active:true,
  origin:{th:'อลัน เฮล และ ทอมัส บอปป์ ค้นพบแยกกันในคืนเดียวกันของปี 1995',
          en:'Alan Hale and Thomas Bopp, who spotted it independently on the same night in 1995'},
  desc:{th:'ดาวหางใหญ่แห่งปี 2540 ที่คนทั่วโลกมองเห็นด้วยตาเปล่านานถึง 18 เดือน นานกว่าดาวหางดวงใดในประวัติศาสตร์ที่บันทึกไว้ นิวเคลียสใหญ่ผิดปกติจึงพ่นฝุ่นได้มหาศาล และเห็นหางสองชนิดแยกกันชัดเจน คือหางฝุ่นสีขาวโค้งและหางไอออนสีฟ้าตรง',
        en:'The great comet of 1997, visible to the naked eye for 18 months — longer than any comet on record. Its unusually large nucleus poured out enormous amounts of dust, and it showed both tail types clearly: a curved white dust tail and a straight blue ion tail.'}
},
{
  id:'neowise', kind:'comet', layer:'comets', color:0xc8e4d8, glow:'#c8e4d8',
  nm:{th:'นีโอไวส์', en:'NEOWISE'}, sb:'C/2020 F3 (NEOWISE)', cls:'Comet',
  el:{a:358.46795655, e:0.999178026, i:128.937503, om:61.010428, w:37.278658, tp:2459034.178898, n:0.0001452207}, epoch:2459036.5,
  radius:2.5, rEst:true, aAU:358.46796, q:0.29465, ad:716.6413, orbitDays:2478985.22, active:true,
  origin:{th:'ตั้งตามกล้องโทรทรรศน์อวกาศนีโอไวส์ที่ตรวจพบมันในปี 2563',
          en:'Named for the NEOWISE space telescope that detected it in 2020'},
  desc:{th:'ดาวหางสว่างดวงแรกในรอบหลายปีที่คนซีกโลกเหนือถ่ายรูปกันทั่วบ้านทั่วเมืองในกลางปี 2563 หางฝุ่นกว้างเห็นชัดแม้ในเมืองที่มีแสงรบกวน มันไม่ใช่ดาวหางประจำ คาบโคจรยาวราวเจ็ดพันปี',
        en:'The first bright comet in years, photographed everywhere across the northern hemisphere in mid-2020 — its broad dust tail showed up even through city light. It is no regular visitor: one orbit takes roughly seven thousand years.'}
},
{
  id:'oumuamua', kind:'ism', layer:'comets', color:0xb49ae8, glow:'#b49ae8',
  nm:{th:'โอวูมูอามูอา (1I)', en:'ʻOumuamua (1I)'}, sb:'\'Oumuamua (A/2017 U1)', cls:'Hyperbolic Asteroid',
  el:{a:-1.27234501, e:1.201133796, i:122.741706, om:24.59691, w:241.810536, tp:2458006.007321, n:0.6867469493}, epoch:2458080.5,
  radius:0.1, rEst:true, rotH:7.937, q:0.25591, active:false,
  origin:{th:'โอวูมูอามูอา ภาษาฮาวาย แปลว่า “ผู้สอดส่องที่มาถึงก่อน”',
          en:'ʻOumuamua is Hawaiian for “a messenger reaching out from the distant past”'},
  desc:{th:'วัตถุดวงแรกที่ยืนยันได้ว่ามาจากนอกระบบสุริยะ ค้นพบปี 2560 ตอนกำลังพุ่งออกไปแล้ว รูปร่างยาวผิดปกติเหมือนซิการ์หรือแผ่นจานบิน และเร่งความเร็วขึ้นเล็กน้อยโดยไม่มีหางให้เห็น ซึ่งยังหาคำอธิบายที่ทุกคนเห็นพ้องไม่ได้',
        en:'The first object confirmed to come from outside the solar system, found in 2017 already on its way out. It is oddly elongated — cigar or pancake — and accelerated slightly without showing any tail, which still has no agreed explanation.'}
},
{
  id:'borisov', kind:'ism', layer:'comets', color:0xa898e8, glow:'#a898e8',
  nm:{th:'โบริซอฟ (2I)', en:'Borisov (2I)'}, sb:'C/2019 Q4 (Borisov)', cls:'Hyperbolic Comet',
  el:{a:-0.85149226, e:3.356475783, i:44.052642, om:308.147729, w:209.123686, tp:2458826.052846, n:1.2543912636}, epoch:2458853.5,
  radius:0.5, rEst:true, q:2.00652, active:true,
  origin:{th:'เกนนาดี โบริซอฟ นักดาราศาสตร์สมัครเล่นชาวไครเมียที่พบมันด้วยกล้องที่ประกอบเอง',
          en:'Gennadiy Borisov, the amateur astronomer who found it with a telescope he built himself'},
  desc:{th:'วัตถุจากนอกระบบดวงที่สอง พบในปี 2562 และเป็นดาวหางเต็มตัวที่มีหางชัดเจน ต่างจากดวงแรก การวิเคราะห์แสงพบคาร์บอนมอนอกไซด์มากเป็นพิเศษ บอกว่ามันก่อตัวในย่านที่หนาวจัดรอบดาวฤกษ์ดวงอื่น',
        en:'The second interstellar visitor, found in 2019, and unlike the first it was a proper comet with an obvious tail. Its light showed an unusual abundance of carbon monoxide, pointing to birth in a very cold zone around another star.'}
},
{
  id:'atlas3i', kind:'ism', layer:'comets', color:0xc0a0f0, glow:'#c0a0f0',
  nm:{th:'แอตลาส (3I)', en:'ATLAS (3I)'}, sb:'C/2025 N1 (ATLAS)', cls:'Hyperbolic Comet',
  el:{a:-0.26383745, e:6.141351449, i:175.116457, om:322.169609, w:128.02287, tp:2460977.995263, n:7.2727626099}, epoch:2461090.5,
  radius:2.8, rEst:true, q:1.35648, active:true,
  origin:{th:'ตั้งตามเครือข่ายกล้องสำรวจแอตลาสที่ตรวจพบมันในเดือนกรกฎาคม 2568',
          en:'Named for the ATLAS survey telescopes that detected it in July 2025'},
  desc:{th:'วัตถุจากนอกระบบสุริยะดวงที่สาม พบเมื่อกลางปี 2568 พุ่งเข้ามาด้วยความเร็วสูงและวงโคจรเกือบสวนทางกับระนาบดาวเคราะห์ ผ่านจุดใกล้ดวงอาทิตย์ที่สุดปลายปีเดียวกัน จากนั้นก็ออกจากระบบสุริยะไปโดยไม่กลับมาอีก',
        en:'The third known interstellar object, caught in mid-2025 racing in on a path almost exactly counter to the plane of the planets. It rounded the Sun late that year and is now leaving the solar system for good.'}
},
{
  id:'dinkinesh', kind:'asteroid', layer:'asteroids', color:0x9a8e80, glow:'#9a8e80',
  nm:{th:'ดินคินเนช', en:'Dinkinesh'}, sb:'152830 Dinkinesh (1999 VD57)', cls:'Main-belt Asteroid',
  el:{a:2.19176875, e:0.112681714, i:2.093117, om:21.352705, w:66.916371, tp:2461103.025723, n:0.3037469869}, epoch:2461200.5,
  radius:0.3595, mass:4.9443e+11, gravity:0.000255, rotH:52.67, aAU:2.19177, q:1.9448, ad:2.4387, orbitDays:1185.2,
  origin:{th:'ดินคิเนช ภาษาอัมฮาริก แปลว่า “เธอช่างน่าอัศจรรย์” — ชื่อฟอสซิลลูซีในเอธิโอเปีย',
          en:'“Dinkinesh” is Amharic for “you are marvellous” — the Ethiopian name for the Lucy fossil'},
  desc:{th:'ดาวเคราะห์น้อยดวงแรกที่ยานลูซีบินผ่านเมื่อปี 2566 ตอนแรกคิดว่าเป็นก้อนเดียว แต่ภาพที่ส่งกลับมาเผยว่ามีดวงจันทร์เล็ก ๆ ที่ตัวมันเองเป็นก้อนสองก้อนติดกัน ซึ่งไม่เคยพบมาก่อน',
        en:'The first asteroid Lucy flew past, in 2023. Expected to be a single rock, it turned out to have a small moon that is itself two lobes stuck together — a configuration never seen before.'}
},
{
  id:'eurybates', kind:'asteroid', layer:'asteroids', color:0x6e6a66, glow:'#6e6a66',
  nm:{th:'ยูริเบตีส', en:'Eurybates'}, sb:'3548 Eurybates (1973 SO)', cls:'Jupiter Trojan',
  el:{a:5.21737162, e:0.090598672, i:8.051473, om:43.558728, w:28.699682, tp:2459680.040793, n:0.0827039814}, epoch:2461200.5,
  radius:31.9425, rotH:8.711, aAU:5.21737, q:4.74468, ad:5.6901, orbitDays:4352.87,
  origin:{th:'ยูริเบตีส ผู้ประกาศข่าวของกษัตริย์อากาเมมนอนในมหากาพย์อีเลียด',
          en:'Eurybates, herald to Agamemnon in the Iliad'},
  desc:{th:'ดาวเคราะห์น้อยโทรจันของดาวพฤหัสบดี เป้าหมายของยานลูซี น่าจะเป็นเศษที่เหลือจากการชนครั้งใหญ่ และมีดวงจันทร์จิ๋วชื่อเควตาโคจรรอบ',
        en:'A Jupiter Trojan on Lucy’s tour, thought to be a fragment from a large collision, with a tiny moon named Queta.'}
},
{
  id:'polymele', kind:'asteroid', layer:'asteroids', color:0x7a6e64, glow:'#7a6e64',
  nm:{th:'พอลิมีลี', en:'Polymele'}, sb:'15094 Polymele (1999 WB2)', cls:'Jupiter Trojan',
  el:{a:5.19151413, e:0.095922458, i:12.977352, om:50.331057, w:5.865299, tp:2459479.21508, n:0.0833226383}, epoch:2461200.5,
  radius:10.5375, rotH:5.8607, aAU:5.19151, q:4.69353, ad:5.6895, orbitDays:4320.55,
  origin:{th:'พอลิมีลี นางไม้ในตำนานกรีก',
          en:'Polymele, a nymph of Greek myth'},
  desc:{th:'ดาวเคราะห์น้อยที่มีชื่อเรียกอย่างเป็นทางการ ดูค่าวงโคจรและขนาดได้จากตารางข้างล่าง',
        en:'A formally named asteroid — its orbit and size are in the table below.'}
},
{
  id:'leucus', kind:'asteroid', layer:'asteroids', color:0x8a7060, glow:'#8a7060',
  nm:{th:'ลูคัส', en:'Leucus'}, sb:'11351 Leucus (1997 TS25)', cls:'Jupiter Trojan',
  el:{a:5.31238283, e:0.064957898, i:11.543417, om:251.079934, w:162.404839, tp:2459471.550179, n:0.080495208}, epoch:2461200.5,
  radius:17.0775, rotH:445.924, aAU:5.31238, q:4.9673, ad:5.6575, orbitDays:4472.32,
  origin:{th:'ลูคัส สหายของโอดิสเซียส',
          en:'Leucus, a companion of Odysseus'},
  desc:{th:'โทรจันที่หมุนรอบตัวเองช้ามาก รอบหนึ่งกินเวลากว่า 445 ชั่วโมง หรือราว 19 วัน ซึ่งช้าที่สุดในบรรดาเป้าหมายของยานลูซี',
        en:'A Trojan that turns once every 445 hours — about nineteen days — the slowest rotator among Lucy’s targets.'}
},
{
  id:'orus', kind:'asteroid', layer:'asteroids', color:0x6a625a, glow:'#6a625a',
  nm:{th:'ออรัส', en:'Orus'}, sb:'21900 Orus (1999 VQ10)', cls:'Jupiter Trojan',
  el:{a:5.12337424, e:0.036725406, i:8.46858, om:258.550443, w:182.788493, tp:2460060.104653, n:0.0849904157}, epoch:2461200.5,
  radius:25.405, rotH:13.45, aAU:5.12337, q:4.93522, ad:5.3115, orbitDays:4235.77,
  origin:{th:'ออรัส นักรบกรีกในสงครามกรุงทรอย',
          en:'Orus, a Greek warrior at Troy'},
  desc:{th:'ดาวเคราะห์น้อยที่มีชื่อเรียกอย่างเป็นทางการ ดูค่าวงโคจรและขนาดได้จากตารางข้างล่าง',
        en:'A formally named asteroid — its orbit and size are in the table below.'}
},
{
  id:'patroclus', kind:'asteroid', layer:'asteroids', color:0x76706a, glow:'#76706a',
  nm:{th:'แพโทรคลัส', en:'Patroclus'}, sb:'617 Patroclus (A906 UL)', cls:'Jupiter Trojan',
  el:{a:5.20597517, e:0.139146792, i:22.063591, om:44.349688, w:308.837728, tp:2460493.360075, n:0.0829757019}, epoch:2461200.5,
  radius:70.181, rotH:102.8, aAU:5.20598, q:4.48158, ad:5.9304, orbitDays:4338.62,
  origin:{th:'แพโทรคลัส สหายสนิทของอคิลลีส',
          en:'Patroclus, the close companion of Achilles'},
  desc:{th:'ระบบโทรจันคู่ที่สองก้อนขนาดพอ ๆ กันโคจรรอบกัน (อีกก้อนชื่อเมโนเทียส) เป็นเป้าหมายสุดท้ายของยานลูซีในปี 2576',
        en:'A binary Trojan of two nearly equal bodies orbiting each other — the companion is Menoetius — and Lucy’s final target, in 2033.'}
},
{
  id:'borrelly', kind:'comet', layer:'comets', color:0x9fd0cc, glow:'#9fd0cc',
  nm:{th:'บอร์เรลลี (19P)', en:'Borrelly (19P)'}, sb:'19P/Borrelly', cls:'Jupiter-family Comet',
  el:{a:3.60696135, e:0.637905167, i:29.317423, om:74.298103, w:351.863257, tp:2459612.267126, n:0.1438771549}, epoch:2459286.5,
  radius:2.4, aAU:3.60696, q:1.30606, ad:5.9079, orbitDays:2502.13, active:true,
  origin:{th:'อัลฟงส์ บอร์เรลลี ผู้ค้นพบในปี 1904',
          en:'Alphonse Borrelly, who found it in 1904'},
  desc:{th:'ยานดีปสเปซ 1 บินผ่านเมื่อปี 2544 ได้ภาพนิวเคลียสรูปกระดูกไก่ที่ผิวดำสนิทและแห้งผาก ไม่มีน้ำแข็งให้เห็นบนพื้นผิวเลย',
        en:'Deep Space 1 flew past in 2001 and returned images of a bowling-pin nucleus, pitch black and bone dry, with no surface ice visible at all.'}
},
{
  id:'wild2', kind:'comet', layer:'comets', color:0xa8d8d0, glow:'#a8d8d0',
  nm:{th:'ไวลด์ 2 (81P)', en:'Wild 2 (81P)'}, sb:'81P/Wild 2', cls:'Jupiter-family Comet',
  el:{a:3.44974558, e:0.537398907, i:3.237004, om:136.110221, w:41.725231, tp:2459929.28458, n:0.1538237782}, epoch:2458808.5,
  radius:2, aAU:3.44975, q:1.59586, ad:5.3036, orbitDays:2340.34, active:true,
  origin:{th:'เพาล์ ไวลด์ ผู้ค้นพบในปี 1978',
          en:'Paul Wild, who discovered it in 1978'},
  desc:{th:'ยานสตาร์ดัสต์บินผ่านเมื่อปี 2547 แล้วเก็บฝุ่นจากหางกลับมาถึงโลกในปี 2549 เป็นตัวอย่างจากดาวหางชุดแรกที่มนุษย์ได้จับต้อง ในฝุ่นพบแร่ที่ก่อตัวได้เฉพาะที่อุณหภูมิสูงมาก แปลว่าวัสดุจากใกล้ดวงอาทิตย์ถูกพัดออกไปไกลถึงขอบระบบ',
        en:'Stardust flew through its tail in 2004 and brought the dust home in 2006 — the first cometary samples ever held. They contained minerals that form only at very high temperature, showing material from near the Sun was flung to the system’s edge.'}
},
{
  id:'tempel1', kind:'comet', layer:'comets', color:0x9cccc4, glow:'#9cccc4',
  nm:{th:'เทมเพล 1 (9P)', en:'Tempel 1 (9P)'}, sb:'9P/Tempel 1', cls:'Jupiter-family Comet',
  el:{a:3.14613376, e:0.509702833, i:10.473428, om:68.753575, w:179.197275, tp:2457603.070725, n:0.1766193571}, epoch:2457470.5,
  radius:3, rotH:40.7, aAU:3.14613, q:1.54254, ad:4.7497, orbitDays:2038.28, active:true,
  origin:{th:'วิลเฮลม์ เทมเพล ผู้ค้นพบในปี 1867',
          en:'Wilhelm Tempel, who discovered it in 1867'},
  desc:{th:'ดาวหางดวงเดียวที่มนุษย์ยิงอะไรใส่โดยตั้งใจ ยานดีปอิมแพกต์ปล่อยลูกทองแดงหนัก 370 กิโลกรัมพุ่งชนเมื่อปี 2548 เพื่อดูว่าข้างในเป็นอะไร ฝุ่นที่ฟุ้งออกมาละเอียดกว่าที่ทุกคนคาดมาก',
        en:'The only comet humans have deliberately hit: in 2005 Deep Impact drove a 370 kg copper slug into it to see what lay inside. The plume was far finer-grained than anyone expected.'}
},
{
  id:'midas', kind:'asteroid', layer:'asteroids', color:0x8c8074, glow:'#8c8074',
  nm:{th:'ไมดาส', en:'Midas'}, sb:'1981 Midas (1973 EA)', cls:'Apollo',
  el:{a:1.77623187, e:0.650431447, i:39.82206, om:356.788994, w:267.845261, tp:2460843.507025, n:0.4163461828}, epoch:2461200.5,
  radius:1.7, rotH:5.22, aAU:1.77623, q:0.62091, ad:2.9315, orbitDays:864.67,
  origin:{th:'ไมดาส กษัตริย์ในตำนานที่แตะอะไรก็กลายเป็นทอง',
          en:'King Midas, whose touch turned things to gold'},
  desc:{th:'ดาวเคราะห์น้อยที่มีชื่อเรียกอย่างเป็นทางการ ดูค่าวงโคจรและขนาดได้จากตารางข้างล่าง',
        en:'A formally named asteroid — its orbit and size are in the table below.'}
},
{
  id:'adonis', kind:'asteroid', layer:'asteroids', color:0x94867a, glow:'#94867a',
  nm:{th:'อะโดนิส', en:'Adonis'}, sb:'2101 Adonis (1936 CA)', cls:'Apollo',
  el:{a:1.87378368, e:0.764120991, i:1.31999, om:349.405216, w:43.705078, tp:2460936.774088, n:0.3842597498}, epoch:2461200.5,
  radius:0.3, aAU:1.87378, q:0.44199, ad:3.3056, orbitDays:936.87,
  origin:{th:'อะโดนิส ชายหนุ่มรูปงามในตำนานกรีก',
          en:'Adonis, the beautiful youth of Greek myth'},
  desc:{th:'ดาวเคราะห์น้อยที่มีชื่อเรียกอย่างเป็นทางการ ดูค่าวงโคจรและขนาดได้จากตารางข้างล่าง',
        en:'A formally named asteroid — its orbit and size are in the table below.'}
},
{
  id:'hermes', kind:'asteroid', layer:'asteroids', color:0x8a7e72, glow:'#8a7e72',
  nm:{th:'เฮอร์มีส', en:'Hermes'}, sb:'69230 Hermes (1937 UB)', cls:'Apollo',
  el:{a:1.65509278, e:0.623931662, i:6.067204, om:34.034033, w:92.931104, tp:2461552.397425, n:0.4628822818}, epoch:2461200.5,
  radius:1, rEst:true, rotH:13.894, aAU:1.65509, q:0.62243, ad:2.6878, orbitDays:777.74,
  origin:{th:'เฮอร์มีส เทพผู้สื่อสารของกรีก',
          en:'Hermes, messenger of the Greek gods'},
  desc:{th:'ค้นพบเมื่อปี 2480 ตอนเฉียดโลกใกล้กว่าดวงจันทร์สองเท่า แล้ว “หาย” ไปนานถึง 66 ปี เพราะสังเกตได้ไม่นานพอจะคำนวณวงโคจร กลับมาพบใหม่ในปี 2546 และพบว่าเป็นก้อนคู่',
        en:'Found in 1937 as it passed twice the Moon’s distance, then lost for 66 years because it was not tracked long enough to pin down its orbit. Recovered in 2003 — and found to be a binary.'}
},
{
  id:'braille', kind:'asteroid', layer:'asteroids', color:0x7e746a, glow:'#7e746a',
  nm:{th:'เบรลล์', en:'Braille'}, sb:'9969 Braille (1992 KD)', cls:'Mars-crossing Asteroid',
  el:{a:2.33948434, e:0.434070017, i:29.020962, om:241.899069, w:356.109344, tp:2460555.372249, n:0.2754380019}, epoch:2461200.5,
  radius:1, rEst:true, rotH:226.4, aAU:2.33948, q:1.32398, ad:3.355, orbitDays:1307.01,
  origin:{th:'หลุยส์ เบรลล์ ผู้คิดค้นอักษรเบรลล์',
          en:'Louis Braille, inventor of the raised-dot alphabet'},
  desc:{th:'ยานดีปสเปซ 1 บินผ่านเมื่อปี 2542 เป็นการทดสอบระบบนำทางอัตโนมัติ แต่พลาดเป้าไปไกลกว่าแผน จึงได้ภาพเพียงไม่กี่ภาพและเบลอ',
        en:'Deep Space 1 flew by in 1999 to test autonomous navigation, but missed by far more than planned — only a few blurred frames came back.'}
},
{
  id:'icarus', kind:'asteroid', layer:'asteroids', color:0xa08a70, glow:'#a08a70',
  nm:{th:'อิคารัส', en:'Icarus'}, sb:'1566 Icarus (1949 MA)', cls:'Apollo',
  el:{a:1.07799421, e:0.827018851, i:22.80164, om:87.948565, w:31.444394, tp:2461235.495781, n:0.8806015185}, epoch:2461200.5,
  radius:0.5, rotH:2.2726, aAU:1.07799, q:0.18647, ad:1.9695, orbitDays:408.81,
  origin:{th:'อิคารัส ผู้บินเข้าใกล้ดวงอาทิตย์จนปีกขี้ผึ้งละลาย',
          en:'Icarus, who flew too near the Sun and lost his wax wings'},
  desc:{th:'โคจรเข้าใกล้ดวงอาทิตย์กว่าดาวพุธเสียอีก ผิวร้อนถึงราว 600 องศาเซลเซียสทุกครั้งที่ผ่านจุดใกล้สุด สมชื่อที่ตั้งให้',
        en:'It swings closer to the Sun than Mercury does, and its surface reaches some 600 °C at every perihelion — living up to its name.'}
},
{
  id:'phaethon', kind:'asteroid', layer:'asteroids', color:0x8fa0b0, glow:'#8fa0b0',
  nm:{th:'เฟธอน', en:'Phaethon'}, sb:'3200 Phaethon (1983 TB)', cls:'Apollo',
  el:{a:1.27146462, e:0.889672284, i:22.310527, om:265.098806, w:322.300168, tp:2461285.616438, n:0.687460348}, epoch:2461200.5,
  radius:3.125, rotH:3.604, aAU:1.27146, q:0.14028, ad:2.4027, orbitDays:523.67,
  origin:{th:'เฟธอน บุตรของเทพสุริยะผู้ขับรถม้าพระอาทิตย์จนเกือบเผาโลก',
          en:'Phaethon, son of the sun god, who nearly burned the world driving the solar chariot'},
  desc:{th:'จัดเป็นดาวเคราะห์น้อยแต่ทำตัวเหมือนดาวหาง — เป็นต้นตอของฝนดาวตกเจมินิดส์ในเดือนธันวาคม ซึ่งปกติแล้วฝนดาวตกต้องมาจากดาวหาง ทุกครั้งที่เข้าใกล้ดวงอาทิตย์ผิวจะร้อนจนแตกและปล่อยฝุ่นออกมา',
        en:'Classified as an asteroid but behaving like a comet: it is the source of December’s Geminid meteors, which normally require a comet. Each close pass bakes its surface until it cracks and sheds dust.'}
},
{
  id:'geographos', kind:'asteroid', layer:'asteroids', color:0x998d80, glow:'#998d80',
  nm:{th:'จีโอกราฟอส', en:'Geographos'}, sb:'1620 Geographos (1951 RA)', cls:'Apollo',
  el:{a:1.24580362, e:0.335517778, i:13.336755, om:337.134866, w:277.029068, tp:2461208.006242, n:0.7088097613}, epoch:2461200.5,
  radius:1.28, rotH:5.22204, aAU:1.2458, q:0.82781, ad:1.6638, orbitDays:507.89,
  origin:{th:'ตั้งเป็นเกียรติแก่สมาคมภูมิศาสตร์แห่งชาติสหรัฐ',
          en:'Named for the National Geographic Society'},
  desc:{th:'ก้อนหินที่ยาวเรียวที่สุดก้อนหนึ่งเท่าที่รู้จัก ยาวกว่ากว้างราวสองเท่าครึ่ง เรดาร์เผยรูปร่างเหมือนซิการ์',
        en:'One of the most elongated bodies known — about two and a half times longer than it is wide, shaped like a cigar in radar images.'}
}
];

/* ── ยานอวกาศ ────────────────────────────────────────────────────────────
      องค์ประกอบวงโคจรมาจาก JPL Horizons (ระบบพิกัดสุริยวิถี ศูนย์กลางดวงอาทิตย์)
      ยานทั้งหมดในรายการนี้ดับเครื่องยนต์แล้ว บินตามแรงโน้มถ่วงล้วน ๆ
      จึงใช้องค์ประกอบชุดเดียวคำนวณต่อไปได้ — ห้าลำแรกมี e > 1 คือกำลังหลุดพ้น
      ระบบสุริยะไปตลอด ส่วนพาร์เกอร์เป็นวงรีคาบ 88 วัน
      กล้องเจมส์ เว็บบ์ ใช้ special:'l2' คือคำนวณจากตำแหน่งโลกโดยตรง
      ไม่ใช้วงโคจรรอบดวงอาทิตย์ เพราะของจริงเกาะกลุ่มกับโลกไปตลอด
      span = ขนาดตัวยานโดยประมาณ (เมตร) ใช้กำหนดมาตราส่วนตอนซูมเข้าไปดู ────── */
const CRAFT = [
{
  id:'voyager1', kind:'craft', layer:'craft', craft:true, model:'probe', point:'earth',
  color:0xd8dde6, glow:'#d8dde6',
  nm:{th:'วอยเอเจอร์ 1', en:'Voyager 1'}, span:12, mass:825, launch:'1977-09-05',
  el:{a:-3.21551569, e:3.70332582, i:35.767553, om:178.885605, w:338.243848, tp:2444233.586118, n:0.1709338699}, epoch:2461284.5,
  q:8.69259,
  status:{th:'ยังส่งสัญญาณ', en:'still transmitting'},
  origin:{th:'voyager แปลว่า “ผู้เดินทางไกล”',
          en:'“Voyager” — one who makes a long journey'},
  desc:{th:'วัตถุที่มนุษย์สร้างซึ่งอยู่ไกลที่สุด ข้ามเฮลิโอพอสออกไปสู่อวกาศระหว่างดาวเมื่อปี 2555 คำสั่งจากโลกไปถึงตัวยานใช้เวลาข้างละกว่า 22 ชั่วโมง เครื่องกำเนิดไฟฟ้าพลูโตเนียมอ่อนแรงลงทุกปี ทีมงานจึงต้องปิดอุปกรณ์ทีละชิ้นเพื่อยืดอายุออกไปให้นานที่สุด',
        en:'The most distant human-made object, out past the heliopause in interstellar space since 2012. A command from Earth takes over 22 hours each way, and as its plutonium generator weakens the team shuts down one instrument at a time to stretch its life.'}
},
{
  id:'voyager2', kind:'craft', layer:'craft', craft:true, model:'probe', point:'earth',
  color:0xc8cfda, glow:'#c8cfda',
  nm:{th:'วอยเอเจอร์ 2', en:'Voyager 2'}, span:12, mass:825, launch:'1977-08-20',
  el:{a:-4.02038235, e:6.279038943, i:78.987519, om:101.812039, w:130.02315, tp:2445454.303959, n:0.1222652492}, epoch:2461284.5,
  q:21.22375,
  status:{th:'ยังส่งสัญญาณ', en:'still transmitting'},
  origin:{th:'ปล่อยก่อนวอยเอเจอร์ 1 สองสัปดาห์ แต่เดินทางเส้นทางที่ช้ากว่า',
          en:'Launched two weeks before Voyager 1, but on a slower route'},
  desc:{th:'ยานลำเดียวที่ได้ไปเยือนทั้งดาวยูเรนัสและดาวเนปจูน เพราะจังหวะที่ดาวเคราะห์นอกเรียงตัวให้เหวี่ยงต่อกันได้แบบนั้นเกิดขึ้นทุก 176 ปี หลังผ่านดาวเนปจูนมันถูกเหวี่ยงลงใต้ระนาบสุริยวิถีเกือบ 80 องศา แล้วข้ามเฮลิโอพอสตามลำพี่ไปในปี 2561',
        en:'The only spacecraft to visit Uranus and Neptune — the planetary alignment that allowed that chain of gravity assists comes round once every 176 years. Neptune flung it nearly 80° below the ecliptic, and it crossed the heliopause in 2018.'}
},
{
  id:'pioneer10', kind:'craft', layer:'craft', craft:true, model:'probe', point:'earth',
  color:0xb8bcc4, glow:'#b8bcc4',
  nm:{th:'ไพโอเนียร์ 10', en:'Pioneer 10'}, span:9, mass:258, launch:'1972-03-02',
  el:{a:-6.93474404, e:1.744963384, i:3.127083, om:332.906536, w:346.239079, tp:2441999.554846, n:0.0539707458}, epoch:2461284.5,
  q:5.16613,
  status:{th:'ขาดการติดต่อ ปี 2546', en:'contact lost in 2003'},
  origin:{th:'pioneer แปลว่า “ผู้เบิกทาง”',
          en:'“Pioneer” — the one who goes first'},
  desc:{th:'ยานลำแรกที่ผ่านแถบดาวเคราะห์น้อยไปได้ และลำแรกที่บินผ่านดาวพฤหัสบดี ติดแผ่นโลหะสลักรูปมนุษย์กับแผนที่บอกตำแหน่งโลกไว้เผื่อมีใครเก็บได้ในอนาคตอันไกล สัญญาณสุดท้ายมาถึงโลกเมื่อปี 2546 หลังจากนั้นมันบินตามแรงเฉื่อยเงียบ ๆ ต่อไปตามที่แรงโน้มถ่วงกำหนด',
        en:'The first spacecraft through the asteroid belt and the first to fly past Jupiter. It carries an engraved plaque showing two humans and a map to Earth, in case anyone ever finds it. The last signal arrived in 2003; since then it coasts on silently along the path gravity set.'}
},
{
  id:'pioneer11', kind:'craft', layer:'craft', craft:true, model:'probe', point:'earth',
  color:0xb0b4bc, glow:'#b0b4bc',
  nm:{th:'ไพโอเนียร์ 11', en:'Pioneer 11'}, span:9, mass:259, launch:'1973-04-06',
  el:{a:-8.13213938, e:2.135778471, i:16.676333, om:160.08293, w:12.802323, tp:2444212.474912, n:0.0425007754}, epoch:2461284.5,
  q:9.23631,
  status:{th:'ขาดการติดต่อ ปี 2538', en:'contact lost in 1995'},
  origin:{th:'ยานคู่แฝดของไพโอเนียร์ 10',
          en:'The twin of Pioneer 10'},
  desc:{th:'ยานลำแรกที่บินผ่านดาวเสาร์ โดยใช้แรงเหวี่ยงจากดาวพฤหัสบดีสลัดตัวเองข้ามระบบสุริยะไปโผล่อีกฟากหนึ่ง ขาดการติดต่อตั้งแต่ปี 2538 ปัจจุบันมุ่งหน้าไปทางกลุ่มดาวโล่ ซึ่งอยู่คนละทิศกับที่วอยเอเจอร์ทั้งสองลำกำลังไป',
        en:'The first spacecraft to fly past Saturn, using Jupiter’s gravity to sling itself clear across the solar system to the far side. Contact ended in 1995; it now heads towards the constellation Scutum, a different direction from either Voyager.'}
},
{
  id:'newhorizons', kind:'craft', layer:'craft', craft:true, model:'nh', point:'earth',
  color:0xd0c8b0, glow:'#d0c8b0',
  nm:{th:'นิวฮอไรซันส์', en:'New Horizons'}, span:7, mass:478, launch:'2006-01-19',
  el:{a:-5.63658408, e:1.409363167, i:2.258969, om:226.358301, w:291.663516, tp:2453772.97262, n:0.0736512444}, epoch:2461284.5,
  q:2.30741,
  status:{th:'ยังทำงานอยู่', en:'still operating'},
  origin:{th:'new horizons แปลว่า “ขอบฟ้าใหม่”',
          en:'“New Horizons” — new frontiers'},
  desc:{th:'ยานที่บินผ่านพลูโตในปี 2558 เปลี่ยนจุดสีเบลอในภาพถ่ายให้กลายเป็นโลกที่มีภูเขาน้ำแข็งและที่ราบไนโตรเจน แล้วเดินทางต่อไปเจออาร์โรคอทในวันขึ้นปีใหม่ 2562 ปัจจุบันยังทำงาน วัดฝุ่นและอนุภาคในแถบไคเปอร์ที่วัดจากที่อื่นไม่ได้',
        en:'It flew past Pluto in 2015, turning a blurred dot into a world with ice mountains and nitrogen plains, then went on to Arrokoth on New Year’s Day 2019. It is still working, measuring dust and particles in the Kuiper belt that nothing else can reach.'}
},
{
  id:'parker', kind:'craft', layer:'craft', craft:true, model:'parker', point:'sun',
  color:0xe8e0d0, glow:'#e8e0d0',
  nm:{th:'พาร์เกอร์ โซลาร์ โพรบ', en:'Parker Solar Probe'}, span:5, mass:685, launch:'2018-08-12',
  el:{a:0.38842357, e:0.882024826, i:3.391138, om:76.4834, w:68.639215, tp:2461288.107006, n:4.0714181006}, epoch:2461284.5,
  q:0.04582, aAU:0.38842, ad:0.73102, orbitDays:88.42,
  status:{th:'ยังทำงานอยู่', en:'still operating'},
  origin:{th:'ยูจีน พาร์เกอร์ นักฟิสิกส์ผู้ทำนายลมสุริยะไว้ตั้งแต่ปี 1958',
          en:'Eugene Parker, the physicist who predicted the solar wind in 1958'},
  desc:{th:'ยานที่เข้าใกล้ดวงอาทิตย์ที่สุดเท่าที่มนุษย์เคยส่งไป ผ่านเข้าไปในโคโรนาที่ระยะราว 6.9 ล้านกิโลเมตรจากผิว และเป็นวัตถุที่เร็วที่สุดที่มนุษย์สร้าง ราว 190 กิโลเมตรต่อวินาทีตอนเข้าใกล้ที่สุด โล่คาร์บอนด้านหน้าร้อนถึงราว 1,400 องศาเซลเซียส ขณะที่อุปกรณ์ที่หลบอยู่ข้างหลังยังเย็นเท่าอุณหภูมิห้อง',
        en:'The closest any spacecraft has come to the Sun, diving through the corona to about 6.9 million km above the surface — and the fastest object humans have built, near 190 km/s at closest approach. Its carbon shield reaches roughly 1,400 °C while the instruments hiding behind it stay at room temperature.'}
},
{
  id:'jwst', kind:'craft', layer:'craft', craft:true, model:'jwst', point:'sun',
  color:0xe0c070, glow:'#e0c070',
  nm:{th:'กล้องเจมส์ เว็บบ์', en:'James Webb Telescope'}, span:22, mass:6161, launch:'2021-12-25',
  el:{a:1.05412413, e:0.037733052, i:0.172955, om:308.390018, w:52.943479, tp:2461308.213996, n:0.9106813478}, epoch:2461284.5,
  q:1.01435, aAU:1.05412, ad:1.0939, orbitDays:395.31, special:'l2',
  status:{th:'ยังทำงานอยู่', en:'still operating'},
  origin:{th:'เจมส์ อี. เว็บบ์ ผู้บริหารองค์การอวกาศสหรัฐยุคโครงการอะพอลโล',
          en:'James E. Webb, who ran NASA through the Apollo era'},
  desc:{th:'กล้องอินฟราเรดที่ใหญ่ที่สุดในอวกาศ ไม่ได้โคจรรอบโลกแต่ไปอยู่แถวจุดสมดุลแรงโน้มถ่วง L2 ห่างจากโลกออกไปทางตรงข้ามดวงอาทิตย์ราวหนึ่งล้านห้าแสนกิโลเมตร ม่านกันแดดห้าชั้นขนาดเท่าสนามเทนนิสกั้นแสงและความร้อนไว้ ทำให้กระจกทองด้านหลังเย็นถึงราวลบ 233 องศาเซลเซียส ซึ่งจำเป็นสำหรับการมองแสงอินฟราเรดจากกาแล็กซีแรก ๆ ของเอกภพ',
        en:'The largest infrared telescope in space. It does not orbit Earth but keeps station near the L2 balance point, about 1.5 million km further from the Sun than we are. A five-layer sunshield the size of a tennis court holds back the light and heat so the gold mirrors behind it can sit at about −233 °C — cold enough to see the infrared glow of the universe’s first galaxies.'}
},
{
  id:'lucy', kind:'craft', layer:'craft', craft:true, model:'nh', point:'earth',
  color:0xd8c8a8, glow:'#d8c8a8',
  nm:{th:'ลูซี', en:'Lucy'}, span:14, mass:1550, launch:'2021-10-16',
  el:{a:3.3541777, e:0.713440977, i:4.42033, om:261.230753, w:160.417039, tp:2460642.99761, n:0.1604445511}, epoch:2461284.5,
  q:0.96117, powered:true, aAU:3.35418, ad:5.74719, orbitDays:2243.77,
  status:{th:'กำลังเดินทาง', en:'in transit'},
  origin:{th:'ตั้งตามฟอสซิลลูซี บรรพบุรุษมนุษย์ที่พบในเอธิโอเปีย',
          en:'Named for the Lucy hominin fossil found in Ethiopia'},
  desc:{th:'ยานลำแรกที่ไปสำรวจดาวเคราะห์น้อยโทรจันของดาวพฤหัสบดี ซึ่งเป็นเศษที่เหลือจากยุคก่อตัวของระบบสุริยะที่ติดค้างอยู่ในจุดสมดุลแรงโน้มถ่วงมาสี่พันล้านปี แผนการบินยาว 12 ปี แวะดาวเคราะห์น้อยแปดดวง โดยต้องกลับมาเหวี่ยงตัวกับโลกถึงสามครั้ง',
        en:'The first mission to Jupiter’s Trojan asteroids — leftovers from the solar system’s formation, trapped at gravitational balance points for four billion years. A twelve-year tour of eight asteroids that swings back past Earth three times for gravity assists.'}
},
{
  id:'psychesc', kind:'craft', layer:'craft', craft:true, model:'parker', point:'sun',
  color:0xc0c8d0, glow:'#c0c8d0',
  nm:{th:'ยานไซคี', en:'Psyche spacecraft'}, span:25, mass:2747, launch:'2023-10-13',
  el:{a:2.07840222, e:0.331852116, i:2.62361, om:160.078512, w:221.896411, tp:2461196.611383, n:0.3289346904}, epoch:2461284.5,
  q:1.38868, powered:true, aAU:2.0784, ad:2.76812, orbitDays:1094.44,
  status:{th:'กำลังเดินทาง', en:'in transit'},
  origin:{th:'ตั้งตามดาวเคราะห์น้อยไซคีที่มันกำลังมุ่งไป',
          en:'Named for asteroid 16 Psyche, its destination'},
  desc:{th:'ยานที่มุ่งไปดาวเคราะห์น้อยโลหะไซคี ขับเคลื่อนด้วยเครื่องยนต์ไอออนที่ให้แรงขับเบามากแต่ทำงานต่อเนื่องเป็นปี ๆ ต้องแวะเหวี่ยงตัวกับดาวอังคารในปี 2569 และจะถึงเป้าหมายในปี 2572',
        en:'On its way to the metal asteroid Psyche, driven by ion thrusters that push very gently but run for years. It swings past Mars in 2026 and arrives in 2029.'}
},
{
  id:'clipper', kind:'craft', layer:'craft', craft:true, model:'parker', point:'sun',
  color:0xb8c4d4, glow:'#b8c4d4',
  nm:{th:'ยูโรปาคลิปเปอร์', en:'Europa Clipper'}, span:30, mass:6065, launch:'2024-10-14',
  el:{a:1.59908392, e:0.475412976, i:2.04653, om:71.432293, w:302.400439, tp:2461337.078016, n:0.4874130912}, epoch:2461284.5,
  q:0.83886, powered:true, aAU:1.59908, ad:2.35931, orbitDays:738.59,
  status:{th:'กำลังเดินทาง', en:'in transit'},
  origin:{th:'ตั้งตามยูโรปา ดวงจันทร์น้ำแข็งของดาวพฤหัสบดีที่เป็นเป้าหมาย',
          en:'Named for Europa, the icy Jovian moon it will study'},
  desc:{th:'ยานสำรวจดาวเคราะห์ที่ใหญ่ที่สุดที่นาซาเคยสร้าง แผงโซลาร์กางออกกว้างกว่าสนามบาสเกตบอล มุ่งไปดูว่ามหาสมุทรใต้เปลือกน้ำแข็งของยูโรปาเอื้อต่อสิ่งมีชีวิตหรือไม่ ต้องเหวี่ยงตัวกับดาวอังคารและโลกก่อน จะถึงดาวพฤหัสบดีในปี 2573',
        en:'The largest planetary spacecraft NASA has built — its solar wings span more than a basketball court. It will judge whether the ocean under Europa’s ice could support life, arriving at Jupiter in 2030 after gravity assists at Mars and Earth.'}
}
];

/* ── สัญญาณวิทยุจากยานถึงโลก ───────────────────────────────────────────
   เครือข่ายห้วงอวกาศลึก (Deep Space Network) ของ NASA มีจานรับสามแห่ง ห่างกันราวหนึ่งในสามรอบโลก
   จึงมีแห่งหนึ่งหันเห็นยานไกล ๆ ได้แทบตลอดเวลา · พิกัดคือจานใหญ่ 70 ม. ของแต่ละแห่ง (ลองจิจูดตะวันออกเป็นบวก) */
const DSN = [
  { id:'gds', lat:35.4259,  lon:-116.8895, nm:{th:'โกลด์สโตน', en:'Goldstone'}, at:{th:'แคลิฟอร์เนีย สหรัฐฯ', en:'California, USA'} },
  { id:'mad', lat:40.4313,  lon:-4.2480,   nm:{th:'มาดริด', en:'Madrid'},       at:{th:'สเปน', en:'Spain'} },
  { id:'cbr', lat:-35.4021, lon:148.9813,  nm:{th:'แคนเบอร์รา', en:'Canberra'}, at:{th:'ออสเตรเลีย', en:'Australia'} }
];
/* ยานที่เงียบไปแล้ว — ยังกดดูได้ แต่บอกไว้ว่าเป็น "ถ้ายังส่งได้" */
const SIG_SILENT = ['pioneer10', 'pioneer11'];

/* เรื่องเล่า — แนวคิดเดียวกับเรื่องเล่า Voyager One Light-Day ของ NASA Eyes แต่ข้อความเขียนเองทั้งหมด
   t = วินาทีที่ยานห่างโลกครบหนึ่งวันแสงตามที่ NASA ประกาศ (UTC) — แผนที่นี้คำนวณได้ห่างจากหนึ่งวันแสง 8,700 กม. */
const STORIES = {
  v1day: {
    craft: 'voyager1',
    t: Date.UTC(2026, 10, 18, 10, 16, 7),
    title: { th:'วอยเอเจอร์ 1 ห่างโลก 1 วันแสง', en:'Voyager 1: One Light-Day from Earth' },
    chip: { th:'เรื่องเล่า: 1 วันแสง', en:'Story: one light-day' },
    body: {
      th: [
        'เวลา 17:16:07 น. ของวันที่ 18 พฤศจิกายน 2569 (ค.ศ. 2026) ตามเวลาประเทศไทย วอยเอเจอร์ 1 อยู่ห่างโลก 25,902 ล้านกิโลเมตร ไกลจนคลื่นวิทยุที่วิ่ง 299,792 กิโลเมตรต่อวินาทีต้องใช้เวลาครบหนึ่งวันเต็มจึงข้ามระยะนี้ได้ ไม่เคยมีของที่มนุษย์สร้างชิ้นไหนออกไปไกลถึงหนึ่งวันแสงมาก่อน',
        'ยานออกจากโลกเมื่อ 5 กันยายน 2520 ผ่านดาวพฤหัสบดีและดาวเสาร์ แล้วข้ามเฮลิโอพอส ขอบนอกของฟองลมสุริยะ ออกสู่อวกาศระหว่างดาวเมื่อเดือนสิงหาคม 2555 ทุกวันนี้ยังถอยห่างดวงอาทิตย์ออกไปปีละราว 3.6 AU',
        'ระยะขนาดนี้ทำให้การสั่งงานยานช้ามาก คำสั่งจากโลกใช้เวลาหนึ่งวันกว่าจะถึงยาน และคำตอบต้องใช้อีกหนึ่งวันกว่าจะกลับมา ทีมควบคุมจึงต้องคิดล่วงหน้าเสมอ ส่งคำสั่งวันนี้ รู้ผลวันมะรืน',
        'แถบสว่างบนจอแทนข้อมูลที่ยานส่งต่อเนื่องนาน 4 ชั่วโมง ปลายทางคือจานรับของเครือข่ายห้วงอวกาศลึก (DSN) แห่งที่หันเห็นยานในตอนนั้น ซึ่งก็คือมาดริด ประเทศสเปน แม้เร่งภาพเร็วขึ้น 1,000 เท่า หัวสัญญาณยังใช้เวลาราวหนึ่งนาทีครึ่งกว่าจะมาถึงโลก',
        'เครื่องส่งของยานแรงราว 20 วัตต์ เมื่อเดินทางมาถึงโลก สัญญาณเหลือไม่ถึง 10⁻¹⁸ วัตต์ ต้องใช้จานกว้างหลายสิบเมตรจึงแยกออกจากสัญญาณรบกวนได้',
        'ตัวเลขในภาพนี้คำนวณเองจากวงโคจรของยานในแผนที่ ณ วินาทีเดียวกับที่ NASA ประกาศ ระยะจากใจกลางโลกที่ได้ต่างจากหนึ่งวันแสงพอดีเพียงราว 8,700 กิโลเมตร (0.03 วินาทีแสง)'
      ],
      en: [
        'At 10:16:07 UTC on 18 November 2026, Voyager 1 is 25,902 million km from Earth — so far that a radio wave, covering 299,792 km every second, needs one full day to cross the gap. No human-made object had ever been a light-day away before.',
        'Launched on 5 September 1977, it flew past Jupiter and Saturn, then crossed the heliopause — the outer edge of the Sun’s bubble of solar wind — into interstellar space in August 2012. It still drifts about 3.6 AU farther from the Sun every year.',
        'That distance makes every exchange slow: a command from Earth needs a day to arrive, and the reply needs another day to come back. The team plans everything ahead — send today, learn the result the day after tomorrow.',
        'The bright bar on screen stands for four hours of continuous data. It is headed for the Deep Space Network dish that can see the spacecraft at that moment — Madrid, Spain. Even at 1,000× speed the leading edge takes about a minute and a half to reach Earth.',
        'The transmitter puts out roughly 20 watts. By the time the signal reaches Earth, less than 10⁻¹⁸ watt is left, and only dishes tens of metres across can pull it out of the noise.',
        'Every number here is computed from the spacecraft’s orbit in this atlas. At NASA’s moment, our distance from Earth’s centre differs from exactly one light-day by only about 8,700 km (0.03 light-seconds).'
      ]
    }
  }
};

/* ── เฮลิโอสเฟียร์ (แบบจำลองโดยประมาณ) ─────────────────────────────────
   nose = ทิศทวนลมระหว่างดาว (ลองจิจูด/ละติจูดสุริยวิถี J2000) ตามที่ยาน IBEX วัด (McComas และคณะ 2015)
   cross = จุดที่วอยเอเจอร์ข้ามจริง [ยาน, เปลือก, วันที่ UTC, ระยะจากดวงอาทิตย์ที่ทีมยานรายงาน (AU)]
   ts = แนวกระแทกปลาย (termination shock) · hp = เฮลิโอพอส (heliopause)
   รูปทรงคิดใน app.js (buildHelio) ให้ผ่านสี่จุดนี้ตามตำแหน่งที่แผนที่นี้คำนวณเอง */
const HELIO = {
  nose: [255.7, 5.1],
  cross: [
    ['voyager1', 'ts', '2004-12-16', 94.0],
    ['voyager2', 'ts', '2007-08-30', 83.7],
    ['voyager1', 'hp', '2012-08-25', 121.6],
    ['voyager2', 'hp', '2018-11-05', 119.0]
  ]
};

/* ประเภทวงโคจรตามที่ JPL จัดหมวด — แปลไทยไว้ใช้ในแผงข้อมูล */
const SBCLASS = {
  'Main-belt Asteroid':      { th:'แถบดาวเคราะห์น้อยหลัก',            en:'Main-belt asteroid' },
  'Amor':                    { th:'กลุ่มอามอร์ (เข้าใกล้โลกจากนอก)',   en:'Amor · near-Earth' },
  'Apollo':                  { th:'กลุ่มอะพอลโล (ตัดวงโคจรโลก)',       en:'Apollo · crosses Earth’s orbit' },
  'Aten':                    { th:'กลุ่มอาเทน (วงโคจรเล็กกว่าโลก)',     en:'Aten · orbit inside Earth’s' },
  'TransNeptunian Object':   { th:'วัตถุพ้นดาวเนปจูน',                 en:'Trans-Neptunian object' },
  'Halley-type Comet*':      { th:'ดาวหางแบบฮัลเลย์ (คาบ 20–200 ปี)',  en:'Halley-type comet' },
  'Encke-type Comet':        { th:'ดาวหางแบบเองเคอ (คาบสั้นมาก)',      en:'Encke-type comet' },
  'Jupiter-family Comet':    { th:'ดาวหางตระกูลดาวพฤหัสบดี',           en:'Jupiter-family comet' },
  'Comet':                   { th:'ดาวหางคาบยาว',                     en:'Long-period comet' },
  'Hyperbolic Asteroid':     { th:'วงโคจรไฮเพอร์โบลา — มาจากนอกระบบ',  en:'Hyperbolic — interstellar' },
  'Hyperbolic Comet':        { th:'ดาวหางวงโคจรไฮเพอร์โบลา — จากนอกระบบ', en:'Hyperbolic comet — interstellar' }
};

/* ── อัตราเร็วของเวลา: วินาทีจำลองต่อวินาทีจริง ────────────────────── */
const RATES = [
  { s:1,          th:['เวลาจริง','1 ×'],        en:['real time','1 ×'] },
  { s:10,         th:['10 วินาที','ต่อวินาที'],  en:['10 seconds','per second'] },
  { s:60,         th:['1 นาที','ต่อวินาที'],     en:['1 minute','per second'] },
  { s:600,        th:['10 นาที','ต่อวินาที'],    en:['10 minutes','per second'] },
  { s:3600,       th:['1 ชั่วโมง','ต่อวินาที'],  en:['1 hour','per second'] },
  { s:86400,      th:['1 วัน','ต่อวินาที'],      en:['1 day','per second'] },
  { s:604800,     th:['1 สัปดาห์','ต่อวินาที'],  en:['1 week','per second'] },
  { s:2629800,    th:['1 เดือน','ต่อวินาที'],    en:['1 month','per second'] },
  { s:31557600,   th:['1 ปี','ต่อวินาที'],       en:['1 year','per second'] },
  { s:315576000,  th:['10 ปี','ต่อวินาที'],      en:['10 years','per second'] }
];

const MONTHS = {
  th:['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'],
  en:['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
};

/* ── ข้อความส่วนติดต่อผู้ใช้ ───────────────────────────────────────── */
const UI = {
  th:{
    tabs:['ข้อมูล','เครื่องมือ','มุมมอง','ท้องฟ้า'],
    find:'ค้นหา', findPh:'ค้นหาดาวเคราะห์ ดวงจันทร์…', close:'ปิด', about:'เกี่ยวกับแผนที่นี้',
    home:'หน้าหลัก', homeTip:'กลับหน้าหลัก รัฐไทยก้าวหน้า',
    share:'แชร์', shareTip:'คัดลอกลิงก์ของมุมมองนี้ (L)', shareOk:'คัดลอกลิงก์ของมุมมองนี้แล้ว',
    shareFail:'คัดลอกอัตโนมัติไม่ได้ — คัดลอกจากแถบที่อยู่ของเบราว์เซอร์ได้เลย',
    shot:'บันทึกภาพ', shotTip:'บันทึกภาพหน้าจอเป็นไฟล์ PNG (P)', shotOk:'บันทึกภาพเป็นไฟล์ PNG แล้ว',
    kind:{ star:'ดาวฤกษ์', planet:'ดาวเคราะห์', dwarf:'ดาวเคราะห์แคระ', moon:'ดวงจันทร์',
           asteroid:'ดาวเคราะห์น้อย', comet:'ดาวหาง', tno:'วัตถุพ้นดาวเนปจูน', ism:'วัตถุจากนอกระบบสุริยะ',
           craft:'ยานอวกาศ', sat:'ดาวเทียม', bh:'หลุมดำ', nebula:'ซากซูเปอร์โนวา', pulsar:'พัลซาร์ / ดาวนิวตรอน' },
    secDesc:'คำอธิบาย', secLive:'ค่าตามเวลาที่แสดง', secPhys:'ข้อมูลกายภาพ', secMoons:'บริวารในแผนที่นี้',
    dSun:'ระยะจากดวงอาทิตย์', dEarth:'ระยะจากโลก', light:'แสงเดินทางถึงโลก', speed:'ความเร็วในวงโคจร',
    phase:'ส่วนสว่างที่เห็นจากโลก', dParent:'ระยะจากดาวแม่',
    radius:'รัศมี', mass:'มวล', grav:'แรงโน้มถ่วงที่ผิว', rot:'คาบหมุนรอบตัวเอง', tilt:'ความเอียงแกน',
    period:'คาบโคจร', nmoons:'จำนวนดวงจันทร์', temp:'อุณหภูมิเฉลี่ย', semi:'ระยะเฉลี่ยจากดวงอาทิตย์',
    origin:'ที่มาของชื่อ', retro:'ถอยหลัง',
    tCompare:'เปรียบเทียบขนาด', tMeasure:'วัดระยะระหว่างวัตถุ', tScale:'สเกลของดาว',
    cmpWith:'เทียบกับ', pickA:'วัตถุที่ 1', pickB:'วัตถุที่ 2', sep:'ระยะห่างจริงขณะนี้',
    lightTime:'แสงใช้เวลา', timesEarth:'เท่าของโลก',
    vCam:'มุมกล้อง', camNear:'เข้าใกล้', camSys:'ทั้งระบบ', camTop:'จากขั้วเหนือ', camEdge:'ระนาบสุริยวิถี',
    vScale:'มาตราส่วนมุมมอง', viewDist:'ระยะมอง', ly:'ปีแสง',
    ladder:['ผิวดาว','ดาวเคราะห์','ระบบสุริยะ','แถบไคเปอร์','เมฆออร์ต','ดาวใกล้เคียง','กาแล็กซี',
            'กลุ่มท้องถิ่น','กระจุกกาแล็กซี','เอกภพที่สังเกตได้'],
    mly:'ล้านปีแสง', gly:'พันล้านปีแสง', obsEdge:'ขอบเอกภพที่สังเกตได้ · แสงเก่าที่สุด 13,800 ล้านปี', vDeep:'กาแล็กซีมีชื่อ', milkyWay:'ทางช้างเผือก (เราอยู่ที่นี่)', milkyWayHome:'ทางช้างเผือก (บ้านของเรา)',
    vCosmic:'แผนที่กาแล็กซีจริง', vCmb:'รังสีไมโครเวฟพื้นหลัง', vIsm:'สสารระหว่างดาว', vDark:'สสารมืด',
    galType:{ spiral:'กาแล็กซีกังหัน', barred:'กาแล็กซีกังหันมีคาน', lenticular:'กาแล็กซีรูปเลนส์', elliptical:'กาแล็กซีรี',
      irregular:'กาแล็กซีไร้รูปทรง', dwarf:'กาแล็กซีแคระ', ring:'กาแล็กซีวงแหวน', merger:'กาแล็กซีกำลังชนกัน',
      quasar:'เควซาร์', distant:'กาแล็กซียุคแรกของเอกภพ', cluster:'กระจุกกาแล็กซี',
      supercluster:'มหากระจุกกาแล็กซี', wall:'กำแพงกาแล็กซี', void:'ช่องว่างในเอกภพ' },
    galGroup:{ lg:'กลุ่มท้องถิ่น', near:'นอกกลุ่มท้องถิ่น', far:'ไกลมาก', cluster:'โครงสร้างขนาดใหญ่' },
    galDiam:'เส้นผ่านศูนย์กลาง', galLength:'ความยาว', galMorph:'รหัสชนิด (ฮับเบิล)', galZ:'เรดชิฟต์ z', galLookback:'แสงเดินทางมานาน',
    galAgeThen:'อายุเอกภพตอนแสงออกเดินทาง', gyr:'พันล้านปี', myr:'ล้านปี',
    secGalaxy:'ข้อมูลกาแล็กซี', galAim:'หันกล้องไปดู', gGalaxies:'กาแล็กซีและกระจุกกาแล็กซี',
    galComovTitle:'ระยะของวัตถุที่ไกลมาก',
    galComovNote:'ระยะที่แสดงคือระยะ ณ ปัจจุบัน (ระยะโคมูฟวิง) ซึ่งไกลกว่าระยะที่แสงเดินทางมามาก เพราะเอกภพขยายตัวตลอดทางที่แสงเดินทาง คำนวณตามแบบจำลองเอกภพ Planck 2018',
    galLightTitle:'แสงที่เห็นตอนนี้', galLightNote:'ออกเดินทางจากที่นั่นเมื่อราว {n}ปีก่อน — เรากำลังเห็นอดีตของมัน',
    mwMassTitle:'มวลของทางช้างเผือก', mwDark:'สสารมืด', mwStars:'ดาวฤกษ์', mwGas:'ก๊าซและฝุ่นระหว่างดาว',
    mwMassNote:'ตัวเลขประมาณจากงานวิจัยหลายชิ้น มวลรวมราว 1.1 × 10¹² เท่าดวงอาทิตย์ สิ่งที่มองเห็นได้ทั้งหมดรวมกันยังไม่ถึงหนึ่งในสิบของมวลกาแล็กซี ส่วนก๊าซและฝุ่นระหว่างดาวมีราว 15% ของมวลที่มองเห็น และเป็นวัตถุดิบของดาวรุ่นถัดไป',
    mwRotTitle:'ความเร็วการหมุนรอบใจกลาง', mwObs:'วัดจริง', mwVis:'ถ้ามีแต่สสารที่มองเห็น (โดยประมาณ)',
    mwSun:'ดวงอาทิตย์ 229 กม./วิ', mwAxisR:'ระยะจากใจกลาง (พันปีแสง)', mwAxisV:'กม./วิ',
    mwRotNote:'ดาวรอบนอกของกาแล็กซีโคจรเร็วพอ ๆ กับดาวด้านใน ทั้งที่ถ้ามีแต่มวลที่มองเห็น ยิ่งไกลต้องยิ่งช้า (เส้นประ) เวรา รูบิน วัดสิ่งนี้ในกาแล็กซีจำนวนมากช่วงทศวรรษ 1970 จนเป็นหลักฐานสำคัญว่ามีมวลที่มองไม่เห็นห่อหุ้มกาแล็กซีอยู่ คือฮาโลสสารมืดที่แสดงเป็นสีม่วงในฉาก (ของจริงไม่เปล่งแสง)',
    gHalo:'ฮาโลสสารมืด · ราว 9 ใน 10 ของมวลกาแล็กซี',
    mwDesc:'กาแล็กซีกังหันมีคานที่เราอยู่ กว้างราวหนึ่งแสนปีแสง มีดาวฤกษ์ราว 1–4 แสนล้านดวง ดวงอาทิตย์อยู่ห่างใจกลางราว 26,000 ปีแสง และโคจรรอบใจกลางหนึ่งรอบใช้เวลาราว 230 ล้านปี',
    ladderNote:'ระบบสุริยะทั้งระบบกว้างไม่ถึงหนึ่งในพันของระยะที่กาแล็กซีกินพื้นที่ และกาแล็กซีทั้งใบก็เล็กกว่าเอกภพที่มองเห็นได้อีกหลายแสนเท่า — ไล่ปุ่มลงมาทีละขั้นเพื่อดูว่าเราเล็กแค่ไหน',
    vShow:'สิ่งที่แสดงในฉาก', vOrbits:'เส้นวงโคจร', vLabels:'ชื่อวัตถุ', vMoons:'ดวงจันทร์',
    vBelt:'แถบดาวเคราะห์น้อย', vKuiper:'แถบไคเปอร์', vOort:'เมฆออร์ต',
    vStars:'ดาวฤกษ์', vGalaxy:'ทางช้างเผือก', vGrid:'ระนาบสุริยวิถี',
    vTrails:'ร่องรอยการเคลื่อนที่ (T)', vFigures:'เส้นกลุ่มดาว', vShadows:'เงาทอดบนดาว',
    gCentre:'ใจกลางกาแล็กซี · หลุมดำ Sgr A*', gSun:'ดวงอาทิตย์อยู่ตรงนี้ · เดือยนายพราน',
    gNorma:'แขนนอร์มา', gScutum:'แขนสคูตัม–เซนทอรัส',
    gSagittarius:'แขนซาจิตทาเรียส–คารินา', gPerseus:'แขนเพอร์ซิอัส',
    galNote:'รูปร่างของทางช้างเผือกในแผนที่นี้เป็นแบบจำลองเชิงศิลป์ (จานเอ็กซ์โพเนนเชียล + ดุมกลาง + แขนกังหันลอการิทึม 4 แขน) ไม่ใช่แผนที่จากการสำรวจ แต่ระยะจากดวงอาทิตย์ถึงใจกลาง 26,000 ปีแสง และลำดับของแขนที่เรียงเข้า-ออกจากตำแหน่งเรานั้นตรงกับที่วัดได้จริง',
    gCons:'กลุ่มดาว',
    consNote:'รูปลากเส้นกลุ่มดาวไม่ใช่มาตรฐานสากล สหพันธ์ดาราศาสตร์สากลกำหนดแค่ “ขอบเขต” บนท้องฟ้า ไม่ได้กำหนดว่าต้องลากเส้นเชื่อมดาวดวงไหน เส้นในแผนที่นี้จึงลากขึ้นเองอิงรูปที่ใช้กันทั่วไป และเส้นจะบิดเบี้ยวจริงเมื่อบินออกจากดวงอาทิตย์',
    vAsteroids:'ดาวเคราะห์น้อย', vComets:'ดาวหาง', vDwarfs:'ดาวเคราะห์แคระและวัตถุไกล',
    smallNote:'วัตถุจิ๋วจะโผล่ให้เห็นเมื่อระยะมองใกล้เคียงขนาดวงโคจรของมัน — ซูมเข้าออกแล้วชื่อจะสลับกันขึ้น',
    peri:'ระยะใกล้ดวงอาทิตย์สุด', apo:'ระยะไกลดวงอาทิตย์สุด', sbClass:'ประเภทวงโคจร',
    elEpoch:'ยุคขององค์ประกอบวงโคจร', rApprox:'ประมาณ', nextPeri:'ผ่านจุดใกล้ดวงอาทิตย์สุดครั้งถัดไป',
    lastPeri:'ผ่านจุดใกล้ดวงอาทิตย์สุดเมื่อ', speedNow:'ความเร็วขณะนี้',
    vInf:'ความเร็วสุดท้ายเมื่อพ้นระบบสุริยะ',
    gAsteroids:'ดาวเคราะห์น้อย', gDwarfs:'ดาวเคราะห์แคระและวัตถุพ้นดาวเนปจูน',
    gComets:'ดาวหางและวัตถุจากนอกระบบ', gCraft:'ยานอวกาศ',
    gFar:'หลุมดำและซากซูเปอร์โนวา', secBh:'ข้อมูลหลุมดำ', secNeb:'ข้อมูลซากซูเปอร์โนวา', secPulsar:'ข้อมูลพัลซาร์',
    pulsarPeriod:'คาบการหมุน', pulsarFreq:'ความถี่การหมุน', pulsarBField:'สนามแม่เหล็กที่ผิว', pulsarJetAngle:'มุมเอียงแกนเจ็ต',
    pulsarSpeedTitle:'ความเร็วการหมุน', pulsarBtnSlow:'ภาพช้า {k} เท่า', pulsarBtnReal:'ความเร็วจริง',
    pulsarSlowNote:'ตอนนี้แสดงช้าลง {k} เท่า ({s} รอบต่อวินาที) ให้ตาตามลำแสงทัน — ของจริงหมุน {f} รอบต่อวินาที · กดหยุดที่แถบเวลาแล้วพัลซาร์หยุดตาม',
    pulsarRealNote:'หมุนตามจริง {f} รอบต่อวินาที เร็วกว่าที่จอ 60 ภาพต่อวินาทีจะแสดงได้ ลำแสงจึงกระโดดครั้งละราว {d}° ดูกระตุกหรือเหมือนหมุนถอยหลัง (แบบล้อรถในภาพยนตร์)',
    bhMass:'มวล', bhRs:'รัศมีขอบฟ้าเหตุการณ์ (ชวาร์สชิลด์)', bhShadow:'ขนาดเงาเมื่อมองจากโลก', muas:'ไมโครพิลิปดา',
    bhAcc:'จานพอกพูนมวล', bhAccYes:'มี · กำลังกลืนก๊าซ', bhAccNo:'ไม่มี · หลุมดำเงียบ',
    nebSize:'ความกว้าง', modelSrc:'โมเดลสามมิติ', modelNasa:'NASA', refSrc:'อ้างอิง', farGo:'บินไปดู {n}',
    bhNoteTitle:'ภาพนี้วาดอย่างไร',
    bhNoteKerr:'ภาพนี้ไม่ได้วาดตามที่ตาเห็น แต่คำนวณเส้นทางของแสงทีละพิกเซลในกาลอวกาศของหลุมดำหมุน (เมตริกเคอร์ สปิน a = 0.94) ยิงรังสีย้อนจากกล้องแล้วเดินสมการจีโอเดสิกไร้มวลด้วยวิธีรุงเง-คุตตาอันดับสี่ ทุกอย่างที่เห็นจึงโผล่มาจากการคำนวณเอง ทั้งเงาที่ใหญ่กว่าขอบฟ้าเหตุการณ์และเบี้ยวเล็กน้อยเพราะการหมุน วงแหวนโฟตอนซึ่งเป็นภาพซ้ำของจานที่วนรอบหลุมดำก่อนหลุดออกมา จานด้านหลังที่ถูกดัดให้โค้งข้ามเหนือเงา และด้านที่วิ่งเข้าหาเราซึ่งสว่างกว่าตามกำลังสี่ของการเลื่อนความถี่ แกนหมุนวางตามที่สังเกตได้จริง คือเอียง 17° จากแนวสายตา มองจากโลกจึงเห็นเป็นวงคล้ายภาพของ EHT (กดปุ่ม “มุมจากโลก (EHT)” เพื่อดูมุมนั้น) ส่วนภาพเริ่มต้นเป็นมุมข้างจาน จะเห็นจานด้านหลังม้วนข้ามตัวเองแบบในหนัง ลากเมาส์ซ้าย–ขวาเพื่อเดินวนรอบจาน ดาวและกาแล็กซีทั้งจอก็ถูกดัดไปตามเส้นทางแสงชุดเดียวกันลำสีฟ้าที่พุ่งออกสองข้างตามแกนหมุนคือลำอนุภาค รูปทรงฐานเป็นพาราโบลาตามที่ VLBI วัดได้ — ด้านที่พุ่งเข้าหาเราสว่างกว่าด้านไกลหลายหมื่นเท่าจากการบีบลำแสง กล้องจริงจึงเห็นเจตของ M87 ข้างเดียว · ส่วนดาวบนท้องฟ้ารอบตัวเมื่อเข้าใกล้เป็นภาพจำลอง ไม่ใช่ตำแหน่งดาวจริง เพราะกาแล็กซีทรงรีอย่าง M87 ยังไม่มีแคตตาล็อกดาวรายดวง',
    bhNote:'เงาดำตรงกลางมีรัศมีราว 2.6 เท่าของรัศมีชวาร์สชิลด์ ใหญ่กว่าขอบฟ้าเหตุการณ์ เพราะแรงโน้มถ่วงดัดแสงที่ผ่านใกล้ ๆ ให้ตกลงไป วงแหวนบางรอบเงาคือแสงที่วนรอบหลุมดำก่อนหลุดออกมา หลุมดำที่กำลังกลืนก๊าซมีจานก๊าซร้อน ด้านหลังของจานถูกดัดแสงให้เห็นโค้งข้ามเหนือและใต้เงา และด้านที่หมุนเข้าหาเราสว่างกว่า ส่วนหลุมดำเงียบแทบมองไม่เห็นเลย — เป็นภาพวาดเชิงคุณภาพตามหลักฟิสิกส์ ไม่ใช่ภาพถ่าย ขนาดตามมวลจริง',
    nebNote:'โมเดลสามมิติจาก NASA ขยายเท่าขนาดจริง วาดให้เรืองแสงแบบโปร่งแทนผิวทึบ ทิศที่หันเป็นค่าประมาณ',
    nebNote_crab:'โมเดลสามมิติจาก NASA คือโครงสร้างที่กล้องจันทราเห็นในรังสีเอกซ์ ได้แก่จานวงแหวนกับลำอนุภาคที่พุ่งออกจากพัลซาร์ใจกลาง กว้างราว 40% ของเนบิวลาที่เห็นในแสงปกติ ส่วนแสงฟุ้งรอบนอกแทนเนบิวลาทั้งก้อน วาดให้เรืองแสงแบบโปร่ง ทิศที่หันเป็นค่าประมาณ',
    nebNote_sn1987a:'โมเดลสามมิติจาก NASA คือวงแหวนก๊าซที่ดาวปล่อยออกมาราวสองหมื่นปีก่อนระเบิด คลื่นกระแทกจากการระเบิดชนวงแหวนจนเกิดจุดสว่างรอบวง วางเอียง 43° จากแนวสายตาตามค่าวัดจากภาพกล้องฮับเบิล',
    nebNote_vela:'แบบจำลอง 3 มิติเชิงฟิสิกส์ของพัลซาร์ในกลุ่มดาวใบเรือ (Vela Pulsar / PSR B0833-45): แสดงดาวนิวตรอนแกนกลางที่หมุน 11.2 รอบต่อวินาที (คาบ 89.33 มิลลิวินาที) ยิงลำแสงเจ็ตเชิงสัมพัทธภาพเอียง 35° พร้อมกรวยกวาดและหางเงาแสง ห้อมล้อมด้วยเส้นสนามแม่เหล็กไดโพล วงแหวนคู่รังสีเอกซ์ (Vela Arcs) เจ็ตเกลียว และกลุ่มก๊าซเศษซากซูเปอร์โนวาสีแดงพร้อมเส้นใยฟิลาเมนต์',
    secStar:'ข้อมูลดาวฤกษ์', gStars:'ดาวฤกษ์', gExo:'ระบบดาวเคราะห์นอกระบบ',
    vExo:'ระบบดาวเคราะห์นอกระบบ', exoSystem:'ระบบดาวเคราะห์นอกระบบ', exoPlanets:'ดวง',
    exoChart:'ผังระบบเทียบกับของเรา', exoHost:'ดาวแม่', exoList:'ดาวเคราะห์ในระบบนี้',
    exoTeff:'อุณหภูมิผิวดาวแม่', exoSmass:'มวลดาวแม่', exoHZ:'เขตที่น้ำเป็นของเหลวได้',
    exoOurs:'ของเรา',
    exoChartNote:'แกนนอนเป็นสเกลลอการิทึมของระยะจากดาวแม่ ขนาดวงกลมไล่ตามรัศมีของดาวเคราะห์ แถวล่างคือระบบสุริยะของเราวางบนแกนเดียวกันเพื่อเทียบ · แถบเขียวคำนวณจากกำลังส่องสว่างของดาวแม่ เป็นระยะที่น้ำบนพื้นผิวอาจเป็นของเหลวได้ ไม่ได้แปลว่ามีสิ่งมีชีวิต',
    stDist:'ระยะจากดวงอาทิตย์', stFromHere:'ระยะจากกล้องตอนนี้',
    stMagApp:'ความสว่างที่เห็นจากตรงนี้', stMagAbs:'ความสว่างสัมบูรณ์',
    stLum:'กำลังส่องสว่างจริง', timesSun:'เท่าของดวงอาทิตย์', stSpec:'ชนิดสเปกตรัม',
    stNaked:'มองเห็นด้วยตาเปล่า', yes:'เห็นได้', no:'ไม่เห็น',
    stLight:'แสงที่เห็นตอนนี้',
    stLightNote:'แสงที่ตกถึงตาเราตอนนี้ออกจากดาวดวงนี้เมื่อ {ly} ปีก่อน คือราวปี {year} — สิ่งที่เห็นคืออดีตของมัน',
    stTravel:'ถ้าจะเดินทางไปหา',
    stTravelNote:'ด้วยความเร็วของยานวอยเอเจอร์ 1 (16.9 กม./วิ) ต้องใช้เวลาราว {yr} ปี',
    stAim:'หันกล้องไปทางนี้', stBack:'กลับไปดูวัตถุที่เจาะจงอยู่',
    goFly:'บินไปดู', goHome:'กลับระบบสุริยะ',
    bhViewSide:'มุมข้างจาน', bhViewEarth:'มุมจากโลก (EHT)', bhViewTop:'มองจากขั้ว',
    bhSwirlTitle:'ความเร็วของก๊าซ', bhSwirlBtnShow:'เร่งให้เห็น', bhSwirlBtnReal:'ความเร็วจริง',
    bhSwirlShow:'ตอนนี้เร่งให้ก๊าซหมุนพอเห็นได้ (ทุกหลุมดำหมุนเร็วเท่ากันบนจอ) — ของจริง ขอบในของจานโคจรรอบละ {p}',
    bhSwirlReal:'ก๊าซหมุนตามเวลาจำลอง — ขอบในของจานโคจรรอบละ {p} (หลุมดำมวลดาวฤกษ์หมุนเร็วเกินตาจะตามทัน จึงจำกัดความเร็วที่แสดงไว้)',
    starHint:'ซูมออกไปให้พ้นระบบสุริยะแล้วคลิกที่ดาวดวงไหนก็ได้ที่มีชื่อ',
    skyWhere:'จุดที่ยืนดู', skyHere:'ตำแหน่งของฉัน', skyMine:'ตำแหน่งของฉัน',
    skyNoGeo:'ขอตำแหน่งไม่สำเร็จ — เลือกเมืองจากรายการแทนได้',
    skyNow:'ท้องฟ้า ณ เวลาที่แสดง',
    skyDomeNote:'วงกลมคือท้องฟ้าทั้งใบ จุดกึ่งกลางคือเหนือหัวพอดี ขอบวงคือขอบฟ้า จุดเขียวหลังชื่อแปลว่าตอนนั้นฟ้ามืดพอและวัตถุอยู่เหนือขอบฟ้าแล้ว',
    skySunMoon:'ดวงอาทิตย์และดวงจันทร์', skyEvents:'ปฏิทินเหตุการณ์ 400 วันข้างหน้า',
    skyCalc:'กำลังคำนวณ…',
    skyEventNote:'ทุกบรรทัดคำนวณสดจากตำแหน่งจริงในแผนที่นี้ ไม่ได้เปิดตารางสำเร็จรูปจากที่ไหน กดที่รายการเพื่อกระโดดเวลาไปดูได้ · เวลาที่ได้อาจคลาดจากประกาศทางการราวหนึ่งถึงสองชั่วโมง และชนิดของอุปราคา (เต็มดวง/บางส่วน/วงแหวน) กับพื้นที่ที่มองเห็น ต้องดูประกาศของหน่วยงานดาราศาสตร์อีกที',
    latN:'เหนือ', latS:'ใต้', lonE:'ตะวันออก', lonW:'ตะวันตก', belowHorizon:'อยู่ใต้ขอบฟ้า',
    sunRise:'ดวงอาทิตย์ขึ้น', sunSet:'ดวงอาทิตย์ตก', dayLen:'ความยาวกลางวัน',
    moonRise:'ดวงจันทร์ขึ้น', moonSet:'ดวงจันทร์ตก', moonPhase:'ส่วนสว่างของดวงจันทร์',
    waxing:'ข้างขึ้น', waning:'ข้างแรม',
    skyTwilight:'ตอนนี้', isDay:'กลางวัน', isTwilight:'สนธยา', isNight:'กลางคืน',
    compass:['เหนือ','อีสาน','ตะวันออก','อาคเนย์','ใต้','หรดี','ตะวันตก','พายัพ'],
    cardinal:['เหนือ','ออก','ใต้','ตก'],
    evNewMoon:'จันทร์ดับ', evFullMoon:'จันทร์เต็มดวง',
    evEclipseSun:'สุริยุปราคา', evEclipseMoon:'จันทรุปราคา', evBeta:'ดวงจันทร์เยื้องระนาบ',
    evOpposition:'อยู่ตรงข้ามดวงอาทิตย์', evOppNote:'ขึ้นหัวค่ำ ตกเช้ามืด — ช่วงที่ดูได้ดีที่สุด',
    evElongation:'ห่างดวงอาทิตย์มากที่สุด', evEvening:'เห็นหัวค่ำทางตะวันตก', evMorning:'เห็นเช้ามืดทางตะวันออก',
    evSeparation:'ห่างกัน', evMeteor:'ฝนดาวตก', evPerHour:' ดวง/ชม.', evFrom:'เศษจาก',
    evPerihelion:'ถึงจุดใกล้ดวงอาทิตย์สุด',
    evAboveHere:'ช่วงนั้นอยู่เหนือขอบฟ้าที่จุดสังเกต', evBelowHere:'ช่วงนั้นอยู่ใต้ขอบฟ้าที่จุดสังเกต',
    vCraft:'ยานอวกาศ', launch:'วันปล่อยยาน', status:'สถานะ', craftSpan:'ขนาดตัวยาน',
    vSats:'ดาวเทียมรอบโลก', vStarlink:'ฝูงสตาร์ลิงก์ (จุด)',
    satNote:'ดาวเทียม {n} ดวงคิดตำแหน่งสดจากข้อมูลวงโคจร (TLE) ล่าสุดของ CelesTrak ด้วยแบบจำลอง SGP4 — แม่นระดับไม่กี่กิโลเมตรช่วงใกล้วันที่ของข้อมูล ไล่เวลาห่างออกไปเกิน 3 วันจะขึ้นว่า “โดยประมาณ” และเกิน 30 วันจะไม่วาด · ฝูงสตาร์ลิงก์กว่าหมื่นดวงวาดเป็นจุด สว่างเมื่อโดนแดด หรี่เมื่ออยู่ในเงาโลก (เปิดแล้วโหลดข้อมูลราว 0.3 MB ใช้ได้ ±14 วันจากวันที่ของข้อมูล)',
    gSatStation:'สถานีอวกาศและกล้องโทรทรรศน์', gSatEarth:'ดาวเทียมสำรวจโลก', gSatThai:'ดาวเทียมของไทย',
    satFull:'ชื่อเต็ม', satOp:'ผู้ดูแล', satOrbit:'วงโคจร', satAlt:'ความสูง ต่ำสุด–สูงสุด', satInc:'ความเอียงของวงโคจร',
    satNorad:'รหัส NORAD', satTle:'ข้อมูลวงโคจร ณ', satSrcLive:' · CelesTrak ล่าสุด', satSrcBaked:' · ชุดสำรองในหน้าเว็บ',
    satModelMade:'ปั้นด้วยโค้ดตามสัดส่วนของจริง',
    satAltNow:'ความสูงตอนนี้', satSub:'อยู่เหนือจุด', satN:'เหนือ', satS:'ใต้', satE:'ตะวันออก', satW:'ตะวันตก',
    satLight:'แสงอาทิตย์', satSunlit:'โดนแดด', satShadow:'อยู่ในเงาโลก',
    satAcc:'ความแม่น', satAccGood:'ดี · ข้อมูลห่าง {d}', satAccApprox:'โดยประมาณ · ข้อมูลห่าง {d}',
    satWhyLoad:'กำลังโหลดตัวคำนวณวงโคจร…', satWhyNoLib:'โหลดตัวคำนวณวงโคจรไม่ได้ (ต้องต่ออินเทอร์เน็ต)',
    satWhyPre:'ยังไม่ได้ปล่อยขึ้นสู่อวกาศ ณ เวลาที่แสดง', satWhyRange:'เวลาที่แสดงห่างจากข้อมูลวงโคจรเกิน {d} — ไม่วาดตำแหน่งที่เดาเอง',
    satWhyDecay:'ตามแบบจำลอง ตกกลับสู่บรรยากาศไปแล้ว ณ เวลาที่แสดง', satWhyNone:'ไม่มีข้อมูลวงโคจร',
    orbLEO:'วงโคจรต่ำ (LEO)', orbSSO:'วงโคจรสัมพันธ์กับดวงอาทิตย์ (SSO)', orbMEO:'วงโคจรระดับกลาง (MEO)',
    orbGEO:'วงโคจรค้างฟ้า (GEO)', orbHEO:'วงโคจรรีมาก (HEO)', orbGrave:'วงโคจรสุสาน (สูงกว่าค้างฟ้า)',
    slLoading:'กำลังโหลดตำแหน่งสตาร์ลิงก์…', slFail:'โหลดข้อมูลสตาร์ลิงก์ไม่ได้ ลองใหม่อีกครั้ง',
    slLoaded:'สตาร์ลิงก์ {n} ดวง · ข้อมูลวงโคจรราว {d}',
    lightRT:'สัญญาณวิทยุไป-กลับ', metre:'ม.',
    model:'โมเดลสามมิติ', modelNasa:'ไฟล์ที่ NASA เผยแพร่',
    shapeSrc:'รูปทรงที่เห็น', shapeMade:'ปั้นด้วยโค้ด · ยังไม่มีใครวัดรูปทรงจริงไว้',
    poweredTitle:'ความแม่นของวิถี',
    poweredNote:'ยานลำนี้ยังจุดเครื่องยนต์และยังต้องเหวี่ยงตัวกับดาวเคราะห์อีกหลายครั้ง แผนที่นี้คำนวณจากวิถีที่วัดได้ ณ วันที่ {d} แบบสองวัตถุ จึงตรงเฉพาะช่วงใกล้วันนั้น ถ้าไล่เวลาออกไปไกลกว่านั้น ตำแหน่งจะเริ่มเพี้ยนทันทีที่มันเร่งเครื่องหรือเฉียดดาวเคราะห์',
    l2note:'ตำแหน่งของกล้องนี้คำนวณจากจุดสมดุล L2 ของระบบดวงอาทิตย์–โลกโดยตรง (ห่างจากโลก 1.5 ล้านกิโลเมตรไปด้านตรงข้ามดวงอาทิตย์ บวกวงโคจรรอบจุดนั้น) ไม่ได้ใช้วงโคจรรอบดวงอาทิตย์ เพราะของจริงเกาะกลุ่มไปกับโลกตลอด',
    vSize:'ขนาดของดาว', sizeReal:'ตามจริง', sizeBig:'ขยายให้เห็น',
    sizeNote:'ตามจริง: ดาวเคราะห์จะเล็กจนเกือบมองไม่เห็นเมื่อดูทั้งระบบ — เพราะระยะห่างจริงมันมากขนาดนั้น',
    now:'ตอนนี้', frame:'จัดกล้อง', live:'สด', paused:'หยุด', sharpening:'กำลังเก็บรายละเอียดพื้นผิว',
    tcCtl:'ตัวควบคุมเวลา', tcLiveTip:'กลับไปเวลาปัจจุบัน (N)', tcRateTip:'หยุด / เล่น (เว้นวรรค)', tcDateTip:'เลือกวันที่',
    tcScrubTip:'ลากไปซ้าย = ย้อนเวลา · ไปขวา = เร่งเวลา',
    au:'AU', km:'กม.', kms:'กม./วิ', hr:'ชม.', day:'วัน', yr:'ปี', deg:'°', min:'นาที', sec:'วินาที',
    hint:'ลากเพื่อหมุน · เลื่อนล้อเพื่อซูม · คลิกชื่อวัตถุเพื่อเจาะจง',
    gPlanets:'ดาวเคราะห์', gOther:'ดาวฤกษ์และดาวเคราะห์แคระ', gMoons:'ดวงจันทร์', noHit:'ไม่พบวัตถุที่ค้นหา',
    // สัญญาณวิทยุถึงโลก + เรื่องเล่า
    sigSec:'สัญญาณวิทยุถึงโลก', sigChip:'ส่งสัญญาณถึงโลก',
    sigChipNote:'หยุดเวลาไว้ ณ ตอนนี้ แล้วดูคลื่นวิทยุจากยานเดินทางด้วยความเร็วแสงไปถึงจานรับบนโลก',
    sigStories:'เรื่องเล่า', sigStoriesNote:'ดูคลื่นวิทยุจากของที่มนุษย์สร้างที่อยู่ไกลที่สุดเดินทางกลับมาถึงโลก · ยานลำอื่นกดดูได้ที่ปุ่ม “ส่งสัญญาณถึงโลก” ในแผงข้อมูลของยาน',
    sigKicker:'สัญญาณวิทยุ', sigKickerStory:'เรื่องเล่า', sigTitle:'สัญญาณจาก{c}ถึงโลก', sigClose:'ปิด แล้วกลับไปเวลาเดิม',
    sigCapGo:'หัวสัญญาณจะถึงโลกในอีก', sigCapRx:'โลกกำลังรับสัญญาณ · เหลืออีก', sigCapDone:'รับสัญญาณครบแล้ว',
    sigSubT:'ออกจากยานมาแล้ว {a} · ที่ความเร็วนี้ใช้เวลาจริงอีก {b}', sigSubDone:'หัวสัญญาณใช้เวลาเดินทาง {a}',
    sigPlay:'เล่นต่อ', sigPause:'หยุด', sigReplay:'เริ่มใหม่',
    sigVTop:'ภาพรวม', sigVCraft:'จากยาน', sigVEarth:'จากโลก', sigTags:'ป้ายบนเส้นทางสัญญาณ',
    sigPath:'เส้นทางสัญญาณ', sigDist:'ระยะยาน–จานรับ', sigDistAU:'เท่ากับ', sigLT:'คลื่นวิทยุใช้เวลา', sigRT:'สั่งงานไป–กลับ',
    sigLen:'แถบสัญญาณยาว', sigStation:'จานรับ (DSN)', sigAlt:'ยานสูงจากขอบฟ้า', sigBelow:'ใต้ขอบฟ้า',
    sigHead:'หัวสัญญาณ', sigTail:'ท้ายสัญญาณ', sigToEarth:'ถึงโลกในอีก', sigArrived:'ถึงโลกแล้ว', sigRx:'กำลังรับสัญญาณ',
    sigOneLD:'1 วันแสง', sigLightH:'ชั่วโมงแสง', sigLightM:'นาทีแสง', sigLightS:'วินาทีแสง', sigMkm:'ล้าน กม.',
    sigStoryHead:'เรื่องราว', sigHow:'ภาพนี้แสดงอะไร',
    sigAbout:'คลื่นวิทยุเดินทางเร็วเท่าแสง คือ 299,792 กิโลเมตรต่อวินาที ภาพนี้หยุดเวลาของแผนที่ไว้ แล้วปล่อยสัญญาณหนึ่งชุดจากยานไปยังจานรับของเครือข่ายห้วงอวกาศลึก (DSN) แห่งที่เห็นยานสูงที่สุดในตอนนั้น จานรับทั้งสามแห่งอยู่ที่แคลิฟอร์เนีย สเปน และออสเตรเลีย ห่างกันราวหนึ่งในสามรอบโลก จึงมีแห่งหนึ่งหันเห็นยานได้แทบตลอดเวลา',
    sigClockT:'นาฬิกา', sigFrozen:'เวลาของแผนที่หยุดไว้ที่วันเวลาด้านบน ส่วนแถบสัญญาณเดินตามนาฬิกาของมันเอง ถ้าอยากให้ดาวเคราะห์เคลื่อนต่อ กดเล่นที่แถบเวลาด้านล่างได้',
    sigSilent:'ภาพนี้แสดงว่าถ้ายานยังส่งได้ สัญญาณจะใช้เวลาเดินทางเท่าไร',
    sigBelowNote:'ตอนนี้ยานอยู่ใต้ขอบฟ้าของจานรับทั้งสามแห่ง ในความจริงสัญญาณต้องรอจนโลกหมุนพาจานมาเห็นยานก่อน',
    vHelio:'เฮลิโอสเฟียร์', hpName:'เฮลิโอพอส', tsName:'แนวกระแทกปลาย', hxFmt:'{c} · {s} {y}',
    helioNote:'เฮลิโอสเฟียร์คือฟองที่ลมสุริยะเป่าไว้รอบระบบสุริยะ เปลือกสีส้มด้านในคือแนวกระแทกปลาย ที่ลมสุริยะชะลอตัวกะทันหันจนต่ำกว่าความเร็วเสียง เปลือกสีฟ้าด้านนอกคือเฮลิโอพอส ที่ลมสุริยะปะทะก๊าซระหว่างดาวจนหยุด รูปทรงในแผนที่นี้เป็นแบบจำลองโดยประมาณ หัวชี้ทวนลมระหว่างดาวตามที่ยาน IBEX วัด หางยืดยาว และปรับให้ผ่านสี่จุดที่วอยเอเจอร์ 1 และ 2 ข้ามจริง (วงกลมเล็ก) รูปร่างจริงนักวิทยาศาสตร์ยังถกกันอยู่'
  },
  en:{
    tabs:['Info','Toolbox','View','Sky'],
    find:'Search', findPh:'Search planets, moons…', close:'Close', about:'About this atlas',
    home:'Home', homeTip:'Back to the main site',
    share:'Share', shareTip:'Copy a link to this exact view (L)', shareOk:'Link to this view copied',
    shareFail:'Could not copy automatically — copy it from the address bar instead',
    shot:'Snapshot', shotTip:'Save the view as a PNG file (P)', shotOk:'Saved as a PNG file',
    kind:{ star:'Star', planet:'Planet', dwarf:'Dwarf planet', moon:'Moon',
           asteroid:'Asteroid', comet:'Comet', tno:'Trans-Neptunian object', ism:'Interstellar object',
           craft:'Spacecraft', sat:'Satellite', bh:'Black hole', nebula:'Supernova remnant', pulsar:'Pulsar / Neutron star' },
    secDesc:'Description', secLive:'Live values', secPhys:'Physical data', secMoons:'Moons in this atlas',
    dSun:'Distance from Sun', dEarth:'Distance from Earth', light:'Light travel to Earth', speed:'Orbital speed',
    phase:'Illuminated from Earth', dParent:'Distance from parent',
    radius:'Radius', mass:'Mass', grav:'Surface gravity', rot:'Rotation period', tilt:'Axial tilt',
    period:'Orbital period', nmoons:'Known moons', temp:'Mean temperature', semi:'Mean distance from Sun',
    origin:'Name origin', retro:'retrograde',
    tCompare:'Size comparison', tMeasure:'Measure between bodies', tScale:'Body scale',
    cmpWith:'compared with', pickA:'Body 1', pickB:'Body 2', sep:'Current true separation',
    lightTime:'Light takes', timesEarth:'× Earth',
    vCam:'Camera angle', camNear:'Close up', camSys:'Whole system', camTop:'North pole', camEdge:'Edge on',
    vScale:'View scale', viewDist:'View', ly:'ly',
    ladder:['Surface','Planet','Solar system','Kuiper belt','Oort cloud','Neighbourhood','Galaxy',
            'Local Group','Galaxy clusters','Observable universe'],
    mly:'Mly', gly:'Gly', obsEdge:'Edge of the observable universe · the oldest light, 13.8 billion years', vDeep:'Named galaxies', milkyWay:'Milky Way (you are here)', milkyWayHome:'Milky Way (our home)',
    vCosmic:'Real galaxy maps', vCmb:'Cosmic microwave background', vIsm:'Interstellar matter', vDark:'Dark matter',
    galType:{ spiral:'Spiral galaxy', barred:'Barred spiral galaxy', lenticular:'Lenticular galaxy', elliptical:'Elliptical galaxy',
      irregular:'Irregular galaxy', dwarf:'Dwarf galaxy', ring:'Ring galaxy', merger:'Merging galaxies',
      quasar:'Quasar', distant:'Early-universe galaxy', cluster:'Galaxy cluster',
      supercluster:'Supercluster', wall:'Galaxy wall', void:'Cosmic void' },
    galGroup:{ lg:'Local Group', near:'Beyond the Local Group', far:'Very distant', cluster:'Large-scale structure' },
    galDiam:'Diameter', galLength:'Length', galMorph:'Hubble type', galZ:'Redshift z', galLookback:'Light travel time',
    galAgeThen:'Age of the universe when the light left', gyr:'billion yr', myr:'million yr',
    secGalaxy:'Galaxy data', galAim:'Point the camera', gGalaxies:'Galaxies and clusters',
    galComovTitle:'Distance to very far objects',
    galComovNote:'The distance shown is where the object is now (comoving distance) — far beyond how far its light travelled, because the universe kept expanding while the light was on its way. Computed with the Planck 2018 cosmology.',
    galLightTitle:'The light you see now', galLightNote:'left there about {n} years ago — you are seeing its past.',
    mwMassTitle:'Mass of the Milky Way', mwDark:'Dark matter', mwStars:'Stars', mwGas:'Interstellar gas and dust',
    mwMassNote:'Rounded figures from several studies; the total is about 1.1 × 10¹² solar masses. Everything we can see adds up to less than a tenth of the galaxy’s mass. Interstellar gas and dust make up about 15% of the visible mass — the raw material for the next generations of stars.',
    mwRotTitle:'Rotation speed around the centre', mwObs:'Measured', mwVis:'If only visible matter (approx.)',
    mwSun:'Sun 229 km/s', mwAxisR:'Distance from centre (thousand ly)', mwAxisV:'km/s',
    mwRotNote:'Stars in the outer galaxy orbit about as fast as stars further in, although with only the visible mass they should slow down with distance (dashed line). Vera Rubin measured this in many galaxies in the 1970s, and it became key evidence for invisible mass wrapped around every galaxy — the dark-matter halo drawn in purple here (the real thing gives off no light).',
    gHalo:'Dark-matter halo · about 9/10 of the galaxy’s mass',
    mwDesc:'The barred spiral galaxy we live in, about a hundred thousand light-years across with 100–400 billion stars. The Sun sits about 26,000 light-years from the centre and takes some 230 million years to orbit it once.',
    ladderNote:'The whole solar system spans less than a thousandth of the galaxy, and the galaxy is smaller still against the observable universe by a factor of hundreds of thousands — step down the list to feel the scale.',
    vShow:'Scene layers', vOrbits:'Orbit paths', vLabels:'Labels', vMoons:'Moons',
    vBelt:'Asteroid belt', vKuiper:'Kuiper belt', vOort:'Oort cloud',
    vStars:'Stars', vGalaxy:'Milky Way', vGrid:'Ecliptic plane',
    vTrails:'Motion trails (T)', vFigures:'Constellation lines', vShadows:'Shadows on planets',
    gCentre:'Galactic centre · Sgr A*', gSun:'You are here · Orion Spur',
    gNorma:'Norma Arm', gScutum:'Scutum–Centaurus Arm',
    gSagittarius:'Sagittarius–Carina Arm', gPerseus:'Perseus Arm',
    galNote:'The Milky Way here is a stylised model — an exponential disc, a central bulge and four logarithmic spiral arms — not a survey map. But the Sun’s 26,000 light-year distance from the centre, and the order in which the arms fall inward and outward from us, match the measurements.',
    gCons:'Constellations',
    consNote:'Constellation stick figures are not standardised — the IAU defines only the boundaries on the sky, not which stars to join. The lines here were drawn for this atlas following common usage, and they distort for real as you fly away from the Sun.',
    vAsteroids:'Asteroids', vComets:'Comets', vDwarfs:'Dwarf planets & distant objects',
    smallNote:'Small bodies appear when the view distance is comparable to their own orbit — zoom in and out and different names take over.',
    peri:'Perihelion distance', apo:'Aphelion distance', sbClass:'Orbit class',
    elEpoch:'Element epoch', rApprox:'approx.', nextPeri:'Next perihelion passage',
    lastPeri:'Last perihelion passage', speedNow:'Current speed',
    vInf:'Final speed leaving the solar system',
    gAsteroids:'Asteroids', gDwarfs:'Dwarf planets & Trans-Neptunian objects',
    gComets:'Comets & interstellar objects', gCraft:'Spacecraft',
    gFar:'Black holes & supernova remnants', secBh:'Black hole data', secNeb:'Supernova remnant data', secPulsar:'Pulsar data',
    pulsarPeriod:'Rotation period', pulsarFreq:'Rotation rate', pulsarBField:'Surface magnetic field', pulsarJetAngle:'Jet tilt angle',
    pulsarSpeedTitle:'Spin speed', pulsarBtnSlow:'{k}× slow motion', pulsarBtnReal:'Real speed',
    pulsarSlowNote:'Shown {k} times slower ({s} turns a second) so your eye can follow the beams. The real pulsar spins {f} times a second. Pausing the time bar pauses the pulsar too.',
    pulsarRealNote:'Spinning at the real {f} turns a second, faster than a 60 fps screen can show, so the beams jump about {d}° per frame and can look jerky or even seem to spin backwards (like wagon wheels in films).',
    bhMass:'Mass', bhRs:'Event-horizon (Schwarzschild) radius', bhShadow:'Shadow size seen from Earth', muas:'µas',
    bhAcc:'Accretion disc', bhAccYes:'yes · feeding on gas', bhAccNo:'none · a quiet black hole',
    nebSize:'Width', modelSrc:'3D model', modelNasa:'NASA', refSrc:'Reference', farGo:'Fly to {n}',
    bhNoteTitle:'How this is drawn',
    bhNoteKerr:'This image is not drawn — it is computed. For every pixel a light ray is traced backwards through the spacetime of a spinning black hole (Kerr metric, spin a = 0.94) by integrating the null geodesic equations with fourth-order Runge–Kutta. Everything you see falls out of that calculation: a shadow larger than the event horizon and slightly lopsided because of the spin, the photon ring where light circled the hole before escaping, the far side of the disc bent up and over the shadow, and the approaching side brightened by the fourth power of its Doppler shift. The spin axis is placed as observed, 17° from our line of sight, so from Earth it looks like the EHT image (press “View from Earth (EHT)” to see that angle). The default view is from the side, where the far side of the disc curls over itself as in the film; drag left or right to walk round the disc. Stars and galaxies across the whole screen are bent along the same light paths. The blue plumes along the spin axis are the jet: its parabolic base follows the shape VLBI measures for M87, and relativistic beaming makes the approaching side tens of thousands of times brighter than the receding one — which is why real telescopes see only one of the two jets of M87. The stars that fill the sky as you approach are a simulation, not real positions: no star-by-star catalogue exists for a giant elliptical like M87.',
    bhNote:'The dark centre has a radius of about 2.6 Schwarzschild radii — larger than the event horizon, because gravity bends passing light into the hole. The thin ring around it is light that circled the hole before escaping. A feeding black hole has a hot gas disc: its far side is bent into view above and below the shadow, and the side turning towards us is brighter. A quiet black hole is almost invisible. A qualitative drawing based on the physics, not a photograph; sizes follow the real mass.',
    nebNote:'NASA 3D model scaled to the real size and drawn as a translucent glow instead of a solid surface. The orientation is approximate.',
    nebNote_crab:'The NASA 3D model is the structure Chandra sees in X-rays — the ringed disc and the jets fired from the central pulsar — about 40% the size of the nebula in visible light; the soft outer glow stands for the whole nebula. Drawn as a translucent glow; the orientation is approximate.',
    nebNote_sn1987a:'The NASA 3D model is the ring of gas the star shed about 20,000 years before it exploded; the blast wave has since lit hot spots all around it. Tilted 43° to our line of sight, as measured in Hubble images.',
    nebNote_vela:'Physics-based 3D simulation of the Vela Pulsar (PSR B0833-45): rapidly rotating neutron star spinning 11.2 times a second (89.33 ms period), firing a 35°-tilted relativistic jet with sweep cones and lag trails, encircled by dipole magnetic field lines, double X-ray arcs, helical jet coils, and 3-layer supernova remnant filaments.',
    secStar:'Star data', gStars:'Stars', gExo:'Exoplanet systems',
    vExo:'Exoplanet systems', exoSystem:'Exoplanet system', exoPlanets:'planets',
    exoChart:'The system, next to ours', exoHost:'Host star', exoList:'Planets in this system',
    exoTeff:'Host temperature', exoSmass:'Host mass', exoHZ:'liquid-water zone',
    exoOurs:'ours',
    exoChartNote:'The horizontal axis is a log scale of distance from the star, and circle size follows planet radius. The lower row is our own solar system on the same axis for comparison. The green band is computed from the host’s luminosity — it marks where surface water could stay liquid, not that anything lives there.',
    stDist:'Distance from the Sun', stFromHere:'Distance from the camera',
    stMagApp:'Apparent magnitude from here', stMagAbs:'Absolute magnitude',
    stLum:'True luminosity', timesSun:'× the Sun', stSpec:'Spectral type',
    stNaked:'Naked-eye visible', yes:'yes', no:'no',
    stLight:'The light you see now',
    stLightNote:'The light reaching you now left this star {ly} years ago, around the year {year} — you are looking at its past.',
    stTravel:'Travelling there',
    stTravelNote:'At Voyager 1’s speed (16.9 km/s) the trip would take about {yr} years.',
    stAim:'Point the camera at it', stBack:'Back to the focused object',
    goFly:'Fly there', goHome:'Back to the Solar System',
    bhViewSide:'Side view', bhViewEarth:'View from Earth (EHT)', bhViewTop:'Pole view',
    bhSwirlTitle:'Gas speed', bhSwirlBtnShow:'Sped up', bhSwirlBtnReal:'Real speed',
    bhSwirlShow:'The gas is sped up so you can see it turn (every black hole spins at the same on-screen rate). In reality the inner edge of the disc orbits once every {p}.',
    bhSwirlReal:'The gas turns with simulation time. The inner edge of the disc orbits once every {p} (stellar black holes spin too fast to follow, so the displayed rate is capped).',
    starHint:'Zoom out past the solar system and click any named star',
    skyWhere:'Where you are standing', skyHere:'Use my location', skyMine:'My location',
    skyNoGeo:'Could not get your location — pick a city from the list instead',
    skyNow:'Sky at the displayed time',
    skyDomeNote:'The circle is the whole sky: the centre is straight overhead, the rim is the horizon. A green dot after a name means the sky is dark enough and the object is up.',
    skySunMoon:'Sun and Moon', skyEvents:'Sky events, next 400 days',
    skyCalc:'Calculating…',
    skyEventNote:'Every line is computed live from the positions in this atlas — no published table is being read. Click a row to jump the clock to it. Times can differ from official announcements by an hour or two, and the type of an eclipse (total, partial, annular) and where it is visible should be checked against an astronomical authority.',
    latN:'N', latS:'S', lonE:'E', lonW:'W', belowHorizon:'below the horizon',
    sunRise:'Sunrise', sunSet:'Sunset', dayLen:'Length of day',
    moonRise:'Moonrise', moonSet:'Moonset', moonPhase:'Moon illuminated',
    waxing:'waxing', waning:'waning',
    skyTwilight:'Right now', isDay:'daylight', isTwilight:'twilight', isNight:'night',
    compass:['N','NE','E','SE','S','SW','W','NW'],
    cardinal:['N','E','S','W'],
    evNewMoon:'New moon', evFullMoon:'Full moon',
    evEclipseSun:'Solar eclipse', evEclipseMoon:'Lunar eclipse', evBeta:'Moon off the plane by',
    evOpposition:'at opposition', evOppNote:'Rises at dusk, sets at dawn — the best viewing of its cycle',
    evElongation:'at greatest elongation', evEvening:'evening sky, in the west', evMorning:'morning sky, in the east',
    evSeparation:'separation', evMeteor:'Meteor shower:', evPerHour:'/hr', evFrom:'debris from',
    evPerihelion:'at perihelion',
    evAboveHere:'above the horizon where you are', evBelowHere:'below the horizon where you are',
    vCraft:'Spacecraft', launch:'Launched', status:'Status', craftSpan:'Spacecraft size',
    vSats:'Earth satellites', vStarlink:'Starlink swarm (dots)',
    satNote:'{n} satellites are placed live from CelesTrak’s latest orbit data (TLEs) with the SGP4 model — within a few kilometres near the data date. More than 3 days away they are marked “approximate”, and beyond 30 days they are not drawn. The Starlink swarm (10,000+) is drawn as dots, bright in sunlight and dim in Earth’s shadow (switching it on loads about 0.3 MB; valid ±14 days from the data date).',
    gSatStation:'Space stations & telescopes', gSatEarth:'Earth-observing satellites', gSatThai:'Thai satellites',
    satFull:'Full name', satOp:'Operator', satOrbit:'Orbit', satAlt:'Altitude, low–high', satInc:'Inclination',
    satNorad:'NORAD ID', satTle:'Orbit data as of', satSrcLive:' · CelesTrak, latest', satSrcBaked:' · bundled copy',
    satModelMade:'built in code to real proportions',
    satAltNow:'Altitude now', satSub:'Directly over', satN:'N', satS:'S', satE:'E', satW:'W',
    satLight:'Sunlight', satSunlit:'in sunlight', satShadow:'in Earth’s shadow',
    satAcc:'Accuracy', satAccGood:'good · data {d} away', satAccApprox:'approximate · data {d} away',
    satWhyLoad:'Loading the orbit calculator…', satWhyNoLib:'Could not load the orbit calculator (needs internet)',
    satWhyPre:'Not launched yet at the time shown', satWhyRange:'The time shown is more than {d} from the orbit data — not drawing a guessed position',
    satWhyDecay:'Per the model it has re-entered the atmosphere by the time shown', satWhyNone:'No orbit data',
    orbLEO:'Low Earth orbit (LEO)', orbSSO:'Sun-synchronous orbit (SSO)', orbMEO:'Medium Earth orbit (MEO)',
    orbGEO:'Geostationary orbit (GEO)', orbHEO:'Highly elliptical orbit (HEO)', orbGrave:'Graveyard orbit (above GEO)',
    slLoading:'Loading Starlink positions…', slFail:'Could not load the Starlink data — try again',
    slLoaded:'{n} Starlink satellites · orbit data from about {d}',
    lightRT:'Round-trip signal', metre:'m',
    model:'3D model', modelNasa:'published by NASA',
    shapeSrc:'Shape shown', shapeMade:'procedural — no measured shape exists yet',
    poweredTitle:'How accurate this path is',
    poweredNote:'This craft is still under thrust and still has gravity assists ahead. The atlas propagates the trajectory measured on {d} as a two-body orbit, so it is right near that date only — it drifts as soon as the engine fires or it swings past a planet.',
    l2note:'This telescope is placed from the Sun–Earth L2 balance point directly — 1.5 million km beyond Earth on the anti-Sun side, plus its loop around that point — rather than from a heliocentric orbit, because in reality it travels with Earth indefinitely.',
    vSize:'Body size', sizeReal:'True scale', sizeBig:'Enlarged',
    sizeNote:'At true scale the planets are nearly invisible from a system-wide view — that is how far apart they really are.',
    now:'Now', frame:'Reframe', live:'Live', paused:'Paused', sharpening:'sharpening surfaces',
    tcCtl:'Time controls', tcLiveTip:'Back to now (N)', tcRateTip:'Pause / play (Space)', tcDateTip:'Pick a date',
    tcScrubTip:'Drag left = reverse time · right = speed up',
    au:'AU', km:'km', kms:'km/s', hr:'h', day:'d', yr:'yr', deg:'°', min:'min', sec:'s',
    hint:'Drag to orbit · scroll to zoom · click a label to target',
    gPlanets:'Planets', gOther:'Star & dwarf planet', gMoons:'Moons', noHit:'Nothing matched',
    // radio signal to Earth + stories
    sigSec:'Radio signal to Earth', sigChip:'Signal to Earth',
    sigChipNote:'Freeze time right now and watch a radio signal from this spacecraft cross to a dish on Earth at the speed of light.',
    sigStories:'Stories', sigStoriesNote:'Watch a radio signal from the most distant human-made object travel home. For any other spacecraft, use “Signal to Earth” in its Info panel.',
    sigKicker:'Radio signal', sigKickerStory:'Story', sigTitle:'A signal from {c} to Earth', sigClose:'Close and return to the previous time',
    sigCapGo:'Leading edge reaches Earth in', sigCapRx:'Earth is receiving · ends in', sigCapDone:'Signal fully received',
    sigSubT:'{a} since it left · {b} of real time to go at this speed', sigSubDone:'The leading edge travelled for {a}',
    sigPlay:'Play', sigPause:'Pause', sigReplay:'Replay',
    sigVTop:'Overview', sigVCraft:'From craft', sigVEarth:'From Earth', sigTags:'Labels along the signal',
    sigPath:'Signal path', sigDist:'Craft to dish', sigDistAU:'Which is', sigLT:'Radio travel time', sigRT:'Command round trip',
    sigLen:'Signal length', sigStation:'Receiving dish (DSN)', sigAlt:'Craft above horizon', sigBelow:'below horizon',
    sigHead:'Leading edge', sigTail:'Trailing edge', sigToEarth:'reaches Earth in', sigArrived:'reached Earth', sigRx:'receiving',
    sigOneLD:'1 light-day', sigLightH:'light-hours', sigLightM:'light-minutes', sigLightS:'light-seconds', sigMkm:'million km',
    sigStoryHead:'The story', sigHow:'What you are seeing',
    sigAbout:'Radio waves travel at the speed of light, 299,792 km every second. This view holds the atlas clock still and sends one burst from the spacecraft to whichever Deep Space Network dish sees it highest at that moment. The three DSN sites — California, Spain and Australia — sit about a third of the way around the world from each other, so one of them can almost always see a distant spacecraft.',
    sigClockT:'Clocks', sigFrozen:'The atlas clock is held at the date above while the signal runs on its own clock. Press play on the time bar below if you want the planets to keep moving.',
    sigSilent:'This shows how long its signal would take if the spacecraft could still transmit.',
    sigBelowNote:'Right now the spacecraft is below the horizon for all three dishes. In reality the signal would have to wait for Earth’s rotation to bring a dish into view.',
    vHelio:'Heliosphere', hpName:'Heliopause', tsName:'Termination shock', hxFmt:'{c} · {s} {y}',
    helioNote:'The heliosphere is the bubble the solar wind blows around the solar system. The inner orange shell is the termination shock, where the wind abruptly slows below the speed of sound; the outer blue shell is the heliopause, where it meets interstellar gas and stops. The shape here is an approximate model — nose into the interstellar wind as measured by IBEX, a long tail — fitted through the four points where Voyager 1 and 2 actually crossed (small circles). Its true shape is still debated.'
  }
};

const ABOUT = {
  th:`<h4>แผนที่นี้คืออะไร</h4>
  <p>แบบจำลองระบบสุริยะ 3 มิติที่คำนวณตำแหน่งของดวงอาทิตย์ ดาวเคราะห์ทั้งแปด ดาวพลูโต และดวงจันทร์ 14 ดวง
  จากองค์ประกอบวงโคจรเคปเลอร์ ตามวันเวลาที่คุณเลือก ทุกอย่างคำนวณสดในเบราว์เซอร์ ไม่มีการเรียกข้อมูลจากเซิร์ฟเวอร์ใด</p>
  <p>ซูมได้ต่อเนื่องตั้งแต่ระยะประชิดผิวดาว ออกไปจนถึงแถบไคเปอร์ เมฆออร์ต และทางช้างเผือกทั้งใบ
  เมื่อกล้องออกไปไกลกว่าราวห้าปีแสง ท้องฟ้าที่เห็นจากบ้านเราจะค่อย ๆ จางลง แล้วกาแล็กซีจะปรากฏขึ้นแทน
  โดยดวงอาทิตย์อยู่ห่างจากใจกลาง 26,000 ปีแสง ตามตำแหน่งจริง</p>

  <h4>เรื่องลิขสิทธิ์ — ทำไมชุดนี้ปลอดภัย</h4>
  <ul>
    <li><b>ไม่มีภาพถ่ายจากภายนอกเลย</b> พื้นผิวดาวทุกดวง วงแหวน ดวงอาทิตย์ ดาวฤกษ์พื้นหลัง ภาพกาแล็กซี และหลุมดำ
        ถูกวาดขึ้นด้วยโค้ดตอนเปิดหน้าเว็บ จึงไม่มีภาพถ่ายของใครมาเกี่ยวข้อง
        ทวีปบนโลกวาดจากเส้นขอบแผ่นดินของ Natural Earth ซึ่งเป็นข้อมูลแผนที่สาธารณสมบัติ
        และแผนที่รังสีไมโครเวฟพื้นหลังก็วาดเองจากข้อมูลดิบ WMAP ของ NASA</li>
    <li><b>ทางช้างเผือกก็ปั่นขึ้นเอง</b> แขนกังหันเกิดจากสูตรเกลียวลอการิทึม ไม่ใช่ภาพถ่ายหรือภาพวาด
        ของกาแล็กซี ซึ่งเป็นจุดที่แอปดาราศาสตร์ส่วนใหญ่ต้องไปหยิบไฟล์ภาพของคนอื่นมาใช้</li>
    <li><b>ไม่มีโค้ดที่คัดลอกมา</b> เขียนขึ้นใหม่ทั้งหมด ใช้เพียงไลบรารี <code>three.js</code> กับ <code>satellite.js</code>
        (คำนวณวงโคจรดาวเทียม) ซึ่งเป็นโอเพนซอร์สสัญญาอนุญาต MIT ทั้งคู่ และฟอนต์ IBM Plex สัญญาอนุญาต SIL Open Font License</li>
    <li><b>โมเดลยานเป็นไฟล์ที่ NASA เผยแพร่</b> วอยเอเจอร์ ไพโอเนียร์ นิวฮอไรซันส์ พาร์เกอร์ เจมส์ เว็บบ์
        และยูโรปาคลิปเปอร์ ใช้โมเดลจากหน้า 3D Resources ของ NASA (เครดิต NASA และ NASA Visualization Technology
        Applications and Development) บีบขนาดก่อนใช้และโหลดเฉพาะตอนเจาะจงยานลำนั้น
        ส่วนลูซีกับไซคี NASA ไม่มีโมเดลให้ จึงยังปั้นด้วยโค้ด โมเดลเนบิวลาปูกับวงแหวนซูเปอร์โนวา 1987A ก็มาจากหน้าเดียวกัน
        เช่นเดียวกับโมเดลดาวเทียมรอบโลกที่ NASA มีให้</li>
    <li><b>ตัวเลขคือข้อเท็จจริง</b> องค์ประกอบวงโคจรและข้อมูลกายภาพเป็นค่าที่วัดได้ทางวิทยาศาสตร์
        ซึ่งไม่เข้าข่ายงานอันมีลิขสิทธิ์ คำบรรยายทั้งหมดเรียบเรียงขึ้นใหม่
        ตัวเลขของดาวเคราะห์น้อยและดาวหางนำมาจากฐานข้อมูลวัตถุขนาดเล็กของ JPL
        วิถียานอวกาศจาก JPL Horizons ดาวฤกษ์และกาแล็กซีจากฐานข้อมูล SIMBAD ของ CDS
        แผนที่กาแล็กซีจากแค็ตตาล็อก 2MASS Redshift Survey, Updated Nearby Galaxy Catalog,
        Sloan Digital Sky Survey (SDSS) และ 6dF Galaxy Survey (ผ่าน VizieR ของ CDS และ SkyServer ของ SDSS)
        และดาวเคราะห์นอกระบบจากคลังข้อมูลของนาซา — ทั้งหมดเปิดให้ทุกคนใช้ และ
        คัดลอกมาเก็บไว้ในไฟล์ครั้งเดียว ไม่ได้เรียกข้อมูลตอนเปิดหน้าเว็บ ยกเว้นข้อมูลวงโคจรดาวเทียม (TLE)
        ที่เซิร์ฟเวอร์ของเว็บนี้ถามจาก CelesTrak ให้ตำแหน่งเป็นปัจจุบัน (ถามไม่ได้ก็ใช้ชุดที่เก็บไว้ในหน้าเว็บ)</li>
    <li><b>ไม่ใช้เครื่องหมายขององค์กรใด</b> ไม่มีโลโก้ ชื่อ หรือรูปแบบตราสัญลักษณ์ของหน่วยงานอวกาศใด ๆ
        ซึ่งมักได้รับความคุ้มครองแยกจากลิขสิทธิ์ในฐานะเครื่องหมายการค้า</li>
  </ul>

  <h4>ความแม่นยำ</h4>
  <p>ใช้องค์ประกอบวงโคจรโดยประมาณยุค J2000 ให้ความคลาดเคลื่อนระดับลิปดาในช่วงปี ค.ศ. 1800–2050
  เหมาะกับการเรียนรู้และการนำเสนอ แต่ไม่เหมาะกับงานนำทางยานอวกาศ ดวงจันทร์ของดาวเคราะห์อื่นเป็นวงโคจรวงรีอย่างง่าย
  รอบระนาบศูนย์สูตรของดาวแม่ ส่วนขนาดของดาวแสดงตามจริงเสมอ ยกเว้นเมื่อเปิดโหมด “ขยายให้เห็น”</p>
  <p>ดวงจันทร์ของโลกใช้ทฤษฎีของ Meeus (ELP-2000/82 ฉบับย่อ 120 พจน์) หมุนกลับกรอบ J2000
  และชดเชยเวลา ΔT แล้ว เทียบกับ JPL Horizons คลาดเพียง 3–8 กิโลเมตร เงาสุริยุปราคาจึงตกลงบนโลกถูกที่
  ค่า gamma ของสุริยุปราคาเต็มดวงปี 2569–2571 คลาดจากของ NASA ไม่เกิน 0.002</p>
  <p>วัตถุขนาดเล็กคำนวณจากองค์ประกอบวงโคจร “ยุคเดียว” แบบสองวัตถุ คือคิดแค่แรงดึงของดวงอาทิตย์
  ไม่ได้คิดแรงกวนจากดาวพฤหัสบดี ตำแหน่งช่วงใกล้ยุคขององค์ประกอบจึงแม่น แต่ถ้าไล่เวลาออกไปหลายสิบปี
  วันที่ดาวหางจะกลับมาใกล้ดวงอาทิตย์อาจคลาดจากที่ประกาศไว้ได้หลายเดือน ตัวอย่างเช่นฮัลเลย์
  ซึ่งของจริงจะกลับมาเดือนกรกฎาคม 2604 แต่แบบจำลองนี้ให้เดือนมกราคม 2605
  รูปร่างและระนาบของวงโคจรยังถูกต้อง — ที่คลาดคือ “ถึงเมื่อไร” ไม่ใช่ “ไปทางไหน”</p>

  <h4>ออกไปไกลกว่าระบบสุริยะ</h4>
  <p>บันไดมาตราส่วนมีสิบขั้น ไล่จากผิวดาวไปจนถึงขอบเอกภพที่สังเกตได้ ระหว่างทางมีดาวฤกษ์จริง
  1,356 ดวง เส้นกลุ่มดาว 86 กลุ่ม ป้ายบอกแขนกังหันของทางช้างเผือกกับตำแหน่งของเราในนั้น
  กาแล็กซี กระจุก และโครงสร้างขนาดใหญ่ที่มีชื่อ 218 แห่ง แผนที่กาแล็กซีจริง 469,698 แห่ง หลุมดำ 7 แห่ง ซากซูเปอร์โนวา 2 แห่ง
  และดาวเคราะห์นอกระบบ 646 ดวงใน 299 ระบบ
  ที่กดดูผังเทียบกับระบบสุริยะของเราได้</p>

  <h4>ดาวฤกษ์รอบตัวเป็นของจริง</h4>
  <p>ดาวทุกดวงที่อยู่ใกล้กว่า 32.6 ปีแสง ดาวสว่างทั้งท้องฟ้า และดาวที่ใช้ลากรูปกลุ่มดาว รวม 1,356 ดวง วางตามตำแหน่งสามมิติจริง
  จากฐานข้อมูล SIMBAD ของ CDS ความสว่างคำนวณจากระยะถึงกล้อง ดาวจึงหรี่หรือสว่างขึ้นเมื่อเข้าใกล้
  และเมื่อบินออกจากระบบสุริยะไปไม่กี่ปีแสง รูปกลุ่มดาวจะบิดเบี้ยวจริง เพราะดาวใกล้เลื่อนเร็วกว่าดาวไกล
  คลิกที่ดาวดวงไหนก็ได้เพื่อดูข้อมูล</p>

  <h4>แท็บ “ท้องฟ้า”</h4>
  <p>เลือกจุดที่ยืนบนโลกแล้วดูว่าเวลาที่กำลังแสดงอยู่นั้น ดาวดวงไหนอยู่เหนือขอบฟ้าบ้าง
  สูงเท่าไร ทิศไหน พร้อมเวลาดวงอาทิตย์-ดวงจันทร์ขึ้นและตก และปฏิทินเหตุการณ์ 400 วันข้างหน้า
  ทั้งหมดไล่คำนวณจากตำแหน่งจริงในแผนที่นี้ ไม่ได้เปิดตารางสำเร็จรูป อุปราคาตัดสินจากขนาดจาน
  และกรวยเงาของคืนนั้นจริง (จันทรุปราคานับเฉพาะครั้งที่ดวงจันทร์แตะเงามืด) เวลาที่แสดงคือจังหวะจันทร์ดับหรือเพ็ญ
  ซึ่งห่างจากช่วงบดบังมากที่สุดไม่เกินราวสิบนาที และยังไม่ได้บอกว่าอุปราคาแต่ละครั้งเป็นชนิดไหน</p>

  <h4>ยานอวกาศในแผนที่นี้</h4>
  <p>สิบลำ เจ็ดลำดับเครื่องยนต์แล้วและบินตามแรงโน้มถ่วงล้วน ๆ วิถีจึงคำนวณล่วงหน้าได้แม่น
  ห้าลำในนั้นกำลังหลุดพ้นระบบสุริยะไปตลอด ส่วนกล้องเจมส์ เว็บบ์ คำนวณจากจุดสมดุล L2 ของ
  ระบบดวงอาทิตย์–โลกโดยตรง อีกสามลำ คือ ลูซี ไซคี และยูโรปาคลิปเปอร์ ยังจุดเครื่องและยังต้องเหวี่ยงตัว
  กับดาวเคราะห์ วิถีจึงตรงเฉพาะช่วงใกล้วันที่วัดมา แผงข้อมูลของสามลำนี้บอกไว้ชัด</p>
  <p>ทุกลำยกเว้นลูซีกับไซคีใช้โมเดลสามมิติที่ NASA เผยแพร่ สองลำนั้นปั้นด้วยรูปทรงพื้นฐานในโค้ด
  ทุกลำสร้างด้วยสเกล 3 มิติตามจริงเมื่อซูมเข้าไปประชิด และเมื่อมองจากไกลจะมีป้ายชื่อพร้อมสัญลักษณ์มาร์กเกอร์บอกตำแหน่งอย่างชัดเจน</p>

  <h4>ดาวเทียมรอบโลก</h4>
  <p>35 ดวงในสี่กลุ่ม — สถานีอวกาศ (ISS เทียนกง) กล้องโทรทรรศน์อวกาศ (ฮับเบิล จันทรา แฟร์มี)
  ดาวเทียมสำรวจโลกของ NASA และพันธมิตร และดาวเทียมของไทย (ธีออส 1–2 ไทยคม 4, 6, 7, 8)
  ตำแหน่งคำนวณในเบราว์เซอร์ด้วยแบบจำลอง SGP4 (ไลบรารี satellite.js) จากข้อมูลวงโคจร TLE ล่าสุดของ CelesTrak
  ซึ่งเว็บนี้ถามผ่านเซิร์ฟเวอร์ของตัวเอง (ถามไม่ได้จะใช้ชุดที่ฝังไว้ในหน้าเว็บ) แล้วหมุนเข้ากรอบเดียวกับการหมุนของโลกในฉาก
  ดาวเทียมจึงลอยอยู่เหนือจุดที่ถูกต้องบนผิวโลก — เทียบกับ satellite.js เองคลาดไม่ถึง 0.1 กิโลเมตร</p>
  <p>TLE แม่นระดับไม่กี่กิโลเมตรช่วงใกล้วันที่ของข้อมูล แล้วคลาดมากขึ้นวันละหลายกิโลเมตรสำหรับวงโคจรต่ำ
  (แรงต้านอากาศเปลี่ยนตามกิจกรรมของดวงอาทิตย์ และสถานีอวกาศจุดเครื่องยกวงโคจรเป็นระยะ)
  ไล่เวลาห่างจากข้อมูลเกิน 3 วันจึงขึ้นว่า “โดยประมาณ” และเกิน 30 วัน (วงโคจรค้างฟ้า 365 วัน) จะไม่วาดเลย
  ดาวเทียมที่ยังไม่ได้ปล่อย ณ เวลาที่เลือกก็ไม่วาด ท่าของตัวดาวเทียมเป็นท่ามาตรฐานของภารกิจแต่ละแบบ
  (หันเครื่องมือลงโลก หรือหันแผงโซลาร์เข้าดวงอาทิตย์) ไม่ใช่ท่าจริงรายวินาที</p>
  <p>ฝูงสตาร์ลิงก์กว่าหมื่นดวงวาดเป็นจุด คำนวณด้วยสูตรย่อของ SGP4 ที่เขียนขึ้นเองเพื่อให้ทันทุกเฟรม
  ตรวจกับ SGP4 เต็มครบทุกดวงแล้ว คลาดกลาง ๆ 10–13 กิโลเมตร (99% ไม่เกิน 28 กิโลเมตร) ภายใน ±14 วันจากวันที่ของข้อมูล
  จุดสว่างเมื่อโดนแดดและหรี่เมื่ออยู่ในเงาโลก</p>
  <p>ดวงที่ NASA เผยแพร่โมเดลสามมิติไว้ใช้ไฟล์จากหน้า 3D Resources ของ NASA เหมือนยานอวกาศ
  (ไทยคม 4 กับ 7 สร้างบนแพลตฟอร์ม SSL-1300 จึงใช้โมเดลแพลตฟอร์มนั้น เห็นหน้าตาโดยรวม ไม่ใช่รายละเอียดของแต่ละดวง)
  ดวงที่ไม่มีโมเดลให้ปั้นด้วยรูปทรงพื้นฐานในโค้ดตามสัดส่วนคร่าว ๆ ของของจริง ทุกดวงแสดงตามขนาดจริงเมื่อซูมเข้าไป</p>

  <h4>สัญญาณจากยานถึงโลก และเรื่องเล่า “1 วันแสง”</h4>
  <p>แผงข้อมูลของยานทุกลำมีปุ่ม “ส่งสัญญาณถึงโลก” กดแล้วนาฬิกาของแผนที่จะหยุด แถบคลื่นวิทยุยาวสี่ชั่วโมงแสง
  (ยานที่อยู่ใกล้ใช้แถบสั้นลงตามส่วน) วิ่งออกจากตัวยานไปยังจานรับของเครือข่ายห้วงอวกาศลึก (DSN) แห่งที่เห็นยานสูงที่สุดในตอนนั้น
  ระหว่างโกลด์สโตน มาดริด และแคนเบอร์รา ระยะทางคิดจากตำแหน่งจริง ณ เวลาที่แสดงอยู่ และเร่งความเร็วได้ตั้งแต่ 1 ถึง 10,000 เท่า</p>
  <p>เรื่องเล่า “วอยเอเจอร์ 1 ห่างโลก 1 วันแสง” ในแท็บเครื่องมือ ได้แนวคิดจากเรื่องเล่าชุดหนึ่งของ NASA Eyes แต่เขียนขึ้นใหม่ทั้งหมด
  ณ เวลาของเรื่อง (18 พ.ย. 2569 เวลา 17:16:07 น. ตามเวลาไทย) ระยะจากยานถึงใจกลางโลกในแผนที่นี้ต่างจากหนึ่งวันแสงพอดีราว 8,700 กม.
  หรือ 0.03 วินาทีแสง ส่วนเปลือกเฮลิโอสเฟียร์ (เปิด–ปิดได้ในแท็บมุมมอง) เป็นแบบจำลองโดยประมาณ ปรับรูปทรงให้ผ่านทั้งสี่จุด
  ที่วอยเอเจอร์ทั้งสองลำข้ามแนวกระแทกปลายและเฮลิโอพอสจริง</p>

  <h4>เงาบนดาวและอุปราคาจากอวกาศ</h4>
  <p>คำนวณในเชเดอร์ทุกเฟรม ได้แก่ เงาวงแหวนที่พาดบนตัวดาวเสาร์ เงาดาวเสาร์ที่ทาบลงบนวงแหวน และเงาดวงจันทร์
  ที่ทาบลงบนดาวแม่ โดยเงามัวบานออกตามขนาดจริงของดวงอาทิตย์เมื่อมองจากดาวดวงนั้น
  ลองไล่เวลาไปวันที่ 2 ส.ค. 2570 ราว 17:07 น. แล้วมองโลก จะเห็นเงาของสุริยุปราคาเต็มดวงพาดผ่าน</p>

  <h4>กลุ่มดาวเมื่อมองจากข้างนอก</h4>
  <p>เส้นกลุ่มดาวลากถึงตำแหน่งสามมิติของดาวจริง บินออกไปหลายสิบถึงหลายร้อยปีแสงแล้วหันกลับมา
  จะเห็นเส้นพุ่งกระจายรอบดวงอาทิตย์ เพราะดาวในกลุ่มเดียวกันอยู่ห่างเราต่างกันมาก
  รูปที่เราคุ้นเคยเป็นแค่มุมมองจากตรงที่เรายืนเท่านั้น</p>

  <h4>กาแล็กซีและขอบเอกภพ</h4>
  <p>วัตถุมีชื่อ 218 แห่ง — กาแล็กซี 191 แห่ง กระจุกกาแล็กซี 19 แห่ง และมหากระจุก กำแพง ช่องว่าง 8 แห่ง —
  วางตามระยะที่วัดจริงจาก SIMBAD (ดาวแคระในกลุ่มท้องถิ่นใช้ระยะจาก McConnachie 2012 และงานที่ค้นพบ)
  จานของกาแล็กซีกังหันเอียงตามที่เห็นบนท้องฟ้า วัตถุไกลมากบอกระยะโคมูฟวิง เวลาที่แสงเดินทาง
  และอายุเอกภพตอนแสงออกเดินทาง (ค่าจักรวาลวิทยา Planck 2018)
  มหากระจุก กำแพง และช่องว่างไม่มีขอบชัด จึงวาดเป็นเส้นประบอกขอบเขตโดยประมาณ โผล่เมื่อซูมออกกว้างพอ
  และสว่างขึ้นเมื่อกดเลือก</p>
  <p>แผนที่กาแล็กซีจริงมีสามชุด (ปุ่ม “แผนที่กาแล็กซีจริง” เปิดปิดพร้อมกัน):
  กาแล็กซีใกล้ 685 แห่งที่วัดระยะจริงจาก Updated Nearby Galaxy Catalog (Karachentsev และคณะ 2013) ถึงราว 36 ล้านปีแสง
  · 43,439 แห่งทั่วท้องฟ้าจาก 2MASS Redshift Survey (โหลดเมื่อซูมออกเกินแปดล้านปีแสง)
  · และ 425,574 แห่งจาก SDSS (ฟ้าซีกเหนือ ใช้ครึ่งหนึ่งของตัวอย่างหลัก) กับ 6dF Galaxy Survey (ฟ้าซีกใต้)
  ไกลถึงราว 2,700 ล้านปีแสง (โหลดเมื่อซูมออกเกินหกสิบล้านปีแสง ไฟล์ราว 4 MB)
  ระยะของสองชุดหลังคำนวณจากเรดชิฟต์ บางทิศจึงหนาแน่นกว่าทิศอื่นตามพื้นที่ที่แต่ละการสำรวจครอบคลุม
  สีของชุด SDSS/6dF มาจากสีจริงของกาแล็กซี (ส้ม = ดาวแก่ ฟ้า = ยังสร้างดาว) ไม่ใช่รูปร่างที่วัด
  และที่ขอบเอกภพที่สังเกตได้ (รัศมี 46,500 ล้านปีแสง) คือรังสีไมโครเวฟพื้นหลังจากข้อมูล WMAP 9 ปี
  แสงเก่าที่สุด ซึ่งออกเดินทางเมื่อราว 13,800 ล้านปีก่อน ตอนเอกภพอายุราว 380,000 ปี</p>

  <h4>สสารระหว่างดาวและสสารมืด</h4>
  <p>ในทางช้างเผือกมีแนวฝุ่นที่กินแสงดาวข้างหลังจนออกแดง และก้อนก๊าซไฮโดรเจนสีชมพูที่ดาวเกิดใหม่กระตุ้นให้เรืองแสง
  รอบกาแล็กซีคือฮาโลสสารมืดรัศมีราว 650,000 ปีแสง ซึ่งมีมวลราวเก้าในสิบของทั้งกาแล็กซี
  (สีม่วงเป็นสีสมมุติ ของจริงมองไม่เห็น) กดป้ายในฉากกาแล็กซีเพื่อดูสัดส่วนมวลและกราฟความเร็วการหมุน
  ซึ่งเป็นหลักฐานว่าสสารมืดมีอยู่จริง</p>

  <p>ถอยออกไปพ้นสิบล้านปีแสง ชั้นสสารมืดจะกลายเป็นใยเอกภพ: เส้นใย แผ่น และโพรงว่างสีเทาขาว
  ที่คำนวณจากตำแหน่งจริงของกาแล็กซี 43,439 แห่งใน 2MASS Redshift Survey — โปะลงกริดสามมิติ
  ถ่วงน้ำหนักด้วยความสว่างย่านอินฟราเรดใกล้ซึ่งแปรตามมวลดาว เกลี่ยให้เรียบในช่วง 10 ล้านปีแสง
  แล้วปรับตามจำนวนกาแล็กซีที่การสำรวจยังมองเห็นได้ในแต่ละระยะ จากนั้นโรยอนุภาคสามแสนจุดตามความหนาแน่นที่ได้
  ช่องว่างบาง ๆ ที่พาดผ่านคือแนวระนาบทางช้างเผือก ซึ่งฝุ่นของกาแล็กซีเราเองบังจนสำรวจไม่ทะลุ
  และเกินสามร้อยล้านปีแสงข้อมูลเริ่มบางจึงค่อย ๆ จางทิ้ง สสารมืดของจริงไม่เปล่งแสงและไม่บังแสง
  ภาพนี้จึงเป็นการวาดความหนาแน่นที่อนุมานจากกาแล็กซี ไม่ใช่สิ่งที่กล้องถ่ายเห็น</p>

  <h4>หลุมดำและซากซูเปอร์โนวา</h4>
  <p>บินไปดูหลุมดำได้ 7 แห่ง ตั้งแต่ M87* กับ Sgr A* ที่กล้อง EHT ถ่ายภาพได้ ไปจนถึงหลุมดำเงียบที่ใกล้โลกที่สุดอย่าง Gaia BH1
  ภาพหลุมดำวาดในเชเดอร์ตามหลักฟิสิกส์ (เงา วงแหวนโฟตอน และจานก๊าซที่ถูกแรงโน้มถ่วงดัดแสง) ขนาดตามมวลจริง
  แต่เป็นภาพเชิงคุณภาพ ไม่ใช่ภาพถ่าย ส่วนเนบิวลาปูกับวงแหวนซูเปอร์โนวา 1987A ใช้โมเดลสามมิติจาก NASA ตามขนาดจริง
  ระหว่างบินข้ามหลายพันปีแสง กล้องจะถอยออกให้เห็นทางทั้งหมดก่อน แล้วค่อยพุ่งเข้าหาเป้า</p>

  <h4>การควบคุม</h4>
  <ul>
    <li>ลากเมาส์ = หมุนกล้อง · ล้อเลื่อน = ซูม · คลิกชื่อวัตถุ = เปลี่ยนเป้าหมาย</li>
    <li><code>เว้นวรรค</code> เล่น/หยุด · <code>←</code> <code>→</code> ปรับอัตราเร็วเวลา ·
        <code>F</code> ค้นหา · <code>N</code> กลับมาเวลาปัจจุบัน</li>
    <li><code>L</code> คัดลอกลิงก์ของมุมมองนี้ · <code>P</code> บันทึกภาพ PNG ·
        <code>T</code> ร่องรอยการเคลื่อนที่</li>
  </ul>`,
  en:`<h4>What this is</h4>
  <p>A 3-D model of the solar system that computes the positions of the Sun, all eight planets, Pluto and
  fourteen moons from Keplerian orbital elements for any date you pick. Everything is calculated live in the
  browser; no data is fetched from any server.</p>
  <p>Zoom runs continuously from a planet’s surface out past the Kuiper belt and Oort cloud to the whole
  Milky Way. Beyond about five light years the sky as seen from home fades out and the galaxy takes over,
  with the Sun sitting 26,000 light years from the centre, where it really is.</p>

  <h4>On copyright — why this set is safe to ship</h4>
  <ul>
    <li><b>No outside photographs at all.</b> Every planet surface, the rings, the Sun, the background
        stars, the galaxies and the black holes are drawn in code when the page loads. No one’s photograph is
        involved: Earth’s continents come from Natural Earth coastlines (public-domain map data), and the cosmic
        microwave background map was drawn here from NASA’s raw WMAP data.</li>
    <li><b>The Milky Way is generated too.</b> Its arms come from a logarithmic spiral formula, not from a
        photograph or painting of the galaxy — the exact asset most astronomy apps have to borrow.</li>
    <li><b>No copied code.</b> Written from scratch, using only <code>three.js</code> and <code>satellite.js</code> (satellite orbits;
        both MIT licence) and the IBM Plex typefaces (SIL Open Font License).</li>
    <li><b>Spacecraft models are NASA files.</b> Voyager, Pioneer, New Horizons, Parker Solar Probe, James Webb
        and Europa Clipper use 3-D models from NASA’s 3D Resources page (credit NASA and NASA Visualization
        Technology Applications and Development), compressed and loaded only when you target that craft.
        NASA publishes no models of Lucy or Psyche, so those two are still built from shapes in code.
        The Crab Nebula and SN 1987A ring models, and the Earth-satellite models NASA offers, come from the same NASA page.</li>
    <li><b>Numbers are facts.</b> Orbital elements and physical data are measurements, not creative works.
        All descriptive text here was written fresh. Asteroid and comet numbers come from JPL’s public
        Small-Body Database; stars and galaxies come from CDS SIMBAD and the galaxy maps from the 2MASS
        Redshift Survey, the Updated Nearby Galaxy Catalog, the Sloan Digital Sky Survey and the 6dF Galaxy Survey
        (via CDS VizieR and SDSS SkyServer) — all copied into files once rather than fetched when the page opens,
        except the satellite orbit data (TLEs), which the site’s own server fetches from CelesTrak so positions stay
        current (falling back to a copy bundled with the page).</li>
    <li><b>No agency marks.</b> No space-agency logo, name or insignia appears — those are protected as
        trademarks quite separately from copyright.</li>
  </ul>

  <h4>Accuracy</h4>
  <p>Built on the standard J2000 approximate elements, good to arc-minutes between 1800 and 2050 — fine for
  teaching and presentation, not for flying a spacecraft. Moons of other planets use simplified ellipses in
  their parent’s equatorial plane. Body sizes are always true to scale unless “Enlarged” is switched on.</p>
  <p>Earth’s Moon follows Meeus’s abridged ELP-2000/82 theory (120 terms), rotated back to J2000 and
  corrected for ΔT. Against JPL Horizons it is within 3–8 km, so eclipse shadows land in the right place:
  the gamma values of the 2026–2028 total solar eclipses are within 0.002 of NASA’s.</p>

  <h4>Beyond the solar system</h4>
  <p>The scale ladder now has ten rungs, from a planet’s surface out to the edge of the observable
  universe. Along the way: 1,356 real stars, 86 constellation figures, labels for the Milky Way’s spiral
  arms and our place in them, 218 named galaxies, clusters and large-scale structures, maps of 469,698 real galaxies, 7 black holes,
  2 supernova remnants and 646 exoplanets in 299 systems,
  each with a chart placing it beside our own solar system.</p>

  <h4>The stars around you are real</h4>
  <p>Every star within 32.6 light-years, every bright star in the sky and the stars that draw the
  constellation figures — 1,356 in all — placed at true
  three-dimensional positions from the CDS SIMBAD database. Brightness is computed from the distance to
  the camera, so stars dim and brighten as you move, and flying a few light-years out visibly distorts the
  constellations because nearby stars shift faster than distant ones. Click any star for its data.</p>

  <h4>The “Sky” tab</h4>
  <p>Pick a place on Earth and see which bodies are above the horizon at the displayed time, how high
  and in which direction, along with sunrise, sunset, moonrise, moonset and a calendar of the next
  400 days of sky events. All of it is scanned from the positions in this atlas rather than read from a
  published table. Eclipses are decided from that night’s real disc sizes and shadow cone (lunar eclipses
  count only when the Moon touches the umbra). The time shown is the moment of new or full moon, within about
  ten minutes of greatest eclipse, and the type of each eclipse is not identified yet.</p>

  <h4>Spacecraft in this atlas</h4>
  <p>Ten craft. Seven have finished with their engines and coast on gravity alone, so their paths can be
  computed far ahead; five of those are leaving the solar system for good, and the James Webb telescope is
  placed from the Sun–Earth L2 point directly. Lucy, Psyche and Europa Clipper are still under thrust with
  gravity assists ahead, so their paths are right only near the date they were measured — their info
  panels say so.</p>
  <p>Every craft except Lucy and Psyche uses NASA’s published 3-D model; those two are built from basic
  shapes in code. Every craft is built to true 3-D scale as you close in, with clear label markers indicating their positions from afar.</p>

  <h4>Satellites around Earth</h4>
  <p>35 satellites in four groups — space stations (ISS, Tiangong), space telescopes (Hubble, Chandra, Fermi),
  Earth-observing satellites from NASA and its partners, and Thai satellites (THEOS-1 and -2, Thaicom 4, 6, 7
  and 8). Positions are computed in the browser with the SGP4 model (the satellite.js library) from CelesTrak’s
  latest TLE orbit data, which the site fetches through its own server (falling back to a copy bundled with the
  page), then rotated into the same frame that spins Earth in the scene — so each satellite floats over the right
  spot on the ground, within 0.1 km of satellite.js’s own answer.</p>
  <p>A TLE is good to a few kilometres near its date and drifts by several kilometres a day in low orbit (air drag
  changes with solar activity, and stations re-boost now and then). More than 3 days from the data a satellite is
  marked “approximate”; beyond 30 days (365 for geostationary orbits) it is not drawn at all, and neither is a
  satellite before its launch date. Each satellite is shown in its mission’s standard attitude (instruments toward
  Earth, or solar panels toward the Sun), not its exact second-by-second attitude.</p>
  <p>The Starlink swarm — more than ten thousand satellites — is drawn as dots using a trimmed-down SGP4 written
  for this atlas so it keeps up every frame. Checked against full SGP4 for every satellite: a typical error of
  10–13 km, and 99% within 28 km, over ±14 days from the data date. Dots are bright in sunlight and dim in
  Earth’s shadow.</p>
  <p>Satellites with a published NASA 3-D model use the file from NASA’s 3D Resources page, as the spacecraft do
  (Thaicom 4 and 7 are built on the SSL-1300 platform, so they use that platform model — the general look, not
  each satellite’s details). The rest are built from basic shapes in code to rough real proportions. All are
  shown at true size as you zoom in.</p>

  <h4>Signals to Earth, and the “one light-day” story</h4>
  <p>Every spacecraft’s Info panel has a “Signal to Earth” button. It pauses the atlas clock and sends a
  four-light-hour band of radio (proportionally shorter for nearby craft) from the craft to whichever Deep Space
  Network dish sees it highest at that moment: Goldstone, Madrid or Canberra. The distance is the true one at the
  displayed time, and the signal runs at anything from 1× to 10,000×.</p>
  <p>The story “Voyager 1: One Light-Day from Earth” in the Toolbox tab was inspired by a NASA Eyes story but is
  written from scratch. At its moment (18 Nov 2026, 10:16:07 UTC) the atlas puts Voyager 1 within about 8,700 km,
  or 0.03 light-seconds, of exactly one light-day from Earth’s centre. The heliosphere shells (toggle in the View tab)
  are an approximate model, shaped to pass through all four points where the two Voyagers actually crossed the
  termination shock and the heliopause.</p>

  <h4>Shadows and eclipses from space</h4>
  <p>Computed in the shader every frame: the rings’ shadow across Saturn, Saturn’s shadow on its rings, and
  moons’ shadows on their planets, with the penumbra widening to match the Sun’s true size as seen from that
  planet. Set the date to 2 August 2027 around 10:07 UTC and look at Earth to watch a total eclipse cross it.</p>

  <h4>Constellations from outside</h4>
  <p>Constellation lines run to the true 3-D positions of their stars. Fly tens or hundreds of light-years
  out and look back, and the lines burst outward around the Sun, because stars in one constellation lie at
  very different distances — the familiar figures are only the view from where we stand.</p>

  <h4>Galaxies and the edge of the universe</h4>
  <p>218 named objects — 191 galaxies, 19 galaxy clusters and 8 superclusters, walls and voids — sit at distances
  measured in SIMBAD (Local Group dwarfs use McConnachie 2012 and their discovery papers), with spiral discs tilted
  the way we see them on the sky. The most distant ones show comoving distance, light-travel time and the age of
  the universe when the light set out (Planck 2018 cosmology). Superclusters, walls and voids have no sharp edges,
  so they are drawn as dashed outlines of their approximate extent; they appear once you zoom out far enough and
  brighten when selected.</p>
  <p>There are three real galaxy maps (the “Real galaxy maps” switch controls all of them): 685 nearby galaxies with
  measured distances from the Updated Nearby Galaxy Catalog (Karachentsev et al. 2013), out to about 36 million
  light-years · 43,439 galaxies across the whole sky from the 2MASS Redshift Survey (loaded past eight million
  light-years) · and 425,574 galaxies from SDSS (northern sky, half of its main sample) and the 6dF Galaxy Survey
  (southern sky), reaching about 2.7 billion light-years (loaded past sixty million light-years, about 4 MB).
  The last two use redshift distances, so some directions look denser simply because of where each survey looked.
  SDSS/6dF colours come from each galaxy's real colour (orange = old stars, blue = still forming stars), not from
  a measured shape. At the edge of the observable universe
  (46.5 billion light-years) lies the cosmic microwave background from nine years of WMAP data — the oldest light,
  which set out about 13.8 billion years ago, when the universe was some 380,000 years old.</p>

  <h4>Interstellar matter and dark matter</h4>
  <p>The Milky Way carries dust lanes that dim and redden the starlight behind them, and pink clouds of
  hydrogen lit up by newborn stars. Around it lies a dark-matter halo some 650,000 light-years in radius,
  holding about nine tenths of the galaxy’s mass (the purple is only a stand-in colour; the real thing is
  invisible). Click a label in the galaxy view for the mass breakdown and the rotation curve — the evidence
  that dark matter is there.</p>

  <p>Zoom out past ten million light-years and the dark-matter layer becomes the cosmic web: grey filaments,
  sheets and voids computed from the real positions of 43,439 galaxies in the 2MASS Redshift Survey — binned
  onto a 3-D grid, weighted by near-infrared luminosity as a proxy for stellar mass, smoothed over ten million
  light-years and corrected for how many galaxies the survey can still see at each distance, then sprinkled
  with 300,000 particles following that density. The thin empty lane cutting through it is the plane of the
  Milky Way, where our own dust blocks the survey; past 300 million light-years the data thins out and the web
  fades away. Real dark matter neither emits nor blocks light — this is a density map inferred from galaxies,
  not something a camera could see.</p>

  <h4>Black holes and supernova remnants</h4>
  <p>Fly to seven black holes, from M87* and Sgr A*, imaged by the Event Horizon Telescope, to Gaia BH1, the
  nearest known quiet one. They are drawn in a shader from the physics — shadow, photon ring and a gas disc
  bent by gravity — at their true sizes, but as a qualitative picture rather than a photograph. The Crab
  Nebula and the SN 1987A ring use NASA 3-D models at real scale. On a trip of thousands of light-years the
  camera first pulls back to show the whole route, then dives in to the target.</p>

  <h4>Controls</h4>
  <ul>
    <li>Drag to orbit · scroll to zoom · click a label to retarget</li>
    <li><code>Space</code> play/pause · <code>←</code> <code>→</code> time rate ·
        <code>F</code> search · <code>N</code> back to now</li>
    <li><code>L</code> copy a link to this view · <code>P</code> save a PNG ·
        <code>T</code> motion trails</li>
  </ul>`
};
