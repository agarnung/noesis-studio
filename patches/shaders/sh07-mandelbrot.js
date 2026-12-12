// Shader 07 — Mandelbrot.
setFunction({
  name: 'shMandel', type: 'coord',
  inputs: [
    { name: 'zoom', type: 'float', default: 1.2 },
    { name: 't', type: 'float', default: 0 }
  ],
  glsl: `
    vec2 c = (_st - 0.5) * 3.0 / zoom + vec2(-0.6 + 0.02 * sin(t * 0.2), 0.0);
    vec2 z = vec2(0.0);
    for (int i = 0; i < 40; i++) {
      z = vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + c;
      if (dot(z, z) > 4.0) break;
    }
    float m = smoothstep(2.0, 0.0, length(z));
    return _st + 0.1 * m * vec2(sin(z.x * 4.0 + t), cos(z.y * 4.0 - t));
  `
});

const bass = () => ENGINE.bands.bass || 0;
const sub = () => ENGINE.bands.sub || 0;

osc(10, 0.05)
  .shMandel(() => 1.2 + bass() * 2.5, () => time * 0.3 + sub() * 0.4)
  .color(0.2, 0.4, 0.85)
  .out(o0);
