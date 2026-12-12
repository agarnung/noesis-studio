// Noesis — patch de demostración del motor unificado.
//
// Usa las tres capas nuevas a la vez:
//   • CQT     → color por altura (tone) y pico de nota (cqtPeakHz)
//   • Wavelet → transiente (ataque) y textura
//   • Onset   → golpe de bajo / kick y voz
//
// Los parámetros son los que expone el editor universal (scenes/noesis.json).

const p = (name, fallback) => param(name, fallback);
const bass = () => ENGINE.bands.bass;
const sub = () => ENGINE.bands.sub;
const mid = () => ENGINE.bands.mid;
const high = () => ENGINE.bands.high;
const kick = () => ENGINE.onset.kick;
const voice = () => ENGINE.onset.voice;
const transient = () => ENGINE.wavelet.transient;
const tone = () => ENGINE.tone;
const beat = () => ENGINE.beat || 0;

speed = p("speed", 0.4);

const drive = () => p("bassDrive", 1);
const hueArc = () => p("hueArc", 0.65);
const kickMask = () => (p("kickMask", true) ? kick() : 0);

noise(3, 0.04, 5)
  .color(
    () => 0.12 + tone() * hueArc(),
    () => 0.22 + voice() * 0.5 + transient() * 0.15,
    () => 0.62 - tone() * hueArc() * 0.5
  )
  .modulateScale(
    noise(2, 0.1).rotate(() => time * 0.02),
    () => 0.04 + (bass() + sub() * 0.5) * 0.22 * drive()
  )
  .modulate(
    noise(4, 0.05).rotate(() => time * -0.013),
    () => 0.08 + mid() * 0.2
  )
  .mask(
    shape(4, () => 0.32 + kickMask() * 0.5, 0.2)
      .rotate(() => time * 0.15)
  )
  .brightness(() => 0.7 + high() * 0.2 + transient() * 0.1)
  .scale(() => 1 + beat() * 0.02)
  .out(o0);
