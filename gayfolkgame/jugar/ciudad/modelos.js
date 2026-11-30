// modelos.js — personajes humanos con esqueleto y animaciones (GLB, CC0 de Quaternius; ver modelos/LICENCIAS.md).
// Sin efectos al importar: todo se carga en loadModels().
//
// Familias (rig): 'h' hombres modulares · 'm' mujeres modulares (low-poly estilizado, colores planos por ranura)
//                 'uh' / 'um' cuerpos «universal» con textura (más detalle; ropa pintada por shader con opts.outfit).
// Cada GLB trae las mallas «Part_Head/Body/Legs/Feet» (o Body/Eyes/Brows/Hair_x/Beard en uh/um) sobre el esqueleto
// común de su familia; las animaciones van aparte en anim_<rig>.glb y valen para toda la familia.
// GLB estándar sin extensiones: NO hace falta decodificador Draco ni Meshopt.
// Ya vienen en metros, con el origen en los pies y mirando a +Z.
//
// Animaciones (actions): idle, idleAlerta, talk, walk, walkFormal, run, sprint, jump (despegue), fall (en el aire, bucle),
//   land (aterrizaje), dance, sit, sitTalk, sitDown, standUp, drive, crouch, crouchWalk, punch, hit, death, push,
//   swim, swimIdle, interact, pickup, roll. Todas «en el sitio» (sin desplazamiento de raíz).
//
// Variedad con pocas mallas: opts.mix (cabeza/cuerpo/piernas/pies de otro modelo de la familia), opts.colors
// (piel, pelo, prendas), opts.height, opts.build (ancho/fondo/cabeza) y, en uh/um, opts.hair / opts.beard / opts.outfit.

export const MODELS = [
  // hombres (rig h)
  { id: 'h_casual', file: 'h_casual.glb', rig: 'h', gender: 'm', tags: ['casual', 'camiseta', 'pantalon-corto', 'joven'] },
  { id: 'h_casual2', file: 'h_casual2.glb', rig: 'h', gender: 'm', tags: ['casual', 'jersey', 'vaqueros', 'barba'] },
  { id: 'h_traje', file: 'h_traje.glb', rig: 'h', gender: 'm', tags: ['traje', 'formal', 'corbata', 'oficina'] },
  { id: 'h_punk', file: 'h_punk.glb', rig: 'h', gender: 'm', tags: ['punk', 'cresta', 'chaleco', 'noche'] },
  { id: 'h_playa', file: 'h_playa.glb', rig: 'h', gender: 'm', tags: ['playa', 'sin-camiseta', 'banador', 'verano'] },
  { id: 'h_obrero', file: 'h_obrero.glb', rig: 'h', gender: 'm', tags: ['obrero', 'casco', 'chaleco', 'bigote'] },
  { id: 'h_granjero', file: 'h_granjero.glb', rig: 'h', gender: 'm', tags: ['granjero', 'sombrero', 'peto', 'rural'] },
  { id: 'h_aventurero', file: 'h_aventurero.glb', rig: 'h', gender: 'm', tags: ['aventurero', 'mochila', 'turista', 'explorador'] },
  // mujeres (rig m)
  { id: 'm_casual', file: 'm_casual.glb', rig: 'm', gender: 'f', tags: ['casual', 'camiseta', 'vaqueros', 'joven'] },
  { id: 'm_traje', file: 'm_traje.glb', rig: 'm', gender: 'f', tags: ['traje', 'formal', 'oficina'] },
  { id: 'm_formal', file: 'm_formal.glb', rig: 'm', gender: 'f', tags: ['vestido', 'fiesta', 'elegante', 'noche'] },
  { id: 'm_punk', file: 'm_punk.glb', rig: 'm', gender: 'f', tags: ['punk', 'cresta', 'botas', 'noche'] },
  { id: 'm_obrera', file: 'm_obrera.glb', rig: 'm', gender: 'f', tags: ['obrera', 'casco', 'chaleco'] },
  { id: 'm_aventurera', file: 'm_aventurera.glb', rig: 'm', gender: 'f', tags: ['aventurera', 'turista', 'exploradora', 'botas'] },
  { id: 'm_bruja', file: 'm_bruja.glb', rig: 'm', gender: 'f', tags: ['bruja', 'sombrero', 'drag', 'fiesta', 'fantasia'] },
  // cuerpos «universal» con textura (rig uh/um): más detalle; la ropa va pintada por shader (opts.outfit)
  { id: 'u_hombre', file: 'u_hombre.glb', rig: 'uh', gender: 'm', tags: ['realista', 'musculoso', 'playa', 'desfile', 'textura'], hairs: ['raya', 'rapado'], beard: true },
  { id: 'u_mujer', file: 'u_mujer.glb', rig: 'um', gender: 'f', tags: ['realista', 'atletica', 'playa', 'desfile', 'textura'], hairs: ['largo', 'monos', 'rapado'] },
];

// Altura natural (m) de cada familia con la escala 1 del GLB (suelo a coronilla, sin sombrero).
const RIG_HEIGHT = { h: 1.8, m: 1.72, uh: 1.8, um: 1.72 };
// Huesos de anclaje por familia.
const ANCHOR_BONES = {
  h: { head: 'Head', back: 'Chest', handL: 'Hand_L', handR: 'Hand_R', hips: 'Hips' },
  m: { head: 'Head', back: 'Chest', handL: 'Hand_L', handR: 'Hand_R', hips: 'Hips' },
  uh: { head: 'Head', back: 'spine_03', handL: 'hand_l', handR: 'hand_r', hips: 'pelvis' },
  um: { head: 'Head', back: 'spine_03', handL: 'hand_l', handR: 'hand_r', hips: 'pelvis' },
};
// Clips que se reproducen una sola vez y se quedan en el último fotograma.
const ONCE = new Set(['jump', 'land', 'sitDown', 'standUp', 'punch', 'hit', 'death', 'interact', 'pickup', 'roll']);
// Ranuras de color que entiende setColors (las secundarias —top2, bottom2…— solo cambian si se piden).
export const COLOR_SLOTS = ['skin', 'hair', 'brows', 'beard', 'top', 'top2', 'top3', 'bottom', 'bottom2', 'bottom3', 'shoes', 'shoes2', 'hat', 'hat2', 'bag', 'bag2', 'detail', 'eyes'];


// --- Ropa pintada por shader para los cuerpos «universal» (medidas en metros, pose de reposo en T) ---
const U_DIM = {
  uh: { crotch: 0.86, waist: 1.05, chest: 1.3, neck: 1.5, sh: 0.2, elbow: 0.46, wrist: 0.7, knee: 0.54, ankle: 0.09 },
  um: { crotch: 0.82, waist: 1.0, chest: 1.215, neck: 1.435, sh: 0.145, elbow: 0.38, wrist: 0.62, knee: 0.52, ankle: 0.075 },
};
/** Prendas disponibles en opts.outfit = {top, bottom, shoes} (solo rig uh/um). */
export const OUTFITS = {
  top: ['ninguno', 'banda', 'crop', 'tirantes', 'camiseta', 'manga-larga'],
  bottom: ['slip', 'mini', 'corto', 'bermuda', 'largo'],
  shoes: ['descalzo', 'zapatillas', 'botas'],
};
function _outfitParams(rig, o) {
  const d = U_DIM[rig];
  let top = o.top || 'camiseta';
  if (rig === 'um' && top === 'ninguno') top = 'banda';      // el cuerpo femenino siempre lleva al menos una banda
  const T = {
    ninguno: [0, 0, 0, 0],
    banda: [d.chest - 0.085, d.chest + 0.075, d.sh - 0.01, 1, 1],
    crop: [d.waist + 0.13, d.neck - 0.03, d.sh + 0.07, 1],
    tirantes: [d.waist - 0.05, d.neck - 0.09, d.sh - 0.035, 1],
    camiseta: [d.waist - 0.07, d.neck - 0.02, (d.sh + d.elbow) / 2 + 0.03, 1],
    'manga-larga': [d.waist - 0.07, d.neck - 0.02, d.wrist - 0.01, 1],
  }[top] || [0, 0, 0, 0];
  const B = {
    slip: [d.crotch - 0.045, d.waist - 0.1, 1],
    mini: [d.crotch - 0.1, d.waist - 0.06, 1],
    corto: [d.knee + 0.14, d.waist - 0.04, 1],
    bermuda: [d.knee + 0.02, d.waist - 0.04, 1],
    largo: [d.ankle + 0.015, d.waist - 0.04, 1],
  }[o.bottom || 'corto'] || [0, 0, 0];
  const S = { descalzo: [0, 0], zapatillas: [d.ankle + 0.035, 1], botas: [d.ankle + 0.22, 1] }[o.shoes || 'zapatillas'] || [0, 0];
  return { T, B, S, flat: top === 'banda' ? 1 : 0 };
}
function _clothMaterial(THREE, mat, rig, outfit, gain) {
  const p = _outfitParams(rig, outfit || {});
  const u = {
    uTopC: { value: new THREE.Color('#f4f4f0') }, uBotC: { value: new THREE.Color('#2f4a7a') }, uShoeC: { value: new THREE.Color('#22252b') },
    uTopP: { value: new THREE.Vector4(p.T[0], p.T[1], p.T[2], p.T[3]) }, uBotP: { value: new THREE.Vector3(p.B[0], p.B[1], p.B[2]) },
    uShoeP: { value: new THREE.Vector2(p.S[0], p.S[1]) }, uGain: { value: gain }, uFlat: { value: p.flat },
  };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = 'varying vec3 vRest;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvRest = position;');
    sh.fragmentShader = 'varying vec3 vRest;\nuniform vec3 uTopC, uBotC, uShoeC, uBotP;\nuniform vec4 uTopP;\nuniform vec2 uShoeP;\nuniform float uGain, uFlat;\n' +
      sh.fragmentShader.replace('#include <map_fragment>', `
      #ifdef USE_MAP
        vec4 tx = texture2D( map, vMapUv );
      #else
        vec4 tx = vec4( 1.0 );
      #endif
      float ax = abs( vRest.x ); float e = 0.0035;
      vec3 shd = mix( vec3( 1.0 ), vec3( dot( tx.rgb, vec3( 0.3, 0.59, 0.11 ) ) * uGain ), 0.5 );
      vec3 col = diffuse * tx.rgb;
      float neck = uTopP.y + mix( 0.2 * smoothstep( 0.0, 0.16, ax ) - 0.035, 0.0, uFlat );
      float top = uTopP.w * smoothstep( uTopP.x - e, uTopP.x + e, vRest.y ) * ( 1.0 - smoothstep( neck - e, neck + e, vRest.y ) ) * ( 1.0 - smoothstep( uTopP.z - e, uTopP.z + e, ax ) );
      float bot = uBotP.z * smoothstep( uBotP.x - e, uBotP.x + e, vRest.y ) * ( 1.0 - smoothstep( uBotP.y - e, uBotP.y + e, vRest.y ) );
      float shoe = uShoeP.y * ( 1.0 - smoothstep( uShoeP.x - e, uShoeP.x + e, vRest.y ) );
      col = mix( col, uBotC * shd, bot );
      col = mix( col, uTopC * shd, top );
      col = mix( col, uShoeC * shd, shoe );
      diffuseColor.rgb = col;`);
  };
  mat.customProgramCacheKey = () => 'gayfolk-ropa-pintada';
  mat.needsUpdate = true;
  return u;
}

const _cache = { models: new Map(), anims: new Map(), promise: new Map() };

function _byId(id) { return MODELS.find((m) => m.id === id); }

function _load(GLTFLoader, url) {
  if (!_cache.promise.has(url)) {
    _cache.promise.set(url, new Promise((res, rej) => new GLTFLoader().load(url, res, undefined, rej)));
  }
  return _cache.promise.get(url);
}

// Nombre de parte de una malla: los nodos de malla se llaman «Part_<Parte>» (GLTFLoader agrupa las multimaterial).
function _partName(o) {
  const n = (o.parent && /^Part_/.test(o.parent.name)) ? o.parent.name : o.name;
  return n.replace(/^Part_/, '');
}

// Ranura de un material a partir de su nombre «ranura__Original».
function _slotOf(mat) {
  const n = mat.name || '';
  const i = n.indexOf('__');
  return i > 0 ? n.slice(0, i) : 'detail';
}

/**
 * Precarga y cachea modelos y animaciones.
 * @param ids (opcional, 5.º argumento) lista de ids a cargar; por defecto todos.
 * onProgress(cargados, total, id)
 */
export async function loadModels(THREE, GLTFLoader, baseUrl, onProgress, ids) {
  const base = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/';
  const list = (ids ? ids.map(_byId).filter(Boolean) : MODELS).filter((m) => !_cache.models.has(m.id));
  const rigs = [...new Set(list.map((m) => m.rig))].filter((r) => !_cache.anims.has(r));
  const total = list.length + rigs.length;
  let done = 0;
  const tick = (id) => { done++; if (onProgress) onProgress(done, total, id); };
  const jobs = [];
  for (const rig of rigs) {
    jobs.push(_load(GLTFLoader, base + 'anim_' + rig + '.glb').then((g) => {
      const clips = {};
      for (const c of g.animations) clips[c.name] = c;
      _cache.anims.set(rig, clips);
      tick('anim_' + rig);
    }));
  }
  for (const m of list) {
    jobs.push(_load(GLTFLoader, base + m.file).then((g) => {
      const parts = {};
      g.scene.traverse((o) => {
        if (o.isSkinnedMesh) {
          // GLTFLoader parte las mallas multimaterial en un Group con hijos: agrupamos por nombre de parte
          const part = _partName(o);
          (parts[part] = parts[part] || []).push(o);
          o.castShadow = true; o.receiveShadow = false;
        }
      });
      g.scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(g.scene);
      _cache.models.set(m.id, { def: m, scene: g.scene, parts, top: box.max.y });
      tick(m.id);
    }));
  }
  await Promise.all(jobs);
  return _cache;
}

/** ¿Está cargado el modelo (y sus animaciones)? */
export function modelReady(id) {
  const m = _cache.models.get(id);
  return !!m && _cache.anims.has(m.def.rig);
}

/**
 * Crea una instancia independiente (esqueleto, materiales y mezclador propios).
 * opts: {
 *   height: 1.8,                      // altura final en metros (por defecto la natural: 1,80 h / 1,72 m)
 *   colors: {skin, hair, top, bottom, shoes, ...},   // igual que setColors
 *   mix: {head, body, legs, feet},    // id de otro modelo DE LA MISMA FAMILIA del que tomar esa parte
 *   build: {width: 1, depth: 1, head: 1},            // complexión: ancho/fondo del cuerpo y tamaño de cabeza
 *   shadows: true
 * }
 * Devuelve { id, group, height, mixer, actions, play(name, fade), update(dt), setColors(c), anchors, current, dispose() }
 */
export function spawnModel(THREE, SkeletonUtils, id, opts = {}) {
  const src = _cache.models.get(id);
  if (!src) throw new Error('modelos.js: modelo no cargado: ' + id);
  const rig = src.def.rig;
  const inner = SkeletonUtils.clone(src.scene);
  const group = new THREE.Group();
  group.name = 'modelo:' + id;
  group.add(inner);

  // --- mallas, huesos y materiales propios ---
  const bones = {};
  let skeleton = null;
  const meshes = [];
  inner.traverse((o) => {
    if (o.isBone) bones[o.name] = o;
    if (o.isSkinnedMesh) { meshes.push(o); skeleton = skeleton || o.skeleton; }
  });
  const partOf = _partName;

  // --- mezcla de partes de otros modelos de la misma familia ---
  if (opts.mix) {
    const alias = { head: 'Head', body: 'Body', legs: 'Legs', feet: 'Feet', backpack: 'Backpack' };
    for (const k of Object.keys(opts.mix)) {
      const other = _cache.models.get(opts.mix[k]);
      const part = alias[k] || k;
      if (!other || other.def.rig !== rig || !other.parts[part]) continue;
      for (let i = meshes.length - 1; i >= 0; i--) {
        if (partOf(meshes[i]) === part) { meshes[i].parent.remove(meshes[i]); meshes.splice(i, 1); }
      }
      const holder = new THREE.Group(); holder.name = 'Part_' + part; inner.add(holder);
      for (const om of other.parts[part]) {
        const sm = new THREE.SkinnedMesh(om.geometry, om.material);
        sm.name = om.name; sm.castShadow = true;
        sm.bind(skeleton, om.bindMatrix);
        holder.add(sm); meshes.push(sm);
      }
    }
  }

  // --- pelo y barba de los cuerpos «universal» ---
  if (src.def.hairs) {
    const hair = opts.hair === undefined ? src.def.hairs[0] : opts.hair;
    for (let i = meshes.length - 1; i >= 0; i--) {
      const pn = partOf(meshes[i]);
      const drop = (pn.startsWith('Hair_') && pn !== 'Hair_' + hair) || (pn === 'Beard' && !opts.beard);
      if (drop) { meshes[i].parent.remove(meshes[i]); meshes.splice(i, 1); }
    }
  }

  const slots = {};   // ranura -> [materiales]
  let cloth = null;   // uniformes de la ropa pintada (rig uh/um)
  const matMap = new Map();
  const sphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.6);
  for (const m of meshes) {
    let mat = matMap.get(m.material);
    if (!mat) {
      mat = m.material.clone();
      mat.userData = Object.assign({}, m.material.userData);
      mat.userData.baseColor = mat.color.clone();
      matMap.set(m.material, mat);
      if (mat.userData.cloth && U_DIM[rig]) cloth = _clothMaterial(THREE, mat, rig, opts.outfit, mat.userData.tintGain || 1);
      const s = _slotOf(mat);
      (slots[s] = slots[s] || []).push(mat);
    }
    m.material = mat;
    m.castShadow = opts.shadows !== false;
    m.frustumCulled = true;
    m.boundingSphere = sphere;      // esfera fija y holgada: evita recalcular por fotograma
    m.boundingBox = null;
  }

  // --- escala y complexión ---
  const natural = RIG_HEIGHT[rig] || 1.8;
  const height = opts.height || natural;
  const s = height / natural;
  const b = opts.build || {};
  inner.scale.set(s * (b.width || 1), s, s * (b.depth || b.width || 1));
  const headBone = bones[ANCHOR_BONES[rig].head];
  if (b.head && headBone) headBone.scale.setScalar(b.head);

  // --- anclajes: Object3D hijos de los huesos, alineados con el personaje en reposo y en metros ---
  inner.updateMatrixWorld(true);
  const anchors = {};
  const q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3();
  for (const [name, boneName] of Object.entries(ANCHOR_BONES[rig])) {
    const bone = bones[boneName];
    if (!bone) continue;
    const a = new THREE.Object3D();
    a.name = 'ancla:' + name;
    bone.matrixWorld.decompose(p, q, sc);
    a.quaternion.copy(q).invert();
    a.scale.set(1 / sc.x, 1 / sc.y, 1 / sc.z);
    bone.add(a);
    anchors[name] = a;
  }

  // --- animación ---
  const mixer = new THREE.AnimationMixer(inner);
  const clips = _cache.anims.get(rig) || {};
  const actions = {};
  for (const [name, clip] of Object.entries(clips)) {
    const a = mixer.clipAction(clip);
    if (ONCE.has(name)) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
    actions[name] = a;
  }

  const api = {
    id, rig, gender: src.def.gender, group, height, mixer, actions, anchors, bones, slots,
    current: null,
    /** Cambia de animación con fundido. Devuelve la acción (o null si no existe). */
    play(name, fade = 0.2) {
      const next = actions[name];
      if (!next) return null;
      if (api.current === name && next.isRunning()) return next;
      const prev = api.current && actions[api.current];
      next.reset();
      next.setEffectiveWeight(1); next.setEffectiveTimeScale(1);
      if (prev && prev !== next && fade > 0) { next.play(); prev.crossFadeTo(next, fade, false); }
      else { if (prev && prev !== next) prev.stop(); next.play(); }
      api.current = name;
      return next;
    },
    update(dt) { mixer.update(dt); },
    /** Tiñe por ranura. Valores: cualquier cosa que acepte THREE.Color; null restaura el color original. */
    setColors(c) {
      if (!c) return api;
      const paint = (k, v, f) => {
        const list = slots[k];
        if (!list) return;
        for (const m of list) {
          if (v == null) m.color.copy(m.userData.baseColor);
          else m.color.set(v).multiplyScalar((f || 1) * (m.map ? (m.userData.tintGain || 1) : 1));
        }
      };
      for (const k of Object.keys(c)) {
        if (cloth && (k === 'top' || k === 'bottom' || k === 'shoes')) {
          if (c[k] != null) cloth[k === 'top' ? 'uTopC' : k === 'bottom' ? 'uBotC' : 'uShoeC'].value.set(c[k]);
          continue;
        }
        paint(k, c[k]);
      }
      // derivados: sombra de barba con la piel; rapado, cejas y barba con el pelo (salvo que se indiquen aparte)
      if (c.skin !== undefined && c.skin2 === undefined) paint('skin2', c.skin, 0.82);
      if (c.hair !== undefined) {
        if (c.hair2 === undefined) paint('hair2', c.hair, 0.7);
        if (c.brows === undefined) paint('brows', c.hair, 0.6);
        if (c.beard === undefined) paint('beard', c.hair, 0.85);
      }
      return api;
    },
    /** Cambia las prendas pintadas (solo rig uh/um): {top, bottom, shoes} con valores de OUTFITS. */
    setOutfit(o) {
      if (!cloth) return api;
      const p = _outfitParams(rig, o || {});
      cloth.uTopP.value.set(p.T[0], p.T[1], p.T[2], p.T[3]); cloth.uBotP.value.set(p.B[0], p.B[1], p.B[2]);
      cloth.uShoeP.value.set(p.S[0], p.S[1]); cloth.uFlat.value = p.flat;
      return api;
    },
    dispose() {
      mixer.stopAllAction(); mixer.uncacheRoot(inner);
      for (const m of matMap.values()) m.dispose();
      if (group.parent) group.parent.remove(group);
    },
  };
  if (opts.colors) api.setColors(opts.colors);
  if (actions.idle) api.play('idle', 0);
  return api;
}
