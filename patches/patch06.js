// Aurora boreal — feedback estabilizado para audio genérico.
const infra = () => Math.min(1, Math.max(0, f_infra()));
const bass = () => Math.min(1, Math.max(0, f_bajo()));
const kick = () => Math.min(1, Math.max(0, boomBajo()));

noise(3, 0.02)
  .modulateScrollY(osc(0.5), () => 0.1 + infra() * 0.9)
  .color(
    () => 0.1 - kick() * 0.04,
    () => 0.7 - kick() * 0.12,
    () => 0.5 - kick() * 0.08
  )
  .colorama(0.1)
  .luma(0.3, 0.1)
  .scale(() => 1 + bass() * 0.25)
  .modulatePixelate(noise(2), 100)
  .blend(src(o0).scale(1.001), 0.7)
  .out(o0)
