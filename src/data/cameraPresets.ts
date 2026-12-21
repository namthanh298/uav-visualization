import type { AirframeType, CameraPreset } from '../types/uav';

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'overview',
    shortcut: '1',
    label: 'Toàn cảnh',
    position: [7.8, 4.1, 7.8],
    target: [0, 0.25, 0],
    suggestedExplosion: 0,
  },
  {
    id: 'top',
    shortcut: '2',
    label: 'Trên nóc (LiDAR/GPS)',
    position: [2.8, 6.2, 2.2],
    target: [0, 1.35, -0.15],
  },
  {
    id: 'belly',
    shortcut: '3',
    label: 'Gầm bụng (Gimbal/Sonar)',
    position: [3.6, -1.7, 3.9],
    target: [0, -0.55, 0.1],
  },
  {
    id: 'internal',
    shortcut: '4',
    label: 'Bên trong (Electronics)',
    position: [4.2, 2.2, 4.4],
    target: [0, 0.95, 0.05],
    suggestedExplosion: 0.58,
  },
  {
    id: 'front',
    shortcut: '5',
    label: 'Mũi (Radar/Cam)',
    position: [2.1, 0.85, 4.9],
    target: [0, 0.28, 1.1],
  },
];

export const HEXA_CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'overview',
    shortcut: '1',
    label: 'Toàn cảnh',
    position: [10.6, 4.9, 10.6],
    target: [0, 0.45, 0],
    suggestedExplosion: 0,
  },
  {
    id: 'top',
    shortcut: '2',
    label: 'Trên nóc (LiDAR/Dù FTS)',
    position: [3.2, 8.6, -2.6],
    target: [0, 2.5, -0.25],
  },
  {
    id: 'belly',
    shortcut: '3',
    label: 'Gầm hàng (Winch/Cargo)',
    position: [5.4, -0.35, 5.2],
    target: [0, -0.45, -0.05],
  },
  {
    id: 'internal',
    shortcut: '4',
    label: 'Bên trong (6× DroneCAN)',
    position: [6.4, 2.8, 6.2],
    target: [0, 0.65, 0],
    suggestedExplosion: 0.65,
  },
  {
    id: 'front',
    shortcut: '5',
    label: 'Mũi (Radar/Gimbal)',
    position: [2.5, 1.5, 5.8],
    target: [0, 1.0, 1.1],
  },
];

export const VTOL_CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'overview',
    shortcut: '1',
    label: 'Toàn cảnh',
    position: [10.8, 4.9, 9.8],
    target: [0, 0.25, -0.15],
    suggestedExplosion: 0,
  },
  {
    id: 'top',
    shortcut: '2',
    label: 'Trên cánh (Boom/Servos)',
    position: [4.4, 8.2, 1.6],
    target: [0, 0.9, -0.35],
  },
  {
    id: 'belly',
    shortcut: '3',
    label: 'Gầm bụng (Cargo/Gimbal)',
    position: [4.8, -1.8, 4.6],
    target: [0, -0.45, 0.25],
  },
  {
    id: 'internal',
    shortcut: '4',
    label: 'Bên trong (Hybrid 4+1)',
    position: [6.8, 3.2, 6.2],
    target: [0, 0.85, -0.1],
    suggestedExplosion: 0.6,
  },
  {
    id: 'front',
    shortcut: '5',
    label: 'Cánh & Pitot (Airspeed)',
    position: [6.2, 1.6, 5.2],
    target: [2.2, 0.45, 0.8],
  },
];

export function getCameraPresetsForAirframe(
  airframe: AirframeType
): CameraPreset[] {
  if (airframe === 'hexa') return HEXA_CAMERA_PRESETS;
  if (airframe === 'vtol') return VTOL_CAMERA_PRESETS;
  return CAMERA_PRESETS;
}
