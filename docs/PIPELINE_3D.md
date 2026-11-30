# Pipeline 3D — OSM / Catastro → Blender → `.glb`

## Convenciones de modelado y exportación
1. **Unidades y escala:** `1 unidad = 1 metro` (`Ctrl+A → Apply Scale` en Blender).
2. **Ejes:** exportar con `+Y Up` activado (conversión automática de `Z-up` de Blender a `Y-up` de Three.js).
3. **Origen y pivotes:**
   - El origen global `(0, 0, 0)` coincide con `CAMPUS_ORIGIN` (`39.51225° N, 0.41935° W`).
   - Los assets sueltos (edificios hero, farolas, bancos, árboles, Valenbisi) llevan el pivote en su base central (`y = 0`).
4. **Compresión y peso:** activar Draco o Meshopt; mantener el peso total inicial de `public/models/` ligero para carga rápida en móvil y portátil.
5. **Colliders para Rapier:**
   - Terreno y aceras: malla limpia `trimesh` sin micro-escalones que traben la bici.
   - Edificios y mobiliario: colliders simplificados (`cuboid` / `hull` o nodos `col_<id>`).

## Estructura en `public/models/`
- `public/models/base/` — terreno y volúmenes base OSM (`burjassot-ground.glb`, `burjassot-blocks.glb`).
- `public/models/buildings/` — edificios *hero* detallados (`<id>.glb`).
- `public/models/props/` — árboles, farolas, fuentes, bancos, expendedoras y Valenbisi.
