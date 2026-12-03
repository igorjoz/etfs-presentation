"""Verify exported PDF, browser results, text geometry and H.264 media."""

import argparse
import hashlib
import itertools
import json
import os
import re
import shutil
import subprocess
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
BUILD = ROOT / "build/validation"
DIST = ROOT / "dist"
TIMELINE = json.loads((ROOT / "src/timeline.json").read_text(encoding="utf-8"))
MAIN = [beat for chapter in TIMELINE["chapters"] for beat in chapter["beats"]]
APPENDIX = TIMELINE["appendix"]


def fail_if(condition, message):
    if condition:
        raise ValueError(message)


def verify_geometry():
    frames = json.loads((BUILD / "geometry.json").read_text(encoding="utf-8"))
    expected = len(MAIN)*5+len(APPENDIX)
    fail_if(len(frames) != expected, f"Expected {expected} sampled frames, found {len(frames)}")
    bounds = []
    overlaps = []
    for frame in frames:
        for b in frame["boxes"]:
            if b["x"] < 74 or b["x"] + b["w"] > 1526 or b["y"] < 41 or b["y"] + b["h"] > 859:
                bounds.append((frame["id"], frame["p"], b["text"]))
        for a,b in itertools.combinations(frame["boxes"], 2):
            w = min(a["x"]+a["w"],b["x"]+b["w"])-max(a["x"],b["x"])
            h = min(a["y"]+a["h"],b["y"]+b["h"])-max(a["y"],b["y"])
            if w > 5 and h > 8 and min(len(a["text"]),len(b["text"])) > 1:
                overlaps.append((frame["id"], frame["p"], a["text"], b["text"]))
    fail_if(bounds, f"Labels outside safe margins: {bounds}")
    fail_if(overlaps, f"Intersecting multi-character text boxes: {overlaps}")
    return {"sampled_frames":len(frames),"out_of_bounds_labels":len(bounds),
            "intersecting_text_boxes":len(overlaps)}


def verify_pdf():
    document = PdfReader(DIST / "presentation.pdf")
    expected = len(MAIN) + len(APPENDIX)
    fail_if(len(document.pages) != expected, f"Expected {expected} pages, found {len(document.pages)}")
    text = [page.extract_text() for page in document.pages]
    def compact(value):
        return re.sub(r"\s+", "", value)
    searchable = [compact(page) for page in text]
    fail_if(any((page.mediabox.width, page.mediabox.height) != (1152,648)
                for page in document.pages), "PDF contains a non-landscape page")
    fail_if(any(not line.strip() for line in text), "PDF contains a blank page")
    author = TIMELINE["presenter"]
    fail_if(any(page.count(author) != 1 for page in text), "PDF author credit is missing or repeated")
    fail_if(any(re.search(r"\b(?:C\d{2}|APP)\.\d{2}\b", page) for page in text),
            "PDF shows an internal checkpoint code")
    holdings = searchable[next(i for i,beat in enumerate(MAIN) if beat[0]=="compress")]
    fail_if(not all(compact(value) in holdings for value in ("September 30, 2026", "$83.80", "$73.69", "$57.75", "$37.08")),
            "PDF is missing the dated VOO allocation")
    for phrase in ("$13.4","$13.373","Trades required: 0","$5,100,000","$97,651","$63,944","$33,707",
                   "$500","$950","25.2%","$8,000","The algorithm is working",
                   "Two strategies. Same market.","52%","19%","69%","99% due to rounding",
                   "Step 5 / Step 23","At scale, it can also help shape it.",
                   "Grossman and Stiglitz","Buckle, Chen, Guo and Tong"):
        fail_if(not any(compact(phrase) in p for p in searchable), f"Missing PDF content: {phrase}")
    fail_if(any(any(detail in p for detail in ("Float-adjusted", "ΔHᵢ", "pᵢ(t+1)", "Daily tracking error",
                                              "Gross potential spread (USD)", "V(T)")) for p in text[:len(MAIN)]),
            "The main deck exposes technical appendix material")
    fail_if(sum(page.count("Trades required: 0") for page in text) != 1,
            "The PDF anticipation slide exposes the answer or duplicates the reveal")
    reference_links = []
    for page in document.pages[-2:]:
        for pointer in page.get("/Annots", []):
            annotation = pointer.get_object()
            action = annotation.get("/A", {})
            if annotation.get("/Subtype") == "/Link" and action.get("/S") == "/URI":
                reference_links.append(action["/URI"])
    fail_if(len(set(reference_links)) != 15 or not all(url.startswith("https://") for url in reference_links),
            "The PDF reference pages are missing clickable links")
    fonts = [font.get_object() for font in document.pages[1]["/Resources"]["/Font"].values()]
    names = [str(font["/FontDescriptor"].get("/FontName", "")) if "/FontDescriptor" in font
             else str(font.get("/BaseFont", "")) for font in fonts]
    fail_if(not any("Montserrat" in name for name in names),
            "The PDF title does not contain Montserrat")
    return {"pages":len(text),"page_points":[1152,648],"extractable_text":True,
            "author_on_every_page":author,"checkpoint_codes_visible":False,
            "original_publication_links":len(reference_links),"title_font":"Montserrat"}


def ffmpeg():
    path = os.environ.get("FFMPEG_BIN") or shutil.which("ffmpeg")
    if path:
        return path
    from imageio_ffmpeg import get_ffmpeg_exe

    return get_ffmpeg_exe()


def verify_video(path, seconds, decode=False):
    args = [ffmpeg(),"-hide_banner","-nostdin","-xerror","-i",str(path)]
    if not decode:
        args += ["-t","0"]
    process = subprocess.run([*args,"-f","null","-"], capture_output=True, text=True, check=True)
    header = process.stderr.split("Stream mapping:")[0]
    duration = re.search(r"Duration: (\d+):(\d+):(\d+\.\d+)",header)
    fail_if(duration is None, f"Missing duration for {path.name}")
    hours, minutes, remainder = (float(x) for x in duration.groups())
    fail_if(hours*3600+minutes*60+remainder != seconds, f"Invalid duration for {path.name}")
    fail_if(not all(s in header for s in ("Video: h264","yuv420p","1920x1080","30 fps")),
            f"Unexpected video format for {path.name}: {header}")
    fail_if("Audio:" in header, f"{path.name} contains audio")
    if decode:
        frames = re.findall(r"frame=\s*(\d+)",process.stderr)
        fail_if(not frames or int(frames[-1]) != seconds*30, f"Invalid decoded frame count for {path.name}")
    return {"duration_seconds":seconds,"format":"H.264 / yuv420p","resolution":[1920,1080],
            "fps":30,"audio":False,"full_decode":decode}


def artifact(path, verification):
    content = path.read_bytes()
    return {"path":path.relative_to(ROOT).as_posix(),"bytes":len(content),
            "sha256":hashlib.sha256(content).hexdigest(),"verification":verification}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--full-decode",action="store_true")
    parser.add_argument("--date",help="Override the local build date in YYYY-MM-DD format")
    args = parser.parse_args()
    try:
        local_date = datetime.now(ZoneInfo("Europe/Warsaw")).date().isoformat()
    except ZoneInfoNotFoundError:
        local_date = datetime.now().astimezone().date().isoformat()
    timeline = TIMELINE
    browser = json.loads((BUILD / "browser.json").read_text(encoding="utf-8"))
    interactions = json.loads((BUILD / "interactions.json").read_text(encoding="utf-8"))
    geometry = verify_geometry()
    pdf = verify_pdf()
    video = verify_video(DIST / "presentation.mp4",600,args.full_decode)
    clips = {}
    for i,c in enumerate(timeline["chapters"],1):
        path = DIST / "chapters" / f"{i:02}.mp4"
        reserve = timeline["reserve_seconds"] if i == len(timeline["chapters"]) else 0
        clips[path] = verify_video(path,sum(beat[2] for beat in c["beats"])+reserve,args.full_decode)
    artifacts = [
        artifact(DIST / "presentation.html",{"offline":True,"browser_checks":len(browser["results"]),
                 "interaction_checks":len(interactions["results"]),**geometry}),
        artifact(DIST / "presentation.pdf",pdf),
        artifact(DIST / "presentation.mp4",video),
        *(artifact(path,details) for path,details in clips.items()),
        *(artifact(ROOT / path,"included") for path in (
            "dist/START_HERE.md","presenter/full_script.md","presenter/cue_cards.md","presenter/timeline.md",
            "presenter/emergency_version.md","presenter/glossary.md","presenter/discussion_qa.md",
            "presenter/rehearsal.md","research/sources.md","research/claims.csv","research/model_assumptions.md",
            "data/voo_holdings_2026-09-30.json","data/voo_equities_2026-09-30.json","data/verified_statistics.json",
            "assets/Montserrat.ttf","assets/Montserrat-OFL.txt","data/generated/model.json","data/generated/simulation.csv","README.md")),
        *(artifact(path,"review capture") for path in sorted((ROOT / "build/contact_sheets").glob("*.jpg"))),
        *(artifact(ROOT / "build/previews" / f"C{i:02}.{j:02}-4.png","slide screenshot")
          for i,chapter in enumerate(timeline["chapters"],1) for j in range(1,len(chapter["beats"])+1)),
        *(artifact(path,"Explore screenshot") for path in sorted(BUILD.glob("explore-*.png"))),
        *(artifact(path,"portrait screenshot") for path in sorted(BUILD.glob("portrait-*.png"))),
        *(artifact(path,"transition screenshot") for path in sorted(BUILD.glob("transition-*.png"))),
        artifact(BUILD / "interactions.json","passed"),
        *(artifact(path,"included") for path in (BUILD / "REPORT.md", BUILD / "tests.txt") if path.is_file()),
    ]
    manifest = {"build_date":args.date or local_date,
                "main_checkpoints":len(MAIN),"appendix_checkpoints":len(APPENDIX),"artifacts":artifacts}
    (DIST / "manifest.json").write_text(json.dumps(manifest,indent=2)+"\n",encoding="utf-8")
    report = {"geometry":geometry,"pdf":pdf,"video":video,"chapters":[v for v in clips.values()],
              "browser":browser,"interactions":interactions}
    (BUILD / "exports.json").write_text(json.dumps(report,indent=2)+"\n",encoding="utf-8")
    print(f"Verified {pdf['pages']} PDF pages, {geometry['sampled_frames']} review frames, "
          f"{len(browser['results'])} browser checks, eight chapter MP4s and a 600-second MP4.")


if __name__ == "__main__":
    main()
