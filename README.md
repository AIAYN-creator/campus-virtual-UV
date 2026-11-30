# Campus Virtual UV — Burjassot Simulator

> Simulador 3D interactivo en el navegador para el **Campus de Burjassot-Paterna** de la Universitat de València, inspirado en [stanfordsimulator.com](https://stanfordsimulator.com/).

![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat&logo=vite&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=flat&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat&logo=typescript&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-R3F-000000?style=flat&logo=threedotjs&logoColor=white)
![License](https://img.shields.io/badge/License-All%20Rights%20Reserved-red?style=flat)

---

## Qué es

**Campus Virtual UV** combina una herramienta visual útil para orientarse por el campus (facultades, biblioteca, cafetería, paradas de Valenbisi) con exploración libre, físicas divertidas y guiños locales para estudiantes y alumni.

### Características de la v1 (Campus de Burjassot)
- **Movimiento libre:** caminar, correr, saltar bordillos y escaleras sin atascos, y alternar entre cámara en **3ª persona** y **1ª persona**.
- **Valenbisi funcional:** coge y suelta bicicletas en las estaciones del campus con físicas de aceleración, giro, frenada y desniveles.
- **Iluminación solar real:** posición astronómica del sol calculada para Burjassot (`39.512° N, 0.419° W`), sombras dinámicas, farolas automáticas de noche y selector manual de hora.
- **Mapa y minimapa:** minimapa en el HUD y mapa a pantalla completa con la tecla `M`.
- **Guiños locales:** expendedoras de la Biblioteca Eduard Boscà (*sin azúcar otra vez*, *Chocobooms*), invernaderos junto a la biblioteca, fuentes, arbolado y carteles por facultad.

---

## Stack técnico

- **Build & Dev:** Vite + TypeScript (`strict: true`)
- **UI / HUD:** React + Zustand
- **Motor 3D:** Three.js + `@react-three/fiber` + `@react-three/drei`
- **Físicas:** `@react-three/rapier` (WASM)
- **Astronomía solar:** `suncalc`
- **Tests:** Vitest

---

## Estructura del proyecto

```text
src/
├── data/           # Catálogo tipado de edificios, coordenadas y guiños
├── interactables/  # Expendedoras, estaciones de Valenbisi y carteles
├── player/         # Controlador a pie, Valenbisi y cámara 1ª/3ª persona
├── scene/          # Terreno, edificios, sol astronómico, farolas y props
├── state/          # Estado global (Zustand)
└── ui/             # HUD, minimapa, mapa (M) y selector de hora
public/
└── models/         # Modelos .glb comprimidos (Draco/Meshopt)
```

---

## Desarrollo local

Requisitos: **Node.js 20+** y **npm**.

```bash
# 1. Clonar el repositorio
git clone https://github.com/AIAYN-creator/campus-virtual-UV.git
cd campus-virtual-UV

# 2. Instalar dependencias
npm install

# 3. Arrancar el servidor de desarrollo
npm run dev

# 4. Verificar tipos y build de producción
npm run build

# 5. Ejecutar tests unitarios
npm test
```

---

## Roadmap

- **v1 — Burjassot Simulator:** exteriores completos del campus de Burjassot, Valenbisi, físicas de salto, ciclo solar real, mapa `M` y micro-interacciones.
- **v2 — Social & Identidad:** customización de avatar, autenticación por tiers (`@uv.es`, `@alumni.uv.es`, Gmail), notas y grafitis persistentes, NPCs icónicos (cafetería, segurata en motoreta eléctrica).
- **v3+ — Multicampus & Interiores:** interiores clave (Biblioteca Eduard Boscà, Aulario) y conexión con **Tarongers**, **Blasco Ibáñez** y **La Nau** mediante transición temática de tranvía/metro.

---

## Licencia

**All Rights Reserved.** Consulta el archivo [LICENSE](./LICENSE) para más detalles. Para colaborar en el proyecto, revisa [CONTRIBUTING.md](./CONTRIBUTING.md).
