# Auditoría y bugs corregidos

Revisión hecha sobre el motor nuevo y los scripts heredados. Todo lo listado
abajo está corregido y cubierto por tests o por validación en Chromium headless.

## Motor / DSP

- **CQT daba un pico falso en silencio.** `peakIndex` arrancaba con
  `bestValue = -Infinity`, así que el primer bin (≈41 Hz) siempre ganaba aunque
  todas las magnitudes fueran 0. Eso hacía que `pitchHz` inventara una nota en
  silencio. Ahora el umbral mínimo es `1e-12` y devuelve `-1` si no hay pico.
- **Desactivar CQT/wavelet/pitch no liberaba los objetos.** `configure()` solo
  creaba cuando `enabled` era verdadero; al desactivar dejaba el objeto viejo vivo.
  Ahora pone `null` y `process()` respeta `wavelet.enabled` para no calcular DWT.
- **Una excepción DSP podía matar el bucle de render.** `AudioEngine._loop()` no
  protegía `extractor.process()`. Ahora captura el error, lo loguea y sigue
  programando el siguiente frame.
- **`dispose()` podía rechazar la promesa de `AudioContext.close()`.** Ahora se
  captura y se limpian también `extractor` y listeners.
- **YIN era caro con ventanas de 16k.** Ahora decima con un box low-pass a 4096
  muestras para mantener la precisión y bajar el coste.
- **El motor no tenía los defaults completos de features.** Los sliders de onset y
  CQT mostraban `NaN` al arrancar. `AudioEngine` ahora siembra
  `NoesisFeatures.DEFAULT_CONFIG` (CQT, wavelet, pitch y onset) y `merge` conserva
  los defaults al aplicar overrides.

## Compatibilidad legacy

- **`impulse.band()` quedaba congelado en las bandas del momento de instalar la
  compatibilidad.** Ahora lee `engine.features.bands` en cada llamada.
- **`HydraShared` podía seguir apuntando al motor viejo tras `replaceEngine()`.**
  Ahora el shim de compatibilidad se marca con `__noesisCompat` y se reconstruye
  con el motor nuevo.
- **`Number.prototype.pow`** se mantiene como polyfill local para
  `f_bajo().pow(2)` de patches antiguos.

## Tempo / croma / tonalidad

- **El análisis iba atado a `requestAnimationFrame`.** Si Hydra bajaba a 23 FPS,
  el detector de onset muestreaba a 23 Hz y el BPM salía mal (60 o 134 en vez de
  120). Ahora `AudioEngine` corre el DSP en un timer fijo (`analysisHz`, 60 Hz)
  independiente del render.
- **El tempo tenía errores de octava (60/120/180).** Ahora usa suma de armónicos
  de la autocorrelación + prior log-normal centrado en 120 BPM.
- **Al hacer loop el tiempo de audio vuelve a 0 y el tracker se quedaba colgado.**
  Ahora detecta el salto temporal y reinicia el análisis.
- **La croma desde CQT era demasiado ancha** (fuga entre semitonos). Ahora se
  calcula desde el espectro FFT, más nítido, y se estima tonalidad con perfiles
  Krumhansl mayor/menor.

## Patches heredados

- **`patchSinestesia.js` y `patchAlbedo.js` definían una cadena pero nunca la
  escribían en `o0`.** El canvas quedaba negro. Se añadió `base.out(o0)` a ambos
  patches (sin cambiar su estética), y ahora renderizan.

## Rendimiento

- **El DSP competía con el render de Hydra en el hilo principal.** Ahora el
  pipeline completo corre en `dsp-worker.js`; si el worker falla o el navegador no
  lo soporta, `AudioEngine` vuelve solo al hilo principal. El control
  “DSP en worker” permite forzarlo.
- **El worker clonaba todos los arrays de features.** Ahora los transfiere
  (`ArrayBuffer` transferable) para reducir el coste de `postMessage`.
- **Hydra renderizaba siempre a resolución completa.** Ahora hay escala de render
  manual (0.5–1.5) y auto calidad opcional (off por defecto) que baja la
  resolución interna si el FPS cae, sin cambiar el tamaño del canvas.
- **El HUD dibujaba espectro/croma y actualizaba medidores aunque su pestaña
  estuviera oculta.** Ahora solo trabaja cuando la pestaña está visible.

## Studio / GUI

- **El HUD dejaba de actualizarse al cambiar de motor** (archivo ↔ live) porque
  los listeners se registraban solo en el motor inicial. Ahora `replaceEngine()`
  vuelve a enlazar `features` y `onset`.
- **No se podía volver de live a archivo con el botón play.** Ahora play cambia a
  modo archivo si hay `audioSrc`.
- **Grabación dejaba tracks de vídeo vivos.** Ahora se paran al terminar.
- **`MediaRecorder` no estaba comprobado** y `start()` podía lanzar. Ahora hay
  guardas y try/catch.
- **El nuevo elemento `<audio>` perdía el volumen del slider.** Ahora se aplica al
  crearlo.
- **Espacio con foco en un botón podía disparar play dos veces.** Los atajos ahora
  ignoran INPUT/TEXTAREA/SELECT/BUTTON salvo Ctrl+Enter / Ctrl+S.
- **Errores al cargar una escena no se mostraban.** `loadScene` captura el error
  y lo pinta en el inspector.
- **El audio de escena inexistente mostraba un toast agresivo.** Ahora solo marca
  “audio no encontrado” y el toast se reserva para audios elegidos por el usuario.
- **Cambiar de escena mientras se graba podía dejar la grabación colgada.**
  `replaceEngine()` para la grabación antes de cambiar el motor.
- **El CDN de Hydra no estaba pinneado.** `studio.html` usa
  `hydra-synth@1.4.0`.
- **Fallos de carga de Hydra/motor no se explicaban.** `boot()` comprueba
  `Hydra`, `NoesisFeatures`, `NoesisAudioEngine`, `NoesisSceneRuntime` y
  `NoesisCompat`, y muestra un toast si falta algo.
- **`ResizeObserver` no observaba el inspector**, así que el espectro podía
  quedarse a tamaño 1. Ahora observa stage e inspector.
- **Las miniaturas de escena y el botón PNG leían el buffer WebGL fuera del
  frame de dibujo** y salían negros. Ahora se capturan dentro de
  `requestAnimationFrame`, y el README tiene capturas reales.
- **La lista de escenas no hacía scroll a la escena activa**; ahora la deja
  visible al cargarla.

## Scripts heredados

- **`merge_audio_video.sh` aplicaba `-shortest` siempre.** `${USE_SHORTEST:+…}`
  se expande aunque la variable valga `false`. Ahora se usa `SHORTEST_FLAG` solo
  cuando es `true`.
- **`video_to_HD.sh` no validaba argumentos ni fallaba rápido.** Ahora usa
  `set -euo pipefail` y muestra uso si falta la entrada.

## Verificación

- `npm test`: **46/46**.
- `npm run bench`: ≈**2.6–2.9 ms/frame** (FFT 8192 + CQT 85 bins + DWT/CWT).
- `npm run fps`: **23–43 FPS** en headless a 1280×800 con las escenas más pesadas
  (media ≈33 FPS); ver `docs/PERFORMANCE.md`.
- Vista de escenas: 75 escenas en 8 carpetas, previews WebP y botón para plegar todo.
- Escenas de feedback estabilizadas (Vórtice, Hilos de seda, Aurora, Anástrofe,
  Quiasmo, Motivo demoníaco, t10-ghost); sin negros permanentes en el benchmark.
- Modal Acerca de con autoría, licencia GPL-3.0, descargo y enlaces; ajustes de
  onsets y preset persistidos en `localStorage`.
- Panel Audio compacto sin scroll, sliders cuadrados y 8 presets de motor.
- Micrófono: `noiseSuppression`, `autoGainControl`, `echoCancellation`, highpass y compresor.
- Suavizado de impulsos (`smoothing`) y `ENGINE.smooth*`; 75/75 escenas reactivas.
- Onset: `sensitivity`/`bassSensitivity` estaban invertidos (subían el umbral);
  corregido para que más sensibilidad dispare más. `bandFocus` pondera las
  bandas que consumen las escenas y los presets lo ajustan.
- Backtest con Last Window (8 pistas): Graves sube el bajo ×1.86 de mediana y
  mantiene ~2.0 golpes/s; Agudos sube high ×2.85 y baja el bajo ×0.46. AGC lento
  por banda sube high de 0.053 a 0.151 y CQT confirma la separación
  (ver `docs/ENGINE-BACKTEST.md`).
- Línea base del backtest en JSON y test de regresión que falla si Graves deja de
  subir el bajo o Agudos deja de subir high.
- Servidor estático con `Cache-Control: no-store` y scripts versionados para que el
  navegador no ejecute una versión antigua del motor.
- Histeresis de onset para evitar dobles golpes; `kickHits`/`onsetHits` reales y
  `kick/s` calculado por golpes detectados, no por valor medio.
- Chromium headless: las **75 escenas** cargan sin error; CQT 85 bins; el WAV
  de golpes dispara `onset=0.81`, `kick=0.774`; la grabación produce WebM
  VP9+Opus con pista de audio y vídeo; el HUD se actualiza tras
  `replaceEngine()`; el worker DSP está activo, el BPM converge a ≈117.6 para un
  click real de 120 y la tonalidad detectada es E major.
- Capturas reales del Studio, editor, HUD y varias escenas en
  `docs/screenshots/` y enlazadas desde el README.
