// One function, once per frame: decide where the camera is, where the worlds are,
// how they are lit, and move the instrument overlay to match.
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import * as THREE from 'three';
import { rig } from '../lib/rig.js';
import { relayout } from '../lib/story.js';
import { useStore } from '../lib/store.js';
import { WORLDS, ORDER, LINEUP, CLOCK } from '../lib/data.js';
import { DEG, clamp, lerp, smooth, faceQuat, sunVector, vecToLonLat, wrap180 } from '../lib/geo.js';
import { makePose, blendPose, orbitPose, lookQuat, flightPose, focal, AUBADE_FLYBY } from './poses.js';
import { lineRes } from './lines.js';
import { updateOverlay } from '../hud/overlay.js';

const V = () => new THREE.Vector3();
const Q = () => new THREE.Quaternion();
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));

const cur = makePose(), hero = makePose(), mission = makePose(), craft = makePose(), dest = makePose(), belt = makePose(), deep = makePose();
const craftBase = makePose();
const t0 = V(), t1 = V(), t2 = V(), t3 = V(), camInv = Q(), qa = Q(), qb = Q(), qc = Q();
const mat4 = new THREE.Matrix4();
const sceneSun = V(), sunHero = V(), sunNext = V(), sunBefore = V();
const lit = { world: null, k: 1 }; // hand-over of the light when the visitor changes worlds
const tilt = new THREE.Euler();

// ───────────────────────── fixed directions of the set
const RADIAL = new THREE.Vector3(0, 0.70, 0.714).normalize();
const ALONG = new THREE.Vector3(0, 0.714, -0.70).normalize();
const SIDE = V().crossVectors(ALONG, RADIAL).normalize(); // points right
const radial = V(), along = V();

const CRAFT_RADIAL = new THREE.Vector3(-0.46, 0.62, 0.63).normalize();
const CRAFT_ALONG = V().crossVectors(CRAFT_RADIAL, new THREE.Vector3(0.75, 0.25, 0.3)).normalize();

/**
 * Per ship part: how the camera leans towards it. yaw/pitch in degrees, dist in ship lengths, x in metres.
 * `reach` is how far the ship then stretches to the left of that point on a wide screen, in window heights.
 */
const FRAMING = [
  { yaw: 34, pitch: 9, dist: 0.98, x: -34, reach: 0.28 },   // drive
  { yaw: 20, pitch: -14, dist: 1.05, x: -24, reach: 0.36 }, // radiators
  { yaw: -4, pitch: 14, dist: 0.95, x: -2, reach: 0.62 },   // tanks
  { yaw: -26, pitch: 4, dist: 1.32, x: 14, reach: 0.48 },   // habitat ring
  { yaw: -40, pitch: -10, dist: 0.98, x: 28, reach: 0.74 }, // antenna
];
const SHIP_SCALE = 0.01;

export function resetWorlds() {
  for (const id of ORDER) {
    const w = WORLDS[id], s = rig.worlds[id];
    s.lon = w.lon; s.view = w.lon; s.lat = w.lat; s.bearing = w.sunBearing; s.phase = w.phase;
  }
}

/** Turns a world under the camera. Paths turn with it because this is a change of viewpoint, not of time. */
export function turnWorld(s, dLon, dLat) {
  s.lon = wrap180(s.lon + dLon);
  s.view = wrap180(s.view + dLon);
  s.lat = clamp(s.lat + dLat, -84, 84);
}

// ───────────────────────── poses

function poseHero(out) {
  const L = rig.hero;
  const inspect = smooth((rig.zoom - 1.12) / 0.9);
  const cx = lerp(L.cx, rig.w * 0.5, inspect * (L.stacked ? 1 : 0.92 * (1 - rig.dossier)));
  let cy = lerp(L.cy, rig.h * (L.stacked ? 0.44 : 0.5), inspect);
  if (L.stacked) cy -= rig.scrollY; // on a phone the headline sits under the planet, so they leave together
  out.fov = 28;
  const f = focal(out.fov, rig.h);
  const arrive = 1 - Math.pow(1 - rig.intro, 3);
  const rpx = L.r * rig.zoom * lerp(0.86, 1, arrive);
  const d = Math.sqrt(1 + (f / rpx) * (f / rpx));
  const a = rig.px * 1.5 * DEG, b = rig.py * -1.0 * DEG;
  out.p.set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)).multiplyScalar(d);
  lookQuat(out.p, t0.set(0, 0, 0), Y, out.q);
  out.cx = cx / rig.w;
  out.cy = cy / rig.h;
  out.range = d;
  out.rpx = rpx;
  return out;
}

function poseMission(out) {
  const turn = lerp(-7, 11, rig.sunrise) * DEG;
  radial.copy(RADIAL).applyAxisAngle(SIDE, -turn);
  along.copy(ALONG).applyAxisAngle(SIDE, -turn);
  orbitPose(out, radial, along, 1.46, rig.hero.stacked ? 35 : 38.5, -7 + rig.px * 0.5);
  out.fov = rig.hero.stacked ? 52 : 40;
  out.cx = 0.5; out.cy = rig.hero.stacked ? 0.52 : 0.5;
  return out;
}

function poseCraft(out) {
  orbitPose(craftBase, CRAFT_RADIAL, CRAFT_ALONG, 2.05, rig.hero.stacked ? 18 : 49, 0); // on a phone the planet would be behind the text
  // the ship hangs at a fixed spot in front of this pose; the camera moves around it
  const ship = rig.obj.ship?.group;
  const i = clamp(rig.part, 0, FRAMING.length - 1), i0 = Math.floor(i), i1 = Math.min(i0 + 1, FRAMING.length - 1), k = i - i0;
  const F = (key) => lerp(FRAMING[i0][key], FRAMING[i1][key], k);
  const stacked = rig.hero.stacked;
  t0.set(0, 0, -1.9).applyQuaternion(craftBase.q).add(craftBase.p); // ship centre
  qa.setFromEuler(tilt.set(-0.10, 0.36, 0.10, 'XYZ')); // nose towards the right and slightly towards us
  qb.copy(craftBase.q).multiply(qa);

  let fit; // where there is little room for it, the ship is drawn smaller
  if (stacked) { // it goes between the nav and the text, which starts at 48 % of the window's height
    const room = 0.48 - (60 + rig.banner) / rig.h;
    fit = Math.min(1, room / 0.375);
    out.cx = 0.5; out.cy = 0.48 - room / 2;
  } else { // it goes to the right of the text
    const edge = rig.hero.column + 28, reach = F('reach') * rig.h;
    fit = Math.min(1, (0.8 * rig.w - edge) / reach);
    out.cx = clamp((edge + reach * fit) / rig.w, 0.69, 0.8); out.cy = 0.5;
  }
  const scale = SHIP_SCALE * fit;
  if (ship) { ship.position.copy(t0); ship.quaternion.copy(qb); ship.scale.setScalar(scale); }

  const yaw = (F('yaw') + rig.px * 3.5) * DEG, pitch = (F('pitch') - rig.py * 2.5) * DEG;
  qc.setFromEuler(tilt.set(-pitch, yaw, 0, 'YXZ'));
  const dist = stacked ? lerp(F('dist'), 1.2, 0.5) * 2.15 : F('dist') * 1.55;
  t1.set(F('x') * scale, 0, 0).applyQuaternion(qb).multiplyScalar(stacked ? 1 : 0.8).add(t0); // focus point
  t2.set(0, 0, dist).applyQuaternion(qc).applyQuaternion(craftBase.q);
  out.p.copy(t1).add(t2);
  out.q.copy(craftBase.q).multiply(qc);
  out.fov = 34;
  return out;
}

function poseDest(out) {
  out.p.set(0, 0, 24);
  out.q.identity();
  out.fov = 24;
  out.cx = 0.5; out.cy = 0.5;
  return out;
}

const HOME = new THREE.Vector3(0.055, 0.012, 1); // where the Sun lies, looking back from Aubade

function poseDeep(out) {
  out.p.set(AUBADE_FLYBY.x - 3.1, AUBADE_FLYBY.y + 1.05, AUBADE_FLYBY.z - 5.4);
  qa.setFromAxisAngle(Y, Math.PI);
  out.q.copy(qa);
  out.fov = 44;
  const f = focal(out.fov, rig.h), { left, top } = rig.join ?? { left: rig.w, top: 150 };
  if (rig.hero.stacked) {
    // half-way between the nav and the heading; the form needs the room, so home scrolls away with the page
    out.cx = 0.5;
    out.cy = ((60 + rig.banner + top) / 2 + HOME.y * f - rig.past) / rig.h;
  } else {
    // home and its label, 150 px together, stay clear of the text on their right
    out.cx = Math.min(0.36, (left - 24 - 150 + HOME.x * f) / rig.w);
    out.cy = 0.30;
  }
  return out;
}

// ───────────────────────── screen ↔ world

function toWorld(sx, sy, depth, pose, out) {
  const f = focal(pose.fov, rig.h);
  return out.set(((sx - pose.cx * rig.w) / f) * depth, (-(sy - pose.cy * rig.h) / f) * depth, -depth)
    .applyQuaternion(pose.q).add(pose.p);
}

export function project(world, pose, out) {
  camInv.copy(pose.q).invert();
  t3.copy(world).sub(pose.p).applyQuaternion(camInv);
  const f = focal(pose.fov, rig.h);
  out.depth = -t3.z;
  out.x = pose.cx * rig.w + (t3.x / -t3.z) * f;
  out.y = pose.cy * rig.h - (t3.y / -t3.z) * f;
  return out;
}

const spot = { x: 0, y: 0, depth: 0 };

/** Where each destination stands in the size comparison, in world units. */
function lineupSlot(id, out) {
  const cols = rig.columns, i = LINEUP.indexOf(id);
  const f = focal(24, rig.h);
  let sx, sy, px;
  if (cols) { sx = cols.x[i]; sy = cols.y - rig.scrollY; px = cols.px; }
  else { sx = rig.w * (0.2 + 0.3 * i); sy = rig.h * 0.32; px = rig.h * 0.13; }
  poseDest(dest);
  return toWorld(sx, sy, f / px, dest, out);
}

// ───────────────────────── frame

const pick = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const aim = { lon: 0, lat: 0, on: 0, dir: V() };
const hitBall = new THREE.Sphere(V(), 1);
let ticks = 0;

export function Director() {
  const { gl, size } = useThree();

  useEffect(() => {
    lineRes.value.set(size.width, size.height);
    relayout(size.width, size.height);
  }, [size.width, size.height]);

  useFrame((state, delta) => {
    if (!rig.hero) return;
    const dt = Math.min(delta, 0.05);
    const s = useStore.getState();
    const { camera } = state;
    const still = rig.reduced;
    rig.t = (rig.t ?? 0) + dt;
    rig.dt = dt;
    rig.scrollY = window.scrollY;

    rig.atmosphere = damp(rig.atmosphere, s.show.atmosphere ? 1 : 0, 6, dt);
    rig.orbits = damp(rig.orbits, s.show.orbits ? 1 : 0, 6, dt);
    rig.data = damp(rig.data, s.show.data ? 1 : 0, 8, dt);
    rig.zoom = damp(rig.zoom, rig.zoomTo, 7, dt);
    rig.dossier = damp(rig.dossier, s.site ? 1 : 0, 6, dt);
    rig.px = damp(rig.px, still ? 0 : rig.pxTo, 3, dt);
    rig.py = damp(rig.py, still ? 0 : rig.pyTo, 3, dt);
    const zoomed = rig.zoomTo > 1.13;
    if (zoomed !== s.zoomed) s.set({ zoomed });

    const heroW = 1 - smooth(rig.mission * 1.6);

    // ── worlds turn, drift and settle
    for (const id of ORDER) {
      const w = rig.worlds[id], d = WORLDS[id];
      if (w.turnTo) {
        const dl = wrap180(w.turnTo.lon - w.lon), dp = w.turnTo.lat - w.lat;
        const k = 1 - Math.exp(-(still ? 30 : 3.6) * dt);
        turnWorld(w, dl * k, dp * k);
        w.vLon = w.vLat = 0;
        if (Math.abs(dl) + Math.abs(dp) < 0.05 && !s.site) w.turnTo = null;
      } else if (!(rig.dragging && id === s.world)) {
        turnWorld(w, w.vLon * dt, w.vLat * dt);
        const f = Math.exp(-2.6 * dt);
        w.vLon *= f; w.vLat *= f;
        if (s.show.spin && !d.locked && !still && !rig.hover) w.lon = wrap180(w.lon - (360 / (d.dayHours * 3600)) * CLOCK * dt);
      }
    }

    // ── camera
    poseHero(hero);
    cur.p.copy(hero.p); cur.q.copy(hero.q); cur.fov = hero.fov; cur.cx = hero.cx; cur.cy = hero.cy;
    if (rig.mission > 0) blendPose(cur, poseMission(mission), rig.mission, true);
    if (rig.craft > 0) blendPose(cur, poseCraft(craft), rig.craft, true);
    if (rig.dest > 0) blendPose(cur, poseDest(dest), rig.dest);
    if (rig.belt > 0) {
      flightPose(belt, rig.flight, rig.hero.stacked);
      if (rig.belt < 1) {
        // slip through the gap between the first two worlds
        lineupSlot('earth', t0); lineupSlot('mars', t1);
        const gap = lerp(t0.x, t1.x, 0.62), k = smooth(rig.belt);
        cur.p.lerp(belt.p, k * k * (3 - 2 * k));
        const near = Math.exp(-Math.pow((cur.p.z - t0.z) / 9, 2));
        cur.p.x += (gap - cur.p.x) * near;
        cur.p.y += (t0.y - cur.p.y) * near * 0.8;
        cur.q.slerp(belt.q, k); cur.fov = lerp(cur.fov, belt.fov, k);
        cur.cx = lerp(cur.cx, belt.cx, k); cur.cy = lerp(cur.cy, belt.cy, k);
      } else { cur.p.copy(belt.p); cur.q.copy(belt.q); cur.fov = belt.fov; cur.cx = belt.cx; cur.cy = belt.cy; }
      if (!still) {
        qa.setFromEuler(tilt.set(rig.py * -0.035 * rig.belt, rig.px * -0.05 * rig.belt, 0, 'XYZ'));
        cur.q.multiply(qa);
      }
    }
    if (rig.deep > 0) {
      // swing round to the right, away from the planet, and look back
      const k = smooth(rig.deep);
      poseDeep(deep);
      cur.p.lerp(deep.p, k);
      qa.setFromAxisAngle(Y, Math.PI * smooth(k));
      cur.q.slerp(qb.identity(), Math.min(1, k * 3)).premultiply(qa);
      cur.fov = lerp(cur.fov, deep.fov, k);
      cur.cx = lerp(cur.cx, deep.cx, k); cur.cy = lerp(cur.cy, deep.cy, k);
      if (!still) { qa.setFromEuler(tilt.set(rig.py * -0.01, rig.px * -0.016, 0, 'XYZ')); cur.q.multiply(qa); }
    }

    camera.position.copy(cur.p);
    camera.quaternion.copy(cur.q);
    camera.fov = cur.fov;
    camera.aspect = rig.w / rig.h;
    camera.near = 0.02; camera.far = 600;
    camera.setViewOffset(rig.w, rig.h, rig.w * (0.5 - cur.cx), rig.h * (0.5 - cur.cy), rig.w, rig.h);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    // ── light: each stage has its own sun, eased from one to the next
    const chosen = rig.worlds[s.world], locked = WORLDS[s.world].locked;
    faceQuat(chosen.lon, chosen.lat, qa);
    if (locked) sunHero.copy(X).applyQuaternion(qa);
    else sunVector(chosen.bearing, lerp(168, chosen.phase, rig.intro), sunHero);
    if (lit.world !== s.world) { sunBefore.copy(sceneSun); lit.k = lit.world ? 0 : 1; lit.world = s.world; }
    if (lit.k < 1) { lit.k = Math.min(1, lit.k + dt / (still ? 0.01 : 1.5)); sunHero.lerpVectors(sunBefore, sunHero, smooth(lit.k)).normalize(); }
    sceneSun.copy(sunHero);
    const towards = (v, k) => { if (k > 0) sceneSun.lerp(v, smooth(k)).normalize(); };
    // sunrise: just under the horizon at first, then clear of it
    {
      const down = lerp(47.6, 41.6, smooth(rig.sunrise * 1.25)) * DEG;
      sunNext.copy(ALONG).applyAxisAngle(SIDE, -2 * DEG).multiplyScalar(Math.cos(down)).addScaledVector(RADIAL, -Math.sin(down));
      sunNext.applyAxisAngle(RADIAL, (rig.hero.stacked ? -5 : -25) * DEG);
      towards(sunNext, rig.mission);
    }
    towards(t0.set(-0.62, 0.62, 0.46).normalize(), rig.craft);
    towards(sunVector(300, 62, t0), rig.dest);
    towards(t0.set(-0.55, 0.50, 0.55).normalize(), rig.belt);

    // ── place the worlds
    const flying = rig.flight > 0.55 || rig.deep > 0;
    const nearing = Math.max(Math.pow(clamp((rig.flight - 0.875) / 0.125, 0, 1), 2.2), rig.deep > 0 ? 1 : 0);
    for (const id of ORDER) {
      const o = rig.obj[id];
      if (!o) continue;
      const w = rig.worlds[id], d = WORLDS[id], g = o.group;
      let show = false, scale = 1;
      faceQuat(w.lon, w.lat, qa);

      if (rig.dest <= 0) {
        const chosenOne = w.stage >= 0.999;
        if (chosenOne) { g.position.set(0, 0, 0); show = s.world === id || w.stage > 0; }
        else if (rig.mission < 0.98) {
          // sitting inside its O in the headline, or on its way in or out of it
          const slot = rig.hero.slots[ORDER.indexOf(id)];
          const f = focal(cur.fov, rig.h);
          const title = (1 - rig.dossier) * (1 - smooth((rig.zoom - 1.02) / 0.3)) * smooth((rig.intro - 0.35) / 0.5);
          const rpx = Math.max(rig.hero.slotR * 0.70 * lerp(title, 1, smooth(w.stage * 2)), 0.01);
          const k = w.stage;
          project(t0.set(0, 0, 0), cur, spot);
          const near = f / spot.depth;
          const size = lerp(rpx, near, k);
          const arriving = s.world === id ? 1 : 0;
          w.arriving = damp(w.arriving ?? arriving, arriving, 7, dt);
          const mid = Math.sin(k * Math.PI), bow = mid * rig.h * 0.10 * (1 - 2 * w.arriving);
          scale = 1 + mid * 1.2 * (1 - w.arriving); // further away by the same factor: same size, but behind the one coming in
          toWorld(lerp(slot.x, spot.x, k), lerp(slot.y - rig.scrollY, spot.y, k) + bow, (f / size) * scale, cur, g.position);
          show = rpx > 0.4 && slot.y - rig.scrollY > -80;
        }
      } else if (!flying) {
        const inn = smooth((rig.dest - 0.42) / 0.58);
        lineupSlot(id, t0);
        if (s.world === id) {
          g.position.set(0, 0, 0).lerp(t0, smooth(rig.dest));
          scale = lerp(1, d.rel, smooth(rig.dest));
          show = true;
        } else {
          const i = LINEUP.indexOf(id);
          const off = [[-16, 0], [0, -11], [16, 0]][i];
          g.position.set(t0.x + off[0] * (1 - inn), t0.y + off[1] * (1 - inn), t0.z);
          scale = d.rel;
          show = inn > 0;
        }
      } else if (id === 'aubade') {
        // far away and small look the same from here, so scale does the work of distance
        g.position.copy(AUBADE_FLYBY);
        scale = 1.75 * nearing;
        show = nearing > 0.004;
        faceQuat(28, 12, qa);
        qb.setFromAxisAngle(Y, Math.PI * 0.62);
        qa.premultiply(qb);
      }

      g.visible = show;
      if (!show) continue;
      g.scale.setScalar(scale);
      o.setTiny((focal(cur.fov, rig.h) * scale) / t3.copy(g.position).sub(cur.p).length() < 90);
      const u = o.uniforms;
      if (id !== s.world) u.uAim.value.w = 0;

      if (d.locked) {
        // its star never moves over the ground, so once the set has its own sun, turn the whole world to match
        const k = flying ? 0 : Math.max(smooth(rig.mission), smooth(rig.dest));
        u.uSun.value.copy(X).applyQuaternion(qa);
        if (k > 0) {
          qb.setFromUnitVectors(u.uSun.value, sceneSun);
          qa.premultiply(qc.identity().slerp(qb, k));
          u.uSun.value.copy(X).applyQuaternion(qa);
        }
      } else u.uSun.value.copy(sceneSun);

      w.quat = (w.quat ?? Q()).copy(qa);
      u.uToBody.value.setFromMatrix4(mat4.makeRotationFromQuaternion(qb.copy(qa).invert()));
      u.uCam.value.copy(cur.p).sub(g.position).divideScalar(scale);
      u.uAir.value = lerp(rig.atmosphere, 1, smooth(rig.mission));
      u.uTime.value = still ? 0 : rig.t;
      u.uCloud.value = still ? 0 : rig.t * (d.locked ? 0 : 0.00016);
      u.uGrid.value = id === s.world ? rig.data * heroW * w.stage : 0;

      // paths ride along with their world
      const paths = rig.obj[`${id}Paths`];
      if (paths) {
        const on = rig.orbits * heroW * smooth((w.stage - 0.6) / 0.4) * smooth((rig.intro - 0.4) / 0.6);
        paths.group.visible = on > 0.01;
        if (paths.group.visible) {
          paths.group.position.copy(g.position);
          paths.group.scale.setScalar(scale);
          faceQuat(w.view, w.lat, paths.group.quaternion);
          const dots = paths.dots.attributes.position;
          paths.items.forEach((it, i) => {
            const raw = it.phase + (still ? 0 : rig.t / it.period);
            const head = it.loop ? raw % 1 : (raw % 1) * 1.5 - 0.1;
            it.material.uniforms.uHead.value = head;
            it.material.uniforms.uShow.value = on;
            const at = clamp(head, 0, 1) * (it.points.length - 1), a = Math.floor(at);
            t0.copy(it.points[a]).lerp(it.points[Math.min(a + 1, it.points.length - 1)], at - a);
            if (!it.loop && (head > 1 || head < 0)) t0.set(0, 0, 0);
            dots.setXYZ(i, t0.x, t0.y, t0.z);
          });
          dots.needsUpdate = true;
          paths.dotMat.uniforms.uShow.value = on;
          paths.dotMat.uniforms.uPx.value = gl.getPixelRatio();
        }
      }
    }
    for (const id of ORDER) if (!rig.obj[id]?.group.visible && rig.obj[`${id}Paths`]) rig.obj[`${id}Paths`].group.visible = false;

    // ── crosshair: under the pointer, or on the centre of the disc
    const chosenObj = rig.obj[s.world];
    if (chosenObj && chosen.quat) {
      let on = 0;
      if (rig.hover && heroW > 0.5) {
        ndc.set((rig.hover.x / rig.w) * 2 - 1, -(rig.hover.y / rig.h) * 2 + 1);
        pick.setFromCamera(ndc, camera);
        hitBall.center.copy(chosenObj.group.position);
        if (pick.ray.intersectSphere(hitBall, t0)) { aim.dir.copy(t0).sub(hitBall.center); on = 1; }
      }
      if (!on) aim.dir.copy(cur.p).sub(chosenObj.group.position).normalize();
      aim.dir.applyQuaternion(qb.copy(chosen.quat).invert());
      Object.assign(aim, vecToLonLat(aim.dir));
      aim.on = damp(aim.on, on, 10, dt);
      const u = chosenObj.uniforms;
      u.uAim.value.set(aim.dir.x, aim.dir.y, aim.dir.z, rig.data * heroW * smooth(chosen.stage) * lerp(0.42, 1, aim.on) * smooth((rig.intro - 0.6) / 0.4));
      u.uAimLL.value.set(aim.lon, aim.lat);
    }

    // ── ship
    const ship = rig.obj.ship?.group;
    const shipOn = rig.craft > 0.02 && rig.dest < 0.75;
    if (ship) {
      ship.visible = shipOn;
      if (shipOn) {
        if (rig.obj.shipRing && !still) rig.obj.shipRing.rotation.x = rig.t * 0.3665; // 3.5 rpm, in real time
        gl.shadowMap.needsUpdate = ++ticks % 3 === 0; // the ring turns slowly: a third of the frames is plenty
      }
    }

    // ── belt and route
    const beltOn = rig.belt > 0.05 && rig.deep < 0.02; // by then the rocks are behind us, and home should be a single light
    if (rig.obj.belt) {
      rig.obj.belt.group.visible = beltOn;
      if (beltOn) rig.obj.belt.spin(still ? 0 : rig.t, cur.p.z);
    }
    if (rig.obj.route) {
      const r = rig.obj.route, show = smooth((rig.belt - 0.35) / 0.5) * (1 - smooth(rig.deep * 2.5));
      r.group.visible = show > 0.01;
      r.lineMat.uniforms.uShow.value = show;
      r.gateMat.uniforms.uShow.value = show;
    }

    // ── lights for ship and rocks
    const L = rig.obj.lights;
    if (L) {
      const sunLight = L.sun;
      if (shipOn && ship) {
        sunLight.target.position.copy(ship.position);
        sunLight.position.copy(ship.position).addScaledVector(sceneSun, 3);
      } else {
        sunLight.target.position.copy(cur.p);
        sunLight.position.copy(cur.p).addScaledVector(sceneSun, 3);
      }
      sunLight.target.updateMatrixWorld();
      sunLight.castShadow = shipOn;
      // light bounced off the planet
      L.bounce.position.set(0, 0, 0).sub(shipOn && ship ? ship.position : cur.p).normalize().multiplyScalar(3);
      L.bounce.color.set(s.world === 'earth' ? 0x7fb2e8 : s.world === 'mars' ? 0xd79a63 : 0xb7a3c4);
      L.bounce.intensity = shipOn ? 0.75 : 0.12;
      L.fill.intensity = shipOn ? 0.16 : 0.07;
    }

    // ── sun disc and glare
    const sun = rig.obj.sun;
    if (sun) {
      const world = chosenObj?.group;
      const dir = rig.deep > 0.05 ? t1.copy(HOME).normalize() : sceneSun;
      let seen = 1;
      if (world?.visible && rig.dest <= 0) {
        t0.copy(world.position).sub(cur.p);
        const far = t0.length(), limb = Math.asin(clamp(world.scale.x / far, 0, 1));
        seen = smooth((dir.angleTo(t0) - limb + 0.3 * DEG) / (1.1 * DEG));
      }
      const inView = rig.deep > 0.05 ? smooth((rig.deep - 0.6) / 0.4) * 0.32 : smooth(rig.mission * 2) * (1 - smooth(rig.dest * 2));
      sun.position.copy(cur.p).addScaledVector(dir, 300);
      sun.quaternion.copy(cur.q);
      sun.scale.setScalar(rig.deep > 0.05 ? 70 : 230);
      sun.material.uniforms.uShow.value = seen * inView;
      sun.visible = seen * inView > 0.002;
    }

    // ── sky
    if (rig.obj.stars) {
      rig.obj.stars.uniforms.uPx.value = gl.getPixelRatio();
      rig.obj.stars.uniforms.uGain.value = lerp(0.85, 1.25, smooth(rig.belt)) * lerp(0.2, 1, smooth(rig.intro * 2));
      rig.obj.galaxy.uniforms.uGain.value = lerp(0.050, 0.115, smooth(rig.belt));
    }

    updateOverlay({ cur, hero, heroW, sceneSun, aim, s, project, ship });
  });

  return null;
}
