# UAV Hardware & Protocol Explorer — Kế hoạch Kiến trúc & Triển khai 3D

Tài liệu này mô tả chi tiết kiến trúc phần mềm, cấu trúc module, hệ tọa độ không gian 3D (Bounding Box & Offset chống va chạm cho cả trạng thái lắp ráp lẫn Exploded View), vật liệu procedural, bố trí ánh sáng studio 3 điểm và ma trận giao thức kết nối cho ứng dụng đơn trang **UAV Hardware & Protocol Explorer**.

---

## 1. Công nghệ & Kiến trúc (Tech Stack)

| Thành phần | Công nghệ sử dụng | Vai trò kỹ thuật |
| :--- | :--- | :--- |
| **Build Tool** | Vite 6 + TypeScript 5 | Bundler tốc độ cao, kiểm tra kiểu nghiêm ngặt |
| **UI Framework** | React 19 | Quản lý trạng thái HUD, Inspector, Protocol Filter |
| **3D Engine** | Three.js (`three`, `OrbitControls`, `RoomEnvironment`) | Dựng hình Procedural Geometry, PBR Materials, Raycasting, Dynamic TubeGeometry |
| **Styling** | Tailwind CSS v4 (`@tailwindcss/vite`) | Glassmorphism Aerospace Telemetry HUD |
| **Icons** | `lucide-react` | Bộ icon kỹ thuật tối giản |
| **Typography** | `Space Grotesk` / `Inter` / `JetBrains Mono` | Phân cấp tiêu đề kỹ thuật, nội dung và thông số giao thức |

### Chiến lược tối ưu WebGL & Tương tác
- **Material Isolation**: Các texture procedural (`CanvasTexture` sợi carbon, nhôm phay, PCB mmWave, PCB Flight Controller, dây xoắn CAN) được chia sẻ toàn cục để tiết kiệm VRAM, nhưng mỗi cụm phần cứng có thể chọn (selectable component) sở hữu bản sao `Material` riêng để highlight phát sáng (emissive) khi hover/click và làm mờ (dimming) khi lọc giao thức mà không ảnh hưởng chéo.
- **Dynamic Wiring Memory Safety**: Khi người dùng kéo thanh trượt **Exploded View** (0% → 100%), hệ thống dây `TubeGeometry` và dải cáp dẹp `MIPI CSI-2` sẽ được cập nhật đường cong `CatmullRomCurve3` và gọi `.dispose()` trên mọi `BufferGeometry` cũ để giữ hiệu năng 60 FPS ổn định.
- **Orbit vs Click Separation**: Ghi nhận tọa độ `pointerdown` và chỉ kích hoạt Raycaster chọn bộ phận ở `pointerup` khi khoảng cách di chuyển `< 6px`.

---

## 2. Cấu trúc thư mục dự án (File Structure)

```text
uav-hardware-explorer/
├── IMPLEMENTATION_PLAN.md          # Tài liệu kiến trúc & bảng tọa độ 3D
├── index.html                      # Khai báo fonts & dark theme shell
├── package.json
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── main.tsx                    # Entry point React
    ├── index.css                   # Tailwind v4 + HUD styling + slider theme
    ├── App.tsx                     # Điều phối trạng thái HUD, phím tắt & Viewport3D
    ├── types/
    │   └── uav.ts                  # Interfaces: ComponentId, ProtocolFilter, Specs, WireRoute
    ├── data/
    │   ├── components.ts           # Dữ liệu kỹ thuật & tọa độ 3D của 13 cụm phần cứng
    │   ├── protocols.ts            # Định nghĩa 5 chế độ lọc & toàn bộ tuyến dây vật lý
    │   └── cameraPresets.ts        # 5 góc nhìn nhanh (phím tắt 1-5)
    ├── scene/
    │   ├── materials.ts            # Procedural CanvasTextures & PBR Material factory
    │   ├── lighting.ts             # Studio 3-point lighting, PMREM env, CAD grid floor
    │   ├── wiringBuilder.ts        # TubeGeometry, MIPI ribbon, PCB traces, packet pulses
    │   ├── UavSceneEngine.ts       # WebGLRenderer, OrbitControls, tweening, raycasting
    │   └── builders/
    │       ├── airframeBuilder.ts      # Khung carbon 2 tầng, khay giữa, 4 tay ống, 4 chân đáp
    │       ├── propulsionBuilder.ts    # 4 motor khe tản nhiệt + cuộn đồng, cánh quạt, 4 ESC
    │       ├── avionicsBuilder.ts      # FC (IMU/Baro), Jetson Orin, GPS mast, VTX
    │       ├── sensorsBuilder.ts       # LiDAR 3D, LiDAR 1D/Sonar, mmWave Radar, Cam RGB/Event
    │       └── payloadPowerBuilder.ts  # Gimbal 3 trục (RGB + Germanium Thermal), Pin LiPo & PMU
    └── components/
        ├── Viewport3D.tsx          # Bridge giữa React và UavSceneEngine
        ├── HudHeader.tsx           # Tiêu đề HUD + Directory 13 module + Quick Toggles
        ├── CameraPresetBar.tsx     # Thanh chọn nhanh góc nhìn camera
        ├── ControlDock.tsx         # Thanh trượt Exploded View & Protocol Highlighter
        ├── HoverTooltip.tsx        # Tooltip nổi bám theo con trỏ chuột
        └── InspectorPanel.tsx      # Side Panel kính mờ hiển thị thông số kỹ thuật chi tiết
```

---

## 3. Thiết kế Hệ tọa độ 3D & Bounding Box Chống va chạm

### Quy ước hệ tọa độ
- Hệ tọa độ tay phải (Right-handed), trục **Y hướng lên (+Y = Dorsal/Up)**.
- Tỉ lệ quy đổi: **`1.0 unit = 100 mm`** (chiều dài sải tay chéo đường kính motor ~693 mm).
- **`+Z`**: Mũi drone (Nose / Front)
- **`-Z`**: Đuôi drone (Tail / Rear)
- **`+X`**: Bên phải drone (Starboard / Right)
- **`-X`**: Bên trái drone (Port / Left)
- **`-Y`**: Gầm bụng drone (Ventral / Down)
- **Mặt sàn CAD tham chiếu**: `Y = -2.25`

### Bảng tọa độ lắp ráp (0%) & Vector tách lớp Exploded View (100%)

| ID Module | Tên bộ phận | Tâm `(X, Y, Z)` | Bounding Box `[Xmin..Xmax] × [Ymin..Ymax] × [Zmin..Zmax]` | Explode Offset `Δ(X, Y, Z)` | Khe hở kỹ thuật (Clearance) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `frame_chassis` (Bottom) | Tấm khung carbon dưới | `(0, -0.03, 0)` | `[-1.05..1.05] × [-0.06..0.00] × [-1.35..1.35]` | `(0, 0, 0)` (Gốc neo) | Gốc tham chiếu cho toàn khung |
| `frame_chassis` (Mid) | Khay điện tử giảm chấn | `(0, 0.44, 0)` | `[-0.62..0.62] × [0.42..0.46] × [-0.65..0.65]` | `(0, +0.55, 0)` | Cách Jetson bên dưới `0.06` |
| `frame_chassis` (Top) | Tấm khung carbon trên | `(0, 0.91, 0)` | `[-1.00..1.00] × [0.88..0.94] × [-1.25..1.25]` | `(0, +1.55, 0)` | Cách FC bên dưới `0.14` |
| `frame_chassis` (Standoffs) | 8 trụ nhôm lục giác CNC | `(±0.92, 0.44, ±1.15 / ±0.40)` | `Y ∈ [0.00..0.88]` | `(0, +0.78, 0)` | Nằm sát biên, không chạm bo mạch |
| `frame_chassis` (Arms) | 4 tay ống carbon (X 45°) | Clamp `r=1.15` → Motor `r=3.465` | `|X|,|Z|: 0.81→2.45`, `Y ∈ [0.31..0.53]` | `(±0.39, 0, ±0.39)` | Ngoài khoang điện tử trung tâm |
| `frame_chassis` (Gear) | 4 chân chống + 2 thanh trượt | `(±1.38, -2.18, 0)` | Strut `(±0.82,-0.06,±0.95)→(±1.38,-2.18,±0.95)`, đệm `Y=-2.25` | `(±0.55, -1.35, 0)` | Chạm chuẩn mặt sàn `Y=-2.25` |
| `companion_computer` | Máy tính AI (Jetson Orin) | `(0, 0.19, 0.10)` | `[-0.45..0.45] × [0.02..0.36] × [-0.425..0.625]` | `(0, +0.25, +0.15)` | Cách đáy `0.02`, cách khay giữa `0.06` |
| `flight_controller` | Bộ điều khiển bay (FC) | `(0, 0.61, 0.00)` | `[-0.34..0.34] × [0.48..0.74] × [-0.41..0.41]` | `(0, +0.92, 0)` | Cách khay giữa `0.02`, cách nóc `0.14` |
| `lidar_3d` | LiDAR 3D quét 360° | `(0, 1.48, 0.35)` | Đế `Y∈[0.94..1.18]`, Puck `r=0.36`, `Y∈[1.18..1.78]`, `Z∈[-0.01..0.71]` | `(0, +2.65, +0.25)` | Tầm nhìn trên nóc thông thoáng |
| `gps_compass` | GPS RTK & La bàn trên cột | `(0, 2.02, -0.95)` | Cột `Y∈[0.94..1.94]`, Đĩa `r=0.32`, `Y∈[1.94..2.10]`, `Z∈[-1.27..-0.63]` | `(0, +2.85, -0.55)` | Cách LiDAR 3D `0.62` theo trục Z |
| `video_tx` | Bộ phát hình HD / VTX | `(0.62, 1.02, -1.00)` | `[0.44..0.80] × [0.94..1.10] × [-1.16..-0.84]`, ăng-ten `Y∈[1.10..1.72]` | `(+0.55, +2.25, -0.55)` | Đặt lệch phải phía sau, tránh cột GPS |
| `radar_mmwave` | Radar sóng mm 77 GHz | `(0, 0.62, 1.44)` | `[-0.36..0.36] × [0.42..0.82] × [1.39..1.49]` | `(0, +0.55, +1.35)` | Cách Camera mũi `0.12` theo trục Y |
| `camera_rgb_event` | Camera RGB AI / Event | `(0, 0.16, 1.48)` | `[-0.32..0.32] × [0.02..0.30] × [1.33..1.63]` | `(0, -0.05, +1.45)` | Nối Jetson bằng cáp dẹp MIPI |
| `gimbal_thermal` | Gimbal 3 trục + Thermal | `(0, -0.78, 0.68)` | `[-0.44..0.44] × [-1.04..-0.06] × [0.35..0.97]` | `(0, -1.25, +0.45)` | Khoảng sáng gầm tới sàn `1.21` |
| `lidar_1d_sonar` | LiDAR 1D & Siêu âm | `(0, -0.19, -0.18)` | `[-0.28..0.28] × [-0.31..-0.07] × [-0.34..-0.02]` | `(0, -0.75, -0.10)` | Cách Gimbal `0.41`, cách Pin `0.18` |
| `battery_power` | Pin LiPo 6S & PMU | `(0, -0.51, -1.08)` | Pin `[-0.52..0.52] × [-0.82..-0.20] × [-1.64..-0.52]`, PMU `Y∈[-0.20..-0.06]` | `(0, -0.85, -1.15)` | Cân bằng trọng tâm phía sau gầm |
| `esc_units` | 4x Bộ điều tốc FOC ESC | `r=2.20` (`|X|,|Z|=1.556`) | `Y ∈ [0.11..0.29]` (gắn dưới mỗi tay ống) | `(±0.67, -0.38, ±0.67)` | Tản nhiệt trực tiếp trong luồng gió quạt |
| `propulsion_motors` | 4x Motor & 4x Cánh quạt | `(±2.45, 0.76/1.03, ±2.45)` | Motor `r=0.36, Y∈[0.59..0.93]`; Cánh `r=1.62` | Motor `(±0.85,+0.45,±0.85)` / Cánh `(±0.85,+1.25,±0.85)` | Khoảng hở 2 cánh kề = `1.66`; tới cụm trung tâm ≥ `0.57` |

### Kiểm chứng va chạm khi Exploded View = 100%
- **Chiều đứng (+Y)**: `Bottom Plate (0.00)` → `Jetson (0.44)` → `Mid Tray (0.99)` → `Flight Controller (1.53)` → `Top Plate (2.46)` → `VTX (3.27)` → `LiDAR 3D (4.13)` → `GPS Puck (4.87)`. Mỗi tầng cách nhau tối thiểu `0.30–0.65` unit, hoàn toàn không giao cắt.
- **Chiều đứng (-Y)**: `Bottom Plate (-0.06)` → `1D LiDAR/Sonar (-0.94)` → `Battery/PMU (-1.36)` → `Gimbal (-2.03)` → `Landing Gear (-3.53)`.
- **Chiều ngang & X-axis**: 4 tay ống, 4 ESC, 4 motor, 4 cánh quạt tịnh tiến hướng tâm ra ngoài `±0.39` → `±0.85`, mở rộng tối đa khoảng trống quanh thân.

---

## 4. Ma trận Giao thức & Hệ thống Dây dẫn (Protocol Wiring Matrix)

| Bộ lọc (`ProtocolFilter`) | Màu chủ đạo | Các tuyến dây vật lý được làm sáng | Chuẩn giao tiếp & Đặc tính |
| :--- | :--- | :--- | :--- |
| **`ALL`** | Đa sắc thực tế | Hiển thị toàn bộ dây dẫn, cáp bện, cáp dẹp MIPI và pulse tín hiệu | Tổng quan kiến trúc phần cứng UAV |
| **`CAN_BUS`** | `#facc15` (Amber/Gold) | FC ↔ GPS/Compass, FC ↔ 4× ESC, FC ↔ Smart PMU, FC ↔ Gimbal Controller | **DroneCAN / CAN 2.0B (1 Mbps)** — Cáp xoắn đôi vi sai chống nhiễu EMI mạnh |
| **`LOW_SPEED`** | `#38bdf8` (Sky Cyan) | Nội bộ FC (IMU 1/2/3 & Barometer), FC ↔ LiDAR 1D / Sonar, FC ↔ Companion Computer (Telemetry) | **SPI / I2C / UART** — Độ trễ cực thấp (micro-giây), polling tần số cao |
| **`HIGH_SPEED`** | `#c084fc` (Neon Violet) | Camera RGB/Event ↔ Jetson Orin (MIPI ribbon phẳng), LiDAR 3D ↔ Jetson Orin (Gigabit Ethernet), Radar mmWave ↔ Jetson Orin (USB 3.0 / Ethernet) | **Ethernet / MIPI CSI-2 / USB 3.0** — Băng thông Gbps cho AI Vision & Point Cloud |
| **`VIDEO_OUT`** | `#fb7185` (Coral Rose) | Gimbal Camera ↔ Digital VTX (Micro-HDMI), Jetson Orin ↔ Digital VTX (RTSP/Ethernet) | **HDMI / RTSP H.265** — Độ trễ truyền hình ảnh HD thấp xuống trạm mặt đất |

---

## 5. Vật liệu Procedural & Ánh sáng Studio 3 Điểm

- **Carbon Fiber 2×2 Twill**: CanvasTexture chéo tạo hiệu ứng dệt bóng mờ (diffuse + bump + roughness map).
- **Brushed Anodized Aluminum**: Vệt phay xước ngang cho khung gá, heatsink Jetson, vỏ LiDAR và trụ lục giác.
- **PCB mmWave 77 GHz**: Nền Rogers xanh đậm kết hợp dàn anten patch đồng mạ vàng 3TX×4RX lộ thiên.
- **PCB Flight Controller**: Bo mạch đen nhám in lụa ký hiệu chip `STM32H7`, `IMU1/2/3`, `BARO`, `CAN1`, `SPI`.
- **Optical Glass & Germanium Lens**:
  - Thấu kính RGB quang học trong suốt (`transmission: 0.88`, `ior: 1.52`, phủ AR xanh cyan nhẹ).
  - Thấu kính camera nhiệt LWIR **Germanium** vàng đục ánh kim (`metalness: 0.93`, `roughness: 0.12`, `#d19a2e`).
- **Studio 3-Point Lighting**:
  - Key Light ấm (`#fff8f0`, intensity `2.6`, shadow map `2048×2048`, frustum mở rộng `±8.5` cho sải cánh VTOL)
  - Fill Light xanh lạnh (`#8bb8ff`, intensity `1.2`)
  - Rim Light cyan tách viền (`#b8ecff`, intensity `1.8`)
  - Môi trường phản xạ `PMREMGenerator` + `RoomEnvironment` kết hợp lưới CAD nền tối `#080c14`.

---

## 6. Kiến trúc Đa Khung Vỏ (Airframe Model Switcher: `quad` | `hexa` | `vtol`)

### Nguyên tắc Refactoring & Tái sử dụng
- **Giữ nguyên 100% Quadcopter mặc định**: Mọi tọa độ, hình học, tuyến dây và thông số của `QUAD-X` không bị thay đổi.
- **Tái sử dụng lõi dùng chung (`visibleIn: ['quad', 'hexa', 'vtol']`)**: Flight Controller, Jetson Orin, GPS RTK, LiDAR 3D, LiDAR 1D/Sonar, Radar 77GHz, Camera RGB/Event, Gimbal EO/IR, VTX, Smart Battery/PMU, ESC, Motor và Khung vỏ sử dụng `placements` & `overrides` theo từng `AirframeType` thông qua `getResolvedComponentSpec(id, airframe)`.
- **Module đặc thù theo khung**:
  - **Hexacopter (`hexa`)**: `ballistic_parachute` (`SAF-PRS`, DroneCAN FTS).
  - **VTOL (`vtol`)**: `airspeed_pitot` (`SEN-ASP`, I2C + DroneCAN), `wing_servos` (`ACT-SRV`, PWM + DroneCAN), `cargo_bay` (`PAY-CRG`).
- **Không rò rỉ bộ nhớ GPU**: `MaterialFactory.clearMaterials()` giải phóng toàn bộ material theo từng khung nhưng giữ lại các `CanvasTexture` dùng chung; `WiringSystem.rebuild(...)` hủy toàn bộ `TubeGeometry`/material dây cũ và tạo lại tuyến dây đúng khung tại giá trị `explosion` hiện tại.

### File mới & File được nâng cấp
- **Mới**: `src/data/airframes.ts`, `src/components/AirframeSwitcher.tsx`, `src/components/AirframeSummaryCard.tsx`.
- **Nâng cấp**: `src/types/uav.ts`, `src/data/components.ts`, `src/data/protocols.ts`, `src/data/cameraPresets.ts`, `src/scene/materials.ts`, `src/scene/lighting.ts`, `src/scene/wiringBuilder.ts`, `src/scene/builders/*`, `src/scene/UavSceneEngine.ts`, `src/components/Viewport3D.tsx`, `src/components/HudHeader.tsx`, `src/components/CameraPresetBar.tsx`, `src/components/ControlDock.tsx`, `src/components/InspectorPanel.tsx`, `src/components/HoverTooltip.tsx`, `src/App.tsx`.

### Bảng tọa độ bổ sung cho Hexacopter (`HEXA-6`) & Hệ Thống Chở Hàng Nặng (`droneRoot.position.y = +1.20`, sàn tại `local Y = -3.45`)

| ID Module | Tâm lắp ráp `(X, Y, Z)` | Explode Offset `Δ(X, Y, Z)` | Ghi chú kỹ thuật |
| :--- | :--- | :--- | :--- |
| `frame_chassis` | `(0, 0.44, 0)` | Chân đáp `(±0.85, 0, 0)` | Tấm carbon lục giác `r=1.48`, 6 tay `60°`, **Tall T-Skids** `X=±1.98`, chạm sàn `local Y=-3.45` (`world -2.25`) |
| `gps_compass` | `(-0.68, 2.02, -0.92)` | `(-0.45, 2.85, -0.55)` | Đặt lệch trái để nhường nóc sau cho Dù FTS |
| `video_tx` | `(0.74, 1.02, -0.92)` | `(0.55, 2.25, -0.55)` | Đặt lệch phải đối xứng với cột GPS |
| `ballistic_parachute` | `(0, 1.25, -0.82)` | `(0, 2.55, -0.65)` | Ống dù đạn đạo màu cam an toàn, kích hoạt qua DroneCAN |
| `battery_power` | `(0, -0.44, -0.48)` | `(0, -0.65, -0.95)` | Dual 6S LiPo mở rộng `X=±1.02` + Dual Smart PMU sau (`Z=-0.82`), chừa hành lang `1.54u` cho tời |
| `lidar_1d_sonar` | `(0, -0.18, 0.56)` | `(0, -0.75, 0.25)` | Nằm giữa Gimbal và giá giảm chấn |
| `gimbal_thermal` | `(0, -0.78, 1.15)` | `(0, -1.05, 0.65)` | Đẩy về trước tránh cụm cargo trung tâm |
| `cargo_winch` (Damper) | `(0, -0.20, -0.15)` | `(0, -0.28, 0)` | 2 tấm kẹp + 6 quả cầu cao su giảm chấn (`local Y ∈ [-0.34, -0.06]`) |
| `cargo_winch` (Winch) | `(0, -0.57, -0.15)` | `(0, -0.58, 0)` | Ròng rọc cuộn cáp kim loại, motor hông, hộp DroneCAN (`local Y ∈ [-0.80, -0.34]`) |
| `load_cell_sensor` | `(0, -0.97, -0.15)` | `(0, -0.78, 0)` | Cảm biến lực căng S-Beam + amp HX711 (`local Y ∈ [-1.12, -0.82]`) |
| `cargo_winch` (Hook) | `(0, -1.39, -0.15)` | `(0, -0.82, 0)` | Cáp thép bện ngắn + móc khóa tự động servo (`local Y ∈ [-1.66, -1.12]`) |
| `cargo_crate` | `(0, -2.08, -0.15)` | `(0, -0.90, 0)` | Kiện hàng `1.28×0.84×1.02`, tại Exploded 100% đạt `local Y_min=-3.40` (cách sàn `0.05`) |
| `esc_units` | `r=2.60` (`30°..330°`) | `0.78 × dir, Y=-0.42` | 6× FOC ESC nối mạng DroneCAN chịu lỗi |
| `propulsion_motors` | `r=4.15` (`30°..330°`) | `1.00 × dir, Y=+0.48/+1.32` | 6× Motor lớn + cánh carbon `r=1.58` (dự phòng N+1) |

### Bảng tọa độ bổ sung cho VTOL QuadPlane (`VTOL`)

| ID Module | Tâm lắp ráp `(X, Y, Z)` | Explode Offset `Δ(X, Y, Z)` | Ghi chú kỹ thuật |
| :--- | :--- | :--- | :--- |
| `frame_chassis` | `(0, 0.40, -0.25)` | `(0, 0, 0)` | Thân composite, cánh bằng sải `|X|≤5.40`, Twin Booms `X=±2.10`, đuôi chữ H |
| `flight_controller` | `(0, 0.48, 0.25)` | `(0, 1.05, 0)` | Bên trong khoang điện tử thân trước |
| `companion_computer` | `(0, 0.14, 0.30)` | `(0, 0.35, 0.15)` | Dưới khay FC |
| `battery_power` | `(0, 0.12, -0.82)` | `(0, -0.35, -0.55)` | Gói pin endurance giấu kín trong thân sau |
| `cargo_bay` | `(0, -0.26, -0.10)` | `(0, -1.05, -0.10)` | Khoang hàng hóa khí động học tích hợp bụng |
| `airspeed_pitot` | `(3.55, 0.58, 0.85)` | `(1.15, 0.55, 0.75)` | Ống Pitot kim loại nhô mũi cánh phải (I2C + DroneCAN) |
| `wing_servos` | `(±3.35, 0.56, -0.42)` & `(±1.35, 1.56, -3.12)` | `(±1.15, 0.78, -0.25)` / `(0, 0.65, -1.10)` | 2× Aileron Servo + 2× Tail Elevator Servo (PWM + DroneCAN) |
| `esc_units` | Lift `(±2.10, 0.34, +1.35/-1.25)` · Pusher `(0, 0.32, -1.65)` | `(±0.75, -0.32, ±0.20)` / `(0, -0.25, -0.85)` | 4+1 Hybrid FOC ESC trên DroneCAN |
| `propulsion_motors` | Lift `(±2.10, 0.78, +2.05/-1.95)` · Pusher `(0, 0.32, -2.30)` | `(±0.75, +0.55/+1.30, ±0.35)` / `(0, 0, -1.25/-1.85)` | 4 motor nâng + 1 motor đẩy trục `-Z` |

### Protocol Highlighter trên 3 khung
- Khi chuyển sang **VTOL** và bật **`CAN Bus / DroneCAN`** hoặc **`SPI / I2C / UART`**, hệ thống tự động làm sáng cả **`airspeed_pitot`** (ống Pitot) lẫn **`wing_servos`** (4 servo cánh/đuôi) cùng các tuyến dây tương ứng.
- Khi chuyển sang **Hexacopter** và bật **`CAN Bus / DroneCAN`**, toàn bộ 6 tuyến ESC, Dual BMS PMU, GPS RTK, Gimbal và **`ballistic_parachute`** được làm sáng đồng bộ.
