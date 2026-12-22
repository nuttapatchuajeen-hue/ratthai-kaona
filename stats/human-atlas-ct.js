/* ============================================================================
   HUMAN ATLAS 3D — Procedural Volumetric CT & MRI Cross-Section Renderer
   คำนวณภาพตัดขวาง Axial / Coronal / Sagittal ตามพิกัดอวัยวะ 3 มิติจริง
   รองรับ: CT Hounsfield Units (Soft Tissue / Lung / Bone / Brain + Custom W/L),
          MRI T1 / MRI T2 Contrast, A/P/R/L/S/I Markers และ Hover ชี้อ่านชื่ออวัยวะ + ค่า HU
   หมายเหตุ: ภาพตัดขวางสังเคราะห์เพื่อการศึกษาทางกายวิภาค ไม่ใช่ภาพสแกนผู้ป่วยจริง
   ============================================================================ */

export const CT_WINDOWS = {
  soft:  { th: "เนื้อเยื่ออ่อน (Soft Tissue)", w: 400,  l: 40 },
  lung:  { th: "เนื้อปอด (Lung)",              w: 1500, l: -600 },
  bone:  { th: "กระดูก (Bone)",                w: 2000, l: 500 },
  brain: { th: "เนื้อสมอง (Brain)",            w: 80,   l: 40 }
};

/*
  3D Anatomical Phantom Primitives (matched to human-atlas-scene.js world coords)
  World Y: 0.0 (feet) .. 1.72 (crown)
  World X: -X = Patient Right (Viewer Left on radiological Axial/Coronal), +X = Patient Left
  World Z: +Z = Anterior, -Z = Posterior
  Each entry: { id, c:[x,y,z], r:[rx,ry,rz], hu, t1, t2, prio }
*/
const PHANTOM = [
  // Outer body contour (subcutaneous fat & muscle envelope)
  { id: "skin_envelope", c: [0, 1.12, 0.00],  r: [0.175, 0.34, 0.125], hu: -85, t1: 0.86, t2: 0.65, prio: 1 },
  { id: "skin_envelope", c: [0, 1.60, 0.00],  r: [0.088, 0.112, 0.102], hu: -80, t1: 0.84, t2: 0.62, prio: 1 },
  { id: "skin_envelope", c: [0, 1.46, 0.00],  r: [0.056, 0.068, 0.058], hu: 42,  t1: 0.50, t2: 0.36, prio: 1 },
  { id: "skin_envelope", c: [-0.10, 0.62, 0], r: [0.072, 0.28, 0.074],  hu: -75, t1: 0.80, t2: 0.60, prio: 1 },
  { id: "skin_envelope", c: [0.10, 0.62, 0],  r: [0.072, 0.28, 0.074],  hu: -75, t1: 0.80, t2: 0.60, prio: 1 },

  // Muscle wall inside torso & thighs
  { id: "pectoralis",       c: [0, 1.13, 0.00],  r: [0.156, 0.31, 0.108], hu: 48, t1: 0.48, t2: 0.28, prio: 2 },
  { id: "quadriceps",       c: [-0.10, 0.64, 0], r: [0.060, 0.24, 0.060], hu: 50, t1: 0.48, t2: 0.28, prio: 2 },
  { id: "quadriceps",       c: [0.10, 0.64, 0],  r: [0.060, 0.24, 0.060], hu: 50, t1: 0.48, t2: 0.28, prio: 2 },
  { id: "gluteus",          c: [-0.08, 0.85, -0.06], r: [0.07, 0.085, 0.055], hu: 48, t1: 0.48, t2: 0.28, prio: 2 },
  { id: "gluteus",          c: [0.08, 0.85, -0.06],  r: [0.07, 0.085, 0.055], hu: 48, t1: 0.48, t2: 0.28, prio: 2 },

  // Head: Skull cortical shell + Brain + Ventricles + Cerebellum + Brainstem
  { id: "skull",      c: [0, 1.618, -0.002], r: [0.078, 0.094, 0.094], hu: 960, t1: 0.08, t2: 0.06, prio: 5 },
  { id: "cerebrum",   c: [0, 1.622, -0.002], r: [0.068, 0.082, 0.082], hu: 34,  t1: 0.62, t2: 0.56, prio: 6 },
  { id: "cerebrum",   c: [-0.022, 1.630, 0], r: [0.022, 0.045, 0.052], hu: 28,  t1: 0.76, t2: 0.42, prio: 7 }, // white matter
  { id: "cerebrum",   c: [0.022, 1.630, 0],  r: [0.022, 0.045, 0.052], hu: 28,  t1: 0.76, t2: 0.42, prio: 7 },
  { id: "cerebrum",   c: [-0.011, 1.628, 0.005], r: [0.009, 0.016, 0.028], hu: 4, t1: 0.14, t2: 0.96, prio: 8 }, // lateral ventricles (CSF)
  { id: "cerebrum",   c: [0.011, 1.628, 0.005],  r: [0.009, 0.016, 0.028], hu: 4, t1: 0.14, t2: 0.96, prio: 8 },
  { id: "cerebellum", c: [0, 1.568, -0.046], r: [0.046, 0.026, 0.028], hu: 36,  t1: 0.58, t2: 0.58, prio: 8 },
  { id: "brainstem",  c: [0, 1.552, -0.018], r: [0.017, 0.042, 0.018], hu: 32,  t1: 0.66, t2: 0.50, prio: 9 },
  { id: "pituitary",  c: [0, 1.584, 0.008],  r: [0.010, 0.008, 0.010], hu: 44,  t1: 0.70, t2: 0.55, prio: 10 },

  // Neck: Trachea air column + Thyroid
  { id: "thyroid",    c: [0, 1.430, 0.032],  r: [0.032, 0.022, 0.014], hu: 95,  t1: 0.62, t2: 0.52, prio: 8 },
  { id: "trachea",    c: [0, 1.380, 0.018],  r: [0.011, 0.082, 0.011], hu: -960, t1: 0.02, t2: 0.02, prio: 12 },

  // Thorax: Lungs (air-filled ~ -720 HU) + Heart + Great Vessels + Rib Cage
  { id: "right_lung", c: [-0.082, 1.248, 0.008], r: [0.068, 0.118, 0.072], hu: -740, t1: 0.09, t2: 0.07, prio: 6 },
  { id: "left_lung",  c: [0.084, 1.250, 0.006],  r: [0.064, 0.112, 0.070], hu: -740, t1: 0.09, t2: 0.07, prio: 6 },
  { id: "heart",      c: [0.022, 1.215, 0.042],  r: [0.052, 0.060, 0.048], hu: 52,   t1: 0.46, t2: 0.34, prio: 9 },
  { id: "heart",      c: [0.026, 1.210, 0.044],  r: [0.032, 0.036, 0.030], hu: 140,  t1: 0.22, t2: 0.72, prio: 10 }, // blood pool
  { id: "thymus",     c: [0, 1.320, 0.072],      r: [0.022, 0.025, 0.012], hu: 20,   t1: 0.60, t2: 0.45, prio: 8 },
  { id: "diaphragm",  c: [0, 1.132, 0.010],      r: [0.132, 0.014, 0.084], hu: 50,   t1: 0.44, t2: 0.25, prio: 7 },

  // Spine & Spinal Cord + Ribs + Pelvis + Femur
  { id: "spine",       c: [0, 1.20, -0.060],     r: [0.028, 0.32, 0.026],  hu: 560,  t1: 0.52, t2: 0.44, prio: 10 },
  { id: "spinal_cord", c: [0, 1.27, -0.070],     r: [0.008, 0.25, 0.008],  hu: 30,   t1: 0.56, t2: 0.88, prio: 12 },
  { id: "ribcage",     c: [0, 1.27, 0.100],      r: [0.020, 0.088, 0.009], hu: 720,  t1: 0.35, t2: 0.25, prio: 10 },
  { id: "pelvis",      c: [-0.095, 0.88, -0.005], r: [0.034, 0.082, 0.056], hu: 680, t1: 0.48, t2: 0.36, prio: 9 },
  { id: "pelvis",      c: [0.095, 0.88, -0.005],  r: [0.034, 0.082, 0.056], hu: 680, t1: 0.48, t2: 0.36, prio: 9 },
  { id: "femur",       c: [-0.105, 0.65, 0.002],  r: [0.020, 0.21, 0.020],  hu: 880, t1: 0.42, t2: 0.32, prio: 10 },
  { id: "femur",       c: [0.105, 0.65, 0.002],   r: [0.020, 0.21, 0.020],  hu: 880, t1: 0.42, t2: 0.32, prio: 10 },

  // Great Vessels (Aorta & IVC)
  { id: "aorta",     c: [0.016, 1.15, -0.024], r: [0.013, 0.19, 0.013], hu: 145, t1: 0.18, t2: 0.16, prio: 11 },
  { id: "vena_cava", c: [-0.024, 1.12, -0.014], r: [0.013, 0.17, 0.013], hu: 115, t1: 0.20, t2: 0.18, prio: 11 },
  { id: "esophagus", c: [0.004, 1.26, -0.008], r: [0.009, 0.14, 0.008], hu: 36,  t1: 0.45, t2: 0.38, prio: 10 },

  // Abdomen: Liver, Gallbladder, Stomach (air+fluid), Spleen, Pancreas, Kidneys, Bowel
  { id: "liver",          c: [-0.064, 1.088, 0.032], r: [0.072, 0.062, 0.062], hu: 62,  t1: 0.62, t2: 0.38, prio: 8 },
  { id: "gallbladder",    c: [-0.054, 1.038, 0.062], r: [0.016, 0.022, 0.016], hu: 12,  t1: 0.25, t2: 0.90, prio: 10 },
  { id: "stomach",        c: [0.058, 1.072, 0.048],  r: [0.042, 0.046, 0.038], hu: -280, t1: 0.16, t2: 0.72, prio: 8 },
  { id: "spleen",         c: [0.106, 1.075, -0.008], r: [0.028, 0.040, 0.032], hu: 54,  t1: 0.52, t2: 0.56, prio: 9 },
  { id: "pancreas",       c: [0.032, 1.038, 0.002],  r: [0.054, 0.018, 0.018], hu: 46,  t1: 0.64, t2: 0.44, prio: 9 },
  { id: "right_kidney",   c: [-0.058, 1.008, -0.038], r: [0.026, 0.044, 0.022], hu: 38, t1: 0.54, t2: 0.68, prio: 10 },
  { id: "left_kidney",    c: [0.058, 1.022, -0.038],  r: [0.026, 0.044, 0.022], hu: 38, t1: 0.54, t2: 0.68, prio: 10 },
  { id: "adrenals",       c: [-0.056, 1.056, -0.036], r: [0.014, 0.014, 0.012], hu: 22, t1: 0.58, t2: 0.42, prio: 11 },
  { id: "adrenals",       c: [0.056, 1.070, -0.036],  r: [0.014, 0.014, 0.012], hu: 22, t1: 0.58, t2: 0.42, prio: 11 },
  { id: "large_intestine", c: [-0.084, 0.96, 0.034],  r: [0.026, 0.072, 0.026], hu: -180, t1: 0.22, t2: 0.42, prio: 7 },
  { id: "large_intestine", c: [0.084, 0.96, 0.030],   r: [0.026, 0.072, 0.026], hu: -180, t1: 0.22, t2: 0.42, prio: 7 },
  { id: "small_intestine", c: [0.00, 0.945, 0.046],   r: [0.068, 0.068, 0.034], hu: 18,   t1: 0.44, t2: 0.58, prio: 7 },

  // Pelvis: Urinary Bladder (fluid bright on T2!)
  { id: "bladder", c: [0, 0.842, 0.042], r: [0.036, 0.028, 0.032], hu: 6, t1: 0.16, t2: 0.95, prio: 10 }
];

// Add procedural rib cross-section rings on lateral thorax wall
function sampleRibRing(x, y, z) {
  if (y < 1.13 || y > 1.40) return null;
  const rx = 0.146 - Math.abs(y - 1.26) * 0.14;
  const rz = 0.098 - Math.abs(y - 1.26) * 0.08;
  const d = Math.sqrt((x / rx) ** 2 + (z / rz) ** 2);
  if (Math.abs(d - 1.0) < 0.048) {
    const wave = Math.sin(y * 260 + z * 18);
    if (wave > 0.25) return { id: "ribcage", hu: 780, t1: 0.28, t2: 0.18, prio: 10.5 };
  }
  return null;
}

export function sampleAnatomyPoint(x, y, z) {
  let best = { id: null, hu: -1000, t1: 0.02, t2: 0.02, prio: 0 };

  for (let i = 0; i < PHANTOM.length; i++) {
    const p = PHANTOM[i];
    if (p.prio < best.prio) continue;
    const dx = (x - p.c[0]) / p.r[0];
    const dy = (y - p.c[1]) / p.r[1];
    const dz = (z - p.c[2]) / p.r[2];
    const dist2 = dx * dx + dy * dy + dz * dz;
    if (dist2 <= 1.0) {
      // Subtle edge softening & internal texture modulation
      const edge = Math.sqrt(dist2);
      const tex = Math.sin(x * 180 + y * 130) * Math.cos(z * 160) * 6;
      best = {
        id: p.id,
        hu: p.hu + tex * (p.hu > -500 ? 1 : 3.5) - (p.id === "skull" && edge < 0.88 ? 40 : 0),
        t1: Math.max(0, Math.min(1, p.t1 + tex * 0.004)),
        t2: Math.max(0, Math.min(1, p.t2 + tex * 0.004)),
        prio: p.prio
      };
    }
  }

  const rib = sampleRibRing(x, y, z);
  if (rib && rib.prio > best.prio) best = rib;
  return best;
}

export function mapCanvasToWorld(u, v, plane, slice) {
  // u, v in [0, 1] across canvas (u: left->right, v: top->bottom)
  const s = Math.max(0, Math.min(1, slice));
  if (plane === "axial") {
    // Radiological axial: Viewer Left = Patient Right (-X), Top = Anterior (+Z)
    const x = -0.22 + u * 0.44;
    const z = 0.18 - v * 0.36;
    const y = 0.06 + s * 1.66;
    return [x, y, z];
  }
  if (plane === "coronal") {
    // Viewer Left = Patient Right (-X), Top = Superior (+Y)
    const x = -0.26 + u * 0.52;
    const y = 1.72 - v * 1.24;
    const z = -0.14 + s * 0.28;
    return [x, y, z];
  }
  // Sagittal: Left = Anterior (+Z), Top = Superior (+Y)
  const z = 0.22 - u * 0.44;
  const y = 1.72 - v * 1.24;
  const x = -0.22 + s * 0.44;
  return [x, y, z];
}

export function getOrientationLabels(plane) {
  if (plane === "axial")   return { top: "A (หน้า)", bottom: "P (หลัง)", left: "R (ขวาผู้ป่วย)", right: "L (ซ้ายผู้ป่วย)" };
  if (plane === "coronal") return { top: "S (บน)",   bottom: "I (ล่าง)", left: "R (ขวาผู้ป่วย)", right: "L (ซ้ายผู้ป่วย)" };
  return { top: "S (บน)", bottom: "I (ล่าง)", left: "A (หน้า)", right: "P (หลัง)" };
}

export function renderVolumetricSlice(canvas, opts) {
  const {
    modality = "ct",      // 'ct' | 'mri_t1' | 'mri_t2'
    plane = "axial",      // 'axial' | 'coronal' | 'sagittal'
    slice = 0.70,
    windowWidth = 400,
    windowLevel = 40,
    highlightId = null
  } = opts;

  const size = 256;
  if (canvas.width !== size || canvas.height !== size) {
    canvas.width = size;
    canvas.height = size;
  }
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(size, size);
  const data = img.data;

  const low = windowLevel - windowWidth / 2;
  const invW = 1 / Math.max(1, windowWidth);

  for (let py = 0; py < size; py++) {
    const v = py / (size - 1);
    for (let px = 0; px < size; px++) {
      const u = px / (size - 1);
      const [x, y, z] = mapCanvasToWorld(u, v, plane, slice);
      const sample = sampleAnatomyPoint(x, y, z);

      let gray;
      if (modality === "ct") {
        const norm = (sample.hu - low) * invW;
        gray = Math.max(0, Math.min(255, Math.round(norm * 255)));
      } else if (modality === "mri_t1") {
        gray = Math.max(0, Math.min(255, Math.round(sample.t1 * 245)));
      } else {
        gray = Math.max(0, Math.min(255, Math.round(sample.t2 * 250)));
      }

      // Realistic faint clinical detector noise inside body
      if (sample.id) {
        const n = (((px * 374761393 + py * 668265263) ^ (px * py)) & 15) - 7;
        gray = Math.max(0, Math.min(255, gray + n * 0.55));
      }

      const idx = (py * size + px) * 4;
      if (highlightId && sample.id === highlightId) {
        // Subtle clinical blue-cyan segmentation overlay on selected organ
        data[idx]     = Math.min(255, Math.round(gray * 0.65 + 22));
        data[idx + 1] = Math.min(255, Math.round(gray * 0.85 + 78));
        data[idx + 2] = Math.min(255, Math.round(gray * 0.95 + 115));
      } else {
        data[idx] = data[idx + 1] = data[idx + 2] = gray;
      }
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}
