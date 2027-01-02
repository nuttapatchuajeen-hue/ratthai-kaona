/* election/world/build-adm2.js — สร้างชั้นขอบเขตระดับอำเภอ/เทศบาล (ADM2) แบบ lazy-load → election/world/adm2/<รหัส>.js
   ใช้:
     node build-adm2.js --group 1          (สร้างทั้งกลุ่ม 1: เอเชียตะวันออกเฉียงใต้ 9 ประเทศ)
     node build-adm2.js id kh vn           (สร้างเฉพาะรหัสประเทศที่ระบุ)
   ต้นทาง: geoBoundaries gbOpen ADM2 simplified (แคชดิบไว้ที่ .scratch/world-adm2/<ISO3>.geojson)
     https://www.geoboundaries.org/api/current/gbOpen/<ISO3>/ADM2/
   ผลลัพธ์:
     - election/world/adm2/<รหัส>.js  → window.EWORLD_ADM2['<รหัส>'] = { uTh, uEn, u1Th, u1En, year, credit, n, byReg }
     - election/world/adm2/index.js   → window.EWORLD_ADM2_INDEX = { <รหัส>: { src, n, uTh, uEn }, ... } */
'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = __dirname;
const CACHE = path.join(ROOT, '../../.scratch/world-adm2');
const OUT_DIR = path.join(ROOT, 'adm2');

// รายการประเทศพร้อมหน่วยเรียกไทย/อังกฤษ (ขยายเพิ่มกลุ่ม 2–9 ได้ในตารางนี้)
const CATALOG = {
  // ---- กลุ่มที่ 1: เอเชียตะวันออกเฉียงใต้ (ASEAN + ติมอร์-เลสเต · ไทยใช้รายตำบลในหน้าหลักแล้ว) ----
  id: { g: 1, iso: 'IDN', uTh: 'อำเภอ/เมือง', uEn: 'Regencies & Cities', u1Th: 'อำเภอ/เมือง', u1En: 'regency/city' },
  kh: { g: 1, iso: 'KHM', uTh: 'อำเภอ/เขต', uEn: 'Districts', u1Th: 'อำเภอ/เขต', u1En: 'district' },
  la: { g: 1, iso: 'LAO', uTh: 'เมือง', uEn: 'Districts', u1Th: 'เมือง', u1En: 'district' },
  mm: { g: 1, iso: 'MMR', uTh: 'จังหวัด/เขต', uEn: 'Districts', u1Th: 'จังหวัด/เขต', u1En: 'district' },
  my: { g: 1, iso: 'MYS', uTh: 'อำเภอ (Daerah)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district' },
  ph: { g: 1, iso: 'PHL', uTh: 'จังหวัด/นคร', uEn: 'Provinces & Cities', u1Th: 'จังหวัด', u1En: 'province' },
  sg: { g: 1, iso: 'SGP', uTh: 'เขตผังเมือง', uEn: 'Planning Areas', u1Th: 'เขตผังเมือง', u1En: 'planning area', eps: 0.025, dec: 2 },
  tl: { g: 1, iso: 'TLS', uTh: 'เขตบริหาร', uEn: 'Administrative Posts', u1Th: 'เขตบริหาร', u1En: 'administrative post' },
  vn: { g: 1, iso: 'VNM', uTh: 'ตำบล/แขวง', uEn: 'Communes & Wards', u1Th: 'ตำบล/แขวง', u1En: 'commune/ward', eps: 0.28, dec: 1 },

  // ---- กลุ่มที่ 2: เอเชียตะวันออก + เอเชียใต้ (12 ประเทศ · มัลดีฟส์ใช้ 21 อะทอลล์ใน geo/mv.js แล้ว) ----
  jp: { g: 2, iso: 'JPN', uTh: 'เมือง/เทศบาล', uEn: 'Municipalities', u1Th: 'เมือง/เทศบาล', u1En: 'municipality', eps: 0.24, dec: 1 },
  kr: { g: 2, iso: 'KOR', uTh: 'เมือง/เขต/อำเภอ', uEn: 'Cities, Counties & Districts', u1Th: 'เขต/อำเภอ', u1En: 'district', eps: 0.18, dec: 1 },
  tw: { g: 2, iso: 'TWN', uTh: 'ตำบล/เขต/เมือง', uEn: 'Townships & Districts', u1Th: 'เขต/ตำบล', u1En: 'township/district', eps: 0.12, dec: 1 },
  cn: { g: 2, iso: 'CHN', uTh: 'อำเภอ/เขต', uEn: 'Counties & Districts', u1Th: 'อำเภอ/เขต', u1En: 'county/district', eps: 0.45, dec: 1 },
  kp: { g: 2, iso: 'PRK', uTh: 'อำเภอ/เขต', uEn: 'Counties & Districts', u1Th: 'อำเภอ/เขต', u1En: 'county', eps: 0.22, dec: 1 },
  mn: { g: 2, iso: 'MNG', uTh: 'ซุม/เขต', uEn: 'Soums & Districts', u1Th: 'ซุม/เขต', u1En: 'soum', eps: 0.42, dec: 1 },
  in: { g: 2, iso: 'IND', uTh: 'อำเภอ (District)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district', eps: 0.42, dec: 1 },
  pk: { g: 2, iso: 'PAK', uTh: 'อำเภอ (District)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district', eps: 0.42, dec: 1 },
  bd: { g: 2, iso: 'BGD', uTh: 'อำเภอ (Zila)', uEn: 'Districts (Zila)', u1Th: 'อำเภอ', u1En: 'district', eps: 0.22, dec: 1 },
  lk: { g: 2, iso: 'LKA', lvl: 'ADM3', uTh: 'เขตบริหารย่อย (DS)', uEn: 'DS Divisions', u1Th: 'เขตบริหารย่อย', u1En: 'DS division', eps: 0.14, dec: 1 },
  np: { g: 2, iso: 'NPL', uTh: 'อำเภอ (District)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district', eps: 0.25, dec: 1 },
  bt: { g: 2, iso: 'BTN', uTh: 'ตำบล (Gewog)', uEn: 'Gewogs', u1Th: 'ตำบล (Gewog)', u1En: 'gewog', eps: 0.14, dec: 1 },

  // ---- กลุ่มที่ 3: เอเชียกลาง + เอเชียตะวันตก/คอเคซัส (14 ประเทศ · อาเซอร์ไบจานมี 78 อำเภอใน geo.sub แล้ว) ----
  kg: { g: 3, iso: 'KGZ', uTh: 'อำเภอ/เขต', uEn: 'Districts', u1Th: 'อำเภอ/เขต', u1En: 'district', eps: 0.28, dec: 1 },
  kz: { g: 3, iso: 'KAZ', uTh: 'เขต/เมือง', uEn: 'Districts & Cities', u1Th: 'เขต/เมือง', u1En: 'district', eps: 0.45, dec: 1 },
  tj: { g: 3, iso: 'TJK', uTh: 'อำเภอ/เขต', uEn: 'Districts', u1Th: 'อำเภอ/เขต', u1En: 'district', eps: 0.25, dec: 1 },
  tm: { g: 3, iso: 'TKM', uTh: 'อำเภอ/เขต', uEn: 'Districts', u1Th: 'อำเภอ/เขต', u1En: 'district', eps: 0.35, dec: 1 },
  uz: { g: 3, iso: 'UZB', uTh: 'อำเภอ/เมือง', uEn: 'Districts & Cities', u1Th: 'อำเภอ/เมือง', u1En: 'district', eps: 0.32, dec: 1 },
  cy: { g: 3, iso: 'CYP', uTh: 'เทศบาล/ชุมชน', uEn: 'Municipalities & Communities', u1Th: 'ชุมชน', u1En: 'municipality', eps: 0.08, dec: 2 },
  il: { g: 3, iso: 'ISR', uTh: 'เขตย่อย', uEn: 'Subdistricts', u1Th: 'เขตย่อย', u1En: 'subdistrict', eps: 0.16, dec: 1 },
  iq: { g: 3, iso: 'IRQ', uTh: 'อำเภอ (Qada)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district', eps: 0.32, dec: 1 },
  ir: { g: 3, iso: 'IRN', uTh: 'เทศมณฑล (Shahrestan)', uEn: 'Counties', u1Th: 'เทศมณฑล', u1En: 'county', eps: 0.38, dec: 1 },
  jo: { g: 3, iso: 'JOR', uTh: 'อำเภอ (Liwa)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district', eps: 0.24, dec: 1 },
  lb: { g: 3, iso: 'LBN', uTh: 'อำเภอ (Qada)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district', eps: 0.12, dec: 1 },
  tr: { g: 3, iso: 'TUR', uTh: 'อำเภอ (İlçe)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district', eps: 0.28, dec: 1 },
  am: { g: 3, iso: 'ARM', uTh: 'เขต/ชุมชน', uEn: 'Districts', u1Th: 'เขต/ชุมชน', u1En: 'district', eps: 0.16, dec: 1 },
  ge: { g: 3, iso: 'GEO', uTh: 'เทศบาล/อำเภอ', uEn: 'Municipalities', u1Th: 'เทศบาล/อำเภอ', u1En: 'municipality', eps: 0.20, dec: 1 },

  // ---- กลุ่มที่ 4: ยุโรปตะวันตกและเหนือ (18 ประเทศ · ลิกเตนสไตน์ไม่มี ADM2) ----
  gb: { g: 4, iso: 'GBR', uTh: 'เขตปกครองท้องถิ่น', uEn: 'Local Authorities', u1Th: 'เขตท้องถิ่น', u1En: 'local authority', eps: 0.22, dec: 1 },
  de: { g: 4, iso: 'DEU', lvl: 'ADM3', uTh: 'อำเภอ/เมือง (Kreis)', uEn: 'Districts (Kreise)', u1Th: 'อำเภอ/เมือง', u1En: 'district', eps: 0.22, dec: 1 },
  fr: { g: 4, iso: 'FRA', lvl: 'ADM3', uTh: 'อำเภอ (Arrondissement)', uEn: 'Arrondissements', u1Th: 'อำเภอ', u1En: 'arrondissement', eps: 0.26, dec: 1 },
  be: { g: 4, iso: 'BEL', lvl: 'ADM3', uTh: 'เขต (Arrondissement)', uEn: 'Arrondissements', u1Th: 'เขต', u1En: 'arrondissement', eps: 0.16, dec: 1 },
  nl: { g: 4, iso: 'NLD', uTh: 'เทศบาล (Gemeente)', uEn: 'Municipalities', u1Th: 'เทศบาล', u1En: 'municipality', eps: 0.12, dec: 1 },
  lu: { g: 4, iso: 'LUX', uTh: 'เทศบาล (Commune)', uEn: 'Communes', u1Th: 'เทศบาล', u1En: 'commune', eps: 0.06, dec: 2 },
  ch: { g: 4, iso: 'CHE', uTh: 'เขต (Bezirk/District)', uEn: 'Districts', u1Th: 'เขต', u1En: 'district', eps: 0.14, dec: 1 },
  at: { g: 4, iso: 'AUT', uTh: 'เขต (Bezirk)', uEn: 'Districts', u1Th: 'เขต', u1En: 'district', eps: 0.18, dec: 1 },
  mc: { g: 4, iso: 'MCO', uTh: 'แขวง (Quartier)', uEn: 'Quartiers', u1Th: 'แขวง', u1En: 'quartier', eps: 0.004, dec: 3 },
  ie: { g: 4, iso: 'IRL', uTh: 'เขตเทศบาลท้องถิ่น', uEn: 'Local Electoral Areas', u1Th: 'เขตท้องถิ่น', u1En: 'local area', eps: 0.16, dec: 1 },
  dk: { g: 4, iso: 'DNK', uTh: 'เทศบาล (Kommune)', uEn: 'Municipalities', u1Th: 'เทศบาล', u1En: 'municipality', eps: 0.18, dec: 1 },
  no: { g: 4, iso: 'NOR', uTh: 'เทศบาล (Kommune)', uEn: 'Municipalities', u1Th: 'เทศบาล', u1En: 'municipality', eps: 0.36, dec: 1 },
  se: { g: 4, iso: 'SWE', uTh: 'เทศบาล (Kommun)', uEn: 'Municipalities', u1Th: 'เทศบาล', u1En: 'municipality', eps: 0.32, dec: 1 },
  fi: { g: 4, iso: 'FIN', uTh: 'อนุภูมิภาค (Seutukunta)', uEn: 'Sub-regions', u1Th: 'อนุภูมิภาค', u1En: 'sub-region', eps: 0.32, dec: 1 },
  is: { g: 4, iso: 'ISL', uTh: 'เทศบาล (Sveitarfélag)', uEn: 'Municipalities', u1Th: 'เทศบาล', u1En: 'municipality', eps: 0.30, dec: 1 },
  ee: { g: 4, iso: 'EST', uTh: 'เทศบาล (Omavalitsus)', uEn: 'Municipalities', u1Th: 'เทศบาล', u1En: 'municipality', eps: 0.20, dec: 1 },
  lv: { g: 4, iso: 'LVA', uTh: 'ตำบล/เมือง (Pagasts)', uEn: 'Parishes & Towns', u1Th: 'ตำบล/เมือง', u1En: 'parish/town', eps: 0.16, dec: 1 },
  lt: { g: 4, iso: 'LTU', uTh: 'เทศบาล (Savivaldybė)', uEn: 'Municipalities', u1Th: 'เทศบาล', u1En: 'municipality', eps: 0.20, dec: 1 },

  // ---- กลุ่มที่ 5: ยุโรปใต้และตะวันออก (18 ประเทศ · จบทั้งทวีปยุโรป) ----
  es: { g: 5, iso: 'ESP', uTh: 'จังหวัด (Provincia)', uEn: 'Provinces', u1Th: 'จังหวัด', u1En: 'province', eps: 0.30, dec: 1 },
  it: { g: 5, iso: 'ITA', uTh: 'จังหวัด/มหานคร (Provincia)', uEn: 'Provinces & Metro Cities', u1Th: 'จังหวัด', u1En: 'province', eps: 0.24, dec: 1 },
  pt: { g: 5, iso: 'PRT', uTh: 'เทศบาล (Município)', uEn: 'Municipalities', u1Th: 'เทศบาล', u1En: 'municipality', eps: 0.16, dec: 1 },
  gr: { g: 5, iso: 'GRC', lvl: 'ADM3', uTh: 'เทศบาล (Dimos)', uEn: 'Municipalities', u1Th: 'เทศบาล', u1En: 'municipality', eps: 0.20, dec: 1 },
  hr: { g: 5, iso: 'HRV', uTh: 'เมือง/เทศบาล (Grad/Općina)', uEn: 'Cities & Municipalities', u1Th: 'เมือง/เทศบาล', u1En: 'municipality', eps: 0.16, dec: 1 },
  rs: { g: 5, iso: 'SRB', uTh: 'เทศบาล/เมือง (Opština)', uEn: 'Municipalities & Cities', u1Th: 'เทศบาล', u1En: 'municipality', eps: 0.16, dec: 1 },
  ba: { g: 5, iso: 'BIH', lvl: 'ADM3', uTh: 'เทศบาล (Općina)', uEn: 'Municipalities', u1Th: 'เทศบาล', u1En: 'municipality', eps: 0.16, dec: 1 },
  al: { g: 5, iso: 'ALB', uTh: 'อำเภอ (Rreth)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district', eps: 0.14, dec: 1 },
  mk: { g: 5, iso: 'MKD', uTh: 'เทศบาล (Opština)', uEn: 'Municipalities', u1Th: 'เทศบาล', u1En: 'municipality', eps: 0.12, dec: 1 },
  pl: { g: 5, iso: 'POL', uTh: 'อำเภอ (Powiat)', uEn: 'Counties (Powiaty)', u1Th: 'อำเภอ', u1En: 'county', eps: 0.22, dec: 1 },
  cz: { g: 5, iso: 'CZE', uTh: 'อำเภอ (Okres)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district', eps: 0.20, dec: 1 },
  sk: { g: 5, iso: 'SVK', uTh: 'อำเภอ (Okres)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district', eps: 0.18, dec: 1 },
  hu: { g: 5, iso: 'HUN', uTh: 'อำเภอ/เขต (Járás)', uEn: 'Districts', u1Th: 'อำเภอ/เขต', u1En: 'district', eps: 0.18, dec: 1 },
  ro: { g: 5, iso: 'ROU', uTh: 'เทศบาล/ตำบล (Comună)', uEn: 'Communes & Towns', u1Th: 'ตำบล/เทศบาล', u1En: 'commune', eps: 0.24, dec: 1 },
  bg: { g: 5, iso: 'BGR', uTh: 'เทศบาล (Obshtina)', uEn: 'Municipalities', u1Th: 'เทศบาล', u1En: 'municipality', eps: 0.18, dec: 1 },
  ua: { g: 5, iso: 'UKR', uTh: 'อำเภอ (Raion)', uEn: 'Districts (Raions)', u1Th: 'อำเภอ', u1En: 'district', eps: 0.28, dec: 1 },
  by: { g: 5, iso: 'BLR', uTh: 'อำเภอ (Raion)', uEn: 'Districts (Raions)', u1Th: 'อำเภอ', u1En: 'district', eps: 0.26, dec: 1 },
  ru: { g: 5, iso: 'RUS', uTh: 'อำเภอ/เขต (Raion)', uEn: 'Districts (Raions)', u1Th: 'อำเภอ/เขต', u1En: 'district', eps: 1.80, dec: 1 },

  // ---- กลุ่มที่ 6: ทวีปอเมริกาทั้งทวีป (27 ประเทศ) ----
  us: { g: 6, iso: 'USA', uTh: 'เคาน์ตี (County)', uEn: 'Counties', u1Th: 'เคาน์ตี', u1En: 'county', eps: 0.70, dec: 1 },
  ca: { g: 6, iso: 'CAN', uTh: 'เขตสำมะโน/เคาน์ตี', uEn: 'Census Divisions', u1Th: 'เขตสำมะโน', u1En: 'division', eps: 1.20, dec: 1 },
  mx: { g: 6, iso: 'MEX', uTh: 'เทศบาล (Municipio)', uEn: 'Municipalities', u1Th: 'เทศบาล', u1En: 'municipality', eps: 0.36, dec: 1 },
  br: { g: 6, iso: 'BRA', uTh: 'เทศบาล (Município)', uEn: 'Municipalities', u1Th: 'เทศบาล', u1En: 'municipality', eps: 0.80, dec: 1 },
  ar: { g: 6, iso: 'ARG', uTh: 'อำเภอ/เขต (Departamento)', uEn: 'Departments / Partidos', u1Th: 'อำเภอ/เขต', u1En: 'department', eps: 0.45, dec: 1 },
  co: { g: 6, iso: 'COL', uTh: 'เทศบาล (Municipio)', uEn: 'Municipalities', u1Th: 'เทศบาล', u1En: 'municipality', eps: 0.30, dec: 1 },
  pe: { g: 6, iso: 'PER', uTh: 'จังหวัด (Provincia)', uEn: 'Provinces', u1Th: 'จังหวัด', u1En: 'province', eps: 0.34, dec: 1 },
  cl: { g: 6, iso: 'CHL', lvl: 'ADM3', uTh: 'เทศบาล (Comuna)', uEn: 'Communes (Comunas)', u1Th: 'เทศบาล', u1En: 'commune', eps: 0.36, dec: 1 },
  ec: { g: 6, iso: 'ECU', uTh: 'เขต (Cantón)', uEn: 'Cantons', u1Th: 'เขต', u1En: 'canton', eps: 0.24, dec: 1 },
  ve: { g: 6, iso: 'VEN', uTh: 'เทศบาล (Municipio)', uEn: 'Municipalities', u1Th: 'เทศบาล', u1En: 'municipality', eps: 0.28, dec: 1 },
  bo: { g: 6, iso: 'BOL', uTh: 'จังหวัด (Provincia)', uEn: 'Provinces', u1Th: 'จังหวัด', u1En: 'province', eps: 0.32, dec: 1 },
  py: { g: 6, iso: 'PRY', uTh: 'อำเภอ (Distrito)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district', eps: 0.26, dec: 1 },
  uy: { g: 6, iso: 'URY', uTh: 'เทศบาล (Municipio)', uEn: 'Municipalities', u1Th: 'เทศบาล', u1En: 'municipality', eps: 0.18, dec: 1 },
  gy: { g: 6, iso: 'GUY', uTh: 'เขตสภาท้องถิ่น', uEn: 'Neighbourhood Councils', u1Th: 'เขตท้องถิ่น', u1En: 'council', eps: 0.24, dec: 1 },
  sr: { g: 6, iso: 'SUR', uTh: 'ตำบล/รีสอร์ต (Ressort)', uEn: 'Resorts (Ressorten)', u1Th: 'ตำบล/รีสอร์ต', u1En: 'resort', eps: 0.22, dec: 1 },
  cu: { g: 6, iso: 'CUB', uTh: 'เทศบาล (Municipio)', uEn: 'Municipalities', u1Th: 'เทศบาล', u1En: 'municipality', eps: 0.20, dec: 1 },
  do: { g: 6, iso: 'DOM', uTh: 'เทศบาล (Municipio)', uEn: 'Municipalities', u1Th: 'เทศบาล', u1En: 'municipality', eps: 0.14, dec: 1 },
  jm: { g: 6, iso: 'JAM', uTh: 'ชุมชน (Community)', uEn: 'Communities', u1Th: 'ชุมชน', u1En: 'community', eps: 0.06, dec: 2 },
  bs: { g: 6, iso: 'BHS', uTh: 'เขตเกาะ (District)', uEn: 'Districts', u1Th: 'เขตเกาะ', u1En: 'district', eps: 0.16, dec: 1 },
  lc: { g: 6, iso: 'LCA', uTh: 'ชุมชน/หมู่บ้าน', uEn: 'Communities', u1Th: 'ชุมชน', u1En: 'community', eps: 0.03, dec: 2 },
  gt: { g: 6, iso: 'GTM', uTh: 'เทศบาล (Municipio)', uEn: 'Municipalities', u1Th: 'เทศบาล', u1En: 'municipality', eps: 0.16, dec: 1 },
  hn: { g: 6, iso: 'HND', uTh: 'เทศบาล (Municipio)', uEn: 'Municipalities', u1Th: 'เทศบาล', u1En: 'municipality', eps: 0.18, dec: 1 },
  sv: { g: 6, iso: 'SLV', uTh: 'เทศบาล (Municipio)', uEn: 'Municipalities', u1Th: 'เทศบาล', u1En: 'municipality', eps: 0.10, dec: 2 },
  ni: { g: 6, iso: 'NIC', uTh: 'เทศบาล (Municipio)', uEn: 'Municipalities', u1Th: 'เทศบาล', u1En: 'municipality', eps: 0.18, dec: 1 },
  cr: { g: 6, iso: 'CRI', uTh: 'เขต (Cantón)', uEn: 'Cantons', u1Th: 'เขต', u1En: 'canton', eps: 0.16, dec: 1 },
  pa: { g: 6, iso: 'PAN', uTh: 'อำเภอ (Distrito)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district', eps: 0.18, dec: 1 },
  bz: { g: 6, iso: 'BLZ', uTh: 'เขตเลือกตั้ง/ท้องถิ่น', uEn: 'Constituencies / Areas', u1Th: 'เขตท้องถิ่น', u1En: 'district', eps: 0.14, dec: 1 },

  // ---- กลุ่มที่ 7: แอฟริกาเหนือและตะวันตก (21 ประเทศ) ----
  eg: { g: 7, iso: 'EGY', uTh: 'อำเภอ/เขต (Markaz/Kism)', uEn: 'Districts (Markaz/Kism)', u1Th: 'อำเภอ/เขต', u1En: 'district', eps: 0.28, dec: 1 },
  dz: { g: 7, iso: 'DZA', lvl: 'ADM3', uTh: 'เทศบาล (Commune)', uEn: 'Communes', u1Th: 'เทศบาล', u1En: 'commune', eps: 0.36, dec: 1 },
  ma: { g: 7, iso: 'MAR', uTh: 'จังหวัด/เขต (Province)', uEn: 'Provinces & Prefectures', u1Th: 'จังหวัด/เขต', u1En: 'province', eps: 0.30, dec: 1 },
  tn: { g: 7, iso: 'TUN', uTh: 'อำเภอ (Delegation)', uEn: 'Delegations', u1Th: 'อำเภอ', u1En: 'delegation', eps: 0.18, dec: 1 },
  sd: { g: 7, iso: 'SDN', uTh: 'อำเภอ (Locality)', uEn: 'Localities', u1Th: 'อำเภอ', u1En: 'locality', eps: 0.42, dec: 1 },
  ng: { g: 7, iso: 'NGA', uTh: 'เขตปกครองท้องถิ่น (LGA)', uEn: 'Local Government Areas', u1Th: 'เขตท้องถิ่น', u1En: 'LGA', eps: 0.28, dec: 1 },
  gh: { g: 7, iso: 'GHA', uTh: 'อำเภอ (District)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district', eps: 0.20, dec: 1 },
  ci: { g: 7, iso: 'CIV', uTh: 'ภูมิภาค (Région)', uEn: 'Regions', u1Th: 'ภูมิภาค', u1En: 'region', eps: 0.26, dec: 1 },
  sn: { g: 7, iso: 'SEN', uTh: 'อำเภอ (Département)', uEn: 'Departments', u1Th: 'อำเภอ', u1En: 'department', eps: 0.22, dec: 1 },
  ml: { g: 7, iso: 'MLI', uTh: 'เขต (Cercle)', uEn: 'Cercles', u1Th: 'เขต', u1En: 'cercle', eps: 0.38, dec: 1 },
  bf: { g: 7, iso: 'BFA', uTh: 'จังหวัด (Province)', uEn: 'Provinces', u1Th: 'จังหวัด', u1En: 'province', eps: 0.26, dec: 1 },
  ne: { g: 7, iso: 'NER', uTh: 'อำเภอ (Département)', uEn: 'Departments', u1Th: 'อำเภอ', u1En: 'department', eps: 0.40, dec: 1 },
  bj: { g: 7, iso: 'BEN', uTh: 'เทศบาล (Commune)', uEn: 'Communes', u1Th: 'เทศบาล', u1En: 'commune', eps: 0.20, dec: 1 },
  tg: { g: 7, iso: 'TGO', uTh: 'จังหวัด/เขต (Préfecture)', uEn: 'Prefectures', u1Th: 'เขต', u1En: 'prefecture', eps: 0.18, dec: 1 },
  gn: { g: 7, iso: 'GIN', uTh: 'จังหวัด (Préfecture)', uEn: 'Prefectures', u1Th: 'จังหวัด', u1En: 'prefecture', eps: 0.26, dec: 1 },
  gw: { g: 7, iso: 'GNB', uTh: 'เขต (Sector)', uEn: 'Sectors', u1Th: 'เขต', u1En: 'sector', eps: 0.16, dec: 1 },
  lr: { g: 7, iso: 'LBR', uTh: 'อำเภอ (District)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district', eps: 0.18, dec: 1 },
  sl: { g: 7, iso: 'SLE', uTh: 'อำเภอ (District)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district', eps: 0.18, dec: 1 },
  gm: { g: 7, iso: 'GMB', uTh: 'อำเภอ (District)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district', eps: 0.12, dec: 2 },
  mr: { g: 7, iso: 'MRT', uTh: 'อำเภอ (Moughataa)', uEn: 'Departments (Moughataas)', u1Th: 'อำเภอ', u1En: 'department', eps: 0.36, dec: 1 },
  cv: { g: 7, iso: 'CPV', uTh: 'ตำบล/เขต (Freguesia)', uEn: 'Parishes (Freguesias)', u1Th: 'ตำบล/เขต', u1En: 'parish', eps: 0.10, dec: 2 },

  // ---- กลุ่มที่ 8: แอฟริกากลาง ตะวันออก และใต้ (26 ประเทศ · จบทั้งทวีปแอฟริกา) ----
  za: { g: 8, iso: 'ZAF', lvl: 'ADM3', uTh: 'เทศบาลท้องถิ่น', uEn: 'Local Municipalities', u1Th: 'เทศบาล', u1En: 'municipality', eps: 0.32, dec: 1 },
  ke: { g: 8, iso: 'KEN', uTh: 'เขตเลือกตั้ง/อำเภอ', uEn: 'Sub-Counties / Constituencies', u1Th: 'อำเภอ/เขต', u1En: 'sub-county', eps: 0.24, dec: 1 },
  tz: { g: 8, iso: 'TZA', uTh: 'อำเภอ (District)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district', eps: 0.32, dec: 1 },
  et: { g: 8, iso: 'ETH', uTh: 'โซน (Zone)', uEn: 'Zones', u1Th: 'โซน', u1En: 'zone', eps: 0.34, dec: 1 },
  ug: { g: 8, iso: 'UGA', uTh: 'อำเภอ (District)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district', eps: 0.22, dec: 1 },
  cd: { g: 8, iso: 'COD', uTh: 'เขต/เมือง (Territoire)', uEn: 'Territories & Cities', u1Th: 'เขต/เมือง', u1En: 'territory', eps: 0.42, dec: 1 },
  ao: { g: 8, iso: 'AGO', uTh: 'เทศบาล (Município)', uEn: 'Municipalities', u1Th: 'เทศบาล', u1En: 'municipality', eps: 0.34, dec: 1 },
  cm: { g: 8, iso: 'CMR', uTh: 'อำเภอ (Département)', uEn: 'Departments', u1Th: 'อำเภอ', u1En: 'department', eps: 0.28, dec: 1 },
  td: { g: 8, iso: 'TCD', uTh: 'อำเภอ (Département)', uEn: 'Departments', u1Th: 'อำเภอ', u1En: 'department', eps: 0.38, dec: 1 },
  ga: { g: 8, iso: 'GAB', uTh: 'อำเภอ (Département)', uEn: 'Departments', u1Th: 'อำเภอ', u1En: 'department', eps: 0.24, dec: 1 },
  cg: { g: 8, iso: 'COG', uTh: 'อำเภอ (District)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district', eps: 0.26, dec: 1 },
  cf: { g: 8, iso: 'CAF', uTh: 'อำเภอ (Sous-préfecture)', uEn: 'Sub-Prefectures', u1Th: 'อำเภอ', u1En: 'sub-prefecture', eps: 0.30, dec: 1 },
  gq: { g: 8, iso: 'GNQ', uTh: 'อำเภอ (Distrito)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district', eps: 0.14, dec: 1 },
  rw: { g: 8, iso: 'RWA', uTh: 'อำเภอ (District)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district', eps: 0.12, dec: 2 },
  bi: { g: 8, iso: 'BDI', uTh: 'เทศบาล (Commune)', uEn: 'Communes', u1Th: 'เทศบาล', u1En: 'commune', eps: 0.10, dec: 2 },
  er: { g: 8, iso: 'ERI', uTh: 'เขตย่อย (Subregion)', uEn: 'Subregions', u1Th: 'เขตย่อย', u1En: 'subregion', eps: 0.22, dec: 1 },
  dj: { g: 8, iso: 'DJI', uTh: 'เขตย่อย (Sub-prefecture)', uEn: 'Sub-prefectures', u1Th: 'เขตย่อย', u1En: 'district', eps: 0.12, dec: 2 },
  km: { g: 8, iso: 'COM', uTh: 'เขต/อำเภอ (Préfecture)', uEn: 'Prefectures', u1Th: 'เขต/อำเภอ', u1En: 'prefecture', eps: 0.08, dec: 2 },
  mg: { g: 8, iso: 'MDG', uTh: 'อำเภอ (District)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district', eps: 0.30, dec: 1 },
  mw: { g: 8, iso: 'MWI', uTh: 'อำเภอ (District)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district', eps: 0.22, dec: 1 },
  mz: { g: 8, iso: 'MOZ', uTh: 'อำเภอ (Distrito)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district', eps: 0.34, dec: 1 },
  zm: { g: 8, iso: 'ZMB', uTh: 'อำเภอ (District)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district', eps: 0.32, dec: 1 },
  zw: { g: 8, iso: 'ZWE', uTh: 'อำเภอ (District)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district', eps: 0.26, dec: 1 },
  bw: { g: 8, iso: 'BWA', uTh: 'เขตย่อย (Sub-district)', uEn: 'Sub-districts', u1Th: 'เขตย่อย', u1En: 'sub-district', eps: 0.34, dec: 1 },
  ls: { g: 8, iso: 'LSO', uTh: 'เขตเลือกตั้ง/ตำบล', uEn: 'Constituencies', u1Th: 'เขต', u1En: 'constituency', eps: 0.14, dec: 1 },
  na: { g: 8, iso: 'NAM', uTh: 'เขตเลือกตั้ง/อำเภอ', uEn: 'Constituencies', u1Th: 'เขต/อำเภอ', u1En: 'constituency', eps: 0.34, dec: 1 },

  // ---- กลุ่มที่ 9: โอเชียเนีย (12 ประเทศ · ปิดจบทั้ง 5 ทวีปทั่วโลก!) ----
  au: { g: 9, iso: 'AUS', uTh: 'เขตปกครองท้องถิ่น (LGA)', uEn: 'Local Government Areas', u1Th: 'เขตท้องถิ่น', u1En: 'LGA', eps: 0.55, dec: 1 },
  nz: { g: 9, iso: 'NZL', uTh: 'เขต/เมือง (Territorial Authority)', uEn: 'Territorial Authorities', u1Th: 'เขต/เมือง', u1En: 'district/city', eps: 0.28, dec: 1 },
  pg: { g: 9, iso: 'PNG', uTh: 'อำเภอ (District)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district', eps: 0.30, dec: 1 },
  fj: { g: 9, iso: 'FJI', uTh: 'จังหวัด (Province)', uEn: 'Provinces', u1Th: 'จังหวัด', u1En: 'province', eps: 0.16, dec: 1, wrapEast: true },
  vu: { g: 9, iso: 'VUT', uTh: 'สภาพื้นที่ (Area Council)', uEn: 'Area Councils', u1Th: 'สภาพื้นที่', u1En: 'area council', eps: 0.12, dec: 2 },
  sb: { g: 9, iso: 'SLB', uTh: 'เขตเลือกตั้ง (Constituency)', uEn: 'Constituencies', u1Th: 'เขต', u1En: 'constituency', eps: 0.22, dec: 1 },
  ws: { g: 9, iso: 'WSM', uTh: 'เขต (Faipule District)', uEn: 'Faipule Districts', u1Th: 'เขต', u1En: 'district', eps: 0.06, dec: 2, wrapEast: true },
  to: { g: 9, iso: 'TON', uTh: 'อำเภอ (District)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district', eps: 0.08, dec: 2, wrapEast: true },
  fm: { g: 9, iso: 'FSM', uTh: 'เทศบาล (Municipality)', uEn: 'Municipalities', u1Th: 'เทศบาล', u1En: 'municipality', eps: 0.10, dec: 2 },
  tv: { g: 9, iso: 'TUV', uTh: 'เกาะ/ชุมชน', uEn: 'Islands / Villages', u1Th: 'เกาะ/ชุมชน', u1En: 'island', eps: 0.05, dec: 2 },
  pw: { g: 9, iso: 'PLW', uTh: 'หมู่บ้าน/เขต (Hamlet)', uEn: 'Hamlets / Areas', u1Th: 'เขต/หมู่บ้าน', u1En: 'hamlet', eps: 0.06, dec: 2 },
  ki: { g: 9, iso: 'KIR', uTh: 'สภาเกาะ (Island Council)', uEn: 'Island Councils', u1Th: 'สภาเกาะ', u1En: 'island', eps: 0.15, dec: 1, wrapEast: true },

  // ---- กลุ่มที่ 10: ส่วนเติมเต็มประเทศที่เหลือ (geoBoundaries ADM1/ADM2 + OpenStreetMap ODbL) ----
  si: { g: 10, iso: 'SVN', lvl: 'ADM1', uTh: 'เทศบาล (Občina)', uEn: 'Municipalities', u1Th: 'เทศบาล', u1En: 'municipality', eps: 0.12, dec: 1 },
  mt: { g: 10, iso: 'MLT', lvl: 'ADM1', uTh: 'สภาท้องถิ่น (Local Council)', uEn: 'Local Councils', u1Th: 'สภาท้องถิ่น', u1En: 'local council', eps: 0.03, dec: 2 },
  kn: { g: 10, iso: 'KNA', lvl: 'ADM1', uTh: 'แพริช (Parish)', uEn: 'Parishes', u1Th: 'แพริช', u1En: 'parish', eps: 0.03, dec: 2 },
  nr: { g: 10, iso: 'NRU', lvl: 'ADM1', uTh: 'อำเภอ (District)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district', eps: 0.006, dec: 3 },
  az: { g: 10, iso: 'AZE', uTh: 'อำเภอ/เมือง (Rayon)', uEn: 'Districts & Cities', u1Th: 'อำเภอ/เมือง', u1En: 'district', eps: 0.18, dec: 1 },
  md: { g: 10, iso: 'MDA', iso2: 'MD', osmLvl: 8, uTh: 'ตำบล/เทศบาล (Comună)', uEn: 'Communes & Towns', u1Th: 'ตำบล/เทศบาล', u1En: 'commune', eps: 0.16, dec: 1 },
  me: { g: 10, iso: 'MNE', iso2: 'ME', osmLvl: 8, uTh: 'ชุมชนท้องถิ่น (Mjesna zajednica)', uEn: 'Local Communities', u1Th: 'ชุมชน', u1En: 'community', eps: 0.10, dec: 2 },
  mu: { g: 10, iso: 'MUS', iso2: 'MU', osmLvl: 8, uTh: 'หมู่บ้าน/เขตเทศบาล', uEn: 'Villages & Municipal Wards', u1Th: 'หมู่บ้าน/เขต', u1En: 'village/ward', eps: 0.05, dec: 2 },
  bb: { g: 10, iso: 'BRB', iso2: 'BB', osmLvl: 9, uTh: 'ท้องถิ่น/ชุมชน (Locality)', uEn: 'Localities', u1Th: 'ชุมชน', u1En: 'locality', eps: 0.025, dec: 2 },

  // ---- กลุ่มที่ 11: 14 ประเทศระบอบพิเศษ (สมบูรณาญาสิทธิ์/รัฐศาสนา/เปลี่ยนผ่าน · บาห์เรนและลิเบียมีเฉพาะ ADM1) ----
  sa: { g: 11, iso: 'SAU', uTh: 'เขตผู้ว่าการ (Governorate)', uEn: 'Governorates', u1Th: 'เขตผู้ว่าการ', u1En: 'governorate', eps: 0.45, dec: 1 },
  ae: { g: 11, iso: 'ARE', iso2: 'AE', osmLvl: 8, uTh: 'ชุมชน/เขตย่อย (Community)', uEn: 'Communities & Sectors', u1Th: 'ชุมชน/เขตย่อย', u1En: 'community', eps: 0.08, dec: 2 },
  qa: { g: 11, iso: 'QAT', uTh: 'โซน (Zone)', uEn: 'Zones', u1Th: 'โซน', u1En: 'zone', eps: 0.06, dec: 2 },
  kw: { g: 11, iso: 'KWT', uTh: 'ย่าน/เขต (Area)', uEn: 'Areas & Districts', u1Th: 'ย่าน/เขต', u1En: 'area', eps: 0.06, dec: 2 },
  om: { g: 11, iso: 'OMN', uTh: 'อำเภอ (Wilayat)', uEn: 'Wilayats', u1Th: 'อำเภอ', u1En: 'wilayat', eps: 0.28, dec: 1 },
  bn: { g: 11, iso: 'BRN', uTh: 'ตำบล (Mukim)', uEn: 'Mukims', u1Th: 'ตำบล', u1En: 'mukim', eps: 0.06, dec: 2 },
  af: { g: 11, iso: 'AFG', uTh: 'อำเภอ (District)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district', eps: 0.30, dec: 1 },
  sy: { g: 11, iso: 'SYR', uTh: 'อำเภอ (Mintaqah)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district', eps: 0.22, dec: 1 },
  ye: { g: 11, iso: 'YEM', uTh: 'อำเภอ (Mudiriyah)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district', eps: 0.26, dec: 1 },
  ps: { g: 11, iso: 'PSE', uTh: 'เขตผู้ว่าการ (Governorate)', uEn: 'Governorates', u1Th: 'เขตผู้ว่าการ', u1En: 'governorate', eps: 0.08, dec: 2 },
  so: { g: 11, iso: 'SOM', uTh: 'อำเภอ (District)', uEn: 'Districts', u1Th: 'อำเภอ', u1En: 'district', eps: 0.30, dec: 1 },
  ss: { g: 11, iso: 'SSD', uTh: 'เคาน์ตี (County)', uEn: 'Counties', u1Th: 'เคาน์ตี', u1En: 'county', eps: 0.30, dec: 1 },
  sz: { g: 11, iso: 'SWZ', uTh: 'เขต (Tinkhundla)', uEn: 'Tinkhundla', u1Th: 'เขต', u1En: 'inkhundla', eps: 0.10, dec: 2 },
  ht: { g: 11, iso: 'HTI', uTh: 'อำเภอ (Arrondissement)', uEn: 'Arrondissements', u1Th: 'อำเภอ', u1En: 'arrondissement', eps: 0.14, dec: 1 }
};

// โหลดสูตรฉายพิกัดเดียวกับแผนที่โลก (world-geo.js)
const wGeo = {};
new Function('window', fs.readFileSync(path.join(ROOT, 'world-geo.js'), 'utf8').replace(/^\uFEFF/, ''))(wGeo);
const P = wGeo.EWORLD_GEO.proj;
const project = ([lon, lat]) => {
  const clat = Math.max(-85, Math.min(85, lat));
  return [lon * P.K + P.OX, -Math.log(Math.tan(Math.PI / 4 + clat * Math.PI / 360)) * 180 / Math.PI * P.K + P.OY];
};

const ringArea = r => {
  let a = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1];
  return a / 2;
};

function pointInRing(r, x, y) {
  let k = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const ax = r[j][0], ay = r[j][1], bx = r[i][0], by = r[i][1];
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) k = !k;
  }
  return k;
}

function pointInRingsEvenOdd(rings, x, y) {
  let inside = false;
  for (const r of rings) if (pointInRing(r, x, y)) inside = !inside;
  return inside;
}

function segDistSq(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
  const t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0;
  const ex = px - ax - t * dx, ey = py - ay - t * dy;
  return ex * ex + ey * ey;
}

function rdp(pts, eps) {
  if (pts.length <= 2) return pts;
  const epsSq = eps * eps;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const todo = [[0, pts.length - 1]];
  while (todo.length) {
    const [a, b] = todo.pop();
    const ax = pts[a][0], ay = pts[a][1], bx = pts[b][0], by = pts[b][1];
    let best = epsSq, at = -1;
    for (let i = a + 1; i < b; i++) {
      const d = segDistSq(pts[i][0], pts[i][1], ax, ay, bx, by);
      if (d > best) { best = d; at = i; }
    }
    if (at > 0) { keep[at] = 1; todo.push([a, at], [at, b]); }
  }
  const out = [];
  for (let i = 0; i < pts.length; i++) if (keep[i]) out.push(pts[i]);
  return out;
}

function labelPoint(r) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of r) {
    if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0];
    if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1];
  }
  // ตรวจจุดกึ่งกลางก่อน ถ้าพื้นที่เล็กมากใช้จุดกึ่งกลางเฉลี่ย
  const N = r.length > 120 ? 12 : 16;
  let best = -1, at = [(x0 + x1) / 2, (y0 + y1) / 2];
  for (let i = 1; i < N; i++) {
    const gx = x0 + (x1 - x0) * i / N;
    for (let j = 1; j < N; j++) {
      const gy = y0 + (y1 - y0) * j / N;
      if (!pointInRing(r, gx, gy)) continue;
      let d = Infinity;
      for (let a = 0, b = r.length - 1; a < r.length; b = a++) {
        const sd = segDistSq(gx, gy, r[a][0], r[a][1], r[b][0], r[b][1]);
        if (sd < d) d = sd;
      }
      if (d > best) { best = d; at = [gx, gy]; }
    }
  }
  if (best < 0) {
    // fallback: จุดเฉลี่ยของวง (กรณีรูปแคบมาก)
    let sx = 0, sy = 0;
    for (const p of r) { sx += p[0]; sy += p[1]; }
    at = [sx / r.length, sy / r.length];
  }
  return at;
}

function parseSvgRings(d) {
  const rings = [];
  const parts = String(d || '').split('M');
  for (const part of parts) {
    const s = part.trim();
    if (!s) continue;
    const cleaned = s.replace(/Z.*$/i, '');
    const tokens = cleaned.split('L');
    const ring = [];
    for (const tk of tokens) {
      const [xs, ys] = tk.split(',');
      const x = parseFloat(xs), y = parseFloat(ys);
      if (Number.isFinite(x) && Number.isFinite(y)) ring.push([x, y]);
    }
    if (ring.length >= 3) rings.push(ring);
  }
  return rings;
}

function minDistToRingsSq(rings, x, y) {
  let best = Infinity;
  for (const r of rings) {
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const d = segDistSq(x, y, r[j][0], r[j][1], r[i][0], r[i][1]);
      if (d < best) best = d;
    }
  }
  return best;
}

function shortLicense(lic) {
  const s = String(lic || '');
  if (/MIT/i.test(s)) return 'MIT';
  if (/CC0/i.test(s)) return 'CC0';
  if (/Public Domain|PDDL/i.test(s)) return 'Public Domain';
  if (/CC BY 4.0|Attribution 4.0/i.test(s)) return 'CC BY 4.0';
  if (/CC BY-SA 4.0|Attribution-ShareAlike 4.0/i.test(s)) return 'CC BY-SA 4.0';
  if (/CC BY 3.0 IGO|3.0 Intergovernmental/i.test(s)) return 'CC BY 3.0 IGO';
  if (/CC BY 3.0|Attribution 3.0/i.test(s)) return 'CC BY 3.0';
  if (/CC BY-SA 3.0|Attribution-ShareAlike 3.0/i.test(s)) return 'CC BY-SA 3.0';
  if (/CC BY-SA 2.0|Attribution-ShareAlike 2.0/i.test(s)) return 'CC BY-SA 2.0';
  if (/ODbL|Open Database/i.test(s)) return 'ODbL';
  if (/Singapore Open Data/i.test(s)) return 'Singapore Open Data';
  return s.slice(0, 36) || 'Open Data';
}

async function fetchAdm2Source(iso, lvl = 'ADM2') {
  fs.mkdirSync(CACHE, { recursive: true });
  const suffix = lvl === 'ADM2' ? '' : '_' + lvl;
  const geoFile = path.join(CACHE, iso + suffix + '.geojson');
  const metaFile = path.join(CACHE, iso + suffix + '.meta.json');
  if (fs.existsSync(geoFile) && fs.existsSync(metaFile)) {
    return {
      meta: JSON.parse(fs.readFileSync(metaFile, 'utf8')),
      fc: JSON.parse(fs.readFileSync(geoFile, 'utf8'))
    };
  }
  const apiUrl = 'https://www.geoboundaries.org/api/current/gbOpen/' + iso + '/' + lvl + '/';
  const mr = await fetch(apiUrl);
  if (!mr.ok) throw new Error(iso + ': geoBoundaries API HTTP ' + mr.status);
  const meta = await mr.json();
  const url = meta.simplifiedGeometryGeoJSON || meta.gjDownloadURL;
  if (!url) throw new Error(iso + ': no GeoJSON URL in metadata');
  const gr = await fetch(url);
  if (!gr.ok) throw new Error(iso + ': GeoJSON download HTTP ' + gr.status);
  const txt = await gr.text();
  fs.writeFileSync(metaFile, JSON.stringify(meta, null, 2), 'utf8');
  fs.writeFileSync(geoFile, txt, 'utf8');
  return { meta, fc: JSON.parse(txt) };
}

function stitchOsmWays(ways) {
  const segs = ways
    .map(w => (w.geometry || []).map(p => [p.lon, p.lat]))
    .filter(a => a.length >= 2);
  const k = p => p[0].toFixed(6) + ',' + p[1].toFixed(6);
  const rings = [];
  const used = new Uint8Array(segs.length);
  for (let i = 0; i < segs.length; i++) {
    if (used[i]) continue;
    used[i] = 1;
    let chain = segs[i].slice();
    let changed = true;
    while (changed && k(chain[0]) !== k(chain[chain.length - 1])) {
      changed = false;
      const head = k(chain[0]), tail = k(chain[chain.length - 1]);
      for (let j = 0; j < segs.length; j++) {
        if (used[j]) continue;
        const s = segs[j], sh = k(s[0]), st = k(s[s.length - 1]);
        if (tail === sh) { chain.push(...s.slice(1)); used[j] = 1; changed = true; break; }
        if (tail === st) { chain.push(...s.slice(0, -1).reverse()); used[j] = 1; changed = true; break; }
        if (head === st) { chain = s.slice(0, -1).concat(chain); used[j] = 1; changed = true; break; }
        if (head === sh) { chain = s.slice(1).reverse().concat(chain); used[j] = 1; changed = true; break; }
      }
    }
    if (chain.length >= 4 && k(chain[0]) === k(chain[chain.length - 1])) {
      rings.push(chain);
    }
  }
  return rings;
}

async function fetchOsmSource(iso, iso2, osmLvl) {
  fs.mkdirSync(CACHE, { recursive: true });
  const geoFile = path.join(CACHE, iso + '_OSM' + osmLvl + '.geojson');
  if (fs.existsSync(geoFile)) {
    return {
      meta: { boundaryYearRepresented: 2026, boundaryLicense: 'OpenStreetMap · ODbL' },
      fc: JSON.parse(fs.readFileSync(geoFile, 'utf8'))
    };
  }
  const q = `[out:json][timeout:90];area["ISO3166-1"="${iso2}"][admin_level="2"]->.a;relation["boundary"="administrative"]["admin_level"="${osmLvl}"](area.a);out geom;`;
  let data = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const r = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      body: 'data=' + encodeURIComponent(q),
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json',
        'User-Agent': 'ratthai-kaona-adm2-builder/1.0'
      }
    });
    if (r.status === 429 || r.status === 504) {
      await new Promise(x => setTimeout(x, 6000 * (attempt + 1)));
      continue;
    }
    if (!r.ok) throw new Error(iso2 + ' Overpass HTTP ' + r.status);
    data = await r.json();
    break;
  }
  if (!data) throw new Error(iso2 + ' Overpass failed after retries');

  const features = [];
  for (const el of data.elements || []) {
    if (el.type !== 'relation' || !el.members) continue;
    const tags = el.tags || {};
    const name = String(tags['name:en'] || tags.name || tags.official_name || '').trim();
    if (!name) continue;
    const outers = stitchOsmWays(el.members.filter(m => m.type === 'way' && m.role !== 'inner'));
    const inners = stitchOsmWays(el.members.filter(m => m.type === 'way' && m.role === 'inner'));
    if (!outers.length) continue;
    const polys = outers.map(o => [o]);
    // ใส่ inner hole เข้า outer ที่ครอบอยู่
    for (const h of inners) {
      const pt = h[0];
      const host = polys.find(p => pointInRing(p[0], pt[0], pt[1]));
      if (host) host.push(h);
    }
    features.push({
      type: 'Feature',
      properties: { shapeName: name },
      geometry: polys.length === 1
        ? { type: 'Polygon', coordinates: polys[0] }
        : { type: 'MultiPolygon', coordinates: polys }
    });
  }
  const fc = { type: 'FeatureCollection', features };
  fs.writeFileSync(geoFile, JSON.stringify(fc), 'utf8');
  return { meta: { boundaryYearRepresented: 2026, boundaryLicense: 'OpenStreetMap · ODbL' }, fc };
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

function formatNum(n, dec) {
  const m = dec === 3 ? 1000 : dec === 2 ? 100 : 10;
  const v = Math.round(n * m) / m;
  return String(v || 0);
}

async function buildCountry(code) {
  const cfg = CATALOG[code];
  if (!cfg) throw new Error('ไม่พบประเทศใน CATALOG: ' + code);

  const geoPath = path.join(ROOT, 'geo', code + '.js');
  if (!fs.existsSync(geoPath)) throw new Error('ไม่มีไฟล์ geo/' + code + '.js');
  const gWin = {};
  new Function('window', fs.readFileSync(geoPath, 'utf8').replace(/^\uFEFF/, ''))(gWin);
  const countryGeo = gWin.EWORLD_COUNTRY_GEO && gWin.EWORLD_COUNTRY_GEO[code];
  if (!countryGeo || !countryGeo.regions || !countryGeo.regions.length) throw new Error('อ่าน regions ของ ' + code + ' ไม่ได้');

  const normStrict = s => String(s || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐðÐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
  const normLoose = s => String(s || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐðÐ]/g, 'd')
    .toLowerCase()
    .replace(/\b(province|region|state|city|municipality|prefecture|governorate|department|territory|autonomous|special|district|thanh pho|tinh|wilayah persekutuan|daerah khusus|daerah istimewa)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, '');
  const regByStrict = new Map();
  const regByLoose = new Map();
  const addKey = (map, k, id) => {
    if (!k) return;
    if (!map.has(k)) map.set(k, id);
    else if (map.get(k) !== id) map.set(k, null); // ซ้ำหลายจังหวัด = กำกวม ห้ามเดา
  };
  for (const r of countryGeo.regions) {
    for (const cand of [r.en, r.local, r.id]) {
      addKey(regByStrict, normStrict(cand), r.id);
      addKey(regByLoose, normLoose(cand), r.id);
    }
  }
  const regGeoms = countryGeo.regions.map(r => ({
    id: r.id,
    bb: r.bb,
    a: r.a || 1,
    rings: parseSvgRings(r.d)
  }));

  const lvl = cfg.lvl || 'ADM2';
  const proj = cfg.wrapEast ? ([lon, lat]) => project([lon < 0 ? lon + 360 : lon, lat]) : project;
  const { meta, fc } = cfg.osmLvl ? await fetchOsmSource(cfg.iso, cfg.iso2, cfg.osmLvl) : await fetchAdm2Source(cfg.iso, lvl);
  const rawFeats = (fc.features || []).filter(f => f && f.geometry && f.geometry.coordinates);

  // แปลงเป็นรายการ polygon (lon/lat) และคำนวณขนาดพื้นที่หลังฉายเพื่อหา eps ที่เหมาะกับประเทศนั้น
  const feats = rawFeats.map((f, idx) => {
    const props = f.properties || {};
    let name = String(props.shapeName || props.Shape_Name || props.NAM_2 || props.ADM2_EN || props.ADM2_NAME || props.NAME_2 || props.Name || props.name || (cfg.u1En + ' ' + (idx + 1))).trim();
    if (name.length > 3 && name === name.toUpperCase() && /[A-Z]{3}/.test(name)) {
      name = name.toLowerCase().replace(/(^|[\s\-\/(])([a-z])/g, (_, a, b) => a + b.toUpperCase());
    }
    const g = f.geometry;
    const rawPolys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
    const polys = rawPolys
      .map(p => p.map(cleanRing).filter(r => r.length >= 3))
      .filter(p => p.length > 0);
    const adm1 = String(props.NAM_1 || props.ADM1_NAME || props.ADM1_EN || props.NAME_1 || props.adm1 || '').trim();
    return { idx, name, adm1, polys };
  }).filter(f => f.polys.length > 0);

  // คำนวณพื้นที่หลังฉายคร่าว ๆ เพื่อเลือก eps แบบปรับตัวตามสเกลประเทศ
  const featScales = feats.map(f => {
    let a = 0;
    for (const p of f.polys) a += Math.abs(ringArea(p[0].map(proj)));
    return Math.sqrt(Math.max(0.0001, a));
  }).sort((a, b) => a - b);
  const medScale = featScales[Math.floor(featScales.length / 2)] || 10;
  const eps = cfg.eps != null ? cfg.eps : Math.max(0.02, Math.min(0.45, medScale * 0.015));
  const dec = cfg.dec != null ? cfg.dec : (eps < 0.07 ? 2 : 1);

  // สร้างกราฟจุดร่วมระหว่างอำเภอที่ติดกัน (ตัดขอบที่จุดแยกแล้วลดจุดครั้งเดียว → ไร้รอยแยก)
  const vKey = p => p[0].toFixed(5) + ',' + p[1].toFixed(5);
  const near = new Map();
  for (const f of feats) {
    for (const p of f.polys) {
      for (const r of p) {
        const n = r.length;
        for (let i = 0; i < n; i++) {
          const k = vKey(r[i]);
          let s = near.get(k);
          if (!s) { s = new Set(); near.set(k, s); }
          s.add(vKey(r[(i + 1) % n]));
          s.add(vKey(r[(i + n - 1) % n]));
        }
      }
    }
  }

  function simplifyRing(ring, curEps) {
    const n = ring.length;
    if (n <= 4) return ring.map(proj);
    let start = -1;
    for (let i = 0; i < n; i++) {
      const s = near.get(vKey(ring[i]));
      if (s && s.size > 2) { start = i; break; }
    }
    const lone = start < 0;
    if (lone) {
      start = 0;
      let bestK = vKey(ring[0]);
      for (let i = 1; i < n; i++) {
        const k = vKey(ring[i]);
        if (k < bestK) { bestK = k; start = i; }
      }
    }
    const pts = ring.slice(start).concat(ring.slice(0, start), [ring[start]]);
    const cuts = [0];
    if (lone) {
      let farI = 1, farD = -1;
      for (let i = 1; i < n; i++) {
        const dx = pts[i][0] - pts[0][0], dy = pts[i][1] - pts[0][1];
        const d = dx * dx + dy * dy;
        if (d > farD) { farD = d; farI = i; }
      }
      cuts.push(farI);
    } else {
      for (let i = 1; i < n; i++) {
        const s = near.get(vKey(pts[i]));
        if (s && s.size > 2) cuts.push(i);
      }
    }
    cuts.push(n);

    const out = [];
    for (let c = 1; c < cuts.length; c++) {
      let arc = pts.slice(cuts[c - 1], cuts[c] + 1);
      if (arc.length < 2) continue;
      const k0 = vKey(arc[0]) + '|' + vKey(arc[1]);
      const k1 = vKey(arc[arc.length - 1]) + '|' + vKey(arc[arc.length - 2]);
      const back = k0 > k1;
      if (back) arc = arc.slice().reverse();
      let simp = rdp(arc.map(proj), curEps);
      if (back) simp.reverse();
      for (let i = 0; i < simp.length - 1; i++) out.push(simp[i]);
    }
    return out;
  }

  const regGeomById = new Map(regGeoms.map(rg => [rg.id, rg]));
  const cBB = [
    Math.min(...regGeoms.map(r => r.bb[0])),
    Math.min(...regGeoms.map(r => r.bb[1])),
    Math.max(...regGeoms.map(r => r.bb[2])),
    Math.max(...regGeoms.map(r => r.bb[3]))
  ];
  const cSpan = Math.max(cBB[2] - cBB[0], cBB[3] - cBB[1]);
  const cPad = Math.max(12, Math.min(800, cSpan * 0.18));
  let skippedFar = 0;
  const inPaddedBB = (rg, x, y) => {
    const w = rg.bb[2] - rg.bb[0], h = rg.bb[3] - rg.bb[1];
    const pad = Math.max(6, Math.min(28, Math.max(w, h) * 0.12));
    return x >= rg.bb[0] - pad && x <= rg.bb[2] + pad && y >= rg.bb[1] - pad && y <= rg.bb[3] + pad;
  };
  const findNameHit = (adm1, x, y) => {
    if (!adm1) return null;
    const hit = regByStrict.get(normStrict(adm1)) || regByLoose.get(normLoose(adm1));
    if (!hit) return null;
    const rg = regGeomById.get(hit);
    return rg && inPaddedBB(rg, x, y) ? hit : null;
  };

  // สร้างรูปย่อของทุกอำเภอก่อน เพื่อตรวจสอบจังหวัดแม่ที่ถูกแยกใหม่ (enclave เช่น เนปิดอว์)
  const built = [];
  for (const f of feats) {
    const polys = f.polys.map(p => {
      const projOuter = p[0].map(proj);
      const a = Math.abs(ringArea(projOuter));
      let rings = p.map(r => simplifyRing(r, eps)).filter(r => r.length >= 3);
      if (!rings.length) rings = p.map(r => simplifyRing(r, eps * 0.25)).filter(r => r.length >= 3);
      if (!rings.length && projOuter.length >= 3) rings = [projOuter];
      return { a, rings };
    }).filter(p => p.rings.length > 0).sort((a, b) => b.a - a.a);

    if (!polys.length) continue;
    const mainA = polys[0].a;
    const minSubA = Math.max(eps * eps * 4, mainA * 0.004);
    const kept = polys.filter((p, k) => k === 0 || p.a >= minSubA);

    const d = kept.flatMap(p => p.rings)
      .map(r => 'M' + r.map(q => formatNum(q[0], dec) + ',' + formatNum(q[1], dec)).join('L') + 'Z')
      .join('');
    const lp = labelPoint(kept[0].rings[0]);
    if (lp[0] < cBB[0] - cPad || lp[0] > cBB[2] + cPad || lp[1] < cBB[1] - cPad || lp[1] > cBB[3] + cPad) {
      skippedFar++;
      continue;
    }
    const cm = dec === 3 ? 100 : dec === 2 ? 10 : 1;
    const cPt = [Math.round(lp[0] * cm) / cm, Math.round(lp[1] * cm) / cm];
    const totA = Math.round(kept.reduce((s, p) => s + p.a, 0) * cm) / cm;
    const nameHit = regGeoms.length > 1 ? findNameHit(f.adm1, lp[0], lp[1]) : null;
    built.push({ name: f.name, d, cPt, lp, totA, nameHit });
  }

  // นับจังหวัดที่ได้รับจับคู่จากชื่อจริง: จังหวัดที่ไม่ได้ชื่อเลย (เช่น เขตเมืองหลวงที่แยกออกภายหลัง) ให้ spatial ชนะ
  const regsWithName = new Set(built.map(b => b.nameHit).filter(Boolean));
  const byReg = {};
  let matchedByName = 0, matchedInside = 0, matchedFallback = 0, seqId = 0;

  for (const b of built) {
    let regId = regGeoms[0].id;
    if (regGeoms.length > 1) {
      let spatialHit = null;
      const hits = [];
      for (const rg of regGeoms) {
        if (b.lp[0] >= rg.bb[0] - 2 && b.lp[0] <= rg.bb[2] + 2 && b.lp[1] >= rg.bb[1] - 2 && b.lp[1] <= rg.bb[3] + 2) {
          if (pointInRingsEvenOdd(rg.rings, b.lp[0], b.lp[1])) hits.push(rg);
        }
      }
      if (hits.length >= 1) {
        hits.sort((a, b2) => a.a - b2.a);
        spatialHit = hits[0].id;
      }
      if (spatialHit && !regsWithName.has(spatialHit)) {
        regId = spatialHit;
        matchedInside++;
      } else if (b.nameHit) {
        regId = b.nameHit;
        matchedByName++;
      } else if (spatialHit) {
        regId = spatialHit;
        matchedInside++;
      } else {
        let bestId = regGeoms[0].id, bestD = Infinity;
        for (const rg of regGeoms) {
          const dSq = minDistToRingsSq(rg.rings, b.lp[0], b.lp[1]);
          if (dSq < bestD) { bestD = dSq; bestId = rg.id; }
        }
        regId = bestId;
        matchedFallback++;
      }
    } else {
      matchedInside++;
    }
    (byReg[regId] = byReg[regId] || []).push({ i: seqId++, n: b.name, d: b.d, c: b.cPt, a: b.totA });
  }

  // เรียงพื้นที่ใหญ่ขึ้นก่อนในแต่ละจังหวัด (ช่วยจัดลำดับป้ายชื่อบนแผนที่)
  for (const k of Object.keys(byReg)) byReg[k].sort((a, b) => b.a - a.a);

  const year = Number(meta.boundaryYearRepresented) || 2020;
  const lic = shortLicense(meta.boundaryLicense);
  const credit = cfg.osmLvl ? `OpenStreetMap ${year} · ODbL` : `geoBoundaries ${lvl} ${year} · ${lic}`;
  const payload = {
    uTh: cfg.uTh,
    uEn: cfg.uEn,
    u1Th: cfg.u1Th,
    u1En: cfg.u1En,
    year,
    credit,
    n: seqId,
    byReg
  };

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const outFile = path.join(OUT_DIR, code + '.js');
  const header = `/* election/world/adm2/${code}.js — ขอบเขตระดับ${cfg.uTh} (${seqId} แห่ง) · ${credit} */`;
  const body = `${header}\nwindow.EWORLD_ADM2=window.EWORLD_ADM2||{};window.EWORLD_ADM2['${code}']=${JSON.stringify(payload)};\n`;
  fs.writeFileSync(outFile, body, 'utf8');

  const rawKB = (Buffer.byteLength(body, 'utf8') / 1024).toFixed(1);
  const gzKB = (zlib.gzipSync(body).length / 1024).toFixed(1);
  const coveredRegs = Object.keys(byReg).length;
  console.log(`${code.padEnd(3)} (${cfg.iso}): ${String(seqId).padStart(4)}/${rawFeats.length} ${cfg.uTh} · แม่ ${coveredRegs}/${regGeoms.length} (ชื่อ ${matchedByName}, ตรง ${matchedInside}, ใกล้สุด ${matchedFallback}${skippedFar ? ", ข้ามโพ้นทะเล " + skippedFar : ""}) · eps=${eps.toFixed(3)} · ${rawKB} KB (gz ${gzKB} KB)`);
}

function writeIndex() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const files = fs.readdirSync(OUT_DIR).filter(f => f.endsWith('.js') && f !== 'index.js').sort();
  const idx = {};
  for (const f of files) {
    const code = f.replace('.js', '');
    const w = {};
    new Function('window', fs.readFileSync(path.join(OUT_DIR, f), 'utf8').replace(/^\uFEFF/, ''))(w);
    const d = w.EWORLD_ADM2 && w.EWORLD_ADM2[code];
    if (!d) continue;
    idx[code] = { src: 'world/adm2/' + f, n: d.n, uTh: d.uTh, uEn: d.uEn };
  }
  const out = `/* Registry of ADM2 (district/municipality) boundary layers (lazy-loaded on demand) */\nwindow.EWORLD_ADM2_INDEX = ${JSON.stringify(idx, null, 2)};\n`;
  fs.writeFileSync(path.join(OUT_DIR, 'index.js'), out, 'utf8');
  console.log(`\nอัปเดต adm2/index.js เรียบร้อย (${Object.keys(idx).length} ประเทศ)`);
}

async function main() {
  const args = process.argv.slice(2);
  let codes = [];
  if (args[0] === '--group' || args[0] === '-g') {
    const gNum = Number(args[1]);
    codes = Object.keys(CATALOG).filter(k => CATALOG[k].g === gNum);
    if (!codes.length) throw new Error('ไม่มีกลุ่มหมายเลข ' + args[1]);
  } else if (args.length) {
    codes = args;
  } else {
    codes = Object.keys(CATALOG);
  }
  for (const code of codes) await buildCountry(code);
  writeIndex();
}

main().catch(err => { console.error(err); process.exit(1); });
