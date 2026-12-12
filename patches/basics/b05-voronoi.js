// Básica 05 — células de Voronoi, reactivas al bajo y a los agudos.
speed = 0.4;

const bass = () => ENGINE.bands.bass || 0;
const high = () => ENGINE.bands.high || 0;
const hit = () => ENGINE.onset.value || 0;

voronoi(5, 0.1, 1)
  .color(0.2, () => 0.4 + high() * 0.45, () => 0.55 + high() * 0.35)
  .modulate(noise(2, 0.01), () => 0.2 + bass() * 0.55)
  .scale(() => 1 + hit() * 0.35)
  .out(o0);
