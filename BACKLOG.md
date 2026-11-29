# Casa Clara — verification backlog

## 2026-11-29
- Canonical source: raw STATUS.md and mapa.md retrieved and read; neither indexes the project. Scoped searches for Casa Clara and Architecture returned no hits. Do not treat the current geometry as canonical.
- Mobile controls: pinch/wheel zoom in both modes, pointer capture cleanup, accessible control labels implemented on review branch. Browser execution pending.
- Guided tour: validate camera sightlines, finite route, manual interruption and portrait/landscape viewport.
- Geometry: verify original plan dimensions, openings and room adjacency before altering layout. Current glazed garden boundary and walk bounds require collision audit.
- Art direction: review material scale, furniture proportions, light balance and landscape against original Architecture Book; no visual approval yet.
- Performance: measure frame time, draw calls, GPU memory and loading on actual mobile; consider shared materials and instancing. No measured baseline yet.
- Stability: test WebGL failure, resize, background/resume, multitouch and keyboard access. Preserve main until validation.
