// Ritmo 07 — anillos suaves que respiran con el nivel.
const p = (name, fallback) => param(name, fallback);
const smooth = () => ENGINE.smooth || {};
const bands = () => smooth().bands || ENGINE.bands || {};
const level = () => (smooth().level != null ? smooth().level : (ENGINE.rmsNorm || 0));
const onset = () => (smooth().onset != null ? smooth().onset : (ENGINE.onset.value || 0));
const high = () => bands().high || 0;

speed = p("speed", 0.2);

shape(64, 0.12, 0.05)
  .repeat(5, 5)
  .color(
    () => 0.55 + high() * 0.35,
    () => 0.35 + level() * 0.35,
    () => 0.25 + onset() * 0.4
  )
  .scale(() => 0.7 + bass() * 1.5)
  .rotate(() => time * 0.04 + onset() * 0.35)
  .modulateScale(noise(2, 0.02), () => 0.1 + level() * 0.25)
  .out(o0);
