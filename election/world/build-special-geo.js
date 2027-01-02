/* election/world/build-special-geo.js — สร้างแผนที่รายจังหวัด/แคว้น (ADM1) ให้ 16 ประเทศระบอบพิเศษ (สมบูรณาญาสิทธิ์/รัฐศาสนา/เปลี่ยนผ่าน)
   ใช้: node build-special-geo.js [รหัส …]
   ต้นทาง: .scratch/world-adm1/<ISO3>.geojson (geoBoundaries gbOpen ADM1 simplified)
   ผลลัพธ์: election/world/geo/<รหัส>.js → window.EWORLD_COUNTRY_GEO['<รหัส>'] */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const SRC = path.join(ROOT, '../../.scratch/world-adm1');
const OUT = path.join(ROOT, 'geo');

const wGeo = {};
new Function('window', fs.readFileSync(path.join(ROOT, 'world-geo.js'), 'utf8').replace(/^\uFEFF/, ''))(wGeo);
const P = wGeo.EWORLD_GEO.proj;
const project = ([lon, lat]) => {
  const clat = Math.max(-85, Math.min(85, lat));
  return [lon * P.K + P.OX, -Math.log(Math.tan(Math.PI / 4 + clat * Math.PI / 360)) * 180 / Math.PI * P.K + P.OY];
};

const ringArea = r => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return a / 2; };
function pointInRing(r, x, y) { let k = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [ax, ay] = r[j], [bx, by] = r[i]; if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) k = !k; } return k; }
function segDistSq(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0; const ex = px - ax - t * dx, ey = py - ay - t * dy; return ex * ex + ey * ey; }
function rdp(pts, eps) {
  if (pts.length <= 2) return pts;
  const e2 = eps * eps, keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const todo = [[0, pts.length - 1]];
  while (todo.length) {
    const [a, b] = todo.pop();
    let best = e2, at = -1;
    for (let i = a + 1; i < b; i++) { const d = segDistSq(pts[i][0], pts[i][1], pts[a][0], pts[a][1], pts[b][0], pts[b][1]); if (d > best) { best = d; at = i; } }
    if (at > 0) { keep[at] = 1; todo.push([a, at], [at, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
function labelPoint(r) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of r) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
  let best = -1, at = [(x0 + x1) / 2, (y0 + y1) / 2];
  for (let i = 1; i < 20; i++) for (let j = 1; j < 20; j++) {
    const gx = x0 + (x1 - x0) * i / 20, gy = y0 + (y1 - y0) * j / 20;
    if (!pointInRing(r, gx, gy)) continue;
    let d = Infinity;
    for (let a = 0, b = r.length - 1; a < r.length; b = a++) { const sd = segDistSq(gx, gy, r[a][0], r[a][1], r[b][0], r[b][1]); if (sd < d) d = sd; }
    if (d > best) { best = d; at = [gx, gy]; }
  }
  return at;
}
function cleanRing(raw) {
  const out = [];
  for (const pt of raw) {
    if (!Array.isArray(pt) || pt.length < 2) continue;
    const x = pt[0], y = pt[1];
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    if (out.length && out[out.length - 1][0] === x && out[out.length - 1][1] === y) continue;
    out.push([x, y]);
  }
  if (out.length > 1 && out[0][0] === out[out.length - 1][0] && out[0][1] === out[out.length - 1][1]) out.pop();
  return out;
}

// ชื่อไทย + อังกฤษที่สวยงาม + kind ของแต่ละจังหวัด/รัฐทั้ง 16 ประเทศ
const SPEC = {
  sa: { iso: 'SAU', eps: 0.45, dec: 1, names: {
    'Ar Riyāḑ': ['ริยาด', 'Riyadh', 'cap'],
    'Makkah al Mukarramah': ['มักกะฮ์', 'Makkah', 'holy'],
    'Al Madīnah al Munawwarah': ['มะดีนะฮ์', 'Madinah', 'holy'],
    'Ash Sharqīyah': ['แคว้นตะวันออก', 'Eastern Province', 'reg'],
    'Al Qaşīm': ['อัลกอซีม', 'Al-Qassim', 'reg'],
    "'Asīr": ['อะซีร', 'Asir', 'reg'],
    'Tabūk': ['ตะบูก', 'Tabuk', 'reg'],
    "Ḩā'il": ['ฮาอิล', "Ha'il", 'reg'],
    'Al Ḩudūd ash Shamālīyah': ['พรมแดนตอนเหนือ', 'Northern Borders', 'reg'],
    'Jāzān': ['จาซาน', 'Jazan', 'reg'],
    'Najrān': ['นัจรอน', 'Najran', 'reg'],
    'Al Bāḩah': ['อัลบาฮะฮ์', 'Al-Baha', 'reg'],
    'Al Jawf': ['อัลเญาฟ์', 'Al-Jawf', 'reg']
  }},
  ae: { iso: 'ARE', eps: 0.16, dec: 1, names: {
    'Abu Dhabi': ['อาบูดาบี', 'Abu Dhabi', 'cap'],
    'Dubai': ['ดูไบ', 'Dubai', 'hub'],
    'Sharjah': ['ชาร์จาห์', 'Sharjah', 'reg'],
    'Ajman': ['อัจมาน', 'Ajman', 'reg'],
    'Umm al-Quwain': ['อุมม์อัลไกไวน์', 'Umm Al Quwain', 'reg'],
    'Ras al-Khaimah': ['ราสอัลไคมาห์', 'Ras Al Khaimah', 'reg'],
    'Fujairah': ['ฟูไจราห์', 'Fujairah', 'reg']
  }},
  qa: { iso: 'QAT', eps: 0.08, dec: 2, names: {
    'Doha': ['โดฮา', 'Doha', 'cap'],
    'Al Rayyan': ['อัรร็อยยาน', 'Al Rayyan', 'reg'],
    'Al Wakra': ['อัลวักเราะฮ์', 'Al Wakrah', 'reg'],
    'Al Khor and Al Thakhira': ['อัลคอร์', 'Al Khor', 'reg'],
    'Al Shamal': ['อัชชะมาล', 'Al Shamal', 'reg'],
    'Al Sheehaniya': ['อัชชีฮานียะฮ์', 'Al-Shahaniya', 'reg'],
    'Umm Slal': ['อุมม์ศอลาล', 'Umm Salal', 'reg'],
    'Al Daayen': ['อัดดาอัยยิน', 'Al Daayen', 'reg']
  }},
  kw: { iso: 'KWT', eps: 0.10, dec: 2, names: {
    'Al Asimah': ['อัลอาซิมะฮ์ (คูเวตซิตี)', 'Al Asimah (Capital)', 'cap'],
    'Al Ahmadi': ['อัลอะห์มะดี', 'Al Ahmadi', 'reg'],
    'Al Farwaniyah': ['อัลฟัรวานียะฮ์', 'Al Farwaniyah', 'reg'],
    'Hawalli': ['ฮะวัลลี', 'Hawalli', 'reg'],
    'Al Jahrah': ['อัลญะห์เราะอ์', 'Al Jahra', 'reg'],
    'Mubarak Al-Kabeer': ['มุบาร็อกอัลกะบีร', 'Mubarak Al-Kabeer', 'reg']
  }},
  om: { iso: 'OMN', eps: 0.30, dec: 1, names: {
    'Muscat Governorate': ['มัสกัต', 'Muscat', 'cap'],
    'Dhofar Governorate': ['ซุฟาร', 'Dhofar', 'reg'],
    'Musandam Governorate': ['มุซันดัม', 'Musandam', 'reg'],
    'Al Buraymi Governorate': ['อัลบุร็อยมี', 'Al Buraimi', 'reg'],
    'Ad Dakhliyah Governorate': ['อัดดาคิลียะฮ์', 'Ad Dakhiliyah', 'reg'],
    'Al Batinah North Governorate': ['อัลบาฏินะฮ์เหนือ', 'Al Batinah North', 'reg'],
    'Al Batinah South Governorate': ['อัลบาฏินะฮ์ใต้', 'Al Batinah South', 'reg'],
    'Ash Sharqiyah North Governorate': ['อัชชัรกียะฮ์เหนือ', 'Ash Sharqiyah North', 'reg'],
    'Ash Sharqiyah South Governorate': ['อัชชัรกียะฮ์ใต้', 'Ash Sharqiyah South', 'reg'],
    'Adh Dhahirah Governorate': ['อัซซอฮิเราะฮ์', 'Ad Dhahirah', 'reg'],
    'Al Wusta Governorate': ['อัลวุสฏอ', 'Al Wusta', 'reg']
  }},
  bh: { iso: 'BHR', eps: 0.04, dec: 2, names: {
    'Capital Governorate': ['เขตเมืองหลวง (มานามา)', 'Capital (Manama)', 'cap'],
    'Muharraq Governorate': ['มุฮัรร็อก', 'Muharraq', 'reg'],
    'Northern Governorate': ['เขตเหนือ', 'Northern', 'reg'],
    'Southern Governorate': ['เขตใต้', 'Southern', 'reg']
  }},
  bn: { iso: 'BRN', eps: 0.08, dec: 2, names: {
    'Brunei-Muara': ['บรูไน-มัวรา', 'Brunei-Muara', 'cap'],
    'Belait': ['เบอไลต์', 'Belait', 'reg'],
    'Tutong': ['ตูตง', 'Tutong', 'reg'],
    'Temburong': ['เต็มบูรง', 'Temburong', 'reg']
  }},
  af: { iso: 'AFG', eps: 0.36, dec: 1, names: {
    'Kabul': ['คาบูล', 'Kabul', 'cap'],
    'Kandahar': ['กันดาฮาร์', 'Kandahar', 'core'],
    'Herat': ['เฮราต', 'Herat', 'reg'],
    'Balkh': ['บัลข์', 'Balkh', 'reg'],
    'Nangarhar': ['นันการ์ฮาร์', 'Nangarhar', 'reg'],
    'Helmand': ['เฮลมันด์', 'Helmand', 'reg'],
    'Badakhshan': ['บาดัคชาน', 'Badakhshan', 'reg'],
    'Kunduz': ['กุนดุซ', 'Kunduz', 'reg'],
    'Takhar': ['ตาคาร์', 'Takhar', 'reg'],
    'Baghlan': ['บักลาน', 'Baghlan', 'reg'],
    'Ghanzi': ['กัซนี', 'Ghazni', 'reg'],
    'Bamyan': ['บามิยัน', 'Bamyan', 'reg'],
    'Panjshir': ['ปัญจชีร์', 'Panjshir', 'reg'],
    'Parwan': ['ปาร์วัน', 'Parwan', 'reg'],
    'Kapisa': ['กาปิซา', 'Kapisa', 'reg'],
    'Laghman': ['ลักมาน', 'Laghman', 'reg'],
    'Kunar': ['กูนาร์', 'Kunar', 'reg'],
    'Nuristan': ['นูริสถาน', 'Nuristan', 'reg'],
    'Logar': ['โลการ์', 'Logar', 'reg'],
    'Wardak': ['วาร์ดัก', 'Wardak', 'reg'],
    'Paktia': ['ปักเตีย', 'Paktia', 'reg'],
    'Paktika': ['ปักติกา', 'Paktika', 'reg'],
    'Khost': ['โคสต์', 'Khost', 'reg'],
    'Zabul': ['ซาบุล', 'Zabul', 'reg'],
    'Uruzgan': ['อุรุซกัน', 'Uruzgan', 'reg'],
    'Daykundi': ['ไดกุนดี', 'Daykundi', 'reg'],
    'Ghor': ['กอร์', 'Ghor', 'reg'],
    'Badghis': ['บาดกีส', 'Badghis', 'reg'],
    'Farah': ['ฟาราห์', 'Farah', 'reg'],
    'Nimruz': ['นิมรุซ', 'Nimruz', 'reg'],
    'Faryab': ['ฟาร์ยับ', 'Faryab', 'reg'],
    'Jowzjan': ['เจาซ์จัน', 'Jowzjan', 'reg'],
    'Sar-e Pol': ['ซาร์-อี โปล', 'Sar-e Pol', 'reg'],
    'Samangan': ['ซามันกัน', 'Samangan', 'reg']
  }},
  sy: { iso: 'SYR', eps: 0.24, dec: 1, names: {
    'Damascus': ['ดามัสกัส', 'Damascus', 'cap'],
    'Rural Damascus': ['รีฟดิมัชก์', 'Rif Dimashq', 'reg'],
    'Aleppo': ['อะเลปโป', 'Aleppo', 'reg'],
    'Homs': ['ฮอมส์', 'Homs', 'reg'],
    'Hama': ['ฮามา', 'Hama', 'reg'],
    'Lattakia': ['ลาตาเกีย', 'Latakia', 'reg'],
    'Tartous': ['ตาร์ตุส', 'Tartus', 'reg'],
    'Idleb': ['อิดลิบ', 'Idlib', 'reg'],
    'Al-Hasakeh': ['อัลฮะซะกะฮ์', 'Al-Hasakah', 'reg'],
    'Deir-ez-Zor': ['เดียร์เอซซอร์', 'Deir ez-Zor', 'reg'],
    'Ar-Raqqa': ['อัรร็อกเกาะฮ์', 'Raqqa', 'reg'],
    "Dar'a": ['ดัรอา', 'Daraa', 'reg'],
    'As-Sweida': ['อัสซุวัยดาอ์', 'As-Suwayda', 'reg'],
    'Quneitra': ['กุนัยฏิเราะฮ์', 'Quneitra', 'reg']
  }},
  ye: { iso: 'YEM', eps: 0.30, dec: 1, names: {
    'Amanat Al Asimah': ['กรุงซานา', 'Sanaa City', 'cap'],
    "Sana'a": ['ซานา', 'Sanaa', 'reg'],
    'Aden': ['เอเดน', 'Aden', 'south'],
    'Abyan': ['อับยัน', 'Abyan', 'reg'],
    "'Amran": ['อัมรอน', 'Amran', 'reg'],
    "Al Bayda'": ['อัลบัยฎออ์', 'Al Bayda', 'reg'],
    "Ad Dali'": ['อัดฎอเลียะอ์', 'Ad Dali', 'reg'],
    'Dhamar': ['ซะมาร', 'Dhamar', 'reg'],
    'Hadramawt': ['ฮัฎเราะเมาต์', 'Hadhramaut', 'reg'],
    'Hajjah': ['ฮัจญะฮ์', 'Hajjah', 'reg'],
    'Al Hudaydah': ['อัลฮุดัยดะฮ์', 'Al Hudaydah', 'reg'],
    'Ibb': ['อิบบ์', 'Ibb', 'reg'],
    'Al Jawf': ['อัลเญาฟ์', 'Al Jawf', 'reg'],
    'Lahij': ['ละฮิจญ์', 'Lahij', 'reg'],
    "Ma'rib": ['มะอ์ริบ', 'Marib', 'reg'],
    'Al Mahrah': ['อัลมะฮ์เราะฮ์', 'Al Mahrah', 'reg'],
    'Al Mahwit': ['อัลมะฮ์วีต', 'Al Mahwit', 'reg'],
    'Raymah': ['ร็อยมะฮ์', 'Raymah', 'reg'],
    "Sa'dah": ['เศาะอ์ดะฮ์', 'Saada', 'reg'],
    'Shabwah': ['ชับวะฮ์', 'Shabwah', 'reg'],
    'Socotra': ['โซโคตรา', 'Socotra', 'reg'],
    "Ta'izz": ['ตะอิซซ์', 'Taiz', 'reg']
  }},
  ps: { iso: 'PSE', eps: 0.08, dec: 2, names: {
    'West Bank': ['เวสต์แบงก์', 'West Bank', 'wb'],
    'Gaza': ['ฉนวนกาซา', 'Gaza Strip', 'gaza']
  }},
  ly: { iso: 'LBY', eps: 0.40, dec: 1, names: {
    "Tajura' wa an Nawahi al Arba": ['ตริโปลี', 'Tripoli', 'cap'],
    'Benghazi': ['เบงกาซี', 'Benghazi', 'east'],
    'Misratah': ['มิสราตา', 'Misrata', 'reg'],
    'Az Zawiyah': ['อัซซาวิยะฮ์', 'Zawiya', 'reg'],
    'Al Jifarah': ['อัลญิฟาเราะฮ์', 'Jafara', 'reg'],
    'Al Marqab': ['อัลมัรกอบ', 'Murqub', 'reg'],
    'An Nuqat al Khams': ['อันนุกอฏอัลค็อมส์', 'Nuqat al Khams', 'reg'],
    'Surt': ['เซิร์ต', 'Sirte', 'reg'],
    'Ghadamis': ['กาดาเมส (นาลูต)', 'Nalut / Ghadames', 'reg'],
    'Mizdah': ['อัลญะบัลอัลฆัรบี', 'Jabal al Gharbi', 'reg'],
    'Ajdabiya': ['อัลวาฮาต (อัญดาบิยา)', 'Al Wahat', 'east'],
    'Al Marj': ['อัลมัรญ์', 'Marj', 'east'],
    'Al Jabal al Akhdar': ['อัลญะบัลอัลอัคฎ็อร', 'Jabal al Akhdar', 'east'],
    'Al Qubbah': ['เดอร์นา (อัลกุบบะฮ์)', 'Derna', 'east'],
    'Al Butnan': ['อัลบุฏนาน (ต็อบรุก)', 'Butnan (Tobruk)', 'east'],
    'Al Kufrah': ['อัลกุฟเราะฮ์', 'Kufra', 'east'],
    'Al Jufrah': ['อัลญุฟเราะฮ์', 'Jufra', 'reg'],
    'Sabha': ['ซับฮา', 'Sabha', 'reg'],
    "Ash Shati'": ['วาดีอัชชาฏิอ์', 'Wadi al Shatii', 'reg'],
    'Wadi al Hayaa': ['วาดีอัลฮะยาต', 'Wadi al Hayaa', 'reg'],
    'Murzuq': ['มุรซุก', 'Murzuq', 'reg'],
    'Ghat': ['ฆอต', 'Ghat', 'reg']
  }},
  so: { iso: 'SOM', eps: 0.34, dec: 1, names: {
    'Banaadir': ['บานาดีร์ (โมกาดิชู)', 'Banaadir (Mogadishu)', 'cap'],
    'Awdal': ['เอาดัล', 'Awdal', 'sl'],
    'Woqooyi Galbeed': ['โวคูยี กัลบีด (ฮาร์เกซา)', 'Woqooyi Galbeed', 'sl'],
    'Togdheer': ['ต็อกเดียร์', 'Togdheer', 'sl'],
    'Sanaag': ['ซานาก', 'Sanaag', 'sl'],
    'Sool': ['ซูล', 'Sool', 'sl'],
    'Bari': ['บารี', 'Bari', 'reg'],
    'Nugaal': ['นูกาล', 'Nugaal', 'reg'],
    'Mudug': ['มูดุก', 'Mudug', 'reg'],
    'Galguduud': ['กัลกูดูด', 'Galguduud', 'reg'],
    'Hiiraan': ['ฮีราน', 'Hiran', 'reg'],
    'Shabeellaha Dhexe': ['ชาเบลกลาง', 'Middle Shabelle', 'reg'],
    'Shabeellaha Hoose': ['ชาเบลล่าง', 'Lower Shabelle', 'reg'],
    'Bay': ['เบย์', 'Bay', 'reg'],
    'Bakool': ['บากูล', 'Bakool', 'reg'],
    'Gedo': ['เกโด', 'Gedo', 'reg'],
    'Jubbada Dhexe': ['จูบบากลาง', 'Middle Juba', 'reg'],
    'Jubbada Hoose': ['จูบบาล่าง', 'Lower Juba', 'reg']
  }},
  ss: { iso: 'SSD', eps: 0.32, dec: 1, names: {
    'Central Equatoria': ['อิเควทอเรียกลาง (จูบา)', 'Central Equatoria', 'cap'],
    'Eastern Equatoria': ['อิเควทอเรียตะวันออก', 'Eastern Equatoria', 'reg'],
    'Western Equatoria': ['อิเควทอเรียตะวันตก', 'Western Equatoria', 'reg'],
    'Jonglei': ['จองเกลย์', 'Jonglei', 'reg'],
    'Lakes': ['เลกส์', 'Lakes', 'reg'],
    'Unity': ['ยูนิตี', 'Unity', 'reg'],
    'Upper Nile': ['อัปเปอร์ไนล์', 'Upper Nile', 'reg'],
    'Warrap': ['วาร์รัป', 'Warrap', 'reg'],
    'Northern Bahr el Ghazal': ['บาห์รเอลกาซาลเหนือ', 'Northern Bahr el Ghazal', 'reg'],
    'Western Bahr el Ghazal': ['บาห์รเอลกาซาลตะวันตก', 'Western Bahr el Ghazal', 'reg']
  }},
  sz: { iso: 'SWZ', eps: 0.12, dec: 2, names: {
    'Hhohho': ['โฮโฮ (อึมบาบาเน)', 'Hhohho', 'cap'],
    'Manzini': ['มันซีนี', 'Manzini', 'reg'],
    'Lubombo': ['ลูบอมโบ', 'Lubombo', 'reg'],
    'Shiselweni': ['ชิเซลเวนี', 'Shiselweni', 'reg']
  }},
  ht: { iso: 'HTI', eps: 0.16, dec: 1, names: {
    'Ouest': ['แวสต์ (ปอร์โตแปรงซ์)', 'Ouest (Port-au-Prince)', 'cap'],
    'Artibonite': ['อาร์ติโบไนต์', 'Artibonite', 'reg'],
    'Centre': ['ซองทร์', 'Centre', 'reg'],
    'Grand’Anse': ['กรองด็องส์', "Grand'Anse", 'reg'],
    'Nippes': ['นิปส์', 'Nippes', 'reg'],
    'Nord': ['นอร์ด', 'Nord', 'reg'],
    'Nord-Est': ['นอร์ด-แอสต์', 'Nord-Est', 'reg'],
    'Nord-Ouest': ['นอร์ด-แวสต์', 'Nord-Ouest', 'reg'],
    'Sud': ['ซุด', 'Sud', 'reg'],
    'Sud-Est': ['ซุด-แอสต์', 'Sud-Est', 'reg']
  }}
};

function fmt(n, dec) { const m = dec === 2 ? 100 : 10; return String((Math.round(n * m) / m) || 0); }

function buildOne(code) {
  const c = SPEC[code];
  const fc = JSON.parse(fs.readFileSync(path.join(SRC, c.iso + '.geojson'), 'utf8'));
  const meta = JSON.parse(fs.readFileSync(path.join(SRC, c.iso + '.meta.json'), 'utf8'));
  const feats = fc.features.map((f, idx) => {
    const raw = (f.properties.shapeName || '').trim();
    const mapped = c.names[raw];
    if (!mapped) throw new Error(code + ': unmapped ADM1 name: ' + JSON.stringify(raw));
    const g = f.geometry;
    const rawPolys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
    const polys = rawPolys.map(p => p.map(cleanRing).filter(r => r.length >= 3)).filter(p => p.length > 0);
    return { idx, raw, th: mapped[0], en: mapped[1], kind: mapped[2], polys };
  });

  // shared-arc simplification
  const vKey = p => p[0].toFixed(5) + ',' + p[1].toFixed(5);
  const near = new Map();
  for (const f of feats) for (const p of f.polys) for (const r of p) {
    const n = r.length;
    for (let i = 0; i < n; i++) {
      const k = vKey(r[i]);
      let s = near.get(k); if (!s) { s = new Set(); near.set(k, s); }
      s.add(vKey(r[(i + 1) % n])); s.add(vKey(r[(i + n - 1) % n]));
    }
  }
  function simpRing(ring) {
    const n = ring.length;
    if (n <= 4) return ring.map(project);
    let start = -1;
    for (let i = 0; i < n; i++) if ((near.get(vKey(ring[i])) || {}).size > 2) { start = i; break; }
    const lone = start < 0;
    if (lone) {
      start = 0; let bk = vKey(ring[0]);
      for (let i = 1; i < n; i++) { const k = vKey(ring[i]); if (k < bk) { bk = k; start = i; } }
    }
    const pts = ring.slice(start).concat(ring.slice(0, start), [ring[start]]);
    const cuts = [0];
    if (lone) {
      let fi = 1, fd = -1;
      for (let i = 1; i < n; i++) { const d = (pts[i][0] - pts[0][0]) ** 2 + (pts[i][1] - pts[0][1]) ** 2; if (d > fd) { fd = d; fi = i; } }
      cuts.push(fi);
    } else {
      for (let i = 1; i < n; i++) if ((near.get(vKey(pts[i])) || {}).size > 2) cuts.push(i);
    }
    cuts.push(n);
    const out = [];
    for (let ci = 1; ci < cuts.length; ci++) {
      let arc = pts.slice(cuts[ci - 1], cuts[ci] + 1);
      if (arc.length < 2) continue;
      const back = (vKey(arc[0]) + '|' + vKey(arc[1])) > (vKey(arc[arc.length - 1]) + '|' + vKey(arc[arc.length - 2]));
      if (back) arc = arc.slice().reverse();
      let s = rdp(arc.map(project), c.eps);
      if (back) s.reverse();
      for (let i = 0; i < s.length - 1; i++) out.push(s[i]);
    }
    return out;
  }

  let gx0 = Infinity, gy0 = Infinity, gx1 = -Infinity, gy1 = -Infinity;
  const regions = feats.map((f, i) => {
    const polys = f.polys.map(p => {
      const po = p[0].map(project);
      const a = Math.abs(ringArea(po));
      let rings = p.map(simpRing).filter(r => r.length >= 3);
      if (!rings.length && po.length >= 3) rings = [po];
      return { a, rings };
    }).filter(p => p.rings.length > 0).sort((a, b) => b.a - a.a);
    const mainA = polys[0].a;
    const kept = polys.filter((p, k) => k === 0 || p.a >= Math.max(c.eps * c.eps * 4, mainA * 0.004));
    const allPts = kept.flatMap(p => p.rings).flat();
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const q of allPts) { if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0]; if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1]; }
    if (x0 < gx0) gx0 = x0; if (y0 < gy0) gy0 = y0; if (x1 > gx1) gx1 = x1; if (y1 > gy1) gy1 = y1;
    const lp = labelPoint(kept[0].rings[0]);
    const cm = c.dec === 2 ? 10 : 1;
    return {
      id: code.toUpperCase() + String(i + 1).padStart(2, '0'),
      en: f.en,
      th: f.th,
      kind: f.kind,
      d: kept.flatMap(p => p.rings).map(r => 'M' + r.map(q => fmt(q[0], c.dec) + ',' + fmt(q[1], c.dec)).join('L') + 'Z').join(''),
      c: [Math.round(lp[0] * cm) / cm, Math.round(lp[1] * cm) / cm],
      bb: [Math.floor(x0), Math.floor(y0), Math.ceil(x1), Math.ceil(y1)],
      a: Math.round(kept.reduce((s, p) => s + p.a, 0))
    };
  });

  const bbox = [Math.floor(gx0), Math.floor(gy0), Math.ceil(gx1), Math.ceil(gy1)];
  const out = { code, bbox, regions };
  const head = `/* world/geo/${code}.js — แผนที่ ${regions.length} เขต · ที่มา: geoBoundaries gbOpen ADM1 ${meta.boundaryYearRepresented} (${meta.boundaryLicense}) */`;
  const txt = `${head}\nwindow.EWORLD_COUNTRY_GEO=window.EWORLD_COUNTRY_GEO||{};window.EWORLD_COUNTRY_GEO['${code}']=${JSON.stringify(out)};\n`;
  fs.writeFileSync(path.join(OUT, code + '.js'), txt, 'utf8');
  console.log(`${code.padEnd(3)} (${c.iso}): ${String(regions.length).padStart(2)} เขต · bbox=${JSON.stringify(bbox)} · ${(Buffer.byteLength(txt)/1024).toFixed(1)} KB`);
}

const codes = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(SPEC);
codes.forEach(buildOne);
