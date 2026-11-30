// Buenos Aires — ciudad de «GAYFOLK: Pride City».
// Barrios: Palermo, Recoleta, Microcentro, Puerto Madero, San Telmo (Orgullo) y La Boca. Río de la Plata al este.
// Todo es procedural: cada landmark se arma con piezas sueltas que se fusionan en una malla por material.

const PI = Math.PI;

// ---------- cachés a nivel de módulo (se crean de forma perezosa) ----------
const C = { T: null, mats: new Map(), geos: new Map() };
function cache(T) { if (C.T !== T) { C.T = T; C.mats.clear(); C.geos.clear() } return C }

// Material estándar cacheado. o: r (rugosidad), m (metal), e (color emisivo nocturno), smooth, side2
function mat(T, color, o = {}) {
  const k = color + '|' + (o.r ?? .85) + '|' + (o.m ?? 0) + '|' + (o.e || '') + '|' + (o.smooth ? 1 : 0) + '|' + (o.side2 ? 1 : 0);
  const c = cache(T); let m = c.mats.get(k);
  if (!m) {
    m = new T.MeshStandardMaterial({ color, roughness: o.r ?? .85, metalness: o.m ?? 0, flatShading: !o.smooth });
    if (o.side2) m.side = T.DoubleSide;
    if (o.e) { m.emissive = new T.Color(o.e); m.emissiveIntensity = 0; m.userData.night = true }
    c.mats.set(k, m);
  }
  return m;
}
// Geometría cacheada (siempre sin índice, para poder fusionar)
function geo(T, key, make) {
  const c = cache(T); let g = c.geos.get(key);
  if (!g) { g = make(); if (g.index) g = g.toNonIndexed(); c.geos.set(key, g) }
  return g;
}

// ---------- «Obra»: acumula piezas y las fusiona por material ----------
class Obra {
  constructor(T) {
    this.T = T; this.parts = new Map(); this.st = [new T.Matrix4()];
    this._m = new T.Matrix4(); this._n = new T.Matrix3(); this._v = new T.Vector3(); this._p = new T.Vector3(); this._s = new T.Vector3(); this._q = new T.Quaternion(); this._e = new T.Euler();
  }
  // Pila de transformaciones (traslación + giro en Y) para montar piezas en su propio sistema local
  push(x = 0, y = 0, z = 0, ry = 0) { const T = this.T, m = new T.Matrix4().makeRotationY(ry); m.setPosition(x, y, z); this.st.push(this.st[this.st.length - 1].clone().multiply(m)); return this }
  pop() { this.st.pop(); return this }
  _put(m, g, M) {
    M.premultiply(this.st[this.st.length - 1]); this._n.getNormalMatrix(M);
    let p = this.parts.get(m); if (!p) this.parts.set(m, p = { pos: [], nor: [] });
    const a = g.attributes.position, b = g.attributes.normal, v = this._v;
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i).applyMatrix4(M); p.pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(b, i).applyMatrix3(this._n).normalize(); p.nor.push(v.x, v.y, v.z);
    }
  }
  add(m, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    this._q.setFromEuler(this._e.set(rx, ry, rz)); this._m.compose(this._p.set(x, y, z), this._q, this._s.set(sx, sy, sz)); this._put(m, g, this._m);
  }
  // Caja apoyada en y (base)
  box(m, w, h, d, x = 0, y = 0, z = 0, ry = 0) { const T = this.T; this.add(m, geo(T, 'box', () => new T.BoxGeometry(1, 1, 1)), x, y + h / 2, z, 0, ry, 0, w, h, d) }
  // Cilindro/tronco de cono apoyado en y
  cyl(m, rt, rb, h, x = 0, y = 0, z = 0, seg = 10, ry = 0) {
    const T = this.T, r = rb || rt, k = +(rt / r).toFixed(3) + (rb ? '' : 'i');
    const g = geo(T, 'cyl' + seg + '_' + k, () => rb ? new T.CylinderGeometry(rt / rb, 1, 1, seg) : new T.CylinderGeometry(1, 0, 1, seg));
    this.add(m, g, x, y + h / 2, z, 0, ry, 0, r, h, r);
  }
  // Disco vertical mirando a +Z (arcos de ventanas, óculos)
  disc(m, r, x, y, z, t = .12, seg = 10) { const T = this.T; this.add(m, geo(T, 'cyl' + seg + '_1', () => new T.CylinderGeometry(1, 1, 1, seg)), x, y, z, PI / 2, 0, 0, r, t, r) }
  sph(m, r, x, y, z, sy = 1, det = 1) { const T = this.T; this.add(m, geo(T, 'ico' + det, () => new T.IcosahedronGeometry(1, det)), x, y, z, 0, 0, 0, r, r * sy, r) }
  // Media esfera (cúpula) de radio r y altura h apoyada en y
  dome(m, r, h, x, y, z, seg = 12) { const T = this.T; this.add(m, geo(T, 'dome' + seg, () => new T.SphereGeometry(1, seg, 6, 0, PI * 2, 0, PI / 2)), x, y, z, 0, 0, 0, r, h, r) }
  // Tejado a dos aguas (prisma triangular) con cumbrera a lo largo de Z, apoyado en y
  gable(m, w, h, d, x = 0, y = 0, z = 0, ry = 0) {
    const T = this.T, g = geo(T, 'gable', () => {
      const a = [-.5, 0, .5], b = [.5, 0, .5], c = [0, 1, .5], d2 = [-.5, 0, -.5], e = [.5, 0, -.5], f = [0, 1, -.5];
      const tri = [a, b, c, e, d2, f, a, c, f, a, f, d2, b, e, f, b, f, c, a, d2, e, a, e, b].flat();
      const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(tri, 3)); gg.computeVertexNormals(); return gg;
    });
    this.add(m, g, x, y, z, 0, ry, 0, w, h, d);
  }
  // Tubo entre dos puntos (cables, mástiles, ramas)
  tube(m, x1, y1, z1, x2, y2, z2, r1, r2 = r1, seg = 6) {
    const T = this.T, k = +(r2 / r1).toFixed(3), g = geo(T, 'cyl' + seg + '_' + k, () => new T.CylinderGeometry(r2 / r1, 1, 1, seg));
    const d = this._v.set(x2 - x1, y2 - y1, z2 - z1), L = d.length(); this._q.setFromUnitVectors(this._p.set(0, 1, 0), d.normalize());
    const M = new T.Matrix4().compose(new T.Vector3((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2), this._q, new T.Vector3(r1, L, r1)); this._put(m, g, M);
  }
  done(name) {
    const T = this.T, g = new T.Group(); g.name = name;
    this.parts.forEach((p, m) => {
      const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(p.pos, 3)); bg.setAttribute('normal', new T.Float32BufferAttribute(p.nor, 3)); bg.computeBoundingSphere();
      const mesh = new T.Mesh(bg, m); if (m.userData.night) mesh.userData.night = true; g.add(mesh);
    });
    return g;
  }
}

// Azar determinista (cada ciudad sale siempre igual)
function azar(s) { return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296 }

// ---------- piezas comunes ----------
// Losa del solar: sobresale 4 cm de la acera del motor para no parpadear
function suelo(k, m, w, d) { k.box(m, w, .3, d, 0, -.26, 0) }

function arbol(k, c, tipo, x, z, s = 1, giro = 0) {
  const tr = c('#6b4a34');
  if (tipo === 'cipres') { k.cyl(tr, .16 * s, .2 * s, 1 * s, x, 0, z, 5); k.cyl(c('#2f5d3f'), 0, 1.15 * s, 8.5 * s, x, .8 * s, z, 7); return }
  if (tipo === 'palma') {
    const v = c('#3f9a55'), v2 = c('#2f8046');
    k.tube(tr, x, 0, z, x + .35 * s, 4.5 * s, z, .3 * s, .22 * s); k.tube(tr, x + .35 * s, 4.5 * s, z, x + .15 * s, 9 * s, z, .22 * s, .17 * s);
    const g = geo(k.T, 'box', () => new k.T.BoxGeometry(1, 1, 1)), tx = x + .15 * s, ty = 9 * s;
    for (let i = 0; i < 8; i++) {
      const a = giro + i * PI / 4, t = i % 2 ? -.5 : -.15, L = (i % 2 ? 3.4 : 3) * s;
      k.add(i % 2 ? v2 : v, g, tx + Math.cos(t) * Math.cos(a) * L / 2, ty + Math.sin(t) * L / 2 + .2, z - Math.cos(t) * Math.sin(a) * L / 2, 0, a, t, L, .1 * s, .9 * s);
    }
    k.sph(v2, .5 * s, tx, ty, z); return;
  }
  const col = tipo === 'jacaranda' ? ['#a97be0', '#b991f0', '#9668d4'] : ['#5f9a3c', '#74ad48', '#4f8a35'];
  k.cyl(tr, .2 * s, .34 * s, 3.4 * s, x, 0, z, 6);
  k.tube(tr, x, 2.6 * s, z, x + 1.3 * s, 4.4 * s, z + .4 * s, .16 * s, .1 * s, 5); k.tube(tr, x, 2.6 * s, z, x - 1.1 * s, 4.6 * s, z - .6 * s, .16 * s, .1 * s, 5);
  const cs = Math.cos(giro), sn = Math.sin(giro), bl = [[0, 5.3, 0, 2.4], [1.6, 4.7, .6, 1.8], [-1.4, 4.9, -.8, 1.8], [.2, 6.5, -.3, 1.5]];
  bl.forEach((b, i) => k.sph(c(col[i % 3]), b[3] * s, x + (b[0] * cs - b[2] * sn) * s, b[1] * s, z + (b[0] * sn + b[2] * cs) * s, .8, 0));
}

function farola(k, c, x, z, h = 5, brazos = 1) {
  const fe = c('#2e3b36', { r: .5, m: .4 }), luz = c('#fff3d0', { e: '#ffd98a', r: .4 });
  k.cyl(fe, .2, .28, .6, x, 0, z, 6); k.cyl(fe, .08, .11, h, x, .6, z, 6);
  if (brazos === 1) { k.sph(luz, .4, x, h + .9, z, 1, 1); return }
  k.box(fe, 2.2, .1, .1, x, h + .2, z); k.sph(luz, .34, x - 1.1, h + .65, z, 1, 1); k.sph(luz, .34, x + 1.1, h + .65, z, 1, 1); k.sph(luz, .4, x, h + 1, z, 1, 1);
}

function banco(k, c, x, z, ry = 0) { const md = c('#7a5a3c'), fe = c('#2e3b36'); k.push(x, 0, z, ry); k.box(md, 2, .1, .55, 0, .45, 0); k.box(md, 2, .5, .08, 0, .6, -.28); k.box(fe, .1, .45, .5, -.8, 0, 0); k.box(fe, .1, .45, .5, .8, 0, 0); k.pop() }

// Fila de n ventanas en el plano z (mirando a +Z) repartidas entre x0 y x1. arco: remate de medio punto
function ventanas(k, vid, marco, x0, x1, n, y, z, w, h, arco = false) {
  for (let i = 0; i < n; i++) {
    const x = n === 1 ? (x0 + x1) / 2 : x0 + (x1 - x0) * i / (n - 1);
    if (marco) { k.box(marco, w + .5, h + .3, .14, x, y - .15, z); if (arco) k.disc(marco, w / 2 + .25, x, y + h, z, .14, 8) }
    k.box(vid, w, h, .16, x, y, z + .06); if (arco) k.disc(vid, w / 2, x, y + h, z + .06, .16, 8);
  }
}

function columna(k, m, r, h, x, y, z, seg = 8) { k.box(m, r * 2.7, .35, r * 2.7, x, y, z); k.cyl(m, r * .85, r, h - .8, x, y + .35, z, seg); k.box(m, r * 2.8, .45, r * 2.8, x, y + h - .45, z) }

// Bandera argentina en un mástil (franjas celeste-blanca-celeste con sol)
function bandera(k, c, x, y, z, h = 6, s = 1) {
  k.cyl(c('#d9d9d9', { m: .5, r: .4 }), .06 * s, .09 * s, h, x, y, z, 5);
  const ce = c('#74acdf'), bl = c('#ffffff');
  k.box(ce, 2.4 * s, .5 * s, .06, x + 1.25 * s, y + h - .5 * s, z); k.box(bl, 2.4 * s, .5 * s, .06, x + 1.25 * s, y + h - 1 * s, z); k.box(ce, 2.4 * s, .5 * s, .06, x + 1.25 * s, y + h - 1.5 * s, z);
  k.disc(c('#f6b40e'), .17 * s, x + 1.25 * s, y + h - .75 * s, z, .1, 8);
}

const ARCO = ['#e40303', '#ff8c00', '#ffed00', '#008026', '#24408e', '#732982'];

// ====================================================================
// 1. PLAZA DE MAYO — Pirámide de Mayo, pañuelos blancos y Casa Rosada (2×1 manzanas, 134×60 m)
// ====================================================================
function casaRosada(k, c) {
  const rosa = c('#f2a9ae'), rosa2 = c('#d9858e'), bl = c('#f8ebe6'), vid = c('#2d3b4d', { e: '#ffd27a', r: .3 }), osc = c('#3d2a33'), tej = c('#7d8791');
  const W = 52, D = 26, H = 15, F = D / 2;
  k.box(rosa2, W + .6, 1, D + .6, 0, 0, 0); k.box(rosa, W, H, D, 0, 1, 0);
  for (const y of [6.1, 11.1, 15.7]) k.box(bl, W + .5, .35, D + .5, 0, y, 0);
  // balaustrada de la azotea
  for (const s of [-1, 1]) { k.box(bl, W + .2, .8, .3, 0, 16.05, s * F); k.box(bl, .3, .8, D + .2, s * W / 2, 16.05, 0) }
  for (let i = 0; i < 26; i++) k.box(bl, .35, 1.15, .4, -W / 2 + 1 + i * 2, 16.05, F);
  // torreones de esquina con mansarda
  for (const s of [-1, 1]) {
    const x = s * (W / 2 - 3.3);
    k.box(rosa, 7, H + 3.2, 7, x, 1, F - 3); k.box(bl, 7.5, .4, 7.5, x, H + 4.2, F - 3); k.cyl(tej, 2.7, 4.95, 2.8, x, H + 4.6, F - 3, 4, PI / 4);
    k.cyl(bl, .06, .06, 2, x, H + 7.4, F - 3, 4);
    ventanas(k, vid, bl, x, x, 1, 1.6, F + .55, 1.8, 3, true); ventanas(k, vid, bl, x, x, 1, 7.2, F + .55, 1.6, 2.6, true); ventanas(k, vid, bl, x, x, 1, 12.2, F + .55, 1.4, 2.2); ventanas(k, vid, bl, x, x, 1, 16.6, F + .55, 1.2, 1.6, true);
  }
  // cuerpo central con el gran arco
  k.box(rosa, 13, H + 3.4, 5, 0, 1, F - .9); k.box(bl, 13.6, .45, 5.6, 0, H + 4.4, F - .9);
  k.box(bl, 7.6, 9.2, .3, 0, 1, F + 1.62); k.disc(bl, 3.8, 0, 10.2, F + 1.62, .3, 14);
  k.box(osc, 6.2, 9.2, .4, 0, 1, F + 1.7); k.disc(osc, 3.1, 0, 10.2, F + 1.7, .4, 14);
  for (const s of [-1, 1]) { k.box(bl, .9, 13.4, .5, s * 5.6, 1, F + 1.75); ventanas(k, vid, bl, s * 5.4, s * 5.4, 1, 14.8, F + 1.6, 1, 1.8, true) }
  ventanas(k, vid, bl, -2.4, 2.4, 3, 14.6, F + 1.6, 1.1, 2, true);
  k.box(rosa, 8, 1.6, 4, 0, H + 4.8, F - .9); k.gable(bl, 8.6, 1.8, 4.4, 0, H + 6.4, F - .9);
  bandera(k, c, 0, H + 7.6, F - .9, 7, 1.3);
  // ala izquierda: arquería, ventanas de arco con balcón y ático
  ventanas(k, osc, bl, -19.5, -9, 4, 1.4, F, 2, 3.2, true); ventanas(k, vid, bl, -19.5, -9, 4, 7.1, F, 1.5, 2.6, true); ventanas(k, vid, bl, -19.5, -9, 4, 12.1, F, 1.3, 2.2);
  for (let i = 0; i < 4; i++) k.box(bl, 2.4, .25, .7, -19.5 + i * 3.5, 6.75, F + .3);
  // ala derecha: logia con columnillas y el balcón
  ventanas(k, osc, bl, 9, 19.5, 4, 1.4, F, 2, 3.2, true);
  k.box(osc, 13.4, 3.6, .3, 14.25, 6.9, F + .02); for (let i = 0; i < 7; i++) k.cyl(bl, .2, .24, 3.6, 8 + i * 2.08, 6.9, F + .35, 6);
  k.box(bl, 14, .3, 1.1, 14.25, 6.6, F + .45); k.box(bl, 14, .25, .9, 14.25, 10.5, F + .4);
  ventanas(k, vid, bl, 9, 19.5, 4, 12.1, F, 1.3, 2.2);
  // laterales y trasera
  for (const [x, z, ry, n, a] of [[W / 2, 0, PI / 2, 5, 9], [-W / 2, 0, -PI / 2, 5, 9], [0, -F, PI, 12, 22]]) {
    k.push(x, 0, z, ry); ventanas(k, vid, bl, -a, a, n, 2, 0, 1.5, 2.8, true); ventanas(k, vid, bl, -a, a, n, 7.2, 0, 1.4, 2.6); ventanas(k, vid, bl, -a, a, n, 12.2, 0, 1.3, 2.2); k.pop();
  }
}

function piramideMayo(k, c) {
  const bl = c('#f6f3ec'), oro = c('#e8b93a', { m: .3, r: .5 }), fe = c('#2e3b36');
  k.box(bl, 9, .5, 9); k.box(bl, 7.4, .5, 7.4, 0, .5, 0); k.box(bl, 5.2, 3.2, 5.2, 0, 1, 0); k.box(bl, 5.9, .4, 5.9, 0, 4.2, 0); k.box(bl, 4.2, 1.2, 4.2, 0, 4.6, 0);
  k.cyl(bl, .75 * 1.414, 1.7 * 1.414, 9, 0, 5.8, 0, 4, PI / 4); k.box(bl, 2, .35, 2, 0, 14.8, 0);
  // estatua de la Libertad con lanza y gorro
  k.cyl(bl, .28, .6, 2.3, 0, 15.15, 0, 6); k.sph(bl, .34, 0, 17.75, 0); k.cyl(bl, 0, .3, .5, 0, 18, 0, 6); k.tube(bl, .7, 15.2, 0, .7, 18.9, 0, .05); k.box(bl, .9, .12, .12, .35, 16.6, 0);
  for (let i = 0; i < 4; i++) { const a = i * PI / 2; k.push(0, 0, 0, a); k.disc(oro, .62, 0, 2.7, 2.62, .1, 12); k.cyl(bl, .3, .2, .7, 2.2, 4.6, 2.2, 6); k.sph(bl, .3, 2.2, 5.5, 2.2); k.box(fe, 11, .08, .08, 0, .9, 5.5); for (let j = -2; j <= 2; j++) k.box(fe, .1, .9, .1, j * 2.75, 0, 5.5); k.pop() }
  // pañuelos blancos pintados en el suelo
  const g3 = geo(k.T, 'cyl3_1', () => new k.T.CylinderGeometry(1, 1, 1, 3));
  for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2 + .22, x = Math.cos(a) * 9.4, z = Math.sin(a) * 9.4; k.add(bl, g3, x, .08, z, 0, -a + PI / 2, 0, 1.05, .04, 1.05); k.cyl(bl, .5, .5, .05, x - Math.cos(a) * .25, .06, z - Math.sin(a) * .25, 8) }
}

function fuente(k, c, x, z, r = 4) {
  const p = c('#d9d2c2'), ag = c('#4aa3d8', { r: .15, m: .3, smooth: true });
  k.cyl(p, r, r + .3, .7, x, 0, z, 14); k.cyl(ag, r - .4, r - .4, .1, x, .66, z, 14);
  k.cyl(p, .45, .7, 2, x, .6, z, 8); k.cyl(p, 1.7, .5, .35, x, 2.5, z, 10); k.cyl(ag, 1.5, 1.5, .08, x, 2.82, z, 10); k.cyl(p, .2, .3, 1.1, x, 2.8, z, 6); k.cyl(p, .8, .25, .25, x, 3.8, z, 8); k.sph(ag, .35, x, 4.3, z, 1.6, 0);
}

function buildPlazaMayo(T) {
  const k = new Obra(T), c = (col, o) => mat(T, col, o);
  suelo(k, c('#dccfb6'), 134, 60);
  const cesped = c('#6fae52'), baldosa = c('#c9b58f'), seto = c('#3f7a3c');
  // canteros con borde de seto
  for (const [x0, x1] of [[-63, -37], [-7, 21]]) for (const s of [-1, 1]) { const w = x1 - x0, cx = (x0 + x1) / 2; k.box(seto, w + .8, .22, 17.8, cx, .04, s * 18.5); k.box(cesped, w, .3, 17, cx, .04, s * 18.5); k.box(c(s > 0 ? '#e85a9b' : '#f6b40e'), w - 6, .5, 1, cx, .04, s * 11.2); k.box(c('#b991f0'), w - 6, .5, 1, cx, .04, s * 25.6) }
  // paseo central y ronda de la Pirámide
  k.box(baldosa, 96, .03, 7, -15, .04, 0); k.cyl(baldosa, 12.5, 12.5, .04, -22, .04, 0, 28); k.cyl(c('#b9876a'), 10.6, 10.6, .03, -22, .07, 0, 28);
  k.push(-22, .08, 0); piramideMayo(k, c); k.pop();
  fuente(k, c, -50, 0, 4.2);
  // monumento ecuestre frente a la casa de gobierno
  k.push(8, .04, 0, -PI / 2);
  const gr = c('#b9a892'), br = c('#4d5a4a', { m: .3, r: .5 });
  k.box(gr, 5, .6, 7); k.box(gr, 2.6, 4.2, 4.6, 0, .6, 0); k.box(gr, 3, .3, 5, 0, 4.8, 0);
  k.box(br, .9, 1.1, 2.6, 0, 6.4, 0); for (const [x, z] of [[-.3, 1], [.3, 1], [-.3, -1], [.3, -1]]) k.box(br, .22, 1.3, .22, x, 5.1, z);
  k.tube(br, 0, 7.2, 1.1, 0, 8.4, 1.9, .38, .28); k.box(br, .4, .45, .9, 0, 8.2, 2.1); k.tube(br, 0, 7.2, -1.3, 0, 6.3, -1.9, .1, .05);
  k.cyl(br, .3, .36, 1.3, 0, 7.4, -.1, 6); k.sph(br, .3, 0, 9, -.1); k.tube(br, .4, 7.6, .2, .5, 11.4, .5, .05); k.box(c('#74acdf'), .06, .9, 1.4, .5, 10.4, -.2);
  k.pop();
  // palmeras, jacarandás y tipas
  for (const s of [-1, 1]) {
    for (const x of [-60, -40, -4, 18]) arbol(k, c, 'palma', x, s * 12.5, 1, x);
    [-56, -47, 0, 9].forEach((x, i) => arbol(k, c, (i + (s > 0)) % 2 ? 'tipa' : 'jacaranda', x, s * 22.5, 1, x * .7));
    arbol(k, c, 'jacaranda', -33, s * 23, .95, 1); arbol(k, c, 'jacaranda', -11, s * 23, .95, 2); arbol(k, c, 'palma', 28, s * 20, 1.05, 1);
    // farolas con banderola arcoíris (la Marcha del Orgullo parte de aquí)
    for (const x of [-58, -40, -4, 14]) { farola(k, c, x, s * 5.2, 5, 3); ARCO.forEach((col, i) => k.box(c(col), .9, .42, .06, x + .55, 4.6 - i * .42, s * 5.2)) }
    banco(k, c, -31, s * 11.5, s > 0 ? PI : 0); banco(k, c, -13, s * 11.5, s > 0 ? PI : 0);
  }
  // reja baja ante la fachada
  const fe = c('#2e3b36'); for (const s of [-1, 1]) { k.box(fe, .12, 1.3, 20, 31.5, .04, s * 17); for (let i = 0; i <= 10; i++) k.box(fe, .2, 1.6, .2, 31.5, .04, s * (7 + i * 2)) }
  k.push(49, .04, 0, -PI / 2); casaRosada(k, c); k.pop();
  return k.done('plazamayo');
}

// ====================================================================
// 2. OBELISCO — aguja blanca en la avenida anchísima (60×60 m)
// ====================================================================
function buildObelisco(T) {
  const k = new Obra(T), c = (col, o) => mat(T, col, o);
  suelo(k, c('#cfc8bb'), 60, 60);
  const asf = c('#3c3f47'), bl = c('#f4f2ec'), raya = c('#f0efe8'), cesped = c('#6fae52');
  // carriles de la avenida a ambos lados de la plazoleta
  for (const s of [-1, 1]) {
    k.box(asf, 10, .03, 60, s * 24, .04, 0);
    for (const dx of [-1.7, 1.7]) for (let z = -21; z <= 21; z += 6) k.box(raya, .16, .02, 3, s * 24 + dx, .07, z);
    for (const e of [-1, 1]) for (let q = -4; q <= 4; q++) k.box(raya, .55, .02, 3.4, s * 24 + q * 1.05, .07, e * 27.4);
    k.box(c('#b9b2a4'), .5, .22, 60, s * 18.8, .04, 0);
  }
  // plazoleta elíptica
  const cy = geo(T, 'cyl28_1', () => new T.CylinderGeometry(1, 1, 1, 28));
  k.add(cesped, cy, 0, .1, 0, 0, 0, 0, 17.5, .12, 28.5); k.add(c('#e3dccb'), cy, 0, .13, 0, 0, 0, 0, 10.5, .12, 15);
  // canteros con la escarapela (celeste, blanco y sol)
  for (const s of [-1, 1]) { k.cyl(c('#74acdf'), 4.2, 4.4, .35, 0, .14, s * 21, 16); k.cyl(c('#ffffff'), 2.8, 2.8, .42, 0, .14, s * 21, 14); k.cyl(c('#f6b40e'), 1.2, 1.2, .5, 0, .14, s * 21, 10) }
  // el obelisco: basamento, fuste y ápice
  k.box(bl, 9.6, .5, 9.6, 0, .18, 0); k.box(bl, 7.6, .5, 7.6, 0, .68, 0);
  k.cyl(bl, 1.75 * 1.414, 3.4 * 1.414, 63, 0, 1.18, 0, 4, PI / 4); k.cyl(bl, 0, 1.75 * 1.414, 4.4, 0, 64.18, 0, 4, PI / 4);
  const osc = c('#39424f'), luz = c('#fff6da', { e: '#ffe9a8' });
  k.box(osc, 1.3, 2.4, .2, 0, 1.18, 3.36); k.box(bl, 1.7, .25, .3, 0, 3.6, 3.3);
  for (let i = 0; i < 4; i++) { k.push(0, 0, 0, i * PI / 2); k.box(osc, .6, .9, .2, 0, 62, 1.72); k.box(luz, .9, .25, .5, 0, .2, 6.4); k.pop() }
  // cadena baja, mástiles, farolas y árboles
  const fe = c('#2e3b36');
  for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; k.cyl(fe, .12, .14, .8, Math.cos(a) * 8.4, .2, Math.sin(a) * 8.4, 6) }
  for (const s of [-1, 1]) {
    bandera(k, c, s * 6, .2, s * 9.5, 11, 1.6);
    farola(k, c, s * 15.6, 0, 6, 3); for (const e of [-1, 1]) { farola(k, c, s * 11.5, e * 19, 5.5, 1); arbol(k, c, 'jacaranda', s * 12.2, e * 11.5, .95, s + e); banco(k, c, s * 8.6, e * 9.6, s * e > 0 ? -PI / 4 * s : PI / 4 * s + PI) }
  }
  return k.done('obelisco');
}

// ====================================================================
// 3. CONGRESO — palacio con cúpula verde (1×2 manzanas; fachada al este)
// ====================================================================
function buildCongreso(T) {
  const k = new Obra(T), c = (col, o) => mat(T, col, o);
  suelo(k, c('#d5cdbd'), 60, 134);
  k.push(0, .04, 0, PI / 2);   // sistema local: ancho en X (134), fachada hacia +Z
  const s1 = c('#e2ddd0'), s2 = c('#c9c3b4'), verde = c('#62ad97', { r: .6 }), verde2 = c('#4f9a85', { r: .6 }), br = c('#3f6659', { m: .2, r: .6 }), vid = c('#2d3b4d', { e: '#ffd27a', r: .3 }), tej = c('#8d9399'), cesped = c('#6fae52');
  // cuerpo y basamento almohadillado
  k.box(s2, 108.6, 4, 26.6, 0, 0, -15); k.box(s1, 108, 13, 26, 0, 4, -15); k.box(s1, 109.4, .6, 27.4, 0, 16.6, -15); k.box(s1, 108, 1.3, 26, 0, 17.2, -15);
  for (let i = 0; i < 4; i++) k.box(s1, 108.4, .12, 26.4, 0, .9 + i * .9, -15);
  // alas: pilastras, ventanales de arco y ático
  for (const s of [-1, 1]) {
    const a = s * 39.5, b = s * 14.5;
    ventanas(k, vid, null, a, b, 8, 1.2, -2, 1.4, 1.8); ventanas(k, vid, s2, a, b, 8, 5.6, -2, 1.6, 4.4, true); ventanas(k, vid, s2, a, b, 8, 12.6, -2, 1.4, 2.4);
    for (let i = 0; i < 9; i++) k.box(s1, .7, 12.4, .45, a + (b - a) * (i - .5) / 7, 4, -1.85);
    for (let i = 0; i < 5; i++) { const x = a + (b - a) * i / 4; k.cyl(s1, .28, .34, 1.1, x, 18.5, -2.4, 6); k.sph(s1, .3, x, 19.9, -2.4) }
    // pabellón de esquina con pórtico y frontón
    const x = s * 48;
    k.box(s1, 14, 17.5, 29, x, 0, -14.5); k.box(s2, 14.6, 4, 3, x, 0, .2);
    for (let i = 0; i < 4; i++) columna(k, s1, .55, 11.6, x - 5.1 + i * 3.4, 4, .9);
    k.box(s1, 15, 1.5, 2.6, x, 15.6, .4); k.gable(tej, 15, 3.4, 30.6, x, 17.1, -13.7); k.gable(s1, 14.6, 3.2, .4, x, 17.1, 1.55);
    ventanas(k, vid, s2, x - 3.4, x + 3.4, 3, 6, 0, 1.4, 4, true); ventanas(k, vid, null, x - 3.4, x + 3.4, 3, 11.8, 0, 1.2, 1.8);
    k.push(s * 55, 0, -14.5, s * PI / 2); ventanas(k, vid, s2, -10.5, 10.5, 6, 5.6, 0, 1.6, 4.4, true); ventanas(k, vid, s2, -10.5, 10.5, 6, 12.4, 0, 1.4, 2.4); ventanas(k, vid, null, -10.5, 10.5, 6, 1.2, 0, 1.4, 1.8); k.pop();
  }
  k.push(0, 0, -28, PI); ventanas(k, vid, s2, -50, 50, 22, 5.6, 0, 1.6, 4.4, true); ventanas(k, vid, s2, -50, 50, 22, 12.4, 0, 1.4, 2.4); k.pop();
  // cuerpo central, escalinata y pórtico de seis columnas
  k.box(s1, 27, 21, 30, 0, 0, -13); k.box(s1, 28, .7, 31, 0, 20.6, -13);
  for (let i = 0; i < 6; i++) { const f = 18.5 - i * 1.7; k.box(i % 2 ? s2 : s1, 25, .7, f - 2, 0, i * .7, (f + 2) / 2) }
  for (const s of [-1, 1]) {
    k.box(s2, 2.4, 4.6, 15, s * 13.6, 0, 9.5); k.box(s1, 2.9, .4, 15.5, s * 13.6, 4.6, 9.5);
    k.box(br, 1, 1.2, 2.2, s * 13.6, 5.6, 14.5); k.tube(br, s * 13.6, 6.6, 15.3, s * 13.6, 7.8, 16, .34, .24); k.box(br, .3, .4, .8, s * 13.6, 7.7, 16.3); for (const e of [-1, 1]) k.box(br, .12, 1.6, .9, s * 13.6 + e * .6, 6.6, 14.2);
    k.box(s2, 1.4, .6, 1.4, s * 13.6, 5, 15);
    farola(k, c, s * 13.6, 19.6, 5, 3);
  }
  for (let i = 0; i < 6; i++) columna(k, s1, .78, 11.8, -10.5 + i * 4.2, 4.2, 7.2, 10);
  ventanas(k, c('#3a2c26'), s2, -6.3, 6.3, 3, 4.2, 2, 2.2, 5.4, true); ventanas(k, vid, s2, -6.3, 6.3, 3, 12.4, 2, 1.6, 2.2);
  k.box(s1, 25, 1.9, 7.4, 0, 16, 5.2); k.gable(s1, 25.8, 4.6, 7.8, 0, 17.9, 5.2); k.gable(s2, 20.5, 3.5, .2, 0, 18.15, 9.02);
  for (const s of [-1, 0, 1]) { k.cyl(s1, .3, .4, 1.4, s * 12.4, s ? 17.9 : 22.5, 8.6, 6); k.sph(s1, .32, s * 12.4, s ? 19.6 : 24.2, 8.6) }
  // cuadriga de bronce
  k.box(s1, 9, 2.6, 5, 0, 21.3, 0);
  for (let i = 0; i < 4; i++) { const x = -2.4 + i * 1.6; k.box(br, .7, 1, 2.2, x, 25.2, 1.1); for (const [dx, dz] of [[-.2, .8], [.2, .8], [-.2, -.8], [.2, -.8]]) k.box(br, .18, 1.3, .18, x + dx, 23.9, 1.1 + dz); k.tube(br, x, 25.9, 2, x, 27.1, 2.7, .32, .22, 5); k.box(br, .3, .36, .8, x, 27, 3) }
  k.box(br, 2.4, 1.2, 1.6, 0, 24.5, -1.3); k.cyl(br, 1, 1, .2, -1.3, 24.4, -1.3, 8); k.cyl(br, .3, .4, 2.2, 0, 25.7, -1.3, 6); k.sph(br, .32, 0, 28.2, -1.3); k.tube(br, .5, 26.6, -1.3, 1.4, 29.4, -1, .05); k.box(br, .1, .7, 1.6, -.6, 26.8, -1.9); k.box(br, .1, .7, 1.6, .6, 26.8, -1.9);
  // torre de la cúpula
  const Z = -13;
  k.box(s1, 21, 9, 21, 0, 21, Z); k.box(s1, 22, .6, 22, 0, 29.6, Z);
  for (let i = 0; i < 4; i++) { k.push(0, 0, Z, i * PI / 2); ventanas(k, vid, s2, -6, 6, 3, 23, 10.5, 1.8, 3.6, true); k.box(s1, 4.4, 5, 4.4, 8.3, 30.2, 8.3); k.box(s1, 5, .4, 5, 8.3, 35.2, 8.3); k.dome(verde2, 2.1, 2.6, 8.3, 35.6, 8.3, 8); k.cyl(verde2, .05, .12, 1.4, 8.3, 38.1, 8.3, 4); k.box(vid, 1.2, 2.4, .1, 8.3, 31.4, 10.52); k.box(vid, .1, 2.4, 1.2, 10.52, 31.4, 8.3); k.pop() }
  k.cyl(s1, 10.4, 10.6, 1.2, 0, 30.2, Z, 20); k.cyl(s1, 8.2, 8.2, 12, 0, 31.4, Z, 20); k.cyl(s1, 10.2, 10.2, 1.3, 0, 41.6, Z, 20); k.cyl(s1, 10.5, 10.5, .35, 0, 42.9, Z, 20);
  for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2, x = Math.sin(a), z = Math.cos(a); k.cyl(s1, .42, .5, 10.2, x * 9.5, 31.4, Z + z * 9.5, 6); k.push(0, 0, Z, a + PI / 20); k.box(vid, 1.2, 6.4, .2, 0, 33.4, 8.03); k.pop() }
  k.cyl(s1, 7.9, 8.4, 4.6, 0, 43.2, Z, 20); k.cyl(s1, 8.5, 8.5, .5, 0, 47.6, Z, 20);
  for (let i = 0; i < 10; i++) { k.push(0, 0, Z, (i + .25) / 10 * PI * 2); k.disc(vid, .85, 0, 45.6, 8.02, .2, 10); k.pop() }
  k.dome(verde, 8, 15.5, 0, 48.1, Z, 16);
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; for (let j = 0; j < 6; j++) { const t0 = j / 6 * PI / 2, t1 = (j + 1) / 6 * PI / 2; k.tube(verde2, Math.sin(a) * Math.cos(t0) * 8.1, 48.1 + Math.sin(t0) * 15.6, Z + Math.cos(a) * Math.cos(t0) * 8.1, Math.sin(a) * Math.cos(t1) * 8.1, 48.1 + Math.sin(t1) * 15.6, Z + Math.cos(a) * Math.cos(t1) * 8.1, .3, .3, 4) } }
  // linterna y aguja
  k.cyl(s1, 2.6, 2.9, .6, 0, 63.2, Z, 10); k.cyl(vid, 1.5, 1.5, 4, 0, 63.8, Z, 8); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; k.cyl(s1, .2, .22, 4, Math.sin(a) * 1.9, 63.8, Z + Math.cos(a) * 1.9, 5) }
  k.cyl(s1, 2.4, 2.4, .5, 0, 67.8, Z, 10); k.dome(verde, 2.1, 2.8, 0, 68.3, Z, 10); k.cyl(verde2, .06, .3, 6.5, 0, 70.8, Z, 5); k.sph(c('#e8b93a', { m: .3, r: .4 }), .45, 0, 73.6, Z);
  // explanada: canteros, jacarandás y farolas
  for (const s of [-1, 1]) {
    k.box(cesped, 26, .3, 9, s * 33, 0, 23.5); k.box(cesped, 9, .3, 50, s * 61.5, 0, -2);
    [22, 31, 40].forEach((x, i) => arbol(k, c, i % 2 ? 'tipa' : 'jacaranda', s * x, 24, .95, x));
    for (const z of [-20, -6, 8]) arbol(k, c, 'jacaranda', s * 61.5, z, .9, z); arbol(k, c, 'palma', s * 60, 22, 1, 2);
    farola(k, c, s * 18, 21, 5.5, 3); farola(k, c, s * 47, 19, 5.5, 3); banco(k, c, s * 33, 17.5, PI);
  }
  bandera(k, c, 0, 0, 23, 14, 1.8);
  k.pop();
  return k.done('congreso');
}

// ====================================================================
// 4. CAMINITO — conventillos de chapa de colores (60×60 m)
// ====================================================================
const BOCA = ['#f5c62e', '#1f6fd0', '#dc3a2c', '#2f9d58', '#f07f24', '#2fb3c7', '#e85a9b', '#f4efe0', '#7a4fc0'];

function conventillo(k, c, R, w, d, h, x, z, ry) {
  const pick = () => BOCA[Math.floor(R() * BOCA.length)], a = pick(); let b = pick(), b2 = pick(), tr = pick(); if (b === a) b = BOCA[(BOCA.indexOf(a) + 3) % 9]; if (b2 === b) b2 = BOCA[(BOCA.indexOf(b) + 4) % 9]; if (tr === a || tr === b) tr = '#f4efe0';
  const vid = c('#27384a', { e: '#ffcf7a', r: .3 }), chapa = c(R() < .5 ? '#8c4a3a' : '#9aa3a8', { r: .6, m: .2 }), md = c('#6b4a34'), h1 = h * .48, f = d / 2;
  k.push(x, .04, z, ry);
  k.box(c('#5c5752'), w + .1, .5, d + .1); k.box(c(a), w, h1, d, 0, .3, 0);
  const mitad = R() < .6; if (mitad) { k.box(c(b), w / 2, h - h1, d, -w / 4, h1 + .3, 0); k.box(c(b2), w / 2, h - h1, d, w / 4, h1 + .3, 0) } else k.box(c(b), w, h - h1, d, 0, h1 + .3, 0);
  // acanalado de la chapa
  const rib = c('#3a3530'); for (let i = 1; i < w / 1.1; i++) k.box(rib, .06, h - .2, .04, -w / 2 + i * 1.1, .4, f + .01);
  k.box(c(tr), w + .3, .22, d + .3, 0, h1 + .2, 0);
  // tejado de chapa a un agua
  const g = geo(k.T, 'box', () => new k.T.BoxGeometry(1, 1, 1)); k.add(chapa, g, 0, h + .55, 0, -.1, 0, 0, w + .7, .2, d + 1); k.box(c(tr), w + .1, .9, .25, 0, h + .2, f - .1);
  // puerta y ventanas con marcos de otro color
  const pt = c(pick()), mc = c(tr), px = (R() - .5) * (w - 3.4);
  k.box(mc, 1.6, 2.6, .12, px, .3, f + .04); k.box(pt, 1.2, 2.3, .16, px, .3, f + .06);
  for (const s of [-1, 1]) { const wx = px + s * 2.5; if (Math.abs(wx) < w / 2 - 1) { k.box(mc, 1.5, 1.7, .12, wx, 1.2, f + .04); k.box(vid, 1.1, 1.3, .16, wx, 1.4, f + .06); k.box(pt, .12, 1.4, .2, wx, 1.35, f + .08) } }
  const nv = w > 8.5 ? 3 : 2;
  for (let i = 0; i < nv; i++) { const wx = (i - (nv - 1) / 2) * (w / nv); k.box(mc, 1.5, 2.3, .12, wx, h1 + .5, f + .04); k.box(vid, 1.1, 1.9, .16, wx, h1 + .7, f + .06); for (const s of [-1, 1]) k.box(pt, .5, 2, .1, wx + s * 1.05, h1 + .65, f + .1) }
  // balcón de madera con barandilla
  const bw = w - 1.2, by = h1 + .3; k.box(md, bw, .16, 1.4, 0, by, f + .7); k.box(c(tr), bw, .1, .1, 0, by + 1.05, f + 1.35); k.box(c(tr), bw, .08, .08, 0, by + .55, f + 1.35);
  for (let i = 0; i <= 6; i++) k.box(c(tr), .09, 1.05, .09, -bw / 2 + .05 + i * (bw - .1) / 6, by + .1, f + 1.35);
  for (const s of [-1, 1]) { k.box(c(tr), .08, 1.05, 1.3, s * (bw / 2 - .04), by + .1, f + .7); k.tube(md, s * (bw / 2 - .3), by, f + 1.3, s * (bw / 2 - .3), by - 1.1, f, .07) }
  // toldo, macetas o un personaje asomado
  const u = R();
  if (u < .4) { k.sph(c(pick()), .32, bw * .25, by + 1.55, f + 1, 1.5, 0); k.sph(c('#e9b48a'), .26, bw * .25, by + 2.3, f + 1, 1, 1); k.box(c('#2b2b30'), .56, .1, .56, bw * .25, by + 2.5, f + 1) }
  else if (u < .75) for (let i = 0; i < 3; i++) { k.cyl(c('#b5563c'), .22, .16, .3, -bw / 2 + .6 + i * 1.1, by + .16, f + 1.1, 6); k.sph(c(i % 2 ? '#e85a9b' : '#2f9d58'), .3, -bw / 2 + .6 + i * 1.1, by + .7, f + 1.1, 1, 0) }
  if (R() < .5) k.add(c(pick()), g, px, 3.1, f + .7, .35, 0, 0, 2.4, .08, 1.4);
  k.pop();
}

function buildCaminito(T) {
  const k = new Obra(T), c = (col, o) => mat(T, col, o), R = azar(1959);
  suelo(k, c('#77706a'), 60, 60);
  // adoquines: pasaje más claro con hiladas
  const ad = c('#8f877d'), ad2 = c('#6b655f');
  k.box(ad, 60, .03, 5.5, 0, .04, -9.2); k.box(ad, 60, .03, 5.5, 0, .04, 9.2); k.box(ad, 34, .03, 13, 13, .04, 0);
  for (let x = -29; x < 28.5; x += 2) { k.box(ad2, .08, .02, 5.5, x, .07, -9.2); k.box(ad2, .08, .02, 5.5, x + 1, .07, 9.2) }
  // viejas vías del tren que dieron forma al pasaje
  const riel = c('#4a4642', { m: .5, r: .5 }); for (const s of [-.72, .72]) k.box(riel, 30, .06, .1, 13, .07, s); for (let x = -1; x < 28; x += 1.6) k.box(c('#5a4636'), .3, .03, 2.2, x, .07, 0);
  // hilera norte (mira al sur) e hilera sur (mira al norte)
  let x = -28.6; for (const w of [9, 8, 10.4, 9, 10.4, 9.6]) { const d = 8.6 + R() * 1.4, h = 6.3 + R() * 2; conventillo(k, c, R, w, d, h, x + w / 2, -12.4 - d / 2, 0); x += w + .16 }
  x = -28.6; for (const w of [10.4, 9, 8, 10, 9.6, 9.4]) { const d = 8.6 + R() * 1.4, h = 6.3 + R() * 2; conventillo(k, c, R, w, d, h, x + w / 2, 12.4 + d / 2, PI); x += w + .16 }
  // casa en cuña de la esquina (proa hacia el oeste)
  k.push(-14, .04, 0, -PI / 2);
  const g3 = geo(T, 'cyl3_1', () => new T.CylinderGeometry(1, 1, 1, 3)), vid = c('#27384a', { e: '#ffcf7a', r: .3 });
  k.add(c('#5c5752'), g3, 0, .2, 0, 0, 0, 0, 6.6, .4, 9.2); k.add(c('#f5c62e'), g3, 0, 2, 0, 0, 0, 0, 6.4, 3.4, 9); k.add(c('#1f6fd0'), g3, 0, 5.4, 0, 0, 0, 0, 6.4, 3.4, 9); k.add(c('#f4efe0'), g3, 0, 3.7, 0, 0, 0, 0, 6.7, .25, 9.3);
  k.add(c('#dc3a2c'), g3, 0, 7.25, 0, 0, 0, 0, 6.7, .3, 9.3); k.add(c('#8c4a3a', { r: .6, m: .2 }), g3, 0, 7.6, 0, .06, 0, 0, 6.9, .2, 9.6);
  const ang = Math.atan2(13.5, 5.54);
  for (const s of [-1, 1]) {
    k.push(s * 2.86, 0, 2.25, s * ang);
    const cols = ['#dc3a2c', '#2f9d58', '#f07f24', '#e85a9b'];
    for (let i = 0; i < 4; i++) { const wx = -4.6 + i * 3.1; k.box(c('#f4efe0'), 1.5, 2, .12, wx, 1, 0); k.box(i === 1 ? c(cols[i]) : vid, 1.1, i === 1 ? 2.3 : 1.6, .18, wx, i === 1 ? .2 : 1.2, .03); k.box(c('#f4efe0'), 1.5, 2.2, .12, wx, 4.5, 0); k.box(vid, 1.1, 1.8, .18, wx, 4.7, .03); for (const e of [-1, 1]) k.box(c(cols[(i + (s > 0 ? 1 : 2)) % 4]), .45, 1.9, .1, wx + e * 1, 4.65, .08) }
    k.box(c('#6b4a34'), 12.4, .14, 1.1, -.2, 3.75, .55); k.box(c('#dc3a2c'), 12.4, .1, .1, -.2, 4.8, 1.05); for (let i = 0; i <= 8; i++) k.box(c('#dc3a2c'), .08, 1, .08, -6.4 + i * 1.55, 3.8, 1.05);
    k.pop();
  }
  k.box(c('#f4efe0'), 12.6, 2.2, .14, 0, 4.5, -4.56); for (let i = 0; i < 3; i++) k.box(vid, 1.6, 1.8, .2, -4 + i * 4, 4.7, -4.62);
  k.box(c('#2f9d58'), 3, 2.6, .2, 0, .2, -4.6);
  // personajes asomados a la proa
  k.sph(c('#dc3a2c'), .34, 0, 4.7, 8.9, 1.5, 0); k.sph(c('#e9b48a'), .27, 0, 5.5, 8.9, 1, 1); k.box(c('#2b2b30'), .6, .1, .6, 0, 5.72, 8.9);
  k.pop();
  // pareja de tango sobre una tarima
  k.push(11, .04, .2, .5);
  k.cyl(c('#7a5a3c'), 2.4, 2.5, .25, 0, 0, 0, 10);
  const pl = c('#e9b48a'), ng = c('#22222a'), rj = c('#dc3a2c');
  k.tube(ng, -.4, .25, 0, -.3, 1.25, 0, .16, .2); k.tube(ng, -.25, .25, .3, -.3, 1.25, 0, .15, .2); k.cyl(ng, .3, .24, .8, -.3, 1.2, 0, 6); k.sph(pl, .22, -.3, 2.25, 0); k.box(ng, .52, .08, .52, -.3, 2.42, 0); k.cyl(ng, .2, .2, .16, -.3, 2.46, 0, 6);
  k.cyl(rj, .22, .55, 1.1, .32, .3, .05, 7); k.cyl(rj, .26, .2, .7, .32, 1.35, .05, 6); k.sph(pl, .2, .36, 2.22, .05); k.sph(ng, .2, .42, 2.3, -.04, 1, 0); k.tube(rj, .5, .5, .1, 1.15, .32, .3, .1, .06);
  k.tube(pl, -.5, 1.9, .1, .1, 2.0, .45, .07); k.tube(pl, .5, 1.9, .2, .1, 2.0, .45, .07);
  k.pop();
  // caballetes de pintores
  [[2, 4.4, .3, '#2fb3c7'], [5.5, -4.6, 2.9, '#f5c62e'], [19, 4.2, -.2, '#e85a9b'], [22.5, -4.4, 3.3, '#2f9d58'], [-24, -8.4, 2.6, '#f07f24']].forEach(([ex, ez, ry, col]) => {
    k.push(ex, .04, ez, ry); const md = c('#7a5a3c'); k.tube(md, -.45, 0, .1, 0, 1.9, -.15, .04); k.tube(md, .45, 0, .1, 0, 1.9, -.15, .04); k.tube(md, 0, 0, -.6, 0, 1.9, -.15, .04);
    k.box(c('#f4efe0'), 1, .8, .05, 0, .8, 0); k.box(c(col), .8, .34, .06, 0, 1.2, .01); k.box(c('#1f6fd0'), .8, .28, .06, 0, .86, .01); k.sph(c('#f5c62e'), .12, .2, 1.4, .04, 1, 0); k.pop();
  });
  // banderines de lado a lado y farolas
  for (const [bx, a] of [[2, -.1], [15, .12], [24, -.04]]) {
    const z0 = -11.6, z1 = 11.6, n = 15;
    k.tube(c('#3a3530'), bx, 6.2, z0, bx + a * 20, 6.2, z1, .03, .03, 4);
    for (let i = 1; i < n; i++) { const t = i / n, y = 6.2 - Math.sin(t * PI) * .7; k.box(c(BOCA[i % 7]), .05, .55, .5, bx + a * 20 * t, y - .55, z0 + (z1 - z0) * t) }
  }
  for (const [fx, fz] of [[-3, 6], [9, -6], [25, 5.8], [-27, 5.6]]) farola(k, c, fx, fz, 4.2, 1);
  arbol(k, c, 'tipa', 26, -3.2, .75, 1);
  return k.done('caminito');
}

// ====================================================================
// 5. TEATRO DE ÓPERA — fachada clásica de tres cuerpos (60×60 m)
// ====================================================================
function buildTeatro(T) {
  const k = new Obra(T), c = (col, o) => mat(T, col, o);
  suelo(k, c('#cfc6b4'), 60, 60);
  k.push(0, .04, 0);
  const cr = c('#ecdcb4'), oc = c('#d8bd86'), bl = c('#f7f1e2'), tej = c('#8b9198'), vid = c('#2d3b4d', { e: '#ffd27a', r: .3 }), osc = c('#3a2c26'), oro = c('#e8b93a', { m: .3, r: .5 });
  // cuerpo del escenario y sala
  k.box(cr, 38, 30, 11, 0, 0, -21.5); k.box(bl, 39, .7, 12, 0, 29.6, -21.5); k.gable(tej, 39.4, 4.2, 12.4, 0, 30.3, -21.5);
  k.box(cr, 42, 22, 22, 0, 0, -5); k.box(bl, 43, .6, 23, 0, 21.6, -5); k.gable(tej, 43.4, 6.5, 22.4, 0, 22.2, -5);
  // cuerpo de fachada: basamento almohadillado, planta noble y ático
  k.box(oc, 46.6, 6, 16.6, 0, 0, 14); for (let i = 1; i < 6; i++) k.box(cr, 46.8, .1, 16.8, 0, i, 14);
  k.box(cr, 46, 13, 16, 0, 6, 14); k.box(bl, 47.4, .5, 17.4, 0, 6, 14); k.box(bl, 47.4, .7, 17.4, 0, 13.4, 14); k.box(bl, 47.8, .9, 17.8, 0, 18.6, 14);
  const F = 22;
  ventanas(k, osc, bl, -15, 15, 7, 0, F + .3, 2.5, 3.6, true);
  ventanas(k, vid, bl, -15, 15, 7, 7.2, F, 2.2, 4, true); ventanas(k, vid, bl, -15, 15, 7, 14.8, F, 1.8, 2.6);
  for (let i = 0; i < 7; i++) { const x = -15 + i * 5; k.box(bl, 3.6, .3, 1.2, x, 6.5, F + .5); k.box(bl, 3.6, .7, .15, x, 6.8, F + 1.02); k.box(oro, .5, .5, .12, x, 12.3, F + .08) }
  for (let i = 0; i < 8; i++) { const x = -17.5 + i * 5; for (const e of [-.5, .5]) columna(k, bl, .36, 6.6, x + e, 6.5, F + .7, 8); k.box(bl, 1.6, 4.4, .3, x, 14.2, F + .1) }
  k.box(bl, 47, .6, 1.6, 0, 13.1, F + .5); k.box(bl, 47, .5, 1.7, 0, 6, F + .55);
  for (const s of [-1, 1]) { k.box(cr, 5, 18.6, 1.2, s * 20.6, 0, F + .3); ventanas(k, vid, bl, s * 20.6, s * 20.6, 1, 7.4, F + .9, 1.6, 3.6, true); ventanas(k, osc, bl, s * 20.6, s * 20.6, 1, 0, F + .9, 1.8, 3.2, true) }
  // remate central con frontón
  k.box(cr, 26, 4.6, 15, 0, 19.5, 14); k.box(bl, 27, .6, 16, 0, 24.1, 14); k.gable(tej, 27.4, 5.6, 15.6, 0, 24.7, 14); k.gable(cr, 25, 4.9, .3, 0, 24.8, 21.72); k.disc(vid, 1.3, 0, 26.6, 21.9, .2, 12); k.disc(bl, 1.6, 0, 26.6, 21.82, .2, 12);
  ventanas(k, vid, bl, -9, 9, 5, 20.4, 21.5, 1.6, 2.4, true);
  for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) k.box(bl, .5, 1.2, .5, s * (14.6 + i * 2.1), 19.5, 22.4); k.box(bl, 9.6, .25, .4, s * 18.8, 20.5, 22.4); k.cyl(bl, .35, .45, 1.5, s * 13.4, 24.7, 21, 6); k.sph(bl, .4, s * 13.4, 26.6, 21) }
  // lira dorada en la cumbrera y bandera
  k.sph(oro, .7, 0, 30.6, 21.2, 1.3, 0); bandera(k, c, 0, 30.3, 14, 5, 1.1);
  // marquesina de hierro y vidrio, alfombra roja
  const fe = c('#2e3b36', { m: .4, r: .5 });
  k.box(fe, 17, .2, 4.6, 0, 5, F + 2.6); k.box(c('#9fc4dc', { r: .2, m: .3 }), 16.4, .08, 4.2, 0, 5.2, F + 2.6); for (const x of [-8, -3, 3, 8]) { k.cyl(fe, .09, .11, 5, x, 0, F + 4.6, 6); k.sph(c('#fff3d0', { e: '#ffd98a' }), .3, x, 4.6, F + 4.6) }
  k.box(c('#b3202c'), 4.4, .05, 7.4, 0, 0, F + 4.2); for (let i = 0; i < 3; i++) k.box(bl, 17, .2, .5, 0, .4 - i * .2, F + .6 + i * .5);
  // laterales
  for (const s of [-1, 1]) {
    k.push(s * 23.3, 0, 14, s * PI / 2); ventanas(k, vid, bl, -5, 5, 3, 7.2, 0, 2, 4, true); ventanas(k, vid, bl, -5, 5, 3, 14.8, 0, 1.6, 2.6); ventanas(k, osc, bl, -5, 5, 3, 0, .3, 2.2, 3.4, true); k.pop();
    k.push(s * 21, 0, -5, s * PI / 2); ventanas(k, vid, bl, -8.5, 8.5, 5, 3, 0, 1.8, 3.4, true); ventanas(k, vid, bl, -8.5, 8.5, 5, 10, 0, 1.8, 3.4, true); ventanas(k, vid, bl, -8.5, 8.5, 5, 16.6, 0, 1.6, 2.4); k.pop();
    k.push(s * 19, 0, -21.5, s * PI / 2); ventanas(k, vid, bl, -3, 3, 2, 8, 0, 1.8, 4, true); ventanas(k, vid, bl, -3, 3, 2, 18, 0, 1.8, 4, true); k.pop();
    farola(k, c, s * 12, 28, 5, 3); arbol(k, c, 'tipa', s * 27, -2, .6, s); arbol(k, c, 'jacaranda', s * 26, 27, .75, s * 2); banco(k, c, s * 19, 27.6, PI);
  }
  k.push(0, 0, -27, PI); ventanas(k, vid, bl, -14, 14, 6, 6, 0, 1.8, 3.6); ventanas(k, vid, bl, -14, 14, 6, 16, 0, 1.8, 3.6); k.box(osc, 6, 7, .2, 0, 0, 0); k.pop();
  k.pop();
  return k.done('teatro');
}

// ====================================================================
// 6. PUENTE GIRATORIO DEL DIQUE — mástil blanco inclinado y tirantes (2×1 manzanas)
// ====================================================================
function buildPuente(T) {
  const k = new Obra(T), c = (col, o) => mat(T, col, o);
  suelo(k, c('#cdc5b6'), 134, 60);
  const agua = c('#2f7fb5', { r: .15, m: .35, smooth: true }), borde = c('#e6e0d2'), ladr = c('#b5694a'), bl = c('#f7f7f4', { r: .45 }), fe = c('#2e3b36');
  // dique: lámina de agua con coronación de piedra
  k.box(c('#1f5f8c'), 96, .03, 50, 0, .04, 0); k.box(agua, 95, .03, 49, 0, .07, 0);
  for (const s of [-1, 1]) { k.box(borde, 98, .55, 1, 0, .04, s * 25.5); for (const e of [-1, 1]) k.box(borde, 1, .55, 22.5, s * 48.5, .04, e * 14.75); k.box(ladr, 6, .03, 60, s * 52.5, .05, 0); k.box(ladr, 134, .03, 3, 0, .05, s * 28.4) }
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { k.cyl(fe, .22, .28, .6, -44 + i * 11, .59, s * 25.5, 6); k.cyl(fe, .3, .3, .12, -44 + i * 11, 1.15, s * 25.5, 6) }
  // tablero blanco a ras del muelle, con costillas y barandillas inclinadas
  k.box(bl, 100, .1, 6.4, 0, .04, 0); k.box(c('#d9c9a8'), 100, .03, 4.6, 0, .13, 0);
  for (const s of [-1, 1]) {
    k.box(bl, 100, .5, .35, 0, .06, s * 3.2); k.tube(bl, -50, 1.25, s * 3.6, 50, 1.25, s * 3.6, .07, .07, 5);
    for (let x = -49; x <= 49; x += 3.5) k.tube(bl, x, .4, s * 3.2, x, 1.25, s * 3.6, .06, .06, 4);
    for (let x = -47; x <= 47; x += 2) k.box(bl, .25, .3, 1.3, x, -.02, s * 3.9);
  }
  // pilas en el agua
  const hor = c('#bdb8ad'); k.cyl(hor, 5.2, 5.4, .08, 14, .04, 0, 16); for (const x of [-34, 40]) k.cyl(hor, 4, 4.2, .07, x, .04, 0, 12); k.cyl(bl, 1.5, 2, .5, 14, .14, 0, 10);
  // mástil inclinado: nace en la pila y se afila hacia la punta
  const bx = 14, by = .5, tx = 41.5, ty = 35.5, g4 = geo(T, 'cyl4_m', () => new T.CylinderGeometry(.16, 1, 1, 4));
  const dir = new T.Vector3(tx - bx, ty - by, 0), L = dir.length(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.clone().normalize()).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), PI / 4));
  k._put(bl, g4, new T.Matrix4().compose(new T.Vector3((bx + tx) / 2, (by + ty) / 2, 0), q, new T.Vector3(2.3, L, 1.7)));
  k.tube(bl, tx - 1.2, ty - 1.5, 0, tx + 1.6, ty + 2, 0, .22, .02, 5);
  k.tube(bl, bx, .9, 0, bx + 1.3, 2.8, 0, 1.15, 1.05, 6);
  // tirantes en arpa desde el mástil al vano largo
  const cab = c('#e9edf0', { m: .4, r: .4 });
  for (let i = 0; i < 11; i++) { const t = .3 + i * .064, mx = bx + (tx - bx) * t, my = by + (ty - by) * t, dx = 8 - i * 4.7; for (const s of [-1, 1]) k.tube(cab, mx, my, s * .25, dx, .5, s * 2.9, .07, .07, 4) }
  // fragata museo amarrada
  k.push(-18, .1, -15.5);
  const casco = c('#f4f2ec'), neg = c('#22262e'), ocre = c('#d9a441'), md = c('#8a6a48');
  k.box(neg, 27, .7, 5.2, 0, 0, 0); k.box(casco, 27.4, 1.9, 5.5, 0, .7, 0); k.box(md, 26.6, .12, 4.8, 0, 2.6, 0);
  const g3 = geo(T, 'cyl3_1', () => new T.CylinderGeometry(1, 1, 1, 3)); k.add(casco, g3, -15.6, 1.65, 0, 0, -PI / 2, 0, 3.17, 1.9, 3.8); k.add(neg, g3, -15.5, .35, 0, 0, -PI / 2, 0, 3, .7, 3.6); k.cyl(casco, 2.75, 2.6, 1.9, 13.7, .7, 0, 10); k.cyl(neg, 2.6, 2.5, .7, 13.7, 0, 0, 10);
  k.tube(md, -17, 2.6, 0, -24.5, 5, 0, .16, .07); k.box(casco, 7, 1.6, 3.2, 3, 2.7, 0); k.box(md, 7.4, .12, 3.6, 3, 4.3, 0); k.cyl(ocre, .85, .95, 4.2, 4.5, 4.3, 0, 8); k.cyl(neg, .9, .9, .6, 4.5, 8.2, 0, 8);
  for (let i = 0; i < 12; i++) k.disc(neg, .2, -11 + i * 2, 1.9, 2.76, .06, 6);
  [[-10, 19], [-1.5, 22], [9, 18]].forEach(([mx, mh]) => { k.cyl(md, .1, .22, mh, mx, 2.6, 0, 6); for (const [fy, fw] of [[.42, 8.4], [.66, 6.4], [.86, 4.4]]) { k.tube(md, mx, 2.6 + mh * fy, -fw / 2, mx, 2.6 + mh * fy, fw / 2, .09, .09, 4); k.box(casco, .12, .5, fw * .86, mx, 2.2 + mh * fy, 0) } k.tube(neg, mx, 2.4 + mh, 0, mx + 5.5, 2.7, 2.4, .025, .025, 3); k.tube(neg, mx, 2.4 + mh, 0, mx + 5.5, 2.7, -2.4, .025, .025, 3) });
  k.box(c('#74acdf'), 1.6, .9, .05, 15.6, 5.2, 0); k.cyl(md, .05, .05, 3.6, 14.8, 2.6, 0, 4);
  k.pop();
  // grúas portuarias en el muelle oeste
  for (const [gx, gz, gr, col] of [[-58, -15, .5, '#e0752d'], [-58, 15, -.3, '#e8b93a']]) {
    k.push(gx, .04, gz, gr); const m = c(col, { r: .6, m: .2 }), gr2 = c('#555c66', { m: .4 });
    for (const [x, z] of [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]]) { k.tube(m, x, 0, z, x * .7, 7.5, z * .7, .28, .22, 4); k.box(gr2, .9, .5, 1.4, x, 0, z) }
    k.box(m, 4.4, .5, 4.4, 0, 7.5, 0); k.box(m, 4.9, .3, .3, 0, 3.6, 2.05); k.box(m, 4.9, .3, .3, 0, 3.6, -2.05); k.cyl(gr2, 1.4, 1.6, .6, 0, 8, 0, 8);
    k.box(m, 3.2, 3, 4.6, 0, 8.6, -.6); k.box(c('#27384a', { e: '#ffcf7a' }), 2.4, 1.1, .1, 0, 9.9, 1.72); k.box(gr2, 3.4, .25, 5, 0, 11.6, -.6);
    k.tube(m, 0, 10.6, 1.4, 0, 19.5, 12.5, .34, .18, 4); k.tube(m, 0, 11.6, -1.6, 0, 16.5, -1.2, .2, .16, 4); k.tube(gr2, 0, 16.5, -1.2, 0, 19.5, 12.5, .05, .05, 3); k.tube(gr2, 0, 19.5, 12.5, 0, 9, 12.5, .04, .04, 3); k.box(gr2, .5, .7, .5, 0, 8.4, 12.5); k.box(gr2, 2.6, 1.6, 1.6, 0, 9, -3.6);
    k.pop();
  }
  // muelle este: jacarandás, bancos y farolas
  for (const z of [-20, -7, 7, 20]) { arbol(k, c, 'jacaranda', 60.5, z, .95, z); farola(k, c, 54, z + 6.5 > 25 ? 24 : z + 6.5, 5, 1); farola(k, c, -52, z + 6.5 > 25 ? 24 : z + 6.5, 5, 1) }
  for (const z of [-13.5, 13.5]) { banco(k, c, 57, z, -PI / 2); banco(k, c, -63, z * .1, PI / 2) }
  return k.done('puente');
}

// ====================================================================
// 7. FLOR METÁLICA — seis pétalos de acero sobre un estanque (60×60 m)
// ====================================================================
function petalo(T) {
  return geo(T, 'petalo', () => {
    const NU = 9, NV = 4, P = [];
    const pt = (u, v) => {
      const w = 4.9 * Math.pow(Math.sin(PI * (.09 + .91 * u)), .75), r = 1.4 + 11.2 * u * (.62 + .38 * u), y = 4.6 + 15.5 * Math.pow(u, .82), cv = v * v;
      return [w * v, y + 1.5 * cv * (w / 4.9), r - 1.9 * cv * (w / 4.9)];
    };
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
      const u0 = i / NU, u1 = (i + 1) / NU, v0 = -1 + 2 * j / NV, v1 = -1 + 2 * (j + 1) / NV, a = pt(u0, v0), b = pt(u1, v0), cc = pt(u1, v1), d = pt(u0, v1);
      P.push(...a, ...d, ...cc, ...a, ...cc, ...b);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
  });
}

function buildFloralis(T) {
  const k = new Obra(T), c = (col, o) => mat(T, col, o);
  suelo(k, c('#6fae52'), 60, 60);
  const polvo = c('#c9805a'), piedra = c('#ddd6c6'), agua = c('#3d8fc4', { r: .12, m: .35, smooth: true }), acero = c('#f1f4f8', { r: .28, m: .22, side2: true }), acero2 = c('#aeb8c4', { r: .3, m: .5 });
  // caminos de polvo de ladrillo: ronda y cuatro radios
  k.cyl(polvo, 25.5, 25.5, .04, 0, .04, 0, 32); for (let i = 0; i < 4; i++) { k.push(0, 0, 0, i * PI / 2 + PI / 4); k.box(polvo, 4, .04, 14, 0, .04, 31.5); k.pop() }
  // estanque circular
  k.cyl(piedra, 21.4, 21.6, .3, 0, .04, 0, 32); k.cyl(agua, 20.6, 20.6, .08, 0, .3, 0, 32);
  const tor = geo(T, 'torus', () => new T.TorusGeometry(1, .022, 5, 32)); k.add(piedra, tor, 0, .5, 0, PI / 2, 0, 0, 20.9, 20.9, 22);
  // pedestal y cáliz
  k.cyl(acero2, 2.2, 3.4, 1.2, 0, .5, 0, 12); k.cyl(acero2, 1.2, 2, 3.2, 0, 1.7, 0, 10); k.cyl(acero2, 2, 1.2, .8, 0, 4.6, 0, 10);
  const pg = petalo(T);
  for (let i = 0; i < 6; i++) { k.add(acero, pg, 0, .5, 0, 0, i * PI / 3, 0); k.push(0, .5, 0, i * PI / 3); k.tube(acero2, 0, 4.2, 1.2, 0, 9.5, 5.6, .32, .14, 5); k.pop() }
  // estambres
  const oro = c('#f1d27a', { m: .4, r: .35 });
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .5, x = Math.cos(a), z = Math.sin(a); k.tube(acero2, x * .5, 5.4, z * .5, x * 1.9, 14.5, z * 1.9, .14, .09, 5); k.sph(oro, .5, x * 1.9, 14.9, z * 1.9, 1.5, 0) }
  // focos, bancos, farolas y jacarandás
  const luz = c('#fff6da', { e: '#ffe9a8' });
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 + PI / 8, x = Math.cos(a), z = Math.sin(a); k.box(luz, .7, .3, .7, x * 18.5, .5, z * 18.5); banco(k, c, x * 23.6, z * 23.6, Math.atan2(-x, -z)) }
  for (let i = 0; i < 4; i++) { const a = i * PI / 2, x = Math.cos(a), z = Math.sin(a); farola(k, c, x * 24.6 - z * 4, z * 24.6 + x * 4, 5, 1); farola(k, c, x * 24.6 + z * 4, z * 24.6 - x * 4, 5, 1) }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { arbol(k, c, 'jacaranda', sx * 24.5, sz * 17, .95, sx + sz); arbol(k, c, 'jacaranda', sx * 17, sz * 24.5, .9, sx * 2 + sz); arbol(k, c, 'tipa', sx * 25, sz * 25.2, .75, sz) }
  return k.done('floralis');
}

// ====================================================================
// 8. CEMENTERIO MONUMENTAL — pórtico dórico y callejas de bóvedas (60×60 m)
// ====================================================================
function boveda(k, c, R, x, z, ry) {
  const pal = ['#ebe8e1', '#c2beb5', '#57565c', '#cfc3a4', '#dedad0', '#8f8c88'], m = c(pal[Math.floor(R() * pal.length)]), m2 = c(pal[Math.floor(R() * pal.length)]);
  const w = 3 + R() * .7, d = 3.6 + R() * .6, h = 3.6 + R() * 2.4, t = Math.floor(R() * 5), pu = c('#2c3a36'), cobre = c('#5fa893', { r: .6 }), vid = c('#3d5a78', { e: '#9fd0ff', r: .3 });
  k.push(x, 0, z, ry);
  k.box(m2, w + .3, .35, d + .3); k.box(m, w, h, d, 0, .35, 0); k.box(m2, w + .25, .3, d + .25, 0, h + .2, 0);
  k.box(pu, 1, 2.2, .12, 0, .35, d / 2 + .02); k.disc(vid, .32, 0, 3.1, d / 2 + .03, .1, 8);
  if (t === 0) { k.gable(m2, w + .3, 1.3, d + .3, 0, h + .5, 0); for (const s of [-1, 1]) k.cyl(m2, .16, .19, 2.6, s * .9, .35, d / 2 + .25, 6); k.box(m2, 2.4, .25, .5, 0, 2.95, d / 2 + .2) }
  else if (t === 1) { k.cyl(m, w * .36, w * .38, .9, 0, h + .5, 0, 8); k.dome(R() < .6 ? cobre : m2, w * .38, w * .42, 0, h + 1.4, 0, 8); k.cyl(m2, .04, .1, 1, 0, h + 1.4 + w * .4, 0, 4) }
  else if (t === 2) { k.box(m, w * .7, .7, d * .7, 0, h + .5, 0); k.box(m2, w * .45, .6, d * .45, 0, h + 1.2, 0); k.cyl(m2, .32, .2, .7, 0, h + 1.8, 0, 6); k.sph(m2, .3, 0, h + 2.7, 0, 1, 0) }
  else if (t === 3) { k.box(m2, 1.3, .6, 1.3, 0, h + .5, 0); k.cyl(m2, .28, .62, 3.4, 0, h + 1.1, 0, 4, PI / 4); k.cyl(m2, 0, .28, .5, 0, h + 4.5, 0, 4, PI / 4) }
  else { const bl = c('#f2efe8'); k.box(m2, 1.1, .7, 1.1, 0, h + .5, 0); k.cyl(bl, .2, .42, 1.5, 0, h + 1.2, 0, 6); k.sph(bl, .24, 0, h + 2.95, 0); const g = geo(k.T, 'box', () => new k.T.BoxGeometry(1, 1, 1)); for (const s of [-1, 1]) k.add(bl, g, s * .5, h + 2.5, -.25, 0, 0, s * .5, .22, 1.5, .08) }
  k.pop();
}

function buildCementerio(T) {
  const k = new Obra(T), c = (col, o) => mat(T, col, o), R = azar(1822);
  suelo(k, c('#b9b2a4'), 60, 60);
  const muro = c('#e6dcc6'), muro2 = c('#cbbf9f'), bl = c('#f2ede0'), losa = c('#d9d2c4'), fe = c('#262e2b');
  // calles principales en cruz y rotonda
  k.box(losa, 5.6, .03, 54, 0, .04, 0); k.box(losa, 54, .03, 5.6, 0, .04, 0); k.cyl(losa, 5.2, 5.2, .05, 0, .04, 0, 16);
  // muro perimetral con pilastras
  for (const s of [-1, 1]) {
    k.box(muro, .8, 4.2, 56.8, s * 28, .04, 0); k.box(muro2, 1.1, .3, 57.1, s * 28, 4.2, 0); k.box(muro, 56.8, 4.2, .8, 0, .04, -28);
    k.box(muro, 19.6, 4.2, .8, s * 18.6, .04, 28); k.box(muro2, 19.9, .3, 1.1, s * 18.6, 4.2, 28);
    for (let i = 0; i < 8; i++) { k.box(muro2, 1.1, 4.5, .9, s * 28.05, .04, -24.5 + i * 7); if (i < 3) k.box(muro2, .9, 4.5, 1.1, s * (12 + i * 7), .04, 28.05) }
  }
  k.box(muro2, 57.1, .3, 1.1, 0, 4.2, -28); for (let i = 0; i < 9; i++) k.box(muro2, .9, 4.5, 1.1, -28 + i * 7, .04, -28.05);
  // pórtico dórico de entrada
  k.box(bl, 18.4, .5, 4, 0, .04, 27.6); k.box(bl, 17.6, .3, 4.6, 0, .04, 27.5);
  for (const x of [-6.3, -2.1, 2.1, 6.3]) { k.cyl(bl, .68, .82, 7.4, x, .54, 28.3, 10); k.box(bl, 1.9, .4, 1.9, x, 7.94, 28.3) }
  for (const s of [-1, 1]) { k.box(bl, 1.6, 8.3, 3, s * 8.5, .04, 27.8) }
  k.box(bl, 18.6, 1.7, 3.4, 0, 8.34, 27.9); k.box(bl, 19.2, .4, 3.8, 0, 10.04, 27.9); k.box(bl, 13, 1.5, 3, 0, 10.44, 27.9); k.box(bl, 13.6, .3, 3.3, 0, 11.94, 27.9);
  for (let i = 0; i < 11; i++) k.box(muro2, .6, 1, .1, -7.5 + i * 1.5, 8.7, 29.62);
  k.box(c('#57565c'), 9, .8, .08, 0, 10.8, 29.42);
  // rejas abiertas
  for (const s of [-1, 1]) { k.push(s * 7.5, .04, 26.6, s * -1.1); for (let i = 0; i < 6; i++) k.box(fe, .08, 3.4, .08, -s * (.3 + i * .55), 0, 0); k.box(fe, 3.2, .1, .1, -s * 1.7, 3.2, 0); k.box(fe, 3.2, .1, .1, -s * 1.7, .4, 0); k.pop() }
  // estatua central
  k.cyl(bl, 1.6, 1.9, .5, 0, .06, 0, 10); k.box(bl, 1.5, 2.6, 1.5, 0, .56, 0); k.box(bl, 1.9, .3, 1.9, 0, 3.16, 0);
  const br = c('#4d6a5c', { m: .2, r: .6 }); k.cyl(br, .25, .6, 2.3, 0, 3.46, 0, 7); k.sph(br, .3, 0, 6.1, 0); k.tube(br, .2, 5.3, 0, 1.1, 6.3, .2, .1, .07); const gb = geo(T, 'box', () => new T.BoxGeometry(1, 1, 1)); for (const s of [-1, 1]) k.add(br, gb, s * .65, 5.5, -.3, 0, 0, s * .6, .28, 2, .1);
  // cuatro cuarteles de bóvedas en hileras enfrentadas
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) boveda(k, c, R, sx * (6.6 + i * 4.25), sz * (7.4 + j * 6.5), (j % 2 ? 0 : PI) + (sz < 0 ? PI : 0));
  // cipreses, farolas y bancos
  for (const s of [-1, 1]) { for (const z of [10.7, 17.2, 23.7]) { arbol(k, c, 'cipres', s * 3.7, z - .1, .8 + (z % 3) * .08); arbol(k, c, 'cipres', s * 3.7, -z, .9) } for (const x of [10.7, 19.2]) for (const e of [-1, 1]) arbol(k, c, 'cipres', s * x + 2.1, e * 3.7, .85) }
  for (const [x, z] of [[4.4, 4.4], [-4.4, 4.4], [4.4, -4.4], [-4.4, -4.4]]) farola(k, c, x, z, 4, 1);
  arbol(k, c, 'jacaranda', -24, 24.6, .7, 1); arbol(k, c, 'tipa', 24.4, -24.4, .7, 2);
  return k.done('cementerio');
}

// ====================================================================
// Definición de la ciudad
// ====================================================================
export default {
  id: 'buenosaires',
  grid: [13, 13],
  sea: 'east',
  backdrop: 'flat',
  sky: { day: ['#3d8fe0', '#cfe7fb'], dusk: ['#4a2f7a', '#ff9f7a'], night: ['#070a1f', '#1d2350'] },
  spawn: [7, 8],
  districts: [
    { id: 'palermo', rect: [0, 0, 6, 3],
      style: { minH: 10, maxH: 30, palette: ['#ead6b6', '#d9a48a', '#c9c3a0', '#b5c7b0', '#e6b7a0', '#f2ece0'], roof: 'flat', density: .82, neon: true, trees: .8, tree: 'jacaranda', ground: '#9c9a94' } },
    { id: 'recoleta', rect: [7, 0, 12, 3],
      style: { minH: 18, maxH: 34, palette: ['#ece4d2', '#ddd3bf', '#cfc8b8', '#e6dccb', '#bfc3c9'], roof: 'mansard', density: .9, neon: false, trees: .55, tree: 'plane', ground: '#a8a49a' } },
    { id: 'microcentro', rect: [0, 4, 9, 7],
      style: { minH: 24, maxH: 76, palette: ['#d8d2c4', '#b9c2cc', '#9fb0c4', '#cdbfa8', '#8a98a8'], roof: 'flat', density: .95, neon: true, trees: .25, tree: 'plane', ground: '#8a8f98' } },
    { id: 'puertomadero', rect: [10, 4, 12, 12],
      style: { minH: 26, maxH: 120, palette: ['#8fb7d9', '#a9c6de', '#6f93b8', '#c9d6e2', '#d7dde4'], roof: 'flat', density: .72, neon: false, trees: .4, tree: 'jacaranda', ground: '#b9b2a6' } },
    { id: 'santelmo', rect: [0, 8, 9, 10], pride: true,
      style: { minH: 9, maxH: 19, palette: ['#e8c9a0', '#d98c6a', '#f2e2c4', '#c97b63', '#b8c9c0', '#e6b3b8'], roof: 'flat', density: .88, neon: true, trees: .5, tree: 'jacaranda', ground: '#77736f' } },
    { id: 'laboca', rect: [0, 11, 9, 12],
      style: { minH: 6, maxH: 12, palette: ['#f5c62e', '#1f6fd0', '#dc3a2c', '#2f9d58', '#f07f24', '#2fb3c7'], roof: 'gable', density: .8, neon: false, trees: .3, tree: 'plane', ground: '#7d7a76' } },
  ],
  landmarks: [
    { id: 'plazamayo', block: [7, 8], size: [2, 1], build: buildPlazaMayo,
      solid: [[49, 0, 27, 53], [-22, 0, 7.6, 7.6], [-50, 0, 9, 9], [8, 0, 7, 5]] },
    { id: 'obelisco', block: [5, 6], size: [1, 1], build: buildObelisco,
      solid: [[0, 0, 8, 8]] },
    { id: 'congreso', block: [1, 5], size: [1, 2], build: buildCongreso,
      solid: [[-13.5, 0, 31, 110], [10, 0, 17, 30]] },
    { id: 'caminito', block: [6, 11], size: [1, 1], build: buildCaminito,
      solid: [[0, -17.6, 57.6, 10.6], [0, 17.6, 57.6, 10.6], [-17.5, 0, 11, 7], [-9.5, 0, 5, 11], [11, .2, 4.4, 4.4]] },
    { id: 'teatro', block: [4, 4], size: [1, 1], build: buildTeatro,
      solid: [[0, -2.5, 47.5, 50]] },
    { id: 'puente', block: [10, 8], size: [2, 1], build: buildPuente,
      solid: [[0, -14.6, 98, 22.8], [0, 14.6, 98, 22.8], [14.4, 0, 3.4, 2.2], [-58, -15, 6, 6], [-58, 15, 6, 6]] },
    { id: 'floralis', block: [10, 1], size: [1, 1], build: buildFloralis,
      solid: [[0, 0, 42, 18], [0, 0, 18, 42], [0, 0, 32, 32]] },
    { id: 'cementerio', block: [8, 2], size: [1, 1], build: buildCementerio,
      solid: [[-28, 0, 1, 57], [28, 0, 1, 57], [0, -28, 57, 1], [-18.6, 28, 19.8, 1], [18.6, 28, 19.8, 1], [0, 0, 3.6, 3.6],
        ...[-1, 1].flatMap(sx => [-1, 1].flatMap(sz => [0, 1, 2].map(j => [sx * 15.1, sz * (7.4 + j * 6.5), 21, 4.6])))] },
  ],
};
