#!/usr/bin/env python3
from __future__ import annotations

import asyncio
import subprocess
import textwrap
from pathlib import Path

import edge_tts
from playwright.sync_api import sync_playwright

from slides import SLIDES

ROOT = Path(__file__).resolve().parent
APP = ROOT.parent
DOCS = APP / "docs"
AUDIO = ROOT / "audio"
SHOTS = ROOT / "shots"
CLIPS = ROOT / "clips"
VOICE = "es-MX-JorgeNeural"
RATE = "-4%"
FAST_RATE = "+4%"
PITCH = "-4Hz"
MAX_SECONDS = 1260

CSS = r'''
:root{--bg:#08090d;--panel:#0f1118;--line:rgba(255,255,255,.11);--text:#f4f7ff;--muted:#9fb0c9;--teal:#37e0b0;--violet:#6c8cff;--amber:#ffb84d;--pink:#ff4d6d}
*{box-sizing:border-box}
html,body{margin:0;width:100%;height:100%;background:var(--bg);color:var(--text);font-family:Inter,"Segoe UI",Arial,sans-serif;overflow:hidden}
body:before{content:"";position:fixed;inset:0;background:radial-gradient(circle at 18% 12%,rgba(94,240,207,.10),transparent 34%),radial-gradient(circle at 82% 8%,rgba(155,140,255,.12),transparent 36%),radial-gradient(circle at 55% 100%,rgba(255,195,122,.06),transparent 40%);pointer-events:none}
.slide{position:absolute;inset:0;width:1920px;height:1080px;padding:54px 74px 48px;display:none;flex-direction:column;overflow:hidden;background:linear-gradient(180deg,rgba(5,8,18,.15),rgba(5,8,18,.82))}
.slide.active{display:flex}
.slide:after{content:"";position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.035) 1px,transparent 1px);background-size:64px 64px;opacity:.42;pointer-events:none}
header{position:relative;z-index:2;display:flex;justify-content:space-between;align-items:center;padding-bottom:18px;border-bottom:1px solid var(--line)}
.brand{font-size:22px;font-weight:800;letter-spacing:.18em}
.brand span{color:var(--teal)}
.section{font-size:13px;letter-spacing:.24em;color:var(--muted);text-transform:uppercase}
main{position:relative;z-index:2;flex:1;display:grid;gap:44px;align-items:center;padding:32px 0 20px}
.split{grid-template-columns:1.02fr .98fr}
.split-rev{grid-template-columns:.98fr 1.02fr}
.image{grid-template-columns:1fr;grid-template-rows:auto 1fr;gap:20px}
.three{display:grid;grid-template-columns:repeat(3,1fr);gap:22px}
.five{display:grid;grid-template-columns:repeat(5,1fr);gap:14px}
.eyebrow{font-size:14px;letter-spacing:.22em;color:var(--teal);text-transform:uppercase;font-weight:700;margin-bottom:14px}
h1{font-size:132px;line-height:.88;letter-spacing:-.065em;margin:0 0 22px;font-weight:850}
h1 span{color:var(--teal)}
h2{font-size:56px;line-height:1.02;letter-spacing:-.035em;margin:0 0 20px;font-weight:780;max-width:900px}
h3{font-size:24px;margin:0 0 8px;font-weight:720}
p{margin:0 0 14px}
.lead{font-size:27px;line-height:1.42;color:#d8e2f2;max-width:760px}
.tiny{font-size:16px;line-height:1.4;color:var(--muted)}
.clean{margin:16px 0 0;padding:0;list-style:none;display:grid;gap:10px;font-size:21px;color:#dce6f6}
.clean li{padding-left:22px;position:relative}
.clean li:before{content:"";position:absolute;left:0;top:9px;width:8px;height:8px;border-radius:2px;background:var(--teal);box-shadow:0 0 12px rgba(94,240,207,.6)}
.chips{display:flex;gap:10px;flex-wrap:wrap;margin-top:18px}
.chips span{font-size:15px;letter-spacing:.05em;border:1px solid rgba(94,240,207,.32);background:rgba(94,240,207,.07);color:#bffcf0;padding:8px 13px;border-radius:999px}
.card{background:linear-gradient(180deg,rgba(255,255,255,.055),rgba(255,255,255,.022));border:1px solid var(--line);border-radius:22px;padding:24px;box-shadow:0 18px 48px rgba(0,0,0,.18)}
.card .tag{display:inline-block;font-size:12px;letter-spacing:.16em;color:var(--teal);margin-bottom:16px}
.card p{font-size:18px;line-height:1.42;color:var(--muted);margin:0}
.card.small{padding:18px}
.card.small h3{font-size:20px}
.card.small p{font-size:15px}
.shot{margin:0;display:flex;flex-direction:column;gap:12px;min-width:0}
.shot img{width:100%;max-height:660px;object-fit:contain;background:#fff;border-radius:20px;border:1px solid rgba(255,255,255,.16);box-shadow:0 24px 80px rgba(0,0,0,.34)}
.shot figcaption{font-size:15px;color:var(--muted)}
.wide-shot{margin:0;display:flex;flex-direction:column;gap:10px;align-items:center}
.wide-shot img{width:100%;max-height:600px;object-fit:contain;background:#fff;border-radius:20px;border:1px solid rgba(255,255,255,.16);box-shadow:0 24px 80px rgba(0,0,0,.34)}
.wide-shot figcaption{font-size:15px;color:var(--muted)}
.pipeline-copy{display:flex;flex-direction:column;justify-content:center}
.flow{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:20px 0 18px}
.flow span{font-size:17px;font-weight:700;border:1px solid rgba(155,140,255,.32);background:rgba(155,140,255,.10);padding:9px 13px;border-radius:10px;color:#e7e1ff}
.flow i{font-style:normal;color:var(--teal);font-size:20px}
.formula{font-family:"JetBrains Mono","DejaVu Sans Mono",monospace;font-size:21px;line-height:1.55;background:rgba(0,0,0,.32);border:1px solid var(--line);border-left:3px solid var(--teal);border-radius:12px;padding:18px 20px;color:#d9fff8;white-space:pre-wrap;margin:16px 0}
.metrics{display:flex;gap:18px;margin-top:20px}
.metrics>div{flex:1;background:rgba(255,255,255,.035);border:1px solid var(--line);border-radius:16px;padding:16px}
.metrics strong{display:block;font-size:40px;letter-spacing:-.03em;color:var(--teal)}
.metrics span{font-size:14px;color:var(--muted)}
.metrics.compact{margin-top:24px}
.metrics.compact strong{font-size:32px}
.cover-copy{display:flex;flex-direction:column;justify-content:center;max-width:850px}
.cover-shot{margin:0;transform:rotate(-2.2deg)}
.cover-shot img{width:100%;max-height:720px;object-fit:contain;background:#fff;border-radius:24px;border:1px solid rgba(255,255,255,.18);box-shadow:0 34px 100px rgba(0,0,0,.45)}
.closing{display:flex;flex-direction:column;justify-content:center;max-width:1450px}
.closing h2{font-size:78px;max-width:1200px}
.closing .three{margin-top:12px}
footer{position:relative;z-index:2;display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--line);padding-top:14px;font-size:13px;color:var(--muted);letter-spacing:.08em}
footer .num{color:var(--text);font-weight:700;letter-spacing:.12em}
.progress{position:absolute;top:0;left:0;right:0;height:3px;background:rgba(255,255,255,.05);z-index:5}
.progress span{display:block;height:100%;background:linear-gradient(90deg,var(--teal),var(--violet));box-shadow:0 0 18px rgba(94,240,207,.7)}

.gallery{display:grid;grid-template-columns:repeat(2,1fr);gap:18px}
.gallery figure{margin:0;display:flex;flex-direction:column;gap:8px}
.gallery img{width:100%;height:300px;object-fit:cover;border-radius:16px;border:1px solid rgba(255,255,255,.16);box-shadow:0 20px 60px rgba(0,0,0,.28);background:#05060b}
.gallery figcaption{font-size:15px;color:var(--muted)}
.table{width:100%;border-collapse:collapse;margin-top:18px;font-size:19px}
.table th,.table td{padding:10px 12px;border-bottom:1px solid var(--line);text-align:left}
.table th{font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:var(--teal)}
.table td{color:#dce6f6}
.table tr:first-child th{border-bottom-color:rgba(55,224,176,.5)}
'''

HTML = r'''<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Noesis Studio · video</title>
<style>%%CSS%%</style>
</head>
<body>
%%SLIDES%%
<script>
const slides = Array.from(document.querySelectorAll('.slide'));
function showSlide(index) {
  slides.forEach((slide, i) => slide.classList.toggle('active', i === index));
}
window.showSlide = showSlide;
const hash = Number((location.hash || '#0').replace('#','')) || 0;
showSlide(Math.max(0, Math.min(slides.length - 1, hash)));
</script>
</body>
</html>
'''


def slide_markup(slide: dict, index: int, total: int) -> str:
    image = slide.get("image")
    mode = slide.get("mode", "split")
    if mode == "cover":
        body = slide["body"]
    elif mode == "image":
        body = slide["body"]
    else:
        body = slide["body"]
    return f'''
<section class="slide {mode}" id="{slide['id']}">
  <div class="progress"><span style="width:{((index + 1) / total) * 100:.2f}%"></span></div>
  <header><div class="brand">NOESIS<span>STUDIO</span></div><div class="section">{slide['kicker']}</div></header>
  <main class="{mode}">{body}</main>
  <footer><span>Noesis Studio · Alejandro Garnung</span><span class="num">{index + 1:02d} / {total:02d}</span></footer>
</section>'''


def build_slides_html() -> None:
    slides = "\n".join(slide_markup(slide, index, len(SLIDES)) for index, slide in enumerate(SLIDES))
    html = HTML.replace("%%CSS%%", CSS).replace("%%SLIDES%%", slides)
    (ROOT / "slides.html").write_text(html, encoding="utf-8")


def run(args, **kwargs):
    print("+", " ".join(str(a) for a in args))
    return subprocess.run([str(a) for a in args], check=True, **kwargs)


def duration(path: Path) -> float:
    result = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(path)],
        capture_output=True,
        text=True,
        check=True,
    )
    return float(result.stdout.strip())


async def generate_audio(slide: dict, rate: str) -> None:
    path = AUDIO / f"{slide['id']}.mp3"
    communicate = edge_tts.Communicate(slide["narr"], VOICE, rate=rate, pitch=PITCH)
    await communicate.save(str(path))


def ensure_audio(rate: str) -> float:
    AUDIO.mkdir(parents=True, exist_ok=True)
    total = 0.0
    for slide in SLIDES:
        path = AUDIO / f"{slide['id']}.mp3"
        if not path.exists() or path.stat().st_size < 1000:
            asyncio.run(generate_audio(slide, rate))
        slide["audio_dur"] = duration(path)
        slide["dur"] = round(slide["audio_dur"] + 0.65, 3)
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
        page = browser.new_page(viewport={"width": 1920, "height": 1080})
        page.goto(f"file://{ROOT}/slides.html", wait_until="load")
        page.wait_for_timeout(500)
        for index, slide in enumerate(SLIDES):
            page.evaluate(f"showSlide({index})")
            page.wait_for_timeout(250)
            page.screenshot(path=str(SHOTS / f"{slide['id']}.png"))
            print(f"shot {slide['id']}")
        browser.close()


def make_clip(slide: dict) -> None:
    image = SHOTS / f"{slide['id']}.png"
    audio = AUDIO / f"{slide['id']}.mp3"
    output = CLIPS / f"{slide['id']}.mp4"
    dur = slide["dur"]
    run([
        "ffmpeg", "-y",
        "-loop", "1", "-i", image,
        "-i", audio,
        "-t", f"{dur}",
        "-r", "30",
        "-vf", f"scale=1920:1080,format=yuv420p,fade=t=in:st=0:d=0.35,fade=t=out:st={max(0, dur - 0.45)}:d=0.45",
        "-af", f"afade=t=in:st=0:d=0.2,afade=t=out:st={max(0, dur - 0.45)}:d=0.45,apad=whole_dur={dur}",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
        output,
    ])


def build_clips() -> None:
    CLIPS.mkdir(parents=True, exist_ok=True)
    for slide in SLIDES:
        make_clip(slide)
    (ROOT / "concat.txt").write_text(
        "\n".join(f"file '{CLIPS / (slide['id'] + '.mp4')}'" for slide in SLIDES) + "\n",
        encoding="utf-8",
    )
    run([
        "ffmpeg", "-y", "-f", "concat", "-safe", "0",
        "-i", ROOT / "concat.txt", "-c", "copy", ROOT / "concat.mp4",
    ])


def add_room_tone() -> None:
    total = sum(slide["dur"] for slide in SLIDES)
    run([
        "ffmpeg", "-y",
        "-i", ROOT / "concat.mp4",
        "-f", "lavfi", "-t", f"{total}", "-i", "anoisesrc=color=brown:amplitude=0.0008",
        "-filter_complex",
        "[1:a]lowpass=f=320[room];[0:a][room]amix=inputs=2:duration=first:weights='1 0.06'[a]",
        "-map", "0:v", "-map", "[a]",
        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
        "-shortest", "-t", f"{total}", "-movflags", "+faststart",
        ROOT / "noesis-demo.mp4",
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
    for slide in SLIDES:
        start = cursor
        end = cursor + slide["audio_dur"]
        lines = textwrap.wrap(slide["narr"], width=54)
        entries.append(
            f"{len(entries) + 1}\n{timestamp(start)} --> {timestamp(end)}\n" + "\n".join(lines) + "\n"
        )
        cursor += slide["dur"]
    content = "\n".join(entries)
    (ROOT / "noesis-demo.srt").write_text(content, encoding="utf-8")




def main() -> None:
    build_slides_html()
    total = ensure_audio(RATE)
    if total > MAX_SECONDS and RATE != FAST_RATE:
        print("demasiado largo; regenerando a +4%")
        for path in AUDIO.glob("*.mp3"):
            path.unlink()
        total = ensure_audio(FAST_RATE)
    if total > MAX_SECONDS:
        raise SystemExit(f"el video dura {total:.1f}s; recorta narraciones")
    capture_slides()
    build_clips()
    add_room_tone()
    write_subtitles()
    result = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(ROOT / "noesis-demo.mp4")],
        capture_output=True,
        text=True,
        check=True,
    )
    print("final", result.stdout.strip(), "s")


if __name__ == "__main__":
    main()
