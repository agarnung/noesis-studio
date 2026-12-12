// licensed with CC BY-NC-SA 4.0 https://creativecommons.org/licenses/by-nc-sa/4.0/
// ee_1 . EYE IN THE SKY
//example of mask and function modulation
// e_e // @eerie_ear
const bass = () => ENGINE.bands.bass || 0;
const high = () => ENGINE.bands.high || 0;
const hit = () => ENGINE.onset.value || 0;

noise(18)
  .colorama(1)
  .posterize(2)
  .kaleid(50)
  .mask(
    shape(25, 0.25).modulateScale(
      noise(400.5, 0.5)
    )
  )
  .mask(shape(400, 1, 2.125))
  .modulateScale(osc(6, 0.125, 0.05).kaleid(50), () => 0.2 + high() * 0.4)
  .mult(osc(20, 0.05, 2.4).kaleid(50), () => 0.25 + bass() * 0.3)
  .scale(1.75, 0.65, 0.5)
  .modulate(noise(0.5), () => 0.1 + bass() * 0.25)
  .saturate(6)
  .posterize(4, 0.2)
  .scale(() => 1.5 + bass() * 0.25)
  .rotate(() => time * 0.01 + hit() * 0.2)
  .out();

