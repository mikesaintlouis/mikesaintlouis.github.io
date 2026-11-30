// Tokio — Shinjuku Ni-chōme, Shibuya, Asakusa y la bahía. Todo procedural; THREE llega por build(THREE).
let T = null;
const MATS = new Map(), TEX = new Map(), GEO = new Map(), PI = Math.PI;
const RAINBOW = ['#e40303', '#ff8c00', '#ffed00', '#008026', '#004dff', '#750787'];
const NEON = ['#ff3d9a', '#32e0ff', '#ffe14a', '#7dff6a', '#b57bff', '#ff7a2f'];

// ---------- utilidades ----------
// azar con semilla (misma ciudad en cada carga)
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
// material con caché; o.e = color emisivo (la malla se marca como nocturna)
function M(color, o = {}) {
  const k = [color, o.r, o.m, o.flat, o.e, o.op, o.side].join('|');
  let m = MATS.get(k); if (m) return m;
  m = new T.MeshStandardMaterial({ color, roughness: o.r ?? 0.85, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = new T.Color(o.e); m.emissiveIntensity = 0; m.userData.glow = true }
  if (o.op) { m.transparent = true; m.opacity = o.op; m.depthWrite = false }
  if (o.side) m.side = T.DoubleSide;
  MATS.set(k, m); return m;
}
function G(key, make) { let g = GEO.get(key); if (!g) { g = make(); GEO.set(key, g) } return g }
// textura de canvas perezosa
function CT(key, w, h, draw, rep) {
  let t = TEX.get(key); if (t) return t;
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  if (rep) t.wrapS = t.wrapT = T.RepeatWrapping;
  TEX.set(key, t); return t;
}
// material con textura; glow = la misma textura (u otra) brilla de noche
function TM(key, w, h, draw, o = {}) {
  const k = 'tm:' + key; let m = MATS.get(k); if (m) return m;
  m = new T.MeshStandardMaterial({ map: CT(key, w, h, draw, o.rep), roughness: o.r ?? 0.8, metalness: o.m ?? 0, side: o.side ? T.DoubleSide : T.FrontSide });
  if (o.glow) { m.emissiveMap = o.glow === true ? m.map : CT(key + ':e', w, h, o.glow, o.rep); m.emissive = new T.Color(o.gc || '#ffffff'); m.emissiveIntensity = 0; m.userData.glow = true }
  MATS.set(k, m); return m;
}
function mesh(g, geo, mat, x = 0, y = 0, z = 0, ry = 0) { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; if (mat.userData.glow) m.userData.night = true; g.add(m); return m }
function box(g, w, h, d, mat, x = 0, y = 0, z = 0, ry = 0) { return mesh(g, new T.BoxGeometry(w, h, d), mat, x, y + h / 2, z, ry) }
function cyl(g, rt, rb, h, seg, mat, x = 0, y = 0, z = 0, ry = 0) { return mesh(g, new T.CylinderGeometry(rt, rb, h, seg), mat, x, y + h / 2, z, ry) }
const UBOX = () => G('ubox', () => new T.BoxGeometry(1, 1, 1));           // caja unidad centrada
const BBOX = () => G('bbox', () => new T.BoxGeometry(1, 1, 1).translate(0, .5, 0)); // caja unidad apoyada
// instancias: [x,y,z, ry, sx,sy,sz, rx, rz]; cols = color por instancia (opcional)
function inst(g, geo, mat, list, cols) {
  if (!list.length) return null;
  const m = new T.InstancedMesh(geo, mat, list.length), o = new T.Object3D(), c = new T.Color();
  list.forEach((p, i) => {
    o.position.set(p[0], p[1], p[2]); o.rotation.set(p[7] || 0, p[3] || 0, p[8] || 0); o.scale.set(p[4] ?? 1, p[5] ?? 1, p[6] ?? 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    if (cols) m.setColorAt(i, c.set(cols[i % cols.length]));
  });
  m.instanceMatrix.needsUpdate = true; if (cols) m.instanceColor.needsUpdate = true;
  if (mat.userData.glow) m.userData.night = true; g.add(m); return m;
}
// vigas entre dos puntos: [x1,y1,z1, x2,y2,z2, grosor]
function beams(g, mat, segs, th = .5) {
  if (!segs.length) return null;
  const m = new T.InstancedMesh(UBOX(), mat, segs.length), o = new T.Object3D(), a = new T.Vector3(), d = new T.Vector3(), up = new T.Vector3(0, 1, 0);
  segs.forEach((s, i) => {
    a.set(s[0], s[1], s[2]); d.set(s[3] - s[0], s[4] - s[1], s[5] - s[2]); const L = d.length(), t = s[6] || th;
    o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(up, d.normalize()); o.scale.set(t, L, t); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
  });
  m.instanceMatrix.needsUpdate = true; if (mat.userData.glow) m.userData.night = true; g.add(m); return m;
}
// plano de fachada con la textura repetida cols×rows
function fpl(g, w, h, cols, rows, mat, x, y, z, ry = 0) {
  const geo = new T.PlaneGeometry(w, h), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * cols, uv.getY(i) * rows);
  return mesh(g, geo, mat, x, y + h / 2, z, ry);
}
// caja con fachadas texturizadas (sides: f=+Z, b=−Z, r=+X, l=−X)
function fbox(g, w, h, d, base, x, y, z, fm, cf, rows, cs, sides = 'fblr') {
  box(g, w, h, d, base, x, y, z); const e = 0.06;
  if (sides.includes('f')) fpl(g, w, h, cf, rows, fm, x, y, z + d / 2 + e, 0);
  if (sides.includes('b')) fpl(g, w, h, cf, rows, fm, x, y, z - d / 2 - e, PI);
  if (sides.includes('r')) fpl(g, d, h, cs, rows, fm, x + w / 2 + e, y, z, PI / 2);
  if (sides.includes('l')) fpl(g, d, h, cs, rows, fm, x - w / 2 - e, y, z, -PI / 2);
}
// fachada de rejilla de ventanas (mosaico 4×4; de noche se enciende parte)
function gridMat(key, wall, win, fx = .7, fy = .6, o = {}) {
  const draw = e => (x, w, h) => {
    const R = rng(key.length * 97 + 5), c = w / 4;
    x.fillStyle = e ? '#000' : wall; x.fillRect(0, 0, w, h);
    if (!e && o.band) { x.fillStyle = o.band; for (let j = 0; j < 4; j++) x.fillRect(0, j * c, w, c * .12) }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const lit = R() < (o.lit ?? .55);
      x.fillStyle = e ? (lit ? '#fff' : '#000') : win; x.fillRect(i * c + c * (1 - fx) / 2, j * c + c * (1 - fy) / 2 + c * .05, c * fx, c * fy);
      if (!e) { x.fillStyle = 'rgba(255,255,255,.16)'; x.fillRect(i * c + c * (1 - fx) / 2, j * c + c * (1 - fy) / 2 + c * .05, c * fx, c * fy * .3) }
    }
  };
  return TM('grid:' + key, 128, 128, draw(false), { rep: 1, r: o.r ?? .6, m: o.m ?? 0, glow: draw(true), gc: o.gc || '#ffd9a0' });
}
function stripeMat(key, cols, horiz) {
  return TM(key, 64, 64, (x, w, h) => cols.forEach((c, i) => { x.fillStyle = c; const s = w / cols.length; if (horiz) x.fillRect(0, i * s, w, s + 1); else x.fillRect(i * s, 0, s + 1, h) }), { side: 1, r: .7 });
}
const flagMat = () => stripeMat('arcoiris', RAINBOW, true);
const transMat = () => stripeMat('trans', ['#5bcefa', '#f5a9b8', '#ffffff', '#f5a9b8', '#5bcefa'], true);
// pantallas gigantes: arte abstracto, sin texto ni marcas
function screenMat(i) {
  return TM('pantalla' + i, 256, 160, (x, w, h) => {
    const gr = (a, b, v) => { const g = v ? x.createLinearGradient(0, 0, 0, h) : x.createLinearGradient(0, 0, w, h); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, w, h) };
    const heart = (cx, cy, s, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(cx, cy + s * .9); x.bezierCurveTo(cx - s * 1.6, cy - s * .2, cx - s * .7, cy - s * 1.2, cx, cy - s * .35); x.bezierCurveTo(cx + s * .7, cy - s * 1.2, cx + s * 1.6, cy - s * .2, cx, cy + s * .9); x.fill() };
    if (i === 0) { gr('#ff2d87', '#ffb02e'); x.fillStyle = '#fff'; x.beginPath(); x.arc(90, 80, 46, 0, 7); x.fill(); x.fillStyle = '#ff2d87'; x.beginPath(); x.arc(108, 70, 40, 0, 7); x.fill(); x.fillStyle = '#fff6'; for (let k = 0; k < 5; k++) x.fillRect(170 + k * 16, 30 + k * 12, 10, 90 - k * 14) }
    else if (i === 1) { x.save(); x.translate(w / 2, h / 2); x.rotate(-.5); RAINBOW.forEach((c, k) => { x.fillStyle = c; x.fillRect(-300, -150 + k * 50, 600, 51) }); x.restore(); x.fillStyle = '#ffffffcc'; x.beginPath(); x.arc(196, 44, 22, 0, 7); x.fill() }
    else if (i === 2) { gr('#1b2cc1', '#35d0ff', 1); heart(128, 82, 44, '#ff5fa2'); x.fillStyle = '#fff'; [[40, 30], [215, 40], [60, 125], [200, 120], [128, 18]].forEach(p => { x.fillRect(p[0] - 1, p[1] - 7, 3, 15); x.fillRect(p[0] - 7, p[1] - 1, 15, 3) }) }
    else if (i === 3) { x.fillStyle = '#ffe14a'; x.fillRect(0, 0, w, h); x.fillStyle = '#ff4b3e'; for (let a = 0; a < 6; a++) for (let b = 0; b < 4; b++) { x.beginPath(); x.arc(24 + a * 42 + (b % 2) * 21, 22 + b * 40, 13, 0, 7); x.fill() } x.fillStyle = '#1d1d2b'; x.fillRect(0, h - 26, w, 26); x.fillStyle = '#32e0ff'; x.fillRect(12, h - 18, 150, 9) }
    else if (i === 4) { gr('#7a2cff', '#22e3c4'); x.strokeStyle = '#ffffffaa'; x.lineWidth = 7; for (let k = 0; k < 4; k++) { x.beginPath(); for (let u = 0; u <= w; u += 8) x.lineTo(u, 40 + k * 28 + Math.sin(u / 26 + k) * 14); x.stroke() } }
    else { x.fillStyle = '#16132b'; x.fillRect(0, 0, w, h); RAINBOW.forEach((c, k) => { x.strokeStyle = c; x.lineWidth = 13; x.beginPath(); x.arc(w / 2, h + 10, 150 - k * 13, PI, 2 * PI); x.stroke() }); heart(128, 112, 26, '#ff7ab8'); x.fillStyle = '#fff'; [[30, 28], [226, 30], [70, 60], [190, 64]].forEach(p => { x.beginPath(); x.arc(p[0], p[1], 3, 0, 7); x.fill() }) }
  }, { glow: true, r: .35 });
}
// cubierta japonesa a cuatro aguas con aleros curvados: w×d en planta, h de alto, rl = largo de cumbrera, lift = vuelo de las esquinas
function jroofGeo(w, d, h, rl, lift, p = 1.7) {
  return G(`jr${w}|${d}|${h}|${rl}|${lift}|${p}`, () => {
    const R = 6, n = 6, P = 4 * n, pos = [], idx = [];
    for (let i = 0; i <= R; i++) {
      const t = i / R, hx = rl / 2 + t * (w / 2 - rl / 2), hz = Math.max(t * d / 2, .001), y0 = h * Math.pow(1 - t, p);
      for (let k = 0; k < P; k++) {
        const s = Math.floor(k / n), f = (k % n) / n, c = Math.abs(2 * f - 1); let x, z;
        if (s === 0) { x = -hx + 2 * hx * f; z = hz } else if (s === 1) { x = hx; z = hz - 2 * hz * f } else if (s === 2) { x = hx - 2 * hx * f; z = -hz } else { x = -hx; z = -hz + 2 * hz * f }
        pos.push(x, y0 + lift * t * t * t * Math.pow(c, 2.5), z);
      }
    }
    for (let i = 0; i < R; i++) for (let k = 0; k < P; k++) { const a = i * P + k, b = i * P + (k + 1) % P, c = (i + 1) * P + k, e = (i + 1) * P + (k + 1) % P; idx.push(a, c, b, b, c, e) }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); return geo;
  });
}
// cubierta + sofito (cara inferior de otro color) + cumbrera
function jroof(g, w, d, h, rl, lift, mat, under, x, y, z, ridge) {
  const geo = jroofGeo(w, d, h, rl, lift);
  mesh(g, geo, mat, x, y, z);
  const u = mesh(g, geo, under, x, y - .32, z); u.scale.set(.985, 1, .985);
  if (ridge && rl > 1) { box(g, rl + .8, .55, .7, ridge, x, y + h - .2, z); box(g, .5, 1.1, .9, ridge, x - rl / 2 - .3, y + h - .25, z); box(g, .5, 1.1, .9, ridge, x + rl / 2 + .3, y + h - .25, z) }
}
// ---------- vegetación y mobiliario ----------
// cerezos en flor [x,z,escala]
function cherries(g, pts) {
  const P = (f) => pts.map(p => { const s = p[2] || 1; return [p[0], 0, p[1], f * (p[0] * 1.3 + p[1]), s, s, s] });
  inst(g, G('ch-t', () => new T.CylinderGeometry(.16, .32, 3.2, 6).translate(0, 1.6, 0)), M('#4b3631'), P(0));
  inst(g, G('ch-r', () => new T.CylinderGeometry(.1, .16, 2.2, 5).rotateZ(.8).translate(-.8, 3.4, 0)), M('#4b3631'), P(1));
  inst(g, G('ch-1', () => new T.IcosahedronGeometry(2.5, 1).scale(1, .72, 1).translate(0, 4.6, 0)), M('#f7b3cf', { flat: 1, r: 1 }), P(1.7));
  inst(g, G('ch-2', () => new T.IcosahedronGeometry(1.7, 0).translate(1.3, 5.4, .5)), M('#ffd3e4', { flat: 1, r: 1 }), P(2.3));
  inst(g, G('ch-3', () => new T.IcosahedronGeometry(1.5, 0).translate(-1.2, 5.1, -.7)), M('#f291b8', { flat: 1, r: 1 }), P(3.1));
}
// árboles de copa verde (zelkovas) [x,z,escala]
function greens(g, pts, col = '#5c9a4c', col2 = '#77b35c') {
  const P = (f) => pts.map(p => { const s = p[2] || 1; return [p[0], 0, p[1], f * (p[0] + p[1] * 1.7), s, s, s] });
  inst(g, G('gr-t', () => new T.CylinderGeometry(.2, .34, 4.2, 6).translate(0, 2.1, 0)), M('#6b5646'), P(0));
  inst(g, G('gr-1', () => new T.IcosahedronGeometry(2.7, 1).scale(1, .85, 1).translate(0, 5.8, 0)), M(col, { flat: 1, r: 1 }), P(1.7));
  inst(g, G('gr-2', () => new T.IcosahedronGeometry(1.8, 0).translate(1, 7.2, .5)), M(col2, { flat: 1, r: 1 }), P(2.3));
}
// bosque: alcanforeros altos (tipo 0) y cedros (tipo 1) [x,z,escala,tipo]
function forest(g, pts) {
  const a = pts.filter(p => !p[3]), b = pts.filter(p => p[3]);
  const P = (l, f) => l.map(p => { const s = p[2] || 1; return [p[0], 0, p[1], f * (p[0] * 2.1 + p[1]), s, s, s] });
  inst(g, G('fo-t', () => new T.CylinderGeometry(.3, .5, 8, 6).translate(0, 4, 0)), M('#5a4636'), P(a, 0));
  inst(g, G('fo-1', () => new T.IcosahedronGeometry(4.3, 1).scale(1, .78, 1).translate(0, 9.8, 0)), M('#2f6b3a', { flat: 1, r: 1 }), P(a, 1.3));
  inst(g, G('fo-2', () => new T.IcosahedronGeometry(2.9, 0).translate(1.2, 12.3, .8)), M('#3f8048', { flat: 1, r: 1 }), P(a, 2.1));
  inst(g, G('fo-3', () => new T.IcosahedronGeometry(2.4, 0).translate(-1.6, 11.2, -1)), M('#27592f', { flat: 1, r: 1 }), P(a, 2.9));
  inst(g, G('ce-t', () => new T.CylinderGeometry(.24, .42, 5, 6).translate(0, 2.5, 0)), M('#6a4a38'), P(b, 0));
  inst(g, G('ce-1', () => new T.ConeGeometry(3.1, 6.5, 7).translate(0, 7, 0)), M('#24553a', { flat: 1, r: 1 }), P(b, 1.3));
  inst(g, G('ce-2', () => new T.ConeGeometry(2.3, 5.5, 7).translate(0, 10.6, 0)), M('#2d6644', { flat: 1, r: 1 }), P(b, 2.1));
  inst(g, G('ce-3', () => new T.ConeGeometry(1.4, 4.5, 7).translate(0, 13.8, 0)), M('#37774f', { flat: 1, r: 1 }), P(b, 2.9));
}
// farolillos de papel (chōchin) [x,y,z,escala]; y = centro
function chochin(g, pts, col = '#e3242b', glow = '#ff5a2a') {
  const P = pts.map(p => [p[0], p[1], p[2], 0, p[3] || 1, p[3] || 1, p[3] || 1]);
  inst(g, G('cho', () => new T.SphereGeometry(.34, 6, 4).scale(1, 1.25, 1)), M(col, { e: glow, r: .6 }), P);
  inst(g, G('cho-c', () => new T.CylinderGeometry(.17, .17, .96, 5, 1, true)), M('#18181c', { side: 1 }), P);
}
// linternas de piedra (tōrō) [x,z]
function toro(g, pts, col = '#9b978c') {
  const P = pts.map(p => [p[0], 0, p[1], p[2] || 0, p[3] || 1, p[3] || 1, p[3] || 1]), st = M(col, { flat: 1, r: 1 });
  inst(g, G('to-b', () => new T.CylinderGeometry(.42, .55, .3, 6).translate(0, .15, 0)), st, P);
  inst(g, G('to-p', () => new T.CylinderGeometry(.17, .2, 1.3, 6).translate(0, .95, 0)), st, P);
  inst(g, G('to-m', () => new T.CylinderGeometry(.46, .3, .22, 6).translate(0, 1.7, 0)), st, P);
  inst(g, G('to-f', () => new T.BoxGeometry(.5, .5, .5).translate(0, 2.05, 0)), M('#fff0c2', { e: '#ffc56a', r: .5 }), P);
  inst(g, G('to-r', () => new T.ConeGeometry(.72, .5, 6).translate(0, 2.55, 0)), st, P);
  inst(g, G('to-k', () => new T.SphereGeometry(.13, 6, 4).translate(0, 2.9, 0)), st, P);
}
// farolas modernas [x,z]
function lamps(g, pts) {
  const P = pts.map(p => [p[0], 0, p[1]]), dk = M('#2a2c33', { r: .5, m: .4 });
  inst(g, G('la-p', () => new T.CylinderGeometry(.08, .13, 5, 6).translate(0, 2.5, 0)), dk, P);
  inst(g, G('la-h', () => new T.CylinderGeometry(.42, .3, .2, 8).translate(0, 5.05, 0)), dk, P);
  inst(g, G('la-b', () => new T.CylinderGeometry(.3, .3, .14, 8).translate(0, 4.9, 0)), M('#fff6d8', { e: '#ffe1a0', r: .4 }), P);
}
// asta con bandera [x,z,alto] (mat de franjas)
function flags(g, pts, mat) {
  inst(g, G('fl-p', () => new T.CylinderGeometry(.07, .09, 1, 6).translate(0, .5, 0)), M('#d9dbe0', { m: .5, r: .4 }), pts.map(p => [p[0], 0, p[1], 0, 1, p[2] || 8, 1]));
  pts.forEach(p => { const h = p[2] || 8; mesh(g, G('fl-f', () => new T.PlaneGeometry(3, 1.9, 4, 1)), mat, p[0] + 1.55, h - 1.1, p[1], 0).rotation.y = (p[3] || 0) });
}

// ---------- 1. Callejones de Ni-chōme (spawn, atravesable) ----------
const BLOQUES = [[-14.75, -20.75], [14.75, -20.75], [-14.75, -0.25], [14.75, -0.25]]; // 4 manzanitas de 24,5 × 16,5 m
function buildCallejon() {
  const g = new T.Group(), R = rng(2026);
  box(g, 59.8, .08, 59.8, M('#34353f'), 0, 0, 0);
  box(g, 59.8, .05, 20.8, M('#8f919e'), 0, .08, 19.5);                       // placita sur
  inst(g, UBOX(), M('#ffffff', { r: .7 }), RAINBOW.map((c, i) => [-2.4 + i * .96, .15, 18.6, 0, .96, .04, 20.4]), RAINBOW); // alfombra arcoíris
  // bares diminutos: 6 por fila, 2 filas espalda con espalda por manzanita
  const PAL = ['#6b4a3a', '#3d4a5c', '#7a2f2f', '#2f5d50', '#c9b28a', '#544a6b', '#8a8f98', '#b5653c', '#2b2b33', '#d6cfc0', '#9b3f5a', '#3f6f8a'];
  const NOR = ['#27408b', '#b3262d', '#f1ece0', '#5b2a86', '#1f6f5b', '#e08a1e'];
  const body = [], bcol = [], cap = [], door = [], noren = [], ncol = [], win = [], win2 = [], awn = [], acol = [], ac = [], lan = [], tank = [], signs = NEON.map(() => []), pipes = [];
  const bw = 24.5 / 6, bd = 8.25;
  BLOQUES.forEach(([cx, cz]) => {
    for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) {
      const fz = r ? 1 : -1, x = cx - 12.25 + bw * (i + .5), z = cz + fz * bd / 2, h = 5.6 + R() * 3.6, zf = cz + fz * (bd + .04), ry = fz > 0 ? 0 : PI;
      body.push([x, 0, z, 0, bw - .08, h, bd]); bcol.push(PAL[Math.floor(R() * PAL.length)]);
      cap.push([x, h, z, 0, bw + .12, .22, bd + .1]);
      const dx = (R() < .5 ? -1 : 1) * .95;
      door.push([x + dx, 0, zf, 0, .95, 2.05, .12]);
      noren.push([x + dx, 1.72, zf + fz * .1, 0, 1.2, .5, .05]); ncol.push(NOR[Math.floor(R() * NOR.length)]);
      win.push([x - dx, .95, zf, 0, 1.5, 1.15, .1]);
      if (h > 6.2) win2.push([x - dx * .2, 3.7, zf, 0, 1.9, 1.05, .1]);
      awn.push([x, 2.72, zf + fz * .4, 0, bw - .5, .1, .85, fz * .28]); acol.push(['#b3262d', '#1f3d5c', '#2f5d50', '#e7dcc6', '#6b2f6b', '#d98324'][Math.floor(R() * 6)]);
      if (R() < .7) ac.push([x + dx * 1.5, 3.1 + R() * 1.6, zf + fz * .25, 0, .85, .55, .45]);
      lan.push([x + dx + (dx > 0 ? -.85 : .85), 2.25, zf + fz * .32, .9]);
      if (R() < .25) tank.push([x, h + .22, z, 0, 1, 1, 1]);
      // rótulo vertical de neón, perpendicular a la fachada
      const k = Math.floor(R() * NEON.length), sh = 2 + R() * 1.9;
      signs[k].push([x - bw / 2 + .22 + (R() < .5 ? 0 : bw - .44), Math.min(h - sh / 2 - .1, 3.2 + sh / 2 + R()), zf + fz * .45, 0, .14, sh, .7]);
      if (R() < .5) pipes.push([x + bw / 2 - .2, 0, zf + fz * .08, 0, .09, h, .09]);
    }
    // testeros hacia el callejón central: rótulos colgados, puerta lateral y farolillo
    const sx = cx < 0 ? -1 : 1, xw = sx * 2.5;
    for (let j = 0; j < 4; j++) {
      const z = cz - 6.2 + j * 4.1 + R() * .6, k = Math.floor(R() * NEON.length), sh = 1.8 + R() * 1.6;
      signs[k].push([xw - sx * .5, 3.3 + R() * 1.6 + sh / 2 - 1, z, 0, .8, sh, .14]);
    }
    [-4.1, 4.1].forEach(dz => { door.push([xw - sx * .02, 0, cz + dz, 0, .12, 2.05, .95]); noren.push([xw - sx * .1, 1.72, cz + dz, 0, .05, .5, 1.2]); ncol.push(NOR[Math.floor(R() * NOR.length)]); lan.push([xw - sx * .34, 2.3, cz + dz + .9, .9]); win.push([xw - sx * .02, 1, cz + dz - 1.7, 0, .1, 1.1, 1.3]) });
  });
  inst(g, BBOX(), M('#ffffff', { r: .9 }), body, bcol);
  inst(g, BBOX(), M('#ffffff', { r: .8 }), cap, ['#5a5f6a', '#7a4a3a', '#3f5d57', '#6a6a72', '#8a7a5a', '#4a4f66', '#8a3f3a']);
  inst(g, BBOX(), M('#2a1d18', { r: .7 }), door);
  inst(g, UBOX(), M('#ffffff', { r: .9 }), noren, ncol);
  inst(g, BBOX(), M('#ffe2a8', { e: '#ffb24d', r: .4 }), win);
  inst(g, BBOX(), M('#ffc9d8', { e: '#ff6fa8', r: .4 }), win2);
  inst(g, UBOX(), M('#ffffff', { r: .8 }), awn, acol);
  inst(g, UBOX(), M('#c9ccd2', { r: .5, m: .3 }), ac);
  inst(g, BBOX(), M('#70737c', { r: .5, m: .4 }), pipes);
  inst(g, G('tank', () => new T.CylinderGeometry(.75, .75, 1.5, 8).translate(0, .95, 0)), M('#8fa3ad', { r: .6, m: .3 }), tank);
  signs.forEach((l, k) => inst(g, UBOX(), M(NEON[k], { e: NEON[k], r: .4 }), l));
  // marcos oscuros de los rótulos (les da cuerpo de día)
  inst(g, UBOX(), M('#1b1b22'), signs.flat().map(s => [s[0], s[1], s[2], 0, s[4] > s[6] ? s[4] + .12 : s[4] * .6, s[5] + .16, s[6] > s[4] ? s[6] + .12 : s[6] * .6]));
  // ristras de farolillos sobre los callejones
  const wires = [];
  for (let z = -27.5; z <= 7; z += 3.45) { [-1.3, 0, 1.3].forEach(x => lan.push([x, 4.35 - Math.abs(x) * .0 - (x ? 0 : .18), z, 1])); wires.push([-2.5, 4.95, z, 2.5, 4.95, z, .04]) }
  for (let x = -25; x <= 25.1; x += 3.6) if (Math.abs(x) > 3) { lan.push([x, 4.3, -10.5, 1]); wires.push([x, 4.9, -12.5, x, 4.9, -8.5, .04]) }
  // arco de entrada con neón y farolillos
  const red = M('#c2262b', { r: .6 });
  box(g, .5, 6.2, .5, red, -3.15, 0, 9.3); box(g, .5, 6.2, .5, red, 3.15, 0, 9.3);
  box(g, 7.6, .55, .6, red, 0, 5.5, 9.3); box(g, 8.6, .3, .9, M('#26262d'), 0, 6.2, 9.3);
  box(g, 6.6, .12, .12, M(NEON[0], { e: NEON[0] }), 0, 5.2, 9.65); box(g, 6.6, .12, .12, M(NEON[1], { e: NEON[1] }), 0, 6.02, 9.65);
  for (let i = -2; i <= 2; i++) lan.push([i * 1.15, 4.7, 9.3, 1.05]);
  chochin(g, lan);
  // postes de la luz con cables (muy de Tokio)
  const poles = [[-4.1, 8.9], [2.3, -12.3], [-2.3, -28.4], [26.2, 8.9], [-26.2, -12.3]];
  inst(g, G('pole', () => new T.CylinderGeometry(.13, .17, 9, 6).translate(0, 4.5, 0)), M('#7d7f86', { r: .7 }), poles.map(p => [p[0], 0, p[1]]));
  inst(g, UBOX(), M('#5b5d64'), poles.map(p => [p[0], 8.2, p[1], 0, 1.9, .12, .12]));
  inst(g, G('trafo', () => new T.CylinderGeometry(.3, .3, .8, 8)), M('#a9adb5', { m: .3, r: .5 }), poles.map(p => [p[0] + .45, 7.4, p[1]]));
  wires.push([-4.1, 8.2, 8.9, 2.3, 8.3, -12.3, .05], [2.3, 8.3, -12.3, -2.3, 8.2, -28.4, .05], [-4.1, 8.0, 8.9, 26.2, 8.2, 8.9, .05], [2.3, 8.1, -12.3, -26.2, 8.2, -12.3, .05], [-4.8, 7.9, 8.9, 1.6, 7.9, -12.3, .05]);
  beams(g, M('#16161a'), wires);
  // máquinas expendedoras (sin marcas), bancos y cerezos en la placita
  const vm = [[-28.8, 13.6, '#d93a3a'], [-28.8, 15, '#f4f4f4'], [-28.8, 16.4, '#2f6fd6'], [28.8, 13.6, '#f4f4f4'], [28.8, 15, '#3aa66b']];
  inst(g, BBOX(), M('#ffffff', { r: .5 }), vm.map(v => [v[0], 0, v[1], 0, .9, 1.95, 1.2]), vm.map(v => v[2]));
  inst(g, UBOX(), M('#eaf6ff', { e: '#bfe6ff', r: .3 }), vm.map(v => [v[0] - Math.sign(v[0]) * .47, 1.3, v[1], 0, .06, 1, .95]));
  const dots = []; vm.forEach(v => { for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) dots.push([v[0] - Math.sign(v[0]) * .51, .98 + a * .32, v[1] - .33 + b * .22, 0, .04, .2, .12]) });
  inst(g, UBOX(), M('#ffffff'), dots, ['#ff5a5a', '#ffd23f', '#4ad66d', '#4aa3ff', '#ff8ad1']);
  const plant = [[-21, 23.5], [21, 23.5], [-21, 13.5], [21, 13.5]];
  inst(g, G('plant', () => new T.CylinderGeometry(1.25, 1.05, .7, 8).translate(0, .35, 0)), M('#5a5d68', { flat: 1 }), plant.map(p => [p[0], 0, p[1]]));
  cherries(g, plant.map(p => [p[0], p[1], .95]));
  inst(g, BBOX(), M('#7a5a40'), [[-12, 0, 27.6, 0, 3, .5, .7], [12, 0, 27.6, 0, 3, .5, .7], [-27.5, 0, 22, 0, .7, .5, 3], [27.5, 0, 22, 0, .7, .5, 3]]);
  flags(g, [[-9.5, 28.5, 8], [7, 28.5, 8]], flagMat());
  lamps(g, [[-15, 10.6], [15, 10.6], [-15, 28.6], [15, 28.6]]);
  return g;
}

// ---------- 2. Cruce de Shibuya ----------
function buildCruce() {
  const g = new T.Group();
  box(g, 59.8, .06, 59.8, M('#2c2e36'), 0, 0, 0);
  const pav = M('#9a9ca6');
  [[-19.5, -19.5], [19.5, -19.5], [-19.5, 19.5], [19.5, 19.5]].forEach(p => box(g, 20.6, .16, 20.6, pav, p[0], .04, p[1]));
  // pasos de cebra: cuatro laterales y la gran diagonal
  const zeb = [];
  for (let i = 0; i < 13; i++) { const u = -7.2 + i * 1.2; zeb.push([u, .07, -11.4, 0, .6, .03, 4.2], [u, .07, 11.4, 0, .6, .03, 4.2], [-11.4, .07, u, 0, 4.2, .03, .6], [11.4, .07, u, 0, 4.2, .03, .6]) }
  for (let i = 0; i < 17; i++) { const u = -7.2 + i * .9; zeb.push([u, .07, u, -PI / 4, .55, .03, 4.4]) }
  inst(g, UBOX(), M('#f1f1ec', { r: .7 }), zeb);
  const glassA = gridMat('vidrioA', '#3a5d78', '#7fc4de', .86, .8, { r: .25, m: .3, gc: '#7fb4d6', lit: .4 }), offB = gridMat('ofiB', '#d9d6cf', '#3c4855', .7, .55), offC = gridMat('ofiC', '#4b4658', '#f0c987', .6, .5, { lit: .8 }), glassD = gridMat('vidrioD', '#566b86', '#a9d4e8', .88, .84, { r: .2, m: .4, gc: '#86b6d8', lit: .4 });
  // A (NO): edificio acristalado con la pantalla gigante
  fbox(g, 18, 34, 18, M('#3a5d78'), -20.5, 0, -20.5, glassA, 1.5, 2.4, 1.5);
  box(g, 18.6, .8, 18.6, M('#22252c'), -20.5, 34, -20.5); box(g, 6, 3, 5, M('#5d6068'), -22, 34.8, -22);
  mesh(g, new T.PlaneGeometry(14, 9.5), screenMat(0), -20.5, 15, -11.38);
  mesh(g, new T.PlaneGeometry(14, 9.5), screenMat(2), -11.38, 15, -20.5, PI / 2);
  box(g, 15, 10.5, .25, M('#15161b'), -20.5, 9.75, -11.6); box(g, .25, 10.5, 15, M('#15161b'), -11.6, 9.75, -20.5);
  box(g, 18.4, .5, 18.4, M('#22252c'), -20.5, 5.2, -20.5);
  // B (NE): centro comercial con torre cilíndrica plateada
  fbox(g, 18, 22, 18, M('#d9d6cf'), 20.5, 0, -20.5, offB, 1.25, 1.5, 1.25);
  const sil = M('#cfd3d8', { m: .7, r: .28 });
  cyl(g, 5.2, 5.2, 36, 20, sil, 15.3, 0, -15.3);
  for (let y = 6; y < 36; y += 4.2) cyl(g, 5.32, 5.32, .35, 20, M('#8d9299', { m: .6, r: .4 }), 15.3, y, -15.3);
  cyl(g, 5.4, 5.4, 4.2, 20, M('#ff4f7a', { e: '#ff2d6b', r: .4 }), 15.3, 29, -15.3);
  cyl(g, 5.45, 5.45, .5, 20, M('#f4f4f4', { e: '#ffffff', r: .4 }), 15.3, 30.9, -15.3);
  cyl(g, 4.2, 5.2, 1.4, 20, M('#8d9299', { m: .6, r: .4 }), 15.3, 36, -15.3);
  mesh(g, new T.PlaneGeometry(9, 6), screenMat(4), 24.5, 13, -11.38); box(g, 9.8, 6.8, .25, M('#15161b'), 24.5, 9.6, -11.6);
  // C (SO): edificio de vallas luminosas apiladas
  fbox(g, 18, 27, 18, M('#4b4658'), -20.5, 0, 20.5, offC, 1.5, 1.9, 1.5);
  mesh(g, new T.PlaneGeometry(12, 7), screenMat(3), -11.38, 19.5, 20.5, PI / 2); box(g, .25, 7.8, 12.8, M('#15161b'), -11.6, 15.6, 20.5);
  mesh(g, new T.PlaneGeometry(12, 6.5), screenMat(1), -20.5, 19, 11.38, PI); box(g, 12.8, 7.3, .25, M('#15161b'), -20.5, 15.35, 11.6);
  const panC = []; NEON.forEach((c, i) => { box(g, .3, 6 + (i % 3) * 2.5, 1.3, M(c, { e: c, r: .4 }), -11.2, 4 + (i % 2) * 1.2, 12.8 + i * 2.95); });
  [[-27, 5, '#32e0ff'], [-23.2, 8, '#ffe14a'], [-18, 5.5, '#ff3d9a'], [-13.6, 9, '#7dff6a']].forEach(p => box(g, 1.3, p[1], .3, M(p[2], { e: p[2], r: .4 }), p[0], 4.2, 11.2));
  box(g, 5, 4.5, 5, M('#6a6577'), -23, 27, 23); box(g, .3, 7, .3, M('#c9ccd2', { m: .5 }), -23, 31.5, 23);
  // D (SE): estación baja con azotea ajardinada y torre de cristal detrás
  fbox(g, 15.5, 15, 18, M('#c9c6bf'), 21.75, 0, 20.5, offB, 1.1, 1, 1.25);
  box(g, 16, .6, 18.5, M('#5a8f58'), 21.75, 15, 20.5);
  inst(g, G('bush', () => new T.IcosahedronGeometry(1.2, 0)), M('#4f9a52', { flat: 1 }), [[17, 16.2, 14], [20, 16.3, 15], [25, 16.2, 14.5], [27, 16.2, 17.5], [16.5, 16.2, 18]]);
  fbox(g, 10, 46, 10, M('#566b86'), 24.5, 15.6, 24.5, glassD, 1, 4, 1);
  box(g, 10.6, .6, 10.6, M('#e9eef2'), 24.5, 61.6, 24.5); box(g, 10.3, .4, 10.3, M('#ffffff', { e: '#bfe6ff' }), 24.5, 60.2, 24.5);
  mesh(g, new T.PlaneGeometry(13, 7.5), screenMat(1), 21.75, 9.6, 11.38, PI); box(g, 13.8, 8.3, .25, M('#15161b'), 21.75, 5.45, 11.6);
  box(g, .3, 9, 1.4, M(NEON[4], { e: NEON[4] }), 13.8, 4, 14); box(g, .3, 6, 1.4, M(NEON[5], { e: NEON[5] }), 13.8, 5, 26);
  // placita del perro fiel: estatua de bronce sobre pedestal
  const br = M('#8a6a3c', { m: .6, r: .45, flat: 1 }), st = M('#8c8f96', { flat: 1 });
  const hx = 11.4, hz = 17;
  box(g, 1.5, 1.3, 1.9, st, hx, .2, hz); box(g, 1.8, .2, 2.2, st, hx, .2, hz);
  const dog = new T.Group(); dog.position.set(hx, 1.5, hz); dog.rotation.y = -PI / 2 - .5; g.add(dog);
  const torso = mesh(dog, new T.CapsuleGeometry(.3, .5, 3, 8), br, 0, .62, -.05); torso.rotation.x = -.6;
  mesh(dog, new T.SphereGeometry(.28, 8, 6), br, 0, 1.12, .3); box(dog, .2, .18, .3, br, 0, .98, .52);
  box(dog, .1, .2, .08, br, -.16, 1.34, .26); const ear = box(dog, .1, .2, .08, br, .16, 1.3, .26); ear.rotation.z = -.5;
  box(dog, .12, .6, .12, br, -.16, 0, .28); box(dog, .12, .6, .12, br, .16, 0, .28); box(dog, .5, .22, .5, br, 0, 0, -.25);
  const tail = mesh(dog, new T.TorusGeometry(.16, .06, 5, 8, 4.4), br, 0, .5, -.5); tail.rotation.y = PI / 2;
  greens(g, [[10.9, 24.5, .8]]); box(g, 2.2, .45, .6, M('#7a5a40'), 11.2, .2, 21);
  // semáforos en las cuatro esquinas
  const tl = [[-9, -9, 0], [9, -9, PI / 2], [9, 9, PI], [-9, 9, -PI / 2]], dk = M('#33363d', { m: .4, r: .5 });
  inst(g, G('tl-p', () => new T.CylinderGeometry(.1, .13, 6, 6).translate(0, 3, 0)), dk, tl.map(p => [p[0], 0, p[1]]));
  inst(g, G('tl-a', () => new T.BoxGeometry(.12, .12, 4).translate(0, 5.9, 2)), dk, tl.map(p => [p[0], 0, p[1], p[2] + PI / 4 * 0]));
  inst(g, G('tl-h', () => new T.BoxGeometry(1.5, .5, .3).translate(0, 5.5, 3.6)), dk, tl.map(p => [p[0], 0, p[1], p[2]]));
  [['#35e06a', -.45], ['#ffcf3a', 0], ['#ff3b3b', .45]].forEach(c => inst(g, G('tl-' + c[1], () => new T.SphereGeometry(.16, 8, 6).translate(c[1], 5.5, 3.78)), M(c[0], { e: c[0], r: .3 }), tl.map(p => [p[0], 0, p[1], p[2]])));
  lamps(g, [[-9.4, -27], [9.4, -27], [-9.4, 27], [-27, 9.4], [27, -9.4], [-27, -9.4]]);
  return g;
}

// ---------- 3. Torre de Tokio ----------
function buildTorre() {
  const g = new T.Group();
  box(g, 59.8, .08, 59.8, M('#9c9ea6'), 0, 0, 0); box(g, 46, .04, 46, M('#b9b4a8'), 0, .08, 0);
  const or = M('#e8432a', { e: '#ff6a14', r: .55 }), wh = M('#f4f1ea', { e: '#ffd9a0', r: .55 });
  const hw = y => y <= 54 ? 5 + 15 * Math.pow(1 - y / 54, 1.8) : 1.4 + 3.6 * Math.pow(1 - (y - 54) / 46, 1.3);
  const ys = [0, 7, 14, 21, 28, 35, 42, 48, 54, 60, 66, 72, 78, 84, 90, 95, 100], O = [], W = [];
  const C = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  for (let i = 0; i < ys.length - 1; i++) {
    const y0 = ys[i], y1 = ys[i + 1], a = hw(y0), b = hw(y1), L = Math.floor(i / 2) % 2 ? W : O, th = y0 < 21 ? 1.9 : y0 < 54 ? 1.1 : .55, tb = th * .5;
    C.forEach(([sx, sz], k) => {
      const [nx, nz] = C[(k + 1) % 4];
      L.push([sx * a, y0, sz * a, sx * b, y1, sz * b, th]);                       // pata
      L.push([sx * b, y1, sz * b, nx * b, y1, nz * b, y1 === 21 || y1 === 54 ? th * .8 : tb]); // anillo
      if (y0 >= 21) { L.push([sx * a, y0, sz * a, nx * b, y1, nz * b, tb * .7]); L.push([nx * a, y0, nz * a, sx * b, y1, sz * b, tb * .7]) } // cruces de san Andrés
      else {                                                                     // patas en celosía: refuerzos interiores
        const ia = a - 3.2 * (1 - y0 / 30), ib = b - 3.2 * (1 - y1 / 30);
        L.push([sx * ia, y0, sz * ia, sx * ib, y1, sz * ib, .7]); L.push([sx * a, y0, sz * a, sx * ib, y1, sz * ib, .4]); L.push([sx * ia, y0, sz * ia, sx * b, y1, sz * b, .4]);
      }
    });
  }
  // arcos entre las patas (base de la torre)
  C.forEach(([sx, sz], k) => {
    const [nx, nz] = C[(k + 1) % 4], a = hw(7), n = 10; let prev = null;
    for (let i = 0; i <= n; i++) { const t = i / n, x = (sx + (nx - sx) * t) * a * (1 - .1 * Math.sin(PI * t)), z = (sz + (nz - sz) * t) * a * (1 - .1 * Math.sin(PI * t)), y = 7 + 11.5 * Math.sin(PI * t); const s = Math.max(.72, 1 - .28 * Math.sin(PI * t)); const p = [x * s / (1 - .1 * Math.sin(PI * t)), y, z * s / (1 - .1 * Math.sin(PI * t))]; if (prev) O.push([...prev, ...p, .8]); prev = p }
  });
  beams(g, or, O); beams(g, wh, W);
  // pies de hormigón
  inst(g, BBOX(), M('#b8b3a6', { flat: 1 }), C.map(c => [c[0] * 20, 0, c[1] * 20, 0, 4.2, 1.6, 4.2]));
  // edificio de la base
  fbox(g, 24, 8.5, 20, M('#cfcabd'), 0, .1, 0, gridMat('base', '#cfcabd', '#44505c', .75, .55), 2, .75, 1.6);
  box(g, 24.6, .5, 20.6, M('#8f8a7e'), 0, 8.6, 0); box(g, 8, 2.4, 6, M('#a9a498'), -5, 9.1, 3); box(g, 5, 2, 5, M('#e8432a'), 6, 9.1, -4);
  // hueco del ascensor
  box(g, 4.2, 46, 4.2, M('#d9d5ca'), 0, 9, 0);
  // mirador principal (dos plantas) y mirador alto
  box(g, 13.5, 5.6, 13.5, M('#f4f1ea'), 0, 53, 0);
  box(g, 13.7, 1.3, 13.7, M('#27384a', { e: '#ffe7b0', r: .3 }), 0, 54, 0); box(g, 13.7, 1.3, 13.7, M('#27384a', { e: '#ffe7b0', r: .3 }), 0, 56.4, 0);
  box(g, 14.3, .4, 14.3, M('#e8432a'), 0, 58.6, 0); box(g, 11, 1.2, 11, M('#d9d5ca'), 0, 51.8, 0);
  box(g, 6.2, 3.4, 6.2, M('#f4f1ea'), 0, 87.5, 0); box(g, 6.35, 1.2, 6.35, M('#27384a', { e: '#ffe7b0', r: .3 }), 0, 88.6, 0); box(g, 6.8, .35, 6.8, M('#e8432a'), 0, 90.9, 0);
  // antena a franjas
  cyl(g, .8, 1.2, 7, 8, wh, 0, 100, 0); cyl(g, .55, .8, 7, 8, or, 0, 107, 0); cyl(g, .3, .5, 6, 6, wh, 0, 114, 0); cyl(g, .12, .25, 6, 6, or, 0, 120, 0);
  cyl(g, 1.6, 1.6, .3, 10, M('#d9d5ca'), 0, 100, 0); cyl(g, 1.1, 1.1, .25, 10, M('#d9d5ca'), 0, 107, 0);
  mesh(g, new T.SphereGeometry(.3, 6, 5), M('#ff3b3b', { e: '#ff2020' }), 0, 126.2, 0);
  // jardincillo al pie
  cherries(g, [[-26, 26, .9], [26, 26, .9], [-26, -26, .9], [26, -26, .9], [0, 26.5, .85], [-26.5, 0, .85], [26.5, 0, .85], [-13, 26.5, .8], [13, 26.5, .8]]);
  lamps(g, [[-8, 22], [8, 22], [-8, -22], [8, -22], [-22, 9], [22, 9]]);
  return g;
}

// ---------- 4. Templo Sensō-ji (solar 60 × 134, eje norte–sur) ----------
// farol gigante: barril rojo con aros negros y remate dorado
function bigLanterns(g, list) {   // [x,y,z,r,h,color,brillo]
  const geo = G('lat', () => { const p = []; for (let j = 0; j <= 8; j++) p.push(new T.Vector2(.68 + .32 * Math.sin(PI * j / 8), j / 8)); return new T.LatheGeometry(p, 12) });
  const uc = G('ucyl', () => new T.CylinderGeometry(1, 1, 1, 12).translate(0, .5, 0)), bk = M('#17171b', { r: .5 }), gd = M('#d9a93a', { m: .7, r: .35 });
  [...new Set(list.map(l => l[5] || '#d4242b'))].forEach(c => { const it = list.filter(l => (l[5] || '#d4242b') === c); inst(g, geo, M(c, { e: it[0][6] || '#ff4a26', r: .6, flat: 1 }), it.map(l => [l[0], l[1], l[2], 0, l[3], l[4], l[3]])) });
  inst(g, uc, bk, list.flatMap(([x, y, z, r, h]) => [[x, y - h * .06, z, 0, r * .72, h * .09, r * .72], [x, y + h * .97, z, 0, r * .72, h * .09, r * .72]]));
  inst(g, uc, gd, list.flatMap(([x, y, z, r, h]) => [[x, y + h * .02, z, 0, r * .76, h * .03, r * .76], [x, y + h * .95, z, 0, r * .76, h * .03, r * .76], [x, y - h * .14, z, 0, r * .4, h * .08, r * .4]]));
  inst(g, UBOX(), bk, list.flatMap(([x, y, z, r, h]) => [[x, y + h * .5, z + r * .99, 0, r * .5, h * .5, .06], [x, y + h * .5, z - r * .99, 0, r * .5, h * .5, .06]])); // cartela oscura (sin texto)
}
function buildTemplo() {
  const g = new T.Group(), BL = [];
  const red = M('#c8322b', { r: .7 }), dred = M('#8e231f', { r: .8 }), wht = M('#efe9dc', { r: .9 }), tile = M('#5d6a66', { flat: 1, r: .75, side: 1 }), under = M('#b8362c', { side: 1, r: .9 }), ridge = M('#454f4c', { r: .7 }), gold = M('#d9a93a', { m: .7, r: .35 }), stone = M('#a8a396', { flat: 1, r: 1 }), dark = M('#2b2420');
  box(g, 59.8, .08, 133.8, M('#b3ac9d'), 0, 0, 0); box(g, 9, .04, 118, M('#d8d2c3'), 0, .08, 3);
  const col = G('colu', () => new T.CylinderGeometry(.42, .46, 1, 8).translate(0, .5, 0));
  // --- Kaminarimon: puerta con el gran farol rojo ---
  { const z = 56;
    inst(g, col, red, [-10.4, -3.6, 3.6, 10.4].flatMap(x => [[x, 0, z + 3.2, 0, 1.15, 7.2, 1.15], [x, 0, z - 3.2, 0, 1.15, 7.2, 1.15]]));
    [-7, 7].forEach(x => { box(g, 6, 6.6, 5.6, dred, x, 0, z); box(g, 5.2, 4.6, .2, M('#2f5d50'), x, 1, z + 2.85); box(g, 5.2, 4.6, .2, M('#2f5d50'), x, 1, z - 2.85); box(g, 5.6, .3, 6, wht, x, 6.3, z) });
    box(g, 22.4, 1.1, 7.6, red, 0, 7, z); box(g, 22.8, .5, 8, wht, 0, 8.1, z);
    jroof(g, 28, 14, 5.2, 14, 1.9, tile, under, 0, 8.6, z, ridge);
    BL.push([0, 2.7, z, 1.95, 3.9]);
  }
  // --- Nakamise: calle de puestos ---
  { const stall = [], aw = [], acol = [], goods = [], lan = [];
    for (let i = 0; i < 7; i++) [-1, 1].forEach(s => {
      const z = 45.5 - i * 4.75, x = s * 7.6;
      stall.push([x, 0, z, 0, 4.2, 3.3, 4.6]); aw.push([s * 5.1, 2.75, z, 0, 1.5, .1, 4.4, 0, s * .3]); acol.push(['#c8322b', '#2f5d50', '#e7dcc6', '#27408b'][(i + (s > 0 ? 1 : 0)) % 4]);
      for (let k = 0; k < 3; k++) goods.push([s * 5.35, 1 + k * .42, z - 1.3 + k * 1.3, 0, .5, .36, .9]);
      lan.push([s * 4.6, 3.05, z + 2.3, .7]);
    });
    inst(g, BBOX(), M('#e9dfca'), stall); inst(g, UBOX(), M('#ffffff'), aw, acol);
    inst(g, UBOX(), M('#ffffff'), goods, ['#ff8ab0', '#ffd23f', '#7fd6a0', '#ff6b4a', '#8fb8ff', '#f4f1ea']);
    inst(g, BBOX(), M('#2b2420'), stall.map(s => [s[0] - Math.sign(s[0]) * 2.06, .5, s[2], 0, .12, 2.1, 3.8]));
    [-1, 1].forEach(s => { box(g, 5, .35, 33.4, M('#3f7f6d', { r: .6 }), s * 7.4, 3.3, 31.25); box(g, 3.4, .5, 33, M('#35705f', { r: .6 }), s * 7.6, 3.6, 31.25) });
    chochin(g, lan); }
  // --- Hōzōmon: puerta de dos pisos con tres faroles ---
  { const z = 2;
    inst(g, col, red, [-12, -4.4, 4.4, 12].flatMap(x => [[x, 0, z + 3.6, 0, 1.3, 8.4, 1.3], [x, 0, z - 3.6, 0, 1.3, 8.4, 1.3]]));
    [-8.2, 8.2].forEach(x => { box(g, 7, 7.8, 6.4, dred, x, 0, z); box(g, 6.2, 5.6, .2, wht, x, 1.1, z + 3.25); box(g, 6.2, 5.6, .2, wht, x, 1.1, z - 3.25); box(g, .25, 5.6, .25, red, x, 1.1, z + 3.4) });
    box(g, 25.6, 1.2, 8.6, red, 0, 8.2, z);
    jroof(g, 31, 15.5, 2.6, 23, 1.6, tile, under, 0, 9.4, z);
    box(g, 21, 4.6, 6.6, wht, 0, 10.6, z);
    inst(g, col, red, [-10.5, -6.3, -2.1, 2.1, 6.3, 10.5].flatMap(x => [[x, 10.6, z + 3.35, 0, .7, 4.6, .7], [x, 10.6, z - 3.35, 0, .7, 4.6, .7]]));
    box(g, 22, .5, 7.4, red, 0, 15.2, z);
    jroof(g, 30, 15.5, 5.6, 15, 2, tile, under, 0, 15.7, z, ridge);
    BL.push([0, 3.4, z, 1.7, 3.5]);
    BL.push([-8.2, 4.2, z + 4.1, 1, 2.6, '#3c4a44', '#7fd6c0']); BL.push([8.2, 4.2, z + 4.1, 1, 2.6, '#3c4a44', '#7fd6c0']);
    // sandalias de paja gigantes en la cara norte
    const straw = M('#d9c27a', { flat: 1, r: 1 });
    [-8.2, 8.2].forEach(x => { const s = mesh(g, new T.CylinderGeometry(1.1, 1.1, .3, 10), straw, x, 4.4, z - 3.5); s.rotation.x = PI / 2; s.scale.set(1, 1, 2.2) }); }
  // --- incensario bajo templete ---
  { const z = -13;
    cyl(g, 1.3, .8, 1.1, 10, M('#6c5a3c', { m: .6, r: .5, flat: 1 }), 0, .5, z); cyl(g, .9, 1.1, .5, 10, M('#57482f', { m: .6, r: .5 }), 0, 0, z); cyl(g, 1.15, 1.15, .1, 10, M('#d8d2c3'), 0, 1.55, z);
    inst(g, col, M('#6c5a3c', { m: .5, r: .5 }), [[-1.7, 0, z - 1.7], [1.7, 0, z - 1.7], [-1.7, 0, z + 1.7], [1.7, 0, z + 1.7]].map(p => [...p, 0, .4, 3.4, .4]));
    jroof(g, 6, 6, 1.7, .4, .6, M('#57482f', { flat: 1, side: 1, m: .4, r: .6 }), M('#6c5a3c', { side: 1 }), 0, 3.4, z); }
  // --- salón principal ---
  { const z = -41;
    box(g, 38, 1.7, 31, stone, 0, 0, z);
    [0, 1, 2, 3].forEach(i => box(g, 13, 1.7 - i * .42, .9, M('#bdb7a9', { r: 1 }), 0, 0, z + 15.95 + i * .9));
    box(g, 31, 9, 23, wht, 0, 1.7, z);
    const cols = []; for (let i = 0; i < 8; i++) { const x = -15.4 + i * 4.4; cols.push([x, 1.7, z + 12.4, 0, 1.4, 9, 1.4], [x, 1.7, z - 12.4, 0, 1.4, 9, 1.4]) }
    for (let i = 1; i < 6; i++) { const zz = z - 12.4 + i * 4.13; cols.push([-15.4, 1.7, zz, 0, 1.4, 9, 1.4], [15.4, 1.7, zz, 0, 1.4, 9, 1.4]) }
    inst(g, col, red, cols);
    box(g, 32.6, 1.3, 26.4, red, 0, 9.6, z); box(g, 33.4, .5, 27.2, wht, 0, 10.9, z); box(g, 32.6, .5, 26.4, red, 0, 4.6, z);
    box(g, 12.4, 6.6, .4, dark, 0, 1.7, z + 11.6); box(g, 5, 2.2, .3, M('#e6b84a', { e: '#ffcf6a', m: .5, r: .4 }), 0, 3.2, z + 11.75);
    inst(g, UBOX(), M('#6b3a26'), [-11, -6.6, 6.6, 11].map(x => [x, 5.4, z + 11.62, 0, 3.4, 5.4, .2]));
    jroof(g, 47, 39, 16.5, 17, 2.6, tile, under, 0, 11.4, z, ridge);
    box(g, 18.4, 1, 1.1, ridge, 0, 27.6, z); box(g, 1, 2.2, 1.4, gold, -9.6, 27.3, z); box(g, 1, 2.2, 1.4, gold, 9.6, 27.3, z);
    BL.push([0, 5.2, z + 13.4, 1.5, 3.1]); }
  // --- pagoda de cinco pisos ---
  { const x = -21, z = -8; let y = 1.1; const bod = [], wb = [], trim = [], op = [], pc = [], rf = [];
    box(g, 10, 1.1, 10, stone, x, 0, z); box(g, 2.4, 1.1, 1.2, M('#bdb7a9'), x, 0, z + 5.4);
    for (let i = 0; i < 5; i++) {
      const s = 6 - i * .55, bh = i ? 3.2 : 4.4, k = (s + 6.6) / 10;
      bod.push([x, y, z, 0, s, bh, s]); wb.push([x, y + bh * .3, z, 0, s + .12, bh * .42, s + .12]); trim.push([x, y + bh - .35, z, 0, s + .5, .35, s + .5]);
      op.push([x, y + .2, z, 0, 1.1, bh * .62, s + .2], [x, y + .2, z, 0, s + .2, bh * .62, 1.1]);
      C4.forEach(c => pc.push([x + c[0] * s / 2, y, z + c[1] * s / 2, 0, .55, bh, .55]));
      rf.push([x, y + bh, z, 0, k, 1, k]);
      y += bh + 1.25;
    }
    inst(g, BBOX(), red, bod); inst(g, BBOX(), wht, wb); inst(g, BBOX(), dred, trim); inst(g, BBOX(), dark, op); inst(g, col, red, pc);
    const rg = jroofGeo(10, 10, 2, .5, 1.05); inst(g, rg, tile, rf); inst(g, rg, under, rf.map(r => [r[0], r[1] - .3, r[2], 0, r[4] * .985, 1, r[6] * .985]));
    cyl(g, .7, 1.1, .9, 8, ridge, x, y - .2, z); cyl(g, .13, .13, 9, 6, gold, x, y + .5, z);
    inst(g, G('sorin', () => new T.CylinderGeometry(1, 1, .16, 10)), gold, [0, 1, 2, 3, 4, 5, 6].map(k => [x, y + 1.7 + k * .85, z, 0, .62 - k * .055, 1, .62 - k * .055]));
    mesh(g, new T.SphereGeometry(.34, 8, 6), gold, x, y + 9.7, z); }
  // --- linternas, cerezos y pinos ---
  toro(g, [[-5.6, 49], [5.6, 49], [-5.6, 9.5], [5.6, 9.5], [-5.6, -6], [5.6, -6], [-7.5, -21], [7.5, -21]], '#9b978c');
  bigLanterns(g, BL);
  cherries(g, TEMPLO_TREES.filter(p => !p[3]));
  forest(g, TEMPLO_TREES.filter(p => p[3]).map(p => [p[0], p[1], p[2], 1]));
  return g;
}
const C4 = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
const TEMPLO_TREES = [[-24, 44, 1], [24, 44, 1], [-24, 34, .9], [24, 34, 1], [-24.5, 23, 1], [24.5, 23, .95], [-24, 13, .9], [24, 12, 1], [23, -6, 1.05], [24, -17, .95], [15, -11, .85], [-24, 62, .9], [24, 62, .9], [-16, 63, .8], [16, 63, .8],
  [-25, -62, .8, 1], [25, -62, .8, 1], [-26, -24, .7, 1], [-12.5, -19.5, .9], [26, 3, .75, 1]];

// ---------- 5. Gran torii en el bosque (Meiji Jingū) ----------
// posiciones del bosque (puras, compartidas por build y por las colisiones)
const TORII_TREES = (() => {
  const R = rng(77), out = []; let n = 0;
  while (out.length < 64 && n++ < 4000) {
    const x = -23.6 + R() * 47.2, z = -23.6 + R() * 47.2, s = .8 + R() * .3, t = R() < .35 ? 1 : 0;
    if (Math.abs(x) < 9.2) continue;                                   // camino de grava
    if (x > 8 && x < 16.5 && z > -26 && z < -3) continue;              // barriles de sake
    if (x < -8 && x > -16.5 && z > -26 && z < -3) continue;            // barricas de vino
    if (x < -8 && x > -17 && z > 9 && z < 21) continue;                // fuente de purificación
    if (out.some(p => (p[0] - x) ** 2 + (p[1] - z) ** 2 < 20)) continue;
    out.push([+x.toFixed(2), +z.toFixed(2), +s.toFixed(2), t]);
  }
  return out;
})();
function toriiGate(g, x, z, s, wood, wood2, gold) {
  const t = new T.Group(); t.position.set(x, 0, z); t.scale.setScalar(s); g.add(t);
  const pil = G('tor-p', () => new T.CylinderGeometry(.58, .72, 12.2, 12).translate(0, 6.1, 0));
  mesh(t, pil, wood, -5.2, 0, 0); mesh(t, pil, wood, 5.2, 0, 0);
  cyl(t, .86, .92, 1, 12, M('#3a2a20'), -5.2, 0, 0); cyl(t, .86, .92, 1, 12, M('#3a2a20'), 5.2, 0, 0);
  box(t, 14, .95, .55, wood2, 0, 8.7, 0);                                          // nuki
  box(t, .5, 1.1, 1, wood, -5.2, 8.6, 0); box(t, .5, 1.1, 1, wood, 5.2, 8.6, 0);    // cuñas
  box(t, .6, 1.75, .5, wood2, 0, 9.65, 0);                                         // montante central
  box(t, 14.6, .6, .9, wood2, 0, 11.4, 0);                                         // shimaki
  const sh = new T.Shape(); sh.moveTo(-8.6, .6); sh.quadraticCurveTo(-4, 0, 0, 0); sh.quadraticCurveTo(4, 0, 8.6, .6); sh.lineTo(8.95, 1.75); sh.quadraticCurveTo(4, .95, 0, .95); sh.quadraticCurveTo(-4, .95, -8.95, 1.75); sh.closePath();
  mesh(t, G('kasagi', () => new T.ExtrudeGeometry(sh, { depth: 1.3, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -.65)), wood, 0, 12, 0);
  const sh2 = new T.Shape(); sh2.moveTo(-9, 1.75); sh2.quadraticCurveTo(-4, .95, 0, .95); sh2.quadraticCurveTo(4, .95, 9, 1.75); sh2.lineTo(9.05, 2.05); sh2.quadraticCurveTo(4, 1.22, 0, 1.22); sh2.quadraticCurveTo(-4, 1.22, -9.05, 2.05); sh2.closePath();
  mesh(t, G('kasagi2', () => new T.ExtrudeGeometry(sh2, { depth: 1.7, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -.85)), M('#4a3526', { r: .8 }), 0, 12, 0);
  // tres crisantemos dorados por cara
  inst(t, G('crest', () => new T.CylinderGeometry(.4, .4, .08, 12).rotateX(PI / 2)), gold, [-4.6, 0, 4.6].flatMap(cx => [[cx, 12.5 + Math.abs(cx) * .02, .68], [cx, 12.5 + Math.abs(cx) * .02, -.68]]));
}
function buildTorii() {
  const g = new T.Group(), wood = M('#8a5c3c', { r: .85 }), wood2 = M('#9d6d48', { r: .85 }), gold = M('#e0b040', { m: .75, r: .3 });
  box(g, 59.8, .08, 59.8, M('#4c5b3a'), 0, 0, 0);
  box(g, 12, .05, 59.8, M('#d2ccba'), 0, .08, 0); box(g, .5, .22, 59.8, M('#8d897c'), -6.25, .08, 0); box(g, .5, .22, 59.8, M('#8d897c'), 6.25, .08, 0);
  // musgo y helechos al borde
  const R = rng(5), moss = []; for (let i = 0; i < 30; i++) { const x = (R() < .5 ? -1 : 1) * (7 + R() * 21), z = -28 + R() * 56; moss.push([x, .1, z, R() * 3, 1 + R(), .5 + R() * .5, 1 + R()]) }
  inst(g, G('moss', () => new T.IcosahedronGeometry(.7, 0)), M('#5f8a44', { flat: 1, r: 1 }), moss);
  toriiGate(g, 0, 3, 1, wood, wood2, gold);
  toriiGate(g, 0, 27.5, .52, wood, wood2, gold);
  // muro de barriles de sake (kazaridaru): 4 filas × 10
  { const x = 12.6, bar = [], fr = [], fcol = [], rope = []; const COL = ['#d93a3a', '#27408b', '#e0b040', '#2f8f5b', '#f4f1ea', '#b3267a', '#ff8c2e'];
    const R2 = rng(11);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 10; c++) { const z = -23.6 + c * 2.02, y = 1.75 + r * 1.42; bar.push([x, y, z]); fr.push([x - .58, y, z]); fcol.push(COL[Math.floor(R2() * COL.length)]); rope.push([x - .6, y, z]) }
    inst(g, G('barril', () => new T.CylinderGeometry(.68, .68, 1.1, 8).rotateZ(PI / 2)), M('#efe6cf', { r: .9 }), bar);
    inst(g, G('barril-f', () => new T.CylinderGeometry(.5, .5, .06, 8).rotateZ(PI / 2)), M('#ffffff', { r: .8 }), fr, fcol);
    inst(g, G('barril-c', () => new T.CylinderGeometry(.2, .2, .1, 6).rotateZ(PI / 2)), M('#fbf7ea'), rope);
    inst(g, G('barril-a', () => new T.CylinderGeometry(.7, .7, .1, 8, 1, true).rotateZ(PI / 2)), M('#c9a56a', { side: 1 }), bar.flatMap(b => [[b[0] - .35, b[1], b[2]], [b[0] + .35, b[1], b[2]]]));
    const fm = M('#6b4a34');
    for (let c = 0; c <= 5; c++) box(g, .3, 7.4, .3, fm, x + .1, 0, -24.6 + c * 4.04);
    for (let r = 0; r < 4; r++) box(g, 1.3, .14, 20.6, fm, x, 1 + r * 1.42, -14.5);
    const rf = box(g, 2.8, .16, 21.8, M('#3f5d4a', { r: .7 }), x - .2, 7.5, -14.5); rf.rotation.z = -.22; box(g, 1.5, .4, 20.6, M('#8d897c', { flat: 1 }), x, 0, -14.5); }
  // barricas de vino en frente: 2 filas × 9
  { const x = -12.6, bar = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 9 - (r % 2); c++) bar.push([x, 1.55 + r * 1.38, -22.8 + c * 2.1 + (r % 2) * 1.05]);
    inst(g, G('barrica', () => { const p = []; for (let j = 0; j <= 6; j++) p.push(new T.Vector2(.56 + .2 * Math.sin(PI * j / 6), -0.7 + j * 1.4 / 6)); return new T.LatheGeometry(p, 10).rotateZ(PI / 2) }), M('#8b5a38', { flat: 1, r: .8 }), bar);
    inst(g, G('barrica-t', () => new T.CylinderGeometry(.52, .52, 1.44, 10).rotateZ(PI / 2)), M('#c79a6a', { r: .8 }), bar);
    inst(g, G('barrica-a', () => new T.CylinderGeometry(.75, .75, .09, 10, 1, true).rotateZ(PI / 2)), M('#2c2c30', { m: .5, side: 1 }), bar.flatMap(b => [[b[0] - .3, b[1], b[2]], [b[0] + .3, b[1], b[2]]]));
    const fm = M('#6b4a34'); for (let c = 0; c <= 4; c++) box(g, .3, 5.6, .3, fm, x - .1, 0, -24 + c * 4.9);
    for (let r = 0; r < 3; r++) box(g, 1.3, .14, 20, fm, x, .78 + r * 1.38, -14.2);
    const rf = box(g, 2.8, .16, 21, M('#3f5d4a', { r: .7 }), x + .2, 5.7, -14.2); rf.rotation.z = .22; box(g, 1.5, .4, 20, M('#8d897c', { flat: 1 }), x, 0, -14.2); }
  // fuente de purificación (temizuya)
  { const x = -12.3, z = 15;
    inst(g, BBOX(), wood, C4.map(c => [x + c[0] * 2.3, 0, z + c[1] * 1.7, 0, .32, 3.3, .32]));
    box(g, 5.4, .3, 4.2, wood2, x, 3.2, z);
    jroof(g, 8, 6.6, 2, 3.2, .7, M('#4c6b5c', { flat: 1, side: 1, r: .7 }), M('#8a5c3c', { side: 1 }), x, 3.5, z, M('#3d5548'));
    box(g, 3.2, .85, 1.7, M('#8d897c', { flat: 1 }), x, 0, z); box(g, 2.8, .06, 1.3, M('#5fb3d1', { r: .2 }), x, .82, z);
    inst(g, G('cazo', () => new T.CylinderGeometry(.03, .03, .9, 4).rotateZ(PI / 2)), M('#d9c27a'), [[x - .8, .98, z], [x, .98, z], [x + .8, .98, z]]); }
  // faroles de madera a lo largo del camino
  const lp = []; [-22, -9, 13, 21].forEach(z => lp.push([-7.2, z], [7.2, z]));
  inst(g, BBOX(), wood, lp.map(p => [p[0], 0, p[1], 0, .22, 2.3, .22]));
  inst(g, BBOX(), M('#fff0c2', { e: '#ffc56a', r: .5 }), lp.map(p => [p[0], 2.3, p[1], 0, .62, .75, .62]));
  inst(g, G('lp-r', () => new T.ConeGeometry(.75, .5, 4).rotateY(PI / 4).translate(0, 3.3, 0)), M('#3f5d4a'), lp.map(p => [p[0], 0, p[1]]));
  forest(g, TORII_TREES);
  return g;
}

// ---------- 6. Jardín Shinjuku Gyoen (solar 134 × 60) ----------
const POND = [[-24, 0, 17, 11], [-8, 4.5, 12.5, 8.5], [-16, -5, 10, 8]];   // elipses del estanque [cx,cz,rx,rz]
const inPond = (x, z, m = 0) => POND.some(e => ((x - e[0]) / (e[2] + m)) ** 2 + ((z - e[1]) / (e[3] + m)) ** 2 < 1);
const pathZ = x => 21 + 4 * Math.sin(x / 13);
const JARDIN_TREES = (() => {
  const R = rng(404), out = []; let n = 0;
  while (out.length < 34 && n++ < 5000) {
    const x = -61 + R() * 122, z = -25 + R() * 50, s = .9 + R() * .35;
    if (inPond(x, z, 4.5)) continue;
    if (Math.abs(z - pathZ(x)) < 4) continue;
    if (x > 20 && x < 41 && z > -20 && z < 2) continue;                 // pabellón
    if (out.some(p => (p[0] - x) ** 2 + (p[1] - z) ** 2 < 42)) continue;
    out.push([+x.toFixed(2), +z.toFixed(2), +s.toFixed(2)]);
  }
  return out;
})();
function buildJardin() {
  const g = new T.Group(), R = rng(9);
  box(g, 133.8, .08, 59.8, M('#79ad62'), 0, 0, 0);
  // claros de césped más claro
  const disc = G('disc', () => new T.CylinderGeometry(1, 1, 1, 20).translate(0, .5, 0));
  inst(g, disc, M('#8cc070'), [[40, .08, 12, 0, 16, .03, 9], [-48, .08, -12, 0, 12, .03, 8], [8, .08, -16, 0, 11, .03, 7], [55, .08, -14, 0, 9, .03, 8]]);
  // estanque con orilla de arena
  inst(g, disc, M('#cdbf96'), POND.map(e => [e[0], .08, e[1], 0, e[2] + 1.2, .05, e[3] + 1.2]));
  inst(g, disc, M('#4f9fc4', { r: .12, m: .25 }), POND.map(e => [e[0], .08, e[1], 0, e[2], .11, e[3]]));
  // camino serpenteante
  const pth = []; for (let x = -64.8; x <= 64.9; x += 1.6) pth.push([x, .125, pathZ(x), 0, 1.9, 1, 1.9]);
  for (let z = -28; z < pathZ(14) - 1; z += 1.5) pth.push([14 + 2 * Math.sin(z / 9), .125, z, 0, 1.6, 1, 1.6]);
  inst(g, G('circ', () => new T.CircleGeometry(1, 10).rotateX(-PI / 2)), M('#dfd3b4'), pth);
  // puente rojo en arco sobre el brazo este del estanque
  { const cx = -8, z = 5, L = 15, n = 10, red = M('#c8322b', { r: .6 }), deck = [], posts = [], rails = [];
    const yAt = t => .35 + 2.3 * Math.sin(PI * t);
    for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, x0 = cx - L / 2 + L * t0, x1 = cx - L / 2 + L * t1, y0 = yAt(t0), y1 = yAt(t1); deck.push([(x0 + x1) / 2, (y0 + y1) / 2, z, 0, Math.hypot(x1 - x0, y1 - y0) + .05, .22, 2.9, 0, Math.atan2(y1 - y0, x1 - x0)]); [-1.35, 1.35].forEach(dz => rails.push([x0, y0 + 1.05, z + dz, x1, y1 + 1.05, z + dz, .14], [x0, y0 + .55, z + dz, x1, y1 + .55, z + dz, .08])) }
    for (let i = 0; i <= n; i += 2) { const t = i / n; [-1.35, 1.35].forEach(dz => posts.push([cx - L / 2 + L * t, yAt(t) - .1, z + dz, 0, .2, 1.4, .2])) }
    inst(g, UBOX(), M('#a8552f', { r: .8 }), deck); beams(g, red, rails); inst(g, BBOX(), red, posts);
    inst(g, G('giboshi', () => new T.SphereGeometry(.17, 6, 5).scale(1, 1.4, 1).translate(0, 1.5, 0)), M('#d9a93a', { m: .6, r: .4 }), posts.map(p => [p[0], p[1], p[2]]));
    inst(g, BBOX(), M('#7a3a22'), [[cx - 4, 0, z - 1.2, 0, .3, 2, .3], [cx - 4, 0, z + 1.2, 0, .3, 2, .3], [cx + 4, 0, z - 1.2, 0, .3, 2, .3], [cx + 4, 0, z + 1.2, 0, .3, 2, .3]]); }
  // islote con linterna y pino
  inst(g, disc, M('#6f9f58'), [[-27, .08, -1, 0, 3.2, .34, 2.4]]);
  toro(g, [[-28, -1.4, 0, 1.1], [-2, 14.5, 0, 1], [18.5, 4, 0, 1], [-41, 8, 0, 1]]);
  inst(g, G('pin-t', () => new T.CylinderGeometry(.12, .2, 2.4, 5).rotateZ(-.3).translate(.3, 1.4, 0)), M('#5a4636'), [[-26, .3, -.6]]);
  inst(g, G('pin-c', () => new T.IcosahedronGeometry(1.2, 0).scale(1.3, .5, 1.1)), M('#2f6b3a', { flat: 1 }), [[-25.2, 3, -.6], [-26.4, 2.3, .2, 1, .7, .7, .7]]);
  // rocas y juncos en la orilla
  const rocks = [], reeds = [];
  for (let i = 0; i < 26; i++) { const e = POND[i % 3], a = R() * 2 * PI, x = e[0] + Math.cos(a) * (e[2] + .7), z = e[1] + Math.sin(a) * (e[3] + .7); if (inPond(x, z, -.4)) continue; if (i % 3) rocks.push([x, .25, z, a, .6 + R() * .7, .5 + R() * .5, .6 + R() * .6]); else reeds.push([x, .1, z, a, 1, 1 + R() * .6, 1]) }
  inst(g, G('roca', () => new T.IcosahedronGeometry(.8, 0)), M('#8d8a82', { flat: 1, r: 1 }), rocks);
  inst(g, G('junco', () => new T.ConeGeometry(.5, 1.6, 5).translate(0, .8, 0)), M('#5f8f3f', { flat: 1 }), reeds);
  // carpas koi y pétalos flotando
  const koi = []; for (let i = 0; i < 12; i++) { let x, z; do { x = -40 + R() * 44; z = -12 + R() * 26 } while (!inPond(x, z, -1.5) || Math.abs(x + 8) < 8 && Math.abs(z - 5) < 2); koi.push([x, .2, z, R() * 6]) }
  inst(g, G('koi', () => new T.SphereGeometry(.22, 6, 4).scale(2.4, .35, 1)), M('#ffffff', { r: .4 }), koi, ['#ff7a2f', '#f4f1ea', '#ff4b3e', '#ffb02e']);
  const pet = []; for (let i = 0; i < 170; i++) { const x = -64 + R() * 128, z = -28 + R() * 56; pet.push([x, inPond(x, z) ? .21 : .14, z, R() * 3, .5 + R() * .5, 1, .5 + R() * .5]) }
  inst(g, G('petalo', () => new T.CircleGeometry(.22, 5).rotateX(-PI / 2)), M('#ffd3e4'), pet);
  // pabellón de té junto al agua
  { const x = 30, z = -10, wood = M('#7a4a34', { r: .8 });
    box(g, 14, .7, 10.5, M('#a8a396', { flat: 1 }), x, 0, z); box(g, 12.6, .25, 9.2, wood, x, .7, z); box(g, 3, .35, 1, M('#bdb7a9'), x, 0, z + 5.6);
    inst(g, BBOX(), wood, [-5.6, -1.9, 1.9, 5.6].flatMap(dx => [[x + dx, .9, z + 4, 0, .34, 3.5, .34], [x + dx, .9, z - 4, 0, .34, 3.5, .34]]));
    box(g, 10.8, 3.3, 7.4, M('#f4ecd8', { e: '#ffcf87', r: .7 }), x, .95, z);
    inst(g, BBOX(), wood, [-3.7, -1.85, 0, 1.85, 3.7].flatMap(dx => [[x + dx, .95, z + 3.72, 0, .1, 3.3, .08], [x + dx, .95, z - 3.72, 0, .1, 3.3, .08]]).concat([[x, 2.5, z + 3.72, 0, 10.8, .1, .08], [x, 2.5, z - 3.72, 0, 10.8, .1, .08], [x, .95, z + 3.72, 0, 10.8, .5, .1]]));
    box(g, 12, .3, 8.6, wood, x, 4.3, z);
    jroof(g, 18, 14, 4.4, 7, 1.3, M('#586f66', { flat: 1, side: 1, r: .7 }), M('#8a5c3c', { side: 1 }), x, 4.6, z, M('#44574f'));
    chochin(g, [[x - 5.6, 3.4, z + 4.9, .9], [x + 5.6, 3.4, z + 4.9, .9]], '#f4ecd8', '#ffc56a'); }
  // hanami: lonas azules con merienda y farolillos rosas
  const tarps = [[42, 12, .3], [50, -15, -.2], [-49, -13, .5], [6, -17, 0], [-52, 10, -.4], [58, 6, .2]];
  inst(g, UBOX(), M('#2f6fd6', { r: .6 }), tarps.map(t => [t[0], .13, t[1], t[2], 3.8, .04, 2.8]));
  const bento = []; tarps.forEach(t => { for (let k = 0; k < 3; k++) bento.push([t[0] - 1 + k * .9, .25, t[1] + (k % 2) * .6 - .3, t[2], .5, .2, .4]) });
  inst(g, UBOX(), M('#ffffff'), bento, ['#d93a3a', '#1d1d24', '#ffd23f', '#f4f1ea', '#7fd6a0']);
  const posts = [], lan = [], wires = [];
  for (let x = -60; x <= 60; x += 12) { const z = pathZ(x) - 3.2; posts.push([x, 0, z, 0, .14, 3.6, .14]); if (x < 60) { const z2 = pathZ(x + 12) - 3.2; wires.push([x, 3.5, z, x + 12, 3.5, z2, .04]); for (let k = 1; k < 6; k++) lan.push([x + k * 2, 3.5 - .55 * Math.sin(PI * k / 6) - .45, z + (z2 - z) * k / 6, .75]) } }
  inst(g, BBOX(), M('#5a4636'), posts); beams(g, M('#2a2420'), wires);
  chochin(g, lan.filter((_, i) => i % 2 === 0), '#ff9ec4', '#ff6fa8'); chochin(g, lan.filter((_, i) => i % 2), '#fbf3e4', '#ffd9a0');
  inst(g, BBOX(), M('#7a5a40'), [[-30, 0, pathZ(-30) + 3.2, 0, 3, .5, .7], [20, 0, pathZ(20) + 3.2, 0, 3, .5, .7], [48, 0, pathZ(48) + 3.2, 0, 3, .5, .7]]);
  cherries(g, JARDIN_TREES.map(p => [p[0], p[1], p[2]]));
  return g;
}

// ---------- 7. Ayuntamiento de torres gemelas ----------
const COLS_AYTO = (() => { const o = []; for (let i = 0; i <= 14; i++) { const a = PI * i / 14; if (Math.abs(a - PI / 2) < .2) continue; o.push([+(23 * Math.cos(a)).toFixed(2), +(3 + 23 * Math.sin(a)).toFixed(2)]) } return o })();
function buildAyto() {
  const g = new T.Group(), gr = '#cfc8ba', base = M(gr), fm = gridMat('tocho', gr, '#35424e', .62, .7, { band: '#b3ab9b', lit: .5 }), fm2 = gridMat('tocho2', '#bfb7a8', '#2c3944', .8, .5, { band: '#a39b8c', lit: .6 }), dk = M('#8f887a');
  box(g, 59.8, .08, 59.8, M('#a7a9b0'), 0, 0, 0);
  const Z = -15;
  // zócalo y cuerpo central
  fbox(g, 54, 11, 25, M('#bfb7a8'), 0, 0, Z, fm2, 5, 1, 2.3);
  box(g, 54.6, .7, 25.6, dk, 0, 11, Z);
  fbox(g, 42, 64, 19, base, 0, 11.7, Z, fm, 4.2, 6, 1.9);
  // nervios verticales y franja central rehundida
  inst(g, BBOX(), M('#ded8cb'), [-21, -14, -7, 7, 14, 21].flatMap(x => [[x, 11.7, Z + 9.6, 0, .9, 64, .5], [x, 11.7, Z - 9.6, 0, .9, 64, .5]]));
  box(g, 12, 70, 1, M('#9aa6b0', { m: .3, r: .35 }), 0, 11.7, Z + 9.35);
  box(g, 42.6, .8, 19.6, dk, 0, 75.7, Z);
  box(g, 11, 7, 15, base, 0, 76.5, Z); box(g, 11.4, .5, 15.4, dk, 0, 83.5, Z);
  // torres gemelas con la coronación girada
  [-14, 14].forEach(x => {
    fbox(g, 14, 26, 15, base, x, 76.5, Z, fm, 1.4, 2.4, 1.5);
    box(g, 14.5, .6, 15.5, dk, x, 102.5, Z);
    fbox(g, 14, 16, 10.5, base, x, 103.1, Z, fm, 1.4, 1.5, 1.05);
    fbox(g, 10.5, 16, 14, base, x, 103.1, Z, fm, 1.05, 1.5, 1.4);
    const rot = box(g, 12.3, 16, 12.3, M('#c4bcae'), x, 103.1, Z); rot.rotation.y = PI / 4;
    box(g, 14.4, .5, 10.9, dk, x, 119.1, Z); box(g, 10.9, .5, 14.4, dk, x, 119.1, Z);
    const cap = box(g, 9, 5, 9, base, x, 119.6, Z); cap.rotation.y = PI / 4; box(g, 7, 5.6, 7, M('#bfb7a8'), x, 119.6, Z);
    box(g, 7.5, .4, 7.5, dk, x, 125.2, Z);
    cyl(g, .12, .2, 9, 5, M('#d9dbe0', { m: .5 }), x - 1.5, 125.6, Z); cyl(g, .1, .16, 6, 5, M('#d9dbe0', { m: .5 }), x + 1.6, 125.6, Z + 1);
    cyl(g, 1.2, 1.2, .3, 10, M('#e9eef2'), x + 1.2, 126.2, Z - 1.6);
    mesh(g, new T.SphereGeometry(.28, 6, 5), M('#ff3b3b', { e: '#ff2020' }), x - 1.5, 134.8, Z);
  });
  // franjas de luz arcoíris (la fachada se ilumina de noche)
  RAINBOW.forEach((c, i) => box(g, 1.5, 62, .2, M('#aab4bd', { e: c, r: .4 }), -5 + i * 2, 13, Z + 9.9));
  // plaza semicircular con columnata
  const disc = G('disc', () => new T.CylinderGeometry(1, 1, 1, 20).translate(0, .5, 0));
  inst(g, disc, M('#d2ccbd'), [[0, .08, 3, 0, 25.5, .05, 25.5]]); inst(g, disc, M('#b9b2a2'), [[0, .1, 3, 0, 14, .05, 14]]); inst(g, disc, M('#d2ccbd'), [[0, .12, 3, 0, 8, .05, 8]]);
  inst(g, G('acol', () => new T.CylinderGeometry(.55, .55, 7, 10).translate(0, 3.5, 0)), M('#d8d2c5'), COLS_AYTO.map(p => [p[0], 0, p[1]]));
  { const sh = new T.Shape(); sh.absarc(0, 0, 24, 0, PI, false); sh.absarc(0, 0, 22, PI, 0, true); sh.closePath();
    mesh(g, new T.ExtrudeGeometry(sh, { depth: 1.1, bevelEnabled: false, curveSegments: 20 }).rotateX(PI / 2), M('#c4bcae'), 0, 8.1, 3);
    const sh2 = new T.Shape(); sh2.absarc(0, 0, 24.4, 0, PI, false); sh2.absarc(0, 0, 21.6, PI, 0, true); sh2.closePath();
    mesh(g, new T.ExtrudeGeometry(sh2, { depth: .3, bevelEnabled: false, curveSegments: 20 }).rotateX(PI / 2), dk, 0, 8.4, 3); }
  box(g, 12, 9, 2, M('#bfb7a8'), 0, 0, Z + 13.4); box(g, 7, 5.5, .3, M('#2c3944', { e: '#ffd9a0', r: .3 }), 0, .6, Z + 14.45);
  // escultura y arbolado de la plaza
  cyl(g, 1.6, 1.8, .6, 12, M('#8f887a'), 0, .1, 6); const sc = mesh(g, new T.TorusKnotGeometry(1.1, .32, 48, 6, 2, 3), M('#d98f3a', { m: .6, r: .35, flat: 1 }), 0, 2.8, 6); sc.rotation.x = .4;
  greens(g, [[-26, 26, .85], [26, 26, .85], [-13, 26.5, .8], [13, 26.5, .8], [-26.5, 4, .8], [26.5, 4, .8]]);
  flags(g, [[-6, 28.6, 9], [3, 28.6, 9]], flagMat());
  lamps(g, [[-18, 27.5], [18, 27.5], [-9, 14], [9, 14]]);
  return g;
}

// ---------- 8. Parque Yoyogi: escenario del Orgullo ----------
const TENTS = [-7, 0, 7, 14, 21].flatMap(z => [[-24.5, z], [24.5, z]]);
function buildEscenario() {
  const g = new T.Group(), R = rng(31);
  box(g, 59.8, .08, 59.8, M('#c9b995'), 0, 0, 0);
  box(g, 59.8, .05, 7, M('#79ad62'), 0, .08, -26.4); box(g, 4, .05, 59.8, M('#79ad62'), -27.9, .08, 0); box(g, 4, .05, 59.8, M('#79ad62'), 27.9, .08, 0);
  inst(g, UBOX(), M('#ffffff', { r: .8 }), RAINBOW.map((c, i) => [-3 + i * 1.2, .13, 8.5, 0, 1.2, .04, 37]), RAINBOW);     // alfombra arcoíris hasta el escenario
  // escenario: tarima, torres de truss y cubierta en arco arcoíris
  const Z = -18.5, dk = M('#1d1d24', { r: .6 }), al = M('#c3c8cf', { m: .6, r: .35 });
  box(g, 25, 1.5, 11, dk, 0, 0, Z); box(g, 25.2, .12, 11.2, M('#5b4a3c'), 0, 1.5, Z);
  inst(g, UBOX(), M('#ffffff', { r: .8 }), RAINBOW.map((c, i) => [-10.4 + i * 4.16, .8, Z + 5.52, 0, 4.16, 1.2, .06]), RAINBOW);
  [0, 1, 2].forEach(i => box(g, 3.4, 1.5 - i * .5, .7, M('#3a3a44'), -9, 0, Z + 5.85 + i * .7));
  const tw = C4.map(c => [c[0] * 11.6, c[1] * 4.9 + Z]), tr = [];
  tw.forEach(p => { [[-.3, -.3], [.3, -.3], [.3, .3], [-.3, .3]].forEach(d => tr.push([p[0] + d[0], 1.5, p[1] + d[1], p[0] + d[0], 11.5, p[1] + d[1], .1])); for (let y = 1.5; y < 11.4; y += 1) { tr.push([p[0] - .3, y, p[1] + .3, p[0] + .3, y + 1, p[1] + .3, .07]); tr.push([p[0] + .3, y, p[1] - .3, p[0] + .3, y + 1, p[1] + .3, .07]); tr.push([p[0] - .3, y + 1, p[1] - .3, p[0] - .3, y, p[1] + .3, .07]) } });
  const Rr = 27.54, th = .4716, yc = 11.5 - (Rr - 3);
  [Z + 5.2, Z - 5.2, Z].forEach(z => { for (let i = 0; i < 12; i++) { const a = -th + 2 * th * i / 12, b = -th + 2 * th * (i + 1) / 12; tr.push([Rr * Math.sin(a), yc + Rr * Math.cos(a) - .1, z, Rr * Math.sin(b), yc + Rr * Math.cos(b) - .1, z, .22]); if (z !== Z) tr.push([Rr * Math.sin(a), yc + Rr * Math.cos(a) - .9, z, Rr * Math.sin(b), yc + Rr * Math.cos(b) - .9, z, .14], [Rr * Math.sin(a), yc + Rr * Math.cos(a) - .9, z, Rr * Math.sin(b), yc + Rr * Math.cos(b) - .1, z, .08]) } });
  beams(g, al, tr);
  const can = new T.CylinderGeometry(Rr, Rr, 11.6, 18, 1, true, PI - th, 2 * th).rotateX(PI / 2);
  mesh(g, can, stripeMat('arcoirisU', RAINBOW, false), 0, yc + .12, Z);
  // pantalla trasera, altavoces y focos
  box(g, 23.6, 9.6, .3, dk, 0, 1.6, Z - 5.2); mesh(g, new T.PlaneGeometry(15, 8), screenMat(5), 0, 6.2, Z - 5.02);
  [-9.6, 9.6].forEach(x => { mesh(g, new T.PlaneGeometry(2.2, 8), stripeMat('arcoirisV', RAINBOW, true), x, 6.2, Z - 5.02) });
  inst(g, BBOX(), M('#111116', { r: .5 }), [[-10.6, 1.6, Z + 4, 0, 1.7, 1.5, 1.5], [-10.6, 3.1, Z + 4, 0, 1.5, 1.4, 1.4], [10.6, 1.6, Z + 4, 0, 1.7, 1.5, 1.5], [10.6, 3.1, Z + 4, 0, 1.5, 1.4, 1.4], [-4, 1.6, Z + 4.6, 0, 1.1, .5, .7, -.4], [4, 1.6, Z + 4.6, 0, 1.1, .5, .7, -.4]]);
  inst(g, G('cono', () => new T.CylinderGeometry(.42, .42, .06, 10).rotateX(PI / 2)), M('#3a3a44'), [[-10.6, 2.35, Z + 4.77], [-10.6, 3.8, Z + 4.72, 0, .8, .8, 1], [10.6, 2.35, Z + 4.77], [10.6, 3.8, Z + 4.72, 0, .8, .8, 1]]);
  const spots = []; for (let i = 0; i < 9; i++) { const a = -th * .85 + 2 * th * .85 * i / 8; spots.push([Rr * Math.sin(a), yc + Rr * Math.cos(a) - 1.25, Z + 5.2]) }
  inst(g, G('foco-c', () => new T.CylinderGeometry(.22, .3, .5, 8)), dk, spots);
  NEON.slice(0, 3).forEach((c, k) => inst(g, G('foco', () => new T.SphereGeometry(.24, 8, 6).translate(0, -.3, 0)), M(c, { e: c, r: .3 }), spots.filter((_, i) => i % 3 === k)));
  // instrumentos en la tarima
  cyl(g, .55, .55, .5, 10, M('#d93a3a', { r: .4 }), 3.5, 2, Z - 1.5).rotation.x = PI / 2; cyl(g, .3, .3, .35, 10, M('#f4f1ea'), 2.5, 2.2, Z - .9); cyl(g, .3, .3, .35, 10, M('#f4f1ea'), 4.5, 2.2, Z - .9);
  cyl(g, .42, .42, .03, 10, M('#e0b040', { m: .8, r: .3 }), 5.1, 2.9, Z - 1.6); cyl(g, .02, .02, 1.3, 4, al, 5.1, 1.6, Z - 1.6);
  inst(g, G('mic', () => new T.CylinderGeometry(.025, .025, 1.6, 4).translate(0, .8, 0)), al, [[0, 1.6, Z + 2.6], [-4.5, 1.6, Z + 1.6], [-2, 1.6, Z + .6]]);
  inst(g, G('mic-h', () => new T.SphereGeometry(.09, 6, 5).translate(0, 1.66, 0)), dk, [[0, 1.6, Z + 2.6], [-4.5, 1.6, Z + 1.6], [-2, 1.6, Z + .6]]);
  box(g, 2.6, .9, .9, M('#2a2a33'), -6, 1.6, Z - 1.2); box(g, 2.5, .08, .5, M('#f4f1ea'), -6, 2.5, Z - 1); // teclado
  // vallas delante del escenario
  inst(g, BBOX(), al, [-10, -6, -2, 2, 6, 10].flatMap(x => Math.abs(x) < 3 ? [] : [[x, .9, Z + 9, 0, 3.8, .08, .08], [x, .15, Z + 9, 0, 3.8, .08, .08], [x - 1.8, 0, Z + 9, 0, .08, 1, .5], [x + 1.8, 0, Z + 9, 0, .08, 1, .5]]));
  // casetas blancas con faldón de color
  inst(g, BBOX(), M('#e9ecf0', { m: .3 }), TENTS.flatMap(t => C4.map(c => [t[0] + c[0] * 2.35, 0, t[1] + c[1] * 2.35, 0, .1, 2.5, .1])));
  inst(g, G('tent', () => new T.ConeGeometry(3.65, 1.7, 4).rotateY(PI / 4).translate(0, 3.6, 0)), M('#fbfbf7', { flat: 1, r: .7 }), TENTS.map(t => [t[0], 0, t[1]]));
  inst(g, UBOX(), M('#ffffff', { r: .8 }), TENTS.map(t => [t[0], 2.5, t[1], 0, 5.1, .5, 5.1]), TENTS.map((t, i) => RAINBOW[(Math.floor(i / 2) + (i % 2) * 3) % 6]));
  inst(g, BBOX(), M('#ffffff', { r: .8 }), TENTS.map(t => [t[0] - Math.sign(t[0]) * 1.6, 0, t[1], 0, 1, .95, 4.4]), TENTS.map((t, i) => RAINBOW[(Math.floor(i / 2) + (i % 2) * 3 + 2) % 6]));
  const stuff = []; TENTS.forEach(t => { for (let k = 0; k < 4; k++) stuff.push([t[0] - Math.sign(t[0]) * 1.6, 1.1 + R() * .1, t[1] - 1.6 + k * 1.05, R(), .4, .3 + R() * .3, .4]) });
  inst(g, UBOX(), M('#ffffff'), stuff, ['#ff8ab0', '#ffd23f', '#7fd6a0', '#8fb8ff', '#f4f1ea', '#b57bff']);
  // arco de globos en la entrada
  const bal = [], bcol = []; for (let i = 0; i <= 44; i++) { const a = PI * i / 44; for (let k = 0; k < 2; k++) { bal.push([8.6 * Math.cos(a) + (k ? .25 : -.25) * Math.cos(a * 9), .5 + 8.6 * Math.sin(a) + (k ? .3 : -.3) * Math.sin(a * 7), 27 + (k ? .45 : -.45), i, 1, 1, 1]); bcol.push(RAINBOW[Math.min(5, Math.floor(i / 7.5))]) } }
  inst(g, G('globo', () => new T.SphereGeometry(.68, 8, 6)), M('#ffffff', { r: .35 }), bal, bcol);
  inst(g, BBOX(), M('#3a3a44'), [[-8.6, 0, 27, 0, 1.3, .5, 1.3], [8.6, 0, 27, 0, 1.3, .5, 1.3]]);
  // banderas y banderines
  flags(g, [[-16, 27.5, 8.5], [-20, 27.5, 8.5]], flagMat()); flags(g, [[13, 27.5, 8.5], [17, 27.5, 8.5]], transMat());
  const pen = [], pcol = [], wires = [];
  [[-11.6, 11.5, Z + 4.9, -24, 5, 26], [11.6, 11.5, Z + 4.9, 24, 5, 26], [-11.6, 11.5, Z + 4.9, -2.5, 9.3, 27], [11.6, 11.5, Z + 4.9, 2.5, 9.3, 27]].forEach((l, li) => {
    const n = 26; let prev = null;
    for (let i = 0; i <= n; i++) { const t = i / n, p = [l[0] + (l[3] - l[0]) * t, l[1] + (l[4] - l[1]) * t - 3.2 * Math.sin(PI * t), l[2] + (l[5] - l[2]) * t]; if (prev) wires.push([...prev, ...p, .04]); prev = p; if (i && i < n) { pen.push([p[0], p[1] - .32, p[2], li < 2 ? PI / 2 : .3]); pcol.push(RAINBOW[i % 6]) } }
  });
  beams(g, M('#f4f1ea'), wires);
  inst(g, G('banderin', () => new T.ConeGeometry(.3, .6, 3).rotateX(PI).scale(1, 1, .12)), M('#ffffff', { side: 1 }), pen, pcol);
  inst(g, BBOX(), al, [[-24, 0, 26, 0, .12, 5, .12], [24, 0, 26, 0, .12, 5, .12]]);
  greens(g, [[-26, -26, 1], [26, -26, 1], [-17, -26.5, .9], [17, -26.5, .9], [-26.5, -15, .9], [26.5, -15, .9]]);
  lamps(g, [[-20, -12], [20, -12], [-12, 22], [12, 22]]);
  return g;
}

// colisiones de troncos [x,z] → cajas pequeñas
const trunks = (pts, w = 1) => pts.map(p => [p[0], p[1], w, w]);
const run = (THREE, f) => { T = THREE; return f() };

export default {
  id: 'tokio',
  grid: [13, 13],
  sea: 'east',
  backdrop: 'mountains',
  sky: { day: ['#3d8fe6', '#cfe6fb'], dusk: ['#35275e', '#ff8fa3'], night: ['#05060f', '#241a4d'] },
  spawn: [6, 6],
  districts: [
    { id: 'shinjuku', rect: [0, 0, 5, 3], style: { minH: 40, maxH: 130, palette: ['#8fa6c4', '#6f87a6', '#b7c1cf', '#51657f', '#cfc8ba'], roof: 'flat', density: 0.92, neon: true, trees: 0.25, tree: 'plane', ground: '#8a8e98' } },
    { id: 'asakusa', rect: [6, 0, 12, 3], style: { minH: 6, maxH: 14, palette: ['#7a5a44', '#e7dcc6', '#4f4a44', '#b08a62', '#c9b8a0'], roof: 'gable', density: 0.85, neon: false, trees: 0.45, tree: 'cherry', ground: '#a79f92' } },
    { id: 'harajuku', rect: [0, 4, 3, 12], style: { minH: 8, maxH: 24, palette: ['#ffd1dc', '#c8f0e0', '#fff1b8', '#d7d0ff', '#f4f1ea', '#ffb8a0'], roof: 'flat', density: 0.72, neon: true, trees: 0.8, tree: 'plane', ground: '#9aa093' } },
    { id: 'nichome', rect: [4, 4, 8, 8], pride: true, style: { minH: 10, maxH: 28, palette: ['#d6cfc0', '#8a8f98', '#b5a48f', '#6f6a7a', '#e8dfd0', '#a3767a'], roof: 'flat', density: 0.95, neon: true, trees: 0.3, tree: 'cherry', ground: '#7f8490' } },
    { id: 'minato', rect: [4, 9, 8, 12], style: { minH: 22, maxH: 70, palette: ['#e9e4d8', '#c9c2b4', '#a9b4c2', '#8d99a8', '#d8cdbc'], roof: 'flat', density: 0.85, neon: false, trees: 0.45, tree: 'pine', ground: '#9a9ca3' } },
    { id: 'bahia', rect: [9, 4, 12, 12], style: { minH: 12, maxH: 48, palette: ['#f2f5f8', '#bfe0f0', '#9fc4dc', '#dfe6ec', '#7fb0cc'], roof: 'flat', density: 0.75, neon: true, trees: 0.5, tree: 'palm', ground: '#b9bcc2' } },
  ],
  landmarks: [
    { id: 'callejon', block: [6, 6], size: [1, 1],
      solid: [...BLOQUES.map(b => [b[0], b[1], 24.5, 16.5]), [-3.15, 9.3, .6, .6], [3.15, 9.3, .6, .6], [-4.1, 8.9, .4, .4], [26.2, 8.9, .4, .4], [-28.8, 15, 1, 4.2, 2.2], [28.8, 14.3, 1, 2.8, 2.2], [-21, 23.5, 2.3, 2.3], [21, 23.5, 2.3, 2.3], [-21, 13.5, 2.3, 2.3], [21, 13.5, 2.3, 2.3]],
      build(THREE) { return run(THREE, buildCallejon) } },
    { id: 'cruce', block: [2, 11], size: [1, 1],
      solid: [[-20.5, -20.5, 18, 18], [20.5, -20.5, 18, 18], [15.3, -15.3, 7.5, 7.5], [-20.5, 20.5, 18, 18], [21.75, 20.5, 15.5, 18], [11.4, 17, 1.6, 2, 3.2], [10.9, 24.5, .9, .9]],
      build(THREE) { return run(THREE, buildCruce) } },
    { id: 'torre', block: [6, 10], size: [1, 1],
      solid: [[0, 0, 24, 20], [-20, -20, 4.2, 4.2], [20, -20, 4.2, 4.2], [-20, 20, 4.2, 4.2], [20, 20, 4.2, 4.2]],
      build(THREE) { return run(THREE, buildTorre) } },
    { id: 'templo', block: [9, 0], size: [1, 2],
      solid: [[-7, 56, 6.4, 6.6], [7, 56, 6.4, 6.6], [-7.6, 31.25, 4.4, 33.4], [7.6, 31.25, 4.4, 33.4], [-8.2, 2, 7.4, 7.6], [8.2, 2, 7.4, 7.6], [0, -13, 3.6, 3.6, 4], [0, -41, 38, 31], [0, -24.2, 13, 3, 1.2], [-21, -8, 10, 10], ...trunks(TEMPLO_TREES)],
      build(THREE) { return run(THREE, buildTemplo) } },
    { id: 'torii', block: [1, 5], size: [1, 1],
      solid: [[-5.2, 3, 1.7, 1.7], [5.2, 3, 1.7, 1.7], [-2.7, 27.5, 1, 1], [2.7, 27.5, 1, 1], [12.6, -14.5, 1.8, 21], [-12.6, -14.2, 1.8, 20.4], [-12.3, 15, 3.4, 1.9, 1.2], ...trunks(TORII_TREES, 1.1)],
      build(THREE) { return run(THREE, buildTorii) } },
    { id: 'jardin', block: [4, 8], size: [2, 1],
      solid: [[30, -10, 14, 10.5], [-8, 5, 15, 3.1, 2.8], ...trunks(JARDIN_TREES, .8)],
      build(THREE) { return run(THREE, buildJardin) } },
    { id: 'ayuntamiento', block: [1, 1], size: [1, 1],
      solid: [[0, -15, 54, 25], [0, 6, 3.6, 3.6, 4], ...COLS_AYTO.map(p => [p[0], p[1], 1.2, 1.2])],
      build(THREE) { return run(THREE, buildAyto) } },
    { id: 'escenario', block: [1, 8], size: [1, 1],
      solid: [[0, -18.5, 25, 11], [-9, -11.6, 3.4, 2.2, 1.5], ...TENTS.map(t => [t[0], t[1], 5.1, 5.1]), [-8.6, 27, 1.4, 1.4], [8.6, 27, 1.4, 1.4]],
      build(THREE) { return run(THREE, buildEscenario) } },
  ],
};
