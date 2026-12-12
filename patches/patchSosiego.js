// Control de blend reactivo al bajo
const bass = () => Math.min(1, Math.max(ENGINE.val || 0, ENGINE.bands.bass || 0));
const onset = () => Math.min(1, Math.max(0, ENGINE.smoothOnset || 0));
function bassBlend() {
  return clamp(1 - bass() * 0.9, 0.15, 0.85)
}

speed = 0.5

noise(3, 0.02)
  .modulateScrollY(osc(0.5), () => 0.1 + bass() * 0.5)
  .color(
    () => 0.1 - bassBlend() * 0.05,
    () => 0.7 - bassBlend() * 0.08,
    () => 0.5 - bassBlend() * 0.01
  )
  .colorama(0.1)
  .luma(0.59, 0.1)
  .modulatePixelate(noise(3), 500)
  .blend(src(o0).scale(1.001), 0.55)
  .add(solid(0.15,0.16,0.22), 0.45)
  .rotate(() => onset() * 0.12)
  .brightness(() => 0.05 + bass() * 0.15)
  .out(o0)

processingLoop();