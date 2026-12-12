// Geometría 10 — malla de alambre.
const bass = () => ENGINE.bands.bass || 0;
const high = () => ENGINE.bands.high || 0;

shape(4, 0.48, 0.02)
  .diff(shape(4, 0.48, 0.02).scale(() => 0.92 + bass() * 0.12))
  .color(() => 0.3 + bass() * 0.5, 0.55, () => 0.7 + high() * 0.25)
  .repeat(3, 3)
  .rotate(() => time * 0.04 + high() * 0.25)
  .out(o0);
