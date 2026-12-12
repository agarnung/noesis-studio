// Onda expansiva en nebulosa gris

const bass = () => ENGINE.bands.bass || 0;
const high = () => ENGINE.bands.high || 0;
const hit = () => ENGINE.onset.value || 0;

voronoi(10,0.1,0.1)
  .color(0.4,0.4,() => 0.65 + high() * 0.35)
  .colorama([0.005,0.015,0.02,0.025].fast(1))
  .brightness(0.01)
  .modulate(noise(2).add(gradient(1),0.1), () => 5 + bass() * 6)
  .modulateScale(osc(5,-0.5,0).kaleid(100).scale(0.5), () => 1 + high() * 0.6, -1)
  .contrast(1.35)
  .mask(shape(4, 0.8, 0.25))

  // Blur fake
  .scale(() => 1.1 + bass() * 0.35)
  .add(src(o0).scale(0.99), 0.25)
  .rotate(() => time * 0.01 + hit() * 0.3)

  .out(o0)
