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
import { buildCapillaryLayer } from './capillary-layer.js?v=20261223_v4';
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

/* ── 3. Photorealistic Organ-Specific Wet Organic PBR + SSS + Micro-Detail Shader ─ */
const sharedOrganicUniforms = {
  uBioTime:       { value: 0.0 },
  uRealismBoost:  { value: 1.0 },
  uHeadlampOn:    { value: 1.0 },
  uArterialPulse: { value: 0.0 }
};

function getOrganTissueKey(sys15, canonId, zaName) {
  const n = (zaName || '').toLowerCase();
  if (sys15 === 'skeletal') return canonId === 'teeth_gingiva' ? 'teeth' : 'bone';
  if (sys15 === 'muscular') return 'muscle';
  if (sys15 === 'heart') return 'heart';
  if (sys15 === 'arteries') return 'arteries';
  if (sys15 === 'veins') return 'veins';
  if (sys15 === 'nervous') {
    if (/(frontal|parietal|temporal|occipital|cerebell|brainstem|limbic)/.test(canonId || '') || /gyrus|lobe|cortex|cerebell|pons|medulla|thalamus/i.test(n)) return 'brain';
    return 'nerve';
  }
  if (sys15 === 'senses') return 'nerve';
  if (sys15 === 'respiratory') {
    if (canonId === 'left_lung' || canonId === 'right_lung' || canonId === 'pleura' || /lung|pleura/i.test(n)) return 'lung';
    return 'airway';
  }
  if (sys15 === 'digestive') {
    if (canonId === 'liver' || /liver|hepatic/i.test(n)) return 'liver';
    if (canonId === 'gallbladder' || /gallbladder|cystic|bile/i.test(n)) return 'gallbladder';
    if (canonId === 'stomach' || /stomach|gastric/i.test(n)) return 'stomach';
    if (canonId === 'pancreas' || /pancrea/i.test(n)) return 'pancreas';
    if (canonId === 'large_intestine' || canonId === 'appendix' || canonId === 'rectum_anus' || /colon|cecum|caecum|appendix|rectum/i.test(n)) return 'colon';
    if (canonId === 'small_intestine' || canonId === 'duodenum' || /duodenum|jejunum|ileum|small intestine/i.test(n)) return 'small_intestine';
    return 'esophagus';
  }
  if (sys15 === 'urinary') {
    return (canonId === 'right_kidney' || canonId === 'left_kidney' || /kidney|renal/i.test(n)) ? 'kidney' : 'urinary';
  }
  if (sys15 === 'lymphatic') return (canonId === 'spleen' || /spleen/i.test(n)) ? 'spleen' : 'lymphatic';
  if (sys15 === 'endocrine') return 'endocrine';
  if (sys15 === 'reproductive') return 'reproductive';
  if (sys15 === 'connective') return 'connective';
  return 'stomach';
}

/* Tissue Modes:
   0 = Visceral moist serosa + capillaries + visceral fat + internal ribbed mucosa
   1 = Hepatic / Splenic rich glossy parenchyma + fine lobular mottling
   2 = Lobulated glandular (Pancreas, Endocrine, Salivary)
   3 = Spongy pulmonary lobules (Lungs)
   4 = Striated skeletal/cardiac muscle fibers
   5 = Porous ivory cortical bone + trabecular cut interior
   6 = Neural / Cortical pial micro-vascularity
   7 = Smooth elastic vessels, airways, connective & teeth */
const TISSUE_PROFILES = {
  liver:           { tint: '#681D1B', tintMix: 0.48, roughness: 0.22, metalness: 0.03, mode: 1.0, wet: 0.94, sss: '#C93224', sssStr: 0.42, bump: 0.34, cap: 0.42, fat: 0.06, peri: 0.0 },
  gallbladder:     { tint: '#42682E', tintMix: 0.46, roughness: 0.20, metalness: 0.03, mode: 0.0, wet: 0.96, sss: '#7AD446', sssStr: 0.60, bump: 0.28, cap: 0.36, fat: 0.08, peri: 0.0 },
  stomach:         { tint: '#B8645C', tintMix: 0.38, roughness: 0.27, metalness: 0.02, mode: 0.0, wet: 0.86, sss: '#FF5E42', sssStr: 0.52, bump: 0.48, cap: 0.72, fat: 0.28, peri: 0.00095 },
  pancreas:        { tint: '#CE9F68', tintMix: 0.44, roughness: 0.36, metalness: 0.02, mode: 2.0, wet: 0.62, sss: '#F29C58', sssStr: 0.46, bump: 0.86, cap: 0.46, fat: 0.36, peri: 0.0 },
  colon:           { tint: '#BA857A', tintMix: 0.36, roughness: 0.29, metalness: 0.02, mode: 0.0, wet: 0.82, sss: '#EB6D58', sssStr: 0.48, bump: 0.54, cap: 0.68, fat: 0.48, peri: 0.00085 },
  small_intestine: { tint: '#C67A70', tintMix: 0.36, roughness: 0.26, metalness: 0.02, mode: 0.0, wet: 0.88, sss: '#FF6B52', sssStr: 0.54, bump: 0.48, cap: 0.76, fat: 0.30, peri: 0.00105 },
  esophagus:       { tint: '#B8625C', tintMix: 0.34, roughness: 0.31, metalness: 0.02, mode: 0.0, wet: 0.72, sss: '#EE6250', sssStr: 0.42, bump: 0.42, cap: 0.55, fat: 0.16, peri: 0.00060 },
  heart:           { tint: '#A82632', tintMix: 0.28, roughness: 0.25, metalness: 0.03, mode: 4.0, wet: 0.88, sss: '#E83842', sssStr: 0.44, bump: 0.34, cap: 0.55, fat: 0.28, peri: 0.0 },
  arteries:        { tint: '#C8222C', tintMix: 0.30, roughness: 0.24, metalness: 0.04, mode: 7.0, wet: 0.82, sss: '#FF3B44', sssStr: 0.34, bump: 0.18, cap: 0.20, fat: 0.04, peri: 0.0 },
  veins:           { tint: '#265CA0', tintMix: 0.26, roughness: 0.26, metalness: 0.04, mode: 7.0, wet: 0.78, sss: '#4A8FE0', sssStr: 0.28, bump: 0.16, cap: 0.15, fat: 0.04, peri: 0.0 },
  lung:            { tint: '#C98B92', tintMix: 0.26, roughness: 0.34, metalness: 0.02, mode: 3.0, wet: 0.64, sss: '#F08C92', sssStr: 0.44, bump: 0.46, cap: 0.42, fat: 0.06, peri: 0.0 },
  airway:          { tint: '#D8C2B8', tintMix: 0.22, roughness: 0.38, metalness: 0.02, mode: 7.0, wet: 0.52, sss: '#F2B8A6', sssStr: 0.28, bump: 0.26, cap: 0.22, fat: 0.05, peri: 0.0 },
  kidney:          { tint: '#8E3834', tintMix: 0.36, roughness: 0.26, metalness: 0.03, mode: 1.0, wet: 0.84, sss: '#D95040', sssStr: 0.38, bump: 0.26, cap: 0.40, fat: 0.16, peri: 0.0 },
  urinary:         { tint: '#C98A7A', tintMix: 0.24, roughness: 0.32, metalness: 0.02, mode: 0.0, wet: 0.72, sss: '#EE866E', sssStr: 0.42, bump: 0.30, cap: 0.44, fat: 0.14, peri: 0.0 },
  muscle:          { tint: '#962E30', tintMix: 0.24, roughness: 0.42, metalness: 0.03, mode: 4.0, wet: 0.48, sss: '#D9423E', sssStr: 0.34, bump: 0.54, cap: 0.25, fat: 0.14, peri: 0.0 },
  bone:            { tint: '#E9DFC8', tintMix: 0.30, roughness: 0.54, metalness: 0.02, mode: 5.0, wet: 0.16, sss: '#F5E4C3', sssStr: 0.18, bump: 0.40, cap: 0.08, fat: 0.0,  peri: 0.0 },
  teeth:           { tint: '#F5F1E6', tintMix: 0.35, roughness: 0.18, metalness: 0.04, mode: 7.0, wet: 0.78, sss: '#FFF8E8', sssStr: 0.22, bump: 0.08, cap: 0.0,  fat: 0.0,  peri: 0.0 },
  brain:           { tint: '#DEC2B8', tintMix: 0.22, roughness: 0.30, metalness: 0.02, mode: 6.0, wet: 0.76, sss: '#F29C92', sssStr: 0.38, bump: 0.34, cap: 0.65, fat: 0.06, peri: 0.0 },
  nerve:           { tint: '#E6CC7A', tintMix: 0.18, roughness: 0.38, metalness: 0.02, mode: 6.0, wet: 0.48, sss: '#FFE08A', sssStr: 0.30, bump: 0.22, cap: 0.25, fat: 0.04, peri: 0.0 },
  endocrine:       { tint: '#C87882', tintMix: 0.26, roughness: 0.34, metalness: 0.02, mode: 2.0, wet: 0.66, sss: '#F08892', sssStr: 0.42, bump: 0.52, cap: 0.42, fat: 0.18, peri: 0.0 },
  spleen:          { tint: '#6E263A', tintMix: 0.40, roughness: 0.26, metalness: 0.03, mode: 1.0, wet: 0.84, sss: '#B83652', sssStr: 0.36, bump: 0.24, cap: 0.34, fat: 0.06, peri: 0.0 },
  lymphatic:       { tint: '#7CB894', tintMix: 0.22, roughness: 0.36, metalness: 0.02, mode: 2.0, wet: 0.56, sss: '#90E0B0', sssStr: 0.34, bump: 0.34, cap: 0.24, fat: 0.10, peri: 0.0 },
  connective:      { tint: '#DFD6C8', tintMix: 0.22, roughness: 0.44, metalness: 0.02, mode: 7.0, wet: 0.38, sss: '#F5E4D0', sssStr: 0.26, bump: 0.28, cap: 0.16, fat: 0.18, peri: 0.0 },
  reproductive:    { tint: '#C87088', tintMix: 0.26, roughness: 0.32, metalness: 0.02, mode: 0.0, wet: 0.72, sss: '#EE7A94', sssStr: 0.44, bump: 0.32, cap: 0.44, fat: 0.14, peri: 0.0 }
};

function attachOrganicShader(mat, profile) {
  const u = {
    uBioTime:           sharedOrganicUniforms.uBioTime,
    uRealismBoost:      sharedOrganicUniforms.uRealismBoost,
    uHeadlampOn:        sharedOrganicUniforms.uHeadlampOn,
    uArterialPulse:     sharedOrganicUniforms.uArterialPulse,
    uTissueMode:        { value: profile.mode },
    uWetness:           { value: profile.wet },
    uSssColor:          { value: new THREE.Color(profile.sss) },
    uSssStrength:       { value: profile.sssStr },
    uBumpScale:         { value: profile.bump },
    uCapillary:         { value: profile.cap },
    uFatTint:           { value: profile.fat },
    uPeristalsis:       { value: profile.peri },
    uHighlightColor:    { value: new THREE.Color(0x00e5ff) },
    uHighlightStrength: { value: 0.0 }
  };
  mat.userData.orgProfile = profile;
  mat.userData.orgUniforms = u;
  mat.customProgramCacheKey = () => 'bio_organic_pbr_v1';

  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, u);

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uBioTime;
        uniform float uPeristalsis;
        uniform float uArterialPulse;
        uniform float uTissueMode;
        varying vec3 vOrgPos;
        varying vec3 vOrgObjNormal;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        if (uPeristalsis > 0.00001) {
          float pWave = sin(position.y * 52.0 + position.x * 34.0 - uBioTime * 1.65) * 0.55
                      + sin(position.z * 44.0 - position.x * 28.0 - uBioTime * 1.15) * 0.45;
          transformed += objectNormal * (pWave * uPeristalsis);
        } else if (uTissueMode > 6.5 && uArterialPulse > 0.001) {
          transformed += objectNormal * (uArterialPulse * 0.00028);
        }
        vOrgObjNormal = normalize(objectNormal);`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        // Meter-scale position anchored to mesh origin -> zero swimming during explode/breathing!
        vec4 orgWPos = modelMatrix * vec4(transformed, 1.0);
        vOrgPos = orgWPos.xyz - vec3(modelMatrix[3][0], modelMatrix[3][1], modelMatrix[3][2]);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uBioTime;
        uniform float uRealismBoost;
        uniform float uHeadlampOn;
        uniform float uTissueMode;
        uniform float uWetness;
        uniform vec3  uSssColor;
        uniform float uSssStrength;
        uniform float uBumpScale;
        uniform float uCapillary;
        uniform float uFatTint;
        uniform vec3  uHighlightColor;
        uniform float uHighlightStrength;
        varying vec3  vOrgPos;
        varying vec3  vOrgObjNormal;

        float orgHash(vec3 p) {
          p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.23));
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        float orgNoise(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(orgHash(i + vec3(0,0,0)), orgHash(i + vec3(1,0,0)), f.x),
                mix(orgHash(i + vec3(0,1,0)), orgHash(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(orgHash(i + vec3(0,0,1)), orgHash(i + vec3(1,0,1)), f.x),
                mix(orgHash(i + vec3(0,1,1)), orgHash(i + vec3(1,1,1)), f.x), f.y),
            f.z
          );
        }

        float orgFbm(vec3 p) {
          float v = 0.0;
          v += 0.55 * orgNoise(p);
          v += 0.30 * orgNoise(p * 2.13 + vec3(7.1, 3.4, 5.2));
          v += 0.15 * orgNoise(p * 4.41 + vec3(1.9, 8.7, 2.6));
          return v;
        }

        float orgRidge(vec3 p) {
          float n = orgNoise(p) * 2.0 - 1.0;
          return 1.0 - abs(n);
        }

        vec3 orgPerturbNormal(vec3 surf_pos, vec3 surf_norm, float heightVal, float scale) {
          vec3 dPosX = dFdx(surf_pos);
          vec3 dPosY = dFdy(surf_pos);
          float dHdx = dFdx(heightVal);
          float dHdy = dFdy(heightVal);
          vec3 R1 = cross(dPosY, surf_norm);
          vec3 R2 = cross(surf_norm, dPosX);
          float fDet = dot(dPosX, R1);
          float signDet = fDet < 0.0 ? -1.0 : 1.0;
          vec3 vGrad = signDet * (dHdx * R1 + dHdy * R2);
          float detAbs = max(abs(fDet), 1e-7);
          return normalize(detAbs * surf_norm - scale * vGrad);
        }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float orgBoost = uRealismBoost;
        vec3 orgP = vOrgPos;
        float orgHeight = 0.5;
        float orgRoughDelta = 0.0;

        if (orgBoost > 0.01) {
          float macroN = orgFbm(orgP * 28.0);
          float fineN  = orgNoise(orgP * 145.0);

          // Fine branching capillary network (domain-warped ridged noise)
          vec3 warpP = orgP * 54.0 + vec3(macroN * 1.9, fineN * 0.45, (1.0 - macroN) * 1.9);
          float cap1 = pow(orgRidge(warpP), 7.5);
          float cap2 = pow(orgRidge(warpP * 2.05 + vec3(4.2, 1.7, 6.3)), 9.0) * 0.65;
          float capMask = clamp((cap1 + cap2) * uCapillary, 0.0, 1.0);

          if (!gl_FrontFacing) {
            // Realistic interior mucosa / cross-section cavity wall (Gastric Rugae / Trabecular Marrow)
            if (uTissueMode > 4.5 && uTissueMode < 5.5) {
              float marrow = orgFbm(orgP * 165.0);
              diffuseColor.rgb = mix(vec3(0.46, 0.22, 0.16), vec3(0.76, 0.64, 0.50), marrow);
              orgHeight = marrow * 0.9;
              orgRoughDelta = 0.18;
            } else {
              float rugae = sin(orgP.y * 145.0 + orgP.x * 75.0 + macroN * 8.5) * 0.5 + 0.5;
              float rugae2 = sin(orgP.z * 120.0 - orgP.y * 65.0 + fineN * 5.0) * 0.5 + 0.5;
              float fold = mix(rugae, rugae2, 0.38);
              vec3 mucosaDeep = diffuseColor.rgb * vec3(0.50, 0.22, 0.22);
              vec3 mucosaRidge = diffuseColor.rgb * vec3(0.95, 0.58, 0.54);
              diffuseColor.rgb = mix(mucosaDeep, mucosaRidge, fold);
              orgHeight = fold * 1.15;
              orgRoughDelta = -0.06;
            }
          } else if (uTissueMode < 0.5) {
            // Mode 0: Wet Visceral Organs (Stomach, Colon, Intestines, Gallbladder, Urinary)
            float tissueVar = (macroN - 0.5) * 0.24 + (fineN - 0.5) * 0.08;
            diffuseColor.rgb *= (1.0 + tissueVar * orgBoost);
            // Subtle visceral fat / epiploic warmth along soft organic pockets
            float fatMask = smoothstep(0.56, 0.84, orgFbm(orgP * 38.0 + vec3(2.4, 5.1, 1.3))) * uFatTint;
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.75, 0.44), fatMask * 0.48 * orgBoost);
            // Delicate reddish capillaries in serosa + micro-crevice depth
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.03, 0.04), capMask * 0.58 * orgBoost);
            float microAO = mix(0.84, 1.06, clamp(macroN * 0.7 + fineN * 0.3, 0.0, 1.0));
            diffuseColor.rgb *= mix(1.0, microAO, orgBoost);
            orgHeight = macroN * 0.55 + fineN * 0.30 + capMask * 0.34;
            orgRoughDelta = (fatMask * 0.12 - capMask * 0.06) * orgBoost;
          } else if (uTissueMode < 1.5) {
            // Mode 1: Hepatic / Renal / Splenic Parenchyma (Liver, Kidneys, Spleen)
            float lob = orgFbm(orgP * 115.0);
            diffuseColor.rgb *= (0.86 + 0.28 * macroN);
            diffuseColor.rgb *= (0.93 + 0.14 * lob);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.26, 0.04, 0.05), capMask * 0.34 * orgBoost);
            orgHeight = lob * 0.55 + macroN * 0.35 + capMask * 0.18;
            orgRoughDelta = (0.5 - lob) * 0.06 * orgBoost;
          } else if (uTissueMode < 2.5) {
            // Mode 2: Lobulated Glandular (Pancreas, Endocrine, Salivary)
            float g1 = orgNoise(orgP * 118.0);
            float g2 = orgNoise(orgP * 225.0 + vec3(3.1, 6.7, 2.2));
            float lobule = pow(clamp(g1 * 0.72 + g2 * 0.28, 0.0, 1.0), 0.78);
            float septa = smoothstep(0.32, 0.16, lobule);
            diffuseColor.rgb *= (0.82 + 0.30 * lobule);
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.72, 0.58, 0.48), septa * 0.65 * orgBoost);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.46, 0.12, 0.10), capMask * 0.34 * orgBoost);
            orgHeight = lobule * 1.15;
            orgRoughDelta = septa * 0.14 * orgBoost;
          } else if (uTissueMode < 3.5) {
            // Mode 3: Pulmonary Secondary Lobules (Lungs)
            float poly = pow(orgRidge(orgP * 84.0 + vec3(macroN * 1.2)), 5.0);
            diffuseColor.rgb *= (0.88 + 0.24 * macroN);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.26, 0.32), poly * 0.38 * orgBoost);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.50, 0.14, 0.16), capMask * 0.26 * orgBoost);
            orgHeight = macroN * 0.5 + (1.0 - poly) * 0.42;
            orgRoughDelta = poly * 0.08 * orgBoost;
          } else if (uTissueMode < 4.5) {
            // Mode 4: Striated Muscle & Myocardium
            float fiberAxis = orgP.y * 230.0 + orgP.x * 85.0 + macroN * 9.0;
            float fiber = sin(fiberAxis) * 0.5 + 0.5;
            float bundle = orgNoise(vec3(orgP.x * 90.0, orgP.y * 22.0, orgP.z * 90.0));
            diffuseColor.rgb *= (0.82 + 0.24 * fiber + 0.12 * bundle);
            // Subtle whitish-yellow epimysium / epicardial fat marbling
            float epimys = smoothstep(0.64, 0.88, macroN) * uFatTint;
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.88, 0.78, 0.58), epimys * 0.42 * orgBoost);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.32, 0.04, 0.06), capMask * 0.30 * orgBoost);
            orgHeight = fiber * 0.65 + bundle * 0.35;
            orgRoughDelta = (0.5 - fiber) * 0.08 * orgBoost;
          } else if (uTissueMode < 5.5) {
            // Mode 5: Porous Ivory Cortical Bone
            float grain = orgFbm(vec3(orgP.x * 110.0, orgP.y * 42.0, orgP.z * 110.0));
            float pores = orgNoise(orgP * 280.0);
            diffuseColor.rgb *= (0.88 + 0.20 * grain);
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.84, 0.78, 0.68), smoothstep(0.62, 0.86, pores) * 0.28 * orgBoost);
            orgHeight = grain * 0.65 + pores * 0.35;
            orgRoughDelta = (pores - 0.5) * 0.12 * orgBoost;
          } else if (uTissueMode < 6.5) {
            // Mode 6: Neural / Brain Cortical Tissue
            diffuseColor.rgb *= (0.90 + 0.20 * macroN);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.48, 0.07, 0.09), capMask * 0.44 * orgBoost);
            orgHeight = macroN * 0.45 + fineN * 0.25 + capMask * 0.28;
            orgRoughDelta = -capMask * 0.05 * orgBoost;
          } else {
            // Mode 7: Smooth Elastic Vessels, Airways, Connective, Teeth
            diffuseColor.rgb *= (0.92 + 0.16 * macroN);
            orgHeight = macroN * 0.4 + fineN * 0.2;
          }
        }`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + orgRoughDelta, 0.08, 0.92);`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        if (uRealismBoost > 0.01 && uBumpScale > 0.001) {
          normal = orgPerturbNormal(-vViewPosition, normal, orgHeight, uBumpScale * 0.0040 * uRealismBoost);
        }`
      )
      .replace(
        '#include <opaque_fragment>',
        `{
          vec3 orgViewDir = normalize(vViewPosition);
          float orgNdotV = clamp(dot(normal, orgViewDir), 0.0, 1.0);
          float orgFresnel = pow(1.0 - orgNdotV, 2.65);

          if (uRealismBoost > 0.01) {
            // 1. Subsurface Scattering (SSS): warm fleshy back-scatter around thin organ edges & folds
            float lightLum = clamp(dot(outgoingLight, vec3(0.30, 0.59, 0.11)), 0.0, 1.6);
            float sssFactor = (0.20 + 0.80 * orgFresnel) * (0.38 + 0.62 * lightLum);
            outgoingLight += uSssColor * uSssStrength * sssFactor * 0.28 * uRealismBoost;

            // 2. Analytical Wet Serosal Dual-Lobe Specular (Surgical / Peritoneal Moisture Sheen)
            if (uWetness > 0.02 && gl_FrontFacing) {
              vec3 keyDirV = normalize(vec3(0.45, 0.62, 0.64));
              vec3 halfKey = normalize(keyDirV + orgViewDir);
              float specKey = pow(max(dot(normal, halfKey), 0.0), 96.0);
              vec3 headDirV = normalize(vec3(0.14, 0.18, 0.97));
              vec3 halfHead = normalize(headDirV + orgViewDir);
              float specHead = pow(max(dot(normal, halfHead), 0.0), 150.0) * (0.28 + 0.72 * uHeadlampOn);
              float wetFresnel = 0.04 + 0.96 * pow(1.0 - orgNdotV, 4.2);
              vec3 wetSpec = vec3(1.0, 0.985, 0.965) * (specKey * 0.52 + specHead * 0.42 + wetFresnel * 0.11);
              outgoingLight += wetSpec * uWetness * uRealismBoost;
            }

            // 3. Subtle Cavity Depth inside sliced/cut hollow organs
            if (!gl_FrontFacing) {
              outgoingLight *= (0.62 + 0.38 * orgNdotV);
            }
          }

          // 4. Photorealistic Fresnel Rim Selection / Hover Glow (Preserves 100% of tissue folds — never washes out white!)
          if (uHighlightStrength > 0.001) {
            float selRim = pow(1.0 - orgNdotV, 2.25);
            float selPulse = 0.86 + 0.14 * sin(uBioTime * 4.2);
            // Keep interior organ texture rich & un-washed, with crisp luminous contour aura
            outgoingLight += uHighlightColor * (selRim * 0.92 + 0.025) * uHighlightStrength * selPulse;
          }
        }
        #include <opaque_fragment>`
      );
  };
  return mat;
}

function cloneOrganicMaterial(baseMat) {
  const m = baseMat.clone();
  if (baseMat.userData && baseMat.userData.orgProfile) {
    attachOrganicShader(m, baseMat.userData.orgProfile);
  }
  return m;
}

function enhanceMedicalMaterial(origMat, sys15, clippingPlanes, canonId = '', zaName = '') {
  const baseCol = (origMat && origMat.color) ? origMat.color.clone() : new THREE.Color('#D8C8B8');
  const matName = (origMat && origMat.name ? origMat.name : '').toLowerCase();
  const profileKey = getOrganTissueKey(sys15, canonId, zaName);
  const profile = TISSUE_PROFILES[profileKey] || TISSUE_PROFILES.stomach;

  if (sys15 === 'arteries' && /pulmonary/.test(matName)) {
    baseCol.lerp(new THREE.Color('#3B6EA8'), 0.24);
  } else {
    baseCol.lerp(new THREE.Color(profile.tint), profile.tintMix);
  }

  const isTransparent = !!(origMat && origMat.transparent);
  const opacity = (origMat && origMat.opacity !== undefined) ? origMat.opacity : 1.0;

  const mat = new THREE.MeshStandardMaterial({
    color: baseCol,
    roughness: profile.roughness,
    metalness: profile.metalness,
    transparent: isTransparent,
    opacity,
    side: isTransparent ? THREE.FrontSide : THREE.DoubleSide,
    clippingPlanes: clippingPlanes || []
  });
  return attachOrganicShader(mat, profile);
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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.005, 25);

  // Studio Image-Based Lighting (RoomEnvironment) -> Photorealistic Wet Organic Specular!
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.56;

  const hemiLight = new THREE.HemisphereLight(0xFFFDF8, 0x5A6E82, 0.52);
  scene.add(hemiLight);
  const keyLight = new THREE.DirectionalLight(0xFFF6EC, 1.35);
  keyLight.position.set(1.85, 2.85, 2.35);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 6.5;
  keyLight.shadow.camera.left = -0.68;
  keyLight.shadow.camera.right = 0.68;
  keyLight.shadow.camera.top = 1.92;
  keyLight.shadow.camera.bottom = -0.08;
  keyLight.shadow.bias = -0.00045;
  keyLight.shadow.normalBias = 0.009;
  keyLight.shadow.radius = 2.6;
  scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight(0xCFE8FA, 0.48);
  fillLight.position.set(-2.4, 1.35, 1.5);
  scene.add(fillLight);
  const rimLight = new THREE.DirectionalLight(0x7EEAD8, 0.62);
  rimLight.position.set(0.0, 2.1, -2.6);
  scene.add(rimLight);
  // Warm underside bounce simulating internal abdominal/thoracic ambient bounce
  const bounceLight = new THREE.DirectionalLight(0xD88276, 0.24);
  bounceLight.position.set(0.2, -1.6, 1.0);
  scene.add(bounceLight);

  // Surgical / Endoscopic Camera Headlamp Light (illuminates close-up organ cavities naturally!)
  let headlampEnabled = true;
  const headlampLight = new THREE.PointLight(0xFFF7EE, 0.45, 2.2, 1.6);
  scene.add(headlampLight);

  function markShadowsDirty() {
    renderer.shadowMap.needsUpdate = true;
  }

  function updateCameraLights() {
    if (!headlampEnabled) {
      headlampLight.intensity = 0;
      return;
    }
    // Offset slightly upper-right from camera lens like a real laparoscopic light guide
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    headlampLight.position.copy(camera.position).addScaledVector(right, 0.06).addScaledVector(up, 0.05);
    const camDist = camera.position.distanceTo(new THREE.Vector3(0, 1.05, 0));
    // Gentle close-up surgical fill without washing out organic albedo
    headlampLight.intensity = THREE.MathUtils.clamp(0.12 + (1.4 - Math.min(1.4, camDist)) * 0.24, 0.12, 0.42);
  }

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
  // Ripple that leaves the outer ring on every heartbeat, tinted by the pulse zone
  const beatRingMat = new THREE.MeshBasicMaterial({ color: 0x00d4ff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  const beatRing = new THREE.Mesh(outerRingGeom, beatRingMat);
  beatRing.position.y = 0.002;
  floorGroup.add(beatRing);
  const ringRest = { outer: new THREE.Color(0x00d4ff), opacity: 0.55 };
  let ringTint = null; // null = the theme's own ring colour
  let ringMotion = true;
  function setPulseTint(css, still) {
    ringTint = css ? new THREE.Color(css) : null;
    ringMotion = !still;
    if (!still) return;
    outerRingMat.color.copy(ringTint || ringRest.outer);
    outerRingMat.opacity = ringRest.opacity;
    beatRingMat.opacity = 0;
  }
  function updateFloorPulse(dt, beatPhase, systole) {
    if (!ringMotion) return;
    outerRingMat.color.lerp(ringTint || ringRest.outer, 1 - Math.exp(-dt * 6));
    outerRingMat.opacity = Math.min(1, ringRest.opacity + systole * 0.38);
    beatRingMat.color.copy(outerRingMat.color);
    beatRing.scale.setScalar(1 + beatPhase * 0.42);
    beatRingMat.opacity = ringRest.opacity * 0.85 * Math.pow(1 - beatPhase, 2);
  }
  scene.add(floorGroup);

  // 3D Cross-Section Laser Frame
  const sliceFrame = new THREE.Group();
  sliceFrame.add(
    new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.42), new THREE.MeshBasicMaterial({ color: 0x00d4ff, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false })),
    new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(0.56, 0.42)), new THREE.LineBasicMaterial({ color: 0x38f2c8, transparent: true, opacity: 0.90 }))
  );
  sliceFrame.visible = false;
  scene.add(sliceFrame);

  /* ── 5B. Live 3D Blood Flow Particles (Pulsatile Arterial + Steady Venous) ── */
  const BLOOD_STREAMS = [
    // Arterial (Heart -> Brain, Arms, Kidneys, Legs)
    { type: 'art', count: 14, speed: 0.42, pts: [[0.012,1.315,0.028],[0.008,1.385,0.016],[-0.022,1.455,0.006],[-0.028,1.545,0.004],[-0.032,1.625,0.006]] },
    { type: 'art', count: 14, speed: 0.42, pts: [[0.012,1.315,0.028],[0.014,1.385,0.014],[0.024,1.455,0.006],[0.028,1.545,0.004],[0.032,1.625,0.006]] },
    { type: 'art', count: 18, speed: 0.36, pts: [[0.010,1.365,0.014],[-0.068,1.410,0.004],[-0.155,1.390,-0.016],[-0.195,1.255,-0.020],[-0.228,1.105,-0.016],[-0.252,0.960,-0.004],[-0.268,0.835,0.012]] },
    { type: 'art', count: 18, speed: 0.36, pts: [[0.016,1.365,0.014],[0.072,1.410,0.004],[0.158,1.390,-0.016],[0.198,1.255,-0.020],[0.230,1.105,-0.016],[0.254,0.960,-0.004],[0.268,0.835,0.012]] },
    { type: 'art', count: 24, speed: 0.30, pts: [[0.010,1.345,0.016],[0.006,1.255,-0.018],[0.004,1.125,-0.020],[0.004,0.995,-0.014],[-0.042,0.915,-0.002],[-0.078,0.820,0.014],[-0.080,0.655,0.002],[-0.076,0.470,-0.022],[-0.075,0.285,-0.026],[-0.074,0.095,-0.012]] },
    { type: 'art', count: 24, speed: 0.30, pts: [[0.010,1.345,0.016],[0.006,1.255,-0.018],[0.004,1.125,-0.020],[0.004,0.995,-0.014],[0.044,0.915,-0.002],[0.080,0.820,0.014],[0.082,0.655,0.002],[0.078,0.470,-0.022],[0.076,0.285,-0.026],[0.075,0.095,-0.012]] },
    { type: 'art', count: 8,  speed: 0.55, pts: [[0.004,1.090,-0.020],[-0.032,1.084,-0.034],[-0.062,1.074,-0.046]] },
    { type: 'art', count: 8,  speed: 0.55, pts: [[0.004,1.090,-0.020],[0.034,1.092,-0.034],[0.064,1.084,-0.046]] },
    // Pulmonary Artery (RV -> Lungs, deoxygenated violet-blue)
    { type: 'pulmA', count: 10, speed: 0.52, pts: [[0.016,1.305,0.046],[0.010,1.345,0.034],[-0.044,1.350,0.016],[-0.086,1.336,0.008]] },
    { type: 'pulmA', count: 10, speed: 0.52, pts: [[0.016,1.305,0.046],[0.022,1.345,0.034],[0.056,1.350,0.014],[0.088,1.336,0.008]] },
    // Venous (Brain, Arms, Legs -> Right Atrium)
    { type: 'vein', count: 12, speed: 0.28, pts: [[-0.038,1.615,0.002],[-0.036,1.535,0.004],[-0.032,1.445,0.012],[-0.020,1.375,0.022],[-0.014,1.318,0.028]] },
    { type: 'vein', count: 12, speed: 0.28, pts: [[0.038,1.615,0.002],[0.036,1.535,0.004],[0.034,1.445,0.012],[0.006,1.385,0.022],[-0.014,1.318,0.028]] },
    { type: 'vein', count: 14, speed: 0.24, pts: [[-0.272,0.835,0.016],[-0.256,0.960,0.002],[-0.236,1.105,-0.010],[-0.202,1.255,-0.014],[-0.158,1.398,-0.008],[-0.068,1.416,0.012],[-0.016,1.355,0.024],[-0.014,1.315,0.028]] },
    { type: 'vein', count: 14, speed: 0.24, pts: [[0.272,0.835,0.016],[0.256,0.960,0.002],[0.238,1.105,-0.010],[0.204,1.255,-0.014],[0.160,1.398,-0.008],[0.068,1.416,0.012],[-0.004,1.372,0.024],[-0.014,1.315,0.028]] },
    { type: 'vein', count: 22, speed: 0.22, pts: [[-0.082,0.095,-0.014],[-0.084,0.285,-0.024],[-0.084,0.470,-0.018],[-0.088,0.655,0.006],[-0.068,0.820,0.010],[-0.034,0.915,-0.006],[-0.018,1.015,-0.014],[-0.018,1.155,-0.008],[-0.014,1.288,0.018]] },
    { type: 'vein', count: 22, speed: 0.22, pts: [[0.082,0.095,-0.014],[0.084,0.285,-0.024],[0.084,0.470,-0.018],[0.088,0.655,0.006],[0.070,0.820,0.010],[0.034,0.915,-0.006],[-0.014,1.005,-0.014],[-0.018,1.155,-0.008],[-0.014,1.288,0.018]] },
    // Pulmonary Veins (Lungs -> LA, oxygenated bright coral)
    { type: 'pulmV', count: 8,  speed: 0.44, pts: [[-0.082,1.320,0.012],[-0.040,1.318,0.018],[0.012,1.312,0.016]] },
    { type: 'pulmV', count: 8,  speed: 0.44, pts: [[0.084,1.320,0.012],[0.048,1.318,0.018],[0.020,1.312,0.016]] }
  ];

  const bloodFlowParticles = [];
  const bloodCurves = BLOOD_STREAMS.map(st => {
    const curve = new THREE.CatmullRomCurve3(st.pts.map(p => new THREE.Vector3(p[0], p[1], p[2])));
    for (let k = 0; k < st.count; k++) {
      bloodFlowParticles.push({
        curve,
        type: st.type,
        speed: st.speed,
        t: (k / st.count) + (Math.sin(k * 7.3) * 0.015),
        jitter: ((k % 3) - 1) * 0.0016
      });
    }
    return curve;
  });
  void bloodCurves;

  const bloodGeom = new THREE.SphereGeometry(0.0046, 8, 6);
  bloodGeom.scale(0.85, 0.85, 1.85); // sleek elongated RBC comet droplet aligned along tangent
  const bloodMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    clippingPlanes: clippingPlanes || []
  });
  const bloodFlowMesh = new THREE.InstancedMesh(bloodGeom, bloodMat, bloodFlowParticles.length);
  bloodFlowMesh.frustumCulled = false;
  bloodFlowMesh.renderOrder = 6;
  const colArt = new THREE.Color('#FF2A55');
  const colVein = new THREE.Color('#22B8FF');
  const colPulmA = new THREE.Color('#7C8CFF');
  const colPulmV = new THREE.Color('#FF6B81');
  bloodFlowParticles.forEach((bp, i) => {
    bloodFlowMesh.setColorAt(i, bp.type === 'art' ? colArt : bp.type === 'vein' ? colVein : bp.type === 'pulmA' ? colPulmA : colPulmV);
  });
  if (bloodFlowMesh.instanceColor) bloodFlowMesh.instanceColor.needsUpdate = true;
  let showBloodFlow = true;
  bloodFlowMesh.visible = true;
  scene.add(bloodFlowMesh);

  const bfDummy = new THREE.Object3D();
  const bfPos = new THREE.Vector3();
  const bfTan = new THREE.Vector3();
  const bfUp = new THREE.Vector3(0, 0, 1);

  /* ── 5C. 3D Stethoscope Acoustic Sonar Ring on Chest Wall ── */
  const stethoGroup = new THREE.Group();
  stethoGroup.visible = false;
  const stCoreMat = new THREE.MeshBasicMaterial({ color: 0x38f2c8, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthTest: false });
  const stRing1Mat = new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthTest: false });
  const stRing2Mat = new THREE.MeshBasicMaterial({ color: 0x38f2c8, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthTest: false });
  const stCore = new THREE.Mesh(new THREE.RingGeometry(0.008, 0.013, 32), stCoreMat);
  const stRing1 = new THREE.Mesh(new THREE.RingGeometry(0.015, 0.0185, 40), stRing1Mat);
  const stRing2 = new THREE.Mesh(new THREE.RingGeometry(0.015, 0.018, 40), stRing2Mat);
  stethoGroup.add(stCore, stRing1, stRing2);
  stethoGroup.position.set(0.068, 1.255, 0.105);
  stethoGroup.renderOrder = 20;
  scene.add(stethoGroup);
  let stethoActive = false;

  /* ── 5D. Live 3D Systemic Disease Spread Engine (Swarm + Route + Organ Hotspots) ── */
  const spreadGroup = new THREE.Group();
  spreadGroup.visible = false;
  spreadGroup.renderOrder = 9;
  scene.add(spreadGroup);

  const SPREAD_MAX_PARTICLES = 140;
  const spGeom = new THREE.SphereGeometry(0.0068, 10, 8);
  const spMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.94,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    clippingPlanes: clippingPlanes || []
  });
  const spMesh = new THREE.InstancedMesh(spGeom, spMat, SPREAD_MAX_PARTICLES);
  spMesh.frustumCulled = false;
  spMesh.renderOrder = 10;
  spreadGroup.add(spMesh);

  // Hotspot pulsing spheres & rings at each anatomical milestone (up to 6 nodes)
  const spHotspots = [];
  const spHotGeom = new THREE.SphereGeometry(0.015, 14, 12);
  const spRingGeom = new THREE.RingGeometry(0.018, 0.023, 32);
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group();
    const coreM = new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false });
    const ringM = new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.65, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const core = new THREE.Mesh(spHotGeom, coreM);
    const ring = new THREE.Mesh(spRingGeom, ringM);
    g.add(core, ring);
    g.visible = false;
    spreadGroup.add(g);
    spHotspots.push({ group: g, core, ring, coreM, ringM, threshold: 0, pos: new THREE.Vector3() });
  }

  let spRouteLines = [];
  let spCurves = [];
  let spParticles = [];
  let spActive = false;
  let spProgress = 0;
  let spColorMain = new THREE.Color('#22C55E');
  let spColorGlow = new THREE.Color('#86EFAC');
  const spDummy = new THREE.Object3D();
  const spPos = new THREE.Vector3();

  function setDiseaseSpreadConfig(cfg) {
    // Clear previous glowing route trails
    spRouteLines.forEach(l => { spreadGroup.remove(l); l.geometry.dispose(); l.material.dispose(); });
    spRouteLines = [];
    spCurves = [];
    spParticles = [];

    if (!cfg || !cfg.routes || !cfg.routes.length) {
      spActive = false;
      spreadGroup.visible = false;
      return;
    }

    spActive = true;
    spreadGroup.visible = true;
    spColorMain.set(cfg.color || '#22C55E');
    spColorGlow.set(cfg.glow || '#86EFAC');

    const totalRoutes = cfg.routes.length;
    const perRoute = Math.max(8, Math.floor(SPREAD_MAX_PARTICLES / totalRoutes));
    let idx = 0;

    cfg.routes.forEach((rt, rIdx) => {
      const vecs = rt.pts.map(p => new THREE.Vector3(p[0], p[1], p[2]));
      const curve = new THREE.CatmullRomCurve3(vecs);
      const startAt = rt.start || 0;
      const endAt = rt.end || 1;
      spCurves.push({ curve, startAt, endAt });

      // Translucent neon anatomical pathway tube/line
      const linePts = curve.getPoints(48);
      const lineGeom = new THREE.BufferGeometry().setFromPoints(linePts);
      const lineMat = new THREE.LineBasicMaterial({
        color: spColorMain,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const line = new THREE.Line(lineGeom, lineMat);
      line.userData = { startAt, endAt, totalPts: linePts.length };
      spreadGroup.add(line);
      spRouteLines.push(line);

      for (let k = 0; k < perRoute && idx < SPREAD_MAX_PARTICLES; k++, idx++) {
        const seed = (rIdx + 1) * 31 + k * 13.7;
        spParticles.push({
          curve,
          startAt,
          endAt,
          phase: k / perRoute,
          speed: 0.24 + (k % 5) * 0.035,
          jx: Math.sin(seed) * 0.005,
          jy: Math.cos(seed * 1.3) * 0.004,
          jz: Math.sin(seed * 0.7) * 0.005,
          size: 0.78 + (k % 4) * 0.16
        });
        const col = new THREE.Color().copy(spColorMain).lerp(spColorGlow, (k % 3) * 0.35);
        spMesh.setColorAt(idx, col);
      }
    });
    for (let j = idx; j < SPREAD_MAX_PARTICLES; j++) {
      spDummy.scale.set(0, 0, 0);
      spDummy.updateMatrix();
      spMesh.setMatrixAt(j, spDummy.matrix);
    }
    if (spMesh.instanceColor) spMesh.instanceColor.needsUpdate = true;

    const nodes = cfg.hotspots || [];
    for (let i = 0; i < spHotspots.length; i++) {
      const h = spHotspots[i];
      if (i < nodes.length) {
        h.pos.set(nodes[i].pos[0], nodes[i].pos[1], nodes[i].pos[2]);
        h.threshold = nodes[i].at || 0;
        h.group.position.copy(h.pos);
        h.coreM.color.copy(spColorMain);
        h.ringM.color.copy(spColorGlow);
      } else {
        h.group.visible = false;
      }
    }
    spHotspots.activeCount = Math.min(nodes.length, spHotspots.length);
  }

  function updateDiseaseSpread(dt, progress, hr) {
    spreadGroup.visible = spActive;
    if (!spActive) return;
    spProgress = Math.max(0, Math.min(1, progress));
    const speedMul = Math.max(0.55, Math.min(2.2, (hr || 72) / 72));

    // Reveal each pathway line progressively as spread front advances
    for (let i = 0; i < spRouteLines.length; i++) {
      const l = spRouteLines[i];
      const { startAt, endAt, totalPts } = l.userData;
      const localP = Math.max(0, Math.min(1, (spProgress - startAt) / Math.max(0.05, endAt - startAt)));
      l.visible = localP > 0.005;
      l.geometry.setDrawRange(0, Math.max(2, Math.floor(localP * totalPts)));
    }

    // Advance pathogen/embolus particles only within the currently reached span [0 .. localP]
    for (let i = 0; i < spParticles.length; i++) {
      const p = spParticles[i];
      const localP = Math.max(0, Math.min(1, (spProgress - p.startAt) / Math.max(0.05, p.endAt - p.startAt)));
      if (localP <= 0.01) {
        spDummy.scale.set(0, 0, 0);
        spDummy.updateMatrix();
        spMesh.setMatrixAt(i, spDummy.matrix);
        continue;
      }
      p.phase = (p.phase + dt * p.speed * speedMul) % 1;
      const u = p.phase * localP;
      p.curve.getPointAt(u, spPos);
      const pulse = 0.85 + 0.30 * Math.sin(animClock * 6.5 + i);
      const s = p.size * pulse;
      spDummy.position.set(spPos.x + p.jx, spPos.y + p.jy, spPos.z + p.jz);
      spDummy.scale.set(s, s, s);
      spDummy.updateMatrix();
      spMesh.setMatrixAt(i, spDummy.matrix);
    }
    spMesh.instanceMatrix.needsUpdate = true;

    // Pulse organ infection hotspots once reached by the wave front!
    const cnt = spHotspots.activeCount || 0;
    for (let i = 0; i < cnt; i++) {
      const h = spHotspots[i];
      const age = spProgress - h.threshold;
      if (age < 0) {
        h.group.visible = false;
        continue;
      }
      h.group.visible = true;
      const intensity = Math.min(1, age * 4.5 + 0.25);
      const wave = (animClock * 1.45 + i * 0.31) % 1;
      const coreSc = (0.75 + 0.35 * Math.sin(animClock * 5.0 + i)) * (0.65 + 0.45 * intensity);
      h.core.scale.setScalar(coreSc);
      h.coreM.opacity = 0.55 + 0.35 * intensity;
      h.ring.scale.setScalar(0.9 + wave * 2.4);
      h.ringM.opacity = (1 - wave) * 0.72 * intensity;
      h.ring.quaternion.copy(camera.quaternion); // always face viewer cleanly!
    }
  }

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
    if (entry.host && visceralBreathParts.includes(entry.host)) visceralBreathBeds.push(part);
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
  const visceralBreathParts = [];
  const visceralBreathBeds = []; // capillary beds riding on those organs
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
        const tissueKey = getOrganTissueKey(sys15, canonId, zaName);
        const mKey = `${tissueKey}|${origMat ? origMat.uuid : 'none'}`;
        let pbr = matCache.get(mKey);
        if (!pbr) {
          pbr = enhanceMedicalMaterial(origMat, sys15, clippingPlanes, canonId, zaName);
          matCache.set(mKey, pbr);
        }
        // Each mesh gets a clean detached instance preserving exact world transform
        const cleanMesh = new THREE.Mesh(mesh.geometry, pbr);
        worldMat.decompose(cleanMesh.position, cleanMesh.quaternion, cleanMesh.scale);
        const canShadow = !pbr.transparent && sys15 !== 'connective';
        cleanMesh.castShadow = canShadow;
        cleanMesh.receiveShadow = canShadow;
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
      else if (canonId === 'liver' || canonId === 'gallbladder' || canonId === 'stomach' || canonId === 'pancreas' || canonId === 'spleen') {
        visceralBreathParts.push(part);
      }
    });

    recomputeCanonBounds();
    markShadowsDirty();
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

  // Temporary spotlight on some systems (hovering a system button): everything else becomes a shared faint ghost
  let sysFocus = null;
  let sysFocusHex = '#38f2c8';
  const ghostMat = new THREE.MeshBasicMaterial({ color: 0x7fa6c9, transparent: true, opacity: 0.03, depthWrite: false });
  function setSystemFocus(ids, hex) {
    sysFocus = ids && ids.length ? new Set(ids) : null;
    if (hex) sysFocusHex = hex;
  }

  function getCustomMat(part, idx) {
    if (!part.overrideMat) {
      part.overrideMat = part.baseMats.map(m => cloneOrganicMaterial(m));
    }
    return part.overrideMat[idx];
  }

  function applyVisuals(selectedCanonId, selectedZaName, hoveredZaName, highlightCanonIds, dimOthers, isolateCanonId, softFocusZoom = false, highlightHex = '#f59e0b') {
    const hlSet = new Set(highlightCanonIds || []);
    ghostMat.clippingPlanes = clippingPlanes;
    bloodFlowMesh.visible = showBloodFlow && (!sysFocus || sysFocus.has('arteries'));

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

      if (sysFocus && !sysFocus.has(p.sys15)) {
        for (let j = 0; j < p.meshes.length; j++) p.meshes[j].material = ghostMat;
        continue;
      }
      const isSelExact = !!(selectedZaName && p.zaName === selectedZaName);
      const isSelCanon = !!(selectedCanonId && p.canonId === selectedCanonId);
      const isActiveTarget = selectedZaName ? isSelExact : isSelCanon;
      const isHov = !!(hoveredZaName && p.zaName === hoveredZaName);
      const isHl = hlSet.has(p.canonId);
      const isDimmed = !sysFocus && (dimOthers && selectedCanonId && !isActiveTarget && !isHl || hlSet.size > 0 && !isHl && !isActiveTarget);
      const isSoftDimmed = !sysFocus && !isDimmed && softFocusZoom && !isActiveTarget && !isHl;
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
      const needsCustom = isSelExact || isSelCanon || isHov || isHl || isDimmed || isSoftDimmed || isFaded || sysFocus || sysOp < 0.99 || currentMode === 'wireframe';
      for (let j = 0; j < p.meshes.length; j++) {
        if (!needsCustom) {
          p.meshes[j].material = p.baseMats[j];
          p.baseMats[j].clippingPlanes = clippingPlanes;
          p.baseMats[j].side = (isClipping || !p.baseMats[j].transparent) ? THREE.DoubleSide : THREE.FrontSide;
          continue;
        }
        const m = getCustomMat(p, j);
        m.clippingPlanes = clippingPlanes;
        m.wireframe = currentMode === 'wireframe';
        let op = sysFocus && !p.fat && p.sys15 !== 'integumentary' ? Math.max(sysOp, 0.92) : sysOp;
        if (p.canonId === 'pericardium') op *= 0.38;
        if (p.baseOpacity < 1) op *= p.baseOpacity;
        if (isFaded) op *= 0.20;
        if (isDimmed) op *= 0.12;
        else if (isSoftDimmed) op *= 0.28;
        if (isActiveTarget && !(p.baseOpacity < 1)) op = Math.max(op, 0.96);
        m.opacity = op;
        m.transparent = op < 0.99;
        m.depthWrite = op >= 0.85;
        m.side = (isClipping || !m.transparent) ? THREE.DoubleSide : THREE.FrontSide;

        // Use non-destructive Fresnel Rim Highlight on organic materials so tissue folds & realism stay crystal clear!
        const ou = m.userData && m.userData.orgUniforms;
        if (ou) {
          m.emissive.set('#000000');
          m.emissiveIntensity = 0;
          if (isSelExact) { ou.uHighlightColor.value.set('#00e5ff'); ou.uHighlightStrength.value = 0.88; }
          else if (isSelCanon && !selectedZaName) { ou.uHighlightColor.value.set('#2dd4bf'); ou.uHighlightStrength.value = 0.64; }
          else if (isSelCanon && selectedZaName) { ou.uHighlightColor.value.set('#0ea5e9'); ou.uHighlightStrength.value = 0.24; }
          else if (isHl) { ou.uHighlightColor.value.set(highlightHex); ou.uHighlightStrength.value = 0.85; }
          else if (isHov) { ou.uHighlightColor.value.set('#38f2c8'); ou.uHighlightStrength.value = 0.56; }
          else if (sysFocus) { ou.uHighlightColor.value.set(sysFocusHex); ou.uHighlightStrength.value = 0.42; }
          else { ou.uHighlightStrength.value = 0.0; }
        } else {
          if (isSelExact) { m.emissive.set('#00e5ff'); m.emissiveIntensity = 0.42; }
          else if (isSelCanon && !selectedZaName) { m.emissive.set('#14b8a6'); m.emissiveIntensity = 0.28; }
          else if (isSelCanon && selectedZaName) { m.emissive.set('#0e7490'); m.emissiveIntensity = 0.12; }
          else if (isHl) { m.emissive.set(highlightHex); m.emissiveIntensity = 0.44; }
          else if (isHov) { m.emissive.set('#38f2c8'); m.emissiveIntensity = 0.28; }
          else if (sysFocus) { m.emissive.set(sysFocusHex); m.emissiveIntensity = 0.22; }
          else { m.emissive.set('#000000'); m.emissiveIntensity = 0; }
        }
        if (p.fat) m.emissiveIntensity *= 0.3; // pale and large: the full glow would wash it out

        p.meshes[j].material = m;
      }
    }
    markShadowsDirty();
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
    markShadowsDirty();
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
    markShadowsDirty();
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
  function updateBloodFlow(dt, hr, systole) {
    const anyVasc = (systemGroups.arteries && systemGroups.arteries.visible) ||
                    (systemGroups.veins && systemGroups.veins.visible) ||
                    (systemGroups.heart && systemGroups.heart.visible);
    bloodFlowMesh.visible = showBloodFlow && anyVasc;
    if (!bloodFlowMesh.visible) return;

    const hrFactor = Math.max(0.45, Math.min(2.6, hr / 72));
    const artVisible = !!(systemGroups.arteries && systemGroups.arteries.visible) || !!(systemGroups.heart && systemGroups.heart.visible);
    const veinVisible = !!(systemGroups.veins && systemGroups.veins.visible) || !!(systemGroups.heart && systemGroups.heart.visible);

    for (let i = 0; i < bloodFlowParticles.length; i++) {
      const bp = bloodFlowParticles[i];
      const isArt = bp.type === 'art' || bp.type === 'pulmV';
      const isVein = bp.type === 'vein' || bp.type === 'pulmA';
      if ((isArt && !artVisible) || (isVein && !veinVisible)) {
        bfDummy.scale.set(0, 0, 0);
        bfDummy.updateMatrix();
        bloodFlowMesh.setMatrixAt(i, bfDummy.matrix);
        continue;
      }

      // Arterial blood surges rhythmically on systole; venous blood flows steadily back!
      const surge = isArt ? (0.65 + systole * 1.95) : (0.90 + systole * 0.18);
      bp.t = (bp.t + dt * bp.speed * hrFactor * surge) % 1;
      if (bp.t < 0) bp.t += 1;

      bp.curve.getPointAt(bp.t, bfPos);
      bp.curve.getTangentAt(bp.t, bfTan);
      bfDummy.position.set(bfPos.x + bp.jitter, bfPos.y, bfPos.z + bp.jitter);
      bfDummy.quaternion.setFromUnitVectors(bfUp, bfTan.normalize());
      const s = isArt ? (0.90 + systole * 0.45) : 0.88;
      bfDummy.scale.set(s, s, s * (isArt ? (1.0 + systole * 0.55) : 1.0));
      bfDummy.updateMatrix();
      bloodFlowMesh.setMatrixAt(i, bfDummy.matrix);
    }
    bloodFlowMesh.instanceMatrix.needsUpdate = true;
  }

  function updateStethoRing(beatPhase) {
    stethoGroup.visible = stethoActive;
    if (!stethoActive) return;
    // Dual expanding sonar rings synchronized to S1 (0.02) and S2 (0.34)
    const p1 = (beatPhase + 0.98) % 1;
    const p2 = (beatPhase + 0.66) % 1;
    const sc1 = 1 + Math.min(1, p1 * 2.2) * 2.1;
    const sc2 = 1 + Math.min(1, p2 * 2.2) * 1.9;
    stRing1.scale.set(sc1, sc1, 1);
    stRing1Mat.opacity = Math.max(0, 1 - p1 * 2.2) * 0.85;
    stRing2.scale.set(sc2, sc2, 1);
    stRing2Mat.opacity = Math.max(0, 1 - p2 * 2.2) * 0.62;
    const corePulse = 1 + (p1 < 0.14 ? Math.sin((p1 / 0.14) * Math.PI) * 0.25 : 0);
    stCore.scale.set(corePulse, corePulse, 1);
  }

  function updateAnimation(dt, params) {
    if (!params || !params.animate) {
      updateBloodFlow(0, params ? (params.hr || 72) : 72, 0);
      return;
    }
    animClock += Math.max(0, dt);
    sharedOrganicUniforms.uBioTime.value = animClock;

    // 1. Live Heartbeat synced to HR (BPM)
    const hr = Math.max(35, Math.min(200, params.hr || 72));
    const beatPhase = (animClock * (hr / 60)) % 1;
    const systole = beatPhase < 0.28 ? Math.sin((beatPhase / 0.28) * Math.PI) : 0;
    sharedOrganicUniforms.uArterialPulse.value = systole;
    updateBloodFlow(dt, hr, systole);
    updateStethoRing(beatPhase);
    updateFloorPulse(dt, beatPhase, systole);
    updateDiseaseSpread(dt, params.spreadProgress || 0, hr);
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

    // 2. Live Breathing synced to RR & VT + Physiological Visceral Excursion (Liver/Stomach/Spleen descend with diaphragm!)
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
    const viscDrop = breath * 0.0062 * vtF;
    for (let i = 0; i < visceralBreathParts.length; i++) {
      const p = visceralBreathParts[i];
      p.group.position.set(
        p.explodeVec.x * currentExplode,
        p.explodeVec.y * currentExplode - viscDrop,
        p.explodeVec.z * currentExplode + viscDrop * 0.25
      );
    }
    for (let i = 0; i < visceralBreathBeds.length; i++) {
      const b = visceralBreathBeds[i];
      b.group.position.copy(b.host.group.position);
      b.group.position.y -= modelYOffset;
    }
    return { beatPhase, breath, systole };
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
    ringRest.outer.set(isDark ? 0x00d4ff : 0x0284c7);
    ringRest.opacity = isDark ? 0.58 : 0.28;
    outerRingMat.color.copy(ringTint || ringRest.outer);
    outerRingMat.opacity = ringRest.opacity;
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
    setFatVisible: (kind, vis) => { markShadowsDirty(); return setFatVisible(kind, vis); },
    setFineCapillariesVisible: vis => { showFineCapillaries = !!vis; markShadowsDirty(); },
    setBloodFlowVisible: vis => { showBloodFlow = !!vis; bloodFlowMesh.visible = showBloodFlow; },
    getBloodFlowVisible: () => showBloodFlow,
    setStethoscopeTarget: (active, posArr) => {
      stethoActive = !!active;
      stethoGroup.visible = stethoActive;
      if (posArr && posArr.length === 3) stethoGroup.position.set(posArr[0], posArr[1], posArr[2]);
    },
    setDiseaseSpreadConfig,
    setDiseaseSpreadProgress: (p, hr) => { updateDiseaseSpread(0, p, hr || 72); },
    setHeadlampEnabled: on => { headlampEnabled = !!on; sharedOrganicUniforms.uHeadlampOn.value = on ? 1.0 : 0.0; },
    getHeadlampEnabled: () => headlampEnabled,
    setRealismBoost: v => { sharedOrganicUniforms.uRealismBoost.value = Math.max(0, Math.min(1.5, Number(v) || 0)); },
    updateCameraLights,
    markShadowsDirty,
    setRenderMode: m => { currentMode = m; markShadowsDirty(); },
    setSystemVisible: (id, vis) => { if (systemGroups[id]) { systemGroups[id].visible = vis; markShadowsDirty(); } },
    setSystemOpacity: (id, op) => { systemOpacity[id] = op; },
    ensureSystemLoaded,
    applyVisuals,
    setSystemFocus,
    setPulseTint,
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
