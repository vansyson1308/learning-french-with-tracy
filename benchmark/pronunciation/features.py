#!/usr/bin/env python3
"""What a phone-recognition model says about each sound a learner was asked to say.

For every recording of speechocean762 the script lines up the expected sounds
with the audio (Viterbi over the model's frames) and writes, for each sound,
the human score and four numbers of the model: the probability of the sound at
its best frame, its distance to the best other sound around the same place, the
number of frames, and the mean probability. analyse.py reads the result.

The corpus and the model stay outside this repository (see README.md). Expected
below --data: speechocean762/ (unpacked) and m/ (the files of
facebook/wav2vec2-lv-60-espeak-cv-ft).

    pip install numpy soundfile torch transformers
    python3 features.py --data DIR --split test --count 1000    # about 45 minutes on two cores
    python3 features.py --data DIR --split train --count 126

It writes DIR/f-<split>.jsonl. A second run goes on where the first one stopped.
"""

import argparse
import json
import random
import re
from pathlib import Path

import numpy as np
import soundfile
import torch
from transformers import Wav2Vec2ForCTC

# The corpus names sounds in ARPAbet; the model knows espeak symbols. Symbols that count as the sound:
SYMBOLS = {
    "AA": ["ɑː", "ɑ", "ɒ", "ɔ"], "AE": ["æ", "a"], "AH": ["ʌ", "ə", "ɐ"], "AO": ["ɔː", "ɔ", "ɑː", "ɒ", "oːɹ", "ɔːɹ"],
    "AW": ["aʊ"], "AY": ["aɪ"], "B": ["b"], "CH": ["tʃ"], "D": ["d"], "DH": ["ð"], "EH": ["ɛ", "e", "ɛɹ"],
    "ER": ["ɚ", "ɜː", "ɝ"], "EY": ["eɪ"], "F": ["f"], "G": ["ɡ", "g"], "HH": ["h"], "IH": ["ɪ", "ᵻ", "i"],
    "IY": ["iː", "i"], "JH": ["dʒ"], "K": ["k"], "L": ["l", "əl"], "M": ["m"], "N": ["n"], "NG": ["ŋ"],
    "OW": ["oʊ", "əʊ"], "OY": ["ɔɪ"], "P": ["p"], "R": ["ɹ", "ɚ", "ɑːɹ", "ɔːɹ", "ɛɹ", "ʊɹ", "ɪɹ", "oːɹ"], "S": ["s"],
    "SH": ["ʃ"], "T": ["t", "ɾ"], "TH": ["θ"], "UH": ["ʊ"], "UW": ["uː", "u"], "V": ["v"], "W": ["w"], "Y": ["j"],
    "Z": ["z"], "ZH": ["ʒ"],
}
BLANK = 0  # the id of <pad>, the "no sound" symbol of the model
NEVER = -1e9


def align(sound_logp, blank_logp):
    """The best path through blank, sound 1, blank, sound 2, …, blank. Returns the state of every frame (sound i = 2i + 1)."""
    frames, count = sound_logp.shape
    states = 2 * count + 1
    emit = np.full((frames, states), NEVER)
    emit[:, 0::2] = blank_logp[:, None]
    emit[:, 1::2] = sound_logp
    best = np.full((frames, states), NEVER)
    back = np.zeros((frames, states), int)
    best[0, :2] = emit[0, :2]
    for t in range(1, frames):
        stay = best[t - 1]
        step = np.r_[NEVER, stay[:-1]]
        skip_blank = np.r_[NEVER, NEVER, stay[:-2]].copy()
        skip_blank[0::2] = NEVER
        options = np.stack([stay, step, skip_blank])
        back[t] = options.argmax(0)
        best[t] = options.max(0) + emit[t]
    state = states - 1 if best[-1, states - 1] > best[-1, states - 2] else states - 2
    path = [state]
    for t in range(frames - 1, 0, -1):
        state -= back[t, state]
        path.append(state)
    return np.array(path[::-1])


def measure(logp, sounds, ids, all_ids, names):
    """One row per expected sound: [sound, human score, best frame, distance, frames, mean, best other sound]."""
    sound_logp = np.stack([np.logaddexp.reduce(logp[:, ids[s]], 1) for s, _ in sounds], 1)
    path = align(sound_logp, logp[:, BLANK])
    rows = []
    for i, (sound, score) in enumerate(sounds):
        frames = np.where(path == 2 * i + 1)[0]
        if len(frames) == 0:
            rows.append([sound, score, -20, -20, 0, 0, sound])
            continue
        window = slice(max(0, frames[0] - 2), min(len(logp), frames[-1] + 3))
        neighbours = {q for j in (i - 1, i, i + 1) if 0 <= j < len(sounds) for q in ids[sounds[j][0]]}
        others = [q for q in all_ids if q not in neighbours]
        rival = logp[window][:, others]
        rival_id = others[int(np.unravel_index(rival.argmax(), rival.shape)[1])]
        distance = float(sound_logp[window, i].max() - rival.max())
        own = sound_logp[frames, i]
        rows.append([sound, score, float(own.max()), distance, len(frames), float(np.mean(own)), names[rival_id]])
    return rows


def main():
    args = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    args.add_argument("--data", type=Path, required=True)
    args.add_argument("--split", choices=("test", "train"), required=True)
    args.add_argument("--count", type=int, required=True)
    args = args.parse_args()

    torch.set_num_threads(2)
    corpus = args.data / "speechocean762"
    vocabulary = json.loads((args.data / "m" / "vocab.json").read_text(encoding="utf-8"))
    model = Wav2Vec2ForCTC.from_pretrained(args.data / "m").eval()
    names = {i: symbol for symbol, i in vocabulary.items()}
    ids = {sound: [vocabulary[s] for s in symbols if s in vocabulary] for sound, symbols in SYMBOLS.items()}
    all_ids = sorted({i for group in ids.values() for i in group})
    scores = json.loads((corpus / "resource" / "scores.json").read_text(encoding="utf-8"))

    recordings = [line.split() for line in open(corpus / args.split / "wav.scp", encoding="utf-8")]
    random.Random(7).shuffle(recordings)
    out_path = args.data / f"f-{args.split}.jsonl"
    done = {json.loads(line)["u"] for line in open(out_path, encoding="utf-8")} if out_path.exists() else set()
    with open(out_path, "a", encoding="utf-8") as out:
        for n, (recording, wav) in enumerate(recordings[: args.count]):
            if recording in done:
                continue
            audio, _rate = soundfile.read(corpus / wav)
            audio = (audio - audio.mean()) / (audio.std() + 1e-7)
            with torch.no_grad():
                logits = model(torch.tensor(audio, dtype=torch.float32)[None]).logits[0]
            logp = torch.log_softmax(logits, -1).numpy()
            sounds = [(re.sub(r"\d", "", p), a) for w in scores[recording]["words"] for p, a in zip(w["phones"], w["phones-accuracy"])]
            out.write(json.dumps({"u": recording, "r": measure(logp, sounds, ids, all_ids, names)}, ensure_ascii=False) + "\n")
            out.flush()
            if n % 100 == 0:
                print(args.split, n, flush=True)


if __name__ == "__main__":
    main()
