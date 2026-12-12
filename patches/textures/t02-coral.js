// Textura 02 — coral.
const bass = () => ENGINE.bands.bass || 0;
const mid = () => ENGINE.bands.mid || 0;

noise(4, 0.08, 3)
  .color(0.2, () => 0.35 + mid() * 0.45, () => 0.55 + bass() * 0.35)
  .modulate(noise(2, 0.04), () => 0.25 + bass() * 0.5)
  .modulateScale(osc(4, 0.05), () => 0.2 + mid() * 0.4)
  .blend(src(o0).scale(1.01), 0.3)
  .out(o0);
