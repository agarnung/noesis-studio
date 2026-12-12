// Geometría 06 — espiral.
const bass = () => ENGINE.bands.bass || 0;
const mid = () => ENGINE.bands.mid || 0;

osc(8, 0.1, 1)
  .kaleid(6)
  .scale(() => 0.7 + bass() * 0.9)
  .rotate(() => time * 0.1 + mid() * 0.3)
  .color(() => 0.3 + mid() * 0.3, 0.45, () => 0.7 + bass() * 0.3)
  .out(o0);
