// Geometría 07 — anillos concéntricos.
const bass = () => ENGINE.bands.bass || 0;
const onset = () => ENGINE.smoothOnset || 0;

shape(64, 0.45, 0.02)
  .repeat(1, 1)
  .scale(() => 0.8 + bass() * 0.8 + onset() * 0.3)
  .color(0.9, () => 0.5 + bass() * 0.4, 0.25)
  .modulateScale(noise(2, 0.02), () => 0.05 + bass() * 0.25)
  .out(o0);
