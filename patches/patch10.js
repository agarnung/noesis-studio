// licensed with CC BY-NC-SA 4.0 https://creativecommons.org/licenses/by-nc-sa/4.0/
// by Olivia Jack

const bass = () => ENGINE.bands.bass || 0;
const hit = () => ENGINE.smoothOnset || 0;

osc(20, 0.03, 1.7)
.kaleid().
mult(osc(20, 0.001, 0.5)
.rotate(1.58))
.blend(o0, 0.2)
.modulateScale(osc(10, 0), () => -0.03 - bass() * 0.05)
.scale(0.8, () => 1.05 + 0.1 * Math.sin(0.05*time) + bass() * 0.2)
.brightness(() => 0.02 + bass() * 0.1 + hit() * 0.05)
.out(o0)
