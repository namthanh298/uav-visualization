export type AirframeType = 'quad' | 'hexa' | 'vtol';

export type ComponentId =
  | 'frame_chassis'
  | 'propulsion_motors'
  | 'esc_units'
  | 'flight_controller'
  | 'companion_computer'
  | 'gps_compass'
  | 'lidar_3d'
  | 'lidar_1d_sonar'
  | 'radar_mmwave'
  | 'camera_rgb_event'
  | 'gimbal_thermal'
  | 'battery_power'
  | 'video_tx'
  | 'ballistic_parachute'
  | 'airspeed_pitot'
  | 'wing_servos'
  | 'cargo_bay'
  | 'cargo_winch'
  | 'load_cell_sensor'
  | 'cargo_crate';

export type ProtocolFilter =
  | 'ALL'
  | 'CAN_BUS'
  | 'LOW_SPEED'
  | 'HIGH_SPEED'
  | 'VIDEO_OUT';

export type Vec3 = [number, number, number];

export interface BoundingBoxSpec {
  min: Vec3;
  max: Vec3;
}

export interface AirframePlacement {
  basePosition: Vec3;
  boundingBox: BoundingBoxSpec;
  explodeOffset: Vec3;
  cameraFocusOffset: Vec3;
  cameraTargetOffset?: Vec3;
}

export interface HardwareComponentOverride {
  name?: string;
  englishName?: string;
  role?: string;
  physicalCues?: string[];
  physicalInterface?: string;
  dataProtocol?: string;
  busMetrics?: string;
  engineeringRationale?: string;
  protocols?: Exclude<ProtocolFilter, 'ALL'>[];
}

export interface HardwareComponentSpec {
  id: ComponentId;
  code: string;
  name: string;
  englishName: string;
  category: string;
  categoryColor: string;
  role: string;
  physicalCues: string[];
  physicalInterface: string;
  dataProtocol: string;
  busMetrics: string;
  engineeringRationale: string;
  protocols: Exclude<ProtocolFilter, 'ALL'>[];
  visibleIn: AirframeType[];
  basePosition: Vec3;
  boundingBox: BoundingBoxSpec;
  explodeOffset: Vec3;
  cameraFocusOffset: Vec3;
  cameraTargetOffset?: Vec3;
  placements?: Partial<Record<AirframeType, AirframePlacement>>;
  overrides?: Partial<Record<AirframeType, HardwareComponentOverride>>;
}

export interface AirframeMeta {
  id: AirframeType;
  code: string;
  name: string;
  subtitle: string;
  accentColor: string;
  flightMechanism: string;
  optimalRange: string;
  redundancy: string;
  redundancyLevel: 'basic' | 'high' | 'very-high';
  signatureSensors: string;
  overviewCamera: { position: Vec3; target: Vec3 };
}

export type WireStyle = 'twisted' | 'shielded' | 'ribbon' | 'coax' | 'internal';

export interface WireRouteSpec {
  id: string;
  label: string;
  from: ComponentId;
  to: ComponentId;
  fromAnchor: Vec3; // World position at explosion = 0
  toAnchor: Vec3;   // World position at explosion = 0
  fromExplode: Vec3; // Exact explode offset matching the source sub-assembly
  toExplode: Vec3;   // Exact explode offset matching the target sub-assembly
  waypoints?: Vec3[]; // Optional local offsets at explosion = 0
  waypointExplodeBlend?: number[]; // 0 = follow fromExplode, 1 = follow toExplode
  protocol: Exclude<ProtocolFilter, 'ALL'>;
  style: WireStyle;
  defaultColor: string;
  highlightColor: string;
  radius: number;
  ribbonWidth?: number;
  ribbonNormal?: Vec3;
  pulseSpeed?: number;
}

export interface ProtocolMeta {
  id: ProtocolFilter;
  label: string;
  shortLabel: string;
  color: string;
  glowColor: string;
  topology: string;
  summary: string;
  typicalBandwidth: string;
}

export interface CameraPreset {
  id: string;
  shortcut: string;
  label: string;
  position: Vec3;
  target: Vec3;
  suggestedExplosion?: number;
}
