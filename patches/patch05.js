// Vórtice — feedback estabilizado para audio genérico.
const bass = () => Math.min(1, Math.max(0, f_bajo()));
const kick = () => Math.min(1, Math.max(0, boomBajo()));

rot = 0;

osc(10, 0.02, 0.5)
  .kaleid(5)
  .modulate(noise(2, () => bass() * bass() * 0.1))
  .color(0.1, 0.15, 0.2)
  .modulateScale(osc(2), () => kick() * 0.18)
  .rotate(
    () => rot = (rot * 0.95 + bass() * 0.008) % (Math.PI * 2),
    0
  )
  .add(src(o0).scale(1.005), 0.65)
  .out(o0)
