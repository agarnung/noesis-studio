// Células de Agua
// Usa voronoi para crear formas orgánicas. La reacción al bajo es como una gota cayendo en un estanque.

const bass = () => ENGINE.bands.bass || 0;
const high = () => ENGINE.bands.high || 0;
const hit = () => ENGINE.onset.value || 0;

voronoi(5, 0.1, 0.75)
  .color(0.2, () => 0.5 + high() * 0.4, () => 0.6 + high() * 0.3)
  .modulate(noise(2, 0.01).add(gradient(), 0.15), () => 0.5 + bass() * 0.5)
  .pixelate(2000, 2000)
  .add(src(o0).scrollX(() => 0.001 + hit() * 0.01), 0.05)
  .scale(() => 1 + hit() * 0.2)
  .out(o0)
