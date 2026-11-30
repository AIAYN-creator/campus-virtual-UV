# Campus Virtual UV — Burjassot Simulator

Simulador 3D interactivo en el navegador para el **Campus de Burjassot-Paterna** (Universitat de València), inspirado en [stanfordsimulator.com](https://stanfordsimulator.com/).

**Demo en vivo:** [https://aiayn-creator.github.io/campus-virtual-UV/](https://aiayn-creator.github.io/campus-virtual-UV/)

![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat&logo=vite&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=flat&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat&logo=typescript&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-R3F-000000?style=flat&logo=threedotjs&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)

## Arranque rápido

```bash
npm install
npm run dev      # Servidor local
npm run build    # Type-check (tsc -b) + bundle producción
npm test         # Tests unitarios (Vitest)
```

## Mapa del repositorio (para humanos y agentes)

- `src/data/` — Datos puros, origen `CAMPUS_ORIGIN`, proyección `latLonToLocal` y catálogo de edificios/props.
- `src/state/` — Store global en Zustand (`useCampusStore`).
- `src/scene/` — Sol astronómico (`suncalc`), iluminación/farolas, terreno y bloques OSM (`CampusBase`).
- `src/player/` — Controlador a pie, salto, Valenbisi y cámara 1ª/3ª persona.
- `src/interactables/` — Expendedoras de biblioteca, estaciones de Valenbisi y carteles UV.
- `src/ui/` — HUD 2D, selector de hora, minimapa y mapa a pantalla completa (`M`).
- `public/models/` — Modelos `.glb` (`base/`, `buildings/`, `props/`).
- `scripts/` — Descarga Overpass OSM y generación reproducible de `.glb` base.
- `docs/` — [Arquitectura](./docs/ARCHITECTURE.md) y [Pipeline 3D](./docs/PIPELINE_3D.md).

## Licencia

[MIT](./LICENSE) © 2026 AIAYN-creator — libre para usar, modificar y aprender manteniendo la atribución al autor. Consulta [CONTRIBUTING.md](./CONTRIBUTING.md) para colaborar.
