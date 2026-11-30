// GAYFOLK: Pride City — San Francisco (Estados Unidos). Barrio LGTBIQ+ principal: The Castro.
// Todo procedural: cada landmark se construye con un «Kit» que fusiona las piezas por material
// (una malla por material => pocos draw calls). Sin efectos al importar.

const PI = Math.PI;

// ---------- paleta ----------
const C = {
  cream: '#f1e7d0', cream2: '#e2d5b6', creamD: '#cdbd9a', white: '#f7f5f0', dark: '#262a33', glassD: '#2c3f55', glass: '#86b6d2',
  orange: '#d9452b', orangeD: '#b53520', concrete: '#cbc6ba', concreteD: '#a8a397', rock: '#8f8a80',
  wood: '#8a6a48', woodD: '#5f4630', woodL: '#b69468', pave: '#d9cdbd', pave2: '#c2b4a2', rosa: '#dcbcaa', asphalt: '#4a4d55',
  brick: '#b9583f', tile: '#b5553c', grass: '#74b356', grassD: '#5f9f49', leaf: '#5d8f3c', leaf2: '#7fae4c',
  cyp: '#2f5d3a', cyp2: '#3f7a4a', trunk: '#6d4c34', palmT: '#8f7656', redwood: '#8a4a32',
  water: '#4a9fd0', waterD: '#3a86b8', gold: '#e8b830', red: '#cf2430', green: '#2f5d46', pink: '#f3a6c8',
  maroon: '#8e2430', navy: '#27406e', steel: '#8b97a3', slate: '#59636f', alu: '#d3dae0', aluD: '#aab4bd',
  lion: '#6b4a34', lion2: '#8a6444', lion3: '#4f382a', granite: '#3b3f4a', bronze: '#8a6a3a',
};
const RAINBOW = ['#e40303', '#ff8c00', '#ffed00', '#008026', '#24408e', '#732982'];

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

  // ----- mobiliario común -----
  tree(x, z, s = 1, y = 0, kind = 0) {
    const h = 4.2 * s;
    this.cyl(C.trunk, 0.28 * s, 0.42 * s, h, x, y, z, 5);
    if (kind === 1) { this.box(C.leaf, 4.6 * s, 4.4 * s, 4.6 * s, x, y + h - 0.6 * s, z); this.box(C.leaf2, 4.0 * s, 0.5 * s, 4.0 * s, x, y + h + 3.8 * s, z) } // árbol recortado «a la francesa»
    else {
      const c1 = kind === 2 ? C.pink : C.leaf, c2 = kind === 2 ? '#f7bfd8' : C.leaf2;
      this.ball(c1, 2.7 * s, x, y + h + 1.3 * s, z, 1, 0.9, 1, 0); this.ball(c2, 2.0 * s, x + 1.1 * s, y + h + 2.9 * s, z - 0.5 * s, 1, 0.9, 1, 0); this.ball(c1, 1.7 * s, x - 1.3 * s, y + h + 2.3 * s, z + 0.9 * s, 1, 0.9, 1, 0);
    }
  }
  lamp(x, z, y = 0, h = 4.4) {
    this.cyl(C.green, 0.2, 0.32, 0.7, x, y, z, 6); this.cyl(C.green, 0.09, 0.12, h - 0.7, x, y + 0.7, z, 5);
    this.box(this.m('#ffe9a8', { night: true, em: '#ffd070' }), 0.5, 0.7, 0.5, x, y + h, z); this.cone(C.green, 0.48, 0.4, x, y + h + 0.7, z, 4, PI / 4);
  }
  bench(x, z, ry = 0, y = 0) { this.box(C.green, 2.2, 0.12, 0.6, x, y + 0.45, z, ry); this.box(C.green, 2.2, 0.5, 0.1, x - Math.sin(ry) * 0.28, y + 0.6, z - Math.cos(ry) * 0.28, ry); this.box(C.dark, 1.9, 0.45, 0.4, x, y, z, ry) }
  // bandera arcoíris en mástil (franjas horizontales), ondea hacia +X local
  prideFlag(x, z, y = 0, h = 8, ry = 0) {
    this.cyl(C.white, 0.08, 0.1, h, x, y, z, 5);
    RAINBOW.forEach((c, i) => this.box(c, 3, 0.34, 0.08, x + Math.cos(ry) * 1.6, y + h - 0.4 - i * 0.34, z - Math.sin(ry) * 1.6, ry));
  }
  // paso arcoíris pintado en el suelo: franjas a lo largo de X local
  rainbow(x, z, w, band = 1, ry = 0, y = 0.13) {
    RAINBOW.forEach((c, i) => { const o = (i - 2.5) * band; this.box(c, w, 0.05, band, x + Math.sin(ry) * o, y, z + Math.cos(ry) * o, ry) });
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

// ---------- piezas comunes de San Francisco ----------
// hoja de palmera: tabla que nace en el origen y se aleja por +Z
function frondGeo(T) { return geo('frond', () => new T.BoxGeometry(1, 1, 1).translate(0, 0, 0.5)) }
function palm(k, x, z, h = 9, y = 0) {
  const T = k.T;
  k.cyl(C.palmT, 0.2, 0.34, h, x, y, z, 6);
  for (let i = 1; i < 5; i++) k.cyl(C.wood, 0.3 - i * 0.02, 0.3 - i * 0.02, 0.12, x, y + i * h / 5, z, 6);
  k.ball(C.wood, 0.5, x, y + h, z, 1, 0.8, 1, 0);
  for (let i = 0; i < 9; i++) {
    const a = i * PI * 2 / 9 + (x + z) * 0.37, up = i % 2 ? -0.5 : -0.25, L = i % 2 ? 2.3 : 2.8;
    k.put(i % 2 ? C.leaf2 : C.leaf, frondGeo(T), x, y + h, z, up, a, 0, 0.85, 0.08, L);
    const ex = x + Math.sin(a) * Math.cos(up) * L, ey = y + h - Math.sin(up) * L, ez = z + Math.cos(a) * Math.cos(up) * L;
    k.put(i % 2 ? C.leaf2 : C.leaf, frondGeo(T), ex, ey, ez, 0.75, a, 0, 0.6, 0.08, L * 0.85);
  }
}
// ciprés esbelto
function cypress(k, x, z, h = 9, y = 0) {
  k.cyl(C.trunk, 0.18, 0.25, h * 0.2, x, y, z, 5);
  k.cone(C.cyp, h * 0.17, h * 0.62, x, y + h * 0.12, z, 6); k.cone(C.cyp2, h * 0.12, h * 0.5, x, y + h * 0.5, z, 6, 0.5);
}
// secuoya alta
function redwood(k, x, z, h = 22, y = 0) {
  k.cyl(C.redwood, 0.3, 0.6, h * 0.8, x, y, z, 6);
  for (let i = 0; i < 5; i++) k.cone(i % 2 ? C.cyp2 : C.cyp, 3.4 - i * 0.55, h * 0.24, x, y + h * (0.3 + i * 0.14), z, 6, i * 0.6);
}
// farola con banderola arcoíris opcional
function farola(k, x, z, y = 0, banner = false, ry = 0) {
  k.cyl(C.dark, 0.18, 0.3, 0.6, x, y, z, 6); k.cyl(C.dark, 0.08, 0.11, 5, x, y + 0.6, z, 5);
  k.ball(k.m('#fff1c4', { night: true, em: '#ffd070' }), 0.42, x, y + 5.9, z, 1, 1, 1, 0); k.cyl(C.dark, 0.3, 0.2, 0.15, x, y + 5.5, z, 6);
  if (banner) RAINBOW.forEach((c, i) => k.box(c, 0.8, 0.26, 0.06, x + Math.cos(ry) * 0.6, y + 4.9 - i * 0.26, z - Math.sin(ry) * 0.6, ry));
}
// bandera grande que ondea hacia +X desde (x, yTop, z)
function bigFlag(k, x, yTop, z, w, h, n = 10) {
  const sw = w / n, sh = h / 6;
  for (let i = 0; i < n; i++) {
    const ph = i * 0.85, zz = z + Math.sin(ph) * 0.55 * (0.3 + i / n), dy = -0.05 * i - Math.sin(ph * 0.7) * 0.12, ry = -Math.cos(ph) * 0.32;
    RAINBOW.forEach((c, j) => k.box(c, sw + 0.12, sh + 0.01, 0.1, x + (i + 0.5) * sw, yTop - (j + 1) * sh + dy, zz, ry));
  }
}
// letras «pixel» 3×5 para rótulos de neón
const FONT = {
  C: ['111', '100', '100', '100', '111'], A: ['111', '101', '111', '101', '101'], S: ['111', '100', '111', '001', '111'],
  T: ['111', '010', '010', '010', '010'], R: ['110', '101', '110', '101', '101'], O: ['111', '101', '101', '101', '111'],
};
// dibuja un carácter; axis 'x' => cara mirando a ±X (sg), axis 'z' => cara mirando a +Z
function glyph(k, m, ch, cx, topY, cz, p, axis = 'z', sg = 1, t = 0.12) {
  const rows = FONT[ch]; if (!rows) return;
  rows.forEach((row, r) => { for (let c = 0; c < 3; c++) if (row[c] === '1') {
    if (axis === 'z') k.box(m, p, p, t, cx + (c - 1) * p, topY - (r + 1) * p, cz);
    else k.box(m, t, p, p, cx, topY - (r + 1) * p, cz + sg * (1 - c) * p);
  } });
}
// cono a gajos de dos colores (toldos de tiovivo, sombrillas)
function stripedCone(k, c1, c2, r, h, x, y, z, seg = 12) {
  const T = k.T, pa = [], pb = [];
  for (let i = 0; i < seg; i++) {
    const a0 = i * PI * 2 / seg, a1 = (i + 1) * PI * 2 / seg, arr = i % 2 ? pb : pa;
    arr.push(0, h, 0, r * Math.sin(a0), 0, r * Math.cos(a0), r * Math.sin(a1), 0, r * Math.cos(a1));
  }
  [[c1, pa], [c2, pb]].forEach(([c, p]) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); k.put(c, g, x, y, z) });
}
// casa victoriana de madera: mirador poligonal, porche con escalera, frontón con bordes blancos
function victorian(k, x, z, w, d, col, o = {}) {
  const y0 = o.y0 || 0, g0 = o.shop ? 3.6 : 2.8, H = o.H || 7.4, zf = z + d / 2, top = y0 + g0 + H, tr = C.white, ac = o.accent || C.gold, s = o.flip ? -1 : 1;
  const low = o.low || C.cream2, rf = o.roof || C.slate;
  if (y0 > 0) k.box(C.concrete, w + 0.3, y0, d + 0.3, x, 0, z);
  k.box(o.shop ? '#3a2e2e' : low, w, g0, d, x, y0, z);
  k.box(col, w, H, d, x, y0 + g0, z);
  k.box(tr, w + 0.3, 0.3, d + 0.3, x, y0 + g0 - 0.15, z); k.box(tr, w + 0.4, 0.4, d + 0.4, x, top - 0.25, z);
  k.box(tr, 0.3, H, 0.3, x - w / 2, y0 + g0, zf); k.box(tr, 0.3, H, 0.3, x + w / 2, y0 + g0, zf);                 // esquineras
  // tejado y frontón
  k.gable(rf, w + 0.9, 4.2, d + 0.5, x, top + 0.15, z);
  k.gable(col, w - 0.3, 3.7, 0.3, x, top + 0.15, zf + 0.26);
  [-1, 1].forEach(q => k.beam(tr, [x + q * (w / 2 + 0.45), top + 0.15, zf + 0.5], [x, top + 4.38, zf + 0.5], 0.42, 0.3));
  k.box(tr, 1.6, 1.8, 0.1, x, top + 0.6, zf + 0.42); k.box(C.glassD, 1.1, 1.3, 0.14, x, top + 0.85, zf + 0.44);
  k.disc(ac, 0.42, 0.14, x, top + 3.05, zf + 0.46, 0, 8); k.cone(tr, 0.2, 1.1, x, top + 4.3, zf + 0.3, 4);
  for (let i = -2; i <= 2; i++) if (i) k.box(ac, 0.5, 0.22, 0.1, x + i * 0.75 * (w / 8), top + 0.2, zf + 0.44);        // greca del frontón
  // mirador poligonal de dos pisos
  const bx = x - s * w * 0.22, br = Math.min(2.0, w * 0.245), bz = zf - 0.25, ap = br * 0.924;
  k.cyl(col, br, br, H - 0.1, bx, y0 + g0, bz, 8, PI / 8);
  [0, H * 0.47, H - 0.45].forEach(h => k.cyl(tr, br + 0.16, br + 0.16, 0.3, bx, y0 + g0 + h, bz, 8, PI / 8));
  k.cone(rf, br + 0.3, 1.3, bx, top - 0.1, bz, 8, PI / 8);
  [0.75, H * 0.47 + 0.75].forEach(h => [-1, 0, 1].forEach(q => {
    const a = q * PI / 4, px = bx + Math.sin(a) * ap, pz = bz + Math.cos(a) * ap;
    k.box(tr, br * 0.62, 2.3, 0.1, px, y0 + g0 + h - 0.15, pz, a); k.box(C.glassD, br * 0.46, 1.9, 0.16, px, y0 + g0 + h, pz, a);
  }));
  const dx = x + s * w * 0.25;
  if (o.shop) {
    // bajo comercial con toldo a rayas
    k.box('#ffe6b0', w - 1.4, 2.4, 0.12, x, y0 + 0.5, zf + 0.04); k.box(o.awn || C.red, 1.2, 2.6, 0.16, dx, y0, zf + 0.06);
    for (let i = 0; i < 6; i++) k.box(i % 2 ? C.white : (o.awn || C.red), (w - 0.4) / 6, 0.14, 2.2, x - w / 2 + 0.2 + (i + 0.5) * (w - 0.4) / 6, y0 + 3.1, zf + 1.05, 0, 0.3);
    k.box(o.awn || C.red, w - 0.4, 0.4, 0.1, x, y0 + 2.45, zf + 2.1);
  } else {
    k.box('#ece6da', w * 0.36, 2.1, 0.14, bx, y0, zf + 0.04); for (let i = 1; i < 4; i++) k.box(C.creamD, w * 0.36, 0.06, 0.16, bx, y0 + i * 0.52, zf + 0.05); // garaje
    const rise = y0 + g0, n = 8;
    for (let i = 0; i < n; i++) k.box(C.concrete, 2.1, (i + 1) * rise / n, 0.46, dx, 0, zf + 0.4 + (n - 1 - i) * 0.46);
    [-1, 1].forEach(q => { k.cyl(tr, 0.14, 0.17, 2.6, dx + q * 0.95, rise, zf + 0.5, 6); k.box(tr, 0.12, 0.9, n * 0.46, dx + q * 1.1, rise * 0.5, zf + 0.4 + n * 0.23, 0, 0.0) });
    k.box(tr, 2.6, 0.3, 1.3, dx, rise + 2.6, zf + 0.5); k.gable(col, 2.6, 0.8, 1.3, dx, rise + 2.9, zf + 0.5); k.box(tr, 2.8, 0.12, 1.4, dx, rise + 2.88, zf + 0.5);
    k.box(ac, 1.1, 2.25, 0.14, dx, rise, zf + 0.05); k.box(tr, 1.4, 0.35, 0.12, dx, rise + 2.25, zf + 0.05);
  }
  k.box(tr, 1.8, 2.5, 0.1, dx, y0 + g0 + H * 0.47 + 0.55, zf + 0.03); k.box(C.glassD, 1.3, 2.0, 0.14, dx, y0 + g0 + H * 0.47 + 0.75, zf + 0.05);
  k.box(tr, 0.08, 2.0, 0.18, dx, y0 + g0 + H * 0.47 + 0.75, zf + 0.05);
  k.box(C.brick, 0.9, 2.4, 0.9, x + s * w * 0.3, top + 1.5, z - d * 0.2); k.box(C.dark, 1.05, 0.2, 1.05, x + s * w * 0.3, top + 3.9, z - d * 0.2);
}

// =====================================================================
// 1. HARVEY MILK PLAZA (spawn) — mástil con bandera arcoíris gigante, muro de la memoria con velas, boca de metro
// =====================================================================
function buildPlaza(T) {
  const k = new Kit(T);
  k.box(C.rosa, 58, 0.12, 58, 0, 0, 0);
  [[0, 28.4, 58, 1.2], [0, -28.4, 58, 1.2], [-28.4, 0, 1.2, 58], [28.4, 0, 1.2, 58]].forEach(a => k.box(C.pave2, a[2], 0.03, a[3], a[0], 0.12, a[1]));
  for (let i = -3; i <= 3; i++) { k.box(C.pave2, 56, 0.02, 0.25, 0, 0.12, i * 8); k.box(C.pave2, 0.25, 0.02, 56, i * 8, 0.12, 0) }           // despiece del pavimento
  // anillo arcoíris pintado alrededor del mástil
  const FX = -9, FZ = -5;
  RAINBOW.forEach((c, i) => k.cyl(c, 10.2 - i * 1.0, 10.2 - i * 1.0, 0.03 + i * 0.012, FX, 0.12, FZ, 28));
  k.cyl(C.pave, 4.2, 4.2, 0.12, FX, 0.12, FZ, 28);
  // mástil y bandera gigante
  k.cyl(C.granite, 2.6, 3.0, 0.7, FX, 0.12, FZ, 8, PI / 8); k.cyl(C.concrete, 1.7, 2.1, 0.7, FX, 0.82, FZ, 8, PI / 8); k.cyl(C.gold, 0.6, 0.75, 0.5, FX, 1.52, FZ, 8);
  k.cyl(C.white, 0.2, 0.36, 32, FX, 1.5, FZ, 8); k.ball(C.gold, 0.55, FX, 33.9, FZ, 1, 1, 1, 1);
  bigFlag(k, FX + 0.25, 33, FZ, 15, 9, 12);
  for (let i = 0; i < 8; i++) { const a = i * PI / 4; k.ball(i % 2 ? C.pink : '#ffd23f', 0.42, FX + Math.sin(a) * 2.3, 1.0, FZ + Math.cos(a) * 2.3, 1, 0.7, 1, 0) }
  // muro de la memoria (norte): granito con retratos y repisa de velas
  k.box(C.granite, 34, 3.4, 1.0, 0, 0.12, -26.5); k.box('#4a4f5c', 34.6, 0.3, 1.4, 0, 3.5, -26.5); k.box('#4a4f5c', 34, 0.5, 1.6, 0, 0.12, -26.1);
  const candle = k.m('#fff0c0', { night: true, em: '#ffb040' });
  for (let i = 0; i < 9; i++) {
    const px = -14 + i * 3.5;
    k.box(C.gold, 2.0, 1.7, 0.1, px, 1.35, -25.96); k.box(i % 3 === 1 ? '#d9e3ee' : '#efe6d4', 1.7, 1.4, 0.12, px, 1.5, -25.95);
    k.ball(['#6d4c34', '#c98a5a', '#3b3f4a'][i % 3], 0.3, px, 2.35, -25.9, 1, 1, 0.3, 0); k.box(['#27406e', '#8e2430', '#2f5d46'][i % 3], 0.9, 0.5, 0.08, px, 1.55, -25.9); // siluetas
    k.cyl('#e9e2d0', 0.09, 0.09, 0.35, px - 0.5, 0.62, -25.6, 5); k.box(candle, 0.1, 0.16, 0.1, px - 0.5, 0.97, -25.6);
    k.cyl('#e9e2d0', 0.09, 0.09, 0.25, px + 0.4, 0.62, -25.5, 5); k.box(candle, 0.1, 0.16, 0.1, px + 0.4, 0.87, -25.5);
  }
  [-19.5, 19.5].forEach(x => { k.box(C.concrete, 4, 0.9, 3, x, 0.12, -26); for (let i = 0; i < 5; i++) k.ball([C.pink, '#ffd23f', '#ff7a59', C.pink, '#b388eb'][i], 0.55, x - 1.4 + i * 0.7, 1.15, -26 + (i % 2) * 0.6 - 0.3, 1, 0.75, 1, 0) });
  // boca de metro (este): hueco de escalera con barandilla y marquesina de vidrio
  const SX = 19.5, SZ = -9;
  k.box('#1d2027', 7, 0.05, 11, SX, 0.12, SZ); for (let i = 0; i < 9; i++) k.box(i % 2 ? '#3a3f4a' : '#2a2e37', 6.6, 0.04, 0.6, SX, 0.15 + 0.004 * i, SZ - 4.6 + i * 1.1);
  k.box(C.concrete, 0.5, 1.1, 11.5, SX - 3.75, 0.12, SZ); k.box(C.concrete, 0.5, 1.1, 11.5, SX + 3.75, 0.12, SZ); k.box(C.concrete, 8, 1.1, 0.5, SX, 0.12, SZ - 5.75);
  [[-3.75, -5.5], [3.75, -5.5], [-3.75, 0], [3.75, 0], [-3.75, 5.5], [3.75, 5.5]].forEach(p => k.cyl(C.steel, 0.12, 0.12, 3.6, SX + p[0], 1.2, SZ + p[1], 5));
  k.box(C.steel, 8.4, 0.2, 12.2, SX, 4.8, SZ); k.box(k.m(C.glass, { op: 0.55 }), 8, 0.1, 11.8, SX, 5.0, SZ);
  k.cyl(C.dark, 0.1, 0.12, 4.2, SX - 3.6, 0.12, SZ + 7.4, 5); k.disc(k.m('#f7f5f0', { night: true, em: '#ffffff' }), 0.75, 0.25, SX - 3.6, 4.9, SZ + 7.4, 0, 12);
  RAINBOW.forEach((c, i) => k.box(c, 1.1, 0.14, 0.3, SX - 3.6, 5.3 - i * 0.14, SZ + 7.4));
  // triángulo rosa de flores (oeste)
  const tri = geo('tri6', () => { const s = new T.Shape(); s.moveTo(-1, 0.6); s.lineTo(1, 0.6); s.lineTo(0, -1.13); s.closePath(); return new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }) });
  k.put(C.white, tri, -20, 0.12, 13, -PI / 2, 0, 0, 5.2, 5.2, 0.45); k.put('#f08fbd', tri, -20, 0.12, 13, -PI / 2, 0, 0, 4.5, 4.5, 0.6);
  for (let i = 0; i < 9; i++) k.ball(i % 2 ? '#ffb6d5' : '#e0559a', 0.5, -20 + ((i % 3) - 1) * 1.7 * (1 - Math.floor(i / 3) * 0.3), 0.75, 11.4 + Math.floor(i / 3) * 1.6, 1, 0.6, 1, 0);
  // megáfono de bronce sobre pedestal (este)
  k.box(C.granite, 1.8, 1.5, 1.8, 17, 0.12, 12); k.box('#4a4f5c', 2.1, 0.2, 2.1, 17, 1.62, 12);
  k.put(C.bronze, geo('megaf', () => new T.CylinderGeometry(0.85, 0.2, 1.9, 10).rotateZ(-PI / 2 + 0.35)), 17, 2.75, 12, 0, 0.5, 0);
  k.put('#5e4826', geo('megaf2', () => new T.CylinderGeometry(0.7, 0.7, 0.06, 10).rotateZ(-PI / 2 + 0.35)), 17 + 0.79, 2.75 + 0.33, 12 - 0.43, 0, 0.5, 0); k.box(C.bronze, 0.16, 0.8, 0.16, 16.8, 1.8, 12.1);
  // bancos, farolas con banderolas y palmeras
  [[-23, -14, PI / 2], [-23, -2, PI / 2], [8, -19, 0], [-2, -19, 0], [24, 6, -PI / 2], [-12, 22, PI], [24, 18, -PI / 2]].forEach(b => k.bench(b[0], b[1], b[2], 0.12));
  [[-26, -20], [26, -22], [-26, 26], [26, 26], [-26, 2], [26, 2]].forEach((p, i) => farola(k, p[0], p[1], 0.12, true, i % 2 ? PI : 0));
  [[-25, -9, 10], [-25, 20, 9], [11, -22, 11], [25, -3, 9], [25, 22, 10], [-14, 24.5, 9]].forEach(p => palm(k, p[0], p[1], p[2], 0.12));
  // pasos arcoíris hacia las calles (sur y este)
  k.rainbow(14, 27.3, 9, 0.5, 0, 0.16); k.rainbow(-27.3, -22, 9, 0.5, PI / 2, 0.16);
  return k.done();
}

// =====================================================================
// 2. CINE DEL CASTRO — fachada barroca colonial, marquesina y rótulo vertical de neón
// =====================================================================
function buildCine(T) {
  const k = new Kit(T), ZF = 13;
  k.box(C.pave, 58, 0.12, 58, 0, 0, 0); k.box(C.pave2, 58, 0.03, 0.5, 0, 0.12, 28);
  // sala y torre de escena
  k.box(C.cream2, 27, 15, 40, 0, 0.12, -7.5); k.gable(C.tile, 28, 3.2, 40.6, 0, 15.1, -7.5); k.box(C.creamD, 22, 21, 9, 0, 0.12, -23.5); k.box(C.cream2, 22.6, 0.6, 9.6, 0, 21.1, -23.5);
  for (let i = 0; i < 6; i++) { k.box(C.creamD, 0.8, 14.5, 0.3, -13.6, 0.12, -24 + i * 6.4, PI / 2); k.box(C.creamD, 0.8, 14.5, 0.3, 13.6, 0.12, -24 + i * 6.4, PI / 2) }
  // fachada con remate mixtilíneo
  const fac = geo('sfFacade', () => {
    const s = new T.Shape(); s.moveTo(-12.5, 0); s.lineTo(12.5, 0); s.lineTo(12.5, 14); s.lineTo(11, 14); s.lineTo(11, 15.2);
    s.quadraticCurveTo(11, 17.4, 8, 17.4); s.lineTo(6.8, 17.4); s.quadraticCurveTo(6.8, 22, 0, 22); s.quadraticCurveTo(-6.8, 22, -6.8, 17.4); s.lineTo(-8, 17.4);
    s.quadraticCurveTo(-11, 17.4, -11, 15.2); s.lineTo(-11, 14); s.lineTo(-12.5, 14); s.closePath();
    return new T.ExtrudeGeometry(s, { depth: 1.4, bevelEnabled: false, curveSegments: 7 });
  });
  k.put(C.cream, fac, 0, 0.12, ZF - 1.4); k.put(C.tile, fac, 0, 0.12, ZF - 1.7, 0, 0, 0, 1.025, 1.022, 0.2);                     // perfil de teja
  k.box(C.cream2, 25.4, 0.5, 0.5, 0, 13.6, ZF + 0.1); k.box(C.cream2, 25.4, 0.35, 0.4, 0, 6.6, ZF + 0.1);
  [-12, -5.2, 5.2, 12].forEach(x => { k.box(C.cream2, 1.0, 14, 0.4, x, 0.12, ZF + 0.1); k.box(C.creamD, 1.3, 0.5, 0.6, x, 13.9, ZF + 0.1) });
  [-11, 11].forEach(x => { k.cyl(C.cream2, 0.35, 0.5, 0.8, x, 15.3, ZF - 0.7, 6); k.ball(C.cream2, 0.55, x, 16.6, ZF - 0.7, 1, 1.2, 1, 0) });
  [-7.4, 7.4].forEach(x => { k.cyl(C.cream2, 0.3, 0.45, 0.7, x, 17.5, ZF - 0.7, 6); k.ball(C.cream2, 0.45, x, 18.6, ZF - 0.7, 1, 1.2, 1, 0) });
  k.ball(C.cream2, 0.6, 0, 22.9, ZF - 0.7, 1, 1.3, 1, 0); k.cyl(C.cream2, 0.3, 0.5, 0.6, 0, 22.1, ZF - 0.7, 6);
  // gran ventanal central y ventanas laterales
  k.arch(C.cream2, 7.2, 10.4, 0, 7.2, ZF + 0.05, 0, false, 0.3, 8); k.arch(C.glassD, 5.8, 9.4, 0, 7.6, ZF + 0.12, 0, false, 0.3, 8);
  [-1.45, 1.45].forEach(x => k.box(C.cream, 0.22, 7.6, 0.4, x, 7.6, ZF + 0.15)); [10.2, 12.6].forEach(y => k.box(C.cream, 5.8, 0.2, 0.4, 0, y, ZF + 0.15));
  k.disc(C.gold, 0.8, 0.3, 0, 19.3, ZF + 0.1, 0, 10); k.disc(C.tile, 0.5, 0.36, 0, 19.3, ZF + 0.12, 0, 10);
  [-8.6, 8.6].forEach(x => { k.arch(C.cream2, 3.2, 5.6, x, 7.4, ZF + 0.05, 0, false, 0.3, 6); k.arch(C.glassD, 2.3, 4.8, x, 7.8, ZF + 0.12, 0, false, 0.3, 6); k.box(C.dark, 3, 0.1, 0.7, x, 7.7, ZF + 0.4); k.box(C.dark, 3, 0.8, 0.06, x, 7.7, ZF + 0.74) });
  for (let i = 0; i < 12; i++) k.box(i % 2 ? '#2f7f86' : C.gold, 0.8, 0.5, 0.1, -11 + i * 2, 14.25, ZF + 0.06);                              // cenefa de azulejo
  // planta baja: puertas, carteleras y taquilla
  k.box('#3a2422', 14, 4.6, 0.3, 0, 0.12, ZF + 0.05);
  [-4.4, -2.2, 2.2, 4.4].forEach(x => { k.box(C.gold, 1.8, 3.2, 0.12, x, 0.12, ZF + 0.22); k.box('#5a1e22', 1.5, 2.9, 0.16, x, 0.2, ZF + 0.24); k.box(C.glassD, 0.9, 1.3, 0.2, x, 1.5, ZF + 0.25) });
  const poster = k.m('#ffe9b8', { night: true, em: '#ffd890' });
  [-9.2, 9.2].forEach((x, i) => { k.box(C.gold, 3.0, 3.6, 0.2, x, 1.0, ZF + 0.2); k.box(poster, 2.6, 3.2, 0.24, x, 1.2, ZF + 0.22); k.box([C.navy, C.maroon][i], 1.9, 1.6, 0.28, x, 2.4, ZF + 0.23); k.box(C.red, 1.9, 0.4, 0.28, x, 1.6, ZF + 0.23) });
  k.cyl('#5a1e22', 1.1, 1.1, 1.3, 0, 0.12, ZF + 2.2, 8, PI / 8); k.cyl(C.glassD, 1.0, 1.0, 1.2, 0, 1.42, ZF + 2.2, 8, PI / 8); k.cyl(C.gold, 1.25, 1.25, 0.25, 0, 2.62, ZF + 2.2, 8, PI / 8); k.cone(C.gold, 0.9, 0.5, 0, 2.87, ZF + 2.2, 8, PI / 8);
  // marquesina en cuña con frente luminoso y bombillas
  const mq = geo('sfMarq', () => { const s = new T.Shape(); s.moveTo(-8, 0); s.lineTo(8, 0); s.lineTo(5.2, 5.4); s.lineTo(-5.2, 5.4); s.closePath(); return new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }) });
  const lit = k.m('#fbf6e6', { night: true, em: '#fff2c8' }), neonR = k.m('#ff4b3e', { night: true, em: '#ff2a1a' }), neonB = k.m('#3aa0ff', { night: true, em: '#2f8dff' }), bulb = k.m('#ffe9a0', { night: true, em: '#ffd24a' });
  k.put('#7a1f2a', mq, 0, 6.8, ZF + 0.2, PI / 2, 0, 0, 1, 1, 1.9); k.put(C.gold, mq, 0, 6.92, ZF + 0.2, PI / 2, 0, 0, 1.02, 1.02, 0.12); k.put(C.gold, mq, 0, 5.0, ZF + 0.2, PI / 2, 0, 0, 1.02, 1.02, 0.12);
  k.box(lit, 10.0, 1.3, 0.12, 0, 5.2, ZF + 5.62);
  const a = Math.atan2(2.8, 5.4);
  [-1, 1].forEach(q => k.box(lit, 5.4, 1.3, 0.12, q * 6.62, 5.2, ZF + 2.92, q * (PI / 2 - a)));
  'CASTRO'.split('').forEach((ch, i) => glyph(k, neonR, ch, -3.75 + i * 1.5, 6.45, ZF + 5.7, 0.26, 'z'));
  [-4.5, 4.5].forEach(x => k.box(neonB, 0.5, 0.5, 0.14, x, 5.6, ZF + 5.7));
  for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { const w = 4.6 + (3 - j) * 0.55; k.ball(bulb, 0.13, -w + i * w / 4, 4.86, ZF + 1.2 + j * 1.3, 1, 1, 1, 0) }
  // rótulo vertical de neón: hoja perpendicular a la fachada
  const BX = -6.15, bz0 = ZF + 0.1, bw = 2.5, by = 7.6, bh = 13.2;
  k.box(C.navy, 0.7, bh, bw, BX, by, bz0 + bw / 2); k.box('#7a1f2a', 0.9, 0.5, bw + 0.3, BX, by + bh, bz0 + bw / 2); k.box('#7a1f2a', 0.9, 0.5, bw + 0.3, BX, by - 0.4, bz0 + bw / 2);
  k.box('#7a1f2a', 0.8, 1.2, bw * 0.7, BX, by + bh + 0.5, bz0 + bw / 2); k.box(C.navy, 0.7, 0.9, bw * 0.4, BX, by + bh + 1.7, bz0 + bw / 2); k.ball(C.gold, 0.4, BX, by + bh + 3.0, bz0 + bw / 2, 1, 1, 1, 0);
  [-1, 1].forEach(q => {
    'CASTRO'.split('').forEach((ch, i) => glyph(k, neonR, ch, BX + q * 0.38, by + bh - 0.45 - i * 2.1, bz0 + bw / 2, 0.36, 'x', q));
    [0.12, bw - 0.12].forEach(dz => k.box(neonB, 0.08, bh - 0.2, 0.12, BX + q * 0.38, by + 0.1, bz0 + dz));
  });
  [by + 2.5, by + 9.5].forEach(y => k.box(C.dark, 0.2, 0.2, 1.2, BX, y, ZF - 0.3));
  // vecinos victorianos con bajos comerciales y banderas
  victorian(k, -21.3, 5, 14, 16, '#a9c6e0', { shop: true, awn: '#2f7f86', accent: '#e0559a', H: 7.2 });
  victorian(k, 21.3, 5, 14, 16, '#f0c98a', { shop: true, awn: C.maroon, accent: '#2f7f86', flip: true, H: 8.2 });
  [-27, -15.6, 15.6, 27].forEach((x, i) => { k.beam(C.white, [x, 8.6, ZF + 0.2], [x, 10.6, ZF + 2.2], 0.1); RAINBOW.forEach((c, j) => k.box(c, 0.06, 0.3, 1.9, x, 9.9 - j * 0.3, ZF + 2.0, 0, -0.5)) });
  // acera: palmeras, farolas y paso arcoíris
  [-25, -12.5, 12.5, 25].forEach((x, i) => (i % 3 === 0 ? palm(k, x, 23.5, 10, 0.12) : farola(k, x, 23.5, 0.12, true, 0)));
  k.rainbow(0, 26.6, 12, 0.45, 0, 0.16);
  [[-9.5, 20.5], [9.5, 20.5]].forEach(p => { k.box(C.concrete, 2.6, 0.7, 1.4, p[0], 0.12, p[1]); for (let i = 0; i < 3; i++) k.ball([C.pink, '#ffd23f', '#ff7a59'][i], 0.5, p[0] - 0.8 + i * 0.8, 0.95, p[1], 1, 0.75, 1, 0) });
  return k.done();
}

// =====================================================================
// 3. DAMAS PINTADAS — hilera de casas victorianas de colores frente al parque
// =====================================================================
function buildDamas(T) {
  const k = new Kit(T);
  k.box(C.grass, 58, 0.14, 58, 0, 0, 0); k.box(C.pave, 58, 0.06, 6.5, 0, 0.14, -8.3);
  const cols = ['#9fcdb0', '#a9c6e8', '#f3dc8c', '#eba9a0', '#c9b6e2', '#f4ead6'], accs = ['#2f5d46', C.navy, C.maroon, '#8e2430', '#5b3f8c', '#2f7f86'], roofs = [C.slate, '#4e5868', C.slate, '#6a5a52', C.slate, '#4e5868'];
  for (let i = 0; i < 6; i++) victorian(k, -22 + i * 8.8, -20.5, 8.0, 15, cols[i], { y0: (5 - i) * 0.55, accent: accs[i], roof: roofs[i], low: i % 2 ? '#e6dcc6' : '#d9d2c0' });
  for (let i = 0; i < 6; i++) { const x = -22 + i * 8.8 - 3.2; k.box(C.leaf, 1.6, 0.8, 0.8, x + 0.4, 0.14, -11.3); k.ball(['#ff7a59', C.pink, '#ffd23f'][i % 3], 0.35, x + 0.4, 1.0, -11.3, 1, 0.7, 1, 0) }
  // parque: caminos, parterre y árboles
  k.box(C.pave, 3.2, 0.05, 40, -10, 0.14, 11, 0.62); k.box(C.pave, 3.2, 0.05, 40, 10, 0.14, 11, -0.62); k.cyl(C.pave, 6, 6, 0.05, 0, 0.15, 21, 20);
  k.cyl(C.concrete, 3.4, 3.6, 0.5, 0, 0.14, 21, 12); k.cyl(C.leaf, 3.1, 3.1, 0.3, 0, 0.5, 21, 12);
  for (let i = 0; i < 10; i++) { const a = i * PI / 5; k.ball(RAINBOW[i % 6], 0.55, Math.sin(a) * 2.2, 0.95, 21 + Math.cos(a) * 2.2, 1, 0.7, 1, 0) } k.ball('#ffd23f', 0.8, 0, 1.0, 21, 1, 0.7, 1, 0);
  k.box(C.grassD, 22, 0.05, 9, 0, 0.14, 4); k.box(C.grassD, 12, 0.05, 12, -21, 0.14, 20, 0.3); k.box(C.grassD, 12, 0.05, 12, 21, 0.14, 20, -0.3);
  [[-26, -2, 10], [-24, 8, 12], [26, -2, 11], [25, 9, 9], [-27, 27, 10]].forEach(p => cypress(k, p[0], p[1], p[2], 0.14));
  [[-17, 26, 1.1], [18, 26, 1.2], [26, 20, 1.0], [-3, -1, 0.9]].forEach(p => k.tree(p[0], p[1], p[2], 0.14));
  // mantas de pícnic (una arcoíris), cesta y bancos
  RAINBOW.forEach((c, i) => k.box(c, 3, 0.04, 0.5, 6, 0.2, 2.2 + i * 0.5, 0.3)); k.box(C.woodL, 0.7, 0.5, 0.5, 7.5, 0.2, 5.2, 0.3); k.box(C.white, 0.5, 0.1, 0.5, 5.2, 0.25, 3.4);
  for (let i = 0; i < 6; i++) k.box(i % 2 ? C.white : C.red, 0.5, 0.04, 2.6, -8 + i * 0.5, 0.2, 5, -0.2);
  [[-5.5, 15, 0.9], [5.5, 15, -0.9], [0, 28, PI]].forEach(b => k.bench(b[0], b[1], b[2], 0.14));
  [[-14, -6], [14, -6], [-9, 26], [9, 26]].forEach(p => farola(k, p[0], p[1], 0.14));
  return k.done();
}

// =====================================================================
// 4. PUENTE ROJO DE LA BAHÍA — gran puente colgante de dos torres art déco (solar 3×1)
// =====================================================================
function buildPuente(T) {
  const k = new Kit(T), O = C.orange, OD = C.orangeD, DY = 16, TX = 48, TH = 62;
  // agua y orillas
  k.box(C.water, 140, 0.1, 58, 0, 0, 0); for (let i = 0; i < 9; i++) k.box(C.waterD, 10 + (i % 3) * 6, 0.03, 0.5, -58 + i * 14.5, 0.1, -22 + ((i * 7) % 11) * 4);
  [-1, 1].forEach(s => {
    k.box(C.grass, 34.5, 0.35, 58, s * 86.75, 0, 0);
    for (let i = 0; i < 11; i++) k.ball(i % 2 ? C.rock : C.concreteD, 1.6 + (i % 3) * 0.5, s * (69.6 + (i % 2) * 0.8), (1.6 + (i % 3) * 0.5) * 0.56, -26 + i * 5.2, 1, 0.55, 1.15, 0);
  });
  // torres
  const secs = [[0, 16, 3.8, 3.4], [16, 30, 3.4, 3.0], [30, 42, 3.0, 2.7], [42, 52, 2.6, 2.4], [52, TH, 2.2, 2.1]];
  const beacon = k.m('#ff5a4d', { night: true, em: '#ff2a1a' });
  [-TX, TX].forEach(tx => {
    k.box(C.concreteD, 10, 1.4, 20, tx, 0, 0); k.box(C.concrete, 8.4, 3.2, 17.6, tx, 0, 0);
    [-5.3, 5.3].forEach(zs => {
      secs.forEach(([y0, y1, wx, wz]) => { k.box(O, wx, y1 - y0, wz, tx, y0, zs); k.box(OD, wx + 0.08, y1 - y0 - 0.8, wz * 0.28, tx, y0 + 0.4, zs); k.box(OD, wx * 0.28, y1 - y0 - 0.8, wz + 0.08, tx, y0 + 0.4, zs) });
      k.box(O, 2.6, 0.7, 2.5, tx, TH, zs); k.box(OD, 1.6, 0.6, 1.5, tx, TH + 0.7, zs); k.box(beacon, 0.5, 0.6, 0.5, tx, TH + 1.3, zs);
    });
    [[26.5, 3.0], [38.5, 2.6], [49, 2.4], [58.6, 2.8]].forEach(([y, h], i) => {
      k.box(O, 2.2 - i * 0.2, h, 10.6, tx, y, 0); k.box(OD, 2.3 - i * 0.2, 0.5, 8.2, tx, y - 0.5, 0); k.box(OD, 2.3 - i * 0.2, 0.5, 6, tx, y - 1.0, 0);
      [-1, 1].forEach(q => k.box(OD, 2.3 - i * 0.2, h * 0.5, 0.25, tx, y + h * 0.25, q * 2));
    });
    k.beam(O, [tx, 3.4, -5.3], [tx, 14.6, 5.3], 0.7); k.beam(O, [tx, 3.4, 5.3], [tx, 14.6, -5.3], 0.7); k.box(O, 1.6, 1.2, 10.6, tx, 13.4, 0);
  });
  // tablero, calzada, aceras y barandillas
  k.box(O, 200, 0.9, 10.4, 0, DY - 0.9, 0); k.box(C.asphalt, 199, 0.08, 7.4, 0, DY, 0);
  for (let x = -96; x <= 96; x += 6) k.box('#f2e9a0', 2.4, 0.03, 0.16, x, DY + 0.08, 0);
  [-1, 1].forEach(q => { k.box(O, 200, 0.16, 0.14, 0, DY + 1.1, q * 5.05); k.box(O, 200, 0.1, 0.1, 0, DY + 0.6, q * 5.05); k.box(OD, 200, 0.5, 0.3, 0, DY - 0.2, q * 5.2) });
  // celosía de rigidez bajo el tablero
  [-4.6, 4.6].forEach(z => {
    k.box(O, 200, 0.4, 0.4, 0, DY - 4.2, z);
    for (let x = -100; x < 100; x += 5) { k.box(O, 0.3, 3.4, 0.3, x, DY - 4, z); const up = ((x + 100) / 5) % 2 === 0; k.beam(O, [x, up ? DY - 4 : DY - 0.9, z], [x + 5, up ? DY - 0.9 : DY - 4, z], 0.26) }
  });
  for (let x = -100; x <= 100; x += 10) k.box(OD, 0.3, 0.3, 9.2, x, DY - 4.15, 0);
  // cables principales y tirantes
  const yc = x => { const ax = Math.abs(x); if (ax <= TX) return 19.6 + (TH - 0.6 - 19.6) * (ax / TX) ** 2; const t = (ax - TX) / 52; return 18 + (TH - 0.6 - 18) * (1 - t) ** 2 };
  [-5.3, 5.3].forEach(z => {
    for (let x = -100; x < 100; x += 4) k.tube(O, [x, yc(x), z], [x + 4, yc(x + 4), z], 0.42, 5);
    for (let x = -96; x <= 96; x += 4) if (Math.abs(Math.abs(x) - TX) > 1) { const h = yc(x) - DY - 1.1; if (h > 0.3) k.box(OD, 0.14, h, 0.14, x, DY + 1.1, z) }
  });
  // farolas y coches sobre el tablero
  const lampM = k.m('#fff1c4', { night: true, em: '#ffd070' });
  for (let x = -90; x <= 90; x += 12) [-1, 1].forEach(q => { if (Math.abs(Math.abs(x) - TX) > 3) { k.box(OD, 0.14, 3.2, 0.14, x, DY, q * 4.5); k.box(OD, 0.12, 0.12, 1.0, x, DY + 3.2, q * 4.1); k.box(lampM, 0.3, 0.2, 0.4, x, DY + 3.0, q * 3.7) } });
  [[-70, 1.8, '#f3c33c'], [-22, 1.8, '#3d7fd0'], [12, -1.8, C.white], [33, 1.8, '#e0559a'], [68, -1.8, '#3fa66a'], [-40, -1.8, C.red]].forEach(c => { k.box(c[2], 4, 0.9, 1.8, c[0], DY + 0.3, c[1]); k.box(C.glassD, 2.2, 0.7, 1.6, c[0] - 0.2, DY + 1.2, c[1]); k.box(C.dark, 3.4, 0.4, 1.9, c[0], DY + 0.08, c[1]) });
  // estribos y pilonos de hormigón
  [-1, 1].forEach(s => {
    k.box(C.concrete, 7, DY - 0.9, 13, s * 98.5, 0.3, 0); k.box(C.concreteD, 7.4, 0.6, 13.6, s * 98.5, DY - 5, 0);
    [-7.6, 7.6].forEach(z => { k.box(C.concrete, 5, 21, 4, s * 98.5, 0.3, z); k.box(C.concreteD, 4, 2.5, 3.2, s * 98.5, 21.3, z); k.box(C.concrete, 3, 2, 2.4, s * 98.5, 23.8, z); for (let j = 0; j < 3; j++) k.box(C.concreteD, 5.1, 16, 0.4, s * 98.5, 2.5, z - 1.2 + j * 1.2) });
  });
  // orilla este: pilas de acero del viaducto, mirador con prismáticos y cipreses
  [74, 86].forEach(x => { [-4.2, 4.2].forEach(z => k.box(O, 1.3, DY - 1.2, 1.3, x, 0.3, z)); k.beam(O, [x, 1, -4.2], [x, 11, 4.2], 0.4); k.beam(O, [x, 1, 4.2], [x, 11, -4.2], 0.4); k.box(O, 1.3, 0.8, 9.6, x, 11.2, 0); k.box(C.concrete, 2.4, 0.9, 11, x, 0.3, 0) });
  k.cyl(C.pave, 6, 6, 0.08, 82, 0.35, 20, 16); k.box(C.pave, 3, 0.07, 14, 90, 0.35, 22, 0.9);
  [[80, 22.5], [83.5, 23]].forEach(p => { k.cyl(C.steel, 0.1, 0.16, 1.3, p[0], 0.4, p[1], 5); k.box(C.steel, 0.5, 0.4, 0.8, p[0], 1.7, p[1], 0.3) });
  k.bench(84.5, 16.5, PI, 0.35); k.bench(79, 16.8, PI, 0.35);
  [[74, -22, 11], [80, -25, 9], [93, -20, 12], [100, 22, 10], [73, 26, 8], [96, -26, 9]].forEach(p => cypress(k, p[0], p[1], p[2], 0.3));
  farola(k, 88, 14, 0.35); farola(k, 76, 12, 0.35);
  // orilla oeste: arco de acero sobre el fuerte de ladrillo
  [-4.6, 4.6].forEach(z => {
    let p = null;
    for (let i = 0; i <= 10; i++) { const t = i / 10, x = -94.5 + t * 24, y = 1 + Math.sin(t * PI) * 10.6, q = [x, y, z]; if (p) k.beam(O, p, q, 0.7); p = q; if (i > 0 && i < 10) k.box(O, 0.3, DY - 4.2 - y, 0.3, x, y, z) }
  });
  for (let i = 1; i < 10; i += 2) { const t = i / 10; k.box(OD, 0.3, 0.3, 9.2, -94.5 + t * 24, 1 + Math.sin(t * PI) * 10.6, 0) }
  k.box(C.brick, 14, 6.4, 24, -82.5, 0.3, 0); k.box('#9c4632', 14.5, 0.5, 24.5, -82.5, 6.7, 0); k.box('#3a2e2e', 9, 0.2, 18, -82.5, 7.2, 0);
  for (let f = 0; f < 2; f++) for (let i = 0; i < 7; i++) [-1, 1].forEach(q => k.arch('#2a1f1f', 1.0, 1.5, -82.5 + q * 7.05, 1.2 + f * 2.7, -9.6 + i * 3.2, q * PI / 2, false, 0.2, 4));
  for (let f = 0; f < 2; f++) for (let i = 0; i < 4; i++) k.arch('#2a1f1f', 1.0, 1.5, -87 + i * 3, 1.2 + f * 2.7, 12.05, 0, false, 0.2, 4);
  k.cyl(C.white, 0.7, 0.9, 3.4, -78.5, 7.2, 9.5, 8); k.cyl(k.m('#fff1c4', { night: true, em: '#ffe08a' }), 0.75, 0.75, 0.9, -78.5, 10.6, 9.5, 8); k.cone(C.dark, 1.0, 0.9, -78.5, 11.5, 9.5, 8);
  [[-74, 24, 9], [-92, 26, 10], [-100, -24, 11], [-73, -26, 8]].forEach(p => cypress(k, p[0], p[1], p[2], 0.3));
  // veleros en la bahía
  [[-20, 18, 0.5, C.white], [22, -19, -0.8, '#ffd23f'], [5, 22, 2.4, C.pink]].forEach(b => {
    const [x, z, ry, sc] = b, dx = Math.sin(ry), dz = Math.cos(ry);
    k.frustum(C.white, 1.3, 4.6, 1.9, 5.6, 0.9, x, 0.1, z, ry); k.box(C.woodL, 1.5, 0.08, 4.8, x, 1.0, z, ry); k.cyl(C.woodD, 0.07, 0.07, 6.5, x, 1.0, z, 4);
    k.put(sc, geo('sail', () => { const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(0, 5.6); s.lineTo(2.6, 0); s.closePath(); return new T.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false }).rotateY(-PI / 2) }), x - dx * 0.1, 1.7, z - dz * 0.1, 0, ry + 0.25, 0);
    k.put(C.white, geo('jib', () => { const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(0, 4.4); s.lineTo(-1.9, 0); s.closePath(); return new T.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false }).rotateY(-PI / 2) }), x + dx * 0.1, 1.5, z + dz * 0.1, 0, ry + 0.15, 0);
  });
  return k.done();
}

// =====================================================================
// 5. PIRÁMIDE-RASCACIELOS — aguja piramidal blanca con dos «alas» y base de celosía
// =====================================================================
function buildPiramide(T) {
  const k = new Kit(T), Y0 = 8.5, Y1 = 120, HB = 13.5, HT = 2.6, YT = 154;
  const hw = y => HB + (HT - HB) * (y - Y0) / (Y1 - Y0);
  k.box(C.pave, 58, 0.12, 58, 0, 0, 0); for (let i = -3; i <= 3; i++) { k.box(C.pave2, 56, 0.02, 0.3, 0, 0.12, i * 8); k.box(C.pave2, 0.3, 0.02, 56, i * 8, 0.12, 0) }
  // vestíbulo acristalado y celosía de pilares en X
  const warm = k.m('#3d5670', { night: true, em: '#ffd890' });
  k.box(warm, 21, 7.6, 21, 0, 0.12, 0); k.box(C.white, 27.4, 1.0, 27.4, 0, Y0 - 0.9, 0);
  for (let f = 0; f < 4; f++) {
    const ry = f * PI / 2, c = Math.cos(ry), s = Math.sin(ry), P = (u, y, o) => [c * u + s * o, y, -s * u + c * o];
    for (let i = 0; i < 5; i++) { const u0 = -13.5 + i * 5.4, u1 = u0 + 5.4; k.beam(C.white, P(u0, 0.5, 14.5), P(u1, Y0 - 0.5, 13.3), 0.8); k.beam(C.white, P(u1, 0.5, 14.5), P(u0, Y0 - 0.5, 13.3), 0.8) }
    k.beam(C.cream2, P(-14.5, 0.6, 14.5), P(-13.4, Y0, 13.4), 1.1);
  }
  // fuste: franjas alternas de cuarzo blanco y ventanas
  let y = Y0; const fh = 1.25, gh = 1.5; let n = 0;
  while (y + fh + gh <= Y1) {
    k.frustum(C.white, 2 * hw(y), 2 * hw(y), 2 * hw(y + fh), 2 * hw(y + fh), fh, 0, y, 0); y += fh;
    k.frustum(n % 3 === 1 ? warm : '#3d5670', 2 * hw(y) - 0.25, 2 * hw(y) - 0.25, 2 * hw(y + gh) - 0.25, 2 * hw(y + gh) - 0.25, gh, 0, y, 0); y += gh; n++;
  }
  k.frustum(C.white, 2 * hw(y), 2 * hw(y), 2 * hw(Y1), 2 * hw(Y1), Y1 - y, 0, y, 0);
  // aristas blancas
  for (let f = 0; f < 4; f++) { const sx = f % 2 ? 1 : -1, sz = f < 2 ? 1 : -1; k.beam(C.white, [sx * HB, Y0, sz * HB], [sx * HT, Y1, sz * HT], 0.9) }
  // alas laterales (núcleos de ascensores y escaleras)
  const WY0 = 64, WY1 = 114;
  [-1, 1].forEach(q => {
    const x1 = hw(WY0) + 0.2, x0 = hw(WY1) - 0.4;
    k.box('#f4f0e6', x1 - x0, WY1 - WY0, 5.6, q * (x0 + x1) / 2, WY0, 0);
    k.frustum(C.cream2, x1 - x0, 5.6, 0.3, 5.6, 4.5, q * (x0 + x1) / 2, WY1, 0);
    for (let j = -1; j <= 1; j++) k.box(C.cream2, 0.14, WY1 - WY0 - 1, 0.5, q * (x1 + 0.02), WY0 + 0.5, j * 1.7);
    k.frustum(C.cream2, 0.4, 5.6, x1 - x0, 5.6, 3, q * (x0 + x1) / 2, WY0 - 3, 0);
  });
  // remate de aluminio con lamas y baliza
  y = Y1; n = 0; const hs = yy => HT * (1 - (yy - Y1) / (YT - Y1));
  while (y < YT - 0.5) { const h = Math.min(2.1, YT - y); k.frustum(n % 2 ? C.aluD : C.alu, 2 * hs(y), 2 * hs(y), 2 * hs(y + h), 2 * hs(y + h), h, 0, y, 0); y += h; n++ }
  k.box(k.m('#ffffff', { night: true, em: '#fff6d0' }), 0.5, 1.2, 0.5, 0, YT - 0.6, 0); k.cyl(C.steel, 0.05, 0.08, 4, 0, YT, 0, 4); k.ball(k.m('#ff5a4d', { night: true, em: '#ff2a1a' }), 0.3, 0, YT + 4, 0, 1, 1, 1, 0);
  // bosquecillo de secuoyas (este) con fuente y bancos
  k.box(C.grassD, 11, 0.1, 50, 23, 0.12, 0); [[21, -20, 24], [25, -13, 28], [21.5, -5, 22], [25.5, 3, 27], [21, 11, 25], [25, 19, 23], [22, 24.5, 20]].forEach(p => redwood(k, p[0], p[1], p[2], 0.12));
  k.cyl(C.concrete, 3.2, 3.4, 0.6, -22, 0.12, 18, 12); k.cyl(C.water, 2.8, 2.8, 0.1, -22, 0.66, 18, 12); k.cyl(C.concrete, 0.4, 0.6, 1.4, -22, 0.6, 18, 6); k.ball(C.water, 0.7, -22, 2.3, 18, 1, 0.6, 1, 0);
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.6; k.ball('#3fa66a', 0.32, -22 + Math.sin(a) * 2, 0.95, 18 + Math.cos(a) * 2, 1, 0.8, 1.2, 0) }                 // ranas de la fuente
  [[-22, 9, 0], [-22, 26.5, PI], [18, -24, PI / 2 * 3], [-24, -8, PI / 2]].forEach(b => k.bench(b[0], b[1], b[2], 0.12));
  [[-18, 22], [-18, -22], [16, 22], [16, -22]].forEach(p => farola(k, p[0], p[1], 0.12));
  [[-24, -18], [-24, -24], [-18, -26]].forEach(p => { k.box(C.concrete, 2.4, 0.8, 2.4, p[0], 0.12, p[1]); k.ball(C.leaf, 1.3, p[0], 1.6, p[1], 1, 0.9, 1, 0) });
  return k.done();
}

// =====================================================================
// 6. TORRE DE LA COLINA — torre cilíndrica estriada con mirador de arcos sobre una colina arbolada
// =====================================================================
function buildTorre(T) {
  const k = new Kit(T), HY = 12;
  k.box(C.pave, 58, 0.12, 58, 0, 0, 0);
  // colina en tres escalones facetados
  k.cyl(C.grassD, 23.5, 28, 4.2, 0, 0.1, 0, 10, 0.2); k.cyl(C.grass, 17, 23, 4.3, 0, 4.2, 0, 10, 0.5); k.cyl(C.grassD, 12.5, 16.6, 3.6, 0, 8.4, 0, 10, 0.8); k.cyl(C.pave, 12, 12.3, 0.2, 0, HY - 0.1, 0, 10, 0.8);
  // farallón rocoso (lado este)
  [[19, 4.2, -6, 3.6], [21, 3.6, 2, 3.2], [17.5, 6.5, 3, 3.0], [22.5, 3, 9, 2.6], [15, 9, -3, 2.4]].forEach(r => k.ball(C.rock, r[3], r[0], r[1], r[2], 1, 1.1, 1.2, 0));
  // escalera de madera que sube la ladera sur, con descansillos y pasamanos
  const prof = y => (y < 4.3 ? 28 - (y - 0.1) / 4.2 * 4.5 : y < 8.5 ? 23 - (y - 4.2) / 4.3 * 6 : 16.6 - (y - 8.4) / 3.6 * 4.1) * 0.975, th = 0.16, sn = Math.sin(th), cs = Math.cos(th);
  let prev = null;
  for (let y = 0.75, i = 0; y < HY; y += 0.42, i++) {
    const r = prof(y), x = sn * r, z = cs * r;
    k.box(C.woodL, 2.6, 0.5, 0.75, x, y - 0.1, z, th); k.box(C.woodD, 2.8, 0.3, 0.3, x, y - 0.5, z, th);
    if (i % 4 === 0) { [-1, 1].forEach(q => k.box(C.woodD, 0.14, 1.3, 0.14, x + q * cs * 1.3, y + 0.3, z - q * sn * 1.3)); if (prev) [-1, 1].forEach(q => k.beam(C.woodD, [prev[0] + q * cs * 1.3, prev[1] + 1.55, prev[2] - q * sn * 1.3], [x + q * cs * 1.3, y + 1.55, z - q * sn * 1.3], 0.12)); prev = [x, y, z] }
  }
  k.box(C.woodL, 4, 0.3, 3, sn * 29, 0.12, cs * 28.2, th);
  // arbolado de la ladera y loros
  [[-20, 2.2, 14, 9], [-23, 0.5, 4, 10], [-17, 4.4, -12, 9], [14, 4.4, 15, 8], [-12, 8.4, 9, 7], [10, 8.4, -11, 8], [-8, 4.4, -19, 10], [20, 0.5, -17, 9], [12, 0.3, 24, 8]].forEach(p => cypress(k, p[0], p[2], p[3], p[1]));
  [[-14, 5.2, 16, 1.0], [-19, 4.3, -3, 1.1], [16, 4.4, -13, 1.0], [-10, 8.5, -8, 0.8], [9, 8.5, 10.5, 0.8], [0, 4.3, -21, 1.1]].forEach(p => k.tree(p[0], p[2], p[3], p[1]));
  [[9.6, 13.6, 11.4], [8.2, 14.6, 10], [10.2, 15.2, 10.2], [-13.2, 12.4, 16.6], [-15, 13.2, 15.2]].forEach(p => { k.ball('#37b24d', 0.26, p[0], p[1], p[2], 1, 1.2, 1, 0); k.ball(C.red, 0.16, p[0], p[1] + 0.34, p[2] + 0.1, 1, 1, 1, 0) });
  // base con pórtico
  k.box(C.cream, 12.5, 3.6, 12.5, 0, HY, 0); k.box(C.cream2, 13, 0.4, 13, 0, HY + 3.6, 0); k.box(C.cream, 9, 1.2, 9, 0, HY + 4, 0);
  for (let f = 0; f < 4; f++) { const ry = f * PI / 2, c = Math.cos(ry), s = Math.sin(ry); [-4, 0, 4].forEach(u => k.arch(u === 0 && f === 0 ? '#3a2e2e' : C.glassD, u === 0 ? 2.2 : 1.6, u === 0 ? 3.0 : 2.4, c * u + s * 6.27, HY + (u === 0 ? 0 : 0.6), -s * u + c * 6.27, ry, false, 0.2, 5)) }
  // fuste estriado
  const SY = HY + 5.2, SH = 27.5, RB = 4.2, RT = 3.75;
  k.cyl(C.cream, RT, RB, SH, 0, SY, 0, 20);
  for (let i = 0; i < 20; i++) { const a = (i + 0.5) * PI / 10; k.beam(C.cream2, [Math.sin(a) * (RB + 0.02), SY, Math.cos(a) * (RB + 0.02)], [Math.sin(a) * (RT + 0.02), SY + SH, Math.cos(a) * (RT + 0.02)], 0.46, 0.46) }
  for (let j = 0; j < 4; j++) for (let f = 0; f < 4; f++) { const a = f * PI / 2 + PI / 20, r = RB - (RB - RT) * (4 + j * 6) / SH - 0.12; k.box(C.glassD, 0.5, 1.6, 0.4, Math.sin(a) * r, SY + 4 + j * 6, Math.cos(a) * r, a) }
  // mirador: arquería grande y corona de arcos menores
  const glow = k.m('#3a3329', { night: true, em: '#ffcf7a' }), AY = SY + SH;
  k.cyl(C.cream2, RT + 0.3, RT + 0.3, 0.6, 0, AY, 0, 20); k.cyl(glow, RT - 0.75, RT - 0.75, 5.4, 0, AY + 0.6, 0, 12);
  for (let i = 0; i < 12; i++) { const a = i * PI / 6; k.box(C.cream, 0.95, 5.4, 0.9, Math.sin(a) * (RT - 0.4), AY + 0.6, Math.cos(a) * (RT - 0.4), a); k.box(C.cream, 2.0, 1.0, 0.9, Math.sin(a + PI / 12) * (RT - 0.42), AY + 5.0, Math.cos(a + PI / 12) * (RT - 0.42), a + PI / 12) }
  k.cyl(C.cream2, RT + 0.15, RT + 0.15, 0.7, 0, AY + 6, 0, 20);
  k.cyl(glow, RT - 1.1, RT - 1.1, 2.8, 0, AY + 6.7, 0, 12);
  for (let i = 0; i < 12; i++) { const a = (i + 0.5) * PI / 6; k.box(C.cream, 0.8, 2.8, 0.7, Math.sin(a) * (RT - 0.75), AY + 6.7, Math.cos(a) * (RT - 0.75), a) }
  k.cyl(C.cream2, RT - 0.2, RT - 0.2, 0.8, 0, AY + 9.5, 0, 20); k.cyl(C.cream, RT - 0.5, RT - 0.5, 0.5, 0, AY + 10.3, 0, 20);
  // explanada: farolas, bancos, mástil y prismáticos
  [[-9.5, -6], [9.5, -6], [-8, 8.5], [8, 8.5]].forEach(p => farola(k, p[0], p[1], HY));
  k.bench(-8.6, 2, PI / 2, HY); k.bench(8.6, 2, -PI / 2, HY);
  k.prideFlag(7.5, 9.6, HY, 9, 0);
  [[-3.5, 10.6], [5, 10.4]].forEach(p => { k.cyl(C.steel, 0.1, 0.16, 1.3, p[0], HY, p[1], 5); k.box(C.steel, 0.5, 0.4, 0.8, p[0], HY + 1.3, p[1]) });
  // pie de colina: seto y palmeras de la calle
  [[-25, 25], [25, 25], [25, -25], [-25, -25]].forEach(p => palm(k, p[0], p[1], 9, 0.12));
  return k.done();
}

// =====================================================================
// 7. GLORIETA DEL TRANVÍA DE CABLE — plataforma giratoria de madera con tranvía clásico
// =====================================================================
function tranvia(T, body = C.maroon) {
  const k = new Kit(T), cr = C.cream, brass = C.gold;
  // bastidor, bogies y ruedas
  k.box(C.dark, 2.0, 0.4, 8.2, 0, 0.45, 0); [-2.6, 2.6].forEach(z => { k.box('#1b1e25', 2.2, 0.5, 2.0, 0, 0.2, z); [-1, 1].forEach(q => [-0.6, 0.6].forEach(dz => k.disc(C.steel, 0.36, 0.14, q * 1.0, 0.36, z + dz, PI / 2, 10))) });
  k.box(body, 2.5, 0.28, 8.8, 0, 0.85, 0); k.box(brass, 2.56, 0.06, 8.84, 0, 0.95, 0);
  [-1, 1].forEach(q => k.box(C.woodD, 0.4, 0.08, 4.0, q * 1.42, 0.55, 2.0));                                                   // estribos
  // cabina cerrada (popa)
  k.box(body, 2.5, 1.05, 3.8, 0, 1.13, -2.3); k.box(cr, 2.54, 0.2, 3.84, 0, 1.75, -2.3); k.box(brass, 2.56, 0.05, 3.86, 0, 1.72, -2.3);
  k.box(C.glassD, 2.3, 0.95, 3.6, 0, 2.18, -2.3); k.box(cr, 2.5, 0.3, 3.8, 0, 3.0, -2.3);
  [-4.2, -3.25, -2.3, -1.35, -0.4].forEach(z => [-1, 1].forEach(q => k.box(cr, 0.14, 1.1, 0.18, q * 1.2, 2.0, z)));
  [-1, 1].forEach(q => { k.box(cr, 0.16, 1.1, 0.16, q * 0.45, 2.0, -0.4); k.box(cr, 0.16, 1.1, 0.16, q * 0.45, 2.0, -4.2) });
  // sección abierta (proa): bancos hacia fuera y postes de latón
  k.box(C.woodL, 0.36, 1.0, 3.6, 0, 1.13, 1.7); [-1, 1].forEach(q => { k.box(C.woodL, 0.6, 0.1, 3.6, q * 0.5, 1.55, 1.7); k.box(body, 0.12, 0.5, 3.6, q * 0.82, 1.13, 1.7) });
  [-0.1, 1.1, 2.3, 3.5].forEach(z => [-1, 1].forEach(q => k.cyl(brass, 0.05, 0.05, 2.0, q * 1.18, 1.13, z, 5)));
  [-1, 1].forEach(q => k.box(cr, 0.12, 0.25, 3.8, q * 1.18, 3.0, 1.7));
  // testeros, faros y campana
  const head = k.m('#fff6d8', { night: true, em: '#ffe08a' });
  [[4.3, 1], [-4.35, -1]].forEach(([z, q]) => { k.box(body, 2.5, 1.1, 0.14, 0, 1.13, z); k.box(cr, 2.3, 0.3, 0.16, 0, 1.7, z + q * 0.01); k.box(cr, 1.0, 0.4, 0.18, 0, 1.25, z + q * 0.02); k.disc(head, 0.2, 0.2, 0, 2.05, z + q * 0.1, 0, 8); k.box(C.dark, 2.3, 0.3, 0.5, 0, 0.35, z + q * 0.3) });
  [-1, 1].forEach(q => k.cyl(brass, 0.05, 0.05, 2.0, q * 1.18, 1.13, 4.25, 5)); k.box(C.dark, 0.1, 1.5, 0.1, 0.25, 1.13, 3.8, 0, 0.2); k.box(C.dark, 0.1, 1.3, 0.1, -0.25, 1.13, 3.8, 0, -0.15);  // palancas
  // techo con linterna
  k.box(cr, 2.8, 0.16, 9.2, 0, 3.25, 0); k.box(body, 2.84, 0.1, 9.24, 0, 3.2, 0); k.box(cr, 1.5, 0.42, 7.8, 0, 3.41, 0); k.box(C.glassD, 1.54, 0.2, 7.2, 0, 3.52, 0); k.box(cr, 1.8, 0.12, 8.2, 0, 3.83, 0);
  [-1, 1].forEach(q => k.box(C.navy, 0.08, 0.4, 3.2, q * 1.42, 3.36, 1.7)); k.ball(brass, 0.2, 0, 4.1, 3.6, 1, 0.9, 1, 0); k.cyl(C.dark, 0.03, 0.03, 0.2, 0, 3.95, 3.6, 4);
  return k.done();
}
function buildTranvia(T) {
  const k = new Kit(T);
  k.box(C.pave, 58, 0.12, 58, 0, 0, 0);
  for (let i = -3; i <= 3; i++) k.box(C.pave2, 56, 0.02, 0.3, 0, 0.12, i * 8);
  // lecho de adoquín y raíles hacia el norte
  k.box('#8c8a86', 4.6, 0.04, 24, 0, 0.12, -17.5); [-0.75, 0.75].forEach(x => k.box(C.steel, 0.12, 0.06, 23.5, x, 0.16, -17.5)); k.box('#2a2e37', 0.1, 0.05, 23.5, 0, 0.16, -17.5);
  // plataforma giratoria
  k.cyl(C.steel, 6.3, 6.3, 0.1, 0, 0.12, 0, 28); k.cyl(C.woodL, 6.0, 6.0, 0.16, 0, 0.12, 0, 28);
  const ang = 0.4;
  for (let i = -5; i <= 5; i++) { const o = i * 1.05, L = 2 * Math.sqrt(35 - o * o) - 0.2; k.box(C.wood, L, 0.03, 0.08, Math.sin(ang) * o, 0.28, Math.cos(ang) * o, ang) }
  [-0.75, 0.75].forEach(o => k.box(C.steel, 0.12, 0.08, 11.8, Math.cos(ang) * o, 0.28, -Math.sin(ang) * o, ang)); k.cyl(C.steel, 0.5, 0.5, 0.06, 0, 0.28, 0, 8);
  // cola de espera con postes y cuerda
  for (let i = 0; i < 7; i++) { const x = -22 + i * 2.6, z = 9; k.cyl(C.gold, 0.07, 0.1, 1.0, x, 0.12, z, 5); k.ball(C.gold, 0.12, x, 1.18, z, 1, 1, 1, 0); if (i < 6) k.box(C.maroon, 2.6, 0.07, 0.07, x + 1.3, 0.95, z) }
  for (let i = 0; i < 7; i++) { const x = -22 + i * 2.6, z = 12.4; k.cyl(C.gold, 0.07, 0.1, 1.0, x, 0.12, z, 5); k.ball(C.gold, 0.12, x, 1.18, z, 1, 1, 1, 0); if (i < 6) k.box(C.maroon, 2.6, 0.07, 0.07, x + 1.3, 0.95, z) }
  // taquilla octogonal
  const KX = -20, KZ = 19;
  k.cyl(C.green, 2.1, 2.1, 1.2, KX, 0.12, KZ, 8, PI / 8); k.cyl(C.cream, 2.0, 2.0, 1.4, KX, 1.32, KZ, 8, PI / 8); k.cyl(C.glassD, 2.03, 2.03, 0.9, KX, 1.5, KZ, 8, PI / 8);
  for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8; k.box(C.green, 0.2, 1.4, 0.2, KX + Math.sin(a) * 2.05, 1.32, KZ + Math.cos(a) * 2.05, a) }
  k.cyl(C.green, 2.5, 2.5, 0.25, KX, 2.72, KZ, 8, PI / 8); k.cone(C.green, 2.4, 1.6, KX, 2.97, KZ, 8, PI / 8); k.ball(C.gold, 0.25, KX, 4.7, KZ, 1, 1, 1, 0);
  // reloj de calle
  k.cyl(C.green, 0.3, 0.45, 0.8, 19, 0.12, 12, 6); k.cyl(C.green, 0.14, 0.18, 3.8, 19, 0.9, 12, 6); k.box(C.green, 1.5, 1.5, 1.5, 19, 4.7, 12); k.cone(C.green, 1.1, 0.7, 19, 6.2, 12, 4, PI / 4);
  const cf = k.m('#fbf6e6', { night: true, em: '#fff2c8' });
  [0, PI / 2, PI, -PI / 2].forEach(a => { k.disc(cf, 0.6, 0.1, 19 + Math.sin(a) * 0.76, 5.45, 12 + Math.cos(a) * 0.76, a, 12); k.box(C.dark, 0.06, 0.42, 0.04, 19 + Math.sin(a) * 0.83, 5.45, 12 + Math.cos(a) * 0.83, a); k.box(C.dark, 0.3, 0.06, 0.04, 19 + Math.sin(a) * 0.83 + Math.cos(a) * 0.14, 5.42, 12 + Math.cos(a) * 0.83 - Math.sin(a) * 0.14, a) });
  // puesto de flores con toldo a rayas
  const FX = 20, FZ = 21.5;
  k.box(C.green, 5, 1.0, 2.4, FX, 0.12, FZ); k.box(C.woodL, 5.2, 0.1, 2.6, FX, 1.12, FZ);
  [-2.4, 2.4].forEach(dx => [-1.1, 1.1].forEach(dz => k.cyl(C.green, 0.07, 0.07, 3.0, FX + dx, 0.12, FZ + dz, 4)));
  for (let i = 0; i < 8; i++) k.box(i % 2 ? C.white : '#e0559a', 0.7, 0.1, 3.4, FX - 2.45 + i * 0.7, 3.2, FZ, 0, 0, 0);
  for (let i = 0; i < 12; i++) { const fx = FX - 2.2 + (i % 6) * 0.88, fz = FZ - 0.5 + Math.floor(i / 6) * 1.0; k.cyl(C.steel, 0.24, 0.18, 0.4, fx, 1.22, fz, 6); k.ball(['#e40303', '#ff8c00', '#ffed00', '#f3a6c8', '#b388eb', '#ffffff'][(i * 5) % 6], 0.34, fx, 1.85, fz, 1, 0.85, 1, 0); k.cyl(C.leaf, 0.2, 0.12, 0.3, fx, 1.5, fz, 5) }
  for (let i = 0; i < 4; i++) { k.cyl(C.steel, 0.3, 0.22, 0.5, FX - 2.4 + i * 1.6, 0.12, FZ + 2.0, 6); k.ball(['#ffed00', '#e40303', '#f3a6c8', '#ff8c00'][i], 0.42, FX - 2.4 + i * 1.6, 0.9, FZ + 2.0, 1, 0.85, 1, 0) }
  k.cyl('#8c8a86', 8.4, 8.4, 0.04, 0, 0.12, 0, 28);
  [[-9.5, -6.5], [9.5, -6.5], [9.5, 7.5], [-4, 10.5]].forEach((p, i) => { k.cyl(C.concrete, 1.5, 1.3, 0.8, p[0], 0.12, p[1], 8); k.ball(C.leaf, 1.1, p[0], 1.2, p[1], 1, 0.6, 1, 0); for (let j = 0; j < 5; j++) k.ball(RAINBOW[(i + j) % 6], 0.4, p[0] + Math.sin(j * 1.26) * 0.8, 1.5, p[1] + Math.cos(j * 1.26) * 0.8, 1, 0.8, 1, 0) });
  // marquesina de espera (oeste)
  [-3, 3].forEach(dz => [-1, 1].forEach(q => k.cyl(C.green, 0.09, 0.09, 3, -19 + q * 1.2, 0.12, -14 + dz, 5)));
  k.box(C.green, 3.4, 0.16, 7.6, -19, 3.12, -14); k.box(C.cream, 3.0, 0.1, 7.2, -19, 3.28, -14); k.box(k.m(C.glass, { op: 0.5 }), 0.08, 2.2, 6, -20.2, 0.6, -14); k.box(C.woodL, 0.7, 0.1, 5.4, -19.6, 0.6, -14); k.box(C.green, 0.5, 0.48, 0.2, -19.6, 0.12, -16); k.box(C.green, 0.5, 0.48, 0.2, -19.6, 0.12, -12);
  // señal, bancos, farolas y palmeras
  k.cyl(C.dark, 0.07, 0.07, 3.2, -8.5, 0.12, 6.5, 5); k.box(C.maroon, 1.6, 0.9, 0.08, -8.5, 2.6, 6.5, 0.4); k.box(C.cream, 1.3, 0.2, 0.1, -8.5, 3.05, 6.5, 0.4); k.box(C.cream, 1.0, 0.14, 0.1, -8.5, 2.78, 6.5, 0.4);
  [[14, -12, -PI / 2], [14, -19, -PI / 2], [6, 25, PI], [-8, 25, PI]].forEach(b => k.bench(b[0], b[1], b[2], 0.12));
  [[-10, -24], [10, -24], [-10, 14], [10, 6], [-25, 2], [25, 2]].forEach((p, i) => farola(k, p[0], p[1], 0.12, i > 3, 0));
  [[-25, -22, 11], [25, -22, 10], [-25, 25, 10], [25, 25, 11], [-24, -8, 9], [24, -8, 10]].forEach(p => palm(k, p[0], p[1], p[2], 0.12));
  const g = k.done();
  // tranvía girando sobre la plataforma y otro esperando en la vía
  const c1 = tranvia(T, C.maroon); c1.position.set(0, 0.3, 0); c1.rotation.y = ang; g.add(c1);
  const c2 = tranvia(T, '#2f6b4f'); c2.position.set(0, 0.18, -21.5); g.add(c2);
  return g;
}

// =====================================================================
// 8. MUELLE DE LOS LEONES MARINOS — muelle de madera, pantalanes flotantes con leones marinos, tiovivo
// =====================================================================
function seaLion(k, x, y, z, ry, s, pose, col) {
  const T = k.T, ico1 = geo('ico1', () => new T.IcosahedronGeometry(1, 1)), ico0 = geo('ico0', () => new T.IcosahedronGeometry(1, 0));
  const fx = Math.sin(ry), fz = Math.cos(ry), lx = Math.cos(ry), lz = -Math.sin(ry), at = (f, l) => [x + fx * f * s + lx * l * s, z + fz * f * s + lz * l * s];
  if (pose) {                                     // erguido, «ladrando»
    k.put(col, ico1, x, y + 0.42 * s, z, -0.28, ry, 0, 0.5 * s, 0.42 * s, 1.15 * s);
    let p = at(0.75, 0); k.put(col, ico0, p[0], y + 0.85 * s, p[1], -0.9, ry, 0, 0.36 * s, 0.36 * s, 0.7 * s);
    p = at(1.05, 0); k.put(col, ico0, p[0], y + 1.45 * s, p[1], 0, ry, 0, 0.27 * s, 0.27 * s, 0.3 * s);
    p = at(1.33, 0); k.put(C.lion3, ico0, p[0], y + 1.5 * s, p[1], -0.3, ry, 0, 0.13 * s, 0.12 * s, 0.2 * s);
    [-1, 1].forEach(q => { p = at(0.55, q * 0.55); k.box(C.lion3, 0.5 * s, 0.08 * s, 0.34 * s, p[0], y + 0.02, p[1], ry + q * 0.5) });
  } else {                                        // tumbado al sol
    k.put(col, ico1, x, y + 0.36 * s, z, 0, ry, 0, 0.52 * s, 0.38 * s, 1.2 * s);
    let p = at(1.05, 0); k.put(col, ico0, p[0], y + 0.34 * s, p[1], 0.15, ry, 0, 0.27 * s, 0.25 * s, 0.36 * s);
    p = at(1.38, 0); k.put(C.lion3, ico0, p[0], y + 0.28 * s, p[1], 0, ry, 0, 0.12 * s, 0.1 * s, 0.16 * s);
    [-1, 1].forEach(q => { p = at(0.4, q * 0.6); k.box(C.lion3, 0.55 * s, 0.07 * s, 0.3 * s, p[0], y + 0.02, p[1], ry + q * 0.3) });
  }
  [-1, 1].forEach(q => { const p = at(-1.2, q * 0.22); k.box(C.lion3, 0.26 * s, 0.07 * s, 0.6 * s, p[0], y + 0.03, p[1], ry + q * 0.35) });
}
function gull(k, x, y, z, ry = 0) { k.ball(C.white, 0.22, x, y + 0.24, z, 0.8, 0.8, 1.3, 0); k.ball(C.white, 0.12, x + Math.sin(ry) * 0.24, y + 0.46, z + Math.cos(ry) * 0.24, 1, 1, 1, 0); k.box('#ffb020', 0.05, 0.05, 0.16, x + Math.sin(ry) * 0.4, y + 0.42, z + Math.cos(ry) * 0.4, ry); k.box(C.steel, 0.3, 0.06, 0.3, x - Math.sin(ry) * 0.12, y + 0.3, z - Math.cos(ry) * 0.12, ry) }
function caseta(k, x, z, w, d, h, col, roofc, face) {
  // caseta de tablas de dos plantas; face = ±1: fachada con balcón hacia ±X
  k.box(col, w, h, d, x, 0.3, z); k.gable(roofc, w + 0.8, 2.6, d + 0.8, x, h + 0.3, z); k.box(C.white, w + 0.2, 0.25, d + 0.2, x, h + 0.1, z);
  for (let i = 1; i < 6; i++) k.box(C.white, 0.06, 0.05, d + 0.04, x + face * (w / 2 + 0.01), 0.3 + i * h / 6, z);
  const fxp = x + face * (w / 2 + 0.03), n = Math.floor(d / 3.2);
  for (let i = 0; i < n; i++) {
    const wz = z - d / 2 + (i + 0.5) * d / n;
    k.box(C.white, 0.1, 2.0, 1.8, fxp, h * 0.56, wz); k.box(C.glassD, 0.14, 1.7, 1.4, fxp, h * 0.56 + 0.15, wz);
    if (i % 2) { k.box(C.white, 0.1, 2.6, 1.6, fxp, 0.3, wz); k.box(C.woodD, 0.14, 2.4, 1.2, fxp, 0.3, wz) } else { k.box(C.white, 0.1, 2.0, 2.2, fxp, 0.9, wz); k.box(k.m('#ffe6b0', { night: true, em: '#ffd890' }), 0.14, 1.7, 1.9, fxp, 1.05, wz) }
  }
  k.box(C.woodL, 1.3, 0.14, d, x + face * (w / 2 + 0.65), h * 0.5, z); k.box(C.white, 0.08, 0.08, d, x + face * (w / 2 + 1.25), h * 0.5 + 1.0, z);
  for (let i = 0; i <= n * 2; i++) k.box(C.white, 0.08, 1.0, 0.08, x + face * (w / 2 + 1.25), h * 0.5, z - d / 2 + i * d / (n * 2));
  for (let i = 0; i <= n; i++) k.box(C.woodD, 0.16, h * 0.5, 0.16, x + face * (w / 2 + 1.2), 0.3, z - d / 2 + 0.1 + i * (d - 0.2) / n);
}
function buildMuelle(T) {
  const k = new Kit(T);
  // agua de la dársena y tarima de madera en U
  k.box(C.water, 38, 0.1, 40, 0, 0, -9.5); for (let i = 0; i < 6; i++) k.box(C.waterD, 6 + (i % 3) * 3, 0.03, 0.4, -12 + i * 4.6, 0.1, -27 + ((i * 5) % 7) * 5);
  [[-23.5, 0, 11, 58], [23.5, 0, 11, 58], [0, 19.5, 36, 19]].forEach(a => k.box(C.woodL, a[2], 0.3, a[3], a[0], 0, a[1]));
  for (let z = -28; z <= 28; z += 2) { k.box(C.wood, 11, 0.02, 0.1, -23.5, 0.3, z); k.box(C.wood, 11, 0.02, 0.1, 23.5, 0.3, z); if (z > 10) k.box(C.wood, 36, 0.02, 0.1, 0, 0.3, z) }
  // barandillas y pilotes con gaviotas
  [[-18, -9.5, 0.14, 39], [18, -9.5, 0.14, 39]].forEach(a => { k.box(C.woodD, a[2], 0.12, a[3], a[0], 1.25, a[1]); k.box(C.woodD, a[2], 0.1, a[3], a[0], 0.8, a[1]) });
  k.box(C.woodD, 36, 0.12, 0.14, 0, 1.25, 10); k.box(C.woodD, 36, 0.1, 0.14, 0, 0.8, 10);
  for (let z = -29; z <= 10; z += 3) [-18, 18].forEach(x => k.box(C.woodD, 0.18, 1.1, 0.18, x, 0.3, z)); for (let x = -15; x <= 15; x += 3) k.box(C.woodD, 0.18, 1.1, 0.18, x, 0.3, 10);
  [[-18.6, -29, 0], [18.6, -29, 2], [-18.6, -16, 1], [18.6, -3, 4], [-6, 9.4, 3], [8, 9.4, 5], [-17, -24, 1], [16.4, -20, 2]].forEach((p, i) => { k.cyl(C.woodD, 0.32, 0.36, 2.6 + (i % 3) * 0.4, p[0], 0, p[1], 7); k.cyl(C.concrete, 0.34, 0.34, 0.1, p[0], 2.6 + (i % 3) * 0.4, p[1], 7); if (i % 2 === 0) gull(k, p[0], 2.7 + (i % 3) * 0.4, p[1], p[2]) });
  // pantalanes flotantes con leones marinos
  const cols = [C.lion, C.lion2, C.lion3, '#7a573c'];
  let n = 0;
  [[-12, -23], [-2, -24], [8.5, -22.5], [-11.5, -13.5], [-1.5, -14], [8.5, -12.5], [-12, -3.5], [-2, -4], [8.5, -3]].forEach((f, i) => {
    k.box('#9a958a', 7.6, 0.45, 5.2, f[0], 0.05, f[1]); k.box(C.woodL, 7.2, 0.1, 4.8, f[0], 0.5, f[1]); for (let j = -1; j <= 1; j++) k.box(C.wood, 7.2, 0.02, 0.08, f[0], 0.6, f[1] + j * 1.4);
    const cnt = 2 + (i % 3 === 1 ? 2 : i % 2);
    for (let j = 0; j < cnt; j++) { const ry = (n * 2.39) % (PI * 2), s = 0.95 + ((n * 7) % 5) * 0.11; seaLion(k, f[0] - 2.4 + j * (4.8 / Math.max(cnt - 1, 1)) + (cnt === 1 ? 2.4 : 0), 0.6, f[1] + ((n % 3) - 1) * 1.1, ry, s, n % 3 === 0, cols[n % 4]); n++ }
  });
  [[-5.5, -18.5, 1], [5.6, -9, 2.5], [-5, -8.5, 4]].forEach(p => { k.ball(C.lion3, 0.3, p[0], 0.32, p[1], 1, 0.8, 1, 0); k.cyl(C.waterD, 0.9, 0.9, 0.03, p[0], 0.1, p[1], 10) }); // cabezas asomando
  // casetas de tablas con balcones y banderines
  caseta(k, -25.4, -17, 6.4, 20, 7.2, '#7f9db5', C.slate, 1); caseta(k, -25.4, 3.5, 6.4, 13, 6.2, '#d9a441', '#7a3b2e', 1);
  caseta(k, 25.4, -14, 6.4, 26, 7.0, '#b9583f', C.slate, -1);
  const pen = ['#e40303', '#ff8c00', '#ffed00', '#008026', '#24408e', '#732982', '#f3a6c8', '#ffffff'];
  [[-25.4, -17, 10.6], [-25.4, 3.5, 9.6], [25.4, -22, 10.4], [25.4, -6, 10.4]].forEach((p, i) => { k.cyl(C.white, 0.05, 0.07, 3.2, p[0], p[2] - 0.6, p[1], 4); k.box(pen[(i * 3) % 8], 1.5, 0.8, 0.05, p[0] + 0.8, p[2] + 1.7, p[1]) });
  // guirnalda de banderines sobre la dársena
  for (let i = 0; i <= 20; i++) { const t = i / 20, x = -17.5 + t * 35, y = 5.6 - Math.sin(t * PI) * 1.8; if (i < 20) k.beam(C.dark, [x, y, 9.6], [x + 1.75, 5.6 - Math.sin((t + 0.05) * PI) * 1.8, 9.6], 0.04); k.put(pen[i % 8], geo('pennant', () => new T.ConeGeometry(0.32, 0.7, 3).rotateX(PI).translate(0, -0.35, 0)), x, y, 9.6, 0, 0, 0, 1, 1, 0.15) }
  [-17.8, 17.8].forEach(x => k.cyl(C.woodD, 0.14, 0.18, 5.4, x, 0.3, 9.6, 6));
  // arco de entrada (sur) con mástiles y banderas
  [-9, 9].forEach(x => { k.box(C.woodD, 1.1, 7.2, 1.1, x, 0.3, 27.5); k.box(C.white, 1.3, 0.3, 1.3, x, 7.5, 27.5); k.cyl(C.white, 0.06, 0.08, 4, x, 7.8, 27.5, 4); k.box(x < 0 ? '#e40303' : '#24408e', 1.8, 1.0, 0.05, x + 0.95, 10.7, 27.5) });
  k.box('#27506e', 19, 2.0, 0.5, 0, 5.6, 27.5); k.box(C.white, 19.4, 0.25, 0.7, 0, 7.6, 27.5); k.box(C.white, 19.4, 0.2, 0.7, 0, 5.45, 27.5);
  for (let i = 0; i < 7; i++) k.ball(i === 3 ? '#ffd23f' : C.white, i === 3 ? 0.62 : 0.3, -6.6 + i * 2.2, 6.6, 27.8, 1, 1, 0.3, 0);
  k.prideFlag(0, 27.5, 7.8, 4.5, 0);
  // puesto del cangrejo (suroeste)
  const KX = -11, KZ = 19;
  k.box(C.red, 5.4, 1.1, 3.4, KX, 0.3, KZ); k.box(C.white, 5.6, 0.12, 3.6, KX, 1.4, KZ); [-2.5, 2.5].forEach(dx => [-1.5, 1.5].forEach(dz => k.box(C.white, 0.14, 2.3, 0.14, KX + dx, 1.4, KZ + dz)));
  for (let i = 0; i < 8; i++) k.box(i % 2 ? C.white : C.red, 0.75, 0.12, 4.4, KX - 2.63 + i * 0.75, 3.7, KZ);
  k.ball('#e8402a', 1.0, KX, 4.7, KZ, 1.3, 0.6, 1, 1); [-1, 1].forEach(q => { for (let j = 0; j < 3; j++) k.beam('#e8402a', [KX + q * 1.0, 4.6, KZ - 0.5 + j * 0.5], [KX + q * 2.1, 4.0, KZ - 0.8 + j * 0.8], 0.16); k.beam('#e8402a', [KX + q * 0.9, 4.8, KZ + 0.7], [KX + q * 1.7, 5.4, KZ + 1.5], 0.22); k.ball('#e8402a', 0.42, KX + q * 1.8, 5.6, KZ + 1.7, 1, 0.7, 1.3, 0); k.ball(C.dark, 0.1, KX + q * 0.35, 5.3, KZ + 0.8, 1, 1, 1, 0); k.cyl('#e8402a', 0.04, 0.04, 0.35, KX + q * 0.35, 4.95, KZ + 0.8, 4) });
  // tiovivo de dos alturas (sureste)
  const TXc = 11, TZc = 19.5, lights = k.m('#ffe9a0', { night: true, em: '#ffd24a' });
  k.cyl(C.maroon, 4.6, 4.8, 0.4, TXc, 0.3, TZc, 16); k.cyl(C.gold, 4.4, 4.4, 0.08, TXc, 0.7, TZc, 16); k.cyl(C.cream, 0.7, 0.8, 4.2, TXc, 0.7, TZc, 8); k.cyl(C.gold, 0.85, 0.85, 0.3, TXc, 2.6, TZc, 8);
  for (let i = 0; i < 10; i++) {
    const a = i * PI / 5, r = i % 2 ? 3.6 : 2.5, hx = TXc + Math.sin(a) * r, hz = TZc + Math.cos(a) * r, hy = 1.5 + (i % 3) * 0.3, hc = [C.white, '#f3a6c8', '#86b6d2', '#ffd23f', '#b388eb'][i % 5];
    k.cyl(C.gold, 0.05, 0.05, 4.1, hx, 0.75, hz, 4); k.box(hc, 0.36, 0.5, 1.1, hx, hy, hz, a + PI / 2); k.box(hc, 0.26, 0.6, 0.3, hx + Math.cos(a) * 0.5, hy + 0.4, hz - Math.sin(a) * 0.5, a + PI / 2, 0.4); k.box(C.maroon, 0.4, 0.12, 0.4, hx, hy + 0.5, hz, a + PI / 2);
    [-0.35, 0.35].forEach(o => k.box(hc, 0.12, 0.6, 0.12, hx + Math.cos(a) * o, hy - 0.55, hz - Math.sin(a) * o));
  }
  k.cyl(C.cream, 4.9, 4.9, 0.7, TXc, 4.85, TZc, 16); for (let i = 0; i < 16; i++) { const a = (i + 0.5) * PI / 8; k.ball(lights, 0.18, TXc + Math.sin(a) * 4.95, 5.2, TZc + Math.cos(a) * 4.95, 1, 1, 1, 0) }
  stripedCone(k, C.red, C.cream, 5.2, 2.6, TXc, 5.55, TZc, 16); k.cyl(C.gold, 0.3, 0.5, 0.5, TXc, 8.0, TZc, 6); k.ball(C.gold, 0.4, TXc, 8.9, TZc, 1, 1, 1, 0);
  // barca amarrada, bancos, farolas, jardineras
  k.frustum('#2f6b8f', 2.0, 6.5, 2.8, 7.5, 1.1, 15.4, 0.1, -17, 0); k.box(C.woodL, 2.6, 0.1, 7.0, 15.4, 1.2, -17); k.box(C.white, 1.8, 1.5, 2.2, 15.4, 1.3, -17.8); k.box(C.glassD, 1.84, 0.6, 1.6, 15.4, 2.0, -17.8); k.cyl(C.woodD, 0.06, 0.06, 4, 15.4, 1.3, -15.5, 4);
  [[-1, 14, 0], [-19.6, 0, PI / 2], [19.6, 4, -PI / 2]].forEach(b => k.bench(b[0], b[1], b[2], 0.3));
  [[-17, 12.5], [17, 12.5], [-20, -27], [20, -27], [-3, 25], [3, 25]].forEach(p => farola(k, p[0], p[1], 0.3));
  [[-24, 25], [24.5, 12], [-24, 14]].forEach(p => { k.cyl(C.wood, 1.0, 0.8, 0.9, p[0], 0.3, p[1], 8); for (let i = 0; i < 4; i++) k.ball([C.pink, '#ffd23f', '#ff7a59', '#b388eb'][i], 0.45, p[0] + Math.sin(i * 1.6) * 0.5, 1.4, p[1] + Math.cos(i * 1.6) * 0.5, 1, 0.8, 1, 0) });
  return k.done();
}

// ---------- paletas de barrio ----------
const PASTEL = ['#f3dc8c', '#a9c6e8', '#eba9a0', '#9fcdb0', '#c9b6e2', '#f4ead6'];

export default {
  id: 'sanfrancisco',
  grid: [13, 13],
  sea: 'north',
  backdrop: 'hills',
  sky: { day: ['#5f9fd8', '#e3ebee'], dusk: ['#58437f', '#ffb98e'], night: ['#080c20', '#27305a'] },
  spawn: [3, 9],
  districts: [
    // Marina y Presidio: casas bajas de estuco claro, cipreses y el gran puente rojo
    { id: 'marina', rect: [0, 0, 4, 2], style: { minH: 8, maxH: 14, palette: ['#f4ead6', '#f0d9b8', '#e9c9b0', '#dfe6d8', '#f6e3c8'], roof: 'flat', density: 0.72, neon: false, trees: 0.7, tree: 'pine', ground: '#a9a59c' } },
    // North Beach y el Muelle: barrio italiano de cafés, colina de la torre y muelles
    { id: 'northbeach', rect: [5, 0, 12, 2], style: { minH: 10, maxH: 18, palette: ['#f1e7d0', '#e6b89a', '#d98f7a', '#e9d6a8', '#c9d8c0', '#f3c9c0'], roof: 'flat', density: 0.85, neon: true, trees: 0.4, tree: 'plane', ground: '#9c9da3' } },
    // Haight y Alamo Square: victorianas pastel con frontón, hippie y arbolado
    { id: 'haight', rect: [0, 3, 7, 6], style: { minH: 10, maxH: 16, palette: PASTEL, roof: 'gable', density: 0.82, neon: false, trees: 0.65, tree: 'gum', ground: '#a7a199' } },
    // Distrito Financiero: torres altas de oficinas alrededor de la pirámide
    { id: 'downtown', rect: [8, 3, 12, 6], style: { minH: 30, maxH: 78, palette: ['#d9dfe6', '#b9c6d3', '#e9e4d8', '#9fb2c4', '#cfc6b4'], roof: 'flat', density: 0.95, neon: true, trees: 0.3, tree: 'plane', ground: '#94969c' } },
    // The Castro: victorianas de colores, bares con neón y pasos arcoíris
    { id: 'castro', rect: [0, 7, 6, 12], pride: true, style: { minH: 9, maxH: 17, palette: ['#eba9a0', '#a9c6e8', '#f3dc8c', '#c9b6e2', '#9fcdb0', '#f6c7dc'], roof: 'gable', density: 0.88, neon: true, trees: 0.55, tree: 'palm', ground: '#a8a09a' } },
    // Mission: barrio latino de murales, colores intensos y palmeras
    { id: 'mission', rect: [7, 7, 12, 12], style: { minH: 9, maxH: 19, palette: ['#e8804f', '#f2c14e', '#4fa3a5', '#d9577a', '#f4ead6', '#7fb069'], roof: 'flat', density: 0.9, neon: true, trees: 0.5, tree: 'palm', ground: '#a39b90' } },
  ],
  landmarks: [
    { id: 'plaza_milk', block: [3, 9], size: [1, 1], solid: [[-9, -5, 5.6, 5.6], [0, -26.3, 35, 2], [19.5, -9, 8.4, 12.2], [17, 12, 2.2, 2.2], [-20, 12.2, 9, 8, 0.8]], build: buildPlaza },
    { id: 'cine_castro', block: [3, 8], size: [1, 1], solid: [[0, -7.5, 27.6, 41], [-21.3, 5, 14.4, 16.4], [21.3, 5, 14.4, 16.4], [0, 15.2, 2.6, 2.6]], build: buildCine },
    { id: 'damas_pintadas', block: [3, 4], size: [1, 1], solid: [[0, -20.5, 53, 16], [0, -11, 53, 3.4, 3.4], [0, 21, 7.4, 7.4, 1]], build: buildDamas },
    { id: 'puente_rojo', block: [0, 0], size: [3, 1], solid: [[0, 0, 141, 58, 3], [-48, 0, 10, 20], [48, 0, 10, 20], [-98.5, 0, 7.4, 20], [98.5, 0, 7.4, 20], [-82.5, 0, 14.6, 24.6], [74, 0, 2.6, 11.2], [86, 0, 2.6, 11.2]], build: buildPuente },
    { id: 'piramide', block: [10, 4], size: [1, 1], solid: [[0, 0, 30, 30], [-22, 18, 7, 7, 1.2]], build: buildPiramide },
    { id: 'torre_colina', block: [8, 1], size: [1, 1], solid: [[0, 0, 52, 52]], build: buildTorre },
    { id: 'tranvia_glorieta', block: [8, 6], size: [1, 1], solid: [[0, 0, 5, 9.4], [0, -21.5, 3, 9.4], [-19.6, -14, 1.6, 6.4], [-20, 19, 4.6, 4.6], [20, 21.5, 5.4, 3], [19, 12, 1.6, 1.6]], build: buildTranvia },
    { id: 'muelle_leones', block: [10, 0], size: [1, 1], solid: [[0, -9.5, 36.4, 39.4], [-25.4, -9.5, 7, 35], [25.4, -14, 7, 26.4], [-11, 19, 5.6, 3.6], [11, 19.5, 9.8, 9.8], [-9, 27.5, 1.4, 1.4], [9, 27.5, 1.4, 1.4]], build: buildMuelle },
  ],
};
