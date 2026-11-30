# Contribuir a Campus Virtual UV

Este repositorio está pensado tanto para **desarrolladores** como para **vibe-coders / agentes de IA**. Lee solo la sección que te corresponde para ir directo al grano.

---

## 1. Para desarrolladores (humanos)

### Flujo de trabajo
1. Crea una rama desde `main`: `feat/<nombre>`, `fix/<nombre>`, `assets/<nombre>` o `docs/<nombre>`.
2. Usa **Conventional Commits** (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`).
3. Antes de abrir Pull Request hacia `main`, verifica en local que el CI pasará:
   ```bash
   npm run build
   npm test
   ```
4. Consulta [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) para las convenciones de módulos y [docs/PIPELINE_3D.md](./docs/PIPELINE_3D.md) para exportar modelos `.glb` desde Blender/OSM.

---

## 2. Para Vibe-Coders y Agentes de IA

> **Contexto mínimo (ahorra tokens):** no leas el repo entero antes de empezar. Usa este mapa de responsabilidades y abre solo el archivo del módulo que vas a tocar.

### Dónde vive cada cosa
- **Datos y coordenadas:** `src/data/` (TS puro, sin JSX ni Three.js).
- **Estado global:** `src/state/useCampusStore.ts` (Zustand).
- **Escena 3D y luz:** `src/scene/` (R3F + Three.js + `suncalc`).
- **Jugador, cámara y Valenbisi:** `src/player/` (Rapier physics).
- **Objetos interactivos (`E`):** `src/interactables/`.
- **Interfaz 2D / HUD / Mapa (`M`):** `src/ui/` (React puro, sin Rapier).
- **Modelos 3D:** `public/models/` (`1u = 1m`, `+Y Up`).

### Reglas operativas para agentes
1. **TypeScript estricto:** prohibido usar `any` o desactivar checks de `tsc -b`.
2. **Separación de capas:** no mezcles lógica 3D/Rapier dentro de `src/ui/` ni JSX dentro de `src/data/`.
3. **Colliders ligeros:** nunca uses mallas visuales de alta densidad para físicas si basta un `cuboid`/`hull` o collider simplificado.
4. **Verificación obligatoria:** ejecuta `npm run build && npm test` tras cualquier cambio de código y reporta el resultado real.
5. **Git y atribución:** commits atómicos por funcionalidad; no añadas `Co-Authored-By` si el repositorio usa trailers `Supervised-by:` / `Coordinated-by:`. Licencia del repo: **MIT** (mantener atribución a `AIAYN-creator`).
