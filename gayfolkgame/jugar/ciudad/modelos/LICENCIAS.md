# Licencias de los modelos 3D de `static/ciudad/modelos/`

Todos los archivos de esta carpeta derivan de packs de **Quaternius** (https://quaternius.com) publicados bajo
**CC0 1.0 Universal** (dominio público: se pueden copiar, modificar y redistribuir, también con fines comerciales,
sin pedir permiso ni atribución). El texto completo de la licencia está en `LICENSE-CC0.txt` (copiado tal cual del
archivo `LICENSE` de los dos repositorios de origen, que es idéntico en ambos). La atribución no es obligatoria;
se agradece como cortesía: «Modelos y animaciones: Quaternius (CC0)».

No se usa nada de Mixamo/Adobe ni los GLB de ejemplo de three.js.

## Orígenes (descargados de GitHub el 30-11-2026)

| Origen | Repositorio (commit) | Licencia declarada en el repositorio |
|---|---|---|
| Universal Animation Library (versión Standard gratuita, glTF) | https://github.com/J-Ponzo/gltf-universal-animation-library (`e24c23cf2a1323488a3faa226ea7ea21f644b73e`) | `LICENSE` = CC0 1.0; el README indica «This pack is licensed under CC0 1.0» y que el autor es Quaternius (pack de https://quaternius.itch.io/universal-animation-library) |
| Ultimate Modular Men (`models/UltimateModularCharacters`), Ultimate Modular Women (`models/UltimateModularWomen`), Universal Base Characters (`models/UniversalBaseCharacters`), en formato OpenUSD | https://github.com/chibifire-stages/quaternius-stage (`ed5dc51b1e44006c0fc843e6c7b4a840dfb498ab`) | `LICENSE` = CC0 1.0; el README lo describe como «copy of Quaternius CC0 low-poly packs» |

## Archivos

| Archivo | Contenido | Pack de origen | Autor | Licencia |
|---|---|---|---|---|
| `h_casual.glb`, `h_casual2.glb`, `h_traje.glb`, `h_punk.glb`, `h_playa.glb`, `h_obrero.glb`, `h_granjero.glb`, `h_aventurero.glb` | Hombres modulares (SK_Casual, SK_Casual2, SK_Suit, SK_Punk, SK_Beach, SK_Worker, SK_Farmer, SK_Adventurer) | Ultimate Modular Men — quaternius-stage `models/UltimateModularCharacters/` | Quaternius | CC0 1.0 |
| `m_casual.glb`, `m_traje.glb`, `m_formal.glb`, `m_punk.glb`, `m_obrera.glb`, `m_aventurera.glb`, `m_bruja.glb` | Mujeres modulares (SK_Casual, SK_Suit, SK_Formal, SK_Punk, SK_Worker, SK_Adventurer, SK_Witch) | Ultimate Modular Women — quaternius-stage `models/UltimateModularWomen/` | Quaternius | CC0 1.0 |
| `u_hombre.glb` | Cuerpo masculino con textura + ojos, cejas, 2 peinados y barba (SK_SuperheroMaleFullBody, SK_EyebrowsRegular, SK_HairSimpleParted, SK_HairBuzzed, SK_HairBeard y sus texturas) | Universal Base Characters — quaternius-stage `models/UniversalBaseCharacters/` | Quaternius | CC0 1.0 |
| `u_mujer.glb` | Cuerpo femenino con textura + ojos, cejas y 3 peinados (SK_SuperheroFemaleFullBody, SK_EyebrowsFemale, SK_HairLong, SK_HairBuns, SK_HairBuzzedFemale y sus texturas) | Universal Base Characters — quaternius-stage `models/UniversalBaseCharacters/` | Quaternius | CC0 1.0 |
| `anim_h.glb`, `anim_m.glb`, `anim_uh.glb`, `anim_um.glb` | 27 animaciones por familia de esqueleto (solo huesos y pistas, sin malla) | Universal Animation Library (Standard) — `glTF/AnimationLibrary_Godot_Standard.gltf` | Quaternius | CC0 1.0 |
| `LICENSE-CC0.txt` | Texto legal de CC0 1.0 Universal | ambos repositorios | Creative Commons | — |

## Modificaciones hechas para el juego

- Conversión de OpenUSD a GLB (malla, piel, esqueleto), cambio de eje a Y arriba mirando a +Z, escala a metros
  (1,80 m los hombres, 1,72 m las mujeres) y normales suavizadas con ángulo de pliegue en los modulares.
- Materiales renombrados como `ranura__Original` (skin, hair, top, bottom, shoes…) para poder teñirlos.
- Animaciones de la Universal Animation Library reorientadas (retarget) al esqueleto de cada familia, a 24 fps y
  con fotogramas redundantes eliminados (`gltf-transform resample`). `idle` es la pose de reposo original suavizada;
  la original se conserva como `idleAlerta`.
- Texturas de los cuerpos «universal»: color reducido a 1024 px y neutralizado (el tono de piel y de pelo se aplica
  por código); no se incluyen los mapas de normales ni de rugosidad.

Los trabajos derivados de esta carpeta se publican también bajo CC0 1.0.
