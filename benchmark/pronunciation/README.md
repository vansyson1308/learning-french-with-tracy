# Can the app tell a learner which sound was wrong?

Measured on 2026-12-22 for milestone P5d. **No.** The app therefore gives no verdict on pronunciation; it offers shadowing, where the learner compares (`src/app/shadowing.tsx`).

## The question

Feedback on pronunciation that was right 66 % of the time helped 30 learners as much as feedback that was always right; feedback that was right 33 % of the time did not help (`plan/research/EVIDENCE.md`, E37). One small study, so we set the bar at 75 %: a sound gets feedback only when a "this was wrong" verdict is right at least three times out of four.

## What was measured

- Recordings: 1,126 of the 5,000 of speechocean762 (1,000 drawn at random from its test part, 126 from its train part), 209 speakers, 21,165 sounds scored by five people.
- Model: `facebook/wav2vec2-lv-60-espeak-cv-ft` (Apache-2.0), which writes phones. `features.py` lines the expected sounds up with the audio and notes how sure the model is of each.
- `analyse.py` learns, for each sound, to tell the wrong ones from these numbers, always tested on speakers it has not seen.
- A sound counts as wrong when the raters gave it 1 or less of 2 on average. In this corpus 1 means "right, with a heavy accent" and 0 means "wrong or missing", so accents are included.

## The result (`result-speechocean762.txt`)

- The model's number and the human score correlate at 0.41. The prompt asked for 0.5.
- 4.5 % of the sounds are wrong. With so few, a scorer that looks good on paper (balanced accuracy around 0.8) still sends mostly false alarms.
- 31 of the 39 sounds have at least 10 wrong examples. Set to find half of the wrong ones, a verdict reaches 75 % in most groupings of the speakers for three sounds: S in 19 of 20 groupings, F in 18, HH in 11. For 23 sounds it never does. For most sounds between 10 % and 67 % of the verdicts are right.
- F has 10 wrong examples, HH has 11, S has 30. Two or three sounds on so little evidence are not a feature.
- Set to find only a fifth of the wrong ones, more sounds pass, but on 2 to 11 verdicts each.
- The model is a file of 1.26 GB. A model for a phone would be far smaller. We did not measure one; we have no reason to expect it to do better.
- The speakers are Mandarin speakers of English, adults and children. Nobody here spoke Vietnamese.

## Running it again

Nothing of the corpus or of the model is in this repository or in the app. Download both, then:

    pip install numpy scipy scikit-learn soundfile torch transformers
    python3 features.py --data DIR --split test --count 1000
    python3 features.py --data DIR --split train --count 126
    python3 analyse.py DIR/f-test.jsonl DIR/f-train.jsonl > result-speechocean762.txt

`DIR` holds `speechocean762/` (from https://www.openslr.org/101/) and `m/` (the files of https://huggingface.co/facebook/wav2vec2-lv-60-espeak-cv-ft).

## What a second try would need

1. Recordings of Vietnamese learners, in the language they learn, with a human score for each sound: the errors of Vietnamese speakers are others than those of Mandarin speakers (final consonants, for example). We know of no open corpus of this kind, but we did not search for one systematically.
2. At least some 50 wrong examples of each sound that is to get feedback, from many speakers, and a licence that allows the use.
3. A phone model small enough for a mid-range phone, measured in the same way, with the same bar.

## Attribution

speechocean762: Junbo Zhang, Zhiwen Zhang, Yongqing Wang, Zhiyong Yan, Qiong Song, Yukai Huang, Ke Li, Daniel Povey, Yujun Wang, "speechocean762: An Open-Source Non-native English Speech Corpus For Pronunciation Assessment", Interspeech 2021. Provided by SpeechOcean and Xiaomi, https://www.openslr.org/101/, CC BY 4.0. We used it only to compute the numbers in the result file.
