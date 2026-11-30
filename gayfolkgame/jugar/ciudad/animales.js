// GAYFOLK: Pride City — animales de compañía, protectora y accesorios.
// Todo procedural y sin efectos al importar. 1 u = 1 m, suelo en y=0, los animales miran a +Z.
// En el juego NUNCA se daña a un animal: este módulo solo ofrece modelos y animaciones amables.
//
// Geometría: «tubos» de sección elíptica a lo largo de una curva (cuerpo, cuello, patas, cola,
// orejas) y elipsoides, con color por vértice. Así bastan dos materiales para todos los animales.

// ───────────────────────── especies ─────────────────────────
// Colores de pelaje habituales.
const C = {
  blanco: 0xfaf5ea, crema: 0xf1e2c6, negro: 0x2b2725, gris: 0x8b8e97, grisOsc: 0x4a4e58, plata: 0xc9ccd2,
  leonado: 0xdba968, canela: 0xc8773c, choco: 0x6a4331, fuego: 0xc98b4c, naranja: 0xe9903a, naranjaOsc: 0xb4561a,
  oro: 0xe6b860, atigrado: 0x5b4a3c, rosa: 0xf2a6b4, hocico: 0x241c1a, albaricoque: 0xe9b98a, foca: 0x4a3a34,
};

// Estaciones del cuerpo: [z (fracción del largo), lomo, vientre, medio ancho]; alturas relativas al lomo en la cadera.
// H = altura del lomo; len = distancia cadera–hombro.
export const SPECIES = [
  { id: 'galgo', tipo: 'perro', H: .62, len: .52,
    body: [[-.1, -.035, -.1, .035], [0, 0, -.135, .068], [.42, .018, -.115, .058], [.8, 0, -.235, .084], [1, -.012, -.21, .078], [1.1, -.05, -.17, .045]],
    leg: { fx: .048, hx: .055, r0: .034, r1: .017, paw: .027, bend: .04, thigh: .062 },
    neck: { len: .2, ang: .5, r0: .058, r1: .04 },
    head: { r: .07, w: .84, h: .95, l: 1.15 }, snout: { len: .14, rx: .03, ry: .027, y: -.2 },
    ears: { t: 'rosa', s: .075 }, tail: { t: 'latigo', len: .5, r: .016 }, eye: { r: .02, x: .47, y: .16 },
    pal: [{ pat: 'liso', base: C.leonado, belly: C.crema, socks: C.blanco, tip: C.blanco },
      { pat: 'liso', base: C.negro, belly: C.blanco, socks: C.blanco, tip: C.blanco, pecho: C.blanco },
      { pat: 'atigrado', base: C.leonado, a: C.atigrado, belly: C.crema, socks: C.blanco },
      { pat: 'manchas', base: C.blanco, a: C.gris }] },
  { id: 'podenco', tipo: 'perro', H: .54, len: .46,
    body: [[-.1, -.03, -.09, .035], [0, 0, -.13, .07], [.42, .008, -.125, .064], [.8, 0, -.2, .084], [1, -.01, -.185, .078], [1.1, -.045, -.15, .045]],
    leg: { fx: .05, hx: .056, r0: .034, r1: .018, paw: .028, bend: .035, thigh: .06 },
    neck: { len: .17, ang: .45, r0: .058, r1: .042 },
    head: { r: .074, w: .88, h: .96, l: 1.1 }, snout: { len: .12, rx: .031, ry: .028, y: -.2 },
    ears: { t: 'punta', s: .15, w: .62 }, tail: { t: 'hoz', len: .36, r: .016 }, eye: { r: .02, x: .47, y: .15 },
    pal: [{ pat: 'liso', base: C.canela, belly: C.blanco, socks: C.blanco, tip: C.blanco, pecho: C.blanco, nose: 0xb77a5e },
      { pat: 'manchas', base: C.blanco, a: C.canela, nose: 0xb77a5e },
      { pat: 'liso', base: C.leonado, belly: C.crema, socks: C.blanco, tip: C.blanco, nose: 0xb77a5e }] },
  { id: 'mestizo_peq', tipo: 'perro', H: .27, len: .27,
    body: [[-.12, -.03, -.08, .035], [0, 0, -.13, .078], [.45, .004, -.135, .08], [.82, 0, -.15, .086], [1, -.01, -.14, .078], [1.12, -.04, -.11, .045]],
    leg: { fx: .048, hx: .052, r0: .033, r1: .022, paw: .03, bend: .018, thigh: .05 },
    neck: { len: .06, ang: .5, r0: .062, r1: .055 },
    head: { r: .092, w: 1.02, h: .95, l: 1 }, snout: { len: .06, rx: .04, ry: .034, y: -.24 },
    ears: { t: 'mixta', s: .085, w: .7 }, tail: { t: 'hoz', len: .2, r: .02 }, eye: { r: .025, x: .45, y: .1 },
    pal: [{ pat: 'manchas', base: C.blanco, a: C.canela, parche: C.canela },
      { pat: 'liso', base: C.atigrado, belly: C.crema, socks: C.crema, muzzle: C.crema, tip: C.crema },
      { pat: 'manchas', base: C.blanco, a: C.negro, parche: C.negro },
      { pat: 'liso', base: C.oro, belly: C.crema, muzzle: C.crema }] },
  { id: 'mestizo_gra', tipo: 'perro', H: .52, len: .46,
    body: [[-.1, -.035, -.1, .04], [0, 0, -.17, .095], [.42, .005, -.175, .098], [.8, 0, -.215, .112], [1, -.012, -.2, .1], [1.1, -.05, -.16, .055]],
    leg: { fx: .062, hx: .068, r0: .044, r1: .026, paw: .038, bend: .03, thigh: .072 },
    neck: { len: .13, ang: .55, r0: .078, r1: .06 },
    head: { r: .102, w: .98, h: .95, l: 1.05 }, snout: { len: .1, rx: .046, ry: .04, y: -.22 },
    ears: { t: 'caida', s: .11, w: .6 }, tail: { t: 'hoz', len: .32, r: .024 }, eye: { r: .025, x: .45, y: .13 },
    pal: [{ pat: 'liso', base: C.oro, belly: C.crema, muzzle: C.crema, ear: C.canela },
      { pat: 'manchas', base: C.blanco, a: C.choco, parche: C.choco, ear: C.choco },
      { pat: 'liso', base: C.negro, belly: C.negro, socks: C.blanco, pecho: C.blanco, tip: C.blanco },
      { pat: 'silla', base: C.fuego, a: C.negro, muzzle: C.crema, ear: C.negro }] },
  { id: 'bulldog_frances', tipo: 'perro', H: .27, len: .24,
    body: [[-.14, -.035, -.09, .04], [0, 0, -.15, .088], [.42, .004, -.155, .092], [.82, .006, -.19, .118], [1, -.005, -.18, .112], [1.14, -.04, -.14, .06]],
    leg: { fx: .074, hx: .06, r0: .04, r1: .028, paw: .036, bend: .014, thigh: .056 },
    neck: { len: .035, ang: .55, r0: .085, r1: .08 },
    head: { r: .108, w: 1.14, h: .92, l: .95 }, snout: { len: .022, rx: .05, ry: .04, y: -.3, jowls: true },
    ears: { t: 'murcielago', s: .1, w: .58 }, tail: { t: 'munon', len: .03, r: .022 }, eye: { r: .026, x: .52, y: .16 },
    pal: [{ pat: 'liso', base: C.leonado, belly: C.crema, muzzle: C.negro },
      { pat: 'manchas', base: C.blanco, a: C.negro, parche: C.negro, ear: C.negro, muzzle: C.blanco },
      { pat: 'liso', base: 0x3a3330, belly: 0x3a3330, pecho: C.blanco, muzzle: C.negro },
      { pat: 'liso', base: C.crema, belly: C.blanco, muzzle: C.crema }] },
  { id: 'pastor', tipo: 'perro', H: .54, len: .52,
    body: [[-.1, -.06, -.13, .04], [0, -.02, -.19, .098], [.42, .005, -.185, .098], [.8, .02, -.225, .112], [1, .008, -.21, .1], [1.1, -.03, -.16, .055]],
    leg: { fx: .062, hx: .068, r0: .044, r1: .026, paw: .038, bend: .042, thigh: .078 },
    neck: { len: .15, ang: .55, r0: .084, r1: .064 },
    head: { r: .098, w: .95, h: .95, l: 1.08 }, snout: { len: .125, rx: .042, ry: .037, y: -.2 },
    ears: { t: 'punta', s: .115, w: .6 }, tail: { t: 'espeso', len: .42, r: .04 }, eye: { r: .024, x: .45, y: .14 },
    pal: [{ pat: 'silla', base: C.fuego, a: C.negro, muzzle: C.negro, ear: C.negro },
      { pat: 'silla', base: C.oro, a: C.negro, muzzle: C.negro, ear: C.fuego },
      { pat: 'liso', base: C.blanco, belly: C.blanco },
      { pat: 'liso', base: C.negro, belly: C.negro }] },
  { id: 'teckel', tipo: 'perro', H: .2, len: .4,
    body: [[-.08, -.025, -.07, .03], [0, 0, -.125, .068], [.45, .003, -.13, .07], [.84, 0, -.15, .078], [1, -.008, -.14, .072], [1.1, -.04, -.11, .042]],
    leg: { fx: .048, hx: .046, r0: .032, r1: .022, paw: .03, bend: .008, thigh: .042 },
    neck: { len: .075, ang: .6, r0: .058, r1: .046 },
    head: { r: .07, w: .9, h: .95, l: 1.1 }, snout: { len: .1, rx: .029, ry: .026, y: -.2 },
    ears: { t: 'caida', s: .115, w: .62 }, tail: { t: 'fino', len: .22, r: .015 }, eye: { r: .02, x: .47, y: .14 },
    pal: [{ pat: 'fuego', base: C.negro, a: C.fuego },
      { pat: 'liso', base: C.canela, belly: C.canela, ear: 0xa55e2e },
      { pat: 'fuego', base: C.choco, a: C.leonado, nose: 0x5a3a2c },
      { pat: 'liso', base: C.crema, belly: C.blanco, ear: C.leonado }] },
  { id: 'caniche', tipo: 'perro', H: .34, len: .28,
    body: [[-.12, -.03, -.08, .04], [0, 0, -.135, .078], [.45, .006, -.13, .074], [.82, .012, -.165, .094], [1, .004, -.155, .088], [1.12, -.03, -.12, .05]],
    leg: { fx: .048, hx: .05, r0: .03, r1: .017, paw: .026, bend: .02, thigh: .05, pom: .042 },
    neck: { len: .1, ang: .4, r0: .056, r1: .044 },
    head: { r: .076, w: .94, h: .98, l: 1.02, mono: .064 }, snout: { len: .085, rx: .027, ry: .025, y: -.2 },
    ears: { t: 'pompon', s: .1, w: .6 }, tail: { t: 'pompon', len: .12, r: .013 }, eye: { r: .021, x: .45, y: .1 },
    pal: [{ pat: 'liso', base: C.blanco, belly: C.blanco }, { pat: 'liso', base: C.albaricoque, belly: C.albaricoque },
      { pat: 'liso', base: 0x34302e, belly: 0x34302e }, { pat: 'liso', base: C.plata, belly: C.plata },
      { pat: 'liso', base: 0xf4b6cf, belly: 0xf4b6cf }] },
  { id: 'gato_atigrado', tipo: 'gato', base: 'gato', pal: [
    { pat: 'atigrado', base: C.gris, a: C.grisOsc, belly: C.plata, muzzle: C.blanco, nose: C.rosa, iris: 0x8fc24a },
    { pat: 'atigrado', base: 0xb89a78, a: C.atigrado, belly: C.crema, muzzle: C.blanco, socks: C.blanco, nose: C.rosa, iris: 0xd9b23a }] },
  { id: 'gato_negro', tipo: 'gato', base: 'gato', pal: [
    { pat: 'liso', base: 0x262329, belly: 0x262329, nose: 0x15131a, iris: 0xf2c53d },
    { pat: 'liso', base: 0x262329, belly: 0x262329, pecho: C.blanco, socks: C.blanco, muzzle: C.blanco, nose: C.rosa, iris: 0x9fd24f }] },
  { id: 'gato_naranja', tipo: 'gato', base: 'gato', pal: [
    { pat: 'atigrado', base: C.naranja, a: C.naranjaOsc, belly: C.crema, muzzle: C.blanco, nose: C.rosa, iris: 0xe0a52e },
    { pat: 'atigrado', base: C.naranja, a: C.naranjaOsc, belly: C.blanco, muzzle: C.blanco, socks: C.blanco, pecho: C.blanco, nose: C.rosa, iris: 0x9fd24f }] },
  { id: 'gato_siames', tipo: 'gato', base: 'gato', slim: true, pal: [
    { pat: 'puntos', base: C.crema, a: C.foca, belly: C.blanco, nose: 0x3a2c28, iris: 0x4aa3f0 },
    { pat: 'puntos', base: 0xf6ecdc, a: 0x8a8088, belly: C.blanco, nose: 0x6f6470, iris: 0x4aa3f0 }] },
  { id: 'gato_tricolor', tipo: 'gato', base: 'gato', pal: [
    { pat: 'manchas', base: C.blanco, a: C.naranja, b: C.negro, nose: C.rosa, iris: 0x9fd24f },
    { pat: 'manchas', base: C.blanco, a: C.negro, b: C.naranja, nose: C.rosa, iris: 0xe0a52e }] },
  { id: 'conejo', tipo: 'otro', H: .165, len: .17, hop: true,
    body: [[-.2, -.06, -.1, .04], [0, 0, -.15, .086], [.45, -.002, -.15, .084], [.85, -.03, -.145, .07], [1.05, -.05, -.13, .05], [1.2, -.065, -.11, .03]],
    leg: { fx: .04, hx: .06, r0: .026, r1: .02, paw: .026, bend: .006, thigh: .055, pieLargo: 1.9 },
    neck: { len: .03, ang: .9, r0: .055, r1: .05 },
    head: { r: .066, w: .98, h: .98, l: 1.08 }, snout: { len: .022, rx: .034, ry: .03, y: -.2, bigotes: true },
    ears: { t: 'conejo', s: .17, w: .42 }, tail: { t: 'borla', len: .035, r: .035 }, eye: { r: .02, x: .56, y: .12, z: .62 },
    pal: [{ pat: 'liso', base: C.blanco, belly: C.blanco, nose: C.rosa, inner: C.rosa },
      { pat: 'liso', base: 0xb7a48c, belly: C.crema, tip: C.blanco, nose: C.rosa },
      { pat: 'manchas', base: C.blanco, a: C.negro, ear: C.negro, nose: C.rosa },
      { pat: 'liso', base: C.gris, belly: C.plata, tip: C.blanco, nose: C.rosa }] },
  { id: 'loro', tipo: 'otro', ave: true, H: .3, len: .22, pal: [
    { cuerpo: 0x3fae4a, vientre: 0x7fd05a, cabeza: 0xf4d23c, ala: 0x2f9a48, alaP: 0x2a6fd6, cola: 0x2f8f44, colaP: 0xe2463c, pico: 0x4a4744, cara: 0xf4d23c },
    { cuerpo: 0xe23b3b, vientre: 0xe23b3b, cabeza: 0xe23b3b, ala: 0xf2c53d, alaP: 0x2a6fd6, cola: 0xe23b3b, colaP: 0x2a6fd6, pico: 0xf1e2c6, cara: 0xfaf5ea },
    { cuerpo: 0x8d9299, vientre: 0xa9adb3, cabeza: 0xa9adb3, ala: 0x7b8088, alaP: 0x565a64, cola: 0xd93a34, colaP: 0xd93a34, pico: 0x2b2725, cara: 0xf0f0f0 },
    { cuerpo: 0x2f86e0, vientre: 0xf4c531, cabeza: 0x2f86e0, ala: 0x2f86e0, alaP: 0x1f5fb8, cola: 0x2f86e0, colaP: 0xf4c531, pico: 0x2b2725, cara: 0xfaf5ea }] },
];

// Plantilla común de los gatos (los ids gato_* solo cambian el pelaje).
const GATO = { H: .235, len: .26,
  body: [[-.1, -.03, -.08, .03], [0, 0, -.125, .066], [.45, .008, -.13, .068], [.84, 0, -.125, .066], [1, -.01, -.115, .06], [1.1, -.035, -.09, .036]],
  leg: { fx: .038, hx: .042, r0: .028, r1: .018, paw: .024, bend: .014, thigh: .044 },
  neck: { len: .04, ang: .6, r0: .052, r1: .05 },
  head: { r: .076, w: 1.1, h: .92, l: .95 }, snout: { len: .016, rx: .034, ry: .026, y: -.26, bigotes: true },
  ears: { t: 'gato', s: .062, w: .8 }, tail: { t: 'gato', len: .3, r: .017 }, eye: { r: .021, x: .43, y: .08, slit: true } };

function spec(id) {
  const s = SPECIES.find(x => x.id === id) || SPECIES[2];
  if (s.base !== 'gato') return s;
  const g = Object.assign({}, GATO, s);
  if (s.slim) {
    g.head = Object.assign({}, GATO.head, { w: 1, l: 1.02 }); g.ears = { t: 'gato', s: .078, w: .82 };
    g.body = GATO.body.map(b => [b[0], b[1], b[2] * .92, b[3] * .88]);
  }
  return g;
}

// ───────────────────────── cachés y utilidades de geometría ─────────────────────────
let T = null;
const GEO = new Map(), MAT = new Map(), SIZE = new Map();
let _col = null;

function mat(key, make) { let m = MAT.get(key); if (!m) { m = make(); MAT.set(key, m); } return m; }
const furMat = () => mat('fur', () => new T.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: 0 }));
const glossMat = () => mat('gloss', () => new T.MeshStandardMaterial({ vertexColors: true, roughness: .18, metalness: .1 }));

// Generador determinista.
function rng(seed) { let a = (seed >>> 0) || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const newB = () => ({ p: [], c: [], i: [] });
function vtx(B, x, y, z, hex) {
  _col.setHex(hex);
  B.p.push(x, y, z); B.c.push(_col.r, _col.g, _col.b);
  return B.p.length / 3 - 1;
}
const pick = (col, x, y, z, u, s) => typeof col === 'function' ? col(x, y, z, u, s) : col;

// Tubo de sección elíptica sobre una curva del plano YZ. R: [[y, z, rx, ry], ...].
// Tapas: 'r' redondeada, 'p' en punta (a distancia d), null abierta. s = seno del ángulo (+1 «arriba» de la sección).
function tube(B, R, n, col, o = {}) {
  const m = R.length, x0 = o.x || 0, rings = [], capA = o.a === undefined ? 'r' : o.a, capB = o.b === undefined ? 'r' : o.b;
  const tan = R.map((_, i) => {
    const a = R[Math.max(0, i - 1)], b = R[Math.min(m - 1, i + 1)], ty = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(ty, tz) || 1;
    return [ty / l, tz / l];
  });
  const f = R[0], l = R[m - 1], ra = Math.min(f[2], f[3]), rb = Math.min(l[2], l[3]);
  if (capA === 'r') rings.push([f[0] - tan[0][0] * ra * .7, f[1] - tan[0][1] * ra * .7, f[2] * .7, f[3] * .7, tan[0], 0]);
  R.forEach((r, i) => rings.push([r[0], r[1], r[2], r[3], tan[i], m > 1 ? i / (m - 1) : 0]));
  if (capB === 'r') rings.push([l[0] + tan[m - 1][0] * rb * .7, l[1] + tan[m - 1][1] * rb * .7, l[2] * .7, l[3] * .7, tan[m - 1], 1]);
  const base = B.p.length / 3, k = rings.length;
  for (const r of rings) {
    const ny = r[4][1], nz = -r[4][0];
    for (let j = 0; j < n; j++) {
      const a = j / n * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a);
      const x = x0 + r[2] * cs, y = r[0] + ny * r[3] * sn, z = r[1] + nz * r[3] * sn;
      vtx(B, x, y, z, pick(col, x, y, z, r[5], sn));
    }
  }
  for (let i = 0; i < k - 1; i++) for (let j = 0; j < n; j++) {
    const a = base + i * n + j, b = base + i * n + (j + 1) % n, c = a + n, d = b + n;
    B.i.push(a, b, c, b, d, c);
  }
  if (capA) {
    const r = rings[0], d = capA === 'r' ? ra * .32 : (o.da || 0), y = r[0] - r[4][0] * d, z = r[1] - r[4][1] * d;
    const c = vtx(B, x0, y, z, pick(col, x0, y, z, 0, 0));
    for (let j = 0; j < n; j++) B.i.push(c, base + (j + 1) % n, base + j);
  }
  if (capB) {
    const r = rings[k - 1], d = capB === 'r' ? rb * .32 : (o.db || 0), y = r[0] + r[4][0] * d, z = r[1] + r[4][1] * d;
    const c = vtx(B, x0, y, z, pick(col, x0, y, z, 1, 0)), q = base + (k - 1) * n;
    for (let j = 0; j < n; j++) B.i.push(c, q + j, q + (j + 1) % n);
  }
}

// Elipsoide (anillos a lo largo de Z).
function ellip(B, c, rx, ry, rz, n, nr, col) {
  const R = [];
  for (let i = 1; i < nr; i++) { const th = Math.PI * i / nr, s = Math.sin(th); R.push([c[1], c[2] - rz * Math.cos(th), rx * s, ry * s]); }
  const d = rz * (1 - Math.cos(Math.PI / nr));
  tube(B, R, n, col, { x: c[0], a: 'p', b: 'p', da: d, db: d });
}

function finish(B) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(B.p, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(B.c, 3));
  g.setIndex(B.i);
  g.computeVertexNormals();
  g.userData.tris = B.i.length / 3;
  return g;
}

// Interpolación Catmull-Rom de estaciones para que el lomo y el vientre queden suaves.
function resample(S, n) {
  const out = [], m = S.length;
  for (let i = 0; i < n; i++) {
    const f = i / (n - 1) * (m - 1), k = Math.min(m - 2, Math.floor(f)), t = f - k;
    const p0 = S[Math.max(0, k - 1)], p1 = S[k], p2 = S[k + 1], p3 = S[Math.min(m - 1, k + 2)];
    out.push(p1.map((_, j) => .5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t * t * t)));
  }
  return out;
}

// ───────────────────────── pelajes ─────────────────────────
// Devuelve col(parte) -> función de color por vértice.
function makePaint(sp, P, rnd) {
  const ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28, rnd() * 6.28], L = sp.len, fq = 6.5 / L;
  const noise = (x, y, z) => Math.sin(x * fq * 1.3 + ph[0]) * Math.sin(z * fq + ph[1]) + .7 * Math.sin(y * fq * 1.1 + ph[2]) * Math.cos(z * fq * .6 + ph[3]);
  const earPick = [rnd() < .6, rnd() < .6], inner = P.inner || (sp.tipo === 'perro' ? null : C.rosa);
  const upright = ['punta', 'gato', 'murcielago', 'conejo'].includes(sp.ears.t);
  const patch = (x, y, z) => { const v = noise(x, y, z); return v > .35 ? P.a : (P.b && v < -.55 ? P.b : P.base); };
  return (part, side) => (x, y, z, u, s) => {
    if (part === 'nose') return P.nose || C.hocico;
    if (part === 'pom') return P.base;
    if (part === 'paw') return P.socks || (P.pat === 'fuego' || P.pat === 'puntos' ? P.a : P.pat === 'manchas' ? P.base : P.base);
    if (part === 'ear') {
      if (upright && inner && s < -.25 && u < .85) return inner;
      if (P.ear) return P.ear;
      if (P.pat === 'puntos') return P.a;
      if (P.pat === 'manchas') return earPick[side > 0 ? 1 : 0] ? P.a : (P.b || P.base);
      if (P.pat === 'atigrado') return P.base;
      return P.pat === 'fuego' ? P.base : (P.ear2 || P.base);
    }
    if (part === 'leg') {
      if (P.socks && u > .7) return P.socks;
      if (P.pat === 'fuego' && u > .55) return P.a;
      if (P.pat === 'puntos' && u > .4) return P.a;
      if (P.pat === 'atigrado' && u > .3 && u < .7) return P.a;
      if (P.pat === 'manchas') return u < .35 ? patch(x + side * .05, y, z) : P.base;
      return P.base;
    }
    if (part === 'tail') {
      if (P.tip && u > .78) return P.tip;
      if (P.pat === 'puntos') return P.a;
      if (P.pat === 'atigrado') return Math.round(u * 6) % 2 === 1 ? P.a : P.base;
      if (P.pat === 'manchas') return u > .35 ? P.a : P.base;
      if (P.pat === 'silla') return s > -.2 ? P.a : P.base;
      return P.base;
    }
    if (part === 'snout') {
      if (P.muzzle && (P.pat !== 'silla' || u > .3)) return P.muzzle;
      if (P.pat === 'puntos') return P.a;
      if (P.pat === 'fuego') return s < .35 ? P.a : P.base;
      if (P.pat === 'manchas') return P.base;
      return P.pat === 'atigrado' ? (P.belly || P.base) : P.base;
    }
    if (part === 'skull') {
      const hr = sp.head.r;
      if (P.pat === 'puntos') return z > hr * .15 && Math.abs(x) < hr * .8 && y < hr * .55 ? P.a : P.base;
      if (P.pat === 'manchas') {
        if (Math.abs(x) < hr * .22 && z > 0) return P.base;                       // lista blanca en la frente
        if (P.parche) return x > 0 ? P.parche : P.base;                           // parche en un ojo
        return x > 0 ? P.a : (P.b || P.a);
      }
      if (P.pat === 'atigrado') return y > hr * .25 && Math.abs(Math.sin(x / hr * 5.2)) > .62 ? P.a : (y < -hr * .45 ? (P.belly || P.base) : P.base);
      if (P.pat === 'fuego') return (y < -hr * .35 || (z > hr * .6 && y > hr * .3 && Math.abs(Math.abs(x) - hr * .42) < hr * .2)) ? P.a : P.base;
      if (P.pat === 'silla') return z > hr * .55 && y < hr * .2 ? (P.muzzle || P.base) : P.base;
      return y < -hr * .5 && P.belly ? P.belly : P.base;
    }
    if (part === 'neck') {
      if (P.pecho && s < -.2) return P.pecho;
      if (P.pat === 'manchas') return P.base;
      if (P.pat === 'silla') return s > .5 ? P.a : P.base;
      if (P.pat === 'fuego') return s < -.6 ? P.a : P.base;
      return s < -.5 && P.belly ? P.belly : P.base;
    }
    // cuerpo
    if (P.pecho && z > L * .82 && s < .1) return P.pecho;
    if (P.pat === 'manchas') return patch(x, y, z);
    if (P.pat === 'atigrado') { if (s < -.55) return P.belly || P.base; return s > -.35 && Math.round(u * 10) % 2 === 1 ? P.a : P.base; }
    if (P.pat === 'silla') return s > .15 && u > .12 && u < .86 ? P.a : P.base;
    if (P.pat === 'fuego') return z > L * .9 && s < -.2 ? P.a : P.base;
    return s < -.6 && P.belly ? P.belly : P.base;
  };
}

// ───────────────────────── cuadrúpedos ─────────────────────────
const TAIL_UP = { latigo: 0, hoz: .85, espeso: 0, fino: .1, munon: 0, pompon: .7, gato: .45, borla: 0 };

function quadGeos(sp, v) {
  const key = sp.id + ':' + v;
  let G = GEO.get(key);
  if (G) return G;
  const P = sp.pal[v], rnd = rng(v * 7919 + sp.id.length * 131 + sp.id.charCodeAt(0)), paint = makePaint(sp, P, rnd);
  const L = sp.len, lg = sp.leg, hd = sp.head, hr = hd.r, sn = sp.snout, cat = sp.tipo === 'gato';
  G = { tris: 0 };
  // Torso
  let B = newB();
  const st = resample(sp.body, 11).map(s => [(s[1] + s[2]) / 2, s[0] * L, Math.max(.012, s[3]), Math.max(.012, (s[1] - s[2]) / 2)]);
  tube(B, st, 10, paint('body'));
  G.torso = finish(B);
  // Puntos de anclaje (interpolando estaciones)
  const at = zf => { const S = sp.body; for (let i = 0; i < S.length - 1; i++) if (zf <= S[i + 1][0]) { const t = (zf - S[i][0]) / (S[i + 1][0] - S[i][0]); return S[i].map((a, j) => a + (S[i + 1][j] - a) * t); } return S[S.length - 1]; };
  const sh = at(.9), hp = at(.04), ch = at(.72);
  G.fy = sh[1] - (sh[1] - sh[2]) * .55; G.fz = .9 * L;
  G.hy = hp[1] - (hp[1] - hp[2]) * .5; G.hz = .04 * L;
  G.Lf = sp.H + G.fy; G.Lh = sp.H + G.hy;
  G.chest = [ch[3], (ch[1] - ch[2]) / 2, (ch[1] + ch[2]) / 2, .74 * L];
  G.depth = -Math.min(...sp.body.map(s => s[2])); G.rump = -hp[2];
  // Cuello
  const nk = sp.neck, top = at(1);
  G.neckP = [0, top[1] - nk.r0 * .95, L * 1.0];
  G.neckV = [0, Math.cos(nk.ang) * nk.len, Math.sin(nk.ang) * nk.len];
  B = newB();
  tube(B, [[-G.neckV[1] * .25, -G.neckV[2] * .25, nk.r0 * 1.1, nk.r0 * 1.15], [G.neckV[1] * .45, G.neckV[2] * .45, (nk.r0 + nk.r1) / 2, (nk.r0 + nk.r1) / 2], [G.neckV[1], G.neckV[2], nk.r1, nk.r1]], 8, paint('neck'), { a: null, b: null });
  G.neck = finish(B);
  G.headP = [0, G.neckV[1] + hr * .28, G.neckV[2] + hr * .32];
  // Cabeza: cráneo + hocico + trufa
  B = newB();
  const rx = hr * hd.w, ry = hr * hd.h, rz = hr * hd.l;
  ellip(B, [0, 0, 0], rx, ry, rz, 12, 7, paint('skull'));
  const sy = sn.y * hr, z0 = rz * .58, z1 = rz * .86 + sn.len;
  tube(B, [[sy + sn.ry * .2, z0, sn.rx * 1.45, sn.ry * 1.45], [sy, (z0 + z1) / 2, sn.rx * 1.18, sn.ry * 1.15], [sy - sn.ry * .08, z1, sn.rx, sn.ry]], 8, paint('snout'), { a: null });
  if (sn.jowls) { for (const sx of [-1, 1]) ellip(B, [sx * sn.rx * .62, sy - sn.ry * .55, z1 - sn.rx * .25], sn.rx * .62, sn.ry * .7, sn.rx * .6, 6, 4, paint('snout')); }
  if (sn.bigotes) { for (const sx of [-1, 1]) ellip(B, [sx * sn.rx * .52, sy - sn.ry * .2, z1 + sn.rx * .05], sn.rx * .6, sn.ry * .62, sn.rx * .5, 5, 3, () => P.muzzle || (P.pat === 'puntos' ? P.a : P.pat === 'manchas' ? P.base : P.belly || P.base)); }
  const nr = cat || sp.id === 'conejo' ? sn.rx * .3 : sn.rx * .5;
  ellip(B, [0, sy + sn.ry * (cat ? .25 : .5), z1 + (sn.jowls ? sn.rx * .25 : sn.rx * .5)], nr * 1.15, nr * .85, nr * .8, 6, 4, paint('nose'));
  if (hd.mono) ellip(B, [0, ry * .78, -rz * .05], hd.mono, hd.mono * .9, hd.mono, 6, 4, paint('pom'));
  G.head = finish(B);
  // Ojos (malla aparte para poder cerrarlos): pupila oscura o iris de color, y brillo
  B = newB();
  const e = sp.eye, ex = e.x * rx, ey = e.y * hr;
  const ez = e.z ? e.z * rz : rz * Math.sqrt(Math.max(.05, 1 - (ex / rx) ** 2 - (ey / ry) ** 2)) * .93;
  const iris = P.iris || e.iris;
  for (const sx of [-1, 1]) {
    const px = sx * ex, out = e.z ? sx * e.r * .35 : 0;
    ellip(B, [px + out, 0, ez], e.r, e.r * 1.08, e.r * .62, 7, 4, e.slit && iris ? iris : 0x17120f);
    if (e.slit && iris) ellip(B, [px, 0, ez + e.r * .42], e.r * .3, e.r * .85, e.r * .3, 4, 3, 0x0d0b0a);
    ellip(B, [px + out + e.r * .3, e.r * .38, ez + e.r * .5], e.r * .34, e.r * .34, e.r * .22, 4, 2, 0xffffff);
  }
  G.eyes = finish(B); G.eyeY = ey;
  // Lengua (solo visible cuando están contentos o corren)
  if (sp.tipo === 'perro') { B = newB(); ellip(B, [0, -sn.rx * .9, 0], sn.rx * .5, sn.rx * .95, sn.rx * .22, 6, 3, 0xf08a9a); G.tongue = finish(B); G.tongueP = [0, sy - sn.ry * .75, z1 - sn.rx * .25]; }
  // Orejas
  const er = sp.ears, eh = er.s, ew = eh * (er.w || .6), th = eh * .1;
  const ear = (type, side) => {
    const b = newB(), c = paint('ear', side);
    if (type === 'punta') tube(b, [[0, 0, ew * .52, th * 1.6], [eh * .5, -eh * .02, ew * .4, th], [eh, -eh * .04, ew * .07, th * .5]], 6, c, { a: null, b: 'p', db: eh * .04 });
    else if (type === 'gato') tube(b, [[0, 0, ew * .6, th * 2.2], [eh * .5, -eh * .03, ew * .4, th * 1.2], [eh, -eh * .06, ew * .06, th * .5]], 6, c, { a: null, b: 'p', db: eh * .05 });
    else if (type === 'murcielago') tube(b, [[0, 0, ew * .42, th * 1.6], [eh * .45, 0, ew * .52, th], [eh * .85, 0, ew * .36, th * .8]], 6, c, { a: null });
    else if (type === 'conejo') tube(b, [[0, 0, ew * .3, th * 1.3], [eh * .35, 0, ew * .5, th], [eh * .8, 0, ew * .42, th * .8]], 6, c, { a: null });
    else if (type === 'rosa') tube(b, [[0, 0, th * 1.4, ew * .4], [-eh * .12, -eh * .5, th, ew * .5], [-eh * .3, -eh * .95, th * .7, ew * .22]], 6, c, { a: null });
    else if (type === 'doblada') tube(b, [[0, 0, ew * .52, th * 1.6], [eh * .5, 0, ew * .42, th], [eh * .72, eh * .2, ew * .3, th], [eh * .55, eh * .42, ew * .12, th * .7]], 6, c, { a: null });
    else { // caída / pompón
      tube(b, [[0, 0, th * 1.5, ew * .4], [-eh * .5, 0, th * 1.5, ew * .55], [-eh * .92, 0, th * 1.3, ew * .4]], 6, c, { a: null });
      if (type === 'pompon') ellip(b, [0, -eh * .95, 0], ew * .45, ew * .62, ew * .62, 5, 3, paint('pom'));
    }
    return finish(b);
  };
  const tL = er.t === 'mixta' ? 'doblada' : er.t, tR = er.t === 'mixta' ? 'caida' : er.t;
  G.ears = [ear(tL, -1), ear(tR, 1)]; G.earT = [tL, tR];
  // Cola
  const tl = sp.tail, TL = tl.len, tr = tl.r, tc = paint('tail');
  B = newB();
  if (tl.t === 'latigo') tube(B, [[0, 0, tr, tr], [-.3 * TL, -.12 * TL, tr * .9, tr * .9], [-.65 * TL, -.18 * TL, tr * .75, tr * .75], [-.86 * TL, -.3 * TL, tr * .6, tr * .6], [-.88 * TL, -.46 * TL, tr * .42, tr * .42]], 6, tc);
  else if (tl.t === 'hoz') tube(B, [[0, 0, tr, tr], [.3 * TL, -.22 * TL, tr * 1.05, tr * 1.05], [.62 * TL, -.2 * TL, tr, tr], [.84 * TL, -.02 * TL, tr * .8, tr * .8], [.88 * TL, .16 * TL, tr * .5, tr * .5]], 6, tc);
  else if (tl.t === 'espeso') tube(B, [[0, 0, tr * .6, tr * .6], [-.3 * TL, -.16 * TL, tr, tr], [-.65 * TL, -.26 * TL, tr * 1.08, tr * 1.08], [-.95 * TL, -.34 * TL, tr * .5, tr * .5]], 6, tc);
  else if (tl.t === 'fino') tube(B, [[0, 0, tr, tr], [.06 * TL, -.5 * TL, tr * .8, tr * .8], [.2 * TL, -TL, tr * .4, tr * .4]], 6, tc);
  else if (tl.t === 'pompon') { tube(B, [[0, 0, tr, tr], [.55 * TL, -.25 * TL, tr, tr]], 6, tc, { a: null, b: null }); ellip(B, [0, .75 * TL, -.32 * TL], TL * .34, TL * .34, TL * .34, 6, 4, paint('pom')); }
  else if (tl.t === 'gato') tube(B, [[0, 0, tr, tr], [.12 * TL, -.25 * TL, tr * 1.05, tr * 1.05], [.3 * TL, -.45 * TL, tr, tr]], 6, (x, y, z, u, s) => tc(x, y, z, u * .5, s));
  else ellip(B, [0, tr * .2, -tr * .4], tr, tr, tr, 7, 5, () => P.tip || P.base);
  G.tail = finish(B); G.tailUp = TAIL_UP[tl.t] || 0;
  if (tl.t === 'gato') {
    B = newB();
    tube(B, [[0, 0, tr, tr], [.22 * TL, -.12 * TL, tr * .98, tr * .98], [.42 * TL, -.06 * TL, tr * .9, tr * .9], [.52 * TL, .08 * TL, tr * .7, tr * .7]], 6, (x, y, z, u, s) => tc(x, y, z, .5 + u * .5, s));
    G.tail2 = finish(B); G.tail2P = [0, .3 * TL, -.45 * TL];
  }
  G.tailP = [0, sp.body[0][1] + (tl.t === 'borla' ? -.03 : .012), sp.body[0][0] * L * (tl.t === 'borla' ? 1 : .75)];
  // Patas (misma geometría a izquierda y derecha)
  const leg = (Lg, hind) => {
    const b = newB(), c = paint('leg', 1), pr = lg.paw, bd = lg.bend * (hind ? 1 : .35), y1 = -(Lg - pr * .9);
    tube(b, [[Lg * .06, 0, lg.r0 * 1.05, hind ? lg.thigh : lg.r0 * 1.35], [y1 * .42, hind ? bd : bd * .5, lg.r0 * .85, hind ? lg.thigh * .62 : lg.r0 * .95], [y1 * .76, hind ? -bd * .9 : -bd * .4, (lg.r0 + lg.r1) * .5 * .9, (lg.r0 + lg.r1) * .5 * .9], [y1, 0, lg.r1, lg.r1]], 6, c, { a: null, b: null });
    const fl = hind && lg.pieLargo ? lg.pieLargo : 1;
    ellip(b, [0, -Lg + pr * .62, pr * .35 * fl], pr, pr * .62, pr * 1.2 * fl, lg.pom ? 5 : 6, lg.pom ? 3 : 4, paint('paw'));
    if (lg.pom) ellip(b, [0, y1 + lg.pom * .55, 0], lg.pom, lg.pom, lg.pom, 5, 3, paint('pom'));
    return finish(b);
  };
  G.legF = leg(G.Lf, false); G.legH = leg(G.Lh, true);
  G.tris = [G.torso, G.neck, G.head, G.eyes, G.ears[0], G.ears[1], G.tail, G.legF, G.legF, G.legH, G.legH].reduce((a, g) => a + g.userData.tris, 0)
    + (G.tail2 ? G.tail2.userData.tris : 0) + (G.tongue ? G.tongue.userData.tris : 0);
  // Postura sentada: se busca el ángulo con el que las patas delanteras llegan al suelo
  G.sitY = G.rump * .96;
  let lo = 0, hi = .88;
  for (let i = 0; i < 18; i++) { const p = (lo + hi) / 2; (G.sitY + G.fy * Math.cos(p) + G.fz * Math.sin(p) < G.Lf) ? lo = p : hi = p; }
  G.sitP = (lo + hi) / 2;
  G.sitFs = Math.min(1, (G.sitY + G.fy * Math.cos(G.sitP) + G.fz * Math.sin(G.sitP)) / G.Lf);
  // Postura dormida: cuánto baja el cuello para apoyar la cabeza
  G.lieY = G.depth * .96;
  const hv = [G.headP[1], G.headP[2]], d = Math.hypot(hv[0], hv[1]), a0 = Math.atan2(hv[0], hv[1]);
  const want = (hr * hd.h * .92 - (G.lieY + G.neckP[1])) / d;
  G.sleepNeck = Math.max(0, a0 - Math.asin(Math.max(-1, Math.min(1, want))));
  GEO.set(key, G);
  return G;
}

function mesh(g, m, parent, shadow) { const o = new T.Mesh(g, m); o.castShadow = !!shadow; if (parent) parent.add(o); return o; }
function grp(parent, x = 0, y = 0, z = 0) { const g = new T.Group(); g.position.set(x, y, z); if (parent) parent.add(g); return g; }
const lerp = (a, b, t) => a + (b - a) * t;
const MODES = ['idle', 'walk', 'run', 'sit', 'happy', 'sleep'];

function buildQuad(sp, seed) {
  const rnd = rng(seed * 2654435761 + 17), v = (seed >>> 0) % sp.pal.length, G = quadGeos(sp, v);
  const fur = furMat(), gloss = glossMat(), sc = .93 + rnd() * .14, dog = sp.tipo === 'perro', cat = sp.tipo === 'gato';
  const group = new T.Group(), root = grp(group); root.scale.setScalar(sc);
  const body = grp(root, 0, sp.H, 0);
  const torso = mesh(G.torso, fur, body, true);
  const neck = grp(body, ...G.neckP); mesh(G.neck, fur, neck, true);
  const head = grp(neck, ...G.headP); mesh(G.head, fur, head, true);
  const eyes = mesh(G.eyes, gloss, head); eyes.position.y = G.eyeY;
  let tongue = null;
  if (G.tongue) { tongue = mesh(G.tongue, fur, head); tongue.position.set(...G.tongueP); tongue.scale.setScalar(.001); }
  const hr = sp.head.r, rx = hr * sp.head.w, ry = hr * sp.head.h;
  const ears = G.ears.map((g, i) => {
    const sx = i ? 1 : -1, t = G.earT[i], up = ['punta', 'gato', 'murcielago', 'conejo', 'doblada'].includes(t);
    const e = up ? grp(head, sx * rx * (t === 'conejo' ? .3 : t === 'gato' ? .58 : .5), ry * (t === 'gato' ? .62 : .72), -hr * .12)
      : t === 'rosa' ? grp(head, sx * rx * .7, ry * .62, -hr * .25) : grp(head, sx * rx * .86, ry * .42, -hr * .05);
    e.rotation.z = up ? -sx * (t === 'conejo' ? .16 : t === 'murcielago' ? .3 : .34) : sx * (t === 'rosa' ? .2 : .22);
    if (up) e.rotation.x = t === 'conejo' ? -.25 : -.08;
    e.userData.b = [e.rotation.x, e.rotation.z, sx, up ? 1 : 0];
    mesh(g, fur, e, true);
    return e;
  });
  const tail = grp(body, ...G.tailP); mesh(G.tail, fur, tail, true);
  let tail2 = null;
  if (G.tail2) { tail2 = grp(tail, ...G.tail2P); mesh(G.tail2, fur, tail2, true); }
  const lg = sp.leg, legs = [
    grp(body, lg.fx, G.fy, G.fz), grp(body, -lg.fx, G.fy, G.fz),
    grp(body, lg.hx, G.hy, G.hz), grp(body, -lg.hx, G.hy, G.hz)];
  legs.forEach((l, i) => mesh(i < 2 ? G.legF : G.legH, fur, l, true));
  // Anclajes para accesorios (los accesorios están modelados para un cuello de 5 cm de radio, etc.)
  const nk = sp.neck, neckAnchor = grp(neck, 0, G.neckV[1] * .5, G.neckV[2] * .5);
  neckAnchor.rotation.x = nk.ang; neckAnchor.scale.setScalar((nk.r0 + nk.r1) / 2 / .05 * 1.05);
  const backAnchor = grp(body, 0, G.chest[2], G.chest[3]); backAnchor.scale.set(G.chest[0] / .1, G.chest[1] / .1, Math.max(.5, sp.len / .5));
  const headAnchor = grp(head, rx * .42, ry * .86, hr * .1); headAnchor.scale.setScalar(hr / .08); headAnchor.rotation.z = -.35;

  if (!SIZE.has(sp.id)) {
    const earTop = ['punta', 'gato', 'murcielago', 'conejo'].includes(sp.ears.t) ? sp.ears.s * .9 : 0;
    SIZE.set(sp.id, [sp.H + G.neckP[1] + G.headP[1] + ry + earTop, sp.len * 1.25 + G.neckV[2] + hr * 1.6 + sp.snout.len + (sp.tail.t === 'latigo' || sp.tail.t === 'espeso' || sp.tail.t === 'gato' ? sp.tail.len * .45 : .03)]);
  }
  const size = SIZE.get(sp.id), ph0 = rnd() * 10;
  const w = { idle: 1, walk: 0, run: 0, sit: 0, happy: 0, sleep: 0 };
  let gait = rnd() * 6.28, first = true;
  const cad = Math.max(8, Math.min(16, 6.4 / Math.sqrt(G.Lf)));
  const o = {};

  // t: tiempo en s; dt: paso (para las transiciones); mode; k: intensidad/velocidad (1 por defecto)
  function animate(t, dt, mode = 'idle', k = 1) {
    if (!(mode in w)) mode = 'idle';
    const a = first || !(dt > 0) ? 1 : 1 - Math.exp(-dt * 9); first = false;
    for (const m of MODES) w[m] += ((m === mode ? 1 : 0) - w[m]) * a;
    gait += (dt > 0 ? dt : 0) * cad * k * (w.run > .5 ? 1.35 : 1);
    const tt = t + ph0, sg = Math.sin(gait), p = G.sitP;
    // Pose acumulada
    o.y = 0; o.by = 0; o.bp = 0; o.br = 0; o.nk = 0; o.hx = 0; o.hy = 0; o.hz = 0; o.tx = 0; o.wag = 0; o.t2 = 0; o.ty = 0;
    o.l0 = 0; o.l1 = 0; o.l2 = 0; o.l3 = 0; o.hs = 1; o.fs = 1; o.t2y = 0; o.eye = 0; o.tg = 0; o.ear = 0; o.br2 = 0;
    const blink = (tt % 3.7) < .13 ? 1 : 0;
    if (w.idle > .003) {
      const q = w.idle;
      o.by += q * (sp.H + Math.sin(tt * 2) * .004); o.hy += q * Math.sin(tt * .6) * .3; o.hz += q * Math.max(0, Math.sin(tt * .37) - .7) * .9;
      o.wag += q * (dog ? Math.sin(tt * 5) * .22 : Math.sin(tt * 1.3) * .3); o.t2 += q * Math.sin(tt * 1.3 + 1) * .35;
      o.eye += q * blink; o.ear += q * Math.max(0, Math.sin(tt * 1.9) - .93) * 5;
    }
    if (w.walk > .003) {
      const q = w.walk, A = sp.hop ? .5 : .46;
      if (sp.hop) { // saltitos de conejo
        const h = Math.max(0, Math.sin(gait)); o.y += q * h * .05; o.by += q * sp.H; o.bp += q * (-.1 * Math.cos(gait));
        o.l0 += q * A * sg; o.l1 += q * A * sg; o.l2 -= q * A * 1.2 * sg; o.l3 -= q * A * 1.2 * sg; o.ear += q * h * .8;
      } else {
        o.by += q * (sp.H - Math.abs(Math.cos(gait)) * .012 * sp.H / .4); o.br += q * Math.sin(gait) * .03;
        o.l0 += q * A * sg; o.l3 += q * A * sg; o.l1 -= q * A * sg; o.l2 -= q * A * sg;
        o.hx += q * Math.sin(gait * 2) * .04; o.wag += q * (dog ? Math.sin(tt * 7) * .32 : Math.sin(tt * 2) * .2);
        o.tx += q * (cat ? -.35 : 0); o.t2 += q * Math.sin(tt * 2) * .2;
      }
      o.eye += q * blink;
    }
    if (w.run > .003) {
      const q = w.run, A = .9, f = Math.sin(gait), h = Math.sin(gait + 2.5), air = Math.max(0, Math.sin(gait + 1.2));
      o.by += q * sp.H; o.y += q * air * sp.H * .16; o.bp += q * Math.sin(gait + .6) * .13;
      o.l0 += q * A * f; o.l1 += q * A * Math.sin(gait + .35); o.l2 += q * A * h; o.l3 += q * A * Math.sin(gait + 2.85);
      o.hx += q * -.12; o.tx += q * (cat ? -.3 : G.tailUp > .5 ? -.45 : .75); o.wag += q * Math.sin(tt * 9) * .15; o.tg += q; o.ear += q * (.6 + air * .5);
    }
    if (w.sit > .003) {
      const q = w.sit;
      o.by += q * (G.sitY + Math.sin(tt * 2) * .003); o.bp -= q * p; o.l0 += q * p; o.l1 += q * p; o.l2 += q * (p - 1.3); o.l3 += q * (p - 1.3);
      o.hs -= q * .42; o.fs -= q * (1 - G.sitFs); o.nk += q * p * .55; o.hx += q * p * .42; o.hy += q * Math.sin(tt * .5) * .25; o.hz += q * Math.max(0, Math.sin(tt * .41 + 1) - .55) * .8;
      o.tx += q * (cat ? p - .5 : G.tailUp > .5 ? p * .5 : p * .9); o.ty += q * (cat ? 1.0 : 0); o.t2y += q * (cat ? 1.0 + Math.sin(tt * 1.5) * .12 : 0); o.t2 -= q * (cat ? .5 : 0);
      o.wag += q * (dog ? Math.sin(tt * 6) * .3 : 0); o.eye += q * blink;
    }
    if (w.happy > .003) {
      const q = w.happy, j = Math.abs(Math.sin(tt * 6.5));
      o.by += q * sp.H; o.y += q * j * Math.min(.14, sp.H * .32) * k; o.bp -= q * (.1 + j * .12);
      o.l0 -= q * j * .7; o.l1 -= q * j * .55; o.l2 += q * j * .25; o.l3 += q * j * .25;
      o.hx -= q * .15; o.hz += q * Math.sin(tt * 6.5) * .14;
      o.wag += q * (dog ? Math.sin(tt * 19) * .85 : Math.sin(tt * 24) * .12); o.tx += q * (cat ? .4 : G.tailUp > .5 ? .1 : .95); o.t2 += q * (cat ? .25 : 0);
      o.tg += q; o.ear += q * (.4 + j * .9);
    }
    if (w.sleep > .003) {
      const q = w.sleep;
      o.by += q * G.lieY; o.br2 += q * Math.sin(tt * 1.4) * .03; o.l0 -= q * 1.42; o.l1 -= q * 1.42; o.l2 -= q * 1.38; o.l3 -= q * 1.38; o.hs -= q * .4;
      o.nk += q * G.sleepNeck; o.hx -= q * (G.sleepNeck - .08); o.hz += q * .12; o.eye += q; o.ty += q * (cat ? 1.2 : .5); o.t2y += q * (cat ? 1.1 : 0); o.t2 -= q * (cat ? .5 : 0);
      o.tx += q * (cat ? -.55 : G.tailUp > .5 ? -1.0 : 0);
    }
    // Aplicar
    root.position.y = o.y;
    body.position.y = o.by; body.rotation.x = o.bp; body.rotation.z = o.br;
    torso.scale.y = 1 + o.br2; torso.scale.x = 1 + o.br2 * .6;
    neck.rotation.x = o.nk; head.rotation.set(o.hx, o.hy, o.hz);
    legs[0].rotation.x = o.l0; legs[1].rotation.x = o.l1; legs[2].rotation.x = o.l2; legs[3].rotation.x = o.l3;
    legs[2].scale.y = legs[3].scale.y = o.hs; legs[0].scale.y = legs[1].scale.y = o.fs;
    tail.rotation.x = o.tx; tail.rotation.y = o.ty + o.wag * (1 - G.tailUp); tail.rotation.z = o.wag * G.tailUp;
    if (tail2) { tail2.rotation.x = o.t2 * .6; tail2.rotation.y = o.t2y; tail2.rotation.z = (o.t2y ? 0 : o.t2 * .4) + o.wag * .5; }
    eyes.scale.y = Math.max(.1, 1 - o.eye * .9);
    if (tongue) tongue.scale.setScalar(Math.max(.001, Math.min(1, o.tg)));
    for (const e of ears) { const b = e.userData.b; e.rotation.x = b[0] - (b[3] ? o.ear * .35 : 0); e.rotation.z = b[1] + (b[3] ? 0 : b[2] * o.ear * .45); }
  }
  animate(0, 0, 'idle', 1);
  const rig = { body, head, tail, legs, ears, neck, eyes, tail2, tongue, root, neckAnchor, backAnchor, headAnchor };
  return finishAnimal(group, sp, v, size, sc, rig, animate, G.tris);
}

function finishAnimal(group, sp, v, size, sc, rig, animate, tris) {
  group.userData.animal = sp.id;
  return {
    group, id: sp.id, tipo: sp.tipo, variant: v, height: size[0] * sc, length: size[1] * sc, tris, rig, animate,
    // Coloca un accesorio de buildAccessory en su anclaje (cuello, lomo o cabeza).
    wear(acc) { const a = acc.userData.anchor; (a === 'body' ? rig.backAnchor : a === 'head' ? rig.headAnchor : rig.neckAnchor).add(acc); return acc; },
  };
}

// ───────────────────────── loro ─────────────────────────
function birdGeos(sp, v) {
  const key = sp.id + ':' + v;
  let G = GEO.get(key);
  if (G) return G;
  const P = sp.pal[v]; G = {};
  let B = newB();
  // Cuerpo erguido (de la rabadilla a los hombros)
  tube(B, [[0, -.05, .03, .028], [.035, -.035, .052, .05], [.085, -.012, .06, .058], [.135, .012, .05, .048], [.165, .026, .036, .034]], 10,
    (x, y, z, u, s) => s < -.3 ? P.vientre : P.cuerpo);
  G.torso = finish(B);
  B = newB();
  ellip(B, [0, 0, 0], .05, .05, .054, 10, 6, (x, y, z) => (z > .012 && y < .028 && y > -.03 && Math.abs(x) > .016) ? P.cara : P.cabeza);
  // Pico curvo
  tube(B, [[.002, .04, .022, .024], [-.004, .066, .018, .02], [-.024, .08, .011, .012], [-.044, .074, .004, .005]], 6, P.pico, { a: null });
  tube(B, [[-.026, .04, .016, .01], [-.034, .058, .01, .007]], 5, P.pico === 0xf1e2c6 ? 0x2b2725 : P.pico, { a: null });
  G.head = finish(B);
  B = newB();
  for (const sx of [-1, 1]) { ellip(B, [sx * .04, 0, .03], .011, .012, .008, 6, 4, 0x17120f); ellip(B, [sx * .043, .004, .037], .003, .003, .003, 4, 2, 0xffffff); }
  G.eyes = finish(B);
  // Ala (pivote en el hombro, cuelga hacia atrás y abajo)
  B = newB();
  tube(B, [[0, 0, .01, .03], [-.05, -.035, .013, .052], [-.11, -.08, .01, .04], [-.165, -.125, .005, .016]], 6, (x, y, z, u) => u > .55 ? P.alaP : P.ala, {});
  G.wing = finish(B);
  // Cola larga
  B = newB();
  tube(B, [[0, 0, .028, .012], [-.04, -.09, .032, .01], [-.075, -.19, .022, .007], [-.09, -.26, .008, .004]], 6, (x, y, z, u) => u > .5 ? P.colaP : P.cola, {});
  G.tail = finish(B);
  B = newB();
  tube(B, [[0, 0, .011, .011], [-.06, .004, .008, .008]], 5, 0x6a6a70, { a: null, b: null });
  ellip(B, [0, -.066, .012], .016, .008, .028, 6, 3, 0x6a6a70);
  G.leg = finish(B);
  G.tris = G.torso.userData.tris + G.head.userData.tris + G.eyes.userData.tris + G.wing.userData.tris * 2 + G.tail.userData.tris + G.leg.userData.tris * 2;
  GEO.set(key, G);
  return G;
}

function buildBird(sp, seed) {
  const rnd = rng(seed * 2654435761 + 5), v = (seed >>> 0) % sp.pal.length, G = birdGeos(sp, v), fur = furMat(), gloss = glossMat();
  const sc = .95 + rnd() * .12, group = new T.Group(), root = grp(group); root.scale.setScalar(sc);
  const body = grp(root, 0, .115, 0), torso = mesh(G.torso, fur, body, true);
  const head = grp(body, 0, .2, .045); mesh(G.head, fur, head, true);
  const eyes = mesh(G.eyes, gloss, head); eyes.position.y = .012;
  const tail = grp(body, 0, .012, -.05); mesh(G.tail, fur, tail, true);
  const wings = [1, -1].map(sx => { const g = grp(body, sx * .056, .14, .012); const m = mesh(G.wing, fur, g, true); m.scale.x = sx; g.userData.s = sx; return g; });
  const legs = [1, -1].map(sx => { const g = grp(body, sx * .028, -.04, -.005); mesh(G.leg, fur, g, true); return g; });
  const neckAnchor = grp(body, 0, .165, .028); neckAnchor.rotation.x = .25; neckAnchor.scale.setScalar(.8);
  const backAnchor = grp(body, 0, .09, -.01); backAnchor.rotation.x = Math.PI / 2 - .3; backAnchor.scale.set(.58, .58, .45);
  const headAnchor = grp(head, .02, .045, 0); headAnchor.scale.setScalar(.6);
  const w = { idle: 1, walk: 0, run: 0, sit: 0, happy: 0, sleep: 0 }, ph0 = rnd() * 10;
  let gait = 0, first = true;
  function animate(t, dt, mode = 'idle', k = 1) {
    if (!(mode in w)) mode = 'idle';
    const a = first || !(dt > 0) ? 1 : 1 - Math.exp(-dt * 9); first = false;
    for (const m of MODES) w[m] += ((m === mode ? 1 : 0) - w[m]) * a;
    gait += (dt > 0 ? dt : 0) * 13 * k;
    const tt = t + ph0, mv = w.walk + w.run, sg = Math.sin(gait), low = w.sit * .035 + w.sleep * .045;
    const dance = w.happy * Math.abs(Math.sin(tt * 6));
    root.position.y = dance * .05 + w.run * Math.max(0, sg) * .03;
    body.position.y = .115 - low + w.idle * Math.sin(tt * 2.2) * .002;
    body.rotation.z = mv * sg * .16 + w.happy * Math.sin(tt * 6) * .2;
    body.rotation.x = w.run * .25 + w.sleep * .1;
    legs[0].rotation.x = mv * sg * .7; legs[1].rotation.x = -mv * sg * .7;
    legs[0].scale.y = legs[1].scale.y = 1 - low / .075;
    const tilt = Math.max(0, Math.sin(tt * .5) - .5) * 1.2;
    head.rotation.set(mv * Math.sin(gait * 2) * .18 - w.happy * .2 + w.sleep * .35, (w.idle + w.sit) * Math.sin(tt * .8) * .5 + w.sleep * 2.3, (w.idle + w.sit) * tilt * .5 + w.happy * Math.sin(tt * 6) * .25);
    head.position.z = .045 + mv * Math.sin(gait * 2) * .012;
    const flap = w.happy * (.9 + Math.sin(tt * 22) * .55) + w.run * (.55 + Math.sin(tt * 26) * .4);
    for (const g of wings) { g.rotation.z = g.userData.s * flap; g.rotation.x = -flap * .25; }
    tail.rotation.x = -w.happy * .3 - mv * .1; tail.rotation.y = w.happy * Math.sin(tt * 12) * .25 + w.idle * Math.sin(tt * 1.1) * .06;
    eyes.scale.y = Math.max(.1, 1 - (w.sleep + ((tt % 3.1) < .12 ? 1 - w.sleep : 0)) * .9);
    torso.scale.setScalar(1 + w.sleep * (.05 + Math.sin(tt * 1.6) * .015));
  }
  animate(0, 0, 'idle', 1);
  // legs: [pata izq., pata der., ala izq., ala der.] para respetar el contrato de 4 extremidades
  const rig = { body, head, tail, legs: [legs[0], legs[1], wings[0], wings[1]], ears: [], neck: head, eyes, root, wings, neckAnchor, backAnchor, headAnchor };
  return finishAnimal(group, sp, v, [.39, .42], sc, rig, animate, G.tris);
}

// Construye un animal. seed fija la variante de pelaje y el tamaño.
export function buildAnimal(THREE, id, seed = 0) {
  T = THREE; _col = _col || new T.Color();
  const sp = spec(id);
  return sp.ave ? buildBird(sp, seed | 0) : buildQuad(sp, seed | 0);
}

// ───────────────────────── accesorios ─────────────────────────
const RAINBOW = [0xe63946, 0xff8c42, 0xffd23f, 0x3bb273, 0x2a9df4, 0x7b4bd6];
function smat(color, o) {
  const key = 's' + color + (o ? JSON.stringify(o) : '');
  return mat(key, () => new T.MeshStandardMaterial(Object.assign({ color, roughness: .75, metalness: 0 }, o || {})));
}
function sgeo(key, make) { let g = GEO.get(key); if (!g) { g = make(); GEO.set(key, g); } return g; }

// kind: 'collar' | 'pañuelo arcoíris' | 'arnés' | 'lazo'. Devuelve un Group con userData.anchor ('neck' | 'body' | 'head').
// Modelados para colgar de rig.neckAnchor / rig.backAnchor / rig.headAnchor (o con animal.wear(acc)).
export function buildAccessory(THREE, kind, color) {
  T = THREE; _col = _col || new T.Color();
  const k = String(kind || 'collar').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const g = new T.Group(), col = new T.Color(color || (k.startsWith('arn') ? '#7b4bd6' : k.startsWith('laz') ? '#ff5fa8' : '#e63946')).getHex();
  const metal = smat(0xf2c94c, { roughness: .3, metalness: .7 });
  if (k.startsWith('pan')) {
    g.userData.anchor = 'neck';
    mesh(sgeo('acc-band', () => new T.TorusGeometry(.053, .012, 6, 14).rotateX(Math.PI / 2)), smat(RAINBOW[0]), g);
    // Triángulo de tela con las seis franjas, cayendo sobre el pecho
    const geo = sgeo('acc-panuelo', () => {
      const B = newB(), n = 6, top = [0, .048], tip = [-.12, .085], hw = .062;
      for (let i = 0; i < n; i++) {
        const a = i / n, b = (i + 1) / n, c = RAINBOW[i];
        const row = f => { const y = lerp(top[0], tip[0], f), z = lerp(top[1], tip[1], f) + Math.sin(f * 3) * .004, w2 = hw * (1 - f); return [vtx(B, -w2, y, z - Math.abs(w2) * .5, c), vtx(B, 0, y, z + .006, c), vtx(B, w2, y, z - Math.abs(w2) * .5, c)]; };
        const r0 = row(a), r1 = row(b);
        B.i.push(r0[0], r1[0], r0[1], r0[1], r1[0], r1[1], r0[1], r1[1], r0[2], r0[2], r1[1], r1[2]);
      }
      return finish(B);
    });
    mesh(geo, mat('acc-cloth', () => new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: T.DoubleSide })), g);
  } else if (k.startsWith('arn')) {
    g.userData.anchor = 'body';
    const m = smat(col);
    mesh(sgeo('acc-girth', () => new T.TorusGeometry(.104, .011, 6, 18)), m, g).position.z = -.05;
    const fr = mesh(sgeo('acc-girth2', () => new T.TorusGeometry(.09, .011, 6, 18)), m, g); fr.position.set(0, .0, .05); fr.rotation.x = -.5;
    mesh(sgeo('acc-strap', () => new T.BoxGeometry(.03, .012, .1)), m, g).position.set(0, .104, -.005);
    mesh(sgeo('acc-strap2', () => new T.BoxGeometry(.03, .012, .1)), m, g).position.set(0, -.1, 0);
    const r = mesh(sgeo('acc-ring', () => new T.TorusGeometry(.016, .004, 5, 10)), metal, g); r.position.set(0, .122, -.03); r.rotation.y = Math.PI / 2;
  } else if (k.startsWith('laz')) {
    g.userData.anchor = 'head';
    const geo = sgeo('acc-lazo', () => {
      const B = newB();
      for (const sx of [-1, 1]) {
        const b = B.p.length / 3;
        [[0, 0, 0], [sx * .05, .026, .004], [sx * .056, 0, .012], [sx * .05, -.026, .004], [sx * .03, 0, .014]].forEach(p => vtx(B, p[0], p[1], p[2], 0xffffff));
        const q = sx > 0 ? [0, 4, 1, 1, 4, 2, 2, 4, 3, 3, 4, 0] : [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4];
        q.forEach(i => B.i.push(b + i));
      }
      ellip(B, [0, 0, .006], .011, .012, .01, 6, 4, 0xdddddd);
      return finish(B);
    });
    mesh(geo, mat('acc-lazo' + col, () => new T.MeshStandardMaterial({ color: col, vertexColors: true, roughness: .6, side: T.DoubleSide })), g);
  } else {
    g.userData.anchor = 'neck';
    mesh(sgeo('acc-collar', () => new T.TorusGeometry(.053, .011, 6, 14).rotateX(Math.PI / 2)), smat(col), g);
    const tag = mesh(sgeo('acc-tag', () => new T.CylinderGeometry(.014, .014, .004, 10).rotateX(Math.PI / 2)), metal, g); tag.position.set(0, -.016, .064);
  }
  g.userData.kind = k;
  return g;
}

// ───────────────────────── protectora ─────────────────────────
// Fusiona las mallas estáticas que comparten material para gastar pocas llamadas de dibujo.
function bake(src) {
  const out = new T.Group(), by = new Map();
  src.updateMatrixWorld(true);
  src.traverse(o => {
    if (!o.isMesh) return;
    if (o.isInstancedMesh) { out.attach ? out.add(o.clone()) : 0; return; }
    const key = o.material.uuid + (o.userData.night ? 'n' : '');
    let e = by.get(key); if (!e) { e = { m: o.material, night: !!o.userData.night, p: [], n: [] }; by.set(key, e); }
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, pa = g.attributes.position, na = g.attributes.normal;
    const nm = new T.Matrix3().getNormalMatrix(o.matrixWorld), a = new T.Vector3();
    for (let i = 0; i < pa.count; i++) {
      a.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld); e.p.push(a.x, a.y, a.z);
      a.fromBufferAttribute(na, i).applyMatrix3(nm).normalize(); e.n.push(a.x, a.y, a.z);
    }
    if (g !== o.geometry) g.dispose();
  });
  by.forEach(e => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(e.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(e.n, 3));
    const m = new T.Mesh(g, e.m); m.castShadow = !e.night; m.receiveShadow = true;
    if (e.night) m.userData.night = true;
    out.add(m);
  });
  return out;
}

function heartShape(s) {
  const h = new T.Shape();
  h.moveTo(0, -.9 * s); h.bezierCurveTo(-1.5 * s, .1 * s, -.9 * s, 1.1 * s, 0, .45 * s); h.bezierCurveTo(.9 * s, 1.1 * s, 1.5 * s, .1 * s, 0, -.9 * s);
  return h;
}

// Huella + corazón (sin texto): almohadilla grande, cuatro dedos y un corazón dentro.
function pawIcon(parent, r, mPaw, mHeart, z, night) {
  const add = (geo, m, x, y, dz = 0) => { const o = mesh(geo, m, parent); o.position.set(x, y, z + dz); if (night) o.userData.night = true; return o; };
  const pad = add(new T.CircleGeometry(r * .44, 20), mPaw, 0, -r * .22); pad.scale.set(1.15, .95, 1);
  [[-.52, .22, .19, .35], [-.2, .56, .2, .1], [.2, .56, .2, -.1], [.52, .22, .19, -.35]].forEach(d => { const t = add(new T.CircleGeometry(r * d[2], 14), mPaw, r * d[0], r * d[1]); t.scale.y = 1.25; t.rotation.z = d[3]; });
  add(new T.ShapeGeometry(heartShape(r * .2), 8), mHeart, 0, -r * .2, .02);
}

// Protectora de 22×16 m: casa al fondo, patio vallado delante con seis casetas, fachada a +Z.
export function buildShelter(THREE) {
  T = THREE; _col = _col || new T.Color();
  const S = new T.Group(), root = new T.Group();           // S: mallas estáticas que luego se fusionan
  const box = (w, h, d, m, x, y, z, p = S) => { const o = mesh(sgeo(`b${w}|${h}|${d}`, () => new T.BoxGeometry(w, h, d)), m, p); o.position.set(x, y, z); return o; };
  const cyl = (r0, r1, h, m, x, y, z, n = 10, p = S) => { const o = mesh(sgeo(`c${r0}|${r1}|${h}|${n}`, () => new T.CylinderGeometry(r0, r1, h, n)), m, p); o.position.set(x, y, z); return o; };
  const sph = (r, m, x, y, z, sy = 1, p = S) => { const o = mesh(sgeo('sp' + r, () => new T.SphereGeometry(r, 10, 7)), m, p); o.position.set(x, y, z); o.scale.y = sy; return o; };
  const M = {
    wall: smat(0xfff1dc, { roughness: .9 }), wall2: smat(0x8fd6c9, { roughness: .9 }), trim: smat(0xffffff, { roughness: .7 }),
    roof: smat(0xf2705c, { roughness: .8 }), roof2: smat(0xd95a4a, { roughness: .8 }), wood: smat(0xb9834f, { roughness: .9 }), woodD: smat(0x8a5c36, { roughness: .9 }),
    grass: smat(0x8fcf6a, { roughness: 1 }), path: smat(0xf0dcc0, { roughness: 1 }), stone: smat(0xb8bcc4, { roughness: .9 }), door: smat(0x7b4bd6, { roughness: .6 }),
    water: smat(0x4fb8f0, { roughness: .15, metalness: .2 }), bowl: smat(0xd9dde3, { roughness: .35, metalness: .5 }), leaf: smat(0x4fae5a, { roughness: 1 }), leaf2: smat(0x6cc56b, { roughness: 1 }),
    dark: smat(0x4a4f5c, { roughness: .8 }), sign: smat(0x3a2f6b, { roughness: .6 }),
    win: smat(0xbfe6ff, { roughness: .2, metalness: .3, emissive: 0xffd98a, emissiveIntensity: 0 }),
    glowPaw: smat(0xffffff, { roughness: .5, emissive: 0xfff3c4, emissiveIntensity: .35 }), glowHeart: smat(0xff4f9a, { roughness: .5, emissive: 0xff2f86, emissiveIntensity: .35 }),
    glowRing: smat(0xffd23f, { roughness: .5, emissive: 0xffc21f, emissiveIntensity: .35 }), bulb: smat(0xfff6d8, { roughness: .4, emissive: 0xffe9a8, emissiveIntensity: .2 }),
  };
  const R = RAINBOW.map(c => smat(c, { roughness: .75 }));
  const night = o => { o.userData.night = true; return o; };

  // Suelo: césped, camino central y solera de la casa
  box(22, .06, 16, M.grass, 0, .03, 0);
  box(3.2, .04, 9.9, M.path, 0, .075, 3.05);
  box(22, .1, 6.6, M.stone, 0, .06, -4.7);
  // Casa principal (12×6) con tejado a dos aguas (cumbrera en X) y dos alas bajas
  box(12, 4, 6, M.wall, 0, 2.1, -5);
  box(12.1, .5, 6.1, M.wall2, 0, .35, -5);
  const roofG = sgeo('sh-roof', () => { const s = new T.Shape(); s.moveTo(-3.3, 0); s.lineTo(0, 2.2); s.lineTo(3.3, 0); s.lineTo(-3.3, 0); const g = new T.ExtrudeGeometry(s, { depth: 12.8, bevelEnabled: false }); g.translate(0, 0, -6.4); g.rotateY(Math.PI / 2); return g; });
  mesh(roofG, M.roof, S).position.set(0, 4.1, -5);
  box(12.9, .14, 6.7, M.roof2, 0, 4.1, -5);
  for (const sx of [-1, 1]) {
    box(5, 3, 5.4, M.wall2, sx * 8.5, 1.6, -5.3); box(5.3, .22, 5.7, M.trim, sx * 8.5, 3.2, -5.3);
    box(5.1, .5, 5.5, M.wall, sx * 8.5, .35, -5.3);
    // jardinera en la azotea
    box(4.2, .3, .5, M.wood, sx * 8.5, 3.46, -2.95);
    for (let i = 0; i < 5; i++) sph(.34, i % 2 ? M.leaf : M.leaf2, sx * 8.5 - 1.7 + i * .85, 3.72, -2.95, .8);
    // ventanal del ala
    night(box(2.6, 1.5, .08, M.win, sx * 8.5, 1.85, -2.58)); box(2.9, .12, .16, M.trim, sx * 8.5, 2.66, -2.56); box(2.9, .12, .22, M.trim, sx * 8.5, 1.04, -2.54); box(.1, 1.5, .12, M.trim, sx * 8.5, 1.85, -2.56);
  }
  // Puerta, ventanas y toldo arcoíris
  box(1.7, 2.5, .12, M.trim, 0, 1.36, -1.97); box(1.4, 2.3, .14, M.door, 0, 1.28, -1.95);
  night(mesh(sgeo('sh-heartwin', () => new T.ShapeGeometry(heartShape(.26), 8)), M.win, S)).position.set(0, 1.8, -1.87);
  sph(.06, M.bowl, .5, 1.2, -1.85);
  for (const sx of [-1, 1]) {
    night(box(2.2, 1.5, .08, M.win, sx * 3.7, 1.95, -1.98)); box(2.5, .12, .18, M.trim, sx * 3.7, 2.76, -1.95); box(2.5, .14, .3, M.trim, sx * 3.7, 1.14, -1.9);
    box(.1, 1.5, .12, M.trim, sx * 3.7, 1.95, -1.96); box(2.2, .1, .12, M.trim, sx * 3.7, 1.95, -1.96);
    box(2.2, .26, .34, M.wood, sx * 3.7, .92, -1.82);
    for (let i = 0; i < 4; i++) sph(.2, R[(i + (sx > 0 ? 3 : 0)) % 6], sx * 3.7 - .8 + i * .53, 1.12, -1.8);
  }
  for (let i = 0; i < 6; i++) { const a = box(.6, .08, 1.5, R[i], -1.5 + i * .6, 3.02, -1.35); a.rotation.x = .32; }
  box(3.7, .1, .1, M.trim, 0, 2.78, -.64);
  for (const sx of [-1, 1]) cyl(.05, .05, 2.75, M.trim, sx * 1.75, 1.4, -.64, 8);
  // Cartel luminoso sin texto: disco con huella y corazón sobre el tejado
  cyl(.09, .09, 1.2, M.dark, -.9, 6.0, -4.6, 8); cyl(.09, .09, 1.2, M.dark, .9, 6.0, -4.6, 8);
  const disc = cyl(1.75, 1.75, .22, M.sign, 0, 7.45, -4.6, 28); disc.rotation.x = Math.PI / 2;
  const ring = night(mesh(sgeo('sh-ring', () => new T.TorusGeometry(1.75, .1, 8, 32)), M.glowRing, S)); ring.position.set(0, 7.45, -4.48);
  const icon = grp(S, 0, 7.45, -4.6); pawIcon(icon, 1.45, M.glowPaw, M.glowHeart, .125, true);
  // Valla del patio (estacas instanciadas) y travesaños
  const pick = [];
  const run = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / .3), ax = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    for (let i = 0; i <= n; i++) pick.push([lerp(x0, x1, i / n), lerp(z0, z1, i / n), ax ? 0 : Math.PI / 2]);
    for (const y of [.42, .86]) box(ax ? len : .05, .08, ax ? .05 : len, M.trim, (x0 + x1) / 2, y, (z0 + z1) / 2);
  };
  run(-10.85, 7.85, -1.9, 7.85); run(1.9, 7.85, 10.85, 7.85); run(-10.85, -1.5, -10.85, 7.85); run(10.85, -1.5, 10.85, 7.85);
  for (const sx of [-1, 1]) for (const z of [1.75, 4.7]) run(sx * 10.85, z, sx * 5.4, z);
  const pg = sgeo('sh-picket', () => { const s = new T.Shape(); s.moveTo(-.09, 0); s.lineTo(.09, 0); s.lineTo(.09, .98); s.lineTo(0, 1.14); s.lineTo(-.09, .98); s.lineTo(-.09, 0); const g = new T.ExtrudeGeometry(s, { depth: .04, bevelEnabled: false }); g.translate(0, 0, -.02); return g; });
  const pm = new T.InstancedMesh(pg, M.trim, pick.length), dm = new T.Object3D();
  pick.forEach((p, i) => { dm.position.set(p[0], .06, p[1]); dm.rotation.y = p[2]; dm.updateMatrix(); pm.setMatrixAt(i, dm.matrix); });
  pm.castShadow = true; pm.receiveShadow = true; root.add(pm);
  // Arco de entrada con corazón
  for (const sx of [-1, 1]) { box(.26, 2.9, .26, M.wood, sx * 1.9, 1.5, 7.85); sph(.2, M.trim, sx * 1.9, 3.02, 7.85); }
  box(4.3, .24, .3, M.wood, 0, 3.0, 7.85);
  const gh = night(mesh(sgeo('sh-gheart', () => { const g = new T.ExtrudeGeometry(heartShape(.42), { depth: .14, bevelEnabled: false }); g.translate(0, 0, -.07); return g; }), M.glowHeart, S)); gh.position.set(0, 3.62, 7.85);
  // Casetas, comederos y bebederos; pens = sitio donde espera cada animal
  const pens = [], solid = [[0, -5, 22, 6.2, 5], [-6.35, 7.85, 9, .3, 1.2], [6.35, 7.85, 9, .3, 1.2], [-10.85, 3.2, .3, 9.4, 1.2], [10.85, 3.2, .3, 9.4, 1.2]];
  const kroof = sgeo('sh-kroof', () => { const s = new T.Shape(); s.moveTo(-1, 0); s.lineTo(0, .7); s.lineTo(1, 0); s.lineTo(-1, 0); const g = new T.ExtrudeGeometry(s, { depth: 1.9, bevelEnabled: false }); g.translate(0, 0, -.95); return g; });
  const arch = sgeo('sh-arch', () => { const s = new T.Shape(); s.moveTo(-.34, 0); s.lineTo(-.34, .5); s.absarc(0, .5, .34, Math.PI, 0, true); s.lineTo(.34, 0); s.lineTo(-.34, 0); return new T.ShapeGeometry(s, 10); });
  let ki = 0;
  for (const sx of [-1, 1]) for (const z of [.2, 3.2, 6.2]) {
    const k = grp(S, sx * 9.55, 0, z); k.rotation.y = -sx * Math.PI / 2;      // la caseta mira al camino
    box(1.6, 1.15, 1.6, M.wall, 0, .63, 0, k); box(1.7, .12, 1.7, M.wood, 0, .1, 0, k);
    mesh(kroof, R[ki % 6], k).position.set(0, 1.2, 0);
    mesh(arch, M.woodD, k).position.set(0, .16, .81);
    const hh = mesh(sgeo('sh-kheart', () => new T.ShapeGeometry(heartShape(.13), 6)), R[(ki + 3) % 6], k); hh.position.set(0, 1.42, .96);
    // alfombra, bebedero (agua) y comedero
    const rug = cyl(.8, .8, .03, R[(ki + 2) % 6], sx * 7.4, .085, z, 18); rug.scale.z = .8;
    cyl(.22, .17, .12, M.bowl, sx * 7.9, .13, z + 1.0, 12); cyl(.18, .18, .02, M.water, sx * 7.9, .19, z + 1.0, 12);
    cyl(.2, .16, .1, R[(ki + 4) % 6], sx * 7.25, .12, z + 1.08, 12); cyl(.16, .16, .02, M.woodD, sx * 7.25, .165, z + 1.08, 12);
    sph(.11, R[(ki + 1) % 6], sx * 6.4, .17, z - .75);                          // pelota
    pens.push([sx * 7.4, z]); solid.push([sx * 9.55, z, 1.6, 1.6, 1.8]); ki++;
  }
  // Bebedero grande de piedra junto al camino y banco
  box(1.5, .45, .7, M.stone, -2.7, .3, -.6); box(1.3, .04, .5, M.water, -2.7, .52, -.6);
  cyl(.04, .04, .7, M.bowl, -3.3, .85, -.6, 6); box(.3, .05, .05, M.bowl, -3.17, 1.18, -.6);
  box(1.6, .08, .5, M.wood, 2.9, .5, -.75); box(1.6, .5, .08, M.wood, 2.9, .82, -.98); for (const dx of [-.65, .65]) box(.1, .46, .44, M.dark, 2.9 + dx, .27, -.75);
  solid.push([-2.7, -.6, 1.5, .7, .6], [2.9, -.8, 1.6, .6, .6]);
  // Árbol rascador para gatos
  const ct = grp(S, 4.6, 0, 6.3);
  cyl(.5, .5, .08, R[5], 0, .1, 0, 14, ct); cyl(.09, .09, 1.5, M.wood, 0, .85, 0, 8, ct); cyl(.42, .42, .08, R[4], 0, 1.62, 0, 14, ct);
  cyl(.07, .07, .8, M.wood, .32, .5, .2, 8, ct); cyl(.3, .3, .07, R[1], .32, .92, .2, 12, ct); sph(.07, R[0], -.3, 1.5, .25, 1, ct);
  solid.push([4.6, 6.3, .9, .9, 1.7]);
  // Árboles y arbustos
  for (const p of [[-4.6, 6.5, 1.25], [9.6, -.9, .9]]) {
    cyl(.14, .2, 1.8, M.woodD, p[0], .95, p[1], 8); sph(p[2], M.leaf, p[0], 2.5, p[1], .9); sph(p[2] * .7, M.leaf2, p[0] + .5, 3.0, p[1] + .2, .9); sph(p[2] * .65, M.leaf2, p[0] - .55, 2.2, p[1] - .2, .9);
    solid.push([p[0], p[1], .4, .4, 3]);
  }
  for (const p of [[-9.9, -.9], [-1.9, 7.2], [1.9, 7.2]]) { sph(.42, M.leaf, p[0], .36, p[1], .8); sph(.12, R[6 % 6], p[0] + .2, .62, p[1] + .22); sph(.12, R[2], p[0] - .22, .58, p[1] + .2); }
  // Farolillos (guirnalda) de la casa al arco: se encienden de noche
  const bulbs = [];
  for (const sx of [-1, 1]) {
    cyl(.05, .05, 3.2, M.dark, sx * 5.4, 1.65, 7.6, 6);
    for (let i = 0; i <= 12; i++) { const f = i / 12; bulbs.push([lerp(sx * 5.9, sx * 5.4, f), 3.25 - Math.sin(f * Math.PI) * .7 + (1 - f) * .2, lerp(-1.9, 7.6, f)]); }
  }
  const bm = new T.InstancedMesh(sgeo('sh-bulb', () => new T.SphereGeometry(.09, 6, 5)), M.bulb, bulbs.length);
  bulbs.forEach((p, i) => { dm.position.set(p[0], p[1], p[2]); dm.rotation.set(0, 0, 0); dm.updateMatrix(); bm.setMatrixAt(i, dm.matrix); });
  bm.userData.night = true; root.add(bm);
  // Huellas de colores pintadas en el camino
  const pr = [];
  for (let i = 0; i < 9; i++) {
    const cx = (i % 2 ? .42 : -.42), cz = 7.1 - i * .98;
    pr.push([cx, cz, .15, i]); for (const d of [[-.17, .16], [-.06, .24], [.06, .24], [.17, .16]]) pr.push([cx + d[0], cz - d[1], .058, i]);
  }
  const pmesh = new T.InstancedMesh(sgeo('sh-print', () => new T.CircleGeometry(1, 12).rotateX(-Math.PI / 2)), smat(0xffffff, { roughness: 1 }), pr.length);
  pr.forEach((p, i) => { dm.position.set(p[0], .1, p[1]); dm.rotation.set(0, 0, 0); dm.scale.set(p[2], 1, p[2] * 1.15); dm.updateMatrix(); pmesh.setMatrixAt(i, dm.matrix); pmesh.setColorAt(i, _col.setHex(RAINBOW[p[3] % 6])); });
  dm.scale.set(1, 1, 1); pmesh.receiveShadow = true; root.add(pmesh);
  // Bandera arcoíris en un mástil
  cyl(.05, .05, 5.2, M.trim, -10.3, 2.6, -1.0, 6);
  for (let i = 0; i < 6; i++) box(1.5, .17, .03, R[i], -9.5, 5.05 - i * .17, -1.0);

  root.add(bake(S));
  return { group: root, door: [0, -1.1], gate: [0, 8.6], pens, solid };
}
