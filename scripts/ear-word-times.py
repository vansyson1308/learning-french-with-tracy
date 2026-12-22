#!/usr/bin/env python3
"""Word times of recorded sentences (P5g session A), from faster-whisper: the recogniser and the pinned version of the
audio audit (content/audio/engines.json asr.whisper, scripts/audio-asr-audit.py), with word_timestamps on. Runs only
inside the dispatch-only workflow human-speech-source.yml; the model is used on the runner and never shipped.

Usage: ear-word-times.py --plan plan.json --out times.json [--model small] [--workers 2]
  plan.json   {"language": "ko", "items": [{"id": "u000001", "path": "/abs/file.flac"}, ...]}
  times.json  {"model": "...", "words": {"u000001": [{"text": "...", "start": 0.12, "end": 0.48}, ...]}}
"""

import argparse
import json
import os
import sys
from concurrent.futures import ThreadPoolExecutor


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--plan", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--model", default="small")
    ap.add_argument("--workers", type=int, default=2)
    args = ap.parse_args()

    from faster_whisper import WhisperModel  # workflow-only dependency

    with open(args.plan, "r", encoding="utf-8") as f:
        plan = json.load(f)
    threads = max(1, (os.cpu_count() or 2) // max(1, args.workers))
    model = WhisperModel(args.model, device="cpu", compute_type="int8", cpu_threads=threads, num_workers=args.workers)
    done = [0]

    def work(item):
        segments, _info = model.transcribe(item["path"], language=plan["language"], beam_size=5, condition_on_previous_text=False, word_timestamps=True)
        words = [{"text": w.word.strip(), "start": round(w.start, 3), "end": round(w.end, 3)} for s in segments for w in (s.words or [])]
        done[0] += 1
        if done[0] % 50 == 0:
            print(f"... timed {done[0]}/{len(plan['items'])} sentences", flush=True)
        return item["id"], words

    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        words = dict(pool.map(work, plan["items"]))
    with open(args.out, "w", encoding="utf-8") as f:
        json.dump({"model": f"faster-whisper:{args.model}", "words": words}, f, ensure_ascii=False)
    print(f"timed {len(words)} sentences")
    return 0


if __name__ == "__main__":
    sys.exit(main())
