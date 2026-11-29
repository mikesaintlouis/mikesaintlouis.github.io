// GAYFOLK · El viaje — motor multimundo. Three.js r160.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const G = window.GF; let T = G.t;
const $ = s => document.querySelector(s);
const fmt = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isTouch = matchMedia('(pointer:coarse)').matches;

/* ---------- partida guardada ---------- */
const KEY = 'gayfolk-viaje-v1';
const SAVE = Object.assign({ xp: 0, found: {}, lyr: 0, snd: true, q: isTouch ? 'low' : 'high', pos: null, intro: false, ach: {} },
  (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') } catch (e) { return {} } })());
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(SAVE)) } catch (e) { } };
const levelOf = xp => Math.floor((1 + Math.sqrt(1 + xp / 25)) / 2);
const xpFor = l => 100 * l * (l - 1);
const rankOf = l => T.ranks[Math.min(T.ranks.length - 1, Math.floor((l - 1) / 2))];
/* ---------- mundos ---------- */
SAVE.w = SAVE.w || { 1: { mission: SAVE.mission || 0, temple: !!SAVE.temple, duel: !!SAVE.duel, pos: SAVE.pos || null, intro: !!SAVE.intro } };
const unlocked = n => n === 1 || !!(SAVE.w[n - 1] && SAVE.w[n - 1].duel);
let WN = +new URLSearchParams(location.search).get('m') || SAVE.world || 1;
if (!G.worlds[WN] || !unlocked(WN)) WN = 1;
SAVE.world = WN; SAVE.w[WN] = SAVE.w[WN] || { mission: 0, temple: false, duel: false, pos: null, intro: false };
const WS = SAVE.w[WN];
if (WN > 1) T = Object.assign({}, G.t, G.t['w' + WN] || {});
const WVS = { 1: {
  top: [.05, .01, .14], mid: [.36, .09, .52], hor: [1, .38, .55], fog: 0x2a0f45, fogD: .0085, hemi: [0xb9a0ff, 0x401030, .9], sun: [0xffc4dc, 2.2],
  pal: [0xffb1c8, 0x7b3fd1, 0x3d1b7a, 0xf4e9ff, 0x2fd6e8], water: [0xff5aa8, 0x5a0d48], amp: 1, sx: 3, sz: 7, shift: 0, planet: [0x9a5cff, 0x3a0b6a, true], props: 1, temple: [0, -150], tcol: 0xb48cff, boss: 'verse'
}, 2: {
  top: [.01, .01, .06], mid: [.06, .05, .22], hor: [.85, .2, .55], fog: 0x0d0a2a, fogD: .0075, hemi: [0x8a96ff, 0x2a1640, .95], sun: [0xb3c4ff, 1.4],
  pal: [0xe6d6ff, 0x34479a, 0x232c62, 0xbfe9ff, 0xff4fa3], water: [0x2b52ff, 0x0a1250], amp: .62, sx: 11, sz: 2, shift: -3.5, planet: [0xfff4dc, 0x9b8f6a, false], props: 2, temple: [120, -95], tcol: 0x3ff3ff, boss: 'frame'
}, 3: {
  top: [.08, .07, .12], mid: [.22, .18, .26], hor: [.55, .35, .3], fog: 0x2a2430, fogD: .011, hemi: [0x8c8aa0, 0x2a2024, .7], sun: [0xffd2a0, .6],
  pal: [0xc9b9a8, 0x5b6a3e, 0x3a4230, 0xece6dc, 0xffb36b], water: [0x5b6a80, 0x10141c], amp: .9, sx: 23, sz: 5, shift: -1, planet: [0xffe2b0, 0xff9a50, false], props: 3, temple: [-130, 60], tcol: 0xffb36b, boss: 'next',
  dawn: { top: [.33, .6, .95], mid: [.98, .74, .62], hor: [1, .86, .5], fog: 0xf0c4b0, fogD: .0045, hemi: 1.25, sun: 2.6 }
} };
const WV = WVS[WN];

/* ---------- sonido ---------- */
let AC = null, master = null, pad = null;
function audioInit() {
  if (AC) return; try { AC = new (window.AudioContext || window.webkitAudioContext)() } catch (e) { return }
  master = AC.createGain(); master.gain.value = SAVE.snd ? .6 : 0; master.connect(AC.destination);
  // pad ambiental generativo
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = .7;
  const g = AC.createGain(); g.gain.value = .07; lp.connect(g); g.connect(master);
  const notes = [130.81, 164.81, 196.0, 246.94];
  notes.forEach((f, i) => { [0, 4].forEach(d => { const o = AC.createOscillator(); o.type = i % 2 ? 'triangle' : 'sawtooth'; o.frequency.value = f; o.detune.value = d * (i % 2 ? 1 : -1) + (i * 3); o.connect(lp); o.start(); }) });
  const lfo = AC.createOscillator(), lg = AC.createGain(); lfo.frequency.value = .07; lg.gain.value = 500; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
  pad = g;
}
function tone(f, t = 0, d = .18, type = 'sine', v = .25) {
  if (!AC) return; const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f;
  const s = AC.currentTime + t; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v, s + .015); g.gain.exponentialRampToValueAtTime(.0001, s + d);
  o.connect(g); g.connect(master); o.start(s); o.stop(s + d + .05);
}
const sfx = {
  star() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * .07, .35, 'triangle', .22)) },
  mission() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * .09, .5, 'square', .12)) },
  level() { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, i * .11, .6, 'sawtooth', .1)) },
  ok() { tone(880, 0, .15, 'triangle', .25); tone(1320, .08, .25, 'triangle', .2) },
  ko() { tone(196, 0, .3, 'sawtooth', .18); tone(147, .1, .35, 'sawtooth', .16) },
  click() { tone(660, 0, .06, 'square', .08) },
  jump() { tone(330, 0, .12, 'sine', .12); tone(495, .05, .12, 'sine', .1) }
};
function setSound(on) { SAVE.snd = on; save(); if (master) master.gain.value = on ? .6 : 0 }

/* ---------- datos ---------- */
let CLIPS = [], LYR = null, QUIZ = null;
const loadBar = $('#intro .load i');
async function loadData() {
  const r = await fetch(G.worlds[WN].data); CLIPS = await r.json(); loadBar.style.width = '45%';
}
async function loadLyrics() { if (!LYR) { const r = await fetch(G.lyrics); LYR = await r.json() } return LYR }

/* ---------- motor 3D ---------- */
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isTouch, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, SAVE.q === 'high' ? 2 : 1.25));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .92;
renderer.shadowMap.enabled = SAVE.q === 'high'; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(WV.fog, WV.fogD);
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, .1, 1600);

// cielo
const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { t: { value: 0 }, cT: { value: new THREE.Vector3(...WV.top) }, cM: { value: new THREE.Vector3(...WV.mid) }, cH: { value: new THREE.Vector3(...WV.hor) } },
  vertexShader: `varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `varying vec3 v; uniform float t; uniform vec3 cT, cM, cH;
    void main(){ float h = v.y; vec3 top = cT; vec3 mid = cM; vec3 hor = cH;
      vec3 c = mix(hor, mid, smoothstep(-.02,.22,h)); c = mix(c, top, smoothstep(.2,.75,h));
      float aur = smoothstep(.15,.55,h)*(1.-smoothstep(.55,.9,h))*(.5+.5*sin(v.x*6.+t*.2+v.z*4.));
      c += vec3(.1,.8,.9)*aur*.18;
      gl_FragColor = vec4(c,1.); }`
}));
scene.add(sky);
// estrellas del firmamento
{ const n = 2500, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const u = Math.random() * 2 - 1, th = Math.random() * 6.283, r = 800, s = Math.sqrt(1 - u * u); p.set([r * s * Math.cos(th), Math.abs(u) * r * .95 + 40, r * s * Math.sin(th)], i * 3) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: .85 }))); }
// planeta gigante en el cielo
const bigPlanet = new THREE.Mesh(new THREE.SphereGeometry(120, 64, 32), new THREE.MeshStandardMaterial({ color: WV.planet[0], emissive: WV.planet[1], emissiveIntensity: WV.planet[2] ? .6 : 1.4, roughness: .8, fog: false }));
bigPlanet.position.set(-380, 260, -620); scene.add(bigPlanet);
const ringP = new THREE.Mesh(new THREE.RingGeometry(150, 230, 96), new THREE.MeshBasicMaterial({ color: 0xff8ac2, side: THREE.DoubleSide, transparent: true, opacity: .35, fog: false }));
ringP.position.copy(bigPlanet.position); ringP.rotation.set(1.2, .3, .2); ringP.visible = WV.planet[2]; scene.add(ringP); if (!WV.planet[2]) { bigPlanet.scale.setScalar(.55); bigPlanet.position.set(260, 230, -520) }

// luces
const hemi = new THREE.HemisphereLight(WV.hemi[0], WV.hemi[1], WV.hemi[2]); scene.add(hemi);
const sun = new THREE.DirectionalLight(WV.sun[0], WV.sun[1]); sun.position.set(80, 120, 40); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 400 }); sun.shadow.bias = -.0005;
scene.add(sun, sun.target);

// terreno procedural
function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }
function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v }
function fbm(x, y) { let s = 0, a = .5, f = 1; for (let i = 0; i < 5; i++) { s += a * vnoise(x * f, y * f); f *= 2.03; a *= .5 } return s }
const SIZE = 520, TEMPLE = new THREE.Vector3(WV.temple[0], 0, WV.temple[1]);
function H(x, z) {
  const r = Math.hypot(x, z), edge = THREE.MathUtils.smoothstep(r, 190, 255);
  let h = ((fbm(x * .012 + WV.sx, z * .012 + WV.sz) - .45) * 46 + Math.pow(fbm(x * .03 + WV.sx, z * .03), 3) * 30) * WV.amp + WV.shift;
  const plaza = Math.exp(-(r * r) / 900); h = h * (1 - plaza) + 4 * plaza;
  const dt = Math.hypot(x - TEMPLE.x, z - TEMPLE.z), tp = Math.exp(-(dt * dt) / 600); h = h * (1 - tp) + 9 * tp;
  return h * (1 - edge) - edge * 18;
}
const terrGeo = new THREE.PlaneGeometry(SIZE, SIZE, isTouch ? 150 : 230, isTouch ? 150 : 230); terrGeo.rotateX(-Math.PI / 2);
{ const pos = terrGeo.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
  const [sand, grass, moss, peak, crys] = WV.pal.map(c => new THREE.Color(c));
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), h = H(x, z); pos.setY(i, h);
    if (h < 1.2) c.copy(sand); else if (h < 10) c.copy(grass).lerp(moss, hash(x * .3, z * .3) * .5); else if (h < 20) c.copy(moss).lerp(crys, THREE.MathUtils.smoothstep(h, 14, 20) * .5); else c.copy(peak);
    col.set([c.r, c.g, c.b], i * 3) }
  terrGeo.setAttribute('color', new THREE.BufferAttribute(col, 3)); terrGeo.computeVertexNormals(); }
const terrain = new THREE.Mesh(terrGeo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .92, metalness: .02 }));
terrain.receiveShadow = true; scene.add(terrain);
// agua
const water = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400, 1, 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: WV.water[0], emissive: WV.water[1], emissiveIntensity: .5, roughness: .15, metalness: .6, transparent: true, opacity: .85 }));
water.position.y = -.3; scene.add(water);

// vegetación y cristales (instanciados)
function scatter(n, minH, maxH, seed) { const out = []; let k = 0; while (out.length < n && k < n * 40) { k++; const x = (hash(k, seed) - .5) * 400, z = (hash(seed, k) - .5) * 400, h = H(x, z);
  if (h > minH && h < maxH && Math.hypot(x, z) > 12 && Math.hypot(x - TEMPLE.x, z - TEMPLE.z) > 18) out.push([x, h, z, hash(k * 3, seed)]) } return out }
const dummy = new THREE.Object3D(); let BLOSSOM = null, RAIN = null, DAWN_P = -1;
function instanced(geo, mat, pts, sc, yoff = 0) { const m = new THREE.InstancedMesh(geo, mat, pts.length); pts.forEach((p, i) => { dummy.position.set(p[0], p[1] + yoff * sc(p[3]), p[2]); dummy.rotation.set(0, p[3] * 6.28, (p[3] - .5) * .2); dummy.scale.setScalar(sc(p[3])); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix) }); m.castShadow = SAVE.q === 'high'; scene.add(m); return m }
if (WV.props === 1) {
const crystalPts = scatter(isTouch ? 160 : 320, 6, 40, 11);
instanced(new THREE.OctahedronGeometry(1, 0).scale(.6, 2.2, .6), new THREE.MeshStandardMaterial({ color: 0x5ff6ff, emissive: 0x18a8c8, emissiveIntensity: 1.4, roughness: .2, metalness: .3, flatShading: true }), crystalPts, r => .7 + r * 1.8, 1.4);
const palmPts = scatter(isTouch ? 110 : 220, .8, 9, 23);
instanced(new THREE.CylinderGeometry(.18, .32, 6, 6).translate(0, 3, 0), new THREE.MeshStandardMaterial({ color: 0x2b0f3f, roughness: .9 }), palmPts, r => .8 + r * .7);
instanced(new THREE.ConeGeometry(2.6, 2.4, 7).translate(0, 6.6, 0), new THREE.MeshStandardMaterial({ color: 0xff3d9a, emissive: 0x7a0c43, emissiveIntensity: .7, flatShading: true }), palmPts, r => .8 + r * .7);
const rockPts = scatter(isTouch ? 90 : 160, -2, 30, 37);
instanced(new THREE.DodecahedronGeometry(1.4, 0), new THREE.MeshStandardMaterial({ color: 0x4a2a6e, roughness: 1, flatShading: true }), rockPts, r => .6 + r * 2.2, .3);
} else if (WV.props === 2) {
  // Mundo 2: ciudad costera de neón
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const cx = cv.getContext('2d'); cx.fillStyle = '#05061a'; cx.fillRect(0, 0, 64, 128);
  for (let y = 4; y < 128; y += 8) for (let x = 4; x < 64; x += 8) if (Math.random() < .55) { cx.fillStyle = ['#ffd27a', '#ff5fb0', '#7af3ff', '#fff3d0'][Math.random() * 4 | 0]; cx.fillRect(x, y, 4, 4) }
  const win = new THREE.CanvasTexture(cv); win.colorSpace = THREE.SRGBColorSpace; win.magFilter = THREE.NearestFilter;
  const bPts = scatter(isTouch ? 70 : 130, 1.2, 9, 41).filter(p => Math.hypot(p[0], p[2]) > 30);
  const bm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), new THREE.MeshStandardMaterial({ color: 0x141433, emissive: 0xffffff, emissiveMap: win, emissiveIntensity: 1.1, roughness: .5, metalness: .4, map: win }), bPts.length);
  bPts.forEach((p, i) => { const w = 5 + p[3] * 7, h = 10 + Math.pow(hash(i, 77), 2) * 48; dummy.position.set(p[0], p[1] - 1, p[2]); dummy.rotation.set(0, p[3] * 3, 0); dummy.scale.set(w, h, w * (.7 + hash(i, 5) * .6)); dummy.updateMatrix(); bm.setMatrixAt(i, dummy.matrix) });
  bm.castShadow = SAVE.q === 'high'; scene.add(bm);
  const tops = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .25, 1), new THREE.MeshStandardMaterial({ color: 0xff2d87, emissive: 0xff2d87, emissiveIntensity: 2 }), bPts.length);
  bPts.forEach((p, i) => { const w = 5 + p[3] * 7, h = 10 + Math.pow(hash(i, 77), 2) * 48; dummy.position.set(p[0], p[1] - 1 + h, p[2]); dummy.rotation.set(0, p[3] * 3, 0); dummy.scale.set(w * 1.02, 1, w * (.7 + hash(i, 5) * .6) * 1.02); dummy.updateMatrix(); tops.setMatrixAt(i, dummy.matrix) }); scene.add(tops);
  const lampPts = scatter(isTouch ? 70 : 140, .4, 6, 53);
  instanced(new THREE.CylinderGeometry(.08, .12, 5, 6).translate(0, 2.5, 0), new THREE.MeshStandardMaterial({ color: 0x222233, metalness: .8, roughness: .3 }), lampPts, () => 1);
  instanced(new THREE.SphereGeometry(.35, 10, 8).translate(0, 5.1, 0), new THREE.MeshStandardMaterial({ color: 0xfff1c4, emissive: 0xffd27a, emissiveIntensity: 3 }), lampPts, () => 1);
  const palm2 = scatter(isTouch ? 80 : 160, .3, 5, 61);
  instanced(new THREE.CylinderGeometry(.16, .3, 7, 6).translate(0, 3.5, 0), new THREE.MeshStandardMaterial({ color: 0x1b1530, roughness: .9 }), palm2, r => .8 + r * .6);
  instanced(new THREE.ConeGeometry(2.4, 1.4, 7).translate(0, 7.4, 0), new THREE.MeshStandardMaterial({ color: 0x18ffd0, emissive: 0x0b8a78, emissiveIntensity: .9, flatShading: true }), palm2, r => .8 + r * .6);
} else {
  // Mundo 3: valle del amanecer
  const colPts = scatter(isTouch ? 90 : 170, 1, 22, 71);

  { const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(.9, 1.1, 1, 9).translate(0, .5, 0), new THREE.MeshStandardMaterial({ color: 0xd8cfc4, roughness: .85, flatShading: true }), colPts.length);
    colPts.forEach((p, i) => { dummy.position.set(p[0], p[1] - .3, p[2]); dummy.rotation.set((hash(i, 3) - .5) * .25, 0, (hash(i, 8) - .5) * .25); dummy.scale.set(1, 2 + hash(i, 9) * 9, 1); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix) }); m.castShadow = SAVE.q === 'high'; scene.add(m) }
  const mirPts = scatter(isTouch ? 28 : 50, 2, 18, 83);
  { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(4, 9, .25).translate(0, 4.5, 0), new THREE.MeshStandardMaterial({ color: 0xcfd9ff, metalness: 1, roughness: .04, emissive: 0x30406a, emissiveIntensity: .6 }), mirPts.length);
    mirPts.forEach((p, i) => { dummy.position.set(p[0], p[1], p[2]); dummy.rotation.set(0, p[3] * 6.28, (hash(i, 4) - .5) * .3); dummy.scale.setScalar(.8 + p[3] * .8); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix) }); scene.add(m) }
  const treePts = scatter(isTouch ? 90 : 170, 1, 14, 97);
  instanced(new THREE.CylinderGeometry(.15, .35, 6, 5).translate(0, 3, 0), new THREE.MeshStandardMaterial({ color: 0x2e2620, roughness: 1 }), treePts, r => .8 + r * .8);
  instanced(new THREE.IcosahedronGeometry(2.2, 0).translate(0, 6.8, 0), new THREE.MeshStandardMaterial({ color: 0x3a3430, roughness: 1, flatShading: true, transparent: true, opacity: .55 }), treePts, r => .8 + r * .8);
  BLOSSOM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.6, 1), new THREE.MeshStandardMaterial({ color: 0xffa8cf, emissive: 0xff5fa0, emissiveIntensity: .35, flatShading: true }), treePts.length);
  BLOSSOM.userData.pts = treePts; scene.add(BLOSSOM);
  RAIN = (() => { const n = isTouch ? 700 : 1600, p = new Float32Array(n * 6); for (let i = 0; i < n; i++) { const x = (Math.random() - .5) * 120, y = Math.random() * 60, z = (Math.random() - .5) * 120; p.set([x, y, z, x + .2, y - 1.6, z], i * 6) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xbfc8e6, transparent: true, opacity: .45 })); scene.add(l); return l })();
}
// rocas flotantes
const floaters = [];
for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(3 + hash(i, 4) * 5, 0), new THREE.MeshStandardMaterial({ color: 0x6a3aa0, emissive: 0x2a0b4a, flatShading: true }));
  const a = i / 14 * 6.28, r = 90 + hash(i, 9) * 110; m.position.set(Math.cos(a) * r, 40 + hash(i, 2) * 40, Math.sin(a) * r); m.userData.y = m.position.y; m.userData.p = hash(i, 7) * 6; scene.add(m); floaters.push(m) }

// plaza central: monolito con el nombre
const plaza = new THREE.Group(); scene.add(plaza); plaza.position.y = H(0, 0);
{ const ring = new THREE.Mesh(new THREE.TorusGeometry(9, .25, 8, 64), new THREE.MeshStandardMaterial({ color: 0xff2d87, emissive: 0xff2d87, emissiveIntensity: 1.1 })); ring.rotation.x = Math.PI / 2; ring.position.y = .2; plaza.add(ring);
  const holo = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 1), new THREE.MeshStandardMaterial({ color: 0x3ff3ff, emissive: 0x3ff3ff, emissiveIntensity: 1.6, wireframe: true })); holo.position.y = 4.5; holo.name = 'guide'; plaza.add(holo);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2, 2.2, 8), new THREE.MeshStandardMaterial({ color: 0x24113a, metalness: .6, roughness: .3 })); base.position.y = 1.1; base.castShadow = true; plaza.add(base); }

// templo del verso
const temple = new THREE.Group(); temple.position.set(TEMPLE.x, H(TEMPLE.x, TEMPLE.z), TEMPLE.z); scene.add(temple);
if (WN === 3) {
  const mm = new THREE.MeshStandardMaterial({ color: 0xdfe6ff, metalness: 1, roughness: .03, emissive: 0x4a3a6a, emissiveIntensity: .5 });
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28, p = new THREE.Mesh(new THREE.BoxGeometry(6, 16, .4), mm); p.position.set(Math.cos(a) * 12, 8, Math.sin(a) * 12); p.lookAt(0, 8, 0); p.castShadow = true; temple.add(p) }
  const crown = new THREE.Mesh(new THREE.TorusKnotGeometry(2.2, .5, 120, 16), new THREE.MeshStandardMaterial({ color: 0xffd76a, emissive: 0xff9a40, emissiveIntensity: 1.2, metalness: .7, roughness: .2 })); crown.position.y = 9; crown.name = 'core'; temple.add(crown);
  const ring3 = new THREE.Mesh(new THREE.TorusGeometry(12.5, .3, 8, 60), new THREE.MeshStandardMaterial({ color: 0xffb36b, emissive: 0xffb36b, emissiveIntensity: 1.5 })); ring3.rotation.x = Math.PI / 2; ring3.position.y = .3; temple.add(ring3);
} else if (WN === 2) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xf2f0ff, roughness: .5 }), red = new THREE.MeshStandardMaterial({ color: 0xff2d87, emissive: 0x7a0c43, emissiveIntensity: .8 });
  for (let i = 0; i < 6; i++) { const seg = new THREE.Mesh(new THREE.CylinderGeometry(3.2 - i * .3, 3.5 - i * .3, 4, 20), i % 2 ? red : mat); seg.position.y = 2 + i * 4; seg.castShadow = true; temple.add(seg) }
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(2, 20, 14), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x3ff3ff, emissiveIntensity: 3 })); lamp.position.y = 26; lamp.name = 'core'; temple.add(lamp);
  const beamL = new THREE.Mesh(new THREE.ConeGeometry(9, 120, 24, 1, true).rotateZ(Math.PI / 2).translate(60, 26, 0), new THREE.MeshBasicMaterial({ color: 0x9ff8ff, transparent: true, opacity: .1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beamL.name = 'sweep'; temple.add(beamL);
  const ringL = new THREE.Mesh(new THREE.TorusGeometry(11, .3, 8, 60), new THREE.MeshStandardMaterial({ color: 0x3ff3ff, emissive: 0x3ff3ff, emissiveIntensity: 1.6 })); ringL.rotation.x = Math.PI / 2; ringL.position.y = .3; temple.add(ringL);
} else { const mat = new THREE.MeshStandardMaterial({ color: 0xefe6ff, roughness: .4, metalness: .2 });
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28, c = new THREE.Mesh(new THREE.CylinderGeometry(.8, .9, 12, 10), mat); c.position.set(Math.cos(a) * 11, 6, Math.sin(a) * 11); c.castShadow = true; temple.add(c) }
  const top = new THREE.Mesh(new THREE.TorusGeometry(11, 1.1, 10, 60), new THREE.MeshStandardMaterial({ color: 0xffd76a, emissive: 0xc8901a, emissiveIntensity: .8, metalness: .8, roughness: .25 })); top.rotation.x = Math.PI / 2; top.position.y = 12.5; temple.add(top);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(3, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xa070ff, emissiveIntensity: 2.2, flatShading: true })); core.position.y = 7; core.name = 'core'; temple.add(core);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 260, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xb48cff, transparent: true, opacity: .12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = 130; temple.add(beam); }

// jugador: viajero estilizado
const player = new THREE.Group(); scene.add(player);
const suit = new THREE.MeshStandardMaterial({ color: 0xf5f0ff, roughness: .35, metalness: .15 });
const neon = new THREE.MeshStandardMaterial({ color: 0xff2d87, emissive: 0xff2d87, emissiveIntensity: 2.4 });
const visor = new THREE.MeshStandardMaterial({ color: 0x0a0a18, emissive: 0x3ff3ff, emissiveIntensity: .9, metalness: .9, roughness: .1 });
const body = new THREE.Mesh(new THREE.CapsuleGeometry(.55, .9, 6, 14), suit); body.position.y = 1.15; body.castShadow = true; player.add(body);
const head = new THREE.Mesh(new THREE.SphereGeometry(.48, 24, 16), suit); head.position.y = 2.25; head.castShadow = true; player.add(head);
const vis = new THREE.Mesh(new THREE.SphereGeometry(.4, 24, 16, -1.1, 2.2, .9, 1.2), visor); vis.position.set(0, 2.27, .12); player.add(vis);
const belt = new THREE.Mesh(new THREE.TorusGeometry(.57, .06, 8, 24), neon); belt.rotation.x = Math.PI / 2; belt.position.y = 1.05; player.add(belt);
const pack = new THREE.Mesh(new THREE.BoxGeometry(.7, .8, .35), suit); pack.position.set(0, 1.35, -.5); pack.castShadow = true; player.add(pack);
const jets = [-.2, .2].map(x => { const j = new THREE.Mesh(new THREE.ConeGeometry(.12, .5, 10), neon); j.position.set(x, .85, -.55); j.rotation.x = Math.PI; player.add(j); return j });
const legs = [-.24, .24].map(x => { const l = new THREE.Mesh(new THREE.CapsuleGeometry(.17, .45, 4, 8), suit); l.position.set(x, .38, 0); l.castShadow = true; player.add(l); return l });
const halo = new THREE.Mesh(new THREE.TorusGeometry(.65, .035, 6, 40), neon); halo.position.y = 2.95; halo.rotation.x = Math.PI / 2; player.add(halo);
const pLight = new THREE.PointLight(0xff8ac2, 2.2, 10, 2); pLight.position.y = 2; player.add(pLight);

// estrellas = videoclips
const STAR_COL = [0xffd76a, 0xff6fb5, 0x6ff7ff, 0xc39bff];
const starGeo = new THREE.OctahedronGeometry(1, 0), beamGeo = new THREE.CylinderGeometry(.35, .35, 70, 10, 1, true).translate(0, 35, 0);
const stars = [];
function placeStars() {
  let k = 0; const pts = [];
  while (pts.length < CLIPS.length && k < 40000) { k++; const a = hash(k, 91) * 6.283, r = 25 + Math.sqrt(hash(91, k)) * 165, x = Math.cos(a) * r, z = Math.sin(a) * r, h = H(x, z);
    if (h < 1 || h > 26) continue; if (pts.some(p => Math.hypot(p[0] - x, p[1] - z) < 11)) continue; if (Math.hypot(x - TEMPLE.x, z - TEMPLE.z) < 22) continue; pts.push([x, z, h]) }
  // orden: las primeras, cerca de la plaza
  pts.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
  CLIPS.forEach((c, i) => { const p = pts[i % pts.length]; const col = STAR_COL[i % 4];
    const g = new THREE.Group(); g.position.set(p[0], p[2] + 2.2, p[1]);
    const m = new THREE.Mesh(starGeo, new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 2.2, flatShading: true, metalness: .3, roughness: .2 }));
    const b = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false }));
    g.add(m, b); scene.add(g);
    const s = { c, g, m, b, found: !!SAVE.found[c.s], i }; if (s.found) setFound(s, true); stars.push(s) });
}
function setFound(s, quiet) { s.found = true; s.b.visible = false; s.m.material.emissive.setHex(0xffd76a); s.m.material.color.setHex(0xffd76a); s.m.scale.setScalar(.55); s.m.material.emissiveIntensity = .8 }

// polvo luminoso alrededor del jugador
const dust = (() => { const n = isTouch ? 300 : 700, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([(Math.random() - .5) * 80, Math.random() * 30, (Math.random() - .5) * 80], i * 3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffc0e0, size: .18, transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(pts); return pts })();

// postproceso
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), SAVE.q === 'high' ? .55 : .42, .5, .88);
composer.addPass(bloom); composer.addPass(new OutputPass());
if (SAVE.q === 'high') composer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); else composer.setPixelRatio(1);
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight) });

function applyDawn(p) {
  const D = WV.dawn, e = p * p * (3 - 2 * p), U = sky.material.uniforms;
  ['top', 'mid', 'hor'].forEach((k, i) => { const u = [U.cT, U.cM, U.cH][i]; u.value.set(...WV[k].map((v, j) => v + (D[k][j] - v) * e)) });
  scene.fog.color.set(WV.fog).lerp(new THREE.Color(D.fog), e); scene.fog.density = WV.fogD + (D.fogD - WV.fogD) * e;
  hemi.intensity = WV.hemi[2] + (D.hemi - WV.hemi[2]) * e; sun.intensity = WV.sun[1] + (D.sun - WV.sun[1]) * e;
  bigPlanet.position.y = 60 + e * 200;
  if (BLOSSOM && Math.abs((BLOSSOM.userData.p ?? -1) - p) > .01) { BLOSSOM.userData.p = p; BLOSSOM.userData.pts.forEach((q, i) => { const sc = (.8 + q[3] * .8) * Math.min(1, Math.max(0, e * 1.6 - hash(i, 13) * .6)); dummy.position.set(q[0], q[1] + 6.8 * (.8 + q[3] * .8), q[2]); dummy.rotation.set(0, q[3] * 6, 0); dummy.scale.setScalar(Math.max(.001, sc)); dummy.updateMatrix(); BLOSSOM.setMatrixAt(i, dummy.matrix) }); BLOSSOM.instanceMatrix.needsUpdate = true }
}
/* ---------- controles ---------- */
const keys = {}; let yaw = Math.PI, pitch = .32, dist = 10, paused = true, uiOpen = false;
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; keys[e.code] = true;
  if (e.code === 'KeyE' || e.code === 'Enter') { if (dlgActive) nextLine(); else if (near && !uiOpen) openStar(near) }
  if (e.code === 'Escape') { if ($('#panel') && !$('#panel').classList.contains('hide')) closePanel(); else toggleMenu() }
  if (e.code === 'Space' && !uiOpen) e.preventDefault(); });
addEventListener('keyup', e => keys[e.code] = false);
let drag = null;
canvas.addEventListener('pointerdown', e => { if (isTouch && e.clientX < innerWidth * .45) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId) });
canvas.addEventListener('pointermove', e => { if (!drag || drag.id !== e.pointerId) return; yaw -= (e.clientX - drag.x) * .005; pitch = THREE.MathUtils.clamp(pitch + (e.clientY - drag.y) * .004, .05, 1.2); drag.x = e.clientX; drag.y = e.clientY });
canvas.addEventListener('pointerup', () => drag = null); canvas.addEventListener('pointercancel', () => drag = null);
canvas.addEventListener('wheel', e => { dist = THREE.MathUtils.clamp(dist + e.deltaY * .01, 5, 22) }, { passive: true });
// joystick
const joy = $('#joy'), knob = $('#joy i'); let jv = { x: 0, y: 0 }, jid = null;
joy.addEventListener('pointerdown', e => { jid = e.pointerId; joy.setPointerCapture(jid); moveJoy(e) });
joy.addEventListener('pointermove', e => { if (e.pointerId === jid) moveJoy(e) });
const endJoy = () => { jid = null; jv = { x: 0, y: 0 }; knob.style.transform = '' }; joy.addEventListener('pointerup', endJoy); joy.addEventListener('pointercancel', endJoy);
function moveJoy(e) { const r = joy.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let dx = e.clientX - cx, dy = e.clientY - cy; const m = Math.hypot(dx, dy), mx = r.width / 2 - 20; if (m > mx) { dx *= mx / m; dy *= mx / m } knob.style.transform = `translate(${dx}px,${dy}px)`; jv = { x: dx / mx, y: dy / mx } }
$('#jump').addEventListener('pointerdown', e => { e.preventDefault(); keys.Space = true; setTimeout(() => keys.Space = false, 120) });

/* ---------- física del jugador ---------- */
const P = { pos: new THREE.Vector3(0, H(0, 16) + 1, 16), vel: new THREE.Vector3(), ground: true, face: Math.PI };
if (WS.pos) P.pos.set(WS.pos[0], H(WS.pos[0], WS.pos[1]) + .5, WS.pos[1]);
const tmp = new THREE.Vector3(); let walkT = 0, near = null;
function updatePlayer(dt) {
  let ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + jv.x;
  let iz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + jv.y;
  const m = Math.min(1, Math.hypot(ix, iz)); const run = keys.ShiftLeft || keys.ShiftRight || m > .92;
  const speed = (run ? 15 : 9) * (paused || uiOpen ? 0 : 1);
  if (m > .05 && speed) { const a = Math.atan2(ix, iz) + yaw; const dx = Math.sin(a) * m, dz = Math.cos(a) * m;
    P.vel.x = THREE.MathUtils.lerp(P.vel.x, dx * speed, 1 - Math.exp(-10 * dt)); P.vel.z = THREE.MathUtils.lerp(P.vel.z, dz * speed, 1 - Math.exp(-10 * dt));
    P.face = Math.atan2(P.vel.x, P.vel.z); walkT += dt * (run ? 14 : 10) * m;
  } else { P.vel.x *= Math.exp(-8 * dt); P.vel.z *= Math.exp(-8 * dt) }
  if (keys.Space && P.ground && !paused && !uiOpen) { P.vel.y = 13; P.ground = false; sfx.jump() }
  P.vel.y -= 32 * dt; P.pos.addScaledVector(P.vel, dt);
  const lim = 205, r = Math.hypot(P.pos.x, P.pos.z); if (r > lim) { P.pos.x *= lim / r; P.pos.z *= lim / r }
  const gh = Math.max(H(P.pos.x, P.pos.z), -.2); if (P.pos.y <= gh) { P.pos.y = gh; P.vel.y = 0; P.ground = true }
  player.position.copy(P.pos);
  let d = P.face - player.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); player.rotation.y += d * Math.min(1, dt * 12);
  const sw = Math.sin(walkT) * Math.min(1, Math.hypot(P.vel.x, P.vel.z) / 9);
  legs[0].rotation.x = sw * .8; legs[1].rotation.x = -sw * .8; body.position.y = 1.15 + Math.abs(sw) * .06; head.position.y = 2.25 + Math.abs(sw) * .06; vis.position.y = 2.27 + Math.abs(sw) * .06;
  jets.forEach(j => j.scale.y = P.ground ? .6 : 1.6 + Math.random() * .6);
  // cámara
  const camH = Math.max(H(P.pos.x - Math.sin(yaw) * dist, P.pos.z - Math.cos(yaw) * dist) + 1.5, P.pos.y + 1 + Math.sin(pitch) * dist);
  tmp.set(P.pos.x - Math.sin(yaw) * Math.cos(pitch) * dist, camH, P.pos.z - Math.cos(yaw) * Math.cos(pitch) * dist);
  camera.position.lerp(tmp, 1 - Math.exp(-8 * dt)); camera.lookAt(P.pos.x, P.pos.y + 2, P.pos.z);
  sun.position.set(P.pos.x + 60, P.pos.y + 120, P.pos.z + 30); sun.target.position.copy(P.pos);
  dust.position.set(P.pos.x, 0, P.pos.z);
}

/* ---------- HUD ---------- */
const R = 21, C = 2 * Math.PI * R;
function hud() {
  const l = levelOf(SAVE.xp), a = xpFor(l), b = xpFor(l + 1), p = (SAVE.xp - a) / (b - a);
  $('#lv').textContent = l; $('#ringp').style.strokeDashoffset = C * (1 - p);
  $('#rank').textContent = rankOf(l); $('#xpt').textContent = fmt(T.next_level, { n: b - SAVE.xp });
  const f = stars.filter(s => s.found).length; $('#starsN').textContent = `${f} / ${stars.length}`;
  const ms = MISSIONS[WS.mission]; $('#mission').classList.toggle('hide', !ms || paused);
  if (ms) { $('#mtitle').textContent = fmt(T.mission_n, { n: WS.mission + 1, m: MISSIONS.length }); $('#mtext').textContent = ms.text() }
}
function toast(html, cls = '') { const box = $('#toasts'); while (box.children.length > 2) box.firstChild.remove(); const d = document.createElement('div'); d.className = 'toast glass ' + cls; d.innerHTML = html; $('#toasts').appendChild(d); setTimeout(() => d.remove(), 3300) }
function addXP(n, why) {
  const l0 = levelOf(SAVE.xp); SAVE.xp += n; save(); toast(`+${n} XP · ${esc(why)}`);
  const l1 = levelOf(SAVE.xp); if (l1 > l0) { sfx.level(); burst(80, ['#ffd76a', '#ff2d87', '#3ff3ff']); toast(`<small>${esc(T.levelup_k)}</small>${esc(fmt(T.levelup, { n: l1 }))} · ${esc(rankOf(l1))}`, 'ach') }
  hud();
}
// confeti
const fx = $('#fx'), fctx = fx.getContext('2d'); let parts = [];
function burst(n, cols) { fx.width = innerWidth; fx.height = innerHeight; for (let i = 0; i < n; i++) parts.push({ x: innerWidth / 2, y: innerHeight * .45, vx: (Math.random() - .5) * 14, vy: -Math.random() * 14 - 3, life: 1, c: cols[i % cols.length], s: 3 + Math.random() * 5 }) }
function drawFx(dt) { if (!parts.length) return; fctx.clearRect(0, 0, fx.width, fx.height); parts.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += .45; p.life -= dt * .7; fctx.globalAlpha = Math.max(0, p.life); fctx.fillStyle = p.c; fctx.fillRect(p.x, p.y, p.s, p.s * 1.6) }); parts = parts.filter(p => p.life > 0); if (!parts.length) fctx.clearRect(0, 0, fx.width, fx.height) }

/* ---------- minimapa ---------- */
const mm = $('#mm canvas'), mctx = mm.getContext('2d');
function drawMap() {
  const W = mm.width = mm.clientWidth * 2, Hh = mm.height = mm.clientHeight * 2, sc = W / 170, cx = W / 2, cy = Hh / 2;
  mctx.fillStyle = 'rgba(30,10,55,.85)'; mctx.fillRect(0, 0, W, Hh);
  const fs = Math.sin(yaw), fc = Math.cos(yaw);
  const proj = (x, z) => { const dx = x - P.pos.x, dz = z - P.pos.z; return [cx + (-dx * fc + dz * fs) * sc, cy - (dx * fs + dz * fc) * sc] };
  mctx.strokeStyle = 'rgba(255,255,255,.12)'; mctx.lineWidth = 2; for (const r of [205]) { const [ox, oy] = proj(0, 0); mctx.beginPath(); mctx.arc(ox, oy, r * sc, 0, 7); mctx.stroke() }
  stars.forEach(s => { const [x, y] = proj(s.g.position.x, s.g.position.z); if (x < -10 || y < -10 || x > W + 10 || y > Hh + 10) return; mctx.fillStyle = s.found ? 'rgba(255,215,106,.5)' : '#3ff3ff'; mctx.beginPath(); mctx.arc(x, y, s.found ? 3 : 5, 0, 7); mctx.fill() });
  { const [x, y] = proj(TEMPLE.x, TEMPLE.z); mctx.fillStyle = '#b48cff'; mctx.beginPath(); mctx.arc(Math.max(10, Math.min(W - 10, x)), Math.max(10, Math.min(Hh - 10, y)), 9, 0, 7); mctx.fill() }
  { const [x, y] = proj(0, 0); mctx.fillStyle = '#ff2d87'; mctx.beginPath(); mctx.arc(x, y, 6, 0, 7); mctx.fill() }
  mctx.fillStyle = '#fff'; mctx.beginPath(); mctx.moveTo(cx, cy - 14); mctx.lineTo(cx - 9, cy + 10); mctx.lineTo(cx + 9, cy + 10); mctx.closePath(); mctx.fill();
}

/* ---------- diálogos ---------- */
let dlgQ = [], dlgActive = false, typing = null, dlgDone = null;
function say(lines, done) { dlgQ = lines.slice(); dlgDone = done || null; dlgActive = true; $('#dlg').classList.remove('hide'); nextLine() }
function nextLine() {
  const p = $('#dlg p'); if (typing) { clearInterval(typing); typing = null; p.textContent = p.dataset.full; return }
  const l = dlgQ.shift(); if (l === undefined) { dlgActive = false; $('#dlg').classList.add('hide'); const d = dlgDone; dlgDone = null; d && d(); return }
  sfx.click(); p.dataset.full = l; p.textContent = ''; let i = 0; typing = setInterval(() => { p.textContent = l.slice(0, ++i); if (i >= l.length) { clearInterval(typing); typing = null } }, 18);
}
$('#dlg').addEventListener('click', nextLine);

/* ---------- misiones ---------- */
const found = () => stars.filter(s => s.found).length;
const MT = WN === 1 ? [5, 15, 1] : WN === 2 ? [8, 20, 2] : [10, 25, 2];
const MISSIONS = [
  { text: () => fmt(T.m1, {}), done: () => found() >= 1, story: () => T.s2 },
  { text: () => fmt(T.m2, { a: Math.min(found(), MT[0]) }), done: () => found() >= MT[0], story: () => T.s3 },
  { text: () => T.m3, done: () => (WS.lyr || 0) >= MT[2], story: () => T.s4 },
  { text: () => fmt(T.m4, { a: Math.min(found(), MT[1]) }), done: () => found() >= MT[1], story: () => T.s5 },
  { text: () => T.m5, done: () => WS.temple, story: () => T.s6 },
  { text: () => T.m6, done: () => WS.duel, story: () => T.s7 },
];
function checkMissions() {
  const ms = MISSIONS[WS.mission]; if (!ms || !ms.done()) return;
  WS.mission++; save(); sfx.mission(); burst(60, ['#3ff3ff', '#ff2d87', '#fff']); toast(`<small>${esc(T.mission_done)}</small>${esc(ms.text())}`, 'ach'); addXP(150, T.mission_done);
  const st = ms.story(); const last = WS.mission === MISSIONS.length;
  if (st) setTimeout(() => say(st, last && G.worlds[WN + 1] ? offerTravel : null), 700);
  if (WS.mission === MISSIONS.length) unlock('world1');
  hud();
}
// logros
const ACH = { first: () => found() >= 1, f10: () => found() >= 10, f30: () => found() >= 30, f60: () => found() >= 60, all: () => found() >= stars.length, lyr5: () => SAVE.lyr >= 5, world1: () => WS.duel };
const AK = k => WN === 1 ? k : WN + ':' + k;
function checkAch() { for (const k in ACH) if (!SAVE.ach[AK(k)] && ACH[k]()) unlock(k) }
function unlock(k) { if (SAVE.ach[AK(k)] || !T.ach[k]) return; SAVE.ach[AK(k)] = 1; save(); setTimeout(() => { sfx.level(); burst(70, ['#ffd76a', '#fff', '#ff2d87']); toast(`<small>${esc(T.ach_unlocked)}</small>${esc(T.ach[k][0])} — ${esc(T.ach[k][1])}`, 'ach') }, 500) }

/* ---------- panel del videoclip ---------- */
let openS = null;
function openStar(s) {
  openS = s; uiOpen = true; const c = s.c;
  if (!s.found) { setFound(s); SAVE.found[c.s] = 1; save(); sfx.star(); burst(40, ['#ffd76a', '#ff2d87', '#3ff3ff']); addXP(50, T.t_star); }
  const pn = $('#panel'); pn.classList.remove('hide');
  pn.innerHTML = `<button class="btn glass x" aria-label="${esc(T.close)}">✕</button><div class="k">${esc(T.star_k)} · ${esc(fmt(T.star_n, { n: s.i + 1, m: stars.length }))}</div><h2>${esc(c.t)}</h2>
  <div class="vid"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(c.i)}?rel=0&autoplay=1" title="${esc(c.t)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>
  <p>${esc(c.r)}</p><div class="row"><a class="btn sp" href="${esc(c.sp)}" target="_blank" rel="noopener">Spotify</a>${c.y ? `<button class="btn" id="lyrBtn">${esc(T.lyrics)}</button>` : ''}<a class="btn" href="${esc(G.site + 'videoclip/' + c.s + '/')}" target="_blank" rel="noopener">${esc(T.full)}</a></div><div id="lyrBox"></div>`;
  pn.querySelector('.x').onclick = closePanel;
  const lb = pn.querySelector('#lyrBtn'); if (lb) lb.onclick = async () => { const L = await loadLyrics(); const box = pn.querySelector('#lyrBox'); box.innerHTML = `<div class="lyr">${esc(L[c.s] || '')}</div>`; lb.remove(); SAVE.lyr++; WS.lyr = (WS.lyr || 0) + 1; save(); addXP(20, T.t_lyr); checkMissions(); checkAch() };
  if (pad) pad.gain.value = .015; checkMissions(); checkAch(); hud();
}
function closePanel() { const pn = $('#panel'); pn.classList.add('hide'); pn.innerHTML = ''; uiOpen = false; openS = null; if (pad) pad.gain.value = .07 }

/* ---------- duelo de versos ---------- */
async function startDuel() {
  uiOpen = true; await loadLyrics();
  const pool = WV.boss === 'verse' ? CLIPS.filter(c => c.q && c.q.length) : WV.boss === 'next' ? CLIPS.filter(c => c.n && c.n.length) : CLIPS.slice(); const qs = []; const used = new Set();
  while (qs.length < 7 && used.size < pool.length) { const c = pool[Math.floor(Math.random() * pool.length)]; if (used.has(c.s)) continue; used.add(c.s); qs.push(c) }
  let i = 0, hits = 0, lives = 3, timer = null; const NEED = 5;
  const box = $('#duel'); box.classList.remove('hide');
  const render = () => {
    const c0 = qs[i]; let c = c0, verse = WV.boss === 'verse' ? c0.q[Math.floor(Math.random() * c0.q.length)] : '', opts;
    if (WV.boss === 'next') { const pr = c0.n[Math.floor(Math.random() * c0.n.length)]; verse = pr[0] + '\n…'; c = { s: 'ok', t: pr[1] }; opts = [c];
      let g = 0; while (opts.length < 4 && g++ < 400) { const o = pool[Math.floor(Math.random() * pool.length)]; if (o === c0 || (g < 300 && o.l !== c0.l)) continue; const q = o.n[Math.floor(Math.random() * o.n.length)][1]; if (!opts.some(x => x.t === q)) opts.push({ s: 'x' + opts.length, t: q }) } }
    else { opts = [c]; while (opts.length < 4) { const o = CLIPS[Math.floor(Math.random() * CLIPS.length)]; if (!opts.includes(o)) opts.push(o) } }
    opts.sort(() => Math.random() - .5);
    box.querySelector('.box').innerHTML = `<div class="boss"><div class="bav"></div><div style="flex:1"><b>${esc(T.boss)}</b><div class="bar"><i style="width:${(1 - hits / NEED) * 100}%"></i></div></div><div class="hearts">${'♥'.repeat(lives)}${'♡'.repeat(3 - lives)}</div></div>
      <div style="font-size:13px;opacity:.75">${esc(fmt(T.duel_round, { n: i + 1, m: qs.length }))} · ${esc(T.which_song)}</div>${WV.boss !== 'frame' ? `<blockquote>${esc(verse)}</blockquote>` : `<div style="margin:14px 0;border-radius:12px;overflow:hidden;aspect-ratio:16/9;background:#000"><img id="fr" src="https://i.ytimg.com/vi/${encodeURIComponent(c.i)}/hqdefault.jpg" alt="" style="width:100%;height:100%;object-fit:cover;filter:blur(26px) saturate(1.4);transform:scale(1.15);transition:filter .2s linear"></div>`}<div class="timer"><i style="width:100%"></i></div>
      <div class="ans">${opts.map(o => `<button class="btn" data-s="${esc(o.s)}">${esc(o.t)}</button>`).join('')}</div>`;
    const bar = box.querySelector('.timer i'); const t0 = performance.now(), DUR = 14000;
    const fr = box.querySelector('#fr'); timer = setInterval(() => { const k = 1 - (performance.now() - t0) / DUR; bar.style.width = Math.max(0, k * 100) + '%'; if (fr) fr.style.filter = `blur(${Math.max(0, k * 26 - 2)}px) saturate(1.4)`; if (k <= 0) answer(null) }, 50);
    box.querySelectorAll('.ans .btn').forEach(b => b.onclick = () => answer(b.dataset.s));
    function answer(s) { clearInterval(timer); const ok = s === c.s; box.querySelectorAll('.ans .btn').forEach(b => { b.disabled = true; if (b.dataset.s === c.s) b.classList.add('ok'); else if (b.dataset.s === s) b.classList.add('ko') });
      if (ok) { hits++; sfx.ok() } else { lives--; sfx.ko() } if (fr) fr.style.filter = 'none';
      setTimeout(() => { i++; if (hits >= NEED) return end(true); if (lives <= 0 || i >= qs.length) return end(false); render() }, 1300) }
  };
  const end = win => { box.querySelector('.box').innerHTML = `<h2>${esc(win ? T.duel_win : T.duel_lose)}</h2><p>${esc(win ? T.duel_win_d : T.duel_lose_d)}</p><div class="stack"><button class="btn main" id="dOk">${esc(win ? T.continue : T.retry)}</button>${win ? '' : `<button class="btn" id="dNo">${esc(T.later)}</button>`}</div>`;
    if (win) { WS.duel = true; save(); burst(140, ['#ffd76a', '#ff2d87', '#3ff3ff', '#fff']); sfx.mission(); addXP(300, T.duel_win) }
    box.querySelector('#dOk').onclick = () => { box.classList.add('hide'); uiOpen = false; if (win) { checkMissions(); checkAch() } else startDuel() };
    const no = box.querySelector('#dNo'); if (no) no.onclick = () => { box.classList.add('hide'); uiOpen = false } };
  render();
}

function offerTravel() { const m = $('#menu'); m.classList.remove('hide'); uiOpen = true;
  m.querySelector('.box').innerHTML = `<h2>${esc(fmt(G.t.travel, { n: WN + 1 }))}</h2><p>${esc(G.t['w' + (WN + 1)]?.world || '')}</p><div class="stack"><a class="btn main" href="?m=${WN + 1}">${esc(G.t.travel_go)}</a><button class="btn" id="stay">${esc(G.t.travel_stay)}</button></div>`;
  m.querySelector('#stay').onclick = () => { m.classList.add('hide'); uiOpen = false } }
/* ---------- menú ---------- */
function toggleMenu(force) {
  const m = $('#menu'); const show = force ?? m.classList.contains('hide'); m.classList.toggle('hide', !show); uiOpen = show || !$('#panel').classList.contains('hide'); if (!show) return;
  const l = levelOf(SAVE.xp);
  m.querySelector('.box').innerHTML = `<h2>${esc(T.menu)}</h2>
   <div class="opt"><span>${esc(T.lvl)} ${l} · ${esc(rankOf(l))}</span><b>${SAVE.xp} XP</b></div>
   <div class="opt"><span>${esc(T.stars_found)}</span><b>${found()} / ${stars.length}</b></div>
   <div class="opt"><span>${esc(T.achievements)}</span><b>${Object.keys(T.ach).filter(k => SAVE.ach[AK(k)]).length} / ${Object.keys(T.ach).length}</b></div>
   <div style="display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 16px">${Object.entries(T.ach).map(([k, v]) => `<span title="${esc(v[1])}" style="padding:6px 10px;border-radius:999px;font-size:13px;border:1px solid ${SAVE.ach[AK(k)] ? 'var(--gd)' : 'var(--line)'};opacity:${SAVE.ach[AK(k)] ? 1 : .45}">${esc(v[0])}</span>`).join('')}</div>
   <div class="opt"><span>${esc(T.sound)}</span><button class="btn" id="mSnd">${esc(SAVE.snd ? T.on : T.off)}</button></div>
   <div class="opt"><span>${esc(T.quality)}</span><button class="btn" id="mQ">${esc(SAVE.q === 'high' ? T.q_high : T.q_low)}</button></div>
   <p style="font-size:13px;opacity:.7">${esc(T.controls)}</p>
   <div class="stack"><button class="btn main" id="mGo">${esc(T.continue)}</button>${Object.keys(G.worlds).filter(n => +n !== WN && unlocked(+n)).map(n => `<a class="btn" href="?m=${n}">${esc(fmt(G.t.travel, { n }))}</a>`).join('')}<a class="btn" href="${esc(G.site)}">${esc(T.back_site)}</a><button class="btn" id="mReset">${esc(T.reset)}</button></div>`;
  m.querySelector('#mSnd').onclick = e => { setSound(!SAVE.snd); e.target.textContent = SAVE.snd ? T.on : T.off };
  m.querySelector('#mQ').onclick = () => { SAVE.q = SAVE.q === 'high' ? 'low' : 'high'; save(); location.reload() };
  m.querySelector('#mGo').onclick = () => toggleMenu(false);
  m.querySelector('#mReset').onclick = e => { if (e.target.dataset.c) { localStorage.removeItem(KEY); location.reload() } else { e.target.dataset.c = 1; e.target.textContent = T.reset_q } };
}
$('#menuBtn').addEventListener('click', () => toggleMenu());

/* ---------- bucle ---------- */
const clock = new THREE.Clock(); let mmT = 0, saveT = 0;
function loop() {
  const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime;
  updatePlayer(dt);
  sky.material.uniforms.t.value = t; bigPlanet.rotation.y += dt * .02;
  if (WV.dawn && stars.length) { const target = found() / stars.length; DAWN_P = DAWN_P < 0 ? target : DAWN_P + (target - DAWN_P) * Math.min(1, dt * .8); applyDawn(DAWN_P) }
  if (RAIN) { RAIN.position.set(P.pos.x, P.pos.y - 5, P.pos.z); RAIN.position.y -= (t * 40) % 1.6; RAIN.material.opacity = Math.max(0, .45 - DAWN_P * .9); RAIN.visible = RAIN.material.opacity > .01 }
  floaters.forEach(f => { f.position.y = f.userData.y + Math.sin(t * .5 + f.userData.p) * 3; f.rotation.y += dt * .1 });
  const g = plaza.getObjectByName('guide'); g.rotation.y += dt; g.position.y = 4.5 + Math.sin(t * 2) * .3;
  temple.getObjectByName('core').rotation.y += dt * .8; const sw_ = temple.getObjectByName('sweep'); if (sw_) sw_.rotation.y += dt * .6; halo.rotation.z += dt * 2;
  near = null; let nd = 4.2;
  stars.forEach(s => { s.m.rotation.y += dt * (s.found ? .6 : 1.6); s.m.position.y = Math.sin(t * 2 + s.i) * .35; const d = s.g.position.distanceTo(P.pos); if (d < nd) { nd = d; near = s } });
  const pr = $('#prompt'); const showP = near && !uiOpen && !paused && !dlgActive; pr.classList.toggle('hide', !showP);
  if (showP) pr.querySelector('span').textContent = near.found ? T.replay : T.open_star;
  if (!WS.temple && P.pos.distanceTo(temple.position) < 14 && WS.mission >= 4) { WS.temple = true; save(); checkMissions() }
  if (WS.temple && !WS.duel && WS.mission === 5 && P.pos.distanceTo(temple.position) < 9 && !uiOpen && !dlgActive) { say(T.s_duel, startDuel) }
  if ((mmT += dt) > .1) { mmT = 0; drawMap() }
  if ((saveT += dt) > 3) { saveT = 0; WS.pos = [P.pos.x, P.pos.z]; save() }
  drawFx(dt);
  composer.render();
  requestAnimationFrame(loop);
}




/* ---------- inicio ---------- */
(async () => {
  try { await loadData() } catch (e) { $('#intro .hint').textContent = T.error; return }
  placeStars(); loadBar.style.width = '100%';
  $('#intro .row').classList.remove('hide'); $('#play').textContent = WS.intro ? T.continue_game : T.play; $('#intro .world').textContent = T.world;
  Object.keys(G.worlds).filter(n => +n !== WN && unlocked(+n)).forEach(n => { const a = document.createElement('a'); a.className = 'btn'; a.href = '?m=' + n; a.textContent = fmt(G.t.travel, { n }); $('#intro .row').insertBefore(a, $('#intro .row').lastElementChild) });
  // primer fotograma para precompilar
  camera.position.set(30, 30, 60); camera.lookAt(0, 5, 0); composer.render();
  hud(); requestAnimationFrame(loop);
})();
$('#play').addEventListener('click', () => {
  audioInit(); setSound(SAVE.snd); $('#intro').classList.add('out'); setTimeout(() => $('#intro').classList.add('hide'), 900);
  paused = false; $('#hud').classList.remove('hide'); hud();
  if (!WS.intro) { WS.intro = true; save(); setTimeout(() => say(T.s1), 900) }
});
