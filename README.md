# UAV Hardware & Protocol Explorer

Interactive 3D aerospace CAD visualizer built with **React 19**, **TypeScript**, **Three.js**, and **Tailwind CSS v4**. Explore industrial UAV airframes, inspect hardware subsystems, toggle exploded assembly views, and trace real-time communication buses (`DroneCAN`, `SPI/I2C/UART`, `Ethernet/MIPI/USB`, `HDMI/RTSP`).

**Live Demo:** [https://namthanh298.github.io/uav-visualization/](https://namthanh298.github.io/uav-visualization/)

---

## Features

- **Airframe Model Switcher (`QUAD-X` | `HEXA-6` | `VTOL`)**
  - **Quadcopter (`QUAD-X`)**: Classic 4-arm X-frame industrial multirotor with shared core avionics, 3D LiDAR, 77 GHz mmWave radar, RGB/Event camera, and 3-axis EO/IR thermal gimbal.
  - **Hexacopter (`HEXA-6`)**: Heavy-lift 6-arm (`60°`) carbon airframe with N+1 propulsion redundancy, 6× DroneCAN ESCs, Dual 6S LiPo + Dual Smart PMU, ballistic recovery parachute (FTS), tall T-shaped landing skids, and a **5-tier Heavy Cargo Payload System**:
    1. Vibration dampening mount (6 rubber damper balls)
    2. Smart winch drum & motorized spool
    3. Inline S-beam load cell / tension sensor
    4. Braided steel cable & servo quick-release hook
    5. Industrial/medical cargo crate (with toggleable `CARGO ON/OFF` button)
  - **VTOL QuadPlane (`VTOL`)**: Composite fuselage with high-aspect airfoil wings, winglets, twin carbon booms, 4+1 hybrid propulsion (4 lift + 1 rear pusher), 4 wing/tail servos, integrated belly cargo bay, and wing-mounted Pitot airspeed sensor.
- **Interactive Exploded View (`0% – 100%`)**: Smoothly separates every mechanical, avionics, sensor, power, and cargo layer with collision-free offsets and dynamically updated `TubeGeometry` / flat ribbon cables.
- **Protocol Highlighter**: Filter and illuminate live data/power bus routes with animated signal pulses:
  - `CAN Bus / DroneCAN` (ESC telemetry, GPS RTK, Smart PMU, Parachute FTS, Winch, Load Cell, Pitot, Servos)
  - `SPI / I2C / UART` (Internal IMU/Baro, LiDAR 1D/Sonar, Jetson MAVLink, Load Cell ADC, Pitot I2C, Wing Servos PWM)
  - `High-Speed: Ethernet / MIPI / USB` (3D LiDAR GbE, RGB/Event camera MIPI CSI-2 ribbon, mmWave Radar)
  - `Video Out: HDMI / RTSP` (EO/IR gimbal and Jetson OSD to digital VTX)
- **Hardware Inspector Panel**: Click any 3D component (or select from the top directory dropdown) to inspect its role, physical identification cues, interface/protocol specs, bus metrics, engineering rationale, and CAD coordinates.
- **Procedural Dark Industrial CAD Look**: 2×2 twill carbon fiber, brushed anodized aluminum, silkscreened PCBs, optical glass, opaque metallic Germanium LWIR lens, studio 3-point lighting, and PMREM environment reflections.

---

## Controls & Keyboard Shortcuts

| Action | Control / Shortcut |
| :--- | :--- |
| **Orbit / Pan / Zoom** | Left-drag / Right-drag / Scroll wheel |
| **Inspect component** | Click any 3D part (or use **Danh mục linh kiện** menu) |
| **Switch airframe** | Top switcher bar: `QUAD-X` \| `HEXA-6` \| `VTOL` |
| **Quick camera presets** | Keys `1` – `5` (or left preset bar) |
| **Exploded View** | Bottom slider (`0%`, `50%`, `100%` quick buttons) |
| **Highlight protocol bus** | Bottom dock protocol filter buttons |
| **Toggle cargo crate** | `CARGO ON/OFF` button in header *(Hexacopter only)* |
| **Toggle rotor spin** | `Space` (or `ROTORS ON/OFF` button) |
| **Reset view & assembly** | `R` (or `RESET` button) |
| **Close inspector panel** | `Esc` |

---

## Tech Stack

- **Build Tool:** Vite 6 + TypeScript 5
- **UI Framework:** React 19 + Tailwind CSS v4 + `lucide-react`
- **3D Engine:** Three.js (`OrbitControls`, `RoomEnvironment`, procedural `CanvasTexture` PBR materials)
- **Deployment:** GitHub Actions → GitHub Pages

---

## Project Structure

```text
├── .github/workflows/deploy.yml   # GitHub Pages CI/CD workflow
├── index.html
├── vite.config.ts                 # Configured with base: '/uav-visualization/'
└── src/
    ├── App.tsx                    # Root state & HUD orchestration
    ├── types/uav.ts               # Airframe, component, protocol & wire interfaces
    ├── data/
    │   ├── airframes.ts           # Metadata & overview cameras for Quad / Hexa / VTOL
    │   ├── components.ts          # Component specs, placements & airframe overrides
    │   ├── protocols.ts           # Protocol filters & dynamic wire routes per airframe
    │   └── cameraPresets.ts       # Quick camera presets per airframe
    ├── scene/
    │   ├── UavSceneEngine.ts      # WebGL renderer, raycasting, animations & switching
    │   ├── materials.ts           # Shared procedural textures & PBR material factory
    │   ├── lighting.ts            # Studio 3-point lighting & dark CAD floor grid
    │   ├── wiringBuilder.ts       # Dynamic TubeGeometry, MIPI ribbon & packet pulses
    │   └── builders/
    │       ├── airframeBuilder.ts
    │       ├── propulsionBuilder.ts
    │       ├── avionicsBuilder.ts
    │       ├── sensorsBuilder.ts
    │       └── payloadPowerBuilder.ts
    └── components/
        ├── Viewport3D.tsx
        ├── HudHeader.tsx
        ├── AirframeSwitcher.tsx
        ├── AirframeSummaryCard.tsx
        ├── CameraPresetBar.tsx
        ├── ControlDock.tsx
        ├── InspectorPanel.tsx
        └── HoverTooltip.tsx
```

---

## Local Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Type-check & build production bundle
npm run build

# Preview production build locally
npm run preview
```

> **Windows PowerShell note:** If script execution policy blocks `npm.ps1`, use `npm.cmd` (e.g., `npm.cmd run build`).
