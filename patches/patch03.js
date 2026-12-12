// Fondo gris nebuloso II
const bass = () => Math.min(1, Math.max(0, ENGINE.bands.bass || 0));

noise(3)
  // SUB → pixelado / estructura
  .modulatePixelate(
    noise(3),
    () => Math.sin(2 * Math.PI * 0.2 * time) - 2 * Math.min(1, boomBajo()),
    512
  )

  .blend(
    noise(3, 0).modulateScale(
      noise(3, 0),
      () => 1 + 2 * Math.min(1, boomBajo()),
      1
    ),
    0.12 // Control de mezcla (0-1)
  )
  .mult(solid(1,1,1), 1)
  .brightness(() => 0.04 + bass() * 0.1)
  .out(o0);
