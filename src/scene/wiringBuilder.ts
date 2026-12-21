import * as THREE from 'three';
import type { ProtocolFilter, WireRouteSpec } from '../types/uav';
import type { MaterialFactory } from './materials';
import { WIRE_ROUTES } from '../data/protocols';

interface LiveWire {
  spec: WireRouteSpec;
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  curve: THREE.CatmullRomCurve3;
  pulseMesh: THREE.Mesh;
  pulseMat: THREE.MeshBasicMaterial;
  phase: number;
}

/**
 * Generates a flat ribbon strip geometry along a 3D CatmullRomCurve3 (used for MIPI CSI-2 flex cable)
 */
function buildRibbonGeometry(
  curve: THREE.CatmullRomCurve3,
  width: number,
  segments = 24
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const up = new THREE.Vector3(0, 1, 0);
  const side = new THREE.Vector3();
  const pt = new THREE.Vector3();
  const tan = new THREE.Vector3();

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    curve.getPoint(t, pt);
    curve.getTangent(t, tan).normalize();

    side.crossVectors(tan, up);
    if (side.lengthSq() < 0.0001) {
      side.set(1, 0, 0);
    } else {
      side.normalize();
    }

    const hw = width * 0.5;
    // Left edge
    positions.push(pt.x - side.x * hw, pt.y - side.y * hw, pt.z - side.z * hw);
    uvs.push(t, 0);
    // Right edge
    positions.push(pt.x + side.x * hw, pt.y + side.y * hw, pt.z + side.z * hw);
    uvs.push(t, 1);

    if (i < segments) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2);
      indices.push(base + 1, base + 3, base + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildRouteCurve(spec: WireRouteSpec, t: number): THREE.CatmullRomCurve3 {
  const pts: THREE.Vector3[] = [];
  const f = spec.fromAnchor;
  const fe = spec.fromExplode;
  pts.push(new THREE.Vector3(f[0] + fe[0] * t, f[1] + fe[1] * t, f[2] + fe[2] * t));

  if (spec.waypoints) {
    spec.waypoints.forEach((wp, idx) => {
      const blend = spec.waypointExplodeBlend?.[idx] ?? 0.5;
      const ox = fe[0] * (1 - blend) + spec.toExplode[0] * blend;
      const oy = fe[1] * (1 - blend) + spec.toExplode[1] * blend;
      const oz = fe[2] * (1 - blend) + spec.toExplode[2] * blend;
      pts.push(new THREE.Vector3(wp[0] + ox * t, wp[1] + oy * t, wp[2] + oz * t));
    });
  }

  const to = spec.toAnchor;
  const te = spec.toExplode;
  pts.push(new THREE.Vector3(to[0] + te[0] * t, to[1] + te[1] * t, to[2] + te[2] * t));

  return new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
}

export class WiringSystem {
  public readonly group = new THREE.Group();
  private factory: MaterialFactory;
  private wires: LiveWire[] = [];
  private activeFilter: ProtocolFilter = 'ALL';
  private lastExplosion = -1;
  private pulseGeo: THREE.SphereGeometry;

  constructor(factory: MaterialFactory, routes: WireRouteSpec[] = WIRE_ROUTES) {
    this.factory = factory;
    this.pulseGeo = new THREE.SphereGeometry(0.036, 10, 10);
    this.buildWires(routes, 0);
  }

  private buildWires(routes: WireRouteSpec[], currentExplosion: number): void {
    this.lastExplosion = currentExplosion;

    routes.forEach((spec, idx) => {
      const curve = buildRouteCurve(spec, currentExplosion);
      const isRibbon = spec.style === 'ribbon';
      const geo = isRibbon
        ? buildRibbonGeometry(curve, spec.ribbonWidth ?? 0.18, 24)
        : new THREE.TubeGeometry(curve, 24, spec.radius, 6, false);

      const mat = new THREE.MeshStandardMaterial({
        color: isRibbon ? 0xffffff : new THREE.Color(spec.defaultColor),
        map:
          spec.style === 'twisted'
            ? this.factory.textures.twistedCanMap
            : isRibbon
              ? this.factory.textures.mipiRibbonMap
              : undefined,
        roughness: spec.style === 'shielded' ? 0.38 : 0.48,
        metalness: isRibbon ? 0.25 : 0.2,
        emissive: new THREE.Color(spec.highlightColor),
        emissiveIntensity: 0.16,
        transparent: true,
        opacity: 1,
        side: isRibbon ? THREE.DoubleSide : THREE.FrontSide,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      this.group.add(mesh);

      const pulseMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(spec.highlightColor),
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      });
      const pulseMesh = new THREE.Mesh(this.pulseGeo, pulseMat);
      this.group.add(pulseMesh);

      this.wires.push({
        spec,
        mesh,
        material: mat,
        curve,
        pulseMesh,
        pulseMat,
        phase: (idx * 0.27) % 1,
      });
    });

    this.applyFilterVisuals();
  }

  public rebuild(routes: WireRouteSpec[], currentExplosion: number): void {
    for (const w of this.wires) {
      w.mesh.geometry.dispose();
      w.material.dispose();
      w.pulseMat.dispose();
      this.group.remove(w.mesh);
      this.group.remove(w.pulseMesh);
    }
    this.wires = [];
    this.buildWires(routes, currentExplosion);
  }

  public updateForExplosion(explosion: number): void {
    if (Math.abs(explosion - this.lastExplosion) < 0.0015) return;
    this.lastExplosion = explosion;

    for (const w of this.wires) {
      const newCurve = buildRouteCurve(w.spec, explosion);
      const oldGeo = w.mesh.geometry;
      w.mesh.geometry =
        w.spec.style === 'ribbon'
          ? buildRibbonGeometry(newCurve, w.spec.ribbonWidth ?? 0.18, 24)
          : new THREE.TubeGeometry(newCurve, 24, w.spec.radius, 6, false);
      oldGeo.dispose();
      w.curve = newCurve;
    }
  }

  public setProtocolFilter(filter: ProtocolFilter): void {
    if (this.activeFilter === filter) return;
    this.activeFilter = filter;
    this.applyFilterVisuals();
  }

  private applyFilterVisuals(): void {
    const isAll = this.activeFilter === 'ALL';

    for (const w of this.wires) {
      const matches = isAll || w.spec.protocol === this.activeFilter;
      if (isAll) {
        w.material.opacity = 1.0;
        w.material.emissiveIntensity = 0.14;
        w.material.depthWrite = true;
        w.pulseMesh.visible = true;
        w.pulseMat.opacity = 0.6;
        w.pulseMesh.scale.setScalar(0.72);
      } else if (matches) {
        w.material.opacity = 1.0;
        w.material.emissiveIntensity = 1.65;
        w.material.depthWrite = true;
        w.pulseMesh.visible = true;
        w.pulseMat.opacity = 1.0;
        w.pulseMesh.scale.setScalar(1.38);
      } else {
        w.material.opacity = 0.08;
        w.material.emissiveIntensity = 0.0;
        w.material.depthWrite = false;
        w.pulseMesh.visible = false;
      }
    }
  }

  public updateAnimation(dt: number): void {
    const isAll = this.activeFilter === 'ALL';
    for (const w of this.wires) {
      const matches = isAll || w.spec.protocol === this.activeFilter;
      if (!matches) continue;
      const speedMult = isAll ? 0.55 : 1.25;
      w.phase = (w.phase + dt * (w.spec.pulseSpeed ?? 0.6) * speedMult) % 1;
      w.curve.getPoint(w.phase, w.pulseMesh.position);
    }
  }

  public dispose(): void {
    for (const w of this.wires) {
      w.mesh.geometry.dispose();
      w.material.dispose();
      w.pulseMat.dispose();
    }
    this.pulseGeo.dispose();
  }
}
