// GAYFOLK: Pride City — generación de la ciudad a partir del contrato de SPEC.md
// Cuadrícula de manzanas (60 m) y calles (14 m). Todo el edificado se fusiona por barrio y material.
export const PITCH = 74, BLOCK = 60, ROAD = 14;

function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296 } }
function hashStr(t) { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }

// Acumulador de geometría con UV en metros
class Buf {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.v = 0 }
  quad(a, b, c, d, n, uv, col) { // a,b,c,d en sentido antihorario
    const o = this.v; for (const q of [a, b, c, d]) this.p.push(q[0], q[1], q[2]); for (let k = 0; k < 4; k++) this.n.push(n[0], n[1], n[2]);
    this.u.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]); if (col) for (let k = 0; k < 4; k++) this.c.push(col.r, col.g, col.b);
    this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); this.v += 4;
  }
  walls(x, z, w, d, y0, y1) { // 4 fachadas, UV: u metros a lo largo, v metros de altura
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2;
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], [0, y0, w, y1]);
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], [0, y0, w, y1]);
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], [0, y0, d, y1]);
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], [0, y0, d, y1]);
  }
  top(x, z, w, d, y, col) { const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2; this.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], [x0, z0, x1, z1], col) }
  box(x, z, w, d, y0, y1, col) { this.walls(x, z, w, d, y0, y1); this.top(x, z, w, d, y1, col) }
  gable(x, z, w, d, y, h) { // tejado a dos aguas (cumbrera a lo largo del lado mayor)
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, s = Math.hypot(w / 2, h);
    if (w <= d) { this.quad([x0, y, z1], [x, y + h, z1], [x, y + h, z0], [x0, y, z0], [-h / s, w / 2 / s, 0], [0, 0, d, s]); this.quad([x1, y, z0], [x, y + h, z0], [x, y + h, z1], [x1, y, z1], [h / s, w / 2 / s, 0], [0, 0, d, s]) }
    else { const s2 = Math.hypot(d / 2, h); this.quad([x1, y, z1], [x1, y + h, z], [x0, y + h, z], [x0, y, z1], [0, d / 2 / s2, h / s2], [0, 0, w, s2]); this.quad([x0, y, z0], [x0, y + h, z], [x1, y + h, z], [x1, y, z0], [0, d / 2 / s2, -h / s2], [0, 0, w, s2]) }
  }
  geo(THREE) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); if (this.c.length) g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeBoundingSphere(); return g }
}

const TREES = { plane: [0x5d8a3a, 1], palm: [0x3f9a55, 2], pine: [0x2f6b45, 3], cherry: [0xffb7d5, 1], jacaranda: [0xa97be0, 1], gum: [0x7a9a6a, 1] };
const RAINBOW = [0xe40303, 0xff8c00, 0xffed00, 0x008026, 0x24408e, 0x732982];

export function buildCity(THREE, gfx, def, opt = {}) {
  const [NX, NZ] = def.grid, R = rng(hashStr(def.id)), M = gfx.mats;
  const W = NX * PITCH + ROAD, D = NZ * PITCH + ROAD, group = new THREE.Group(); group.name = 'ciudad';
  const bx = i => (i - (NX - 1) / 2) * PITCH, bz = j => (j - (NZ - 1) / 2) * PITCH;
  const rx = k => (k - NX / 2) * PITCH, rz = k => (k - NZ / 2) * PITCH; // ejes de calles
  const city = { def, group, W, D, NX, NZ, bx, bz, rx, rz, districts: [], landmarks: [], lots: [], corners: [], lamps: [], boxes: [], tick: [] };

  // --- barrios ---
  const dmap = [];
  def.districts.forEach((dd, k) => {
    const d = { id: dd.id, def: dd, k, mats: [], free: 1, blocks: [], cx: 0, cz: 0, pride: !!dd.pride };
    city.districts.push(d);
    for (let i = dd.rect[0]; i <= dd.rect[2]; i++) for (let j = dd.rect[1]; j <= dd.rect[3]; j++) { dmap[i + j * NX] = d; d.blocks.push([i, j]) }
    d.cx = bx((dd.rect[0] + dd.rect[2]) / 2); d.cz = bz((dd.rect[1] + dd.rect[3]) / 2);
  });
  city.districtOfBlock = (i, j) => dmap[Math.max(0, Math.min(NX - 1, i)) + Math.max(0, Math.min(NZ - 1, j)) * NX] || city.districts[0];
  city.blockAt = (x, z) => [Math.round(x / PITCH + (NX - 1) / 2), Math.round(z / PITCH + (NZ - 1) / 2)];
  city.districtAt = (x, z) => { const b = city.blockAt(x, z); return city.districtOfBlock(b[0], b[1]) };
  const dmat = (d, key, make) => { let e = d.mats.find(m => m.key === key); if (!e) { const src = make(); const mat = M.facadeClone ? M.facadeClone(src) : src.clone(); e = { key, mat, base: mat.color.clone(), buf: new Buf() }; d.mats.push(e) } return e };

  // --- colisiones ---
  const CELL = 37, cells = new Map(), ck = (a, b) => a * 4096 + b;
  function addBox(x, z, w, d, h = 99, tag) {
    const b = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h, tag }; city.boxes.push(b);
    for (let a = Math.floor(b.x0 / CELL); a <= Math.floor(b.x1 / CELL); a++) for (let c = Math.floor(b.z0 / CELL); c <= Math.floor(b.z1 / CELL); c++) { const k = ck(a + 2048, c + 2048); (cells.get(k) || cells.set(k, []).get(k)).push(b) }
    return b;
  }
  city.addBox = addBox;
  city.removeBox = b => { cells.forEach(l => { const i = l.indexOf(b); if (i >= 0) l.splice(i, 1) }) };
  // Empuja un círculo fuera de las cajas; devuelve true si tocó algo
  city.collide = (p, r, y = 0) => {
    let hit = false; const a = Math.floor(p.x / CELL) + 2048, c = Math.floor(p.z / CELL) + 2048, l = cells.get(ck(a, c));
    if (l) for (const b of l) {
      if (y > b.h) continue;
      const nx = Math.max(b.x0, Math.min(p.x, b.x1)), nz = Math.max(b.z0, Math.min(p.z, b.z1)); let dx = p.x - nx, dz = p.z - nz; const d2 = dx * dx + dz * dz;
      if (d2 < r * r) {
        hit = true;
        if (d2 > 1e-6) { const d = Math.sqrt(d2), k = (r - d) / d; p.x += dx * k; p.z += dz * k }
        else { const l_ = p.x - b.x0, r_ = b.x1 - p.x, u_ = p.z - b.z0, d_ = b.z1 - p.z, m = Math.min(l_, r_, u_, d_); if (m === l_) p.x = b.x0 - r; else if (m === r_) p.x = b.x1 + r; else if (m === u_) p.z = b.z0 - r; else p.z = b.z1 + r }
      }
    }
    const mx = W / 2 + (def.sea === 'east' || def.sea === 'west' ? 46 : 8), mz = D / 2 + (def.sea === 'north' || def.sea === 'south' ? 46 : 8);
    if (Math.abs(p.x) > mx) { p.x = Math.sign(p.x) * mx; hit = true } if (Math.abs(p.z) > mz) { p.z = Math.sign(p.z) * mz; hit = true }
    return hit;
  };
  city.blocked = (x, z, r) => { const t = { x, z }; return city.collide(t, r) };

  // --- landmarks: reservan manzanas ---
  const reserved = new Set();
  (def.landmarks || []).forEach(lm => {
    const [i0, j0] = lm.block, [sw, sd] = lm.size || [1, 1];
    for (let i = i0; i < i0 + sw; i++) for (let j = j0; j < j0 + sd; j++) reserved.add(i + j * NX);
    const x = (bx(i0) + bx(i0 + sw - 1)) / 2, z = (bz(j0) + bz(j0 + sd - 1)) / 2;
    let g; try { g = lm.build(THREE) } catch (e) { console.error('landmark', lm.id, e); g = new THREE.Group() }
    g.position.set(x, 0.26, z); group.add(g);
    g.traverse(o => { if (o.isMesh) { if (o.userData.night) gfx.nightMeshes.add(o); o.castShadow = true; o.receiveShadow = true } });
    (lm.solid || []).forEach(s => addBox(x + s[0], z + s[1], s[2], s[3], s[4] || 99, 'lm'));
    city.landmarks.push({ id: lm.id, x, z, w: sw * PITCH - ROAD, d: sd * PITCH - ROAD, group: g, district: city.districtOfBlock(i0, j0) });
  });

  // --- suelo ---
  const asph = new Buf(); asph.top(0, 0, W + 240, D + 240, 0);
  const road = new THREE.Mesh(asph.geo(THREE), M.asphalt); road.receiveShadow = true; group.add(road);
  const marks = new Buf(), cross = new Buf(), white = new THREE.Color(0xf2f2ee), yellow = new THREE.Color(0xf5c842);
  for (let k = 0; k <= NX; k++) for (let z = -D / 2 + 10; z < D / 2 - 10; z += 9) { if (Math.abs(((z + D / 2) % PITCH) - ROAD / 2) < 9) continue; marks.top(rx(k), z, .18, 3.4, .03, k % 3 ? white : yellow) }
  for (let k = 0; k <= NZ; k++) for (let x = -W / 2 + 10; x < W / 2 - 10; x += 9) { if (Math.abs(((x + W / 2) % PITCH) - ROAD / 2) < 9) continue; marks.top(x, rz(k), 3.4, .18, .03, k % 3 ? white : yellow) }

  // --- manzanas ---
  const side = new Map(); // color de acera -> Buf
  const roofs = new Buf(), grass = new Buf(), roofCol = new THREE.Color();
  const treeP = {}, addTree = (type, x, z, s) => (treeP[type] || (treeP[type] = [])).push([x, z, s]);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const d = dmap[i + j * NX] || city.districts[0], st = d.def.style, x = bx(i), z = bz(j);
    let sb = side.get(st.ground); if (!sb) side.set(st.ground, sb = new Buf()); sb.box(x, z, BLOCK, BLOCK, 0, .26);
    // pasos de peatones (arcoíris en el barrio del Orgullo)
    for (const [ox, oz, w, dd] of [[0, -PITCH / 2, 30, 5], [-PITCH / 2, 0, 5, 30]]) {
      if (d.pride) for (const e of [-26, 26]) RAINBOW.forEach((c, q) => { const col = new THREE.Color(c); w > dd ? cross.top(x + ox + e + (q - 2.5) * .9, z + oz, .9, ROAD - 1, .035, col) : cross.top(x + ox, z + oz + e + (q - 2.5) * .9, ROAD - 1, .9, .035, col) });
      else for (const e of [-26, 26]) for (let q = 0; q < 7; q++) w > dd ? cross.top(x + ox + e, z + oz + (q - 3) * 1.8, 4, .9, .035, white) : cross.top(x + ox + (q - 3) * 1.8, z + oz + e, .9, 4, .035, white);
    }
    // farolas y árboles en la acera
    for (const [cx, cz] of [[-27, -27], [27, -27], [27, 27], [-27, 27]]) { city.lamps.push([x + cx, z + cz]); city.corners.push({ x: x + cx * .96, z: z + cz * .96, d, used: false }) }
    if (reserved.has(i + j * NX)) continue;
    for (let q = -1; q <= 1; q++) for (const s of [-1, 1]) { if (R() < st.trees) addTree(st.tree || 'plane', x + q * 17 + 5, z + s * 27.5, .8 + R() * .5); if (R() < st.trees) addTree(st.tree || 'plane', x + s * 27.5, z + q * 17 + 5, .8 + R() * .5) }
    const tall = st.maxH > 70 && R() < .35;
    const quads = tall ? [[0, 0, 46]] : [[-12.5, -12.5, 22], [12.5, -12.5, 22], [12.5, 12.5, 22], [-12.5, 12.5, 22]];
    for (const [qx, qz, qs] of quads) {
      const px = x + qx, pz = z + qz, face = Math.abs(qx) < 1 ? 0 : (R() < .5 ? Math.atan2(qx, 0) : (qz > 0 ? 0 : Math.PI));
      const u = R();
      if (!tall && u > st.density) { // solar: parque pequeño
        grass.top(px, pz, qs, qs, .3); for (let t = 0; t < 3; t++) addTree(st.tree || 'plane', px + (R() - .5) * 16, pz + (R() - .5) * 16, .9 + R() * .6);
        city.lots.push({ x: px, z: pz, s: qs, d, face, park: true, used: false }); continue;
      }
      if (!tall && R() < .13) { city.lots.push({ x: px, z: pz, s: qs, d, face: qz > 0 ? 0 : Math.PI, fx: qx > 0 ? 1 : -1, fz: qz > 0 ? 1 : -1, park: false, used: false }); continue } // solar reservado para tiendas, focos, refugios…
      const bay = 3, fl = 3.2, w = Math.max(9, Math.round((qs - R() * 6) / bay) * bay), dp = Math.max(9, Math.round((qs - R() * 6) / bay) * bay);
      let h = st.minH + (st.maxH - st.minH) * Math.pow(R(), tall ? .6 : 1.6); if (tall) h = Math.max(h, st.maxH * .6); h = Math.max(2, Math.round(h / fl)) * fl;
      const col = st.palette[Math.floor(R() * st.palette.length)], style = h > 60 ? (R() < .7 ? 'glass' : 'concrete') : h > 28 ? (R() < .5 ? 'concrete' : 'stucco') : (hashStr(col) % 3 ? 'stucco' : 'brick');
      const e = dmat(d, col + style, () => M.facade(new THREE.Color(col).getHex(), style, Math.round(h / fl)));
      e.buf.walls(px, pz, w, dp, .26, h); roofCol.set(col).multiplyScalar(.55);
      if ((st.roof === 'gable' || st.roof === 'mansard') && h < 30) roofs.gable(px, pz, w + .8, dp + .8, h, st.roof === 'mansard' ? 2.4 : 3.6 + R() * 2); else { roofs.top(px, pz, w, dp, h, roofCol.clone()); if (h > 20 && R() < .6) { const rw = 3 + R() * 4; roofs.box(px + (R() - .5) * (w - rw - 2), pz + (R() - .5) * (dp - rw - 2), rw, rw, h, h + 2 + R() * 3, roofCol.clone().multiplyScalar(.8)) } if (tall && h > 60) roofs.box(px, pz, w * .5, dp * .5, h, h + 8, roofCol.clone()) }
      addBox(px, pz, w, dp, h, 'b');
    }
  }
  // mallas del edificado por barrio
  city.districts.forEach(d => d.mats.forEach(e => { const m = new THREE.Mesh(e.buf.geo(THREE), e.mat); m.castShadow = m.receiveShadow = true; group.add(m); e.buf = null }));
  const roofM = (M.roof ? M.roof('flat') : new THREE.MeshStandardMaterial({ roughness: .9 })).clone(); roofM.vertexColors = true; roofM.color.set(0xffffff);
  const rg = roofs.geo(THREE); if (!rg.getAttribute('color')) roofM.vertexColors = false; else { const ca = rg.getAttribute('color'), n = rg.getAttribute('position').count; if (ca.count < n) { const arr = new Float32Array(n * 3).fill(.45); rg.setAttribute('color', new THREE.BufferAttribute(arr, 3)) } }
  const roofMesh = new THREE.Mesh(rg, roofM); roofMesh.castShadow = true; group.add(roofMesh);
  side.forEach((b, col) => { const m = new THREE.Mesh(b.geo(THREE), M.sidewalk(new THREE.Color(col).getHex())); m.receiveShadow = true; group.add(m) });
  if (grass.v) { const m = new THREE.Mesh(grass.geo(THREE), M.grass); m.receiveShadow = true; group.add(m) }
  const mk = new THREE.Mesh(marks.geo(THREE), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); group.add(mk);
  if (cross.v) { const m = new THREE.Mesh(cross.geo(THREE), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -3 })); m.receiveShadow = true; group.add(m) }

  // --- árboles y farolas instanciados ---
  const dummy = new THREE.Object3D(), inst = (geo, mat, pts, fn) => { const m = new THREE.InstancedMesh(geo, mat, pts.length); pts.forEach((p, k) => { fn(p, dummy); dummy.updateMatrix(); m.setMatrixAt(k, dummy.matrix) }); m.castShadow = true; group.add(m); return m };
  const trunkM = new THREE.MeshStandardMaterial({ color: 0x6b4a32, roughness: 1 });
  for (const type in treeP) {
    const [col, kind] = TREES[type] || TREES.plane, pts = treeP[type], leaf = new THREE.MeshStandardMaterial({ color: col, roughness: .9, flatShading: true });
    if (kind === 2) { inst(new THREE.CylinderGeometry(.16, .28, 8, 6).translate(0, 4, 0), trunkM, pts, (p, o) => { o.position.set(p[0], .26, p[1]); o.scale.setScalar(p[2]); o.rotation.set(0, p[0], .06) }); const g = new THREE.ConeGeometry(3.2, 1.4, 7).translate(0, 8.3, 0); inst(g, leaf, pts, (p, o) => { o.position.set(p[0] + .45 * p[2], .26, p[1]); o.scale.setScalar(p[2]); o.rotation.set(0, p[1], 0) }) }
    else if (kind === 3) { inst(new THREE.CylinderGeometry(.18, .3, 3, 6).translate(0, 1.5, 0), trunkM, pts, (p, o) => { o.position.set(p[0], .26, p[1]); o.scale.setScalar(p[2]); o.rotation.set(0, 0, 0) }); inst(new THREE.ConeGeometry(2.2, 7, 7).translate(0, 6, 0), leaf, pts, (p, o) => { o.position.set(p[0], .26, p[1]); o.scale.setScalar(p[2]) }) }
    else { inst(new THREE.CylinderGeometry(.2, .32, 4, 6).translate(0, 2, 0), trunkM, pts, (p, o) => { o.position.set(p[0], .26, p[1]); o.scale.setScalar(p[2]); o.rotation.set(0, 0, 0) }); inst(new THREE.IcosahedronGeometry(2.6, 1).scale(1, .85, 1).translate(0, 5.6, 0), leaf, pts, (p, o) => { o.position.set(p[0], .26, p[1]); o.scale.setScalar(p[2]); o.rotation.set(0, p[0] * 3, 0) }) }
    pts.forEach(p => addBox(p[0], p[1], .7, .7, 4, 't'));
  }
  const poleM = new THREE.MeshStandardMaterial({ color: 0x2b2f3a, roughness: .6, metalness: .5 });
  inst(new THREE.CylinderGeometry(.09, .13, 6, 6).translate(0, 3, 0), poleM, city.lamps, (p, o) => { o.position.set(p[0], .26, p[1]); o.scale.setScalar(1); o.rotation.set(0, 0, 0) });
  const bulbM = new THREE.MeshStandardMaterial({ color: 0xfff1cc, emissive: 0xffd79a, emissiveIntensity: 0 });
  const bulbs = inst(new THREE.SphereGeometry(.32, 8, 6).translate(0, 6.2, 0), bulbM, city.lamps, (p, o) => { o.position.set(p[0], .26, p[1]) }); bulbs.castShadow = false; bulbs.userData.night = true; gfx.nightMeshes.add(bulbs);

  // --- mar y horizonte ---
  if (def.sea) {
    const ax = def.sea === 'east' || def.sea === 'west', sg = def.sea === 'east' || def.sea === 'south' ? 1 : -1, len = (ax ? D : W) + 600, off = (ax ? W : D) / 2;
    const sand = new THREE.Mesh(new THREE.PlaneGeometry(ax ? 46 : len, ax ? len : 46).rotateX(-Math.PI / 2), M.sand); sand.position.set(ax ? sg * (off + 23) : 0, .05, ax ? 0 : sg * (off + 23)); sand.receiveShadow = true; group.add(sand);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(ax ? 900 : len + 900, ax ? len + 900 : 900).rotateX(-Math.PI / 2), M.water); sea.position.set(ax ? sg * (off + 46 + 450) : 0, -.3, ax ? 0 : sg * (off + 46 + 450)); group.add(sea);
    city.sea = { ax, sg, at: off + 46 };
  }
  const far = Math.max(W, D) / 2 + 260, hz = new THREE.Group(), hr = rng(7 + hashStr(def.id));
  const hm = new THREE.MeshStandardMaterial({ color: def.backdrop === 'skyline' ? 0x5b6a86 : 0x6f8f7a, roughness: 1, flatShading: true, fog: true });
  for (let a = 0; a < 64; a++) {
    const an = a / 64 * Math.PI * 2, x = Math.cos(an) * far * (1 + hr() * .25), z = Math.sin(an) * far * (1 + hr() * .25);
    if (city.sea) { const v = city.sea.ax ? x * city.sea.sg : z * city.sea.sg; if (v > far * .55) continue }
    let m; if (def.backdrop === 'skyline') { const h = 60 + hr() * 160; m = new THREE.Mesh(new THREE.BoxGeometry(30 + hr() * 30, h, 30 + hr() * 30), hm); m.position.set(x, h / 2, z) }
    else if (def.backdrop === 'flat') continue;
    else { const h = (def.backdrop === 'mountains' ? 150 : 70) * (.6 + hr()); m = new THREE.Mesh(new THREE.ConeGeometry(h * 1.5, h, 6), hm); m.position.set(x, h / 2 - 4, z); m.rotation.y = hr() * 3 }
    hz.add(m);
  }
  group.add(hz);

  // --- utilidades de juego ---
  city.setFree = (d, k) => { d.free = k; const g = new THREE.Color(); d.mats.forEach(e => { const l = e.base.r * .3 + e.base.g * .59 + e.base.b * .11; g.setRGB(l * .62, l * .62, l * .66); e.mat.color.copy(g).lerp(e.base, k) }) };
  city.takeLot = (d, park) => { const pool = city.lots.filter(l => !l.used && (!d || l.d === d) && (park === undefined || l.park === park)); const l = pool[Math.floor(R() * pool.length)] || city.lots.find(l => !l.used && (!d || l.d === d)) || city.lots.find(l => !l.used); if (l) l.used = true; return l };
  city.takeCorner = d => { const pool = city.corners.filter(c => !c.used && (!d || c.d === d)); const c = pool[Math.floor(R() * pool.length)]; if (c) c.used = true; return c };
  city.spawn = () => { const s = def.spawn || [Math.floor(NX / 2), Math.floor(NZ / 2)]; const p = { x: bx(s[0]) + 2, z: bz(s[1]) + 24 }; city.collide(p, .6); return p };
  // punto aleatorio en una acera / en un carril
  city.sidewalkPoint = (r = R) => { const i = Math.floor(r() * NX), j = Math.floor(r() * NZ), s = r() < .5 ? -1 : 1, t = (r() - .5) * 54; return r() < .5 ? { x: bx(i) + t, z: bz(j) + s * 28.4 } : { x: bx(i) + s * 28.4, z: bz(j) + t } };
  city.R = R;
  return city;
}
