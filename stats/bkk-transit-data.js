/**
 * bkk-transit-data.js
 * โครงข่ายระบบขนส่งมวลชนทางราง 10 สาย กรุงเทพฯ และปริมณฑล
 * รวมเส้นทาง LineString และพิกัดสถานีพร้อมรหัสสถานี (Station Code)
 *
 * พิกัดสถานี: © OpenStreetMap contributors (ODbL) ข้อมูล 18 ก.ย. 2569 จับคู่ทีละสายด้วยรหัสสถานี
 * สถานีชื่อเดียวกันของคนละสายจึงมีพิกัดของตัวเอง เช่น ศูนย์ราชการนนทบุรี PP11 กับ PK01 ห่างกันราว 550 ม.
 */
(function(root) {
  "use strict";

  var LINES = [
    {
      id: "bts-sukhumvit",
      name: "BTS สายสุขุมวิท",
      nameEn: "BTS Sukhumvit Line",
      operator: "BTS",
      color: "#62BB46",
      stations: [
        { code: "N24", name: "คูคต", nameEn: "Khu Khot", coords: [100.64652, 13.93237] },
        { code: "N23", name: "แยก คปอ.", nameEn: "Yaek Kor Por Aor", coords: [100.62584, 13.92501] },
        { code: "N22", name: "พิพิธภัณฑ์กองทัพอากาศ", nameEn: "Royal Thai Air Force Museum", coords: [100.62169, 13.91797] },
        { code: "N21", name: "โรงพยาบาลภูมิพลอดุลยเดช", nameEn: "Bhumibol Adulyadej Hospital", coords: [100.6174, 13.91071] },
        { code: "N20", name: "สะพานใหม่", nameEn: "Saphan Mai", coords: [100.60908, 13.89661] },
        { code: "N19", name: "สายหยุด", nameEn: "Sai Yud", coords: [100.60427, 13.88845] },
        { code: "N18", name: "พหลโยธิน 59", nameEn: "Phahon Yothin 59", coords: [100.60073, 13.88245] },
        { code: "N17", name: "วัดพระศรีมหาธาตุ", nameEn: "Wat Phra Sri Mahathat", coords: [100.59673, 13.87528], interchange: ["mrt-pink"] },
        { code: "N16", name: "กรมทหารราบที่ 11", nameEn: "11th Infantry Regiment", coords: [100.59197, 13.86758] },
        { code: "N15", name: "บางบัว", nameEn: "Bang Bua", coords: [100.58518, 13.85605] },
        { code: "N14", name: "กรมป่าไม้", nameEn: "Royal Forest Department", coords: [100.58182, 13.85033] },
        { code: "N13", name: "มหาวิทยาลัยเกษตรศาสตร์", nameEn: "Kasetsart University", coords: [100.57711, 13.84231] },
        { code: "N12", name: "เสนานิคม", nameEn: "Sena Nikhom", coords: [100.57363, 13.83641] },
        { code: "N11", name: "รัชโยธิน", nameEn: "Ratchayothin", coords: [100.56972, 13.82975] },
        { code: "N10", name: "พหลโยธิน 24", nameEn: "Phahon Yothin 24", coords: [100.56643, 13.82412] },
        { code: "N9", name: "ห้าแยกลาดพร้าว", nameEn: "Ha Yaek Lat Phrao", coords: [100.56204, 13.81668], interchange: ["mrt-blue"] },
        { code: "N8", name: "หมอชิต", nameEn: "Mo Chit", coords: [100.55379, 13.8026], interchange: ["mrt-blue"] },
        { code: "N7", name: "สะพานควาย", nameEn: "Saphan Khwai", coords: [100.54971, 13.79382] },
        { code: "N5", name: "อารีย์", nameEn: "Ari", coords: [100.54462, 13.77971] },
        { code: "N4", name: "สนามเป้า", nameEn: "Sanam Pao", coords: [100.54207, 13.77262] },
        { code: "N3", name: "อนุสาวรีย์ชัยสมรภูมิ", nameEn: "Victory Monument", coords: [100.53705, 13.76276] },
        { code: "N2", name: "พญาไท", nameEn: "Phaya Thai", coords: [100.53382, 13.75696], interchange: ["arl"] },
        { code: "N1", name: "ราชเทวี", nameEn: "Ratchathewi", coords: [100.53155, 13.75186] },
        { code: "CEN", name: "สยาม", nameEn: "Siam", coords: [100.53422, 13.74562], interchange: ["bts-silom"] },
        { code: "E1", name: "ชิดลม", nameEn: "Chit Lom", coords: [100.54307, 13.7441] },
        { code: "E2", name: "เพลินจิต", nameEn: "Phloen Chit", coords: [100.54898, 13.74307] },
        { code: "E3", name: "นานา", nameEn: "Nana", coords: [100.55543, 13.74054] },
        { code: "E4", name: "อโศก", nameEn: "Asok", coords: [100.56036, 13.73704], interchange: ["mrt-blue"] },
        { code: "E5", name: "พร้อมพงษ์", nameEn: "Phrom Phong", coords: [100.56971, 13.73043] },
        { code: "E6", name: "ทองหล่อ", nameEn: "Thong Lo", coords: [100.57851, 13.72423] },
        { code: "E7", name: "เอกมัย", nameEn: "Ekkamai", coords: [100.58511, 13.71954] },
        { code: "E8", name: "พระโขนง", nameEn: "Phra Khanong", coords: [100.59124, 13.71517] },
        { code: "E9", name: "อ่อนนุช", nameEn: "On Nut", coords: [100.601, 13.70562] },
        { code: "E10", name: "บางจาก", nameEn: "Bang Chak", coords: [100.60534, 13.69676] },
        { code: "E11", name: "ปุณณวิถี", nameEn: "Punnawithi", coords: [100.609, 13.68928] },
        { code: "E12", name: "อุดมสุข", nameEn: "Udom Suk", coords: [100.60947, 13.67987] },
        { code: "E13", name: "บางนา", nameEn: "Bang Na", coords: [100.60466, 13.66814] },
        { code: "E14", name: "แบริ่ง", nameEn: "Bearing", coords: [100.60181, 13.66118] },
        { code: "E15", name: "สำโรง", nameEn: "Samrong", coords: [100.59579, 13.64649], interchange: ["mrt-yellow"] },
        { code: "E16", name: "ปู่เจ้า", nameEn: "Pu Chao", coords: [100.59201, 13.63728] },
        { code: "E17", name: "ช้างเอราวัณ", nameEn: "Chang Erawan", coords: [100.59016, 13.62159] },
        { code: "E18", name: "โรงเรียนนายเรือ", nameEn: "Royal Thai Naval Academy", coords: [100.59491, 13.60841] },
        { code: "E19", name: "ปากน้ำ", nameEn: "Pak Nam", coords: [100.59709, 13.60212] },
        { code: "E20", name: "ศรีนครินทร์", nameEn: "Srinagarindra", coords: [100.60904, 13.592] },
        { code: "E21", name: "แพรกษา", nameEn: "Phraek Sa", coords: [100.60791, 13.58419] },
        { code: "E22", name: "สายลวด", nameEn: "Sai Luat", coords: [100.60546, 13.57778] },
        { code: "E23", name: "เคหะฯ", nameEn: "Kheha", coords: [100.60769, 13.56769] }
      ]
    },
    {
      id: "bts-silom",
      name: "BTS สายสีลม",
      nameEn: "BTS Silom Line",
      operator: "BTS",
      color: "#006400",
      stations: [
        { code: "W1", name: "สนามกีฬาแห่งชาติ", nameEn: "National Stadium", coords: [100.52909, 13.74651] },
        { code: "CEN", name: "สยาม", nameEn: "Siam", coords: [100.53422, 13.74562], interchange: ["bts-sukhumvit"] },
        { code: "S1", name: "ราชดำริ", nameEn: "Ratchadamri", coords: [100.53945, 13.73947] },
        { code: "S2", name: "ศาลาแดง", nameEn: "Sala Daeng", coords: [100.53434, 13.72857], interchange: ["mrt-blue"] },
        { code: "S3", name: "ช่องนนทรี", nameEn: "Chong Nonsi", coords: [100.52933, 13.7238] },
        { code: "S4", name: "เซนต์หลุยส์", nameEn: "Saint Louis", coords: [100.52669, 13.72082] },
        { code: "S5", name: "สุรศักดิ์", nameEn: "Surasak", coords: [100.52146, 13.71927] },
        { code: "S6", name: "สะพานตากสิน", nameEn: "Saphan Taksin", coords: [100.51422, 13.71881] },
        { code: "S7", name: "กรุงธนบุรี", nameEn: "Krung Thon Buri", coords: [100.50272, 13.72093], interchange: ["bts-gold"] },
        { code: "S8", name: "วงเวียนใหญ่", nameEn: "Wongwian Yai", coords: [100.49516, 13.72108] },
        { code: "S9", name: "โพธิ์นิมิตร", nameEn: "Pho Nimit", coords: [100.48597, 13.71924] },
        { code: "S10", name: "ตลาดพลู", nameEn: "Talat Phlu", coords: [100.47669, 13.71422] },
        { code: "S11", name: "วุฒากาศ", nameEn: "Wutthakat", coords: [100.4689, 13.71302] },
        { code: "S12", name: "บางหว้า", nameEn: "Bang Wa", coords: [100.45779, 13.72079], interchange: ["mrt-blue"] }
      ]
    },
    {
      id: "bts-gold",
      name: "BTS สายสีทอง",
      nameEn: "Gold Line",
      operator: "BTS",
      color: "#BA9006",
      stations: [
        { code: "G1", name: "กรุงธนบุรี", nameEn: "Krung Thon Buri", coords: [100.50371, 13.72111], interchange: ["bts-silom"] },
        { code: "G2", name: "เจริญนคร (ไอคอนสยาม)", nameEn: "Charoen Nakhon (ICONSIAM)", coords: [100.50907, 13.72646] },
        { code: "G3", name: "คลองสาน", nameEn: "Khlong San", coords: [100.50772, 13.73031] }
      ]
    },
    {
      id: "mrt-blue",
      name: "MRT สายสีน้ำเงิน",
      nameEn: "MRT Blue Line",
      operator: "MRT",
      color: "#194F9E",
      stations: [
        { code: "BL01", name: "ท่าพระ", nameEn: "Tha Phra", coords: [100.47404, 13.72965] },
        { code: "BL02", name: "จรัญฯ 13", nameEn: "Charan 13", coords: [100.47071, 13.74017] },
        { code: "BL03", name: "ไฟฉาย", nameEn: "Fai Chai", coords: [100.46932, 13.7558] },
        { code: "BL04", name: "บางขุนนนท์", nameEn: "Bang Khun Non", coords: [100.4733, 13.76333], interchange: ["srt-light-red"] },
        { code: "BL05", name: "บางยี่ขัน", nameEn: "Bang Yi Khan", coords: [100.48526, 13.77738] },
        { code: "BL06", name: "สิรินธร", nameEn: "Sirindhorn", coords: [100.49333, 13.78387] },
        { code: "BL07", name: "บางพลัด", nameEn: "Bang Phlat", coords: [100.50489, 13.79241] },
        { code: "BL08", name: "บางอ้อ", nameEn: "Bang O", coords: [100.50979, 13.79898] },
        { code: "BL09", name: "บางโพ", nameEn: "Bang Pho", coords: [100.52101, 13.8064] },
        { code: "BL10", name: "เตาปูน", nameEn: "Tao Poon", coords: [100.53078, 13.80616], interchange: ["mrt-purple"] },
        { code: "BL11", name: "บางซื่อ", nameEn: "Bang Sue", coords: [100.54105, 13.80239], interchange: ["srt-dark-red","srt-light-red"] },
        { code: "BL12", name: "กำแพงเพชร", nameEn: "Kamphaeng Phet", coords: [100.54788, 13.79795] },
        { code: "BL13", name: "สวนจตุจักร", nameEn: "Chatuchak Park", coords: [100.55328, 13.80296], interchange: ["bts-sukhumvit"] },
        { code: "BL14", name: "พหลโยธิน", nameEn: "Phahon Yothin", coords: [100.56146, 13.81288], interchange: ["bts-sukhumvit"] },
        { code: "BL15", name: "ลาดพร้าว", nameEn: "Lat Phrao", coords: [100.57287, 13.8065], interchange: ["mrt-yellow"] },
        { code: "BL16", name: "รัชดาภิเษก", nameEn: "Ratchadaphisek", coords: [100.57455, 13.79897] },
        { code: "BL17", name: "สุทธิสาร", nameEn: "Sutthisan", coords: [100.57408, 13.78949] },
        { code: "BL18", name: "ห้วยขวาง", nameEn: "Huai Khwang", coords: [100.57357, 13.77869] },
        { code: "BL19", name: "ศูนย์วัฒนธรรมแห่งประเทศไทย", nameEn: "Thailand Cultural Centre", coords: [100.57012, 13.76616] },
        { code: "BL20", name: "พระราม 9", nameEn: "Phra Ram 9", coords: [100.56528, 13.75782] },
        { code: "BL21", name: "เพชรบุรี", nameEn: "Phetchaburi", coords: [100.56342, 13.74919], interchange: ["arl"] },
        { code: "BL22", name: "สุขุมวิท", nameEn: "Sukhumvit", coords: [100.56134, 13.73739], interchange: ["bts-sukhumvit"] },
        { code: "BL23", name: "ศูนย์การประชุมแห่งชาติสิริกิติ์", nameEn: "Queen Sirikit National Convention Centre", coords: [100.55991, 13.72267] },
        { code: "BL24", name: "คลองเตย", nameEn: "Khlong Toei", coords: [100.55437, 13.72213] },
        { code: "BL25", name: "ลุมพินี", nameEn: "Lumphini", coords: [100.54572, 13.72561] },
        { code: "BL26", name: "สีลม", nameEn: "Si Lom", coords: [100.53707, 13.7292], interchange: ["bts-silom"] },
        { code: "BL27", name: "สามย่าน", nameEn: "Sam Yan", coords: [100.53012, 13.73206] },
        { code: "BL28", name: "หัวลำโพง", nameEn: "Hua Lamphong", coords: [100.51713, 13.73757] },
        { code: "BL29", name: "วัดมังกร", nameEn: "Wat Mangkon", coords: [100.50991, 13.74221] },
        { code: "BL30", name: "สามยอด", nameEn: "Sam Yot", coords: [100.5023, 13.747] },
        { code: "BL31", name: "สนามไชย", nameEn: "Sanam Chai", coords: [100.49462, 13.74433] },
        { code: "BL32", name: "อิสรภาพ", nameEn: "Itsaraphap", coords: [100.4857, 13.73836] },
        { code: "BL01B", name: "ท่าพระ (ชานชาลาล่าง)", nameEn: "Tha Phra (Lower)", coords: [100.47404, 13.72965] },
        { code: "BL33", name: "บางไผ่", nameEn: "Bang Phai", coords: [100.46508, 13.72462] },
        { code: "BL34", name: "บางหว้า", nameEn: "Bang Wa", coords: [100.45702, 13.72027], interchange: ["bts-silom"] },
        { code: "BL35", name: "เพชรเกษม 48", nameEn: "Phetkasem 48", coords: [100.44545, 13.71556] },
        { code: "BL36", name: "ภาษีเจริญ", nameEn: "Phasi Charoen", coords: [100.43433, 13.71291] },
        { code: "BL37", name: "บางแค", nameEn: "Bang Khae", coords: [100.42234, 13.71194] },
        { code: "BL38", name: "หลักสอง", nameEn: "Lak Song", coords: [100.40948, 13.71088] }
      ]
    },
    {
      id: "mrt-purple",
      name: "MRT สายสีม่วง",
      nameEn: "MRT Purple Line",
      operator: "MRT",
      color: "#7A2582",
      stations: [
        { code: "PP01", name: "คลองบางไผ่", nameEn: "Khlong Bang Phai", coords: [100.40822, 13.89243] },
        { code: "PP02", name: "ตลาดบางใหญ่", nameEn: "Talat Bang Yai", coords: [100.40929, 13.88101] },
        { code: "PP03", name: "สามแยกบางใหญ่", nameEn: "Sam Yaek Bang Yai", coords: [100.41936, 13.87467] },
        { code: "PP04", name: "บางพลู", nameEn: "Bang Phlu", coords: [100.4338, 13.87577] },
        { code: "PP05", name: "บางรักใหญ่", nameEn: "Bang Rak Yai", coords: [100.44494, 13.87661] },
        { code: "PP06", name: "บางรักน้อยท่าอิฐ", nameEn: "Bang Rak Noi Tha It", coords: [100.45597, 13.87481] },
        { code: "PP07", name: "ไทรม้า", nameEn: "Sai Ma", coords: [100.46669, 13.87051] },
        { code: "PP08", name: "สะพานพระนั่งเกล้า", nameEn: "Phra Nang Klao Bridge", coords: [100.48013, 13.87029] },
        { code: "PP09", name: "แยกนนทบุรี 1", nameEn: "Yaek Nonthaburi 1", coords: [100.49408, 13.86596] },
        { code: "PP10", name: "บางกระสอ", nameEn: "Bang Krasor", coords: [100.50465, 13.86165] },
        { code: "PP11", name: "ศูนย์ราชการนนทบุรี", nameEn: "Nonthaburi Civic Center", coords: [100.51307, 13.86017], interchange: ["mrt-pink"] },
        { code: "PP12", name: "กระทรวงสาธารณสุข", nameEn: "Ministry of Public Health", coords: [100.51472, 13.84853] },
        { code: "PP13", name: "แยกติวานนท์", nameEn: "Yaek Tiwanon", coords: [100.51497, 13.83953] },
        { code: "PP14", name: "วงศ์สว่าง", nameEn: "Wong Sawang", coords: [100.5265, 13.82986] },
        { code: "PP15", name: "บางซ่อน", nameEn: "Bang Son", coords: [100.53246, 13.82008], interchange: ["srt-light-red"] },
        { code: "PP16", name: "เตาปูน", nameEn: "Tao Poon", coords: [100.53078, 13.80616], interchange: ["mrt-blue"] }
      ]
    },
    {
      id: "mrt-yellow",
      name: "MRT สายสีเหลือง",
      nameEn: "MRT Yellow Line",
      operator: "MRT",
      color: "#F7B928",
      stations: [
        { code: "YL01", name: "ลาดพร้าว", nameEn: "Lat Phrao", coords: [100.57478, 13.80698], interchange: ["mrt-blue"] },
        { code: "YL02", name: "ภาวนา", nameEn: "Phawana", coords: [100.5842, 13.80016] },
        { code: "YL03", name: "โชคชัย 4", nameEn: "Chok Chai 4", coords: [100.59443, 13.79443] },
        { code: "YL04", name: "ลาดพร้าว 71", nameEn: "Lat Phrao 71", coords: [100.60757, 13.78709] },
        { code: "YL05", name: "ลาดพร้าว 83", nameEn: "Lat Phrao 83", coords: [100.61366, 13.7837] },
        { code: "YL06", name: "มหาดไทย", nameEn: "Mahat Thai", coords: [100.62316, 13.77837] },
        { code: "YL07", name: "ลาดพร้าว 101", nameEn: "Lat Phrao 101", coords: [100.62984, 13.77463] },
        { code: "YL08", name: "บางกะปิ", nameEn: "Bang Kapi", coords: [100.63977, 13.76908] },
        { code: "YL09", name: "แยกลำสาลี", nameEn: "Yaek Lam Sali", coords: [100.64557, 13.76182] },
        { code: "YL10", name: "ศรีกรีฑา", nameEn: "Si Kritha", coords: [100.64479, 13.75041] },
        { code: "YL11", name: "หัวหมาก", nameEn: "Hua Mak", coords: [100.64114, 13.73615], interchange: ["arl"] },
        { code: "YL12", name: "กลันตัน", nameEn: "Kalantan", coords: [100.64178, 13.72527] },
        { code: "YL13", name: "ศรีนุช", nameEn: "Si Nut", coords: [100.6442, 13.7111] },
        { code: "YL14", name: "ศรีนครินทร์ 38", nameEn: "Srinagarindra 38", coords: [100.64647, 13.70112] },
        { code: "YL15", name: "สวนหลวง ร.9", nameEn: "Suan Luang Rama IX", coords: [100.6471, 13.69086] },
        { code: "YL16", name: "ศรีอุดม", nameEn: "Si Udom", coords: [100.64617, 13.67664] },
        { code: "YL17", name: "ศรีเอี่ยม", nameEn: "Si Iam", coords: [100.64507, 13.66769] },
        { code: "YL18", name: "ศรีลาซาล", nameEn: "Si La Salle", coords: [100.64216, 13.65497] },
        { code: "YL19", name: "ศรีแบริ่ง", nameEn: "Si Bearing", coords: [100.63627, 13.64349] },
        { code: "YL20", name: "ศรีด่าน", nameEn: "Si Dan", coords: [100.63011, 13.6331] },
        { code: "YL21", name: "ศรีเทพา", nameEn: "Si Thepha", coords: [100.62269, 13.62984] },
        { code: "YL22", name: "ทิพวัล", nameEn: "Thipphawan", coords: [100.6099, 13.63673] },
        { code: "YL23", name: "สำโรง", nameEn: "Samrong", coords: [100.5966, 13.64502], interchange: ["bts-sukhumvit"] }
      ]
    },
    {
      id: "mrt-pink",
      name: "MRT สายสีชมพู",
      nameEn: "MRT Pink Line",
      operator: "MRT",
      color: "#EA68A2",
      stations: [
        { code: "PK01", name: "ศูนย์ราชการนนทบุรี", nameEn: "Nonthaburi Civic Center", coords: [100.51812, 13.85972], interchange: ["mrt-purple"] },
        { code: "PK02", name: "แคราย", nameEn: "Khae Rai", coords: [100.52065, 13.86266] },
        { code: "PK03", name: "สนามบินน้ำ", nameEn: "Sanambin Nam", coords: [100.51632, 13.87414] },
        { code: "PK04", name: "สามัคคี", nameEn: "Samakkhi", coords: [100.51057, 13.88928] },
        { code: "PK05", name: "กรมชลประทาน", nameEn: "Royal Irrigation Department", coords: [100.50709, 13.89857] },
        { code: "PK06", name: "แยกปากเกร็ด", nameEn: "Yaek Pak Kret", coords: [100.50539, 13.9062] },
        { code: "PK07", name: "เลี่ยงเมืองปากเกร็ด", nameEn: "Pak Kret Bypass", coords: [100.51558, 13.9065] },
        { code: "PK08", name: "แจ้งวัฒนะ-ปากเกร็ด 28", nameEn: "Chaeng Watthana-Pak Kret 28", coords: [100.52926, 13.90416] },
        { code: "PK09", name: "ศรีรัช", nameEn: "Si Rat", coords: [100.54001, 13.90057] },
        { code: "PK10", name: "เมืองทองธานี", nameEn: "Muang Thong Thani", coords: [100.54845, 13.89743] },
        { code: "PK11", name: "แจ้งวัฒนะ 14", nameEn: "Chaeng Watthana 14", coords: [100.56015, 13.8933] },
        { code: "PK12", name: "ศูนย์ราชการเฉลิมพระเกียรติ", nameEn: "Government Complex", coords: [100.56735, 13.89077] },
        { code: "PK13", name: "โทรคมนาคมแห่งชาติ", nameEn: "National Telecom", coords: [100.57571, 13.88758] },
        { code: "PK14", name: "หลักสี่", nameEn: "Lak Si", coords: [100.58269, 13.88408], interchange: ["srt-dark-red"] },
        { code: "PK15", name: "ราชภัฏพระนคร", nameEn: "Phranakhon Rajabhat University", coords: [100.5893, 13.87994] },
        { code: "PK16", name: "วัดพระศรีมหาธาตุ", nameEn: "Wat Phra Sri Mahathat", coords: [100.5972, 13.87436], interchange: ["bts-sukhumvit"] },
        { code: "PK17", name: "รามอินทรา 3", nameEn: "Ram Inthra 3", coords: [100.60262, 13.87095] },
        { code: "PK18", name: "ลาดปลาเค้า", nameEn: "Lat Pla Khao", coords: [100.61781, 13.8628] },
        { code: "PK19", name: "รามอินทรา กม.4", nameEn: "Ram Inthra Kor Mor 4", coords: [100.62613, 13.85831] },
        { code: "PK20", name: "มัยลาภ", nameEn: "Maiyalap", coords: [100.63223, 13.85501] },
        { code: "PK21", name: "วัชรพล", nameEn: "Vacharaphol", coords: [100.64288, 13.84926] },
        { code: "PK22", name: "รามอินทรา กม.6", nameEn: "Ram Inthra Kor Mor 6", coords: [100.65024, 13.84527] },
        { code: "PK23", name: "คู้บอน", nameEn: "Khu Bon", coords: [100.65879, 13.84062] },
        { code: "PK24", name: "รามอินทรา กม.9", nameEn: "Ram Inthra Kor Mor 9", coords: [100.66757, 13.83379] },
        { code: "PK25", name: "วงแหวนรามอินทรา", nameEn: "Outer Ring Road - Ram Inthra", coords: [100.67721, 13.82445] },
        { code: "PK26", name: "นพรัตน์", nameEn: "Noppharat", coords: [100.68565, 13.81653] },
        { code: "PK27", name: "บางชัน", nameEn: "Bang Chan", coords: [100.70294, 13.81272] },
        { code: "PK28", name: "เศรษฐบุตรบำเพ็ญ", nameEn: "Setthabutbamphen", coords: [100.71263, 13.81269] },
        { code: "PK29", name: "ตลาดมีนบุรี", nameEn: "Min Buri Market", coords: [100.72584, 13.81251] },
        { code: "PK30", name: "มีนบุรี", nameEn: "Min Buri", coords: [100.73269, 13.80841] }
      ]
    },
    {
      id: "arl",
      name: "ARL แอร์พอร์ต เรล ลิงก์",
      nameEn: "Airport Rail Link",
      operator: "SRT",
      color: "#9F1D21",
      stations: [
        { code: "A1", name: "สุวรรณภูมิ", nameEn: "Suvarnabhumi", coords: [100.7513, 13.6943] },
        { code: "A2", name: "ลาดกระบัง", nameEn: "Lat Krabang", coords: [100.7486, 13.72768] },
        { code: "A3", name: "บ้านทับช้าง", nameEn: "Ban Thap Chang", coords: [100.69082, 13.73289] },
        { code: "A4", name: "หัวหมาก", nameEn: "Hua Mak", coords: [100.64526, 13.73802], interchange: ["mrt-yellow"] },
        { code: "A5", name: "รามคำแหง", nameEn: "Ramkhamhaeng", coords: [100.60015, 13.74299] },
        { code: "A6", name: "มักกะสัน", nameEn: "Makkasan", coords: [100.56114, 13.75091], interchange: ["mrt-blue"] },
        { code: "A7", name: "ราชปรารภ", nameEn: "Ratchaprarop", coords: [100.54212, 13.75511] },
        { code: "A8", name: "พญาไท", nameEn: "Phaya Thai", coords: [100.53491, 13.75671], interchange: ["bts-sukhumvit"] }
      ]
    },
    {
      id: "srt-dark-red",
      name: "SRT สายสีแดงเข้ม",
      nameEn: "SRT Dark Red Line",
      operator: "SRT",
      color: "#BD202F",
      stations: [
        { code: "RN01", name: "กรุงเทพอภิวัฒน์", nameEn: "Krung Thep Aphiwat Central Terminal", coords: [100.54171, 13.80403], interchange: ["mrt-blue","srt-light-red"] },
        { code: "RN02", name: "จตุจักร", nameEn: "Chatuchak", coords: [100.54947, 13.82662] },
        { code: "RN03", name: "วัดเสมียนนารี", nameEn: "Wat Samian Nari", coords: [100.5575, 13.84159] },
        { code: "RN04", name: "บางเขน", nameEn: "Bang Khen", coords: [100.56167, 13.84937] },
        { code: "RN05", name: "ทุ่งสองห้อง", nameEn: "Thung Song Hong", coords: [100.56753, 13.86021] },
        { code: "RN06", name: "หลักสี่", nameEn: "Lak Si", coords: [100.58194, 13.88631], interchange: ["mrt-pink"] },
        { code: "RN07", name: "การเคหะ", nameEn: "Kan Kheha", coords: [100.58887, 13.89866] },
        { code: "RN08", name: "ดอนเมือง", nameEn: "Don Mueang", coords: [100.59787, 13.91469] },
        { code: "RN09", name: "หลักหก", nameEn: "Lak Hok", coords: [100.60538, 13.96572] },
        { code: "RN10", name: "รังสิต", nameEn: "Rangsit", coords: [100.60215, 13.99054] }
      ]
    },
    {
      id: "srt-light-red",
      name: "SRT สายสีแดงอ่อน",
      nameEn: "SRT Light Red Line",
      operator: "SRT",
      color: "#F04E23",
      stations: [
        { code: "RW01", name: "กรุงเทพอภิวัฒน์", nameEn: "Krung Thep Aphiwat Central Terminal", coords: [100.54171, 13.80403], interchange: ["mrt-blue","srt-dark-red"] },
        { code: "RW02", name: "บางซ่อน", nameEn: "Bang Son", coords: [100.53421, 13.82213], interchange: ["mrt-purple"] },
        { code: "RW05", name: "บางบำหรุ", nameEn: "Bang Bamru", coords: [100.4775, 13.79221] },
        { code: "RW06", name: "ตลิ่งชัน", nameEn: "Taling Chan", coords: [100.44008, 13.78927] }
      ]
    }
  ];

  /* สร้าง GeoJSON LineString สำหรับเส้นทางของแต่ละสาย */
  function buildTransitGeoJSON() {
    var lineFeatures = [];
    var stationFeatures = [];
    var seenStations = {};

    LINES.forEach(function(line) {
      var coords = line.stations.map(function(s) { return s.coords; });
      lineFeatures.push({
        type: "Feature",
        id: line.id,
        properties: {
          id: line.id,
          name: line.name,
          nameEn: line.nameEn,
          color: line.color,
          operator: line.operator,
          stationCount: line.stations.length
        },
        geometry: {
          type: "LineString",
          coordinates: coords
        }
      });

      line.stations.forEach(function(s) {
        var key = s.name;
        if (!seenStations[key]) {
          seenStations[key] = {
            name: s.name,
            nameEn: s.nameEn,
            code: s.code,
            coords: s.coords,
            lines: [line.id],
            lineColors: [line.color],
            lineNames: [line.name],
            isInterchange: !!(s.interchange && s.interchange.length)
          };
        } else {
          seenStations[key].lines.push(line.id);
          seenStations[key].lineColors.push(line.color);
          seenStations[key].lineNames.push(line.name);
          seenStations[key].isInterchange = true;
        }
      });
    });

    for (var k in seenStations) {
      var item = seenStations[k];
      stationFeatures.push({
        type: "Feature",
        properties: {
          name: item.name,
          nameEn: item.nameEn,
          code: item.code,
          lines: item.lines.join(","),
          lineNames: item.lineNames.join(" / "),
          primaryColor: item.lineColors[0],
          isInterchange: item.isInterchange ? 1 : 0
        },
        geometry: {
          type: "Point",
          coordinates: item.coords
        }
      });
    }

    return {
      lines: { type: "FeatureCollection", features: lineFeatures },
      stations: { type: "FeatureCollection", features: stationFeatures },
      rawLines: LINES
    };
  }

  root.BKK_TRANSIT = buildTransitGeoJSON();
})(typeof window !== "undefined" ? window : this);
