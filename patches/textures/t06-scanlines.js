// Textura 06 — líneas de barrido.
const bass = () => ENGINE.bands.bass || 0;
const high = () => ENGINE.bands.high || 0;

osc(80, 0.05, 1)
  .repeat(1, 12)
  .color(0.1, () => 0.25 + high() * 0.5, () => 0.6 + bass() * 0.3)
  .scrollY(0, () => 0.02 + bass() * 0.08)
  .modulate(noise(2, 0.02), () => 0.1 + high() * 0.25)
  .out(o0);
