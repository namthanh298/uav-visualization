import type { CSSProperties } from 'react';
import { Layers, Network } from 'lucide-react';
import type { AirframeType, ProtocolFilter } from '../types/uav';
import {
  PROTOCOL_FILTERS,
  PROTOCOL_META_MAP,
  getWireRoutesForAirframe,
} from '../data/protocols';

interface ControlDockProps {
  airframe: AirframeType;
  explosion: number;
  onExplosionChange: (value: number) => void;
  protocolFilter: ProtocolFilter;
  onProtocolFilterChange: (filter: ProtocolFilter) => void;
}

export function ControlDock({
  airframe,
  explosion,
  onExplosionChange,
  protocolFilter,
  onProtocolFilterChange,
}: ControlDockProps) {
  const pct = Math.round(explosion * 100);
  const activeMeta = PROTOCOL_META_MAP[protocolFilter];
  const routes = getWireRoutesForAirframe(airframe);
  const activeRouteCount =
    protocolFilter === 'ALL'
      ? routes.length
      : routes.filter((r) => r.protocol === protocolFilter).length;

  return (
    <div className="pointer-events-none fixed bottom-4 left-4 right-4 z-20 flex flex-col items-center gap-2">
      {/* Live Protocol Telemetry Banner (only when a specific bus filter is selected) */}
      {protocolFilter !== 'ALL' && (
        <div
          className="pointer-events-auto hud-panel max-w-3xl rounded-lg px-3.5 py-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs border"
          style={{ borderColor: `${activeMeta.color}55` }}
        >
          <span
            className="flex items-center gap-1.5 font-mono-tech font-semibold text-[11px] uppercase tracking-wider"
            style={{ color: activeMeta.color }}
          >
            <span
              className="h-2 w-2 rounded-full animate-pulse-dot"
              style={{ backgroundColor: activeMeta.color }}
            />
            {activeMeta.label}
          </span>
          <span className="text-slate-300 text-[11px]">{activeMeta.summary}</span>
          <span className="font-mono-tech text-[10px] text-slate-400 ml-auto">
            {activeRouteCount} tuyến · {activeMeta.typicalBandwidth}
          </span>
        </div>
      )}

      {/* Main Bottom Dock */}
      <div className="pointer-events-auto hud-panel rounded-xl p-2.5 flex flex-col lg:flex-row items-stretch lg:items-center gap-3 max-w-full shadow-2xl">
        {/* Exploded View Slider */}
        <div className="flex items-center gap-3 px-2 min-w-[260px] lg:border-r lg:border-slate-700/70 lg:pr-4">
          <div className="flex items-center gap-1.5 text-sky-300 shrink-0">
            <Layers className="h-3.5 w-3.5" />
            <span className="text-[11px] font-display font-semibold uppercase tracking-wider">
              Exploded
            </span>
          </div>

          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={pct}
            onChange={(e) => onExplosionChange(Number(e.target.value) / 100)}
            aria-label="Exploded View Slider"
            className="explode-slider flex-1 min-w-[110px]"
            style={{ '--slider-pct': `${pct}%` } as CSSProperties}
          />

          <span className="font-mono-tech text-xs font-semibold text-sky-200 w-10 text-right tabular-nums">
            {pct}%
          </span>

          <div className="hidden sm:flex items-center gap-1">
            {[0, 50, 100].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => onExplosionChange(v / 100)}
                className={`font-mono-tech text-[10px] px-1.5 py-0.5 rounded border transition-colors cursor-pointer ${
                  Math.abs(pct - v) <= 2
                    ? 'border-sky-400/60 bg-sky-400/20 text-sky-200'
                    : 'border-slate-700/80 text-slate-400 hover:text-slate-200 hover:border-slate-500'
                }`}
              >
                {v}%
              </button>
            ))}
          </div>
        </div>

        {/* Protocol Highlighter Filter Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto px-1">
          <div className="hidden xl:flex items-center gap-1 text-[10px] font-mono-tech uppercase tracking-widest text-slate-400 mr-1 shrink-0">
            <Network className="h-3 w-3 text-sky-400/80" />
            <span>Giao thức</span>
          </div>

          {PROTOCOL_FILTERS.map((pf) => {
            const isActive = protocolFilter === pf.id;
            return (
              <button
                key={pf.id}
                type="button"
                onClick={() => onProtocolFilterChange(pf.id)}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap border transition-all cursor-pointer ${
                  isActive
                    ? 'text-white shadow-lg'
                    : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:text-slate-100 hover:border-slate-600'
                }`}
                style={
                  isActive
                    ? {
                        borderColor: pf.color,
                        backgroundColor: `${pf.color}22`,
                        boxShadow: `0 0 16px ${pf.color}30`,
                      }
                    : undefined
                }
              >
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{
                    backgroundColor: pf.color,
                    boxShadow: isActive ? `0 0 8px ${pf.color}` : 'none',
                  }}
                />
                <span>{pf.id === 'ALL' ? 'ALL' : pf.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
