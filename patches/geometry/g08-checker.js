// Geometría 08 — tablero.
const bass = () => ENGINE.bands.bass || 0;
const high = () => ENGINE.bands.high || 0;

osc(30, 0.05, 1)
  .thresh(0.5, 0.1)
  .repeat(8, 8)
  .color(() => 0.2 + high() * 0.5, 0.4, () => 0.75 + bass() * 0.2)
  .modulateScale(osc(6, 0.05), () => 0.2 + bass() * 0.5)
  .rotate(() => time * 0.03)
  .out(o0);
