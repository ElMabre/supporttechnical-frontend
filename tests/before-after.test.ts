import test from "node:test";
import assert from "node:assert/strict";
import {
  BEFORE_AFTER_PRESETS,
  calculatePointerPercentage,
  clampSliderPosition,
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
