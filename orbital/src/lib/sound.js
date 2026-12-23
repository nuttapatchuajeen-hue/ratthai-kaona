// A quiet ship's hum, made in the browser. Nothing plays until the visitor asks for it.
let ctx, master, hum, air, timer;

function build() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain();
  master.gain.value = 0;
  const comp = ctx.createDynamicsCompressor();
  master.connect(comp).connect(ctx.destination);

  hum = ctx.createBiquadFilter();
  hum.type = 'lowpass'; hum.frequency.value = 420; hum.Q.value = 0.4;
  hum.connect(master);
  for (const [f, g, detune] of [[55, 0.30, 0], [55, 0.24, 7], [82.41, 0.15, -4], [110, 0.075, 5], [164.81, 0.03, -6]]) {
    const o = ctx.createOscillator(), a = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
    o.type = f > 100 ? 'triangle' : 'sine';
    o.frequency.value = f; o.detune.value = detune; a.gain.value = g;
    l.frequency.value = 0.03 + Math.random() * 0.06; lg.gain.value = g * 0.45;
    l.connect(lg).connect(a.gain);
    o.connect(a).connect(hum);
    o.start(); l.start();
  }

  const len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), data = buf.getChannelData(0);
  let b = 0;
  for (let i = 0; i < len; i++) { b = b * 0.985 + (Math.random() * 2 - 1) * 0.015; data[i] = b * 6; }
  const noise = ctx.createBufferSource(), band = ctx.createBiquadFilter();
  noise.buffer = buf; noise.loop = true;
  band.type = 'bandpass'; band.frequency.value = 340; band.Q.value = 0.5;
  air = ctx.createGain(); air.gain.value = 0.10;
  noise.connect(band).connect(air).connect(master);
  noise.start();
}

function ping(freq = 1318.5, level = 0.035) {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), d = ctx.createDelay(1), fb = ctx.createGain();
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(level, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
  d.delayTime.value = 0.37; fb.gain.value = 0.42;
  o.connect(g).connect(master);
  g.connect(d); d.connect(fb).connect(d); fb.connect(master);
  o.start(t); o.stop(t + 1.2);
}

export async function setSound(on) {
  if (on && !ctx) build();
  if (!ctx) return;
  if (on) await ctx.resume();
  const t = ctx.currentTime;
  master.gain.cancelScheduledValues(t);
  master.gain.setValueAtTime(master.gain.value, t);
  master.gain.linearRampToValueAtTime(on ? 0.55 : 0, t + (on ? 2.2 : 0.5));
  clearInterval(timer);
  if (on) timer = setInterval(() => { if (Math.random() < 0.5) ping([1318.5, 987.8, 1480][Math.floor(Math.random() * 3)], 0.012); }, 9000);
  else setTimeout(() => ctx.state === 'running' && master.gain.value < 0.01 && ctx.suspend(), 700);
}

/** The further from home, the thinner the sound. depth 0..1 */
export function setSoundDepth(depth) {
  if (!ctx || ctx.state !== 'running') return;
  hum.frequency.setTargetAtTime(420 - depth * 300, ctx.currentTime, 1.2);
  air.gain.setTargetAtTime(0.10 * (1 - depth * 0.85), ctx.currentTime, 1.2);
}

export const blip = (kind) => ping(kind === 'open' ? 880 : kind === 'send' ? 1318.5 : 659.3, 0.03);
