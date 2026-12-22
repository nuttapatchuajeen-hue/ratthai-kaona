/* ═══════════════════════════════════════════════════════════════════════════
   imaging-sim.js — 2 เครื่องยนต์ประมวลผลภาพและจำลองสรีรวิทยาแบบเรียลไทม์:
     1. Cross-Sectional CT & MRI Engine (Axial / Sagittal / Coronal ·
        CT Hounsfield Windows: Soft Tissue / Lung / Bone / Brain ·
        MRI Sequences: T1 / T2 / FLAIR · คลิกจุดโครงสร้างซิงก์กับโมเดล 3 มิติ)
     2. 5 Live Physiology Simulators (Cardiac ECG/Wiggers · Respiratory O₂-Hb ·
        Renal Nephron GFR · Endocrine Glucose-Insulin · Neural Action Potential)
   หมายเหตุ: ภาพตัดขวางเป็นภาพจำลองเชิงกายวิภาคเพื่อการศึกษาเท่านั้น
   ═══════════════════════════════════════════════════════════════════════════ */
'use strict';

window.ImagingAndSim = (function () {

  /* ═══════════════════════════════════════════════════════════════════════
     PART 1: PROCEDURAL CT / MRI CROSS-SECTIONAL VIEWER
     Coordinates: Human height y in [0.00 .. 1.75] m
     Radiological Convention for Axial: Viewer looks from feet upward ->
       Patient's RIGHT is on the LEFT side of the image (R | L), Anterior at TOP (A)
     ═══════════════════════════════════════════════════════════════════════ */
  const CT_PRESETS = {
    soft:  { name: 'CT Soft Tissue', wl: 40,   ww: 400,  desc: 'เหมาะดูตับ ไต หัวใจ หลอดเลือด และอวัยวะภายใน' },
    lung:  { name: 'CT Lung',        wl: -600, ww: 1500, desc: 'เหมาะดูเนื้อปอด หลอดลม และลมในช่องเยื่อหุ้มปอด' },
    bone:  { name: 'CT Bone',        wl: 400,  ww: 2000, desc: 'เหมาะดูโครงสร้างกระดูกสันหลัง ซี่โครง กะโหลก และข้อต่อ' },
    brain: { name: 'CT Brain',       wl: 40,   ww: 80,   desc: 'หน้าต่างแคบเน้นแยกเนื้อเทา-เนื้อขาวและเลือดออกในสมอง' }
  };

  const MRI_PRESETS = {
    t1:    { name: 'MRI T1-Weighted', desc: 'ไขมันสว่าง · น้ำ/CSF มืด · แยกขอบเขตกายวิภาคชัดเจน ("FAT = bright")' },
    t2:    { name: 'MRI T2-Weighted', desc: 'น้ำ/CSF/ภาวะบวมสว่างมาก · เหมาะดูพยาธิสภาพ ("WW2: Water is bright")' },
    flair: { name: 'MRI FLAIR',       desc: 'กดสัญญาณน้ำ CSF ให้มืด แต่คงรอยโรคอักเสบ/บวมให้สว่างชัด' }
  };

  // Canonical CT Hounsfield Units (HU) & MRI T1/T2/FLAIR intensities (0..255)
  const TISSUE = {
    air:      { hu: -1000, t1: 4,   t2: 4,   flair: 4 },
    lung:     { hu: -720,  t1: 18,  t2: 16,  flair: 16 },
    fat:      { hu: -95,   t1: 235, t2: 195, flair: 170 },
    csf:      { hu: 6,     t1: 24,  t2: 245, flair: 16 },
    urine:    { hu: 8,     t1: 28,  t2: 238, flair: 20 },
    whiteMat: { hu: 28,    t1: 178, t2: 112, flair: 120 },
    grayMat:  { hu: 38,    t1: 138, t2: 155, flair: 158 },
    muscle:   { hu: 48,    t1: 105, t2: 68,  flair: 72 },
    liver:    { hu: 62,    t1: 145, t2: 92,  flair: 96 },
    spleen:   { hu: 50,    t1: 118, t2: 122, flair: 118 },
    kidney:   { hu: 42,    t1: 122, t2: 156, flair: 135 },
    pancreas: { hu: 44,    t1: 150, t2: 115, flair: 118 },
    blood:    { hu: 180,   t1: 42,  t2: 35,  flair: 34 }, // contrast-enhanced CT / flow-void MRI
    marrow:   { hu: 140,   t1: 210, t2: 165, flair: 150 },
    bone:     { hu: 1150,  t1: 14,  t2: 12,  flair: 12 }  // cortical bone bright on CT, dark on MRI!
  };

  function intensityOf(tissueKey, modality, windowKey) {
    const t = TISSUE[tissueKey] || TISSUE.muscle;
    if (modality === 'mri') {
      return t[windowKey] !== undefined ? t[windowKey] : t.t1;
    }
    const p = CT_PRESETS[windowKey] || CT_PRESETS.soft;
    const minHU = p.wl - p.ww / 2;
    const maxHU = p.wl + p.ww / 2;
    const v = ((t.hu - minHU) / (maxHU - minHU)) * 255;
    return Math.max(0, Math.min(255, Math.round(v)));
  }

  function gray(v) { return `rgb(${v},${v},${v})`; }

  function getRegionLabel(yCm) {
    if (yCm >= 156) return 'ศีรษะและสมอง (Head / Cranium)';
    if (yCm >= 146) return 'ลำคอ (Neck · C3–C7)';
    if (yCm >= 121) return 'ทรวงอก (Thorax · T1–T12)';
    if (yCm >= 100) return 'ช่องท้อง (Abdomen · L1–L5)';
    if (yCm >= 85)  return 'อุ้งเชิงกราน (Pelvis)';
    if (yCm >= 52)  return 'ต้นขา (Thigh / Femur)';
    if (yCm >= 46)  return 'ข้อเข่า (Knee Joint)';
    return 'ขาล่างและข้อเท้า (Lower Leg)';
  }

  function renderSlice(canvas, opts) {
    if (!canvas) return [];
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const cx = W / 2, cy = H / 2;
    const { plane, levelNorm, modality, windowKey, sex, showLabels, selectedId } = opts;

    // Dark medical DICOM background
    ctx.fillStyle = '#05070A';
    ctx.fillRect(0, 0, W, H);

    const col = tk => gray(intensityOf(tk, modality, windowKey));
    const pins = []; // [{ id, label, x, y }]
    const isFemale = sex === 'female';

    function drawEllipse(x, y, rx, ry, tk, rot = 0, strokeTk = null, lw = 2) {
      ctx.save();
      ctx.translate(x, y);
      if (rot) ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
      ctx.fillStyle = col(tk);
      ctx.fill();
      if (strokeTk) {
        ctx.strokeStyle = col(strokeTk);
        ctx.lineWidth = lw;
        ctx.stroke();
      }
      ctx.restore();
    }

    function addPin(id, label, x, y) {
      pins.push({ id, label, x, y });
    }

    // Subtle procedural DICOM noise overlay helper
    function drawOrientation(top, bot, left, right) {
      ctx.save();
      ctx.fillStyle = 'rgba(45, 212, 191, 0.78)';
      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(top, cx, 16);
      ctx.fillText(bot, cx, H - 8);
      ctx.textAlign = 'left';
      ctx.fillText(left, 10, cy + 4);
      ctx.textAlign = 'right';
      ctx.fillText(right, W - 10, cy + 4);
      ctx.restore();
    }

    /* ── A. AXIAL PLANE (Horizontal cross-section at y = 0.15 .. 1.72 m) ── */
    if (plane === 'axial') {
      const y = 0.15 + levelNorm * 1.57;
      const yCm = Math.round(y * 100);

      if (y >= 1.57) {
        // HEAD / BRAIN AXIAL SLICE
        const t = Math.min(1, (y - 1.57) / 0.15);
        const rx = (0.78 - Math.abs(t - 0.55) * 0.35) * W * 0.36;
        const ry = (0.92 - Math.abs(t - 0.55) * 0.35) * H * 0.36;
        // Scalp + Skull outer/inner tables + diploe marrow
        drawEllipse(cx, cy, rx + 11, ry + 11, 'fat');
        drawEllipse(cx, cy, rx + 6, ry + 6, 'bone');
        drawEllipse(cx, cy, rx + 2, ry + 2, 'marrow');
        drawEllipse(cx, cy, rx - 2, ry - 2, 'bone');
        // Subarachnoid CSF rim + Cerebral parenchyma
        drawEllipse(cx, cy, rx - 5, ry - 5, 'csf');
        drawEllipse(cx, cy, rx - 9, ry - 9, 'grayMat');
        drawEllipse(cx, cy, rx - 19, ry - 19, 'whiteMat');
        // Interhemispheric falx line
        ctx.strokeStyle = col('csf'); ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(cx, cy - ry + 8); ctx.lineTo(cx, cy + ry - 8); ctx.stroke();

        addPin('skull_cranium', 'กะโหลกศีรษะ', cx - rx - 4, cy - ry * 0.3);
        addPin('frontal_lobe', 'สมองกลีบหน้า', cx - rx * 0.34, cy - ry * 0.45);
        addPin('occipital_lobe', 'สมองกลีบท้ายทอย', cx + rx * 0.32, cy + ry * 0.52);

        if (t > 0.32 && t < 0.72) {
          // Lateral ventricles (butterfly CSF horns!) + Thalami + Basal ganglia
          drawEllipse(cx - 12, cy - 16, 7, 22, 'csf', -0.22);
          drawEllipse(cx + 12, cy - 16, 7, 22, 'csf', 0.22);
          drawEllipse(cx - 14, cy + 20, 8, 18, 'csf', 0.32);
          drawEllipse(cx + 14, cy + 20, 8, 18, 'csf', -0.32);
          drawEllipse(cx - 16, cy + 4, 12, 16, 'grayMat');
          drawEllipse(cx + 16, cy + 4, 12, 16, 'grayMat');
          addPin('limbic_diencephalon', 'Thalamus / Ventricles', cx + 16, cy + 4);
          addPin('temporal_lobe', 'สมองกลีบขมับ', cx + rx * 0.62, cy + 4);
        } else if (t <= 0.32) {
          // Orbits + Brainstem + Cerebellum
          drawEllipse(cx - 28, cy - ry * 0.62, 14, 14, 'csf', 0, 'bone', 2);
          drawEllipse(cx + 28, cy - ry * 0.62, 14, 14, 'csf', 0, 'bone', 2);
          drawEllipse(cx, cy + 6, 16, 15, 'whiteMat'); // Pons
          drawEllipse(cx - 24, cy + 36, 22, 18, 'grayMat'); // Cerebellum
          drawEllipse(cx + 24, cy + 36, 22, 18, 'grayMat');
          addPin('eye_optic', 'ลูกตา / เบ้าตา', cx - 28, cy - ry * 0.62);
          addPin('brainstem', 'ก้านสมอง (Pons)', cx, cy + 6);
          addPin('cerebellum', 'สมองน้อย', cx + 26, cy + 36);
        } else {
          addPin('parietal_lobe', 'สมองกลีบข้าง', cx + rx * 0.42, cy - 4);
        }
      } else if (y >= 1.46) {
        // NECK AXIAL SLICE
        drawEllipse(cx, cy, W * 0.27, H * 0.26, 'fat');
        drawEllipse(cx, cy, W * 0.24, H * 0.23, 'muscle');
        // Cervical vertebra + Spinal cord
        drawEllipse(cx, cy + 22, 22, 18, 'bone');
        drawEllipse(cx, cy + 36, 11, 10, 'csf', 0, 'bone', 3);
        drawEllipse(cx, cy + 36, 6, 5, 'whiteMat');
        // Trachea (air!) + Esophagus + Thyroid butterfly
        drawEllipse(cx, cy - 26, 14, 14, 'air', 0, 'bone', 2);
        drawEllipse(cx, cy - 6, 12, 5, 'muscle');
        drawEllipse(cx - 22, cy - 26, 11, 16, 'liver'); // Thyroid lobes
        drawEllipse(cx + 22, cy - 26, 11, 16, 'liver');
        // Carotid sheath bilaterally (Carotid medial, IJV lateral)
        drawEllipse(cx - 32, cy - 8, 7, 7, 'blood');
        drawEllipse(cx + 32, cy - 8, 7, 7, 'blood');
        drawEllipse(cx - 44, cy - 10, 10, 8, 'blood');
        drawEllipse(cx + 44, cy - 10, 10, 8, 'blood');
        addPin('trachea', 'หลอดลม (Trachea)', cx, cy - 26);
        addPin('thyroid_parathyroid', 'ต่อมไทรอยด์', cx - 22, cy - 26);
        addPin('carotid_arteries', 'Carotid a.', cx + 32, cy - 8);
        addPin('jugular_veins', 'Internal Jugular v.', cx + 46, cy - 10);
        addPin('cervical_spine', 'กระดูกคอ / ไขสันหลัง', cx, cy + 24);
      } else if (y >= 1.21) {
        // THORAX AXIAL SLICE (Heart, Lungs, Aorta, SVC, Spine, Ribs, Sternum)
        const rx = W * (isFemale ? 0.37 : 0.40);
        const ry = H * 0.30;
        drawEllipse(cx, cy, rx + 10, ry + 10, 'fat');
        drawEllipse(cx, cy, rx, ry, 'muscle');
        // Rib ring
        ctx.save();
        ctx.strokeStyle = col('bone'); ctx.lineWidth = 4.5; ctx.setLineDash([16, 12]);
        ctx.beginPath(); ctx.ellipse(cx, cy, rx - 8, ry - 8, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
        // Sternum anteriorly + Thoracic vertebra posteriorly
        drawEllipse(cx, cy - ry + 8, 18, 6, 'bone');
        drawEllipse(cx, cy + ry - 26, 20, 18, 'bone');
        drawEllipse(cx, cy + ry - 8, 9, 8, 'csf', 0, 'bone', 3);
        drawEllipse(cx, cy + ry - 8, 5, 4, 'whiteMat');
        // Right lung (left side of image!) & Left lung (right side of image!)
        drawEllipse(cx - rx * 0.44, cy + 4, rx * 0.38, ry * 0.68, 'lung', -0.08);
        drawEllipse(cx + rx * 0.46, cy + 6, rx * 0.35, ry * 0.64, 'lung', 0.08);

        if (y < 1.38) {
          // 4-Chamber Heart level! (Apex pointing anteriorly & left -> right-top on radiological axial)
          drawEllipse(cx + 12, cy - 12, 46, 42, 'muscle', 0.32, 'fat', 2);
          drawEllipse(cx + 22, cy - 8, 22, 20, 'blood');  // LV (patient's left = image right)
          drawEllipse(cx - 2,  cy - 26, 20, 14, 'blood'); // RV (most anterior!)
          drawEllipse(cx - 22, cy - 4, 15, 16, 'blood');  // RA (patient's right = image left)
          drawEllipse(cx + 10, cy + 16, 18, 12, 'blood'); // LA (most posterior!)
          // Descending thoracic aorta (left-anterior to spine) & Esophagus
          drawEllipse(cx + 18, cy + 42, 12, 12, 'blood');
          drawEllipse(cx + 2,  cy + 30, 8, 5, 'muscle');
          addPin('heart_left_ventricle', 'หัวใจห้องล่างซ้าย (LV)', cx + 24, cy - 8);
          addPin('heart_right_ventricle', 'หัวใจห้องล่างขวา (RV)', cx - 2, cy - 26);
          addPin('heart_right_atrium', 'ห้องบนขวา (RA)', cx - 24, cy - 4);
          addPin('heart_left_atrium', 'ห้องบนซ้าย (LA)', cx + 10, cy + 16);
          addPin('thoracic_abdominal_aorta', 'Descending Aorta', cx + 18, cy + 42);
        } else {
          // Great vessels & Carina level
          drawEllipse(cx - 22, cy - 18, 12, 12, 'blood'); // SVC
          drawEllipse(cx + 4,  cy - 24, 16, 16, 'blood'); // Ascending aorta / Arch
          drawEllipse(cx + 20, cy + 32, 14, 14, 'blood'); // Descending aorta
          drawEllipse(cx,      cy + 2,  11, 10, 'air', 0, 'bone', 1.5); // Trachea / Carina
          addPin('aortic_arch', 'Aortic Arch', cx + 4, cy - 24);
          addPin('superior_vena_cava', 'SVC', cx - 22, cy - 18);
          addPin('trachea', 'Trachea / Carina', cx, cy + 2);
        }
        addPin('right_lung', 'ปอดขวา (R Lung)', cx - rx * 0.62, cy + 16);
        addPin('left_lung',  'ปอดซ้าย (L Lung)', cx + rx * 0.62, cy + 16);
        addPin('thoracic_spine', 'สันหลังอก (T-Spine)', cx, cy + ry - 26);
      } else if (y >= 1.00) {
        // ABDOMEN AXIAL SLICE (Upper: Liver, Stomach, Spleen, Pancreas, Kidneys · Lower: Bowel)
        const rx = W * 0.37, ry = H * 0.29;
        drawEllipse(cx, cy, rx + 12, ry + 12, 'fat');
        drawEllipse(cx, cy, rx, ry, 'muscle');
        drawEllipse(cx, cy, rx - 10, ry - 10, 'fat'); // Peritoneal fat
        // Lumbar vertebra + Psoas muscles + Aorta (left) & IVC (right)
        drawEllipse(cx, cy + ry - 30, 22, 18, 'bone');
        drawEllipse(cx, cy + ry - 10, 9, 8, 'csf', 0, 'bone', 2.5);
        drawEllipse(cx - 30, cy + ry - 26, 15, 18, 'muscle'); // Right psoas
        drawEllipse(cx + 30, cy + ry - 26, 15, 18, 'muscle'); // Left psoas
        drawEllipse(cx + 10, cy + ry - 52, 11, 11, 'blood');  // Abdominal Aorta
        drawEllipse(cx - 14, cy + ry - 50, 12, 9, 'blood');   // IVC
        addPin('thoracic_abdominal_aorta', 'Abdominal Aorta', cx + 10, cy + ry - 52);
        addPin('inferior_vena_cava', 'IVC', cx - 14, cy + ry - 50);
        addPin('lumbar_spine', 'กระดูกเอว (L-Spine)', cx, cy + ry - 30);

        if (y >= 1.12) {
          // Upper Abdomen: Liver (image left), Stomach (image right-anterior), Spleen (image right-posterior), Pancreas, Kidneys
          drawEllipse(cx - rx * 0.44, cy - 14, rx * 0.42, ry * 0.56, 'liver', -0.25);
          drawEllipse(cx - 26, cy - 32, 12, 10, 'urine'); // Gallbladder
          drawEllipse(cx + rx * 0.32, cy - 28, 34, 24, 'air', 0.2, 'muscle', 4); // Stomach with gas
          drawEllipse(cx + rx * 0.62, cy + 20, 22, 32, 'spleen', 0.25);
          drawEllipse(cx + 8, cy - 2, 42, 12, 'pancreas', -0.15); // Pancreas
          drawEllipse(cx - 52, cy + 28, 18, 22, 'kidney', -0.2);
          drawEllipse(cx + 52, cy + 22, 18, 22, 'kidney', 0.2);
          addPin('liver', 'ตับ (Liver)', cx - rx * 0.46, cy - 14);
          addPin('stomach', 'กระเพาะอาหาร', cx + rx * 0.32, cy - 28);
          addPin('spleen', 'ม้าม (Spleen)', cx + rx * 0.62, cy + 20);
          addPin('pancreas', 'ตับอ่อน', cx + 8, cy - 2);
          addPin('right_kidney', 'ไตขวา', cx - 52, cy + 28);
          addPin('left_kidney', 'ไตซ้าย', cx + 52, cy + 22);
        } else {
          // Mid/Lower Abdomen: Bowel loops + Colon
          drawEllipse(cx - rx * 0.65, cy + 4, 18, 22, 'air', 0, 'muscle', 4); // Ascending colon
          drawEllipse(cx + rx * 0.65, cy + 4, 18, 22, 'air', 0, 'muscle', 4); // Descending colon
          for (let i = -2; i <= 2; i++) {
            drawEllipse(cx + i * 22, cy - 22 + Math.abs(i) * 8, 16, 14, 'muscle', 0, 'fat', 2);
          }
          addPin('small_intestine', 'ลำไส้เล็ก', cx, cy - 20);
          addPin('large_intestine', 'ลำไส้ใหญ่', cx - rx * 0.65, cy + 4);
        }
      } else if (y >= 0.85) {
        // PELVIS AXIAL SLICE (Sex-specific!)
        const rx = W * (isFemale ? 0.40 : 0.37), ry = H * 0.28;
        drawEllipse(cx, cy, rx + 12, ry + 12, 'fat');
        drawEllipse(cx, cy, rx, ry, 'muscle');
        drawEllipse(cx, cy, rx - 14, ry - 14, 'fat');
        // Iliac wings / Hip sockets + Sacrum
        drawEllipse(cx - rx * 0.56, cy + 6, 18, 38, 'bone', -0.4);
        drawEllipse(cx + rx * 0.56, cy + 6, 18, 38, 'bone', 0.4);
        drawEllipse(cx, cy + ry - 26, 28, 14, 'bone');
        // Bladder anteriorly + Rectum posteriorly + Uterus/Prostate in between
        drawEllipse(cx, cy - 38, 30, 22, 'urine', 0, 'muscle', 3);
        drawEllipse(cx, cy + 32, 18, 15, 'air', 0, 'muscle', 3);
        addPin('urinary_bladder', 'กระเพาะปัสสาวะ', cx, cy - 38);
        addPin('rectum_anus', 'ลำไส้ตรง', cx, cy + 32);
        addPin('pelvic_girdle', 'กระดูกเชิงกราน', cx - rx * 0.56, cy + 6);
        if (isFemale) {
          drawEllipse(cx, cy - 2, 26, 16, 'muscle');
          drawEllipse(cx - 42, cy - 4, 10, 8, 'kidney');
          drawEllipse(cx + 42, cy - 4, 10, 8, 'kidney');
          addPin('uterus', 'มดลูก (Uterus)', cx, cy - 2);
          addPin('ovaries_tubes', 'รังไข่ (Ovaries)', cx + 42, cy - 4);
        } else {
          drawEllipse(cx, cy - 6, 20, 16, 'liver');
          addPin('prostate', 'ต่อมลูกหมาก (Prostate)', cx, cy - 6);
        }
      } else {
        // LOWER LIMBS AXIAL SLICE (Bilateral Thighs or Knees or Calves)
        const isKnee = y >= 0.46 && y <= 0.53;
        const r = y > 0.52 ? 58 : 44;
        [-1, 1].forEach(s => {
          const lx = cx + s * (r + 14);
          drawEllipse(lx, cy, r + 6, r + 6, 'fat');
          drawEllipse(lx, cy, r, r, 'muscle');
          if (y > 0.52) {
            drawEllipse(lx, cy, 16, 16, 'bone');
            drawEllipse(lx, cy, 7, 7, 'marrow');
            drawEllipse(lx - s * 18, cy - 16, 6, 6, 'blood');
          } else if (isKnee) {
            drawEllipse(lx, cy + 4, 24, 18, 'bone');
            drawEllipse(lx, cy - 26, 14, 8, 'bone'); // Patella
          } else {
            drawEllipse(lx - s * 6, cy - 6, 14, 15, 'bone'); // Tibia
            drawEllipse(lx + s * 20, cy + 6, 7, 7, 'bone');  // Fibula
          }
        });
        if (y > 0.52) {
          addPin('femur', 'กระดูกต้นขา (Femur)', cx + r + 14, cy);
          addPin('quadriceps', 'Quadriceps', cx - r - 14, cy - 30);
        } else if (isKnee) {
          addPin('patella', 'กระดูกสะบ้า', cx + r + 14, cy - 26);
          addPin('knee_ligaments', 'ข้อเข่า / เอ็นไขว้', cx - r - 14, cy + 4);
        } else {
          addPin('tibia_fibula', 'กระดูกหน้าแข้ง/น่อง', cx + r + 14, cy - 6);
          addPin('gastrocnemius_soleus', 'กล้ามเนื้อน่อง', cx - r - 14, cy + 26);
        }
      }
      drawOrientation('A (หน้า)', 'P (หลัง)', 'R (ขวาผู้ป่วย)', 'L (ซ้ายผู้ป่วย)');
      ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
      ctx.font = '500 11px "IBM Plex Mono", monospace';
      ctx.fillText(`AXIAL · Z = ${yCm} cm · ${getRegionLabel(yCm)}`, 10, H - 24);
    }

    /* ── B. SAGITTAL PLANE (Side longitudinal view x = -0.18 .. +0.18 m) ── */
    else if (plane === 'sagittal') {
      const xOff = (levelNorm - 0.5) * 0.36;
      const isMid = Math.abs(xOff) < 0.055;
      // Head, Neck, Torso silhouette facing LEFT (Anterior = Left, Posterior = Right)
      drawEllipse(cx - 2, H * 0.14, 46, 52, 'bone');
      drawEllipse(cx - 2, H * 0.14, 41, 46, 'grayMat');
      drawEllipse(cx - 2, H * 0.14, 34, 38, 'whiteMat');
      // Body torso profile
      drawEllipse(cx, H * 0.54, 72, H * 0.34, 'fat');
      drawEllipse(cx, H * 0.54, 65, H * 0.32, 'muscle');
      if (isMid) {
        // Midsagittal: Corpus callosum, Brainstem, Cerebellum, Spine, Spinal Cord, Heart, Aorta, Bladder, Uterus/Prostate
        drawEllipse(cx - 4, H * 0.13, 20, 8, 'whiteMat'); // Corpus callosum
        drawEllipse(cx + 8, H * 0.19, 10, 18, 'whiteMat'); // Brainstem
        drawEllipse(cx + 24, H * 0.19, 15, 13, 'grayMat'); // Cerebellum
        // Vertebral column & Spinal canal
        for (let i = 0; i < 20; i++) {
          const vy = H * 0.25 + i * (H * 0.030);
          const vx = cx + 30 + Math.sin((i / 20) * Math.PI * 2) * 8;
          drawEllipse(vx, vy, 10, 5.5, 'bone');
          drawEllipse(vx + 13, vy, 4, 6, 'csf');
        }
        // Sternum, Trachea, Heart, Aorta, Liver/Stomach, Bladder, Rectum
        drawEllipse(cx - 46, H * 0.40, 5, 36, 'bone');
        drawEllipse(cx - 22, H * 0.43, 28, 30, 'blood'); // Heart
        drawEllipse(cx + 4,  H * 0.52, 8, 65, 'blood');  // Aorta
        drawEllipse(cx - 24, H * 0.60, 26, 24, 'liver'); // Liver / epigastrium
        drawEllipse(cx - 26, H * 0.80, 18, 14, 'urine'); // Bladder
        drawEllipse(cx + 12, H * 0.82, 11, 22, 'air', 0, 'muscle', 3); // Rectum
        if (isFemale) {
          drawEllipse(cx - 6, H * 0.77, 13, 18, 'muscle', -0.4);
          addPin('uterus', 'มดลูก', cx - 6, H * 0.77);
        } else {
          drawEllipse(cx - 18, H * 0.84, 11, 9, 'liver');
          addPin('prostate', 'ต่อมลูกหมาก', cx - 18, H * 0.84);
        }
        addPin('frontal_lobe', 'สมองใหญ่', cx - 18, H * 0.11);
        addPin('brainstem', 'ก้านสมอง', cx + 8, H * 0.19);
        addPin('cerebellum', 'สมองน้อย', cx + 24, H * 0.19);
        addPin('heart_left_ventricle', 'หัวใจ', cx - 22, H * 0.43);
        addPin('thoracic_spine', 'สันหลังและไขสันหลัง', cx + 32, H * 0.50);
        addPin('urinary_bladder', 'กระเพาะปัสสาวะ', cx - 26, H * 0.80);
      } else {
        // Parasagittal: Lung + Diaphragm + Liver (right) or Stomach/Spleen/Kidney (left)
        drawEllipse(cx - 4, H * 0.40, 44, 58, 'lung');
        if (xOff < 0) {
          drawEllipse(cx - 12, H * 0.58, 42, 34, 'liver');
          drawEllipse(cx + 20, H * 0.64, 16, 26, 'kidney');
          addPin('right_lung', 'ปอดขวา', cx - 4, H * 0.40);
          addPin('liver', 'ตับ (Right lobe)', cx - 12, H * 0.58);
          addPin('right_kidney', 'ไตขวา', cx + 20, H * 0.64);
        } else {
          drawEllipse(cx - 16, H * 0.57, 28, 22, 'air', 0, 'muscle', 4);
          drawEllipse(cx + 22, H * 0.56, 16, 22, 'spleen');
          drawEllipse(cx + 16, H * 0.65, 16, 26, 'kidney');
          addPin('left_lung', 'ปอดซ้าย', cx - 4, H * 0.40);
          addPin('stomach', 'กระเพาะอาหาร', cx - 16, H * 0.57);
          addPin('spleen', 'ม้าม', cx + 22, H * 0.56);
          addPin('left_kidney', 'ไตซ้าย', cx + 16, H * 0.65);
        }
      }
      drawOrientation('S (บน)', 'I (ล่าง)', 'A (หน้า)', 'P (หลัง)');
      ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
      ctx.font = '500 11px "IBM Plex Mono", monospace';
      ctx.fillText(`SAGITTAL · X = ${Math.round(xOff * 100)} cm`, 10, H - 24);
    }

    /* ── C. CORONAL PLANE (Front-to-back slice z = -0.10 .. +0.10 m) ────── */
    else {
      const zOff = (levelNorm - 0.5) * 0.20;
      // Head & Full Torso coronal silhouette (Patient's Right = Left of image)
      drawEllipse(cx, H * 0.14, 44, 52, 'bone');
      drawEllipse(cx, H * 0.14, 39, 46, 'grayMat');
      drawEllipse(cx, H * 0.14, 31, 37, 'whiteMat');
      drawEllipse(cx, H * 0.56, 98, H * 0.34, 'fat');
      drawEllipse(cx, H * 0.56, 90, H * 0.32, 'muscle');
      // Bilateral Lungs
      drawEllipse(cx - 46, H * 0.41, 34, 56, 'lung');
      drawEllipse(cx + 48, H * 0.41, 32, 54, 'lung');
      if (zOff >= -0.02) {
        // Anterior / Mid Coronal: Heart, Trachea, Liver, Stomach, Bowel, Bladder
        drawEllipse(cx, H * 0.31, 7, 24, 'air', 0, 'bone', 1.5);
        drawEllipse(cx + 12, H * 0.44, 34, 30, 'blood', -0.25);
        drawEllipse(cx - 34, H * 0.57, 46, 28, 'liver', -0.18);
        drawEllipse(cx + 38, H * 0.58, 26, 22, 'air', 0.2, 'muscle', 3.5);
        drawEllipse(cx, H * 0.72, 54, 30, 'muscle', 0, 'fat', 2);
        drawEllipse(cx, H * 0.83, 24, 15, 'urine');
        addPin('right_lung', 'ปอดขวา', cx - 48, H * 0.39);
        addPin('left_lung', 'ปอดซ้าย', cx + 50, H * 0.39);
        addPin('heart_left_ventricle', 'หัวใจ', cx + 12, H * 0.44);
        addPin('liver', 'ตับ', cx - 34, H * 0.57);
        addPin('stomach', 'กระเพาะอาหาร', cx + 38, H * 0.58);
        addPin('small_intestine', 'ลำไส้เล็ก', cx, H * 0.72);
        addPin('urinary_bladder', 'กระเพาะปัสสาวะ', cx, H * 0.83);
      } else {
        // Posterior Coronal: Spine, Aorta, IVC, Kidneys, Spleen
        for (let i = 0; i < 16; i++) drawEllipse(cx, H * 0.29 + i * 14, 14, 6, 'bone');
        drawEllipse(cx + 14, H * 0.56, 8, 66, 'blood');
        drawEllipse(cx - 14, H * 0.56, 9, 64, 'blood');
        drawEllipse(cx - 46, H * 0.62, 16, 26, 'kidney');
        drawEllipse(cx + 46, H * 0.60, 16, 26, 'kidney');
        drawEllipse(cx + 66, H * 0.54, 15, 22, 'spleen');
        addPin('right_kidney', 'ไตขวา', cx - 46, H * 0.62);
        addPin('left_kidney', 'ไตซ้าย', cx + 46, H * 0.60);
        addPin('spleen', 'ม้าม', cx + 66, H * 0.54);
        addPin('thoracic_spine', 'แนวสันหลัง', cx, H * 0.46);
      }
      drawOrientation('S (บน)', 'I (ล่าง)', 'R (ขวาผู้ป่วย)', 'L (ซ้ายผู้ป่วย)');
      ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
      ctx.font = '500 11px "IBM Plex Mono", monospace';
      ctx.fillText(`CORONAL · Y = ${Math.round(zOff * 100)} cm`, 10, H - 24);
    }

    // Draw interactive landmark pins on the slice
    if (showLabels) {
      pins.forEach(p => {
        const active = p.id === selectedId;
        ctx.save();
        ctx.beginPath();
        ctx.arc(p.x, p.y, active ? 5.5 : 3.8, 0, Math.PI * 2);
        ctx.fillStyle = active ? '#F59E0B' : '#2DD4BF';
        ctx.fill();
        ctx.strokeStyle = '#05070A';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.font = active ? '600 11px "IBM Plex Sans Thai", sans-serif' : '500 10.5px "IBM Plex Sans Thai", sans-serif';
        const tw = ctx.measureText(p.label).width;
        const bx = Math.max(6, Math.min(W - tw - 14, p.x + 8));
        const by = Math.max(18, Math.min(H - 36, p.y - 6));
        ctx.fillStyle = active ? 'rgba(217, 119, 6, 0.92)' : 'rgba(11, 18, 25, 0.80)';
        ctx.fillRect(bx - 4, by - 11, tw + 8, 15);
        ctx.fillStyle = '#F8FAFC';
        ctx.fillText(p.label, bx, by);
        ctx.restore();
      });
    }

    return pins;
  }

  /* ═══════════════════════════════════════════════════════════════════════
     PART 2: 5 LIVE PHYSIOLOGY SIMULATORS
     ═══════════════════════════════════════════════════════════════════════ */
  const SIM_CONFIGS = {
    cardiac: {
      id: 'cardiac',
      th: 'หัวใจและพลศาสตร์ไหลเวียน (ECG & Wiggers)',
      en: 'Cardiac Hemodynamics & ECG',
      controls: [
        { key: 'hr',        label: 'อัตราการเต้นหัวใจ (HR)', min: 40,  max: 180, step: 2,  unit: 'bpm',  def: 72 },
        { key: 'preload',   label: 'แรงเติมเลือด (Preload / EDV)', min: 70, max: 180, step: 5, unit: 'mL', def: 120 },
        { key: 'afterload', label: 'แรงต้านหลอดเลือด (SVR)', min: 60, max: 160, step: 5, unit: '%', def: 100 }
      ],
      compute(s) {
        const sv = Math.max(25, Math.min(130, Math.round((s.preload - 50) * (100 / Math.max(60, s.afterload)) * (s.hr > 150 ? 0.82 : 1))));
        const co = ((s.hr * sv) / 1000);
        const ef = Math.min(82, Math.round((sv / s.preload) * 100));
        const sbp = Math.round(90 + (sv * 0.42) * (s.afterload / 100));
        const dbp = Math.round(52 + (s.afterload * 0.28) + (s.hr - 70) * 0.14);
        const map = Math.round(dbp + (sbp - dbp) / 3);
        const status = s.hr > 110 ? 'Tachycardia (หัวใจเต้นเร็ว · ช่วง Diastole สั้นลง)'
          : s.hr < 55 ? 'Bradycardia (หัวใจเต้นช้า · อาจพบในนักกีฬาหรือ AV block)'
          : map < 65 ? 'Hypotension (ความดันเฉลี่ย <65 mmHg · เสี่ยงอวัยวะขาดเลือด)'
          : sbp >= 140 ? 'Hypertension (Afterload สูง · ห้องล่างซ้ายทำงานหนัก)'
          : 'สภาวะไหลเวียนโลหิตปกติ (Normotensive Sinus Rhythm)';
        return {
          metrics: [
            { k: 'Cardiac Output', v: co.toFixed(2) + ' L/min' },
            { k: 'Stroke Volume',  v: sv + ' mL' },
            { k: 'BP / MAP',       v: `${sbp}/${dbp} (${map}) mmHg` },
            { k: 'LVEF',           v: ef + '%' }
          ],
          status
        };
      },
      draw(ctx, W, H, s, t) {
        ctx.fillStyle = '#091118';
        ctx.fillRect(0, 0, W, H);
        // ECG millimeter grid
        ctx.strokeStyle = 'rgba(45, 212, 191, 0.10)'; ctx.lineWidth = 1;
        for (let x = 0; x < W; x += 18) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
        for (let y = 0; y < H; y += 18) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

        const freq = s.hr / 60;
        const speed = 1.6;
        // 1. Live ECG Lead II Waveform (top half)
        ctx.strokeStyle = '#34D399'; ctx.lineWidth = 2;
        ctx.beginPath();
        for (let x = 0; x < W; x++) {
          const ph = ((t * speed + x / W * 2.2) * freq) % 1;
          let v = 0;
          if (ph > 0.08 && ph < 0.16) v = 0.18 * Math.sin(((ph - 0.08) / 0.08) * Math.PI); // P
          else if (ph >= 0.21 && ph < 0.235) v = -0.16; // Q
          else if (ph >= 0.235 && ph < 0.265) v = 1.0 * Math.sin(((ph - 0.235) / 0.03) * Math.PI); // R
          else if (ph >= 0.265 && ph < 0.295) v = -0.26; // S
          else if (ph >= 0.38 && ph < 0.54) v = 0.30 * Math.sin(((ph - 0.38) / 0.16) * Math.PI); // T
          const py = H * 0.36 - v * (H * 0.26);
          if (x === 0) ctx.moveTo(x, py); else ctx.lineTo(x, py);
        }
        ctx.stroke();

        // 2. Arterial Pressure Pulse Wave (bottom half — with dicrotic notch!)
        const amp = Math.min(1.4, (s.preload / 120) * (s.afterload / 100));
        ctx.strokeStyle = '#F87171'; ctx.lineWidth = 2;
        ctx.beginPath();
        for (let x = 0; x < W; x++) {
          const ph = ((t * speed + x / W * 2.2) * freq + 0.72) % 1;
          let p;
          if (ph < 0.26) p = Math.pow(Math.sin((ph / 0.26) * Math.PI * 0.85), 1.3);
          else if (ph < 0.34) p = 0.56 - (ph - 0.26) * 2.0; // Dicrotic notch (Aortic valve closure S2)
          else if (ph < 0.42) p = 0.40 + Math.sin(((ph - 0.34) / 0.08) * Math.PI) * 0.14;
          else p = 0.40 * Math.exp(-(ph - 0.42) * 2.6);
          const py = H * 0.86 - p * (H * 0.30) * amp;
          if (x === 0) ctx.moveTo(x, py); else ctx.lineTo(x, py);
        }
        ctx.stroke();

        ctx.fillStyle = '#34D399'; ctx.font = '600 10px "IBM Plex Mono", monospace';
        ctx.fillText(`ECG LEAD II · ${s.hr} BPM`, 8, 15);
        ctx.fillStyle = '#F87171';
        ctx.fillText('AORTIC PRESSURE (Dicrotic Notch = S2)', 8, H * 0.56);
      }
    },

    respiratory: {
      id: 'respiratory',
      th: 'การหายใจและเส้นโค้ง O₂–Hemoglobin',
      en: 'Respiratory Mechanics & O₂–Hb Curve',
      controls: [
        { key: 'rr',   label: 'อัตราการหายใจ (RR)', min: 6, max: 36, step: 1, unit: '/min', def: 14 },
        { key: 'vt',   label: 'ปริมาตรลมหายใจ (Tidal Vol)', min: 250, max: 900, step: 25, unit: 'mL', def: 500 },
        { key: 'fio2', label: 'ความเข้มข้นออกซิเจน (FiO₂)', min: 21, max: 100, step: 1, unit: '%', def: 21 },
        { key: 'ph',   label: 'ความเป็นกรด-ด่างเลือด (pH)', min: 7.15, max: 7.55, step: 0.05, unit: '', def: 7.40 }
      ],
      compute(s) {
        const va = Math.max(0.8, (s.rr * Math.max(50, s.vt - 150)) / 1000);
        const paco2 = Math.min(95, Math.max(16, Math.round(40 * (4.9 / va))));
        const pao2 = Math.max(25, Math.round((s.fio2 / 100) * 713 - paco2 / 0.8 - 10));
        // Bohr effect shift: lower pH shifts P50 right (releases O2 easier)
        const p50 = 27 + (7.40 - s.ph) * 24;
        const n = 2.7;
        const spo2 = Math.min(100, Math.round((Math.pow(pao2, n) / (Math.pow(pao2, n) + Math.pow(p50, n))) * 1000) / 10);
        const status = spo2 < 90 ? 'Hypoxemia (SpO₂ <90% · ภาวะพร่องออกซิเจน!)'
          : paco2 > 45 ? 'Hypoventilation (CO₂ คั่ง · Respiratory Acidosis)'
          : paco2 < 35 ? 'Hyperventilation (CO₂ ต่ำ · Respiratory Alkalosis)'
          : 'การระบายอากาศและการแลกเปลี่ยนก๊าซปกติ';
        return {
          metrics: [
            { k: 'Alveolar Vent (V̇A)', v: va.toFixed(1) + ' L/min' },
            { k: 'PaCO₂',               v: paco2 + ' mmHg' },
            { k: 'PaO₂',                v: pao2 + ' mmHg' },
            { k: 'SpO₂ (P50=' + p50.toFixed(0) + ')', v: spo2 + '%' }
          ],
          status, pao2, spo2, p50
        };
      },
      draw(ctx, W, H, s) {
        ctx.fillStyle = '#091118';
        ctx.fillRect(0, 0, W, H);
        const res = this.compute(s);
        const pad = { l: 34, r: 16, t: 20, b: 24 };
        const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;

        // Axes
        ctx.strokeStyle = 'rgba(148,163,184,0.35)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(pad.l, pad.t); ctx.lineTo(pad.l, H - pad.b); ctx.lineTo(W - pad.r, H - pad.b); ctx.stroke();

        // Normal reference curve (dashed P50 = 27)
        ctx.strokeStyle = 'rgba(148,163,184,0.38)'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let po2 = 0; po2 <= 120; po2 += 2) {
          const sat = Math.pow(po2, 2.7) / (Math.pow(po2, 2.7) + Math.pow(27, 2.7));
          const x = pad.l + (po2 / 120) * pw, y = H - pad.b - sat * ph;
          if (po2 === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke(); ctx.setLineDash([]);

        // Active Bohr-shifted curve
        ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let po2 = 0; po2 <= 120; po2 += 2) {
          const sat = Math.pow(po2, 2.7) / (Math.pow(po2, 2.7) + Math.pow(res.p50, 2.7));
          const x = pad.l + (po2 / 120) * pw, y = H - pad.b - sat * ph;
          if (po2 === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Current patient operating point
        const px = pad.l + (Math.min(120, res.pao2) / 120) * pw;
        const py = H - pad.b - (res.spo2 / 100) * ph;
        ctx.fillStyle = res.spo2 < 90 ? '#F87171' : '#34D399';
        ctx.beginPath(); ctx.arc(px, py, 5.5, 0, Math.PI * 2); ctx.fill();

        ctx.fillStyle = '#CBD5E1'; ctx.font = '500 10px "IBM Plex Mono", monospace';
        ctx.fillText('O₂–Hb Dissociation Curve (Bohr Shift)', pad.l + 4, 13);
        ctx.fillText('100%', 4, pad.t + 6);
        ctx.fillText('PaO₂ (mmHg) →', W - 94, H - 6);
      }
    },

    renal: {
      id: 'renal',
      th: 'การกรองหน่วยไตและสมดุลน้ำ (Nephron GFR)',
      en: 'Renal Filtration & ADH Simulator',
      controls: [
        { key: 'map', label: 'ความดันเลือดเฉลี่ย (MAP)', min: 50, max: 170, step: 5, unit: 'mmHg', def: 95 },
        { key: 'aff', label: 'การหดตัว Afferent (เช่น NSAIDs)', min: 50, max: 150, step: 5, unit: '%', def: 100 },
        { key: 'eff', label: 'การหดตัว Efferent (Ang II / ACEi)', min: 50, max: 150, step: 5, unit: '%', def: 100 },
        { key: 'adh', label: 'ระดับฮอร์โมน ADH (Vasopressin)', min: 0, max: 100, step: 5, unit: '%', def: 50 }
      ],
      compute(s) {
        // Autoregulation plateau between MAP 80–160
        const autoP = s.map < 80 ? 55 * (s.map / 80) : s.map > 160 ? 55 * (1 + (s.map - 160) / 100) : 55;
        const pgc = autoP * (100 / s.aff) * (0.65 + 0.35 * (s.eff / 100));
        const netP = Math.max(0, pgc - 15 - 28); // PGC - PBS(15) - piGC(28)
        const gfr = Math.min(165, Math.round(netP * 10.4));
        const uOsm = Math.round(60 + (s.adh / 100) * 1140);
        const uVol = Math.max(0.4, (gfr / 125) * (1.8 - (s.adh / 100) * 1.3) * 2.2);
        const status = gfr < 60 ? 'GFR ลดต่ำ! (เสี่ยง Pre-renal AKI — เช่น ความดันตก หรือ NSAIDs+ACEi)'
          : uOsm < 200 ? 'ปัสสาวะเจือจางมาก (คล้ายภาวะขาด ADH / Diabetes Insipidus)'
          : uOsm > 900 ? 'ปัสสาวะเข้มข้นสูง (ADH สูงเปิด Aquaporin-2 ดูดน้ำกลับ)'
          : 'การทำงานของหน่วยไตและการกรองอยู่ในเกณฑ์ปกติ';
        return {
          metrics: [
            { k: 'Glomerular P_GC', v: pgc.toFixed(0) + ' mmHg' },
            { k: 'Estimated GFR',   v: gfr + ' mL/min' },
            { k: 'Urine Osmolarity', v: uOsm + ' mOsm/L' },
            { k: 'Urine Output',    v: uVol.toFixed(1) + ' L/day' }
          ],
          status, gfr, uOsm, pgc
        };
      },
      draw(ctx, W, H, s) {
        ctx.fillStyle = '#091118'; ctx.fillRect(0, 0, W, H);
        const r = this.compute(s);
        // Visual bar gauges for Starling Pressure, GFR, and Urine Concentration
        const bars = [
          { lbl: 'P_GC (mmHg)', val: r.pgc, max: 85, col: '#F87171' },
          { lbl: 'GFR (mL/min)', val: r.gfr, max: 160, col: r.gfr < 60 ? '#F59E0B' : '#34D399' },
          { lbl: 'Urine mOsm', val: r.uOsm, max: 1200, col: '#38BDF8' }
        ];
        bars.forEach((b, i) => {
          const y = 26 + i * 44;
          ctx.fillStyle = '#CBD5E1'; ctx.font = '500 10.5px "IBM Plex Mono", monospace';
          ctx.fillText(`${b.lbl}: ${Math.round(b.val)}`, 14, y);
          ctx.fillStyle = 'rgba(255,255,255,0.08)';
          ctx.fillRect(14, y + 6, W - 28, 14);
          ctx.fillStyle = b.col;
          ctx.fillRect(14, y + 6, Math.max(2, Math.min(1, b.val / b.max) * (W - 28)), 14);
        });
      }
    },

    endocrine: {
      id: 'endocrine',
      th: 'สมดุลกลูโคส–อินซูลิน (Glucose Homeostasis)',
      en: 'Glucose–Insulin Feedback Simulator',
      controls: [
        { key: 'carb', label: 'ปริมาณคาร์โบไฮเดรตมื้ออาหาร', min: 0, max: 120, step: 10, unit: 'g', def: 60 },
        { key: 'beta', label: 'ประสิทธิภาพ β-Cell (สร้างอินซูลิน)', min: 0, max: 100, step: 10, unit: '%', def: 100 },
        { key: 'sens', label: 'ความไวต่ออินซูลิน (GLUT4)', min: 20, max: 120, step: 10, unit: '%', def: 100 }
      ],
      compute(s) {
        const eff = (s.beta / 100) * (s.sens / 100);
        const fast = Math.round(84 + (1 - eff) * 95);
        const peak = Math.round(fast + s.carb * (1.7 - eff * 0.95));
        const hr2 = Math.round(fast + (peak - fast) * Math.max(0.18, 1 - eff * 0.78));
        const status = s.beta <= 20 ? 'รูปแบบเบาหวานชนิดที่ 1 (ขาดอินซูลินสิ้นเชิง · น้ำตาลพุ่งสูงค้าง เสี่ยง DKA)'
          : s.sens <= 50 ? 'รูปแบบเบาหวานชนิดที่ 2 (ดื้อต่ออินซูลิน · น้ำตาลหลังอาหาร 2 ชม. ≥200 mg/dL)'
          : hr2 >= 140 ? 'Impaired Glucose Tolerance (ภาวะเสี่ยงก่อนเบาหวาน)'
          : 'การตอบสนองของอินซูลินและกลูโคสปกติ';
        return {
          metrics: [
            { k: 'Fasting Glucose', v: fast + ' mg/dL' },
            { k: 'Peak (1 hr)',     v: peak + ' mg/dL' },
            { k: '2-hr Post-Meal',  v: hr2 + ' mg/dL' },
            { k: 'Insulin Action',  v: Math.round(eff * 100) + '%' }
          ],
          status, fast, peak, hr2, eff
        };
      },
      draw(ctx, W, H, s) {
        ctx.fillStyle = '#091118'; ctx.fillRect(0, 0, W, H);
        const r = this.compute(s);
        const pad = { l: 36, r: 12, t: 18, b: 22 }, pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
        // Renal threshold line (180 mg/dL)
        const y180 = H - pad.b - (180 / 360) * ph;
        ctx.strokeStyle = 'rgba(248,113,113,0.45)'; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(pad.l, y180); ctx.lineTo(W - pad.r, y180); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = '#F87171'; ctx.font = '500 9.5px "IBM Plex Mono", monospace';
        ctx.fillText('180 mg/dL (Renal threshold)', pad.l + 4, y180 - 4);

        // Glucose curve over 4 hours
        ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let i = 0; i <= 80; i++) {
          const hr = (i / 80) * 4;
          const rise = hr < 1 ? Math.sin(hr * Math.PI * 0.5) : Math.exp(-(hr - 1) * (0.25 + r.eff * 0.85));
          const g = r.fast + (r.peak - r.fast) * rise;
          const x = pad.l + (hr / 4) * pw;
          const y = H - pad.b - (Math.min(360, g) / 360) * ph;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Insulin response curve
        ctx.strokeStyle = '#A78BFA'; ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let i = 0; i <= 80; i++) {
          const hr = (i / 80) * 4;
          const ins = (s.beta / 100) * (s.carb / 80) * Math.exp(-Math.pow((hr - 1.1) / 0.85, 2));
          const x = pad.l + (hr / 4) * pw;
          const y = H - pad.b - Math.min(0.85, ins * 0.65) * ph;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.fillStyle = '#FBBF24'; ctx.fillText('Glucose', pad.l, 12);
        ctx.fillStyle = '#A78BFA'; ctx.fillText('Insulin', pad.l + 60, 12);
        ctx.fillStyle = '#94A3B8'; ctx.fillText('0h           2h           4h', pad.l, H - 6);
      }
    },

    neuro: {
      id: 'neuro',
      th: 'ศักย์ไฟฟ้าประสาท (Action Potential)',
      en: 'Neuronal Action Potential Simulator',
      controls: [
        { key: 'stim',  label: 'ความแรงสิ่งเร้า (Stimulus)', min: 0, max: 40, step: 2, unit: 'mV', def: 22 },
        { key: 'kOut',  label: 'โพแทสเซียมนอกเซลล์ [K⁺]o', min: 2.5, max: 7.5, step: 0.5, unit: 'mEq/L', def: 4.0 },
        { key: 'naBlk', label: 'การปิดกั้นช่อง Na⁺ (ยาชา Lidocaine)', min: 0, max: 100, step: 10, unit: '%', def: 0 }
      ],
      compute(s) {
        // Nernst shift for Resting Membrane Potential based on extracellular K+
        const rmp = Math.round(-70 + (s.kOut - 4.0) * 6.5);
        const depol = rmp + s.stim;
        const fired = depol >= -55 && s.naBlk < 70;
        const peak = fired ? Math.round(35 - s.naBlk * 0.55) : depol;
        const status = s.naBlk >= 70 ? 'ช่อง Na⁺ ถูกปิดกั้น (Conduction Block — กลไกยาชาเฉพาะที่!)'
          : !fired ? 'Subthreshold (ไม่ถึงจุด -55 mV · กฎ All-or-None ไม่เกิด Action Potential)'
          : s.kOut >= 6.0 ? 'Hyperkalemia (RMP ยกสูงขึ้น → เสี่ยงหัวใจเต้นผิดจังหวะ/กล้ามเนื้ออ่อนแรง!)'
          : 'เกิด Action Potential สมบูรณ์ (Depolarization → Repolarization → Hyperpolarization)';
        return {
          metrics: [
            { k: 'Resting Vm', v: rmp + ' mV' },
            { k: 'Threshold',  v: '-55 mV' },
            { k: 'Peak Vm',    v: (peak > 0 ? '+' : '') + peak + ' mV' },
            { k: 'AP Fired?',  v: fired ? 'YES (All-or-None)' : 'NO' }
          ],
          status, rmp, fired, peak
        };
      },
      draw(ctx, W, H, s) {
        ctx.fillStyle = '#091118'; ctx.fillRect(0, 0, W, H);
        const r = this.compute(s);
        const mapY = mv => H - 20 - ((mv + 100) / 150) * (H - 36);
        // Threshold dashed line at -55 mV
        ctx.strokeStyle = 'rgba(245,158,11,0.5)'; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(32, mapY(-55)); ctx.lineTo(W - 10, mapY(-55)); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = '#F59E0B'; ctx.font = '500 9.5px "IBM Plex Mono", monospace';
        ctx.fillText('Threshold (-55 mV)', 36, mapY(-55) - 4);

        ctx.strokeStyle = r.fired ? '#2DD4BF' : '#94A3B8'; ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let i = 0; i <= 100; i++) {
          const t = i / 100; // 0..5 ms
          let mv = r.rmp;
          if (r.fired) {
            if (t < 0.18) mv = r.rmp;
            else if (t < 0.25) mv = r.rmp + ((t - 0.18) / 0.07) * (-55 - r.rmp);
            else if (t < 0.34) mv = -55 + ((t - 0.25) / 0.09) * (r.peak + 55);
            else if (t < 0.52) mv = r.peak - ((t - 0.34) / 0.18) * (r.peak + 84);
            else mv = -84 + (1 - Math.exp(-(t - 0.52) * 7)) * (r.rmp + 84);
          } else {
            if (t >= 0.18 && t < 0.45) mv = r.rmp + s.stim * Math.sin(((t - 0.18) / 0.27) * Math.PI);
          }
          const x = 32 + t * (W - 42);
          const y = mapY(mv);
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.fillStyle = '#CBD5E1';
        ctx.fillText('+30', 4, mapY(30) + 4);
        ctx.fillText('-70', 4, mapY(-70) + 4);
      }
    }
  };

  return { CT_PRESETS, MRI_PRESETS, SIM_CONFIGS, renderSlice, getRegionLabel };
})();
