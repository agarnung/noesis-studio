// Ritmo 05 — pulso suave: ataque rápido, caída lenta, sin cortes.
const p = (name, fallback) => param(name, fallback);
const smooth = () => ENGINE.smooth || {};
const bands = () => smooth().bands || ENGINE.bands || {};
const level = () => (smooth().level != null ? smooth().level : (ENGINE.rmsNorm || 0));
const bass = () => bands().bass || 0;
const high = () => bands().high || 0;

speed = p("speed", 0.25);

noise(2, 0.03, 4)
  .color(0.18, 0.32, () => 0.45 + high() * 0.45)
  .modulateScale(osc(3, 0.04), () => 0.12 + bass() * 0.5)
  .scale(() => 1 + level() * 0.55)
  .rotate(() => time * 0.02 + level() * 0.15)
  .out(o0);
