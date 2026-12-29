/* Builds the 3D model of a top from the same numbers the physics uses. 1 scene unit = 1 cm. */
(function () {
'use strict';
const T = THREE, U = 100;

// Only the metal ring is the true contact outline. The plate above it is cut deeper so the shape reads at a glance.
function outlineShape(d, dir, scale, hole, cut = 1) {
  const s = new T.Shape(), N = 180, top = d.R * U;
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2, full = Phys.radiusAt(d, a * dir) * U, r = Math.max(1.36, top - (top - full) * cut) * scale;
    i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(r, 0);
  }
  s.closePath();
  if (hole) { const h = new T.Path(); h.absarc(0, 0, hole, 0, Math.PI * 2, true); s.holes.push(h); }
  return s;
}
const slab = (shape, depth, bevel = 0.05) => {
  const g = new T.ExtrudeGeometry(shape, { depth: Math.max(0.01, depth - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 40 });
  g.rotateX(-Math.PI / 2); g.translate(0, bevel, 0); return g;
};
const lathe = (pts, n = 48) => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), n);

function insert(d, dir, i) { // the coloured chevron set into each blade
  const s = new T.Shape(), w = Math.PI * 2 / d.lobes, at = u => (i + u) * w, pts = [], inner = 1.32;
  const rad = u => Math.max(1.42, (d.R * U - (d.R - Phys.radiusAt(d, u * w)) * U * 2.1) * 0.86);
  for (let k = 0; k <= 10; k++) { const u = 0.3 + 0.5 * k / 10; pts.push([at(u), rad(u)]); }
  for (let k = 10; k >= 0; k--) { const u = 0.14 + 0.5 * k / 10; pts.push([at(u), inner]); }
  pts.forEach(([a, r], k) => { const x = Math.cos(a) * r, y = Math.sin(a) * r * dir; k ? s.lineTo(x, y) : s.moveTo(x, y); });
  s.closePath(); return s;
}
function gear(r, teeth, depth, hole) {
  const s = new T.Shape(), n = teeth * 4;
  for (let i = 0; i <= n; i++) { const a = (i + 0.5) / n * Math.PI * 2, q = i % 4 < 2 ? r : r - depth; i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(Math.cos(a) * q, Math.sin(a) * q); }
  const h = new T.Path(); h.absarc(0, 0, hole, 0, Math.PI * 2, true); s.holes.push(h); return s;
}

let blurTex;
function blurTexture() {
  if (blurTex) return blurTex;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const dx = (x - 127.5) / 127.5, dy = (y - 127.5) / 127.5, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx), i = (y * 256 + x) * 4;
    const band = 0.55 + 0.45 * Math.sin(r * 60) * Math.sin(r * 23), sweep = 0.6 + 0.4 * Math.pow(0.5 + 0.5 * Math.cos(a * 2 + r * 5), 3);
    im.data[i] = im.data[i + 1] = im.data[i + 2] = 255;
    im.data[i + 3] = r > 1 ? 0 : 255 * Math.min(1, (1 - r) * 14) * Phys.clamp((r - 0.42) * 3, 0, 1) * band * sweep;
  }
  g.putImageData(im, 0, 0); return blurTex = new T.CanvasTexture(c);
}

function glowColor(hex) { // colour for trails and light: never darker than readable on the floor
  const c = new T.Color(hex), h = {}; c.getHSL(h); return new T.Color().setHSL(h.h, h.s < 0.2 ? 0.1 : Math.max(0.75, h.s), Math.max(0.55, Math.min(0.72, h.l)));
}

function make(build) {
  const d = Phys.derive(build), dir = build.spin, H = d.H * U, R = d.R * U;
  const main = new T.MeshPhysicalMaterial({ color: build.color, roughness: 0.28, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.12 });
  const trim = new T.MeshPhysicalMaterial({ color: build.trim, roughness: 0.3, metalness: 0.05, clearcoat: 0.8 });
  const metal = new T.MeshStandardMaterial({ color: '#eef1f8', roughness: 0.26, metalness: 0.82 });
  const dark = new T.MeshStandardMaterial({ color: '#8a8fa3', roughness: 0.36, metalness: 0.8 });
  const rubber = new T.MeshStandardMaterial({ color: '#17171c', roughness: 0.92, metalness: 0 });
  const root = new T.Group(), part = n => { const g = new T.Group(); g.name = n; root.add(g); return g; };
  const put = (g, geo, mat, y = 0) => { const m = new T.Mesh(geo, mat); m.position.y = y; m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };

  const blade = part('blade'), rub = build.rubber / 100;
  put(blade, slab(outlineShape(d, dir, 1, 1.2), 0.42, 0.07), metal, H + 0.12);
  if (rub > 0.04) put(blade, slab(outlineShape(d, dir, 1.012, 1.6), 0.08 + rub * 0.2, 0.03), rubber, H + 0.33 - rub * 0.1);
  put(blade, slab(outlineShape(d, dir, 0.95, 0.95, 2.1), 0.36, 0.08), main, H + 0.52);
  for (let i = 0; i < d.lobes; i++) put(blade, slab(insert(d, dir, i), 0.1, 0.02), trim, H + 0.86);
  put(blade, lathe([[0.95, 0], [1.3, 0], [1.24, 0.12], [1.0, 0.16], [0.95, 0]]), metal, H + 0.86);

  const disc = part('disc'), dr = Phys.lerp(1.15, 1.98, build.spread / 100), dt = 0.2 + build.disc / 36 * 0.26;
  put(disc, slab(gear(dr, 10, 0.1, Phys.lerp(0.4, 1.0, build.spread / 100)), dt, 0.04), dark, H + 0.1 - dt);
  put(disc, slab(gear(Math.min(dr, 1.1), 6, 0.05, 0.3), dt * 0.6, 0.03), metal, H + 0.1 - dt * 0.8);

  const core = part('core');
  put(core, lathe([[0, 0], [0.93, 0], [0.93, 0.42], [0.82, 0.54], [0.5, 0.56], [0, 0.56]]), trim, H + 0.56);
  const star = new T.Shape(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, r = i % 2 ? 0.24 : 0.68; i ? star.lineTo(Math.cos(a) * r, Math.sin(a) * r) : star.moveTo(r, 0); } star.closePath();
  put(core, slab(star, 0.12, 0.03), main, H + 1.1);

  const tip = part('tip'), r = build.tipR / 10, base = Math.min(0.42, H * 0.5), prof = {
    flat: [[0, 0], [r, 0], [r, base * 0.5], [Math.max(r, 0.5), base], [0, base]],
    orbit: [[0, 0], [r * 0.35, 0.01], [r * 0.8, 0.06], [r, 0.16], [r * 0.95, base * 0.7], [Math.max(0.5, r), base], [0, base]],
    ball: [[0, 0], [r * 0.4, 0.03], [r * 0.75, 0.12], [r * 0.95, 0.26], [Math.max(0.4, r), base], [0, base]],
    needle: [[0, 0], [0.05, 0.02], [0.12, 0.12], [0.35, base], [0, base]]
  }[build.tip];
  put(tip, lathe(prof, 32), build.grip > 55 ? rubber : trim);
  put(tip, lathe([[0, 0], [0.62, 0], [0.86, Math.max(0.1, H - base) * 0.6], [0.86, Math.max(0.12, H - base)], [0, Math.max(0.12, H - base)]], 24), main, base);

  const blur = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({ map: blurTexture(), color: glowColor(build.color), transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide }));
  blur.rotation.x = -Math.PI / 2; blur.scale.setScalar(R * 1.02); blur.position.y = H + 1.02; blur.name = 'blur'; blur.visible = false; root.add(blur);
  root.userData = { d, build, H, R, blur, glow: glowColor(build.color) };
  return root;
}
function dispose(g) { g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); g.removeFromParent(); }

/* Small flat icon of a blade, from the same outline. */
function icon(blade, lobes = 3, reach = 5) {
  const d = { blade, lobes, reach: reach / 1000 }, p = [], top = Phys.R0 * 1000 + reach;
  for (let i = 0; i < 90; i++) { const a = i / 90 * Math.PI * 2, r = (top - (top - Phys.radiusAt(d, a) * 1000) * 1.9) * 18.5 / top; p.push((20 + Math.cos(a) * r).toFixed(1) + ' ' + (20 - Math.sin(a) * r).toFixed(1)); }
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M${p.join('L')}Z M27 20a7 7 0 1 0-14 0a7 7 0 1 0 14 0Z"/></svg>`;
}
window.Tops = { make, dispose, icon, glowColor, U };
})();
