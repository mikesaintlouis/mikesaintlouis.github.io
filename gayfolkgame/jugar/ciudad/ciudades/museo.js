// GAYFOLK: Pride City — MUSEO DEL ORGULLO
// Mapa-museo que cumple el contrato de ciudad: un barrio ajardinado y un gran landmark central (3×3 manzanas)
// abierto y transitable: plaza de entrada con arco arcoíris, ocho pabellones en anillo (recorrido cronológico
// en el sentido de las agujas del reloj desde la entrada sur), patio con el monumento de las ocho franjas de 1978,
// jardín de la memoria (NO), anfiteatro (NE). Todo procedural y fusionado por material (≈10 draw calls).
// Los textos de cada punto están en i18n/museo_es.json (los id de `points` coinciden con los de las piezas).

const PI = Math.PI, RAD = PI / 180;
// Colores de la bandera de ocho franjas de 1978 = color de cada sala
const C78 = [0xff5fa8, 0xe8262a, 0xff8c1a, 0xf7d417, 0x1f9e45, 0x18b8b8, 0x3b3fb0, 0x8a2aa8];
const FLAGS = {
  six: [0xe40303, 0xff8c00, 0xffed00, 0x008026, 0x24408e, 0x732982],
  bi: [0xd60270, 0xd60270, 0x9b4f96, 0x0038a8, 0x0038a8],
  trans: [0x5bcefa, 0xf5a9b8, 0xffffff, 0xf5a9b8, 0x5bcefa],
  ace: [0x1a1a1a, 0xa3a3a3, 0xffffff, 0x800080],
  inter: [0xffd800],
  nb: [0xfcf434, 0xffffff, 0x9c59d1, 0x2c2c2c],
  les: [0xd52d00, 0xff9a56, 0xffffff, 0xd362a4, 0xa30262],
};
// Piezas de cada sala en orden cronológico: [tipo, objeto o rótulo, bandera]
// est = panel-estela luminoso · vit = vitrina con objeto · ped/ped2 = pedestal con objeto grande
const SALAS = [
  [['est', '2400 a. C.'], ['ped', 'lira'], ['vit', 'busto'], ['vit', 'libro'], ['vit', 'vasija'], ['est', 'OAXACA'], ['est', 'ASIA'], ['est', 'PACÍFICO']],
  [['est', '1867'], ['vit', 'tintero'], ['vit', 'clavel'], ['est', '1897'], ['vit', 'retrato'], ['est', '1901'], ['est', '1919'], ['ped', 'maquina']],
  [['ped', 'hoguera'], ['est', '1935'], ['vit', 'triangulo'], ['vit', 'cifrado'], ['est', '1953'], ['est', '1954'], ['vit', 'expediente'], ['est', '1987']],
  [['vit', 'taza'], ['ped', 'tacon'], ['vit', 'pancarta'], ['est', '1977'], ['est', '1978'], ['vit', 'coser'], ['est', '1978'], ['est', '1979']],
  [['est', '1981'], ['vit', 'microscopio'], ['ped', 'megafono'], ['vit', 'edredon'], ['vit', 'lazo'], ['est', '1996'], ['est', '1998'], ['est', 'I = I']],
  [['est', '1990'], ['vit', 'constitucion'], ['vit', 'tarta'], ['ped', 'balanza'], ['est', '2010'], ['vit', 'dni'], ['ped2', 'urna'], ['est', '2018'], ['est', '2019']],
  [['est', '1979', 'six'], ['vit', 'bandera', 'bi'], ['vit', 'bandera', 'trans'], ['est', '2010', 'ace'], ['vit', 'bandera', 'inter'], ['est', '2014', 'nb'], ['est', '2018', 'les'], ['ped', 'progreso']],
  [['ped', 'globo'], ['est', '2023'], ['est', '2006'], ['vit', 'medalla'], ['vit', 'vinilo'], ['est', '2026'], ['est', '2026'], ['vit', 'espejo']],
];
const R_SALA = 55, U_EST = [-9, -3, 3, 9], U_VIT = [-8, 0, 8];

// ---------- trazado puro (sin THREE): posiciones, puntos interactivos y colisiones ----------
function trazar() {
  const points = [], solid = [], salas = [];
  const r2 = n => Math.round(n * 100) / 100;
  // caja girada -> varias cajas pequeñas alineadas a los ejes
  const rot = (cx, cz, w, d, ang, h) => {
    const c = Math.cos(ang), s = Math.sin(ang);
    if (Math.abs(s) < 1e-3 || Math.abs(c) < 1e-3) { const sw = Math.abs(s) < 1e-3; solid.push([r2(cx), r2(cz), sw ? w : d, sw ? d : w, h]); return }
    const lon = Math.max(w, d), cor = Math.max(.7, Math.min(w, d)), n = Math.max(1, Math.round(lon / cor)), st = (lon - cor) / Math.max(1, n - 1), alongX = w >= d;
    for (let i = 0; i < n; i++) { const t = n === 1 ? 0 : -lon / 2 + cor / 2 + i * st, lx = alongX ? t : 0, lz = alongX ? 0 : t; solid.push([r2(cx + lx * c + lz * s), r2(cz - lx * s + lz * c), r2(cor * 1.1), r2(cor * 1.1), h]) }
  };
  SALAS.forEach((piezas, k) => {
    const a = (112.5 + 45 * k) * RAD, o = [Math.cos(a), Math.sin(a)], t = [Math.sin(a), -Math.cos(a)], C = [o[0] * R_SALA, o[1] * R_SALA], phi = PI / 2 - a;
    const P = (u, v) => [C[0] + u * t[0] + v * o[0], C[1] + u * t[1] + v * o[1]];
    const box = (u, v, w, d, h) => { const p = P(u, v); rot(p[0], p[1], w, d, phi, h) };
    let ne = 0, nv = 0; const slots = [];
    piezas.forEach((pz, i) => {
      const id = 'sala' + (k + 1) + '-' + String(i + 1).padStart(2, '0'); let u, v, pu, pv;
      if (pz[0] === 'est') { u = U_EST[ne++]; v = 5.9; pu = u; pv = 3.7; box(u, v, 2.1, .4, 3.2) }
      else if (pz[0] === 'vit') { u = U_VIT[nv++]; v = -4.6; pu = u; pv = -2.5; box(u, v, 1.5, 1.1, 2) }
      else { const sg = pz[0] === 'ped' ? -1 : 1; u = 11 * sg; v = .5; pu = 8.7 * sg; pv = .5; box(u, v, 1.9, 1.9, 3) }
      const p = P(pu, pv); points.push({ id, x: r2(p[0]), z: r2(p[1]), tipo: 'expo' });
      slots.push({ id, kind: pz[0], obj: pz[1], flag: pz[2], u, v });
    });
    for (const u of [-12.5, -7.5, -2.5, 2.5, 7.5, 12.5]) for (const v of [-8.5, 8.5]) { const p = P(u, v); solid.push([r2(p[0]), r2(p[1]), .6, .6, 7]) }
    for (const [u0, u1] of [[-11.5, -4.3], [-3.3, 3.3], [4.3, 11.5]]) box((u0 + u1) / 2, 7.9, u1 - u0, .5, 5);
    box(-3.5, 1.2, 2.6, .7, .5); box(3.5, 1.2, 2.6, .7, .5); box(-11.3, -11, 1.3, .5, 4);
    salas.push({ k, a, C, phi, slots });
  });
  // monumento, arco, escalinatas, mástiles, estanques, jardín de la memoria, anfiteatro, setos
  solid.push([0, 0, 8.5, 8.5, 16], [-13.85, 72, 7.8, 2.6, 17], [13.85, 72, 7.8, 2.6, 17], [-27, 71, 16, 18, 2], [27, 71, 16, 18, 2]);
  for (const x of [-9, 9]) for (const z of [86, 92, 98]) solid.push([x, z, .5, .5, 9]);
  solid.push([0, -84, 10.8, 28.8, .5], [-74, 74, 13, 13, .5], [74, 74, 3, 9, 6], [-72, -93.5, 36, .9, 2.6]);
  MEMORIA.forEach(m => solid.push([m[0], m[1], 1.2, 1.2, m[2]]));
  for (let i = 0; i < 5; i++) { const r = 11.2 + 2.4 * i, n = Math.round(PI * r / 2.3); for (let j = 0; j <= n; j++) { const b = PI + PI * j / n; solid.push([r2(72 + Math.cos(b) * r), r2(-66 + Math.sin(b) * r), 2.5, 2.5, .45 * (i + 1)]) } }
  for (let i = 0; i < 8; i++) { const a = (112.5 + 45 * i) * RAD; for (const t of [-.17, -.06, .06, .17]) solid.push([r2(Math.cos(a + t) * 20.45), r2(Math.sin(a + t) * 20.45), 1.4, 1.4, .5]); for (const d of [-8.5, 8.5]) { const b = (90 + 45 * i + d) * RAD; solid.push([r2(Math.cos(b) * 38), r2(Math.sin(b) * 38), 2.6, 2.6, 3]) } }
  for (const s of [-1, 1]) {
    solid.push([s * 55, -101, 92, 1.4, 1.2], [s * 101, -55, 1.4, 92, 1.2], [s * 101, 55, 1.4, 92, 1.2], [s * 68.5, 101, 65, 1.4, 1.2]);
  }
  return { points, solid, salas };
}
// prismas triangulares del jardín de la memoria: [x, z, altura]
const MEMORIA = (() => { const l = []; let s = 77; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { if ((i === 2 && j >= 2) || (i + j) % 4 === 3) { R(); continue } l.push([-72 + (i - 2) * 6.2 + (R() - .5) * 1.6, -74 + (j - 2) * 5.6 + (R() - .5) * 1.6, +(1.2 + R() * 3.4).toFixed(2)]) } return l })();
const TRAZA = trazar();

// ---------- utilidades de geometría (solo dentro de build) ----------
let CACHE = null; // materiales y texturas, creados de forma perezosa
function crearKit(THREE) {
  const cubo = new THREE.BoxGeometry(1, 1, 1), cubo5 = cubo.clone(), cils = {}, esfs = {}, col = new THREE.Color();
  const M4 = () => new THREE.Matrix4(), eul = new THREE.Euler(), q = new THREE.Quaternion(), v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  cubo5.setIndex(Array.from(cubo.index.array).filter((_, i) => i < 18 || i > 23)); // sin la cara inferior
  const k = { b: {}, m: M4(), pal: [], tris: 0 };
  const pinta = (g, c) => { col.set(c); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g };
  const palUV = (g, c) => { let i = k.pal.indexOf(c); if (i < 0) i = k.pal.push(c) - 1; const uv = g.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setXY(j, (i + .5) / 32, .5) };
  k.add = (b, g, c, loc) => { if (loc) g.applyMatrix4(loc); g.applyMatrix4(k.m); if (b === 'glow') palUV(g, c); pinta(g, b === 'panel' ? 0xffffff : c); (k.b[b] || (k.b[b] = [])).push(g) };
  const trs = (x, y, z, sx, sy, sz, rx, ry, rz) => M4().compose(v3(x, y, z), q.setFromEuler(eul.set(rx || 0, ry || 0, rz || 0, 'YXZ')), v3(sx, sy, sz));
  // caja con base en y
  k.box = (b, x, y, z, w, h, d, c, ry, rx, rz) => k.add(b, (rx || rz || b === 'glass' ? cubo : cubo5).clone(), c, trs(x, y + h / 2, z, w, h, d, rx, ry, rz));
  // cilindro/cono con base en y (rt = radio arriba, rb = abajo)
  k.cyl = (b, x, y, z, rt, rb, h, c, seg = 8, rx, rz, ry) => { const key = rt / (rb || 1e-3) + '_' + seg + (rb ? '' : 'z'); const g = (cils[key] || (cils[key] = new THREE.CylinderGeometry(rb ? rt / rb : 1, rb ? 1 : 0, 1, seg))).clone(); const s = rb || rt; k.add(b, g, c, trs(x, y + h / 2, z, s, h, s, rx, ry, rz)) };
  k.sph = (b, x, y, z, r, c, det = 0, sx = 1, sy = 1, sz = 1) => k.add(b, (esfs[det] || (esfs[det] = new THREE.IcosahedronGeometry(1, det))).clone(), c, trs(x, y, z, r * sx, r * sy, r * sz));
  k.tor = (b, x, y, z, R, r, c, arc = PI * 2, rx, ry, rz, seg = 12) => k.add(b, new THREE.TorusGeometry(R, r, 5, seg, arc), c, trs(x, y, z, 1, 1, 1, rx, ry, rz));
  // sector de anillo horizontal (prisma): centro x,z; de y a y+h; ángulos a0..a1 (x=cos, z=sen)
  k.ring = (b, x, y, z, ri, ro, h, a0, a1, seg, c, loc, sin = 0) => { // sin: 1 sin pared exterior, 2 sin interior, 3 sin ninguna
    const p = [], n = [], idx = []; let nv = 0;
    const quad = (A, B, C, D, N) => { const e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]]; const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const f = cr[0] * N[0] + cr[1] * N[1] + cr[2] * N[2] < 0; for (const Q of [A, B, C, D]) { p.push(Q[0], Q[1], Q[2]); n.push(N[0], N[1], N[2]) } f ? idx.push(nv, nv + 2, nv + 1, nv, nv + 3, nv + 2) : idx.push(nv, nv + 1, nv + 2, nv, nv + 2, nv + 3); nv += 4 };
    for (let i = 0; i < seg; i++) {
      const b0 = a0 + (a1 - a0) * i / seg, b1 = a0 + (a1 - a0) * (i + 1) / seg, c0 = Math.cos(b0), s0 = Math.sin(b0), c1 = Math.cos(b1), s1 = Math.sin(b1), cm = Math.cos((b0 + b1) / 2), sm = Math.sin((b0 + b1) / 2);
      quad([c0 * ri, h, s0 * ri], [c0 * ro, h, s0 * ro], [c1 * ro, h, s1 * ro], [c1 * ri, h, s1 * ri], [0, 1, 0]);
      if (h > .1) { if (!(sin & 1)) quad([c0 * ro, 0, s0 * ro], [c1 * ro, 0, s1 * ro], [c1 * ro, h, s1 * ro], [c0 * ro, h, s0 * ro], [cm, 0, sm]); if (ri > 0 && !(sin & 2)) quad([c0 * ri, 0, s0 * ri], [c1 * ri, 0, s1 * ri], [c1 * ri, h, s1 * ri], [c0 * ri, h, s0 * ri], [-cm, 0, -sm]) }
      if (loc) quad([c0 * ri, 0, s0 * ri], [c0 * ro, 0, s0 * ro], [c1 * ro, 0, s1 * ro], [c1 * ri, 0, s1 * ri], [0, -1, 0]);
    }
    if (h > .1 && Math.abs(a1 - a0) < PI * 2 - .01) for (const [bb, sg] of [[a0, -1], [a1, 1]]) { const c0 = Math.cos(bb), s0 = Math.sin(bb); quad([c0 * ri, 0, s0 * ri], [c0 * ro, 0, s0 * ro], [c0 * ro, h, s0 * ro], [c0 * ri, h, s0 * ri], [-s0 * sg, 0, c0 * sg]) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(nv * 2), 2)); g.setIndex(idx);
    k.add(b, g, c, (loc || M4()).clone().premultiply(M4().makeTranslation(x, y, z)));
  };
  // panel con textura del atlas (celda col,row); mira hacia -Z local
  k.panel = (cx, cy, x, y, z, w, h) => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv, u0 = (cx * 256 + 3) / 2048, u1 = (cx * 256 + 253) / 2048, v1 = 1 - (cy * 409 + 3) / 2048, v0 = 1 - (cy * 409 + 406) / 2048; uv.setXY(0, u0, v1); uv.setXY(1, u1, v1); uv.setXY(2, u0, v0); uv.setXY(3, u1, v0); k.add('panel', g, 0xffffff, trs(x, y, z, 1, 1, 1, 0, PI, 0)) };
  // ejecuta fn en un sistema local (posición, giro Y, escala)
  k.en = (x, y, z, ry, s, fn) => { const prev = k.m; k.m = prev.clone().multiply(trs(x, y, z, s, s, s, 0, ry, 0)); fn(); k.m = prev };
  // fusiona un cubo de geometrías en una sola
  k.fusion = b => {
    const l = k.b[b] || []; let nv = 0, ni = 0; for (const g of l) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), Cc = new Float32Array(nv * 3), I = new Uint32Array(ni); let ov = 0, oi = 0;
    for (const g of l) { const c = g.attributes.position.count; P.set(g.attributes.position.array, ov * 3); N.set(g.attributes.normal.array, ov * 3); U.set(g.attributes.uv.array, ov * 2); Cc.set(g.attributes.color.array, ov * 3); if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i++) I[oi + i] = a[i] + ov; oi += a.length } else { for (let i = 0; i < c; i++) I[oi + i] = ov + i; oi += c } ov += c; g.dispose() }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G.setAttribute('uv', new THREE.BufferAttribute(U, 2)); G.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); G.setIndex(new THREE.BufferAttribute(I, 1)); G.computeBoundingSphere(); G.computeBoundingBox(); k.tris += ni / 3; (k.porCubo || (k.porCubo = {}))[b] = ni / 3; return G;
  };
  return k;
}

// ---------- texturas de canvas (perezosas) ----------
function hex(c) { return '#' + c.toString(16).padStart(6, '0') }
function atlasPaneles(THREE) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 2048; const g = cv.getContext('2d'); g.fillStyle = '#f7f2e8'; g.fillRect(0, 0, 2048, 2048);
  let s = 5; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  TRAZA.salas.forEach((sala, k) => {
    const c = hex(C78[k]), claro = k === 3, x0 = k * 256; let j = 0;
    sala.slots.forEach(sl => {
      if (sl.kind !== 'est') return; const y0 = j++ * 409;
      g.fillStyle = '#f7f2e8'; g.fillRect(x0, y0, 256, 409); g.fillStyle = c; g.fillRect(x0, y0, 256, 84);
      g.fillStyle = claro ? '#2a2620' : '#fff'; g.font = '700 ' + (sl.obj.length > 6 ? 34 : 50) + 'px system-ui, Helvetica, Arial, sans-serif'; g.textBaseline = 'middle'; g.fillText(sl.obj, x0 + 18, y0 + 46);
      // imagen: bandera (sala 7) o composición abstracta con el color de la sala
      const ix = x0 + 18, iy = y0 + 104, iw = 220, ih = 120;
      if (sl.flag) { const f = FLAGS[sl.flag]; f.forEach((fc, i) => { g.fillStyle = hex(fc); g.fillRect(ix, iy + ih * i / f.length, iw, ih / f.length + 1) }) }
      else { g.fillStyle = '#e6dfd0'; g.fillRect(ix, iy, iw, ih); g.globalAlpha = .85; g.fillStyle = c; const m = Math.floor(R() * 3); if (m === 0) { g.beginPath(); g.arc(ix + 70 + R() * 80, iy + 60, 42, 0, 7); g.fill() } else if (m === 1) { g.beginPath(); g.moveTo(ix + 40, iy + 104); g.lineTo(ix + 110, iy + 14); g.lineTo(ix + 180, iy + 104); g.fill() } else { g.fillRect(ix + 30, iy + 22, 70, 76); g.fillRect(ix + 120, iy + 50, 70, 48) } g.globalAlpha = 1; g.fillStyle = '#2a2620'; g.fillRect(ix, iy + ih - 6, iw, 6) }
      g.fillStyle = '#2a2620'; g.fillRect(x0 + 18, y0 + 246, 150 + R() * 60, 12);
      g.fillStyle = '#8d877b'; for (let l = 0; l < 7; l++) g.fillRect(x0 + 18, y0 + 276 + l * 15, l === 6 ? 90 + R() * 60 : 190 + R() * 30, 6);
      g.fillStyle = c; g.beginPath(); g.arc(x0 + 228, y0 + 384, 9, 0, 7); g.fill();
    });
    // tótem con el número de la sala
    const y0 = 4 * 409; g.fillStyle = c; g.fillRect(x0, y0, 256, 412); g.fillStyle = claro ? '#2a2620' : '#fff'; g.font = '800 250px system-ui, Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.fillText(String(k + 1), x0 + 128, y0 + 200); g.textAlign = 'left';
    C78.forEach((fc, i) => { g.fillStyle = hex(fc); g.fillRect(x0 + 28 + i * 25, y0 + 350, 25, 18) }); g.strokeStyle = claro ? '#2a2620' : '#fff'; g.lineWidth = 3; g.strokeRect(x0 + 28, y0 + 350, 200, 18);
  });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function paleta(THREE, cols) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 8; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 8);
  cols.forEach((c, i) => { g.fillStyle = hex(c); g.fillRect(i * 8, 0, 8, 8) });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t;
}

// ---------- objetos simbólicos (≈0,9 m de ancho, origen en la base) ----------
const ORO = 0xd9a93a, NEGRO = 0x24262b, MARFIL = 0xf3ecdc, MADERA = 0x8a5a36, ROJO = 0xd4202a;
const OBJ = {
  lira(k) { k.box('metal', 0, 0, 0, .5, .1, .22, ORO); for (const s of [-1, 1]) { k.box('metal', s * .2, .08, 0, .06, .5, .07, ORO, 0, 0, -s * .25); k.box('metal', s * .3, .52, 0, .06, .3, .07, ORO, 0, 0, s * .35) } k.box('metal', 0, .76, 0, .72, .05, .06, ORO); for (let i = -2; i <= 2; i++) k.box('flat', i * .06, .1, 0, .012, .67, .012, MARFIL) },
  busto(k) { k.cyl('flat', 0, 0, 0, .2, .24, .22, 0xd9d2c4, 8); k.cyl('flat', 0, .22, 0, .12, .3, .2, MARFIL, 6); k.cyl('flat', 0, .4, 0, .08, .09, .12, MARFIL, 6); k.sph('flat', 0, .64, 0, .16, MARFIL, 1, .9, 1.1, 1); k.tor('metal', 0, .7, 0, .15, .025, ORO, PI * 1.5, PI / 2, 0, PI * .75, 8) },
  libro(k) { for (const s of [-1, 1]) { k.box('flat', s * .2, .05, 0, .4, .05, .52, 0x6e2f2a, 0, 0, s * .12); k.box('flat', s * .19, .1, 0, .36, .04, .48, MARFIL, 0, 0, s * .16) } k.cyl('flat', .3, .1, .1, 0, .035, .5, 0xf5f5f5, 5, .5, -.6) },
  vasija(k) { k.cyl('flat', 0, 0, 0, .26, .14, .28, 0xc4683a, 8); k.cyl('flat', 0, .28, 0, .2, .26, .2, 0xb85a30, 8); k.cyl('flat', 0, .48, 0, .12, .2, .1, 0xc4683a, 8); k.cyl('flat', 0, .58, 0, .16, .12, .08, 0xd98a55, 8); k.cyl('flat', 0, .26, 0, .267, .267, .05, MARFIL, 8) },
  tintero(k) { k.box('flat', -.1, 0, 0, .55, .015, .4, MARFIL, .2); k.cyl('flat', .25, 0, -.05, .09, .11, .14, 0x1d2a44, 8); k.cyl('metal', .25, .14, -.05, .06, .09, .03, ORO, 8); k.cyl('flat', .2, .12, -.05, 0, .05, .6, 0xf2f2f2, 4, 0, .45) },
  clavel(k) { k.cyl('glass', 0, 0, 0, .09, .07, .34, 0xffffff, 8); k.cyl('flat', 0, .02, 0, .012, .012, .68, 0x2f7d32, 5); k.sph('flat', 0, .74, 0, .12, 0x35b34a, 0, 1, .75, 1); k.sph('flat', .02, .78, .02, .08, 0x58cf62, 0); k.box('flat', .07, .4, 0, .16, .012, .05, 0x2f7d32, 0, 0, .6) },
  retrato(k) { k.box('metal', 0, 0, 0, .78, .9, .06, ORO, 0, -.12); k.box('flat', 0, .07, .035, .64, .76, .02, 0xd8c7a6, 0, -.12); for (const [x, c] of [[-.14, 0x3a3f4b], [.14, 0x4a3b3b]]) { k.box('flat', x, .12, .06, .22, .36, .02, c, 0, -.12); k.sph('flat', x, .57, .0, .085, 0xe9c9a8, 0, 1, 1, .3) } k.box('flat', 0, 0, -.2, .1, .5, .04, MADERA, 0, .35) },
  maquina(k) { k.box('flat', 0, 0, 0, .82, .16, .62, NEGRO); k.box('flat', 0, .16, -.12, .7, .2, .36, 0x2f3238); k.box('flat', 0, .14, .2, .7, .05, .26, 0x3a3d44, 0, .3); for (let r = 0; r < 3; r++) for (let i = -3; i <= 3; i++) k.box('flat', i * .09 + (r % 2) * .03, .19 + (2 - r) * .035, .12 + r * .065, .06, .03, .045, MARFIL); k.cyl('flat', 0, .4, -.18, .06, .06, .9, 0x15161a, 8, 0, PI / 2); k.box('flat', 0, .4, -.2, .5, .5, .01, 0xffffff, 0, -.12); for (const s of [-1, 1]) k.cyl('metal', s * .48, .4, -.18, .09, .09, .04, 0xb9bcc4, 8, 0, PI / 2) },
  hoguera(k) { const cs = [0x7a2e2e, 0x2e4a7a, 0x3d6b45, 0x80632c, 0x4b3566, 0x2b2b2b]; cs.forEach((c, i) => { const a = i * 1.1; k.box('flat', Math.cos(a) * .14, i * .075, Math.sin(a) * .1, .5, .075, .36, c, a * .7); k.box('flat', Math.cos(a) * .14, i * .075 + .012, Math.sin(a) * .1, .46, .05, .37, 0xd8cfb8, a * .7) }); k.box('flat', .3, 0, .28, .44, .07, .32, 0x1c1c1c, .5, 0, .08); k.cyl('llama', -.04, .45, 0, 0, .13, .42, 0xff7a1a, 5); k.cyl('llama', .1, .45, .05, 0, .08, .28, 0xffc233, 5); k.cyl('llama', -.14, .45, -.04, 0, .06, .2, 0xff5a1a, 5) },
  triangulo(k) { k.box('flat', 0, 0, 0, .5, .05, .3, NEGRO); k.box('metal', 0, .05, -.04, .03, .5, .03, 0x9a9da5); k.cyl('flat', 0, .47, 0, .36, .36, .06, 0xf08fb4, 3, PI / 2, 0, 0); k.box('flat', 0, .05, .14, .3, .012, .1, 0xcfd3da) },
  cifrado(k) { k.box('flat', 0, 0, 0, .8, .26, .64, 0x4a3a2a); k.box('flat', 0, .26, .1, .7, .04, .34, NEGRO, 0, .12); for (let r = 0; r < 3; r++) for (let i = -3; i <= 3; i++) k.box('metal', i * .09 + (r % 2) * .03, .3 - r * .008, .02 + r * .08, .05, .03, .05, 0xd7d9de); for (let i = -1; i <= 1; i++) k.cyl('metal', i * .16, .34, -.2, .1, .1, .08, 0xb08d3c, 10, 0, PI / 2); k.box('flat', 0, .26, -.2, .62, .1, .2, NEGRO); k.box('flat', 0, .26, -.31, .8, .5, .03, 0x4a3a2a, 0, -.3) },
  expediente(k) { [0xd8b871, 0xcfae66, 0xe0c283].forEach((c, i) => k.box('flat', i * .02, i * .04, 0, .62, .035, .46, c, i * .12 - .1)); k.box('flat', -.08, .125, .02, .3, .006, .2, 0xffffff, .1); k.cyl('flat', .16, .126, -.08, .07, .07, .006, 0xb3202a, 10); k.box('metal', .2, .13, .2, .16, .14, .06, 0x8d9099, .5); k.tor('metal', .2, .27, .2, .055, .016, 0x8d9099, PI, 0, .5, 0, 8) },
  taza(k) { k.cyl('flat', 0, 0, 0, .3, .2, .03, 0xffffff, 12); k.cyl('flat', .02, .28, 0, .17, .12, .26, 0xffffff, 10, 0, .5); k.cyl('flat', .085, .35, 0, .15, .15, .012, 0x4a2c17, 10, 0, .5); k.tor('flat', -.1, .34, 0, .08, .022, 0xffffff, PI * 2, 0, 0, .5, 10); for (const [x, y] of [[.3, .5], [.38, .62], [.3, .72]]) k.sph('flat', x, y, 0, .03, 0x4a2c17, 0) },
  tacon(k) { k.box('flat', -.02, .3, 0, .46, .035, .2, ROJO, 0, 0, -.62); k.box('flat', .3, .02, 0, .32, .04, .22, ROJO); k.box('flat', .34, .06, 0, .28, .13, .23, ROJO, 0, 0, .12); k.cyl('flat', -.3, 0, 0, .05, .018, .5, 0x1a1a1a, 6); k.box('flat', -.3, .47, 0, .08, .22, .22, ROJO, 0, 0, .15); k.box('metal', .2, .16, 0, .05, .05, .24, ORO) },
  pancarta(k) { for (const s of [-1, 1]) k.cyl('flat', s * .42, 0, 0, .018, .018, .95, MADERA, 5); k.box('flat', 0, .45, 0, .86, .46, .015, MARFIL); FLAGS.six.forEach((c, i) => k.box('flat', -.3 + i * .12, .49, .012, .1, .1, .006, c)); for (let i = 0; i < 2; i++) k.box('flat', 0, .64 + i * .09, .012, .62 - i * .2, .04, .006, NEGRO); k.box('flat', 0, 0, 0, .95, .03, .2, NEGRO) },
  coser(k) { k.box('flat', 0, 0, 0, .86, .07, .4, MADERA); k.box('flat', .3, .07, 0, .14, .42, .16, NEGRO); k.box('flat', -.02, .4, 0, .62, .12, .14, NEGRO); k.box('flat', -.3, .22, 0, .1, .2, .1, NEGRO); k.cyl('metal', -.3, .08, 0, .008, .008, .16, 0xd7d9de, 4); k.cyl('metal', .4, .3, 0, .11, .11, .04, 0xb9bcc4, 10, 0, PI / 2); k.cyl('metal', .1, .52, 0, .035, .035, .08, ORO, 6); C78.forEach((c, i) => k.box('flat', -.25, .075, -.18 + i * .052, .52, .012, .05, c, 0, 0, 0)) },
  megafono(k) { k.cyl('flat', .08, .42, 0, .3, .08, .52, 0xf4f4f4, 10, 0, -PI / 2 + .25); k.cyl('flat', .33, .485, 0, .31, .3, .05, ROJO, 10, 0, -PI / 2 + .25); k.cyl('flat', -.24, .34, 0, .09, .09, .2, 0x9aa0aa, 8, 0, -PI / 2 + .25); k.box('flat', -.12, .05, 0, .07, .3, .07, NEGRO, 0, 0, .2); k.box('flat', -.1, 0, 0, .3, .05, .22, NEGRO) },
  microscopio(k) { k.box('flat', 0, 0, 0, .42, .06, .5, NEGRO); k.box('flat', 0, .06, -.16, .1, .5, .1, 0x3a3d44, 0, .2); k.box('flat', 0, .24, .02, .3, .03, .3, 0x9aa0aa); k.cyl('metal', 0, .34, .0, .05, .04, .36, 0xc9ccd3, 8, .3); k.cyl('flat', 0, .66, .105, .035, .035, .12, NEGRO, 8, .3); k.cyl('metal', .1, .3, -.2, .06, .06, .05, 0xc9ccd3, 8, 0, PI / 2); k.box('glass', 0, .272, .02, .2, .01, .08, 0xffffff) },
  edredon(k) { k.box('flat', 0, 0, -.12, .06, .7, .06, MADERA, 0, .3); k.box('flat', 0, .04, 0, .92, .76, .03, MARFIL, 0, -.28); const cs = [0xe8262a, 0x18b8b8, 0xf7d417, 0x8a2aa8, 0x1f9e45, 0xff8c1a, 0x3b3fb0, 0xff5fa8, 0xf3ecdc, 0x2f7d32, 0xd4202a, 0x4a6fd0]; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const y = .1 + j * .235; k.box('flat', -.33 + i * .22, y + .04, .135 - y * .285, .2, .215, .012, cs[i * 3 + j], 0, -.28) } },
  lazo(k) { k.cyl('flat', 0, 0, 0, .2, .22, .04, NEGRO, 10); k.box('metal', 0, .04, 0, .02, .16, .02, 0x9a9da5); k.tor('flat', 0, .62, 0, .15, .045, ROJO, PI * 1.25, 0, 0, -PI * .125, 10); for (const s of [-1, 1]) k.box('flat', s * .075, .18, 0, .09, .42, .03, ROJO, 0, 0, s * .42) },
  constitucion(k) { k.box('flat', 0, 0, 0, .5, .04, .3, MADERA); k.box('flat', 0, .04, 0, .1, .2, .1, MADERA); k.box('flat', 0, .2, .02, .52, .66, .1, 0x1d5a3a, 0, -.2); k.box('flat', 0, .21, .04, .48, .62, .08, MARFIL, 0, -.2); k.box('flat', 0, .2, .075, .52, .66, .012, 0x1d5a3a, 0, -.2); [0xe03c31, 0xffffff, 0x007749, 0xffb81c, 0x001489].forEach((c, i) => k.box('flat', -.16 + i * .08, .5, .145, .07, .1, .008, c, 0, -.2)); k.box('metal', 0, .32, .11, .3, .03, .008, ORO, 0, -.2) },
  tarta(k) { k.cyl('flat', 0, 0, 0, .36, .36, .03, 0xd9d2c4, 12); k.cyl('flat', 0, .03, 0, .3, .3, .2, 0xffffff, 12); k.cyl('flat', 0, .23, 0, .21, .21, .18, 0xfff3f6, 12); k.cyl('flat', 0, .41, 0, .13, .13, .16, 0xffffff, 12); C78.forEach((c, i) => { const a = i * PI / 4; k.box('flat', Math.cos(a) * .3, .23, Math.sin(a) * .3, .05, .05, .05, c, a); if (i % 2) k.box('flat', Math.cos(a + .4) * .21, .41, Math.sin(a + .4) * .21, .045, .045, .045, C78[(i + 3) % 8], a) }); for (const [x, c] of [[-.05, 0x2f3a5c], [.05, 0x3a2f4a]]) { k.cyl('flat', x, .57, 0, .02, .04, .14, c, 6); k.sph('flat', x, .74, 0, .035, 0xe9c9a8, 0) } },
  balanza(k) { k.cyl('metal', 0, 0, 0, .2, .26, .05, ORO, 10); k.cyl('metal', 0, .05, 0, .03, .04, .8, ORO, 6); k.sph('metal', 0, .9, 0, .05, ORO, 0); k.box('metal', 0, .8, 0, .9, .035, .04, ORO); for (const s of [-1, 1]) { for (const d of [-1, 1]) k.box('metal', s * .42 + d * .07, .45, 0, .008, .36, .008, ORO, 0, 0, d * .38); k.cyl('metal', s * .42, .4, 0, .16, .05, .06, ORO, 10) } },
  dni(k) { k.box('flat', 0, 0, 0, .3, .03, .2, NEGRO); k.box('flat', 0, .04, 0, .84, .54, .025, 0xcfe4f5, 0, -.25); k.box('flat', -.24, .15, .03, .24, .3, .012, 0x8fb1cf, 0, -.25); k.sph('flat', -.24, .37, -.02, .06, 0x54728f, 0, 1, 1, .3); k.box('flat', .14, .17, .03, .4, .035, .012, 0x54728f, 0, -.25); for (let i = 0; i < 3; i++) k.box('flat', .12 - i * .02, .27 + i * .075, .0 - i * .02, .36 - i * .05, .028, .012, 0x2c3e55, 0, -.25); C78.forEach((c, i) => k.box('flat', -.35 + i * .1, .075, .055, .1, .03, .012, c, 0, -.25)) },
  urna(k) { k.box('flat', 0, 0, 0, .72, .05, .56, 0x30343c); k.box('glass', 0, .05, 0, .66, .62, .5, 0xffffff); for (const x of [-1, 1]) for (const z of [-1, 1]) k.box('metal', x * .33, .05, z * .25, .03, .62, .03, 0xb9bcc4); k.box('flat', 0, .67, 0, .72, .04, .56, 0x30343c); k.box('flat', 0, .7, 0, .3, .015, .04, 0x0c0d10); [[-.1, .06, .2], [.12, .09, -.5], [0, .12, .9], [-.05, .15, -.2]].forEach(([x, y, r]) => k.box('flat', x, y, 0, .34, .02, .22, 0xffffff, r)); k.box('flat', .0, .66, 0, .26, .22, .012, 0xffffff, 0, 0, 0); k.box('flat', 0, .78, .008, .12, .04, .004, C78[5]) },
  bandera(k, f) { k.cyl('flat', -.3, 0, 0, .12, .14, .04, NEGRO, 8); k.cyl('metal', -.3, .04, 0, .014, .014, .86, 0xc9ccd3, 5); const cs = FLAGS[f], n = cs.length, H = .44; cs.forEach((c, i) => k.box('flat', .06, .9 - H + (n - 1 - i) * H / n, 0, .7, H / n, .012, c)); if (f === 'inter') k.tor('flat', .06, .9 - H / 2, 0, .1, .028, 0x7902aa, PI * 2, 0, 0, 0, 12) },
  progreso(k) { k.cyl('flat', -.42, 0, 0, .1, .12, .04, NEGRO, 8); k.cyl('metal', -.42, .04, 0, .014, .014, 1.2, 0xc9ccd3, 5); const H = .5, y0 = .72; FLAGS.six.forEach((c, i) => k.box('flat', .0, y0 + (5 - i) * H / 6, 0, .82, H / 6, .012, c)); [0x1a1a1a, 0x7b4a22, 0x5bcefa, 0xf5a9b8, 0xffffff].forEach((c, i) => { const r = .289 * (1 - i * .17), t = .016 + i * .005; k.cyl('flat', -.41 + r / 2, y0 + H / 2 - t / 2, 0, r, r, t, c, 3, 0, PI / 2, PI / 2) }) },
  globo(k) { k.cyl('metal', 0, 0, 0, .2, .26, .05, ORO, 10); k.cyl('metal', 0, .05, 0, .025, .03, .14, ORO, 6); k.sph('flat', 0, .52, 0, .33, 0x2f79c2, 1); [[.3, .9, 1.3, .13], [1.2, .5, 1, .11], [2.4, 1.1, 1.2, .12], [3.6, .7, .9, .1], [4.6, 1.6, 1, .09], [5.4, .4, 1.4, .1], [.9, 1.9, 1, .09]].forEach(([a, b, e, r]) => { const y = Math.cos(b) * .31, rr = Math.sin(b) * .31; k.sph('flat', Math.cos(a) * rr, .52 + y, Math.sin(a) * rr, r, 0x4fae5a, 0, e, .7, 1) }); k.tor('metal', 0, .52, 0, .38, .014, ORO, PI * 1.2, 0, 0, -PI * .6 + .4, 14) },
  medalla(k) { k.box('flat', 0, 0, 0, .7, .14, .3, 0xe8e2d4); k.box('flat', 0, .14, 0, .24, .12, .3, 0xf3ecdc); k.box('metal', 0, .26, 0, .02, .5, .02, 0x9a9da5); k.box('metal', 0, .76, 0, .2, .02, .02, 0x9a9da5); for (const s of [-1, 1]) FLAGS.six.forEach((c, i) => k.box('flat', s * (.035 + i * .012) + s * .03, .5, .02, .012, .28, .006, c, 0, 0, s * .22)); k.cyl('metal', 0, .37, .02, .09, .09, .02, ORO, 12, PI / 2) },
  vinilo(k) { k.box('flat', -.08, 0, -.1, .62, .62, .02, 0xd63384, 0, -.2); k.box('flat', -.08, .2, -.1, .3, .2, .006, 0xf7d417, 0, -.2); k.cyl('flat', .1, .3, .02, .29, .29, .012, 0x111114, 20, PI / 2 - .2); k.cyl('flat', .1, .3, .03, .1, .1, .012, 0x18b8b8, 12, PI / 2 - .2); k.cyl('flat', .1, .3, .038, .015, .015, .012, MARFIL, 6, PI / 2 - .2); k.box('flat', 0, 0, 0, .7, .03, .26, NEGRO) },
};

// ---------- piezas de arquitectura ----------
const PIEDRA = 0xece6d8, PIEDRA2 = 0xd9d1c0, TRAV = 0xdccfb6, BLANCO = 0xfaf8f2, CARBON = 0x2b2d33, CESPED = 0x6fae52, CESPED2 = 0x5d9c48, PAV = 0xe3dccb, PAV2 = 0xcfc6b2, SETO = 0x3f7d3c;

function arbol(k, x, z, s, tipo, R) {
  if (tipo === 'cipres') { k.cyl('flat', x, 0, z, .12 * s, .16 * s, 1 * s, 0x5b4634, 3); k.cyl('flat', x, .8 * s, z, 0, .85 * s, 6.5 * s, 0x2e5d3a, 6); return }
  const cs = tipo === 'cerezo' ? [0xffb3d1, 0xff9cc4] : tipo === 'jacaranda' ? [0xa884e6, 0x9370d8] : [[0x5fa648, 0x4f9440], [0x76b85a, 0x5fa648], [0x4c8f4a, 0x3f7f40]][Math.floor(R() * 3)];
  const h = (2.6 + R() * 1.2) * s; k.cyl('flat', x, 0, z, .16 * s, .26 * s, h, 0x6b4a32, 3);
  k.sph('flat', x, h + 1.3 * s, z, 2.1 * s, cs[0], 0, 1, .85, 1); if (s > 1.02 || tipo !== 'verde' && s > .78) k.sph('flat', x + .9 * s, h + 2.3 * s, z + .5 * s, 1.4 * s, cs[1], 0, 1, .85, 1);
}

function vitrina(k, obj, flag) {
  if (obj === 'espejo') { // espejo de pie: la última pieza eres tú
    k.box('flat', 0, 0, 0, 1.3, .08, .7, CARBON); k.box('metal', 0, .08, 0, 1.14, 2.2, .1, ORO); k.box('espejo', 0, .18, -.056, .98, 2.0, .01, 0xdfeaf2); k.box('espejo', 0, .18, .056, .98, 2.0, .01, 0xdfeaf2); return;
  }
  k.box('mat', 0, 0, 0, 1.38, .1, .98, CARBON); k.box('mat', 0, .1, 0, 1.5, .85, 1.1, BLANCO); k.box('glow', 0, .95, 0, 1.3, .015, .9, 0xfff6e0);
  k.box('glass', 0, .96, 0, 1.42, 1.0, 1.02, 0xffffff); k.box('mat', 0, 1.96, 0, 1.5, .05, 1.1, CARBON);
  k.en(0, .97, 0, 0, .82, () => OBJ[obj](k, flag));
}

function pabellon(k, sala) {
  const c = C78[sala.k];
  k.box('mat', 0, 0, 0, 27.4, .07, 19.4, PAV); k.box('mat', 0, .07, 0, 26.4, .015, 18.4, PIEDRA); k.box('mat', 0, .085, -8.9, 26.4, .012, .5, c);
  // columnas esbeltas y cubierta de vidrio con lamas
  for (const u of [-12.5, -7.5, -2.5, 2.5, 7.5, 12.5]) for (const v of [-8.5, 8.5]) k.box('mat', u, .07, v, .34, 6.5, .34, BLANCO);
  for (const v of [-9.7, 9.7]) k.box('mat', 0, 6.55, v, 28.6, .5, .3, BLANCO); for (const u of [-14.15, 14.15]) k.box('mat', u, 6.55, 0, .3, .5, 19.7, BLANCO);
  for (const v of [-8.5, 8.5]) k.box('mat', 0, 6.57, v, 28, .3, .26, BLANCO);
  for (let u = -12.5; u <= 12.6; u += 2.5) k.box('mat', u, 6.6, 0, .14, .44, 19.1, 0xc9a67a);
  k.box('glass', 0, 7.06, 0, 28.9, .06, 20, 0xffffff); k.box('mat', 0, 6.5, -9.86, 28.6, .12, .05, c);
  // muro de fondo en tres paños, con cornisa del color de la sala
  for (const [u0, u1] of [[-11.5, -4.3], [-3.3, 3.3], [4.3, 11.5]]) { k.box('mat', (u0 + u1) / 2, .07, 7.9, u1 - u0, 4.6, .45, TRAV); k.box('mat', (u0 + u1) / 2, 4.67, 7.9, u1 - u0 + .1, .22, .55, c); k.box('glow', (u0 + u1) / 2, .09, 7.62, u1 - u0 - .4, .05, .08, 0xfff6e0) }
  // bancos
  for (const u of [-3.5, 3.5]) { k.box('mat', u, .07, 1.2, 2.2, .34, .5, CARBON); k.box('mat', u, .41, 1.2, 2.6, .1, .7, 0xb98a5a) }
  // tótem con el número de la sala, hacia el patio
  k.box('mat', -11.3, 0, -11, 1.3, 3.5, .34, c); k.box('mat', -11.3, 0, -11, 1.5, .12, .6, CARBON); k.panel(sala.k, 4, -11.3, 2.42, -11.18, 1.2, 1.92);
  let ne = 0;
  sala.slots.forEach(sl => {
    if (sl.kind === 'est') { k.box('mat', sl.u, .07, sl.v, 2.1, 3.15, .3, CARBON); k.panel(sala.k, ne++, sl.u, 1.68, sl.v - .156, 1.85, 2.85); k.box('glow', sl.u, 3.22, sl.v, 2.1, .04, .3, c) }
    else if (sl.kind === 'vit') k.en(sl.u, .07, sl.v, 0, 1, () => vitrina(k, sl.obj, sl.flag));
    else k.en(sl.u, .07, sl.v, 0, 1, () => { // pedestal con objeto grande, mirando al centro de la sala
      k.box('mat', 0, 0, 0, 1.9, .12, 1.9, CARBON); k.box('mat', 0, .12, 0, 1.7, .62, 1.7, BLANCO); k.box('mat', 0, .74, 0, 1.76, .08, 1.76, c); k.box('glow', 0, .1, 0, 1.96, .03, 1.96, c);
      k.en(0, .82, 0, sl.u < 0 ? PI / 2 : -PI / 2, sl.obj === 'progreso' ? 2 : 2.25, () => OBJ[sl.obj](k, sl.flag));
    });
  });
}

function construir(THREE) {
  const k = crearKit(THREE); let seed = 20261; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // --- terreno: césped que tapa las calles interiores, caminos y plaza ---
  k.box('mat', 0, -.3, 0, 205, .32, 205, CESPED);
  k.ring('mat', 0, .02, 0, 0, 46.5, .03, 0, PI * 2, 56, PAV); k.ring('mat', 0, .02, 0, 66.5, 70.5, .03, 0, PI * 2, 56, PAV2);
  k.box('mat', 0, .02, -73.5, 9, .028, 56, PAV); k.box('mat', -73.5, .02, 0, 56, .028, 9, PAV); k.box('mat', 73.5, .02, 0, 56, .028, 9, PAV);
  k.box('mat', 0, .02, 73.5, 72, .028, 57, PAV); k.box('mat', 0, .02, 56, 16, .029, 22, PAV);
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) k.box('mat', sx * 48, .02, sz * 48, 5, .027, 44, PAV2, sx * sz > 0 ? PI / 4 : -PI / 4);
  // accesos radiales entre pabellones y anillo de color en el patio (cada sector apunta a su sala)
  for (let i = 0; i < 8; i++) { const a = (90 + 45 * i) * RAD; k.box('mat', Math.cos(a) * 56.5, .02, Math.sin(a) * 56.5, 21, .03, 7, PAV, -a) }
  TRAZA.salas.forEach(s => { k.ring('mat', 0, .052, 0, 41.5, 43.6, .012, s.a - 21.5 * RAD, s.a + 21.5 * RAD, 7, C78[s.k]); k.ring('mat', 0, .052, 0, 13.2, 13.9, .012, s.a - 21.5 * RAD, s.a + 21.5 * RAD, 5, C78[s.k]) });
  k.ring('mat', 0, .051, 0, 40.9, 41.3, .012, 0, PI * 2, 56, PAV2); k.ring('mat', 0, .051, 0, 43.8, 44.2, .012, 0, PI * 2, 56, PAV2);
  for (let i = 0; i < 16; i++) { const a = (90 + 22.5 * i) * RAD; k.box('mat', Math.cos(a) * 27.5, .051, Math.sin(a) * 27.5, 26.5, .012, i % 2 ? .12 : .28, PAV2, -a) }
  TRAZA.salas.forEach(s => k.en(s.C[0], 0, s.C[1], s.phi, 1, () => pabellon(k, s)));

  // --- patio central: monumento de las ocho franjas de 1978 con llama ---
  k.ring('mat', 0, .05, 0, 0, 9.4, .14, 0, PI * 2, 40, PIEDRA2); k.ring('mat', 0, .19, 0, 0, 7.6, .14, 0, PI * 2, 40, PIEDRA); k.ring('mat', 0, .33, 0, 0, 6.2, .14, 0, PI * 2, 40, BLANCO);
  TRAZA.salas.forEach(s => {
    const h = 8.5 + s.k * 1.15, x = Math.cos(s.a) * 4.9, z = Math.sin(s.a) * 4.9, ry = -s.a;
    k.box('mat', x, .47, z, 1.3, h, .6, C78[s.k], ry); k.box('mat', x, .47, z, 1.5, .5, .8, BLANCO, ry); k.box('glow', Math.cos(s.a) * 5.57, .97, Math.sin(s.a) * 5.57, .06, h - .5, .22, C78[s.k], ry);
    k.box('mat', Math.cos(s.a) * 7.9, .33, Math.sin(s.a) * 7.9, 2.6, .012, .6, C78[s.k], ry);
  });
  k.cyl('metal', 0, .47, 0, .45, .8, 1.1, 0x9a6b3a, 10); k.cyl('metal', 0, 1.57, 0, 1.9, .5, .7, 0x9a6b3a, 12); k.cyl('llama', 0, 2.1, 0, 0, 1.3, 3.8, 0xff7a1a, 7); k.cyl('llama', .2, 2.15, .1, 0, .8, 2.5, 0xffc233, 6); k.cyl('llama', -.3, 2.15, -.2, 0, .55, 1.7, 0xffe08a, 5);
  // bancos curvos, farolas-baliza y cerezos enmarcando los accesos
  for (let i = 0; i < 8; i++) { const a = (112.5 + 45 * i) * RAD; k.ring('mat', 0, .05, 0, 20, 20.9, .42, a - .22, a + .22, 5, PIEDRA2); k.ring('mat', 0, .47, 0, 19.9, 21, .08, a - .23, a + .23, 5, 0xb98a5a) }
  for (let i = 0; i < 8; i++) for (const d of [-8.5, 8.5]) { const a = (90 + 45 * i + d) * RAD, x = Math.cos(a) * 38, z = Math.sin(a) * 38; k.ring('mat', x, .05, z, 0, 1.5, .3, 0, PI * 2, 6, PIEDRA2); arbol(k, x, z, .8, 'cerezo', R) }
  for (let i = 0; i < 16; i++) { const a = (101.25 + 22.5 * i) * RAD, x = Math.cos(a) * 30, z = Math.sin(a) * 30; k.box('mat', x, .05, z, .22, .9, .22, CARBON); k.box('glow', x, .95, z, .24, .18, .24, 0xfff1c9) }

  // --- plaza de entrada (sur): alfombra de ocho franjas, umbral escalonado y gran arco arcoíris ---
  C78.forEach((c, i) => k.box('mat', -2.45 + i * .7, .05, 91, .7, .012, 20.5, c));
  for (const [zz, w, h] of [[72, 13.2, .18], [72, 15.6, .12], [72, 18, .06]]) k.box('mat', 0, .04, zz, 40, h, w, h > .15 ? PIEDRA : PIEDRA2);
  C78.forEach((c, i) => k.box('mat', -2.45 + i * .7, .221, 72, .7, .01, 13.2, c));
  const pie = new THREE.Matrix4().makeRotationX(-PI / 2); // anillo horizontal -> arco vertical
  C78.forEach((c, i) => { const ro = 17.6 - i * .92; k.ring('mat', 0, .2, 72.8, ro - .92, ro, 1.6, 0, PI, 24, c, pie, i === 0 ? 2 : i === 7 ? 1 : 3) });
  for (const s of [-1, 1]) { k.box('mat', s * 13.9, .22, 72, 8.2, 1.1, 2.8, BLANCO); k.box('mat', s * 13.9, 1.32, 72, 7.8, .12, 2.4, CARBON); k.box('glow', s * 13.9, 1.44, 73.25, 7.3, .08, .1, 0xfff1c9) }
  // escalinatas-grada a ambos lados, con terraza y jardinera arriba
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) k.box('mat', s * 27, .04, (62 + 80 - 1.5 * i) / 2, 16, .3 * (i + 1), 18 - 1.5 * i, i % 2 ? PIEDRA : BLANCO);
    k.box('mat', s * 27, 1.84, 65.5, 12, .5, 4, TRAV); k.box('mat', s * 27, 2.34, 65.5, 11.4, .02, 3.4, 0x5a4636);
    for (const dx of [-3.6, 0, 3.6]) k.en(0, 2.3, 0, 0, 1, () => arbol(k, s * 27 + dx, 65.5, .75, dx ? 'jacaranda' : 'cerezo', R));
    k.box('mat', s * 35.3, .04, 71, .5, 2.6, 18, BLANCO); k.box('glow', s * 19.1, .06, 71, .1, .05, 17, 0xfff1c9);
  }
  // mástiles con banderas de la sigla
  [['six', -9, 86], ['trans', 9, 86], ['les', -9, 92], ['bi', 9, 92], ['nb', -9, 98], ['ace', 9, 98]].forEach(([f, x, z]) => {
    k.cyl('metal', x, .04, z, .07, .1, 9, 0xd7d9de, 6); k.cyl('mat', x, .04, z, .3, .36, .25, CARBON, 8); const cs = FLAGS[f], n = cs.length, sg = x < 0 ? -1 : 1;
    cs.forEach((c, i) => k.box('mat', x + sg * 1.4, 9 - 1.7 + (n - 1 - i) * 1.7 / n, z, 2.6, 1.7 / n, .04, c));
  });

  // --- eje norte: lámina de agua ---
  for (const s of [-1, 1]) { k.box('mat', s * 5.1, .03, -84, .6, .36, 28.8, PIEDRA2); k.box('mat', 0, .03, -84 + s * 14.1, 9.6, .36, .6, PIEDRA2) } k.box('agua', 0, .03, -84, 9.6, .28, 27.6, 0x3d8fb8); k.box('mat', 0, .03, -84, 9.6, .18, 27.6, 0x2a5f7a);
  C78.forEach((c, i) => k.box('glow', -4.2 + i * 1.2, .33, -84, .12, .03, 26, c));
  // --- glorietas sur: estanque (SO) y anillo escultórico (SE) ---
  k.ring('mat', -74, .03, 74, 0, 9.5, .03, 0, PI * 2, 24, PAV); k.ring('mat', -74, .05, 74, 5.6, 6.4, .4, 0, PI * 2, 24, PIEDRA2); k.ring('agua', -74, .05, 74, 0, 5.6, .3, 0, PI * 2, 24, 0x3d8fb8);
  for (const [dx, dz, c] of [[1.5, 1, 0xff9cc4], [-2, .5, 0xffffff], [.5, -2.4, 0xffb3d1], [-1.2, -1.6, 0xf7d417]]) { k.cyl('flat', -74 + dx, .36, 74 + dz, .7, .7, .03, 0x3f8f4a, 7); k.sph('flat', -74 + dx, .46, 74 + dz, .22, c, 0, 1, .6, 1) }
  k.ring('mat', 74, .03, 74, 0, 9.5, .03, 0, PI * 2, 24, PAV); k.box('mat', 74, .05, 74, 3, .4, 9, CARBON); k.tor('metal', 74, 4.6, 74, 3.6, .5, ORO, PI * 2, 0, PI / 2, 0, 28); k.tor('metal', 74, 4.2, 75.6, 3.2, .42, 0xd98a9a, PI * 2, 0, PI / 2 - .5, 0, 28);

  // --- jardín de la memoria (NO): campo de triángulos rosas, muro y cipreses ---
  k.box('mat', -72, .02, -73, 42, .03, 44, 0xb9b3a8); k.box('mat', -72, .05, -73, 39, .012, 41, 0x55565c); k.cyl('mat', -72, .062, -73, 17, 17, .012, 0x3e3f45, 3, 0, 0, PI);
  k.cyl('mat', -72, .075, -73, 15, 15, .012, 0xf08fb4, 3, 0, 0, PI); k.cyl('mat', -72, .088, -73, 12.4, 12.4, .01, 0x55565c, 3, 0, 0, PI);
  MEMORIA.forEach((m, i) => { k.cyl('mat', m[0], .05, m[1], .72, .72, m[2], [0xf08fb4, 0xe57aa3, 0xf5a5c3, 0xd96a96][i % 4], 3, 0, 0, PI); k.cyl('glow', m[0], .05, m[1], .86, .86, .04, 0xff9cc4, 3, 0, 0, PI) });
  k.box('mat', -72, .03, -93.5, 36, 2.5, .7, 0x34363c); k.box('glow', -72, 1.5, -93.13, 34, .06, .04, 0xff9cc4); k.box('mat', -72, .03, -92.6, 36, .4, 1.2, 0x44474e);
  for (let i = 0; i < 9; i++) arbol(k, -88 + i * 4, -97.3, .8 + (i % 3) * .08, 'cipres', R);
  for (const z of [-60, -66, -80, -86]) arbol(k, -95.5, z, .85, 'cipres', R);
  k.box('mat', -58, .05, -56, 3, .42, .7, 0x44474e); k.box('mat', -86, .05, -56, 3, .42, .7, 0x44474e);

  // --- anfiteatro (NE): gradas en semicírculo y escenario ---
  k.ring('mat', 72, .03, -66, 0, 10, .04, 0, PI * 2, 28, PAV); k.ring('mat', 72, .07, -66, 0, 6.5, .1, 0, PI * 2, 24, 0xb98a5a); k.ring('mat', 72, .171, -66, 5.6, 6.1, .01, 0, PI * 2, 24, BLANCO);
  for (let i = 0; i < 5; i++) { const ri = 10 + 2.4 * i; k.ring('mat', 72, .03, -66, ri, ri + 2.4, .45 * (i + 1), PI, PI * 2, 18, i % 2 ? PIEDRA : BLANCO); k.ring('mat', 72, .03 + .45 * (i + 1), -66, ri, ri + .35, .012, PI, PI * 2, 18, FLAGS.six[i]) }
  k.ring('mat', 72, .03 + 2.25, -66, 21.6, 22, .012, PI, PI * 2, 18, FLAGS.six[5]);
  for (const s of [-1, 1]) { k.box('mat', 72 + s * 8.4, .05, -61.5, .6, 5.2, .6, CARBON); k.box('glow', 72 + s * 8.4, 4.4, -61.82, .5, .7, .06, 0xfff1c9) }

  // --- setos perimetrales y arbolado ---
  for (const s of [-1, 1]) { k.box('mat', s * 55, .02, -101, 92, 1.1, 1.4, SETO); k.box('mat', s * 101, .02, -55, 1.4, 1.1, 92, SETO); k.box('mat', s * 101, .02, 55, 1.4, 1.1, 92, SETO); k.box('mat', s * 68.5, .02, 101, 65, 1.1, 1.4, SETO) }
  const libre = (x, z) => {
    const r = Math.hypot(x, z), ax = Math.abs(x), az = Math.abs(z);
    if (r < 73.5 || ax > 98 || az > 98) return false; if (ax < 7.5 || az < 7.5) return false; if (Math.abs(ax - az) < 5.5 && !(x < 0 && z < 0)) return false;
    if (z > 44 && ax < 39) return false; if (x < -49 && z < -49) return false; if (x > 46 && z < -42) return false; if (Math.hypot(ax - 74, z - 74) < 12) return false; return true;
  };
  const puestos = []; let tries = 0;
  while (puestos.length < 58 && tries++ < 4000) { const x = (R() - .5) * 196, z = (R() - .5) * 196; if (!libre(x, z) || puestos.some(p => Math.hypot(p[0] - x, p[1] - z) < 6.5)) continue; puestos.push([x, z]); const t = R(); arbol(k, x, z, .9 + R() * .5, t < .16 ? 'cerezo' : t < .32 ? 'jacaranda' : 'verde', R) }
  for (let i = 0; i < 16; i++) { const x = (R() - .5) * 190, z = (R() - .5) * 190; if (libre(x, z)) k.ring('mat', x, .02, z, 0, 2 + R() * 2.5, .02, 0, PI * 2, 7, CESPED2) }

  // --- materiales (en caché) y mallas fusionadas ---
  if (!CACHE) {
    const S = o => new THREE.MeshStandardMaterial(o), atlas = atlasPaneles(THREE);
    CACHE = {
      mat: S({ vertexColors: true, roughness: .86 }), flat: S({ vertexColors: true, roughness: .8, flatShading: true }), metal: S({ vertexColors: true, roughness: .34, metalness: .75 }),
      glass: S({ color: 0xcfeaf5, roughness: .06, metalness: .2, transparent: true, opacity: .26, depthWrite: false }), agua: S({ color: 0x4aa3cc, roughness: .12, metalness: .35, transparent: true, opacity: .82 }),
      espejo: S({ vertexColors: true, roughness: .08, metalness: .55 }), llama: S({ vertexColors: true, emissive: 0xff8a2a, emissiveIntensity: 1.4, roughness: .6 }),
      panel: S({ map: atlas, emissiveMap: atlas, emissive: 0xffffff, emissiveIntensity: .12, roughness: .7 }),
      glow: S({ roughness: .5, emissive: 0xffffff, emissiveIntensity: .12 }),
    };
  }
  if (CACHE.glow.map) CACHE.glow.map.dispose(); CACHE.glow.map = CACHE.glow.emissiveMap = paleta(THREE, k.pal); CACHE.glow.needsUpdate = true;
  const grupo = new THREE.Group(); grupo.name = 'museo';
  for (const b of ['mat', 'flat', 'metal', 'espejo', 'llama', 'panel', 'glow', 'agua', 'glass']) {
    if (!k.b[b]) continue; const m = new THREE.Mesh(k.fusion(b), CACHE[b]); m.name = 'museo_' + b; grupo.add(m);
    if (b === 'panel' || b === 'glow') m.userData.night = true;
    // vidrio, agua y luces no deben proyectar sombra aunque el motor active castShadow en todas las mallas
    if (b === 'glass' || b === 'agua' || b === 'glow' || b === 'llama') Object.defineProperty(m, 'castShadow', { get: () => false, set() { } });
    if (b === 'glass') m.renderOrder = 2;
  }
  grupo.userData.tris = k.tris; grupo.userData.porCubo = k.porCubo;
  return grupo;
}

export default {
  id: 'museo',
  grid: [7, 7],
  sea: null,
  backdrop: 'hills',
  sky: { day: ['#3f8fe0', '#cfe8ff'], dusk: ['#3d2c72', '#ffb07a'], night: ['#070a1c', '#1d2250'] },
  spawn: [3, 4],
  districts: [
    { id: 'jardines', rect: [0, 0, 6, 6], pride: true,
      style: { minH: 4, maxH: 8, palette: ['#f3ead8', '#e9d9c2', '#f6f1e7', '#dfe9e2', '#f0dfd3'], roof: 'gable', density: 0.22, neon: false, trees: 1, tree: 'jacaranda', ground: '#cfc7b6' } },
  ],
  landmarks: [
    { id: 'museo', block: [2, 2], size: [3, 3], solid: TRAZA.solid, points: TRAZA.points, build(THREE) { return construir(THREE) } },
  ],
};
