// premios.js — sistema de premios, bonificaciones y recompensas de GAYFOLK: Pride City.
// Módulo ES puro: sin three, sin DOM, sin reloj propio (el motor pasa `now`) y sin efectos al importar.
// Ético por diseño: solo moneda de juego (purpurina ✦), nada se compra con dinero real, sin azar de pago,
// la racha tiene día de gracia y los ingresos pasivos tienen tope para que nadie sienta que «pierde» por no entrar.
//
// Campos que este módulo usa en el guardado (objeto JSON plano):
//   save.purp, save.xp            ya existentes en el motor
//   save.items   : ['vehiculo:cohete_arcoiris', 'traje:…', 'titulo:…']   premios exclusivos desbloqueados
//   save.trofeos : { id: díaEnQueSeGanó }
//   save.premios : {
//     tz_min   : minutos de desfase horario local (lo fija el motor: -new Date().getTimezoneOffset()); 0 si falta
//     diario   : { ultimo: día del último cobro|null, racha, mejor, gracia_dia: día en que se gastó la gracia|null, hitos:{n:1} }
//     retos    : { dia, prog:{stat:n}, hechos:{id:1}, trio:0|1, cambio:null|0..2 }      // se reinicia al cambiar de día
//     semana   : { sem, prog:{stat:n}, hecho:0|1 }                                       // se reinicia cada lunes
//     stats    : { contadores acumulados de por vida: misiones, oros, sombras, estatuas, km… }
//     misiones : { idMisión: 'oro'|'plata'|'bronce' }   mejor medalla
//     tipos    : { tipoMisión: 1 }                      tipos ya superados (bono de primera vez)
//     vistos   : { 'vehiculo:id' | 'prenda:id' : 1 }    para contar distintos
//     props    : { idLocal: { t: ms del último cobro } }
//     hitos    : { pct: 1 }                             hitos de completado ya cobrados
//     totales  : { estatuas, banderas, museo… }         totales reales del juego (opcional, si no RULES.totales)
//   }

const DIA = 86400000, HORA = 3600000;

export const RULES = {
  version: 1,
  tope_purp: 9999999,
  // Nivel: misma curva que el motor (main.js): xp = 120·(n−1)². Cada subida regala purpurina.
  nivel: { k: 120, max: 30, purp_por_nivel: 50 },
  // Tipos de misión: recompensa base, XP base y tiempo objetivo (par) en segundos.
  misiones: {
    liberar:   { purp: 120, xp: 90,  par_s: 240 },
    reparto:   { purp: 100, xp: 70,  par_s: 180 },
    rescate:   { purp: 140, xp: 90,  par_s: 210 },
    escolta:   { purp: 160, xp: 100, par_s: 270 },
    jefe:      { purp: 400, xp: 220, par_s: 360 },
    coleccion: { purp: 90,  xp: 80,  par_s: 300 },
  },
  // mission.nivel = orden de la ciudad en la historia (1..20): cada ciudad paga un 6 % más que la anterior.
  escala_ciudad: 0.06,
  // Medalla: 100 puntos repartidos en 5 criterios visibles en la pantalla de resumen.
  medalla: {
    puntos: { tiempo: 30, dano: 25, precision: 20, combo: 10, opcionales: 15 },
    tiempo_limite_x: 2,      // 0 puntos de tiempo a partir de 2× el par
    dano_ok: 10, dano_max: 80, // puntos completos hasta 10 de daño, 0 a partir de 80
    combo_ok: 10,
    oro: 80, plata: 55,
    mult: { oro: { purp: 1.5, xp: 1.5 }, plata: { purp: 1.2, xp: 1.25 }, bronce: { purp: 1, xp: 1 } },
  },
  // Bonos de misión (porcentajes sobre la base, se suman entre sí).
  bonos: {
    sin_rasguno:  { purp: 0.25, xp: 0.10 },   // 0 de daño
    contrarreloj: { purp: 0.15, xp: 0.10, x_par: 0.75 },
    punteria:     { purp: 0.10, xp: 0.10, min: 0.9 },
    combo:        { purp: 0.10, xp: 0.05, min: 15 },
    opcional:     { purp_fijo: 20, xp: 0.10 },  // por cada objetivo opcional cumplido
    pleno:        { purp: 0.10, xp: 0.10 },     // todos los opcionales (mínimo 2)
    primera_vez:  { purp_fijo: 100, xp_fijo: 100 }, // primera misión superada de cada tipo
    mejora:       { purp_fijo: 60 },            // repetir y subir de medalla
    racha:        { por_dia: 0.01, max: 0.10 }, // +1 % por día de racha, tope +10 %
    repeticion:   0.4,                          // repetir una misión ya superada paga el 40 %
  },
  // Premios sueltos del mundo abierto (los aplica track()).
  sueltos: {
    sombra:     { purp: 6,    xp: 6 },
    estatua:    { purp: 25,   xp: 40 },
    bandera:    { purp: 15,   xp: 20 },
    museo:      { purp: 30,   xp: 30 },
    barrio:     { purp: 150,  xp: 80 },
    ciudad:     { purp: 1000, xp: 400 },
    ciudad_100: { purp: 1500, xp: 500 },
    adopcion:   { purp: 100,  xp: 150 },
    secundaria: { purp: 80,   xp: 60 },
    caricia:    { purp: 2,    xp: 3 },
    respira:    { purp: 0,    xp: 25 },
  },
  // Calendario diario: ciclo de 7 días; cada semana completa de racha suma un 10 % (tope ×2).
  diario: {
    calendario: [
      { purp: 50 }, { purp: 75 }, { purp: 100, xp: 100 }, { purp: 125 },
      { purp: 150, xp: 150 }, { purp: 200 }, { purp: 400, xp: 300 },
    ],
    semana_x: 0.10, semana_x_max: 2,
    gracia_dias: 1,        // se puede faltar 1 día sin perder la racha…
    gracia_recarga: 7,     // …una vez cada 7 días
    escala_nivel: 0.05, escala_nivel_max: 2,   // los premios diarios y de retos crecen un 5 % por nivel
    hitos: {               // premios de racha, una sola vez
      3:  { purp: 150 },
      7:  { purp: 400, items: ['titulo:constancia'] },
      14: { purp: 800, xp: 400 },
      28: { purp: 2000, xp: 600, items: ['traje:pijama_constancia'] },
    },
  },
  // Retos: 3 diarios (categorías distintas) + 1 semanal, elegidos con semilla = día / semana.
  retos: {
    trio: { purp: 100, xp: 60 },          // por completar los 3 del día
    diarios: [
      { id: 'sombras',     stat: 'sombras',     cat: 'lucha',  n: [10, 15, 20], purp: 70,  xp: 50 },
      { id: 'combo',       stat: 'combo_max',   cat: 'lucha',  n: [8, 10, 12],  purp: 80,  xp: 50, max: true },
      { id: 'sin_dano',    stat: 'sin_dano',    cat: 'lucha',  n: [1],          purp: 100, xp: 60 },
      { id: 'misiones',    stat: 'partidas',    cat: 'mision', n: [2, 3, 4],    purp: 90,  xp: 60 },
      { id: 'oros',        stat: 'oros_dia',    cat: 'mision', n: [1, 2],       purp: 110, xp: 70 },
      { id: 'repartos',    stat: 'repartos',    cat: 'mision', n: [2, 3],       purp: 80,  xp: 50 },
      { id: 'rescates',    stat: 'rescates',    cat: 'mision', n: [1, 2],       purp: 90,  xp: 50 },
      { id: 'escoltas',    stat: 'escoltas',    cat: 'mision', n: [1, 2],       purp: 90,  xp: 50 },
      { id: 'estatuas',    stat: 'estatuas',    cat: 'memoria', n: [2, 3, 4],   purp: 70,  xp: 60 },
      { id: 'banderas',    stat: 'banderas',    cat: 'memoria', n: [3, 5],      purp: 60,  xp: 50 },
      { id: 'museo',       stat: 'museo',       cat: 'memoria', n: [1, 2],      purp: 70,  xp: 50 },
      { id: 'km',          stat: 'km',          cat: 'calle',  n: [3, 5, 8],    purp: 60,  xp: 40 },
      { id: 'secundarias', stat: 'secundarias', cat: 'calle',  n: [2, 3],       purp: 80,  xp: 50 },
      { id: 'vehiculos',   stat: 'subidas',     cat: 'calle',  n: [3, 4],       purp: 50,  xp: 40 },
      { id: 'caricias',    stat: 'caricias',    cat: 'cuidado', n: [3, 5],      purp: 50,  xp: 40 },
      { id: 'respira',     stat: 'respira',     cat: 'cuidado', n: [1],         purp: 50,  xp: 50 },
      { id: 'radio',       stat: 'radio_min',   cat: 'cuidado', n: [5, 10],     purp: 50,  xp: 40 },
      { id: 'look',        stat: 'looks',       cat: 'cuidado', n: [1, 2],      purp: 50,  xp: 40 },
    ],
    semanales: [
      { id: 'sem_misiones', stat: 'partidas',  n: [12, 15], purp: 600, xp: 400 },
      { id: 'sem_sombras',  stat: 'sombras',   n: [80, 100], purp: 600, xp: 400 },
      { id: 'sem_estatuas', stat: 'estatuas',  n: [10, 12], purp: 600, xp: 450 },
      { id: 'sem_km',       stat: 'km',        n: [25, 30], purp: 500, xp: 350 },
      { id: 'sem_oros',     stat: 'oros_dia',  n: [4, 5],   purp: 700, xp: 450 },
      { id: 'sem_retos',    stat: 'retos',     n: [9, 12],  purp: 700, xp: 400 },
    ],
  },
  // Evento semanal rotatorio: ×1,5 de lunes a viernes y ×2 el fin de semana.
  eventos: {
    x_semana: 1.5, x_finde: 2,
    rotacion: [
      { id: 'reparto_brillante',  tipo: 'purp',   ambito: 'reparto' },
      { id: 'memoria_viva',       tipo: 'xp',     ambito: 'estatua' },
      { id: 'rescate_solidario',  tipo: 'purp',   ambito: 'rescate' },
      { id: 'barrios_en_flor',    tipo: 'xp',     ambito: 'liberar' },
      { id: 'caja_llena',         tipo: 'pasivo', ambito: 'propiedades' },
      { id: 'escolta_de_honor',   tipo: 'purp',   ambito: 'escolta' },
      { id: 'patitas_felices',    tipo: 'purp',   ambito: 'adopcion' },
      { id: 'noche_de_jefas',     tipo: 'purp',   ambito: 'jefe' },
      { id: 'banderas_al_viento', tipo: 'xp',     ambito: 'bandera' },
      { id: 'semana_de_retos',    tipo: 'purp',   ambito: 'retos' },
    ],
  },
  // Completado: pesos por categoría (suman 100). Las categorías con total 0 se reparten entre el resto.
  completado: {
    pesos: { misiones: 30, barrios: 20, estatuas: 20, banderas: 8, museo: 7, secundarias: 7, propiedades: 5, adopciones: 3 },
    hitos: [
      { pct: 10,  purp: 500,   xp: 200 },
      { pct: 25,  purp: 1500,  xp: 400 },
      { pct: 50,  purp: 4000,  xp: 800, items: ['titulo:medio_arcoiris'] },
      { pct: 75,  purp: 6000,  xp: 1200, items: ['traje:plumas_carnaval'] },
      { pct: 90,  purp: 8000,  xp: 1600 },
      { pct: 100, purp: 15000, xp: 3000, items: ['vehiculo:unicornio_reaccion', 'traje:traje_espejos', 'titulo:todo_color'] },
    ],
  },
  // Totales orientativos del juego completo (el motor puede fijar los reales en save.premios.totales).
  totales: { misiones: 160, barrios: 110, estatuas: 230, banderas: 200, museo: 100, secundarias: 80, propiedades: 10, adopciones: 20 },
  // Locales comprables: precio, ingreso por hora real y ventaja permanente.
  propiedades: {
    tope_h: 4,   // cada local guarda como mucho 4 horas de caja
    locales: [
      { id: 'bar',        precio: 2000,  hora: 15,  ventaja: { tipo: 'purp', ambito: 'rescate', x: 1.10 } },
      { id: 'libreria',   precio: 3500,  hora: 25,  ventaja: { tipo: 'xp',   ambito: 'estatua', x: 1.10 } },
      { id: 'peluqueria', precio: 5000,  hora: 35,  ventaja: { tipo: 'descuento', ambito: 'ropa', x: 0.85 } },
      { id: 'cafeteria',  precio: 7500,  hora: 50,  ventaja: { tipo: 'purp', ambito: 'reparto', x: 1.10 } },
      { id: 'floristeria', precio: 10000, hora: 70, ventaja: { tipo: 'purp', ambito: 'escolta', x: 1.10 } },
      { id: 'taller',     precio: 14000, hora: 95, ventaja: { tipo: 'descuento', ambito: 'vehiculos', x: 0.85 } },
      { id: 'radio',      precio: 20000, hora: 130, ventaja: { tipo: 'xp',   ambito: 'todo', x: 1.05 } },
      { id: 'galeria',    precio: 28000, hora: 180, ventaja: { tipo: 'xp',   ambito: 'museo', x: 1.20 } },
      { id: 'cabaret',    precio: 40000, hora: 250, ventaja: { tipo: 'purp', ambito: 'jefe', x: 1.10 } },
      { id: 'sala',       precio: 60000, hora: 350, ventaja: { tipo: 'purp', ambito: 'todo', x: 1.05 } },
    ],
  },
  // Trofeos: 60. grado → premio. stat = contador de save.premios.stats; n = umbral ('T:x' = total de la categoría x).
  trofeo_premio: {
    bronce:  { purp: 50,   xp: 50 },
    plata:   { purp: 150,  xp: 120 },
    oro:     { purp: 400,  xp: 300 },
    platino: { purp: 1500, xp: 600 },
  },
  trofeos: [
    ['primer_paso', 'misiones', 1, 'bronce'], ['agenda_llena', 'misiones', 10, 'bronce'], ['sin_descanso', 'misiones', 40, 'plata'],
    ['historia_viva', 'misiones', 100, 'oro'], ['punto_final', 'misiones', 'T:misiones', 'platino'],
    ['primer_oro', 'oros', 1, 'bronce'], ['fiebre_del_oro', 'oros', 10, 'plata'], ['medallero', 'oros', 50, 'oro'], ['oro_macizo', 'oros', 100, 'platino'],
    ['ni_un_rasguno', 'sin_dano', 1, 'bronce'], ['intocable', 'sin_dano', 15, 'oro'],
    ['con_prisa', 'contrarreloj', 1, 'bronce'], ['puntualidad_britanica', 'contrarreloj', 25, 'oro'],
    ['primera_jefa', 'jefes', 1, 'bronce'], ['fin_de_fiesta', 'jefes', 10, 'plata'], ['adios_reinas_del_odio', 'jefes', 20, 'oro'],
    ['primer_brillo', 'sombras', 10, 'bronce'], ['lluvia_de_purpurina', 'sombras', 250, 'plata'], ['tormenta_brillante', 'sombras', 1000, 'oro'], ['ni_una_sombra', 'sombras', 3000, 'platino'],
    ['en_racha', 'combo_max', 10, 'bronce'], ['imparable', 'combo_max', 25, 'oro'],
    ['primer_color', 'barrios', 1, 'bronce'], ['paleta_completa', 'barrios', 10, 'plata'], ['brocha_gorda', 'barrios', 50, 'oro'],
    ['primera_ciudad', 'ciudades', 1, 'plata'], ['gira_europea', 'ciudades', 5, 'plata'], ['media_vuelta', 'ciudades', 10, 'oro'], ['vuelta_al_mundo', 'ciudades', 20, 'platino'],
    ['primer_homenaje', 'estatuas', 1, 'bronce'], ['buena_memoria', 'estatuas', 25, 'plata'], ['enciclopedia', 'estatuas', 100, 'oro'], ['memoria_completa', 'estatuas', 'T:estatuas', 'platino'],
    ['abanderada', 'banderas', 10, 'bronce'], ['todas_las_banderas', 'banderas', 'T:banderas', 'oro'],
    ['visita_guiada', 'museo', 10, 'bronce'], ['conservacion', 'museo', 'T:museo', 'oro'],
    ['amor_a_primera_pata', 'adopciones', 1, 'bronce'], ['familia_numerosa', 'adopciones', 5, 'plata'], ['arca_arcoiris', 'adopciones', 20, 'oro'],
    ['mimos', 'caricias', 50, 'bronce'],
    ['respira', 'respira', 1, 'bronce'], ['calma', 'respira', 10, 'plata'],
    ['paseo', 'km', 10, 'bronce'], ['kilometraje', 'km', 100, 'plata'], ['trotamundos', 'km', 500, 'oro'],
    ['prueba_de_manejo', 'vehiculos', 5, 'bronce'], ['garaje_de_ensueno', 'vehiculos', 15, 'plata'],
    ['a_domicilio', 'repartos', 10, 'bronce'], ['reparto_estelar', 'repartos', 50, 'plata'],
    ['mano_tendida', 'rescates', 10, 'bronce'], ['nadie_se_queda_atras', 'rescates', 40, 'oro'],
    ['fondo_de_armario', 'prendas', 10, 'bronce'], ['icono_de_estilo', 'prendas', 30, 'plata'],
    ['llaves_en_mano', 'propiedades', 1, 'bronce'], ['el_barrio_es_nuestro', 'propiedades', 10, 'oro'],
    ['ahorros', 'purp_total', 10000, 'bronce'], ['lluvia_de_millones', 'purp_total', 250000, 'oro'],
    ['costumbre', 'racha_mejor', 7, 'plata'],
    ['todo_color', 'pct', 100, 'platino'],
  ].map(([id, stat, n, grado]) => ({ id, stat, n, grado })),
  // Premios especiales exclusivos (no se venden): vehículos, trajes y títulos por hitos.
  especiales: [
    ['vehiculo', 'carroza_memoria', 'estatuas', 'T:estatuas'], ['vehiculo', 'cohete_arcoiris', 'ciudades', 20],
    ['vehiculo', 'descapotable_museo', 'museo', 'T:museo'], ['vehiculo', 'furgo_protectora', 'adopciones', 10],
    ['vehiculo', 'patinete_purpurina', 'nivel', 8], ['vehiculo', 'descapotable_rosa', 'nivel', 15],
    ['vehiculo', 'moto_diva', 'oros', 50], ['vehiculo', 'bici_flores', 'retos', 30],
    ['vehiculo', 'tranvia_fiesta', 'ciudades_100', 5], ['vehiculo', 'limusina_local', 'propiedades', 10],
    ['traje', 'chaleco_protectora', 'adopciones', 1], ['traje', 'capa_banderas', 'banderas', 'T:banderas'],
    ['traje', 'traje_oro', 'oros', 100], ['traje', 'chupa_neon', 'nivel', 5], ['traje', 'mono_lentejuelas', 'nivel', 12],
    ['traje', 'frac_gala', 'nivel', 18], ['traje', 'bata_museo', 'museo', 25], ['traje', 'uniforme_reparto', 'repartos', 25],
    ['traje', 'chandal_refugio', 'respira', 10], ['traje', 'mono_mecanico', 'vehiculos', 15],
    ['titulo', 'llave_ciudad', 'ciudades_100', 1], ['titulo', 'memoria_viva', 'estatuas', 'T:estatuas'],
    ['titulo', 'magnate', 'propiedades', 10], ['titulo', 'mecenas', 'purp_total', 250000],
    ['titulo', 'corazon_protectora', 'adopciones', 20], ['titulo', 'leyenda', 'nivel', 20],
    ['titulo', 'puntualidad', 'contrarreloj', 25], ['titulo', 'intocable', 'sin_dano', 15],
    ['titulo', 'trotamundos', 'ciudades', 10], ['titulo', 'azote_sombras', 'sombras', 1000],
  ].map(([tipo, id, stat, n]) => ({ tipo, id, stat, n })),
  // Premios especiales que se entregan por otras vías (racha y completado), para que la interfaz pueda listarlos todos.
  especiales_hito: ['titulo:constancia', 'traje:pijama_constancia', 'titulo:medio_arcoiris', 'traje:plumas_carnaval',
    'vehiculo:unicornio_reaccion', 'traje:traje_espejos', 'titulo:todo_color'],
};

// ───────── utilidades ─────────
const num = (v, d = 0) => { v = +v; return Number.isFinite(v) ? v : d };
const pos = (v, d = 0) => Math.max(0, num(v, d));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ms = now => pos(now instanceof Date ? now.getTime() : now);
const R = Math.round;
function rng(seed) { // mulberry32
  let a = (seed >>> 0) || 1;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
}
function barajar(arr, r) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }

/** Asegura y devuelve save.premios con todos sus campos (idempotente). */
export function ensure(save) {
  if (!save || typeof save !== 'object') throw new TypeError('save debe ser un objeto');
  save.purp = pos(save.purp); save.xp = pos(save.xp);
  if (!Array.isArray(save.items)) save.items = [];
  if (!save.trofeos || typeof save.trofeos !== 'object') save.trofeos = {};
  const p = (save.premios && typeof save.premios === 'object') ? save.premios : (save.premios = {});
  p.tz_min = num(p.tz_min);
  p.diario = Object.assign({ ultimo: null, racha: 0, mejor: 0, gracia_dia: null, hitos: {} }, p.diario);
  p.retos = Object.assign({ dia: -1, prog: {}, hechos: {}, trio: 0, cambio: null }, p.retos);
  p.semana = Object.assign({ sem: -1, prog: {}, hecho: 0 }, p.semana);
  for (const k of ['stats', 'misiones', 'tipos', 'vistos', 'props', 'hitos']) if (!p[k] || typeof p[k] !== 'object') p[k] = {};
  return p;
}
const leer = save => (save && save.premios) || {};

export const dayIndex = (now, tzMin = 0) => Math.floor((ms(now) + num(tzMin) * 60000) / DIA);
export const weekIndex = day => Math.floor((day + 3) / 7);       // semanas de lunes a domingo
const diaSemana = day => (((day + 3) % 7) + 7) % 7;               // 0 = lunes … 6 = domingo
export const levelOf = xp => Math.min(RULES.nivel.max, Math.floor(Math.sqrt(pos(xp) / RULES.nivel.k)) + 1);
export const xpFor = lvl => (lvl - 1) * (lvl - 1) * RULES.nivel.k;
const escalaNivel = save => Math.min(RULES.diario.escala_nivel_max, 1 + RULES.diario.escala_nivel * (levelOf(save && save.xp) - 1));
const total = (save, k) => pos((leer(save).totales || {})[k] ?? RULES.totales[k]);
const umbral = (save, n) => typeof n === 'string' ? Math.max(1, total(save, n.slice(2))) : n;
const premioLimpio = (r, x = 1) => { const o = { purp: R(pos(r && r.purp) * x), xp: R(pos(r && r.xp) * x) }; if (r && r.items) o.items = r.items.slice(); return o };

// ───────── evento semanal ─────────
/** Evento rotatorio de la semana. Determinista: depende solo de la fecha. */
export function weeklyEvent(now, tzMin = 0) {
  const day = dayIndex(now, tzMin), sem = weekIndex(day), E = RULES.eventos;
  const e = E.rotacion[((sem % E.rotacion.length) + E.rotacion.length) % E.rotacion.length];
  const finde = diaSemana(day) >= 5, lunes = sem * 7 - 3;
  return {
    id: e.id, semana: sem, finde,
    bonus: { tipo: e.tipo, x: finde ? E.x_finde : E.x_semana, ambito: e.ambito },
    inicio: lunes * DIA - num(tzMin) * 60000, fin: (lunes + 7) * DIA - num(tzMin) * 60000,
    dias_restantes: lunes + 7 - day,
  };
}
/** Multiplicador del evento para un ámbito ('reparto', 'estatua'…) y tipo ('purp'|'xp'|'pasivo'). 1 si no aplica. */
export function eventMultiplier(evento, ambito, tipo) {
  const b = evento && evento.bonus;
  return b && b.tipo === tipo && b.ambito === ambito ? pos(b.x, 1) || 1 : 1;
}
/** Ventajas permanentes de los locales comprados. */
export function perks(save) {
  const props = leer(save).props || {};
  return RULES.propiedades.locales.filter(l => props[l.id]).map(l => ({ id: l.id, ...l.ventaja }));
}
const perkX = (ventajas, ambito, tipo) => (ventajas || []).reduce((x, v) => v && v.tipo === tipo && (v.ambito === ambito || v.ambito === 'todo') ? x * (pos(v.x, 1) || 1) : x, 1);

// ───────── misiones ─────────
/** Contexto que el motor mezcla en `stats` antes de llamar a missionResult (primera vez, repetición, racha, evento, ventajas). */
export function missionContext(save, mission, now) {
  const p = leer(save), m = mission || {}, tipo = RULES.misiones[m.tipo] ? m.tipo : 'liberar';
  const previa = (p.misiones || {})[m.id] || null;
  return {
    repeticion: !!previa, medalla_previa: previa, primera_vez: !(p.tipos || {})[tipo],
    racha: dailyState(save, now).racha, evento: weeklyEvent(now, p.tz_min), ventajas: perks(save),
  };
}

/**
 * Resultado de una misión. Pura: no toca el guardado.
 * mission: { id, tipo, recompensa?, xp?, par_s?, nivel? (ciudad 1..20), opcionales?: [ids] }
 * stats:   { tiempo_s, dano_recibido, combo_max, precision (0..1), opcionales:{id:bool} } + lo que da missionContext()
 */
export function missionResult(mission, stats) {
  const m = mission || {}, s = stats || {}, M = RULES.medalla, B = RULES.bonos;
  const tipo = RULES.misiones[m.tipo] ? m.tipo : 'liberar', T = RULES.misiones[tipo];
  const par = Math.max(10, pos(m.par_s, T.par_s) || T.par_s);
  const tiempo = pos(s.tiempo_s, par * M.tiempo_limite_x), dano = pos(s.dano_recibido), combo = pos(s.combo_max);
  const prec = clamp(num(s.precision, 0), 0, 1);
  const ids = Array.isArray(m.opcionales) ? m.opcionales : Object.keys(s.opcionales || {});
  const hechos = ids.filter(id => s.opcionales && s.opcionales[id] === true).length;

  // puntos de medalla
  const P = M.puntos;
  const criterios = [
    { k: 'tiempo', max: P.tiempo, pts: P.tiempo * clamp((par * M.tiempo_limite_x - tiempo) / (par * (M.tiempo_limite_x - 1)), 0, 1) },
    { k: 'dano', max: P.dano, pts: P.dano * clamp((M.dano_max - dano) / (M.dano_max - M.dano_ok), 0, 1) },
    { k: 'precision', max: P.precision, pts: P.precision * prec },
    { k: 'combo', max: P.combo, pts: P.combo * clamp(combo / M.combo_ok, 0, 1) },
    { k: 'opcionales', max: P.opcionales, pts: ids.length ? P.opcionales * hechos / ids.length : P.opcionales },
  ].map(c => ({ ...c, pts: R(c.pts) }));
  const puntos = criterios.reduce((a, c) => a + c.pts, 0);
  const medalla = puntos >= M.oro ? 'oro' : puntos >= M.plata ? 'plata' : 'bronce';

  // base
  const escala = 1 + RULES.escala_ciudad * (clamp(R(pos(m.nivel, 1)) || 1, 1, 20) - 1);
  const rep = s.repeticion ? B.repeticion : 1;
  const base = R(pos(m.recompensa, T.purp) * escala * rep), xpBase = R(pos(m.xp, T.xp) * escala * rep);
  const desglose = [{ k: s.repeticion ? 'base_repeticion' : 'base', v: base, xp: xpBase }];
  const linea = (k, v, xp) => { v = R(pos(v)); xp = R(pos(xp)); if (v || xp) desglose.push({ k, v, xp }) };
  const mm = M.mult[medalla], bm = base * mm.purp, xm = xpBase * mm.xp;
  linea('medalla_' + medalla, bm - base, xm - xpBase);

  // bonos
  const bonos = [];
  const bono = (id, cumple, v, xp) => { if (!cumple) return; bonos.push(id); linea('bono_' + id, v, xp) };
  bono('sin_rasguno', dano === 0, bm * B.sin_rasguno.purp, xm * B.sin_rasguno.xp);
  bono('contrarreloj', tiempo <= par * B.contrarreloj.x_par, bm * B.contrarreloj.purp, xm * B.contrarreloj.xp);
  bono('punteria', prec >= B.punteria.min, bm * B.punteria.purp, xm * B.punteria.xp);
  bono('combo', combo >= B.combo.min, bm * B.combo.purp, xm * B.combo.xp);
  bono('opcional', hechos > 0, B.opcional.purp_fijo * hechos * escala * rep, xm * B.opcional.xp * hechos);
  bono('pleno', ids.length >= 2 && hechos === ids.length, bm * B.pleno.purp, xm * B.pleno.xp);
  bono('primera_vez', !!s.primera_vez && !s.repeticion, B.primera_vez.purp_fijo, B.primera_vez.xp_fijo);
  const orden = { bronce: 0, plata: 1, oro: 2 };
  bono('mejora', !!s.repeticion && s.medalla_previa in orden && orden[medalla] > orden[s.medalla_previa], B.mejora.purp_fijo * escala, 0);
  const racha = Math.min(B.racha.max, pos(s.racha) * B.racha.por_dia);
  bono('racha', racha > 0, bm * racha, 0);

  // multiplicadores finales: ventajas de locales y evento semanal
  const sub = () => desglose.reduce((a, l) => (a.v += l.v, a.xp += l.xp, a), { v: 0, xp: 0 });
  let t = sub();
  const vp = perkX(s.ventajas, tipo, 'purp'), vx = perkX(s.ventajas, tipo, 'xp');
  if (vp > 1 || vx > 1) { bonos.push('ventaja'); linea('ventaja_local', t.v * (vp - 1), t.xp * (vx - 1)); t = sub() }
  const ep = eventMultiplier(s.evento, tipo, 'purp'), ex = eventMultiplier(s.evento, tipo, 'xp');
  if (ep > 1 || ex > 1) { bonos.push('evento'); linea('evento_' + s.evento.id, t.v * (ep - 1), t.xp * (ex - 1)); t = sub() }
  desglose.push({ k: 'total', v: t.v, xp: t.xp });
  return { medalla, puntos, criterios, purpurina: t.v, xp: t.xp, desglose, bonos, tipo, opcionales: { hechos, total: ids.length } };
}

// ───────── diario: racha, calendario y retos ─────────
function siguienteRacha(d, day) {   // -> { racha, gracia } | null si hoy ya está cobrado (o el reloj fue hacia atrás)
  if (d.ultimo == null) return { racha: 1, gracia: false };
  const gap = day - d.ultimo, G = RULES.diario;
  if (gap <= 0) return null;
  if (gap === 1) return { racha: pos(d.racha) + 1, gracia: false };
  const hayGracia = d.gracia_dia == null || day - d.gracia_dia >= G.gracia_recarga;
  if (gap <= 1 + G.gracia_dias && hayGracia) return { racha: pos(d.racha) + 1, gracia: true };
  return { racha: 1, gracia: false };
}
function premioDia(save, racha) {
  const G = RULES.diario, c = G.calendario[(racha - 1) % G.calendario.length];
  const x = Math.min(G.semana_x_max, 1 + G.semana_x * Math.floor((racha - 1) / 7)) * escalaNivel(save);
  const r = premioLimpio(c, x); r.dia_ciclo = ((racha - 1) % G.calendario.length) + 1; r.racha = racha;
  const h = G.hitos[racha], ya = ((leer(save).diario || {}).hitos || {})[racha];
  if (h && !ya) { r.hito = racha; r.purp += pos(h.purp); r.xp += pos(h.xp); if (h.items) r.items = (r.items || []).concat(h.items) }
  return r;
}
function retosDe(save, day) {
  const p = leer(save), Q = RULES.retos, x = escalaNivel(save), ev = weeklyEvent(day * DIA), xe = eventMultiplier(ev, 'retos', 'purp');
  const r = rng(day * 2654435761 + 97), orden = barajar(Q.diarios, r);
  const elegidos = [], cats = {};
  for (const q of orden) { if (elegidos.length < 3 && !cats[q.cat]) { cats[q.cat] = 1; elegidos.push(q) } }
  const resto = orden.filter(q => !elegidos.includes(q));
  const hoy = p.retos && p.retos.dia === day ? p.retos : { prog: {}, hechos: {}, cambio: null };
  if (hoy.cambio != null && elegidos[hoy.cambio]) elegidos[hoy.cambio] = resto[0];   // un cambio de reto gratis al día
  const fila = (q, prog, hecho, rr, semanal) => {
    const n = q.n[Math.floor(rr() * q.n.length)], f = n / q.n[0];
    return { id: q.id, texto_key: 'retos.' + q.id, n, progreso: Math.min(n, Math.floor(pos(prog[q.stat]) * 10 + 1e-6) / 10), hecho: !!hecho, semanal,
      stat: q.stat, premio: { purp: R(q.purp * f * x * (semanal ? 1 : xe)), xp: R(q.xp * f * x) } };
  };
  const retos = elegidos.map((q, i) => fila(q, hoy.prog || {}, (hoy.hechos || {})[q.id], rng(day * 31 + i * 7 + q.id.length), false));
  const sem = weekIndex(day), rs = rng(sem * 40503 + 11), qs = Q.semanales[Math.floor(rs() * Q.semanales.length)];
  const s = p.semana && p.semana.sem === sem ? p.semana : { prog: {}, hecho: 0 };
  retos.push(fila(qs, s.prog || {}, s.hecho, rs, true));
  return retos;
}

/** Estado del día: racha, premio pendiente, calendario de 7 días y retos (3 diarios + 1 semanal). No muta. */
export function dailyState(save, now) {
  const p = leer(save), d = Object.assign({ ultimo: null, racha: 0, mejor: 0, gracia_dia: null, hitos: {} }, p.diario);
  const day = dayIndex(now, p.tz_min), sig = siguienteRacha(d, day);
  const viva = sig === null || sig.racha > 1;                 // la racha sigue en pie (cobrada hoy o aún recuperable)
  const racha = viva ? pos(d.racha) : 0, proxima = sig ? sig.racha : pos(d.racha);
  const pos7 = ((Math.max(1, proxima) - 1) % 7) + 1, baseCiclo = Math.max(1, proxima) - pos7;
  const calendario = RULES.diario.calendario.map((_, i) => ({
    dia: i + 1, premio: premioDia(save, baseCiclo + i + 1),
    estado: i + 1 < pos7 || (i + 1 === pos7 && !sig) ? 'cobrado' : i + 1 === pos7 ? 'hoy' : 'futuro',
  }));
  const retos = retosDe(save, day), hoy = p.retos && p.retos.dia === day ? p.retos : {};
  return {
    dia: day, racha, mejor: Math.max(pos(d.mejor), racha), cobrado: sig === null,
    premio_hoy: sig ? premioDia(save, sig.racha) : null,
    usa_gracia: !!(sig && sig.gracia), racha_perdida: !!(sig && sig.racha === 1 && pos(d.racha) > 1),
    gracia_disponible: d.gracia_dia == null || day - d.gracia_dia >= RULES.diario.gracia_recarga,
    calendario, retos, trio: { hecho: !!hoy.trio, premio: premioLimpio(RULES.retos.trio, escalaNivel(save)) },
    cambio_disponible: hoy.cambio == null, evento: weeklyEvent(now, p.tz_min),
    ms_hasta_manana: (day + 1) * DIA - (ms(now) + num(p.tz_min) * 60000),
  };
}

/** Cobra el premio diario (si lo hay), actualiza la racha y lo aplica. Devuelve el premio o null. */
export function claimDaily(save, now) {
  const p = ensure(save), d = p.diario, day = dayIndex(now, p.tz_min), sig = siguienteRacha(d, day);
  if (!sig) return null;
  const premio = premioDia(save, sig.racha);
  if (sig.gracia) d.gracia_dia = day;
  d.ultimo = day; d.racha = sig.racha; d.mejor = Math.max(pos(d.mejor), sig.racha);
  if (premio.hito) d.hitos[premio.hito] = 1;
  p.stats.racha_mejor = Math.max(pos(p.stats.racha_mejor), d.mejor);
  premio.usa_gracia = sig.gracia;
  premio.resumen = applyReward(save, premio);
  premio.trofeos = checkTrophies(save, { tipo: 'racha', dia: day });
  return premio;
}

/** Cambia uno de los 3 retos diarios (índice 0..2) por otro. Gratis, una vez al día, solo si no está hecho. */
export function rerollChallenge(save, now, i) {
  const p = ensure(save), day = dayIndex(now, p.tz_min); rodar(p, day);
  const actual = retosDe(save, day)[i];
  if (p.retos.cambio != null || !(i >= 0 && i < 3) || !actual || actual.hecho) return false;
  p.retos.cambio = i; return true;
}

// ───────── completado ─────────
function hechos(save) {
  const p = leer(save), st = p.stats || {}, c = { misiones: 0, barrios: 0, estatuas: 0 };
  for (const cs of Object.values((save && save.cities) || {})) {
    if (!cs || typeof cs !== 'object') continue;
    c.misiones += Object.values(cs.done || {}).filter(Boolean).length;
    c.barrios += Object.values(cs.free || {}).filter(Boolean).length;
    c.estatuas += Object.values(cs.st || {}).filter(Boolean).length;
  }
  return {
    misiones: Math.max(c.misiones, pos(st.misiones)), barrios: Math.max(c.barrios, pos(st.barrios)), estatuas: Math.max(c.estatuas, pos(st.estatuas)),
    banderas: pos(st.banderas), museo: pos(st.museo), secundarias: pos(st.secundarias_unicas),
    propiedades: Object.keys(p.props || {}).length, adopciones: pos(st.adopciones),
  };
}
/** Porcentaje de completado global. totals: { misiones, barrios, estatuas, banderas, museo, secundarias, propiedades, adopciones }. */
export function completion(save, totals) {
  const W = RULES.completado.pesos, h = hechos(save), t = totals || RULES.totales;
  const por_categoria = {}; let peso = 0, suma = 0;
  for (const k of Object.keys(W)) {
    const tot = Math.floor(pos(t[k])); if (!tot) continue;
    const hecho = Math.min(tot, Math.floor(h[k]));
    por_categoria[k] = { hecho, total: tot, pct: Math.floor(hecho / tot * 100), peso: W[k] };
    peso += W[k]; suma += W[k] * hecho / tot;
  }
  const exacto = peso ? suma / peso * 100 : 0;
  const pct = exacto >= 100 - 1e-9 ? 100 : Math.min(99.9, Math.floor(exacto * 10) / 10);   // 100 solo si está todo
  const cobrados = leer(save).hitos || {};
  const sig = RULES.completado.hitos.find(x => !cobrados[x.pct] && x.pct > pct) || null;
  return {
    pct, por_categoria,
    siguiente_hito: sig ? { pct: sig.pct, falta: R((sig.pct - pct) * 10) / 10, premio: premioLimpio(sig) } : null,
    hitos_pendientes: RULES.completado.hitos.filter(x => !cobrados[x.pct] && x.pct <= pct).map(x => x.pct),
  };
}
/** Completado de una ciudad a partir de save.cities[cid] = { free, done, st, col }. totals: { barrios, misiones, estatuas, coleccionables }. */
export function cityCompletion(save, cid, totals) {
  const cs = ((save && save.cities) || {})[cid] || {}, t = totals || {};
  const mapa = { barrios: 'free', misiones: 'done', estatuas: 'st', coleccionables: 'col' };
  const por_categoria = {}; let a = 0, b = 0;
  for (const k of Object.keys(mapa)) {
    const tot = Math.floor(pos(t[k])); if (!tot) continue;
    const hecho = Math.min(tot, Object.values(cs[mapa[k]] || {}).filter(Boolean).length);
    por_categoria[k] = { hecho, total: tot }; a += hecho; b += tot;
  }
  return { pct: b ? (a === b ? 100 : Math.min(99, Math.floor(a / b * 100))) : 0, por_categoria };
}
/** Cobra los hitos de completado alcanzados y revisa trofeos. Devuelve { pct, hitos:[{pct, premio}], trofeos, especiales }. */
export function claimMilestones(save, totals) {
  const p = ensure(save), c = completion(save, totals), out = [];
  for (const h of RULES.completado.hitos) if (!p.hitos[h.pct] && h.pct <= c.pct) {
    p.hitos[h.pct] = 1; const premio = premioLimpio(h); applyReward(save, premio); out.push({ pct: h.pct, premio });
  }
  p.stats.pct = Math.max(pos(p.stats.pct), c.pct);
  return { pct: c.pct, hitos: out, trofeos: checkTrophies(save, { tipo: 'progreso' }), especiales: checkSpecials(save) };
}

// ───────── locales e ingresos pasivos ─────────
/** Caja acumulada en los locales comprados (tope de RULES.propiedades.tope_h horas por local). No muta. */
export function passiveIncome(save, now) {
  const p = leer(save), props = p.props || {}, t = ms(now), tope = RULES.propiedades.tope_h;
  const x = eventMultiplier(weeklyEvent(now, p.tz_min), 'propiedades', 'pasivo');
  const por_local = {}; let tot = 0, max = 0, hora = 0, lleno_en = 0;
  for (const l of RULES.propiedades.locales) {
    const pr = props[l.id]; if (!pr) continue;
    const h = clamp((t - pos(pr.t, t)) / HORA, 0, tope);
    const v = Math.floor(h * l.hora * x), m = Math.floor(tope * l.hora * x);
    por_local[l.id] = { purp: v, tope: m, lleno: h >= tope, horas: R(h * 100) / 100 };
    tot += v; max += m; hora += l.hora; lleno_en = Math.max(lleno_en, (tope - h) * HORA);
  }
  return { total: tot, tope: max, lleno: max > 0 && tot >= max, por_hora: hora, evento_x: x, ms_hasta_lleno: R(lleno_en), por_local };
}
/** Cobra la caja de todos los locales. Devuelve { purp, por_local, resumen }. */
export function collectPassive(save, now) {
  const p = ensure(save), inc = passiveIncome(save, now), t = ms(now);
  for (const id of Object.keys(inc.por_local)) p.props[id].t = t;
  const resumen = applyReward(save, { purp: inc.total });
  const trofeos = inc.total > 0 ? checkTrophies(save, { tipo: 'cobro' }) : [];
  return { purp: inc.total, por_local: inc.por_local, resumen, trofeos };
}
/** Precio de un local (o de cualquier compra) aplicando descuentos de ventajas. */
export function priceOf(save, precio, ambito) { return Math.max(0, R(pos(precio) * perkX(perks(save), ambito, 'descuento'))) }
/** Compra un local con purpurina. Devuelve { ok, motivo?, precio, trofeos, especiales }. */
export function buyProperty(save, id, now) {
  const p = ensure(save), l = RULES.propiedades.locales.find(x => x.id === id);
  if (!l) return { ok: false, motivo: 'no_existe' };
  if (p.props[id]) return { ok: false, motivo: 'ya_es_tuyo' };
  if (save.purp < l.precio) return { ok: false, motivo: 'falta_purpurina', falta: l.precio - save.purp, precio: l.precio };
  save.purp -= l.precio; p.props[id] = { t: ms(now) };
  const t = track(save, { tipo: 'compra_local', id }, now);
  return { ok: true, precio: l.precio, trofeos: t.trofeos, especiales: t.especiales };
}

// ───────── trofeos y premios especiales ─────────
// Qué contadores mueve cada evento del motor.
const TIPO_STAT = { reparto: 'repartos', rescate: 'rescates', escolta: 'escoltas', jefe: 'jefes', liberar: 'liberaciones', coleccion: 'colecciones' };
function deltas(save, e) {
  const p = leer(save), n = pos(e.n, 1), d = {}, mx = {};
  switch (e.tipo) {
    case 'mision': {
      const r = e.resultado || {}, id = e.mision && e.mision.id, tipo = r.tipo || (e.mision && e.mision.tipo) || 'liberar';
      const previa = id != null ? p.misiones[id] : null, orden = { bronce: 0, plata: 1, oro: 2 };
      d.partidas = 1; if (TIPO_STAT[tipo]) d[TIPO_STAT[tipo]] = 1;
      if (!previa) d.misiones = 1;
      if (r.medalla === 'oro') { d.oros_dia = 1; if (previa !== 'oro') d.oros = 1 }
      if ((r.bonos || []).includes('sin_rasguno')) d.sin_dano = 1;
      if ((r.bonos || []).includes('contrarreloj')) d.contrarreloj = 1;
      if (e.stats) mx.combo_max = pos(e.stats.combo_max);
      if (id != null && r.medalla in orden && !(orden[previa] >= orden[r.medalla])) p.misiones[id] = r.medalla;
      p.tipos[tipo] = 1; break;
    }
    case 'sombra': d.sombras = n; if (e.jefe) d.jefes_sombra = 1; if (e.combo) mx.combo_max = pos(e.combo); break;
    case 'combo': mx.combo_max = n; break;
    case 'estatua': d.estatuas = n; break;
    case 'bandera': d.banderas = n; break;
    case 'museo': d.museo = n; break;
    case 'barrio': d.barrios = n; break;
    case 'ciudad': d.ciudades = n; break;
    case 'ciudad_100': d.ciudades_100 = n; break;
    case 'adopcion': d.adopciones = n; break;
    case 'caricia': d.caricias = n; break;
    case 'respira': d.respira = n; break;
    case 'refugio': d.refugios = n; break;
    case 'km': d.km = n; break;
    case 'radio': d.radio_min = n; break;
    case 'look': d.looks = n; break;
    case 'secundaria': d.secundarias = 1; if (e.id != null && !p.vistos['sec:' + e.id]) { p.vistos['sec:' + e.id] = 1; d.secundarias_unicas = 1 } break;
    case 'vehiculo': d.subidas = 1; if (e.id != null && !p.vistos['vehiculo:' + e.id]) { p.vistos['vehiculo:' + e.id] = 1; d.vehiculos = 1 } break;
    case 'prenda': if (e.id != null && !p.vistos['prenda:' + e.id]) { p.vistos['prenda:' + e.id] = 1; d.prendas = 1 } break;
    case 'compra_local': d.propiedades_compradas = 1; break;
    case 'cobro': d.cobros = 1; break;
  }
  return { d, mx };
}
function rodar(p, day) {   // reinicia los contadores del día / de la semana cuando cambia la fecha
  if (p.retos.dia !== day) p.retos = { dia: day, prog: {}, hechos: {}, trio: 0, cambio: null };
  const sem = weekIndex(day);
  if (p.semana.sem !== sem) p.semana = { sem, prog: {}, hecho: 0 };
}
function sumar(obj, d, mx) {
  for (const k in d) obj[k] = R((pos(obj[k]) + pos(d[k])) * 1000) / 1000;
  for (const k in mx) obj[k] = Math.max(pos(obj[k]), pos(mx[k]));
}

/**
 * Registra un evento en los contadores de por vida y devuelve los trofeos recién ganados: [{ id, grado, premio }].
 * Marca los trofeos en save.trofeos y aplica su premio. Llamar sin `event.tipo` conocido solo vuelve a evaluar.
 */
export function checkTrophies(save, event) {
  const p = ensure(save), e = event || {};
  if (!e._contado) { const { d, mx } = deltas(save, e); sumar(p.stats, d, mx) }
  p.stats.propiedades = Object.keys(p.props).length;
  const nuevos = [];
  for (let vuelta = 0; vuelta < 3; vuelta++) {       // un premio puede subir de nivel y abrir otro trofeo
    p.stats.nivel = levelOf(save.xp);
    let algo = false;
    for (const t of RULES.trofeos) {
      if (save.trofeos[t.id] != null || pos(p.stats[t.stat]) < umbral(save, t.n)) continue;
      save.trofeos[t.id] = num(e.dia, p.retos.dia >= 0 ? p.retos.dia : 0);
      const premio = premioLimpio(RULES.trofeo_premio[t.grado]);
      applyReward(save, premio); nuevos.push({ id: t.id, grado: t.grado, premio }); algo = true;
    }
    if (!algo) break;
  }
  return nuevos;
}
/** Entrega los premios especiales (vehículos, trajes, títulos) cuyos hitos se han alcanzado. Devuelve los nuevos. */
export function checkSpecials(save) {
  const p = ensure(save); p.stats.nivel = levelOf(save.xp); p.stats.propiedades = Object.keys(p.props).length;
  const nuevos = [];
  for (const s of RULES.especiales) {
    const clave = s.tipo + ':' + s.id;
    if (save.items.includes(clave) || pos(p.stats[s.stat]) < umbral(save, s.n)) continue;
    save.items.push(clave); nuevos.push({ tipo: s.tipo, id: s.id, clave });
  }
  return nuevos;
}

/**
 * Punto único de entrada para el motor: registra el evento, da el premio suelto (con evento semanal y ventajas),
 * avanza retos diarios/semanal y revisa trofeos y premios especiales.
 * event: { tipo, n?, id?, sin_premio? } · devuelve { premio, retos:[…completados ahora], trio, trofeos, especiales, resumen }.
 */
export function track(save, event, now) {
  const p = ensure(save), e = event || {}, day = dayIndex(now, p.tz_min); rodar(p, day);
  const { d, mx } = deltas(save, e);
  sumar(p.stats, d, mx); sumar(p.retos.prog, d, mx); sumar(p.semana.prog, d, mx);
  // premio suelto
  let premio = null; const S = RULES.sueltos[e.tipo];
  if (S && !e.sin_premio) {
    const ev = weeklyEvent(now, p.tz_min), v = perks(save), n = e.tipo === 'sombra' || e.tipo === 'caricia' ? pos(e.n, 1) : 1;
    premio = {
      purp: R(S.purp * n * eventMultiplier(ev, e.tipo, 'purp') * perkX(v, e.tipo, 'purp')),
      xp: R(S.xp * n * eventMultiplier(ev, e.tipo, 'xp') * perkX(v, e.tipo, 'xp')),
    };
  }
  const total = { purp: premio ? premio.purp : 0, xp: premio ? premio.xp : 0 };
  // retos
  const completados = []; let trio = null;
  const revisar = () => {
    const lista = retosDe(save, day); let nuevo = false;
    for (const r of lista) {
      if (r.hecho || r.progreso < r.n) continue;
      if (r.semanal) { p.semana.hecho = 1; p.stats.retos_semanales = pos(p.stats.retos_semanales) + 1 }
      else { p.retos.hechos[r.id] = 1; sumar(p.stats, { retos: 1 }, {}); sumar(p.semana.prog, { retos: 1 }, {}); nuevo = true }
      completados.push({ id: r.id, semanal: r.semanal, n: r.n, premio: r.premio });
      total.purp += r.premio.purp; total.xp += r.premio.xp;
    }
    if (!p.retos.trio && lista.slice(0, 3).every(r => p.retos.hechos[r.id])) {
      p.retos.trio = 1; trio = premioLimpio(RULES.retos.trio, escalaNivel(save)); total.purp += trio.purp; total.xp += trio.xp;
    }
    return nuevo;
  };
  if (revisar()) revisar();           // un reto diario completado puede cerrar el semanal «completa N retos»
  const resumen = applyReward(save, total);
  const trofeos = checkTrophies(save, { ...e, _contado: true, dia: day });
  const especiales = checkSpecials(save);
  return { premio, retos: completados, trio, trofeos, especiales, resumen };
}

/** Atajo: contexto + resultado + aplicar + registrar. Devuelve el resultado de missionResult ampliado para la pantalla de resumen. */
export function finishMission(save, mission, stats, now) {
  ensure(save);
  const ctx = missionContext(save, mission, now), s = { ...ctx, ...(stats || {}) };
  const r = missionResult(mission, s);
  r.resumen = applyReward(save, { purp: r.purpurina, xp: r.xp });
  const t = track(save, { tipo: 'mision', mision: mission, resultado: r, stats: s }, now);
  return { ...r, medalla_previa: ctx.medalla_previa, retos: t.retos, trio: t.trio, trofeos: t.trofeos, especiales: t.especiales, nivel: levelOf(save.xp) };
}

/**
 * Aplica un premio al guardado. reward: { purp?, xp?, items?: ['tipo:id'], trofeos?: [id] }.
 * Nunca resta ni deja NaN. Las subidas de nivel regalan purpurina (RULES.nivel.purp_por_nivel × nivel).
 * Devuelve { purp, xp, items_nuevos, trofeos_nuevos, nivel_antes, nivel, subidas:[{nivel, purp}], saldo }.
 */
export function applyReward(save, reward) {
  const p = ensure(save), r = reward || {};
  const purp = R(pos(r.purp ?? r.purpurina)), xp = R(pos(r.xp)), n0 = levelOf(save.xp);
  save.xp += xp;
  const n1 = levelOf(save.xp), subidas = []; let extra = 0;
  for (let n = n0 + 1; n <= n1; n++) { const v = RULES.nivel.purp_por_nivel * n; subidas.push({ nivel: n, purp: v }); extra += v }
  const antes = save.purp;
  save.purp = Math.min(RULES.tope_purp, save.purp + purp + extra);
  p.stats.purp_total = pos(p.stats.purp_total) + (save.purp - antes);
  p.stats.nivel = n1;
  const items_nuevos = [];
  for (const it of Array.isArray(r.items) ? r.items : []) {
    const clave = typeof it === 'string' ? it : it && it.tipo && it.id ? it.tipo + ':' + it.id : null;
    if (clave && !save.items.includes(clave)) { save.items.push(clave); items_nuevos.push(clave) }
  }
  const trofeos_nuevos = [];
  for (const id of Array.isArray(r.trofeos) ? r.trofeos : []) if (typeof id === 'string' && save.trofeos[id] == null) { save.trofeos[id] = p.retos.dia >= 0 ? p.retos.dia : 0; trofeos_nuevos.push(id) }
  return { purp: purp + extra, xp, items_nuevos, trofeos_nuevos, nivel_antes: n0, nivel: n1, subidas, saldo: save.purp };
}
