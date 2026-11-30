# Changelog

Todos los cambios notables de **Campus Virtual UV (Burjassot Simulator)** se documentan en este archivo.
El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y [Semantic Versioning](https://semver.org/lang/es/).

---

## [Unreleased]

### Planificado para v2 (Social, Identidad & Atmósfera)
- Customización de avatar.
- Climatología ajustable (lluvia, cielo nublado, niebla y sincronización con tiempo real vía Open-Meteo).
- Autenticación por tiers (`@uv.es`, `@alumni.uv.es`, Gmail).
- Notas y grafitis persistentes en el campus.
- NPCs icónicos (cafetería, seguridad en motoreta eléctrica).

---

## [1.1.0] - 2026-11-30

### Añadido
- **Personaje articulado animado (`StudentAvatar`):** cabeza, gorra, sudadera, mochila, brazos y piernas con ciclo procedural de caminar, correr, salto y pedaleo en Valenbisi.
- **Cámara auto-follow en 3ª persona:** al caminar o pedalear sin arrastrar el ratón, la cámara se alinea suavemente tras la dirección de marcha manteniendo órbita libre con el ratón.
- **Invocación rápida de Valenbisi (`B`):** tecla `B` y botón en el HUD para coger/soltar una Valenbisi en cualquier punto del campus.
- **Rótulos 3D y detalle arquitectónico (`BuildingLabels`):** regenerados los 9 edificios `.glb` con fachadas acristaladas, pórticos, terraza de cafetería, 3 naves de invernaderos y etiquetas 3D escaladas por distancia.
- **Wayfinding 2D + 3D:** flecha direccional rotada según el `yaw` del jugador en minimapa y mapa (`M`), selección de destino al pinchar un lugar en el mapa, línea discontinua 2D y línea luminosa + baliza 3D en el campus (`WayfindingGuide`).

---

## [1.0.0] - 2026-11-30

### Añadido
- **Base real de Burjassot (OSM + Rapier):** extracción reproducible de OpenStreetMap (`burjassot-ground.glb`, `burjassot-blocks.glb` con 480 bloques) y colliders `trimesh`.
- **9 edificios *hero* estilizados:** Biblioteca Eduard Boscà, Invernaderos, Aulario Interfacultativo, Farmacia, Biología, Química, Física, Matemáticas y Cafetería.
- **Movimiento y Valenbisi:** controlador a pie (`WASD`, `Shift`, `Space`), cámara alternable 1ª/3ª persona (`V`), 3 estaciones de Valenbisi (`E`) y físicas de bicicleta.
- **Sol astronómico real (`suncalc`):** posición solar exacta para Burjassot (`39.51225° N, 0.41935° W`), sombras dinámicas, farolas nocturnas automáticas y slider manual de hora.
- **Entorno instanciado:** 257 árboles, 88 farolas, 25 bancos y 4 fuentes con `InstancedMesh`.
- **Interactuables y guiños UV:** expendedoras de la Biblioteca (*sin azúcar*, *Chocobooms*), tótems informativos por facultad, minimapa y mapa a pantalla completa (`M`).
- **Infraestructura y publicación:** licencia **MIT**, CI (`build-and-test`), pantalla de carga, `SceneErrorBoundary` y despliegue automático en **GitHub Pages**.

[Unreleased]: https://github.com/AIAYN-creator/campus-virtual-UV/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/AIAYN-creator/campus-virtual-UV/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/AIAYN-creator/campus-virtual-UV/releases/tag/v1.0.0
