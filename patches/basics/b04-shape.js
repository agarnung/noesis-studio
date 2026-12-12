// Básica 04 — formas repetidas; ahora responde al bajo, al medio y al golpe.
speed = 0.4;

const bass = () => ENGINE.bands.bass || 0;
const mid = () => ENGINE.bands.mid || 0;
const high = () => ENGINE.bands.high || 0;
const hit = () => ENGINE.smoothOnset || 0;

shape(4, 0.5, 0.1)
  .repeat(3, 3)
  .color(
    () => 0.8 - bass() * 0.45,
    () => 0.4 + mid() * 0.45,
    () => 0.2 + high() * 0.55
  )
  .modulateScale(osc(5, 0.1), () => 0.2 + bass() * 0.55)
  .scale(() => 1 + bass() * 0.55)
  .rotate(() => time * 0.02 + bass() * 0.35 + hit() * 0.2)
  .out(o0);
