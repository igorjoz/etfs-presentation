"""Report runnable build dependencies without changing the environment."""

import importlib.metadata
import os
import platform
import shutil
import subprocess
import sys
from pathlib import Path

print(platform.platform())
print(sys.version)
print("Node:", shutil.which("node"))
ffmpeg = os.environ.get("FFMPEG_BIN") or shutil.which("ffmpeg")
if not ffmpeg:
    try:
        from imageio_ffmpeg import get_ffmpeg_exe

        ffmpeg = get_ffmpeg_exe()
    except (ImportError, RuntimeError):
        pass
print("FFmpeg:", ffmpeg or "unavailable")
for package in ("pytest", "Pillow", "pypdf", "imageio-ffmpeg"):
    try:
        print(f"{package}: {importlib.metadata.version(package)}")
    except importlib.metadata.PackageNotFoundError:
        print(f"{package}: unavailable in this interpreter")
if shutil.which("node"):
    subprocess.run(["node", "--input-type=module", "-e",
                    "import {chromePath} from './scripts/browser.mjs'; console.log('Chrome:',await chromePath());"],
                   cwd=Path(__file__).resolve().parents[1], check=True)
