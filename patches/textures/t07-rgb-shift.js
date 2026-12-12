// Textura 07 — desplazamiento RGB.
const bass = () => ENGINE.bands.bass || 0;
const high = () => ENGINE.bands.high || 0;

osc(10, 0.05, 1)
  .color(1, 0.2, 0.2)
  .shift(() => 0.02 + bass() * 0.12, 0, 0, 0)
  .layer(osc(10, 0.05, 1).color(0.2, 1, 0.2).shift(0, () => 0.02 + high() * 0.12, 0, 0))
  .layer(osc(10, 0.05, 1).color(0.2, 0.2, 1).shift(0, 0, () => 0.02 + bass() * 0.12, 0))
  .out(o0);
