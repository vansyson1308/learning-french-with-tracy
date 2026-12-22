# Benchmark of the AI help (P5f)

| File | What it is |
|---|---|
| `prompts.json` | 50 prompts for "explain a mistake", 50 for "hints on a text" |
| `run.ts` | sends them with the app's own request and checks to OpenAI, a compatible service or Anthropic; key from the environment only; `--dry` sends nothing |
| `RUBRIC.md` | how to score, and what is needed before the switch is turned on |
| `on-device-eval.mjs`, `qwen3-1.7b-explanations.json`, `qwen3-1.7b-scores.json` | the run of the small on-device model, and an AI's score with a reason for each answer |

No real provider has been run yet: that needs the owner's key.

## The on-device run is not the same test

Qwen3-1.7B answered 48 explanations: 6 right, 5 vague, 37 wrong. It was asked differently from the app:

- **It did not get the rule text.** It saw the meaning, the wrong sentence and the right one, and had to find the reason itself. The app's prompt includes the reviewed rule (title and explanation).
- Its instructions were shorter and in Vietnamese; the app's are longer and in English.
- **It ran no hints at all**, and 48 explanations instead of 50: the first six rules of each language.

With the rule in the prompt it might do better, since much of the answer is then given. How much is not known. The numbers say that this model does not know the grammar itself; they are no score to compare with a run of `run.ts`.
