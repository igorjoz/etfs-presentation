"""Assemble the checkpoint script, cue cards and timing plan."""

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
P = ROOT / "presenter"
timeline = json.loads((ROOT / "src/timeline.json").read_text(encoding="utf-8"))
script = json.loads((P / "narration.json").read_text(encoding="utf-8"))


def clock(seconds):
    mins, secs = divmod(seconds, 60)
    return f"{mins}:{secs:02}"


def generate():
    rows = [(c, i, beat) for c, chapter in enumerate(timeline["chapters"], 1)
            for i, beat in enumerate(chapter["beats"], 1)]
    full = ["# Full speaking script", "", "Speak during the reveals and hold the final frame until your next cue.",
            "The bracketed directions are for the presenter.", ""]
    cue = ["# Cue cards", "", "Advance at the next time mark. Use [the emergency run](emergency_version.md) when time is cut.", ""]
    timing = ["# Ten-minute run", "", "| Clock | Seconds | Motion | Slide |",
              "|---|---:|---:|---|"]
    start = 0
    words = 0
    for j, (c, i, (scene, title, hold, motion)) in enumerate(rows):
        end = start + hold
        visible, direction, optional, spoken = script[scene]
        words += len(re.findall(r"\b[\w][\w’.-]*\b", spoken))
        following = (f"[ADVANCE] {rows[j+1][2][1]}"
                     if j+1 < len(rows) else "[HOLD] Press A for discussion when needed.")
        if i == 1:
            chapter = timeline["chapters"][c-1]
            full.extend([f"## {chapter['act']} · {chapter['name']}", ""])
            cue.extend([f"## {chapter['act']} · {chapter['name']}", ""])
        full.extend([f"### {clock(start)}–{clock(end)} · {title}", "",
                     f"**On screen** {visible}", "", f"**Cue** {direction}", "", spoken, "",
                     f"**Optional** {optional}", "", f"**Next** {following}", ""])
        cue.append(f"- **{clock(start)} · {title}** {visible} {direction}")
        if j+1 == len(rows) or rows[j+1][1] == 1:
            cue.extend(["", f"**Transition** {following}", ""])
        timing.append(f"| {clock(start)}–{clock(end)} | {hold} | {motion:g} s | {title} |")
        start = end
    reserve = timeline["reserve_seconds"]
    assert start == 540 and start + reserve == 600
    timing.append(f"| {clock(start)}–{clock(start+reserve)} | {reserve} | — | Reserve for questions or a slower reveal |")
    full[2] += f" The spoken text is approximately {words:,} words."
    for path, content in [("full_script.md", full), ("cue_cards.md", cue), ("timeline.md", timing)]:
        (P/path).write_text("\n".join(content)+"\n", encoding="utf-8")
    print(words, "spoken words")


if __name__ == "__main__":
    generate()
