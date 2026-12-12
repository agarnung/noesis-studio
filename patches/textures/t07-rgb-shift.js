// Textura 07 — desplazamiento RGB.
const bass = () => Math.min(1, Math.max(0, ENGINE.bands.bass || 0));
const high = () => Math.min(1, Math.max(0, ENGINE.bands.high || 0));
const onset = () => Math.min(1, Math.max(0, ENGINE.smoothOnset || 0));

osc(10, 0.05, 1)
  .color(1, 0.2, 0.2)
  .shift(() => 0.02 + bass() * 0.3, 0, 0, 0)
  .layer(osc(10, 0.05, 1).color(0.2, 1, 0.2).shift(0, () => 0.02 + high() * 0.3, 0, 0))
  .layer(osc(10, 0.05, 1).color(0.2, 0.2, 1).shift(0, 0, () => 0.02 + bass() * 0.3, 0))
  .scale(() => 1 + bass() * 0.25)
  .rotate(() => onset() * 0.15)
  .out(o0);
