/* All sound is synthesised, so there is nothing to download. */
(function () {
'use strict';
let ctx, out, noise, hums = [], muted = false;
function start() {
  if (ctx) { ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  try { ctx = new AC(); } catch (e) { return; }
  const comp = ctx.createDynamicsCompressor(); out = ctx.createGain(); out.gain.value = muted ? 0 : 0.55; out.connect(comp).connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function tone(f, t, gain, type = 'sine', to = f, when = 0) {
  if (!ctx) return; const o = ctx.createOscillator(), g = ctx.createGain(), n = ctx.currentTime + when;
  o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), n + t);
  g.gain.setValueAtTime(0.0001, n); g.gain.exponentialRampToValueAtTime(gain, n + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, n + t);
  o.connect(g).connect(out); o.start(n); o.stop(n + t + 0.02);
}
function hiss(t, gain, f, q = 1, type = 'bandpass', to = f) {
  if (!ctx) return; const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(), n = ctx.currentTime;
  s.buffer = noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, n); b.frequency.exponentialRampToValueAtTime(to, n + t);
  g.gain.setValueAtTime(gain, n); g.gain.exponentialRampToValueAtTime(0.0001, n + t); s.connect(b).connect(g).connect(out); s.start(n, Math.random() * 0.8); s.stop(n + t);
}
const Sound = {
  start,
  mute(m) { muted = m; if (out) out.gain.value = m ? 0 : 0.55; },
  hit(p) { // p 0..1
    const f = 1500 + Math.random() * 900; [1, 1.52, 2.27, 3.13].forEach((k, i) => tone(f * k, 0.1 + 0.32 * p / (i + 1), (0.05 + 0.2 * p) / (i + 1), 'triangle', f * k * 0.985));
    hiss(0.05 + 0.08 * p, 0.12 + 0.5 * p, 3200, 0.8); if (p > 0.45) tone(130, 0.25, 0.5 * p, 'sine', 42);
  },
  wall(p) { tone(210, 0.12, 0.1 + 0.25 * p, 'triangle', 90); hiss(0.06, 0.1 + 0.2 * p, 900); },
  click() { tone(2600, 0.03, 0.12, 'square', 1400); },
  tick(hi) { tone(hi ? 1180 : 590, hi ? 0.4 : 0.14, 0.25, 'square', hi ? 1180 : 590); },
  launch() { hiss(0.35, 0.5, 500, 2, 'bandpass', 5200); tone(120, 0.4, 0.3, 'sawtooth', 900); },
  dash() { hiss(0.3, 0.45, 900, 1.4, 'bandpass', 4200); tone(300, 0.2, 0.14, 'sawtooth', 1300); },
  burst() { hiss(0.9, 0.9, 5000, 0.4, 'lowpass', 160); tone(110, 0.8, 0.8, 'sine', 28); for (let i = 0; i < 6; i++) tone(900 + Math.random() * 2600, 0.5, 0.1, 'triangle', 700, i * 0.05); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.45, 0.2, 'triangle', f, i * 0.1)); },
  hum(speeds) { // continuous whirr that follows each top's real spin rate
    if (!ctx) return;
    speeds.forEach((w, i) => {
      if (!hums[i]) { const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; f.type = 'lowpass'; g.gain.value = 0; o.connect(f).connect(g).connect(out); o.start(); hums[i] = { o, f, g }; }
      const h = hums[i], n = ctx.currentTime; h.o.frequency.setTargetAtTime(38 + w * 0.42 * (i ? 1.06 : 1), n, 0.05); h.f.frequency.setTargetAtTime(150 + w * 2.4, n, 0.05); h.g.gain.setTargetAtTime(w > 3 ? 0.02 + w * 0.00016 : 0, n, 0.08);
    });
  }
};
window.Sound = Sound;
})();
