// GAYFOLK: Pride City — interfaz (DOM). Sin dependencias del motor: recibe callbacks.
const $ = (s, r = document) => r.querySelector(s);
export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const isTouch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;

export function createUI(T) {
  const root = document.createElement('div'); root.id = 'pc';
  root.innerHTML = `
  <div id="hud" class="hide">
    <div class="tl"><div class="bar animo"><i></i><span>♥</span></div><div class="row"><b id="lv"></b><span id="purp">✦ 0</span></div><div class="bar xp"><i></i></div></div>
    <div class="tc"><div id="zona"></div><div id="obj" class="hide"><small></small><b></b><em></em></div></div>
    <div class="tr"><canvas id="mm" width="180" height="180"></canvas><div id="reloj"></div></div>
    <div id="prompt" class="hide"><kbd>E</kbd><span></span></div>
    <div id="combo" class="hide"></div>
    <div id="radio" class="hide"></div>
    <div id="touch" class="${isTouch ? '' : 'hide'}"><div id="joy"><i></i></div><button id="bShoot">✦</button><button id="bJump">⤒</button><button id="bAct">E</button><button id="bRun">»</button></div>
    <button id="bMenu" aria-label="menu">☰</button>
  </div>
  <div id="toasts"></div><div id="banner" class="hide"><small></small><b></b><em></em></div><div id="fade"></div>
  <div id="dlg" class="hide"><b></b><p></p><small>▶</small></div>
  <aside id="panel" class="hide"></aside>
  <div id="modal" class="hide"><div class="box"></div></div>
  <div id="bubbles"></div>`;
  document.body.appendChild(root);
  const ui = { root, T, open: false };
  const tx = (k, v) => { let s = T[k] ?? k; if (v) for (const a in v) s = s.replaceAll('{' + a + '}', v[a]); return s }; ui.tx = tx;

  ui.showHud = on => $('#hud').classList.toggle('hide', !on);
  ui.setStats = s => { $('.animo i').style.width = Math.max(0, s.animo) + '%'; $('.animo').classList.toggle('low', s.animo < 30); $('#lv').textContent = tx('nivel', { n: s.lv }) + ' · ' + s.rank; $('#purp').textContent = '✦ ' + s.purp; $('.xp i').style.width = (s.xpk * 100) + '%' };
  ui.setZone = (name, pct, free) => { $('#zona').innerHTML = `<b>${esc(name)}</b><span class="${free ? 'ok' : ''}">${free ? esc(tx('libre')) : esc(tx('gris'))}</span>` };
  ui.setClock = t => { $('#reloj').textContent = t };
  ui.setObjective = (title, text, extra) => { const o = $('#obj'); o.classList.toggle('hide', !text); if (text) { o.querySelector('small').textContent = title || ''; o.querySelector('b').textContent = text; o.querySelector('em').textContent = extra || '' } };
  ui.setPrompt = (text, key = 'E') => { const p = $('#prompt'); p.classList.toggle('hide', !text); if (text) { p.querySelector('kbd').textContent = key; p.querySelector('span').textContent = text } };
  ui.setCombo = (n, mult) => { const c = $('#combo'); c.classList.toggle('hide', n < 2); if (n >= 2) { c.textContent = '×' + mult + '  ' + n; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop') } };
  ui.setRadio = name => { const r = $('#radio'); r.classList.toggle('hide', !name); if (name) { r.textContent = '♪ ' + name; r.classList.remove('pop'); void r.offsetWidth; r.classList.add('pop') } };
  ui.toast = (html, cls = '') => { const b = $('#toasts'); while (b.children.length > 3) b.firstChild.remove(); const d = document.createElement('div'); d.className = 'toast ' + cls; d.innerHTML = html; b.appendChild(d); setTimeout(() => d.classList.add('out'), 3200); setTimeout(() => d.remove(), 3700) };
  ui.banner = (small, big, sub, ms = 3200) => { const b = $('#banner'); b.querySelector('small').textContent = small || ''; b.querySelector('b').textContent = big || ''; b.querySelector('em').textContent = sub || ''; b.classList.remove('hide', 'go'); void b.offsetWidth; b.classList.add('go'); clearTimeout(ui._bt); ui._bt = setTimeout(() => b.classList.add('hide'), ms) };
  ui.fade = (on, ms = 400) => new Promise(r => { const f = $('#fade'); f.style.transition = `opacity ${ms}ms`; f.style.opacity = on ? 1 : 0; f.style.pointerEvents = on ? 'auto' : 'none'; setTimeout(r, ms) });

  // diálogos
  let q = [], done = null, typing = null;
  const dlg = $('#dlg');
  function next() {
    if (typing) { clearInterval(typing); typing = null; dlg.querySelector('p').textContent = dlg._full; return }
    const l = q.shift(); if (!l) { dlg.classList.add('hide'); ui.talking = false; const d = done; done = null; d && d(); return }
    dlg.classList.remove('hide'); dlg.querySelector('b').textContent = l.who || ''; dlg.querySelector('b').style.color = l.col || '#ff6fb5'; dlg._full = l.t; const p = dlg.querySelector('p'); p.textContent = ''; let i = 0;
    typing = setInterval(() => { i += 2; p.textContent = l.t.slice(0, i); if (i >= l.t.length) { clearInterval(typing); typing = null } }, 18);
  }
  ui.say = (lines, cb) => { if (!lines || !lines.length) { cb && cb(); return } q = lines.slice(); done = cb || null; ui.talking = true; next() };
  ui.next = next; dlg.addEventListener('click', next);

  // panel lateral (fichas)
  ui.panel = html => { const p = $('#panel'); p.innerHTML = `<button class="x" aria-label="x">✕</button>` + html; p.classList.remove('hide'); ui.open = true; p.querySelector('.x').onclick = ui.closePanel; return p };
  ui.closePanel = () => { const p = $('#panel'); p.classList.add('hide'); p.innerHTML = ''; ui.open = !$('#modal').classList.contains('hide'); ui.onClose && ui.onClose() };
  // modal genérico
  ui.modal = html => { const m = $('#modal'); m.querySelector('.box').innerHTML = html; m.classList.remove('hide'); ui.open = true; return m.querySelector('.box') };
  ui.closeModal = () => { $('#modal').classList.add('hide'); $('#modal .box').innerHTML = ''; ui.open = !$('#panel').classList.contains('hide'); ui.onClose && ui.onClose() };
  ui.isOpen = () => ui.open || ui.talking;

  // bocadillos sobre el mundo (peatones, sombras)
  const bub = $('#bubbles'); ui.bubbles = [];
  ui.bubble = (obj, text, ms = 2600, cls = '') => { if (ui.bubbles.length > 5) return; const d = document.createElement('div'); d.className = 'bub ' + cls; d.textContent = text; bub.appendChild(d); const b = { d, obj, t: ms / 1000 }; ui.bubbles.push(b); return b };
  ui.updateBubbles = (dt, project) => { for (let i = ui.bubbles.length - 1; i >= 0; i--) { const b = ui.bubbles[i]; b.t -= dt; const s = project(b.obj); if (b.t <= 0 || !s) { b.d.remove(); ui.bubbles.splice(i, 1); continue } b.d.style.transform = `translate(-50%,-100%) translate(${s.x}px,${s.y}px)`; b.d.style.opacity = s.vis ? Math.min(1, b.t * 2) : 0 } };

  // controles táctiles
  ui.joy = { x: 0, y: 0 }; ui.btn = { shoot: false, jump: false, act: false, run: false };
  if (isTouch) {
    const joy = $('#joy'), knob = joy.firstElementChild; let id = null;
    const mv = e => { const r = joy.getBoundingClientRect(), t = [...e.changedTouches].find(t => t.identifier === id); if (!t) return; let x = (t.clientX - r.left - r.width / 2) / (r.width / 2), y = (t.clientY - r.top - r.height / 2) / (r.height / 2); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l } ui.joy.x = x; ui.joy.y = y; knob.style.transform = `translate(${x * 34}px,${y * 34}px)` };
    joy.addEventListener('touchstart', e => { id = e.changedTouches[0].identifier; mv(e); e.preventDefault() }, { passive: false }); joy.addEventListener('touchmove', e => { mv(e); e.preventDefault() }, { passive: false });
    const end = e => { if ([...e.changedTouches].some(t => t.identifier === id)) { id = null; ui.joy.x = ui.joy.y = 0; knob.style.transform = '' } }; joy.addEventListener('touchend', end); joy.addEventListener('touchcancel', end);
    for (const [sel, k] of [['#bShoot', 'shoot'], ['#bJump', 'jump'], ['#bAct', 'act']]) { const b = $(sel); b.addEventListener('touchstart', e => { ui.btn[k] = true; e.preventDefault(); ui.onBtn && ui.onBtn(k) }, { passive: false }); b.addEventListener('touchend', () => ui.btn[k] = false) }
    $('#bRun').addEventListener('touchstart', e => { ui.btn.run = !ui.btn.run; e.currentTarget.classList.toggle('on', ui.btn.run); e.preventDefault() }, { passive: false });
  }
  $('#prompt').addEventListener('click', () => ui.onBtn && ui.onBtn('act'));
  $('#bMenu').addEventListener('click', () => ui.onBtn && ui.onBtn('menu'));
  return ui;
}

// Minimapa: barrios (color si están liberados), marcadores y jugador. Norte arriba.
export function drawMinimap(cv, city, px, pz, yaw, marks, zoom = 260) {
  const c = cv.getContext('2d'), S = cv.width, k = S / (zoom * 2); c.clearRect(0, 0, S, S); c.save(); c.beginPath(); c.arc(S / 2, S / 2, S / 2 - 2, 0, 7); c.clip(); c.fillStyle = '#23262e'; c.fillRect(0, 0, S, S);
  const X = x => (x - px) * k + S / 2, Z = z => (z - pz) * k + S / 2, P = 74;
  for (let j = 0; j < city.NZ; j++) for (let i = 0; i < city.NX; i++) { const x = city.bx(i), z = city.bz(j); if (Math.abs(x - px) > zoom + 40 || Math.abs(z - pz) > zoom + 40) continue; const d = city.districtOfBlock(i, j); c.fillStyle = d.free >= 1 ? d.hue : '#5a5d66'; c.fillRect(X(x - 30), Z(z - 30), 60 * k, 60 * k) }
  city.landmarks.forEach(l => { c.fillStyle = '#fff'; c.globalAlpha = .9; c.fillRect(X(l.x) - 3, Z(l.z) - 3, 6, 6); c.globalAlpha = 1 });
  for (const m of marks) { let x = X(m.x), z = Z(m.z); const dx = x - S / 2, dz = z - S / 2, r = Math.hypot(dx, dz), R = S / 2 - 9; if (r > R) { x = S / 2 + dx / r * R; z = S / 2 + dz / r * R } c.fillStyle = m.col || '#ffd23f'; c.beginPath(); c.arc(x, z, m.big ? 6 : 4, 0, 7); c.fill(); if (m.ch) { c.fillStyle = '#111'; c.font = 'bold 8px sans-serif'; c.textAlign = 'center'; c.fillText(m.ch, x, z + 3) } }
  c.translate(S / 2, S / 2); c.rotate(-yaw + Math.PI); c.fillStyle = '#fff'; c.strokeStyle = '#ff2d87'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -8); c.lineTo(6, 6); c.lineTo(0, 3); c.lineTo(-6, 6); c.closePath(); c.fill(); c.stroke(); c.restore();
  c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.beginPath(); c.arc(S / 2, S / 2, S / 2 - 2, 0, 7); c.stroke();
}
