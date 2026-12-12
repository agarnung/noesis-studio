// Shader 04 — metaballs.
setFunction({
  name: 'shMeta', type: 'coord',
  inputs: [
    { name: 'warp', type: 'float', default: 1 },
    { name: 't', type: 'float', default: 0 }
  ],
  glsl: `
    float field = 0.0;
    for (int i = 0; i < 5; i++) {
      float fi = float(i);
      vec2 c = vec2(0.5 + 0.35 * sin(t * (0.7 + fi * 0.13) + fi * 1.7),
                     0.5 + 0.35 * cos(t * (0.6 + fi * 0.11) + fi * 2.1));
      field += 0.08 / (length(_st - c) + 0.03);
    }
    return _st + 0.06 * warp * vec2(sin(field * 3.0 + t), cos(field * 2.0 - t));
  `
});

const bass = () => ENGINE.bands.bass || 0;
const sub = () => ENGINE.bands.sub || 0;

noise(3, 0.05)
  .shMeta(() => 1 + sub() * 1.5, () => time * 0.5)
  .color(0.15, 0.4, 0.8)
  .out(o0);
