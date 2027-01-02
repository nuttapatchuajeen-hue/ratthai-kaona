// โมเดล 3 มิติของอาคารหลังที่ 2: HM-02 อาคารหอพัก 3 ชั้น 18 ห้อง (Dormitory 18-Unit 3F)
// ดีไซน์ร่วมสมัย: ผนังข้างลายแถบตั้งสลับโทนสี + แผงฉลุสีดำแนวตั้ง 3 แถว + กันสาดชั้น 1 + หอบันไดและแท็งก์น้ำดาดฟ้า
import * as THREE from 'three';
import { Kit } from '../kit.js';
import { textures } from '../materials.js';
import { plants } from '../site.js';
import { Y1, Y2, Y3, YR, YEAVE, YPEAK, YTOWER, yRoof2, GX, GZ, META, PARTS, ENGINEERING, LAYER_META } from './hm02-data.js';
import { SHEETS, renderBlueprint, project3DToSheet, PLAN_SCALE, ELEV_SCALE } from './hm02-blueprint.js';

export { META, PARTS, ENGINEERING, LAYER_META, SHEETS, renderBlueprint, project3DToSheet, PLAN_SCALE, ELEV_SCALE };

const FLOORS = [Y1, Y2, Y3];

export function build(k) {
  buildStructure(k);
  buildArchitecture(k);
  buildInterior(k);
  buildWater(k);
  buildDrain(k);
  buildElectrical(k);
  buildHVAC(k);
}

// 1. โครงสร้าง คสล. 3 ชั้น + เสาเข็ม 32 จุด + โครงถักหลังคาเหล็ก 7 ช่วง
function buildStructure(k) {
  k.use('st', 'struct');

  // เสาเข็ม 32 ต้น + ฐานราก F1/F2 + ตอม่อ
  for (const x of GX) {
    for (const z of GZ) {
      k.tag('struct-pile');
      k.box('conc', x - 0.16, -4.2, z - 0.16, x + 0.16, -1.1, z + 0.16);
      k.tag('struct-footing');
      k.box('concL', x - 0.52, -1.1, z - 0.52, x + 0.52, -0.52, z + 0.52);
      k.box('concL', x - 0.16, -0.52, z - 0.16, x + 0.16, 0.45, z + 0.16);
    }
  }

  // คานคอดิน GB1
  k.tag('struct-footing');
  for (const z of GZ) k.box('concL', GX[0] - 0.14, -0.1, z - 0.125, GX[7] + 0.14, 0.45, z + 0.125);
  for (const x of GX) k.box('concL', x - 0.125, -0.1, GZ[0] - 0.14, x + 0.125, 0.45, GZ[3] + 0.14);

  // เสาหลัก C1 (28×28 ซม.) 32 ต้น (กริด 7–8 สูงถึงหอแท็งก์น้ำ YTOWER)
  k.tag('struct-column');
  for (const x of GX) {
    const topY = x >= 8.4 ? YTOWER : YR;
    for (const z of GZ) {
      k.box('concL', x - 0.14, 0.45, z - 0.14, x + 0.14, topY, z + 0.14);
    }
  }

  // คานชั้น 2, ชั้น 3 และคานอเส
  for (const yB of [Y2 - 0.45, Y3 - 0.45, YR - 0.42]) {
    for (const z of GZ) k.box('concL', GX[0] - 0.14, yB, z - 0.125, GX[7] + 0.14, yB + 0.4, z + 0.125);
    for (const x of GX) k.box('concL', x - 0.125, yB, GZ[0] - 0.14, x + 0.125, yB + 0.4, GZ[3] + 0.14);
  }
  // คานดาดฟ้าหอแท็งก์น้ำ (กริด 7–8)
  for (const z of GZ) k.box('concL', 8.26, YTOWER - 0.35, z - 0.125, 11.74, YTOWER, z + 0.125);
  for (const x of [8.4, 11.6]) k.box('concL', x - 0.125, YTOWER - 0.35, -4.74, x + 0.125, YTOWER, 4.74);

  // พื้นโครงสร้าง คสล. ชั้น 1–3 + ดาดฟ้าหอแท็งก์ (เจาะช่องบันไดจริงที่ X: 8.6..11.4, Z: -2.6..2.6)
  k.tag('struct-slab');
  k.box('conc', -10.9, 0.44, -4.7, 11.7, Y1 - 0.02, 4.7);
  for (const yf of [Y2, Y3]) {
    k.slab('conc', -10.9, -4.7, 11.7, 4.7, yf - 0.16, yf - 0.02, [[8.6, -2.6, 11.4, 2.6]]);
  }
  // พื้นดาดฟ้าหอบันไดรับแท็งก์น้ำ 6,000L
  k.slab('conc', 8.25, -4.75, 11.75, 4.75, YR - 0.16, YR, [[8.6, -1.6, 11.4, 2.2]]);
  k.box('conc', 8.25, YTOWER - 0.16, -4.75, 11.75, YTOWER, 4.75);

  // โครงถักหลังคาเหล็ก 7 ช่วง (กริด 1–7)
  k.tag('struct-truss');
  for (let i = 0; i < 7; i++) {
    const x = GX[i];
    k.box('steel', x - 0.05, YR, -4.7, x + 0.05, YR + 0.12, 4.7);
    k.cyl('steel', [x, yRoof2(-5.2) - 0.08, -5.2], [x, YPEAK - 0.1, 0], 0.06, 6);
    k.cyl('steel', [x, yRoof2(5.2) - 0.08, 5.2], [x, YPEAK - 0.1, 0], 0.06, 6);
    k.cyl('steel', [x, YR + 0.1, 0], [x, YPEAK - 0.12, 0], 0.05, 6);
    for (const s of [-1, 1]) {
      k.cyl('steel', [x, YR + 0.1, s * 2.3], [x, yRoof2(2.3) - 0.1, s * 2.3], 0.04, 6);
      k.cyl('steel', [x, YR + 0.1, 0], [x, yRoof2(2.3) - 0.1, s * 2.3], 0.035, 6);
    }
  }
  // อกไก่และแปเหล็ก
  k.box('steel', -11.35, YPEAK - 0.14, -0.06, 8.55, YPEAK - 0.04, 0.06);
  for (const pz of [-4.8, -3.6, -2.4, -1.2, 1.2, 2.4, 3.6, 4.8]) {
    const py = yRoof2(pz) - 0.04;
    k.box('steel', -11.35, py - 0.03, pz - 0.025, 8.55, py + 0.03, pz + 0.025);
  }
}

// 2. สถาปัตยกรรม (arch) — เอกลักษณ์อาคารหอพัก 3 ชั้น 18 ห้องตามภาพอ้างอิง
function buildArchitecture(k) {
  k.use('st', 'arch');

  const winFrame = (tag, axis, fixed, a0, a1, y0, y1) => {
    k.tag(tag);
    const f = 0.05;
    if (axis === 'x') {
      k.box('frame', a0, y0, fixed - 0.055, a1, y0 + f, fixed + 0.055);
      k.box('frame', a0, y1 - f, fixed - 0.055, a1, y1, fixed + 0.055);
      k.box('frame', a0, y0, fixed - 0.055, a0 + f, y1, fixed + 0.055);
      k.box('frame', a1 - f, y0, fixed - 0.055, a1, y1, fixed + 0.055);
      k.box('glass', a0 + f, y0 + f, fixed - 0.012, a1 - f, y1 - f, fixed + 0.012);
    } else {
      k.box('frame', fixed - 0.055, y0, a0, fixed + 0.055, y0 + f, a1);
      k.box('frame', fixed - 0.055, y1 - f, a0, fixed + 0.055, y1, a1);
      k.box('frame', fixed - 0.055, y0, a0, fixed + 0.055, y1, a0 + f);
      k.box('frame', fixed - 0.055, y0, a1 - f, fixed + 0.055, y1, a1);
      k.box('glass', fixed - 0.012, y0 + f, a0 + f, fixed + 0.012, y1 - f, a1 - f);
    }
  };

  // ฐานบัวล่างสีเทาอุ่นรอบอาคาร (Plinth y: 0.0..0.60)
  k.tag('arch-wall-ext');
  k.box('stuccoDark', -10.92, 0.0, -4.72, 11.72, Y1, 4.72);

  // ผนังแต่ละชั้น (ชั้น 1–3)
  FLOORS.forEach((yf) => {
    const yt = yf + 2.95;

    // ผนังหน้าห้องพัก (Z = +2.8) เจาะประตูไม้ + หน้าต่างจริงครบทั้ง 6 ห้อง/ชั้น
    const frontOps = [];
    for (let i = 0; i < 6; i++) {
      const x0 = GX[i];
      frontOps.push([x0 + 0.38, x0 + 1.28, yf, yf + 2.15]);     // ประตูห้อง
      frontOps.push([x0 + 1.55, x0 + 2.82, yf + 0.85, yf + 2.15]); // หน้าต่างห้อง
    }
    k.tag('arch-wall-ext');
    k.wall('stucco', 'x', 2.8, -10.8, 8.4, yf, yt, 0.16, frontOps);

    // ประตูไม้และหน้าต่างอลูมิเนียมสีดำทั้ง 6 ห้อง/ชั้น (รวม 18 ชุด)
    for (let i = 0; i < 6; i++) {
      const x0 = GX[i];
      k.tag('arch-doors-wins');
      k.box('doorWood', x0 + 0.4, yf, 2.75, x0 + 1.26, yf + 2.12, 2.84);
      k.box('steel', x0 + 1.14, yf + 0.96, 2.84, x0 + 1.2, yf + 1.08, 2.88);
      winFrame('arch-doors-wins', 'x', 2.8, x0 + 1.55, x0 + 2.82, yf + 0.85, yf + 2.15);
    }

    // ผนังหลังอาคาร (Z = -4.6) เจาะช่องหน้าต่างห้องน้ำ + ช่องซักล้างทั้ง 6 ห้อง
    const rearOps = [];
    for (let i = 0; i < 6; i++) {
      const x0 = GX[i];
      rearOps.push([x0 + 0.7, x0 + 2.45, yf + 1.25, yf + 2.35]);
    }
    k.tag('arch-wall-ext');
    k.wall('stucco', 'x', -4.6, -10.8, 11.6, yf, yt, 0.16, rearOps);
    for (let i = 0; i < 6; i++) {
      const x0 = GX[i];
      winFrame('arch-doors-wins', 'x', -4.6, x0 + 0.7, x0 + 2.45, yf + 1.25, yf + 2.35);
    }

    // ผนังซ้ายสุด (X = -10.8) & ผนังขวาสุด (X = +11.6)
    k.tag('arch-wall-ext');
    k.wall('stucco', 'z', -10.8, -4.6, 2.8, yf, yt, 0.18, []);
    k.wall('stucco', 'z', 11.6, -4.6, 4.6, yf, yt, 0.18, [[0.8, 2.8, yf + 1.0, yf + 2.2]]);
    winFrame('arch-doors-wins', 'z', 11.6, 0.8, 2.8, yf + 1.0, yf + 2.2);

    // ผนังด้านหน้าหอบันได (กริด 7–8, Z = +4.6) ชั้น 2–3 มีหน้าต่างกระจกโถงบันได, ชั้น 1 เป็นช่องทางเข้าล็อบบี้
    if (yf === Y1) {
      k.tag('arch-wall-ext');
      k.wall('stucco', 'x', 4.6, 8.4, 11.6, yf, yt, 0.16, [[8.75, 11.25, yf, yf + 2.45]]);
      k.tag('arch-doors-wins');
      k.box('frame', 8.75, yf, 4.55, 11.25, yf + 2.45, 4.65);
      k.box('glass', 8.82, yf + 0.06, 4.59, 11.18, yf + 2.38, 4.62);
    } else {
      k.tag('arch-wall-ext');
      k.wall('stucco', 'x', 4.6, 8.4, 11.6, yf, yt, 0.16, [[9.3, 10.7, yf + 0.9, yf + 2.2]]);
      winFrame('arch-doors-wins', 'x', 4.6, 9.3, 10.7, yf + 0.9, yf + 2.2);
    }

    // ราวกันตกเหล็กซี่ตั้งสีดำหน้าทางเดิน (Z = +4.55) ครบทั้ง 3 ชั้น
    k.tag('arch-walkway');
    k.box('frame', -10.7, yf + 0.98, 4.52, 8.35, yf + 1.05, 4.62);
    k.box('frame', -10.7, yf + 0.12, 4.54, 8.35, yf + 0.18, 4.6);
    for (let rx = -10.6; rx <= 8.3; rx += 0.24) {
      k.box('frame', rx - 0.016, yf + 0.15, 4.55, rx + 0.016, yf + 1.0, 4.59);
    }
    // ราวกันตกข้างทางเดินฝั่งซ้าย (X = -10.75, Z: 2.8..4.6)
    k.box('frame', -10.8, yf + 0.98, 2.8, -10.7, yf + 1.05, 4.62);
    for (let rz = 2.95; rz <= 4.5; rz += 0.24) {
      k.box('frame', -10.77, yf + 0.15, rz - 0.016, -10.73, yf + 1.0, rz + 0.016);
    }

    // คิ้วแนวนอนคั่นชั้นสีเทาอุ่น
    k.tag('arch-facade-strip');
    k.box('stuccoDark', -10.95, yf - 0.12, -4.74, 11.75, yf + 0.04, 4.74);
  });

  // ผนังตกแต่งลายแถบแนวตั้งสลับโทนสีด้านข้างซ้าย (X = -10.92) & ขวา (X = +11.72) เหมือนภาพอ้างอิง
  k.tag('arch-facade-strip');
  const stripMats = ['stucco', 'concL', 'stuccoDark', 'stucco', 'concL', 'stucco', 'stuccoDark'];
  FLOORS.forEach((yf, fi) => {
    for (let i = 0; i < 12; i++) {
      const z0 = -4.6 + i * 0.61;
      const m = stripMats[(i + fi * 2) % stripMats.length];
      k.box(m, -10.94, yf + 0.06, z0 + 0.02, -10.87, yf + 2.88, z0 + 0.59);
      k.box(m, 11.67, yf + 0.06, z0 + 0.02, 11.74, yf + 2.88, z0 + 0.59);
    }
  });

  // แผงฉลุลายเหล็กสีดำแนวตั้ง 3 แถวในกรอบคอนกรีตสีเทาอุ่นด้านหน้า (เอกลักษณ์หอพักในภาพ!)
  const screenCenters = [-10.25, -1.2, 7.9];
  for (const sx of screenCenters) {
    k.tag('arch-screen');
    // กรอบเสาคอนกรีตสีเทาอุ่นล้อมเต็มความสูง 3 ชั้น
    k.box('stuccoDark', sx - 0.62, Y1, 4.56, sx - 0.44, YR + 0.15, 4.82);
    k.box('stuccoDark', sx + 0.44, Y1, 4.56, sx + 0.62, YR + 0.15, 4.82);
    k.box('stuccoDark', sx - 0.62, YR - 0.05, 4.56, sx + 0.62, YR + 0.25, 4.82);
    // กรอบเหล็กดำ + ลวดลายฉลุใบไม้/เส้นสายเรขาคณิต
    k.box('frame', sx - 0.44, Y1, 4.62, sx + 0.44, Y1 + 0.06, 4.74);
    for (let sy = Y1 + 0.22; sy < YR - 0.15; sy += 0.34) {
      k.box('frame', sx - 0.42, sy, 4.65, sx + 0.42, sy + 0.04, 4.71);
      k.cyl('frame', [sx - 0.4, sy, 4.68], [sx, sy + 0.28, 4.68], 0.022, 5);
      k.cyl('frame', [sx + 0.4, sy, 4.68], [sx, sy + 0.28, 4.68], 0.022, 5);
    }
    k.box('frame', sx - 0.025, Y1, 4.65, sx + 0.025, YR, 4.71);
  }

  // กันสาดคอนกรีตยื่นหน้าทางเดินชั้น 1 (ระดับ +3.55..+3.72)
  k.tag('arch-canopy');
  k.box('stucco', -10.9, 3.55, 4.6, 11.7, 3.74, 5.95);
  k.box('fascia', -10.95, 3.53, 5.88, 11.75, 3.76, 6.0);

  // บันไดทางขึ้นหลักหน้าล็อบบี้ (4 ขั้น กว้าง 3.20 ม.)
  k.tag('arch-steps');
  for (let i = 0; i < 4; i++) {
    const h = ((4 - i) / 4) * Y1;
    k.box('concL', 8.35, 0, 4.65 + i * 0.34, 11.55, h, 4.99 + i * 0.34);
  }

  // หอบันไดและดาดฟ้าแท็งก์น้ำปีกขวา (สูง +9.90 ถึง +12.65 ม.)
  k.tag('arch-tower');
  k.wall('stucco', 'x', 4.6, 8.4, 11.6, YR, YTOWER, 0.18, []);
  k.wall('stucco', 'x', -4.6, 8.4, 11.6, YR, YTOWER, 0.18, []);
  k.wall('stucco', 'z', 11.6, -4.6, 4.6, YR, YTOWER, 0.18, [[-2.4, 2.4, YR + 0.4, YTOWER - 0.4]]);
  k.wall('stucco', 'z', 8.4, -4.6, 4.6, YR, YTOWER, 0.18, []);
  k.box('stuccoDark', 8.2, YTOWER - 0.08, -4.8, 11.82, YTOWER + 0.28, 4.82); // บัวกันตกดาดฟ้าหอบันได

  // หน้าจั่วซ้าย + หลังคาเมทัลชีทสีเทาเข้มเหนืออาคารหลัก (X: -11.55 .. +8.55)
  k.tag('arch-wall-ext');
  k.gableX('stucco', -10.89, -10.71, -4.6, 0, 4.6, YR - 0.05, YPEAK - 0.05);
  k.tag('arch-roof-main');
  k.slopeZ('rooftile', -11.55, 8.55, -5.4, 0.0, YEAVE, YPEAK, 0.15);
  k.slopeZ('rooftile', -11.55, 8.55, 5.4, 0.0, YEAVE, YPEAK, 0.15);
  k.box('fascia', -11.6, YPEAK + 0.06, -0.14, 8.6, YPEAK + 0.22, 0.14);
  k.box('fascia', -11.6, YEAVE - 0.08, 5.34, 8.6, YEAVE + 0.14, 5.46);
  k.box('fascia', -11.6, YEAVE - 0.08, -5.46, 8.6, YEAVE + 0.14, -5.34);
  k.slopeZ('fascia', -11.62, -11.5, -5.44, 0.0, YEAVE - 0.1, YPEAK - 0.06, 0.26);
  k.slopeZ('fascia', -11.62, -11.5, 0.0, 5.44, YPEAK - 0.06, YEAVE - 0.1, 0.26);
}

// 3. ภายใน 18 ห้องพัก (เฟอร์นิเจอร์ครบทุกห้อง) + บันได คสล. 3 ชั้น
function buildInterior(k) {
  k.use('st', 'fit');
  const floorTags = ['fit-rooms-f1', 'fit-rooms-f2', 'fit-rooms-f3'];

  FLOORS.forEach((yf, fi) => {
    const tag = floorTags[fi];
    k.tag(tag);
    // พื้นกระเบื้องทางเดิน & ห้องพัก
    k.box('tile', -10.7, yf - 0.02, 2.8, 11.5, yf + 0.015, 4.55);
    k.box('wood', -10.7, yf - 0.02, -2.8, 8.35, yf + 0.015, 2.75);
    k.box('tile', -10.7, yf - 0.02, -4.55, 8.35, yf + 0.015, -2.8);

    // ผนังกั้นระหว่าง 6 ห้อง & ผนังห้องน้ำด้านหลัง
    for (let i = 1; i <= 6; i++) {
      k.wall('wallInt', 'z', GX[i], -4.55, 2.75, yf, yf + 2.85, 0.12, []);
    }
    for (let i = 0; i < 6; i++) {
      const x0 = GX[i], x1 = GX[i + 1];
      k.wall('wallInt', 'x', -2.8, x0 + 0.06, x1 - 0.06, yf, yf + 2.85, 0.1, [[x0 + 0.35, x0 + 1.1, yf, yf + 2.05]]);
      // เตียง 5 ฟุต + หมอน + โต๊ะทำงาน + ตู้เสื้อผ้า ในทุกห้อง (ครบทั้ง 18 ห้อง!)
      const bx = x0 + 1.15;
      k.box('walnut', bx, yf + 0.02, -1.65, bx + 1.65, yf + 0.32, 0.35);
      k.box('bedlinen', bx + 0.05, yf + 0.32, -1.6, bx + 1.6, yf + 0.56, 0.3);
      k.box('pillow', bx + 0.25, yf + 0.56, -1.52, bx + 1.4, yf + 0.72, -1.12);
      k.box('walnut', x0 + 0.18, yf + 0.02, 0.45, x0 + 0.72, yf + 2.05, 1.85); // ตู้เสื้อผ้า
      k.box('walnut', bx + 0.2, yf + 0.72, 1.95, bx + 1.45, yf + 0.78, 2.55);   // โต๊ะอ่านหนังสือ
    }

    // บันได U-Shape คสล. ขึ้นจากชั้นนี้สู่ชั้นถัดไป (ที่กริด 7–8, X: 8.65..11.35)
    k.tag('fit-stair-tower');
    const stepH = 3.10 / 16;
    for (let s = 0; s < 8; s++) {
      const z1 = 2.0 - s * 0.3;
      const yTop = yf + (s + 1) * stepH;
      k.box('concL', 8.68, yTop - 0.08, z1 - 0.3, 9.95, yTop, z1);
    }
    const yMid = yf + 8 * stepH;
    k.box('concL', 8.68, yMid - 0.1, -2.1, 11.32, yMid, -0.4);
    for (let s = 0; s < 8; s++) {
      const z0 = -0.4 + s * 0.3;
      const yTop = yMid + (s + 1) * stepH;
      k.box('concL', 10.05, yTop - 0.08, z0, 11.32, yTop, z0 + 0.3);
    }
    k.cyl('steel', [10.0, yf + 0.95, 2.0], [10.0, yMid + 0.95, -0.4], 0.028, 6);
    k.cyl('steel', [10.0, yMid + 0.95, -0.4], [10.0, yf + 3.1 + 0.95, 2.0], 0.028, 6);
  });
}

// 4. ระบบประปาอาคาร 18 ห้อง (ใต้ดิน → สูบขึ้นถังดาดฟ้า 6,000L → จ่ายลง 18 มิเตอร์)
function buildWater(k) {
  k.use('st', 'water');

  // ท่อเมนถนน + ถังน้ำใต้ดิน 6,000L + ปั๊มสูบขึ้นดาดฟ้า
  k.tag('w-ug-tank');
  k.pipe('cold', [[-16, -0.8, 13.5], [16, -0.8, 13.5]], 0.1, 8);
  k.pipe('cold', [[12.6, -0.8, 13.5], [12.6, -0.8, -6.2], [10.0, -0.8, -6.2]], 0.048, 8);
  k.box('tank', 8.4, -2.0, -7.2, 11.6, -0.1, -5.2);
  k.box('bluePump', 8.6, 0.05, -5.6, 9.3, 0.55, -5.05);
  k.box('bluePump', 9.5, 0.05, -5.6, 10.2, 0.55, -5.05);

  // ท่อส่งน้ำขึ้นดาดฟ้า (Riser) → ถังน้ำดาดฟ้า 3,000L × 2 ใบ + Booster Pump
  k.tag('w-roof-tank');
  k.pipe('cold', [[9.1, 0.55, -5.2], [9.1, 0.55, -4.3], [9.1, YR + 2.1, -4.3], [9.4, YR + 2.1, -2.6]], 0.05, 8);
  k.cyl('tank', [9.35, YR + 0.1, -2.6], [9.35, YR + 2.1, -2.6], 0.72, 16);
  k.cyl('tank', [10.75, YR + 0.1, -2.6], [10.75, YR + 2.1, -2.6], 0.72, 16);
  k.box('bluePump', 9.6, YR + 0.08, -1.1, 10.4, YR + 0.55, -0.5);

  // ท่อจ่ายลง (Down-feed) เข้าชั้น 1–3 + มิเตอร์แยก 18 ห้อง
  k.tag('w-submeters');
  k.pipe('cold', [[10.0, YR + 0.55, -0.8], [8.55, YR + 0.55, -2.85], [8.55, Y1 + 2.6, -2.85]], 0.048, 8);
  FLOORS.forEach((yf) => {
    const yp = yf + 2.68;
    k.pipe('cold', [[8.55, yp, -2.85], [-9.2, yp, -2.85]], 0.032, 6);
    for (let i = 0; i < 6; i++) {
      const xm = GX[i] + 1.6;
      k.box('meter', xm - 0.12, yp - 0.1, -2.95, xm + 0.12, yp + 0.08, -2.75);
      k.pipe('cold', [[xm, yp, -2.85], [xm, yp, -4.2], [xm, yf + 1.1, -4.2]], 0.02, 5);
    }
  });

  // สุขภัณฑ์ & เครื่องทำน้ำอุ่นในห้องน้ำทั้ง 18 ห้อง
  k.tag('w-fixtures');
  FLOORS.forEach((yf) => {
    for (let i = 0; i < 6; i++) {
      const x0 = GX[i];
      k.box('white', x0 + 0.45, yf, -4.45, x0 + 0.9, yf + 0.72, -4.15); // WC
      k.box('marble', x0 + 1.35, yf + 0.76, -4.48, x0 + 1.95, yf + 0.84, -4.05); // อ่างล้างหน้า
      k.box('white', x0 + 2.45, yf + 1.65, -4.5, x0 + 2.75, yf + 2.02, -4.38);   // เครื่องทำน้ำอุ่น
      k.pipe('hot', [[x0 + 2.6, yf + 1.65, -4.42], [x0 + 2.6, yf + 1.35, -4.42], [x0 + 2.25, yf + 1.35, -4.42], [x0 + 2.25, yf + 2.1, -4.42]], 0.015, 5);
    }
  });
}

// 5. ระบบระบายน้ำ & บำบัด 6,000L (3 ช่องชาฟท์คู่ห้องน้ำ) + รางน้ำฝน
function buildDrain(k) {
  k.use('st', 'drain');
  // 3 ช่องชาฟท์ดิ่งที่รอยต่อคู่ห้อง (1-2: X=-7.6, 3-4: X=-1.2, 5-6: X=+5.2)
  const shafts = [-7.6, -1.2, 5.2];
  k.tag('drain-shafts');
  for (const sx of shafts) {
    k.pipe('soil', [[sx - 0.16, Y3 + 0.1, -4.25], [sx - 0.16, -0.65, -4.25], [sx - 0.16, -0.65, -6.6]], 0.065, 8);
    k.pipe('waste', [[sx + 0.16, Y3 + 0.1, -4.25], [sx + 0.16, -0.55, -4.25], [sx + 0.16, -0.55, -6.2]], 0.048, 8);
    k.pipe('vent', [[sx, Y1, -4.25], [sx, YR + 1.4, -4.25]], 0.034, 6);
    for (const yf of FLOORS) {
      k.pipe('soil', [[sx - 1.4, yf - 0.22, -4.25], [sx + 1.4, yf - 0.22, -4.25]], 0.045, 6);
    }
  }

  // ถังบำบัดรวม 6,000L ใต้ดินด้านหลัง + ท่อระบายออกถนน
  k.tag('drain-wwtp');
  k.pipe('soil', [[-7.76, -0.65, -6.6], [5.04, -0.65, -6.6]], 0.075, 8);
  k.cyl('septic', [-1.2, -2.1, -6.6], [-1.2, -0.15, -6.6], 1.15, 18);
  k.cyl('manhole', [-1.2, -0.15, -6.6], [-1.2, 0.12, -6.6], 0.32, 12);
  k.pipe('waste', [[-1.2, -0.75, -6.6], [-12.5, -0.75, -6.6], [-12.5, -0.9, 13.0], [16, -0.95, 13.0]], 0.07, 8);

  // รางน้ำฝนยาว 20 ม. + ท่อดิ่ง 4 มุม
  k.tag('drain-gutter');
  k.box('rain', -11.58, YEAVE - 0.12, 5.42, 8.58, YEAVE - 0.01, 5.54);
  k.box('rain', -11.58, YEAVE - 0.12, -5.54, 8.58, YEAVE - 0.01, -5.42);
  for (const [gx, gz] of [[-11.4, 5.48], [8.4, 5.48], [-11.4, -5.48], [8.4, -5.48]]) {
    const wx = gx < 0 ? -10.85 : 8.35, wz = Math.sign(gz) * 4.65;
    k.pipe('rain', [[gx, YEAVE - 0.06, gz], [wx, 9.3, wz], [wx, -0.2, wz]], 0.055, 8);
  }
}

// 6. ระบบไฟฟ้า MDB 3 เฟส 18 มิเตอร์ โซลาร์ส่วนกลาง 8.8 kW & ระบบล่อฟ้า
function buildElectrical(k) {
  k.use('st', 'elec');

  // เมน 3 เฟสใต้ดินเข้าตู้ MDB & แผงมิเตอร์ 18 ห้องที่โถงชั้น 1
  k.tag('elec-mdb');
  k.pipe('power', [[-16, -0.65, 12.6], [16, -0.65, 12.6]], 0.05, 8);
  k.pipe('power', [[9.2, -0.65, 12.6], [9.2, -0.65, 1.5], [8.65, 1.6, 1.5]], 0.04, 6);
  k.box('grayBox', 8.52, 1.2, 0.7, 8.78, 2.55, 2.35);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 6; c++) {
      k.box('meter', 8.77, 1.32 + r * 0.38, 0.8 + c * 0.25, 8.84, 1.58 + r * 0.38, 0.98 + c * 0.25);
    }
  }

  // รางสายไฟหลักขึ้นชั้น 2–3 + ตู้ DB ประจำชั้น + ดาวน์ไลท์ทางเดินและห้องพัก
  k.tag('elec-riser');
  k.pipe('power', [[8.65, 2.55, 1.5], [8.65, 2.55, 3.6], [8.65, Y3 + 2.75, 3.6]], 0.036, 6);
  FLOORS.forEach((yf) => {
    const yc = yf + 2.75;
    k.box('grayBox', 8.54, yf + 1.5, 3.35, 8.74, yf + 2.05, 3.85);
    k.pipe('power', [[8.65, yc, 3.6], [-9.6, yc, 3.6]], 0.025, 6);
    for (let i = 0; i < 6; i++) {
      const xc = GX[i] + 1.6;
      k.cyl('lamp', [xc, yc - 0.05, 3.65], [xc, yc, 3.65], 0.12, 8); // ไฟทางเดิน
      k.cyl('lamp', [xc, yc - 0.05, 0.0], [xc, yc, 0.0], 0.13, 8);   // ไฟกลางห้อง
    }
  });

  // โซลาร์รูฟท็อป 16 แผง (2 แถว × 8 แผง) ฝั่งทิศใต้
  k.tag('elec-solar');
  for (const [z0, z1] of [[0.85, 2.45], [2.65, 4.25]]) {
    const y0 = yRoof2(z0) + 0.21;
    const y1 = yRoof2(z1) + 0.21;
    for (let i = 0; i < 8; i++) {
      const x0 = -9.9 + i * 2.15;
      k.slopeZ('solar', x0, x0 + 1.98, z0, z1, y0, y1, 0.045);
    }
  }
  k.pipe('solarDc', [[7.2, yRoof2(2.5) + 0.15, 2.5], [8.65, YR - 0.2, 2.5], [8.65, 2.35, 1.5]], 0.025, 6);

  // เสาล่อฟ้าบนยอดหอบันได + สายลงดิน
  k.tag('elec-lightning');
  k.cyl('earth', [11.4, YTOWER, 0.0], [11.4, YTOWER + 1.8, 0.0], 0.028, 8);
  k.pipe('earth', [[11.4, YTOWER, 0.0], [11.82, YTOWER, 0.0], [11.82, -2.2, 0.0]], 0.022, 6);
}

// 7. แอร์ 18 เครื่อง (12,000 BTU × 18) + คอยล์ร้อน 18 ชุดด้านหลังอาคาร
function buildHVAC(k) {
  k.use('st', 'hvac');
  FLOORS.forEach((yf) => {
    for (let i = 0; i < 6; i++) {
      const x0 = GX[i];
      const acX = x0 + 0.26;
      // คอยล์เย็นในแต่ละห้อง
      k.tag('hvac-ac-units');
      k.box('acUnit', acX - 0.14, yf + 2.22, -1.0, acX + 0.14, yf + 2.5, -0.1);
      k.pipe('refrig', [[acX, yf + 2.35, -0.6], [acX, yf + 2.35, -4.85], [x0 + 1.6, yf + 2.35, -4.85], [x0 + 1.6, yf + 1.15, -4.85]], 0.018, 5);
      // คอยล์ร้อนซ่อนระเบียงหลังอาคาร (เรียงแนวตั้ง 3 ชั้น × 6 ชุด = 18 ชุด)
      k.tag('hvac-odu-rear');
      const ox = x0 + 1.6;
      k.box('oduBody', ox - 0.42, yf + 0.82, -5.02, ox + 0.42, yf + 1.42, -4.68);
      k.cyl('dark', [ox - 0.12, yf + 1.12, -5.02], [ox - 0.12, yf + 1.12, -5.05], 0.2, 10);
    }
  });
}

// สภาพแวดล้อมเฉพาะอาคารหอพัก (สนามหญ้ากว้าง ลานคอนกรีตรอบอาคาร ต้นลีลาวดี/เฮลิโคเนีย ตรงตามภาพอ้างอิง)
export function buildSite() {
  const G = new THREE.Group();
  const t = textures();
  const mats = {};
  const gm = (n, o) => (mats[n] = new THREE.MeshStandardMaterial({ roughness: 0.92, ...o }));

  gm('land', { color: '#b7c2aa' });
  gm('grass', { map: t.green, color: '#ffffff', roughness: 0.96 });
  gm('pave', { map: t.pave, color: '#e6e3dc', roughness: 0.88 });
  gm('asphalt', { map: t.asphalt, color: '#ffffff', roughness: 0.86 });
  gm('kerb', { color: '#d4cfc6', roughness: 0.85 });
  gm('line', { color: '#ebe7dc', roughness: 0.8 });
  gm('pole', { color: '#9ca0a5', roughness: 0.82 });
  mats.lampS = new THREE.MeshStandardMaterial({ color: '#fff8e8', emissive: '#ffcf7d', emissiveIntensity: 0 });

  const k = new Kit();
  const b = (...a) => k.box(...a);

  // สนามหญ้าสีเขียวเปิดโล่ง + ลานคอนกรีตรอบอาคารหอพัก + ถนนเข้าโครงการ
  b('land', -280, -0.35, -280, 280, -0.08, 280);
  b('grass', -48, -0.07, -34, 48, 0.01, 22);
  b('pave', -15.5, 0.01, -9.2, 16.5, 0.08, 10.6); // ลานคอนกรีตรอบอาคารและจอดมอเตอร์ไซค์/รถ
  b('kerb', -60, -0.05, 11.4, 60, 0.08, 12.1);
  b('asphalt', -160, -0.06, 12.1, 160, 0.01, 18.2);
  for (let x = -80; x <= 80; x += 6) b('line', x, 0.015, 15.1, x + 2.6, 0.022, 15.22);

  // โคมไฟสนามโครงการ
  for (const px of [-15, 0, 15]) {
    k.cyl('pole', [px, 0, 11.6], [px, 4.6, 11.6], 0.07, 8, 0, 0.05);
    b('lampS', px - 0.14, 4.55, 11.45, px + 0.14, 4.72, 11.75);
  }

  for (const [q, bf] of k.b) {
    const n = q.split('|')[2];
    const m = new THREE.Mesh(k.geo(bf), mats[n]);
    m.receiveShadow = true;
    m.castShadow = n === 'pole';
    m.name = n;
    G.add(m);
  }

  // ต้นไม้และพุ่มไม้ประดับมุมอาคารตามภาพอ้างอิง
  const treeList = [
    ['tree', -17.5, 0.02, 8.5, 1.15],
    ['tree', 19.5, 0.02, -4.5, 1.25],
    ['tree', -19.0, 0.02, -8.5, 1.2],
    ['tree', 18.0, 0.02, 8.2, 1.05],
    ['shrub', -10.8, 0.08, 5.6, 1.0],
    ['shrub', -7.2, 0.08, 5.5, 0.85],
    ['shrub', -3.6, 0.08, 5.5, 0.85],
    ['shrub', 12.4, 0.08, 5.3, 1.05],
    ['shrub', -12.4, 0.08, 5.3, 0.95],
    ['palm', -16.2, 0.02, -2.0, 1.0],
    ['palm', 17.5, 0.02, -10.5, 1.1],
  ];
  const pl = plants(treeList, false);
  G.add(pl);

  const emptyNeighbors = new THREE.Group();
  G.add(emptyNeighbors);
  G.userData = { mats, neighbors: emptyNeighbors, plants: pl, car: null };
  return G;
}