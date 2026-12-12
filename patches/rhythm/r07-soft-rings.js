// Ritmo 07 — anillos suaves que respiran con el nivel.
const p = (name, fallback) => param(name, fallback);
const smooth = () => ENGINE.smooth || {};
const bands = () => smooth().bands || ENGINE.bands || {};
const clamp01 = (v) => Math.min(1, Math.max(0, Number(v) || 0));
const bass = () => clamp01(bands().bass);
const level = () => clamp01(smooth().level != null ? smooth().level : (ENGINE.rmsNorm || 0));
const onset = () => clamp01(smooth().onset != null ? smooth().onset : (ENGINE.onset.value || 0));
const high = () => clamp01(bands().high);

speed = p("speed", 0.2);

shape(64, 0.12, 0.05)
  .repeat(5, 5)
  .color(
    () => 0.55 + high() * 0.35,
    () => 0.35 + level() * 0.35,
    () => 0.25 + onset() * 0.4
  )
  .scale(() => 0.8 + bass() * 1.8)
  .rotate(() => time * 0.04 + onset() * 0.5)
  .modulateScale(noise(2, 0.02), () => 0.15 + level() * 0.4)
  .blend(solid(0.04, 0.05, 0.07), 0.35)
  .out(o0);
