export interface BeforeAfterPreset {
  label: string;
  position: number;
}

export const BEFORE_AFTER_PRESETS: readonly BeforeAfterPreset[] = [
  { label: "Ver Antes", position: 100 },
  { label: "Comparar 50%", position: 50 },
  { label: "Ver Después", position: 0 },
] as const;

export function clampSliderPosition(value: number): number {
  if (!Number.isFinite(value)) return 50;
  return Math.min(100, Math.max(0, Math.round(value)));
}

export function calculatePointerPercentage(
  clientX: number,
  rectLeft: number,
  rectWidth: number
): number {
  if (!Number.isFinite(rectWidth) || rectWidth <= 0) {
    return 50;
  }
  const raw = ((clientX - rectLeft) / rectWidth) * 100;
  return clampSliderPosition(raw);
}

export function resolveSliderKeyboardPosition(
  current: number,
  key: string,
  shiftKey = false
): number | null {
  const step = shiftKey ? 10 : 5;
  switch (key) {
    case "ArrowLeft":
    case "ArrowDown":
      return clampSliderPosition(current - step);
    case "ArrowRight":
    case "ArrowUp":
      return clampSliderPosition(current + step);
    case "PageDown":
      return clampSliderPosition(current - 10);
    case "PageUp":
      return clampSliderPosition(current + 10);
    case "Home":
      return 0;
    case "End":
      return 100;
    default:
      return null;
  }
}
