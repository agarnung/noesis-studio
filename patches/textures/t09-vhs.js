// Textura 09 — VHS.
const bass = () => ENGINE.bands.bass || 0;
const high = () => ENGINE.bands.high || 0;

noise(4, 0.1, 3)
  .color(0.2, () => 0.4 + high() * 0.4, 0.65)
  .modulate(osc(60, 0.1), () => 0.1 + high() * 0.35)
  .scrollX(() => 0.005 + bass() * 0.03)
  .blend(src(o0).scale(1.004), 0.35)
  .out(o0);
