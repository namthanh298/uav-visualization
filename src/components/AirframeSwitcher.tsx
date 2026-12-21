import type { AirframeType } from '../types/uav';
import { AIRFRAMES } from '../data/airframes';

interface AirframeSwitcherProps {
  airframe: AirframeType;
  onSelectAirframe: (next: AirframeType) => void;
}

export function AirframeSwitcher({
  airframe,
  onSelectAirframe,
}: AirframeSwitcherProps) {
  return (
    <div
      role="tablist"
      aria-label="Airframe Model Switcher"
      className="pointer-events-auto hud-panel rounded-xl p-1 flex items-center gap-1 shadow-xl border border-slate-700/70"
    >
      {AIRFRAMES.map((item) => {
        const isActive = item.id === airframe;
        return (
          <button
            key={item.id}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onSelectAirframe(item.id)}
            className={`relative flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-mono-tech font-semibold tracking-wider uppercase transition-all cursor-pointer whitespace-nowrap border ${
              isActive
                ? 'text-white shadow-lg'
                : 'border-transparent text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
            }`}
            style={
              isActive
                ? {
                    borderColor: `${item.accentColor}aa`,
                    backgroundColor: `${item.accentColor}22`,
                    boxShadow: `0 0 18px ${item.accentColor}30`,
                  }
                : undefined
            }
          >
            <span
              className={`h-1.5 w-1.5 rounded-full transition-transform ${
                isActive ? 'scale-125' : 'opacity-60'
              }`}
              style={{
                backgroundColor: item.accentColor,
                boxShadow: isActive ? `0 0 8px ${item.accentColor}` : 'none',
              }}
            />
            <span>{item.code}</span>
          </button>
        );
      })}
    </div>
  );
}
