// Shader 09 — kaleidoscopio polar.
setFunction({
  name: 'shKaleido', type: 'coord',
  inputs: [
    { name: 'sectors', type: 'float', default: 6 },
    { name: 'scale', type: 'float', default: 8 },
    { name: 't', type: 'float', default: 0 }
  ],
  glsl: `
    vec2 p = _st - 0.5;
    float r = length(p);
    float a = atan(p.y, p.x);
    a = mod(a, 6.2831 / sectors) - 3.1415 / sectors;
    vec2 q = vec2(cos(a), sin(a)) * r;
    float v = sin(q.x * scale + t) + sin(q.y * scale * 1.3 - t * 1.2);
    return _st + 0.08 * vec2(sin(v * 3.0 + t), cos(v * 2.0 - t));
  `
});

const bass = () => ENGINE.bands.bass || 0;
const high = () => ENGINE.bands.high || 0;

osc(10, 0.05)
  .shKaleido(() => 5 + bass() * 5, () => 6 + high() * 6, () => time * 0.4)
  .color(0.2, 0.4, 0.85)
  .out(o0);
