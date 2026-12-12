// Hilos de seda — feedback estabilizado.
const bass = () => Math.min(1, Math.max(0, f_bajo()));
const kick = () => Math.min(1, Math.max(0, boomBajo()));

osc(10, 0.02, 0.5)
  .kaleid(5)
  .modulate(noise(2, 0.1))
  .color(0.5, 0.7, 1)
  .modulateScale(osc(2), () => 0.1 + kick() * 0.4)
  .scale(() => 1 + bass() * 0.25)
  .scrollX(0, 0.01)
  .add(src(o0).scale(1.005), 0.65)
  .out(o0)
