#!/usr/bin/env python3
"""How often is a "this sound was wrong" verdict right, sound by sound?

Input: the files features.py writes (one JSON line per recording: "u" the
recording's id, "r" one entry per sound: [sound, human score 0-2, best frame of
the sound, distance to the best other sound, frames, mean, best other sound]).

A sound counts as wrong when the five raters gave it 1 or less on average
(1 = heavy accent, 0 = wrong or missing). For each sound a logistic regression
on the four numbers of the model learns to find the wrong ones. It is always
tested on speakers it has not seen (5 groups of speakers). A verdict is worth
showing when it is right at least 75 % of the time (EVIDENCE E37; the margin is
ours) while it finds half of the wrong sounds.

The number of wrong examples is small, so the result depends on how the
speakers are grouped. The last column repeats the test with 20 groupings.

    pip install numpy scipy scikit-learn
    python3 analyse.py f-test.jsonl f-train.jsonl > result-speechocean762.txt
"""

import collections
import json
import sys

import numpy as np
from scipy.stats import pearsonr
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import GroupKFold, cross_val_predict

WRONG_AT_MOST = 1.0
MIN_WRONG = 10  # with fewer wrong examples nothing can be said about a sound
GATE = 0.75
SPLITS = 20


def read(paths):
    """sound -> rows of (four numbers of the model, human score, speaker)."""
    sounds = collections.defaultdict(list)
    recordings = set()
    for path in paths:
        for line in open(path, encoding="utf-8"):
            recording = json.loads(line)
            recordings.add(recording["u"])
            speaker = int(recording["u"][:5])  # 000030012 is recording 0012 of speaker 0003
            for sound, score, best, distance, frames, mean, _other in recording["r"]:
                sounds[sound].append((best, distance, frames, mean, score, speaker))
    return {k: np.array(v) for k, v in sorted(sounds.items())}, len(recordings)


def held_out_scores(x, wrong, speakers, split):
    """Probability "wrong" of every example, from a model that never saw its speaker. split 0 = the fixed grouping."""
    folds = GroupKFold(5) if split == 0 else GroupKFold(5, shuffle=True, random_state=split)
    model = LogisticRegression(class_weight="balanced", max_iter=500)
    return cross_val_predict(model, x, wrong, groups=speakers, cv=folds, method="predict_proba")[:, 1]


def precision(scores, wrong, caught):
    """With the threshold that finds this share of the wrong ones: (right verdicts, all verdicts)."""
    flagged = scores >= np.quantile(scores[wrong == 1], 1 - caught)
    return int(wrong[flagged].sum()), int(flagged.sum())


def balanced_accuracy(scores, wrong):
    """The best of 49 thresholds, chosen on the same data: an upper estimate."""
    cuts = np.quantile(scores, np.linspace(0.02, 0.98, 49))
    return max(((scores >= c)[wrong == 1].mean() + (scores < c)[wrong == 0].mean()) / 2 for c in cuts)


def main(paths):
    sounds, recordings = read(paths)
    everything = np.concatenate(list(sounds.values()))
    r = pearsonr(np.clip(everything[:, 1], -15, 15), everything[:, 4])[0]
    speakers = len(set(everything[:, 5]))
    print(f"recordings {recordings}  speakers {speakers}  sounds {len(everything)}")
    print(f"correlation of the distance with the human score {r:.3f}")
    print(f"share of wrong sounds (score <= 1) {(everything[:, 4] <= WRONG_AT_MOST).mean():.3f}")
    print()
    print("half / fifth: verdicts that are right / all verdicts, when half / a fifth of the wrong sounds are found")
    print(f"splits: in how many of {SPLITS} groupings of the speakers the 'half' share is at least {GATE:.0%}")
    print()
    print(f"{'sound':<6}{'n':>5}{'wrong':>7}{'AUC':>7}{'half':>10}{'':>6}{'fifth':>9}{'':>6}{'bal.acc':>9}{'splits':>8}")
    for sound, rows in sounds.items():
        wrong = (rows[:, 4] <= WRONG_AT_MOST).astype(int)
        if wrong.sum() < MIN_WRONG:
            print(f"{sound:<6}{len(rows):>5}{wrong.sum():>7}   too few wrong examples")
            continue
        x = np.clip(rows[:, :4], -20, 20)
        scores = held_out_scores(x, wrong, rows[:, 5], 0)
        half, fifth = precision(scores, wrong, 0.5), precision(scores, wrong, 0.2)
        passed = 0
        for split in range(1, SPLITS + 1):
            right, flags = precision(held_out_scores(x, wrong, rows[:, 5], split), wrong, 0.5)
            passed += right / flags >= GATE
        cells = "".join(f"{f'{a}/{b}':>10}{a / b:>6.2f}" if i == 0 else f"{f'{a}/{b}':>9}{a / b:>6.2f}" for i, (a, b) in enumerate((half, fifth)))
        print(f"{sound:<6}{len(rows):>5}{wrong.sum():>7}{roc_auc_score(wrong, scores):>7.2f}{cells}{balanced_accuracy(scores, wrong):>9.2f}{passed:>8}")


if __name__ == "__main__":
    main(sys.argv[1:])
