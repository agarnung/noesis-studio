// Básica 01 — ruido en color, reactivo al nivel y a los agudos.
speed = 0.4;

const level = () => ENGINE.rmsNorm || 0;
const high = () => ENGINE.bands.high || 0;
const hit = () => ENGINE.onset.value || 0;

noise(3, 0.1, 4)
  .color(0.2, 0.6, () => 0.35 + high() * 0.6)
  .modulate(noise(2, 0.05), () => 0.15 + level() * 0.5)
  .scale(() => 1 + hit() * 0.3)
  .out(o0);
