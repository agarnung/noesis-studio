// Shader 05 — fractal brownian motion.
setFunction({
  name: 'shFbm', type: 'coord',
  inputs: [
    { name: 'scale', type: 'float', default: 4 },
    { name: 'warp', type: 'float', default: 1 },
    { name: 't', type: 'float', default: 0 }
  ],
  glsl: `
    vec2 p = _st * scale + vec2(t * 0.1, t * 0.07);
    float f = sin(p.x + t) + 0.5 * sin(p.x * 2.1 - t) + 0.25 * sin(p.x * 4.3 + t * 2.0)
            + 0.5 * sin(p.y * 1.7 - t) + 0.25 * sin(p.y * 3.3 + t * 1.5);
    return _st + 0.09 * warp * vec2(f, sin(p.y * 1.3 + t) + 0.5 * sin(p.x * 2.7 - t));
  `
});

const bass = () => ENGINE.bands.bass || 0;
const high = () => ENGINE.bands.high || 0;

osc(10, 0.05)
  .shFbm(() => 3 + bass() * 3, () => 1 + high() * 2, () => time * 0.5)
  .color(0.2, 0.5, 0.85)
  .out(o0);
