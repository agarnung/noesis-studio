// Completa 05 — órbita espectral.
const p = (name, fallback) => param(name, fallback);
const bass = () => ENGINE.bands.bass || 0;
const high = () => ENGINE.bands.high || 0;

speed = p("speed", 0.4);

osc(20, 0.02, 1)
  .kaleid(6)
  .color(0.2, 0.6, 0.9)
  .modulateScale(noise(2, 0.05), () => 0.05 + bass() * 0.3)
  .modulateRotate(noise(1, 0.01), () => high() * 0.5)
  .out(o0);
