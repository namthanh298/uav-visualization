import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AirframeType,
  CameraPreset,
  ComponentId,
  ProtocolFilter,
} from './types/uav';
import { getCameraPresetsForAirframe } from './data/cameraPresets';
import { COMPONENT_MAP } from './data/components';
import { Viewport3D, type Viewport3DHandle } from './components/Viewport3D';
import { HudHeader } from './components/HudHeader';
import { CameraPresetBar } from './components/CameraPresetBar';
import { ControlDock } from './components/ControlDock';
import { HoverTooltip } from './components/HoverTooltip';
import { InspectorPanel } from './components/InspectorPanel';
import type { HoverEventPayload } from './scene/UavSceneEngine';

export default function App() {
  const viewportRef = useRef<Viewport3DHandle>(null);

  const [airframe, setAirframe] = useState<AirframeType>('quad');
  const [explosion, setExplosion] = useState(0);
  const [protocolFilter, setProtocolFilter] = useState<ProtocolFilter>('ALL');
  const [selectedId, setSelectedId] = useState<ComponentId | null>(null);
  const [hoverInfo, setHoverInfo] = useState<HoverEventPayload>({
    id: null,
    x: 0,
    y: 0,
  });
  const [activePresetId, setActivePresetId] = useState<string | null>('overview');
  const [rotorsSpinning, setRotorsSpinning] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [cargoVisible, setCargoVisible] = useState(true);

  const handleToggleCargo = useCallback(() => {
    setCargoVisible((prev) => {
      const next = !prev;
      if (!next) {
        setSelectedId((sel) => (sel === 'cargo_crate' ? null : sel));
      }
      return next;
    });
  }, []);

  const handleSelectAirframe = useCallback((next: AirframeType) => {
    setAirframe(next);
    setSelectedId((prev) =>
      prev && COMPONENT_MAP[prev].visibleIn.includes(next) ? prev : null
    );
    setHoverInfo({ id: null, x: 0, y: 0 });
    setActivePresetId('overview');
  }, []);

  const handleSelectPreset = useCallback((preset: CameraPreset) => {
    setActivePresetId(preset.id);
    if (preset.suggestedExplosion !== undefined) {
      setExplosion(preset.suggestedExplosion);
    }
    viewportRef.current?.focusPreset(preset);
  }, []);

  const handlePickComponent = useCallback((id: ComponentId) => {
    setSelectedId(id);
    setActivePresetId(null);
    viewportRef.current?.focusComponent(id);
  }, []);

  const handleResetView = useCallback(() => {
    setSelectedId(null);
    setProtocolFilter('ALL');
    setExplosion(0);
    setAutoRotate(false);
    setActivePresetId('overview');
    const overview = getCameraPresetsForAirframe(airframe)[0];
    viewportRef.current?.focusPreset(overview);
  }, [airframe]);

  // Keyboard shortcuts: 1-5 presets, R reset, Space toggle rotors, Esc close inspector
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      const presets = getCameraPresetsForAirframe(airframe);
      const preset = presets.find((p) => p.shortcut === e.key);
      if (preset) {
        e.preventDefault();
        handleSelectPreset(preset);
        return;
      }

      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleResetView();
      } else if (e.code === 'Space') {
        e.preventDefault();
        setRotorsSpinning((v) => !v);
      } else if (e.key === 'Escape') {
        setSelectedId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [airframe, handleResetView, handleSelectPreset]);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#080c14]">
      {/* Full-screen Interactive 3D Viewport */}
      <Viewport3D
        ref={viewportRef}
        airframe={airframe}
        explosion={explosion}
        protocolFilter={protocolFilter}
        selectedId={selectedId}
        rotorsSpinning={rotorsSpinning}
        autoRotate={autoRotate}
        cargoVisible={cargoVisible}
        onHover={setHoverInfo}
        onSelect={(id) => {
          setSelectedId(id);
          if (id) {
            setActivePresetId(null);
            viewportRef.current?.focusComponent(id);
          }
        }}
      />

      {/* Subtle Aerospace Vignette */}
      <div className="hud-vignette absolute inset-0 z-10" />

      {/* Top HUD Bar */}
      <HudHeader
        airframe={airframe}
        selectedId={selectedId}
        rotorsSpinning={rotorsSpinning}
        autoRotate={autoRotate}
        cargoVisible={cargoVisible}
        onSelectAirframe={handleSelectAirframe}
        onToggleCargo={handleToggleCargo}
        onToggleRotors={() => setRotorsSpinning((v) => !v)}
        onToggleAutoRotate={() => setAutoRotate((v) => !v)}
        onResetView={handleResetView}
        onPickComponent={handlePickComponent}
      />

      {/* Left Camera Presets + Airframe Summary Card */}
      <CameraPresetBar
        airframe={airframe}
        activePresetId={activePresetId}
        onSelectPreset={handleSelectPreset}
      />

      {/* Bottom Exploded View & Protocol Highlighter Dock */}
      <ControlDock
        airframe={airframe}
        explosion={explosion}
        onExplosionChange={setExplosion}
        protocolFilter={protocolFilter}
        onProtocolFilterChange={setProtocolFilter}
      />

      {/* Right Glassmorphism Inspector Drawer */}
      <InspectorPanel
        airframe={airframe}
        selectedId={selectedId}
        activeProtocolFilter={protocolFilter}
        onClose={() => setSelectedId(null)}
        onFocusAgain={(id) => viewportRef.current?.focusComponent(id)}
        onFilterProtocol={setProtocolFilter}
      />

      {/* Floating Hover Tooltip */}
      <HoverTooltip
        airframe={airframe}
        hoveredId={hoverInfo.id}
        x={hoverInfo.x}
        y={hoverInfo.y}
      />
    </main>
  );
}
