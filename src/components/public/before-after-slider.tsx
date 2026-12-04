"use client";

import * as React from "react";
import { ArrowsLeftRightIcon } from "@phosphor-icons/react";
import {
  BEFORE_AFTER_PRESETS,
  beginDragSession,
  cancelDragSession,
  clampSliderPosition,
  endDragSession,
  moveDragSession,
  resolveSliderKeyboardPosition,
  type DragSession,
} from "@/lib/public/before-after";
import { cn } from "@/lib/utils";

export interface BeforeAfterSliderProps {
  beforeUrl: string;
  afterUrl: string;
  beforeAlt: string;
  afterAlt: string;
  aspect?: "4/3" | "16/10";
  initialPosition?: number;
  className?: string;
}

export function BeforeAfterSlider({
  beforeUrl,
  afterUrl,
  beforeAlt,
  afterAlt,
  aspect = "4/3",
  initialPosition = 50,
  className,
}: BeforeAfterSliderProps) {
  const safeInitial = clampSliderPosition(initialPosition);
  const [position, setPosition] = React.useState<number>(safeInitial);

  const stageRef = React.useRef<HTMLDivElement | null>(null);
  const beforeLayerRef = React.useRef<HTMLDivElement | null>(null);
  const dividerRef = React.useRef<HTMLDivElement | null>(null);
  const rangeRef = React.useRef<HTMLInputElement | null>(null);
  const livePositionRef = React.useRef<number>(safeInitial);
  const dragSessionRef = React.useRef<DragSession>({
    active: false,
    originPosition: safeInitial,
    currentPosition: safeInitial,
  });

  // Actualización directa de estilo durante el arrastre para seguimiento 1:1 sin re-renders.
  const applyVisualPosition = React.useCallback((next: number) => {
    const clamped = clampSliderPosition(next);
    livePositionRef.current = clamped;

    if (beforeLayerRef.current) {
      beforeLayerRef.current.style.clipPath = `inset(0 ${100 - clamped}% 0 0)`;
    }
    if (dividerRef.current) {
      dividerRef.current.style.left = `${clamped}%`;
    }
    if (rangeRef.current) {
      rangeRef.current.value = String(clamped);
    }
  }, []);

  const setDraggingFlag = React.useCallback((active: boolean) => {
    if (stageRef.current) {
      stageRef.current.dataset.dragging = active ? "true" : "false";
    }
  }, []);

  const commitPosition = React.useCallback(
    (next: number) => {
      const clamped = clampSliderPosition(next);
      applyVisualPosition(clamped);
      setPosition(clamped);
    },
    [applyVisualPosition]
  );

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    const stage = stageRef.current;
    if (!stage) return;

    const rect = stage.getBoundingClientRect();
    const session = beginDragSession(
      livePositionRef.current,
      event.clientX,
      rect.left,
      rect.width
    );
    dragSessionRef.current = session;
    setDraggingFlag(true);
    event.currentTarget.setPointerCapture(event.pointerId);
    applyVisualPosition(session.currentPosition);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragSessionRef.current.active) return;
    const stage = stageRef.current;
    if (!stage) return;

    const rect = stage.getBoundingClientRect();
    const nextSession = moveDragSession(
      dragSessionRef.current,
      event.clientX,
      rect.left,
      rect.width
    );
    dragSessionRef.current = nextSession;
    applyVisualPosition(nextSession.currentPosition);
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragSessionRef.current.active) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    const ended = endDragSession(dragSessionRef.current);
    dragSessionRef.current = {
      active: false,
      originPosition: ended.committedPosition,
      currentPosition: ended.committedPosition,
    };
    setDraggingFlag(false);
    commitPosition(ended.committedPosition);
  };

  const handlePointerCancel = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragSessionRef.current.active) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    const cancelled = cancelDragSession(dragSessionRef.current);
    dragSessionRef.current = {
      active: false,
      originPosition: cancelled.restoredPosition,
      currentPosition: cancelled.restoredPosition,
    };
    setDraggingFlag(false);
    commitPosition(cancelled.restoredPosition);
  };

  const handleRangeKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    const next = resolveSliderKeyboardPosition(
      livePositionRef.current,
      event.key,
      event.shiftKey
    );
    if (next !== null) {
      event.preventDefault();
      commitPosition(next);
    }
  };

  const aspectClass = aspect === "16/10" ? "aspect-[16/10]" : "aspect-[4/3]";
  const valueText =
    position === 100
      ? "Mostrando imagen Antes (100%)"
      : position === 0
        ? "Mostrando imagen Después (100%)"
        : `Comparación: ${position}% Antes y ${100 - position}% Después`;

  return (
    <div className={cn("flex flex-col gap-2.5", className)}>
      <div
        ref={stageRef}
        data-dragging="false"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        className={cn(
          "group relative w-full overflow-hidden rounded-xl border border-border bg-muted select-none touch-pan-y cursor-ew-resize",
          aspectClass
        )}
      >
        {/* Capa base: DESPUÉS */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={afterUrl}
          alt={afterAlt}
          width={1200}
          height={900}
          draggable={false}
          className="pointer-events-none absolute inset-0 size-full object-cover"
        />

        {/* Capa recortada: ANTES */}
        <div
          ref={beforeLayerRef}
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
          className="pointer-events-none absolute inset-0 transition-[clip-path] duration-200 ease-out group-data-[dragging=true]:transition-none motion-reduce:transition-none"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={beforeUrl}
            alt={beforeAlt}
            width={1200}
            height={900}
            draggable={false}
            className="size-full object-cover"
          />
        </div>

        {/* Etiquetas fijas de alto contraste (MASTER.md §7.1) */}
        <span className="pointer-events-none absolute top-3 left-3 z-10 inline-flex items-center rounded-[var(--radius-xs)] border border-white/20 bg-[#0F172A]/95 px-2.5 py-1 text-[11px] font-semibold tracking-wider text-white uppercase shadow-xs">
          ANTES
        </span>
        <span className="pointer-events-none absolute top-3 right-3 z-10 inline-flex items-center rounded-[var(--radius-xs)] border border-white/20 bg-[#065F46]/95 px-2.5 py-1 text-[11px] font-semibold tracking-wider text-white uppercase shadow-xs">
          DESPUÉS
        </span>

        {/* Divisor visual + perilla táctil >= 44×44px */}
        <div
          ref={dividerRef}
          style={{ left: `${position}%` }}
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 z-10 -translate-x-1/2 transition-[left] duration-200 ease-out group-data-[dragging=true]:transition-none motion-reduce:transition-none"
        >
          <div className="mx-auto h-full w-0.5 bg-white shadow-[0_0_0_1px_rgba(15,23,42,0.35)]" />
          <div className="absolute top-1/2 left-1/2 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[#0F172A]/90 text-white shadow-[var(--shadow-md)] group-has-[:focus-visible]:ring-2 group-has-[:focus-visible]:ring-ring group-has-[:focus-visible]:ring-offset-2">
            <ArrowsLeftRightIcon size={18} weight="bold" />
          </div>
        </div>

        {/* Slider nativo accesible superpuesto para teclado y lectores de pantalla */}
        <input
          ref={rangeRef}
          type="range"
          min={0}
          max={100}
          step={1}
          value={position}
          aria-label="Comparar foto antes y después"
          aria-valuetext={valueText}
          onChange={(event) => commitPosition(Number(event.target.value))}
          onKeyDown={handleRangeKeyDown}
          onPointerDown={(event) => {
            // Permitir que el contenedor gestione el arrastre 1:1 con pointer capture,
            // manteniendo el input enfocable por teclado.
            event.preventDefault();
          }}
          className="absolute inset-0 z-10 size-full cursor-ew-resize opacity-0 focus-visible:outline-none"
        />
      </div>

      {/* Controles explícitos sin arrastre (WCAG Dragging Movements) */}
      <div
        role="group"
        aria-label="Seleccionar vista de comparación Antes y Después"
        className="grid grid-cols-3 gap-1.5 rounded-lg border border-border bg-muted/70 p-1"
      >
        {BEFORE_AFTER_PRESETS.map((preset) => {
          const isActive = position === preset.position;
          return (
            <button
              key={preset.label}
              type="button"
              aria-pressed={isActive}
              onClick={() => commitPosition(preset.position)}
              className={cn(
                "min-h-11 rounded-md px-2 text-xs font-medium whitespace-nowrap transition-colors sm:min-h-9 sm:text-[13px]",
                isActive
                  ? "bg-brand-slate font-semibold text-white shadow-xs"
                  : "text-muted-foreground hover:bg-card hover:text-foreground"
              )}
            >
              {preset.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
