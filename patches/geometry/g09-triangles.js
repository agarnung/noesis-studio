// Geometría 09 — triángulos.
const bass = () => ENGINE.bands.bass || 0;
const mid = () => ENGINE.bands.mid || 0;

shape(3, 0.42, 0.03)
  .repeat(5, 5)
  .color(() => 0.25 + mid() * 0.5, () => 0.4 + bass() * 0.3, 0.65)
  .scale(() => 0.85 + bass() * 0.6)
  .rotate(() => time * 0.05 + ENGINE.smoothOnset * 0.3)
  .out(o0);
