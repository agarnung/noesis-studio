#!/usr/bin/env python3
"""Monta un vídeo promocional corto de Hydra Music Recorder.

Usa capturas reales del Studio y del canvas, narración TTS y ffmpeg. El vídeo
largo sigue en build_video.py; este script genera un corte de 60-75 s para YouTube,
Reddit, Mastodon y LinkedIn.

    python3 build_promo.py --force
    python3 build_promo.py --force --output hydra-promo.mp4
"""
from __future__ import annotations

import argparse
import asyncio
import subprocess
import textwrap
from pathlib import Path

import edge_tts
from playwright.sync_api import sync_playwright

from build_video import CSS, HTML, slide_markup

ROOT = Path(__file__).resolve().parent
APP = ROOT.parent
ASSETS = APP / "docs" / "promo"
WORK = ROOT / "promo"
AUDIO = WORK / "audio"
SHOTS = WORK / "shots"
CLIPS = WORK / "clips"
CONCAT = WORK / "concat.txt"
HTML_FILE = ROOT / "promo-slides.html"
DEFAULT_OUTPUT = ROOT / "hydra-promo.mp4"
DEFAULT_SRT = ROOT / "hydra-promo.srt"
VOICE = "es-MX-JorgeNeural"
RATE = "-4%"
PITCH = "-4Hz"
FPS = 30
WIDTH = 1920
HEIGHT = 1080

PROMO_SLIDES = [
    dict(
        id="p01", kicker="HYDRA MUSIC RECORDER", title="Tu música se ve",
        mode="cover",
        body='''
        <div class="cover-copy">
          <div class="eyebrow">NOESIS STUDIO</div>
          <h1>Tu música, convertida en visuales que reaccionan.</h1>
          <p class="lead">75 escenas Hydra, motor con CQT + wavelets y grabación audio + vídeo en el navegador.</p>
          <div class="chips">
            <span>75 escenas</span><span>CQT + wavelets</span><span>Micrófono</span><span>WebM</span>
          </div>
          <p class="tiny">Sin backend · sin registro · GPL-3.0</p>
        </div>
        <figure class="cover-shot"><img src="../docs/promo/studio-hero.png" alt=""></figure>
        ''',
        narr="Esto es Hydra Music Recorder: sube una canción y obtén visuales que siguen el bajo, los golpes y el tempo. Todo en el navegador, sin backend.",
    ),
    dict(
        id="p02", kicker="EL PROBLEMA", title="Un visualizador genérico no reacciona",
        body='''
        <div>
          <div class="eyebrow">LO QUE FALLA</div>
          <h2>Barras de espectro, vídeos pregrabados, nada que controlar.</h2>
          <p class="lead">Los visualizadores suelen ser vídeos o plantillas. Hydra es increíble para visuales en vivo, pero su reactividad de audio es limitada.</p>
          <div class="three">
            <div class="card"><span class="tag">01</span><h3>Pregrabado</h3><p>El visual no cambia con tu canción.</p></div>
            <div class="card"><span class="tag">02</span><h3>Genérico</h3><p>El mismo espectro para todo el mundo.</p></div>
            <div class="card"><span class="tag">03</span><h3>Sin control</h3><p>No puedes editar la escena ni el motor.</p></div>
          </div>
        </div>
        ''',
        narr="Un visualizador normal es un vídeo o una plantilla. No sigue tu canción de verdad. Y la reactividad de audio de Hydra es limitada.",
    ),
    dict(
        id="p03", kicker="EL PRODUCTO", title="Un motor, 75 escenas y un editor",
        image="../docs/promo/studio-scenes.png", mode="split",
        body='''
        <div>
          <div class="eyebrow">HYDRA MUSIC RECORDER</div>
          <h2>Todo en una página.</h2>
          <p class="lead">Motor, biblioteca de escenas y estudio comparten el mismo estado de audio.</p>
          <ul class="clean">
            <li>75 escenas Hydra en 8 carpetas con previews.</li>
            <li>6 presets de motor y editor de escenas.</li>
            <li>HUD con beat, BPM, croma y tonalidad.</li>
            <li>Micrófono en vivo y grabación WebM.</li>
          </ul>
        </div>
        <figure class="shot"><img src="../docs/promo/studio-scenes.png" alt=""><figcaption>La biblioteca de escenas.</figcaption></figure>
        ''',
        narr="Hydra Music Recorder une motor, 75 escenas y estudio. Todo comparte el mismo estado de audio y la misma interpretación del sonido.",
    ),
    dict(
        id="p04", kicker="EL MOTOR", title="CQT + wavelets + onsets",
        image="../docs/promo/studio-audio.png", mode="split-rev",
        body='''
        <figure class="shot"><img src="../docs/promo/studio-audio.png" alt=""><figcaption>Panel de audio, motor y presets.</figcaption></figure>
        <div>
          <div class="eyebrow">NOESIS ENGINE</div>
          <h2>Medir mejor para mover mejor.</h2>
          <p class="lead">FFT, CQT, DWT Haar, CWT Morlet, YIN, onsets, tempo y croma en un Web Worker.</p>
          <pre class="formula">audio → analyser → FeatureExtractor
       → worker → ENGINE + impulse
       → Hydra</pre>
          <p class="tiny">El DSP no compite con el render y hay fallback al hilo principal.</p>
        </div>
        ''',
        narr="El motor usa FFT, CQT, wavelets, onsets, tempo y croma en un Web Worker. Así el render de Hydra no se queda sin frames.",
    ),
    dict(
        id="p05", kicker="SINESTESIA", title="El bajo mueve la escena",
        image="../docs/promo/sinestesia-still.png", mode="split",
        body='''
        <div>
          <div class="eyebrow">75 ESCENAS</div>
          <h2>No es un espectro: es el bajo.</h2>
          <p class="lead">Sinestesia usa CQT, onsets y feedback. El resultado cambia con la cancion, no con una plantilla.</p>
          <ul class="clean">
            <li>Básicas, ritmo, esferas y canciones.</li>
            <li>Completas, shaders GLSL, geometría y texturas.</li>
            <li>6 presets: Equilibrado, Punch, Subgraves, Graves, Agudos y Brillo.</li>
          </ul>
        </div>
        <figure class="shot"><img src="../docs/promo/sinestesia-still.png" alt=""><figcaption>Sinestesia con audio real.</figcaption></figure>
        ''',
        narr="Sinestesia usa CQT, onsets y feedback: el bajo mueve la escena. Elige entre 75 escenas y 6 presets.",
    ),
    dict(
        id="p06", kicker="EDITOR", title="El código y los parámetros, en vivo",
        image="../docs/promo/studio-editor.png", mode="split-rev",
        body='''
        <figure class="shot"><img src="../docs/promo/studio-editor.png" alt=""><figcaption>Editor de escenas y parámetros.</figcaption></figure>
        <div>
          <div class="eyebrow">CONTROL</div>
          <h2>Tu escena, tus reglas.</h2>
          <p class="lead">Aplica código Hydra, ajusta parámetros y guarda o importa el patch como JSON.</p>
          <ul class="clean">
            <li>Editor con aplicar, recargar e importar/exportar.</li>
            <li>Parámetros por escena y atajos de teclado.</li>
            <li>HUD con bandas, onset, pitch, croma y tonalidad.</li>
          </ul>
        </div>
        ''',
        narr="El editor te deja aplicar código Hydra, ajustar parámetros e importar o exportar el patch. La escena es tuya.",
    ),
    dict(
        id="p07", kicker="MICRÓFONO", title="Tu instrumento, tus visuales",
        image="../docs/promo/studio-hero.png", mode="split",
        body='''
        <div>
          <div class="eyebrow">EN VIVO</div>
          <h2>Activa el micrófono y toca.</h2>
          <p class="lead">La entrada en vivo usa supresión de ruido, compresor y highpass para que el ruido de sala no dispare la escena.</p>
          <ul class="clean">
            <li>Guitarra, voz o instrumento.</li>
            <li>Ideal para ensayos y conciertos.</li>
            <li>Onsets por clic si el audio no llega.</li>
          </ul>
        </div>
        <figure class="shot"><img src="../docs/promo/studio-hero.png" alt=""><figcaption>Modo micrófono en vivo.</figcaption></figure>
        ''',
        narr="Activa el micrófono y toca. La entrada en vivo filtra el ruido y responde a tu instrumento. Si el audio no llega, usa los onsets por clic.",
    ),
    dict(
        id="p08", kicker="GRABACIÓN", title="Audio + vídeo, sin OBS",
        image="../docs/promo/studio-full.png", mode="split-rev",
        body='''
        <figure class="shot"><img src="../docs/promo/studio-full.png" alt=""><figcaption>Grabación sincronizada en el navegador.</figcaption></figure>
        <div>
          <div class="eyebrow">WEBM VP9/OPUS</div>
          <h2>Un botón. Un archivo.</h2>
          <p class="lead">Graba el canvas y la pista de audio del motor en un solo WebM. Sin OBS, sin plugins y sin backend.</p>
          <ul class="clean">
            <li>VP9/Opus con pista de audio y vídeo.</li>
            <li>Pantalla completa para conciertos.</li>
            <li>Descarga directa en tu equipo.</li>
          </ul>
        </div>
        ''',
        narr="Graba el canvas y el audio en un solo WebM, con VP9 y Opus. Sin OBS, sin plugins y sin backend.",
    ),
    dict(
        id="p09", kicker="PRIVACIDAD", title="Sin backend, sin registro, sin subidas",
        image="../docs/promo/studio-hud.png", mode="split",
        body='''
        <div>
          <div class="eyebrow">TODO LOCAL</div>
          <h2>Tu audio no sale de tu equipo.</h2>
          <p class="lead">No hay cuentas ni servidor. El micrófono se procesa en el navegador y las grabaciones se descargan en tu equipo.</p>
          <ul class="clean">
            <li>Hydra se carga desde un CDN público.</li>
            <li>Sin cookies propias ni analítica invasiva.</li>
            <li>Código abierto (GPL-3.0).</li>
          </ul>
        </div>
        <figure class="shot"><img src="../docs/promo/studio-hud.png" alt=""><figcaption>HUD con beat, BPM, croma y tonalidad.</figcaption></figure>
        ''',
        narr="Tu audio no sale de tu equipo: el micrófono se procesa en el navegador y las grabaciones se descargan. Sin cuentas ni subidas.",
    ),
    dict(
        id="p10", kicker="PRUÉBALO", title="Tu canción. Tus visuales.",
        image="../docs/promo/zozobra-still.png", mode="cover",
        body='''
        <div class="cover-copy">
          <div class="eyebrow">HYDRA MUSIC RECORDER</div>
          <h1>Tu canción. Tus visuales.</h1>
          <p class="lead">75 escenas, 6 presets y grabación audio + vídeo en el navegador.</p>
          <div class="chips">
            <span>GPL-3.0</span><span>Sin backend</span><span>Sin registro</span><span>Hecho con Hydra</span>
          </div>
          <p class="tiny">agarnung.github.io/hydra-music-recorder/studio.html</p>
        </div>
        <figure class="cover-shot"><img src="../docs/promo/zozobra-still.png" alt=""></figure>
        ''',
        narr="Pruébalo con tu canción: 75 escenas, 6 presets y grabación en el navegador. Sin backend ni registro.",
    ),
]


def run(args: list[str]) -> None:
    print("+", " ".join(str(a) for a in args))
    subprocess.run([str(a) for a in args], check=True)


def duration(path: Path) -> float:
    result = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "default=nw=1:nk=1", str(path)],
        capture_output=True, text=True, check=True,
    )
    return float(result.stdout.strip())


def build_html() -> None:
    slides = "\n".join(
        slide_markup(slide, index, len(PROMO_SLIDES))
        for index, slide in enumerate(PROMO_SLIDES)
    )
    html = HTML.replace("%%CSS%%", CSS).replace("%%SLIDES%%", slides)
    WORK.mkdir(parents=True, exist_ok=True)
    HTML_FILE.write_text(html, encoding="utf-8")


async def generate_audio(slide: dict) -> None:
    path = AUDIO / f"{slide['id']}.mp3"
    communicate = edge_tts.Communicate(slide["narr"], VOICE, rate=RATE, pitch=PITCH)
    await communicate.save(str(path))


def ensure_audio(force: bool) -> float:
    AUDIO.mkdir(parents=True, exist_ok=True)
    total = 0.0
    for slide in PROMO_SLIDES:
        path = AUDIO / f"{slide['id']}.mp3"
        if force or not path.exists() or path.stat().st_size < 1000:
            asyncio.run(generate_audio(slide))
        slide["audio_dur"] = duration(path)
        slide["dur"] = round(slide["audio_dur"] + 0.55, 3)
        total += slide["dur"]
        print(f"audio {slide['id']} {slide['audio_dur']:.2f}s")
    print(f"total {total:.2f}s")
    return total


def capture_slides() -> None:
    SHOTS.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path="/usr/bin/google-chrome",
            headless=True,
            args=["--no-sandbox", "--disable-gpu"],
        )
        page = browser.new_page(viewport={"width": WIDTH, "height": HEIGHT})
        page.goto(f"file://{HTML_FILE}", wait_until="load")
        page.wait_for_timeout(500)
        for index, slide in enumerate(PROMO_SLIDES):
            page.evaluate(f"showSlide({index})")
            page.wait_for_timeout(300)
            page.screenshot(path=str(SHOTS / f"{slide['id']}.png"))
            print(f"shot {slide['id']}")
        browser.close()


def make_clip(slide: dict) -> None:
    image = SHOTS / f"{slide['id']}.png"
    audio = AUDIO / f"{slide['id']}.mp3"
    output = CLIPS / f"{slide['id']}.mp4"
    dur = slide["dur"]
    frames = max(1, round(dur * FPS))
    run([
        "ffmpeg", "-y",
        "-loop", "1", "-framerate", str(FPS), "-i", image,
        "-i", audio,
        "-t", f"{dur:.3f}",
        "-filter_complex",
        (
            "[0:v]scale=3840:2160:force_original_aspect_ratio=decrease,"
            "pad=3840:2160:(ow-iw)/2:(oh-ih)/2:color=0x08090d,"
            f"zoompan=z='min(1+0.035*on/{frames},1.035)'"
            ":x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'"
            f":d=1:s={WIDTH}x{HEIGHT}:fps={FPS},"
            f"fade=t=in:st=0:d=0.35,fade=t=out:st={max(0, dur - 0.45):.3f}:d=0.45,"
            "format=yuv420p[v]"
        ),
        "-map", "[v]", "-map", "1:a",
        "-c:v", "libx264", "-preset", "medium", "-crf", "20",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
        "-r", str(FPS), "-fps_mode", "cfr", "-shortest", output,
    ])


def build_clips() -> None:
    CLIPS.mkdir(parents=True, exist_ok=True)
    for slide in PROMO_SLIDES:
        make_clip(slide)
    CONCAT.write_text(
        "\n".join(f"file '{CLIPS / (slide['id'] + '.mp4')}'" for slide in PROMO_SLIDES) + "\n",
        encoding="utf-8",
    )
    run([
        "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", CONCAT,
        "-c:v", "libx264", "-preset", "medium", "-crf", "19",
        "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k",
        "-ar", "48000", "-ac", "2", WORK / "concat.mp4",
    ])


def add_room_tone() -> None:
    total = sum(slide["dur"] for slide in PROMO_SLIDES)
    run([
        "ffmpeg", "-y",
        "-i", WORK / "concat.mp4",
        "-f", "lavfi", "-t", f"{total}",
        "-i", "anoisesrc=color=brown:amplitude=0.0007",
        "-filter_complex",
        "[1:a]lowpass=f=320[room];[0:a][room]amix=inputs=2:duration=first:weights='1 0.05'[a]",
        "-map", "0:v", "-map", "[a]",
        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
        "-ar", "48000", "-ac", "2", "-shortest", "-t", f"{total}",
        "-movflags", "+faststart", DEFAULT_OUTPUT,
    ])


def timestamp(seconds: float) -> str:
    milliseconds = round(seconds * 1000)
    hours, remainder = divmod(milliseconds, 3600000)
    minutes, remainder = divmod(remainder, 60000)
    whole, milliseconds = divmod(remainder, 1000)
    return f"{hours:02d}:{minutes:02d}:{whole:02d},{milliseconds:03d}"


def write_subtitles() -> None:
    entries = []
    cursor = 0.0
    for slide in PROMO_SLIDES:
        start = cursor
        end = cursor + slide["audio_dur"]
        lines = textwrap.wrap(slide["narr"], width=54)
        entries.append(
            f"{len(entries) + 1}\n{timestamp(start)} --> {timestamp(end)}\n"
            + "\n".join(lines) + "\n"
        )
        cursor += slide["dur"]
    DEFAULT_SRT.write_text("\n".join(entries), encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--force", action="store_true", help="regenera el audio")
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    args = parser.parse_args()

    for directory in (AUDIO, SHOTS, CLIPS):
        directory.mkdir(parents=True, exist_ok=True)

    build_html()
    total = ensure_audio(args.force)
    if total > 90:
        print(f"aviso: el vídeo dura {total:.1f}s; recorta narraciones si quieres bajarlo")
    capture_slides()
    build_clips()
    add_room_tone()
    write_subtitles()
    result = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "default=nw=1:nk=1", str(args.output)],
        capture_output=True, text=True, check=True,
    )
    print("final", result.stdout.strip(), "s")


if __name__ == "__main__":
    main()
