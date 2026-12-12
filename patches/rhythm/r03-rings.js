// Ritmo 03 — anillos de onset.
const onset = () => ENGINE.onset.value || 0;

shape(50, 0.2, 0.05)
  .repeat(4, 4)
  .color(0.9, 0.6, 0.2)
  .scale(() => 0.6 + onset() * 2.5)
  .out(o0);
