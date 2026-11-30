// GAYFOLK: Pride City — motor principal
import * as THREE from 'three';
import { buildCity, PITCH, ROAD } from './mundo.js';
import { createUI, drawMinimap, esc, isTouch } from './ui.js';

const PC = window.PC, T = PC.t || {}, $ = s => document.querySelector(s);
const ui = createUI(T), tx = ui.tx;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const angLerp = (a, b, k) => { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * k };

/* ---------- partida ---------- */
const KEY = 'gayfolk-pride-v1';
const SAVE = Object.assign({ char: null, purp: 0, xp: 0, city: PC.city, cities: {}, snd: true, q: isTouch ? 'low' : 'mid', hour: 10, seen: {} }, JSON.parse(localStorage.getItem(KEY) || '{}'));
const CID = PC.city; SAVE.city = CID;
const CS = SAVE.cities[CID] || (SAVE.cities[CID] = { free: {}, done: {}, st: {}, col: {}, arrived: false });
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(SAVE)) } catch (e) { } };
const levelOf = xp => Math.floor(Math.sqrt(xp / 120)) + 1, xpFor = l => (l - 1) * (l - 1) * 120;

/* ---------- carga ---------- */
const J = async (u, def) => { try { const r = await fetch(u); if (!r.ok) throw 0; return await r.json() } catch (e) { return def } };
const D = PC.base + 'datos/' + PC.lang + '/';
const loadEl = $('#load i'), prog = k => { if (loadEl) loadEl.style.width = (k * 100) + '%' };
prog(.05);
const [guion, historia, ctext, museo, cityMod, pers, veh, aud, gmod] = await Promise.all([
  J(D + 'guion.json', { ciudades: {}, aliados: [], sombras: {}, ambiente: {} }), J(D + 'historia.json', []), J(D + 'ciudades/' + CID + '.json', {}), CID === 'museo' ? J(D + 'museo.json', null) : null,
  import('./ciudades/' + CID + '.js'), import('./personajes.js').catch(e => (console.error(e), null)), import('./vehiculos.js').catch(e => (console.error(e), null)),
  import('./audio.js').catch(() => null), import('./graficos.js').catch(e => (console.warn('graficos.js no disponible, uso gfx0', e), import('./gfx0.js'))),
]);
prog(.35);
const def = cityMod.default, STORY = (guion.ciudades || {})[CID] || null;
const addons = {}; for (const p of gmod.ADDONS || []) { try { Object.assign(addons, await import('three/addons/' + p)) } catch (e) { console.warn('addon', p, e) } }
let gfx; try { gfx = await gmod.createGraphics(THREE, { canvas: $('#gl'), quality: SAVE.q, addons, texBase: PC.base + 'tex/' }) } catch (e) { console.error('graficos', e); gfx = await (await import('./gfx0.js')).createGraphics(THREE, { canvas: $('#gl'), quality: SAVE.q }) }
const { scene, camera } = gfx; gfx.setSky(def.sky);
prog(.5);
const city = buildCity(THREE, gfx, def); scene.add(city.group);
const HUES = ['#ff6fb5', '#ffb03b', '#ffe14d', '#59d98e', '#4db8ff', '#b388ff', '#ff8a65'];
city.districts.forEach((d, k) => { d.hue = HUES[k % HUES.length]; d.name = (ctext.barrios || {})[d.id] || d.id; city.setFree(d, CS.free[d.id] ? 1 : (STORY ? 0 : 1)); d.free = CS.free[d.id] || !STORY ? 1 : 0 });
const audio = aud ? aud.createAudio() : { init() { }, setEnabled() { }, sfx() { }, setEngine() { }, setMode() { }, update() { }, radio: { stations: [], next() { }, off() { }, index: -1 } };
prog(.7);

/* ---------- utilidades 3D ---------- */
function label(text, col = '#fff', bg = 'rgba(20,10,35,.8)', scale = 1) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); x.font = 'bold 44px Archivo, sans-serif'; const w = Math.ceil(x.measureText(text).width) + 40; c.width = w; c.height = 64;
  x.font = 'bold 44px Archivo, sans-serif'; x.fillStyle = bg; x.beginPath(); x.roundRect(0, 0, w, 64, 20); x.fill(); x.fillStyle = col; x.textBaseline = 'middle'; x.fillText(text, 20, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(w / 64 * .7 * scale, .7 * scale, 1); s.renderOrder = 5; return s;
}
function beacon(col, r = 2.2, h = 30) {
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .28, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20, 1, true).translate(0, h / 2, 0), m)); const ring = new THREE.Mesh(new THREE.TorusGeometry(r, .14, 6, 28).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: col })); ring.position.y = .4; g.add(ring); g.userData.ring = ring; return g;
}
// confeti / partículas
const NP = 700, pPos = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3), pVel = new Float32Array(NP * 3), pLife = new Float32Array(NP); let pI = 0;
const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3)); pPos.fill(-999);
const pts = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: .28, vertexColors: true, transparent: true, depthWrite: false })); pts.frustumCulled = false; scene.add(pts);
const CONF = [0xff2d87, 0xffd23f, 0x3ff3ff, 0x59d98e, 0xb388ff, 0xff8c42].map(c => new THREE.Color(c));
function confetti(p, n = 30, sp = 7, cols = CONF) { for (let k = 0; k < n; k++) { const i = pI = (pI + 1) % NP, c = pick(cols); pPos[i * 3] = p.x; pPos[i * 3 + 1] = p.y + 1; pPos[i * 3 + 2] = p.z; pVel[i * 3] = rnd(-sp, sp); pVel[i * 3 + 1] = rnd(2, sp * 1.3); pVel[i * 3 + 2] = rnd(-sp, sp); pCol[i * 3] = c.r; pCol[i * 3 + 1] = c.g; pCol[i * 3 + 2] = c.b; pLife[i] = rnd(.8, 1.8) } }
function updParticles(dt) { for (let i = 0; i < NP; i++) { if (pLife[i] <= 0) continue; pLife[i] -= dt; pVel[i * 3 + 1] -= 14 * dt; pPos[i * 3] += pVel[i * 3] * dt; pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt; pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt; if (pPos[i * 3 + 1] < .3) { pPos[i * 3 + 1] = .3; pVel[i * 3] *= .5; pVel[i * 3 + 2] *= .5; pVel[i * 3 + 1] = 0 } if (pLife[i] <= 0) pPos[i * 3 + 1] = -999 } pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true }

/* ---------- actores ---------- */
function fallbackActor(col = 0xff6fb5) { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.CapsuleGeometry(.32, 1, 4, 10).translate(0, .85, 0), new THREE.MeshStandardMaterial({ color: col })); const h = new THREE.Mesh(new THREE.SphereGeometry(.22, 12, 10), new THREE.MeshStandardMaterial({ color: 0xe9b99c })); h.position.y = 1.65; g.add(m, h); return { group: g, height: 1.8, rig: null } }
function charCfg(c) { const base = pers && pers.ROSTER.find(r => r.id === c.id) || (pers && pers.ROSTER[0]) || { id: 'x' }; const cfg = JSON.parse(JSON.stringify(base)); if (c.skin) cfg.skin = c.skin; if (c.hair && cfg.hair) cfg.hair.color = c.hair; if (c.top && cfg.top) cfg.top.color = c.top; if (c.bottom && cfg.bottom) cfg.bottom.color = c.bottom; return cfg }
function makeHero(c) { try { if (pers) { const a = pers.buildCharacter(THREE, charCfg(c)); a.group.traverse(o => { if (o.isMesh) o.castShadow = true }); return a } } catch (e) { console.error(e) } return fallbackActor() }
function makePed(seed) { try { if (pers) return pers.buildPedestrian(THREE, seed) } catch (e) { } return fallbackActor(0x88aaff) }
const anim = (a, mode, t, k) => { if (pers && a.rig) try { pers.animateCharacter(a, mode, t, k) } catch (e) { } };
function makeShadow(kind) { try { if (pers) return pers.buildShadow(THREE, kind) } catch (e) { console.error(e) } const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: 0x33343c, transparent: true }); g.add(new THREE.Mesh(new THREE.SphereGeometry(.8, 12, 10).translate(0, 1, 0), mat)); return { group: g, height: 1.8, radius: .8, hp: 40, mats: [mat], animate() { } } }

/* ---------- entrada ---------- */
const keys = {}; let camYaw = Math.PI, camPitch = .32, camDist = 6.5, shootHeld = false;
addEventListener('keydown', e => { if (e.repeat) return; keys[e.code] = true; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); onKey(e.code) });
addEventListener('keyup', e => keys[e.code] = false);
let drag = null; const cv = $('#gl');
cv.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0 && !ui.isOpen() && started) { shootHeld = true } drag = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: 0 } });
addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy); camYaw -= dx * .005; camPitch = clamp(camPitch + dy * .004, -.1, 1.1) });
addEventListener('pointerup', e => { if (drag && e.pointerId === drag.id) drag = null; shootHeld = false });
cv.addEventListener('wheel', e => { camDist = clamp(camDist + e.deltaY * .01, 3.5, 16) }, { passive: true });
ui.onBtn = k => { if (k === 'act') onKey('KeyE'); if (k === 'menu') onKey('Escape'); if (k === 'jump') onKey('Space') };
function onKey(c) {
  if (!started) return; audio.init();
  if (ui.talking) { if (c === 'KeyE' || c === 'Space' || c === 'Enter') ui.next(); return }
  if (c === 'Escape') { if (ui.open) { ui.closePanel(); ui.closeModal() } else menu(); return }
  if (ui.open) return;
  if (c === 'KeyE' || c === 'KeyF') interact();
  if (c === 'KeyR' && P.car) { audio.radio.next(); const s = audio.radio.stations[audio.radio.index]; ui.setRadio(s ? s.name : tx('radio_off')) }
  if (c === 'KeyH' && P.car) audio.sfx('horn');
  if (c === 'KeyM') travelMenu();
}
function readInput() {
  let x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + ui.joy.x, y = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - ui.joy.y;
  const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(g => g && g.connected) : null; let fire = shootHeld || keys.KeyJ || keys.KeyK || ui.btn.shoot, jump = keys.Space || ui.btn.jump, run = keys.ShiftLeft || keys.ShiftRight || ui.btn.run, brake = keys.Space;
  if (gp) { const dz = v => Math.abs(v) > .18 ? v : 0; x += dz(gp.axes[0]); y -= dz(gp.axes[1]); camYaw -= dz(gp.axes[2] || 0) * .04; camPitch = clamp(camPitch + dz(gp.axes[3] || 0) * .03, -.1, 1.1); fire = fire || gp.buttons[7]?.pressed || gp.buttons[2]?.pressed; jump = jump || gp.buttons[0]?.pressed; run = run || gp.buttons[6]?.pressed || gp.buttons[10]?.pressed; if (gp.buttons[3]?.pressed && !readInput.y) onKey('KeyE'); readInput.y = gp.buttons[3]?.pressed; if (gp.buttons[9]?.pressed && !readInput.st) onKey('Escape'); readInput.st = gp.buttons[9]?.pressed }
  const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l } return { x, y, fire, jump, run, brake };
}

/* ---------- jugador ---------- */
const sp0 = city.spawn();
const P = { pos: new THREE.Vector3(sp0.x, .26, sp0.z), vy: 0, yaw: 0, ground: true, actor: null, car: null, animo: 100, cool: 0, hurtT: 0, combo: 0, comboT: 0, speed: 0, calm: 0 };
function setHero(c) { if (P.actor) scene.remove(P.actor.group); P.actor = makeHero(c); scene.add(P.actor.group) }
const heroName = () => (T['p_' + (SAVE.char || {}).id] || (SAVE.char || {}).id || '').split('·')[0].trim();

/* ---------- vehículos ---------- */
const cars = [], CTYPES = ['taxi', 'taxi', 'descapotable', 'descapotable', 'furgo', 'scooter', 'deportivo', 'bus'];
function addCar(type, x, z, yaw, ai) {
  let v; try { v = veh.buildVehicle(THREE, type, veh.CAR_COLORS ? pick(veh.CAR_COLORS) : undefined) } catch (e) { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.2, 4.2).translate(0, .8, 0), new THREE.MeshStandardMaterial({ color: 0xff2d87 }))); v = { group: g, spec: { len: 4.2, wid: 1.8, maxSpeed: 32, accel: 9, brake: 18, turn: 1.6, seat: [0, .5, 0], open: false }, wheels: [], frontWheels: [], setNight() { }, setBrake() { } } }
  v.group.traverse(o => { if (o.isMesh) o.castShadow = true });
  const c = { v, type, pos: new THREE.Vector3(x, .02, z), yaw, speed: 0, steer: 0, ai, hp: 100 }; v.group.position.copy(c.pos); v.group.rotation.y = yaw; scene.add(v.group); cars.push(c); return c;
}
function removeCar(c) { scene.remove(c.v.group); cars.splice(cars.indexOf(c), 1) }
// IA de tráfico: recorre ejes de calle por el carril derecho y gira en los cruces
function laneCar(c) { const a = c.ai, off = 3.3; if (a.axis === 'z') { c.pos.x = city.rx(a.k) - a.dir * off; c.pos.z = a.s; c.yaw = a.dir > 0 ? 0 : Math.PI } else { c.pos.z = city.rz(a.k) + a.dir * off; c.pos.x = a.s; c.yaw = a.dir > 0 ? Math.PI / 2 : -Math.PI / 2 } }
function spawnTraffic(near) {
  const axis = Math.random() < .5 ? 'z' : 'x', n = axis === 'z' ? city.NX : city.NZ, lim = (axis === 'z' ? city.D : city.W) / 2 - 12;
  const ref = axis === 'z' ? P.pos.x : P.pos.z, k = clamp(Math.round(ref / PITCH + n / 2) + Math.floor(rnd(-2, 3)), 0, n), dir = Math.random() < .5 ? 1 : -1;
  const base = axis === 'z' ? P.pos.z : P.pos.x, s = clamp(base + (near ? rnd(-150, 150) : (Math.random() < .5 ? -1 : 1) * rnd(110, 190)), -lim, lim);
  const px = axis === 'z' ? city.rx(k) : s, pz = axis === 'z' ? s : city.rz(k); if (Math.hypot(px - P.pos.x, pz - P.pos.z) < 40) return;
  if (cars.some(o => Math.hypot(o.pos.x - px, o.pos.z - pz) < 14)) return;
  const c = addCar(pick(CTYPES), px, pz, 0, { axis, k, dir, s, v: rnd(8, 12), lim }); laneCar(c); c.v.group.position.copy(c.pos); c.v.group.rotation.y = c.yaw;
}
function updCars(dt, t, inp) {
  for (let i = cars.length - 1; i >= 0; i--) {
    const c = cars[i];
    if (c === P.car) { // conducción del jugador
      const s = c.v.spec, acc = inp.y > 0 ? s.accel : inp.y < 0 ? (c.speed > 1 ? -s.brake : -s.accel * .6) : 0;
      c.speed += acc * dt; if (!inp.y) c.speed -= Math.sign(c.speed) * Math.min(Math.abs(c.speed), 5 * dt); if (inp.brake) c.speed -= Math.sign(c.speed) * Math.min(Math.abs(c.speed), s.brake * 1.6 * dt);
      c.speed = clamp(c.speed, -s.maxSpeed * .3, s.maxSpeed); c.steer = lerp(c.steer, -inp.x, Math.min(1, dt * 6));
      const sf = clamp(Math.abs(c.speed) / 8, 0, 1) * (1 - clamp(Math.abs(c.speed) / s.maxSpeed, 0, 1) * .45); c.yaw += c.steer * s.turn * sf * dt * Math.sign(c.speed || 1);
      const ox = c.pos.x, oz = c.pos.z; c.pos.x += Math.sin(c.yaw) * c.speed * dt; c.pos.z += Math.cos(c.yaw) * c.speed * dt;
      const f = { x: c.pos.x + Math.sin(c.yaw) * s.len * .32, z: c.pos.z + Math.cos(c.yaw) * s.len * .32 }, fx = f.x, fz = f.z;
      if (city.collide(f, s.wid * .55, 1)) { c.pos.x += f.x - fx; c.pos.z += f.z - fz; if (Math.abs(c.speed) > 6) { audio.sfx('hit'); shake = Math.min(.5, Math.abs(c.speed) / 60) } c.speed *= .55 }
      const b = { x: c.pos.x - Math.sin(c.yaw) * s.len * .32, z: c.pos.z - Math.cos(c.yaw) * s.len * .32 }, bx0 = b.x, bz0 = b.z; if (city.collide(b, s.wid * .55, 1)) { c.pos.x += b.x - bx0; c.pos.z += b.z - bz0; c.speed *= .7 }
      for (const o of cars) if (o !== c) { const d = Math.hypot(o.pos.x - c.pos.x, o.pos.z - c.pos.z), m = (s.len + o.v.spec.len) * .36; if (d < m && d > .01) { const k = (m - d) / d; c.pos.x -= (o.pos.x - c.pos.x) * k; c.pos.z -= (o.pos.z - c.pos.z) * k; if (Math.abs(c.speed) > 5) { audio.sfx('hit'); shake = .25 } c.speed *= .5; if (o.ai) o.ai.wait = 1.5 } }
      P.pos.copy(c.pos); P.yaw = c.yaw; P.speed = Math.abs(c.speed);
      if (c.v.body) { c.v.body.rotation.z = lerp(c.v.body.rotation.z, c.steer * sf * .06 * clamp(c.speed / 20, -1, 1), dt * 5); c.v.body.rotation.x = lerp(c.v.body.rotation.x, -acc * .0035, dt * 4) }
      (c.v.frontWheels || []).forEach(w => w.rotation.y = c.steer * .45); c.v.setBrake && c.v.setBrake(inp.y < 0 || inp.brake);
      audio.setEngine(true, Math.abs(c.speed) / s.maxSpeed, c.type === 'scooter' ? 'scooter' : c.type === 'bus' ? 'bus' : 'car');
    } else if (c.ai) {
      const a = c.ai; let v = a.v; if (a.wait > 0) { a.wait -= dt; v = 0 }
      const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
      const ahead = (x, z, r) => { const dx = x - c.pos.x, dz = z - c.pos.z, f = dx * fx + dz * fz; return f > 0 && f < r && Math.abs(dx * fz - dz * fx) < 2.4 };
      if (ahead(P.pos.x, P.pos.z, 11)) v = 0; else for (const o of cars) if (o !== c && ahead(o.pos.x, o.pos.z, 10)) { v = Math.min(v, Math.max(0, o.speed - 1)); break }
      if (v > 0 && city.blocked(c.pos.x + fx * 7, c.pos.z + fz * 7, 1.2)) { a.dir *= -1; laneCar(c); c.speed = 0 }
      c.speed = lerp(c.speed, v, dt * 2.5); const prev = a.s; a.s += a.dir * c.speed * dt;
      // cruce: ¿gira?
      const n = a.axis === 'z' ? city.NZ : city.NX, node = k => (k - n / 2) * PITCH, k0 = Math.round(prev / PITCH + n / 2), nk = node(k0);
      if ((prev - nk) * (a.s - nk) <= 0 && prev !== a.s && Math.random() < .4) { const nax = a.axis === 'z' ? 'x' : 'z', oldK = a.k; a.axis = nax; a.dir = Math.random() < .5 ? 1 : -1; a.k = k0; a.s = nax === 'x' ? city.rx(oldK) : city.rz(oldK); a.lim = (nax === 'z' ? city.D : city.W) / 2 - 12 }
      if (Math.abs(a.s) > a.lim) { a.dir *= -1; a.s = clamp(a.s, -a.lim, a.lim) }
      const ty = c.yaw; laneCar(c); c.yaw = angLerp(ty, c.yaw, Math.min(1, dt * 5));
      if (Math.hypot(c.pos.x - P.pos.x, c.pos.z - P.pos.z) > 260) { removeCar(c); continue }
    }
    c.v.group.position.set(c.pos.x, .02, c.pos.z); c.v.group.rotation.y = c.yaw;
    const roll = c.speed * dt / .34; (c.v.wheels || []).forEach(w => w.rotation.x += roll);
  }
  if (cars.filter(c => c.ai).length < (SAVE.q === 'low' ? 8 : 16) && Math.random() < .2) spawnTraffic(false);
}
function enterCar(c) { P.car = c; c.ai = null; P.actor.group.visible = !!c.v.spec.open; audio.sfx('door'); audio.setMode('drive'); camDist = Math.max(camDist, 9); ui.toast(esc(tx('tip_car'))) }
function exitCar() { const c = P.car; if (Math.abs(c.speed) > 6) return; P.car = null; c.speed = 0; const sx = Math.cos(c.yaw), sz = -Math.sin(c.yaw); P.pos.set(c.pos.x + sx * (c.v.spec.wid * .5 + .9), .26, c.pos.z + sz * (c.v.spec.wid * .5 + .9)); city.collide(P.pos, .45); P.actor.group.visible = true; audio.sfx('door'); audio.setEngine(false, 0); audio.radio.off(); ui.setRadio(''); audio.setMode('foot'); camDist = Math.min(camDist, 7) }

/* ---------- peatones ---------- */
const peds = [], PED_LINES = (guion.ambiente || {}).peatones || [];
function spawnPed() {
  const b = city.blockAt(P.pos.x + rnd(-120, 120), P.pos.z + rnd(-120, 120)), i = clamp(b[0], 0, city.NX - 1), j = clamp(b[1], 0, city.NZ - 1);
  const p = { a: makePed(Math.floor(rnd(1e6))), i, j, u: rnd(4), dir: Math.random() < .5 ? 1 : -1, sp: rnd(1.1, 1.7), ph: rnd(9), flee: 0, pos: new THREE.Vector3() };
  pedPos(p); if (Math.hypot(p.pos.x - P.pos.x, p.pos.z - P.pos.z) < 25) return; p.a.group.position.copy(p.pos); scene.add(p.a.group); peds.push(p);
}
function pedPos(p) { const r = 28.3, s = ((p.u % 4) + 4) % 4, e = Math.floor(s), f = (s - e) * 2 - 1, x = city.bx(p.i), z = city.bz(p.j); const q = [[f * r, -r, Math.PI / 2], [r, f * r, 0], [-f * r, r, -Math.PI / 2], [-r, -f * r, Math.PI]][e]; p.pos.set(x + q[0], .26, z + q[1]); p.face = q[2] + (p.dir < 0 ? Math.PI : 0) }
function updPeds(dt, t) {
  for (let i = peds.length - 1; i >= 0; i--) {
    const p = peds[i], d = Math.hypot(p.pos.x - P.pos.x, p.pos.z - P.pos.z);
    if (d > 170) { scene.remove(p.a.group); peds.splice(i, 1); continue }
    const dist = city.districtOfBlock(p.i, p.j), scared = shadows.some(s => Math.hypot(s.pos.x - p.pos.x, s.pos.z - p.pos.z) < 12);
    const v = p.sp * (scared ? 2.6 : dist.free < 1 ? .7 : 1); p.u += p.dir * v * dt / 28.3 / 2; pedPos(p);
    p.a.group.position.copy(p.pos); p.a.group.rotation.y = angLerp(p.a.group.rotation.y, p.face, Math.min(1, dt * 6)); if (d < 70) anim(p.a, scared ? 'run' : 'walk', t + p.ph, scared ? 1 : .6);
    if (d < 7 && !P.car && PED_LINES.length && Math.random() < dt * .08 && dist.free >= 1) ui.bubble(p.a.group, pick(PED_LINES), 3200);
  }
  if (peds.length < (SAVE.q === 'low' ? 10 : 24) && Math.random() < .3) spawnPed();
}

/* ---------- sombras y combate ---------- */
const shadows = [], shots = [], eshots = [], SK = Object.keys(guion.sombras || {}), KINDS = ['chaser', 'chaser', 'chaser', 'thrower', 'brute', 'swarm', 'swarm'];
const shotGeo = new THREE.SphereGeometry(.16, 8, 6);
function spawnShadow(x, z, kind = pick(KINDS), o = {}) {
  const a = makeShadow(kind), pre = pick(SK), info = (guion.sombras || {})[pre] || {};
  const s = { a, kind, pre, info, pos: new THREE.Vector3(x, .26, z), hp: (a.hp || 40) * (o.hpK || 1), max: 1, r: (a.radius || .7) * (o.scale || 1), state: 'chase', t: rnd(5), cd: rnd(1, 2.5), boss: !!o.boss, target: o.target || null, sp: { chaser: 4.6, thrower: 2.6, brute: 2.2, swarm: 5.6 }[kind] || (o.boss ? 2.4 : 3), dmg: { chaser: 9, brute: 22, swarm: 5, thrower: 0 }[kind] ?? 14, tag: o.tag };
  s.max = s.hp; if (o.scale) a.group.scale.setScalar(o.scale); a.group.position.copy(s.pos); scene.add(a.group);
  const lb = label(o.name || info.nombre || tx('sombra'), '#fff', o.boss ? 'rgba(120,0,40,.85)' : 'rgba(30,30,36,.8)', o.boss ? 1.6 : 1); lb.position.y = (a.height || 1.8) + .6; a.group.add(lb); s.lb = lb;
  shadows.push(s); if (info.frase && Math.random() < .35 && !o.boss) ui.bubble(a.group, info.frase, 3000, 'gris'); return s;
}
function killShadow(s, quiet) {
  const i = shadows.indexOf(s); if (i < 0) return; shadows.splice(i, 1); s.state = 'dissolve'; s.dt = .5; dying.push(s);
  confetti(s.pos, s.boss ? 160 : 34, s.boss ? 12 : 7); audio.sfx(s.boss ? 'boss' : 'dissolve'); if (quiet) return;
  P.combo++; P.comboT = 4; const mult = Math.min(5, 1 + Math.floor(P.combo / 3)); ui.setCombo(P.combo, mult);
  const gain = (s.boss ? 150 : { brute: 14, thrower: 10, swarm: 3 }[s.kind] || 6) * mult; addPurp(gain); addXP(s.boss ? 200 : 10);
  if (s.info.replica && Math.random() < .25) ui.toast('«' + esc(s.info.replica.replaceAll('{P}', heroName())) + '»', 'replica');
  mission && mission.onKill && mission.onKill(s);
}
const dying = [];
function fire(t) {
  if (P.cool > 0 || P.car && !P.car.v.spec.open && false) return; P.cool = .22; audio.sfx('shoot', .6);
  // apuntado asistido: sombra más cercana dentro del cono de la cámara
  const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw); let best = null, bd = 45; const tg = [...shadows.map(s => ({ p: s.pos, h: (s.a.height || 1.8) * .55 })), ...targets.map(o => ({ p: o.pos, h: o.h || 1.5 }))];
  for (const o of tg) { const dx = o.p.x - P.pos.x, dz = o.p.z - P.pos.z, d = Math.hypot(dx, dz); if (d < bd && (dx * fx + dz * fz) / (d || 1) > .55) { bd = d; best = o } }
  const from = new THREE.Vector3(P.pos.x, P.pos.y + (P.car ? 1.6 : 1.35), P.pos.z), dir = best ? new THREE.Vector3(best.p.x, best.h, best.p.z).sub(from).normalize() : new THREE.Vector3(fx, .02, fz).normalize();
  if (!P.car) P.yaw = Math.atan2(dir.x, dir.z); P.shootT = .25;
  const col = CONF[Math.floor(t * 9) % CONF.length], m = new THREE.Mesh(shotGeo, new THREE.MeshBasicMaterial({ color: col })); m.position.copy(from).addScaledVector(dir, .6); scene.add(m); shots.push({ m, dir, life: 1.1, col });
}
const targets = []; // focos, burbujas… { pos, r, h, hp, onHit, onDead }
function updCombat(dt, t) {
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i]; s.life -= dt; s.m.position.addScaledVector(s.dir, 42 * dt); let hit = s.life <= 0 || s.m.position.y < .2 || city.blocked(s.m.position.x, s.m.position.z, .1);
    if (!hit) for (const e of shadows) { if (Math.hypot(e.pos.x - s.m.position.x, e.pos.z - s.m.position.z) < e.r + .35 && s.m.position.y < (e.a.height || 2) * (e.a.group.scale.y || 1) + .6) { e.hp -= 20; e.hitT = .15; audio.sfx('hit', .5); confetti(s.m.position, 5, 3, [s.col]); if (e.hp <= 0) killShadow(e); hit = true; break } }
    if (!hit) for (const o of targets) { if (o.hp > 0 && Math.hypot(o.pos.x - s.m.position.x, o.pos.z - s.m.position.z) < o.r + .3 && s.m.position.y < (o.h || 2) * 2 + 1) { hit = true; if (o.shield && o.shield()) { confetti(s.m.position, 3, 2, [new THREE.Color(0x888888)]); break } o.hp -= 20; audio.sfx('hit', .5); confetti(s.m.position, 5, 3, [s.col]); o.onHit && o.onHit(); if (o.hp <= 0) { targets.splice(targets.indexOf(o), 1); o.onDead && o.onDead() } break } }
    if (hit) { scene.remove(s.m); s.m.material.dispose(); shots.splice(i, 1) }
  }
  for (let i = eshots.length - 1; i >= 0; i--) { const s = eshots[i]; s.life -= dt; s.m.position.addScaledVector(s.dir, 13 * dt); const d = Math.hypot(P.pos.x - s.m.position.x, P.pos.z - s.m.position.z); if (d < .8 && Math.abs(s.m.position.y - 1.2) < 1.4) { hurt(8); s.life = 0 } if (s.life <= 0) { scene.remove(s.m); eshots.splice(i, 1) } }
  for (let i = shadows.length - 1; i >= 0; i--) {
    const e = shadows[i]; e.t += dt; const tg = e.target && e.target.hp > 0 ? e.target.pos : P.pos, dx = tg.x - e.pos.x, dz = tg.z - e.pos.z, d = Math.hypot(dx, dz) || 1;
    if (d > 150 && !e.tag) { scene.remove(e.a.group); shadows.splice(i, 1); continue }
    const keep = e.kind === 'thrower' ? 13 : 0; let st = 'chase';
    if (d > keep + e.r + .6) { const v = e.sp * (e.hitT > 0 ? .3 : 1); e.pos.x += dx / d * v * dt; e.pos.z += dz / d * v * dt; city.collide(e.pos, e.r * .8) } else st = 'attack';
    for (const o of shadows) if (o !== e) { const ox = e.pos.x - o.pos.x, oz = e.pos.z - o.pos.z, od = Math.hypot(ox, oz); if (od < e.r + o.r && od > .01) { e.pos.x += ox / od * dt * 2; e.pos.z += oz / od * dt * 2 } }
    e.cd -= dt;
    if (e.kind === 'thrower' || e.boss) { if (e.cd <= 0 && d < 32) { e.cd = e.boss ? 1.1 : 2.4; const m = new THREE.Mesh(shotGeo, new THREE.MeshBasicMaterial({ color: 0x55565e })); m.scale.setScalar(2); m.position.set(e.pos.x, 1.6, e.pos.z); scene.add(m); eshots.push({ m, dir: new THREE.Vector3(P.pos.x - e.pos.x, 0, P.pos.z - e.pos.z).normalize(), life: 3 }) } }
    if (st === 'attack' && e.dmg && e.cd <= 0) { e.cd = .9; if (e.target && e.target.hp > 0) { e.target.hp -= e.dmg * .6; e.target.onHit && e.target.onHit() } else hurt(e.dmg) }
    // atropello con vehículo
    if (P.car && P.speed > 8 && Math.hypot(P.pos.x - e.pos.x, P.pos.z - e.pos.z) < e.r + 1.6 && !e.boss) { e.hp -= P.speed * 3; if (e.hp <= 0) killShadow(e); else P.car.speed *= .6 }
    if (e.hitT > 0) e.hitT -= dt;
    e.a.group.position.copy(e.pos); e.a.group.rotation.y = Math.atan2(dx, dz); try { e.a.animate(t + e.t, dt, e.hitT > 0 ? 'hit' : st) } catch (er) { }
  }
  for (let i = dying.length - 1; i >= 0; i--) { const e = dying[i]; e.dt -= dt; const k = Math.max(0, e.dt / .5); e.a.group.scale.multiplyScalar(1 - dt * 3); (e.a.mats || []).forEach(m => { m.transparent = true; m.opacity = k }); if (e.dt <= 0) { scene.remove(e.a.group); dying.splice(i, 1) } }
  // sombras ambientales en barrios grises
  const d = city.districtAt(P.pos.x, P.pos.z);
  if (STORY && d.free < 1 && !ui.isOpen() && shadows.filter(s => !s.tag).length < 4 && Math.random() < dt * .35) { const a = rnd(6.28), r = rnd(26, 40), p = { x: P.pos.x + Math.cos(a) * r, z: P.pos.z + Math.sin(a) * r }; if (!city.blocked(p.x, p.z, 1) && city.districtAt(p.x, p.z).free < 1) spawnShadow(p.x, p.z) }
  if (P.comboT > 0) { P.comboT -= dt; if (P.comboT <= 0) { P.combo = 0; ui.setCombo(0) } }
}
function cityBoxAt(p) { return true }
let shake = 0;
function hurt(n) { if (P.hurtT > 0 || dead) return; P.animo -= n; P.hurtT = .5; P.calm = 0; shake = .3; audio.sfx('hurt'); document.body.classList.add('hurt'); setTimeout(() => document.body.classList.remove('hurt'), 250); if (P.animo <= 0) die() }
let dead = false;
async function die() {
  dead = true; P.animo = 0; hudStats(); ui.banner('', tx('sin_animo'), tx('sin_animo_d'), 2600); audio.sfx('fail'); await ui.fade(true, 700);
  if (mission) mission.abort(); if (P.car) { P.car = null; P.actor.group.visible = true; audio.setEngine(false, 0) } shadows.slice().forEach(s => { scene.remove(s.a.group) }); shadows.length = 0;
  const r = refugio || sp0; P.pos.set(r.x + 3, .26, r.z + 14); city.collide(P.pos, .5); P.animo = 100; const lost = Math.min(SAVE.purp, 20); SAVE.purp -= lost; save(); dead = false; await ui.fade(false, 700); if (lost) ui.toast(esc(tx('perdiste', { n: lost })));
}
function addPurp(n) { SAVE.purp += Math.round(n); hudStats() }
function addXP(n) { const l0 = levelOf(SAVE.xp); SAVE.xp += n; const l1 = levelOf(SAVE.xp); if (l1 > l0) { ui.banner(tx('subes'), tx('nivel', { n: l1 }), rankOf(l1)); audio.sfx('levelup'); confetti(P.pos, 60, 9) } hudStats() }
const rankOf = l => { const r = T.rangos || ['—']; return r[Math.min(r.length - 1, Math.floor((l - 1) / 2))] };
function hudStats() { const l = levelOf(SAVE.xp); ui.setStats({ animo: P.animo, lv: l, rank: rankOf(l), purp: SAVE.purp, xpk: (SAVE.xp - xpFor(l)) / (xpFor(l + 1) - xpFor(l)) }) }

/* ---------- puntos interactivos ---------- */
const inter = []; // { x, z, r, text, fn, obj, mark }
function addInter(o) { inter.push(o); return o }
function nearestInter() { let b = null, bd = 1e9; for (const o of inter) { if (o.hidden) continue; const d = Math.hypot(o.x - P.pos.x, o.z - P.pos.z); if (d < (o.r || 3) && d < bd) { bd = d; b = o } } return b }
function nearestCar() { let b = null, bd = 4.2; for (const c of cars) { const d = Math.hypot(c.pos.x - P.pos.x, c.pos.z - P.pos.z); if (d < bd) { bd = d; b = c } } return b }
function interact() { if (P.car) { exitCar(); return } const o = nearestInter(); if (o) { audio.sfx('ui'); o.fn(o); return } const c = nearestCar(); if (c) enterCar(c) }

// estatuas-homenaje
const REG = { londres: 'europa', paris: 'europa', amsterdam: 'europa', barcelona: 'europa', lisboa: 'europa', buenosaires: 'latinoamerica', bogota: 'latinoamerica', rio: 'latinoamerica', toronto: 'norteamerica', taipei: 'asia', bangkok: 'asia', mumbai: 'asia', telaviv: 'asia', ciudaddelcabo: 'africa', madrid: 'europa', berlin: 'europa', sanfrancisco: 'norteamerica', nuevayork: 'norteamerica', mexico: 'latinoamerica', saopaulo: 'latinoamerica', tokio: 'asia', sidney: 'oceania' };
const SIGC = { L: 0xd62900, G: 0x26ceaa, B: 0xd60270, T: 0x5bcefa, I: 0xffd800, Q: 0xb57edc };
function placeStatues() {
  const all = PC.cities.filter(c => c !== 'museo'), mine = historia.filter(h => { let cs = all.filter(c => (REG[c] || 'x') === h.region); if (!cs.length) cs = all; let k = 0; for (const ch of h.id) k = (k * 31 + ch.charCodeAt(0)) >>> 0; if (h.iso === 'ES' && all.includes('madrid')) return CID === 'madrid'; return cs[k % cs.length] === CID });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: .85, roughness: .3 }), stone = new THREE.MeshStandardMaterial({ color: 0xe8e4dc, roughness: .8 });
  const body = new THREE.CapsuleGeometry(.3, .9, 4, 10).translate(0, 2.25, 0), head = new THREE.SphereGeometry(.22, 12, 10).translate(0, 3.25, 0), ped = new THREE.CylinderGeometry(.7, .85, 1.4, 8).translate(0, .7, 0);
  mine.forEach(h => {
    const c = city.takeCorner(); if (!c) return; const g = new THREE.Group(); g.add(new THREE.Mesh(ped, stone), new THREE.Mesh(body, gold), new THREE.Mesh(head, gold));
    const band = new THREE.Mesh(new THREE.TorusGeometry(.78, .07, 6, 20).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: SIGC[h.sigla] || 0xffffff, emissive: SIGC[h.sigla] || 0xffffff, emissiveIntensity: .6 })); band.position.y = 1.42; g.add(band);
    g.position.set(c.x, .26, c.z); g.traverse(o => { if (o.isMesh) o.castShadow = true }); scene.add(g); city.addBox(c.x, c.z, 1.5, 1.5, 4);
    const o = addInter({ x: c.x, z: c.z, r: 3.4, text: tx('ver_estatua', { n: h.nombre }), obj: g, mark: { col: CS.st[h.id] ? '#888' : '#d9a441' }, fn: () => showFigure(h, o) });
  });
  statuesTotal = mine.length;
}
let statuesTotal = 0;
function showFigure(h, o) {
  const first = !CS.st[h.id]; if (first) { CS.st[h.id] = 1; o.mark.col = '#888'; addXP(40); addPurp(15); audio.sfx('pickup'); save() }
  ui.panel(`<small class="k">${esc(h.pais)} · ${esc(h.anios)}</small><h2>${esc(h.nombre)}</h2><p class="lead">${esc(h.titulo)}</p><p>${esc(h.desc)}</p><p class="meta">${esc(tx('estatuas_n', { a: Object.keys(CS.st).length, b: statuesTotal }))}${first ? ' · +40 XP' : ''}</p>${h.fuente ? `<p class="meta"><a href="${esc(h.fuente)}" target="_blank" rel="noopener">${esc(tx('fuente'))}</a></p>` : ''}`);
}

// refugio, cohete (planetas y viajes), puntos de museo
let refugio = null;
function placeServices() {
  const pride = city.districts.find(d => d.pride) || city.districts[0];
  const lr = city.takeLot(pride, false) || city.takeLot(null);
  if (lr) { refugio = lr; const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(14, 6, 10).translate(0, 3, 0), new THREE.MeshStandardMaterial({ color: 0xfff3e0, roughness: .8 })); const roof = new THREE.Mesh(new THREE.ConeGeometry(11, 3, 4).rotateY(Math.PI / 4).translate(0, 7.5, 0), new THREE.MeshStandardMaterial({ color: 0xff6fb5 })); const heart = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 10), new THREE.MeshStandardMaterial({ color: 0xff2d87, emissive: 0xff2d87, emissiveIntensity: .8 })); heart.position.set(0, 4.4, 5.2); g.add(m, roof, heart); g.position.set(lr.x, .26, lr.z); g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true }); scene.add(g); city.addBox(lr.x, lr.z, 14, 10, 9); const lb = label(tx('refugio'), '#fff', 'rgba(255,45,135,.85)', 1.4); lb.position.set(0, 10.5, 0); g.add(lb);
    addInter({ x: lr.x, z: lr.z + 7, r: 4, text: tx('entrar_refugio'), mark: { col: '#ff2d87', ch: '♥', big: true }, fn: openRefugio }) }
  // cohete en la plaza de salida
  const g = new THREE.Group(), white = new THREE.MeshStandardMaterial({ color: 0xf4f4f8, metalness: .3, roughness: .35 }), pink = new THREE.MeshStandardMaterial({ color: 0xff2d87, roughness: .4 });
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, 6, 14).translate(0, 4.4, 0), white), new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.6, 14).translate(0, 8.7, 0), pink)); for (let k = 0; k < 3; k++) { const f = new THREE.Mesh(new THREE.BoxGeometry(.2, 2.4, 1.8).translate(0, 2, 1.8), pink); f.rotation.y = k * 2.094; g.add(f) }
  const win = new THREE.Mesh(new THREE.SphereGeometry(.5, 12, 10), new THREE.MeshStandardMaterial({ color: 0x3ff3ff, emissive: 0x3ff3ff, emissiveIntensity: .7 })); win.position.set(0, 5.6, 1.15); g.add(win);
  const rp = { x: sp0.x - 9, z: sp0.z - 12 }; g.position.set(rp.x, .26, rp.z); g.traverse(o => { if (o.isMesh) o.castShadow = true }); scene.add(g); city.addBox(rp.x, rp.z, 3, 3, 10); const lb = label(tx('cohete'), '#fff', 'rgba(60,40,140,.85)', 1.3); lb.position.y = 11; g.add(lb);
  addInter({ x: rp.x, z: rp.z, r: 4.5, text: tx('viajar'), mark: { col: '#3ff3ff', ch: '✈', big: true }, fn: travelMenu });
  // puntos de exposición de los landmarks (museo)
  (def.landmarks || []).forEach((lm, k) => { const L = city.landmarks[k]; (lm.points || []).forEach(pt => { const pieza = museoPieza(pt.id); if (!pieza) return; const b = beacon(0xffd23f, .7, 3); b.position.set(L.x + pt.x, .3, L.z + pt.z); scene.add(b); const o = addInter({ x: L.x + pt.x, z: L.z + pt.z, r: 2.6, text: tx('ver_pieza'), obj: b, fn: () => showPieza(pieza, o) }) }) });
  // carroza y coches aparcados cerca de la salida
  if (veh) { addCar('descapotable', sp0.x + 6, sp0.z + 9, Math.PI / 2, null); addCar('scooter', sp0.x - 4, sp0.z + 9, Math.PI / 2, null) }
}
function museoPieza(id) { if (!museo) return null; for (const s of museo.salas || []) for (const p of s.piezas || []) if (p.id === id) return Object.assign({ sala: s.titulo }, p); return null }
function showPieza(p, o) {
  const first = !CS.col[p.id]; const q = p.pregunta;
  const box = ui.panel(`<small class="k">${esc(p.sala)} · ${esc(p.anio || '')} · ${esc(p.lugar || '')}</small><h2>${esc(p.titulo)}</h2><p>${esc(p.texto)}</p>${p.dato ? `<p class="lead">${esc(p.dato)}</p>` : ''}${q ? `<div class="quiz"><b>${esc(q.q)}</b>${q.opciones.map((x, i) => `<button class="btn" data-i="${i}">${esc(x)}</button>`).join('')}</div>` : ''}`);
  if (first) { CS.col[p.id] = 1; addXP(20); save(); if (o.obj) o.obj.visible = false }
  box.querySelectorAll('.quiz button').forEach(b => b.onclick = () => { const ok = +b.dataset.i === q.ok; b.classList.add(ok ? 'ok' : 'no'); audio.sfx(ok ? 'pickup' : 'fail'); if (ok && !CS.col[p.id + 'q']) { CS.col[p.id + 'q'] = 1; addPurp(25); addXP(30); save() } });
}
function openRefugio() {
  P.animo = 100; hudStats(); audio.sfx('free'); const S = PC.sal || {};
  const b = ui.modal(`<h2>${esc(tx('refugio'))}</h2><p>${esc(tx('refugio_d'))}</p><div class="rc"></div><p class="rl"></p><div class="stack">${S.url ? `<a class="btn" href="${esc(S.url)}" target="_blank" rel="noopener">${esc(S.game_link || tx('salud'))}</a>` : ''}<button class="btn main" id="rC">${esc(tx('seguir'))}</button></div>`);
  const c = b.querySelector('.rc'), l = b.querySelector('.rl'); let n = 0, tm; const cyc = () => { if (!c.isConnected) return; if (n++ >= 6) { c.className = 'rc'; l.textContent = S.breath_done || ''; return } c.className = 'rc in'; l.textContent = S.breath_in || tx('inspira'); tm = setTimeout(() => { c.className = 'rc out'; l.textContent = S.breath_out || tx('espira'); tm = setTimeout(cyc, 6000) }, 4000) }; setTimeout(cyc, 300);
  b.querySelector('#rC').onclick = () => { clearTimeout(tm); ui.closeModal() };
}
function travelMenu() {
  const names = PC.cityNames || {}, done = id => { const c = SAVE.cities[id]; return c && c.liberated };
  const b = ui.modal(`<h2>${esc(tx('viajar'))}</h2><p>${esc(tx('viajar_d'))}</p><div class="grid">${PC.cities.map(id => `<a class="btn ${id === CID ? 'on' : ''}" href="?c=${id}">${done(id) ? '🌈 ' : ''}${esc(names[id] || id)}</a>`).join('')}</div><h3>${esc(tx('planetas'))}</h3><p>${esc(tx('planetas_d'))}</p><div class="grid">${[1, 2, 3, 4].map(n => `<a class="btn" href="${esc(PC.planets)}${n}">${esc(tx('planeta_n', { n }))}</a>`).join('')}</div><div class="stack"><button class="btn main" id="tC">${esc(tx('seguir'))}</button></div>`);
  b.querySelector('#tC').onclick = ui.closeModal;
}
function menu() {
  const l = levelOf(SAVE.xp), mdone = STORY ? STORY.misiones.filter(m => CS.done[m.id]).length : 0;
  const b = ui.modal(`<h2>${esc(ctext.nombre || CID)}</h2><p>${esc(ctext.lema || '')}</p>
   <div class="opt"><span>${esc(tx('nivel', { n: l }))} · ${esc(rankOf(l))}</span><b>${SAVE.xp} XP</b></div>
   ${STORY ? `<div class="opt"><span>${esc(tx('misiones'))}</span><b>${mdone} / ${STORY.misiones.length}</b></div>` : ''}
   <div class="opt"><span>${esc(tx('barrios_libres'))}</span><b>${city.districts.filter(d => d.free >= 1).length} / ${city.districts.length}</b></div>
   <div class="opt"><span>${esc(tx('estatuas'))}</span><b>${Object.keys(CS.st).length} / ${statuesTotal}</b></div>
   <div class="opt"><span>${esc(tx('sonido'))}</span><button class="btn" id="mS">${esc(SAVE.snd ? tx('si') : tx('no'))}</button></div>
   <div class="opt"><span>${esc(tx('calidad'))}</span><button class="btn" id="mQ">${esc(tx('q_' + SAVE.q))}</button></div>
   <p class="meta">${esc(tx(isTouch ? 'controles_tactil' : 'controles'))}</p>
   <div class="stack"><button class="btn main" id="mC">${esc(tx('seguir'))}</button><button class="btn" id="mT">${esc(tx('viajar'))}</button><button class="btn" id="mP">${esc(tx('cambiar_personaje'))}</button><a class="btn" href="${esc(PC.site)}">${esc(tx('salir'))}</a></div>`);
  b.querySelector('#mC').onclick = ui.closeModal; b.querySelector('#mT').onclick = travelMenu; b.querySelector('#mP').onclick = () => { ui.closeModal(); charSelect() };
  b.querySelector('#mS').onclick = e => { SAVE.snd = !SAVE.snd; audio.setEnabled(SAVE.snd); e.target.textContent = SAVE.snd ? tx('si') : tx('no'); save() };
  b.querySelector('#mQ').onclick = () => { SAVE.q = { low: 'mid', mid: 'high', high: 'low' }[SAVE.q] || 'mid'; save(); location.reload() };
}

/* ---------- misiones de historia ---------- */
let mission = null, mMark = null; const allies = Object.fromEntries((guion.aliados || []).map(a => [a.id, a]));
const lines = arr => (arr || []).map(l => typeof l === 'string' ? { who: '', t: l.replaceAll('{P}', heroName()) } : { who: l.q === 'P' ? heroName() : l.q === 'narrador' ? '' : (allies[l.q] || {}).nombre || l.q, col: l.q === 'P' ? '#3ff3ff' : '#ff6fb5', t: l.t.replaceAll('{P}', heroName()) });
const nextMission = () => STORY ? STORY.misiones.find(m => !CS.done[m.id]) : null;
function greyDistrict(pref) { const g = city.districts.filter(d => d.free < 1); if (pref === 'pride') { const p = g.find(d => d.pride); if (p) return p } return g[0] || city.districts.find(d => d.pride) || city.districts[0] }
function setupMissionMarker() {
  if (mMark) { scene.remove(mMark.obj); inter.splice(inter.indexOf(mMark), 1); mMark = null }
  const m = nextMission(); if (!m) { ui.setObjective('', '', ''); return }
  const d = greyDistrict(m.barrio), lot = city.lots.filter(l => l.d === d && !l.used).sort((a, b) => Math.hypot(a.x - d.cx, a.z - d.cz) - Math.hypot(b.x - d.cx, b.z - d.cz))[0] || { x: d.cx + 37, z: d.cz + 37 };
  const pos = { x: lot.x + (lot.s ? lot.s / 2 + 8 : 0), z: lot.z + (lot.s ? lot.s / 2 + 8 : 0) }; const b = beacon(0xffd23f, 2.4, 60); b.position.set(pos.x, .1, pos.z); scene.add(b);
  mMark = addInter({ x: pos.x, z: pos.z, r: 4, text: tx('empezar', { t: m.titulo }), obj: b, mark: { col: '#ffd23f', ch: 'M', big: true }, fn: () => startMission(m, d, lot) });
  ui.setObjective(tx('siguiente'), m.titulo, tx('ve_marca'));
}
function startMission(m, d, lot) {
  if (mission) return; mMark.hidden = true; mMark.obj.visible = false;
  ui.banner(STORY.capitulo, m.titulo, m.resumen, 3600); audio.sfx('mission');
  ui.say(lines(m.inicio), () => { mission = MTYPES[m.tipo] ? MTYPES[m.tipo](m, d, lot) : MTYPES.liberar(m, d, lot); mission.m = m; mission.d = d; audio.setMode(P.car ? 'drive' : 'combat') });
}
function clearTagged() { shadows.filter(s => s.tag).forEach(s => { scene.remove(s.a.group); shadows.splice(shadows.indexOf(s), 1) }) }
function endMission(ok) {
  const ms = mission; if (!ms) return; ms.cleanup && ms.cleanup(); clearTagged(); mission = null; audio.setMode(P.car ? 'drive' : 'foot');
  if (!ok) { ui.banner('', tx('fallida'), tx('reintenta'), 3000); audio.sfx('fail'); setupMissionMarker(); return }
  const m = ms.m; CS.done[m.id] = 1; addPurp(m.recompensa || 100); addXP(120); audio.sfx('mission'); confetti(P.pos, 120, 11);
  ui.banner(tx('superada'), m.titulo, '+' + (m.recompensa || 100) + ' ✦', 3800);
  const after = () => { if (m.tipo === 'jefe') liberateCity(); else if (m.tipo === 'liberar') freeDistrict(ms.d); save(); setupMissionMarker() };
  setTimeout(() => ui.say(lines(m.fin), after), 1200);
}
function freeDistrict(d, quiet) {
  if (d.free >= 1) return; CS.free[d.id] = 1; let k = 0; const iv = setInterval(() => { k += .02; city.setFree(d, Math.min(1, k)); if (k >= 1) { clearInterval(iv); d.free = 1 } }, 30);
  if (!quiet) { ui.banner(tx('barrio_libre'), d.name, tx('vuelve_color'), 4200); audio.sfx('free') } shadows.filter(s => city.districtAt(s.pos.x, s.pos.z) === d).forEach(s => killShadow(s, true)); save();
}
function liberateCity() { city.districts.forEach(d => freeDistrict(d, true)); CS.liberated = true; save(); ui.banner(tx('ciudad_libre'), ctext.nombre || CID, '', 5000); audio.sfx('free'); setTimeout(() => ui.say(lines(STORY.cierre), () => travelMenu()), 2500) }
function focoMesh(s = 1) { const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: 0x2a2b33, roughness: .4, metalness: .3, emissive: 0x5a0030, emissiveIntensity: .6, flatShading: true }); const c = new THREE.Mesh(new THREE.OctahedronGeometry(1.6 * s, 0).scale(1, 2, 1), mat); c.position.y = 3.6 * s; g.add(c); g.add(new THREE.Mesh(new THREE.CylinderGeometry(2 * s, 2.4 * s, .6, 8).translate(0, .3, 0), new THREE.MeshStandardMaterial({ color: 0x3a3b44 }))); g.userData.core = c; g.userData.mat = mat; return g }
const ringSpawn = (x, z, n, r, o) => { for (let k = 0; k < n; k++) { const a = k / n * 6.28 + rnd(.5), p = { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r }; city.collide(p, 1); spawnShadow(p.x, p.z, undefined, Object.assign({ tag: 'm' }, o)) } };
const MTYPES = {
  liberar(m, d, lot) {
    const fx = lot.x, fz = lot.z, g = focoMesh(); g.position.set(fx, .26, fz); scene.add(g); let wave = 0, total = m.n || 2, vuln = false;
    const tg = { pos: new THREE.Vector3(fx, 0, fz), r: 2.2, h: 3.5, hp: 240, shield: () => !vuln, onHit: () => { g.userData.core.scale.setScalar(1.15) }, onDead: () => { confetti(tg.pos, 200, 14); scene.remove(g); endMission(true) } }; targets.push(tg);
    const next = () => { wave++; if (wave > total) { vuln = true; g.userData.mat.emissive.set(0xff2d87); ui.setObjective(m.titulo, tx('destruye_foco'), ''); ui.toast(esc(tx('foco_vulnerable'))); return } ringSpawn(fx, fz, 3 + wave * 2, 13, {}); ui.setObjective(m.titulo, m.objetivo, tx('oleada', { a: wave, b: total })) }; next();
    return { onKill() { if (!vuln && !shadows.some(s => s.tag)) setTimeout(next, 1200) }, update(dt, t) { g.userData.core.rotation.y += dt; g.userData.core.scale.lerp(new THREE.Vector3(1, 1, 1), dt * 6); if (Math.hypot(P.pos.x - fx, P.pos.z - fz) > 140) endMission(false) }, cleanup() { scene.remove(g); const i = targets.indexOf(tg); if (i >= 0) targets.splice(i, 1) }, abort() { endMission(false) }, mark: () => [{ x: fx, z: fz, col: '#ff2d87', big: true }] };
  },
  reparto(m) {
    const n = m.n || 5, cps = []; let px = P.pos.x, pz = P.pos.z;
    for (let k = 0; k < n; k++) { const x = city.rx(clamp(Math.round(px / PITCH + city.NX / 2) + Math.floor(rnd(-3, 4)), 1, city.NX - 1)), z = city.rz(clamp(Math.round(pz / PITCH + city.NZ / 2) + (Math.random() < .5 ? -1 : 1) * Math.floor(rnd(1, 4)), 1, city.NZ - 1)); cps.push({ x, z }); px = x; pz = z }
    let i = 0, time = 30 + Math.hypot(cps[0].x - P.pos.x, cps[0].z - P.pos.z) / 7; const b = beacon(0x3ff3ff, 5, 50); scene.add(b); const put = () => b.position.set(cps[i].x, .1, cps[i].z); put();
    return { update(dt) { time -= dt; ui.setObjective(m.titulo, m.objetivo, tx('punto', { a: i + 1, b: n }) + ' · ' + Math.max(0, Math.ceil(time)) + ' s'); if (Math.hypot(P.pos.x - cps[i].x, P.pos.z - cps[i].z) < 6.5) { audio.sfx('checkpoint'); confetti(P.pos, 40, 8); addPurp(10); i++; if (i >= n) { endMission(true); return } time += 14 + Math.hypot(cps[i].x - cps[i - 1].x, cps[i].z - cps[i - 1].z) / 8; put() } else if (time <= 0) endMission(false) }, cleanup() { scene.remove(b) }, abort() { endMission(false) }, mark: () => [{ x: cps[Math.min(i, n - 1)].x, z: cps[Math.min(i, n - 1)].z, col: '#3ff3ff', big: true }] };
  },
  rescate(m, d) {
    const n = m.n || 4, bubs = []; let freed = 0;
    for (let k = 0; k < n; k++) { const c = city.takeCorner(d) || city.takeCorner(); if (!c) continue; c.used = false; const a = makePed(100 + k * 7); a.group.position.set(c.x - 3, .26, c.z - 3); scene.add(a.group); const sph = new THREE.Mesh(new THREE.SphereGeometry(1.5, 14, 10), new THREE.MeshStandardMaterial({ color: 0x777a85, transparent: true, opacity: .55, roughness: .2 })); sph.position.set(c.x - 3, 1.2, c.z - 3); scene.add(sph);
      const tg = { pos: new THREE.Vector3(c.x - 3, 0, c.z - 3), r: 1.5, h: 1.4, hp: 60, onDead: () => { scene.remove(sph); confetti(tg.pos, 50, 8); audio.sfx('free'); freed++; b.free = true; addPurp(15); ui.bubble(a.group, tx('gracias'), 2500); if (freed >= bubs.length) endMission(true) } }; targets.push(tg); const b = { a, sph, tg, free: false }; bubs.push(b); ringSpawn(c.x - 3, c.z - 3, 2, 6, {}) }
    return { update(dt, t) { ui.setObjective(m.titulo, m.objetivo, freed + ' / ' + bubs.length); bubs.forEach(b => { if (b.free) anim(b.a, 'cheer', t, 1); else b.sph.scale.setScalar(1 + Math.sin(t * 3) * .04) }) }, cleanup() { bubs.forEach(b => { scene.remove(b.a.group, b.sph); const i = targets.indexOf(b.tg); if (i >= 0) targets.splice(i, 1) }) }, abort() { endMission(false) }, mark: () => bubs.filter(b => !b.free).map(b => ({ x: b.tg.pos.x, z: b.tg.pos.z, col: '#59d98e' })) };
  },
  coleccion(m, d) {
    const n = m.n || 5, its = []; let got = 0; const geo = new THREE.BoxGeometry(1.4, .9, .08);
    for (let k = 0; k < n; k++) { const p = city.sidewalkPoint(); const dd = city.districts.indexOf(d); const bl = d.blocks[Math.floor(rnd(d.blocks.length))]; p.x = city.bx(bl[0]) + (Math.random() < .5 ? -28.4 : 28.4); p.z = city.bz(bl[1]) + rnd(-24, 24); const me = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: CONF[k % 6], emissive: CONF[k % 6], emissiveIntensity: .7 })); me.position.set(p.x, 1.6, p.z); scene.add(me); its.push({ me, x: p.x, z: p.z, got: false }) }
    return { update(dt, t) { ui.setObjective(m.titulo, m.objetivo, got + ' / ' + n); its.forEach(i => { if (i.got) return; i.me.rotation.y += dt * 2; i.me.position.y = 1.6 + Math.sin(t * 2 + i.x) * .2; if (Math.hypot(P.pos.x - i.x, P.pos.z - i.z) < (P.car ? 3.5 : 1.8)) { i.got = true; scene.remove(i.me); got++; audio.sfx('flag'); confetti(P.pos, 30, 7); addPurp(10); if (got >= n) endMission(true) } }) }, cleanup() { its.forEach(i => scene.remove(i.me)) }, abort() { endMission(false) }, mark: () => its.filter(i => !i.got).map(i => ({ x: i.x, z: i.z, col: '#ffd23f' })) };
  },
  escolta(m, d) {
    const k = clamp(Math.round(d.cz / PITCH + city.NZ / 2), 1, city.NZ - 1), z = city.rz(k), x0 = -city.W / 2 + 30, x1 = city.W / 2 - 30, c = addCar('carroza', x0, z + 3.3, Math.PI / 2, null); let waves = m.n || 3, sent = 0, tw = 6;
    const tg = { pos: c.pos, hp: 160, r: 2.6 }; const len = x1 - x0;
    return { update(dt, t) { c.pos.x += 4.2 * dt; c.speed = 4.2; if (c.v.disco) c.v.disco.rotation.y += dt * 2; tw -= dt; if (tw <= 0 && sent < waves) { sent++; tw = (len / 4.2) / (waves + 1); for (let q = 0; q < 4 + sent; q++) { const a = rnd(6.28), p = { x: c.pos.x + 30 + Math.cos(a) * 24, z: z + Math.sin(a) * 24 }; city.collide(p, 1); spawnShadow(p.x, p.z, pick(['chaser', 'chaser', 'swarm', 'brute']), { tag: 'm', target: tg }) } ui.toast(esc(tx('oleada', { a: sent, b: waves }))) } ui.setObjective(m.titulo, m.objetivo, '♥ ' + Math.max(0, Math.round(tg.hp / 1.6)) + '% · ' + Math.round((c.pos.x - x0) / len * 100) + '%'); if (tg.hp <= 0) { endMission(false); return } if (c.pos.x >= x1) endMission(true) }, cleanup() { if (P.car === c) exitCar(); removeCar(c) }, abort() { endMission(false) }, mark: () => [{ x: c.pos.x, z: c.pos.z, col: '#ff6fb5', big: true }] };
  },
  jefe(m) {
    const J = STORY.jefe || {}, kinds = ['armario', 'muro', 'troll', 'molde'], kind = kinds.includes(J.id) ? J.id : 'brute', x = sp0.x + 24, z = sp0.z - 26, p = { x, z }; city.collide(p, 3);
    const b = spawnShadow(p.x, p.z, kind, { boss: true, tag: 'boss', name: J.nombre || tx('jefe'), hpK: kinds.includes(J.id) ? 1 : 1, scale: kinds.includes(J.id) ? 1 : 2.6 }); b.hp = b.max = 700 + (m.n || 3) * 200; b.dmg = 24; b.r = Math.max(b.r, 2); let phase = 0; const phases = m.n || 3;
    if (J.intro) ui.bubble(b.a.group, J.intro, 4500, 'gris'); audio.sfx('boss');
    return { onKill(s) { if (s === b) { if (J.derrota) ui.toast('«' + esc(J.derrota) + '»', 'replica'); endMission(true) } }, update() { const k = 1 - b.hp / b.max; ui.setObjective(m.titulo, J.nombre || m.objetivo, '▮'.repeat(Math.ceil((1 - k) * 12)).padEnd(12, '▯')); if (k > (phase + 1) / (phases + 1) && phase < phases) { phase++; ringSpawn(b.pos.x, b.pos.z, 3 + phase, 9, {}); b.sp += .5; ui.toast(esc(tx('fase', { n: phase + 1 }))) } }, cleanup() { }, abort() { endMission(false) }, mark: () => [{ x: b.pos.x, z: b.pos.z, col: '#ff2d87', big: true }] };
  },
};

/* ---------- selección de personaje ---------- */
function charSelect(first) {
  const R = pers ? pers.ROSTER : [{ id: 'mike' }]; let cur = Object.assign({ id: R[0].id }, SAVE.char || {});
  const sw = (arr, key) => (arr || []).map(c => `<i data-k="${key}" data-v="${c}" style="background:${c}"></i>`).join('');
  const b = ui.modal(`<h2>${esc(tx('elige'))}</h2><div class="chars">${R.map(r => `<button class="ch" data-id="${r.id}"><b>${esc((T['p_' + r.id] || r.id).split('·')[0])}</b><small>${esc((T['p_' + r.id] || '').split('·')[1] || '')}</small></button>`).join('')}</div><p id="chD"></p>
  <div class="sw"><span>${esc(tx('piel'))}</span>${sw(pers && pers.SKINS, 'skin')}</div><div class="sw"><span>${esc(tx('pelo'))}</span>${sw(pers && pers.HAIR_COLORS, 'hair')}</div><div class="sw"><span>${esc(tx('ropa'))}</span>${sw(pers && pers.OUTFIT_COLORS, 'top')}</div><div class="sw"><span>${esc(tx('pantalon'))}</span>${sw(pers && pers.OUTFIT_COLORS, 'bottom')}</div>
  <div class="stack"><button class="btn main" id="chOk">${esc(tx(first ? 'empezar_juego' : 'seguir'))}</button></div>`);
  document.body.classList.add('choosing'); choosing = true;
  const apply = () => { setHero(cur); P.actor.group.position.copy(P.pos); b.querySelectorAll('.ch').forEach(x => x.classList.toggle('on', x.dataset.id === cur.id)); b.querySelector('#chD').textContent = T['pd_' + cur.id] || '' }; apply();
  b.querySelectorAll('.ch').forEach(x => x.onclick = () => { cur = { id: x.dataset.id }; audio.init(); audio.sfx('ui'); apply() });
  b.querySelectorAll('.sw i').forEach(x => x.onclick = () => { cur[x.dataset.k] = x.dataset.v; apply() });
  b.querySelector('#chOk').onclick = () => { SAVE.char = cur; save(); choosing = false; document.body.classList.remove('choosing'); ui.closeModal(); if (first) begin() };
}
let choosing = false;

/* ---------- bucle ---------- */
let started = false, hour = SAVE.hour || 10, mmT = 0, saveT = 0, night = 0;
const clock = new THREE.Clock(), camPos = new THREE.Vector3(), camTgt = new THREE.Vector3(), tmpV = new THREE.Vector3();
function updPlayer(dt, t, inp) {
  if (P.car) return;
  const frozen = ui.isOpen() || dead || choosing, mx = frozen ? 0 : inp.x, my = frozen ? 0 : inp.y, l = Math.hypot(mx, my);
  const sp = (inp.run ? 8.2 : 4.4) * l; let vx = 0, vz = 0;
  if (l > .05) { const a = Math.atan2(mx, my), dirYaw = camYaw + Math.PI - a; vx = Math.sin(dirYaw) * sp; vz = Math.cos(dirYaw) * sp; if (!(P.shootT > 0)) P.yaw = angLerp(P.yaw, dirYaw, Math.min(1, dt * 12)) }
  P.pos.x += vx * dt; P.pos.z += vz * dt; city.collide(P.pos, .45, P.pos.y);
  for (const c of cars) { const d = Math.hypot(c.pos.x - P.pos.x, c.pos.z - P.pos.z), m = c.v.spec.wid * .5 + .7; if (d < m && d > .01) { P.pos.x += (P.pos.x - c.pos.x) / d * (m - d); P.pos.z += (P.pos.z - c.pos.z) / d * (m - d) } }
  if (inp.jump && P.ground && !frozen) { P.vy = 6.4; P.ground = false; audio.sfx('jump') }
  P.vy -= 18 * dt; P.pos.y += P.vy * dt; if (P.pos.y <= .26) { if (!P.ground) audio.sfx('land', .5); P.pos.y = .26; P.vy = 0; P.ground = true }
  P.speed = sp; if (P.shootT > 0) P.shootT -= dt;
  P.actor.group.position.copy(P.pos); P.actor.group.rotation.y = P.yaw;
  anim(P.actor, choosing ? 'idle' : !P.ground ? 'jump' : P.shootT > 0 && l < .1 ? 'shoot' : sp > 5.5 ? 'run' : sp > .3 ? 'walk' : 'idle', t, clamp(sp / 8, 0, 1));
  if (sp > .3 && P.ground) { P.stepT = (P.stepT || 0) - dt * (sp > 5.5 ? 1.8 : 1); if (P.stepT <= 0) { P.stepT = .34; audio.sfx('step', .25) } }
}
function updCamera(dt) {
  const inCar = !!P.car, h = inCar ? 2.2 : 1.55; if (inCar && !drag && P.speed > 3) camYaw = angLerp(camYaw, P.car.yaw + Math.PI, Math.min(1, dt * 2.2));
  if (choosing) { camYaw += dt * .25; camPitch = .15 }
  const dist = choosing ? 5.2 : camDist + (inCar ? clamp(P.speed / 12, 0, 3) : 0);
  camTgt.set(P.pos.x, P.pos.y + (choosing ? .35 : h), P.pos.z); const cp = Math.cos(camPitch), want = tmpV.set(camTgt.x + Math.sin(camYaw) * cp * dist, camTgt.y + Math.sin(camPitch) * dist + .4, camTgt.z + Math.cos(camYaw) * cp * dist);
  // que la cámara no atraviese edificios: acerca hasta encontrar hueco
  let k = 1; for (let s = 1; s > .25; s -= .12) { const x = camTgt.x + (want.x - camTgt.x) * s, z = camTgt.z + (want.z - camTgt.z) * s, y = camTgt.y + (want.y - camTgt.y) * s; const p = { x, z }; if (!city.collide(p, .4, y)) { k = s; break } k = s }
  want.set(camTgt.x + (want.x - camTgt.x) * k, camTgt.y + (want.y - camTgt.y) * k, camTgt.z + (want.z - camTgt.z) * k);
  camPos.lerp(want, Math.min(1, dt * 9)); camera.position.copy(camPos); if (shake > 0) { camera.position.x += rnd(-shake, shake); camera.position.y += rnd(-shake, shake); shake = Math.max(0, shake - dt * 1.5) } camera.lookAt(camTgt);
  const fov = 62 + (inCar ? clamp(P.speed / 46, 0, 1) * 16 : 0); if (Math.abs(camera.fov - fov) > .2) { camera.fov = lerp(camera.fov, fov, dt * 4); camera.updateProjectionMatrix() }
}
const projV = new THREE.Vector3();
const project = obj => { obj.getWorldPosition(projV); projV.y += 2.4; const d = projV.distanceTo(camera.position); projV.project(camera); return { x: (projV.x * .5 + .5) * innerWidth, y: (-projV.y * .5 + .5) * innerHeight, vis: projV.z < 1 && d < 40 } };
function loop() {
  requestAnimationFrame(loop); const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime;
  if (started || choosing) {
    const inp = readInput();
    if (started && !ui.isOpen() && !dead) { hour = (hour + dt * 24 / 1200) % 24; if (inp.fire && !choosing) fire(t) }
    if (P.cool > 0) P.cool -= dt; if (P.hurtT > 0) P.hurtT -= dt;
    updPlayer(dt, t, inp);
    if (started) {
      updCars(dt, t, ui.isOpen() || dead ? { x: 0, y: 0 } : inp); updPeds(dt, t); if (!ui.isOpen()) updCombat(dt, t); if (mission && !ui.isOpen()) mission.update && mission.update(dt, t);
      P.calm += dt; if (P.calm > 6 && P.animo < 100 && !shadows.length) { P.animo = Math.min(100, P.animo + dt * 4); hudStats() }
      // interacción cercana
      const o = !P.car && nearestInter(), c = !P.car && !o && nearestCar(); ui.setPrompt(ui.isOpen() ? '' : P.car ? (P.speed < 6 ? tx('bajar') : '') : o ? o.text : c ? tx('subir') : '', isTouch ? '●' : 'E');
      inter.forEach(o => { if (o.obj && o.obj.userData.ring) o.obj.userData.ring.rotation.z = t });
      mmT -= dt; if (mmT <= 0) { mmT = .12; const marks = inter.filter(o => o.mark && !o.hidden).map(o => Object.assign({ x: o.x, z: o.z }, o.mark)).concat(mission && mission.mark ? mission.mark() : [], shadows.slice(0, 12).map(s => ({ x: s.pos.x, z: s.pos.z, col: '#b00020' }))); drawMinimap($('#mm'), city, P.pos.x, P.pos.z, P.car ? P.car.yaw : P.yaw, marks); const d = city.districtAt(P.pos.x, P.pos.z); ui.setZone(d.name, 0, d.free >= 1); ui.setClock(String(Math.floor(hour)).padStart(2, '0') + ':' + String(Math.floor(hour % 1 * 60)).padStart(2, '0')); if (gfx.setSaturation) gfx.setSaturation(d.free >= 1 ? 1 : .55) }
      saveT += dt; if (saveT > 8) { saveT = 0; SAVE.hour = hour; save() }
    }
  } else { camYaw += dt * .05; P.pos.y = .26 }
  const st = gfx.setTime(hour) || {}; if (Math.abs((st.night || 0) - night) > .3) { night = st.night > .5 ? 1 : 0; cars.forEach(c => c.v.setNight && c.v.setNight(!!night)) }
  updCamera(dt); updParticles(dt); ui.updateBubbles(dt, project); audio.update(dt); gfx.update(dt, P.pos); gfx.render();
}
addEventListener('resize', () => gfx.resize());

/* ---------- inicio ---------- */
function begin() {
  started = true; ui.showHud(true); $('#intro').classList.add('hide'); audio.init(); audio.setEnabled(SAVE.snd); audio.setMode('foot'); hudStats(); setupMissionMarker();
  ui.banner(ctext.pais || '', ctext.nombre || CID, ctext.lema || '', 4200);
  if (!CS.arrived) { CS.arrived = true; save(); const intro = !SAVE.seen.intro ? lines(guion.intro) : []; SAVE.seen.intro = 1; setTimeout(() => ui.say(intro.concat(lines(STORY ? STORY.llegada : (ctext.intro ? [ctext.intro] : []))), () => ui.toast(esc(tx(isTouch ? 'controles_tactil' : 'controles')))), 1800) }
}
placeStatues(); placeServices(); setHero(SAVE.char || { id: (pers && pers.ROSTER[0].id) || 'mike' }); P.actor.group.position.copy(P.pos);
for (let k = 0; k < 10; k++) spawnTraffic(true); for (let k = 0; k < 14; k++) spawnPed();
camPos.set(P.pos.x, 30, P.pos.z + 40); gfx.setTime(hour); prog(1);
$('#load').classList.add('hide'); const pb = $('#play'); pb.parentElement.classList.remove('hide'); pb.textContent = SAVE.char ? tx('continuar') : tx('jugar');
pb.onclick = () => { audio.init(); $('#intro').classList.add('hide'); if (!SAVE.char) charSelect(true); else begin() };
if (/[?&]debug/.test(location.search)) window.PCdbg = { P, city, cars, shadows, SAVE, CS, spawnShadow, startMission, nextMission, greyDistrict, endMission, freeDistrict, begin, charSelect, ui, get mission() { return mission }, set hour(h) { hour = h }, inter, gfx, THREE, scene };
loop();
