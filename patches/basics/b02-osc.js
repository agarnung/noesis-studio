// Básica 02 — oscilador con kaleidoscopio, reactivo al bajo y a los golpes.
speed = 0.5;

const bass = () => ENGINE.bands.bass || 0;
const high = () => ENGINE.bands.high || 0;
const hit = () => ENGINE.onset.value || 0;

osc(10, 0.05, 1)
  .kaleid(4)
  .color(0.4, 0.3, () => 0.45 + high() * 0.55)
  .rotate(() => time * 0.05 + hit() * 0.7)
  .scale(() => 1 + bass() * 0.6)
  .out(o0);
