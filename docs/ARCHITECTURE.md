# Noesis Studio — arquitectura

Esta rama (`feat/unified-audio-engine`) convierte el proyecto en un
framework audiorreactivo único, retrocompatible y editable.

```
src/
  dsp/
    fft.js        FFT radix-2 + magnitud con ventana de Hann
    cqt.js        Constant-Q Transform (kernels precalculados)
    wavelet.js    DWT Haar multinivel + CWT Morlet
    pitch.js      YIN (f0 robusta para graves)
    onset.js      flujo espectral + energía grave + VAD-ish
  audio/
    features.js   FeatureExtractor: une FFT + CQT + wavelet + onset + tempo + chroma
    engine.js     AudioEngine: AudioContext, analizador, bucle y grabación
    dsp-worker.js Web Worker que ejecuta todo el pipeline DSP
  compat/
    legacy.js     f_infra(), f_bajo(), impulse.*, ENGINE.*, audio…
  scene/
    runtime.js    carga/recarga/exporta escenas JSON
  ui/
    studio.js     GUI unificada + editor de escenas
studio.html       app unificada
scenes/           escenas JSON por carpeta + index.json
docs/previews/    previews animadas WebP de cada escena
test/             tests de DSP, motor y escenas
tools/
  generate-scenes.js  genera scenes/<carpeta>/*.json desde una tabla
  generate-previews.js  captura el canvas y genera docs/previews/*.webp
  check-reactivity.js   comprueba silencio vs. nota grave/aguda por escena
```

## Motor de audio

`NoesisFeatures.FeatureExtractor` recibe un bloque de muestras de tiempo y
devuelve un objeto `features` por frame. El motor lo ejecuta en
`src/audio/dsp-worker.js` (Web Worker) para no competir con el render de Hydra;
si el worker no está disponible o falla, cae automáticamente al hilo principal
(`useWorker: false` lo fuerza).

| Campo | Qué es | Por qué |
| --- | --- | --- |
| `spectrum` / `binHz` | FFT lineal (Hann) | base rápida y estable |
| `bands.sub … air` | energía por banda normalizada 0..1 | reactividad musical |
| `cqt.magnitudes` / `freqs` | CQT con bins por octava (12 por defecto) | resolución musical en graves |
| `cqtBands` | bandas calculadas sobre CQT | color/estructura por nota |
| `cqtPeakHz` | nota dominante CQT | altura / color |
| `wavelet.dwt` | detalles Haar multinivel | localización temporal de ataques |
| `wavelet.cwt` | escalograma Morlet | textura / precisión temporal |
| `wavelet.transient` | energía del detalle nivel 1 | transitorios |
| `onset.value` | flujo espectral con umbral adaptativo | “instantes” de golpe |
| `onset.bass/kick` | subida de energía grave | golpes gordos de bajo |
| `onset.snare/hat` | bandas medias/agudas + ZCR | percusión |
| `onset.voice` | energía + ZCR + flatness | VAD aproximado |
| `tempo.bpm` / `tempo.beat` | autocorrelación + armónicos + prior | tempo y pulso |
| `chroma` | 12 clases de altura desde FFT | tonalidad |
| `key` | perfiles Krumhansl mayor/menor | tonalidad estimada |
| `pitchHz` | YIN | altura robusta |
| `centroidHz`, `flatness`, `zcr` | descriptor espectral | diagnóstico |

### Por qué CQT

La FFT lineal dedica los mismos Hz por bin a todo el espectro. En música los
graves ocupan pocos bins y los agudos muchísimos. La CQT usa centros
logarítmicos (`f_k = f_min · 2^(k/B)`), así que un semitono ocupa el mismo
número de bins en todas las octavas. Para bajo, kick y sub, la diferencia es
grande.

La implementación es una CQT directa con kernels Hann complejos
precalculados. La longitud del kernel se limita a `maxKernel` para que sea
viable a 60 fps; es un compromiso consciente entre selectividad y CPU.

### Por qué wavelets

La FFT reparte un ataque a lo largo de toda la ventana. La DWT Haar es O(N)
y el detalle de nivel 1 se dispara exactamente en el ataque: es la mejor señal
para “cuándo” ocurre un golpe. La CWT Morlet añade un escalograma para textura
y visualización.

### Onset / VAD

`NoesisOnset` calcula:

1. flujo espectral positivo entre frames;
2. umbral adaptativo con la mediana del historial;
3. energía de la banda grave (sub + bass) para kick / “golpe gordo”;
4. bandas medias y agudas para snare / hat;
5. un VAD aproximado con energía, ZCR y flatness.

Cada salida tiene cooldown y decaimiento exponencial, de modo que un patch
puede usar `impulse.value`, `impulse.infra.value`, `impulse.sub.value`… tal
como en las versiones antiguas.

## Rendimiento

- El análisis DSP corre en un timer fijo (`analysisHz`, 60 Hz) y, por defecto,
  en un Web Worker; así no depende del FPS de Hydra.
- Los buffers de `features` se transfieren al hilo principal (transferables), no
  se clonan.
- Hydra tiene una **escala de render** manual (`0.5–1.5`) y **auto calidad**
  opcional (desactivada por defecto): si el FPS baja de 42 durante un tiempo,
  reduce la resolución interna hasta 0.5; si sube de 50, la recupera. La UI y el
  canvas mantienen su tamaño.
- El HUD solo dibuja espectro/croma y actualiza medidores cuando su pestaña está
  visible; las miniaturas se capturan dentro de `requestAnimationFrame`.

## Retrocompatibilidad

`NoesisCompat.install(engine)` publica todos los globals que usaron las
canciones antiguas:

- `f_infra()`, `f_sub()`, `f_bajo()`, `f_cuerpo()`, `f_medio()`,
  `f_agudo()`, `f_superagudo()`, `boomBajo()`
- `impulse.value`, `impulse.infra.value`, `impulse.sub.value`, …
- `ENGINE.val`, `ENGINE.freq`, `ENGINE.tone`
- `BASS_STATE.*`
- `audio.paused`, `audio.currentTime`
- `processingLoop()`, `HydraShared.startProcessingLoop()`
- `clamp()`, `map()`, `lerp()`
- `speed`, `rot`
- polyfill local de `Number.prototype.pow` para `f_bajo().pow(2)`

Las escenas se evalúan con `new Function(code)`, así que los `const` y
`function` locales de cada patch no colisionan entre canciones.

## Escenas

Una escena es JSON:

```json
{
  "id": "sinestesia",
  "title": "Sinestesia",
  "audio": "sinestesia.wav",
  "engine": { "fftSize": 8192 },
  "folder": "songs",
  "folderTitle": "canciones",
  "folderOrder": 3,
  "preview": "docs/previews/sinestesia.webp",
  "visual": { "file": "patches/patchSinestesia.js" },
  "params": {
    "speed": { "type": "range", "min": 0, "max": 2, "step": 0.01, "value": 0.4, "label": "Velocidad" }
  }
}
```

`visual.file` se descarga y se evalúa; `visual.code` permite escenas
totalmente inline. `params` genera controles en el editor y se exponen como
`param(name)` y `SCENE_PARAMS`. `runtime.exportScene()` devuelve una escena
serializable con el código actual y los valores de los parámetros.

`tools/generate-scenes.js` genera las escenas agrupadas por carpetas (`basics`,
`rhythm`, `spheres`, `songs`, `complete`). Para añadir una escena basta con
añadir una entrada a la tabla y ejecutar `npm run scenes`.

`tools/generate-previews.js` abre Chromium con `--mute-audio`, inyecta un
`MediaStream` sintético (oscilador + LFO, sin altavoces), carga cada escena y
captura frames del canvas para generar `docs/previews/<id>.webp` con `ffmpeg`.
La vista de escenas usa esas previews animadas; si falta una, cae a la miniatura
capturada o a las iniciales.

## GUI unificada

`studio.html` incluye:

- navegador de escenas con búsqueda;
- transporte (archivo, URL, micrófono, play/pausa, seek, volumen);
- inspector con pestañas Audio / Visual / Escena / HUD;
- controles del motor (FFT, CQT, onset, pitch, ganancia);
- editor de código con aplicar/recargar;
- parámetros de escena en vivo;
- medidores de RMS, bandas, onset, kick, snare, voz, transiente, beat y BPM;
- croma/tonalidad y espectro CQT, forma de onda;
- vista de escenas agrupada por carpetas, con previews animadas WebP y botón
  para replegar/desplegar todas las carpetas;
- miniaturas de escena capturadas en el frame de dibujo;
- descarga de fotograma PNG;
- grabación de vídeo **con audio sincronizado** usando
  `MediaStreamAudioDestinationNode` + `canvas.captureStream()`;
- exportación/importación de escenas JSON;
- atajos: `R` oculta UI, `Espacio` play/pausa, `1`–`9` escena,
  `Ctrl+Enter` aplicar código, `Ctrl+S` guardar.

## Verificación

- `npm test` ejecuta **48 tests**: FFT, CQT (incluido silencio), DWT, CWT,
  YIN, onset, tempo/BPM, croma/tonalidad, FeatureExtractor (incluido
  enable/disable), AudioEngine (defaults/overrides), compatibilidad, runtime de
  escenas y validación de escenas.
- `npm run bench` mide el coste por frame del extractor (≈1.4–2.9 ms de media
  con FFT 8192 + CQT 85 bins + DWT/CWT en este equipo).
- El análisis corre en un timer fijo (`analysisHz`, 60 por defecto) independiente
  del render de Hydra, para que el tempo no se aliasie si el canvas baja de FPS.
- La integración se comprobó en Chromium headless con un WAV sintético
  (80 Hz + 3 kHz): CQT de 85 bins con pico en ~77.8 Hz, pitch YIN en
  ~87.9 Hz, DWT/CWT activos, y un WAV de golpes dispara
  `onset.value = 0.81`, `kick = 0.774`, `snare = 1`.
- **Modal Acerca de**: capa de UI sin dependencias que muestra autoría, licencia
GPL-3.0, descargo de responsabilidad y enlaces del proyecto; se abre desde el header,
con `Escape` o clic en el fondo.
- **Persistencia de UI**: preset del motor y onsets por clic se guardan en
`localStorage` (`noesis.preset`, `noesis.onsetClick`).
- **Pantalla completa**: `toggleFullscreen()` usa la Fullscreen API sobre
`document.documentElement`; `syncFullscreen()` añade `body.fullscreen`, oculta la UI
y fija `#stage` a `100vw × 100vh`. Si la API falla, cae a un modo CSS equivalente.
- **Onsets por clic**: `AudioEngine.setOnsetSource("manual")` activa un modo de
performance manual. Mientras está activo, `_manualFeatures()` convierte el impulso del clic
izquierdo en bandas, RMS, tono, pitch, tempo, transiente y onset; el análisis del audio y
los mensajes pendientes del worker se ignoran. `setOnsetSource("audio")` restaura la
reactividad del audio. El audio sigue conectado al `recordDest` y se puede grabar.
- Las 75 escenas (45 antiguas + 30 nuevas) se cargaron en el navegador sin errores;
  `tools/check-reactivity.js` reporta **75/75 reactivas** (silencio vs. 110/1760 Hz);
  `npm test` incluye 48 tests, incluido el test de regresión del backtest.
- La grabación produjo un WebM VP9+Opus con pistas de audio y vídeo.
