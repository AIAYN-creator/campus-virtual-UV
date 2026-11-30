# Arquitectura — Campus Virtual UV

## Stack
- **Build & Dev:** Vite + TypeScript (`strict: true`).
- **UI / HUD 2D:** React + Zustand (`src/state/useCampusStore.ts`).
- **Motor 3D:** Three.js vía `@react-three/fiber` (R3F) y `@react-three/drei`.
- **Físicas:** `@react-three/rapier` (WASM: cápsula de jugador, salto, Valenbisi y colliders fijos).
- **Iluminación astronómica:** `suncalc` centrado en Burjassot (`39.51225° N, 0.41935° W`).
- **Tests:** Vitest (`npm test`).

## Módulos (`src/`)
- `src/data/` — Coordenadas, proyección `latLonToLocal`, catálogo de edificios y props (TS puro).
- `src/state/` — Estado global ligero en Zustand.
- `src/scene/` — Sol astronómico (`SolarLighting.tsx`), terreno y bloques OSM (`CampusBase.tsx`), props y edificios.
- `src/player/` — Controlador a pie (caminar, correr, saltar), Valenbisi y cámara 1ª/3ª persona.
- `src/interactables/` — Expendedoras de biblioteca, estaciones Valenbisi y carteles informativos.
- `src/ui/` — HUD, selector de hora, minimapa y mapa a pantalla completa (`M`).

## Roadmap de versiones
- **v1 (Burjassot Simulator):** exteriores completos de Burjassot, Valenbisi, físicas de salto, ciclo solar real, mapa `M` y guiños locales.
- **v2 (Social, Identidad & Atmósfera):** customización de avatar, climatología ajustable (lluvia, nublado, niebla o tiempo real de Burjassot vía Open-Meteo), autenticación por tiers (`@uv.es`, `@alumni.uv.es`, Gmail), notas/grafitis persistentes y NPCs icónicos.
- **v3+ (Multicampus & Interiores):** interiores clave y salto a Tarongers / Blasco Ibáñez / La Nau con transición temática de tranvía/metro.
