/* Garage, launch, battle loop and scoring. */
(function () {
'use strict';
const $ = id => document.getElementById(id), P = Phys, B = Builds;
if (!window.THREE) { $('load').textContent = 'The 3D library could not load. Check your connection and reload the page.'; return; }
let arena; try { arena = Arena($('stage')); } catch (e) { $('load').textContent = 'This game needs WebGL, and this browser has it turned off.'; return; }
$('load').remove();
const T = THREE, U = 100, RPM = 60 / (2 * Math.PI), SIDE = ['#2f6bff', '#ff4a35'], WIN = 3, esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');

/* ---------- saved state ---------- */
const st = { builds: [{ ...B.PRESETS[0] }, { ...B.PRESETS[1] }], mode: 'cpu', level: '0.55', mute: false, edit: 0 };
function restore(d) { if (!d) return; if (Array.isArray(d.builds)) st.builds = [0, 1].map(i => B.clean(d.builds[i] || B.PRESETS[i])); if (d.mode === 'two' || d.mode === 'cpu') st.mode = d.mode; if (['0.15', '0.55', '1'].includes(d.level)) st.level = d.level; st.mute = !!d.mute; }
try { restore(JSON.parse(localStorage.getItem('rip.v1'))); } catch (e) {}
const save = () => { try { localStorage.setItem('rip.v1', JSON.stringify(st)); } catch (e) {} };
const hist = [[], []];

/* ---------- garage ---------- */
let show = null, spinV = 0.7, statTimer;
const cur = () => st.builds[st.edit], label = i => st.mode === 'cpu' ? ['You', 'Computer'][i] : ['Player 1', 'Player 2'][i];
function change(patch, keep) {
  const h = hist[st.edit]; if (!keep) { h.push(JSON.stringify(cur())); if (h.length > 60) h.shift(); }
  st.builds[st.edit] = B.clean({ ...cur(), kind: 'Custom', ...patch }); paint(); save();
}
const seg = (id, items, get, set) => { $(id).innerHTML = items.map(([v, t]) => `<button data-v="${v}">${t}</button>`).join(''); $(id).onclick = e => { const b = e.target.closest('button'); if (b) set(b.dataset.v); }; return () => [...$(id).children].forEach(b => b.setAttribute('aria-pressed', b.dataset.v === String(get()))); };
const paints = [
  seg('mode', [['cpu', 'Play the computer'], ['two', '2 players']], () => st.mode, v => { st.mode = v; paint(); save(); }),
  seg('blade', Object.entries(B.BLADE_NAMES).map(([k, n]) => [k, Tops.icon(k) + n]), () => cur().blade, v => change({ blade: v })),
  seg('tip', Object.entries(B.TIP_NAMES), () => cur().tip, v => change({ tip: v })),
  seg('spin', [['1', 'Right spin'], ['-1', 'Left spin']], () => cur().spin, v => change({ spin: +v })),
  ...['color', 'trim'].map(k => { const p = seg(k, B.COLORS.map(c => [c, '']), () => cur()[k], v => change({ [k]: v })); $(k).dataset.l = k === 'color' ? 'Main' : 'Trim';
    const names = ['Blue', 'Red', 'Green', 'Yellow', 'Violet', 'Pink', 'White', 'Black']; [...$(k).children].forEach((b, i) => { b.style.background = b.dataset.v; b.ariaLabel = names[i]; }); return p; })
];
document.querySelectorAll('.sl').forEach(box => { box.innerHTML = box.dataset.f.split(' ').map(k => { const [, name, lo, hi, step, , tip] = B.FIELDS.find(f => f[0] === k); return `<div class="f"><div><label for="r-${k}">${name}</label><output id="o-${k}"></output></div><input type="range" id="r-${k}" min="${lo}" max="${hi}" step="${step}" aria-describedby="d-${k}"><p id="d-${k}">${tip}</p></div>`; }).join(''); });
let held = false;
for (const [k] of B.FIELDS) { const r = $('r-' + k); r.oninput = () => { change({ [k]: +r.value }, held); held = true; }; r.onchange = () => { held = false; }; }
$('presets').innerHTML = B.PRESETS.map((p, i) => `<button data-i="${i}">${Tops.icon(p.blade, p.lobes, p.reach).replace('<svg', `<svg style="color:${p.color}"`)}<span>${p.name}<small>${p.kind}</small></span></button>`).join('');
$('presets').onclick = e => { const b = e.target.closest('button'); if (b) change({ ...B.PRESETS[b.dataset.i] }); };
$('name').oninput = e => { st.builds[st.edit].name = e.target.value.slice(0, 18); $('bigname').textContent = e.target.value; $('code').value = B.encode(cur()); who(); save(); };
$('undo').onclick = () => { const h = hist[st.edit]; if (h.length) { st.builds[st.edit] = B.clean(JSON.parse(h.pop())); paint(); save(); } };
const pickOne = a => a[Math.floor(Math.random() * a.length)];
$('random').onclick = () => { const o = {}; for (const [k, , lo, hi] of B.FIELDS) o[k] = lo + (hi - lo) * (Math.random() + Math.random()) / 2; const c = pickOne(B.COLORS);
  change({ ...o, blade: pickOne(Object.keys(B.BLADE_NAMES)), tip: pickOne(Object.keys(B.TIP_NAMES)), spin: Math.random() < 0.6 ? 1 : -1, color: c, trim: pickOne(B.COLORS.filter(x => x !== c)), name: pickOne(['Storm', 'Iron', 'Comet', 'Thorn', 'Echo', 'Tidal', 'Blaze', 'Onyx']) + ' ' + pickOne(['Claw', 'Orbit', 'Crown', 'Drake', 'Edge', 'Bloom', 'Hammer', 'Lynx']) }); };
$('copy').onclick = async () => { const t = B.encode(cur()); $('code').value = t; try { await navigator.clipboard.writeText(t); $('codemsg').textContent = 'Copied.'; } catch (e) { $('code').select(); $('codemsg').textContent = 'Press copy on your keyboard to finish.'; } };
$('paste').onclick = () => { const b = B.decode($('code').value); $('codemsg').textContent = b ? b.name + ' loaded.' : 'That code is not complete. Copy the whole line, starting with RIP-.'; if (b) change(b); };
$('level').onchange = e => { st.level = e.target.value; save(); };
$('who').onclick = e => { const b = e.target.closest('button'); if (b) { st.edit = +b.dataset.i; $('codemsg').textContent = ''; paint(); } };
$('mute').onclick = () => { st.mute = !st.mute; Sound.start(); Sound.mute(st.mute); paint(); save(); };
function who() { $('who').innerHTML = st.builds.map((b, i) => `<button data-i="${i}" aria-pressed="${i === st.edit}"><small>${label(i)}</small>${esc(b.name || 'Unnamed')}</button>`).join(''); }
function soloTime(b) { // a real test spin, run without drawing it
  const w = P.makeWorld([b, b], [{ x: 0.06, z: 0, vx: 0, vz: -0.4 * b.spin, lean: 0, power: 0.9 }, { x: 0, z: 0, vx: 0, vz: 0, power: 0 }]); w.bodies[1].state = 'burst';
  while (w.bodies[0].state === 'spin' && w.t < 120) P.step(w, 0.25); return w.t;
}
function paint() {
  const b = cur(), d = P.derive(b); paints.forEach(f => f()); who(); $('cpu').hidden = st.mode !== 'cpu'; $('level').value = st.level; $('undo').disabled = !hist[st.edit].length;
  for (const [k, , lo, hi, , unit] of B.FIELDS) { const r = $('r-' + k); if (+r.value !== b[k]) r.value = b[k]; r.style.setProperty('--v', (b[k] - lo) / (hi - lo) * 100 + '%'); $('o-' + k).textContent = (k === 'bevel' && b[k] > 0 ? '+' : '') + b[k] + unit; }
  if (document.activeElement !== $('name')) $('name').value = b.name; $('bigname').textContent = b.name; $('spec').textContent = `${b.kind}, ${b.spin > 0 ? 'right' : 'left'} spin, ${B.BLADE_NAMES[b.blade].toLowerCase()} blade, ${B.TIP_NAMES[b.tip].toLowerCase()} tip`;
  $('code').value = B.encode(b); $('mute').textContent = st.mute ? 'Sound off' : 'Sound on'; $('mute').setAttribute('aria-pressed', st.mute);
  const stats = t => { $('stats').innerHTML = [['Weight', (d.m * 1000).toFixed(0) + ' g'], ['Launch', Math.round(d.w0 * RPM / 10) * 10 + ' rpm'], ['Topples below', Math.round(d.wCrit * RPM / 10) * 10 + ' rpm'], ['Test spin', t ? t.toFixed(0) + ' s' : '…']].map(([a, v]) => `<div><dt>${a}</dt><dd>${v}</dd></div>`).join(''); };
  stats(); clearTimeout(statTimer); statTimer = setTimeout(() => { if (screen === 'garage') stats(soloTime(b)); }, 220);
  if (show) Tops.dispose(show); show = Tops.make(b); arena.scene.add(show);
}

/* ---------- match ---------- */
let screen = 'garage', G = null, last = 0;
function layout() { const { W, H } = arena.size;
  if (screen === 'garage') { const p = $('panel').getBoundingClientRect(), f = document.querySelector('#garage footer').getBoundingClientRect(), hd = document.querySelector('#garage header').getBoundingClientRect(), side = p.left > 40; arena.free = { x: 0, y: hd.bottom, w: side ? p.left : W, h: Math.max(80, $('plate').getBoundingClientRect().bottom - $('spec').offsetHeight - $('bigname').offsetHeight - 14 - hd.bottom) }; arena.look({ x: 0, y: 0.1, z: 0, r: 4.25, el: 0.62, az: 0 }); }
  else { const top = $('hud').getBoundingClientRect().bottom, low = G && G.phase === 'aim' ? $('aim').offsetHeight : G && G.phase === 'end' && !$('result').hidden ? $('result').offsetHeight : 40; arena.free = { x: 0, y: top, w: W, h: Math.max(120, H - top - low) }; } }
function go(name) { screen = name; document.body.dataset.screen = name; $('garage').hidden = name !== 'garage'; $('battle').hidden = name !== 'battle'; arena.setMode(name); if (show) show.visible = name === 'garage'; }
function clearRound() { if (!G) return; (G.tops || []).forEach(Tops.dispose); (G.trails || []).forEach(t => t.kill()); (G.arrows || []).forEach(a => a.kill()); arena.sweep(); G.tops = G.trails = G.arrows = null; Sound.hum([0, 0]); }
function startMatch() { Sound.start(); Sound.mute(st.mute); G = { score: [0, 0], round: 0 }; go('battle'); newRound(); }
const human = i => i === 0 || st.mode === 'two';

function newRound() {
  clearRound(); G.round++; G.phase = 'aim'; G.turn = 0; G.world = null; G.time = 1; G.shown = [1, 1]; $('result').hidden = true; $('call').textContent = '';
  G.launch = st.builds.map((b, i) => { const s = i ? 1 : -1; return { x: 0.09 * s, z: 0, vx: -0.28 * s, vz: -b.spin * s * 0.5, lean: 0.08, power: 0.8 }; });
  if (!human(1)) { const l = G.launch[1], k = +st.level, a = (Math.random() - 0.5) * 1.6; l.x = Math.cos(a) * 0.1; l.z = Math.sin(a) * 0.1; const h = a - st.builds[1].spin * Math.PI / 2 * (0.5 + 0.5 * k) + Math.random() * 0.5, v = 0.4 + Math.random() * 0.45; l.vx = Math.cos(h) * v; l.vz = Math.sin(h) * v; if (Math.hypot(l.x + l.vx * 0.1, l.z + l.vz * 0.1) > 0.15) { l.vx *= -1; l.vz *= -1; } l.lean = Math.random() * 0.15; }
  G.tops = st.builds.map(b => { const t = Tops.make(b); arena.scene.add(t); return t; }); G.arrows = SIDE.map(c => arena.Arrow(new T.Color(c))); G.trails = G.tops.map(t => arena.Trail(t.userData.glow)); G.vis = [0, 0];
  $('dashes').innerHTML = $('meters').innerHTML = ''; hud(true); aimUI();
}
const paintLean = seg('lean', [['0', 'Upright'], ['0.08', 'Slight tilt'], ['0.2', 'Banked']], () => G ? G.launch[G.turn].lean : 0, v => { G.launch[G.turn].lean = +v; paintLean(); });
function aimUI() { $('aim').hidden = G.phase !== 'aim'; if (G.phase !== 'aim') return; const i = G.turn; paintLean(); $('aimtext').innerHTML = `<b style="color:${i ? '#c22a17' : '#1f4fd0'}">${esc(label(i))}: aim ${esc(st.builds[i].name)}</b>Press where it should land, on your side, then drag to set direction and speed.${touch ? '' : ' Arrow keys work too.'}`; }
$('ready').onclick = () => { if (G.phase !== 'aim') return; if (G.turn === 0 && human(1)) { G.turn = 1; aimUI(); return; } countdown(); };
function call(t, keep) { const c = $('call'); c.textContent = t; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); clearTimeout(call.t); if (!keep) call.t = setTimeout(() => { c.textContent = ''; }, 900); }

function countdown() {
  G.phase = 'power'; $('aim').hidden = true; const g = G, n = human(1) ? 2 : 1; G.set = [null, human(1) ? null : 0.74 + 0.24 * +st.level * (0.6 + 0.4 * Math.random())]; G.t0 = performance.now();
  $('meters').innerHTML = [0, 1].slice(0, n).map(i => `<button class="meter" data-i="${i}"><span><em style="font-style:normal;color:${i ? '#c22a17' : '#1f4fd0'}">${esc(label(i))}</em><em style="font-style:normal" class="m">Stop it on yellow</em></span><div class="track"><i></i></div></button>`).join('');
  $('meters').onpointerdown = e => { const b = e.target.closest('.meter'); if (b) lock(+b.dataset.i); };
  $('meters').onclick = e => { const b = e.target.closest('.meter'); if (b) lock(+b.dataset.i); }; // keyboard and assistive tech
  call(n === 2 ? 'Set power' : 'Set power', true); hud(true);
}
const sweep = t => { const p = (t / 1150) % 2; return p < 1 ? p : 2 - p; }; // 0..1..0
function lock(i) { if (!G || G.phase !== 'power' || G.set[i] != null) return; const p = sweep(performance.now() - G.t0); G.set[i] = 1 - Math.min(0.42, Math.max(0, Math.abs(p - 0.82) - 0.045) * 0.75); G.stop = G.stop || []; G.stop[i] = p;
  const m = $('meters').querySelector(`[data-i="${i}"]`); m.querySelector('i').style.left = p * 100 + '%'; m.querySelector('.m').textContent = 'Power ' + Math.round(G.set[i] * 100) + '%'; Sound.click(); if (G.set.every(x => x != null)) fire(); }
function fire() {
  G.phase = 'count'; const g = G; let n = 3; const tick = () => { if (G !== g || g.phase !== 'count') return; if (n) { call(String(n), true); Sound.tick(); n--; setTimeout(tick, 520); return; }
    call('Rip it!'); Sound.tick(true); Sound.launch(); $('meters').innerHTML = ''; g.launch.forEach((l, i) => { l.power = g.set[i]; }); g.arrows.forEach(a => { a.m.visible = false; });
    g.world = P.makeWorld(st.builds, g.launch); g.phase = 'fight'; g.world.bodies.forEach((b, i) => { arena.ring({ x: b.c.x * U, y: b.c.y * U, z: b.c.z * U }, 5, g.tops[i].userData.glow, 0.5, 2.5); });
    $('dashes').innerHTML = [0, 1].filter(human).map(i => `<button data-i="${i}" style="--c:${['#2456dc', '#d4301c'][i]}">Dash<small></small></button>`).join(''); $('dashes').onpointerdown = e => { const b = e.target.closest('button'); if (b) { e.preventDefault(); doDash(+b.dataset.i); } }; $('dashes').onclick = e => { const b = e.target.closest('button'); if (b && e.detail === 0) doDash(+b.dataset.i); }; };
  tick();
}
function doDash(i) { if (G && G.phase === 'fight' && G.world) P.dash(G.world, i); }

$('quit').onclick = () => { clearRound(); G = null; go('garage'); paint(); };
$('go').onclick = startMatch;

let hudT = 0; const touch = matchMedia('(pointer: coarse)').matches;
function hud(build) {
  if (build) [0, 1].forEach(i => { $('p' + i).innerHTML = `<b>${esc(st.builds[i].name || 'Unnamed')}</b><div class="bar" style="--c:${SIDE[i]}"><i></i></div><div class="sub"><span class="rpm"></span><span>Lock <span class="pips">${'<i></i>'.repeat(6)}</span></span></div><div class="pts" aria-label="${G.score[i]} of ${WIN} points">${[0, 1, 2].map(k => `<i class="${k < G.score[i] ? 'on' : ''}"></i>`).join('')}</div>`; });
  [0, 1].forEach(i => { const b = G.world && G.world.bodies[i], el = $('p' + i), full = P.derive(st.builds[i]).w0, w = b ? (b.state === 'burst' ? 0 : Math.abs(b.w)) : 0; el.querySelector('.bar i').style.transform = `scaleX(${b ? Math.min(1, w / full) : 1})`; el.querySelector('.rpm').textContent = b ? Math.round(w * RPM / 10) * 10 + ' rpm' : 'Ready'; [...el.querySelectorAll('.pips i')].forEach((p, k) => { p.className = b && k >= Math.ceil(6 * (1 - Math.min(1, b.wear))) ? 'off' : ''; });
    const q = $('dashes').querySelector(`[data-i="${i}"]`); if (q && b) { const on = b.dash > 0 && b.state === 'spin' && Math.abs(b.w) > b.d.wCrit * 1.25; q.disabled = !on; const key = st.mode === 'two' ? ['A key', 'L key'][i] : 'Space'; q.querySelector('small').textContent = b.dash ? touch ? `${b.dash} left` : `${b.dash} left, ${key}` : 'Used up'; } });
}

const HOT = new T.Color('#ffb45a'), WHITE = new T.Color('#fff2d8');
function events(w) {
  let loud = 0; const at = p => ({ x: p.x * U, y: p.y * U, z: p.z * U });
  for (const e of w.events.splice(0)) {
    const p = at(e.p), glow = e.id != null && G.tops[e.id].userData.glow;
    if (e.type === 'hit') { const k = Math.min(1, e.J / 0.085); if (k > 0.04) { arena.sparks(p, Math.round(4 + 70 * k * k + 12 * k), 24 + 62 * k, k > 0.5 ? WHITE : HOT, null); if (k > loud) loud = k; }
      if (k > 0.22) { arena.ring(p, 3 + 11 * k, WHITE, 0.25 + 0.25 * k, 0.8 + 1.5 * k); arena.flash(p, 260 * k, HOT); arena.kick(k * 0.55); } if (k > 0.5 && !arena.calm) G.stopT = 0.05 + 0.09 * k; }
    else if (e.type === 'wall') { const k = Math.min(1, e.J / 0.05); if (k > 0.1) { arena.sparks(p, 5 + 16 * k, 22 + 24 * k, HOT); Sound.wall(k); arena.kick(k * 0.14); } }
    else if (e.type === 'scrape') arena.sparks(p, 2, 16, HOT);
    else if (e.type === 'click') Sound.click();
    else if (e.type === 'dash') { Sound.dash(); arena.ring(p, 7, glow, 0.4, 3); arena.sparks(p, 34, 46, glow, { x: -e.dir.x, z: -e.dir.z }, 0.35); arena.kick(0.12); }
    else if (e.type === 'burst') { Sound.burst(); arena.shatter(G.tops[e.id], w.bodies[e.id], 0); arena.sparks(p, 200, 110, WHITE); arena.sparks(p, 120, 70, glow); arena.ring(p, 20, WHITE, 0.6, 5); arena.ring(p, 30, glow, 0.9, 3); arena.flash(p, 900, WHITE); arena.kick(1); }
    else if (e.type === 'out') { arena.ring(p, 9, glow, 0.5, 3); arena.sparks(p, 60, 60, glow); arena.kick(0.5); }
  }
  if (loud) Sound.hit(loud);
}
const UP = new T.Vector3(0, 1, 0), nv = new T.Vector3(), q1 = new T.Quaternion(), q2 = new T.Quaternion();
function pose(i, b, dt) {
  const t = G.tops[i], w = Math.abs(b.w), u = t.userData; if (b.state === 'burst') return; nv.set(b.n.x, b.n.y, b.n.z);
  // Past what a screen can show, slow the drawn rotation and blend in a motion-blurred disc.
  const seen = w < 26 ? w : 26 + Math.min(10, (w - 26) * 0.03); G.vis[i] += seen * Math.sign(b.w) * dt; q1.setFromUnitVectors(UP, nv); q2.setFromAxisAngle(UP, G.vis[i]); t.quaternion.copy(q1).multiply(q2);
  t.position.set(b.c.x * U, b.c.y * U, b.c.z * U).addScaledVector(nv, -b.d.hc * U); u.blur.visible = w > 45; u.blur.material.opacity = Math.min(0.62, (w - 45) / 330); u.blur.material.color.copy(u.glow).multiplyScalar(1 + Math.min(0.5, w / 900));
  G.trails[i].push(b.c.x * U, b.c.z * U, Math.min(1, P.len(b.v) / 1.1) * Math.min(1, w / 120), dt);
}
function finish(v) {
  G.phase = 'over'; const how = v.how, pts = v.winner < 0 ? 0 : how === 'stop' ? 1 : 2; if (v.winner >= 0) G.score[v.winner] = Math.min(WIN, G.score[v.winner] + pts);
  call({ stop: 'Spin finish', out: 'Ring out!', burst: 'Burst!', draw: 'Draw' }[how], true); G.slowT = arena.calm ? 0 : how === 'stop' ? 0.5 : 1.3; G.v = { ...v, pts }; const g = G; setTimeout(() => { if (G === g && g.phase === 'over') result(); }, how === 'stop' ? 1700 : 2700);
}
function result() {
  G.phase = 'end'; $('call').textContent = ''; $('dashes').innerHTML = ''; const { winner: w, how, pts } = G.v, [a, b] = G.world.bodies, done = w >= 0 && G.score[w] >= WIN, n = i => esc(st.builds[i].name || 'Unnamed'); hud(true); if (done) Sound.win();
  const why = w < 0 ? 'Both stopped together, so nobody scores.' : { stop: `${n(1 - w)} ran out of spin.`, out: `${n(1 - w)} was knocked into a pocket.`, burst: `${n(1 - w)}'s lock gave way.` }[how] + ` ${pts} point${pts > 1 ? 's' : ''}.`;
  const row = (t, f) => `<tr><th scope="row">${t}</th><td>${f(a)}</td><td>${f(b)}</td></tr>`;
  $('result').innerHTML = `<h2>${w < 0 ? 'Draw' : n(w) + (done ? ' wins the match' : ' wins the round')}</h2><p>${why} Score ${G.score[0]} to ${G.score[1]}, first to ${WIN}.</p><table><thead><tr><th></th><th>${esc(label(0))}</th><th>${esc(label(1))}</th></tr></thead><tbody>${row('Spin left', q => q.state === 'burst' ? 'Burst' : Math.round(Math.abs(q.w) * RPM / 10) * 10 + ' rpm')}${row('Spin stolen', q => Math.round(q.stats.stolen * RPM / 10) * 10 + ' rpm')}${row('Top speed', q => q.stats.top.toFixed(1) + ' m/s')}${row('Lock left', q => Math.max(0, Math.round(100 * (1 - q.wear))) + '%')}</tbody></table><div class="acts"><button class="big" id="next">${done ? 'Rematch' : 'Next round'}</button><button id="tune">Tune in the garage</button></div>`;
  $('result').hidden = false; $('next').onclick = () => { if (done) { G.score = [0, 0]; G.round = 0; } newRound(); }; $('tune').onclick = $('quit').onclick; $('next').focus({ preventScroll: true });
}

/* ---------- aiming ---------- */
let drag = null; const cv = $('stage');
cv.onpointerdown = e => { if (screen === 'garage') { drag = { x: e.clientX }; cv.setPointerCapture(e.pointerId); return; } if (!G || G.phase !== 'aim') { if (G && G.phase === 'power' && !human(1)) lock(0); return; }
  const p = arena.pick(e.clientX, e.clientY); if (!p) return; const l = G.launch[G.turn], s = G.turn ? 1 : -1; let x = s * Math.max(0.03, p.x * s), z = p.z; const r = Math.hypot(x, z), m = Math.min(1, 0.115 / r); l.x = x * m; l.z = z * m; drag = { aim: true }; cv.setPointerCapture(e.pointerId); };
cv.onpointermove = e => { if (!drag) return; if (screen === 'garage') { show && (show.rotation.y += (e.clientX - drag.x) * 0.012); drag.x = e.clientX; return; } if (!drag.aim || !G || G.phase !== 'aim') return; const p = arena.pick(e.clientX, e.clientY); if (!p) return; const l = G.launch[G.turn], dx = p.x - l.x, dz = p.z - l.z, d = Math.hypot(dx, dz); if (d > 0.012) { const v = P.clamp(d * 7, 0.15, 0.95); l.vx = dx / d * v; l.vz = dz / d * v; } };
cv.onpointerup = cv.onpointercancel = () => { drag = null; };
addEventListener('keydown', e => { if (screen !== 'battle' || !G || e.metaKey || e.ctrlKey) return; const k = e.key.toLowerCase();
  if (G.phase === 'aim' && k.startsWith('arrow') && !e.target.closest('input')) { const l = G.launch[G.turn]; let a = Math.atan2(l.vz, l.vx), v = Math.hypot(l.vx, l.vz); if (k === 'arrowleft') a -= 0.12; if (k === 'arrowright') a += 0.12; if (k === 'arrowup') v = Math.min(0.95, v + 0.06); if (k === 'arrowdown') v = Math.max(0.15, v - 0.06); l.vx = Math.cos(a) * v; l.vz = Math.sin(a) * v; e.preventDefault(); return; }
  if (e.repeat || (G.phase !== 'power' && G.phase !== 'fight')) return; const two = st.mode === 'two', i = k === ' ' && !two ? 0 : two && k === 'a' ? 0 : two && k === 'l' ? 1 : -1; if (i < 0) return; e.preventDefault(); G.phase === 'power' ? lock(i) : doDash(i); });

/* ---------- main loop ---------- */
function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; tick(dt, now);
}
function tick(dt, now) {
  layout();
  if (screen === 'garage') { if (show) { if (!drag) show.rotation.y += dt * spinV * cur().spin; show.position.y = 0.02; show.rotation.z = 0; } arena.render(dt); return; }
  let s = 1; if (G.stopT > 0) { G.stopT -= dt; s = 0.06; } else if (G.slowT > 0) { G.slowT -= dt; s = 0.22; }
  if (G.phase === 'aim' || G.phase === 'power' || G.phase === 'count') {
    G.launch.forEach((l, i) => { const t = G.tops[i], hid = G.phase === 'aim' && i > G.turn; t.visible = !hid; G.arrows[i].m.visible = !hid; const v = Math.hypot(l.vx, l.vz) || 1; t.position.set(l.x * U, arena.h(l.x * U, l.z * U) + 2.2 + Math.sin(now / 300 + i) * 0.12, l.z * U); q1.setFromUnitVectors(UP, nv.set(Math.sin(l.lean) * l.vx / v, Math.cos(l.lean), Math.sin(l.lean) * l.vz / v).normalize()); G.vis[i] += dt * (G.phase === 'aim' ? 1.5 : 9) * st.builds[i].spin; t.quaternion.copy(q1).multiply(q2.setFromAxisAngle(UP, G.vis[i])); G.arrows[i].set(l.x * U, l.z * U, l.vx, l.vz); });
    if (G.phase === 'power') { const e = now - G.t0; $('meters').querySelectorAll('.meter').forEach(m => { const i = +m.dataset.i; if (G.set[i] == null) { m.querySelector('i').style.left = sweep(e) * 100 + '%'; if (e > 9000) lock(i); } }); }
    arena.look({ x: 0, y: 1, z: 1, r: 19.5, el: 0.98, az: 0 });
  } else if (G.world) {
    const w = G.world; P.step(w, dt * s); if (G.phase === 'fight' && !human(1)) for (let i = 0; i < Math.round(dt * 50 + Math.random() * 0.9); i++) P.think(w, 1, +st.level); events(w); w.bodies.forEach((b, i) => pose(i, b, dt * s)); Sound.hum(w.bodies.map(b => b.state === 'spin' ? Math.abs(b.w) : 0));
    if (G.phase === 'fight') { const v = P.verdict(w); if (v) finish(v); }
    const alive = w.bodies.filter(b => b.state === 'spin'), c = alive.length ? alive : w.bodies, mx = c.reduce((a, b) => a + b.c.x, 0) / c.length * U, mz = c.reduce((a, b) => a + b.c.z, 0) / c.length * U, far = c.length > 1 ? Math.hypot(c[0].c.x - c[1].c.x, c[0].c.z - c[1].c.z) * U / 2 : 0;
    const loser = G.v && G.v.winner >= 0 && G.phase === 'over' ? w.bodies[1 - G.v.winner] : null;
    if (loser) arena.look({ x: loser.c.x * U * 0.8, y: 1, z: loser.c.z * U * 0.8, r: 11, el: 0.62, az: 0.25 }); else arena.look({ x: mx * 0.6, y: 0.8, z: mz * 0.6 + 0.5, r: Math.max(12.5, Math.min(19, far + 9.5)), el: 0.8, az: arena.calm ? 0 : Math.sin(w.t * 0.16) * 0.3 });
    hudT += dt; if (hudT > 0.07) { hudT = 0; if (G.phase !== 'end') hud(); }
  }
  arena.render(dt * (s < 1 ? Math.max(s, 0.25) : 1));
}
document.addEventListener('visibilitychange', () => { if (document.hidden) Sound.hum([0, 0]); });
const boot = d => { if (d && d.builds) restore(d); go('garage'); paint(); requestAnimationFrame(loop); };
const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => JSON.parse(JSON.stringify(st)));
boot(hot && hot.data);
window.__rip = { st, get G() { return G; }, arena, tick, lock, doDash, P }; // handy in the console
})();
