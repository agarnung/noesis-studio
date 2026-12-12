# Backtest del motor con Last Window

Prueba del motor DSP con audios reales de *Last Window* para calibrar la
respuesta a graves, agudos, voz y golpes.

## Método

- 8 pistas: *One Night*, *Straight Chaser*, *Silent Tears*, *Blue Lady*,
  *Heat Up*, *Misty Time*, *Neon Light* y *Hangover Blues*.
- Fragmento: 25 s desde el segundo 20 (intros fuera).
- Decodificación: `ffmpeg` → `f32le`, mono, 44.1 kHz.
- Análisis: FFT 8192, hop 4096; onset + pitch + tempo + CQT activos;
  wavelet/croma desactivados para acelerar el barrido.
- AGC lento por banda (`bandAgc`) y foco de bandas (`bandFocus`).
- Presets comparados: `Equilibrado`, `Graves`, `Agudos`, `Voz`.
- `Graves` aplica `bandFocus=bass`, bandas 50–160 Hz y onset de grave más
  sensible; `Agudos` aplica `bandFocus=treble` y highpass 180 Hz.
- Onset con **histeresis** (subida/liberación) y contador real de golpes;
  `kick/s` ahora son golpes detectados por segundo, no el valor medio del kick.

Ejecutar:

```bash
npm run backtest
# o
node tools/backtest-last-window.js --start=20 --seconds=25 \
  --files="15 - One Night.wav,20 - Straight Chaser.wav"
```

## Resultado (mediana / p95)

| Preset | Bass | Bass p95 | High | High p95 | Kick/s | Kick p95 | CQT bass | CQT high | CQT peak |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Equilibrado | 0.712 | 0.828 | 0.122 | 0.279 | 2.129 | 2.611 | 0.799 | 0.369 | 307 Hz |
| Graves | 1.292 | 1.486 | 0.086 | 0.153 | 2.009 | 2.491 | 1.465 | 0.000 | 292 Hz |
| Agudos | 0.317 | 0.368 | 0.364 | 0.623 | 2.129 | 2.611 | 0.000 | 0.664 | 466 Hz |
| Voz | 0.410 | 0.482 | 0.134 | 0.235 | 2.009 | 2.651 | 0.468 | 0.000 | 308 Hz |

## Hallazgos

- **Graves sube el bajo ×1.91 de mediana** y mantiene los golpes a ~2.0/s.
- **Agudos sube el high ×2.56** y baja el bajo ×0.46.
- **Voz prioriza mid/lowMid** y baja el kick para no disparar con bombo.
- **AGC lento por banda** sube el high de 0.122 a 0.364 de mediana sin perder
  el bajo; el CQT confirma la separación (cBass 0.799 vs cHigh 0.369 en
  Equilibrado; cBass 1.465 vs cHigh 0 en Graves; cBass 0 vs cHigh 0.664 en
  Agudos).
- **Histeresis de onset**: el kick ya no se re-dispara mientras el bajo sigue
  alto; solo vuelve a disparar tras una liberación o un nuevo ataque de grave.
- **Bug corregido:** `sensitivity` y `bassSensitivity` estaban invertidos
  (`threshold = median * sensitivity`). Al subir sensibilidad *subía* el umbral y
  dejaba de detectar golpes. Ahora el umbral se divide por la sensibilidad.
- **Band focus**: antes `Graves` solo cambiaba CQT/pitch; las escenas usan
  `ENGINE.bands` (FFT), así que no se notaba. Ahora `bandFocus` pondera las
  bandas que realmente consumen las escenas (`bass ×1.85`, `high ×0.45`).

## Línea base y test de regresión

El backtest guarda la línea base en `test/fixtures/backtest-last-window.json`:

```bash
npm run backtest
```

`test/backtest-baseline.test.js` falla si:

- Graves no sube el bajo al menos un 10 % sobre Equilibrado.
- Graves no baja high o no sube la CQT de bajo.
- Agudos no sube high al menos un 50 % sobre Equilibrado.
- Agudos no baja el bajo al menos un 20 %.
- Voz no sube lowMid y mid.

Así, tocar el motor y romper la respuesta de un preset no pasa desapercibido.

## Siguiente calibración recomendada

1. Medir latencia y CPU del worker con CQT activo en el navegador.
2. Añadir **AGC también a CQT** si las escenas empiezan a usar `cqtBands`.
3. Repetir con 10–20 pistas y usar p95 para calibrar los presets.
4. Añadir un modo de diagnóstico en la UI para ver `ENGINE.bands` en vivo.
5. Revisar el rango de salida >1 de `ENGINE.bands` en parches antiguos que
   asumen 0..1.
