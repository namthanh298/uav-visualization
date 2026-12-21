import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface StudioEnvironment {
  envMap: THREE.Texture;
  floorGroup: THREE.Group;
  dispose: () => void;
}

/**
 * Configures Studio Three-Point Lighting + PMREM Environment + Dark-mode CAD floor at Y = -2.25
 */
export function setupStudioLighting(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer
): StudioEnvironment {
  // Deep industrial dark CAD background & subtle atmospheric depth fog
  scene.background = new THREE.Color(0x080c14);
  scene.fog = new THREE.FogExp2(0x080c14, 0.028);

  // PMREM procedural studio reflections for anodized metals, optical glass & Germanium lens
  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envTarget = pmrem.fromScene(roomEnv, 0.04);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.65;
  roomEnv.dispose();
  pmrem.dispose();

  // Subtle ambient bounce
  const hemi = new THREE.HemisphereLight(0x64748b, 0x090d16, 0.58);
  scene.add(hemi);

  // 1. KEY LIGHT (warm-white main directional with crisp soft shadows)
  const keyLight = new THREE.DirectionalLight(0xfff8f0, 2.55);
  keyLight.position.set(7.5, 9.5, 6.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 28;
  keyLight.shadow.camera.left = -8.5;
  keyLight.shadow.camera.right = 8.5;
  keyLight.shadow.camera.top = 8.5;
  keyLight.shadow.camera.bottom = -8.5;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  // 2. FILL LIGHT (cool industrial blue)
  const fillLight = new THREE.DirectionalLight(0x8bb8ff, 1.15);
  fillLight.position.set(-7.5, 4.2, 4.5);
  scene.add(fillLight);

  // 3. RIM LIGHT (crisp cyan-white edge separator from rear)
  const rimLight = new THREE.DirectionalLight(0xb8ecff, 1.85);
  rimLight.position.set(0.5, 6.2, -8.5);
  scene.add(rimLight);

  // Under-belly subtle bounce so Gimbal & Germanium lens glint cleanly
  const bellyFill = new THREE.PointLight(0x38bdf8, 1.2, 10, 1.5);
  bellyFill.position.set(1.8, -1.9, 2.8);
  scene.add(bellyFill);

  // ================= Dark-mode CAD floor (Y = -2.25) =================
  const floorGroup = new THREE.Group();
  const floorY = -2.25;

  // Shadow-receiving matte studio disc
  const discGeo = new THREE.CircleGeometry(18, 72);
  const discMat = new THREE.MeshStandardMaterial({
    color: 0x0a101b,
    roughness: 0.92,
    metalness: 0.12,
  });
  const disc = new THREE.Mesh(discGeo, discMat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = floorY - 0.004;
  disc.receiveShadow = true;
  floorGroup.add(disc);

  // Dual-scale CAD grid
  const majorGrid = new THREE.GridHelper(24, 24, 0x1e3a5f, 0x132033);
  majorGrid.position.y = floorY;
  (majorGrid.material as THREE.Material).transparent = true;
  (majorGrid.material as THREE.Material).opacity = 0.52;
  floorGroup.add(majorGrid);

  // Radial CAD measurement rings around drone footprint
  const ringRadii = [1.8, 3.46, 5.2, 7.2];
  const ringGeos: THREE.BufferGeometry[] = [];
  const ringMats: THREE.Material[] = [];

  ringRadii.forEach((radius, i) => {
    const rGeo = new THREE.RingGeometry(radius - 0.012, radius + 0.012, 96);
    const rMat = new THREE.MeshBasicMaterial({
      color: i === 1 ? 0x38bdf8 : 0x1e3a5f,
      transparent: true,
      opacity: i === 1 ? 0.36 : 0.25,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(rGeo, rMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = floorY + 0.002;
    floorGroup.add(ring);
    ringGeos.push(rGeo);
    ringMats.push(rMat);
  });

  // Forward heading arrow reticle on CAD floor (+Z)
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(0, 0.38);
  arrowShape.lineTo(0.22, -0.16);
  arrowShape.lineTo(0, -0.05);
  arrowShape.lineTo(-0.22, -0.16);
  arrowShape.closePath();
  const arrowGeo = new THREE.ShapeGeometry(arrowShape);
  const arrowMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
  });
  const fwdArrow = new THREE.Mesh(arrowGeo, arrowMat);
  fwdArrow.rotation.x = Math.PI / 2; // shape +Y points to world +Z
  fwdArrow.position.set(0, floorY + 0.005, 4.15);
  floorGroup.add(fwdArrow);

  scene.add(floorGroup);

  return {
    envMap: envTarget.texture,
    floorGroup,
    dispose: () => {
      envTarget.dispose();
      discGeo.dispose();
      discMat.dispose();
      ringGeos.forEach((g) => g.dispose());
      ringMats.forEach((m) => m.dispose());
      arrowGeo.dispose();
      arrowMat.dispose();
      majorGrid.geometry.dispose();
      if (Array.isArray(majorGrid.material)) {
        majorGrid.material.forEach((m) => m.dispose());
      } else {
        majorGrid.material.dispose();
      }
    },
  };
}
