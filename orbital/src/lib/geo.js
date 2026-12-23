import * as THREE from 'three';

export const DEG = Math.PI / 180;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const smoother = (t) => { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
export const wrap180 = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
export const wrap360 = (d) => ((d % 360) + 360) % 360;

/** Body-frame direction of a latitude/longitude in degrees (matches the map projection in the shader). */
export function lonLatToVec(lon, lat, out = new THREE.Vector3()) {
  const l = lon * DEG, p = lat * DEG;
  return out.set(Math.cos(p) * Math.cos(l), Math.sin(p), -Math.cos(p) * Math.sin(l));
}

export function vecToLonLat(v) {
  const n = v.length() || 1;
  return { lon: Math.atan2(-v.z, v.x) / DEG, lat: Math.asin(clamp(v.y / n, -1, 1)) / DEG };
}

const qx = new THREE.Quaternion(), qy = new THREE.Quaternion();
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
/** Rotation that turns the given longitude/latitude to face +Z, north up. */
export function faceQuat(lon, lat, out = new THREE.Quaternion()) {
  qy.setFromAxisAngle(Y, -Math.PI / 2 - lon * DEG);
  qx.setFromAxisAngle(X, lat * DEG);
  return out.copy(qx).multiply(qy);
}

/** Direction to the sun for a compass bearing on the disc (0 = north, 90 = east) and a phase angle. */
export function sunVector(bearing, phase, out = new THREE.Vector3()) {
  const b = bearing * DEG, p = phase * DEG;
  return out.set(Math.sin(p) * Math.sin(b), Math.sin(p) * Math.cos(b), Math.cos(p));
}

/** Small seeded generator so the stars and rocks are the same on every visit. */
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
