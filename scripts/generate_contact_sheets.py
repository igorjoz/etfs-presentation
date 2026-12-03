"""Build per-chapter review sheets and reduced grayscale hero views from captures."""

import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[1]
BUILD = ROOT / "build"


def sheet(title, files, filename, columns, thumb_width, grayscale=False):
    thumb_height = thumb_width * 9 // 16
    cell_width, cell_height = thumb_width + 16, thumb_height + 36
    rows = (len(files) + columns - 1) // columns
    canvas = Image.new("RGB", (columns * cell_width + 16, rows * cell_height + 56), "#101A2D")
    draw = ImageDraw.Draw(canvas)
    title_font, label_font = ImageFont.load_default(size=20), ImageFont.load_default(size=13)
    draw.text((16, 13), title, font=title_font, fill="#F1F5F9")
    for i, file in enumerate(files):
        x, y = 16 + i % columns * cell_width, 49 + i // columns * cell_height
        image = Image.open(file).convert("RGB")
        if grayscale:
            image = ImageOps.grayscale(image).convert("RGB")
        canvas.paste(image.resize((thumb_width, thumb_height), Image.Resampling.LANCZOS), (x, y))
        draw.text((x, y + thumb_height + 4), file.stem, font=label_font, fill="#A7B6CC")
    canvas.save(filename)


def generate():
    previews = BUILD / "previews"
    output = BUILD / "contact_sheets"
    output.mkdir(exist_ok=True)
    timeline = json.loads((ROOT / "src/timeline.json").read_text(encoding="utf-8"))
    for i, chapter in enumerate(timeline["chapters"], 1):
        files = [previews / f"C{i:02}.{j:02}-{phase}.png"
                 for j in range(1,len(chapter["beats"])+1) for phase in range(5)]
        if not all(path.exists() for path in files):
            continue
        sheet(chapter["name"], files, output / f"chapter-{i:02}.jpg", 5, 340)
    appendix = sorted(previews.glob("APP.*-*.png"))
    if appendix:
        sheet("Discussion appendix", appendix, output / "appendix.jpg", 4, 392)
    selected={"market","diversification","zero","loop"}
    heroes = [previews / f"C{i:02}.{j:02}-4.png"
              for i,chapter in enumerate(timeline["chapters"],1)
              for j,beat in enumerate(chapter["beats"],1) if beat[0] in selected]
    if all(f.exists() for f in heroes):
        sheet("Hero frames · reduced grayscale", heroes, output / "heroes-grayscale.jpg", 2, 570, True)


if __name__ == "__main__":
    generate()
