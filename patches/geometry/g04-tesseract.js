// Geometría 04 — cubo recursivo.
const bass = () => ENGINE.bands.bass || 0;
const onset = () => ENGINE.smoothOnset || 0;

shape(4, 0.5, 0.03)
  .repeat(2, 2)
  .color(0.2, 0.4, 0.8)
  .scale(() => 0.55 + bass() * 0.5)
  .rotate(() => time * 0.08 + onset() * 0.4)
  .modulateScale(noise(2, 0.02), () => 0.15 + bass() * 0.4)
  .out(o0);
