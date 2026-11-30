// GAYFOLK: Pride City — Ciudad de México (México). Barrio LGTBIQ+ principal: Zona Rosa.
// Todo procedural. Cada landmark se monta con un «Kit» que fusiona las piezas por material
// (una malla por material => pocos draw calls). Sin efectos al importar.

const PI = Math.PI, TAU = PI * 2;

// ---------- paleta ----------
const C = {
  rosa: '#e4007c', rosaL: '#ff5fa8', anil: '#27408b', anilL: '#3f66c9', azul: '#1f4fb5', ama: '#ffc928', amaD: '#e9a514',
  turq: '#19b5a5', nar: '#ff7a1a', lima: '#8fc93a', mor: '#7b3fe4', rojo: '#d3272f', verde: '#1e8a4c',
  marmol: '#f4f1ea', marmol2: '#e2ddd0', marmolD: '#c9c2b2', cantera: '#b9b3a6', cantera2: '#9d978b', canteraD: '#7d776d',
  tezontle: '#9b4a3c', tezontleD: '#7c382e', crema: '#f0dfb4', adobe: '#c98e5a', terracota: '#c4623a',
  gold: '#f2c230', bronce: '#5e7f6b', bronceD: '#4b5f52', hierro: '#2f3a36', dark: '#23262d', madera: '#6b4427', maderaL: '#a9773f',
  vidrio: '#3f6f9e', vidrioD: '#27425f', alu: '#c9d3dc', white: '#f7f5f0', luz: '#ffe9a8',
  grass: '#6fb04f', grassD: '#58973f', leaf: '#4f8f3a', leaf2: '#76ad45', trunk: '#6a4a32', trunkD: '#4a3526',
  jac1: '#9b6fd6', jac2: '#b48be8', jac3: '#8458c4', jacP: '#c9b0ee', cactus: '#3f8f5a', cactusD: '#2f7248',
  pave: '#cfc6b6', pave2: '#b7ae9e', paveR: '#e6b9c4', paveR2: '#d99fb0', tierra: '#c9a877', agua: '#3f9fb0', aguaD: '#2f8494', piedra: '#5d5e66',
};
const RAINBOW = ['#e40303', '#ff8c00', '#ffed00', '#008026', '#24408e', '#732982'];
const PICADO = ['#ff2e93', '#ffd23f', '#22c1c3', '#ff7a1a', '#7b3fe4', '#3fbf5f', '#2f6fe0'];

// ---------- cachés de módulo ----------
const MATS = new Map(), GEOS = new Map();
function mat(T, color, o = {}) {
  const key = color + JSON.stringify(o);
  let m = MATS.get(key);
  if (!m) {
    const p = { color, roughness: o.rough ?? 0.85, metalness: o.metal ?? 0, flatShading: !o.smooth };
    if (o.night) { p.emissive = o.em || color; p.emissiveIntensity = 0 }   // el motor lo enciende de noche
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

// ---------- Kit: acumula triángulos por material ----------
class Kit {
  constructor(T) {
    this.T = T; this.parts = new Map();
    this.M = new T.Matrix4(); this.Q = new T.Quaternion(); this.E = new T.Euler(); this.P = new T.Vector3(); this.S = new T.Vector3();
    this.V = new T.Vector3(); this.A = new T.Vector3(); this.B = new T.Vector3(); this.UP = new T.Vector3(0, 1, 0);
  }
  m(color, o) { return mat(this.T, color, o) }
  night(color, em) { return mat(this.T, color, { night: true, em: em || color }) }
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
  // vuelca otro kit dentro de este, girado ry y trasladado
  add(o, x = 0, y = 0, z = 0, ry = 0) {
    const c = Math.cos(ry), s = Math.sin(ry);
    o.parts.forEach((src, m) => {
      let arr = this.parts.get(m); if (!arr) this.parts.set(m, arr = []);
      for (let i = 0; i < src.length; i += 3) arr.push(src[i] * c + src[i + 2] * s + x, src[i + 1] + y, -src[i] * s + src[i + 2] * c + z);
    });
  }
  // caja con base en y
  box(m, w, h, d, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    const T = this.T; this.put(m, geo('box', () => new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)), x, y, z, rx, ry, rz, w, h, d);
  }
  // cilindro o tronco de cono con base en y
  cyl(m, rt, rb, h, x = 0, y = 0, z = 0, seg = 8, ry = 0) {
    const T = this.T, k = (rt / rb).toFixed(3);
    this.put(m, geo('cyl' + seg + '_' + k, () => new T.CylinderGeometry(rt / rb, 1, 1, seg).translate(0, 0.5, 0)), x, y, z, 0, ry, 0, rb, h, rb);
  }
  cone(m, r, h, x, y, z, seg = 8, ry = 0) { const T = this.T; this.put(m, geo('cone' + seg, () => new T.ConeGeometry(1, 1, seg).translate(0, 0.5, 0)), x, y, z, 0, ry, 0, r, h, r) }
  // esfera low-poly centrada
  ball(m, r, x, y, z, sx = 1, sy = 1, sz = 1, det = 0) { const T = this.T; this.put(m, geo('ico' + det, () => new T.IcosahedronGeometry(1, det)), x, y, z, 0, 0, 0, r * sx, r * sy, r * sz) }
  // viga (caja) o tubo entre dos puntos
  beam(m, a, b, t = 0.4, t2 = t) { this._span(m, a, b, t, t2, geo('cbox', () => new this.T.BoxGeometry(1, 1, 1))) }
  tube(m, a, b, r = 0.3, seg = 6) { this._span(m, a, b, r, r, geo('ccyl' + seg, () => new this.T.CylinderGeometry(1, 1, 1, seg))) }
  _span(m, a, b, t, t2, g) {
    this.A.set(a[0], a[1], a[2]); this.B.set(b[0], b[1], b[2]);
    const L = this.A.distanceTo(this.B); if (L < 1e-4) return;
    this.P.copy(this.A).add(this.B).multiplyScalar(0.5); this.V.copy(this.B).sub(this.A).normalize();
    this.Q.setFromUnitVectors(this.UP, this.V); this.M.compose(this.P, this.Q, this.S.set(t, L, t2)); this._push(m, g, this.M);
  }
  // tronco de pirámide rectangular con base en y
  frustum(m, w, d, w2, d2, h, x = 0, y = 0, z = 0, ry = 0) {
    const T = this.T, a = w / 2, b = d / 2, c = Math.max(w2 / 2, 0.001), e = Math.max(d2 / 2, 0.001);
    const v = [[-a, 0, b], [a, 0, b], [a, 0, -b], [-a, 0, -b], [-c, h, e], [c, h, e], [c, h, -e], [-c, h, -e]];
    const f = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7], [3, 2, 1, 0]], p = [];
    f.forEach(q => { [0, 1, 2, 0, 2, 3].forEach(i => p.push(...v[q[i]])) });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    this.put(m, g, x, y, z, 0, ry);
  }
  // polígono [[x,y],...] extruido en Z (centrado), base del dibujo en y
  ext(m, pts, depth, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, sx = 1) {
    const T = this.T, s = new T.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); s.closePath();
    this.put(m, new T.ExtrudeGeometry(s, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2), x, y, z, rx, ry, rz, sx);
  }
  // contorno de un vano: medio punto o de herradura (horse)
  _arch(s, cx, w, h, horse, y0 = 0) {
    const a = w / 2;
    if (horse) { const r = a * 1.14, cy = y0 + h - r, dy = Math.sqrt(r * r - a * a), f = Math.asin(dy / r); s.lineTo(cx - a, y0); s.lineTo(cx - a, cy - dy); s.absarc(cx, cy, r, PI + f, -f, true); s.lineTo(cx + a, y0) }
    else { const hs = y0 + Math.max(h - a, 0.1); s.lineTo(cx - a, y0); s.lineTo(cx - a, hs); s.absarc(cx, hs, a, PI, 0, true); s.lineTo(cx + a, y0) }
  }
  // panel con forma de arco (ventana o puerta), mira a +Z local
  arch(m, w, h, x, y, z, ry = 0, horse = false, depth = 0.3, seg = 5) {
    const T = this.T, g = geo('arch' + [w, h, horse, depth, seg].join('_'), () => { const s = new T.Shape(); s.moveTo(-w / 2, 0); this._arch(s, 0, w, h, horse); s.closePath(); return new T.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: seg }).translate(0, 0, -depth / 2) });
    this.put(m, g, x, y, z, 0, ry);
  }
  // muro con vanos en arco hasta el suelo; holes: [{x,w,h,horse}] ordenados por x
  archWall(m, w, h, d, holes, x = 0, y = 0, z = 0, ry = 0, seg = 6) {
    const T = this.T, key = 'aw' + [w, h, d, seg, ...holes.map(o => [o.x, o.w, o.h, o.horse ? 1 : 0])].join('_');
    const g = geo(key, () => { const s = new T.Shape(); s.moveTo(-w / 2, 0); holes.forEach(o => this._arch(s, o.x, o.w, o.h, o.horse)); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.closePath(); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: seg }).translate(0, 0, -d / 2) });
    this.put(m, g, x, y, z, 0, ry);
  }
  // sólido de revolución; pts: [[r,y],...]
  lathe(m, pts, x = 0, y = 0, z = 0, seg = 12, ry = 0, sx = 1, sz = 1) {
    const T = this.T; this.put(m, new T.LatheGeometry(pts.map(p => new T.Vector2(Math.max(p[0], 0.001), p[1])), seg), x, y, z, 0, ry, 0, sx, 1, sz);
  }
  // cúpula elíptica por franjas de color (cols de abajo arriba)
  dome(cols, r, h, x, y, z, seg = 12, ry = 0, n = 8) {
    if (!Array.isArray(cols)) cols = [cols];
    const per = Math.ceil(n / cols.length), P = i => { const a = (i / n) * PI / 2; return [r * Math.cos(a), h * Math.sin(a)] };
    cols.forEach((c, j) => { const i0 = j * per, i1 = Math.min(n, i0 + per); if (i0 >= n) return; const pts = []; for (let i = i0; i <= i1; i++) pts.push(P(i)); this.lathe(c, pts, x, y, z, seg, ry) });
  }
  // disco con eje en Z (relojes, medallones), centrado
  disc(m, r, t, x, y, z, ry = 0, seg = 14) { const T = this.T; this.put(m, geo('disc' + seg, () => new T.CylinderGeometry(1, 1, 1, seg).rotateX(PI / 2)), x, y, z, 0, ry, 0, r, r, t) }
  // toro (completo o medio arco de pie en el plano XY)
  ring(m, r, tr, x, y, z, ry = 0, seg = 16, arc = TAU, rx = 0) { const T = this.T; this.put(m, new T.TorusGeometry(r, tr, 5, seg, arc), x, y, z, rx, ry) }

  // ----- vegetación y mobiliario -----
  tree(x, z, s = 1, y = 0) {
    const h = 4 * s;
    this.cyl(C.trunk, 0.26 * s, 0.4 * s, h, x, y, z, 5);
    this.ball(C.leaf, 2.6 * s, x, y + h + 1.2 * s, z, 1, 0.9, 1); this.ball(C.leaf2, 1.9 * s, x + 1.1 * s, y + h + 2.7 * s, z - 0.5 * s); this.ball(C.leaf, 1.6 * s, x - 1.3 * s, y + h + 2.1 * s, z + 0.9 * s);
  }
  // jacaranda: copa ancha morada y alfombra de flores caídas
  jaca(x, z, s = 1, y = 0, petals = true) {
    const h = 3.6 * s;
    this.cyl(C.trunkD, 0.24 * s, 0.4 * s, h, x, y, z, 5);
    this.beam(C.trunkD, [x, y + h - 0.4, z], [x + 1.6 * s, y + h + 1.4 * s, z + 0.4 * s], 0.22 * s); this.beam(C.trunkD, [x, y + h - 0.4, z], [x - 1.5 * s, y + h + 1.3 * s, z - 0.6 * s], 0.22 * s);
    this.ball(C.jac1, 2.6 * s, x, y + h + 1.8 * s, z, 1.1, 0.72, 1.1); this.ball(C.jac2, 2.1 * s, x + 1.9 * s, y + h + 2.3 * s, z + 0.6 * s, 1, 0.75, 1);
    this.ball(C.jac3, 1.9 * s, x - 1.9 * s, y + h + 2.0 * s, z - 0.9 * s, 1, 0.75, 1); this.ball(C.jac2, 1.6 * s, x + 0.2 * s, y + h + 3.1 * s, z - 1.3 * s, 1, 0.7, 1);
    this.ball(C.jac3, 1.5 * s, x - 0.6 * s, y + h + 1.7 * s, z + 1.9 * s, 1, 0.7, 1);
    if (petals) { this.cyl(C.jacP, 2.6 * s, 2.6 * s, 0.03, x + 0.4, y + 0.02, z + 0.3, 9); this.cyl(C.jac2, 1.1 * s, 1.1 * s, 0.03, x - 1.2 * s, y + 0.04, z - 0.9 * s, 7) }
  }
  // ahuejote: sauce alto y estrecho de las chinampas
  ahuejote(x, z, s = 1, y = 0) {
    this.cyl(C.trunk, 0.2 * s, 0.34 * s, 3 * s, x, y, z, 5);
    this.ball(C.leaf, 1.5 * s, x, y + 6.2 * s, z, 1, 2.9, 1); this.ball(C.leaf2, 1.1 * s, x + 0.3 * s, y + 9.4 * s, z, 1, 2.2, 1);
  }
  // cactus órgano y nopal
  organo(x, z, h = 3, y = 0) { this.cyl(C.cactus, 0.24, 0.28, h, x, y, z, 6); this.ball(C.cactus, 0.25, x, y + h, z) }
  nopal(x, z, s = 1, y = 0, ry = 0) {
    const c = Math.cos(ry), sn = Math.sin(ry), P = (dx, dy, r) => this.ball(C.cactusD, r * s, x + dx * c * s, y + dy * s, z - dx * sn * s, 1, 1.25, 0.28);
    P(0, 0.7, 0.6); P(0.55, 1.5, 0.48); P(-0.5, 1.6, 0.44); P(0.9, 2.3, 0.34); P(-0.2, 2.4, 0.36);
    this.ball(C.rosa, 0.14 * s, x + 0.9 * c * s, y + 2.75 * s, z - 0.9 * sn * s); this.ball(C.rosa, 0.13 * s, x - 0.2 * c * s, y + 2.9 * s, z + 0.2 * sn * s);
  }
  lamp(x, z, y = 0, h = 4.6, det = 1) {
    this.cyl(C.hierro, 0.2, 0.32, 0.7, x, y, z, 6); this.cyl(C.hierro, 0.08, 0.12, h - 0.7, x, y + 0.7, z, 5);
    this.ball(this.night(C.luz, '#ffd070'), 0.42, x, y + h + 0.3, z, 1, 1, 1, det); this.cyl(C.hierro, 0.3, 0.12, 0.2, x, y + h - 0.2, z, 6);
  }
  bench(x, z, ry = 0, y = 0, col = C.verde) {
    this.box(col, 2.2, 0.12, 0.6, x, y + 0.45, z, ry); this.box(col, 2.2, 0.5, 0.1, x - Math.sin(ry) * 0.28, y + 0.6, z - Math.cos(ry) * 0.28, ry); this.box(C.hierro, 1.9, 0.45, 0.4, x, y, z, ry);
  }
  pot(x, z, y = 0, col = C.rosa, s = 1) { this.cyl(C.terracota, 0.45 * s, 0.3 * s, 0.6 * s, x, y, z, 7); this.ball(C.leaf2, 0.5 * s, x, y + 0.8 * s, z); this.ball(col, 0.26 * s, x + 0.2 * s, y + 1.15 * s, z + 0.1 * s); this.ball(col, 0.22 * s, x - 0.25 * s, y + 1.05 * s, z - 0.15 * s) }
  // bandera arcoíris en mástil, ondea hacia +X local
  prideFlag(x, z, y = 0, h = 8, ry = 0) {
    this.cyl(C.white, 0.08, 0.1, h, x, y, z, 5); this.ball(C.gold, 0.16, x, y + h + 0.1, z);
    RAINBOW.forEach((c, i) => this.box(c, 3, 0.34, 0.08, x + Math.cos(ry) * 1.6, y + h - 0.4 - i * 0.34, z - Math.sin(ry) * 1.6, ry));
  }
  // paso arcoíris pintado en el suelo: franjas a lo largo de X local
  rainbow(x, z, w, band = 1, ry = 0, y = 0.13) { RAINBOW.forEach((c, i) => { const o = (i - 2.5) * band; this.box(c, w, 0.05, band, x + Math.sin(ry) * o, y, z + Math.cos(ry) * o, ry) }) }
  // guirnalda de papel picado entre dos puntos
  papel(a, b, n = 12, sag = 0.9, off = 0) {
    const ry = Math.atan2(-(b[2] - a[2]), b[0] - a[0]), L = Math.hypot(b[0] - a[0], b[2] - a[2]), fw = L / n * 0.8;
    const P = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * sag * t * (1 - t), a[2] + (b[2] - a[2]) * t];
    for (let i = 0; i < 6; i++) this.beam(C.white, P(i / 6), P((i + 1) / 6), 0.05);
    for (let i = 0; i < n; i++) { const p = P((i + 0.5) / n), c = PICADO[(i + off) % PICADO.length]; this.box(c, fw, i % 2 ? 0.8 : 0.62, 0.04, p[0], p[1] - (i % 2 ? 0.82 : 0.64), p[2], ry) }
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
// 1. GLORIETA DEL ÁNGEL — columna de la victoria con ángel dorado
// =====================================================================
function buildAngel(T) {
  const k = new Kit(T), GOLD = k.m(C.gold, { metal: 0.55, rough: 0.35, em: '#a8760a', ei: 0.35 });
  k.cyl(C.pave, 29.6, 29.6, 0.12, 0, 0, 0, 40); k.cyl(C.grass, 26, 26, 0.16, 0, 0.1, 0, 40); k.cyl(C.pave2, 19.2, 19.2, 0.1, 0, 0.22, 0, 36);
  // arriates de flores en corona (rosa mexicano y amarillo)
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + PI / 16, c = i % 2 ? C.rosa : C.ama; k.box(C.grassD, 6.6, 0.3, 3.4, Math.sin(a) * 22.6, 0.24, Math.cos(a) * 22.6, a); k.box(c, 5.6, 0.3, 2.4, Math.sin(a) * 22.6, 0.4, Math.cos(a) * 22.6, a); k.ball(i % 2 ? C.rosaL : C.nar, 0.6, Math.sin(a) * 22.6, 0.8, Math.cos(a) * 22.6, 1.6, 0.6, 1) }
  // escalinata circular
  k.cyl(C.marmol2, 15.2, 15.6, 0.7, 0, 0.3, 0, 32); k.cyl(C.marmol, 13.8, 14, 0.7, 0, 1.0, 0, 32); k.cyl(C.marmol2, 12.4, 12.6, 0.7, 0, 1.7, 0, 32);
  // basamento cuadrado
  k.box(C.marmolD, 11.4, 1.1, 11.4, 0, 2.4, 0); k.box(C.marmol, 9.6, 5.4, 9.6, 0, 3.5, 0); k.box(C.marmolD, 10.6, 0.6, 10.6, 0, 8.9, 0); k.box(C.marmol2, 9.9, 0.5, 9.9, 0, 9.5, 0);
  for (let i = 0; i < 4; i++) { const a = i * PI / 2, s = Math.sin(a), c = Math.cos(a); k.box(C.marmol2, 5.4, 3.6, 0.3, s * 4.85, 4.4, c * 4.85, a); k.box(C.bronceD, 3.2, 2.2, 0.12, s * 5.02, 5.1, c * 5.02, a) } // lápidas
  k.arch(C.bronceD, 1.8, 3.2, 0, 3.5, 5.0, 0, false, 0.2);                                                       // puerta de bronce
  // estatuas sedentes en las esquinas y león al frente
  [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([sx, sz]) => {
    const x = sx * 6.6, z = sz * 6.6; k.box(C.marmol2, 2.8, 2.6, 2.8, x, 2.4, z); k.box(C.marmolD, 3.1, 0.3, 3.1, x, 5.0, z);
    k.cyl(C.bronce, 0.55, 0.95, 1.9, x, 5.3, z, 7); k.ball(C.bronce, 0.7, x, 7.3, z, 1, 1.1, 0.9, 1); k.ball(C.bronce, 0.42, x, 8.4, z, 1, 1, 1, 1);
    k.beam(C.bronce, [x + sx * 0.5, 7.6, z], [x + sx * 1.1, 6.6, z + sz * 0.6], 0.3);
  });
  k.box(C.marmol2, 3.4, 1.8, 5.2, 0, 2.4, 8.2); k.box(C.bronce, 1.5, 1.5, 3.2, 0, 4.9, 8.0); k.ball(C.bronce, 1.0, 0, 6.4, 9.7, 1, 1, 1, 1); k.ball(C.bronceD, 1.25, 0, 6.3, 9.2, 1, 1.05, 0.7, 1);
  [-0.5, 0.5].forEach(s => { k.box(C.bronce, 0.4, 0.7, 0.4, s, 4.2, 9.3); k.box(C.bronce, 0.4, 0.7, 0.4, s, 4.2, 6.8) }); k.cyl(C.bronce, 0.3, 0.42, 1.5, -1.3, 4.2, 8.6, 6); k.ball(C.bronce, 0.34, -1.3, 6.0, 8.6, 1, 1, 1, 1);
  // plinto con guirnaldas y columna estriada
  k.cyl(C.marmol, 2.9, 3.2, 1.7, 0, 10, 0, 12); k.cyl(C.marmolD, 2.5, 2.9, 0.6, 0, 11.7, 0, 12);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; k.ball(C.bronceD, 0.5, Math.sin(a) * 3.05, 10.9, Math.cos(a) * 3.05, 1.5, 0.7, 0.6) }
  k.cyl(C.marmol, 1.7, 2.0, 21.6, 0, 12.3, 0, 14);
  [17, 22.5, 28].forEach(y => { k.cyl(C.marmolD, 2.02, 2.06, 0.5, 0, y, 0, 14); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; k.ball(GOLD, 0.3, Math.sin(a) * 2.0, y + 0.25, Math.cos(a) * 2.0, 1.3, 0.8, 0.5) } });
  // capitel corintio, mirador y remate
  k.cyl(C.marmolD, 1.95, 1.75, 0.5, 0, 33.9, 0, 14); k.cyl(C.marmol2, 2.9, 1.9, 2.0, 0, 34.4, 0, 8, PI / 8);
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; k.ball(C.bronceD, 0.6, Math.sin(a) * 2.7, 35.9, Math.cos(a) * 2.7, 1, 1.2, 1) }
  k.box(C.marmol, 5.6, 0.5, 5.6, 0, 36.4, 0); k.box(C.marmolD, 5.9, 0.2, 5.9, 0, 36.9, 0);
  for (let i = 0; i < 4; i++) { const a = i * PI / 2; k.box(C.gold, 5.6, 0.1, 0.1, Math.sin(a) * 2.75, 37.95, Math.cos(a) * 2.75, a); for (let j = -3; j <= 3; j++) k.box(C.bronceD, 0.1, 0.85, 0.1, Math.sin(a) * 2.75 + Math.cos(a) * j * 0.9, 37.1, Math.cos(a) * 2.75 - Math.sin(a) * j * 0.9) }
  k.cyl(C.marmol2, 1.2, 1.6, 1.4, 0, 37.1, 0, 10); k.cyl(C.marmolD, 0.9, 1.2, 0.7, 0, 38.5, 0, 10);
  // ángel dorado: túnica, torso, alas, corona de laurel en alto y cadena rota
  const y0 = 39.2;
  k.cyl(GOLD, 0.42, 1.25, 3.1, 0, y0, 0, 9); k.box(GOLD, 1.3, 2.6, 0.5, 0, y0 + 0.2, -0.75, 0, 0.3); k.ball(GOLD, 0.72, 0, y0 + 3.5, 0, 1, 1.25, 0.85, 1); k.ball(GOLD, 0.44, 0, y0 + 4.75, 0.05, 1, 1, 1, 1);
  const wing = [[0, 0], [0.5, 2.0], [1.6, 3.9], [3.4, 5.2], [3.0, 3.4], [2.7, 2.0], [2.0, 0.9], [1.1, 0.1]];
  k.ext(GOLD, wing, 0.16, 0.25, y0 + 2.6, -0.6, -0.35); k.ext(GOLD, wing, 0.16, -0.25, y0 + 2.6, -0.6, 0.35, 0, 0, -1);
  k.beam(GOLD, [0.6, y0 + 4.0, 0.1], [1.5, y0 + 5.7, 0.9], 0.3); k.ring(GOLD, 0.55, 0.12, 1.65, y0 + 6.3, 1.0, 0.4, 10);
  k.beam(GOLD, [-0.6, y0 + 3.9, 0.1], [-1.4, y0 + 2.6, 0.7], 0.28); k.beam(GOLD, [-1.4, y0 + 2.6, 0.7], [-1.5, y0 + 1.7, 0.8], 0.12);
  k.beam(GOLD, [0.3, y0 + 0.3, 0.3], [0.5, y0 - 0.5, 0.9], 0.34);                                               // pie adelantado
  // farolas, banderas del Orgullo y bolardos
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + PI / 8; k.lamp(Math.sin(a) * 17.6, Math.cos(a) * 17.6, 0.3) }
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; k.prideFlag(Math.sin(a) * 27.6, Math.cos(a) * 27.6, 0.12, 9, a) }
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; k.cyl(C.hierro, 0.16, 0.2, 0.8, Math.sin(a) * 28.9, 0.12, Math.cos(a) * 28.9, 5) }
  // proyectores al pie que se encienden de noche
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; k.box(C.hierro, 0.7, 0.5, 0.7, Math.sin(a) * 9.6, 2.4, Math.cos(a) * 9.6, a); k.box(k.night('#fff2c0', '#ffd77a'), 0.5, 0.12, 0.5, Math.sin(a) * 9.6, 2.9, Math.cos(a) * 9.6, a) }
  return k.done();
}

// =====================================================================
// 2. CALLE ROSA (spawn) — peatonal de la Zona Rosa con arco arcoíris, terrazas y papel picado
// =====================================================================
// Hilera de casas en marco local: fachadas hacia +Z, fondo 20 m (z de −20 a 0), a lo largo de X
function filaCasas(T, defs, seed) {
  const k = new Kit(T); let x = -29, n = 0; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 };
  const WARM = k.night('#3a2a22', '#ffcf7a'), WIN = k.night('#2b3a55', '#ffe2a0');
  defs.forEach(([w, floors, col, trim, awn, neon]) => {
    const cx = x + w / 2, g0 = 4.2, fh = 3.3, H = g0 + floors * fh; x += w; n++;
    k.box(col, w - 0.15, H, 20, cx, 0, -10); k.box(trim, w - 0.05, 0.5, 20.3, cx, H, -10); k.box(trim, w, 0.3, 0.5, cx, g0 - 0.15, 0.1);
    // planta baja: escaparate cálido, puerta y toldo a rayas
    k.box(C.dark, w - 1.2, 3.3, 0.2, cx, 0.2, 0.05); k.box(WARM, w - 4.2, 2.3, 0.12, cx - 1.1, 0.9, 0.16); k.box(trim, 1.6, 3.0, 0.14, cx + w / 2 - 1.9, 0.2, 0.17); k.box(C.dark, 1.2, 2.7, 0.1, cx + w / 2 - 1.9, 0.2, 0.25);
    k.box(awn, w - 0.8, 0.16, 3.2, cx, 3.5, 1.55, 0, 0.22); const ns = Math.round((w - 0.8) / 1.5);
    for (let i = 0; i < ns; i += 2) k.box(C.white, (w - 0.8) / ns, 0.17, 3.2, cx - (w - 0.8) / 2 + (i + 0.5) * (w - 0.8) / ns, 3.51, 1.55, 0, 0.22);
    k.box(awn, w - 0.8, 0.45, 0.1, cx, 2.72, 3.1);
    // plantas altas: ventanas con marco, balcones con macetas
    const nw = Math.max(2, Math.round(w / 3.4));
    for (let f = 0; f < floors; f++) for (let i = 0; i < nw; i++) {
      const wx = cx - w / 2 + (i + 0.5) * w / nw, wy = g0 + f * fh + 0.8;
      k.box(trim, 1.7, 2.3, 0.14, wx, wy - 0.1, 0.03); k.box(WIN, 1.3, 1.9, 0.1, wx, wy + 0.1, 0.08);
      if (f === 0) { k.box(C.hierro, 2.2, 0.1, 0.8, wx, wy - 0.3, 0.4); k.box(C.hierro, 2.2, 0.7, 0.06, wx, wy - 0.25, 0.78); k.ball(i % 2 ? C.rosa : C.ama, 0.3, wx - 0.6, wy + 0.65, 0.6); k.ball(C.leaf2, 0.32, wx + 0.5, wy + 0.6, 0.6) }
    }
    // trasera hacia la otra calle: ventanas, portal y zócalo
    k.box(trim, w - 0.1, 1.0, 0.2, cx, 0, -20.05); k.box(C.dark, 1.5, 2.6, 0.14, cx, 0.1, -20.06); k.box(trim, 2.0, 0.3, 0.3, cx, 2.8, -20.1);
    [-1, 1].forEach(t => k.box(WIN, w / 2 - 2.6, 1.7, 0.12, cx + t * (w / 4 + 0.6), 1.3, -20.04));
    for (let f = 1; f <= floors; f++) for (let i = 0; i < nw; i++) k.box(WIN, 1.4, 1.8, 0.12, cx - w / 2 + (i + 0.5) * w / nw, g0 + (f - 1) * fh + 1.0, -20.04);
    // azotea: pretil, tinaco, sombrillas de terraza
    k.box(col, w - 0.15, 0.9, 0.3, cx, H + 0.5, -0.15); k.cyl(C.dark, 0.9, 0.9, 1.5, cx - w / 4, H + 1.3, -12, 8); k.box(C.cantera2, 2.2, 0.8, 2.2, cx - w / 4, H + 0.5, -12);
    if (n % 2) { k.cyl(C.white, 0.05, 0.05, 2.3, cx + 1, H + 0.5, -3, 4); k.cone(PICADO[n % 7], 1.7, 0.6, cx + 1, H + 2.6, -3, 8); k.ball(C.leaf, 0.7, cx - 2, H + 1.6, -1.6); k.box(C.terracota, 0.9, 0.8, 0.9, cx - 2, H + 0.5, -1.6) }
    // rótulo de neón (formas simples) y banderola arcoíris vertical
    const nm = k.night(neon, neon), ny = g0 + (floors - 1) * fh + 3.0 - (floors > 1 ? 0 : 0.2);
    if (n % 3 === 0) k.ext(nm, [[0, 0], [0.9, 0.85], [1.02, 1.3], [0.85, 1.75], [0.45, 1.9], [0, 1.5], [-0.45, 1.9], [-0.85, 1.75], [-1.02, 1.3], [-0.9, 0.85]], 0.14, cx, H - 2.4, 0.3);
    else if (n % 3 === 1) { k.ring(nm, 0.7, 0.1, cx, ny - 0.1, 0.3, 0, 10); k.box(nm, 0.12, 1.0, 0.12, cx, ny - 0.6, 0.3) }
    else { for (let i = 0; i < 3; i++) k.box(nm, w * 0.42 - i * 1.1, 0.14, 0.12, cx, ny - 0.5 + i * 0.32, 0.3) }
    if (n % 2 === 0) { k.beam(C.hierro, [cx + w / 2 - 0.8, H - 0.6, 0], [cx + w / 2 - 0.8, H - 0.6, 1.3], 0.08); RAINBOW.forEach((c, i) => k.box(c, 0.08, 3.4, 0.2, cx + w / 2 - 0.8, H - 4.1, 0.25 + i * 0.2)) }
    // terraza: veladores con sombrilla
    const nt = Math.max(1, Math.floor(w / 6));
    for (let i = 0; i < nt; i++) {
      const tx = cx - w / 2 + (i + 0.5) * w / nt + (R() - 0.5), tz = 5.0;
      k.cyl(C.white, 0.6, 0.6, 0.06, tx, 0.8, tz, 8); k.cyl(C.dark, 0.06, 0.06, 0.8, tx, 0.12, tz, 4);
      [-1, 1].forEach(s => { k.box(awn, 0.45, 0.5, 0.45, tx + s * 1.0, 0.12, tz); k.box(awn, 0.06, 0.5, 0.45, tx + s * 1.22, 0.6, tz) });
      k.cyl(C.white, 0.05, 0.05, 2.6, tx, 0.12, tz, 4); k.cone(i % 2 ? C.ama : C.rosaL, 1.6, 0.6, tx, 2.5, tz, 8);
    }
  });
  return k;
}
function buildCalleRosa(T) {
  const k = new Kit(T);
  k.box(C.pave, 60, 0.12, 60, 0, 0, 0); k.box(C.paveR, 18, 0.06, 60, 0, 0.1, 0);
  for (let i = 0; i < 9; i++) k.box(C.paveR2, 18, 0.03, 0.5, 0, 0.15, -26 + i * 6.5);                              // cenefas del adoquín
  k.box(C.white, 0.35, 0.03, 60, -8.8, 0.15, 0); k.box(C.white, 0.35, 0.03, 60, 8.8, 0.15, 0);
  k.rainbow(0, -27, 18, 0.9, 0, 0.17); k.rainbow(0, 27.2, 18, 0.9, 0, 0.17);
  // hileras de casas a ambos lados (oeste y este)
  const P = [C.rosa, C.anil, C.ama, C.turq, C.nar, C.mor, C.lima, C.rosaL];
  k.add(filaCasas(T, [[15, 2, C.rosa, C.white, C.ama, '#ffe45e'], [13, 3, C.anil, C.ama, C.rosaL, '#ff6ec7'], [16, 2, C.ama, C.rosa, C.turq, '#ff3fa4'], [14, 3, C.turq, C.white, C.nar, '#fff06a']], 7), -9, 0, 0, PI / 2);
  k.add(filaCasas(T, [[14, 3, C.nar, C.anil, C.white, '#7df9ff'], [16, 2, C.rosaL, C.anil, C.ama, '#fff06a'], [12, 3, C.mor, C.ama, C.rosa, '#ff8ad8'], [16, 2, C.anilL, C.white, C.rosa, '#ff6ec7']], 23), 9, 0, 0, -PI / 2);
  // murales en las medianeras que dan a las calles norte y sur
  const HP = [[0, 0], [0.9, 0.85], [1.02, 1.3], [0.88, 1.7], [0.52, 1.9], [0.2, 1.8], [0, 1.5], [-0.2, 1.8], [-0.52, 1.9], [-0.88, 1.7], [-1.02, 1.3], [-0.9, 0.85]];
  const heart = (x, z, y, c, s = 1) => k.ext(c, HP.map(p => [p[0] * s * 2.6, p[1] * s * 2.6]), 0.12, x, y, z);
  heart(-19, 28.98, 3.0, C.white, 1.3); heart(-19, 29.04, 3.9, C.ama, 0.95); heart(-19, 29.1, 5.0, C.rosaL, 0.55); RAINBOW.forEach((c, i) => k.box(c, 20, 0.36, 0.1, -19, 0.3 + i * 0.36, 28.98));
  k.disc(C.ama, 2.6, 0.12, 19, 6.2, 28.98, 0, 14); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; k.box(C.nar, 0.5, 1.5, 0.1, 19 + Math.sin(a) * 3.2, 6.2 + Math.cos(a) * 3.2 - 0.0, 28.98, 0, 0, -a) } PICADO.forEach((c, i) => k.box(c, 2.4, 1.6, 0.1, 10.9 + i * 2.7, 0.3, 28.98));
  PICADO.concat(PICADO).forEach((c, i) => { k.box(c, 1.42, 9.5, 0.1, -28.2 + i * 1.42, 0.3, -28.98); k.box(PICADO[(i * 3 + 1) % 7], 1.42, 9.5, 0.1, 9.8 + i * 1.42, 0.3, -28.98) });
  heart(19, -29.06, 3.6, C.white, 1.2); heart(19, -29.12, 4.5, C.rosa, 0.85); k.disc(C.rosa, 2.4, 0.12, -19, 6.0, -29.06, 0, 14); k.disc(C.white, 1.5, 0.14, -19, 6.0, -29.08, 0, 14); k.disc(C.rosa, 0.7, 0.16, -19, 6.0, -29.1, 0, 10);
  // arco arcoíris sobre la calle (bandas concéntricas) con pilonos floridos
  RAINBOW.forEach((c, i) => k.ring(k.m(c, { em: c, ei: 0.25 }), 8.3 - i * 0.56, 0.3, 0, 0.6, 9, 0, 22, PI));
  [-1, 1].forEach(s => { k.box(C.white, 3.9, 0.6, 1.6, s * 6.9, 0.12, 9); k.box(C.rosa, 3.7, 0.16, 1.4, s * 6.9, 0.72, 9); for (let i = 0; i < 4; i++) k.ball([C.rosa, C.ama, C.nar, C.rosaL][i], 0.42, s * (5.6 + i * 0.85), 1.0, 9 + (i % 2 ? 0.45 : -0.45)) });
  // papel picado de fachada a fachada
  [-22.5, -15, -7, 1.5, 15.5, 22].forEach((z, i) => k.papel([-9, 8.6, z], [9, 8.6, z], 14, 1.1, i * 2));
  // jacarandas con alcorque-banco, farolas y macetones
  [[-5.6, -23], [5.6, -17], [-5.6, -9], [5.6, -2]].forEach(([x, z]) => { k.cyl(C.white, 1.5, 1.5, 0.5, x, 0.12, z, 10); k.cyl(C.tierra, 1.25, 1.25, 0.06, x, 0.6, z, 10); k.jaca(x, z, 1.05, 0.55, false); k.cyl(C.jacP, 2.6, 2.6, 0.03, x, 0.17, z, 10) });
  [-25, -12, 2, 16].forEach((z, i) => k.lamp(i % 2 ? -7.6 : 7.6, z, 0.12, 5));
  [[7.4, -24], [-7.4, -17], [7.4, -9], [-7.4, 20], [7.4, 21]].forEach(([x, z], i) => k.pot(x, z, 0.12, P[i], 1.5));
  k.bench(5.4, -10, -PI / 2, 0.12, C.rosa); k.bench(-5.4, -16, PI / 2, 0.12, C.anil); k.bench(-5.6, 0, PI / 2, 0.12, C.turq);
  // puesto de tacos con toldo a rayas y trompo
  const tx = -4.6, tz = 15.5;
  k.box(C.white, 3.4, 1.0, 1.7, tx, 0.12, tz); k.box(C.rosa, 3.5, 0.12, 1.8, tx, 1.12, tz); k.box(C.alu, 3.2, 0.08, 1.5, tx, 1.24, tz);
  [[-1.6, -0.8], [1.6, -0.8], [-1.6, 0.8], [1.6, 0.8]].forEach(([a, b]) => k.cyl(C.alu, 0.05, 0.05, 2.9, tx + a, 0.12, tz + b, 4));
  for (let i = 0; i < 6; i++) k.box(i % 2 ? C.white : C.verde, 0.62, 0.12, 2.3, tx - 1.55 + i * 0.62, 3.0, tz, 0, 0, 0);
  k.box(C.rojo, 3.72, 0.4, 0.06, tx, 2.62, tz + 1.15); k.cyl(C.terracota, 0.22, 0.34, 0.9, tx + 1.0, 1.32, tz, 7); k.ball(C.ama, 0.16, tx + 1.0, 2.3, tz); k.cyl(C.alu, 0.03, 0.03, 1.2, tx + 1.0, 1.3, tz, 4);
  k.cyl(C.dark, 0.4, 0.4, 0.1, tx - 0.8, 1.32, tz, 8); for (let i = 0; i < 3; i++) k.cyl([C.rojo, C.verde, C.amaD][i], 0.13, 0.11, 0.28, tx - 0.3 + i * 0.32, 1.32, tz + 0.5, 6);
  // globos y banderas del Orgullo
  k.prideFlag(-8.2, 27.5, 0.12, 8.5, 0); k.prideFlag(8.2, -27.5, 0.12, 8.5, PI);
  [[6.6, 14.2], [-7.2, -3.5]].forEach(([x, z]) => RAINBOW.forEach((c, i) => { const a = i / 6 * TAU; k.ball(c, 0.38, x + Math.sin(a) * 0.5, 3.2 + (i % 3) * 0.5, z + Math.cos(a) * 0.5, 1, 1.2, 1, 0); k.beam(C.white, [x, 0.9, z], [x + Math.sin(a) * 0.5, 3.0 + (i % 3) * 0.5, z + Math.cos(a) * 0.5], 0.025) }));
  return k.done();
}

// =====================================================================
// 3. PALACIO DE MÁRMOL — palacio blanco con cúpula naranja y amarilla
// =====================================================================
function pegaso(k, x, z, ry) {
  const c = Math.cos(ry), s = Math.sin(ry), L = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
  k.box(C.marmol, 3.2, 3.4, 4.4, x, 0.2, z, ry); k.box(C.marmolD, 3.6, 0.4, 4.8, x, 3.6, z, ry); k.box(C.marmolD, 3.6, 0.5, 4.8, x, 0.2, z, ry);
  const b = L(0, 0), h = L(0, 1.5), t = L(0, -1.4);
  k.ball(C.bronce, 0.95, b[0], 5.6, b[1], 0.8, 0.85, 1.5, 1); k.beam(C.bronce, [h[0], 5.9, h[1]], [L(0, 2.1)[0], 7.3, L(0, 2.1)[1]], 0.55); k.ball(C.bronce, 0.45, L(0, 2.45)[0], 7.5, L(0, 2.45)[1], 0.8, 0.8, 1.3, 1);
  [[0.4, 1.0], [-0.4, 1.0], [0.4, -1.0], [-0.4, -1.0]].forEach(([dx, dz], i) => { const p = L(dx, dz), q = L(dx, dz + (i < 2 ? 0.6 : -0.3)); k.beam(C.bronce, [p[0], 5.3, p[1]], [q[0], i < 2 ? 4.6 : 4.0, q[1]], 0.26) });
  k.beam(C.bronce, [t[0], 5.9, t[1]], [L(0, -2.2)[0], 5.0, L(0, -2.2)[1]], 0.22);
  const wing = [[0, 0], [0.3, 1.5], [1.4, 2.8], [3.0, 3.4], [2.3, 2.0], [1.7, 0.8], [0.9, 0]];
  k.ext(C.bronce, wing, 0.14, L(0.5, 0.2)[0], 6.0, L(0.5, 0.2)[1], ry - 0.5); k.ext(C.bronce, wing, 0.14, L(-0.5, 0.2)[0], 6.0, L(-0.5, 0.2)[1], ry + 0.5, 0, 0, -1);
  k.ball(C.bronce, 0.4, b[0], 6.9, b[1], 1, 1.3, 1, 1); k.ball(C.bronce, 0.26, b[0], 7.6, b[1], 1, 1, 1, 1);    // jinete
}
function buildPalacio(T) {
  const k = new Kit(T), GL = k.night('#2c3e5c', '#ffd98a'), cz = -9;
  const DOME = [C.nar, '#f58a1f', '#f7a428', '#f9bd2e', C.ama].map(c => k.m(c, { rough: 0.45, metal: 0.15 })), RIB = C.bronceD;
  k.box(C.pave, 134, 0.12, 60, 0, 0, 0); k.box(C.marmol2, 86, 0.1, 21, 0, 0.1, 19);
  for (let i = -4; i <= 4; i++) k.box(C.marmolD, 0.4, 0.03, 21, i * 9.5, 0.2, 19); k.box(C.marmolD, 86, 0.03, 0.4, 0, 0.2, 16); k.box(C.marmolD, 86, 0.03, 0.4, 0, 0.2, 24);
  // cuerpo principal con zócalo, pilastras y ventanales de arco
  k.box(C.marmolD, 80, 1.2, 34, 0, 0.1, cz); k.box(C.marmol, 78, 15, 32, 0, 1.3, cz); k.box(C.marmol2, 79.4, 0.9, 33.4, 0, 16.3, cz); k.box(C.marmol, 77, 1.6, 31, 0, 17.2, cz);
  const zf = cz + 16;
  [-1, 1].forEach(s => {
    for (let i = 0; i < 4; i++) {
      const x = s * (17.5 + i * 4.3);
      k.arch(GL, 2.6, 8.4, x, 5.6, zf + 0.06, 0, false, 0.2, 5); k.box(C.marmol2, 3.2, 0.5, 0.5, x, 5.1, zf + 0.2); k.box(GL, 2.4, 2.2, 0.15, x, 1.9, zf + 0.05);
      k.box(C.marmol2, 0.9, 13.6, 0.5, x + s * 2.15, 1.3, zf + 0.25); k.box(C.marmolD, 1.2, 0.5, 0.7, x + s * 2.15, 14.9, zf + 0.3);
      k.ball(C.marmol2, 0.55, x, 14.8, zf + 0.25, 1.6, 0.8, 0.5);
    }
    // pabellones extremos con frontón curvo y esculturas
    const px = s * 36.5;
    k.box(C.marmol, 13, 18.5, 36, px, 1.3, cz); k.box(C.marmol2, 13.8, 0.9, 36.8, px, 19.8, cz); k.box(C.marmol, 12, 1.4, 35, px, 20.7, cz);
    k.arch(C.marmol2, 9, 5.5, px, 20.7, cz + 17.6, 0, false, 0.8, 8); k.ball(C.marmolD, 1.3, px, 22.6, cz + 18.0, 1.6, 1, 0.5, 1);
    k.arch(GL, 4.4, 11, px, 4.6, cz + 18.06, 0, false, 0.2, 6); k.box(C.marmol2, 6, 0.6, 1.4, px, 4.0, cz + 18.5); k.box(GL, 3.6, 2.2, 0.15, px, 1.5, cz + 18.05);
    [-1, 1].forEach(t => { k.cyl(C.marmol2, 0.55, 0.62, 11.6, px + t * 4.2, 4.6, cz + 18.7, 8); k.box(C.marmolD, 1.5, 0.6, 1.5, px + t * 4.2, 16.2, cz + 18.7); k.box(C.marmolD, 1.6, 3.4, 1.6, px + t * 4.2, 1.3, cz + 18.7); k.ball(C.marmol, 0.7, px + t * 4.2, 17.6, cz + 18.7, 1, 1.5, 1) });
    for (let j = 0; j < 5; j++) { const z = cz - 12 + j * 6; k.arch(GL, 2.4, 8, px + s * 6.56, 5.4, z, s * PI / 2, false, 0.2, 5); k.box(C.marmol2, 0.5, 13.5, 0.9, px + s * 6.6, 1.3, z + 3) }
    k.dome(DOME, 5.2, 4.6, px, 22.1, cz + 4, 10); k.cyl(C.marmol2, 5.4, 5.6, 1.2, px, 21.0, cz + 4, 10); k.cyl(RIB, 0.3, 0.5, 1.2, px, 26.6, cz + 4, 6); k.ball(C.gold, 0.4, px, 28.1, cz + 4);
  });
  for (let i = -19; i <= 19; i++) if (Math.abs(i) > 7) k.box(C.marmol2, 0.35, 1.1, 0.35, i * 1.6, 18.8, zf - 0.6);  // balaustrada
  k.box(C.marmol2, 62, 0.25, 0.5, 0, 19.9, zf - 0.6);
  // pabellón central: gran arco, columnas pareadas, grupo escultórico
  k.box(C.marmol, 30, 19.5, 8, 0, 1.3, zf + 1); k.archWall(C.marmol, 30, 21, 3.4, [{ x: 0, w: 13, h: 16 }], 0, 1.3, zf + 6.4, 0, 10);
  k.box(C.marmol2, 31, 1.0, 13, 0, 22.3, zf + 1.6); k.box(C.marmol, 28, 1.8, 11, 0, 23.3, zf + 1.4);
  k.arch(GL, 12.6, 15.6, 0, 1.3, zf + 4.9, 0, false, 0.2, 10); k.box(C.bronceD, 12.4, 0.5, 0.5, 0, 6.6, zf + 5.1); for (let i = -2; i <= 2; i++) k.box(C.bronceD, 0.3, 14, 0.4, i * 2.4, 1.3, zf + 5.1);
  for (let i = -1; i <= 1; i++) { k.box(C.bronceD, 2.0, 4.2, 0.3, i * 3.6, 1.3, zf + 5.2); k.box(k.night('#5a4a30', '#ffcf7a'), 1.5, 3.6, 0.1, i * 3.6, 1.5, zf + 5.4) }
  [-1, 1].forEach(s => {
    [8.4, 11.2].forEach(dx => { k.box(C.marmolD, 1.9, 3.6, 1.9, s * dx, 1.3, zf + 8.9); k.cyl(C.marmol2, 0.7, 0.8, 12.6, s * dx, 4.9, zf + 8.9, 10); k.box(C.marmolD, 1.9, 0.8, 1.9, s * dx, 17.5, zf + 8.9) });
    k.box(C.marmol2, 5.6, 0.9, 2.6, s * 9.8, 18.3, zf + 8.8); k.ball(C.marmol, 1.0, s * 9.8, 20.4, zf + 8.8, 1.3, 1.4, 0.9, 1); k.ball(C.marmol, 0.5, s * 9.8, 22.1, zf + 8.8, 1, 1, 1, 1); k.ball(C.marmol, 0.7, s * 11.3, 19.9, zf + 8.8, 1, 1, 1, 1);
    k.box(GL, 3.0, 9, 0.15, s * 12.6, 6.6, zf + 5.05); k.box(GL, 3.0, 2.4, 0.15, s * 12.6, 2.2, zf + 5.05);
  });
  k.ring(C.marmol2, 7.0, 0.55, 0, 10.8, zf + 8.2, 0, 14, PI); k.ball(C.marmol, 1.5, 0, 18.4, zf + 8.4, 1.8, 1.1, 0.6, 1); k.ball(C.marmol, 0.8, 0, 20.2, zf + 8.4, 1, 1.2, 0.7, 1);
  [-1, 1].forEach(s => { k.ball(C.marmol, 0.9, s * 3.4, 17.3, zf + 8.4, 1.4, 1, 0.6, 1); k.ball(C.marmol, 0.5, s * 4.2, 18.5, zf + 8.4, 1, 1, 1, 1) });
  // escalinata
  for (let i = 0; i < 4; i++) k.box(i % 2 ? C.marmol2 : C.marmol, 26 + i * 1.6, 0.3, 2.2 + i * 1.0, 0, 0.1 + (3 - i) * 0.3, zf + 10.4 + i * 0.5);
  // triple cúpula: tambor con ventanas, franjas naranja→amarillo, nervios y águila
  const dz = cz - 1, y1 = 18.8;
  k.box(C.marmol, 34, 3.2, 26, 0, y1, dz); k.box(C.marmol2, 35, 0.6, 27, 0, y1 + 3.2, dz);
  k.cyl(C.marmol, 12.2, 12.6, 4.4, 0, y1 + 3.8, dz, 16); k.cyl(C.marmol2, 12.8, 12.8, 0.6, 0, y1 + 8.2, dz, 16);
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + PI / 16; k.box(GL, 2.2, 2.6, 0.2, Math.sin(a) * 12.25, y1 + 4.8, Math.cos(a) * 12.25, a) }
  const dy = y1 + 8.8, R = 12, Hd = 11.5;
  k.dome(DOME, R, Hd, 0, dy, dz, 16, 0, 10);
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; let p = null; for (let j = 0; j <= 6; j++) { const t = j / 6 * PI / 2 * 0.93, r = (R + 0.12) * Math.cos(t), q = [Math.sin(a) * r, dy + Hd * Math.sin(t) + 0.05, dz + Math.cos(a) * r]; if (p) k.beam(RIB, p, q, 0.32, 0.22); p = q } }
  k.cyl(RIB, 1.6, 2.0, 0.8, 0, dy + Hd - 0.3, dz, 10); k.cyl(k.night('#ffe6a0', '#ffd070'), 1.2, 1.3, 1.8, 0, dy + Hd + 0.5, dz, 8); k.dome(RIB, 1.5, 1.2, 0, dy + Hd + 2.3, dz, 8);
  const ey = dy + Hd + 3.5; k.ball(C.bronce, 0.7, 0, ey + 0.6, dz, 0.9, 1.2, 0.9, 1); k.ball(C.bronce, 0.36, 0, ey + 1.7, dz + 0.2, 1, 1, 1, 1);
  const ew = [[0, 0], [0.4, 1.4], [1.8, 2.5], [3.2, 2.4], [2.2, 1.3], [1.2, 0.3]]; k.ext(C.bronce, ew, 0.14, 0.2, ey + 0.4, dz); k.ext(C.bronce, ew, 0.14, -0.2, ey + 0.4, dz, 0, 0, 0, -1);
  // semicúpulas laterales, frontal y trasera
  [[-18.5, 0, 6.6], [18.5, 0, 6.6], [0, 14.2, 6.2], [0, -12.6, 5.2]].forEach(([x, z, r]) => {
    k.cyl(C.marmol, r + 0.3, r + 0.5, 2.6, x, y1 + (x ? 0 : 3.4), dz + z, 12); const yy = y1 + (x ? 2.6 : 6.0);
    k.dome(DOME, r, r * 0.86, x, yy, dz + z, 12, 0, 8); k.cyl(RIB, 0.4, 0.7, 1.0, x, yy + r * 0.86 - 0.2, dz + z, 6); k.ball(C.gold, 0.45, x, yy + r * 0.86 + 1.2, dz + z);
  });
  // plaza: pegasos, jardines de la alameda, jacarandas, fuentes
  [[-21, 15.5, 0.5], [21, 15.5, -0.5], [-30, 25, 0.8], [30, 25, -0.8]].forEach(([x, z, r]) => pegaso(k, x, z, r));
  [-1, 1].forEach(s => {
    k.box(C.grass, 21, 0.3, 56, s * 55.5, 0.1, 0); k.box(C.pave2, 21, 0.06, 3, s * 55.5, 0.38, 6); k.box(C.pave2, 3, 0.06, 56, s * 55.5, 0.38, 0);
    k.cyl(C.marmol2, 3.4, 3.6, 0.9, s * 55.5, 0.4, 6, 12); k.cyl(C.agua, 3.0, 3.0, 0.1, s * 55.5, 1.22, 6, 12); k.cyl(C.marmol, 0.4, 0.7, 2.2, s * 55.5, 1.2, 6, 8); k.cyl(C.marmol2, 1.5, 0.5, 0.4, s * 55.5, 3.3, 6, 10); k.ball(C.bronce, 0.5, s * 55.5, 4.2, 6, 1, 1.4, 1, 1);
    [[49.5, -17], [61, -15.5], [50, -4], [62, 18], [49.5, 20], [60.5, 1]].forEach(([x, z], i) => k.jaca(s * x, z, 0.95 + (i % 3) * 0.1, 0.4));
    [[51.5, 13], [59.5, -12]].forEach(([x, z]) => { k.box(C.rosa, 5, 0.3, 2.4, s * x, 0.4, z); k.ball(C.rosaL, 0.7, s * x, 0.9, z, 2.6, 0.5, 1.2) });
    k.bench(s * 52.6, 0.5, s * PI / 2, 0.44); k.bench(s * 58.4, 11.5, -s * PI / 2, 0.44);
    [[45.6, 27], [45.6, 10], [65, 27]].forEach(([x, z]) => k.lamp(s * x, z, 0.12, 5)); k.lamp(s * 12, 27, 0.12, 5.2);
  });
  return k.done();
}

// =====================================================================
// 4. ZÓCALO — plaza mayor con asta bandera gigante, catedral, palacio rojo y portales
// =====================================================================
function catedral(T) {
  const k = new Kit(T), ST = C.cantera, ST2 = C.cantera2, DK = '#3a2c22', WH = C.marmol, cx = -11;
  const BELL = [[4.1, 0], [4.0, 1.2], [3.5, 2.6], [2.5, 3.9], [1.5, 4.8], [1.0, 5.6], [0.9, 6.2]];
  // nave y crucero
  k.box(ST2, 52, 15, 44, cx, 0, -22); k.box(ST, 22, 20, 44, cx, 0, -22); k.box(ST2, 23, 0.6, 44.6, cx, 20, -22); k.box(ST, 52, 20, 12, cx, 0, -27); k.box(ST2, 53, 0.6, 13, cx, 20, -27);
  for (let i = 0; i < 6; i++) [-1, 1].forEach(s => { k.box(ST, 1.4, 16.5, 2.4, cx + s * 26.4, 0, -40 + i * 6.4); k.arch(k.night('#3b4a66', '#ffd98a'), 1.8, 4.6, cx + s * 26.05, 6.5, -37 + i * 6.4, s * PI / 2, false, 0.2, 4) });
  // fachada: tres portadas con relieves de mármol blanco y contrafuertes de voluta
  k.box(ST, 30, 22, 2.2, cx, 0, -0.6);
  [[0, 9, 25], [-10.4, 7, 19], [10.4, 7, 19]].forEach(([dx, w, h]) => {
    const x = cx + dx; k.box(ST2, w, h, 1.4, x, 0, 0.6); k.arch(DK, w * 0.42, h * 0.3, x, 0, 1.36, 0, false, 0.2, 6);
    k.box(WH, w * 0.5, h * 0.2, 0.3, x, h * 0.4, 1.35); k.box(WH, w * 0.3, h * 0.13, 0.3, x, h * 0.72, 1.35);
    [-1, 1].forEach(s => { [0, 1].forEach(t => { k.cyl(WH, 0.3, 0.34, h * 0.32, x + s * (w * 0.31 + t * 0.9), 0.9, 1.6, 6); k.cyl(WH, 0.26, 0.3, h * 0.26, x + s * (w * 0.31 + t * 0.9), h * 0.4, 1.6, 6) }); k.box(ST, 2.2, 0.9, 1.2, x + s * (w * 0.31 + 0.45), 0, 1.6); k.box(ST, w * 0.26, 0.45, 1.0, x + s * (w * 0.31 + 0.45), h * 0.345, 1.6); k.box(ST, w * 0.26, 0.45, 1.0, x + s * (w * 0.31 + 0.45), h * 0.67, 1.6) });
    k.box(ST, w + 0.5, 0.6, 1.9, x, h, 0.6);
  });
  [-5.2, 5.2, -15.3, 15.3].forEach(dx => { const h = Math.abs(dx) < 8 ? 21 : 16; k.box(ST, 1.9, h, 3.2, cx + dx, 0, 1.2); k.ext(ST, [[0, 0], [2.6, 0], [2.4, 1.2], [1.2, 2.0], [0.9, 5.0], [0, 6.2]], 1.9, cx + dx, h - 6.2, 2.8, -PI / 2) });
  // remate central: reloj y estatuas
  k.box(ST, 8, 4.2, 1.6, cx, 25.6, 0.6); k.arch(ST2, 8.6, 3.2, cx, 29.8, 0.6, 0, false, 1.6, 8); k.disc(WH, 1.25, 0.3, cx, 28.0, 1.5); k.disc(DK, 1.0, 0.34, cx, 28.0, 1.52);
  k.box(C.gold, 0.1, 0.8, 0.1, cx, 28.0, 1.72); k.box(C.gold, 0.6, 0.1, 0.1, cx + 0.3, 28.0, 1.72);
  [-3.4, 0, 3.4].forEach((dx, i) => { const y = i === 1 ? 33.0 : 29.8; k.cyl(WH, 0.3, 0.55, 2.0, cx + dx, y, 0.6, 6); k.ball(WH, 0.34, cx + dx, y + 2.3, 0.6, 1, 1, 1, 1) });
  for (let i = -9; i <= 9; i++) if (Math.abs(i) > 3) k.box(ST2, 0.4, 1.3, 0.4, cx + i * 1.5, 22.6, 0.4); k.box(ST2, 30, 0.3, 0.6, cx, 23.9, 0.4);
  // torres gemelas: fuste, dos cuerpos de campanas y remate en forma de campana
  [-1, 1].forEach(s => {
    const x = cx + s * 21.5, z = -5.5;
    k.box(ST, 12, 24, 12, x, 0, z); k.box(ST2, 12.8, 0.8, 12.8, x, 24, z); [8, 15].forEach(y => k.box(k.night('#3b4a66', '#ffd98a'), 1.6, 3.2, 0.2, x, y, z + 6.02)); k.box(ST2, 12.3, 0.5, 12.3, x, 12.6, z);
    [[10.4, 9.5, 24.8, 3], [8.6, 7.5, 35.1, 2]].forEach(([w, h, y, n]) => {
      k.box(DK, w - 1.2, h - 0.6, w - 1.2, x, y, z);
      for (let f = 0; f < 4; f++) { const a = f * PI / 2; k.archWall(ST, w, h, 0.7, n === 3 ? [{ x: -w * 0.3, w: w * 0.2, h: h * 0.72 }, { x: 0, w: w * 0.24, h: h * 0.8 }, { x: w * 0.3, w: w * 0.2, h: h * 0.72 }] : [{ x: -w * 0.22, w: w * 0.26, h: h * 0.76 }, { x: w * 0.22, w: w * 0.26, h: h * 0.76 }], x + Math.sin(a) * (w / 2 - 0.35), y, z + Math.cos(a) * (w / 2 - 0.35), a, 5) }
      k.box(ST2, w + 0.8, 0.8, w + 0.8, x, y + h, z);
      [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([a, b]) => { k.cyl(ST, 0.35, 0.5, 1.6, x + a * (w / 2 + 0.1), y + h + 0.8, z + b * (w / 2 + 0.1), 6); k.ball(ST2, 0.42, x + a * (w / 2 + 0.1), y + h + 2.7, z + b * (w / 2 + 0.1)) });
    });
    [0, 1].forEach(f => { k.ball(C.bronceD, 0.9, x, 30.5, z + (f ? 4.6 : -4.6), 1, 1.2, 1, 1); k.ball(C.bronceD, 0.9, x + (f ? 4.6 : -4.6), 30.5, z, 1, 1.2, 1, 1) });
    k.lathe(ST, BELL, x, 43.4, z, 10); k.cyl(ST2, 4.3, 4.3, 0.5, x, 43.2, z, 10); k.ball(ST2, 0.9, x, 50.2, z, 1, 1, 1, 1); k.box(C.gold, 0.22, 2.6, 0.22, x, 51, z); k.box(C.gold, 1.5, 0.22, 0.22, x, 52.5, z);
  });
  // cúpula del crucero con linterna
  k.cyl(ST, 7.6, 7.8, 6.5, cx, 20.6, -27, 8, PI / 8); k.cyl(ST2, 8.2, 8.2, 0.6, cx, 27.1, -27, 8, PI / 8);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; k.arch(k.night('#3b4a66', '#ffd98a'), 1.9, 4.2, cx + Math.sin(a) * 7.25, 21.8, -27 + Math.cos(a) * 7.25, a, false, 0.2, 4) }
  k.dome([C.cantera, '#c9bfa6'], 7.4, 6.4, cx, 27.7, -27, 12); k.cyl(ST, 1.5, 1.7, 3.2, cx, 33.8, -27, 8); k.dome(ST2, 1.7, 1.5, cx, 37, -27, 8); k.box(C.gold, 0.2, 2.2, 0.2, cx, 38.4, -27); k.box(C.gold, 1.2, 0.2, 0.2, cx, 39.7, -27);
  // sagrario: muros de tezontle rojo y portada churrigueresca
  const sx = 28;
  k.box(C.tezontle, 24, 15, 26, sx, 0, -13.5); k.box(ST2, 24.8, 0.7, 26.8, sx, 15, -13.5); k.box(ST, 24.2, 1.4, 0.8, sx, 0, -0.3);
  k.ext(ST, [[-7, 0], [7, 0], [7, 11], [4.6, 15.5], [2, 19], [0, 21.5], [-2, 19], [-4.6, 15.5], [-7, 11]], 0.9, sx, 0, -0.2);
  k.ext(WH, [[-5.4, 6.4], [5.4, 6.4], [5.4, 10.6], [3.2, 14.4], [0, 18.6], [-3.2, 14.4], [-5.4, 10.6]], 0.3, sx, 0, 0.35);
  k.arch(DK, 3.4, 5.6, sx, 0, 0.36, 0, false, 0.25, 6); [-1, 1].forEach(s => { [2.6, 4.2, 5.8].forEach(d => k.cyl(ST2, 0.32, 0.4, 10.6, sx + s * d, 0, 0.75, 6)); k.box(k.night('#3b4a66', '#ffd98a'), 1.6, 3.4, 0.2, sx + s * 9.6, 6, -0.42) });
  k.ball(ST2, 0.6, sx, 22, -0.2, 1, 1.4, 1, 1); k.cyl(ST, 5.2, 5.4, 3, sx, 15.7, -13.5, 8, PI / 8); k.dome(['#c9bfa6'], 5.2, 4.4, sx, 18.7, -13.5, 10); k.cyl(ST, 0.8, 1, 1.8, sx, 23, -13.5, 6); k.ball(C.gold, 0.4, sx, 25.2, -13.5);
  // atrio con verja
  k.box(C.pave2, 82, 0.3, 9, 2, 0.1, 6.2);
  for (let i = 0; i <= 13; i++) { const x = -38.5 + i * 6.23; if (Math.abs(x - cx) < 5 || Math.abs(x - sx) < 3) continue; k.cyl(ST2, 0.3, 0.38, 2.0, x, 0.4, 10.4, 6); k.ball(ST2, 0.36, x, 2.6, 10.4) }
  [[-36.5, -18.1], [-3.9, 23], [33, 42.5]].forEach(([a, b]) => { k.box(C.hierro, b - a, 0.1, 0.1, (a + b) / 2, 1.9, 10.4); k.box(C.hierro, b - a, 0.1, 0.1, (a + b) / 2, 0.9, 10.4) });
  return k;
}
function palacioRojo(T) {
  // marco local: fachada hacia +Z, 108 m de largo
  const k = new Kit(T), TZ = C.tezontle, ST = C.cantera, GL = k.night('#2e3a52', '#ffd98a'), L = 108;
  k.box(ST, L, 4.6, 12, 0, 0, -6); k.box(TZ, L, 9.4, 12, 0, 4.6, -6); k.box(ST, L + 0.6, 0.6, 12.6, 0, 14, -6); k.box(ST, L + 0.3, 0.35, 0.5, 0, 9.3, 0.15);
  for (let i = -17; i <= 17; i++) {
    const x = i * 3.0; if ([0, -9, 9].includes(i)) continue;
    k.box(ST, 1.5, 2.6, 0.2, x, 5.6, 0.05); k.box(GL, 1.0, 2.1, 0.12, x, 5.8, 0.14);
    k.box(GL, 1.0, 2.0, 0.12, x, 10.6, 0.06);
  }
  for (let i = -17; i <= 17; i++) k.box(ST, 1.5, 0.9, 0.5, i * 3.1, 14.6, -0.3);                                  // almenas
  [0, -27, 27].forEach(x => {
    const c = x === 0; k.box(ST, c ? 13 : 8, c ? 17 : 15.2, 1.0, x, 0, 0.2); k.arch('#3a2c22', c ? 4.2 : 3.4, c ? 6.4 : 5.6, x, 0, 0.72, 0, false, 0.2, 6);
    k.box(GL, 1.6, 3.0, 0.15, x, 9.6, 0.72); k.box(C.hierro, c ? 6 : 4, 0.7, 0.9, x, 9.0, 0.8); [-1, 1].forEach(s => { k.cyl(C.marmol2, 0.3, 0.36, 7.4, x + s * (c ? 3.2 : 2.6), 0, 0.9, 6); k.cyl(C.marmol2, 0.26, 0.3, 4.6, x + s * (c ? 3.2 : 2.6), 9.2, 0.9, 6) });
  });
  // remate central con nicho de la campana, reloj y bandera
  k.archWall(ST, 9, 6.4, 1.4, [{ x: 0, w: 2.6, h: 3.6 }], 0, 17, 0.1, 0, 6); k.box(TZ, 2.4, 3.4, 0.2, 0, 17, -0.4); k.ball(C.bronce, 0.8, 0, 18.9, 0.1, 1, 1.2, 1, 1); k.box(C.madera, 1.6, 0.3, 0.4, 0, 19.9, 0.1);
  k.arch(ST, 5.4, 2.2, 0, 23.4, 0.1, 0, false, 1.4, 6); k.disc(C.marmol, 0.7, 0.2, 0, 22.4, 0.85);
  k.cyl(C.white, 0.09, 0.12, 7, 0, 25.4, -0.4, 5); [C.verde, C.white, C.rojo].forEach((c, i) => k.box(c, 1.3, 2.3, 0.08, 0.7 + i * 1.3, 29.9, -0.4));
  [-1, 1].forEach(s => { k.box(ST, 5, 17.5, 13, s * (L / 2 - 2.5), 0, -6); k.box(TZ, 4.4, 8.6, 0.3, s * (L / 2 - 2.5), 5.2, 0.42); k.box(GL, 1.2, 2.4, 0.2, s * (L / 2 - 2.5), 10.2, 0.6); k.box(GL, 1.2, 2.4, 0.2, s * (L / 2 - 2.5), 5.9, 0.6); for (let i = -1; i <= 1; i++) k.box(ST, 1, 1, 0.6, s * (L / 2 - 2.5) + i * 1.8, 17.5, 0.1) });
  return k;
}
function portales(T) {
  // marco local: soportales hacia +Z, 104 m de largo
  const k = new Kit(T), L = 104, n = 16, w = L / n, holes = [], GL = k.night('#2e3a52', '#ffd98a');
  for (let i = 0; i < n; i++) holes.push({ x: -L / 2 + (i + 0.5) * w, w: w - 2.0, h: 5.4 });
  k.archWall(C.cantera, L, 6.6, 1.2, holes, 0, 0, -0.6, 0, 6); k.box('#3a2c22', L, 6.4, 0.3, 0, 0, -4.2); k.box(k.night('#5a4a30', '#ffcf7a'), L - 2, 2.6, 0.1, 0, 0.5, -4.0);
  k.box(C.crema, L, 9, 9, 0, 6.6, -4.5); k.box(C.cantera, L + 0.5, 0.5, 9.6, 0, 6.5, -4.5); k.box(C.cantera, L + 0.6, 0.7, 9.8, 0, 15.6, -4.5); k.box(C.cantera2, L, 6.6, 0.4, 0, 0, -8.8);
  for (let i = 0; i < n; i++) {
    const x = -L / 2 + (i + 0.5) * w;
    [0, 1].forEach(f => { k.box(C.cantera, 5.2, 2.8, 0.2, x, 7.6 + f * 4.2, 0.05); k.box(GL, 1.6, 2.3, 0.14, x - 1.5, 7.8 + f * 4.2, 0.12); k.box(GL, 1.6, 2.3, 0.14, x + 1.5, 7.8 + f * 4.2, 0.12) });
    k.box(C.hierro, w - 0.8, 0.7, 0.6, x, 7.2, 0.35); k.box(i % 2 ? C.verde : C.rojo, w - 2.4, 0.14, 1.6, x, 5.7, 0.6, 0, 0.3);
  }
  for (let i = -16; i <= 16; i++) k.box(C.cantera, 1.6, 0.8, 0.4, i * 3.15, 16.3, -0.3);
  return k;
}
function buildZocalo(T) {
  const k = new Kit(T);
  k.box(C.pave, 134, 0.12, 134, 0, 0, 0); k.box('#c9c1b3', 100, 0.08, 84, -1, 0.1, 12);
  for (let i = -4; i <= 4; i++) { k.box(C.pave2, 0.5, 0.03, 84, -1 + i * 11, 0.18, 12); if (Math.abs(i) < 4) k.box(C.pave2, 100, 0.03, 0.5, -1, 0.18, 12 + i * 11) }
  k.add(catedral(T), 4, 0, -21.6, 0);
  k.add(palacioRojo(T), 53.4, 0, 12, -PI / 2);
  k.add(portales(T), -57.6, 0, 12, PI / 2);
  // asta bandera monumental
  const fx = -1, fz = 20;
  k.cyl(C.cantera, 6.4, 6.8, 0.7, fx, 0.12, fz, 16); k.cyl(C.marmol2, 4.6, 5.0, 0.7, fx, 0.82, fz, 16); k.cyl(C.cantera2, 1.5, 2.2, 2.2, fx, 1.52, fz, 10);
  k.cyl(C.alu, 0.32, 0.6, 54, fx, 3.7, fz, 8); k.ball(C.gold, 0.8, fx, 58.2, fz, 1, 1, 1, 1);
  const stripes = [C.verde, C.white, C.rojo];
  for (let s = 0; s < 3; s++) for (let j = 0; j < 4; j++) { const u = s * 4 + j, x0 = fx + 0.4 + u * 2.0, z0 = fz + Math.sin(u * 0.75) * 0.9, z1 = fz + Math.sin((u + 1) * 0.75) * 0.9; k.box(stripes[s], Math.hypot(2, z1 - z0) + 0.04, 14, 0.12, x0 + 1, 42.4 - u * 0.1, (z0 + z1) / 2, Math.atan2(z0 - z1, 2)) }
  const ez = fz + Math.sin(4.5) * 0.9; [-1, 1].forEach(s => { k.disc('#8a5a2c', 1.9, 0.1, fx + 12.4, 49.4, ez + s * 0.2, -0.35); k.disc('#5b8f3a', 2.5, 0.06, fx + 12.4, 48.7, ez + s * 0.16, -0.35, 10) });
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + PI / 8; k.cyl(C.hierro, 0.2, 0.24, 0.9, fx + Math.sin(a) * 8.4, 0.18, fz + Math.cos(a) * 8.4, 5); k.ball(k.night(C.luz, '#ffd070'), 0.3, fx + Math.sin(a) * 8.4, 1.25, fz + Math.cos(a) * 8.4) }
  // escenario del Orgullo al sur, mirando a la plaza
  const sz = 57;
  k.box(C.dark, 30, 1.6, 10, fx, 0.12, sz); k.box('#3a3f4a', 30.4, 0.2, 10.4, fx, 1.72, sz);
  RAINBOW.forEach((c, i) => k.box(k.m(c, { em: c, ei: 0.2 }), 4.6, 9.5, 0.3, fx - 11.5 + i * 4.6, 1.9, sz + 4.6));
  [-1, 1].forEach(s => { k.box(C.hierro, 0.5, 11.5, 0.5, fx + s * 14.6, 1.9, sz - 4.4); k.box(C.hierro, 0.5, 11.5, 0.5, fx + s * 14.6, 1.9, sz + 4.6); k.box(C.dark, 2.2, 5, 2, fx + s * 12.6, 1.9, sz - 3.6); k.beam(C.hierro, [fx + s * 14.6, 13.2, sz - 4.4], [fx + s * 14.6, 13.2, sz + 4.6], 0.5) });
  k.box(C.hierro, 29.8, 0.5, 0.5, fx, 13.1, sz - 4.4); k.box(C.dark, 30.4, 0.3, 10, fx, 13.5, sz + 0.1);
  for (let i = 0; i < 7; i++) k.ball(k.night(PICADO[i], PICADO[i]), 0.45, fx - 12 + i * 4, 12.7, sz - 4.4);
  k.papel([-46, 9.5, 46], [fx - 14.6, 12.5, sz - 4.4], 16, 1.6); k.papel([fx + 14.6, 12.5, sz - 4.4], [42, 9.5, 46], 16, 1.6, 3);
  k.cyl(C.hierro, 0.2, 0.3, 9.5, -46, 0.12, 46, 6); k.cyl(C.hierro, 0.2, 0.3, 9.5, 42, 0.12, 46, 6);
  // farolas, jardineras y bancos alrededor
  for (let i = 0; i < 5; i++) { k.lamp(-47, -22 + i * 17, 0.16, 6, 0); k.lamp(43.4, -22 + i * 17, 0.16, 6, 0) }
  [[-42, -6], [38, -6], [-36, 44], [34, 44]].forEach(([x, z]) => { k.box(C.cantera2, 5, 0.8, 5, x, 0.16, z); k.box(C.grassD, 4.4, 0.2, 4.4, x, 0.9, z); k.jaca(x, z, 0.95, 1.0, false) });
  k.prideFlag(-20, 48, 0.16, 10, 0); k.prideFlag(18, 48, 0.16, 10, PI);
  // franja sur y esquinas ajardinadas
  [[-1, 1], [1, 1]].forEach(([s]) => { k.box(C.grass, 12, 0.3, 12, s * 59.5, 0.1, 59.5); k.tree(s * 59.5, 59.5, 1.3, 0.3) });
  return k.done();
}

// =====================================================================
// 5. TORRE LATINA — rascacielos escalonado de vidrio azul y aluminio con antena
// =====================================================================
function buildTorre(T) {
  const k = new Kit(T), GL = k.m(C.vidrio, { rough: 0.25, metal: 0.45 }), GD = k.m(C.vidrioD, { rough: 0.3, metal: 0.4 }), LIT = k.night('#35587f', '#ffe7a8');
  k.box(C.pave, 60, 0.12, 60, 0, 0, 0); k.box(C.pave2, 44, 0.06, 44, 0, 0.1, 0);
  // tramo de torre con bandas de aluminio por planta y montantes
  const shaft = (w, y0, floors, fh = 3.4) => {
    const H = floors * fh; k.box(GL, w, H, w, 0, y0, 0);
    for (let f = 0; f <= floors; f++) k.box(C.alu, w + 0.3, 0.8, w + 0.3, 0, y0 + f * fh - 0.4 + (f === 0 ? 0.4 : 0), 0);
    const n = Math.round(w / 2.6);
    for (let s = 0; s < 4; s++) { const a = s * PI / 2; for (let i = 0; i <= n; i++) { const o = -w / 2 + i * w / n; k.box(C.alu, 0.22, H, 0.22, Math.sin(a) * (w / 2 + 0.06) + Math.cos(a) * o, y0, Math.cos(a) * (w / 2 + 0.06) - Math.sin(a) * o) } }
    // algunas plantas encendidas de noche
    for (let f = 1; f < floors; f += 3) for (let s = 0; s < 4; s++) { const a = s * PI / 2 + (f % 2 ? 0 : PI / 2); k.box(LIT, w * 0.55, fh - 1.1, 0.1, Math.sin(a) * (w / 2 + 0.03) + Math.cos(a) * w * 0.12 * (s % 2 ? 1 : -1), y0 + f * fh + 0.45, Math.cos(a) * (w / 2 + 0.03) - Math.sin(a) * w * 0.12 * (s % 2 ? 1 : -1), a) }
    return y0 + H;
  };
  // podio comercial con marquesina
  k.box(C.cantera2, 37, 1.0, 37, 0, 0.1, 0); k.box(GD, 36, 4.6, 36, 0, 1.1, 0); k.box(C.alu, 37.4, 0.7, 37.4, 0, 5.7, 0);
  for (let s = 0; s < 4; s++) { const a = s * PI / 2; for (let i = -5; i <= 5; i++) k.box(C.cantera, 0.8, 4.6, 0.5, Math.sin(a) * 18.1 + Math.cos(a) * i * 3.4, 1.1, Math.cos(a) * 18.1 - Math.sin(a) * i * 3.4, a); for (let i = -4; i <= 5; i++) k.box(k.night('#4a4030', '#ffd98a'), 2.4, 3.0, 0.12, Math.sin(a) * 18.06 + Math.cos(a) * (i * 3.4 - 1.7), 1.5, Math.cos(a) * 18.06 - Math.sin(a) * (i * 3.4 - 1.7), a) }
  k.box(C.rosa, 12, 0.35, 4.4, 0, 4.9, 20.2); k.box(C.dark, 5, 3.6, 0.3, 0, 1.1, 18.2); [-5.4, 5.4].forEach(x => k.cyl(C.alu, 0.14, 0.14, 4, x, 1.0, 22, 6));
  let y = shaft(34, 6.4, 3);                                   // basamento
  k.box(C.alu, 35, 0.5, 35, 0, y, 0); for (let s = 0; s < 4; s++) { const a = s * PI / 2; k.box(C.alu, 34.6, 1.0, 0.2, Math.sin(a) * 17.2, y + 0.5, Math.cos(a) * 17.2, a) }
  y = shaft(24, y + 0.5, 21);                                  // fuste principal
  k.box(C.alu, 25.2, 0.6, 25.2, 0, y, 0); for (let s = 0; s < 4; s++) { const a = s * PI / 2; k.box(C.alu, 24.8, 1.1, 0.16, Math.sin(a) * 12.4, y + 0.6, Math.cos(a) * 12.4, a) }
  y = shaft(17.5, y + 0.6, 7);                                 // segundo cuerpo
  k.box(C.alu, 18.6, 0.6, 18.6, 0, y, 0);
  y = shaft(12, y + 0.6, 3);                                   // tercer cuerpo
  // mirador con barandilla y catalejos
  k.box(C.alu, 14.4, 0.6, 14.4, 0, y, 0); for (let s = 0; s < 4; s++) { const a = s * PI / 2; k.box(C.alu, 14.2, 1.3, 0.14, Math.sin(a) * 7.1, y + 0.6, Math.cos(a) * 7.1, a); k.cyl(C.dark, 0.12, 0.12, 1.4, Math.sin(a) * 6.2, y + 0.6, Math.cos(a) * 6.2, 5); k.box(C.dark, 0.3, 0.3, 0.7, Math.sin(a) * 6.3, y + 2.0, Math.cos(a) * 6.3, a) }
  k.box(GD, 8, 4.2, 8, 0, y + 0.6, 0); k.box(LIT, 8.1, 2.2, 8.1, 0, y + 1.6, 0); k.box(C.alu, 9, 0.5, 9, 0, y + 4.8, 0); y += 5.3;
  // corona troncocónica y antena roja y blanca
  k.frustum(C.alu, 6.4, 6.4, 3.2, 3.2, 7, 0, y, 0); k.box(GD, 4.6, 2.6, 4.6, 0, y + 0.6, 0); y += 7;
  [[2.6, 2.0, 7], [1.9, 1.3, 7], [1.2, 0.7, 6]].forEach(([a, b, h], i) => { k.frustum(i % 2 ? C.white : C.rojo, a, a, b, b, h, 0, y, 0); k.box(C.alu, a + 0.5, 0.25, a + 0.5, 0, y, 0); y += h });
  k.cyl(C.alu, 0.12, 0.3, 12, 0, y, 0, 6); k.ball(k.night('#ff5a4a', '#ff2a1a'), 0.6, 0, y + 12.3, 0, 1, 1, 1, 1); k.ball(k.night('#ff5a4a', '#ff2a1a'), 0.45, 0, y - 6, 1.2, 1, 1, 1, 1);
  // plazoleta: jacarandas, farolas, bancos, kiosco de periódicos
  [[-25, -25], [25, -25], [-25, 25], [25, 25], [-25, 0], [25, 0]].forEach(([x, z], i) => { k.box(C.cantera2, 4.4, 0.5, 4.4, x, 0.12, z); k.jaca(x, z, 0.95 + (i % 2) * 0.15, 0.6, false) });
  [[-12, 26], [12, 26], [-26, 12.5], [26, -12.5], [-12, -26], [12, -26]].forEach(([x, z]) => k.lamp(x, z, 0.12, 5));
  k.bench(-18, 26.5, 0, 0.12, C.rosa); k.bench(18, 26.5, 0, 0.12, C.anil);
  k.box(C.verde, 3, 2.4, 2.2, -24.5, 0.12, 13.5); k.box(C.ama, 3.6, 0.2, 3.0, -24.5, 2.5, 13.5); k.box(k.night('#4a4030', '#ffd98a'), 0.1, 1.2, 1.6, -22.95, 1.0, 13.5);
  k.prideFlag(8.5, 22.6, 0.12, 9, 0); k.prideFlag(-8.5, 22.6, 0.12, 9, PI);
  return k.done();
}

// =====================================================================
// 6. CASA AZUL — casa añil de Coyoacán con patio, pirámide y cactus
// =====================================================================
function buildCasaAzul(T) {
  const k = new Kit(T), AZ = C.azul, RJ = '#a63a2a', VD = '#1f7a4a', GL = k.night('#31455f', '#ffdf9a');
  k.box(C.pave, 60, 0.12, 60, 0, 0, 0); k.box(C.tierra, 46, 0.1, 44, 4, 0.1, -4);
  // muro o ala con zócalo rojo y cornisa
  const wall = (w, h, d, x, z) => { k.box(AZ, w, h, d, x, 0.1, z); k.box(RJ, w + 0.16, 1.0, d + 0.16, x, 0.1, z); k.box(RJ, w + 0.3, 0.4, d + 0.3, x, h + 0.1, z); if (w > 2 && d > 2) k.box('#d8cbb4', w - 0.9, 0.12, d - 0.9, x, h + 0.42, z) };
  // ventana alta de marco verde y recerco rojo; (nx,nz) = normal de la fachada
  const win = (x, z, nx, nz, w = 1.7, h = 3.0, y = 1.5) => {
    const ry = Math.atan2(nx, nz);
    k.box(RJ, w + 0.7, h + 0.7, 0.14, x + nx * 0.03, y - 0.35, z + nz * 0.03, ry); k.box(VD, w + 0.2, h + 0.2, 0.2, x + nx * 0.05, y - 0.1, z + nz * 0.05, ry); k.box(GL, w - 0.2, h - 0.2, 0.24, x + nx * 0.06, y + 0.1, z + nz * 0.06, ry);
    k.box(VD, 0.1, h, 0.28, x + nx * 0.07, y, z + nz * 0.07, ry); k.box(VD, w, 0.1, 0.28, x + nx * 0.07, y + h * 0.5, z + nz * 0.07, ry);
  };
  // ala de fachada (sur) con zaguán central
  wall(25.2, 5.4, 8, -14.4, 22); wall(25.2, 5.4, 8, 14.4, 22); k.box(AZ, 3.6, 1.6, 8, 0, 3.9, 22); k.box(RJ, 3.9, 0.4, 8.3, 0, 5.5, 22); k.box('#d8cbb4', 4.6, 0.12, 7.4, 0, 5.92, 22);
  k.box(RJ, 4.6, 0.5, 0.5, 0, 3.9, 26.1); [-1, 1].forEach(s => { k.box(RJ, 0.5, 3.8, 0.5, s * 2.05, 0.1, 26.1); k.box(VD, 1.5, 3.6, 0.14, s * 2.35, 0.2, 26.5, s * 1.1) });
  [-22, -16, -10, -5, 5, 10, 16, 22].forEach(x => { win(x, 26, 0, 1); win(x, 18, 0, -1, 1.5, 2.6) });
  // ala oeste y estudio de piedra volcánica de dos plantas
  wall(8, 5.4, 28, -23, 4); [-4, 3, 10].forEach(z => win(-19, z, 1, 0, 1.6, 2.8)); [-6, 2, 10].forEach(z => win(-27, z, -1, 0, 1.5, 2.6));
  k.box(C.piedra, 16, 9.2, 16, -19, 0.1, -18); k.box('#4a4b52', 16.4, 0.5, 16.4, -19, 9.3, -18); k.box(AZ, 16.1, 0.9, 16.1, -19, 4.6, -18);
  for (let i = 0; i < 14; i++) k.ball('#6c6d76', 0.5, -11.1 + (i % 2) * 0.05, 1 + (i * 37 % 80) / 10, -25 + (i * 53 % 140) / 10, 0.3, 1, 1.2);
  for (let i = 0; i < 3; i++) { k.box(VD, 3.6, 3.2, 0.2, -23.5 + i * 4.5, 5.6, -9.95); k.box(GL, 3.2, 2.8, 0.26, -23.5 + i * 4.5, 5.8, -9.95); k.box(VD, 0.1, 2.8, 0.3, -23.5 + i * 4.5, 5.8, -9.95); k.box(VD, 3.2, 0.1, 0.3, -23.5 + i * 4.5, 7.2, -9.95) }
  for (let i = 0; i < 2; i++) { k.box(VD, 0.2, 3.2, 4.4, -10.95, 5.6, -21.5 + i * 6); k.box(GL, 0.26, 2.8, 4.0, -10.95, 5.8, -21.5 + i * 6) }
  k.box(VD, 0.2, 2.8, 1.6, -10.95, 0.2, -14); win(-11, -21, 1, 0, 2.2, 2.4, 1.4);
  for (let i = 0; i < 9; i++) k.box(i % 2 ? C.piedra : '#6c6d76', 2.2, (i + 1) * 0.5, 0.95, -9.8, 0.1, -1.6 - i * 0.95); // escalera exterior maciza
  k.box(C.piedra, 2.4, 4.6, 2.4, -9.8, 0.1, -11.3); k.box(VD, 0.12, 1.0, 2.4, -8.66, 4.7, -11.3); k.box(VD, 0.2, 2.4, 1.2, -10.95, 4.8, -11.5);
  k.beam(VD, [-8.66, 1.6, -1.6], [-8.66, 5.7, -10.1], 0.12);
  // tapias este y norte con buganvilias
  wall(0.8, 4.4, 44, 26.6, -4); wall(38, 4.4, 0.8, 8, -26.4);
  [[26, -22, 2.6], [22, -26, 2.2], [26, 6, 2.0], [-2, -26, 2.2]].forEach(([x, z, r]) => { k.ball(C.rosa, r, x, 4.6, z, 1.2, 0.7, 1); k.ball('#c2187a', r * 0.7, x - 1.2, 3.8, z + 0.8, 1, 0.8, 1); k.ball(C.leaf, r * 0.6, x + 0.6, 5.2, z - 0.4) });
  // patio: senderos, pirámide escalonada con ídolos, fuente, cactus
  k.box('#d9bf93', 3, 0.05, 40, 0, 0.2, -4); k.box('#d9bf93', 26, 0.05, 3, 12, 0.2, 9); k.box(C.grass, 14, 0.14, 14, 14, 0.2, -12); k.box(C.grass, 9, 0.14, 12, -9, 0.2, 9);
  const px = 12, pz = -10;
  [[10, C.terracota], [7.4, '#d9a521'], [4.8, C.terracota]].forEach(([w, c], i) => { k.box(c, w, 1.15, w, px, 0.3 + i * 1.15, pz); k.box(i === 1 ? C.terracota : '#d9a521', w + 0.2, 0.22, w + 0.2, px, 0.3 + i * 1.15 + 0.93, pz) });
  for (let i = 0; i < 9; i++) k.box(C.cantera, 1.9, 0.38, 0.5, px, 0.3 + i * 0.38, pz + 6.6 - i * 0.5);
  [[0, 0, 1.3], [-1.3, 0.9, 0.9], [1.3, 0.9, 0.9], [-3.0, 3.0, 0.8], [3.0, 3.0, 0.8]].forEach(([dx, dz, h], i) => { const y = i < 3 ? 3.75 : 2.6; k.box(C.piedra, 0.7, h, 0.5, px + dx, y, pz + dz); k.box('#4a4b52', 0.85, 0.3, 0.6, px + dx, y + h, pz + dz) });
  k.box(RJ, 5, 0.8, 5, 6, 0.2, 9); k.box(C.agua, 4.2, 0.1, 4.2, 6, 0.96, 9); k.cyl(C.piedra, 0.5, 0.7, 1.3, 6, 0.9, 9, 6); k.ball(VD, 0.4, 6, 2.5, 9, 1.2, 0.8, 1.2, 1);
  for (let i = 0; i < 9; i++) k.organo(24.6, -18 + i * 1.5, 2.4 + (i * 7 % 5) * 0.5, 0.2);
  k.nopal(19, 3, 1.3, 0.2, 0.4); k.nopal(21.5, 14, 1.1, 0.2, 1.8); k.nopal(-2.6, -20, 1.2, 0.2, 2.4); k.nopal(3.6, -21, 1.0, 0.2, 0.9);
  [[-8, 4], [3, -3], [20, -2], [-4, -9], [18, 14], [-13, 14.5], [3.4, 15.6], [-3.4, 15.6]].forEach(([x, z], i) => k.pot(x, z, 0.2, [C.rosa, C.nar, C.ama][i % 3], 1.4));
  k.tree(15, 3, 1.5, 0.2); k.tree(-7, -3, 1.25, 0.2); k.jaca(21, 9.5, 1.1, 0.25); k.tree(8, -22, 1.1, 0.2);
  // banco de azulejo amarillo, mesa del patio y papel picado
  k.box(C.ama, 5, 0.6, 1.1, -9, 0.2, 15.4); k.box(C.azul, 5.2, 0.12, 1.2, -9, 0.8, 15.4); k.box(C.ama, 5, 1.0, 0.25, -9, 0.9, 15.9);
  k.cyl(C.ama, 1.2, 1.2, 0.12, -9, 1.0, 8.5, 10); k.cyl(RJ, 0.15, 0.3, 0.8, -9, 0.2, 8.5, 6); [0, 1, 2, 3].forEach(i => k.box(VD, 0.6, 0.55, 0.6, -9 + Math.sin(i * PI / 2) * 1.9, 0.2, 8.5 + Math.cos(i * PI / 2) * 1.9));
  k.papel([-19, 5.2, 12], [26, 4.3, 5], 18, 0.9); k.papel([-11, 6.0, -12], [26, 4.3, -14], 16, 1.0, 2); k.papel([-1.9, 5.6, 26.6], [-1.9 + 0.01, 5.6, 26.6], 1, 0);
  // acera con jacarandas y farol
  k.pot(-25.5, 28.2, 0.12, C.rosa, 1.8); k.pot(25.5, 28.2, 0.12, C.ama, 1.8); k.pot(-7.5, 28.2, 0.12, C.nar, 1.6); k.lamp(5, 28.4, 0.12, 4.4); k.lamp(-28.6, 0, 0.12, 4.4);
  return k.done();
}

// =====================================================================
// 7. CANAL DE LAS TRAJINERAS — barcas de colores con arco florido entre chinampas
// =====================================================================
function trajinera(T, hull, rim, roof, arcCols, seed) {
  // marco local: eslora 11 m en X, proa hacia +X
  const k = new Kit(T);
  k.box(hull, 10.4, 0.75, 2.7, 0, 0.1, 0); k.box(rim, 10.6, 0.16, 2.9, 0, 0.85, 0); k.box(C.maderaL, 9.8, 0.08, 2.3, 0, 0.72, 0);
  [-1, 1].forEach(s => { k.box(hull, 1.5, 0.7, 2.7, s * 5.65, 0.22, 0, 0, 0, s * 0.32); k.box(rim, 1.5, 0.14, 2.9, s * 5.7, 0.95, 0, 0, 0, s * 0.32) });
  // toldo sobre postes y bancos corridos con mesa
  for (let i = 0; i < 4; i++) [-1, 1].forEach(s => k.box(rim, 0.14, 2.3, 0.14, -3.6 + i * 2.4, 0.85, s * 1.25));
  k.box(roof, 8.4, 0.14, 3.0, 0, 3.15, 0); k.box(roof, 8.4, 0.14, 1.6, 0, 3.32, 0); k.box(rim, 8.5, 0.3, 0.1, 0, 2.9, 1.5); k.box(rim, 8.5, 0.3, 0.1, 0, 2.9, -1.5);
  for (let i = 0; i < 8; i++) [-1, 1].forEach(s => k.box(PICADO[(i + seed) % 7], 0.7, 0.4, 0.05, -3.5 + i, 2.5, s * 1.52));
  k.box(C.rojo, 6.2, 0.1, 0.9, -0.2, 1.55, 0); k.box(C.madera, 0.3, 0.8, 0.3, -2.6, 0.8, 0); k.box(C.madera, 0.3, 0.8, 0.3, 2.2, 0.8, 0);
  [-1, 1].forEach(s => { k.box(C.ama, 6.6, 0.1, 0.42, -0.2, 1.2, s * 0.98); k.box(C.ama, 6.6, 0.5, 0.08, -0.2, 1.3, s * 1.2) });
  // portada: arco de bandas de color con flores y cartela en blanco
  arcCols.forEach((c, i) => { k.arch(c, 3.3 - i * 0.62, 2.75 - i * 0.42, 4.25 + i * 0.05, 2.5, 0, PI / 2, false, 0.12, 7) });
  k.box(rim, 0.16, 2.5, 0.2, 4.2, 0.85, 1.5); k.box(rim, 0.16, 2.5, 0.2, 4.2, 0.85, -1.5); k.box(C.white, 0.1, 0.5, 1.5, 4.46, 2.75, 0);
  for (let i = 0; i < 9; i++) { const a = i / 8 * PI, r = 1.42; k.ball([C.rosa, C.ama, C.white, C.nar, C.mor][(i + seed) % 5], 0.2, 4.5, 3.75 + Math.sin(a) * (r - 0.3) * 0.95, Math.cos(a) * r, 1, 1, 1) }
  // remo largo
  k.tube(C.maderaL, [-5.4, 1.1, 0.6], [-7.6, 4.6, 1.4], 0.06, 5);
  return k;
}
function buildTrajineras(T) {
  const k = new Kit(T);
  k.box(C.grass, 134, 0.5, 60, 0, 0, 0);
  // canal: lecho, agua y orillas con estacas
  k.box(C.aguaD, 134, 0.1, 24.6, 0, 0.46, 0); k.box(k.m(C.agua, { rough: 0.25, metal: 0.2 }), 134, 0.08, 24, 0, 0.5, 0);
  for (let i = 0; i < 16; i++) k.box('#6fc0c8', 4 + (i * 13 % 5), 0.02, 0.18, -62 + i * 8.2 + (i % 3), 0.59, -9 + (i * 37 % 19));
  for (let i = 0; i < 30; i++) [-1, 1].forEach(s => k.box(C.madera, 0.3, 0.9 + (i % 3) * 0.12, 0.3, -65.2 + i * 4.5, 0.3, s * 12.2));
  [-1, 1].forEach(s => k.box(C.madera, 134, 0.14, 0.2, 0, 0.72, s * 12.35));
  // trajineras navegando y amarradas
  const B = [[C.rojo, C.ama, C.ama, [C.rosa, C.ama, C.turq, C.rojo]], [C.anilL, C.rosa, C.ama, [C.ama, C.rojo, C.verde, C.rosaL]], [C.verde, C.ama, C.ama, [C.rojo, C.white, C.anilL, C.ama]],
    [C.rosa, C.turq, C.ama, [C.turq, C.ama, C.rosa, C.verde]], [C.nar, C.anil, C.ama, [C.anilL, C.rosaL, C.ama, C.rojo]], [C.ama, C.rojo, C.ama, [C.verde, C.rosa, C.ama, C.anilL]], [C.mor, C.ama, C.ama, [C.rosa, C.lima, C.nar, C.ama]]];
  const boat = (i, x, z, ry) => k.add(trajinera(T, ...B[i % B.length], i), x, 0.5, z, ry);
  boat(0, -40, -5.5, 0.06); boat(1, -14, -7.5, -0.04); boat(2, 34, -5, PI + 0.05); boat(3, 54, 3.2, 0.03); boat(6, -56, 5.0, PI - 0.08);
  [-9, -5.4, -1.8, 1.8, 5.4, 9].forEach((x, i) => boat(i + 1, x, 5.4, PI / 2 + (i % 2 ? 0.02 : -0.02)));
  // embarcadero de madera con pórtico y papel picado
  k.box(C.maderaL, 30, 0.3, 4.4, 0, 0.5, 14.2); for (let i = 0; i < 15; i++) k.box(C.madera, 0.12, 0.32, 4.4, -14 + i * 2, 0.5, 14.2);
  for (let i = 0; i < 6; i++) { const x = -15 + i * 6; k.box(C.rosa, 0.3, 4.4, 0.3, x, 0.8, 16.4); k.box(C.rosa, 0.3, 4.4, 0.3, x, 0.8, 12.2) }
  k.box(C.terracota, 32, 0.2, 5.6, 0, 5.3, 14.3, 0, 0.12); k.box(C.ama, 32, 0.5, 0.2, 0, 4.7, 11.6); k.papel([-15, 4.9, 11.9], [15, 4.9, 11.9], 22, 0.5);
  k.box(C.tierra, 14, 0.06, 13, 0, 0.5, 23);
  // arco de bienvenida florido a pie de calle
  k.archWall(C.rosa, 13, 8.2, 0.8, [{ x: 0, w: 8.4, h: 6.2 }], 0, 0.5, 28.6, 0, 10);
  [[C.ama, 12.2, 7.8], [C.turq, 11.0, 7.3], [C.nar, 9.8, 6.8]].forEach(([c, w, h], i) => k.archWall(c, w, h, 0.9 + i * 0.12, [{ x: 0, w: 8.4 + (2 - i) * 0.02, h: 6.2 + (2 - i) * 0.01 }], 0, 0.5, 28.6, 0, 10));
  for (let i = 0; i < 11; i++) { const a = i / 10 * PI; k.ball([C.white, C.rosaL, C.ama, C.mor][i % 4], 0.42, Math.cos(a) * 5.2, 0.5 + 2.2 + Math.sin(a) * 5.1, 29.1) }
  // puestos de flores y de elotes
  [[-22, 21, C.rosa, C.white], [20, 21, C.anilL, C.ama]].forEach(([x, z, a, b], n) => {
    k.box(C.maderaL, 5, 1.0, 2.4, x, 0.5, z); [[-2.4, -1.1], [2.4, -1.1], [-2.4, 1.1], [2.4, 1.1]].forEach(([dx, dz]) => k.box(C.madera, 0.14, 3.2, 0.14, x + dx, 0.5, z + dz));
    for (let i = 0; i < 6; i++) k.box(i % 2 ? a : b, 0.9, 0.12, 3.2, x - 2.25 + i * 0.9, 3.7, z, 0, 0.1);
    for (let i = 0; i < 7; i++) n ? k.cyl(C.ama, 0.14, 0.12, 0.6, x - 1.8 + i * 0.6, 1.5, z + 0.3, 5) : k.ball([C.rosa, C.ama, C.white, C.mor, C.nar][i % 5], 0.4, x - 1.8 + i * 0.6, 1.8, z + 0.2);
    if (n) k.cyl(C.alu, 0.6, 0.5, 0.7, x + 1.2, 1.5, z - 0.5, 8);
  });
  // chinampas: surcos de flores, ahuejotes, choza y nopales
  const F = [C.nar, C.rosa, C.ama, C.mor, C.white, C.rosaL, C.nar, C.ama];
  [[-48, -22], [-22, -22], [18, -22], [46, -22]].forEach(([x, z], n) => { k.box('#7a5a3c', 20, 0.2, 12, x, 0.5, z); for (let i = 0; i < 6; i++) { k.box(C.leaf, 19, 0.3, 0.7, x, 0.7, z - 5 + i * 2); k.box(F[(i + n * 3) % 8], 19, 0.25, 0.5, x, 1.0, z - 5 + i * 2) } });
  for (let i = 0; i < 12; i++) k.ahuejote(-63 + i * 11.4 + (i % 2) * 2, -14.2 - (i % 3) * 0.6, 0.85 + (i * 7 % 4) * 0.1, 0.5);
  [[-60, 15], [-48, 14.6], [-37, 15.2], [36, 15], [48, 14.6], [61, 15.2], [-62, 26], [62, 26]].forEach(([x, z], i) => k.ahuejote(x, z, 0.9 + (i % 3) * 0.1, 0.5));
  k.box(C.adobe, 7, 3.2, 5, -2, 0.5, -21.5); k.ext('#b89a4a', [[-4.4, 0], [4.4, 0], [0, 3.0]], 6.2, -2, 3.7, -21.5); k.box(C.madera, 1.2, 2.2, 0.15, -2, 0.5, -18.95); k.box(C.anilL, 1.2, 1.1, 0.12, 0.6, 1.8, -18.95);
  k.nopal(4, -19.5, 1.2, 0.5, 0.5); k.nopal(-7.5, -19, 1.0, 0.5, 2.0); k.pot(-4.2, -18.4, 0.5, C.nar, 1.2);
  // puentecito arqueado al oeste y jardín con jacarandas al sur
  const bx = -30;
  for (let i = 0; i < 12; i++) { const t = (i + 0.5) / 12, z = -13 + t * 26, y = 0.5 + Math.sin(t * PI) * 2.6; k.box(C.maderaL, 4, 0.22, 2.4, bx, y, z, 0, -Math.cos(t * PI) * 0.3); [-1, 1].forEach(s => { if (i % 2 === 0) k.box(C.rojo, 0.16, 1.2, 0.16, bx + s * 1.9, y + 0.1, z) }) }
  [-1, 1].forEach(s => { let p = null; for (let i = 0; i <= 8; i++) { const t = i / 8, q = [bx + s * 1.9, 1.75 + Math.sin(t * PI) * 2.6, -13 + t * 26]; if (p) k.beam(C.rojo, p, q, 0.16); p = q } k.box(C.cantera2, 0.9, 1.3, 2.4, bx + s * 1.6, 0.4, -12.8); k.box(C.cantera2, 0.9, 1.3, 2.4, bx + s * 1.6, 0.4, 12.8) });
  [[-46, 23], [36, 23.5], [50, 22], [-36, 24]].forEach(([x, z], i) => k.jaca(x, z, 0.95 + (i % 2) * 0.1, 0.5));
  [[-14, 19], [14, 19], [-40, 18], [42, 18]].forEach(([x, z]) => k.lamp(x, z, 0.5, 4.6));
  k.bench(-9.5, 24, PI / 2, 0.5, C.rosa); k.bench(9.5, 24, -PI / 2, 0.5, C.anil); k.prideFlag(-12, 27.6, 0.5, 8, 0); k.prideFlag(12, 27.6, 0.5, 8, PI);
  return k.done();
}

// =====================================================================
// 8. KIOSCO MORISCO — pabellón octogonal de hierro con arcos de herradura y cúpula de vidrio
// =====================================================================
function buildKiosco(T) {
  const k = new Kit(T), OC = '#c9773a', OC2 = '#e3a04a', AZ = '#2a5a9a', TQ = '#2e9c96', RJ = '#a63427', GLASS = k.m('#6fc9c0', { rough: 0.3, metal: 0.25, em: '#2a8f88', ei: 0.25 }), GN = k.night('#bfeee6', '#ffe9a0');
  k.box(C.grass, 60, 0.2, 60, 0, 0, 0); k.cyl(C.pave, 20.5, 20.5, 0.1, 0, 0.16, 0, 32); k.cyl(C.pave2, 15.4, 15.4, 0.04, 0, 0.26, 0, 32);
  for (let i = 0; i < 4; i++) { const a = i * PI / 2; k.box(C.pave, 7, 0.1, 10, Math.sin(a) * 25, 0.16, Math.cos(a) * 25, a) }
  // plataforma octogonal con escalinatas en los cuatro ejes
  const R = 11.2, ap = R * Math.cos(PI / 8), side = 2 * R * Math.sin(PI / 8), y0 = 1.5;
  k.cyl(C.cantera2, R + 1.4, R + 1.6, y0, 0, 0.2, 0, 8, PI / 8); k.cyl(C.cantera, R + 1.0, R + 1.0, 0.12, 0, y0 + 0.2, 0, 8, PI / 8); k.cyl(OC2, R - 1.2, R - 1.2, 0.05, 0, y0 + 0.3, 0, 8, PI / 8);
  k.cyl(AZ, 4.4, 4.4, 0.05, 0, y0 + 0.33, 0, 8); k.cyl(C.crema, 3.2, 3.2, 0.05, 0, y0 + 0.36, 0, 8, PI / 8); k.cyl(RJ, 1.6, 1.6, 0.05, 0, y0 + 0.39, 0, 8);
  for (let i = 0; i < 4; i++) { const a = i * PI / 2, s = Math.sin(a), c = Math.cos(a); for (let j = 0; j < 5; j++) k.box(j % 2 ? C.cantera : C.cantera2, 6.4, 0.3, 0.6, s * (ap + 1.6 + j * 0.55), 0.2 + (4 - j) * 0.3, c * (ap + 1.6 + j * 0.55), a); [-1, 1].forEach(t => { k.box(C.cantera2, 0.7, 1.9, 3.4, s * (ap + 2.6) + c * t * 3.55, 0.2, c * (ap + 2.6) - s * t * 3.55, a); k.ball(OC2, 0.42, s * (ap + 3.9) + c * t * 3.55, 2.4, c * (ap + 3.9) - s * t * 3.55, 1, 1, 1, 1) }) }
  const fy = y0 + 0.3, aw = 2.05, ah = 5.0, wallH = 6.4;
  for (let i = 0; i < 8; i++) {
    const a = i * PI / 4, s = Math.sin(a), c = Math.cos(a), L = (dx, dz) => [s * (ap + dz) + c * dx, c * (ap + dz) - s * dx];
    // tres arcos de herradura por lado, con alfiz de colores
    const holes = [-1, 0, 1].map(j => ({ x: j * side / 3, w: aw, h: ah, horse: true }));
    k.archWall(OC, side, wallH, 0.3, holes, s * ap, fy, c * ap, a, 6); k.archWall(AZ, side - 0.2, wallH - 0.5, 0.36, holes.map(h => ({ ...h, w: aw + 0.42, h: ah + 0.24 })), s * ap, fy, c * ap, a, 6);
    [-1, 0, 1].forEach(j => { const p = L(j * side / 3, 0); k.box(OC2, aw + 0.9, 0.16, 0.42, p[0], fy + ah + 0.42, p[1], a); k.ball(C.gold, 0.2, p[0] + s * 0.2, fy + ah + 0.95, p[1] + c * 0.2) });
    // columnillas pareadas en las jambas
    [-1.5, -0.5, 0.5, 1.5].forEach(j => { const p = L(j * side / 3, 0); k.cyl(TQ, 0.13, 0.15, 3.3, p[0], fy, p[1], 5); k.cyl(C.gold, 0.26, 0.15, 0.35, p[0], fy + 3.3, p[1], 5); k.box(RJ, 0.42, 0.3, 0.42, p[0], fy, p[1], a); k.box(C.gold, 0.5, 0.12, 0.5, p[0], fy + 3.65, p[1], a) });
    // antepecho calado, friso, cornisa y almenas escalonadas
    [-1, 1].forEach(j => { const p = L(j * side / 3, 0.02); if (i % 2) { k.box(RJ, aw + 0.2, 0.9, 0.12, p[0], fy, p[1], a); k.box(C.gold, aw + 0.2, 0.1, 0.16, p[0], fy + 0.9, p[1], a) } });
    if (i % 2) { const p = L(0, 0.02); k.box(RJ, aw + 0.2, 0.9, 0.12, p[0], fy, p[1], a); k.box(C.gold, aw + 0.2, 0.1, 0.16, p[0], fy + 0.9, p[1], a) }
    const q = L(0, 0.1); k.box(RJ, side + 0.3, 0.5, 0.5, q[0], fy + wallH, q[1], a); k.box(C.gold, side + 0.4, 0.14, 0.6, q[0], fy + wallH + 0.5, q[1], a); k.box(OC2, side + 0.7, 0.3, 0.9, q[0], fy + wallH + 0.64, q[1], a);
    for (let j = 0; j < 7; j++) { const p = L(-side / 2 + (j + 0.5) * side / 7, 0.2), cc = j % 2 ? AZ : OC; k.box(cc, 0.9, 0.5, 0.25, p[0], fy + wallH + 0.94, p[1], a); k.box(cc, 0.5, 0.45, 0.25, p[0], fy + wallH + 1.44, p[1], a) }
    // pilar de esquina con remate
    const va = a + PI / 8, vx = Math.sin(va) * R, vz = Math.cos(va) * R;
    k.cyl(RJ, 0.34, 0.38, wallH + 0.6, vx, fy, vz, 6); k.cyl(C.gold, 0.46, 0.34, 0.4, vx, fy + wallH + 0.6, vz, 6); k.cyl(AZ, 0.3, 0.3, 1.3, vx * 1.01, fy + wallH + 1.0, vz * 1.01, 6); k.ball(C.gold, 0.36, vx * 1.01, fy + wallH + 2.6, vz * 1.01, 1, 1.3, 1);
    // columnas interiores que sostienen la linterna
    const ix = Math.sin(va) * 5.6, iz = Math.cos(va) * 5.6; k.cyl(TQ, 0.2, 0.24, wallH + 1.0, ix, fy, iz, 6); k.cyl(C.gold, 0.4, 0.2, 0.4, ix, fy + wallH + 0.6, iz, 6);
    k.archWall(OC2, 2 * 5.6 * Math.sin(PI / 8) - 0.1, 2.6, 0.2, [{ x: 0, w: 3.0, h: 2.0, horse: true }], s * 5.6 * Math.cos(PI / 8), fy + wallH - 1.6, c * 5.6 * Math.cos(PI / 8), a, 7);
  }
  // cubierta en faldón, tambor de vidrieras y cúpula de hierro y cristal con águila
  const ry0 = fy + wallH + 0.9;
  k.cyl(RJ, 6.2, R + 0.1, 1.7, 0, ry0, 0, 8, PI / 8); k.cyl(OC2, 6.3, 6.3, 0.3, 0, ry0 + 1.7, 0, 8, PI / 8);
  k.cyl(AZ, 5.9, 5.9, 2.6, 0, ry0 + 2.0, 0, 8, PI / 8);
  for (let i = 0; i < 8; i++) { const a = i * PI / 4, r = 5.9 * Math.cos(PI / 8) + 0.02; k.arch(GN, 2.6, 2.0, Math.sin(a) * r, ry0 + 2.3, Math.cos(a) * r, a, true, 0.12, 6); const va = a + PI / 8; k.cyl(C.gold, 0.18, 0.18, 2.6, Math.sin(va) * 5.9, ry0 + 2.0, Math.cos(va) * 5.9, 5) }
  k.cyl(C.gold, 6.3, 6.1, 0.35, 0, ry0 + 4.6, 0, 8, PI / 8);
  const dy = ry0 + 4.95; k.dome(GLASS, 5.6, 5.4, 0, dy, 0, 16, 0, 7); k.dome(GN, 5.3, 5.1, 0, dy, 0, 8, PI / 8, 5);
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; let p = null; for (let j = 0; j <= 5; j++) { const t = j / 5 * PI / 2 * 0.95, r = 5.66 * Math.cos(t), q = [Math.sin(a) * r, dy + 5.45 * Math.sin(t), Math.cos(a) * r]; if (p) k.beam(i % 2 ? C.hierro : RJ, p, q, 0.16); p = q } }
  [1.9, 3.6].forEach(h => { const r = 5.66 * Math.sqrt(1 - (h / 5.45) ** 2); k.ring(C.hierro, r, 0.09, 0, dy + h, 0, 0, 16, TAU, PI / 2) });
  k.cyl(C.gold, 0.5, 1.0, 0.8, 0, dy + 5.2, 0, 8); k.ball(C.gold, 0.5, 0, dy + 6.4, 0, 1, 1, 1, 1);
  const ey = dy + 6.8; k.ball(C.bronce, 0.5, 0, ey + 0.5, 0, 0.9, 1.2, 0.9, 1); k.ball(C.bronce, 0.26, 0, ey + 1.35, 0.15, 1, 1, 1, 1);
  const ew = [[0, 0], [0.3, 1.0], [1.3, 1.8], [2.4, 1.7], [1.6, 0.9], [0.9, 0.2]]; k.ext(C.bronce, ew, 0.1, 0.15, ey + 0.3, 0); k.ext(C.bronce, ew, 0.1, -0.15, ey + 0.3, 0, 0, 0, 0, -1);
  // lámpara central colgante
  k.cyl(C.hierro, 0.04, 0.04, 2.6, 0, fy + 5.2, 0, 4); k.ball(k.night(C.luz, '#ffd070'), 0.6, 0, fy + 4.8, 0, 1, 1.2, 1, 1);
  // alameda: jacarandas, arriates, bancos y farolas
  for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8, r = i % 2 ? 24.6 : 23.4; k.jaca(Math.sin(a) * r, Math.cos(a) * r, 1.05 + (i % 3) * 0.12, 0.2) }
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4, s = Math.sin(a), c = Math.cos(a); k.box(i % 2 ? C.rosa : C.ama, 6, 0.35, 2.4, s * 18.2, 0.24, c * 18.2, a); k.ball(i % 2 ? C.rosaL : C.nar, 0.7, s * 18.2, 0.8, c * 18.2, 2.6, 0.5, 1); k.bench(s * 15.2, c * 15.2, a + PI, 0.26); k.tree(s * 34.5, c * 34.5, 1.0, 0.2) }
  for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8; k.lamp(Math.sin(a) * 16.6, Math.cos(a) * 16.6, 0.26, 4.6, 0) }
  for (let i = 0; i < 8; i += 2) { const a = i * PI / 4 + PI / 8, b = a + PI / 4; k.papel([Math.sin(a) * 16.6, 5.0, Math.cos(a) * 16.6], [Math.sin(b) * 16.6, 5.0, Math.cos(b) * 16.6], 10, 0.6, i) }
  return k.done();
}

// =====================================================================
// Definición de la ciudad
// =====================================================================
export default {
  id: 'mexico',
  grid: [13, 13],
  sea: null,
  backdrop: 'mountains',
  sky: { day: ['#3a8be0', '#cfe6f7'], dusk: ['#5b2e86', '#ff9d5c'], night: ['#090a22', '#2b1f52'] },
  spawn: [3, 6],
  districts: [
    { id: 'santamaria', rect: [0, 0, 5, 2],
      style: { minH: 8, maxH: 18, palette: ['#e9c46a', '#d98a5f', '#f2e3c2', '#c8553d', '#8fb9a8'], roof: 'flat', density: 0.85, neon: false, trees: 0.55, tree: 'jacaranda', ground: '#a9a297' } },
    { id: 'centro', rect: [6, 0, 12, 5],
      style: { minH: 14, maxH: 34, palette: ['#9b4a3c', '#c9bfae', '#e6d7b8', '#b9b3a6', '#b5654a'], roof: 'flat', density: 0.95, neon: false, trees: 0.15, tree: 'plane', ground: '#9c968c' } },
    { id: 'zonarosa', rect: [0, 3, 5, 7], pride: true,
      style: { minH: 12, maxH: 46, palette: ['#e4007c', '#ff8fb8', '#27408b', '#ffc928', '#f4ede2', '#19b5a5'], roof: 'flat', density: 0.9, neon: true, trees: 0.6, tree: 'jacaranda', ground: '#b9a4ab' } },
    { id: 'condesa', rect: [0, 8, 5, 12],
      style: { minH: 10, maxH: 24, palette: ['#f3e9d2', '#9ad1b9', '#f7b267', '#e8e2d5', '#7aa6c2'], roof: 'flat', density: 0.8, neon: true, trees: 0.85, tree: 'jacaranda', ground: '#9aa093' } },
    { id: 'coyoacan', rect: [6, 6, 12, 9],
      style: { minH: 6, maxH: 13, palette: ['#1f4fb5', '#d9a521', '#c4623a', '#f1e4c8', '#b8336a'], roof: 'gable', density: 0.75, neon: false, trees: 0.7, tree: 'plane', ground: '#a8998a' } },
    { id: 'xochimilco', rect: [6, 10, 12, 12],
      style: { minH: 5, maxH: 10, palette: ['#ff7a1a', '#f5d547', '#e4007c', '#3fae6a', '#f4ead5'], roof: 'gable', density: 0.55, neon: false, trees: 0.9, tree: 'gum', ground: '#9a8f72' } },
  ],
  landmarks: [
    { id: 'calle_rosa', block: [3, 6], size: [1, 1],
      solid: [[-19.5, 0, 21, 58], [19.5, 0, 21, 58], [-6.9, 9, 3.9, 1.6, 1], [6.9, 9, 3.9, 1.6, 1], [-4.6, 15.5, 3.6, 2.4]],
      build: buildCalleRosa },
    { id: 'angel', block: [3, 4], size: [1, 1],
      solid: [[0, 0, 11.4, 11.4], [0, 8.2, 3.4, 5.2], [0, 0, 26, 26, 2.2]],
      build: buildAngel },
    { id: 'palacio_marmol', block: [6, 2], size: [2, 1],
      solid: [[0, -9, 80, 36], [0, 12, 30, 12], [-55.5, 6, 7, 7, 3], [55.5, 6, 7, 7, 3], [-21, 15.5, 3.6, 4.8], [21, 15.5, 3.6, 4.8], [-30, 25, 4.4, 4.4], [30, 25, 4.4, 4.4]],
      build: buildPalacio },
    { id: 'zocalo', block: [9, 0], size: [2, 2],
      solid: [[-7, -43.6, 56, 46], [32, -35.1, 25, 27], [59.4, 12, 13, 108], [-62.3, 12, 9.4, 104], [-1, 20, 10, 10], [-1, 57, 30.4, 10.4]],
      build: buildZocalo },
    { id: 'torre_latina', block: [6, 4], size: [1, 1],
      solid: [[0, 0, 37.4, 37.4], [-24.5, 13.5, 3.6, 3]],
      build: buildTorre },
    { id: 'casa_azul', block: [8, 7], size: [1, 1],
      solid: [[-14.4, 22, 25.4, 8.2], [14.4, 22, 25.4, 8.2], [-23, 4, 8.2, 28], [-19, -18, 16.4, 16.4], [26.6, -4, 1, 44], [8, -26.4, 38, 1], [12, -10, 10, 10, 3.8], [6, 9, 5, 5, 1], [-9.8, -6.6, 2.4, 11.6]],
      build: buildCasaAzul },
    { id: 'trajineras', block: [8, 11], size: [2, 1],
      solid: [[0, 28.6, 2.4, 0.9], [-5.5, 28.6, 2.4, 0.9], [5.5, 28.6, 2.4, 0.9], [-2, -21.5, 7, 5], [-22, 21, 5, 2.4], [20, 21, 5, 2.4]],
      build: buildTrajineras },
    { id: 'kiosco_morisco', block: [2, 1], size: [1, 1],
      solid: [[0, 0, 4, 4, 1.6]],
      build: buildKiosco },
  ],
};
