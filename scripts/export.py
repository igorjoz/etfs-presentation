"""Bundle the self-contained HTML. Optional PDF/video are produced with render.py."""

import base64
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCES = ("components.js", "lab-models.js", "scenes/foundations.js", "scenes/mechanics.js",
           "scenes/dynamics.js", "scenes/appendix.js", "scenes/exposure-art.js", "scenes/story.js",
           "scenes/editorial.js", "explore.js",
           "story-labs.js", "portrait.js", "player.js")


def export():
    def compact(path):
        source = json.loads(path.read_text(encoding="utf-8"))
        return json.dumps(source, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")

    src = ROOT / "src"
    output = ROOT / "dist"
    output.mkdir(exist_ok=True)
    declarations = ("const DATA=" + compact(ROOT / "data/generated/model.json") + ";\n" +
                    "const TIMELINE=" + compact(src / "timeline.json") + ";\n")
    references = {}
    for row in (ROOT / "research/sources.md").read_text(encoding="utf-8").splitlines():
        match = re.match(r"^\| (S\d+) \| (.+?) \|", row)
        if match:
            name, citation = match.groups()
            label, url = re.search(r"\[([^]]+)\]\((https://[^)]+)\)", citation).groups()
            references[name] = {"citation":citation.split("[", 1)[0].strip().replace("*", ""),
                                "label":label,"url":url}
    declarations += "const REFERENCES=" + json.dumps(references, ensure_ascii=False).replace("<", "\\u003c") + ";\n"
    bundle = declarations + "\n".join((src / s).read_text(encoding="utf-8") for s in SOURCES)
    template = (src / "template.html").read_text(encoding="utf-8").replace(
        "/* EXPLORE_STYLE */", (src / "explore.css").read_text(encoding="utf-8") +
        "\n" + (src / "portrait.css").read_text(encoding="utf-8"))
    font = base64.b64encode((ROOT / "assets/Montserrat.ttf").read_bytes()).decode("ascii")
    template = template.replace("/* MONTserrat */",
        "@font-face{font-family:Montserrat;font-weight:100 900;font-style:normal;"
        f"src:url(data:font/ttf;base64,{font}) format('truetype');}}")
    path = output / "presentation.html"
    path.write_text(template.replace("/* PRESENTATION_CODE */", bundle), encoding="utf-8")
    return path


if __name__ == "__main__":
    print(export())
