import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type {
  AirframeType,
  CameraPreset,
  ComponentId,
  ProtocolFilter,
} from '../types/uav';
import { getResolvedComponentSpec } from '../data/components';
import { AIRFRAME_MAP } from '../data/airframes';
import { getWireRoutesForAirframe } from '../data/protocols';
import { createMaterialFactory, type MaterialFactory } from './materials';
import { setupStudioLighting, type StudioEnvironment } from './lighting';
import { buildAirframe, type ExplodablePart } from './builders/airframeBuilder';
import { buildPropulsion, type SpinningPropeller } from './builders/propulsionBuilder';
import { buildAvionics } from './builders/avionicsBuilder';
import { buildSensors } from './builders/sensorsBuilder';
import { buildPayloadAndPower } from './builders/payloadPowerBuilder';
import { WiringSystem } from './wiringBuilder';

export interface HoverEventPayload {
  id: ComponentId | null;
  x: number;
  y: number;
}

export interface EngineCallbacks {
  onHover: (payload: HoverEventPayload) => void;
  onSelect: (id: ComponentId | null) => void;
}

interface MaterialBackup {
  emissiveHex: number;
  emissiveIntensity: number;
  opacity: number;
  transparent: boolean;
}

interface CameraTween {
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  startTarget: THREE.Vector3;
  endTarget: THREE.Vector3;
  elapsed: number;
  duration: number;
}

export class UavSceneEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private controls: OrbitControls;
  private factory: MaterialFactory;
  private studio: StudioEnvironment;
  private wiring: WiringSystem;
  private resizeObserver: ResizeObserver;

  private droneRoot = new THREE.Group();
  private airframe: AirframeType = 'quad';
  private explodableParts: ExplodablePart[] = [];
  private interactableMeshes: THREE.Mesh[] = [];
  private componentMaterials = new Map<ComponentId, Set<THREE.MeshStandardMaterial>>();
  private materialBackups = new Map<THREE.MeshStandardMaterial, MaterialBackup>();

  // Animated sub-assemblies
  private propellers: SpinningPropeller[] = [];
  private lidarRotor!: THREE.Group;
  private coolingFan!: THREE.Group;
  private heartbeatLed!: THREE.MeshStandardMaterial;
  private gimbalPitchGroup!: THREE.Group;
  private gimbalYawGroup!: THREE.Group;
  private cargoCrateGroup: THREE.Group | null = null;
  private cargoVisible = true;

  // Interactive State
  private explosionTarget = 0;
  private explosionCurrent = 0;
  private protocolFilter: ProtocolFilter = 'ALL';
  private hoveredId: ComponentId | null = null;
  private selectedId: ComponentId | null = null;
  private rotorsSpinning = true;
  private cameraTween: CameraTween | null = null;
  private switchTransition = 1;

  // Pointer & Raycaster
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = { x: 0, y: 0 };
  private isPointerDown = false;
  private clock = new THREE.Clock();
  private rafId = 0;
  private disposed = false;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();

    const w = Math.max(container.clientWidth, 1);
    const h = Math.max(container.clientHeight, 1);
    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);
    this.camera.position.set(7.8, 4.1, 7.8);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.minDistance = 1.3;
    this.controls.maxDistance = 22.0;
    this.controls.maxPolarAngle = Math.PI * 0.88;
    this.controls.target.set(0, 0.1, 0);
    this.controls.autoRotateSpeed = 0.7;
    this.controls.addEventListener('start', () => {
      this.cameraTween = null;
    });

    this.factory = createMaterialFactory();
    this.studio = setupStudioLighting(this.scene, this.renderer);
    this.wiring = new WiringSystem(this.factory, getWireRoutesForAirframe(this.airframe));
    this.droneRoot.add(this.wiring.group);
    this.scene.add(this.droneRoot);

    this.buildCurrentAirframe();
    this.bindEvents();

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.animate();
  }

  private buildCurrentAirframe(): void {
    this.explodableParts = [];
    this.interactableMeshes = [];
    this.componentMaterials.clear();
    this.materialBackups.clear();

    const airframeAsm = buildAirframe(this.factory, this.airframe);
    const propulsion = buildPropulsion(this.factory, this.airframe);
    const avionics = buildAvionics(this.factory, this.airframe);
    const sensors = buildSensors(this.factory, this.airframe);
    const payloadPower = buildPayloadAndPower(this.factory, this.airframe);

    this.droneRoot.add(
      airframeAsm.root,
      propulsion.root,
      avionics.root,
      sensors.root,
      payloadPower.root
    );
    this.explodableParts.push(
      ...airframeAsm.explodableParts,
      ...propulsion.explodableParts,
      ...avionics.explodableParts,
      ...sensors.explodableParts,
      ...payloadPower.explodableParts
    );
    this.propellers = propulsion.propellers;
    this.lidarRotor = sensors.lidarRotor;
    this.coolingFan = avionics.coolingFan;
    this.heartbeatLed = avionics.heartbeatLed;
    this.gimbalPitchGroup = payloadPower.gimbalPitchGroup;
    this.gimbalYawGroup = payloadPower.gimbalYawGroup;
    this.cargoCrateGroup = payloadPower.cargoCrateGroup ?? null;

    // Lift Hexacopter so tall landing skids rest cleanly on the fixed world Y=-2.25 CAD floor
    this.droneRoot.position.y = this.airframe === 'hexa' ? 1.2 : 0;

    // Apply current exploded state immediately so switching mid-explosion stays aligned
    for (const part of this.explodableParts) {
      part.group.position
        .copy(part.basePos)
        .addScaledVector(part.explodeOffset, this.explosionCurrent);
    }

    this.wiring.rebuild(getWireRoutesForAirframe(this.airframe), this.explosionCurrent);
    this.indexInteractableComponents();
    this.applyCargoVisibility();
    this.wiring.setProtocolFilter(this.protocolFilter);
    this.refreshVisualStates();
  }

  public setAirframe(next: AirframeType): void {
    if (next === this.airframe) return;

    // Dispose old airframe meshes & materials (keeping shared textures & wiring group)
    const toRemove = this.droneRoot.children.filter((c) => c !== this.wiring.group);
    toRemove.forEach((child) => {
      child.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh && mesh.geometry) {
          mesh.geometry.dispose();
        }
      });
      this.droneRoot.remove(child);
    });
    this.factory.clearMaterials();

    this.hoveredId = null;
    this.airframe = next;
    this.buildCurrentAirframe();

    // Smooth scale-in transition + camera reset to overview
    this.switchTransition = 0;
    this.droneRoot.scale.setScalar(0.86);
    const meta = AIRFRAME_MAP[next];
    this.startCameraTween(
      new THREE.Vector3(...meta.overviewCamera.position),
      new THREE.Vector3(...meta.overviewCamera.target),
      0.85
    );
  }

  private indexInteractableComponents(): void {
    this.droneRoot.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const cid = mesh.userData.componentId as ComponentId | undefined;
      if (!cid) return;

      this.interactableMeshes.push(mesh);
      let matSet = this.componentMaterials.get(cid);
      if (!matSet) {
        matSet = new Set();
        this.componentMaterials.set(cid, matSet);
      }

      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        if (m instanceof THREE.MeshStandardMaterial && !this.materialBackups.has(m)) {
          matSet!.add(m);
          this.materialBackups.set(m, {
            emissiveHex: m.emissive.getHex(),
            emissiveIntensity: m.emissiveIntensity,
            opacity: m.opacity,
            transparent: m.transparent,
          });
        }
      });
    });
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('pointerleave', this.onPointerLeave);
  }

  private isObjectVisible(obj: THREE.Object3D): boolean {
    let curr: THREE.Object3D | null = obj;
    while (curr) {
      if (!curr.visible) return false;
      curr = curr.parent;
    }
    return true;
  }

  private applyCargoVisibility(): void {
    if (this.cargoCrateGroup) {
      this.cargoCrateGroup.visible = this.cargoVisible;
    }
  }

  public setCargoVisible(visible: boolean): void {
    this.cargoVisible = visible;
    this.applyCargoVisibility();
    if (!visible && this.hoveredId === 'cargo_crate') {
      this.hoveredId = null;
      this.callbacks.onHover({ id: null, x: 0, y: 0 });
    }
    this.refreshVisualStates();
  }

  private onPointerMove = (e: PointerEvent): void => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    if (this.isPointerDown) return;

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const visibleMeshes = this.interactableMeshes.filter((m) => this.isObjectVisible(m));
    const hits = this.raycaster.intersectObjects(visibleMeshes, false);
    const nextId = (hits[0]?.object.userData.componentId as ComponentId) ?? null;

    if (nextId !== this.hoveredId) {
      this.hoveredId = nextId;
      this.renderer.domElement.style.cursor = nextId ? 'pointer' : 'grab';
      this.refreshVisualStates();
    }

    this.callbacks.onHover({
      id: nextId,
      x: e.clientX,
      y: e.clientY,
    });
  };

  private onPointerDown = (e: PointerEvent): void => {
    this.isPointerDown = true;
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
    this.renderer.domElement.style.cursor = 'grabbing';
  };

  private onPointerUp = (e: PointerEvent): void => {
    this.isPointerDown = false;
    this.renderer.domElement.style.cursor = this.hoveredId ? 'pointer' : 'grab';

    const dist = Math.hypot(
      e.clientX - this.pointerDownPos.x,
      e.clientY - this.pointerDownPos.y
    );
    if (dist > 6) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const visibleMeshes = this.interactableMeshes.filter((m) => this.isObjectVisible(m));
    const hits = this.raycaster.intersectObjects(visibleMeshes, false);
    const hitId = (hits[0]?.object.userData.componentId as ComponentId) ?? null;

    if (hitId) {
      this.selectComponent(hitId);
      this.callbacks.onSelect(hitId);
    } else {
      this.selectComponent(null);
      this.callbacks.onSelect(null);
    }
  };

  private onPointerLeave = (): void => {
    this.isPointerDown = false;
    if (this.hoveredId !== null) {
      this.hoveredId = null;
      this.refreshVisualStates();
      this.callbacks.onHover({ id: null, x: 0, y: 0 });
    }
  };

  public setExplosion(value: number): void {
    this.explosionTarget = THREE.MathUtils.clamp(value, 0, 1);
  }

  public setProtocolFilter(filter: ProtocolFilter): void {
    this.protocolFilter = filter;
    this.wiring.setProtocolFilter(filter);
    this.refreshVisualStates();
  }

  public setRotorsSpinning(spinning: boolean): void {
    this.rotorsSpinning = spinning;
  }

  public setAutoRotate(enabled: boolean): void {
    this.controls.autoRotate = enabled;
  }

  public selectComponent(id: ComponentId | null, focus = true): void {
    this.selectedId = id;
    this.refreshVisualStates();
    if (id && focus) {
      this.focusComponent(id);
    }
  }

  public focusComponent(id: ComponentId): void {
    const spec = getResolvedComponentSpec(id, this.airframe);
    const t = this.explosionTarget;
    const center = new THREE.Vector3(
      spec.basePosition[0] + spec.explodeOffset[0] * t + this.droneRoot.position.x,
      spec.basePosition[1] + spec.explodeOffset[1] * t + this.droneRoot.position.y,
      spec.basePosition[2] + spec.explodeOffset[2] * t + this.droneRoot.position.z
    );
    const endPos = center
      .clone()
      .add(new THREE.Vector3(...spec.cameraFocusOffset));

    this.startCameraTween(endPos, center, 0.78);
  }

  public focusPreset(preset: CameraPreset): void {
    this.startCameraTween(
      new THREE.Vector3(...preset.position),
      new THREE.Vector3(...preset.target),
      0.82
    );
  }

  private startCameraTween(
    endPos: THREE.Vector3,
    endTarget: THREE.Vector3,
    duration = 0.75
  ): void {
    this.cameraTween = {
      startPos: this.camera.position.clone(),
      endPos,
      startTarget: this.controls.target.clone(),
      endTarget,
      elapsed: 0,
      duration,
    };
  }

  private refreshVisualStates(): void {
    const isAll = this.protocolFilter === 'ALL';

    this.componentMaterials.forEach((matSet, cid) => {
      const spec = getResolvedComponentSpec(cid, this.airframe);
      const isSelected = cid === this.selectedId;
      const isHovered = cid === this.hoveredId;
      const participates =
        isAll || spec.protocols.includes(this.protocolFilter as Exclude<ProtocolFilter, 'ALL'>);

      matSet.forEach((mat) => {
        const backup = this.materialBackups.get(mat);
        if (!backup) return;

        const isBrightBeacon = backup.emissiveIntensity >= 1.5;
        const isOpticalOrGem =
          mat instanceof THREE.MeshPhysicalMaterial &&
          (mat.transmission > 0.3 || mat.clearcoat > 0.7);

        if (isSelected) {
          if (isOpticalOrGem || isBrightBeacon) {
            mat.emissive.setHex(backup.emissiveHex);
            mat.emissiveIntensity = backup.emissiveIntensity;
          } else {
            mat.emissive.setHex(0x38bdf8);
            mat.emissiveIntensity = Math.max(backup.emissiveIntensity, 0.24);
          }
          mat.opacity = backup.opacity;
          mat.transparent = backup.transparent;
        } else if (isHovered) {
          if (isOpticalOrGem || isBrightBeacon) {
            mat.emissive.setHex(backup.emissiveHex);
            mat.emissiveIntensity = backup.emissiveIntensity;
          } else {
            mat.emissive.setHex(0x7dd3fc);
            mat.emissiveIntensity = Math.max(backup.emissiveIntensity, 0.22);
          }
          mat.opacity = backup.opacity;
          mat.transparent = backup.transparent;
        } else if (!isAll && !participates) {
          mat.emissive.setHex(backup.emissiveHex);
          mat.emissiveIntensity = isBrightBeacon ? 0.15 : 0;
          mat.transparent = true;
          mat.opacity = Math.min(backup.opacity, 0.24);
        } else {
          mat.emissive.setHex(backup.emissiveHex);
          mat.emissiveIntensity = backup.emissiveIntensity;
          mat.opacity = backup.opacity;
          mat.transparent = backup.transparent;
        }
      });
    });
  }

  private handleResize(): void {
    if (this.disposed) return;
    const w = Math.max(this.container.clientWidth, 1);
    const h = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private animate = (): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.animate);

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    // 0. Smooth airframe scale-in transition
    if (this.switchTransition < 1) {
      this.switchTransition = Math.min(1, this.switchTransition + dt / 0.42);
      const ease = 1 - Math.pow(1 - this.switchTransition, 3);
      const scale = THREE.MathUtils.lerp(0.86, 1.0, ease);
      this.droneRoot.scale.setScalar(scale);
    }

    // 1. Smooth Exploded View interpolation
    if (Math.abs(this.explosionTarget - this.explosionCurrent) > 0.0008) {
      this.explosionCurrent = THREE.MathUtils.lerp(
        this.explosionCurrent,
        this.explosionTarget,
        Math.min(1, dt * 8.5)
      );
      if (Math.abs(this.explosionTarget - this.explosionCurrent) < 0.001) {
        this.explosionCurrent = this.explosionTarget;
      }

      for (const part of this.explodableParts) {
        part.group.position
          .copy(part.basePos)
          .addScaledVector(part.explodeOffset, this.explosionCurrent);
      }
      this.wiring.updateForExplosion(this.explosionCurrent);
    }

    // 2. Mechanical & electronic micro-animations
    if (this.rotorsSpinning) {
      const omega = dt * 11.5;
      for (const prop of this.propellers) {
        if (prop.axis === 'z') {
          prop.group.rotation.z += omega * prop.spinDir;
        } else {
          prop.group.rotation.y += omega * prop.spinDir;
        }
      }
    }
    this.lidarRotor.rotation.y += dt * 7.2;
    this.coolingFan.rotation.y -= dt * 16.0;
    this.heartbeatLed.emissiveIntensity = 1.1 + Math.sin(elapsed * 5.0) * 1.1;

    this.gimbalYawGroup.rotation.y = Math.sin(elapsed * 0.65) * 0.14;
    this.gimbalPitchGroup.rotation.x = Math.sin(elapsed * 0.9) * 0.07;

    // 3. Protocol data packet pulse animation
    this.wiring.updateAnimation(dt);

    // 4. Camera smooth cubic ease-out tween
    if (this.cameraTween) {
      this.cameraTween.elapsed += dt;
      const p = Math.min(this.cameraTween.elapsed / this.cameraTween.duration, 1);
      const ease = 1 - Math.pow(1 - p, 3);
      this.camera.position.lerpVectors(this.cameraTween.startPos, this.cameraTween.endPos, ease);
      this.controls.target.lerpVectors(
        this.cameraTween.startTarget,
        this.cameraTween.endTarget,
        ease
      );
      if (p >= 1) this.cameraTween = null;
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('pointerleave', this.onPointerLeave);

    this.droneRoot.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh && mesh.geometry) {
        mesh.geometry.dispose();
      }
    });

    this.controls.dispose();
    this.wiring.dispose();
    this.studio.dispose();
    this.factory.dispose();
    this.renderer.dispose();
    if (dom.parentNode) {
      dom.parentNode.removeChild(dom);
    }
  }
}
