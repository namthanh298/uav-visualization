import { Compass, Gauge, Radar, ShieldCheck } from 'lucide-react';
import type { AirframeType } from '../types/uav';
import { AIRFRAME_MAP } from '../data/airframes';

interface AirframeSummaryCardProps {
  airframe: AirframeType;
}

export function AirframeSummaryCard({ airframe }: AirframeSummaryCardProps) {
  const meta = AIRFRAME_MAP[airframe];
  const redundancyColor =
    meta.redundancyLevel === 'very-high'
      ? '#10b981'
      : meta.redundancyLevel === 'high'
        ? '#f59e0b'
        : '#94a3b8';

  return (
    <section
      aria-label="Airframe Specs Summary"
      className="hud-panel hud-corner-brackets rounded-lg p-3 w-[235px] sm:w-[255px] space-y-2.5 text-[11px] transition-all"
      style={{ borderColor: `${meta.accentColor}38` }}
    >
      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-700/60">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className="h-2 w-2 rounded-full shrink-0 animate-pulse-dot"
            style={{ backgroundColor: meta.accentColor }}
          />
          <span className="font-display text-xs font-bold tracking-wide text-slate-100 truncate">
            {meta.name}
          </span>
        </div>
        <span
          className="font-mono-tech text-[9px] font-semibold uppercase tracking-widest px-1.5 py-0.5 rounded border shrink-0"
          style={{
            color: meta.accentColor,
            borderColor: `${meta.accentColor}55`,
            backgroundColor: `${meta.accentColor}15`,
          }}
        >
          {meta.code}
        </span>
      </div>

      <div className="space-y-2">
        <div className="flex items-start gap-2">
          <Compass className="h-3.5 w-3.5 mt-0.5 shrink-0 text-sky-400" />
          <div className="min-w-0">
            <div className="text-[9px] font-mono-tech uppercase tracking-wider text-slate-500">
              Cơ chế bay
            </div>
            <div className="text-slate-200 leading-snug">{meta.flightMechanism}</div>
          </div>
        </div>

        <div className="flex items-start gap-2">
          <Gauge className="h-3.5 w-3.5 mt-0.5 shrink-0 text-emerald-400" />
          <div className="min-w-0">
            <div className="text-[9px] font-mono-tech uppercase tracking-wider text-slate-500">
              Tầm bay tối ưu
            </div>
            <div className="text-slate-200 font-mono-tech text-[10.5px] leading-snug">
              {meta.optimalRange}
            </div>
          </div>
        </div>

        <div className="flex items-start gap-2">
          <ShieldCheck
            className="h-3.5 w-3.5 mt-0.5 shrink-0"
            style={{ color: redundancyColor }}
          />
          <div className="min-w-0">
            <div className="text-[9px] font-mono-tech uppercase tracking-wider text-slate-500">
              Mức độ dự phòng
            </div>
            <div className="leading-snug" style={{ color: redundancyColor }}>
              {meta.redundancy}
            </div>
          </div>
        </div>

        <div className="flex items-start gap-2">
          <Radar className="h-3.5 w-3.5 mt-0.5 shrink-0 text-purple-400" />
          <div className="min-w-0">
            <div className="text-[9px] font-mono-tech uppercase tracking-wider text-slate-500">
              Cảm biến đặc trưng
            </div>
            <div className="text-slate-300 leading-snug">{meta.signatureSensors}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
