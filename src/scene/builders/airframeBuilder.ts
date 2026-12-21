import * as THREE from 'three';
import type { MaterialFactory } from '../materials';
import type { AirframeType, Vec3 } from '../../types/uav';

export interface ExplodablePart {
  group: THREE.Group;
  basePos: THREE.Vector3;
  explodeOffset: THREE.Vector3;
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

function createChamferedPlate(
  halfW: number,
  halfL: number,
  chamfer: number,
  thickness: number,
  cutSlots = true
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-halfW + chamfer, -halfL);
  shape.lineTo(halfW - chamfer, -halfL);
  shape.lineTo(halfW, -halfL + chamfer);
  shape.lineTo(halfW, halfL - chamfer);
  shape.lineTo(halfW - chamfer, halfL);
  shape.lineTo(-halfW + chamfer, halfL);
  shape.lineTo(-halfW, halfL - chamfer);
  shape.lineTo(-halfW, -halfL + chamfer);
  shape.closePath();

  if (cutSlots) {
    // Symmetric CNC weight-reduction slots
    const addSlot = (cx: number, cy: number, w: number, h: number) => {
      const hole = new THREE.Path();
      const hw = w / 2;
      const hh = h / 2;
      hole.moveTo(cx - hw, cy - hh);
      hole.lineTo(cx + hw, cy - hh);
      hole.lineTo(cx + hw, cy + hh);
      hole.lineTo(cx - hw, cy + hh);
      hole.closePath();
      shape.holes.push(hole);
    };
    addSlot(-0.56, 0.72, 0.28, 0.16);
    addSlot(0.56, 0.72, 0.28, 0.16);
    addSlot(-0.56, -0.72, 0.28, 0.16);
    addSlot(0.56, -0.72, 0.28, 0.16);
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2); // Extrusion along +Y, shape Y -> -Z
  return geo;
}

function createHexPlate(
  radius: number,
  thickness: number,
  cutSlots = true
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const x = Math.cos(a) * radius;
    const y = Math.sin(a) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  if (cutSlots) {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + Math.PI / 6;
      const rSlot = radius * 0.64;
      const cx = Math.cos(a) * rSlot;
      const cy = Math.sin(a) * rSlot;
      const hole = new THREE.Path();
      hole.absarc(cx, cy, radius * 0.085, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.009,
    bevelSize: 0.009,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function createStrutBetween(
  a: THREE.Vector3,
  b: THREE.Vector3,
  radius: number,
  mat: THREE.Material
): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(radius, radius, len, 12);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.addVectors(a, b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

function buildQuadAirframe(factory: MaterialFactory): {
  root: THREE.Group;
  explodableParts: ExplodablePart[];
} {
  const root = new THREE.Group();
  const explodableParts: ExplodablePart[] = [];

  const carbonPlateMat = factory.createCarbon(2.2, 2.2);
  const carbonTubeMat = factory.createCarbon(4.0, 1.0);
  const aluDarkMat = factory.createAnodized(0x28303d, 0.3, 0.85);
  const aluSilverMat = factory.createAnodized(0x94a3b8, 0.25, 0.9);
  const aluAccentMat = factory.createAnodized(0x0ea5e9, 0.32, 0.78);
  const rubberMat = factory.createRubber(0x111318);

  const registerPart = (group: THREE.Group, offset: Vec3) => {
    tagSubtree(group, 'frame_chassis');
    root.add(group);
    explodableParts.push({
      group,
      basePos: group.position.clone(),
      explodeOffset: new THREE.Vector3(...offset),
    });
  };

  // 1. Bottom Carbon Plate: Y in [-0.06, 0.00], anchor (0, 0, 0)
  const bottomGroup = new THREE.Group();
  const bottomGeo = createChamferedPlate(1.05, 1.35, 0.26, 0.044, true);
  const bottomMesh = new THREE.Mesh(bottomGeo, carbonPlateMat);
  bottomMesh.position.y = -0.052;
  bottomGroup.add(bottomMesh);

  const noseLip = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.04, 0.06), aluDarkMat);
  noseLip.position.set(0, -0.028, 1.36);
  bottomGroup.add(noseLip);
  registerPart(bottomGroup, [0, 0, 0]);

  // 2. Mid Vibration-Damped Avionics Tray: Y in [0.42, 0.46], Explode (0, +0.55, 0)
  const midGroup = new THREE.Group();
  const midGeo = createChamferedPlate(0.62, 0.65, 0.14, 0.026, false);
  const midMesh = new THREE.Mesh(midGeo, carbonPlateMat);
  midMesh.position.y = 0.428;
  midGroup.add(midMesh);

  const damperCoords: [number, number][] = [
    [-0.46, -0.48],
    [0.46, -0.48],
    [-0.46, 0.48],
    [0.46, 0.48],
  ];
  damperCoords.forEach(([x, z]) => {
    const ball = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.065, 14), rubberMat);
    ball.position.set(x, 0.405, z);
    midGroup.add(ball);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.36, 8), aluSilverMat);
    post.position.set(x, 0.2, z);
    midGroup.add(post);
  });
  registerPart(midGroup, [0, 0.55, 0]);

  // 3. Top Carbon Plate: Y in [0.88, 0.94], Explode (0, +1.55, 0)
  const topGroup = new THREE.Group();
  const topGeo = createChamferedPlate(1.0, 1.25, 0.24, 0.044, true);
  const topMesh = new THREE.Mesh(topGeo, carbonPlateMat);
  topMesh.position.y = 0.888;
  topGroup.add(topMesh);

  [-0.95, 0.95].forEach((x) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.026, 1.6), aluAccentMat);
    rail.position.set(x, 0.944, 0);
    topGroup.add(rail);
  });

  const arrowGeo = new THREE.ConeGeometry(0.08, 0.16, 3);
  arrowGeo.rotateX(Math.PI / 2);
  const arrow = new THREE.Mesh(arrowGeo, aluAccentMat);
  arrow.position.set(0, 0.948, 1.12);
  topGroup.add(arrow);
  registerPart(topGroup, [0, 1.55, 0]);

  // 4. 8 Perimeter CNC Hex Standoffs: Explode (0, +0.78, 0)
  const standoffsGroup = new THREE.Group();
  const standoffPositions: [number, number][] = [
    [-0.92, -1.15],
    [0.92, -1.15],
    [-0.92, -0.4],
    [0.92, -0.4],
    [-0.92, 0.4],
    [0.92, 0.4],
    [-0.92, 1.15],
    [0.92, 1.15],
  ];
  standoffPositions.forEach(([x, z]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.88, 6), aluSilverMat);
    post.position.set(x, 0.44, z);
    standoffsGroup.add(post);

    [0.04, 0.84].forEach((y) => {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 6), aluDarkMat);
      collar.position.set(x, y, z);
      standoffsGroup.add(collar);
    });
  });
  registerPart(standoffsGroup, [0, 0.78, 0]);

  // 5. 4 Tubular Carbon Arms (45° X-config)
  const armSigns: [number, number][] = [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ];
  armSigns.forEach(([sx, sz]) => {
    const armGroup = new THREE.Group();
    const start = new THREE.Vector3(sx * 0.81, 0.42, sz * 0.81);
    const end = new THREE.Vector3(sx * 2.45, 0.42, sz * 2.45);
    const tube = createStrutBetween(start, end, 0.11, carbonTubeMat);
    armGroup.add(tube);

    const clamp = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.24, 16), aluDarkMat);
    clamp.position.copy(start);
    const dir = new THREE.Vector3().subVectors(end, start).normalize();
    clamp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    armGroup.add(clamp);

    const yoke = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.86, 12), aluDarkMat);
    yoke.position.set(sx * 0.84, 0.42, sz * 0.84);
    armGroup.add(yoke);

    const mountPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.36, 0.14, 24), aluDarkMat);
    mountPlate.position.set(sx * 2.45, 0.52, sz * 2.45);
    armGroup.add(mountPlate);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.014, 8, 20), aluAccentMat);
    ring.position.set(sx * 2.15, 0.42, sz * 2.15);
    ring.lookAt(sx * 3.0, 0.42, sz * 3.0);
    armGroup.add(ring);

    registerPart(armGroup, [sx * 0.39, 0, sz * 0.39]);
  });

  // 6. Dual-Skid Carbon Landing Gear
  [-1, 1].forEach((side) => {
    const gearGroup = new THREE.Group();

    [-0.95, 0.95].forEach((zOff) => {
      const topPt = new THREE.Vector3(side * 0.82, -0.06, zOff);
      const botPt = new THREE.Vector3(side * 1.38, -2.14, zOff);
      gearGroup.add(createStrutBetween(topPt, botPt, 0.056, carbonTubeMat));

      const topBracket = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.16), aluDarkMat);
      topBracket.position.set(side * 0.82, -0.09, zOff);
      gearGroup.add(topBracket);

      const tJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.18, 12), aluDarkMat);
      tJoint.rotation.x = Math.PI / 2;
      tJoint.position.set(side * 1.38, -2.14, zOff);
      gearGroup.add(tJoint);
    });

    const brace = createStrutBetween(
      new THREE.Vector3(side * 1.12, -1.16, -0.95),
      new THREE.Vector3(side * 1.12, -1.16, 0.95),
      0.036,
      carbonTubeMat
    );
    gearGroup.add(brace);

    const skid = createStrutBetween(
      new THREE.Vector3(side * 1.38, -2.14, -1.55),
      new THREE.Vector3(side * 1.38, -2.14, 1.55),
      0.068,
      carbonTubeMat
    );
    gearGroup.add(skid);

    [-1.42, 0, 1.42].forEach((zPad) => {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.18, 14), rubberMat);
      pad.rotation.x = Math.PI / 2;
      pad.position.set(side * 1.38, -2.16, zPad);
      gearGroup.add(pad);
    });

    registerPart(gearGroup, [side * 0.55, -1.35, 0]);
  });

  return { root, explodableParts };
}

function buildHexaAirframe(factory: MaterialFactory): {
  root: THREE.Group;
  explodableParts: ExplodablePart[];
} {
  const root = new THREE.Group();
  const explodableParts: ExplodablePart[] = [];

  const carbonPlateMat = factory.createCarbon(2.8, 2.8);
  const carbonTubeMat = factory.createCarbon(4.5, 1.0);
  const aluDarkMat = factory.createAnodized(0x28303d, 0.3, 0.85);
  const aluSilverMat = factory.createAnodized(0x94a3b8, 0.25, 0.9);
  const aluAmberMat = factory.createAnodized(0xf59e0b, 0.32, 0.78);
  const rubberMat = factory.createRubber(0x111318);

  const registerPart = (group: THREE.Group, offset: Vec3) => {
    tagSubtree(group, 'frame_chassis');
    root.add(group);
    explodableParts.push({
      group,
      basePos: group.position.clone(),
      explodeOffset: new THREE.Vector3(...offset),
    });
  };

  // 1. Larger Hexagonal Bottom Plate (radius 1.48) + forward nose rail extension
  const bottomGroup = new THREE.Group();
  const bottomGeo = createHexPlate(1.48, 0.052, true);
  const bottomMesh = new THREE.Mesh(bottomGeo, carbonPlateMat);
  bottomMesh.position.y = -0.056;
  bottomGroup.add(bottomMesh);

  // Forward sensor shelf for Radar / RGB Camera
  const noseShelf = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.048, 0.55), carbonPlateMat);
  noseShelf.position.set(0, -0.032, 1.28);
  bottomGroup.add(noseShelf);
  const noseLip = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.045, 0.07), aluAmberMat);
  noseLip.position.set(0, -0.025, 1.54);
  bottomGroup.add(noseLip);
  registerPart(bottomGroup, [0, 0, 0]);

  // 2. Mid Vibration-Damped Avionics Tray
  const midGroup = new THREE.Group();
  const midGeo = createChamferedPlate(0.68, 0.7, 0.16, 0.028, false);
  const midMesh = new THREE.Mesh(midGeo, carbonPlateMat);
  midMesh.position.y = 0.428;
  midGroup.add(midMesh);

  [
    [-0.5, -0.52],
    [0.5, -0.52],
    [-0.5, 0.52],
    [0.5, 0.52],
  ].forEach(([x, z]) => {
    const ball = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.068, 14), rubberMat);
    ball.position.set(x, 0.405, z);
    midGroup.add(ball);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.36, 8), aluSilverMat);
    post.position.set(x, 0.2, z);
    midGroup.add(post);
  });
  registerPart(midGroup, [0, 0.55, 0]);

  // 3. Top Hexagonal Carbon Plate (radius 1.44)
  const topGroup = new THREE.Group();
  const topGeo = createHexPlate(1.44, 0.05, true);
  const topMesh = new THREE.Mesh(topGeo, carbonPlateMat);
  topMesh.position.y = 0.888;
  topGroup.add(topMesh);

  // Amber anodized heavy-lift perimeter trim ring
  const trimRing = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.016, 8, 6), aluAmberMat);
  trimRing.rotation.x = Math.PI / 2;
  trimRing.position.y = 0.946;
  topGroup.add(trimRing);

  const arrowGeo = new THREE.ConeGeometry(0.09, 0.18, 3);
  arrowGeo.rotateX(Math.PI / 2);
  const arrow = new THREE.Mesh(arrowGeo, aluAmberMat);
  arrow.position.set(0, 0.95, 1.18);
  topGroup.add(arrow);
  registerPart(topGroup, [0, 1.55, 0]);

  // 4. 6 Perimeter CNC Hex Standoffs (at 0°, 60°, ..., 300°)
  const standoffsGroup = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const x = Math.cos(a) * 1.24;
    const z = Math.sin(a) * 1.24;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.88, 6), aluSilverMat);
    post.position.set(x, 0.44, z);
    standoffsGroup.add(post);

    [0.04, 0.84].forEach((y) => {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.065, 6), aluDarkMat);
      collar.position.set(x, y, z);
      standoffsGroup.add(collar);
    });
  }
  registerPart(standoffsGroup, [0, 0.78, 0]);

  // 5. 6 Tubular Carbon Arms at 30°, 90°, 150°, 210°, 270°, 330° (r = 1.18 -> 4.15)
  const armAnglesDeg = [30, 90, 150, 210, 270, 330];
  armAnglesDeg.forEach((deg) => {
    const rad = (deg * Math.PI) / 180;
    const dx = Math.sin(rad);
    const dz = Math.cos(rad);

    const armGroup = new THREE.Group();
    const start = new THREE.Vector3(dx * 1.18, 0.42, dz * 1.18);
    const end = new THREE.Vector3(dx * 4.15, 0.42, dz * 4.15);
    const tube = createStrutBetween(start, end, 0.125, carbonTubeMat);
    armGroup.add(tube);

    const dir = new THREE.Vector3().subVectors(end, start).normalize();
    const clamp = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.28, 16), aluDarkMat);
    clamp.position.copy(start);
    clamp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    armGroup.add(clamp);

    const yoke = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.86, 12), aluDarkMat);
    yoke.position.set(dx * 1.2, 0.42, dz * 1.2);
    armGroup.add(yoke);

    const mountPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.4, 0.15, 24), aluDarkMat);
    mountPlate.position.set(dx * 4.15, 0.52, dz * 4.15);
    armGroup.add(mountPlate);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.016, 8, 20), aluAmberMat);
    ring.position.set(dx * 3.72, 0.42, dz * 3.72);
    ring.lookAt(dx * 5.0, 0.42, dz * 5.0);
    armGroup.add(ring);

    registerPart(armGroup, [dx * 0.62, 0, dz * 0.62]);
  });

  // 6. Tall T-Shaped Heavy-Lift Dual-Skid Carbon Landing Gear (X = ±1.98, rubber pads to local Y = -3.45 -> world Y = -2.25)
  [-1, 1].forEach((side) => {
    const gearGroup = new THREE.Group();

    [-1.18, 1.18].forEach((zOff) => {
      const topPt = new THREE.Vector3(side * 1.18, -0.06, zOff);
      const botPt = new THREE.Vector3(side * 1.98, -3.34, zOff);
      gearGroup.add(createStrutBetween(topPt, botPt, 0.068, carbonTubeMat));

      const topBracket = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.2), aluDarkMat);
      topBracket.position.set(side * 1.18, -0.09, zOff);
      gearGroup.add(topBracket);

      // Gusset collar ring near mid-height
      const midRing = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.09, 12), aluAmberMat);
      midRing.position.set(side * 1.58, -1.75, zOff);
      gearGroup.add(midRing);

      // Lower T-joint CNC clamp
      const tJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.24, 14), aluDarkMat);
      tJoint.rotation.x = Math.PI / 2;
      tJoint.position.set(side * 1.98, -3.34, zOff);
      gearGroup.add(tJoint);
    });

    // Horizontal cross-brace tying front & rear legs for cargo load stiffness
    const brace = createStrutBetween(
      new THREE.Vector3(side * 1.58, -1.75, -1.18),
      new THREE.Vector3(side * 1.58, -1.75, 1.18),
      0.044,
      carbonTubeMat
    );
    gearGroup.add(brace);

    // Lower diagonal T-brace gusset
    const lowBrace = createStrutBetween(
      new THREE.Vector3(side * 1.78, -2.55, -1.18),
      new THREE.Vector3(side * 1.78, -2.55, 1.18),
      0.036,
      carbonTubeMat
    );
    gearGroup.add(lowBrace);

    // Main tall skid longitudinal carbon tube (Z from -1.95 to +1.95)
    const skid = createStrutBetween(
      new THREE.Vector3(side * 1.98, -3.34, -1.95),
      new THREE.Vector3(side * 1.98, -3.34, 1.95),
      0.082,
      carbonTubeMat
    );
    gearGroup.add(skid);

    // Rubber anti-slip end pads reaching local Y = -3.45 (world Y = -2.25)
    [-1.78, 0, 1.78].forEach((zPad) => {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.22, 14), rubberMat);
      pad.rotation.x = Math.PI / 2;
      pad.position.set(side * 1.98, -3.345, zPad);
      gearGroup.add(pad);
    });

    // Explode horizontally only so tall skids never pierce the CAD floor
    registerPart(gearGroup, [side * 0.85, 0, 0]);
  });

  return { root, explodableParts };
}

function buildVtolAirframe(factory: MaterialFactory): {
  root: THREE.Group;
  explodableParts: ExplodablePart[];
} {
  const root = new THREE.Group();
  const explodableParts: ExplodablePart[] = [];

  const compositeWhiteMat = factory.createAnodized(0xcbd5e1, 0.34, 0.18);
  const compositeSlateMat = factory.createAnodized(0x1f2937, 0.34, 0.65);
  const carbonTubeMat = factory.createCarbon(5.0, 1.0);
  const carbonTrimMat = factory.createCarbon(2.5, 2.5);
  const aluDarkMat = factory.createAnodized(0x28303d, 0.3, 0.85);
  const aluEmeraldMat = factory.createAnodized(0x10b981, 0.3, 0.72);
  const canopyGlassMat = factory.createOpticalGlass(0x38bdf8);
  const rubberMat = factory.createRubber(0x111318);

  const registerPart = (group: THREE.Group, offset: Vec3) => {
    tagSubtree(group, 'frame_chassis');
    root.add(group);
    explodableParts.push({
      group,
      basePos: group.position.clone(),
      explodeOffset: new THREE.Vector3(...offset),
    });
  };

  // 1. Lower Aerodynamic Composite Fuselage Tub (Z = -2.20..2.80)
  const fuselageGroup = new THREE.Group();
  // Main structural deck plate inside fuselage
  const deckGeo = createChamferedPlate(0.54, 1.78, 0.18, 0.04, false);
  const deck = new THREE.Mesh(deckGeo, carbonTrimMat);
  deck.position.set(0, -0.02, 0.1);
  fuselageGroup.add(deck);

  // Side composite fairings sculpted via rounded boxes & tapered cones
  const hullMid = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.56, 2.75), compositeSlateMat);
  hullMid.position.set(0, 0.22, -0.1);
  // Make outer fuselage slightly translucent on inspection so electronics peek through
  fuselageGroup.add(hullMid);

  // Aerodynamic tapered nose cone (+Z)
  const noseShape = new THREE.SphereGeometry(0.56, 24, 16);
  noseShape.scale(1.02, 0.54, 2.2);
  const noseCone = new THREE.Mesh(noseShape, compositeWhiteMat);
  noseCone.position.set(0, 0.24, 1.55);
  fuselageGroup.add(noseCone);

  // Emerald racing stripe along fuselage sides
  [-0.59, 0.59].forEach((sideX) => {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.06, 2.65), aluEmeraldMat);
    stripe.position.set(sideX, 0.26, -0.05);
    fuselageGroup.add(stripe);
  });

  // Rear fuselage taper cone leading to pusher motor mount (-Z)
  const tailConeGeo = new THREE.CylinderGeometry(0.28, 0.58, 1.05, 24);
  tailConeGeo.rotateX(Math.PI / 2);
  tailConeGeo.scale(1.0, 0.68, 1.0);
  const tailCone = new THREE.Mesh(tailConeGeo, compositeWhiteMat);
  tailCone.position.set(0, 0.3, -1.75);
  fuselageGroup.add(tailCone);

  // Pusher motor rear firewall flange
  const firewall = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.08, 24), aluDarkMat);
  firewall.rotation.x = Math.PI / 2;
  firewall.position.set(0, 0.32, -2.24);
  fuselageGroup.add(firewall);

  registerPart(fuselageGroup, [0, 0, 0]);

  // 2. Removable Upper Aerodynamic Canopy Shell (explodes upward)
  const canopyGroup = new THREE.Group();
  const canopyGeo = createChamferedPlate(0.52, 1.38, 0.22, 0.08, false);
  const canopyDeck = new THREE.Mesh(canopyGeo, compositeWhiteMat);
  canopyDeck.position.set(0, 0.78, -0.15);
  canopyGroup.add(canopyDeck);

  // Forward tinted cockpit visor fairing
  const visorGeo = new THREE.SphereGeometry(0.46, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52);
  visorGeo.scale(1.05, 0.45, 1.65);
  const visor = new THREE.Mesh(visorGeo, canopyGlassMat);
  visor.position.set(0, 0.72, 1.15);
  canopyGroup.add(visor);

  // Side accent trim rails
  [-0.5, 0.5].forEach((sideX) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 2.2), aluEmeraldMat);
    rail.position.set(sideX, 0.87, -0.15);
    canopyGroup.add(rail);
  });

  registerPart(canopyGroup, [0, 1.75, 0]);

  // 3. Left & Right Cambered Airfoil Main Wings (|X| = 0.52..5.40, Z = -0.58..0.82)
  const buildWingSide = (side: -1 | 1) => {
    const wingGroup = new THREE.Group();

    // Airfoil cross-section in (Z, Y) plane extruded along X
    const airfoil = new THREE.Shape();
    airfoil.moveTo(-0.58, 0); // Trailing edge
    airfoil.quadraticCurveTo(0.05, 0.22, 0.58, 0.14);
    airfoil.quadraticCurveTo(0.84, 0.08, 0.82, 0.0); // Leading edge
    airfoil.quadraticCurveTo(0.55, -0.05, -0.58, 0); // Bottom surface
    airfoil.closePath();

    const wingLen = 4.78;
    const wingGeo = new THREE.ExtrudeGeometry(airfoil, {
      depth: wingLen,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.01,
      bevelSegments: 2,
    });
    // Orient chord along +Z, thickness along +Y, span along +X
    if (side === 1) {
      wingGeo.rotateY(-Math.PI / 2);
      wingGeo.translate(0.52 + wingLen, 0.52, 0);
    } else {
      wingGeo.rotateY(-Math.PI / 2);
      wingGeo.translate(-0.52, 0.52, 0);
    }

    const wingMesh = new THREE.Mesh(wingGeo, compositeWhiteMat);
    wingGroup.add(wingMesh);

    // Subtle leading-edge carbon anti-erosion spar strip
    const leadingEdge = new THREE.Mesh(new THREE.BoxGeometry(wingLen, 0.055, 0.1), carbonTrimMat);
    leadingEdge.position.set(side * (0.52 + wingLen / 2), 0.54, 0.78);
    wingGroup.add(leadingEdge);

    // Aileron hinge cut line accent
    const aileron = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.032, 0.28), aluDarkMat);
    aileron.position.set(side * 3.85, 0.52, -0.44);
    wingGroup.add(aileron);

    // Emerald wingtip stripe
    const tipStripe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 1.15), aluEmeraldMat);
    tipStripe.position.set(side * 5.2, 0.56, 0.1);
    wingGroup.add(tipStripe);

    // Upturned aerodynamic winglet at |X| = 5.36
    const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.58, 0.78), compositeSlateMat);
    winglet.position.set(side * 5.36, 0.8, -0.05);
    winglet.rotation.z = side * -0.22;
    wingGroup.add(winglet);

    const wingletCap = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.06, 0.78), aluEmeraldMat);
    wingletCap.position.set(side * 5.42, 1.07, -0.05);
    wingletCap.rotation.z = side * -0.22;
    wingGroup.add(wingletCap);

    // Wing root spar pin connecting to fuselage
    const spar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.45, 12), carbonTrimMat);
    spar.rotation.z = Math.PI / 2;
    spar.position.set(side * 0.54, 0.58, 0.16);
    wingGroup.add(spar);

    registerPart(wingGroup, [side * 1.15, 0.35, 0]);
  };

  buildWingSide(-1);
  buildWingSide(1);

  // 4. Twin Carbon VTOL Booms (X = ±2.10, Y = 0.52, Z = -3.35..2.15)
  ([-1, 1] as const).forEach((side) => {
    const boomGroup = new THREE.Group();
    const boom = createStrutBetween(
      new THREE.Vector3(side * 2.1, 0.52, -3.35),
      new THREE.Vector3(side * 2.1, 0.52, 2.15),
      0.088,
      carbonTubeMat
    );
    boomGroup.add(boom);

    // Wing-boom junction CNC saddle clamp
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.95), aluDarkMat);
    saddle.position.set(side * 2.1, 0.52, 0.1);
    boomGroup.add(saddle);

    // Front & Rear Lift Motor Mount Flanges
    [2.05, -1.95].forEach((zMount) => {
      const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.11, 20), aluDarkMat);
      mount.position.set(side * 2.1, 0.61, zMount);
      boomGroup.add(mount);

      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.015, 8, 20), aluEmeraldMat);
      collar.position.set(side * 2.1, 0.52, zMount + (zMount > 0 ? -0.36 : 0.36));
      boomGroup.add(collar);
    });

    // Aerodynamic end cones
    const fwdCap = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.22, 14), aluDarkMat);
    fwdCap.rotation.x = Math.PI / 2;
    fwdCap.position.set(side * 2.1, 0.52, 2.26);
    boomGroup.add(fwdCap);

    registerPart(boomGroup, [side * 0.75, 0.15, 0]);
  });

  // 5. Twin Vertical Tail Fins + High Horizontal Stabilizer (Inverted U / H-Tail)
  const tailGroup = new THREE.Group();
  [-2.1, 2.1].forEach((xFin) => {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.18, 0.95), compositeSlateMat);
    fin.position.set(xFin, 1.04, -3.28);
    tailGroup.add(fin);

    const finTrim = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.1, 0.92), aluEmeraldMat);
    finTrim.position.set(xFin, 1.56, -3.28);
    tailGroup.add(finTrim);
  });

  // High horizontal stabilizer bridge connecting both vertical fins
  const hStab = new THREE.Mesh(new THREE.BoxGeometry(4.36, 0.075, 0.78), compositeWhiteMat);
  hStab.position.set(0, 1.56, -3.28);
  tailGroup.add(hStab);

  // Rear elevator control surface strip
  const elevator = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.04, 0.22), aluDarkMat);
  elevator.position.set(0, 1.56, -3.56);
  tailGroup.add(elevator);

  registerPart(tailGroup, [0, 0.65, -1.1]);

  // 6. Sleek Low-Drag VTOL Landing Skids (reaching Y = -2.25)
  [-1, 1].forEach((side) => {
    const gearGroup = new THREE.Group();

    [-0.95, 0.85].forEach((zOff) => {
      const topPt = new THREE.Vector3(side * 0.52, -0.04, zOff);
      const botPt = new THREE.Vector3(side * 1.18, -2.14, zOff);
      gearGroup.add(createStrutBetween(topPt, botPt, 0.048, carbonTubeMat));

      const topBracket = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.14), aluDarkMat);
      topBracket.position.set(side * 0.52, -0.07, zOff);
      gearGroup.add(topBracket);

      const tJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 12), aluDarkMat);
      tJoint.rotation.x = Math.PI / 2;
      tJoint.position.set(side * 1.18, -2.14, zOff);
      gearGroup.add(tJoint);
    });

    const skid = createStrutBetween(
      new THREE.Vector3(side * 1.18, -2.14, -1.48),
      new THREE.Vector3(side * 1.18, -2.14, 1.38),
      0.06,
      carbonTubeMat
    );
    gearGroup.add(skid);

    [-1.35, 0, 1.25].forEach((zPad) => {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.18, 14), rubberMat);
      pad.rotation.x = Math.PI / 2;
      pad.position.set(side * 1.18, -2.16, zPad);
      gearGroup.add(pad);
    });

    registerPart(gearGroup, [side * 0.52, -1.25, 0]);
  });

  return { root, explodableParts };
}

export function buildAirframe(
  factory: MaterialFactory,
  airframe: AirframeType = 'quad'
): {
  root: THREE.Group;
  explodableParts: ExplodablePart[];
} {
  if (airframe === 'hexa') return buildHexaAirframe(factory);
  if (airframe === 'vtol') return buildVtolAirframe(factory);
  return buildQuadAirframe(factory);
}
