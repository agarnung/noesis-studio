// Ritmo 03 — anillos de onset.
const onset = () => Math.min(1, Math.max(0, ENGINE.onset.value || 0));

shape(50, 0.2, 0.05)
  .repeat(4, 4)
  .color(0.9, 0.6, 0.2)
  .scale(() => 0.8 + onset() * 2)
  .blend(solid(0.04, 0.03, 0.02), 0.3)
  .out(o0);
