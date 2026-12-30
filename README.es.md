# Noesis Studio

> [Read this README in English](README.md)

**Hydra music recorder** (Noesis Studio) es un estudio 100 % estático que
convierte tu música en visuales Hydra audiorreactivos y graba audio + vídeo
sincronizados en el navegador.

- **Studio:** https://agarnung.github.io/noesis-studio/studio.html
- **Landing:** https://agarnung.github.io/noesis-studio/
- **Legal:** https://agarnung.github.io/noesis-studio/legal.html
- **Repositorio:** https://github.com/agarnung/noesis-studio

<a href="https://www.buymeacoffee.com/agarnung"><img src="https://img.shields.io/badge/Buy%20me%20a%20coffee-agarnung-FFDD00?style=for-the-badge&logo=buy-me-a-coffee&logoColor=black" alt="Buy me a coffee" height="28"></a>

![Noesis Studio](assets/noesis-studio.png)

**Noesis Studio** analiza una pista con CQT, wavelets, onsets, tempo y tonalidad,
y mueve 75 escenas Hydra en tiempo real. Carga un archivo de audio o usa el
micrófono, ajusta el motor, edita el patch Hydra en vivo y graba audio + vídeo
sincronizados en WebM, todo localmente en tu navegador.

La demo no incluye audio. Todo ocurre en el cliente: sin backend, sin registro y sin
subir tu audio. Hydra se carga desde un CDN público, así que hace falta conexión a
Internet. El micrófono y la grabación necesitan Chrome/Chromium con WebGL2 sobre
HTTPS.

## Así se ve

| Biblioteca de escenas | Aurora |
|---|---|
| ![Biblioteca de escenas](docs/screenshots/studio-scenes.png) | ![Aurora](docs/screenshots/studio-aurora.png) |
| **Esfera ameba** | **Eye in the sky** |
| ![Esfera ameba](docs/screenshots/studio-esfera-ameba.png) | ![Eye in the sky](docs/screenshots/studio-eye-in-the-sky.png) |
| **Sinestesia** | **Zozobra** |
| ![Sinestesia](docs/screenshots/studio-sinestesia.png) | ![Zozobra](docs/screenshots/studio-zozobra.png) |
| **HUD** | **Editor** |
| ![HUD](docs/screenshots/studio-hud.png) | ![Editor](docs/screenshots/studio-editor.png) |
| **Pantalla completa** | **Panel de audio** |
| ![Pantalla completa](docs/screenshots/studio-fullscreen.png) | ![Panel de audio](docs/screenshots/studio-audio-compact.png) |

## Lo más destacado

- **75 escenas Hydra en 8 carpetas**: básicas, ritmo, esferas, canciones,
  completas, shaders GLSL, geometría y texturas, con previews animadas WebP.
- **CQT + wavelets**: resolución musical en graves con CQT, transitorios con DWT
  Haar y textura con CWT Morlet.
- **Onsets, tempo y tonalidad**: kick, snare, hat, voz, BPM, croma y tonalidad
  estimada, con histeresis y suavizado.
- **6 presets de motor**: Equilibrado, Punch, Subgraves, Graves, Agudos y Brillo,
  con foco de bandas y AGC.
- **Editor en vivo y HUD**: aplica código Hydra, ajusta parámetros, importa/exporta
  patches y mira beat, BPM, croma y tonalidad.
- **Onsets por clic**: el clic izquierdo puede sustituir a las bandas y onsets del
  audio para actuar en directo. El audio sigue sonando y la opción se recuerda.
- **Grabación sincronizada**: canvas + pista de audio en un único WebM VP9/Opus.
- **Pantalla completa**: oculta toda la interfaz y llena el navegador con la escena.
- **Rendimiento adaptativo**: escala de render, auto calidad y DSP en un Web Worker.
- **Interfaz ES/EN**: español e inglés, con el idioma recordado.

## Requisitos

| Componente | Mínimo | Recomendado |
|---|---|---|
| Navegador | Chrome/Chromium | Chrome/Chromium con WebGL2 |
| GPU | Integrada | Dedicada o integrada reciente |
| CPU | 2 núcleos | 4 núcleos |
| RAM | 4 GB | 8 GB |
| Disco | 1 GB | 5 GB |
| Audio | Salida del sistema | Interfaz de audio o micrófono |

## Inicio rápido

```bash
./start.sh studio   # http://localhost:8124/studio.html
./start.sh live     # http://localhost:8123/live.html
./start.sh          # modo grabación clásico
```

Abrir una escena concreta:

```text
http://localhost:8124/studio.html?scene=sinestesia&audio=sinestesia.wav
```

No hace falta compilar nada. La app es HTML, CSS y JavaScript sin paso de build.

## Comandos

```bash
npm test                    # tests unitarios del motor
npm run test:ui             # e2e de UI (modal, pantalla completa, atajos, persistencia)
npm run scenes              # regenerar scenes/index.json
npm run previews            # regenerar previews animadas WebP (ffmpeg)
npm run reactivity          # comprobar que todas las escenas reaccionan al audio
npm run backtest            # informe de regresión con Last Window
npm run benchmark:scenes    # benchmark de escenas con Demucs + Chrome headless
npm run fps                 # medición de FPS en escenas pesadas
```

Algunas herramientas usan Chrome/Chromium:

```bash
CHROME_PATH=/usr/bin/google-chrome npm run test:ui
```

## Biblioteca de escenas

| Carpeta | Contenido | Escenas |
|---|---|---|
| `basics/` | ruido, osciladores, gradientes, formas, Voronoi y clásicos | 18 |
| `rhythm/` | kick, bajo, onset, espectro y pulsos suaves | 7 |
| `spheres/` | esferas 3D y Zozobra | 3 |
| `songs/` | patches de las canciones originales | 11 |
| `complete/` | CQT, wavelets, croma, tempo, sinestesia y bloom | 6 |
| `shaders/` | GLSL: plasma, túnel, Julia, metaballs, FBM, semitono, Mandelbrot, raymarch, kaleido y Voronoi | 10 |
| `geometry/` | rejilla hexagonal, muaré, estrellas, tesseracto, retícula, espiral, concéntricos, tablero, triángulos y malla | 10 |
| `textures/` | células, coral, venas, musgo, fluido, scanlines, RGB shift, glitch, VHS y estela | 10 |

| Oscilador | Pulso | Croma |
|---|---|---|
| ![Oscilador](docs/previews/b02-osc.webp) | ![Pulso](docs/previews/r01-pulse.webp) | ![Croma](docs/previews/c02-chroma.webp) |
| **Esfera** | **Sinestesia** | **Noesis** |
| ![Esfera](docs/previews/esfera.webp) | ![Sinestesia](docs/previews/sinestesia.webp) | ![Noesis](docs/previews/noesis.webp) |

## Grabación y entrada en vivo

- **Grabación del Studio**: captura el canvas y la pista de audio en un único
  WebM. No hace falta mezclarlos después.
- **Modo clásico** (`index.html`): graba solo el canvas. Sigue disponible por
  compatibilidad.
- **Entrada en vivo** (`live.html`): captura micrófono o audio del sistema. Usa el
  analizador compartido y el patch Hydra en vivo.
- **Onsets por clic**: permiten mover la escena con el botón izquierdo durante una
  actuación.

## Vídeos

| Sinestesia | Zozobra | Anhedonia |
|---|---|---|
| [![Sinestesia](https://img.youtube.com/vi/HqKgcVJlu6E/maxresdefault.jpg)](https://www.youtube.com/watch?v=HqKgcVJlu6E) | [![Zozobra](https://img.youtube.com/vi/O1qz4I04cRE/maxresdefault.jpg)](https://www.youtube.com/watch?v=O1qz4I04cRE) | [![Anhedonia](https://img.youtube.com/vi/D68Kswu17kI/maxresdefault.jpg)](https://www.youtube.com/watch?v=D68Kswu17kI) |
| **Albedo** | **Sosiego** | **Anhelo** |
| [![Albedo](https://img.youtube.com/vi/Ut4zZMRd_cc/maxresdefault.jpg)](https://youtu.be/Ut4zZMRd_cc) | [![Sosiego](https://img.youtube.com/vi/LwdEHEPYqjg/maxresdefault.jpg)](https://youtu.be/LwdEHEPYqjg) | [![Anhelo](https://img.youtube.com/vi/u_PhKfNZNbU/maxresdefault.jpg)](https://youtu.be/u_PhKfNZNbU) |

Más vídeos en [YouTube](https://www.youtube.com/@agarnungm) y en el
[post del proyecto](https://agarnung.github.io/blog/hydra).

## Estructura del proyecto

```text
.
├── studio.html          # estudio unificado
├── live.html            # entrada de micrófono en vivo
├── index.html           # modo de grabación clásico
├── legal.html           # licencias, privacidad y términos
├── site/index.html      # landing
├── src/                 # motor de audio, DSP, runtime de escenas y UI
├── scenes/              # 75 escenas JSON en 8 carpetas
├── patches/             # patches Hydra
├── docs/                # previews, capturas y arquitectura
├── tools/               # tests, capturas y benchmarks
├── video-edit/          # generadores de vídeo demo y promocional
└── i18n.js              # traducciones de interfaz ES/EN
```

## Tecnologías

- **Hydra Synth** para los visuales.
- **Web Audio API** para análisis, micrófono y grabación.
- **WebGL2** para el render.
- **Web Worker** para DSP sin bloquear el render.
- **MediaRecorder** para WebM VP9/Opus.
- **Node.js test runner** para los tests del motor.
- **Chrome headless** para e2e de UI, reactividad y benchmarks.
- **ffmpeg** para previews y generación de vídeo.

## GitHub Pages

El workflow `.github/workflows/pages.yml` monta `_site/` con la landing, el
Studio, el modo live, el modo clásico, la página legal y los assets. Configura
**Settings → Pages → Source: GitHub Actions**. La web publicada es
https://agarnung.github.io/noesis-studio/.

## Documentación

- [Arquitectura](docs/ARCHITECTURE.md)
- [Generador de vídeo](video-edit/README.md)
- [Legal y términos](legal.html)

Los informes de backtest, benchmark y rendimiento se generan localmente con los
comandos anteriores y no se versionan.

## Licencia

El código de este repositorio se distribuye bajo
[GPL-3.0](https://www.gnu.org/licenses/gpl-3.0.html), salvo que un archivo
indique otra cosa.

Hydra es un proyecto de [Olivia Jack](https://hydra.ojack.xyz/) y se distribuye
bajo [AGPL-3.0](https://www.gnu.org/licenses/agpl-3.0.html). Los patches de
terceros conservan sus licencias originales; por ejemplo, `patch10.js` y `patch11.js`
son CC BY-NC-SA 4.0.

## Autor

**Alejandro Garnung Menéndez** ([agarnung](https://github.com/agarnung))

- [GitHub](https://github.com/agarnung)
- [YouTube](https://www.youtube.com/@agarnungm)
- [Buy Me a Coffee](https://www.buymeacoffee.com/agarnung)
- [Web del proyecto](https://agarnung.github.io/blog/hydra)
