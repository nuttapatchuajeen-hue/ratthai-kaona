// Moves the drawn instruments (ring, markers, leader lines, read-outs) to match the 3D view.
// Called by the Director every frame; it touches the page only through elements registered in rig.dom.
import * as THREE from 'three';
import { rig } from '../lib/rig.js';
import { WORLDS, EVENTS } from '../lib/data.js';
import { DEG, clamp, lerp, smooth, lonLatToVec, wrap180, wrap360 } from '../lib/geo.js';
import { clockTime, int, latLon } from '../lib/format.js';
import { SHIP_ANCHORS } from '../scene/Ship.jsx';
import { flightPoint, HOME } from '../scene/poses.js';

const p = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Vector3();
const at = { x: 0, y: 0, depth: 0 };
const last = new Map();
let slow = 0;

/** Writes text only when it changed. */
function text(el, value) {
  if (!el || last.get(el) === value) return;
  last.set(el, value);
  el.textContent = value;
}
function fade(el, v) {
  if (!el) return;
  const o = Math.round(clamp(v, 0, 1) * 100) / 100;
  if (last.get(el) === o) return;
  last.set(el, o);
  el.style.opacity = o;
  el.style.visibility = o < 0.02 ? 'hidden' : 'visible';
}

let ringKey = '';
function drawRing(cx, cy, R) {
  const key = `${cx.toFixed(1)},${cy.toFixed(1)},${R.toFixed(1)}`;
  if (key === ringKey) return;
  ringKey = key;
  const d = rig.dom;
  if (!d.ringMinor) { ringKey = ''; return; }
  let minor = '', major = '';
  const small = R < 220;
  for (let a = 0; a < 360; a += small ? 3 : 2) {
    const ten = a % 10 === 0, thirty = a % 30 === 0;
    if (small && a % 15 !== 0 && ten) continue;
    const len = thirty ? (small ? 8 : 12) : ten ? 8 : 4;
    const s = Math.sin(a * DEG), k = -Math.cos(a * DEG);
    const seg = `M${(cx + s * R).toFixed(1)} ${(cy + k * R).toFixed(1)}L${(cx + s * (R - len)).toFixed(1)} ${(cy + k * (R - len)).toFixed(1)}`;
    if (thirty) major += seg; else minor += seg;
  }
  d.ringMinor.setAttribute('d', minor);
  d.ringMajor.setAttribute('d', major);
  d.ringCircle.setAttribute('cx', cx); d.ringCircle.setAttribute('cy', cy); d.ringCircle.setAttribute('r', R);
  const inset = small ? 17 : 23;
  d.ringLabels?.childNodes.forEach((el) => {
    const a = Number(el.dataset.a);
    el.setAttribute('x', (cx + Math.sin(a * DEG) * (R - inset)).toFixed(1));
    el.setAttribute('y', (cy - Math.cos(a * DEG) * (R - inset)).toFixed(1));
  });
}

function leader(from, to, amount, bendLeft) {
  const el = rig.dom.leader;
  if (!el) return;
  fade(el, amount);
  if (amount < 0.02) return;
  // a straight run from the text, then an angled run to the thing itself
  const run = clamp(Math.abs(from.x - to.x) * 0.3, 14, 90) * (bendLeft ? 1 : -1);
  const mx = to.x + run;
  rig.dom.leaderPath.setAttribute('d', `M${to.x.toFixed(1)} ${to.y.toFixed(1)}L${mx.toFixed(1)} ${to.y.toFixed(1)}L${from.x.toFixed(1)} ${from.y.toFixed(1)}`);
  rig.dom.leaderDot.setAttribute('cx', from.x.toFixed(1));
  rig.dom.leaderDot.setAttribute('cy', from.y.toFixed(1));
}

/** Position of an element's anchor corner, read at most a few times a second. */
const rects = new Map();
function anchor(name, side) {
  const el = rig.dom[name];
  if (!el) return null;
  let r = rects.get(name);
  if (!r || r.el !== el || rig.t - r.t > 0.12) {
    const b = el.getBoundingClientRect();
    r = { el, t: rig.t, x: side === 'right' ? b.right : b.left, y: b.top + b.height / 2, scroll: rig.scrollY, w: b.width };
    rects.set(name, r);
  }
  return r.w ? r : null;
}

const spark = new Float32Array(64);
let sparkAt = 0;

export function updateOverlay({ cur, hero, heroW, sceneSun, aim, s, project, ship }) {
  const d = rig.dom;
  const L = rig.hero;
  const world = WORLDS[s.world], state = rig.worlds[s.world], obj = rig.obj[s.world];
  const settle = smooth((rig.intro - 0.55) / 0.45);
  const heroFade = 1 - smooth(rig.scrollY / (rig.h * 0.38));
  slow += rig.dt;
  const tick = slow > 0.09;
  if (tick) slow = 0;

  // ── graduated ring
  const cx = hero.cx * rig.w, cy = hero.cy * rig.h - rig.scrollY * 0, R = hero.rpx * 1.13;
  const ringOn = rig.data * heroFade;
  fade(d.ring, ringOn);
  if (ringOn > 0.01) {
    drawRing(cx, cy, R);
    const sweep = smooth(rig.intro * 1.6);
    if (last.get('sweep') !== sweep) {
      last.set('sweep', sweep);
      d.ringCircle?.setAttribute('stroke-dasharray', `${sweep} 1`);
      d.ringTicks?.setAttribute('opacity', smooth((rig.intro - 0.3) / 0.4));
    }
  }

  // ── sun handle
  if (d.sunHandle) {
    const bearing = wrap360(Math.atan2(sceneSun.x, sceneSun.y) / DEG);
    const on = heroFade * settle;
    fade(d.sunHandle, on);
    if (on > 0.01) {
      const b = bearing * DEG;
      d.sunHandle.style.transform = `translate(${(cx + Math.sin(b) * R).toFixed(1)}px, ${(cy - Math.cos(b) * R).toFixed(1)}px)`;
      const east = Math.sin(b) > 0;
      if (last.get('sunSide') !== east) { last.set('sunSide', east); d.sunHandle.dataset.side = east ? 'right' : 'left'; }
      if (tick) {
        text(d.sunText, world.locked ? 'Sun, locked' : `Sun ${Math.round(bearing)}°`);
        if (!world.locked) d.sunHandle.setAttribute('aria-valuenow', Math.round(bearing));
      }
    }
  }

  // ── places on the surface
  let openAt = null;
  if (d.markers && obj?.group.visible && state.quat) {
    const show = heroFade * settle * smooth((state.stage - 0.8) / 0.2);
    for (const site of world.sites) {
      const el = d.markers[site.id];
      if (!el) continue;
      lonLatToVec(site.lon, site.lat, n).applyQuaternion(state.quat);
      p.copy(n).multiplyScalar(1.004).add(obj.group.position);
      const facing = n.dot(c.copy(cur.p).sub(p).normalize());
      const front = smooth((facing - 0.06) / 0.14);
      fade(el, show * front);
      if (show * front > 0.02) {
        project(p, cur, at);
        el.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px)`;
        if (site.id === s.site) openAt = { x: at.x, y: at.y, front: front * show };
      }
    }
  }

  // ── leader line: from a place to its notes, or from a ship part to its name
  if (rig.craft > 0.6 && rig.dest < 0.35 && ship) {
    const a = SHIP_ANCHORS[s.system];
    p.set(...a);
    if (s.system === 'ring' && rig.obj.shipRing) { /* the ring turns, the label point on it does not */ }
    ship.localToWorld(p);
    project(p, cur, at);
    const to = anchor('partAnchor', L.stacked ? 'left' : 'right');
    if (to) {
      const settled = 1 - clamp(Math.abs(rig.part - rig.partTo) * 1.4, 0, 1);
      leader({ x: at.x, y: at.y }, { x: to.x + (L.stacked ? 0 : 10), y: to.y }, smooth((rig.craft - 0.86) / 0.14) * (1 - smooth(rig.dest * 6)) * settled, true);
    }
  } else if (openAt && !L.stacked) {
    const to = anchor('siteAnchor', 'right');
    if (to) leader(openAt, { x: to.x + 12, y: to.y }, openAt.front * smooth((rig.dossier - 0.6) / 0.4), true);
  } else if (openAt && L.stacked) {
    const to = anchor('siteAnchor', 'left');
    if (to) leader(openAt, { x: to.x + 1, y: to.y - 18 }, 0, true);
  } else fade(d.leader, 0);

  // ── read-outs
  if (tick && heroFade > 0.01) {
    const overDisc = aim.on > 0.5;
    text(d.aimLabel, overDisc ? 'Pointer' : 'Centre');
    text(d.aimLL, latLon(aim.lat, aim.lon));
    if (obj && state.quat) {
      n.copy(obj.uniforms.uSun.value).applyQuaternion(new THREE.Quaternion().copy(state.quat).invert());
      const noon = Math.atan2(-n.z, n.x) / DEG;
      const day = aim.dir.dot(n) > 0;
      if (world.locked) {
        const far = Math.acos(clamp(aim.dir.dot(n), -1, 1)) / DEG;
        text(d.aimTime, far < 35 ? 'always noon' : far < 78 ? 'always day' : far < 100 ? 'always dawn' : 'always night');
      } else text(d.aimTime, `${clockTime(12 + wrap180(aim.lon - noon) / 15)} ${day ? 'day' : 'night'}`);
      c.copy(cur.p).normalize();
      text(d.phase, `${Math.round(Math.acos(clamp(c.dot(obj.uniforms.uSun.value), -1, 1)) / DEG)}°`);
    }
    text(d.range, `${int(((hero.range - 1) * world.radiusKm) / 10) * 1 ? int(Math.round(((hero.range - 1) * world.radiusKm) / 10) * 10) : 0} km`);
  }

  // ── telemetry: invented numbers around a real orbit
  if (tick && d.alt && world.craft && heroFade > 0.01) {
    const wob = rig.reduced ? 0 : Math.sin(rig.t * 0.31) * 0.9 + Math.sin(rig.t * 0.83) * 0.25;
    const alt = world.craft.alt + wob;
    const v = Math.sqrt(world.gm / (world.radiusKm + alt));
    text(d.alt, `${alt.toFixed(1)} km`);
    text(d.vel, `${v.toFixed(3)} km/s`);
    text(d.lap, `${Math.round((2 * Math.PI * Math.sqrt(Math.pow(world.radiusKm + world.craft.alt, 3) / world.gm)) / 60)} min`);
    if (d.spark && !rig.reduced) {
      const t = rig.t;
      spark[sparkAt++ % 64] = 0.42 * Math.sin(t * 5.1) * Math.sin(t * 0.7) + 0.26 * Math.sin(t * 11.3 + 1) + (Math.random() - 0.5) * 0.36;
      let path = '';
      for (let i = 0; i < 64; i++) path += `${i ? 'L' : 'M'}${((i / 63) * 100).toFixed(1)} ${(10 - spark[(sparkAt + i) % 64] * 9).toFixed(1)}`;
      d.spark.setAttribute('d', path);
    }
  }

  // ── name of the next ring on the route
  if (d.gate) {
    let on = 0;
    if (rig.belt > 0.9 && rig.deep < 0.05) {
      const span = EVENTS.length - 1, next = Math.min(span, Math.floor(rig.flight * span + 0.62));
      flightPoint(next / span, p); p.y -= 0.62;
      project(p, cur, at);
      if (at.depth > 0.6 && at.depth < 16 && at.x > 0 && at.x < rig.w) {
        on = smooth((at.depth - 0.9) / 1.4) * (1 - smooth((at.depth - 9) / 6));
        d.gate.style.transform = `translate(${at.x.toFixed(1)}px, ${(at.y - (0.16 / at.depth) * rig.h * 1.18 - 12).toFixed(1)}px)`;
        text(d.gate, EVENTS[next].title);
      }
    }
    fade(d.gate, on);
  }

  // ── home
  if (d.home) {
    const on = smooth((rig.deep - 0.82) / 0.18);
    fade(d.home, on);
    if (on > 0.01) {
      project(HOME, cur, at);
      d.home.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px)`;
    }
  }
}
