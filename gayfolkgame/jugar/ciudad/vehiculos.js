// GAYFOLK: Pride City — vehículos procedurales low-poly.
// Sin efectos al importar: geometrías, materiales y texturas se crean de forma perezosa.
// Cada tipo se «hornea» una sola vez (mallas fusionadas por material) y se reutiliza
// en todas las instancias: pocos draw calls y geometrías compartidas.

export const VEHICLES = {
  descapotable: { len: 4.7, wid: 1.9, height: 1.35, maxSpeed: 36, accel: 7, brake: 14, turn: 2.0, grip: 0.8, seat: [0.4, 0.6, -0.02], open: true, seats: 4 },
  deportivo: { len: 4.4, wid: 2.0, height: 1.2, maxSpeed: 46, accel: 11, brake: 18, turn: 2.3, grip: 0.92, seat: [0.4, 0.42, -0.4], open: false, seats: 2 },
  taxi: { len: 4.5, wid: 1.85, height: 1.62, maxSpeed: 34, accel: 6.5, brake: 14, turn: 2.0, grip: 0.85, seat: [0.4, 0.5, 0.0], open: false, seats: 4 },
  furgo: { len: 4.4, wid: 1.85, height: 2.3, maxSpeed: 28, accel: 4.5, brake: 11, turn: 1.7, grip: 0.75, seat: [0.42, 0.8, 1.15], open: false, seats: 6 },
  bus: { len: 10.5, wid: 2.55, height: 3.2, maxSpeed: 24, accel: 3, brake: 9, turn: 1.1, grip: 0.7, seat: [0.7, 1.05, 4.3], open: false, seats: 12 },
  scooter: { len: 1.85, wid: 0.7, height: 1.15, maxSpeed: 26, accel: 6, brake: 12, turn: 2.8, grip: 0.7, seat: [0, 0.84, -0.3], open: true, seats: 2 },
  carroza: { len: 9.1, wid: 2.65, height: 4.3, maxSpeed: 16, accel: 2, brake: 8, turn: 0.9, grip: 0.65, seat: [0.6, 1.0, 3.5], open: false, seats: 8 },
};

export const CAR_COLORS = [
  0xff3b6b, 0xff7a1a, 0xffd21f, 0x35d07f, 0x19c3d6,
  0x2f7dff, 0x8a4dff, 0xff4fd0, 0xe8263a, 0xf5f1e6,
];

const DEFAULT_COLOR = {
  descapotable: 0xff3b6b, deportivo: 0xe8263a, taxi: 0xffc61a, furgo: 0x19c3d6,
  bus: 0x2f7dff, scooter: 0x35d07f, carroza: 0xff4fd0,
};
const RAINBOW = [0xff3b3b, 0xff9a1a, 0xffe234, 0x2fd45a, 0x2f7dff, 0xa646ff];

let T = null; // referencia a THREE (se fija en buildVehicle)
const GEO = new Map(), MAT = new Map(), TEX = new Map(), BAKED = new Map();

// ---------- geometrías en caché ----------
function geo(key, make) {
  let g = GEO.get(key);
  if (!g) { g = make(); GEO.set(key, g); }
  return g;
}
const box = (w, h, d) => geo(`b${w},${h},${d}`, () => new T.BoxGeometry(w, h, d));
const cylX = (r, w, s = 12) => geo(`cx${r},${w},${s}`, () => new T.CylinderGeometry(r, r, w, s).rotateZ(Math.PI / 2));
const cylY = (r, h, s = 12, r2 = r) => geo(`cy${r},${h},${s},${r2}`, () => new T.CylinderGeometry(r2, r, h, s));
const cylZ = (r, d, s = 12) => geo(`cz${r},${d},${s}`, () => new T.CylinderGeometry(r, r, d, s).rotateX(Math.PI / 2));
const sph = (r, ws = 8, hs = 6) => geo(`s${r},${ws},${hs}`, () => new T.SphereGeometry(r, ws, hs));
// medio disco (mitad superior) con eje en X: paso de rueda / guardabarros
const halfX = (r, w, s = 8) => geo(`hx${r},${w},${s}`, () => new T.CylinderGeometry(r, r, w, s, 1, false, 0, Math.PI).rotateZ(Math.PI / 2));

// Perfil lateral [z,y] extruido a lo ancho (X), centrado. bevel = canto biselado.
function prof(key, pts, width, bevel = 0) {
  return geo('p' + key, () => {
    const s = new T.Shape();
    pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])));
    const depth = width - 0 * bevel;
    const g = new T.ExtrudeGeometry(s, { depth, steps: 1, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1 });
    g.translate(0, 0, -depth / 2);
    g.rotateY(-Math.PI / 2);
    return g;
  });
}

// Tronco de pirámide: base w1×l1 en y=0, techo w2×l2 en y=h desplazado dz.
function frustum(w1, l1, w2, l2, h, dz = 0) {
  return geo(`f${w1},${l1},${w2},${l2},${h},${dz}`, () => {
    const A = [[-w1 / 2, 0, -l1 / 2], [w1 / 2, 0, -l1 / 2], [w1 / 2, 0, l1 / 2], [-w1 / 2, 0, l1 / 2]];
    const B = [[-w2 / 2, h, dz - l2 / 2], [w2 / 2, h, dz - l2 / 2], [w2 / 2, h, dz + l2 / 2], [-w2 / 2, h, dz + l2 / 2]];
    const quads = [[A[3], A[2], B[2], B[3]], [A[1], A[0], B[0], B[1]], [A[2], A[1], B[1], B[2]], [A[0], A[3], B[3], B[0]], [B[3], B[2], B[1], B[0]], [A[0], A[1], A[2], A[3]]];
    const pos = [];
    for (const q of quads) for (const i of [0, 1, 2, 0, 2, 3]) pos.push(...q[i]);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
    g.computeVertexNormals();
    return g;
  });
}

// Forma plana (en XY, normal +Z) a partir de puntos.
function flat(key, pts) {
  return geo('sh' + key, () => {
    const s = new T.Shape();
    pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])));
    return new T.ShapeGeometry(s);
  });
}
const flower = () => {
  const pts = [];
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, r = 0.17 * (0.55 + 0.45 * Math.abs(Math.cos(2.5 * a))); pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  return flat('flower', pts);
};
const heart = () => geo('heart', () => {
  const s = new T.Shape();
  for (let i = 0; i < 22; i++) {
    const t = i / 22 * Math.PI * 2;
    const x = 16 * Math.sin(t) ** 3 * 0.035, y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.035;
    i ? s.lineTo(x, y) : s.moveTo(x, y);
  }
  const g = new T.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false });
  g.translate(0, 0, -0.08);
  return g;
});

// ---------- texturas de canvas (perezosas) ----------
function tex(key, w, h, draw) {
  let t = TEX.get(key);
  if (!t) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    TEX.set(key, t);
  }
  return t;
}
const hexCss = (h) => '#' + h.toString(16).padStart(6, '0');
const texChecker = () => tex('checker', 256, 16, (c, w, h) => {
  for (let i = 0; i < 32; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#111' : '#fff'; c.fillRect(i * 8, j * 8, 8, 8); }
});
const texRainbow = () => tex('rainbow', 8, 48, (c, w, h) => {
  RAINBOW.forEach((col, i) => { c.fillStyle = hexCss(col); c.fillRect(0, i * 8, w, 8); });
});
const texLabel = (key, text, fg, bg, w = 256, h = 64) => tex(key, w, h, (c) => {
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  c.fillStyle = fg; c.font = `bold ${Math.round(h * 0.72)}px Arial, Helvetica, sans-serif`;
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, h / 2 + 2);
});
const texGlow = () => tex('glow', 64, 128, (c, w, h) => {
  // mancha elíptica suave, más intensa cerca del coche (parte alta del canvas)
  c.translate(w / 2, h * 0.3); c.scale(1, 2.6);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, w / 2);
  g.addColorStop(0, 'rgba(255,240,196,1)'); g.addColorStop(0.45, 'rgba(255,232,170,0.4)'); g.addColorStop(1, 'rgba(255,228,160,0)');
  c.fillStyle = g; c.fillRect(-w, -h, w * 2, h * 2);
});

// ---------- materiales en caché ----------
function mat(key, make) {
  let m = MAT.get(key);
  if (!m) { m = make(); m.name = key; MAT.set(key, m); }
  return m;
}
const std = (o) => new T.MeshStandardMaterial(o);
// color liso genérico
const col = (hex, rough = 0.6, metal = 0.05, flatS = true) => mat(`c${hex},${rough},${metal},${flatS}`, () => std({ color: hex, roughness: rough, metalness: metal, flatShading: flatS }));
const paintMat = (hex) => mat('paint' + hex, () => std({ color: hex, roughness: 0.42, metalness: 0.22, flatShading: true }));
const M = {
  glass: () => mat('glass', () => std({ color: 0x1d3358, roughness: 0.18, metalness: 0.35, flatShading: true })),
  clear: () => mat('clear', () => std({ color: 0xa8d8f0, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.42, side: T.DoubleSide })),
  chrome: () => mat('chrome', () => std({ color: 0xdfe5ec, roughness: 0.3, metalness: 0.35, flatShading: true })),
  dark: () => col(0x22242a, 0.75),
  black: () => col(0x101114, 0.6),
  white: () => col(0xf6f3ea, 0.5),
  orange: () => mat('orange', () => std({ color: 0xff9a1a, roughness: 0.4, emissive: 0xff7a00, emissiveIntensity: 0.25 })),
  wheel: () => mat('wheel', () => std({ vertexColors: true, roughness: 0.65, metalness: 0.15, flatShading: true })),
  headOff: () => mat('headOff', () => std({ color: 0xfff6d6, roughness: 0.25, emissive: 0xfff0b0, emissiveIntensity: 0.12 })),
  headOn: () => mat('headOn', () => std({ color: 0xfffbe8, roughness: 0.25, emissive: 0xffefb0, emissiveIntensity: 2.4 })),
  tailOff: () => mat('tailOff', () => std({ color: 0xb3161c, roughness: 0.35, emissive: 0xff0000, emissiveIntensity: 0.08 })),
  tailNight: () => mat('tailNight', () => std({ color: 0xd01a20, roughness: 0.35, emissive: 0xff1010, emissiveIntensity: 0.9 })),
  tailBrake: () => mat('tailBrake', () => std({ color: 0xff3a3a, roughness: 0.35, emissive: 0xff2020, emissiveIntensity: 3 })),
  // rótulos luminosos (taxi, bus): apagado / encendido
  sign: (key, t, on) => mat(`sign${key}${on}`, () => std({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: on ? 1.5 : 0.3, roughness: 0.5 })),
  mapped: (key, t, o = {}) => mat('map' + key, () => std({ map: t, roughness: 0.6, ...o })),
  bulb: (on) => mat('bulb' + on, () => std({ color: 0xfff3c4, roughness: 0.4, emissive: 0xffd76a, emissiveIntensity: on ? 2.6 : 0.2 })),
  disco: (on) => mat('disco' + on, () => std({ color: 0xeef2fa, roughness: 0.2, metalness: 0.4, flatShading: true, emissive: 0x9fb4ff, emissiveIntensity: on ? 0.8 : 0.12 })),
  glow: () => mat('glow', () => new T.MeshBasicMaterial({ map: texGlow(), transparent: true, opacity: 0.3, blending: T.AdditiveBlending, depthWrite: false })),
};

// ---------- constructor temporal + horneado ----------
// Las piezas se colocan en un grupo temporal con un «rol»; luego se fusionan por material/rol.
function builder() {
  const root = new T.Group();
  const add = (g, m, x = 0, y = 0, z = 0, role = '') => {
    const me = new T.Mesh(g, m); me.position.set(x, y, z); me.userData.role = role; root.add(me); return me;
  };
  return {
    root, add,
    paint: (g, x, y, z) => add(g, paintMat(0xffffff), x, y, z, 'paint'),
    head: (g, x, y, z) => add(g, M.headOff(), x, y, z, 'head'),
    tail: (g, x, y, z) => add(g, M.tailOff(), x, y, z, 'tail'),
    night: (g, off, on, x, y, z) => { const me = add(g, off, x, y, z, 'night'); me.userData.on = on; return me; },
  };
}

function bake(root) {
  root.updateMatrixWorld(true);
  const sets = new Map();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const on = o.userData.on, role = o.userData.role;
    const key = role + '|' + (role === 'paint' ? '' : o.material.uuid) + '|' + (on ? on.uuid : '');
    let s = sets.get(key);
    if (!s) { s = { role, material: o.material, on, pos: [], nor: [], uv: [] }; sets.set(key, s); }
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(o.matrixWorld);
    s.pos.push(g.attributes.position.array); s.nor.push(g.attributes.normal.array); s.uv.push(g.attributes.uv.array);
    g.dispose();
  });
  const join = (arrs) => { const out = new Float32Array(arrs.reduce((n, a) => n + a.length, 0)); let o = 0; for (const a of arrs) { out.set(a, o); o += a.length; } return out; };
  const out = [];
  for (const s of sets.values()) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(join(s.pos), 3));
    g.setAttribute('normal', new T.BufferAttribute(join(s.nor), 3));
    g.setAttribute('uv', new T.BufferAttribute(join(s.uv), 2));
    g.computeBoundingSphere();
    out.push({ geometry: g, material: s.material, role: s.role, on: s.on });
  }
  return out;
}

// Instancia un conjunto horneado dentro de `parent`, registrando los roles en v.
function inst(v, parent, key, fn) {
  let list = BAKED.get(key);
  if (!list) { const b = builder(); fn(b); list = bake(b.root); BAKED.set(key, list); }
  for (const e of list) {
    const me = new T.Mesh(e.geometry, e.role === 'paint' ? paintMat(v.color) : e.material);
    if (e.role === 'paint') v._paint.push(me);
    else if (e.role === 'head') v._heads.push(me);
    else if (e.role === 'tail') v._tails.push(me);
    else if (e.role === 'night') v._night.push({ mesh: me, off: e.material, on: e.on });
    const light = e.role === 'head' || e.role === 'tail' || e.material.transparent;
    me.castShadow = !light && e.geometry.boundingSphere.radius > 0.3;
    me.receiveShadow = !light;
    parent.add(me);
  }
}

// ---------- ruedas (una sola malla con colores por vértice, geometría compartida) ----------
function wheelGeo(r, w, white) {
  return geo(`wh${r},${w},${white}`, () => {
    const rx = new T.Matrix4().makeRotationX(Math.PI / 2);
    const parts = [
      [new T.CylinderGeometry(r, r, w, 12).rotateZ(Math.PI / 2), 0x17171a],
      [new T.CylinderGeometry(r * 0.62, r * 0.62, w + 0.024, 8).rotateZ(Math.PI / 2), white ? 0xe9edf2 : 0xc6ccd5],
      [new T.BoxGeometry(w + 0.04, r * 0.98, r * 0.17), 0x7d8490],
      [new T.BoxGeometry(w + 0.04, r * 0.98, r * 0.17).applyMatrix4(rx), 0x7d8490],
      [new T.CylinderGeometry(r * 0.17, r * 0.17, w + 0.07, 6).rotateZ(Math.PI / 2), 0xeef1f5],
    ];
    if (white) parts.splice(1, 0, [new T.CylinderGeometry(r * 0.82, r * 0.82, w + 0.012, 12).rotateZ(Math.PI / 2), 0xf4f1e8]);
    const pos = [], nor = [], colr = [], c = new T.Color();
    for (const [g0, hex] of parts) {
      const g = g0.toNonIndexed(); c.setHex(hex);
      pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
      for (let i = 0; i < g.attributes.position.count; i++) colr.push(c.r, c.g, c.b);
      g.dispose(); g0.dispose();
    }
    const out = new T.BufferGeometry();
    out.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    out.setAttribute('color', new T.Float32BufferAttribute(colr, 3));
    return out;
  });
}

// Cuatro ruedas: las delanteras dentro de un grupo de dirección.
function addWheels(v, { r, w, x, zf, zr, white = false }) {
  const g = wheelGeo(r, w, white);
  for (const z of [zf, zr]) for (const s of [1, -1]) {
    const m = new T.Mesh(g, M.wheel()); m.castShadow = true;
    if (z === zf) {
      const st = new T.Group(); st.position.set(s * x, r, z); st.add(m); v.group.add(st); v.frontWheels.push(st);
    } else { m.position.set(s * x, r, z); v.group.add(m); }
    v.wheels.push(m);
  }
}
// pasos de rueda oscuros a ras de carrocería
function arches(b, r, x, zs) {
  for (const z of zs) for (const s of [1, -1]) b.add(halfX(r + 0.075, 0.03, 9), M.black(), s * x, r, z);
}

// habitáculo: invernadero de cristal oscuro + techo pintado + pilares
function cabin(b, { w1, l1, w2, l2, h, y, z, dz = 0, roof = 0.05, pillars = [] }) {
  b.add(frustum(w1, l1, w2, l2, h, dz), M.glass(), 0, y, z);
  b.paint(box(w2 + 0.05, roof, l2 + 0.05), 0, y + h + roof / 2 - 0.006, z + dz);
  const ang = Math.atan2((w1 - w2) / 2, h);
  for (const pz of pillars) for (const s of [1, -1]) {
    const p = b.paint(box(0.04, h + 0.02, 0.1), s * ((w1 + w2) / 4 + 0.012), y + h / 2, z + pz);
    p.rotation.z = s * ang;
  }
}
function mirrors(b, x, y, z, paint = true) {
  for (const s of [1, -1]) {
    const g = box(0.16, 0.1, 0.07);
    paint ? b.paint(g, s * x, y, z) : b.add(g, M.dark(), s * x, y, z);
  }
}
function plate(b, y, z) { b.add(box(0.46, 0.11, 0.02), M.white(), 0, y, z); }

// =====================================================================
// DESCAPOTABLE — cabrio retro años 60 con aletas y neumáticos de banda blanca
// =====================================================================
function sDescapotable(b) {
  const cream = col(0xfff4dc, 0.6), chrome = M.chrome(), W = 1.75;
  b.paint(prof('cabH', [[0.6, 0.3], [2.2, 0.3], [2.33, 0.45], [2.33, 0.7], [2.12, 0.8], [0.6, 0.86]], W, 0.03), 0, 0, 0);
  b.paint(prof('cabT', [[-0.85, 0.3], [-2.2, 0.3], [-2.3, 0.42], [-2.33, 0.74], [-2.1, 0.83], [-0.85, 0.86]], W, 0.03), 0, 0, 0);
  for (const s of [1, -1]) {
    b.paint(box(0.12, 0.58, 1.5), s * 0.845, 0.59, -0.125);                                   // puertas
    b.paint(prof('cabFin', [[-0.8, 0.84], [-2.3, 0.84], [-2.46, 1.08], [-2.2, 1.0]], 0.1, 0.02), s * 0.83, 0, 0); // aletas
    b.add(box(0.02, 0.05, 4.3), chrome, s * 0.915, 0.66, 0);                                  // moldura lateral
    b.add(box(0.015, 0.14, 1.9), cream, s * 0.912, 0.5, -0.9);                                // franja bicolor
    b.tail(cylZ(0.085, 0.06, 8), s * 0.83, 0.95, -2.4);
    b.add(cylZ(0.11, 0.04, 8), chrome, s * 0.83, 0.95, -2.385);
    b.tail(box(0.26, 0.09, 0.04), s * 0.5, 0.62, -2.36);
    b.add(cylZ(0.15, 0.06, 10), chrome, s * 0.66, 0.63, 2.33);                                // aro del faro
    b.head(cylZ(0.115, 0.08, 10), s * 0.66, 0.63, 2.34);
    b.add(cylZ(0.05, 0.05, 6), M.orange(), s * 0.66, 0.44, 2.37);
    b.add(box(0.08, 0.2, 0.1), chrome, s * 0.45, 0.42, 2.42);                                 // topes del parachoques
    b.add(box(0.14, 0.09, 0.06), chrome, s * 0.97, 0.93, 0.5);                                // retrovisores
    // asientos delanteros
    b.add(box(0.64, 0.16, 0.56), cream, s * 0.4, 0.5, -0.02);
    const r = b.add(box(0.64, 0.5, 0.13), cream, s * 0.4, 0.76, -0.33); r.rotation.x = -0.14;
  }
  b.add(box(1.6, 0.1, 1.5), M.dark(), 0, 0.37, -0.125);                                       // suelo
  b.add(box(1.5, 0.16, 0.4), cream, 0, 0.5, -0.56);                                           // banqueta trasera
  b.add(box(1.5, 0.46, 0.12), cream, 0, 0.74, -0.8).rotation.x = -0.1;
  b.add(box(1.62, 0.16, 0.3), cream, 0, 0.9, -0.98);                                          // capota plegada
  b.add(box(1.58, 0.2, 0.16), M.dark(), 0, 0.8, 0.54);                                        // salpicadero
  const sw = b.add(geo('steer', () => new T.TorusGeometry(0.17, 0.022, 4, 10)), cream, 0.4, 0.92, 0.36); sw.rotation.x = -0.45;
  b.add(cylZ(0.02, 0.2, 5), chrome, 0.4, 0.88, 0.45);
  // parabrisas con marco cromado
  const ws = b.add(box(1.56, 0.42, 0.025), M.clear(), 0, 1.06, 0.6); ws.rotation.x = -0.36;
  const top = b.add(box(1.64, 0.045, 0.05), chrome, 0, 1.262, 0.526); top.rotation.x = -0.36;
  for (const s of [1, -1]) { const p = b.add(box(0.045, 0.46, 0.05), chrome, s * 0.8, 1.06, 0.6); p.rotation.x = -0.36; }
  // frontal y trasera
  b.add(box(1.0, 0.2, 0.04), chrome, 0, 0.6, 2.35);
  for (let i = 0; i < 4; i++) b.add(box(0.9, 0.025, 0.05), M.dark(), 0, 0.535 + i * 0.045, 2.355);
  b.add(box(1.92, 0.12, 0.14), chrome, 0, 0.4, 2.36);
  b.add(box(1.92, 0.12, 0.14), chrome, 0, 0.4, -2.34);
  b.add(box(0.06, 0.05, 0.9), chrome, 0, 0.86, 1.5);                                          // adorno del capó
  plate(b, 0.6, -2.375);
  arches(b, 0.34, 0.91, [1.45, -1.45]);
}

// =====================================================================
// DEPORTIVO — cuña ochentera, faros escamoteables, persiana y alerón
// =====================================================================
function sDeportivo(b) {
  const dark = M.dark(), black = M.black();
  b.paint(prof('depB', [[-2.2, 0.3], [2.05, 0.3], [2.2, 0.36], [2.2, 0.48], [0.55, 0.74], [-1.9, 0.83], [-2.2, 0.8]], 1.8, 0.03), 0, 0, 0);
  cabin(b, { w1: 1.62, l1: 1.9, w2: 1.3, l2: 0.74, h: 0.37, y: 0.76, z: -0.45, dz: -0.12, roof: 0.04, pillars: [-0.1] });
  // persiana trasera
  for (let i = 0; i < 4; i++) { const t = 0.16 + i * 0.22; b.add(box(1.5 - 0.28 * t, 0.03, 0.13), black, 0, 0.785 + 0.37 * t, -1.41 + 0.46 * t); }
  // alerón
  b.paint(box(1.78, 0.045, 0.34), 0, 1.1, -1.98);
  for (const s of [1, -1]) {
    b.add(box(0.05, 0.26, 0.2), black, s * 0.62, 0.95, -1.98);
    b.paint(box(0.04, 0.16, 0.4), s * 0.89, 1.07, -1.98);
    b.add(box(0.02, 0.09, 2.3), black, s * 0.935, 0.37, 0);                                   // taloneras
    b.add(box(0.03, 0.15, 0.4), black, s * 0.93, 0.58, -0.78);                                // tomas de aire
    b.add(box(0.3, 0.05, 0.03), M.orange(), s * 0.72, 0.44, 2.215);
    b.head(box(0.2, 0.05, 0.03), s * 0.42, 0.44, 2.215);                                      // luces de posición
    b.add(cylZ(0.05, 0.12, 6), M.chrome(), s * 0.5, 0.36, -2.24);                             // escapes
    b.add(box(0.5, 0.012, 0.5), black, s * 0.4, 0.652, 1.1).rotation.x = 0.156;               // rejillas del capó
    b.paint(prof('depFf', [[0.8, 0.3], [1.9, 0.3], [1.82, 0.6], [1.6, 0.76], [1.1, 0.8], [0.88, 0.7]], 0.14, 0.02), s * 0.88, 0, 0);   // aletas delanteras
    b.paint(prof('depFr', [[-1.9, 0.3], [-0.8, 0.3], [-0.86, 0.74], [-1.1, 0.86], [-1.62, 0.88], [-1.84, 0.8]], 0.14, 0.02), s * 0.88, 0, 0); // aletas traseras
  }
  mirrors(b, 0.9, 0.85, 0.2);
  b.add(box(1.84, 0.1, 0.1), black, 0, 0.36, 2.2);                                            // labio delantero
  b.add(box(1.76, 0.2, 0.03), black, 0, 0.66, -2.225);                                        // panel trasero
  b.tail(box(1.6, 0.09, 0.03), 0, 0.68, -2.24);                                               // tira de pilotos
  b.add(box(1.84, 0.12, 0.1), black, 0, 0.38, -2.2);
  plate(b, 0.52, -2.245);
  arches(b, 0.33, 0.972, [1.35, -1.35]);
}
// faro escamoteable (pivota por su borde trasero)
function sPod(b) {
  b.paint(box(0.36, 0.1, 0.3), 0, -0.03, 0.15);
  b.add(box(0.32, 0.085, 0.02), M.black(), 0, -0.035, 0.302);
  b.head(box(0.27, 0.06, 0.02), 0, -0.035, 0.31);
}

// =====================================================================
// TAXI — berlina con franja de cuadros y rótulo luminoso
// =====================================================================
function sTaxi(b) {
  const dark = M.dark();
  b.paint(prof('taxB', [[-2.2, 0.32], [2.15, 0.32], [2.25, 0.42], [2.25, 0.72], [2.1, 0.8], [0.85, 0.87], [-1.35, 0.89], [-2.15, 0.85], [-2.25, 0.74], [-2.25, 0.42]], 1.7, 0.03), 0, 0, 0);
  cabin(b, { w1: 1.62, l1: 2.5, w2: 1.38, l2: 1.6, h: 0.52, y: 0.88, z: -0.3, dz: -0.1, pillars: [-0.12] });
  const ck = M.mapped('checker', texChecker());
  for (const s of [1, -1]) {
    const c = b.add(geo('ckPlane', () => new T.PlaneGeometry(3.0, 0.13)), ck, s * 0.884, 0.68, -0.1); c.rotation.y = s * Math.PI / 2;
    for (const z of [0.62, -0.3, -1.18]) b.add(box(0.012, 0.5, 0.02), dark, s * 0.882, 0.6, z); // juntas de puerta
    for (const z of [0.4, -0.5]) b.add(box(0.02, 0.03, 0.13), M.chrome(), s * 0.888, 0.79, z);  // manillas
    b.head(box(0.32, 0.14, 0.05), s * 0.66, 0.64, 2.262);
    b.add(box(0.12, 0.14, 0.05), M.orange(), s * 0.88, 0.64, 2.24);
    b.tail(box(0.34, 0.14, 0.05), s * 0.66, 0.68, -2.262);
    b.add(box(0.1, 0.14, 0.05), M.orange(), s * 0.88, 0.68, -2.24);
  }
  mirrors(b, 0.95, 0.95, 0.75);
  b.add(box(0.96, 0.15, 0.04), dark, 0, 0.64, 2.265);                                         // parrilla
  for (let i = 0; i < 3; i++) b.add(box(0.9, 0.018, 0.05), M.chrome(), 0, 0.6 + i * 0.04, 2.27);
  b.add(box(1.8, 0.15, 0.14), dark, 0, 0.42, 2.24);
  b.add(box(1.8, 0.15, 0.14), dark, 0, 0.42, -2.24);
  plate(b, 0.43, 2.315); plate(b, 0.43, -2.315);
  // rótulo TAXI + luz verde de libre
  const t = texLabel('taxi', 'TAXI', '#111', '#ffe36a');
  b.add(box(0.2, 0.04, 0.2), dark, 0, 1.47, -0.4);
  b.night(box(0.56, 0.17, 0.16), M.sign('taxi', t, 0), M.sign('taxi', t, 1), 0, 1.57, -0.4);
  b.night(box(0.1, 0.06, 0.08), mat('green0', () => std({ color: 0x35e06a, emissive: 0x20ff60, emissiveIntensity: 0.4 })), mat('green1', () => std({ color: 0x35e06a, emissive: 0x20ff60, emissiveIntensity: 2.5 })), -0.5, 1.49, -0.2);
  arches(b, 0.32, 0.885, [1.38, -1.38]);
}

// =====================================================================
// FURGO — camper hippie bicolor con baca, tabla de surf y flores
// =====================================================================
function sFurgo(b) {
  const cream = col(0xfff6e2, 0.5), chrome = M.chrome(), glass = M.glass();
  b.paint(prof('furL', [[-2.15, 0.34], [2.0, 0.34], [2.15, 0.5], [2.2, 1.1], [-2.2, 1.1], [-2.2, 0.5]], 1.7, 0.04), 0, 0, 0);
  b.add(prof('furU', [[-2.2, 1.1], [2.2, 1.1], [2.05, 1.62], [1.72, 1.92], [-2.0, 1.92], [-2.2, 1.72]], 1.66, 0.04), cream, 0, 0, 0);
  b.add(box(1.8, 0.05, 4.44), cream, 0, 1.1, 0);                                              // cintura
  for (const s of [1, -1]) {
    for (const z of [-1.42, -0.52, 0.38]) b.add(box(0.02, 0.4, 0.74), glass, s * 0.875, 1.47, z);
    b.add(box(0.02, 0.4, 0.62), glass, s * 0.875, 1.47, 1.3);
    const w = b.add(box(0.74, 0.42, 0.02), glass, s * 0.4, 1.37, 2.18); w.rotation.x = -0.29; // parabrisas partido
    b.add(cylZ(0.165, 0.05, 10), chrome, s * 0.55, 0.8, 2.22);
    b.head(cylZ(0.13, 0.07, 10), s * 0.55, 0.8, 2.225);
    b.add(cylZ(0.05, 0.05, 6), M.orange(), s * 0.55, 1.02, 2.24);
    b.tail(cylZ(0.085, 0.05, 8), s * 0.68, 0.8, -2.245);
    b.add(cylZ(0.05, 0.05, 6), M.orange(), s * 0.68, 0.98, -2.245);
    b.add(box(0.012, 0.6, 0.02), M.dark(), s * 0.892, 0.75, 0.95);                            // junta de puerta
    b.add(box(0.14, 0.2, 0.06), chrome, s * 1.0, 1.4, 1.75);                                  // retrovisores de oreja
    b.add(box(0.14, 0.03, 0.03), chrome, s * 0.93, 1.34, 1.75);
    // flores
    [[-1.3, 0.78, 0xff4fd0, 1.15], [-0.45, 0.6, 0xffe234, 0.8], [0.25, 0.86, 0xffffff, 0.95]].forEach(([z, y, c, sc], i) => {
      const f = b.add(flower(), col(c, 0.6), s * 0.895, y, z); f.rotation.y = s * Math.PI / 2; f.rotation.z = i; f.scale.setScalar(sc);
      b.add(cylX(0.055 * sc, 0.01, 6), col(c === 0xffe234 ? 0xff7a1a : 0xffb400, 0.6), s * 0.898, y, z);
    });
    // baca: largueros y patas
    b.add(box(0.04, 0.04, 2.9), chrome, s * 0.68, 2.08, -0.25);
    for (const z of [-1.5, -0.25, 1.0]) b.add(box(0.04, 0.14, 0.04), chrome, s * 0.68, 2.0, z);
  }
  for (const z of [-1.6, -0.9, -0.25, 0.4, 1.1]) b.add(box(1.4, 0.03, 0.04), chrome, 0, 2.08, z);
  // equipaje
  const sb = b.add(cylY(0.3, 0.06, 10), col(0xff7a1a, 0.5), -0.3, 2.14, -0.2); sb.scale.set(1, 1, 3.9);
  b.add(box(0.07, 0.065, 2.2), col(0xfff6e2, 0.5), -0.3, 2.142, -0.2);
  b.add(box(0.55, 0.26, 0.8), col(0x8a5a2b, 0.7), 0.36, 2.23, -1.0);
  b.add(box(0.5, 0.2, 0.6), col(0xa646ff, 0.6), 0.36, 2.2, -0.2);
  b.add(cylX(0.13, 0.6, 8), col(0xff3b6b, 0.7), 0.34, 2.23, 0.55);
  // frontal: V crema y emblema
  const vv = b.add(flat('furV', [[-0.82, 0.33], [0.82, 0.33], [0.1, -0.32], [-0.1, -0.32]]), cream, 0, 0.8, 2.232); vv.rotation.x = -0.083;
  b.add(cylZ(0.13, 0.03, 10), chrome, 0, 0.86, 2.245);
  b.add(cylZ(0.085, 0.04, 10), col(0xff4fd0, 0.5), 0, 0.86, 2.25);
  b.add(box(1.1, 0.4, 0.02), glass, 0, 1.48, -2.25);
  b.add(box(1.84, 0.12, 0.12), cream, 0, 0.42, 2.24);
  b.add(box(1.84, 0.12, 0.12), cream, 0, 0.42, -2.24);
  plate(b, 0.56, -2.26);
  arches(b, 0.33, 0.895, [1.3, -1.3]);
}

// =====================================================================
// BUS — autobús urbano con puertas, rótulo de línea y franja arcoíris
// =====================================================================
function sBus(b) {
  const glass = M.glass(), dark = M.dark(), black = M.black(), white = M.white();
  b.paint(prof('busL', [[-5.2, 0.4], [5.1, 0.4], [5.22, 0.55], [5.22, 1.25], [-5.22, 1.25], [-5.22, 0.55]], 2.4, 0.04), 0, 0, 0);
  b.paint(prof('busU', [[-5.22, 1.25], [5.22, 1.25], [5.12, 2.6], [4.9, 2.95], [-5.1, 2.95], [-5.22, 2.8]], 2.4, 0.04), 0, 0, 0);
  b.add(box(2.3, 0.04, 9.8), white, 0, 2.985, -0.1);                                          // techo claro
  const rb = M.mapped('rainbow', texRainbow());
  for (const s of [1, -1]) {
    b.add(box(0.02, 0.95, 9.3), glass, s * 1.25, 1.98, -0.25);                                // banda de ventanas
    for (let z = -4.2; z <= 3.9; z += 1.35) b.paint(box(0.03, 0.95, 0.09), s * 1.256, 1.98, z);
    b.add(box(0.02, 0.1, 10.3), white, s * 1.25, 1.38, 0);
    b.add(box(0.02, 0.22, 10.3), rb, s * 1.25, 1.12, 0);
    b.add(box(0.02, 0.16, 10.3), dark, s * 1.25, 0.5, 0);
    b.head(box(0.4, 0.17, 0.05), s * 0.88, 0.82, 5.262);
    b.add(box(0.14, 0.17, 0.05), M.orange(), s * 1.13, 0.82, 5.25);
    b.tail(box(0.16, 0.42, 0.05), s * 1.0, 1.25, -5.262);
    b.add(box(0.16, 0.14, 0.05), M.orange(), s * 1.0, 1.58, -5.262);
    // retrovisores de brazo
    b.add(box(0.26, 0.05, 0.05), black, s * 1.32, 2.5, 5.2);
    b.add(box(0.07, 0.42, 0.2), black, s * 1.44, 2.32, 5.24);
  }
  // puertas (lado derecho, -X)
  for (const [z, w] of [[4.1, 1.15], [-0.25, 1.4]]) {
    b.paint(box(0.03, 2.05, w + 0.14), -1.262, 1.5, z);
    b.add(box(0.03, 1.9, w), glass, -1.272, 1.5, z);
    b.add(box(0.035, 1.9, 0.05), black, -1.276, 1.5, z);
  }
  // frontal
  const ws = b.add(box(2.22, 1.15, 0.03), glass, 0, 1.88, 5.228); ws.rotation.x = -0.074;
  const t = texLabel('bus', '28 · PRIDE', '#ffb21e', '#0c0c10', 512, 96);
  const d = b.night(box(1.8, 0.32, 0.03), M.sign('bus', t, 0), M.sign('bus', t, 1), 0, 2.78, 5.065); d.rotation.x = -0.56;
  b.add(box(2.48, 0.22, 0.12), dark, 0, 0.52, 5.2);
  b.add(box(1.2, 0.2, 0.03), black, 0, 0.84, 5.265);
  plate(b, 0.52, 5.265);
  // trasera
  b.add(box(1.9, 0.75, 0.03), glass, 0, 2.2, -5.262);
  b.add(box(1.6, 0.5, 0.03), black, 0, 0.95, -5.262);
  b.add(box(2.48, 0.22, 0.12), dark, 0, 0.52, -5.2);
  // aire acondicionado y trampilla
  b.add(prof('busAC', [[-1.2, 0], [1.2, 0], [1.05, 0.2], [-1.05, 0.2]], 1.6, 0.02), white, 0, 3.0, -2.6);
  b.add(box(1.3, 0.12, 1.1), white, 0, 3.05, 1.6);
  arches(b, 0.5, 1.245, [2.9, -2.9]);
}

// =====================================================================
// SCOOTER — tipo vespa (todo cuelga de `body` para que se incline entera)
// =====================================================================
function sScooter(b) {
  const seat = col(0x5a3622, 0.7), chrome = M.chrome();
  // escudo delantero
  const sh = b.paint(box(0.5, 0.56, 0.05), 0, 0.62, 0.36); sh.rotation.x = -0.2;
  const st = b.paint(cylZ(0.25, 0.05, 10), 0, 0.88, 0.305); st.rotation.x = -0.2;
  b.paint(box(0.13, 0.52, 0.1), 0, 0.72, 0.42).rotation.x = -0.2;
  b.paint(box(0.42, 0.05, 0.62), 0, 0.3, 0.1);                                                // plataforma
  b.add(box(0.3, 0.012, 0.5), M.dark(), 0, 0.33, 0.08);
  // carrocería trasera bulbosa
  b.paint(prof('scoR', [[-0.95, 0.52], [-0.88, 0.34], [-0.22, 0.28], [-0.12, 0.5], [-0.2, 0.72], [-0.85, 0.7]], 0.3, 0.05), 0, 0, 0);
  for (const s of [1, -1]) { const c = b.paint(sph(0.2, 8, 5), s * 0.19, 0.47, -0.55); c.scale.set(0.7, 0.95, 1.75); }
  b.add(prof('scoS', [[-0.82, 0.74], [-0.14, 0.74], [-0.16, 0.84], [-0.5, 0.86], [-0.8, 0.84]], 0.26, 0.03), seat, 0, 0, 0);
  b.tail(box(0.11, 0.07, 0.04), 0, 0.6, -1.0);
  b.add(box(0.2, 0.11, 0.015), M.white(), 0, 0.46, -0.99);
  b.add(cylZ(0.04, 0.5, 6), chrome, -0.2, 0.26, -0.5);                                        // escape
  b.add(box(0.03, 0.03, 0.3), chrome, 0, 0.9, -0.92);                                         // portabultos
}
// conjunto de dirección (gira con rotation.y): guardabarros, horquilla, manillar, faro
function sScooterFront(b) {
  const chrome = M.chrome(), dark = M.dark();
  b.paint(halfX(0.27, 0.16, 8), 0, 0.22, 0);
  b.add(box(0.035, 0.5, 0.045), chrome, 0.085, 0.46, -0.02);
  const c = b.paint(cylY(0.05, 0.36, 6), 0, 0.84, -0.1); c.rotation.x = -0.2;
  b.paint(box(0.3, 0.1, 0.13), 0, 1.02, -0.12);                                               // carcasa del manillar
  const hl = b.paint(sph(0.11, 8, 5), 0, 1.02, -0.06); hl.scale.set(1, 1, 1.1);
  b.add(cylZ(0.085, 0.03, 10), chrome, 0, 1.02, 0.05);
  b.head(cylZ(0.07, 0.04, 10), 0, 1.02, 0.055);
  for (const s of [1, -1]) {
    b.add(cylX(0.022, 0.16, 6), chrome, s * 0.22, 1.02, -0.13);
    b.add(cylX(0.03, 0.12, 6), dark, s * 0.31, 1.02, -0.13);                                  // puños
    b.add(box(0.015, 0.2, 0.015), chrome, s * 0.24, 1.13, -0.13);                             // retrovisores
    b.add(cylZ(0.055, 0.015, 8), chrome, s * 0.25, 1.24, -0.13);
  }
}

// =====================================================================
// CARROZA — camión plataforma del Orgullo: globos, altavoces, corazón y bola de discoteca
// =====================================================================
function sCarroza(b) {
  const dark = M.dark(), black = M.black(), chrome = M.chrome(), glass = M.glass();
  const gold = col(0xffc83a, 0.35, 0.3), magenta = col(0xff2fa8, 0.45, 0.1), purple = col(0x7a35e0, 0.5);
  // cabina
  b.paint(prof('crzC', [[2.7, 0.5], [4.4, 0.5], [4.52, 0.65], [4.52, 1.5], [2.7, 1.5]], 2.3, 0.04), 0, 0, 0);
  cabin(b, { w1: 2.32, l1: 1.74, w2: 2.1, l2: 1.4, h: 0.9, y: 1.52, z: 3.63, dz: -0.1, roof: 0.07, pillars: [-0.2] });
  for (const s of [1, -1]) {
    b.head(box(0.36, 0.18, 0.05), s * 0.82, 0.95, 4.565);
    b.add(box(0.12, 0.18, 0.05), M.orange(), s * 1.08, 0.95, 4.55);
    b.add(box(0.07, 0.4, 0.2), black, s * 1.34, 1.9, 4.2);
    b.add(box(0.2, 0.04, 0.04), black, s * 1.26, 2.0, 4.2);
    b.tail(box(0.3, 0.14, 0.05), s * 1.0, 0.75, -4.585);
  }
  b.add(box(1.1, 0.34, 0.04), black, 0, 1.0, 4.565);
  for (let i = 0; i < 2; i++) b.add(box(1.0, 0.03, 0.05), chrome, 0, 0.93 + i * 0.14, 4.57);
  b.add(box(2.44, 0.22, 0.16), chrome, 0, 0.58, 4.5);
  plate(b, 0.58, 4.59);
  const h = b.add(heart(), col(0xff2f6e, 0.35, 0.1), 0, 3.08, 3.45); h.scale.setScalar(1.05);  // corazón sobre la cabina
  // plataforma, faldón y banderines
  b.add(box(2.62, 0.25, 7.25), purple, 0, 1.055, -0.95);
  const top = b.add(geo('crzTop', () => new T.PlaneGeometry(2.5, 7.1)), mat('rbDeck', () => { const t = texRainbow().clone(); t.wrapT = T.RepeatWrapping; t.repeat.set(1, 2); t.needsUpdate = true; return std({ map: t, roughness: 0.7 }); }), 0, 1.182, -0.95);
  top.rotation.x = -Math.PI / 2;
  b.add(box(2.64, 0.6, 7.27), magenta, 0, 0.64, -0.95);
  b.add(box(2.0, 0.3, 6.6), dark, 0, 0.5, -0.9);                                              // chasis
  const teeth = []; { const n = 12, L = 7.2; teeth.push([-L / 2, 0]); for (let i = 0; i < n; i++) { teeth.push([-L / 2 + (i + 0.5) * L / n, -0.26]); teeth.push([-L / 2 + (i + 1) * L / n, 0]); } teeth.push([L / 2, 0.08], [-L / 2, 0.08]); }
  for (const s of [1, -1]) {
    const bn = b.add(flat('crzBunt', teeth), col(0xffe234, 0.5), s * 1.325, 0.9, -0.95); bn.rotation.y = s * Math.PI / 2;
    for (let i = 0; i < 8; i++) b.night(box(0.09, 0.09, 0.09), M.bulb(0), M.bulb(1), s * 1.31, 1.13, -4.1 + i * 0.9);
    // barandilla dorada
    b.add(box(0.04, 0.04, 3.4), gold, s * 1.24, 1.75, -1.1);
    for (const z of [-2.7, -1.1, 0.5]) b.add(box(0.04, 0.58, 0.04), gold, s * 1.24, 1.47, z);
    // altavoces traseros apilados (miran hacia atrás y hacia fuera)
    for (const y of [1.55, 2.3]) {
      b.add(box(0.8, 0.74, 0.6), black, s * 0.85, y, -4.2);
      b.add(cylZ(0.27, 0.03, 8), col(0x4a4e58, 0.5), s * 0.85, y, -4.51);
      b.add(cylZ(0.11, 0.05, 6), col(0xc6ccd5, 0.4, 0.2), s * 0.85, y, -4.515);
    }
    // banderas arcoíris
    b.add(cylY(0.025, 1.9, 5), gold, s * 1.2, 2.1, 2.5);
    const fl = b.add(geo('crzFlag', () => new T.PlaneGeometry(0.9, 0.56)), mat('rbFlag', () => std({ map: texRainbow(), roughness: 0.7, side: T.DoubleSide })), s * 1.2, 2.75, 2.03); fl.rotation.y = Math.PI / 2;
  }
  // cabina de DJ
  b.add(box(1.5, 0.85, 0.55), purple, 0, 1.6, 2.1);
  b.add(box(1.6, 0.05, 0.65), gold, 0, 2.04, 2.1);
  for (const s of [1, -1]) b.add(cylY(0.2, 0.03, 10), black, s * 0.4, 2.08, 2.1);
  // arcos de globos arcoíris
  for (const z of [-3.3, 0.9]) for (let i = 0; i < 9; i++) {
    const a = Math.PI * i / 8, c = RAINBOW[Math.min(5, Math.floor(i * 6 / 9))];
    const g = b.add(sph(0.33, 6, 4), col(c, 0.25, 0.05, false), -1.12 * Math.cos(a), 1.42 + 2.35 * Math.sin(a), z + (i % 2 ? 0.07 : -0.07));
    g.scale.setScalar(i % 2 ? 1 : 0.9); g.scale.y *= 1.12;
  }
  b.add(box(0.05, 0.05, 4.2), gold, 0, 3.8, -1.2);                                            // truss de la bola
  b.add(box(0.02, 0.5, 0.02), chrome, 0, 3.55, -1.2);
  plate(b, 0.75, -4.59);
  arches(b, 0.48, 1.195, [3.5]);
}

// ---------- montaje de la parte dinámica de cada tipo ----------
const DYN = {
  descapotable(v) { inst(v, v.body, 'descapotable', sDescapotable); addWheels(v, { r: 0.34, w: 0.22, x: 0.84, zf: 1.45, zr: -1.45, white: true }); },
  deportivo(v) {
    inst(v, v.body, 'deportivo', sDeportivo);
    v._pods = [];
    for (const s of [1, -1]) { const p = new T.Group(); p.position.set(s * 0.62, 0.628, 1.42); p.rotation.x = 0.156; inst(v, p, 'pod', sPod); v.body.add(p); v._pods.push(p); }
    addWheels(v, { r: 0.33, w: 0.26, x: 0.88, zf: 1.35, zr: -1.35 });
  },
  taxi(v) { inst(v, v.body, 'taxi', sTaxi); addWheels(v, { r: 0.32, w: 0.22, x: 0.81, zf: 1.38, zr: -1.38 }); },
  furgo(v) { inst(v, v.body, 'furgo', sFurgo); addWheels(v, { r: 0.33, w: 0.22, x: 0.82, zf: 1.3, zr: -1.3, white: true }); },
  bus(v) { inst(v, v.body, 'bus', sBus); addWheels(v, { r: 0.5, w: 0.3, x: 1.125, zf: 2.9, zr: -2.9 }); },
  scooter(v) {
    inst(v, v.body, 'scooter', sScooter);
    const g = wheelGeo(0.22, 0.11, true);
    const st = new T.Group(); st.position.set(0, 0, 0.66); inst(v, st, 'scooterFront', sScooterFront); v.body.add(st);
    const wf = new T.Mesh(g, M.wheel()); wf.position.y = 0.22; wf.castShadow = true; st.add(wf);
    const wr = new T.Mesh(g, M.wheel()); wr.position.set(0, 0.22, -0.58); wr.castShadow = true; v.body.add(wr);
    v.wheels.push(wf, wr); v.frontWheels.push(st);
  },
  carroza(v) {
    inst(v, v.body, 'carroza', sCarroza);
    addWheels(v, { r: 0.48, w: 0.3, x: 1.1, zf: 3.5, zr: -2.7 });
    // bola de discoteca (extra: v.disco, para girarla con rotation.y)
    const d = new T.Mesh(sph(0.42, 8, 6), M.disco(0)); d.position.set(0, 3.05, -1.2); d.castShadow = true;
    v.body.add(d); v.disco = d; v._night.push({ mesh: d, off: M.disco(0), on: M.disco(1) });
  },
};

/**
 * Crea un vehículo. Origen en el suelo, centrado; el morro mira a +Z.
 * @returns {{group, type, spec, wheels, frontWheels, body, setBrake, setNight, setColor}}
 */
export function buildVehicle(THREE, type, color) {
  T = THREE;
  if (!VEHICLES[type]) type = 'taxi';
  const spec = VEHICLES[type];
  const group = new T.Group(), body = new T.Group();
  group.name = 'vehiculo_' + type; group.add(body);
  const v = {
    group, type, spec, body, wheels: [], frontWheels: [],
    color: color ?? DEFAULT_COLOR[type], night: false, brake: false,
    _paint: [], _heads: [], _tails: [], _night: [], _pods: null,
  };
  DYN[type](v);

  // halo de los faros sobre el asfalto (solo de noche)
  const gw = type === 'scooter' ? 1.6 : spec.wid * 1.7, gl = type === 'scooter' ? 6 : 9;
  const glow = new T.Mesh(geo(`glow${gw},${gl}`, () => new T.PlaneGeometry(gw, gl).rotateX(-Math.PI / 2)), M.glow());
  glow.position.set(0, 0.04, spec.len / 2 + gl / 2 - 0.3); glow.visible = false; glow.renderOrder = 2;
  group.add(glow);

  const refresh = () => {
    const hm = v.night ? M.headOn() : M.headOff();
    for (const m of v._heads) m.material = hm;
    const tm = v.brake ? M.tailBrake() : v.night ? M.tailNight() : M.tailOff();
    for (const m of v._tails) m.material = tm;
    for (const n of v._night) n.mesh.material = v.night ? n.on : n.off;
    if (v._pods) for (const p of v._pods) p.rotation.x = v.night ? -0.42 : 0.156; // faros escamoteables
    glow.visible = v.night;
  };
  v.setBrake = (on) => { on = !!on; if (on !== v.brake) { v.brake = on; refresh(); } };
  v.setNight = (on) => { on = !!on; if (on !== v.night) { v.night = on; refresh(); } };
  v.setColor = (hex) => { v.color = hex; const m = paintMat(hex); for (const p of v._paint) p.material = m; };
  return v;
}
