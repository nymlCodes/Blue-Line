# BLUE LINE — Standardized 3D Asset & Delivery Specification

All 3D vehicle models, environment HDRIs, and studio plates must conform to this specification so the **single shared `CarModel` rig**, **`AssetManager`**, and **`EnvironmentStage`** operate uniformly across the Hero and 36–100+ collection vehicles.

---

## 1. Coordinate System, Scale & Origin
- **Scale**: Real-world meters (`1 Three.js unit = 1 meter`).
- **Up Axis**: `+Y` up.
- **Forward Direction**: `+Z` points toward the front bumper (vehicle faces forward along `+Z`).
- **Origin Pivot**: Centered on `X` and `Z`, with tire contact points resting cleanly on `Y = 0` (`min.y = 0`).
  - `scripts/optimize-models.mjs` enforces `center({ pivot: 'below' })`, provided the source model is already oriented `+Z` forward in meters.

---

## 2. Required Scene Hierarchy & Node Naming
Do **not** merge rotating wheel assemblies into the static chassis. Keep wheel transforms centered at each wheel hub's rotational axis so `applyDisplacementAndWheelSpin` rotates wheels cleanly around local `X`.

| Node / Material Name | Requirement | Purpose |
| :--- | :--- | :--- |
| `Wheel_FL` | **Required** | Front-left wheel + tire (+ rotating rotor if applicable) |
| `Wheel_FR` | **Required** | Front-right wheel + tire |
| `Wheel_RL` | **Required** | Rear-left wheel + tire |
| `Wheel_RR` | **Required** | Rear-right wheel + tire |
| `Body_Primary` | Recommended material | Primary body paint target for `paintOverrides` |
| `Body_Accent` | Required on Hero Veyron | Secondary livery/accent paint target (Electric Blue on Veyron) |
| `Headlights` / `Taillights` | Recommended material | Emissive surfaces driven during hero & room light-up |

> If a third-party model uses non-standard wheel node names and cannot be re-exported immediately, override `rig.wheelNodes` in that vehicle's manifest—prefer renaming in Blender during export.

---

## 3. Geometry, Material & Draw-Call Budgets (Initial Targets)
Merge static chassis, trim, and interior sub-meshes by shared material in Blender prior to export.

| Target Tier | Triangle Budget | Max Draw Calls | Max Texture Size | Compression | Target File Size |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Hero Veyron (`lod0`)** | `100k – 150k` | `<= 45` | `2048 × 2048` | Meshopt + KTX2 | `<= 14 MB` |
| **Collection (`lod0`)** | `80k – 150k` | `<= 45` | `2048 × 2048` | Meshopt + KTX2 | `<= 9 MB` |
| **Mobile (`lod1`)** | `35k – 60k` | `<= 25` | `1024 × 1024` | Meshopt + KTX2 | `<= 4 MB` |

- **Materials**: PBR `MeshStandardMaterial` or `MeshPhysicalMaterial` (clearcoat on car paint only; avoid stacking heavy transmission shaders on glass where simple tinted glossy physical glass performs better).
- **Textures**: Power-of-two dimensions only. Use Basis Universal **KTX2** (UASTC for normal/roughness/metallic maps; ETC1S for diffuse/baseColor) in production builds so textures remain compressed in GPU VRAM.

---

## 4. Two-Dimensional Studio Plates (`/explore` & OpenGraph)
Because `/explore` never mounts 36 simultaneous WebGL vehicles, every vehicle requires:
- **Explore Studio Plate (`posterImage`)**: `1600 × 900` (16:9) dark-studio render in `.webp` or `.avif`, `<= 150 KB`, centered composition matching BLUE LINE's Deep Black background (`#04060A`).
- **OpenGraph Share Card (`ogImage`)**: `1200 × 630` `.jpg` or `.webp`, `<= 180 KB`.

---

## 5. Processing & Validation Workflow
1. Place raw source `.glb` files inside `raw-assets/` (git-ignored), named by exact vehicle slug (e.g., `raw-assets/bugatti-veyron-grand-sport.glb`).
2. Run the normalization & compression pipeline:
   ```bash
   npm run optimize:models -- --input raw-assets/ --out public/assets/models --lod both
   ```
3. Validate catalog integrity and asset presence:
   ```bash
   npm run validate:catalog -- --check-assets
   ```
4. For production deployment, upload `public/assets/` to an edge CDN (Cloudflare R2 / S3) and set `NEXT_PUBLIC_ASSET_BASE_URL` in `.env`—no catalog code changes required.
