// GAYFOLK: Pride City — personajes jugables, peatones y «Sombras del odio».
// Todo procedural (geometrías + texturas de canvas perezosas). Sin efectos al importar.
// Convenciones: 1 u = 1 m, suelo en y=0, los personajes miran a +Z (su izquierda es +X).
// Los personajes son cuerpos orgánicos con esqueleto (SkinnedMesh): torso, brazos y piernas son
// superficies tubulares suaves con pesos de piel en las articulaciones; la ropa es otra capa con
// holgura propia. Cabeza, manos y calzado son mallas rígidas colgadas de los huesos.

export const SKINS = ['#f7d7c2', '#eab997', '#d49b72', '#b0764d', '#87583a', '#5a3a2a'];
export const HAIR_COLORS = ['#1b1512', '#4a2f1e', '#8a5a2b', '#dcb565', '#b5432a', '#ecebe6', '#ff5fa8', '#7fe3c0'];
export const OUTFIT_COLORS = ['#e63946', '#ff8c42', '#ffd23f', '#3bb273', '#2a9df4', '#7b4bd6', '#ff5fa8', '#f4f1ea', '#1d1d24', '#3d6fa5'];

// walk: {sway: contoneo de cadera, bounce: rebote vertical, stride: zancada, arms: braceo} (1 = neutro)
export const ROSTER = [
  { id: 'mike', build: 'mid', height: 1.80, skin: SKINS[1], eyes: '#5d7a4a',
    shape: { shW: 0.198, ch: 0.170, chF: 0.110, arm: 0.050 }, face: { jaw: 1.08 },
    hair: { style: 'cap', color: '#2a1c14', hat: '#131316' },
    top: { style: 'mesh', color: '#131316' }, bottom: { style: 'jeans', color: '#3d6fa5' },
    shoes: 'sneakers', extras: ['beard-short', 'tattoos'],
    walk: { sway: 0.9, bounce: 1.0, stride: 1.05, arms: 1.1 } },
  { id: 'reina', build: 'curvy', height: 1.83, skin: '#6f452e', eyes: '#3a2416',
    shape: { shW: 0.186, ch: 0.158, hip: 0.200, glu: 0.132, bust: 0.050, wa: 0.120, leg: 0.094 }, face: { jaw: 1.04, lips: 1.35 },
    hair: { style: 'wig', color: '#ff5fa8' },
    top: { style: 'dress', color: '#7b4bd6' }, bottom: { style: 'skirt', color: '#7b4bd6' },
    shoes: 'platforms', extras: ['lashes', 'earrings', 'lips', 'gloves', 'nails'],
    walk: { sway: 2.3, bounce: 0.7, stride: 1.1, arms: 0.55 } },
  { id: 'oso', build: 'broad', height: 1.95, skin: '#f0c4a8', eyes: '#5a7fa8', age: 46,
    face: { jaw: 1.16, nose: 1.15, brow: 1.3 },
    hair: { style: 'short', color: '#5a3a24' },
    top: { style: 'plaid', color: '#e63946' }, bottom: { style: 'jeans', color: '#2f4f7a' },
    shoes: 'boots', extras: ['beard-full', 'suspenders'],
    walk: { sway: 1.5, bounce: 0.6, stride: 0.9, arms: 0.8 } },
  { id: 'rita', build: 'mid', height: 1.68, skin: SKINS[3], eyes: '#2c1a10',
    shape: { shW: 0.186, ch: 0.166, bust: 0.016, hip: 0.172, wa: 0.142, arm: 0.049 }, face: { jaw: 1.08, brow: 1.2 },
    hair: { style: 'undercut', color: '#1b1512' },
    top: { style: 'leather', color: '#1d1d24' }, bottom: { style: 'jeans', color: '#23232b' },
    shoes: 'boots', extras: ['earrings'],
    walk: { sway: 0.6, bounce: 0.85, stride: 1.1, arms: 1.35 } },
  { id: 'vera', build: 'slim', height: 1.84, skin: '#c98d62', eyes: '#6a4a2a',
    shape: { bust: 0.030, hip: 0.160, glu: 0.106, shW: 0.176 }, face: { jaw: 0.98, lips: 1.2 },
    hair: { style: 'long', color: '#8a5a2b' },
    top: { style: 'longcoat', color: '#2a9df4' }, bottom: { style: 'trousers', color: '#f4f1ea' },
    shoes: 'ankle', extras: ['scarf', 'lips'],
    walk: { sway: 1.5, bounce: 0.7, stride: 1.08, arms: 0.7 } },
  { id: 'alex', build: 'slim', height: 1.72, skin: SKINS[5], eyes: '#241408',
    shape: { bust: 0.008 }, face: { jaw: 1.0, lips: 1.15 },
    hair: { style: 'crop', color: '#7fe3c0' },
    top: { style: 'overalls', color: '#ffd23f' }, bottom: { style: 'jeans', color: '#7b4bd6' },
    shoes: 'sneakers', extras: ['earrings'],
    walk: { sway: 0.8, bounce: 1.7, stride: 1.0, arms: 1.25 } },
  { id: 'noa', build: 'slim', height: 1.66, skin: '#dfae88', eyes: '#4a6a3a',
    shape: { shW: 0.178, hip: 0.156, wa: 0.126 }, face: { jaw: 1.02 },
    hair: { style: 'beanie', color: '#4a2f1e', hat: '#ff8c42' },
    top: { style: 'hoodie', color: '#3bb273' }, bottom: { style: 'shorts', color: '#1d1d24' },
    shoes: 'sneakers', extras: ['fuzz'],
    walk: { sway: 0.8, bounce: 1.25, stride: 0.95, arms: 0.6 } },
  { id: 'paca', build: 'soft', height: 1.55, skin: SKINS[0], eyes: '#5b7f95', age: 72,
    face: { jaw: 1.06, nose: 1.1 },
    hair: { style: 'bun', color: '#ecebe6' },
    top: { style: 'cardigan', color: '#ff5fa8' }, bottom: { style: 'midi', color: '#7b4bd6' },
    shoes: 'shoes', extras: ['glasses', 'fan', 'necklace'],
    walk: { sway: 1.2, bounce: 0.45, stride: 0.7, arms: 0.5 } },
  { id: 'carmen', build: 'curvy', height: 1.63, skin: SKINS[2], eyes: '#3a2414',
    shape: { bust: 0.046, hip: 0.186, wa: 0.118 }, face: { jaw: 0.98, lips: 1.3 },
    hair: { style: 'curly', color: '#3a2014' },
    top: { style: 'polka', color: '#d81e3a' }, bottom: { style: 'skirt', color: '#d81e3a' },
    shoes: 'heels', extras: ['lips', 'hoops', 'flower', 'lashes-soft'],
    walk: { sway: 1.9, bounce: 0.95, stride: 0.9, arms: 0.9 } },
  { id: 'bea', build: 'athletic', height: 1.75, skin: SKINS[4], eyes: '#2a1808',
    shape: { shW: 0.180, ch: 0.156, bust: 0.036, hip: 0.176, glu: 0.120, wa: 0.122, arm: 0.045 }, face: { jaw: 1.0, lips: 1.3 },
    hair: { style: 'afro', color: '#1b1512' },
    top: { style: 'bomber', color: '#d60270' }, bottom: { style: 'jeans', color: '#8fb0d6' },
    shoes: 'sneakers', extras: ['hoops', 'lips'],
    walk: { sway: 1.3, bounce: 1.3, stride: 1.1, arms: 1.1 } },
  { id: 'sam', build: 'athletic', height: 1.79, skin: '#a06c46', eyes: '#3c2a16',
    shape: { bust: 0.012, hip: 0.164 }, face: { jaw: 1.06 },
    hair: { style: 'buzz', color: '#efe3b4' },
    top: { style: 'track', color: '#ffd800' }, bottom: { style: 'track', color: '#ffd800' },
    shoes: { style: 'sneakers', color: '#7902aa' }, accent: '#7902aa', extras: ['sweatband'],
    walk: { sway: 0.6, bounce: 1.45, stride: 1.25, arms: 1.45 } },
  { id: 'ari', build: 'petite', height: 1.60, skin: '#f3ddd2', eyes: '#6f6a8a',
    face: { jaw: 0.94, lips: 0.95 },
    hair: { style: 'bob', color: '#17131c', tip: '#8a3fd0' },
    top: { style: 'sweater', color: '#17171c' }, bottom: { style: 'midi', color: '#4a4a55', tights: '#1d1d24' },
    shoes: 'chunky', extras: ['choker', 'lips-dark'],
    walk: { sway: 0.5, bounce: 0.55, stride: 0.8, arms: 0.4 } },
];

// ───────────────────────── cachés de módulo ─────────────────────────
let T = null;                       // referencia a THREE (se fija en cada build*)
const GEO = new Map(), MAT = new Map(), TEX = new Map(), RGB = new Map();

function geo(key, make) {
  let g = GEO.get(key);
  if (!g) { g = make(); GEO.set(key, g); }
  return g;
}
function namedMat(key, o) {
  let m = MAT.get(key);
  if (!m) { m = new T.MeshStandardMaterial(o); MAT.set(key, m); }
  return m;
}
// Materiales compartidos por todos los personajes: el color va por vértice.
const mMain = () => namedMat('main', { vertexColors: true, roughness: 0.82 });
const mGloss = () => namedMat('gloss', { vertexColors: true, roughness: 0.36, metalness: 0.12 });
const mHair = () => namedMat('hair', { vertexColors: true, roughness: 0.58, side: T.DoubleSide });
const mEye = () => namedMat('eye', { vertexColors: true, roughness: 0.12 });
const mMetal = () => namedMat('metal', { vertexColors: true, roughness: 0.3, metalness: 0.75 });

function canvasTex(key, w, h, draw, repeat) {
  let t = TEX.get(key);
  if (!t) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 4;
    if (repeat) t.repeat.set(repeat[0], repeat[1]);
    TEX.set(key, t);
  }
  return t;
}
function texMat(key, tex, o) {
  return namedMat('tx' + key, Object.assign({ map: tex, roughness: 0.8 }, o || {}));
}
function shade(hex, f) {            // f<0 oscurece, f>0 aclara
  const c = new T.Color(hex);
  if (f < 0) c.multiplyScalar(1 + f); else c.lerp(new T.Color('#ffffff'), f);
  return '#' + c.getHexString();
}
function tint(hex, f) { const c = new T.Color(hex).multiplyScalar(1 + f); return '#' + new T.Color(Math.min(1, c.r), Math.min(1, c.g), Math.min(1, c.b)).getHexString(); }
function mix(a, b, f) { return '#' + new T.Color(a).lerp(new T.Color(b), f).getHexString(); }
function rgb(hex) {                 // color lineal [r,g,b] para atributos de vértice
  let c = RGB.get(hex);
  if (!c) { const k = new T.Color(hex); c = [k.r, k.g, k.b]; RGB.set(hex, c); }
  return c;
}
function rng(seed) {                // mulberry32
  let a = (seed | 0) + 0x6d2b79f5;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const PI = Math.PI, TAU = PI * 2;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, f) => a + (b - a) * f;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const gauss = (x) => Math.exp(-x * x);
const wrapPi = (a) => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
const spow = (c, e) => (c < 0 ? -1 : 1) * Math.pow(Math.abs(c), e);

// Geometrías unidad (las Sombras usan las facetadas; los personajes, las suaves)
const gBox = () => geo('box', () => new T.BoxGeometry(1, 1, 1));
const gSph = () => geo('sph', () => new T.SphereGeometry(1, 7, 5));
const gSphLo = () => geo('sphlo', () => new T.SphereGeometry(1, 5, 3));
const gLimb = () => geo('limb', () => new T.CylinderGeometry(1, 0.78, 1, 6).translate(0, -0.5, 0)); // pivote arriba
const gCyl = () => geo('cyl', () => new T.CylinderGeometry(1, 1, 1, 8));
const gCone = () => geo('cone', () => new T.ConeGeometry(1, 1, 5));
const SPH_RES = [[5, 4], [8, 6], [12, 8], [16, 12], [5, 3]];
const sphG = (res) => geo('s' + res, () => new T.SphereGeometry(1, SPH_RES[res][0], SPH_RES[res][1]));

function add(parent, g, m, x, y, z, sx, sy, sz) {
  const o = new T.Mesh(g, m);
  o.position.set(x || 0, y || 0, z || 0);
  if (sx !== undefined) o.scale.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz);
  parent.add(o);
  return o;
}
function grp(parent, x, y, z) {
  const g = new T.Group();
  g.position.set(x || 0, y || 0, z || 0);
  if (parent) parent.add(g);
  return g;
}

// ───────────────────────── constructor de mallas ─────────────────────────
// Acumula vértices con color (y pesos de hueso si skinned) y devuelve una sola BufferGeometry.
const WHITE = [1, 1, 1];
class Mesher {
  constructor(skinned) {
    this.p = []; this.n = []; this.c = []; this.uv = []; this.ix = [];
    this.si = skinned ? [] : null; this.sw = skinned ? [] : null;
  }
  get nv() { return this.p.length / 3; }
  vert(x, y, z, col, u, v, w) {
    this.p.push(x, y, z); this.n.push(0, 0, 0); this.c.push(col[0], col[1], col[2]); this.uv.push(u, v);
    if (this.si) {
      let tot = 0;
      for (let i = 0; i < w.length && i < 4; i++) tot += w[i][1];
      for (let i = 0; i < 4; i++) { const e = w[i]; this.si.push(e ? e[0] : 0); this.sw.push(e ? e[1] / tot : 0); }
    }
  }
  // Superficie tubular. S(y, a, fila, f) → [x, y, z, máscara?, color?]; filas de arriba abajo.
  // a recorre 0..2π (0 = espalda, π = frente). Opciones: W (pesos), col, uv, capTop, capBottom, flip, a0/a1, fs.
  tube(S, rows, radial, o) {
    o = o || {};
    const base = this.nv, nr = rows.length, nc = radial + 1;
    const mask = new Float32Array(nr * nc);
    for (let k = 0; k < nr; k++) {
      const r = rows[k];
      const a0 = r.a0 !== undefined ? r.a0 : (o.a0 || 0), a1 = r.a1 !== undefined ? r.a1 : (o.a1 !== undefined ? o.a1 : TAU);
      for (let j = 0; j < nc; j++) {
        const f = o.fs ? o.fs[j] : j / radial, p = S(r.y, a0 + (a1 - a0) * f, r, f);
        mask[k * nc + j] = p[3] === undefined ? 1 : p[3];
        const uv = o.uv ? o.uv(f, p, r) : null;
        this.vert(p[0], p[1], p[2], p[4] || r.col || o.col || WHITE, uv ? uv[0] : f, uv ? uv[1] : 0, this.si ? o.W(p, r) : null);
      }
    }
    const closed = o.a0 === undefined && rows[0].a0 === undefined && !o.fs;
    const tris = [];
    for (let k = 0; k < nr - 1; k++) {
      if (rows[k + 1].cut) continue;
      for (let j = 0; j < radial; j++) {
        const a = k * nc + j, b = a + nc, c = b + 1, d = a + 1;
        if (mask[a] < 0 && mask[b] < 0 && mask[c] < 0 && mask[d] < 0) continue;
        tris.push(a, b, c, a, c, d);
      }
    }
    const cap = (k, top) => {         // tapa en abanico con vértice central
      let x = 0, y = 0, z = 0;
      for (let j = 0; j < radial; j++) { const i = (base + k * nc + j) * 3; x += this.p[i]; y += this.p[i + 1]; z += this.p[i + 2]; }
      const p = [x / radial, y / radial, z / radial], ci = this.nv - base, r = rows[k];
      const c0 = (base + k * nc) * 3;
      this.vert(p[0], p[1], p[2], [this.c[c0], this.c[c0 + 1], this.c[c0 + 2]], 0.5, 0, this.si ? o.W(p, r) : null);
      for (let j = 0; j < radial; j++) { const a = k * nc + j; if (top) tris.push(ci, a, a + 1); else tris.push(a, ci, a + 1); }
    };
    if (o.capTop) cap(0, true);
    if (o.capBottom) cap(nr - 1, false);
    // normales suaves acumuladas por cara
    const P = this.p, N = this.n;
    for (let i = 0; i < tris.length; i += 3) {
      let ia = base + tris[i], ib = base + tris[i + 1], ic = base + tris[i + 2];
      if (o.flip) { const t = ib; ib = ic; ic = t; }
      this.ix.push(ia, ib, ic);
      const ax = P[ia * 3], ay = P[ia * 3 + 1], az = P[ia * 3 + 2];
      const ux = P[ib * 3] - ax, uy = P[ib * 3 + 1] - ay, uz = P[ib * 3 + 2] - az;
      const vx = P[ic * 3] - ax, vy = P[ic * 3 + 1] - ay, vz = P[ic * 3 + 2] - az;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const q of [ia, ib, ic]) { N[q * 3] += nx; N[q * 3 + 1] += ny; N[q * 3 + 2] += nz; }
    }
    const weld = (a, b) => {
      a = (base + a) * 3; b = (base + b) * 3;
      for (let i = 0; i < 3; i++) { const s = N[a + i] + N[b + i]; N[a + i] = s; N[b + i] = s; }
    };
    if (closed) for (let k = 0; k < nr; k++) weld(k * nc, k * nc + radial);
    for (let k = 1; k < nr; k++) if (rows[k].cut && !rows[k].hard) for (let j = 0; j < nc; j++) weld((k - 1) * nc + j, k * nc + j);
    for (let i = base; i < this.nv; i++) {
      const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]);
      if (l > 1e-12) { N[i * 3] /= l; N[i * 3 + 1] /= l; N[i * 3 + 2] /= l; } else N[i * 3 + 1] = 1;
    }
  }
  // Añade una geometría transformada por la matriz m con un color plano.
  addGeo(g, m, col, W) {
    const base = this.nv, P = g.attributes.position, Nn = g.attributes.normal, U = g.attributes.uv;
    const v = new T.Vector3(), nm = new T.Matrix3().getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m);
      const p = [v.x, v.y, v.z];
      this.vert(p[0], p[1], p[2], col, U ? U.getX(i) : 0, U ? U.getY(i) : 0, this.si ? W(p) : null);
      v.fromBufferAttribute(Nn, i).applyMatrix3(nm).normalize();
      const k = (base + i) * 3; this.n[k] = v.x; this.n[k + 1] = v.y; this.n[k + 2] = v.z;
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.ix.push(base + g.index.getX(i));
    else for (let i = 0; i < P.count; i++) this.ix.push(base + i);
  }
  // Elipsoide (o cualquier geometría unidad g) colocado con posición, escala y giro.
  ell(col, x, y, z, sx, sy, sz, rx, ry, rz, res, W, g) {
    const m = new T.Matrix4().compose(new T.Vector3(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)),
      new T.Vector3(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz));
    this.addGeo(g || sphG(res === undefined ? 1 : res), m, col, W);
  }
  build() {
    if (!this.ix.length) return null;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2));
    if (this.si) {
      g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.si, 4));
      g.setAttribute('skinWeight', new T.Float32BufferAttribute(this.sw, 4));
    }
    g.setIndex(this.ix);
    return g;
  }
}
// Curva suave por puntos de control [[t, v1, v2, …], …] (t ascendente; Hermite).
function curve(pts) {
  const n = pts.length, m = pts[0].length - 1;
  return (t) => {
    if (t <= pts[0][0]) return pts[0].slice(1);
    if (t >= pts[n - 1][0]) return pts[n - 1].slice(1);
    let i = 0; while (pts[i + 1][0] < t) i++;
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
    const h = p2[0] - p1[0], u = (t - p1[0]) / h, u2 = u * u, u3 = u2 * u, out = [];
    for (let k = 1; k <= m; k++) {
      const m1 = (p2[k] - p0[k]) / (p2[0] - p0[0]) * h, m2 = (p3[k] - p1[k]) / (p3[0] - p1[0]) * h;
      out.push((2 * u3 - 3 * u2 + 1) * p1[k] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * p2[k] + (u3 - u2) * m2);
    }
    return out;
  };
}
// Filas de y0 a y1 (descendente) con paso ~st; ex(y) añade propiedades a cada fila.
function rowsOf(y0, y1, st, ex) {
  const n = Math.max(1, Math.round(Math.abs(y0 - y1) / st)), out = [];
  for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n; out.push(Object.assign({ y }, ex ? ex(y) : null)); }
  return out;
}
// Igual, pero cortando en las fronteras de color «bounds» para que las franjas queden nítidas.
function bandRows(y0, y1, st, colAt, bounds, ex) {
  const cuts = [y0].concat((bounds || []).filter(b => b < y0 - 1e-4 && b > y1 + 1e-4).sort((a, b) => b - a), [y1]);
  let out = [];
  for (let i = 0; i < cuts.length - 1; i++) {
    const col = colAt((cuts[i] + cuts[i + 1]) / 2);
    const seg = rowsOf(cuts[i], cuts[i + 1], st, (y) => Object.assign({ col }, ex ? ex(y) : null));
    if (i > 0) seg[0].cut = true;
    out = out.concat(seg);
  }
  return out;
}

// ───────────────────────── anatomía ─────────────────────────
// Figura de referencia de 1,80 m (≈7,5 cabezas). Radios en metros.
// shW: x de la articulación del hombro; ch/wa/hip: semianchos de pecho, cintura y cadera;
// *F/*B: fondo delante/detrás; glu: glúteo; bust, belly: volúmenes; arm/leg: radio de bíceps y muslo.
const BUILDS = {
  slim:     { shW: 0.174, ch: 0.148, chF: 0.092, chB: 0.092, wa: 0.118, waF: 0.078, waB: 0.078, hip: 0.150, hipF: 0.082, glu: 0.100, bust: 0, belly: 0, arm: 0.040, leg: 0.075, neck: 0.046, out: 0.11 },
  mid:      { shW: 0.192, ch: 0.166, chF: 0.104, chB: 0.100, wa: 0.137, waF: 0.090, waB: 0.086, hip: 0.162, hipF: 0.088, glu: 0.107, bust: 0, belly: 0, arm: 0.047, leg: 0.083, neck: 0.052, out: 0.14 },
  athletic: { shW: 0.198, ch: 0.170, chF: 0.110, chB: 0.104, wa: 0.130, waF: 0.086, waB: 0.084, hip: 0.158, hipF: 0.086, glu: 0.110, bust: 0, belly: 0, arm: 0.050, leg: 0.087, neck: 0.053, out: 0.16 },
  broad:    { shW: 0.226, ch: 0.208, chF: 0.136, chB: 0.124, wa: 0.204, waF: 0.150, waB: 0.118, hip: 0.200, hipF: 0.126, glu: 0.128, bust: 0, belly: 0.036, arm: 0.061, leg: 0.100, neck: 0.064, out: 0.24 },
  curvy:    { shW: 0.170, ch: 0.150, chF: 0.092, chB: 0.092, wa: 0.122, waF: 0.084, waB: 0.080, hip: 0.182, hipF: 0.094, glu: 0.124, bust: 0.040, belly: 0, arm: 0.043, leg: 0.090, neck: 0.045, out: 0.17 },
  soft:     { shW: 0.178, ch: 0.172, chF: 0.110, chB: 0.106, wa: 0.168, waF: 0.122, waB: 0.100, hip: 0.194, hipF: 0.112, glu: 0.124, bust: 0.046, belly: 0.022, arm: 0.051, leg: 0.092, neck: 0.050, out: 0.20 },
  petite:   { shW: 0.160, ch: 0.138, chF: 0.086, chB: 0.086, wa: 0.112, waF: 0.074, waB: 0.074, hip: 0.152, hipF: 0.080, glu: 0.100, bust: 0.022, belly: 0, arm: 0.037, leg: 0.073, neck: 0.042, out: 0.11 },
};
const HIP_Y = 0.95, TORSO_Y = 1.07, NECK_Y = 1.53, SH_Y = 1.445, HEAD_C = 0.15;
const THIGH = 0.44, SHIN = 0.43, FOOT_H = 0.08, UPPER = 0.30, FORE = 0.265;
const CHEST_Y = 1.335, HA = 0.079, HB = 0.119, HC = 0.1;      // semiejes de la cabeza
// índices de hueso
const B_HIPS = 0, B_TORSO = 1, B_HEAD = 2, B_ARM = { 1: 3, '-1': 6 }, B_LEG = { 1: 9, '-1': 12 };

const ARM_PROF = curve([[-0.60, 0.024], [-0.565, 0.0245], [-0.52, 0.0265], [-0.46, 0.0315], [-0.39, 0.0385], [-0.335, 0.040], [-0.30, 0.0372],
  [-0.27, 0.038], [-0.22, 0.0415], [-0.15, 0.047], [-0.1, 0.052], [-0.055, 0.052], [-0.022, 0.045], [0.0, 0.032], [0.013, 0.012]]);
// [radio, desplazamiento z del eje]
const LEG_PROF = curve([[-0.875, 0.034, 0], [-0.83, 0.034, -0.002], [-0.76, 0.039, -0.004], [-0.68, 0.049, -0.009], [-0.60, 0.056, -0.012],
  [-0.54, 0.054, -0.008], [-0.48, 0.051, 0], [-0.44, 0.053, 0.003], [-0.40, 0.055, 0.002], [-0.34, 0.061, 0.002], [-0.25, 0.071, 0.004],
  [-0.15, 0.081, 0.006], [-0.06, 0.086, 0.006], [0, 0.083, 0.004], [0.035, 0.066, 0], [0.062, 0.03, 0]]);

function makeBody(B) {
  const sT = B.shW * 1.0;
  const tp = curve([
    [0.845, 0.03, 0.03, 0.03],
    [0.865, B.hip * 0.6, B.hipF * 0.42, B.glu * 0.6],
    [0.90, B.hip * 0.93, B.hipF * 0.86, B.glu * 0.97],
    [0.94, B.hip, B.hipF, B.glu],
    [1.00, lerp(B.hip, B.wa, 0.45), lerp(B.hipF, B.waF, 0.4), lerp(B.glu, B.waB, 0.55)],
    [1.07, B.wa, B.waF, B.waB],
    [1.17, lerp(B.wa, B.ch, 0.5), lerp(B.waF, B.chF, 0.45), lerp(B.waB, B.chB, 0.5)],
    [1.27, B.ch * 0.98, B.chF * 0.97, B.chB],
    [1.34, B.ch, B.chF, B.chB],
    [1.395, Math.max(B.ch * 0.985, sT * 0.94), B.chF * 0.92, B.chB * 0.98],
    [1.435, sT, B.chF * 0.8, B.chB * 0.92],
    [1.468, B.shW * 0.97, 0.072, 0.084],
    [1.486, B.shW * 0.78, 0.066, 0.078],
    [1.502, B.shW * 0.55, 0.06, 0.072],
    [1.517, B.neck * 1.3, B.neck * 1.1, B.neck * 1.18],
    [1.545, B.neck, B.neck * 0.95, B.neck * 1.02],
    [1.63, B.neck * 0.96, B.neck * 0.92, B.neck],
  ]);
  // radios del torso (x, z) en el ángulo a, con busto, barriga y glúteos
  const R = (y, a) => {
    const t = tp(y), al = wrapPi(a - PI), cz = -Math.cos(a);
    let b = 0;
    if (B.bust) { const g = gauss((y - 1.305) / 0.06); if (g > 0.01) b += B.bust * g * (gauss((al - 0.42) / 0.36) + gauss((al + 0.42) / 0.36)); }
    if (B.belly && cz > 0) b += B.belly * gauss((y - 1.12) / 0.13) * Math.pow(cz, 1.3);
    const gl = gauss((y - 0.925) / 0.062);
    if (gl > 0.01) b += B.glu * 0.15 * gl * gauss((Math.abs(al) - 2.7) / 0.32);
    return [t[0] + b * 0.3, (cz > 0 ? t[1] : t[2]) + b];
  };
  const kLeg = B.leg / 0.083, hipX = B.hip * 0.55;
  // radios mínimos para tapar los muslos (faldas y prendas que caen sobre la cadera)
  const hipR = (y, a, extra) => {
    const r = R(Math.max(y, 0.935), a);
    if (y > 1.02) return r;
    const tr = LEG_PROF(Math.max(y, 0.62) - HIP_Y)[0] * kLeg + extra, f = ss(1.02, 0.97, y);
    return [Math.max(r[0], lerp(r[0], hipX + tr, f)), Math.max(r[1], lerp(r[1], tr * 1.14, f))];
  };
  const body = {
    B, R, hipX,
    // superficie del torso; fila: {infl: holgura, loose: caída suelta desde el pecho, yo: desplazamiento de y por ángulo}
    torsoS(y, a, row, f) {
      if (row.yo) y += row.yo(a);
      let r = R(y, a);
      const lo = row.loose || 0;
      if (lo && y < CHEST_Y) { const rc = R(CHEST_Y, a); r = [Math.max(r[0], lerp(r[0], rc[0], lo)), Math.max(r[1], lerp(r[1], rc[1], lo))]; }
      if (row.env !== undefined && y < 1.02) { const h = hipR(y, a, row.env); r = [Math.max(r[0], h[0]), Math.max(r[1], h[1])]; }
      let infl = row.infl || 0;
      if (row.edge !== undefined && (f === 0 || f === 1)) infl = row.edge;
      const e = y > 1.47 ? 1 : 0.87;
      return [spow(-Math.sin(a), e) * (r[0] + infl), y, spow(-Math.cos(a), e) * (r[1] + infl)];
    },
    // prenda que cuelga y se abre por debajo de yTop (faldas, vestidos, abrigos)
    flareS(yTop, yHem, fl, pw, wave) {
      return (y, a, row, f) => {
        if (y >= yTop) return body.torsoS(y, a, row, f);
        const g = Math.pow((yTop - y) / (yTop - yHem), pw || 1);
        const p = body.torsoS(yTop, a, row, f), r1 = hipR(y, a, 0.004), infl = row.infl || 0;
        let k = 1 + fl * g; if (wave) k *= 1 + wave[0] * g * Math.sin(a * wave[1]);
        const sx = -Math.sin(a), sz = -Math.cos(a);
        const x = p[0] * k, z = p[2] * k, x1 = spow(sx, 0.87) * (r1[0] + infl), z1 = spow(sz, 0.87) * (r1[1] + infl);
        return [Math.abs(x) > Math.abs(x1) ? x : x1, y, Math.abs(z) > Math.abs(z1) ? z : z1];
      };
    },
    armS(side) {
      const k = B.arm / 0.047, kf = 0.6 + 0.4 * k;
      return (y, a, row) => {
        const yr = y - SH_Y, r = ARM_PROF(yr)[0] * (yr > -0.3 ? k : lerp(kf, k, ss(-0.5, -0.3, yr))) + (row.infl || 0);
        return [side * B.shW - Math.sin(a) * r, y, -Math.cos(a) * r * 0.96];
      };
    },
    legS(side) {
      const k = B.leg / 0.083, kc = 0.55 + 0.45 * k;
      return (y, a, row) => {
        const yr = y - HIP_Y, pr = LEG_PROF(yr), kk = yr > -0.3 ? k : lerp(kc, k, ss(-0.62, -0.3, yr));
        const r = pr[0] * kk + (row.infl || 0);
        return [side * body.hipX - Math.sin(a) * r * 0.96, y, pr[1] - Math.cos(a) * r];
      };
    },
    torsoW(p) {
      const y = p[1], h = ss(1.50, 1.59, y);
      if (h > 0) return [[B_TORSO, 1 - h], [B_HEAD, h]];
      const t = ss(0.97, 1.16, y);
      return [[B_HIPS, 1 - t], [B_TORSO, t]];
    },
    armW(side) {
      const b = B_ARM[side];
      return (p) => {
        const d = SH_Y - p[1], w = ss(0.535, 0.58, d);
        if (w > 0) return [[b + 1, 1 - w], [b + 2, w]];
        const e = ss(0.245, 0.355, d);
        return [[b, 1 - e], [b + 1, e]];
      };
    },
    legW(side) {
      const b = B_LEG[side];
      return (p) => {
        const d = HIP_Y - p[1], w = ss(0.80, 0.88, d);
        if (w > 0) return [[b + 1, 1 - w], [b + 2, w]];
        const e = ss(0.37, 0.51, d);
        return [[b, 1 - e], [b + 1, e]];
      };
    },
    // faldas y faldones: siguen en parte a cada muslo
    skirtW(kmax) {
      return (p) => {
        const y = p[1];
        if (y > 0.97) return body.torsoW(p);
        const k = Math.min(kmax, (0.97 - y) / 0.12 * kmax), sx = clamp(p[0] / 0.05, -1, 1);
        return [[B_HIPS, 1 - k], [B_LEG[1], k * (0.5 + 0.5 * sx)], [B_LEG[-1], k * (0.5 - 0.5 * sx)]];
      };
    },
  };
  return body;
}

// ───────────────────────── texturas ─────────────────────────
function leaf(c, s) {
  c.beginPath(); c.moveTo(-s, 0); c.quadraticCurveTo(0, -s * 1.05, s, 0); c.quadraticCurveTo(0, s * 1.05, -s, 0); c.fill();
  c.beginPath(); c.moveTo(-s * 0.75, 0); c.lineTo(s * 0.75, 0); c.stroke();
}
function texLeaves() {      // gorra negra con hojas blancas
  return canvasTex('leaves', 512, 256, (c, w, h) => {
    c.fillStyle = '#131316'; c.fillRect(0, 0, w, h);
    const r = rng(7);
    c.fillStyle = '#f5f5f0'; c.strokeStyle = '#131316'; c.lineWidth = 2.5;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) {
      const x = i * 73 + (j % 2) * 36 + r() * 14 + 8, y = 30 + j * 64 + r() * 16, s = 24 + r() * 8;
      for (const dx of [0, w, -w]) { c.save(); c.translate(x + dx, y); c.rotate(r() * PI); leaf(c, s); c.restore(); }
    }
  });
}
function drawTattoos(c, pts, color, lw) {
  c.strokeStyle = color; c.fillStyle = color; c.lineWidth = lw || 3; c.lineCap = 'round';
  for (const [x, y, s, k] of pts) {
    c.save(); c.translate(x, y);
    if (k === 0) { c.beginPath(); c.arc(0, 0, s, 0, 6.3); c.stroke(); c.beginPath(); c.arc(0, 0, s * 0.35, 0, 6.3); c.fill(); }
    else if (k === 1) { for (let i = 0; i < 5; i++) { c.rotate(1.2566); c.beginPath(); c.ellipse(0, -s * 0.6, s * 0.28, s * 0.6, 0, 0, 6.3); c.fill(); } }
    else if (k === 2) { c.beginPath(); c.moveTo(-s, 0); c.quadraticCurveTo(-s * 0.4, -s, 0, 0); c.quadraticCurveTo(s * 0.4, -s, s, 0); c.stroke(); }
    else if (k === 3) { c.fillRect(-s, -3, s * 2, 6); }
    else { c.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? s * 0.45 : s, an = i * 0.6283 - 1.5708; c.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } c.closePath(); c.fill(); }
    c.restore();
  }
}
// Camiseta de rejilla de tirantes pintada sobre la piel con tatuajes de pecho. u: 0 espalda, .5 frente; v: 0.97→1.52 m.
function texMeshTank(skin) {
  return canvasTex('mesh' + skin, 512, 512, (c, w, h) => {
    c.fillStyle = skin; c.fillRect(0, 0, w, h);
    const Y = (m) => (1 - (m - 0.97) / 0.55) * h, ink = '#2c3a4a';
    drawTattoos(c, [[256, Y(1.325), 26, 1], [196, Y(1.36), 34, 2], [316, Y(1.36), 34, 2], [256, Y(1.27), 12, 0], [256, Y(1.395), 10, 4],
      [0, Y(1.40), 30, 1], [512, Y(1.40), 30, 1]], ink, 4);
    // silueta: cuerpo hasta la axila + peto y tirantes delante (x=256) y detrás (x=0/512)
    const shape = () => {
      c.beginPath();
      c.rect(-4, Y(1.30), w + 8, h);
      for (const cx of [256, 0, 512]) {
        const back = cx !== 256, nk = Y(back ? 1.42 : 1.36);
        c.moveTo(cx - 112, Y(1.30));
        c.quadraticCurveTo(cx - 108, Y(1.40), cx - 62, Y(1.535));
        c.lineTo(cx - 34, Y(1.535));
        c.quadraticCurveTo(cx - 34, nk, cx, nk);
        c.quadraticCurveTo(cx + 34, nk, cx + 34, Y(1.535));
        c.lineTo(cx + 62, Y(1.535));
        c.quadraticCurveTo(cx + 108, Y(1.40), cx + 112, Y(1.30));
        c.closePath();
      }
    };
    c.save(); shape(); c.clip();
    c.fillStyle = 'rgba(12,12,16,0.34)'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#0b0b0e'; c.lineWidth = 2.6;
    for (let i = -h; i < w + h; i += 16) {
      c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h, h); c.stroke();
      c.beginPath(); c.moveTo(i + h, 0); c.lineTo(i, h); c.stroke();
    }
    c.restore();
    c.strokeStyle = '#0b0b0e'; c.lineWidth = 7; c.lineJoin = 'round';
    for (const cx of [256, 0, 512]) {                 // ribetes de escote y sisas
      const back = cx !== 256, nk = Y(back ? 1.42 : 1.36);
      c.beginPath(); c.moveTo(cx - 34, Y(1.535)); c.quadraticCurveTo(cx - 34, nk, cx, nk); c.quadraticCurveTo(cx + 34, nk, cx + 34, Y(1.535)); c.stroke();
      c.beginPath(); c.moveTo(cx - 112, Y(1.30)); c.quadraticCurveTo(cx - 108, Y(1.40), cx - 62, Y(1.535)); c.stroke();
      c.beginPath(); c.moveTo(cx + 112, Y(1.30)); c.quadraticCurveTo(cx + 108, Y(1.40), cx + 62, Y(1.535)); c.stroke();
    }
    for (const x of [144, 368]) { c.beginPath(); c.moveTo(x, Y(1.30)); c.lineTo(x, Y(1.30)); c.stroke(); }
  });
}
function texTattooArm(skin) {
  return canvasTex('tatarm' + skin, 128, 256, (c, w, h) => {
    c.fillStyle = skin; c.fillRect(0, 0, w, h);
    const ink = '#2c3a4a';
    c.fillStyle = ink; c.fillRect(0, 70, w, 6); c.fillRect(0, 82, w, 3);
    drawTattoos(c, [[30, 36, 15, 1], [92, 40, 16, 0], [64, 118, 20, 2], [104, 136, 10, 4], [22, 150, 12, 0], [64, 176, 16, 1], [20, 206, 10, 3], [100, 210, 12, 2]], ink, 3);
    c.fillStyle = ink; c.fillRect(0, 226, w, 4);
  });
}
function texPlaid(color) {
  return canvasTex('plaid' + color, 64, 64, (c, w, h) => {
    c.fillStyle = color; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(0,0,0,0.42)'; c.fillRect(0, 0, 22, h); c.fillRect(0, 0, w, 22);
    c.fillStyle = 'rgba(0,0,0,0.30)'; c.fillRect(0, 0, 22, 22);
    c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(42, 0, 3, h); c.fillRect(0, 42, w, 3);
    c.fillStyle = 'rgba(255,220,90,0.5)'; c.fillRect(10, 0, 2, h); c.fillRect(0, 10, w, 2);
  });
}
function texSequins(color) {
  return canvasTex('seq' + color, 64, 64, (c, w, h) => {
    c.fillStyle = color; c.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const v = r();
      c.fillStyle = v > 0.72 ? 'rgba(255,255,255,0.85)' : v > 0.45 ? 'rgba(255,200,255,0.35)' : 'rgba(0,0,40,0.28)';
      c.beginPath(); c.arc(x * 8 + 4 + (y % 2) * 4, y * 8 + 4, 3.3, 0, 6.3); c.fill();
    }
  });
}
function texPolka(color) {
  return canvasTex('polka' + color, 64, 64, (c, w, h) => {
    c.fillStyle = color; c.fillRect(0, 0, w, h);
    c.fillStyle = '#fdfbf4';
    for (const [x, y] of [[16, 16], [48, 48], [-16, 48], [80, 16], [48, -16], [16, 80]]) { c.beginPath(); c.arc(x, y, 9.5, 0, 6.3); c.fill(); }
  });
}

// ───────────────────────── cabeza ─────────────────────────
// Forma de la cabeza: elipsoide con mandíbula estrechada, mentón adelantado y nuca recogida.
// Coordenadas relativas al centro de la cabeza. F = { jaw, chin }.
function headPt(dx, dy, dz, F) {
  let x = dx * HA, y = dy * HB, z = dz * HC;
  if (dy < 0) {
    const t = -dy;
    x *= 1 - (0.34 - 0.5 * (F.jaw - 1)) * Math.pow(t, 1.6);
    if (dz > 0) z *= 1 + 0.05 * t + 0.55 * t * t * t; else z *= 1 - 0.25 * t;
    y *= 0.97;
  } else if (dz < 0) z *= 1 + 0.06 * dy;
  return [x, y, z + 0.008];
}
function headNormal(q) {
  const nx = q[0] / (HA * HA), ny = q[1] / (HB * HB), nz = (q[2] - 0.008) / (HC * HC), l = Math.hypot(nx, ny, nz) || 1;
  return [nx / l, ny / l, nz / l];
}
// Punto de la cara en (x, y) (frente, z>0), separado «out» a lo largo de la normal.
function faceAt(F, x, y, out) {
  const dy = clamp(y / (HB * (y < 0 ? 0.97 : 1)), -0.99, 0.99);
  const tap = y < 0 ? 1 - (0.34 - 0.5 * (F.jaw - 1)) * Math.pow(-dy, 1.6) : 1;
  const dx = clamp(x / (HA * tap), -0.99, 0.99), dz = Math.sqrt(Math.max(0, 1 - dx * dx - dy * dy));
  const q = headPt(dx, dy, dz, F), n = headNormal(q), o = out || 0;
  return [q[0] + n[0] * o, q[1] + n[1] * o, q[2] + n[2] * o, n];
}
const headS = (F) => (dy, a) => { const sr = Math.sqrt(Math.max(0, 1 - dy * dy)); return headPt(-Math.sin(a) * sr, dy, -Math.cos(a) * sr, F); };
const polarRows = (n, from, to) => { const out = []; for (let k = 0; k <= n; k++) out.push({ y: Math.cos(lerp(from || 0, to === undefined ? PI : to, k / n)) }); return out; };

// Cáscara sobre la cabeza (pelo). Filas t∈[0,1]: de la coronilla a la línea de nacimiento; t∈(1,2]: pelo que cuelga.
// o: {color, front, fw, ear, nape, th, top, noise, nf, hang, hfw, spread, back, wave, streak, tip, frontFn, line, edge}
function shell(M, F, o, nr, radial) {
  const base = rgb(o.color), tip = o.tip ? rgb(o.tip) : null, hfw = o.hfw || 1.0;
  const line = o.line || ((aa, al) => lerp(lerp(o.frontFn ? o.frontFn(al) : o.front, o.ear, ss(o.fw - 0.18, o.fw + 0.12, aa)), o.nape, ss(1.7, 2.15, aa)));
  const S = (t, a) => {
    const al = wrapPi(a - PI), aa = Math.abs(al), hanging = o.hang && aa > hfw;
    const tt = Math.min(t, 1), d = Math.cos(tt * Math.acos(clamp(line(aa, al), -0.98, 0.98))), hf = hanging ? Math.max(0, t - 1) : 0;
    const sr = Math.sqrt(Math.max(0, 1 - d * d)), q = headPt(-Math.sin(a) * sr, d, -Math.cos(a) * sr, F), n = headNormal(q);
    const edge = hanging ? 1 : ss(0, o.edge || 0.16, 1 - tt);
    let th = (typeof o.th === 'function' ? o.th(aa, d, al) : o.th) * edge + (o.top || 0) * Math.pow(Math.max(0, d), 1.5);
    if (o.noise) th += o.noise * Math.sin(al * o.nf + d * 5) * Math.sin(d * o.nf * 1.3 + al * 2) * edge;
    const m = t > 1 && !hanging ? -1 : 1;
    if (m < 0) th = -0.006;
    let x = q[0] + n[0] * th, y = q[1] + n[1] * th, z = q[2] + n[2] * th;
    if (hf > 0) {
      const L = typeof o.hang === 'function' ? o.hang(aa, al) : o.hang;
      let sp = 1 + (o.spread || 0) * Math.sin(hf * PI * 0.5) + (o.wave ? o.wave * Math.sin(hf * 10 + al * 7) * hf : 0);
      sp *= 1 - 0.4 * ss(0.8, 1, hf);                               // puntas recogidas
      x *= sp; z = z * sp - (o.back || 0) * hf; y -= L * hf;
    }
    const tone = 1 + (o.streak || 0) * Math.sin(al * 23 + Math.sin(al * 7 + d * 2) * 3) - 0.12 * hf;
    let c = [base[0] * tone, base[1] * tone, base[2] * tone];
    if (tip && hf > 0) { const k = ss(0.45, 0.9, hf); c = [lerp(c[0], tip[0], k), lerp(c[1], tip[1], k), lerp(c[2], tip[2], k)]; }
    return [x, y, z, m, c];
  };
  const rows = [], nh = o.hang ? Math.max(3, Math.round(nr * 0.55)) : 0;
  for (let k = 0; k <= nr; k++) rows.push({ y: k / nr });
  for (let k = 1; k <= nh; k++) rows.push({ y: 1 + k / nh });
  M.tube(S, rows, radial, { capBottom: !!o.hang });
}

function buildHead(cfg, cheap) {
  const F = Object.assign({ jaw: 1, nose: 1, brow: 1, lips: 1 }, cfg.face), ex = cfg.extras;
  const M = new Mesher(false), E = new Mesher(false), H = new Mesher(false), X = new Mesher(false);   // piel, ojos, pelo, metal
  const skin = rgb(cfg.skin), skinD = rgb(shade(cfg.skin, -0.14)), skinDD = rgb(shade(cfg.skin, -0.42));
  const hairCol = cfg.hair.color, st = cfg.hair.style;
  const dyed = new T.Color(hairCol).getHSL({}).s > 0.55 || st === 'wig' || st === 'buzz';
  const natural = dyed ? (new T.Color(cfg.skin).getHSL({}).l < 0.5 ? '#1b1512' : '#3a2a1e') : hairCol;
  const brow = rgb(shade(natural, hairCol === '#ecebe6' ? -0.25 : -0.3));
  const res = cheap ? 0 : 1;

  M.tube(headS(F), polarRows(cheap ? 8 : 13), cheap ? 10 : 18, { col: skin });

  // ── ojos, párpados, cejas ──
  const iris = rgb(cfg.eyes || (new T.Color(cfg.skin).getHSL({}).l < 0.55 ? '#2c1a10' : '#5a3a22'));
  const lash = ex.includes('lashes') ? 2 : ex.includes('lashes-soft') || ex.includes('lips') ? 1 : 0;
  const lidCol = ex.includes('lashes') ? rgb('#35c8dc') : ex.includes('lips-dark') ? rgb(mix(cfg.skin, '#3a2a4a', 0.55)) : skinD;
  for (const s of [1, -1]) {
    const e = faceAt(F, s * 0.0305, 0.004, 0), n = e[3], ry = s * 0.2;
    const at = (o, dx, dy) => [e[0] + n[0] * o + (dx || 0) * s, e[1] + n[1] * o + (dy || 0), e[2] + n[2] * o];
    let p = at(-0.0042);
    E.ell(rgb('#f1ede6'), p[0], p[1], p[2], 0.0162, 0.0098, 0.0080, 0, ry, 0, res);
    p = at(0.0018, -0.0006);
    E.ell(iris, p[0], p[1], p[2], 0.0072, 0.0072, 0.0032, 0, ry, 0, res);
    p = at(0.0042, -0.0006);
    E.ell(rgb('#0b0908'), p[0], p[1], p[2], 0.0034, 0.0034, 0.0016, 0, ry, 0, 0);
    if (!cheap) { p = at(0.0056, 0.0022, 0.0022); E.ell(rgb('#ffffff'), p[0], p[1], p[2], 0.0013, 0.0013, 0.0008, 0, 0, 0, 0); }
    p = at(0.0002, 0, 0.0108);                                                      // párpado superior
    M.ell(lidCol, p[0], p[1], p[2], 0.0176, 0.0042, 0.0088, 0.15, ry, s * 0.03, 0);
    p = at(0.0034, 0, 0.0076);                                                      // línea de pestañas
    M.ell(rgb('#15100e'), p[0], p[1], p[2], 0.0170 + lash * 0.001, 0.0012 + lash * 0.0006, 0.0052, 0.1, ry, s * 0.03, 0);
    if (lash === 2) { p = at(0.002, 0.016, 0.008); M.ell(rgb('#15100e'), p[0], p[1], p[2], 0.008, 0.0016, 0.004, 0, ry, s * 0.5, 0); }
    p = at(-0.0012, 0, -0.0094);                                                    // párpado inferior
    M.ell(skin, p[0], p[1], p[2], 0.0150, 0.0040, 0.0075, 0, ry, 0, 0);
    const b = faceAt(F, s * 0.033, 0.0262, 0.0018);                                 // ceja
    M.ell(brow, b[0], b[1], b[2], 0.0190, 0.0034 * F.brow, 0.0050, -0.25, s * 0.42, s * 0.07, 0);
    if (!cheap || true) {                                                           // orejas
      M.ell(skin, s * HA * 0.985, -0.006, -0.002, 0.0075, 0.027, 0.0155, 0, s * 0.35, s * 0.08, 0);
      if (!cheap) M.ell(skinD, s * (HA * 0.985 + 0.0045), -0.004, 0.001, 0.003, 0.017, 0.009, 0, s * 0.35, s * 0.08, 0);
    }
  }
  // ── nariz ──
  const ns = F.nose;
  let p = faceAt(F, 0, -0.012, 0.0015);
  M.ell(skin, p[0], p[1], p[2], 0.0078 * ns, 0.021, 0.0105, -0.22, 0, 0, 0);
  p = faceAt(F, 0, -0.0345, 0.0105 * ns);
  M.ell(skin, p[0], p[1], p[2], 0.0102 * ns, 0.0088, 0.0105 * ns, 0, 0, 0, res);
  for (const s of [1, -1]) {
    p = faceAt(F, s * 0.0105 * ns, -0.038, 0.0035);
    M.ell(skin, p[0], p[1], p[2], 0.0066 * ns, 0.0056, 0.0075, 0, 0, 0, 0);
    if (!cheap) { p = faceAt(F, s * 0.0058, -0.0425, 0.0068); M.ell(skinDD, p[0], p[1], p[2], 0.003, 0.0014, 0.003, 0, 0, 0, 0); }
  }
  // ── boca ──
  const bearded = ex.includes('beard-short') || ex.includes('beard-full');
  const lipHex = ex.includes('lips') ? (ex.includes('lashes') ? '#e0105a' : '#b8263f') : ex.includes('lips-dark') ? '#5a2440' : mix(cfg.skin, '#a8484a', 0.42);
  const lip = rgb(lipHex), lf = F.lips, mo = ex.includes('beard-full') ? 0.013 : bearded ? 0.0045 : 0;
  const sm = 0.16 * (F.smile === undefined ? 1 : F.smile), lipL = rgb(shade(lipHex, 0.08)), lipD = rgb(shade(lipHex, -0.6));
  for (const s of [1, -1]) {                                                         // dos mitades: sonrisa suave
    p = faceAt(F, s * 0.0085, -0.0602, 0.001 + mo);
    M.ell(lip, p[0], p[1], p[2], 0.0122, 0.0040 * lf, 0.0060, 0, s * 0.2, s * sm, res);
    p = faceAt(F, s * 0.0072, -0.0690, 0.0006 + mo);
    M.ell(lipL, p[0], p[1], p[2], 0.0105, 0.0050 * lf, 0.0064, 0, s * 0.2, s * sm, res);
    p = faceAt(F, s * 0.0095, -0.0640, 0.0032 + mo);
    M.ell(lipD, p[0], p[1], p[2], 0.0115, 0.0010, 0.0036, 0, s * 0.2, s * sm * 1.3, 0);
    p = faceAt(F, s * 0.0212, -0.0612, 0.0004 + mo);                                 // comisura
    M.ell(lipD, p[0], p[1], p[2], 0.0030, 0.0011, 0.003, 0, s * 0.4, s * 0.7, 0);
  }
  // ── barba ──
  if (bearded) {
    const full = ex.includes('beard-full'), c = rgb(full ? tint(natural, 0.1) : mix(cfg.skin, natural, 0.72));
    const lineB = (aa) => lerp(-0.43, 0.05, ss(0.5, 1.5, aa));                       // límite superior (dy)
    const S = (t, a) => {
      const al = wrapPi(a - PI), aa = Math.abs(al), dy = lerp(lineB(aa), -0.995, t), sr = Math.sqrt(Math.max(0, 1 - dy * dy));
      const q = headPt(-Math.sin(a) * sr, dy, -Math.cos(a) * sr, F), n = headNormal(q);
      const th = (full ? 0.012 + 0.024 * ss(-0.45, -0.9, dy) * ss(1.5, 0.6, aa) : 0.0036) * ss(0, full ? 0.12 : 0.2, t) * ss(1.75, 1.45, aa) - 0.0005;
      const drop = full ? 0.034 * ss(-0.55, -1, dy) * ss(1.3, 0.4, aa) : 0;
      const tone = 1 + (full ? 0.14 : 0.05) * Math.sin(al * 19 + dy * 9);
      return [q[0] + n[0] * th, q[1] + n[1] * th - drop, q[2] + n[2] * th, 1, [c[0] * tone, c[1] * tone, c[2] * tone]];
    };
    const rows = [], nb = cheap ? 5 : 9;
    for (let k = 0; k <= nb; k++) rows.push({ y: k / nb });
    H.tube(S, rows, cheap ? 10 : 20, { a0: PI - 1.75, a1: PI + 1.75 });
    if (full) for (const s of [1, -1]) {                                              // bigote
      p = faceAt(F, s * 0.012, -0.0535, 0.008);
      H.ell(c, p[0], p[1], p[2], 0.0145, 0.0062, 0.0075, 0, s * 0.3, -s * 0.3, res);
    }
  }
  if (ex.includes('fuzz')) {                                                          // bigotillo y perilla incipientes
    const c = rgb(mix(cfg.skin, natural, 0.32));
    for (const s of [1, -1]) { p = faceAt(F, s * 0.011, -0.0525, 0.0008); M.ell(c, p[0], p[1], p[2], 0.011, 0.0032, 0.004, 0, s * 0.25, -s * 0.2, 0); }
    p = faceAt(F, 0, -0.09, -0.0008); M.ell(c, p[0], p[1], p[2], 0.011, 0.007, 0.005, 0.5, 0, 0, 0);
  }
  // ── complementos de cabeza ──
  if (ex.includes('glasses')) {
    const fr = rgb('#b0203a'), ring = geo('rim', () => new T.TorusGeometry(1, 0.11, 5, 14));
    for (const s of [1, -1]) {
      p = faceAt(F, s * 0.0315, 0.002, 0.0125);
      X.ell(fr, p[0], p[1], p[2], 0.0185, 0.0165, 0.0185, 0, s * 0.16, 0, 0, null, ring);
      X.ell(fr, s * 0.066, 0.004, 0.045, 0.0016, 0.0022, 0.05, 0, s * 0.13, 0, 0, null, gBox());
    }
    p = faceAt(F, 0, 0.006, 0.0135);
    X.ell(fr, p[0], p[1], p[2], 0.016, 0.0022, 0.002, 0, 0, 0, 0, null, gBox());
  }
  const gold = rgb('#ffcf4a');
  if (ex.includes('earrings')) for (const s of [1, -1]) X.ell(gold, s * (HA + 0.003), -0.036, 0.0, 0.0065, 0.0065, 0.0065, 0, 0, 0, res);
  if (ex.includes('hoops')) for (const s of [1, -1]) X.ell(gold, s * (HA + 0.004), -0.052, 0.0, 0.021, 0.021, 0.021, 0, PI / 2 + s * 0.25, 0, 0, null, geo('hoop', () => new T.TorusGeometry(1, 0.09, 4, 14)));

  const hat = buildHair(H, F, cfg, cheap);
  return { M, E, H, X, hat, F };
}

// Pelo con volumen. Devuelve, si procede, una malla aparte para la gorra con textura.
function buildHair(H, F, cfg, cheap) {
  const st = cfg.hair.style, col = cfg.hair.color, hat = cfg.hair.hat || '#1d1d24';
  const nr = cheap ? 6 : 10, rad = cheap ? 10 : 20, res = cheap ? 0 : 1, res2 = cheap ? 1 : 2;
  const c = rgb(col), cl = rgb(tint(col, 0.4)), cd = rgb(shade(col, -0.2));
  const base = { color: col, front: 0.60, fw: 1.02, ear: 0.16, nape: -0.42, th: 0.011, streak: 0.07 };
  const sh = (o) => shell(H, F, Object.assign({}, base, o), nr, rad);
  let extra = null;
  switch (st) {
    case 'bald': break;
    case 'buzz': sh({ th: 0.0045, front: 0.63, ear: 0.2, streak: 0.04 }); break;
    case 'short': sh({ th: 0.0105, top: 0.007, front: cfg.age > 40 ? 0.7 : 0.62, noise: 0.002, nf: 9 }); break;
    case 'crop':                      // rizo corto arriba, lados degradados
      sh({ th: (aa, d) => 0.004 + 0.012 * ss(0.3, 0.7, d), top: 0.03, noise: 0.011, nf: 15, front: 0.6, ear: 0.22, streak: 0.14 });
      break;
    case 'undercut': {                // lados rapados + tupé con volumen peinado a un lado
      shell(H, F, Object.assign({}, base, { color: mix(cfg.skin, col, 0.62), th: 0.0028, front: 0.62, ear: 0.2, streak: 0.03 }), nr, rad);
      shell(H, F, Object.assign({}, base, { line: (aa, al) => 0.5 + 0.1 * Math.cos(al) - 0.1 * ss(0.3, 1.3, al) * (al > 0 ? 1 : 0), th: 0.016, top: 0.02, streak: 0.12 }), nr, rad);
      H.ell(c, 0.018, 0.118, 0.052, 0.058, 0.03, 0.05, -0.35, 0, -0.35, res2);
      H.ell(cl, 0.04, 0.112, 0.07, 0.036, 0.022, 0.034, -0.5, 0, -0.6, res);
      break;
    }
    case 'cap': {                     // gorra de hojas + pelo corto por debajo
      sh({ th: 0.006, front: 0.66, ear: 0.18 });
      extra = new Mesher(false);
      const ln = (al) => 0.34 + 0.1 * Math.cos(al);
      const S = (t, a) => {
        const al = wrapPi(a - PI), d = Math.cos(Math.min(t, 1) * Math.acos(ln(al))), sr = Math.sqrt(Math.max(0, 1 - d * d));
        const q = headPt(-Math.sin(a) * sr, d, -Math.cos(a) * sr, F), n = headNormal(q), th = t > 1 ? -0.002 : 0.014 + 0.012 * ss(0.3, 0.85, d);
        return [q[0] + n[0] * th, q[1] + n[1] * th + 0.004, q[2] + n[2] * th];
      };
      const rows = [], nc = cheap ? 5 : 8;
      for (let k = 0; k <= nc; k++) rows.push({ y: k / nc });
      rows.push({ y: 1.01 });
      extra.tube(S, rows, rad, { uv: (f, p) => [p[0] * 3.2 + 0.5, p[2] * 6.4 + 0.5] });
      const hc = rgb(hat), v = faceAt(F, 0, 0.062, 0.0);                             // visera
      H.ell(hc, 0, v[1] - 0.002, v[2] + 0.05, 0.08, 0.0055, 0.072, 0.22, 0, 0, res2);
      H.ell(hc, 0, HB + 0.027, 0.006, 0.011, 0.006, 0.011, 0, 0, 0, 0);
      break;
    }
    case 'beanie': {
      sh({ th: 0.008, front: 0.6, ear: 0.14 });
      H.ell(c, 0.02, 0.066, HC * 0.9, 0.042, 0.016, 0.018, 0.2, 0, -0.25, res);        // flequillo que asoma
      const hc = rgb(hat), hd = rgb(shade(hat, -0.2)), ln = (al) => 0.24 + 0.2 * Math.cos(al);
      const S = (rib) => (t, a, row) => {
        const al = wrapPi(a - PI), l = ln(al), d = rib ? lerp(l + 0.26, l, t) : Math.cos(t * Math.acos(l + 0.1)), sr = Math.sqrt(Math.max(0, 1 - d * d));
        const q = headPt(-Math.sin(a) * sr, d, -Math.cos(a) * sr, F), n = headNormal(q);
        const th = rib ? (row.th === undefined ? 0.025 : row.th) : 0.015 + 0.03 * Math.pow(Math.max(0, d), 3), up = rib ? 0 : Math.max(0, d);
        const k = 1 + 0.5 * Math.sin(al * 18) * (rib ? 0.12 : 0.02), cc = rib ? hd : hc;
        return [q[0] + n[0] * th, q[1] + n[1] * th + 0.03 * up * up, q[2] + n[2] * th - 0.03 * up * up * up, 1, [cc[0] * k, cc[1] * k, cc[2] * k]];
      };
      const rows = [], nc = cheap ? 5 : 8;
      for (let k = 0; k <= nc; k++) rows.push({ y: k / nc });
      H.tube(S(false), rows, rad);
      H.tube(S(true), [{ y: 0, th: 0.012 }, { y: 0.04 }, { y: 0.5 }, { y: 0.96 }, { y: 1, th: 0 }], rad);
      break;
    }
    case 'long':                      // melena larga y lisa con raya al lado
      sh({ th: 0.017, top: 0.006, frontFn: (al) => 0.66 - 0.3 * ss(-0.1, 0.95, al) - 0.1 * ss(0.2, -0.9, al), fw: 1.0, ear: 0, nape: 0, hfw: 0.92, hang: (aa) => 0.3 + 0.04 * ss(1.2, 2.6, aa), spread: 0.14, back: 0.012, wave: 0.03, streak: 0.14 });
      H.ell(cl, 0.03, 0.098, 0.062, 0.05, 0.018, 0.04, -0.5, 0, -0.5, res);
      break;
    case 'bob':                       // melena corta recta con flequillo
      sh({ th: 0.02, top: 0.004, front: 0.2, fw: 0.96, ear: 0, nape: 0, hfw: 0.9, hang: 0.105, spread: 0.1, streak: 0.1, tip: cfg.hair.tip, edge: 0.05 });
      break;
    case 'curly': {                   // melena rizada con mucho volumen
      sh({ th: 0.034, top: 0.012, noise: 0.013, nf: 11, front: 0.56, fw: 0.98, ear: 0.05, nape: 0.05, hfw: 0.9, hang: 0.25, spread: 0.55, wave: 0.12, back: 0.02, streak: 0.16 });
      const r = rng(5);
      for (let i = 0; i < (cheap ? 6 : 14); i++) {
        const al = (r() * 2 - 1) * 2.2, y = -0.02 - r() * 0.2, rr = 0.118 + (0.02 - y) * 0.22;
        const s = Math.abs(al) < 1 ? (al < 0 ? -1.15 : 1.15) : al;
        H.ell(r() > 0.5 ? cl : (r() > 0.5 ? c : cd), Math.sin(s) * rr, y, Math.cos(s) * rr * 0.9 - 0.012, 0.034 + r() * 0.014, 0.036 + r() * 0.014, 0.034, r(), r(), r(), 0);
      }
      break;
    }
    case 'afro':
      sh({ th: 0.07, top: 0.03, noise: 0.008, nf: 17, front: 0.5, fw: 1.0, ear: 0.0, nape: -0.5, streak: 0.1 });
      break;
    case 'bun':
      sh({ th: 0.012, top: 0.004, front: 0.6, ear: 0.1, nape: -0.5, streak: 0.12 });
      H.ell(c, 0, 0.118, -0.058, 0.043, 0.038, 0.043, 0, 0, 0, res2);
      H.ell(cl, 0, 0.128, -0.058, 0.03, 0.03, 0.036, 0.4, 0.5, 0, res);
      H.ell(rgb('#7b4bd6'), 0, 0.096, -0.05, 0.03, 0.009, 0.03, -0.5, 0, 0, res);
      break;
    case 'ponytail':
      sh({ th: 0.012, front: 0.6, ear: 0.08, nape: -0.5, streak: 0.12 });
      H.ell(c, 0, 0.07, -0.115, 0.026, 0.03, 0.03, 0, 0, 0, res);
      H.ell(c, 0, -0.035, -0.142, 0.03, 0.105, 0.032, -0.2, 0, 0, res2);
      H.ell(cl, 0, -0.13, -0.15, 0.02, 0.05, 0.022, 0.1, 0, 0, res);
      break;
    case 'wig': {                     // peluca enorme de drag
      sh({ th: 0.05, top: 0.085, noise: 0.012, nf: 6, front: 0.5, fw: 0.98, ear: 0.1, nape: 0.1, hfw: 0.9, hang: 0.34, spread: 0.5, wave: 0.08, back: 0.02, streak: 0.22 });
      const lm = rgb(tint(col, 0.2));
      for (const s of [1, -1]) {
        H.ell(lm, s * 0.15, -0.2, -0.01, 0.06, 0.06, 0.06, 0, 0, 0, res);
        H.ell(c, s * 0.135, -0.27, 0.03, 0.05, 0.05, 0.05, 0, 0, 0, res);
        H.ell(cd, s * 0.09, -0.3, -0.09, 0.07, 0.06, 0.06, 0, 0, 0, res);
      }
      break;
    }
  }
  const ex = cfg.extras;
  if (ex.includes('flower')) {        // clavel en el pelo
    const r = rgb('#e8203f'), rd = rgb('#b01430');
    H.ell(r, 0.086, 0.06, 0.066, 0.026, 0.024, 0.02, 0, 0.9, 0, res);
    H.ell(rd, 0.094, 0.062, 0.076, 0.014, 0.014, 0.012, 0, 0.9, 0, res);
    H.ell(rgb('#2f8a4a'), 0.07, 0.04, 0.07, 0.016, 0.006, 0.01, 0, 0.6, 0.8, 0);
  }
  if (ex.includes('sweatband')) {
    const bc = rgb(cfg.accent || '#7902aa');
    const S = (dy, a) => { const sr = Math.sqrt(1 - dy * dy), q = headPt(-Math.sin(a) * sr, dy, -Math.cos(a) * sr, F), n = headNormal(q); return [q[0] + n[0] * 0.007, q[1] + n[1] * 0.007, q[2] + n[2] * 0.007]; };
    H.tube(S, [{ y: 0.6 }, { y: 0.5 }, { y: 0.4 }], rad, { col: bc });
  }
  return extra;
}

// ───────────────────────── manos y calzado ─────────────────────────
// Mano en el espacio del hueso de la muñeca (cuelga hacia −y, palma hacia el cuerpo, pulgar al frente).
function buildHand(M, side, col, cheap, nail) {
  const res = cheap ? 0 : 1;
  M.ell(col, 0, -0.012, 0, 0.021, 0.03, 0.026, 0, 0, 0, 0);                                // muñeca
  M.ell(col, -side * 0.002, -0.05, 0.002, 0.0135, 0.044, 0.037, 0, 0, 0, res);              // palma
  const seg = (x, y, z, th, len, r) => {              // falange curvada hacia la palma; devuelve su extremo
    const dx = -side * Math.sin(th), dy = -Math.cos(th);
    M.ell(col, x + dx * len / 2, y + dy * len / 2, z, r, len * 0.62, r, 0, 0, -side * th, 4);
    return [x + dx * len, y + dy * len];
  };
  if (cheap) {
    M.ell(col, -side * 0.008, -0.108, -0.002, 0.012, 0.042, 0.033, 0, 0, -side * 0.3, 0);
  } else {
    const Z = [0.0265, 0.009, -0.0085, -0.025], L = [0.037, 0.041, 0.038, 0.03], Rr = [0.0084, 0.0088, 0.0084, 0.0074], Y0 = [-0.084, -0.089, -0.086, -0.079];
    for (let i = 0; i < 4; i++) {
      const c1 = 0.2 + i * 0.05, e = seg(0, Y0[i], Z[i], c1, L[i], Rr[i]);
      const t = seg(e[0], e[1], Z[i], c1 + 0.5, L[i] * 0.92, Rr[i] * 0.9);
      if (nail) M.ell(nail, t[0] + side * 0.003, t[1] + 0.004, Z[i], 0.005, 0.009, 0.0062, 0, 0, -side * (c1 + 0.5), 0);
    }
  }
  // pulgar
  M.ell(col, -side * 0.006, -0.05, 0.038, 0.0105, 0.026, 0.0115, -0.55, 0, 0, 0);
  M.ell(col, -side * 0.009, -0.078, 0.052, 0.0092, 0.02, 0.0098, -0.25, 0, 0, 0);
}

const SHOES = {
  sneakers:  { col: '#f4f1ea', lift: 0, sole: '#ffffff' },
  shoes:     { col: '#5a2f3c', lift: 0.004, sole: '#2a1a1e', plain: 1 },
  boots:     { col: '#17171c', lift: 0.02, sole: '#0c0c10', shaft: 0.17, gloss: 1, plain: 1 },
  ankle:     { col: '#3a2233', lift: 0.035, sole: '#1a1016', shaft: 0.07, gloss: 1, plain: 1, heel: 0.02 },
  chunky:    { col: '#17171c', lift: 0.05, sole: '#0c0c10', shaft: 0.15, gloss: 1, plain: 1 },
  platforms: { col: '#ff3d9a', lift: 0.125, plat: 0.045, heel: 0.016, gloss: 1, high: 1 },
  heels:     { col: '#c81e3a', lift: 0.07, plat: 0.008, heel: 0.008, gloss: 1, high: 1, pump: 1 },
  none:      { col: null, lift: 0 },
};
// Zapato (o pie descalzo) en el espacio del hueso del tobillo; el suelo queda en y = −(FOOT_H + lift).
function buildShoe(M, side, sp, colHex, skinHex, accentHex, cheap) {
  const col = rgb(colHex || skinHex), skin = rgb(skinHex), lift = sp.lift, ground = -(FOOT_H + lift), rad = cheap ? 6 : 10;
  const bare = !colHex;
  const soleT = sp.high ? 0 : (bare ? 0 : 0.022 + lift);
  const prof = curve([[-0.072, 0.012, 0.03], [-0.062, 0.031, 0.066], [-0.035, 0.038, 0.08], [0, 0.04, 0.082], [0.04, 0.043, 0.068], [0.08, 0.047, 0.052],
    [0.12, 0.048, 0.042], [0.155, 0.043, 0.036], [0.178, 0.031, 0.028], [0.188, 0.012, 0.012]]);
  const floor = (z) => sp.high ? lerp(-FOOT_H, ground + sp.plat + 0.004, ss(-0.04, 0.1, z)) : ground + soleT;
  const toe = side * 0.1, ct = Math.cos(toe), sn = Math.sin(toe);
  const rot = (x, y, z) => [x * ct + z * sn, y, z * ct - x * sn];
  const zs = cheap ? [-0.072, -0.058, -0.02, 0.04, 0.1, 0.15, 0.178, 0.188] : [-0.072, -0.062, -0.035, 0, 0.04, 0.08, 0.12, 0.155, 0.178, 0.188];
  const S = (z, a) => {
    const pr = prof(z), cx = -Math.sin(a), cz = -Math.cos(a), fl = floor(z);
    const top = sp.high ? pr[1] * 0.78 : pr[1];
    return rot(spow(cx, 0.75) * pr[0], fl + (cz > 0 ? Math.pow(cz, 0.75) * top : cz * 0.008), z);
  };
  const white = rgb('#fdfdf8'), acc = rgb(accentHex || '#e63946');
  const rows = [];
  for (const z of zs) {
    let c = col;
    if (sp.pump && z > -0.03 && z < 0.085) c = skin;
    if (!sp.plain && !sp.high && !bare && z > 0.15) c = white;
    const row = { y: z, col: c };
    if (rows.length && rows[rows.length - 1].col !== c) { rows.push({ y: z, col: rows[rows.length - 1].col }); row.cut = true; row.hard = true; }
    rows.push(row);
  }
  M.tube(S, rows, rad, { capTop: true, capBottom: true });
  if (soleT || sp.plat) {                               // suela
    const sc = rgb(sp.sole || colHex), t0 = sp.high ? 0.02 : -0.076, t1 = 0.192;
    const SS = (z, a) => {
      const zz = clamp(z, -0.07, 0.186), pr = prof(zz), cx = -Math.sin(a), cz = -Math.cos(a);
      const w = (pr[0] + 0.004) * (z < -0.07 || z > 0.186 ? 0.55 : 1);
      return rot(spow(cx, 0.5) * w, cz > 0 ? floor(zz) + 0.006 : ground, z);
    };
    const sr = []; const n = cheap ? 4 : 6;
    for (let i = 0; i <= n; i++) sr.push({ y: lerp(t0, t1, i / n), col: sc });
    M.tube(SS, sr, rad, { capTop: true, capBottom: true });
  }
  if (sp.heel) {                                        // tacón
    const hr = sp.heel, top = -FOOT_H + 0.004;
    const SH = (y, a) => { const r = lerp(hr * 0.75, hr * 1.5, (y - ground) / (top - ground)); return rot(-Math.sin(a) * r, y, -0.05 - Math.cos(a) * r); };
    M.tube(SH, [{ y: top }, { y: ground }], 6, { col: rgb(sp.sole || colHex), capBottom: true });
  }
  if (!sp.plain && !sp.high && !bare && !cheap) {       // cordones y banda lateral
    let q = rot(0, floor(0) + 0.066, 0.055); M.ell(white, q[0], q[1], q[2], 0.018, 0.008, 0.034, 0.42, toe, 0, 0);
    for (const s of [1, -1]) { q = rot(s * 0.041, floor(0) + 0.03, 0.05); M.ell(acc, q[0], q[1], q[2], 0.004, 0.012, 0.04, 0, toe, 0, 0); }
  }
}

// ───────────────────────── prendas ─────────────────────────
// inf: holgura; lo: caída suelta; hem: bajo (y); sl: fin de manga (y relativa al hombro; 0 = sin manga);
// open: semiabertura frontal (rad); inner: color de la prenda interior; rib: puños y bajo elásticos.
const LONG = -0.558;
const TOPS = {
  tee:      { inf: 0.008, lo: 0.5, hem: 0.955, sl: -0.17, scoop: 0.02 },
  tank:     { inf: 0.006, lo: 0.3, hem: 0.97, sl: 0, tank: 1 },
  shirt:    { inf: 0.009, lo: 0.6, hem: 0.94, sl: LONG, collar: 1, placket: 1 },
  plaid:    { inf: 0.011, lo: 0.7, hem: 0.935, sl: -0.2, collar: 1, placket: 1, tex: 'plaid', roll: 1 },
  mesh:     { inf: 0.002, lo: 0, hem: 1.0, sl: 0, tex: 'mesh', tuck: 1 },
  hoodie:   { inf: 0.02, lo: 0.95, hem: 0.925, sl: LONG, rib: 1, hood: 1, pocket: 1 },
  sweater:  { inf: 0.026, lo: 1, hem: 0.875, sl: -0.605, scoop: 0.03, slInf: 0.024 },
  leather:  { inf: 0.018, lo: 0.75, hem: 0.99, sl: LONG, open: 0.2, inner: '#f4f1ea', gloss: 1, lapel: 1 },
  bomber:   { inf: 0.03, lo: 1, hem: 1.0, sl: LONG, rib: 1, zip: 1, ribCollar: 1 },
  track:    { inf: 0.014, lo: 0.85, hem: 0.965, sl: LONG, rib: 1, zip: 1, high: 1, stripe: 1 },
  cardigan: { inf: 0.015, lo: 0.9, hem: 0.915, sl: LONG, open: 0.17, inner: '#fff6da', buttons: 1 },
  longcoat: { inf: 0.02, lo: 0.9, hem: 0.5, sl: LONG, open: 0.14, inner: '#ffd9e8', lapel: 1, flare: 0.22, flareTop: 0.97 },
  overalls: { inf: 0.008, lo: 0.4, hem: 1.05, sl: -0.17, scoop: 0.02, bib: 1, tuck: 1 },
  dress:    { inf: 0.005, lo: 0, hem: 0.6, sl: 0, top: 1.385, flare: 0.12, flareTop: 0.92, tex: 'seq', dress: 1 },
  polka:    { inf: 0.007, lo: 0.1, hem: 0.5, sl: -0.085, scoop: 0.075, top: 1.48, flare: 1.0, flareTop: 1.07, pw: 0.8, wave: [0.05, 10], tex: 'polka', dress: 1 },
};
const BOTTOMS = {
  jeans:    { inf: 0.007, end: -0.862, wide: 0.004, belt: 1 },
  trousers: { inf: 0.01, end: -0.858, wide: 0.012 },
  wide:     { inf: 0.012, end: -0.85, wide: 0.045 },
  track:    { inf: 0.013, end: -0.852, wide: 0.004, stripe: 1, rib: 1 },
  shorts:   { inf: 0.016, end: -0.3, wide: 0.01 },
  skirt:    { hem: 0.5, flare: 0.45 },
  mini:     { hem: 0.66, flare: 0.22 },
  midi:     { hem: 0.36, flare: 0.5, wave: [0.035, 12] },
};

function normCfg(cfg) {
  cfg = Object.assign({}, cfg);
  cfg.skin = cfg.skin || SKINS[2];
  cfg.hair = Object.assign({ style: 'short', color: HAIR_COLORS[0] }, cfg.hair);
  cfg.top = Object.assign({ style: 'tee', color: OUTFIT_COLORS[7] }, cfg.top);
  cfg.bottom = Object.assign({ style: 'jeans', color: OUTFIT_COLORS[9] }, cfg.bottom);
  cfg.extras = (cfg.extras || []).slice();
  let st = 'sneakers', sc = null;                       // shoes: estilo, color '#rrggbb' o {style, color}
  if (typeof cfg.shoes === 'string') { if (cfg.shoes[0] === '#') sc = cfg.shoes; else st = cfg.shoes; }
  else if (cfg.shoes) { st = cfg.shoes.style || st; sc = cfg.shoes.color || null; }
  if (cfg.shoeColor) sc = cfg.shoeColor;
  if (!SHOES[st]) st = 'sneakers';
  cfg._shoe = { style: st, color: sc };
  return cfg;
}

export function buildCharacter(THREE, cfg) {
  T = THREE;
  cfg = normCfg(cfg);
  const cheap = !!cfg.cheap, bare = !!cfg.bare, ex = bare ? (cfg.extras = cfg.extras.filter(e => /beard|fuzz|lips|lashes/.test(e))) : cfg.extras;
  if (bare && (cfg.hair.style === 'cap' || cfg.hair.style === 'beanie')) cfg.hair.style = 'short';
  const B = Object.assign({}, BUILDS[cfg.build] || BUILDS.mid, cfg.shape);
  const body = makeBody(B), R = body.R;
  const ts = bare ? null : (TOPS[cfg.top.style] ? cfg.top.style : 'tee'), top = ts ? TOPS[ts] : null;
  const isDress = !!(top && top.dress);
  const bs = bare || isDress ? null : (BOTTOMS[cfg.bottom.style] ? cfg.bottom.style : 'jeans'), bot = bs ? BOTTOMS[bs] : null;
  const tc = cfg.top.color, bc = cfg.bottom.color, skinHex = cfg.skin, skin = rgb(skinHex);
  const shoeSt = bare ? 'none' : cfg._shoe.style, shoe = SHOES[shoeSt], shoeHex = bare ? null : (cfg._shoe.color || shoe.col);
  const lift = shoe.lift;

  // ── escala: la cabeza encoge o crece menos que el cuerpo, como en las personas ──
  const height = cfg.height || 1.75, sc = cfg.scale || 1;
  let s = height / 1.8, hs = 1;
  for (let i = 0; i < 4; i++) { hs = 1.06 * Math.pow(s, -0.55); s = height / (NECK_Y + (HEAD_C + HB) * hs); }

  // ── esqueleto ──
  const group = new T.Group();
  const root = grp(group); root.scale.setScalar(s * sc);
  const bone = (parent, x, y, z) => { const b = new T.Bone(); b.position.set(x, y, z); parent.add(b); return b; };
  const hips = bone(root, 0, HIP_Y, 0), torso = bone(hips, 0, TORSO_Y - HIP_Y, 0), head = bone(torso, 0, NECK_Y - TORSO_Y, 0);
  head.scale.setScalar(hs);
  const mkArm = (sd) => { const a = bone(torso, sd * B.shW, SH_Y - TORSO_Y, 0), f = bone(a, 0, -UPPER, 0), h = bone(f, 0, -FORE, 0); return [a, f, h]; };
  const mkLeg = (sd) => { const l = bone(hips, sd * body.hipX, 0, 0), sh = bone(l, 0, -THIGH, 0), f = bone(sh, 0, -SHIN, 0); return [l, sh, f]; };
  const [armL, foreL, handL] = mkArm(1), [armR, foreR, handR] = mkArm(-1);
  const [legL, shinL, footL] = mkLeg(1), [legR, shinR, footR] = mkLeg(-1);
  const bones = [hips, torso, head, armL, foreL, handL, armR, foreR, handR, legL, shinL, footL, legR, shinR, footR];
  group.updateMatrixWorld(true);
  const skeleton = new T.Skeleton(bones);

  // ── mallas con piel: principal, brillante y con textura ──
  const main = new Mesher(true), gloss = new Mesher(true), TX = new Map();
  const texM = (key, makeMat) => { let e = TX.get(key); if (!e) { e = { m: new Mesher(true), mat: makeMat() }; TX.set(key, e); } return e.m; };
  const RT = cheap ? 10 : 16, RA = cheap ? 6 : 8, RG = cheap ? 7 : 9, st = cheap ? 0.085 : 0.055;
  const TW = body.torsoW;
  const skW = isDress ? body.skirtW(top.flare < 0.3 ? 1 : 0.8) : bot && bot.hem ? body.skirtW(bot.flare < 0.3 ? 1 : 0.8) : null;
  const dark = (hex, f) => rgb(shade(hex, f === undefined ? -0.22 : f));

  // Colores de la prenda superior por altura (franjas)
  let topBounds = [], topCol = () => rgb(tc);
  if (ts === 'bomber') {             // rosa, morado y azul
    const c1 = rgb(tc), c2 = rgb('#9b4f96'), c3 = rgb('#0038a8');
    topBounds = [1.345, 1.265]; topCol = (y) => y > 1.345 ? c1 : y > 1.265 ? c2 : c3;
  } else if (ts === 'sweater') {     // negro con franjas gris, blanca y morada
    const c0 = rgb(tc), c1 = rgb('#a3a3a3'), c2 = rgb('#f4f1ea'), c3 = rgb('#800080');
    topBounds = [1.325, 1.28, 1.235, 1.19]; topCol = (y) => y > 1.325 ? c0 : y > 1.28 ? c1 : y > 1.235 ? c2 : y > 1.19 ? c3 : c0;
  }
  const ribCol = top && top.rib ? dark(ts === 'bomber' ? '#1d1d24' : ts === 'track' ? (cfg.accent || '#7902aa') : tc, ts === 'bomber' || ts === 'track' ? 0 : -0.2) : null;
  const topMesher = !top ? null : top.gloss ? gloss
    : top.tex === 'plaid' ? texM('plaid' + tc, () => texMat('plaid' + tc, texPlaid(tc)))
    : top.tex === 'seq' ? texM('seq' + tc, () => texMat('seq' + tc, texSequins(tc), { emissive: new T.Color(tc), emissiveIntensity: 0.3, metalness: 0.45, roughness: 0.35 }))
    : top.tex === 'polka' ? texM('polka' + tc, () => texMat('polka' + tc, texPolka(tc), { roughness: 0.7 }))
    : top.tex === 'mesh' ? texM('mesh' + skinHex, () => texMat('mesh' + skinHex, texMeshTank(skinHex), { roughness: 0.75 }))
    : main;
  const topUV = !top || !top.tex ? null
    : top.tex === 'mesh' ? (f, p, r) => [f, (r.y + (r.yv || 0) - 0.97) / 0.55]
    : top.tex === 'plaid' ? (f, p) => [f * 7, p[1] * 9]
    : top.tex === 'polka' ? (f, p) => [f * 9, p[1] * 8.5]
    : (f, p) => [f * 8, p[1] * 10];
  const tInf = (y) => top.inf * (y > 1.455 ? lerp(1, 0.6, ss(1.455, 1.5, y)) : 1) * (top.rib && y < top.hem + 0.045 ? 0.6 : 1);
  const tLoose = (y) => top.lo * (top.rib && y < top.hem + 0.045 ? 0.6 : 1) * (isDress && top.flareTop > 1 ? ss(1.0, 1.2, y) : 1);
  const textured = top && top.tex;
  const tcol = (c) => textured ? WHITE : c;

  // ── torso: piel ──
  const skinBot = bare ? 0.845 : ts === 'mesh' ? 2 : top.top ? 1.33 : (top.tank || top.scoop > 0.04) ? 1.26 : top.open ? 1.44 : 1.455;
  if (bare) {                         // cuerpo base con ropa interior neutra pintada
    const g = rgb('#b9bcc4');
    main.tube(body.torsoS, bandRows(1.63, 0.845, st, (y) => (y < 1.02 || (y < 1.385 && y > 1.25)) ? g : skin, [1.385, 1.25, 1.02], (y) => ({ infl: y < 1.02 || (y < 1.385 && y > 1.25) ? 0.003 : 0 })), RT, { W: TW, capBottom: true });
  } else if (skinBot < 2) main.tube(body.torsoS, rowsOf(1.63, skinBot, st, (y) => ({ infl: skinBot > 1.4 && y < 1.5 ? -0.005 : 0 })), RT, { W: TW, col: skin });
  else main.tube(body.torsoS, rowsOf(1.63, 1.5, st), RT, { W: TW, col: skin });

  // ── torso: prenda superior ──
  const neckTop = top ? (top.top || (top.high ? 1.545 : 1.5)) : 0;
  if (top) {
    const hem = top.tuck ? Math.max(top.hem, 1.0) : top.hem;
    const S = top.flare !== undefined ? body.flareS(top.flareTop, hem, top.flare, top.pw, top.wave) : bot && bot.hem ? body.flareS(1.085, bot.hem, bot.flare, 0.85, bot.wave) : body.torsoS;
    const env = bot && !bot.hem && !top.tuck ? bot.inf + 0.008 : undefined;
    const W = skW || TW;
    const gap = (y) => top.open * (1 + 2.6 * ss(1.2, 1.5, y)) * (top.flare !== undefined ? 1 + 0.5 * ss(0.95, 0.6, y) : 1);
    const exRow = (y) => {
      const r = { infl: tInf(y), loose: tLoose(y), env };
      if (top.open) { const g = gap(y); r.a0 = PI + g; r.a1 = 3 * PI - g; r.edge = 0.006; }
      if (top.scoop && y > neckTop - 0.075) { const k = (y - (neckTop - 0.075)) / 0.075; r.yo = (a) => -top.scoop * k * Math.pow(Math.max(0, -Math.cos(a)), 2); }
      if (top.tank && y > 1.3) {       // tirantes: el borde superior sube en los hombros y baja en escote y sisas
        const k = (y - 1.3) / (neckTop - 1.3);
        r.yo = (a) => { const aa = Math.abs(wrapPi(a - PI)), strap = Math.max(ss(0.42, 0.62, aa) * ss(1.0, 0.82, aa), ss(PI - 1.0, PI - 0.82, aa) * ss(PI - 0.42, PI - 0.62, aa)); return -k * (1 - strap) * (aa < 0.6 ? 0.125 : aa > PI - 0.6 ? 0.085 : 0.185); };
      }
      return r;
    };
    let rows;
    if (ts === 'mesh') rows = rowsOf(1.515, hem, st, (y) => ({ infl: 0.0025 }));
    else rows = bandRows(neckTop, hem, st, (y) => tcol(ribCol && y < top.hem + 0.045 ? ribCol : topCol(y)), topBounds.concat(top.rib ? [top.hem + 0.045] : []), exRow);
    const fs = top.open ? [0, 0.012].concat(Array.from({ length: RT - 3 }, (_, i) => (i + 1) / (RT - 2)), [0.988, 1]) : undefined;
    if (!top.tuck && !top.flare && !(bot && bot.hem)) rows.push({ y: hem, infl: 0.001, loose: 0, col: tcol(dark(tc, -0.4)), a0: rows[rows.length - 1].a0, a1: rows[rows.length - 1].a1 });
    topMesher.tube(S, rows, RT, { W, uv: topUV, fs });
    if (top.flare !== undefined) {     // forro: la misma falda vista desde dentro
      const inner = rows.filter(r => r.y < 0.9).map(r => Object.assign({}, r, { col: dark(tc, -0.45), infl: r.infl - 0.003, cut: false }));
      if (inner.length > 1) main.tube(S, inner, RT, { W, flip: true, fs });
    }
    if (top.inner || top.bib) {        // prenda interior (camiseta) bajo chaquetas y petos
      const ic = top.bib ? rgb(tc) : rgb(top.inner);
      if (top.inner) main.tube(body.torsoS, rowsOf(1.5, 0.99, st, (y) => ({ infl: 0.002, loose: 0.25, yo: y > 1.43 ? (a) => -0.02 * (y - 1.43) / 0.07 * Math.pow(Math.max(0, -Math.cos(a)), 2) : undefined })), RT, { W: TW, col: ic });
    }
    // cuello
    const ring = (y0, y1, i0, i1, col, a0, a1, m) => (m || main).tube(body.torsoS, [{ y: y0, infl: i0 * 0.4 }, { y: y0, infl: i0, cut: true }, { y: y1, infl: i1 }, { y: y1, infl: 0.002 }], RT, { W: TW, col, a0, a1 });
    if (top.collar) ring(1.548, 1.498, 0.016, 0.03, tcol(dark(tc, -0.12)), PI + 0.35, 3 * PI - 0.35, topMesher === main ? main : topMesher);
    if (top.ribCollar) ring(1.535, 1.495, 0.014, 0.02, ribCol);
    if (top.high) ring(1.575, 1.535, 0.012, 0.016, ribCol, PI + 0.12, 3 * PI - 0.12);
    if (top.hood) {
      ring(1.53, 1.49, 0.018, 0.03, rgb(tc));
      main.ell(rgb(tc), 0, 1.455, -B.chB - 0.03, 0.095, 0.085, 0.05, 0.25, 0, 0, cheap ? 1 : 2, TW);
      for (const sd of [1, -1]) main.ell(rgb('#f4f1ea'), sd * 0.03, 1.4, R(1.4, PI)[1] + top.inf + 0.004, 0.004, 0.05, 0.004, 0.1, 0, sd * 0.06, 0, TW);
    }
    // parches sobre la prenda: franja de superficie entre ángulos (respecto al frente)
    const patch = (y0, y1, al0, al1, infl, col, m, n) => {
      const f0 = typeof al0 === 'function' ? al0 : () => al0, f1 = typeof al1 === 'function' ? al1 : () => al1;
      (m || main).tube(body.torsoS, rowsOf(y0, y1, st, (y) => ({ infl: tInf(y) + infl, loose: tLoose(y), a0: PI + f0(y), a1: PI + f1(y) })), n || 2, { W: TW, col, a0: 0 });
    };
    if (top.pocket) patch(1.13, 1.0, -0.6, 0.6, 0.005, dark(tc, -0.14), main, 5);
    if (top.zip) patch(neckTop, top.hem, -0.02, 0.02, 0.003, rgb(ts === 'track' ? (cfg.accent || '#7902aa') : '#c9ccd4'), main, 1);
    if (top.placket && !textured) patch(1.49, top.hem, -0.03, 0.03, 0.002, dark(tc, -0.1), main, 1);
    if (top.placket) for (let i = 0; i < 5; i++) { const y = 1.44 - i * 0.1; main.ell(rgb('#f4f1ea'), 0, y, body.torsoS(y, PI, { infl: tInf(y), loose: tLoose(y) })[2] + 0.002, 0.006, 0.006, 0.003, 0, 0, 0, 0, TW); }
    if (top.lapel) for (const sd of [1, -1]) {
      const m = top.gloss ? gloss : main, lc = top.gloss ? rgb(shade(tc, 0.1)) : dark(tc, -0.16);
      patch(1.5, 1.2, (y) => sd > 0 ? gap(y) - 0.01 : -gap(y) - 0.32 * ss(1.18, 1.4, y), (y) => sd > 0 ? gap(y) + 0.32 * ss(1.18, 1.4, y) : -gap(y) + 0.01, 0.006, lc, m, 2);
    }
    if (top.open && top.lapel) ring(1.528, 1.49, 0.014, 0.03, top.gloss ? rgb(shade(tc, 0.1)) : dark(tc, -0.16), PI + 0.75, 3 * PI - 0.75, top.gloss ? gloss : main);
    if (top.buttons) for (let i = 0; i < 4; i++) { const y = 1.2 - i * 0.075, q = body.torsoS(y, PI - gap(y) - 0.06, { infl: tInf(y) + 0.003, loose: tLoose(y) }); main.ell(rgb('#ffd23f'), q[0], q[1], q[2], 0.008, 0.008, 0.004, 0, 0, 0, 0, TW); }
    if (top.gloss && top.open) patch(1.3, 0.99, (y) => gap(y) + 0.03, (y) => gap(y) + 0.05, 0.003, rgb('#c9ccd4'), main, 1);
    if (ts === 'track') {              // emblema: anillo morado en el pecho
      const q = body.torsoS(1.34, PI + 0.42, { infl: tInf(1.34) + 0.002 });
      main.ell(rgb(cfg.accent || '#7902aa'), q[0], q[1], q[2], 0.024, 0.024, 0.024, 0, 0.4, 0, 0, TW, geo('emb', () => new T.TorusGeometry(1, 0.22, 4, 14)));
    }
    if (top.bib) {                     // peto con tirantes
      const dc = rgb(bc), dk = dark(bc, -0.18);
      patch(1.37, 1.06, (y) => -lerp(0.62, 0.42, ss(1.08, 1.36, y)), (y) => lerp(0.62, 0.42, ss(1.08, 1.36, y)), 0.007, dc, main, 6);
      patch(1.3, 1.2, -0.22, 0.22, 0.011, dk, main, 3);
      patch(1.2, 1.06, PI - 0.7, PI + 0.7, 0.007, dc, main, 6);
      for (const sd of [1, -1]) {
        patch(1.492, 1.33, (y) => sd * lerp(0.36, 0.62, ss(1.34, 1.49, y)) - 0.075, (y) => sd * lerp(0.36, 0.62, ss(1.34, 1.49, y)) + 0.075, 0.011, dc, main, 1);
        patch(1.492, 1.16, (y) => PI - sd * lerp(0.3, 0.62, ss(1.2, 1.49, y)) - 0.075, (y) => PI - sd * lerp(0.3, 0.62, ss(1.2, 1.49, y)) + 0.075, 0.011, dc, main, 1);
        const q = body.torsoS(1.35, PI + sd * 0.37, { infl: tInf(1.35) + 0.014 });
        main.ell(rgb('#ffcf4a'), q[0], q[1], q[2], 0.011, 0.011, 0.005, 0, sd * 0.3, 0, 0, TW);
      }
    }
  }
  if (ex.includes('suspenders')) for (const sd of [1, -1]) {
    const cS = rgb('#1d1d24'), inf = (y) => tInf(y) + 0.005;
    main.tube(body.torsoS, rowsOf(1.49, 1.07, st, (y) => ({ infl: inf(y), loose: tLoose(y), a0: PI + sd * lerp(0.4, 0.6, ss(1.3, 1.49, y)) - 0.07, a1: PI + sd * lerp(0.4, 0.6, ss(1.3, 1.49, y)) + 0.07 })), 1, { W: TW, col: cS, a0: 0 });
    main.tube(body.torsoS, rowsOf(1.49, 1.07, st, (y) => ({ infl: inf(y), loose: tLoose(y), a0: -sd * lerp(0.12, 0.6, ss(1.1, 1.49, y)) - 0.07, a1: -sd * lerp(0.12, 0.6, ss(1.1, 1.49, y)) + 0.07 })), 1, { W: TW, col: cS, a0: 0 });
  }
  if (ex.includes('scarf')) {
    const a = rgb('#ff7eb6'), w = rgb('#f4f1ea');
    main.tube(body.torsoS, [{ y: 1.59, infl: 0.004 }, { y: 1.58, infl: 0.022 }, { y: 1.55, infl: 0.032 }, { y: 1.522, infl: 0.03 }, { y: 1.512, infl: 0.006 }], RT, { W: TW, col: a });
    const fx = (y) => 0.3 + (1.47 - y) * 0.2;
    main.tube(body.torsoS, bandRows(1.49, 1.17, st, (y) => y < 1.215 ? w : a, [1.215], (y) => ({ infl: top ? top.inf + 0.016 : 0.01, loose: tLoose(y), a0: PI + fx(y) - 0.17, a1: PI + fx(y) + 0.17 })), 2, { W: TW, a0: 0 });
  }
  if (ex.includes('choker')) main.tube(body.torsoS, [{ y: 1.566, infl: 0.001 }, { y: 1.566, infl: 0.004, cut: true }, { y: 1.552, infl: 0.004 }, { y: 1.552, infl: 0.001 }], RT, { W: TW, col: rgb('#1d1d24') });
  if (ex.includes('necklace')) {
    const pc = rgb('#fbf6ea');
    for (let i = -5; i <= 5; i++) { const a = PI + i * 0.2, y = 1.49 - 0.045 * Math.cos(i * 0.26), q = body.torsoS(y, a, { infl: (top ? tInf(y) : 0) + 0.006 }); gloss.ell(pc, q[0], q[1], q[2], 0.0065, 0.0065, 0.0065, 0, 0, 0, 0, TW); }
  }

  // ── cadera y prenda inferior ──
  const tights = cfg.bottom.tights ? rgb(cfg.bottom.tights) : null;
  if (bot && !bot.hem) {
    const bcol = rgb(bc), yB = 1.09;
    const rows = bandRows(yB, 0.845, st, (y) => bot.belt && y > yB - 0.032 ? rgb('#2a1c14') : bot.rib && y > yB - 0.03 ? dark(bc, -0.12) : bcol, bot.belt || bot.rib ? [yB - 0.032] : [], (y) => ({ infl: 0.005 + (bot.belt && y > yB - 0.032 ? 0.003 : 0) }));
    rows.unshift({ y: yB, infl: 0.001, col: rows[0].col });
    main.tube(body.torsoS, rows, RT, { W: TW, capBottom: true });
    if (bot.belt && !cheap) main.ell(rgb('#d8c070'), 0, yB - 0.016, R(yB - 0.016, PI)[1] + 0.009, 0.016, 0.014, 0.004, 0, 0, 0, 0, TW, gBox());
  }
  if (bot && bot.hem) {               // falda
    const yB = 1.085, S = body.flareS(yB, bot.hem, bot.flare, 0.85, bot.wave), bcol = rgb(bc);
    const rows = rowsOf(yB, bot.hem, st, () => ({ infl: 0.006, col: bcol }));
    rows.unshift({ y: yB, infl: 0.001, col: bcol });
    main.tube(S, rows, RT, { W: skW });
    main.tube(S, rows.filter(r => r.y < 0.9).map(r => Object.assign({}, r, { infl: 0.003, col: dark(bc, -0.45) })), RT, { W: skW, flip: true });
  }

  // ── brazos ──
  const tattoo = ex.includes('tattoos');
  const gloveC = ex.includes('gloves') ? rgb(shade(tc, -0.1)) : null;
  const emitArm = (sd) => {
    const S = body.armS(sd), W = body.armW(sd), capY = SH_Y + 0.013, wrist = SH_Y - 0.57;
    const sl = top ? top.sl : 0, yEnd = SH_Y + sl;
    const skinM = tattoo ? texM('tat' + skinHex, () => texMat('tat' + skinHex, texTattooArm(skinHex))) : main;
    const skinUV = tattoo ? (f, p) => [f + (sd > 0 ? 0 : 0.5), (p[1] - wrist) / (capY - wrist)] : null;
    if (sl) {
      const inf0 = (top.slInf || top.inf * 0.72) + (sl > -0.3 ? 0.002 : 0);
      const cuff = top.rib ? yEnd + 0.045 : -9;
      const inf = (y) => (y < cuff ? inf0 * 0.45 : inf0) * lerp(1, 0.45, ss(SH_Y - 0.03, SH_Y + 0.02, y)) + (sl > -0.3 ? 0.004 * ss(SH_Y - 0.06, yEnd, y) : 0);
      const rows = bandRows(capY, yEnd, st, (y) => tcol(y < cuff ? ribCol : topCol(y)), topBounds.concat(top.rib ? [cuff] : []), (y) => ({ infl: inf(y) }));
      if (top.roll) rows.push({ y: yEnd + 0.03, infl: inf0 + 0.012, cut: true, col: rows[0].col }, { y: yEnd, infl: inf0 + 0.012, col: rows[0].col });
      rows.push({ y: yEnd, infl: 0.0005, col: tcol(dark(tc, -0.4)) });
      (textured && ts !== 'mesh' ? topMesher : top.gloss ? gloss : main).tube(S, rows, RA, { W, capTop: true, uv: topUV ? (f, p) => topUV(f * 0.3, p) : null });
      if (top.stripe) main.tube(S, rowsOf(SH_Y - 0.02, yEnd + 0.05, st, (y) => ({ infl: inf(y) + 0.003 })), 1, { W, col: rgb(cfg.accent || '#7902aa'), a0: (sd > 0 ? 1.5 : 0.5) * PI - 0.35, a1: (sd > 0 ? 1.5 : 0.5) * PI + 0.35 });
    }
    const y0 = sl ? yEnd + 0.02 : capY;
    if (y0 > wrist + 0.03) {
      const gy = gloveC ? SH_Y - 0.24 : -9;
      const rows = bandRows(y0, wrist, st, (y) => y < gy ? gloveC : (tattoo ? WHITE : skin), gloveC ? [gy] : [], (y) => ({ infl: y < gy ? 0.003 : 0 }));
      (gloveC && !tattoo ? main : skinM).tube(S, rows, RA, { W, capTop: !sl, uv: skinUV });
    }
  };
  emitArm(1); emitArm(-1);

  // ── piernas ──
  const emitLeg = (sd) => {
    const S = body.legS(sd), W = body.legW(sd), capY = HIP_Y + 0.062, ankle = HIP_Y - 0.875;
    const legSkin = tights || skin;
    let yEnd = capY;
    if (bot && !bot.hem) {
      yEnd = HIP_Y + bot.end;
      const bcol = rgb(bc), cuff = bot.rib ? yEnd + 0.05 : -9;
      const inf = (y) => (bot.inf + bot.wide * ss(HIP_Y - 0.4, yEnd, y)) * (y < cuff ? 0.5 : 1);
      const rows = bandRows(capY, yEnd, st, (y) => y < cuff ? dark(bc, -0.12) : bcol, bot.rib ? [cuff] : [], (y) => ({ infl: inf(y) }));
      rows.push({ y: yEnd, infl: 0.0005, col: dark(bc, -0.45) });
      main.tube(S, rows, RG, { W, capTop: true });
      if (bot.stripe) main.tube(S, rowsOf(HIP_Y, yEnd + 0.055, st, (y) => ({ infl: inf(y) + 0.003 })), 1, { W, col: rgb(cfg.accent || '#7902aa'), a0: (sd > 0 ? 1.5 : 0.5) * PI - 0.22, a1: (sd > 0 ? 1.5 : 0.5) * PI + 0.22 });
    }
    const skHem = isDress ? top.hem : bot && bot.hem ? bot.hem : 0;
    const y0 = yEnd < capY ? yEnd + 0.02 : skHem ? Math.min(capY, skHem + 0.14) : capY;
    if (y0 > ankle + 0.03) main.tube(S, rowsOf(y0, ankle, st), RG, { W, col: legSkin, capTop: y0 >= capY });
    if (shoe.shaft && !(bot && bot.wide > 0.03)) {      // caña de la bota
      const yt = ankle + shoe.shaft, inf = (bot && !bot.hem && yEnd < yt ? bot.inf + bot.wide : 0) + 0.009, c = rgb(shoeHex);
      (shoe.gloss ? gloss : main).tube(S, [{ y: yt, infl: 0.001 }, { y: yt, infl: inf + 0.002, cut: true }].concat(rowsOf(yt - 0.02, ankle - 0.01, st, () => ({ infl: inf }))), RG, { W, col: c });
    }
  };
  emitLeg(1); emitLeg(-1);

  // ── montar las mallas con piel ──
  const meshes = [];
  const bindSkinned = (mesher, material) => {
    const g = mesher.build(); if (!g) return;
    g.boundingSphere = new T.Sphere(new T.Vector3(0, 0.95, 0), 1.35);
    g.boundingBox = new T.Box3(new T.Vector3(-0.7, -0.1, -0.7), new T.Vector3(0.7, 2.1, 0.7));
    const m = new T.SkinnedMesh(g, material);
    root.add(m); m.updateMatrixWorld(true); m.bind(skeleton);
    m.boundingSphere = g.boundingSphere.clone(); m.boundingBox = g.boundingBox.clone();
    meshes.push(m);
  };
  bindSkinned(main, mMain()); bindSkinned(gloss, mGloss());
  for (const e of TX.values()) bindSkinned(e.m, e.mat);

  // ── piezas rígidas: cabeza, manos, calzado ──
  const rigid = (parent, mesher, material, x, y, z) => { const g = mesher && mesher.build(); if (!g) return null; const m = new T.Mesh(g, material); m.position.set(x || 0, y || 0, z || 0); parent.add(m); meshes.push(m); return m; };
  const hd = buildHead(cfg, cheap);
  rigid(head, hd.M, mMain(), 0, HEAD_C, 0); rigid(head, hd.E, mEye(), 0, HEAD_C, 0);
  rigid(head, hd.H, mHair(), 0, HEAD_C, 0); rigid(head, hd.X, mMetal(), 0, HEAD_C, 0);
  if (hd.hat) rigid(head, hd.hat, texMat('leafcap', texLeaves(), { roughness: 0.7 }), 0, HEAD_C, 0);
  const nail = ex.includes('nails') ? rgb('#ffd23f') : null;
  for (const [sd, hb, fb] of [[1, handL, footL], [-1, handR, footR]]) {
    const hm = new Mesher(false); buildHand(hm, sd, gloveC || skin, cheap, nail); rigid(hb, hm, gloveC ? mGloss() : mMain());
    const sm = new Mesher(false); buildShoe(sm, sd, shoe, shoeHex, skinHex, cfg.accent, cheap); rigid(fb, sm, shoe.gloss ? mGloss() : mMain());
  }

  // abanico arcoíris en la mano derecha
  let hold = false;
  if (ex.includes('fan')) {
    hold = true;
    const fan = grp(handR, 0, -0.085, 0.02);
    const fm = add(fan, fanGeo(), namedMat('fan', { vertexColors: true, side: T.DoubleSide, roughness: 0.7 }), 0, 0, 0);
    fm.rotation.set(0, PI / 2, PI);
    add(fan, gBox(), namedMat('fanh', { color: '#3a2a20', roughness: 0.6 }), 0, 0.0, 0, 0.02, 0.05, 0.03);
  }

  // ── anclas para accesorios ──
  const anchor = (parent, x, y, z) => { const o = new T.Object3D(); o.position.set(x, y, z); parent.add(o); return o; };
  const tI = top ? top.inf : 0, cy = CHEST_Y - TORSO_Y;
  const anchors = {
    head: anchor(head, 0, HEAD_C, 0), face: anchor(head, 0, HEAD_C, HC + 0.008), neck: anchor(torso, 0, NECK_Y - TORSO_Y, 0),
    back: anchor(torso, 0, cy, -(B.chB + tI)), chest: anchor(torso, 0, cy, R(CHEST_Y, PI)[1] + tI),
    handL: anchor(handL, 0, -0.07, 0), handR: anchor(handR, 0, -0.07, 0), hips: anchor(hips, 0, 0, 0),
    footL: anchor(footL, 0, -(FOOT_H + lift), 0.05), footR: anchor(footR, 0, -(FOOT_H + lift), 0.05),
  };
  const walk = Object.assign({ sway: 1, bounce: 1, stride: 1, arms: 1 }, cfg.walk);
  const ch = {
    group, cfg, height: (height + lift * s) * sc, meshes, skeleton, anchors,
    dispose() { for (const m of meshes) m.geometry.dispose(); skeleton.dispose(); },
    rig: { hips, torso, head, armL, armR, legL, legR, foreL, foreR, shinL, shinR, handL, handR, footL, footR },
    base: { hipY: HIP_Y + lift, out: B.out, hold, walk, stoop: cfg.age > 60 ? 0.1 : 0 },
  };
  animateCharacter(ch, 'idle', 0);
  return ch;
}

function fanGeo() {
  return geo('fan', () => {
    const cols = ['#e63946', '#ff8c42', '#ffd23f', '#3bb273', '#2a9df4', '#7b4bd6', '#ff5fa8'];
    const g = new T.CircleGeometry(0.2, 14, -0.15, Math.PI + 0.3).toNonIndexed();
    const n = g.attributes.position.count, a = new Float32Array(n * 3), c = new T.Color();
    for (let i = 0; i < n; i++) { c.set(cols[Math.floor(i / 6) % 7]); a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new T.BufferAttribute(a, 3));
    return g;
  });
}

// ───────────────────────── animación ─────────────────────────
export function animateCharacter(ch, mode, t, k) {
  if (k === undefined) k = 1;
  const r = ch.rig, b = ch.base, o = b.out, W = b.walk || { sway: 1, bounce: 1, stride: 1, arms: 1 }, stoop = b.stoop || 0;
  const { hips, torso, head, armL, armR, legL, legR, foreL, foreR, shinL, shinR, handL, handR, footL, footR } = r;
  // pose de reposo
  hips.position.set(0, b.hipY, 0); hips.rotation.set(0, 0, 0);
  torso.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0);
  armL.rotation.set(0, 0, o); armR.rotation.set(0, 0, -o);
  foreL.rotation.set(-0.14, 0, 0); foreR.rotation.set(-0.14, 0, 0);
  legL.rotation.set(0, 0, 0); legR.rotation.set(0, 0, 0);
  shinL.rotation.set(0, 0, 0); shinR.rotation.set(0, 0, 0);
  if (handL) { handL.rotation.set(0, 0, -o * 0.6); handR.rotation.set(0, 0, o * 0.6); }
  const S = Math.sin, C = Math.cos, mx = Math.max;
  let free = true;                              // ¿brazo derecho libre para sostener el abanico?
  let flat = 1;                                 // cuánto se mantiene el pie paralelo al suelo
  switch (mode) {
    case 'walk': {
      const w = t * 7.6, s = S(w), c = C(w), st = W.stride, ar = W.arms, sw = W.sway, bo = W.bounce;
      legL.rotation.x = -s * 0.5 * st * k; legR.rotation.x = s * 0.5 * st * k;
      shinL.rotation.x = (0.06 + mx(0, c) * 0.85 * (0.6 + 0.4 * st)) * k; shinR.rotation.x = (0.06 + mx(0, -c) * 0.85 * (0.6 + 0.4 * st)) * k;
      legL.rotation.z = 0.02 * sw * k; legR.rotation.z = -0.02 * sw * k;         // pies en línea al contonearse
      armL.rotation.x = s * 0.42 * ar * k; armR.rotation.x = -s * 0.42 * ar * k;
      armL.rotation.z = o + 0.05 * (sw - 1) * k; armR.rotation.z = -o - 0.05 * (sw - 1) * k;
      foreL.rotation.x = -0.14 - (0.16 + mx(0, -s) * 0.28 * ar) * k; foreR.rotation.x = -0.14 - (0.16 + mx(0, s) * 0.28 * ar) * k;
      hips.position.y += (Math.abs(c) * 0.032 - 0.026) * bo * k;
      hips.position.x = -s * 0.012 * sw * k;
      hips.rotation.y = -s * 0.07 * st * k; hips.rotation.z = -s * 0.045 * sw * k;
      torso.rotation.y = s * (0.08 + 0.07 * ar) * k; torso.rotation.z = s * 0.05 * sw * k; torso.rotation.x = 0.03 * k;
      head.rotation.y = -s * 0.06 * ar * k; head.rotation.z = -s * 0.012 * sw * k;
      flat = 0.62;
      break;
    }
    case 'run': {
      const w = t * 11.5, s = S(w), c = C(w), ar = 0.7 + 0.3 * W.arms, bo = 0.7 + 0.3 * W.bounce;
      legL.rotation.x = (-s * 0.95 - 0.15) * k; legR.rotation.x = (s * 0.95 - 0.15) * k;
      shinL.rotation.x = (0.25 + mx(0, c) * 1.45) * k; shinR.rotation.x = (0.25 + mx(0, -c) * 1.45) * k;
      armL.rotation.x = s * 0.95 * ar * k; armR.rotation.x = -s * 0.95 * ar * k;
      foreL.rotation.x = -0.14 - 1.25 * k; foreR.rotation.x = -0.14 - 1.25 * k;
      hips.position.y += (Math.abs(c) * 0.07 - 0.05) * bo * k;
      hips.rotation.y = -s * 0.1 * k;
      torso.rotation.x = 0.24 * k; torso.rotation.y = s * 0.2 * k;
      head.rotation.x = -0.14 * k; head.rotation.y = -s * 0.1 * k;
      flat = 0.45;
      break;
    }
    case 'jump': {
      legL.rotation.x = -0.75 * k; shinL.rotation.x = 1.25 * k;
      legR.rotation.x = 0.1 * k; shinR.rotation.x = 0.7 * k;
      armL.rotation.x = -2.5 * k; armR.rotation.x = -2.3 * k;
      armL.rotation.z = o + 0.3 * k; armR.rotation.z = -o - 0.3 * k;
      torso.rotation.x = 0.1 * k; head.rotation.x = -0.15 * k;
      free = false; flat = 0.3;
      break;
    }
    case 'drive': {                             // sentado: pies a la altura del suelo del origen
      hips.position.y = b.hipY - THIGH * 0.98 * k;
      legL.rotation.x = legR.rotation.x = -1.42 * k;
      legL.rotation.z = 0.08 * k; legR.rotation.z = -0.08 * k;
      shinL.rotation.x = shinR.rotation.x = 1.2 * k;
      const st = S(t * 2.2) * 0.1 * k;
      armL.rotation.x = (-1.1 + st) * k; armR.rotation.x = (-1.1 - st) * k;
      armL.rotation.z = o - 0.18 * k; armR.rotation.z = -o + 0.18 * k;
      foreL.rotation.x = foreR.rotation.x = -0.14 - 0.4 * k;
      torso.rotation.x = -0.08 * k; head.rotation.x = 0.06 * k;
      free = false;
      break;
    }
    case 'shoot': {                             // brazo derecho extendido con retroceso
      const rc = mx(0, S(t * 16)) * 0.12 * k;
      armR.rotation.x = (-Math.PI / 2 - 0.02 + rc) * k; armR.rotation.z = -o * (1 - k) + 0.12 * k;
      foreR.rotation.x = -0.05 - rc;
      armL.rotation.x = -0.55 * k; foreL.rotation.x = -0.14 - 1.1 * k;
      torso.rotation.y = 0.22 * k; head.rotation.y = -0.2 * k;
      legL.rotation.x = -0.18 * k; legR.rotation.x = 0.18 * k; shinR.rotation.x = 0.12 * k;
      hips.position.y -= 0.02 * k;
      free = false;
      break;
    }
    case 'dance': {
      const w = t * 6.4, s = S(w), c = C(w), s2 = S(w * 0.5);
      hips.rotation.z = s * 0.15 * k; hips.position.x = s * 0.05 * k; hips.rotation.y = s2 * 0.3 * k;
      hips.position.y -= (0.03 + Math.abs(c) * 0.045) * k;
      torso.rotation.z = -s * 0.2 * k; torso.rotation.y = s2 * 0.25 * k;
      head.rotation.z = s * 0.14 * k;
      armL.rotation.x = (-2.3 + s * 0.5) * k; armL.rotation.z = o + (0.45 + c * 0.2) * k;
      armR.rotation.x = (-1.3 - s * 0.6) * k; armR.rotation.z = -o - (0.5 - c * 0.2) * k;
      foreL.rotation.x = -0.14 - (0.7 + c * 0.4) * k; foreR.rotation.x = -0.14 - (1.0 - c * 0.4) * k;
      legL.rotation.x = -mx(0, s) * 0.45 * k; shinL.rotation.x = (0.15 + mx(0, s) * 0.8) * k;
      legR.rotation.x = -mx(0, -s) * 0.45 * k; shinR.rotation.x = (0.15 + mx(0, -s) * 0.8) * k;
      legL.rotation.z = 0.08 * k; legR.rotation.z = -0.08 * k;
      free = false; flat = 0.7;
      break;
    }
    case 'cheer': {
      const w = t * 9, hop = Math.abs(S(w * 0.5));
      hips.position.y += (hop * 0.1 - 0.03) * k;
      armL.rotation.x = armR.rotation.x = -2.75 * k;
      armL.rotation.z = o + (0.4 + S(w) * 0.15) * k; armR.rotation.z = -o - (0.4 + S(w + 1) * 0.15) * k;
      foreL.rotation.x = -0.14 - (0.3 + S(w) * 0.3) * k; foreR.rotation.x = -0.14 - (0.3 + S(w + 1) * 0.3) * k;
      legL.rotation.x = legR.rotation.x = -(1 - hop) * 0.3 * k;
      shinL.rotation.x = shinR.rotation.x = (1 - hop) * 0.6 * k;
      torso.rotation.x = -0.08 * k; head.rotation.x = -0.2 * k;
      free = false;
      break;
    }
    case 'hurt': {
      const j = S(t * 42) * 0.02 * k;
      hips.position.x = j; hips.position.y -= 0.06 * k;
      torso.rotation.x = -0.3 * k; torso.rotation.z = j * 3; head.rotation.x = -0.3 * k; head.rotation.z = -j * 6;
      armL.rotation.x = armR.rotation.x = 0.35 * k;
      armL.rotation.z = o + 0.85 * k; armR.rotation.z = -o - 0.85 * k;
      foreL.rotation.x = foreR.rotation.x = -0.14 - 0.7 * k;
      legL.rotation.x = -0.3 * k; legR.rotation.x = -0.12 * k;
      shinL.rotation.x = 0.6 * k; shinR.rotation.x = 0.4 * k;
      free = false;
      break;
    }
    default: {                                  // idle
      const br = S(t * 1.7);
      torso.rotation.x = br * 0.018; torso.rotation.z = S(t * 0.7) * 0.02;
      hips.position.y += br * 0.004; hips.rotation.z = S(t * 0.7) * 0.015;
      head.rotation.y = S(t * 0.55) * 0.18; head.rotation.x = S(t * 0.9) * 0.04;
      armL.rotation.x = br * 0.04; armR.rotation.x = -br * 0.04;
      armL.rotation.z = o + br * 0.015; armR.rotation.z = -o - br * 0.015;
    }
  }
  if (stoop) { torso.rotation.x += stoop; head.rotation.x -= stoop * 0.7; }
  if (footL) {                                  // los pies compensan la pierna para apoyar planos
    footL.rotation.set(-(legL.rotation.x + shinL.rotation.x) * flat, 0, -legL.rotation.z);
    footR.rotation.set(-(legR.rotation.x + shinR.rotation.x) * flat, 0, -legR.rotation.z);
  }
  if (b.hold && free) {                         // abanicándose
    armR.rotation.x = -0.5; armR.rotation.z = -o - 0.05;
    foreR.rotation.x = -1.95 + S(t * 9) * 0.16; foreR.rotation.z = S(t * 9) * 0.1;
    if (handR) handR.rotation.set(S(t * 9) * 0.25, 0, 0);
  }
}

// ───────────────────────── peatones ─────────────────────────
export function buildPedestrian(THREE, seed) {
  T = THREE;
  const r = rng((seed | 0) * 7919 + 13), pick = (a) => a[Math.floor(r() * a.length)];
  const top = pick(['tee', 'tee', 'tank', 'shirt', 'hoodie', 'cardigan', 'leather', 'plaid', 'polka', 'overalls', 'sweater', 'track', 'bomber']);
  const bottom = pick(['jeans', 'jeans', 'trousers', 'shorts', 'skirt', 'wide', 'mini', 'midi']);
  const hairStyle = pick(['short', 'short', 'crop', 'long', 'bun', 'undercut', 'ponytail', 'afro', 'beanie', 'bald', 'bob', 'curly', 'buzz']);
  const build = pick(['slim', 'mid', 'mid', 'broad', 'curvy', 'athletic', 'soft', 'petite']);
  const extras = [];
  if (r() < 0.18) extras.push('glasses');
  if (r() < 0.22 && build !== 'curvy' && build !== 'petite') extras.push(r() < 0.5 ? 'beard-short' : 'beard-full');
  if (r() < 0.2) extras.push('earrings');
  if (r() < 0.2 && !extras.some(e => e[0] === 'b')) extras.push('lips');
  const tc = pick(OUTFIT_COLORS);
  const cfg = {
    id: 'ped' + seed, cheap: true, build,
    height: 1.58 + r() * 0.32,
    skin: pick(SKINS),
    hair: { style: hairStyle, color: pick(HAIR_COLORS), hat: pick(OUTFIT_COLORS) },
    top: { style: top, color: tc },
    bottom: { style: bottom, color: bottom === 'jeans' ? pick(['#3d6fa5', '#2f4f7a', '#23232b', '#6f95bf']) : pick(OUTFIT_COLORS) },
    shoes: pick(['sneakers', 'sneakers', 'boots', 'shoes', 'ankle']),
    accent: pick(OUTFIT_COLORS),
    extras,
    walk: { sway: 0.7 + r() * 0.8, bounce: 0.7 + r() * 0.7, stride: 0.85 + r() * 0.3, arms: 0.6 + r() * 0.8 },
  };
  return buildCharacter(THREE, cfg);
}

// ───────────────────────── Sombras del odio ─────────────────────────
const SHADOWS = {
  chaser:  { height: 1.0, radius: 0.42, hp: 30 },
  thrower: { height: 2.3, radius: 0.55, hp: 45 },
  brute:   { height: 2.9, radius: 1.15, hp: 180 },
  swarm:   { height: 1.4, radius: 0.25, hp: 8 },
  armario: { height: 5.9, radius: 2.1, hp: 900 },
  muro:    { height: 5.2, radius: 3.3, hp: 1200 },
  troll:   { height: 5.8, radius: 1.8, hp: 1000 },
  molde:   { height: 6.0, radius: 2.6, hp: 1400 },
};

// Par de ojos blancos brillantes con ceño. Devuelve los grupos de cada ojo (para parpadear).
function eyePair(parent, K, x, y, z, r, angry, depth) {
  const out = [];
  for (const s of [1, -1]) {
    const e = grp(parent, s * x, y, z);
    add(e, gSph(), K.eye, 0, 0, 0, r, r * 1.12, depth || r * 0.5);
    const b = add(e, gBox(), K.dark, s * r * 0.05, r * 0.82, r * 0.25, r * 2.5, r * 0.75, r * 0.9);
    b.rotation.z = s * (angry === undefined ? 0.4 : angry);
    out.push(e);
  }
  return out;
}
function texBricks() {
  return canvasTex('bricks', 256, 128, (c, w, h) => {
    c.fillStyle = '#23232b'; c.fillRect(0, 0, w, h);
    const r = rng(11);
    for (let j = 0; j < 4; j++) for (let i = -1; i < 4; i++) {
      const v = 58 + Math.floor(r() * 26);
      c.fillStyle = `rgb(${v},${v},${v + 8})`;
      c.fillRect(i * 64 + (j % 2) * 32 + 3, j * 32 + 3, 58, 26);
      c.fillStyle = 'rgba(255,255,255,0.07)'; c.fillRect(i * 64 + (j % 2) * 32 + 3, j * 32 + 3, 58, 4);
    }
  });
}
function texTroll() {
  const rows = [
    '................', '................',
    '.XXX........XXX.', '..XXXX....XXXX..', '...XXX....XXX...',
    '..WWWWW..WWWWW..', '..WWWKW..WKWWW..', '..WWWKW..WKWWW..', '...WWW....WWW...',
    '................', '.......GG.......', '......GGGG......', '................',
    '.G............G.', '.GG..........GG.', '..GWGWGWGWGWGG..', '..GWWWWWWWWWWG..', '..GWWWWWWWWWWG..', '...GWGWGWGWGG...', '....GGGGGGGG....',
    '................', '.R..R.RRR.R..R..', '.R..R.R.R.RR.R..', '.RRRR.RRR.R.RR..', '.R..R.R.R.R..R..', '................',
  ];
  return canvasTex('troll', 128, 208, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#2b3040'); g.addColorStop(1, '#191b24');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const col = { W: '#ffffff', G: '#9aa0b5', X: '#6c7288', K: '#1a1c24', R: '#3a3f50' };
    rows.forEach((row, j) => { for (let i = 0; i < 16; i++) { const ch = row[i]; if (ch !== '.') { c.fillStyle = col[ch]; c.fillRect(i * 8, j * 8, 8, 8); } } });
  });
}

export function buildShadow(THREE, kind) {
  T = THREE;
  const spec = SHADOWS[kind] || SHADOWS.chaser;
  if (!SHADOWS[kind]) kind = 'chaser';
  const M = (o) => new T.MeshStandardMaterial(Object.assign({ roughness: 0.85, flatShading: true }, o));
  // materiales propios de la instancia
  const K = {
    body: M({ color: 0x2c2c38 }),
    dark: M({ color: 0x15151b }),
    eye: M({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.5, roughness: 0.4, flatShading: false }),
    mid: M({ color: 0x474756 }),
  };
  const mats = [K.body, K.dark, K.eye, K.mid];
  const group = new T.Group(), inner = grp(group);
  const S = Math.sin, C = Math.cos, abs = Math.abs, mx = Math.max;
  let custom = null, eyes = [];

  if (kind === 'chaser') {
    const b = grp(inner, 0, 0.48, 0);
    add(b, gSph(), K.body, 0, 0, 0, 0.4, 0.42, 0.38);
    const tufts = [];
    for (const [x, y, a, h] of [[0, 0.36, -0.5, 0.36], [0.17, 0.3, -0.3, 0.26], [-0.17, 0.3, -0.3, 0.26]]) {
      const t = add(b, gCone(), K.body, x, y, -0.08, 0.12, h, 0.12); t.rotation.set(a, 0, -x * 2); tufts.push(t);
    }
    eyes = eyePair(b, K, 0.15, 0.07, 0.32, 0.105, 0.45, 0.06);
    const mouth = add(b, gBox(), K.dark, 0, -0.17, 0.33, 0.24, 0.05, 0.08);
    for (let i = -1; i <= 1; i++) add(b, gCone(), K.eye, i * 0.07, -0.17, 0.375, 0.025, 0.05, 0.02).rotation.x = Math.PI;
    const feet = [1, -1].map(s => add(inner, gSph(), K.dark, s * 0.17, 0.07, 0.03, 0.12, 0.07, 0.16));
    const arms = [1, -1].map(s => add(b, gSphLo(), K.body, s * 0.42, -0.08, 0.05, 0.1, 0.1, 0.1));
    custom = (t, dt, st) => {
      const sp = st === 'chase' ? 14 : st === 'attack' ? 18 : 5, w = t * sp, a = st === 'idle' ? 0.4 : 1;
      b.position.y = 0.48 + abs(S(w)) * 0.12 * a;
      b.scale.set(1 + C(w * 2) * 0.05 * a, 1 - C(w * 2) * 0.07 * a, 1);
      b.rotation.x = st === 'chase' ? 0.28 : st === 'attack' ? 0.45 + S(t * 20) * 0.1 : 0;
      b.position.z = st === 'attack' ? 0.15 + mx(0, S(t * 10)) * 0.25 : 0;
      feet[0].position.z = 0.03 + S(w) * 0.16 * a; feet[1].position.z = 0.03 - S(w) * 0.16 * a;
      feet[0].position.y = 0.07 + mx(0, C(w)) * 0.1 * a; feet[1].position.y = 0.07 + mx(0, -C(w)) * 0.1 * a;
      arms[0].position.y = -0.08 + S(w) * 0.1; arms[1].position.y = -0.08 - S(w) * 0.1;
      mouth.scale.y = st === 'attack' ? 0.14 : 0.05;
      tufts.forEach((tf, i) => { tf.rotation.z = -tf.position.x * 2 + S(t * 6 + i) * 0.2; });
    };
  } else if (kind === 'thrower') {
    const b = grp(inner, 0, 1.55, 0);
    add(b, gSph(), K.body, 0, 0.1, 0, 0.5, 0.55, 0.46);
    const tail = [];
    for (let i = 0; i < 3; i++) {
      const tl = add(b, gCone(), i === 2 ? K.dark : K.body, 0, -0.45 - i * 0.3, -0.03 - i * 0.07, 0.4 - i * 0.11, 0.6 - i * 0.08, 0.36 - i * 0.1);
      tl.rotation.x = Math.PI + 0.1; tail.push(tl);
    }
    for (const s of [1, -1]) add(b, gCone(), K.dark, s * 0.3, 0.58, 0, 0.09, 0.3, 0.09).rotation.z = -s * 0.5;
    eyes = eyePair(b, K, 0.19, 0.16, 0.4, 0.12, 0.35, 0.07);
    add(b, gBox(), K.dark, 0, -0.14, 0.43, 0.22, 0.045, 0.06);
    const hands = [1, -1].map(s => add(b, gSph(), K.dark, s * 0.75, -0.1, 0.15, 0.15, 0.13, 0.15));
    const rock = add(b, geo('rock', () => new T.DodecahedronGeometry(1, 0)), K.mid, 0, 0, 0, 0.2);
    custom = (t, dt, st) => {
      b.position.y = 1.55 + S(t * 2.2) * 0.13;
      b.rotation.z = S(t * 1.6) * 0.06; b.rotation.x = st === 'chase' ? 0.18 : 0;
      tail.forEach((tl, i) => { tl.position.x = S(t * 3 - i * 0.9) * 0.06 * (i + 1); });
      hands[0].position.set(0.75 + S(t * 2) * 0.05, -0.1 + C(t * 2.4) * 0.08, 0.15);
      let hx = -0.75, hy = 0.0 + S(t * 2.4) * 0.08, hz = 0.15;
      if (st === 'attack') { const p = (t * 1.6) % 1; const a = p < 0.6 ? p / 0.6 : 1 - (p - 0.6) / 0.4; hy = 0.1 + a * 0.75; hz = 0.15 - a * 0.35 + (p > 0.6 ? (p - 0.6) * 2.2 : 0); b.rotation.x = p > 0.6 ? 0.3 : -0.15 * a; }
      hands[1].position.set(hx, hy, hz);
      rock.position.set(hx, hy + 0.27, hz); rock.rotation.set(t * 1.3, t * 0.9, 0);
    };
  } else if (kind === 'brute') {
    const b = grp(inner, 0, 1.55, 0);
    add(b, gSph(), K.body, 0, 0.1, 0, 1.05, 1.0, 0.8);
    add(b, gSph(), K.body, 0, 0.95, 0.12, 0.55, 0.5, 0.5);
    for (const s of [1, -1]) { const h = add(b, gCone(), K.mid, s * 0.42, 1.38, 0.1, 0.13, 0.45, 0.13); h.rotation.z = -s * 0.55; }
    eyes = eyePair(b, K, 0.2, 1.02, 0.55, 0.1, 0.5, 0.06);
    add(b, gBox(), K.dark, 0, 0.72, 0.56, 0.5, 0.1, 0.12);
    for (const s of [1, -1]) add(b, gCone(), K.eye, s * 0.17, 0.8, 0.6, 0.05, 0.14, 0.04);
    const arms = [1, -1].map(s => {
      const a = grp(b, s * 1.0, 0.55, 0.05);
      add(a, gLimb(), K.body, 0, 0, 0, 0.3, 1.25, 0.3);
      add(a, gSph(), K.dark, 0, -1.4, 0.05, 0.42, 0.38, 0.42);
      return a;
    });
    const legs = [1, -1].map(s => add(inner, gCyl(), K.dark, s * 0.45, 0.32, 0, 0.3, 0.64, 0.34));
    custom = (t, dt, st) => {
      const w = t * (st === 'chase' ? 5 : 2.2), a = st === 'idle' ? 0.35 : 1;
      b.rotation.z = S(w) * 0.07 * a; b.position.y = 1.55 + abs(C(w)) * 0.06 * a;
      legs[0].position.y = 0.32 + mx(0, S(w)) * 0.15 * a; legs[1].position.y = 0.32 + mx(0, -S(w)) * 0.15 * a;
      arms[0].rotation.set(S(w) * 0.35 * a, 0, 0.2); arms[1].rotation.set(-S(w) * 0.35 * a, 0, -0.2);
      b.rotation.x = st === 'chase' ? 0.12 : 0;
      if (st === 'attack') { const p = (t * 1.3) % 1, up = p < 0.65 ? S(p / 0.65 * Math.PI * 0.5) : 1 - (p - 0.65) / 0.35 * 1.6; arms[0].rotation.x = arms[1].rotation.x = -2.4 * mx(-0.25, up); b.rotation.x = -0.2 * up + 0.15; }
    };
  } else if (kind === 'swarm') {
    const b = grp(inner, 0, 1.15, 0);
    add(b, gSph(), K.body, 0, 0, 0, 0.2, 0.19, 0.19);
    eyes = eyePair(b, K, 0.075, 0.03, 0.16, 0.058, 0.4, 0.035);
    for (const s of [1, -1]) add(b, gCone(), K.dark, s * 0.09, 0.2, 0, 0.04, 0.12, 0.04).rotation.z = -s * 0.4;
    const wings = [1, -1].map(s => {
      const w = grp(b, s * 0.15, 0.05, -0.03);
      const m = add(w, gCone(), K.dark, s * 0.17, 0, 0, 0.11, 0.34, 0.025); m.rotation.z = -s * Math.PI / 2;
      return w;
    });
    custom = (t, dt, st) => {
      const f = st === 'idle' ? 18 : 30;
      b.position.set(S(t * 3.1) * 0.08, 1.15 + S(t * 4.3) * 0.1, st === 'attack' ? mx(0, S(t * 9)) * 0.3 : 0);
      wings[0].rotation.z = S(t * f) * 0.7; wings[1].rotation.z = -S(t * f) * 0.7;
      b.rotation.x = st === 'chase' || st === 'attack' ? 0.3 : 0;
    };
  } else if (kind === 'armario') {
    const W = 3.4, H = 5.0, D = 1.7, b = grp(inner, 0, 0.45, 0);
    add(b, gBox(), K.body, 0, H / 2, -D / 2 + 0.08, W, H, 0.16);                // trasera
    for (const s of [1, -1]) add(b, gBox(), K.body, s * (W / 2 - 0.08), H / 2, 0, 0.16, H, D);
    add(b, gBox(), K.body, 0, 0.12, 0, W, 0.24, D);
    add(b, gBox(), K.body, 0, H - 0.6, 0, W, 1.2, D);                           // friso con ojos
    add(b, gBox(), K.mid, 0, H + 0.12, 0.05, W + 0.4, 0.28, D + 0.3);           // cornisa
    add(b, gBox(), K.mid, 0, H + 0.4, 0, W * 0.5, 0.3, D * 0.6);
    add(b, gBox(), K.dark, 0, (H - 1.2) / 2 + 0.1, -D / 2 + 0.2, W - 0.3, H - 1.4, 0.05); // interior oscuro
    eyes = eyePair(b, K, 0.75, H - 0.62, D / 2 + 0.02, 0.36, 0.38, 0.12);
    const inEyes = [];
    for (const [x, y, r] of [[-0.8, 2.6, 0.13], [0.6, 1.5, 0.1], [0.1, 3.1, 0.09]]) inEyes.push(...eyePair(b, K, 0.16 * r / 0.1, y, -D / 2 + 0.26, r, 0.2, 0.05).map(e => { e.position.x += x; return e; }));
    add(b, gCyl(), K.mid, 0, H - 1.5, -0.2, 0.05, W - 0.4, 0.05).rotation.z = Math.PI / 2;  // barra
    const DH = H - 1.45, DW = W / 2 - 0.03;
    const doors = [1, -1].map(s => {
      const d = grp(b, s * (W / 2 - 0.02), 0.25 + DH / 2, D / 2);
      add(d, gBox(), K.body, -s * DW / 2, 0, 0, DW, DH, 0.14);
      add(d, gBox(), K.mid, -s * DW / 2, DH * 0.2, 0.08, DW * 0.7, DH * 0.42, 0.05);
      add(d, gBox(), K.mid, -s * DW / 2, -DH * 0.27, 0.08, DW * 0.7, DH * 0.32, 0.05);
      add(d, gSph(), K.eye, -s * (DW - 0.2), 0, 0.14, 0.1, 0.1, 0.1);           // pomo
      return d;
    });
    const feet = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([sx, sz]) => add(inner, gCyl(), K.dark, sx * (W / 2 - 0.4), 0.25, sz * (D / 2 - 0.3), 0.28, 0.5, 0.28));
    custom = (t, dt, st) => {
      const w = t * (st === 'chase' ? 5 : 2), a = st === 'idle' ? 0.25 : 1;
      b.rotation.z = S(w) * 0.06 * a; b.position.y = 0.45 + abs(S(w)) * 0.12 * a;
      feet.forEach((f, i) => { f.position.y = 0.25 + mx(0, S(w + (i % 2) * Math.PI)) * 0.2 * a; });
      let open = 0.12 + S(t * 1.5) * 0.06;
      if (st === 'chase') open = 0.45 + S(t * 6) * 0.3;
      if (st === 'attack') open = 1.25 + S(t * 9) * 0.7;
      if (st === 'hit') open = 0.9;
      doors[0].rotation.y = open; doors[1].rotation.y = -open;
      b.rotation.x = st === 'attack' ? 0.1 : 0;
      inEyes.forEach((e, i) => { e.scale.y = S(t * 1.3 + i * 2.1) > 0.93 ? 0.1 : 1; });
    };
  } else if (kind === 'muro') {
    const W = 6.4, H = 3.9, D = 1.1, b = grp(inner, 0, 0.75, 0);
    const brick = M({ color: 0xffffff, map: texBricks() }); mats.push(brick);
    brick.map = brick.map.clone(); brick.map.repeat.set(3, 3.5); brick.map.needsUpdate = true;
    add(b, gBox(), brick, 0, H / 2, 0, W, H, D);
    for (const [x, h] of [[-2.6, 0.5], [-1.3, 0.3], [0.2, 0.55], [1.6, 0.3], [2.7, 0.45]]) add(b, gBox(), brick, x, H + h / 2, 0, 0.9, h, D); // almenas
    add(b, gBox(), K.dark, 0, H * 0.67, D / 2, 3.3, 1.0, 0.1);                  // ranura de ojos
    eyes = eyePair(b, K, 0.85, H * 0.66, D / 2 + 0.06, 0.34, 0.4, 0.1);
    const mouth = add(b, gBox(), K.dark, 0, H * 0.3, D / 2, 2.2, 0.35, 0.1);
    for (let i = -2; i <= 2; i++) add(b, gBox(), K.mid, i * 0.42, H * 0.3 + (i % 2 ? 0.1 : -0.1), D / 2 + 0.04, 0.3, 0.16, 0.08);
    // alambre de espino: espiral de aros
    const wire = M({ color: 0x8a8d99, metalness: 0.7, roughness: 0.4 }); mats.push(wire);
    const ringG = geo('wire', () => new T.TorusGeometry(0.36, 0.035, 3, 8));
    const rings = [];
    for (let i = 0; i < 13; i++) { const r = add(b, ringG, wire, -W / 2 + 0.4 + i * (W - 0.8) / 12, H + 0.85, 0); r.rotation.y = Math.PI / 2 + 0.5; rings.push(r); }
    add(b, gCyl(), wire, 0, H + 0.85, 0, 0.03, W - 0.4, 0.03).rotation.z = Math.PI / 2;
    const feet = [1, -1].map(s => add(inner, gBox(), K.dark, s * 1.9, 0.38, 0.1, 1.3, 0.76, 1.5));
    custom = (t, dt, st) => {
      const w = t * (st === 'chase' ? 4 : 1.8), a = st === 'idle' ? 0.25 : 1;
      b.rotation.z = S(w) * 0.05 * a; b.position.y = 0.75 + abs(S(w)) * 0.08 * a;
      feet[0].position.y = 0.38 + mx(0, S(w)) * 0.3 * a; feet[1].position.y = 0.38 + mx(0, -S(w)) * 0.3 * a;
      b.rotation.x = st === 'attack' ? 0.2 + S(t * 5) * 0.16 : st === 'chase' ? 0.05 : 0;
      mouth.scale.y = st === 'attack' ? 0.7 : 0.35;
      const sp = st === 'attack' ? 9 : 1.5;
      rings.forEach((r, i) => { r.rotation.x = t * sp + i * 0.5; });
    };
  } else if (kind === 'troll') {
    const W = 2.7, H = 4.9, D = 0.4, b = grp(inner, 0, 0.8, 0);
    const screen = M({ color: 0x000000, emissive: 0xffffff, emissiveMap: texTroll(), emissiveIntensity: 1.0, flatShading: false }); mats.push(screen);
    add(b, gBox(), K.dark, 0, H / 2, 0, W, H, D);
    add(b, gBox(), K.body, 0, H / 2, -0.03, W + 0.16, H + 0.16, D - 0.04);
    add(b, geo('plane', () => new T.PlaneGeometry(1, 1)), screen, 0, H / 2 + 0.05, D / 2 + 0.012, W - 0.3, H - 0.7, 1);
    add(b, gCyl(), K.mid, 0, 0.22, D / 2, 0.14, 0.05, 0.14).rotation.x = Math.PI / 2; // botón
    add(b, gBox(), K.mid, 0, H - 0.17, D / 2 + 0.005, 0.6, 0.07, 0.03);                // altavoz
    for (const s of [1, -1]) add(b, gCone(), K.body, s * (W / 2 - 0.35), H + 0.3, 0, 0.22, 0.65, 0.18).rotation.z = -s * 0.35; // cuernos
    const arms = [1, -1].map(s => {
      const a = grp(b, s * (W / 2 + 0.05), H * 0.52, 0);
      add(a, gLimb(), K.body, 0, 0, 0, 0.16, 1.3, 0.16).rotation.z = s * 1.2;
      add(a, gSph(), K.dark, s * 1.3, -0.5, 0.05, 0.3, 0.28, 0.3);
      return a;
    });
    // bocadillos de insultos (símbolos, sin palabras)
    const bub = M({ color: 0x5a5a6c }); mats.push(bub);
    const bubbles = [[-2.1, 4.6, 0.5], [2.2, 3.9, 0.42], [1.9, 5.5, 0.34]].map(([x, y, r], i) => {
      const g = grp(b, x, y, 0.2);
      add(g, gSph(), bub, 0, 0, 0, r * 1.3, r, r * 0.5);
      add(g, gCone(), bub, -Math.sign(x) * r * 0.9, -r * 0.8, 0, r * 0.3, r * 0.6, r * 0.2).rotation.z = Math.sign(x) * 2.4;
      add(g, gBox(), K.eye, -r * 0.3, 0.04, r * 0.5, r * 0.16, r * 0.7, 0.04);          // «!»
      add(g, gBox(), K.eye, -r * 0.3, -r * 0.55, r * 0.5, r * 0.16, r * 0.16, 0.04);
      add(g, gBox(), K.eye, r * 0.3, 0, r * 0.5, r * 0.6, r * 0.14, 0.04).rotation.z = 0.5; // «#»
      add(g, gBox(), K.eye, r * 0.3, 0, r * 0.5, r * 0.6, r * 0.14, 0.04).rotation.z = -1.0;
      g.userData.p = [x, y, i];
      return g;
    });
    const feet = [1, -1].map(s => add(inner, gSph(), K.dark, s * 0.7, 0.3, 0.15, 0.5, 0.3, 0.7));
    add(inner, gCyl(), K.body, 0.7, 0.6, 0, 0.14, 0.6, 0.14); add(inner, gCyl(), K.body, -0.7, 0.6, 0, 0.14, 0.6, 0.14);
    custom = (t, dt, st) => {
      const w = t * (st === 'chase' ? 6 : 2.2), a = st === 'idle' ? 0.3 : 1;
      b.position.y = 0.8 + abs(S(w)) * 0.18 * a; b.rotation.z = S(w) * 0.05 * a;
      b.rotation.x = st === 'chase' ? 0.1 : st === 'attack' ? S(t * 12) * 0.06 : 0;
      feet[0].position.y = 0.3 + mx(0, S(w)) * 0.22 * a; feet[1].position.y = 0.3 + mx(0, -S(w)) * 0.22 * a;
      arms[0].rotation.z = S(t * 4) * 0.25 + (st === 'attack' ? 0.6 : 0); arms[1].rotation.z = -S(t * 4 + 1) * 0.25 - (st === 'attack' ? 0.6 : 0);
      screen.emissiveIntensity = (st === 'hit' ? 1.8 : 1.0) + S(t * 31) * 0.06 + (S(t * 2.7) > 0.96 ? -0.4 : 0);
      bubbles.forEach((g) => {
        const [x, y, i] = g.userData.p, pu = st === 'attack' ? 1.25 + S(t * 10 + i * 2) * 0.3 : 1 + S(t * 2 + i * 2) * 0.08;
        g.scale.setScalar(pu); g.position.set(x + S(t * 1.3 + i) * 0.12, y + S(t * 1.9 + i * 1.7) * 0.15, 0.2 + (st === 'attack' ? 0.5 : 0));
        g.rotation.z = S(t * 2.1 + i) * 0.12;
      });
    };
  } else {                                      // molde: prensa que quiere que todos sean iguales
    const W = 4.6, b = grp(inner, 0, 0.5, 0);
    const fig = M({ color: 0x8b8b99 }); mats.push(fig);
    add(b, gBox(), K.body, 0, 0.35, 0, W, 0.7, 3.0);                             // base
    add(b, gBox(), K.mid, 0, 0.74, 0.1, W - 1.3, 0.1, 2.3);
    for (const s of [1, -1]) {
      add(b, gCyl(), K.mid, s * (W / 2 - 0.45), 2.9, -0.3, 0.26, 4.6, 0.26);
      add(b, gCyl(), K.dark, s * (W / 2 - 0.45), 0.95, -0.3, 0.4, 0.5, 0.4);
    }
    add(b, gBox(), K.body, 0, 4.85, -0.2, W + 0.3, 1.3, 2.2);                    // cabezal con ojos
    add(b, gBox(), K.mid, 0, 5.62, -0.2, W * 0.6, 0.25, 1.6);
    eyes = eyePair(b, K, 0.85, 4.92, 0.92, 0.36, 0.4, 0.11);
    add(b, gBox(), K.dark, 0, 4.4, 0.9, 1.5, 0.14, 0.1);                         // boca recta
    const ram = grp(b, 0, 3.4, 0.1);
    add(ram, gCyl(), K.mid, 0, 0.55, -0.2, 0.35, 1.5, 0.35);                     // pistón
    add(ram, gBox(), K.dark, 0, -0.2, 0, W - 1.5, 0.45, 2.2);                    // plato
    // cortadores con silueta idéntica bajo el plato
    for (let i = -1; i <= 1; i++) { add(ram, gBox(), fig, i * 0.9, -0.5, 0.3, 0.45, 0.16, 0.7); add(ram, gBox(), fig, i * 0.9, -0.5, -0.3, 0.3, 0.16, 0.3); }
    // figuritas todas iguales en la cinta
    const figs = [];
    for (let i = -1; i <= 1; i++) {
      const g = grp(b, i * 0.9, 0.79, 0.95);
      add(g, gBox(), fig, 0, 0.3, 0, 0.36, 0.6, 0.24); add(g, gSphLo(), fig, 0, 0.75, 0, 0.17);
      figs.push(g);
    }
    const wheels = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([sx, sz]) => { const w = add(inner, gCyl(), K.dark, sx * (W / 2 - 0.5), 0.5, sz * 1.1, 0.5, 0.4, 0.5); w.rotation.z = Math.PI / 2; return w; });
    custom = (t, dt, st) => {
      const a = st === 'idle' ? 0.2 : 1;
      b.position.y = 0.5 + abs(S(t * 7)) * 0.04 * a; b.rotation.z = S(t * 3.5) * 0.02 * a;
      wheels.forEach(w => { w.rotation.x = st === 'chase' ? t * 5 : t * 0.5; });
      let y = 3.4 + S(t * 1.6) * 0.25;
      if (st === 'chase') y = 3.3 + abs(S(t * 5)) * 0.5;
      if (st === 'attack') { const p = (t * 1.4) % 1; y = p < 0.2 ? 3.7 - (p / 0.2) * 2.05 : 1.65 + ((p - 0.2) / 0.8) * 2.05; if (p < 0.3) b.position.y -= 0.08; }
      ram.position.y = y;
      figs.forEach((g, i) => { g.rotation.y = S(t * 2 + i) * 0.25; g.scale.y = st === 'attack' && y < 2.2 ? 0.8 : 1; });
    };
  }

  // ── animación común (flotación, golpe, disolución, parpadeo) ──
  let dis = 0, hitOn = false;
  const size = spec.height;
  const shadow = {
    group, kind, height: spec.height, radius: spec.radius, hp: spec.hp, mats, dissolve: 0,
    animate(t, dt, state) {
      inner.position.set(0, 0, 0); inner.rotation.set(0, 0, 0); inner.scale.setScalar(1);
      custom(t, dt || 0, state || 'idle');
      const blink = S(t * 0.9 + size * 3) > 0.985 ? 0.12 : 1;
      for (const e of eyes) e.scale.y = state === 'hit' ? 0.45 : blink;
      K.eye.emissiveIntensity = state === 'attack' ? 1.9 + S(t * 12) * 0.3 : 1.5;
      if (state === 'hit') {
        inner.position.x = S(t * 70) * 0.03 * size; inner.rotation.z = S(t * 55) * 0.04;
        inner.scale.set(1.06, 0.94, 1.06);
        if (!hitOn) { hitOn = true; K.body.emissive.setHex(0x55556a); }
      } else if (hitOn) { hitOn = false; K.body.emissive.setHex(0x000000); }
      if (state === 'dissolve') {
        if (dis === 0) for (const m of mats) { m.transparent = true; m.depthWrite = false; }
        dis = Math.min(1, dis + (dt || 0) / 0.9);
        const e = dis * dis;
        inner.scale.set(1 + e * 0.7, 1 - dis * 0.35, 1 + e * 0.7);
        inner.position.y += dis * size * 0.25; inner.rotation.y = e * 1.5;
        for (const m of mats) m.opacity = 1 - dis;
      } else if (dis > 0) {                       // reutilización: restaurar
        dis = 0;
        for (const m of mats) { m.transparent = false; m.depthWrite = true; m.opacity = 1; }
      }
      shadow.dissolve = dis;
    },
  };
  shadow.animate(0, 0, 'idle');
  return shadow;
}
