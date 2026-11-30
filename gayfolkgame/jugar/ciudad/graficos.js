// GAYFOLK: Pride City — motor gráfico (sustituto de gfx0.js, misma API).
// Todo procedural y propio: texturas PBR generadas en memoria (albedo + normal + rugosidad/metal + emisivo),
// cielo físico-artístico con nubes, PMREM del cielo como entorno, sombra del sol con «texel snapping»,
// postproceso (bloom, ACES, etalonaje, viñeteo, SMAA/FXAA). Sin recursos externos. Sin efectos al importar.
export const ADDONS = ['postprocessing/EffectComposer.js', 'postprocessing/RenderPass.js', 'postprocessing/ShaderPass.js', 'postprocessing/UnrealBloomPass.js', 'postprocessing/SMAAPass.js', 'shaders/FXAAShader.js'];

const DEG = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) };
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296 } }
const h2 = (a, b) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 };

/* ---------- ruido en mosaico y utilidades de textura ---------- */
// fBm de valor, periódico (bx×by celdas en la primera octava)
function fbm(S, bx, by, oct, seed, gain = .5) {
  const out = new Float32Array(S * S), r = rng(seed); let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++) {
    const PX = bx << o, PY = by << o; if (PX > S || PY > S) break;
    const g = new Float32Array(PX * PY); for (let i = 0; i < g.length; i++) g[i] = r();
    const kx = PX / S, ky = PY / S;
    for (let y = 0; y < S; y++) {
      const fy = y * ky, y0 = fy | 0, y1 = (y0 + 1) % PY; let ty = fy - y0; ty = ty * ty * (3 - 2 * ty);
      for (let x = 0; x < S; x++) {
        const fx = x * kx, x0 = fx | 0, x1 = (x0 + 1) % PX; let tx = fx - x0; tx = tx * tx * (3 - 2 * tx);
        const a = g[y0 * PX + x0], b = g[y0 * PX + x1], c = g[y1 * PX + x0], d = g[y1 * PX + x1];
        out[y * S + x] += amp * (a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty);
      }
    }
    tot += amp; amp *= gain;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot; return out;
}
// Capa PBR en flotantes: a = albedo sRGB, h = altura, r = rugosidad, m = metal, e = emisivo
function layer(S, emis) { const n = S * S; return { S, a: new Float32Array(n * 3), h: new Float32Array(n), r: new Float32Array(n).fill(.9), m: new Float32Array(n), e: emis ? new Float32Array(n * 3) : null } }
function put(L, i, cr, cg, cb, h, r, m) { L.a[i * 3] = cr; L.a[i * 3 + 1] = cg; L.a[i * 3 + 2] = cb; if (h !== undefined) L.h[i] = h; if (r !== undefined) L.r[i] = r; if (m !== undefined) L.m[i] = m; if (L.e) L.e[i * 3] = L.e[i * 3 + 1] = L.e[i * 3 + 2] = 0 }
// rectángulo en píxeles (sin envolver); fn(i, u, v, x, y)
function rect(L, x0, y0, x1, y1, fn) {
  const S = L.S, ax = Math.max(0, Math.round(x0)), bx = Math.min(S, Math.round(x1)), ay = Math.max(0, Math.round(y0)), by = Math.min(S, Math.round(y1)), w = Math.max(1, bx - ax), hh = Math.max(1, by - ay);
  for (let y = ay; y < by; y++) for (let x = ax; x < bx; x++) fn(y * S + x, (x - ax + .5) / w, (y - ay + .5) / hh, x, y);
}

/* ---------- GLSL común ---------- */
const GL_NOISE = `
float gHash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float gNoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(gHash(i),gHash(i+vec2(1.,0.)),f.x),mix(gHash(i+vec2(0.,1.)),gHash(i+vec2(1.,1.)),f.x),f.y); }`;
const GL_LAMP = `
uniform vec4 uLamp; uniform vec3 uLampCol; varying vec3 vWp;
// farolas del motor: retícula periódica (paso 74 m, ±27 m del centro de manzana, 6,2 m de alto)
vec3 gLamp(vec3 nv){ if(uLamp.w<.5||uLamp.z<.002) return vec3(0.);
  vec2 q=mod(vWp.xz-uLamp.xy+37.,74.)-37.; vec2 lp=sign(q)*27.; vec3 L=vec3(lp.x-q.x,6.2-vWp.y,lp.y-q.y); float d2=dot(L,L);
  vec3 lv=normalize((viewMatrix*vec4(L,0.)).xyz); float nl=max(dot(nv,lv),0.);
  return uLampCol*(uLamp.z*(nl*.85+.15)*150./(d2+14.)*smoothstep(1700.,250.,d2)); }`;

export async function createGraphics(THREE, { canvas, quality = 'mid', addons = {}, texBase } = {}) {
  const Q = quality === 'low' ? 0 : quality === 'high' ? 2 : 1, A = addons || {};
  const canPost = Q > 0 && !!(A.EffectComposer && A.RenderPass && A.ShaderPass);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !canPost, powerPreference: 'high-performance', stencil: false });
  const PR = Math.min(typeof devicePixelRatio === 'number' ? devicePixelRatio : 1, Q === 2 ? 2 : 1.5);
  renderer.setPixelRatio(PR); renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = Q > 0; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const ANISO = Math.min(Q === 0 ? 2 : 8, renderer.capabilities.getMaxAnisotropy()), TS = Q === 0 ? 512 : 1024;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, .3, 1600);
  scene.background = new THREE.Color(0x8ec5ff); scene.fog = new THREE.FogExp2(0xbfd9f2, .0016);

  /* ---------- texturas ---------- */
  function tex(data, S, srgb) {
    const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.anisotropy = ANISO; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
  }
  function normalTex(H, S, k) {
    const d = new Uint8Array(S * S * 4), m = S - 1;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const nx = (H[y * S + ((x - 1) & m)] - H[y * S + ((x + 1) & m)]) * k, ny = (H[((y - 1) & m) * S + x] - H[((y + 1) & m) * S + x]) * k, il = 127.5 / Math.sqrt(nx * nx + ny * ny + 1), i = (y * S + x) * 4;
      d[i] = 127.5 + nx * il; d[i + 1] = 127.5 + ny * il; d[i + 2] = 127.5 + il; d[i + 3] = 255;
    }
    return tex(d, S, false);
  }
  function bake(L, nk) {
    const S = L.S, n = S * S, A_ = new Uint8Array(n * 4), O = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { A_[i * 4] = clamp(L.a[i * 3]) * 255; A_[i * 4 + 1] = clamp(L.a[i * 3 + 1]) * 255; A_[i * 4 + 2] = clamp(L.a[i * 3 + 2]) * 255; A_[i * 4 + 3] = 255; O[i * 4] = 255; O[i * 4 + 1] = clamp(L.r[i]) * 255; O[i * 4 + 2] = clamp(L.m[i]) * 255; O[i * 4 + 3] = 255 }
    const out = { map: tex(A_, S, true), normalMap: normalTex(L.h, S, nk), orm: tex(O, S, false) };
    if (L.e) { const E = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { E[i * 4] = clamp(L.e[i * 3]) * 255; E[i * 4 + 1] = clamp(L.e[i * 3 + 1]) * 255; E[i * 4 + 2] = clamp(L.e[i * 3 + 2]) * 255; E[i * 4 + 3] = 255 } out.emissiveMap = tex(E, S, true) }
    return out;
  }
  const TEX = new Map(), lazy = (k, f) => TEX.get(k) || TEX.set(k, f()).get(k);

  // --- suelos (mosaico en metros: `m` = metros que cubre la textura) ---
  const ground = {
    asphalt: () => lazy('asphalt', () => {
      const S = TS, L = layer(S), n1 = fbm(S, 64, 64, 3, 11, .6), n2 = fbm(S, 4, 4, 4, 12), n3 = fbm(S, 8, 8, 4, 13), n4 = fbm(S, 128, 128, 2, 14, .7);
      for (let i = 0; i < S * S; i++) {
        let l = .33 + (n1[i] - .5) * .13 + (n2[i] - .5) * .09, h = n1[i] * .7 + n4[i] * .3, r = .86 + n1[i] * .1;
        if (n4[i] > .7) { const k = (n4[i] - .7) * 3; l += k * .3; h += k * .5 } // árido claro
        const c = Math.abs(n3[i] - .5); if (c < .0045) { const k = 1 - c / .0045; l *= 1 - k * .38; h -= k * .7; r = .98 } // grietas
        put(L, i, l * 1.0, l * 1.01, l * 1.05, h, r, 0);
      }
      return bake(L, 3.2);
    }),
    sidewalk: () => lazy('sidewalk', () => {
      const S = TS, L = layer(S), n1 = fbm(S, 64, 64, 3, 21, .6), n2 = fbm(S, 4, 4, 3, 22), T = S / 8;
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const j = (y / T) | 0, xo = (x + (j & 1) * T / 2) % S, ii = (xo / T) | 0, u = xo / T - ii, v = y / T - j, e = Math.min(u, 1 - u, v, 1 - v) * T, i = y * S + x, t = h2(ii, j);
        const joint = sstep(2.6, .8, e), bev = sstep(0, 5, e);
        let l = .66 + (t - .5) * .16 + (n1[i] - .5) * .16 + (n2[i] - .5) * .1; l = lerp(l, .3, joint);
        put(L, i, l, l * .995, l * .98, lerp(.25, .75 + n1[i] * .2, bev), lerp(.82 + n1[i] * .12, .97, joint), 0);
      }
      return bake(L, 3);
    }),
    grass: () => lazy('grass', () => {
      const S = TS, L = layer(S), n1 = fbm(S, 128, 128, 2, 31, .8), n2 = fbm(S, 8, 8, 4, 32), n3 = fbm(S, 32, 32, 3, 33);
      for (let i = 0; i < S * S; i++) { const t = clamp(n2[i] * .6 + n3[i] * .5 + (n1[i] - .5) * .5), d = n1[i]; put(L, i, lerp(.13, .36, t) * (.75 + d * .5), lerp(.27, .5, t) * (.75 + d * .5), lerp(.07, .15, t), n1[i] * .7 + n3[i] * .3, .93, 0) }
      return bake(L, 4);
    }),
    sand: () => lazy('sand', () => {
      const S = TS, L = layer(S), n1 = fbm(S, 128, 128, 2, 41, .8), n2 = fbm(S, 4, 4, 4, 42), n3 = fbm(S, 8, 8, 3, 43);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x, rp = .5 + .5 * Math.sin((y / S * 22 + n3[i] * 3.2) * Math.PI * 2), l = .9 + (n1[i] - .5) * .14 + (n2[i] - .5) * .12 + (rp - .5) * .05; put(L, i, l * .93, l * .84, l * .64, rp * .55 + n1[i] * .45, .92 + n1[i] * .06, 0) }
      return bake(L, 2.4);
    }),
    roof: () => lazy('roof', () => {
      const S = TS, L = layer(S), n1 = fbm(S, 128, 128, 2, 51, .8), n2 = fbm(S, 4, 4, 4, 52), n3 = fbm(S, 4, 32, 3, 53);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x, sv = (x / S * 4) % 1, seam = sstep(.012, .004, Math.min(sv, 1 - sv)); let l = .86 + (n1[i] - .5) * .2 + (n2[i] - .5) * .16 - (n3[i] > .62 ? (n3[i] - .62) * .5 : 0); l = lerp(l, .5, seam); put(L, i, l, l, l, n1[i] * .8 + .2 - seam * .6, .9, 0) }
      return bake(L, 2.5);
    }),
    waterN: () => lazy('waterN', () => normalTex(fbm(TS / 2, 8, 8, 5, 61, .55), TS / 2, 9)),
  };

  // --- fachadas: atlas de 2×2 módulos (6 m × 6,4 m), albedo claro/neutro para que `color` lo tiña ---
  function facadeTex(style) {
    return lazy('f:' + style, () => {
      const S = TS, L = layer(S, true), PX = S / 6, PY = S / 6.4, nf = fbm(S, 128, 128, 2, 71, .7), nb = fbm(S, 4, 4, 4, 72), ns = fbm(S, 32, 4, 3, 73), R = rng(77 + style.length);
      const M = (mi, mj, x0, y0, x1, y1, fn) => rect(L, (mi * 3 + x0) * PX, (mj * 3.2 + y0) * PY, (mi * 3 + x1) * PX, (mj * 3.2 + y1) * PY, fn);
      const flat = (mi, mj, x0, y0, x1, y1, l, h, r, m = 0, tint = [1, 1, 1]) => M(mi, mj, x0, y0, x1, y1, i => put(L, i, l * tint[0], l * tint[1], l * tint[2], h, r, m));
      // ventana: marco, vidrio (dieléctrico muy liso: refleja el cielo), parteluces, cortinas e interior emisivo
      function win(mi, mj, x0, y0, x1, y1, o) {
        const f = o.fr, fl = o.frL, v = (mi + mj * 2), cur = o.cur ? o.cur[v % o.cur.length] : 0;
        flat(mi, mj, x0, y0, x1, y1, fl, .5, .45, o.frM || 0);
        const gx0 = x0 + f, gx1 = x1 - f, gy0 = y0 + f, gy1 = y1 - f, warm = o.cool ? [.82, .93, 1] : [1, .8, .52];
        M(mi, mj, gx0, gy0, gx1, gy1, (i, u, w) => {
          let l = .15, e = .62 + .38 * Math.sin(w * 2.6 + .3) * (1 - Math.abs(u - .5) * .5), tc = warm;
          if (cur === 1 && (u < .2 + .04 * Math.sin(w * 30) || u > .8 - .04 * Math.sin(w * 30))) { l = .42; e *= .55; tc = [1, .7, .5] } // cortinas a los lados
          else if (cur === 2 && w > .58) { l = .5; e *= .8; tc = [1, .86, .66] } // estor
          else if (cur === 3) { l = .26 + .05 * Math.sin(u * 60); e *= .7 } // visillo
          else if (o.cool && w < .28 && Math.sin(u * 23 + v * 2) > .2) e *= .35; // mobiliario de oficina
          put(L, i, l * .9, l * .97, l * 1.05, .12, .05, l < .2 ? .6 : 0); L.e[i * 3] = e * tc[0]; L.e[i * 3 + 1] = e * tc[1]; L.e[i * 3 + 2] = e * tc[2];
        });
        const bw = o.bw || .035;
        for (let k = 1; k < (o.nx || 1); k++) { const bx = lerp(gx0, gx1, k / o.nx); flat(mi, mj, bx - bw / 2, gy0, bx + bw / 2, gy1, fl, .45, .45, o.frM || 0) }
        for (let k = 1; k < (o.ny || 1); k++) { const by = lerp(gy0, gy1, o.ny === 2 ? .5 : k / o.ny); flat(mi, mj, gx0, by - bw / 2, gx1, by + bw / 2, fl, .45, .45, o.frM || 0) }
      }
      if (style === 'brick') {
        const CH = S / 86, BL = S / 28, mo = Math.max(1.3, S / 1024 * 2.1);
        for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
          const j = (y / CH) | 0, xo = (x + (j & 1) * BL / 2) % S, ii = (xo / BL) | 0, e = Math.min((xo - ii * BL), BL - (xo - ii * BL), (y - j * CH), CH - (y - j * CH)), i = y * S + x, t = h2(ii, j), t2 = h2(ii + 91, j);
          const k = sstep(mo, mo * .35, e); let l = .7 + (t - .5) * .26 + (nf[i] - .5) * .1 + (nb[i] - .5) * .1; if (t2 > .9) l *= .78;
          const w = (t2 - .5) * .06; put(L, i, lerp(l + w, .8, k), lerp(l, .79, k), lerp(l - w, .77, k), lerp(.72 + nf[i] * .2, .3, k), lerp(.88, .96, k), 0);
        }
        for (let mi = 0; mi < 2; mi++) for (let mj = 0; mj < 2; mj++) {
          flat(mi, mj, .72, 2.66, 2.28, 2.94, .9, .95, .8); flat(mi, mj, .74, .78, 2.26, .9, .88, 1.1, .8); // dintel y alféizar de piedra
          win(mi, mj, .875, .9, 2.125, 2.66, { fr: .075, frL: .95, nx: 2, ny: 2, cur: [1, 0, 2, 3] });
        }
      } else if (style === 'stucco') {
        for (let i = 0; i < S * S; i++) { const l = .86 + (nf[i] - .5) * .09 + (nb[i] - .5) * .1 - Math.max(0, ns[i] - .6) * .22; put(L, i, l, l, l, .6 + nf[i] * .12, .9, 0) }
        for (let mi = 0; mi < 2; mi++) for (let mj = 0; mj < 2; mj++) {
          flat(mi, mj, 0, 0, 3, .2, .95, .95, .82); flat(mi, mj, 0, .2, 3, .25, .7, .75, .85); // imposta entre plantas
          flat(mi, mj, .72, .5, 2.28, 2.98, .96, .9, .8); flat(mi, mj, .64, 2.9, 2.36, 3.02, .97, 1.05, .8); // recercado y guardapolvo
          win(mi, mj, .88, .56, 2.12, 2.84, { fr: .07, frL: .93, nx: 2, ny: 3, cur: [3, 1, 0, 2] });
          if ((mi + mj) & 1) for (const sx of [.3, 2.16]) M(mi, mj, sx, .56, sx + .54, 2.84, (i, u, w) => { const sl = .5 + .5 * Math.sin(w * 150), l = .36 + sl * .12; put(L, i, l * .8, l * .95, l * .88, .7 + sl * .25, .7, 0) }); // contraventanas
          flat(mi, mj, .6, .42, 2.4, .52, .78, 1.2, .85); // losa del balcón
          M(mi, mj, .62, .52, 2.38, 1.42, (i, u, w) => { const bar = (u * 17 % 1) < .16 || w > .93 || w < .05; if (bar) put(L, i, .09, .09, .1, 1.3, .5, .6) }); // barandilla de forja
        }
      } else if (style === 'concrete') {
        for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x, l = .74 + (nf[i] - .5) * .1 + (nb[i] - .5) * .14 - Math.max(0, ns[i] - .52) * .5; put(L, i, l, l, l * .99, .6 + nf[i] * .1, .86, 0) }
        for (let mi = 0; mi < 2; mi++) for (let mj = 0; mj < 2; mj++) {
          flat(mi, mj, 0, 0, 3, .03, .4, .2, .95); flat(mi, mj, 0, 0, .025, 3.2, .4, .2, .95); flat(mi, mj, 1.49, 0, 1.51, .95, .45, .25, .95); // juntas de encofrado
          for (const hx of [.4, 1.1, 1.9, 2.6]) for (const hy of [.3, .7, 2.85]) M(mi, mj, hx - .03, hy - .03, hx + .03, hy + .03, (i, u, w) => { if ((u - .5) ** 2 + (w - .5) ** 2 < .25) put(L, i, .4, .4, .4, .15, .95, 0) });
          flat(mi, mj, .1, .95, 2.9, 1.02, .8, .9, .8); win(mi, mj, .16, 1.02, 2.84, 2.62, { fr: .06, frL: .2, frM: .7, nx: 3, ny: 1, bw: .05, cur: [0, 2, 0, 3] });
          M(mi, mj, .16, .4, 2.84, .95, (i, u, w) => { const k = sstep(.9, .3, w) * Math.max(0, ns[i] - .35) * .5; L.a[i * 3] *= 1 - k; L.a[i * 3 + 1] *= 1 - k; L.a[i * 3 + 2] *= 1 - k }); // chorretones bajo la ventana
        }
      } else { // muro cortina
        for (let mi = 0; mi < 2; mi++) for (let mj = 0; mj < 2; mj++) {
          flat(mi, mj, 0, 0, 3, 3.2, .55, .5, .4, .85);
          M(mi, mj, .03, .05, 2.97, .86, (i, u, w) => { const l = .4 + (nb[i] - .5) * .1; put(L, i, l * .93, l * .98, l * 1.04, .3, .2, 1) }); // antepecho opaco
          for (let p = 0; p < 2; p++) {
            const x0 = p * 1.5 + .03, x1 = p * 1.5 + 1.47, tone = .6 + (R() - .5) * .12;
            M(mi, mj, x0, .92, x1, 3.17, (i, u, w) => {
              let e = .5 + .5 * sstep(.55, 1, w) + .25 * sstep(.9, 1, w); if (w < .3 && Math.sin(u * 15 + mi * 3 + p + mj * 5) > .1) e *= .35; if (w > .93 && (u * 3 % 1) < .7) e = 1.5; // luminarias del techo
              put(L, i, tone * .92, tone * .98, tone * 1.05, .3 + .35 * (1 - (2 * u - 1) ** 2) * (1 - (2 * w - 1) ** 2), .045, 1); L.e[i * 3] = e * .78; L.e[i * 3 + 1] = e * .9; L.e[i * 3 + 2] = e;
            });
          }
        }
      }
      return bake(L, style === 'glass' ? 1.4 : style === 'brick' ? 3.2 : 2.6);
    });
  }

  /* ---------- uniformes compartidos e inyección en materiales estándar ---------- */
  const U = { uLamp: { value: new THREE.Vector4(0, 0, 0, 0) }, uLampCol: { value: new THREE.Color(1, .72, .42) }, uLit: { value: 0 }, uWet: { value: 0 }, uTime: { value: 0 }, uWaterN: { value: null } };
  // o: { world: escala UV por posición de mundo | 0, wet, macro, facade: estilo, water }
  function hook(mat, o) {
    mat.userData.gfx = o;
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
      if (o.world) sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>\n{ vec2 gw=(modelMatrix*vec4(position,1.)).xz*${o.world.toFixed(5)};\n#ifdef USE_MAP\nvMapUv=gw;\n#endif\n#ifdef USE_NORMALMAP\nvNormalMapUv=gw;\n#endif\n#ifdef USE_ROUGHNESSMAP\nvRoughnessMapUv=gw;\n#endif\n}`);
      let f = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLit,uWet,uTime; uniform sampler2D uWaterN;' + GL_NOISE + GL_LAMP)
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse+=material.diffuseColor*gLamp(normal);');
      if (o.facade) {
        f = f.replace('#include <map_fragment>', `#include <map_fragment>\n{ float gv=vMapUv.y*6.4; diffuseColor.rgb*=mix(.74,1.,smoothstep(.2,2.6,gv))*(.9+.2*gNoise(vWp.xz*.09+vWp.y*.05)); }`)
          .replace('#include <emissivemap_fragment>', `#ifdef USE_EMISSIVEMAP
{ vec4 ec=texture2D(emissiveMap,vEmissiveMapUv); vec2 wc=floor(vEmissiveMapUv*2.); float a=gHash(wc+3.7),b=gHash(wc*1.31+11.3);
  ${o.facade === 'glass' ? 'a=mix(a,gHash(vec2(floor(wc.x*.25)+7.,wc.y)),.65);' : ''}
  float on=smoothstep(0.,.05,uLit-a*.85); vec3 tint=mix(vec3(1.,.82,.6),vec3(.8,.9,1.),step(.86,b))*(.45+.9*b);
  totalEmissiveRadiance*=ec.rgb*tint*on; }
#endif`);
      }
      if (o.macro || o.wet) {
        f = f.replace('#include <map_fragment>', `#include <map_fragment>\nfloat gPud=0.;{ float n=gNoise(vWp.xz*.035)*.6+gNoise(vWp.xz*.011+7.)*.4; ${o.macro ? 'diffuseColor.rgb*=.8+.4*n;' : ''}
  ${o.wet ? 'gPud=uWet*smoothstep(.42,.62,gNoise(vWp.xz*.19+3.)*.6+gNoise(vWp.xz*.61)*.4+uWet*.25); diffuseColor.rgb*=1.-.45*uWet;' : ''} }`);
        if (o.wet) f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,roughnessFactor*.55,uWet),.03,gPud);')
          .replace('#include <normal_fragment_maps>', 'vec3 gN0=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,gN0,gPud));');
      }
      if (o.water) {
        f = f.replace('#include <normal_fragment_maps>', `{ vec2 p=vWp.xz; vec3 a=texture2D(uWaterN,p*.045+uTime*vec2(.016,.009)).xyz*2.-1., b=texture2D(uWaterN,p*.017-uTime*vec2(.007,.012)).xyz*2.-1., c=texture2D(uWaterN,p*.19+uTime*vec2(-.03,.02)).xyz*2.-1.;
  vec2 g=(a.xy*.9+b.xy*1.2+c.xy*.35)*.55; float far=smoothstep(900.,60.,length(vViewPosition)); vec3 nw=normalize(vec3(g.x*far,1.,g.y*far)); normal=normalize((viewMatrix*vec4(nw,0.)).xyz);
  float deep=gNoise(p*.006)*.5+gNoise(p*.02)*.5; diffuseColor.rgb*=.7+.6*deep; }`);
      }
      sh.fragmentShader = f;
    };
    mat.customProgramCacheKey = () => 'gfx:' + JSON.stringify(o);
    return mat;
  }

  /* ---------- materiales ---------- */
  const cache = new Map(), keep = (k, f) => cache.get(k) || cache.set(k, f()).get(k);
  const pbr = (t, o, rep) => { const m = new THREE.MeshStandardMaterial(Object.assign({ map: t.map, normalMap: t.normalMap, roughnessMap: t.orm, roughness: 1, metalness: 0 }, o)); if (rep) for (const k of ['map', 'normalMap', 'orm', 'emissiveMap']) if (t[k]) t[k].repeat.set(rep[0], rep[1]); return m };
  const mats = {
    get asphalt() { return keep('asphalt', () => hook(pbr(ground.asphalt(), { normalScale: new THREE.Vector2(.9, .9) }), { world: 1 / 6, wet: 1, macro: 1 })) },
    sidewalk: hex => keep('sw' + hex, () => hook(pbr(ground.sidewalk(), { color: hex }, [1 / 4, 1 / 4]), { wet: 1, macro: 0 })),
    facade: (hex, style = 'stucco', floors) => keep('f' + hex + style, () => mats.facadeClone(Object.assign(new THREE.MeshStandardMaterial({ color: hex }), { userData: { gfx: { facade: ['brick', 'stucco', 'concrete', 'glass'].includes(style) ? style : 'stucco' } } }))),
    facadeClone(src) {
      const st = (src.userData.gfx && src.userData.gfx.facade) || 'stucco', t = facadeTex(st), g = st === 'glass';
      const m = pbr(t, { color: src.color.getHex(), metalnessMap: t.orm, metalness: 1, emissive: 0xffffff, emissiveMap: t.emissiveMap, emissiveIntensity: g ? 1.5 : 1.9, normalScale: new THREE.Vector2(g ? .5 : 1, g ? .5 : 1), envMapIntensity: g ? 1.25 : 1 }, [1 / 6, 1 / 6.4]);
      m.color.copy(src.color); return hook(m, { facade: st });
    },
    roof: () => keep('roof', () => pbr(ground.roof(), { color: 0x8a8a8a }, [1 / 4, 1 / 4])),
    get grass() { return keep('grass', () => hook(pbr(ground.grass(), {}), { world: 1 / 4, macro: 1 })) },
    get sand() { return keep('sand', () => hook(pbr(ground.sand(), {}), { world: 1 / 4, macro: 1 })) },
    get water() { return keep('water', () => { U.uWaterN.value = ground.waterN(); return hook(new THREE.MeshStandardMaterial({ color: 0x1c5f78, roughness: .07, metalness: 0, envMapIntensity: 1.5 }), { water: 1 }) }) },
    metal: hex => keep('m' + hex, () => new THREE.MeshStandardMaterial({ color: hex, roughness: .32, metalness: 1 })),
    carPaint: hex => keep('c' + hex, () => new THREE.MeshPhysicalMaterial({ color: hex, roughness: .42, metalness: .55, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.2 })),
    get glass() { return keep('glass', () => new THREE.MeshPhysicalMaterial({ color: 0x18242c, roughness: .03, metalness: 0, specularIntensity: 1, ior: 1.52, clearcoat: 1, clearcoatRoughness: 0, transparent: true, opacity: .82, envMapIntensity: 1.6 })) },
  };

  /* ---------- cielo ---------- */
  const SU = {
    uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uGround: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() }, uMoonDir: { value: new THREE.Vector3(0, 1, 0) },
    uCloudLit: { value: new THREE.Color() }, uCloudDark: { value: new THREE.Color() }, uNight: { value: 0 }, uTime: { value: 0 }, uCover: { value: .5 }, uEnv: { value: 0 }, uSunI: { value: 1 }, uDusk: { value: 0 },
  };
  const skyMat = new THREE.ShaderMaterial({
    uniforms: SU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=vec4(p.xy,p.w*.99999,p.w); }`,
    fragmentShader: `uniform vec3 uTop,uHor,uGround,uSunDir,uSunCol,uMoonDir,uCloudLit,uCloudDark; uniform float uNight,uTime,uCover,uEnv,uSunI,uDusk; varying vec3 vDir;
${GL_NOISE}
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<${Q === 0 ? 4 : 6};i++){ s+=a*gNoise(p); p=p*2.03+vec2(17.3,9.1); a*=.5; } return s; }
float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
void main(){
  vec3 d=normalize(vDir); float h=d.y, sd=max(dot(d,uSunDir),0.), md=max(dot(d,uMoonDir),0.);
  float t=pow(clamp(h,0.,1.),.42); vec3 col=mix(uHor,uTop,t);
  col=mix(col,uHor*1.06,exp(-max(h,0.)*14.)*.55);                                   // bruma del horizonte
  col+=uSunCol*uSunI*(pow(sd,5.)*.16*uDusk*exp(-max(h,0.)*3.)+pow(sd,28.)*.22+pow(sd,300.)*.6); // halo solar
  if(uNight>.01&&h>0.){ vec3 p=d*150.; vec3 c=floor(p); float s=h3(c); vec3 f=fract(p)-.5; float tw=.75+.25*sin(uTime*2.+s*90.);
    col+=vec3(.9,.95,1.)*smoothstep(.2,0.,length(f))*step(.9,s)*(s-.88)*14.*tw*uNight*smoothstep(0.,.25,h); }
  float moon=smoothstep(.99962,.99974,md); vec3 mc=vec3(.95,.97,1.)*(1.6-.5*gNoise(d.xz*90.+d.y*40.));
  col+=(mc*moon+vec3(.5,.6,.85)*(pow(md,900.)*.35+pow(md,40.)*.06))*uNight;
  float dens=0.;
  if(h>.0){ vec2 uv=d.xz/(h+.14)*1.25+uTime*vec2(.0045,.0018); float n=fbm(uv), n2=fbm(uv+normalize(uSunDir.xz+uMoonDir.xz*uNight+1e-4)*.22);
    dens=smoothstep(uCover,uCover+.3,n)*smoothstep(0.,.16,h); float lit=clamp(.55+(n-n2)*3.2,0.,1.)*(1.-.45*smoothstep(uCover+.1,uCover+.5,n));
    vec3 cc=mix(uCloudDark,uCloudLit,lit)+uSunCol*uSunI*pow(sd,9.)*.35*(1.-dens*.6)+vec3(.35,.42,.6)*pow(md,30.)*.4*uNight;
    col=mix(col,cc,dens*.94); }
  col+=uSunCol*uSunI*smoothstep(.99972,.9999,sd)*mix(60.,5.,uEnv)*(1.-dens)*step(0.,h+.01);   // disco solar (HDR)
  if(h<0.) col=mix(mix(uHor,uGround,uEnv),col,smoothstep(-.03,0.,h)*(1.-uEnv)+0.);
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
  const skyGeo = new THREE.BoxGeometry(2, 2, 2), skyMesh = new THREE.Mesh(skyGeo, skyMat); skyMesh.frustumCulled = false; skyMesh.renderOrder = 900; skyMesh.name = 'cielo'; scene.add(skyMesh);
  const envScene = new THREE.Scene(), envSky = new THREE.Mesh(skyGeo, skyMat); envSky.frustumCulled = false; envScene.add(envSky);
  const pmrem = new THREE.PMREMGenerator(renderer); let envRT = null, envHour = -99, envT = 99, envDirty = true;
  function refreshEnv() {
    SU.uEnv.value = 1; let rt = null;
    try { rt = pmrem.fromScene(envScene, 0, .1, 10) } catch (e) { console.warn('gfx: PMREM', e) }
    SU.uEnv.value = 0; if (!rt) return;
    scene.environment = rt.texture; if (envRT) envRT.dispose(); envRT = rt; envHour = hour; envT = 0; envDirty = false;
  }

  /* ---------- luces ---------- */
  const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x554a44, .5), sun = new THREE.DirectionalLight(0xfff1dd, 3); scene.add(hemi, sun, sun.target);
  const SH = Q === 2 ? { ext: 120, size: 4096 } : { ext: 90, size: 2048 };
  if (Q > 0) { sun.castShadow = true; const s = sun.shadow; s.mapSize.set(SH.size, SH.size); const c = s.camera; c.left = c.bottom = -SH.ext; c.right = c.top = SH.ext; c.near = 10; c.far = 1100; c.updateProjectionMatrix(); s.bias = -.00035; s.normalBias = .12 }

  /* ---------- postproceso ---------- */
  let composer = null, bloom = null, grade = null, fxaa = null;
  const GU = { tDiffuse: { value: null }, uExposure: { value: 1 }, uSat: { value: 1 }, uVig: { value: .32 }, uTime: { value: 0 }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uContrast: { value: 1.06 } };
  if (canPost) try {
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: Q === 2 ? 4 : 0 });
    composer = new A.EffectComposer(renderer, rt); composer.setPixelRatio(PR); composer.setSize(innerWidth, innerHeight);
    composer.addPass(new A.RenderPass(scene, camera));
    if (A.UnrealBloomPass) try { bloom = new A.UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), .28, .55, 1.05); composer.addPass(bloom) } catch (e) { console.warn('gfx: bloom', e); bloom = null }
    grade = new A.ShaderPass({
      uniforms: GU,
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      // ACES (ajuste de S. Hill, el mismo de three.js) + sRGB + saturación + contraste + viñeteo + grano antibandas
      fragmentShader: `uniform sampler2D tDiffuse; uniform float uExposure,uSat,uVig,uTime,uContrast; uniform vec3 uTint; varying vec2 vUv;
vec3 fit(vec3 v){ vec3 a=v*(v+.0245786)-.000090537; vec3 b=v*(.983729*v+.4329510)+.238081; return a/b; }
vec3 aces(vec3 c){ const mat3 I=mat3(vec3(.59719,.07600,.02840),vec3(.35458,.90834,.13383),vec3(.04823,.01566,.83777)); const mat3 O=mat3(vec3(1.60475,-.10208,-.00327),vec3(-.53108,1.10813,-.07276),vec3(-.07367,-.00605,1.07602)); return clamp(O*fit(I*(c*uExposure/.6)),0.,1.); }
float hh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
void main(){ vec3 c=max(texture2D(tDiffuse,vUv).rgb,0.)*uTint; c=aces(c);
  c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
  float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,uSat); c=clamp((c-.5)*uContrast+.5,0.,1.);
  vec2 q=vUv-.5; c*=1.-uVig*smoothstep(.25,.95,dot(q,q)*2.2); c+=(hh(gl_FragCoord.xy+fract(uTime)*61.)-.5)/200.;
  gl_FragColor=vec4(c,1.); }`,
    }); composer.addPass(grade);
    let aa = false;
    if (A.SMAAPass) try { composer.addPass(new A.SMAAPass(size.x, size.y)); aa = true } catch (e) { console.warn('gfx: SMAA', e) }
    if (!aa && A.FXAAShader) try { fxaa = new A.ShaderPass(A.FXAAShader); fxaa.material.uniforms.resolution.value.set(1 / size.x, 1 / size.y); composer.addPass(fxaa) } catch (e) { console.warn('gfx: FXAA', e); fxaa = null }
  } catch (e) { console.warn('gfx: sin postproceso', e); composer = null; grade = null; bloom = null }

  /* ---------- estado y ciclo día/noche ---------- */
  const nightMeshes = new Set(), C = n => new THREE.Color(n), tmp = new THREE.Color(), tmp2 = new THREE.Color();
  let skyDef = null, skyC = null, hour = 12, night = 0, lampK = -1, time = 0, sat = 1, satT = 1, wetV = 0, lampTry = 0, lampT = 0;
  const sunDir = new THREE.Vector3(.4, .8, .45).normalize(), moonDir = new THREE.Vector3(-.4, .6, -.3).normalize(), lightDir = new THREE.Vector3(.4, .8, .45).normalize(), shDir = new THREE.Vector3(), vR = new THREE.Vector3(), vU = new THREE.Vector3(), vC = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const SUN_LOW = C(0xff6a2a), SUN_MID = C(0xffd2a0), SUN_HI = C(0xfff3e2), MOON = C(0x9fb6ff), PINK = C(0xffb0a0), WHITE = C(0xffffff), MAUVE = new THREE.Color(.3, .25, .34);
  function setSky(s) { skyDef = s && s.day ? s : { day: ['#3f86dc', '#bcdcff'], dusk: ['#3b2a6b', '#ff9a6b'], night: ['#050714', '#141a3c'] }; skyC = {}; for (const k of ['day', 'dusk', 'night']) skyC[k] = [C(skyDef[k][0]), C(skyDef[k][1])]; envDirty = true }
  setSky(null);
  const SR = 6.25, SS = 19.75; // amanecer y ocaso (verano: es el mes del Orgullo)
  function setTime(h) {
    hour = h = ((h % 24) + 24) % 24; let alt, az;
    if (h >= SR && h < SS) { const t = (h - SR) / (SS - SR); alt = Math.sin(Math.PI * t) * 62; az = Math.PI * t } else { const t = ((h - SS + 24) % 24) / (24 - SS + SR); alt = -Math.sin(Math.PI * t) * 42; az = Math.PI * (1 + t) }
    const ca = Math.cos(alt * DEG); sunDir.set(Math.cos(az) * ca, Math.sin(alt * DEG), Math.sin(az) * ca * .75 + .3 * ca).normalize();
    const tn = ((h - SS + 24) % 24) / (24 - SS + SR), ma = (24 + 22 * Math.sin(Math.PI * clamp(tn))) * DEG, mz = Math.PI * (.15 + .7 * clamp(tn));
    moonDir.set(-Math.cos(mz) * Math.cos(ma), Math.sin(ma), -.45 * Math.cos(ma) - .2).normalize();
    const dayW = sstep(-1, 24, alt), nightW = sstep(-2, -13, alt), duskW = 1 - dayW - nightW;
    night = sstep(8, -6, alt);
    const addS = (o, c, k) => { o.r += c.r * k; o.g += c.g * k; o.b += c.b * k; return o };
    const mix3 = (i, out) => addS(addS(addS(out.setRGB(0, 0, 0), skyC.day[i], dayW), skyC.dusk[i], duskW), skyC.night[i], nightW);
    mix3(0, SU.uTop.value); mix3(1, SU.uHor.value);
    if (alt > 10) tmp.copy(SUN_MID).lerp(SUN_HI, sstep(10, 32, alt)); else tmp.copy(SUN_LOW).lerp(SUN_MID, sstep(-1, 10, alt));
    const sunI = sstep(-3, 9, alt), moonK = sstep(-5, -12, alt);
    SU.uSunCol.value.copy(tmp); SU.uSunI.value = sstep(-6, 2, alt); SU.uSunDir.value.copy(sunDir); SU.uMoonDir.value.copy(moonDir); SU.uNight.value = nightW; SU.uDusk.value = .35 + duskW * 1.6;
    addS(addS(SU.uCloudLit.value.setRGB(1.02, 1.02, 1.02).multiplyScalar(dayW), tmp2.copy(tmp).lerp(PINK, .35), duskW * 1.05), tmp2.setRGB(.085, .1, .16), nightW);
    addS(addS(SU.uCloudDark.value.setRGB(.6, .66, .76).multiplyScalar(dayW), tmp2.copy(SU.uTop.value).lerp(MAUVE, .6), duskW), tmp2.setRGB(.022, .028, .05), nightW);
    SU.uGround.value.setRGB(.32, .3, .28).multiplyScalar(.25 + .75 * dayW + .4 * duskW).lerp(SU.uHor.value, .25);
    scene.fog.color.copy(SU.uHor.value); scene.background.copy(SU.uHor.value); scene.fog.density = .0015 + duskW * .0004;
    // luz directa: sol o luna (nunca los dos); la dirección de sombra se limita para no alargarla al infinito
    if (sunI > .012) { lightDir.copy(sunDir); sun.color.copy(tmp); sun.intensity = 5.2 * sunI } else { lightDir.copy(moonDir); sun.color.copy(MOON); sun.intensity = .55 * moonK }
    if (lightDir.y < .17) { lightDir.y = .17; lightDir.normalize() }
    hemi.color.copy(SU.uTop.value).lerp(SU.uHor.value, .6).lerp(WHITE, .35 * (1 - nightW)); hemi.groundColor.setRGB(.5, .46, .41).multiplyScalar(.15 + .85 * dayW + .45 * duskW); hemi.intensity = .45 * dayW + .5 * duskW + 1.7 * nightW;
    const expo = .74 * dayW + .9 * duskW + 1.3 * nightW; GU.uExposure.value = expo; if (!composer) renderer.toneMappingExposure = expo;
    GU.uTint.value.set(1 + duskW * .04, 1, 1 - duskW * .03 + nightW * .06); GU.uVig.value = .3 + .12 * nightW;
    if (bloom) { bloom.strength = .2 + .3 * night; bloom.threshold = 1.1 - .25 * night }
    const lk = sstep(.08, .45, night);
    if (Math.abs(lk - lampK) > .004 || (lk === 0) !== (lampK === 0)) {
      lampK = lk; const late = h < 5.5 ? .45 : h > 22.5 ? lerp(1, .45, (h - 22.5) / 7) : 1;
      U.uLit.value = lk * .55 * late; U.uLamp.value.z = lk;
      nightMeshes.forEach(m => { const mm = m.material; if (Array.isArray(mm)) mm.forEach(x => { if (x && 'emissiveIntensity' in x) x.emissiveIntensity = lk * 2.6 }); else if (mm && 'emissiveIntensity' in mm) mm.emissiveIntensity = lk * 2.6 });
    }
    if (Math.abs(hour - envHour) > (Q === 0 ? .5 : .16) && Math.abs(hour - envHour) < 23.5) envDirty = true;
    return { night };
  }
  // deduce la retícula de farolas a partir de la malla instanciada de bombillas del motor
  function findLamps() {
    for (const m of nightMeshes) {
      if (!m.isInstancedMesh || m.count < 16) continue; const a = m.instanceMatrix.array, n = Math.min(m.count, 96);
      const ok = (o, c) => { for (let k = 0; k < n; k++) if (Math.abs(Math.abs((((a[k * 16 + o] - c + 37) % 74) + 74) % 74 - 37) - 27) > .6) return false; return true };
      let cx = null, cz = null; for (const s of [27, -27]) { if (cx === null && ok(12, a[12] + s)) cx = a[12] + s; if (cz === null && ok(14, a[14] + s)) cz = a[14] + s }
      if (cx !== null && cz !== null) { U.uLamp.value.x = cx; U.uLamp.value.y = cz; U.uLamp.value.w = 1; return true }
    }
    return false;
  }
  let shInit = false;
  function update(dt, focus) {
    time += dt; SU.uTime.value = time; U.uTime.value = time; GU.uTime.value = time; envT += dt;
    if (Math.abs(sat - satT) > .001) { sat += (satT - sat) * Math.min(1, dt * 2.2); GU.uSat.value = sat; if (!grade) canvas.style.filter = sat < .985 ? 'saturate(' + sat.toFixed(2) + ')' : '' }
    if (U.uLamp.value.w < .5 && lampTry < 12 && (lampT -= dt) <= 0) { lampT = 1; lampTry++; findLamps() }
    // sombra: la dirección se actualiza a saltos pequeños y el centro se ajusta al téxel (sin parpadeo)
    if (!shInit || shDir.angleTo(lightDir) > .3 * DEG) { shDir.copy(lightDir); shInit = true }
    const f = focus || vC.set(0, 0, 0); vR.crossVectors(UP, shDir).normalize(); vU.crossVectors(shDir, vR);
    const tx = 2 * SH.ext / SH.size, a = Math.round(f.dot(vR) / tx) * tx, b = Math.round(f.dot(vU) / tx) * tx, c = Math.round(f.dot(shDir) / 8) * 8;
    vC.set(0, 0, 0).addScaledVector(vR, a).addScaledVector(vU, b).addScaledVector(shDir, c);
    sun.target.position.copy(vC); sun.position.copy(vC).addScaledVector(shDir, 520); sun.target.updateMatrixWorld();
    if (envDirty && (envT > (Q === 0 ? 6 : 2.5) || !envRT)) refreshEnv();
  }
  function resize() {
    const w = innerWidth, h = innerHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
    if (composer) { composer.setSize(w, h); if (fxaa) fxaa.material.uniforms.resolution.value.set(1 / (w * PR), 1 / (h * PR)) }
  }
  setTime(12);
  return {
    renderer, scene, camera, composer, nightMeshes, mats, setSky, setTime, update, resize,
    render() { if (composer) composer.render(); else renderer.render(scene, camera) },
    setSaturation(s) { satT = clamp(+s || 0) },
    wet(v) { wetV = clamp(+v || 0); U.uWet.value = wetV; SU.uCover.value = lerp(.5, .3, wetV); envDirty = true },
    // extras (no los usa el motor): calidad efectiva y luces, para depurar
    info: { quality, post: !!composer, bloom: !!bloom, shadows: Q > 0, pixelRatio: PR, texSize: TS }, lights: { sun, hemi },
  };
}
