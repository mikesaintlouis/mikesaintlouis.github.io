// Nueva York — Greenwich Village, Midtown, el Hudson y el Bajo Manhattan. Todo procedural; THREE llega por build(THREE).
let T = null;
const MATS = new Map(), TEX = new Map();
const PI = Math.PI;
const RAINBOW = ['#e40303', '#ff8c00', '#ffed00', '#008026', '#004dff', '#750787'];

// ---------- utilidades ----------
// material con caché
function M(color, o = {}) {
  const k = color + JSON.stringify(o);
  if (MATS.has(k)) return MATS.get(k);
  const p = { color, roughness: o.r ?? 0.85, metalness: Math.min(o.m ?? 0, .45), flatShading: !!o.flat };
  if (o.e) { p.emissive = o.e; p.emissiveIntensity = o.ei ?? 0 }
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
// material con textura; por defecto con ventanas que se encienden de noche
function FM(key, w, h, draw, o = {}) {
  const k = 'fm:' + key;
  if (MATS.has(k)) return MATS.get(k);
  const m = new T.MeshStandardMaterial({ map: tile(key, w, h, draw), roughness: o.r ?? 0.85, metalness: o.m ?? 0, side: o.side ? T.DoubleSide : T.FrontSide });
  if (!o.noGlow) { m.emissiveMap = tile(key, w, h, draw, true); m.emissive = new T.Color(o.glow || '#ffcf87'); m.emissiveIntensity = 0 }
  if (o.rep) m.map.repeat.set(o.rep, o.rep);
  MATS.set(k, m); return m;
}
// fachada de 4×4 celdas con ventanas encendidas al azar (determinista). cell(ctx, x0, y0, e, lit, i, j)
const NT = 4;
function WM(key, cw, ch, cell, o = {}) {
  return FM(key, cw * NT, ch * NT, (x, w, h, e) => {
    for (let i = 0; i < NT; i++) for (let j = 0; j < NT; j++) { x.save(); x.translate(i * cw, j * ch); cell(x, e, (i * 7 + j * 5 + key.length) % 5 > 1, i, j); x.restore() }
  }, o);
}
function mesh(g, geo, mat, x = 0, y = 0, z = 0, ry = 0) { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m }
function box(g, w, h, d, mat, x = 0, y = 0, z = 0, ry = 0) { return mesh(g, new T.BoxGeometry(w, h, d), mat, x, y + h / 2, z, ry) }
function cyl(g, rt, rb, h, seg, mat, x = 0, y = 0, z = 0, ry = 0) { return mesh(g, new T.CylinderGeometry(rt, rb, h, seg), mat, x, y + h / 2, z, ry) }
// instancias: [x,y,z, ry, sx,sy,sz, rx, rz]; colors opcional (un color por instancia)
function inst(g, geo, mat, list, night, colors) {
  if (!list.length) return null;
  const m = new T.InstancedMesh(geo, mat, list.length), o = new T.Object3D(), c = new T.Color();
  list.forEach((p, i) => {
    o.position.set(p[0], p[1], p[2]); o.rotation.set(p[7] || 0, p[3] || 0, p[8] || 0); o.scale.set(p[4] ?? 1, p[5] ?? 1, p[6] ?? 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    if (colors) m.setColorAt(i, c.set(colors[i % colors.length]));
  });
  m.instanceMatrix.needsUpdate = true; if (night) m.userData.night = true; g.add(m); return m;
}
// --- geometrías ya colocadas, para fusionar en una sola malla ---
function tr(geo, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  const o = new T.Object3D(); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.updateMatrix(); return geo.applyMatrix4(o.matrix);
}
const B = (w, h, d, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) => tr(new T.BoxGeometry(w, h, d), x, y + h / 2, z, ry, rx, rz);
const C = (rt, rb, h, s, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) => tr(new T.CylinderGeometry(rt, rb, h, s), x, y + h / 2, z, ry, rx, rz);
const S = (r, x, y, z, ws = 8, hs = 6) => tr(new T.SphereGeometry(r, ws, hs), x, y, z);
function join(g, geos, mat, night) {
  let n = 0; const gs = geos.map(q => { const t = q.index ? q.toNonIndexed() : q; n += t.attributes.position.count; return t });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
  gs.forEach(q => { pos.set(q.attributes.position.array, o * 3); nor.set(q.attributes.normal.array, o * 3); if (q.attributes.uv) uv.set(q.attributes.uv.array, o * 2); o += q.attributes.position.count });
  const b = new T.BufferGeometry();
  b.setAttribute('position', new T.BufferAttribute(pos, 3)); b.setAttribute('normal', new T.BufferAttribute(nor, 3)); b.setAttribute('uv', new T.BufferAttribute(uv, 2));
  const m = new T.Mesh(b, mat); if (night) m.userData.night = true; g.add(m); return m;
}
// plano de fachada con la textura repetida cols×rows
function fpl(g, w, h, cols, rows, mat, x, y, z, ry = 0) {
  const geo = new T.PlaneGeometry(w, h), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * cols, uv.getY(i) * rows);
  const m = mesh(g, geo, mat, x, y + h / 2, z, ry); if (mat.emissiveMap) m.userData.night = true; return m;
}
// caja con fachadas de ventanas (cf/cs/rows en número de ventanas); sides = 'fblr'
function fbox(g, w, h, d, base, x, y, z, fm, cf, rows, cs, sides = 'fblr') {
  box(g, w, h, d, base, x, y, z); const e = 0.06;
  if (sides.includes('f')) fpl(g, w, h, cf / NT, rows / NT, fm, x, y, z + d / 2 + e, 0);
  if (sides.includes('b')) fpl(g, w, h, cf / NT, rows / NT, fm, x, y, z - d / 2 - e, PI);
  if (sides.includes('r')) fpl(g, d, h, cs / NT, rows / NT, fm, x + w / 2 + e, y, z, PI / 2);
  if (sides.includes('l')) fpl(g, d, h, cs / NT, rows / NT, fm, x - w / 2 - e, y, z, -PI / 2);
}
// polígono horizontal a partir de puntos [x,z]
function shapeXZ(pts) { const s = new T.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], -p[1]) : s.moveTo(p[0], -p[1])); s.closePath(); return s }
function flat(g, pts, mat, y) { return mesh(g, new T.ShapeGeometry(shapeXZ(pts)).rotateX(-PI / 2), mat, 0, y, 0) }
function prism(g, pts, h, mat, y) { return mesh(g, new T.ExtrudeGeometry(shapeXZ(pts), { depth: h, bevelEnabled: false }).rotateX(-PI / 2), mat, 0, y, 0) }

// ---------- mobiliario neoyorquino ----------
// árboles [x,z,escala]
function trees(g, pts, col = '#5c9a48', col2 = '#78b35a') {
  const P = f => pts.map(p => [p[0], 0, p[1], f * (p[0] + p[1]), p[2] || 1, p[2] || 1, p[2] || 1]);
  inst(g, new T.CylinderGeometry(.2, .34, 4.6, 6).translate(0, 2.3, 0), M('#5e4a3a'), P(0));
  inst(g, new T.IcosahedronGeometry(2.8, 1).scale(1, .85, 1).translate(0, 6.2, 0), M(col, { flat: true, r: 1 }), P(1.7));
  inst(g, new T.IcosahedronGeometry(1.9, 1).translate(1, 7.8, .5), M(col2, { flat: true, r: 1 }), P(2.3));
  inst(g, new T.BoxGeometry(1.7, .08, 1.7).translate(0, .04, 0), M('#4a3c30'), P(0));
}
// farolas de «báculo de obispo» [x,z,ry]
function lamps(g, pts) {
  const bk = M('#20242a', { r: .5, m: .4 });
  const geo = join(new T.Group(), [C(.09, .17, 5.6, 6), C(.28, .22, .6, 6), tr(new T.TorusGeometry(.55, .06, 5, 8, PI), .55, 5.6, 0), C(.05, .05, .5, 5, 1.1, 5.1, 0), tr(new T.ConeGeometry(.34, .3, 6), 1.1, 5.0, 0)], bk).geometry;
  inst(g, geo, bk, pts.map(p => [p[0], 0, p[1], p[2] || 0]));
  const c = pts.map(p => { const a = p[2] || 0; return [p[0] + Math.cos(a) * 1.1, 4.68, p[1] - Math.sin(a) * 1.1] });
  inst(g, new T.SphereGeometry(.27, 8, 6).scale(1, 1.25, 1), M('#fff3c4', { e: '#ffd27a', r: .4 }), c, true);
}
// bancos de listones [x,z,ry]
function benches(g, pts) {
  const wood = M('#8a6a45'), geo = join(new T.Group(), [B(1.9, .08, .5, 0, .45, 0), B(1.9, .5, .07, 0, .6, -.26, 0, -.18), B(.08, .45, .5, -.85, 0, 0), B(.08, .45, .5, .85, 0, 0), B(.08, .25, .08, -.95, .5, 0), B(.08, .25, .08, .95, .5, 0)], wood).geometry;
  inst(g, geo, wood, pts.map(p => [p[0], 0, p[1], p[2] || 0]));
}
// verja o barandilla por tramos [x0,z0,x1,z1]
function fence(g, segs, h = 1.25, mat = M('#1c1f24', { r: .5, m: .4 }), step = .55) {
  const rails = [], posts = [];
  segs.forEach(s => {
    const dx = s[2] - s[0], dz = s[3] - s[1], L = Math.hypot(dx, dz), a = Math.atan2(-dz, dx), n = Math.max(1, Math.round(L / step));
    rails.push([(s[0] + s[2]) / 2, h - .08, (s[1] + s[3]) / 2, a, L, 1, 1], [(s[0] + s[2]) / 2, .18, (s[1] + s[3]) / 2, a, L, 1, 1]);
    for (let i = 0; i <= n; i++) posts.push([s[0] + dx * i / n, 0, s[1] + dz * i / n, 0, 1, i % 6 ? 1 : 1.12, 1]);
  });
  inst(g, new T.BoxGeometry(1, .07, .07), mat, rails);
  inst(g, new T.BoxGeometry(.05, h, .05).translate(0, h / 2, 0), mat, posts);
}
// taxis amarillos sin marcas [x,z,ry]
function taxis(g, pts) {
  const P = pts.map(p => [p[0], 0, p[1], p[2] || 0]);
  const y = M('#f7c600', { r: .4 }), geo = join(new T.Group(), [B(1.9, .75, 4.6, 0, .35, 0), B(1.7, .12, 2.3, 0, 1.72, -.2), B(.5, .2, .9, 0, 1.84, -.2, PI / 2)], y).geometry;
  inst(g, geo, y, P);
  const k = M('#1b2530', { r: .2, m: .3 }), geo2 = join(new T.Group(), [B(1.72, .64, 2.4, 0, 1.1, -.2), C(.36, .36, 2, 10, 0, .0, 1.45, 0, 0, PI / 2), C(.36, .36, 2, 10, 0, 0, -1.45, 0, 0, PI / 2)], k).geometry;
  inst(g, geo2, k, P);
}
// depósito de agua de azotea
function waterTank(g, x, y, z, s = 1) {
  join(g, [C(1.7 * s, 1.7 * s, 3.2 * s, 10, x, y + 2.2 * s, z), B(3.2 * s, .2 * s, 3.2 * s, x, y + 2 * s, z)], M('#7b5b3f', { flat: true }));
  const leg = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(q => B(.16 * s, 2.1 * s, .16 * s, x + q[0] * 1.3 * s, y, z + q[1] * 1.3 * s));
  join(g, [...leg, tr(new T.ConeGeometry(1.85 * s, 1.1 * s, 10), x, y + 5.95 * s, z), C(1.74 * s, 1.74 * s, .12 * s, 10, x, y + 3.2 * s, z), C(1.74 * s, 1.74 * s, .12 * s, 10, x, y + 4.4 * s, z)], M('#3a3531', { flat: true }));
}
// escaleras de incendios en zigzag sobre una fachada que mira a +Z
function fireEscape(g, x, y0, z, floors, fh, w = 4.6) {
  const L = [];
  for (let i = 0; i < floors; i++) {
    const y = y0 + i * fh, sg = i % 2 ? 1 : -1;
    L.push(B(w, .08, 1.1, x, y, z + .55), B(w, .05, .05, x, y + .95, z + 1.08), B(.05, 1, 1.1, x - w / 2, y, z + .55), B(.05, 1, 1.1, x + w / 2, y, z + .55));
    for (let k = -3; k <= 3; k++) L.push(B(.04, .95, .04, x + k * w / 7, y, z + 1.08));
    if (i < floors - 1) L.push(tr(new T.BoxGeometry(Math.hypot(w * .6, fh), .07, .5), x, y + fh / 2, z + .6, 0, 0, sg * Math.atan2(fh, w * .6)));
  }
  L.push(B(.5, y0 - 2.4, .06, x + w * .3, 2.4, z + .9));
  join(g, L, M('#16181c', { r: .6, m: .3 }));
}
// persona low-poly (estatuas). pose: 0 de pie, 1 sentada, 2 brazo sobre el hombro vecino
function person(x, y, z, ry = 0, s = 1, pose = 0) {
  const L = [];
  if (pose === 1) L.push(B(.2, .5, .2, -.13, 0, .45), B(.2, .5, .2, .13, 0, .45), B(.22, .2, .55, -.13, .45, .2), B(.22, .2, .55, .13, .45, .2), C(.19, .23, .62, 6, 0, .5, 0), B(.1, .5, .1, -.29, .62, .08, 0, -.35), B(.1, .5, .1, .29, .62, .08, 0, -.35), S(.15, 0, 1.36, 0));
  else L.push(B(.2, .86, .2, -.12, 0, 0), B(.2, .86, .2, .12, 0, 0), C(.2, .22, .68, 6, 0, .86, 0), S(.15, 0, 1.75, 0), B(.1, .62, .1, -.3, .88, 0), pose === 2 ? B(.1, .6, .1, .5, 1.25, 0, 0, 0, -1.2) : B(.1, .62, .1, .3, .88, 0));
  const o = new T.Object3D(); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); o.updateMatrix(); L.forEach(q => q.applyMatrix4(o.matrix)); return L;
}
function rainbowMat() {
  return FM('arcoiris', 8, 48, (x, w, h) => RAINBOW.forEach((c, i) => { x.fillStyle = c; x.fillRect(0, i * 8, w, 8) }), { noGlow: 1, side: 1, r: .7 });
}
// atlas con 8 banderas del colectivo; flagGeo(k,…) devuelve un paño con el asta en el origen
const FLAGS = [RAINBOW, ['#5bcefa', '#f5a9b8', '#ffffff', '#f5a9b8', '#5bcefa'], ['#d60270', '#d60270', '#9b4f96', '#0038a8', '#0038a8'], ['#d52d00', '#ff9a56', '#ffffff', '#d362a4', '#a30262'], ['#ff218c', '#ffd800', '#21b1ff'], ['#fcf434', '#ffffff', '#9c59d1', '#2c2c2c'], ['#000000', '#a3a3a3', '#ffffff', '#800080'], ['#ffd800']];
function flagMat() {
  return FM('banderas', 64, 512, (x, w) => FLAGS.forEach((f, k) => {
    f.forEach((c, i) => { x.fillStyle = c; x.fillRect(0, k * 64 + i * 64 / f.length, w, 64 / f.length + 1) });
    if (k === 7) { x.strokeStyle = '#7902aa'; x.lineWidth = 6; x.beginPath(); x.arc(32, k * 64 + 32, 15, 0, 7); x.stroke() }
  }), { noGlow: 1, side: 1, r: .7 });
}
function flagGeo(k, w, h, x, y, z, ry = 0) {
  const geo = new T.PlaneGeometry(w, h, 3, 1).translate(w / 2, 0, 0), uv = geo.attributes.uv, p = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) { uv.setY(i, 1 - (k + 1) / 8 + uv.getY(i) / 8 * .98 + .001); p.setZ(i, Math.sin(p.getX(i) / w * 5) * w * .06) }
  geo.computeVertexNormals(); return tr(geo, x, y, z, ry);
}
// mástil con bandera(s)
function flagpole(g, x, z, h, ks, w = 3, ry = 0) {
  join(g, [C(.07, .11, h, 6, x, 0, z), S(.16, x, h + .1, z), C(.3, .36, .3, 8, x, 0, z)], M('#c9ced6', { r: .3, m: .7 }));
  join(g, ks.map((k, i) => flagGeo(k, w, w * .62, x, h - w * .36 - i * w * .68, z, ry)), flagMat());
}

// ---------- texturas de fachada ----------
function bricks(x, w, h, wall, mortar) {
  x.fillStyle = wall; x.fillRect(0, 0, w, h); x.fillStyle = mortar;
  for (let r = 0; r < h; r += 6) { x.fillRect(0, r, w, 1); for (let c = (r / 6 % 2) * 6; c < w; c += 12) x.fillRect(c, r, 1, 6) }
}
// ladrillo con ventana de guillotina y dintel de piedra (celda 3,2 × 3,6 m)
function brickMat(key, wall, mortar, trim = '#d9cfbb') {
  return WM(key, 64, 72, (x, e, lit) => {
    if (!e) { bricks(x, 64, 72, wall, mortar); x.fillStyle = trim; x.fillRect(15, 10, 34, 6); x.fillRect(15, 58, 34, 4); x.fillStyle = '#1e2329'; x.fillRect(18, 16, 28, 42) }
    x.fillStyle = e ? (lit ? '#fff' : '#000') : '#3a4a57'; x.fillRect(20, 18, 24, 18); x.fillRect(20, 38, 24, 18);
    if (!e) { x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(20, 18, 24, 5) }
  });
}
// escaparates de planta baja con toldo (celda ≈ 4,7 × 3,6 m)
function shopMat(key, frame, awn) {
  return WM(key, 64, 48, (x, e, lit, i) => {
    if (!e) { x.fillStyle = frame; x.fillRect(0, 0, 64, 48); x.fillStyle = awn[i % awn.length]; x.fillRect(4, 4, 56, 9); x.fillStyle = 'rgba(0,0,0,.25)'; for (let k = 4; k < 60; k += 8) x.fillRect(k, 4, 4, 9) }
    x.fillStyle = e ? '#fff' : '#33424d'; x.fillRect(6, 15, i % 2 ? 52 : 32, 26); if (!(i % 2)) { x.fillStyle = e ? '#775' : '#4a3020'; x.fillRect(42, 15, 16, 31) }
  }, { glow: '#ffd9a0' });
}
// piedra art déco de franjas verticales (celda 3 × 3,8 m)
function decoMat(key, stone, pier, spandrel) {
  return WM(key, 32, 40, (x, e, lit) => {
    if (!e) { x.fillStyle = stone; x.fillRect(0, 0, 32, 40); x.fillStyle = pier; x.fillRect(0, 0, 2, 40); x.fillStyle = spandrel; x.fillRect(8, 0, 16, 40); x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(8, 26, 16, 2) }
    x.fillStyle = e ? (lit ? '#fff' : '#000') : '#2b3948'; x.fillRect(9, 3, 14, 22);
    if (!e) { x.fillStyle = spandrel; x.fillRect(15.5, 3, 1, 22) }
  });
}
// muro cortina de vidrio
function glassMat(key, glass, mull, lit2 = '#cfe6ff') {
  return WM(key, 32, 32, (x, e, lit, i, j) => {
    if (!e) { x.fillStyle = mull; x.fillRect(0, 0, 32, 32) }
    x.fillStyle = e ? (lit && (i + j) % 2 ? '#bbb' : '#0a0a0a') : glass; x.fillRect(1.5, 1.5, 29, 29);
    if (!e) { x.fillStyle = 'rgba(255,255,255,' + (.05 + ((i + j) % 3) * .05) + ')'; x.fillRect(1.5, 1.5, 29, 12) }
  }, { r: .25, m: .5, glow: lit2 });
}
// sillares de granito (se usa con UV en metros)
function stoneMat(key, a, b) {
  return FM(key, 64, 64, (x, w, h) => {
    x.fillStyle = a; x.fillRect(0, 0, w, h);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) { x.fillStyle = (r + c) % 2 ? b : a; x.fillRect(c * 32 + (r % 2) * 16, r * 16, 31, 15); x.fillRect(c * 32 + (r % 2) * 16 - 64, r * 16, 31, 15) }
    x.fillStyle = 'rgba(0,0,0,.16)'; for (let r = 0; r < 4; r++) x.fillRect(0, r * 16 + 15, w, 1);
  }, { noGlow: 1, rep: .25, r: .95 });
}
// tablones de madera del muelle
function plankMat() {
  return FM('tablones', 64, 64, (x, w, h) => {
    const cs = ['#b08a5c', '#a57f52', '#b8936a', '#9c784c'];
    for (let i = 0; i < 8; i++) { x.fillStyle = cs[(i * 3) % 4]; x.fillRect(0, i * 8, w, 8); x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(0, i * 8, w, 1); x.fillRect((i * 23) % 64, i * 8, 1, 8) }
  }, { noGlow: 1, r: .9 });
}
function planks(g, w, d, x, y, z) {
  const geo = new T.PlaneGeometry(w, d).rotateX(-PI / 2), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 4, uv.getY(i) * d / 4);
  return mesh(g, geo, plankMat(), x, y, z);
}
// pantallas luminosas abstractas (sin texto ni marcas)
function heart(x, cx, cy, s) { x.beginPath(); x.moveTo(cx, cy + s * .9); x.bezierCurveTo(cx - s * 1.6, cy - s * .2, cx - s * .7, cy - s * 1.2, cx, cy - s * .35); x.bezierCurveTo(cx + s * .7, cy - s * 1.2, cx + s * 1.6, cy - s * .2, cx, cy + s * .9); x.fill() }
function star(x, cx, cy, r) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, q = i % 2 ? r * .42 : r; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q) } x.fill() }
function screenMat(i) {
  const k = 'pantalla' + i;
  if (MATS.has(k)) return MATS.get(k);
  const t = tile(k, 256, 160, (x, w, h) => {
    const gr = (a, b, v) => { const q = v ? x.createLinearGradient(0, 0, 0, h) : x.createLinearGradient(0, 0, w, h); q.addColorStop(0, a); q.addColorStop(1, b); x.fillStyle = q; x.fillRect(0, 0, w, h) };
    if (i === 0) { gr('#ff3d8b', '#ff9a3d'); x.fillStyle = '#fff'; heart(x, 128, 84, 46); x.fillStyle = '#ffe14d'; heart(x, 44, 40, 14); heart(x, 214, 122, 12) }
    else if (i === 1) { x.save(); x.translate(128, 80); x.rotate(-.5); RAINBOW.forEach((c, n) => { x.fillStyle = c; x.fillRect(-220, -150 + n * 50, 440, 51) }); x.restore(); x.fillStyle = 'rgba(255,255,255,.9)'; star(x, 128, 80, 44) }
    else if (i === 2) { gr('#1c2fd6', '#16b6e8', 1); x.fillStyle = '#ffe14d'; star(x, 70, 70, 46); x.fillStyle = '#fff'; x.beginPath(); x.arc(190, 100, 34, 0, 7); x.fill(); x.fillStyle = '#ff3d8b'; x.beginPath(); x.arc(190, 100, 20, 0, 7); x.fill() }
    else if (i === 3) { gr('#ffb347', '#ff5e7e', 1); x.fillStyle = '#fff3b0'; x.beginPath(); x.arc(128, 96, 44, 0, 7); x.fill(); x.fillStyle = '#3b1f5c'; [18, 40, 28, 60, 34, 76, 48, 30, 66, 44, 22, 52].forEach((b, n) => x.fillRect(n * 22, h - b - 10, 20, b + 10)) }
    else if (i === 4) { x.fillStyle = '#5a16c9'; x.fillRect(0, 0, w, h);['#ff3db5', '#ffd23d', '#3df0ff', '#ffffff', '#ff3db5'].forEach((c, n) => { x.fillStyle = c; x.beginPath(); x.arc(128, 80, 96 - n * 19, 0, 7); x.fill() }) }
    else if (i === 5) { x.fillStyle = '#f4f1e8'; x.fillRect(0, 0, w, h);[[0, 0, 96, 100, '#e4002b'], [104, 0, 152, 48, '#ffd400'], [104, 56, 70, 104, '#0050d8'], [182, 56, 74, 44, '#111'], [0, 108, 96, 52, '#ffd400'], [182, 108, 74, 52, '#e4002b']].forEach(q => { x.fillStyle = q[4]; x.fillRect(q[0], q[1], q[2], q[3]) }) }
    else if (i === 6) { x.fillStyle = '#10131c'; x.fillRect(0, 0, w, h); FLAGS[1].forEach((c, n) => { x.strokeStyle = c; x.lineWidth = 15; x.beginPath(); for (let u = 0; u <= w; u += 8) x.lineTo(u, 38 + n * 21 + Math.sin(u / 28 + n * .2) * 14); x.stroke() }) }
    else { gr('#0a0f2e', '#7a1fa0'); x.fillStyle = '#e9eef5'; x.beginPath(); x.arc(128, 86, 50, 0, 7); x.fill(); x.strokeStyle = '#7f8ea8'; x.lineWidth = 2; for (let n = -4; n <= 4; n++) { x.beginPath(); x.ellipse(128, 86, Math.abs(n) * 12.5 || 1, 50, 0, 0, 7); x.stroke(); x.beginPath(); x.moveTo(78, 86 + n * 11); x.lineTo(178, 86 + n * 11); x.stroke() } x.fillStyle = '#ffe14d';[[40, 30, 9], [215, 40, 12], [226, 128, 8], [34, 124, 10]].forEach(q => star(x, q[0], q[1], q[2])); x.fillStyle = '#c9ced6'; x.fillRect(126, 0, 4, 38) }
  });
  t.wrapS = t.wrapT = T.ClampToEdgeWrapping;
  const m = new T.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .55, roughness: .4 });
  MATS.set(k, m); return m;
}
// pantalla enmarcada; y = base. Mira a +Z girada ry
function screen(g, i, w, h, x, y, z, ry = 0) {
  const s = new T.Group(); s.position.set(x, y, z); s.rotation.y = ry; g.add(s);
  box(s, w + .5, h + .5, .3, M('#14161b', { r: .5 }), 0, -.25, -.16);
  mesh(s, new T.PlaneGeometry(w, h), screenMat(i), 0, h / 2, .02);
}

// ---------- 1. Stonewall y Christopher Park (spawn) ----------
function buildStonewall() {
  const g = new T.Group(), zf = -16.8, zc = -23.3, d = 13;
  box(g, 60, .04, 60, M('#a39d92'), 0, -.02, 0);
  box(g, 60, .05, 7.5, M('#3b3d43'), 0, -.02, -10.5);
  // paso de cebra arcoíris en Christopher Street
  mesh(g, new T.PlaneGeometry(7.3, 7.6).rotateX(-PI / 2).rotateY(PI / 2), rainbowMat(), 0, .05, -10.5);
  inst(g, new T.BoxGeometry(2.2, .02, .16), M('#e9e4d0'), [-25, -18, -11, 11, 18, 25].map(x => [x, .04, -10.5]));
  // el bar: dos casas bajas unidas, ladrillo abajo y estuco blanco arriba
  const W = 22, H = 9;
  const fac = FM('stonewall', 512, 256, (x, w, h, e) => {
    if (!e) {
      x.fillStyle = '#e8e2d3'; x.fillRect(0, 0, w, h);
      x.save(); x.translate(0, 116); bricks(x, w, 140, '#8f3d2e', '#6e2c22'); x.restore();
      x.fillStyle = '#5b241c'; x.fillRect(0, 112, w, 6); x.fillRect(254, 0, 4, h); x.fillStyle = '#3a1712'; x.fillRect(0, h - 10, w, 10);
      x.fillStyle = '#cfc8b6'; x.fillRect(0, 0, w, 8);
    }
    const glass = e ? '#fff' : '#2f3f4c', warm = e ? '#fff' : '#f2b25c';
    // planta alta: tres ventanas por casa con jardineras
    for (let k = 0; k < 6; k++) {
      const wx = 30 + k * 82 + (k > 2 ? 12 : 0);
      if (!e) { x.fillStyle = '#23272c'; x.fillRect(wx - 4, 24, 52, 70) }
      x.fillStyle = glass; x.fillRect(wx, 28, 20, 29); x.fillRect(wx + 24, 28, 20, 29); x.fillRect(wx, 60, 20, 30); x.fillRect(wx + 24, 60, 20, 30);
      if (!e) { x.fillStyle = '#2f6b3a'; x.fillRect(wx - 6, 92, 56, 9);['#e4476b', '#ffd23d', '#e4476b', '#fff'].forEach((c, n) => { x.fillStyle = c; x.fillRect(wx + n * 13, 89, 6, 5) }) }
    }
    // planta baja: puerta + gran ventanal de medio punto en cada casa
    [[0, 0], [258, 1]].forEach(([ox, f]) => {
      const dx = ox + (f ? 196 : 22), ax = ox + (f ? 92 : 158);
      if (!e) { x.fillStyle = '#e8e2d3'; x.beginPath(); x.moveTo(ax - 66, 246); x.lineTo(ax - 66, 180); x.arc(ax, 180, 66, PI, 0); x.lineTo(ax + 66, 246); x.fill() }
      x.fillStyle = warm; x.beginPath(); x.moveTo(ax - 58, 240); x.lineTo(ax - 58, 180); x.arc(ax, 180, 58, PI, 0); x.lineTo(ax + 58, 240); x.fill();
      if (!e) {
        x.strokeStyle = '#23272c'; x.lineWidth = 4; x.beginPath(); x.moveTo(ax, 122); x.lineTo(ax, 240); x.moveTo(ax - 58, 180); x.lineTo(ax + 58, 180); x.moveTo(ax - 29, 131); x.lineTo(ax - 29, 240); x.moveTo(ax + 29, 131); x.lineTo(ax + 29, 240); x.stroke();
        x.fillStyle = 'rgba(40,20,10,.45)'; x.fillRect(ax - 58, 204, 116, 36);
        x.fillStyle = '#e8e2d3'; x.fillRect(dx - 6, 138, 52, 108); x.fillStyle = '#2a1a14'; x.fillRect(dx, 144, 40, 102); x.fillStyle = '#c9a23d'; x.fillRect(dx + 31, 196, 4, 9);
      }
      x.fillStyle = warm; x.fillRect(dx + 6, 150, 28, 34);
    });
  }, { glow: '#ffc27a' });
  box(g, W, H, d, M('#8f3d2e'), 0, 0, zc); fpl(g, W, H, 1, 1, fac, 0, 0, zf + .06);
  join(g, [B(W + .5, .45, .9, 0, H, zf + .2), B(W + .2, .7, d, 0, H, zc), B(W + .3, .22, .5, 0, 4.72, zf + .2)], M('#d6cfbd'));
  // rótulo vertical de neón (sin letras), toldo y banderas
  join(g, [B(.12, 4.2, 1.1, 1.4, 4.6, zf + .9), B(.5, .08, .08, 1.4, 8.4, zf + .3, PI / 2), B(.5, .08, .08, 1.4, 5.1, zf + .3, PI / 2)], M('#17191d'));
  const neon = M('#ff5a7a', { e: '#ff2d6b', r: .3 });
  join(g, [0, 1, 2, 3, 4].flatMap(i => [B(.34, .55, .7, 1.4, 4.9 + i * .78, zf + .9), B(.38, .08, .9, 1.4, 4.78 + i * .78, zf + .9)]), neon, true);
  join(g, [B(4.6, .1, .12, -5, 4.55, zf + .12), B(4.6, .1, .12, 6.6, 4.55, zf + .12)], M('#ffb0e0', { e: '#ff5ac8', r: .3 }), true);
  const poles = [-9.6, -6.2, -2.4, 4.6, 8, 10.4];
  inst(g, new T.CylinderGeometry(.04, .04, 2.4, 5).translate(0, 1.2, 0), M('#c9ced6', { m: .6, r: .4 }), poles.map(x => [x, 5.2, zf, 0, 1, 1, 1, .95]));
  join(g, poles.map((x, i) => flagGeo([0, 0, 1, 0, 7, 0][i], 1.7, 1.1, x, 6.05, zf + 1.9, -PI / 2 + .25)), flagMat());
  // jardineras y farolillos de la puerta
  join(g, [-10.2, -7.6, 5.6, 8.2].map(x => B(.9, .7, .7, x, 0, zf + .55)), M('#3a2a22'));
  join(g, [-10.2, -7.6, 5.6, 8.2].map(x => S(.6, x, 1, zf + .55, 6, 5)), M('#3f8a45', { flat: true }));
  // vecinos: casa de ladrillo oscuro y casa de vecindad con escalera de incendios
  const bA = brickMat('ladrilloA', '#7d4630', '#5d3324'), bB = brickMat('ladrilloB', '#a85f41', '#7f432e');
  const wl = 18.8, xl = -20.4, hl = 18, hr = 21.6;
  fbox(g, wl, hl, d, M('#7d4630'), xl, 0, zc, bA, 6, 5, 4, 'frl');
  fpl(g, wl, 3.6, 1, 1 / NT, shopMat('tiendaA', '#23382c', ['#b8323a', '#2f6b5a']), xl, 0, zf + .1);
  fbox(g, wl, hr, d, M('#a85f41'), -xl, 0, zc, bB, 6, 6, 4, 'frl');
  fpl(g, wl, 3.6, 1, 1 / NT, shopMat('tiendaB', '#2a2630', ['#2d4f8a', '#d9a13a']), -xl, 0, zf + .1);
  join(g, [B(wl + .3, .7, 1, xl, hl, zf + .2), B(wl + .3, .7, 1, -xl, hr, zf + .2), B(wl, .5, d, xl, hl, zc), B(wl, .5, d, -xl, hr, zc), B(3, 2.4, 3, xl - 5, hl, zc - 2), B(2.4, 2.8, 2.4, -xl + 6, hr, zc - 3), B(1, 1.6, 1, xl + 5, hl, zc), B(.8, 2.2, .8, -xl - 4, hr, zc + 2)], M('#3d2a22'));
  fireEscape(g, -xl - 3.2, 3.9, zf + .1, 5, 3.6, 5);
  fireEscape(g, xl + 3.2, 3.9, zf + .1, 4, 3.6, 4.4);
  waterTank(g, -xl + 1, hr + .5, zc + 1, 1);
  waterTank(g, xl - 1, hl + .5, zc + 2.5, .8);
  // Christopher Park: jardín vallado con las cuatro estatuas blancas
  const oct = [[-24, -5], [24, -5], [27, -2], [27, 13], [24, 16], [-24, 16], [-27, 13], [-27, -2]];
  flat(g, oct, M('#6fa653', { r: 1 }), .05);
  flat(g, [[-2.6, -5], [2.6, -5], [2.6, 0], [9.5, 0], [9.5, 10], [2.6, 10], [2.6, 16], [-2.6, 16], [-2.6, 10], [-9.5, 10], [-9.5, 0], [-2.6, 0]], M('#b9a58c'), .08);
  fence(g, [[-24, -5, -3, -5], [3, -5, 24, -5], [24, -5, 27, -2], [27, -2, 27, 13], [27, 13, 24, 16], [24, 16, 3, 16], [-3, 16, -24, 16], [-24, 16, -27, 13], [-27, 13, -27, -2], [-27, -2, -24, -5]], 1.3);
  join(g, [[-3, -5], [3, -5], [-3, 16], [3, 16]].flatMap(p => [B(.3, 1.6, .3, p[0], 0, p[1]), S(.22, p[0], 1.75, p[1], 6, 4)]), M('#1c1f24', { m: .4, r: .5 }));
  const white = M('#f4f2ec', { r: .6, flat: true });
  join(g, [...person(-3.4, .12, 4.6, .25, 1.6, 2), ...person(-1.9, .12, 4.9, -.3, 1.6, 0), ...person(2.3, .12, 4.4, .2, 1.6, 1), ...person(3.7, .12, 4.4, -.25, 1.6, 1),
    B(3.6, .12, .9, 3, .74, 4.3), B(3.6, .7, .1, 3, .86, 3.8, 0, -.15), B(.12, .74, .9, 1.3, 0, 4.3), B(.12, .74, .9, 4.7, 0, 4.3)], white);
  // general de bronce en su pedestal, parterres y arbolado
  join(g, [B(1.8, 2.2, 1.8, 19, 0, 5), B(2.2, .3, 2.2, 19, 0, 5), B(2.1, .2, 2.1, 19, 2.2, 5)], M('#b8b2a6'));
  join(g, person(19, 2.4, 5, -PI / 2, 1.6, 0), M('#4a5a4c', { r: .5, m: .5, flat: true }));
  const beds = [[-15, 5, 7, 4], [12, 5, 4.5, 5], [-8, 13, 6, 2.4], [8, 13, 6, 2.4]];
  join(g, beds.map(b => B(b[2], .3, b[3], b[0], .05, b[1])), M('#3f7d3a', { flat: true }));
  const fl = []; beds.forEach((b, k) => { for (let i = 0; i < 16; i++) fl.push([b[0] + ((i * 37 + k * 11) % 100 / 100 - .5) * (b[2] - .6), .42, b[1] + ((i * 61 + k * 7) % 100 / 100 - .5) * (b[3] - .6)]) });
  inst(g, new T.IcosahedronGeometry(.2, 0), M('#ffffff', { flat: true }), fl, false, RAINBOW);
  trees(g, [[-21, -1, 1.1], [-22, 11, .95], [-12, 12.5, .8], [22, -1, 1], [23, 11, .9], [13, 12, .85], [-10, -2.2, .9], [9, -2.4, 1]]);
  benches(g, [[-6.5, 8.8, PI], [6.5, 8.8, PI], [-8.6, 5, PI / 2], [8.6, 3, -PI / 2], [-4.4, 12.5, PI / 2], [4.4, 12.5, -PI / 2]]);
  lamps(g, [[-4.6, -3.6, 0], [4.6, 14.6, PI], [-20, -15.5, 0], [20, -15.5, PI], [-28, 19, 0], [28, 19, PI]]);
  flagpole(g, -14.5, 9.5, 10.5, [0, 1], 3.2, .2);
  // placa conmemorativa y plaza de entrada (zona de aparición libre)
  join(g, [B(2.2, 1.1, .5, -6.5, 0, 17.6, .3), B(2.6, .25, .9, -6.5, 0, 17.6, .3)], M('#8d8a86', { flat: true }));
  mesh(g, new T.PlaneGeometry(1.7, .75), M('#b08d3c', { m: .7, r: .4 }), -6.42, .7, 17.87, .3);
  mesh(g, new T.PlaneGeometry(5.2, 9).rotateX(-PI / 2).rotateY(PI / 2), rainbowMat(), 2, .03, 22);
  return g;
}

// ---------- 2. Arco y fuente de Washington Square ----------
function buildArch() {
  const g = new T.Group(), za = -19, mar = M('#efeadf', { r: .7 }), mar2 = M('#ded7c8', { r: .75 });
  box(g, 60, .04, 60, M('#b9b2a5'), 0, -.02, 0);
  // parterres en las esquinas y plaza circular
  const q = (sx, sz) => [[sx * 29.5, sz * 29.5], [sx * 9, sz * 29.5], [sx * 9, sz * 22], [sx * 20, sz * 12], [sx * 29.5, sz * 12]];
  [[-1, 1], [1, 1]].forEach(s => flat(g, q(s[0], s[1]), M('#6fa653', { r: 1 }), .05));
  flat(g, [[-29.5, -29.5], [-13, -29.5], [-13, -8], [-20, -2], [-29.5, -2]], M('#6fa653', { r: 1 }), .05);
  flat(g, [[29.5, -29.5], [13, -29.5], [13, -8], [20, -2], [29.5, -2]], M('#6fa653', { r: 1 }), .05);
  mesh(g, new T.RingGeometry(12.6, 15.5, 40).rotateX(-PI / 2), M('#a59d8e'), 0, .04, 6);
  // arco de mármol: dos pilas, vano de medio punto, friso, cornisa y ático
  const s = new T.Shape(); s.moveTo(-9.6, 0); s.lineTo(9.6, 0); s.lineTo(9.6, 18.6); s.lineTo(-9.6, 18.6); s.closePath();
  const h = new T.Path(); h.moveTo(-4.6, 0); h.lineTo(-4.6, 9.2); h.absarc(0, 9.2, 4.6, PI, 0, true); h.lineTo(4.6, 0); h.closePath(); s.holes.push(h);
  mesh(g, new T.ExtrudeGeometry(s, { depth: 5.6, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -2.8), mar, 0, 0, za);
  join(g, [B(5.5, 1.3, 6.2, -7.1, 0, za), B(5.5, 1.3, 6.2, 7.1, 0, za), B(5.3, .5, 6, -7.1, 8.9, za), B(5.3, .5, 6, 7.1, 8.9, za),
    B(19.6, .5, 6, 0, 15.2, za), B(20.6, .7, 6.8, 0, 18.6, za), B(21.4, .35, 7.4, 0, 19.3, za), B(19, 3.2, 5.6, 0, 19.65, za), B(19.8, .5, 6.2, 0, 22.85, za),
    B(1.3, 1.9, 6.2, 0, 13.4, za), ...[-1, 1].flatMap(k => [tr(new T.TorusGeometry(4.85, .32, 6, 18, PI), 0, 9.2, za + k * 2.85), B(3.2, 1.1, 1.4, k * 7.1, 1.3, za + 3.3), B(3.2, 1.1, 1.4, k * 7.1, 1.3, za - 3.3)])], mar2);
  // paneles del ático, casetones del friso y relieves
  join(g, [B(11, 1.9, .2, 0, 20.3, za + 2.82), B(11, 1.9, .2, 0, 20.3, za - 2.82), ...[-1, 1].flatMap(k => [B(3, 1.9, .2, k * 7.6, 20.3, za + 2.82), B(3, 5, .2, k * 7.1, 9.8, za + 2.82), B(3, 5, .2, k * 7.1, 9.8, za - 2.82)])], M('#cfc7b6', { r: .8 }));
  const ros = []; for (let i = 0; i < 13; i++) ros.push([-9 + i * 1.5, 17.15, za + 2.86, 0, 1, 1, 1, PI / 2], [-9 + i * 1.5, 17.15, za - 2.86, 0, 1, 1, 1, PI / 2]);
  inst(g, new T.CylinderGeometry(.36, .36, .14, 8), mar2, ros);
  // estatuas de las pilas y águila de la clave
  join(g, [...person(-7.1, 2.4, za + 3.35, 0, 2.3, 0), ...person(7.1, 2.4, za + 3.35, 0, 2.3, 0), ...person(-7.1, 2.4, za - 3.35, PI, 2.3, 0), ...person(7.1, 2.4, za - 3.35, PI, 2.3, 0),
    B(.9, 1, .7, 0, 14.6, za + 3.1), B(2.6, .5, .3, -1.4, 15.2, za + 3.15, 0, 0, .35), B(2.6, .5, .3, 1.4, 15.2, za + 3.15, 0, 0, -.35), S(.4, 0, 15.9, za + 3.2, 6, 5)], M('#f7f4ec', { r: .6, flat: true }));
  // fuente: vaso circular escalonado con surtidor central
  const fz = 6, gr = M('#c9c2b4', { r: .8 });
  join(g, [C(12.4, 12.6, .3, 40, 0, 0, fz), C(11.2, 11.6, .9, 40, 0, 0, fz), C(1.8, 2.2, 1.3, 12, 0, 0, fz), C(1.1, 1.4, .5, 12, 0, 1.3, fz)], gr);
  cyl(g, 10.5, 10.5, .2, 40, M('#4aa6d8', { r: .15, m: .2, e: '#1c5f8a', ei: .15 }), 0, .78, fz);
  const wat = M('#e6f6ff', { op: .7, r: .2, e: '#bfe6ff', ei: .25 });
  join(g, [tr(new T.ConeGeometry(.9, 9, 8), 0, 6.2, fz), tr(new T.ConeGeometry(1.8, 3.4, 8), 0, 3.3, fz), C(2.6, .6, .3, 10, 0, .95, fz),
    ...Array.from({ length: 10 }, (_, i) => { const a = i / 10 * PI * 2; return tr(new T.ConeGeometry(.35, 3.6, 5), Math.cos(a) * 7.4, 2.3, fz + Math.sin(a) * 7.4, -a, 0, .5) })], wat);
  // arbolado, bancos en corro, farolas, mesas de ajedrez y un carrito
  trees(g, [[-25, -25, 1.2], [-17, -18, 1], [-25, -9, 1.05], [25, -25, 1.15], [17, -17, .95], [25, -10, 1.1], [-25, 17, 1], [-15, 25, 1.1], [-24, 26, .9], [25, 18, 1.05], [15, 25, 1], [24, 26.5, .85]], '#5c9a48', '#86b85a');
  benches(g, Array.from({ length: 10 }, (_, i) => { const a = (i + .5) / 10 * PI * 2; return [Math.sin(a) * 16.6, fz + Math.cos(a) * 16.6, a + PI] }).filter(p => p[1] > -9.5));
  lamps(g, [[-11.5, -12, 0], [11.5, -12, PI], [-19, 4, 0], [19, 4, PI], [-9, 25, 0], [9, 25, PI]]);
  const tb = [[-24, 4], [-24, 8], [-21, 6], [24, 4], [24, 8], [21, 6]];
  inst(g, join(new T.Group(), [C(.6, .6, .08, 8, 0, .75, 0), C(.08, .12, .75, 6), C(.24, .24, .45, 6, -.95, 0, 0), C(.24, .24, .45, 6, .95, 0, 0)], gr).geometry, M('#8d8a86', { flat: true }), tb.map(p => [p[0], 0, p[1], p[0]]));
  const cart = new T.Group(); cart.position.set(12, 0, -5.5); cart.rotation.y = -.5; g.add(cart);
  join(cart, [B(2.1, 1, 1.1, 0, .45, 0), C(.04, .04, 2.3, 5, 0, 1.4, 0)], M('#c9ced6', { m: .7, r: .35 }));
  join(cart, [C(.3, .3, .1, 8, -.8, .0, .6, 0, PI / 2), C(.3, .3, .1, 8, .8, 0, .6, 0, PI / 2)], M('#22252a'));
  const um = new T.ConeGeometry(1.7, .7, 8).translate(0, 3.6, 0); mesh(cart, um, FM('sombrilla', 32, 8, (x, w, h) => { for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? '#ffd23d' : '#2d6fd6'; x.fillRect(i * 8, 0, 8, h) } }, { noGlow: 1 }));
  return g;
}

// ---------- 3. Rascacielos art déco: la gran aguja y la corona de acero ----------
function buildDeco() {
  const g = new T.Group();
  box(g, 134, .04, 60, M('#a8a49b'), 0, -.02, 0);
  // --- torre de piedra caliza con retranqueos y antena ---
  const e = new T.Group(); e.position.x = -34; g.add(e);
  const st = M('#d9d2c2'), dm = decoMat('decoA', '#d9d2c2', '#c4bcab', '#8f9193');
  const tier = (w, d, y0, y1, x = 0) => fbox(e, w, y1 - y0, d, st, x, y0, 0, dm, Math.round(w / 3), Math.round((y1 - y0) / 3.8), Math.round(d / 3));
  tier(44, 30, 0, 17); tier(38, 25, 17, 33);
  tier(33, 14, 33, 88); tier(21, 23, 33, 100); tier(26, 19, 33, 118); tier(21, 15.5, 118, 127);
  join(e, [B(44.6, .7, 30.6, 0, 17, 0), B(38.5, .6, 25.5, 0, 33, 0), B(33.4, .6, 14.4, 0, 88, 0), B(21.4, .6, 23.4, 0, 100, 0), B(26.5, .7, 19.5, 0, 118, 0), B(21.5, .6, 16, 0, 127, 0),
    B(9, 12, 1.2, 0, 0, 15), B(10.5, .8, 2.2, 0, 12, 15.3), ...[-1, 1].map(k => B(1.4, 15, 1.6, k * 5.4, 0, 15.2))], M('#c9c1b0'));
  fpl(e, 6.4, 10.6, 1, 1, FM('portal', 32, 64, (x, w, h, n) => { x.fillStyle = n ? '#fff' : '#f1c56a'; x.fillRect(0, 0, w, h); if (!n) { x.fillStyle = '#7b6a45'; for (let i = 0; i < 4; i++) x.fillRect(i * 9 + 3, 0, 2, h); x.fillRect(0, 40, w, 2); x.fillStyle = '#2a2a2e'; x.fillRect(6, 44, 20, 20) } }, { glow: '#ffd27a' }), 0, .6, 15.62);
  // escaparates de la base
  fpl(e, 15, 3.4, 1, 1 / NT, shopMat('tiendaD', '#3a3a40', ['#2a2a30']), -13.5, .2, 15.08); fpl(e, 15, 3.4, 1, 1 / NT, shopMat('tiendaD', '#3a3a40', ['#2a2a30']), 13.5, .2, 15.08);
  // remate: pisos que se iluminan de colores por la noche
  const glow = [['#ff3b3b', 127, 131, 17, 12.5], ['#ff9a2e', 131, 135, 15, 11], ['#ffe14d', 135, 138, 12, 9]];
  glow.forEach(q => box(e, q[3], q[2] - q[1], q[4], M('#d9d2c2', { e: q[0] }), 0, q[1], 0).userData.night = true);
  join(e, [C(5.2, 5.6, 1, 8, 0, 138, 0), C(4.9, 4.9, .8, 8, 0, 152, 0), ...[0, 1, 2, 3].map(i => B(1.5, 13, 12.4, 0, 138, 0, i * PI / 4))], M('#c9c1b0', { flat: true }));
  cyl(e, 4.3, 4.6, 13, 8, M('#b9c4cf', { e: '#35d07a', r: .3, m: .4, flat: true }), 0, 139, 0).userData.night = true;
  cyl(e, 2.2, 4.2, 5, 8, M('#c2c9d0', { e: '#3b7bff', r: .3, m: .5, flat: true }), 0, 152.8, 0).userData.night = true;
  cyl(e, 1.1, 1.9, 4, 8, M('#c2c9d0', { e: '#a04dff', r: .3, m: .5, flat: true }), 0, 157.8, 0).userData.night = true;
  join(e, [C(.5, .8, 14, 6, 0, 161.8, 0), C(.16, .4, 9, 5, 0, 175.8, 0), ...[166, 170, 174].map(y => C(1.1, 1.1, .25, 8, 0, y, 0))], M('#aeb6bf', { m: .7, r: .35 }));
  cyl(e, .3, .3, .5, 6, M('#ff4040', { e: '#ff2020', ei: .4 }), 0, 184.8, 0).userData.night = true;
  // --- torre de ladrillo claro con corona de arcos de acero ---
  const c = new T.Group(); c.position.x = 35; g.add(c);
  const wb = M('#e3e0d8'), cm = decoMat('decoB', '#e3e0d8', '#9a9c9f', '#55595f');
  const ct = (w, y0, y1) => fbox(c, w, y1 - y0, w, wb, 0, y0, 0, cm, Math.round(w / 3), Math.round((y1 - y0) / 3.8), Math.round(w / 3));
  box(c, 36, 9, 36, M('#3a3c42', { r: .5 }), 0, 0, 0); ct(34, 9, 24); ct(27, 24, 44); ct(20, 44, 96); ct(15.5, 96, 104);
  fpl(c, 36, 3.6, 2, 1 / NT, shopMat('tiendaC', '#2c2e34', ['#2c2e34']), 0, .3, 18.07);
  join(c, [B(34.5, .8, 34.5, 0, 24, 0), B(27.5, .7, 27.5, 0, 44, 0), B(20.6, .9, 20.6, 0, 96, 0), B(8, 14, .8, 0, 9, 17.2), B(6, 3.5, .5, 0, 0, 18.1)], M('#8f9297'));
  const steel = M('#cfd5dc', { r: .22, m: .85, flat: true });
  // gárgolas-águila en las esquinas
  join(c, [0, 1, 2, 3].flatMap(i => { const a = PI / 4 + i * PI / 2, r = 14.2; return [tr(new T.BoxGeometry(.9, .9, 4.6), Math.sin(a) * (r + 1.6), 96.6, Math.cos(a) * (r + 1.6), a, -.12), tr(new T.ConeGeometry(.6, 1.6, 4), Math.sin(a) * (r + 4.4), 96.9, Math.cos(a) * (r + 4.4), a, PI / 2 - .12)] }), steel);
  // corona: arcos concéntricos en las cuatro caras, cada vez más estrechos
  const arcs = [], wins = []; let y = 104; const N = 7;
  for (let i = 0; i < N; i++) {
    const r = 7.6 - i * .98, hh = 4.6 - i * .22, r2 = 7.6 - (i + 1) * .98;
    arcs.push(tr(new T.CylinderGeometry(r2 * 1.38, r * 1.41, hh, 4, 1), 0, y + hh / 2, 0, PI / 4));
    for (let f = 0; f < 4; f++) {
      const a = f * PI / 2;
      arcs.push(tr(new T.CylinderGeometry(r, r, .5, 14, 1, false, -PI / 2, PI).rotateX(-PI / 2), Math.sin(a) * (r - .05), y, Math.cos(a) * (r - .05), a));
      const nw = i < 5 ? 5 : 3;
      for (let k = 0; k < nw; k++) { const t = (k + .5) / nw * PI, rr = r * .7, lx = -Math.cos(t) * rr, ly = Math.sin(t) * rr; wins.push([Math.sin(a) * (r + .24) + Math.cos(a) * lx, y + ly + .1, Math.cos(a) * (r + .24) - Math.sin(a) * lx, a, r / 7.6, r / 7.6, 1, 0, PI / 2 - t + PI / 2]) }
    }
    y += hh;
  }
  join(c, arcs, steel);
  const tri = new T.BufferGeometry(); tri.setAttribute('position', new T.BufferAttribute(new Float32Array([-.55, -.75, 0, .55, -.75, 0, 0, .95, 0]), 3)); tri.computeVertexNormals();
  inst(c, tri, M('#fff6d8', { e: '#ffe9a8', r: .3 }), wins, true);
  join(c, [tr(new T.ConeGeometry(1.25, 22, 6), 0, y + 11, 0), C(.9, 1.1, 1, 6, 0, y - .3, 0)], steel);
  // --- placita entre las dos torres ---
  trees(g, [[-7, -20, 1], [3, -22, 1.1], [11, -18, .9], [-8, 22, 1.05], [2, 24, .9], [12, 21, 1]]);
  lamps(g, [[-9, -8, 0], [13, -8, PI], [-9, 12, 0], [13, 12, PI], [-60, 26, 0], [60, 26, PI]]);
  benches(g, [[-2, -14, 0], [6, -14, 0], [-2, 15, PI], [6, 15, PI]]);
  flagpole(g, 2, 0, 13, [0], 3.6);
  join(g, [C(3.4, 3.6, .5, 12, 2, 0, 0), C(2.6, 2.6, .25, 12, 2, .5, 0)], M('#8d8a86'));
  // boca de metro con globos verdes
  fence(g, [[-6, 4, -2.5, 4], [-6, 4, -6, 9], [-2.5, 4, -2.5, 9]], 1.1, M('#1f5a3a', { m: .3, r: .5 }), .4);
  box(g, 3.3, .05, 4.8, M('#1d1f22'), -4.25, .0, 6.5);
  join(g, [C(.06, .08, 2.6, 6, -6, 0, 9), C(.06, .08, 2.6, 6, -2.5, 0, 9)], M('#1f5a3a', { m: .3, r: .5 }));
  inst(g, new T.SphereGeometry(.3, 8, 6), M('#7dffb0', { e: '#2de07a', r: .3 }), [[-6, 2.8, 9], [-2.5, 2.8, 9]], true);
  taxis(g, [[-52, 27.5, PI / 2], [20, 27.5, PI / 2], [56, -27.5, -PI / 2]]);
  return g;
}

// ---------- 4. Edificio en cuña ----------
function buildWedge() {
  const g = new T.Group(), H = 62, zb = -27, zt = 24.6, hw = 13, tw = 1.25;
  box(g, 60, .04, 60, M('#aaa59b'), 0, -.02, 0);
  const foot = o => { const p = [[-(hw + o), zb - o], [hw + o, zb - o]]; for (let i = 0; i <= 6; i++) { const a = i / 6 * PI; p.push([Math.cos(a) * (tw + o), zt + Math.sin(a) * (tw + o)]) } return p };
  const st = M('#d9caa6'), st2 = M('#c5b48d'), st3 = M('#b7a57c');
  prism(g, foot(0), H, st, 0);
  // fachadas: zócalo almohadillado, fuste y coronación de arcos
  const len = Math.hypot(zt - zb, hw - tw), ang = Math.atan2(hw - tw, zt - zb), cx = (hw + tw) / 2 + .07, cz = (zb + zt) / 2;
  const base = WM('cunaBase', 48, 64, (x, e, lit) => { if (!e) { x.fillStyle = '#c5b48d'; x.fillRect(0, 0, 48, 64); x.fillStyle = '#ac9a72'; for (let r = 0; r < 64; r += 8) x.fillRect(0, r, 48, 1.5); x.fillStyle = '#8f7e5a'; x.fillRect(8, 8, 32, 52) } x.fillStyle = e ? (lit ? '#fff' : '#222') : '#33434f'; x.fillRect(11, 11, 26, 46); if (!e) { x.fillStyle = '#8f7e5a'; x.fillRect(23, 11, 2, 46); x.fillRect(11, 32, 26, 2) } });
  const shaft = WM('cunaFuste', 40, 40, (x, e, lit, i, j) => { if (!e) { x.fillStyle = '#d9caa6'; x.fillRect(0, 0, 40, 40); x.fillStyle = '#c9b88f'; x.fillRect(0, 34, 40, 3); x.fillRect(0, 0, 2, 40); x.fillStyle = '#bca97f'; x.fillRect(9, 5, 22, 3); x.fillRect(8, 31, 24, 2) } x.fillStyle = e ? (lit ? '#fff' : '#000') : '#3b4955'; x.fillRect(11, 8, 18, 23); if (!e) { x.fillStyle = '#d9caa6'; x.fillRect(19.3, 8, 1.4, 23) } });
  const top = WM('cunaArcos', 40, 96, (x, e, lit) => { if (!e) { x.fillStyle = '#d4c49c'; x.fillRect(0, 0, 40, 96); x.fillStyle = '#b7a57c'; x.fillRect(0, 0, 40, 5); x.fillRect(0, 88, 40, 8); x.fillRect(0, 8, 4, 80); x.fillRect(36, 8, 4, 80) } x.fillStyle = e ? (lit ? '#fff' : '#000') : '#34424e'; x.beginPath(); x.moveTo(8, 86); x.lineTo(8, 26); x.arc(20, 26, 12, PI, 0); x.lineTo(32, 86); x.fill(); if (!e) { x.fillStyle = '#b7a57c'; x.fillRect(8, 48, 24, 4); x.fillRect(19, 14, 2, 72) } });
  const zones = [[0, 12, base, 3.2, 6, 2], [12.8, 51, shaft, 2.6, 3.2, 12], [51.8, 61, top, 2.6, 9.2, 1]];
  zones.forEach(([y0, y1, m, cw, , rows]) => {
    const n = Math.round(len / cw);
    [1, -1].forEach(k => fpl(g, len, y1 - y0, n / NT, rows / NT, m, k * cx, y0, cz, k * (PI / 2 - ang)));
    fpl(g, hw * 2, y1 - y0, Math.round(hw * 2 / cw) / NT, rows / NT, m, 0, y0, zb - .07, PI);
    // proa redondeada
    const pg = new T.CylinderGeometry(tw + .06, tw + .06, y1 - y0, 8, 1, true, -PI / 2, PI), uv = pg.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2 / NT, uv.getY(i) * rows / NT);
    mesh(g, pg, m, 0, (y0 + y1) / 2, zt).userData.night = true;
  });
  // impostas, gran cornisa volada y pretil
  prism(g, foot(.35), .8, st2, 12); prism(g, foot(.3), .8, st2, 51); prism(g, foot(1.5), .7, st3, 61); prism(g, foot(1), .5, st2, 60.5); prism(g, foot(.35), 1.5, st2, 61.7);
  const mod = []; for (let i = 0; i < 26; i++) { const t = (i + .5) / 26, z = zb + (zt - zb) * t, x = hw + (tw - hw) * t + .7; mod.push([x, 60.2, z, PI / 2 - ang], [-x, 60.2, z, -(PI / 2 - ang)]) }
  for (let i = 0; i < 9; i++) mod.push([-11.5 + i * 2.9, 60.2, zb - .7, 0]);
  inst(g, new T.BoxGeometry(.5, .6, 1), st3, mod);
  // escaparate acristalado de la proa, toldos y azotea
  join(g, [B(3.6, .25, 4.2, 0, 4.1, zt + 2.6), B(3.4, .5, 4, 0, 0, zt + 2.6), ...[-1.65, 1.65].flatMap(x => [B(.14, 4.2, .14, x, 0, zt + 4.5), B(.14, 4.2, .14, x, 0, zt + 2.6)])], M('#2b3a33', { m: .4, r: .5 }));
  box(g, 3.2, 3.6, 3.9, M('#9fd0e0', { op: .55, r: .1, m: .3, e: '#ffe2a8' }), 0, .5, zt + 2.55).userData.night = true;
  const aw = []; for (let i = 0; i < 7; i++) { const t = (i + .7) / 8.4, z = zb + (zt - zb) * t, x = hw + (tw - hw) * t + .55; aw.push([x, 3.5, z, PI / 2 - ang, 1, 1, 1, .5], [-x, 3.5, z, -(PI / 2 - ang), 1, 1, 1, .5]) }
  inst(g, new T.BoxGeometry(3.6, .08, 1.3), M('#2f5d4a'), aw);
  join(g, [B(4, 3, 5, 0, 63.2, -20), B(2.4, 2.2, 3, 3, 63.2, -11), B(1.2, 1.4, 1.2, -2, 63.2, -4)], st3);
  waterTank(g, -5, 63.4, -21, .9);
  flagpole(g, 0, zt - 3, 0, [], 1); // base decorativa
  join(g, [C(.08, .12, 9, 6, 0, 63.2, 20)], M('#c9ced6', { m: .7, r: .3 }));
  join(g, [flagGeo(0, 3.4, 2.1, 0, 70.9, 20, -.3)], flagMat());
  // plaza: reloj de acera dorado, mesas con sombrillas, árboles
  const ck = new T.Group(); ck.position.set(8.5, 0, 24); g.add(ck);
  join(ck, [C(.16, .3, 3.6, 8), C(.5, .6, .5, 8), C(.26, .16, .5, 8, 0, 3.6, 0), C(.82, .82, .34, 16, 0, 4.9, 0, 0, PI / 2), S(.2, 0, 5.9, 0, 6, 4)], M('#c9a23d', { m: .7, r: .35 }));
  const face = FM('reloj', 64, 64, (x, w, h, e) => { x.fillStyle = e ? '#fff' : '#fbf6e6'; x.beginPath(); x.arc(32, 32, 30, 0, 7); x.fill(); if (!e) { x.strokeStyle = '#111'; x.lineWidth = 3; for (let i = 0; i < 12; i++) { const a = i * PI / 6; x.beginPath(); x.moveTo(32 + Math.cos(a) * 23, 32 + Math.sin(a) * 23); x.lineTo(32 + Math.cos(a) * 28, 32 + Math.sin(a) * 28); x.stroke() } x.lineWidth = 4; x.beginPath(); x.moveTo(32, 32); x.lineTo(44, 22); x.moveTo(32, 32); x.lineTo(32, 10); x.stroke() } }, { glow: '#fff1c4' });
  [1, -1].forEach(k => { const m = mesh(ck, new T.CircleGeometry(.72, 16), face, 0, 4.9, k * .18, k > 0 ? 0 : PI); m.userData.night = true });
  const um = [[-20, 8], [-23, 15], [-17, 20], [20, 6], [23, 14], [17, 19], [-24, 24]];
  inst(g, new T.ConeGeometry(1.5, .7, 8).translate(0, 2.6, 0), M('#d8323c', { flat: true }), um.map(p => [p[0], 0, p[1]]));
  inst(g, join(new T.Group(), [C(.04, .04, 2.6, 5), C(.5, .5, .06, 8, 0, .74, 0), C(.3, .3, .05, 6)], st).geometry, M('#e9e6df', { m: .3 }), um.map(p => [p[0], 0, p[1]]));
  trees(g, [[-25, -6, 1], [25, -6, 1], [-25, -22, .9], [25, -22, .9], [-12, 27, .8], [14, 27.5, .75]]);
  lamps(g, [[-19, -2, 0], [19, -2, PI], [-6, 27, 0], [-27, 12, 0], [27, 12, PI]]);
  return g;
}

// ---------- 5. Puente colgante de torres góticas ----------
function buildBridge() {
  const g = new T.Group(), TX = 33, DY = 10, TH = 44, gran = stoneMat('granito', '#b7a48a', '#a8957c'), gm = M('#ac9a80'), gd = M('#96846c');
  box(g, 134, .04, 60, M('#a7a297'), 0, -.02, 0);
  // canal bajo el vano central
  box(g, 52, .14, 59.8, M('#3d86b5', { r: .12, m: .25, e: '#123c5c', ei: .2 }), 0, .0, 0);
  join(g, [B(1, .7, 59.8, -26.5, 0, 0), B(1, .7, 59.8, 26.5, 0, 0)], gd);
  // torres: dos arcos apuntados por los que pasa la calzada
  const s = new T.Shape(); s.moveTo(-12, 0); s.lineTo(12, 0); s.lineTo(12, TH - 4); s.lineTo(-12, TH - 4); s.closePath();
  [-5.4, 5.4].forEach(c => { const h = new T.Path(); h.moveTo(c - 3.3, DY); h.lineTo(c - 3.3, 23); h.quadraticCurveTo(c - 3.1, 28.5, c, 32); h.quadraticCurveTo(c + 3.1, 28.5, c + 3.3, 23); h.lineTo(c + 3.3, DY); h.closePath(); s.holes.push(h) });
  const tg = new T.ExtrudeGeometry(s, { depth: 7.6, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -3.8).rotateY(PI / 2);
  [-TX, TX].forEach(x => {
    mesh(g, tg, gran, x, 0, 0);
    join(g, [B(9.6, DY - .4, 27.5, x, 0, 0), B(10.6, 1.6, 28.5, x, 0, 0), B(9, 1, 2.9, x, TH - 12, -10.9), B(9, 1, 2.9, x, TH - 12, 10.9), B(9, 1, 2.5, x, TH - 12, 0),
      ...[-10.9, 0, 10.9].map(z => B(8.8, TH - 4 - DY, z ? 2.5 : 2, x, DY, z)), B(8.6, 1.2, 25.4, x, TH - 4, 0), B(9.4, .7, 26.2, x, TH - 2.8, 0), B(8.2, 1.6, 24.6, x, TH - 2.1, 0), B(8.8, .5, 25.2, x, TH - .5, 0)], gm);
  });
  // anclajes de sillería en los extremos, con arcos ciegos
  const dark = M('#3a3530');
  [-1, 1].forEach(k => {
    join(g, [B(14, DY, 24, k * 59.5, 0, 0), B(14.4, .8, 24.6, k * 59.5, DY - 1.6, 0), B(14, 1.3, .8, k * 59.5, DY + 1.2, 11.6), B(14, 1.3, .8, k * 59.5, DY + 1.2, -11.6)], gm);
    const a = new T.Shape(); a.moveTo(-2.2, 0); a.lineTo(-2.2, 4); a.quadraticCurveTo(-2.1, 6.4, 0, 7.6); a.quadraticCurveTo(2.1, 6.4, 2.2, 4); a.lineTo(2.2, 0); a.closePath();
    const ag = new T.ShapeGeometry(a);
    [-3.4, 3.4].forEach(dx => { mesh(g, ag, dark, k * 59.5 + dx, .1, 12.04); mesh(g, ag, dark, k * 59.5 + dx, .1, -12.04, PI) });
    [-6, 6].forEach(z => mesh(g, ag, dark, k * (59.5 - 7.04), .1, z, -k * PI / 2));
  });
  // tablero: dos calzadas, pasarela central de madera elevada y celosías
  const steel = M('#5f6f7a', { m: .5, r: .5 }), L = 133;
  join(g, [B(L, 1, 6.3, 0, DY - .1, -5.4), B(L, 1, 6.3, 0, DY - .1, 5.4), B(L, .5, 4.6, 0, DY - .3, 0), ...[-8.5, -2.3, 2.3, 8.5].flatMap(z => [B(L, .3, .3, 0, DY + 2.3, z), B(L, .3, .3, 0, DY - .9, z)])], steel);
  join(g, [B(L, .12, 5.2, 0, DY + .9, -5.4), B(L, .12, 5.2, 0, DY + .9, 5.4)], M('#3c3f45'));
  [[-67 + .5, -TX - 4.6], [-TX + 4.6, TX - 4.6], [TX + 4.6, 66.5]].forEach(q => { planks(g, q[1] - q[0], 3.4, (q[0] + q[1]) / 2, DY + 3.3, 0); box(g, q[1] - q[0], .3, 3.6, M('#7a5f42'), (q[0] + q[1]) / 2, DY + 2.98, 0) });
  const tru = []; for (let x = -66; x < 66; x += 3) { if (Math.abs(Math.abs(x + 1.5) - TX) < 4.5) continue;[-8.5, -2.3, 2.3, 8.5].forEach(z => tru.push([x + 1.5, DY + .85, z, 0, 1, 1, 1, 0, (Math.round(x / 3) % 2 ? 1 : -1) * .75])) }
  inst(g, new T.BoxGeometry(4.3, .14, .14), steel, tru);
  fence(g, [[-66.5, -1.8, -TX - 4.6, -1.8], [-66.5, 1.8, -TX - 4.6, 1.8], [-TX + 4.6, -1.8, TX - 4.6, -1.8], [-TX + 4.6, 1.8, TX - 4.6, 1.8], [TX + 4.6, -1.8, 66.5, -1.8], [TX + 4.6, 1.8, 66.5, 1.8]], 1.1, steel, 1.5);
  g.children.slice(-2).forEach(m => m.position.y = DY + 3.3);
  // cables principales, péndolas verticales y tirantes en abanico
  const cy = x => { const a = Math.abs(x); return a <= TX ? DY + 4.2 + (TH - DY - 4) * (a / TX) ** 2 : DY + 2.6 + (TH - DY - 2.4) * ((66.5 - a) / (66.5 - TX)) ** 1.7 };
  const cz = [-9.2, -1.9, 1.9, 9.2], cab = M('#d9d4c8', { r: .5, m: .3 });
  join(g, cz.map(z => { const pts = []; for (let x = -66.5; x <= 66.5; x += 3.5) pts.push(new T.Vector3(x, cy(x), z)); return new T.TubeGeometry(new T.CatmullRomCurve3(pts), 76, .24, 5) }), cab);
  const sus = [], stay = [];
  for (let x = -64; x <= 64; x += 2.5) { if (Math.abs(Math.abs(x) - TX) < 4.5) continue; const h = cy(x) - DY - 2.3; if (h > .5) cz.forEach(z => sus.push([x, DY + 2.3, z, 0, 1, h, 1])) }
  inst(g, new T.BoxGeometry(.07, 1, .07).translate(0, .5, 0), cab, sus);
  [-TX, TX].forEach(tx => [-1, 1].forEach(k => { for (let i = 1; i <= 7; i++) { const dx = k * (5 + i * 3.1), y0 = DY + 2.3, y1 = TH - 1, len = Math.hypot(dx, y1 - y0); cz.forEach(z => stay.push([tx + dx / 2, (y0 + y1) / 2, z, 0, len, 1, 1, 0, Math.atan2(y0 - y1, dx)])) } }));
  inst(g, new T.BoxGeometry(1, .06, .06), cab, stay);
  // farolas de la pasarela, banderas en las torres y un barquito amarillo
  const lp = []; for (let x = -60; x <= 60; x += 12) if (Math.abs(Math.abs(x) - TX) > 5) lp.push([x, DY + 3.3, 1.95], [x, DY + 3.3, -1.95]);
  inst(g, new T.CylinderGeometry(.06, .09, 3, 5).translate(0, 1.5, 0), M('#20242a', { m: .4 }), lp);
  inst(g, new T.SphereGeometry(.28, 8, 6).translate(0, 3.15, 0), M('#fff3c4', { e: '#ffd27a', r: .4 }), lp, true);
  [-TX, TX].forEach(x => { join(g, [C(.09, .12, 7, 6, x, TH, 0)], M('#c9ced6', { m: .7, r: .3 })) });
  join(g, [flagGeo(0, 4, 2.5, -TX, TH + 5.6, 0, .3), flagGeo(1, 4, 2.5, TX, TH + 5.6, 0, .3)], flagMat());
  const bt = new T.Group(); bt.position.set(-6, .1, 19); bt.rotation.y = .5; g.add(bt);
  join(bt, [B(3.4, 1.1, 9, 0, 0, 0), tr(new T.ConeGeometry(1.7, 3, 4), 0, .55, 6, PI / 4, PI / 2, 0, 1, 1, .46), B(2.8, 1.5, 4.6, 0, 1.1, -1)], M('#f7c600', { r: .5, flat: true }));
  join(bt, [B(2.86, .7, 3.9, 0, 1.6, -1), B(3.5, .2, 9.1, 0, .1, 0)], M('#1b2530', { r: .3 }));
  trees(g, [[-48, -26, 1], [-40, 26, 1.05], [48, 26, 1], [40, -26, .95], [-63, 25, .9], [63, -25, .9]]);
  lamps(g, [[-29, -22, PI], [-29, 22, PI], [29, -22, 0], [29, 22, 0], [-46, 16, 0], [46, -16, PI]]);
  benches(g, [[-29.5, -12, PI / 2], [-29.5, 14, PI / 2], [29.5, -14, -PI / 2], [29.5, 12, -PI / 2]]);
  return g;
}

// ---------- 6. La estatua de la antorcha ----------
function buildLiberty() {
  const g = new T.Group(), sand = M('#bfae92', { flat: true }), sand2 = M('#ac9b80', { flat: true }), gr = M('#cdbfa8');
  box(g, 60, .04, 60, M('#73ab57', { r: 1 }), 0, -.02, 0);
  mesh(g, new T.RingGeometry(21.5, 26, 44).rotateX(-PI / 2), M('#b9b2a5'), 0, .03, 0);
  box(g, 7, .04, 9, M('#b9b2a5'), 0, 0, 25.4);
  // fuerte en estrella de once puntas
  const star = (ro, ri) => Array.from({ length: 22 }, (_, i) => { const a = i / 22 * PI * 2 + PI / 22 * 0, r = i % 2 ? ri : ro; return [Math.sin(a) * r, Math.cos(a) * r] });
  prism(g, star(20.6, 14.6), 4.2, sand, 0); prism(g, star(21.1, 15), .5, sand2, 4.2); prism(g, star(19.8, 14), .5, M('#8fae6a', { r: 1 }), 4.3);
  // terraza, pedestal de granito con logia y cornisa
  join(g, [B(18, 3.2, 18, 0, 4.4, 0), B(13.2, 3, 13.2, 0, 7.6, 0), tr(new T.CylinderGeometry(5.1, 6.5, 13.4, 4), 0, 17.3, 0, PI / 4), B(8.6, 1.6, 8.6, 0, 24, 0), B(6.6, 1.3, 6.6, 0, 26.2, 0)], gr);
  join(g, [B(19, .6, 19, 0, 7.4, 0), B(14, .5, 14, 0, 10.4, 0), B(10, .7, 10, 0, 23.6, 0), B(9.4, .5, 9.4, 0, 25.6, 0), B(9.8, .8, 9.8, 0, 13.4, 0), ...[0, 1, 2, 3].map(i => B(5.4, 1, .5, Math.sin(i * PI / 2) * 4.15, 21.6, Math.cos(i * PI / 2) * 4.15, i * PI / 2))], M('#b3a48c'));
  const cols = [], dk = [];
  for (let f = 0; f < 4; f++) { const a = f * PI / 2; dk.push(B(4.6, 4.6, .3, Math.sin(a) * 4.15, 17, Math.cos(a) * 4.15, a), B(2.2, 3.4, .3, Math.sin(a) * 6.55, 4.4, Math.cos(a) * 6.55 + 0, a)); for (let k = -2; k <= 2; k++) cols.push([Math.sin(a) * 4.4 + Math.cos(a) * k * 1.05, 17, Math.cos(a) * 4.4 - Math.sin(a) * k * 1.05]) }
  join(g, dk.map((q, i) => i % 2 ? tr(q, 0, 0, 0) : q), M('#4b443c'));
  inst(g, new T.CylinderGeometry(.2, .22, 4.6, 6).translate(0, 2.3, 0), gr, cols);
  // estatua de cobre verde: túnica, corona de siete rayos, tabla y antorcha
  const cu = M('#5fb59b', { r: .7, flat: true }), cu2 = M('#4fa089', { r: .7, flat: true }), Y = 0, sg = new T.Group(); sg.position.y = 27.5; sg.scale.setScalar(1.25); g.add(sg);
  const robe = new T.LatheGeometry([[2.5, 0], [2.25, 1], [2.05, 4], [1.75, 7.4], [1.5, 9.6], [1.62, 10.8], [1.75, 11.8], [1.2, 12.6], [.5, 13]].map(p => new T.Vector2(p[0], p[1])), 9);
  join(sg, [tr(robe, 0, Y, 0, .2), C(.5, .6, 1, 7, 0, Y + 12.8, .1), tr(new T.SphereGeometry(.95, 8, 6), 0, Y + 14.5, .15, 0, 0, 0, 1, 1.15, 1), B(.3, .5, .3, 0, Y + 14.1, 1.05),
    // brazo derecho en alto con la antorcha
    tr(new T.CylinderGeometry(.42, .55, 6.4, 6), -2.25, Y + 14.8, .2, 0, 0, .28), tr(new T.CylinderGeometry(.2, .26, 1.9, 6), -3.2, Y + 18.7, .2, 0, 0, .1), tr(new T.CylinderGeometry(.85, .3, .9, 8), -3.3, Y + 19.9, .2), C(.95, .95, .14, 8, -3.3, Y + 20.3, .2),
    // brazo izquierdo recogido
    tr(new T.CylinderGeometry(.4, .5, 3.4, 6), 1.75, Y + 10.4, .5, 0, .5, -.25)], cu);
  join(sg, [tr(new T.BoxGeometry(1.5, 2.6, .34), 1.9, Y + 10.6, 1.25, -.3, -.25, .15), tr(new T.BoxGeometry(.5, 5.4, .4), .25, Y + 9.3, 1.62, 0, .1, .5),
    C(1.02, 1.02, .34, 10, 0, Y + 14.95, .15), ...Array.from({ length: 7 }, (_, i) => { const a = (i - 3) * .5; return tr(new T.ConeGeometry(.16, 2, 4), Math.sin(a) * 1.75, Y + 15.4 + Math.cos(a) * 1.45, .15, 0, 0, -a) })], cu2);
  mesh(sg, new T.ConeGeometry(.6, 1.9, 6), M('#ffd45a', { e: '#ffb82e', ei: .5, r: .3, m: .6, flat: true }), -3.3, Y + 21.3, .2).userData.night = true;
  join(sg, [S(.55, -3.3, Y + 20.6, .2, 6, 5)], M('#ffd45a', { e: '#ffb82e', ei: .5, r: .3, m: .6, flat: true })).userData.night = true;
  // paseo: barandilla al río, catalejos, bancos, farolas y arbolado
  fence(g, [[-29, -29, -29, 29]], 1.1, M('#5f6f7a', { m: .5, r: .5 }), 1.2);
  inst(g, join(new T.Group(), [C(.07, .1, 1.2, 6), tr(new T.CylinderGeometry(.16, .2, .7, 8), 0, 1.35, 0, 0, 0, PI / 2 - .2)], gr).geometry, M('#8d99a5', { m: .7, r: .35 }), [[-27.8, 0, -12], [-27.8, 0, 0], [-27.8, 0, 12]]);
  trees(g, [[25.5, -25.5, 1.1], [26, -14, 1], [25.5, 25.5, 1.05], [26, 14, .95], [14, -26, .9], [-15, -26, .9], [-18, 26, .85], [18, 26, .9]]);
  benches(g, [[-26, -6, PI / 2], [-26, 6, PI / 2], [-7, 27, PI], [7, 27, PI]]);
  lamps(g, [[-4.5, 23, 0], [4.5, 23, PI], [-23.5, -20, 0], [-23.5, 20, 0], [23, 0, PI]]);
  flagpole(g, 24, 22, 12, [0], 3.4, .4);
  return g;
}

// ---------- 7. Plaza de las pantallas ----------
function buildScreens() {
  const g = new T.Group(), dk = M('#1e2229', { r: .4, m: .3 }), gl = glassMat('vidrioT', '#2f4257', '#171b22');
  box(g, 60, .04, 60, M('#6b6f78'), 0, -.02, 0);
  // pavimento peatonal con topos claros
  const dots = []; for (let i = -4; i <= 4; i++) for (let j = 0; j < 9; j++) if ((i + j) % 2) dots.push([i * 3.6, .03, 4 + j * 3, 0, 1, 1, 1, -PI / 2]);
  inst(g, new T.CircleGeometry(.5, 10), M('#c9ced6', { r: .4, m: .4 }), dots);
  // torre estrecha del fondo, forrada de pantallas y con la bola de Nochevieja
  const tz = -22.5;
  fbox(g, 13, 56, 9, dk, 0, 0, tz, gl, 6, 22, 4, 'blr');
  screen(g, 0, 12, 9.5, 0, 6, tz + 4.7); screen(g, 2, 12, 11, 0, 17, tz + 4.7); screen(g, 1, 12, 13, 0, 29.5, tz + 4.7); screen(g, 4, 12, 10.5, 0, 44, tz + 4.7);
  screen(g, 5, 7, 12, 6.55, 30, tz, PI / 2); screen(g, 7, 7, 12, -6.55, 30, tz, -PI / 2);
  const zip = FM('teletipo', 128, 8, (x, w, h, e) => { x.fillStyle = '#0c0c0e'; x.fillRect(0, 0, w, h); for (let i = 0; i < 64; i++) if ((i * 7) % 11 < 6) { x.fillStyle = e ? '#fff' : '#ffb52e'; x.fillRect(i * 2, 2 + (i * 5) % 3, 1.4, 3) } }, { glow: '#ffb52e' });
  zip.emissiveIntensity = .6;
  join(g, [B(13.5, 1.3, 9.5, 0, 4.4, tz)], zip);
  join(g, [B(13.4, .8, 9.4, 0, 56, tz), C(.22, .3, 9, 6, 0, 56.8, tz), B(5, .2, .2, 0, 58.2, tz), B(.2, .2, 5, 0, 58.2, tz)], M('#aab2bb', { m: .7, r: .35 }));
  const ball = mesh(g, new T.IcosahedronGeometry(1.9, 1), M('#f4fbff', { e: '#bfe9ff', ei: .5, r: .2, m: .4, flat: true }), 0, 67, tz); ball.userData.night = true;
  mesh(g, new T.TorusGeometry(2.05, .1, 5, 16).rotateX(PI / 2), M('#ff5ac8', { e: '#ff2da8', ei: .5 }), 0, 67, tz).userData.night = true;
  // edificios laterales con pantallas hacia la plaza
  const side = (k, h1, h2, sc) => {
    const x = k * 25;
    fbox(g, 9.6, h1, 20, dk, x, 0, -19.5, gl, 4, Math.round(h1 / 2.6), 8, 'fblr');
    fbox(g, 9.6, h2, 20, dk, x, 0, .5, gl, 4, Math.round(h2 / 2.6), 8, 'fblr');
    const xi = x - k * 4.9, ry = -k * PI / 2;
    screen(g, sc[0], 17, 12, xi, 5, .5, ry); screen(g, sc[1], 17, h2 - 20, xi, 18.6, .5, ry);
    screen(g, sc[2], 17, 15, xi, 6, -19.5, ry); screen(g, sc[3], 12, h1 - 26, xi, 23, -17, ry);
    screen(g, sc[4], 8.6, 9, x, 5, 10.6, 0); screen(g, sc[5], 8.6, h2 - 17.5, x, 15.4, 10.6, 0);
    join(g, [B(10, .7, 20.4, x, h1, -19.5), B(10, .7, 20.4, x, h2, .5), B(3, 3, 4, x, h1 + .7, -22), B(2.4, 2.4, 3, x, h2 + .7, 2)], M('#2c3038'));
  };
  side(-1, 46, 33, [3, 1, 6, 0, 4, 2]); side(1, 40, 37, [1, 7, 5, 3, 0, 6]);
  waterTank(g, -25, 46.7, -14, .9);
  // gradas rojas luminosas con la taquilla debajo
  const red = M('#e8203a', { e: '#ff1f3f', ei: .25, r: .3 }), st = [];
  for (let i = 0; i < 10; i++) st.push(B(13, .46, 1.05, 0, i * .46, -.2 - i));
  join(g, st, red, true);
  const sg = new T.Shape(); sg.moveTo(0, 0); sg.lineTo(10.2, 0); sg.lineTo(10.2, 5.6); sg.lineTo(9.2, 5.6); sg.closePath();
  const sgeo = () => new T.ExtrudeGeometry(sg, { depth: .25, bevelEnabled: false }).rotateY(PI / 2);
  join(g, [tr(sgeo(), -6.75, 0, .5), tr(sgeo(), 6.5, 0, .5)], M('#ffd1d8', { op: .5, r: .1, e: '#ff5a70', ei: .3 }), true);
  box(g, 13, 4.5, 3.6, M('#2a2d35', { r: .3, m: .4 }), 0, 0, -12);
  fpl(g, 12, 2.6, 1.5, 1 / NT, glassMat('taquilla', '#ffd9a0', '#2a2d35', '#ffd9a0'), 0, 1, -13.83, PI);
  // mesas rojas, farolas de doble brazo, bolardos y taxis
  const um = [[-12, 8], [-14, 15], [12, 9], [14, 16], [-11, 21], [11, 22]];
  inst(g, new T.ConeGeometry(1.4, .6, 8).translate(0, 2.5, 0), M('#e8203a', { flat: true }), um.map(p => [p[0], 0, p[1]]));
  inst(g, join(new T.Group(), [C(.04, .04, 2.5, 5), C(.5, .5, .06, 8, 0, .74, 0), C(.3, .3, .05, 6)], dk).geometry, M('#d8dce2', { m: .4 }), um.map(p => [p[0], 0, p[1]]));
  lamps(g, [[-18.5, 14, 0], [18.5, 14, PI], [-18.5, 26, 0], [18.5, 26, PI], [-8, -15, 0], [8, -15, PI]]);
  inst(g, new T.CylinderGeometry(.16, .18, .9, 8).translate(0, .45, 0), M('#8d99a5', { m: .7, r: .35 }), [-15, -10, -5, 5, 10, 15].map(x => [x, 0, 28.6]));
  taxis(g, [[-24, 20, 0], [24, 23, PI]]);
  return g;
}

// ---------- 8. Muelles de Christopher Street ----------
function buildPier() {
  const g = new T.Group(), steel = M('#8d99a5', { m: .6, r: .4 }), x0 = -29.8, x1 = 13;
  box(g, 60, .04, 60, M('#a9a59c'), 0, -.02, 0);
  // agua a los lados del muelle y pilotes viejos asomando
  const wat = M('#3d86b5', { r: .12, m: .25, e: '#123c5c', ei: .2 });
  join(g, [B(x1 - x0, .1, 18.6, (x0 + x1) / 2, .0, -20.5), B(x1 - x0, .1, 18.6, (x0 + x1) / 2, 0, 20.5)], wat);
  join(g, [B(.9, .6, 60, x1 + .45, 0, 0), B(x1 - x0, .7, .7, (x0 + x1) / 2, 0, -11.1), B(x1 - x0, .7, .7, (x0 + x1) / 2, 0, 11.1)], M('#8a857c'));
  const piles = []; for (let i = 0; i < 13; i++) for (let j = 0; j < 4; j++) { const r = (i * 17 + j * 29) % 10; if (r < 7) piles.push([x0 + 2.4 + i * 3, .05, 15.4 + j * 3.4 + (r % 3) * .3, 0, 1, .5 + r * .14, 1]) }
  for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) piles.push([x0 + 3 + i * 3.2, .05, -26.5 + j * 3.2, 0, 1, .6 + ((i + j) % 4) * .22, 1]);
  inst(g, new T.CylinderGeometry(.26, .3, 1.6, 6).translate(0, .8, 0), M('#3f3329', { flat: true }), piles);
  // tablero de madera con pradera central
  planks(g, x1 - x0, 21.6, (x0 + x1) / 2, .1, 0);
  box(g, 25, .22, 11, M('#73ab57', { r: 1 }), -7.5, .08, 0);
  join(g, [B(25.6, .3, .3, -7.5, .08, 5.65), B(25.6, .3, .3, -7.5, .08, -5.65), B(.3, .3, 11.6, -20.15, .08, 0), B(.3, .3, 11.6, 5.15, .08, 0)], M('#c9c2b4'));
  fence(g, [[x0 + .2, -10.6, x1, -10.6], [x0 + .2, 10.6, x1, 10.6], [x0 + .2, -10.6, x0 + .2, 10.6], [x1 + .9, -29.6, x1 + .9, -11], [x1 + .9, 11, x1 + .9, 29.6]], 1.1, steel, 1.1);
  // carpas blancas tensadas al final del muelle
  const tent = [[-25, -5.6], [-25, 5.6], [9.2, 0]], tp = [], tc = [];
  tent.forEach(p => { tc.push(tr(new T.ConeGeometry(4.3, 2.6, 4), p[0], 5.2, p[1], PI / 4), tr(new T.ConeGeometry(1.2, 2.2, 4), p[0], 7, p[1], PI / 4));[[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(q => tp.push(C(.09, .09, 4, 6, p[0] + q[0] * 2.8, .1, p[1] + q[1] * 2.8))); tp.push(C(.05, .05, 3, 5, p[0], 5.4, p[1])) });
  join(g, tc, M('#f6f4ee', { flat: true, side: 1, r: .6 })); join(g, tp, steel);
  // hilera de banderas del colectivo en el lado norte y gran arcoíris al fondo
  const fx = [-17, -12.5, -8, -3.5, 1, 5.5];
  inst(g, new T.CylinderGeometry(.06, .09, 7, 6).translate(0, 3.5, 0), M('#c9ced6', { m: .7, r: .3 }), [...fx.map(x => [x, .1, -9.4]), [-28.6, .1, 0, 0, 1, 1.5, 1]]);
  join(g, [...fx.map((x, i) => flagGeo([1, 3, 2, 4, 5, 6][i], 2.6, 1.6, x, 6.2, -9.4, .25)), flagGeo(0, 4.6, 2.9, -28.6, 9, 0, -PI / 2 + .3)], flagMat());
  // tumbonas de madera, bancos, farolas
  const lg = join(new T.Group(), [B(.7, .1, 1.5, 0, .32, 0), B(.7, .1, .9, 0, .55, -1, 0, -.7), B(.06, .32, .06, -.3, 0, .6), B(.06, .32, .06, .3, 0, .6), B(.06, .32, .06, -.3, 0, -.6), B(.06, .32, .06, .3, 0, -.6)], steel).geometry;
  inst(g, lg, M('#c79a62'), [[-16, .3, 2.5, .3], [-14.4, .3, 2.2, .1], [-10, .3, -2.6, -.4], [-3, .3, 2.8, .5], [-1.2, .3, 3, .2], [1.5, .3, -2.4, -.2]]);
  benches(g, [[-13, 8.6, PI], [-6, 8.6, PI], [1, 8.6, PI], [-21, -8.6, 0], [8, 8.6, PI], [9.5, -8.6, 0]]);
  lamps(g, [[-22, 9.6, PI / 2], [-10, 9.6, PI / 2], [2, 9.6, PI / 2], [-22, -9.9, -PI / 2], [11, -9.9, -PI / 2], [16, -22, 0], [16, 22, 0]]);
  // paseo de ribera: carril bici verde, quiosco y árboles
  box(g, 4, .03, 60, M('#4f9a6c'), 21.5, .0, 0);
  inst(g, new T.BoxGeometry(.14, .02, 2), M('#f1efe6'), Array.from({ length: 12 }, (_, i) => [21.5, .04, -27.5 + i * 5]));
  trees(g, [[26, -25.5, 1], [26, -16, .95], [26, -6, 1.05], [26, 6, 1], [26, 16, .95], [26, 25.5, 1], [16.5, -14.5, .8], [16.5, 14.5, .8]]);
  const kx = 16.6, kz = 0;
  box(g, 3.4, 2.7, 4.4, M('#2e6f8a', { r: .6 }), kx, 0, kz);
  fpl(g, 3.6, 1.2, .8, 1 / NT, glassMat('quiosco', '#ffe2a8', '#1f4a5c', '#ffe2a8'), kx - 1.76, 1.1, kz, -PI / 2);
  join(g, [B(4.6, .16, 5.4, kx - .3, 2.7, kz), B(1.2, .1, 4.4, kx - 2.2, 1, kz)], M('#f1efe6'));
  mesh(g, new T.PlaneGeometry(5.4, 1.5).rotateY(-PI / 2), rainbowMat(), kx - 2.62, 2.2, kz).rotation.z = 0;
  // barquito amarillo y boyas
  const bt = new T.Group(); bt.position.set(-12, .1, -17.5); bt.rotation.y = PI / 2 + .15; g.add(bt);
  join(bt, [B(3, 1, 7.6, 0, 0, 0), tr(new T.ConeGeometry(1.5, 2.6, 4), 0, .5, 5.1, PI / 4, PI / 2, 0, 1, 1, .46), B(2.5, 1.4, 3.8, 0, 1, -.8)], M('#f7c600', { r: .5, flat: true }));
  join(bt, [B(2.56, .6, 3.2, 0, 1.5, -.8), B(3.1, .2, 7.7, 0, .1, 0)], M('#1b2530', { r: .3 }));
  inst(g, new T.SphereGeometry(.4, 8, 6), M('#ff6a3d', { e: '#ff4a1d', r: .4 }), [[-2, .2, -22], [5, .2, -16], [-24, .2, 25], [8, .2, 14]], true);
  return g;
}

// ---------- ciudad ----------
export default {
  id: 'nuevayork',
  grid: [13, 15],
  sea: 'west',
  backdrop: 'skyline',
  sky: { day: ['#3f8fd8', '#cfe6f5'], dusk: ['#3b3a6e', '#ff9e6b'], night: ['#070a1c', '#1f2748'] },
  spawn: [3, 8],
  districts: [
    // Midtown: cañones de rascacielos de vidrio y neón
    { id: 'midtown', rect: [0, 0, 12, 3], style: { minH: 40, maxH: 130, palette: ['#7f9bb8', '#9fb4c8', '#5d7692', '#c2ccd4', '#46607c', '#b8a98e'], roof: 'flat', density: .94, neon: true, trees: .15, tree: 'plane', ground: '#8c8f96' } },
    // Chelsea: almacenes de ladrillo y galerías junto al río
    { id: 'chelsea', rect: [0, 4, 5, 6], style: { minH: 12, maxH: 30, palette: ['#8c4a32', '#a9603f', '#6f6a66', '#c9b9a0', '#7d4630', '#4f5a66'], roof: 'flat', density: .9, neon: false, trees: .35, tree: 'gum', ground: '#8a8780' } },
    // Flatiron y Gramercy: piedra caliza, mansardas y cerezos
    { id: 'flatiron', rect: [6, 4, 12, 6], style: { minH: 24, maxH: 60, palette: ['#d8c9a8', '#c9b892', '#e6dccb', '#b8a98e', '#a9603f'], roof: 'mansard', density: .92, neon: false, trees: .45, tree: 'cherry', ground: '#9a968e' } },
    // Greenwich Village: casas bajas de ladrillo rojo y calles arboladas; el barrio LGTBIQ+
    { id: 'village', rect: [0, 7, 6, 10], pride: true, style: { minH: 10, maxH: 20, palette: ['#9c4a36', '#8a3a2c', '#b5654a', '#7d4630', '#c98a6a', '#e6dccb'], roof: 'flat', density: .86, neon: true, trees: .7, tree: 'plane', ground: '#8f8a84' } },
    // East Village: casas de vecindad de colores, bares y murales
    { id: 'eastvillage', rect: [7, 7, 12, 10], style: { minH: 14, maxH: 26, palette: ['#a9603f', '#c9a27c', '#8c4a32', '#d8b46a', '#6f8f8a', '#b8734d'], roof: 'flat', density: .93, neon: true, trees: .3, tree: 'plane', ground: '#85827e' } },
    // Bajo Manhattan: torres financieras entre el puente y la bahía
    { id: 'downtown', rect: [0, 11, 12, 14], style: { minH: 50, maxH: 150, palette: ['#6d8ba8', '#8fb0c8', '#a9b8c6', '#c9bea3', '#56708a', '#3f5670'], roof: 'flat', density: .95, neon: false, trees: .2, tree: 'plane', ground: '#90939a' } },
  ],
  landmarks: [
    { id: 'stonewall', block: [3, 8], size: [1, 1], solid: [[0, -23.3, 59.6, 13], [-13.5, -5, 21, .4, 1.5], [13.5, -5, 21, .4, 1.5], [-13.5, 16, 21, .4, 1.5], [13.5, 16, 21, .4, 1.5], [-27, 5.5, .4, 15, 1.5], [27, 5.5, .4, 15, 1.5], [-25.5, -3.5, 2.6, 2.6, 1.5], [25.5, -3.5, 2.6, 2.6, 1.5], [-25.5, 14.5, 2.6, 2.6, 1.5], [25.5, 14.5, 2.6, 2.6, 1.5], [0, 4.5, 9.5, 2, 3], [19, 5, 2.2, 2.2, 6]], build(THREE) { T = THREE; return buildStonewall() } },
    { id: 'arco', block: [5, 9], size: [1, 1], solid: [[-7.1, -19, 5.5, 6.2], [7.1, -19, 5.5, 6.2], [0, 6, 20, 20, 2]], build(THREE) { T = THREE; return buildArch() } },
    { id: 'artdeco', block: [6, 2], size: [2, 1], solid: [[-34, 0, 44, 30], [35, 0, 36, 36], [2, 0, 6, 6, 2], [-4.25, 6.5, 3.6, 5, 1.2]], build(THREE) { T = THREE; return buildDeco() } },
    { id: 'cuna', block: [8, 5], size: [1, 1], solid: [[0, -22, 26, 10], [0, -12, 21, 10], [0, -2, 16.5, 10], [0, 8, 12, 10], [0, 17, 7, 8], [0, 25, 3.6, 8]], build(THREE) { T = THREE; return buildWedge() } },
    { id: 'puente', block: [11, 12], size: [2, 1], solid: [[-33, 0, 10.6, 28.5], [33, 0, 10.6, 28.5], [-59.5, 0, 14, 24], [59.5, 0, 14, 24], [0, 0, 54, 59.8, 1]], build(THREE) { T = THREE; return buildBridge() } },
    { id: 'libertad', block: [0, 13], size: [1, 1], solid: [[0, 0, 30, 30], [-29, 0, .4, 58, 1.2]], build(THREE) { T = THREE; return buildLiberty() } },
    { id: 'pantallas', block: [4, 1], size: [1, 1], solid: [[0, -22.5, 13, 9], [-25, -9.5, 9.6, 40], [25, -9.5, 9.6, 40], [0, -7.5, 13, 13, 5]], build(THREE) { T = THREE; return buildScreens() } },
    { id: 'muelles', block: [0, 8], size: [1, 1], solid: [[-8.4, -20.5, 42.8, 18.6, 1], [-8.4, 20.5, 42.8, 18.6, 1], [16.6, 0, 3.4, 4.4, 3], [-29.6, 0, .4, 21, 1.2]], build(THREE) { T = THREE; return buildPier() } },
  ],
};
