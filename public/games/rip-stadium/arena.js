/* Scene, stadium, camera, particles and the glow pass. */
(function () {
'use strict';
const T = THREE, U = 100, S = Phys.S, R = S.R * U;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand = (a, b) => a + Math.random() * (b - a);

function Arena(canvas) {
  const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.autoClear = true;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 1, 400);
  const BG = { garage: new T.Color('#ffd21f'), battle: new T.Color('#1c0d2b') };
  scene.background = BG.garage.clone();

  /* reflections: a small studio of light panels */
  { const room = new T.Scene(); room.background = new T.Color('#8d86a0');
    const panel = (c, k, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k * 0.6), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
    panel('#fff', 9, 6, 6, 2, 9, 2); panel('#ffe2b8', 5, 3, 9, 9, 3, 3); panel('#cfd6ff', 5, 3, 9, -9, 3, -2); panel('#fff', 3, 8, 1.4, 0, 2, -9); panel('#ffb0a0', 2, 8, 2, 0, 1, 9);
    const p = new T.PMREMGenerator(gl); scene.environment = p.fromScene(room, 0.03).texture; p.dispose(); }

  const hemi = new T.HemisphereLight('#fff6e6', '#5a3f7a', 0.7); scene.add(hemi);
  const sun = new T.DirectionalLight('#fff3dd', 2.4); sun.position.set(-14, 34, 16); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 5, far: 80 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; scene.add(sun);
  const flash = new T.PointLight('#ffd9a0', 0, 40, 1.6); scene.add(flash);

  /* ---------- garage pedestal ---------- */
  const garage = new T.Group(); scene.add(garage);
  { const g = new T.Mesh(new T.LatheGeometry([[0, -1.5], [4.3, -1.5], [4.3, -1.1], [3.95, -0.9], [3.95, -0.12], [3.8, 0], [0, 0]].map(p => new T.Vector2(...p)), 72), new T.MeshStandardMaterial({ color: '#5a35a0', roughness: 0.4, envMapIntensity: 0.6 })); g.receiveShadow = true; g.castShadow = true; garage.add(g);
    const ring = new T.Mesh(new T.RingGeometry(3.25, 3.42, 72), new T.MeshStandardMaterial({ color: '#ff5a3c', roughness: 0.5, envMapIntensity: 0.5 })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.01; ring.receiveShadow = true; garage.add(ring);
    const fl = new T.Mesh(new T.CircleGeometry(60, 48), new T.ShadowMaterial({ opacity: 0.22 })); fl.rotation.x = -Math.PI / 2; fl.position.y = -1.5; fl.receiveShadow = true; garage.add(fl); }

  /* ---------- stadium ---------- */
  const stadium = new T.Group(); scene.add(stadium);
  const h = (x, z) => Phys.height(x / U, z / U) * U;
  { const NR = 40, NA = 144, pos = [], uv = [], idx = [];
    for (let i = 0; i <= NR; i++) for (let j = 0; j <= NA; j++) { const r = i / NR * R, a = j / NA * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r; pos.push(x, h(x, z), z); uv.push(0.5 + x / R / 2, 0.5 - z / R / 2); }
    for (let i = 0; i < NR; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + NA + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); x.translate(512, 512);
    const disc = (r, f) => { x.fillStyle = f; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); }, ring = (r, w, f) => { x.strokeStyle = f; x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); };
    disc(512, '#4a2a7d'); disc(402, '#55318f'); ring(402, 7, '#ff5a3c'); disc(210, '#48297a'); ring(210, 4, '#a98be0');
    S.pockets.forEach(p => { x.save(); x.rotate(p); // chevrons pointing at each pocket
      for (let k = 0; k < 3; k++) { x.strokeStyle = ['#7a56ba', '#a98be0', '#ffd21f'][k]; x.lineWidth = 15; x.lineJoin = 'miter'; x.beginPath(); const q = 262 + k * 40; x.moveTo(q, -58); x.lineTo(q + 34, 0); x.lineTo(q, 58); x.stroke(); }
      x.restore(); x.save(); x.rotate(p + Math.PI / 3); x.fillStyle = '#6b45aa'; for (let k = -3; k <= 3; k++) { x.save(); x.rotate(k * 0.1); x.fillRect(424, -5, 60, 10); x.restore(); } x.restore(); });
    disc(58, '#ffd21f'); disc(40, '#48297a'); ring(20, 6, '#ffd21f');
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.05, side: T.DoubleSide, envMapIntensity: 0.55 })); m.receiveShadow = true; stadium.add(m);

    // wall segments between the pockets, each an extruded arc that follows the rim
    const half = S.pocketHalf, wallTop = 3.2;
    S.pockets.forEach((p, n) => {
      const a0 = p + half, a1 = S.pockets[(n + 1) % 3] - half + (n === 2 ? Math.PI * 2 : 0), K = 40;
      const arc = (r1, r2, y0, y1, mat, shadow) => { const P = [], I = [];
        for (let i = 0; i <= K; i++) { const a = a0 + (a1 - a0) * i / K, e = Math.min(1, Math.min(i, K - i) / 4), c = Math.cos(a), s = Math.sin(a), b = h(c * R, s * R), top = b + y0 + (y1 - y0) * (0.35 + 0.65 * Math.sin(e * Math.PI / 2)); for (const [r, y] of [[r1, b + y0], [r1, top], [r2, top], [r2, b + y0]]) P.push(c * r, y, s * r); }
        for (let i = 0; i < K; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4; I.push(a, b, a + 4, b, b + 4, a + 4); }
        for (const o of [0, K * 4]) I.push(o, o + 1, o + 2, o, o + 2, o + 3);
        let g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g = g.toNonIndexed(); g.computeVertexNormals(); const m = new T.Mesh(g, mat); m.castShadow = shadow; m.receiveShadow = true; stadium.add(m); };
      arc(R, R + 1.5, -1.4, 0.7, new T.MeshStandardMaterial({ color: '#f04a2e', roughness: 0.4, envMapIntensity: 0.4, side: T.DoubleSide }), true);
      arc(R + 0.35, R + 0.75, 0.6, wallTop, new T.MeshStandardMaterial({ color: '#cdbcff', roughness: 0.1, transparent: true, opacity: 0.2, envMapIntensity: 0.6, side: T.DoubleSide, depthWrite: false }), false);
      // pocket: raised lip and a dark tray outside it
      const tray = new T.Mesh(new T.RingGeometry(R + 0.1, R + 6.6, 24, 1, -p - half, half * 2), new T.MeshStandardMaterial({ color: '#0a0312', roughness: 0.9, envMapIntensity: 0.1, side: T.DoubleSide })); tray.rotation.x = -Math.PI / 2; tray.position.y = -2.82; tray.receiveShadow = true; stadium.add(tray);
      const lip = new T.Mesh(new T.TorusGeometry(R + 0.15, 0.2, 10, 30, half * 2), new T.MeshStandardMaterial({ color: '#ffd21f', roughness: 0.35, emissive: '#ffb000', emissiveIntensity: 0.25, envMapIntensity: 0.4 })); lip.rotation.set(-Math.PI / 2, 0, -p - half); lip.position.y = h(Math.cos(p) * R, Math.sin(p) * R) + 0.05; stadium.add(lip);
    });
    // outer body: rounded triangle with the pockets at its corners
    const sh = new T.Shape(), N = 120; const rad = a => R + 5.2 + 2.6 * Math.cos(3 * (a - Math.PI / 2));
    for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, r = rad(a); i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(r, 0); }
    const base = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 1.6, bevelSize: 0.5, bevelThickness: 0.5, bevelSegments: 3 }), new T.MeshStandardMaterial({ color: '#4a2482', roughness: 0.5, envMapIntensity: 0.4 })); base.rotation.x = Math.PI / 2; base.position.y = -3.4; base.receiveShadow = true; stadium.add(base);
    const ped = new T.Mesh(new T.CircleGeometry(140, 48), new T.MeshStandardMaterial({ color: '#2b1244', roughness: 0.95, envMapIntensity: 0.15 })); ped.rotation.x = -Math.PI / 2; ped.position.y = -6; ped.receiveShadow = true; stadium.add(ped);
    for (let i = 0; i < 3; i++) { const q = new T.Mesh(new T.RingGeometry(34 + i * 11, 34.6 + i * 11, 90), new T.MeshBasicMaterial({ color: ['#6b2f86', '#4c2166', '#371849'][i] })); q.rotation.x = -Math.PI / 2; q.position.y = -5.95; stadium.add(q); }
  }

  /* ---------- sparks: stretched lines that fall, bounce and fade ---------- */
  const MAX = 700, sp = Array.from({ length: MAX }, () => ({ life: 0 })); let sNext = 0;
  const sg = new T.BufferGeometry(), sP = new Float32Array(MAX * 6), sC = new Float32Array(MAX * 6);
  sg.setAttribute('position', new T.BufferAttribute(sP, 3)); sg.setAttribute('color', new T.BufferAttribute(sC, 3));
  const sm = new T.LineSegments(sg, new T.LineBasicMaterial({ vertexColors: true, blending: T.AdditiveBlending, transparent: true, depthWrite: false })); sm.frustumCulled = false; scene.add(sm);
  function sparks(p, n, speed, color, dir, spread = 1) {
    for (let i = 0; i < n; i++) { const s = sp[sNext = (sNext + 1) % MAX], a = Math.random() * 7, k = speed * rand(0.25, 1.1);
      s.x = p.x; s.y = p.y; s.z = p.z; s.vx = Math.cos(a) * k * spread + (dir ? dir.x * k : 0); s.vz = Math.sin(a) * k * spread + (dir ? dir.z * k : 0); s.vy = rand(0.15, 0.9) * k;
      s.life = s.max = rand(0.25, 0.75); s.r = color.r; s.g = color.g; s.b = color.b; s.k = rand(1.5, 4); }
  }
  function moveSparks(dt) {
    for (let i = 0; i < MAX; i++) { const s = sp[i], o = i * 6; if (s.life <= 0) { if (sC[o] || sC[o + 1] || sC[o + 2]) sC.fill(0, o, o + 6); continue; }
      s.life -= dt; s.vy -= 160 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; const q = Math.hypot(s.x, s.z), f = q < R ? h(s.x, s.z) + 0.05 : -6; if (s.y < f) { s.y = f; s.vy = Math.abs(s.vy) * 0.45; s.vx *= 0.7; s.vz *= 0.7; }
      const k = Math.max(0, s.life / s.max), b = s.k * k, L = 0.022; sP[o] = s.x; sP[o + 1] = s.y; sP[o + 2] = s.z; sP[o + 3] = s.x - s.vx * L; sP[o + 4] = s.y - s.vy * L; sP[o + 5] = s.z - s.vz * L;
      sC[o] = s.r * b; sC[o + 1] = s.g * b; sC[o + 2] = s.b * b; sC[o + 3] = s.r * b * 0.1; sC[o + 4] = s.g * b * 0.05; sC[o + 5] = s.b * b * 0.1; }
    sg.attributes.position.needsUpdate = sg.attributes.color.needsUpdate = true;
  }

  /* ---------- shock rings ---------- */
  const rings = Array.from({ length: 8 }, () => { const m = new T.Mesh(new T.RingGeometry(0.93, 1, 64), new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); m.visible = false; scene.add(m); return { m, t: 1, d: 1, s: 1, k: 1 }; }); let rNext = 0;
  function ring(p, size, color, d = 0.4, k = 2) { const r = rings[rNext = (rNext + 1) % 8]; r.m.position.set(p.x, p.y + 0.1, p.z); const n = Phys.surfaceNormal(p.x / U, p.z / U); r.m.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(n.x, n.y, n.z)); r.t = 0; r.d = d; r.s = size; r.k = k; r.c = color; r.m.visible = true; }

  /* ---------- floor trails ---------- */
  const TL = 46;
  function Trail(color) { const g = new T.BufferGeometry(), P = new Float32Array(TL * 6), C = new Float32Array(TL * 6), I = []; for (let i = 0; i < TL - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setIndex(I);
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, blending: T.AdditiveBlending, transparent: true, depthWrite: false, side: T.DoubleSide })); m.frustumCulled = false; scene.add(m); const pts = []; let acc = 0;
    return { m, push(x, z, k, dt) { acc += dt; if (acc > 0.014 || !pts.length) { acc = 0; pts.unshift({ x, z, k }); if (pts.length > TL) pts.pop(); }
      for (let i = 0; i < TL; i++) { const p = pts[Math.min(i, pts.length - 1)], q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(0, Math.min(i - 1, pts.length - 1))]; let dx = o.x - q.x, dz = o.z - q.z; const l = Math.hypot(dx, dz) || 1, f = 1 - i / TL, w = (0.1 + 0.42 * p.k) * f; dx *= w / l; dz *= w / l;
        const y = (Math.hypot(p.x, p.z) < R ? h(p.x, p.z) : -2.8) + 0.07; P.set([p.x - dz, y, p.z + dx, p.x + dz, y, p.z - dx], i * 6); const b = f * f * (0.25 + 1.5 * p.k); for (let j = 0; j < 2; j++) C.set([color.r * b, color.g * b, color.b * b], i * 6 + j * 3); }
      g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; }, kill() { g.dispose(); m.material.dispose(); m.removeFromParent(); } }; }

  /* ---------- parts thrown by a burst ---------- */
  let debris = [];
  function shatter(top, body, heading) {
    for (const g of [...top.children]) { if (g.name === 'blur') { g.visible = false; continue; } const wp = new T.Vector3(), wq = new T.Quaternion(); g.getWorldPosition(wp); g.getWorldQuaternion(wq); scene.add(g); g.position.copy(wp); g.quaternion.copy(wq);
      const a = Math.random() * 7, k = rand(16, 42); debris.push({ g, v: new T.Vector3(Math.cos(a) * k + body.v.x * 50, rand(28, 62), Math.sin(a) * k + body.v.z * 50), w: new T.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(), s: rand(8, 24) }); }
  }
  function moveDebris(dt) { for (const d of debris) { d.v.y -= 150 * dt; d.g.position.addScaledVector(d.v, dt); const p = d.g.position, r = Math.hypot(p.x, p.z), f = r < R ? h(p.x, p.z) + 0.4 : -5.5; if (p.y < f && d.v.y < 0) { p.y = f; d.v.y *= -0.42; d.v.x *= 0.72; d.v.z *= 0.72; d.s *= 0.6; } d.g.rotateOnWorldAxis(d.w, d.s * dt); } }

  /* ---------- aiming arrows ---------- */
  function Arrow(color) { const s = new T.Shape([[0, -0.42], [3, -0.42], [3, -1.1], [4.6, 0], [3, 1.1], [3, 0.42], [0, 0.42]].map(p => new T.Vector2(...p))); const m = new T.Mesh(new T.ShapeGeometry(s), new T.MeshBasicMaterial({ color: color.clone().multiplyScalar(1.5), side: T.DoubleSide, transparent: true, opacity: 0.95, depthTest: false })); m.rotation.order = 'YXZ'; m.renderOrder = 5; scene.add(m);
    return { m, set(x, z, vx, vz) { const sp = Math.hypot(vx, vz), a = Math.atan2(vz, vx); m.position.set(x + Math.cos(a) * 3.2, h(x, z) + 1.6, z + Math.sin(a) * 3.2); m.rotation.set(-Math.PI / 2, -a, 0); m.scale.set(0.45 + sp * 1.1, 1, 1); }, kill() { m.geometry.dispose(); m.material.dispose(); m.removeFromParent(); } }; }

  /* ---------- glow pass ---------- */
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), qs = new T.Scene(), qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; qs.add(quad);
  const vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', sh = (u, f) => new T.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: 'varying vec2 v;' + f, depthTest: false, depthWrite: false });
  const mBright = sh({ t: { value: null } }, 'uniform sampler2D t;void main(){vec3 c=min(texture2D(t,v).rgb,vec3(12.));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(1.25,2.6,l),1.);}');
  const mBlur = sh({ t: { value: null }, d: { value: new T.Vector2() } }, 'uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.38).rgb+texture2D(t,v-d*1.38).rgb)*.316;c+=(texture2D(t,v+d*3.23).rgb+texture2D(t,v-d*3.23).rgb)*.07;gl_FragColor=vec4(c,1.);}');
  const mMix = sh({ t: { value: null }, b: { value: null }, b2: { value: null }, k: { value: 0 } }, `uniform sampler2D t,b,b2;uniform float k;
    void main(){vec2 q=v-.5;vec2 o=q*k*.02;vec3 c=vec3(texture2D(t,v+o).r,texture2D(t,v).g,texture2D(t,v-o).b);c+=texture2D(b,v).rgb*.75+texture2D(b2,v).rgb*.6;c*=1.-dot(q,q)*.55;
    c=mix(c,1.-exp(-(c-.7)/.3)*.3,step(.7,c));c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));gl_FragColor=vec4(c,1.);}`);
  let rt, r1, r2, r3, r4, W = 1, H = 1, ratio = Math.min(2, devicePixelRatio || 1);
  function size() {
    W = canvas.clientWidth || 1; H = canvas.clientHeight || 1; gl.setPixelRatio(ratio); gl.setSize(W, H, false); cam.aspect = W / H;
    [rt, r1, r2, r3, r4].forEach(r => r && r.dispose()); const w = Math.round(W * ratio), q = Math.round(H * ratio), o = { type: T.HalfFloatType, depthBuffer: false };
    rt = new T.WebGLRenderTarget(w, q, { type: T.HalfFloatType, samples: 4 }); r1 = new T.WebGLRenderTarget(w >> 2 || 1, q >> 2 || 1, o); r2 = r1.clone(); r3 = new T.WebGLRenderTarget(w >> 4 || 1, q >> 4 || 1, o); r4 = r3.clone();
  }
  const pass = (m, to) => { quad.material = m; gl.setRenderTarget(to); gl.render(qs, qc); };
  const blur = (a, b, n) => { for (let i = 0; i < n; i++) { mBlur.uniforms.t.value = a.texture; mBlur.uniforms.d.value.set(1 / a.width, 0); pass(mBlur, b); mBlur.uniforms.t.value = b.texture; mBlur.uniforms.d.value.set(0, 1 / a.height); pass(mBlur, a); } };

  /* ---------- camera: frames a sphere inside the part of the screen the panels leave free ---------- */
  const view = { x: 0, y: 1, z: 0, r: 5, az: 0, el: 0.5 }, goal = { ...view }; let free = null, fr = { x: 0, y: 0, w: 1, h: 1 }, shake = 0, zap = 0, snap = true;
  function look(o, now) { Object.assign(goal, o); if (now) snap = true; }
  function frame(dt) {
    const k = snap ? 1 : 1 - Math.exp(-dt * 3.2); for (const i in view) view[i] += (goal[i] - view[i]) * k;
    const f = free || { x: 0, y: 0, w: W, h: H }, q = snap ? 1 : 1 - Math.exp(-dt * 7); for (const i in fr) fr[i] += (f[i] - fr[i]) * q; snap = false;
    const t = Math.tan(cam.fov * Math.PI / 360), dist = view.r * H / (Math.min(fr.w, fr.h * 1.12) * t); shake *= Math.exp(-dt * 7);
    const s = calm ? 0 : shake, ce = Math.cos(view.el); cam.position.set(view.x + Math.sin(view.az) * ce * dist + rand(-s, s), view.y + Math.sin(view.el) * dist + rand(-s, s), view.z + Math.cos(view.az) * ce * dist + rand(-s, s)); cam.lookAt(view.x, view.y, view.z);
    cam.setViewOffset(W, H, W / 2 - (fr.x + fr.w / 2), H / 2 - (fr.y + fr.h / 2), W, H); cam.updateMatrixWorld();
  }

  let mode = 'garage', slow = 0;
  function setMode(m) { mode = m; garage.visible = m === 'garage'; stadium.visible = m !== 'garage'; hemi.intensity = m === 'garage' ? 1.0 : 0.25; sun.intensity = m === 'garage' ? 2.3 : 1.35; gl.toneMappingExposure = 1; snap = true; }
  function render(dt) {
    if (canvas.clientWidth !== W || canvas.clientHeight !== H) size();
    scene.background.copy(BG[mode === 'garage' ? 'garage' : 'battle']);
    flash.intensity *= Math.exp(-dt * 14); zap *= Math.exp(-dt * 6); moveSparks(dt); moveDebris(dt);
    for (const r of rings) if (r.m.visible) { r.t += dt / r.d; if (r.t >= 1) { r.m.visible = false; continue; } const e = 1 - (1 - r.t) ** 3; r.m.scale.setScalar(0.3 + r.s * e); r.m.material.color.copy(r.c).multiplyScalar(r.k * (1 - r.t)); }
    frame(dt);
    if (mode === 'garage') { gl.setRenderTarget(null); gl.render(scene, cam); return; }
    gl.setRenderTarget(rt); gl.render(scene, cam); mBright.uniforms.t.value = rt.texture; pass(mBright, r1); blur(r1, r2, 2);
    mBlur.uniforms.t.value = r1.texture; mBlur.uniforms.d.value.set(1 / r1.width, 0); pass(mBlur, r3); blur(r3, r4, 3);
    mMix.uniforms.t.value = rt.texture; mMix.uniforms.b.value = r1.texture; mMix.uniforms.b2.value = r3.texture; mMix.uniforms.k.value = calm ? 0 : zap; pass(mMix, null);
    // slow devices: drop resolution instead of frames
    if (dt > 0.03) { if (++slow > 50 && ratio > 0.8) { ratio = Math.max(0.75, ratio * 0.75); slow = 0; size(); } } else slow = Math.max(0, slow - 0.5);
  }
  const ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 1, 0), -2);
  function pick(cx, cy) { const b = canvas.getBoundingClientRect(), v = new T.Vector2((cx - b.left) / b.width * 2 - 1, 1 - (cy - b.top) / b.height * 2), o = new T.Vector3(); ray.setFromCamera(v, cam); return ray.ray.intersectPlane(plane, o) && { x: o.x / U, z: o.z / U }; }

  size(); setMode('garage');
  return { scene, cam, setMode, render, look, pick, sparks, ring, Trail, Arrow, shatter, h, calm,
    set free(f) { free = f; }, get size() { return { W, H }; },
    flash(p, k, c) { if (calm) k *= 0.3; flash.position.set(p.x, p.y + 1.5, p.z); flash.color.copy(c); flash.intensity = Math.max(flash.intensity, k); },
    kick(k) { shake = Math.min(1.1, shake + k); zap = Math.min(1, zap + k); },
    sweep() { debris.forEach(d => Tops.dispose(d.g)); debris = []; } };
}
window.Arena = Arena;
})();
