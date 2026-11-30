// GAYFOLK: Pride City — Berlín (Alemania). Barrio LGTBIQ+ principal: Schöneberg (Nollendorfplatz).
// Todo procedural. Cada landmark se monta con un «Kit» que fusiona las piezas en muy pocas mallas:
// el color va por vértice y solo hay una malla por tipo de material (mate, metal, cristal, luz nocturna…).
// Sin efectos al importar.

const PI = Math.PI, TAU = PI * 2;

// ---------- paleta ----------
const C = {
  sand: '#dccba6', sandD: '#c2b08a', sandL: '#eadcbc', stone: '#cfc6b2', stoneD: '#b0a792', stoneL: '#e1dacb',
  old: '#a89c86', oldD: '#8a7f6c', soot: '#6a6257', concrete: '#b9bbbd', concD: '#8f9296', concL: '#dcdcd8',
  steel: '#74858a', steelG: '#5c7d74', dark: '#23262c', glass: '#2c4157', white: '#f4f2ec',
  brick: '#a8523a', brickD: '#8a4230', tile: '#b5533c', granite: '#9c5c4c', bronze: '#5a4a34',
  yellow: '#f6c915', red: '#d22c2c', pink: '#f28cb8', black: '#17181c',
  grass: '#6fae52', grassD: '#5c9a46', leaf: '#5f9440', leaf2: '#86b24e', leaf3: '#a9c85c', bush: '#4b8040', trunk: '#5e4632',
  pave: '#cbc6ba', pave2: '#b1ada3', gravel: '#d9cca8', wood: '#7a5536', green: '#2f5d46',
};
const RAINBOW = ['#e40303', '#ff8c00', '#ffed00', '#008026', '#24408e', '#732982'];

// ---------- cachés de módulo ----------
const MATS = new Map(), GEOS = new Map(), COLS = new Map();
const PLAIN = { key: '', o: {} };
// material especial: S(color, {rough, metal, night, em, ei, op, side})
function S(c, o = {}) {
  if (o.night && !o.em) o = { ...o, em: c };
  return { c, o, key: JSON.stringify(o) };
}
function matFor(T, sp) {
  let m = MATS.get(sp.key);
  if (!m) {
    const o = sp.o, p = { color: '#ffffff', vertexColors: true, roughness: o.rough ?? 0.85, metalness: o.metal ?? 0, flatShading: true };
    if (o.night) { p.emissive = o.em; p.emissiveIntensity = 0 }                 // el motor lo enciende de noche
    else if (o.em) { p.emissive = o.em; p.emissiveIntensity = o.ei ?? 0.3 }
    if (o.op) { p.transparent = true; p.opacity = o.op; p.depthWrite = false }
    if (o.side) p.side = T.DoubleSide;
    m = new T.MeshStandardMaterial(p); m.userData.night = !!o.night; MATS.set(sp.key, m);
  }
  return m;
}
function geo(key, make) { let g = GEOS.get(key); if (!g) { g = make(); if (g.index) g = g.toNonIndexed(); GEOS.set(key, g) } return g }
function rgb(T, c) { let v = COLS.get(c); if (!v) { const k = new T.Color(c); v = [k.r, k.g, k.b]; COLS.set(c, v) } return v }
// generador pseudoaleatorio determinista
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 } }

const GOLD = S('#f2c230', { metal: 0.55, rough: 0.35, em: '#6b4c00', ei: 0.35 });
const COPPER = S('#5fb096', { metal: 0.25, rough: 0.6 });
const LAMP = S('#ffe9a8', { night: true, em: '#ffd070' });
const WIN = S('#31475e', { night: true, em: '#ffd98a', rough: 0.4 });       // ventana que se enciende de noche
const NEON = RAINBOW.map(c => S(c, { night: true, em: c, rough: 0.5 }));
const NEONPINK = S('#ff5fb0', { night: true, em: '#ff3fa0' });

// ---------- Kit ----------
class Kit {
  constructor(T) {
    this.T = T; this.parts = new Map(); this.base = null;
    this.M = new T.Matrix4(); this.M2 = new T.Matrix4(); this.Q = new T.Quaternion(); this.E = new T.Euler();
    this.P = new T.Vector3(); this.S = new T.Vector3(); this.V = new T.Vector3(); this.A = new T.Vector3(); this.B = new T.Vector3(); this.UP = new T.Vector3(0, 1, 0);
  }
  // transformación base para las piezas siguientes (subconjuntos girados/inclinados/escalados)
  at(x = 0, y = 0, z = 0, ry = 0, rz = 0, s = 1, rx = 0) {
    const T = this.T; this.base = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(s, s, s)); return this;
  }
  reset() { this.base = null; return this }
  _push(sp, g, M) {
    let c; if (typeof sp === 'string') { c = sp; sp = PLAIN } else c = sp.c;
    let part = this.parts.get(sp.key); if (!part) this.parts.set(sp.key, part = { pos: [], col: [], sp });
    if (this.base) M = this.M2.multiplyMatrices(this.base, M);
    const a = g.attributes.position.array, V = this.V, k = rgb(this.T, c), pos = part.pos, col = part.col;
    for (let i = 0; i < a.length; i += 3) { V.set(a[i], a[i + 1], a[i + 2]).applyMatrix4(M); pos.push(V.x, V.y, V.z); col.push(k[0], k[1], k[2]) }
  }
  put(c, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    if (g.index) g = g.toNonIndexed();
    this.Q.setFromEuler(this.E.set(rx, ry, rz, 'YXZ')); this.M.compose(this.P.set(x, y, z), this.Q, this.S.set(sx, sy, sz));
    this._push(c, g, this.M);
  }
  // caja con base en y
  box(c, w, h, d, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) { const T = this.T; this.put(c, geo('box', () => new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)), x, y, z, rx, ry, rz, w, h, d) }
  // cilindro / tronco de cono con base en y
  cyl(c, rt, rb, h, x = 0, y = 0, z = 0, seg = 8, ry = 0) {
    const T = this.T, q = (rt / rb).toFixed(3);
    this.put(c, geo('cyl' + seg + '_' + q, () => new T.CylinderGeometry(rt / rb, 1, 1, seg).translate(0, 0.5, 0)), x, y, z, 0, ry, 0, rb, h, rb);
  }
  cone(c, r, h, x, y, z, seg = 8, ry = 0) { const T = this.T; this.put(c, geo('cone' + seg, () => new T.ConeGeometry(1, 1, seg).translate(0, 0.5, 0)), x, y, z, 0, ry, 0, r, h, r) }
  // esfera low-poly centrada
  ball(c, r, x, y, z, sx = 1, sy = 1, sz = 1, det = 1) { const T = this.T; this.put(c, geo('ico' + det, () => new T.IcosahedronGeometry(1, det)), x, y, z, 0, 0, 0, r * sx, r * sy, r * sz) }
  // viga entre dos puntos
  beam(c, a, b, t = 0.4, t2 = t) {
    const T = this.T; this.A.set(a[0], a[1], a[2]); this.B.set(b[0], b[1], b[2]); const L = this.A.distanceTo(this.B); if (L < 1e-4) return;
    this.P.copy(this.A).add(this.B).multiplyScalar(0.5); this.V.copy(this.B).sub(this.A).normalize();
    this.Q.setFromUnitVectors(this.UP, this.V); this.M.compose(this.P, this.Q, this.S.set(t, L, t2));
    this._push(c, geo('cbox', () => new T.BoxGeometry(1, 1, 1)), this.M);
  }
  // tubo entre dos puntos
  tube(c, a, b, r = 0.2, seg = 6) {
    const T = this.T; this.A.set(a[0], a[1], a[2]); this.B.set(b[0], b[1], b[2]); const L = this.A.distanceTo(this.B); if (L < 1e-4) return;
    this.P.copy(this.A).add(this.B).multiplyScalar(0.5); this.V.copy(this.B).sub(this.A).normalize();
    this.Q.setFromUnitVectors(this.UP, this.V); this.M.compose(this.P, this.Q, this.S.set(r, L, r));
    this._push(c, geo('ccyl' + seg, () => new T.CylinderGeometry(1, 1, 1, seg)), this.M);
  }
  // tronco de pirámide rectangular con base en y
  frustum(c, w, d, w2, d2, h, x = 0, y = 0, z = 0, ry = 0) {
    const T = this.T, a = w / 2, b = d / 2, e = Math.max(w2 / 2, 0.001), f = Math.max(d2 / 2, 0.001);
    const v = [[-a, 0, b], [a, 0, b], [a, 0, -b], [-a, 0, -b], [-e, h, f], [e, h, f], [e, h, -f], [-e, h, -f]], p = [];
    [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7], [3, 2, 1, 0]].forEach(q => [0, 1, 2, 0, 2, 3].forEach(i => p.push(...v[q[i]])));
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); this.put(c, g, x, y, z, 0, ry);
  }
  // polígono extruido en el plano XY (grosor centrado en z)
  poly(c, pts, depth, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) {
    const T = this.T, sh = new T.Shape(); pts.forEach((p, i) => i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1])); sh.closePath();
    this.put(c, new T.ExtrudeGeometry(sh, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2), x, y, z, rx, ry, rz, s, s, 1);
  }
  // frontón / tejado a dos aguas con cumbrera a lo largo de Z local
  gable(c, w, h, d, x = 0, y = 0, z = 0, ry = 0) { this.poly(c, [[-w / 2, 0], [w / 2, 0], [0, h]], d, x, y, z, ry) }
  _arch(s, cx, w, h, pointed) {
    const r = w / 2; s.lineTo(cx - r, 0);
    if (pointed) { const hs = Math.max(h - 0.866 * w, 0.2); s.lineTo(cx - r, hs); s.absarc(cx + r, hs, w, PI, PI * 2 / 3, true); s.absarc(cx - r, hs, w, PI / 3, 0, true) }
    else { const hs = Math.max(h - r, 0.1); s.lineTo(cx - r, hs); s.absarc(cx, hs, r, PI, 0, true) }
    s.lineTo(cx + r, 0);
  }
  // panel con forma de arco (ventana o puerta), mira a +Z local, base en y
  arch(c, w, h, x, y, z, ry = 0, pointed = false, depth = 0.2, seg = 5) {
    const T = this.T, g = geo('arch' + [w, h, pointed, depth, seg].join('_'), () => { const s = new T.Shape(); s.moveTo(-w / 2, 0); this._arch(s, 0, w, h, pointed); s.closePath(); return new T.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: seg }).translate(0, 0, -depth / 2) });
    this.put(c, g, x, y, z, 0, ry);
  }
  // muro con vanos en arco hasta el suelo; holes: [{x,w,h,pointed}] ordenados por x
  archWall(c, w, h, d, holes, x = 0, y = 0, z = 0, ry = 0, seg = 6) {
    const T = this.T, s = new T.Shape(); s.moveTo(-w / 2, 0); holes.forEach(o => this._arch(s, o.x, o.w, o.h, o.pointed));
    s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.closePath();
    this.put(c, new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: seg }).translate(0, 0, -d / 2), x, y, z, 0, ry);
  }
  // sólido de revolución; pts: [[r,y],...] de abajo arriba
  lathe(c, pts, x = 0, y = 0, z = 0, seg = 12, phi0 = 0, phiL = TAU) {
    const T = this.T; this.put(c, new T.LatheGeometry(pts.map(p => new T.Vector2(Math.max(p[0], 0.001), p[1])), seg, phi0, phiL), x, y, z);
  }
  // rectángulo plano que mira a +Z local, base en y (2 triángulos: ventanas, pintura mural)
  quad(c, w, h, x, y, z, ry = 0, rz = 0) { const T = this.T; this.put(c, geo('quad', () => new T.PlaneGeometry(1, 1).translate(0, 0.5, 0)), x, y, z, 0, ry, rz, w, h, 1) }
  // disco plano que mira a +Z local, centrado (a0/aL para sectores)
  disc(c, r, x, y, z, ry = 0, seg = 16, a0 = 0, aL = TAU) { const T = this.T; this.put(c, geo('circ' + [seg, a0, aL].join('_'), () => new T.CircleGeometry(1, seg, a0, aL)), x, y, z, 0, ry, 0, r, r, 1) }
  // rueda/tambor con eje en X o Z, centrado
  drum(c, r, t, x, y, z, axis = 'z', seg = 12) { const T = this.T; this.put(c, geo('drum' + seg, () => new T.CylinderGeometry(1, 1, 1, seg).rotateX(PI / 2)), x, y, z, 0, axis === 'x' ? PI / 2 : 0, 0, r, r, t) }
  // toro; plano XZ por defecto (flat=true) o plano XY mirando a +Z
  ring(c, r, tr, x, y, z, flat = true, seg = 16, ry = 0, arc = TAU) { const T = this.T; this.put(c, new T.TorusGeometry(r, tr, 4, seg, arc), x, y, z, flat ? -PI / 2 : 0, ry) }
  // bóveda de medio cañón con eje en X, base en y
  vault(c, r, len, x, y, z, seg = 8, sy = 1) { const T = this.T; this.put(c, geo('vault' + seg, () => new T.CylinderGeometry(1, 1, 1, seg, 1, false, -PI / 2, PI).rotateZ(-PI / 2).rotateX(-PI / 2)), x, y, z, 0, 0, 0, len, r * sy, r) }

  // ----- mobiliario común -----
  // tilo: copa ovalada en tres volúmenes
  tree(x, z, s = 1, y = 0) {
    const h = 3.6 * s; this.cyl(C.trunk, 0.24 * s, 0.4 * s, h + 1, x, y, z, 5);
    this.ball(C.leaf, 2.7 * s, x, y + h + 2.2 * s, z, 1, 1.15, 1, 0); this.ball(C.leaf2, 2.1 * s, x + 0.7 * s, y + h + 4.3 * s, z - 0.4 * s, 1, 1.1, 1, 0); this.ball(C.leaf3, 1.3 * s, x - 0.5 * s, y + h + 6.0 * s, z + 0.3 * s, 1, 1.1, 1, 0);
  }
  bush(x, z, s = 1, c = C.bush) { this.ball(c, 1.2 * s, x, 0.7 * s, z, 1.2, 0.75, 1, 0) }
  // farola berlinesa de fundición con farol
  lamp(x, z, y = 0, h = 4.6) {
    this.cyl(C.green, 0.2, 0.34, 0.8, x, y, z, 6); this.cyl(C.green, 0.09, 0.13, h - 0.8, x, y + 0.8, z, 5);
    this.cyl(LAMP, 0.36, 0.26, 0.7, x, y + h, z, 6); this.cone(C.green, 0.5, 0.35, x, y + h + 0.7, z, 6);
  }
  bench(x, z, ry = 0, y = 0) {
    this.box(C.wood, 2.2, 0.12, 0.6, x, y + 0.45, z, ry); this.box(C.wood, 2.2, 0.5, 0.1, x - Math.sin(ry) * 0.28, y + 0.62, z - Math.cos(ry) * 0.28, ry); this.box(C.dark, 1.9, 0.45, 0.4, x, y, z, ry);
  }
  // bandera de franjas horizontales en mástil; ondea hacia +X local
  flag(x, z, cols, y = 0, h = 8, ry = 0, fw = 3, fh = 2) {
    this.cyl(C.white, 0.08, 0.11, h, x, y, z, 5); const b = fh / cols.length;
    cols.forEach((c, i) => this.box(c, fw, b, 0.08, x + Math.cos(ry) * (fw / 2 + 0.1), y + h - 0.2 - (i + 1) * b, z - Math.sin(ry) * (fw / 2 + 0.1), ry));
  }
  // franjas arcoíris pintadas en el suelo (a lo largo de X local)
  rainbow(x, z, w, band = 1, ry = 0, y = 0.13) { RAINBOW.forEach((c, i) => { const o = (i - 2.5) * band; this.box(c, w, 0.05, band, x + Math.sin(ry) * o, y, z + Math.cos(ry) * o, ry) }) }
  done() {
    const T = this.T, g = new T.Group();
    this.parts.forEach(part => {
      const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(part.pos, 3)); bg.setAttribute('color', new T.Float32BufferAttribute(part.col, 3));
      bg.computeVertexNormals(); bg.computeBoundingSphere();
      const m = matFor(T, part.sp), mesh = new T.Mesh(bg, m); if (m.userData.night) mesh.userData.night = true; if (m.transparent) mesh.renderOrder = 2; g.add(mesh);
    });
    return g;
  }
}

// =====================================================================
// 1. NOLLENDORFPLATZ (spawn) — estación elevada de metro con cúpula arcoíris
// =====================================================================
function buildNolle(T) {
  const k = new Kit(T), zc = -15, yd = 6.6;
  k.box(C.pave, 58, 0.12, 58, 0, 0, 0);
  k.box(C.pave2, 58, 0.02, 1.2, 0, 0.12, 28.4); k.box(C.pave2, 1.2, 0.02, 58, -28.4, 0.12, 0); k.box(C.pave2, 1.2, 0.02, 58, 28.4, 0.12, 0);
  k.cyl(C.pave2, 9, 9, 0.03, 0, 0.12, 4, 24); k.cyl(C.gravel, 7.8, 7.8, 0.03, 0, 0.14, 4, 24);
  k.rainbow(0, 15, 22, 1.1);                                                           // paso arcoíris de la plaza
  // --- viaducto de acero sobre pilas de piedra ---
  [-27, -17.5, 17.5, 27].forEach(x => { k.box(C.sandD, 2.6, 0.6, 8, x, 0, zc); k.box(C.sand, 2.2, yd - 1, 7.2, x, 0.6, zc); k.box(C.sandD, 2.8, 0.5, 8, x, yd - 0.5, zc) });
  k.box(C.steelG, 58, 0.45, 9, 0, yd, zc);
  [-1, 1].forEach(s => {
    const z = zc + s * 4.4;
    [-1, 1].forEach(e => {
      const x0 = e * 12.2, x1 = e * 29, n = 7, dx = (x1 - x0) / n;
      k.beam(C.steelG, [x0, yd + 0.6, z], [x1, yd + 0.6, z], 0.3, 0.3); k.beam(C.steelG, [x0, yd + 2.3, z], [x1, yd + 2.3, z], 0.3, 0.3);
      for (let i = 0; i <= n; i++) { const x = x0 + i * dx; k.box(C.steelG, 0.22, 1.7, 0.22, x, yd + 0.6, z); if (i < n) k.beam(C.steelG, [x, yd + (i % 2 ? 2.3 : 0.6), z], [x + dx, yd + (i % 2 ? 0.6 : 2.3), z], 0.16) }
      // arcos de celosía bajo el tablero
      k.beam(C.steelG, [e * 18.8, yd - 0.5, z], [e * 22.5, yd - 2.2, z], 0.3); k.beam(C.steelG, [e * 22.5, yd - 2.2, z], [e * 25.7, yd - 0.5, z], 0.3);
    });
  });
  [-1.9, -0.6, 0.6, 1.9].forEach(z => k.box(C.dark, 58, 0.14, 0.14, 0, yd + 0.45, zc + z));
  // --- edificio de la estación (planta baja de piedra) ---
  k.box(C.sandD, 24.6, 1, 15.4, 0, 0, -14.5);
  k.archWall(C.sand, 24, yd + 0.4, 1.2, [-9.2, 9.2].map(x => ({ x, w: 3.6, h: 4.8 })), 0, 0, -7.4);
  k.box(C.sand, 24, yd + 0.4, 13.6, 0, 0, -14.9); k.box(C.dark, 3.6, 4.6, 0.3, -9.2, 0.1, -8); k.box(C.dark, 3.6, 4.6, 0.3, 9.2, 0.1, -8);
  [-9.2, 9.2].forEach(x => { k.box(WIN, 2.6, 2.2, 0.1, x, 0.3, -7.8); k.box(C.steelG, 3.6, 0.2, 0.3, x, 2.7, -7.6) });
  k.box(C.sandL, 24.8, 0.5, 15.8, 0, yd + 0.4, -14.5);
  [-12, -6.4, 6.4, 12].forEach(x => k.box(C.sandL, 0.9, yd + 0.4, 0.4, x * 0.985, 0, -6.75));
  // --- nave de andenes: acero y cristal con bóveda ---
  const hy = yd + 0.9;
  k.box(C.glass, 31, 4.4, 9.4, 0, hy, zc); k.box(C.steelG, 31.4, 0.5, 9.8, 0, hy, zc); k.box(C.steelG, 31.4, 0.45, 9.8, 0, hy + 4.4, zc);
  for (let i = 0; i <= 12; i++) { const x = -15.5 + i * 31 / 12; [-1, 1].forEach(s => k.box(C.steelG, 0.28, 4.4, 0.22, x, hy, zc + s * 4.72)) }
  [-1, 1].forEach(s => { k.box(S('#3e5a73', { night: true, em: '#ffe2a0', rough: 0.3 }), 30.6, 1.5, 0.06, 0, hy + 2.4, zc + s * 4.74); k.box(C.steelG, 31, 0.16, 0.24, 0, hy + 2.3, zc + s * 4.74) });
  k.vault('#8fa39c', 4.9, 31.4, 0, hy + 4.85, zc, 8, 0.62); k.box(C.glass, 31.5, 0.5, 2.2, 0, hy + 7.45, zc); k.box(C.steelG, 31.8, 0.2, 2.6, 0, hy + 7.95, zc);
  [-15.6, 15.6].forEach(x => { k.box(C.dark, 0.2, 3.6, 6.6, x, hy + 0.5, zc) });                                // bocas de la nave
  // tren amarillo saliendo hacia el este
  const tx = 21.5, ty = yd + 0.6, tz = zc - 1.25;
  k.box(C.yellow, 13.4, 2.5, 2.5, tx, ty + 0.5, tz); k.box('#d9dadb', 13, 0.3, 2.2, tx, ty + 3, tz); k.box(C.dark, 12.6, 0.5, 2.1, tx, ty, tz);
  k.box(C.glass, 12.4, 0.95, 2.56, tx, ty + 1.75, tz); k.box(C.glass, 0.1, 1.1, 1.8, tx + 6.72, ty + 1.7, tz);
  for (let i = 0; i < 3; i++) k.box(C.yellow, 1.3, 2.3, 2.6, tx - 4.4 + i * 4.4, ty + 0.6, tz);
  [-0.6, 0.6].forEach(z => k.box(LAMP, 0.1, 0.3, 0.4, tx + 6.73, ty + 0.9, tz + z * 1.4));
  // --- torre de entrada con la cúpula arcoíris ---
  const bz = -9.5, bh = 12.2;
  k.archWall(C.sandL, 10, bh, 1, [{ x: 0, w: 4.6, h: 5.6 }], 0, 0, bz + 4.5); k.box(C.sandL, 10, bh, 9, 0, 0, bz - 0.5); k.box(C.dark, 4.6, 5.4, 0.3, 0, 0.1, bz + 3.8);
  k.box(WIN, 3.6, 2.6, 0.1, 0, 0.3, bz + 4.0); k.box(C.steelG, 4.6, 0.22, 0.3, 0, 3.1, bz + 4.2); k.box(C.steelG, 0.2, 3, 0.3, 0, 0.1, bz + 4.2);
  [-1, 1].forEach(s => { k.box(C.sand, 1.5, bh + 0.6, 1.5, s * 4.6, 0, bz + 4.6); k.cyl(C.steelG, 0.55, 0.75, 1.2, s * 4.6, bh + 0.6, bz + 4.6, 6); k.ball(C.steelG, 0.5, s * 4.6, bh + 2.1, bz + 4.6) });
  k.box(C.sand, 10.6, 0.6, 10.6, 0, bh, bz); k.arch(WIN, 3, 3.6, 0, 7.4, bz + 5.06, 0, false, 0.12); k.ring(C.sand, 1.5, 0.2, 0, 9.5, bz + 5.1, false, 12, 0, PI);
  [-1, 1].forEach(s => k.arch(WIN, 2.4, 3.4, s * 5.06, 7.4, bz, s * PI / 2, false, 0.12));
  // neón arcoíris sobre la puerta
  [0, 2, 4].forEach((ci, i) => k.ring(NEON[ci === 4 ? 5 : ci], 2.75 + i * 0.36, 0.12, 0, 3.3, bz + 5.15, false, 14, 0, PI));
  // triángulo rosa de granito y placa de bronce (memoria de las víctimas homosexuales del nazismo)
  k.poly('#e58aa6', [[-1.05, 1.8], [1.05, 1.8], [0, 0]], 0.16, 3.55, 2.5, bz + 5.08); k.box(C.bronze, 1.5, 0.7, 0.1, 3.55, 1.5, bz + 5.06);
  // tambor + cúpula de gajos de colores
  k.cyl(C.sandL, 5.3, 5.6, 1.4, 0, bh + 0.6, bz, 12); k.cyl(C.steelG, 5.5, 5.5, 0.35, 0, bh + 2, bz, 12);
  const dy = bh + 2.35, prof = [[5.2, 0], [5.1, 1.3], [4.6, 2.8], [3.7, 4.2], [2.5, 5.3], [1.3, 6], [0.75, 6.3]];
  for (let i = 0; i < 12; i++) k.lathe(S(RAINBOW[i % 6], { night: true, em: RAINBOW[i % 6], rough: 0.35, metal: 0.1 }), prof, 0, dy, bz, 1, i * TAU / 12, TAU / 12);
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12; for (let j = 0; j < prof.length - 1; j++) k.tube(C.white, [Math.sin(a) * prof[j][0] * 1.01, dy + prof[j][1], bz + Math.cos(a) * prof[j][0] * 1.01], [Math.sin(a) * prof[j + 1][0] * 1.01, dy + prof[j + 1][1], bz + Math.cos(a) * prof[j + 1][0] * 1.01], 0.11, 4) }
  k.cyl(C.white, 0.95, 1.05, 0.3, 0, dy + 6.2, bz, 8); k.cyl(LAMP, 0.7, 0.7, 1.3, 0, dy + 6.5, bz, 8); k.cone(C.steelG, 1, 1.5, 0, dy + 7.8, bz, 8); k.cyl(C.steelG, 0.05, 0.08, 2.4, 0, dy + 9.2, bz, 4); k.ball(GOLD, 0.3, 0, dy + 10.2, bz);
  // --- plaza: columna de anuncios, estela arcoíris, quiosco, banderas, tilos ---
  k.cyl(C.concD, 1.2, 1.2, 0.4, -20, 0, 5, 10); k.cyl('#e9e2cf', 1.05, 1.05, 3, -20, 0.4, 5, 10); k.cyl(C.green, 1.25, 1.25, 0.3, -20, 3.4, 5, 10); k.cone(C.green, 1.1, 0.9, -20, 3.7, 5, 10); k.ball(C.green, 0.22, -20, 4.7, 5);
  ['#ff5fa2', '#3fb6e8', '#ffd23f', '#7b52c7', '#3fc27a'].forEach((c, i) => { const a = i * TAU / 5 + 0.3; k.quad(c, 1.0, 1.5 + (i % 2) * 0.5, -20 + Math.sin(a) * 1.07, 0.9, 5 + Math.cos(a) * 1.07, a) });
  k.cyl(C.concD, 0.9, 1, 0.5, 20, 0, 5, 8); RAINBOW.forEach((c, i) => k.cyl(S(c, { night: true, em: c, rough: 0.5 }), 0.55, 0.62, 0.72, 20, 0.5 + (5 - i) * 0.72, 5, 8)); k.cone(C.concD, 0.58, 0.5, 20, 4.82, 5, 8);
  // quiosco de currywurst con toldo a rayas
  k.box('#c8463c', 4.4, 2.7, 3, -19.5, 0, 17); k.box(C.dark, 3.6, 1.1, 0.1, -19.5, 1.2, 18.52); k.box(LAMP, 3.4, 0.9, 0.06, -19.5, 1.3, 18.5); k.box(C.white, 4.8, 0.25, 3.4, -19.5, 2.7, 17);
  for (let i = 0; i < 7; i++) k.box(i % 2 ? C.white : '#e23a3a', 0.66, 0.1, 1.5, -21.5 + i * 0.667, 2.5, 19.2, 0, 0.25);
  k.box(NEONPINK, 2.6, 0.45, 0.12, -19.5, 3.05, 18.2); k.cyl(C.white, 0.5, 0.5, 0.06, -16, 1.05, 19.5, 8); k.cyl(C.dark, 0.06, 0.06, 1.05, -16, 0, 19.5, 4);
  k.flag(-15.6, -4, RAINBOW, 0, 9, 0); k.flag(12.6, -4, RAINBOW, 0, 9, 0);
  [[-25, -2], [-25, 11], [-25, 25], [25, -2], [25, 11], [25, 25], [-12, 26.5], [14, 26.5]].forEach((p, i) => { k.cyl(C.pave2, 1.3, 1.3, 0.05, p[0], 0.12, p[1], 8); k.tree(p[0], p[1], 0.95 + (i % 3) * 0.12) });
  [[-10.5, 9], [10.5, 9], [-18, 26], [20, 20]].forEach(p => k.lamp(p[0], p[1]));
  k.bench(20, 12, -PI / 2); k.bench(-20, 10.5, PI / 2); k.bench(8, 27, PI);
  return k.done();
}

// =====================================================================
// 2. PUERTA DE LA CUADRIGA — puerta neoclásica de seis pilas con carro de cuatro caballos
// =====================================================================
function horse(k, x, y, z, phase) {
  k.box(COPPER, 0.75, 0.95, 2.3, x, y + 1.35, z);                                         // cuerpo
  k.beam(COPPER, [x, y + 2.0, z + 0.9], [x, y + 3.25, z + 1.55], 0.6, 0.7); k.beam(COPPER, [x, y + 3.3, z + 1.4], [x, y + 2.85, z + 2.25], 0.42, 0.5); // cuello y cabeza
  k.box(COPPER, 0.12, 0.3, 0.12, x - 0.16, y + 3.5, z + 1.35); k.box(COPPER, 0.12, 0.3, 0.12, x + 0.16, y + 3.5, z + 1.35);
  k.beam(COPPER, [x, y + 2.2, z - 1.1], [x, y + 1.2, z - 1.75], 0.22);                                              // cola
  [-0.24, 0.24].forEach(s => { k.beam(COPPER, [x + s, y + 1.4, z - 0.9], [x + s, y, z - 1.0], 0.22); });
  if (phase) { k.beam(COPPER, [x - 0.24, y + 1.4, z + 0.9], [x - 0.24, y + 0.9, z + 1.6], 0.22); k.beam(COPPER, [x - 0.24, y + 0.9, z + 1.6], [x - 0.24, y + 0.35, z + 1.35], 0.2); k.beam(COPPER, [x + 0.24, y + 1.4, z + 0.9], [x + 0.24, y, z + 0.95], 0.22) }
  else { k.beam(COPPER, [x + 0.24, y + 1.4, z + 0.9], [x + 0.24, y + 0.9, z + 1.6], 0.22); k.beam(COPPER, [x + 0.24, y + 0.9, z + 1.6], [x + 0.24, y + 0.35, z + 1.35], 0.2); k.beam(COPPER, [x - 0.24, y + 1.4, z + 0.9], [x - 0.24, y, z + 0.95], 0.22) }
}
function buildPuerta(T) {
  const k = new Kit(T), gz = -3, H = 12.6;
  k.box(C.pave, 58, 0.12, 58, 0, 0, 0);
  for (let i = -3; i <= 3; i++) k.box(C.pave2, 0.5, 0.02, 58, i * 8, 0.12, 0); k.box(C.pave2, 58, 0.02, 0.5, 0, 0.12, 12); k.box(C.pave2, 58, 0.02, 0.5, 0, 0.12, 22);
  const col = (x, z, r, h, y = 0) => { k.box(C.sandD, r * 2.5, 0.35, r * 2.5, x, y, z); k.cyl(C.sandL, r * 0.84, r, h - 1, x, y + 0.35, z, 10); k.cyl(C.sand, r * 1.2, r * 0.86, 0.35, x, y + h - 0.65, z, 10); k.box(C.sand, r * 2.5, 0.3, r * 2.5, x, y + h - 0.3, z) };
  // seis pilas con columnas dóricas delante y detrás
  const xs = [-14.6, -9.1, -3.7, 3.7, 9.1, 14.6];
  xs.forEach(x => { k.box(C.sand, 1.7, H, 8.4, x, 0, gz); k.box(C.sandD, 2, 0.7, 8.8, x, 0, gz); col(x, gz + 5.3, 0.95, H); col(x, gz - 5.3, 0.95, H); k.box(C.sandL, 1.3, 2.4, 0.1, x, 6.5, gz + 4.26) });
  // entablamento con triglifos, cornisa y ático escalonado
  k.box(C.sand, 32.6, 1.3, 13, 0, H, gz); k.box(C.sandL, 32.6, 1.5, 12.8, 0, H + 1.3, gz);
  for (let i = 0; i < 32; i++) { const x = -15.6 + i * 31.2 / 31; k.box(C.sandD, 0.5, 1.2, 0.12, x, H + 1.45, gz + 6.42); k.box(C.sandD, 0.5, 1.2, 0.12, x, H + 1.45, gz - 6.42) }
  k.box(C.sandL, 34, 0.55, 14.2, 0, H + 2.8, gz); k.box(C.sand, 31, 3.1, 11.4, 0, H + 3.35, gz);
  k.box(C.sandL, 22, 2.1, 0.2, 0, H + 3.85, gz + 5.72); k.box(C.sandL, 22, 2.1, 0.2, 0, H + 3.85, gz - 5.72);
  for (let i = 0; i < 9; i++) { k.box(C.sandD, 1.3, 1.5, 0.1, -9.2 + i * 2.3, H + 4.15, gz + 5.84); k.box(C.sand, 0.5, 1, 0.14, -9.2 + i * 2.3, H + 4.3, gz + 5.88) }   // relieves del ático
  k.box(C.sandL, 31.6, 0.45, 12, 0, H + 6.45, gz); k.box(C.sand, 15, 1.5, 8.6, 0, H + 6.9, gz); k.box(C.sandL, 10.4, 1.0, 6.6, 0, H + 8.4, gz);
  // cuadriga de cobre verde: cuatro caballos, carro y Victoria alada con estandarte
  const qy = H + 9.4, qz = gz - 0.4;
  k.at(0, qy * -0.35, qz * -0.35, 0, 0, 1.35);
  [-2.85, -0.95, 0.95, 2.85].forEach((x, i) => horse(k, x, qy, qz + 1.2, i % 2));
  k.box(COPPER, 2.7, 1.3, 1.5, 0, qy + 0.7, qz - 1.9); k.frustum(COPPER, 2.7, 0.5, 2.4, 0.3, 1.3, 0, qy + 1.6, qz - 1.25); [-1.55, 1.55].forEach(x => k.drum(COPPER, 1.0, 0.2, x, qy + 1, qz - 2, 'x', 10));
  k.beam(COPPER, [0, qy + 1.3, qz - 1.2], [0, qy + 1.8, qz + 0.4], 0.14);
  k.lathe(COPPER, [[0.75, 0], [0.62, 1.1], [0.45, 2.1], [0.5, 2.7], [0.3, 3.1]], 0, qy + 2, qz - 2.1, 7); k.ball(COPPER, 0.36, 0, qy + 5.45, qz - 2.1);
  [-1, 1].forEach(s => k.poly(COPPER, [[0.15, 0], [1.9, 1.5], [2.5, 3.1], [1.3, 2.3], [0.2, 1.3]].map(p => [p[0] * s, p[1]]), 0.14, 0, qy + 3.7, qz - 2.55, 0, -0.25));
  k.beam(COPPER, [0.4, qy + 4.7, qz - 2], [0.9, qy + 4.9, qz - 1.4], 0.2); k.tube(COPPER, [0.9, qy + 2.2, qz - 1.4], [0.9, qy + 8.3, qz - 1.4], 0.07, 5);
  k.ring(COPPER, 0.62, 0.1, 0.9, qy + 8.9, qz - 1.4, false, 10); k.box(COPPER, 0.16, 0.9, 0.12, 0.9, qy + 8.45, qz - 1.4); k.box(COPPER, 0.8, 0.16, 0.12, 0.9, qy + 8.85, qz - 1.4);
  k.box(COPPER, 1.5, 0.14, 0.3, 0.9, qy + 9.62, qz - 1.4); k.box(COPPER, 0.3, 0.42, 0.3, 0.9, qy + 9.55, qz - 1.4);        // águila
  k.reset();
  // casetas laterales (antiguos cuerpos de guardia) con pórtico y frontón
  [-1, 1].forEach(s => {
    const x = s * 23.4;
    k.box(C.sand, 2.6, 8.2, 7.4, s * 16.9, 0, gz); k.box(C.sandL, 3, 0.5, 7.8, s * 16.9, 8.2, gz);
    k.box(C.sandD, 10.4, 0.6, 15, x, 0, gz); k.box(C.sand, 8.2, 7.4, 10.4, x, 0.6, gz - 1.6);
    for (let i = 0; i < 4; i++) { col(x - 4.3 + i * 2.87, gz + 6.2, 0.55, 7.4, 0.6); col(x - 4.3 + i * 2.87, gz - 6.2 - 0.6, 0.5, 7.4, 0.6) }
    [-1, 1].forEach(e => { for (let i = 1; i < 4; i++) col(x + e * 4.3, gz + 6.2 - i * 3.2, 0.55, 7.4, 0.6) });
    k.box(C.sandL, 10, 1.2, 14.6, x, 8, gz); k.box(C.sand, 10.6, 0.35, 15.2, x, 9.2, gz); k.gable(C.sandL, 10.6, 2.2, 15, x, 9.55, gz); k.gable(C.sandD, 8.2, 1.5, 15.1, x, 9.75, gz);
    k.box(C.dark, 1.8, 3.6, 0.2, x, 0.6, gz + 3.6); k.box(WIN, 1.2, 1.8, 0.12, x - 2.6, 3, gz + 3.62); k.box(WIN, 1.2, 1.8, 0.12, x + 2.6, 3, gz + 3.62);
  });
  // plaza: farolas, parterres y tilos
  [[-11.8, 14], [11.8, 14], [-6.4, 24], [6.4, 24], [-19, 10], [19, 10]].forEach(p => k.lamp(p[0], p[1], 0, 5.2));
  [-1, 1].forEach(s => {
    k.box(C.sandD, 12, 0.5, 9, s * 21, 0.1, 21); k.box(C.grass, 11.2, 0.56, 8.2, s * 21, 0.1, 21); k.tree(s * 24, 23, 1.05); k.tree(s * 18, 19.5, 0.9);
    RAINBOW.forEach((c, i) => k.ball(c, 0.42, s * 21 - 4 + i * 1.6, 0.9, 24.2, 1, 0.7, 1, 0));
    k.tree(s * 25, -22, 1.1); k.tree(s * 17, -24, 0.95); k.bench(s * 21, 15.6, 0);
  });
  for (let i = 0; i < 9; i++) { const x = -12.6 + i * 3.15; if (Math.abs(x) > 1) k.cyl(C.dark, 0.16, 0.2, 0.9, x, 0.1, gz + 9.4, 6) }
  return k.done();
}

// =====================================================================
// 3. COLUMNA DE LA VICTORIA — columna de arenisca con cañones dorados y figura alada de oro
// =====================================================================
function buildColumna(T) {
  const k = new Kit(T);
  k.cyl(C.pave, 28.5, 28.5, 0.12, 0, 0, 0, 32); k.cyl(C.grass, 25, 25, 0.1, 0, 0.1, 0, 32); k.cyl(C.pave2, 17.5, 17.5, 0.08, 0, 0.16, 0, 32); k.cyl(C.gravel, 16.5, 16.5, 0.06, 0, 0.2, 0, 32);
  for (let i = 0; i < 4; i++) k.box(C.pave2, 5, 0.09, 26, Math.sin(i * PI / 2) * 13, 0.14, Math.cos(i * PI / 2) * 13, i * PI / 2);
  // zócalo de granito rojo con relieves de bronce
  k.box('#7d4a3e', 20, 0.8, 20, 0, 0.2, 0); k.box('#8b5245', 18.6, 0.7, 18.6, 0, 1, 0); k.box(C.granite, 17, 4.4, 17, 0, 1.7, 0); k.box('#b06a58', 18, 0.6, 18, 0, 6.1, 0);
  for (let i = 0; i < 4; i++) { const a = i * PI / 2; k.box(C.bronze, 12, 2.6, 0.25, Math.sin(a) * 8.5, 2.6, Math.cos(a) * 8.5, a); for (let j = 0; j < 5; j++) k.box('#7a6444', 1.2, 1.7 + (j % 2) * 0.4, 0.2, Math.sin(a) * 8.6 + Math.cos(a) * (j - 2) * 2.2, 2.9, Math.cos(a) * 8.6 - Math.sin(a) * (j - 2) * 2.2, a) }
  // templete circular de columnas con mosaico
  const hy = 6.7;
  k.cyl(C.granite, 8.6, 8.8, 0.5, 0, hy, 0, 20); k.cyl('#d9b860', 5.2, 5.2, 5.8, 0, hy + 0.5, 0, 16);
  for (let i = 0; i < 16; i++) { const a = (i + 0.5) * TAU / 16; k.quad(['#3a6ea8', '#c8553d', '#e8d28a', '#4f8a6a'][i % 4], 1.5, 3, Math.sin(a) * 5.12, hy + 1.8, Math.cos(a) * 5.12, a) }
  for (let i = 0; i < 16; i++) { const a = i * TAU / 16, x = Math.sin(a) * 7.6, z = Math.cos(a) * 7.6; k.cyl(C.granite, 0.5, 0.58, 5.2, x, hy + 0.5, z, 8); k.cyl('#b06a58', 0.75, 0.5, 0.4, x, hy + 5.5, z, 8); k.cyl('#7d4a3e', 0.75, 0.75, 0.3, x, hy + 0.5, z, 8) }
  k.cyl('#b06a58', 8.7, 8.6, 1, 0, hy + 6.1, 0, 20); k.cyl(C.granite, 9.1, 9.1, 0.3, 0, hy + 7.1, 0, 20); k.cyl(C.sandD, 6, 7.2, 1.2, 0, hy + 7.4, 0, 16); k.cyl(C.sand, 4.2, 4.6, 1.2, 0, hy + 8.6, 0, 16);
  // fuste: cuatro tambores acanalados, cada uno con su corona de cañones dorados
  let y = hy + 9.8; const rs = [3.5, 3.25, 3.0, 2.75, 2.5], dh = [9.4, 9, 8.6, 8];
  for (let d = 0; d < 4; d++) {
    const r0 = rs[d], r1 = rs[d + 1], h = dh[d];
    k.cyl(C.sand, r0 + 0.45, r0 + 0.55, 0.7, 0, y, 0, 16); k.cyl(C.sandL, r1 + 0.08, r0, h - 0.7, 0, y + 0.7, 0, 16); k.ring(GOLD, r0 + 0.3, 0.22, 0, y + 0.95, 0, true, 16);
    for (let i = 0; i < 16; i++) { const a = i * TAU / 16 + d * 0.2, rr = r0 + 0.12; k.cyl(GOLD, 0.2, 0.26, h * 0.62, Math.sin(a) * rr, y + 1.1, Math.cos(a) * rr * 1, 5) }
    y += h;
  }
  // capitel de águilas, mirador y pedestal
  k.lathe(C.sand, [[2.55, 0], [2.7, 0.6], [3.5, 2.2], [4.2, 2.7], [4.2, 3.2]], 0, y, 0, 16); k.ring(GOLD, 2.75, 0.2, 0, y + 0.5, 0, true, 16);
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8; k.box(GOLD, 0.9, 1.2, 0.4, Math.sin(a) * 3.3, y + 1.2, Math.cos(a) * 3.3, a) }
  y += 3.2; k.cyl(C.sandD, 4.5, 4.5, 0.3, 0, y, 0, 16);
  for (let i = 0; i < 16; i++) { const a = i * TAU / 16; k.box(C.dark, 0.08, 1.2, 0.08, Math.sin(a) * 4.3, y + 0.3, Math.cos(a) * 4.3) } k.ring(C.dark, 4.3, 0.07, 0, y + 1.5, 0, true, 16);
  k.cyl(C.sand, 1.7, 2.1, 2.6, 0, y + 0.3, 0, 10); k.cyl(C.sandL, 1.9, 1.9, 0.3, 0, y + 2.9, 0, 10); y += 3.2;
  // Victoria dorada: vestido, alas, corona de laurel en alto y estandarte
  k.lathe(GOLD, [[1.55, 0], [1.35, 1.2], [1.0, 2.8], [0.72, 4.0], [0.85, 4.7], [0.62, 5.3], [0.3, 5.6]], 0, y, 0, 8);
  k.ball(GOLD, 0.52, 0, y + 6.1, 0.05); k.cone(GOLD, 0.4, 0.7, 0, y + 6.45, 0, 6); k.poly(GOLD, [[-0.5, 0], [0.5, 0], [0, 0.6]], 0.1, 0, y + 6.8, 0, PI / 2);
  [-1, 1].forEach(s => k.poly(GOLD, [[0.2, 0], [2.3, 1.6], [3.3, 4.4], [1.9, 3.3], [0.9, 2.6], [0.2, 1.7]].map(p => [p[0] * s, p[1]]), 0.18, 0, y + 3.6, -0.75, 0, -0.3));
  k.beam(GOLD, [0.6, y + 5.1, 0.1], [1.5, y + 6.9, 0.7], 0.3); k.ring(GOLD, 0.6, 0.13, 1.65, y + 7.55, 0.8, false, 10);
  k.beam(GOLD, [-0.6, y + 5, 0.1], [-1.25, y + 4.1, 0.6], 0.3); k.tube(GOLD, [-1.3, y + 0.6, 0.7], [-1.3, y + 8.4, 0.7], 0.08, 5); k.box(GOLD, 0.9, 0.9, 0.12, -1.3, y + 8.4, 0.7); k.box(GOLD, 0.14, 0.5, 0.14, -1.3, y + 9.3, 0.7); k.box(GOLD, 0.5, 0.14, 0.14, -1.3, y + 9.45, 0.7);
  // jardín de la glorieta
  [[-24, -24], [24, -24], [-24, 24], [24, 24]].forEach((p, i) => { k.box(C.grass, 9, 0.3, 9, p[0], 0, p[1]); k.tree(p[0], p[1], 1.15) });
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) * TAU / 8; k.lamp(Math.sin(a) * 21.2, Math.cos(a) * 21.2, 0.1, 5) }
  for (let i = 0; i < 24; i++) { if (i % 6 === 0) continue; const a = i * TAU / 24; k.bush(Math.sin(a) * 23.6, Math.cos(a) * 23.6, 0.9) }
  [PI / 4, 3 * PI / 4, 5 * PI / 4, 7 * PI / 4].forEach(a => k.bench(Math.sin(a) * 15, Math.cos(a) * 15, a + PI));
  return k.done();
}

// =====================================================================
// 4. TORRE DE LA ESFERA — torre de televisión de hormigón con esfera de acero y antena rojiblanca
// =====================================================================
function buildTorreTV(T) {
  const k = new Kit(T), steel = S('#dfe3e8', { metal: 0.35, rough: 0.38 });
  k.cyl(C.pave, 29, 29, 0.12, 0, 0, 0, 32); k.cyl(C.pave2, 27, 27, 0.04, 0, 0.12, 0, 32); k.cyl(C.pave, 25.5, 25.5, 0.04, 0, 0.14, 0, 32);
  // pabellón de la base: anillo acristalado con cubierta plegada de puntas
  k.cyl(C.concD, 19.4, 19.6, 0.5, 0, 0.1, 0, 24); k.cyl(S('#35506b', { night: true, em: '#ffd98a', rough: 0.3 }), 18.6, 18.6, 4.6, 0, 0.6, 0, 24);
  for (let i = 0; i < 24; i++) { const a = i * TAU / 24; k.box(C.white, 0.4, 4.6, 0.5, Math.sin(a) * 18.75, 0.6, Math.cos(a) * 18.75, a) }
  k.cyl(C.white, 19.2, 19.2, 0.4, 0, 5.2, 0, 24);
  {
    const N = 24, p = [], ri = 8.6, hi = 9.2, P = i => { const a = i * TAU / N, e = i % 2 === 0; return [[Math.sin(a) * ri, hi, Math.cos(a) * ri], [Math.sin(a) * (e ? 25.5 : 20.5), e ? 12.4 : 4.9, Math.cos(a) * (e ? 25.5 : 20.5)]] };
    for (let i = 0; i < N; i++) { const [a, b] = P(i), [c, d] = P(i + 1); p.push(...a, ...b, ...d, ...a, ...d, ...c) }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); k.put(S('#f6f5f0', { side: true, rough: 0.7 }), g);
    for (let i = 0; i < N; i += 2) { const [, b] = P(i); k.beam(C.concL, [b[0] * 0.8, 0.2, b[2] * 0.8], [b[0] * 0.99, b[1] - 0.3, b[2] * 0.99], 0.45) }        // puntales de las puntas
  }
  // fuste de hormigón
  k.lathe(C.concL, [[8.2, 0], [7.2, 9], [6.2, 20], [5.2, 40], [4.6, 66], [4.25, 99]], 0, 0, 0, 16);
  [22, 34, 46, 58, 70, 82].forEach(y => { for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4, r = 8.2 - (y / 99) * 3.9 + 0.05; k.quad(C.glass, 0.5, 1.6, Math.sin(a) * r * 0.985, y, Math.cos(a) * r * 0.985, a) } });
  k.cyl(C.concD, 5.4, 4.3, 2.4, 0, 97.6, 0, 16);
  // esfera facetada con banda de miradores
  const sy = 108.5, R = 9.2;
  k.ball(steel, R, 0, sy, 0, 1, 1, 1, 2);
  [[-1.1, 1.3], [1.9, 1.1]].forEach(([dy, h]) => { const r = Math.sqrt(R * R - (dy + h / 2) * (dy + h / 2)) + 0.12; k.cyl(S('#22364c', { night: true, em: '#ffe6a0', rough: 0.25, metal: 0.3 }), r, r, h, 0, sy + dy, 0, 24) });
  k.cyl(S('#ff7fbf', { night: true, em: '#ff4fa8' }), 8.75, 8.75, 0.25, 0, sy + 3.25, 0, 24);                              // aro de luz rosa por la noche
  // tramo superior, plataformas y antena a franjas
  k.cyl(C.concL, 3.3, 3.8, 14, 0, sy + R - 0.6, 0, 12); [4, 8, 12].forEach((d, i) => { k.cyl(C.concD, 4.6 - i * 0.3, 4.2 - i * 0.3, 0.6, 0, sy + R + d, 0, 12); k.ring(C.dark, 4.6 - i * 0.3, 0.08, 0, sy + R + d + 1.5, 0, true, 12) });
  let y = sy + R + 13.4; k.cyl(C.concD, 2.2, 3.3, 3, 0, y, 0, 10); y += 3;
  const seg = [9, 8, 8, 7, 7, 6, 6, 5], rr = [2.1, 1.85, 1.6, 1.35, 1.1, 0.85, 0.62, 0.42, 0.25];
  seg.forEach((h, i) => { k.cyl(i % 2 ? C.white : '#d63a2f', rr[i + 1], rr[i], h, 0, y, 0, 8); if (i % 2 === 0) k.ball(S('#ff3020', { night: true, em: '#ff2010' }), 0.5, rr[i] + 0.2, y + 0.4, 0, 1, 1, 1, 0); y += h });
  k.cyl(C.dark, 0.05, 0.12, 5, 0, y, 0, 4); k.ball(S('#ff3020', { night: true, em: '#ff2010' }), 0.55, 0, y + 5, 0, 1, 1, 1, 0);
  // explanada: jardineras, farolas y tilos
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4, x = Math.sin(a) * 37.5, z = Math.cos(a) * 37.5; k.box(C.grass, 7, 0.3, 7, x * 0.72, 0, z * 0.72); k.tree(x * 0.72, z * 0.72, 1.1) }
  return k.done();
}

// =====================================================================
// 5. GALERÍA DEL MURO — tramo de muro con murales, torre de vigilancia y puente de ladrillo de dos torres
// =====================================================================
function muralWall(T) {
  const k = new Kit(T), R = rng(1989), wz = -6, WH = 4.2, zf = wz + 0.19;
  k.box(C.pave, 132, 0.12, 58, 0, 0, 0); k.box(C.grass, 132, 0.1, 19, 0, 0.06, -19.5); k.box('#b9574a', 132, 0.03, 2.2, 0, 0.12, 4.5);          // césped trasero y carril bici
  for (let i = 0; i < 26; i++) k.box(C.white, 1.6, 0.02, 0.12, -62 + i * 5, 0.15, 4.5);
  // lienzos de muro: losas en L con tubo de remate
  const walls = [[-64, -10], [-5, 38]];
  walls.forEach(([a, b]) => {
    const w = b - a, cx = (a + b) / 2;
    k.box(C.concL, w, WH, 0.34, cx, 0.1, wz); k.box(C.concD, w, 0.28, 1.5, cx, 0.1, wz - 0.4); k.put(C.concD, geo('pipe', () => new T.CylinderGeometry(1, 1, 1, 8).rotateZ(PI / 2)), cx, WH + 0.3, wz, 0, 0, 0, w, 0.3, 0.3);
    for (let x = a + 1.2; x < b - 0.1; x += 1.2) k.quad('#9a9ea2', 0.05, WH, x, 0.1, wz - 0.18, PI);
    // trasera con pintadas sueltas
    for (let i = 0; i < w / 3; i++) { const c = ['#ff5fa2', '#3fb6e8', '#ffd23f', '#7b52c7', '#3fc27a', '#ffffff', '#ff7a2f'][Math.floor(R() * 7)]; k.quad(c, 0.6 + R() * 1.8, 0.4 + R() * 1.2, a + 1.5 + R() * (w - 3), 0.5 + R() * 2.2, wz - 0.185 - i * 0.0005, PI, (R() - 0.5) * 0.5) }
  });
  // --- murales (capas finas separadas 2 cm) ---
  const q = (c, x, y, w, h, L = 1, rz = 0) => k.quad(c, w, h, x, y, zf + L * 0.02, 0, rz);
  const d = (c, x, y, r, L = 1, seg = 14, a0 = 0, aL = TAU) => k.disc(c, r, x, y, zf + L * 0.02, 0, seg, a0, aL);
  const tri = (c, pts, L = 1) => k.poly(c, pts, 0.01, 0, 0, zf + L * 0.02);
  const heart = (c, x, y, s, L) => { d(c, x - 0.26 * s, y + 0.2 * s, 0.3 * s, L, 10); d(c, x + 0.26 * s, y + 0.2 * s, 0.3 * s, L, 10); tri(c, [[x - 0.54 * s, y + 0.08 * s], [x + 0.54 * s, y + 0.08 * s], [x, y - 0.62 * s]], L) };
  const bg = (c, x0, w) => q(c, x0 + w / 2, 0.15, w - 0.1, WH - 0.1, 0);
  const M = [
    // arcoíris sobre cielo con sol y nubes
    (x0, w) => { const cx = x0 + w / 2; bg('#8fd0f2', x0, w); RAINBOW.forEach((c, i) => d(c, cx, 0.2, 3.9 - i * 0.42, 1 + i, 18, 0, PI)); d('#8fd0f2', cx, 0.2, 1.38, 7, 18, 0, PI); d('#ffd23f', x0 + 1.5, 3.3, 0.6, 8); [[-0.5, 1], [0.3, 1.25], [1, 1]].forEach(p => d(C.white, x0 + w - 1.6 + p[0] * 0.8, 2.6 + p[1] * 0.4, 0.5, 8, 10)); [[-0.4, 0.6], [0.4, 0.7]].forEach(p => d(C.white, x0 + 1.4 + p[0], p[1] + 0.2, 0.55, 8, 10)) },
    // corazones de todos los colores
    (x0, w) => { bg('#ff5fa2', x0, w); const n = Math.floor(w / 1.7); for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) heart(['#ffffff', ...RAINBOW][(i + j * 3) % 7], x0 + (i + 0.5 + j * 0.0) * w / n, 1.4 + j * 1.75, 1.15, 1 + (i + j) % 3) },
    // cabezas de colores con labios enormes
    (x0, w) => { bg('#ffd23f', x0, w); ['#3f6fd8', '#e2483a', '#2fa36a'].forEach((c, i) => { const cx = x0 + (i + 0.5) * w / 3; q(c, cx, 0.15, 1.3, 1.1, 1); d(c, cx, 2.25, 1.35, 2, 14); d(C.white, cx + 0.45, 2.7, 0.42, 3, 10); d(C.black, cx + 0.55, 2.7, 0.17, 4, 8); q('#d81e3a', cx + 0.75, 1.55, 0.95, 0.3, 4); q('#ff5a6e', cx + 0.75, 1.88, 0.85, 0.24, 4); q(C.black, cx - 0.2, 3.35, 1.2, 0.14, 4, 0.2) }) },
    // el beso: dos perfiles que se encuentran bajo un corazón
    (x0, w) => { const cx = x0 + w / 2; bg('#5b3aa8', x0, w); d('#ff8fbf', cx - 1.25, 1.9, 1.45, 1, 16); q('#ff8fbf', cx - 1.5, 0.15, 1.4, 0.9, 1); d('#ffa24a', cx + 1.25, 1.9, 1.45, 2, 16); q('#ffa24a', cx + 1.5, 0.15, 1.4, 0.9, 2); q(C.black, cx - 0.75, 2.2, 0.6, 0.1, 3, -0.25); q(C.black, cx + 0.75, 2.2, 0.6, 0.1, 3, 0.25); heart('#ff2f5f', cx, 3.55, 0.85, 4); [[-3.6, 3.2], [3.7, 2.9], [-3.9, 1.2], [3.5, 0.9]].forEach((p, i) => heart(RAINBOW[(i * 2) % 6], cx + p[0], p[1], 0.5, 3)) },
    // skyline nocturno con la torre de la esfera
    (x0, w) => { bg('#1d2f6f', x0, w); d('#fff2a8', x0 + w - 1.6, 3.2, 0.6, 1); for (let i = 0; i < 14; i++) q('#fff2a8', x0 + 0.5 + R() * (w - 1), 2.4 + R() * 1.6, 0.1, 0.1, 1); let x = x0 + 0.3; while (x < x0 + w - 1) { const bw = 0.7 + R() * 0.9, bh = 0.8 + R() * 1.3; q(C.black, x + bw / 2, 0.15, bw, bh, 2); for (let j = 0; j < 3; j++) q('#ffd23f', x + 0.2 + R() * (bw - 0.4), 0.3 + R() * (bh - 0.4), 0.14, 0.14, 3); x += bw + 0.05 } const tx = x0 + w * 0.42; q(C.black, tx, 0.15, 0.22, 3.2, 3); d(C.black, tx, 2.75, 0.42, 4, 12); q('#ff5fa2', tx, 2.72, 0.84, 0.07, 5); q(C.black, tx, 3.3, 0.07, 0.75, 3) },
    // banderas de la diversidad
    (x0, w) => { bg(C.white, x0, w); const F = [RAINBOW, ['#5bcefa', '#f5a9b8', '#ffffff', '#f5a9b8', '#5bcefa'], ['#d60270', '#d60270', '#9b4f96', '#0038a8', '#0038a8'], ['#d52d00', '#ff9a56', '#ffffff', '#d362a4', '#a30262'], ['#ff218c', '#ffd800', '#21b1ff']], fw = (w - 0.6) / F.length; F.forEach((cs, i) => { const fh = 3.2 / cs.length; cs.forEach((c, j) => q(c, x0 + 0.3 + (i + 0.5) * fw, 0.55 + (cs.length - 1 - j) * fh, fw - 0.3, fh + 0.005, 1)) }) },
    // flores gigantes
    (x0, w) => { bg('#2fb5a8', x0, w); const n = Math.floor(w / 2); for (let i = 0; i < n; i++) { const cx = x0 + (i + 0.5) * w / n, cy = 2.4 + (i % 2) * 0.7, c = ['#ff5fa2', '#ffd23f', '#ff7a2f', '#ffffff', '#b06be0'][i % 5]; q('#1c7a48', cx, 0.15, 0.16, cy - 0.15, 1); tri('#1c7a48', [[cx, 0.9], [cx + 0.7, 1.5], [cx + 0.1, 1.5]], 1); for (let j = 0; j < 6; j++) d(c, cx + Math.cos(j * TAU / 6) * 0.48, cy + Math.sin(j * TAU / 6) * 0.48, 0.36, 2, 8); d('#7a4a1c', cx, cy, 0.3, 3, 8) } },
    // manos alzadas hacia un sol
    (x0, w) => { const cx = x0 + w / 2; bg('#e9f0c8', x0, w); d('#ff7a2f', cx, 3.3, 0.75, 1, 14); for (let i = 0; i < 10; i++) { const a = i * TAU / 10; q('#ff7a2f', cx + Math.cos(a) * 1.15 - 0, 3.3 + Math.sin(a) * 1.15 - 0.2, 0.12, 0.4, 1, a - PI / 2) } const n = Math.floor(w / 1.3); for (let i = 0; i < n; i++) { const hx = x0 + (i + 0.5) * w / n, c = ['#8a5a3c', '#f2c9a0', '#c98a5c', '#5e3b26', '#e8b48a'][i % 5], hh = 1.3 + (i % 3) * 0.3; q(c, hx, 0.15, 0.42, hh, 2); d(c, hx, hh + 0.3, 0.34, 2, 8); for (let f = -2; f <= 2; f++) q(c, hx + f * 0.14, hh + 0.4, 0.1, 0.5 - Math.abs(f) * 0.07, 2, -f * 0.16) } },
  ];
  // orden de los lienzos; −1 reserva el tramo del coche que atraviesa el muro
  const order = [0, 1, 2, 3, 4, 5, -1, 6, 7]; let mi = 0, trabi = [0, 10];
  walls.forEach(([a, b]) => { const n = Math.round((b - a) / 10.8), w = (b - a) / n; for (let i = 0; i < n; i++, mi++) { const o = order[mi % order.length]; if (o < 0) trabi = [a + i * w, w]; else M[o](a + i * w, w) } });
  return { k, trabi, wz, WH, zf, q };
}
function buildMuro(T) {
  const { k, trabi, wz, WH, zf, q } = muralWall(T);
  // el cochecito azul que atraviesa el muro (mural en relieve)
  const cx = trabi[0] + trabi[1] / 2;
  { const w = trabi[1]; q('#f3ead0', cx, 0.15, w - 0.1, WH - 0.1, 0);
    [[-1.9, 3.4, -3.6, 4.0], [1.8, 3.3, 3.9, 3.9], [-2.2, 2.2, -4.4, 2.6], [2.2, 2.0, 4.6, 1.5], [-1.6, 3.6, -1.0, 4.1], [1.2, 3.6, 2.0, 4.1], [-2.3, 1.0, -4.0, 0.5]].forEach(p => k.beam(C.dark, [cx + p[0], p[1], zf + 0.03], [cx + p[2], p[3], zf + 0.03], 0.09, 0.01));
    q(C.dark, cx, 0.15, 4.4, 3.2, 1); k.disc(C.dark, 2.2, cx, 3.2, zf + 0.02, 0, 12, 0, PI);
  }
  const B = '#9fd3e6', z0 = wz + 0.2;
  k.box(B, 3.3, 1.15, 1.9, cx, 0.75, z0 + 0.95); k.frustum(B, 3.1, 1.3, 2.6, 0.9, 1.1, cx, 1.9, z0 + 0.6); k.frustum(C.glass, 2.7, 0.2, 2.3, 0.2, 0.85, cx, 2.0, z0 + 1.12);
  k.box('#e8eef0', 3.5, 0.24, 0.3, cx, 0.72, z0 + 1.95); k.box(C.dark, 1.5, 0.4, 0.1, cx, 1.2, z0 + 1.91); k.box(C.white, 1.0, 0.3, 0.06, cx, 0.76, z0 + 2.12);
  [-1, 1].forEach(s => { k.drum(LAMP, 0.3, 0.12, cx + s * 1.15, 1.45, z0 + 1.92, 'z', 10); k.drum('#e8eef0', 0.36, 0.08, cx + s * 1.15, 1.45, z0 + 1.89, 'z', 10); k.drum(C.black, 0.5, 0.45, cx + s * 1.5, 0.5, z0 + 1.2, 'x', 10); k.drum('#d0d4d8', 0.24, 0.5, cx + s * 1.5, 0.5, z0 + 1.2, 'x', 8) });
  [[-2.6, 1.6, 0.9, 0.3], [2.5, 2.2, 0.7, 0.9], [-1.9, 2.9, 0.5, 0.5], [3.1, 1.2, 1.0, 0.2], [0.6, 3.3, 0.6, 0.4], [-3.2, 2.4, 0.6, 0.6]].forEach(p => k.box(C.concL, p[2], 0.35 + p[3] * 0.4, 0.6, cx + p[0], 0.12, z0 + p[1], p[3] * 3));
  // torre de vigilancia tras el muro
  const vx = -52, vz = -19;
  k.box(C.concD, 5, 0.3, 5, vx, 0.1, vz); k.box(C.concL, 3.2, 7.6, 3.2, vx, 0.4, vz); k.box(C.dark, 0.9, 2, 0.1, vx, 0.4, vz + 1.62); [3, 5.4].forEach(y => k.box(C.dark, 0.5, 0.25, 0.1, vx, y, vz + 1.62));
  k.frustum(C.concL, 3.2, 3.2, 4.8, 4.8, 0.8, vx, 8, vz); k.box(C.concL, 4.8, 2.6, 4.8, vx, 8.8, vz); k.box(C.glass, 4.9, 1.1, 4.3, vx, 9.7, vz); k.box(C.glass, 4.3, 1.1, 4.9, vx, 9.7, vz);
  k.box(C.concD, 5.4, 0.3, 5.4, vx, 11.4, vz); k.cyl(C.dark, 0.4, 0.4, 0.5, vx + 1.2, 11.7, vz + 1.2, 8); k.box(LAMP, 0.6, 0.5, 0.1, vx + 1.2, 11.75, vz + 1.62); for (let i = 0; i < 4; i++) k.box(C.dark, 0.06, 0.8, 0.06, vx + (i % 2 ? 2.6 : -2.6), 11.7, vz + (i < 2 ? 2.6 : -2.6));
  // farolas de la franja, álamos y tilos
  for (let i = 0; i < 7; i++) { const x = -58 + i * 16; k.cyl(C.concD, 0.12, 0.2, 8.5, x, 0.1, -11.5, 5); k.beam(C.concD, [x, 8.5, -11.5], [x, 9, -9.6], 0.14); k.box(LAMP, 0.4, 0.14, 1, x, 8.9, -9.3) }
  [-60, -44, -30, -14, 2, 20, 34].forEach((x, i) => k.tree(x + 3, -24.5 + (i % 2) * 3, 1 + (i % 3) * 0.15));
  [-56, -34, -12, 10, 30].forEach((x, i) => { k.cyl(C.pave2, 1.3, 1.3, 0.05, x, 0.12, 24, 8); k.tree(x, 24, 0.95 + (i % 2) * 0.15) });
  [-45, -23, -1, 20].forEach(x => k.bench(x, 23, PI)); [-50, -28, -7.5, 15, 36].forEach(x => k.lamp(x, 9.5));
  k.flag(-7.5, -1.5, RAINBOW, 0, 8.5, 0);
  // --- cabecera del puente de ladrillo con dos torres ---
  const px = 53, pz = 3;
  k.archWall(C.brick, 25, 8.2, 7, [-9.6, -4.8, 0, 4.8, 9.6].map(x => ({ x, w: 3.5, h: 6.3, pointed: true })), px, 0.1, pz);
  k.box(C.brickD, 25.4, 0.5, 7.4, px, 8.3, pz); k.box('#c9c2b0', 25, 0.25, 6, px, 8.8, pz);
  [-1, 1].forEach(s => { k.archWall(C.brick, 25, 3.4, 0.5, [-10.4, -7.8, -5.2, -2.6, 0, 2.6, 5.2, 7.8, 10.4].map(x => ({ x, w: 1.7, h: 2.6, pointed: true })), px, 9.05, pz + s * 3.2); for (let i = 0; i < 13; i++) k.box(C.brickD, 1, 0.6, 0.6, px - 12 + i * 2, 12.9, pz + s * 3.2) });
  k.box(C.brickD, 25.2, 0.5, 7, px, 12.4, pz); k.box(C.yellow, 11, 2.2, 2.4, px + 5, 9.3, pz); k.box(C.glass, 10.4, 0.8, 2.46, px + 5, 10.3, pz);
  [-1, 1].forEach(s => {
    const tz = pz + s * 5.4, tx = px - 4.8;
    k.box(C.brick, 4.6, 19, 4.6, tx, 0.1, tz); k.box(C.brickD, 5, 0.8, 5, tx, 0.1, tz); k.box('#c9c2b0', 4.8, 0.3, 4.8, tx, 8.6, tz);
    for (let a = 0; a < 4; a++) { const an = a * PI / 2, ox = Math.sin(an) * 2.32, oz = Math.cos(an) * 2.32; k.arch(C.dark, 1.1, 3.2, tx + ox, 13.6, tz + oz, an, true, 0.1); k.arch(C.dark, 0.8, 2.2, tx + ox, 4, tz + oz, an, true, 0.1) }
    k.frustum(C.brickD, 4.6, 4.6, 5.8, 5.8, 1.2, tx, 19.1, tz); k.box(C.brick, 5.8, 1.6, 5.8, tx, 20.3, tz);
    for (let i = 0; i < 4; i++) { const ex = (i % 2 ? 1 : -1) * 2.7, ez = (i < 2 ? 1 : -1) * 2.7; k.cyl(C.brick, 0.75, 0.75, 2.6, tx + ex, 20.3, tz + ez, 8); k.cone(C.tile, 0.9, 1.8, tx + ex, 22.9, tz + ez, 8) }
    k.cone(C.tile, 3.7, 8.5, tx, 21.9, tz, 4, PI / 4); k.cyl(C.dark, 0.04, 0.06, 1.6, tx, 30.2, tz, 4); k.ball(GOLD, 0.25, tx, 31.8, tz);
  });
  return k.done();
}

// =====================================================================
// 6. PARLAMENTO DE LA CÚPULA DE CRISTAL — palacio de cuatro torres con cúpula transparente y rampa en espiral
// =====================================================================
function buildCupula(T) {
  const k = new Kit(T), zc = -8, H = 21;
  k.box(C.pave, 132, 0.12, 58, 0, 0, 0);
  // pradera delantera con caminos
  [-1, 1].forEach(s => { k.box(C.grass, 40, 0.2, 7.5, s * 39, 0.05, 24.6); k.box(C.grassD, 38, 0.22, 5.5, s * 39, 0.05, 24.6) });
  // cuerpo principal: zócalo almohadillado, dos plantas nobles y ático
  k.box(C.stoneD, 104.6, 5, 38.6, 0, 0, zc); k.box(C.stone, 104, 13.2, 38, 0, 5, zc); k.box(C.stoneL, 105, 0.8, 39, 0, 18.2, zc); k.box(C.stone, 103, 2.4, 37, 0, 19, zc); k.box(C.stoneL, 103.6, 0.4, 37.6, 0, 21.4, zc);
  for (let i = 1; i < 5; i++) { k.box('#9d9480', 104.7, 0.12, 38.7, 0, i, zc) }
  const face = (x0, x1, z, ry) => { const n = Math.round(Math.abs(x1 - x0) / 4.2), dx = (x1 - x0) / n; for (let i = 0; i < n; i++) { const u = x0 + (i + 0.5) * dx, X = ry === 0 || ry === PI ? u : z, Z = ry === 0 || ry === PI ? z : u; k.quad(WIN, 1.5, 2.4, X, 1.6, Z, ry); k.arch(WIN, 1.9, 5, X, 6.4, Z, ry, false, 0.1, 4); k.quad(WIN, 1.7, 3, X, 13.4, Z, ry); k.quad(C.stoneL, 2.5, 0.35, X, 12.2, Z, ry) }
    for (let i = 0; i <= n; i++) { const u = x0 + i * dx, X = ry === 0 || ry === PI ? u : z, Z = ry === 0 || ry === PI ? z : u; k.box(C.stoneL, 0.8, 13.2, 0.8, X, 5, Z, ry) } };
  face(-39.5, -15.5, zc + 19.05, 0); face(15.5, 39.5, zc + 19.05, 0); face(-39.5, 39.5, zc - 19.05, PI); face(zc - 12, zc + 12, 52.05, PI / 2); face(zc - 12, zc + 12, -52.05, -PI / 2);
  // cuatro torres de esquina
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const x = sx * 46.5, z = zc + sz * 13.5;
    k.box(C.stoneD, 14.4, 5, 14.4, x, 0, z); k.box(C.stone, 14, 23.5, 14, x, 5, z); k.box(C.stoneL, 15, 0.9, 15, x, 28.5, z); k.box(C.stone, 12, 3, 12, x, 29.4, z); k.box(C.stoneL, 12.8, 0.6, 12.8, x, 32.4, z); k.box(C.stoneD, 8, 1.6, 8, x, 33, z);
    for (let a = 0; a < 4; a++) { const an = a * PI / 2, ox = Math.sin(an) * 7.06, oz = Math.cos(an) * 7.06; [-3.3, 3.3].forEach(o => { const X = x + ox + Math.cos(an) * o, Z = z + oz - Math.sin(an) * o; k.quad(WIN, 1.5, 2.4, X, 1.6, Z, an); k.arch(WIN, 1.9, 5, X, 6.4, Z, an, false, 0.1, 4); k.quad(WIN, 1.7, 3, X, 13.4, Z, an); k.arch(WIN, 1.9, 5.4, X, 20.6, Z, an, false, 0.1, 4) }); [-6.4, 0, 6.4].forEach(o => k.box(C.stoneL, 1.2, 23.5, 0.9, x + ox + Math.cos(an) * o, 5, z + oz - Math.sin(an) * o, an)) }
    for (let i = 0; i < 4; i++) { const ex = (i % 2 ? 1 : -1) * 5.4, ez = (i < 2 ? 1 : -1) * 5.4; k.box(C.stoneL, 1.6, 2.6, 1.6, x + ex, 33, z + ez); k.cone(C.stoneD, 0.9, 1.6, x + ex, 35.6, z + ez, 4, PI / 4) }
    k.flag(x, z, ['#111111', '#dd0000', '#ffce00'], 34.6, 8, 0, 4, 2.4);
  });
  // cuerpo central y pórtico de seis columnas con frontón
  k.box(C.stone, 31, 24.5, 39.5, 0, 0, zc); k.box(C.stoneL, 32, 0.8, 40.4, 0, 24.5, zc); k.box(C.stoneD, 31.2, 5, 39.7, 0, 0, zc);
  for (let i = 0; i < 11; i++) k.box(i % 2 ? C.stoneL : '#ddd5c2', 36 - i * 0.2, 0.46, 12 - i * 1.0, 0, i * 0.46, 17 - i * 0.5 + 0.0);
  k.box(C.stoneL, 30, 0.5, 7.5, 0, 4.9, 14.6);
  for (let i = 0; i < 6; i++) { const x = -12.6 + i * 5.04; k.box(C.stoneD, 2.9, 0.7, 2.9, x, 5.4, 16.6); k.cyl(C.stoneL, 1.0, 1.2, 11.6, x, 6.1, 16.6, 10); k.cyl(C.stone, 1.5, 1.05, 1.1, x, 17.7, 16.6, 8); k.box(C.stoneL, 2.9, 0.35, 2.9, x, 18.8, 16.6) }
  k.box(C.stone, 30, 2.2, 7.6, 0, 19.15, 14.6); k.box('#e9e3d6', 22, 1.2, 0.2, 0, 19.65, 18.34); for (let i = 0; i < 17; i++) k.box(C.bronze, 0.7, 0.7, 0.1, -9.6 + i * 1.2, 19.9, 18.42);
  k.box(C.stoneL, 31.4, 0.6, 8.6, 0, 21.35, 14.6); k.gable(C.stoneL, 31.4, 5.6, 8.4, 0, 21.95, 14.6); k.gable(C.stoneD, 26, 4.2, 8.5, 0, 22.25, 14.6);
  [[-4, 0.9], [-2, 1.7], [0, 2.5], [2, 1.7], [4, 0.9], [-6.5, 0.5], [6.5, 0.5]].forEach(p => k.box(C.stoneL, 1.1, p[1] + 0.9, 0.3, p[0], 22.5, 18.8));
  k.box(C.dark, 4.6, 9, 0.3, 0, 5.4, 11.8); k.box(WIN, 3.6, 3, 0.1, 0, 10.6, 12); [-8.5, 8.5].forEach(x => { k.arch(WIN, 2.6, 7, x, 6.6, 11.85, 0, false, 0.14, 4) });
  // cúpula de cristal con nervios de acero, cono de espejos y rampa helicoidal
  const dy = 25.3, DR = 13.5, DH = 13;
  k.box(C.stoneD, 31, 1, 31, 0, dy - 1, zc); k.cyl(C.concL, 13.9, 13.9, 0.5, 0, dy, zc, 24);
  const prof = []; for (let i = 0; i <= 7; i++) { const t = i / 7 * 1.36; prof.push([DR * Math.cos(t), DH * Math.sin(t)]) }
  k.lathe(S('#bfe3f5', { op: 0.38, rough: 0.12, metal: 0.25, night: true, em: '#d8f0ff', side: true }), prof, 0, dy + 0.5, zc, 24);
  for (let i = 0; i < 24; i++) { const a = i * TAU / 24; for (let j = 0; j < 7; j++) k.tube(C.white, [Math.sin(a) * prof[j][0], dy + 0.5 + prof[j][1], zc + Math.cos(a) * prof[j][0]], [Math.sin(a) * prof[j + 1][0], dy + 0.5 + prof[j + 1][1], zc + Math.cos(a) * prof[j + 1][0]], 0.1, 4) }
  [1, 2, 3, 4, 5, 6, 7].forEach(j => k.ring(C.white, prof[j][0], j === 7 ? 0.25 : 0.1, 0, dy + 0.5 + prof[j][1], zc, true, 24));
  k.lathe(S('#e8f0f6', { metal: 0.85, rough: 0.18 }), [[0.9, 0], [1.1, 4], [1.9, 8], [3.2, 11], [4.4, 12.6]], 0, dy + 0.5, zc, 12);
  for (let i = 0; i < 44; i++) { const a = i * 0.3, r = 11.6 - i * 0.14, yy = dy + 1 + i * 0.25; k.box(C.white, 3.4, 0.22, 1.5, Math.sin(a) * r, yy, zc + Math.cos(a) * r, a) }
  for (let i = 0; i < 44; i++) { const a = i * 0.3 + PI, r = 11.6 - i * 0.14, yy = dy + 1 + i * 0.25; k.box('#dfe6ea', 3.4, 0.22, 1.5, Math.sin(a) * r, yy, zc + Math.cos(a) * r, a) }
  k.cyl(C.white, 3.2, 3.2, 0.3, 0, dy + 0.5 + prof[7][1], zc, 16);
  // mástiles, farolas y tilos
  k.flag(-21, 21.5, ['#111111', '#dd0000', '#ffce00'], 0, 13, 0, 4.5, 2.7); k.flag(21, 21.5, RAINBOW, 0, 13, 0, 4.5, 2.7);
  [-60, 60].forEach(x => { k.box(C.grass, 10, 0.2, 40, x, 0.05, -6); [-20, -8, 4].forEach((z, i) => k.tree(x, z, 1.1 + (i % 2) * 0.15)) });
  [-48, -30, 30, 48].forEach(x => { k.lamp(x, 19, 0, 5.2); k.bush(x + 6, 24.6, 1); k.bush(x - 6, 24.6, 0.85) });
  [-56, -22, 22, 56].forEach(x => k.bench(x + (x < 0 ? 6 : -6), 20, PI));
  return k.done();
}

// =====================================================================
// 7. IGLESIA DEL RECUERDO — torre en ruinas («el diente hueco») junto a la torre y la nave modernas de vidrio azul
// =====================================================================
function buildIglesia(T) {
  const k = new Kit(T), R = rng(1943);
  k.box(C.pave, 58, 0.12, 58, 0, 0, 0);
  [[5, -1, 19], [5, -1, 24], [-16.5, -8, 13.2]].forEach(p => k.ring(C.pave2, p[2], 0.14, p[0], 0.12, p[1], true, 28));
  const BL = [S('#2b63c9', { night: true, em: '#3d84ff', rough: 0.4 }), S('#3f7fe0', { night: true, em: '#5aa0ff', rough: 0.4 }), S('#1f4aa3', { night: true, em: '#2f6fe8', rough: 0.4 })];
  const HOT = [S('#d6b03a', { night: true, em: '#ffd24a' }), S('#c94a3a', { night: true, em: '#ff5a40' }), S('#3fa66a', { night: true, em: '#4fd88a' })];
  const cell = () => { const r = R(); return r < 0.05 ? HOT[Math.floor(R() * 3)] : BL[Math.floor(R() * 3)] };
  const GRID = '#3b4350';
  // prisma de N caras con retícula de celdas de vidrio azul
  const prism = (x, z, r, h, n, cols, rows, y0 = 0.1, rot = 0) => {
    k.cyl(GRID, r, r, h, x, y0, z, n, rot); const ap = r * Math.cos(PI / n), fw = 2 * r * Math.sin(PI / n), cw = fw / (cols + 0.4), ch = h / (rows + 0.3);
    for (let f = 0; f < n; f++) { const a = rot + (f + 0.5) * TAU / n; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const u = (i - (cols - 1) / 2) * cw; k.quad(cell(), cw * 0.74, ch * 0.74, x + Math.sin(a) * (ap + 0.04) + Math.cos(a) * u, y0 + (j + 0.28) * ch, z + Math.cos(a) * (ap + 0.04) - Math.sin(a) * u, a) } }
  };
  // --- torre antigua en ruinas ---
  const ox = 5, oz = -1;
  k.box(C.oldD, 21.4, 1.2, 14.4, ox, 0.1, oz); k.box(C.old, 20.4, 12.5, 13.4, ox, 1.3, oz); k.box(C.oldD, 21, 0.6, 14, ox, 13.8, oz);
  k.archWall(C.old, 9.4, 12, 1.6, [{ x: 0, w: 4.8, h: 8.6 }], ox, 1.3, oz + 7); k.box(C.dark, 4.8, 8.4, 0.3, ox, 1.3, oz + 6.6); k.arch('#c9a25a', 3.6, 6.4, ox, 1.3, oz + 6.8, 0, false, 0.1); k.box(C.wood, 3.2, 3.6, 0.14, ox, 1.3, oz + 6.86);
  k.gable(C.old, 9.4, 3.4, 1.6, ox, 13.3, oz + 7); k.disc(S('#3f6fd8', { night: true, em: '#6f9fff' }), 1.1, ox, 13.9, oz + 7.82, 0, 10); k.ring(C.oldD, 1.2, 0.16, ox, 13.9, oz + 7.84, false, 12);
  [-1, 1].forEach(s => { k.arch(C.dark, 2.2, 5.6, ox + s * 7.4, 3.2, oz + 6.74, 0, false, 0.12); k.arch(C.dark, 1.2, 2.6, ox + s * 6.6, 9.6, oz + 6.74, 0, false, 0.12); k.arch(C.dark, 1.2, 2.6, ox + s * 8.2, 9.6, oz + 6.74, 0, false, 0.12); k.arch(C.dark, 2.4, 6, ox + s * 10.24, 3.2, oz, s * PI / 2, false, 0.12) });
  // torrecillas de esquina: unas con chapitel, otras rotas
  [[-1, 1, 21, true], [1, 1, 17.5, false], [-1, -1, 16, false], [1, -1, 20, true]].forEach(([sx, sz, h, roof]) => { const x = ox + sx * 9.2, z = oz + sz * 5.7; k.cyl(C.old, 2.1, 2.2, h, x, 0.1, z, 8); k.cyl(C.oldD, 2.35, 2.35, 0.5, x, 13.8, z, 8); for (let a = 0; a < 4; a++) k.arch(C.dark, 0.8, 2.2, x + Math.sin(a * PI / 2 + PI / 4) * 2.02, 15, z + Math.cos(a * PI / 2 + PI / 4) * 2.02, a * PI / 2 + PI / 4, false, 0.1); if (roof) { k.cyl(C.oldD, 2.4, 2.4, 0.4, x, h, z, 8); k.cone(C.soot, 2.2, 5, x, h + 0.4, z, 8) } else { k.box(C.old, 1.4, 1.8, 0.7, x - 1.1, h, z + 0.6, 0.5); k.box(C.oldD, 0.9, 1, 0.7, x + 1.2, h, z - 0.7, 0.3) } });
  // fuste cuadrado, cuerpo de campanas octogonal y aguja truncada
  k.box(C.old, 11.6, 17, 11.6, ox, 14.4, oz); k.box(C.oldD, 12.2, 0.7, 12.2, ox, 31.4, oz); k.box(C.oldD, 12.2, 0.5, 12.2, ox, 22, oz);
  for (let a = 0; a < 4; a++) { const an = a * PI / 2, sx = Math.sin(an), sz = Math.cos(an); [-2.7, 2.7].forEach(o => k.arch(C.dark, 2.2, 6.4, ox + sx * 5.86 + sz * o, 23.4, oz + sz * 5.86 - sx * o, an, false, 0.14)); k.disc(C.white, 1.5, ox + sx * 5.88, 19.2, oz + sz * 5.88, an, 14); k.ring(GOLD, 1.5, 0.14, ox + sx * 5.92, 19.2, oz + sz * 5.92, false, 14, an); k.box(C.dark, 0.14, 1.1, 0.06, ox + sx * 5.95, 19.2, oz + sz * 5.95, an); k.beam(C.dark, [ox + sx * 5.95, 19.2, oz + sz * 5.95], [ox + sx * 5.95 + sz * 0.8, 19.6, oz + sz * 5.95 - sx * 0.8], 0.12, 0.06) }
  k.cyl(C.old, 5.6, 5.8, 9.5, ox, 32.1, oz, 8, PI / 8); k.cyl(C.oldD, 6, 6, 0.6, ox, 41.6, oz, 8, PI / 8);
  for (let a = 0; a < 8; a++) { const an = a * TAU / 8; k.arch(C.dark, 2, 6, ox + Math.sin(an) * 5.3, 33.6, oz + Math.cos(an) * 5.3, an, false, 0.14) }
  // aguja truncada: corte irregular en diagonal, hueca por dentro («el diente hueco»)
  {
    const y0 = 42.2, r0 = 5.5, hs = [4.4, 3.2, 5.6, 10.5, 15, 13.8, 11.5, 6.8], B = [], Tp = [], p = [];
    for (let a = 0; a < 8; a++) { const an = a * TAU / 8 + PI / 8, h = hs[a], r = r0 - h * 0.27; B.push([ox + Math.sin(an) * r0, y0, oz + Math.cos(an) * r0]); Tp.push([ox + Math.sin(an) * r, y0 + h, oz + Math.cos(an) * r]) }
    for (let a = 0; a < 8; a++) { const b = (a + 1) % 8; p.push(...B[a], ...B[b], ...Tp[b], ...B[a], ...Tp[b], ...Tp[a]); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); k.put(S(C.soot, { side: true }), g);
    k.cyl('#2a2622', 4.5, 4.5, 0.1, ox, y0 + 2.9, oz, 8, PI / 8);
    for (let a = 0; a < 8; a++) k.beam(C.oldD, Tp[a], Tp[(a + 1) % 8], 0.45);                         // labio de piedra rota
  }
  // --- nave octogonal y torre hexagonal modernas ---
  prism(-16.5, -8, 12.2, 15, 8, 8, 12, 0.1, PI / 8); k.cyl('#2b313b', 12.6, 12.6, 0.7, -16.5, 15.1, -8, 8, PI / 8); k.cyl(GRID, 4, 4, 0.5, -16.5, 15.8, -8, 8);
  k.box(GOLD, 0.2, 2.6, 0.2, -16.5, 16.3, -8); k.box(GOLD, 1.3, 0.2, 0.2, -16.5, 18, -8); k.box(C.dark, 2.6, 3.2, 0.3, -16.5, 0.1, 3.3); k.box('#2b313b', 4.4, 0.3, 2.2, -16.5, 3.4, 4);
  prism(23.5, 10, 5, 37, 6, 3, 24, 0.1, 0); k.cyl('#2b313b', 5.3, 5.3, 0.8, 23.5, 37.1, 10, 6); k.cyl(GRID, 1, 1.2, 1.2, 23.5, 37.9, 10, 6); k.ball(GOLD, 0.8, 23.5, 39.9, 10); k.box(GOLD, 0.2, 2.6, 0.2, 23.5, 40.6, 10); k.box(GOLD, 1.3, 0.2, 0.2, 23.5, 42.3, 10);
  prism(22, -19, 6.4, 6, 4, 6, 4, 0.1, PI / 4); k.box('#2b313b', 9.6, 0.5, 9.6, 22, 6.1, -19);
  // plaza
  [[-25, 22], [-12, 25], [8, 25], [-26, 8]].forEach((p, i) => { k.cyl(C.pave2, 1.3, 1.3, 0.05, p[0], 0.12, p[1], 8); k.tree(p[0], p[1], 0.95 + (i % 2) * 0.15) });
  [[-6, 14], [14, 16], [-20, 14], [26, 24]].forEach(p => k.lamp(p[0], p[1])); k.bench(-18, 24.5, PI); k.bench(1, 24.5, PI); k.bench(14, 24.5, PI);
  return k.done();
}

// =====================================================================
// 8. MEMORIAL DEL BESO — bloque de hormigón inclinado con una ventana, en un claro del parque
// =====================================================================
const MEM_TREES = [[-24, -24, 1.3], [-12, -25, 1.1], [2, -24, 1.35], [15, -25, 1.15], [25, -22, 1.25], [-25, -10, 1.1], [-17, -14, 1], [24, -9, 1.2], [16, -13, 0.95], [-25, 5, 1.25], [25, 6, 1.1], [-23, 19, 1.1], [23, 20, 1.3], [-13, 25, 0.95], [14, 26, 1]];
function buildMemorial(T) {
  const k = new Kit(T);
  k.box(C.grass, 58, 0.14, 58, 0, 0, 0);
  [[-14, -8, 9], [12, 14, 7], [18, -16, 8], [-18, 16, 8]].forEach(p => k.cyl(C.grassD, p[2], p[2], 0.03, p[0], 0.13, p[1], 12));
  // senderos de grava y claro
  k.cyl(C.gravel, 9.5, 9.5, 0.05, 0, 0.14, 3, 20); k.cyl('#cbbd96', 6.6, 6.6, 0.03, 0, 0.18, 3, 20);
  k.box(C.gravel, 4, 0.05, 18, 0, 0.14, 20); k.box(C.gravel, 22, 0.05, 3.4, -17, 0.14, 4, 0.18); k.box(C.gravel, 22, 0.05, 3.4, 17, 0.14, 0.5, 0.12);
  // el bloque: hormigón inclinado con junta de encofrado y ventana que brilla
  k.at(0, 0, 0, -0.12, 0.06);
  k.box('#a9abad', 7.6, 6.8, 3.5, 0, -0.2, 0); k.box('#8a8c8f', 7.62, 0.05, 3.52, 0, 2.2, 0); k.box('#8a8c8f', 7.62, 0.05, 3.52, 0, 4.4, 0); k.box('#8a8c8f', 0.05, 6.6, 3.52, -1.0, 0, 0); k.box('#8a8c8f', 0.05, 6.6, 3.52, 1.6, 0, 0);
  k.box(C.black, 2, 2, 0.1, -2.3, 1.45, 1.72); k.box(S('#ffd9b0', { em: '#ffb878', ei: 0.9 }), 1.6, 1.6, 0.04, -2.3, 1.65, 1.77);
  // dos siluetas que se besan en la pantalla
  k.disc('#8a3b52', 0.4, -2.65, 2.6, 1.8, 0, 10); k.disc('#4a2f6a', 0.4, -1.97, 2.6, 1.805, 0, 10); k.quad('#8a3b52', 0.6, 0.6, -2.75, 1.66, 1.8); k.quad('#4a2f6a', 0.6, 0.6, -1.87, 1.66, 1.805);
  k.reset();
  // corona de flores con cinta arcoíris y velas
  k.ring('#2f7a3a', 0.8, 0.28, 2.6, 0.9, 2.4, false, 10, -0.12); RAINBOW.forEach((c, i) => k.ball(c, 0.22, 2.6 + Math.cos(i * TAU / 6) * 0.8, 0.9 + Math.sin(i * TAU / 6) * 0.8, 2.62, 1, 1, 1, 0));
  [[1.6, 3], [2.1, 3.3], [-0.6, 3.1]].forEach(p => { k.cyl('#c8322a', 0.14, 0.14, 0.4, p[0], 0.18, p[1], 6); k.ball(LAMP, 0.1, p[0], 0.68, p[1], 1, 1.4, 1, 0) });
  // atril informativo, bancos y farolas
  k.box(C.steel, 0.14, 1, 0.14, 6.2, 0.15, 9); k.box(C.steel, 1.6, 0.08, 1.1, 6.2, 1.1, 9, 0, 0.5); k.box(C.white, 1.3, 0.02, 0.8, 6.2, 1.16, 9.04, 0, 0.5);
  k.bench(-7.6, 7.5, PI / 2 + 0.3); k.bench(7.6, -0.5, -PI / 2 - 0.2); k.bench(-3, 11.2, PI);
  [[-3.4, 14], [3.4, 26], [-9.5, -2], [10, 6]].forEach(p => k.lamp(p[0], p[1], 0.1));
  // parterre con forma de triángulo rosa
  k.poly(C.bush, [[-3.4, 3], [3.4, 3], [0, -3]], 0.3, -13.5, 0.3, 17, 0, -PI / 2); k.poly('#ee7fa8', [[-2.9, 2.7], [2.9, 2.7], [0, -2.5]], 0.36, -13.5, 0.34, 17, 0, -PI / 2);
  for (let i = 0; i < 12; i++) { const u = (i % 4) / 3, v = Math.floor(i / 4) / 2; k.ball(i % 2 ? '#ff9cc0' : '#f7b4cf', 0.34, -13.5 + (u - 0.5) * 3.6 * (1 - v * 0.75), 0.6, 17 - 1.9 + v * 3.2, 1, 0.7, 1, 0) }
  // arboleda de tilos y arbustos
  MEM_TREES.forEach(t => k.tree(t[0], t[1], t[2], 0.1));
  [[-8, -12], [-4, -16], [7, -15], [10, -9], [-20, -2], [20, 12], [9, 20], [-8, 22], [-27, 26], [27, -27]].forEach((p, i) => k.bush(p[0], p[1], 0.9 + (i % 3) * 0.25, i % 3 === 2 ? '#3f7438' : C.bush));
  [[-10, -9], [8, -11], [12, 10]].forEach((p, i) => RAINBOW.forEach((c, j) => k.ball(c, 0.2, p[0] + (j % 3) * 0.6, 0.35, p[1] + Math.floor(j / 3) * 0.6 + i * 0.1, 1, 1, 1, 0)));
  return k.done();
}

// =====================================================================
// CIUDAD
// =====================================================================
export default {
  id: 'berlin',
  grid: [13, 13],
  sea: 'east',                       // el río Spree
  backdrop: 'flat',
  sky: { day: ['#4f8fd6', '#d5e4ee'], dusk: ['#3d3470', '#ff9e7a'], night: ['#05081a', '#1c2148'] },
  spawn: [2, 10],
  districts: [
    // Tiergarten: el gran parque, embajadas bajas entre tilos
    { id: 'tiergarten', rect: [0, 0, 4, 3], style: { minH: 8, maxH: 16, palette: ['#f2efe6', '#e6e0d0', '#d9e0d6', '#efe4cf'], roof: 'flat', density: 0.35, neon: false, trees: 1, tree: 'plane', ground: '#8f9a84' } },
    // Charlottenburg: casas señoriales de la Belle Époque y el bulevar comercial del oeste
    { id: 'charlottenburg', rect: [0, 4, 4, 7], style: { minH: 18, maxH: 26, palette: ['#efe6d2', '#e3d3b4', '#d9c7c0', '#cfd6cf', '#e9dcc6'], roof: 'mansard', density: 0.93, neon: true, trees: 0.7, tree: 'plane', ground: '#9a9a9e' } },
    // Mitte: el centro histórico y de gobierno, piedra arenisca y cristal
    { id: 'mitte', rect: [5, 0, 8, 7], style: { minH: 20, maxH: 34, palette: ['#d9cfba', '#c9c2b2', '#b8c4cc', '#e2dccf', '#a9b3ba'], roof: 'flat', density: 0.9, neon: false, trees: 0.5, tree: 'plane', ground: '#9b9b98' } },
    // Alexanderplatz: bloques prefabricados altos del Berlín Este
    { id: 'alex', rect: [9, 0, 12, 7], style: { minH: 24, maxH: 70, palette: ['#d6d2c6', '#c2c8cc', '#e0c9a0', '#b9b3a6', '#9fb2c0'], roof: 'flat', density: 0.85, neon: true, trees: 0.3, tree: 'plane', ground: '#8c8e92' } },
    // Schöneberg: el «barrio arcoíris», bloques de cinco alturas, tilos y neones
    { id: 'schoeneberg', rect: [0, 8, 5, 12], pride: true, style: { minH: 16, maxH: 20, palette: ['#e8d7b4', '#e2b99a', '#d9c48c', '#c9d2bd', '#e6c9c0', '#d3bfa6'], roof: 'mansard', density: 0.92, neon: true, trees: 0.75, tree: 'plane', ground: '#a09c95' } },
    // Kreuzberg y Friedrichshain: ladrillo, grafitis y clubes junto al Spree
    { id: 'kreuzberg', rect: [6, 8, 12, 12], style: { minH: 14, maxH: 22, palette: ['#b9604a', '#d9b38c', '#8f9aa3', '#e0c070', '#7fa39a', '#c98a9a'], roof: 'flat', density: 0.85, neon: true, trees: 0.5, tree: 'plane', ground: '#8a8a8a' } },
  ],
  landmarks: [
    { id: 'nollendorfplatz', block: [2, 10], size: [1, 1], solid: [[0, -14.5, 24.6, 15.4], [0, -7, 10.6, 5], [-27, -15, 2.8, 8], [-17.5, -15, 2.8, 8], [17.5, -15, 2.8, 8], [27, -15, 2.8, 8], [-20, 5, 2.4, 2.4, 5], [20, 5, 1.8, 1.8, 5.5], [-19.5, 17, 4.6, 3.2, 3]], build: buildNolle },
    { id: 'puerta_cuadriga', block: [6, 3], size: [1, 1], solid: [...[-14.6, -9.1, -3.7, 3.7, 9.1, 14.6].map(x => [x, -3, 2.4, 12.6]), [-16.9, -3, 2.8, 7.6], [16.9, -3, 2.8, 7.6], [-23.4, -3.3, 10.4, 15], [23.4, -3.3, 10.4, 15], [-21, 21, 12, 9, 1.5], [21, 21, 12, 9, 1.5]], build: buildPuerta },
    { id: 'columna_victoria', block: [1, 1], size: [1, 1], solid: [[0, 0, 20, 20]], build: buildColumna },
    { id: 'torre_esfera', block: [10, 3], size: [1, 1], solid: [[0, 0, 37, 37]], build: buildTorreTV },
    { id: 'galeria_muro', block: [11, 10], size: [2, 1], solid: [[-37, -6.2, 54, 1.6], [16.5, -6.2, 43, 1.6], [11.1, -4.8, 3.8, 2.4, 3], [-52, -19, 3.6, 3.6], [48.2, -2.4, 5, 5], [48.2, 8.4, 5, 5], ...[-12, -7.2, -2.4, 2.4, 7.2, 12].map(x => [53 + x, 3, 1.3, 7])], build: buildMuro },
    { id: 'cupula_cristal', block: [5, 1], size: [2, 1], solid: [[0, -8, 105, 39], [-46.5, -8, 14.6, 41.6], [46.5, -8, 14.6, 41.6], [0, 14.5, 36, 9, 6]], build: buildCupula },
    { id: 'iglesia_recuerdo', block: [2, 5], size: [1, 1], solid: [[5, -1, 21.6, 14.6], [-16.5, -8, 22.6, 22.6], [23.5, 10, 9, 9], [22, -19, 9.4, 9.4]], build: buildIglesia },
    { id: 'memorial_beso', block: [4, 2], size: [1, 1], solid: [[0, 0, 8.2, 4.2], ...MEM_TREES.map(t => [t[0], t[1], 1, 1])], build: buildMemorial },
  ],
};
