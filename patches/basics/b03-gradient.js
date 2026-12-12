// Básica 03 — gradiente con textura, reactivo al nivel y al bajo.
speed = 0.3;

const bass = () => ENGINE.bands.bass || 0;
const high = () => ENGINE.bands.high || 0;
const level = () => ENGINE.rmsNorm || 0;

gradient(0.5)
  .color(0.2, 0.5, () => 0.7 - high() * 0.45)
  .add(noise(2, 0.1), 0.2)
  .modulateScale(osc(4, 0.1), () => 0.1 + bass() * 0.5)
  .scale(() => 1 + level() * 0.35)
  .out(o0);
