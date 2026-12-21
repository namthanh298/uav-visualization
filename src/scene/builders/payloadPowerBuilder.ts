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

export function buildPayloadAndPower(
  factory: MaterialFactory,
  airframe: AirframeType = 'quad'
): {
  root: THREE.Group;
  explodableParts: ExplodablePart[];
  gimbalPitchGroup: THREE.Group;
  gimbalYawGroup: THREE.Group;
  cargoCrateGroup?: THREE.Group;
} {
  const root = new THREE.Group();
  const explodableParts: ExplodablePart[] = [];
  let cargoCrateGroup: THREE.Group | undefined;

  // ================= 1. 3-Axis Gimbal + Dual EO (Glass) & LWIR Thermal (Germanium) =================
  const gimbalPos: [number, number, number] =
    airframe === 'hexa'
      ? [0, -0.12, 1.12]
      : airframe === 'vtol'
        ? [0, -0.22, 1.38]
        : [0, -0.12, 0.65];
  const gimbalExp: [number, number, number] =
    airframe === 'quad'
      ? [0, -1.25, 0.45]
      : airframe === 'hexa'
        ? [0, -1.05, 0.65]
        : [0, -1.25, 0.55];
  const gimbalGroup = new THREE.Group();
  gimbalGroup.position.set(...gimbalPos);

  const gAluMat = factory.createAnodized(0x232a36, 0.28, 0.88);
  const gSilverMat = factory.createAnodized(0x94a3b8, 0.24, 0.92);
  const gAccentMat = factory.createAnodized(0xfb7185, 0.34, 0.72);
  const gRubberMat = factory.createRubber(0x111318);
  const eoGlassMat = factory.createOpticalGlass(0x7dd3fc);
  const thermalGeMat = factory.createGermaniumLens(); // Opaque metallic amber-gold Germanium!

  // Top vibration isolation mount plate + 4 damping rubber balls
  const topIso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.045, 0.52), gAluMat);
  topIso.position.y = 0.04;
  gimbalGroup.add(topIso);

  const lowerIso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.045, 0.46), gAluMat);
  lowerIso.position.y = -0.12;
  gimbalGroup.add(lowerIso);

  [
    [-0.22, -0.16],
    [0.22, -0.16],
    [-0.22, 0.16],
    [0.22, 0.16],
  ].forEach(([dx, dz]) => {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 14), gRubberMat);
    ball.position.set(dx, -0.04, dz);
    gimbalGroup.add(ball);
  });

  // YAW Axis brushless motor & rotating group
  const gimbalYawGroup = new THREE.Group();
  gimbalYawGroup.position.y = -0.2;
  const yawMotor = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.11, 24), gAluMat);
  gimbalYawGroup.add(yawMotor);
  const yawRing = new THREE.Mesh(new THREE.TorusGeometry(0.146, 0.012, 8, 28), gAccentMat);
  yawRing.rotation.x = Math.PI / 2;
  gimbalYawGroup.add(yawRing);

  // L-arm reaching behind to ROLL motor
  const yawArmH = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.065, 0.34), gAluMat);
  yawArmH.position.set(0, -0.08, -0.14);
  gimbalYawGroup.add(yawArmH);
  const yawArmV = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.36, 0.065), gAluMat);
  yawArmV.position.set(0, -0.26, -0.28);
  gimbalYawGroup.add(yawArmV);

  // ROLL Axis brushless motor
  const rollMotor = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.1, 24), gAluMat);
  rollMotor.rotation.x = Math.PI / 2;
  rollMotor.position.set(0, -0.44, -0.24);
  gimbalYawGroup.add(rollMotor);

  // U-shaped Yoke supporting both sides of Pitch axis
  const yokeBack = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.07), gAluMat);
  yokeBack.position.set(0, -0.44, -0.17);
  gimbalYawGroup.add(yokeBack);

  [-0.36, 0.36].forEach((sideX) => {
    const yokeArm = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.08, 0.24), gAluMat);
    yokeArm.position.set(sideX, -0.44, -0.05);
    gimbalYawGroup.add(yokeArm);

    // PITCH Axis motor on right & bearing cap on left
    const pitchMotor = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 22), gAluMat);
    pitchMotor.rotation.z = Math.PI / 2;
    pitchMotor.position.set(sideX + (sideX > 0 ? 0.03 : -0.03), -0.62, 0.03);
    gimbalYawGroup.add(pitchMotor);

    const dropArm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.08), gAluMat);
    dropArm.position.set(sideX, -0.53, 0.03);
    gimbalYawGroup.add(dropArm);
  });

  // PITCH rotating Dual EO/IR Camera Payload Pod
  const gimbalPitchGroup = new THREE.Group();
  gimbalPitchGroup.position.set(0, -0.62, 0.03);

  // Main rounded-bevel camera pod shell
  const podMain = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.32, 0.36), gAluMat);
  gimbalPitchGroup.add(podMain);

  const podTrim = new THREE.Mesh(new THREE.BoxGeometry(0.655, 0.032, 0.04), gSilverMat);
  podTrim.position.set(0, 0.14, 0.17);
  gimbalPitchGroup.add(podTrim);

  // LEFT EYE (-X): Transparent Optical Glass RGB Zoom Lens
  const eoBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.135, 0.13, 28), gAluMat);
  eoBarrel.rotation.x = Math.PI / 2;
  eoBarrel.position.set(-0.155, -0.01, 0.22);
  gimbalPitchGroup.add(eoBarrel);

  const eoTrim = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.012, 8, 28), gSilverMat);
  eoTrim.position.set(-0.155, -0.01, 0.285);
  gimbalPitchGroup.add(eoTrim);

  const eoInner = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.03, 24), gRubberMat);
  eoInner.rotation.x = Math.PI / 2;
  eoInner.position.set(-0.155, -0.01, 0.225);
  gimbalPitchGroup.add(eoInner);

  const eoGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.45),
    eoGlassMat
  );
  eoGlass.rotation.x = Math.PI / 2;
  eoGlass.position.set(-0.155, -0.01, 0.22);
  gimbalPitchGroup.add(eoGlass);

  // RIGHT EYE (+X): Opaque Amber-Gold Germanium LWIR Thermal Lens!
  const irBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.125, 0.12, 28), gAluMat);
  irBarrel.rotation.x = Math.PI / 2;
  irBarrel.position.set(0.165, -0.01, 0.215);
  gimbalPitchGroup.add(irBarrel);

  const irBezel = new THREE.Mesh(
    new THREE.TorusGeometry(0.112, 0.013, 8, 28),
    factory.createAnodized(0xeab308, 0.22, 0.94)
  );
  irBezel.position.set(0.165, -0.01, 0.278);
  gimbalPitchGroup.add(irBezel);

  // Distinctive convex metallic gold Germanium window
  const germaniumLens = new THREE.Mesh(
    new THREE.SphereGeometry(0.096, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.48),
    thermalGeMat
  );
  germaniumLens.rotation.x = Math.PI / 2;
  germaniumLens.position.set(0.165, -0.01, 0.21);
  gimbalPitchGroup.add(germaniumLens);

  gimbalYawGroup.add(gimbalPitchGroup);
  gimbalGroup.add(gimbalYawGroup);

  tagSubtree(gimbalGroup, 'gimbal_thermal');
  root.add(gimbalGroup);
  explodableParts.push({
    group: gimbalGroup,
    basePos: gimbalGroup.position.clone(),
    explodeOffset: new THREE.Vector3(...gimbalExp),
  });

  // ================= 2. Battery & Smart PMU (Single / Dual Parallel / Internal) =================
  const batBodyMat = factory.createAnodized(0x161b24, 0.55, 0.2);
  const batLabelMat = factory.createPcb(factory.textures.batteryLabelMap, 0xffffff);
  const batStrapMat = factory.createCarbon(3.0, 0.8);
  const xt90Mat = factory.createAnodized(0xfacc15, 0.35, 0.3);
  const socLedMat = factory.createEmissiveAccent(0x22c55e, 1.8);
  const pmuAluMat = factory.createAnodized(0x2d3748, 0.3, 0.88);
  const wireRedMat = factory.createRubber(0xdc2626);
  const wireBlkMat = factory.createRubber(0x111318);

  if (airframe === 'quad') {
    const batGroup = new THREE.Group();
    batGroup.position.set(0, -0.51, -1.08);

    const pack = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.62, 1.12), batBodyMat);
    batGroup.add(pack);

    [-0.525, 0.525].forEach((sideX) => {
      const label = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.3), batLabelMat);
      label.position.set(sideX, 0.04, 0);
      label.rotation.y = sideX > 0 ? Math.PI / 2 : -Math.PI / 2;
      batGroup.add(label);
    });

    [-0.26, 0.26].forEach((zStrap) => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.65, 0.09), batStrapMat);
      strap.position.set(0, 0, zStrap);
      batGroup.add(strap);
    });

    for (let i = 0; i < 4; i++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.02), socLedMat);
      bar.position.set(-0.15 + i * 0.1, 0.14, -0.568);
      batGroup.add(bar);
    }

    const xt90 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.13, 0.16), xt90Mat);
    xt90.position.set(-0.18, 0.16, 0.6);
    batGroup.add(xt90);

    [
      { x: -0.23, mat: wireRedMat },
      { x: -0.13, mat: wireBlkMat },
    ].forEach(({ x, mat }) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x, 0.22, 0.6),
        new THREE.Vector3(x, 0.32, 0.56),
        new THREE.Vector3(x, 0.38, 0.42),
      ]);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.028, 8, false), mat);
      batGroup.add(tube);
    });

    const pmu = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.13, 0.42), pmuAluMat);
    pmu.position.set(0, 0.38, 0.34);
    batGroup.add(pmu);

    const pmuLed = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 0.04), xt90Mat);
    pmuLed.position.set(0.26, 0.445, 0.48);
    batGroup.add(pmuLed);

    tagSubtree(batGroup, 'battery_power');
    root.add(batGroup);
    explodableParts.push({
      group: batGroup,
      basePos: batGroup.position.clone(),
      explodeOffset: new THREE.Vector3(0, -0.85, -1.15),
    });
  } else if (airframe === 'hexa') {
    // Dual Parallel 6S LiPo Packs shifted outboard (X = ±1.02, Y = -0.44, Z = -0.48)
    // Leaves a 1.54-unit wide central tunnel (X ∈ [-0.77, +0.77]) for the Heavy Cargo System
    const dualBatGroup = new THREE.Group();
    dualBatGroup.position.set(0, -0.44, -0.48);

    [-1.02, 1.02].forEach((sideX) => {
      const sign = sideX > 0 ? 1 : -1;
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.54, 1.16), batBodyMat);
      pack.position.set(sideX, 0, 0);
      dualBatGroup.add(pack);

      const outerFace = sideX + sign * 0.255;
      const label = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.26), batLabelMat);
      label.position.set(outerFace, 0.03, 0);
      label.rotation.y = sign > 0 ? Math.PI / 2 : -Math.PI / 2;
      dualBatGroup.add(label);

      [-0.28, 0.28].forEach((zStrap) => {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.57, 0.085), batStrapMat);
        strap.position.set(sideX, 0, zStrap);
        dualBatGroup.add(strap);
      });

      for (let i = 0; i < 4; i++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.034, 0.02), socLedMat);
        bar.position.set(sideX - 0.1 + i * 0.068, 0.13, -0.588);
        dualBatGroup.add(bar);
      }

      const xt90 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.14), xt90Mat);
      xt90.position.set(sideX - sign * 0.18, 0.16, -0.56);
      dualBatGroup.add(xt90);

      // Parallel bus harnesses sweeping rearward into Dual Smart PMU at Z = -0.82 (local Z = -0.34)
      [
        { dx: -0.04, mat: wireRedMat },
        { dx: 0.04, mat: wireBlkMat },
      ].forEach(({ dx, mat }) => {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(sideX - sign * 0.18 + dx, 0.2, -0.56),
          new THREE.Vector3(sideX * 0.58 + dx, 0.3, -0.54),
          new THREE.Vector3(sign * 0.26 + dx, 0.32, -0.34),
        ]);
        dualBatGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.025, 8, false), mat));
      });
    });

    // Central Dual-Channel Smart PMU tucked cleanly behind Dampening Mount (world Z = -0.82)
    const pmu = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.14, 0.36), pmuAluMat);
    pmu.position.set(0, 0.32, -0.34);
    dualBatGroup.add(pmu);

    [-0.28, 0.28].forEach((lx) => {
      const pmuLed = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.028, 0.04), xt90Mat);
      pmuLed.position.set(lx, 0.395, -0.5);
      dualBatGroup.add(pmuLed);
    });

    tagSubtree(dualBatGroup, 'battery_power');
    root.add(dualBatGroup);
    explodableParts.push({
      group: dualBatGroup,
      basePos: dualBatGroup.position.clone(),
      explodeOffset: new THREE.Vector3(0, -0.65, -0.95),
    });

    // ================= 3. Hexacopter Ballistic Recovery Parachute (Rear Top Deck) =================
    const chuteGroup = new THREE.Group();
    chuteGroup.position.set(0, 0.94, -0.82);

    const orangeMat = factory.createAnodized(0xf97316, 0.36, 0.32);
    const chuteBaseMat = factory.createAnodized(0x1f2937, 0.3, 0.85);
    const safetyPinMat = factory.createAnodized(0xef4444, 0.32, 0.4);
    const chuteLedMat = factory.createEmissiveAccent(0xfacc15, 2.0);

    const clampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.31, 0.09, 24), chuteBaseMat);
    clampBase.position.y = 0.045;
    chuteGroup.add(clampBase);

    const canister = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.26, 0.46, 28), orangeMat);
    canister.position.y = 0.32;
    chuteGroup.add(canister);

    const carbonBand = new THREE.Mesh(new THREE.CylinderGeometry(0.258, 0.258, 0.1, 28), batStrapMat);
    carbonBand.position.y = 0.26;
    chuteGroup.add(carbonBand);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.25, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), chuteBaseMat);
    cap.position.y = 0.55;
    chuteGroup.add(cap);

    const pin = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 8, 16), safetyPinMat);
    pin.position.set(0.28, 0.42, 0);
    pin.rotation.y = Math.PI / 2;
    chuteGroup.add(pin);

    const ftsLed = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 10), chuteLedMat);
    ftsLed.position.set(0, 0.14, 0.26);
    chuteGroup.add(ftsLed);

    tagSubtree(chuteGroup, 'ballistic_parachute');
    root.add(chuteGroup);
    explodableParts.push({
      group: chuteGroup,
      basePos: chuteGroup.position.clone(),
      explodeOffset: new THREE.Vector3(0, 2.55, -0.65),
    });

    // ================= 4. HEXACOPTER HEAVY CARGO PAYLOAD SYSTEM =================
    const cargoZ = -0.15;
    const aluDarkMat = factory.createAnodized(0x1f2937, 0.32, 0.86);
    const aluMachinedMat = factory.createAnodized(0x94a3b8, 0.24, 0.92);
    const steelMat = factory.createAnodized(0xcbd5e1, 0.18, 0.96);
    const carbonPlateMat = factory.createCarbon(2.2, 2.2);
    const damperRubberMat = factory.createRubber(0x101318);
    const amberAccentMat = factory.createAnodized(0xf59e0b, 0.32, 0.72);
    const cargoBodyMat = factory.createAnodized(0x1c2431, 0.46, 0.38);
    const cargoOrangeMat = factory.createAnodized(0xea580c, 0.4, 0.28);
    const cargoLabelMat = factory.createPcb(factory.textures.cargoLabelMap, 0xffffff);
    const cyanLedMat = factory.createEmissiveAccent(0x38bdf8, 2.0);
    const amberLedMat = factory.createEmissiveAccent(0xfacc15, 2.0);
    const greenLedMat = factory.createEmissiveAccent(0x10b981, 1.9);

    // Tier 1: Vibration Dampening Mount (local Y in [-0.34, -0.06], explode [0, -0.28, 0])
    const dampGroup = new THREE.Group();
    dampGroup.position.set(0, -0.2, cargoZ);

    const upperPlate = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.04, 0.74), carbonPlateMat);
    upperPlate.position.y = 0.12;
    dampGroup.add(upperPlate);

    const lowerPlate = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.04, 0.68), aluDarkMat);
    lowerPlate.position.y = -0.12;
    dampGroup.add(lowerPlate);

    // 6 heavy-duty black rubber damping balls + CNC grommet rings
    [-0.3, 0, 0.3].forEach((bx) => {
      [-0.22, 0.22].forEach((bz) => {
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.088, 16, 14), damperRubberMat);
        ball.scale.set(1, 1.08, 1);
        ball.position.set(bx, 0, bz);
        dampGroup.add(ball);

        [-0.085, 0.085].forEach((ry) => {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.012, 8, 16), aluMachinedMat);
          ring.rotation.x = Math.PI / 2;
          ring.position.set(bx, ry, bz);
          dampGroup.add(ring);
        });
      });
    });

    tagSubtree(dampGroup, 'cargo_winch');
    root.add(dampGroup);
    explodableParts.push({
      group: dampGroup,
      basePos: dampGroup.position.clone(),
      explodeOffset: new THREE.Vector3(0, -0.28, 0),
    });

    // Tier 2: Smart Winch Drum & Motor Housing (local Y in [-0.80, -0.34], explode [0, -0.58, 0])
    const winchGroup = new THREE.Group();
    winchGroup.position.set(0, -0.57, cargoZ);

    // Top mounting flange bolted beneath lower damper plate
    const winchTop = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.56), aluDarkMat);
    winchTop.position.y = 0.205;
    winchGroup.add(winchTop);

    // Left & right CNC vertical yoke cheeks
    [-0.26, 0.26].forEach((cx) => {
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.36, 0.44), aluDarkMat);
      cheek.position.set(cx, 0.02, 0);
      winchGroup.add(cheek);
    });

    // Horizontal motorized spool drum wrapped with braided metallic wire rings
    const drumCore = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.44, 24), aluMachinedMat);
    drumCore.rotation.z = Math.PI / 2;
    drumCore.position.set(0, 0.02, 0);
    winchGroup.add(drumCore);

    // Spool side flanges
    [-0.21, 0.21].forEach((fx) => {
      const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.025, 24), amberAccentMat);
      flange.rotation.z = Math.PI / 2;
      flange.position.set(fx, 0.02, 0);
      winchGroup.add(flange);
    });

    // Wrapped metallic braided cable coils around drum
    for (let i = -7; i <= 7; i++) {
      const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.012, 8, 22), steelMat);
      wrap.rotation.y = Math.PI / 2;
      wrap.position.set(i * 0.024, 0.02, 0);
      winchGroup.add(wrap);
    }

    // Side brushless winch drive motor & gearbox
    const driveMotor = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.14, 20), aluDarkMat);
    driveMotor.rotation.z = Math.PI / 2;
    driveMotor.position.set(0.35, 0.02, 0);
    winchGroup.add(driveMotor);

    const motorCap = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 18), amberAccentMat);
    motorCap.rotation.z = Math.PI / 2;
    motorCap.position.set(0.42, 0.02, 0);
    winchGroup.add(motorCap);

    // Opposite-side DroneCAN controller electronics pod + status LED
    const ctrlPod = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.2, 0.28), aluDarkMat);
    ctrlPod.position.set(-0.33, 0.04, 0);
    winchGroup.add(ctrlPod);

    const winchLed = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), amberLedMat);
    winchLed.position.set(-0.385, 0.08, 0.08);
    winchGroup.add(winchLed);

    // Lower funnel fairlead guiding the cable straight down
    const fairlead = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.065, 0.12, 20), aluMachinedMat);
    fairlead.position.set(0, -0.17, 0);
    winchGroup.add(fairlead);

    tagSubtree(winchGroup, 'cargo_winch');
    root.add(winchGroup);
    explodableParts.push({
      group: winchGroup,
      basePos: winchGroup.position.clone(),
      explodeOffset: new THREE.Vector3(0, -0.58, 0),
    });

    // Tier 3: Inline Load Cell / Tension Sensor (local Y in [-1.12, -0.82], explode [0, -0.78, 0])
    const loadCellGroup = new THREE.Group();
    loadCellGroup.position.set(0, -0.97, cargoZ);

    // Upper steel clevis eye connecting to winch cable exit
    const upperEye = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.014, 10, 18), steelMat);
    upperEye.position.y = 0.115;
    loadCellGroup.add(upperEye);

    // S-beam CNC machined aluminum strain-gauge load cell body
    const cellBody = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.13), aluMachinedMat);
    loadCellGroup.add(cellBody);

    // Characteristic recessed strain-gauge slots
    [-0.04, 0.04].forEach((sy) => {
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.026, 0.08), aluDarkMat);
      slot.position.set(0, sy, 0);
      loadCellGroup.add(slot);
    });

    // Signal amplifier PCB module (HX711 / DroneCAN node) mounted beside cell
    const ampBox = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.15, 0.14), aluDarkMat);
    ampBox.position.set(0.14, 0, 0);
    loadCellGroup.add(ampBox);

    const cellLed = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 10), cyanLedMat);
    cellLed.position.set(0.19, 0.04, 0.04);
    loadCellGroup.add(cellLed);

    // Lower eye bolt exiting toward quick-release cable
    const lowerEye = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.014, 10, 18), steelMat);
    lowerEye.rotation.y = Math.PI / 2;
    lowerEye.position.y = -0.115;
    loadCellGroup.add(lowerEye);

    tagSubtree(loadCellGroup, 'load_cell_sensor');
    root.add(loadCellGroup);
    explodableParts.push({
      group: loadCellGroup,
      basePos: loadCellGroup.position.clone(),
      explodeOffset: new THREE.Vector3(0, -0.78, 0),
    });

    // Tier 4: Braided Steel Cable & Servo Quick-Release Hook (local Y in [-1.66, -1.12], explode [0, -0.82, 0])
    const hookGroup = new THREE.Group();
    hookGroup.position.set(0, -1.39, cargoZ);

    // Short braided metallic drop cable (local Y = +0.27 -> -0.02)
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.28, 12), steelMat);
    cable.position.y = 0.13;
    hookGroup.add(cable);

    // Cable crimp ferrule collars
    [0.24, 0.01].forEach((cy) => {
      const crimp = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.045, 12), aluMachinedMat);
      crimp.position.y = cy;
      hookGroup.add(crimp);
    });

    // Quick-release hook body + micro-servo actuator block
    const hookHousing = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.16), aluDarkMat);
    hookHousing.position.y = -0.08;
    hookGroup.add(hookHousing);

    const servoBox = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.12), factory.createAnodized(0x0284c7, 0.3, 0.8));
    servoBox.position.set(-0.155, -0.08, 0);
    hookGroup.add(servoBox);

    // Curved steel quick-release latch jaw + safety gate
    const jaw = new THREE.Mesh(
      new THREE.TorusGeometry(0.095, 0.024, 10, 20, Math.PI * 1.35),
      amberAccentMat
    );
    jaw.position.set(0, -0.175, 0);
    jaw.rotation.z = -Math.PI * 0.9;
    hookGroup.add(jaw);

    const latchPin = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.16, 10), steelMat);
    latchPin.rotation.z = Math.PI / 2;
    latchPin.position.set(0, -0.155, 0.02);
    hookGroup.add(latchPin);

    tagSubtree(hookGroup, 'cargo_winch');
    root.add(hookGroup);
    explodableParts.push({
      group: hookGroup,
      basePos: hookGroup.position.clone(),
      explodeOffset: new THREE.Vector3(0, -0.82, 0),
    });

    // Tier 5: Industrial Heavy Cargo Crate (local Y in [-2.50, -1.66], explode [0, -0.90, 0] -> Y_min = -3.40, floor = -3.45!)
    const crateGroup = new THREE.Group();
    crateGroup.position.set(0, -2.08, cargoZ);

    // Main ruggedized industrial cargo case
    const crateBox = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.8, 1.02), cargoBodyMat);
    crateGroup.add(crateBox);

    // Chamfered top lid rim
    const crateLid = new THREE.Mesh(new THREE.BoxGeometry(1.31, 0.08, 1.05), aluDarkMat);
    crateLid.position.y = 0.36;
    crateGroup.add(crateLid);

    // 8 rubberized anti-shock corner bumpers
    [-0.63, 0.63].forEach((bx) => {
      [-0.38, 0.38].forEach((by) => {
        [-0.5, 0.5].forEach((bz) => {
          const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), damperRubberMat);
          bumper.position.set(bx, by, bz);
          crateGroup.add(bumper);
        });
      });
    });

    // 2 heavy-duty orange ratchet cargo straps wrapping around crate
    [-0.36, 0.36].forEach((sx) => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.84, 1.06), cargoOrangeMat);
      strap.position.set(sx, 0, 0);
      crateGroup.add(strap);

      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.06), aluMachinedMat);
      buckle.position.set(sx, 0.08, 0.54);
      crateGroup.add(buckle);
    });

    // Top anodized lifting bar + steel D-ring (meets quick-release hook at local Y = -1.66)
    const liftBar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.04, 0.18), aluMachinedMat);
    liftBar.position.y = 0.415;
    crateGroup.add(liftBar);

    const dRing = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 10, 20, Math.PI), steelMat);
    dRing.position.set(0, 0.42, 0);
    crateGroup.add(dRing);

    // Recessed industrial carry handles on left & right sides
    [-0.655, 0.655].forEach((hx) => {
      const handleBar = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.045, 0.34), aluMachinedMat);
      handleBar.position.set(hx, 0.12, 0);
      crateGroup.add(handleBar);
    });

    // Front, rear & side caution / medical payload labels
    [
      { pos: [0, 0.02, 0.515] as [number, number, number], rotY: 0, w: 0.96, h: 0.42 },
      { pos: [0, 0.02, -0.515] as [number, number, number], rotY: Math.PI, w: 0.96, h: 0.42 },
      { pos: [0.646, -0.02, 0] as [number, number, number], rotY: Math.PI / 2, w: 0.78, h: 0.34 },
      { pos: [-0.646, -0.02, 0] as [number, number, number], rotY: -Math.PI / 2, w: 0.78, h: 0.34 },
    ].forEach(({ pos, rotY, w, h }) => {
      const label = new THREE.Mesh(new THREE.PlaneGeometry(w, h), cargoLabelMat);
      label.position.set(...pos);
      label.rotation.y = rotY;
      crateGroup.add(label);
    });

    // Hall-effect door lock sensor status LED
    const doorLed = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), greenLedMat);
    doorLed.position.set(0.48, 0.32, 0.525);
    crateGroup.add(doorLed);

    tagSubtree(crateGroup, 'cargo_crate');
    root.add(crateGroup);
    cargoCrateGroup = crateGroup;
    explodableParts.push({
      group: crateGroup,
      basePos: crateGroup.position.clone(),
      explodeOffset: new THREE.Vector3(0, -0.9, 0),
    });
  } else {
    // ================= VTOL Internal Endurance Battery Pack =================
    const vtolBatGroup = new THREE.Group();
    vtolBatGroup.position.set(0, 0.12, -0.82);

    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.42, 1.32), batBodyMat);
    vtolBatGroup.add(pack);

    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.22), batLabelMat);
    label.position.set(0, 0.215, 0);
    label.rotation.x = -Math.PI / 2;
    vtolBatGroup.add(label);

    [-0.35, 0.35].forEach((zStrap) => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.45, 0.08), batStrapMat);
      strap.position.set(0, 0, zStrap);
      vtolBatGroup.add(strap);
    });

    const pmu = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 0.38), pmuAluMat);
    pmu.position.set(0, 0.22, 0.56);
    vtolBatGroup.add(pmu);

    const xt90 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.11, 0.14), xt90Mat);
    xt90.position.set(-0.18, 0.1, 0.72);
    vtolBatGroup.add(xt90);

    tagSubtree(vtolBatGroup, 'battery_power');
    root.add(vtolBatGroup);
    explodableParts.push({
      group: vtolBatGroup,
      basePos: vtolBatGroup.position.clone(),
      explodeOffset: new THREE.Vector3(0, -0.35, -0.55),
    });

    // ================= VTOL 4× Wing Aileron & Tail Elevator Servos =================
    const servoBodyMat = factory.createAnodized(0x0284c7, 0.3, 0.78);
    const servoGearMat = factory.createAnodized(0xcbd5e1, 0.2, 0.94);
    const pushrodMat = factory.createAnodized(0x94a3b8, 0.22, 0.92);

    const makeServoUnit = (pos: [number, number, number], explode: [number, number, number], scale = 1) => {
      const sGroup = new THREE.Group();
      sGroup.position.set(...pos);

      const box = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.28), servoBodyMat);
      sGroup.add(box);

      const gear = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.06, 16), servoGearMat);
      gear.position.set(0, 0.075, 0.05);
      sGroup.add(gear);

      const horn = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.024, 0.18), servoGearMat);
      horn.position.set(0, 0.1, -0.02);
      sGroup.add(horn);

      const pushrod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.28, 8), pushrodMat);
      pushrod.rotation.x = Math.PI / 2;
      pushrod.position.set(0, 0.095, -0.18);
      sGroup.add(pushrod);

      const ctrlHorn = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.1, 0.08), servoGearMat);
      ctrlHorn.position.set(0, 0.06, -0.32);
      sGroup.add(ctrlHorn);

      if (scale !== 1) sGroup.scale.setScalar(scale);
      tagSubtree(sGroup, 'wing_servos');
      root.add(sGroup);
      explodableParts.push({
        group: sGroup,
        basePos: sGroup.position.clone(),
        explodeOffset: new THREE.Vector3(...explode),
      });
    };

    // 2× Wing Aileron Servos
    makeServoUnit([3.35, 0.56, -0.42], [1.15, 0.78, -0.25], 1.0);
    makeServoUnit([-3.35, 0.56, -0.42], [-1.15, 0.78, -0.25], 1.0);
    // 2× Tail Elevator Servos
    makeServoUnit([1.35, 1.56, -3.12], [0, 0.65, -1.1], 0.85);
    makeServoUnit([-1.35, 1.56, -3.12], [0, 0.65, -1.1], 0.85);

    // ================= VTOL Integrated Belly Cargo / Payload Bay =================
    const cargoGroup = new THREE.Group();
    cargoGroup.position.set(0, -0.26, -0.1);

    const bayHullMat = factory.createAnodized(0x1e293b, 0.36, 0.58);
    const bayAccentMat = factory.createAnodized(0x10b981, 0.32, 0.68);
    const bayLatchMat = factory.createAnodized(0x94a3b8, 0.25, 0.9);

    const bayMain = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.42, 1.38), bayHullMat);
    cargoGroup.add(bayMain);

    // Streamlined bevel end fairings
    const bayFwd = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 0.3, 4), bayHullMat);
    bayFwd.rotation.y = Math.PI / 4;
    bayFwd.rotation.x = Math.PI / 2;
    bayFwd.scale.set(1.5, 1.0, 0.65);
    bayFwd.position.set(0, 0.02, 0.78);
    cargoGroup.add(bayFwd);

    const bayRear = bayFwd.clone();
    bayRear.rotation.x = -Math.PI / 2;
    bayRear.position.set(0, 0.02, -0.78);
    cargoGroup.add(bayRear);

    // Double belly hatch seam & quick-release latches
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.02, 1.24), bayAccentMat);
    seam.position.set(0, -0.215, 0);
    cargoGroup.add(seam);

    [-0.36, 0.36].forEach((zLatch) => {
      const latch = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.08), bayLatchMat);
      latch.position.set(0, -0.22, zLatch);
      cargoGroup.add(latch);
    });

    tagSubtree(cargoGroup, 'cargo_bay');
    root.add(cargoGroup);
    explodableParts.push({
      group: cargoGroup,
      basePos: cargoGroup.position.clone(),
      explodeOffset: new THREE.Vector3(0, -1.05, -0.1),
    });
  }

  return { root, explodableParts, gimbalPitchGroup, gimbalYawGroup, cargoCrateGroup };
}
