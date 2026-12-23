(function (global) {
  'use strict';

  const TankSim = (global.TankSim = global.TankSim || {});

  function createAudioEngine() {
    let ctx = null;
    let masterGain = null;
    let noiseBuffer = null;
    let engineOsc = null;
    let engineGain = null;
    let turretOsc = null;
    let turretGain = null;
    let muted = false;
    let ready = false;

    function ensureNoiseBuffer(audioCtx) {
      const len = audioCtx.sampleRate * 1.5;
      const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buf;
    }

    function init() {
      if (ready) {
        if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
        return;
      }
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;

      try {
        ctx = new AudioCtx();
        masterGain = ctx.createGain();
        masterGain.gain.value = muted ? 0 : 0.42;
        masterGain.connect(ctx.destination);

        noiseBuffer = ensureNoiseBuffer(ctx);

        // Continuous diesel tank engine hum
        engineOsc = ctx.createOscillator();
        engineOsc.type = 'sawtooth';
        engineOsc.frequency.value = 34;

        const engineFilter = ctx.createBiquadFilter();
        engineFilter.type = 'lowpass';
        engineFilter.frequency.value = 115;

        engineGain = ctx.createGain();
        engineGain.gain.value = 0.045;

        engineOsc.connect(engineFilter);
        engineFilter.connect(engineGain);
        engineGain.connect(masterGain);
        engineOsc.start();

        // Subtle electric turret traverse motor
        turretOsc = ctx.createOscillator();
        turretOsc.type = 'triangle';
        turretOsc.frequency.value = 148;

        const turretFilter = ctx.createBiquadFilter();
        turretFilter.type = 'bandpass';
        turretFilter.frequency.value = 260;
        turretFilter.Q.value = 2.5;

        turretGain = ctx.createGain();
        turretGain.gain.value = 0.0;

        turretOsc.connect(turretFilter);
        turretFilter.connect(turretGain);
        turretGain.connect(masterGain);
        turretOsc.start();

        ready = true;
      } catch (e) {
        ready = false;
      }
    }

    function setMuted(m) {
      muted = !!m;
      if (masterGain && ctx) {
        masterGain.gain.setTargetAtTime(muted ? 0 : 0.42, ctx.currentTime, 0.04);
      }
    }

    function updateContinuous(speedAbs, throttle, turretSlewRate) {
      if (!ready || !ctx || muted) return;
      const t = ctx.currentTime;
      const targetFreq = 32 + Math.min(1, speedAbs / 15) * 44 + throttle * 14;
      const targetVol = 0.045 + Math.min(1, speedAbs / 14) * 0.075 + throttle * 0.03;
      engineOsc.frequency.setTargetAtTime(targetFreq, t, 0.08);
      engineGain.gain.setTargetAtTime(targetVol, t, 0.08);

      const slewNorm = Math.min(1, turretSlewRate / 0.85);
      turretOsc.frequency.setTargetAtTime(140 + slewNorm * 95, t, 0.05);
      turretGain.gain.setTargetAtTime(slewNorm > 0.04 ? slewNorm * 0.032 : 0, t, 0.05);
    }

    function playCannonFire(ammoId) {
      init();
      if (!ready || !ctx || muted) return;
      const t = ctx.currentTime;

      // 1. Sub-bass concussion punch
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const startF = ammoId === 'HE_ARTY' ? 92 : ammoId === 'HVAP' ? 145 : 118;
      osc.frequency.setValueAtTime(startF, t);
      osc.frequency.exponentialRampToValueAtTime(24, t + 0.42);
      g.gain.setValueAtTime(0.95, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(t);
      osc.stop(t + 0.68);

      // 2. Sharp muzzle blast crack + rolling echo
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(1950, t);
      filt.frequency.exponentialRampToValueAtTime(140, t + 0.72);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.82, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.85);
      noise.connect(filt);
      filt.connect(ng);
      ng.connect(masterGain);
      noise.start(t);
      noise.stop(t + 0.88);

      // 3. Breech recoil metallic clank (+0.18s)
      const clang = ctx.createOscillator();
      const cg = ctx.createGain();
      clang.type = 'triangle';
      clang.frequency.setValueAtTime(520, t + 0.18);
      clang.frequency.exponentialRampToValueAtTime(190, t + 0.34);
      cg.gain.setValueAtTime(0.0001, t);
      cg.gain.setValueAtTime(0.18, t + 0.18);
      cg.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      clang.connect(cg);
      cg.connect(masterGain);
      clang.start(t + 0.18);
      clang.stop(t + 0.38);
    }

    function playReloadComplete() {
      if (!ready || !ctx || muted) return;
      const t = ctx.currentTime;
      [320, 480].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t + idx * 0.08);
        g.gain.setValueAtTime(0.16, t + idx * 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.08 + 0.11);
        osc.connect(g);
        g.connect(masterGain);
        osc.start(t + idx * 0.08);
        osc.stop(t + idx * 0.08 + 0.13);
      });
    }

    function playLaserRangefinder(lockedTarget) {
      init();
      if (!ready || !ctx || muted) return;
      const t = ctx.currentTime;
      const freqs = lockedTarget ? [1680, 2240] : [1320];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t + idx * 0.065);
        g.gain.setValueAtTime(0.11, t + idx * 0.065);
        g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.065 + 0.06);
        osc.connect(g);
        g.connect(masterGain);
        osc.start(t + idx * 0.065);
        osc.stop(t + idx * 0.065 + 0.07);
      });
    }

    function playOpticClick(pitch) {
      init();
      if (!ready || !ctx || muted) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(pitch || 880, t);
      osc.frequency.exponentialRampToValueAtTime(220, t + 0.025);
      g.gain.setValueAtTime(0.06, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(t);
      osc.stop(t + 0.035);
    }

    function playImpact(hitType, distanceM) {
      if (!ready || !ctx || muted) return;
      const t = ctx.currentTime;

      // 1. Immediate crisp tactical hit confirmation audio (instant game feel!)
      if (hitType === 'CRITICAL') {
        [980, 1480, 2210].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, t + i * 0.03);
          g.gain.setValueAtTime(0.24 / (i + 1), t + i * 0.03);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.36 + i * 0.04);
          osc.connect(g);
          g.connect(masterGain);
          osc.start(t + i * 0.03);
          osc.stop(t + 0.44);
        });
      } else if (hitType === 'DIRECT') {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(760, t);
        osc.frequency.exponentialRampToValueAtTime(420, t + 0.18);
        g.gain.setValueAtTime(0.22, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        osc.connect(g);
        g.connect(masterGain);
        osc.start(t);
        osc.stop(t + 0.24);
      } else if (hitType === 'SPLASH') {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(340, t);
        osc.frequency.exponentialRampToValueAtTime(160, t + 0.14);
        g.gain.setValueAtTime(0.14, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        osc.connect(g);
        g.connect(masterGain);
        osc.start(t);
        osc.stop(t + 0.18);
      }

      // 2. Realistic speed-of-sound delayed distant explosion boom (~343 m/s)
      const acousticDelay = Math.min(2.8, Math.max(0.05, (distanceM || 200) / 343));
      const boomT = t + acousticDelay;
      const distAtten = Math.max(0.16, 1.0 - (distanceM || 200) / 1450);

      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(Math.max(180, 900 * distAtten), boomT);
      lp.frequency.exponentialRampToValueAtTime(70, boomT + 0.65);

      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, t);
      ng.gain.setValueAtTime(0.55 * distAtten, boomT);
      ng.gain.exponentialRampToValueAtTime(0.001, boomT + 0.72);

      noise.connect(lp);
      lp.connect(ng);
      ng.connect(masterGain);
      noise.start(boomT);
      noise.stop(boomT + 0.75);
    }

    return {
      init,
      setMuted,
      isMuted() {
        return muted;
      },
      updateContinuous,
      playCannonFire,
      playReloadComplete,
      playLaserRangefinder,
      playOpticClick,
      playImpact
    };
  }

  TankSim.Audio = {
    createAudioEngine
  };
})(window);
