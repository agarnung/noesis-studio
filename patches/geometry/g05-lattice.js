// Geometría 05 — retícula.
const bass = () => ENGINE.bands.bass || 0;
const high = () => ENGINE.bands.high || 0;

osc(20, 0.05, 1)
  .repeat(10, 10)
  .color(() => 0.2 + bass() * 0.4, 0.35, () => 0.6 + high() * 0.3)
  .modulate(noise(2, 0.05), () => 0.1 + high() * 0.3)
  .scale(() => 1 + bass() * 0.6)
  .out(o0);
