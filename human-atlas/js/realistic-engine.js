/* ═══════════════════════════════════════════════════════════════════════════
   realistic-engine.js — เครื่องยนต์โหลดและแสดงผลกายวิภาค 3 มิติสมจริง (Z-Anatomy GLB)
   โหลดโมเดลความละเอียดสูง 2,827 โครงสร้างจาก 7 ไฟล์ Draco GLB ·
   จำแนกเข้า 15 ระบบร่างกายและเชื่อมกับแฟ้มคลินิก 114 โครงสร้างอัตโนมัติ ·
   รองรับ RoomEnvironment PBR, ตัดระนาบจริง, แยกชั้น, X-Ray, ชีพจรหัวใจ/ปอด และชาย-หญิง
   ═══════════════════════════════════════════════════════════════════════════ */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';
import { buildHraFemaleEntries, buildSchematicFemaleEntries, LABIAL_BRANCHES, labialBranchGeometry, THIGH_CUTANEOUS_BRANCH, thighBranchGeometry, URETER, femaleUreterGeometry } from './female-anatomy.js?v=20261223_v8';
import { buildCapillaryLayer } from './capillary-layer.js?v=20261223_v3';
import { buildFatEntries } from './fat-layer.js?v=20261223_v2';

/* ── 1. Classify every Z-Anatomy mesh (2,827) into our 15 Organ Systems ─── */
function classifySystem15(fileKey, rawName) {
  const n = (rawName || '').toLowerCase();

  if (fileKey === 'skeletal') return 'skeletal';
  if (fileKey === 'muscular') {
    // Move outer investing fascia / sheaths / retinacula to Connective Tissue so red striated muscles shine cleanly!
    if (/fascia|retinaculum|sheath|bursa|intermuscular septum|iliotibial|linea alba/i.test(n)) return 'connective';
    return 'muscular';
  }
  if (fileKey === 'lymphatic') return 'lymphatic';
  if (fileKey === 'joints') return 'connective';

  if (fileKey === 'cardiovascular') {
    // Dural venous sinuses belong to veins (not heart!)
    if (/cavernous|petrosal|sagittal|transverse|sigmoid|straight|occipital|sphenoparietal|marginal|basilar|confluence of/i.test(n)) {
      return 'veins';
    }
    if (/heart|atrium|ventricle|valve|leaflet|cusp|chordae|papillary|septum|myocard|endocard|pericard|coronary|auricle|pectinate|trabecul|fossa ovalis|sinoatrial|atrioventricular|purkinje|crista terminalis|conus arteriosus|interventricular|circumflex.*(heart|coronary)/i.test(n)) {
      return 'heart';
    }
    if (/vein|venous|vena |venae |saphenous|jugular|azygos|hemiazygos|basilic|cephalic|portal|vorticose|tributar/i.test(n)) {
      return 'veins';
    }
    return 'arteries';
  }

  if (fileKey === 'nervous') {
    if (/(eyeball|cornea|sclera|iris|pupil|lens|retina|vitreous|choroid(?! plexus)|ciliary body|lacrimal|optic |cochlea|vestibul|semicircular|labyrinth|tympan|malleus|incus|stapes|olfactory|gustatory|chorda tympani|macula)/i.test(n)) {
      return 'senses';
    }
    return 'nervous';
  }

  if (fileKey === 'visceral') {
    if (/omentum|mesocolon|meso-appendix|peritoneum/i.test(n)) return 'connective';
    if (/gingiva/i.test(n)) return 'skeletal';
    if (/thyroid|parathyroid|suprarenal|adrenal|hypophysis|pituitary|pineal/i.test(n)) return 'endocrine';
    if (/lung|bronch|trachea|pleura|epiglottis|laryngopharynx|nasopharynx|oropharynx|larynx|vocal|glottis/i.test(n)) return 'respiratory';
    if (/mucosa of nasal|tongue|uvula|soft palate/i.test(n)) return 'senses';
    if (/kidney|renal|ureter|urinary bladder|urethra/i.test(n)) return 'urinary';
    if (/prostate|testis|epididymis|ductus deferens|vas deferens|seminal|ejaculatory|penis|scrotum|uterus|ovary|fallopian|vagina|mammary/i.test(n)) return 'reproductive';
    return 'digestive';
  }

  return 'digestive';
}

/* ── 2. Map any Z-Anatomy mesh name to our 114 Rich Thai Clinical IDs ───── */
function mapToCanonicalId(sys15, rawName) {
  const n = (rawName || '').toLowerCase();

  if (sys15 === 'skeletal') {
    if (/tooth|incisor|canine|premolar|molar|gingiva/i.test(n)) return 'teeth_gingiva';
    if (/mandible/i.test(n)) return 'mandible';
    if (/frontal|parietal|temporal|occipital|sphenoid|ethmoid|maxilla|zygomatic|nasal|lacrimal|palatine|vomer|concha|cranium|skull|hyoid/i.test(n)) return 'skull_cranium';
    if (/atlas|axis|cervical vertebra|c[1-7]\b/i.test(n)) return 'cervical_spine';
    if (/thoracic vertebra|t[1-9]\b|t1[0-2]\b/i.test(n)) return 'thoracic_spine';
    if (/lumbar vertebra|l[1-5]\b/i.test(n)) return 'lumbar_spine';
    if (/sacrum|coccyx|sacral/i.test(n)) return 'sacrum_coccyx';
    if (/sternum|manubrium|xiphoid/i.test(n)) return 'sternum';
    if (/rib|costal/i.test(n)) return 'rib_cage';
    if (/clavicle/i.test(n)) return 'clavicle';
    if (/scapula|acromion|coracoid/i.test(n)) return 'scapula';
    if (/humerus/i.test(n)) return 'humerus';
    if (/radius|ulna/i.test(n)) return 'radius_ulna';
    if (/carpal|metacarpal|scaphoid|lunate|triquetr|pisiform|trapezi|capitate|hamate|phalanx.*hand|hand|thumb|finger/i.test(n)) return 'hand_bones';
    if (/hip bone|ilium|ischium|pubis|pelvis|acetabul|obturator/i.test(n)) return 'pelvic_girdle';
    if (/femur|femoral/i.test(n)) return 'femur';
    if (/patella/i.test(n)) return 'patella';
    if (/tibia|fibula/i.test(n)) return 'tibia_fibula';
    if (/tarsal|metatarsal|talus|calcaneus|navicular|cuboid|cuneiform|phalanx.*foot|toe|foot/i.test(n)) return 'foot_bones';
    if (/thyroid cartilage|cricoid|arytenoid|corniculate|cuneiform cartilage/i.test(n)) return 'larynx';
    return 'skull_cranium';
  }

  if (sys15 === 'muscular') {
    if (/masseter|temporalis|pterygoid|buccinator|orbicularis|zygomaticus|frontalis|platysma|digastric|mylohyoid/i.test(n)) return 'masseter_temporalis';
    if (/sternocleidomastoid|scalene|sternohyoid|sternothyroid|omohyoid|longus colli/i.test(n)) return 'scm_neck';
    if (/trapezius|levator scapulae|rhomboid|splenius|erector spinae|semispinalis|multifidus/i.test(n)) return 'trapezius';
    if (/deltoid/i.test(n)) return 'deltoid';
    if (/supraspinatus|infraspinatus|teres minor|subscapularis|teres major/i.test(n)) return 'rotator_cuff';
    if (/pectoralis|subclavius|serratus anterior|intercostal/i.test(n)) return 'pectoralis_major';
    if (/latissimus dorsi/i.test(n)) return 'latissimus_dorsi';
    if (/diaphragm/i.test(n)) return 'diaphragm';
    if (/rectus abdominis|pyramidalis/i.test(n)) return 'rectus_abdominis';
    if (/oblique|transversus abdominis|quadratus lumborum|psoas|iliacus/i.test(n)) return 'external_oblique';
    if (/biceps brachii|brachialis|coracobrachialis/i.test(n)) return 'biceps_brachii';
    if (/triceps brachii|anconeus/i.test(n)) return 'triceps_brachii';
    if (/brachioradialis|pronator|supinator|flexor carpi|extensor carpi|flexor digitorum|extensor digitorum|flexor pollicis|extensor pollicis|palmaris|lumbrical|interosse.*hand|thenar|hypothenar|abductor pollicis|adductor pollicis/i.test(n)) return 'forearm_muscles';
    if (/gluteus|piriformis|tensor fasciae|gemellus|obturator|quadratus femoris/i.test(n)) return 'gluteus_maximus';
    if (/rectus femoris|vastus|sartorius|pectineus|adductor|gracilis/i.test(n)) return 'quadriceps';
    if (/biceps femoris|semitendinosus|semimembranosus|popliteus/i.test(n)) return 'hamstrings';
    if (/gastrocnemius|soleus|plantaris|tibialis|fibularis|peroneus|flexor hallucis|extensor hallucis|foot|sole|plantar/i.test(n)) return 'gastrocnemius_soleus';
    return 'pectoralis_major';
  }

  if (sys15 === 'heart') {
    if (/coronary|interventricular artery|circumflex.*(heart|coronary)|cardiac vein|marginal branch/i.test(n)) return 'coronary_arteries';
    if (/valve|leaflet|cusp|chordae|papillary|annulus/i.test(n)) return 'heart_valves';
    if (/right atrium|sinoatrial|crista terminalis|fossa ovalis|pectinate|right auricle/i.test(n)) return 'heart_right_atrium';
    if (/left atrium|left auricle/i.test(n)) return 'heart_left_atrium';
    if (/right ventricle|conus arteriosus|septomarginal/i.test(n)) return 'heart_right_ventricle';
    return 'heart_left_ventricle';
  }

  if (sys15 === 'arteries') {
    if (/pulmonary/i.test(n)) return 'pulmonary_artery';
    if (/ascending aorta|arch of aorta|aortic arch|brachiocephalic trunk/i.test(n)) return 'aortic_arch';
    if (/thoracic aorta|abdominal aorta|intercostal artery|lumbar artery|phrenic artery|suprarenal/i.test(n)) return 'thoracic_abdominal_aorta';
    if (/cerebral|basilar|communicating|cerebellar|choroidal|ophthalmic|meningeal|vertebral artery/i.test(n)) return 'circle_of_willis';
    if (/carotid|facial|lingual|maxillary|temporal|occipital|thyroid artery|auricular/i.test(n)) return 'carotid_arteries';
    if (/radial|ulnar|palmar|digital.*hand|interosseous.*forearm/i.test(n)) return 'radial_ulnar_artery';
    if (/subclavian|axillary|brachial|humeral|thoracic artery|scapular|thoracodorsal/i.test(n)) return 'subclavian_brachial_artery';
    if (/celiac|coeliac|gastric|hepatic|splenic|mesenteric|pancreatic|colic|intestinal|ileal|jejunal|appendicular|rectal|gastroepiploic|cystic/i.test(n)) return 'celiac_mesenteric_artery';
    if (/renal|testicular|ovarian|gonadal/i.test(n)) return 'renal_arteries';
    return 'iliac_femoral_artery';
  }

  if (sys15 === 'veins') {
    if (/pulmonary vein/i.test(n)) return 'pulmonary_veins';
    if (/superior vena cava|brachiocephalic vein|azygos|hemiazygos|intercostal vein/i.test(n)) return 'superior_vena_cava';
    if (/inferior vena cava|hepatic vein|renal vein|suprarenal vein|lumbar vein/i.test(n)) return 'inferior_vena_cava';
    if (/jugular|sinus|cerebral vein|facial vein|temporal vein|thyroid vein|ophthalmic vein|vertebral vein/i.test(n)) return 'jugular_veins';
    if (/portal|splenic vein|mesenteric vein|gastric vein|colic vein|cystic vein|pancreatic vein/i.test(n)) return 'hepatic_portal_vein';
    if (/subclavian vein|axillary vein|brachial vein|cephalic|basilic|cubital|radial vein|ulnar vein|hand|palmar/i.test(n)) return 'upper_limb_veins';
    return 'lower_limb_veins';
  }

  if (sys15 === 'nervous') {
    if (/frontal|precentral|broca|olfactory/i.test(n)) return 'frontal_lobe';
    if (/parietal|postcentral|precuneus|angular|supramarginal/i.test(n)) return 'parietal_lobe';
    if (/temporal|hippocamp|amygdala|fusiform|uncus|parahippocamp/i.test(n)) return 'temporal_lobe';
    if (/occipital|calcarine|cuneus|lingual gyrus/i.test(n)) return 'occipital_lobe';
    if (/cerebell|floccul|vermis|dentate/i.test(n)) return 'cerebellum';
    if (/brainstem|midbrain|mesencephal|pons|pontine|medulla oblongata|pyramid|olive|tegmentum|substantia|peduncle|collicul/i.test(n)) return 'brainstem';
    if (/thalamus|hypothalamus|corpus callosum|fornix|cingulate|septum|caudate|putamen|pallidus|striatum|capsule|ventricle|choroid plexus|insula|limbic|mammillary|basal/i.test(n)) return 'limbic_diencephalon';
    if (/vagus|recurrent laryngeal|laryngeal nerve/i.test(n)) return 'vagus_nerve';
    if (/phrenic/i.test(n)) return 'phrenic_nerve';
    if (/brachial plexus|median nerve|ulnar nerve|radial nerve|axillary nerve|musculocutaneous|suprascapular|thoracic nerve|thoracodorsal|pectoral nerve|digital.*hand|palmar|antebrachial|subscapular/i.test(n)) return 'brachial_plexus_nerves';
    if (/sciatic|tibial|fibular|peroneal|femoral nerve|obturator|gluteal|sural|saphenous|plantar|pudendal|lumbosacral|genitofemoral|ilioinguinal|iliohypogastric|cutaneous.*thigh/i.test(n)) return 'sciatic_femoral_nerve';
    return 'spinal_cord';
  }

  if (sys15 === 'senses') {
    if (/eye|optic|cornea|sclera|iris|pupil|lens|retina|vitreous|choroid|ciliary|lacrimal|macula/i.test(n)) return 'eye_optic';
    if (/cochlea|vestibul|semicircular|labyrinth|tympan|malleus|incus|stapes|ear/i.test(n)) return 'ear_vestibulocochlear';
    if (/nasal|olfactory/i.test(n)) return 'olfactory_nasal';
    return 'tongue_gustatory';
  }

  if (sys15 === 'respiratory') {
    if (/larynx|epiglottis|vocal|glottis|pharynx/i.test(n)) return 'larynx';
    if (/trachea/i.test(n)) return 'trachea';
    if (/bronch/i.test(n)) return 'bronchial_tree';
    if (/pleura/i.test(n)) return 'pleura';
    if (/left lung/i.test(n)) return 'left_lung';
    return 'right_lung';
  }

  if (sys15 === 'digestive') {
    if (/parotid|submandibular|sublingual/i.test(n)) return 'salivary_glands';
    if (/appendix/i.test(n)) return 'appendix';
    if (/oesophagus|esophagus/i.test(n)) return 'esophagus';
    if (/stomach|gastric|omentum/i.test(n)) return 'stomach';
    if (/liver|hepatic/i.test(n)) return 'liver';
    if (/gallbladder|bile|cystic/i.test(n)) return 'gallbladder';
    if (/pancrea/i.test(n)) return 'pancreas';
    if (/duodenum/i.test(n)) return 'duodenum';
    if (/jejunum|ileum|small intestine/i.test(n)) return 'small_intestine';
    if (/rectum|anal/i.test(n)) return 'rectum_anus';
    if (/colon|cecum|caecum|taenia|mesocolon/i.test(n)) return 'large_intestine';
    return 'stomach';
  }

  if (sys15 === 'urinary') {
    if (/kidney\.r|right kidney|renal pelvis\.r/i.test(n)) return 'right_kidney';
    if (/kidney\.l|left kidney|renal pelvis\.l/i.test(n)) return 'left_kidney';
    if (/ureter/i.test(n)) return 'ureters';
    return 'urinary_bladder';
  }

  if (sys15 === 'lymphatic') {
    if (/spleen/i.test(n)) return 'spleen';
    if (/thymus/i.test(n)) return 'thymus';
    if (/tonsil/i.test(n)) return 'tonsils';
    if (/thoracic duct|cisterna/i.test(n)) return 'thoracic_duct';
    return 'lymph_nodes';
  }

  if (sys15 === 'endocrine') {
    if (/hypophysis|pituitary|pineal/i.test(n)) return 'pituitary_pineal';
    if (/thyroid|parathyroid/i.test(n)) return 'thyroid_parathyroid';
    if (/suprarenal|adrenal/i.test(n)) return 'adrenal_glands';
    return 'pancreatic_islets';
  }

  if (sys15 === 'reproductive') {
    if (/prostate|seminal|ejaculatory/i.test(n)) return 'prostate';
    if (/uterus|cervix|vagina/i.test(n)) return 'uterus';
    if (/ovary|fallopian/i.test(n)) return 'ovaries_tubes';
    if (/mammary/i.test(n)) return 'mammary_glands';
    return 'testes_epididymis';
  }

  if (sys15 === 'connective') {
    if (/pericard/i.test(n)) return 'pericardium';
    if (/cruciate|meniscus|patellar|collateral.*knee|knee|popliteal/i.test(n)) return 'knee_ligaments';
    if (/calcaneal|achilles|ankle|talofibular|deltoid ligament/i.test(n)) return 'achilles_tendon';
    if (/intervertebral|longitudinal ligament|flavum|nuchal|supraspinous|interspinous|atlanto/i.test(n)) return 'intervertebral_discs';
    if (/glenohumeral|coracohumeral|coracoacromial|labrum|acromioclavicular|sternoclavicular|shoulder/i.test(n)) return 'shoulder_capsule';
    return 'linea_alba_fascia';
  }

  return 'skin_envelope';
}

/* ── 3. Fast, Realistic Medical PBR Material per System (Zero Clearcoat Lag) ─ */
function enhanceMedicalMaterial(origMat, sys15, clippingPlanes) {
  const baseCol = (origMat && origMat.color) ? origMat.color.clone() : new THREE.Color('#D8C8B8');
  const name = (origMat && origMat.name ? origMat.name : '').toLowerCase();

  let roughness = 0.45, metalness = 0.04;
  if (sys15 === 'skeletal') {
    baseCol.lerp(new THREE.Color('#EAE0CA'), 0.28);
    roughness = 0.56;
  } else if (sys15 === 'muscular') {
    baseCol.lerp(new THREE.Color('#9E3636'), 0.18);
    roughness = 0.48;
  } else if (sys15 === 'heart') {
    baseCol.lerp(new THREE.Color('#B82936'), 0.20);
    roughness = 0.34;
  } else if (sys15 === 'arteries') {
    if (!/pulmonary/.test(name)) baseCol.lerp(new THREE.Color('#CE2830'), 0.28);
    roughness = 0.30;
  } else if (sys15 === 'veins') {
    baseCol.lerp(new THREE.Color('#2864A8'), 0.24);
    roughness = 0.32;
  } else if (sys15 === 'nervous') {
    roughness = 0.40;
  } else if (sys15 === 'respiratory' || sys15 === 'digestive' || sys15 === 'urinary' || sys15 === 'endocrine' || sys15 === 'reproductive') {
    roughness = 0.36;
  } else if (sys15 === 'lymphatic') {
    roughness = 0.42;
  }

  return new THREE.MeshStandardMaterial({
    color: baseCol,
    roughness,
    metalness,
    transparent: origMat && origMat.transparent ? true : false,
    opacity: (origMat && origMat.opacity !== undefined) ? origMat.opacity : 1.0,
    side: THREE.FrontSide,
    clippingPlanes: clippingPlanes || []
  });
}

/* ── 4. Full-Body Sculpted 3D Skin Envelope + Scalp/Nails + Supplemental Organs ── */
function loftTube(slices, segs = 22) {
  const pos = [], idx = [];
  for (let i = 0; i < slices.length; i++) {
    const sl = slices[i];
    const cx = sl.cx || 0, cz = sl.cz || 0, rx = sl.rx, rz = sl.rz ?? rx;
    for (let j = 0; j <= segs; j++) {
      const a = (j / segs) * Math.PI * 2;
      pos.push(cx + Math.cos(a) * rx, sl.y, cz + Math.sin(a) * rz);
    }
  }
  const st = segs + 1;
  for (let i = 0; i < slices.length - 1; i++) {
    for (let j = 0; j < segs; j++) {
      const A = i * st + j, B = (i + 1) * st + j, C = (i + 1) * st + j + 1, D = i * st + j + 1;
      idx.push(A, D, B, B, D, C);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function createFullBodySkinEntries(isFemale, clippingPlanes) {
  const sW = isFemale ? 0.90 : 1.02;
  const hW = isFemale ? 1.07 : 0.97;
  const wW = isFemale ? 0.80 : 0.95;

  const skinMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#E3C3AA'),
    roughness: 0.44,
    metalness: 0.02,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side: THREE.FrontSide,
    clippingPlanes: clippingPlanes || []
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#5C4A42'),
    roughness: 0.52,
    metalness: 0.08,
    transparent: true,
    opacity: 0.12,
    depthWrite: false,
    side: THREE.DoubleSide,
    clippingPlanes: clippingPlanes || []
  });
  const nailMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#F3D8CE'),
    roughness: 0.24,
    metalness: 0.05,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
    clippingPlanes: clippingPlanes || []
  });

  const skinMeshes = [];
  const scalpNailMeshes = [];
  const addS = (geom, pos, rot, scl) => {
    const m = new THREE.Mesh(geom, skinMat);
    if (pos) m.position.set(pos[0], pos[1], pos[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    if (scl) m.scale.set(scl[0], scl[1], scl[2]);
    skinMeshes.push(m);
    return m;
  };

  // 1. Torso & Neck calibrated to Z-Anatomy Pelvis (y=0.79) -> Shoulders (y=1.43) -> Neck (y=1.54)
  const slices = [
    { y: 0.78, rx: 0.145 * hW, rz: 0.102, zOff: -0.015 },
    { y: 0.86, rx: 0.168 * hW, rz: 0.114, zOff: -0.012 },
    { y: 0.95, rx: 0.156 * hW, rz: 0.108, zOff: -0.008 },
    { y: 1.04, rx: 0.135 * wW, rz: 0.098, zOff: -0.004 },
    { y: 1.13, rx: 0.132 * wW, rz: 0.098, zOff: -0.006 },
    { y: 1.23, rx: 0.152 * sW, rz: 0.112, zOff: -0.006 },
    { y: 1.32, rx: 0.172 * sW, rz: isFemale ? 0.128 : 0.116, zOff: -0.004 },
    { y: 1.40, rx: 0.198 * sW, rz: 0.108, zOff: -0.014 },
    { y: 1.45, rx: 0.165 * sW, rz: 0.086, zOff: -0.018 },
    { y: 1.49, rx: 0.062,      rz: 0.058, zOff: -0.014 },
    { y: 1.56, rx: 0.056,      rz: 0.055, zOff: -0.006 }
  ];
  const segs = 32, pos = [], idx = [];
  for (let i = 0; i < slices.length; i++) {
    const sl = slices[i];
    for (let j = 0; j <= segs; j++) {
      const a = (j / segs) * Math.PI * 2;
      let x = Math.cos(a) * sl.rx, z = Math.sin(a) * sl.rz + sl.zOff;
      if (isFemale && sl.y > 1.26 && sl.y < 1.38 && Math.sin(a) > 0.30) {
        z += 0.026 * Math.exp(-Math.pow((Math.abs(x) - 0.075) / 0.052, 2)) * Math.sin(a);
      }
      pos.push(x, sl.y, z);
    }
  }
  const st = segs + 1;
  for (let i = 0; i < slices.length - 1; i++) {
    for (let j = 0; j < segs; j++) {
      const A = i * st + j, B = (i + 1) * st + j, C = (i + 1) * st + j + 1, D = i * st + j + 1;
      idx.push(A, D, B, B, D, C);
    }
  }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  tg.setIndex(idx);
  tg.computeVertexNormals();
  addS(tg);

  // 2. Sculpted Cranium, Face & Ears (calibrated to Frontal bone y=1.60..1.70, Mandible y=1.50..1.58)
  addS(new THREE.SphereGeometry(0.095, 22, 18), [0, 1.628, 0.005], null, [0.84, 1.08, 1.02]);
  addS(new THREE.SphereGeometry(0.068, 16, 14), [0, 1.548, 0.028], null, [0.82, 0.96, 0.88]); // jaw/chin
  [-1, 1].forEach(s => addS(new THREE.SphereGeometry(0.018, 10, 8), [s * 0.082, 1.610, -0.006], null, [0.42, 1.45, 0.82]));

  // 3. Full Bilateral Arms, Forearms, Palms, 5 Fingers & Fingernails!
  [-1, 1].forEach(s => {
    // Deltoid cap
    addS(new THREE.SphereGeometry(0.058 * sW, 14, 12), [s * 0.188 * sW, 1.385, -0.022], null, [1.0, 1.08, 0.92]);
    // Upper arm + Forearm loft aligned to Humerus (1.38->1.09) & Radius/Ulna (1.09->0.855)
    addS(loftTube([
      { y: 1.385, cx: s * 0.194 * sW, cz: -0.025, rx: 0.052, rz: 0.050 },
      { y: 1.240, cx: s * 0.214 * sW, cz: -0.028, rx: 0.046, rz: 0.045 },
      { y: 1.095, cx: s * 0.232 * sW, cz: -0.024, rx: 0.041, rz: 0.040 },
      { y: 0.975, cx: s * 0.250 * sW, cz: -0.012, rx: 0.036, rz: 0.034 },
      { y: 0.858, cx: s * 0.264 * sW, cz:  0.004, rx: 0.026, rz: 0.022 }
    ], 16));
    // Sculpted Palm
    addS(new THREE.SphereGeometry(0.042, 12, 10), [s * 0.278 * sW, 0.802, 0.016], [0, 0, -s * 0.18], [0.85, 1.25, 0.42]);
    // 5 Fingers + 5 Fingernail plates per hand!
    const fSpecs = [
      { dx: -0.022, dy: -0.028, dz: 0.014, len: 0.052, r: 0.009, tilt: -0.45 }, // Thumb
      { dx: -0.012, dy: -0.068, dz: 0.006, len: 0.072, r: 0.0075, tilt: -0.14 },
      { dx:  0.002, dy: -0.074, dz: 0.004, len: 0.080, r: 0.0078, tilt: -0.06 },
      { dx:  0.014, dy: -0.068, dz: 0.002, len: 0.072, r: 0.0072, tilt:  0.02 },
      { dx:  0.024, dy: -0.058, dz: 0.000, len: 0.056, r: 0.0065, tilt:  0.10 }
    ];
    fSpecs.forEach(f => {
      const fx = s * (0.278 * sW + f.dx);
      const fy = 0.802 + f.dy;
      const fz = 0.016 + f.dz;
      addS(new THREE.CapsuleGeometry(f.r, f.len * 0.65, 5, 8), [fx, fy, fz], [0, 0, s * f.tilt]);
      const nail = new THREE.Mesh(new THREE.BoxGeometry(f.r * 1.35, 0.012, 0.003), nailMat);
      nail.position.set(fx, fy - f.len * 0.42, fz - f.r * 0.85);
      scalpNailMeshes.push(nail);
    });
  });

  // 4. Full Bilateral Legs, Knees, Calves, Ankles, Feet & Toenails!
  [-1, 1].forEach(s => {
    addS(loftTube([
      { y: 0.840, cx: s * 0.095 * hW, cz: -0.018, rx: 0.082 * hW, rz: 0.080 },
      { y: 0.650, cx: s * 0.088 * hW, cz: -0.022, rx: 0.068,      rz: 0.068 },
      { y: 0.440, cx: s * 0.078,      cz: -0.026, rx: 0.053,      rz: 0.055 },
      { y: 0.280, cx: s * 0.076,      cz: -0.032, rx: 0.052,      rz: 0.056 },
      { y: 0.090, cx: s * 0.078,      cz: -0.032, rx: 0.035,      rz: 0.038 }
    ], 18));
    // Sculpted Foot (Heel z=-0.085 -> Forefoot/Toes z=+0.115)
    addS(new THREE.SphereGeometry(0.055, 14, 12), [s * 0.080, 0.034, 0.012], null, [0.76, 0.56, 1.95]);
    for (let t = 0; t < 5; t++) {
      const tx = s * (0.054 + t * 0.013);
      const nail = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.003, 0.010), nailMat);
      nail.position.set(tx, 0.030, 0.114 - t * 0.006);
      scalpNailMeshes.push(nail);
    }
  });

  // 5. Sculpted Scalp & Hair Silhouette Cap (Male short contour / Female shoulder drape)
  const scalpCap = new THREE.Mesh(new THREE.SphereGeometry(0.098, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.60), hairMat);
  scalpCap.scale.set(0.86, 1.08, 1.06);
  scalpCap.position.set(0, 1.635, -0.002);
  scalpCap.rotation.x = -0.22;
  scalpNailMeshes.push(scalpCap);
  if (isFemale) {
    const hairBack = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.092, 0.18, 18, 1, true, Math.PI * 0.55, Math.PI * 0.90), hairMat);
    hairBack.position.set(0, 1.545, -0.028);
    scalpNailMeshes.push(hairBack);
  }

  const makeEntry = (zaName, canonId, meshes) => {
    const g = new THREE.Group();
    meshes.forEach(m => {
      m.userData.zaName = zaName;
      m.userData.structId = canonId;
      m.userData.system = 'integumentary';
      g.add(m);
    });
    return { zaName, canonId, sys15: 'integumentary', group: g, meshes, sex: isFemale ? 'female' : 'male' };
  };

  return [
    makeEntry(isFemale ? 'Full-Body Skin Envelope (Female)' : 'Full-Body Skin Envelope (Male)', 'skin_envelope', skinMeshes),
    makeEntry(isFemale ? 'Scalp, Hair & Nails (Female)' : 'Scalp, Hair & Nails (Male)', 'cranial_scalp_nails', scalpNailMeshes)
  ];
}

function createSupplementalOrgans(clippingPlanes) {
  const makeEntry = (zaName, canonId, sys15, meshes, explodeVec) => {
    const g = new THREE.Group();
    meshes.forEach(m => {
      m.userData.zaName = zaName;
      m.userData.structId = canonId;
      m.userData.system = sys15;
      g.add(m);
    });
    return { zaName, canonId, sys15, group: g, meshes, explodeVec, sex: 'both' };
  };

  // 1. Fibrous Pericardium enveloping real Z-Anatomy Heart
  const periMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#D8C8D4'), roughness: 0.34, transparent: true, opacity: 0.34,
    depthWrite: false, side: THREE.DoubleSide, clippingPlanes: clippingPlanes || []
  });
  const periSac = new THREE.Mesh(new THREE.SphereGeometry(0.068, 22, 18), periMat);
  periSac.scale.set(0.95, 1.12, 0.88);
  periSac.position.set(0.014, 1.286, 0.034);

  // 3. Thoracic Duct & Cisterna Chyli (L2 -> Left Venous Angle)
  const tdMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#34D399'), roughness: 0.32, side: THREE.FrontSide, clippingPlanes: clippingPlanes || []
  });
  const cisterna = new THREE.Mesh(new THREE.SphereGeometry(0.009, 12, 10), tdMat);
  cisterna.scale.set(0.85, 1.85, 0.85);
  cisterna.position.set(0.004, 1.068, -0.022);
  const tdCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.004, 1.080, -0.022),
    new THREE.Vector3(0.003, 1.210, -0.026),
    new THREE.Vector3(0.012, 1.335, -0.024),
    new THREE.Vector3(0.024, 1.430, -0.012),
    new THREE.Vector3(0.040, 1.404,  0.005)
  ]);
  const tdTube = new THREE.Mesh(new THREE.TubeGeometry(tdCurve, 30, 0.0032, 8, false), tdMat);

  // 4. Bilateral Phrenic Nerves (C3-C5 -> Flanking Heart -> Diaphragm Domes)
  const phrMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#E5B82A'), roughness: 0.36, side: THREE.FrontSide, clippingPlanes: clippingPlanes || []
  });
  const phrMeshes = [-1, 1].map(s => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.034, 1.482, -0.010),
      new THREE.Vector3(s * 0.042, 1.392,  0.012),
      new THREE.Vector3(s * 0.062, 1.298,  0.030),
      new THREE.Vector3(s * 0.072, 1.212,  0.022)
    ]);
    return new THREE.Mesh(new THREE.TubeGeometry(c, 26, 0.0024, 7, false), phrMat);
  });

  // 5. Endocrine Pancreatic Islets of Langerhans studded inside real Z-Anatomy Pancreas!
  const islMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#A855F7'), emissive: new THREE.Color('#7C3AED'), emissiveIntensity: 0.25,
    roughness: 0.28, clippingPlanes: clippingPlanes || []
  });
  const islMeshes = [];
  for (let i = 0; i < 18; i++) {
    const u = i / 17;
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 8, 6), islMat);
    m.position.set(
      -0.028 + u * 0.092,
      1.095 + u * 0.048 + Math.sin(i * 2.1) * 0.007,
      0.016 + Math.cos(i * 1.7) * 0.012
    );
    islMeshes.push(m);
  }

  return [
    makeEntry('Fibrous & Serous Pericardium', 'pericardium', 'connective', [periSac], new THREE.Vector3(0, 0.02, 0.16)),
    makeEntry('Thoracic Duct & Cisterna Chyli', 'thoracic_duct', 'lymphatic', [cisterna, tdTube], new THREE.Vector3(0.04, 0.02, -0.05)),
    makeEntry('Left & Right Phrenic Nerves (C3–C5)', 'phrenic_nerve', 'nervous', phrMeshes, new THREE.Vector3(0, 0.03, 0.08)),
    makeEntry('Islets of Langerhans (Endocrine Pancreas)', 'pancreatic_islets', 'endocrine', islMeshes, new THREE.Vector3(0.04, 0, 0.09))
  ];
}

/* ── 4B. 6 Regional Microvascular Capillary Beds (Red → Violet → Blue Plexuses!) ── */
function createCapillaryBedEntries(clippingPlanes) {
  const cRed = new THREE.Color('#FF2A4B');
  const cMid = new THREE.Color('#C048A8');
  const cBlue = new THREE.Color('#2E86FF');

  const capMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.30,
    metalness: 0.08,
    emissive: new THREE.Color('#3B1228'),
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.92,
    clippingPlanes: clippingPlanes || []
  });

  // Deterministic pseudo-random helper so capillary networks look natural & repeatable
  function mulberry(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Build one merged BufferGeometry of delicate red->purple->blue capillary arcades (1 draw call per bed!)
  function buildColoredCapTube(pts, radius, tubularSegs = 12) {
    const curve = new THREE.CatmullRomCurve3(pts);
    const geom = new THREE.TubeGeometry(curve, tubularSegs, radius, 5, false);
    const nonIdx = geom.index ? geom.toNonIndexed() : geom;
    const pos = nonIdx.attributes.position;
    const uv = nonIdx.attributes.uv;
    const colors = new Float32Array(pos.count * 3);
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const u = uv ? uv.getX(i) : 0.5;
      if (u < 0.5) tmp.copy(cRed).lerp(cMid, u * 2);
      else tmp.copy(cMid).lerp(cBlue, (u - 0.5) * 2);
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }
    nonIdx.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    if (nonIdx !== geom) geom.dispose();
    return nonIdx;
  }

  function makeBed(zaName, strands, tubeRadius, explodeVec, isCardiac = false) {
    const geoms = strands.map(pts => buildColoredCapTube(pts, tubeRadius, 12));
    const merged = BufferGeometryUtils.mergeGeometries(geoms, false);
    geoms.forEach(g => g.dispose());
    const mesh = new THREE.Mesh(merged, capMat.clone());
    mesh.userData.zaName = zaName;
    mesh.userData.structId = 'capillary_beds';
    mesh.userData.system = 'arteries';
    mesh.userData.isCapillaryBed = true;
    const g = new THREE.Group();
    g.name = zaName;
    g.add(mesh);
    return {
      zaName, canonId: 'capillary_beds', sys15: 'arteries',
      group: g, meshes: [mesh], explodeVec, sex: 'both',
      isCapillaryBed: true, isCardiacCap: isCardiac
    };
  }

  function makeEllipsoidPlexus(cx, cy, cz, rx, ry, rz, count, seed) {
    const rnd = mulberry(seed);
    const strands = [];
    for (let i = 0; i < count; i++) {
      const a0 = rnd() * Math.PI * 2;
      const p0 = (rnd() - 0.5) * Math.PI * 0.85;
      const a1 = a0 + (rnd() - 0.5) * 1.15;
      const p1 = Math.max(-1.3, Math.min(1.3, p0 + (rnd() - 0.5) * 0.95));
      const pts = [];
      const steps = 4;
      for (let k = 0; k <= steps; k++) {
        const f = k / steps;
        const a = a0 + (a1 - a0) * f + Math.sin(f * Math.PI) * (rnd() - 0.5) * 0.35;
        const ph = p0 + (p1 - p0) * f + Math.sin(f * Math.PI) * (rnd() - 0.5) * 0.25;
        const radScale = 0.86 + 0.18 * Math.sin(f * Math.PI);
        pts.push(new THREE.Vector3(
          cx + Math.cos(ph) * Math.cos(a) * rx * radScale,
          cy + Math.sin(ph) * ry * radScale,
          cz + Math.cos(ph) * Math.sin(a) * rz * radScale
        ));
      }
      strands.push(pts);
    }
    return strands;
  }

  // 1. Cerebral Cortical Capillary Plexus (Left & Right Hemispheres)
  const brainStrands = [
    ...makeEllipsoidPlexus(-0.036, 1.648, 0.004, 0.034, 0.044, 0.064, 16, 101),
    ...makeEllipsoidPlexus( 0.036, 1.648, 0.004, 0.034, 0.044, 0.064, 16, 102)
  ];

  // 2. Myocardial Capillary Network (Embracing beating left & right ventricles!)
  const heartStrands = makeEllipsoidPlexus(0.018, 1.292, 0.044, 0.044, 0.052, 0.038, 22, 202);

  // 3. Pulmonary Alveolar Capillary Plexus (Bilateral lungs)
  const lungStrands = [
    ...makeEllipsoidPlexus(-0.082, 1.335, 0.006, 0.042, 0.088, 0.052, 18, 301),
    ...makeEllipsoidPlexus( 0.084, 1.335, 0.006, 0.038, 0.085, 0.050, 18, 302)
  ];

  // 4. Hepatic Sinusoidal Capillary Network (Right hepatic lobe)
  const liverStrands = makeEllipsoidPlexus(-0.052, 1.168, 0.042, 0.056, 0.042, 0.046, 20, 404);

  // 5. Renal Cortical Capillary Plexus (Bilateral kidneys)
  const renalStrands = [
    ...makeEllipsoidPlexus(-0.062, 1.072, -0.048, 0.024, 0.042, 0.022, 12, 501),
    ...makeEllipsoidPlexus( 0.064, 1.084, -0.048, 0.024, 0.042, 0.022, 12, 502)
  ];

  // 6. Digital Acral Capillary Loops (All 10 fingertips + bilateral toes — CRT & SpO2 site!)
  const digitalStrands = [];
  [-1, 1].forEach(s => {
    const fSpecs = [
      { dx: -0.022, dy: -0.046, dz: 0.014 },
      { dx: -0.012, dy: -0.094, dz: 0.006 },
      { dx:  0.002, dy: -0.104, dz: 0.004 },
      { dx:  0.014, dy: -0.094, dz: 0.002 },
      { dx:  0.024, dy: -0.078, dz: 0.000 }
    ];
    fSpecs.forEach((f, idx) => {
      const fx = s * (0.278 + f.dx);
      const fy = 0.802 + f.dy;
      const fz = 0.016 + f.dz;
      // 2 delicate hairpin capillary loops per fingertip
      for (let k = -1; k <= 1; k += 2) {
        digitalStrands.push([
          new THREE.Vector3(fx - s * 0.003, fy + 0.014, fz + k * 0.002),
          new THREE.Vector3(fx - s * 0.001, fy + 0.001, fz + k * 0.004),
          new THREE.Vector3(fx + s * 0.001, fy - 0.008 - idx * 0.0005, fz + k * 0.001),
          new THREE.Vector3(fx + s * 0.003, fy + 0.002, fz - k * 0.003),
          new THREE.Vector3(fx + s * 0.004, fy + 0.014, fz - k * 0.002)
        ]);
      }
    });
    // Toe tip capillary arcades
    for (let t = 0; t < 4; t++) {
      const tx = s * (0.048 + t * 0.016);
      const ty = 0.022;
      const tz = 0.116 - t * 0.006;
      digitalStrands.push([
        new THREE.Vector3(tx - s * 0.003, ty + 0.004, tz - 0.014),
        new THREE.Vector3(tx - s * 0.001, ty + 0.006, tz),
        new THREE.Vector3(tx + s * 0.001, ty + 0.002, tz + 0.010),
        new THREE.Vector3(tx + s * 0.003, ty + 0.004, tz - 0.014)
      ]);
    }
  });

  return [
    makeBed('Cerebral Cortical Capillary Plexus',   brainStrands,   0.00095, new THREE.Vector3(0, 0.06, 0.03), false),
    makeBed('Myocardial Capillary Network',         heartStrands,   0.00105, new THREE.Vector3(0.04, 0.02, 0.16), true),
    makeBed('Pulmonary Alveolar Capillary Plexus',  lungStrands,    0.00105, new THREE.Vector3(0, 0.03, 0.08), false),
    makeBed('Hepatic Sinusoidal Capillary Network', liverStrands,   0.00105, new THREE.Vector3(-0.08, 0.01, 0.12), false),
    makeBed('Renal Cortical Capillary Plexus',      renalStrands,   0.00095, new THREE.Vector3(0, 0, -0.09), false),
    makeBed('Digital Acral Capillary Loops',        digitalStrands, 0.00085, new THREE.Vector3(0, -0.02, 0.05), false)
  ];
}

/* ── 5. Main Exported Realistic Engine Factory ──────────────────────────── */
async function createRealisticStudio(canvas, clippingPlanes, onProgress) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.localClippingEnabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.008, 25);

  // Studio Image-Based Lighting (RoomEnvironment) -> Photorealistic Wet Organic Specular!
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.62;

  const hemiLight = new THREE.HemisphereLight(0xFFFDF8, 0x7A8B9C, 0.65);
  scene.add(hemiLight);
  const keyLight = new THREE.DirectionalLight(0xFFF9F2, 1.25);
  keyLight.position.set(2.0, 3.0, 2.5);
  scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight(0xD8EEFA, 0.55);
  fillLight.position.set(-2.4, 1.5, 1.6);
  scene.add(fillLight);
  const rimLight = new THREE.DirectionalLight(0x99F6E4, 0.55);
  rimLight.position.set(0.0, 2.1, -2.6);
  scene.add(rimLight);

  // Holographic Vitruvian Pedestal Floor (Glowing Cyber Rings + Subtle Grid)
  const floorGroup = new THREE.Group();
  const gridHelper = new THREE.GridHelper(2.2, 22, 0x00d4ff, 0x3b6088);
  gridHelper.material.transparent = true;
  gridHelper.material.opacity = 0.14;
  floorGroup.add(gridHelper);
  const pedDiscGeom = new THREE.CircleGeometry(0.56, 64);
  pedDiscGeom.rotateX(-Math.PI / 2);
  const pedDiscMat = new THREE.MeshBasicMaterial({ color: 0x041a2d, transparent: true, opacity: 0.42, depthWrite: false });
  const pedDisc = new THREE.Mesh(pedDiscGeom, pedDiscMat);
  pedDisc.position.y = 0.001;
  floorGroup.add(pedDisc);
  const outerRingGeom = new THREE.RingGeometry(0.545, 0.562, 96);
  outerRingGeom.rotateX(-Math.PI / 2);
  const outerRingMat = new THREE.MeshBasicMaterial({ color: 0x00d4ff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
  const outerRing = new THREE.Mesh(outerRingGeom, outerRingMat);
  outerRing.position.y = 0.002;
  floorGroup.add(outerRing);
  const innerRingGeom = new THREE.RingGeometry(0.418, 0.425, 80);
  innerRingGeom.rotateX(-Math.PI / 2);
  const innerRingMat = new THREE.MeshBasicMaterial({ color: 0x38f2c8, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false });
  const innerRing = new THREE.Mesh(innerRingGeom, innerRingMat);
  innerRing.position.y = 0.002;
  floorGroup.add(innerRing);
  scene.add(floorGroup);

  // 3D Cross-Section Laser Frame
  const sliceFrame = new THREE.Group();
  sliceFrame.add(
    new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.42), new THREE.MeshBasicMaterial({ color: 0x00d4ff, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false })),
    new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(0.56, 0.42)), new THREE.LineBasicMaterial({ color: 0x38f2c8, transparent: true, opacity: 0.90 }))
  );
  sliceFrame.visible = false;
  scene.add(sliceFrame);

  // Root & 15 System Containers
  const root = new THREE.Group();
  scene.add(root);
  const systemGroups = {};
  (window.ATLAS_SYSTEMS || []).forEach(s => {
    const g = new THREE.Group();
    g.name = 'sys_' + s.id;
    g.visible = !!s.defaultOn;
    systemGroups[s.id] = g;
    root.add(g);
  });

  // Registries
  const zaParts = [];           // Every single real Z-Anatomy + sculpted supplemental part
  const zaByName = new Map();   // zaName -> part
  const canonGroups = {};       // canonId (118) -> { parts: [], center, radius, hidden, faded }
  (window.ATLAS_STRUCTURES || []).forEach(s => {
    canonGroups[s.id] = { id: s.id, meta: s, parts: [], center: new THREE.Vector3(0, 1.15, 0), radius: 0.12, hidden: false, faded: false };
  });

  // Register Full-Body Skin + Scalp/Nails (Male & Female) + Supplemental 5 Organs + Female Repro
  const procOffsetGroups = [];
  function registerProceduralEntry(entry) {
    const sysId = entry.sys15 || 'reproductive';
    if (!systemGroups[sysId]) return;
    systemGroups[sysId].add(entry.group);
    procOffsetGroups.push(entry.group);
    const box = new THREE.Box3().setFromObject(entry.group);
    const center = new THREE.Vector3(), size = new THREE.Vector3();
    box.getCenter(center); box.getSize(size);
    const part = {
      zaName: entry.zaName,
      sys15: sysId,
      canonId: entry.canonId,
      group: entry.group,
      meshes: entry.meshes,
      baseMats: entry.meshes.map(m => m.material),
      center,
      radius: Math.max(0.05, size.length() * 0.5),
      explodeVec: entry.explodeVec || new THREE.Vector3(0, 0, 0.04),
      hidden: false,
      faded: false,
      sex: entry.sex || 'both',
      isCapillaryBed: !!entry.isCapillaryBed,
      isFineCapillary: !!entry.isFineCapillary, // whole-body capillary layer (capillary-layer.js)
      host: entry.host || null,                 // organ that a fine bed or fat pad belongs to
      fat: entry.fat || null,                   // 'sub' (under the skin) | 'organ' (fat-layer.js)
      source: entry.source || null,           // 'hra' | 'model' for female parts
      baseOpacity: entry.baseOpacity || 1,    // translucent shells (breast fat, labia majora)
      overrideMat: null
    };
    if (part.sex === 'female') entry.group.visible = false;
    zaParts.push(part);
    zaByName.set(entry.zaName, part);
    if (canonGroups[entry.canonId]) canonGroups[entry.canonId].parts.push(part);
    if (entry.isCardiacCap) cardiacCapParts.push(part);
  }

  const cardiacCapParts = [];
  let showCapillaries = true;
  createFullBodySkinEntries(false, clippingPlanes).forEach(registerProceduralEntry);
  createFullBodySkinEntries(true, clippingPlanes).forEach(registerProceduralEntry);
  createSupplementalOrgans(clippingPlanes).forEach(registerProceduralEntry);
  createCapillaryBedEntries(clippingPlanes).forEach(registerProceduralEntry);
  buildSchematicFemaleEntries(clippingPlanes).forEach(registerProceduralEntry);

  // Load English definitions dictionary asynchronously (non-blocking)
  let zaDefs = {};
  fetch('./models/za-definitions.json').then(r => r.ok ? r.json() : {}).then(d => { zaDefs = d || {}; }).catch(() => {});

  // GLTF + Local Draco WASM Loader
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('./draco/');
  dracoLoader.setDecoderConfig({ type: 'wasm' });
  const gltfLoader = new GLTFLoader();
  gltfLoader.setDRACOLoader(dracoLoader);

  const loadedFiles = new Set();
  const loadingFiles = new Map();

  // Compute global alignment offset once skeletal/visceral bounds are known so feet sit cleanly at y = 0
  let modelYOffset = null;
  const heartParts = [];
  const lungLeftParts = [];
  const lungRightParts = [];
  const diaphragmParts = [];
  const ribParts = [];
  let heartPivot = new THREE.Vector3(0.02, 1.32, 0.03);
  let lungLPivot = new THREE.Vector3(0.08, 1.35, 0.00);
  let lungRPivot = new THREE.Vector3(-0.08, 1.35, 0.00);

  function recomputeCanonBounds() {
    Object.values(canonGroups).forEach(cg => {
      if (!cg.parts.length) return;
      const box = new THREE.Box3();
      cg.parts.forEach(p => {
        p.meshes.forEach(m => box.expandByObject(m));
      });
      if (!box.isEmpty()) {
        const size = new THREE.Vector3();
        box.getCenter(cg.center);
        box.getSize(size);
        cg.radius = Math.max(0.05, size.length() * 0.5);
      }
    });
    if (canonGroups.heart_left_ventricle.parts.length) heartPivot.copy(canonGroups.heart_left_ventricle.center);
    if (canonGroups.left_lung.parts.length) lungLPivot.copy(canonGroups.left_lung.center);
    if (canonGroups.right_lung.parts.length) lungRPivot.copy(canonGroups.right_lung.center);
  }

  // Female organs come in floor-at-zero coordinates, so they follow the procedural offset
  function ingestFemale(gltf) {
    root.updateMatrixWorld(true);
    buildHraFemaleEntries(gltf, clippingPlanes).forEach(entry => {
      if (modelYOffset !== null) entry.group.position.y = -modelYOffset;
      registerProceduralEntry(entry);
    });
    recomputeCanonBounds();
  }

  function ingestGltf(fileKey, gltf) {
    if (fileKey === 'female-repro') { ingestFemale(gltf); return; }
    gltf.scene.updateMatrixWorld(true);

    // Measure full human height once on skeletal so feet touch floor y=0 cleanly
    if (fileKey === 'skeletal' && modelYOffset === null) {
      const skBox = new THREE.Box3().setFromObject(gltf.scene);
      if (!skBox.isEmpty()) {
        modelYOffset = -skBox.min.y;
        root.position.y = modelYOffset;
        // Procedural skin & supplemental organs were built in exact real-meter coords (feet=0); align cleanly!
        procOffsetGroups.forEach(g => { g.position.y = -modelYOffset; });
      }
    }

    // Step 1: Collect every mesh + its world transform + nearest za_name (flattening nested hierarchy!)
    const flatByZa = new Map();
    gltf.scene.traverse(obj => {
      if (!obj.isMesh || !obj.geometry) return;
      let cur = obj, zaName = '';
      while (cur) {
        if (cur.userData && cur.userData.za_name) { zaName = cur.userData.za_name; break; }
        cur = cur.parent;
      }
      if (!zaName) zaName = obj.name || `${fileKey}_part`;
      if (/^\?+/.test(zaName)) return; // skip corrupted placeholder labels
      // Source mesh named "Sigmoid colon" follows the sacral curve down into the anal sphincter (y 0.92 -> 0.795): it is the rectum.
      // The sigmoid loop itself is part of the "Descending colon" mesh.
      if (fileKey === 'visceral' && zaName === 'Sigmoid colon') zaName = 'Rectum & Anal Canal';

      const worldMat = obj.matrixWorld.clone();
      if (!flatByZa.has(zaName)) flatByZa.set(zaName, []);
      flatByZa.get(zaName).push({ mesh: obj, worldMat });
    });

    // Step 2: Create flat independent group per za_name under its exact 15-system container
    const bodyCenterX = 0, bodyCenterY = 1.05, bodyCenterZ = 0;
    const matCache = new Map();

    flatByZa.forEach((items, zaName) => {
      const sys15 = classifySystem15(fileKey, zaName);
      const canonId = mapToCanonicalId(sys15, zaName);
      // Male-only parts live in several systems: penile/testicular vessels (arteries, veins) and the long male urethra (urinary)
      const isMaleOnly = /prostate|testis|testicular|epididymis|ductus deferens|seminal|ejaculatory|penis|scrotum|^urethra$/i.test(zaName);

      const g = new THREE.Group();
      g.name = zaName;
      const meshes = [];
      const baseMats = [];

      items.forEach(({ mesh, worldMat }) => {
        const origMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        const mKey = `${sys15}|${origMat ? origMat.uuid : 'none'}`;
        let pbr = matCache.get(mKey);
        if (!pbr) {
          pbr = enhanceMedicalMaterial(origMat, sys15, clippingPlanes);
          matCache.set(mKey, pbr);
        }
        // Each mesh gets a clean detached instance preserving exact world transform
        const cleanMesh = new THREE.Mesh(mesh.geometry, pbr);
        worldMat.decompose(cleanMesh.position, cleanMesh.quaternion, cleanMesh.scale);
        cleanMesh.userData.zaName = zaName;
        cleanMesh.userData.structId = canonId;
        cleanMesh.userData.system = sys15;
        g.add(cleanMesh);
        meshes.push(cleanMesh);
        baseMats.push(pbr);
      });

      systemGroups[sys15].add(g);

      const box = new THREE.Box3().setFromObject(g);
      const center = new THREE.Vector3(), size = new THREE.Vector3();
      box.getCenter(center); box.getSize(size);

      // Compute anatomically intuitive radial explosion vector per system layer
      const layerBoost = sys15 === 'muscular' ? 1.85 : sys15 === 'skeletal' ? 0.95 : sys15 === 'connective' ? 1.25 : 0.75;
      const ev = new THREE.Vector3(
        (center.x - bodyCenterX) * 1.15 * layerBoost,
        (center.y - bodyCenterY) * 0.22 * layerBoost,
        (center.z - bodyCenterZ) * 1.45 * layerBoost + (sys15 === 'digestive' ? 0.14 : sys15 === 'heart' ? 0.12 : 0)
      );

      const part = {
        zaName, sys15, canonId, group: g, meshes, baseMats,
        center, radius: Math.max(0.008, size.length() * 0.5),
        explodeVec: ev, hidden: false, faded: false,
        sex: isMaleOnly ? 'male' : 'both',
        overrideMat: null
      };

      zaParts.push(part);
      zaByName.set(zaName, part);
      if (canonGroups[canonId]) canonGroups[canonId].parts.push(part);

      // Tag animated physiological groups
      if (sys15 === 'heart') heartParts.push(part);
      else if (canonId === 'left_lung') lungLeftParts.push(part);
      else if (canonId === 'right_lung') lungRightParts.push(part);
      else if (canonId === 'diaphragm') diaphragmParts.push(part);
      else if (canonId === 'rib_cage') ribParts.push(part);
    });

    recomputeCanonBounds();
  }

  function loadModelFile(fileKey) {
    if (loadedFiles.has(fileKey)) return Promise.resolve();
    if (loadingFiles.has(fileKey)) return loadingFiles.get(fileKey);

    const p = new Promise(resolve => {
      gltfLoader.load(
        `./models/${fileKey}.glb`,
        gltf => {
          ingestGltf(fileKey, gltf);
          loadedFiles.add(fileKey);
          loadingFiles.delete(fileKey);
          resolve(true);
        },
        undefined,
        err => {
          console.warn(`[Bio-Atlas] Could not load ${fileKey}.glb:`, err);
          loadingFiles.delete(fileKey);
          resolve(false);
        }
      );
    });
    loadingFiles.set(fileKey, p);
    return p;
  }

  /* Load Core Systems Immediately (Skeleton + Viscera + Cardio + Nervous!), Load Muscular/Joints/Lymphatic On Demand */
  const coreOrder = [
    { key: 'skeletal',       label: 'โครงกระดูกและฟันแท้ (277 ชิ้น)' },
    { key: 'visceral',       label: 'อวัยวะภายใน ปอด ตับ ถุงน้ำดี (118 ชิ้น)' },
    { key: 'cardiovascular', label: 'หัวใจและหลอดเลือด (676 ชิ้น)' },
    { key: 'nervous',        label: 'สมองและระบบประสาท (580 ชิ้น)' },
    { key: 'female-repro',   label: 'อวัยวะเพศหญิง (HRA)' }
  ];

  let doneCount = 0;
  if (onProgress) onProgress(8, 'กำลังโหลดแบบจำลองกายวิภาคสมจริง Z-Anatomy...');
  await Promise.all(coreOrder.map(async item => {
    await loadModelFile(item.key);
    doneCount++;
    if (onProgress) onProgress(Math.round((doneCount / coreOrder.length) * 100), `โหลดสำเร็จ: ${item.label}`);
  }));

  // Measure body floor baseline if skeletal failed
  if (modelYOffset === null) {
    const tmpBox = new THREE.Box3().setFromObject(root);
    if (!tmpBox.isEmpty() && tmpBox.min.y !== 0) {
      modelYOffset = -tmpBox.min.y + 0.03;
      root.position.y = modelYOffset;
      procOffsetGroups.forEach(g => { g.position.y = -modelYOffset; });
    }
  }
  zaParts.forEach(p => {
    if (modelYOffset === null || !THIGH_CUTANEOUS_BRANCH.test(p.zaName)) return;
    p.meshes.forEach(m => { m.geometry = thighBranchGeometry(m, modelYOffset); });
  });
  let bgLoadedCb = null;
  let showFineCapillaries = true;
  // Built after the first frames so it does not delay opening the page
  async function addFineCapillaries() {
    if (modelYOffset === null) return;
    const small = window.matchMedia && window.matchMedia('(max-width: 900px), (pointer: coarse)').matches;
    const entries = await buildCapillaryLayer({
      parts: zaParts, isProc: p => procOffsetGroups.includes(p.group), yOffset: modelYOffset,
      clip: clippingPlanes, density: small ? 0.5 : 1
    });
    root.updateMatrixWorld(true);
    entries.forEach(e => { e.group.position.y = -modelYOffset; registerProceduralEntry(e); });
    recomputeCanonBounds();
    setExplode(currentExplode);
    if (bgLoadedCb) bgLoadedCb();
  }
  setTimeout(() => addFineCapillaries().catch(err => console.warn('[Bio-Atlas] capillary layer skipped:', err)), 900);

  /* ── 6. Visual State, Modes, Sex, Explode & Live Physiological Motion ─── */
  let currentSex = 'male';
  // Fat layers: the pads around organs load after the page opens, the full-body layer only when it is switched on
  const fatOn = { sub: false, organ: true };
  const fatFiles = new Map();
  function loadFat(name) {
    if (modelYOffset === null) return Promise.resolve(false);
    if (!fatFiles.has(name)) {
      fatFiles.set(name, gltfLoader.loadAsync(`./models/${name}.glb?v=20261223b`).then(gltf => {
        root.updateMatrixWorld(true);
        buildFatEntries(gltf, { find: n => zaByName.get(n), yOffset: modelYOffset, clip: clippingPlanes }).forEach(e => {
          e.group.position.y = -modelYOffset;
          registerProceduralEntry(e);
        });
        recomputeCanonBounds();
        setExplode(currentExplode);
        if (bgLoadedCb) bgLoadedCb();
        return true;
      }).catch(err => {
        console.warn(`[Bio-Atlas] Could not load ${name}.glb:`, err);
        fatFiles.delete(name); // allow another try
        return false;
      }));
    }
    return fatFiles.get(name);
  }
  function setFatVisible(kind, vis) {
    fatOn[kind] = !!vis;
    return vis ? loadFat(kind === 'sub' ? `fat-${currentSex}` : 'fat-visceral') : Promise.resolve(true);
  }
  setTimeout(() => { if (fatOn.organ) loadFat('fat-visceral'); }, 600);
  let currentExplode = 0;
  let currentMode = 'anatomical';
  const systemOpacity = {};
  (window.ATLAS_SYSTEMS || []).forEach(s => {
    systemOpacity[s.id] = s.id === 'integumentary' ? 0.16
                        : s.id === 'skeletal' ? 0.68
                        : s.id === 'respiratory' ? 0.36
                        : 1.0;
  });

  const xrayCache = new Map();
  function getXrayMat(sys15) {
    if (xrayCache.has(sys15)) return xrayCache.get(sys15);
    const isBone = sys15 === 'skeletal';
    const m = new THREE.MeshStandardMaterial({
      color: new THREE.Color(isBone ? '#E0F7FA' : '#2DD4BF'),
      emissive: new THREE.Color(isBone ? '#38BDF8' : '#0F766E'),
      emissiveIntensity: isBone ? 0.45 : 0.28,
      roughness: 0.25,
      transparent: true,
      opacity: isBone ? 0.72 : 0.24,
      depthWrite: false,
      side: THREE.DoubleSide,
      clippingPlanes: clippingPlanes || []
    });
    xrayCache.set(sys15, m);
    return m;
  }

  function getCustomMat(part, idx) {
    if (!part.overrideMat) {
      part.overrideMat = part.baseMats.map(m => m.clone());
    }
    return part.overrideMat[idx];
  }

  function applyVisuals(selectedCanonId, selectedZaName, hoveredZaName, highlightCanonIds, dimOthers, isolateCanonId, softFocusZoom = false) {
    const hlSet = new Set(highlightCanonIds || []);

    for (let i = 0; i < zaParts.length; i++) {
      const p = zaParts[i];
      const sexOk = p.sex === 'both' || p.sex === currentSex;
      const cg = canonGroups[p.canonId];
      const isoHide = isolateCanonId && p.canonId !== isolateCanonId;
      const capHide = (p.isCapillaryBed && !showCapillaries) || (p.isFineCapillary && !showFineCapillaries) ||
        (p.host && !p.host.group.visible) || (p.fat && !fatOn[p.fat]) ||
        (p.isCapillaryBed && fatOn.sub && !selectedCanonId); // enlarged beds would poke through the fat
      const isHidden = p.hidden || (cg && cg.hidden) || capHide;
      p.group.visible = sexOk && !isHidden && !isoHide;
      if (!p.group.visible || !systemGroups[p.sys15].visible) continue;

      const isSelExact = !!(selectedZaName && p.zaName === selectedZaName);
      const isSelCanon = !!(selectedCanonId && p.canonId === selectedCanonId);
      const isActiveTarget = selectedZaName ? isSelExact : isSelCanon;
      const isHov = !!(hoveredZaName && p.zaName === hoveredZaName);
      const isHl = hlSet.has(p.canonId);
      const isDimmed = (dimOthers && selectedCanonId && !isActiveTarget && !isHl) || (hlSet.size > 0 && !isHl && !isActiveTarget);
      const isSoftDimmed = !isDimmed && softFocusZoom && !isActiveTarget && !isHl;
      const isFaded = p.faded || (cg && cg.faded);
      // Fat stays solid on its own, and turns to a faint shell while another structure is being studied
      const sysOp = p.fat ? (selectedCanonId && selectedCanonId !== p.canonId ? 0.16 : 1.0)
                  : systemOpacity[p.sys15] !== undefined ? systemOpacity[p.sys15] : 1.0;

      if (currentMode === 'xray') {
        const xm = getXrayMat(p.sys15);
        for (let j = 0; j < p.meshes.length; j++) p.meshes[j].material = xm;
        continue;
      }

      const isClipping = clippingPlanes && clippingPlanes.length > 0;
      const needsCustom = isSelExact || isSelCanon || isHov || isHl || isDimmed || isSoftDimmed || isFaded || sysOp < 0.99 || currentMode === 'wireframe';
      for (let j = 0; j < p.meshes.length; j++) {
        if (!needsCustom) {
          p.meshes[j].material = p.baseMats[j];
          p.baseMats[j].clippingPlanes = clippingPlanes;
          p.baseMats[j].side = isClipping ? THREE.DoubleSide : THREE.FrontSide;
          continue;
        }
        const m = getCustomMat(p, j);
        m.clippingPlanes = clippingPlanes;
        m.side = isClipping ? THREE.DoubleSide : THREE.FrontSide;
        m.wireframe = currentMode === 'wireframe';
        let op = sysOp;
        if (p.canonId === 'pericardium') op *= 0.38;
        if (p.baseOpacity < 1) op *= p.baseOpacity;
        if (isFaded) op *= 0.20;
        if (isDimmed) op *= 0.12;
        else if (isSoftDimmed) op *= 0.28;
        if (isActiveTarget && !(p.baseOpacity < 1)) op = Math.max(op, 0.96);
        m.opacity = op;
        m.transparent = op < 0.99;
        m.depthWrite = op >= 0.85;

        if (isSelExact) { m.emissive.set('#00e5ff'); m.emissiveIntensity = 0.72; }
        else if (isSelCanon && !selectedZaName) { m.emissive.set('#14b8a6'); m.emissiveIntensity = 0.44; }
        else if (isSelCanon && selectedZaName) { m.emissive.set('#0e7490'); m.emissiveIntensity = 0.14; }
        else if (isHl) { m.emissive.set('#f59e0b'); m.emissiveIntensity = 0.50; }
        else if (isHov) { m.emissive.set('#38f2c8'); m.emissiveIntensity = 0.42; }
        else { m.emissive.set('#000000'); m.emissiveIntensity = 0; }
        if (p.fat) m.emissiveIntensity *= 0.2; // pale and large: the full glow would wash it out

        p.meshes[j].material = m;
      }
    }
  }

  function setSex(sex) {
    currentSex = sex === 'female' ? 'female' : 'male';
    if (fatOn.sub) loadFat(`fat-${currentSex}`);
    // The source bladder is male; the female one sits lower and further forward to leave room for the vagina
    const bl = zaByName.get('Urinary bladder');
    if (bl && modelYOffset !== null) {
      const k = currentSex === 'female' ? 0.80 : 1;
      const anchor = new THREE.Vector3(0, 0.820 - modelYOffset, 0.042);
      bl.meshes.forEach(m => {
        const o = m.userData.maleXf || (m.userData.maleXf = { p: m.position.clone(), s: m.scale.clone() });
        m.position.copy(o.p).sub(anchor).multiplyScalar(k).add(anchor);
        m.scale.copy(o.s).multiplyScalar(k);
      });
    }
    if (modelYOffset !== null) zaParts.forEach(p => {
      const build = LABIAL_BRANCHES.test(p.zaName) ? labialBranchGeometry : URETER.test(p.zaName) ? femaleUreterGeometry : null;
      if (!build) return;
      p.meshes.forEach(m => {
        const geo = m.userData.sexGeo || (m.userData.sexGeo = { male: m.geometry });
        if (currentSex === 'female' && !geo.female) geo.female = build(m, modelYOffset);
        m.geometry = geo[currentSex];
      });
    });
  }

  function setExplode(t) {
    currentExplode = Math.max(0, Math.min(1, t));
    for (let i = 0; i < zaParts.length; i++) {
      const p = zaParts[i];
      const baseY = procOffsetGroups.includes(p.group) && modelYOffset !== null ? -modelYOffset : 0;
      p.group.position.set(
        p.explodeVec.x * currentExplode,
        baseY + p.explodeVec.y * currentExplode,
        p.explodeVec.z * currentExplode
      );
      // Limb capillaries bridge vessels that move apart separately, and the fat under the skin wraps everything:
      // both only make sense in the assembled body
      if ((p.isFineCapillary && !p.host) || p.fat === 'sub') p.meshes.forEach(m => { m.visible = currentExplode < 0.02; });
    }
  }

  function scalePartAround(p, pivot, sx, sy, sz) {
    const ex = p.explodeVec.x * currentExplode;
    const ey = p.explodeVec.y * currentExplode;
    const ez = p.explodeVec.z * currentExplode;
    p.group.scale.set(sx, sy, sz);
    p.group.position.set(
      ex + pivot.x * (1 - sx),
      ey + pivot.y * (1 - sy),
      ez + pivot.z * (1 - sz)
    );
  }

  let animClock = 0;
  function updateAnimation(dt, params) {
    if (!params || !params.animate) return;
    animClock += Math.max(0, dt);

    // 1. Live Heartbeat synced to HR (BPM)
    const hr = Math.max(35, Math.min(200, params.hr || 72));
    const beatPhase = (animClock * (hr / 60)) % 1;
    const systole = beatPhase < 0.28 ? Math.sin((beatPhase / 0.28) * Math.PI) : 0;
    const hs = 1.0 - systole * 0.052;
    const hsy = 1.0 - systole * 0.030;
    for (let i = 0; i < heartParts.length; i++) scalePartAround(heartParts[i], heartPivot, hs, hsy, hs);
    for (let i = 0; i < cardiacCapParts.length; i++) {
      const cp = cardiacCapParts[i];
      const baseY = modelYOffset !== null ? -modelYOffset : 0;
      const ex = cp.explodeVec.x * currentExplode;
      const ey = baseY + cp.explodeVec.y * currentExplode;
      const ez = cp.explodeVec.z * currentExplode;
      cp.group.scale.set(hs, hsy, hs);
      cp.group.position.set(
        ex + heartPivot.x * (1 - hs),
        ey + (heartPivot.y - baseY) * (1 - hsy),
        ez + heartPivot.z * (1 - hs)
      );
    }

    // 2. Live Breathing synced to RR & VT
    const rr = Math.max(6, Math.min(40, params.rr || 14));
    const vtF = Math.max(0.5, Math.min(2.0, (params.vt || 500) / 500));
    const breath = (Math.sin(animClock * (rr / 60) * Math.PI * 2 - Math.PI / 2) + 1) * 0.5;
    const lxz = 1 + breath * 0.042 * vtF;
    const ly = 1 + breath * 0.026 * vtF;
    for (let i = 0; i < lungLeftParts.length; i++) scalePartAround(lungLeftParts[i], lungLPivot, lxz, ly, lxz);
    for (let i = 0; i < lungRightParts.length; i++) scalePartAround(lungRightParts[i], lungRPivot, lxz, ly, lxz);
    for (let i = 0; i < diaphragmParts.length; i++) {
      const p = diaphragmParts[i];
      p.group.position.set(p.explodeVec.x * currentExplode, p.explodeVec.y * currentExplode - breath * 0.015 * vtF, p.explodeVec.z * currentExplode);
    }
  }

  function ensureSystemLoaded(sys15) {
    if (sys15 === 'skeletal') return loadModelFile('skeletal');
    if (sys15 === 'lymphatic') return loadModelFile('lymphatic');
    if (sys15 === 'muscular') return loadModelFile('muscular');
    if (sys15 === 'connective') return loadModelFile('joints');
    return Promise.resolve();
  }

  function setThemeLights(theme) {
    const isDark = theme === 'cyber' || theme === 'obsidian';
    scene.environmentIntensity = isDark ? 0.56 : 0.72;
    hemiLight.intensity = isDark ? 0.56 : 0.76;
    keyLight.intensity = isDark ? 1.38 : 1.24;
    rimLight.color.set(isDark ? 0x38f2ff : 0x7dd3fc);
    rimLight.intensity = isDark ? 0.76 : 0.45;
    gridHelper.material.opacity = isDark ? 0.14 : 0.18;
    pedDiscMat.color.set(isDark ? 0x051c32 : 0xbae6fd);
    pedDiscMat.opacity = isDark ? 0.46 : 0.20;
    outerRingMat.color.set(isDark ? 0x00d4ff : 0x0284c7);
    outerRingMat.opacity = isDark ? 0.58 : 0.28;
    innerRingMat.color.set(isDark ? 0x38f2c8 : 0x0ea5e9);
    innerRingMat.opacity = isDark ? 0.36 : 0.20;
  }

  function getStats() {
    const onSys = (window.ATLAS_SYSTEMS || []).filter(s => systemGroups[s.id].visible).length;
    let visCount = 0;
    for (let i = 0; i < zaParts.length; i++) {
      const p = zaParts[i];
      if (p.group.visible && systemGroups[p.sys15].visible) visCount++;
    }
    return { onSys, visCount, totalParts: Math.max(2827, zaParts.length) };
  }

  // Fast Bounding-Sphere Pre-Filtered Raycast Candidates (<0.5ms across 2,827 high-res meshes!)
  const tmpSphere = new THREE.Sphere();
  function getPickables(ray) {
    const out = [];
    const skinOp = systemOpacity.integumentary !== undefined ? systemOpacity.integumentary : 0.16;
    for (let i = 0; i < zaParts.length; i++) {
      const p = zaParts[i];
      if (!p.group.visible || !systemGroups[p.sys15].visible) continue;
      // Let rays pass cleanly through faint translucent outer skin/pericardium so internal organs stay easy to click!
      if (p.canonId === 'skin_envelope' && skinOp < 0.35) continue;
      if (p.canonId === 'pericardium' && (systemOpacity.connective ?? 1) < 0.5) continue;
      if (p.isFineCapillary) continue; // too fine to aim at: clicks go to the organ underneath
      if (p.fat && (p.meshes[0].material.opacity < 0.35 || !p.meshes[0].visible)) continue;
      if (p.baseOpacity < 0.35) continue; // click through breast fat to the glands
      if (ray) {
        tmpSphere.center.copy(p.center).add(p.group.position).add(root.position);
        tmpSphere.radius = p.radius * 1.25;
        if (!ray.intersectsSphere(tmpSphere)) continue;
      }
      for (let j = 0; j < p.meshes.length; j++) out.push(p.meshes[j]);
    }
    return out;
  }

  function getWorldCenter(canonId, zaName) {
    if (zaName && zaByName.has(zaName)) {
      const p = zaByName.get(zaName);
      p.group.updateWorldMatrix(true, true);
      const liveBox = new THREE.Box3().setFromObject(p.group);
      if (!liveBox.isEmpty()) {
        const center = new THREE.Vector3(), size = new THREE.Vector3();
        liveBox.getCenter(center);
        liveBox.getSize(size);
        return { center, radius: Math.max(0.008, size.length() * 0.5), size };
      }
      return { center: p.center.clone().add(p.group.position).add(root.position), radius: Math.max(0.008, p.radius), size: new THREE.Vector3(0.04, 0.04, 0.04) };
    }
    const cg = canonGroups[canonId];
    if (cg && cg.parts.length) {
      const p0 = cg.parts[0];
      return { center: cg.center.clone().add(p0.group.position).add(root.position), radius: Math.max(0.015, cg.radius) };
    }
    return { center: new THREE.Vector3(0, 1.15, 0), radius: 0.18 };
  }

  function getZaDefinition(zaName) {
    return zaDefs[zaName] || '';
  }

  function searchAllZa(query, limit = 10) {
    const q = (query || '').trim().toLowerCase();
    if (!q) return [];
    const res = [];
    for (let i = 0; i < zaParts.length && res.length < limit; i++) {
      const p = zaParts[i];
      if (p.sex !== 'both' && p.sex !== currentSex) continue;
      if (p.zaName.toLowerCase().includes(q)) res.push(p);
    }
    return res;
  }

  return {
    THREE, renderer, scene, camera, root, systemGroups, sliceFrame,
    zaParts, zaByName, canonGroups,
    setSex, setExplode,
    setCapillariesVisible: vis => { showCapillaries = !!vis; },
    getCapillariesVisible: () => showCapillaries,
    setFatVisible,
    setFineCapillariesVisible: vis => { showFineCapillaries = !!vis; },
    setRenderMode: m => { currentMode = m; },
    setSystemVisible: (id, vis) => { if (systemGroups[id]) systemGroups[id].visible = vis; },
    setSystemOpacity: (id, op) => { systemOpacity[id] = op; },
    ensureSystemLoaded,
    applyVisuals,
    updateAnimation,
    setThemeLights,
    getStats,
    getPickables,
    getWorldCenter,
    getZaDefinition,
    searchAllZa,
    onBackgroundReady: fn => { bgLoadedCb = fn; }
  };
}

export { createRealisticStudio };
window.RealisticAnatomyEngine = { createRealisticStudio };
