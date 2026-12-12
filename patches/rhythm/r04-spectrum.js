// Ritmo 04 — espectro CQT en color.
const bass = () => ENGINE.bands.bass || 0;
const high = () => ENGINE.bands.high || 0;

noise(3, 0.02)
  .color(() => 0.2 + bass() * 0.5, 0.3, () => 0.8 - high() * 0.4)
  .modulateScale(osc(10, 0.1), () => 0.1 + bass() * 0.3)
  .out(o0);
