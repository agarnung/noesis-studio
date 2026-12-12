// Geometría 01 — rejilla hexagonal.
const bass = () => ENGINE.bands.bass || 0;
const high = () => ENGINE.bands.high || 0;

shape(6, 0.42, 0.04)
  .repeat(6, 6)
  .color(0.2, () => 0.45 + high() * 0.4, () => 0.55 + bass() * 0.35)
  .modulateScale(osc(6, 0.05), () => 0.2 + bass() * 0.5)
  .rotate(() => time * 0.02 + ENGINE.smoothOnset * 0.3)
  .out(o0);
