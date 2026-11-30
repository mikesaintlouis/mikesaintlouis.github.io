// Londres — Soho, Westminster, la City y el Támesis. Todo procedural; THREE llega por build(THREE).
let T = null;
const MATS = new Map(), TEX = new Map();
const PI = Math.PI;

// ---------- utilidades ----------
// material con caché (los de noche llevan su propia clave para no encender mallas diurnas)
function M(color, o = {}) {
  const k = color + JSON.stringify(o);
  if (MATS.has(k)) return MATS.get(k);
  const p = { color, roughness: o.r ?? 0.85, metalness: o.m ?? 0, flatShading: !!o.flat };
  if (o.e) { p.emissive = o.e; p.emissiveIntensity = 0 }
  if (o.op) { p.transparent = true; p.opacity = o.op; p.depthWrite = false }
  if (o.side) p.side = T.DoubleSide;
  const m = new T.MeshStandardMaterial(p); MATS.set(k, m); return m;
}
// textura de canvas en mosaico (perezosa). draw(ctx, w, h, e): e=true pinta el mapa emisivo (solo ventanas)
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
// material de fachada con ventanas que se encienden de noche
function FM(key, w, h, draw, o = {}) {
  const k = 'fm:' + key;
  if (MATS.has(k)) return MATS.get(k);
  const m = new T.MeshStandardMaterial({ map: tile(key, w, h, draw), roughness: o.r ?? 0.85, metalness: o.m ?? 0, side: o.side ? T.DoubleSide : T.FrontSide });
  if (!o.noGlow) { m.emissiveMap = tile(key, w, h, draw, true); m.emissive = new T.Color(o.glow || '#ffcf87'); m.emissiveIntensity = 0 }
  MATS.set(k, m); return m;
}
function mesh(g, geo, mat, x = 0, y = 0, z = 0, ry = 0) { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m }
// caja apoyada en y
function box(g, w, h, d, mat, x = 0, y = 0, z = 0, ry = 0) { return mesh(g, new T.BoxGeometry(w, h, d), mat, x, y + h / 2, z, ry) }
function cyl(g, rt, rb, h, seg, mat, x = 0, y = 0, z = 0, ry = 0) { return mesh(g, new T.CylinderGeometry(rt, rb, h, seg), mat, x, y + h / 2, z, ry) }
// instancias: [x,y,z, ry, sx,sy,sz, rx, rz]
function inst(g, geo, mat, list, night) {
  if (!list.length) return null;
  const m = new T.InstancedMesh(geo, mat, list.length), o = new T.Object3D();
  list.forEach((p, i) => { o.position.set(p[0], p[1], p[2]); o.rotation.set(p[7] || 0, p[3] || 0, p[8] || 0); o.scale.set(p[4] ?? 1, p[5] ?? 1, p[6] ?? 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix) });
  m.instanceMatrix.needsUpdate = true; if (night) m.userData.night = true; g.add(m); return m;
}
// repite un objeto hecho de piezas [geo, mat, x,y,z] en varios sitios [x,y,z,ry,escala]
function multi(g, parts, places) {
  parts.forEach(p => inst(g, p[0], p[1], places.map(q => {
    const s = q[4] || 1, c = Math.cos(q[3] || 0), sn = Math.sin(q[3] || 0), lx = p[2] * s, lz = p[4] * s;
    return [q[0] + lx * c + lz * sn, q[1] + p[3] * s, q[2] - lx * sn + lz * c, q[3] || 0, s, s, s];
  }), p[5]));
}
// plano de fachada con la textura repetida cols×rows
function fpl(g, w, h, cols, rows, mat, x, y, z, ry = 0) {
  const geo = new T.PlaneGeometry(w, h), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * cols, uv.getY(i) * rows);
  const m = mesh(g, geo, mat, x, y + h / 2, z, ry); if (mat.emissiveMap) m.userData.night = true; return m;
}
// caja con fachadas texturizadas en sus 4 caras (o solo en algunas: sides = 'fblr')
function fbox(g, w, h, d, base, x, y, z, fm, cf, rows, cs, sides = 'fblr', sm = fm) {
  box(g, w, h, d, base, x, y, z); const e = 0.06;
  if (sides.includes('f')) fpl(g, w, h, cf, rows, fm, x, y, z + d / 2 + e, 0);
  if (sides.includes('b')) fpl(g, w, h, cf, rows, fm, x, y, z - d / 2 - e, PI);
  if (sides.includes('r')) fpl(g, d, h, cs, rows, sm, x + w / 2 + e, y, z, PI / 2);
  if (sides.includes('l')) fpl(g, d, h, cs, rows, sm, x - w / 2 - e, y, z, -PI / 2);
}
// tejado a dos aguas (cumbrera en X) apoyado en y
function gable(g, w, h, d, mat, x, y, z, ry = 0) {
  const s = new T.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, h); s.closePath();
  const geo = new T.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); geo.translate(0, 0, -w / 2); geo.rotateY(PI / 2);
  return mesh(g, geo, mat, x, y, z, ry);
}
// plátanos de sombra londinenses [x,z,escala]
function trees(g, pts, col = '#5f9a4a') {
  inst(g, new T.CylinderGeometry(.22, .36, 4.4, 6).translate(0, 2.2, 0), M('#6b5a48'), pts.map(p => [p[0], 0, p[1], 0, p[2] || 1, p[2] || 1, p[2] || 1]));
  inst(g, new T.IcosahedronGeometry(2.9, 1).scale(1, .82, 1).translate(0, 6, 0), M(col, { flat: true, r: 1 }), pts.map(p => [p[0], 0, p[1], p[0] * 1.7, p[2] || 1, p[2] || 1, p[2] || 1]));
  inst(g, new T.IcosahedronGeometry(1.9, 1).translate(1.1, 7.6, .5), M(col === '#5f9a4a' ? '#74ad56' : col, { flat: true, r: 1 }), pts.map(p => [p[0], 0, p[1], p[1] * 2.3, p[2] || 1, p[2] || 1, p[2] || 1]));
}
// farolas victorianas negras con farol que se enciende de noche [x,z]
function lamps(g, pts) {
  const bk = M('#1d1f24', { r: .5, m: .5 });
  inst(g, new T.CylinderGeometry(.09, .16, 4.6, 6).translate(0, 2.3, 0), bk, pts.map(p => [p[0], 0, p[1]]));
  inst(g, new T.CylinderGeometry(.3, .2, .5, 6).translate(0, .25, 0), bk, pts.map(p => [p[0], 0, p[1]]));
  inst(g, new T.CylinderGeometry(.34, .2, .7, 6).translate(0, 4.95, 0), M('#fff3c4', { e: '#ffd27a', r: .4, night: 1 }), pts.map(p => [p[0], 0, p[1]]), true);
  inst(g, new T.ConeGeometry(.42, .4, 6).translate(0, 5.5, 0), bk, pts.map(p => [p[0], 0, p[1]]));
}
// cabinas rojas (sin rótulos) [x,z,ry]
function phoneBoxes(g, pts) {
  const draw = (x, w, h, e) => {
    if (!e) { x.fillStyle = '#c8102e'; x.fillRect(0, 0, w, h); x.fillStyle = '#e8e2d0'; x.fillRect(8, 6, w - 16, 9) }
    x.fillStyle = e ? '#fff' : '#2b3a44';
    for (let r = 0; r < 6; r++) for (let c = 0; c < 3; c++) x.fillRect(9 + c * 16, 22 + r * 15, 13, 12);
  };
  const fm = FM('cabina', 64, 128, draw, { r: .5 });
  pts.forEach(p => {
    const c = new T.Group(); c.position.set(p[0], 0, p[1]); c.rotation.y = p[2] || 0; g.add(c);
    fbox(c, .95, 2.3, .95, M('#c8102e', { r: .5 }), 0, 0, 0, fm, 1, 1, 1);
  });
  inst(g, new T.SphereGeometry(.7, 8, 4, 0, PI * 2, 0, PI / 2).scale(1, .3, 1).translate(0, 2.3, 0), M('#c8102e', { r: .5 }), pts.map(p => [p[0], 0, p[1], PI / 4]));
}
// autobús rojo de dos pisos, sin marcas
function bus(g, x, z, ry) {
  const b = new T.Group(); b.position.set(x, 0, z); b.rotation.y = ry; g.add(b);
  const draw = (c, w, h, e) => {
    if (!e) { c.fillStyle = '#c8102e'; c.fillRect(0, 0, w, h); c.fillStyle = '#9e0c24'; c.fillRect(0, h - 10, w, 10); c.fillStyle = '#f2ead8'; c.fillRect(0, 60, w, 3) }
    c.fillStyle = e ? '#fff' : '#27343d';
    for (let i = 0; i < 6; i++) { c.fillRect(6 + i * 42, 14, 36, 34); c.fillRect(6 + i * 42, 72, 36, 30) }
  };
  const side = FM('bus', 256, 128, draw, { r: .4 });
  const front = FM('busf', 64, 128, (c, w, h, e) => {
    if (!e) { c.fillStyle = '#c8102e'; c.fillRect(0, 0, w, h); c.fillStyle = '#111'; c.fillRect(8, 52, w - 16, 9) }
    c.fillStyle = e ? '#fff' : '#27343d'; c.fillRect(5, 12, w - 10, 34); c.fillRect(5, 66, w - 10, 34);
  }, { r: .4 });
  fbox(b, 2.5, 4.1, 10, M('#c8102e', { r: .4 }), 0, .35, 0, front, 1, 1, 1, 'fblr', side);
  inst(b, new T.CylinderGeometry(.5, .5, .35, 10).rotateZ(PI / 2), M('#1a1a1a'), [[1.2, .5, 3.2], [-1.2, .5, 3.2], [1.2, .5, -3], [-1.2, .5, -3]]);
  box(b, 2.3, .12, 9.6, M('#e6dfd0'), 0, 4.45, 0);
}
const RAINBOW = ['#e40303', '#ff8c00', '#ffed00', '#008026', '#004dff', '#750787'];
function rainbowMat() {
  return FM('arcoiris', 8, 48, (x, w, h) => RAINBOW.forEach((c, i) => { x.fillStyle = c; x.fillRect(0, i * 8, w, 8) }), { noGlow: 1, side: 1, r: .7 });
}
// ventana de guillotina sobre ladrillo (casas georgianas / pubs)
function sashDraw(wall, mortar) {
  return (x, w, h, e) => {
    if (!e) {
      x.fillStyle = wall; x.fillRect(0, 0, w, h); x.fillStyle = mortar;
      for (let r = 0; r < h; r += 8) { x.fillRect(0, r, w, 1); for (let c = (r / 8 % 2) * 8; c < w; c += 16) x.fillRect(c, r, 1, 8) }
      x.fillStyle = '#f3efe4'; x.fillRect(16, 14, 32, 58); x.fillRect(13, 72, 38, 4); x.fillRect(14, 8, 36, 6);
    }
    x.fillStyle = e ? '#fff' : '#33424d'; x.fillRect(19, 17, 12, 25); x.fillRect(33, 17, 12, 25); x.fillRect(19, 45, 12, 24); x.fillRect(33, 45, 12, 24);
  };
}
// ventanal gótico perpendicular (Parlamento, torres)
function gothicDraw(x, w, h, e) {
  if (!e) {
    x.fillStyle = '#c9ab72'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#b3945c'; x.fillRect(0, 0, 5, h); x.fillRect(w - 5, 0, 5, h); x.fillRect(0, 0, w, 6); x.fillRect(0, h - 12, w, 4);
    x.fillStyle = '#dcc28c'; x.fillRect(5, 0, 2, h); x.fillRect(0, 6, w, 2);
    x.fillStyle = '#a88a52'; for (let i = 0; i < 4; i++) x.fillRect(9 + i * 12, h - 8, 8, 8);
  }
  x.fillStyle = e ? '#fff' : '#3a3f4a';
  for (let i = 0; i < 2; i++) {
    const cx = 20 + i * 24;
    x.beginPath(); x.moveTo(cx - 8, 76); x.lineTo(cx - 8, 30); x.quadraticCurveTo(cx - 8, 16, cx, 12); x.quadraticCurveTo(cx + 8, 16, cx + 8, 30); x.lineTo(cx + 8, 76); x.closePath(); x.fill();
  }
  if (!e) { x.fillStyle = '#c9ab72'; x.fillRect(19, 12, 2, 66); x.fillRect(43, 12, 2, 66); x.fillRect(10, 46, 44, 2) }
}

// ---------- 1. Soho Square + Old Compton Street ----------
function buildSoho() {
  const g = new T.Group();
  box(g, 59, .12, 59, M('#b9b3a8'), 0, 0, 0);
  // jardín central con caminos en cruz
  cyl(g, 16.5, 16.5, .14, 28, M('#6fae55', { r: 1 }), 0, .1, 5);
  box(g, 33, .06, 2.6, M('#d8cfb8'), 0, .22, 5); box(g, 2.6, .06, 33, M('#d8cfb8'), 0, .22, 5);
  mesh(g, new T.TorusGeometry(16.5, .07, 4, 40).rotateX(PI / 2), M('#1d1f24', { m: .5, r: .5 }), 0, 1.0, 5);
  mesh(g, new T.TorusGeometry(16.1, .45, 5, 40).rotateX(PI / 2), M('#3f7d3a', { r: 1, flat: true }), 0, .4, 5);
  // caseta falso-Tudor del centro (entramado negro sobre blanco)
  const tud = FM('tudor', 64, 64, (x, w, h, e) => {
    if (!e) {
      x.fillStyle = '#f1ead9'; x.fillRect(0, 0, w, h); x.strokeStyle = '#2a211b'; x.lineWidth = 5;
      x.strokeRect(2, 2, w - 4, h - 4); x.beginPath(); x.moveTo(0, h); x.lineTo(20, 2); x.moveTo(w, h); x.lineTo(w - 20, 2); x.moveTo(0, 34); x.lineTo(w, 34); x.stroke();
    }
    x.fillStyle = e ? '#fff' : '#39465a'; x.fillRect(25, 10, 14, 18);
  });
  const hut = new T.Group(); hut.position.set(0, 0, 5); g.add(hut);
  fbox(hut, 4.6, 2.8, 4.6, M('#f1ead9'), 0, .2, 0, tud, 2, 1, 2);
  fbox(hut, 5.6, 2.2, 5.6, M('#f1ead9'), 0, 3, 0, tud, 3, 1, 3);
  box(hut, 5.9, .25, 5.9, M('#2a211b'), 0, 2.85, 0);
  mesh(hut, new T.ConeGeometry(4.5, 3.4, 4).rotateY(PI / 4), M('#8a4b32', { flat: true }), 0, 6.9, 0);
  cyl(hut, .08, .08, 1.2, 5, M('#1d1f24'), 0, 8.5, 0);
  // estatua sobre pedestal
  box(g, 1.6, 2.2, 1.6, M('#d9d3c4'), 0, .2, -5.5);
  multi(g, figure('#9a968c', '#9a968c', '#9a968c'), [[0, 2.4, -5.5, 0, 1.25]]);
  // pubs victorianos de Old Compton Street (lado norte)
  const cols = [['#1f3d2b', '#8c4a32'], ['#5b1a24', '#a9603f'], ['#1b2a4a', '#7d4630'], ['#2a2a2e', '#9a5639']];
  const brick = [0, 1, 2, 3].map(i => FM('sash' + i, 64, 88, sashDraw(cols[i][1], '#6b3a28')));
  const xs = [-21, -7, 7, 21], hs = [12.5, 14, 11.5, 13.2], gold = M('#d8b04a', { m: .7, r: .35 });
  const basket = [], flagP = [], signs = [], pots = [];
  xs.forEach((x, i) => {
    const h = hs[i], z = -23.5, front = FM('pub' + i, 256, 96, (c, w, hh, e) => {
      if (!e) {
        c.fillStyle = cols[i][0]; c.fillRect(0, 0, w, hh); c.fillStyle = '#d8b04a'; c.fillRect(6, 6, w - 12, 3); c.fillRect(6, 20, w - 12, 2);
        c.fillStyle = 'rgba(255,255,255,.14)'; for (let k = 0; k < 5; k++) c.fillRect(2 + k * 62, 26, 6, 70);
        c.fillStyle = '#d8b04a'; for (let k = 0; k < 5; k++) c.fillRect(1 + k * 62, 24, 8, 3);
      }
      c.fillStyle = e ? '#fff' : '#e9c77a';
      [12, 74, 198].forEach(wx => { c.fillRect(wx, 32, 46, 38); if (!e) { c.fillStyle = cols[i][0]; c.fillRect(wx + 22, 32, 2, 38); c.fillRect(wx, 44, 46, 2); c.fillStyle = '#e9c77a' } });
      c.fillStyle = e ? '#fff' : '#d9b25e'; c.fillRect(142, 32, 20, 18); if (!e) { c.fillStyle = '#15171a'; c.fillRect(138, 52, 28, 44); c.fillStyle = '#d8b04a'; c.fillRect(160, 72, 3, 3) }
    }, { glow: '#ffc56b' });
    box(g, 13.4, h, 9, M(cols[i][1]), x, 0, z);
    fpl(g, 13.4, 4, 1, 1, front, x, 0, z + 4.58);
    box(g, 13.8, .5, .9, M(cols[i][0]), x, 4, z + 4.7);
    fpl(g, 13.4, h - 4.5, 4, 2, brick[i], x, 4.5, z + 4.56);
    box(g, 13.8, .6, 9.4, M('#e9e2d0'), x, h, z);
    box(g, 12.6, .9, 8.2, M('#4a4d55'), x, h + .6, z);
    box(g, 1.6, 2.4, 1.1, M(cols[i][1]), x - 4.5, h + .6, z - 2);
    pots.push([x - 4.9, h + 3, z - 2], [x - 4.1, h + 3, z - 2]);
    for (let k = -1; k <= 1; k++) basket.push([x + k * 4.4 + 2.2, 3.5, z + 5.3], [x + k * 4.4 - 2.2 + (k < 0 ? 0 : 0), 3.5, z + 5.3]);
    flagP.push([x - 3.4, 8.6, z + 4.6], [x + 3.4, 8.6, z + 4.6]);
    signs.push([x + 6.1, 5.4, z + 5.4]);
    box(g, 4.2, .08, 1.6, gold, x, 4.52, z + 5.2);
  });
  inst(g, new T.CylinderGeometry(.22, .26, .8, 6), M('#b0623e'), pots);
  inst(g, new T.IcosahedronGeometry(.55, 0), M('#e0457b', { flat: true }), basket.filter((_, i) => i % 2 === 0));
  inst(g, new T.IcosahedronGeometry(.55, 0), M('#f2b632', { flat: true }), basket.filter((_, i) => i % 2 === 1));
  inst(g, new T.IcosahedronGeometry(.42, 0).translate(0, -.35, 0), M('#4f9a3f', { flat: true }), basket);
  // banderas arcoíris en mástiles inclinados + rótulos colgantes sin texto
  inst(g, new T.CylinderGeometry(.05, .05, 3.2, 5).translate(0, 1.6, 0), M('#e9e2d0'), flagP.map(p => [p[0], p[1], p[2], 0, 1, 1, 1, .9]));
  inst(g, new T.PlaneGeometry(1.5, 2.3).translate(0, -1.15, 0), rainbowMat(), flagP.map((p, i) => [p[0], p[1] + 1.95, p[2] + 2.45, PI / 2 + (i % 2 ? .25 : -.25)]));
  inst(g, new T.BoxGeometry(.1, 1.1, .9), M('#d8b04a', { m: .6, r: .4 }), signs);
  inst(g, new T.BoxGeometry(.06, .06, 1.2).translate(0, .62, -.1), M('#1d1f24'), signs);
  // guirnaldas de banderines arcoíris sobre la plaza
  const pen = [], strings = [[-27, -17, 27, -17], [-27, -11, 27, -11], [-18, 24, 18, 24]];
  strings.forEach(s => { for (let i = 0; i <= 26; i++) { const t = i / 26, sag = Math.sin(t * PI) * 1.3; pen.push([s[0] + (s[2] - s[0]) * t, 6.9 - sag, s[1] + (s[3] - s[1]) * t, 0, 1, 1, 1, 0, 0, i]) } });
  const pm = inst(g, new T.ConeGeometry(.45, .9, 3).rotateX(PI).scale(1, 1, .12), new T.MeshStandardMaterial({ roughness: .8 }), pen);
  const cc = new T.Color(); pen.forEach((p, i) => pm.setColorAt(i, cc.set(RAINBOW[p[9] % 6]))); pm.instanceColor.needsUpdate = true;
  const postPts = [[-27.5, -17], [27.5, -17], [-27.5, -11], [27.5, -11], [-18.5, 24], [18.5, 24]];
  inst(g, new T.CylinderGeometry(.09, .12, 7.2, 6).translate(0, 3.6, 0), M('#1d1f24', { m: .5, r: .5 }), postPts.map(p => [p[0], 0, p[1]]));
  // paso arcoíris pintado frente a los pubs
  RAINBOW.forEach((c, i) => box(g, 8, .04, 1, M(c, { r: .9 }), 0, .12, -17.2 + i * 1));
  trees(g, [[-12, -6, 1.1], [12, -6, 1.15], [-13, 15, 1.2], [13, 16, 1.1], [-24, 4, 1], [24, 6, 1.05], [-6, 19, .9], [7, 18.5, .95]]);
  lamps(g, [[-19, 5], [19, 5], [0, -12.5], [0, 22.5], [-12, -14], [12, -14]]);
  phoneBoxes(g, [[-25.5, -8, PI / 2], [-25.5, -6.6, PI / 2], [25.5, 20, -PI / 2]]);
  // buzón rojo de columna y bancos
  cyl(g, .32, .32, 1.35, 10, M('#c8102e', { r: .5 }), 25.5, 0, -7); cyl(g, .37, .34, .18, 10, M('#c8102e', { r: .5 }), 25.5, 1.35, -7); cyl(g, .36, .36, .2, 10, M('#1d1f24'), 25.5, 0, -7);
  const ben = [[-5, .1, 9.6, 0], [5, .1, 9.6, 0], [-5, .1, .4, PI], [5, .1, .4, PI], [-8.5, .1, 5, PI / 2], [8.5, .1, 5, -PI / 2]];
  inst(g, new T.BoxGeometry(2.2, .12, .6).translate(0, .5, 0), M('#7a5234'), ben);
  inst(g, new T.BoxGeometry(2.2, .5, .1).translate(0, .85, .3), M('#7a5234'), ben);
  inst(g, new T.BoxGeometry(2, .45, .08).translate(0, .25, 0), M('#1d1f24'), ben);
  return g;
}
// figura humana sencilla (piezas para multi): cuerpo, cabeza, sombrero
function figure(body, head, hat) {
  return [
    [new T.CylinderGeometry(.22, .3, 1.0, 6), M(body, { flat: true }), 0, 1.3, 0],
    [new T.CylinderGeometry(.24, .2, .85, 6), M(body === '#c8102e' ? '#1c1e26' : body, { flat: true }), 0, .43, 0],
    [new T.SphereGeometry(.2, 7, 5), M(head), 0, 1.98, 0],
    [new T.CylinderGeometry(.21, .23, .42, 7), M(hat, { r: 1 }), 0, 2.3, 0],
  ];
}

// ---------- 2. Parlamento y torre del reloj ----------
function clockMat() {
  return FM('reloj', 256, 256, (x, w, h, e) => {
    x.fillStyle = e ? '#000' : '#c9a646'; x.fillRect(0, 0, w, h);
    if (!e) { x.fillStyle = '#2b2a28'; x.beginPath(); x.arc(128, 128, 118, 0, 7); x.fill() }
    x.fillStyle = e ? '#fff' : '#f4efdc'; x.beginPath(); x.arc(128, 128, 108, 0, 7); x.fill();
    x.strokeStyle = '#2b2a28'; x.lineWidth = 4; x.beginPath(); x.arc(128, 128, 78, 0, 7); x.stroke(); x.beginPath(); x.arc(128, 128, 104, 0, 7); x.stroke();
    for (let i = 0; i < 12; i++) { const a = i * PI / 6; x.lineWidth = 7; x.beginPath(); x.moveTo(128 + Math.cos(a) * 80, 128 + Math.sin(a) * 80); x.lineTo(128 + Math.cos(a) * 102, 128 + Math.sin(a) * 102); x.stroke() }
    x.lineCap = 'round'; x.lineWidth = 9; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + 50, 128 - 30); x.stroke();
    x.lineWidth = 6; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 - 28, 128 - 84); x.stroke();
    x.fillStyle = e ? '#000' : '#c9a646'; x.beginPath(); x.arc(128, 128, 9, 0, 7); x.fill();
  }, { glow: '#fff1c2', r: .5 });
}
function buildParliament() {
  const g = new T.Group();
  const stone = M('#c9ab72'), stoneD = M('#b3945c'), slate = M('#4c5560', { flat: true }), gold = M('#e2b93b', { m: .8, r: .3 });
  const goth = FM('gotico', 64, 96, gothicDraw);
  box(g, 133, .12, 59, M('#bdb7aa'), 0, 0, 0);
  box(g, 128, .1, 12, M('#6fae55', { r: 1 }), 0, .1, -21);
  box(g, 110, .7, 9, M('#d5c9ab'), -2, 0, 14);           // terraza del río
  // cuerpo principal
  fbox(g, 100, 17, 17, stone, -3, 0, 0, goth, 34, 3, 6);
  box(g, 100.6, .8, 17.6, stoneD, -3, 17, 0);
  gable(g, 98, 5, 12, slate, -3, 17.8, 0);
  // pabellones salientes con torrecillas
  const pin = [], turr = [];
  [-44, -22, 16, 38].forEach(x => {
    fbox(g, 10, 21, 20, stone, x, 0, 0, goth, 3, 4, 6, 'fb');
    box(g, 10.5, .7, 20.5, stoneD, x, 21, 0);
    mesh(g, new T.ConeGeometry(7.2, 7, 4).rotateY(PI / 4).scale(1, 1, 1.9), slate, x, 25.2, 0);
    [[-5, 10], [5, 10], [-5, -10], [5, -10]].forEach(o => turr.push([x + o[0], 0, o[1]]));
  });
  inst(g, new T.CylinderGeometry(.9, .9, 25, 8).translate(0, 12.5, 0), stoneD, turr);
  inst(g, new T.ConeGeometry(1.15, 4.5, 8).translate(0, 27.2, 0), stone, turr);
  inst(g, new T.SphereGeometry(.32, 6, 5).translate(0, 29.7, 0), gold, turr);
  for (let x = -51; x <= 45; x += 3.2) { pin.push([x, 17.8, 8.6], [x, 17.8, -8.6]) }
  inst(g, new T.ConeGeometry(.42, 2.6, 4).translate(0, 1.3, 0), stoneD, pin);
  // aguja central octogonal
  cyl(g, 3.2, 3.6, 8, 8, stone, -3, 21, 0); cyl(g, 2.4, 2.8, 7, 8, stoneD, -3, 29, 0);
  mesh(g, new T.ConeGeometry(2.8, 18, 8), stone, -3, 45, 0); mesh(g, new T.SphereGeometry(.5, 6, 5), gold, -3, 54.3, 0);
  // torre Victoria (oeste)
  const vx = -58;
  fbox(g, 14, 52, 14, stone, vx, 0, 0, goth, 4, 9, 4);
  box(g, 15, 1, 15, stoneD, vx, 52, 0);
  const vt = [[-7, -7], [7, -7], [-7, 7], [7, 7]].map(o => [vx + o[0], 0, o[1]]);
  inst(g, new T.CylinderGeometry(1.5, 1.6, 58, 8).translate(0, 29, 0), stoneD, vt);
  inst(g, new T.ConeGeometry(1.8, 7, 8).translate(0, 61.5, 0), stone, vt);
  inst(g, new T.SphereGeometry(.45, 6, 5).translate(0, 65.3, 0), gold, vt);
  mesh(g, new T.ConeGeometry(8, 5, 4).rotateY(PI / 4), slate, vx, 55.5, 0);
  cyl(g, .12, .12, 12, 5, M('#e9e2d0'), vx, 57, 0);
  mesh(g, new T.PlaneGeometry(4.4, 2.6), M('#c8102e', { side: 1 }), vx + 2.3, 67.4, 0);
  // torre del reloj (este)
  const tw = new T.Group(); tw.position.set(56, 0, 2); g.add(tw);
  const shaft = FM('fuste', 64, 128, (x, w, h, e) => {
    if (!e) {
      x.fillStyle = '#c9ab72'; x.fillRect(0, 0, w, h); x.fillStyle = '#b3945c'; for (let i = 0; i < 5; i++) x.fillRect(i * 15, 0, 4, h);
      x.fillStyle = '#dcc28c'; for (let i = 0; i < 5; i++) x.fillRect(i * 15 + 4, 0, 1.5, h); x.fillStyle = '#a88a52'; x.fillRect(0, 0, w, 5); x.fillRect(0, h - 4, w, 4);
    }
    x.fillStyle = e ? '#fff' : '#3a3f4a'; for (let i = 0; i < 4; i++) x.fillRect(i * 15 + 7, 30, 5, 70);
  });
  fbox(tw, 10.5, 6, 10.5, stoneD, 0, 0, 0, goth, 3, 1, 3);
  fbox(tw, 9, 46, 9, stone, 0, 6, 0, shaft, 1, 5, 1);
  box(tw, 11, 1.2, 11, stoneD, 0, 52, 0);
  box(tw, 10.6, 10.6, 10.6, M('#c9a646'), 0, 53.2, 0);
  const cm = clockMat();
  for (let i = 0; i < 4; i++) { const a = i * PI / 2; fpl(tw, 9.6, 9.6, 1, 1, cm, Math.sin(a) * 5.36, 53.7, Math.cos(a) * 5.36, a) }
  box(tw, 11.4, 1, 11.4, stoneD, 0, 63.8, 0);
  const ct = [[-5.3, -5.3], [5.3, -5.3], [-5.3, 5.3], [5.3, 5.3]].map(o => [o[0], 0, o[1]]);
  inst(tw, new T.BoxGeometry(1.3, 13.5, 1.3).translate(0, 59, 0), stoneD, ct);
  inst(tw, new T.ConeGeometry(.95, 4, 4).rotateY(PI / 4).translate(0, 67.7, 0), gold, ct);
  // campanario, tejado de pizarra en dos tramos y linterna dorada
  fbox(tw, 9.4, 4.5, 9.4, stone, 0, 64.8, 0, FM('campanario', 64, 32, (x, w, h, e) => { if (!e) { x.fillStyle = '#c9ab72'; x.fillRect(0, 0, w, h) } x.fillStyle = e ? '#fff' : '#2c2f36'; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(4 + i * 12, h); x.lineTo(4 + i * 12, 10); x.lineTo(8 + i * 12, 4); x.lineTo(12 + i * 12, 10); x.lineTo(12 + i * 12, h); x.fill() } }, { glow: '#ffd27a' }), 1, 1, 1);
  mesh(tw, new T.CylinderGeometry(3.6, 7, 7, 4).rotateY(PI / 4), slate, 0, 72.8, 0);
  box(tw, 5.6, .5, 5.6, gold, 0, 76.3, 0);
  box(tw, 4.6, 3, 4.6, M('#3d444d'), 0, 76.8, 0);
  inst(tw, new T.BoxGeometry(.5, 3, .5).translate(0, 78.3, 0), gold, [[-2.3, 0, -2.3], [2.3, 0, -2.3], [-2.3, 0, 2.3], [2.3, 0, 2.3], [0, 0, 2.35], [0, 0, -2.35], [2.35, 0, 0], [-2.35, 0, 0]]);
  box(tw, 5.4, .45, 5.4, gold, 0, 79.8, 0);
  mesh(tw, new T.ConeGeometry(3.6, 10, 4).rotateY(PI / 4), slate, 0, 85.2, 0);
  cyl(tw, .1, .1, 3, 5, gold, 0, 90, 0); mesh(tw, new T.SphereGeometry(.55, 7, 5), gold, 0, 91.4, 0);
  mesh(tw, new T.OctahedronGeometry(.6), gold, 0, 93.2, 0);
  // terraza: farolas, pretil y árboles
  const lp = []; for (let x = -52; x <= 48; x += 12.5) lp.push([x, 17.6]);
  const tl = new T.Group(); tl.position.y = .7; g.add(tl); lamps(tl, lp);
  box(g, 110, 1, .5, stoneD, -2, .7, 18.4);
  trees(g, [[-56, -22, 1.1], [-40, -23, 1], [-24, -21, 1.15], [-8, -23, 1], [10, -21, 1.1], [26, -23, 1.05], [42, -21, 1.1], [58, -22, 1]]);
  phoneBoxes(g, [[62, 22, 0]]);
  return g;
}

// ---------- 3. Puente de las dos torres ----------
function buildBridge() {
  const g = new T.Group();
  const stone = M('#bfae8c'), stoneD = M('#a3906c'), blue = M('#58b4e0', { r: .5, m: .2 }), white = M('#f1f1ec', { r: .5 }), slate = M('#4c5560', { flat: true }), gold = M('#e2b93b', { m: .8, r: .3 });
  const goth = FM('gotico-puente', 64, 96, (x, w, h, e) => {
    if (!e) { x.fillStyle = '#bfae8c'; x.fillRect(0, 0, w, h); x.fillStyle = '#a3906c'; for (let r = 0; r < h; r += 12) x.fillRect(0, r, w, 1); x.fillRect(0, 0, w, 5); x.fillStyle = '#d6c7a6'; x.fillRect(0, 5, w, 2) }
    x.fillStyle = e ? '#fff' : '#343946';
    x.beginPath(); x.moveTo(22, 78); x.lineTo(22, 34); x.quadraticCurveTo(22, 20, 32, 14); x.quadraticCurveTo(42, 20, 42, 34); x.lineTo(42, 78); x.closePath(); x.fill();
    if (!e) { x.fillStyle = '#bfae8c'; x.fillRect(31, 14, 2, 64); x.fillRect(22, 50, 20, 2) }
  });
  // muelles a los lados y canal de agua en medio
  box(g, 21, .12, 59, M('#b4ada0'), -56, 0, 0); box(g, 21, .12, 59, M('#b4ada0'), 56, 0, 0);
  box(g, 92, .5, 59, M('#3d7fa6', { r: .15, m: .4 }), 0, -.45, 0);
  box(g, .8, 1.1, 59, stoneD, -45.6, 0, 0); box(g, .8, 1.1, 59, stoneD, 45.6, 0, 0);
  const DK = 9;   // altura del tablero
  [-1, 1].forEach(s => {
    const x = s * 16;
    // pila con tajamares
    mesh(g, new T.CylinderGeometry(9.5, 10.5, 6, 6).scale(1, 1, 1.9), stoneD, x, 3, 0);
    box(g, 15, 1, 24, stone, x, 6, 0);
    // torre
    fbox(g, 11, 30, 11, stone, x, DK, 0, goth, 2, 4, 2);
    // arco de paso de la calzada
    const arch = M('#23262d');
    [-1, 1].forEach(k => { box(g, .2, 6.5, 6, arch, x + k * 5.56, DK, 0); mesh(g, new T.CylinderGeometry(3, 3, .2, 12, 1, false, 0, PI).rotateZ(PI / 2).rotateX(-PI / 2), arch, x + k * 5.56, DK + 6.5, 0) });
    box(g, 12, .8, 12, stoneD, x, DK + 30, 0); box(g, 12, .6, 12, stoneD, x, DK + 14, 0);
    const tt = [[-5.5, -5.5], [5.5, -5.5], [-5.5, 5.5], [5.5, 5.5]].map(o => [x + o[0], 0, o[1]]);
    inst(g, new T.CylinderGeometry(1.7, 1.8, 30, 8).translate(0, DK - 2 + 17, 0), stoneD, tt);
    inst(g, new T.CylinderGeometry(1.9, 1.7, 3, 8).translate(0, DK + 31.5, 0), stone, tt);
    inst(g, new T.ConeGeometry(2, 6.5, 8).translate(0, DK + 36.2, 0), slate, tt);
    inst(g, new T.SphereGeometry(.4, 6, 5).translate(0, DK + 39.8, 0), gold, tt);
    mesh(g, new T.CylinderGeometry(1.2, 6.2, 9, 4).rotateY(PI / 4), slate, x, DK + 35.3, 0);
    box(g, 2.4, .4, 2.4, gold, x, DK + 39.8, 0);
    cyl(g, .12, .12, 4, 5, gold, x, DK + 40, 0); mesh(g, new T.OctahedronGeometry(.7), gold, x, DK + 44.5, 0);
    // báscula a medio levantar
    const leaf = new T.Group(); leaf.position.set(x - s * 5.5, DK, 0); leaf.rotation.z = s * -0.42; g.add(leaf);
    box(leaf, 10.2, .7, 10, M('#474b55'), -s * 5.1, -.7, 0);
    box(leaf, 10.2, 1.3, .35, blue, -s * 5.1, 0, 5); box(leaf, 10.2, 1.3, .35, blue, -s * 5.1, 0, -5);
    box(leaf, 10.2, .25, .45, white, -s * 5.1, 1.3, 5); box(leaf, 10.2, .25, .45, white, -s * 5.1, 1.3, -5);
    // vano lateral colgante: tablero, cadenas y péndolas
    const x0 = x + s * 5.5, x1 = s * 50, L = Math.abs(x1 - x0), xm = (x0 + x1) / 2;
    box(g, L, .9, 11, M('#474b55'), xm, DK - .9, 0);
    box(g, L, 1.1, .3, blue, xm, DK, 5.4); box(g, L, 1.1, .3, blue, xm, DK, -5.4);
    const seg = [], hang = [], N = 12;
    const P = t => { const a = [x0, DK + 26], b = [xm - s * 2, DK - 6], c = [x1, DK + 9], u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]] };
    for (let i = 0; i < N; i++) {
      const p = P(i / N), q = P((i + 1) / N), dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
      [5.4, -5.4].forEach(z => { seg.push([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, z, 0, len + .2, 1, 1, 0, ang]); seg.push([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 2.2 * Math.sin((i + .5) / N * PI), z, 0, len + .2, .5, 1, 0, ang]) });
      if (i > 0) { const hh = p[1] - DK - 1; if (hh > .5) [5.4, -5.4].forEach(z => hang.push([p[0], DK + 1, z, 0, 1, hh + 1.4 * Math.sin(i / N * PI), 1])) }
    }
    inst(g, new T.BoxGeometry(1, .7, .45), blue, seg);
    inst(g, new T.BoxGeometry(.22, 1, .22).translate(0, .5, 0), white, hang);
    // torre de estribo y rampa
    fbox(g, 8, 13, 13, stone, s * 50, 0, 0, goth, 2, 2, 3, 'fblr');
    box(g, 8.8, .7, 13.8, stoneD, s * 50, 13, 0);
    [-1, 1].forEach(k => { box(g, .2, 6, 6, arch, s * 50 + k * 4.08, DK, 0) });
    const at = [[-4, -6.5], [4, -6.5], [-4, 6.5], [4, 6.5]].map(o => [s * 50 + o[0], 0, o[1]]);
    inst(g, new T.CylinderGeometry(1.1, 1.2, 17, 8).translate(0, 8.5, 0), stoneD, at);
    inst(g, new T.ConeGeometry(1.4, 3.6, 8).translate(0, 18.8, 0), slate, at);
    mesh(g, new T.ConeGeometry(5.4, 5, 4).rotateY(PI / 4).scale(1, 1, 1.5), slate, s * 50, 16.2, 0);
    const ramp = new T.Group(); ramp.position.set(s * 53.4, DK, 0); ramp.rotation.z = -s * Math.atan2(DK, 12.5); g.add(ramp);
    box(ramp, 15.4, .8, 11, M('#474b55'), s * 7.7, -.8, 0);
    box(ramp, 15.4, 1, .3, stoneD, s * 7.7, 0, 5.4); box(ramp, 15.4, 1, .3, stoneD, s * 7.7, 0, -5.4);
  });
  // pasarelas altas
  [3.4, -3.4].forEach(z => {
    box(g, 21, 3.2, 2.6, blue, 0, DK + 24, z); box(g, 21.4, .5, 3, white, 0, DK + 27.2, z); box(g, 21.4, .4, 3, white, 0, DK + 23.7, z);
    const xs = []; for (let x = -9; x <= 9; x += 2) xs.push([x, DK + 24.1, z]);
    inst(g, new T.BoxGeometry(1.2, 2.2, 2.75), M('#dff2fb', { e: '#ffe9b0', r: .3, night: 1 }), xs, true);
  });
  // barco turístico en el canal
  const boat = new T.Group(); boat.position.set(-31, 0, 17); boat.rotation.y = .12; g.add(boat);
  mesh(boat, new T.CylinderGeometry(2.6, 2, 1.6, 6).scale(1, 1, 3.4), M('#f1f1ec'), 0, .5, 0);
  box(boat, 3.4, 1.5, 9, M('#2d5f8a', { r: .4 }), 0, 1.3, -.5); box(boat, 3.8, .2, 9.6, M('#c8102e'), 0, 2.8, -.5);
  lamps(g, [[-58, 14], [-58, -14], [58, 14], [58, -14], [-52, 24], [52, 24]]);
  trees(g, [[-61, 22, .9], [61, 22, .9], [-61, -22, .9], [61, -22, .9]]);
  return g;
}

// ---------- 4. Gran noria ----------
function buildEye() {
  const g = new T.Group();
  const white = M('#f4f6f8', { r: .4, m: .2 }), steel = M('#c9d2da', { r: .35, m: .5 });
  box(g, 59, .12, 59, M('#c2bcae'), 0, 0, 0);
  box(g, 59, .1, 14, M('#6fae55', { r: 1 }), 0, .1, -22);
  const R = 25, CY = 29.5, wheel = new T.Group(); wheel.position.set(0, CY, 4); g.add(wheel);
  mesh(wheel, new T.TorusGeometry(R, .38, 6, 64), white, 0, 0, .9); mesh(wheel, new T.TorusGeometry(R, .38, 6, 64), white, 0, 0, -.9);
  mesh(wheel, new T.TorusGeometry(R - 2, .26, 5, 64), white);
  const N = 32, zig = [], spokes = [], caps = [], mounts = [];
  for (let i = 0; i < N * 2; i++) {
    const a = i / (N * 2) * PI * 2, b = (i + 1) / (N * 2) * PI * 2, r0 = i % 2 ? R : R - 2, r1 = i % 2 ? R - 2 : R;
    const p = [Math.cos(a) * r0, Math.sin(a) * r0], q = [Math.cos(b) * r1, Math.sin(b) * r1], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    [.9, -.9].forEach(z => zig.push([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, z * .5, 0, len, 1, 1, 0, Math.atan2(q[1] - p[1], q[0] - p[0])]));
  }
  inst(wheel, new T.BoxGeometry(1, .16, .16), white, zig);
  for (let i = 0; i < N; i++) {
    const a = i / N * PI * 2 + .05;
    [1.6, -1.6].forEach(z => { spokes.push([Math.cos(a) * (R - 2) / 2, Math.sin(a) * (R - 2) / 2, z / 2 + Math.sign(z) * .15, 0, R - 2, 1, 1, 0, a]) });
    const c = Math.cos(a), sn = Math.sin(a);
    caps.push([c * (R + 2.1), sn * (R + 2.1), 0, 0, 1, 1, 1, 0, 0]); mounts.push([c * (R + 2.1), sn * (R + 2.1), 0, 0, 1, 1, 1, 0, a]);
  }
  inst(wheel, new T.BoxGeometry(1, .07, .07), steel, spokes);
  // cápsulas ovaladas de cristal con aro
  inst(wheel, new T.SphereGeometry(1.55, 10, 7).scale(1.35, 1, 1), M('#bfe3f2', { r: .15, m: .3, e: '#fff0c0', night: 1 }), caps, true);
  inst(wheel, new T.BoxGeometry(2.3, .45, 3.3).translate(0, -1.3, 0), M('#e9edf0'), caps);
  inst(wheel, new T.TorusGeometry(1.75, .14, 5, 14).rotateY(PI / 2), white, mounts);
  // buje y husillo en voladizo
  mesh(wheel, new T.CylinderGeometry(2.1, 2.1, 5, 16).rotateX(PI / 2), white); mesh(wheel, new T.CylinderGeometry(1.2, 1.2, 12, 12).rotateX(PI / 2), steel, 0, 0, -5);
  mesh(wheel, new T.CylinderGeometry(2.6, 2.6, .5, 16).rotateX(PI / 2), M('#c8102e', { r: .4 }), 0, 0, 2.6);
  // patas en A inclinadas hacia atrás y tirantes
  const hub = new T.Vector3(0, CY, -6);
  const strut = (to, r, mat) => { const d = new T.Vector3().subVectors(to, hub), len = d.length(); const m = mesh(g, new T.CylinderGeometry(r * .8, r, len, 8), mat, (hub.x + to.x) / 2, (hub.y + to.y) / 2, (hub.z + to.z) / 2); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return m };
  strut(new T.Vector3(-14, 0, -16), 1.1, white); strut(new T.Vector3(14, 0, -16), 1.1, white);
  [-9, -3, 3, 9].forEach(x => strut(new T.Vector3(x, 0, -27), .12, steel));
  box(g, 6, 1.2, 5, M('#9aa3ab'), -14, 0, -16); box(g, 6, 1.2, 5, M('#9aa3ab'), 14, 0, -16); box(g, 24, 1, 3, M('#9aa3ab'), 0, 0, -27);
  // andén de embarque y pabellón de taquillas
  box(g, 34, 1.3, 9, M('#d9dde0'), 0, 0, 5); box(g, 30, .15, 7, M('#7a5234'), 0, 1.3, 5);
  box(g, 34, 1, .15, M('#bfe3f2', { op: .5, r: .2 }), 0, 1.3, 9.4);
  [-1, 1].forEach(s => { const st = new T.Group(); st.position.set(s * 19.5, 0, 5); g.add(st); for (let i = 0; i < 4; i++) box(st, 1.2, .33 * (4 - i), 6, M('#d9dde0'), s * i * 1.2 - s * 1.2, 0, 0) });
  fbox(g, 16, 4.2, 6, M('#e9edf0'), -19, 0, -19, FM('taquilla', 64, 64, (x, w, h, e) => { if (!e) { x.fillStyle = '#e9edf0'; x.fillRect(0, 0, w, h); x.fillStyle = '#c8102e'; x.fillRect(0, 0, w, 9) } x.fillStyle = e ? '#fff' : '#4e6a7a'; x.fillRect(8, 18, 48, 36) }), 4, 1, 2);
  box(g, 17, .3, 7.4, M('#c8102e', { r: .5 }), -19, 4.2, -19);
  trees(g, [[-25, 22, 1], [-14, 23, 1.1], [14, 23, 1.05], [25, 22, 1], [22, -22, 1.1], [8, -22, .9]]);
  lamps(g, [[-26, 14], [-9, 16], [9, 16], [26, 14]]);
  phoneBoxes(g, [[26.5, 4, -PI / 2]]);
  return g;
}

// ---------- 5. Plaza de la columna y los leones ----------
function buildTrafalgar() {
  const g = new T.Group();
  const stone = M('#d8d2c4'), stoneD = M('#b8b1a2'), bronze = M('#3f3a33', { m: .5, r: .5, flat: true }), granite = M('#a59c90');
  box(g, 59, .12, 59, M('#c9c3b6'), 0, 0, 0);
  // galería con pórtico y cúpula al norte, sobre terraza
  box(g, 59, 1.6, 15, stoneD, 0, 0, -22);
  const gal = FM('galeria', 64, 96, (x, w, h, e) => {
    if (!e) { x.fillStyle = '#ddd6c6'; x.fillRect(0, 0, w, h); x.fillStyle = '#c4bcab'; x.fillRect(0, 0, w, 8); x.fillRect(0, h - 10, w, 10); x.fillStyle = '#ece6d8'; x.fillRect(4, 8, 6, h - 18); x.fillRect(54, 8, 6, h - 18) }
    x.fillStyle = e ? '#fff' : '#4b5560'; x.fillRect(22, 24, 20, 44); if (!e) { x.fillStyle = '#ece6d8'; x.fillRect(19, 18, 26, 5) }
  });
  fbox(g, 56, 9, 8, stone, 0, 1.6, -25, gal, 14, 1, 2);
  box(g, 56.8, .9, 8.8, stoneD, 0, 10.6, -25);
  box(g, 18, .5, 5, stoneD, 0, 1.6, -19.5);
  const colP = []; for (let i = 0; i < 8; i++) colP.push([-7.7 + i * 2.2, 2.1, -18]);
  inst(g, new T.CylinderGeometry(.42, .5, 7.6, 10).translate(0, 3.8, 0), stone, colP);
  inst(g, new T.BoxGeometry(1.2, .4, 1.2).translate(0, 7.8, 0), stone, colP);
  box(g, 17.6, 1, 4.6, stone, 0, 10.3, -19.4);
  gable(g, 4.6, 3, 17.6, stone, 0, 11.3, -19.4, PI / 2);
  cyl(g, 3.4, 3.4, 3.2, 12, stone, 0, 11.5, -25); mesh(g, new T.SphereGeometry(3.3, 14, 7, 0, PI * 2, 0, PI / 2), M('#8f9aa0', { r: .6 }), 0, 14.7, -25);
  cyl(g, .5, .6, 1.4, 8, stone, 0, 17.9, -25);
  [-22, 22].forEach(x => { cyl(g, 1.7, 1.7, 2, 8, stone, x, 11.5, -25); mesh(g, new T.SphereGeometry(1.7, 10, 5, 0, PI * 2, 0, PI / 2), M('#8f9aa0', { r: .6 }), x, 13.5, -25) });
  // escalinata central y balaustrada
  for (let i = 0; i < 5; i++) box(g, 20, .32 * (5 - i), 1, stone, 0, 0, -14 + i);
  [-19.75, 19.75].forEach(x => box(g, 19.5, 1, .5, stone, x, 1.6, -14.7));
  // columna: basamento, pedestal con relieves, fuste estriado, capitel y estatua
  const cz = 8;
  for (let i = 0; i < 4; i++) box(g, 13 - i * 1.6, .5, 13 - i * 1.6, granite, 0, i * .5, cz);
  box(g, 6, 5, 6, granite, 0, 2, cz); box(g, 6.8, .6, 6.8, granite, 0, 7, cz);
  for (let i = 0; i < 4; i++) { const a = i * PI / 2; mesh(g, new T.BoxGeometry(4.4, 3.2, .15), bronze, Math.sin(a) * 3.05, 4.5, cz + Math.cos(a) * 3.05, a) }
  cyl(g, 2.1, 2.4, 1.4, 12, granite, 0, 7.6, cz);
  mesh(g, new T.CylinderGeometry(1.35, 1.7, 30, 14), M('#b9b0a2', { flat: true }), 0, 24, cz);
  cyl(g, 2.4, 1.4, 2.2, 8, bronze, 0, 39, cz); box(g, 4.4, .6, 4.4, granite, 0, 41.2, cz);
  cyl(g, 1, 1.2, 1.3, 8, granite, 0, 41.8, cz);
  multi(g, [
    [new T.CylinderGeometry(.5, .62, 2.3, 6), M('#8d857a', { flat: true }), 0, 1.15, 0],
    [new T.CylinderGeometry(.58, .45, 1.7, 6), M('#8d857a', { flat: true }), 0, 3.1, 0],
    [new T.SphereGeometry(.4, 7, 5), M('#8d857a'), 0, 4.3, 0],
    [new T.SphereGeometry(.75, 8, 4, 0, PI * 2, 0, PI / 2).scale(1.35, .5, .6), M('#8d857a'), 0, 4.55, 0],
    [new T.CylinderGeometry(.14, .14, 1.6, 5).rotateZ(.5), M('#8d857a'), -.75, 3.0, 0],
  ], [[0, 43.1, cz, 0, 1]]);
  // cuatro leones de bronce sobre plintos en diagonal
  const lionPl = [[-7.5, 0, cz - 7.5, -PI * 3 / 4], [7.5, 0, cz - 7.5, PI * 3 / 4], [-7.5, 0, cz + 7.5, -PI / 4], [7.5, 0, cz + 7.5, PI / 4]];
  multi(g, [
    [new T.BoxGeometry(3, 1.5, 6.6), granite, 0, .75, 0],
    [new T.BoxGeometry(1.7, 1.25, 3.6), bronze, 0, 2.1, -.5],                       // lomo
    [new T.SphereGeometry(1, 7, 5).scale(1.05, .95, 1.2), bronze, 0, 2.2, -1.9],    // grupa
    [new T.BoxGeometry(1.6, 2, 1.3).rotateX(.25), bronze, 0, 2.55, 1.3],            // pecho
    [new T.IcosahedronGeometry(1.15, 0).scale(1, 1.1, .95), bronze, 0, 3.55, 1.45], // melena
    [new T.BoxGeometry(.85, .85, .9), bronze, 0, 3.75, 2.3],                        // cabeza
    [new T.BoxGeometry(.6, .45, .5), bronze, 0, 3.5, 2.85],                         // hocico
    [new T.BoxGeometry(.48, .45, 2.2), bronze, .55, 1.72, 2.2],                     // patas delanteras
    [new T.BoxGeometry(.48, .45, 2.2), bronze, -.55, 1.72, 2.2],
    [new T.BoxGeometry(.4, .4, 1.5), bronze, 1.0, 1.7, -1.7],
    [new T.BoxGeometry(.4, .4, 1.5), bronze, -1.0, 1.7, -1.7],
    [new T.CylinderGeometry(.1, .14, 2.2, 5).rotateX(PI / 2).rotateY(.9), bronze, .8, 1.65, -2.9],
  ], lionPl);
  // dos fuentes con vaso, taza y surtidores
  const water = M('#4fa7d6', { r: .15, m: .3 }), spray = M('#e8f6ff', { op: .55, r: .3 });
  [-17, 17].forEach(x => {
    const f = new T.Group(); f.position.set(x, 0, -3); g.add(f);
    cyl(f, 6.6, 6.9, .9, 20, stone, 0, 0, 0); cyl(f, 6, 6, .1, 20, water, 0, .85, 0);
    cyl(f, 1, 1.4, 2.2, 8, stoneD, 0, .5, 0); cyl(f, 2.8, .9, .7, 12, stone, 0, 2.7, 0); cyl(f, 2.6, 2.6, .08, 12, water, 0, 3.36, 0);
    cyl(f, .4, .6, 1.4, 8, stoneD, 0, 3.3, 0); cyl(f, 1.3, .4, .4, 10, stone, 0, 4.7, 0);
    mesh(f, new T.ConeGeometry(.5, 3.4, 8), spray, 0, 6.6, 0);
    mesh(f, new T.CylinderGeometry(2.7, 3.6, 2.4, 14, 1, true), spray, 0, 2.1, 0);
    const jets = []; for (let i = 0; i < 8; i++) { const a = i * PI / 4; jets.push([Math.cos(a) * 4.4, 1.6, Math.sin(a) * 4.4, -a, 1, 1, 1, 0, .5]) }
    inst(f, new T.ConeGeometry(.22, 2.4, 5), spray, jets);
  });
  // plintos de las esquinas; el cuarto con una escultura contemporánea arcoíris
  [[-25, 22], [25, 22], [-25, -10]].forEach((p, i) => { box(g, 3, 3.4, 4.6, granite, p[0], 0, p[1]); box(g, 3.4, .4, 5, granite, p[0], 3.4, p[1]) });
  multi(g, figure('#3f3a33', '#3f3a33', '#3f3a33'), [[-25, 3.8, 22, 0, 1.5], [25, 3.8, 22, 0, 1.5], [-25, 3.8, -10, PI / 2, 1.5]]);
  box(g, 3, 3.4, 4.6, granite, 25, 0, -10); box(g, 3.4, .4, 5, granite, 25, 3.4, -10);
  RAINBOW.forEach((c, i) => mesh(g, new T.TorusGeometry(2.3 - i * .28, .15, 5, 14, PI).rotateY(PI / 2), M(c, { r: .4 }), 25, 3.8, -10));
  lamps(g, [[-27, 8], [27, 8], [-10, 26], [10, 26], [-12, -11], [12, -11]]);
  bus(g, 0, 26.2, PI / 2);
  phoneBoxes(g, [[-27.5, 0, PI / 2], [-27.5, 1.4, PI / 2]]);
  // palomas, claro
  const pig = []; for (let i = 0; i < 14; i++) pig.push([Math.sin(i * 7.3) * 9 - 2, .2, 19 + Math.cos(i * 4.1) * 3, i * 1.3]);
  inst(g, new T.SphereGeometry(.16, 5, 4).scale(.8, .9, 1.5), M('#8d93a0'), pig);
  return g;
}

// ---------- 6. Palacio con verja y monumento dorado ----------
function buildPalace() {
  const g = new T.Group();
  const stone = M('#e6dfcc'), stoneD = M('#cbc3ad'), gold = M('#e8bf3f', { m: .85, r: .25 }), black = M('#17191d', { m: .5, r: .5 }), marble = M('#f3f1ea', { r: .6 });
  box(g, 59, .12, 59, M('#c98f78'), 0, 0, 0);            // gravilla rosada del patio y la avenida
  const pal = FM('palacio', 64, 192, (x, w, h, e) => {
    if (!e) {
      x.fillStyle = '#e6dfcc'; x.fillRect(0, 0, w, h); x.fillStyle = '#d3cbb6'; x.fillRect(0, 126, w, 66); x.fillStyle = '#c4bca6'; for (let r = 132; r < h; r += 10) x.fillRect(0, r, w, 1);
      x.fillStyle = '#f2ecdc'; x.fillRect(2, 14, 7, 112); x.fillRect(55, 14, 7, 112); x.fillStyle = '#cbc3ad'; x.fillRect(0, 0, w, 6); x.fillRect(0, 10, w, 4); x.fillRect(0, 122, w, 5);
      x.fillStyle = '#f2ecdc'; x.fillRect(17, 68, 30, 4); x.beginPath(); x.moveTo(16, 68); x.lineTo(32, 60); x.lineTo(48, 68); x.fill();
    }
    x.fillStyle = e ? '#fff' : '#48535f'; x.fillRect(22, 24, 20, 24); x.fillRect(21, 74, 22, 44); x.fillRect(22, 140, 20, 34);
    if (!e) { x.fillStyle = '#f2ecdc'; x.fillRect(31, 24, 2, 24); x.fillRect(31, 74, 2, 44); x.fillRect(21, 95, 22, 2); x.fillRect(31, 140, 2, 34) }
  });
  const Z = -22;
  fbox(g, 54, 16, 11, stone, 0, 0, Z, pal, 17, 1, 3);
  box(g, 54.6, .7, 11.6, stoneD, 0, 16, Z);
  // pabellones extremos y cuerpo central con frontón y columnas
  [-23.5, 23.5].forEach(x => { fbox(g, 9, 17.5, 13, stone, x, 0, Z + .5, pal, 3, 1, 4, 'flr'); box(g, 9.6, .8, 13.6, stoneD, x, 17.5, Z + .5); gable(g, 9, 2.2, 9, stone, x, 18.3, Z + 2.6, PI / 2) });
  fbox(g, 13, 17.5, 13, stone, 0, 0, Z + .8, pal, 4, 1, 4, 'f');
  box(g, 13.6, .8, 13.6, stoneD, 0, 17.5, Z + .8);
  gable(g, 13, 3.2, 13, stone, 0, 18.3, Z + .8, PI / 2);
  const cp = []; for (let i = 0; i < 6; i++) cp.push([-5.5 + i * 2.2, 6.2, Z + 7.6]);
  inst(g, new T.CylinderGeometry(.36, .42, 10.6, 8).translate(0, 5.3, 0), marble, cp);
  box(g, 13, .7, 1.2, stoneD, 0, 16.8, Z + 7.6);
  box(g, 12.6, .5, 2.2, stoneD, 0, 5.8, Z + 7.9); box(g, 12.6, 1, .2, marble, 0, 6.3, Z + 8.9);   // el balcón
  box(g, 6, .08, .3, M('#c8102e'), 0, 7.3, Z + 9.02); box(g, 6, 1.1, .06, M('#b01030'), 0, 6.2, Z + 9.03);
  // balaustrada de cubierta, estatuas y bandera
  const bal = []; for (let x = -26; x <= 26; x += 1.3) bal.push([x, 16.7, Z + 5.6]);
  inst(g, new T.BoxGeometry(.4, .9, .4).translate(0, .45, 0), stoneD, bal.filter(p => Math.abs(p[0]) > 7 && Math.abs(p[0]) < 19));
  cyl(g, .1, .1, 7, 5, marble, 0, 21, Z + .8);
  mesh(g, new T.PlaneGeometry(3.6, 2.2), M('#c8102e', { side: 1 }), 1.9, 26.8, Z + .8);
  // verja negra con puntas doradas, pilares con farol y puerta central
  const rail = [], pil = [];
  for (let x = -28.5; x <= 28.5; x += .75) if (Math.abs(x) > 3.6) rail.push([x, 0, -4]);
  inst(g, new T.CylinderGeometry(.05, .05, 3, 4).translate(0, 1.7, 0), black, rail);
  inst(g, new T.ConeGeometry(.12, .42, 4).translate(0, 3.4, 0), gold, rail);
  [-23, -12, 12, 23].forEach(x => { box(g, 9.5, .12, .12, black, x, 2.7, -4); box(g, 9.5, .4, .5, stoneD, x, 0, -4) });
  [-28.6, -17.5, -6.5, -3.9, 3.9, 6.5, 17.5, 28.6].forEach(x => pil.push([x, 0, -4]));
  inst(g, new T.BoxGeometry(1.4, 4.4, 1.4).translate(0, 2.2, 0), stone, pil);
  inst(g, new T.BoxGeometry(1.8, .35, 1.8).translate(0, 4.5, 0), stoneD, pil);
  inst(g, new T.CylinderGeometry(.3, .2, .8, 6).translate(0, 5.5, 0), M('#fff3c4', { e: '#ffd27a', r: .4, night: 1 }), pil, true);
  inst(g, new T.ConeGeometry(.42, .5, 6).translate(0, 6.15, 0), gold, pil);
  inst(g, new T.CylinderGeometry(.06, .06, .5, 4).translate(0, 4.9, 0), black, pil);
  // puerta: hojas negras con escudo dorado
  const gate = FM('puerta', 64, 64, (x, w, h, e) => {
    if (e) return; x.clearRect(0, 0, w, h); x.strokeStyle = '#17191d'; x.lineWidth = 2.5;
    for (let i = 3; i < w; i += 6) { x.beginPath(); x.moveTo(i, h); x.lineTo(i, 10 + Math.abs(i - 32) * .35); x.stroke() }
    x.lineWidth = 4; x.strokeRect(2, 2, w - 4, h - 2); x.beginPath(); x.moveTo(0, 44); x.lineTo(w, 44); x.stroke();
    x.fillStyle = '#e8bf3f'; x.beginPath(); x.arc(32, 26, 9, 0, 7); x.fill(); x.fillRect(26, 6, 12, 8); for (let i = 3; i < w; i += 6) x.fillRect(i - 1.5, 8 + Math.abs(i - 32) * .35, 3, 4);
  }, { noGlow: 1, side: 1, m: .4, r: .5 });
  gate.transparent = true; gate.alphaTest = .4;
  fpl(g, 3.3, 4.2, 1, 1, gate, -1.68, 0, -4); fpl(g, 3.3, 4.2, 1, 1, gate, 1.68, 0, -4);
  // garitas y guardias con casaca roja y gorro de piel
  [-9.5, 9.5].forEach(x => { box(g, 1.5, 2.6, 1.5, M('#1c1e26'), x, 0, -7); mesh(g, new T.ConeGeometry(1.25, 1, 4).rotateY(PI / 4), M('#1c1e26'), x, 3.1, -7) });
  multi(g, [...figure('#c8102e', '#e8b796', '#111114'), [new T.BoxGeometry(.5, .12, .06), M('#f3f1ea'), 0, 1.35, .26]], [[-9.5, 0, -5.6, 0, 1.05], [9.5, 0, -5.6, 0, 1.05], [-5.2, 0, -5.4, 0, 1.05], [5.2, 0, -5.4, 0, 1.05]]);
  // monumento: gradas, pedestal de mármol con figuras y Victoria alada dorada
  const mz = 15;
  cyl(g, 12.5, 12.5, .14, 28, M('#d9cfc0'), 0, .1, mz);
  cyl(g, 8, 8.4, .6, 20, marble, 0, 0, mz); cyl(g, 6.6, 7, .6, 20, marble, 0, .6, mz); cyl(g, 5.2, 5.6, .6, 20, marble, 0, 1.2, mz);
  box(g, 5, 4.4, 5, marble, 0, 1.8, mz); box(g, 5.8, .5, 5.8, marble, 0, 6.2, mz);
  cyl(g, 1.7, 2.2, 5.5, 8, marble, 0, 6.7, mz); cyl(g, 2.3, 1.7, .8, 8, marble, 0, 12.2, mz);
  // reina sedente al frente y figuras alegóricas a los lados
  multi(g, [[new T.CylinderGeometry(.5, .95, 2, 6), marble, 0, 1, 0], [new T.CylinderGeometry(.42, .5, 1.2, 6), marble, 0, 2.5, -.1], [new T.SphereGeometry(.36, 7, 5), marble, 0, 3.45, -.1]],
    [[0, 2.6, mz + 3.1, 0, 1.25], [3.1, 2.6, mz, PI / 2, 1.1], [-3.1, 2.6, mz, -PI / 2, 1.1], [0, 2.6, mz - 3.1, PI, 1.1]]);
  box(g, 2.4, .9, 1.2, marble, 0, 1.8, mz + 3.1);
  // Victoria: globo, figura, alas y brazo en alto
  mesh(g, new T.SphereGeometry(.9, 10, 7), gold, 0, 13.7, mz);
  multi(g, [
    [new T.CylinderGeometry(.3, .7, 2.2, 6), gold, 0, 1.1, 0], [new T.CylinderGeometry(.4, .3, 1.2, 6), gold, 0, 2.8, 0], [new T.SphereGeometry(.3, 7, 5), gold, 0, 3.75, 0],
    [new T.ConeGeometry(.9, 3.4, 4).scale(1, 1, .18).rotateZ(-.75), gold, 1.5, 3.5, -.25], [new T.ConeGeometry(.9, 3.4, 4).scale(1, 1, .18).rotateZ(.75), gold, -1.5, 3.5, -.25],
    [new T.CylinderGeometry(.1, .12, 1.5, 5).rotateZ(-.35), gold, .55, 3.9, .1],
  ], [[0, 14.5, mz, 0, 1.15]]);
  // figuras doradas menores en las esquinas del pedestal y parterres rojos
  multi(g, [[new T.CylinderGeometry(.25, .4, 1.3, 5), M('#5a554c', { m: .4, r: .5 }), 0, .65, 0], [new T.SphereGeometry(.24, 6, 4), M('#5a554c', { m: .4, r: .5 }), 0, 1.5, 0]], [[-6.6, 1.2, mz + 4.5, 0, 1.3], [6.6, 1.2, mz + 4.5, 0, 1.3], [-6.6, 1.2, mz - 4.5, 0, 1.3], [6.6, 1.2, mz - 4.5, 0, 1.3]]);
  [-21, 21].forEach(x => { cyl(g, 6.5, 6.5, .22, 16, M('#6fae55', { r: 1 }), x, .1, mz + 4).scale.z = 1.3; cyl(g, 4.6, 4.6, .34, 14, M('#d2283c', { r: 1, flat: true }), x, .1, mz + 4).scale.z = 1.3; cyl(g, 2, 2, .46, 10, M('#f2c230', { r: 1 }), x, .1, mz + 4) });
  lamps(g, [[-13.5, 8], [13.5, 8], [-13.5, 24], [13.5, 24]]);
  trees(g, [[-25.5, 25.5, .9], [25.5, 25.5, .9], [-26, 3, .85], [26, 3, .85]]);
  return g;
}

// ---------- 7. La City: rascacielos pepinillo + aguja de cristal ----------
function buildCity() {
  const g = new T.Group();
  box(g, 133, .12, 59, M('#b9bcc2'), 0, 0, 0);
  // pepinillo: revolución con trama de rombos y bandas oscuras en espiral
  const gt = FM('pepinillo', 128, 512, (x, w, h, e) => {
    const cw = w / 3, ch = h / 12;
    if (!e) {
      x.fillStyle = '#7fb3c9'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#24465c';     // banda en espiral: sube 4 teselas en toda la altura
      for (let k = -4; k < 4; k++) { x.beginPath(); x.moveTo(k * cw * 3 + 0, h); x.lineTo(k * cw * 3 + cw, h); x.lineTo(k * cw * 3 + cw + 12 * cw, 0); x.lineTo(k * cw * 3 + 12 * cw, 0); x.fill() }
      x.strokeStyle = '#e9f2f5'; x.lineWidth = 3;
      for (let k = -14; k < 18; k++) { x.beginPath(); x.moveTo(k * cw, h); x.lineTo(k * cw + 12 * cw, 0); x.stroke(); x.beginPath(); x.moveTo(k * cw, 0); x.lineTo(k * cw + 12 * cw, h); x.stroke() }
      x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1; for (let r = 0; r < 36; r++) { x.beginPath(); x.moveTo(0, r * h / 36); x.lineTo(w, r * h / 36); x.stroke() }
      x.fillStyle = '#1d3a4d'; x.fillRect(0, 0, w, 26); x.fillStyle = '#2b3138'; x.fillRect(0, h - 14, w, 14);
    } else {
      x.fillStyle = '#fff'; for (let r = 1; r < 34; r++) for (let c = 0; c < 6; c++) if ((r * 7 + c * 5) % 4 < 2) x.fillRect(c * w / 6 + 3, 28 + r * 13.6, w / 6 - 7, 5);
    }
  }, { r: .2, m: .5, glow: '#fff2c9' });
  const GH = 118, pts = [];
  for (let i = 0; i <= 26; i++) { const t = i / 26; const r = t < .32 ? 12 + 3 * Math.sin(t / .32 * PI / 2) : 15 * Math.pow(Math.max(0, Math.cos((t - .32) / .68 * PI / 2)), .72); pts.push(new T.Vector2(Math.max(r, .05), t * GH)) }
  const gtex = gt.map; gtex.repeat.set(6, 1); gt.emissiveMap.repeat.set(6, 1);
  const gk = mesh(g, new T.LatheGeometry(pts, 30), gt, -40, .1, 0); gk.userData.night = true;
  // base con apoyos en zigzag
  const leg = []; for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; leg.push([-40 + Math.cos(a) * 12.4, 0, Math.sin(a) * 12.4, -a, 1, 1, 1, 0, i % 2 ? .28 : -.28]) }
  inst(g, new T.BoxGeometry(.5, 7, .5).translate(0, 3.5, 0), M('#e9f2f5', { r: .4 }), leg);
  cyl(g, 16.5, 16.5, .3, 30, M('#d8dadf'), -40, .1, 0);
  // aguja de cristal: pirámide esbelta con esquirlas que no llegan a cerrarse
  const sh = FM('aguja', 64, 64, (x, w, h, e) => {
    if (!e) { const gr = x.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#6ea6c6'); gr.addColorStop(.5, '#9fd0e8'); gr.addColorStop(1, '#5b93b5'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(25,60,90,.75)'; x.fillRect(0, 0, w, 4); x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(0, 3, w, 1.5); x.fillStyle = 'rgba(40,80,110,.25)'; for (let c = 0; c < w; c += 16) x.fillRect(c, 0, 1.5, h) }
    else { x.fillStyle = '#fff'; for (let c = 0; c < 4; c++) if (c !== 1) x.fillRect(c * 16 + 3, 20, 10, 30) }
  }, { r: .12, m: .6, glow: '#fff2c9' });
  const SX = 36, SH = 196;
  const core = new T.CylinderGeometry(3.6, 26, SH - 30, 4, 1, true).rotateY(PI / 4), uv = core.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 12, uv.getY(i) * 56);
  const cm = mesh(g, core.toNonIndexed(), sh, SX, (SH - 30) / 2, 0); cm.geometry.computeVertexNormals(); cm.userData.night = true;
  const glass = M('#e4f5fc', { r: .1, m: .4, op: .62, side: 1 });
  // ocho esquirlas: planos inclinados algo separados del núcleo, de alturas distintas
  const shard = (ang, off, wb, wt, h, lean) => {
    const geo = new T.BufferGeometry(), B = 18.6 + off, tx = 1.6 + off * .6;
    const v = [-wb, 0, B, wb * .92, 0, B, wt, h, tx, -wb, 0, B, wt, h, tx, wt - 1.2 - lean, h + 6, tx];
    geo.setAttribute('position', new T.Float32BufferAttribute(v, 3)); geo.computeVertexNormals();
    const m = mesh(g, geo, glass, SX, 0, 0, ang); return m;
  };
  for (let i = 0; i < 4; i++) { shard(i * PI / 2, .5, 17.5, 1.6, SH - 8 - i * 7, .6); shard(i * PI / 2 + .05, 1.3, 8 + i * 2, 3 - i * .4, SH * .55 + i * 12, 1.5) }
  cyl(g, .2, .9, 22, 4, M('#e9f2f5', { m: .6, r: .3 }), SX, SH - 30, 0);
  inst(g, new T.BoxGeometry(5.6, .25, 5.6), M('#e9f2f5', { m: .6, r: .3 }), [[SX, SH - 28, 0, 0, 1, 1, 1], [SX, SH - 23, 0, 0, .8, 1, .8], [SX, SH - 18, 0, 0, .6, 1, .6]]);
  box(g, 40, .3, 40, M('#d8dadf'), SX, .1, 0);
  // vestíbulo acristalado y marquesina
  box(g, 26, 5, 3, M('#8fb7d9', { r: .15, m: .5, op: .8 }), SX, 0, 20.5); box(g, 30, .4, 6, M('#e9f2f5'), SX, 5, 21.5);
  // iglesia medieval de piedra entre los colosos (contraste típico de la City)
  const ch = new T.Group(); ch.position.set(-4, 0, 4); g.add(ch);
  const cst = FM('iglesia', 64, 96, gothicDraw);
  fbox(ch, 10, 8, 20, M('#c9ab72'), 0, 0, 0, cst, 2, 1, 5);
  gable(ch, 20, 4.5, 10.4, M('#4c5560', { flat: true }), 0, 8, 0, PI / 2);
  fbox(ch, 6.5, 17, 6.5, M('#c9ab72'), 0, 0, 12, cst, 1.5, 2, 1.5);
  box(ch, 7.2, .7, 7.2, M('#b3945c'), 0, 17, 12);
  inst(ch, new T.ConeGeometry(.6, 2.6, 4).translate(0, 19, 0), M('#b3945c'), [[-3.2, 0, 8.8], [3.2, 0, 8.8], [-3.2, 0, 15.2], [3.2, 0, 15.2]]);
  mesh(ch, new T.ConeGeometry(2.6, 6, 8), M('#6e9a8c', { flat: true }), 0, 20.7, 12);
  trees(g, [[-16, 22, 1], [-16, -20, 1.1], [8, -22, 1], [9, 22, 1.1], [-63, 24, .9], [-63, -24, .9], [62, 26, .9], [62, -26, .9], [-22, 2, .9]]);
  lamps(g, [[-58, 20], [-22, 24], [3, 26], [12, -14], [60, 12], [60, -12]]);
  phoneBoxes(g, [[-20, 24, 0], [-18.6, 24, 0]]);
  // escultura urbana y bancos de piedra
  mesh(g, new T.TorusKnotGeometry(1.2, .32, 48, 6), M('#d2283c', { m: .5, r: .3 }), -18, 2.6, -8); box(g, 1.6, 1, 1.6, M('#8a8f98'), -18, 0, -8);
  inst(g, new T.BoxGeometry(3, .5, .9).translate(0, .25, 0), M('#8a8f98'), [[-22, .1, -14], [-14, .1, -14], [10, .1, 14, PI / 2], [-63, .1, 0, PI / 2]]);
  return g;
}

// ---------- 8. Mercado cubierto de hierro y cristal ----------
function buildMarket() {
  const g = new T.Group();
  const stone = M('#e2d8c0'), stoneD = M('#c9bea3'), slate = M('#59626c', { flat: true }), iron = M('#2f5d50', { m: .5, r: .5 });
  // adoquinado de la piazza
  const cob = FM('adoquin', 64, 64, (x, w, h) => { x.fillStyle = '#a9a295'; x.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { x.fillStyle = ['#b5aea1', '#9e978a', '#aaa396', '#bcb5a8'][(r * 3 + c * 5 + (r * c) % 3) % 4]; x.fillRect(c * 8 + (r % 2 ? 4 : 0) + .5, r * 8 + .5, 7, 7) } }, { noGlow: 1, r: 1 });
  const fl = box(g, 59, .12, 59, M('#a9a295'), 0, 0, 0);
  const top = fpl(g, 59, 59, 14, 14, cob, 0, 0, 0); top.rotation.x = -PI / 2; top.position.y = .13;
  const Z0 = -5, L = 50, shop = FM('tienda', 64, 96, (x, w, h, e) => {
    if (!e) { x.fillStyle = '#e2d8c0'; x.fillRect(0, 0, w, h); x.fillStyle = '#c9bea3'; x.fillRect(0, 0, w, 6); x.fillRect(0, 44, w, 4) }
    x.fillStyle = e ? '#fff' : '#4d5a66'; x.fillRect(22, 14, 20, 24);
    x.fillStyle = e ? '#fff' : '#f0d9a0'; x.beginPath(); x.moveTo(12, 96); x.lineTo(12, 66); x.quadraticCurveTo(32, 46, 52, 66); x.lineTo(52, 96); x.fill();
    if (!e) { x.fillStyle = '#2f5d50'; x.fillRect(31, 56, 2, 40); x.fillRect(12, 74, 40, 2); x.fillStyle = '#f2ecdc'; x.fillRect(31, 14, 2, 24) }
  }, { glow: '#ffcf87' });
  // tres naves de piedra con tejado de pizarra
  [-16, 0, 16].forEach((dz, i) => {
    const z = Z0 + dz;
    fbox(g, L, 8, 7.4, stone, 0, 0, z, shop, 14, 1, 2);
    box(g, L + .6, .5, 8, stoneD, 0, 8, z);
    gable(g, L + .4, 2.6, 8, slate, 0, 8.5, z);
  });
  // pabellones de esquina y frontones en los testeros
  [[-1, -16], [1, -16], [-1, 16], [1, 16]].forEach(p => { const x = p[0] * (L / 2 - 3.5), z = Z0 + p[1]; fbox(g, 8, 10.5, 9, stone, x, 0, z, shop, 2, 1, 2); box(g, 8.6, .5, 9.6, stoneD, x, 10.5, z); mesh(g, new T.ConeGeometry(6.2, 2.6, 4).rotateY(PI / 4), slate, x, 12.3, z) });
  [-1, 1].forEach(s => {
    const x = s * (L / 2 + .4);
    box(g, 1.6, 10, 9, stone, x, 0, Z0); gable(g, 1.6, 2.6, 9, stone, x, 10, Z0);
    box(g, .3, 6, 4, M('#2c2f36'), x + s * .7, 0, Z0);
    mesh(g, new T.CylinderGeometry(2, 2, .3, 12, 1, false, 0, PI).rotateZ(PI / 2).rotateX(-PI / 2), M('#2c2f36'), x + s * .7, 6, Z0);
  });
  // bóvedas de hierro y cristal sobre los dos patios
  const glass = M('#bfe6dd', { r: .1, m: .3, op: .42, side: 1 }), ribs = [], lant = [];
  [-8, 8].forEach(dz => {
    const z = Z0 + dz;
    const v = mesh(g, new T.CylinderGeometry(4.5, 4.5, L - 2, 14, 1, true, 0, PI).rotateZ(PI / 2).rotateX(-PI / 2), glass, 0, 8.4, z);
    for (let x = -L / 2 + 1; x <= L / 2 - 1; x += 4) ribs.push([x, 8.4, z]);
    box(g, L - 2, .25, .25, iron, 0, 12.8, z); box(g, L - 2, .3, .3, iron, 0, 8.3, z + 4.4); box(g, L - 2, .3, .3, iron, 0, 8.3, z - 4.4);
    // linterna corrida en la clave
    box(g, L - 6, .9, 1.6, M('#d5efe8', { op: .6, r: .2 }), 0, 12.8, z); gable(g, L - 5, .7, 2.2, iron, 0, 13.7, z);
    for (let x = -20; x <= 20; x += 8) lant.push([x, 6.2, z]);
    // testeros con abanico de cristal
    [-1, 1].forEach(s => mesh(g, new T.CircleGeometry(4.5, 12, 0, PI), glass, s * (L / 2 - 1.2), 8.4, z, PI / 2));
    // suelo de losas del patio
    box(g, L - 2, .06, 8.6, M('#cfc6b2'), 0, .13, z);
  });
  inst(g, new T.TorusGeometry(4.5, .13, 4, 12, PI).rotateY(PI / 2), iron, ribs);
  inst(g, new T.SphereGeometry(.38, 8, 6), M('#fff3c4', { e: '#ffd27a', r: .4, night: 1 }), lant, true);
  inst(g, new T.CylinderGeometry(.03, .03, 2.4, 4).translate(0, 1.4, 0), iron, lant);
  // columnata toscana perimetral con cubierta
  const cols = [];
  for (let x = -L / 2 - 1; x <= L / 2 + 1.01; x += 4) { cols.push([x, 0, Z0 + 23.2], [x, 0, Z0 - 23.2]) }
  inst(g, new T.CylinderGeometry(.34, .42, 5.2, 8).translate(0, 2.6, 0), stone, cols);
  inst(g, new T.BoxGeometry(1, .3, 1).translate(0, 5.35, 0), stoneD, cols);
  [1, -1].forEach(s => { box(g, L + 3.4, .5, 4.6, stoneD, 0, 5.5, Z0 + s * 21.6); box(g, L + 3.4, .12, 4.9, slate, 0, 6, Z0 + s * 21.6) });
  // puestos de flores con toldos de rayas en la piazza sur
  const aw = (c) => FM('toldo' + c, 32, 32, (x, w, h) => { x.fillStyle = '#f6f1e4'; x.fillRect(0, 0, w, h); x.fillStyle = c; x.fillRect(0, 0, w / 2, h) }, { noGlow: 1, side: 1 });
  const fl1 = [], fl2 = [], fl3 = [];
  [[-19, '#d2283c'], [-6.5, '#2f7d5b'], [6.5, '#e08a1e'], [19, '#3b5fb0']].forEach(([x, c], i) => {
    const z = 25.4, s = new T.Group(); s.position.set(x, 0, z); g.add(s);
    box(s, 5, 1, 2.2, M('#7a5234'), 0, 0, 0);
    inst(s, new T.CylinderGeometry(.06, .06, 3.2, 5).translate(0, 1.6, 0), M('#3a3a3a'), [[-2.4, 0, -1], [2.4, 0, -1], [-2.4, 0, 1.3], [2.4, 0, 1.3]]);
    const a = fpl(s, 5.6, 3, 5, 1, aw(c), 0, 0, 0); a.rotation.x = -PI / 2 + .22; a.position.set(0, 3.25, .15);
    for (let k = 0; k < 9; k++) { const p = [x - 2 + (k % 5) * 1, 1.15 + (k > 4 ? .15 : 0), z + (k > 4 ? -.5 : .45)]; (k % 3 === 0 ? fl1 : k % 3 === 1 ? fl2 : fl3).push(p) }
  });
  inst(g, new T.IcosahedronGeometry(.4, 0), M('#e0457b', { flat: true }), fl1); inst(g, new T.IcosahedronGeometry(.4, 0), M('#f2c230', { flat: true }), fl2); inst(g, new T.IcosahedronGeometry(.4, 0), M('#9b59d0', { flat: true }), fl3);
  // banderas arcoíris colgadas bajo el pórtico sur y farolas
  const fp = []; for (let x = -20; x <= 20; x += 8) fp.push([x, 5.3, Z0 + 23.9]);
  inst(g, new T.PlaneGeometry(1.3, 2).translate(0, -1, 0), rainbowMat(), fp);
  lamps(g, [[-27.5, 22], [27.5, 22], [-27.5, -27], [27.5, -27], [-13, 28.2], [13, 28.2]]);
  phoneBoxes(g, [[28, 10, -PI / 2], [28, 11.4, -PI / 2]]);
  return g;
}

// ---------- ciudad ----------
const BRICK = ['#a9603f', '#8c4a32', '#b8734d', '#7d4630', '#c9a27c'];
export default {
  id: 'londres',
  grid: [13, 13],
  sea: 'south',
  backdrop: 'skyline',
  sky: { day: ['#8296ad', '#dfe5e8'], dusk: ['#4a4266', '#f2b08a'], night: ['#080b18', '#222a44'] },
  spawn: [6, 5],
  districts: [
    // Soho: ladrillo, pubs y neones; el barrio LGTBIQ+
    { id: 'soho', rect: [4, 4, 8, 7], pride: true, style: { minH: 12, maxH: 22, palette: ['#a9603f', '#8c4a32', '#c9a27c', '#e6dccb', '#7d4630', '#b8734d'], roof: 'flat', density: .92, neon: true, trees: .25, tree: 'plane', ground: '#8f8c88' } },
    // Camden: casas bajas de colores, mercado alternativo
    { id: 'camden', rect: [0, 0, 5, 3], style: { minH: 8, maxH: 16, palette: ['#e8553d', '#3d8fb0', '#f2c230', '#5a9a68', '#b05a9a', '#2a2a2e'], roof: 'gable', density: .82, neon: true, trees: .35, tree: 'plane', ground: '#8a8780' } },
    // la City: torres de cristal del distrito financiero
    { id: 'city', rect: [6, 0, 12, 3], style: { minH: 34, maxH: 120, palette: ['#8fb0c8', '#a9b8c6', '#6d8ba8', '#c9d3da', '#56708a'], roof: 'flat', density: .93, neon: false, trees: .2, tree: 'plane', ground: '#9a9da3' } },
    // Notting Hill: casas georgianas en tonos pastel y cerezos
    { id: 'nottinghill', rect: [0, 4, 3, 7], style: { minH: 10, maxH: 16, palette: ['#f6c9d2', '#bfe0d2', '#fbe7a8', '#c6d8f2', '#f4f0e6', '#e3c6ea'], roof: 'mansard', density: .8, neon: false, trees: .7, tree: 'cherry', ground: '#a8a59c' } },
    // Westminster: piedra clara, ministerios y parques junto al río
    { id: 'westminster', rect: [0, 8, 8, 12], style: { minH: 16, maxH: 28, palette: ['#e6dfcc', '#d8cfb6', '#c9bea3', '#efe9da', '#bfb59c'], roof: 'mansard', density: .78, neon: false, trees: .65, tree: 'plane', ground: '#b0aca0' } },
    // East End: almacenes de ladrillo, arte urbano y muelles
    { id: 'eastend', rect: [9, 4, 12, 12], style: { minH: 10, maxH: 30, palette: BRICK, roof: 'flat', density: .88, neon: true, trees: .3, tree: 'plane', ground: '#85827e' } },
  ],
  landmarks: [
    { id: 'soho-square', block: [6, 5], size: [1, 1], solid: [[0, -23.5, 56, 9.6], [0, 5, 6, 6, 9], [0, -5.5, 1.8, 1.8, 5]], build(THREE) { T = THREE; return buildSoho() } },
    { id: 'mercado', block: [8, 7], size: [1, 1], solid: [[0, -21, 50, 7.4], [0, -5, 53, 7.4], [0, 11, 50, 7.4], [-21.5, -21, 8, 9], [21.5, -21, 8, 9], [-21.5, 11, 8, 9], [21.5, 11, 8, 9]], build(THREE) { T = THREE; return buildMarket() } },
    { id: 'plaza-leones', block: [5, 9], size: [1, 1], solid: [[0, -24, 59, 11], [0, 8, 7, 7], [-17, -3, 12, 12, 2], [17, -3, 12, 12, 2], [-7.5, .5, 4, 4, 5], [7.5, .5, 4, 4, 5], [-7.5, 15.5, 4, 4, 5], [7.5, 15.5, 4, 4, 5], [0, 26.2, 10, 2.6, 5]], build(THREE) { T = THREE; return buildTrafalgar() } },
    { id: 'palacio', block: [2, 9], size: [1, 1], solid: [[0, -21.5, 56, 14], [-16.2, -4, 26, 1.4, 6], [16.2, -4, 26, 1.4, 6], [0, -4, 6.6, .6, 5], [0, 15, 11, 11]], build(THREE) { T = THREE; return buildPalace() } },
    { id: 'parlamento', block: [2, 12], size: [2, 1], solid: [[-3, 0, 100, 20], [-58, 0, 17, 17], [56, 2, 11, 11], [-2, 18.4, 110, .6, 2]], build(THREE) { T = THREE; return buildParliament() } },
    { id: 'noria', block: [6, 12], size: [1, 1], solid: [[0, 5, 36, 9, 3], [-14, -16, 6, 5], [14, -16, 6, 5], [0, -27, 24, 3], [-19, -19, 16, 6]], build(THREE) { T = THREE; return buildEye() } },
    { id: 'puente', block: [10, 12], size: [2, 1], solid: [[0, 0, 92, 59], [-56, 0, 14, 12], [56, 0, 14, 12]], build(THREE) { T = THREE; return buildBridge() } },
    { id: 'city-torres', block: [8, 1], size: [2, 1], solid: [[-40, 0, 26, 26], [36, 0, 38, 38], [-4, 4, 10, 20], [-4, 16, 6.5, 6.5]], build(THREE) { T = THREE; return buildCity() } },
  ],
};
