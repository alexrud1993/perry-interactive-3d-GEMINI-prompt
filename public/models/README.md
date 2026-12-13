# 3D Models Directory (`public/models/`)

Drop web-ready `.glb` / `.gltf` assets exported from **Blender** or **Unreal Engine** here to replace procedural blockouts without altering UI or application state.

## Export Conventions (Blender & Unreal Engine)

1. **Units & Axis:** Export in **meters**, **Y-up** (`glTF 2.0` standard; enable Y-up conversion in Unreal Engine glTF Exporter).
2. **Origin / Pivot:** Place the unit origin at its base center (`y = 0` at mounting/ground plane) or match the component anchor in `src/data/dimensions.ts`.
3. **Named Nodes:** Keep separable sub-assemblies (`DRY-01-BUF`, `DRY-01-DRY`, `DRY-01-COOL`, `DIS-01`, `STR-01`, `AIR-01`, `AIR-02`) as distinct meshes/groups so sectional cutaway and selection highlighting continue to work.
4. **Materials & Size:** Use PBR metallic-roughness materials (`galvanized_steel`, `perry_blue`, `structural_steel`) and keep textures <= 2048px for smooth laptop performance.
5. **Wiring:** Set `modelPath: "/models/<unit-id>.glb"` on the corresponding item in `src/data/equipment.ts` when integrating a GLB asset.
