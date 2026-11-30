// Gráficos de reserva (misma API que graficos.js, sin postproceso). Se usa si graficos.js falla al cargar.
export const ADDONS = [];
export async function createGraphics(THREE, { canvas, quality }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: quality !== 'low', powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, quality === 'low' ? 1.25 : 2)); renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, .3, 1600);
  const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x554a44, 1.1), sun = new THREE.DirectionalLight(0xfff1dd, 2.2); scene.add(hemi, sun, sun.target);
  scene.fog = new THREE.Fog(0xbfd9f2, 180, 900); scene.background = new THREE.Color(0x8ec5ff);
  let sky = { day: ['#4a90e2', '#bfe0ff'], dusk: ['#3b2a6b', '#ff9a6b'], night: ['#060818', '#1b1f4a'] };
  const cache = new Map(), std = (k, o) => cache.get(k) || cache.set(k, new THREE.MeshStandardMaterial(o)).get(k);
  const nightMeshes = new Set(); let night = 0; const c1 = new THREE.Color(), c2 = new THREE.Color();
  const mats = {
    asphalt: std('a', { color: 0x3a3d45, roughness: .95 }), grass: std('g', { color: 0x6aa84f, roughness: 1 }), sand: std('s', { color: 0xe8d7a8, roughness: 1 }),
    water: std('w', { color: 0x2f7fb5, roughness: .15, metalness: .4 }), glass: std('gl', { color: 0x8fb7d9, roughness: .1, metalness: .6 }),
    sidewalk: c => std('sw' + c, { color: c, roughness: .9 }), facade: (c, s) => std('f' + c + s, { color: c, roughness: s === 'glass' ? .2 : .85, metalness: s === 'glass' ? .5 : 0 }),
    facadeClone: m => m.clone(), roof: () => std('r', { color: 0x777777, roughness: .9 }), metal: c => std('m' + c, { color: c, roughness: .4, metalness: .8 }), carPaint: c => std('c' + c, { color: c, roughness: .3, metalness: .4 }),
  };
  return {
    renderer, scene, camera, composer: null, mats, nightMeshes,
    setSky(s) { if (s) sky = s }, setSaturation() { }, wet() { },
    setTime(h) {
      const a = (h - 6) / 24 * Math.PI * 2, el = Math.sin(a); night = Math.max(0, Math.min(1, .5 - el * 2.2));
      const dusk = Math.max(0, 1 - Math.abs(el) * 3.5) * (1 - night * .6);
      c1.set(sky.day[1]).lerp(c2.set(sky.dusk[1]), dusk).lerp(c2.set(sky.night[1]), night); scene.background.copy(c1); scene.fog.color.copy(c1);
      sun.intensity = 2.4 * Math.max(0, el) + .05; hemi.intensity = .35 + .8 * (1 - night); this._dir = [Math.cos(a) * .6, Math.max(.15, el), .5];
      nightMeshes.forEach(m => { if (m.material && 'emissiveIntensity' in m.material) m.material.emissiveIntensity = night * 1.6 });
      return { night };
    },
    update(dt, f) { const d = this._dir || [.4, 1, .5]; sun.position.set(f.x + d[0] * 200, d[1] * 200, f.z + d[2] * 200); sun.target.position.copy(f) },
    render() { renderer.render(scene, camera) },
    resize() { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix() },
  };
}
