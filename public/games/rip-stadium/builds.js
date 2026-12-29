/* What a player can tune, and six ready-made tops to start from. */
(function (root) {
'use strict';
const FIELDS = [
  ['lobes', 'Blade count', 2, 9, 1, '', 'More blades means more, lighter hits.'],
  ['reach', 'Blade reach', 0.5, 6, 0.1, ' mm', 'Longer blades hit harder, drag more and jolt your own lock.'],
  ['bevel', 'Blade angle', -20, 20, 1, '°', 'Positive lifts the rival; negative drives them into the floor.'],
  ['rubber', 'Rubber edge', 0, 100, 5, '%', 'Grips on contact. Steals spin from a top turning the other way.'],
  ['disc', 'Disc weight', 8, 36, 1, ' g', 'Heavier is harder to push, but leaves the launcher slower.'],
  ['spread', 'Weight to the rim', 0, 100, 5, '%', 'Rim weight stores more spin. Centre weight spins up faster.'],
  ['height', 'Ride height', 5, 16, 0.5, ' mm', 'Low is stable. High can strike over the rival but topples sooner.'],
  ['tipR', 'Tip width', 0.5, 6, 0.1, ' mm', 'Wide tips drive across the floor and burn spin.'],
  ['grip', 'Tip grip', 0, 100, 5, '%', 'Grip turns spin into speed. Slick tips last.'],
  ['lock', 'Lock strength', 0, 100, 5, '%', 'Resists bursting. Adds weight up high.']
];
const BLADE_NAMES = { fang: 'Fang', wing: 'Wing', wave: 'Wave', shield: 'Shield', saw: 'Saw', halo: 'Halo' };
const TIP_NAMES = { flat: 'Flat', orbit: 'Orbit', ball: 'Ball', needle: 'Needle' };
const COLORS = ['#1f5bff', '#ff3b2f', '#12b886', '#ffb800', '#8a3ffc', '#ff5fa2', '#f4f1ea', '#1b1b22'];
const P = (name, kind, color, trim, blade, lobes, reach, bevel, rubber, disc, spread, height, tip, tipR, grip, lock, spin) =>
  ({ name, kind, color, trim, blade, lobes, reach, bevel, rubber, disc, spread, height, tip, tipR, grip, lock, spin });
const PRESETS = [
  P('Cobalt Fang', 'Attack', '#1f5bff', '#f4f1ea', 'fang', 3, 4.4, 5, 10, 28, 80, 7, 'flat', 2.2, 40, 70, 1),
  P('Ember Saw', 'Attack', '#ff3b2f', '#ffb800', 'saw', 5, 3.8, -3, 0, 31, 90, 6.5, 'orbit', 2.2, 30, 75, 1),
  P('Jade Wall', 'Defence', '#12b886', '#1b1b22', 'shield', 5, 1.8, 0, 20, 36, 70, 6, 'ball', 2.4, 25, 95, 1),
  P('Sol Halo', 'Stamina', '#ffb800', '#f4f1ea', 'halo', 4, 1.4, 0, 0, 25, 100, 6.5, 'needle', 2, 10, 40, 1),
  P('Violet Leech', 'Spin steal', '#8a3ffc', '#ff5fa2', 'wave', 4, 1.6, 0, 75, 24, 85, 7, 'ball', 2, 15, 65, -1),
  P('Rose Gale', 'Balance', '#ff5fa2', '#1f5bff', 'wing', 3, 3.2, 3, 15, 26, 80, 7, 'orbit', 2.2, 30, 55, -1)
];
/* Build codes: short text a friend can paste to fight your top on their device. */
const KEYS = ['lobes', 'reach', 'bevel', 'rubber', 'disc', 'spread', 'height', 'tipR', 'grip', 'lock'];
function encode(b) {
  const n = KEYS.map(k => { const f = FIELDS.find(f => f[0] === k); return Math.round((b[k] - f[2]) / f[4]).toString(36).padStart(2, '0'); }).join('');
  const i = o => Object.keys(o);
  return 'RIP-' + i(BLADE_NAMES).indexOf(b.blade) + i(TIP_NAMES).indexOf(b.tip) + (b.spin > 0 ? 1 : 0) + COLORS.indexOf(b.color) + COLORS.indexOf(b.trim) + n + '-' + encodeURIComponent(b.name);
}
function decode(text) {
  const m = /^\s*RIP-([0-5])([0-3])([01])([0-7])([0-7])([0-9a-z]{20})-(\S{1,120})\s*$/i.exec(text || ''); if (!m) return null;
  const b = { blade: Object.keys(BLADE_NAMES)[m[1]], tip: Object.keys(TIP_NAMES)[m[2]], spin: +m[3] ? 1 : -1, color: COLORS[m[4]], trim: COLORS[m[5]], kind: 'Custom' };
  KEYS.forEach((k, i) => { b[k] = parseInt(m[6].substr(i * 2, 2), 36) * FIELDS.find(f => f[0] === k)[4] + FIELDS.find(f => f[0] === k)[2]; });
  try { b.name = decodeURIComponent(m[7]); } catch (e) { return null; }
  return clean(b);
}
function clean(b) { // anything loaded from outside is forced back into range
  const o = { ...PRESETS[0] };
  for (const [k, , lo, hi, st] of FIELDS) if (Number.isFinite(+b[k])) o[k] = +(Math.round((Math.min(hi, Math.max(lo, +b[k])) - lo) / st) * st + lo).toFixed(2);
  if (Object.hasOwn(BLADE_NAMES, b.blade)) o.blade = b.blade; if (Object.hasOwn(TIP_NAMES, b.tip)) o.tip = b.tip;
  o.spin = b.spin < 0 ? -1 : 1; for (const k of ['color', 'trim']) if (COLORS.includes(b[k])) o[k] = b[k];
  o.name = String(b.name || 'Unnamed').slice(0, 18); o.kind = String(b.kind || 'Custom').slice(0, 12); return o;
}
root.Builds = { FIELDS, BLADE_NAMES, TIP_NAMES, COLORS, PRESETS, encode, decode, clean };
if (typeof module !== 'undefined') module.exports = root.Builds;
})(typeof window !== 'undefined' ? window : globalThis);
