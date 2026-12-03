# When Algorithms Manage Trillions

An English presentation that starts with an investor pressing Buy and follows the transaction through a fund, an automated portfolio, and an adaptive market. The live route is nine minutes with one minute in reserve. Explore Mode offers the numerical models as interactive experiments.

[Start here](dist/START_HERE.md) · [Interactive presentation](dist/presentation.html) · [Silent MP4](dist/presentation.mp4) · [Static PDF](dist/presentation.pdf) · [Manifest](dist/manifest.json)

## Presentation

Three acts and 21 main slides take the audience from a fictional Buy to an animated comparison of active and passive investing, the rise of U.S. index funds, and market feedback. The 22 appendix slides include sampling, optimization, order generation, creation and redemption accounting, the portfolio engine, and the reduced-form simulation.

Rendered previews include [the title](build/previews/C01.02-4.png), [the VOO treemap](build/previews/C02.01-4.png), [the strategy comparison](build/previews/C02.04-4.png), and [U.S. stock ownership](build/previews/C07.02-4.png). Each of the 503 reported positive-weight equity positions has an area-proportional tile. [Buy-to-title transition](build/validation/transition-buy-to-title.png) · [Title-to-VOO transition](build/validation/transition-title-to-voo.png) · [Portrait treemap](build/validation/portrait-compress-390.png)

Open `dist/presentation.html` directly from disk. Click Buy or press Right Arrow or Space to start the illustration. Press either advance key again to reach the title. Press F for fullscreen, Left Arrow to return, R to replay and A to open the discussion appendix.

On a narrow portrait screen, the opening loads with a reflowed slide layout and touch controls. Press E on desktop or tap Explore on mobile for VOO exposure, diversification, a benchmark decline, ownership composition, and the preserved quantitative labs. Use L from the appendix to resume the last main slide. Share a copy of the HTML with a fragment such as `#explore/diversification`, or serve the same HTML at a common URL.

## Source and build

- `src/models.py` contains the finance identities, a fixed-support portfolio optimizer and the price-response experiment.
- `src/lab-models.js` powers the live controls. Cross-runtime tests compare live results against Python for rebalancing, arbitrage arithmetic, compounding and all preset trajectories. Sampling presets are precomputed to keep the browser responsive.
- `scripts/generate_data.py` produces the model JSON used directly by the renderer and an audit CSV for the eight scenarios.
- `src/timeline.json` is the checkpoint and timing source of truth. `src/components.js` and `src/scenes/` draw the deterministic vector scenes. `src/player.js` provides the manual controls.
- `scripts/render.py` runs the browser renderer through Node. The browser prints the landscape PDF or captures frame sequences. FFmpeg encodes the timed holds and chapter clips, then combines them losslessly at the container level.
- `presenter/narration.json` plus the timeline generate the speaking script, cue cards and timing plan. The other presenter notes are maintained directly.

The development environment was Windows x64, Python 3.14.0, Node 22.20.0, Chromium Headless Shell 148.0.7778.96 and FFmpeg 7.1 with libx264. The machine’s GPU is a GeForce RTX 4060 Ti. Rendering uses the browser’s CPU compositor and does not require that GPU. The portfolio model and the HTML export use Python’s standard library. The browser portion has no npm dependencies.

Use Python 3.12 or newer, Node 22 or newer and local Chrome or Chromium. For a fresh Windows build in PowerShell, use:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-build.txt
.\.venv\Scripts\python.exe scripts/check_environment.py
.\.venv\Scripts\python.exe scripts/generate_data.py
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe scripts/presenter_materials.py
.\.venv\Scripts\python.exe scripts/export.py
.\.venv\Scripts\python.exe scripts/render.py --profile draft --slice
.\.venv\Scripts\python.exe scripts/render.py --profile review
.\.venv\Scripts\python.exe scripts/generate_contact_sheets.py
.\.venv\Scripts\python.exe scripts/render.py --verify
node scripts/check_interactions.mjs
.\.venv\Scripts\python.exe scripts/render.py --profile final --pdf
.\.venv\Scripts\python.exe scripts/render.py --profile final --video
.\.venv\Scripts\python.exe scripts/validate.py --full-decode
```

On macOS or Linux, create the same virtual environment with `python3 -m venv .venv` and replace the Windows Python path with `.venv/bin/python`. If Chromium is in a different location, set `CHROME_BIN` to its executable. Set `FFMPEG_BIN` to an FFmpeg build with libx264 if the system FFmpeg or pinned imageio-ffmpeg build is unavailable. Fonts and fullscreen may vary by target browser. The final package was verified on Windows.

Draft video is 854×480 at 15 fps. Review video is 1280×720 at 30 fps. Final video is 1920×1080 at 30 fps. Add `--chapter 4` to the video rendering command to produce a single chapter, or use `--jobs 3` on a machine that can run several browser renderers. Review captures include the opening, three intermediate states and settling frame for each live checkpoint, plus the appendix. The HTML and PDF are vector.

## Models and evidence

The four-stock experiment controls one information-response parameter while keeping the news shock, dollar pressure and depths fixed. A receives the news. All four receive the assumed underlying-equivalent flow. The chart and appendix consume computed trajectories and convergence measures. The model omits live order books, changing depth and strategic behavior, and its parameter values are hypothetical.

The observations come from ICI’s 2026 Fact Book and the Vanguard 500 Index Fund’s September 2026 N-PORT filing. Explore also includes the separately reported October 2026 ICI release. [Full citations](research/sources.md) · [Local ICI dataset](data/verified_statistics.json) · [Local VOO dataset](data/voo_equities_2026-09-30.json) · [Claims registry](research/claims.csv)

## Maintenance and troubleshooting

- Set `"presenter"` in `src/timeline.json` to update the author credit on every slide. The current build credits Igor Józefowicz.
- Edit the checkpoint renderer in `src/scenes/` or the checkpoint definition in `src/timeline.json`. Keep timing in the timeline and speech in `presenter/narration.json`. Rebuild the affected deliverables.
- If the presentation opens blank, re-export the HTML and open it directly in a modern browser. If fullscreen is restricted, use the browser’s fullscreen control or the PDF.
- If Chrome cannot be located, set `CHROME_BIN`. If FFmpeg reports an unknown encoder, use a build with libx264. No browser extension or web server is required for playback.
- The project uses the brief’s offline HTML alternative. The initial local package resolution found no usable Manim installation, and the local MiKTeX tooling reported a fresh installation and denied access to its setup directory. The direct vector pipeline uses one scene definition for offline playback, video and PDF. A later permitted download resolved Manim package metadata.
- The HTML embeds Montserrat and works without installed fonts or a network connection. Classroom projection and macOS/Linux playback remain environment-specific.

[Production verification](build/validation/REPORT.md) · [Asset attribution and licensing](assets/README.md)
