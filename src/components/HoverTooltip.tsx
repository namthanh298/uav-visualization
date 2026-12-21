import type { AirframeType, ComponentId } from '../types/uav';
import { getResolvedComponentSpec } from '../data/components';
import { PROTOCOL_META_MAP } from '../data/protocols';

interface HoverTooltipProps {
  airframe: AirframeType;
  hoveredId: ComponentId | null;
  x: number;
  y: number;
}

export function HoverTooltip({ airframe, hoveredId, x, y }: HoverTooltipProps) {
  if (!hoveredId) return null;
  const spec = getResolvedComponentSpec(hoveredId, airframe);
  const primaryProto = spec.protocols[0]
    ? PROTOCOL_META_MAP[spec.protocols[0]]
    : null;

  return (
    <div
      className="pointer-events-none fixed z-50 transition-opacity duration-75"
      style={{
        left: Math.min(x + 16, window.innerWidth - 260),
        top: Math.max(y - 14, 12),
      }}
    >
      <div className="hud-panel rounded-lg px-3 py-2 shadow-2xl border-sky-400/35">
        <div className="flex items-center gap-2">
          <span
            className="h-2 w-2 rounded-full shrink-0"
            style={{ backgroundColor: spec.categoryColor }}
          />
          <span className="font-display text-xs font-semibold text-white">
            {spec.name}
          </span>
        </div>
        <div className="mt-1 flex items-center gap-2 text-[10px] font-mono-tech">
          <span className="text-slate-400 uppercase">{spec.category}</span>
          {primaryProto && (
            <>
              <span className="text-slate-600">·</span>
              <span style={{ color: primaryProto.color }}>
                {primaryProto.shortLabel}
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
