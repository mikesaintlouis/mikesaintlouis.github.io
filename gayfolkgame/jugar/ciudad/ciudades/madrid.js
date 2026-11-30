// GAYFOLK: Pride City — Madrid (España). Barrio LGTBIQ+ principal: Chueca.
// Todo procedural: cada landmark se monta con un «Kit» que fusiona las piezas por material
// (una malla por material => pocos draw calls). Sin efectos al importar.

const PI = Math.PI, TAU = PI * 2;

// ---------- paleta ----------
const C = {
  ocre: '#e3b565', ocre2: '#d99f4e', almagre: '#b9452f', almagre2: '#a03a2a', rosa: '#e3a48c', crema: '#f0dfb8', siena: '#c9743f',
  granito: '#b3ada2', granito2: '#9a958b', granitoD: '#7d7a73', piedra: '#efe8d8', piedra2: '#ddd3bd', piedraS: '#cfc4aa',
  pizarra: '#3a4352', pizarra2: '#2b323e', teja: '#b8552f', teja2: '#9c4526', oro: '#e9b93a', bronce: '#3e6b59', bronceD: '#2f4f43',
  hierro: '#2a2d33', verdeM: '#2f5a44', madera: '#7a5232', maderaD: '#5a3a22', rojoT: '#a32222',
  cesped: '#74b356', cesped2: '#5f9f49', hoja: '#5f9440', hoja2: '#82b04e', hojaD: '#2f6b45', hojaP: '#3d7d4c', tronco: '#6d4c34', troncoP: '#b9ad92',
  losa: '#c9c3b6', losa2: '#b5aea0', adoquin: '#9d9890', arena: '#dccb9f', arena2: '#cdb987', agua: '#3f9bd6', aguaD: '#2f7fb8',
  blanco: '#f7f5ef', arenisca: '#dcbd82', arenisca2: '#c9a86c', areniscaD: '#a88a55', negro: '#1d2026',
  vidrio: '#27384a', flor1: '#e23b4a', flor2: '#ffd23f', flor3: '#f48fb1', flor4: '#ffffff', azul: '#2f6fc0',
};
const RAINBOW = ['#e40303', '#ff8c00', '#ffed00', '#008026', '#24408e', '#732982'];

// ---------- cachés de módulo ----------
const MATS = new Map(), GEOS = new Map();
function mat(T, color, o = {}) {
  const key = color + JSON.stringify(o);
  let m = MATS.get(key);
  if (!m) {
    const p = { color, roughness: o.rough ?? 0.85, metalness: o.metal ?? 0, flatShading: true };
    if (o.night) { p.emissive = o.em || color; p.emissiveIntensity = 0 }            // el motor lo enciende de noche
    else if (o.em) { p.emissive = o.em; p.emissiveIntensity = o.ei ?? 0.3 }
    if (o.op) { p.transparent = true; p.opacity = o.op; p.depthWrite = false }
    m = new T.MeshStandardMaterial(p);
    m.userData.night = !!o.night;
    MATS.set(key, m);
  }
  return m;
}
function geo(key, make) { let g = GEOS.get(key); if (!g) { g = make(); if (g.index) g = g.toNonIndexed(); GEOS.set(key, g) } return g }
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296 } }

// ---------- Kit: acumula geometría por material, con pila de transformaciones ----------
class Kit {
  constructor(T) {
    this.T = T; this.parts = new Map(); this.stack = [];
    this.M = new T.Matrix4(); this.M2 = new T.Matrix4(); this.B = new T.Matrix4(); this.Q = new T.Quaternion(); this.E = new T.Euler();
    this.P = new T.Vector3(); this.S = new T.Vector3(); this.V = new T.Vector3(); this.A = new T.Vector3(); this.Bv = new T.Vector3(); this.UP = new T.Vector3(0, 1, 0);
    // materiales habituales
    this.win = this.m(C.vidrio, { rough: 0.35 });
    this.lit = this.m('#57503c', { night: true, em: '#ffcf7a' });
    this.glow = this.m('#fff0c0', { night: true, em: '#ffd070' });
  }
  m(color, o) { return mat(this.T, color, o) }
  // marco local: todo lo que se añada después queda trasladado/girado (ry) y escalado
  push(x = 0, y = 0, z = 0, ry = 0, s = 1) {
    const T = this.T; this.stack.push(this.B.clone());
    this.B.multiply(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), new T.Vector3(s, s, s)));
    return this;
  }
  pop() { this.B.copy(this.stack.pop()); return this }
  _push(m, g, M) {
    if (typeof m === 'string') m = this.m(m);
    let arr = this.parts.get(m); if (!arr) this.parts.set(m, arr = []);
    this.M2.multiplyMatrices(this.B, M);
    const a = g.attributes.position.array, V = this.V;
    for (let i = 0; i < a.length; i += 3) { V.set(a[i], a[i + 1], a[i + 2]).applyMatrix4(this.M2); arr.push(V.x, V.y, V.z) }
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
  // panel plano (2 triángulos) centrado en (x,y,z) que mira a +Z local
  quad(m, w, h, x, y, z, ry = 0, rx = 0) { const T = this.T; this.put(m, geo('quad', () => new T.PlaneGeometry(1, 1)), x, y, z, rx, ry, 0, w, h, 1) }
  // cilindro / cono truncado con base en y
  cyl(m, rt, rb, h, x = 0, y = 0, z = 0, seg = 8, ry = 0) {
    const T = this.T, k = (rt / (rb || 1e-6)).toFixed(3);
    if (rb > 0) this.put(m, geo('cyl' + seg + '_' + k, () => new T.CylinderGeometry(rt / rb, 1, 1, seg).translate(0, 0.5, 0)), x, y, z, 0, ry, 0, rb, h, rb);
    else this.put(m, new T.CylinderGeometry(rt, rb, h, seg).translate(0, h / 2, 0), x, y, z, 0, ry);
  }
  cone(m, r, h, x, y, z, seg = 8, ry = 0) { const T = this.T; this.put(m, geo('cone' + seg, () => new T.ConeGeometry(1, 1, seg).translate(0, 0.5, 0)), x, y, z, 0, ry, 0, r, h, r) }
  // esfera low-poly centrada
  ball(m, r, x, y, z, sx = 1, sy = 1, sz = 1, det = 0, ry = 0) { const T = this.T; this.put(m, geo('ico' + det, () => new T.IcosahedronGeometry(1, det)), x, y, z, 0, ry, 0, r * sx, r * sy, r * sz) }
  // viga (caja) entre dos puntos
  beam(m, a, b, t = 0.4, t2 = t) {
    const T = this.T; this.A.set(a[0], a[1], a[2]); this.Bv.set(b[0], b[1], b[2]);
    const L = this.A.distanceTo(this.Bv); if (L < 1e-4) return;
    this.P.copy(this.A).add(this.Bv).multiplyScalar(0.5); this.V.copy(this.Bv).sub(this.A).normalize();
    this.Q.setFromUnitVectors(this.UP, this.V); this.M.compose(this.P, this.Q, this.S.set(t, L, t2));
    this._push(m, geo('cbox', () => new T.BoxGeometry(1, 1, 1)), this.M);
  }
  // tubo (cilindro) entre dos puntos
  tube(m, a, b, r = 0.4, seg = 6) {
    const T = this.T; this.A.set(a[0], a[1], a[2]); this.Bv.set(b[0], b[1], b[2]);
    const L = this.A.distanceTo(this.Bv); if (L < 1e-4) return;
    this.P.copy(this.A).add(this.Bv).multiplyScalar(0.5); this.V.copy(this.Bv).sub(this.A).normalize();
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
  // prisma de planta poligonal; pts: [[x,z],...] en sentido antihorario visto desde arriba
  prism(m, pts, h, x = 0, y = 0, z = 0, ry = 0) {
    const T = this.T, s = new T.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], -p[1]) : s.moveTo(p[0], -p[1])); s.closePath();
    this.put(m, new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-PI / 2), x, y, z, 0, ry);
  }
  // contorno de un vano (arco de medio punto o adintelado) recorrido de izquierda a derecha
  _arch(s, cx, w, h, flat, seg) {
    const r = w / 2; s.lineTo(cx - r, 0);
    if (flat) { s.lineTo(cx - r, h); s.lineTo(cx + r, h) }
    else { const hs = Math.max(h - r, 0.1); s.lineTo(cx - r, hs); for (let i = 1; i < seg; i++) { const a = PI - PI * i / seg; s.lineTo(cx + Math.cos(a) * r, hs + Math.sin(a) * r) } s.lineTo(cx + r, hs) }
    s.lineTo(cx + r, 0);
  }
  // panel con forma de arco (ventana/puerta), mira a +Z local, base en y
  arch(m, w, h, x, y, z, ry = 0, depth = 0.2, seg = 6) {
    const T = this.T, key = 'arch' + [w, h, depth, seg].join('_');
    const g = geo(key, () => { const s = new T.Shape(); s.moveTo(-w / 2, 0); this._arch(s, 0, w, h, false, seg); s.closePath(); return new T.ExtrudeGeometry(s, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2) });
    this.put(m, g, x, y, z, 0, ry);
  }
  // muro con vanos que llegan al suelo; holes: [{x,w,h,flat}] ordenados por x. Grosor d centrado en z.
  archWall(m, w, h, d, holes, x = 0, y = 0, z = 0, ry = 0, seg = 6) {
    const T = this.T, s = new T.Shape(); s.moveTo(-w / 2, 0);
    holes.forEach(o => this._arch(s, o.x, o.w, o.h, o.flat, seg));
    s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.closePath();
    this.put(m, new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), x, y, z, 0, ry);
  }
  // sólido de revolución; pts: [[r,y],...]
  lathe(m, pts, x = 0, y = 0, z = 0, seg = 12, phi0 = 0, phiL = TAU) {
    const T = this.T; this.put(m, new T.LatheGeometry(pts.map(p => new T.Vector2(Math.max(p[0], 0.001), p[1])), seg, phi0, phiL), x, y, z);
  }
  // disco con eje en Z (relojes, escudos), centrado
  disc(m, r, t, x, y, z, ry = 0, seg = 12) { const T = this.T; this.put(m, geo('disc' + seg, () => new T.CylinderGeometry(1, 1, 1, seg).rotateX(PI / 2)), x, y, z, 0, ry, 0, r, r, t) }
  // aro vertical (eje Z) o tumbado (flat)
  ring(m, r, tr, x, y, z, ry = 0, seg = 16, flat = false, arc = TAU) { const T = this.T; this.put(m, new T.TorusGeometry(r, tr, 4, seg, arc), x, y, z, flat ? PI / 2 : 0, ry) }

  // ----- vegetación y mobiliario -----
  // kind 0: plátano de sombra · 1: pino piñonero · 2: ciprés · 3: castaño de copa redonda
  tree(x, z, s = 1, kind = 0, y = 0) {
    if (kind === 1) {
      const h = 8.5 * s; this.cyl(C.tronco, 0.22 * s, 0.4 * s, h, x, y, z, 5);
      this.ball(C.hojaD, 3.6 * s, x, y + h + 0.4 * s, z, 1, 0.42, 1); this.ball(C.hojaP, 2.5 * s, x + 0.8 * s, y + h + 1.3 * s, z - 0.5 * s, 1, 0.4, 1);
    } else if (kind === 2) {
      this.cyl(C.tronco, 0.2 * s, 0.25 * s, 1.2 * s, x, y, z, 5); this.cone(C.hojaD, 1.15 * s, 9 * s, x, y + 1 * s, z, 6);
    } else {
      const h = (kind === 3 ? 3.4 : 4.4) * s, tr = kind === 3 ? C.tronco : C.troncoP;
      this.cyl(tr, 0.26 * s, 0.42 * s, h, x, y, z, 5);
      this.ball(C.hoja, 2.9 * s, x, y + h + 1.4 * s, z, 1, 0.85, 1); this.ball(C.hoja2, 2.1 * s, x + 1.2 * s, y + h + 2.9 * s, z - 0.5 * s, 1, 0.85, 1); this.ball(kind === 3 ? C.hojaP : C.hoja, 1.8 * s, x - 1.4 * s, y + h + 2.2 * s, z + 0.9 * s, 1, 0.85, 1);
    }
  }
  // alcorque con árbol
  pit(x, z, s = 1, kind = 0) { this.box(C.maderaD, 2.2, 0.16, 2.2, x, 0, z); this.tree(x, z, s, kind, 0.1) }
  // farola fernandina
  lamp(x, z, y = 0, h = 4.6) {
    this.cyl(C.hierro, 0.2, 0.34, 0.8, x, y, z, 6); this.cyl(C.hierro, 0.08, 0.12, h - 0.8, x, y + 0.8, z, 5);
    this.cyl(this.glow, 0.34, 0.22, 0.7, x, y + h, z, 6); this.cone(C.hierro, 0.46, 0.4, x, y + h + 0.7, z, 6); this.ball(C.oro, 0.1, x, y + h + 1.15, z);
  }
  // farola monumental de varios brazos
  bigLamp(x, z, y = 0, h = 7) {
    this.cyl(C.granito, 1.3, 1.5, 0.6, x, y, z, 8); this.cyl(C.hierro, 0.3, 0.5, 1.6, x, y + 0.6, z, 6); this.cyl(C.hierro, 0.12, 0.2, h - 2.2, x, y + 2.2, z, 6);
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4, px = x + Math.cos(a) * 1.3, pz = z + Math.sin(a) * 1.3; this.beam(C.hierro, [x, y + h - 1.4, z], [px, y + h - 0.7, pz], 0.1); this.cyl(this.glow, 0.3, 0.2, 0.6, px, y + h - 0.7, pz, 6); this.cone(C.hierro, 0.4, 0.3, px, y + h - 0.1, pz, 6) }
    this.cyl(this.glow, 0.36, 0.24, 0.7, x, y + h, z, 6); this.cone(C.hierro, 0.5, 0.45, x, y + h + 0.7, z, 6);
  }
  bench(x, z, ry = 0, col = C.madera, y = 0) {
    this.push(x, y, z, ry); this.box(col, 2.2, 0.12, 0.6, 0, 0.45, 0); this.box(col, 2.2, 0.5, 0.1, 0, 0.6, -0.28); this.box(C.hierro, 0.1, 0.45, 0.5, -0.9, 0, 0); this.box(C.hierro, 0.1, 0.45, 0.5, 0.9, 0, 0); this.pop();
  }
  // bandera arcoíris en mástil
  flag(x, z, h = 8, ry = 0, y = 0) {
    this.push(x, y, z, ry); this.cyl(C.blanco, 0.08, 0.11, h, 0, 0, 0, 5); this.ball(C.oro, 0.16, 0, h + 0.1, 0);
    RAINBOW.forEach((c, i) => this.box(c, 3, 0.34, 0.08, 1.6, h - 0.4 - i * 0.34, 0)); this.pop();
  }
  // banderola arcoíris colgada en vertical (mira a +Z local)
  banner(x, y, z, w = 1.2, h = 2.4, ry = 0) { this.push(x, y, z, ry); RAINBOW.forEach((c, i) => this.box(c, w, h / 6, 0.06, 0, -(i + 1) * h / 6, 0)); this.pop() }
  // franjas arcoíris pintadas en el suelo, a lo largo de X local
  rainbow(x, z, w, band = 1, ry = 0, y = 0.13) { this.push(x, y, z, ry); RAINBOW.forEach((c, i) => this.box(c, w, 0.05, band, 0, 0, (i - 2.5) * band)); this.pop() }
  // velador con sombrilla y dos sillas
  terraza(x, z, col = C.blanco, ry = 0, lite = false) {
    this.push(x, 0, z, ry);
    this.cyl(C.granitoD, 0.45, 0.45, 0.07, 0, 0.74, 0, 6); this.box(C.hierro, 0.07, 2.4, 0.07, 0, 0, 0); this.cone(col, 1.5, 0.55, 0, 2.3, 0, 6);
    for (const s of [-1, 1]) { this.box(C.madera, 0.42, 0.5, 0.42, s * 0.85, 0, 0); if (!lite) this.box(C.madera, 0.06, 0.5, 0.42, s * 1.05, 0.5, 0) }
    this.pop();
  }
  // macizo de flores redondo
  flores(x, z, r, col, y = 0.2) { this.cyl(C.cesped2, r, r + 0.15, 0.3, x, y, z, 8); this.cyl(col, r * 0.8, r * 0.95, 0.22, x, y + 0.3, z, 8) }
  // estatua sencilla de pie
  figura(m, x, y, z, s = 1, ry = 0) {
    this.push(x, y, z, ry, s); this.cyl(m, 0.22, 0.42, 1.2, 0, 0, 0, 6); this.box(m, 0.62, 0.6, 0.34, 0, 1.15, 0); this.ball(m, 0.24, 0, 1.98, 0);
    this.beam(m, [-0.36, 1.65, 0], [-0.5, 1.0, 0.12], 0.16); this.beam(m, [0.36, 1.65, 0], [0.66, 2.1, 0.1], 0.16); this.pop();
  }
  // estatua ecuestre: el caballo avanza hacia +Z local
  jinete(m, x, y, z, s = 1, ry = 0) {
    this.push(x, y, z, ry, s);
    this.ball(m, 1, 0, 1.75, 0, 0.5, 0.52, 1.25, 1);                                     // cuerpo
    this.beam(m, [0, 2.0, 0.95], [0, 2.95, 1.55], 0.5, 0.42); this.box(m, 0.3, 0.36, 0.78, 0, 2.78, 1.9, 0, 0.5);   // cuello y cabeza
    this.beam(m, [0, 2.0, 0.9], [0, 2.9, 1.3], 0.12, 0.5);                                // crin
    for (const sx of [-1, 1]) { this.beam(m, [sx * 0.28, 1.5, -0.85], [sx * 0.3, 0, -1.0], 0.2); this.beam(m, [sx * 0.28, 1.5, 0.8], [sx * 0.3, sx > 0 ? 0 : 0.75, sx > 0 ? 0.85 : 1.45], 0.2) }
    this.beam(m, [0, 2.0, -1.2], [0, 0.9, -1.6], 0.2);                                    // cola
    this.box(m, 0.56, 0.95, 0.4, 0, 2.2, -0.05); this.ball(m, 0.23, 0, 3.4, -0.02);       // jinete
    this.cyl(m, 0.32, 0.34, 0.08, 0, 3.55, -0.02, 8); this.cyl(m, 0.2, 0.22, 0.2, 0, 3.6, -0.02, 6);
    for (const sx of [-1, 1]) this.beam(m, [sx * 0.34, 2.3, 0], [sx * 0.56, 1.3, 0.25], 0.2);
    this.beam(m, [0.34, 3.0, 0], [0.75, 2.6, 0.55], 0.15); this.beam(m, [0.75, 2.6, 0.55], [1.0, 3.0, 1.0], 0.07);
    this.pop();
  }
  // león tumbado, cabeza hacia +Z local
  leon(m, x, y, z, s = 1, ry = 0) {
    this.push(x, y, z, ry, s); this.box(m, 0.9, 0.75, 2.0, 0, 0, 0); this.ball(m, 0.62, 0, 1.05, 0.95, 1, 1, 0.9, 1); this.box(m, 0.44, 0.4, 0.4, 0, 0.82, 1.5);
    for (const sx of [-1, 1]) this.box(m, 0.26, 0.26, 0.95, sx * 0.3, 0, 1.35);
    this.beam(m, [0, 0.4, -1.0], [0.6, 0.15, -1.3], 0.14); this.pop();
  }
  done() {
    const T = this.T, g = new T.Group();
    this.parts.forEach((arr, m) => {
      const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(arr, 3)); bg.computeVertexNormals(); bg.computeBoundingSphere(); bg.computeBoundingBox();
      const mesh = new T.Mesh(bg, m); if (m.userData.night) mesh.userData.night = true; if (m.transparent) mesh.renderOrder = 2; g.add(mesh);
    });
    return g;
  }
}

// Fachada madrileña con balcones en el plano z=0 local (mira a +Z), centrada en x
function fachada(k, R, w, floors, g0, fh, o = {}) {
  const n = Math.max(2, Math.round(w / 3.3));
  for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) {
    const wx = -w / 2 + (i + 0.5) * w / n, wy = g0 + f * fh + 0.45;
    k.quad(o.marco || C.piedra, 1.5, 2.5, wx, wy + 1.25, 0.04); k.quad(R() < 0.4 ? k.lit : k.win, 1.05, 2.15, wx, wy + 1.15, 0.07);
    if (R() < 0.3) k.quad(C.verdeM, 1.05, 0.9 + R() * 0.6, wx, wy + 1.75, 0.09);                 // persiana a medio bajar
    if (!o.liso) { k.box(C.hierro, 1.9, 0.1, 0.55, wx, wy - 0.12, 0.28); k.box(C.hierro, 1.9, 0.85, 0.05, wx, wy, 0.53) }
  }
}
// Casa de vecinos: caja + fachada(s) + cornisa + tejado de teja
function casa(k, R, x, z, w, d, floors, col, o = {}) {
  const g0 = o.g0 ?? 4, fh = 3.2, H = g0 + floors * fh;
  k.push(x, 0, z, o.ry || 0);
  k.box(col, w, H, d, 0, 0, 0); k.box(o.base || C.granito, w + 0.2, g0, d + 0.2, 0, 0, 0);
  k.box(C.piedra, w + 0.5, 0.3, d + 0.5, 0, g0, 0); k.box(C.piedra, w + 0.8, 0.45, d + 0.8, 0, H, 0);
  if (o.roof !== false) k.frustum(C.teja, w + 1, d + 1, w - 3, Math.max(d - 6, 0.5), 2, 0, H + 0.45, 0);
  k.push(0, 0, d / 2 + 0.1); fachada(k, R, w, floors, g0, fh, o); k.pop();
  if (o.back) { k.push(0, 0, -d / 2 - 0.1, PI); fachada(k, R, w, floors, g0, fh, { ...o, liso: true }); k.pop() }
  if (o.sides) for (const s of [-1, 1]) { k.push(s * (w / 2 + 0.1), 0, 0, s * PI / 2); fachada(k, R, d, floors, g0, fh, { ...o, liso: true }); k.pop() }
  k.pop();
  return H;
}

// =====================================================================
// 1. PLAZA DE CHUECA (spawn) — boca de metro, terrazas, casas con balcones y banderas
// =====================================================================
function buildChueca(T) {
  const k = new Kit(T), R = rng(11);
  k.box(C.losa, 59, 0.12, 59, 0, 0, 0); k.box(C.losa2, 44, 0.14, 34, 0, 0, 5);
  for (let i = -3; i <= 3; i++) k.box(C.granito2, 0.25, 0.15, 34, i * 6.2, 0, 5);
  // fila de casas al norte (fondo), cada una con su altura y color
  const casas = [[-21.5, 16, 4, C.ocre, '#7b2d26'], [-6.5, 14, 5, C.almagre, C.verdeM], [8, 15, 4, C.crema, '#31496b'], [22.5, 14, 3, C.rosa, '#7a5232']];
  casas.forEach(([x, w, fl, col, shop], i) => {
    casa(k, R, x, -24.5, w, 10, fl, col, { base: shop, back: true, sides: i === 0 || i === 3 });
    // bajo comercial: escaparates iluminados, puerta y toldo
    const zf = -19.35, n = Math.round(w / 4.5);
    for (let j = 0; j < n; j++) { const sx = x - w / 2 + (j + 0.5) * w / n; k.quad(k.lit, w / n - 1.2, 2.5, sx, 1.75, zf); k.box(C.piedra, w / n - 0.8, 0.25, 0.2, sx, 3.2, zf) }
    k.box(i % 2 ? RAINBOW[i + 1] : C.blanco, w - 1, 0.12, 1.8, x, 3.25, zf + 0.85, 0, 0.32);
    k.banner(x - w / 4, 4 + fl * 3.2 - 1.2, zf + 0.75, 1.3, 2.6); if (i % 2 === 0) k.banner(x + w / 4, 4 + (fl - 1) * 3.2 - 1.2, zf + 0.75, 1.3, 2.6);
  });
  // boca de metro: pretil de granito, barandilla, escalera que baja y poste con farol
  k.push(-13, 0, 9);
  k.box(C.negro, 3.2, 0.2, 8, 0, 0, 0);
  for (let i = 0; i < 7; i++) k.box(i % 2 ? C.granito2 : C.granitoD, 3.2, 0.9 - i * 0.12, 0.9, 0, 0, 3.4 - i * 0.9);
  for (const s of [-1, 1]) { k.box(C.granito, 0.45, 1.0, 8.6, s * 1.85, 0, 0); k.box(C.verdeM, 0.12, 0.5, 8.6, s * 1.85, 1.0, 0); RAINBOW.forEach((c, i) => k.box(c, 0.06, 0.6, 1.3, s * 2.1, 0.2, -3.25 + i * 1.3)) }
  k.box(C.granito, 4.15, 1.0, 0.45, 0, 0, -4.2); k.box(C.verdeM, 4.15, 0.5, 0.12, 0, 1.0, -4.2);
  k.cyl(C.verdeM, 0.1, 0.14, 4.4, 2.3, 0, 4.6, 6); k.box(k.m('#ffffff', { night: true, em: '#fff3d0' }), 1.5, 1.0, 0.16, 2.3, 4.2, 4.6); RAINBOW.forEach((c, i) => k.box(c, 1.7, 0.09, 0.22, 2.3, 4.15 + i * 0.2, 4.6));
  k.ball(k.glow, 0.3, 2.3, 5.6, 4.6);
  k.pop();
  // quiosco de prensa y flores
  k.push(19, 0, 3);
  k.cyl(C.verdeM, 2.1, 2.1, 2.7, 0, 0, 0, 8); k.cyl(C.blanco, 2.6, 2.6, 0.12, 0, 2.7, 0, 8); k.cone(C.verdeM, 2.5, 1.2, 0, 2.82, 0, 8); k.ball(C.oro, 0.22, 0, 4.1, 0);
  k.quad(k.lit, 1.5, 1.2, 0, 1.6, 2.0); k.box(C.madera, 2.0, 0.1, 0.7, 0, 0.95, 2.2);
  [C.flor1, C.flor2, C.flor3, C.flor4].forEach((c, i) => { k.cyl(C.teja, 0.25, 0.2, 0.4, -2.2 + i * 0.6 - 1.2, 0, 2.3, 6); k.ball(c, 0.34, -3.4 + i * 0.6, 0.62, 2.3) });
  k.pop();
  // terrazas con sombrillas delante de los bares
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) k.terraza(5.5 + i * 4.2, -15.5 + j * 4.2, (i + j) % 2 ? C.blanco : '#d94f3d', (i * 7 + j) * 0.5);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) k.terraza(-25 + i * 4.2, -15.5 + j * 4.2, (i + j) % 2 ? '#f2c14e' : C.blanco, i + j);
  // plátanos de sombra, bancos, farolas y banderas
  [[-25, 0], [-25, 14], [-25, 26], [25, -8], [25, 14], [25, 26], [-7, 26], [12, 26], [-2, -8], [8, 12]].forEach(([x, z], i) => k.pit(x, z, 0.95 + (i % 3) * 0.12));
  [[-21, 20, PI / 2], [21, 20, -PI / 2], [-4, 3, 0], [8, 18, PI], [-21, 6, PI / 2]].forEach(([x, z, r], i) => k.bench(x, z, r, RAINBOW[i % 6]));
  [[-17, -3], [15, -3], [-17, 25], [17, 25], [0, 6]].forEach(([x, z]) => k.lamp(x, z));
  k.flag(-28, 28.5, 9, 0); k.flag(26, -17.5, 9, PI); k.flag(-2, -17.5, 8, 0);
  k.rainbow(2, 13, 9, 0.9, PI / 2);
  // guirnaldas de banderines entre postes
  const postes = [[-18, 0, -17], [20, 0, -17], [20, 0, 22], [-18, 0, 22]];
  postes.forEach(p => k.cyl(C.hierro, 0.09, 0.13, 7, p[0], 0, p[2], 5));
  [[0, 2], [1, 3], [0, 1], [3, 2]].forEach(([a, b], q) => {
    const A = postes[a], B = postes[b], n = 16;
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n, sag = t => 7 - Math.sin(t * PI) * 1.8, P0 = [A[0] + (B[0] - A[0]) * t0, sag(t0), A[2] + (B[2] - A[2]) * t0], P1 = [A[0] + (B[0] - A[0]) * t1, sag(t1), A[2] + (B[2] - A[2]) * t1];
      k.beam(C.hierro, P0, P1, 0.04);
      k.box(RAINBOW[(i + q) % 6], 0.42, 0.42, 0.05, (P0[0] + P1[0]) / 2, (P0[1] + P1[1]) / 2 - 0.62, (P0[2] + P1[2]) / 2, Math.atan2(B[0] - A[0], B[2] - A[2]) + PI / 2, 0, PI / 4);
    }
  });
  return k.done();
}

// =====================================================================
// 2. PLAZA DE PEDRO ZEROLO — escenario del pregón, juegos infantiles, arbolado y monolito
// =====================================================================
function buildZerolo(T) {
  const k = new Kit(T);
  k.box(C.losa, 59, 0.12, 59, 0, 0, 0); k.box(C.piedra2, 30, 0.14, 26, 0, 0, 2);
  // gran cinta arcoíris en el pavimento, en diagonal
  k.rainbow(0, 4, 36, 1.3, 0.5, 0.15);
  // escenario del pregón del Orgullo
  k.push(0, 0, -21);
  k.box(C.negro, 22, 1.3, 9, 0, 0, 0); k.box(C.granitoD, 22.4, 0.15, 9.4, 0, 1.3, 0);
  for (let i = 0; i < 4; i++) k.box(C.granito2, 5, 1.3 - i * 0.32, 0.6, 0, 0, 4.8 + i * 0.6);
  const al = k.m('#b8bec8', { metal: 0.6, rough: 0.4 });
  for (const sx of [-10.5, 10.5]) for (const sz of [-4, 4]) { k.box(al, 0.5, 10.5, 0.5, sx, 0, sz); for (let j = 0; j < 9; j++) k.beam(al, [sx - 0.25, 1.5 + j, sz], [sx + 0.25, 2.5 + j, sz], 0.07) }
  for (const sz of [-4, 4]) { k.box(al, 21.5, 0.6, 0.5, 0, 10, sz); for (let j = -10; j < 10; j++) k.beam(al, [j, 10, sz], [j + 1, 10.6, sz], 0.07) }
  for (const sx of [-10.5, 10.5]) k.box(al, 0.5, 0.6, 8.5, sx, 10, 0);
  k.box(C.negro, 22, 0.2, 9, 0, 10.6, 0);
  RAINBOW.forEach((c, i) => k.box(k.m(c, { em: c, ei: 0.15 }), 20, 1.4, 0.15, 0, 9.4 - (i + 1) * 1.4 + 0.1, -3.9));          // telón de fondo
  const foco = k.m('#ffe9b0', { night: true, em: '#ffe2a0' }), focoC = [k.m('#ff5fa2', { night: true, em: '#ff4f9a' }), k.m('#59d3ff', { night: true, em: '#49c8ff' })];
  for (let i = -4; i <= 4; i++) { k.box(C.negro, 0.5, 0.5, 0.6, i * 2.2, 9.5, 3.9); k.cyl(i % 2 ? focoC[(i + 5) % 4 > 1 ? 0 : 1] : foco, 0.2, 0.26, 0.12, i * 2.2, 9.38, 3.9, 6) }
  for (const sx of [-8.6, 8.6]) { k.box(C.negro, 1.6, 3.4, 1.4, sx, 1.45, 2.6); k.disc(C.granitoD, 0.5, 0.1, sx, 2.4, 3.32); k.disc(C.granitoD, 0.5, 0.1, sx, 3.9, 3.32) }
  k.cyl(C.hierro, 0.04, 0.04, 1.5, 0, 1.45, 2.5, 4); k.ball(C.granitoD, 0.12, 0, 3.0, 2.5); k.box(C.blanco, 1.2, 1.1, 0.5, -2.5, 1.45, 0); k.box(C.blanco, 1.2, 1.1, 0.5, 2.5, 1.45, 0);
  k.pop();
  // monolito conmemorativo con franja arcoíris, corona de flores y pebetero
  k.push(-2, 0, 20);
  k.box(C.granito2, 4.4, 0.3, 3, 0, 0, 0); k.box(C.granito, 3.6, 0.3, 2.2, 0, 0.3, 0); k.frustum(C.granitoD, 1.8, 0.8, 1.5, 0.6, 3.6, 0, 0.6, 0);
  RAINBOW.forEach((c, i) => k.box(c, 1.62, 0.16, 0.74, 0, 3.6 - i * 0.16, 0)); k.quad(C.oro, 0.9, 1.1, 0, 1.9, 0.39, 0, -0.03);
  k.ring(C.hojaD, 0.5, 0.14, 0, 0.9, 0.75, 0, 8); [C.flor1, C.flor4, C.flor3, C.flor2].forEach((c, i) => k.ball(c, 0.14, Math.cos(i * 1.57) * 0.5, 0.9 + Math.sin(i * 1.57) * 0.5, 0.85));
  k.pop();
  // juegos infantiles sobre suelo de caucho
  k.push(-18, 0, 9);
  k.box('#3fb5a8', 15, 0.16, 15, 0, 0, 0); k.box('#f2c14e', 6, 0.18, 6, -3, 0, -3);
  k.box(C.madera, 2.4, 0.2, 2.4, -3, 2.4, -3); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(C.flor1, 0.2, 3.6, 0.2, -3 + a * 1.1, 0, -3 + b * 1.1);
  k.frustum(C.azul, 3.4, 3.4, 0.3, 0.3, 1.6, -3, 3.6, -3); k.beam(C.flor2, [-3, 2.5, -1.8], [-3, 0.25, 2.8], 1.2, 0.15); for (const s of [-1, 1]) k.beam(C.flor1, [-3 + s * 0.6, 2.75, -1.8], [-3 + s * 0.6, 0.5, 2.8], 0.1, 0.4);
  for (let i = 0; i < 5; i++) k.box(C.flor1, 1.2, 0.08, 0.2, -5.0 + i * 0.12, 0.45 + i * 0.45, -3 + 0 * i, 0);
  k.beam(C.azul, [1.5, 0.15, 3.5], [3, 3.2, 3.5], 0.18); k.beam(C.azul, [6, 0.15, 3.5], [4.5, 3.2, 3.5], 0.18); k.beam(C.azul, [1.5, 0.15, 5.5], [3, 3.2, 5.5], 0.18); k.beam(C.azul, [6, 0.15, 5.5], [4.5, 3.2, 5.5], 0.18);
  k.beam(C.azul, [3, 3.2, 3.2], [3, 3.2, 5.8], 0.18); k.beam(C.azul, [4.5, 3.2, 3.2], [4.5, 3.2, 5.8], 0.18); k.beam(C.azul, [3, 3.2, 4.5], [4.5, 3.2, 4.5], 0.16);
  for (const sx of [3.3, 4.2]) { k.box(C.hierro, 0.03, 2.3, 0.03, sx, 0.8, 4.2); k.box(C.hierro, 0.03, 2.3, 0.03, sx, 0.8, 4.8) } k.box(C.flor1, 1.1, 0.08, 0.7, 3.75, 0.75, 4.5);
  [[4, -4, C.flor3], [1.5, -5.5, C.flor2], [5.5, -1, '#7ad06b']].forEach(([x, z, c]) => { k.cyl(C.hierro, 0.08, 0.1, 0.5, x, 0.1, z, 5); k.ball(c, 0.5, x, 0.95, z, 0.7, 0.8, 1.3) });
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; if (i % 4 !== 0) k.box(RAINBOW[i % 6], 0.12, 0.9, 2.6, Math.cos(a) * 8.3, 0, Math.sin(a) * 8.3, -a) }
  k.pop();
  // arboleda con bancos corridos de colores
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) k.pit(13 + i * 6.5, -3 + j * 8, 0.95 + ((i + j) % 3) * 0.1, (i + j) % 2 ? 0 : 3);
  RAINBOW.forEach((c, i) => { k.box(c, 0.6, 0.5, 3.6, 9.5, 0, -3 + i * 4); k.box(C.blanco, 0.7, 0.08, 3.7, 9.5, 0.5, -3 + i * 4) });
  // pabellón acristalado de acceso al aparcamiento
  k.push(-24, 0, -8); k.box(k.m('#9fd0e6', { op: 0.55, rough: 0.2 }), 4, 3, 5, 0, 0.1, 0); k.box(C.granitoD, 4.4, 0.25, 5.4, 0, 3.1, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(C.hierro, 0.15, 3, 0.15, a * 2, 0.1, b * 2.5); k.box(k.lit, 1.6, 2.3, 0.1, 0, 0.1, 2.56); k.pop();
  k.flag(-27, 27, 11, 0); k.flag(26, -27, 11, PI * 0.9);
  [[-9, 27], [9, 27], [-27, 1], [7, 8], [-10, -10], [27, -12]].forEach(([x, z]) => k.lamp(x, z));
  [[-8, -12], [-25.5, -20], [25.5, 25.5], [6, 25.5]].forEach(([x, z], i) => k.pit(x, z, 1 + (i % 2) * 0.1));
  return k.done();
}

// =====================================================================
// 3. EDIFICIO DE LA CÚPULA (Gran Vía) — rotonda con columnas, cúpula de pizarra y oro, victoria alada
// =====================================================================
function buildCupula(T) {
  const k = new Kit(T), R = rng(31);
  k.box(C.losa, 59, 0.12, 59, 0, 0, 0);
  const H = 22, g0 = 6.2, fh = 5.0, st = C.piedra;
  // cuerpo trasero y cuña que converge en la rotonda
  k.box(st, 46, H, 24, 0, 0, -16); k.prism(st, [[-23, -4], [23, -4], [6.5, 12], [-6.5, 12]], H, 0, 0, 0);
  k.box(C.granito, 46.4, g0, 24.4, 0, 0, -16); k.prism(C.granito, [[-23.3, -4], [23.3, -4], [6.8, 12.2], [-6.8, 12.2]], g0, 0, 0, 0);
  // fachadas: 2 diagonales, 2 laterales y trasera
  const tramo = (len, nBays) => {
    for (let i = 0; i < nBays; i++) {
      const x = -len / 2 + (i + 0.5) * len / nBays;
      k.arch(k.lit, 2.4, 4.4, x, 0.3, 0.05, 0, 0.12); k.box(C.granito2, 0.9, g0 - 0.2, 0.5, x + len / nBays / 2, 0, 0.1);
      for (let f = 0; f < 3; f++) { const y = g0 + 0.9 + f * fh; k.quad(C.piedra2, 2.2, 3.7, x, y + 1.7, 0.05); k.quad(R() < 0.45 ? k.lit : k.win, 1.5, 3.1, x, y + 1.6, 0.08); if (f < 2) { k.box(C.piedra2, 2.6, 0.2, 0.7, x, y - 0.25, 0.3); k.box(C.hierro, 2.5, 0.8, 0.06, x, y - 0.05, 0.62) } else k.box(C.piedra2, 2.4, 0.3, 0.4, x, y + 3.6, 0.15) }
      k.box(st, 0.6, H - g0, 0.35, x + len / nBays / 2, g0, 0.12);
    }
    k.box(C.piedra2, len + 0.4, 0.5, 0.9, 0, g0, 0.25); k.box(C.piedra2, len + 0.6, 0.9, 1.3, 0, H - 0.5, 0.4);
    for (let i = 0; i < len / 1.1; i++) k.box(C.piedra2, 0.3, 0.9, 0.3, -len / 2 + 0.5 + i * 1.1, H + 0.4, 0.5);
    k.box(C.piedra, len + 0.2, 0.25, 0.5, 0, H + 1.3, 0.5);
  };
  const dl = Math.hypot(16.5, 16), da = Math.atan2(16, 16.5);
  k.push(14.75, 0, 4, da); tramo(dl - 3, 5); k.pop(); k.push(-14.75, 0, 4, -da); tramo(dl - 3, 5); k.pop();
  k.push(23, 0, -16, PI / 2); tramo(24, 5); k.pop(); k.push(-23, 0, -16, -PI / 2); tramo(24, 5); k.pop(); k.push(0, 0, -28, PI); tramo(46, 9); k.pop();
  // mansarda de pizarra con buhardillas
  k.frustum(C.pizarra, 45, 23, 39, 16, 4.2, 0, H + 0.4, -16.5); k.prism(C.pizarra, [[-21, -5], [21, -5], [6, 9], [-6, 9]], 3.2, 0, H + 0.4, 0);
  for (let i = -3; i <= 3; i++) { k.box(C.piedra2, 1.5, 2.2, 1.4, i * 6, H + 0.9, -27.2); k.quad(k.win, 1, 1.4, i * 6, H + 2.0, -27.95, PI) }
  for (const s of [-1, 1]) for (let j = 0; j < 3; j++) k.box(C.piedra2, 1.4, 2.2, 1.5, s * 21.9, H + 0.9, -24 + j * 7);
  k.box(C.pizarra2, 37, 0.5, 14.5, 0, H + 4.6, -16.5); for (let i = -2; i <= 2; i++) { k.box(C.piedra2, 1.6, 1.6, 1.0, i * 8, H + 5.1, -19); k.box(C.teja, 1.2, 0.5, 0.7, i * 8, H + 6.7, -19) }
  // rotonda: basamento, columnas pareadas, grupos escultóricos, tambor y cúpula
  k.push(0, 0, 13);
  k.cyl(C.granito, 9.3, 9.3, g0, 0, 0, 0, 16); k.cyl(st, 8.6, 8.6, H - g0, 0, g0, 0, 16); k.cyl(C.piedra2, 10.2, 10.2, 0.7, 0, g0, 0, 16);
  k.arch(C.negro, 3.2, 5, 0, 0.1, 9.25, 0, 0.3); k.arch(k.lit, 2.6, 4.5, 0, 0.1, 9.35, 0, 0.3); k.box(C.piedra2, 4.6, 0.5, 1.6, 0, 5.4, 9.3);
  for (let i = 0; i < 7; i++) {
    const a = -PI * 0.62 + i * PI * 1.24 / 6;                                                          // de −112° a +112° en torno al frente
    for (const da2 of [-0.085, 0.085]) { const x = Math.sin(a + da2) * 9.5, z = Math.cos(a + da2) * 9.5; k.cyl(C.piedra, 0.5, 0.6, 12.2, x, g0 + 1.4, z, 8); k.box(C.piedra2, 1.3, 0.7, 1.3, x, g0 + 0.7, z, a); k.box(C.piedra2, 1.25, 0.5, 1.25, x, g0 + 13.6, z, a); k.cyl(C.oro, 0.66, 0.52, 0.6, x, g0 + 13.0, z, 8) }
    if (i < 6) { const b = a + PI * 1.24 / 12; for (let f = 0; f < 3; f++) { k.quad(C.piedra2, 2.0, 3.5, Math.sin(b) * 8.7, g0 + 3.0 + f * 4.5, Math.cos(b) * 8.7, b); k.quad(f === 1 ? k.win : k.lit, 1.3, 2.9, Math.sin(b) * 8.74, g0 + 2.9 + f * 4.5, Math.cos(b) * 8.74, b); if (f) k.box(C.piedra2, 2.3, 0.25, 0.6, Math.sin(b) * 8.8, g0 + 1.0 + f * 4.5, Math.cos(b) * 8.8, b) } }
    k.figura(C.blanco, Math.sin(a) * 9.4, H - 0.3, Math.cos(a) * 9.4, 1.7, a);
  }
  k.cyl(C.piedra2, 10.5, 10.3, 1.1, 0, g0 + 14.1, 0, 16); k.cyl(C.piedra, 10.9, 10.9, 0.4, 0, H - 0.7, 0, 16);
  k.cyl(st, 8.0, 8.4, 6.3, 0, H - 0.3, 0, 16);
  for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8; k.disc(C.oro, 1.05, 0.2, Math.sin(a) * 8.15, H + 3.9, Math.cos(a) * 8.15, a, 10); k.disc(k.lit, 0.75, 0.24, Math.sin(a) * 8.17, H + 3.9, Math.cos(a) * 8.17, a, 10) }
  k.cyl(C.piedra2, 8.9, 8.9, 0.6, 0, H + 6, 0, 16); k.cyl(C.oro, 8.3, 8.5, 0.5, 0, H + 6.6, 0, 16);
  const y0 = H + 7.1, prof = [[8.1, 0], [7.9, 1.6], [7.3, 3.4], [6.2, 5.2], [4.7, 6.8], [3.0, 8.0], [2.4, 8.4]];
  k.lathe(C.pizarra2, prof, 0, y0, 0, 16);
  for (let i = 0; i < 8; i++) { const a = i * PI / 4; for (let j = 0; j < prof.length - 1; j++) k.beam(C.oro, [Math.sin(a) * (prof[j][0] + 0.08), y0 + prof[j][1], Math.cos(a) * (prof[j][0] + 0.08)], [Math.sin(a) * (prof[j + 1][0] + 0.08), y0 + prof[j + 1][1], Math.cos(a) * (prof[j + 1][0] + 0.08)], 0.34, 0.2);
    const b = a + PI / 8; k.ball(C.oro, 0.5, Math.sin(b) * 7.6, y0 + 2.6, Math.cos(b) * 7.6, 1, 1.5, 0.4, 0, b); k.ball(C.oro, 0.36, Math.sin(b) * 5.6, y0 + 5.9, Math.cos(b) * 5.6, 1, 1.4, 0.5, 0, b) }
  k.cyl(C.oro, 2.9, 2.9, 0.45, 0, y0 + 8.4, 0, 12); k.cyl(C.piedra, 2.0, 2.2, 2.6, 0, y0 + 8.85, 0, 8); for (let i = 0; i < 8; i++) k.quad(k.lit, 0.7, 1.7, Math.sin(i * PI / 4 + PI / 8) * 2.02, y0 + 10.2, Math.cos(i * PI / 4 + PI / 8) * 2.02, i * PI / 4 + PI / 8);
  k.cyl(C.oro, 2.5, 2.5, 0.35, 0, y0 + 11.45, 0, 12); k.lathe(C.pizarra2, [[2.2, 0], [1.9, 0.9], [1.1, 1.7], [0.7, 2.0]], 0, y0 + 11.8, 0, 10); k.cyl(C.piedra, 0.7, 0.9, 1.2, 0, y0 + 13.8, 0, 8);
  // victoria alada de bronce oscuro
  k.push(0, y0 + 15, 0, 0, 1.5);
  const br = k.m('#2c2f33', { metal: 0.4, rough: 0.5 });
  k.cyl(br, 0.2, 0.55, 1.5, 0, 0, 0, 6); k.box(br, 0.6, 0.7, 0.34, 0, 1.4, 0); k.ball(br, 0.24, 0, 2.3, 0.02);
  k.beam(br, [0.3, 1.95, 0], [0.75, 2.9, 0.25], 0.15); k.beam(br, [-0.3, 1.95, 0], [-0.7, 1.5, 0.35], 0.15); k.ring(C.oro, 0.22, 0.05, 0.8, 3.1, 0.28, 0, 8);
  for (const s of [-1, 1]) { k.beam(br, [s * 0.2, 1.9, -0.2], [s * 1.5, 3.3, -0.6], 0.12, 0.9); k.beam(br, [s * 1.5, 3.3, -0.6], [s * 2.3, 2.5, -0.9], 0.1, 0.7); k.beam(br, [s * 0.5, 1.9, -0.35], [s * 1.6, 2.0, -0.8], 0.1, 0.6) }
  k.pop();
  k.pop();
  // acera: farolas, plátanos y marquesina
  [[-27, 14], [27, 14], [-15, 26], [15, 26], [-27, -8], [27, -8]].forEach(([x, z]) => k.lamp(x, z));
  [[-26, 24], [26, 24], [-27, 2], [27, 2], [-27, -20], [27, -20]].forEach(([x, z], i) => k.pit(x, z, 0.9 + (i % 2) * 0.1));
  k.flores(-12, 26, 1.4, C.flor1); k.flores(12, 26, 1.4, C.flor2);
  return k.done();
}

// =====================================================================
// 4. CIBELES — fuente de la diosa en su carro de leones y palacio blanco de torres y pináculos
// =====================================================================
function torreCibeles(k, x, z, w, H, o = {}) {
  const st = C.piedra;
  k.push(x, 0, z);
  k.box(st, w, H, w, 0, 0, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(C.piedra2, 0.9, H + 1, 0.9, a * w / 2, 0, b * w / 2);
  k.box(C.piedra2, w + 1, 0.6, w + 1, 0, H, 0);
  // cuerpo de campanas con arcos y crestería
  const h2 = o.h2 || 5, w2 = w - 1.4;
  k.box(st, w2, h2, w2, 0, H + 0.6, 0);
  for (let r = 0; r < 4; r++) { k.push(0, 0, 0, r * PI / 2); const n = w > 8 ? 3 : 2; for (let i = 0; i < n; i++) k.arch(C.negro, w2 / n - 0.7, h2 - 1.2, -w2 / 2 + (i + 0.5) * w2 / n, H + 1, w2 / 2 + 0.02, 0, 0.12); k.pop() }
  k.box(C.piedra2, w2 + 0.8, 0.5, w2 + 0.8, 0, H + 0.6 + h2, 0);
  for (const a of [-1, 1]) for (const b of [-1, 1]) { k.box(st, 0.7, 2, 0.7, a * (w2 / 2), H + 1.1 + h2, b * (w2 / 2)); k.cone(st, 0.5, 2.4, a * (w2 / 2), H + 3.1 + h2, b * (w2 / 2), 4, PI / 4) }
  if (o.spire) { k.frustum(st, w2 - 1.2, w2 - 1.2, w2 - 2.6, w2 - 2.6, 3, 0, H + 1.1 + h2, 0); k.cone(C.piedra2, (w2 - 2.6) * 0.72, o.spire, 0, H + 4.1 + h2, 0, 4, PI / 4); k.ball(C.oro, 0.35, 0, H + 4.2 + h2 + o.spire, 0) }
  else { k.cone(C.piedra2, w2 * 0.5, 3, 0, H + 1.1 + h2, 0, 4, PI / 4) }
  k.pop();
}
function buildCibeles(T) {
  const k = new Kit(T), R = rng(53), st = C.piedra;
  k.box(C.losa, 133, 0.12, 59, 0, 0, 0); k.box(C.piedra2, 110, 0.14, 8, 0, 0, -2);
  // --- palacio ---
  const zc = -17.5;
  const ala = (x, w, H, d, z) => {
    k.push(x, 0, z);
    k.box(st, w, H, d, 0, 0, 0); k.box(C.piedraS, w + 0.3, 2, d + 0.3, 0, 0, 0); k.box(C.piedra2, w + 0.6, 0.5, d + 0.6, 0, H - 4.6, 0); k.box(C.piedra2, w + 0.8, 0.6, d + 0.8, 0, H, 0);
    const n = Math.round(w / 4.4);
    for (let i = 0; i < n; i++) {
      const wx = -w / 2 + (i + 0.5) * w / n;
      k.arch(C.piedra2, 2.9, H - 7.2, wx, 2, d / 2 + 0.05, 0, 0.14); k.arch(R() < 0.5 ? k.lit : k.win, 2.2, H - 7.8, wx, 2.2, d / 2 + 0.1, 0, 0.14);
      for (const q of [-0.8, 0.8]) { k.arch(C.negro, 1.1, 2.6, wx + q, H - 3.8, d / 2 + 0.05, 0, 0.1) }
      k.box(C.piedra2, 0.6, H, 0.5, wx + w / n / 2, 0, d / 2 + 0.15); k.box(st, 0.5, 1.4, 0.5, wx + w / n / 2, H + 0.6, d / 2); k.cone(st, 0.36, 1.6, wx + w / n / 2, H + 2, d / 2, 4, PI / 4);
      k.quad(k.win, 2.2, H - 8, wx, H / 2 - 1.5, -d / 2 - 0.03, PI);
    }
    k.box(C.piedra2, 0.6, H, 0.5, -w / 2, 0, d / 2 + 0.15);
    k.pop();
  };
  ala(0, 30, 24, 20, zc + 2);                                             // cuerpo central adelantado
  for (const s of [-1, 1]) { ala(s * 31.5, 27, 18, 18, zc); k.frustum(C.pizarra, 27, 16, 25, 8, 2.2, s * 31.5, 18.6, zc) }
  k.frustum(C.pizarra, 28, 18, 24, 9, 2.6, 0, 24.6, zc + 2);
  torreCibeles(k, 0, zc + 1, 9.5, 34, { h2: 6.5, spire: 4.5 });               // torre del reloj
  for (const s of [-1, 1]) { torreCibeles(k, s * 15, zc + 4, 6.4, 27, { h2: 4.5, spire: 3 }); torreCibeles(k, s * 48, zc + 1.5, 8.6, 22, { h2: 5 }) }
  for (let r = 0; r < 4; r++) { k.push(0, 0, zc + 1, r * PI / 2); k.disc(C.piedra2, 2.5, 0.3, 0, 30, 4.8, 0, 12); k.disc(C.blanco, 2.1, 0.36, 0, 30, 4.82, 0, 12); k.box(C.negro, 0.16, 1.5, 0.1, 0, 30, 5.02); k.box(C.negro, 1.1, 0.16, 0.1, 0.5, 29.95, 5.02); k.pop() }
  // portada: escalinata, tres grandes arcos, balcón y banderola arcoíris
  const zf = zc + 12;
  for (let i = 0; i < 5; i++) k.box(i % 2 ? C.piedra2 : C.piedraS, 24 + (4 - i) * 1.4, 0.32, 3 + (4 - i) * 0.8, 0, i * 0.32, zf + 1.5 + (4 - i) * 0.4);
  k.archWall(C.piedra2, 22, 12, 1.2, [{ x: -6.6, w: 4.4, h: 9 }, { x: 0, w: 5.2, h: 10.4 }, { x: 6.6, w: 4.4, h: 9 }], 0, 1.6, zf + 0.6);
  for (const x of [-6.6, 0, 6.6]) k.quad(k.lit, 5, 10, x, 6.6, zf + 0.2);
  k.box(C.piedra2, 23, 0.5, 2.2, 0, 13.6, zf + 0.6); for (let i = -10; i <= 10; i++) k.box(st, 0.3, 1, 0.3, i * 1.1, 14.1, zf + 1.5); k.box(st, 23, 0.2, 0.4, 0, 15.1, zf + 1.5);
  for (const x of [-11, -3.4, 3.4, 11]) { k.box(st, 0.9, 3, 0.9, x, 15.1, zf + 1.3); k.cone(st, 0.6, 2.6, x, 18.1, zf + 1.3, 4, PI / 4) }
  k.banner(0, 21.6, zf + 0.25, 7, 5.4);
  // --- fuente ---
  k.push(0, 0, 15.5);
  k.cyl(C.granito, 10.6, 10.9, 0.5, 0, 0, 0, 20); k.cyl(C.piedra2, 10.2, 10.4, 0.5, 0, 0.5, 0, 20); k.cyl(k.m(C.agua, { rough: 0.15, em: '#1c5f96', ei: 0.25 }), 9.6, 9.6, 0.25, 0, 0.6, 0, 20);
  k.cyl(C.piedra2, 5.4, 5.8, 0.7, 0, 0.6, 0, 12); k.cyl(k.m('#5ab6e8', { rough: 0.15, em: '#1c5f96', ei: 0.25 }), 5.0, 5.0, 0.2, 0, 1.2, 0, 12);
  const mar = '#e9e5db', mar2 = '#d6d0c2';
  k.push(0, 1.2, 0, -PI / 4, 1.3);
  k.box(mar2, 3.6, 0.9, 7.6, 0, 0, -0.2); k.ball(mar2, 1.4, -1.2, 0.6, 2.6, 1, 0.6, 1); k.ball(mar2, 1.3, 1.1, 0.5, -3.2, 1, 0.6, 1); k.ball(mar2, 1.2, 1.5, 0.5, 1.6, 1, 0.6, 1.2);
  // carro
  k.box(mar, 2.2, 0.5, 2.8, 0, 1.5, -2.0); k.box(mar, 2.2, 1.5, 0.4, 0, 2.0, -3.3); for (const s of [-1, 1]) { k.box(mar, 0.3, 1.0, 2.6, s * 1.1, 2.0, -2.1); k.push(s * 1.45, 2.0, -2.1, PI / 2); k.disc(mar2, 1.15, 0.24, 0, 0, 0, 0, 10); k.disc(mar, 0.3, 0.4, 0, 0, 0, 0, 6); k.pop() }
  // diosa sentada con corona mural y cetro
  k.cyl(mar, 0.5, 0.95, 1.5, 0, 2.0, -2.3, 7); k.box(mar, 0.9, 1.1, 0.55, 0, 3.4, -2.4); k.ball(mar, 0.36, 0, 4.85, -2.35); k.cyl(mar2, 0.36, 0.33, 0.4, 0, 5.1, -2.35, 6);
  k.beam(mar, [0.5, 4.2, -2.3], [1.0, 3.5, -1.6], 0.24); k.beam(mar, [-0.5, 4.2, -2.3], [-0.9, 3.4, -1.7], 0.24); k.beam(C.oro, [1.0, 2.6, -1.6], [1.0, 5.2, -1.6], 0.1); k.box(mar, 0.7, 0.4, 1.3, 0, 2.6, -1.6);
  // dos leones tirando del carro
  for (const s of [-1, 1]) {
    k.push(s * 0.95, 0.9, 1.5);
    k.ball(mar, 1, 0, 1.3, 0, 0.5, 0.55, 1.35, 1); k.ball(mar, 0.72, 0, 1.75, 1.3, 1, 1.05, 0.9, 1); k.box(mar, 0.5, 0.48, 0.5, 0, 1.45, 1.95);
    for (const a of [-1, 1]) { k.beam(mar, [a * 0.3, 1.0, 0.9], [a * 0.32, 0, 1.1], 0.26); k.beam(mar, [a * 0.3, 1.0, -0.9], [a * 0.32, 0, -0.8], 0.26) }
    k.beam(mar, [0, 1.4, -1.3], [s * 0.5, 0.8, -1.9], 0.12); k.beam(mar2, [0, 1.6, -0.9], [0, 2.4, -2.6], 0.1);
    k.pop();
  }
  k.pop();
  // surtidores
  const jet = k.m('#dff3ff', { op: 0.7, rough: 0.2, em: '#bfe6ff', ei: 0.35 });
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, x = Math.cos(a) * 7.6, z = Math.sin(a) * 7.6; k.beam(jet, [x, 0.8, z], [x * 0.86, 2.6, z * 0.86], 0.16); k.beam(jet, [x * 0.86, 2.6, z * 0.86], [x * 0.74, 1.4, z * 0.74], 0.14) }
  for (const s of [-1, 1]) { k.cone(jet, 0.35, 5.5, s * 6.2, 0.8, s * -3.4, 5); k.cone(jet, 0.3, 4.2, s * 3.4, 0.8, s * 6.2, 5) }
  // corona de flores alrededor del vaso
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; k.ball([C.flor1, C.flor2, C.flor1, C.flor4][i % 4], 0.75, Math.cos(a) * 12.3, 0.45, Math.sin(a) * 12.3, 1, 0.55, 1) }
  k.cyl(C.cesped2, 13.1, 13.1, 0.3, 0, 0.02, 0, 24);
  k.pop();
  // jardines laterales, mástiles y farolas
  for (const s of [-1, 1]) {
    k.box(C.cesped, 11, 0.25, 40, s * 60.5, 0, -8); for (let j = 0; j < 4; j++) k.tree(s * 60.5, -24 + j * 10.5, 1.05 + (j % 2) * 0.15, j % 2 ? 3 : 0, 0.2);
    k.box(C.cesped, 26, 0.25, 12, s * 36, 0, 22); for (let j = 0; j < 3; j++) { k.flores(s * (27 + j * 9), 22, 2.2, [C.flor1, C.flor2, C.flor3][j], 0.25); if (j < 2) k.tree(s * (31.5 + j * 9), 24, 0.8, 2, 0.2) }
    k.flag(s * 20, 3.5, 12, s > 0 ? 0 : PI); k.bigLamp(s * 17, 24); k.bigLamp(s * 52, 6); k.lamp(s * 62, 22); k.lamp(s * 40, 6);
    k.bench(s * 30, 13.5, 0); k.bench(s * 42, 13.5, 0);
  }
  return k.done();
}

// =====================================================================
// 5. PUERTA DE ALCALÁ — tres arcos de medio punto y dos vanos adintelados en una glorieta ajardinada
// =====================================================================
function buildAlcala(T) {
  const k = new Kit(T), gr = '#c2bcb0', wh = C.blanco;
  k.box(C.losa, 59, 0.12, 59, 0, 0, 0);
  // glorieta: césped, paseo central y macizos de flores
  k.cyl(C.cesped, 28.5, 28.5, 0.22, 0, 0.05, 0, 28); k.box(C.arena, 46, 0.3, 13, 0, 0.02, 0); k.box(C.arena, 14, 0.3, 57, 0, 0.02, 0); k.cyl(C.arena, 14, 14, 0.3, 0, 0.02, 0, 20);
  for (let i = 0; i < 32; i++) { const a = i / 32 * TAU + 0.1, r = 24.5; if (Math.abs(Math.cos(a) * r) < 8 || Math.abs(Math.sin(a) * r) < 7.5) continue; k.ball([C.flor1, C.flor2, C.flor3, C.flor4][i % 4], 1.25, Math.cos(a) * r, 0.75, Math.sin(a) * r, 1, 0.5, 1) }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { k.flores(sx * 15, sz * 15, 3.2, sx * sz > 0 ? C.flor1 : C.flor2); k.ball(C.hojaD, 1.2, sx * 15, 1.3, sz * 15, 1, 1.2, 1); k.tree(sx * 20.5, sz * 20.5, 0.75, 2, 0.2) }
  // cuerpo de la puerta
  const W = 40, D = 8, H = 14.6;
  const fs = new T.Shape(); fs.moveTo(-6.8, 0); for (let i = 0; i <= 8; i++) { const a = PI - PI * i / 8; fs.lineTo(Math.cos(a) * 6.8, Math.sin(a) * 2.2) } fs.closePath();
  const fronton = new T.ExtrudeGeometry(fs, { depth: 1.0, bevelEnabled: false }).translate(0, 0, -0.5);
  const holes = [{ x: -15.5, w: 3.8, h: 7.6, flat: true }, { x: -8, w: 5.2, h: 10.6 }, { x: 0, w: 5.2, h: 10.6 }, { x: 8, w: 5.2, h: 10.6 }, { x: 15.5, w: 3.8, h: 7.6, flat: true }];
  k.archWall(gr, W, H, D, holes, 0, 0.3, 0, 0, 8);
  k.box(C.granito2, W + 0.8, 1.2, D + 0.8, 0, 0.3, 0);                                                    // zócalo (se recorta abajo con los vanos pintados)
  holes.forEach(h => k.box(C.arena, h.w, 1.25, D + 1, h.x, 0.3, 0));
  for (const s of [-1, 1]) {                                                                              // dos caras iguales
    k.push(0, 0, 0, s > 0 ? 0 : PI);
    const zf = D / 2;
    [-18.7, -12.1, -4, 4, 12.1, 18.7].forEach((x, i) => {
      const dbl = i === 0 || i === 5;
      k.box(C.granito2, 2.0, 1.6, 1.3, x, 0.3, zf + 0.4); k.cyl(wh, 0.52, 0.6, 9.6, x, 1.9, zf + 0.5, 8); k.box(wh, 1.5, 0.5, 1.4, x, 11.5, zf + 0.45); k.cyl(wh, 0.75, 0.55, 0.5, x, 11.0, zf + 0.5, 8);
      if (dbl) k.box(wh, 0.9, 10.1, 0.3, x, 1.9, zf + 0.05);
    });
    [-8, 0, 8].forEach(x => { k.box(wh, 1.0, 1.3, 0.5, x, 10.4, zf + 0.1); k.ball(wh, 0.5, x, 11.1, zf + 0.4); k.ring(wh, 2.85, 0.22, x, 8.3, zf + 0.06, 0, 8, false, PI) });
    [-15.5, 15.5].forEach(x => { k.box(wh, 4.6, 0.4, 0.5, x, 8.1, zf + 0.1); k.quad(wh, 3.4, 2.0, x, 10.2, zf + 0.03); k.ball(wh, 0.6, x - 0.7, 10.2, zf + 0.25, 1.4, 0.7, 0.5); k.ball(wh, 0.6, x + 0.7, 10.2, zf + 0.25, 1.4, 0.7, 0.5) });
    k.box(wh, W + 1.2, 0.5, 1.2, 0, 12.0, zf + 0.3); k.box(gr, W + 0.6, 1.3, 0.6, 0, 12.5, zf + 0.1); k.box(wh, W + 2, 0.7, 1.7, 0, 13.8, zf + 0.5);
    // ático central con frontón curvo y escudo
    k.quad(wh, 9.5, 2.8, 0, 17.0, 2.93); k.quad(C.granitoD, 8.6, 2.0, 0, 17.0, 2.96); for (const a of [-1, 1]) k.box(wh, 0.8, 4.2, 0.4, a * 5.9, 15.0, 2.85);
    k.put(wh, fronton, 0, 19.8, 2.5);
    k.disc(wh, 1.5, 0.5, 0, 21.2, 3.05, 0, 10); k.disc(C.oro, 1.0, 0.6, 0, 21.2, 3.1, 0, 8); k.ball(wh, 0.55, 0, 22.9, 2.9, 1.3, 0.8, 0.8);
    for (const a of [-1, 1]) { k.beam(wh, [a * 1.4, 21.0, 3.0], [a * 3.4, 20.3, 3.0], 0.7, 0.5); k.figura(wh, a * 5.6, 19.8, 2.4, 1.2, a * 0.4) }
    // trofeos y niños sobre la cornisa de los laterales
    for (const x of [-17, -11, 11, 17]) { k.box(wh, 1.6, 0.6, 1.3, x, 14.5, 2.4); k.ball(wh, 0.8, x, 15.8, 2.4, 0.9, 1.1, 0.7); k.ball(wh, 0.42, x, 17.0, 2.4); k.beam(wh, [x - 0.4, 15.7, 2.4], [x - 1.2, 16.6, 2.4], 0.2); k.beam(wh, [x + 0.4, 15.7, 2.4], [x + 1.2, 16.6, 2.4], 0.2) }
    k.pop();
  }
  k.box(gr, W, 1.0, D - 1.5, 0, 14.5, 0);
  k.box(gr, 13, 4.2, D - 2.2, 0, 15.0, 0); k.box(wh, 14, 0.6, D - 1, 0, 19.2, 0);
  // focos de suelo y farolas
  const foco = k.m('#fff0c0', { night: true, em: '#ffd890' });
  for (const sz of [-1, 1]) for (let i = -3; i <= 3; i++) k.box(foco, 0.7, 0.3, 0.5, i * 6.2 + 3.1 * (i < 0 ? 1 : i > 0 ? -1 : 0) * 0, 0.3, sz * 7.2);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { k.bigLamp(sx * 9.5, sz * 12.5); k.lamp(sx * 26, sz * 9) }
  return k.done();
}

// =====================================================================
// 6. ESTANQUE DEL RETIRO — columnata en hemiciclo, monumento ecuestre, escalinata con leones y barcas
// =====================================================================
function barca(k, x, z, ry, col) {
  k.push(x, 0.42, z, ry);
  k.frustum(C.blanco, 1.0, 3.0, 1.5, 3.8, 0.55, 0, 0, 0); k.frustum(col, 1.02, 3.02, 1.52, 3.82, 0.3, 0, 0, 0); k.box(C.madera, 1.2, 0.08, 0.4, 0, 0.4, 0.5); k.box(C.madera, 1.1, 0.08, 0.4, 0, 0.4, -0.8);
  k.cone(C.blanco, 0.72, 1.1, 0, 0.28, 2.0, 4, PI / 4); k.cone(col, 0.5, 0.5, 0, 0.0, 1.95, 4, PI / 4);
  for (const s of [-1, 1]) { k.beam(C.maderaD, [s * 0.7, 0.6, 0.2], [s * 2.3, 0.15, -0.5], 0.07); k.box(C.maderaD, 0.26, 0.04, 0.6, s * 2.4, 0.1, -0.6, s * 0.3) }
  k.pop();
}
function buildRetiro(T) {
  const k = new Kit(T), R = rng(77), st = C.piedra;
  k.box(C.arena, 133, 0.12, 133, 0, 0, 0);
  // estanque: bordillo de piedra, barandilla y lámina de agua
  const px = 48, z0 = -14, z1 = 53, pcz = (z0 + z1) / 2, pd = z1 - z0;
  k.box(C.granito, px * 2 + 3, 0.55, pd + 3, 0, 0, pcz); k.box(k.m(C.agua, { rough: 0.12, em: '#134f86', ei: 0.22 }), px * 2, 0.6, pd, 0, 0, pcz);
  const baranda = (a, b) => { k.beam(C.hierro, [a[0], 1.45, a[1]], [b[0], 1.45, b[1]], 0.1); k.beam(C.hierro, [a[0], 1.0, a[1]], [b[0], 1.0, b[1]], 0.06); const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 4); for (let i = 0; i <= n; i++) k.box(C.hierro, 0.12, 0.95, 0.12, a[0] + (b[0] - a[0]) * i / n, 0.55, a[1] + (b[1] - a[1]) * i / n) };
  baranda([-px - 1, z1 + 1], [px + 1, z1 + 1]); baranda([-px - 1, z0 - 1], [-px - 1, z1 + 1]); baranda([px + 1, z0 - 1], [px + 1, 10]); baranda([px + 1, 30], [px + 1, z1 + 1]); baranda([-px - 1, z0 - 1], [-16, z0 - 1]); baranda([16, z0 - 1], [px + 1, z0 - 1]);
  // --- monumento ---
  const mz = -34;
  // plataforma y escalinata que baja al agua
  k.box(C.piedra2, 64, 1.2, 26, 0, 0, mz - 2); k.box(C.piedraS, 66, 0.5, 28, 0, 0, mz - 2);
  for (let i = 0; i < 6; i++) k.box(i % 2 ? C.piedra2 : C.piedra, 30 - i * 0.6, 1.2 - i * 0.2, 1.3, 0, 0, mz + 11.6 + i * 1.3);
  k.box(C.piedra2, 30, 0.75, 7, 0, 0, z0 + 2.2);
  for (const sx of [-1, 1]) { k.box(st, 3, 2.2, 4.6, sx * 16.5, 0, mz + 13.5); k.leon(C.piedra2, sx * 16.5, 2.2, mz + 13.3, 1.5, 0); k.box(st, 2.6, 1.9, 4.2, sx * 9, 0.6, z0 + 2.0); k.leon(C.bronce, sx * 9, 2.5, z0 + 1.8, 1.35, 0) }
  // hemiciclo de doble columnata
  const cz = mz + 8, RO = 30, RI = 26.4, N = 19;
  const pt = (r, a) => [Math.cos(a) * r, cz - Math.sin(a) * r];
  for (let i = 0; i < N; i++) {
    const a = PI * i / (N - 1), a2 = PI * (i + 1) / (N - 1), ry = a - PI / 2;
    for (const r of [RO, RI]) { const p = pt(r, a); k.cyl(st, 0.5, 0.58, 7.2, p[0], 2.0, p[1], 7); k.box(C.piedra2, 1.3, 0.8, 1.3, p[0], 1.2, p[1], ry); k.box(C.piedra2, 1.3, 0.45, 1.3, p[0], 9.2, p[1], ry) }
    if (i < N - 1) {
      const am = (a + a2) / 2, pm = pt((RO + RI) / 2, am), L = 2 * (RO + 0.9) * Math.sin(PI / (N - 1) / 2) + 0.15;
      k.box(C.piedra, L, 1.3, RO - RI + 1.9, pm[0], 9.65, pm[1], am - PI / 2); k.box(C.piedra2, L + 0.1, 0.4, RO - RI + 2.6, pm[0], 10.95, pm[1], am - PI / 2);
      const pb = pt(RI - 0.9, am); k.box(C.piedra, 2 * (RI - 0.9) * Math.sin(PI / (N - 1) / 2), 0.9, 0.25, pb[0], 11.35, pb[1], am - PI / 2);
      const po = pt(RO + 1.0, am); k.box(C.piedraS, L + 0.2, 2.0, 0.6, po[0], 0, po[1], am - PI / 2);                  // zócalo trasero
      if (i % 3 === 1) { const ps = pt((RO + RI) / 2, am); k.figura(C.bronce, ps[0], 11.35, ps[1], 1.5, am - PI / 2 + PI) }
    }
  }
  // pabellones de los extremos con grupos escultóricos
  for (const sx of [-1, 1]) {
    const x = sx * (RO + RI) / 2;
    k.box(st, 8, 9.6, 8, x, 1.2, cz + 2); k.box(C.piedra2, 9, 0.8, 9, x, 10.8, cz + 2); k.box(st, 6.5, 1.6, 6.5, x, 11.6, cz + 2); k.box(C.piedra2, 7.2, 0.4, 7.2, x, 13.2, cz + 2);
    k.arch(C.piedraS, 3.6, 7, x, 1.6, cz + 6.05, 0, 0.2); k.arch(C.negro, 2.8, 6.4, x, 1.6, cz + 6.12, 0, 0.2);
    k.jinete(C.bronce, x, 13.6, cz + 2, 1.25, sx * -0.5); k.figura(C.bronce, x + sx * 2.2, 13.6, cz + 3.6, 1.4, 0);
    for (let i = 0; i < 4; i++) k.box(i % 2 ? C.piedra2 : st, 7, 1.2 - i * 0.3, 1.0, x, 0, cz + 6.5 + i);
  }
  // pedestal central con friso de bronce y estatua ecuestre
  k.push(0, 1.2, mz + 2);
  k.box(C.piedra2, 15, 1.0, 15, 0, 0, 0); k.box(st, 12.5, 1.0, 12.5, 0, 1.0, 0); k.frustum(st, 10.5, 10.5, 9, 9, 4.2, 0, 2, 0); k.box(C.piedra2, 9.8, 0.6, 9.8, 0, 6.2, 0);
  for (let r = 0; r < 4; r++) { k.push(0, 0, 0, r * PI / 2); k.quad(C.bronceD, 6.5, 2.6, 0, 4.1, 4.95, 0, -0.18); for (let i = -2; i <= 2; i++) k.ball(C.bronce, 0.55, i * 1.2, 4.0, 5.0, 0.8, 1.6, 0.4); k.figura(C.bronce, 5.4, 2.0, 5.4, 1.7, PI / 4); k.pop() }
  k.frustum(st, 6.6, 6.6, 5.4, 5.4, 12.5, 0, 6.8, 0);
  for (let r = 0; r < 4; r++) { k.push(0, 0, 0, r * PI / 2); k.box(C.piedra2, 1.0, 12.5, 0.4, -2.75, 6.8, 2.9); k.box(C.piedra2, 1.0, 12.5, 0.4, 2.75, 6.8, 2.9); k.quad(C.piedraS, 3.2, 7, 0, 13.5, 3.03, 0, -0.05); k.ring(C.bronce, 0.9, 0.2, 0, 17.4, 2.95, 0, 8); k.pop() }
  k.box(C.piedra2, 7.4, 0.8, 7.4, 0, 19.3, 0); k.ring(C.bronce, 4.0, 0.42, 0, 20.3, 0, 0, 12, true); k.box(st, 5.4, 1.6, 5.4, 0, 20.1, 0); k.box(C.piedra2, 6.2, 0.5, 6.2, 0, 21.7, 0); k.box(st, 3.2, 0.9, 5.2, 0, 22.2, 0);
  k.jinete(C.bronce, 0, 23.1, 0, 1.7, 0);
  k.pop();
  // --- barcas, embarcadero y patos ---
  const cols = [C.azul, '#2f8f6a', C.azul, '#c03a3a', C.azul, '#e0a52c'];
  [[-30, 8, 0.6], [-12, 22, 2.2], [14, 6, -0.8], [30, 30, 1.4], [-34, 40, -2.5], [4, 44, 0.3], [-18, 34, 3.8], [22, 46, -1.9], [36, 2, 2.9], [-4, 4, -0.2]].forEach(([x, z, r], i) => barca(k, x, z, r, cols[i % 6]));
  k.push(px + 1, 0, 20);
  k.box(C.madera, 9, 0.75, 18, 1.5, 0, 0); for (let i = -4; i <= 4; i++) k.box(C.maderaD, 9, 0.78, 0.1, 1.5, 0, i * 2); for (const z of [-8, 0, 8]) k.cyl(C.maderaD, 0.25, 0.25, 1.6, -2.6, 0, z, 6);
  k.box(C.blanco, 6, 3.2, 8, 4.5, 0.75, 0); k.frustum(C.verdeM, 7.6, 9.6, 3, 5, 2, 4.5, 3.95, 0); k.quad(k.lit, 1.2, 1.6, 1.48, 2.6, -2, -PI / 2); k.quad(k.lit, 1.2, 1.6, 1.48, 2.6, 2, -PI / 2); k.quad(C.maderaD, 1.2, 2.2, 1.48, 1.85, 0, -PI / 2);
  k.pop();
  barca(k, px - 4.2, 14, 0.1, C.azul); barca(k, px - 4.2, 19, -0.1, '#2f8f6a'); barca(k, px - 4.2, 24, 0.05, C.azul);
  const pato = (x, z, r) => { k.push(x, 0.6, z, r); k.ball(C.blanco, 0.32, 0, 0.1, 0, 0.8, 0.6, 1.2); k.ball(C.verdeM, 0.16, 0, 0.42, 0.3); k.box(C.flor2, 0.1, 0.06, 0.18, 0, 0.38, 0.5); k.pop() };
  [[-40, 20, 1], [-41, 21.2, 1.3], [-39, 22, 0.8], [10, 30, 3], [11.5, 31, 3.2], [-20, 50, 2]].forEach(p => pato(...p));
  const jet = k.m('#e6f6ff', { op: 0.7, rough: 0.2, em: '#bfe6ff', ei: 0.35 }); k.cone(jet, 0.7, 9, 0, 0.6, 36, 6); for (let i = 0; i < 6; i++) k.beam(jet, [0, 5, 36], [Math.cos(i) * 2.4, 0.7, 36 + Math.sin(i) * 2.4], 0.14);
  // --- paseo arbolado, parterres, bancos y farolas ---
  for (const sx of [-1, 1]) {
    k.box(C.cesped, 8, 0.25, 62, sx * 61.5, 0, 22); for (let j = 0; j < 8; j++) k.tree(sx * (59 + (j % 2) * 2.2), -6 + j * 8, 1.05 + R() * 0.2, j % 3 === 2 ? 1 : 3, 0.2);
    k.box(C.cesped, 24, 0.25, 22, sx * 53.5, 0, -52); for (let j = 0; j < 6; j++) k.tree(sx * (43 + (j % 3) * 8.5 + R() * 1.5), -58.5 + Math.floor(j / 3) * 12 + R() * 3, 1.05 + R() * 0.25, j % 2 ? 1 : 3, 0.2);
    k.box(C.cesped, 20, 0.25, 6, sx * 20, 0, -62.5); for (let j = 0; j < 3; j++) k.tree(sx * (12 + j * 8), -62.5, 0.85, 2, 0.2);
    for (let j = 0; j < 5; j++) { k.bench(sx * 53, 0 + j * 12, sx * -PI / 2, C.verdeM); k.lamp(sx * 55, 6 + j * 12) }
    k.bigLamp(sx * 22, mz + 17.5); k.flores(sx * 40, -22, 2.6, sx > 0 ? C.flor1 : C.flor3); 
  }
  k.box(C.cesped, 133, 0.25, 8, 0, 0, 62.5); for (let i = 0; i < 12; i++) k.tree(-59 + i * 10.7, 61, 1.0 + R() * 0.25, i % 4 === 3 ? 1 : 3, 0.2);
  for (let i = 0; i < 7; i++) k.bench(-42 + i * 14, 56.5, PI, C.verdeM);
  return k.done();
}

// =====================================================================
// 7. PLAZA MAYOR — plaza porticada de fachadas rojas, chapiteles de pizarra y estatua ecuestre
// =====================================================================
const PM = { XH: 64, ZH: 56, D: 11, A: 4.6, FH: 3.4, GH: 7.6, GW: 7 };
// Ala en marco local: X a lo largo, +Z hacia el interior de la plaza. gates: x de los pasos; skip: tramo ocupado por la casa de torres
function alaMayor(k, R, len, gates, pil, skip = 0) {
  const { D, A, FH, GH, GW } = PM, H = A + 3 * FH, zi = D / 2, zo = -D / 2, red = C.almagre, bd = D - 4.2;
  const cuts = gates.map(g => [g - GW / 2, g + GW / 2]); let x0 = -len / 2; const segs = [];
  cuts.forEach(c => { segs.push([x0, c[0]]); x0 = c[1] }); segs.push([x0, len / 2]);
  segs.forEach(([a, b]) => {
    const w = b - a, cx = (a + b) / 2;
    k.box(red, w, H - A, D, cx, A, 0); k.box('#5b4034', w, A, bd, cx, 0, zo + bd / 2); k.box(C.granito, w, 1.1, 0.3, cx, 0, zo - 0.05);
  });
  gates.forEach(g => {
    k.box(red, GW, H - GH, D, g, GH, 0);
    for (const z of [zo - 0.1, zi + 0.1]) k.archWall(C.granito, GW + 2.4, GH + 1.2, 0.7, [{ x: 0, w: GW - 1.2, h: GH - 0.5 }], g, 0, z, 0, 6);
    for (const s of [-1, 1]) k.box(C.granito2, 0.5, GH, D, g + s * (GW / 2 - 0.25), 0, 0);
  });
  k.box(C.granito, len, 0.5, 0.9, 0, A - 0.5, zi - 0.45); k.box(C.piedra2, len, 0.45, D + 0.7, 0, H, 0);
  const inGate = x => gates.some(g => Math.abs(x - g) < GW / 2 + 1.3);
  // soportales adintelados: pilares de granito
  const nP = Math.round(pil * 2 / 3.6), stp = pil * 2 / nP;
  for (let i = 0; i <= nP; i++) { const x = -pil + i * stp; if (inGate(x) || Math.abs(x) < skip) continue; k.box(C.granito, 0.85, A - 0.5, 0.85, x, 0, zi - 0.45) }
  // vanos interiores con balcón corrido y escaparates bajo el soportal
  for (let i = 0; i < nP; i++) {
    const x = -pil + (i + 0.5) * stp; if (inGate(x) || Math.abs(x) < skip) continue;
    k.quad(R() < 0.6 ? k.lit : k.win, 2.2, 2.6, x, 1.7, zi - 4.15);
    for (let f = 0; f < 3; f++) { const y = A + f * FH + 0.5, hh = f === 2 ? 1.8 : 2.4; k.quad(C.crema, 1.4, hh + 0.3, x, y + hh / 2 + 0.05, zi + 0.03); k.quad(R() < 0.35 ? k.lit : k.win, 1.0, hh, x, y + hh / 2, zi + 0.06) }
  }
  for (let f = 0; f < 3; f++) { const y = A + f * FH + 0.35; segs.forEach(([a, b]) => { const aa = Math.max(a, -pil), bb = Math.min(b, pil); if (bb - aa < 1) return; k.box(C.hierro, bb - aa, 0.1, 0.5, (aa + bb) / 2, y, zi + 0.25); k.box(C.hierro, bb - aa, 0.75, 0.05, (aa + bb) / 2, y + 0.1, zi + 0.5) }) }
  // vanos exteriores
  const nO = Math.round(len / 3.8);
  for (let i = 0; i < nO; i++) { const x = -len / 2 + (i + 0.5) * len / nO; if (inGate(x)) continue; k.quad(k.win, 1.3, 2.0, x, 2.6, zo - 0.04, PI); for (let f = 0; f < 3; f++) { const y = A + f * FH + 0.6; k.quad(R() < 0.3 ? k.lit : k.win, 1.1, 2.2, x, y + 1.15, zo - 0.04, PI) } }
  // tejado de pizarra con buhardillas
  k.gable(C.pizarra, D + 1, 3.6, len, 0, H + 0.45, 0, PI / 2);
  for (let i = 0; i < len / 9.4 - 1; i++) { const x = -len / 2 + 6 + i * 9.4; if (Math.abs(x) < skip) continue; for (const s of [-1, 1]) { k.box(C.crema, 1.3, 1.5, 1.8, x, H + 0.9, s * 3.6); k.box(C.pizarra2, 1.6, 0.25, 2.1, x, H + 2.4, s * 3.6); k.quad(k.win, 0.7, 0.9, x, H + 1.7, s * 4.52, s > 0 ? 0 : PI) } }
}
// Casa con dos torres de chapitel (Panadería con frescos / Carnicería), en el marco local del ala
function casaTorres(k, R, fresco) {
  const { D, A, FH } = PM, zi = D / 2, w = 34, H = A + 4 * FH + 0.6, col = fresco ? '#ecd9b0' : C.almagre;
  k.box(col, w, H - A, 8, 0, A, zi - 2.3); k.box(C.piedra2, w + 0.6, 0.5, 8.6, 0, H, zi - 2.3); k.box(C.granito, w, 0.6, 3.2, 0, A, zi + 0.25);
  k.archWall(C.granito, w, A + 0.1, 1.0, Array.from({ length: 9 }, (_, i) => ({ x: -13.6 + i * 3.4, w: 2.5, h: 3.9 })), 0, 0, zi + 1.2, 0, 6);
  const zf = zi + 1.72, fres = ['#c97b5a', '#8fa3b8', '#d9a441', '#b5674a', '#7f9a78', '#e6c9a0'];
  for (let i = 0; i < 9; i++) {
    const x = -13.6 + i * 3.4;
    for (let f = 0; f < 4; f++) {
      const y = A + 1.0 + f * FH, hh = f === 3 ? 1.6 : 2.3;
      k.quad(C.piedra, 1.4, hh + 0.3, x, y + hh / 2 + 0.05, zf); k.quad(R() < 0.5 ? k.lit : k.win, 1.0, hh, x, y + hh / 2, zf + 0.03);
      if (fresco && i < 8) { k.quad(fres[(i + f * 2) % 6], 1.1, 2.0, x + 1.7, y + 1.15, zf); k.ball(fres[(i + f + 3) % 6], 0.3, x + 1.7, y + 1.9, zf + 0.02, 1, 1, 0.2) }
    }
    if (i < 8) for (let f = 0; f < 3; f++) k.box(C.hierro, 3.4, 0.75, 0.06, x + 1.7, A + 0.9 + f * FH, zf + 0.5);
  }
  for (let f = 0; f < 3; f++) k.box(C.hierro, w - 1, 0.1, 0.55, 0, A + 0.85 + f * FH, zf + 0.26);
  // escudo central y frontón
  k.box(C.piedra, 5, 3.4, 0.5, 0, H - 3.6, zf + 0.1); k.disc(C.oro, 1.1, 0.3, 0, H - 1.9, zf + 0.4, 0, 8); k.gable(C.piedra2, 6, 1.6, 0.8, 0, H + 0.5, zf - 0.1); k.ball(C.oro, 0.3, 0, H + 2.3, zf - 0.1);
  k.gable(C.pizarra, 9, 3.4, w - 5, 0, H + 0.5, zi - 2.3, PI / 2);
  for (let i = -3; i <= 3; i++) if (i) { k.box(C.crema, 1.2, 1.3, 2.4, i * 3.6, H + 0.8, zi + 0.6); k.box(C.pizarra2, 1.5, 0.2, 2.7, i * 3.6, H + 2.1, zi + 0.6) }
  // torres con reloj y chapitel
  for (const s of [-1, 1]) {
    k.push(s * 17, 0, zi - 0.6);
    k.box(col, 5.6, H + 4.4 - A, 5.6, 0, A, 0); k.box(C.piedra2, 6.4, 0.5, 6.4, 0, H + 4.4, 0); k.box(C.granito, 5.8, 0.6, 5.8, 0, A, 0);
    for (const a of [-1, 1]) k.box(C.granito, 0.9, A, 0.9, a * 2.3, 0, 2.3);
    for (let f = 0; f < 5; f++) { k.quad(C.piedra, 1.5, 2.5, 0, A + 2.3 + f * FH, 2.83); k.quad(f % 2 ? k.lit : k.win, 1.05, 2.1, 0, A + 2.25 + f * FH, 2.86) }
    k.disc(C.blanco, 1.0, 0.2, 0, H + 3.0, 2.85, 0, 10); k.box(C.negro, 0.1, 0.7, 0.1, 0, H + 3.0, 3.0); k.box(C.negro, 0.5, 0.1, 0.1, 0.2, H + 3.0, 3.0);
    k.frustum(C.pizarra, 6.2, 6.2, 2.6, 2.6, 2.4, 0, H + 4.9, 0); k.box(C.pizarra2, 2.4, 1.6, 2.4, 0, H + 7.3, 0); k.cone(C.pizarra, 2.2, 6.5, 0, H + 8.9, 0, 4, PI / 4); k.ball(C.oro, 0.34, 0, H + 15.5, 0); k.cyl(C.oro, 0.04, 0.06, 1.6, 0, H + 15.6, 0, 4);
    k.pop();
  }
}
function buildMayor(T) {
  const k = new Kit(T), R = rng(97), { XH, ZH, D, A } = PM;
  k.box(C.losa2, 133, 0.12, 133, 0, 0, 0); k.box(C.adoquin, XH * 2 - D * 2 + 8, 0.16, ZH * 2 - D * 2 + 8, 0, 0, 0);
  for (let i = -4; i <= 4; i++) k.box(C.granito, 0.5, 0.18, ZH * 2 - D * 2, i * 11.5, 0, 0); for (let j = -3; j <= 3; j++) k.box(C.granito, XH * 2 - D * 2, 0.18, 0.5, 0, 0, j * 12.5);
  const wl = ZH * 2 - (D - 4.2) * 2;
  k.push(0, 0, -ZH + D / 2, 0); alaMayor(k, R, XH * 2, [-40, 40], XH - D + 0.4, 19); casaTorres(k, R, true); k.pop();
  k.push(0, 0, ZH - D / 2, PI); alaMayor(k, R, XH * 2, [-40, 40], XH - D + 0.4, 19); casaTorres(k, R, false); k.pop();
  k.push(-XH + D / 2, 0, 0, PI / 2); alaMayor(k, R, wl, [0], ZH - D + 0.4); k.pop();
  k.push(XH - D / 2, 0, 0, -PI / 2); alaMayor(k, R, wl, [0], ZH - D + 0.4); k.pop();
  // estatua ecuestre central con verja
  k.box(C.granito2, 9, 0.5, 11, 0, 0, 0); k.box(C.granito, 7, 0.5, 9, 0, 0.5, 0); k.frustum(C.piedra, 4.2, 6.4, 3.6, 5.8, 5.2, 0, 1, 0); k.box(C.piedra2, 4.6, 0.5, 6.8, 0, 6.2, 0); k.box(C.piedra2, 4.8, 0.6, 7, 0, 1, 0);
  k.quad(C.bronceD, 2.2, 2.4, 0, 3.9, 3.07, 0, -0.06); k.quad(C.bronceD, 2.2, 2.4, 0, 3.9, -3.07, PI, -0.06);
  k.jinete(C.bronce, 0, 6.7, -0.2, 1.75, 0);
  for (let i = 0; i < 16; i++) { const t = i / 16 * TAU, x = Math.cos(t) * 5.4, z = Math.sin(t) * 6.4; k.box(C.hierro, 0.1, 1.3, 0.1, x, 1, z); const t2 = (i + 1) / 16 * TAU; k.beam(C.hierro, [x, 2.1, z], [Math.cos(t2) * 5.4, 2.1, Math.sin(t2) * 6.4], 0.07) }
  // cuatro farolas monumentales con banco corrido
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { k.bigLamp(sx * 26, sz * 20, 0.45, 8); k.cyl(C.granito, 2.6, 2.8, 0.5, sx * 26, 0, sz * 20, 10) }
  // terrazas bajo sombrillas blancas
  for (let i = 0; i < 7; i++) for (const sz of [-1, 1]) { const x = -36 + i * 12; if (Math.abs(x) < 20 && sz < 0) continue; k.terraza(x - 2, sz * 37, C.blanco, i, true); k.terraza(x + 2, sz * 37, C.blanco, i + 1, true); if (i % 2) k.terraza(x, sz * 33.5, C.blanco, i + 2, true) }
  for (let j = -2; j <= 2; j++) if (j) for (const sx of [-1, 1]) { k.terraza(sx * 45, j * 12, '#f3e6c4', j, true); k.terraza(sx * 41.5, j * 12 + 2.5, '#f3e6c4', j + 1, true) }
  // exterior: plátanos y farolas en las aceras norte y sur
  for (let i = 0; i < 9; i++) for (const sz of [-1, 1]) { const x = -60 + i * 15; if (Math.abs(Math.abs(x) - 40) < 6) continue; k.pit(x, sz * 61.5, 1 + (i % 3) * 0.12); if (i % 2) k.lamp(x + 7.5, sz * 63) }
  return k.done();
}

// =====================================================================
// 8. TEMPLO DE DEBOD — templo egipcio con sus dos portales alineados sobre una lámina de agua
// =====================================================================
function portalEgipcio(k, z, h, wOut) {
  const a = C.arenisca, d = 3.2;
  for (const s of [-1, 1]) { k.frustum(a, (wOut - 3) / 2, d, (wOut - 3) / 2 - 0.35, d - 0.5, h, s * (1.5 + (wOut - 3) / 4), 0, z); for (let j = 0; j < 4; j++) k.quad(C.arenisca2, (wOut - 3) / 2 - 0.9, 0.9, s * (1.5 + (wOut - 3) / 4), 1.3 + j * 1.35, z + d / 2 - 0.06 - j * 0.045 * 1.35) }
  k.box(a, wOut - 0.5, 1.5, d - 0.5, 0, h, z); k.frustum(C.arenisca2, wOut - 0.3, d - 0.3, wOut + 0.9, d + 0.9, 1.0, 0, h + 1.5, z); k.box(a, wOut + 0.9, 0.25, d + 0.9, 0, h + 2.5, z);
  for (const s of [-1, 1]) { k.push(0, 0, z, s > 0 ? 0 : PI); k.disc(C.oro, 0.5, 0.15, 0, h + 0.75, d / 2 - 0.22, 0, 8); for (const q of [-1, 1]) k.beam(C.oro, [q * 0.5, h + 0.75, d / 2 - 0.2], [q * 2.3, h + 0.95, d / 2 - 0.2], 0.4, 0.08); k.pop() }
}
function buildDebod(T) {
  const k = new Kit(T), R = rng(131), a = C.arenisca;
  k.box(C.cesped, 59, 0.14, 59, 0, 0, 0);
  // explanada de piedra, lámina de agua y pasarela central
  k.box(C.losa, 46, 0.3, 57, 0, 0, 0.5); k.box(C.piedra2, 44, 0.55, 37, 0, 0, 9.5);
  const agua = k.m('#3a8fc8', { rough: 0.1, em: '#134f86', ei: 0.25 });
  for (const s of [-1, 1]) k.box(agua, 17.4, 0.6, 35, s * 12.3, 0, 9.5);
  k.box(C.piedra, 7, 0.8, 39, 0, 0, 9.5); k.box(C.piedra2, 34, 1.0, 21, 0, 0, -18.5);
  for (let i = 0; i < 2; i++) k.box(C.piedra, 7, 0.55 - i * 0.27, 0.5, 0, 0, 29.2 + i * 0.5);
  // templo: muros en talud, cornisa de gola, fachada de cuatro columnas
  k.push(0, 1.0, -19.5);
  const w = 13, d = 15, h = 7.2;
  k.frustum(a, w, d, w - 0.9, d - 0.9, h, 0, 0, 0);
  k.box(C.areniscaD, w - 0.7, 0.3, d - 0.7, 0, h, 0); k.frustum(C.arenisca2, w - 0.9, d - 0.9, w + 0.5, d + 0.5, 1.1, 0, h + 0.3, 0); k.box(a, w + 0.5, 0.3, d + 0.5, 0, h + 1.4, 0);
  const zf = d / 2;
  k.box(C.negro, w - 2.6, h - 1.2, 0.3, 0, 0, zf - 0.32);                                                  // sombra del pórtico
  [-4.4, -1.75, 1.75, 4.4].forEach(x => { k.cyl(a, 0.62, 0.7, h - 1.9, x, 0, zf - 0.1, 8); k.cyl(C.arenisca2, 1.0, 0.62, 0.9, x, h - 1.9, zf - 0.1, 8); k.box(a, 1.5, 0.4, 1.5, x, h - 1.0, zf - 0.1) });
  k.box(a, w - 0.4, 0.7, 1.7, 0, h - 0.6, zf - 0.15);
  [-3.08, 3.08].forEach(x => { k.box(a, 2.0, 3.4, 0.5, x, 0, zf - 0.1); k.box(C.arenisca2, 2.2, 0.45, 0.7, x, 3.4, zf - 0.1); for (let i = 0; i < 3; i++) k.quad(C.areniscaD, 0.4, 2.0, x - 0.6 + i * 0.6, 1.8, zf + 0.17) });
  k.box(a, 0.5, 4.6, 0.6, -1.3, 0, zf - 0.1); k.box(a, 0.5, 4.6, 0.6, 1.3, 0, zf - 0.1); k.box(a, 3.4, 0.8, 0.7, 0, 4.6, zf - 0.1); k.frustum(C.arenisca2, 3.4, 0.7, 3.9, 1.1, 0.5, 0, 5.4, zf - 0.1);
  k.disc(C.oro, 0.36, 0.12, 0, 5.0, zf + 0.28, 0, 8); for (const q of [-1, 1]) k.beam(C.oro, [q * 0.36, 5.0, zf + 0.28], [q * 1.5, 5.12, zf + 0.28], 0.3, 0.06);
  k.quad(k.m('#6b4a25', { night: true, em: '#ffb45a' }), 2.1, 4.5, 0, 2.3, zf - 0.14);                         // interior iluminado
  // relieves en los muros laterales y capilla adosada
  for (const s of [-1, 1]) for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) if (R() < 0.8) k.quad(C.arenisca2, 1.5, 1.5, s * (w / 2 - 0.1 - (1.4 + j * 2) * 0.062), 1.4 + j * 2, -5.5 + i * 2.2, s * PI / 2, -0.062);
  k.frustum(a, 5.5, 7, 5.0, 6.5, 4.6, -9, 0, -2); k.frustum(C.arenisca2, 5.0, 6.5, 5.9, 7.4, 0.8, -9, 4.6, -2); k.box(a, 5.9, 0.25, 7.4, -9, 5.4, -2); k.quad(C.negro, 1.4, 2.8, -9, 1.4, 1.52);
  k.pop();
  // los dos portales exentos sobre la pasarela
  portalEgipcio(k, 2.5, 6.4, 8.6); portalEgipcio(k, 17.5, 5.4, 7.6);
  for (const z of [2.5, 17.5]) k.box(a, 9.4, 0.25, 4.2, 0, 0.8, z);
  // focos, pinos piñoneros, cipreses, bancos y barandilla del mirador
  const foco = k.m('#ffe2a8', { night: true, em: '#ffc266' });
  for (const s of [-1, 1]) { for (const z of [-10, 2.5, 17.5]) k.box(foco, 0.5, 0.3, 0.5, s * 5.2, z < 0 ? 1.0 : 0.8, z < 0 ? -11 : z + 2.4); k.lamp(s * 22.5, 28); k.lamp(s * 22.5, -8) }
  [[-26.5, -24, 1.0, 1], [-26.5, -8, 0.9, 2], [-26.5, 6, 1.1, 1], [-26.5, 20, 0.9, 2], [26.5, -24, 1.1, 1], [26.5, -10, 0.9, 2], [26.5, 4, 1.0, 1], [26.5, 18, 0.85, 2], [-19, -26.5, 0.9, 2], [19, -26.5, 0.9, 2], [-26, 27, 1, 3], [26, 27, 1.05, 3]].forEach(([x, z, s, kd]) => k.tree(x, z, s, kd, 0.12));
  for (const s of [-1, 1]) { k.bench(s * 24.2, 12, s * -PI / 2, C.madera, 0.14); k.bench(s * 24.2, -2, s * -PI / 2, C.madera, 0.14) }
  return k.done();
}

// =====================================================================
// CIUDAD
// =====================================================================
export default {
  id: 'madrid',
  grid: [13, 13],
  sea: null,
  backdrop: 'mountains',
  sky: { day: ['#2f7fd6', '#c3e0f7'], dusk: ['#3d2f7a', '#ff9d5c'], night: ['#070a1f', '#1c2452'] },
  spawn: [6, 5],
  districts: [
    { id: 'moncloa', rect: [0, 0, 3, 6],
      style: { minH: 14, maxH: 30, palette: ['#e9d8b4', '#d9b98a', '#c9895f', '#f1e6cf', '#b9a184'], roof: 'flat', density: 0.72, neon: false, trees: 0.75, tree: 'pine', ground: '#a8a394' } },
    { id: 'malasana', rect: [4, 0, 8, 3],
      style: { minH: 12, maxH: 22, palette: ['#d98c5f', '#e3b565', '#c9553d', '#f0dfb8', '#9fb7a5', '#e3a48c'], roof: 'gable', density: 0.92, neon: true, trees: 0.35, tree: 'plane', ground: '#8f8c86' } },
    { id: 'salamanca', rect: [9, 0, 12, 4],
      style: { minH: 20, maxH: 34, palette: ['#efe6d2', '#e2d3b5', '#d6c3a0', '#f5efe2', '#c9b79a'], roof: 'mansard', density: 0.9, neon: false, trees: 0.6, tree: 'plane', ground: '#9a9690' } },
    { id: 'chueca', rect: [4, 4, 8, 6], pride: true,
      style: { minH: 13, maxH: 26, palette: ['#e3b565', '#b9452f', '#f0dfb8', '#e3a48c', '#d98c5f', '#c9743f'], roof: 'gable', density: 0.92, neon: true, trees: 0.45, tree: 'plane', ground: '#948f88' } },
    { id: 'austrias', rect: [0, 7, 8, 12],
      style: { minH: 11, maxH: 21, palette: ['#b9452f', '#d99f4e', '#e8cf9f', '#a8553a', '#e3b565'], roof: 'gable', density: 0.94, neon: false, trees: 0.25, tree: 'plane', ground: '#8d8780' } },
    { id: 'retiro', rect: [9, 5, 12, 12],
      style: { minH: 14, maxH: 28, palette: ['#f1e9d6', '#dfc9a3', '#c98b62', '#e9dcc0'], roof: 'mansard', density: 0.6, neon: false, trees: 0.9, tree: 'plane', ground: '#a39c8c' } },
  ],
  landmarks: [
    { id: 'plaza_chueca', block: [6, 5], size: [1, 1],
      solid: [[0, -24.5, 59, 10], [-13, 8.8, 4.2, 9, 1.2], [19, 3, 4.4, 4.4]],
      build: buildChueca },
    { id: 'plaza_zerolo', block: [5, 6], size: [1, 1],
      solid: [[0, -21, 22, 9], [-2, 20, 2, 1.2], [-24, -8, 4.2, 5.2], [9.5, 7, 0.8, 24, 0.6]],
      build: buildZerolo },
    { id: 'edificio_cupula', block: [6, 7], size: [1, 1],
      solid: [[0, -16, 46.5, 24.5], [0, 0, 34, 8], [0, 8, 20, 8], [0, 13.5, 16, 17]],
      build: buildCupula },
    { id: 'cibeles', block: [9, 6], size: [2, 1],
      solid: [[0, -17, 105, 20], [0, -6.5, 30, 6], [0, 15.5, 21.5, 21.5, 1.6]],
      build: buildCibeles },
    { id: 'puerta_alcala', block: [10, 4], size: [1, 1],
      solid: [[-18.7, 0, 2.8, 9], [-12.1, 0, 3.2, 9], [-4, 0, 3, 9], [4, 0, 3, 9], [12.1, 0, 3.2, 9], [18.7, 0, 2.8, 9]],
      build: buildAlcala },
    { id: 'estanque_retiro', block: [10, 8], size: [2, 2],
      solid: [[0, 19.5, 99, 70, 1.5], [0, -32, 15, 15], [-28.2, -24, 8, 8], [28.2, -24, 8, 8], [0, -55, 40, 5], [-24, -45, 5, 16], [24, -45, 5, 16], [53.5, 20, 6, 8]],
      build: buildRetiro },
    { id: 'plaza_mayor', block: [2, 9], size: [2, 2],
      solid: [[-53.75, -52.6, 20.5, 6.8], [0, -52.6, 73, 6.8], [53.75, -52.6, 20.5, 6.8], [-53.75, 52.6, 20.5, 6.8], [0, 52.6, 73, 6.8], [53.75, 52.6, 20.5, 6.8],
        [-60.6, -26.35, 6.8, 45.7], [-60.6, 26.35, 6.8, 45.7], [60.6, -26.35, 6.8, 45.7], [60.6, 26.35, 6.8, 45.7], [0, 0, 7, 9], [0, -47.5, 36, 3.5, 0.1]],
      build: buildMayor },
    { id: 'templo_debod', block: [1, 2], size: [1, 1],
      solid: [[0, -19.5, 13.5, 15.5], [-9, -21.5, 5.6, 7], [-2.9, 2.5, 2.9, 3.2], [2.9, 2.5, 2.9, 3.2], [-2.65, 17.5, 2.4, 3.2], [2.65, 17.5, 2.4, 3.2], [-12.3, 9.5, 17.4, 35, 0.7], [12.3, 9.5, 17.4, 35, 0.7]],
      build: buildDebod },
  ],
};
