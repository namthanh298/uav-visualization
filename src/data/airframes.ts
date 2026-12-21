import type { AirframeMeta, AirframeType } from '../types/uav';

export const AIRFRAMES: AirframeMeta[] = [
  {
    id: 'quad',
    code: 'QUAD-X',
    name: 'Quadcopter',
    subtitle: 'QUAD-X INDUSTRIAL',
    accentColor: '#38bdf8',
    flightMechanism: '4 Rotor chữ X (Multirotor)',
    optimalRange: '5 – 12 km · 35–45 phút',
    redundancy: 'Cơ bản (Mất 1 motor → Mất ổn định)',
    redundancyLevel: 'basic',
    signatureSensors: 'LiDAR 3D · Radar 77GHz · Gimbal EO/IR',
    overviewCamera: {
      position: [7.8, 4.1, 7.8],
      target: [0, 0.25, 0],
    },
  },
  {
    id: 'hexa',
    code: 'HEXA-6',
    name: 'Hexacopter',
    subtitle: 'HEXA-6 HEAVY-LIFT',
    accentColor: '#f59e0b',
    flightMechanism: '6 Rotor đồng phẳng 60° (Tải nặng)',
    optimalRange: '8 – 18 km · Tải 6–8 kg',
    redundancy: 'Cao N+1 (Hỏng 1 motor vẫn hạ cánh + Dù)',
    redundancyLevel: 'high',
    signatureSensors: 'Winch · Load Cell · Dual BMS · Dù FTS',
    overviewCamera: {
      position: [10.6, 4.9, 10.6],
      target: [0, 0.45, 0],
    },
  },
  {
    id: 'vtol',
    code: 'VTOL',
    name: 'VTOL QuadPlane',
    subtitle: 'VTOL QUADPLANE',
    accentColor: '#10b981',
    flightMechanism: 'Cất/hạ thẳng đứng + Bay cánh bằng (4+1)',
    optimalRange: '60 – 120 km · 90–150 phút',
    redundancy: 'Rất cao (Lượn cánh bằng + 4+1 Hybrid)',
    redundancyLevel: 'very-high',
    signatureSensors: 'Ống Pitot Airspeed · 4× Wing Servos · EO/IR',
    overviewCamera: {
      position: [10.8, 4.9, 9.8],
      target: [0, 0.25, -0.15],
    },
  },
];

export const AIRFRAME_MAP: Record<AirframeType, AirframeMeta> =
  Object.fromEntries(AIRFRAMES.map((a) => [a.id, a])) as Record<
    AirframeType,
    AirframeMeta
  >;
