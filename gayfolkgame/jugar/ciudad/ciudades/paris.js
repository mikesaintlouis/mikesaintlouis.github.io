// GAYFOLK: Pride City — París (Francia). Barrio LGTBIQ+ principal: Le Marais.
// Todo procedural: cada landmark se construye con un «Kit» que fusiona las piezas por material
// (una malla por material => pocos draw calls). Sin efectos al importar.

const PI = Math.PI;

// ---------- paleta ----------
const C = {
  stone: '#eadfc6', stone2: '#dccfb2', stoneD: '#bfae8e', stoneW: '#f6f2e8', stoneS: '#e2dccd',
  zinc: '#8b97a3', slate: '#59636f', lead: '#6f7b84', dark: '#262a33', glassD: '#2c3f55',
  gold: '#e8b830', copper: '#6db79c', copperD: '#4f9a82', iron: '#7a5a3e', ironD: '#5e4530',
  red: '#cf2430', brick: '#b9583f', wood: '#5b3a24', green: '#2f5d46',
  grass: '#74b356', grassD: '#5f9f49', leaf: '#5d8f3c', leaf2: '#7fae4c', trunk: '#6d4c34',
  pave: '#d3cab8', pave2: '#bdb4a2', sand: '#dfd3b4', water: '#4fa8dc', white: '#f7f5f0',
  pink: '#f3a6c8', bronze: '#4e8f78',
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

// =====================================================================
// 1. PLAZA DEL MARAIS (spawn) — cafés de toldo rojo, pabellón de ladrillo con soportales, fuente
// =====================================================================
function haussmann(k, x, z, w, d, floors, awning) {
  const fh = 3.3, g0 = 4.2, H = g0 + floors * fh, zf = z + d / 2;
  k.box(C.stone, w, H, d, x, 0, z);
  k.box(awning ? '#3d2a2a' : C.stone2, w + 0.2, g0, d + 0.2, x, 0, z);                 // bajo comercial
  k.box(C.stone2, w + 0.5, 0.35, d + 0.5, x, g0, z); k.box(C.stone2, w + 0.6, 0.4, d + 0.6, x, H, z);
  const n = Math.round(w / 3);
  for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) {
    const wx = x - w / 2 + (i + 0.5) * w / n, wy = g0 + f * fh + 0.7;
    k.box(C.glassD, 1.3, 2.2, 0.12, wx, wy, zf + 0.02); k.box(C.white, 0.28, 2.2, 0.16, wx - 0.8, wy, zf + 0.03); k.box(C.white, 0.28, 2.2, 0.16, wx + 0.8, wy, zf + 0.03);
  }
  [0, floors - 1].forEach(f => { k.box(C.dark, w - 0.6, 0.08, 0.5, x, g0 + f * fh + 0.5, zf + 0.3); k.box(C.dark, w - 0.6, 0.6, 0.06, x, g0 + f * fh + 0.55, zf + 0.55) }); // balcones corridos
  // mansarda de zinc con buhardillas y chimeneas
  k.frustum(C.zinc, w + 0.2, d + 0.2, w - 2.4, d - 2.4, 3.2, x, H + 0.4, z); k.box(C.lead, w - 2.4, 0.25, d - 2.4, x, H + 3.6, z);
  for (let i = 0; i < n; i++) { const wx = x - w / 2 + (i + 0.5) * w / n; k.box(C.stoneW, 1.3, 1.7, 1.2, wx, H + 0.6, zf - 0.75); k.box(C.glassD, 0.8, 1.1, 0.1, wx, H + 0.9, zf - 0.12); k.gable(C.zinc, 1.6, 0.6, 1.4, wx, H + 2.3, zf - 0.8) }
  [-1, 1].forEach(s => { k.box(C.stone2, 1, 2.6, 2.6, x + s * (w / 2 - 0.6), H + 3.2, z); for (let j = -1; j <= 1; j++) k.cyl('#c4683f', 0.16, 0.2, 0.7, x + s * (w / 2 - 0.6), H + 5.8, z + j * 0.8, 5) });
  if (awning) {
    k.box('#2e2020', w - 1, 3.2, 0.2, x, 0.3, zf + 0.1); k.box('#ffe6b0', w - 2.4, 2.2, 0.1, x, 0.9, zf + 0.22);       // escaparate cálido
    k.box(awning, w - 0.4, 0.18, 3.4, x, 3.55, zf + 1.6, 0, 0.2); k.box(awning, w - 0.4, 0.55, 0.12, x, 2.78, zf + 3.28); // toldo + faldón
    for (let i = 0; i < 9; i++) k.box(C.white, 0.5, 0.56, 0.13, x - w / 2 + 1.2 + i * (w - 2.4) / 8, 2.78, zf + 3.285);
    k.box(C.gold, w * 0.5, 0.5, 0.1, x, 3.5, zf + 0.25);
    // terraza: veladores y sillas
    for (let i = 0; i < 4; i++) {
      const tx = x - w / 2 + 2.6 + i * (w - 5.2) / 3, tz = zf + 4.8 + (i % 2) * 1.6;
      k.cyl(C.white, 0.55, 0.55, 0.06, tx, 0.82, tz, 8); k.cyl(C.dark, 0.06, 0.06, 0.8, tx, 0, tz, 4); k.cyl(C.dark, 0.3, 0.3, 0.05, tx, 0.1, tz, 6);
      [-1, 1].forEach(s => { k.box('#c9a36a', 0.45, 0.06, 0.45, tx + s * 0.95, 0.5, tz); k.box('#c9a36a', 0.06, 0.55, 0.45, tx + s * 1.17, 0.5, tz); k.box(C.dark, 0.36, 0.42, 0.36, tx + s * 0.95, 0.1, tz) });
    }
  }
}
function buildMarais(T) {
  const k = new Kit(T);
  k.box(C.pave, 58, 0.12, 58, 0, 0, 0);
  // dibujo del pavimento: anillos alrededor de la fuente y cenefa
  k.cyl(C.pave2, 12, 12, 0.03, 0, 0.12, 0, 24); k.cyl(C.sand, 10.6, 10.6, 0.03, 0, 0.14, 0, 24);
  [[0, 28.2, 58, 1.2], [-28.4, 0, 1.2, 58], [28.4, 0, 1.2, 58]].forEach(a => k.box(C.pave2, a[2], 0.02, a[3], a[0], 0.12, a[1]));
  // pasos arcoíris que llevan a la fuente (sur, este y oeste)
  k.rainbow(0, 20.5, 9, 1.5, PI / 2); k.rainbow(-20.5, 2, 9, 1.5, 0); k.rainbow(20.5, 2, 9, 1.5, 0);
  // fachadas norte: café — pabellón de ladrillo con soportales — café
  haussmann(k, -19.5, -22.5, 17, 11, 4, C.red); haussmann(k, 19.5, -22.5, 17, 11, 4, C.red);
  const bz = -22.5, zf = -17;
  k.archWall(C.stone, 20, 5.2, 11, [-7.2, -2.4, 2.4, 7.2].map(x => ({ x, w: 3.4, h: 4.3 })), 0, 0, bz);
  k.box(C.dark, 18.6, 4.8, 9, 0, 0, bz - 0.9);
  k.box(C.brick, 20, 9, 11, 0, 5.2, bz); k.box(C.stone, 20.5, 0.4, 11.5, 0, 5.2, bz); k.box(C.stone, 20.6, 0.5, 11.6, 0, 14.2, bz);
  [-10, -5, 0, 5, 10].forEach((x, i) => { if (i === 0 || i === 4) k.box(C.stone, 0.9, 9, 0.3, x * 0.955, 5.2, zf + 0.1); else k.box(C.stone, 0.5, 9, 0.2, x - 0, 5.2, zf + 0.06) });
  for (let f = 0; f < 2; f++) for (let i = 0; i < 4; i++) { const wx = -7.5 + i * 5, wy = 6.3 + f * 4.3; k.box(C.stoneW, 2.1, 3.4, 0.16, wx, wy - 0.2, zf + 0.04); k.box(C.glassD, 1.5, 2.9, 0.2, wx, wy, zf + 0.06); k.box(C.stoneW, 0.1, 2.9, 0.24, wx, wy, zf + 0.06) }
  k.frustum(C.slate, 20.4, 11.4, 9, 2.4, 6.5, 0, 14.7, bz);                                                         // cubierta alta de pizarra
  [-5, 0, 5].forEach(x => { k.box(C.stoneW, 1.6, 2.2, 1.6, x, 15, zf - 1.3); k.box(C.glassD, 1, 1.4, 0.1, x, 15.4, zf - 0.46); k.gable(C.slate, 2, 0.9, 1.8, x, 17.2, zf - 1.3) });
  [-8.4, 8.4].forEach(x => { k.box(C.brick, 1.4, 6.5, 1.4, x, 14.7, bz); k.box(C.stone, 1.7, 0.4, 1.7, x, 21.2, bz) });
  k.prideFlag(-6.5, zf + 0.5, 5.6, 4.5, 0); k.prideFlag(6.5, zf + 0.5, 5.6, 4.5, 0);
  // fuente central de dos tazas
  const W = k.m(C.water, { rough: 0.25, metal: 0.1 });
  k.cyl(C.stone2, 5.2, 5.5, 0.9, 0, 0.12, 0, 16); k.cyl(W, 4.7, 4.7, 0.1, 0, 0.95, 0, 16);
  k.cyl(C.stone, 0.7, 1.0, 2.4, 0, 0.9, 0, 8); k.lathe(C.stone, [[0.5, 0], [1.6, 0.5], [2.5, 0.9], [2.6, 1.1], [0.4, 1.0]], 0, 3.1, 0, 12); k.cyl(W, 2.3, 2.3, 0.06, 0, 4.12, 0, 12);
  k.cyl(C.stone, 0.35, 0.5, 1.5, 0, 4.1, 0, 6); k.lathe(C.stone, [[0.3, 0], [1.0, 0.3], [1.3, 0.6], [0.2, 0.6]], 0, 5.5, 0, 10); k.cone(W, 0.35, 1.1, 0, 6.1, 0, 6);
  for (let i = 0; i < 8; i++) { const a = i * PI / 4; k.cone(W, 0.14, 1.3, Math.cos(a) * 3.4, 1, Math.sin(a) * 3.4, 4) }
  // arbolado, farolas, bancos
  [[-24, -8], [-24, 12], [24, -8], [24, 12], [-13, 24], [13, 24], [-14, -10], [14, -10]].forEach((p, i) => { k.tree(p[0], p[1], 1.05 + (i % 3) * 0.1); k.cyl(C.dark, 1.3, 1.3, 0.04, p[0], 0.12, p[1], 8) });
  [[-9, -9], [9, -9], [-9, 9], [9, 9], [-26, 26], [26, 26]].forEach(p => k.lamp(p[0], p[1], 0.12));
  k.bench(-8.5, 0, PI / 2, 0.12); k.bench(8.5, 0, -PI / 2, 0.12); k.bench(-18, 12, 0, 0.12); k.bench(18, 12, 0, 0.12);
  // guirnalda de banderines arcoíris entre farolas
  [[-9, -9, 9, -9], [-9, 9, -9, -9], [9, 9, 9, -9]].forEach(l => { for (let i = 1; i < 12; i++) { const t = i / 12, sag = 4.3 - Math.sin(t * PI) * 0.9; k.box(RAINBOW[i % 6], 0.5, 0.6, 0.05, l[0] + (l[2] - l[0]) * t, sag, l[1] + (l[3] - l[1]) * t, l[0] === l[2] ? PI / 2 : 0) } k.beam(C.dark, [l[0], 4.9, l[1]], [l[2], 4.9, l[3]], 0.04) });
  // columna de carteles (verde, con cúpula) y fuente de hierro verde
  k.cyl(C.green, 0.95, 1.0, 0.5, 21, 0.12, 21, 10); k.cyl('#e9d9a8', 0.85, 0.85, 3, 21, 0.6, 21, 10); RAINBOW.forEach((c, i) => { const a = i * PI / 3; k.box(c, 0.7, 1.1, 0.06, 21 + Math.sin(a) * 0.86, 1.6, 21 + Math.cos(a) * 0.86, a) });
  k.cyl(C.green, 1.15, 0.9, 0.3, 21, 3.6, 21, 10); k.lathe(C.green, [[1.1, 0], [0.9, 0.5], [0.4, 0.9], [0.1, 1.3]], 21, 3.9, 21, 10); k.ball(C.green, 0.18, 21, 5.3, 21);
  k.cyl(C.green, 0.5, 0.65, 0.9, -21, 0.12, 21, 8); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; k.cyl(C.green, 0.08, 0.1, 1.1, -21 + Math.cos(a) * 0.36, 1, -21 * -1 + Math.sin(a) * 0.36, 4) }
  k.lathe(C.green, [[0.6, 0], [0.5, 0.3], [0.2, 0.55], [0.05, 0.9]], -21, 2.1, 21, 8);
  // banderas en la entrada sur
  k.prideFlag(-5.5, 26, 0.12, 8, 0); k.prideFlag(5.5, 26, 0.12, 8, 0);
  return k.done();
}

// =====================================================================
// 2. TORRE DE HIERRO EN CELOSÍA con jardín
// =====================================================================
function buildTorre(T) {
  const k = new Kit(T);
  const IR = k.m(C.iron, { rough: 0.6, metal: 0.25 }), IRD = k.m(C.ironD, { rough: 0.6, metal: 0.25 }), GL = k.m('#ffd98a', { night: true, em: '#ffc04d' });
  // jardín
  k.box(C.grass, 132, 0.1, 132, 0, 0, 0);
  k.box(C.sand, 78, 0.06, 78, 0, 0.1, 0); k.box(C.sand, 16, 0.06, 132, 0, 0.1, 0); k.box(C.sand, 132, 0.06, 10, 0, 0.1, 0);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    k.box(C.grassD, 22, 0.08, 20, sx * 24, 0.12, sz * 52.5); k.box('#e86fa3', 18, 0.25, 2, sx * 24, 0.14, sz * 45); k.box('#b57be0', 18, 0.25, 2, sx * 24, 0.14, sz * 60);
    k.box(C.grassD, 18, 0.08, 22, sx * 53, 0.12, sz * 24);
  });
  for (let s = -1; s <= 1; s += 2) for (let i = 0; i < 12; i++) { const z = -60.5 + i * 11; if (Math.abs(z) < 7) continue; k.tree(s * 62, z, 0.95, 0.1, 1); if (Math.abs(z) > 41) k.tree(s * 46, z, 0.9, 0.1, 1) }
  for (let s = -1; s <= 1; s += 2) for (let i = 0; i < 5; i++) { k.lamp(s * 9.5, 43 + i * 5.2, 0.1); k.lamp(s * 9.5, -43 - i * 5.2, 0.1) }
  [-1, 1].forEach(s => { k.bench(s * 10.5, 50, s * -PI / 2, 0.1); k.bench(s * 10.5, -50, s * -PI / 2, 0.1) });
  // perfil de la torre: semiancho exterior hw(h) y ancho de pata lw(h)
  const PR = [[0, 31], [9, 25.6], [19, 20.6], [28, 17], [38, 13.4], [48, 10.6], [57, 8.6], [64, 7.5], [71, 6.5], [78, 5.7], [85, 5], [92, 4.4], [99, 3.9], [106, 3.4], [113, 3], [120, 2.65], [127, 2.35], [134, 2.1]];
  const hw = h => { for (let i = 1; i < PR.length; i++) if (h <= PR[i][0]) { const a = PR[i - 1], b = PR[i]; return a[1] + (b[1] - a[1]) * (h - a[0]) / (b[0] - a[0]) } return 2.1 };
  const lw = h => h < 28 ? 12 - 4 * h / 28 : 8 - 2.9 * (h - 28) / 29;
  const lattice = (sq0, sq1, tc, tb) => { // sq: 4 esquinas [x,y,z] abajo y arriba
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; k.beam(IR, sq0[i], sq1[i], tc); k.beam(IR, sq0[i], sq1[j], tb); k.beam(IR, sq0[j], sq1[i], tb); k.beam(IRD, sq1[i], sq1[j], tb * 1.3) }
  };
  // patas: de 0 a 57 m
  const LV = [0, 9, 19, 28, 38, 48, 57];
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => {
    const sq = h => { const o = hw(h), i = o - lw(h); return [[sx * o, h, sz * o], [sx * i, h, sz * o], [sx * i, h, sz * i], [sx * o, h, sz * i]] };
    for (let i = 0; i < LV.length - 1; i++) lattice(sq(LV[i]), sq(LV[i + 1]), 0.85, 0.38);
    k.box(C.stone2, 14.5, 1.6, 14.5, sx * 25, 0.1, sz * 25); k.box(C.stoneD, 15.2, 0.5, 15.2, sx * 25, 0.1, sz * 25);
  });
  // fuste superior
  for (let i = 6; i < PR.length - 1; i++) { const sq = h => { const o = hw(h); return [[-o, h, -o], [o, h, -o], [o, h, o], [-o, h, o]] }; lattice(sq(PR[i][0]), sq(PR[i + 1][0]), 0.55, 0.26) }
  // grandes arcos decorativos bajo la primera planta (4 caras)
  for (let f = 0; f < 4; f++) {
    const pt = (t, a, b) => { const u = -a * Math.cos(t), y = 3.5 + b * Math.sin(t), w = hw(y) - 0.5; return f === 0 ? [u, y, w] : f === 1 ? [w, y, u] : f === 2 ? [u, y, -w] : [-w, y, u] };
    const N = 14; for (let i = 0; i < N; i++) { const t0 = i * PI / N, t1 = (i + 1) * PI / N; k.beam(IRD, pt(t0, 19, 21.5), pt(t1, 19, 21.5), 0.7); k.beam(IR, pt(t0, 17, 19), pt(t1, 17, 19), 0.5); k.beam(IR, pt(t0, 19, 21.5), pt(t1, 17, 19), 0.3); k.beam(IR, pt(t0, 17, 19), pt(t1, 19, 21.5), 0.3) }
  }
  // plantas
  const deck = (y, r, th) => { k.box(IRD, r * 2, th, r * 2, 0, y, 0); k.box(IR, r * 2 + 1.6, 0.5, r * 2 + 1.6, 0, y + th, 0); k.box(GL, r * 2 + 1.7, 0.25, r * 2 + 1.7, 0, y + th - 0.5, 0);
    [[0, 1], [1, 0], [0, -1], [-1, 0]].forEach(([ax, az]) => { k.box(IR, ax ? 0.15 : r * 2 + 1.6, 0.15, az ? 0.15 : r * 2 + 1.6, ax * (r + 0.8), y + th + 1.6, az * (r + 0.8)); for (let i = -4; i <= 4; i++) k.box(IR, 0.12, 1.2, 0.12, ax ? ax * (r + 0.8) : i * (r + 0.8) / 4, y + th + 0.5, az ? az * (r + 0.8) : i * (r + 0.8) / 4) }) };
  deck(27, 18.2, 2.6); deck(56, 9.6, 2);
  k.box(IRD, 22, 3, 22, 0, 30, 0); k.box(GL, 22.2, 0.9, 22.2, 0, 31, 0); k.box(IRD, 11, 2.4, 11, 0, 58.4, 0); k.box(GL, 11.2, 0.7, 11.2, 0, 59.2, 0);
  // cima: cabina, linterna y antena
  deck(134, 2.9, 0.8); k.box(IRD, 4.4, 3, 4.4, 0, 135.3, 0); k.box(GL, 4.5, 1, 4.5, 0, 136.3, 0); k.box(IR, 5.4, 0.4, 5.4, 0, 138.3, 0);
  k.cyl(IR, 1.2, 1.7, 2.6, 0, 138.7, 0, 8); k.lathe(IRD, [[1.5, 0], [1.3, 0.8], [0.7, 1.5], [0.15, 1.9]], 0, 141.3, 0, 8); k.cyl(IR, 0.08, 0.2, 7, 0, 143, 0, 5); k.ball(GL, 0.5, 0, 143.4, 0, 1, 1, 1, 0);
  return k.done();
}

// =====================================================================
// 3. ARCO DE TRIUNFO en su glorieta
// =====================================================================
function buildArco(T) {
  const k = new Kit(T), ST = C.stone, S2 = C.stone2, SD = C.stoneD;
  // glorieta con estrella de adoquín
  k.cyl(C.pave2, 29, 29, 0.12, 0, 0, 0, 32); k.cyl(C.pave, 26.5, 26.5, 0.04, 0, 0.12, 0, 32);
  for (let i = 0; i < 12; i++) { const a = i * PI / 6; k.put(i % 2 ? C.pave2 : C.stoneW, geo('wedge', () => new T.CylinderGeometry(1, 1, 1, 3).translate(0, 0.5, 0)), Math.sin(a) * 17.5, 0.16, Math.cos(a) * 17.5, 0, a, 0, 2.6, 0.03, 9) }
  k.cyl(SD, 19.5, 19.5, 0.3, 0, 0.12, 0, 24); k.cyl(S2, 18.6, 18.6, 0.16, 0, 0.4, 0, 24);
  for (let i = 0; i < 36; i++) { const a = i * PI / 18; k.cyl(C.dark, 0.16, 0.2, 1, Math.sin(a) * 21.5, 0.12, Math.cos(a) * 21.5, 5); if (i % 2) k.beam(C.dark, [Math.sin(a) * 21.5, 0.9, Math.cos(a) * 21.5], [Math.sin(a + PI / 18) * 21.5, 0.9, Math.cos(a + PI / 18) * 21.5], 0.07) }
  for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8; k.lamp(Math.sin(a) * 25, Math.cos(a) * 25, 0.16) }
  // cuerpo: dos machones (con arco transversal) + dovela del gran arco
  const Y = 0.5, H1 = 22.5, SP = 14, R = 5;
  [-10, 10].forEach(x => { k.archWall(ST, 15, H1, 10, [{ x: 0, w: 5.4, h: 12 }], x, Y, 0, PI / 2, 8); k.box(S2, 10.6, 1.6, 15.6, x, Y, 0); k.box(S2, 10.3, 0.5, 15.3, x, Y + SP - 0.5, 0) });
  { const s = new T.Shape(); s.moveTo(-R, H1); s.lineTo(-R, SP); s.absarc(0, SP, R, PI, 0, true); s.lineTo(R, H1); s.closePath(); k.put(ST, new T.ExtrudeGeometry(s, { depth: 15, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -7.5), 0, Y, 0) }
  // arquivolta y clave del gran arco, en ambas caras
  [-1, 1].forEach(s => {
    const z = s * 7.55;
    for (let i = 0; i < 12; i++) { const a0 = i * PI / 12, a1 = (i + 1) * PI / 12; k.beam(S2, [-Math.cos(a0) * 5.5, Y + SP + Math.sin(a0) * 5.5, z], [-Math.cos(a1) * 5.5, Y + SP + Math.sin(a1) * 5.5, z], 0.9, 0.3) }
    k.box(SD, 1.3, 2, 0.5, 0, Y + SP + 4.6, z - 0.1);
    // grupos escultóricos sobre pedestal y relieves superiores
    [-10, 10].forEach(x => {
      k.box(S2, 6, 2.6, 2, x, Y + 1.6, s * 8.3); k.box(SD, 6.4, 0.4, 2.3, x, Y + 4.2, s * 8.3);
      k.ball(C.stoneW, 1.5, x - 1.2, Y + 6.2, s * 8.5, 0.8, 1.3, 0.6, 0); k.ball(C.stoneW, 1.5, x + 1.2, Y + 6.4, s * 8.5, 0.8, 1.4, 0.6, 0); k.ball(C.stoneW, 1.6, x, Y + 8.6, s * 8.4, 0.9, 1.5, 0.6, 0);
      k.ball(C.stoneW, 0.7, x, Y + 11.2, s * 8.5, 1, 1, 0.8, 0); k.box(C.stoneW, 3.6, 0.5, 0.4, x + 0.6, Y + 11.4, s * 8.5, 0, 0, 0.5);   // figura alada
      k.box(SD, 7, 4.4, 0.3, x, Y + 15.6, s * 7.55); k.box(ST, 6.2, 3.6, 0.36, x, Y + 16, s * 7.57);
      for (let i = 0; i < 5; i++) k.box(S2, 0.7, 2.4 + (i % 2) * 0.5, 0.3, x - 2.2 + i * 1.1, Y + 16.2, s * 7.7);
    });
    // friso con figuras y ático con escudos
    for (let i = 0; i < 26; i++) k.box(C.stoneW, 0.55, 1.2, 0.2, -14 + i * 1.12, Y + H1 + 1.5, s * 7.72);
    for (let i = 0; i < 11; i++) { k.disc(S2, 0.8, 0.3, -12.5 + i * 2.5, Y + H1 + 6.6, s * 7.4, 0, 8); k.box(SD, 0.3, 4.2, 0.25, -13.75 + i * 2.5, Y + H1 + 4.5, s * 7.3) }
  });
  [-1, 1].forEach(s => { for (let i = 0; i < 12; i++) k.box(C.stoneW, 0.2, 1.2, 0.55, s * 15.22, Y + H1 + 1.5, -6.2 + i * 1.12); for (let i = 0; i < 5; i++) k.disc(S2, 0.8, 0.3, s * 14.9, Y + H1 + 6.6, -5 + i * 2.5, PI / 2, 8);
    k.box(SD, 0.3, 4.4, 5, s * 15.05, Y + 15.6, 0); k.box(ST, 0.36, 3.6, 4.2, s * 15.07, Y + 16, 0) });
  k.box(S2, 31, 1.1, 16, 0, Y + H1, 0); k.box(SD, 30.4, 1.7, 15.4, 0, Y + H1 + 1.1, 0); k.box(S2, 31.6, 0.9, 16.6, 0, Y + H1 + 2.8, 0);
  for (let i = 0; i < 30; i++) { k.box(ST, 0.5, 0.4, 16.9, -15.2 + i * 1.05, Y + H1 + 2.4, 0) }                       // modillones de la cornisa
  k.box(ST, 29.6, 5.6, 14.6, 0, Y + H1 + 3.7, 0); k.box(S2, 30.8, 0.8, 15.8, 0, Y + H1 + 9.3, 0); k.box(ST, 29.8, 1, 14.8, 0, Y + H1 + 10.1, 0);
  // bandera tricolor colgada bajo la bóveda y llama del recuerdo
  ['#1f4fa3', '#f5f5f0', '#d8232f'].forEach((c, i) => k.box(c, 1.5, 9.5, 0.12, -1.5 + i * 1.5, Y + 8.2, 0));
  k.box(SD, 4.5, 0.25, 3, 0, Y - 0.1, 3); k.cyl(C.bronze, 0.7, 0.8, 0.2, 0, Y + 0.15, 3, 8); k.cone(k.m('#ff9a3c', { em: '#ff7a1a', ei: 1 }), 0.3, 0.8, 0, Y + 0.3, 3, 5);
  return k.done();
}

// =====================================================================
// 4. CATEDRAL GÓTICA de dos torres con rosetón
// =====================================================================
function buildCatedral(T) {
  const k = new Kit(T), ST = C.stone, S2 = C.stone2, SD = C.stoneD, LD = C.lead;
  const VID = k.m('#3b5fc4', { night: true, em: '#6f8fff', rough: 0.4 }), VID2 = k.m('#a23bb5', { night: true, em: '#d86bff', rough: 0.4 }), VID3 = k.m('#e0453a', { night: true, em: '#ff7a5a', rough: 0.4 });
  const F = 34, HB = 28.5, TW = 12.5, TX = 10.75, TZ = F - TW / 2;
  // suelo: atrio y jardín trasero
  k.box(C.pave, 58, 0.12, 132, 0, 0, 0); k.box(C.pave2, 34, 0.03, 26, 0, 0.12, 51); k.box(C.stoneW, 1, 0.04, 26, 0, 0.14, 51); k.box(C.stoneW, 34, 0.04, 1, 0, 0.14, 51);
  k.box(C.grass, 50, 0.12, 9, 0, 0.12, -61); k.cyl(C.stone2, 2.2, 2.4, 0.6, 0, 0.24, -61, 8); k.cyl(C.stone, 0.3, 0.5, 3.2, 0, 0.8, -61, 6); k.cone(SD, 0.6, 1.6, 0, 4, -61, 6);
  for (let s = -1; s <= 1; s += 2) { for (let i = 0; i < 10; i++) k.tree(s * 25.5, -58 + i * 13, 0.95, 0.12); [42, 60].forEach(z => k.lamp(s * 18.5, z, 0.12)); k.bench(s * 19, 51, s * -PI / 2, 0.12) }
  k.box(S2, 3.4, 2.6, 5, 21, 0.12, 44); k.box(SD, 3.8, 0.3, 5.4, 21, 2.7, 44); k.ball(C.bronze, 1.2, 21, 4.2, 44, 0.7, 1, 1.5, 0); k.ball(C.bronze, 0.7, 21, 6, 43.6, 0.8, 1.6, 0.8, 0); k.ball(C.bronze, 0.4, 21, 7.4, 43.6, 1, 1, 1, 0); k.cyl(C.bronze, 0.05, 0.05, 3, 21.7, 5, 43.4, 4);
  // --- fachada occidental ---
  k.box(ST, 34, HB, 13, 0, 0, F - 6.5);
  [-17.2, -4.6, 4.6, 17.2].forEach(x => { k.box(S2, 1.8, HB + 5.5, 1.3, x, 0, F + 0.4); k.box(SD, 2.2, 1.4, 1.7, x, 0, F + 0.4); k.box(SD, 2, 0.4, 1.5, x, 13.2, F + 0.4) });
  [[0, 6.4, 11.5], [-TX, 5.4, 10], [TX, 5.4, 10]].forEach(([x, w, h]) => {
    k.arch(S2, w + 2.4, h + 1.8, x, 0, F + 0.1, 0, true, 0.4); k.arch(SD, w + 1.2, h + 0.9, x, 0, F + 0.2, 0, true, 0.5); k.arch(C.dark, w, h, x, 0, F + 0.3, 0, true, 0.5);
    k.box(C.wood, w * 0.42, h * 0.5, 0.2, x - w * 0.24, 0, F + 0.5); k.box(C.wood, w * 0.42, h * 0.5, 0.2, x + w * 0.24, 0, F + 0.5); k.box(ST, 0.5, h * 0.55, 0.3, x, 0, F + 0.55);
    k.arch(S2, w * 0.86, h * 0.44, x, h * 0.52, F + 0.5, 0, true, 0.2);                                                       // tímpano
  });
  // galería de los reyes
  k.box(SD, 34.6, 3.2, 0.7, 0, 13.4, F + 0.15); k.box(S2, 35, 0.4, 1.1, 0, 16.6, F + 0.2); for (let i = 0; i < 28; i++) k.box(C.stoneW, 0.6, 2.3, 0.4, -16.2 + i * 1.2, 13.9, F + 0.55);
  // rosetón central
  const RY = 22.6;
  k.disc(S2, 5.5, 0.5, 0, RY, F + 0.05, 0, 20); k.disc(VID, 4.8, 0.6, 0, RY, F + 0.1, 0, 20);
  for (let i = 0; i < 12; i++) { const a = i * PI / 6; k.beam(ST, [Math.cos(a) * 1.2, RY + Math.sin(a) * 1.2, F + 0.42], [Math.cos(a) * 4.8, RY + Math.sin(a) * 4.8, F + 0.42], 0.22, 0.12); k.disc(i % 2 ? VID2 : VID3, 0.62, 0.1, Math.cos(a + PI / 12) * 3.7, RY + Math.sin(a + PI / 12) * 3.7, F + 0.42, 0, 6) }
  k.ring(ST, 2.6, 0.16, 0, RY, F + 0.42, 0, 16); k.disc(ST, 1.2, 0.3, 0, RY, F + 0.36, 0, 10); k.disc(VID3, 0.75, 0.1, 0, RY, F + 0.52, 0, 8); k.ring(ST, 4.9, 0.3, 0, RY, F + 0.4, 0, 20);
  [-TX, TX].forEach(x => { k.arch(S2, 8.4, 10.6, x, 17.2, F + 0.05, 0, true, 0.3); [-2, 2].forEach(o => k.arch(C.dark, 2.7, 8, x + o, 17.6, F + 0.12, 0, true, 0.3)); k.disc(VID, 1.1, 0.12, x, 26, F + 0.25, 0, 8) });
  // galería calada
  k.box(SD, 35, 0.5, 14, 0, HB, F - 6.5);
  for (let i = 0; i < 32; i++) { const x = -16.3 + i * 1.052; k.box(ST, 0.3, 4.6, 0.3, x, HB + 0.5, F + 0.3) }
  for (let i = 0; i < 31; i++) k.arch(S2, 1.05, 1.2, -15.77 + i * 1.052, HB + 4.3, F + 0.3, 0, true, 0.25, 2);
  k.box(S2, 35, 0.6, 1, 0, HB + 5.5, F + 0.3); for (let i = 0; i < 18; i++) k.box(ST, 0.5, 0.9, 0.5, -17 + i * 2, HB + 6.1, F + 0.3);
  // torres
  [-TX, TX].forEach(x => {
    k.box(ST, TW, 54 - HB, TW, x, HB, TZ);
    [[0, 1], [1, 0], [0, -1], [-1, 0]].forEach(([ax, az], f) => {
      const ry = [0, PI / 2, PI, -PI / 2][f], px = x + ax * (TW / 2 + 0.05), pz = TZ + az * (TW / 2 + 0.05);
      [-2.6, 2.6].forEach(o => { const ox = az ? o : 0, oz = ax ? o : 0; k.arch(C.dark, 2.9, 15.5, px + ox, HB + 7.4, pz + oz, ry, true, 0.3); for (let j = 0; j < 6; j++) k.box(SD, az ? 2.5 : 0.5, 0.22, ax ? 2.5 : 0.5, px + ox + ax * 0.1, HB + 8.6 + j * 2, pz + oz + az * 0.1) });
      k.box(S2, az ? 0.9 : 0.4, 54 - HB - 6.5, ax ? 0.9 : 0.4, px, HB + 6.5, pz);
    });
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { k.box(S2, 1.5, 54 - HB + 1, 1.5, x + a * TW / 2, HB, TZ + b * TW / 2); k.cone(SD, 0.95, 3, x + a * TW / 2, 55, TZ + b * TW / 2, 4, PI / 4) });
    k.box(S2, TW + 1, 0.8, TW + 1, x, 53.6, TZ); k.box(LD, TW - 1.4, 0.5, TW - 1.4, x, 54.5, TZ);
    [[0, 1], [1, 0], [0, -1], [-1, 0]].forEach(([ax, az]) => { for (let i = -3; i <= 3; i++) k.box(ST, 0.4, 1.3, 0.4, x + (ax ? ax * (TW / 2 + 0.2) : i * 1.6), 54.4, TZ + (az ? az * (TW / 2 + 0.2) : i * 1.6)); k.box(S2, ax ? 0.4 : TW, 0.3, az ? 0.4 : TW, x + ax * (TW / 2 + 0.2), 55.7, TZ + az * (TW / 2 + 0.2)) });
  });
  // --- nave, crucero, cabecera ---
  const Z0 = F - 13, Z1 = -40, NL = Z0 - Z1, NZ = (Z0 + Z1) / 2, TRZ = -12, CH = 27;
  k.box(ST, 30, 13, NL, 0, 0, NZ); k.box(LD, 30.6, 0.5, NL, 0, 13, NZ); k.box(S2, 31, 0.4, NL, 0, 12.7, NZ);
  k.box(ST, 13, CH, NL, 0, 0, NZ); k.box(S2, 13.8, 0.6, NL, 0, CH - 0.3, NZ); k.gable(LD, 14.2, 7.2, NL + 0.2, 0, CH + 0.3, NZ);
  k.box(ST, 35, CH, 11, 0, 0, TRZ); k.gable(LD, 11.8, 7.2, 35.6, 0, CH + 0.3, TRZ, PI / 2);
  [-1, 1].forEach(s => {
    const x = s * 17.5, ry = s * PI / 2;
    k.gable(S2, 11.6, 7.4, 0.6, x + s * 0.1, CH, TRZ, ry); k.disc(S2, 4.1, 0.4, x + s * 0.2, 19, TRZ, ry, 16); k.disc(s > 0 ? VID2 : VID, 3.5, 0.5, x + s * 0.25, 19, TRZ, ry, 16);
    for (let i = 0; i < 8; i++) { const a = i * PI / 4; k.beam(ST, [x + s * 0.55, 19, TRZ], [x + s * 0.55, 19 + Math.sin(a) * 3.5, TRZ + Math.cos(a) * 3.5], 0.12, 0.2) }
    k.arch(SD, 5.4, 9, x + s * 0.15, 0, TRZ, ry, true, 0.4); k.arch(C.wood, 4, 7.6, x + s * 0.3, 0, TRZ, ry, true, 0.4); k.disc(VID3, 1, 0.3, x + s * 0.2, CH + 3, TRZ, ry, 8);
    [-5.6, 5.6].forEach(o => { k.box(S2, 1.5, CH + 3, 1.5, x - s * 0.4, 0, TRZ + o); k.cone(SD, 1, 3.4, x - s * 0.4, CH + 3, TRZ + o, 4, PI / 4) });
    // tramos: ventanales, contrafuertes y arbotantes
    [15, 8, 1, -23, -30, -37].forEach((z, i) => {
      k.arch(VID, 3, 7.4, s * 15.05, 3.2, z + 3.2 * (i < 3 ? -0.05 : 0.05) * 0, ry, true, 0.3); k.arch(i % 2 ? VID2 : VID, 3, 8.6, s * 6.55, 15.6, z, ry, true, 0.3); k.arch(S2, 3.8, 9.2, s * 6.5, 15.3, z, ry, true, 0.2);
    });
    [18.5, 11.5, 4.5, -19.5, -26.5, -33.5].forEach(z => {
      k.box(S2, 2.6, 17, 1.3, s * 16.2, 0, z); k.box(SD, 2.9, 0.4, 1.6, s * 16.2, 17, z); k.cone(SD, 0.9, 4, s * 16.6, 17.4, z, 4, PI / 4);
      k.beam(S2, [s * 15.6, 16.5, z], [s * 6.4, 23.5, z], 0.7, 0.9); k.beam(S2, [s * 15.6, 12.5, z], [s * 6.4, 17, z], 0.5, 0.7);
    });
  });
  // cabecera semicircular
  const AP = Z1, half = (m, rt, rb, h, y, seg = 12) => k.put(m, new T.CylinderGeometry(rt, rb, h, seg, 1, false, PI / 2, PI).translate(0, h / 2, 0), 0, y, AP);
  half(ST, 15, 15, 13, 0); half(LD, 15.3, 15.3, 0.5, 13); half(ST, 6.5, 6.5, CH, 0, 10); half(S2, 6.9, 6.9, 0.6, CH - 0.3, 10); half(LD, 0.05, 7.1, 7.2, CH + 0.3, 10);
  for (let i = 0; i < 7; i++) {
    const a = PI / 2 + (i + 0.5) * PI / 7, cx = Math.sin(a), cz = Math.cos(a);                       // dirección radial hacia −Z
    k.box(S2, 1.3, 17, 2.6, cx * 16.2, 0, AP + cz * 16.2, a); k.cone(SD, 0.9, 4, cx * 16.6, 17, AP + cz * 16.6, 4, a + PI / 4);
    k.beam(S2, [cx * 15.6, 16.5, AP + cz * 15.6], [cx * 6.4, 23.5, AP + cz * 6.4], 0.7, 0.9);
    const b = PI / 2 + i * PI / 7 + PI / 14 * 0, a2 = PI / 2 + (i + 0.5) * PI / 7 - PI / 14;
    if (i > 0) { k.arch(VID, 2.4, 7, Math.sin(a2) * 15.08, 3.2, AP + Math.cos(a2) * 15.08, a2, true, 0.3); k.arch(i % 2 ? VID2 : VID, 2, 8, Math.sin(a2) * 6.55, 15.6, AP + Math.cos(a2) * 6.55, a2, true, 0.3) }
  }
  // aguja sobre el crucero
  k.cyl(LD, 1.7, 2.1, 5, 0, CH + 6.4, TRZ, 8); k.cyl(S2, 2.2, 2.2, 0.4, 0, CH + 11.2, TRZ, 8); k.cone(LD, 1.75, 27, 0, CH + 11.6, TRZ, 8);
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; k.cone(C.bronze, 0.3, 1.8, Math.sin(a) * 2.6, CH + 5.6, TRZ + Math.cos(a) * 2.6, 4) }
  k.box(C.gold, 0.12, 2.2, 0.12, 0, CH + 38.4, TRZ); k.box(C.gold, 1.1, 0.12, 0.12, 0, CH + 39.6, TRZ);
  return k.done();
}

// =====================================================================
// 5. PALACIO-MUSEO con PIRÁMIDE DE CRISTAL
// =====================================================================
function buildPiramide(T) {
  const k = new Kit(T), ST = C.stone, S2 = C.stone2, SD = C.stoneD, SL = C.slate;
  const WARM = k.m('#ffe2a0', { night: true, em: '#ffc866' });
  k.box(C.pave, 132, 0.12, 132, 0, 0, 0); k.box(C.stoneW, 96, 0.03, 0.8, 0, 0.12, 30); k.box(C.stoneW, 96, 0.03, 0.8, 0, 0.12, -22); k.box(C.pave2, 60, 0.03, 60, 0, 0.12, 4, PI / 4);
  // ala genérica: eje largo en X (rot=0) o Z (rot=1); fachadas a ambos lados
  const WH = 15.5, wing = (cx, cz, len, rot) => {
    const dp = 17, w = rot ? dp : len, d = rot ? len : dp;
    k.box(ST, w, WH, d, cx, 0, cz); k.box(S2, w + 0.5, 0.5, d + 0.5, cx, 5.4, cz); k.box(S2, w + 0.5, 0.5, d + 0.5, cx, 11.4, cz); k.box(S2, w + 0.9, 0.7, d + 0.9, cx, WH, cz);
    k.frustum(SL, w + 0.4, d + 0.4, w - 5, d - 5, 4.2, cx, WH + 0.7, cz); k.box(C.lead, w - 5, 0.3, d - 5, cx, WH + 4.9, cz);
    const n = Math.floor(len / 7.6);
    for (let i = 0; i < n; i++) {
      const t = -len / 2 + (i + 0.5) * len / n;
      [-1, 1].forEach(s => {
        const px = rot ? cx + s * (dp / 2 + 0.03) : cx + t, pz = rot ? cz + t : cz + s * (dp / 2 + 0.03), ry = rot ? s * PI / 2 : (s > 0 ? 0 : PI);
        k.arch(C.glassD, 2.6, 4.2, px, 0.5, pz, ry, false, 0.3, 3);
        const bw = rot ? 0.3 : 2, bd = rot ? 2 : 0.3;
        k.box(C.glassD, bw, 3.6, bd, px, 6.9, pz); k.box(C.glassD, rot ? 0.3 : 1.6, 1.9, rot ? 1.6 : 0.3, px, 12.6, pz);
        if (i % 2) k.box(S2, rot ? 0.5 : 0.7, 9.4, rot ? 0.7 : 0.5, rot ? px : px + len / n / 2, 5.9, rot ? pz + len / n / 2 : pz);
        if (i % 2 === 0) { const qx = rot ? cx + s * (dp / 2 - 1.6) : cx + t, qz = rot ? cz + t : cz + s * (dp / 2 - 1.6); k.box(ST, 1.5, 2, 1.5, qx, WH + 0.9, qz); k.box(C.glassD, rot ? 0.2 : 0.9, 1.2, rot ? 0.9 : 0.2, qx + (rot ? s * 0.7 : 0), WH + 1.3, qz + (rot ? 0 : s * 0.7)); k.gable(SL, 1.8, 0.8, 1.8, qx, WH + 2.9, qz, rot ? PI / 2 : 0) }
      });
      if (i % 3 === 1) { const qx = rot ? cx : cx + t, qz = rot ? cz + t : cz; k.box(S2, 1.6, 3, 1.6, qx, WH + 4.9, qz); k.box(SD, 1.9, 0.3, 1.9, qx, WH + 7.9, qz) }
    }
  };
  wing(0, -52, 88, 0); wing(-53, 1, 86, 1); wing(53, 1, 86, 1);
  // pabellones: bloque alto con columnas, frontón y cubierta apuntada de pizarra
  const pav = (cx, cz, fx, fz, big) => {
    const w = 21, H = big ? 23 : 20;
    k.box(ST, w, H, w, cx, 0, cz); k.box(S2, w + 0.8, 0.6, w + 0.8, cx, 5.4, cz); k.box(S2, w + 0.8, 0.6, w + 0.8, cx, 11.4, cz); k.box(S2, w + 0.8, 0.6, w + 0.8, cx, 16.4, cz); k.box(S2, w + 1.4, 0.9, w + 1.4, cx, H, cz);
    k.frustum(SL, w + 0.6, w + 0.6, big ? 9 : 6, big ? 9 : 2.5, big ? 10 : 8, cx, H + 0.9, cz, fx ? PI / 2 : 0); k.box(SD, big ? 9.6 : 6.6, 0.5, big ? 9.6 : 3, cx, H + (big ? 10.9 : 8.9), cz, fx ? PI / 2 : 0);
    for (let i = 0; i < (big ? 9 : 5); i++) { const o = (i - (big ? 4 : 2)) * 1; k.cone(C.gold, 0.14, 0.8, cx + (fx ? 0 : o), H + (big ? 11.4 : 9.4), cz + (fx ? o : 0), 4) }
    // las cuatro caras: vanos, columnas pareadas y frontón curvo en la principal
    [[0, 1], [1, 0], [0, -1], [-1, 0]].forEach(([ax, az]) => {
      const ry = ax ? ax * PI / 2 : (az > 0 ? 0 : PI), px = cx + ax * (w / 2 + 0.04), pz = cz + az * (w / 2 + 0.04), main = ax === fx && az === fz;
      [-6, 0, 6].forEach(o => { const ox = az ? o : 0, oz = ax ? o : 0;
        k.arch(o === 0 && main ? C.dark : C.glassD, o === 0 ? 3.6 : 2.6, o === 0 ? 4.6 : 4.2, px + ox, 0.4, pz + oz, ry, false, 0.3, 3); k.arch(C.glassD, 2.4, 4, px + ox, 6.6, pz + oz, ry, false, 0.3, 3); k.box(C.glassD, az ? 2 : 0.3, 2.8, ax ? 2 : 0.3, px + ox, 12.6, pz + oz);
        if (big) k.disc(C.glassD, 1, 0.3, px + ox, 19.4, pz + oz, ry, 8); });
      [-8.6, -3.1, 3.1, 8.6].forEach(o => { const ox = az ? o : 0, oz = ax ? o : 0; if (main) [-0.45, 0.45].forEach(e => k.cyl(C.stoneW, 0.32, 0.36, 10.4, px + ox + (az ? e : 0) + ax * 0.5, 6, pz + oz + (ax ? e : 0) + az * 0.5, 6)); else k.box(C.stoneW, az ? 1.5 : 0.5, 10.4, ax ? 1.5 : 0.5, px + ox + ax * 0.2, 6, pz + oz + az * 0.2); k.box(S2, az ? 2 : 1.4, 0.6, ax ? 2 : 1.4, px + ox + ax * 0.4, 5.4, pz + oz + az * 0.4) });
      if (main) { k.arch(S2, 10, 4.4, px + ax * 0.2, H - 0.4, pz + az * 0.2, ry, false, 0.8, 6); k.arch(ST, 8, 3.4, px + ax * 0.5, H - 0.2, pz + az * 0.5, ry, false, 0.5, 6); k.disc(WARM, 1.1, 0.3, px + ax * 0.8, H + 1.4, pz + az * 0.8, ry, 10) }
    });
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { k.box(S2, 1.5, 4.5, 1.5, cx + a * (w / 2 - 2.4), H + 0.9, cz + b * (w / 2 - 2.4)); k.box(SD, 1.8, 0.3, 1.8, cx + a * (w / 2 - 2.4), H + 5.4, cz + b * (w / 2 - 2.4)) });
  };
  pav(0, -52, 0, 1, true); pav(-53, -52, 1, 0, false); pav(53, -52, -1, 0, false); pav(-53, 54.5, 0, 1, false); pav(53, 54.5, 0, 1, false);
  // --- pirámide de cristal ---
  const PZ = 4, B = 15, PH = 18.4, GLS = k.m('#a9d8ec', { op: 0.5, rough: 0.12, metal: 0.35 }), FR = k.m('#e9eef2', { rough: 0.4, metal: 0.5 });
  k.cone(WARM, B * 1.2, PH * 0.86, 0, 0.3, PZ, 4, PI / 4);                                                              // luz interior nocturna
  k.frustum(GLS, B * 2, B * 2, 0, 0, PH, 0, 0.3, PZ);
  const ap = [0, PH + 0.3, PZ], cs = [[-B, 0.3, PZ + B], [B, 0.3, PZ + B], [B, 0.3, PZ - B], [-B, 0.3, PZ - B]], L = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
  for (let f = 0; f < 4; f++) {
    const A = cs[f], Bq = cs[(f + 1) % 4]; k.beam(FR, A, ap, 0.3); k.beam(FR, A, Bq, 0.3);
    for (let i = 1; i < 7; i++) { const t = i / 7, q = L(A, Bq, t); k.beam(FR, q, L(Bq, ap, 1 - t), 0.11); k.beam(FR, q, L(A, ap, t), 0.11) }
  }
  k.box(C.dark, 4.6, 3.4, 0.3, 0, 0.3, PZ + B - 2.3, 0, -0.68); k.box(SD, 31.6, 0.3, 31.6, 0, 0.1, PZ);
  // estanques triangulares con surtidores y pirámides pequeñas
  const W = k.m(C.water, { rough: 0.2, metal: 0.1 });
  [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(([a, b], i) => { const ry = [PI * 0.75, PI * 0.25, -PI * 0.25, -PI * 0.75][i] + PI; k.cyl(C.dark, 11, 11, 0.5, a * 22, 0.12, PZ + b * 22, 3, ry); k.cyl(W, 10, 10, 0.08, a * 22, 0.6, PZ + b * 22, 3, ry); for (let j = 0; j < 3; j++) k.cone(C.white, 0.22, 2.4 + j % 2, a * (20 + j * 2), 0.6, PZ + b * (24 - j * 2), 5) });
  [[-25, PZ], [25, PZ], [0, PZ - 25]].forEach(p => { k.frustum(GLS, 6, 6, 0, 0, 3.7, p[0], 0.3, p[1]); k.cone(WARM, 2.4, 2.6, p[0], 0.3, p[1], 4, PI / 4); k.box(SD, 6.6, 0.3, 6.6, p[0], 0.1, p[1]); [[-3, 3], [3, 3], [3, -3], [-3, -3]].forEach(c => k.beam(FR, [p[0] + c[0], 0.3, p[1] + c[1]], [p[0], 4, p[1]], 0.14)) });
  // arco de tres vanos con cuadriga dorada en la entrada sur
  const AZ = 58, PK = '#e3b3a3';
  k.archWall(ST, 17, 9.5, 5.4, [{ x: -5.6, w: 2.8, h: 5.4 }, { x: 0, w: 4.2, h: 7.2 }, { x: 5.6, w: 2.8, h: 5.4 }], 0, 0.12, AZ);
  k.box(S2, 17.8, 0.8, 6.2, 0, 9.6, AZ); k.box(ST, 16.4, 2.6, 5, 0, 10.4, AZ); k.box(S2, 17, 0.5, 5.6, 0, 13, AZ);
  [-1, 1].forEach(s => { [-7.9, -3.2, 3.2, 7.9].forEach(x => { k.cyl(PK, 0.36, 0.4, 6.6, x, 1.6, AZ + s * 3.2, 7); k.box(S2, 1.1, 1.5, 1.1, x, 0.12, AZ + s * 3.2); k.box(S2, 1.2, 0.5, 1.2, x, 8.2, AZ + s * 3.2); k.box(S2, 1.2, 1, 1, x, 8.7, AZ + s * 2.9); k.ball(C.stoneW, 0.5, x, 11.4, AZ + s * 2.9, 0.8, 1.9, 0.8, 0) }); k.box(PK, 3.4, 1.5, 0.2, 0, 10.9, AZ + s * 2.5) });
  const GD = k.m(C.gold, { metal: 0.7, rough: 0.35, em: '#7a5a10', ei: 0.35 });
  k.box(S2, 7, 0.8, 3.4, 0, 13.5, AZ); for (let i = 0; i < 4; i++) { const x = -1.8 + i * 1.2; k.ball(GD, 0.6, x, 15.3, AZ + 0.8, 0.6, 0.8, 1.5, 0); k.ball(GD, 0.34, x, 16.2, AZ + 1.8, 0.7, 1, 1, 0); k.box(GD, 0.14, 1, 0.14, x, 14.3, AZ + 1.4); k.box(GD, 0.14, 1, 0.14, x, 14.3, AZ + 0.1) }
  k.box(GD, 1.6, 0.9, 1.2, 0, 14.5, AZ - 0.9); k.ball(GD, 0.5, 0, 16.2, AZ - 0.9, 0.8, 1.7, 0.8, 0); k.ball(GD, 0.3, 0, 17.3, AZ - 0.9, 1, 1, 1, 0);
  [-1, 1].forEach(s => k.ball(GD, 0.45, s * 3, 15, AZ, 0.8, 1.8, 0.8, 0));
  // farolas y árboles recortados
  for (let i = 0; i < 6; i++) { [-1, 1].forEach(s => { k.lamp(s * 40, -34 + i * 14.5, 0.12, 5); }) }
  [-1, 1].forEach(s => { for (let i = 0; i < 4; i++) k.tree(s * (17 + i * 6.4), 61, 0.8, 0.12, 1) });
  return k.done();
}

// =====================================================================
// 6. BASÍLICA BLANCA de cúpulas sobre la colina, con escalinata
// =====================================================================
function buildBasilica(T) {
  const k = new Kit(T), W = C.stoneW, WS = C.stoneS, WD = '#cfc8b8', P = 12;
  const ogive = (m, r, h, x, y, z, seg = 12) => k.lathe(m, [[r, 0], [r * 1.04, h * 0.1], [r * 0.98, h * 0.28], [r * 0.84, h * 0.48], [r * 0.62, h * 0.68], [r * 0.36, h * 0.85], [r * 0.14, h * 0.96], [0.05, h]], x, y, z, seg);
  const lantern = (x, y, z, r) => { k.cyl(WS, r, r * 1.15, r * 0.5, x, y, z, 8); for (let i = 0; i < 8; i++) { const a = i * PI / 4; k.cyl(W, r * 0.14, r * 0.14, r * 2, x + Math.sin(a) * r * 0.8, y + r * 0.5, z + Math.cos(a) * r * 0.8, 5) } k.cyl(C.dark, r * 0.55, r * 0.55, r * 2, x, y + r * 0.5, z, 6); k.cyl(WS, r * 1.1, r * 1.1, r * 0.3, x, y + r * 2.5, z, 8); ogive(W, r, r * 2.2, x, y + r * 2.8, z, 8); k.box(C.gold, 0.14, r * 1.3, 0.14, x, y + r * 5, z); k.box(C.gold, r * 0.7, 0.14, 0.14, x, y + r * 5.8, z) };
  // --- colina en terrazas ---
  k.box(C.grass, 58, 0.12, 132, 0, 0, 0); k.box(C.pave, 58, 0.06, 26, 0, 0.12, 53);
  k.box(WD, 58, P, 60, 0, 0, -36); k.box(C.pave, 57.4, 0.15, 59.4, 0, P, -36);
  [[9, 0], [6, 12], [3, 24]].forEach(([h, z]) => { k.box(WD, 58, h, 12, 0, 0, z); k.box(C.grass, 57.4, 0.15, 11.6, 0, h, z); k.box(WS, 58.2, 0.5, 0.6, 0, h, z + 5.9) });
  k.box(WS, 58.2, 1.1, 0.6, 0, P, -6.4);
  // escalinata central (4 tramos) con muretes y farolas
  [[P, -6], [9, 6], [6, 18], [3, 30]].forEach(([h, zf]) => {
    for (let i = 0; i < 6; i++) k.box(W, 13, 3 - i * 0.5, 1.02, 0, h - 3, zf + 0.5 + i);
    [-1, 1].forEach(s => { k.box(WS, 0.9, 3.6, 6.4, s * 6.95, h - 3, zf + 3.2); k.box(W, 1.2, 0.3, 1.2, s * 6.95, h + 0.6, zf + 0.5); k.lamp(s * 6.95, zf + 0.5, h + 0.9, 3.4) });
    k.box(C.pave, 13, 0.16, 6, 0, h - 3, zf + 9);
  });
  [-1, 1].forEach(s => { [[9, 0], [6, 12], [3, 24]].forEach(([h, z], i) => { k.tree(s * 14, z, 0.8, h + 0.1, i === 1 ? 2 : 0); k.tree(s * 23, z + 1, 0.9, h + 0.1, i === 1 ? 0 : 2) }); k.tree(s * 24, 46, 1, 0.12, 2); k.tree(s * 24, 60, 1, 0.12, 0) });
  // tiovivo al pie de la colina
  { const x = -13, z = 53; k.cyl(C.red, 5.2, 5.4, 0.5, x, 0.18, z, 12); k.cyl('#f4e2b8', 5, 5, 0.12, x, 0.68, z, 12); k.cyl(C.gold, 0.9, 0.9, 4.2, x, 0.8, z, 8);
    for (let i = 0; i < 8; i++) { const a = i * PI / 4, px = x + Math.sin(a) * 3.9, pz = z + Math.cos(a) * 3.9; k.cyl(C.gold, 0.06, 0.06, 4.2, px, 0.8, pz, 4); k.box(RAINBOW[i % 6], 0.5, 0.8, 1.5, px, 1.7 + (i % 2) * 0.5, pz, a + PI / 2); k.box(RAINBOW[i % 6], 0.4, 0.7, 0.4, px + Math.cos(a) * 0.6, 2.4 + (i % 2) * 0.5, pz - Math.sin(a) * 0.6, a + PI / 2) }
    k.cyl(C.red, 5.6, 5.6, 0.7, x, 5, z, 12); for (let i = 0; i < 12; i++) { const a = (i + 0.5) * PI / 6; k.box(C.gold, 1.5, 0.5, 0.1, x + Math.sin(a) * 5.45, 5.1, z + Math.cos(a) * 5.45, a) }
    k.cone('#f4e2b8', 5.8, 2.8, x, 5.7, z, 12); for (let i = 0; i < 6; i++) { const a = i * PI / 3; k.beam(C.red, [x + Math.sin(a) * 5.6, 5.78, z + Math.cos(a) * 5.6], [x, 8.56, z], 0.9, 0.08) } k.ball(C.gold, 0.5, x, 8.8, z, 1, 1, 1, 0); }
  k.bench(8, 50, 0, 0.18); k.bench(16, 50, 0, 0.18); k.lamp(3, 44, 0.18); k.lamp(22, 44, 0.18); k.lamp(-26, 44, 0.18);
  // --- basílica (sobre la meseta) ---
  const BZ = -34, BW = 30, BD = 32, BH = 17, zf = BZ + BD / 2;                                                        // cuerpo: z de -50 a -18
  k.box(W, BW, BH, BD, 0, P, BZ); k.box(WS, BW + 0.8, 0.7, BD + 0.8, 0, P + BH, BZ); k.box(WS, BW + 0.6, 1, BD + 0.6, 0, P, BZ);
  for (let i = 0; i < 14; i++) { k.box(WS, 0.5, 0.8, BD + 1, -13.6 + i * 2.1, P + BH - 0.9, BZ); }
  // pórtico de tres arcos con escalones
  k.archWall(W, 20, 12, 6, [-6.2, 0, 6.2].map(x => ({ x, w: 4.2, h: 9.4 })), 0, P + 0.6, zf + 3); k.box(C.dark, 18.6, 9.6, 4.6, 0, P + 0.6, zf + 2.2);
  [-9.6, -3.1, 3.1, 9.6].forEach(x => { k.box(WS, 1.3, 12, 0.5, x, P + 0.6, zf + 6.1); k.box(W, 1.7, 0.5, 0.9, x, P + 9.4, zf + 6.1) });
  k.box(WS, 21, 0.8, 7, 0, P + 12.6, zf + 3); for (let i = 0; i < 17; i++) k.box(W, 0.4, 1.1, 0.4, -9.6 + i * 1.2, P + 13.4, zf + 6); k.box(WS, 20.4, 0.3, 0.6, 0, P + 14.5, zf + 6);
  for (let i = 0; i < 3; i++) k.box(WS, 23 - i * 1, 0.2 * (3 - i), 9 - i * 0.8, 0, P + 0.15, zf + 3.6 - i * 0.2);
  [-7.4, 7.4].forEach(x => { k.box(WS, 3.4, 2.2, 5, x, P + 13.4, zf + 3); k.ball(C.bronze, 1.2, x, P + 17.4, zf + 3, 0.7, 0.9, 1.9, 0); k.ball(C.bronze, 0.6, x, P + 18.6, zf + 5, 0.7, 1.2, 1, 0); [-1, 1].forEach(e => { k.box(C.bronze, 0.3, 1.5, 0.3, x - 0.5, P + 15.6, zf + 3 + e * 1.4); k.box(C.bronze, 0.3, 1.5, 0.3, x + 0.5, P + 15.6, zf + 3 + e * 1.4) }); k.ball(C.bronze, 0.55, x, P + 19, zf + 2.8, 0.8, 1.8, 0.8, 0); k.ball(C.bronze, 0.32, x, P + 20.3, zf + 2.8, 1, 1, 1, 0) });
  // hastial con nicho y estatua
  k.box(W, 14, 9, 3, 0, P + BH, zf - 1.5); k.gable(W, 15, 5, 3.2, 0, P + BH + 9, zf - 1.5); k.gable(WS, 16, 5.3, 0.6, 0, P + BH + 9, zf + 0.2);
  k.arch(C.dark, 3.4, 6.6, 0, P + BH + 1.6, zf + 0.1, 0, false, 0.4); k.ball(W, 0.9, 0, P + BH + 4.2, zf + 0.5, 0.8, 2.2, 0.7, 0); k.ball(W, 0.5, 0, P + BH + 6.6, zf + 0.5, 1, 1, 1, 0); k.box(W, 2.8, 0.4, 0.4, 0, P + BH + 5.2, zf + 0.5);
  [-4.6, 4.6].forEach(x => k.arch(C.glassD, 1.4, 4.4, x, P + BH + 2.4, zf + 0.06, 0, false, 0.3)); k.box(C.gold, 0.16, 2, 0.16, 0, P + BH + 14, zf - 1.5); k.box(C.gold, 1, 0.16, 0.16, 0, P + BH + 15.2, zf - 1.5);
  // ventanas laterales y ábsides laterales
  [-1, 1].forEach(s => {
    [-45, -40, -28, -23].forEach(z => { k.arch(C.glassD, 1.8, 7, s * (BW / 2 + 0.05), P + 6, z, s * PI / 2, false, 0.3); k.arch(WS, 2.6, 7.8, s * (BW / 2 + 0.02), P + 5.6, z, s * PI / 2, false, 0.2) });
    k.put(k.m(W), new T.CylinderGeometry(6, 6, 13, 10, 1, false, s > 0 ? 0 : PI, PI).translate(0, 6.5, 0), s * 15, P, BZ); k.put(k.m(WS), new T.SphereGeometry(6.2, 10, 4, s > 0 ? -PI / 2 : PI / 2, PI, 0, PI / 2), s * 15, P + 13, BZ, 0, 0, 0, 1, 0.75, 1);
    for (let i = 0; i < 3; i++) { const a = (s > 0 ? 0 : PI) + (i + 1) * PI / 4; k.arch(C.glassD, 1.4, 5.6, s * 15 + Math.sin(a) * 6.02, P + 5, BZ + Math.cos(a) * 6.02, a, false, 0.3) }
  });
  // cúpula central ovoide sobre tambor con columnata
  const DZ = BZ - 1, DY = P + BH + 0.7;
  k.cyl(WS, 8.6, 9.2, 1.6, 0, DY, DZ, 12); k.cyl(W, 7.2, 7.2, 9.4, 0, DY + 1.6, DZ, 16);
  for (let i = 0; i < 16; i++) { const a = (i + 0.5) * PI / 8; k.cyl(W, 0.36, 0.4, 7.4, Math.sin(a) * 7.9, DY + 1.6, DZ + Math.cos(a) * 7.9, 6); const b = i * PI / 8; k.arch(C.glassD, 1.3, 5.4, Math.sin(b) * 7.24, DY + 2.8, DZ + Math.cos(b) * 7.24, b, false, 0.25, 3) }
  k.cyl(WS, 8.5, 8.5, 0.7, 0, DY + 9, DZ, 16); k.cyl(W, 7.6, 7.8, 1.6, 0, DY + 9.7, DZ, 16);
  ogive(W, 7.5, 15.5, 0, DY + 11.3, DZ, 16); lantern(0, DY + 26, DZ, 1.5);
  // cuatro cúpulas menores
  [[-10.6, zf - 6], [10.6, zf - 6], [-10.6, BZ - BD / 2 + 6], [10.6, BZ - BD / 2 + 6]].forEach(([x, z]) => {
    k.cyl(WS, 4, 4.3, 0.8, x, DY, z, 8); k.cyl(W, 3.4, 3.4, 5.6, x, DY + 0.8, z, 8); for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8; k.arch(C.glassD, 1.1, 3.6, x + Math.sin(a) * 3.2, DY + 1.8, z + Math.cos(a) * 3.2, a, false, 0.25, 3) }
    k.cyl(WS, 3.9, 3.9, 0.5, x, DY + 6.4, z, 8); ogive(W, 3.5, 7.4, x, DY + 6.9, z, 8); lantern(x, DY + 13.9, z, 0.6);
  });
  // ábside trasero y campanario
  k.put(k.m(W), new T.CylinderGeometry(8, 8, 15, 10, 1, false, PI / 2, PI).translate(0, 7.5, 0), 0, P, BZ - BD / 2); k.put(k.m(WS), new T.SphereGeometry(8.2, 10, 4, 0, PI, 0, PI / 2).rotateY(PI / 2 * 0), 0, P + 15, BZ - BD / 2, 0, PI, 0, 1, 0.7, 1);
  const TZ2 = -60.5, TB = 9, TH = 40;
  k.box(W, TB, TH, TB, 0, P, TZ2); k.box(WS, TB + 0.8, 0.8, TB + 0.8, 0, P + 24, TZ2); k.box(WS, TB + 1.2, 1, TB + 1.2, 0, P + TH, TZ2);
  [[0, 1], [1, 0], [0, -1], [-1, 0]].forEach(([ax, az], f) => { const ry = [0, PI / 2, PI, -PI / 2][f]; [-2, 2].forEach(o => { k.arch(C.dark, 2.2, 11, ax * (TB / 2 + 0.05) + (az ? o : 0), P + 26.5, TZ2 + az * (TB / 2 + 0.05) + (ax ? o : 0), ry, false, 0.3); k.arch(C.glassD, 1.2, 5, ax * (TB / 2 + 0.05) + (az ? o : 0), P + 13, TZ2 + az * (TB / 2 + 0.05) + (ax ? o : 0), ry, false, 0.3) }) });
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { k.cyl(W, 0.9, 0.9, 3, a * 4.2, P + TH + 1, TZ2 + b * 4.2, 6); k.cone(WS, 1.1, 2.4, a * 4.2, P + TH + 4, TZ2 + b * 4.2, 6) });
  k.cyl(W, 3.8, 4, 3.4, 0, P + TH + 1, TZ2, 8); ogive(W, 4, 9, 0, P + TH + 4.4, TZ2, 8); lantern(0, P + TH + 12.6, TZ2, 0.7);
  // mirador: balaustrada, farolas y catalejos
  for (let i = 0; i < 20; i++) { const x = -28 + i * 2.95; if (Math.abs(x) > 7) k.box(W, 0.5, 1.3, 0.5, x, P + 0.15, -6.4) }
  [-22, -11, 11, 22].forEach(x => k.lamp(x, -9, P + 0.15)); [-17, 17].forEach(x => { k.cyl(C.dark, 0.1, 0.14, 1.3, x, P + 0.15, -8, 5); k.box('#3f6fb5', 0.35, 0.35, 0.9, x, P + 1.45, -7.9) });
  [-1, 1].forEach(s => { k.tree(s * 24, -14, 0.9, P + 0.15, 2); k.tree(s * 25, -56, 1, P + 0.15, 0); k.tree(s * 25, -44, 0.9, P + 0.15, 0) });
  return k.done();
}

// =====================================================================
// 7. CENTRO CULTURAL de tubos de colores vistos
// =====================================================================
function buildTubos(T) {
  const k = new Kit(T), WH = k.m('#f2f2ee', { rough: 0.5, metal: 0.2 }), BL = '#2b6fd6', GR = '#2fa85a', YE = '#f2c21a', RD = '#e0322c';
  const GLS = k.m('#9fc3d8', { rough: 0.25, metal: 0.3 }), TUB = k.m('#d8eef7', { op: 0.5, rough: 0.15, metal: 0.2 });
  const L = 104, X0 = -52, Z1 = 4, Z0 = -24, D = Z1 - Z0, ZC = (Z0 + Z1) / 2, FH = 5, NF = 6, H = FH * NF, NB = 13, BW = L / NB;
  k.box(C.pave, 132, 0.12, 58, 0, 0, 0); k.box(C.pave2, 132, 0.03, 0.8, 0, 0.12, 18); for (let i = 0; i < 9; i++) k.box(C.pave2, 0.8, 0.03, 20, -56 + i * 14, 0.12, 19);
  // caja de vidrio y forjados
  k.box(GLS, L - 2, H - 0.4, D - 1.6, 0, 0.2, ZC); for (let f = 0; f <= NF; f++) k.box(WH, L + 0.6, 0.6, D + 0.6, 0, f * FH - (f ? 0.3 : 0), ZC);
  k.box('#7ea6bd', L - 1.9, 0.25, D - 1.5, 0, 2.5, ZC); for (let f = 0; f < NF; f++) k.box('#86adc4', L - 1.9, 0.2, D - 1.5, 0, f * FH + 2.6, ZC);
  // exoesqueleto blanco: pilares, cruces de arriostramiento, ménsulas
  for (let i = 0; i <= NB; i++) {
    const x = X0 + i * BW;
    [Z1 + 1.2, Z0 - 1.2].forEach((z, s) => { k.cyl(WH, 0.5, 0.5, H + 0.6, x, 0, z, 8); for (let f = 1; f <= NF; f++) k.beam(WH, [x, f * FH, z], [x, f * FH, z + (s ? 2 : -2)], 0.5, 0.8) });
    if (i < NB) for (let f = 0; f < NF; f++) [Z1 + 1.2, Z0 - 1.2].forEach(z => { k.beam(WH, [x, f * FH, z], [x + BW, f * FH + FH, z], 0.14); k.beam(WH, [x + BW, f * FH, z], [x, f * FH + FH, z], 0.14) });
  }
  [Z1 + 1.2, Z0 - 1.2].forEach(z => { for (let f = 1; f <= NF; f++) k.tube(WH, [X0, f * FH, z], [X0 + L, f * FH, z], 0.22, 6) });
  // --- fachada a la plaza: escalera mecánica en tubo transparente con panza roja ---
  const EZ = Z1 + 3.4; let px = -47, py = 2;
  const seg = (a, b) => { k.tube(TUB, a, b, 1.55, 8); k.beam(RD, [a[0], a[1] - 1.3, a[2]], [b[0], b[1] - 1.3, b[2]], 0.45, 2.2); k.beam(WH, [a[0], a[1] - 0.1, a[2] + 0.3], [b[0], b[1] - 0.1, b[2] + 0.3], 0.14, 0.14); const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3.2)); for (let i = 0; i <= n; i++) { const t = i / n, c = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2]], dx = (b[0] - a[0]), dy = (b[1] - a[1]), l = Math.hypot(dx, dy); k.tube(WH, [c[0] - dx / l * 0.1, c[1] - dy / l * 0.1, c[2]], [c[0] + dx / l * 0.1, c[1] + dy / l * 0.1, c[2]], 1.68, 8) } };
  k.box(RD, 5, 3, 3.4, px - 2.5, 0.12, EZ);
  for (let i = 0; i < 5; i++) { seg([px, py, EZ], [px + 13.2, py + FH, EZ]); px += 13.2; py += FH; const ln = i < 4 ? 5 : 8; seg([px, py, EZ], [px + ln, py, EZ]); k.beam(WH, [px + ln / 2, py - 1.4, EZ], [px + ln / 2, py - 1.4, Z1 + 1.2], 0.3); k.beam(WH, [px + ln / 2, py - 1.4, EZ], [px + ln / 2, py - 5, Z1 + 1.2], 0.16); px += ln }
  // galerías horizontales acristaladas y ascensores rojos en fachada
  for (let f = 1; f < NF; f++) k.box(k.m('#cfe6f0', { op: 0.45, rough: 0.2 }), L - 2, 2.4, 1.2, 0, f * FH + 0.3, Z1 + 2);
  [-12, 20].forEach(x => { k.box(RD, 0.3, H, 0.3, x - 1.4, 0, Z1 + 2.4); k.box(RD, 0.3, H, 0.3, x + 1.4, 0, Z1 + 2.4); k.box(RD, 2.6, 3, 1.6, x, x < 0 ? 16 : 6, Z1 + 2.5); k.box(RD, 3.2, 1.6, 2, x, H + 0.4, Z1 + 2.2) });
  // --- fachada trasera: conductos azules (aire), verdes (agua), amarillos (electricidad), rojos (ascensores) ---
  const ZB = Z0 - 3.4;
  for (let i = 0; i < NB; i++) {
    const x = X0 + (i + 0.5) * BW, t = i % 4;
    if (t === 0 || t === 2) { [-1.7, 1.7].forEach(o => { const top = H - 1 - (o > 0 ? 3 : 0); k.cyl(BL, 1.05, 1.05, top, x + o, 0.12, ZB, 8); k.ball(BL, 1.08, x + o, top + 0.12, ZB, 1, 1, 1, 1); k.tube(BL, [x + o, top + 0.12, ZB], [x + o, top + 0.12, Z0], 1.05, 8); for (let j = 1; j < 5; j++) k.cyl('#1f55ad', 1.15, 1.15, 0.25, x + o, j * 6, ZB, 8) }); k.cyl(GR, 0.4, 0.4, H + 2, x, 0.12, ZB + 1.2, 6) }
    else if (t === 1) { k.box(RD, 0.35, H + 3, 0.35, x - 1.8, 0, ZB); k.box(RD, 0.35, H + 3, 0.35, x + 1.8, 0, ZB); k.box(RD, 3.9, 0.35, 0.35, x, H + 2.6, ZB); k.box(RD, 3.2, 3.4, 2.4, x, 7 + (i * 5) % 14, ZB); k.box(RD, 4.2, 2.2, 3, x, H + 0.6, ZB + 1); [-3.2, 3.2].forEach(o => k.cyl(GR, 0.5, 0.5, H - 2, x + o, 0.12, ZB + 0.6, 6)) }
    else { [-2.4, -0.8, 0.8, 2.4].forEach((o, j) => k.box(YE, 0.9, H - 4 + j * 1.5, 0.7, x + o, 0.12, ZB + 0.8)); k.box(YE, 6.4, 2.2, 1.6, x, 0.12, ZB + 0.6); k.tube(GR, [x - 3.4, 9, ZB], [x + 3.4, 9, ZB], 0.4, 6); k.tube(GR, [x - 3.4, 21, ZB], [x + 3.4, 21, ZB], 0.4, 6) }
  }
  k.tube(GR, [X0, H + 1.6, ZB + 1.2], [X0 + L, H + 1.6, ZB + 1.2], 0.45, 6);
  // --- cubierta: grandes conductos azules, torres de refrigeración blancas ---
  [-4, -11, -18].forEach((z, j) => { k.tube(BL, [X0 + 6 + j * 4, H + 1.9, z], [X0 + L - 8 - j * 6, H + 1.9, z], 1.3, 8); for (let i = 0; i < 8; i++) k.box(WH, 0.4, 1, 3.2, X0 + 10 + i * 12, H + 0.3, z) });
  [-34, -10, 14, 38].forEach((x, i) => { k.box(WH, 6, 3.4, 5, x, H + 0.3, -21); k.cyl(BL, 1.4, 1.4, 1.4, x - 1.4, H + 3.7, -21, 8); k.cyl(BL, 1.4, 1.4, 1.4, x + 1.6, H + 3.7, -21, 8); k.box(i % 2 ? YE : GR, 2.4, 2.4, 2.4, x + 6, H + 0.3, 0.5) });
  // testeros: escaleras de emergencia y tubos
  [-1, 1].forEach(s => { const x = s * (L / 2 + 2.2); for (let f = 0; f < NF; f++) { k.beam(WH, [x, f * FH + 0.4, Z0 + 4], [x, f * FH + FH + 0.4, Z1 - 4], 0.3, 1.6); k.box(WH, 2.4, 0.2, 3, x, f * FH + FH, s * (f % 2 ? 1 : -1) > 0 ? Z1 - 3 : Z0 + 3) }
    [Z0 + 1.5, Z1 - 1.5].forEach(z => k.cyl(WH, 0.3, 0.3, H, x + s * 1.3, 0, z, 6)); k.cyl(BL, 0.9, 0.9, H + 2, x, 0.12, Z0 - 0.5, 8); k.cyl(GR, 0.45, 0.45, H + 1, x, 0.12, Z1 + 0.6, 6); k.box(RD, 2.2, 3, 2.2, x, 0.12, ZC) });
  // --- plaza: respiraderos blancos tipo periscopio y fuente de esculturas de colores ---
  [[-61, 13, WH], [-57, 22, BL], [-62, 25, WH], [-53, 14, RD]].forEach(([x, z, c], i) => { const h = 3.6 + (i % 2) * 1.4; k.cyl(c, 0.95, 0.95, h, x, 0.12, z, 8); k.ball(c, 1, x, h + 0.12, z, 1, 1, 1, 1); k.put(c, new T.CylinderGeometry(1.7, 0.95, 2.2, 10, 1, true).rotateX(PI / 2).translate(0, 0, 1.1), x, h + 0.12, z, 0, i * 0.9 - 0.5, 0); k.cyl(C.dark, 1.2, 1.2, 0.12, x, 0.12, z, 8) });
  const PX = 47, PZ = 18, WT = k.m(C.water, { rough: 0.2, metal: 0.1 });
  k.box(C.dark, 26, 0.5, 15, PX, 0.12, PZ); k.box(WT, 25, 0.08, 14, PX, 0.6, PZ);
  // serpiente arcoíris, labios, sombrero, corazón, rueda y pájaro
  for (let i = 0; i < 9; i++) k.ball(RAINBOW[i % 6], 0.75, PX - 9 + Math.sin(i * 0.9) * 1.4, 1 + i * 0.75, PZ + 3 - i * 0.25, 1, 1, 1, 0); k.ball(C.gold, 0.4, PX - 8, 8.2, PZ + 1, 1, 1, 1, 0);
  k.ball(RD, 1.5, PX - 3, 2.6, PZ - 3, 1.5, 0.55, 0.6, 1); k.ball(RD, 1.5, PX - 3, 1.7, PZ - 3, 1.4, 0.6, 0.6, 1); k.cyl(C.dark, 0.2, 0.2, 1.2, PX - 3, 0.6, PZ - 3, 5);
  k.cone(BL, 1.5, 2.6, PX + 2, 1.5, PZ + 3, 8); k.cyl(YE, 2.3, 2.3, 0.2, PX + 2, 1.4, PZ + 3, 10); k.cyl(C.dark, 0.2, 0.2, 0.9, PX + 2, 0.6, PZ + 3, 5); k.ball(RD, 0.4, PX + 2, 4.3, PZ + 3, 1, 1, 1, 0);
  k.ball('#ff4fa0', 1, PX + 6.2, 3.2, PZ - 3, 1, 1, 0.7, 1); k.ball('#ff4fa0', 1, PX + 7.6, 3.2, PZ - 3, 1, 1, 0.7, 1); k.cone('#ff4fa0', 1.55, 2, PX + 6.9, 2.9, PZ - 3, 4, PI / 4); k.cyl(C.dark, 0.15, 0.15, 1, PX + 6.9, 0.6, PZ - 3, 4);
  k.ring(C.dark, 1.8, 0.2, PX + 9.5, 2.6, PZ + 3.5, 0.4, 10); for (let i = 0; i < 4; i++) { const a = i * PI / 4; k.beam(C.dark, [PX + 9.5 - Math.cos(a) * 1.7, 2.6 - Math.sin(a) * 1.7, PZ + 3.5 + Math.cos(a) * 0.7], [PX + 9.5 + Math.cos(a) * 1.7, 2.6 + Math.sin(a) * 1.7, PZ + 3.5 - Math.cos(a) * 0.7], 0.1) }
  k.ball(YE, 1.1, PX - 0.5, 2.4, PZ - 0.5, 1, 1.3, 1, 1); k.cone(RD, 0.4, 1, PX - 0.5, 3.3, PZ + 0.4, 4); k.ball(GR, 0.9, PX - 1.6, 2.8, PZ - 0.8, 0.3, 1.2, 1, 0); k.ball('#b24fd6', 0.9, PX + 0.6, 2.8, PZ - 0.8, 0.3, 1.2, 1, 0); k.cyl(C.dark, 0.15, 0.15, 1, PX - 0.5, 0.6, PZ - 0.5, 4);
  for (let i = 0; i < 5; i++) k.cone(C.white, 0.16, 2, PX - 10 + i * 5, 0.6, PZ + 5.5 - (i % 2) * 11, 4);
  [-36, -18, 0, 18].forEach(x => k.lamp(x, 26, 0.12)); k.bench(-27, 24, PI, 0.12); k.bench(-9, 24, PI, 0.12); k.bench(9, 24, PI, 0.12); k.prideFlag(27, 26, 0.12, 9, 0);
  return k.done();
}

// =====================================================================
// 8. ÓPERA de cúpula verde y estatuas doradas
// =====================================================================
function buildOpera(T) {
  const k = new Kit(T), ST = C.stone, S2 = C.stone2, SD = C.stoneD, PK = '#dba898', MB = '#b9574d';
  const GD = k.m(C.gold, { metal: 0.7, rough: 0.35, em: '#7a5a10', ei: 0.35 }), CU = k.m(C.copper, { rough: 0.6, metal: 0.15 }), CUD = k.m(C.copperD, { rough: 0.6, metal: 0.15 }), WARM = k.m('#ffe2a0', { night: true, em: '#ffc866' });
  const figure = (x, y, z, s = 1, wings = true) => { k.cone(GD, 0.75 * s, 2.5 * s, x, y, z, 6); k.ball(GD, 0.42 * s, x, y + 2.8 * s, z, 1, 1, 1, 0); if (wings) { k.box(GD, 0.16 * s, 2.3 * s, 0.9 * s, x - 0.85 * s, y + 1.8 * s, z - 0.4 * s, 0, 0, 0.5); k.box(GD, 0.16 * s, 2.3 * s, 0.9 * s, x + 0.85 * s, y + 1.8 * s, z - 0.4 * s, 0, 0, -0.5) } k.box(GD, 0.16 * s, 1.5 * s, 0.16 * s, x + 0.35 * s, y + 2.4 * s, z + 0.2 * s, 0, 0, -0.5) };
  k.box(C.pave, 58, 0.12, 58, 0, 0, 0); k.box(C.pave2, 44, 0.03, 4, 0, 0.12, 26.5);
  const F = 20, FW = 42, B0 = 1.2;                                                           // fachada en z=20
  for (let i = 0; i < 4; i++) k.box(S2, FW + 4 - i * 0.9, B0 - i * 0.3, 5.2 - i * 0.9, 0, 0.12, F + 0.9 - i * 0.05 + (3 - i) * 0);
  // --- cuerpo de fachada: arquería, logia de columnas pareadas, ático ---
  const G = 6.8, zc = F - 5;
  k.box(S2, 46, B0, 50, 0, 0.12, -4);
  k.archWall(ST, FW, G, 10, [-3, -2, -1, 0, 1, 2, 3].map(i => ({ x: i * 5.3, w: 3.3, h: 5.3 })), 0, B0, zc); k.box(C.dark, FW - 1.4, G - 0.4, 8, 0, B0, zc - 0.8); k.box(WARM, FW - 6, 3.6, 0.3, 0, B0 + 0.4, zc - 2);
  for (let i = -3; i <= 3; i++) if (i) k.ball(C.stoneW, 0.5, i * 5.3 - Math.sign(i) * 2.65, B0 + 2.6, F + 0.5, 0.9, 2.2, 0.8, 0);
  k.box(S2, FW + 1, 0.7, 11, 0, B0 + G, zc);
  const LY = B0 + G + 0.7, LH = 8.4;
  k.box(ST, FW, LH, 8.6, 0, LY, zc - 0.7); k.box('#8e3d3a', FW - 9, LH - 0.6, 0.3, 0, LY, F - 1.5);
  for (let i = -3; i <= 3; i++) { const x = i * 5.3; if (Math.abs(i) < 3) { k.box(C.glassD, 2.8, 5, 0.3, x, LY + 0.4, F - 1.3); k.box(WARM, 2.2, 4.4, 0.32, x, LY + 0.7, F - 1.28); k.box(S2, 3.4, 0.5, 0.5, x, LY + 5.5, F - 1.2); k.disc(GD, 0.72, 0.4, x, LY + 7, F - 1.25, 0, 8); k.disc(MB, 1, 0.3, x, LY + 7, F - 1.3, 0, 10); [-1.5, 1.5].forEach(o => k.cyl(MB, 0.2, 0.22, 5, x + o, LY + 0.4, F - 1, 5)); k.box(C.gold, 3.6, 0.9, 0.1, x, LY + 0.3, F - 0.1) } }
  for (let i = -2; i <= 3; i++) { const x = (i - 0.5) * 5.3; [-0.55, 0.55].forEach(o => { k.cyl(PK, 0.44, 0.5, LH - 1.2, x + o, LY + 0.6, F - 0.55, 8); k.box(S2, 0.95, 0.6, 0.95, x + o, LY, F - 0.55); k.box(GD, 1, 0.6, 1, x + o, LY + LH - 0.6, F - 0.55) }) }
  // pabellones extremos con frontón curvo
  [-18.6, 18.6].forEach(x => { k.box(ST, 5.6, LH + 0.2, 1, x, LY, F + 0.1); k.box(C.glassD, 2.4, 4.8, 0.3, x, LY + 0.6, F + 0.55); k.box(WARM, 1.8, 4.2, 0.32, x, LY + 0.9, F + 0.57); [-2.2, 2.2].forEach(o => k.cyl(PK, 0.4, 0.45, LH - 1.2, x + o, LY + 0.6, F + 0.9, 8)); k.arch(S2, 6.2, 3.4, x, LY + LH + 1.6, F + 0.4, 0, false, 1.2, 6); k.arch(ST, 4.6, 2.5, x, LY + LH + 1.7, F + 0.9, 0, false, 0.5, 6); k.disc(GD, 0.7, 0.3, x, LY + LH + 2.9, F + 1.2, 0, 8) });
  const EY = LY + LH; k.box(S2, FW + 1.2, 0.6, 10.6, 0, EY, zc - 0.2); k.box(ST, FW, 1, 9.6, 0, EY + 0.6, zc - 0.5); k.box(GD, FW - 12, 0.5, 0.15, 0, EY + 0.85, F - 0.45); k.box(S2, FW + 1.6, 0.6, 11, 0, EY + 1.6, zc - 0.2);
  k.box(ST, FW - 0.4, 2.4, 9.2, 0, EY + 2.2, zc - 0.6); for (let i = 0; i < 14; i++) { const x = -14.3 + i * 2.2; k.box(GD, 0.9, 0.9, 0.2, x, EY + 2.9, F - 0.95); k.box(MB, 1.5, 1.6, 0.12, x, EY + 2.55, F - 1.02) } k.box(S2, FW, 0.4, 9.8, 0, EY + 4.6, zc - 0.5);
  for (let i = 0; i < 15; i++) k.ball(GD, 0.3, -15.4 + i * 2.2, EY + 5.2, F - 0.9, 1, 1.2, 0.6, 0);
  // grupos dorados en las esquinas del ático
  [-18.6, 18.6].forEach(x => { k.box(S2, 3.4, 1.4, 3, x, EY + 4.8, F - 1.2); figure(x, EY + 6.2, F - 1.2, 1.25); k.ball(GD, 0.5, x - 1.2, EY + 6.9, F - 0.8, 0.9, 1.5, 0.9, 0); k.ball(GD, 0.5, x + 1.2, EY + 6.9, F - 0.8, 0.9, 1.5, 0.9, 0) });
  // --- cuerpo central y sala con cúpula de cobre verde ---
  k.box(ST, 38, 19, 30, 0, B0, -5); k.box(S2, 39, 0.7, 31, 0, B0 + 19, -5); k.box(k.m(C.zinc), 37, 0.4, 29, 0, B0 + 19.7, -5);
  const DZ = -3, DY = B0 + 19.7;
  k.cyl(ST, 13.6, 13.6, 4.2, 0, DY, DZ, 20); k.cyl(S2, 14.2, 14.2, 0.6, 0, DY + 4.2, DZ, 20);
  for (let i = 0; i < 20; i++) { const a = i * PI / 10; k.disc(i % 2 ? WARM : C.glassD, 0.9, 0.3, Math.sin(a) * 13.55, DY + 2.3, DZ + Math.cos(a) * 13.55, a, 8); k.box(S2, 0.7, 4.2, 0.5, Math.sin(a + PI / 20) * 13.7, DY, DZ + Math.cos(a + PI / 20) * 13.7, a + PI / 20) }
  k.lathe(CU, [[14, 0], [13.6, 1.6], [12.4, 3.6], [10.2, 5.6], [7.2, 7.2], [4, 8.1], [2.8, 8.3]], 0, DY + 4.8, DZ, 20);
  for (let i = 0; i < 10; i++) { const a = i * PI / 5, P2 = [[14, 0], [13.6, 1.6], [12.4, 3.6], [10.2, 5.6], [7.2, 7.2], [4, 8.1]]; for (let j = 0; j < P2.length - 1; j++) k.beam(GD, [Math.sin(a) * (P2[j][0] + 0.12), DY + 4.8 + P2[j][1] + 0.1, DZ + Math.cos(a) * (P2[j][0] + 0.12)], [Math.sin(a) * (P2[j + 1][0] + 0.12), DY + 4.8 + P2[j + 1][1] + 0.1, DZ + Math.cos(a) * (P2[j + 1][0] + 0.12)], 0.22) }
  k.cyl(GD, 14.25, 14.25, 0.35, 0, DY + 4.8, DZ, 20); k.cyl(GD, 3, 3.2, 1.3, 0, DY + 13, DZ, 10); for (let i = 0; i < 10; i++) { const a = i * PI / 5; k.cone(GD, 0.3, 1, Math.sin(a) * 2.9, DY + 14.3, DZ + Math.cos(a) * 2.9, 4) }
  k.lathe(CUD, [[2.6, 0], [2.3, 0.9], [1.4, 1.7], [0.3, 2.1]], 0, DY + 14.3, DZ, 10); k.cyl(GD, 0.12, 0.2, 2, 0, DY + 16.3, DZ, 5); k.ball(GD, 0.4, 0, DY + 18.4, DZ, 1, 1, 1, 0);
  // --- caja escénica con frontón, lira dorada en la cumbre y caballos alados ---
  const SZ = -21.5, SH = 31;
  k.box(ST, 31, SH - B0, 13, 0, B0, SZ); k.box(S2, 32, 0.8, 14, 0, SH, SZ); k.gable(CU, 32.4, 7, 13.6, 0, SH + 0.8, SZ); k.gable(S2, 31, 6.4, 0.5, 0, SH + 0.8, SZ + 6.9); k.gable(ST, 26, 5.2, 0.5, 0, SH + 0.9, SZ + 7.1); k.disc(GD, 1.3, 0.3, 0, SH + 2.8, SZ + 7.4, 0, 10);
  for (let i = -3; i <= 3; i++) { k.arch(C.glassD, 2, 4.6, i * 4.1, SH - 7.5, SZ + 6.55, 0, false, 0.3, 4); k.box(S2, 0.6, 7, 0.4, i * 4.1 + 2.05, SH - 8.2, SZ + 6.6) }
  k.box(S2, 2.4, 1.2, 2.4, 0, SH + 7.4, SZ + 6); figure(0, SH + 8.6, SZ + 6, 1.5, false); k.box(GD, 1.4, 2.2, 0.2, 0, SH + 12.8, SZ + 6.2); k.box(GD, 0.2, 2.6, 0.2, -0.8, SH + 12.6, SZ + 6.2); k.box(GD, 0.2, 2.6, 0.2, 0.8, SH + 12.6, SZ + 6.2);
  [-14.4, 14.4].forEach(x => { const s = Math.sign(x); k.box(S2, 2.6, 1, 3.4, x, SH + 0.8, SZ + 5.6); k.ball(GD, 1, x, SH + 3.3, SZ + 5.6, 0.7, 0.8, 1.7, 0); k.ball(GD, 0.5, x, SH + 4.5, SZ + 7.2, 0.7, 1.3, 0.9, 0); k.box(GD, 0.15, 2.4, 1.3, x - s * 0.9, SH + 3.6, SZ + 5.2, 0, 0, s * 0.6); k.box(GD, 0.15, 2.4, 1.3, x + s * 0.9, SH + 3.6, SZ + 5.2, 0, 0, -s * 0.6); [-1, 1].forEach(e => k.box(GD, 0.22, 1.5, 0.22, x + e * 0.4, SH + 1.8, SZ + 5.6 + e * 0.9)) });
  // --- rotondas laterales con cupulitas ---
  [-1, 1].forEach(s => {
    const x = s * 22.5, z = -3;
    k.cyl(ST, 6, 6, 13.5, x, B0, z, 12); k.cyl(S2, 6.4, 6.4, 0.6, x, B0 + 13.5, z, 12); k.cyl(S2, 6.3, 6.3, 0.5, x, B0 + 5.5, z, 12);
    for (let i = 0; i < 5; i++) { const a = s * (PI / 2) + (i - 2) * PI / 6; k.arch(C.glassD, 1.6, 4, x + Math.sin(a) * 6.02, B0 + 0.6, z + Math.cos(a) * 6.02, a, false, 0.3, 4); k.arch(i % 2 ? C.glassD : WARM, 1.6, 5, x + Math.sin(a) * 6.02, B0 + 7, z + Math.cos(a) * 6.02, a, false, 0.3, 4) }
    k.lathe(CU, [[6.2, 0], [5.8, 1.4], [4.4, 2.8], [2.4, 3.7], [0.8, 4]], x, B0 + 14.1, z, 12); k.cyl(GD, 0.8, 0.9, 0.6, x, B0 + 18, z, 6); k.cone(GD, 0.35, 1.6, x, B0 + 18.6, z, 5);
    // ventanas laterales del cuerpo
    [-16, -11, 6, 11].forEach(zz => { k.arch(C.glassD, 2, 5, s * 19.05, B0 + 1, zz, s * PI / 2, false, 0.3, 4); k.arch(C.glassD, 2, 5.4, s * 19.05, B0 + 9, zz, s * PI / 2, false, 0.3, 4) });
  });
  // candelabros y farolas de la plaza
  [-16, -5.5, 5.5, 16].forEach(x => { k.cyl(C.green, 0.3, 0.45, 1, x, 0.12, 26.5, 6); k.cyl(C.green, 0.12, 0.16, 4, x, 1.1, 26.5, 5); [[-0.8, 0], [0.8, 0], [0, 0.6]].forEach(([o, u]) => { k.beam(C.green, [x, 4.6, 26.5], [x + o, 5 + u, 26.5], 0.08); k.ball(WARM, 0.32, x + o, 5.3 + u, 26.5, 1, 1, 1, 0) }) });
  return k.done();
}

// =====================================================================
// CIUDAD
// =====================================================================
const CREAM = ['#eadfc6', '#e3d5b8', '#f0e6d2', '#d9c9a8', '#e8dcc8'];
export default {
  id: 'paris',
  grid: [13, 13],
  sea: 'south',
  backdrop: 'flat',
  sky: { day: ['#5b9ce2', '#dbe9f5'], dusk: ['#4a3a7c', '#ffb48a'], night: ['#070a1e', '#232a55'] },
  spawn: [10, 5],
  districts: [
    // Montmartre: casitas bajas de colores, tejado a dos aguas, cerezos y cabarets
    { id: 'montmartre', rect: [0, 0, 12, 1], style: { minH: 8, maxH: 17, palette: ['#f6efe0', '#f3c9c0', '#e9e2c9', '#c9d8c0', '#f0d9a8', '#d98f7a'], roof: 'gable', density: 0.78, neon: true, trees: 0.55, tree: 'cherry', ground: '#a7a199' } },
    // Étoile / Campos Elíseos: Haussmann alto y señorial, grandes avenidas arboladas
    { id: 'etoile', rect: [0, 2, 3, 8], style: { minH: 21, maxH: 30, palette: CREAM, roof: 'mansard', density: 0.95, neon: false, trees: 0.75, tree: 'plane', ground: '#9c9da3' } },
    // Ópera / Grandes Bulevares: teatros, pasajes y rótulos
    { id: 'opera', rect: [4, 2, 7, 5], style: { minH: 19, maxH: 27, palette: ['#e6d9bd', '#efe3cb', '#dccdb0', '#e9d6c2', '#d6c7a6'], roof: 'mansard', density: 0.95, neon: true, trees: 0.35, tree: 'plane', ground: '#94969c' } },
    // Le Marais: palacetes y casas más bajas, ladrillo y piedra, barrio del Orgullo
    { id: 'marais', rect: [8, 2, 12, 8], pride: true, style: { minH: 12, maxH: 21, palette: ['#eadfc6', '#f2e8d5', '#d9a58c', '#c9765e', '#e6cfae', '#f0d8c8'], roof: 'mansard', density: 0.9, neon: true, trees: 0.4, tree: 'plane', ground: '#a39b90' } },
    // Louvre / Palacio Real: piedra clara, soportales y jardines formales
    { id: 'louvre', rect: [4, 6, 7, 8], style: { minH: 16, maxH: 23, palette: ['#e2d6ba', '#d8caa9', '#ece2ca', '#cfc0a0'], roof: 'mansard', density: 0.88, neon: false, trees: 0.6, tree: 'plane', ground: '#b3aa98' } },
    // Orilla Izquierda: Barrio Latino y muelles del Sena, casas antiguas y árboles en flor
    { id: 'rivegauche', rect: [0, 9, 12, 12], style: { minH: 13, maxH: 24, palette: ['#ede4cf', '#e0d2b6', '#d5dbd2', '#e8cdb4', '#cfc6b4'], roof: 'gable', density: 0.8, neon: false, trees: 0.7, tree: 'jacaranda', ground: '#a9a59c' } },
  ],
  landmarks: [
    { id: 'plaza_marais', block: [10, 5], size: [1, 1], solid: [[-19.5, -22.5, 17.5, 11.5], [19.5, -22.5, 17.5, 11.5], [0, -22.5, 20.5, 11.5], [0, 0, 10.5, 10.5, 1.2]], build: buildMarais },
    { id: 'torre_hierro', block: [1, 10], size: [2, 2], solid: [[-25, -25, 14, 14], [25, -25, 14, 14], [-25, 25, 14, 14], [25, 25, 14, 14]], build: buildTorre },
    { id: 'arco_triunfo', block: [1, 4], size: [1, 1], solid: [[-10, 0, 11, 16], [10, 0, 11, 16]], build: buildArco },
    { id: 'catedral', block: [8, 10], size: [1, 2], solid: [[0, 27.5, 35, 14], [0, -9.5, 31, 61], [0, -12, 36, 12], [0, -47, 30, 16]], build: buildCatedral },
    { id: 'piramide', block: [5, 7], size: [2, 2], solid: [[0, -52, 127, 22], [-53, 1, 18, 128], [53, 1, 18, 128], [0, 4, 31, 31], [-7.2, 58, 3, 6], [7.2, 58, 3, 6]], build: buildPiramide },
    { id: 'basilica', block: [6, 0], size: [1, 2], solid: [[0, -18, 58, 96], [-13, 53, 11, 11]], build: buildBasilica },
    { id: 'centro_tubos', block: [8, 3], size: [2, 1], solid: [[0, -11.5, 112, 36], [47, 18, 26, 15, 1.2]], build: buildTubos },
    { id: 'opera', block: [5, 3], size: [1, 1], solid: [[0, -4, 46, 50], [-22.5, -3, 13, 13], [22.5, -3, 13, 13]], build: buildOpera },
  ],
};
