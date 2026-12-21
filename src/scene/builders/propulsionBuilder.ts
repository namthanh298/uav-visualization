import * as THREE from 'three';
import type { MaterialFactory } from '../materials';
import type { AirframeType } from '../../types/uav';
import type { ExplodablePart } from './airframeBuilder';

export interface SpinningPropeller {
  group: THREE.Group;
  spinDir: number;
  axis: 'y' | 'z';
}

function tagSubtree(obj: THREE.Object3D, componentId: string) {
  obj.traverse((child) => {
    child.userData.componentId = componentId;
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function createPropBlade(
  length: number,
  mat: THREE.Material,
  tipMat: THREE.Material
): THREE.Group {
  const bladeGroup = new THREE.Group();

  const scaleW = Math.max(0.75, length / 1.62);
  const shape = new THREE.Shape();
  shape.moveTo(0.08 * scaleW, -0.065 * scaleW);
  shape.quadraticCurveTo(length * 0.35, -0.14 * scaleW, length * 0.78, -0.095 * scaleW);
  shape.quadraticCurveTo(length * 0.96, -0.055 * scaleW, length, 0);
  shape.quadraticCurveTo(length * 0.96, 0.055 * scaleW, length * 0.78, 0.095 * scaleW);
  shape.quadraticCurveTo(length * 0.35, 0.125 * scaleW, 0.08 * scaleW, 0.065 * scaleW);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);

  const blade = new THREE.Mesh(geo, mat);
  blade.rotation.x = 0.09;
  bladeGroup.add(blade);

  const tipGeo = new THREE.BoxGeometry(0.14 * scaleW, 0.022, 0.1 * scaleW);
  const tip = new THREE.Mesh(tipGeo, tipMat);
  tip.position.set(length - 0.09 * scaleW, 0.01, 0);
  tip.rotation.x = 0.09;
  bladeGroup.add(tip);

  return bladeGroup;
}

interface MotorMaterials {
  motorBellMat: THREE.Material;
  motorBaseMat: THREE.Material;
  motorAccentMat: THREE.Material;
  copperMat: THREE.Material;
  propCarbonMat: THREE.Material;
  propTipMat: THREE.Material;
}

interface EscMaterials {
  escBodyMat: THREE.Material;
  escFinMat: THREE.Material;
  escLedMat: THREE.Material;
  escWireMat: THREE.Material;
}

function createEscUnit(mats: EscMaterials, scale = 1): THREE.Group {
  const escGroup = new THREE.Group();
  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.56), mats.escBodyMat);
  escGroup.add(housing);

  for (let i = -3; i <= 3; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.045, 0.52), mats.escFinMat);
    fin.position.set(i * 0.042, -0.075, 0);
    escGroup.add(fin);
  }

  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.36), mats.escFinMat);
  saddle.position.y = 0.09;
  escGroup.add(saddle);

  const led = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.025, 0.04), mats.escLedMat);
  led.position.set(0.14, 0.01, -0.22);
  escGroup.add(led);

  [-0.06, 0, 0.06].forEach((xOff) => {
    const lead = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 8), mats.escWireMat);
    lead.rotation.x = Math.PI / 2;
    lead.position.set(xOff, 0.02, 0.42);
    escGroup.add(lead);
  });

  if (scale !== 1) escGroup.scale.setScalar(scale);
  return escGroup;
}

function createBrushlessMotor(
  mats: MotorMaterials,
  factory: MaterialFactory,
  navColor: number | null,
  navOffsetX = 0.18,
  navOffsetZ = 0.18,
  scale = 1
): THREE.Group {
  const motorGroup = new THREE.Group();

  const baseFlange = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.35, 0.08, 24),
    mats.motorBaseMat
  );
  baseFlange.position.y = -0.13;
  motorGroup.add(baseFlange);

  const coilCore = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.18, 16), mats.copperMat);
  motorGroup.add(coilCore);

  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.16, 8), mats.copperMat);
    pole.position.set(Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22);
    motorGroup.add(pole);
  }

  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.2, 0.045), mats.motorBellMat);
    pillar.position.set(Math.cos(a) * 0.33, 0.01, Math.sin(a) * 0.33);
    pillar.rotation.y = -a;
    motorGroup.add(pillar);
  }

  const lowerRing = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.028, 10, 28), mats.motorBellMat);
  lowerRing.rotation.x = Math.PI / 2;
  lowerRing.position.y = -0.075;
  motorGroup.add(lowerRing);

  const upperCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.355, 0.065, 28),
    mats.motorBellMat
  );
  upperCap.position.y = 0.115;
  motorGroup.add(upperCap);

  const crownRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.014, 8, 24),
    mats.motorAccentMat
  );
  crownRing.rotation.x = Math.PI / 2;
  crownRing.position.y = 0.148;
  motorGroup.add(crownRing);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 16), mats.motorBaseMat);
  shaft.position.y = 0.175;
  motorGroup.add(shaft);

  if (navColor !== null) {
    const navMat = factory.createEmissiveAccent(navColor, 2.0);
    const navLed = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), navMat);
    navLed.position.set(navOffsetX, -0.24, navOffsetZ);
    motorGroup.add(navLed);
  }

  if (scale !== 1) motorGroup.scale.setScalar(scale);
  return motorGroup;
}

function createPropellerSpinner(
  mats: MotorMaterials,
  bladeLength: number,
  initialAngle: number
): THREE.Group {
  const propSpinner = new THREE.Group();
  propSpinner.rotation.y = initialAngle;

  const hubScale = Math.max(0.72, bladeLength / 1.62);
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14 * hubScale, 0.16 * hubScale, 0.075, 18),
    mats.motorBaseMat
  );
  propSpinner.add(hub);
  const spinnerCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.095 * hubScale, 0.11, 16),
    mats.motorAccentMat
  );
  spinnerCone.position.y = 0.085;
  propSpinner.add(spinnerCone);

  const blade1 = createPropBlade(bladeLength, mats.propCarbonMat, mats.propTipMat);
  const blade2 = createPropBlade(bladeLength, mats.propCarbonMat, mats.propTipMat);
  blade2.rotation.y = Math.PI;
  propSpinner.add(blade1, blade2);

  return propSpinner;
}

export function buildPropulsion(
  factory: MaterialFactory,
  airframe: AirframeType = 'quad'
): {
  root: THREE.Group;
  explodableParts: ExplodablePart[];
  propellers: SpinningPropeller[];
} {
  const root = new THREE.Group();
  const explodableParts: ExplodablePart[] = [];
  const propellers: SpinningPropeller[] = [];

  const accentHex =
    airframe === 'hexa' ? 0xf59e0b : airframe === 'vtol' ? 0x10b981 : 0x0ea5e9;

  const escMats: EscMaterials = {
    escBodyMat: factory.createAnodized(0x1f2937, 0.32, 0.85),
    escFinMat: factory.createAnodized(0x475569, 0.25, 0.9),
    escLedMat: factory.createEmissiveAccent(0x34d399, 1.8),
    escWireMat: factory.createRubber(0x18181b),
  };

  const motorMats: MotorMaterials = {
    motorBellMat: factory.createAnodized(0x1e2530, 0.26, 0.88),
    motorBaseMat: factory.createAnodized(0x64748b, 0.24, 0.9),
    motorAccentMat: factory.createAnodized(accentHex, 0.3, 0.82),
    copperMat: factory.createCopperCoil(),
    propCarbonMat: factory.createCarbon(3.0, 1.0),
    propTipMat: factory.createAnodized(0xf97316, 0.38, 0.25),
  };

  if (airframe === 'quad') {
    const armConfigs: { sx: number; sz: number; spinDir: number; navColor: number }[] = [
      { sx: 1, sz: 1, spinDir: -1, navColor: 0x22c55e },
      { sx: -1, sz: 1, spinDir: 1, navColor: 0xef4444 },
      { sx: 1, sz: -1, spinDir: 1, navColor: 0xf8fafc },
      { sx: -1, sz: -1, spinDir: -1, navColor: 0xf8fafc },
    ];

    armConfigs.forEach(({ sx, sz, spinDir, navColor }) => {
      const yaw = Math.atan2(sx, sz);

      const escGroup = createEscUnit(escMats, 1);
      escGroup.position.set(sx * 1.556, 0.2, sz * 1.556);
      escGroup.rotation.y = yaw;
      tagSubtree(escGroup, 'esc_units');
      root.add(escGroup);
      explodableParts.push({
        group: escGroup,
        basePos: escGroup.position.clone(),
        explodeOffset: new THREE.Vector3(sx * 0.67, -0.38, sz * 0.67),
      });

      const motorGroup = createBrushlessMotor(
        motorMats,
        factory,
        navColor,
        sx * 0.18,
        sz * 0.18,
        1
      );
      motorGroup.position.set(sx * 2.45, 0.76, sz * 2.45);
      tagSubtree(motorGroup, 'propulsion_motors');
      root.add(motorGroup);
      explodableParts.push({
        group: motorGroup,
        basePos: motorGroup.position.clone(),
        explodeOffset: new THREE.Vector3(sx * 0.85, 0.45, sz * 0.85),
      });

      const propWrapper = new THREE.Group();
      propWrapper.position.set(sx * 2.45, 1.03, sz * 2.45);
      const propSpinner = createPropellerSpinner(
        motorMats,
        1.62,
        sx * sz > 0 ? 0.55 : -0.45
      );
      propWrapper.add(propSpinner);
      tagSubtree(propWrapper, 'propulsion_motors');
      root.add(propWrapper);

      explodableParts.push({
        group: propWrapper,
        basePos: propWrapper.position.clone(),
        explodeOffset: new THREE.Vector3(sx * 0.85, 1.25, sz * 0.85),
      });
      propellers.push({ group: propSpinner, spinDir, axis: 'y' });
    });
  } else if (airframe === 'hexa') {
    const anglesDeg = [30, 90, 150, 210, 270, 330];
    anglesDeg.forEach((deg, idx) => {
      const rad = (deg * Math.PI) / 180;
      const dx = Math.sin(rad);
      const dz = Math.cos(rad);
      const spinDir = idx % 2 === 0 ? -1 : 1;
      const navColor = dz > 0.3 ? (dx > 0 ? 0x22c55e : 0xef4444) : 0xf8fafc;

      // ESC under arm at r = 2.60
      const escGroup = createEscUnit(escMats, 1.06);
      escGroup.position.set(dx * 2.6, 0.2, dz * 2.6);
      escGroup.rotation.y = rad;
      tagSubtree(escGroup, 'esc_units');
      root.add(escGroup);
      explodableParts.push({
        group: escGroup,
        basePos: escGroup.position.clone(),
        explodeOffset: new THREE.Vector3(dx * 0.78, -0.42, dz * 0.78),
      });

      // Larger Hexa Motor at r = 4.15
      const motorGroup = createBrushlessMotor(
        motorMats,
        factory,
        navColor,
        dx * 0.2,
        dz * 0.2,
        1.12
      );
      motorGroup.position.set(dx * 4.15, 0.78, dz * 4.15);
      tagSubtree(motorGroup, 'propulsion_motors');
      root.add(motorGroup);
      explodableParts.push({
        group: motorGroup,
        basePos: motorGroup.position.clone(),
        explodeOffset: new THREE.Vector3(dx * 1.0, 0.48, dz * 1.0),
      });

      // Carbon Propeller (blade length 1.58 prevents tip overlap across 60° arms)
      const propWrapper = new THREE.Group();
      propWrapper.position.set(dx * 4.15, 1.08, dz * 4.15);
      const propSpinner = createPropellerSpinner(motorMats, 1.58, idx * 0.52);
      propWrapper.add(propSpinner);
      tagSubtree(propWrapper, 'propulsion_motors');
      root.add(propWrapper);

      explodableParts.push({
        group: propWrapper,
        basePos: propWrapper.position.clone(),
        explodeOffset: new THREE.Vector3(dx * 1.0, 1.32, dz * 1.0),
      });
      propellers.push({ group: propSpinner, spinDir, axis: 'y' });
    });
  } else {
    // VTOL QuadPlane (4 Lift Motors on twin booms + 1 Rear Pusher Motor)
    const liftConfigs = [
      { x: 2.1, zMotor: 2.05, zEsc: 1.35, spinDir: -1, navColor: 0x22c55e },
      { x: -2.1, zMotor: 2.05, zEsc: 1.35, spinDir: 1, navColor: 0xef4444 },
      { x: 2.1, zMotor: -1.95, zEsc: -1.25, spinDir: 1, navColor: 0xf8fafc },
      { x: -2.1, zMotor: -1.95, zEsc: -1.25, spinDir: -1, navColor: 0xf8fafc },
    ];

    liftConfigs.forEach(({ x, zMotor, zEsc, spinDir, navColor }) => {
      const side = x > 0 ? 1 : -1;
      const escGroup = createEscUnit(escMats, 0.92);
      escGroup.position.set(x, 0.34, zEsc);
      escGroup.rotation.y = zMotor > 0 ? 0 : Math.PI;
      tagSubtree(escGroup, 'esc_units');
      root.add(escGroup);
      explodableParts.push({
        group: escGroup,
        basePos: escGroup.position.clone(),
        explodeOffset: new THREE.Vector3(side * 0.75, -0.32, zMotor > 0 ? 0.2 : -0.2),
      });

      const motorGroup = createBrushlessMotor(motorMats, factory, navColor, 0, 0, 0.8);
      motorGroup.position.set(x, 0.78, zMotor);
      tagSubtree(motorGroup, 'propulsion_motors');
      root.add(motorGroup);
      explodableParts.push({
        group: motorGroup,
        basePos: motorGroup.position.clone(),
        explodeOffset: new THREE.Vector3(side * 0.75, 0.55, zMotor > 0 ? 0.35 : -0.35),
      });

      const propWrapper = new THREE.Group();
      propWrapper.position.set(x, 1.0, zMotor);
      const propSpinner = createPropellerSpinner(motorMats, 1.05, side * 0.45);
      propWrapper.add(propSpinner);
      tagSubtree(propWrapper, 'propulsion_motors');
      root.add(propWrapper);
      explodableParts.push({
        group: propWrapper,
        basePos: propWrapper.position.clone(),
        explodeOffset: new THREE.Vector3(side * 0.75, 1.3, zMotor > 0 ? 0.35 : -0.35),
      });
      propellers.push({ group: propSpinner, spinDir, axis: 'y' });
    });

    // Rear Pusher ESC inside tail bay
    const pusherEsc = createEscUnit(escMats, 0.94);
    pusherEsc.position.set(0, 0.32, -1.65);
    pusherEsc.rotation.y = Math.PI;
    tagSubtree(pusherEsc, 'esc_units');
    root.add(pusherEsc);
    explodableParts.push({
      group: pusherEsc,
      basePos: pusherEsc.position.clone(),
      explodeOffset: new THREE.Vector3(0, -0.25, -0.85),
    });

    // Rear Pusher Motor pointing toward -Z
    const pusherMotor = createBrushlessMotor(motorMats, factory, null, 0, 0, 0.86);
    pusherMotor.rotation.x = -Math.PI / 2;
    pusherMotor.position.set(0, 0.32, -2.3);
    tagSubtree(pusherMotor, 'propulsion_motors');
    root.add(pusherMotor);
    explodableParts.push({
      group: pusherMotor,
      basePos: pusherMotor.position.clone(),
      explodeOffset: new THREE.Vector3(0, 0, -1.25),
    });

    // Rear Pusher Propeller rotating around Z axis
    const pusherPropWrapper = new THREE.Group();
    pusherPropWrapper.position.set(0, 0.32, -2.56);
    const pusherSpinnerWrap = new THREE.Group();
    pusherSpinnerWrap.rotation.x = -Math.PI / 2;
    const pusherBlades = createPropellerSpinner(motorMats, 0.92, 0.25);
    pusherSpinnerWrap.add(pusherBlades);
    pusherPropWrapper.add(pusherSpinnerWrap);
    tagSubtree(pusherPropWrapper, 'propulsion_motors');
    root.add(pusherPropWrapper);
    explodableParts.push({
      group: pusherPropWrapper,
      basePos: pusherPropWrapper.position.clone(),
      explodeOffset: new THREE.Vector3(0, 0, -1.85),
    });
    propellers.push({ group: pusherPropWrapper, spinDir: 1, axis: 'z' });
  }

  return { root, explodableParts, propellers };
}
