// Prosedürel ses motoru: motor, rüzgar, rotor, gök gürültüsü, efektler (Web Audio API).
import { $ } from "./engine.js";

/* --- PROSEDÜREL WEB AUDIO SES MOTORU (MOTOR + RÜZGAR + GÖK GÜRÜLTÜSÜ) --- */
const Sound = (() => {
  let ctx = null,
    master = null, // tüm sesler buradan geçer; sessize alma bunu kapatır
    muted = false,
    started = false;
  let engOsc = null,
    engOsc2 = null,
    engGain = null,
    engFilt = null;
  let windGain = null,
    windFilt = null,
    heliGain = null,
    heliLfo = null,
    heliLfoGain = null;
  let lastStall = 0;
  function init() {
    if (started) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      started = true;
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 1;
      master.connect(ctx.destination);
      engOsc = ctx.createOscillator();
      engOsc.type = 'sawtooth';
      engOsc.frequency.value = 55;
      engOsc2 = ctx.createOscillator();
      engOsc2.type = 'triangle';
      engOsc2.frequency.value = 110;
      engFilt = ctx.createBiquadFilter();
      engFilt.type = 'lowpass';
      engFilt.frequency.value = 260;
      engGain = ctx.createGain();
      engGain.gain.value = 0;
      engOsc.connect(engFilt);
      engOsc2.connect(engFilt);
      engFilt.connect(engGain);
      engGain.connect(master);
      engOsc.start();
      engOsc2.start();
      const bufLen = ctx.sampleRate * 2,
        buf = ctx.createBuffer(1, bufLen, ctx.sampleRate),
        data = buf.getChannelData(0);
      for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1;
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = buf;
      noiseSrc.loop = true;
      windFilt = ctx.createBiquadFilter();
      windFilt.type = 'bandpass';
      windFilt.frequency.value = 420;
      windFilt.Q.value = 0.8;
      windGain = ctx.createGain();
      windGain.gain.value = 0;
      noiseSrc.connect(windFilt);
      windFilt.connect(windGain);
      windGain.connect(master);
      noiseSrc.start();
      const hSrc = ctx.createBufferSource();
      hSrc.buffer = buf;
      hSrc.loop = true;
      const hFilt = ctx.createBiquadFilter();
      hFilt.type = 'lowpass';
      hFilt.frequency.value = 140;
      heliGain = ctx.createGain();
      heliGain.gain.value = 0;
      heliLfo = ctx.createOscillator();
      heliLfo.type = 'sine';
      heliLfo.frequency.value = 11;
      heliLfoGain = ctx.createGain();
      heliLfoGain.gain.value = 0; // sadece helikopterde açılır, yoksa rotor sesi hep duyulur
      heliLfo.connect(heliLfoGain);
      heliLfoGain.connect(heliGain.gain);
      hSrc.connect(hFilt);
      hFilt.connect(heliGain);
      heliGain.connect(master);
      hSrc.start();
      heliLfo.start();
    } catch (e) {}
  }
  function resume() {
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }
  function setMuted(m) {
    muted = m;
    if (master) master.gain.value = muted ? 0 : 1;
    const lb = muted ? '🔇 Ses Kapalı' : '🔊 Ses Açık';
    if ($('btnMenuMute')) $('btnMenuMute').textContent = lb;
    if ($('btnMute')) $('btnMute').textContent = muted ? '🔇 Kapalı' : '🔊 Ses';
  }
  function update(thr, speed, isHeli, isJet, active) {
    if (!ctx || muted || !active) {
      if (engGain) engGain.gain.setTargetAtTime(0, ctx ? ctx.currentTime : 0, 0.08);
      if (windGain) windGain.gain.setTargetAtTime(0, ctx ? ctx.currentTime : 0, 0.08);
      if (heliGain) heliGain.gain.setTargetAtTime(0, ctx ? ctx.currentTime : 0, 0.08);
      if (heliLfoGain) heliLfoGain.gain.setTargetAtTime(0, ctx ? ctx.currentTime : 0, 0.08);
      return;
    }
    const t = ctx.currentTime;
    heliLfoGain.gain.setTargetAtTime(isHeli ? 0.08 : 0, t, 0.1);
    if (isHeli) {
      engGain.gain.setTargetAtTime(0.03 + thr * 0.03, t, 0.1);
      engOsc.frequency.setTargetAtTime(75 + thr * 45, t, 0.1);
      engOsc2.frequency.setTargetAtTime(150 + thr * 90, t, 0.1);
      engFilt.frequency.setTargetAtTime(220 + thr * 280, t, 0.1);
      heliLfo.frequency.setTargetAtTime(9 + thr * 8, t, 0.1);
      heliGain.gain.setTargetAtTime(0.07 + thr * 0.09, t, 0.1);
    } else if (isJet) {
      heliGain.gain.setTargetAtTime(0, t, 0.1);
      engOsc.frequency.setTargetAtTime(110 + thr * 180, t, 0.1);
      engOsc2.frequency.setTargetAtTime(340 + thr * 620, t, 0.1);
      engFilt.frequency.setTargetAtTime(480 + thr * 1600, t, 0.1);
      engGain.gain.setTargetAtTime(0.035 + thr * 0.075, t, 0.1);
    } else {
      heliGain.gain.setTargetAtTime(0, t, 0.1);
      engOsc.frequency.setTargetAtTime(42 + thr * 78, t, 0.1);
      engOsc2.frequency.setTargetAtTime(84 + thr * 156, t, 0.1);
      engFilt.frequency.setTargetAtTime(180 + thr * 520, t, 0.1);
      engGain.gain.setTargetAtTime(0.04 + thr * 0.07, t, 0.1);
    }
    const spdRatio = Math.min(1, speed / 220);
    windGain.gain.setTargetAtTime(spdRatio * 0.085, t, 0.12);
    windFilt.frequency.setTargetAtTime(250 + spdRatio * 900, t, 0.12);
  }
  function tone(freq, dur, type = 'sine', vol = 0.14, slide = 0) {
    if (!ctx || muted) return;
    const t = ctx.currentTime,
      o = ctx.createOscillator(),
      g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + dur);
  }
  function noiseBurst(dur, freq = 300, vol = 0.22) {
    if (!ctx || muted) return;
    const t = ctx.currentTime,
      len = Math.floor(ctx.sampleRate * dur),
      buf = ctx.createBuffer(1, len, ctx.sampleRate),
      d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(t);
  }
  return {
    init,
    resume,
    toggle() {
      setMuted(!muted);
    },
    isMuted: () => muted,
    update,
    ring() {
      tone(660, 0.12, 'triangle', 0.14, 880);
      setTimeout(() => tone(990, 0.18, 'triangle', 0.12, 1320), 80);
    },
    win() {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.26, 'triangle', 0.14), i * 110));
    },
    crash() {
      init();
      resume();
      if (!ctx || muted) return;
      noiseBurst(0.22, 2200, 0.55);
      noiseBurst(1.45, 380, 0.68);
      tone(115, 0.45, 'sawtooth', 0.42, 24);
      tone(65, 0.85, 'sine', 0.48, 18);
      setTimeout(() => {
        noiseBurst(1.1, 190, 0.42);
        tone(75, 0.5, 'triangle', 0.22, 22);
      }, 130);
    },
    thunder() {
      noiseBurst(1.5, 180, 0.34);
      tone(52, 0.7, 'sine', 0.22, 26);
    },
    splash() {
      noiseBurst(0.55, 950, 0.22);
    },
    touch() {
      noiseBurst(0.18, 340, 0.16);
    },
    stall(nowMs) {
      if (nowMs - lastStall > 480) {
        lastStall = nowMs;
        tone(920, 0.11, 'square', 0.06);
      }
    }
  };
})();
addEventListener('pointerdown', () => {
  Sound.init();
  Sound.resume();
}, {
  once: false
});
addEventListener('keydown', () => {
  Sound.init();
  Sound.resume();
}, {
  once: false
});

/* --- 10 ŞEHİR & BÜYÜK HAVALİMANLARI DÜNYA HARİTASI (44 km x 44 km) --- */
export { Sound };
