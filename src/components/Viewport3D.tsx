import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import type {
  AirframeType,
  CameraPreset,
  ComponentId,
  ProtocolFilter,
} from '../types/uav';
import {
  UavSceneEngine,
  type HoverEventPayload,
} from '../scene/UavSceneEngine';

export interface Viewport3DHandle {
  focusPreset: (preset: CameraPreset) => void;
  focusComponent: (id: ComponentId) => void;
}

interface Viewport3DProps {
  airframe: AirframeType;
  explosion: number;
  protocolFilter: ProtocolFilter;
  selectedId: ComponentId | null;
  rotorsSpinning: boolean;
  autoRotate: boolean;
  cargoVisible: boolean;
  onHover: (payload: HoverEventPayload) => void;
  onSelect: (id: ComponentId | null) => void;
}

export const Viewport3D = forwardRef<Viewport3DHandle, Viewport3DProps>(
  function Viewport3D(
    {
      airframe,
      explosion,
      protocolFilter,
      selectedId,
      rotorsSpinning,
      autoRotate,
      cargoVisible,
      onHover,
      onSelect,
    },
    ref
  ) {
    const containerRef = useRef<HTMLDivElement>(null);
    const engineRef = useRef<UavSceneEngine | null>(null);
    const callbacksRef = useRef({ onHover, onSelect });
    callbacksRef.current = { onHover, onSelect };

    useEffect(() => {
      if (!containerRef.current) return;
      const engine = new UavSceneEngine(containerRef.current, {
        onHover: (payload) => callbacksRef.current.onHover(payload),
        onSelect: (id) => callbacksRef.current.onSelect(id),
      });
      engineRef.current = engine;
      return () => {
        engine.dispose();
        engineRef.current = null;
      };
    }, []);

    useEffect(() => {
      engineRef.current?.setAirframe(airframe);
    }, [airframe]);

    useEffect(() => {
      engineRef.current?.setExplosion(explosion);
    }, [explosion]);

    useEffect(() => {
      engineRef.current?.setProtocolFilter(protocolFilter);
    }, [protocolFilter]);

    useEffect(() => {
      engineRef.current?.selectComponent(selectedId, false);
    }, [selectedId]);

    useEffect(() => {
      engineRef.current?.setRotorsSpinning(rotorsSpinning);
    }, [rotorsSpinning]);

    useEffect(() => {
      engineRef.current?.setAutoRotate(autoRotate);
    }, [autoRotate]);

    useEffect(() => {
      engineRef.current?.setCargoVisible(cargoVisible);
    }, [cargoVisible]);

    useImperativeHandle(ref, () => ({
      focusPreset: (preset) => engineRef.current?.focusPreset(preset),
      focusComponent: (id) => engineRef.current?.focusComponent(id),
    }));

    return (
      <div
        ref={containerRef}
        className="absolute inset-0 w-full h-full cursor-grab"
        aria-label="3D UAV Hardware Viewport"
      />
    );
  }
);
