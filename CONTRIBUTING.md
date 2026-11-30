# Guía de contribución — Campus Virtual UV

¡Gracias por tu interés en **Campus Virtual UV**! Este proyecto está diseñado de forma modular para facilitar tanto el aprendizaje como la colaboración ordenada.

---

## Flujo de trabajo con Git

1. Crea una rama desde `main` con un prefijo descriptivo:
   - `feat/<nombre>` para nuevas funcionalidades (p. ej. `feat/valenbisi-physics`)
   - `fix/<nombre>` para correcciones (p. ej. `fix/library-collider`)
   - `assets/<nombre>` para nuevos modelos `.glb` o ajustes de Blender
   - `docs/<nombre>` para documentación
2. Mantén los commits pequeños, atómicos y siguiendo **Conventional Commits** (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`).
3. Antes de abrir un Pull Request, asegúrate de que pasan:
   ```bash
   npm run build
   npm test
   ```

---

## Convenciones de código

- **TypeScript estricto:** evita `any`; define tipos claros en `src/data/` y `src/state/`.
- **Compartimentación:**
  - `src/data/` contiene solo datos y funciones puras (sin JSX ni Three.js).
  - `src/scene/` y `src/player/` contienen componentes 3D (`PascalCase.tsx`) y lógica de físicas.
  - `src/ui/` contiene únicamente la interfaz 2D (HUD, mapas, controles).
- **Separación visual vs. física:** los `.glb` detallados se renderizan como malla visual; las colisiones deben usar colliders simples (`cuboid`, `hull` o mallas simplificadas) para mantener 60 FPS y evitar enganches.

---

## Pipeline de modelos 3D (Blender → `.glb`)

Si añades o modificas un edificio o prop en `public/models/`:
1. **Escala:** `1 unidad = 1 metro` (aplica transformaciones con `Ctrl+A → Apply Scale`).
2. **Orientación:** exporta con `+Y Up` activado en el exportador glTF de Blender.
3. **Pivote:** coloca el origen del objeto en su base central (`y = 0`).
4. **Optimización:** usa materiales sencillos y compresión **Draco** o **Meshopt** para minimizar el peso del `.glb`.
5. **Nomenclatura:** usa `kebab-case` coincidente con el `id` del catálogo en `src/data/`.

---

## Licencia

Al contribuir aceptas que tus aportaciones queden sujetas a los términos del archivo [LICENSE](./LICENSE) (**All Rights Reserved**).
