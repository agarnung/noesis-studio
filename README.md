# Noesis Studio

> [Leer este README en español](README.es.md)

**Hydra music recorder** (Noesis Studio) is a 100% static studio that turns your
music into audio-reactive Hydra visuals and records synchronized audio + video in the
browser.

- **Studio:** https://agarnung.github.io/noesis-studio/studio.html
- **Landing:** https://agarnung.github.io/noesis-studio/
- **Legal:** https://agarnung.github.io/noesis-studio/legal.html
- **Repository:** https://github.com/agarnung/noesis-studio

<a href="https://www.buymeacoffee.com/agarnung"><img src="https://img.shields.io/badge/Buy%20me%20a%20coffee-agarnung-FFDD00?style=for-the-badge&logo=buy-me-a-coffee&logoColor=black" alt="Buy me a coffee" height="28"></a>

![Noesis Studio](assets/noesis-studio.png)

**Noesis Studio** analyzes a track with CQT, wavelets, onsets, tempo and key, and
drives 75 Hydra scenes in real time. Load an audio file or use the microphone,
tweak the engine, edit the Hydra patch live, and record synchronized audio + video
to WebM — all locally in your browser.

The demo does not include audio. Everything runs client-side: no backend, no sign-up and
no audio uploads. Hydra is loaded from a public CDN, so an Internet connection is
required. Microphone and recording need Chrome/Chromium with WebGL2 over HTTPS.

## What it looks like

| Scene library | Aurora |
|---|---|
| ![Scene library](docs/screenshots/studio-scenes.png) | ![Aurora](docs/screenshots/studio-aurora.png) |
| **Esfera ameba** | **Eye in the sky** |
| ![Esfera ameba](docs/screenshots/studio-esfera-ameba.png) | ![Eye in the sky](docs/screenshots/studio-eye-in-the-sky.png) |
| **Sinestesia** | **Zozobra** |
| ![Sinestesia](docs/screenshots/studio-sinestesia.png) | ![Zozobra](docs/screenshots/studio-zozobra.png) |
| **HUD** | **Editor** |
| ![HUD](docs/screenshots/studio-hud.png) | ![Editor](docs/screenshots/studio-editor.png) |
| **Fullscreen** | **Audio panel** |
| ![Fullscreen](docs/screenshots/studio-fullscreen.png) | ![Audio panel](docs/screenshots/studio-audio-compact.png) |

## Highlights

- **75 Hydra scenes in 8 folders**: basics, rhythm, spheres, songs, complete,
  GLSL shaders, geometry and textures, with animated WebP previews.
- **CQT + wavelets**: musical bass resolution with CQT, transients with Haar DWT
  and texture with Morlet CWT.
- **Onsets, tempo and key**: kick, snare, hat, voice, BPM, chroma and estimated
  key, with hysteresis and smoothing.
- **6 engine presets**: Balanced, Punch, Sub-bass, Bass, Treble and Bright, with
  band focus and AGC.
- **Live editor and HUD**: apply Hydra code, adjust parameters, import/export
  patches, and watch beat, BPM, chroma and key.
- **Click onsets**: the left click can replace audio bands and onsets for live
  performance. The audio keeps playing and the setting is remembered.
- **Synchronized recording**: canvas + audio track in one WebM VP9/Opus.
- **Fullscreen mode**: hide the whole UI and fill the browser with the scene.
- **Adaptive performance**: render scale, auto quality and DSP in a Web Worker.
- **ES/EN interface**: Spanish and English, with the language remembered.

## Requirements

| Component | Minimum | Recommended |
|---|---|---|
| Browser | Chrome/Chromium | Chrome/Chromium with WebGL2 |
| GPU | Integrated | Dedicated or recent integrated |
| CPU | 2 cores | 4 cores |
| RAM | 4 GB | 8 GB |
| Disk | 1 GB | 5 GB |
| Audio | System output | Audio interface or microphone |

## Quick start

```bash
./start.sh studio   # http://localhost:8124/studio.html
./start.sh live     # http://localhost:8123/live.html
./start.sh          # classic recording mode
```

Open a specific scene:

```text
http://localhost:8124/studio.html?scene=sinestesia&audio=sinestesia.wav
```

No build step is required. The app is plain HTML, CSS and JavaScript.

## Commands

```bash
npm test                    # engine unit tests
npm run test:ui             # UI e2e (modal, fullscreen, shortcuts, persistence)
npm run scenes              # regenerate scenes/index.json
npm run previews            # regenerate animated WebP previews (ffmpeg)
npm run reactivity          # check that every scene reacts to audio
npm run backtest            # Last Window regression report
npm run benchmark:scenes    # Demucs + headless Chrome scene benchmark
npm run fps                 # heavy-scene FPS measurement
```

Some tools use Chrome/Chromium:

```bash
CHROME_PATH=/usr/bin/google-chrome npm run test:ui
```

## Scene library

| Folder | Contents | Scenes |
|---|---|---|
| `basics/` | noise, oscillators, gradients, shapes, Voronoi and classics | 18 |
| `rhythm/` | kick, bass, onset, spectrum and soft pulses | 7 |
| `spheres/` | 3D spheres and Zozobra | 3 |
| `songs/` | original song patches | 11 |
| `complete/` | CQT, wavelets, chroma, tempo, synesthesia and bloom | 6 |
| `shaders/` | GLSL: plasma, tunnel, Julia, metaballs, FBM, halftone, Mandelbrot, raymarch, kaleido and Voronoi | 10 |
| `geometry/` | hex grid, moiré, stars, tesseract, lattice, spiral, concentric, checker, triangles and wireframe | 10 |
| `textures/` | cells, coral, veins, moss, fluid, scanlines, RGB shift, glitch, VHS and ghost | 10 |

| Oscillator | Pulse | Chroma |
|---|---|---|
| ![Oscillator](docs/previews/b02-osc.webp) | ![Pulse](docs/previews/r01-pulse.webp) | ![Chroma](docs/previews/c02-chroma.webp) |
| **Sphere** | **Sinestesia** | **Noesis** |
| ![Sphere](docs/previews/esfera.webp) | ![Sinestesia](docs/previews/sinestesia.webp) | ![Noesis](docs/previews/noesis.webp) |

## Recording and live input

- **Studio recording** captures the canvas and the audio track in a single WebM
  file. No separate muxing step is required.
- **Classic mode** (`index.html`) records the canvas only. It remains available
  for compatibility.
- **Live input** (`live.html`) captures microphone or system audio. It uses the
  shared analyser and the live Hydra patch.
- **Click onsets** let you drive the scene with the left mouse button during a
  performance.

## Videos

| Sinestesia | Zozobra | Anhedonia |
|---|---|---|
| [![Sinestesia](https://img.youtube.com/vi/HqKgcVJlu6E/maxresdefault.jpg)](https://www.youtube.com/watch?v=HqKgcVJlu6E) | [![Zozobra](https://img.youtube.com/vi/O1qz4I04cRE/maxresdefault.jpg)](https://www.youtube.com/watch?v=O1qz4I04cRE) | [![Anhedonia](https://img.youtube.com/vi/D68Kswu17kI/maxresdefault.jpg)](https://www.youtube.com/watch?v=D68Kswu17kI) |
| **Albedo** | **Sosiego** | **Anhelo** |
| [![Albedo](https://img.youtube.com/vi/Ut4zZMRd_cc/maxresdefault.jpg)](https://youtu.be/Ut4zZMRd_cc) | [![Sosiego](https://img.youtube.com/vi/LwdEHEPYqjg/maxresdefault.jpg)](https://youtu.be/LwdEHEPYqjg) | [![Anhelo](https://img.youtube.com/vi/u_PhKfNZNbU/maxresdefault.jpg)](https://youtu.be/u_PhKfNZNbU) |

More videos on [YouTube](https://www.youtube.com/@agarnungm) and in the
[project post](https://agarnung.github.io/blog/hydra).

## Project structure

```text
.
├── studio.html          # unified studio
├── live.html            # live microphone input
├── index.html           # classic recording mode
├── legal.html           # licenses, privacy and terms
├── site/index.html      # landing page
├── src/                 # audio engine, DSP, scene runtime and UI
├── scenes/              # 75 scene JSON files in 8 folders
├── patches/             # Hydra patches
├── docs/                # previews, screenshots and architecture
├── tools/               # tests, captures and benchmarks
├── video-edit/          # demo and promo video generators
└── i18n.js              # ES/EN interface translations
```

## Tech stack

- **Hydra Synth** for the visuals.
- **Web Audio API** for analysis, microphone input and recording.
- **WebGL2** for rendering.
- **Web Worker** for DSP without blocking the render loop.
- **MediaRecorder** for WebM VP9/Opus.
- **Node.js test runner** for the engine tests.
- **Headless Chrome** for UI e2e, reactivity and benchmarks.
- **ffmpeg** for previews and video generation.

## GitHub Pages

The workflow `.github/workflows/pages.yml` assembles `_site/` with the landing,
Studio, live mode, classic mode, legal page and assets. Set **Settings → Pages →
Source: GitHub Actions**. The published site is
https://agarnung.github.io/noesis-studio/.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Video generator](video-edit/README.md)
- [Legal and terms](legal.html)

Backtest, benchmark and performance reports are generated locally with the commands
above and are not versioned.

## License

The code in this repository is distributed under
[GPL-3.0](https://www.gnu.org/licenses/gpl-3.0.html), unless a file says
otherwise.

Hydra is a project by [Olivia Jack](https://hydra.ojack.xyz/) and is distributed
under [AGPL-3.0](https://www.gnu.org/licenses/agpl-3.0.html). Third-party patches
keep their original licenses; for example, `patch10.js` and `patch11.js` are
CC BY-NC-SA 4.0.

## Author

**Alejandro Garnung Menéndez** ([agarnung](https://github.com/agarnung))

- [GitHub](https://github.com/agarnung)
- [YouTube](https://www.youtube.com/@agarnungm)
- [Buy Me a Coffee](https://www.buymeacoffee.com/agarnung)
- [Project website](https://agarnung.github.io/blog/hydra)
