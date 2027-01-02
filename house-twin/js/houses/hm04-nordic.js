// โมเดล 3 มิติของหลังที่ 4: HM-04 บ้านนอร์ดิกชั้นเดียว-กึ่งลอฟท์ จั่วสูงโครงเหล็ก + คอร์ตสวนกลางบ้าน (Nordic Courtyard 185)
import * as THREE from 'three';
import { Kit } from '../kit.js';
import { textures } from '../materials.js';
import { plants } from '../site.js';
import { Y1, YLOFT, YEAVE, YPEAK, GX, GZ, META, PARTS, ENGINEERING, LAYER_META } from './hm04-data.js';
import { SHEETS, renderBlueprint, project3DToSheet, PLAN_SCALE, ELEV_SCALE } from './hm04-blueprint.js';

export { META, PARTS, ENGINEERING, LAYER_META, SHEETS, renderBlueprint, project3DToSheet, PLAN_SCALE, ELEV_SCALE };

export function build(k) {
  buildStructure(k);
  buildArchitecture(k);
  buildInterior(k);
  buildWater(k);
  buildDrain(k);
  buildElectrical(k);
  buildHVAC(k);
}

// 1. โครงสร้างฐานรากตัว U + พอร์ทัลเฟรมเหล็ก H-Beam จั่วคู่ 8 เฟรม + โครงพื้นชั้นลอย Loft
function buildStructure(k) {
  k.use('st', 'struct');

  // เสาเข็ม I-22 (22 ต้น) + ฐานราก F1 + ตอม่อ (เว้นดินธรรมชาติกลางคอร์ต X: -2.2..+2.2, Z: -1.8..+5.4)
  k.tag('struct-pile');
  const pilePts = [
    // แนว 1 (โรงรถ/ห้องเก็บของ X = -12.6)
    [-12.6, -5.8], [-12.6, -1.8], [-12.6, 1.8], [-12.6, 4.2],
    // แนว 2 & 3 (ปีกจั่วซ้าย X = -7.4, -2.2)
    [-7.4, -5.8], [-7.4, -1.8], [-7.4, 1.8], [-7.4, 5.4],
    [-2.2, -5.8], [-2.2, -1.8], [-2.2, 1.8], [-2.2, 5.4],
    // จุดกึ่งกลางสะพานเชื่อมคอร์ต (X = 0)
    [0.0, -5.8], [0.0, -1.8],
    // แนว 4 & 5 (ปีกจั่วขวา X = +2.2, +7.4)
    [2.2, -5.8], [2.2, -1.8], [2.2, 1.8], [2.2, 5.4],
    [7.4, -5.8], [7.4, -1.8], [7.4, 1.8], [7.4, 5.4],
  ];
  for (const [x, z] of pilePts) {
    k.box('conc', x - 0.11, -3.5, z - 0.11, x + 0.11, -0.95, z + 0.11);
    k.box('concL', x - 0.38, -0.95, z - 0.38, x + 0.38, -0.45, z + 0.38);
    k.box('concL', x - 0.13, -0.45, z - 0.13, x + 0.13, Y1 - 0.05, z + 0.13);
  }

  // คานคอดิน คสล. รูปตัว U โอบคอร์ต + พื้น คสล. ชั้น 1
  for (const z of [-5.8, -1.8]) k.box('concL', -12.7, -0.1, z - 0.1, 7.5, 0.35, z + 0.1);
  for (const z of [1.8, 5.4]) {
    k.box('concL', -7.5, -0.1, z - 0.1, -2.1, 0.35, z + 0.1);
    k.box('concL', 2.1, -0.1, z - 0.1, 7.5, 0.35, z + 0.1);
  }
  for (const x of [-7.4, -2.2, 2.2, 7.4]) k.box('concL', x - 0.1, -0.1, -5.9, x + 0.1, 0.35, 5.5);
  k.box('concL', -12.7, -0.1, -5.9, -12.5, 0.35, 4.3);
  k.box('concL', -12.7, -0.1, 4.1, -7.3, 0.35, 4.3);

  // แผ่นพื้นชั้น 1 คสล. (ปีกซ้าย + สะพานหลัง + ปีกขวา + ห้องเก็บของ)
  k.box('conc', -7.5, 0.28, -5.9, -2.1, Y1 - 0.02, 5.5);
  k.box('conc', -2.1, 0.28, -5.9, 2.1, Y1 - 0.02, -1.7);
  k.box('conc', 2.1, 0.28, -5.9, 7.5, Y1 - 0.02, 5.5);
  k.box('conc', -12.6, 0.28, -5.9, -7.5, Y1 - 0.02, -1.8);

  // พอร์ทัลเฟรมเหล็ก H-Beam 250×125 จั่วคู่ (ปีกซ้าย 4 เฟรม + ปีกขวา 4 เฟรม = 8 เฟรม)
  k.tag('struct-portal');
  const buildPortalWing = (xL, xR) => {
    const xM = (xL + xR) / 2;
    for (const z of GZ) {
      // เสาเหล็ก H-Beam 2 ฝั่ง
      k.box('steelBeam', xL - 0.11, Y1 - 0.05, z - 0.08, xL + 0.11, YEAVE, z + 0.08);
      k.box('steelBeam', xR - 0.11, Y1 - 0.05, z - 0.08, xR + 0.11, YEAVE, z + 0.08);
      // จันทันเหล็กพอร์ทัลเอียง 47° บรรจบที่สันจั่ว
      k.slopeX('steelBeam', xL - 0.06, xM, z - 0.07, z + 0.07, YEAVE - 0.16, YPEAK - 0.18, 0.22);
      k.slopeX('steelBeam', xM, xR + 0.06, z - 0.07, z + 0.07, YPEAK - 0.18, YEAVE - 0.16, 0.22);
    }
    // คานอกไก่สันจั่ว + คานอะเสขอบชายคาเหล็ก
    k.box('steelBeam', xM - 0.07, YPEAK - 0.34, -5.88, xM + 0.07, YPEAK - 0.14, 5.48);
    k.box('steelBeam', xL - 0.08, YEAVE - 0.18, -5.88, xL + 0.08, YEAVE, 5.48);
    k.box('steelBeam', xR - 0.08, YEAVE - 0.18, -5.88, xR + 0.08, YEAVE, 5.48);
    // แปเหล็กหลังคา 4 แถวต่อลาด
    for (const f of [0.22, 0.48, 0.74, 0.94]) {
      const y = YEAVE + f * (YPEAK - YEAVE) - 0.04;
      const xl = xL + f * (xM - xL);
      const xr = xR - f * (xR - xM);
      k.box('steel', xl - 0.04, y, -5.92, xl + 0.04, y + 0.09, 5.52);
      k.box('steel', xr - 0.04, y, -5.92, xr + 0.04, y + 0.09, 5.52);
    }
  };
  buildPortalWing(-7.4, -2.2);
  buildPortalWing(2.2, 7.4);

  // โครงพื้นชั้นลอย Loft เหล็ก H-200 ปีกซ้ายหลัง (X: -7.4..-2.2, Z: -5.8..-1.8, Y = 3.05)
  k.tag('struct-loft-deck');
  k.box('steelBeam', -7.35, YLOFT - 0.22, -1.88, -2.25, YLOFT - 0.02, -1.72);
  k.box('steelBeam', -7.35, YLOFT - 0.22, -5.82, -2.25, YLOFT - 0.02, -5.68);
  for (let x = -6.8; x <= -2.8; x += 1.0) {
    k.box('steelBeam', x - 0.05, YLOFT - 0.18, -5.72, x + 0.05, YLOFT - 0.03, -1.82);
  }
  k.box('conc', -7.32, YLOFT - 0.04, -5.72, -2.28, YLOFT, -1.82);

  // โครงเหล็กสะพานเชื่อมคอร์ต & โรงจอดรถข้างบ้าน
  k.tag('struct-carport-steel');
  // สะพานหลัง (X: -2.2..+2.2, Z: -5.8..-1.8)
  for (const z of [-5.8, -3.8, -1.8]) k.box('steelBeam', -2.2, YEAVE - 0.22, z - 0.07, 2.2, YEAVE - 0.04, z + 0.07);
  k.box('steelBeam', -0.07, Y1 - 0.05, -5.87, 0.07, YEAVE - 0.04, -5.73);
  // โรงจอดรถซ้าย (X: -12.6..-7.4, Z: -5.8..4.2)
  for (const z of [-5.8, -1.8, 1.8, 4.2]) {
    k.box('steelBeam', -12.7, 0.05, z - 0.09, -12.5, 3.25, z + 0.09);
    k.box('steelBeam', -12.7, 3.12, z - 0.08, -7.4, 3.3, z + 0.08);
  }
  k.box('steelBeam', -12.7, 3.12, -5.88, -12.5, 3.3, 4.28);
}

// 2. สถาปัตยกรรมนอร์ดิก (arch) — หลังคาจั่วคู่ 47° · กระจกจั่วสามเหลี่ยม · คอร์ตสวนเซน · สะพาน Skylight · โรงรถระแนงไม้
function buildArchitecture(k) {
  k.use('st', 'arch');

  const glassWall = (tag, axis, fixed, a0, a1, y0, y1, panels = 3) => {
    k.tag(tag);
    const f = 0.05;
    if (axis === 'x') {
      k.box('frame', a0, y0, fixed - 0.055, a1, y0 + f, fixed + 0.055);
      k.box('frame', a0, y1 - f, fixed - 0.055, a1, y1, fixed + 0.055);
      k.box('frame', a0, y0, fixed - 0.055, a0 + f, y1, fixed + 0.055);
      k.box('frame', a1 - f, y0, fixed - 0.055, a1, y1, fixed + 0.055);
      for (let i = 1; i < panels; i++) {
        const mx = a0 + ((a1 - a0) * i) / panels;
        k.box('frame', mx - 0.025, y0, fixed - 0.04, mx + 0.025, y1, fixed + 0.04);
      }
      k.box('glass', a0 + f, y0 + f, fixed - 0.012, a1 - f, y1 - f, fixed + 0.012);
    } else {
      k.box('frame', fixed - 0.055, y0, a0, fixed + 0.055, y0 + f, a1);
      k.box('frame', fixed - 0.055, y1 - f, a0, fixed + 0.055, y1, a1);
      k.box('frame', fixed - 0.055, y0, a0, fixed + 0.055, y1, a0 + f);
      k.box('frame', fixed - 0.055, y0, a1 - f, fixed + 0.055, y1, a1);
      for (let i = 1; i < panels; i++) {
        const mz = a0 + ((a1 - a0) * i) / panels;
        k.box('frame', fixed - 0.04, y0, mz - 0.025, fixed + 0.04, y1, mz + 0.025);
      }
      k.box('glass', fixed - 0.012, y0 + f, a0 + f, fixed + 0.012, y1 - f, a1 - f);
    }
  };

  // === หลังคาจั่วคู่นอร์ดิก 47° (ปีกซ้าย & ปีกขวา) ไร้ชายคา + ฝ้าไม้เบิร์ชลาดเอียงด้านใน ===
  const buildNordicRoof = (xL, xR) => {
    const xM = (xL + xR) / 2;
    k.tag('arch-roof-nordic');
    // แผ่นเมทัลชีทคลิปล็อกดำด้าน 2 ลาด + แผ่นครอบสันหลังคา
    k.slopeX('nordicRoof', xL - 0.18, xM + 0.04, -6.02, 5.62, YEAVE - 0.08, YPEAK + 0.14, 0.13);
    k.slopeX('nordicRoof', xM - 0.04, xR + 0.18, -6.02, 5.62, YPEAK + 0.14, YEAVE - 0.08, 0.13);
    k.box('fascia', xM - 0.12, YPEAK + 0.12, -6.04, xM + 0.12, YPEAK + 0.28, 5.64);
    // ฝ้าไม้เบิร์ชโทนอุ่นบุใต้หลังคา (เห็นชัดผ่านกระจกจั่วสูง!)
    k.slopeX('nordicWood', xL + 0.05, xM, -5.78, 5.38, YEAVE - 0.16, YPEAK - 0.04, 0.06);
    k.slopeX('nordicWood', xM, xR - 0.05, -5.78, 5.38, YPEAK - 0.04, YEAVE - 0.16, 0.06);
    // คิ้วจั่วดำด้านคมกริบด้านหน้า/หลัง (Bargeboard Trim)
    for (const zf of [5.46, -5.98]) {
      k.slopeX('fascia', xL - 0.18, xM + 0.02, zf, zf + 0.18, YEAVE - 0.14, YPEAK + 0.1, 0.18);
      k.slopeX('fascia', xM - 0.02, xR + 0.18, zf, zf + 0.18, YPEAK + 0.1, YEAVE - 0.14, 0.18);
    }
    // หน้าจั่วด้านหลังกรุไม้เบิร์ชโทนอุ่น
    k.tag('arch-wall-ext');
    k.gableZ('nordicWood', -5.88, -5.72, xL + 0.05, xM, xR - 0.05, YEAVE - 0.06, YPEAK - 0.02);

    // หน้าจั่วด้านหน้า (Z = +5.4): กระจกจั่วสามเหลี่ยมสูง 5.6 ม.!
    glassWall('arch-gable-glass', 'x', 5.4, xL + 0.16, xR - 0.16, Y1, YEAVE - 0.06, 4);
    k.tag('arch-gable-glass');
    k.gableZ('glass', 5.38, 5.42, xL + 0.18, xM, xR - 0.18, YEAVE - 0.04, YPEAK - 0.14);
    k.box('frame', xL + 0.16, YEAVE - 0.08, 5.34, xR - 0.16, YEAVE, 5.46); // คานขวางระดับชายคา
    for (const frac of [0.25, 0.5, 0.75]) {
      const mx = xL + 0.16 + frac * (xR - xL - 0.32);
      const topY = YEAVE + (1 - Math.abs(mx - xM) / ((xR - xL) / 2)) * (YPEAK - YEAVE - 0.1);
      k.box('frame', mx - 0.026, YEAVE - 0.04, 5.36, mx + 0.026, topY, 5.44);
    }
    // บานเกล็ดไม้เบิร์ชแต่งกรอบด้านข้างขอบจั่วหน้า
    k.tag('arch-wall-ext');
    k.box('nordicWood', xL - 0.08, Y1, 5.26, xL + 0.18, YEAVE - 0.04, 5.5);
    k.box('nordicWood', xR - 0.18, Y1, 5.26, xR + 0.08, YEAVE - 0.04, 5.5);
  };
  buildNordicRoof(-7.4, -2.2);
  buildNordicRoof(2.2, 7.4);

  // === ผนังทึบภายนอกขาวนอร์ดิก ===
  k.tag('arch-wall-ext');
  // ผนังฝั่งซ้ายสุดของปีกซ้าย (X = -7.4) + ผนังหลัง (Z = -5.8) + ผนังขวาสุด (X = +7.4)
  k.wall('stucco', 'z', -7.4, -5.8, 5.4, Y1, YEAVE - 0.05, 0.18, [[-4.8, -2.6, 1.3, 2.8], [0.2, 3.8, 1.1, 3.0]]);
  k.wall('stucco', 'x', -5.8, -7.4, -2.2, Y1, YEAVE - 0.05, 0.18, [[-6.2, -3.4, 1.3, 2.8]]);
  k.wall('stucco', 'x', -5.8, 2.2, 7.4, Y1, YEAVE - 0.05, 0.18, [[3.4, 6.2, 1.3, 2.8]]);
  k.wall('stucco', 'z', 7.4, -5.8, 5.4, Y1, YEAVE - 0.05, 0.18, [[-4.8, -2.6, 1.3, 2.8], [-0.8, 1.0, 1.6, 2.8], [2.4, 4.6, 1.1, 2.9]]);
  // ห้องเก็บของหลังโรงรถ (X: -12.6..-7.4, Z: -5.8..-1.8)
  k.wall('stuccoDark', 'z', -12.6, -5.8, -1.8, Y1, 3.12, 0.16, []);
  k.wall('stuccoDark', 'x', -5.8, -12.6, -7.4, Y1, 3.12, 0.16, []);
  k.wall('stuccoDark', 'x', -1.8, -12.6, -7.4, Y1, 3.12, 0.16, [[-10.6, -9.2, Y1, 2.55]]);
  k.box('doorWood', -10.55, Y1, -1.84, -9.25, 2.55, -1.76);

  // หน้าต่างผนังด้านนอก
  glassWall('arch-wall-ext', 'z', -7.4, -4.8, -2.6, 1.3, 2.8, 2);
  glassWall('arch-wall-ext', 'z', -7.4, 0.2, 3.8, 1.1, 3.0, 3);
  glassWall('arch-wall-ext', 'x', -5.8, -6.2, -3.4, 1.3, 2.8, 2);
  glassWall('arch-wall-ext', 'x', -5.8, 3.4, 6.2, 1.3, 2.8, 2);
  glassWall('arch-wall-ext', 'z', 7.4, -4.8, -2.6, 1.3, 2.8, 2);
  glassWall('arch-wall-ext', 'z', 7.4, -0.8, 1.0, 1.6, 2.8, 2);
  glassWall('arch-wall-ext', 'z', 7.4, 2.4, 4.6, 1.1, 2.9, 2);

  // === บานเลื่อนกระจกรอบคอร์ตสวนกลางบ้าน 3 ด้าน (เปิดรับลมและวิวต้นไม้!) ===
  glassWall('arch-court-glass', 'z', -2.2, -1.65, 5.2, Y1, YEAVE - 0.12, 4); // โถงนั่งเล่นหันเข้าคอร์ต
  glassWall('arch-court-glass', 'z', 2.2, -1.65, 5.2, Y1, YEAVE - 0.12, 4);  // ปีกห้องนอนหันเข้าคอร์ต
  glassWall('arch-court-glass', 'x', -1.8, -2.05, 2.05, Y1, YEAVE - 0.12, 3); // สะพานกระจกด้านหน้าคอร์ต
  glassWall('arch-court-glass', 'x', -5.8, -2.05, 2.05, Y1, YEAVE - 0.12, 3); // สะพานกระจกมองสวนหลังบ้าน

  // === หลังคาสะพานกระจกเชื่อมคอร์ต + ช่องแสง Skylight ===
  k.tag('arch-bridge');
  k.box('fascia', -2.25, YEAVE - 0.06, -5.92, 2.25, YEAVE + 0.14, -1.68);
  k.slab('nordicWood', -2.18, -5.78, 2.18, -1.82, YEAVE - 0.14, YEAVE - 0.06, [[-1.3, -4.6, 1.3, -3.0]]);
  k.box('frame', -1.34, YEAVE + 0.08, -4.64, 1.34, YEAVE + 0.24, -2.96);
  k.box('clear', -1.26, YEAVE + 0.18, -4.56, 1.26, YEAVE + 0.23, -3.04); // Skylight!

  // === คอร์ตสวนเซนกลางบ้าน (ชานไม้ 3 ด้าน + กรวดขาว + แผ่นหินทางเดิน + ม้านั่งไม้) ===
  k.tag('arch-courtyard');
  // ชานไม้สักโอบ 3 ด้าน (ซ้าย ขวา หลังคอร์ต)
  k.box('timber', -2.2, 0.24, -1.8, -1.32, 0.43, 5.45);
  k.box('timber', 1.32, 0.24, -1.8, 2.2, 0.43, 5.45);
  k.box('timber', -1.32, 0.24, -1.8, 1.32, 0.43, -0.82);
  // ขอบชานไม้หน้าบ้านซ้าย-ขวา
  k.box('timber', -7.4, 0.24, 5.4, -2.2, 0.43, 6.25);
  k.box('timber', 2.2, 0.24, 5.4, 7.4, 0.43, 6.25);
  // ลานกรวดขาวกลางคอร์ต + แผ่นทางเดินหินสีเทาเข้ม + ม้านั่งไม้ชมสวน
  k.box('gravel', -1.32, 0.02, -0.82, 1.32, 0.1, 6.25);
  for (const sz of [5.5, 4.4, 3.3, -0.1]) {
    k.box('accentWall', -0.42, 0.09, sz - 0.28, 0.42, 0.14, sz + 0.28);
  }
  k.box('accentWall', -0.95, 0.09, 1.9, -0.35, 0.14, 2.45);
  k.box('accentWall', 0.35, 0.09, 0.3, 0.95, 0.14, 0.85);
  // ม้านั่งไม้สักริมชานด้านในคอร์ต + อ่างหินเซน
  k.box('nordicWood', -1.25, 0.42, 2.4, -0.82, 0.5, 4.1);
  k.box('dark', -1.2, 0.1, 2.55, -0.88, 0.42, 2.68);
  k.box('dark', -1.2, 0.1, 3.85, -0.88, 0.42, 3.98);
  k.cyl('accentWall', [0.85, 0.08, 3.8], [0.85, 0.46, 3.8], 0.34, 14);
  k.cyl('poolWater', [0.85, 0.42, 3.8], [0.85, 0.48, 3.8], 0.28, 14);

  // === โรงจอดรถโครงเหล็ก-ระแนงไม้เบิร์ชนอร์ดิก 2 คัน ===
  k.tag('arch-carport');
  k.box('fascia', -12.78, 3.18, -5.9, -7.36, 3.38, 4.38);
  k.box('stuccoDark', -12.6, 3.22, -5.8, -7.45, 3.32, -1.75); // หลังคาห้องเก็บของ
  for (let z = -1.5; z <= 4.1; z += 0.28) {
    k.box('nordicWood', -12.55, 3.12, z - 0.05, -7.5, 3.26, z + 0.05); // ระแนงไม้เบิร์ชกันแดด
  }
  k.box('clear', -12.6, 3.32, -1.75, -7.45, 3.36, 4.25); // แผ่นใสกันฝนเหนือระแนง

  // รั้วมินิมอลนอร์ดิกเตี้ยรอบแปลง (เปิดมุมมองจั่วคู่และคอร์ตสวน!)
  k.tag('arch-wall-ext');
  k.box('stucco', -14.6, 0, -8.5, -14.42, 1.75, 9.6);
  k.box('stucco', 9.8, 0, -8.5, 9.98, 1.15, 9.6);
  k.box('stucco', -14.6, 0, -8.5, 9.98, 1.85, -8.32);
  k.box('stucco', -5.6, 0, 9.42, 9.98, 1.0, 9.6);
  k.box('nordicWood', -14.55, 0, 9.36, -14.15, 1.65, 9.72);
  k.box('nordicWood', -5.85, 0, 9.36, -5.45, 1.65, 9.72);
}

// 3. ภายใน & ชั้นลอยลอฟท์ (fit)
function buildInterior(k) {
  k.use('st', 'fit');

  // พื้นไม้โอ๊คนอร์ดิกทั่วบ้าน
  k.tag('fit-living-loft');
  k.box('wood', -7.3, Y1 - 0.02, -5.7, -2.3, Y1 + 0.02, 5.3);
  k.box('wood', -2.3, Y1 - 0.02, -5.7, 2.3, Y1 + 0.02, -1.9);
  k.tag('fit-master');
  k.box('wood', 2.3, Y1 - 0.02, -5.7, 7.3, Y1 + 0.02, 5.3);

  // ผนังกั้นห้องฝั่งขวา (Master + Bath + Bed 2 + Bed 3)
  k.tag('fit-beds-right');
  k.wall('wallInt', 'x', 1.4, 2.3, 7.3, Y1, YEAVE - 0.15, 0.14, [[2.6, 3.6, Y1, 2.55]]);
  k.wall('wallInt', 'x', -1.8, 2.3, 7.3, Y1, YEAVE - 0.15, 0.14, [[2.6, 3.6, Y1, 2.55]]);
  k.wall('wallInt', 'z', 4.6, -5.7, 1.4, Y1, YEAVE - 0.15, 0.14, [[-4.0, -3.0, Y1, 2.55], [-0.4, 0.6, Y1, 2.55]]);

  // โถงนั่งเล่นจั่วสูง (โซฟานอร์ดิก + โต๊ะไม้เบิร์ช + พรมทอ + บันไดเหล็ก-ไม้ขึ้นลอฟท์ + โต๊ะทำงานชั้นลอย)
  k.tag('fit-living-loft');
  k.box('rug', -6.6, Y1 + 0.02, 0.4, -3.0, Y1 + 0.04, 4.4);
  k.box('sofa', -6.5, Y1 + 0.04, 1.2, -5.4, Y1 + 0.46, 4.0);
  k.box('sofa', -6.55, Y1 + 0.46, 1.2, -6.28, Y1 + 0.88, 4.0);
  k.box('nordicWood', -4.9, Y1 + 0.04, 1.9, -3.8, Y1 + 0.4, 3.3);
  // บันไดแม่บันไดเหล็กดำขั้นไม้โอ๊คขึ้นชั้นลอย (X: -7.2..-6.3, Z: 0.4 → -1.8)
  const steps = 13, sh = (YLOFT - Y1) / steps;
  for (let i = 0; i < steps; i++) {
    const z = 0.6 - i * 0.24;
    k.box('nordicWood', -7.2, Y1 + (i + 1) * sh - 0.05, z - 0.22, -6.25, Y1 + (i + 1) * sh, z);
  }
  k.box('steelBeam', -6.78, Y1, -1.9, -6.68, YLOFT, 0.6);
  // พื้นชั้นลอย Loft + ราวกันตกเหล็กดำ + โต๊ะทำงาน & ชั้นหนังสือ
  k.box('wood', -7.3, YLOFT, -5.7, -2.3, YLOFT + 0.04, -1.82);
  k.box('steelBeam', -6.25, YLOFT + 0.96, -1.86, -2.32, YLOFT + 1.02, -1.8);
  for (let rx = -6.2; rx <= -2.4; rx += 0.48) k.box('steelBeam', rx - 0.015, YLOFT, -1.85, rx + 0.015, YLOFT + 0.98, -1.81);
  k.box('nordicWood', -5.4, YLOFT + 0.72, -3.2, -3.1, YLOFT + 0.78, -2.3); // โต๊ะทำงานมองลงโถงสูง & คอร์ต!
  k.box('cab', -7.25, YLOFT + 0.04, -5.65, -2.4, YLOFT + 1.4, -5.2);

  // ครัวมินิมอลใต้ชั้นลอย & โต๊ะอาหารกลางสะพานกระจก
  k.tag('fit-kitchen');
  k.box('cab', -7.25, Y1, -5.65, -2.5, Y1 + 0.86, -4.95);
  k.box('marble', -7.28, Y1 + 0.86, -5.68, -2.48, Y1 + 0.92, -4.92);
  k.box('cab', -5.8, Y1, -3.6, -2.9, Y1 + 0.86, -2.85);
  k.box('marble', -5.85, Y1 + 0.86, -3.65, -2.85, Y1 + 0.92, -2.8);
  k.box('nordicWood', -1.2, Y1 + 0.74, -4.4, 1.2, Y1 + 0.81, -3.2); // โต๊ะอาหารใต้ Skylight!

  // Master Bedroom จั่วสูงฝั่งขวาหน้า + อ่างแช่ Master Bath
  k.tag('fit-master');
  k.box('nordicWood', 4.6, Y1 + 0.02, 2.3, 6.8, Y1 + 0.34, 4.4);
  k.box('bedlinen', 4.65, Y1 + 0.34, 2.35, 6.75, Y1 + 0.62, 4.35);
  k.box('pillow', 6.1, Y1 + 0.62, 2.6, 6.55, Y1 + 0.8, 3.25);
  k.box('pillow', 6.1, Y1 + 0.62, 3.45, 6.55, Y1 + 0.8, 4.1);
  k.box('white', 5.4, Y1 + 0.02, -1.2, 7.1, Y1 + 0.58, -0.2); // อ่างแช่หินขัด

  // ห้องนอน 2 & 3 ฝั่งขวาหลัง
  k.tag('fit-beds-right');
  k.box('nordicWood', 4.9, Y1 + 0.02, -5.2, 6.9, Y1 + 0.32, -3.2);
  k.box('bedlinen', 4.95, Y1 + 0.32, -5.15, 6.85, Y1 + 0.56, -3.25);
  k.box('nordicWood', 2.6, Y1 + 0.02, -5.2, 4.1, Y1 + 0.32, -3.3);
  k.box('bedlinen', 2.65, Y1 + 0.32, -5.15, 4.05, Y1 + 0.56, -3.35);
}

// 4. ระบบประปา 3 ห้องน้ำ & รดน้ำสวนคอร์ต (water)
function buildWater(k) {
  k.use('st', 'water');
  k.tag('w-tank-pump');
  k.cyl('tank', [5.2, 0.12, -6.9], [5.2, 1.95, -6.9], 0.64, 16);
  k.box('bluePump', 6.15, 0.12, -7.15, 6.65, 0.62, -6.65);
  k.pipe('cold', [[-14, -0.75, 11.2], [11, -0.75, 11.2]], 0.085, 8);
  k.pipe('cold', [[8.4, -0.75, 11.2], [8.4, -0.45, -6.9], [5.2, -0.45, -6.9]], 0.032, 8);

  k.tag('w-court-drip');
  k.pipe('cold', [[6.4, 0.62, -6.9], [6.4, 0.25, -5.5], [6.4, 0.25, 0.8]], 0.03, 8);
  k.pipe('cold', [[6.4, 0.25, -5.5], [-4.8, 0.25, -5.5]], 0.028, 8);
  k.pipe('cold', [[2.4, 0.25, -1.4], [0.0, -0.1, -1.4], [0.0, -0.1, 3.6]], 0.024, 6); // รดน้ำต้นไม้กลางคอร์ต
  k.pipe('hot', [[7.1, 1.8, -0.6], [7.1, 2.5, -0.6], [6.2, 2.5, -0.6], [6.2, 0.65, -0.6]], 0.022, 6);
}

// 5. ระบบระบายน้ำฝนคอร์ต (French Drain) & บำบัด 1,600L (drain)
function buildDrain(k) {
  k.use('st', 'drain');
  k.tag('drain-septic');
  k.pipe('soil', [[6.0, 0.15, 0.2], [6.0, -0.45, -7.2], [2.2, -0.45, -7.2]], 0.055, 8);
  k.pipe('soil', [[4.2, 0.15, -4.5], [4.2, -0.45, -7.2], [2.2, -0.45, -7.2]], 0.055, 8);
  k.cyl('septic', [2.2, -1.65, -7.2], [2.2, -0.18, -7.2], 0.78, 16);
  k.cyl('manhole', [2.2, -0.18, -7.2], [2.2, 0.1, -7.2], 0.26, 12);
  k.box('grease', -4.2, -0.72, -7.4, -3.5, -0.02, -6.7);
  k.pipe('waste', [[-3.85, -0.5, -7.05], [2.2, -0.55, -7.2], [8.8, -0.6, -7.2], [8.8, -0.85, 10.8]], 0.058, 8);

  // ระบบระบายน้ำฝนคอร์ตกลางบ้าน + รางน้ำซ่อนขอบหลังคาจั่วคู่
  k.tag('drain-court-rain');
  k.pipe('rain', [[-2.32, YEAVE - 0.08, -5.75], [-2.32, YEAVE - 0.08, 5.3]], 0.036, 8);
  k.pipe('rain', [[2.32, YEAVE - 0.08, -5.75], [2.32, YEAVE - 0.08, 5.3]], 0.036, 8);
  k.pipe('rain', [[-2.32, YEAVE - 0.08, -1.85], [-2.32, -0.42, -1.85], [0.0, -0.42, -0.6]], 0.04, 8);
  k.pipe('rain', [[2.32, YEAVE - 0.08, -1.85], [2.32, -0.42, -1.85], [0.0, -0.42, -0.6]], 0.04, 8);
  k.pipe('rain', [[0.0, -0.4, -0.6], [0.0, -0.5, 5.3], [0.0, -0.75, 10.8]], 0.06, 8); // French Drain ใต้คอร์ต!
}

// 6. ไฟฟ้า โซลาร์ 5.5 kWp แนบลาดจั่วซ้าย + EV + ไฟโคมจั่ว & ส่องต้นไม้คอร์ต (elec)
function buildElectrical(k) {
  k.use('st', 'elec');

  // โซลาร์เซลล์ 10 แผง (5.5 kWp) แนบสนิทบนลาดจั่วด้านนอกปีกซ้าย (X: -7.2..-5.0)
  k.tag('elec-solar');
  const slopeY = (x) => YEAVE + ((x - (-7.4)) / 2.6) * (YPEAK - YEAVE) + 0.16;
  for (let r = 0; r < 5; r++) {
    const z0 = -4.9 + r * 2.02;
    k.slopeX('solar', -7.22, -6.18, z0, z0 + 1.86, slopeY(-7.22), slopeY(-6.18), 0.05);
    k.slopeX('solar', -6.08, -5.04, z0, z0 + 1.86, slopeY(-6.08), slopeY(-5.04), 0.05);
  }
  k.pipe('solarDc', [[-7.25, YEAVE + 0.15, -1.8], [-7.55, YEAVE - 0.2, -1.8], [-7.55, 1.75, 0.2]], 0.022, 6);

  // ตู้เมน MDB + อินเวอร์เตอร์ + EV Wallbox 7.4 kW ในโรงรถข้างบ้าน
  k.tag('elec-mdb-ev');
  k.pipe('power', [[-14, -0.55, 10.5], [11, -0.55, 10.5]], 0.042, 8);
  k.pipe('power', [[-8.6, -0.55, 10.5], [-8.6, -0.55, 1.5], [-7.55, 1.55, 1.5]], 0.03, 6);
  k.box('inverter', -7.62, 1.25, -0.2, -7.45, 1.88, 0.45);
  k.box('evBox', -7.62, 1.25, 1.25, -7.44, 1.82, 1.72);
  k.box('evGlow', -7.64, 1.58, 1.38, -7.61, 1.68, 1.6);

  // โคมไฟห้อยแนวยาวในจั่วสูง & ไฟส่องต้นไม้กลางคอร์ต
  k.tag('elec-lights');
  k.cyl('lamp', [-4.8, 4.35, 1.2], [-4.8, 4.35, 3.6], 0.06, 10);
  k.cyl('lamp', [4.8, 4.35, 2.2], [4.8, 4.35, 4.2], 0.06, 10);
  k.cyl('lamp', [-0.7, YEAVE - 0.24, -3.8], [0.7, YEAVE - 0.24, -3.8], 0.055, 10);
  for (const [lx, lz] of [[-0.55, 1.4], [0.55, 1.4], [0.0, 2.15]]) {
    k.cyl('lamp', [lx, 0.08, lz], [lx, 0.22, lz], 0.075, 10);
  }
}

// 7. ระบบเติมอากาศ ERV + ระบายอากาศปล่องจั่ว (Stack Vent) & แอร์ 4 ชุด (hvac)
function buildHVAC(k) {
  k.use('st', 'hvac');
  k.tag('hvac-erv-stack');
  // เครื่อง ERV เหนือฝ้าสะพานกระจก + ท่อจ่ายอากาศบริสุทธิ์เข้าสองปีก + ปล่องระบายอากาศร้อนยอดจั่ว
  k.box('duct', -0.9, YEAVE - 0.48, -4.3, 0.9, YEAVE - 0.2, -3.3);
  k.pipe('refrig', [[0.0, YEAVE - 0.34, -3.8], [-4.8, YEAVE - 0.34, -3.8], [-4.8, YPEAK - 0.55, -3.8], [-4.8, YPEAK - 0.55, 5.2]], 0.065, 8);
  k.pipe('refrig', [[0.0, YEAVE - 0.34, -3.8], [4.8, YEAVE - 0.34, -3.8], [4.8, YPEAK - 0.55, -3.8], [4.8, YPEAK - 0.55, 5.2]], 0.065, 8);
  k.box('duct', -5.05, YPEAK - 0.72, 5.15, -4.55, YPEAK - 0.38, 5.38); // ช่องระบายลมร้อนยอดจั่วซ้าย
  k.box('duct', 4.55, YPEAK - 0.72, 5.15, 5.05, YPEAK - 0.38, 5.38);   // ช่องระบายลมร้อนยอดจั่วขวา

  k.tag('hvac-ac');
  // คอยล์ร้อน 3 ชุดซ่อนหลังบ้าน + คอยล์เย็น 4 ห้อง
  for (const ox of [-5.8, 3.4, 6.2]) k.box('oduBody', ox - 0.42, 0.2, -6.55, ox + 0.42, 0.95, -6.12);
  k.box('white', -7.25, 2.75, 1.4, -6.98, 3.05, 2.7);
  k.box('white', 6.98, 2.75, 2.8, 7.25, 3.05, 3.9);
  k.box('white', 6.98, 2.75, -4.6, 7.25, 3.05, -3.6);
  k.pipe('refrig', [[-5.8, 0.85, -6.2], [-7.1, 2.9, -6.2], [-7.1, 2.9, 2.0]], 0.022, 6);
  k.pipe('refrig', [[6.2, 0.85, -6.2], [7.1, 2.9, -6.2], [7.1, 2.9, 3.3]], 0.022, 6);
}

// สภาพแวดล้อมนอร์ดิก-ทรอปิคอล + ต้นไม้ประธานกลางคอร์ตเซน!
export function buildSite() {
  const G = new THREE.Group();
  const t = textures();
  const mats = {};
  const gm = (n, o) => (mats[n] = new THREE.MeshStandardMaterial({ roughness: 0.92, ...o }));

  gm('land', { color: '#c6c3ba' });
  gm('grass', { map: t.green, color: '#ffffff', roughness: 0.95 });
  gm('pave', { map: t.pave, color: '#dad7d0', roughness: 0.88 });
  gm('asphalt', { map: t.asphalt, color: '#ffffff', roughness: 0.86 });
  gm('kerb', { color: '#d4cfc6', roughness: 0.85 });
  gm('line', { color: '#ebe7dc', roughness: 0.8 });
  gm('pole', { color: '#585c62', roughness: 0.72 });
  mats.lampS = new THREE.MeshStandardMaterial({ color: '#fff8e8', emissive: '#ffcf7d', emissiveIntensity: 0 });

  const k = new Kit();
  const b = (...a) => k.box(...a);

  b('land', -260, -0.32, -260, 260, -0.06, 260);
  b('grass', -14.6, -0.05, -8.5, 9.98, 0.02, 9.6);
  b('pave', -13.2, 0.02, -1.8, -7.4, 0.08, 9.8); // ลานจอดรถฝั่งซ้าย
  b('pave', -7.6, 0.02, -7.8, 8.2, 0.06, -5.8);  // ทางเดินเซอร์วิสหลังบ้าน
  b('kerb', -200, -0.05, 9.6, 200, 0.09, 10.4);
  b('asphalt', -200, -0.06, 10.4, 200, 0.01, 16.4);
  for (let x = -100; x <= 100; x += 6) b('line', x, 0.014, 13.35, x + 2.6, 0.02, 13.46);

  for (const px of [-16, 12]) {
    k.cyl('pole', [px, 0, 10.0], [px, 4.4, 10.0], 0.065, 8, 0, 0.048);
    b('lampS', px - 0.13, 4.35, 9.86, px + 0.13, 4.5, 10.14);
  }

  for (const [q, bf] of k.b) {
    const n = q.split('|')[2];
    const m = new THREE.Mesh(k.geo(bf), mats[n]);
    m.receiveShadow = true;
    m.castShadow = n === 'pole';
    m.name = n;
    G.add(m);
  }

  // ต้นไม้ประธานกลางคอร์ตเซน (X = 0.0, Z = 1.45) + ไม้ประดับริมรั้ว (ไม่บังหน้าจั่วคู่!)
  const treeList = [
    ['tree', 0.0, 0.08, 1.45, 0.85],   // ต้นไม้ประธานกลางคอร์ตสวน!
    ['shrub', -0.85, 0.08, 0.25, 0.55],
    ['shrub', 0.85, 0.08, 2.35, 0.52],
    ['tree', 8.8, 0.02, -6.8, 1.05],
    ['tree', -13.6, 0.02, -7.2, 1.1],
    ['tree', 8.9, 0.02, 1.2, 0.82],
    ['shrub', 4.5, 0.02, 8.6, 0.72],
    ['shrub', 6.4, 0.02, 8.6, 0.75],
    ['shrub', -3.8, 0.02, 8.6, 0.72],
  ];
  const pl = plants(treeList, false);
  G.add(pl);

  const emptyNeighbors = new THREE.Group();
  G.add(emptyNeighbors);
  G.userData = { mats, neighbors: emptyNeighbors, plants: pl, car: null };
  return G;
}