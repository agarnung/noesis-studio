const bass = () => Math.min(1, Math.max(0, ENGINE.bands.bass || 0));
const onset = () => Math.min(1, Math.max(0, ENGINE.smoothOnset || impulse.value || 0));

const base = voronoi(5, 0.1,
    () => 1.5 + (onset() * 1.5))
  .color(0.2, 0.5, 0.55)
  .modulate(noise(2, 0.01).add(gradient(), 0.15), 0.35)
  .pixelate(2000, 2000)
  .scale(() => 1 + bass() * 0.3)
  .rotate(() => onset() * 0.2)
  .brightness(() => 0.05 + onset() * 0.15)
  .add(src(o0).scrollX(0.001), 0.05)

base.out(o0);
