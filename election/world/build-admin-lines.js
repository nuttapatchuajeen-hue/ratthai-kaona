/* election/world/build-admin-lines.js — เส้นแบ่งแคว้น/จังหวัดของ 13 ประเทศที่มีแต่ผลรวมทั้งประเทศ → เติมช่อง sub ใน geo/<รหัส>.js
   ใช้: node build-admin-lines.js [รหัส …]   (ไม่ใส่ = ทุกประเทศ)
   build-batch23/24/25.js เขียน geo/ ใหม่ทั้งไฟล์ จึงเรียก run([...]) ท้ายสคริปต์เสมอ ไม่งั้นเส้นหาย

   sub = เส้นและชื่อเท่านั้น ไม่มีผลเลือกตั้งของแคว้น สีทุกแคว้นมาจากผลรวมทั้งประเทศ (regions[0])
   ต้นทาง: .scratch/world-adm1/<ISO3>.geojson = geoBoundaries gbOpen ADM1 simplified (โหลด 2 ม.ค. 2570)
     https://www.geoboundaries.org/api/current/gbOpen/<ISO3>/ADM1/  → ช่อง simplifiedGeometryGeoJSON */
'use strict';
const fs = require('fs'), path = require('path');
const SRC = path.join(__dirname, '../../.scratch/world-adm1');

// names: ชื่อในไฟล์ต้นทาง → [ไทย, อังกฤษ]
const C = {
  tm: { iso: 'TKM', year: 2007, unit: ['แคว้น', 'region'], sum: ['5 แคว้น + อาชกาบัต', '5 velayats + Ashgabat'], lic: 'Public Domain', names: {
    Balkan: ['บอลข่าน', 'Balkan'], Ahai: ['อาฮาล', 'Ahal'], Ashgabat: ['อาชกาบัต', 'Ashgabat'], Dasoguz: ['ดาโชกุซ', 'Dashoguz'], Lebap: ['เลบับ', 'Lebap'], Mary: ['มารี', 'Mary'] } },
  uz: { iso: 'UZB', year: 2017, unit: ['แคว้น', 'region'], sum: ['12 แคว้น + การากัลปักสถาน + กรุงทาชเคนต์', '12 regions + Karakalpakstan + Tashkent City'], lic: 'OpenStreetMap · ODbL', names: {
    'Andijan Region': ['อันดีจาน', 'Andijan'], 'Namangan Region': ['นามังกัน', 'Namangan'], 'Fergana Region': ['เฟอร์กานา', 'Fergana'], 'Republic of Karakalpakstan': ['การากัลปักสถาน', 'Karakalpakstan'],
    'Xorazm Region': ['โฆเรซม์', 'Khorezm'], 'Navoiy Region': ['นาวอยี', 'Navoiy'], 'Surxondaryo Region': ['ซูร์คันดาร์ยา', 'Surkhandarya'], 'Samarqand Region': ['ซามาร์คันด์', 'Samarkand'],
    'Tashkent Region': ['แคว้นทาชเคนต์', 'Tashkent Region'], 'Sirdaryo Region': ['ซีร์ดาร์ยา', 'Syrdarya'], 'Jizzakh Region': ['จิซซัค', 'Jizzakh'], 'Bukhara Region': ['บูคารา', 'Bukhara'], 'Qashqadaryo Region': ['คัชคาดาร์ยา', 'Kashkadarya'], Tashkent: ['กรุงทาชเคนต์', 'Tashkent City'] } },
  tj: { iso: 'TJK', year: 2017, unit: ['แคว้น', 'region'], sum: ['5 เขต/แคว้น', '5 regions'], lic: 'OpenStreetMap · ODbL', names: {
    'Sughd Region': ['ซุกด์', 'Sughd'], 'Gorno-Badakhshan Autonomous Region': ['กอร์โน-บาดัคชาน', 'Gorno-Badakhshan'], 'Districts of Republican Subordination': ['เขตขึ้นตรงต่อส่วนกลาง', 'Districts of Republican Subordination'], 'Khatlon Region': ['คัตลอน', 'Khatlon'], Dushanbe: ['กรุงดูชานเบ', 'Dushanbe'] } },
  // ren: ชิ้นที่ 6 ต้นทางเขียนว่า Lankaran แต่ตำแหน่ง (46.3°E 39.8°N) และขนาดคือลาชิน
  az: { iso: 'AZE', year: 2022, ren: { 6: 'Lachin' }, unit: ['อำเภอ/เมือง', 'district'], sum: ['78 อำเภอ/เมือง', '78 districts and cities'], lic: 'Natural Earth · Public Domain', names: {
    Lachin: ['ลาชิน', 'Lachin'], Qazax: ['กาซัค', 'Gazakh'], Agstafa: ['อักสตาฟา', 'Aghstafa'], Tovuz: ['โตวุซ', 'Tovuz'], Gadabay: ['กาดาบัย', 'Gadabay'], Dashkasan: ['ดัชคาซาน', 'Dashkasan'], Kalbajar: ['คัลบาจาร์', 'Kalbajar'], Lankaran: ['ลันคารัน', 'Lankaran'],
    Qubadli: ['กูบัดลี', 'Gubadly'], Zangilan: ['ซังกิลาน', 'Zangilan'], Sharur: ['ชารูร์', 'Sharur'], Sadarak: ['ซาดารัก', 'Sadarak'], Kangarli: ['คังการ์ลี', 'Kangarli'], Babek: ['บาเบก', 'Babek'], Shahbuz: ['ชาห์บุซ', 'Shahbuz'], Julfa: ['จุลฟา', 'Julfa'],
    Ordubad: ['ออร์ดูบัด', 'Ordubad'], Balakan: ['บาลาคาน', 'Balakan'], Zaqatala: ['ซากาตาลา', 'Zagatala'], Khachmaz: ['คัชมาซ', 'Khachmaz'], Qusar: ['กูซาร์', 'Gusar'], Oghuz: ['โอกุซ', 'Oghuz'], Sheki: ['ชากี', 'Shaki'], Shaki: ['ชากี', 'Shaki'],
    Qakh: ['กัค', 'Gakh'], Qabala: ['กาบาลา', 'Gabala'], Samukh: ['ซามุค', 'Samukh'], Imishli: ['อิมิชลี', 'Imishli'], Bilasuvar: ['บิลาซูวาร์', 'Bilasuvar'], Jalilabad: ['จาลิลาบัด', 'Jalilabad'], Yardimli: ['ยาร์ดึมลี', 'Yardimli'], Lerik: ['เลริก', 'Lerik'],
    Jabrayil: ['จาบรายิล', 'Jabrayil'], Fuzuli: ['ฟูซูลี', 'Fuzuli'], Beylagan: ['เบย์ลากัน', 'Beylagan'], Astara: ['อัสตารา', 'Astara'], Shabran: ['ชาบราน', 'Shabran'], Siyazan: ['ซิยาซาน', 'Siyazan'], Khizi: ['คึซึ', 'Khizi'], Sumqayit: ['ซุมกายึต', 'Sumgayit'],
    Baku: ['กรุงบากู', 'Baku'], Salyan: ['ซัลยาน', 'Salyan'], Neftchala: ['เนฟต์ชาลา', 'Neftchala'], Masally: ['มาซัลลี', 'Masally'], Nakhchivan: ['นัคชีวาน', 'Nakhchivan'], Susa: ['ชูชา', 'Shusha'], Shusha: ['ชูชา', 'Shusha'], Khojali: ['โคจาลี', 'Khojaly'],
    Agdam: ['อักดัม', 'Aghdam'], Tartar: ['ตาร์ตาร์', 'Tartar'], Goranboy: ['โกรันบอย', 'Goranboy'], Khojavend: ['โคจาเวนด์', 'Khojavend'], Hajigabul: ['ฮาจึกาบุล', 'Hajigabul'], Absheron: ['อับเชรอน', 'Absheron'], Goygol: ['กอยกอล', 'Goygol'],
    Kurdamir: ['คูร์ดามีร์', 'Kurdamir'], Zardab: ['ซาร์ดับ', 'Zardab'], Sabirabad: ['ซาบิราบัด', 'Sabirabad'], 'Şirvan': ['ชีร์วาน', 'Shirvan'], Saatly: ['ซาอัตลี', 'Saatly'], Barda: ['บาร์ดา', 'Barda'], Shamkir: ['ชัมคีร์', 'Shamkir'], Agsu: ['อักซู', 'Aghsu'],
    Shamakhi: ['ชามาคี', 'Shamakhi'], Quba: ['กูบา', 'Guba'], Ujar: ['อูจาร์', 'Ujar'], Gobustan: ['โกบุสตาน', 'Gobustan'], Ismayilli: ['อิสมายึลลี', 'Ismayilli'], Yevlakh: ['เยฟลัค', 'Yevlakh'], Ganja: ['กันจา', 'Ganja'], Mingachevir: ['มิงกาเชวีร์', 'Mingachevir'],
    Goychay: ['กอยชัย', 'Goychay'], Agdash: ['อักดัช', 'Aghdash'], Aghjabadi: ['อักจาบาดี', 'Aghjabadi'], Stepanakert: ['คันเคนดี', 'Khankendi'], Naftalan: ['นัฟตาลาน', 'Naftalan'] } },
  eg: { iso: 'EGY', year: 2017, unit: ['เขตผู้ว่าการ', 'governorate'], sum: ['27 เขตผู้ว่าการ', '27 governorates'], lic: 'OpenStreetMap · ODbL', names: {
    'North Sinai Governorate': ['ไซนายเหนือ', 'North Sinai'], 'South Sinai Governorate': ['ไซนายใต้', 'South Sinai'], 'Aswan Governorate': ['อัสวาน', 'Aswan'], 'Red Sea Governorate': ['ทะเลแดง', 'Red Sea'], 'Matrouh Governorate': ['มัตรูห์', 'Matrouh'],
    'New Valley Governorate': ['หุบเขาใหม่', 'New Valley'], 'Alexandria Governorate': ['อะเล็กซานเดรีย', 'Alexandria'], 'Ismailia Governorate': ['อิสไมลียา', 'Ismailia'], 'Suez Governorate': ['สุเอซ', 'Suez'], 'Gharbiyya Governorate': ['ฆัรบียา', 'Gharbia'],
    'Faiyum Governorate': ['ไฟยูม', 'Faiyum'], 'Beni Suef Governorate': ['บะนีซูวัยฟ์', 'Beni Suef'], 'Minya Governate': ['มินยา', 'Minya'], 'Asyut Governorate': ['อัสยูฏ', 'Asyut'], 'Sohag Governorate': ['โซฮาก', 'Sohag'], 'Qena Governorate': ['เคนา', 'Qena'],
    'Luxor Governate': ['ลักซอร์', 'Luxor'], 'Giza Governorate': ['กีซา', 'Giza'], 'Monufia Governorate': ['มูนูฟียา', 'Monufia'], 'Beheira Governorate': ['บุฮัยรา', 'Beheira'], 'Cairo Governorate': ['กรุงไคโร', 'Cairo'], 'Qalyubia Governorate': ['ก็อลยูบียา', 'Qalyubia'],
    'Dakahlia Governorate': ['ดาคาห์ลียา', 'Dakahlia'], 'Damietta Governorate': ['ดามิเอตตา', 'Damietta'], 'Kafr el-Sheikh Governorate': ['กัฟรุชชัยค์', 'Kafr el-Sheikh'], 'Port Said Governorate': ['พอร์ตซาอิด', 'Port Said'], 'Al Sharqia Governorate': ['ชัรกียา', 'Sharqia'] } },
  td: { iso: 'TCD', year: 2024, unit: ['จังหวัด', 'province'], sum: ['23 จังหวัด', '23 provinces'], lic: 'UNHCR · CC BY 4.0', names: {
    'Logone-Oriental': ['โลโกนตะวันออก', 'Logone Oriental'], 'Tandjilé': ['ตังจีเล', 'Tandjilé'], 'Mayo-Kebbi-Est': ['มาโย-เก็บบีตะวันออก', 'Mayo-Kebbi Est'], 'Moyen-Chari': ['มัวแย็ง-ชารี', 'Moyen-Chari'], Mandoul: ['มันดูล', 'Mandoul'],
    'Mayo-Kebbi-Ouest': ['มาโย-เก็บบีตะวันตก', 'Mayo-Kebbi Ouest'], Tibesti: ['ทิเบสตี', 'Tibesti'], 'Logone-Occidental': ['โลโกนตะวันตก', 'Logone Occidental'], Salamat: ['ซาลามัต', 'Salamat'], 'Ville de Ndjamena': ['กรุงเอ็นจาเมนา', "N'Djamena"],
    'Chari-Baguirmi': ['ชารี-บากีร์มี', 'Chari-Baguirmi'], 'Guéra': ['เกรา', 'Guéra'], Sila: ['ซีลา', 'Sila'], 'Hadjer Lamis': ['ฮัดเจร์-ลามีส', 'Hadjer-Lamis'], 'Ouaddaï': ['วัดดาย', 'Ouaddaï'], Batha: ['บาธา', 'Batha'], 'Wadi Fira': ['วาดีฟีรา', 'Wadi Fira'],
    'Barh-el-Ghazal': ['บาห์ร-เอล-กาซาล', 'Bahr el Gazel'], Borkou: ['บอร์กู', 'Borkou'], 'Ennedi-Ouest': ['เอนเนดีตะวันตก', 'Ennedi-Ouest'], Lac: ['ลัก', 'Lac'], Kanem: ['คาเนม', 'Kanem'], 'Ennedi-Est': ['เอนเนดีตะวันออก', 'Ennedi-Est'] } },
  cf: { iso: 'CAF', year: 2006, unit: ['จังหวัด', 'prefecture'], sum: ['17 เขต (เส้นปี 2006 ก่อนแบ่งใหม่เป็น 20 จังหวัด)', '17 units (2006 lines, before the change to 20 prefectures)'], lic: 'Wikimedia · CC BY 2.5', names: {
    Mbomou: ['อึมโบมู', 'Mbomou'], 'Sangha-Mbaéré': ['ซังกา-อึมบาเอเร', 'Sangha-Mbaéré'], 'Mambéré-Kadéï': ['มัมเบเร-กาเดอี', 'Mambéré-Kadéï'], Lobaye: ['โลบาย', 'Lobaye'], 'Nana-Mambéré': ['นานา-มัมเบเร', 'Nana-Mambéré'], "Ombella-M'Poko": ['ออมเบลลา-อึมโปโก', "Ombella-M'Poko"],
    'Ouham-Pendé': ['อูอาม-ป็องเด', 'Ouham-Pendé'], Ouham: ['อูอาม', 'Ouham'], 'Nana-Grébizi': ['นานา-เกรบีซี', 'Nana-Grébizi'], 'Kémo': ['เกโม', 'Kémo'], Vakaga: ['วากากา', 'Vakaga'], 'Bamingui-Bangoran': ['บามีงกี-บังโกรัน', 'Bamingui-Bangoran'], Ouaka: ['วากา', 'Ouaka'],
    'Basse-Kotto': ['บาส-กอตโต', 'Basse-Kotto'], 'Haute-Kotto': ['โอต-กอตโต', 'Haute-Kotto'], 'Haut-Mbomou': ['โอ-อึมโบมู', 'Haut-Mbomou'], Bangui: ['กรุงบังกี', 'Bangui'] } },
  cg: { iso: 'COG', year: 2023, unit: ['จังหวัด', 'department'], sum: ['12 จังหวัด', '12 departments'], lic: 'Wikimedia · CC BY 2.5', names: {
    Kouilou: ['กุยลู', 'Kouilou'], 'Pointe-Noire': ['ปวงต์-นัวร์', 'Pointe-Noire'], Niari: ['นีอารี', 'Niari'], 'Lékoumou': ['เลกูมู', 'Lékoumou'], Bouenza: ['บูเอนซา', 'Bouenza'], Pool: ['ปูล', 'Pool'], Brazzaville: ['กรุงบราซซาวิล', 'Brazzaville'], Plateaux: ['ปลาโต', 'Plateaux'],
    'Cuvette-Ouest': ['กูแว็ตตะวันตก', 'Cuvette-Ouest'], Cuvette: ['กูแว็ต', 'Cuvette'], Sangha: ['ซังกา', 'Sangha'], Likouala: ['ลีกูอาลา', 'Likouala'] } },
  ga: { iso: 'GAB', year: 2005, unit: ['จังหวัด', 'province'], sum: ['9 จังหวัด', '9 provinces'], lic: 'Wikipedia · CC BY-SA 3.0', names: {
    'Woleu-Ntem': ['โวเลอ-อึนเต็ม', 'Woleu-Ntem'], Estuaire: ['เอสตูแอร์', 'Estuaire'], 'Moyen-Ogooué': ['มัวแย็ง-โอกูเอ', 'Moyen-Ogooué'], 'Ogooué-Lolo': ['โอกูเอ-โลโล', 'Ogooué-Lolo'], 'Haut-Ogooué': ['โอ-โอกูเอ', 'Haut-Ogooué'], 'Ngounié': ['อึงกูนีเย', 'Ngounié'],
    'Ogooué-Maritime': ['โอกูเอ-มารีติม', 'Ogooué-Maritime'], Nyanga: ['นียังกา', 'Nyanga'], 'Ogooué-Ivindo': ['โอกูเอ-อีวินโด', 'Ogooué-Ivindo'] } },
  gn: { iso: 'GIN', year: 2017, unit: ['ภูมิภาค', 'region'], sum: ['8 ภูมิภาค', '8 regions'], lic: 'WFP/OCHA · CC BY 3.0 IGO', names: {
    Boke: ['โบเก', 'Boké'], Conakry: ['กรุงโกนากรี', 'Conakry'], Faranah: ['ฟารานาห์', 'Faranah'], Kankan: ['คันคัน', 'Kankan'], Kindia: ['คินเดีย', 'Kindia'], Labe: ['ลาเบ', 'Labé'], Mamou: ['มามู', 'Mamou'], Nzerekore: ['อึนเซเรโกเร', 'Nzérékoré'] } },
  ni: { iso: 'NIC', year: 2022, unit: ['จังหวัด', 'department'], sum: ['15 จังหวัด + 2 เขตปกครองตนเอง', '15 departments + 2 autonomous regions'], lic: 'Natural Earth · Public Domain', names: {
    'Región Autónoma de la Costa Caribe Norte': ['ชายฝั่งแคริบเบียนเหนือ', 'North Caribbean Coast'], 'Región Autónoma de la Costa Caribe Sur': ['ชายฝั่งแคริบเบียนใต้', 'South Caribbean Coast'], Boaco: ['โบอาโก', 'Boaco'], Carazo: ['การาโซ', 'Carazo'], Chinandega: ['ชินันเดกา', 'Chinandega'],
    Chontales: ['ชอนตาเลส', 'Chontales'], 'Estelí': ['เอสเตลี', 'Estelí'], Granada: ['กรานาดา', 'Granada'], Jinotega: ['ฮิโนเตกา', 'Jinotega'], 'León': ['เลออน', 'León'], Madriz: ['มาดริซ', 'Madriz'], Managua: ['มานากัว', 'Managua'], Masaya: ['มาซายา', 'Masaya'],
    Matagalpa: ['มาตากัลปา', 'Matagalpa'], 'Nueva Segovia': ['นูเอวาเซโกเวีย', 'Nueva Segovia'], Rivas: ['ริวัส', 'Rivas'], 'Río San Juan': ['ริโอซานฮวน', 'Río San Juan'] } },
  by: { iso: 'BLR', year: 2005, unit: ['แคว้น', 'region'], sum: ['6 แคว้น + กรุงมินสก์', '6 regions + Minsk City'], lic: 'CIESIN · CC BY 3.0', names: {
    Gomel: ['โกเมล', 'Gomel'], Vitebsk: ['วีเตบสก์', 'Vitebsk'], Grodno: ['กรอดโน', 'Grodno'], Brest: ['เบรสต์', 'Brest'], Mogilev: ['โมกีลยอฟ', 'Mogilev'], Minsk: ['แคว้นมินสก์', 'Minsk Region'], 'Minsk City': ['กรุงมินสก์', 'Minsk City'] } },
  // แทนซาเนีย: ไฟล์ต้นทางไม่มีชื่อภูมิภาค (ทุกชิ้นชื่อ "TZA") → ตั้งชื่อจากพิกัดเมืองที่ตกอยู่ในรูปนั้น
  // และต้นทางรวมชิ้นผิด: โดโดมาติดกับเกอิตา, อึมทวาราติดกับอึมวันซา ส่วนตัวเมืองเกอิตากับเซนเกเรมา (อึมวันซา) หลุดเป็นชิ้นเดี่ยว
  // fix = [ลำดับชิ้นในไฟล์, เส้นละติจูดที่แบ่ง, ชื่อส่วนเหนือ, ชื่อส่วนใต้]
  tz: { iso: 'TZA', year: 2019, unit: ['ภูมิภาค', 'region'], sum: ['31 ภูมิภาค รวมแซนซิบาร์', '31 regions incl. Zanzibar'], lic: 'Tanzania NBS · CC BY 4.0', fix: [[2, -4.5, 'Geita', 'Dodoma'], [15, -5, 'Mwanza', 'Mtwara'], [21, -5, 'Mwanza'], [25, -5, 'Geita']], at: [
    [36.683, -3.387, 'อารูชา', 'Arusha'], [39.208, -6.823, 'ดาร์เอสซาลาม', 'Dar es Salaam'], [35.740, -6.173, 'โดโดมา', 'Dodoma'], [32.230, -2.872, 'เกอิตา', 'Geita'], [35.695, -7.770, 'อิริงกา', 'Iringa'], [31.812, -1.332, 'คาเกรา', 'Kagera'],
    [31.070, -6.344, 'คาตาวี', 'Katavi'], [30.100, -4.570, 'คิโกมา', 'Kigoma'], [37.340, -3.350, 'คิลิมันจาโร', 'Kilimanjaro'], [38.770, -10.370, 'ลินดี', 'Lindi'], [35.750, -4.213, 'มันยารา', 'Manyara'], [33.970, -1.770, 'มารา', 'Mara'],
    [33.450, -8.900, 'อึมเบยา', 'Mbeya'], [37.660, -6.820, 'โมโรโกโร', 'Morogoro'], [38.800, -10.720, 'อึมทวารา', 'Mtwara'], [33.350, -2.950, 'อึมวันซา', 'Mwanza'], [34.770, -9.340, 'อึนจอมเบ', 'Njombe'], [38.920, -6.780, 'ปวานี', 'Pwani'],
    [31.620, -7.960, 'รุกวา', 'Rukwa'], [35.650, -10.680, 'รูวูมา', 'Ruvuma'], [33.420, -3.660, 'ชินยังกา', 'Shinyanga'], [34.150, -2.800, 'ซีมิยู', 'Simiyu'], [34.750, -4.820, 'ซิงกีดา', 'Singida'], [32.930, -9.110, 'ซองเว', 'Songwe'], [32.820, -5.030, 'ตาโบรา', 'Tabora'], [38.020, -5.430, 'ตังกา', 'Tanga'],
    [39.790, -5.060, 'เพมบาเหนือ', 'Pemba North'], [39.760, -5.250, 'เพมบาใต้', 'Pemba South'], [39.280, -5.880, 'อุงกูจาเหนือ', 'Unguja North'], [39.440, -6.270, 'อุงกูจาใต้', 'Unguja South'], [39.210, -6.165, 'อุงกูจาเมือง/ตะวันตก', 'Zanzibar Urban/West']] }
};

const w = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'world-geo.js'), 'utf8').replace(/^\uFEFF/, ''))(w);
const P = w.EWORLD_GEO.proj;
const project = ([lon, lat]) => [lon * P.K + P.OX, -Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) * 180 / Math.PI * P.K + P.OY];
const area = r => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return a / 2; };
function inside(r, x, y) { let k = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [ax, ay] = r[j], [bx, by] = r[i]; if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) k = !k; } return k; }
function segDist(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0; return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); }
function rdp(pts, eps) {
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const todo = [[0, pts.length - 1]];
  while (todo.length) { const [a, b] = todo.pop(); let m = eps, at = -1; for (let i = a + 1; i < b; i++) { const d = segDist(pts[i], pts[a], pts[b]); if (d > m) { m = d; at = i; } } if (at > 0) { keep[at] = 1; todo.push([a, at], [at, b]); } }
  return pts.filter((_, i) => keep[i]);
}
// จุดวางชื่อ: จุดในรูปที่ห่างขอบที่สุด (หาบนตาราง 24×24)
function labelPoint(r) {
  const xs = r.map(p => p[0]), ys = r.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  let best = -1, at = r[0];
  for (let i = 1; i < 24; i++) for (let j = 1; j < 24; j++) {
    const p = [x0 + (x1 - x0) * i / 24, y0 + (y1 - y0) * j / 24];
    if (!inside(r, p[0], p[1])) continue;
    let d = Infinity; for (let a = 0, b = r.length - 1; a < r.length; b = a++) d = Math.min(d, segDist(p, r[a], r[b]));
    if (d > best) { best = d; at = p; }
  }
  return at;
}

// รวมชิ้นที่ติดกันเป็นรูปเดียว: ขอบที่ใช้ร่วมกันสองชิ้นหักล้างกัน แล้วต่อขอบที่เหลือเป็นวง
function dissolve(polys) {
  const next = new Map(), k = p => p[0] + ',' + p[1], edges = new Map();
  for (const p of polys) for (const ring of p) {
    const r = area(ring) < 0 ? ring.slice().reverse() : ring;
    r.forEach((a, i) => { const b = r[(i + 1) % r.length]; if (!edges.delete(k(b) + '|' + k(a))) edges.set(k(a) + '|' + k(b), [a, b]); });
  }
  for (const [a, b] of edges.values()) (next.get(k(a)) || next.set(k(a), []).get(k(a))).push(b);
  const out = [];
  for (const [a] of edges.values()) {
    const ring = []; let p = a;
    while ((next.get(k(p)) || []).length) { ring.push(p); p = next.get(k(p)).pop(); }
    if (ring.length > 2) { if (k(p) !== k(a)) throw new Error('ต่อวงไม่ครบ'); out.push([ring]); }
  }
  return out;
}

function build(code) {
  const c = C[code], src = path.join(SRC, c.iso + '.geojson');
  if (!fs.existsSync(src)) throw new Error(`ไม่มี ${src} (ดูที่โหลดในหัวไฟล์นี้) เส้นแบ่งของ ${code} จะหายไปจากแผนที่`);
  const key = p => p[0] + ',' + p[1];
  let feats = JSON.parse(fs.readFileSync(src, 'utf8')).features.map(f => ({
    name: (f.properties.shapeName || '').trim(),
    polys: (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).map(p => p.map(r => r.slice(0, -1)))
  }));
  if (c.fix) {
    const made = {};
    for (const [i, lat, north, south] of c.fix) for (const p of feats[i].polys) {
      const n = p[0].reduce((s, q) => s + q[1], 0) / p[0].length > lat ? north : south;
      (made[n] = made[n] || []).push(p);
    }
    feats = feats.filter((_, i) => !c.fix.some(x => x[0] === i));
    for (const n in made) feats.push({ name: n, polys: dissolve(made[n]) });
  }
  if (c.at) {
    const left = new Set(feats);
    for (const [x, y, th, en] of c.at) {
      const hit = [...left].filter(f => f.polys.some(p => inside(p[0], x, y) && !p.slice(1).some(h => inside(h, x, y))));
      if (hit.length !== 1) throw new Error(`${code}: ${en} ตกในรูป ${hit.length} ชิ้น`);
      hit[0].nm = [th, en]; left.delete(hit[0]);
    }
    if (left.size) throw new Error(`${code}: เหลือรูปไม่มีชื่อ ${left.size}`);
  } else {
    const used = new Set();
    for (const i in c.ren || {}) feats[i].name = c.ren[i];
    for (const f of feats) { f.nm = c.names[f.name]; if (!f.nm) throw new Error(`${code}: ไม่มีชื่อไทยของ ${f.name}`); used.add(f.name); }
    for (const n in c.names) if (!used.has(n)) throw new Error(`${code}: ${n} ไม่อยู่ในไฟล์ต้นทาง`);
  }
  // ตัดขอบเป็นท่อนที่จุดเส้นแยก แล้วลดจุดทีละท่อน: สองแคว้นที่ใช้ขอบร่วมกันได้เส้นเดียวกันเป๊ะ ไม่มีร่อง
  const near = new Map();
  for (const f of feats) for (const r of f.polys.flat()) r.forEach((p, i) => { const k = key(p), s = near.get(k) || near.set(k, new Set()).get(k); s.add(key(r[(i + 1) % r.length])).add(key(r[(i + r.length - 1) % r.length])); });
  const simp = r => {
    let s = r.findIndex(p => near.get(key(p)).size > 2);
    if (s < 0) s = r.reduce((b, p, i) => key(p) < key(r[b]) ? i : b, 0);
    const q = [...r.slice(s), ...r.slice(0, s), r[s]], out = [];
    for (let a = 0, i = 1; i < q.length; i++) {
      if (i < q.length - 1 && near.get(key(q[i])).size <= 2) continue;
      let arc = q.slice(a, i + 1); a = i;
      const back = key(arc[0]) + key(arc[1]) > key(arc[arc.length - 1]) + key(arc[arc.length - 2]);
      if (back) arc.reverse();
      arc = rdp(arc.map(project), 0.5);
      if (back) arc.reverse();
      out.push(...arc.slice(0, -1));
    }
    return out;
  };
  const f1 = n => String(Math.round(n * 10) / 10 || 0);
  const sub = feats.map((f, i) => {
    const polys = f.polys.map(p => ({ a: Math.abs(area(p[0].map(project))), rings: p.map(simp).filter(r => r.length > 2) })).filter(p => p.rings.length).sort((a, b) => b.a - a.a);
    const kept = polys.filter((p, k) => !k || p.a >= 0.5);
    if (!kept.length) throw new Error(`${code}: ${f.nm[1]} หายหลังลดจุด`);
    return { id: code.toUpperCase() + '-S' + (i + 1), th: f.nm[0], en: f.nm[1], d: kept.flatMap(p => p.rings).map(r => 'M' + r.map(q => f1(q[0]) + ',' + f1(q[1])).join('L') + 'Z').join(''),
      c: labelPoint(kept[0].rings[0]).map(Math.round), a: Math.round(kept.reduce((s, p) => s + p.a, 0)) };
  });
  const file = path.join(__dirname, `geo/${code}.js`), g = {};
  const txt = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  new Function('window', txt)(g);
  const geo = g.EWORLD_COUNTRY_GEO[code];
  if (geo.regions.length !== 1) throw new Error(`${code}: มีผลแยกพื้นที่แล้ว ไม่ต้องใช้ sub`);
  Object.assign(geo, { subUnitTh: c.unit[0], subUnitEn: c.unit[1], subSumTh: c.sum[0], subSumEn: c.sum[1], subYear: c.year, subCredit: `geoBoundaries ADM1 ${c.year} · ${c.lic}`, sub });
  const head = txt.slice(0, txt.indexOf('*/') + 2);
  fs.writeFileSync(file, `${head}\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO['${code}']=${JSON.stringify(geo)};`, 'utf8');
  const nat = geo.regions[0].a, tot = sub.reduce((s, x) => s + x.a, 0);
  console.log(`${code}: ${sub.length} แคว้น · พื้นที่รวม/รูปประเทศเดิม ${(tot / nat * 100).toFixed(1)}% · ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
}
const run = codes => codes.forEach(build);
module.exports = { run };
if (require.main === module) run(process.argv.length > 2 ? process.argv.slice(2) : Object.keys(C));
