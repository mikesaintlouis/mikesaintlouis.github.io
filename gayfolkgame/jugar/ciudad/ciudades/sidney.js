// Sídney — Darlinghurst y Oxford Street, la bahía, la playa y los barrios de casas adosadas. Todo procedural; THREE llega por build(THREE).
let T = null;
const MATS = new Map(), TEX = new Map(), PI = Math.PI;

// ---------- utilidades ----------
// material con caché; e = color emisivo (apagado de día, el motor lo enciende de noche)
function M(color, o = {}) {
  const k = color + JSON.stringify(o);
  if (MATS.has(k)) return MATS.get(k);
  const p = { color, roughness: o.r ?? 0.85, metalness: o.m ?? 0, flatShading: !!o.flat };
  if (o.e) { p.emissive = o.e; p.emissiveIntensity = 0 }
  if (o.op) { p.transparent = true; p.opacity = o.op; p.depthWrite = false }
  if (o.side) p.side = T.DoubleSide;
  const m = new T.MeshStandardMaterial(p); MATS.set(k, m); return m;
}
// textura de canvas (perezosa). draw(ctx, w, h, e): e=true pinta el mapa emisivo
function tile(key, w, h, draw, e = false) {
  const k = key + (e ? ':e' : '');
  if (TEX.has(k)) return TEX.get(k);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  if (e) { x.fillStyle = '#000'; x.fillRect(0, 0, w, h) }
  draw(x, w, h, e);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  TEX.set(k, t); return t;
}
// material con textura; glow → ventanas que se encienden de noche; alpha → recorte (forja)
function FM(key, w, h, draw, o = {}) {
  const k = 'fm:' + key + (o.color || '');
  if (MATS.has(k)) return MATS.get(k);
  const m = new T.MeshStandardMaterial({ map: tile(key, w, h, draw), color: o.color || '#ffffff', roughness: o.r ?? 0.85, metalness: o.m ?? 0, side: o.side ? T.DoubleSide : T.FrontSide });
  if (o.alpha) m.alphaTest = 0.5;
  if (o.glow) { m.emissiveMap = tile(key, w, h, draw, true); m.emissive = new T.Color(o.glow === true ? '#ffcf87' : o.glow); m.emissiveIntensity = 0 }
  MATS.set(k, m); return m;
}
function mesh(g, geo, mat, x = 0, y = 0, z = 0, ry = 0) { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); if (mat.emissiveMap || (mat.emissive && mat.emissive.getHex() && mat.emissiveIntensity === 0)) m.userData.night = true; return m }
function box(g, w, h, d, mat, x = 0, y = 0, z = 0, ry = 0) { return mesh(g, new T.BoxGeometry(w, h, d), mat, x, y + h / 2, z, ry) }
function cyl(g, rt, rb, h, seg, mat, x = 0, y = 0, z = 0, ry = 0) { return mesh(g, new T.CylinderGeometry(rt, rb, h, seg), mat, x, y + h / 2, z, ry) }
// instancias: [x,y,z, ry, sx,sy,sz, rx, rz]
function inst(g, geo, mat, list) {
  if (!list.length) return null;
  const m = new T.InstancedMesh(geo, mat, list.length), o = new T.Object3D();
  list.forEach((p, i) => { o.position.set(p[0], p[1], p[2]); o.rotation.set(p[7] || 0, p[3] || 0, p[8] || 0); o.scale.set(p[4] ?? 1, p[5] ?? 1, p[6] ?? 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix) });
  m.instanceMatrix.needsUpdate = true; if (mat.emissive && mat.emissive.getHex() && mat.emissiveIntensity === 0) m.userData.night = true; g.add(m); return m;
}
// vigas entre dos puntos: [x1,y1,z1, x2,y2,z2, grosor]
function beams(g, mat, segs, round) {
  if (!segs.length) return;
  const geo = round ? new T.CylinderGeometry(.5, .5, 1, 5) : new T.BoxGeometry(1, 1, 1);
  const m = new T.InstancedMesh(geo, mat, segs.length), o = new T.Object3D(), up = new T.Vector3(0, 1, 0), d = new T.Vector3();
  segs.forEach((s, i) => { d.set(s[3] - s[0], s[4] - s[1], s[5] - s[2]); const L = d.length(); o.position.set((s[0] + s[3]) / 2, (s[1] + s[4]) / 2, (s[2] + s[5]) / 2); o.quaternion.setFromUnitVectors(up, d.normalize()); o.scale.set(s[6], L, s[7] || s[6]); o.updateMatrix(); m.setMatrixAt(i, o.matrix) });
  g.add(m);
}
// plano de fachada con la textura repetida cols×rows
function fpl(g, w, h, cols, rows, mat, x, y, z, ry = 0) {
  const geo = new T.PlaneGeometry(w, h), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * cols, uv.getY(i) * rows);
  return mesh(g, geo, mat, x, y + h / 2, z, ry);
}
// caja con fachadas texturizadas (sides = 'fblr')
function fbox(g, w, h, d, base, x, y, z, fm, cf, rows, cs, sides = 'fblr', sm = fm) {
  box(g, w, h, d, base, x, y, z); const e = 0.06;
  if (sides.includes('f')) fpl(g, w, h, cf, rows, fm, x, y, z + d / 2 + e, 0);
  if (sides.includes('b')) fpl(g, w, h, cf, rows, fm, x, y, z - d / 2 - e, PI);
  if (sides.includes('r')) fpl(g, d, h, cs, rows, sm, x + w / 2 + e, y, z, PI / 2);
  if (sides.includes('l')) fpl(g, d, h, cs, rows, sm, x - w / 2 - e, y, z, -PI / 2);
}
// prisma triangular (cumbrera en X) apoyado en y: tejados y frontones
function prism(g, w, h, d, mat, x, y, z, ry = 0) {
  const s = new T.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, h); s.closePath();
  const geo = new T.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); geo.translate(0, 0, -w / 2); geo.rotateY(PI / 2);
  return mesh(g, geo, mat, x, y, z, ry);
}
// suelo del solar (queda a ras de acera)
function slab(g, w, d, color, x = 0, z = 0, y = 0.02) { return box(g, w, .3, d, M(color, { r: .95 }), x, y - .3, z) }
const P3 = pts => pts.map(p => [p[0], 0, p[1], p[3] ?? p[0] * 1.3 + p[1], p[2] || 1, p[2] || 1, p[2] || 1]);

// ---------- vegetación y mobiliario ----------
// eucaliptos de tronco claro y copa abierta [x,z,escala]
function gums(g, pts) {
  const L = P3(pts), bark = M('#e9e2d2', { r: .9 }), f1 = M('#7f9b6e', { flat: true, r: 1 }), f2 = M('#98b083', { flat: true, r: 1 });
  inst(g, new T.CylinderGeometry(.16, .3, 5.2, 5).translate(0, 2.6, 0).rotateZ(.06), bark, L);
  inst(g, new T.CylinderGeometry(.09, .15, 3.2, 4).translate(0, 1.6, 0).rotateZ(.65).translate(-.25, 4.5, 0), bark, L);
  inst(g, new T.CylinderGeometry(.09, .15, 3, 4).translate(0, 1.5, 0).rotateZ(-.55).translate(-.3, 4.9, 0), bark, L);
  inst(g, new T.IcosahedronGeometry(1.8, 0).scale(1.35, .6, 1.15).translate(-2, 7.3, 0), f1, L);
  inst(g, new T.IcosahedronGeometry(1.7, 0).scale(1.3, .6, 1.2).translate(1.4, 7.7, .4), f2, L);
  inst(g, new T.IcosahedronGeometry(1.4, 0).scale(1.2, .65, 1.2).translate(-.4, 8.7, -.6), f1, L);
}
// higueras de Bahía Moreton: tronco con contrafuertes y copa enorme [x,z,escala]
function figs(g, pts) {
  const L = P3(pts), bark = M('#84735f', { flat: true, r: 1 }), f1 = M('#3f7039', { flat: true, r: 1 }), f2 = M('#4f8445', { flat: true, r: 1 });
  inst(g, new T.CylinderGeometry(1, 1.5, 5.5, 7).translate(0, 2.75, 0), bark, L);
  inst(g, new T.ConeGeometry(3.6, 2.6, 7).translate(0, 1.3, 0), bark, L);
  inst(g, new T.CylinderGeometry(.4, .6, 6, 5).translate(0, 3, 0).rotateZ(1).translate(0, 4.6, 0), bark, L);
  inst(g, new T.CylinderGeometry(.4, .6, 6, 5).translate(0, 3, 0).rotateZ(-1).translate(0, 4.6, 0), bark, L);
  inst(g, new T.CylinderGeometry(.4, .6, 5.5, 5).translate(0, 2.75, 0).rotateX(1).translate(0, 4.6, 0), bark, L);
  inst(g, new T.IcosahedronGeometry(5.2, 1).scale(1.35, .62, 1.35).translate(0, 9.6, 0), f1, L);
  inst(g, new T.IcosahedronGeometry(4.2, 1).scale(1.3, .6, 1.2).translate(5.2, 7.8, 1.8), f2, L);
  inst(g, new T.IcosahedronGeometry(4.2, 1).scale(1.3, .6, 1.2).translate(-5.2, 8, -1.4), f2, L);
  inst(g, new T.IcosahedronGeometry(4, 1).scale(1.2, .6, 1.3).translate(.6, 7.6, 5.2), f1, L);
  inst(g, new T.IcosahedronGeometry(3.8, 1).scale(1.2, .6, 1.2).translate(-.8, 7.9, -5.4), f2, L);
}
// pinos de Norfolk de pisos [x,z,escala]
function norfolks(g, pts) {
  const L = P3(pts), gr = M('#2f6249', { flat: true, r: 1 });
  inst(g, new T.CylinderGeometry(.14, .38, 13, 5).translate(0, 6.5, 0), M('#6a5644'), L);
  [[3.3, 3], [2.9, 4.7], [2.4, 6.4], [1.9, 8.1], [1.4, 9.8], [.9, 11.5]].forEach(t => inst(g, new T.ConeGeometry(t[0], 1.5, 7).translate(0, t[1], 0), gr, L));
  inst(g, new T.ConeGeometry(.45, 1.6, 5).translate(0, 13.4, 0), gr, L);
}
// palmeras [x,z,escala]
function palms(g, pts) {
  const L = P3(pts), fr = [];
  inst(g, new T.CylinderGeometry(.2, .32, 8, 6).translate(0, 4, 0), M('#8a745c'), L);
  pts.forEach(p => { const s = p[2] || 1; for (let k = 0; k < 8; k++) fr.push([p[0], 8 * s, p[1], k * PI / 4 + p[0], s, s, s]) });
  inst(g, new T.ConeGeometry(.6, 4.2, 4).scale(1, 1, .22).translate(0, 2.1, 0).rotateZ(-PI / 2 - .45), M('#4f8f4a', { flat: true, side: 1 }), fr);
  inst(g, new T.SphereGeometry(.5, 6, 4).translate(0, 7.9, 0), M('#6b5a3c'), L);
}
// farolas con globo que se enciende de noche [x,z]
function lamps(g, pts, h = 4.6) {
  const L = pts.map(p => [p[0], 0, p[1]]), bk = M('#23272e', { r: .5, m: .5 });
  inst(g, new T.CylinderGeometry(.08, .15, h, 6).translate(0, h / 2, 0), bk, L);
  inst(g, new T.CylinderGeometry(.26, .2, .4, 6).translate(0, .2, 0), bk, L);
  inst(g, new T.SphereGeometry(.38, 8, 6).translate(0, h + .3, 0), M('#fff3c4', { e: '#ffd27a', r: .4 }), L);
}
// bancos [x,z,ry]
function benches(g, pts) {
  const L = pts.map(p => [p[0], 0, p[1], p[2] || 0]), wd = M('#9a6a44');
  inst(g, new T.BoxGeometry(2.2, .12, .6).translate(0, .5, 0), wd, L);
  inst(g, new T.BoxGeometry(2.2, .55, .1).translate(0, .95, -.3), wd, L);
  inst(g, new T.BoxGeometry(2, .5, .08).translate(0, .25, 0), M('#2a2d33'), L);
}
const RAINBOW = ['#e40303', '#ff8c00', '#ffed00', '#008026', '#004dff', '#750787'];
const FLAGS = { arcoiris: RAINBOW, trans: ['#5bcefa', '#f5a9b8', '#ffffff', '#f5a9b8', '#5bcefa'], bi: ['#d60270', '#d60270', '#9b4f96', '#0038a8', '#0038a8'], lesbica: ['#d52d00', '#ff9a56', '#ffffff', '#d362a4', '#a30262'], pan: ['#ff218c', '#ffd800', '#21b1ff'], socorro: ['#e02020', '#ffd21f'] };
function flagMat(n) { const c = FLAGS[n]; return FM('bandera-' + n, 8, c.length * 8, (x, w) => c.forEach((k, i) => { x.fillStyle = k; x.fillRect(0, i * 8, w, 8) }), { side: 1, r: .7 }) }
// mástiles con bandera [x,z,nombre,ry,alto,y]
function flags(g, pts) {
  inst(g, new T.CylinderGeometry(.07, .1, 1, 6).translate(0, .5, 0), M('#e8e8ea', { r: .4, m: .5 }), pts.map(p => [p[0], p[5] || 0, p[1], 0, 1, p[4] || 8, 1]));
  inst(g, new T.SphereGeometry(.16, 6, 5), M('#e3b54a', { r: .3, m: .7 }), pts.map(p => [p[0], (p[5] || 0) + (p[4] || 8), p[1]]));
  pts.forEach(p => { const h = p[4] || 8, w = Math.min(2.6, h * .34); const f = mesh(g, new T.PlaneGeometry(w, w * .62).translate(w / 2 + .08, 0, 0), flagMat(p[2]), p[0], (p[5] || 0) + h - w * .36, p[1], p[3] || 0); f.rotation.x = .04 });
}
// ventanas genéricas en retícula (torres y bloques modernos)
function gridDraw(wall, glass, cols = 2, rows = 2) {
  return (x, w, h, e) => {
    if (!e) { x.fillStyle = wall; x.fillRect(0, 0, w, h) }
    const cw = w / cols, ch = h / rows;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { x.fillStyle = e ? ((i * 7 + j * 3) % 5 < 3 ? '#fff' : '#333') : glass; x.fillRect(i * cw + cw * .12, j * ch + ch * .16, cw * .76, ch * .68) }
  };
}
// encaje de hierro fundido (barandillas y cenefas de las casas adosadas)
function laceMat(color = '#ffffff') {
  return FM('forja', 64, 32, (x, w, h) => {
    x.clearRect(0, 0, w, h); x.strokeStyle = '#fff'; x.fillStyle = '#fff'; x.lineWidth = 2.4;
    x.fillRect(0, 0, w, 3); x.fillRect(0, h - 3, w, 3);
    for (let i = 0; i < 4; i++) { const c = i * 16 + 8; x.fillRect(c - 8, 0, 2, h); x.beginPath(); x.arc(c, 16, 6, 0, PI * 2); x.stroke(); x.beginPath(); x.moveTo(c - 7, 3); x.lineTo(c + 7, h - 3); x.moveTo(c + 7, 3); x.lineTo(c - 7, h - 3); x.stroke(); x.beginPath(); x.arc(c, 16, 2, 0, PI * 2); x.fill() }
  }, { alpha: 1, side: 1, color, r: .6 });
}

// ---------- casas adosadas victorianas ----------
function terraceDraw(x, w, h, e) {
  if (!e) {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#e4e0d6'; x.fillRect(0, 60, w, 5); x.fillRect(0, 0, w, 5);
    x.fillStyle = '#f7f4ec'; [[8, 72, 20, 52], [36, 76, 22, 38], [7, 12, 22, 46], [35, 12, 22, 46]].forEach(r => x.fillRect(r[0] - 2, r[1] - 3, r[2] + 4, r[3] + 5));
    x.fillStyle = '#39524f'; x.fillRect(8, 84, 20, 40); x.fillStyle = '#d9b44a'; x.fillRect(24, 104, 2, 3);
  }
  x.fillStyle = e ? '#fff' : '#2f3e4a';
  x.fillRect(10, 73, 16, 8); x.fillRect(38, 78, 8, 34); x.fillRect(48, 78, 8, 34);
  x.fillRect(9, 14, 8, 42); x.fillRect(19, 14, 8, 42); x.fillRect(37, 14, 8, 42); x.fillRect(47, 14, 8, 42);
}
// hilera de casas: cada una 7.5 m de ancho, fachada hacia +Z en z
function terraces(g, xs, z, cols) {
  const W = 7, lace = laceMat('#ffffff'), cream = M('#efe6d2'), roofM = M('#7f8b96', { r: .6, m: .3 }), fin = [], floor = [], rail = [], val = [], roofs = [], par = [], urn = [], chim = [], pot = [], post = [];
  xs.forEach((x, i) => {
    const col = cols[i % cols.length], zf = z + 4;
    box(g, W, 8.6, 8, M(col), x, 0, z);
    fpl(g, W, 8.6, 1, 1, FM('adosada', 64, 128, terraceDraw, { glow: true, color: col }), x, 0, zf + .05);
    fin.push([x - W / 2, 0, z + 1.2], [x + W / 2, 0, z + 1.2]);
    floor.push([x, 4.1, zf + 1.1]); rail.push([x, 4.75, zf + 2.1], [x, .55, zf + 2.1]); val.push([x, 7.45, zf + 2.1], [x, 3.75, zf + 2.1]);
    roofs.push([x, 8.05, zf + 1.15]); par.push([x, 8.6, zf - .3]); urn.push([x - W / 2, 9.9, zf + .9], [x + W / 2, 9.9, zf + .9]);
    chim.push([x - W / 2 + .1, 9.4, z - 1.5]); pot.push([x - W / 2 + .1, 11, z - 1.9], [x - W / 2 + .1, 11, z - 1.1]);
    post.push([x - 1.2, 0, zf + 2.1], [x + 1.2, 0, zf + 2.1]);
    prism(g, W, 2.2, 8, M('#6f7a84', { r: .6, m: .3 }), x, 8.6, z - .3);
  });
  inst(g, new T.BoxGeometry(.5, 9.6, 10.6).translate(0, 4.8, 0), cream, fin);
  inst(g, new T.BoxGeometry(W - .5, .2, 2.2), M('#d8d2c4'), floor);
  inst(g, new T.PlaneGeometry(W - .5, 1.05).translate(0, 0, 0), lace, rail);
  const vg = new T.PlaneGeometry(W - .5, .7), uv = vg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 2);
  inst(g, vg, lace, val);
  inst(g, new T.BoxGeometry(W - .5, .14, 2.5).rotateX(.2), roofM, roofs);
  inst(g, new T.BoxGeometry(W - .5, .9, .5).translate(0, .45, 0), cream, par);
  inst(g, new T.CylinderGeometry(1.5, 1.5, .5, 10, 1, false, 0, PI).rotateX(PI / 2).rotateZ(PI / 2).translate(0, .9, 0), cream, par);
  inst(g, new T.SphereGeometry(.32, 6, 5), cream, urn);
  inst(g, new T.BoxGeometry(1, 1.8, 1.6).translate(0, .9, 0), M('#b5694f'), chim);
  inst(g, new T.CylinderGeometry(.16, .2, .6, 6), M('#c98463'), pot);
  inst(g, new T.CylinderGeometry(.06, .06, 7.8, 5).translate(0, 3.9, 0), M('#f4f4f0'), post);
}

// ================= LANDMARKS =================

// --- Taylor Square: paso arcoíris curvo, fuente, juzgado de arenisca y casas adosadas ---
function buildTaylor() {
  const g = new T.Group();
  slab(g, 60, 60, '#cdbfa8');
  // pavimento en damero alrededor de la fuente
  mesh(g, new T.CircleGeometry(13.5, 40).rotateX(-PI / 2), M('#e0d6c4'), 0, .04, 0);
  mesh(g, new T.RingGeometry(13.5, 14.3, 48).rotateX(-PI / 2), M('#9c8f7c'), 0, .045, 0);
  // paso arcoíris curvo en el lado sur (el jugador aparece sobre él)
  RAINBOW.forEach((c, i) => mesh(g, new T.RingGeometry(16 + i * 1.6, 17.6 + i * 1.6, 48, 1, PI + .12, PI - .24).rotateX(-PI / 2), M(c, { r: .7 }), 0, .05, 0));
  mesh(g, new T.RingGeometry(15.7, 16, 48, 1, PI + .12, PI - .24).rotateX(-PI / 2), M('#ffffff'), 0, .055, 0);
  mesh(g, new T.RingGeometry(25.6, 25.9, 48, 1, PI + .12, PI - .24).rotateX(-PI / 2), M('#ffffff'), 0, .055, 0);
  // fuente
  const st = M('#d9cfbb', { r: .8 }), wt = M('#6cc3e0', { r: .15, m: .1 });
  cyl(g, 5.4, 5.7, .8, 20, st); cyl(g, 4.9, 4.9, .1, 20, wt, 0, .72, 0);
  cyl(g, .55, .8, 2.3, 8, st, 0, .7, 0); cyl(g, 2.3, .6, .55, 12, st, 0, 3, 0); cyl(g, 2.1, 2.1, .06, 12, wt, 0, 3.5, 0);
  cyl(g, .35, .5, 1.5, 8, st, 0, 3.5, 0); cyl(g, 1.2, .4, .4, 10, st, 0, 5, 0); cyl(g, .12, .2, 1.3, 6, M('#ffffff', { op: .75 }), 0, 5.3, 0);
  const jets = []; for (let k = 0; k < 10; k++) { const a = k * PI / 5; jets.push([Math.cos(a) * 2.6, .7, Math.sin(a) * 2.6, -a, 1, 1, 1, 0, 0]) }
  inst(g, new T.ConeGeometry(.22, 2.6, 5).translate(0, 1.3, 0).rotateZ(.5), M('#ffffff', { op: .7 }), jets.map(j => [j[0], j[1], j[2], j[3]]));
  inst(g, new T.SphereGeometry(.3, 6, 5), M('#ffffff', { op: .7 }), jets.map(j => [j[0] * 1.5, .9, j[2] * 1.5]));
  // juzgado neogriego de arenisca en el centro del frente norte
  const ss = M('#dcc08e'), ssd = M('#c4a672'), zc = -25;
  box(g, 17, 9, 8, ss, 0, 0, zc); box(g, 17.5, .8, 8.6, ssd, 0, 9, zc);
  [0, 1, 2].forEach(i => box(g, 16.6 - i * .6, .3, 5.6 - i * .6, ssd, 0, i * .3, zc + 5.2 - i * .3));
  const cols = [], caps = []; for (let i = 0; i < 6; i++) { const x = -6.5 + i * 2.6; cols.push([x, .9, zc + 6.6]); caps.push([x, 7.5, zc + 6.6]) }
  inst(g, new T.CylinderGeometry(.5, .62, 6.6, 10).translate(0, 3.3, 0), ss, cols);
  inst(g, new T.BoxGeometry(1.5, .35, 1.5), ssd, caps);
  box(g, 15.6, 1.3, 3.6, ss, 0, 7.7, zc + 5.6); box(g, 16.2, .25, 4.2, ssd, 0, 9, zc + 5.6);
  prism(g, 4.2, 2.6, 16.2, ss, 0, 9.25, zc + 5.6, PI / 2);
  inst(g, new T.BoxGeometry(1.5, 4.2, .2), M('#3a3f45', { e: '#ffcf87' }), [[-5, 3.6, zc + 4.05], [5, 3.6, zc + 4.05]]);
  box(g, 2.4, 5, .2, M('#5a3b2a'), 0, .9, zc + 4.05);
  // casas adosadas a ambos lados
  terraces(g, [-26, -19, -12], zc, ['#f1c9b4', '#bcd9cf', '#f3e3a4']);
  terraces(g, [12, 19, 26], zc, ['#c9b6e0', '#f4d0d8', '#a9cfe6']);
  // banderas, farolas, bancos, eucaliptos
  flags(g, [[-27, 4, 'arcoiris', 0], [-27, 13, 'trans', 0], [27, 4, 'arcoiris', PI], [27, 13, 'lesbica', PI], [-20, -17.5, 'bi', 0, 7], [20, -17.5, 'pan', PI, 7]]);
  lamps(g, [[-22, -8], [22, -8], [-27.5, 22], [27.5, 22], [-12, 12.5], [12, 12.5]]);
  benches(g, [[-10, -10.5, .75], [10, -10.5, -.75], [-13.4, 3, PI / 2], [13.4, 3, -PI / 2]]);
  gums(g, [[-24, -11, 1.05], [24, -12, 1.1], [-25, 25, .95], [25, 25, 1]]);
  // jardineras con flores
  const pl = [[-17, -2], [17, -2], [-15.5, 9], [15.5, 9]];
  inst(g, new T.CylinderGeometry(1.1, .9, .8, 8).translate(0, .4, 0), M('#b9ad98'), pl.map(p => [p[0], 0, p[1]]));
  RAINBOW.forEach((c, i) => inst(g, new T.IcosahedronGeometry(.36, 0), M(c, { flat: true }), pl.map((p, k) => [p[0] + Math.cos(i + k) * .6, 1, p[1] + Math.sin(i + k) * .6])));
  return g;
}

// --- Teatro de las velas blancas ---
// añade una concha (dos gajos + vidriera) a los arrays de posiciones
function shell(ps, gs, ms, ox, oy, oz, sc, dir, rot, W, H, a, b, yF) {
  const NT = 8, NS = 5, kR = .2, kS = .16, cr = Math.cos(rot), sr = Math.sin(rot);
  const tr = p => { const x = p[0] * sc, z = p[2] * sc * dir; return [ox + x * cr + z * sr, oy + p[1] * sc, oz - x * sr + z * cr] };
  const F = [0, yF, b], A = [0, H, -a], c = Math.hypot(H - yF, a + b), uR = [0, (a + b) / c, (H - yF) / c];
  const R = t => { const k = kR * c * 4 * t * (1 - t) * (.6 + .4 * t); return [0, F[1] + (A[1] - F[1]) * t + uR[1] * k, F[2] + (A[2] - F[2]) * t + uR[2] * k] };
  const tri = (arr, p, q, r) => [p, q, r].forEach(v => { const w = tr(v); arr.push(w[0], w[1], w[2]) });
  [-1, 1].forEach(sd => {
    const P = [sd * W, 0, 0], Q = (s, t) => {
      const r = R(t), e = [r[0] - P[0], r[1] - P[1], r[2] - P[2]], L = Math.hypot(e[0], e[1], e[2]); e[0] /= L; e[1] /= L; e[2] /= L;
      let n = [sd, .3, 0]; const d = n[0] * e[0] + n[1] * e[1] + n[2] * e[2]; n = [n[0] - d * e[0], n[1] - d * e[1], n[2] - d * e[2]]; const nl = Math.hypot(n[0], n[1], n[2]), k = kS * L * 4 * s * (1 - s);
      return [P[0] + (r[0] - P[0]) * s + n[0] / nl * k, P[1] + (r[1] - P[1]) * s + n[1] / nl * k, P[2] + (r[2] - P[2]) * s + n[2] / nl * k];
    };
    for (let i = 0; i < NT; i++) for (let j = 0; j < NS; j++) {
      const p00 = Q(j / NS, i / NT), p10 = Q((j + 1) / NS, i / NT), p01 = Q(j / NS, (i + 1) / NT), p11 = Q((j + 1) / NS, (i + 1) / NT);
      if (j > 0) tri(ps, p00, p10, p01); tri(ps, p10, p11, p01);
    }
    // vidriera de la boca, algo retranqueada
    const G = [0, 0, a * .08], gq = s => { const q = Q(s, 1); return [q[0] * .95, q[1] * .97, q[2] * .95 + a * .06] };
    for (let j = 0; j < NS; j++) { tri(gs, G, gq(j / NS), gq((j + 1) / NS)); const m0 = tr([G[0], G[1], G[2] - .15]), q = gq((j + 1) / NS), m1 = tr([q[0], q[1], q[2] - .15]); if (sd > 0 || j < NS - 1) ms.push([m0[0], m0[1], m0[2], m1[0], m1[1], m1[2], .22 * sc]) }
    // cierre trasero bajo el arranque
    for (let j = 0; j < NS; j++) { const q0 = Q(j / NS, 0), q1 = Q((j + 1) / NS, 0); tri(ps, q0, q1, [q1[0], 0, q1[2]]); tri(ps, q0, [q1[0], 0, q1[2]], [q0[0], 0, q0[2]]) }
  });
}
function buildOpera() {
  const g = new T.Group(), gr = M('#c9a68c'), grd = M('#b08a72');
  slab(g, 60, 134, '#cdbba6');
  // podio de granito rosado y gran escalinata al sur
  box(g, 50, 5, 104, gr, 0, 0, -8); box(g, 50.6, .5, 104.6, grd, 0, 4.6, -8);
  inst(g, new T.BoxGeometry(.3, 1.3, 96), M('#3d4750', { e: '#ffc97a' }), [[25.1, 2.4, -10], [-25.1, 2.4, -10]]);
  box(g, 40, 1.3, .3, M('#3d4750', { e: '#ffc97a' }), 0, 1.8, -60.1);
  const steps = []; for (let i = 0; i < 10; i++) steps.push([0, (10 - i) * .25, 44.6 + i * 1.2, 0, 46, (10 - i) * .5, 1.2]);
  inst(g, new T.BoxGeometry(1, 1, 1), gr, steps);
  inst(g, new T.BoxGeometry(2, 5, 13), grd, [[-24, 2.5, 50.5], [24, 2.5, 50.5]]);
  // conchas: dos salas, cada una con tres velas hacia la bahía y una hacia la ciudad
  const ps = [], gs = [], ms = [];
  [[-12.2, 1, .05], [12.4, .86, -.05]].forEach(h => {
    const S = (oz, dir, W, H, a, b, yF) => shell(ps, gs, ms, h[0], 5, oz * (h[1] * .5 + .5) - 2, h[1], dir, h[2] * dir, W, H, a, b, yF);
    S(-34, 1, 9, 21, 17, 12, 3); S(-11, 1, 11, 31, 20, 15, 4); S(10, 1, 9.5, 23, 15, 10, 3); S(25, -1, 8.2, 17, 13, 9, 3);
  });
  // conchas pequeñas del restaurante, junto a la escalinata
  shell(ps, gs, ms, -17, 5, 37, .42, -1, -.25, 9, 20, 15, 10, 3); shell(ps, gs, ms, -17, 5, 31, .34, 1, .25, 9, 20, 15, 10, 3);
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(ps, 3)); sg.computeVertexNormals();
  mesh(g, sg, M('#f6f2e6', { r: .55, side: 1 }));
  const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(gs, 3)); gg.computeVertexNormals();
  mesh(g, gg, M('#8493a1', { r: .2, m: .1, side: 1, e: '#ffb85c' }));
  beams(g, M('#e4dccb', { r: .6 }), ms);
  // paseo: barandilla, farolas, bancos y gaviotas
  const posts = [], rails = M('#e9e6df', { r: .4, m: .4 });
  for (let z = -66; z <= 40; z += 4) posts.push([-29.4, 0, z], [29.4, 0, z]);
  for (let x = -29.4; x <= 29.5; x += 4.2) posts.push([x, 0, -66.4]);
  inst(g, new T.CylinderGeometry(.07, .07, 1.1, 5).translate(0, .55, 0), rails, posts);
  inst(g, new T.BoxGeometry(.1, .1, 106), rails, [[-29.4, 1.1, -13], [29.4, 1.1, -13], [-29.4, .6, -13], [29.4, .6, -13]]);
  inst(g, new T.BoxGeometry(58.8, .1, .1), rails, [[0, 1.1, -66.4], [0, .6, -66.4]]);
  lamps(g, [[-27.5, -60], [-27.5, -40], [-27.5, -20], [-27.5, 0], [-27.5, 20], [-27.5, 40], [27.5, -60], [27.5, -40], [27.5, -20], [27.5, 0], [27.5, 20], [27.5, 40], [-20, 62], [20, 62]], 4);
  benches(g, [[-27.6, -50, PI / 2], [-27.6, -10, PI / 2], [27.6, -30, -PI / 2], [27.6, 10, -PI / 2]]);
  const gulls = [[-8, 0, 60, .5], [-6.6, 0, 61, 2], [9, 0, 59, 1], [26.5, 0, -64, 3], [-3, 5, 43, 0], [15, 5, -58, 2]];
  inst(g, new T.SphereGeometry(.22, 6, 5).scale(1, .8, 1.7).translate(0, .32, 0), M('#fbfbf7'), gulls);
  inst(g, new T.SphereGeometry(.12, 5, 4).translate(0, .52, .3), M('#fbfbf7'), gulls);
  inst(g, new T.BoxGeometry(.3, .1, .36).translate(0, .4, -.1), M('#aab2ba'), gulls);
  flags(g, [[-22, 60, 'arcoiris', 0, 9], [22, 60, 'arcoiris', PI, 9]]);
  return g;
}

// --- Gran puente de arco de acero ---
function buildBridge() {
  const g = new T.Group(), stone = M('#bfb39c', { flat: true }), stD = M('#a39781'), steel = M('#69747e', { r: .55, m: .5 });
  slab(g, 134, 60, '#79ad62'); slab(g, 134, 13, '#cbbfaa', 0, 23.5, .03);
  // cala bajo el vano central
  box(g, 82, .4, 46.5, M('#b3a792'), 0, -.33, -6.75); box(g, 80, .1, 45, M('#3f8fc6', { r: .15, m: .15 }), 0, .02, -7.5);
  const zc = -4, dy = 14;
  // estribos y pilonos de granito
  [-1, 1].forEach(s => {
    box(g, 7, 12.6, 30, stone, s * 46, 0, zc);
    [-11, 11].forEach(dz => {
      mesh(g, new T.CylinderGeometry(4.3, 5.4, 30, 4).rotateY(PI / 4), stone, s * 46, 15, zc + dz);
      box(g, 7.4, .9, 7.4, stD, s * 46, 30, zc + dz); box(g, 5.2, 1.8, 5.2, stone, s * 46, 30.9, zc + dz); box(g, 5.8, .5, 5.8, stD, s * 46, 32.7, zc + dz);
      box(g, 1.6, 4.5, 7.9, M('#4a4f58'), s * 46, 20, zc + dz); box(g, 6.9, 4.5, 1.6, M('#4a4f58'), s * 46, 20, zc + dz);
    });
    [56.5, 65].forEach(x => { box(g, 2.2, 12.6, 11, stone, s * x, 0, zc); box(g, 2.8, .6, 11.6, stD, s * x, 12, zc) });
  });
  // tablero
  box(g, 134, 1.4, 12.6, M('#555d66'), 0, 12.6, zc); box(g, 134, .12, 9, M('#34383f'), 0, 14, zc);
  inst(g, new T.BoxGeometry(134, .9, .25), steel, [[0, 14.5, zc - 6.2], [0, 14.5, zc + 6.2]]);
  const dl = []; for (let x = -60; x <= 60; x += 8) dl.push([x, 14.1, zc], [x + 4, 14.1, zc]);
  inst(g, new T.BoxGeometry(2.2, .05, .2), M('#f2f2ee'), dl.filter((d, i) => i % 2 === 0));
  // arco en celosía
  const S = 42, N = 14, yl = x => 4 + 26 * (1 - (x / S) ** 2), yu = x => 19.5 + 16.5 * (1 - (x / S) ** 2), big = [], thin = [], hang = [];
  [zc - 6.6, zc + 6.6].forEach(z => {
    for (let i = 0; i < N; i++) {
      const x0 = -S + i * (2 * S / N), x1 = x0 + 2 * S / N;
      big.push([x0, yl(x0), z, x1, yl(x1), z, 1.1, .9], [x0, yu(x0), z, x1, yu(x1), z, .9, .9]);
      thin.push([x0, yl(x0), z, x0, yu(x0), z, .45]);
      thin.push(x0 < 0 ? [x0, yu(x0), z, x1, yl(x1), z, .4] : [x0, yl(x0), z, x1, yu(x1), z, .4]);
      if (yl(x0) > dy + 1.5) hang.push([x0, dy, z, x0, yl(x0), z, .22]);
    }
    thin.push([S, yl(S), z, S, yu(S), z, .45]);
  });
  for (let i = 0; i <= N; i++) { const x = -S + i * (2 * S / N); thin.push([x, yu(x), zc - 6.6, x, yu(x), zc + 6.6, .35]); if (yl(x) > dy + 5) thin.push([x, yl(x), zc - 6.6, x, yl(x), zc + 6.6, .35]); if (i < N) { const x1 = x + 2 * S / N; thin.push(i % 2 ? [x, yu(x), zc - 6.6, x1, yu(x1), zc + 6.6, .25] : [x, yu(x), zc + 6.6, x1, yu(x1), zc - 6.6, .25]) } }
  beams(g, steel, big); beams(g, steel, thin); beams(g, steel, hang);
  // banderas en la clave, farolas del tablero
  flags(g, [[-1.6, zc, 'arcoiris', 0, 6, 36.4], [1.6, zc, 'trans', 0, 6, 36.4]]);
  const lp = []; for (let x = -62; x <= 62; x += 15.5) lp.push([x, 14.9, zc - 6.2], [x, 14.9, zc + 6.2]);
  inst(g, new T.CylinderGeometry(.06, .08, 2.4, 5).translate(0, 1.2, 0), steel, lp);
  inst(g, new T.SphereGeometry(.3, 6, 5).translate(0, 2.5, 0), M('#fff3c4', { e: '#ffd27a', r: .4 }), lp);
  // tren plateado cruzando
  fbox(g, 22, 2.6, 2.4, M('#c9ced4', { m: .4, r: .4 }), 20, 14.1, zc - 3, FM('tren', 128, 32, (x, w, h, e) => { if (!e) { x.fillStyle = '#c9ced4'; x.fillRect(0, 0, w, h); x.fillStyle = '#e8a23a'; x.fillRect(0, 22, w, 4) } x.fillStyle = e ? '#fff' : '#27343d'; for (let i = 0; i < 8; i++) x.fillRect(4 + i * 16, 6, 11, 11) }, { glow: true, r: .4 }), 3, 1, 1, 'fb');
  // ferri verde y crema, velero
  const f = new T.Group(); f.position.set(-14, 0, -20); g.add(f);
  box(f, 15, 1.5, 4.6, M('#2f6e52'), 0, .1, 0); mesh(f, new T.CylinderGeometry(2.3, 2.3, 1.5, 3).rotateY(-PI / 2).scale(1.6, 1, 1), M('#2f6e52'), 9.2, .85, 0); mesh(f, new T.CylinderGeometry(2.3, 2.3, 1.5, 3).rotateY(PI / 2).scale(1.6, 1, 1), M('#2f6e52'), -9.2, .85, 0);
  box(f, 18, .15, 4.8, M('#e9d79a'), 0, 1.6, 0);
  fbox(f, 13, 1.7, 3.8, M('#f3ead2'), 0, 1.75, 0, FM('ferri', 32, 32, gridDraw('#f3ead2', '#2c3e4d', 2, 1), { glow: true }), 7, 1, 2);
  box(f, 13.6, .15, 4.4, M('#2f6e52'), 0, 3.45, 0); fbox(f, 8, 1.5, 3, M('#f3ead2'), 0, 3.6, 0, FM('ferri', 32, 32, gridDraw('#f3ead2', '#2c3e4d', 2, 1), { glow: true }), 4, 1, 2);
  box(f, 8.6, .15, 3.6, M('#2f6e52'), 0, 5.1, 0); cyl(f, .7, .8, 2, 8, M('#e3b23c'), 0, 5.2, 0); cyl(f, .72, .72, .4, 8, M('#22262b'), 0, 7, 0);
  const b = new T.Group(); b.position.set(19, 0, 9); b.rotation.y = .4; g.add(b);
  mesh(b, new T.SphereGeometry(1, 8, 5).scale(3.2, .7, 1), M('#fbfbf7'), 0, .35, 0); cyl(b, .07, .07, 7.5, 5, M('#d9d9d9'), .4, .5, 0);
  const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(-3.4, 0); sh.lineTo(0, 6.4); sh.closePath(); mesh(b, new T.ShapeGeometry(sh), M('#ffffff', { side: 1 }), .3, 1.3, 0);
  const s2 = new T.Shape(); s2.moveTo(0, 0); s2.lineTo(2.6, 0); s2.lineTo(0, 5.2); s2.closePath(); mesh(b, new T.ShapeGeometry(s2), M('#ff6f91', { side: 1 }), .55, 1.3, 0);
  // muelle, farolas, árboles
  const bol = []; for (let x = -38; x <= 38; x += 4.75) bol.push([x, 0, 16.4]);
  inst(g, new T.CylinderGeometry(.22, .26, .8, 6).translate(0, .4, 0), M('#2a2d33'), bol);
  lamps(g, [[-30, 19], [-10, 19], [10, 19], [30, 19], [-58, 19], [58, 19]]);
  benches(g, [[-20, 20.5, PI], [0, 20.5, PI], [20, 20.5, PI]]);
  gums(g, [[-60, -22, 1.1], [-54, 10, 1], [60, -20, 1.05], [55, 9, 1.1], [-62, 25, .9], [62, 25, .9]]);
  figs(g, [[-58, -8, .7], [59, -6, .7]]);
  return g;
}

// --- Torre de la corona dorada ---
function buildTower() {
  const g = new T.Group(), gold = M('#e8b63e', { r: .4, m: .25 }), goldD = M('#c99a2c', { r: .45, m: .25 }), wh = M('#f2efe6', { r: .5 });
  slab(g, 60, 60, '#b9b4ab');
  // centro comercial de base
  const gl = FM('podio', 64, 64, gridDraw('#7d8e9c', '#2f4254', 2, 2), { glow: true, r: .3, m: .3 });
  fbox(g, 38, 9, 38, M('#7d8e9c'), 0, 0, 0, gl, 10, 2, 10); box(g, 39.4, .8, 39.4, M('#e6e1d6'), 0, 9, 0);
  fbox(g, 26, 4, 26, M('#7d8e9c'), 0, 9.8, 0, gl, 7, 1, 7); box(g, 27, .6, 27, M('#e6e1d6'), 0, 13.8, 0);
  inst(g, new T.BoxGeometry(8, .25, 2.4), M('#d85a4a'), [[-11, 3.4, 20], [0, 3.4, 20], [11, 3.4, 20], [-11, 3.4, -20], [0, 3.4, -20], [11, 3.4, -20]]);
  inst(g, new T.BoxGeometry(2.4, .25, 8), M('#e3a93c'), [[20, 3.4, -11], [20, 3.4, 0], [20, 3.4, 11], [-20, 3.4, -11], [-20, 3.4, 0], [-20, 3.4, 11]]);
  // fuste y tirantes en hiperboloide
  cyl(g, 2.3, 2.6, 68, 12, wh, 0, 14.4, 0);
  for (let y = 24; y < 80; y += 9) cyl(g, 2.75, 2.75, .5, 12, M('#c9c6bd'), 0, y, 0);
  const cab = [], NC = 28; for (let i = 0; i < NC; i++) [-1, 1].forEach(s => { const a0 = i / NC * PI * 2, a1 = a0 + s * 1.15; cab.push([Math.cos(a0) * 12.5, 14.4, Math.sin(a0) * 12.5, Math.cos(a1) * 5.5, 82.5, Math.sin(a1) * 5.5, .16]) });
  beams(g, M('#eeeeea', { r: .4, m: .4 }), cab, true);
  cyl(g, 12.9, 12.9, .5, 28, M('#d8d4ca'), 0, 14.2, 0);
  // corona dorada
  cyl(g, 9.6, 3.2, 5.5, 20, gold, 0, 82, 0);
  cyl(g, 10, 9.6, 2.2, 20, goldD, 0, 87.5, 0);
  const band = FM('corona', 32, 32, (x, w, h, e) => { if (!e) { x.fillStyle = '#dfae3c'; x.fillRect(0, 0, w, h) } x.fillStyle = e ? '#fff' : '#2b3442'; x.fillRect(2, 6, w - 4, h - 12) }, { glow: '#ffe2a0', r: .35, m: .2 });
  const bg = new T.CylinderGeometry(10.1, 10.1, 2.1, 20, 1, true), buv = bg.attributes.uv; for (let i = 0; i < buv.count; i++) buv.setX(i, buv.getX(i) * 40);
  mesh(g, bg, band, 0, 90.75, 0); cyl(g, 10.4, 10.4, .5, 20, gold, 0, 91.8, 0);
  mesh(g, bg, band, 0, 93.35, 0); cyl(g, 10, 10, 2.1, 20, goldD, 0, 92.3, 0); cyl(g, 10, 10, 2.1, 20, goldD, 0, 89.7, 0);
  cyl(g, 7.4, 10.3, 2.6, 20, gold, 0, 94.4, 0);
  cyl(g, 5.6, 5.6, 4.4, 16, wh, 0, 97, 0); cyl(g, 5.9, 5.9, .4, 16, gold, 0, 101.4, 0); cyl(g, 3, 5.6, 2, 16, wh, 0, 101.8, 0);
  // aguja
  cyl(g, .7, 1.1, 12, 8, wh, 0, 103.8, 0); cyl(g, .25, .5, 12, 6, M('#d9d9d9', { m: .5, r: .4 }), 0, 115.8, 0);
  mesh(g, new T.SphereGeometry(.5, 8, 6), M('#ff4a3a', { e: '#ff2a1a' }), 0, 128, 0);
  const ring = []; for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2; ring.push([Math.cos(a) * 10.5, 92.05, Math.sin(a) * 10.5]) }
  inst(g, new T.SphereGeometry(.22, 5, 4), M('#fff1c0', { e: '#ffd98a' }), ring);
  // plaza
  gums(g, [[-25, 25, 1], [25, 25, 1.05], [-25, -25, 1], [25, -25, .95]]);
  lamps(g, [[-12, 26], [12, 26], [-12, -26], [12, -26], [26, 0], [-26, 0]]);
  benches(g, [[-18, 26.5, PI], [18, 26.5, PI], [0, 26.5, PI]]);
  return g;
}

// --- Playa con caseta de socorristas y piscina de roca ---
function buildBeach() {
  const g = new T.Group(), wh = M('#f7f5ee');
  slab(g, 134, 60, '#ecd9a6');
  // orilla y espuma
  box(g, 134, .08, 13, M('#44bcd0', { r: .15, op: .85 }), 0, .02, -23.5);
  const foam = []; for (let i = 0; i < 16; i++) foam.push([-62 + i * 8.2, .12, -17.4 + Math.sin(i * 1.7) * .5, 0, 1, 1, 1], [-59.5 + i * 8.1, .12, -21.6 + Math.cos(i * 1.3) * .6, 0, .8, 1, .8], [-62.5 + i * 8.3, .12, -26 + Math.sin(i * 2.1) * .6, 0, .9, 1, .7]);
  inst(g, new T.BoxGeometry(7.6, .06, .55), M('#ffffff', { r: .5 }), foam);
  // paseo y césped
  slab(g, 134, 7.5, '#cfc8ba', 0, 17.75, .14); box(g, 100, .28, .7, M('#bdb5a5'), -17, 0, 13.8); slab(g, 134, 8.5, '#7fb565', 0, 25.75, .12);
  // caseta de socorristas sobre pilotes
  const t = new T.Group(); t.position.set(-10, 0, -1); g.add(t);
  inst(t, new T.CylinderGeometry(.14, .14, 3.2, 6).translate(0, 1.6, 0), wh, [[-1.8, 0, -1.8], [1.8, 0, -1.8], [-1.8, 0, 1.8], [1.8, 0, 1.8]]);
  beams(t, wh, [[-1.8, .4, -1.8, 1.8, 2.8, -1.8, .1], [1.8, .4, -1.8, -1.8, 2.8, -1.8, .1], [-1.8, .4, 1.8, 1.8, 2.8, 1.8, .1], [1.8, .4, 1.8, -1.8, 2.8, 1.8, .1]]);
  box(t, 5, .22, 5, M('#e3dccb'), 0, 3.1, 0);
  fbox(t, 3.4, 2.5, 3.4, wh, 0, 3.32, .3, FM('caseta', 64, 64, (x, w, h, e) => { if (!e) { x.fillStyle = '#f7f5ee'; x.fillRect(0, 0, w, h); x.fillStyle = '#2c7fc4'; x.fillRect(0, h - 14, w, 9); x.fillStyle = '#ffd21f'; x.fillRect(0, h - 5, w, 5) } x.fillStyle = e ? '#fff' : '#27445c'; x.fillRect(6, 10, 24, 26); x.fillRect(34, 10, 24, 26) }, { glow: true }), 1, 1, 1, 'blr');
  box(t, 3.4, 2.5, .1, wh, 0, 3.32, 1.96); box(t, 1, 2, .12, M('#2c7fc4'), 0, 3.32, 2.02);
  mesh(t, new T.ConeGeometry(3.5, 1.3, 4).rotateY(PI / 4), M('#2c7fc4', { flat: true }), 0, 6.45, .3);
  const rl = []; [[-2.4, -2.4, 2.4, -2.4], [-2.4, -2.4, -2.4, 2.4], [2.4, -2.4, 2.4, 2.4]].forEach(r => [3.9, 4.3].forEach(y => rl.push([r[0], y, r[1], r[2], y, r[3], .07])));
  [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4], [0, -2.4], [-2.4, 0], [2.4, 0]].forEach(p => rl.push([p[0], 3.3, p[1], p[0], 4.3, p[1], .08]));
  beams(t, wh, rl);
  beams(t, M('#e3dccb'), [[0, 3.2, 2.5, 0, .1, 6.6, 1.5, .14]]); // rampa
  flags(t, [[1.2, .3, 'socorro', 0, 3, 7]]);
  mesh(t, new T.SphereGeometry(1, 8, 5).scale(.3, 1.6, .07), M('#ffd21f'), 2.9, 1.5, 2.2).rotation.z = .25;
  // banderas rojas y amarillas de zona de baño
  flags(g, [[-30, -13, 'socorro', 0, 3.6], [12, -13, 'socorro', 0, 3.6]]);
  // sombrillas, toallas, tablas
  const um = [[-52, -4], [-44, 3], [-36, -6], [-24, 5], [-2, 6], [6, -3], [16, 5], [24, -5], [-58, 6], [-18, -8]], uc = ['#ff5a5f', '#ffd21f', '#3fa7d6', '#ff8fb1', '#7bd389'];
  inst(g, new T.CylinderGeometry(.04, .04, 2.2, 5).translate(0, 1.1, 0), wh, um.map(p => [p[0], 0, p[1], 0, 1, 1, 1, 0, .12]));
  uc.forEach((c, k) => inst(g, new T.ConeGeometry(1.7, .7, 8).translate(0, 2.4, 0), M(c, { flat: true }), um.filter((p, i) => i % 5 === k).map(p => [p[0] - .25, 0, p[1], p[0], 1, 1, 1, 0, .12])));
  uc.forEach((c, k) => inst(g, new T.BoxGeometry(.9, .04, 1.9), M(c), um.filter((p, i) => (i + 2) % 5 === k).map(p => [p[0] + 1.3, .05, p[1] + .6, p[0]])));
  beams(g, M('#8a6a4a'), [[-47, 0, 9, -47, 1.5, 9, .14], [-41, 0, 9, -41, 1.5, 9, .14], [-47.3, 1.4, 9, -40.7, 1.4, 9, .12]]);
  uc.forEach((c, k) => inst(g, new T.SphereGeometry(1, 8, 5).scale(.27, 1.15, .06), M(c, { r: .35 }), [[-46.2 + k * 1.1, 1.2, 9.25, 0, 1, 1, 1, -.12, 0]]));
  // pabellón de arcos con tejado de teja
  const arc = FM('arcada', 64, 64, (x, w, h, e) => { if (!e) { x.fillStyle = '#f1e3c4'; x.fillRect(0, 0, w, h); x.fillStyle = '#e2d0aa'; x.fillRect(0, 0, w, 6) } x.fillStyle = e ? '#fff' : '#4a4038'; x.beginPath(); x.moveTo(12, h); x.lineTo(12, 30); x.arc(32, 30, 20, PI, 0); x.lineTo(52, h); x.fill() }, { glow: true });
  fbox(g, 32, 5.4, 6, M('#f1e3c4'), -40, .14, 25.6, arc, 8, 1, 2); prism(g, 33, 2.2, 7.4, M('#c8653f', { flat: true }), -40, 5.54, 25.6);
  fbox(g, 8, 7.6, 6.6, M('#f1e3c4'), -40, .14, 25.6, arc, 2, 1.4, 2); prism(g, 7.6, 2, 8.8, M('#c8653f', { flat: true }), -40, 7.74, 25.6, PI / 2);
  norfolks(g, [[-62, 25, 1], [-18, 25, 1.05], [-6, 25.5, .9], [8, 25, 1.1], [22, 25.5, .95], [36, 25, 1], [62, 25, 1.05]]);
  lamps(g, [[-56, 15.2], [-28, 15.2], [0, 15.2], [28, 15.2], [56, 15.2]]);
  benches(g, [[-14, 20, PI], [14, 20, PI], [44, 20, PI]]);
  // piscina de roca junto al mar, con su club blanco
  const rk = M('#a89a84', { flat: true }), rkD = M('#8d806c', { flat: true });
  box(g, 34, 1.1, 30, rk, 49, 0, -14);
  const rocks = [[32, -26, 2.4], [31.5, -18, 2], [32, -8, 2.6], [33, 0, 1.8], [38, -26.6, 2.2], [46, -27, 1.9], [55, -26.2, 2.5], [62, -26.8, 2], [63.4, -22, 2.3], [64, -12, 1.9], [63.4, -3, 2.4], [29, -23, 1.3], [28.5, -12, 1.5], [41, 2.6, 1.4]];
  inst(g, new T.IcosahedronGeometry(1, 0), rk, rocks.filter((r, i) => i % 2).map(r => [r[0], .3, r[1], r[0], r[2], r[2] * .6, r[2]]));
  inst(g, new T.IcosahedronGeometry(1, 0), rkD, rocks.filter((r, i) => !(i % 2)).map(r => [r[0], .3, r[1], r[1], r[2], r[2] * .6, r[2]]));
  box(g, 27.4, .3, 14.4, wh, 50, 1, -19); box(g, 26, .32, 13, M('#62d3d8', { r: .1 }), 50, 1, -19);
  const lanes = []; for (let i = 1; i < 6; i++) lanes.push([50, 1.33, -25.5 + i * 2.17]);
  inst(g, new T.BoxGeometry(25, .02, .14), M('#2a6f9c'), lanes);
  box(g, 8.4, .3, 6.4, wh, 39.4, 1, -7.4); box(g, 7.4, .32, 5.4, M('#8ee3e0', { r: .1 }), 39.4, 1, -7.4);
  const spl = [[40, -28], [51, -28.2], [60, -28], [64.6, -17]];
  inst(g, new T.IcosahedronGeometry(1, 0), M('#ffffff', { flat: true, op: .85 }), spl.map(p => [p[0], .8, p[1], p[0], 1.6, 1.1, .9]));
  const cl = FM('club', 64, 64, (x, w, h, e) => { if (!e) { x.fillStyle = '#f7f5ee'; x.fillRect(0, 0, w, h); x.fillStyle = '#2c7fc4'; x.fillRect(0, 0, w, 5) } x.fillStyle = e ? '#fff' : '#3a5f7a'; x.fillRect(5, 14, 54, 34) }, { glow: true });
  fbox(g, 24, 4, 7.5, wh, 53, 1.1, 0, cl, 6, 1, 2); box(g, 25, .3, 8.5, wh, 53, 5.1, 0);
  fbox(g, 14, 3.4, 6, wh, 56, 5.4, .6, cl, 4, 1, 2); box(g, 15, .3, 7, M('#2c7fc4'), 56, 8.8, .6);
  const tr = []; for (let x = 41; x <= 49; x += 2) tr.push([x, 5.4, -4, x, 6.3, -4, .07]); tr.push([41, 6.3, -4, 49, 6.3, -4, .07], [41, 5.4, 3.9, 41, 6.3, 3.9, .07], [41, 6.3, -4, 41, 6.3, 3.9, .07]);
  beams(g, wh, tr);
  inst(g, new T.ConeGeometry(1.4, .6, 8).translate(0, 7.6, 0), M('#ffd21f', { flat: true }), [[43, 0, -1.5], [46.5, 0, 1.5]]);
  inst(g, new T.CylinderGeometry(.04, .04, 2.2, 5).translate(0, 6.5, 0), wh, [[43, 0, -1.5], [46.5, 0, 1.5]]);
  inst(g, new T.BoxGeometry(3, .25, .9), wh, [0, 1, 2, 3].map(i => [34.5, .95 - i * .25, 6.5 + i * .9, 0])); // peldaños
  // gaviotas
  const gulls = [[-20, 0, -15, 1], [-18.5, 0, -14.2, 2.4], [3, 0, 10, .4], [30, 0, 8, 3], [44, 1.1, -10.5, 1.5]];
  inst(g, new T.SphereGeometry(.22, 6, 5).scale(1, .8, 1.7).translate(0, .32, 0), wh, gulls);
  inst(g, new T.SphereGeometry(.12, 5, 4).translate(0, .52, .3), wh, gulls);
  inst(g, new T.BoxGeometry(.3, .1, .36).translate(0, .4, -.1), M('#aab2ba'), gulls);
  return g;
}

// --- Jardín botánico de las higueras ---
function buildGarden() {
  const g = new T.Group(), path = M('#dccba6', { r: 1 }), ss = M('#d6ba88'), ssD = M('#bd9f6c');
  slab(g, 134, 60, '#6fa95a');
  // senderos
  box(g, 126, .06, 3.6, path, 0, .02, 9); [-30, 0, 30].forEach(x => box(g, 3.6, .06, 21, path, x, .02, 19.5)); box(g, 3.6, .06, 34, path, -30, .021, -9); box(g, 3.6, .06, 30, path, 30, .021, -7);
  mesh(g, new T.RingGeometry(12.5, 15, 36).rotateX(-PI / 2).scale(1, 1, .7), path, -3, .05, -11);
  // estanque con nenúfares
  mesh(g, new T.CylinderGeometry(12.6, 12.9, .5, 28).scale(1, 1, .68), M('#c9bfa6'), -3, .2, -11);
  mesh(g, new T.CylinderGeometry(12, 12, .1, 28).scale(1, 1, .66), M('#4fa3bf', { r: .12, m: .1 }), -3, .44, -11);
  const lil = [[-9, -12], [-6, -8], [-1, -14], [3, -9], [5, -13], [-4, -11], [-11, -9.5], [1, -6.5], [-7, -15.5]];
  inst(g, new T.CylinderGeometry(.7, .7, .04, 7), M('#3f8a48'), lil.map(p => [p[0], .52, p[1], p[0]]));
  inst(g, new T.ConeGeometry(.22, .4, 5), M('#f7a3c4'), lil.filter((p, i) => i % 2 === 0).map(p => [p[0] + .2, .7, p[1]]));
  cyl(g, .12, .2, 2.4, 6, M('#ffffff', { op: .7 }), -3, .5, -11);
  // higueras, palmeras, eucaliptos
  figs(g, [[-51, -13, 1.2], [-50, 16.5, .95], [22, -15, 1.1], [52, 15, 1.1], [15, 18.5, .85]]);
  palms(g, [[-38, -21, 1], [-42, -14, 1.15], [-36, -8, .9], [-23, -22, 1.1], [-20, -4, .95], [-44, -2, 1]]);
  gums(g, [[8, -24.5, 1.1], [-12, -25, 1], [61, -6, 1.1], [-62, 4, 1], [38, 22, 1]]);
  // invernadero piramidal de cristal
  const px = 44, pz = -10;
  box(g, 15, .6, 15, ss, px, 0, pz);
  mesh(g, new T.ConeGeometry(9.6, 10.5, 4).rotateY(PI / 4), M('#a8ddd4', { r: .1, m: .2, op: .62, e: '#c8ffd9' }), px, 5.85, pz);
  const ed = [], hp = 6.8; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach((c, i, a) => { const n = a[(i + 1) % 4]; ed.push([px + c[0] * hp, .6, pz + c[1] * hp, px, 11.1, pz, .2], [px + c[0] * hp, .65, pz + c[1] * hp, px + n[0] * hp, .65, pz + n[1] * hp, .2]); [.33, .66].forEach(k => ed.push([px + c[0] * hp * (1 - k), .6 + 10.5 * k, pz + c[1] * hp * (1 - k), px + n[0] * hp * (1 - k), .6 + 10.5 * k, pz + n[1] * hp * (1 - k), .12])) });
  beams(g, M('#f4f4f0', { r: .4 }), ed);
  inst(g, new T.IcosahedronGeometry(1.6, 0), M('#3f8a48', { flat: true }), [[px - 2, 2, pz], [px + 2, 1.8, pz + 1.5, 1], [px, 3.4, pz - 1, 2, 1.2, 1.4, 1.2]]);
  // quiosco de música
  const kx = -26, kz = 20, wh = M('#f6f3ea');
  cyl(g, 4.4, 4.6, .7, 8, ss, kx, 0, kz);
  const kp = []; for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8; kp.push([kx + Math.cos(a) * 3.9, .7, kz + Math.sin(a) * 3.9]) }
  inst(g, new T.CylinderGeometry(.11, .13, 3.4, 6).translate(0, 1.7, 0), wh, kp);
  const kv = new T.CylinderGeometry(4.05, 4.05, .6, 8, 1, true), kuv = kv.attributes.uv; for (let i = 0; i < kuv.count; i++) kuv.setX(i, kuv.getX(i) * 8);
  mesh(g, kv, laceMat('#ffffff'), kx, 3.8, kz); const kr = new T.CylinderGeometry(4.05, 4.05, .8, 8, 1, true); const kru = kr.attributes.uv; for (let i = 0; i < kru.count; i++) kru.setX(i, kru.getX(i) * 8); mesh(g, kr, laceMat('#ffffff'), kx, 1.2, kz);
  mesh(g, new T.ConeGeometry(5, 2.4, 8), M('#5f9d8c', { flat: true, r: .5, m: .3 }), kx, 5.3, kz); mesh(g, new T.SphereGeometry(.35, 6, 5), M('#e3b54a', { m: .7, r: .3 }), kx, 6.7, kz);
  // parterre arcoíris y macizos
  RAINBOW.forEach((c, i) => mesh(g, new T.RingGeometry(2 + i * .85, 2.85 + i * .85, 24, 1, 0, PI).rotateX(-PI / 2), M(c, { r: 1 }), 12, .09 + i * .001, -1).scale.y = 1);
  const fl = []; RAINBOW.forEach((c, i) => { const L = []; for (let k = 0; k < 9 + i * 2; k++) { const a = (k + .5) / (9 + i * 2) * PI; L.push([12 + Math.cos(a) * (2.4 + i * .85), .22, -1 - Math.sin(a) * (2.4 + i * .85), k]) } inst(g, new T.IcosahedronGeometry(.34, 0), M(c, { flat: true }), L) });
  const beds = [[-12, 14.5], [42, 14.5], [-58, 5], [60, 3]];
  inst(g, new T.CylinderGeometry(2.4, 2.6, .35, 10), M('#7a5a3c'), beds.map(p => [p[0], .17, p[1]]));
  ['#ff6f91', '#ffd21f', '#ffffff', '#c084fc'].forEach((c, k) => { const L = []; beds.forEach((p, bi) => { for (let j = 0; j < 5; j++) { const a = j * 1.26 + k * 1.6 + bi, r = .5 + ((j + k) % 3) * .7; L.push([p[0] + Math.cos(a) * r, .5, p[1] + Math.sin(a) * r, a]) } }); inst(g, new T.IcosahedronGeometry(.36, 0), M(c, { flat: true }), L) });
  // tapia de arenisca con verja y tres puertas al sur
  const segs = [[-48.5, 33], [-15, 22], [15, 22], [48.5, 33]];
  inst(g, new T.BoxGeometry(1, .9, .7).translate(0, .45, 0), ss, segs.map(s => [s[0], 0, 28.8, 0, s[1], 1, 1]));
  segs.forEach(s => { const pg = new T.PlaneGeometry(s[1], 1.2), u = pg.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * Math.round(s[1] / 2.4)); mesh(g, pg, laceMat('#2a2d33'), s[0], 1.5, 28.8) });
  const pil = []; [-32, -28, -4, 4, 28, 32].forEach(x => pil.push([x, 0, 28.8]));
  inst(g, new T.BoxGeometry(1.3, 3.4, 1.3).translate(0, 1.7, 0), ss, pil); inst(g, new T.BoxGeometry(1.7, .3, 1.7).translate(0, 3.5, 0), ssD, pil); inst(g, new T.SphereGeometry(.5, 8, 6).translate(0, 4.1, 0), ssD, pil);
  const ag = new T.TorusGeometry(4, .12, 5, 14, PI); mesh(g, ag, M('#2a2d33', { m: .5, r: .5 }), 0, 3.6, 28.8).scale.y = .5;
  // asiento de roca tallada
  box(g, 7, 1.2, 3, ssD, 58, 0, -25); box(g, 7, 1.6, 1, ss, 58, 1.2, -26); inst(g, new T.IcosahedronGeometry(1.6, 0), M('#c9ad7c', { flat: true }), [[53.4, .6, -25.4, 1, 1, .9, 1], [62.6, .7, -25.2, 2, 1.1, 1, 1]]);
  // cacatúas blancas de cresta amarilla e ibis
  const ck = [[6, 0, 3, .3], [7.4, 0, 4, 2], [5, 0, 5.2, 4], [-16, 0, 3.5, 1], [36, 0, 4, 3], [34.6, 0, 2.6, 5], [58, 2.8, -26, 0]];
  inst(g, new T.SphereGeometry(.26, 6, 5).scale(1, 1.3, 1.2).translate(0, .4, 0), M('#ffffff'), ck);
  inst(g, new T.SphereGeometry(.17, 6, 5).translate(0, .85, .1), M('#ffffff'), ck);
  inst(g, new T.ConeGeometry(.09, .34, 4).rotateX(-.6).translate(0, 1.1, 0), M('#ffe34a'), ck);
  inst(g, new T.ConeGeometry(.06, .16, 4).rotateX(PI / 2).translate(0, .84, .3), M('#3a3a3a'), ck);
  const ib = [[-16, 0, -2.5, 1], [10, 0, -22, 3], [-20, 0, 14, 5]];
  inst(g, new T.SphereGeometry(.34, 6, 5).scale(1, .9, 1.5).translate(0, .95, 0), M('#f4f1e8'), ib);
  inst(g, new T.CylinderGeometry(.03, .03, .8, 4).translate(.1, .4, 0), M('#3a3a3a'), ib); inst(g, new T.CylinderGeometry(.03, .03, .8, 4).translate(-.1, .4, 0), M('#3a3a3a'), ib);
  inst(g, new T.CylinderGeometry(.05, .09, .6, 5).rotateX(.5).translate(0, 1.35, .5), M('#2a2a2a'), ib);
  inst(g, new T.ConeGeometry(.05, .6, 4).rotateX(2.2).translate(0, 1.42, .9), M('#2a2a2a'), ib);
  lamps(g, [[-45, 11.5], [-15, 11.5], [15, 11.5], [45, 11.5], [-2, 26], [2, 26]], 4);
  benches(g, [[-40, 6.2], [-8, 6.2], [22, 6.2], [50, 6.2], [-3, -1.2, PI]]);
  return g;
}

// --- Gran edificio victoriano de arenisca con cúpulas de cobre ---
function buildQVB() {
  const g = new T.Group(), ss = '#dcc08f', sM = M(ss), sD = M('#c2a470'), cu = M('#5fae96', { r: .55, m: .35, flat: true }), cuD = M('#4a917b', { r: .55, m: .35 });
  slab(g, 60, 60, '#c3b8a6');
  const fac = FM('romanico', 64, 128, (x, w, h, e) => {
    if (!e) {
      x.fillStyle = ss; x.fillRect(0, 0, w, h); x.fillStyle = '#c2a470'; [0, 40, 80, 124].forEach(y => x.fillRect(0, y, w, 4)); x.fillStyle = '#e9d3a8'; [4, 44, 84].forEach(y => x.fillRect(0, y, w, 2));
      x.fillStyle = '#cdb07c'; x.fillRect(0, 0, 5, h); x.fillRect(w - 5, 0, 5, h);
      x.fillStyle = '#b3423a'; x.fillRect(8, 88, 48, 5);
    }
    const a = (cx, cy, r, bot) => { x.beginPath(); x.moveTo(cx - r, bot); x.lineTo(cx - r, cy); x.arc(cx, cy, r, PI, 0); x.lineTo(cx + r, bot); x.fill() };
    x.fillStyle = e ? '#fff' : '#33434c'; a(20, 18, 8, 36); a(44, 18, 8, 36); a(32, 62, 17, 78); a(32, 104, 0, 0); x.fillRect(12, 96, 40, 28);
    if (!e) { x.fillStyle = ss; x.fillRect(31, 46, 2, 32); x.fillRect(31, 96, 2, 28) }
  }, { glow: true });
  const zc = -7, W = 54, D = 26, H = 17;
  fbox(g, W, H, D, sM, 0, 0, zc, fac, 12, 1, 6);
  box(g, W + 1, .7, D + 1, sD, 0, H, zc);
  // balaustrada
  const bal = []; for (let x = -26; x <= 26; x += 1.3) bal.push([x, H + .7, zc + D / 2 + .2], [x, H + .7, zc - D / 2 - .2]); for (let z = -12; z <= 12; z += 1.3) bal.push([-W / 2 - .2, H + .7, zc + z], [W / 2 + .2, H + .7, zc + z]);
  inst(g, new T.CylinderGeometry(.14, .2, .9, 5).translate(0, .45, 0), sM, bal);
  inst(g, new T.BoxGeometry(W + 1, .2, .45), sD, [[0, H + 1.7, zc + D / 2 + .2], [0, H + 1.7, zc - D / 2 - .2]]); inst(g, new T.BoxGeometry(.45, .2, D + 1), sD, [[-W / 2 - .2, H + 1.7, zc], [W / 2 + .2, H + 1.7, zc]]);
  // cuerpos centrales con gran arco de vidriera y frontón
  const sg = FM('vidriera', 128, 128, (x, w, h, e) => {
    x.fillStyle = e ? '#000' : ss; x.fillRect(0, 0, w, h);
    const cols = ['#e4572e', '#f3a712', '#a8c256', '#3d7ea6', '#8e5572', '#f7d488'];
    for (let r = 5; r >= 0; r--) for (let k = 0; k < 12; k++) { x.fillStyle = cols[(k + r) % 6]; x.beginPath(); x.moveTo(64, 96); x.arc(64, 96, 10 + r * 8.5, PI + k * PI / 12, PI + (k + 1) * PI / 12); x.fill() }
    x.strokeStyle = e ? '#000' : '#5a4630'; x.lineWidth = 2; for (let k = 0; k <= 12; k++) { x.beginPath(); x.moveTo(64, 96); x.lineTo(64 + Math.cos(PI + k * PI / 12) * 53, 96 + Math.sin(PI + k * PI / 12) * 53); x.stroke() }
    x.fillStyle = e ? '#fff' : '#2f3d45'; x.fillRect(22, 100, 84, 26); if (!e) { x.fillStyle = ss; x.fillRect(48, 100, 3, 28); x.fillRect(77, 100, 3, 28); x.fillStyle = '#c2a470'; x.fillRect(8, 96, 112, 4) }
  }, { glow: '#ffe0a8' });
  [1, -1].forEach(s => {
    const z = zc + s * (D / 2 + .9);
    box(g, 15, H + 4, 1.8, sM, 0, 0, z); fpl(g, 12, 12, 1, 1, sg, 0, 6.6, z + s * .96, s > 0 ? 0 : PI);
    box(g, 16, .6, 2.4, sD, 0, H + 4, z); prism(g, 2.4, 3.2, 16, sM, 0, H + 4.6, z, PI / 2);
    inst(g, new T.CylinderGeometry(.5, .6, 6, 8).translate(0, 3, 0), M('#b98a6a'), [[-6.6, 0, z + s * 1.2], [6.6, 0, z + s * 1.2], [-4.4, 0, z + s * 1.2], [4.4, 0, z + s * 1.2]]);
    box(g, 14.5, .5, 1, sD, 0, 6, z + s * 1.2);
  });
  // lucernario acristalado a lo largo de la cubierta
  const sky = M('#9fd0cc', { r: .15, m: .3, e: '#ffe6b0' });
  [-16.5, 16.5].forEach(x => mesh(g, new T.CylinderGeometry(3.4, 3.4, 15, 10, 1, false, 0, PI).rotateZ(PI / 2), sky, x, H + .7, zc));
  const ribs = []; for (let x = -24; x <= 24; x += 3) if (Math.abs(x) > 8.5) ribs.push([x, H + .7, zc]);
  inst(g, new T.TorusGeometry(3.45, .12, 4, 10, PI), cuD, ribs.map(r => [r[0], r[1], r[2], PI / 2]));
  // cúpula central de cobre sobre tambor
  const dr = FM('tambor', 32, 64, (x, w, h, e) => { if (!e) { x.fillStyle = ss; x.fillRect(0, 0, w, h); x.fillStyle = '#c2a470'; x.fillRect(0, 0, w, 5); x.fillRect(0, h - 5, w, 5); x.fillRect(0, 0, 3, h) } x.fillStyle = e ? '#fff' : '#33434c'; x.beginPath(); x.moveTo(9, 54); x.lineTo(9, 24); x.arc(16, 24, 7, PI, 0); x.lineTo(23, 54); x.fill() }, { glow: true });
  cyl(g, 9.6, 9.6, 1, 16, sD, 0, H + .7, zc);
  const dg = new T.CylinderGeometry(8.6, 8.6, 6, 16, 1, true), du = dg.attributes.uv; for (let i = 0; i < du.count; i++) du.setX(i, du.getX(i) * 16);
  mesh(g, dg, dr, 0, H + 4.7, zc); cyl(g, 8.5, 8.5, 6, 16, sM, 0, H + 1.7, zc); cyl(g, 9.2, 9.2, .6, 16, sD, 0, H + 7.7, zc);
  mesh(g, new T.SphereGeometry(8.6, 16, 7, 0, PI * 2, 0, PI / 2).scale(1, 1.12, 1), cu, 0, H + 8.3, zc);
  const mer = []; for (let i = 0; i < 16; i++) mer.push([0, H + 8.3, zc, i * PI / 8]);
  inst(g, new T.TorusGeometry(8.68, .13, 4, 10, PI / 2).scale(1, 1.12, 1), cuD, mer);
  cyl(g, 2.4, 2.6, .5, 10, cuD, 0, H + 17.7, zc); const lg = new T.CylinderGeometry(1.9, 1.9, 3, 10, 1, true), lu = lg.attributes.uv; for (let i = 0; i < lu.count; i++) lu.setX(i, lu.getX(i) * 10);
  mesh(g, lg, dr, 0, H + 19.7, zc); cyl(g, 1.85, 1.85, 3, 10, sM, 0, H + 18.2, zc);
  mesh(g, new T.SphereGeometry(2.2, 10, 5, 0, PI * 2, 0, PI / 2).scale(1, 1.2, 1), cu, 0, H + 21.2, zc); cyl(g, .12, .2, 3, 5, cuD, 0, H + 23.6, zc); mesh(g, new T.SphereGeometry(.4, 6, 5), M('#e3b54a', { m: .7, r: .3 }), 0, H + 26.8, zc);
  // torreones de esquina y cupulines
  const tur = [], sm = [];
  [-1, 1].forEach(sx => [-1, 1].forEach(sz => tur.push([sx * (W / 2 - .4), 0, zc + sz * (D / 2 - .4)])));
  inst(g, new T.CylinderGeometry(3, 3, H + 3.6, 8).translate(0, (H + 3.6) / 2, 0), sM, tur); inst(g, new T.CylinderGeometry(3.4, 3.4, .5, 8).translate(0, H + 3.6, 0), sD, tur);
  inst(g, new T.SphereGeometry(3, 8, 5, 0, PI * 2, 0, PI / 2).scale(1, 1.25, 1).translate(0, H + 4.1, 0), cu, tur); inst(g, new T.ConeGeometry(.25, 2, 5).translate(0, H + 8.6, 0), cuD, tur);
  inst(g, new T.BoxGeometry(.9, 2.6, .1).translate(0, H + 1.6, 3.02), M('#33434c', { e: '#ffcf87' }), tur.flatMap(t => [0, PI / 2, PI, -PI / 2].map(a => [t[0], 0, t[2], a])));
  [-20, -13.5, 13.5, 20].forEach(x => [-1, 1].forEach(s => sm.push([x, H + .7, zc + s * (D / 2 - 2.6)])));
  [-1, 1].forEach(s => sm.push([s * (W / 2 - 2.8), H + .7, zc], [s * 6, H + 4.6, zc + (D / 2 + .9)], [s * 6, H + 4.6, zc - (D / 2 + .9)]));
  inst(g, new T.CylinderGeometry(1.5, 1.5, 2.2, 8).translate(0, 1.1, 0), sM, sm); inst(g, new T.SphereGeometry(1.6, 8, 4, 0, PI * 2, 0, PI / 2).scale(1, 1.2, 1).translate(0, 2.2, 0), cu, sm); inst(g, new T.ConeGeometry(.14, 1.2, 4).translate(0, 4.6, 0), cuD, sm);
  // marquesinas, plaza con estatua y pozo
  inst(g, new T.BoxGeometry(17.5, .2, 2.2), M('#7a2e2a'), [[-17.5, 4.3, zc + D / 2 + 1.1], [17.5, 4.3, zc + D / 2 + 1.1]]);
  cyl(g, 2.6, 2.9, .5, 10, sD, 0, 0, 19); box(g, 2.6, 3.4, 2.6, M('#b0b0aa'), 0, .5, 19); box(g, 3, .3, 3, M('#8e8e88'), 0, 3.9, 19);
  const br = M('#4f6b5a', { r: .45, m: .6, flat: true });
  box(g, 1.5, 1.1, 1.3, br, 0, 4.2, 19); cyl(g, .5, .95, 1.6, 7, br, 0, 5.1, 19.1); mesh(g, new T.SphereGeometry(.42, 7, 6), br, 0, 7.1, 19.1); mesh(g, new T.ConeGeometry(.3, .4, 6), br, 0, 7.6, 19.1); cyl(g, .05, .05, 1.8, 4, br, .7, 5, 19.5);
  cyl(g, 1.3, 1.4, 1, 8, sM, -14, 0, 20); cyl(g, 1, 1, .1, 8, M('#3a4a52'), -14, .95, 20); beams(g, M('#2a2d33'), [[-15.2, 1, 20, -15.2, 2.8, 20, .1], [-12.8, 1, 20, -12.8, 2.8, 20, .1], [-15.3, 2.8, 20, -12.7, 2.8, 20, .1]]);
  lamps(g, [[-24, 9.5], [-8, 9.5], [8, 9.5], [24, 9.5], [-24, 26], [24, 26]]);
  benches(g, [[14, 21, PI], [-22, 16, PI / 2], [22, 16, -PI / 2]]);
  gums(g, [[-25, 21, 1], [25, 21, 1.05], [10, 25, .9]]);
  flags(g, [[9, 12, 'arcoiris', 0, 8], [-9, 12, 'arcoiris', PI, 8]]);
  return g;
}

// --- Parque de atracciones de la cara sonriente ---
function buildLuna() {
  const g = new T.Group(), skin = M('#f8d4a6', { r: .7 }), red = M('#e23b3b', { r: .5 }), bk = M('#1f1f24'), wh = M('#ffffff', { r: .5 }), cream = M('#f6e9c8'), bulb = M('#fff1c0', { e: '#ffd98a', r: .4 });
  slab(g, 60, 60, '#d2b48a');
  box(g, 6, .05, 30, M('#e86a5c'), 0, .02, 15); inst(g, new T.BoxGeometry(.5, .05, 30), M('#ffd21f'), [[-2.75, .05, 15], [2.75, .05, 15]]);
  const fz = 21;
  // cara gigante: la boca es la puerta
  mesh(g, new T.CylinderGeometry(7.2, 7.2, 1.4, 32).rotateX(PI / 2), skin, 0, 8.2, fz);
  box(g, 11.6, 5.2, 1.4, skin, 0, 0, fz);
  box(g, 6.2, 4.3, 1.9, M('#3a0f1c'), 0, 0, fz); mesh(g, new T.CylinderGeometry(3.1, 3.1, 1.9, 16, 1, false, 0, PI).rotateX(PI / 2).rotateZ(-PI / 2).scale(1, .45, 1), M('#3a0f1c'), 0, 4.3, fz);
  const lip = new T.TorusGeometry(3.3, .5, 6, 16, PI); mesh(g, lip, red, 0, 4.3, fz + .8).scale.y = .5;
  inst(g, new T.BoxGeometry(.6, 4.5, .9), red, [[-3.4, 2.25, fz + .7], [3.4, 2.25, fz + .7]]);
  const teeth = []; for (let i = 0; i < 6; i++) teeth.push([-2.3 + i * .92, 4.1 + (i === 0 || i === 5 ? -.15 : .25), fz + .75]);
  inst(g, new T.BoxGeometry(.8, 1.1, .35), wh, teeth);
  mesh(g, new T.SphereGeometry(1, 10, 8).scale(.95, 1.25, .9), M('#f2bd8c', { r: .7 }), 0, 7.6, fz + .9);
  [-1, 1].forEach(s => {
    mesh(g, new T.SphereGeometry(1.35, 12, 8).scale(1, 1.2, .35), wh, s * 2.9, 10.2, fz + .7);
    mesh(g, new T.CylinderGeometry(.72, .72, .3, 14).rotateX(PI / 2), M('#2f8fd0'), s * 2.9, 10, fz + 1.1); mesh(g, new T.CylinderGeometry(.36, .36, .34, 10).rotateX(PI / 2), bk, s * 2.9, 10, fz + 1.12);
    mesh(g, new T.SphereGeometry(.14, 5, 4), wh, s * 2.9 + .22, 10.25, fz + 1.3);
    const eb = mesh(g, new T.TorusGeometry(1.7, .2, 5, 10, PI * .62), bk, s * 2.9, 11.3, fz + .8); eb.rotation.z = PI * .19; eb.scale.y = .8;
    mesh(g, new T.CylinderGeometry(1.15, 1.15, .2, 14).rotateX(PI / 2), M('#f59a9a', { r: .8 }), s * 4.6, 6.6, fz + .7);
  });
  const lash = []; [-1, 1].forEach(s => { for (let k = -2; k <= 2; k++) { const a = k * .32; lash.push([s * 2.9 + Math.sin(a) * 1.7, 10.2 + Math.cos(a) * 1.95, fz + .8, 0, 1, 1, 1, 0, -a]) } });
  inst(g, new T.BoxGeometry(.14, .7, .12), bk, lash);
  // corona de rayos
  const rays = [[], []]; for (let k = 0; k < 13; k++) { const a = PI * (k + .5) / 13 * 1.1 - PI * .05; rays[k % 2].push([Math.cos(a) * 8.3, 8.2 + Math.sin(a) * 8.3, fz, 0, 1, 1, .5, 0, a - PI / 2]) }
  inst(g, new T.ConeGeometry(1.1, 3.6, 4), M('#ffd21f', { flat: true }), rays[0]); inst(g, new T.ConeGeometry(1.1, 3, 4), M('#ff8c1a', { flat: true }), rays[1]);
  const fb = []; for (let k = 0; k < 26; k++) { const a = -.5 + k / 25 * (PI + 1); fb.push([Math.cos(a) * 7, 8.2 + Math.sin(a) * 7, fz + .75]) }
  // torres art déco
  [-1, 1].forEach(s => {
    const x = s * 11.6;
    box(g, 4.6, 17, 4.6, cream, x, 0, fz); box(g, 5, 1.2, 5, red, x, 0, fz);
    inst(g, new T.BoxGeometry(.5, 15.4, .3), M('#2f8fd0'), [[x - 1.2, 9, fz + 2.35], [x + 1.2, 9, fz + 2.35]]); box(g, .7, 15.4, .32, M('#ffd21f'), x, 1.3, fz + 2.35);
    box(g, 5, .5, 5, red, x, 17, fz); box(g, 3.6, 2.4, 3.6, cream, x, 17.5, fz); box(g, 4, .4, 4, M('#2f8fd0'), x, 19.9, fz); box(g, 2.6, 2, 2.6, cream, x, 20.3, fz); box(g, 3, .4, 3, M('#ffd21f'), x, 22.3, fz);
    mesh(g, new T.ConeGeometry(1.7, 6.5, 4).rotateY(PI / 4), M('#e23b3b', { flat: true }), x, 25.95, fz); mesh(g, new T.SphereGeometry(.4, 6, 5), M('#ffd21f', { e: '#ffd21f' }), x, 29.4, fz);
    for (let y = 2; y <= 16.5; y += 1.6) fb.push([x - 2.3, y, fz + 2.4], [x + 2.3, y, fz + 2.4]);
  });
  inst(g, new T.SphereGeometry(.2, 5, 4), bulb, fb);
  // valla de colores
  const pk = []; for (let x = 14.6; x <= 29.2; x += 1) pk.push([x, 0, fz], [-x, 0, fz]);
  ['#e23b3b', '#ffd21f', '#2f8fd0', '#f6e9c8'].forEach((c, k) => inst(g, new T.BoxGeometry(.5, 2, .2).translate(0, 1, 0), M(c), pk.filter((p, i) => (i >> 1) % 4 === k)));
  inst(g, new T.BoxGeometry(15.2, .2, .3), wh, [[21.8, 1.5, fz], [-21.8, 1.5, fz]]);
  // noria
  const wx = -13, wy = 14.6, wz = -9, R = 12.2, stl = M('#f4f4f0', { r: .5, m: .3 }), sp = [], gon = [[], [], [], []], wb = [];
  [-1.3, 1.3].forEach(dz => { mesh(g, new T.TorusGeometry(R, .22, 5, 40), stl, wx, wy, wz + dz); mesh(g, new T.TorusGeometry(R * .55, .12, 4, 30), stl, wx, wy, wz + dz); for (let k = 0; k < 16; k++) { const a = k * PI / 8; sp.push([wx, wy, wz + dz, wx + Math.cos(a) * R, wy + Math.sin(a) * R, wz + dz, .14]) } sp.push([wx, wy, wz + dz * 1.9, wx - 7, 0, wz + dz * 2.4, .5], [wx, wy, wz + dz * 1.9, wx + 7, 0, wz + dz * 2.4, .5]) });
  for (let k = 0; k < 16; k++) { const a = k * PI / 8 + PI / 16, x = wx + Math.cos(a) * R, y = wy + Math.sin(a) * R; sp.push([x, y, wz - 1.3, x, y, wz + 1.3, .12]); gon[k % 4].push([x, y - 1.25, wz]); wb.push([x, y, wz + 1.6], [wx + Math.cos(a + PI / 16) * R, wy + Math.sin(a + PI / 16) * R, wz + 1.6]) }
  beams(g, stl, sp, true);
  mesh(g, new T.CylinderGeometry(1.1, 1.1, 4.4, 10).rotateX(PI / 2), red, wx, wy, wz); mesh(g, new T.CylinderGeometry(2, 2, .3, 5).rotateX(PI / 2), M('#ffd21f'), wx, wy, wz + 2.3);
  ['#e23b3b', '#ffd21f', '#2f8fd0', '#58b368'].forEach((c, k) => { inst(g, new T.BoxGeometry(1.7, 1.3, 1.7), M(c), gon[k]); inst(g, new T.ConeGeometry(1.35, .7, 4).rotateY(PI / 4).translate(0, 1.25, 0), M(c, { flat: true }), gon[k]) });
  inst(g, new T.SphereGeometry(.2, 5, 4), bulb, wb);
  box(g, 16, .5, 7, M('#b98f62'), wx, 0, wz);
  // tiovivo
  const cx = 15, cz = 2, st = FM('carpa', 32, 8, (x, w, h) => { x.fillStyle = '#e23b3b'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff8e8'; x.fillRect(0, 0, w / 2, h) }, { r: .7 });
  cyl(g, 6.6, 6.8, .5, 16, M('#b5894f'), cx, 0, cz); cyl(g, 1.2, 1.2, 5, 10, M('#f3d27a', { m: .6, r: .3 }), cx, .5, cz);
  const cg = new T.ConeGeometry(7.4, 3.2, 16, 1, true), cu = cg.attributes.uv; for (let i = 0; i < cu.count; i++) cu.setX(i, cu.getX(i) * 8); mesh(g, cg, st, cx, 7.1, cz);
  const vg = new T.CylinderGeometry(7.4, 7.4, .8, 16, 1, true), vu = vg.attributes.uv; for (let i = 0; i < vu.count; i++) vu.setX(i, vu.getX(i) * 8 + .5); mesh(g, vg, st, cx, 5.1, cz);
  mesh(g, new T.SphereGeometry(.45, 6, 5), M('#ffd21f', { m: .6, r: .3 }), cx, 8.9, cz);
  const hp = [], hb = [[], [], []], cbz = []; for (let k = 0; k < 10; k++) { const a = k * PI / 5, x = cx + Math.cos(a) * 5, z = cz + Math.sin(a) * 5, y = 1.5 + (k % 2) * .5; hp.push([x, .5, z]); hb[k % 3].push([x, y, z, -a]); cbz.push([cx + Math.cos(a) * 7.4, 4.75, cz + Math.sin(a) * 7.4]) }
  inst(g, new T.CylinderGeometry(.06, .06, 4.4, 5).translate(0, 2.2, 0), M('#f3d27a', { m: .6, r: .3 }), hp);
  ['#ffffff', '#c98a5a', '#3a3a3a'].forEach((c, k) => { inst(g, new T.BoxGeometry(.5, .6, 1.4), M(c), hb[k]); inst(g, new T.BoxGeometry(.36, .8, .4).rotateX(.5).translate(0, .6, .75), M(c), hb[k]); inst(g, new T.BoxGeometry(.4, .7, .9).translate(0, -.6, 0), M(c), hb[k].map(h => [h[0], h[1], h[2], h[3], 1, 1, 1.2])) });
  inst(g, new T.SphereGeometry(.2, 5, 4), bulb, cbz);
  // palacio de la risa al fondo con torrecillas de cebolla
  const fh = FM('risa', 64, 64, (x, w, h, e) => { if (!e) { ['#ff8fb1', '#ffd21f', '#7bd3e8', '#f6e9c8'].forEach((c, i) => { x.fillStyle = c; x.fillRect(i * 16, 0, 16, h) }) } x.fillStyle = e ? '#fff' : '#5a2a4a'; x.beginPath(); x.moveTo(20, h); x.lineTo(20, 34); x.arc(32, 34, 12, PI, 0); x.lineTo(44, h); x.fill() }, { glow: true });
  fbox(g, 22, 8, 7, M('#f6e9c8'), 15, 0, -24, fh, 5.5, 1, 2, 'flr'); box(g, 23, .6, 8, red, 15, 8, -24);
  [6, 24].forEach(x => { cyl(g, 1.6, 1.6, 4, 8, cream, x, 8.6, -24); mesh(g, new T.SphereGeometry(2.1, 8, 6).scale(1, 1.15, 1), M(x < 10 ? '#2f8fd0' : '#58b368', { flat: true }), x, 14.2, -24); mesh(g, new T.ConeGeometry(.7, 2.4, 6), M('#ffd21f'), x, 17.3, -24) });
  prism(g, 7.6, 3, 8, M('#ff8fb1', { flat: true }), 15, 8.6, -24, PI / 2);
  // tobogán helicoidal de rayas
  const hx = -22, hz = 9; const hg = new T.CylinderGeometry(1.8, 3, 11, 12, 1, true), hu = hg.attributes.uv; for (let i = 0; i < hu.count; i++) hu.setX(i, hu.getX(i) * 6); mesh(g, hg, st, hx, 5.5, hz);
  mesh(g, new T.ConeGeometry(2.6, 2.6, 12), M('#2f8fd0', { flat: true }), hx, 12.9, hz); cyl(g, 2.3, 2.3, .6, 12, cream, hx, 11, hz);
  const sl = []; for (let k = 0; k < 22; k++) { const a0 = k * .62, a1 = a0 + .62, r0 = 3.5 - k * .055, r1 = 3.5 - (k + 1) * .055; sl.push([hx + Math.cos(a0) * r0, 1 + k * .44, hz + Math.sin(a0) * r0, hx + Math.cos(a1) * r1, 1.44 + k * .44, hz + Math.sin(a1) * r1, .2, 1.3]) }
  beams(g, M('#ffd21f'), sl);
  flags(g, [[hx, hz, 'arcoiris', 0, 3, 14]]);
  lamps(g, [[-6, 10], [6, 10], [-26, 26], [26, 26], [3, -12], [26, -10]]);
  palms(g, [[25.5, 14, .9], [-25, -24, 1], [1, -25, .95]]);
  return g;
}

// ================= CIUDAD =================
const L = (id, block, size, solid, fn) => ({ id, block, size, solid, build(THREE) { T = THREE; return fn() } });

export default {
  id: 'sidney',
  grid: [13, 13],
  sea: 'north',
  backdrop: 'hills',
  sky: { day: ['#2f86d8', '#c9e8f7'], dusk: ['#4a3f86', '#ffb45e'], night: ['#060a1e', '#1c2b55'] },
  spawn: [6, 7],
  districts: [
    // The Rocks: almacenes y casas de arenisca junto al puerto
    { id: 'the-rocks', rect: [0, 0, 4, 2], style: { minH: 8, maxH: 16, palette: ['#d9bb8c', '#c9a877', '#e4d0a8', '#b98f62', '#a9745a'], roof: 'gable', density: 0.85, neon: false, trees: 0.3, tree: 'gum', ground: '#a69c8c' } },
    // Centro financiero: torres de cristal
    { id: 'centro', rect: [5, 0, 8, 4], style: { minH: 30, maxH: 92, palette: ['#9fb9cc', '#7f99b0', '#cbd6dd', '#5f7a93', '#dccbaa'], roof: 'flat', density: 0.95, neon: true, trees: 0.25, tree: 'plane', ground: '#8f959c' } },
    // Bondi: bloques bajos y claros de playa
    { id: 'bondi', rect: [9, 0, 12, 3], style: { minH: 6, maxH: 14, palette: ['#f6f1e4', '#ffe2b8', '#bfe3e0', '#f7c9b6', '#eadba9'], roof: 'flat', density: 0.7, neon: false, trees: 0.55, tree: 'palm', ground: '#dccfb1' } },
    // Newtown: bohemio, murales y jacarandas
    { id: 'newtown', rect: [0, 3, 4, 12], style: { minH: 7, maxH: 13, palette: ['#c9624a', '#e0a23c', '#5fa39a', '#a8577f', '#7a6bb0', '#d8cdb8'], roof: 'gable', density: 0.88, neon: true, trees: 0.45, tree: 'jacaranda', ground: '#8e8b87' } },
    // Darlinghurst y Oxford Street: el barrio del Mardi Gras
    { id: 'darlinghurst', rect: [5, 5, 8, 12], style: { minH: 9, maxH: 19, palette: ['#ead4b5', '#d98f6a', '#f1c9d0', '#b9d5c9', '#f3e4a6', '#c5a6d8'], roof: 'gable', density: 0.9, neon: true, trees: 0.5, tree: 'gum', ground: '#9b948c' }, pride: true },
    // Paddington: hileras de casas adosadas con balcones de forja
    { id: 'paddington', rect: [9, 4, 12, 12], style: { minH: 8, maxH: 12, palette: ['#f3ebd9', '#e6c9a8', '#c9d9e4', '#e9b9a7', '#d9d3be'], roof: 'gable', density: 0.85, neon: false, trees: 0.7, tree: 'plane', ground: '#a8a196' } },
  ],
  landmarks: [
    L('taylor-square', [6, 7], [1, 1], [[0, -23.6, 17.4, 12.6], [-19, -24, 21.6, 10.4], [19, -24, 21.6, 10.4], [0, 0, 11, 11, 6]], buildTaylor),
    L('opera', [6, 0], [1, 2], [[0, -8, 50, 104], [0, 50.4, 50, 12.6]], buildOpera),
    L('puente', [2, 0], [2, 1], [[-46, -4, 10.8, 30.4], [46, -4, 10.8, 30.4], [-56.5, -4, 2.4, 11.2], [56.5, -4, 2.4, 11.2], [-65, -4, 2.4, 11.2], [65, -4, 2.4, 11.2], [0, -7.5, 80, 45, 3]], buildBridge),
    L('torre', [7, 3], [1, 1], [[0, 0, 38.6, 38.6]], buildTower),
    L('playa', [10, 0], [2, 1], [[-10, -1, 4, 4], [-40, 25.6, 32, 6.6], [53, 0, 24, 7.5], [50, -19, 27.4, 14.4, 2], [39.4, -7.4, 8.4, 6.4, 2]], buildBeach),
    L('jardin', [7, 0], [2, 1], [[-3, -11, 23, 15, 1], [44, -10, 15, 15], [-26, 20, 8.4, 8.4], [-48.5, 28.8, 33, 1.1], [-15, 28.8, 22, 1.1], [15, 28.8, 22, 1.1], [48.5, 28.8, 33, 1.1], [-51, -13, 3.6, 3.6], [-50, 16.5, 3, 3], [22, -15, 3.4, 3.4], [52, 15, 3.4, 3.4], [15, 18.5, 2.6, 2.6], [58, -25.5, 7, 3.4]], buildGarden),
    L('edificio-cupula', [5, 3], [1, 1], [[0, -7, 55, 27], [0, -7, 15.4, 31], [0, 19, 5.6, 5.6], [-14, 20, 2.8, 2.8]], buildQVB),
    L('luna', [0, 0], [1, 1], [[-7.7, 21, 9.2, 2], [7.7, 21, 9.2, 2], [-11.6, 21, 5, 5], [11.6, 21, 5, 5], [-22, 21, 15.8, .6], [22, 21, 15.8, .6], [-13, -9, 16, 7], [15, 2, 13.4, 13.4], [15, -24, 22, 7], [-22, 9, 7, 7]], buildLuna),
  ],
};
