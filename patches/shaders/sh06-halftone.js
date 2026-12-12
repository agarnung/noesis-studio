// Shader 06 — semitono.
setFunction({
  name: 'shHalftone', type: 'coord',
  inputs: [
    { name: 'scale', type: 'float', default: 40 },
    { name: 'radius', type: 'float', default: 0.35 },
    { name: 't', type: 'float', default: 0 }
  ],
  glsl: `
    vec2 p = _st * scale;
    vec2 g = fract(p) - 0.5;
    float d = length(g);
    float m = smoothstep(radius, radius + 0.08, d);
    return _st + 0.06 * vec2(sin(m * 6.0 + t), cos(m * 5.0 - t));
  `
});

const bass = () => ENGINE.bands.bass || 0;
const high = () => ENGINE.bands.high || 0;

osc(30, 0.05)
  .shHalftone(() => 30 + bass() * 40, () => 0.28 + high() * 0.25, () => time * 0.5)
  .color(0.2, 0.45, 0.85)
  .out(o0);
