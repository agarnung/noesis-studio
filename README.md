## hydra-music-recorder

A simple framework to customize Hydra visuals and record it along with music. 


![hydra-music-recorder](./assets/hydra-music-recorder.png)

Using  [Hydra](https://hydra.ojack.xyz/) to create audio-reactive visuals and generate music videos automatically.

**Demo online (GitHub Pages):** https://agarnung.github.io/hydra-music-recorder/studio.html
· **Landing:** https://agarnung.github.io/hydra-music-recorder/
· **Legal:** https://agarnung.github.io/hydra-music-recorder/legal.html
· **Repo:** https://github.com/agarnung/hydra-music-recorder

> La demo de Pages es 100 % estática. No incluye audio: carga tu propio archivo
> o usa el micrófono. El modo `studio.html` necesita Chrome/Chromium con WebGL2
> y HTTPS para el micrófono (Pages lo proporciona).

## Hardware recomendado

| Componente | Mínimo | Recomendado | Notas |
|---|---|---|---|
| Navegador | Chrome/Chromium actualizado | Chrome/Chromium con WebGL2 | el render de Hydra y la grabación WebM viven en el navegador |
| GPU | integrada | dedicada o integrada reciente | con SwiftShader (sin GPU) las escenas dan ~33 fps a 1280×800 |
| CPU | 2 núcleos | 4 núcleos | DSP en Web Worker a 60 Hz; los benchmarks usan Demucs + Chrome headless |
| RAM | 4 GB | 8 GB | pestaña con Hydra + audio + grabación; el benchmark headless consume más |
| Disco | 1 GB | 5 GB | grabaciones WebM VP9/Opus y previews; el audio no se versiona |
| Audio | salida del sistema | interfaz de audio o micrófono | el modo `live` captura micrófono o sistema desde el navegador |

## Noesis Studio (nuevo motor unificado)

La rama `feat/unified-audio-engine` añade un motor audiorreactivo único y una GUI
unificada con editor de escenas universal, manteniendo compatibilidad con todas las
canciones antiguas:

- **CQT (Constant-Q Transform)** con bins por octava para resolver graves y notas
  musicales mucho mejor que una FFT lineal.
- **Wavelets** (DWT Haar multinivel + CWT Morlet) para precisión temporal y
  detección de transitorios.
- **Onset / VAD** con flujo espectral, umbral adaptativo, energía grave
  (`kick` / “golpe gordo”), snare, hat y actividad de voz.
- **Tempo / beat** (BPM, confianza y pulso) y **croma / tonalidad**
  (12 clases de altura + estimación mayor/menor).
- **Retrocompatibilidad**: `f_infra()`, `f_sub()`, `f_bajo()`, `boomBajo()`,
  `impulse.value`, `impulse.infra.value`, `ENGINE.val`, `BASS_STATE`,
  `processingLoop()`, `HydraShared.startProcessingLoop()`, `speed`, `rot` y
  `audio.paused/currentTime` siguen funcionando.
- **Editor de escenas**: `scenes/<carpeta>/*.json` + `studio.html`, parámetros
  en vivo, aplicar/recargar código, importar/exportar el patch Hydra como `.js`
  y descargar escenas JSON.
- **Grabación sincronizada**: audio + vídeo en un único WebM (VP9/Opus) desde el
  navegador.
- **Onsets por clic**: interruptor en el panel Audio. Si está activado, el clic
  izquierdo sobre el lienzo genera un impulso que **sustituye a las bandas y onsets del
  audio**: la escena responde al clic, no a la canción. Si está desactivado, vuelve la
  reactividad del audio. El audio se puede seguir grabando. Se recuerda entre sesiones y
  se puede alternar con la tecla **O**.
- **Modal Acerca de**: autoría, licencia GPL-3.0, descargo de responsabilidad y
  enlaces al repositorio, Buy Me a Coffee, Hydra, web del proyecto, YouTube y GitHub.
- **Pantalla completa**: botón **Pantalla** o tecla **F**. Oculta toda la UI y la
  escena ocupa todo el navegador, con el cursor oculto. Sal con **F** o **Esc**.
- **Biblioteca de 75 escenas agrupadas por carpetas** (básicas, ritmo, esferas,
  canciones, completas, shaders GLSL, geometría y texturas) con **previews animadas WebP** en la vista de escenas,
  botón para **replegar/desplegar todas las carpetas**, captura PNG del fotograma
  y HUD con beat, BPM, croma y tonalidad.
- **Presets rápidos de motor** (Equilibrado, Punch, Subgraves, Graves, Agudos, Brillo)
  que ajustan ganancia, filtro live, suavizado, foco de bandas y sensibilidad;
  **Equilibrado aparece activo al cargar** y se desactiva al mover un slider a mano.
- **Suavizado de impulsos**, **AGC lento por banda**, **histeresis de onset** y
  **filtro/compresor de micrófono** para que los movimientos no se corten, las
  bandas no se apaguen, no haya dobles golpes y el ruido ambiente no dispare.
- **DSP en Web Worker** (con fallback automático al hilo principal) para no
  competir con el render de Hydra.
- **Escala de render + auto calidad (opcional)**: baja la resolución interna de
  Hydra si el FPS cae, manteniendo el tamaño de la ventana.

### Run

- **Studio unificado (recomendado):** `./start.sh studio` → abre
  `http://localhost:8124/studio.html`.
- **Abrir una escena concreta:** `http://localhost:8124/studio.html?scene=sinestesia&audio=sinestesia.wav`.
- **Tests del motor:** `npm test`.
- **Tests UI (modal, fullscreen, persistencia, atajos):** `npm run test:ui` (requiere Chrome).
- **Regenerar escenas:** `npm run scenes`.
- **Regenerar previews animadas:** `npm run previews` (requiere `ffmpeg`).
- **Comprobar reactividad:** `node tools/check-reactivity.js` (reporta escenas que no responden; ahora 75/75). Si el puerto 8126 está ocupado, usa `NOESIS_REACT_PORT=8136 NOESIS_REACT_CDP_PORT=9466`.
- **Backtest con Last Window:** `npm run backtest` (8 pistas, FFT + CQT, mediana/p95,
  línea base JSON y test de regresión; ver `docs/ENGINE-BACKTEST.md`).
- **Benchmark de escenas en sincronía:** `npm run benchmark:scenes` (Demucs + Chrome
  headless con audio real, correlación/latencia/jitter/fades; ver
  `docs/SCENE-BENCHMARK.md`).
- **Benchmark multipista:** `npm run benchmark:scenes:multi` (3 pistas, 3 presets).
- **FPS de escenas pesadas:** `npm run fps` (headless, 1280×800; ver
  `docs/PERFORMANCE.md`).
- **Publicar en GitHub Pages:** el workflow `.github/workflows/pages.yml` monta
  `_site/` con la landing, `studio.html`, `live.html` y el modo clásico. Activa
  Pages con **Source: GitHub Actions** y abre
  `https://agarnung.github.io/hydra-music-recorder/`.

### Escenas

![Vista de escenas con carpetas y previews animadas](./docs/screenshots/studio-scenes.png)

La biblioteca vive en `scenes/` y se agrupa por carpetas:

| Carpeta | Contenido | Escenas |
| --- | --- | --- |
| `basics/` | ruido, osciladores, gradientes, formas, Voronoi y clásicos | 18 |
| `rhythm/` | kick, bajo, onset, espectro y pulsos suaves | 7 |
| `spheres/` | esferas 3D y Zozobra | 3 |
| `songs/` | patches de las canciones originales | 11 |
| `complete/` | CQT, wavelets, croma, tempo, sinestesia y bloom | 6 |
| `shaders/` | GLSL propio: plasma, túnel, Julia, metaballs, FBM, semitono, Mandelbrot, raymarch, kaleido y Voronoi | 10 |
| `geometry/` | rejilla hexagonal, muaré, estrellas, tesseracto, retícula, espiral, concéntricos, tablero, triángulos y malla | 10 |
| `textures/` | células, coral, venas, musgo, fluido, scanlines, RGB shift, glitch, VHS y estela | 10 |

La vista de escenas muestra una **preview animada WebP** de cada patch, generada
capturando el canvas real con audio sintético (sin sonido) y `ffmpeg`:

<table style="width: 100%; border-collapse: collapse;">
  <tr>
    <td style="text-align: center; padding: 6px;"><img src="./docs/previews/b02-osc.webp" alt="Oscilador" style="width: 100%; border-radius: 8px;"><p><strong>Oscilador</strong> · básica</p></td>
    <td style="text-align: center; padding: 6px;"><img src="./docs/previews/r01-pulse.webp" alt="Pulso" style="width: 100%; border-radius: 8px;"><p><strong>Pulso</strong> · ritmo</p></td>
    <td style="text-align: center; padding: 6px;"><img src="./docs/previews/c02-chroma.webp" alt="Croma" style="width: 100%; border-radius: 8px;"><p><strong>Croma</strong> · completa</p></td>
  </tr>
  <tr>
    <td style="text-align: center; padding: 6px;"><img src="./docs/previews/esfera.webp" alt="Esfera" style="width: 100%; border-radius: 8px;"><p><strong>Esfera</strong> · esferas</p></td>
    <td style="text-align: center; padding: 6px;"><img src="./docs/previews/sinestesia.webp" alt="Sinestesia" style="width: 100%; border-radius: 8px;"><p><strong>Sinestesia</strong> · canciones</p></td>
    <td style="text-align: center; padding: 6px;"><img src="./docs/previews/noesis.webp" alt="Noesis" style="width: 100%; border-radius: 8px;"><p><strong>Noesis</strong> · completa</p></td>
  </tr>
</table>

La pestaña **Audio** está compactada para ver entrada, presets, motor, rendimiento y
espectro CQT + onda **sin scroll** (2 columnas a partir de 900 px de alto, 3 columnas
en pantallas bajas), con sliders cuadrados más grandes y placeholders cuando no hay señal:

![Panel de audio compacto](./docs/screenshots/studio-audio-compact.png)

![Modal Acerca de con licencia, autoría y enlaces](./docs/screenshots/studio-about.png)

![Modo pantalla completa para conciertos](./docs/screenshots/studio-fullscreen.png)

### Capturas

![Noesis Studio](./docs/screenshots/studio.png)

<table style="width: 100%; border-collapse: collapse;">
  <tr>
    <td style="text-align: center; padding: 8px;">
      <img src="./docs/screenshots/studio-sinestesia.png" alt="Sinestesia" style="width: 100%; border-radius: 8px;">
      <p><strong>Sinestesia</strong> · CQT + feedback</p>
    </td>
    <td style="text-align: center; padding: 8px;">
      <img src="./docs/screenshots/studio-zozobra.png" alt="Zozobra" style="width: 100%; border-radius: 8px;">
      <p><strong>Zozobra</strong> · esfera 3D</p>
    </td>
  </tr>
  <tr>
    <td style="text-align: center; padding: 8px;">
      <img src="./docs/screenshots/studio-esfera-ameba.png" alt="Esfera ameba" style="width: 100%; border-radius: 8px;">
      <p><strong>Esfera ameba</strong> · máscara + textura</p>
    </td>
    <td style="text-align: center; padding: 8px;">
      <img src="./docs/screenshots/studio-eye-in-the-sky.png" alt="Eye in the Sky" style="width: 100%; border-radius: 8px;">
      <p><strong>Eye in the Sky</strong> · patch clásico</p>
    </td>
  </tr>
  <tr>
    <td style="text-align: center; padding: 8px;">
      <img src="./docs/screenshots/studio-aurora.png" alt="Aurora" style="width: 100%; border-radius: 8px;">
      <p><strong>Aurora</strong> · noise + sub</p>
    </td>
    <td style="text-align: center; padding: 8px;">
      <img src="./docs/screenshots/studio-editor.png" alt="Editor de escenas" style="width: 100%; border-radius: 8px;">
      <p><strong>Editor universal</strong> · código + parámetros</p>
    </td>
  </tr>
  <tr>
    <td style="text-align: center; padding: 8px;">
      <img src="./docs/screenshots/studio-hud.png" alt="HUD" style="width: 100%; border-radius: 8px;">
      <p><strong>HUD</strong> · bandas, onset, pitch y CQT</p>
    </td>
    <td style="text-align: center; padding: 8px;">
      <img src="./docs/screenshots/studio.png" alt="Noesis" style="width: 100%; border-radius: 8px;">
      <p><strong>Noesis</strong> · CQT + wavelets + onset</p>
    </td>
  </tr>
</table>

El vídeo explicativo extenso (29 slides, narración TTS, capturas y ffmpeg) y el
corte promocional (≈1:40, capturas reales del Studio y GIF) se generan con
[`video-edit/`](./video-edit/README.md). Los renders (`noesis-demo.mp4` y
`hydra-promo.mp4`) no se versionan por tamaño: publícalos en YouTube o en un
Release y enlázalos desde la ficha del proyecto.

La documentación técnica está en [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md),
la auditoría de bugs/correcciones en [`docs/AUDIT.md`](./docs/AUDIT.md), la
auditoría de interfaz en [`docs/UI-AUDIT.md`](./docs/UI-AUDIT.md), el backtest
del motor con Last Window en [`docs/ENGINE-BACKTEST.md`](./docs/ENGINE-BACKTEST.md),
el benchmark de escenas en [`docs/SCENE-BENCHMARK.md`](./docs/SCENE-BENCHMARK.md).

The project is **two-fold** (modo clásico, sigue disponible):

1. **Live Playing**: Customizable JavaScript patches for Hydra visuals that react to audio (see `hydra.js` and `hydra-shared.js`).
2. **Offline Recording**: Bash scripts to launch a local server and facilitate recording or live sessions (`start.sh`, `scripts/serve.sh`).

> **Nota:** el botón **Record** de `index.html` captura solo el canvas (vídeo WebM sin
> audio). Para grabar audio + vídeo sincronizados usa **Noesis Studio**
> (`studio.html`), que añade la pista de audio del motor al WebM. Si ya tienes un
> vídeo y un audio separados, puedes unirlos con
> `scripts/merge_audio_video.sh video.webm audio.wav salida.mkv` y reescalar con
> `scripts/video_to_HD.sh entrada.webm salida_1080p.mkv`.

- **Record / file playback (default):** `./start.sh` or `./start.sh song.wav` (also `./start.sh record song.wav`).
- **Live input (mic / system capture via browser):** `./start.sh live` — then open `http://localhost:8123/live.html`, click to allow audio, pick your input (ASIO4ALL-backed devices appear if the OS exposes them to the browser). Recording is disabled in this page; visuals use `hydra_live.js` and shared logic in `hydra-shared.js`.
  - **Live analyser options:** in `hydra_live.js`, `HydraShared.setLiveAnalyserOptions({ … })` can set:
    - **`freqMinHz` / `freqMaxHz`** — **colour mapping only** (log scale from low→high pitch to your HSV arc). **Pitch** is estimated with the **YIN** algorithm on the time-domain buffer (not “max autocorrelation”, which confused low vs high strings); FFT peak is only a fallback. Detection scans from ~55 Hz up to `freqMaxHz`. Defaults: `GUITAR_HZ_COLOR_*` in `hydra-shared.js`.
    - **`hueMinDeg` / `hueMaxDeg`** (0–360°) — HSV hue arc: low pitch → `hueMinDeg`, high pitch → `hueMaxDeg` (default full circle `0`→`360`). If `hueMaxDeg < hueMinDeg`, the arc crosses 0°.
  - **Live page only:** press **R** to hide the mic panel and debug HUD (full-screen visuals only); press **R** again to show them.
  - Optional: `OPEN_LIVE_BROWSER=1 ./start.sh live` tries to open the live URL (`xdg-open` / `wslview`).

> **Note — YIN (live pitch):** `live.html` uses **YIN** ([Cheveigné & Kawahara, 2002](https://doi.org/10.1121/1.1458024)): for each lag τ it builds the **difference function** (sum of \((x[j]-x[j+\tau])^2\)), then the **cumulative mean normalized** version; the **first** good local minimum gives the **fundamental** \(f_0 = f_s/\tau\). Autocorrelation-by-maximum often favours harmonics and confuses low vs high strings. See `estimateLiveYinF0` in `hydra-shared.js` (FFT fallback if YIN fails).

For all the information about the project, check **[this post](https://agarnung.github.io/blog/hydra)**.

**YouTube Channel:** [https://www.youtube.com/@agarnungm](https://www.youtube.com/@agarnungm)

_Examples_:

<table style="width: 100%; border-collapse: collapse;">
  <tr>
    <td style="text-align: center; padding: 10px;">
      <a href="https://www.youtube.com/watch?v=HqKgcVJlu6E" target="_blank">
        <img src="https://img.youtube.com/vi/HqKgcVJlu6E/maxresdefault.jpg" alt="Sinestesia" style="max-width: 100%; height: auto; border-radius: 8px;">
      </a>
      <p><strong><a href="https://www.youtube.com/watch?v=HqKgcVJlu6E" target="_blank">Sinestesia</a></strong></p>
    </td>
    <td style="text-align: center; padding: 10px;">
      <a href="https://youtu.be/Ut4zZMRd_cc" target="_blank">
        <img src="https://img.youtube.com/vi/Ut4zZMRd_cc/maxresdefault.jpg" alt="Albedo" style="max-width: 100%; height: auto; border-radius: 8px;">
      </a>
      <p><strong><a href="https://youtu.be/Ut4zZMRd_cc" target="_blank">Albedo</a></strong></p>
    </td>
    <td style="text-align: center; padding: 10px;">
      <a href="https://youtu.be/LwdEHEPYqjg" target="_blank">
        <img src="https://img.youtube.com/vi/LwdEHEPYqjg/maxresdefault.jpg" alt="Sosiego" style="max-width: 100%; height: auto; border-radius: 8px;">
      </a>
      <p><strong><a href="https://youtu.be/LwdEHEPYqjg" target="_blank">Sosiego</a></strong></p>
    </td>
  </tr>
  <tr>
    <td style="text-align: center; padding: 10px;">
      <a href="https://www.youtube.com/watch?v=O1qz4I04cRE" target="_blank">
        <img src="https://img.youtube.com/vi/O1qz4I04cRE/maxresdefault.jpg" alt="Zozobra" style="max-width: 100%; height: auto; border-radius: 8px;">
      </a>
      <p><strong><a href="https://www.youtube.com/watch?v=O1qz4I04cRE" target="_blank">Zozobra</a></strong></p>
    </td>
    <td style="text-align: center; padding: 10px;">
      <a href="https://www.youtube.com/watch?v=D68Kswu17kI" target="_blank">
        <img src="https://img.youtube.com/vi/D68Kswu17kI/maxresdefault.jpg" alt="Anhedonia" style="max-width: 100%; height: auto; border-radius: 8px;">
      </a>
      <p><strong><a href="https://www.youtube.com/watch?v=D68Kswu17kI" target="_blank">Anhedonia</a></strong></p>
    </td>
    <td style="text-align: center; padding: 10px;">
      <a href="https://youtu.be/u_PhKfNZNbU" target="_blank">
        <img src="https://img.youtube.com/vi/u_PhKfNZNbU/maxresdefault.jpg" alt="Anhelo" style="max-width: 100%; height: auto; border-radius: 8px;">
      </a>
      <p><strong><a href="https://youtu.be/u_PhKfNZNbU" target="_blank">Anhelo</a></strong></p>
    </td>
  </tr>
</table>
