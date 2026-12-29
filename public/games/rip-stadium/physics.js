/* Rip Stadium physics. SI units throughout: metres, kilograms, seconds.
   Each top is a symmetric rigid body with a centre of mass c, velocity v, axis n and
   angular momentum L. Precession, nutation, wobble, toppling, tip-driven movement and
   spin stealing all come out of the forces below; none of them is scripted. */
(function (root) {
'use strict';
const G = 9.81, DT = 1 / 2000;

/* ---------- vectors ---------- */
const V = (x, y, z) => ({ x, y, z });
const add = (a, b, s = 1) => V(a.x + b.x * s, a.y + b.y * s, a.z + b.z * s);
const mul = (a, s) => V(a.x * s, a.y * s, a.z * s);
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const cross = (a, b) => V(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
const len = a => Math.hypot(a.x, a.y, a.z);
const norm = a => { const l = len(a) || 1; return V(a.x / l, a.y / l, a.z / l); };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
function rotate(v, k, ang) { // Rodrigues, k is a unit vector
  const c = Math.cos(ang), s = Math.sin(ang), kv = cross(k, v), kd = dot(k, v) * (1 - c);
  return V(v.x * c + kv.x * s + k.x * kd, v.y * c + kv.y * s + k.y * kd, v.z * c + kv.z * s + k.z * kd);
}

/* ---------- stadium ---------- */
const S = {
  R: 0.172,            // wall radius
  cone: 0.19, round: 0.045, // a rounded cone (steady pull to the middle), plus a steeper skirt near the wall
  skirt: 0.135, swell: 0.0065,
  wallTop: 0.05,      // wall height above the bowl edge
  lip: 0.038,          // height of the lip guarding each pocket
  pockets: [Math.PI / 2, Math.PI / 2 + Math.PI * 2 / 3, Math.PI / 2 + Math.PI * 4 / 3],
  pocketHalf: 0.38
};
// Three shallow swells in the floor, lined up with the pockets, keep the tops from settling into a polite orbit.
function height(x, z) {
  const r = Math.hypot(x, z), k = Math.max(0, r - S.skirt);
  return S.cone * (Math.hypot(r, S.round) - S.round) + 1.2 * k * k + S.swell * swell(x, z);
}
const swell = (x, z) => (3 * x * x * z - z * z * z) / (S.R ** 3); // r^3 sin(3a), scaled to 1 at the wall
function surfaceNormal(x, z) {
  const r = Math.hypot(x, z), k = Math.max(0, r - S.skirt), q = r < 1e-6 ? 0 : (S.cone * r / Math.hypot(r, S.round) + 2.4 * k) / r, w = S.swell / S.R ** 3;
  return norm(V(-(q * x + w * 6 * x * z), 1, -(q * z + w * 3 * (x * x - z * z))));
}
function inPocket(x, z) {
  const a = Math.atan2(z, x);
  return S.pockets.some(p => Math.abs(Math.atan2(Math.sin(a - p), Math.cos(a - p))) < S.pocketHalf);
}

/* ---------- blade outlines: u in [0,1) across one lobe, returns 0..1 of the reach ---------- */
const BLADES = {
  fang:   u => u < 0.78 ? Math.pow(u / 0.78, 1.6) : 1 - Math.pow((u - 0.78) / 0.22, 0.8),
  wing:   u => Math.pow(Math.sin(Math.PI * u), 1.5),
  wave:   u => 0.5 - 0.5 * Math.cos(2 * Math.PI * u),
  shield: u => 1 - Math.pow(Math.abs(2 * u - 1), 3) * 0.75,
  saw:    u => u < 0.6 ? u / 0.6 : 1 - (u - 0.6) / 0.4,
  halo:   u => 1 - 0.35 * Math.exp(-Math.pow((u - 0.5) / 0.09, 2))
};
const R0 = 0.0215;
function radiusAt(d, phi) { // phi in the body frame, measured along the direction of spin
  const u = (((phi * d.lobes / (2 * Math.PI)) % 1) + 1) % 1;
  return R0 + d.reach * BLADES[d.blade](u);
}

/* ---------- from a build (what the player tunes) to a rigid body ---------- */
const TIPS = { flat: [1, 0.15], ball: [0.12, 1], needle: [0.03, 0.35], orbit: [0.45, 0.8] };
function derive(b) {
  const reach = b.reach / 1000, H = b.height / 1000 + 0.002, tipR = b.tipR / 1000;
  const lock = b.lock / 100, spread = b.spread / 100, rubber = b.rubber / 100, grip = b.grip / 100;
  const parts = [ // [mass, radius of gyration, height above the tip]
    [0.0165 + reach * 1.1 - rubber * 0.002, 0.0178 + reach * 0.42, H + 0.0045],
    [b.disc / 1000, lerp(0.0085, 0.0185, spread), H + 0.0005],
    [0.006 + lock * 0.007, 0.0065, H + 0.0065],
    [0.004 + tipR * 0.25, 0.0045, H * 0.45]
  ];
  const m = parts.reduce((s, p) => s + p[0], 0);
  const hc = parts.reduce((s, p) => s + p[0] * p[2], 0) / m;
  const I3 = parts.reduce((s, p) => s + p[0] * p[1] * p[1], 0);
  const I1 = parts.reduce((s, p) => s + p[0] * (p[1] * p[1] / 2 + (p[2] - hc) ** 2 + 6e-6), 0);
  const T = TIPS[b.tip];
  const d = {
    m, hc, I3, I1, H, reach, lobes: b.lobes, blade: b.blade, R: R0 + reach,
    flatR: tipR * T[0], ballR: tipR * T[1] * 1.6 + 0.0004,
    mu: 0.07 + grip * 0.24, rubber,
    muHit: 0.1 + rubber * 0.55, e: 0.62 - rubber * 0.4,
    bevel: Math.tan(b.bevel * Math.PI / 180),
    air: 1.05e-10 * (1 + reach * 1000 * 0.2 * Math.sqrt(b.lobes / 3)),
    clip: 0.00055 + lock * 0.0011
  };
  // The launcher delivers fixed energy, so a big flywheel leaves slower but holds more momentum.
  d.w0 = Math.sqrt(2 * 1.7 / (I3 + 3.5e-6));
  d.wCrit = 2 * Math.sqrt(m * G * hc * I1) / I3;
  return d;
}

/* ---------- body ---------- */
function makeBody(build, launch, id) {
  const d = derive(build), dir = build.spin;
  const lean = launch.lean || 0;
  const vh = Math.hypot(launch.vx, launch.vz) || 1;
  // lean tips the axis towards the launch direction
  const n = norm(V(Math.sin(lean) * launch.vx / vh, Math.cos(lean), Math.sin(lean) * launch.vz / vh));
  const w = d.w0 * launch.power * dir;
  return {
    id, d, dir, n, L: mul(n, d.I3 * w),
    c: V(launch.x, height(launch.x, launch.z) + d.hc + 0.02, launch.z), v: V(launch.vx, -0.2, launch.vz),
    ang: id * 1.3, w, w0: Math.abs(w), wear: 0, state: 'spin', contact: false, slip: 0,
    stats: { hits: 0, best: 0, stolen: 0, top: 0 }, dash: 3, dead: 0
  };
}
const omega = b => { // angular velocity from angular momentum
  const { I1, I3 } = b.d; return add(mul(b.L, 1 / I1), b.n, (1 / I3 - 1 / I1) * dot(b.L, b.n));
};
const invI = (b, t) => add(mul(t, 1 / b.d.I1), b.n, (1 / b.d.I3 - 1 / b.d.I1) * dot(t, b.n));

/* Contact between one point of a top and the bowl: spring, damper, Coulomb friction. */
function groundForce(b, rel, W, mu, F, T, k, damp) {
  const p = add(b.c, rel), r = Math.hypot(p.x, p.z);
  if (r > S.R + 0.004) return 0;
  const pen = height(p.x, p.z) - p.y; if (pen <= 0) return 0;
  const ns = surfaceNormal(p.x, p.z), u = add(b.v, cross(W, rel)), un = dot(u, ns);
  const N = clamp(k * pen * ns.y - damp * un, 0, 12);
  const ut = add(u, ns, -un), s = len(ut);
  const f = add(mul(ns, N), ut, -mu * N / (s + 0.03));
  F.x += f.x; F.y += f.y; F.z += f.z;
  const t = cross(rel, f); T.x += t.x; T.y += t.y; T.z += t.z;
  b.slip = Math.max(b.slip, s); return N;
}

function stepBody(b, dt, world) {
  const d = b.d, W = omega(b);
  b.w = dot(b.L, b.n) / d.I3;
  const F = V(0, -d.m * G, 0), T = V(0, 0, 0);
  b.slip = 0;
  if (b.state !== 'out') {
    const ns = surfaceNormal(b.c.x, b.c.z);
    const cosA = dot(ns, b.n), e = add(mul(b.n, cosA), ns, -1), sinA = len(e), eh = sinA > 1e-7 ? mul(e, 1 / sinA) : V(1, 0, 0);
    // A flat tip rides on its edge once it tilts; a ball tip rolls to one side.
    const edge = sinA / (sinA + 0.05), off = d.flatR * edge + d.ballR * sinA;
    const N = groundForce(b, add(mul(b.n, -d.hc), eh, off), W, d.mu, F, T, 2600, 9);
    if (N > 0) { // flat patch scrubbing against the floor
      const tq = -Math.sign(b.w) * d.mu * N * (d.flatR * (1 - edge) * 0.66 + d.ballR * 0.12) * Math.min(1, Math.abs(b.w) / 6);
      T.x += b.n.x * tq; T.y += b.n.y * tq; T.z += b.n.z * tq;
    }
    b.contact = N > 0;
    // Blade edge scraping the floor when the top leans too far.
    const Nr = groundForce(b, add(mul(b.n, d.H - d.hc), eh, d.R * 0.97), W, 0.06, F, T, 2600, 9);
    b.scrape = Nr > 0.02;
    if (b.scrape && world && ((world.k = (world.k || 0) + 1) % 40 === 0) && Math.abs(b.w) > 40)
      world.events.push({ type: 'scrape', p: add(add(b.c, b.n, d.H - d.hc), eh, d.R), id: b.id });
  }
  const drag = -d.air * b.w * Math.abs(b.w) * 1e1 - 1.2e-7 * b.w;
  T.x += b.n.x * drag; T.y += b.n.y * drag; T.z += b.n.z * drag;
  const ax = dot(b.L, b.n), perp = add(b.L, b.n, -ax);
  b.L = add(add(b.L, perp, -5 * dt), T, dt); // -5: air and bearing damping of nutation
  b.v = add(b.v, F, dt / d.m); b.v = mul(b.v, 1 - 0.25 * dt);
  b.c = add(b.c, b.v, dt);
  const l = len(b.L); if (l > 1e-12) b.n = norm(rotate(b.n, mul(b.L, 1 / l), l / d.I1 * dt)); // exact free precession
  if (b.n.y < 0.05) { b.n = norm(V(b.n.x, 0.05, b.n.z)); b.L = mul(b.L, 0.99); }
  b.ang += b.w * dt;
}

/* Rigid impulse at a point, with restitution and friction. b2 may be null for the wall. */
function impulse(a, b, p, n, e, mu) {
  const ra = add(p, a.c, -1), rb = b && add(p, b.c, -1);
  let u = add(a.v, cross(omega(a), ra)); if (b) u = add(u, add(b.v, cross(omega(b), rb)), -1);
  const un = dot(u, n); if (un <= 0) return null; // n points from a to b
  const K = t => {
    let k = 1 / a.d.m + dot(cross(invI(a, cross(ra, t)), ra), t);
    if (b) k += 1 / b.d.m + dot(cross(invI(b, cross(rb, t)), rb), t); return k;
  };
  const J = (1 + e) * un / K(n);
  let ut = add(u, n, -un); const s = len(ut); let jt = 0;
  if (s > 1e-6) { ut = mul(ut, 1 / s); jt = Math.min(mu * J, s / K(ut)); }
  const P = add(mul(n, J), ut, jt), la = dot(a.L, a.n), lb = b ? dot(b.L, b.n) : 0;
  a.v = add(a.v, P, -1 / a.d.m); a.L = add(a.L, cross(ra, P), -1);
  if (b) { b.v = add(b.v, P, 1 / b.d.m); b.L = add(b.L, cross(rb, P)); }
  return { J, un, dA: dot(a.L, a.n) - la, dB: b ? dot(b.L, b.n) - lb : 0 };
}
function energy(b) {
  const W = omega(b); return 0.5 * b.d.m * dot(b.v, b.v) + 0.5 * dot(W, b.L);
}

function outline(b, dx, dz) { // radius and outward normal of the blade in world direction (dx,dz)
  const psi = Math.atan2(-dz, dx), phi = (psi - b.ang) * b.dir, h = 0.02;
  const R = radiusAt(b.d, phi), g = clamp((radiusAt(b.d, phi + h) - radiusAt(b.d, phi - h)) / (2 * h) / R, -0.55, 0.55) * 0.36 * b.dir;
  // direction of increasing psi is (-sin psi, -cos psi) in (x,z)
  return { R, g: Math.abs(g), n: norm(V(dx + g * Math.sin(psi), b.d.bevel, dz + g * Math.cos(psi))) };
}

function collide(world, a, b) {
  const dx = b.c.x - a.c.x, dz = b.c.z - a.c.z, dist = Math.hypot(dx, dz);
  if (dist > a.d.R + b.d.R || dist < 1e-6) return;
  const ya = a.c.y + (a.d.H + 0.004 - a.d.hc) * a.n.y, yb = b.c.y + (b.d.H + 0.004 - b.d.hc) * b.n.y;
  if (Math.abs(ya - yb) > 0.014) return;
  const ux = dx / dist, uz = dz / dist, A = outline(a, ux, uz), B = outline(b, -ux, -uz);
  const pen = A.R + B.R - dist; if (pen <= 0) return;
  const n = norm(add(A.n, B.n, -1)), p = V(a.c.x + ux * (A.R - pen / 2), (ya + yb) / 2, a.c.z + uz * (A.R - pen / 2));
  const e0 = energy(a) + energy(b), sa = Math.abs(a.w), sb = Math.abs(b.w);
  const hit = impulse(a, b, p, n, (a.d.e + b.d.e) / 2, Math.max(a.d.muHit, b.d.muHit) * 0.5 + (a.d.muHit + b.d.muHit) * 0.25);
  const ma = a.d.m, mb = b.d.m, push = Math.min(pen, 0.002) * 0.5;
  a.c.x -= ux * push * 2 * mb / (ma + mb); a.c.z -= uz * push * 2 * mb / (ma + mb);
  b.c.x += ux * push * 2 * ma / (ma + mb); b.c.z += uz * push * 2 * ma / (ma + mb);
  if (!hit) return;
  const lost = Math.max(0, e0 - energy(a) - energy(b));
  a.w = dot(a.L, a.n) / a.d.I3; b.w = dot(b.L, b.n) / b.d.I3;
  const ga = Math.abs(a.w) - sa, gb = Math.abs(b.w) - sb;
  if (ga > 0) a.stats.stolen += ga; if (gb > 0) b.stats.stolen += gb;
  // Every jolt works the lock loose. A steep blade flank lands a sharper jolt than a smooth rim.
  wearLock(world, a, hit.J * 0.01 * (0.4 + 3.8 * B.g)); wearLock(world, b, hit.J * 0.01 * (0.4 + 3.8 * A.g));
  a.stats.hits++; b.stats.hits++;
  a.stats.best = Math.max(a.stats.best, lost); b.stats.best = Math.max(b.stats.best, lost);
  world.events.push({ type: 'hit', p, n, J: hit.J, E: lost, v: hit.un });
}
function wearLock(world, b, jolt) {
  const over = jolt - b.d.clip * 0.05; if (over <= 0 || b.state !== 'spin') return;
  const was = Math.floor(b.wear * 6); b.wear += over / (b.d.clip * 2.5);
  if (Math.floor(b.wear * 6) > was) world.events.push({ type: 'click', id: b.id, p: b.c });
  if (b.wear >= 1) finish(world, b, 'burst');
}
function finish(world, b, how) {
  if (b.state !== 'spin') return; b.state = how; b.dead = world.t;
  world.events.push({ type: how, id: b.id, p: V(b.c.x, b.c.y, b.c.z), v: b.v });
}

function walls(world, b) {
  const r = Math.hypot(b.c.x, b.c.z); if (r + b.d.R < S.R || b.state === 'out') return;
  const ux = b.c.x / r, uz = b.c.z / r, edge = height(ux * S.R, uz * S.R), o = outline(b, ux, uz);
  if (r > S.R - 0.004) { finish(world, b, 'out'); b.state = 'out'; return; }
  const pen = r + o.R - S.R; if (pen <= 0) return;
  const vr = b.v.x * ux + b.v.z * uz, low = b.c.y - b.d.hc;
  if (low > edge + S.wallTop) return;                                   // flying over the wall
  if (inPocket(b.c.x, b.c.z) && (b.over || (vr > 0 && vr * vr / 2 > G * Math.max(0, edge + S.lip - b.c.y)))) { b.over = true; return; }
  b.over = false;
  const p = V(ux * S.R, b.c.y + b.d.H + 0.004 - b.d.hc, uz * S.R), hit = impulse(b, null, p, norm(add(V(ux, 0, uz), add(o.n, V(ux, o.n.y, uz), -1), 0.15)), 0.45, 0.1 + b.d.rubber * 0.15);
  b.c.x -= ux * Math.min(pen, 0.002); b.c.z -= uz * Math.min(pen, 0.002);
  if (hit && hit.J > 0.004) world.events.push({ type: 'wall', p, J: hit.J, id: b.id });
}

/* Dash: trade spin energy for speed. Nothing is free, so it costs revolutions. It leads the target. */
const DASH_V = 1.05;
function dash(world, id) {
  const b = world.bodies[id], o = world.bodies[1 - id];
  if (!b || b.dash <= 0 || b.state !== 'spin' || Math.abs(b.w) < b.d.wCrit * 1.25) return false;
  const gap = Math.hypot(o.c.x - b.c.x, o.c.z - b.c.z), lead = Math.min(0.25, gap / DASH_V);
  const dir = norm(V(o.c.x + o.v.x * lead - b.c.x, 0, o.c.z + o.v.z * lead - b.c.z)), nv = V(dir.x * DASH_V, b.v.y, dir.z * DASH_V);
  const spent = Math.max(0.02, 0.5 * b.d.m * (dot(nv, nv) - dot(b.v, b.v))) * 1.5;
  const w2 = Math.sqrt(Math.max(0, b.w * b.w - 2 * spent / b.d.I3));
  b.L = add(b.L, b.n, (w2 * Math.sign(b.w) - b.w) * b.d.I3); b.v = nv; b.dash--; b.dashed = world.t;
  world.events.push({ type: 'dash', id, p: b.c, dir }); return true;
}
/* The computer dashes when it is close, level and spinning well. skill 0..1 */
function think(world, id, skill) {
  const b = world.bodies[id], o = world.bodies[1 - id]; if (!b.dash || o.state !== 'spin' || world.t < 1.5) return false;
  if (world.t - (b.dashed || 0) < 2.2 - skill) return false;
  const gap = Math.hypot(o.c.x - b.c.x, o.c.z - b.c.z), level = o.n.y < 0.97 ? 1.5 : 1;
  return gap < 0.075 + 0.06 * skill && Math.random() < (0.01 + 0.05 * skill) * level && dash(world, id);
}

function makeWorld(builds, launches) {
  return { t: 0, acc: 0, events: [], bodies: builds.map((b, i) => makeBody(b, launches[i], i)), over: false };
}
function step(world, time) {
  world.acc += time;
  while (world.acc >= DT) {
    world.acc -= DT; world.t += DT;
    const [a, b] = world.bodies;
    for (const q of world.bodies) if (q.state !== 'burst') stepBody(q, DT, world);
    if (a.state === 'spin' && b.state === 'spin') collide(world, a, b);
    for (const q of world.bodies) {
      if (q.state === 'burst') continue; walls(world, q);
      q.stats.top = Math.max(q.stats.top, Math.hypot(q.v.x, q.v.z));
      if (q.state === 'out' && q.c.y < q.d.hc - 0.027) { q.c.y = q.d.hc - 0.027; q.v = mul(q.v, 0.98); q.v.y = 0; }
      if (q.state === 'spin' && (Math.abs(q.w) < 14 || (q.n.y < 0.6 && q.scrape && Math.abs(q.w) < q.d.wCrit * 0.8))) finish(world, q, 'stop');
    }
  }
}
/* null while undecided; otherwise {winner: 0|1|-1, how} */
function verdict(world) {
  const [a, b] = world.bodies, A = a.state !== 'spin', B = b.state !== 'spin';
  if (!A && !B) return null;
  if (A && B && Math.abs(a.dead - b.dead) < 0.05) return { winner: -1, how: 'draw' };
  const loser = !B ? a : !A ? b : a.dead < b.dead ? a : b;
  return { winner: 1 - loser.id, how: loser.state };
}

root.Phys = { S, G, DT, R0, V, add, mul, dot, cross, norm, len, clamp, lerp, height, surfaceNormal, inPocket, BLADES, radiusAt, derive, makeWorld, step, verdict, dash, think, omega };
if (typeof module !== 'undefined') module.exports = root.Phys;
})(typeof window !== 'undefined' ? window : globalThis);
