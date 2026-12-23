import { LIGHT, LIGHT_YEAR } from './data.js';

const nf = new Intl.NumberFormat('en-US');
export const int = (n) => nf.format(Math.round(n));

export function latLon(lat, lon) {
  const la = `${Math.abs(lat).toFixed(1).padStart(4, '0')}°${lat >= 0 ? 'N' : 'S'}`;
  const lo = `${Math.abs(lon).toFixed(1).padStart(5, '0')}°${lon >= 0 ? 'E' : 'W'}`;
  return `${la} ${lo}`;
}

/** One-way message time, split into the number and its unit so they can be set at different sizes. */
export function delayParts(km) {
  const s = km / LIGHT;
  if (s < 0.01) return [s.toFixed(4), 'seconds'];
  if (s < 90) return [s.toFixed(s < 10 ? 2 : 1), 'seconds'];
  const min = s / 60;
  if (min < 90) {
    const m = Math.floor(min), r = Math.floor(s - m * 60);
    return [`${m}:${String(r).padStart(2, '0')}`, 'minutes'];
  }
  const h = min / 60;
  if (h < 48) return [h.toFixed(1), 'hours'];
  const d = h / 24;
  if (d < 365.25) return [int(d), 'days'];
  return [(d / 365.25).toFixed(1), 'years'];
}

export function distance(km) {
  if (km < 1e6) return `${int(Number(km.toPrecision(4)))} km`;
  if (km < 1e9) return `${(km / 1e6).toFixed(km < 1e7 ? 2 : 1)} million km`;
  if (km < 0.1 * LIGHT_YEAR) return `${(km / 1e9).toFixed(1)} billion km`;
  return `${(km / LIGHT_YEAR).toFixed(1)} light-years`;
}

export function clockTime(hours) {
  const h = ((hours % 24) + 24) % 24;
  const m = Math.floor((h % 1) * 60);
  return `${String(Math.floor(h)).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
