"""Reproduce the vector review, PDF, browser checks or video from the HTML export."""

import argparse
import os
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--profile", default="review", choices=("draft", "review", "final"))
    parser.add_argument("--jobs", default=2, type=int)
    parser.add_argument("--chapter", type=int, choices=range(1, 9))
    mode = parser.add_mutually_exclusive_group()
    for action in ("video", "pdf", "verify", "slice"):
        mode.add_argument("--" + action, action="store_true")
    args = parser.parse_args()
    if args.jobs < 1:
        parser.error("--jobs must be positive")
    if args.chapter and not args.video:
        parser.error("--chapter is used with --video")
    env = os.environ.copy()
    if args.video and not env.get("FFMPEG_BIN") and not shutil.which("ffmpeg"):
        from imageio_ffmpeg import get_ffmpeg_exe

        env["FFMPEG_BIN"] = get_ffmpeg_exe()
    node_args = [f"--profile={args.profile}", f"--jobs={args.jobs}"]
    if args.chapter:
        node_args.append(f"--chapter={args.chapter}")
    node_args.extend("--" + option for option in ("video", "pdf", "verify", "slice")
                     if getattr(args, option))
    subprocess.run(["node", "scripts/render.mjs", *node_args], cwd=ROOT, env=env, check=True)


if __name__ == "__main__":
    main()
