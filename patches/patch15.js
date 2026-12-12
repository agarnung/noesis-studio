// Un motivo demoniaco — reactividad limitada y feedback estable.
speed = 0.5

const bass = () => Math.min(1, Math.max(0, ENGINE.bands.bass || 0));
const high = () => Math.min(1, Math.max(0, ENGINE.bands.high || 0));
const hit = () => Math.min(1, Math.max(0, ENGINE.smoothOnset || 0));

noise(2, 0.15)
  .color(0.7, 0.4, 0.4)
  .modulate(noise(3), () => 0.5)
  .kaleid(2)
  .brightness(0.25)
  .modulateRotate(src(o0), () => 0.1 + bass() * 0.4)
  .contrast(() => 4 - high() * 1.5)
  .rotate(() => time % 360 / 10 + hit() * 0.25, 0.05)
  .scale(() => 1 + bass() * 0.4)
  .brightness(() => 0.35 + bass() * 0.35)
  .blend(
    voronoi(5, 0.1, 1.75)
      .color(0.2, 0.5, 0.6)
      .modulate(
        noise(2, 0.01).add(gradient(), 0.15),
        0.5
      )
      .pixelate(2000, 2000)
      .scrollX(0.001)
      .rotate(() => -time % 360 / 10, 0.05),
    0.4
  )
  .out(o0)

processingLoop();
