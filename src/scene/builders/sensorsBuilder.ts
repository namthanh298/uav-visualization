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

export function buildSensors(
  factory: MaterialFactory,
  airframe: AirframeType = 'quad'
): {
  root: THREE.Group;
  explodableParts: ExplodablePart[];
  lidarRotor: THREE.Group;
} {
  const root = new THREE.Group();
  const explodableParts: ExplodablePart[] = [];

  // ================= 1. 3D Spinning LiDAR (Mounted prominently on top deck) =================
  const lidarBase: [number, number, number] =
    airframe === 'hexa'
      ? [0, 0.94, 0.42]
      : airframe === 'vtol'
        ? [0, 0.9, 0.55]
        : [0, 0.94, 0.35];
  const lidarExp: [number, number, number] =
    airframe === 'vtol' ? [0, 2.55, 0.25] : [0, 2.65, 0.25];
  const lidarGroup = new THREE.Group();
  lidarGroup.position.set(...lidarBase);

  const lidarAluMat = factory.createAnodized(0x283242, 0.28, 0.88);
  const lidarTrimMat = factory.createAnodized(0x94a3b8, 0.22, 0.92);
  const lidarGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1220,
    roughness: 0.08,
    metalness: 0.12,
    transmission: 0.72,
    ior: 1.5,
    thickness: 0.06,
    transparent: true,
    opacity: 0.68,
    clearcoat: 1,
  });
  const mirrorGoldMat = factory.createAnodized(0xf5c542, 0.12, 0.96);
  const laserAccentMat = factory.createEmissiveAccent(0xc084fc, 1.8);

  // CNC mounting pedestal
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.24, 24), lidarAluMat);
  pedestal.position.y = 0.12;
  lidarGroup.add(pedestal);

  // Lower cooling base ring
  const lowerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.12, 32), lidarAluMat);
  lowerCap.position.y = 0.3;
  lidarGroup.add(lowerCap);

  // Translucent dark optical scan window cylinder
  const windowMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.345, 0.345, 0.34, 36, 1, true),
    lidarGlassMat
  );
  windowMesh.position.y = 0.53;
  windowMesh.material.side = THREE.DoubleSide;
  lidarGroup.add(windowMesh);

  // Animated spinning internal mirror prism & laser emitter core
  const lidarRotor = new THREE.Group();
  lidarRotor.position.y = 0.53;
  const rotorShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.3, 16), lidarTrimMat);
  lidarRotor.add(rotorShaft);

  // Multi-facet gold scanning mirror angled inside cylinder
  const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.05), mirrorGoldMat);
  mirror.position.set(0.1, 0, 0);
  mirror.rotation.y = 0.35;
  lidarRotor.add(mirror);

  const lensRing = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.08, 16), laserAccentMat);
  lensRing.rotation.z = Math.PI / 2;
  lensRing.position.set(-0.14, 0.03, 0);
  lidarRotor.add(lensRing);

  lidarGroup.add(lidarRotor);

  // Upper finned cap
  const upperCap = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.36, 0.14, 32), lidarAluMat);
  upperCap.position.y = 0.77;
  lidarGroup.add(upperCap);

  // Radial heatsink ribs on crown
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.032, 0.22), lidarTrimMat);
    rib.position.set(Math.cos(a) * 0.18, 0.84, Math.sin(a) * 0.18);
    rib.rotation.y = -a + Math.PI / 2;
    lidarGroup.add(rib);
  }

  tagSubtree(lidarGroup, 'lidar_3d');
  root.add(lidarGroup);
  explodableParts.push({
    group: lidarGroup,
    basePos: lidarGroup.position.clone(),
    explodeOffset: new THREE.Vector3(...lidarExp),
  });

  // ================= 2. Downward 1D ToF LiDAR + Ultrasonic Sonar =================
  const altPos: [number, number, number] =
    airframe === 'hexa'
      ? [0, -0.18, 0.56]
      : airframe === 'vtol'
        ? [0, -0.26, -0.95]
        : [0, -0.19, -0.18];
  const altExp: [number, number, number] =
    airframe === 'hexa'
      ? [0, -0.75, 0.25]
      : airframe === 'vtol'
        ? [0, -0.85, -0.25]
        : [0, -0.75, -0.1];
  const altGroup = new THREE.Group();
  altGroup.position.set(...altPos);

  const altBodyMat = factory.createAnodized(0x1f2937, 0.32, 0.85);
  const altRingMat = factory.createAnodized(0x94a3b8, 0.22, 0.92);
  const altLensMat = factory.createOpticalGlass(0x38bdf8);
  const sonarMeshMat = factory.createPcb(factory.textures.sonarMeshMap, 0xe2e8f0);

  const altBody = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.18, 0.32), altBodyMat);
  altBody.position.y = 0.02;
  altGroup.add(altBody);

  // Left Eye: 1D ToF Optical Glass Lens pointing straight down (-Y)
  const tofHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.115, 0.09, 20), altRingMat);
  tofHousing.position.set(-0.14, -0.08, 0);
  altGroup.add(tofHousing);

  const tofGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 20), altLensMat);
  tofGlass.position.set(-0.14, -0.115, 0);
  altGroup.add(tofGlass);

  // Right Eye: Ultrasonic Sonar Transducer with brushed perforated mesh
  const sonarHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.115, 0.09, 20), altRingMat);
  sonarHousing.position.set(0.14, -0.08, 0);
  altGroup.add(sonarHousing);

  const sonarFace = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.025, 20), sonarMeshMat);
  sonarFace.position.set(0.14, -0.115, 0);
  altGroup.add(sonarFace);

  tagSubtree(altGroup, 'lidar_1d_sonar');
  root.add(altGroup);
  explodableParts.push({
    group: altGroup,
    basePos: altGroup.position.clone(),
    explodeOffset: new THREE.Vector3(...altExp),
  });

  // ================= 3. 77 GHz mmWave Radar (Exposed Gold Patch Antenna PCB) =================
  const radarPos: [number, number, number] =
    airframe === 'hexa'
      ? [0, 0.62, 1.52]
      : airframe === 'vtol'
        ? [0, 0.34, 2.62]
        : [0, 0.62, 1.44];
  const radarExp: [number, number, number] =
    airframe === 'vtol' ? [0, 0.35, 1.35] : [0, 0.55, 1.35];
  const radarGroup = new THREE.Group();
  radarGroup.position.set(...radarPos);

  const radarFrameMat = factory.createAnodized(0x283242, 0.28, 0.88);
  const radarPcbFrontMat = factory.createPcb(factory.textures.radarPcbMap);
  const radarBackMat = factory.createAnodized(0x64748b, 0.25, 0.92);

  // CNC aluminum rear shielding enclosure & perimeter bezel
  const radarBack = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.4, 0.075), radarFrameMat);
  radarBack.position.z = -0.015;
  radarGroup.add(radarBack);

  // Exposed rectangular Rogers substrate with gold patch antenna array on +Z front face
  const radarPcb = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.34, 0.024), radarPcbFrontMat);
  radarPcb.position.z = 0.032;
  radarGroup.add(radarPcb);

  // Rear mounting tabs connecting to chassis standoffs
  [-0.28, 0.28].forEach((xTab) => {
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.14), radarBackMat);
    tab.position.set(xTab, -0.12, -0.09);
    radarGroup.add(tab);
  });

  tagSubtree(radarGroup, 'radar_mmwave');
  root.add(radarGroup);
  explodableParts.push({
    group: radarGroup,
    basePos: radarGroup.position.clone(),
    explodeOffset: new THREE.Vector3(...radarExp),
  });

  // ================= 4. Camera RGB AI / Event Camera (Nose) =================
  const camPos: [number, number, number] =
    airframe === 'hexa'
      ? [0, 0.16, 1.56]
      : airframe === 'vtol'
        ? [0, 0.04, 2.45]
        : [0, 0.16, 1.48];
  const camExp: [number, number, number] =
    airframe === 'vtol' ? [0, -0.15, 1.35] : [0, -0.05, 1.45];
  const camGroup = new THREE.Group();
  camGroup.position.set(...camPos);

  const camBodyMat = factory.createAnodized(0x1f2530, 0.3, 0.85);
  const camRingMat = factory.createAnodized(0xc084fc, 0.32, 0.72);
  const camLensMat = factory.createOpticalGlass(0x38bdf8);
  const camDarkMat = factory.createRubber(0x0b0f17);

  // Dual-eye machined nose camera chassis
  const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.28, 0.22), camBodyMat);
  camBody.position.z = -0.04;
  camGroup.add(camBody);

  // Left: AI RGB Camera lens; Right: Neuromorphic Event Camera lens
  [-0.17, 0.17].forEach((xEye, idx) => {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.115, 0.12, 24), camBodyMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(xEye, 0, 0.11);
    camGroup.add(barrel);

    // Anodized lens hood accent ring
    const accent = new THREE.Mesh(
      new THREE.TorusGeometry(0.105, 0.011, 8, 24),
      idx === 0 ? factory.createAnodized(0x38bdf8, 0.25, 0.85) : camRingMat
    );
    accent.position.set(xEye, 0, 0.165);
    camGroup.add(accent);

    // Recessed dark aperture inside barrel
    const aperture = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.03, 20), camDarkMat);
    aperture.rotation.x = Math.PI / 2;
    aperture.position.set(xEye, 0, 0.12);
    camGroup.add(aperture);

    // Optical glass dome element
    const glass = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.45),
      camLensMat
    );
    glass.rotation.x = Math.PI / 2;
    glass.position.set(xEye, 0, 0.115);
    camGroup.add(glass);
  });

  // Rear MIPI CSI-2 FFC connector receptacle
  const mipiPort = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.045, 0.05),
    factory.createAnodized(0xd97706, 0.35, 0.65)
  );
  mipiPort.position.set(0, 0.02, -0.155);
  camGroup.add(mipiPort);

  tagSubtree(camGroup, 'camera_rgb_event');
  root.add(camGroup);
  explodableParts.push({
    group: camGroup,
    basePos: camGroup.position.clone(),
    explodeOffset: new THREE.Vector3(...camExp),
  });

  // ================= 5. VTOL Airspeed Pitot Tube (Right Wing Leading Edge) =================
  if (airframe === 'vtol') {
    const pitotGroup = new THREE.Group();
    pitotGroup.position.set(3.55, 0.58, 0.45);

    const steelMat = factory.createAnodized(0xdbeafe, 0.18, 0.96);
    const housingMat = factory.createAnodized(0x1f2937, 0.3, 0.85);
    const accentMat = factory.createAnodized(0x10b981, 0.3, 0.72);
    const safetyRedMat = factory.createAnodized(0xef4444, 0.35, 0.3);

    // Wing-mounted differential pressure sensor pod (MS4525DO / DroneCAN node)
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.34), housingMat);
    pod.position.set(0, 0, -0.04);
    pitotGroup.add(pod);

    const flange = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.24), accentMat);
    flange.position.set(0, -0.06, -0.06);
    pitotGroup.add(flange);

    // Slender brushed stainless-steel Pitot tube protruding forward to world Z = +1.38
    const tubeLen = 0.88;
    const mainTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.028, tubeLen, 16),
      steelMat
    );
    mainTube.rotation.x = Math.PI / 2;
    mainTube.position.set(0, 0.01, 0.12 + tubeLen * 0.5);
    pitotGroup.add(mainTube);

    // Static pressure port collar ring
    const staticCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.034, 0.034, 0.09, 16),
      housingMat
    );
    staticCollar.rotation.x = Math.PI / 2;
    staticCollar.position.set(0, 0.01, 0.42);
    pitotGroup.add(staticCollar);

    // Red high-visibility collar near tip
    const safetyBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.027, 0.027, 0.06, 16),
      safetyRedMat
    );
    safetyBand.rotation.x = Math.PI / 2;
    safetyBand.position.set(0, 0.01, 0.82);
    pitotGroup.add(safetyBand);

    // Nose total-pressure bevel tip
    const tip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.022, 0.07, 16),
      steelMat
    );
    tip.rotation.x = Math.PI / 2;
    tip.position.set(0, 0.01, 0.99);
    pitotGroup.add(tip);

    // Status LED on pressure sensor housing
    const led = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 10, 10),
      factory.createEmissiveAccent(0x10b981, 2.0)
    );
    led.position.set(0.07, 0.06, -0.02);
    pitotGroup.add(led);

    tagSubtree(pitotGroup, 'airspeed_pitot');
    root.add(pitotGroup);
    explodableParts.push({
      group: pitotGroup,
      basePos: pitotGroup.position.clone(),
      explodeOffset: new THREE.Vector3(1.15, 0.55, 0.75),
    });
  }

  return { root, explodableParts, lidarRotor };
}
