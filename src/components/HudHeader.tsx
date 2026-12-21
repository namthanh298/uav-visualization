import { useState, useRef, useEffect } from 'react';
import {
  ChevronDown,
  Cpu,
  Fan,
  Orbit,
  Package,
  RotateCcw,
} from 'lucide-react';
import type { AirframeType, ComponentId } from '../types/uav';
import { AIRFRAME_MAP } from '../data/airframes';
import {
  getComponentGroupsForAirframe,
  getComponentsForAirframe,
  getResolvedComponentSpec,
} from '../data/components';
import { AirframeSwitcher } from './AirframeSwitcher';

interface HudHeaderProps {
  airframe: AirframeType;
  selectedId: ComponentId | null;
  rotorsSpinning: boolean;
  autoRotate: boolean;
  cargoVisible: boolean;
  onSelectAirframe: (next: AirframeType) => void;
  onToggleCargo: () => void;
  onToggleRotors: () => void;
  onToggleAutoRotate: () => void;
  onResetView: () => void;
  onPickComponent: (id: ComponentId) => void;
}

export function HudHeader({
  airframe,
  selectedId,
  rotorsSpinning,
  autoRotate,
  cargoVisible,
  onSelectAirframe,
  onToggleCargo,
  onToggleRotors,
  onToggleAutoRotate,
  onResetView,
  onPickComponent,
}: HudHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const meta = AIRFRAME_MAP[airframe];
  const componentGroups = getComponentGroupsForAirframe(airframe);
  const moduleCount = getComponentsForAirframe(airframe).length;

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  return (
    <header className="pointer-events-none fixed top-0 left-0 right-0 z-30 flex flex-wrap items-start justify-between p-4 gap-3">
      {/* Top-Left Brand / Telemetry Title */}
      <div className="pointer-events-auto relative hud-panel hud-corner-brackets rounded-lg px-4 py-2.5 flex items-center gap-3.5">
        <div
          className="relative flex h-9 w-9 items-center justify-center rounded-md border"
          style={{
            borderColor: `${meta.accentColor}66`,
            backgroundColor: `${meta.accentColor}1a`,
          }}
        >
          <div
            className="h-4 w-4 rounded-sm border rotate-45"
            style={{ borderColor: `${meta.accentColor}bb` }}
          />
          <div
            className="absolute h-1.5 w-1.5 rounded-full animate-pulse-dot"
            style={{ backgroundColor: meta.accentColor }}
          />
        </div>
        <div>
          <h1 className="font-display text-sm sm:text-base font-bold tracking-wider text-slate-100 leading-tight">
            UAV HARDWARE &amp; PROTOCOL EXPLORER
          </h1>
          <div
            className="flex items-center gap-2 mt-0.5 text-[10px] font-mono-tech uppercase tracking-[0.16em]"
            style={{ color: `${meta.accentColor}d9` }}
          >
            <span
              className="inline-block h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: meta.accentColor }}
            />
            <span>{meta.subtitle}</span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-400">{moduleCount} MODULES</span>
          </div>
        </div>
      </div>

      {/* Top-Center Aerospace Airframe Model Switcher */}
      <div className="flex items-center justify-center order-3 xl:order-2 w-full xl:w-auto">
        <AirframeSwitcher airframe={airframe} onSelectAirframe={onSelectAirframe} />
      </div>

      {/* Top-Right Quick Controls */}
      <div className="pointer-events-auto flex items-center gap-2 flex-wrap justify-end order-2 xl:order-3">
        {/* Component Quick Directory */}
        <div ref={dropdownRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className={`hud-panel flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
              menuOpen
                ? 'border-sky-400/60 text-sky-200 bg-sky-500/15'
                : 'text-slate-200 hover:border-sky-400/40 hover:text-sky-200'
            }`}
          >
            <Cpu className="h-3.5 w-3.5 text-sky-400" />
            <span className="hidden sm:inline">Danh mục linh kiện</span>
            <ChevronDown
              className={`h-3.5 w-3.5 text-slate-400 transition-transform ${
                menuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {menuOpen && (
            <div className="hud-panel hud-scroll absolute right-0 mt-2 w-72 max-h-[70vh] overflow-y-auto rounded-lg p-2 space-y-2.5 z-50">
              {componentGroups.map((grp) => (
                <div key={grp.title}>
                  <div className="px-2 pb-1 text-[10px] font-mono-tech uppercase tracking-widest text-slate-400">
                    {grp.title}
                  </div>
                  <div className="space-y-0.5">
                    {grp.ids.map((id) => {
                      const spec = getResolvedComponentSpec(id, airframe);
                      const active = selectedId === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            onPickComponent(id);
                            setMenuOpen(false);
                          }}
                          className={`w-full flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                            active
                              ? 'bg-sky-500/20 text-sky-100 border border-sky-400/40'
                              : 'text-slate-300 hover:bg-slate-800/70 hover:text-white border border-transparent'
                          }`}
                        >
                          <span className="flex items-center gap-2 truncate">
                            <span
                              className="h-2 w-2 rounded-full shrink-0"
                              style={{ backgroundColor: spec.categoryColor }}
                            />
                            <span className="truncate">{spec.name}</span>
                          </span>
                          <span className="font-mono-tech text-[10px] text-slate-500 shrink-0">
                            {spec.code}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Hexacopter Cargo Crate Toggle (only shown on HEXA-6) */}
        {airframe === 'hexa' && (
          <button
            type="button"
            onClick={onToggleCargo}
            title="Ẩn/Hiện kiện hàng công nghiệp dưới tời"
            className={`hud-panel flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
              cargoVisible
                ? 'text-amber-300 border-amber-400/45'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Package className="h-3.5 w-3.5" />
            <span className="hidden md:inline font-mono-tech text-[11px]">
              {cargoVisible ? 'CARGO ON' : 'CARGO OFF'}
            </span>
          </button>
        )}

        {/* Rotor Spin Toggle */}
        <button
          type="button"
          onClick={onToggleRotors}
          title="Bật/Tắt quay cánh quạt (Space)"
          className={`hud-panel flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
            rotorsSpinning
              ? 'text-emerald-300 border-emerald-400/35'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Fan
            className={`h-3.5 w-3.5 ${rotorsSpinning ? 'animate-spin' : ''}`}
            style={{ animationDuration: '2.4s' }}
          />
          <span className="hidden md:inline font-mono-tech text-[11px]">
            {rotorsSpinning ? 'ROTORS ON' : 'ROTORS OFF'}
          </span>
        </button>

        {/* Auto-Rotate Toggle */}
        <button
          type="button"
          onClick={onToggleAutoRotate}
          title="Tự động xoay vòng quanh Drone"
          className={`hud-panel flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
            autoRotate
              ? 'text-sky-300 border-sky-400/50'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Orbit className="h-3.5 w-3.5" />
          <span className="hidden md:inline font-mono-tech text-[11px]">ORBIT</span>
        </button>

        {/* Reset View */}
        <button
          type="button"
          onClick={onResetView}
          title="Đặt lại góc nhìn & lắp ráp (R)"
          className="hud-panel flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-300 hover:text-white hover:border-sky-400/40 transition-colors cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="hidden md:inline font-mono-tech text-[11px]">RESET</span>
        </button>
      </div>
    </header>
  );
}
