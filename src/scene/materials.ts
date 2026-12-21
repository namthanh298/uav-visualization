import * as THREE from 'three';

export interface ProceduralTextures {
  carbonMap: THREE.CanvasTexture;
  carbonBump: THREE.CanvasTexture;
  brushedMetalBump: THREE.CanvasTexture;
  radarPcbMap: THREE.CanvasTexture;
  fcPcbMap: THREE.CanvasTexture;
  twistedCanMap: THREE.CanvasTexture;
  mipiRibbonMap: THREE.CanvasTexture;
  sonarMeshMap: THREE.CanvasTexture;
  batteryLabelMap: THREE.CanvasTexture;
  cargoLabelMap: THREE.CanvasTexture;
}

export interface MaterialFactory {
  textures: ProceduralTextures;
  createCarbon: (repeatX?: number, repeatY?: number) => THREE.MeshStandardMaterial;
  createAnodized: (color: number, roughness?: number, metalness?: number) => THREE.MeshStandardMaterial;
  createOpticalGlass: (tint?: number) => THREE.MeshPhysicalMaterial;
  createGermaniumLens: () => THREE.MeshPhysicalMaterial;
  createCopperCoil: () => THREE.MeshStandardMaterial;
  createRubber: (color?: number) => THREE.MeshStandardMaterial;
  createPcb: (map?: THREE.CanvasTexture, color?: number) => THREE.MeshStandardMaterial;
  createEmissiveAccent: (color: number, intensity?: number) => THREE.MeshStandardMaterial;
  clearMaterials: () => void;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureRepeat(tex: THREE.CanvasTexture, rx: number, ry: number, srgb = true): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = 8;
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 2x2 Twill Carbon Fiber woven texture (albedo + bump)
 */
function createCarbonTextures(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 256;
  const [cMap, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);

  ctx.fillStyle = '#11161f';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#505050';
  bCtx.fillRect(0, 0, size, size);

  const cell = 32;
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const i = (x / cell) | 0;
      const j = (y / cell) | 0;
      const diag = (i + j) % 4;
      const isWarp = diag < 2;

      if (isWarp) {
        const g = ctx.createLinearGradient(x, y, x + cell, y);
        g.addColorStop(0, '#161b24');
        g.addColorStop(0.5, '#313a49');
        g.addColorStop(1, '#121720');
        ctx.fillStyle = g;
        ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);

        // Micro filament lines
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        ctx.lineWidth = 1;
        for (let k = 4; k < cell; k += 5) {
          ctx.beginPath();
          ctx.moveTo(x + 1, y + k);
          ctx.lineTo(x + cell - 1, y + k);
          ctx.stroke();
        }

        const bg = bCtx.createLinearGradient(x, y, x + cell, y);
        bg.addColorStop(0, '#707070');
        bg.addColorStop(0.5, '#e8e8e8');
        bg.addColorStop(1, '#686868');
        bCtx.fillStyle = bg;
        bCtx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
      } else {
        const g = ctx.createLinearGradient(x, y, x, y + cell);
        g.addColorStop(0, '#0f131b');
        g.addColorStop(0.5, '#252c38');
        g.addColorStop(1, '#0d1118');
        ctx.fillStyle = g;
        ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);

        ctx.strokeStyle = 'rgba(255,255,255,0.045)';
        ctx.lineWidth = 1;
        for (let k = 4; k < cell; k += 5) {
          ctx.beginPath();
          ctx.moveTo(x + k, y + 1);
          ctx.lineTo(x + k, y + cell - 1);
          ctx.stroke();
        }

        const bg = bCtx.createLinearGradient(x, y, x, y + cell);
        bg.addColorStop(0, '#585858');
        bg.addColorStop(0.5, '#c8c8c8');
        bg.addColorStop(1, '#585858');
        bCtx.fillStyle = bg;
        bCtx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
      }
    }
  }

  return {
    map: configureRepeat(new THREE.CanvasTexture(cMap), 3, 3, true),
    bump: configureRepeat(new THREE.CanvasTexture(cBump), 3, 3, false),
  };
}

/**
 * Brushed anodized aluminum directional micro-grain
 */
function createBrushedMetalBump(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y++) {
    const shade = 105 + Math.floor(Math.random() * 48);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, 256, 1);
  }
  // Subtle streaks
  for (let i = 0; i < 180; i++) {
    const y = Math.random() * 256;
    const x = Math.random() * 200;
    const len = 30 + Math.random() * 140;
    const v = Math.random() > 0.5 ? 190 : 70;
    ctx.fillStyle = `rgba(${v},${v},${v},0.16)`;
    ctx.fillRect(x, y, len, 1);
  }
  return configureRepeat(new THREE.CanvasTexture(canvas), 2, 2, false);
}

/**
 * 77 GHz mmWave Radar exposed gold patch antenna array PCB
 */
function createRadarPcbTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 320);

  // Dark teal Rogers RO3003 substrate
  ctx.fillStyle = '#0d3b2e';
  ctx.fillRect(0, 0, 512, 320);

  // Subtle substrate weave
  ctx.strokeStyle = 'rgba(255,255,255,0.03)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 512; i += 8) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 320);
    ctx.stroke();
  }

  // Gold edge border ring + mounting vias
  ctx.strokeStyle = '#d4a024';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 492, 300);

  const drawPatchColumn = (cx: number, rows: number, patchW: number, patchH: number, gap: number) => {
    const totalH = rows * patchH + (rows - 1) * gap;
    const startY = (320 - totalH) / 2 - 12;

    // Central series-feed trace
    ctx.strokeStyle = '#f2c14e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, startY);
    ctx.lineTo(cx, startY + totalH + 34);
    ctx.stroke();

    // Copper gold gradient patches
    for (let r = 0; r < rows; r++) {
      const py = startY + r * (patchH + gap);
      const grad = ctx.createLinearGradient(cx - patchW / 2, py, cx + patchW / 2, py + patchH);
      grad.addColorStop(0, '#ffd966');
      grad.addColorStop(0.5, '#e5aa28');
      grad.addColorStop(1, '#c98a12');
      ctx.fillStyle = grad;
      ctx.fillRect(cx - patchW / 2, py, patchW, patchH);
      ctx.strokeStyle = '#ffe999';
      ctx.lineWidth = 1;
      ctx.strokeRect(cx - patchW / 2, py, patchW, patchH);
    }

    // Impedance matching stub
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.arc(cx, startY + totalH + 34, 4, 0, Math.PI * 2);
    ctx.fill();
  };

  // Left: 3 TX series-fed patch columns
  [68, 118, 168].forEach((x) => drawPatchColumn(x, 4, 24, 34, 18));

  // Center isolation trench & feed lines
  ctx.strokeStyle = '#e5aa28';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(222, 32);
  ctx.lineTo(222, 265);
  ctx.stroke();
  ctx.setLineDash([]);

  // Right: 4 RX series-fed patch columns
  [276, 326, 376, 426].forEach((x) => drawPatchColumn(x, 4, 24, 34, 18));

  // Perimeter gold stitching vias
  ctx.fillStyle = '#f2c14e';
  for (let x = 24; x <= 488; x += 22) {
    ctx.beginPath();
    ctx.arc(x, 22, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, 298, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // White aerospace silkscreen
  ctx.fillStyle = '#e2f1ec';
  ctx.font = 'bold 17px monospace';
  ctx.fillText('77GHz MIMO RADAR', 34, 286);
  ctx.font = 'bold 13px monospace';
  ctx.fillStyle = '#a7f3d0';
  ctx.fillText('TX1   TX2   TX3', 52, 46);
  ctx.fillText('RX1   RX2   RX3   RX4', 260, 46);
  ctx.fillStyle = '#facc15';
  ctx.fillText('RO3003 · 3TX/4RX', 320, 286);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Flight Controller matte-black PCB with labeled IMU1/2/3, BARO, STM32H7
 */
function createFcPcbTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);

  ctx.fillStyle = '#0e1726';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle internal ground plane grid
  ctx.strokeStyle = 'rgba(56,189,248,0.08)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 512; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Gold trace routing buses
  ctx.strokeStyle = '#38bdf8';
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 3;
  const route = (pts: [number, number][]) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
  };
  route([[256, 256], [256, 150], [340, 110]]);
  route([[256, 256], [190, 256], [140, 160]]);
  route([[256, 256], [190, 320], [140, 360]]);
  route([[256, 256], [350, 256], [410, 320]]);
  route([[256, 256], [350, 350], [380, 410]]);
  ctx.globalAlpha = 1;

  // Gold pads around edges (JST headers)
  ctx.fillStyle = '#eab308';
  for (let x = 80; x <= 432; x += 22) {
    ctx.fillRect(x, 28, 12, 16);
    ctx.fillRect(x, 468, 12, 16);
  }

  // Silkscreen border & arrow
  ctx.strokeStyle = 'rgba(226,232,240,0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 20, 472, 472);

  // Forward arrow
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.moveTo(256, 52);
  ctx.lineTo(274, 84);
  ctx.lineTo(238, 84);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('FWD', 238, 108);
  ctx.fillText('FC-H7 PRO', 44, 72);

  ctx.font = 'bold 17px monospace';
  ctx.fillStyle = '#7dd3fc';
  ctx.fillText('IMU1', 108, 198);
  ctx.fillText('IMU2', 322, 148);
  ctx.fillText('IMU3', 332, 340);
  ctx.fillStyle = '#fde047';
  ctx.fillText('BARO', 110, 404);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText('STM32H753', 202, 306);
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('CAN1  CAN2  SPI  I2C  UART', 132, 452);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Twisted-pair yellow/green/black CAN Bus cable texture
 */
function createTwistedCanTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 128, 128);

  const colors = ['#facc15', '#15803d', '#0f172a', '#eab308'];
  for (let i = -128; i < 256; i += 16) {
    ctx.strokeStyle = colors[(Math.abs(i / 16) | 0) % colors.length];
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 128, 128);
    ctx.stroke();
  }
  return configureRepeat(new THREE.CanvasTexture(canvas), 8, 1, true);
}

/**
 * Kapton orange MIPI CSI-2 flat flex ribbon cable texture
 */
function createMipiRibbonTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 64);
  ctx.fillStyle = '#c86a1f';
  ctx.fillRect(0, 0, 256, 64);

  // Fine copper differential trace stripes
  for (let y = 6; y < 58; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? '#f6b15a' : '#8f4610';
    ctx.fillRect(0, y, 256, 2);
  }
  // Silkscreen marker
  ctx.fillStyle = '#fff7ed';
  ctx.font = 'bold 10px monospace';
  ctx.fillText('MIPI CSI-2 4-LANE', 70, 36);
  return configureRepeat(new THREE.CanvasTexture(canvas), 1, 1, true);
}

/**
 * Brushed ultrasonic transducer mesh
 */
function createSonarMeshTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, 0, 128, 128);

  ctx.fillStyle = '#1e293b';
  for (let y = 8; y < 128; y += 10) {
    for (let x = 8; x < 128; x += 10) {
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Smart LiPo Battery industrial label
 */
function createBatteryLabelTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 160);
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 512, 160);

  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 18, 160);
  ctx.fillRect(494, 0, 18, 160);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('UAV-PWR 6S', 40, 58);

  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 42px monospace';
  ctx.fillText('22000 mAh', 40, 114);

  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('22.2V · 488Wh', 300, 62);
  ctx.fillText('SMART CAN BMS', 300, 108);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Industrial Heavy Cargo / Medical Payload warning & spec label
 */
function createCargoLabelTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 224);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 224);

  // Diagonal hazard stripe top & bottom bands
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 512, 24);
  ctx.rect(0, 200, 512, 24);
  ctx.clip();
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 0, 512, 224);
  ctx.fillStyle = '#111827';
  for (let x = -24; x < 540; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 14, 0);
    ctx.lineTo(x - 10, 224);
    ctx.lineTo(x - 24, 224);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Outer technical border
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 32, 492, 160);

  // Left medical cross badge
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(28, 52, 54, 54);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(48, 60, 14, 38);
  ctx.fillRect(36, 72, 38, 14);

  // Primary stencil typography
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('HEAVY CARGO · 6.5 KG', 100, 74);

  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 17px monospace';
  ctx.fillText('MEDICAL / INDUSTRIAL PAYLOAD', 100, 102);

  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('CG LOCKED · MAX 8.0 KG', 28, 146);
  ctx.fillText('WINCH QUICK-RELEASE · DRONECAN', 28, 170);

  // Crisp barcode graphic on right
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(354, 126, 130, 52);
  ctx.fillStyle = '#0f172a';
  const bars = [4, 2, 6, 3, 2, 5, 2, 4, 3, 6, 2, 3, 5, 2, 4, 2, 5, 3];
  let bx = 362;
  bars.forEach((w, idx) => {
    if (idx % 2 === 0) ctx.fillRect(bx, 132, w, 40);
    bx += w + 2.4;
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createMaterialFactory(): MaterialFactory {
  const { map: carbonMap, bump: carbonBump } = createCarbonTextures();
  const textures: ProceduralTextures = {
    carbonMap,
    carbonBump,
    brushedMetalBump: createBrushedMetalBump(),
    radarPcbMap: createRadarPcbTexture(),
    fcPcbMap: createFcPcbTexture(),
    twistedCanMap: createTwistedCanTexture(),
    mipiRibbonMap: createMipiRibbonTexture(),
    sonarMeshMap: createSonarMeshTexture(),
    batteryLabelMap: createBatteryLabelTexture(),
    cargoLabelMap: createCargoLabelTexture(),
  };

  const trackedMaterials: THREE.Material[] = [];
  const track = <T extends THREE.Material>(m: T): T => {
    trackedMaterials.push(m);
    return m;
  };

  return {
    textures,
    createCarbon: (rx = 2.5, ry = 2.5) => {
      const m = new THREE.MeshStandardMaterial({
        map: textures.carbonMap,
        bumpMap: textures.carbonBump,
        bumpScale: 0.015,
        roughness: 0.36,
        metalness: 0.28,
      });
      if (rx !== 3 || ry !== 3) {
        const mapClone = textures.carbonMap.clone();
        mapClone.repeat.set(rx, ry);
        mapClone.needsUpdate = true;
        const bumpClone = textures.carbonBump.clone();
        bumpClone.repeat.set(rx, ry);
        bumpClone.needsUpdate = true;
        m.map = mapClone;
        m.bumpMap = bumpClone;
      }
      return track(m);
    },
    createAnodized: (color: number, roughness = 0.28, metalness = 0.85) =>
      track(
        new THREE.MeshStandardMaterial({
          color,
          bumpMap: textures.brushedMetalBump,
          bumpScale: 0.008,
          roughness,
          metalness,
        })
      ),
    createOpticalGlass: (tint = 0x7dd3fc) =>
      track(
        new THREE.MeshPhysicalMaterial({
          color: tint,
          roughness: 0.05,
          metalness: 0.05,
          transmission: 0.86,
          ior: 1.52,
          thickness: 0.16,
          clearcoat: 1,
          clearcoatRoughness: 0.04,
          reflectivity: 0.95,
          transparent: true,
          opacity: 0.92,
        })
      ),
    createGermaniumLens: () =>
      track(
        new THREE.MeshPhysicalMaterial({
          color: 0xd19a2e,
          emissive: 0x3b2605,
          emissiveIntensity: 0.25,
          roughness: 0.12,
          metalness: 0.93,
          clearcoat: 0.85,
          clearcoatRoughness: 0.08,
          reflectivity: 1.0,
        })
      ),
    createCopperCoil: () =>
      track(
        new THREE.MeshStandardMaterial({
          color: 0xc86d3b,
          roughness: 0.28,
          metalness: 0.9,
        })
      ),
    createRubber: (color = 0x161920) =>
      track(
        new THREE.MeshStandardMaterial({
          color,
          roughness: 0.88,
          metalness: 0.05,
        })
      ),
    createPcb: (map?: THREE.CanvasTexture, color = 0xffffff) =>
      track(
        new THREE.MeshStandardMaterial({
          color,
          map,
          roughness: 0.42,
          metalness: 0.22,
        })
      ),
    createEmissiveAccent: (color: number, intensity = 1.6) =>
      track(
        new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: intensity,
          roughness: 0.2,
          metalness: 0.1,
        })
      ),
    clearMaterials: () => {
      trackedMaterials.forEach((m) => m.dispose());
      trackedMaterials.length = 0;
    },
    dispose: () => {
      trackedMaterials.forEach((m) => m.dispose());
      trackedMaterials.length = 0;
      Object.values(textures).forEach((t) => t.dispose());
    },
  };
}
