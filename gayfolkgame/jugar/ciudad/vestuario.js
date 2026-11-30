// GAYFOLK: Pride City — vestuario y comercios.
// Catálogo de prendas y accesorios (todo procedural), conjuntos y tiendas donde comprarlos con purpurina (✦).
// Sin efectos al importar: geometrías, materiales y texturas de canvas se crean de forma perezosa.

export const SLOTS = ['pelo', 'sombrero', 'gafas', 'cuello', 'espalda', 'mano', 'top', 'bottom', 'zapatos', 'extra'];
export const ESTILOS = ['clasico', 'urbano', 'fiesta', 'drag', 'cuero', 'retro', 'fantasia', 'deporte', 'orgullo'];

const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos;
const lerp = (a, b, t) => a + (b - a) * t;
const RB = ['#e40303', '#ff8c00', '#ffed00', '#008026', '#004dff', '#750787'];
const GOLD = '#ffcf4a', SILVER = '#d8dde6', INK = '#17171c';

// Banderas del colectivo: franjas [color, peso]; `chev` añade el triángulo de la bandera del progreso.
export const BANDERAS = {
  arcoiris: { f: RB.map(c => [c, 1]) },
  progreso: { f: RB.map(c => [c, 1]), chev: ['#000000', '#784f17', '#5bcefa', '#f5a9b8', '#ffffff'] },
  trans: { f: [['#5bcefa', 1], ['#f5a9b8', 1], ['#ffffff', 1], ['#f5a9b8', 1], ['#5bcefa', 1]] },
  bi: { f: [['#d60270', 2], ['#9b4f96', 1], ['#0038a8', 2]] },
  lesbiana: { f: [['#d52d00', 1], ['#ff9a56', 1], ['#ffffff', 1], ['#d362a4', 1], ['#a30262', 1]] },
  pan: { f: [['#ff218c', 1], ['#ffd800', 1], ['#21b1ff', 1]] },
  nobinario: { f: [['#fcf434', 1], ['#ffffff', 1], ['#9c59d1', 1], ['#2c2c2c', 1]] },
  asexual: { f: [['#101010', 1], ['#a3a3a3', 1], ['#ffffff', 1], ['#800080', 1]] },
};

// ───────────────────────── núcleo: cachés, materiales y fusión de geometrías ─────────────────────────
let T = null, GEO = new Map(), MAT = new Map(), TEX = new Map(), BUILT = new Map();
function use(THREE) { if (T !== THREE) { T = THREE; GEO = new Map(); MAT = new Map(); TEX = new Map(); BUILT = new Map(); } }
const geo = (k, f) => { let g = GEO.get(k); if (!g) GEO.set(k, g = f()); return g; };

// Aclara (k > 0) u oscurece (k < 0) un color hex.
function sh(hex, k) {
  const c = new T.Color(hex), w = k > 0 ? 1 : 0, a = Math.abs(k);
  c.r = lerp(c.r, w, a); c.g = lerp(c.g, w, a); c.b = lerp(c.b, w, a);
  return '#' + c.getHexString();
}
// Material con caché. o: r rugosidad, m metal, e emisivo (ec su color), flat, ds doble cara, op opacidad, vc colores de vértice, map textura (mk su clave), at alphaTest, night.
function mt(color, o = {}) {
  const k = color + '|' + (o.r ?? 0.7) + '|' + (o.m ?? 0) + '|' + (o.e ?? 0) + '|' + (o.ec || '') + '|' + (o.flat ? 1 : 0) + (o.ds ? 1 : 0) + (o.vc ? 1 : 0) + (o.night ? 1 : 0) + '|' + (o.op ?? 1) + '|' + (o.mk || '') + '|' + (o.at || 0);
  let m = MAT.get(k);
  if (!m) {
    m = new T.MeshStandardMaterial({ color, roughness: o.r ?? 0.7, metalness: o.m ?? 0, flatShading: !!o.flat });
    if (o.e) { m.emissive = new T.Color(o.ec || color); m.emissiveIntensity = o.e; }
    if (o.ds) m.side = T.DoubleSide;
    if (o.vc) m.vertexColors = true;
    if (o.op !== undefined && o.op < 1) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
    if (o.map) m.map = o.map;
    if (o.at) m.alphaTest = o.at;
    if (o.night) m.userData.night = true;
    MAT.set(k, m);
  }
  return m;
}
const gold = (o) => mt(GOLD, Object.assign({ r: 0.3, m: 0.55, e: 0.12 }, o));
const silver = (o) => mt(SILVER, Object.assign({ r: 0.28, m: 0.6, e: 0.08 }, o));
const neon = (c) => mt(c, { r: 0.4, e: 0.75, night: 1 });

const PRIM = {
  box: () => new T.BoxGeometry(1, 1, 1),
  sph: () => new T.SphereGeometry(1, 10, 7),
  sph6: () => new T.SphereGeometry(1, 6, 4),
  ico: () => new T.IcosahedronGeometry(1, 0),
  ico1: () => new T.IcosahedronGeometry(1, 1),
  hemi: () => new T.SphereGeometry(1, 12, 6, 0, TAU, 0, PI * 0.56),
  dome: () => new T.SphereGeometry(1, 12, 5, 0, TAU, 0, PI * 0.5),
  cyl: () => new T.CylinderGeometry(1, 1, 1, 12),
  cyl6: () => new T.CylinderGeometry(1, 1, 1, 6),
  cylo: () => new T.CylinderGeometry(1, 1, 1, 16, 1, true),
  hcyl: () => new T.CylinderGeometry(1, 1, 1, 10, 1, false, -PI / 2, PI),
  cone: () => new T.ConeGeometry(1, 1, 10),
  cone4: () => new T.ConeGeometry(1, 1, 4),
  tor: () => new T.TorusGeometry(1, 0.1, 5, 16),
  torF: () => new T.TorusGeometry(1, 0.25, 6, 16),
  torT: () => new T.TorusGeometry(1, 0.045, 4, 16),
  half: () => new T.TorusGeometry(1, 0.1, 5, 10, PI),
  halfT: () => new T.TorusGeometry(1, 0.045, 4, 12, PI),
  leaf: () => new T.OctahedronGeometry(1, 0).translate(0, 1, 0).scale(0.5, 0.5, 0.5),
  plane: () => new T.PlaneGeometry(1, 1),
};
const prim = (n) => geo(n, PRIM[n]);
const frus = (rt, rb, seg = 12) => geo('fr' + rt + '_' + rb + '_' + seg, () => new T.CylinderGeometry(rt, rb, 1, seg));
const lathe = (key, pts, seg = 12) => geo('la' + key, () => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), seg));

// Malla en rejilla a partir de f(u, v) -> [x, y, z]; cf(u, v) -> hex opcional para colores de vértice.
function cloth(key, nu, nv, f, cf) {
  return geo('cl' + key, () => {
    const pos = [], uv = [], col = [], idx = [], c = new T.Color();
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, p = f(u, v);
      pos.push(p[0], p[1], p[2]); uv.push(u, 1 - v);
      if (cf) { c.set(cf(u, v)); col.push(c.r, c.g, c.b); }
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i, b = a + 1, d = a + nu + 1, e = d + 1;
      idx.push(a, d, b, b, d, e);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    if (cf) g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  });
}
// Cinta que sigue una polilínea suavizada, tumbada sobre un cuerpo de centro C (el ancho es perpendicular a la tangente y a la normal).
function ribbon(key, pts, w, C = [0, 0, 0], closed = false, lift = 0.004) {
  return geo('rb' + key, () => {
    const cv = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2])), closed, 'catmullrom', 0.5);
    const n = pts.length * 5, P = [], c = new T.Vector3(C[0], C[1], C[2]);
    for (let i = 0; i <= n; i++) {
      const t = i / n, p = cv.getPoint(t), tg = cv.getTangent(t), nr = p.clone().sub(c).normalize();
      const sd = new T.Vector3().crossVectors(tg, nr).normalize().multiplyScalar(w / 2);
      p.addScaledVector(nr, lift);
      P.push([p.clone().add(sd), p.clone().sub(sd)]);
    }
    return cloth('_' + key, 1, n, (u, v) => { const q = P[Math.round(v * n)][u < 0.5 ? 0 : 1]; return [q.x, q.y, q.z]; });
  });
}
// Tubo de radio variable rf(t) a lo largo de una curva.
function tube(key, pts, rf, seg = 6, closed = false, per = 5) {
  return geo('tb' + key, () => {
    const cv = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2])), closed, 'catmullrom', 0.5);
    const n = pts.length * per, fr = cv.computeFrenetFrames(n, closed), P = [];
    for (let i = 0; i <= n; i++) P.push(cv.getPoint(i / n));
    return cloth('_t' + key, seg, n, (u, v) => {
      const i = Math.round(v * n), a = u * TAU, r = typeof rf === 'function' ? rf(v) : rf, N = fr.normals[i], B = fr.binormals[i], p = P[i];
      return [p.x + r * (cos(a) * N.x + sin(a) * B.x), p.y + r * (cos(a) * N.y + sin(a) * B.y), p.z + r * (cos(a) * N.z + sin(a) * B.z)];
    });
  });
}
// Geometría facetada con un color por cara: cf(i, centroide) -> hex.
function facet(key, make, cf) {
  return geo('fc' + key, () => {
    let g = make(); if (g.index) g = g.toNonIndexed();
    const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new T.Color(), v = new T.Vector3();
    for (let i = 0; i < p.count; i += 3) {
      v.set((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3);
      c.set(cf(i / 3, v));
      for (let k = 0; k < 3; k++) { col[(i + k) * 3] = c.r; col[(i + k) * 3 + 1] = c.g; col[(i + k) * 3 + 2] = c.b; }
    }
    g.setAttribute('color', new T.BufferAttribute(col, 3)); g.computeVertexNormals();
    return g;
  });
}
// Formas planas extruidas (corazón, estrella, rayo, antifaz, triángulo) centradas y de tamaño ≈ 1.
function shapeGeo(kind, depth = 0.2) {
  return geo('sp' + kind + depth, () => {
    const s = new T.Shape();
    if (kind === 'heart') {
      s.moveTo(0, -0.5); s.bezierCurveTo(-0.75, 0, -0.55, 0.62, -0.25, 0.5); s.bezierCurveTo(-0.1, 0.45, 0, 0.32, 0, 0.25);
      s.bezierCurveTo(0, 0.32, 0.1, 0.45, 0.25, 0.5); s.bezierCurveTo(0.55, 0.62, 0.75, 0, 0, -0.5);
    } else if (kind === 'star') {
      for (let i = 0; i < 10; i++) { const a = i * PI / 5 + PI / 2, r = i % 2 ? 0.22 : 0.52; i ? s.lineTo(cos(a) * r, sin(a) * r) : s.moveTo(cos(a) * r, sin(a) * r); }
    } else if (kind === 'bolt') {
      [[0.1, 0.5], [-0.3, -0.05], [-0.02, -0.05], [-0.14, -0.5], [0.3, 0.1], [0.02, 0.1], [0.24, 0.5]].forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]));
    } else if (kind === 'mask') {
      s.moveTo(-0.5, 0.05); s.bezierCurveTo(-0.5, 0.3, -0.15, 0.28, 0, 0.14); s.bezierCurveTo(0.15, 0.28, 0.5, 0.3, 0.5, 0.05);
      s.bezierCurveTo(0.5, -0.2, 0.15, -0.26, 0, -0.08); s.bezierCurveTo(-0.15, -0.26, -0.5, -0.2, -0.5, 0.05);
      for (const sd of [1, -1]) { const h = new T.Path(); h.absellipse(sd * 0.22, 0.03, 0.115, 0.07, 0, TAU, false, 0); s.holes.push(h); }
    } else if (kind === 'tri') { s.moveTo(-0.5, 0.5); s.lineTo(0.5, 0.5); s.lineTo(0, -0.5); }
    const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 6 });
    g.translate(0, 0, -depth / 2);
    return g;
  });
}
const rng = (s) => () => { s = (s * 16807 + 11) % 2147483647; return (s & 0xffff) / 0x10000; };

// Acumula piezas por material y las fusiona en una malla por material (pocas draw calls).
class Bld {
  constructor() { this.parts = new Map(); this.st = [new T.Matrix4()]; }
  // pieza: geometría (o nombre de primitiva), material, posición, escala y rotación
  a(g, m, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
    if (typeof g === 'string') g = prim(g);
    const M = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));
    M.premultiply(this.st[this.st.length - 1]);
    let l = this.parts.get(m); if (!l) this.parts.set(m, l = []);
    l.push([g, M]);
    return this;
  }
  // subgrupo con transformación propia (s: número o [sx, sy, sz]; escalas negativas = espejo)
  w(x, y, z, rx, ry, rz, s, fn) {
    const sc = Array.isArray(s) ? s : [s, s, s];
    const M = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sc[0], sc[1], sc[2]));
    this.st.push(M.premultiply(this.st[this.st.length - 1])); fn(this); this.st.pop();
    return this;
  }
  mir(fn) { for (const s of [1, -1]) this.w(0, 0, 0, 0, 0, 0, [s, 1, 1], () => fn(s)); return this; }
  out() {
    const res = [];
    for (const [m, list] of this.parts) {
      let n = 0; const gs = [];
      for (const [g0] of list) { const g = g0.index ? g0.toNonIndexed() : g0; gs.push(g); n += g.attributes.position.count; }
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = m.vertexColors ? new Float32Array(n * 3).fill(1) : null;
      const v = new T.Vector3(), nm = new T.Matrix3(), ORD = [0, 2, 1];
      let o = 0;
      list.forEach(([, M], gi) => {
        const g = gs[gi], P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color, flip = M.determinant() < 0;
        nm.getNormalMatrix(M);
        for (let i = 0; i < P.count; i++) {
          const k = flip ? i - (i % 3) + ORD[i % 3] : i, d = o + i;      // espejo: invierte el sentido del triángulo
          v.fromBufferAttribute(P, k).applyMatrix4(M); pos[d * 3] = v.x; pos[d * 3 + 1] = v.y; pos[d * 3 + 2] = v.z;
          if (N) { v.fromBufferAttribute(N, k).applyMatrix3(nm).normalize(); nor[d * 3] = v.x; nor[d * 3 + 1] = v.y; nor[d * 3 + 2] = v.z; }
          if (U) { uv[d * 2] = U.getX(k); uv[d * 2 + 1] = U.getY(k); }
          if (col && C) { col[d * 3] = C.getX(k); col[d * 3 + 1] = C.getY(k); col[d * 3 + 2] = C.getZ(k); }
        }
        o += P.count;
      });
      const G = new T.BufferGeometry();
      G.setAttribute('position', new T.BufferAttribute(pos, 3)); G.setAttribute('normal', new T.BufferAttribute(nor, 3)); G.setAttribute('uv', new T.BufferAttribute(uv, 2));
      if (col) G.setAttribute('color', new T.BufferAttribute(col, 3));
      G.computeBoundingSphere();
      res.push([G, m]);
    }
    return res;
  }
}
function toGroup(list) {
  const g = new T.Group();
  for (const [G, m] of list) { const me = new T.Mesh(G, m); if (m.userData.night) me.userData.night = true; if (m.transparent) me.renderOrder = 2; g.add(me); }
  return g;
}

// ───────────────────────── texturas de canvas (perezosas) ─────────────────────────
function canvasTex(key, w, h, draw) {
  let t = TEX.get(key);
  if (!t) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; TEX.set(key, t);
  }
  return t;
}
const flagTex = (id) => canvasTex('flag' + id, 96, 64, (x, w, h) => {
  const F = BANDERAS[id], tot = F.f.reduce((s, f) => s + f[1], 0); let y = 0;
  for (const [c, k] of F.f) { x.fillStyle = c; x.fillRect(0, Math.floor(y), w, Math.ceil(h * k / tot) + 1); y += h * k / tot; }
  if (F.chev) F.chev.forEach((c, i) => { const d = (5 - i) * 9; x.fillStyle = c; x.beginPath(); x.moveTo(0, 0); x.lineTo(d - 9, 0); x.lineTo(d + 23, h / 2); x.lineTo(d - 9, h); x.lineTo(0, h); x.fill(); });
});
const wingTex = () => canvasTex('mariposa', 256, 256, (x) => {
  const lobes = () => {
    x.beginPath(); x.moveTo(6, 138); x.bezierCurveTo(30, 0, 225, -18, 250, 52); x.bezierCurveTo(262, 118, 140, 150, 6, 142);
    x.bezierCurveTo(120, 150, 222, 168, 204, 214); x.bezierCurveTo(182, 262, 52, 250, 6, 146); x.closePath();
  };
  const g = x.createRadialGradient(0, 140, 12, 0, 140, 250);
  RB.slice().reverse().forEach((c, i) => g.addColorStop(0.06 + i * 0.165, c));
  lobes(); x.fillStyle = g; x.fill();
  x.save(); lobes(); x.clip();
  x.strokeStyle = '#141018'; x.lineWidth = 3.5;
  for (let i = 0; i < 9; i++) { const a = -1.25 + i * 0.3; x.beginPath(); x.moveTo(4, 140); x.quadraticCurveTo(4 + cos(a) * 120, 140 + sin(a) * 90, 4 + cos(a + 0.12) * 270, 140 + sin(a + 0.12) * 270); x.stroke(); }
  x.lineWidth = 26; lobes(); x.stroke();
  x.fillStyle = '#ffffff';
  [[236, 60, 5], [226, 84, 4], [205, 30, 4], [170, 16, 3.5], [240, 40, 3.5], [196, 206, 4.5], [176, 228, 3.5], [140, 238, 3], [205, 186, 3]].forEach(p => { x.beginPath(); x.arc(p[0], p[1], p[2], 0, TAU); x.fill(); });
  x.restore();
});

// ───────────────────────── artículos ─────────────────────────
// Cada constructor recibe (b: Bld, c: color elegido). Coordenadas en el espacio del ancla del artículo.
// Cabeza: elipsoide de semiejes 0,079 × 0,119 × 0,10 centrado en `head`; `face` queda 0,108 por delante.
const I = {};
const hair = (c, o) => mt(c, Object.assign({ r: 0.62, flat: 1 }, o));
const capW = (b, m, k = 1, tilt = -0.42) => b.a('hemi', m, 0, 0.004, -0.006, 0.097 * k, 0.136 * k, 0.119 * k, tilt, 0, 0);
const fringe = (b, m, y = 0.066, w = 0.076) => b.a('sph', m, 0, y, 0.088, w, 0.032, 0.03, 0.3, 0, 0);
// flequillo recto: banda curva pegada a la frente (hasta y1)
const bangs = (b, m, y1 = 0.04, span = 2.0, cf) => b.a(cloth('bangs' + y1 + span + (cf ? 'c' : ''), 10, 2, (u, v) => { const a = (u - 0.5) * span, k = 1 + 0.06 * sin(v * PI); return [sin(a) * 0.094 * k, 0.118 - v * (0.118 - y1) - Math.abs(u - 0.5) * 0.02, cos(a) * 0.118 * k - 0.008 - (1 - v) * 0.02]; }, cf), m);
// cortina de pelo alrededor de la nuca: abarca `span` rad arriba y `span1` abajo
const curtain = (key, span, y0, len, r0, r1, wave = 0, span1 = span, cf) => cloth('cu' + key, 16, 6, (u, v) => {
  const a = PI + (u - 0.5) * lerp(span, span1, v), r = lerp(r0, r1, v) * (1 + wave * sin(u * 38 + v * 5));
  return [sin(a) * r * 0.86, y0 - v * len, cos(a) * r - 0.006];
}, cf);
// puntos repartidos por la esfera (Fibonacci) filtrados por ok(d)
function fib(n, ok) { const r = []; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, s = Math.sqrt(1 - y * y), a = i * 2.39996; const d = [cos(a) * s, y, sin(a) * s]; if (!ok || ok(d)) r.push(d); } return r; }
const scalp = (d) => !(d[2] > 0.3 && d[1] < 0.5) && d[1] > -0.45;      // todo menos la cara y el cuello

I.peluca_bob = (b, c) => {
  const m = hair(c), ds = hair(c, { ds: 1 });
  capW(b, m, 1.02); bangs(b, ds, 0.035, 2.1);
  b.a(curtain('bob', 4.5, 0.09, 0.22, 0.124, 0.134), ds);
  b.a(curtain('bobi', 4.5, 0.06, 0.19, 0.108, 0.114), mt(sh(c, -0.35), { ds: 1 }));
  b.mir(() => b.a('sph', m, 0.094, -0.105, 0.052, 0.02, 0.04, 0.04));                 // puntas hacia la cara
};
I.peluca_afro = (b, c) => {
  const m = hair(c, { r: 0.85 }), m2 = hair(sh(c, 0.12), { r: 0.85 }), r = rng(7);
  capW(b, m, 1.04, -0.5);
  fib(70, scalp).forEach((d, i) => { const k = 0.1 + r() * 0.012, s = 0.062 + r() * 0.02; b.a('ico', i % 3 ? m : m2, d[0] * (0.079 + k * 0.85), d[1] * (0.119 + k) + 0.03, d[2] * (0.1 + k) - 0.012, s, s, s, r() * 3, r() * 3, 0); });
};
I.peluca_melena = (b, c) => {
  const m = hair(c, { flat: 0 }), ds = mt(c, { r: 0.6, ds: 1 });
  capW(b, m, 1.03); b.a('sph', m, 0.035, 0.092, 0.07, 0.07, 0.022, 0.05, -0.5, 0, -0.5);          // onda con raya al lado
  b.a(curtain('mel', 4.4, 0.09, 0.53, 0.124, 0.15, 0.035, 2.7), ds);
  b.a(curtain('meli', 4.4, 0.06, 0.48, 0.108, 0.13, 0.03, 2.5), mt(sh(c, -0.3), { ds: 1 }));
  b.mir(() => { b.a('sph', m, 0.098, -0.09, 0.045, 0.022, 0.12, 0.034, 0.1, 0, 0.1); b.a('sph', m, 0.112, -0.25, 0.08, 0.024, 0.1, 0.03, -0.25, 0, 0.04); });  // mechones por delante de los hombros
};
I.peluca_cardado = (b, c) => {
  const m = hair(c), m2 = hair(sh(c, 0.25)), bow = mt('#ff3d9a', { r: 0.5 });
  capW(b, m, 1.05, -0.45);
  b.w(0, 0.03, -0.02, -0.2, 0, 0, 1, () => {
    b.a(lathe('card', [[0.1, 0], [0.115, 0.04], [0.13, 0.11], [0.132, 0.2], [0.11, 0.28], [0.06, 0.34], [0, 0.36]], 12), m, 0, 0, 0, 0.9, 1, 1);
    [[0.122, 0.04], [0.146, 0.105], [0.15, 0.17], [0.134, 0.235], [0.104, 0.29], [0.064, 0.335]].forEach(([r, y], i) => b.a('torF', i % 2 ? m2 : m, 0, y, 0, r * 0.9, r, r * 1.25, PI / 2 + (i % 2 ? 0.12 : -0.1), 0, 0));   // vueltas del cardado
    b.a('ico', m2, 0, 0.375, 0, 0.04);
  });
  bangs(b, hair(sh(c, 0.25), { ds: 1 }), 0.055, 1.9);
  b.mir(() => { b.a('ico', m, 0.118, -0.03, -0.01, 0.045); b.a('ico', m2, 0.125, -0.1, 0.0, 0.04); b.a('ico', m, 0.118, -0.165, 0.015, 0.034); });   // bucles laterales
  b.w(0.075, 0.2, 0.13, 0, 0, -0.3, 1.3, () => { b.mir(() => b.a('cone4', bow, 0.03, 0, 0, 0.022, 0.06, 0.012, 0, 0, PI / 2)); b.a('sph6', bow, 0, 0, 0, 0.014); });   // lazo
};
I.peluca_coletas = (b, c) => {
  const m = hair(c), tie = mt('#ffd23f', { r: 0.5 });
  capW(b, m, 1.02); bangs(b, hair(c, { ds: 1 }), 0.04, 2.0);
  b.mir(() => {
    b.a('sph6', tie, 0.105, 0.075, -0.02, 0.026);
    [[0.15, 0.07, 0.05], [0.185, 0.02, 0.058], [0.2, -0.05, 0.055], [0.2, -0.12, 0.046], [0.195, -0.18, 0.034]].forEach((p, i) => b.a('ico', m, p[0], p[1], -0.025, p[2], p[2] * 1.15, p[2], i, i * 2, 0));
  });
};
I.peluca_cresta = (b, c) => {
  const m = hair(c), sk = hair(INK, { flat: 0 });
  capW(b, sk, 0.955, -0.42);
  for (let i = 0; i < 9; i++) { const a = -1.05 + i * 0.36, h = 0.1 + 0.07 * sin((i + 0.5) / 9 * PI); b.a('cone4', i % 2 ? m : mt(sh(c, 0.22), { r: 0.6, flat: 1 }), 0, cos(a) * (0.122 + h / 2), -sin(a) * (0.104 + h / 2) - 0.004, 0.02, h, 0.05, -a, 0, 0); }
};
I.peluca_tupe = (b, c) => {
  const m = hair(c, { flat: 0, r: 0.35 }), m2 = hair(sh(c, 0.18), { flat: 0, r: 0.35 });
  capW(b, m, 1.0, -0.35);
  b.a('sph', m, 0, 0.122, 0.07, 0.07, 0.052, 0.078, -0.35, 0, 0); b.a('sph', m2, 0, 0.142, 0.1, 0.045, 0.028, 0.045, -0.6, 0, 0);
  b.a('sph', m, 0, 0.115, -0.03, 0.08, 0.04, 0.09);
  b.mir(() => b.a('box', m, 0.083, -0.02, 0.03, 0.01, 0.07, 0.03));                        // patillas
};
I.peluca_arcoiris = (b) => {
  const vc = mt('#ffffff', { r: 0.55, ds: 1, vc: 1 }), band = (u) => RB[Math.min(5, Math.floor(u * 6))];
  b.a(facet('rbcap', () => prim('hemi').clone(), (i, v) => RB[Math.floor(((Math.atan2(v.x, -v.z) + PI) / TAU) * 5.999)]), mt('#ffffff', { r: 0.55, vc: 1, flat: 1 }), 0, 0.004, -0.006, 0.1, 0.14, 0.123, -0.42, 0, 0);
  b.a(curtain('rbm', 4.4, 0.09, 0.58, 0.124, 0.16, 0.04, 2.9, band), vc);
  bangs(b, vc, 0.04, 2.0, band);
  b.mir((s) => b.a('sph', mt(s > 0 ? RB[5] : RB[0], { r: 0.55 }), 0.1, -0.11, 0.05, 0.02, 0.13, 0.03, 0.05, 0, 0.1));
};
I.peluca_monos = (b, c) => {
  const m = hair(c, { flat: 0 }), m2 = hair(sh(c, 0.2));
  capW(b, m, 1.02); bangs(b, hair(c, { ds: 1 }), 0.045, 2.0);
  b.mir(() => { b.a('ico1', m2, 0.085, 0.15, -0.015, 0.052); b.a('torF', mt('#ff5fa8', { r: 0.5 }), 0.068, 0.115, -0.012, 0.024, 0.024, 0.03, PI / 2, 0, 0.5); });
};

// ── sombreros ── (el aro se apoya hacia y ≈ 0,06; la cabeza es más estrecha en x)
const hat = (b, y, tilt, fn) => b.w(0, y, -0.004, tilt, 0, 0, [0.9, 1, 1.04], fn);
I.fedora = (b, c) => hat(b, 0.058, -0.14, () => {
  const m = mt(c, { r: 0.8 });
  b.a(lathe('fedb', [[0.095, 0.012], [0.15, 0.0], [0.19, 0.012], [0.192, 0.02], [0.15, 0.01], [0.095, 0.022]]), mt(c, { r: 0.8, ds: 1 }));
  b.a(lathe('fedc', [[0.108, 0.01], [0.104, 0.085], [0.09, 0.108], [0.05, 0.1], [0, 0.092]]), mt(c, { r: 0.8, ds: 1 }));
  b.a('cylo', mt(sh(c, -0.5), { r: 0.6, ds: 1 }), 0, 0.03, 0, 0.11, 0.028, 0.11);
  b.a('leaf', mt('#e63946', { flat: 1 }), 0.108, 0.035, 0.02, 0.03, 0.1, 0.008, 0, 0, -0.35);
});
I.pamela = (b, c) => hat(b, 0.06, -0.2, () => {
  const m = mt(c, { r: 0.85, ds: 1 }), rb = mt('#ff5fa8', { r: 0.5, ds: 1 });
  b.a(cloth('pam', 20, 3, (u, v) => { const a = u * TAU, r = lerp(0.1, 0.34, v); return [sin(a) * r, 0.02 - v * v * 0.07 + sin(a * 5) * 0.018 * v, cos(a) * r]; }), m);
  b.a('dome', m, 0, 0.012, 0, 0.11, 0.085, 0.11);
  b.a('cylo', rb, 0, 0.028, 0, 0.113, 0.03, 0.113);
  b.w(0, 0.03, -0.115, 0, 0, 0, 1, () => { b.mir(() => b.a('cone4', rb, 0.04, 0, 0, 0.03, 0.08, 0.014, 0, 0, PI / 2)); b.a('sph6', rb, 0, 0, 0, 0.018); });
});
const capBase = (b, m, vis) => {
  b.a('dome', m, 0, 0, 0, 0.108, 0.1, 0.115);
  b.a('hcyl', vis, 0, 0.006, 0.095, 0.09, 0.008, 0.1, 0.12, 0, 0);
  b.a('sph6', vis, 0, 0.1, 0, 0.012, 0.006, 0.012);
};
I.gorra = (b, c) => hat(b, 0.05, -0.16, () => { capBase(b, mt(c, { r: 0.8 }), mt(sh(c, -0.3), { r: 0.7 })); b.a(shapeGeo('star'), mt('#ffffff'), 0, 0.05, 0.108, 0.05, 0.05, 0.02, -0.35, 0, 0); });
I.gorra_cuero = (b, c) => hat(b, 0.06, -0.14, () => {
  const m = mt(c, { r: 0.25, ds: 1 }), s = silver();
  b.a('cyl', m, 0, 0.022, 0, 0.108, 0.045, 0.112);
  b.a(lathe('plato', [[0.108, 0], [0.15, 0.04], [0.145, 0.058], [0.07, 0.066], [0, 0.066]]), m, 0, 0.04, -0.01, 1, 1, 1, 0.16, 0, 0);
  b.a('hcyl', mt(sh(c, -0.2), { r: 0.12 }), 0, 0.004, 0.092, 0.092, 0.007, 0.085, 0.3, 0, 0);
  b.a(tube('gcad', [[-0.085, 0.03, 0.08], [-0.04, 0.02, 0.112], [0, 0.017, 0.12], [0.04, 0.02, 0.112], [0.085, 0.03, 0.08]], 0.005, 4), s);
  b.mir(() => b.a('sph6', s, 0.09, 0.03, 0.075, 0.009));
});
I.boina = (b, c) => hat(b, 0.075, -0.1, () => {
  const m = mt(c, { r: 0.95 });
  b.a('cyl', mt(sh(c, -0.3), { r: 0.9 }), 0, 0, 0, 0.1, 0.02, 0.108);
  b.a('sph', m, 0.03, 0.035, -0.01, 0.15, 0.04, 0.15, 0, 0, -0.22);
  b.a('cyl6', m, 0.03, 0.08, -0.01, 0.006, 0.03, 0.006, 0, 0, -0.22);
});
I.corona = (b, c) => hat(b, 0.098, -0.1, () => {
  const g = mt(c, { r: 0.28, m: 0.55, e: 0.15 }), gems = ['#e63946', '#2a9df4', '#3bb273', '#ff5fa8'];
  b.a('cylo', mt(c, { r: 0.28, m: 0.55, e: 0.15, ds: 1 }), 0, 0.02, 0, 0.086, 0.04, 0.086);
  b.a('tor', g, 0, 0, 0, 0.087, 0.087, 0.09, PI / 2, 0, 0);
  b.a('dome', mt('#a01030', { r: 0.9 }), 0, 0.02, 0, 0.078, 0.07, 0.078);
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8; b.a('cone4', g, sin(a) * 0.086, 0.07 + (i % 2 ? 0 : 0.012), cos(a) * 0.086, 0.02, i % 2 ? 0.06 : 0.085, 0.008, 0, a, 0); b.a('sph6', i % 2 ? mt('#ffffff', { r: 0.2 }) : g, sin(a) * 0.086, i % 2 ? 0.1 : 0.126, cos(a) * 0.086, 0.01); b.a('ico', mt(gems[i % 4], { r: 0.15, e: 0.35 }), sin(a + 0.39) * 0.09, 0.022, cos(a + 0.39) * 0.09, 0.011); }
  b.a('sph6', g, 0, 0.1, 0, 0.014); b.a(shapeGeo('star'), g, 0, 0.13, 0, 0.045, 0.045, 0.03);
});
// abanico de plumas en el plano XY: n plumas de longitud L repartidas en ±ang
const plumas = (b, n, ang, L, w, cols, r0 = 0.05, tip) => {
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) : 0.5, a = (t - 0.5) * 2 * ang, l = L * (1 - 0.22 * Math.abs(t - 0.5) * 2), c = cols[i % cols.length];
    b.a('leaf', mt(c, { r: 0.6, flat: 1 }), sin(a) * r0, cos(a) * r0, (i % 2) * 0.006, w, l, w * 0.16, 0, 0, -a);
    b.a('leaf', mt(sh(c, 0.35), { r: 0.6, flat: 1 }), sin(a) * r0, cos(a) * r0, (i % 2) * 0.006 + 0.004, w * 0.3, l * 0.92, w * 0.2, 0, 0, -a);
    if (tip) b.a('ico', tip, sin(a) * (r0 + l), cos(a) * (r0 + l), 0.004, w * 0.22);
  }
};
I.tocado_plumas = (b, c) => {
  const g = gold(), cols = [c, '#ffd23f', '#2a9df4', c, '#ff8c42', '#3bb273'];
  b.w(0, 0.07, -0.02, -0.2, 0, 0, 1, () => {
    b.w(0, 0, -0.012, 0, 0, 0, 1, () => plumas(b, 13, 1.35, 0.58, 0.085, cols, 0.07, g));
    b.w(0, 0, 0.012, 0, 0, 0, 1, () => plumas(b, 9, 1.15, 0.3, 0.06, ['#ffffff', sh(c, 0.4)], 0.07));
    b.a(shapeGeo('heart', 0.3), mt('#e63946', { r: 0.15, e: 0.4 }), 0, 0.085, 0.035, 0.06, 0.06, 0.06);
  });
  b.a(cloth('tiara', 14, 1, (u, v) => { const a = (u - 0.5) * 3.6; return [sin(a) * 0.089, 0.05 + (1 - v) * (0.03 + 0.045 * Math.pow(cos(a / 2), 4)), cos(a) * 0.112 - 0.008]; }), gold({ ds: 1 }));
  for (let i = -3; i <= 3; i++) { const a = i * 0.42; b.a('ico', mt(RB[(i + 6) % 6], { r: 0.15, e: 0.35 }), sin(a) * 0.092, 0.066, cos(a) * 0.116 - 0.008, 0.01); }
};
const flower = (b, x, y, z, s, c, rx = 0, ry = 0) => b.w(x, y, z, rx, ry, 0, s, () => { for (let k = 0; k < 5; k++) { const a = k * TAU / 5; b.a('sph6', mt(c, { r: 0.7 }), sin(a) * 0.62, cos(a) * 0.62, 0, 0.5, 0.5, 0.22); } b.a('sph6', mt('#ffd23f', { r: 0.6 }), 0, 0, 0.18, 0.36); });
I.diadema_flores = (b) => {
  b.a('tor', mt('#3bb273'), 0, 0.068, -0.006, 0.092, 0.118, 0.05, PI / 2 - 0.3, 0, 0);
  for (let i = -4; i <= 4; i++) { const a = i * 0.36, k = (i + 6) % 6; flower(b, sin(a) * 0.094, 0.07 + cos(a) * 0.034, cos(a) * 0.12 - 0.006, 0.028 - Math.abs(i) * 0.0018, RB[k === 3 ? 4 : k], -0.5, a); b.a('leaf', mt('#2f8a4a', { flat: 1 }), sin(a + 0.18) * 0.096, 0.058 + cos(a) * 0.03, cos(a + 0.18) * 0.12 - 0.006, 0.022, 0.04, 0.006, 0.6, a, 0.5); }
};
I.casco_disco = (b, c) => {
  const r = rng(3), tones = ['#ffffff', '#dfe6f2', '#b9c3d6', sh(c, 0.55), '#f4f6fb', '#9aa6bd', sh(c, 0.2)];
  b.a(facet('disco' + c, () => new T.SphereGeometry(1, 14, 8, 0, TAU, 0, PI * 0.6), () => tones[Math.floor(r() * tones.length)]), mt('#ffffff', { r: 0.18, m: 0.35, vc: 1, flat: 1, e: 0.22, ec: '#8899bb' }), 0, 0.012, -0.012, 0.128, 0.152, 0.142, -0.42, 0, 0);
  b.a('tor', silver(), 0, 0.012, -0.012, 0.126, 0.14, 0.06, PI / 2 - 0.42 - 0.3, 0, 0);
  b.a('cyl6', silver(), 0, 0.18, -0.03, 0.005, 0.07, 0.005); b.a(shapeGeo('star'), mt(c, { r: 0.3, e: 0.8 }), 0, 0.235, -0.03, 0.06, 0.06, 0.05);
  b.mir(() => b.a('sph', mt(c, { r: 0.3, e: 0.5 }), 0.122, -0.005, -0.005, 0.02, 0.035, 0.035));
};
I.orejas_gato = (b, c) => {
  const m = mt(c, { r: 0.85 }), pk = mt('#ff9ec4', { r: 0.8 });
  b.a('half', m, 0, 0.0, -0.01, 0.092, 0.132, 0.06);
  b.mir(() => b.w(0.058, 0.13, -0.01, 0, 0, -0.38, 1, () => { b.a('cone4', m, 0, 0.03, 0, 0.042, 0.085, 0.022); b.a('cone4', pk, 0, 0.024, 0.008, 0.026, 0.058, 0.016); }));
};
I.chistera = (b, c) => hat(b, 0.07, -0.12, () => {
  const m = mt(c, { r: 0.45, ds: 1 });
  b.a(lathe('chb', [[0.09, 0.014], [0.16, 0.0], [0.168, 0.018], [0.09, 0.024]]), m);
  b.a(frus(0.118, 0.103), m, 0, 0.115, 0, 1, 0.2, 1); b.a('cyl', m, 0, 0.217, 0, 0.118, 0.006, 0.118);
  b.a('cylo', mt('#7b4bd6', { r: 0.5, ds: 1 }), 0, 0.04, 0, 0.107, 0.035, 0.107);
  b.a('box', gold(), 0, 0.04, 0.108, 0.03, 0.03, 0.006);
});
I.gorro_lana = (b, c) => hat(b, 0.035, -0.22, () => {
  const m = mt(c, { r: 0.95 }), m2 = mt(sh(c, -0.22), { r: 0.95 });
  b.a('dome', m, 0, 0.02, 0, 0.108, 0.125, 0.116);
  for (let i = 0; i < 14; i++) { const a = i * TAU / 14; b.a('cyl6', m2, sin(a) * 0.111, 0.02, cos(a) * 0.12, 0.014, 0.05, 0.014); }
  b.a('ico', mt('#f4f1ea', { r: 0.95, flat: 1 }), 0, 0.16, 0, 0.04);
});
I.sombrero_vaquero = (b, c) => hat(b, 0.06, -0.14, () => {
  const m = mt(c, { r: 0.85, ds: 1 });
  b.a(cloth('vaq', 20, 3, (u, v) => { const a = u * TAU, r = lerp(0.1, 0.27, v); return [sin(a) * r, 0.01 + v * v * 0.075 * Math.pow(Math.abs(sin(a)), 2.5) - v * 0.015 * Math.abs(cos(a)), cos(a) * r * 1.12]; }), m);
  b.a(lathe('vaqc', [[0.108, 0], [0.105, 0.07], [0.095, 0.105], [0.06, 0.112], [0.03, 0.09], [0, 0.085]]), m, 0, 0.008, 0, 1, 1, 1.05);
  b.a('cylo', mt('#5a2f1c', { r: 0.6, ds: 1 }), 0, 0.03, 0, 0.11, 0.022, 0.115); b.a(shapeGeo('star'), gold(), 0, 0.032, 0.116, 0.035, 0.035, 0.02);
});
I.casco_astronauta = (b, c) => {
  b.a('dome', mt('#ffffff', { r: 0.4 }), 0, 0.012, 0.0, 0.192, 0.192, 0.196, -PI / 2 - 0.25, 0, 0);
  b.a('sph', mt('#cfeaff', { r: 0.05, op: 0.3, e: 0.1 }), 0, 0.015, 0.0, 0.185, 0.19, 0.19);
  b.a('torF', mt(c, { r: 0.3, m: 0.4 }), 0, -0.145, 0, 0.115, 0.115, 0.14, PI / 2, 0, 0);
  b.mir(() => { b.a('cyl', mt(c, { r: 0.3, m: 0.4 }), 0.185, 0.01, -0.02, 0.04, 0.03, 0.04, 0, 0, PI / 2); b.a('cyl6', silver(), 0.19, 0.12, -0.03, 0.004, 0.16, 0.004); b.a('sph6', mt('#ff3d9a', { e: 0.9 }), 0.19, 0.2, -0.03, 0.014); });
};
I.montera = (b, c) => hat(b, 0.075, -0.1, () => {
  const m = mt(c, { r: 0.95, flat: 1 });
  b.a('ico1', m, 0, 0.03, 0, 0.125, 0.055, 0.118);
  b.mir(() => b.a('ico1', m, 0.125, 0.005, 0, 0.042, 0.048, 0.05));
  b.a('cyl', mt(sh(c, 0.12), { r: 0.9 }), 0, -0.012, 0, 0.1, 0.02, 0.108);
});
I.cuerno_unicornio = (b, c) => {
  const w = mt('#ffffff', { r: 0.5 }), g = mt(c, { r: 0.3, m: 0.5, e: 0.2 });
  b.a('half', w, 0, 0.0, -0.01, 0.092, 0.132, 0.06);
  b.w(0, 0.118, 0.045, 0.45, 0, 0, 1, () => { b.a('cone', g, 0, 0.085, 0, 0.022, 0.17, 0.022); for (let i = 0; i < 5; i++) b.a('tor', w, 0, 0.012 + i * 0.03, 0, 0.021 - i * 0.0038, 0.021 - i * 0.0038, 0.03, PI / 2 + 0.25, 0, 0); });
  b.mir(() => b.w(0.062, 0.125, -0.01, 0, 0, -0.5, 1, () => { b.a('cone4', w, 0, 0.022, 0, 0.026, 0.055, 0.016); b.a('cone4', mt('#ff9ec4'), 0, 0.018, 0.006, 0.015, 0.036, 0.012); }));
  RB.forEach((k, i) => b.a('ico', mt(k, { flat: 1 }), 0, 0.125 - i * i * 0.004, 0.0 - i * 0.03, 0.026));
};
I.cinta_deporte = (b, c) => {
  b.a('cylo', mt(c, { r: 0.9, ds: 1 }), 0, 0.062, -0.004, 0.089, 0.03, 0.109, -0.12, 0, 0);
  b.a('cylo', mt('#ffffff', { r: 0.9, ds: 1 }), 0, 0.062, -0.004, 0.0895, 0.008, 0.1095, -0.12, 0, 0);
};

// ── gafas ── (origen en `face`; ojos en x = ±0,032, y ≈ 0)
const EX = 0.033, GZ = 0.014;
const patillas = (b, m, y = 0.006, x = 0.068) => b.mir(() => { b.a('box', m, x, y, GZ - 0.058, 0.004, 0.005, 0.11, 0, 0.1, 0); });
I.gafas_aviador = (b, c) => {
  const f = gold(), l = mt(c, { r: 0.08, m: 0.3, e: 0.12 });
  b.mir(() => { b.a('cyl', l, EX, -0.004, GZ, 0.027, 0.004, 0.024, PI / 2, 0, 0.25); b.a('torT', f, EX, -0.004, GZ, 0.027, 0.024, 0.03, 0, 0, 0.25); b.a('box', f, 0.064, 0.008, GZ, 0.012, 0.004, 0.004); });
  b.a('box', f, 0, 0.012, GZ, 0.03, 0.003, 0.003); b.a('box', f, 0, 0.002, GZ, 0.018, 0.003, 0.003); patillas(b, f, 0.008);
};
I.gafas_corazon = (b, c) => {
  const f = mt(c, { r: 0.3 }), l = mt(sh(c, -0.55), { r: 0.08, e: 0.1 });
  b.mir(() => { b.a(shapeGeo('heart', 0.2), f, EX + 0.002, 0, GZ, 0.062, 0.06, 0.04, 0, 0, -0.12); b.a(shapeGeo('heart', 0.2), l, EX + 0.002, 0.001, GZ + 0.002, 0.045, 0.043, 0.04, 0, 0, -0.12); });
  b.a('box', f, 0, 0.006, GZ, 0.014, 0.005, 0.005); patillas(b, f);
};
I.gafas_redondas = (b, c) => {
  const f = gold(), l = mt(c, { r: 0.08, op: 0.72, e: 0.15 });
  b.mir(() => { b.a('cyl', l, EX, 0, GZ, 0.021, 0.003, 0.021, PI / 2, 0, 0); b.a('tor', f, EX, 0, GZ, 0.022, 0.022, 0.03); });
  b.a('halfT', f, 0, 0.002, GZ, 0.012, 0.012, 0.02); patillas(b, f, 0.004);
};
I.gafas_visera = (b, c) => {
  b.a(cloth('vis', 12, 2, (u, v) => { const a = (u - 0.5) * 2.5; return [sin(a) * 0.084, 0.026 - v * (0.046 - 0.012 * Math.pow(Math.abs(u - 0.5) * 2, 2)), cos(a) * 0.118 - 0.102]; }), mt(c, { r: 0.05, m: 0.3, e: 0.55, ds: 1 }));
  b.a(cloth('visf', 12, 1, (u, v) => { const a = (u - 0.5) * 2.7; return [sin(a) * 0.086, 0.034 - v * 0.01, cos(a) * 0.12 - 0.102]; }), silver({ ds: 1 }));
  patillas(b, silver(), 0.012, 0.075);
};
I.gafas_ojo_gato = (b, c) => {
  const f = mt(c, { r: 0.25 }), l = mt('#1d1d24', { r: 0.08, e: 0.05 });
  b.mir(() => { b.a('cyl', f, EX, 0, GZ, 0.03, 0.006, 0.021, PI / 2, 0, 0.18); b.a('cyl', l, EX, -0.001, GZ + 0.002, 0.023, 0.006, 0.015, PI / 2, 0, 0.18); b.a('cone4', f, 0.066, 0.018, GZ, 0.012, 0.03, 0.005, 0, 0, -0.9); b.a('ico', mt('#ffffff', { e: 0.5 }), 0.066, 0.02, GZ + 0.004, 0.004); });
  b.a('box', f, 0, 0.004, GZ, 0.014, 0.006, 0.005); patillas(b, f, 0.008);
};
I.gafas_estrella = (b, c) => {
  const f = mt(c, { r: 0.3, e: 0.15 }), l = mt('#2a2140', { r: 0.08 });
  b.mir(() => { b.a(shapeGeo('star'), f, EX + 0.003, 0, GZ, 0.075, 0.075, 0.03); b.a('cyl', l, EX + 0.003, 0, GZ + 0.003, 0.014, 0.004, 0.014, PI / 2, 0, 0); });
  b.a('box', f, 0, 0.002, GZ, 0.012, 0.005, 0.005); patillas(b, f, 0.004);
};
I.antifaz = (b, c) => {
  const bend = geo('maskb', () => { const g = shapeGeo('mask', 0.03).clone(), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - p.getX(i) * p.getX(i) * 0.95); g.computeVertexNormals(); return g; });
  b.a(bend, mt(c, { r: 0.35, e: 0.1 }), 0, 0.004, 0.012, 0.17, 0.17, 0.17);
  for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.022; b.a('ico', gold(), x, 0.04 - Math.abs(x) * 0.25 + (i === 3 ? -0.016 : 0), 0.016 - x * x * 5, 0.005); }
  b.w(0.085, 0.03, -0.012, 0, 0, -0.5, 1, () => plumas(b, 3, 0.4, 0.14, 0.035, ['#ffffff', GOLD, '#ffffff'], 0.0));
};
I.gafas_deporte = (b, c) => {
  b.a(cloth('dep', 12, 2, (u, v) => { const a = (u - 0.5) * 2.2, n = Math.pow(Math.max(0, 1 - Math.abs(u - 0.5) * 9), 2); return [sin(a) * 0.084, 0.02 - v * (0.036 - 0.014 * n), cos(a) * 0.118 - 0.102]; }), mt(c, { r: 0.05, m: 0.35, e: 0.3, ds: 1 }));
  b.a(cloth('depf', 12, 1, (u, v) => { const a = (u - 0.5) * 2.3; return [sin(a) * 0.0855, 0.027 - v * 0.009, cos(a) * 0.1195 - 0.102]; }), mt(INK, { r: 0.4, ds: 1 }));
  patillas(b, mt(INK, { r: 0.4 }), 0.012, 0.072);
};

// pieza orientada: su eje +Y apunta en la dirección d
Bld.prototype.ad = function (g, m, p, d, sx = 1, sy = sx, sz = sx) {
  if (typeof g === 'string') g = prim(g);
  const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(d[0], d[1], d[2]).normalize());
  const M = new T.Matrix4().compose(new T.Vector3(p[0], p[1], p[2]), q, new T.Vector3(sx, sy, sz)).premultiply(this.st[this.st.length - 1]);
  let l = this.parts.get(m); if (!l) this.parts.set(m, l = []);
  l.push([g, M]); return this;
};
const sgn = Math.sign, pw = (x, p) => sgn(x) * Math.pow(Math.abs(x), p);
// contorno del torso (superelipse) a la altura y: n puntos alrededor del centro zc
const ringPts = (y, rx, rz, zc = 0, n = 12, p = 0.62) => { const r = []; for (let k = 0; k < n; k++) { const a = k / n * TAU; r.push([pw(sin(a), p) * rx, y, zc + pw(cos(a), p) * rz]); } return r; };
// lazo colgante alrededor del cuello: delante baja `drop` y sale hasta zf
const neckLoop = (a, rx, zf, zb, y0, drop) => { const k = (1 + cos(a)) / 2; return [sin(a) * rx, y0 - drop * Math.pow(k, 1.5), lerp(zb, zf, k)]; };
// banda en bandolera (hombro +x → cadera −x) alrededor de un torso de centro zc
const sashPts = (zc) => [[0.11, 0.155, zc], [0.035, 0.0, zc + 0.12], [-0.13, -0.3, zc + 0.1], [-0.19, -0.37, zc], [-0.1, -0.26, zc - 0.116], [0.03, -0.03, zc - 0.12]];

// ── cuello ── (origen en la base del cuello; pecho hacia z ≈ +0,11 a y ≈ −0,2)
I.boa = (b, c) => {
  const m = hair(c, { r: 0.9 }), m2 = hair(sh(c, 0.3), { r: 0.9 }), r = rng(11);
  const cv = new T.CatmullRomCurve3([[0.1, -0.52, 0.12], [0.115, -0.3, 0.13], [0.105, -0.1, 0.095], [0.09, 0.015, 0.02], [0.05, 0.035, -0.06], [-0.05, 0.035, -0.06], [-0.09, 0.015, 0.02], [-0.105, -0.1, 0.095], [-0.115, -0.25, 0.13], [-0.1, -0.38, 0.125]].map(p => new T.Vector3(...p)));
  cv.getSpacedPoints(34).forEach((p, i) => { const s = 0.043 + r() * 0.014; b.a('ico', i % 2 ? m : m2, p.x + (r() - 0.5) * 0.012, p.y, p.z + (r() - 0.5) * 0.012, s, s, s, r() * 3, r() * 3, 0); });
};
I.pajarita = (b, c) => {
  const m = mt(c, { r: 0.6 });
  b.mir(() => b.a('cone4', m, 0.032, -0.012, 0.064, 0.026, 0.062, 0.012, 0, 0, PI / 2));
  b.a('box', mt(sh(c, -0.25), { r: 0.6 }), 0, -0.012, 0.066, 0.016, 0.022, 0.016);
};
I.perlas = (b, c) => {
  const m = mt(c, { r: 0.18, e: 0.12 });
  for (let i = 0; i < 26; i++) { const p = neckLoop(i / 26 * TAU, 0.074, 0.088, -0.062, 0.022, 0.1); b.a('sph6', m, p[0], p[1], p[2], 0.0085); }
  for (let i = 0; i < 34; i++) { const p = neckLoop(i / 34 * TAU, 0.092, 0.122, -0.066, 0.024, 0.2); b.a('sph6', m, p[0], p[1], p[2], 0.0095); }
};
I.panuelo = (b, c) => {
  const m = mt(c, { r: 0.8 });
  b.a('torF', m, 0, 0.03, 0, 0.058, 0.062, 0.11, PI / 2, 0, 0);
  b.a(shapeGeo('tri', 0.1), m, 0, -0.045, 0.074, 0.15, 0.13, 0.1, -0.42, 0, 0);
  b.a('ico', m, 0.03, 0.01, 0.07, 0.018);
  for (let i = 0; i < 5; i++) b.a('ico', mt('#ffffff'), (i - 2) * 0.022, -0.02 - (i % 2) * 0.03, 0.086 - (i % 2) * 0.012, 0.005);
};
I.cadena = (b, c) => {
  const m = mt(c, { r: 0.25, m: 0.6, e: 0.12 });
  for (let i = 0; i < 30; i++) { const p = neckLoop(i / 30 * TAU, 0.09, 0.122, -0.066, 0.022, 0.2); b.a(geo('link', () => new T.TorusGeometry(1, 0.2, 4, 8)), m, p[0], p[1], p[2], 0.012, 0.012, 0.012, i % 2 ? 0 : PI / 2, i / 30 * TAU, 0); }
  b.a(shapeGeo('star'), m, 0, -0.215, 0.127, 0.06, 0.06, 0.04);
};
I.corbata = (b, c) => {
  const m = mt(c, { r: 0.55, ds: 1 });
  b.a('box', mt(sh(c, -0.18), { r: 0.55 }), 0, -0.012, 0.062, 0.03, 0.03, 0.02);
  b.a(cloth('tie', 2, 8, (u, v) => { const w = v < 0.86 ? lerp(0.026, 0.056, v / 0.86) : lerp(0.056, 0, (v - 0.86) / 0.14); return [(u - 0.5) * w, -0.02 - v * 0.42, 0.064 + 0.062 * sin(Math.min(1, v * 2.3) * PI / 2) - 0.03 * v * v + (u === 0.5 ? 0.006 : 0)]; }), m);
};
I.collar_pinchos = (b, c) => {
  b.a('cyl', mt(c, { r: 0.3 }), 0, 0.036, 0, 0.056, 0.026, 0.06);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.ad('cone4', silver({ flat: 1 }), [sin(a) * 0.056, 0.036, cos(a) * 0.06], [sin(a), 0, cos(a)], 0.008, 0.022, 0.008); }
  b.a('tor', silver(), 0, 0.016, 0.066, 0.012, 0.012, 0.016);
};
I.collar_flores = (b) => {
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, p = neckLoop(a, 0.125, 0.135, -0.085, 0.005, 0.2); b.a('ico', mt(RB[i % 6], { r: 0.75, flat: 1 }), p[0], p[1], p[2], 0.03, 0.03, 0.03, i, i * 2, 0); b.a('ico', mt('#ffed00', { flat: 1 }), p[0] * 1.12, p[1] + 0.012, p[2] + (p[2] > 0 ? 0.02 : -0.02), 0.01); }
};
I.bufanda = (b, c) => {
  const m = mt(c, { r: 0.95 }), m2 = mt(sh(c, 0.5), { r: 0.95 });
  b.a('torF', m, 0, 0.035, 0, 0.066, 0.07, 0.17, PI / 2, 0, 0);
  b.w(0.05, -0.02, 0.085, -0.12, 0, 0.06, 1, () => {
    b.a('box', m, 0, -0.14, 0, 0.075, 0.3, 0.02);
    for (let i = 0; i < 3; i++) b.a('box', m2, 0, -0.08 - i * 0.075, 0, 0.077, 0.025, 0.022);
    for (let i = 0; i < 5; i++) b.a('box', m2, (i - 2) * 0.016, -0.305, 0, 0.008, 0.035, 0.008);
  });
};
I.medalla = (b, c) => {
  b.a(ribbon('med', [[-0.05, 0.03, -0.05], [-0.068, 0.0, 0.03], [-0.045, -0.12, 0.105], [0, -0.27, 0.126], [0.045, -0.12, 0.105], [0.068, 0, 0.03], [0.05, 0.03, -0.05]], 0.03, [0, -0.1, 0]), mt(c, { r: 0.7, ds: 1 }));
  b.a('cyl', gold(), 0, -0.305, 0.132, 0.042, 0.008, 0.042, PI / 2, 0, 0);
  b.a(shapeGeo('star'), mt('#fff2b0', { r: 0.3, e: 0.3 }), 0, -0.305, 0.138, 0.05, 0.05, 0.02);
};
I.gorguera = (b, c) => {
  for (let k = 0; k < 2; k++) b.a(cloth('gor' + k, 48, 2, (u, v) => { const a = u * TAU, r = lerp(0.06, 0.185 - k * 0.02, v); return [sin(a) * r, 0.03 + k * 0.022 + sin(a * 16 + k * 1.5) * 0.03 * v, cos(a) * r * 0.92 + 0.005]; }), mt(k ? sh(c, -0.08) : c, { r: 0.85, ds: 1, flat: 1 }));
};

// ── espalda ── (origen en la superficie de la espalda a la altura del pecho; +Z entra en el cuerpo; cuello en (0, 0,195, 0,10))
const capeGeo = (key, wt, wb, h) => cloth('cape' + key, 12, 8, (u, v) => {
  const s = (u - 0.5) * 2, k = (1 - v) * (1 - v);
  return [s * lerp(wt, wb, v) / 2, 0.165 - v * h - s * s * 0.045 * k, -0.022 - v * 0.2 - 0.028 * v * cos(u * TAU * 3.5) + k * s * s * 0.115];
});
const capeTie = (b, m) => { b.a('tor', m, 0, 0.19, 0.1, 0.07, 0.075, 0.12, PI / 2 - 0.25, 0, 0); b.a('ico', gold(), 0, 0.165, 0.178, 0.016); };
I.capa = (b, c) => {
  b.a(capeGeo('c', 0.42, 0.85, 1.12), mt(c, { r: 0.75, ds: 1 }));
  capeTie(b, mt(sh(c, -0.25), { r: 0.7 }));
  b.a(cloth('capecol', 10, 1, (u, v) => { const a = PI + (u - 0.5) * 3.4; return [sin(a) * lerp(0.075, 0.13, v), 0.19 + v * 0.09, 0.1 + cos(a) * lerp(0.08, 0.13, v)]; }), mt(sh(c, -0.25), { r: 0.7, ds: 1 }));
};
for (const k of Object.keys(BANDERAS)) I['bandera_' + k] = (b) => {
  b.a(capeGeo('f', 0.46, 0.8, 0.98), mt('#ffffff', { r: 0.8, ds: 1, map: flagTex(k), mk: 'flag' + k }));
  b.mir(() => b.a('ico', mt('#f4f1ea'), 0.07, 0.14, 0.17, 0.016));                          // nudos por delante
  b.a(tube('fknot', [[-0.21, 0.135, 0.09], [-0.12, 0.15, 0.16], [0, 0.13, 0.185], [0.12, 0.15, 0.16], [0.21, 0.135, 0.09]], 0.012, 5), mt('#f4f1ea'));
};
I.alas_angel = (b, c) => {
  const m = mt(c, { r: 0.8, flat: 1 }), m2 = mt(sh(c, -0.1), { r: 0.8, flat: 1 }), m3 = mt(sh(c, -0.18), { r: 0.8, flat: 1 });
  b.mir(() => b.w(0.035, 0.04, -0.03, 0, 0.42, 0, 1, () => {
    const P = (t) => [0.05 + 0.62 * t, 0.1 + 0.36 * sin(t * 2.2)];
    for (let i = 0; i <= 11; i++) { const t = i / 11, p = P(t), an = -0.15 + 0.85 * t; b.a('leaf', i % 2 ? m : m2, p[0], p[1], -i * 0.003, 0.14, 0.32 + 0.4 * t, 0.016, 0, 0, PI + an); }
    for (let i = 0; i <= 9; i++) { const t = (i + 0.4) / 10, p = P(t), an = -0.1 + 0.8 * t; b.a('leaf', i % 2 ? m2 : m3, p[0], p[1] + 0.01, 0.014, 0.12, 0.18 + 0.16 * t, 0.016, 0, 0, PI + an); }
    for (let i = 0; i <= 7; i++) { const p = P(i / 7); b.a('ico', m, p[0], p[1] + 0.012, 0.012, 0.05 - i * 0.003, 0.045, 0.03, i, i, 0); }
  }));
  b.a('ico', m, 0, 0.07, -0.02, 0.06, 0.07, 0.035);
};
I.alas_mariposa = (b, c) => {
  const m = mt(c, { r: 0.6, ds: 1, map: wingTex(), mk: 'mariposa', at: 0.5 });
  const g = geo('wingq', () => new T.PlaneGeometry(1, 1).translate(0.5, 0, 0));
  b.mir(() => b.a(g, m, 0.02, 0.1, -0.03, 0.78, 1.0, 1, 0, 0.45, 0.08));
  b.a('sph', mt('#141018', { r: 0.5 }), 0, 0.05, -0.03, 0.03, 0.2, 0.03);
  b.mir(() => { b.a(tube('ant', [[0.01, 0.24, -0.03], [0.04, 0.36, -0.05], [0.09, 0.43, -0.06], [0.13, 0.43, -0.05]], 0.005, 4), mt('#141018')); b.a('ico', mt('#ff5fa8', { e: 0.5 }), 0.135, 0.43, -0.05, 0.014); });
};
const straps = (b, m, w = 0.034) => b.mir(() => b.a(ribbon('strap' + w, [[0.1, 0.02, -0.02], [0.105, 0.13, 0.03], [0.112, 0.162, 0.1], [0.12, 0.09, 0.2], [0.13, -0.05, 0.228], [0.14, -0.17, 0.2], [0.15, -0.21, 0.1], [0.13, -0.2, -0.02]], w, [0, -0.02, 0.1]), m));
I.mochila = (b, c) => {
  const m = mt(c, { r: 0.8 }), d = mt(sh(c, -0.3), { r: 0.8 });
  b.a('box', m, 0, -0.08, -0.075, 0.27, 0.34, 0.13); b.a('cyl', m, 0, 0.09, -0.075, 0.135, 0.13, 0.065, PI / 2, 0, 0);
  b.a('box', d, 0, -0.15, -0.155, 0.2, 0.15, 0.04); b.a('box', silver(), 0, -0.085, -0.178, 0.16, 0.008, 0.006);
  b.a('box', d, 0, 0.05, -0.145, 0.275, 0.012, 0.02); b.a('half', d, 0, 0.15, -0.06, 0.04, 0.04, 0.12);
  b.a(shapeGeo('heart', 0.3), mt('#ff5fa8', { r: 0.4 }), 0.07, 0.0, -0.143, 0.05, 0.05, 0.02);
  straps(b, mt(sh(c, -0.3), { r: 0.8, ds: 1 }));
};
I.mochila_propulsora = (b, c) => {
  const s = silver(), m = mt(c, { r: 0.3, m: 0.3 });
  b.mir(() => {
    b.a('cyl', s, 0.09, -0.04, -0.1, 0.072, 0.36, 0.072); b.a('dome', m, 0.09, 0.14, -0.1, 0.072, 0.07, 0.072);
    b.a(frus(0.05, 0.085), m, 0.09, -0.26, -0.1, 1, 0.09, 1);
    b.a('cone', mt('#ffd23f', { e: 1.1, r: 0.5 }), 0.09, -0.4, -0.1, 0.055, 0.2, 0.055, PI, 0, 0); b.a('cone', mt('#ff3d9a', { e: 1.0, r: 0.5, op: 0.7 }), 0.09, -0.44, -0.1, 0.075, 0.3, 0.075, PI, 0, 0);
    b.a('tor', m, 0.09, 0.02, -0.1, 0.074, 0.074, 0.12, PI / 2, 0, 0);
  });
  b.a('box', mt('#f4f1ea', { r: 0.5 }), 0, -0.02, -0.06, 0.12, 0.3, 0.09);
  b.a(shapeGeo('star'), mt('#ffed00', { e: 0.9 }), 0, 0.02, -0.175, 0.08, 0.08, 0.02);
  straps(b, mt(INK, { r: 0.6, ds: 1 }));
};
I.espaldar_plumas = (b, c) => {
  const cols = [c, '#ffd23f', '#ff8c42', c, '#2a9df4', '#3bb273', '#7b4bd6'];
  b.w(0, -0.02, -0.07, -0.14, 0, 0, 1, () => {
    b.w(0, 0, -0.02, 0, 0, 0, 1, () => plumas(b, 17, 1.95, 1.0, 0.14, cols, 0.08, gold()));
    plumas(b, 13, 1.75, 0.66, 0.11, ['#ffffff', sh(c, 0.35)], 0.08);
    b.w(0, 0, 0.02, 0, 0, 0, 1, () => plumas(b, 9, 1.5, 0.38, 0.085, [GOLD, '#ff8c42'], 0.06));
    b.a('cyl', gold(), 0, 0, 0.03, 0.12, 0.02, 0.12, PI / 2, 0, 0); b.a('ico', mt('#e63946', { r: 0.15, e: 0.4 }), 0, 0, 0.012, 0.04);
  });
  straps(b, gold({ ds: 1 }), 0.028);
};
I.guitarra = (b, c) => {
  const w = mt(c, { r: 0.45 }), d = mt('#3a2416', { r: 0.6 });
  b.w(0.02, -0.14, -0.075, 0, 0, -0.62, 1, () => {
    b.a('cyl', w, 0, -0.1, 0, 0.175, 0.085, 0.165, PI / 2, 0, 0); b.a('cyl', w, 0, 0.1, 0, 0.13, 0.085, 0.125, PI / 2, 0, 0);
    b.a('cyl', d, 0, 0.03, -0.044, 0.05, 0.004, 0.05, PI / 2, 0, 0); b.a('box', d, 0, -0.14, -0.046, 0.09, 0.02, 0.008);
    b.a('box', d, 0, 0.42, -0.03, 0.045, 0.46, 0.022); b.a('box', w, 0, 0.69, -0.03, 0.065, 0.1, 0.02);
    for (let i = 0; i < 6; i++) b.a('sph6', silver(), (i % 2 ? 1 : -1) * 0.042, 0.66 + Math.floor(i / 2) * 0.03, -0.03, 0.008);
    b.a('box', mt('#f4f1ea'), 0, 0.2, -0.046, 0.022, 0.72, 0.002);
  });
  b.a(ribbon('gstrap', sashPts(0.1), 0.035, [0, -0.1, 0.1], true), mt('#e63946', { r: 0.8, ds: 1 }));
};
I.monopatin = (b, c) => {
  const m = mt(c, { r: 0.6 }), k = mt('#1d1d24', { r: 0.95 });
  b.w(0, -0.08, -0.05, 0, 0, 0.3, 1, () => {
    b.a('box', k, 0, 0, 0, 0.2, 0.6, 0.012); b.mir(() => 0);
    for (const s of [1, -1]) { b.a('cyl', k, 0, s * 0.3, 0, 0.1, 0.012, 0.1, PI / 2, 0, 0); b.a('box', silver(), 0, s * 0.21, -0.03, 0.15, 0.04, 0.03); for (const x of [1, -1]) b.a('cyl', mt('#ffd23f', { r: 0.5 }), x * 0.095, s * 0.21, -0.045, 0.03, 0.035, 0.03, 0, 0, PI / 2); }
    b.a('box', m, 0, 0, -0.008, 0.2, 0.6, 0.006); for (const s of [1, -1]) b.a('cyl', m, 0, s * 0.3, -0.008, 0.1, 0.006, 0.1, PI / 2, 0, 0);
    RB.forEach((q, i) => b.a('box', mt(q), 0, -0.1 + i * 0.04, -0.0125, 0.2, 0.03, 0.002));
  });
  straps(b, mt(INK, { r: 0.7, ds: 1 }), 0.03);
};

// ── mano ── (origen en la palma; la mano cuelga hacia −y)
const asa = (b, m, y = -0.125, r = 0.07) => b.a('half', m, 0, y, 0, r, r, 0.16, 0, PI / 2, 0);
I.abanico = (b, c) => b.w(0, -0.05, 0.075, 0.38, 0, 0, 1, () => {
  b.a(cloth('fan', 12, 2, (u, v) => { const a = (u - 0.5) * 2.5, r = 0.07 + 0.21 * v; return [sin(a) * r, cos(a) * r, (Math.round(u * 12) % 2 ? 1 : -1) * 0.005 * v]; }, (u) => RB[Math.min(5, Math.floor(u * 6))]), mt('#ffffff', { r: 0.7, ds: 1, vc: 1, flat: 1 }));
  for (let i = 0; i <= 6; i++) { const a = (i / 6 - 0.5) * 2.5; b.a('box', mt(c, { r: 0.5 }), sin(a) * 0.05, cos(a) * 0.05, 0, 0.012, 0.1, 0.006, 0, 0, -a); }
  b.a('sph6', gold(), 0, 0, 0, 0.012);
});
I.bolso = (b, c) => {
  const m = mt(c, { r: 0.4 }), d = mt(sh(c, -0.25), { r: 0.4 });
  asa(b, d, -0.13, 0.075);
  b.a('box', m, 0, -0.215, 0, 0.085, 0.17, 0.25); b.a('box', d, 0, -0.16, 0, 0.092, 0.065, 0.255);
  b.mir(() => { b.a('box', gold(), 0.047, -0.19, 0, 0.008, 0.03, 0.04); for (const z of [1, -1]) b.a('tor', gold(), 0, -0.127, z * 0.073, 0.012, 0.012, 0.012, 0, PI / 2, 0); });
};
I.paraguas_arcoiris = (b, c) => b.w(0, 0, 0.02, 0, 0, -0.2, 1, () => {
  b.a('cyl6', silver(), 0, 0.6, 0, 0.007, 1.5, 0.007);
  b.a('half', mt(c, { r: 0.5 }), 0.03, -0.15, 0, 0.03, 0.03, 0.3, 0, 0, PI);
  b.a(facet('umb', () => new T.ConeGeometry(0.62, 0.2, 12, 1, true), (i, v) => RB[Math.floor(((Math.atan2(v.x, v.z) + PI) / TAU) * 11.999) % 6]), mt('#ffffff', { r: 0.6, vc: 1, ds: 1, flat: 1 }), 0, 1.3, 0);
  for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU; b.a('sph6', silver(), sin(a) * 0.62, 1.2, cos(a) * 0.62, 0.01); }
  b.a('cone', silver(), 0, 1.43, 0, 0.012, 0.07, 0.012);
});
I.microfono = (b, c) => b.w(0, -0.03, 0.02, 0.7, 0, 0, 1, () => {
  b.a(frus(0.016, 0.012), mt(INK, { r: 0.4 }), 0, 0.03, 0, 1, 0.17, 1);
  b.a('ico1', silver({ flat: 1 }), 0, 0.15, 0, 0.034); b.a('tor', mt(c, { r: 0.3, e: 0.3 }), 0, 0.122, 0, 0.022, 0.022, 0.03, PI / 2, 0, 0);
});
I.ramo = (b, c) => b.w(0, -0.02, 0.03, 0.75, 0, 0, 1, () => {
  const r = rng(5), cols = [c, '#ffffff', sh(c, 0.4), '#ffd23f', '#7b4bd6'];
  b.a('cone', mt('#f4e9d4', { r: 0.9, ds: 1 }), 0, 0.07, 0, 0.085, 0.24, 0.085, PI, 0, 0);
  fib(22, d => d[1] > -0.1).forEach((d, i) => b.a('ico', mt(cols[i % 5], { r: 0.75, flat: 1 }), d[0] * 0.075, 0.2 + d[1] * 0.06, d[2] * 0.075, 0.03 + r() * 0.01, 0.03, 0.03, r() * 3, r() * 3, 0));
  for (let i = 0; i < 5; i++) { const a = i * TAU / 5; b.a('leaf', mt('#2f8a4a', { flat: 1 }), sin(a) * 0.06, 0.14, cos(a) * 0.06, 0.04, 0.12, 0.008, cos(a) * 0.7, 0, -sin(a) * 0.7); }
  b.a('tor', mt('#ff5fa8'), 0, 0.02, 0, 0.03, 0.03, 0.03, PI / 2, 0, 0);
});
I.baston = (b, c) => b.w(0, 0, 0.01, -0.1, 0, 0, 1, () => {
  b.a(frus(0.012, 0.008), mt(c, { r: 0.4 }), 0, -0.36, 0, 1, 0.84, 1);
  b.a('sph', gold(), 0, 0.075, 0, 0.03); b.a('cyl', gold(), 0, 0.045, 0, 0.014, 0.02, 0.014); b.a('cyl', gold(), 0, -0.77, 0, 0.009, 0.03, 0.009);
});
I.maletin = (b, c) => {
  const m = mt(c, { r: 0.45 }), d = mt(sh(c, -0.3), { r: 0.45 });
  asa(b, d, -0.11, 0.06);
  b.a('box', m, 0, -0.24, 0, 0.085, 0.26, 0.38); b.a('box', d, 0, -0.24, 0, 0.09, 0.012, 0.385);
  b.mir(() => { for (const z of [1, -1]) { b.a('box', gold(), 0.044, -0.2, z * 0.11, 0.008, 0.035, 0.03); b.a('box', d, 0.04, -0.24, z * 0.18, 0.012, 0.265, 0.03); } });
};
I.pompon = (b, c) => {
  const cols = [mt(c, { r: 0.6, flat: 1 }), mt('#ffffff', { r: 0.6, flat: 1 }), mt(sh(c, 0.35), { r: 0.6, flat: 1 })];
  b.a('ico', cols[0], 0, -0.06, 0, 0.06);
  fib(34).forEach((d, i) => b.ad('cone4', cols[i % 3], [d[0] * 0.09, -0.06 + d[1] * 0.09, d[2] * 0.09], d, 0.022, 0.13, 0.008));
};
I.varita = (b, c) => b.w(0, -0.03, 0.02, 0.8, 0, 0, 1, () => {
  b.a('cyl6', mt('#f4f1ea', { r: 0.4 }), 0, 0.13, 0, 0.007, 0.38, 0.007);
  b.a(shapeGeo('star', 0.25), mt(c, { r: 0.3, e: 0.75 }), 0, 0.36, 0, 0.13, 0.13, 0.13, 0, PI / 2, 0);
  b.a('leaf', mt('#ff5fa8', { flat: 1, ds: 1 }), 0, 0.3, 0, 0.004, 0.14, 0.02, 2.5, 0, 0); b.a('leaf', mt('#2a9df4', { flat: 1, ds: 1 }), 0, 0.3, 0, 0.004, 0.11, 0.02, -2.6, 0, 0);
  [[0.05, 0.45, 0.05], [-0.04, 0.3, -0.08], [0.03, 0.42, -0.07]].forEach(p => b.a('ico', mt('#ffffff', { e: 0.9 }), p[0], p[1], p[2], 0.008));
});
I.banderin = (b) => b.w(0, -0.03, 0.02, 0.3, 0, 0, 1, () => {
  b.a('cyl6', mt('#f4f1ea', { r: 0.5 }), 0, 0.2, 0, 0.006, 0.56, 0.006); b.a('sph6', gold(), 0, 0.49, 0, 0.013);
  b.a(cloth('bnd', 8, 1, (u, v) => [sin(u * 7) * 0.014, 0.47 - v * 0.2, -0.006 - u * 0.3]), mt('#ffffff', { r: 0.8, ds: 1, map: flagTex('arcoiris'), mk: 'flagarcoiris' }));
});
I.radiocasete = (b, c) => {
  const m = mt(c, { r: 0.4 }), d = mt('#22222a', { r: 0.5 }), s = silver();
  asa(b, s, -0.1, 0.055);
  b.a('box', m, 0, -0.21, 0, 0.11, 0.22, 0.44); b.a('box', s, 0, -0.105, 0, 0.1, 0.014, 0.4);
  b.mir(() => { for (const z of [1, -1]) { b.a('cyl', d, 0.052, -0.225, z * 0.13, 0.075, 0.016, 0.075, 0, 0, PI / 2); b.a('tor', s, 0.061, -0.225, z * 0.13, 0.07, 0.07, 0.06, 0, PI / 2, 0); b.a('sph6', s, 0.058, -0.225, z * 0.13, 0.02, 0.012, 0.02); } b.a('box', d, 0.054, -0.15, 0, 0.008, 0.045, 0.09); });
  for (let i = 0; i < 5; i++) b.a('box', mt(RB[i], { e: 0.3 }), 0, -0.095, -0.06 + i * 0.03, 0.04, 0.012, 0.018);
  b.a('cyl6', s, 0, 0.0, -0.2, 0.004, 0.22, 0.004, 0.35, 0, 0);
};
I.megafono = (b, c) => b.w(0, -0.04, 0.02, 1.15, 0, 0, 1, () => {
  const w = mt('#f4f1ea', { r: 0.4, ds: 1 }), m = mt(c, { r: 0.4 });
  b.a(geo('horn', () => new T.CylinderGeometry(0.115, 0.035, 0.22, 12, 1, true)), w, 0, 0.19, 0); b.a('tor', m, 0, 0.3, 0, 0.115, 0.115, 0.08, PI / 2, 0, 0);
  b.a('cyl', m, 0, 0.04, 0, 0.04, 0.1, 0.04); b.a('box', mt(INK), 0, 0.03, -0.055, 0.03, 0.035, 0.09);
});

// ── extra ──
I.cola_sirena = (b, c) => {
  const r = rng(9), tones = [c, sh(c, 0.25), sh(c, -0.2), '#7b4bd6', sh(c, 0.45)], sc = mt('#ffffff', { r: 0.3, vc: 1, flat: 1, e: 0.15, ec: c, ds: 1 });
  const tone = (i, v) => tones[(Math.round(v.y * 16) + Math.floor(r() * 2.4) + 40) % 5];
  b.a(facet('sir' + c, () => new T.LatheGeometry(Array.from({ length: 11 }, (_, i) => { const t = i / 10; return new T.Vector2(0.172 + 0.014 * sin(t * PI * 0.6) + (t > 0.85 ? (t - 0.85) * 0.25 : 0) - 0.006 * t, 0.11 - t * 0.68); }), 20), tone), sc, 0, 0, -0.008, 1, 1, 0.76);
  b.a(facet('sirt' + c, () => tube('sirtail', [[0, -0.28, -0.1], [0, -0.52, -0.25], [0, -0.76, -0.45], [0, -0.87, -0.7], [0, -0.82, -0.92]], (t) => lerp(0.125, 0.035, t), 10, false, 4).clone(), tone), sc);
  b.a(cloth('fin', 12, 3, (u, v) => { const a = (u - 0.5) * 2.5, rr = v * 0.42 * (0.6 + 0.4 * Math.abs(sin(a * 1.25))); return [sin(a) * rr, -0.82 + rr * 0.5 + sin(u * 40) * 0.008 * v, -0.92 - cos(a) * rr * 0.75]; }), mt(sh(c, 0.4), { r: 0.4, ds: 1, e: 0.2, flat: 1 }));
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; b.a('sph6', mt('#fff4e6', { r: 0.2, e: 0.1 }), sin(a) * 0.176, 0.11, cos(a) * 0.134 - 0.008, 0.014); }
  b.a(shapeGeo('star'), mt('#ffb347', { r: 0.5, flat: 1 }), 0.06, 0.1, 0.132, 0.07, 0.07, 0.03);
};
I.hombreras = (b, c) => {
  const m = mt(c, { r: 0.25, m: 0.35, flat: 1, e: 0.08 }), m2 = mt(sh(c, 0.3), { r: 0.25, m: 0.35, flat: 1, e: 0.08 }), g = gold();
  b.mir(() => {
    b.a('sph', m, 0.15, -0.04, 0, 0.1, 0.05, 0.125);
    for (let i = 0; i < 3; i++) b.a('cone4', i % 2 ? m2 : m, 0.25 + i * 0.012, 0.0 + i * 0.05, 0, 0.14 - i * 0.022, 0.46 - i * 0.07, 0.11 - i * 0.02, 0, 0, -PI / 2 + 0.28 + i * 0.12);
    for (let i = 0; i < 5; i++) b.a('ico', g, 0.12 + i * 0.075, -0.03 + i * 0.022, 0.1 - i * 0.02, 0.012);
    b.a('ico', g, 0.47, 0.065, 0, 0.022);
  });
  b.a(cloth('hcol', 12, 2, (u, v) => { const a = PI + (u - 0.5) * 3.9; return [sin(a) * lerp(0.075, 0.15, v), 0.01 + v * 0.2 * (0.55 + 0.45 * cos((u - 0.5) * 2.6)), cos(a) * lerp(0.075, 0.14, v)]; }), mt(c, { r: 0.25, m: 0.35, ds: 1, e: 0.08 }));
};
I.tutu = (b, c) => {
  [[0.48, 0.07, -0.05, 0], [0.44, 0.085, 0.02, 0.2], [0.39, 0.1, 0.08, 0.38]].forEach(([R, y0, lift, k], i) => b.a(cloth('tutu' + i, 44, 2, (u, v) => { const a = u * TAU, r = lerp(0.15, R, v); return [sin(a) * r, y0 + v * lift + sin(a * 16 + i * 2) * 0.035 * v, cos(a) * r * 0.86]; }), mt(sh(c, k), { r: 0.85, ds: 1, flat: 1 })));
  b.a(ribbon('tutub', ringPts(0.1, 0.165, 0.108, -0.008), 0.04, [0, 0.1, -0.008], true), mt(sh(c, -0.2), { r: 0.6, ds: 1 }));
  b.w(0, 0.1, 0.112, 0, 0, 0, 1, () => { b.mir(() => b.a('cone4', mt('#ffffff'), 0.035, 0, 0, 0.022, 0.07, 0.012, 0, 0, PI / 2)); b.a('sph6', mt('#ffffff'), 0, 0, 0, 0.014); });
};
const CZ = -0.108;                // centro del torso visto desde el ancla `chest`
I.tirantes = (b, c) => {
  const m = mt(c, { r: 0.7, ds: 1 }), C = [0, -0.1, CZ];
  b.mir(() => { b.a(ribbon('tir', [[0.085, -0.37, -0.012], [0.085, -0.2, 0.004], [0.09, 0.0, 0.006], [0.097, 0.1, -0.02], [0.1, 0.16, CZ], [0.085, 0.08, CZ - 0.1], [0.04, -0.1, CZ - 0.112], [0, -0.2, CZ - 0.104]], 0.03, C), m); b.a('box', silver(), 0.085, -0.36, -0.006, 0.034, 0.03, 0.01); });
  b.a(ribbon('tirb', [[0, -0.2, CZ - 0.104], [0, -0.3, CZ - 0.096], [0, -0.38, CZ - 0.092]], 0.03, C), m);
  b.a('box', mt('#5a2f1c', { r: 0.6 }), 0, -0.2, CZ - 0.11, 0.05, 0.05, 0.008); b.a('box', silver(), 0, -0.365, CZ - 0.098, 0.034, 0.03, 0.01);
};
I.arnes = (b, c) => {
  const m = mt(c, { r: 0.28, ds: 1 }), s = silver(), C = [0, -0.05, CZ];
  b.a(ribbon('arb', ringPts(-0.03, 0.174, 0.116, CZ), 0.032, [0, -0.03, CZ], true), m);
  b.mir(() => b.a(ribbon('ars', [[0.012, 0.0, 0.01], [0.06, 0.09, -0.004], [0.1, 0.16, CZ], [0.088, 0.08, CZ - 0.1], [0.06, -0.03, CZ - 0.116]], 0.03, C), m));
  b.a('tor', s, 0, -0.012, 0.014, 0.03, 0.03, 0.05);
  b.a('box', s, 0, -0.03, CZ - 0.122, 0.04, 0.036, 0.008);
  for (const x of [-0.13, -0.09, 0.09, 0.13]) b.a('cone4', silver({ flat: 1 }), x, -0.03, 0.01 - Math.abs(x) * 0.12, 0.009, 0.014, 0.009, PI / 2, 0, 0);
};
I.banda_reina = (b, c) => {
  const pts = sashPts(CZ), C = [0, -0.1, CZ];
  b.a(ribbon('sash', pts, 0.08, C, true), mt(c, { r: 0.55, ds: 1 }));
  b.a(ribbon('sashg', pts, 0.1, C, true, 0.002), gold({ ds: 1 }));
  for (let i = 0; i < 3; i++) { const t = (i + 1) / 4; b.a(shapeGeo('star'), gold(), lerp(0.035, -0.13, t), lerp(0, -0.3, t), CZ + lerp(0.128, 0.112, t), 0.045, 0.045, 0.02); }
  b.w(-0.2, -0.37, CZ + 0.02, 0, -PI / 2, 0, 1, () => { flower(b, 0, 0, 0, 0.045, GOLD); b.a('leaf', mt(c, { ds: 1, flat: 1 }), -0.02, -0.01, 0, 0.04, 0.16, 0.004, 0, 0, PI - 0.25); b.a('leaf', mt(c, { ds: 1, flat: 1 }), 0.02, -0.01, 0, 0.04, 0.14, 0.004, 0, 0, PI + 0.25); });
};
const belt = (b, m, w, y = 0.095, k = 1) => b.a(ribbon('belt' + w + y + k, ringPts(y, 0.17 * k, 0.11 * k, -0.008), w, [0, y, -0.008], true), m);
I.cinturon_tachuelas = (b, c) => {
  belt(b, mt(c, { r: 0.3, ds: 1 }), 0.048);
  ringPts(0.095, 0.176, 0.116, -0.008, 26, 0.62).forEach((p, i) => { if (i) b.ad('cone4', silver({ flat: 1 }), p, [p[0], 0, p[2] + 0.008], 0.011, 0.02, 0.011); });
  b.a('box', silver(), 0, 0.095, 0.11, 0.06, 0.056, 0.012); b.a('box', mt(INK), 0, 0.095, 0.115, 0.036, 0.032, 0.006);
};
I.rinonera = (b, c) => {
  belt(b, mt(INK, { r: 0.7, ds: 1 }), 0.03);
  b.a('sph', mt(c, { r: 0.6 }), 0.05, 0.085, 0.11, 0.105, 0.055, 0.05, 0, 0.2, 0);
  b.a('box', silver(), 0.05, 0.1, 0.158, 0.13, 0.006, 0.004, 0, 0.2, 0); b.a('box', mt(sh(c, -0.3)), 0.05, 0.07, 0.156, 0.07, 0.03, 0.01, 0, 0.2, 0);
  b.a('box', mt('#3a3a44'), 0, 0.095, -0.122, 0.045, 0.04, 0.012);
};
I.cola_gato = (b, c) => {
  b.a(tube('cat', [[0, 0.02, -0.09], [0, -0.06, -0.21], [0, 0.03, -0.33], [0, 0.23, -0.37], [0.03, 0.4, -0.31], [0.06, 0.47, -0.22]], (t) => lerp(0.03, 0.022, t), 6), mt(c, { r: 0.9 }));
  b.a('sph6', mt('#ffffff', { r: 0.9 }), 0.062, 0.475, -0.212, 0.026);
};
I.flotador_unicornio = (b, c) => {
  const w = mt('#ffffff', { r: 0.35 }), m = mt(c, { r: 0.35 });
  b.a('torF', m, 0, 0.13, 0, 0.31, 0.31, 0.37, PI / 2, 0, 0);
  b.a('cyl', w, 0, 0.3, 0.32, 0.075, 0.26, 0.075, 0.3, 0, 0); b.a('sph', w, 0, 0.45, 0.4, 0.078, 0.075, 0.12, 0.3, 0, 0);
  b.a('cone', gold(), 0, 0.57, 0.38, 0.02, 0.13, 0.02, 0.15, 0, 0);
  b.mir(() => { b.a('cone4', w, 0.05, 0.53, 0.35, 0.022, 0.05, 0.014); b.a('sph6', mt(INK), 0.062, 0.47, 0.43, 0.012); });
  RB.forEach((k, i) => b.a('ico', mt(k, { flat: 1 }), 0, 0.51 - i * 0.05, 0.31 - i * 0.012, 0.04));
  RB.forEach((k, i) => b.a('ico', mt(k, { flat: 1 }), (i - 2.5) * 0.02, 0.22 + (i % 2) * 0.03, -0.39 - (i % 3) * 0.02, 0.035));
};
I.cinturon_campeon = (b, c) => {
  belt(b, mt(c, { r: 0.4, ds: 1 }), 0.085);
  const g = gold();
  b.a('cyl', g, 0, 0.095, 0.11, 0.085, 0.016, 0.075, PI / 2, 0, 0); b.a(shapeGeo('star'), mt('#fff2b0', { e: 0.4, r: 0.3 }), 0, 0.095, 0.122, 0.08, 0.08, 0.02);
  b.mir(() => { b.a('box', g, 0.125, 0.095, 0.082, 0.05, 0.06, 0.012, 0, 0.75, 0); b.a('ico', mt('#e63946', { e: 0.4 }), 0.125, 0.095, 0.09, 0.012); });
};
I.cola_flamenca = (b, c) => {
  for (let i = 0; i < 5; i++) {
    const y0 = 0.06 - i * 0.185, zc = -i * 0.07, r0 = 0.15 + i * 0.05, sp = 2.5 + i * 0.3;
    b.a(cloth('fla' + i, 28, 2, (u, v) => { const a = PI + (u - 0.5) * sp, r = lerp(r0, r0 + 0.24, v); return [sin(a) * r, y0 - v * 0.27 + sin(u * 60 + i) * 0.03 * v, zc + cos(a) * r * 0.9]; }), mt(i % 2 ? sh(c, -0.22) : c, { r: 0.8, ds: 1, flat: 1 }));
  }
  belt(b, mt(sh(c, -0.3), { r: 0.6, ds: 1 }), 0.05, 0.085);
  flower(b, 0.1, 0.1, 0.1, 0.04, '#ffffff', 0, 0.6);
};

// ── tops con adornos ── (origen en `chest`; cuello en (0, 0,195, CZ))
I.americana = (b, c) => {
  const d = mt(sh(c, -0.3), { r: 0.75, flat: 1 });
  b.mir((s) => b.a('leaf', d, 0.03, -0.14, 0.014, 0.085, 0.33, 0.014, -0.36, 0, -0.14));
  b.a('box', mt('#ffffff'), 0.105, 0.02, 0.006, 0.04, 0.012, 0.012); b.a(shapeGeo('tri', 0.1), mt('#ff5fa8'), 0.105, 0.035, 0.006, 0.035, -0.03, 0.06);
};
I.vestido_camisero = (b, c) => {
  b.a(ribbon('cam', ringPts(-0.275, 0.158, 0.112, CZ), 0.042, [0, -0.275, CZ], true), mt(sh(c, -0.45), { r: 0.5, ds: 1 }));
  b.a('box', gold(), 0, -0.275, CZ + 0.118, 0.045, 0.05, 0.01);
};
I.kimono = (b, c) => {
  const o = mt('#1d1d24', { r: 0.6, ds: 1 }), w = mt('#f4f1ea', { r: 0.7, ds: 1 }), C = [0, 0, CZ];
  b.a(ribbon('obi', ringPts(-0.245, 0.17, 0.122, CZ), 0.14, [0, -0.245, CZ], true), o);
  b.a(ribbon('obic', ringPts(-0.245, 0.174, 0.126, CZ), 0.018, [0, -0.245, CZ], true), mt('#e63946', { r: 0.5, ds: 1 }));
  b.a('box', o, 0, -0.22, CZ - 0.155, 0.26, 0.17, 0.07); b.a('box', mt('#e63946'), 0, -0.22, CZ - 0.16, 0.06, 0.19, 0.075);
  b.mir(() => b.a(ribbon('kcol', [[0.04, 0.215, CZ - 0.06], [0.07, 0.2, CZ + 0.02], [0.05, 0.09, -0.012], [-0.015, -0.17, 0.008]], 0.04, C, false, 0.012), w));
  for (let i = 0; i < 7; i++) { const a = i * 2.4, x = sin(a) * 0.1 * (i % 2 ? 1 : -1), y = -0.02 - (i % 4) * 0.045; flower(b, x, y, 0.012 - Math.abs(x) * 0.1, 0.014, i % 2 ? '#ffffff' : '#ffb7d5'); }
};
I.chaquetilla_luces = (b, c) => {
  const g = gold({ e: 0.3 });
  b.mir(() => {
    b.a('sph', g, 0.2, 0.125, CZ, 0.082, 0.032, 0.09);
    for (let i = 0; i < 9; i++) { const a = -1.6 + i * 0.4; b.a('cyl6', g, 0.21 + cos(a) * 0.07, 0.085, CZ + sin(a) * 0.085, 0.007, 0.06, 0.007); b.a('sph6', g, 0.21 + cos(a) * 0.07, 0.05, CZ + sin(a) * 0.085, 0.011); }
    for (let i = 0; i < 4; i++) { const y = 0.05 - i * 0.075, z = 0.012 - i * 0.004; b.a('ico', g, 0.07, y, z, 0.016); b.a('leaf', g, 0.07, y, z, 0.03, 0.06, 0.008, 0, 0, -PI / 2); b.a('leaf', g, 0.07, y, z, 0.03, 0.04, 0.008, 0, 0, PI / 2); }
    b.a(ribbon('luz', [[0.03, 0.12, -0.012], [0.035, -0.05, 0.012], [0.035, -0.27, 0.0]], 0.014, [0, 0, CZ]), gold({ e: 0.3, ds: 1 }));
  });
  b.a(shapeGeo('star'), g, 0, 0.0, CZ - 0.118, 0.12, 0.12, 0.01);
};
I.mono_lentejuelas = (b, c) => {
  const s1 = mt('#ffffff', { r: 0.2, e: 0.9, flat: 1 }), s2 = mt(sh(c, 0.55), { r: 0.2, e: 0.8, flat: 1 });
  [[0.1, 0.168, 0.1], [0.0, 0.178, 0.112], [-0.1, 0.172, 0.108], [-0.2, 0.158, 0.1], [-0.3, 0.158, 0.1]].forEach(([y, rx, rz], j) => ringPts(y, rx, rz, CZ, 14, 0.62).forEach((p, i) => b.ad('cone4', (i + j) % 2 ? s1 : s2, [p[0], y + ((i * 7 + j * 3) % 5 - 2) * 0.012, p[2]], [p[0], 0, p[2] - CZ], 0.017, 0.006, 0.017)));
  b.mir(() => b.a('leaf', mt(sh(c, 0.45), { r: 0.5, flat: 1 }), 0.035, 0.17, -0.06, 0.07, 0.17, 0.012, 0.25, 0, -1.05));
};
I.traje_astronauta = (b, c) => {
  const m = mt(c, { r: 0.3, m: 0.3 });
  b.a('box', mt('#e8ecf2', { r: 0.5 }), 0, -0.05, 0.022, 0.17, 0.12, 0.04);
  [RB[0], RB[2], RB[3], RB[4]].forEach((k, i) => b.a('cyl', mt(k, { e: 0.8 }), -0.05 + i * 0.034, -0.085, 0.044, 0.01, 0.008, 0.01, PI / 2, 0, 0));
  b.a('box', mt('#5bcefa', { e: 0.7 }), 0, -0.03, 0.043, 0.12, 0.04, 0.004);
  b.a('torF', m, 0, 0.2, CZ, 0.1, 0.105, 0.12, PI / 2, 0, 0);
  b.a(ribbon('astb', ringPts(-0.285, 0.165, 0.118, CZ), 0.05, [0, -0.285, CZ], true), mt(c, { r: 0.3, m: 0.3, ds: 1 }));
  b.mir(() => { b.a(tube('hose', [[0.07, -0.1, 0.03], [0.13, -0.16, 0.0], [0.16, -0.24, CZ + 0.05], [0.15, -0.285, CZ]], 0.012, 5), m); b.a('tor', m, 0.2, 0.06, CZ, 0.062, 0.062, 0.1, 0, PI / 2, 0); });
};
I.corse = (b, c) => {
  const d = mt(sh(c, -0.35), { r: 0.4, ds: 1 }), l = mt('#f4f1ea', { r: 0.6 });
  b.a(ribbon('cor0', ringPts(0.03, 0.176, 0.116, CZ), 0.02, [0, 0.03, CZ], true), d);
  b.a(ribbon('cor1', ringPts(-0.3, 0.158, 0.112, CZ), 0.022, [0, -0.3, CZ], true), d);
  for (let i = 0; i < 5; i++) { const y = -0.01 - i * 0.058, z = lerp(0.012, -0.004, i / 4); for (const s of [1, -1]) b.a('box', l, 0, y, z, 0.07, 0.006, 0.004, 0, 0, s * 0.62); }
  b.mir(() => b.a(ribbon('corb', [[0.03, 0.03, 0.008], [0.03, -0.14, 0.008], [0.03, -0.3, -0.004]], 0.008, [0, -0.1, CZ]), d));
  b.w(0, -0.31, 0.0, 0, 0, 0, 1, () => { b.mir(() => b.a('leaf', l, 0, 0, 0, 0.012, 0.06, 0.004, 0, 0, -2.4)); });
};
I.top_conchas = (b, c) => {
  const m = mt(c, { r: 0.35, flat: 1, e: 0.1 }), m2 = mt(sh(c, 0.35), { r: 0.35, flat: 1, e: 0.1 });
  b.mir(() => b.w(0.07, -0.02, 0.01, -0.1, 0.3, 0, 1, () => { for (let i = 0; i < 5; i++) b.a('leaf', i % 2 ? m2 : m, 0, -0.04, 0, 0.034, 0.09 - Math.abs(i - 2) * 0.008, 0.02, 0, 0, (i - 2) * -0.42); b.a('sph6', mt('#fff4e6', { r: 0.2 }), 0, -0.04, 0.006, 0.012); }));
  for (let i = 0; i < 5; i++) b.a('sph6', mt('#fff4e6', { r: 0.2 }), (i - 2) * 0.016, -0.06 + Math.abs(i - 2) * 0.004, 0.014, 0.007);
};

// ── calzado con adornos ── (origen en el suelo bajo el pie; se monta en footL y footR)
I.patines = (b, c) => {
  const m = mt(c, { r: 0.4 });
  b.mir(() => { for (const z of [0.07, -0.085]) { b.a('cyl', m, 0.062, 0.036, z, 0.036, 0.03, 0.036, 0, 0, PI / 2); b.a('cyl6', silver(), 0.078, 0.036, z, 0.012, 0.006, 0.012, 0, 0, PI / 2); } });
  for (const z of [0.07, -0.085]) b.a('cyl6', silver(), 0, 0.036, z, 0.008, 0.12, 0.008, 0, 0, PI / 2);
  b.a('sph6', mt('#ffd23f'), 0, 0.03, 0.135, 0.024);
};
I.alas_talon = (b, c) => {
  b.mir(() => { for (let i = 0; i < 3; i++) b.a('leaf', mt(i % 2 ? sh(c, -0.12) : c, { r: 0.6, flat: 1, e: 0.1 }), 0.05, 0.1, -0.09, 0.008, 0.15 - i * 0.03, 0.045, -(0.7 + i * 0.4), 0, 0); });
};

// Los collares que descansan sobre el pecho se anclan en `chest` para asentar bien en cualquier complexión.
for (const k of ['boa', 'perlas', 'panuelo', 'cadena', 'corbata', 'collar_flores', 'bufanda', 'medalla']) { const f = I[k]; I[k] = (b, c) => b.w(0, 0.195, CZ, 0, 0, 0, 1, () => f(b, c)); }
I.camiseta_orgullo = (b) => RB.forEach((k, i) => b.a(ribbon('rbt' + i, ringPts(0.035 - i * 0.017, 0.176 - i * 0.001, 0.116, CZ), 0.017, [0, 0.035 - i * 0.017, CZ], true, 0.003), mt(k, { r: 0.8, ds: 1 })));

// ───────────────────────── catálogo ─────────────────────────
const HAIRC = ['#1b1512', '#4a2f1e', '#8a5a2b', '#dcb565', '#b5432a', '#ecebe6'];
const WIGC = ['#ff5fa8', '#7b4bd6', '#2a9df4', '#ffd23f', '#ecebe6', '#e63946', '#3bb273', '#1b1512'];
const VIVO = ['#e63946', '#ff8c42', '#ffd23f', '#3bb273', '#2a9df4', '#7b4bd6', '#ff5fa8', '#f4f1ea', '#1d1d24'];
const SOBRIO = ['#2b3a55', '#1d1d24', '#6b4a32', '#8a8f98', '#f4f1ea', '#5a2f3c', '#3d6fa5'];
const CUERO = ['#17171c', '#5a2f1c', '#7a1420', '#1c2a4a'];
const METAL = [GOLD, SILVER, '#e8a07a'];
const FIESTA = ['#ff3d9a', '#7b4bd6', '#19c3d6', '#ffd23f', '#e63946', '#f4f1ea'];
const R1 = ['#ffffff'];
const wig = { cubrePelo: true }, par = { par: true };
// [id, slot, ancla, estilo, precio, tienda, colores, estilo base de personajes.js, extras]
const ROWS = [
  // pelo
  ['peluca_bob', 'pelo', 'head', 'drag', 420, 'drag', WIGC, 0, wig], ['peluca_afro', 'pelo', 'head', 'retro', 460, 'peluqueria', HAIRC.concat(['#ff5fa8', '#7b4bd6']), 0, wig],
  ['peluca_melena', 'pelo', 'head', 'clasico', 480, 'peluqueria', HAIRC.concat(['#7fe3c0', '#ff5fa8']), 0, wig], ['peluca_cardado', 'pelo', 'head', 'drag', 1400, 'drag', WIGC, 0, wig],
  ['peluca_coletas', 'pelo', 'head', 'fiesta', 400, 'drag', WIGC, 0, wig], ['peluca_cresta', 'pelo', 'head', 'urbano', 340, 'peluqueria', ['#3bf27c', '#ff3d9a', '#2a9df4', '#ffd23f', '#e63946'], 0, wig],
  ['peluca_tupe', 'pelo', 'head', 'retro', 380, 'peluqueria', HAIRC, 0, wig], ['peluca_arcoiris', 'pelo', 'head', 'orgullo', 900, 'bazar', R1, 0, wig],
  ['peluca_monos', 'pelo', 'head', 'fantasia', 440, 'drag', WIGC, 0, wig],
  ['pelo_rapado', 'pelo', 'head', 'deporte', 60, 'peluqueria', HAIRC, 'buzz'], ['pelo_corto', 'pelo', 'head', 'clasico', 80, 'peluqueria', HAIRC, 'short'],
  ['pelo_undercut', 'pelo', 'head', 'urbano', 160, 'peluqueria', HAIRC.concat(['#7fe3c0']), 'undercut'], ['pelo_rizado', 'pelo', 'head', 'retro', 180, 'peluqueria', HAIRC, 'curly'],
  ['pelo_mono', 'pelo', 'head', 'clasico', 140, 'peluqueria', HAIRC, 'bun'], ['pelo_coleta', 'pelo', 'head', 'deporte', 120, 'peluqueria', HAIRC, 'ponytail'],
  ['pelo_largo', 'pelo', 'head', 'clasico', 170, 'peluqueria', HAIRC.concat(['#ff5fa8']), 'long'],
  // sombrero
  ['fedora', 'sombrero', 'head', 'clasico', 320, 'boutique', SOBRIO], ['pamela', 'sombrero', 'head', 'clasico', 380, 'boutique', ['#f4e9d4', '#ff5fa8', '#1d1d24', '#e63946', '#8ec5e8']],
  ['gorra', 'sombrero', 'head', 'urbano', 130, 'urbana', VIVO], ['gorra_cuero', 'sombrero', 'head', 'cuero', 360, 'cuero', CUERO],
  ['boina', 'sombrero', 'head', 'retro', 160, 'vintage', ['#b01430', '#1d1d24', '#3d6fa5', '#3bb273', '#ffd23f']], ['corona', 'sombrero', 'head', 'drag', 2400, 'drag', METAL],
  ['tocado_plumas', 'sombrero', 'head', 'fantasia', 3200, 'drag', ['#ff3d9a', '#19c3d6', '#e63946', '#7b4bd6', '#3bb273']], ['diadema_flores', 'sombrero', 'head', 'orgullo', 190, 'bazar', R1],
  ['casco_disco', 'sombrero', 'head', 'fiesta', 1700, 'vintage', ['#ff3d9a', '#19c3d6', '#ffd23f', '#7b4bd6']], ['orejas_gato', 'sombrero', 'head', 'fiesta', 140, 'bazar', ['#1d1d24', '#ff5fa8', '#f4f1ea', '#ff8c42', '#7b4bd6']],
  ['chistera', 'sombrero', 'head', 'retro', 520, 'vintage', ['#1d1d24', '#7b4bd6', '#f4f1ea', '#b01430']], ['gorro_lana', 'sombrero', 'head', 'urbano', 100, 'urbana', VIVO],
  ['sombrero_vaquero', 'sombrero', 'head', 'fiesta', 420, 'vintage', ['#c98a4b', '#ff5fa8', '#1d1d24', '#f4f1ea']], ['casco_astronauta', 'sombrero', 'head', 'fantasia', 2100, 'bazar', ['#ff3d9a', '#19c3d6', '#ffd23f', '#d8dde6']],
  ['montera', 'sombrero', 'head', 'fantasia', 640, 'vintage', ['#1d1d24', '#7b4bd6', '#b01430']], ['cuerno_unicornio', 'sombrero', 'head', 'orgullo', 260, 'bazar', METAL],
  ['cinta_deporte', 'sombrero', 'head', 'deporte', 50, 'urbana', VIVO],
  // gafas
  ['gafas_aviador', 'gafas', 'face', 'clasico', 240, 'boutique', ['#1f2a1f', '#3a2a14', '#1d1d24', '#27407a']], ['gafas_corazon', 'gafas', 'face', 'fiesta', 160, 'bazar', ['#e63946', '#ff5fa8', '#7b4bd6', '#ffd23f']],
  ['gafas_redondas', 'gafas', 'face', 'retro', 180, 'vintage', ['#ff8c42', '#7b4bd6', '#3bb273', '#2a9df4', '#ff5fa8']], ['gafas_visera', 'gafas', 'face', 'fiesta', 300, 'urbana', ['#19c3d6', '#ff3d9a', '#ffd23f', '#7b4bd6']],
  ['gafas_ojo_gato', 'gafas', 'face', 'retro', 230, 'vintage', ['#e63946', '#1d1d24', '#f4f1ea', '#19c3d6', '#ff5fa8']], ['gafas_estrella', 'gafas', 'face', 'orgullo', 170, 'bazar', ['#ffd23f', '#ff5fa8', '#2a9df4', '#3bb273']],
  ['antifaz', 'gafas', 'face', 'fantasia', 220, 'drag', ['#7b4bd6', '#1d1d24', '#e63946', '#19c3d6', '#ffcf4a']], ['gafas_deporte', 'gafas', 'face', 'deporte', 140, 'urbana', ['#ff8c42', '#2a9df4', '#3bb273', '#e63946']],
  // cuello
  ['boa', 'cuello', 'chest', 'drag', 520, 'drag', FIESTA], ['pajarita', 'cuello', 'neck', 'clasico', 110, 'boutique', VIVO], ['perlas', 'cuello', 'chest', 'clasico', 780, 'boutique', ['#fff4e6', '#ffd9e8', '#2b2b33']],
  ['panuelo', 'cuello', 'chest', 'retro', 120, 'vintage', VIVO], ['cadena', 'cuello', 'chest', 'urbano', 280, 'urbana', METAL], ['corbata', 'cuello', 'chest', 'clasico', 150, 'boutique', VIVO],
  ['collar_pinchos', 'cuello', 'neck', 'cuero', 200, 'cuero', CUERO], ['collar_flores', 'cuello', 'chest', 'orgullo', 110, 'bazar', R1], ['bufanda', 'cuello', 'chest', 'urbano', 100, 'urbana', VIVO],
  ['medalla', 'cuello', 'chest', 'deporte', 180, 'urbana', ['#e63946', '#2a9df4', '#3bb273', '#7b4bd6']], ['gorguera', 'cuello', 'neck', 'fantasia', 620, 'drag', ['#f4f1ea', '#ff5fa8', '#1d1d24', '#ffd23f']],
  // espalda
  ['capa', 'espalda', 'back', 'fantasia', 850, 'drag', ['#b01430', '#7b4bd6', '#ff5fa8', '#1d1d24', '#2a9df4', '#ffd23f']], ['alas_angel', 'espalda', 'back', 'fantasia', 2300, 'bazar', ['#ffffff', '#ffd9e8', '#2b2b33', '#bfe3ff']],
  ['alas_mariposa', 'espalda', 'back', 'orgullo', 2900, 'bazar', ['#ffffff', '#ffc4e1', '#c4f1ff']], ['mochila', 'espalda', 'back', 'urbano', 260, 'urbana', VIVO],
  ...Object.keys(BANDERAS).map(k => ['bandera_' + k, 'espalda', 'back', 'orgullo', 320, 'bazar', BANDERAS[k].f.map(f => f[0])]),
  ['mochila_propulsora', 'espalda', 'back', 'fantasia', 1800, 'bazar', ['#ff3d9a', '#19c3d6', '#ffd23f']], ['espaldar_plumas', 'espalda', 'back', 'fantasia', 3600, 'drag', ['#ff3d9a', '#19c3d6', '#e63946', '#7b4bd6', '#3bb273']],
  ['guitarra', 'espalda', 'back', 'retro', 600, 'vintage', ['#c98a4b', '#e63946', '#1d1d24', '#19c3d6']], ['monopatin', 'espalda', 'back', 'urbano', 380, 'urbana', VIVO],
  // mano
  ['abanico', 'mano', 'handR', 'orgullo', 130, 'bazar', ['#3a2a20', '#f4f1ea', '#ffcf4a']], ['bolso', 'mano', 'handL', 'clasico', 650, 'boutique', ['#b01430', '#1d1d24', '#c98a4b', '#ff5fa8', '#f4f1ea', '#3bb273']],
  ['paraguas_arcoiris', 'mano', 'handR', 'orgullo', 300, 'bazar', ['#6b4a32', '#1d1d24', '#ff5fa8']], ['microfono', 'mano', 'handR', 'fiesta', 240, 'drag', FIESTA],
  ['ramo', 'mano', 'handL', 'clasico', 120, 'boutique', ['#ff5fa8', '#e63946', '#ffd23f', '#7b4bd6', '#f4f1ea']], ['baston', 'mano', 'handR', 'retro', 280, 'vintage', ['#1d1d24', '#6b4a32', '#f4f1ea', '#7b4bd6']],
  ['maletin', 'mano', 'handL', 'clasico', 360, 'boutique', ['#6b4a32', '#1d1d24', '#b01430', '#2b3a55']], ['pompon', 'mano', 'handR', 'deporte', 150, 'urbana', VIVO, 0, par],
  ['varita', 'mano', 'handR', 'fantasia', 420, 'bazar', ['#ffd23f', '#ff5fa8', '#19c3d6', '#ffffff']], ['banderin', 'mano', 'handR', 'orgullo', 80, 'bazar', R1],
  ['radiocasete', 'mano', 'handL', 'retro', 480, 'vintage', ['#e63946', '#8a8f98', '#19c3d6', '#ffd23f', '#ff5fa8']], ['megafono', 'mano', 'handR', 'orgullo', 250, 'bazar', ['#e63946', '#7b4bd6', '#2a9df4', '#ff5fa8']],
  // extra
  ['cola_sirena', 'extra', 'hips', 'fantasia', 2700, 'drag', ['#19c3d6', '#3bb273', '#ff5fa8', '#7b4bd6']], ['hombreras', 'extra', 'neck', 'drag', 1250, 'drag', ['#7b4bd6', '#ff3d9a', '#ffcf4a', '#d8dde6', '#1d1d24', '#e63946']],
  ['tutu', 'extra', 'hips', 'fiesta', 460, 'drag', ['#ff5fa8', '#f4f1ea', '#7b4bd6', '#19c3d6', '#ffd23f', '#1d1d24']], ['tirantes', 'extra', 'chest', 'retro', 110, 'vintage', VIVO],
  ['arnes', 'extra', 'chest', 'cuero', 600, 'cuero', CUERO], ['banda_reina', 'extra', 'chest', 'drag', 380, 'drag', ['#f4f1ea', '#ff5fa8', '#7b4bd6', '#e63946', '#2a9df4']],
  ['cinturon_tachuelas', 'extra', 'hips', 'cuero', 220, 'cuero', CUERO], ['rinonera', 'extra', 'hips', 'urbano', 170, 'urbana', VIVO],
  ['cola_gato', 'extra', 'hips', 'fiesta', 130, 'bazar', ['#1d1d24', '#ff5fa8', '#f4f1ea', '#ff8c42', '#7b4bd6']], ['flotador_unicornio', 'extra', 'hips', 'fiesta', 550, 'bazar', ['#ff9ec4', '#bfe3ff', '#ffe98a', '#c9b3ff']],
  ['cinturon_campeon', 'extra', 'hips', 'deporte', 850, 'urbana', ['#1d1d24', '#e63946', '#2a9df4', '#7b4bd6']], ['cola_flamenca', 'extra', 'hips', 'fiesta', 1200, 'vintage', ['#e63946', '#1d1d24', '#ff5fa8', '#f4f1ea', '#7b4bd6', '#3bb273']],
  // top (prenda base de personajes.js + adornos opcionales)
  ['camiseta', 'top', 'chest', 'urbano', 70, 'urbana', VIVO, 'tee'], ['camiseta_tirantes', 'top', 'chest', 'deporte', 60, 'urbana', VIVO, 'tank'],
  ['camisa', 'top', 'chest', 'clasico', 200, 'boutique', ['#f4f1ea', '#8ec5e8', '#ffd9e8', '#ff8c42', '#1d1d24', '#7b4bd6']], ['camisa_cuadros', 'top', 'chest', 'retro', 160, 'vintage', ['#e63946', '#3bb273', '#2a9df4', '#ffd23f', '#7b4bd6']],
  ['malla', 'top', 'chest', 'fiesta', 180, 'cuero', ['#131316', '#ff3d9a', '#19c3d6', '#f4f1ea']], ['sudadera', 'top', 'chest', 'urbano', 240, 'urbana', VIVO],
  ['jersey', 'top', 'chest', 'clasico', 220, 'boutique', ['#f4e9d4', '#b01430', '#2b3a55', '#3bb273', '#ffd23f', '#ff5fa8']], ['chupa_cuero', 'top', 'chest', 'cuero', 1150, 'cuero', CUERO],
  ['bomber', 'top', 'chest', 'urbano', 440, 'urbana', ['#3a5a40', '#1d1d24', '#ff8c42', '#7b4bd6', '#ff5fa8', '#2a9df4']], ['chandal_top', 'top', 'chest', 'deporte', 280, 'urbana', VIVO],
  ['rebeca', 'top', 'chest', 'retro', 260, 'vintage', ['#ffd23f', '#ff8c42', '#3bb273', '#b01430', '#f4e9d4', '#7b4bd6']], ['abrigo', 'top', 'chest', 'clasico', 850, 'boutique', ['#c98a4b', '#2b3a55', '#1d1d24', '#b01430', '#2a9df4', '#ff5fa8']],
  ['peto', 'top', 'chest', 'urbano', 320, 'urbana', ['#3d6fa5', '#ffd23f', '#ff5fa8', '#3bb273', '#1d1d24']], ['vestido_lentejuelas', 'top', 'chest', 'fiesta', 1450, 'drag', FIESTA],
  ['vestido_lunares', 'top', 'chest', 'retro', 900, 'vintage', ['#e63946', '#1d1d24', '#2a9df4', '#ff5fa8', '#ffd23f']], ['chaleco_cuero', 'top', 'chest', 'cuero', 400, 'cuero', CUERO, 'tank'],
  ['americana', 'top', 'chest', 'clasico', 1050, 'boutique', SOBRIO.concat(['#ff5fa8', '#7b4bd6']), 'cardigan'], ['vestido_camisero', 'top', 'chest', 'clasico', 620, 'boutique', ['#8ec5e8', '#f4f1ea', '#ffd9e8', '#3bb273', '#ffd23f', '#b01430']],
  ['kimono', 'top', 'chest', 'fantasia', 1500, 'vintage', ['#e63946', '#7b4bd6', '#19c3d6', '#1d1d24', '#ff5fa8', '#f4f1ea']], ['chaquetilla_luces', 'top', 'chest', 'fantasia', 2500, 'drag', ['#d6246e', '#19c3d6', '#7b4bd6', '#f4f1ea', '#1d1d24', '#3bb273']],
  ['mono_lentejuelas', 'top', 'chest', 'fiesta', 1800, 'drag', FIESTA], ['traje_astronauta', 'top', 'chest', 'fantasia', 1900, 'bazar', ['#ff3d9a', '#19c3d6', '#ffd23f', '#d8dde6']],
  ['corse', 'top', 'chest', 'drag', 650, 'drag', ['#7b4bd6', '#e63946', '#1d1d24', '#ff5fa8', '#19c3d6']], ['top_conchas', 'top', 'chest', 'fantasia', 450, 'drag', ['#ffb7d5', '#c9b3ff', '#fff4e6', '#7fe3c0']],
  ['camiseta_orgullo', 'top', 'chest', 'orgullo', 140, 'bazar', ['#f4f1ea', '#1d1d24', '#ffd9e8', '#bfe3ff']],
  // bottom
  ['vaqueros', 'bottom', 'hips', 'urbano', 180, 'urbana', ['#3d6fa5', '#2f4f7a', '#23232b', '#8ec5e8', '#f4f1ea']], ['pantalon_traje', 'bottom', 'hips', 'clasico', 300, 'boutique', SOBRIO.concat(['#ff5fa8', '#7b4bd6'])],
  ['pantalon_campana', 'bottom', 'hips', 'retro', 350, 'vintage', VIVO], ['pantalon_chandal', 'bottom', 'hips', 'deporte', 200, 'urbana', VIVO],
  ['pantalon_corto', 'bottom', 'hips', 'deporte', 100, 'urbana', VIVO], ['falda', 'bottom', 'hips', 'clasico', 240, 'boutique', VIVO],
  ['minifalda', 'bottom', 'hips', 'fiesta', 220, 'drag', FIESTA.concat(['#1d1d24'])], ['falda_midi', 'bottom', 'hips', 'clasico', 320, 'boutique', ['#8ec5e8', '#f4f1ea', '#ffd9e8', '#3bb273', '#ffd23f', '#b01430', '#1d1d24']],
  ['pantalon_cuero', 'bottom', 'hips', 'cuero', 750, 'cuero', CUERO], ['mallas_orgullo', 'bottom', 'hips', 'orgullo', 260, 'bazar', ['#7b4bd6', '#ff5fa8', '#2a9df4', '#3bb273', '#ff8c42', '#19c3d6']],
  ['taleguilla', 'bottom', 'hips', 'fantasia', 850, 'drag', ['#d6246e', '#19c3d6', '#7b4bd6', '#f4f1ea', '#1d1d24', '#3bb273']], ['pantalon_astronauta', 'bottom', 'hips', 'fantasia', 650, 'bazar', ['#f4f1ea', '#d8dde6', '#ff9ec4', '#bfe3ff']],
  // zapatos
  ['zapatillas', 'zapatos', 'footL', 'urbano', 130, 'zapateria', ['#f4f1ea', '#e63946', '#1d1d24', '#2a9df4', '#ffd23f', '#3bb273']], ['zapatos_vestir', 'zapatos', 'footL', 'clasico', 280, 'zapateria', ['#3a2416', '#17171c', '#5a2f3c', '#f4f1ea']],
  ['botas', 'zapatos', 'footL', 'urbano', 420, 'zapateria', ['#17171c', '#5a2f1c', '#b01430', '#f4f1ea']], ['botines', 'zapatos', 'footL', 'clasico', 360, 'zapateria', ['#3a2233', '#17171c', '#c98a4b', '#b01430']],
  ['botas_plataforma', 'zapatos', 'footL', 'drag', 560, 'zapateria', ['#17171c', '#ff3d9a', '#7b4bd6', '#f4f1ea', '#e63946']], ['plataformas', 'zapatos', 'footL', 'drag', 1100, 'zapateria', FIESTA],
  ['tacones', 'zapatos', 'footL', 'fiesta', 650, 'zapateria', ['#c81e3a', '#17171c', '#ffcf4a', '#ff5fa8', '#f4f1ea', '#19c3d6']], ['mocasines', 'zapatos', 'footL', 'retro', 260, 'zapateria', ['#6b4a32', '#b01430', '#17171c', '#f4e9d4']],
  ['botas_militares', 'zapatos', 'footL', 'cuero', 480, 'zapateria', CUERO], ['deportivas_pro', 'zapatos', 'footL', 'deporte', 330, 'zapateria', ['#3bf27c', '#ff8c42', '#2a9df4', '#ff3d9a', '#f4f1ea']],
  ['botas_lunares', 'zapatos', 'footL', 'fantasia', 750, 'zapateria', ['#f4f1ea', '#d8dde6', '#ff9ec4', '#bfe3ff']], ['zapatillas_orgullo', 'zapatos', 'footL', 'orgullo', 380, 'zapateria', ['#7b4bd6', '#ff5fa8', '#ffd23f', '#2a9df4', '#e63946']],
  ['patines', 'zapatos', 'footL', 'retro', 600, 'zapateria', ['#ff5fa8', '#19c3d6', '#ffd23f', '#e63946'], 'boots', par], ['alas_talon', 'zapatos', 'footL', 'fantasia', 1000, 'zapateria', ['#ffcf4a', '#f4f1ea', '#d8dde6'], 'ankle', par],
];
// estilo base de personajes.js para las prendas sin columna propia
const BASE = {
  malla: 'mesh', camisa: 'shirt', camisa_cuadros: 'plaid', sudadera: 'hoodie', jersey: 'sweater', chupa_cuero: 'leather', bomber: 'bomber', chandal_top: 'track', rebeca: 'cardigan', abrigo: 'longcoat', peto: 'overalls',
  vestido_lentejuelas: 'dress', vestido_lunares: 'polka', vestido_camisero: 'shirt', kimono: 'longcoat', chaquetilla_luces: 'bomber', mono_lentejuelas: 'track', traje_astronauta: 'bomber', corse: 'tank', top_conchas: 'tank', camiseta_orgullo: 'tee',
  vaqueros: 'jeans', pantalon_traje: 'trousers', pantalon_campana: 'wide', pantalon_chandal: 'track', pantalon_corto: 'shorts', falda: 'skirt', minifalda: 'mini', falda_midi: 'midi', pantalon_cuero: 'jeans', mallas_orgullo: 'track', taleguilla: 'trousers', pantalon_astronauta: 'wide',
  zapatillas: 'sneakers', zapatos_vestir: 'shoes', botas: 'boots', botines: 'ankle', botas_plataforma: 'chunky', plataformas: 'platforms', tacones: 'heels', mocasines: 'shoes', botas_militares: 'chunky', deportivas_pro: 'sneakers', botas_lunares: 'chunky', zapatillas_orgullo: 'sneakers',
};
// Artículo: `base` = prenda de personajes.js que sustituye (su color por defecto es colores[0]; úsese el color elegido);
// `par` = se monta también en el ancla simétrica (footR / handL); `cubrePelo` = conviene poner el pelo base en 'buzz'.
export const CATALOG = ROWS.map(([id, slot, anchor, estilo, precio, tienda, colores, base, x]) => {
  const it = { id, slot, anchor, estilo, precio, tienda, colores: colores.slice() }, st = base || BASE[id];
  if (st) it.base = { style: st, color: colores[0] };
  return Object.assign(it, x || {});
});
const BY_ID = Object.fromEntries(CATALOG.map(it => [it.id, it]));
export const getItem = (id) => BY_ID[id] || null;

// Group listo para anchor.add(group); null si el artículo solo cambia la prenda base.
export function buildItem(THREE, id, color) {
  use(THREE);
  const it = BY_ID[id], fn = I[id];
  if (!it || !fn) return null;
  const c = color || it.colores[0], key = id + '|' + c;
  let list = BUILT.get(key);
  if (!list) { const b = new Bld(); fn(b, c, it); list = b.out(); BUILT.set(key, list); }
  const g = toGroup(list); g.name = 'item:' + id; g.userData.item = id;
  return g;
}

// 16 conjuntos, del más clásico al más estrafalario. `colores` fija el color de algunos artículos (el resto usa colores[0]).
export const OUTFITS = [
  { id: 'traje', items: ['pelo_corto', 'americana', 'pantalon_traje', 'zapatos_vestir', 'corbata', 'maletin', 'gafas_aviador'], colores: { americana: '#2b3a55', pantalon_traje: '#2b3a55', corbata: '#e63946' } },
  { id: 'camisero', items: ['pelo_mono', 'pamela', 'vestido_camisero', 'falda_midi', 'botines', 'perlas', 'bolso'], colores: { vestido_camisero: '#8ec5e8', falda_midi: '#8ec5e8', botines: '#c98a4b', bolso: '#c98a4b' } },
  { id: 'deportista', items: ['pelo_coleta', 'cinta_deporte', 'gafas_deporte', 'chandal_top', 'pantalon_chandal', 'deportivas_pro', 'medalla', 'pompon'], colores: { chandal_top: '#2a9df4', pantalon_chandal: '#2a9df4', cinta_deporte: '#ffd23f', pompon: '#ffd23f' } },
  { id: 'skater', items: ['pelo_undercut', 'gorra', 'sudadera', 'vaqueros', 'zapatillas', 'cadena', 'monopatin', 'rinonera'], colores: { sudadera: '#3bb273', gorra: '#e63946', monopatin: '#ff8c42', zapatillas: '#e63946', rinonera: '#ffd23f' } },
  { id: 'pinup', items: ['peluca_bob', 'gafas_ojo_gato', 'panuelo', 'vestido_lunares', 'tacones', 'bolso'], colores: { peluca_bob: '#1b1512', vestido_lunares: '#e63946', panuelo: '#e63946', bolso: '#f4f1ea' } },
  { id: 'disco70', items: ['peluca_afro', 'gafas_redondas', 'camisa', 'tirantes', 'pantalon_campana', 'patines', 'radiocasete'], colores: { peluca_afro: '#4a2f1e', camisa: '#ff8c42', pantalon_campana: '#7b4bd6', tirantes: '#ffd23f', patines: '#19c3d6' } },
  { id: 'cuero', items: ['pelo_rapado', 'gorra_cuero', 'gafas_aviador', 'collar_pinchos', 'chaleco_cuero', 'arnes', 'pantalon_cuero', 'cinturon_tachuelas', 'botas_militares'], colores: { gafas_aviador: '#1d1d24' } },
  { id: 'orgullo', items: ['peluca_arcoiris', 'diadema_flores', 'gafas_estrella', 'collar_flores', 'camiseta_orgullo', 'bandera_arcoiris', 'pantalon_corto', 'zapatillas_orgullo', 'abanico'], colores: { pantalon_corto: '#2a9df4' } },
  { id: 'kimono', items: ['peluca_monos', 'kimono', 'pantalon_campana', 'mocasines', 'abanico', 'bolso'], colores: { peluca_monos: '#1b1512', pantalon_campana: '#1d1d24', mocasines: '#17171c', abanico: '#ffcf4a', bolso: '#b01430' } },
  { id: 'lentejuelas', items: ['peluca_bob', 'gafas_visera', 'mono_lentejuelas', 'pantalon_campana', 'plataformas', 'microfono'], colores: { peluca_bob: '#ecebe6', mono_lentejuelas: '#19c3d6', pantalon_campana: '#19c3d6', plataformas: '#f4f1ea', gafas_visera: '#ff3d9a' } },
  { id: 'luces', items: ['pelo_coleta', 'montera', 'chaquetilla_luces', 'corbata', 'taleguilla', 'capa', 'zapatos_vestir', 'ramo'], colores: { capa: '#ff5fa8', corbata: '#ffd23f', zapatos_vestir: '#17171c', pelo_coleta: '#1b1512' } },
  { id: 'mariposa', items: ['peluca_coletas', 'gafas_corazon', 'alas_mariposa', 'corse', 'tutu', 'minifalda', 'botines', 'varita'], colores: { peluca_coletas: '#7b4bd6', minifalda: '#7b4bd6', botines: '#b01430' } },
  { id: 'sirena', items: ['peluca_melena', 'corona', 'perlas', 'top_conchas', 'cola_sirena', 'mallas_orgullo', 'tacones', 'varita'], colores: { peluca_melena: '#7fe3c0', corona: SILVER, varita: '#19c3d6', mallas_orgullo: '#19c3d6', tacones: '#19c3d6' } },
  { id: 'astronauta', items: ['casco_disco', 'gafas_visera', 'traje_astronauta', 'pantalon_astronauta', 'botas_lunares', 'mochila_propulsora'], colores: { traje_astronauta: '#ff3d9a', casco_disco: '#ff3d9a' } },
  { id: 'diva', items: ['peluca_cardado', 'gafas_ojo_gato', 'boa', 'hombreras', 'vestido_lentejuelas', 'banda_reina', 'plataformas', 'microfono'], colores: { peluca_cardado: '#ffd23f', vestido_lentejuelas: '#7b4bd6', boa: '#ff3d9a', gafas_ojo_gato: '#f4f1ea' } },
  { id: 'carnaval', items: ['tocado_plumas', 'antifaz', 'gorguera', 'espaldar_plumas', 'corse', 'cola_flamenca', 'minifalda', 'tacones', 'pompon'], colores: { corse: '#e63946', minifalda: '#ffd23f', gorguera: '#ffd23f', cola_flamenca: '#ff5fa8', tacones: '#ffcf4a', antifaz: '#19c3d6', pompon: '#19c3d6' } },
];

// Desglosa un conjunto: cfg = prendas base para buildCharacter ({hair, top, bottom, shoes}) y piezas = accesorios [{id, anchor, color, par}].
export function resolveOutfit(id) {
  const o = OUTFITS.find(x => x.id === id); if (!o) return null;
  const cfg = {}, piezas = [], KEY = { pelo: 'hair', top: 'top', bottom: 'bottom', zapatos: 'shoes' };
  for (const iid of o.items) {
    const it = BY_ID[iid], color = (o.colores && o.colores[iid]) || it.colores[0];
    if (it.base) cfg[KEY[it.slot]] = { style: it.base.style, color };
    if (it.cubrePelo) cfg.hair = { style: 'buzz', color: '#1b1512' };
    if (I[iid]) piezas.push({ id: iid, anchor: it.anchor, color, par: !!it.par });
  }
  return { cfg, piezas };
}
const OTRO = { footL: 'footR', footR: 'footL', handL: 'handR', handR: 'handL' };
// Monta un artículo en un juego de anclas (y en el ancla simétrica si es `par`). Devuelve los Group añadidos.
export function attachItem(THREE, anchors, id, color) {
  const it = BY_ID[id], out = [];
  if (!it) return out;
  for (const an of it.par ? [it.anchor, OTRO[it.anchor]] : [it.anchor]) { const g = buildItem(THREE, id, color); if (g && anchors[an]) { anchors[an].add(g); out.push(g); } }
  return out;
}

// ───────────────────────── maniquí de cápsulas (escaparates y pruebas) ─────────────────────────
// o: { skin, top, bottom, shoes, skirt: altura del bajo (m) o 0, sleeves: 'long'|'short'|'none', legs: 'long'|'short'|'none' }
export function buildMannequin(THREE, o = {}) {
  use(THREE);
  const skin = o.skin || '#d9c7b4', key = 'man|' + JSON.stringify(o);
  let list = BUILT.get(key);
  if (!list) {
    const b = new Bld(), sk = mt(skin, { r: 0.6 }), tp = o.top ? mt(o.top, { r: 0.75 }) : sk, bt = o.bottom ? mt(o.bottom, { r: 0.75 }) : sk, shc = mt(o.shoes || skin, { r: 0.5 });
    const sl = o.sleeves || (o.top ? 'long' : 'none'), lg = o.legs || (o.bottom && !o.skirt ? 'long' : 'none');
    b.a('sph', sk, 0, 1.68, 0, 0.079, 0.119, 0.1); b.a('cyl', sk, 0, 1.56, 0, 0.048, 0.12, 0.048);
    b.a(lathe('mt', [[0.05, 1.53], [0.12, 1.5], [0.166, 1.44], [0.171, 1.335], [0.146, 1.1], [0.16, 1.0], [0.162, 0.96]], 14), tp, 0, 0, 0, 1, 1, 0.62);
    b.a(lathe('mp', [[0.163, 1.0], [0.168, 0.93], [0.13, 0.85], [0, 0.83]], 14), bt, 0, 0, 0, 1, 1, 0.62);
    if (o.skirt) b.a(geo('msk' + o.skirt, () => new T.CylinderGeometry(0.168, 0.168 + (1.0 - o.skirt) * 0.3, 1.0 - o.skirt, 14, 1, true).translate(0, (1.0 + o.skirt) / 2, 0)), mt(o.bottom || o.top || skin, { r: 0.75, ds: 1 }), 0, 0, 0, 1, 1, 0.72);
    b.mir(() => {
      b.a('sph', sl === 'none' ? sk : tp, 0.192, 1.44, 0, 0.062);
      b.a('cyl', sl === 'long' ? tp : sk, 0.224, 1.15, 0, 0.042, 0.58, 0.042, 0, 0, 0.086);
      if (sl === 'short') b.a('cyl', tp, 0.207, 1.35, 0, 0.05, 0.2, 0.05, 0, 0, 0.086);
      b.a('sph', sk, 0.25, 0.83, 0, 0.03, 0.055, 0.036);
      b.a(frus(0.08, 0.05), lg === 'long' ? bt : sk, 0.085, 0.5, 0, 1, 0.84, 1);
      if (lg === 'short') b.a(frus(0.086, 0.075), bt, 0.085, 0.76, 0, 1, 0.34, 1);
      b.a('sph', shc, 0.085, 0.045, 0.05, 0.05, 0.045, 0.125);
    });
    list = b.out(); BUILT.set(key, list);
  }
  const group = toGroup(list), A = (x, y, z) => { const n = new T.Object3D(); n.position.set(x, y, z); group.add(n); return n; };
  const anchors = { head: A(0, 1.68, 0), face: A(0, 1.68, 0.108), neck: A(0, 1.53, 0), back: A(0, 1.335, -0.106), chest: A(0, 1.335, 0.108), handL: A(0.25, 0.81, 0), handR: A(-0.25, 0.81, 0), hips: A(0, 0.95, 0), footL: A(0.085, 0, 0.05), footR: A(-0.085, 0, 0.05) };
  return { group, anchors };
}

// ───────────────────────── comercios ─────────────────────────
// colores: [fachada, moldura, acento/puerta, toldo A, toldo B, neón]
export const SHOPS = [
  { id: 'boutique', tipo: 'boutique_clasica', colores: ['#efe6d4', '#f8f3e8', '#1f4d3a', '#1f4d3a', '#f8f3e8', '#ffd98a'] },
  { id: 'drag', tipo: 'drag_pelucas', colores: ['#c2318f', '#ffd23f', '#5b2a9d', '#ff5fa8', '#7b4bd6', '#ff7ad1'] },
  { id: 'cuero', tipo: 'cuero', colores: ['#2a2a31', '#15151a', '#1c3f8f', '#15151a', '#2a55c4', '#ff3344'] },
  { id: 'urbana', tipo: 'urbana_skate', colores: ['#8d939c', '#30343b', '#ff8c42', '#30343b', '#b6ff3b', '#b6ff3b'] },
  { id: 'vintage', tipo: 'vintage', colores: ['#1f8a86', '#f4e3b5', '#e2772e', '#f0b23c', '#f4e3b5', '#ffb347'] },
  { id: 'zapateria', tipo: 'zapateria', colores: ['#f6f2ee', '#d81e3f', '#d81e3f', '#d81e3f', '#ffffff', '#ff5a7a'] },
  { id: 'peluqueria', tipo: 'peluqueria_barberia', colores: ['#f1f5f8', '#1e3f73', '#c8243a', '#1e3f73', '#ffffff', '#7fd8ff'] },
  { id: 'bazar', tipo: 'bazar_orgullo', colores: ['#fbfaf6', '#7b4bd6', '#ff5fa8', '#ffffff', '#ffffff', '#ff5fa8'] },
];
// escaparates: [conjunto para el maniquí {top, bottom, shoes, skirt, sleeves, legs}, artículos [id, color?]...]
const VITRINA = {
  boutique: [[{ top: '#2b3a55', bottom: '#2b3a55', shoes: '#3a2416' }, ['americana', '#2b3a55'], ['corbata'], ['fedora'], ['maletin']], [{ top: '#8ec5e8', bottom: '#8ec5e8', skirt: 0.36, shoes: '#c98a4b' }, ['vestido_camisero'], ['pamela'], ['perlas'], ['bolso']], [{ top: '#c98a4b', bottom: '#f4f1ea', shoes: '#17171c' }, ['pajarita', '#1f4d3a'], ['gafas_aviador'], ['ramo']]],
  drag: [[{ top: '#7b4bd6', bottom: '#7b4bd6', skirt: 0.6, sleeves: 'none', shoes: '#ff3d9a' }, ['peluca_cardado', '#ffd23f'], ['boa'], ['hombreras'], ['banda_reina']], [{ top: '#e63946', bottom: '#ffd23f', skirt: 0.66, sleeves: 'none', shoes: '#ffcf4a' }, ['tocado_plumas'], ['antifaz'], ['corse', '#e63946'], ['tutu']], [{ top: '#19c3d6', bottom: '#19c3d6', shoes: '#f4f1ea' }, ['peluca_bob', '#ff5fa8'], ['mono_lentejuelas', '#19c3d6'], ['microfono'], ['gafas_ojo_gato', '#f4f1ea']]],
  cuero: [[{ top: '#17171c', bottom: '#17171c', sleeves: 'none', shoes: '#17171c' }, ['gorra_cuero'], ['arnes'], ['gafas_aviador', '#1d1d24'], ['cinturon_tachuelas']], [{ top: '#5a2f1c', bottom: '#23232b', shoes: '#17171c' }, ['collar_pinchos'], ['cinturon_tachuelas', '#5a2f1c'], ['peluca_cresta', '#2a9df4']], [{ top: '#17171c', bottom: '#1c2a4a', shoes: '#17171c' }, ['gorra_cuero', '#1c2a4a'], ['arnes', '#1c2a4a']]],
  urbana: [[{ top: '#3bb273', bottom: '#3d6fa5', shoes: '#e63946' }, ['gorra', '#e63946'], ['cadena'], ['monopatin', '#ff8c42'], ['rinonera', '#ffd23f']], [{ top: '#2a9df4', bottom: '#2a9df4', shoes: '#3bf27c' }, ['cinta_deporte', '#ffd23f'], ['medalla'], ['gafas_deporte'], ['cinturon_campeon']], [{ top: '#ff8c42', bottom: '#1d1d24', legs: 'short', sleeves: 'short', shoes: '#f4f1ea' }, ['gorro_lana', '#7b4bd6'], ['mochila', '#7b4bd6'], ['gafas_visera']]],
  vintage: [[{ top: '#ff8c42', bottom: '#7b4bd6', shoes: '#6b4a32' }, ['peluca_afro', '#4a2f1e'], ['gafas_redondas'], ['tirantes', '#ffd23f'], ['radiocasete']], [{ top: '#e63946', bottom: '#e63946', skirt: 0.5, sleeves: 'short', shoes: '#c81e3a' }, ['peluca_tupe'], ['gafas_ojo_gato'], ['panuelo'], ['cola_flamenca']], [{ top: '#1d1d24', bottom: '#1d1d24', shoes: '#17171c' }, ['chistera'], ['baston'], ['guitarra']]],
  zapateria: [[{ top: '#f4f1ea', bottom: '#d81e3f', skirt: 0.5, sleeves: 'short', shoes: '#c81e3a' }, ['alas_talon'], ['bolso', '#d81e3f'], ['boina']], [{ top: '#1d1d24', bottom: '#3d6fa5', shoes: '#19c3d6' }, ['patines', '#19c3d6'], ['gafas_corazon']]],
  peluqueria: [[{ top: '#1e3f73', bottom: '#23232b', shoes: '#17171c' }, ['peluca_tupe', '#1b1512'], ['pajarita', '#c8243a']], [{ top: '#f4f1ea', bottom: '#c8243a', skirt: 0.5, shoes: '#17171c' }, ['peluca_melena', '#b5432a']]],
  bazar: [[{ top: '#f4f1ea', bottom: '#2a9df4', legs: 'short', sleeves: 'short', shoes: '#7b4bd6' }, ['peluca_arcoiris'], ['camiseta_orgullo'], ['bandera_arcoiris'], ['gafas_estrella'], ['abanico']], [{ top: '#ff5fa8', bottom: '#7b4bd6', skirt: 0.66, sleeves: 'none', shoes: '#b01430' }, ['alas_mariposa'], ['diadema_flores'], ['varita'], ['collar_flores']], [{ top: '#5bcefa', bottom: '#f5a9b8', shoes: '#ffffff' }, ['bandera_trans'], ['cuerno_unicornio'], ['banderin']]],
};
const LAYOUT = { boutique: 'C', drag: 'R', cuero: 'L', urbana: 'R', vintage: 'L', zapateria: 'R', peluqueria: 'L', bazar: 'C' };
const FZ = 4;                                   // plano de la fachada
// tubo de neón que sigue una polilínea en el plano de la fachada
const ntube = (b, m, key, pts, x, y, s = 1, closed = false, r = 0.035) => b.a(tube('n' + key, pts.map(p => [p[0], p[1], 0]), r / s, 5, closed, 3), m, x, y, FZ + 0.2, s, s, s);
const ICON = {
  percha: (b, m, x, y, s) => { ntube(b, m, 'per', [[0, 0.1], [-0.5, -0.2], [0.5, -0.2]], x, y, s, true); b.a('half', m, x + 0.07 * s, y + 0.24 * s, FZ + 0.2, 0.1 * s, 0.1 * s, 0.35 * s, 0, 0, -0.6); b.a('cyl6', m, x, y + 0.14 * s, FZ + 0.2, 0.035, 0.1 * s, 0.035); },
  pajarita: (b, m, x, y, s) => { ntube(b, m, 'paj', [[0, 0], [-0.45, 0.22], [-0.45, -0.22], [0, 0], [0.45, 0.22], [0.45, -0.22]], x, y, s, true); },
  corona: (b, m, x, y, s) => { ntube(b, m, 'cor', [[-0.5, -0.3], [-0.55, 0.25], [-0.25, -0.02], [0, 0.38], [0.25, -0.02], [0.55, 0.25], [0.5, -0.3]], x, y, s, true); for (const k of [-0.55, 0, 0.55]) b.a('sph6', m, x + k * s, y + (k ? 0.31 : 0.45) * s, FZ + 0.2, 0.06 * s); },
  estrella: (b, m, x, y, s) => { const p = []; for (let i = 0; i < 10; i++) { const a = i * PI / 5 + PI / 2, r = i % 2 ? 0.2 : 0.5; p.push([cos(a) * r, sin(a) * r]); } b.a(geo('nstar', () => { const g = []; return tubePoly(p, 0.04); }), m, x, y, FZ + 0.2, s, s, s); },
  corazon: (b, m, x, y, s) => { const p = []; for (let i = 0; i < 20; i++) { const t = i / 20 * TAU; p.push([0.03 * 16 * Math.pow(sin(t), 3), 0.03 * (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) + 0.06]); } ntube(b, m, 'hea', p, x, y, s, true); },
  rayo: (b, m, x, y, s) => { b.a(geo('nbolt', () => tubePoly([[0.1, 0.5], [-0.3, -0.05], [-0.02, -0.05], [-0.14, -0.5], [0.3, 0.1], [0.02, 0.1], [0.24, 0.5]], 0.04)), m, x, y, FZ + 0.2, s, s, s); },
  skate: (b, m, x, y, s) => { ntube(b, m, 'ska', [[-0.6, 0.12], [-0.45, 0], [0.45, 0], [0.6, 0.12]], x, y, s); for (const k of [-0.3, 0.3]) b.a('tor', m, x + k * s, y - 0.14 * s, FZ + 0.2, 0.09 * s, 0.09 * s, 0.4 * s); },
  vinilo: (b, m, x, y, s) => { for (const r of [0.5, 0.34, 0.12]) b.a('torT', m, x, y, FZ + 0.2, r * s, r * s, (0.04 / 0.045 / r) * s * r); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.a('cyl6', m, x + cos(a) * 0.72 * s, y + sin(a) * 0.72 * s, FZ + 0.2, 0.03, 0.2 * s, 0.03, 0, 0, a - PI / 2); } },
  tacon: (b, m, x, y, s) => { ntube(b, m, 'tac', [[-0.6, -0.3], [-0.6, 0.0], [-0.2, -0.02], [0.2, 0.42], [0.55, 0.45], [0.5, -0.3], [0.44, -0.3], [0.36, 0.1], [0.05, -0.22], [-0.2, -0.3]], x, y, s, true); },
  tijeras: (b, m, x, y, s) => { for (const k of [1, -1]) { b.a('tor', m, x - 0.42 * s, y + k * 0.2 * s, FZ + 0.2, 0.13 * s, 0.13 * s, 0.3 * s); b.a('cyl6', m, x + 0.1 * s, y - k * 0.02 * s, FZ + 0.2, 0.035, 0.95 * s, 0.035, 0, 0, PI / 2 - k * 0.22); } },
  peine: (b, m, x, y, s) => { b.a('cyl6', m, x, y + 0.2 * s, FZ + 0.2, 0.04, 1.0 * s, 0.04, 0, 0, PI / 2); for (let i = 0; i < 8; i++) b.a('cyl6', m, x + (-0.42 + i * 0.12) * s, y - 0.02 * s, FZ + 0.2, 0.028, 0.4 * s, 0.028); },
  bota: (b, m, x, y, s) => { ntube(b, m, 'bot', [[-0.28, 0.5], [-0.28, -0.28], [-0.34, -0.45], [0.5, -0.45], [0.52, -0.28], [0.3, -0.14], [0.06, -0.08], [0.06, 0.5]], x, y, s, true); ntube(b, m, 'bot2', [[-0.28, 0.3], [0.06, 0.3]], x, y, s); },
};
// polilínea cerrada como tubo de sección cuadrada (para neones con esquinas vivas)
function tubePoly(pts, r) {
  const cv = new T.CurvePath();
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; cv.add(new T.LineCurve3(new T.Vector3(p[0], p[1], 0), new T.Vector3(q[0], q[1], 0))); });
  return new T.TubeGeometry(cv, pts.length * 3, r, 4, true);
}
// toldo de franjas inclinado con faldón; devuelve nada. x0..x1, y en la pared, vuelo d
function toldo(b, A, B, x0, x1, y = 3.62, d = 1.25, n = 0) {
  n = n || Math.round((x1 - x0) / 0.62); const w = (x1 - x0) / n, drop = 0.42, L = Math.hypot(d, drop), ang = Math.atan2(drop, d);
  for (let i = 0; i < n; i++) {
    const m = Array.isArray(A) ? A[i % A.length] : (i % 2 ? B : A), x = x0 + (i + 0.5) * w;
    b.a('box', m, x, y - drop / 2, FZ + d / 2, w, 0.05, L, ang, 0, 0);
    b.a('box', m, x, y - drop - 0.11, FZ + d - 0.01, w, 0.22, 0.04); b.a('cyl', m, x, y - drop - 0.22, FZ + d - 0.01, w / 2, 0.04, w / 2 * 0.5, PI / 2, 0, 0);
  }
}
const bulbs = (b, m, x0, x1, y, z, n) => { for (let i = 0; i < n; i++) b.a('sph6', m, lerp(x0, x1, n > 1 ? i / (n - 1) : 0.5), y, z, 0.055); };

// Local de 12×8×6 m (origen en el suelo y centro, fachada a +Z). Devuelve { group, door: [x, z] } con el umbral de la puerta.
// El toldo y algún adorno vuelan hasta ~1,4 m sobre la acera; lo luminoso lleva userData.night = true.
export function buildShop(THREE, id) {
  use(THREE);
  const S = SHOPS.find(s => s.id === id) || SHOPS[0], C = S.colores, lay = LAYOUT[S.id];
  let list = BUILT.get('shop|' + S.id);
  const dx = lay === 'C' ? 0 : lay === 'R' ? 3.9 : -3.9, DW = 2.2;
  const wins = lay === 'C' ? [[-5.3, -1.75], [1.75, 5.3]] : lay === 'R' ? [[-5.3, 2.2]] : [[-2.2, 5.3]];
  if (!list) {
    const b = new Bld(), wall = mt(C[0], { r: 0.9 }), trim = mt(C[1], { r: 0.7 }), acc = mt(C[2], { r: 0.55 }), dark = mt(sh(C[0], -0.45), { r: 0.9 });
    const A = mt(C[3], { r: 0.85 }), B2 = mt(C[4], { r: 0.85 }), ne = neon(C[5]), ne2 = neon(C[1] === '#15151a' ? '#ffffff' : C[1]), warm = mt('#ffe9b8', { r: 0.6, e: 0.55, night: 1 });
    const glass = mt('#bfe3ff', { r: 0.05, op: 0.16 });
    // cuerpo, zócalo y cornisa
    b.a('box', wall, 0, 3, -0.5, 12, 6, 7); b.a('box', dark, 0, 0.12, 0, 12.12, 0.24, 8.12);
    b.a('box', trim, 0, 5.86, 0, 12.36, 0.28, 8.36); b.a('box', dark, 0, 5.99, 0, 11.7, 0.03, 7.7);
    // fachada: dintel, pilares y antepechos
    b.a('box', wall, 0, 4.78, 3.5, 12, 2.44, 1);
    const edges = [-6]; wins.forEach(w => edges.push(w[0], w[1])); edges.push(dx - DW / 2, dx + DW / 2, 6); edges.sort((p, q) => p - q);
    for (let i = 0; i < edges.length; i += 2) { const w = edges[i + 1] - edges[i]; if (w > 0.01) b.a('box', wall, (edges[i] + edges[i + 1]) / 2, 1.78, 3.5, w, 3.56, 1); }
    b.a('box', wall, dx, 3.23, 3.5, DW, 0.66, 1);
    for (const [x0, x1] of wins) {
      const w = x1 - x0, cx = (x0 + x1) / 2;
      b.a('box', wall, cx, 0.36, 3.5, w, 0.72, 1); b.a('box', trim, cx, 0.72, 3.56, w + 0.16, 0.08, 1.0);
      b.a('box', mt(sh(C[2], 0.72), { r: 0.8, e: 0.3, ec: '#ffe9b8', night: 1 }), cx, 2.14, 3.03, w, 2.84, 0.05);          // fondo iluminado del escaparate
      b.a('box', mt(sh(C[2], 0.3), { r: 0.8 }), cx, 0.77, 3.45, w, 0.04, 0.9);
      b.a('box', glass, cx, 2.14, 3.95, w, 2.84, 0.03);
      b.a('box', trim, cx, 3.6, 3.99, w + 0.2, 0.1, 0.1); for (const x of [x0, x1]) b.a('box', trim, x, 2.14, 3.99, 0.1, 2.9, 0.1);
      for (let i = 0; i < Math.round(w / 1.6); i++) b.a('sph6', warm, x0 + (i + 0.5) * w / Math.round(w / 1.6), 3.5, 3.5, 0.07);      // focos
    }
    // puerta retranqueada
    b.a('box', acc, dx, 1.45, 3.3, DW - 0.24, 2.9, 0.09); b.a('box', trim, dx, 2.94, 3.36, DW, 0.1, 0.2);
    b.a('box', mt('#7fa6c9', { r: 0.1, e: 0.25, ec: '#ffe9b8', night: 1 }), dx, 1.85, 3.35, DW - 0.75, 1.5, 0.03);
    b.a('box', gold(), dx + 0.72, 1.3, 3.39, 0.06, 0.5, 0.06); b.a('box', dark, dx, 0.05, 3.7, DW, 0.1, 0.7);
    b.a('box', mt(sh(C[0], -0.12), { r: 0.9 }), dx, 3.0, 3.02, DW, 0.02, 0.02);
    // ventanas laterales y puerta trasera
    for (const s of [1, -1]) for (const z of [-2.2, 0.4]) { b.a('box', mt('#ffe9b8', { r: 0.5, e: 0.35, night: 1 }), s * 6.01, 3.5, z, 0.04, 1.6, 1.3); b.a('box', trim, s * 6.02, 2.66, z, 0.1, 0.1, 1.5); b.a('box', trim, s * 6.02, 4.34, z, 0.08, 0.08, 1.46); }
    b.a('box', dark, 2.5, 1.2, -4.01, 1.1, 2.2, 0.06); b.a('box', mt('#8a8f98', { r: 0.6 }), -3, 6.3, -2, 1.4, 0.7, 1.1);
    // rótulo luminoso (sin texto) con marco de bombillas
    const sw = S.id === 'drag' ? 8.4 : 7.2, sy = 4.82;
    b.a('box', mt(sh(C[2], -0.55), { r: 0.6 }), 0, sy, FZ + 0.06, sw, 1.5, 0.14); b.a('box', trim, 0, sy, FZ + 0.03, sw + 0.2, 1.7, 0.1);
    X[S.id](b, { C, wall, trim, acc, dark, A, B2, ne, ne2, warm, dx, wins, sw, sy });
    // apliques junto a la puerta
    for (const s of [1, -1]) { const x = dx + s * (DW / 2 + 0.28); b.a('box', dark, x, 2.5, FZ + 0.08, 0.08, 0.3, 0.14); b.a('sph', warm, x, 2.42, FZ + 0.22, 0.13, 0.16, 0.13); b.a('cone', dark, x, 2.62, FZ + 0.22, 0.16, 0.12, 0.16); }
    list = b.out(); BUILT.set('shop|' + S.id, list);
  }
  let full = BUILT.get('shopfull|' + S.id);
  if (full) { const g = toGroup(full); g.name = 'tienda:' + S.id; g.userData.shop = S.id; return { group: g, door: [dx, FZ] }; }
  const group = toGroup(list);
  // maniquíes del escaparate
  const V = VITRINA[S.id], slots = []; wins.forEach(([x0, x1]) => { const n = Math.max(1, Math.round((x1 - x0) / 2.3)); for (let i = 0; i < n; i++) slots.push(x0 + (i + 0.5) * (x1 - x0) / n); });
  const pos = S.id === 'zapateria' || S.id === 'peluqueria' ? slots.slice(0, 2) : slots;
  pos.slice(0, V.length).forEach((x, i) => {
    const [o, ...items] = V[i], m = buildMannequin(THREE, Object.assign({ skin: ['#e8dccb', '#c9a27e', '#8a5a3c'][i % 3] }, o));
    m.group.position.set(x, 0.79, 3.42); m.group.rotation.y = (i % 2 ? -1 : 1) * 0.22; m.group.scale.setScalar(0.98); group.add(m.group);
    for (const [iid, col] of items) attachItem(THREE, m.anchors, iid, col);
  });
  if (S.id === 'peluqueria') [['peluca_afro', '#ff5fa8'], ['peluca_bob', '#2a9df4'], ['peluca_cardado', '#ffd23f']].forEach(([w, c], i) => {       // cabezas con pelucas
    const hb = new Bld(), sk = mt(['#e8dccb', '#8a5a3c', '#c9a27e'][i], { r: 0.6 });
    hb.a('cyl', mt('#15151a'), 0, 0.02, 0, 0.1, 0.04, 0.1); hb.a('cyl', sk, 0, 0.12, 0, 0.04, 0.2, 0.04); hb.a('sph', sk, 0, 0.32, 0, 0.079, 0.119, 0.1);
    const h = toGroup(hb.out()), a = new T.Object3D(); h.position.set(2.75 + i * 0.85, 1.475, 3.3); h.rotation.y = (i - 1) * -0.3; a.position.y = 0.32; h.add(a); a.add(buildItem(THREE, w, c)); group.add(h);
  });
  // fusión final: una malla por material
  group.updateMatrixWorld(true);
  const fb = new Bld();
  group.traverse(o => { if (o.isMesh) { let l = fb.parts.get(o.material); if (!l) fb.parts.set(o.material, l = []); l.push([o.geometry, o.matrixWorld.clone()]); } });
  full = fb.out(); BUILT.set('shopfull|' + S.id, full);
  const g = toGroup(full); g.name = 'tienda:' + S.id; g.userData.shop = S.id;
  return { group: g, door: [dx, FZ] };
}

// Detalles propios de cada tienda.
const X = {
  boutique(b, o) {
    const g = gold(), gr = mt('#2f7d4f', { r: 0.9, flat: 1 });
    toldo(b, o.A, o.B2, -5.6, -1.5); toldo(b, o.A, o.B2, 1.5, 5.6);
    for (const x of [-5.75, -1.45, 1.45, 5.75]) { b.a('box', o.trim, x, 2.9, FZ + 0.06, 0.42, 5.3, 0.14); b.a('box', o.trim, x, 5.62, FZ + 0.1, 0.6, 0.2, 0.24); b.a('box', o.trim, x, 0.4, FZ + 0.1, 0.56, 0.32, 0.24); for (const k of [-0.1, 0.1]) b.a('box', mt(sh(o.C[1], -0.1)), x + k, 3.0, FZ + 0.135, 0.03, 4.4, 0.02); }
    for (let i = 0; i < 30; i++) b.a('box', o.trim, -5.8 + i * 0.4, 5.66, FZ + 0.06, 0.16, 0.12, 0.14);                       // dentículos
    b.a(shapeGeo('tri', 0.2), o.trim, 0, 3.75, FZ + 0.12, 2.9, -0.7, 1);                                                    // frontón sobre la puerta
    b.a(shapeGeo('tri', 0.2), o.acc, 0, 3.7, FZ + 0.17, 2.2, -0.46, 1); b.a('sph6', g, 0, 3.68, FZ + 0.3, 0.1);
    ICON.percha(b, o.ne, -1.7, o.sy - 0.05, 1.1); ICON.pajarita(b, o.ne2, 1.7, o.sy, 1.0);
    b.a('box', g, 0, o.sy, FZ + 0.14, 0.9, 0.9, 0.04, 0, 0, PI / 4); b.a('box', mt(sh(o.C[2], -0.55)), 0, o.sy, FZ + 0.16, 0.72, 0.72, 0.04, 0, 0, PI / 4); b.a(shapeGeo('star'), o.ne, 0, o.sy, FZ + 0.2, 0.5, 0.5, 0.25);
    for (const x of [-1.5, 1.5]) { b.a(frus(0.3, 0.22), o.acc, x, 0.3, FZ + 0.75, 1, 0.6, 1); b.a('cyl6', mt('#5a3a22'), x, 0.9, FZ + 0.75, 0.04, 0.7, 0.04); b.a('ico1', gr, x, 1.15, FZ + 0.75, 0.34); b.a('ico1', gr, x, 1.7, FZ + 0.75, 0.24); }
    for (const x of [-4.6, 4.6]) { b.a('box', g, x, o.sy, FZ + 0.14, 0.5, 1.0, 0.04); b.a('box', mt(sh(o.C[2], -0.4)), x, o.sy, FZ + 0.15, 0.4, 0.9, 0.04); }
  },
  drag(b, o) {
    const g = gold(), pk = mt('#ff5fa8', { r: 0.5 }), bl = mt('#fff2b0', { r: 0.4, e: 0.7, night: 1 });
    // marquesina de teatro curvada
    for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * PI, x = cos(a) * 5.6; b.a('box', i % 2 ? o.A : o.B2, x, 3.42, FZ + sin(a) * 1.3 * 0.5, 5.6 * PI / 16 + 0.04, 0.5, sin(a) * 1.3 + 0.05); }
    for (let i = 0; i < 22; i++) { const a = (i + 0.5) / 22 * PI; b.a('sph6', bl, cos(a) * 5.62, 3.42, FZ + sin(a) * 1.32, 0.07); b.a('sph6', bl, cos(a) * 5.62, 3.18, FZ + sin(a) * 1.32, 0.05); }
    bulbs(b, bl, -o.sw / 2 + 0.1, o.sw / 2 - 0.1, o.sy + 0.82, FZ + 0.14, 26); bulbs(b, bl, -o.sw / 2 + 0.1, o.sw / 2 - 0.1, o.sy - 0.82, FZ + 0.14, 26);
    ICON.corona(b, o.ne, 0, o.sy + 0.02, 1.15); ICON.estrella(b, o.ne2, -2.6, o.sy, 1.0); ICON.estrella(b, o.ne2, 2.6, o.sy, 1.0); ICON.corazon(b, o.ne, -3.7, o.sy, 0.6); ICON.corazon(b, o.ne, 3.7, o.sy, 0.6);
    // corona gigante en la azotea
    b.w(0, 6.0, 2.2, 0, 0, 0, 1, () => {
      b.a('cyl', g, 0, 0.25, 0, 1.25, 0.5, 1.25); b.a('tor', g, 0, 0.5, 0, 1.25, 1.25, 1.2, PI / 2, 0, 0); b.a('tor', g, 0, 0.04, 0, 1.25, 1.25, 1.2, PI / 2, 0, 0);
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.a('cone4', g, sin(a) * 1.2, 1.0, cos(a) * 1.2, 0.34, 1.0, 0.12, 0, a, 0); b.a('sph6', i % 2 ? pk : neon('#ff7ad1'), sin(a) * 1.2, 1.56, cos(a) * 1.2, 0.14); b.a('ico', mt(RB[i % 6], { r: 0.2, e: 0.5, night: 1 }), sin(a + 0.39) * 1.27, 0.26, cos(a + 0.39) * 1.27, 0.15); }
      b.a('dome', mt('#a01030', { r: 0.9 }), 0, 0.45, 0, 1.1, 0.8, 1.1);
    });
    // puerta con ojo de buey, alfombra rosa y postes con cordón
    b.a('tor', g, o.dx, 1.95, 3.37, 0.42, 0.42, 0.6); b.a('box', pk, o.dx, 0.02, FZ + 0.9, 2.0, 0.03, 1.8);
    for (const s of [1, -1]) { b.a('cyl6', g, o.dx + s * 1.15, 0.5, FZ + 1.5, 0.04, 1.0, 0.04); b.a('sph6', g, o.dx + s * 1.15, 1.02, FZ + 1.5, 0.08); b.a(tube('rope' + s, [[o.dx + s * 1.15, 0.95, FZ + 1.5], [o.dx + s * 1.2, 0.7, FZ + 0.85], [o.dx + s * 1.25, 0.95, FZ + 0.15]], 0.035, 5), mt('#b01430', { r: 0.8 })); }
    for (const s of [1, -1]) for (let i = 0; i < 5; i++) b.a(shapeGeo('star'), g, s * (5.2 - (i % 2) * 0.5), 0.9 + i * 0.55, FZ + 0.04, 0.3 + (i % 3) * 0.1, 0.3 + (i % 3) * 0.1, 0.1);
  },
  cuero(b, o) {
    const s = silver(), steel = mt('#5a6170', { r: 0.4, m: 0.5 }), bk = mt('#0f0f13', { r: 0.6 }), wh = mt('#f4f1ea', { r: 0.85 }), bl = mt(o.C[4], { r: 0.85 });
    const jm = mt(sh(o.C[0], 0.1), { r: 0.95 }), hole = (x, y) => y < 3.6 && (Math.abs(x - o.dx) < 1.15 || o.wins.some(w => x > w[0] - 0.1 && x < w[1] + 0.1 && y > 0.68));
    for (let i = 0; i < 9; i++) { const y = 0.5 + i * 0.62; for (let k = 0; k < 20; k++) { const x = -5.7 + k * 0.6; if (!hole(x, y)) b.a('box', jm, x, y, FZ + 0.005, 0.6, 0.04, 0.02); if ((k + i) % 2 && !hole(x, y + 0.31)) b.a('box', jm, x, y + 0.31, FZ + 0.005, 0.04, 0.58, 0.02); } }       // juntas de ladrillo
    toldo(b, [bk, bl, bk, bl, wh, bl, bk, bl, bk], null, -2.6, 5.6, 3.62, 1.25, 18);
    b.a('box', steel, o.dx, 1.45, 3.36, 2.0, 2.92, 0.06); for (const y of [0.3, 1.0, 1.9, 2.7]) for (let i = 0; i < 6; i++) b.a('sph6', s, o.dx - 0.85 + i * 0.34, y, 3.4, 0.04);
    b.a('box', bk, o.dx, 1.9, 3.4, 0.9, 0.3, 0.03);
    for (let i = 0; i < 31; i++) b.a('cone4', s, -6 + i * 0.4, 5.62, FZ + 0.12, 0.09, 0.2, 0.09, PI / 2, 0, 0);                    // tachuelas bajo la cornisa
    ICON.corazon(b, o.ne, -2.3, o.sy, 0.95); ICON.bota(b, neon('#bfd2ff'), 0.6, o.sy, 1.0); ICON.estrella(b, neon('#bfd2ff'), 2.9, o.sy, 0.8);
    for (const x of [-5.6, -2.2, 0.6, 3.2, 5.6]) { b.a('cyl', bk, x, 0.5, FZ + 1.4, 0.09, 1.0, 0.09); b.a('sph', s, x, 1.03, FZ + 1.4, 0.11); }
    [[-5.6, -2.2], [0.6, 3.2], [3.2, 5.6]].forEach(([x0, x1], k) => { for (let i = 1; i < 9; i++) { const t = i / 9; b.a('tor', s, lerp(x0, x1, t), 0.95 - sin(t * PI) * 0.3, FZ + 1.4, 0.07, 0.07, 0.25, i % 2 ? 0 : PI / 2, PI / 2, 0); } });
    b.a('cyl6', s, 5.5, 6.9, 3.4, 0.03, 1.8, 0.03); const st = [bk, bl, bk, bl, wh, bl, bk, bl, bk]; st.forEach((m, i) => b.a('box', m, 4.85, 7.7 - i * 0.075, 3.4, 1.2, 0.075, 0.02)); b.a(shapeGeo('heart', 0.1), mt('#e63946', { e: 0.3 }), 4.5, 7.55, 3.4, 0.28, 0.28, 0.4);
  },
  urbana(b, o) {
    const s = silver(), or = mt(o.C[2], { r: 0.6 }), li = mt(o.C[4], { r: 0.6 }), wood = mt('#c9a26b', { r: 0.8 });
    b.a('box', mt(o.C[1], { r: 0.5, m: 0.3 }), -1.5, 3.55, FZ + 0.75, 8.2, 0.1, 1.5); for (const x of [-5.3, -1.5, 2.3]) b.a('cyl6', s, x, 4.1, FZ + 0.7, 0.015, 1.72, 0.015, -0.95, 0, 0);     // marquesina metálica con tirantes
    bulbs(b, o.warm, -5.3, 2.3, 3.47, FZ + 1.4, 9);
    for (let i = 0; i < 6; i++) b.a('box', mt('#565c66', { r: 0.5, m: 0.4 }), o.dx, 3.5 - i * 0.14, 3.42, 2.0, 0.12, 0.05, 0.25, 0, 0);                                                // persiana enrollable a medio subir
    // grafitis geométricos
    const cols = [or, li, mt('#ff3d9a'), mt('#19c3d6'), mt('#7b4bd6'), mt('#ffd23f')];
    for (let i = 0; i < 9; i++) { const x = 2.55 + (i % 3) * 0.12, y = 0.5 + i * 0.36; b.a(i % 2 ? shapeGeo('tri', 0.1) : 'box', cols[i % 6], i % 3 === 0 ? 5.5 : -5.65, y, FZ + 0.03, 0.5, 0.3, 0.04, 0, 0, i * 0.7); }
    for (let i = 0; i < 14; i++) b.a(shapeGeo(i % 3 ? 'tri' : 'bolt', 0.1), cols[i % 6], 6.03, 0.8 + (i % 5) * 0.75, 3.2 - Math.floor(i / 5) * 2.6 - (i % 2) * 0.5, 0.9, 0.8, 0.5, 0, PI / 2, i * 0.9);
    ICON.rayo(b, o.ne, -2.3, o.sy, 1.25); ICON.skate(b, neon('#ff8c42'), 0.6, o.sy + 0.05, 1.5); ICON.rayo(b, o.ne, 2.9, o.sy, 0.8);
    // rampa y monopatín gigante en la azotea
    b.a(cloth('ramp', 8, 1, (u, v) => { const a = u * PI / 2; return [-5.5 + v * 4, 7.52 - cos(a) * 1.5, -1.7 - sin(a) * 1.5]; }), mt('#c9a26b', { r: 0.8, ds: 1 }));
    b.a('box', wood, -3.5, 6.75, -3.26, 4, 1.5, 0.1); b.a('cyl6', s, -3.5, 7.52, -3.2, 0.05, 4, 0.05, 0, 0, PI / 2); for (const x of [-5.5, -1.5]) b.a('box', wood, x, 6.4, -2.75, 0.08, 0.8, 1.0);
    b.w(2.6, 6.75, 2.6, 0, 0, 0.18, 1, () => { b.a('box', or, 0, 0, 0, 3.6, 0.1, 0.95); for (const k of [1, -1]) { b.a('cyl', or, k * 1.8, 0, 0, 0.475, 0.1, 0.475); for (const z of [1, -1]) b.a('cyl', li, k * 1.2, -0.3, z * 0.42, 0.24, 0.2, 0.24, PI / 2, 0, 0); b.a('box', s, k * 1.2, -0.17, 0, 0.2, 0.2, 0.8); } RB.forEach((c, i) => b.a('box', mt(c), -0.75 + i * 0.3, 0.055, 0, 0.3, 0.02, 0.95)); });
    for (const x of [1.7, 3.5]) b.a('cyl6', s, x, 6.25, 2.6, 0.04, 0.5, 0.04);
    // banco y canasta
    b.a('box', wood, -3.5, 0.45, FZ + 0.9, 2.2, 0.08, 0.45); for (const x of [-4.4, -2.6]) b.a('box', mt(o.C[1]), x, 0.22, FZ + 0.9, 0.08, 0.44, 0.4);
    b.a('box', mt('#f4f1ea'), -6.1, 4.4, 2.0, 0.06, 0.9, 1.2); b.a('tor', or, -6.42, 4.1, 2.0, 0.26, 0.26, 0.5, PI / 2, 0, 0);
  },
  vintage(b, o) {
    const mu = mt(o.C[3], { r: 0.8 }), or = mt(o.C[2], { r: 0.8 }), br = mt('#6b3f24', { r: 0.8 }), cr = mt(o.C[1], { r: 0.8 });
    [[or, 0.0], [mu, 0.22], [cr, 0.44]].forEach(([m, k]) => { b.a('box', m, 0, 3.86 + k, FZ + 0.012, 12, 0.2, 0.03); });                                     // franjas setenteras
    toldo(b, mu, cr, -2.6, 5.6, 3.62, 1.2);
    for (const [k, m] of [[1.5, or], [1.22, mu], [0.94, cr]]) b.a('half', m, o.dx, 2.98, FZ + 0.04, k, k, 0.9);                                              // arco sobre la puerta
    ICON.vinilo(b, o.ne, -1.9, o.sy, 0.72); ICON.estrella(b, neon('#ff5fa8'), 0.5, o.sy + 0.1, 0.8); ICON.vinilo(b, neon('#7fe3c0'), 2.5, o.sy, 0.5);
    bulbs(b, neon('#fff2b0'), -3.4, 3.4, o.sy - 0.82, FZ + 0.14, 16);
    // estrella sputnik en la azotea
    b.a('cyl6', silver(), -3.6, 6.7, 2.8, 0.05, 1.4, 0.05); b.a('ico1', mt(o.C[2], { r: 0.4, flat: 1, e: 0.4, night: 1 }), -3.6, 7.6, 2.8, 0.3);
    fib(16).forEach((d, i) => { b.ad('cyl6', silver(), [-3.6 + d[0] * 0.6, 7.6 + d[1] * 0.6, 2.8 + d[2] * 0.6], d, 0.02, 0.7, 0.02); b.a('sph6', neon(i % 2 ? '#ffb347' : '#7fe3c0'), -3.6 + d[0] * 0.98, 7.6 + d[1] * 0.98, 2.8 + d[2] * 0.98, 0.09); });
    // vinilo gigante y maceta con monstera
    b.a('cyl', mt('#15151a', { r: 0.3 }), 3.6, 6.9, 3.0, 0.95, 0.06, 0.95, PI / 2, 0, 0); b.a('cyl', or, 3.6, 6.9, 3.04, 0.33, 0.06, 0.33, PI / 2, 0, 0); b.a('cyl6', br, 3.6, 6.15, 3.0, 0.06, 0.4, 0.06);
    for (const r of [0.5, 0.65, 0.8]) b.a('torT', mt('#3a3a44'), 3.6, 6.9, 3.035, r, r, 0.3);
    b.a(frus(0.32, 0.24), or, -5.5, 0.32, FZ + 0.7, 1, 0.62, 1); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; b.a('leaf', mt('#2f8a4a', { flat: 1, ds: 1 }), -5.5 + sin(a) * 0.1, 0.6, FZ + 0.7 + cos(a) * 0.1, 0.42, 0.95, 0.03, cos(a) * 0.6, 0, -sin(a) * 0.6); }
    b.a('box', br, 4.9, 0.4, FZ + 0.6, 0.9, 0.8, 0.5); b.a('box', cr, 4.9, 0.45, FZ + 0.86, 0.5, 0.4, 0.02); for (const k of [-0.25, 0.25]) b.a('cyl', mt('#15151a'), 4.9 + k, 0.62, FZ + 0.87, 0.07, 0.03, 0.07, PI / 2, 0, 0);
  },
  zapateria(b, o) {
    const rd = mt(o.C[1], { r: 0.4 }), wh = mt('#ffffff', { r: 0.6 }), g = gold();
    toldo(b, rd, wh, -5.6, 2.5, 3.62, 1.25);
    b.a('box', rd, 0, 0.5, FZ + 0.012, 12, 0.5, 0.03); for (let i = 0; i < 20; i++) b.a('box', i % 2 ? wh : rd, -5.7 + i * 0.6, 3.82, FZ + 0.012, 0.6, 0.16, 0.03);
    ICON.tacon(b, o.ne, -1.7, o.sy + 0.0, 1.25); ICON.corazon(b, neon('#ffffff'), 0.6, o.sy, 0.7); ICON.tacon(b, o.ne, 2.4, o.sy - 0.1, 0.8);
    // zapato de tacón gigante en la azotea
    b.w(1.2, 6.0, 1.6, 0, -0.5, 0, 1.25, () => {
      const prof = (u) => u < 0.6 ? 0.14 + Math.pow(1 - u / 0.6, 1.5) * 1.45 : 0.14;                                                 // perfil de la suela
      for (let i = 0; i < 12; i++) { const u0 = i / 12, u1 = (i + 1) / 12, x0 = -1.5 + u0 * 3, x1 = -1.5 + u1 * 3, y0 = prof(u0), y1 = prof(u1); b.a('box', rd, (x0 + x1) / 2, (y0 + y1) / 2, 0, Math.hypot(x1 - x0, y1 - y0) + 0.04, 0.1, 0.55 + 0.4 * sin(Math.min(1, u0 * 1.2) * PI), 0, 0, Math.atan2(y1 - y0, x1 - x0)); }
      b.a(frus(0.17, 0.05), rd, -1.42, 0.78, 0, 1, 1.56, 1);
      b.a(cloth('heelcup', 8, 1, (u, v) => { const a = PI / 2 + u * PI; return [-1.18 + cos(a) * 0.34, 1.5 + v * (0.3 + 0.35 * Math.abs(cos(a))), sin(a) * 0.3]; }), mt(o.C[1], { r: 0.35, ds: 1 }));
      b.a('sph', rd, 1.0, 0.3, 0, 0.56, 0.33, 0.46); b.a('sph', mt(sh(o.C[1], -0.5)), 0.62, 0.36, 0, 0.26, 0.2, 0.36);
      b.w(1.25, 0.6, 0, 0, 0, -0.3, 1, () => { for (const k of [1, -1]) b.a('cone4', g, 0, 0, k * 0.17, 0.12, 0.34, 0.1, k * PI / 2, 0, 0); b.a('sph6', g, 0, 0, 0, 0.09); });
    });
    // estantes con zapatos en el escaparate
    const cols = ['#e63946', '#19c3d6', '#ffd23f', '#7b4bd6', '#17171c', '#ff5fa8', '#3bb273', '#ff8c42'];
    for (let j = 0; j < 3; j++) { b.a('box', wh, 0.55, 1.25 + j * 0.62, 3.25, 2.9, 0.05, 0.42); for (let i = 0; i < 5; i++) { const x = -0.6 + i * 0.58, y = 1.3 + j * 0.62, m = mt(cols[(i + j * 3) % 8], { r: 0.35 }); b.a('sph', m, x + 0.06, y + 0.045, 3.3, 0.13, 0.06, 0.06); b.a('box', m, x - 0.09, y + 0.09, 3.3, 0.08, 0.16, 0.1); if ((i + j) % 2) b.a('cone4', m, x - 0.1, y + 0.06, 3.3, 0.03, 0.12, 0.03, PI, 0, 0); } }
    b.a('box', rd, o.dx, 0.02, FZ + 0.6, 1.8, 0.03, 1.1);
    for (const x of [-5.5, 2.3]) { b.a('box', wh, x, 0.35, FZ + 0.6, 0.6, 0.7, 0.6); b.a('ico1', mt('#2f7d4f', { flat: 1 }), x, 0.95, FZ + 0.6, 0.36); for (let i = 0; i < 5; i++) b.a('ico', mt('#ff5a7a', { flat: 1 }), x + sin(i * 2.4) * 0.26, 1.0 + cos(i * 1.7) * 0.2, FZ + 0.6 + cos(i * 2.4) * 0.26, 0.08); }
  },
  peluqueria(b, o) {
    const s = silver(), rd = mt(o.C[2], { r: 0.5 }), bl = mt(o.C[1], { r: 0.5 }), wh = mt('#ffffff', { r: 0.6 }), bk = mt('#15151a', { r: 0.6 });
    toldo(b, [bl, wh, rd, wh], null, -2.6, 5.6, 3.62, 1.2, 16);
    for (let i = 0; i < 30; i++) for (let j = 0; j < 2; j++) b.a('box', (i + j) % 2 ? bk : wh, -5.8 + i * 0.4, 0.2 + j * 0.3, FZ + 0.012, 0.4, 0.3, 0.03);                 // damero
    // postes de barbero giratorios (franjas en hélice)
    for (const sd of [1, -1]) b.w(o.dx + sd * 1.48, 0, FZ + 0.35, 0, 0, 0, 1, () => {
      b.a('cyl', mt('#ffffff', { r: 0.3, e: 0.3, night: 1 }), 0, 1.75, 0, 0.14, 1.3, 0.14); b.a('cyl', s, 0, 1.05, 0, 0.17, 0.12, 0.17); b.a('cyl', s, 0, 2.45, 0, 0.17, 0.12, 0.17); b.a('dome', s, 0, 2.5, 0, 0.17, 0.14, 0.17); b.a('sph6', s, 0, 0.97, 0, 0.09); b.a('box', s, 0, 1.75, -0.2, 0.08, 0.1, 0.3);
      for (let k = 0; k < 2; k++) b.a(tube('pole' + k, Array.from({ length: 13 }, (_, i) => { const a = i * 0.9 + k * PI; return [cos(a) * 0.142, 1.15 + i * 0.1, sin(a) * 0.142]; }), 0.028, 4, false, 2), k ? mt(o.C[2], { r: 0.4, e: 0.35, night: 1 }) : mt('#2a55c4', { r: 0.4, e: 0.35, night: 1 }));
    });
    ICON.tijeras(b, o.ne, -1.6, o.sy, 1.05); ICON.peine(b, neon('#ff7a8c'), 1.7, o.sy - 0.05, 1.1);
    bulbs(b, neon('#ffffff'), -3.4, 3.4, o.sy + 0.82, FZ + 0.14, 14);
    // cabezas con pelucas y sillón en el escaparate
    b.a('box', wh, 3.6, 1.45, 3.3, 2.6, 0.05, 0.5);
    // tijeras gigantes en la azotea
    b.w(2.5, 6.9, 3.0, 0, 0, 0.0, 1, () => { for (const k of [1, -1]) { b.a('tor', rd, -1.3, k * 0.42, 0, 0.32, 0.32, 1.2); b.a('box', s, 0.35, -k * 0.1, k * 0.03, 2.7, 0.16, 0.04, 0, 0, -k * 0.2); } b.a('cyl', s, -0.15, 0, 0, 0.09, 0.14, 0.09, PI / 2, 0, 0); });
    for (const x of [1.4, 3.6]) b.a('cyl6', s, x, 6.25, 3.0, 0.04, 0.6, 0.04);
  },
  bazar(b, o) {
    const s = silver();
    const st = RB.map(c => mt(c, { r: 0.8 }));
    st.forEach((m, i) => { b.a('box', m, 0, 4.18 - i * 0.045, FZ + 0.012, 12, 0.045, 0.03); b.a('box', m, 0, 0.62 - i * 0.07, FZ + 0.012, 12, 0.07, 0.03); }); toldo(b, st, null, -5.6, -1.5, 3.62, 1.25, 6); toldo(b, st, null, 1.5, 5.6, 3.62, 1.25, 6);
    RB.forEach((c, i) => b.a('half', neon(c), o.dx, 2.96, FZ + 0.1, 1.72 - i * 0.14, 1.72 - i * 0.14, 0.45 + i * 0.05));                                             // arco arcoíris sobre la puerta
    ICON.corazon(b, o.ne, 0, o.sy + 0.12, 0.62);
    RB.forEach((c, i) => { b.a('half', neon(c), -2.3, o.sy - 0.45, FZ + 0.2, 0.95 - i * 0.11, 0.95 - i * 0.11, 0.38); b.a('half', neon(c), 2.3, o.sy - 0.45, FZ + 0.2, 0.95 - i * 0.11, 0.95 - i * 0.11, 0.38); });
    for (let i = 0; i < 24; i++) b.a(shapeGeo('tri', 0.1), st[i % 6], -5.75 + i * 0.5, 5.52 - sin(((i % 6) + 0.5) / 6 * PI) * 0.16, FZ + 0.08, 0.4, 0.42, 0.2);    // banderines
    // corazón gigante y mástiles con banderas en la azotea
    b.a(shapeGeo('heart', 0.35), mt('#ff5fa8', { r: 0.4, e: 0.45, night: 1 }), 0, 7.15, 2.6, 2.3, 2.3, 1); b.a('cyl6', s, 0, 6.1, 2.6, 0.07, 0.3, 0.07);
    [['progreso', -4.3], ['trans', 4.3]].forEach(([f, x]) => { b.a('cyl6', s, x, 7.0, 3.2, 0.04, 2.0, 0.04); b.a('sph6', gold(), x, 8.03, 3.2, 0.08); b.a(cloth('sflag', 8, 1, (u, v) => [u * 1.5, -v * 0.95 + sin(u * 6) * 0.05, sin(u * 7) * 0.09]), mt('#ffffff', { r: 0.8, ds: 1, map: flagTex(f), mk: 'flag' + f }), x + 0.04, 7.95, 3.2); });
    // globos y macetas de flores
    for (const sd of [1, -1]) RB.forEach((c, i) => { const x = sd * (1.55 + (i % 2) * 0.32), y = 1.5 + i * 0.3, z = FZ + 0.45 + (i % 3) * 0.14; b.a('sph', st[i], x, y, z, 0.2, 0.24, 0.2); b.a('cyl6', mt('#ffffff'), sd * 1.6, y / 2 - 0.05, z, 0.006, y - 0.2, 0.006, 0, 0, (x - sd * 1.6) / y * -1); });
    for (const x of [-5.4, 5.4]) { b.a('box', mt(o.C[1], { r: 0.7 }), x, 0.3, FZ + 0.6, 0.7, 0.6, 0.6); st.forEach((m, i) => b.a('ico', m, x + sin(i * 1.05) * 0.24, 0.72 + (i % 2) * 0.1, FZ + 0.6 + cos(i * 1.05) * 0.2, 0.14)); }
  },
};
