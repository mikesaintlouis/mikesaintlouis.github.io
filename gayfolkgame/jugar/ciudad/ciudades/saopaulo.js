// GAYFOLK: Pride City — São Paulo (Brasil). Barrio LGTBIQ+ principal: Largo do Arouche / República.
// Todo procedural: cada landmark se construye con un «Kit» que fusiona las piezas por material
// (una malla por material => pocos draw calls). Sin efectos al importar.

const PI = Math.PI;

// ---------- paleta ----------
const C = {
  conc: '#d2cec5', conc2: '#b3afa6', concD: '#8d8a84', white: '#f5f3ee', dark: '#262a33', glass: '#6f9fc0', glassD: '#2c3f55',
  red: '#d3202a', copper: '#5fae93', copperD: '#468f78', granite: '#a3a3a0', graniteD: '#83858a', graniteL: '#bdbdb8',
  stone: '#dfcda4', stone2: '#c9b488', stoneD: '#a8926a', cream: '#efe9da', cream2: '#ddd5c2',
  grass: '#6fb354', grassD: '#5a9f48', leaf: '#3f8a3c', leaf2: '#6fb548', trunk: '#6d4c34', palmT: '#b7ae9c', palmL: '#3f9a45', palmL2: '#2f7f3a',
  jac: '#8e6fd1', jac2: '#b79bea', ipe: '#f2c832', ipe2: '#ffe470', pink: '#f08ab8', pink2: '#f8b6d2',
  water: '#3f9fd6', waterD: '#2f7fb8', pave: '#d8d2c6', pave2: '#bfb8aa', paveD: '#3d4047', sand: '#e3d3a8', asph: '#4a4d55',
  green: '#2f5d46', gold: '#e2b23a', yellow: '#f2c230', wood: '#7a5a3e', bronze: '#5a7d68', brick: '#b9583f',
};
const RAINBOW = ['#e40303', '#ff8c00', '#ffed00', '#008026', '#24408e', '#732982'];
const FLOWERS = ['#ff4f79', '#ffd23f', '#ff8a3c', '#f7f3ee', '#c86bdc', '#ff3b3b', '#ff9ecb'];
// pseudoaleatorio determinista
function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 } }

// ---------- cachés de módulo ----------
const MATS = new Map();
const GEOS = new Map();
function mat(T, color, o = {}) {
  const key = color + JSON.stringify(o);
  let m = MATS.get(key);
  if (!m) {
    const p = { color, roughness: o.rough ?? 0.85, metalness: o.metal ?? 0, flatShading: true };
    if (o.night) { p.emissive = o.em || color; p.emissiveIntensity = 0 }           // el motor lo enciende de noche
    else if (o.em) { p.emissive = o.em; p.emissiveIntensity = o.ei ?? 0.3 }
    if (o.op) { p.transparent = true; p.opacity = o.op; p.depthWrite = false }
    if (o.side) p.side = T.DoubleSide;
    m = new T.MeshStandardMaterial(p);
    m.userData.night = !!o.night;
    MATS.set(key, m);
  }
  return m;
}
function geo(key, make) { let g = GEOS.get(key); if (!g) { g = make(); if (g.index) g = g.toNonIndexed(); GEOS.set(key, g) } return g }

// ---------- Kit: acumula geometría por material ----------
class Kit {
  constructor(T) {
    this.T = T; this.parts = new Map();
    this.M = new T.Matrix4(); this.Q = new T.Quaternion(); this.E = new T.Euler(); this.P = new T.Vector3(); this.S = new T.Vector3(); this.V = new T.Vector3();
    this.A = new T.Vector3(); this.B = new T.Vector3(); this.UP = new T.Vector3(0, 1, 0);
  }
  m(color, o) { return mat(this.T, color, o) }
  _push(m, g, M) {
    if (typeof m === 'string') m = this.m(m);
    let arr = this.parts.get(m); if (!arr) this.parts.set(m, arr = []);
    const a = g.attributes.position.array, V = this.V;
    for (let i = 0; i < a.length; i += 3) { V.set(a[i], a[i + 1], a[i + 2]).applyMatrix4(M); arr.push(V.x, V.y, V.z) }
  }
  put(m, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    if (g.index) g = g.toNonIndexed();
    this.Q.setFromEuler(this.E.set(rx, ry, rz, 'YXZ'));
    this.M.compose(this.P.set(x, y, z), this.Q, this.S.set(sx, sy, sz));
    this._push(m, g, this.M);
  }
  // caja con base en y
  box(m, w, h, d, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    const T = this.T; this.put(m, geo('box', () => new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)), x, y, z, rx, ry, rz, w, h, d);
  }
  // cilindro/cono truncado con base en y
  cyl(m, rt, rb, h, x = 0, y = 0, z = 0, seg = 8, ry = 0) {
    const T = this.T, k = (rt / (rb || 1e-6)).toFixed(3);
    if (rb > 0) this.put(m, geo('cyl' + seg + '_' + k, () => new T.CylinderGeometry(rt / rb, 1, 1, seg).translate(0, 0.5, 0)), x, y, z, 0, ry, 0, rb, h, rb);
    else this.put(m, new T.CylinderGeometry(rt, rb, h, seg).translate(0, h / 2, 0), x, y, z, 0, ry);
  }
  cone(m, r, h, x, y, z, seg = 8, ry = 0) { const T = this.T; this.put(m, geo('cone' + seg, () => new T.ConeGeometry(1, 1, seg).translate(0, 0.5, 0)), x, y, z, 0, ry, 0, r, h, r) }
  // esfera (icosaedro low-poly) centrada
  ball(m, r, x, y, z, sx = 1, sy = 1, sz = 1, det = 1) { const T = this.T; this.put(m, geo('ico' + det, () => new T.IcosahedronGeometry(1, det)), x, y, z, 0, 0, 0, r * sx, r * sy, r * sz) }
  // viga (caja) entre dos puntos
  beam(m, a, b, t = 0.4, t2 = t) {
    const T = this.T; this.A.set(a[0], a[1], a[2]); this.B.set(b[0], b[1], b[2]);
    const L = this.A.distanceTo(this.B); if (L < 1e-4) return;
    this.P.copy(this.A).add(this.B).multiplyScalar(0.5); this.V.copy(this.B).sub(this.A).normalize();
    this.Q.setFromUnitVectors(this.UP, this.V); this.M.compose(this.P, this.Q, this.S.set(t, L, t2));
    this._push(m, geo('cbox', () => new T.BoxGeometry(1, 1, 1)), this.M);
  }
  // tubo (cilindro) entre dos puntos
  tube(m, a, b, r = 0.4, seg = 8) {
    const T = this.T; this.A.set(a[0], a[1], a[2]); this.B.set(b[0], b[1], b[2]);
    const L = this.A.distanceTo(this.B); if (L < 1e-4) return;
    this.P.copy(this.A).add(this.B).multiplyScalar(0.5); this.V.copy(this.B).sub(this.A).normalize();
    this.Q.setFromUnitVectors(this.UP, this.V); this.M.compose(this.P, this.Q, this.S.set(r, L, r));
    this._push(m, geo('ccyl' + seg, () => new T.CylinderGeometry(1, 1, 1, seg)), this.M);
  }
  // tronco de pirámide rectangular (w×d abajo, w2×d2 arriba) con base en y
  frustum(m, w, d, w2, d2, h, x = 0, y = 0, z = 0, ry = 0) {
    const T = this.T, a = w / 2, b = d / 2, c = Math.max(w2 / 2, 0.001), e = Math.max(d2 / 2, 0.001);
    const v = [[-a, 0, b], [a, 0, b], [a, 0, -b], [-a, 0, -b], [-c, h, e], [c, h, e], [c, h, -e], [-c, h, -e]];
    const f = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7], [3, 2, 1, 0]], p = [];
    f.forEach(q => { [0, 1, 2, 0, 2, 3].forEach(i => p.push(...v[q[i]])) });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    this.put(m, g, x, y, z, 0, ry);
  }
  // tejado a dos aguas: cumbrera a lo largo de Z local
  gable(m, w, h, d, x = 0, y = 0, z = 0, ry = 0) {
    const T = this.T, s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
    this.put(m, new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), x, y, z, 0, ry);
  }
  // contorno de un vano con arco (de medio punto u ojival) añadido a una Shape/Path, recorrido de izquierda a derecha
  _arch(s, cx, w, h, pointed, y0 = 0) {
    const r = w / 2;
    s.lineTo(cx - r, y0);
    if (pointed) { const hs = y0 + Math.max(h - 0.866 * w, 0.2); s.lineTo(cx - r, hs); s.absarc(cx + r, hs, w, PI, PI * 2 / 3, true); s.absarc(cx - r, hs, w, PI / 3, 0, true) }
    else { const hs = y0 + Math.max(h - r, 0.1); s.lineTo(cx - r, hs); s.absarc(cx, hs, r, PI, 0, true) }
    s.lineTo(cx + r, y0);
  }
  // panel plano con forma de arco (ventana/puerta), mira a +Z local, base en y
  arch(m, w, h, x, y, z, ry = 0, pointed = false, depth = 0.3, seg = 5) {
    const T = this.T, key = 'arch' + [w, h, pointed, depth, seg].join('_');
    const g = geo(key, () => { const s = new T.Shape(); s.moveTo(-w / 2, 0); this._arch(s, 0, w, h, pointed); s.closePath(); return new T.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: seg }).translate(0, 0, -depth / 2) });
    this.put(m, g, x, y, z, 0, ry);
  }
  // muro con vanos en arco que llegan al suelo; holes: [{x,w,h,pointed}] ordenados por x. Grosor d centrado en z.
  archWall(m, w, h, d, holes, x = 0, y = 0, z = 0, ry = 0, seg = 6) {
    const T = this.T, s = new T.Shape(); s.moveTo(-w / 2, 0);
    holes.forEach(o => this._arch(s, o.x, o.w, o.h, o.pointed));
    s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.closePath();
    this.put(m, new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: seg }).translate(0, 0, -d / 2), x, y, z, 0, ry);
  }
  // sólido de revolución; pts: [[r,y],...]
  lathe(m, pts, x = 0, y = 0, z = 0, seg = 12, sx = 1, sz = 1, phi0 = 0, phiL = PI * 2) {
    const T = this.T; this.put(m, new T.LatheGeometry(pts.map(p => new T.Vector2(Math.max(p[0], 0.001), p[1])), seg, phi0, phiL), x, y, z, 0, 0, 0, sx, 1, sz);
  }
  // disco/cilindro con eje en Z (rosetones, relojes), centrado
  disc(m, r, t, x, y, z, ry = 0, seg = 16) { const T = this.T; this.put(m, geo('disc' + seg, () => new T.CylinderGeometry(1, 1, 1, seg).rotateX(PI / 2)), x, y, z, 0, ry, 0, r, r, t) }
  ring(m, r, tr, x, y, z, ry = 0, seg = 16) { const T = this.T; this.put(m, new T.TorusGeometry(r, tr, 4, seg), x, y, z, 0, ry) }

  // arco de toro (media rosca) en el plano XY, de 0 a `ang`
  arc(m, r, tr, x, y, z, ry = 0, ang = PI, seg = 14) { const T = this.T; this.put(m, new T.TorusGeometry(r, tr, 4, seg, ang), x, y, z, 0, ry) }
  // geometría de losa con planta poligonal [[x,z],...] y altura h
  planGeo(pts, h) {
    const T = this.T, s = new T.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], -p[1]) : s.moveTo(p[0], -p[1])); s.closePath();
    return new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-PI / 2);
  }
  plan(m, pts, h, x = 0, y = 0, z = 0) { this.put(m, this.planGeo(pts, h), x, y, z) }
  // curva cerrada suave que pasa por los puntos [[x,z],...]
  smooth(pts, n = 40) { const T = this.T; return new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], 0, p[1])), true, 'catmullrom', 0.5).getPoints(n).slice(0, n).map(v => [v.x, v.z]) }
  // tablero/tabla entre dos puntos: ancho w horizontal, canto th
  span(m, a, b, w = 1, th = 0.3) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], hl = Math.hypot(dx, dz), L = Math.hypot(hl, dy);
    this.box(m, L, th, w, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - th / 2, (a[2] + b[2]) / 2, Math.atan2(-dz, dx), 0, Math.atan2(dy, hl));
  }
  // hexaedro libre: v = 4 vértices de abajo + 4 de arriba (antihorario visto desde arriba empezando por -x,+z)
  hexa(m, v) {
    const T = this.T, f = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7], [3, 2, 1, 0]], p = [];
    f.forEach(q => { [0, 1, 2, 0, 2, 3].forEach(i => p.push(...v[q[i]])) });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); this.put(m, g);
  }

  // ----- vegetación y mobiliario -----
  // kind: 0 verde, 1 jacaranda (lila), 2 ipê amarillo, 3 rosa
  tree(x, z, s = 1, y = 0, kind = 0) {
    const h = 4.4 * s, c = [[C.leaf, C.leaf2], [C.jac, C.jac2], [C.ipe, C.ipe2], [C.pink, C.pink2]][kind];
    this.cyl(C.trunk, 0.26 * s, 0.42 * s, h, x, y, z, 5);
    this.ball(c[0], 2.8 * s, x, y + h + 1.2 * s, z, 1.15, 0.8, 1.15, 0); this.ball(c[1], 2.0 * s, x + 1.3 * s, y + h + 2.6 * s, z - 0.5 * s, 1.1, 0.8, 1.1, 0); this.ball(c[0], 1.8 * s, x - 1.4 * s, y + h + 2.2 * s, z + 0.9 * s, 1.1, 0.8, 1.1, 0);
  }
  // palmera imperial: tronco alto y liso, capitel verde y penacho
  palm(x, z, h = 14, y = 0, s = 1, n = 9) {
    this.cyl(C.palmT, 0.26 * s, 0.46 * s, h, x, y, z, 6); this.cyl(C.palmL, 0.3 * s, 0.34 * s, 1.8 * s, x, y + h, z, 6);
    const ty = y + h + 1.7 * s;
    for (let i = 0; i < n; i++) {
      const a = i * PI * 2 / n + h, c = Math.cos(a), sn = Math.sin(a), up = i % 3 === 0 ? 1.9 : 0.9;
      const p1 = [x + c * 2.4 * s, ty + up * s, z + sn * 2.4 * s], p2 = [x + c * 4.6 * s, ty + (up - 1.9) * s, z + sn * 4.6 * s];
      this.span(i % 2 ? C.palmL : C.palmL2, [x, ty, z], p1, 0.9 * s, 0.14); this.span(i % 2 ? C.palmL : C.palmL2, p1, p2, 0.7 * s, 0.12);
    }
  }
  lamp(x, z, y = 0, h = 4.6) {
    this.cyl(C.dark, 0.2, 0.3, 0.6, x, y, z, 6); this.cyl(C.dark, 0.08, 0.11, h - 0.6, x, y + 0.6, z, 5);
    this.ball(this.m('#fff1c4', { night: true, em: '#ffd070' }), 0.42, x, y + h + 0.3, z, 1, 1, 1, 0); this.cyl(C.dark, 0.3, 0.12, 0.16, x, y + h - 0.12, z, 6);
  }
  bench(x, z, ry = 0, y = 0) { this.box(C.wood, 2.2, 0.12, 0.6, x, y + 0.45, z, ry); this.box(C.wood, 2.2, 0.5, 0.1, x - Math.sin(ry) * 0.28, y + 0.6, z - Math.cos(ry) * 0.28, ry); this.box(C.dark, 1.9, 0.45, 0.4, x, y, z, ry) }
  // bandera arcoíris en mástil, ondea hacia +X local
  prideFlag(x, z, y = 0, h = 8, ry = 0) {
    this.cyl(C.white, 0.08, 0.1, h, x, y, z, 5);
    RAINBOW.forEach((c, i) => this.box(c, 3, 0.34, 0.08, x + Math.cos(ry) * 1.6, y + h - 0.4 - i * 0.34, z - Math.sin(ry) * 1.6, ry));
  }
  // franjas arcoíris pintadas en el suelo, a lo largo de X local
  rainbow(x, z, w, band = 1, ry = 0, y = 0.13) {
    RAINBOW.forEach((c, i) => { const o = (i - 2.5) * band; this.box(c, w, 0.05, band, x + Math.sin(ry) * o, y, z + Math.cos(ry) * o, ry) });
  }
  // mosaico de «pedra portuguesa»: damero blanco y negro en una franja
  mosaic(x, z, w, d, t = 2, y = 0.12) {
    const nx = Math.round(w / t), nz = Math.round(d / t); this.box(C.white, w, 0.03, d, x, y, z);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if ((i + j) % 2) this.box(C.paveD, w / nx, 0.04, d / nz, x - w / 2 + (i + 0.5) * w / nx, y, z - d / 2 + (j + 0.5) * d / nz);
  }
  // muro con grafiti: bloques de color sobre la cara que mira a ry
  graffiti(x, z, ry, len, h, seed = 1, y = 0) {
    const R = rnd(seed), cols = ['#ff4f79', '#ffd23f', '#35c4c0', '#7c5cc4', '#ff8a3c', '#4fd16b', '#3a7bf0', '#f7f3ee'];
    const cx = Math.cos(ry), sx = -Math.sin(ry), n = Math.round(len / 2.2);
    this.box(C.conc2, len, h, 0.5, x - Math.sin(ry) * 0.3, y, z - Math.cos(ry) * 0.3, ry);
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * len - len / 2, hh = h * (0.35 + R() * 0.6); this.box(cols[Math.floor(R() * cols.length)], len / n * (0.7 + R() * 0.5), hh, 0.12, x + cx * u, y + R() * (h - hh), z + sx * u, ry) }
  }
  done() {
    const T = this.T, g = new T.Group();
    this.parts.forEach((arr, m) => {
      const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(arr, 3)); bg.computeVertexNormals(); bg.computeBoundingSphere();
      const mesh = new T.Mesh(bg, m); if (m.userData.night) mesh.userData.night = true; if (m.transparent) mesh.renderOrder = 2; g.add(mesh);
    });
    return g;
  }
}
const warm = k => k.m('#ffe2a0', { night: true, em: '#ffc860' });

// =====================================================================
// 1. LARGO DO AROUCHE (spawn) — mercado de flores, arco arcoíris, jacarandas
// =====================================================================
function flowerStall(k, x, z, col, seed) {
  const R = rnd(seed), W = warm(k);
  k.box(C.green, 8.2, 0.25, 4.8, x, 3.3, z);
  k.box(col, 8.6, 0.16, 3.2, x, 2.95, z + 3.3, 0, 0.26);                                   // toldo
  for (let i = 0; i < 5; i++) k.box(C.white, 0.85, 0.17, 3.2, x - 3.44 + i * 1.72, 2.96, z + 3.3, 0, 0.26);
  k.box(col, 8.6, 0.5, 0.1, x, 2.1, z + 4.82);
  [-1, 1].forEach(a => [-1, 1].forEach(b => k.cyl(C.green, 0.1, 0.12, 3.3, x + a * 3.9, 0.12, z + b * 2.2, 5)));
  k.box('#33473c', 7.8, 3.2, 0.3, x, 0.12, z - 2.2); k.box(W, 6.6, 0.4, 0.12, x, 2.7, z - 2.0);
  // gradas con cubos de flores
  for (let r = 0; r < 3; r++) {
    const zz = z + 2.9 - r * 1.15, hh = 0.4 + r * 0.5; k.box(C.wood, 7.6, hh, 1.1, x, 0.12, zz);
    for (let i = 0; i < 6; i++) {
      const fx = x - 3.1 + i * 1.24, c = FLOWERS[Math.floor(R() * FLOWERS.length)];
      k.cyl('#55616b', 0.3, 0.22, 0.42, fx, 0.12 + hh, zz, 6); k.cone(C.leaf2, 0.42, 0.5, fx, 0.5 + hh, zz, 5); k.ball(c, 0.44, fx, 1.15 + hh, zz, 1, 0.8, 1, 0);
    }
  }
  // macetas colgantes
  [-2.6, 0, 2.6].forEach(o => { k.cyl(C.dark, 0.02, 0.02, 0.7, x + o, 2.6, z + 1.2, 3); k.ball(FLOWERS[Math.floor(R() * 7)], 0.4, x + o, 2.4, z + 1.2, 1, 0.8, 1, 0) });
}
function buildArouche(T) {
  const k = new Kit(T), W = warm(k), R = rnd(11);
  k.box(C.pave, 58, 0.12, 58, 0, 0, 0);
  // cenefa de pedra portuguesa en el borde y paseo central
  k.mosaic(0, 28, 58, 2, 2); k.mosaic(-28, -1, 2, 56, 2); k.mosaic(28, -1, 2, 56, 2);
  k.cyl(C.pave2, 11.5, 11.5, 0.03, 0, 0.12, -3, 24); k.cyl(C.white, 9.6, 9.6, 0.03, 0, 0.14, -3, 24);
  // senda arcoíris desde el sur hasta el parterre
  k.rainbow(0, 16.5, 20, 1.2, PI / 2);
  // puestos del mercado de flores (lado norte)
  ['#e8437b', '#f2a23a', '#3aa6a0', '#7c5cc4', '#e8437b'].forEach((c, i) => flowerStall(k, -22.5 + i * 11.25, -23.5, c, 20 + i));
  // parterre central con estatua de bronce
  k.cyl(C.granite, 6.2, 6.4, 0.5, 0, 0.12, -3, 16); k.cyl(C.grass, 5.7, 5.7, 0.15, 0, 0.55, -3, 16);
  for (let i = 0; i < 16; i++) { const a = i * PI / 8; k.ball(FLOWERS[i % 7], 0.55, Math.sin(a) * 4.6, 1.0, -3 + Math.cos(a) * 4.6, 1, 0.7, 1, 0) }
  for (let i = 0; i < 8; i++) { const a = i * PI / 4 + 0.3; k.ball(C.leaf2, 0.7, Math.sin(a) * 2.9, 1.0, -3 + Math.cos(a) * 2.9, 1, 0.7, 1, 0) }
  k.box(C.graniteL, 2.2, 0.5, 2.2, 0, 0.6, -3); k.box(C.granite, 1.7, 1.9, 1.7, 0, 1.1, -3); k.box(C.graniteL, 2.0, 0.3, 2.0, 0, 3.0, -3);
  const BZ = k.m(C.bronze, { rough: 0.5, metal: 0.5 });
  k.cyl(BZ, 0.3, 0.55, 1.5, 0, 3.3, -3, 6); k.cyl(BZ, 0.36, 0.3, 0.9, 0, 4.8, -3, 6); k.ball(BZ, 0.34, 0, 6.05, -3, 1, 1.1, 1, 0);
  k.beam(BZ, [0.3, 5.5, -3], [1.0, 6.5, -2.8], 0.2); k.beam(BZ, [-0.3, 5.5, -3], [-0.8, 4.7, -2.6], 0.2); k.ball(FLOWERS[0], 0.3, 1.05, 6.75, -2.8, 1, 1, 1, 0);
  // arco arcoíris de bienvenida con nubes
  RAINBOW.forEach((c, i) => k.arc(c, 7.2 - i * 0.52, 0.3, 0, 0.42, 9.5, 0, PI, 16));
  [-1, 1].forEach(s => { k.ball(C.white, 1.5, s * 5.9, 1.35, 9.5, 1.2, 0.8, 0.9, 0); k.ball(C.white, 1.1, s * 7.2, 1.05, 9.9, 1, 0.8, 0.9, 0); k.ball(C.white, 1.0, s * 4.6, 0.95, 10, 1, 0.8, 0.9, 0) });
  // café con sombrillas de colores (este)
  k.box('#f3e9d8', 9, 4.2, 6, 23, 0.12, 3); k.box(C.pink, 9.4, 0.4, 6.4, 23, 4.3, 3); k.box(W, 0.12, 2.2, 4.4, 18.45, 1.0, 3); k.box('#e8437b', 2.6, 0.14, 6.2, 17.3, 3.3, 3, 0, 0, 0.22);
  [0, 1, 2, 3].forEach(i => {
    const tx = 13.6 + (i % 2) * 2.2, tz = -1.5 + i * 3.4;
    k.cyl(C.white, 0.6, 0.6, 0.06, tx, 0.86, tz, 8); k.cyl(C.dark, 0.06, 0.06, 0.8, tx, 0.12, tz, 4);
    k.cyl(C.dark, 0.05, 0.05, 2.6, tx, 0.9, tz, 4); k.cone(RAINBOW[(i * 2 + 1) % 6], 1.7, 0.7, tx, 3.2, tz, 6);
    [-1, 1].forEach(s => k.box('#e9c58f', 0.5, 0.5, 0.5, tx, 0.12, tz + s * 1.0));
  });
  // quiosco de prensa y bancos (oeste)
  k.box('#3aa6a0', 4.4, 3, 3.4, -23.5, 0.12, 4); k.box(C.white, 5.2, 0.25, 4.4, -23.5, 3.1, 4); k.box(W, 0.12, 1.4, 2.6, -21.25, 1.1, 4);
  for (let i = 0; i < 4; i++) k.box(FLOWERS[i + 1], 0.14, 0.5, 0.5, -21.2, 0.5, 2.9 + i * 0.72);
  k.bench(-20, 13, PI / 2); k.bench(-20, 19, PI / 2); k.bench(20, 18, -PI / 2); k.bench(-9, -12, 0.5); k.bench(9, -12, -0.5);
  // jacarandas, ipês y palmeras
  k.tree(-13, -12, 1.25, 0.12, 1); k.tree(13, -12, 1.2, 0.12, 1); k.tree(-15, 6, 1.3, 0.12, 1); k.tree(22, 12.5, 1.1, 0.12, 2);
  k.tree(-24, 24, 1.1, 0.12, 2); k.tree(24, 24, 1.15, 0.12, 1); k.tree(-23, -9, 1, 0.12, 0);
  k.palm(-24, 13.5, 11, 0.12); k.palm(24, -9, 12, 0.12); k.palm(-10.5, 22, 9.5, 0.12, 0.9);
  // farolas y banderas del Orgullo
  [[-9, 9.5], [9, 9.5], [-17, -6], [17, -8], [-10, 26], [12, 26]].forEach(p => k.lamp(p[0], p[1], 0.12));
  k.prideFlag(-17.5, 23, 0.12, 9, 0); k.prideFlag(17.5, 21.5, 0.12, 9, 0); k.prideFlag(-6.6, -9.5, 0.12, 7, 0.4); k.prideFlag(6.6, -9.5, 0.12, 7, -0.4);
  // pétalos caídos de jacaranda
  for (let i = 0; i < 26; i++) { const a = R() * 6.28, r = R() * 5; k.box(C.jac2, 0.4, 0.02, 0.4, [-13, 13, -15][i % 3] + Math.cos(a) * r, 0.13, [-12, -12, 6][i % 3] + Math.sin(a) * r, R() * 3) }
  return k.done();
}

// =====================================================================
// 2. MUSEO SUSPENDIDO — caja de vidrio colgada de dos pórticos rojos sobre un vano libre
// =====================================================================
function buildMasp(T) {
  const k = new Kit(T), W = warm(k), R = rnd(5);
  const RED = k.m(C.red, { rough: 0.6 }), GL = k.m('#5f93b8', { rough: 0.25, metal: 0.4 }), GLN = k.m('#a8cfe4', { night: true, em: '#ffe2a0', rough: 0.3 });
  const L = 76, D = 27, Y0 = 8.6, H = 12.4, Z = -7;
  k.box(C.pave, 132, 0.12, 58, 0, 0, 0);
  // explanada del vano libre con despiece
  k.box('#c6c0b4', 92, 0.05, 41, 0, 0.12, Z);
  for (let i = -5; i <= 5; i++) k.box(C.pave2, 0.2, 0.06, 41, i * 8.3, 0.12, Z); for (let j = -2; j <= 2; j++) k.box(C.pave2, 92, 0.06, 0.2, 0, 0.12, Z + j * 8.2);
  // pórticos rojos: 4 pilares y 2 vigas
  [-1, 1].forEach(sz => {
    const pz = Z + sz * (D / 2 - 2.2);
    [-1, 1].forEach(sx => { k.box(RED, 3, Y0 + H + 3.9, 4.4, sx * (L / 2 + 1.3), 0.12, pz); k.box(C.concD, 3.6, 0.5, 5, sx * (L / 2 + 1.3), 0.12, pz) });
    k.box(RED, L + 5.6, 3.5, 3, 0, Y0 + H + 0.52, pz);
  });
  // caja suspendida: losas de hormigón y vidrio
  k.box(C.conc, L, 1.1, D, 0, Y0, Z); k.box(C.conc, L, 1.0, D, 0, Y0 + H - 1, Z); k.box(C.conc, L, 0.5, D, 0, Y0 + 5.9, Z);
  k.box(GL, L - 0.7, H - 2, D - 0.7, 0, Y0 + 1, Z);
  for (let i = 0; i <= 30; i++) { const x = -L / 2 + 0.4 + i * (L - 0.8) / 30; [-1, 1].forEach(s => k.box('#dfe4e6', 0.16, H - 2, 0.22, x, Y0 + 1, Z + s * (D / 2 - 0.3))) }
  for (let i = 0; i <= 10; i++) { const z = Z - D / 2 + 0.4 + i * (D - 0.8) / 10; [-1, 1].forEach(s => k.box('#dfe4e6', 0.22, H - 2, 0.16, s * (L / 2 - 0.3), Y0 + 1, z)) }
  for (let i = 0; i < 30; i++) for (let f = 0; f < 2; f++) [-1, 1].forEach(s => { if (R() < 0.42) k.box(GLN, (L - 0.8) / 30 - 0.2, f ? 4.7 : 4.5, 0.1, -L / 2 + 0.4 + (i + 0.5) * (L - 0.8) / 30, Y0 + 1.2 + f * 5.3, Z + s * (D / 2 - 0.32)) });
  // cubierta: lucernarios
  for (let i = -3; i <= 3; i++) k.box(C.conc2, 6, 0.5, 14, i * 9.6, Y0 + H, Z);
  // bajo el vano: núcleo de escalera, ascensor de vidrio y bancos
  k.box(C.conc2, 9, Y0, 6, -24, 0.12, Z - 5); k.box(RED, 1.2, 2.6, 0.2, -24, 0.12, Z - 1.95); k.box(GL, 3, Y0, 3, -15.5, 0.12, Z - 5); k.box(C.conc, 3.3, 0.3, 3.3, -15.5, 3.2, Z - 5);
  k.span(C.conc, [-33, 0.3, Z + 1.4], [-19, Y0, Z + 1.4], 2.4, 0.5);                           // escalera suspendida
  [[-4, -9], [10, -9], [24, -9]].forEach(p => k.box(C.conc, 5, 0.5, 1.2, p[0], 0.12, Z + p[1]));
  // feria de antigüedades: carpas blancas
  [[-2, 0], [9, 3], [20, 0], [31, 3]].forEach(([x, dz], i) => {
    const z = Z + dz; [-1, 1].forEach(a => [-1, 1].forEach(b => k.cyl(C.dark, 0.06, 0.06, 2.4, x + a * 2, 0.12, z + b * 2, 4)));
    k.cone(i % 2 ? '#fff6e0' : C.white, 3.2, 1.5, x, 2.5, z, 4, PI / 4); k.box(C.wood, 3.4, 0.9, 1.4, x, 0.12, z);
    for (let j = 0; j < 4; j++) k.box(['#c86bdc', '#e2b23a', '#3aa6a0', '#d3202a'][(i + j) % 4], 0.45, 0.4 + (j % 2) * 0.3, 0.45, x - 1.2 + j * 0.8, 1.02, z);
  });
  // mirador trasero con barandilla y jardineras
  k.box(C.conc2, 92, 1.1, 0.5, 0, 0.12, -27.6); for (let i = -4; i <= 4; i++) { k.box(C.conc, 5, 0.9, 1.6, i * 10, 0.12, -26.2); k.ball(i % 2 ? C.leaf2 : C.pink, 1.0, i * 10 - 1.2, 1.3, -26.2, 1.3, 0.6, 0.7, 0); k.ball(C.leaf, 1.0, i * 10 + 1.2, 1.3, -26.2, 1.3, 0.6, 0.7, 0) }
  // la gran avenida: alfombra arcoíris del desfile, camión del Orgullo y farolas
  k.rainbow(0, 24.6, 132, 1.0, 0);
  const tx = -50, tz = 15.5;
  k.box('#f7f3ee', 10.5, 1.3, 3.2, tx, 1.0, tz); RAINBOW.forEach((c, i) => { k.box(c, 10.6 / 6, 1.0, 0.08, tx - 5.3 + (i + 0.5) * 10.6 / 6, 1.15, tz + 1.62); k.box(c, 10.6 / 6, 1.0, 0.08, tx - 5.3 + (i + 0.5) * 10.6 / 6, 1.15, tz - 1.62) });
  k.box('#e8437b', 2.6, 2.7, 3.0, tx + 6.7, 0.5, tz); k.box(C.glassD, 0.1, 1.1, 2.5, tx + 8.02, 1.9, tz); k.box(C.glassD, 1.4, 1.0, 3.06, tx + 7.0, 1.95, tz);
  [-3.6, 0, 6.6].forEach(o => [-1, 1].forEach(s => k.disc(C.dark, 0.62, 0.5, tx + o, 0.74, tz + s * 1.45, 0, 10)));
  k.box(C.dark, 2.2, 2.4, 2.6, tx - 4, 2.3, tz); k.box(C.dark, 2.2, 2.4, 2.6, tx + 3.6, 2.3, tz); [-4, 3.6].forEach(o => [0.45, 1.5].forEach(y => [-1, 1].forEach(s => k.disc('#5a5f6a', 0.42, 0.1, tx + o, 2.3 + y, tz + s * 1.31, 0, 8))));
  k.box(C.gold, 6.2, 0.12, 0.1, tx - 0.2, 3.3, tz + 1.5); k.box(C.gold, 6.2, 0.12, 0.1, tx - 0.2, 3.3, tz - 1.5);
  for (let i = 0; i < 13; i++) { const a = i * PI / 12; k.ball(RAINBOW[i % 6], 0.5, tx - 0.2 + Math.cos(a) * 3, 2.4 + Math.sin(a) * 3.2, tz, 1, 1, 1, 0) }
  for (let i = -6; i <= 6; i++) if (Math.abs(i) !== 4) k.lamp(i * 10 + 5, 20.2, 0.12, 6);
  [-12, 12, 36].forEach(x => k.prideFlag(x, 20.4, 0.12, 9, 0));
  // arboleda (oeste) con palmeras y jacarandas
  k.box(C.grass, 19, 0.2, 30, -56, 0.12, -13); k.box(C.conc2, 19.6, 0.35, 0.5, -56, 0.12, 2.2); k.box(C.conc2, 0.5, 0.35, 30, -46.3, 0.12, -13);
  k.tree(-60, -23, 1.5, 0.3, 0); k.tree(-51, -20, 1.3, 0.3, 1); k.tree(-59, -11, 1.4, 0.3, 0); k.tree(-51, -6, 1.2, 0.3, 2); k.tree(-61, -1.5, 1.1, 0.3, 1); k.palm(-54.5, -13.5, 15, 0.3); k.palm(-49.5, -23.5, 12, 0.3);
  // torre de oficinas con antena de celosía y mural (este)
  const X = 55.5, TZ = -12, TH = 46;
  k.box('#c9d2d6', 17, TH, 17, X, 0.12, TZ); k.box(C.dark, 17.3, 4, 17.3, X, 0.12, TZ); k.box(W, 10, 2.6, 0.2, X, 0.8, TZ + 8.7);
  for (let f = 0; f < 12; f++) { k.box(C.glassD, 15.4, 2.0, 17.2, X + 0.9, 5.4 + f * 3.4, TZ); k.box(C.glassD, 17.2, 2.0, 14, X, 5.4 + f * 3.4, TZ + 0.9) }
  for (let i = 0; i < 16; i++) k.box(GLN, 2.4, 1.9, 0.12, X - 6 + (i % 5) * 3.2, 5.45 + Math.floor(R() * 12) * 3.4, TZ + 8.62);
  k.box(C.conc, 17.6, 0.8, 17.6, X, TH + 0.12, TZ); k.box(C.conc2, 8, 3, 8, X, TH + 0.9, TZ);
  // mural de colores en la medianera oeste
  { const cols = ['#ff4f79', '#ffd23f', '#35c4c0', '#7c5cc4', '#ff8a3c', '#3a7bf0', '#4fd16b']; for (let i = 0; i < 5; i++) for (let j = 0; j < 12; j++) k.box(cols[Math.floor(R() * 7)], 0.14, 3.4, 3.1, X - 8.52, 5 + j * 3.4, TZ - 6.2 + i * 3.1) }
  // antena roja y blanca
  const A0 = TH + 3.9, AH = 40, seg = 8;
  for (let s = 0; s < seg; s++) {
    const y0 = A0 + s * AH / seg, y1 = y0 + AH / seg, r0 = 3.2 - s * 0.34, r1 = 3.2 - (s + 1) * 0.34, c = s % 2 ? C.white : C.red;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], i, arr) => {
      const n = arr[(i + 1) % 4];
      k.beam(c, [X + a * r0, y0, TZ + b * r0], [X + a * r1, y1, TZ + b * r1], 0.3);
      k.beam(c, [X + a * r0, y0, TZ + b * r0], [X + n[0] * r1, y1, TZ + n[1] * r1], 0.16); k.beam(c, [X + a * r1, y1, TZ + b * r1], [X + n[0] * r1, y1, TZ + n[1] * r1], 0.18);
    });
  }
  k.cyl(C.red, 0.12, 0.2, 7, X, A0 + AH, TZ, 5); k.ball(k.m('#ff5a5a', { night: true, em: '#ff2020' }), 0.5, X, A0 + AH + 7.2, TZ, 1, 1, 1, 0);
  [14, 26].forEach(h => [-1, 1].forEach(s => k.disc(C.white, 1.1, 0.4, X + s * 2.6, A0 + h, TZ + 1.5, s * 0.6, 10)));
  return k.done();
}

// =====================================================================
// 3. EDIFICIO DE LA OLA — gran bloque residencial en S con lamas horizontales
// =====================================================================
const copanF = x => -7 + 9 * Math.sin(PI * x / 50), copanD = x => 9 * PI / 50 * Math.cos(PI * x / 50);
function buildCopan(T) {
  const k = new Kit(T), W = warm(k), R = rnd(7), f = copanF, df = copanD;
  const outline = (half, xe, n = 30) => {
    const a = [], b = [];
    for (let i = 0; i <= n; i++) { const x = -xe + 2 * xe * i / n, d = df(x), l = Math.hypot(1, d), nx = -d / l, nz = 1 / l; a.push([x + nx * half, f(x) + nz * half]); b.push([x - nx * half, f(x) - nz * half]) }
    return a.concat(b.reverse());
  };
  const at = (x, off) => { const d = df(x), l = Math.hypot(1, d); return [x - d / l * off, f(x) + off / l, -Math.atan(d)] };
  k.box(C.pave, 132, 0.12, 58, 0, 0, 0);
  // zócalo comercial con galería y marquesina
  k.plan('#9d9a93', outline(9.3, 54), 5, 0, 0.12, 0); k.plan(C.white, outline(10.4, 54.8), 0.5, 0, 5.1, 0);
  for (let i = 0; i < 20; i++) { const [x, z, ry] = at(-49 + i * 5.16, 9.36); k.box(i % 4 === 2 ? C.dark : W, 3.9, 3.2, 0.14, x, 0.7, z, ry); if (i % 3 === 0) k.box(['#e8437b', '#3aa6a0', '#f2a23a'][(i / 3) % 3 | 0], 4.2, 0.6, 0.5, x, 4.1, z + 0.2, ry) }
  for (let i = 0; i < 20; i++) { const [x, z, ry] = at(-49 + i * 5.16, -9.36); k.box(C.glassD, 3.6, 2.6, 0.14, x, 1.2, z, ry) }
  for (let i = 0; i < 26; i++) { const [x, z] = at(-52 + i * 4.16, 9.9); k.cyl(C.conc, 0.1, 0.1, 0.9, x, 5.6, z, 4) }
  // cuerpo y lamas (brise-soleil) cada planta
  const BH = 64.4, B0 = 5.6;
  k.plan(k.m('#34465a', { rough: 0.35, metal: 0.2 }), outline(6.3, 50), BH, 0, B0, 0);
  const fin = k.planGeo(outline(7.5, 50.7, 34), 0.42);
  for (let i = 0; i < 30; i++) k.put(C.white, fin, 0, B0 + 2.0 + i * 2.1, 0);
  k.plan(C.white, outline(7.6, 50.8), 1.2, 0, B0 + BH, 0);
  // testeros ciegos y nervios verticales
  [-50, 50].forEach(x => { const [px, pz, ry] = at(x, 0); k.box(C.cream, 0.8, BH, 14.4, px, B0, pz, ry) });
  for (let i = 0; i <= 26; i++) { const [x, z, ry] = at(-49 + i * 3.77, -6.6); k.box(C.cream, 0.55, BH, 0.7, x, B0, z, ry) }
  for (let i = 0; i <= 8; i++) { const [x, z, ry] = at(-48 + i * 12, 6.75); k.box(C.cream, 0.5, BH, 1.0, x, B0, z, ry) }
  // ventanas: algunas iluminadas de noche, cortinas de colores
  const GLL = k.m('#7fa3bd', { rough: 0.3 }), curt = ['#f2a23a', '#e8cf9a', '#c9d8e2', '#e8437b'];
  for (let i = 0; i < 150; i++) {
    const [x, z, ry] = at(-47 + R() * 94, 6.38), y = B0 + 0.5 + Math.floor(R() * 30) * 2.1, t = R();
    k.box(t < 0.45 ? W : t < 0.8 ? GLL : curt[Math.floor(R() * 4)], 2.2 + R() * 2.4, 1.45, 0.14, x, y, z, ry);
  }
  for (let i = 0; i < 60; i++) { const [x, z, ry] = at(-47 + R() * 94, -6.38), y = B0 + 0.6 + Math.floor(R() * 30) * 2.1; k.box(R() < 0.5 ? W : GLL, 2.6, 1.3, 0.14, x, y, z, ry) }
  // azotea: depósitos, casetones y antena
  const top = B0 + BH + 1.2;
  [[-34, 9, 5], [-8, 14, 4], [16, 8, 6], [38, 11, 4]].forEach(([x, w, h]) => { const [px, pz, ry] = at(x, 0); k.box(C.conc, w, h, 6.5, px, top, pz, ry); k.box(C.conc2, w + 0.6, 0.4, 7.1, px, top + h, pz, ry) });
  { const [px, pz] = at(-22, 0); k.cyl(C.conc, 2.6, 2.6, 3.4, px, top, pz, 10); k.cyl(C.conc2, 2.9, 2.9, 0.3, px, top + 3.4, pz, 10) }
  { const [px, pz] = at(16, 0); k.cyl(C.dark, 0.14, 0.2, 13, px, top + 6.4, pz, 5); k.ball(k.m('#ff5a5a', { night: true, em: '#ff2020' }), 0.45, px, top + 19.6, pz, 1, 1, 1, 0) }
  for (let i = 0; i <= 24; i++) { const [x, z] = at(-49 + i * 4.08, 7.2); k.cyl(C.conc2, 0.08, 0.08, 1.1, x, top, z, 4) }
  // plaza delantera: mosaico, jacarandas, bancos, muros de grafiti
  k.mosaic(0, 27.5, 110, 3, 1.5);
  [[-40, 23, 1], [-24, 22.5, 0], [22, 21.5, 2], [40, 15, 1], [56, 23, 0], [-58, 23, 1]].forEach(([x, z, kd], i) => { k.cyl(C.conc2, 1.6, 1.6, 0.4, x, 0.12, z, 8); k.tree(x, z, 1.15 + (i % 2) * 0.2, 0.3, kd) });
  [-32, -14, 4, 30, 48].forEach(x => k.lamp(x, 24.6, 0.12, 5.4)); k.bench(-32, 21); k.bench(30, 22); k.bench(4, 21);
  k.graffiti(64.6, 2, -PI / 2, 40, 4.6, 3, 0.12); k.graffiti(-64.6, -2, PI / 2, 40, 4.6, 9, 0.12);
  k.palm(60, -22, 13, 0.12); k.palm(-60, 20, 12, 0.12); k.tree(-56, -25, 1.2, 0.12, 0); k.tree(48, -25, 1.3, 0.12, 2); k.tree(-36, -26, 1.1, 0.12, 1);
  return k.done();
}

// =====================================================================
// 4. CATEDRAL DE LAS PALMERAS — neogótica de granito, agujas y cúpula de cobre verde, plaza con palmeras imperiales
// =====================================================================
function seTower(k, x, z, B) {
  const G = C.granite, G2 = C.graniteD, CU = C.copper;
  k.box(G, 10, 45, 10, x, B, z);
  [13, 25, 35.5, 45].forEach(y => k.box(G2, 10.7, 0.6, 10.7, x, B + y, z));
  [-1, 1].forEach(a => [-1, 1].forEach(b => { k.box(G2, 1.7, 39, 1.7, x + a * 5, B, z + b * 5); k.box(C.graniteL, 2, 0.5, 2, x + a * 5, B + 39, z + b * 5); k.cone(CU, 1.15, 4.4, x + a * 5, B + 39.5, z + b * 5, 4, PI / 4) }));
  [[0, 1, 0], [1, 0, PI / 2], [0, -1, PI], [-1, 0, -PI / 2]].forEach(([ax, az, ry]) => {
    if (az < 0) { k.gable(G2, 5, 3.2, 0.5, x, B + 45.6, z - 4.8, ry); return }                     // la cara trasera queda oculta por la nave
    const tx = Math.cos(ry), tz = -Math.sin(ry), px = x + ax * 5.02, pz = z + az * 5.02;
    k.arch(C.graniteL, 3.2, 8.6, px, B + 14.4, pz, ry, true, 0.3, 4); k.arch(C.glassD, 2.2, 7.4, px, B + 14.8, pz, ry, true, 0.5, 4);
    [-1.7, 1.7].forEach(o => { k.arch(C.graniteL, 2.3, 8, px + tx * o, B + 26.2, pz + tz * o, ry, true, 0.3, 4); k.arch(C.glassD, 1.5, 7, px + tx * o, B + 26.6, pz + tz * o, ry, true, 0.5, 4) });
    [-1.7, 1.7].forEach(o => { k.arch(C.graniteL, 2.4, 8, px + tx * o, B + 36.4, pz + tz * o, ry, true, 0.3, 4); k.arch(C.dark, 1.6, 7.2, px + tx * o, B + 36.6, pz + tz * o, ry, true, 0.5, 4) });
    k.gable(G2, 5, 3.2, 0.5, px - ax * 0.2, B + 45.6, pz - az * 0.2, ry);                              // gablete en cada cara
  });
  k.cyl(CU, 4.3, 5.2, 2.6, x, B + 45.6, z, 8, PI / 8); k.cone(CU, 4.3, 25, x, B + 48.2, z, 8, PI / 8);
  for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8; k.beam(C.copperD, [x + Math.sin(a) * 4.3, B + 48.2, z + Math.cos(a) * 4.3], [x, B + 73.2, z], 0.3) }
  k.ball(C.gold, 0.55, x, B + 73.6, z, 1, 1, 1, 0); k.cyl(C.gold, 0.06, 0.1, 2.4, x, B + 73.8, z, 4);
}
function buildSe(T) {
  const k = new Kit(T), G = C.granite, G2 = C.graniteD, GL = C.graniteL, CU = C.copper, CUD = C.copperD;
  const STN = k.m('#5d83d8', { night: true, em: '#ffcf70', rough: 0.4 }), B = 1.5, FZ = -3;   // FZ: plano de fachada
  k.box(C.pave, 58, 0.12, 132, 0, 0, 0);
  // escalinata
  for (let i = 0; i < 4; i++) k.box(GL, 44 - i * 1.2, 0.38, 9 - i * 1.5, 0, 0.12 + i * 0.36, FZ + 2.6 - i * 0.75);
  k.box(G2, 42, B, 62, 0, 0.12, FZ - 31);
  // torres
  seTower(k, -13.5, FZ - 5, B); seTower(k, 13.5, FZ - 5, B);
  // cuerpo central de fachada: portada ojival, rosetón y gablete
  k.box(G, 17.4, 30, 8, 0, B, FZ - 5); k.gable(G, 17.4, 8, 1.2, 0, B + 30, FZ - 1.6); k.gable(G2, 18.6, 8.6, 0.5, 0, B + 30, FZ - 0.95);
  k.arch(GL, 9.4, 14.4, 0, B, FZ - 0.9, 0, true, 0.5, 6); k.arch(G2, 7.8, 13, 0, B, FZ - 0.8, 0, true, 0.5, 6); k.arch('#4a2f1e', 6, 11.4, 0, B, FZ - 0.7, 0, true, 0.5, 6);
  k.box(C.gold, 0.14, 7, 0.1, 0, B, FZ - 0.42); k.box(GL, 6.2, 0.4, 0.2, 0, B + 7, FZ - 0.42);
  [-13.5, 13.5].forEach(x => { k.arch(GL, 4.6, 8.6, x, B, FZ + 0.0, 0, true, 0.4, 5); k.arch('#4a2f1e', 3.2, 7.2, x, B, FZ + 0.1, 0, true, 0.4, 5) });
  k.box(GL, 18, 0.5, 0.5, 0, B + 15.2, FZ - 0.9); for (let i = -3; i <= 3; i++) k.arch(C.glassD, 1.3, 2.6, i * 2.3, B + 15.8, FZ - 0.95, 0, true, 0.3, 3);
  k.disc(GL, 5, 0.5, 0, B + 24.2, FZ - 0.9, 0, 16); k.disc(STN, 4.3, 0.6, 0, B + 24.2, FZ - 0.9, 0, 16); k.ring(G2, 2.2, 0.16, 0, B + 24.2, FZ - 0.56, 0, 12); k.disc(GL, 0.8, 0.8, 0, B + 24.2, FZ - 0.9, 0, 8);
  for (let i = 0; i < 12; i++) { const a = i * PI / 6; k.beam(GL, [Math.cos(a) * 0.7, B + 24.2 + Math.sin(a) * 0.7, FZ - 0.56], [Math.cos(a) * 4.4, B + 24.2 + Math.sin(a) * 4.4, FZ - 0.56], 0.2) }
  k.cone(CU, 0.9, 4, 0, B + 38.4, FZ - 1.6, 4, PI / 4);
  // nave, naves laterales, contrafuertes y arbotantes
  const NZ = FZ - 30, NL = 46;                                    // nave de FZ-7 a FZ-53
  k.box(G, 16, 30, NL, 0, B, NZ); k.gable(CU, 17.2, 7, NL, 0, B + 30, NZ); k.box(GL, 16.6, 0.6, NL, 0, B + 29.6, NZ);
  k.box(G, 35, 15, NL - 14, 0, B, NZ + 7);
  [-1, 1].forEach(s => {
    k.box(CU, 10.6, 0.4, 32.6, s * 12.9, B + 16.5, NZ + 7, 0, 0, -s * 0.34);                       // cubierta inclinada de la nave lateral
    for (let i = 0; i < 5; i++) {
      const z = FZ - 10.6 - i * 6.4;
      k.box(G2, 2, 20, 2.2, s * 18.2, B, z); k.box(GL, 2.3, 0.4, 2.5, s * 18.2, B + 20, z); k.cone(CU, 1.2, 4, s * 18.2, B + 20.4, z, 4, PI / 4);
      k.beam(G2, [s * 17.6, B + 19.5, z], [s * 8.2, B + 25.5, z], 0.8); k.box(G2, 0.9, 30, 1.2, s * 8.2, B, z);
      if (i < 4) {
        k.arch(GL, 3.2, 9.6, s * 17.52, B + 3, z - 3.2, s * PI / 2, true, 0.3, 4); k.arch(i % 2 ? STN : C.glassD, 2.2, 8.4, s * 17.56, B + 3.5, z - 3.2, s * PI / 2, true, 0.3, 4);
        k.arch(GL, 3, 8.6, s * 8.02, B + 19.4, z - 3.2, s * PI / 2, true, 0.3, 4); k.arch(i % 2 ? C.glassD : STN, 2, 7.6, s * 8.06, B + 19.8, z - 3.2, s * PI / 2, true, 0.3, 4);
      }
    }
  });
  // crucero con rosetones laterales
  const TZ = FZ - 45;
  k.box(G, 46, 29, 13, 0, B, TZ); k.gable(CU, 14.2, 6.5, 46.6, 0, B + 29, TZ, PI / 2);
  [-1, 1].forEach(s => {
    k.disc(GL, 3.8, 0.5, s * 23, B + 20, TZ, PI / 2, 14); k.disc(STN, 3.1, 0.6, s * 23, B + 20, TZ, PI / 2, 14);
    k.arch(GL, 5, 9.6, s * 23, B, TZ, s * PI / 2, true, 0.5, 5); k.arch('#4a2f1e', 3.6, 8, s * 23.1, B, TZ, s * PI / 2, true, 0.5, 5);
    [-1, 1].forEach(b => { k.box(G2, 2, 33, 2, s * 22.6, B, TZ + b * 6.3); k.cone(CU, 1.2, 5, s * 22.6, B + 33, TZ + b * 6.3, 4, PI / 4) });
  });
  // cúpula sobre el crucero
  k.cyl(G, 8.6, 8.6, 13, 0, B + 30, TZ, 8, PI / 8); k.cyl(GL, 9.2, 9.2, 0.7, 0, B + 43, TZ, 8, PI / 8); k.cyl(GL, 9, 9, 0.5, 0, B + 35, TZ, 8, PI / 8);
  for (let i = 0; i < 8; i++) { const a = i * PI / 4; k.arch(STN, 2, 6, Math.sin(a) * 7.98, B + 36, TZ + Math.cos(a) * 7.98, a, true, 0.4, 4); const b = a + PI / 8; k.box(G2, 1.1, 14, 1.1, Math.sin(b) * 8.5, B + 30, TZ + Math.cos(b) * 8.5, b); k.cone(CU, 0.8, 2.6, Math.sin(b) * 8.5, B + 44, TZ + Math.cos(b) * 8.5, 4, b) }
  const DP = [[8.7, 0], [8.5, 2.6], [7.6, 5.4], [6, 7.8], [3.8, 9.6], [1.7, 10.4]];
  k.lathe(CU, DP, 0, B + 43.7, TZ, 8, 1, 1, PI / 8);
  for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8; for (let j = 0; j < 5; j++) k.beam(CUD, [Math.sin(a) * DP[j][0], B + 43.8 + DP[j][1], TZ + Math.cos(a) * DP[j][0]], [Math.sin(a) * DP[j + 1][0], B + 43.8 + DP[j + 1][1], TZ + Math.cos(a) * DP[j + 1][0]], 0.34) }
  k.cyl(GL, 1.7, 1.9, 3.4, 0, B + 54.1, TZ, 8); k.cone(CU, 2, 3.6, 0, B + 57.5, TZ, 8); k.ball(C.gold, 0.45, 0, B + 61.3, TZ, 1, 1, 1, 0);
  // ábside con capillas
  const AZ = FZ - 52;
  k.cyl(G, 8, 8, 28, 0, B, AZ, 10); k.cone(CU, 8.6, 7, 0, B + 28, AZ, 10); k.cyl(G, 10.8, 10.8, 13, 0, B, AZ, 10); k.cyl(CU, 8.2, 11.2, 2.4, 0, B + 13, AZ, 10);
  for (let i = -2; i <= 2; i++) { const a = PI + i * PI / 5.2; k.arch(STN, 2, 7, Math.sin(a) * 10.82, B + 3.4, AZ + Math.cos(a) * 10.82, a, true, 0.4, 4); k.arch(C.glassD, 1.8, 7, Math.sin(a) * 8.02, B + 18, AZ + Math.cos(a) * 8.02, a, true, 0.4, 4) }
  // --- plaza: paseo de palmeras imperiales, hito central, estanque y bancos ---
  k.box(C.pave2, 14, 0.03, 60, 0, 0.12, 36); k.box(C.white, 11, 0.03, 60, 0, 0.13, 36);
  [-1, 1].forEach(s => {
    k.box(C.grass, 13, 0.25, 52, s * 21, 0.12, 37); k.box(GL, 13.6, 0.4, 0.5, s * 21, 0.12, 10.8); k.box(GL, 0.5, 0.4, 52.6, s * 14.3, 0.12, 37);
    for (let i = 0; i < 6; i++) { k.cyl(GL, 1.3, 1.5, 0.5, s * 9.6, 0.12, 11 + i * 9.6, 8); k.palm(s * 9.6, 11 + i * 9.6, 20 + (i % 2) * 2.5 + 0.3 * i, 0.5, 1.15, 7) }
    k.tree(s * 22, 18, 1.2, 0.3, 1); k.tree(s * 23, 33, 1.35, 0.3, 0); k.tree(s * 21, 47, 1.2, 0.3, 2); k.tree(s * 23.5, 58, 1.1, 0.3, 1);
    for (let i = 0; i < 4; i++) k.lamp(s * 13, 16 + i * 13.5, 0.12, 5.2);
    k.bench(s * 6.6, 25, -s * PI / 2); k.bench(s * 6.6, 53, -s * PI / 2);
    k.lamp(s * 24, 4, 0.12, 6);
  });
  // hito hexagonal (punto cero de la ciudad)
  k.cyl(GL, 2.6, 2.8, 0.4, 0, 0.12, 12, 6); k.cyl(C.cream, 1.2, 1.4, 1.3, 0, 0.5, 12, 6); k.cyl(k.m(C.bronze, { metal: 0.5, rough: 0.5 }), 1.3, 1.3, 0.12, 0, 1.8, 12, 6);
  // estanque
  k.box(GL, 7, 0.5, 15, 0, 0.12, 39); k.box(k.m(C.water, { rough: 0.2 }), 6, 0.1, 14, 0, 0.56, 39);
  [34, 39, 44].forEach(z => k.cone(k.m('#dff2ff', { night: true, em: '#9fd8ff' }), 0.35, 2.2, 0, 0.6, z, 5));
  k.rainbow(0, 62.5, 11, 0.8, 0);
  return k.done();
}

// =====================================================================
// 5. TEATRO MUNICIPAL — teatro de ópera ecléctico de 1911 con cúpulas de cobre
// =====================================================================
function buildTeatro(T) {
  const k = new Kit(T), W = warm(k), S = C.stone, S2 = C.stone2, SD = C.stoneD, CU = C.copper, CUD = C.copperD;
  const GRN = k.m('#a8543e', { rough: 0.5 }), GD = k.m(C.gold, { rough: 0.4, metal: 0.5 }), B = 2.2, FZ = 13;      // FZ: fachada principal
  k.box(C.pave, 58, 0.12, 58, 0, 0, 0); k.mosaic(0, 27.5, 58, 3, 1.5);
  // basamento y escalinata
  k.box(S2, 45, B, 44, 0, 0.12, -6.5);
  for (let i = 0; i < 6; i++) k.box(C.cream, 25 - i * 0.6, 0.38, 7 - i * 1.0, 0, 0.12 + i * 0.37, FZ + 5.2 - i * 0.5);
  // cuerpo principal
  const H1 = 9, H2 = 20;                                   // cornisa del bajo y cornisa general (sobre B)
  k.box(S, 42, H2, 40, 0, B, -7); k.box(S2, 42.5, 4.2, 40.5, 0, B, -7);
  for (let i = 0; i < 4; i++) k.box(SD, 42.6, 0.14, 40.6, 0, B + 0.9 + i * 1.0, -7);                               // almohadillado
  k.box(S2, 43, 0.7, 41, 0, B + H1, -7); k.box(S2, 43.4, 1, 41.4, 0, B + H2, -7); k.box(C.cream, 42.6, 0.5, 40.6, 0, B + H2 - 1.4, -7);
  // cuerpo central saliente: tres portales, logia de columnas pareadas de granito rojo
  const AW = 22, AZ = FZ + 2;
  k.archWall(S2, AW, H1, 3.4, [-6.6, 0, 6.6].map(x => ({ x, w: 4.2, h: 7 })), 0, B, FZ + 0.3); k.box('#3a2618', AW - 2, 7.4, 0.6, 0, B, FZ - 1.2);
  [-6.6, 0, 6.6].forEach(x => { k.arch(W, 3.6, 6.4, x, B, FZ - 0.8, 0, false, 0.2, 5); k.box(GD, 0.9, 0.9, 0.3, x, B + 7.5, AZ + 0.05) });
  k.box(S2, AW + 0.8, 0.8, 4.2, 0, B + H1, FZ + 0.3);
  k.box(S, AW, H2 - H1, 2.6, 0, B + H1, FZ - 0.1);
  [-6.6, 0, 6.6].forEach(x => { k.arch(C.cream, 4.4, 8.6, x, B + H1 + 0.8, FZ + 1.1, 0, false, 0.3, 6); k.arch(W, 3.4, 7.8, x, B + H1 + 0.8, FZ + 1.16, 0, false, 0.3, 6); k.box(C.dark, 4.6, 1.0, 0.12, x, B + H1 + 0.8, AZ - 0.1) });
  [-9.9, -3.3, 3.3, 9.9].forEach(x => [-0.7, 0.7].forEach(o => {
    k.box(S2, 1.1, 1.2, 1.1, x + o, B + H1 + 0.8, AZ - 0.25); k.cyl(GRN, 0.4, 0.46, 7.2, x + o, B + H1 + 2, AZ - 0.25, 8); k.box(GD, 1.0, 0.6, 1.0, x + o, B + H1 + 9.2, AZ - 0.25);
  }));
  k.box(S2, AW + 1, 1.2, 4.4, 0, B + H2 - 0.2, FZ + 0.3); k.box(C.cream, AW + 1.6, 0.5, 5, 0, B + H2 + 1, FZ + 0.3);
  // ático con balaustrada, frontón curvo, escudo y grupos escultóricos
  k.box(S, AW, 3.4, 2.4, 0, B + H2 + 1.5, FZ); for (let i = -9; i <= 9; i++) k.box(C.cream, 0.4, 1.2, 0.4, i * 1.15, B + H2 + 1.5, AZ + 0.2); k.box(C.cream, AW + 0.6, 0.3, 0.6, 0, B + H2 + 2.7, AZ + 0.2);
  k.arch(S2, 10, 5.4, 0, B + H2 + 4.9, FZ + 0.2, 0, false, 1.4, 8); k.arch(S, 8.4, 4.4, 0, B + H2 + 4.9, FZ + 0.5, 0, false, 1.2, 8); k.disc(GD, 1.4, 0.3, 0, B + H2 + 7.1, FZ + 1.2, 0, 10);
  const BZ = k.m(C.bronze, { metal: 0.5, rough: 0.5 });
  [-9.4, 9.4].forEach(x => { k.box(S2, 2.6, 1.4, 2.4, x, B + H2 + 4.9, FZ); k.cyl(BZ, 0.4, 0.75, 2.2, x, B + H2 + 6.3, FZ, 6); k.ball(BZ, 0.42, x, B + H2 + 8.9, FZ, 1, 1.1, 1, 0); k.beam(BZ, [x, B + H2 + 8, FZ], [x - Math.sign(x) * 1.3, B + H2 + 9.6, FZ + 0.2], 0.24); k.ball(BZ, 0.7, x + Math.sign(x) * 0.9, B + H2 + 6.9, FZ + 0.2, 1, 1, 1, 0) });
  // pabellones laterales con ojo de buey y cupulitas
  [-1, 1].forEach(s => {
    const x = s * 16.2;
    k.box(S, 9.6, H2, 3, x, B, FZ - 0.4); k.box(S2, 10, 4.2, 3.2, x, B, FZ - 0.4); k.box(S2, 10.2, 0.7, 3.4, x, B + H1, FZ - 0.4); k.box(S2, 10.4, 1, 3.6, x, B + H2, FZ - 0.4);
    k.arch('#3a2618', 3, 6, x, B, FZ + 1.05, 0, false, 0.4, 5); k.arch(C.cream, 3.8, 7.6, x, B + H1 + 1.2, FZ + 0.96, 0, false, 0.3, 5); k.arch(C.glassD, 2.8, 6.8, x, B + H1 + 1.2, FZ + 1.02, 0, false, 0.3, 5);
    [-3.9, 3.9].forEach(o => { k.box(S2, 1.2, H2 - H1 - 1.6, 0.5, x + o, B + H1 + 0.7, FZ + 1.1); k.box(GD, 1.3, 0.6, 0.6, x + o, B + H2 - 1.5, FZ + 1.1) });
    k.box(S, 9, 2.6, 8, x, B + H2 + 1, FZ - 3.4); k.disc(C.cream, 1.5, 0.4, x, B + H2 + 2.4, FZ + 0.5, 0, 10); k.disc(C.glassD, 1.1, 0.5, x, B + H2 + 2.4, FZ + 0.5, 0, 10);
    k.lathe(CU, [[4.6, 0], [4.5, 1.2], [3.8, 2.8], [2.6, 4], [1.2, 4.7], [0.5, 4.9]], x, B + H2 + 3.6, FZ - 3.4, 8, 1, 0.85, PI / 8); k.cyl(GD, 0.5, 0.6, 0.8, x, B + H2 + 8.4, FZ - 3.4, 6); k.cone(GD, 0.3, 2, x, B + H2 + 9.2, FZ - 3.4, 5);
    // fachadas laterales: arcos abajo y ventanales con pilastras
    for (let i = 0; i < 6; i++) {
      const z = FZ - 6.5 - i * 5.9, fx = s * 21.02;
      k.arch(C.dark, 2.6, 5.4, s * 21.27, B + 1, z, s * PI / 2, false, 0.3, 4); k.arch(C.cream, 3.4, 8.2, fx, B + H1 + 1.2, z, s * PI / 2, false, 0.3, 5); k.arch(i % 2 ? W : C.glassD, 2.5, 7.4, fx + s * 0.05, B + H1 + 1.2, z, s * PI / 2, false, 0.3, 5);
      k.box(S2, 0.5, H2 - H1 - 1.6, 1, s * 21.1, B + H1 + 0.7, z + 2.95);
    }
  });
  // mansarda de cobre, gran cúpula rebajada de la sala y caja escénica
  k.frustum(CU, 42, 40, 36, 34, 3, 0, B + H2 + 1, -7); k.box(CUD, 36.3, 0.3, 34.3, 0, B + H2 + 4, -7);
  k.cyl(S, 12.5, 12.5, 3.4, 0, B + H2 + 4, -5, 16); k.cyl(C.cream, 13, 13, 0.5, 0, B + H2 + 7.4, -5, 16);
  for (let i = 0; i < 16; i++) { const a = i * PI / 8 + PI / 16; k.disc(C.glassD, 0.8, 0.3, Math.sin(a) * 12.5, B + H2 + 5.8, -5 + Math.cos(a) * 12.5, a, 8) }
  const DP = [[12.8, 0], [12.2, 1.8], [10.4, 3.6], [7.4, 5.1], [3.6, 6], [1.4, 6.2]];
  k.lathe(CU, DP, 0, B + H2 + 7.9, -5, 16);
  for (let i = 0; i < 8; i++) { const a = i * PI / 4; for (let j = 0; j < 4; j++) k.beam(CUD, [Math.sin(a) * DP[j][0], B + H2 + 8 + DP[j][1], -5 + Math.cos(a) * DP[j][0]], [Math.sin(a) * DP[j + 1][0], B + H2 + 8 + DP[j + 1][1], -5 + Math.cos(a) * DP[j + 1][0]], 0.3) }
  k.cyl(GD, 1.3, 1.5, 1.2, 0, B + H2 + 14, -5, 8); k.cone(GD, 0.5, 2.6, 0, B + H2 + 15.2, -5, 6);
  k.box(S, 30, 9, 9, 0, B + H2 + 1, -22.4); k.box(S2, 30.6, 0.7, 9.6, 0, B + H2 + 10, -22.4); k.gable(CU, 9.6, 3.6, 30.6, 0, B + H2 + 10.7, -22.4, PI / 2);
  for (let i = -3; i <= 3; i++) k.arch(C.glassD, 2, 4.6, i * 4, B + H2 + 3.2, -17.86, 0, false, 0.3, 4);
  // candelabros, palmeras y jardineras de la plaza
  [-18, -13.6, 13.6, 18].forEach(x => { k.cyl(SD, 0.5, 0.7, 1.4, x, 0.12, 21.5, 6); k.cyl(C.dark, 0.12, 0.16, 3.8, x, 1.5, 21.5, 5); [[-0.8, 0], [0.8, 0], [0, 0.7]].forEach(([o, u]) => { k.beam(C.dark, [x, 4.9, 21.5], [x + o, 5.3 + u, 21.5], 0.09); k.ball(W, 0.34, x + o, 5.6 + u, 21.5, 1, 1, 1, 0) }) });
  k.palm(-24.5, 21, 13, 0.12); k.palm(24.5, 21, 13, 0.12); k.palm(-25.2, 8, 11, 0.12, 0.85); k.palm(25.2, 8, 11, 0.12, 0.85);
  [-25.6, 25.6].forEach(x => { k.box(S2, 4, 0.7, 5, x, 0.12, -8); k.tree(x, -8, 0.8, 0.6, 1); k.box(S2, 4, 0.7, 5, x, 0.12, -22); k.tree(x, -22, 0.8, 0.6, 2) });
  k.bench(-8.5, 24.5, PI); k.bench(8.5, 24.5, PI);
  return k.done();
}

// =====================================================================
// 6. TORRE DEL FARO — rascacielos escalonado art déco blanco de 1947
// =====================================================================
function buildTorre(T) {
  const k = new Kit(T), W = warm(k), R = rnd(31), WH = '#f1ede2', W2 = '#dcd6c6', GLS = k.m('#3b4c60', { rough: 0.35, metal: 0.2 });
  const CROWN = k.m('#fff3cf', { night: true, em: '#ffe9a8' }), GD = k.m(C.gold, { metal: 0.5, rough: 0.4 });
  k.box(C.pave, 58, 0.12, 58, 0, 0, 0); k.mosaic(0, 26.5, 58, 5, 2.5); k.mosaic(-26.5, -2.5, 5, 53, 2.5); k.mosaic(26.5, -2.5, 5, 53, 2.5);
  // un tramo escalonado: núcleo de vidrio, antepechos por planta y pilastras verticales
  const tier = (w, d, y0, y1, n, z = 0) => {
    k.box(GLS, w, y1 - y0, d, 0, y0, z);
    for (let y = y0 + 2.5; y < y1 - 1.2; y += 3.5) k.box(W2, w + 0.16, 1.2, d + 0.16, 0, y, z);
    const m = Math.max(2, Math.round(n * d / w));
    for (let i = 0; i <= n; i++) { const u = -w / 2 + i * w / n, pw = (i === 0 || i === n) ? 2.2 : 0.75, uu = Math.max(-w / 2 + pw / 2 - 0.2, Math.min(w / 2 - pw / 2 + 0.2, u)); [-1, 1].forEach(s => k.box(WH, pw, y1 - y0, 0.6, uu, y0, z + s * d / 2)) }
    for (let i = 0; i <= m; i++) { const u = -d / 2 + i * d / m, pw = (i === 0 || i === m) ? 2.2 : 0.75, uu = Math.max(-d / 2 + pw / 2 - 0.2, Math.min(d / 2 - pw / 2 + 0.2, u)); [-1, 1].forEach(s => k.box(WH, 0.6, y1 - y0, pw, s * w / 2, y0, z + uu)) }
    k.box(WH, w + 0.9, 1.6, d + 0.9, 0, y1 - 1.2, z); k.box(W2, w + 1.3, 0.4, d + 1.3, 0, y1 + 0.4, z);
    // ventanas encendidas de noche
    for (let i = 0; i < n * 3; i++) { const c = Math.floor(R() * n), y = y0 + 2.5 + Math.floor(R() * Math.max(1, Math.floor((y1 - y0 - 5) / 3.5))) * 3.5 + 1.3, s = R() < 0.5 ? 1 : -1; k.box(W, w / n - 1.0, 2.1, 0.12, -w / 2 + (c + 0.5) * w / n, y, z + s * (d / 2 + 0.05)) }
  };
  const Z = -3;
  // zócalo de granito con gran portal
  k.box('#6f737b', 37, 6, 33, 0, 0.12, Z); k.box('#585c64', 37.4, 0.6, 33.4, 0, 0.12, Z);
  tier(36, 32, 6.1, 30, 10, Z);
  k.box('#585c64', 9, 13, 1.2, 0, 0.12, Z + 16.2); k.box(GD, 7, 11.4, 0.4, 0, 0.12, Z + 16.75); k.box(C.dark, 5.8, 10.6, 0.4, 0, 0.12, Z + 16.85); k.box(W, 5, 2.6, 0.2, 0, 7.6, Z + 17.0);
  for (let i = -1; i <= 1; i++) k.box(GD, 0.14, 7.2, 0.1, i * 1.5, 0.12, Z + 17.1);
  [-12, 12].forEach(x => { k.box(C.dark, 6.4, 4, 0.3, x, 1.2, Z + 16.56); k.box(W, 5.6, 3.2, 0.3, x, 1.6, Z + 16.6) });
  // cuerpo escalonado
  tier(30, 26, 30.8, 52, 8, Z); tier(24, 21, 52.8, 76, 6, Z); tier(18, 16, 76.8, 94, 5, Z); tier(12.5, 11.5, 94.8, 106, 4, Z); tier(8.5, 8, 106.8, 113, 3, Z);
  // esquinas con pináculos
  [[30, 26, 52.8], [24, 21, 76.8], [18, 16, 94.8]].forEach(([w, d, y]) => [-1, 1].forEach(a => [-1, 1].forEach(b => k.box(WH, 2, 2.4, 2, a * (w / 2 - 1), y, Z + b * (d / 2 - 1)))));
  // coronación: linterna, mirador y mástil
  k.cyl(WH, 3.4, 3.8, 1.2, 0, 113.8, Z, 12); k.cyl(CROWN, 2.9, 2.9, 4.4, 0, 115, Z, 12); for (let i = 0; i < 12; i++) { const a = i * PI / 6; k.box(WH, 0.4, 4.4, 0.4, Math.sin(a) * 3, 115, Z + Math.cos(a) * 3, a) }
  k.cyl(WH, 3.4, 3.4, 0.6, 0, 119.4, Z, 12); k.lathe(WH, [[3.2, 0], [2.8, 1.2], [1.8, 2.3], [0.8, 2.8], [0.4, 4.4]], 0, 120, Z, 12); k.cyl(C.dark, 0.1, 0.16, 11, 0, 124, Z, 5);
  RAINBOW.forEach((c, i) => k.box(c, 3.4, 0.36, 0.08, 1.8, 134.2 - i * 0.36, Z));
  k.ball(k.m('#ff5a5a', { night: true, em: '#ff2020' }), 0.4, 0, 135.2, Z, 1, 1, 1, 0);
  // plaza: palmeras, farolas, bancos
  k.palm(-24, 22, 12, 0.12); k.palm(24, 22, 12, 0.12); k.palm(-14, 23, 10, 0.12, 0.9); k.palm(14, 23, 10, 0.12, 0.9);
  [-19, -7, 7, 19].forEach(x => k.lamp(x, 19.5, 0.12, 5.2)); k.bench(-10, 21.5); k.bench(10, 21.5);
  [-24.5, 24.5].forEach(x => [-16, -4, 8].forEach((z, i) => { k.box(C.conc, 2.6, 0.7, 2.6, x, 0.12, z); k.ball(i % 2 ? C.pink : C.leaf2, 1.2, x, 1.5, z, 1, 0.8, 1, 0) }));
  return k.done();
}

// =====================================================================
// 7. PUENTE DE LA X — puente atirantado de mástil en X con dos tableros curvos y tirantes amarillos
// =====================================================================
const PONTE = { HA: 9, HB: 15.5, ramp: 0.2 };
function pontePath(sign, H, t) {                    // tablero: S en planta que cruza bajo la X
  const x = -62.5 + 125 * t, z = sign * 36 * Math.cos(PI * t), u = Math.min(1, t / PONTE.ramp, (1 - t) / PONTE.ramp), e = u * u * (3 - 2 * u);
  return [x, 1.3 + H * e, z];
}
function buildPonte(T) {
  const k = new Kit(T), CO = '#dcd8cf', CO2 = '#bcb8ae', YE = k.m(C.yellow, { rough: 0.5 }), LED = k.m('#bfe4ff', { night: true, em: '#59c8ff' }), REDL = k.m('#ff5a5a', { night: true, em: '#ff2020' });
  const WAT = k.m(C.water, { rough: 0.15, metal: 0.1 });
  k.box(C.grass, 132, 0.12, 132, 0, 0, 0);
  // río canalizado con muretes, ciclovía roja y vía rápida
  const RX = -31;
  k.box(CO2, 34, 0.1, 132, RX, 0.12, 0); k.box(WAT, 28, 0.08, 132, RX, 0.2, 0);
  [-1, 1].forEach(s => { k.box(CO, 1.2, 0.9, 132, RX + s * 15.6, 0.12, 0); k.box('#c9463f', 3, 0.05, 132, RX + s * 19, 0.12, 0); k.box(C.white, 0.16, 0.06, 132, RX + s * 19, 0.12, 0) });
  [-58, -38, 14, 32, 52].forEach((z, i) => k.box('#bfe0f4', 5 + (i % 2) * 3, 0.03, 1.2, RX - 6 + i * 3, 0.28, z, 0.3));         // reflejos
  [[-64, 8], [46, 12]].forEach(([x, w]) => { k.box(C.asph, w, 0.06, 132, x + w / 2 - (x < 0 ? 2 : 0), 0.12, 0); for (let z = -62; z < 64; z += 9) k.box(C.white, 0.2, 0.07, 3.4, x + w / 2 - (x < 0 ? 2 : 0), 0.12, z) });
  // pasarelas peatonales sobre el río
  [-58, 58].forEach(z => { k.box(CO, 36, 0.5, 5, RX, 1.1, z); [-1, 1].forEach(s => { k.box(CO2, 36, 0.9, 0.2, RX, 1.6, z + s * 2.4); k.span(CO, [RX + s * 18, 1.6, z], [RX + s * 23.5, 0.62, z], 5, 0.4) }); k.box(CO2, 1.6, 1.1, 4, RX - 8, 0.12, z); k.box(CO2, 1.6, 1.1, 4, RX + 8, 0.12, z) });
  // mástil en X: dos brazos rectos que se cruzan a media altura
  const MX = 2, ZB = 17, YC = 41, YT = 78, ZT = ZB * (YT - YC) / YC;
  [-1, 1].forEach(s => {
    k.box(CO2, 8, 1.6, 8, MX, 0.12, s * ZB);
    k.beam(CO, [MX, 1.2, s * ZB], [MX, YT, -s * ZT], 4.4, 3.4);
    k.ball(REDL, 0.6, MX, YT + 1.2, -s * ZT, 1, 1, 1, 0); k.box(CO2, 4.8, 0.8, 3.8, MX, YT - 0.2, -s * ZT);
    for (let i = 0; i < 9; i++) { const y = YC + 5 + i * 3.6, z = -s * ZT * (y - YC) / (YT - YC); k.box(LED, 4.5, 0.5, 0.2, MX, y, z - s * 2.0) }
  });
  k.box(CO, 4, 2.4, 13, MX, 23.5, 0); k.box(CO, 3.6, 2, 9, MX, YC + 10.5, 0); k.box(CO2, 4.8, 5, 5, MX, YC - 2.5, 0);
  // tableros curvos con rampas, pilas y pretiles
  const N = 44, cab = [];
  [[1, PONTE.HA], [-1, PONTE.HB]].forEach(([sg, H], d) => {
    let prev = pontePath(sg, H, 0);
    for (let i = 1; i <= N; i++) {
      const t = i / N, p = pontePath(sg, H, t);
      k.span(CO, prev, p, 9.4, 1.1); k.span(C.asph, [prev[0], prev[1] + 0.06, prev[2]], [p[0], p[1] + 0.06, p[2]], 7.6, 0.1);
      const dx = p[0] - prev[0], dz = p[2] - prev[2], l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l;
      [-1, 1].forEach(s => k.span(i % 2 ? CO2 : LED, [prev[0] + nx * s * 4.5, prev[1] + 0.9, prev[2] + nz * s * 4.5], [p[0] + nx * s * 4.5, p[1] + 0.9, p[2] + nz * s * 4.5], 0.3, 0.9));
      if (i % 4 === 2 && p[1] > 3 && Math.abs(p[0] - MX) > 9) { k.box(CO2, 2.2, p[1] - 1.1, 3, p[0], 0.12, p[2]); k.box(CO, 6, 0.8, 3.4, p[0], p[1] - 1.7, p[2]) }
      if (t > 0.2 && t < 0.8 && Math.abs(t - 0.5) > 0.045 && i % 2 === 0) cab.push([p, t, d]);
      prev = p;
    }
  });
  // tirantes amarillos: cada tablero cuelga de un brazo superior de la X
  cab.forEach(([p, t, d]) => {
    const s = Math.sign(p[2]) || 1, far = Math.abs(t - 0.5) / 0.3, y = YC + 6 + far * (YT - YC - 9), z = s * ZT * (y - YC) / (YT - YC);
    k.tube(YE, [MX, y, z], [p[0], p[1] + 0.4, p[2]], 0.16, 4);
  });
  // riberas: capibaras, jacarandas, ipês, palmeras y farolas
  const CAP = '#9a6b45';
  [[-9, -40, 0.4], [-7.5, -37.5, 2.2], [-11, 28, 1.2], [-8.6, 31, 4], [-10, 34, 0.2]].forEach(([x, z, a], i) => {
    const s = i === 1 || i === 4 ? 0.7 : 1; k.ball(CAP, 0.75 * s, x, 0.72 * s + 0.12, z, 1.5, 0.9, 0.85, 0); k.ball(CAP, 0.4 * s, x + 1.05 * s, 1.0 * s + 0.12, z, 1.25, 0.95, 0.9, 0);
    [-1, 1].forEach(e => k.cyl('#7a5233', 0.12 * s, 0.12 * s, 0.4 * s, x + e * 0.5 * s, 0.12, z + 0.2, 4));
  });
  [[18, -50, 1], [30, -20, 0], [22, 44, 2], [34, 56, 1], [-4, -58, 0], [-6, 50, 1], [38, 8, 2], [26, -60, 1], [-6, -18, 2], [58, -58, 0], [58, 57, 1]].forEach(([x, z, kd], i) => k.tree(x, z, 1.1 + (i % 3) * 0.2, 0.12, kd));
  k.palm(-9, 10, 13, 0.12); k.palm(-8, -5, 11, 0.12, 0.9); k.palm(36, -40, 14, 0.12); k.palm(34, 30, 12, 0.12);
  for (let z = -60; z <= 60; z += 20) { k.lamp(-9.5, z + 4, 0.12, 6); k.lamp(42, z, 0.12, 7) }
  return k.done();
}

// =====================================================================
// 8. PARQUE DEL LAGO — parque modernista: lago con surtidores, gran marquesina sinuosa, cúpula blanca y auditorio
// =====================================================================
function inPoly(pts, x, z) { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c } return c }
function buildParque(T) {
  const k = new Kit(T), W = warm(k), WH = k.m('#f6f4ee', { rough: 0.7 }), WAT = k.m(C.water, { rough: 0.15, metal: 0.1 }), JET = k.m('#e6f6ff', { night: true, em: '#8fd4ff' });
  k.box(C.grass, 132, 0.12, 132, 0, 0, 0);
  const R = rnd(77);
  for (let i = 0; i < 26; i++) k.cyl(C.grassD, 3 + R() * 5, 3 + R() * 5, 0.03, -56 + R() * 112, 0.12, -56 + R() * 112, 7);        // manchas de césped
  // lago con orilla de arena, surtidores y patos
  const lake = [[-61, -40], [-52, -57], [-31, -61], [-10, -54], [5, -41], [-3, -27], [-21, -22], [-36, -13], [-55, -19]];
  const cx = -29, cz = -38, grow = (p, f) => p.map(q => [cx + (q[0] - cx) * f, cz + (q[1] - cz) * f]);
  k.plan(C.sand, k.smooth(grow(lake, 1.07), 44), 0.06, 0, 0.12, 0); k.plan(WAT, k.smooth(lake, 44), 0.06, 0, 0.16, 0); k.plan(k.m('#57b4e6', { rough: 0.2 }), k.smooth(grow(lake, 0.62), 30), 0.03, 0, 0.21, 0);
  [-40, -34, -28, -22, -16].forEach((x, i) => { const h = [5, 8, 11, 8, 5][i]; k.cone(JET, 0.5, h, x, 0.2, -42, 5); k.cone(JET, 1.1, h * 0.35, x, 0.2, -42, 5) });
  [[-46, -30], [-44.5, -28.6], [-12, -36], [-30, -52]].forEach(([x, z]) => { k.ball(C.white, 0.5, x, 0.5, z, 1.4, 0.8, 0.9, 0); k.ball(C.white, 0.26, x + 0.6, 0.95, z, 1, 1, 1, 0); k.cone('#f2a23a', 0.1, 0.3, x + 0.95, 0.9, z, 4) });
  // puentecito de madera sobre el brazo del lago
  k.span(C.wood, [-12, 0.3, -24], [-7, 1.5, -30], 3, 0.25); k.span(C.wood, [-7, 1.5, -30], [0, 1.5, -37.5], 3, 0.25); k.span(C.wood, [0, 1.5, -37.5], [6.5, 0.3, -43.5], 3, 0.25);
  // senderos de arena
  const path = (pts, w = 4.2) => { for (let i = 0; i < pts.length - 1; i++) { k.span(C.sand, [pts[i][0], 0.17, pts[i][1]], [pts[i + 1][0], 0.17, pts[i + 1][1]], w, 0.05); k.cyl(C.sand, w / 2, w / 2, 0.05, pts[i + 1][0], 0.12, pts[i + 1][1], 8) } };
  path([[0, 63.5], [0, 46], [-4, 30], [-10, 14], [-16, 2], [-14, -12], [-12, -24]]); path([[-63, 4], [-50, 2], [-34, 0], [-16, 2]]); path([[-4, 30], [12, 34], [24, 40]]); path([[-4, 30], [-20, 34]]);
  path([[63, -39], [52, -36], [44, -46]]); path([[6.5, -43.5], [22, -50], [38, -50], [44, -46]]); path([[52, -36], [50, -22]]);
  // --- gran marquesina sinuosa sobre pilares finos ---
  const mq = k.smooth([[-18, 4], [-6, -6], [10, -2], [24, -12], [42, -18], [58, -10], [56, 4], [42, 3], [32, 10], [36, 22], [27, 30], [15, 25], [12, 13], [0, 9], [-10, 14], [-21, 11]], 64);
  k.plan(WH, mq, 0.55, 0, 4.7, 0); k.plan(C.conc, mq.map(p => [p[0] * 0.985 + 0.2, p[1] * 0.985]), 0.12, 0, 4.58, 0); k.plan('#cfc9bd', mq, 0.04, 0, 0.13, 0);
  for (let x = -20; x <= 58; x += 6.5) for (let z = -18; z <= 30; z += 6.5) if (inPoly(mq, x, z) && inPoly(mq, x + 1.6, z) && inPoly(mq, x - 1.6, z) && inPoly(mq, x, z + 1.6) && inPoly(mq, x, z - 1.6)) k.cyl(WH, 0.28, 0.28, 4.5, x, 0.12, z, 6);
  // patinadores: rampa y conos bajo la marquesina
  k.span(C.conc, [20, 0.2, -6], [24, 1.3, -6], 4, 0.2); k.box(C.conc, 2, 1.2, 4, 25, 0.12, -6); ['#ff4f79', '#ffd23f', '#35c4c0'].forEach((c, i) => k.cone(c, 0.3, 0.7, 34 + i * 2.2, 0.17, -8 + i, 6));
  // --- cúpula blanca (pabellón semiesférico con ojos de buey) ---
  const OX = 41, OZ = 44;
  k.cyl('#cfc9bd', 18, 18, 0.06, OX, 0.12, OZ, 20);
  k.lathe(WH, [[15.5, 0], [15.3, 1.2], [14.4, 3.4], [12.6, 5.6], [9.8, 7.6], [6.2, 9], [2.6, 9.7], [0.2, 9.9]], OX, 0.12, OZ, 20);
  for (let i = 0; i < 20; i++) { const a = i * PI / 10 + PI / 20; if (Math.abs(a - PI * 1.5) < 0.2) continue; k.disc(C.glassD, 0.75, 0.5, OX + Math.sin(a) * 15.3, 1.5, OZ + Math.cos(a) * 15.3, a, 10); k.disc(W, 0.5, 0.56, OX + Math.sin(a) * 15.3, 1.5, OZ + Math.cos(a) * 15.3, a, 8) }
  k.box(C.dark, 0.6, 2.6, 4.4, OX - 15.2, 0.12, OZ); k.box(WH, 3, 0.3, 6, OX - 16, 2.8, OZ);
  // --- auditorio: cuña blanca con lengua roja en la entrada ---
  const AX = -38, AZ = 42;
  k.hexa(WH, [[AX - 15, 0.12, AZ + 16], [AX + 15, 0.12, AZ + 16], [AX + 5, 0.12, AZ - 14], [AX - 5, 0.12, AZ - 14], [AX - 15, 15, AZ + 16], [AX + 15, 15, AZ + 16], [AX + 5, 6.5, AZ - 14], [AX - 5, 6.5, AZ - 14]]);
  const RED = k.m(C.red, { rough: 0.55 });
  k.box(C.dark, 4.4, 3, 0.3, AX, 0.12, AZ - 14.1);
  { const pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push([AX - 2.6 - u * 3.2 + Math.sin(u * 7) * 0.9, AZ - 14 - u * 13]) } for (let i = 12; i >= 0; i--) { const u = i / 12; pts.push([AX + 2.6 + u * 4.5 * (1 - u) * 2 + Math.sin(u * 9 + 1) * 1.2 * u, AZ - 14 - u * 13 * (1 - 0.1 * Math.sin(u * 5))]) }
    const g = k.planGeo(pts.map(p => [p[0] - AX, p[1] - (AZ - 14)]), 0.4); k.put(RED, g, AX, 3.4, AZ - 14, 0.22, 0, 0) }
  k.box(RED, 17, 9, 0.3, AX, 2.4, AZ + 16.05); k.box(C.conc, 18, 0.4, 3, AX, 2.0, AZ + 17.2); for (let i = -3; i <= 3; i++) k.box('#b01a22', 0.14, 9, 0.34, AX + i * 2.4, 2.4, AZ + 16.06);                                             // gran puerta roja del escenario al parque
  // obelisco y plazoleta
  k.cyl('#cfc9bd', 7, 7, 0.06, 44, 0.12, -46, 12); k.box(C.graniteL, 5, 1, 5, 44, 0.12, -46); k.frustum(WH, 3.2, 3.2, 1.7, 1.7, 24, 44, 1.1, -46); k.frustum(WH, 1.7, 1.7, 0, 0, 2.6, 44, 25.1, -46);
  // arbolado: jacarandas, ipês, copas verdes y palmeras
  [[-58, 12, 0], [-50, 20, 1], [-58, 28, 2], [-14, 22, 0], [-22, 50, 1], [-10, 58, 2], [8, 54, 0], [14, 44, 1], [58, 22, 0], [58, 6, 2], [58, 58, 1], [-58, 58, 0], [-58, -6, 1], [-46, -6, 0], [14, -18, 2], [18, -34, 0], [24, -58, 1], [8, -58, 0], [58, -58, 2], [58, -24, 1], [30, -32, 0], [-58, -58, 2], [-4, -8, 1], [22, 58, 2], [-52, 58, 1], [56, -46, 0]]
    .forEach(([x, z, kd], i) => k.tree(x, z, 1.15 + (i % 4) * 0.18, 0.12, kd));
  k.palm(-24, -8, 14, 0.12); k.palm(-30, -6, 11, 0.12, 0.9); k.palm(4, 20, 13, 0.12); k.palm(52, -58, 12, 0.12); k.palm(-58, 44, 12, 0.12, 0.9); k.palm(58, 36, 13, 0.12);
  [[0, 46], [-4, 30], [-10, 14], [-34, 0], [-50, 2], [22, -50], [52, -36], [12, 34]].forEach(([x, z]) => k.lamp(x + 3, z + 1.5, 0.12, 5));
  k.bench(-18, -9, 0.2); k.bench(-40, -4, 0); k.bench(30, -46, PI); k.bench(4, 36, PI / 2); k.prideFlag(3.5, 58, 0.12, 9, 0);
  // parterres de flores
  [[-8, 42], [8, 28], [50, -28]].forEach(([x, z], j) => { k.cyl(C.grassD, 2.6, 2.6, 0.2, x, 0.12, z, 10); for (let i = 0; i < 8; i++) { const a = i * PI / 4; k.ball(FLOWERS[(i + j * 2) % 7], 0.5, x + Math.cos(a) * 1.7, 0.6, z + Math.sin(a) * 1.7, 1, 0.7, 1, 0) } k.ball(C.leaf2, 0.8, x, 0.7, z, 1, 0.8, 1, 0) });
  return k.done();
}

// =====================================================================
// CIUDAD
// =====================================================================
const copanSolid = [-45, -27, -9, 9, 27, 45].map(x => [x, +copanF(x).toFixed(1), 19, 23]);
const ponteSolid = (() => {                          // rampas bajas de los tableros (bajo ~3 m) y pies del mástil
  const out = [[2, -17, 8.5, 8.5], [2, 17, 8.5, 8.5], [-31, 0, 29, 108, 0.8]];
  [[1, PONTE.HA], [-1, PONTE.HB]].forEach(([s, H]) => [0.03, 0.08, 0.92, 0.97].forEach(t => { const p = pontePath(s, H, t); out.push([+p[0].toFixed(1), +p[2].toFixed(1), 8, 10, 6]) }));
  return out;
})();
export default {
  id: 'saopaulo',
  grid: [15, 13],
  sea: null,
  backdrop: 'skyline',
  sky: { day: ['#2f8fe6', '#c4e8f2'], dusk: ['#5a2d82', '#ff9e5e'], night: ['#090a22', '#3a2a58'] },
  spawn: [6, 3],
  districts: [
    // Vila Madalena: casitas bajas de colores, grafitis y jacarandas
    { id: 'vilamadalena', rect: [0, 0, 3, 5], style: { minH: 7, maxH: 17, palette: ['#f2a23a', '#e8557a', '#39b6a8', '#f5d547', '#7c5cc4', '#f0ece2'], roof: 'gable', density: 0.8, neon: true, trees: 0.6, tree: 'jacaranda', ground: '#a39a8e' } },
    // República / Arouche: bloques modernistas, galerías y bares; barrio del Orgullo
    { id: 'republica', rect: [4, 0, 8, 5], pride: true, style: { minH: 22, maxH: 50, palette: ['#e9e4d8', '#cfd6d9', '#d8b99a', '#f0d9b0', '#c9a58d', '#b7c4cc'], roof: 'flat', density: 0.94, neon: true, trees: 0.5, tree: 'jacaranda', ground: '#9a9690' } },
    // Centro histórico: torres antiguas de piedra y hormigón, palmeras
    { id: 'centro', rect: [9, 0, 14, 5], style: { minH: 26, maxH: 58, palette: ['#d9d3c4', '#c2bcae', '#e6dcc6', '#b0aca4', '#cfc4b0'], roof: 'flat', density: 0.97, neon: false, trees: 0.3, tree: 'palm', ground: '#8e8f94' } },
    // Avenida Paulista: cañón de rascacielos de vidrio y antenas
    { id: 'paulista', rect: [0, 6, 14, 8], style: { minH: 40, maxH: 82, palette: ['#8fb3c9', '#6f93ad', '#b9c7cf', '#dfe3e6', '#4f6f8a', '#a7b8a0'], roof: 'flat', density: 0.93, neon: true, trees: 0.55, tree: 'jacaranda', ground: '#8a8d95' } },
    // Ibirapuera: barrio jardín alrededor del gran parque
    { id: 'ibirapuera', rect: [0, 9, 6, 12], style: { minH: 8, maxH: 20, palette: ['#f4f1ea', '#e6e0d2', '#d9e2d0', '#f0e2c6'], roof: 'flat', density: 0.5, neon: false, trees: 1, tree: 'jacaranda', ground: '#9fae90' } },
    // Brooklin / Berrini: torres corporativas junto al río y el puente atirantado
    { id: 'brooklin', rect: [7, 9, 14, 12], style: { minH: 30, maxH: 76, palette: ['#7fa9c6', '#5f86a6', '#9fc0d0', '#d6dde0', '#3f5f7c'], roof: 'flat', density: 0.86, neon: true, trees: 0.4, tree: 'palm', ground: '#8f9299' } },
  ],
  landmarks: [
    { id: 'largo_arouche', block: [6, 3], size: [1, 1], solid: [[0, -23.5, 54, 6], [0, -3, 11, 11, 1.4], [-6.6, 9.5, 3.6, 1.6], [6.6, 9.5, 3.6, 1.6], [23, 3, 9.6, 6.6], [-23.5, 4, 5, 4]], build: buildArouche },
    { id: 'museo_suspendido', block: [6, 7], size: [2, 1], solid: [[-39.3, -17.8, 3.6, 5], [39.3, -17.8, 3.6, 5], [-39.3, 3.8, 3.6, 5], [39.3, 3.8, 3.6, 5], [-22, -12, 13, 6.5], [55.5, -12, 17.6, 17.6], [-49, 15.5, 16, 3.6], [-56, -13, 19, 30, 0.6]], build: buildMasp },
    { id: 'edificio_ola', block: [4, 1], size: [2, 1], solid: copanSolid.concat([[64.6, 2, 1.2, 40], [-64.6, -2, 1.2, 40]]), build: buildCopan },
    { id: 'catedral_palmeras', block: [11, 3], size: [1, 2], solid: [[0, -34, 43, 62], [0, -48, 47, 14], [0, 39, 7.4, 15.4, 1]], build: buildSe },
    { id: 'teatro_municipal', block: [9, 2], size: [1, 1], solid: [[0, -6.5, 45.4, 44.4], [0, 16.5, 24, 5, 1]], build: buildTeatro },
    { id: 'torre_faro', block: [12, 1], size: [1, 1], solid: [[0, -3, 37.6, 33.6]], build: buildTorre },
    { id: 'puente_x', block: [10, 10], size: [2, 2], solid: ponteSolid, build: buildPonte },
    { id: 'parque_lago', block: [2, 10], size: [2, 2], solid: [[41, 44, 27, 27], [-38, 43, 24, 30], [-30, -42, 46, 26, 0.8], [44, -46, 5.2, 5.2]], build: buildParque },
  ],
};
