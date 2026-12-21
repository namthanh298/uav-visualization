import {
  Box,
  Cable,
  Cpu,
  Eye,
  Lightbulb,
  X,
  Crosshair,
} from 'lucide-react';
import type { AirframeType, ComponentId, ProtocolFilter } from '../types/uav';
import { getResolvedComponentSpec } from '../data/components';
import { PROTOCOL_META_MAP } from '../data/protocols';

interface InspectorPanelProps {
  airframe: AirframeType;
  selectedId: ComponentId | null;
  activeProtocolFilter: ProtocolFilter;
  onClose: () => void;
  onFocusAgain: (id: ComponentId) => void;
  onFilterProtocol: (filter: ProtocolFilter) => void;
}

export function InspectorPanel({
  airframe,
  selectedId,
  activeProtocolFilter,
  onClose,
  onFocusAgain,
  onFilterProtocol,
}: InspectorPanelProps) {
  if (!selectedId) return null;
  const spec = getResolvedComponentSpec(selectedId, airframe);

  return (
    <aside
      aria-label="Hardware Inspector Panel"
      className="fixed top-20 right-4 bottom-28 z-30 w-[340px] sm:w-[365px] max-w-[calc(100vw-2rem)] flex flex-col hud-panel hud-corner-brackets rounded-xl overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 px-4 py-3.5 border-b border-slate-700/60 bg-slate-950/40">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span
              className="inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-[10px] font-mono-tech font-semibold uppercase tracking-wider border"
              style={{
                color: spec.categoryColor,
                borderColor: `${spec.categoryColor}55`,
                backgroundColor: `${spec.categoryColor}18`,
              }}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: spec.categoryColor }}
              />
              {spec.category}
            </span>
            <span className="font-mono-tech text-[10px] text-slate-500">
              {spec.code}
            </span>
          </div>
          <h2 className="font-display text-base font-bold text-white leading-snug">
            {spec.name}
          </h2>
          <p className="text-[11px] font-mono-tech text-slate-400 mt-0.5">
            {spec.englishName}
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onFocusAgain(spec.id)}
            title="Zoom lại vào bộ phận này"
            className="rounded-md p-1.5 text-slate-400 hover:text-sky-300 hover:bg-sky-500/15 transition-colors cursor-pointer"
          >
            <Crosshair className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Đóng bảng (Esc)"
            className="rounded-md p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Engineering Details */}
      <div className="hud-scroll flex-1 overflow-y-auto px-4 py-3.5 space-y-4 text-xs leading-relaxed">
        {/* Role */}
        <section>
          <h3 className="flex items-center gap-1.5 text-[10px] font-mono-tech uppercase tracking-[0.16em] text-sky-400 mb-1.5">
            <Cpu className="h-3.5 w-3.5" />
            Vai trò kỹ thuật trên Drone
          </h3>
          <p className="text-slate-200">{spec.role}</p>
        </section>

        {/* Physical Cues */}
        <section>
          <h3 className="flex items-center gap-1.5 text-[10px] font-mono-tech uppercase tracking-[0.16em] text-sky-400 mb-1.5">
            <Eye className="h-3.5 w-3.5" />
            Dấu hiệu nhận diện hình dáng vật lý
          </h3>
          <ul className="space-y-1.5">
            {spec.physicalCues.map((cue, idx) => (
              <li key={idx} className="flex items-start gap-2 text-slate-300">
                <span className="mt-1.5 h-1 w-1 rounded-full bg-sky-400/80 shrink-0" />
                <span>{cue}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Communication Interface & Protocol */}
        <section>
          <h3 className="flex items-center gap-1.5 text-[10px] font-mono-tech uppercase tracking-[0.16em] text-sky-400 mb-2">
            <Cable className="h-3.5 w-3.5" />
            Chuẩn giao tiếp &amp; Giao thức dữ liệu
          </h3>

          <div className="rounded-lg border border-slate-700/70 bg-slate-900/65 p-3 space-y-2.5 font-mono-tech">
            <div>
              <div className="text-[9px] uppercase tracking-widest text-slate-500">
                Physical Interface
              </div>
              <div className="text-[11px] text-sky-200 mt-0.5">
                {spec.physicalInterface}
              </div>
            </div>
            <div className="h-px bg-slate-800" />
            <div>
              <div className="text-[9px] uppercase tracking-widest text-slate-500">
                Data Protocol
              </div>
              <div className="text-[11px] text-slate-100 mt-0.5">
                {spec.dataProtocol}
              </div>
            </div>
            <div className="h-px bg-slate-800" />
            <div>
              <div className="text-[9px] uppercase tracking-widest text-slate-500">
                Telemetry / Bus Metrics
              </div>
              <div className="text-[11px] text-emerald-300 mt-0.5">
                {spec.busMetrics}
              </div>
            </div>
          </div>

          {spec.protocols.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {spec.protocols.map((pId) => {
                const pm = PROTOCOL_META_MAP[pId];
                const active = activeProtocolFilter === pId;
                return (
                  <button
                    key={pId}
                    type="button"
                    onClick={() => onFilterProtocol(active ? 'ALL' : pId)}
                    className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[10px] font-mono-tech border transition-all cursor-pointer"
                    style={{
                      borderColor: active ? pm.color : `${pm.color}44`,
                      color: active ? '#fff' : pm.color,
                      backgroundColor: active ? `${pm.color}30` : `${pm.color}12`,
                    }}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: pm.color }}
                    />
                    {active ? `Đang lọc: ${pm.shortLabel}` : `Soi bus: ${pm.shortLabel}`}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Engineering Rationale */}
        <section className="rounded-lg border border-amber-400/25 bg-amber-500/5 p-3">
          <h3 className="flex items-center gap-1.5 text-[10px] font-mono-tech uppercase tracking-[0.16em] text-amber-300 mb-1.5">
            <Lightbulb className="h-3.5 w-3.5" />
            Lý do kỹ sư chọn chuẩn này
          </h3>
          <p className="text-slate-200 text-[11.5px] leading-relaxed">
            {spec.engineeringRationale}
          </p>
        </section>

        {/* CAD 3D Coordinate Metadata */}
        <section className="rounded-lg border border-slate-800 bg-slate-950/60 p-2.5 font-mono-tech text-[10px] text-slate-400">
          <div className="flex items-center gap-1.5 text-slate-300 mb-1 uppercase tracking-wider text-[9px]">
            <Box className="h-3 w-3 text-sky-400/80" />
            CAD Coordinates (1u = 100mm)
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1">
            <span>
              POS: [{spec.basePosition.map((v) => v.toFixed(2)).join(', ')}]
            </span>
            <span>
              EXP: [{spec.explodeOffset.map((v) => v.toFixed(2)).join(', ')}]
            </span>
            <span className="col-span-2 text-slate-500">
              BBOX: ({spec.boundingBox.min.map((v) => v.toFixed(2)).join(',')}) → (
              {spec.boundingBox.max.map((v) => v.toFixed(2)).join(',')})
            </span>
          </div>
        </section>
      </div>
    </aside>
  );
}
