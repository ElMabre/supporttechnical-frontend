import test from "node:test";
import assert from "node:assert/strict";
import {
  BEFORE_AFTER_PRESETS,
  beginDragSession,
  calculatePointerPercentage,
  cancelDragSession,
  clampSliderPosition,
  endDragSession,
  moveDragSession,
  resolveSliderKeyboardPosition,
} from "../src/lib/public/before-after.ts";

test("clampSliderPosition acota valores entre 0 y 100 con fallback seguro", () => {
  assert.equal(clampSliderPosition(50), 50);
  assert.equal(clampSliderPosition(-25), 0);
  assert.equal(clampSliderPosition(145), 100);
  assert.equal(clampSliderPosition(Number.NaN), 50);
  assert.equal(clampSliderPosition(Number.POSITIVE_INFINITY), 50);
});

test("calculatePointerPercentage mapea posición horizontal 1:1 al porcentaje [0..100]", () => {
  assert.equal(calculatePointerPercentage(100, 100, 400), 0);
  assert.equal(calculatePointerPercentage(300, 100, 400), 50);
  assert.equal(calculatePointerPercentage(500, 100, 400), 100);
  assert.equal(calculatePointerPercentage(20, 100, 400), 0);
  assert.equal(calculatePointerPercentage(900, 100, 400), 100);
  assert.equal(calculatePointerPercentage(200, 100, 0), 50);
});

test("resolveSliderKeyboardPosition responde a ArrowLeft, ArrowRight, Home, End y Shift", () => {
  assert.equal(resolveSliderKeyboardPosition(50, "ArrowLeft"), 45);
  assert.equal(resolveSliderKeyboardPosition(50, "ArrowRight"), 55);
  assert.equal(resolveSliderKeyboardPosition(50, "ArrowLeft", true), 40);
  assert.equal(resolveSliderKeyboardPosition(50, "ArrowRight", true), 60);
  assert.equal(resolveSliderKeyboardPosition(50, "Home"), 0);
  assert.equal(resolveSliderKeyboardPosition(50, "End"), 100);
  assert.equal(resolveSliderKeyboardPosition(2, "ArrowLeft"), 0);
  assert.equal(resolveSliderKeyboardPosition(98, "ArrowRight"), 100);
  assert.equal(resolveSliderKeyboardPosition(50, "Tab"), null);
});

test("BEFORE_AFTER_PRESETS expone controles explícitos sin arrastre (100, 50, 0)", () => {
  assert.deepEqual(
    BEFORE_AFTER_PRESETS.map((p) => p.position),
    [100, 50, 0]
  );
});

test("sesión de arrastre rastrea 1:1 desde el primer pointermove sin depender de re-render", () => {
  const started = beginDragSession(50, 220, 100, 400);
  assert.equal(started.active, true);
  assert.equal(started.originPosition, 50);
  assert.equal(started.currentPosition, 30);

  const moved = moveDragSession(started, 380, 100, 400);
  assert.equal(moved.active, true);
  assert.equal(moved.currentPosition, 70);

  const committed = endDragSession(moved);
  assert.equal(committed.active, false);
  assert.equal(committed.committedPosition, 70);
});

test("cancelDragSession restaura la posición original si el navegador cancela el gesto (ej. scroll vertical táctil)", () => {
  const started = beginDragSession(50, 140, 100, 400);
  assert.equal(started.currentPosition, 10);

  const cancelled = cancelDragSession(started);
  assert.equal(cancelled.active, false);
  assert.equal(cancelled.restoredPosition, 50);
});
