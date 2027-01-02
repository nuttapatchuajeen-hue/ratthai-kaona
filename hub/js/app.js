'use strict';

// ── CONFIG ────────────────────────────────────────────────
const FRAME_COUNT  = 240;
const FRAME_SPEED  = 2.0;   // product finishes by ~50% scroll
const IMAGE_SCALE  = 1.0;   // full-cover mode — ภาพเต็มจอ ไม่เหลือขอบว่างซ้าย-ขวา
const PRELOAD_FAST = 12;    // frames to load before hiding loader
const DARK_ENTER   = 0.45;  // stats section dark overlay start
const DARK_LEAVE   = 0.58;  // stats section dark overlay end
const MARQUEE_SHOW = [0.21, 0.28]; // scroll range marquee is visible (โผล่แป๊ปเดียวแล้วหายไป)
const HERO_SCROLL  = 0.10;  // hero fades out by this scroll %

// ── STATE ─────────────────────────────────────────────────
const frames = new Array(FRAME_COUNT).fill(null);
let loadedCount = 0;
let currentFrame = 0;
let shownFrame = -1;          // ภาพที่วาดอยู่จริง (อาจเก่ากว่า currentFrame ถ้าภาพนั้นยังโหลดไม่ถึง)
let bgColor = '#020508';
let canvasReady = false;
let appReady = false;

// ── ELEMENTS ──────────────────────────────────────────────
const loader      = document.getElementById('loader');
const loaderBar   = document.getElementById('loader-bar');
const loaderPct   = document.getElementById('loader-percent');
const canvasWrap  = document.getElementById('canvas-wrap');
const canvas      = document.getElementById('canvas');
const ctx         = canvas.getContext('2d');
const overlay     = document.getElementById('dark-overlay');
const heroSection = document.getElementById('hero');
const scrollCont  = document.getElementById('scroll-container');
const marqueeWrap = document.getElementById('marquee-1');
const marqueeText = marqueeWrap ? marqueeWrap.querySelector('.marquee-text') : null;

// ── CANVAS SETUP ──────────────────────────────────────────
function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width  = window.innerWidth  * dpr;
  canvas.height = window.innerHeight * dpr;
  ctx.scale(dpr, dpr);
  if (canvasReady) drawFrame(currentFrame);
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// ── DRAW ──────────────────────────────────────────────────
function sampleBgColor(img) {
  const tmpCanvas = document.createElement('canvas');
  tmpCanvas.width = 8; tmpCanvas.height = 8;
  const tmpCtx = tmpCanvas.getContext('2d');
  tmpCtx.drawImage(img, 0, 0, 8, 8);
  const d = tmpCtx.getImageData(0, 0, 1, 1).data;
  return `rgb(${d[0]},${d[1]},${d[2]})`;
}

function drawFrame(index) {
  // ภาพนี้ยังโหลดไม่ถึง (เน็ตช้า/เลื่อนเร็ว) → ใช้ภาพก่อนหน้าที่ใกล้สุด พื้นหลังจะไม่ว่าง
  let i = index;
  while (i > 0 && !frames[i]) i--;
  const img = frames[i];
  if (!img) return;
  shownFrame = i;

  const cw = canvas.width  / (window.devicePixelRatio || 1);
  const ch = canvas.height / (window.devicePixelRatio || 1);
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;

  const scale = Math.max(cw / iw, ch / ih) * IMAGE_SCALE;
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = (cw - dw) / 2;
  const dy = (ch - dh) / 2;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, cw, ch);
  ctx.drawImage(img, dx, dy, dw, dh);

  // subtle edge vignette
  const grad = ctx.createRadialGradient(cw/2, ch/2, ch*0.25, cw/2, ch/2, ch*0.85);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(2,5,8,0.55)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, cw, ch);
}

// ── FRAME LOADER ──────────────────────────────────────────
function loadFrame(i) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      frames[i] = img;
      loadedCount++;
      if (loadedCount % 20 === 0) bgColor = sampleBgColor(img);
      const pct = Math.min(100, Math.round((loadedCount / PRELOAD_FAST) * 100));
      loaderBar.style.width = pct + '%';
      loaderPct.textContent = pct + '%';
      // มาทีหลัง แต่ใกล้ตำแหน่งที่เลื่อนอยู่กว่าภาพที่โชว์ → วาดใหม่
      if (canvasReady && i > shownFrame && i <= currentFrame) requestAnimationFrame(() => drawFrame(currentFrame));
      resolve();
    };
    img.onerror = resolve;
    const n = String(i + 1).padStart(4, '0');
    img.src = `frames/frame_${n}.webp`;
  });
}

// ลำดับโหลดเบื้องหลัง: ภาพสุดท้ายก่อน (เป็นฉากของครึ่งหลังทั้งหน้า) แล้วหยาบ → ละเอียด ทุก 8, 4, 2, 1 ภาพ
// เลื่อนเร็วตอนเน็ตช้าจึงยังมีภาพใกล้เคียงให้เห็นตลอดช่วง ไม่ต้องรอไล่ทีละภาพ
function backgroundOrder() {
  const order = new Set([FRAME_COUNT - 1]);
  for (const step of [8, 4, 2, 1]) {
    for (let i = 0; i < FRAME_COUNT; i += step) if (i >= PRELOAD_FAST) order.add(i);
  }
  return [...order];
}

// ทีละ 6 ภาพ ไม่แย่งเน็ตกับข่าว/รูปอื่นของหน้า
function loadRest() {
  const queue = backgroundOrder();
  const worker = async () => { while (queue.length) await loadFrame(queue.shift()); };
  return Promise.all(Array.from({ length: 6 }, worker));
}

async function preloadFrames() {
  // Phase 1: load first PRELOAD_FAST frames immediately
  const phase1 = [];
  for (let i = 0; i < Math.min(PRELOAD_FAST, FRAME_COUNT); i++) {
    phase1.push(loadFrame(i));
  }
  await Promise.all(phase1);

  // Show first frame while rest load
  canvasReady = true;
  drawFrame(0);

  // พอแล้วสำหรับเปิดหน้า — เดิมรอครบ 240 ภาพ (11 MB) เน็ตมือถือค้างหน้าโหลดนาน
  gsap.to(loader, {
    opacity: 0,
    duration: 0.7,
    ease: 'power2.in',
    onComplete: () => {
      loader.style.display = 'none';
      appReady = true;
    }
  });

  // Phase 2: load remaining in background
  await loadRest();
}

// ── LENIS ─────────────────────────────────────────────────
const lenis = new Lenis({
  duration: 1.2,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  smoothWheel: true,
});

lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);

// ── GSAP REGISTER ─────────────────────────────────────────
gsap.registerPlugin(ScrollTrigger);

// ── HERO WORD REVEAL ──────────────────────────────────────
function initHeroAnimation() {
  const words = heroSection.querySelectorAll('.hero-heading .word');
  const tagline = heroSection.querySelector('.hero-tagline');
  const note = heroSection.querySelector('.hero-note');
  const label = heroSection.querySelector('.section-label');
  const btns = heroSection.querySelectorAll('.hero-btn-primary, .hero-btn-ghost');
  const dockItems = heroSection.querySelectorAll('.hero-dock-item');
  const railItems = heroSection.querySelectorAll('.hero-rail-item, .hero-rail-scroll');
  const globeHud = heroSection.querySelector('.hero-globe-hud');

  gsap.set([label, words, tagline, note, btns], { opacity: 0, y: 28 });
  if (dockItems.length) gsap.set(dockItems, { opacity: 0, y: 18 });
  if (railItems.length) gsap.set(railItems, { opacity: 0, x: 14 });
  if (globeHud) gsap.set(globeHud, { opacity: 0, y: 10 });

  const tl = gsap.timeline({ delay: 0.12 });
  tl.to(label, { opacity: 1, y: 0, duration: 0.45, ease: 'power3.out' })
    .to(words, { opacity: 1, y: 0, stagger: 0.09, duration: 0.72, ease: 'power3.out' }, '-=0.28')
    .to(tagline, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' }, '-=0.45')
    .to(note, { opacity: 0.85, y: 0, duration: 0.45, ease: 'power2.out' }, '-=0.38')
    .to(btns, { opacity: 1, y: 0, stagger: 0.07, duration: 0.45, ease: 'power2.out' }, '-=0.34');
  if (dockItems.length) {
    tl.to(dockItems, { opacity: 1, y: 0, stagger: 0.055, duration: 0.48, ease: 'power3.out' }, '-=0.38');
  }
  if (railItems.length) {
    tl.to(railItems, { opacity: 1, x: 0, stagger: 0.04, duration: 0.42, ease: 'power2.out' }, '-=0.52');
  }
  if (globeHud) {
    tl.to(globeHud, { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out' }, '-=0.48');
  }
}

// ── HERO TRANSITION (circle-wipe reveal) ─────────────────
function initHeroTransition() {
  ScrollTrigger.create({
    trigger: scrollCont,
    start: 'top top',
    end: 'bottom bottom',
    scrub: true,
    onUpdate: (self) => {
      const p = self.progress;

      // Hero fades out as scroll begins
      const heroOpacity = Math.max(0, 1 - p / HERO_SCROLL);
      heroSection.style.opacity = heroOpacity;

      // Canvas reveals via circle wipe (0%→1% progress = 0→75% radius)
      const wipeP = Math.min(1, Math.max(0, (p - 0.005) / 0.07));
      const radius = wipeP * 80;
      canvasWrap.style.clipPath = `circle(${radius}% at 50% 50%)`;
    }
  });
}

// ── FRAME SCROLL BINDING ──────────────────────────────────
function initFrameScroll() {
  ScrollTrigger.create({
    trigger: scrollCont,
    start: 'top top',
    end: 'bottom bottom',
    scrub: true,
    onUpdate: (self) => {
      if (!canvasReady) return;
      const accelerated = Math.min(self.progress * FRAME_SPEED, 1);
      const index = Math.min(
        Math.floor(accelerated * FRAME_COUNT),
        FRAME_COUNT - 1
      );
      if (index !== currentFrame) {
        currentFrame = index;
        requestAnimationFrame(() => drawFrame(currentFrame));
      }
    }
  });
}

// ── DARK OVERLAY ──────────────────────────────────────────
function initDarkOverlay() {
  const fadeRange = 0.035;
  ScrollTrigger.create({
    trigger: scrollCont,
    start: 'top top',
    end: 'bottom bottom',
    scrub: true,
    onUpdate: (self) => {
      const p = self.progress;
      let op = 0;
      if (p >= DARK_ENTER - fadeRange && p <= DARK_ENTER) {
        op = (p - (DARK_ENTER - fadeRange)) / fadeRange;
      } else if (p > DARK_ENTER && p < DARK_LEAVE) {
        op = 0.91;
      } else if (p >= DARK_LEAVE && p <= DARK_LEAVE + fadeRange) {
        op = 0.91 * (1 - (p - DARK_LEAVE) / fadeRange);
      }
      overlay.style.opacity = op;
    }
  });
}

// ── MARQUEE ───────────────────────────────────────────────
function initMarquee() {
  if (!marqueeWrap || !marqueeText) return;

  gsap.to(marqueeText, {
    xPercent: -25,
    ease: 'none',
    scrollTrigger: {
      trigger: scrollCont,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
    }
  });

  const [showStart, showEnd] = MARQUEE_SHOW;
  const fade = 0.04;
  const MAX_OPACITY = 0.22; // จาง ๆ เป็นพื้นหลัง ไม่บังแผนผัง
  ScrollTrigger.create({
    trigger: scrollCont,
    start: 'top top',
    end: 'bottom bottom',
    scrub: true,
    onUpdate: (self) => {
      const p = self.progress;
      let op = 0;
      if (p >= showStart && p <= showStart + fade) {
        op = (p - showStart) / fade;
      } else if (p > showStart + fade && p < showEnd - fade) {
        op = 1;
      } else if (p >= showEnd - fade && p <= showEnd) {
        op = 1 - (p - (showEnd - fade)) / fade;
      }
      marqueeWrap.style.opacity = op * MAX_OPACITY;
    }
  });
}

// ── SECTION ANIMATIONS ────────────────────────────────────
function buildTimeline(type, children) {
  const tl = gsap.timeline({ paused: true });
  switch (type) {
    case 'fade-up':
      tl.from(children, { y: 50, opacity: 0, stagger: 0.12, duration: 0.9, ease: 'power3.out' });
      break;
    case 'slide-left':
      tl.from(children, { x: -80, opacity: 0, stagger: 0.14, duration: 0.9, ease: 'power3.out' });
      break;
    case 'slide-right':
      tl.from(children, { x: 80, opacity: 0, stagger: 0.14, duration: 0.9, ease: 'power3.out' });
      break;
    case 'scale-up':
      tl.from(children, { scale: 0.85, opacity: 0, stagger: 0.12, duration: 1.0, ease: 'power2.out' });
      break;
    case 'rotate-in':
      tl.from(children, { y: 40, opacity: 0, stagger: 0.1, duration: 0.9, ease: 'power3.out' });
      break;
    case 'stagger-up':
      tl.from(children, { y: 60, opacity: 0, stagger: 0.15, duration: 0.8, ease: 'power3.out' });
      break;
    case 'clip-reveal':
      tl.from(children, { clipPath: 'inset(100% 0 0 0)', opacity: 0, stagger: 0.15, duration: 1.2, ease: 'power4.inOut' });
      break;
    default:
      tl.from(children, { opacity: 0, stagger: 0.1, duration: 0.8 });
  }
  return tl;
}

function initSections() {
  // วางแต่ละช่วงให้อยู่กลางจอ "พอดี" ตอน progress ถึงกึ่งกลางของช่วงนั้น
  // (คิดจากความสูงของ scroll-container จริง ไม่ใช่ 100vh — ไม่งั้นจะเลื่อนพ้นจอก่อนโผล่)
  // และวางใหม่ทุกครั้งที่ ScrollTrigger คำนวณใหม่ คือตอนย่อ/ขยายหน้าต่างหรือหมุนจอ
  // เดิมวางครั้งเดียวตอนโหลด จอสูงเปลี่ยนแค่ 70px ข้อความก็หลุดไปอยู่ใต้จอ ไม่โผล่ให้เห็นอีก
  const placeSections = () => {
    const scrollable = scrollCont.offsetHeight - window.innerHeight;
    document.querySelectorAll('.scroll-section').forEach((section) => {
      const midPct = (parseFloat(section.dataset.enter) + parseFloat(section.dataset.leave)) / 200;
      section.style.top = (midPct * scrollable + window.innerHeight / 2) + 'px';
    });
  };
  placeSections();
  ScrollTrigger.addEventListener('refreshInit', placeSections);

  // มือถือใช้ระบบเดียวกับเดสก์ท็อปทุกอย่าง (absolute + GSAP timeline + persist)
  // ให้เนื้อหาเลื่อนขึ้นมาตามการเลื่อนจริง ไม่ใช่ "โผล่กลางจอ"

  document.querySelectorAll('.scroll-section').forEach((section) => {
    const enterPct = parseFloat(section.dataset.enter) / 100;
    const leavePct = parseFloat(section.dataset.leave) / 100;
    const persist  = section.dataset.persist === 'true';
    const animType = section.dataset.animation || 'fade-up';

    section.style.transform = 'translateY(-50%)';

    const children = section.querySelectorAll(
      '.section-label, .section-heading, .section-body, .section-note, .cta-heading, .cta-sub, .cta-button, .cta-button-ghost, .stat, .dash-link, .cascade-panel'
    );
    const tl = buildTimeline(animType, children);

    let played = false;

    ScrollTrigger.create({
      trigger: scrollCont,
      start: 'top top',
      end: 'bottom bottom',
      scrub: false,
      onUpdate: (self) => {
        const p = self.progress;
        const inRange = p >= enterPct && (persist ? true : p <= leavePct);

        if (inRange) {
          section.classList.add('is-visible');
          if (tl && !played) {
            played = true;
            tl.play(0);
          }
        } else {
          if (!persist) {
            section.classList.remove('is-visible');
            if (tl && played) {
              played = false;
              tl.pause(0);
            }
          }
        }
      }
    });
  });
}

// ── COUNTER ANIMATIONS ────────────────────────────────────
function initCounters() {
  document.querySelectorAll('.stat-number').forEach((el) => {
    const target   = parseFloat(el.dataset.value);
    const decimals = parseInt(el.dataset.decimals || '0');
    const suffix   = el.nextElementSibling;

    ScrollTrigger.create({
      trigger: el.closest('.scroll-section'),
      start: 'top 80%',
      onEnter: () => {
        gsap.fromTo(el,
          { textContent: 0 },
          {
            textContent: target,
            duration: 2.2,
            ease: 'power1.out',
            snap: { textContent: decimals === 0 ? 1 : Math.pow(10, -decimals) },
            onUpdate() {
              const v = parseFloat(this.targets()[0].textContent);
              el.textContent = decimals > 0 ? v.toFixed(decimals) : Math.round(v);
            }
          }
        );
      },
      once: false,
    });
  });
}

// ── STRUCTURE BUTTON ──────────────────────────────────────
function initStructureButton() {
  const btnOverlay = document.getElementById('structure-btn-overlay');
  if (!btnOverlay) return;

  const ANIM_DONE_PROGRESS = 1 / FRAME_SPEED; // 0.5

  ScrollTrigger.create({
    trigger: scrollCont,
    start: 'top top',
    end: 'bottom bottom',
    scrub: false,
    onUpdate: (self) => {
      btnOverlay.classList.toggle('is-visible', self.progress >= ANIM_DONE_PROGRESS);
    },
    onLeaveBack: () => btnOverlay.classList.remove('is-visible'),
    // ซ่อนปุ่มเมื่อเลื่อนพ้น scroll-container เข้าสู่ส่วนข่าว
    onLeave: () => btnOverlay.classList.remove('is-visible'),
    onEnterBack: (self) => btnOverlay.classList.toggle('is-visible', self.progress >= ANIM_DONE_PROGRESS),
  });
}

// ── NAV SCROLL & ACTIVE STATE ─────────────────────────────
function initNavScroll() {
  const NAV_TARGETS = {
    home:            0,
    infrastructure:  0.13,
    representatives: 0.35,
    statistics:      0.46,
    cabinet:         0.58,
    about:           0.95,
  };

  const tabs = document.querySelectorAll('.nav-tab');

  function setActiveTab(target) {
    tabs.forEach(tab => tab.classList.toggle('active', tab.dataset.target === target));
  }

  function progressToKey(p) {
    const keys = Object.keys(NAV_TARGETS);
    let active = 'home';
    for (let i = 0; i < keys.length; i++) {
      if (p >= NAV_TARGETS[keys[i]]) active = keys[i];
    }
    return active;
  }

  tabs.forEach(tab => {
    tab.addEventListener('click', e => {
      // แท็บที่ลิงก์ไปหน้าจริง (href ไม่ใช่ "#") ปล่อยให้เบราว์เซอร์นำทางไปหน้านั้นตามปกติ
      const href = tab.getAttribute('href');
      if (href && href !== '#') return;
      // แท็บที่เหลือ (หน้าแรก / คณะรัฐมนตรี / เกี่ยวกับเรา) เลื่อนภายในหน้าเหมือนเดิม
      e.preventDefault();
      const target = tab.dataset.target;
      if (target === 'home') {
        lenis.scrollTo(0, { duration: 1.5 });
        return;
      }
      const p = NAV_TARGETS[target];
      if (p === undefined) return;
      const scrollable = scrollCont.offsetHeight - window.innerHeight;
      lenis.scrollTo(scrollCont.offsetTop + p * scrollable, { duration: 1.5 });
    });
  });

  // ปุ่ม "สำรวจเลย" บน hero → เริ่มเลื่อนสำรวจเนื้อหา (ไปยัง section แรก: โครงสร้างพื้นฐาน)
  const exploreBtn = document.querySelector('.hero-btn-primary');
  if (exploreBtn) {
    exploreBtn.addEventListener('click', e => {
      e.preventDefault();
      // เลื่อนไปยัง "กึ่งกลาง" ของ section แรก เพื่อให้เนื้อหาโผล่ชัด (ไม่ใช่จุดเริ่มเข้าเฟรม)
      const first = scrollCont.querySelector('.scroll-section');
      const p = first
        ? (parseFloat(first.dataset.enter) + parseFloat(first.dataset.leave)) / 200
        : NAV_TARGETS.infrastructure;
      const scrollable = scrollCont.offsetHeight - window.innerHeight;
      lenis.scrollTo(scrollCont.offsetTop + p * scrollable, { duration: 1.6 });
    });
  }

  // แถบสารบัญด้านขวาของ Hero (Chapter Index Rail) → เลื่อนไปยังกึ่งกลางของแต่ละช่วงอย่างนุ่มนวล
  const RAIL_MIDPOINTS = {
    home:            0,
    infrastructure:  0.18,
    representatives: 0.40,
    statistics:      0.515,
    cabinet:         0.625,
  };
  const railBtns = document.querySelectorAll('.hero-rail-item[data-rail-target]');
  railBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.railTarget;
      if (key === 'home') {
        lenis.scrollTo(0, { duration: 1.4 });
        return;
      }
      const p = RAIL_MIDPOINTS[key];
      if (p === undefined) return;
      const scrollable = scrollCont.offsetHeight - window.innerHeight;
      lenis.scrollTo(scrollCont.offsetTop + p * scrollable, { duration: 1.5 });
    });
  });

  // ปิดการไฮไลต์แท็บตามการเลื่อน — ไม่ให้สี/เส้นใต้ "วิ่งตาม" scroll
}

// ── INFINITE LOGO SLIDER ────────────────────────────────
function initInfiniteSlider() {
  const track = document.getElementById('infinite-track');
  if (!track) return;
  
  // Infinite slider is animated via CSS keyframe (infiniteSlide)
  // No JS needed beyond initialization
}

// ── NEWS FEED (ข่าวรัฐ/การเมือง — ดึงสดจาก RSS แบบไม่ใช้ key) ──
// ใช้ rss2json (keyless) เป็น CORS proxy + แปลง RSS เป็น JSON ให้เลย
// ใช้เฉพาะสำนักข่าวที่เปิด RSS สาธารณะให้นำไปแสดงได้
// (ปฏิบัติตามเงื่อนไข: แสดงเครดิตที่มา + ลิงก์กลับบทความต้นทาง + ไม่ดึงเนื้อหาเต็ม)
const NEWS_FEEDS = [
  { url: 'https://rssfeeds.sanook.com/rss/feeds/sanook/news.politic.xml', source: 'Sanook' },
  { url: 'https://workpointtoday.com/category/news/feed/',                source: 'workpointTODAY' },
];
const NEWS_COUNT = 6;

function thaiDate(str) {
  const d = new Date((str || '').replace(' ', 'T'));
  if (isNaN(d)) return str || '';
  const months = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน',
                  'กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

function stripHtml(html) {
  const tmp = document.createElement('div');
  tmp.innerHTML = html || '';
  return (tmp.textContent || '').replace(/\s+/g, ' ').trim();
}

async function fetchFeed(rssUrl) {
  const api = 'https://api.rss2json.com/v1/api.json?rss_url=' + encodeURIComponent(rssUrl);
  const res = await fetch(api);
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const data = await res.json();
  if (data.status !== 'ok' || !Array.isArray(data.items)) throw new Error('feed error');
  return data.items;
}

function renderNews(items) {
  const grid = document.getElementById('news-grid');
  if (!grid) return;
  const html = items.slice(0, NEWS_COUNT).map((it) => {
    const title = stripHtml(it.title);
    const desc  = stripHtml(it.description).slice(0, 120);
    const date  = thaiDate(it.pubDate);
    const link  = it.link || '#';
    const source = it._source || '';
    const thumb = it.thumbnail || (it.enclosure && it.enclosure.link) || '';
    const img = thumb
      ? `<div class="news-card-thumb" style="background-image:url('${thumb}')"></div>`
      : '';
    return `<a class="news-card" href="${link}" target="_blank" rel="noopener">
      ${img}
      <div class="news-meta">
        ${source ? `<span class="news-source">${source}</span>` : ''}
        <span class="news-date">${date}</span>
      </div>
      <h3 class="news-card-title">${title}</h3>
      <p class="news-card-text">${desc}${desc.length >= 120 ? '…' : ''}</p>
    </a>`;
  }).join('');
  if (html) grid.innerHTML = html;
}

async function initNews() {
  const grid = document.getElementById('news-grid');
  if (!grid) return;

  // ดึงทุกแหล่งพร้อมกัน แล้วติดป้ายที่มา (_source) ให้แต่ละข่าว
  const results = await Promise.allSettled(
    NEWS_FEEDS.map(async (feed) => {
      const items = await fetchFeed(feed.url);
      return items.map((it) => ({ ...it, _source: feed.source }));
    })
  );

  const lists = [];
  results.forEach((r, i) => {
    if (r.status === 'fulfilled' && r.value.length) lists.push(r.value);
    else console.warn('[news] feed failed:', NEWS_FEEDS[i].source, r.reason && r.reason.message);
  });

  if (!lists.length) {
    // ถ้าทุกฟีดล้มเหลว แสดงข้อความแทน placeholder "กำลังโหลด"
    grid.innerHTML = `<article class="news-card">
      <span class="news-date">ออฟไลน์</span>
      <h3 class="news-card-title">โหลดข่าวไม่สำเร็จ</h3>
      <p class="news-card-text">ไม่สามารถเชื่อมต่อแหล่งข่าวได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง</p>
    </article>`;
    return;
  }

  // สลับข่าวจากแต่ละแหล่งแบบ round-robin ให้ทุกแหล่งได้แสดงสลับกัน
  const merged = [];
  const maxLen = Math.max(...lists.map((l) => l.length));
  for (let i = 0; i < maxLen; i++) {
    for (const list of lists) if (list[i]) merged.push(list[i]);
  }
  renderNews(merged);
}

// ── STATS CASCADE ACCORDION ───────────────────────────────
function initStatsCascade() {
  const hub = document.getElementById('stats-cascade');
  if (!hub) return;
  const panels = Array.from(hub.querySelectorAll('.cascade-panel'));
  if (!panels.length) return;
  function activate(target) {
    panels.forEach((p) => {
      const active = p === target;
      p.classList.toggle('is-active', active);
      const trig = p.querySelector('.cascade-trigger');
      if (trig) trig.setAttribute('aria-expanded', active ? 'true' : 'false');
    });
  }
  let hoverTimer = null;
  const desktopHover = window.matchMedia('(hover: hover) and (min-width: 960px)');
  panels.forEach((panel) => {
    const trig = panel.querySelector('.cascade-trigger');
    if (trig) trig.addEventListener('click', () => activate(panel));
    panel.addEventListener('click', (e) => {
      if (e.target.closest('a')) return;
      if (!panel.classList.contains('is-active')) activate(panel);
    });
    panel.addEventListener('mouseenter', () => {
      if (!desktopHover.matches || panel.classList.contains('is-active')) return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => activate(panel), 110);
    });
    panel.addEventListener('mouseleave', () => clearTimeout(hoverTimer));
    panel.addEventListener('focusin', () => {
      if (!panel.classList.contains('is-active')) activate(panel);
    });
  });
}

// ── ORBIT FOOTER (Back to Top) ────────────────────────────
function initOrbitFooter() {
  document.querySelectorAll('#orbit-top-btn, #orbit-brand-top').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      lenis.scrollTo(0, { duration: 1.6 });
    });
  });
}

// ── BOOT ──────────────────────────────────────────────────
function init() {
  initHeroAnimation();
  initHeroTransition();
  initFrameScroll();
  initDarkOverlay();
  initMarquee();
  initSections();
  initCounters();
  initInfiniteSlider();
  initStructureButton();
  initNavScroll();
  initStatsCascade();
  initOrbitFooter();
  initNews();
}

// Start preloading, then init GSAP after loader hides
preloadFrames().then(() => {
  // GSAP inits after first frames are painted; preloadFrames resolves after all done
});

// Init GSAP scroll system immediately (sections/marquee respond to scroll from start)
init();
