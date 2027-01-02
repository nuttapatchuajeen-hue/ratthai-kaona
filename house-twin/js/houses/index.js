// ทะเบียนแบบอาคารทั้งหมดในระบบ HomeTwin 3D + Blueprint (สร้างทีละหลัง)
import * as hm01 from './hm01-tropical.js';
import * as hm02 from './hm02-dorm.js';
import * as hm03 from './hm03-villa.js';
import * as hm04 from './hm04-nordic.js';

export const HOUSES = [
  {
    id: 'hm01',
    ready: true,
    module: hm01,
    code: hm01.META.code,
    name: hm01.META.name,
    thaiName: hm01.META.thaiName,
    area: hm01.META.area,
    floors: hm01.META.floors,
    beds: hm01.META.beds,
    baths: hm01.META.baths,
    parking: hm01.META.parking,
    accent: '#b45334',
    summary: '4 นอน · 3 น้ำ · โซลาร์ 5.5kW · ชุดแบบ 2D ครบ 8 แผ่น (สถาปัตย์/โครงสร้าง/MEP)',
  },
  {
    id: 'hm02',
    ready: true,
    module: hm02,
    code: hm02.META.code,
    name: hm02.META.name,
    thaiName: hm02.META.thaiName,
    area: hm02.META.area,
    floors: hm02.META.floors,
    beds: hm02.META.beds,
    baths: hm02.META.baths,
    parking: hm02.META.parking,
    accent: '#2c5e7a',
    summary: 'หอพัก 3 ชั้น 18 ห้อง · แผงฉลุ 3 แนว · แท็งก์ดาดฟ้า 6,000L · MDB 18 มิเตอร์ · ชุดแบบ 2D ครบ 8 แผ่น',
  },
  {
    id: 'hm03',
    ready: true,
    module: hm03,
    code: hm03.META.code,
    name: hm03.META.name,
    thaiName: hm03.META.thaiName,
    area: hm03.META.area,
    floors: hm03.META.floors,
    beds: hm03.META.beds,
    baths: hm03.META.baths,
    parking: hm03.META.parking,
    accent: '#0e8599',
    summary: '4 นอน · 5 น้ำ · สระน้ำเกลือ 7.8×4 ม. + ห้องเครื่องสระ · โถง Double Volume · คานยื่น 2.4 ม. · ลิฟต์บ้าน · แบบ CAD 8 แผ่น',
  },
  {
    id: 'hm04',
    ready: true,
    module: hm04,
    code: hm04.META.code,
    name: hm04.META.name,
    thaiName: hm04.META.thaiName,
    area: hm04.META.area,
    floors: hm04.META.floors,
    beds: hm04.META.beds,
    baths: hm04.META.baths,
    parking: hm04.META.parking,
    accent: '#4a5568',
    summary: '3 นอน · 3 น้ำ · จั่วคู่นอร์ดิก 47° โครงเหล็ก H-Beam 8 เฟรม · ชั้นลอย Loft · คอร์ตสวนเซนกลางบ้าน · ERV · แบบ CAD 8 แผ่น',
  },
];

export function getHouseById(id) {
  return HOUSES.find((h) => h.id === id && h.ready) || HOUSES[0];
}
