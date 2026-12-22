#!/usr/bin/env python3
"""Google Play pictures from an emulator run (release/PLAY_STORE_LISTING_V1.md).

  python3 -I scripts/store-pictures.py <dir with device-report-api34-core unpacked>

The screens are the app's own, taken by the Device acceptance run named in store/android/README.md.
They are copied unchanged apart from the alpha channel, which Play refuses.
"""
import pathlib
import sys

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
FRAMES = {
    "vi": ["vi-learn", "vi-lesson", "today", "story-reader", "vi-courses", "vi-exam", "checkpoint-result", "vi-practice"],
    "en": ["en-learn", "en-lesson", "en-today", "en-courses", "en-exam", "en-practice", "en-vocabulary", "en-goals"],
}


def main(report: str) -> None:
    for ui, names in FRAMES.items():
        out = ROOT / "store/android/phone" / ui
        out.mkdir(parents=True, exist_ok=True)
        for old in out.glob("*.png"):
            old.unlink()
        for i, name in enumerate(names, 1):
            picture = Image.open(pathlib.Path(report) / "shots" / f"{name}.png").convert("RGB")
            if picture.size != (1080, 2400):
                raise SystemExit(f"{name}: {picture.size}, expected 1080x2400")
            picture.save(out / f"{i:02d}-{name.removeprefix(ui + '-')}.png", optimize=True)
    print("store/android/phone: 8 pictures in vi and 8 in en")


if __name__ == "__main__":
    main(sys.argv[1])
