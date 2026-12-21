import { Camera } from 'lucide-react';
import { getCameraPresetsForAirframe } from '../data/cameraPresets';
import type { AirframeType, CameraPreset } from '../types/uav';
import { AirframeSummaryCard } from './AirframeSummaryCard';

interface CameraPresetBarProps {
  airframe: AirframeType;
  activePresetId: string | null;
  onSelectPreset: (preset: CameraPreset) => void;
}

export function CameraPresetBar({
  airframe,
  activePresetId,
  onSelectPreset,
}: CameraPresetBarProps) {
  const presets = getCameraPresetsForAirframe(airframe);

  return (
    <nav
      aria-label="Camera Presets"
      className="fixed left-4 top-24 z-20 flex flex-col gap-3 max-h-[calc(100vh-12rem)] overflow-y-auto hud-scroll pr-1"
    >
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-1.5 px-1 text-[10px] font-mono-tech uppercase tracking-[0.18em] text-slate-400/90">
          <Camera className="h-3 w-3 text-sky-400/80" />
          <span>Góc nhìn nhanh</span>
        </div>
        <div className="hud-panel rounded-lg p-1.5 flex flex-col gap-1">
          {presets.map((preset) => {
            const isActive = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset)}
                className={`group flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs transition-all cursor-pointer ${
                  isActive
                    ? 'bg-sky-500/20 text-sky-100 border border-sky-400/45 shadow-[0_0_12px_rgba(56,189,248,0.18)]'
                    : 'text-slate-300 border border-transparent hover:bg-slate-800/70 hover:text-white'
                }`}
              >
                <span
                  className={`font-mono-tech text-[10px] font-semibold px-1.5 py-0.5 rounded border ${
                    isActive
                      ? 'border-sky-400/60 bg-sky-400/20 text-sky-200'
                      : 'border-slate-700 bg-slate-900/80 text-slate-400 group-hover:text-sky-300'
                  }`}
                >
                  {preset.shortcut}
                </span>
                <span className="whitespace-nowrap">{preset.label}</span>
              </button>
            );
          })}
        </div>
        <div className="hidden lg:block px-1 pt-0.5 text-[10px] font-mono-tech text-slate-500">
          Click bộ phận để soi · Kéo để xoay
        </div>
      </div>

      <AirframeSummaryCard airframe={airframe} />
    </nav>
  );
}
