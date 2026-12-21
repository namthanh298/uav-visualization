import * as THREE from 'three';
import type { MaterialFactory } from '../materials';
import type { AirframeType } from '../../types/uav';
import type { ExplodablePart } from './airframeBuilder';

function tagSubtree(obj: THREE.Object3D, componentId: string) {
  obj.traverse((child) => {
    child.userData.componentId = componentId;
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

export function buildAvionics(
  factory: MaterialFactory,
  airframe: AirframeType = 'quad'
): {
  root: THREE.Group;
  explodableParts: ExplodablePart[];
  coolingFan: THREE.Group;
  heartbeatLed: THREE.MeshStandardMaterial;
} {
  const root = new THREE.Group();
  const explodableParts: ExplodablePart[] = [];

  const fcPos: [number, number, number] =
    airframe === 'vtol' ? [0, 0.48, 0.25] : [0, 0.61, 0];
  const fcExp: [number, number, number] =
    airframe === 'vtol' ? [0, 1.05, 0] : [0, 0.92, 0];

  // ================= 1. Flight Controller (Pixhawk-class, visible IMU/Baro) =================
  const fcGroup = new THREE.Group();
  fcGroup.position.set(...fcPos);

  const fcShellMat = factory.createAnodized(0x1f2937, 0.3, 0.82);
  const fcRimMat = factory.createAnodized(0x0ea5e9, 0.32, 0.78);
  const fcPcbMat = factory.createPcb(factory.textures.fcPcbMap);
  const fcChipMat = factory.createAnodized(0x0f172a, 0.52, 0.25);
  const fcBaroMat = factory.createAnodized(0xcbd5e1, 0.2, 0.94);
  const fcJstMat = factory.createRubber(0xe2e8f0);
  const fcGlassMat = factory.createOpticalGlass(0xdbeafe);
  const heartbeatLed = factory.createEmissiveAccent(0x38bdf8, 2.2);

  // Lower CNC anodized aluminum base box
  const fcBase = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.82), fcShellMat);
  fcBase.position.y = -0.05;
  fcGroup.add(fcBase);

  // Blue anodized bezel rails around inspection window
  const fcFrameLeft = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.82), fcRimMat);
  fcFrameLeft.position.set(-0.31, 0.07, 0);
  const fcFrameRight = fcFrameLeft.clone();
  fcFrameRight.position.x = 0.31;
  const fcFrameFront = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.07), fcRimMat);
  fcFrameFront.position.set(0, 0.07, 0.375);
  const fcFrameRear = fcFrameFront.clone();
  fcFrameRear.position.z = -0.375;
  fcGroup.add(fcFrameLeft, fcFrameRight, fcFrameFront, fcFrameRear);

  // Detailed silkscreened PCB inside window
  const fcPcb = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.02, 0.68), fcPcbMat);
  fcPcb.position.y = 0.04;
  fcGroup.add(fcPcb);

  // Main STM32H7 MCU package
  const mcu = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.032, 0.16), fcChipMat);
  mcu.position.set(0, 0.064, 0.02);
  fcGroup.add(mcu);

  // 3x redundant IMU QFN chips
  const imuCoords: [number, number][] = [
    [-0.14, -0.1],
    [0.14, -0.18],
    [0.16, 0.16],
  ];
  imuCoords.forEach(([ix, iz]) => {
    const imu = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.028, 0.085), fcChipMat);
    imu.position.set(ix, 0.062, iz);
    fcGroup.add(imu);
  });

  // Metallic Barometer pressure-port package
  const baro = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.038, 0.07), fcBaroMat);
  baro.position.set(-0.18, 0.068, 0.19);
  fcGroup.add(baro);

  // White JST-GH connector banks on rear & front edges
  for (let i = -2; i <= 2; i++) {
    const connRear = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.055, 0.07), fcJstMat);
    connRear.position.set(i * 0.115, -0.02, -0.415);
    fcGroup.add(connRear);
    const connFront = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.055, 0.07), fcJstMat);
    connFront.position.set(i * 0.115, -0.02, 0.415);
    fcGroup.add(connFront);
  }

  // Heartbeat status LED
  const ledMesh = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), heartbeatLed);
  ledMesh.position.set(0.24, 0.07, 0.3);
  fcGroup.add(ledMesh);

  // Protective clear acrylic inspection lid
  const fcLid = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.016, 0.68), fcGlassMat);
  fcLid.position.y = 0.118;
  fcGroup.add(fcLid);

  tagSubtree(fcGroup, 'flight_controller');
  root.add(fcGroup);
  explodableParts.push({
    group: fcGroup,
    basePos: fcGroup.position.clone(),
    explodeOffset: new THREE.Vector3(...fcExp),
  });

  // ================= 2. Companion Computer (Jetson Orin NX + Heatsink + Fan) =================
  const sbcPos: [number, number, number] =
    airframe === 'vtol' ? [0, 0.14, 0.3] : [0, 0.19, 0.1];
  const sbcExp: [number, number, number] =
    airframe === 'vtol' ? [0, 0.35, 0.15] : [0, 0.25, 0.15];
  const sbcGroup = new THREE.Group();
  sbcGroup.position.set(...sbcPos);

  const sbcPcbMat = factory.createPcb(undefined, 0x0f3d2e);
  const sbcAluMat = factory.createAnodized(0x1e242e, 0.32, 0.88);
  const sbcSilverMat = factory.createAnodized(0xb0b8c5, 0.22, 0.94);
  const sbcFanMat = factory.createRubber(0x14171f);
  const sbcLedMat = factory.createEmissiveAccent(0xc084fc, 1.8);
  const sbcLatchMat = factory.createAnodized(0xd97706, 0.35, 0.7);

  // Carrier PCB board
  const carrier = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.036, 1.04), sbcPcbMat);
  carrier.position.y = -0.14;
  sbcGroup.add(carrier);

  // Base heatsink block
  const hsBase = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.1, 0.9), sbcAluMat);
  hsBase.position.y = -0.07;
  sbcGroup.add(hsBase);

  // 11 deep extruded aluminum heatsink fins (with central cutout for fan)
  for (let i = -5; i <= 5; i++) {
    const xPos = i * 0.074;
    if (Math.abs(xPos) < 0.21) {
      // Split fin around cooling fan bay
      [-0.31, 0.31].forEach((zOff) => {
        const finShort = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.15, 0.28), sbcAluMat);
        finShort.position.set(xPos, 0.06, zOff);
        sbcGroup.add(finShort);
      });
    } else {
      const finFull = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.15, 0.88), sbcAluMat);
      finFull.position.set(xPos, 0.06, 0);
      sbcGroup.add(finFull);
    }
  }

  // Top cooling fan shroud & animated 7-blade fan
  const shroudRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.022, 10, 28), sbcAluMat);
  shroudRing.rotation.x = Math.PI / 2;
  shroudRing.position.y = 0.14;
  sbcGroup.add(shroudRing);

  const coolingFan = new THREE.Group();
  coolingFan.position.y = 0.085;
  const fanHub = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.048, 16), sbcFanMat);
  coolingFan.add(fanHub);
  for (let b = 0; b < 7; b++) {
    const a = (b / 7) * Math.PI * 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.012, 0.045), sbcFanMat);
    blade.position.set(Math.cos(a) * 0.125, 0, Math.sin(a) * 0.125);
    blade.rotation.y = -a;
    blade.rotation.x = 0.38;
    coolingFan.add(blade);
  }
  sbcGroup.add(coolingFan);

  // Rear Gigabit Ethernet RJ45 silver port
  const rj45 = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.14, 0.18), sbcSilverMat);
  rj45.position.set(0.32, -0.05, -0.46);
  sbcGroup.add(rj45);

  // Rear USB 3.0 stacked ports
  const usb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.15, 0.16), sbcSilverMat);
  usb.position.set(0.11, -0.045, -0.46);
  sbcGroup.add(usb);

  // Dual front MIPI CSI-2 FFC connector latches
  [-0.08, 0.08].forEach((xOff) => {
    const csiLatch = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.036, 0.06), sbcLatchMat);
    csiLatch.position.set(xOff, -0.105, 0.505);
    sbcGroup.add(csiLatch);
  });

  // Side AI compute status LED strip
  const aiLed = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.022, 0.24), sbcLedMat);
  aiLed.position.set(0.43, -0.04, 0.24);
  sbcGroup.add(aiLed);

  tagSubtree(sbcGroup, 'companion_computer');
  root.add(sbcGroup);
  explodableParts.push({
    group: sbcGroup,
    basePos: sbcGroup.position.clone(),
    explodeOffset: new THREE.Vector3(...sbcExp),
  });

  // ================= 3. GPS & Compass Puck on Rear Mast =================
  const gpsMastBase: [number, number, number] =
    airframe === 'hexa'
      ? [-0.68, 0.94, -0.92]
      : airframe === 'vtol'
        ? [0, 0.84, -1.05]
        : [0, 0.94, -0.95];
  const gpsExp: [number, number, number] =
    airframe === 'hexa'
      ? [-0.45, 2.85, -0.55]
      : airframe === 'vtol'
        ? [0, 2.45, -0.45]
        : [0, 2.85, -0.55];
  const mastHeight = airframe === 'vtol' ? 0.38 : 0.96;
  const puckLocalY = airframe === 'vtol' ? 0.5 : 1.08;

  const gpsGroup = new THREE.Group();
  gpsGroup.position.set(...gpsMastBase);

  const gpsCarbonMat = factory.createCarbon(2.0, 1.0);
  const gpsAluMat = factory.createAnodized(0x334155, 0.3, 0.85);
  const gpsShellMat = factory.createAnodized(0x181f2c, 0.38, 0.45);
  const gpsArrowMat = factory.createEmissiveAccent(0x38bdf8, 1.6);

  // Folding aluminum mast clamp base
  const gpsBase = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.09, 16), gpsAluMat);
  gpsBase.position.y = 0.045;
  gpsGroup.add(gpsBase);

  // Carbon mast tube
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, mastHeight, 14), gpsCarbonMat);
  mast.position.y = 0.04 + mastHeight * 0.5;
  gpsGroup.add(mast);

  // Upper puck collar
  const puckCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.08, 0.06, 16), gpsAluMat);
  puckCollar.position.y = puckLocalY - 0.09;
  gpsGroup.add(puckCollar);

  // Circular chamfered GNSS antenna puck
  const puck = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.32, 0.11, 32), gpsShellMat);
  puck.position.y = puckLocalY;
  gpsGroup.add(puck);

  // Subtle gold/yellow outer ring marker for DroneCAN identity
  const puckRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.305, 0.014, 8, 36),
    factory.createAnodized(0xfacc15, 0.35, 0.72)
  );
  puckRing.rotation.x = Math.PI / 2;
  puckRing.position.y = puckLocalY + 0.015;
  gpsGroup.add(puckRing);

  // Raised glowing cyan forward-pointing arrow (+Z) on top of puck
  const fwdShape = new THREE.Shape();
  fwdShape.moveTo(0, 0.18);
  fwdShape.lineTo(0.1, -0.08);
  fwdShape.lineTo(0.03, -0.04);
  fwdShape.lineTo(0.03, -0.15);
  fwdShape.lineTo(-0.03, -0.15);
  fwdShape.lineTo(-0.03, -0.04);
  fwdShape.lineTo(-0.1, -0.08);
  fwdShape.closePath();
  const fwdGeo = new THREE.ExtrudeGeometry(fwdShape, { depth: 0.018, bevelEnabled: false });
  fwdGeo.rotateX(Math.PI / 2); // +Y maps to +Z
  const fwdArrow = new THREE.Mesh(fwdGeo, gpsArrowMat);
  fwdArrow.position.set(0, puckLocalY + 0.072, 0.02);
  gpsGroup.add(fwdArrow);

  tagSubtree(gpsGroup, 'gps_compass');
  root.add(gpsGroup);
  explodableParts.push({
    group: gpsGroup,
    basePos: gpsGroup.position.clone(),
    explodeOffset: new THREE.Vector3(...gpsExp),
  });

  // ================= 4. Digital HD Video Transmitter (VTX Pod) =================
  const vtxPos: [number, number, number] =
    airframe === 'hexa'
      ? [0.74, 1.02, -0.92]
      : airframe === 'vtol'
        ? [0.38, 1.0, -1.55]
        : [0.62, 1.02, -1.0];
  const vtxExp: [number, number, number] =
    airframe === 'vtol' ? [0.45, 2.15, -0.55] : [0.55, 2.25, -0.55];
  const vtxGroup = new THREE.Group();
  vtxGroup.position.set(...vtxPos);

  const vtxBodyMat = factory.createAnodized(0x27303f, 0.28, 0.88);
  const vtxAccentMat = factory.createAnodized(0xfb7185, 0.35, 0.65);
  const vtxGoldMat = factory.createAnodized(0xf5c542, 0.22, 0.94);
  const vtxAntMat = factory.createRubber(0x161922);

  const vtxBox = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.32), vtxBodyMat);
  vtxGroup.add(vtxBox);

  // Cooling grooves on top
  for (let i = -2; i <= 2; i++) {
    const groove = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.03, 0.28), vtxBodyMat);
    groove.position.set(i * 0.065, 0.085, 0);
    vtxGroup.add(groove);
  }

  // Coral accent front bezel band
  const vtxStripe = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.025, 0.03), vtxAccentMat);
  vtxStripe.position.set(0, 0.01, 0.155);
  vtxGroup.add(vtxStripe);

  // Dual gold SMA connectors & vertical dipole antennas
  [-0.095, 0.095].forEach((ax) => {
    const sma = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.08, 12), vtxGoldMat);
    sma.position.set(ax, 0.12, -0.05);
    vtxGroup.add(sma);

    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.028, 0.56, 12), vtxAntMat);
    ant.position.set(ax, 0.44, -0.05);
    vtxGroup.add(ant);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), vtxAccentMat);
    cap.position.set(ax, 0.72, -0.05);
    vtxGroup.add(cap);
  });

  tagSubtree(vtxGroup, 'video_tx');
  root.add(vtxGroup);
  explodableParts.push({
    group: vtxGroup,
    basePos: vtxGroup.position.clone(),
    explodeOffset: new THREE.Vector3(...vtxExp),
  });

  return { root, explodableParts, coolingFan, heartbeatLed };
}
