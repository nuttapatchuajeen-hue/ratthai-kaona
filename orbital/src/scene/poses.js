// Where the camera stands for each part of the story, and how it gets from one to the next.
import * as THREE from 'three';
import { DEG, lerp, smooth, smoother } from '../lib/geo.js';

const Y = new THREE.Vector3(0, 1, 0);
const m4 = new THREE.Matrix4();
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();
const q1 = new THREE.Quaternion();

export const makePose = () => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 30, cx: 0.5, cy: 0.5 });

export function lookQuat(from, to, up, out) {
  m4.lookAt(from, to, up);
  return out.setFromRotationMatrix(m4);
}

/** Focal length in pixels for a vertical field of view. */
export const focal = (fov, h) => h / 2 / Math.tan((fov * DEG) / 2);

/** Low over a planet: `radial` is straight up, `along` the heading, both unit vectors. */
export function orbitPose(out, radial, along, r, pitchDown, roll) {
  out.p.copy(radial).multiplyScalar(r);
  v1.copy(along).multiplyScalar(Math.cos(pitchDown * DEG)).addScaledVector(radial, -Math.sin(pitchDown * DEG));
  v2.copy(out.p).add(v1);
  lookQuat(out.p, v2, radial, out.q);
  q1.setFromAxisAngle(v3.set(0, 0, 1), roll * DEG);
  out.q.multiply(q1);
  return out;
}

const pa = new THREE.Vector3(), pb = new THREE.Vector3(), part = new THREE.Quaternion();
/** Moves `a` towards `b`. With `arc`, the path bends around the planet at the origin instead of cutting through it. */
export function blendPose(a, b, t, arc = false) {
  if (t <= 0) return a;
  const k = smoother(t);
  if (arc) {
    const ra = a.p.length(), rb = b.p.length();
    pa.copy(a.p).divideScalar(ra);
    pb.copy(b.p).divideScalar(rb);
    q1.setFromUnitVectors(pa, pb);
    pa.applyQuaternion(part.identity().slerp(q1, k));
    a.p.copy(pa).multiplyScalar(Math.exp(lerp(Math.log(ra), Math.log(rb), k)));
  } else a.p.lerp(b.p, k);
  a.q.slerp(b.q, k);
  a.fov = lerp(a.fov, b.fov, k);
  a.cx = lerp(a.cx, b.cx, k);
  a.cy = lerp(a.cy, b.cy, k);
  return a;
}

// ── the flight along the timeline
export const FLIGHT_START = -12;
export const FLIGHT_LENGTH = 84;
export function flightPoint(u, out) {
  const e = smooth(Math.min(1, Math.max(0, u * 6))) * smooth(Math.min(1, Math.max(0, (1 - u) * 6)));
  return out.set(1.5 * Math.sin(u * 5.2) * e, 0.7 * Math.sin(u * 7.1 + 0.4) * e, FLIGHT_START - u * FLIGHT_LENGTH);
}

const f0 = new THREE.Vector3(), f1 = new THREE.Vector3();
export function flightPose(out, u, stacked) {
  flightPoint(u, f0);
  flightPoint(u + 0.03, f1);
  out.p.copy(f0);
  lookQuat(f0, f1, Y, out.q);
  const bank = (f1.x - f0.x) * -5;
  q1.setFromAxisAngle(v3.set(0, 0, 1), bank * DEG);
  out.q.multiply(q1);
  out.fov = 46;
  out.cx = stacked ? 0.5 : 0.66; // on wide screens the text has the left side to itself
  out.cy = 0.5;
  return out;
}

export const AUBADE_FLYBY = new THREE.Vector3(1.6, 0.14, FLIGHT_START - FLIGHT_LENGTH - 7.5);

