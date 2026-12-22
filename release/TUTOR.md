# AI help with the learner's own key (P5f)

**State: in the source, in no build.** `EXPO_PUBLIC_TUTOR` is set nowhere, so the released app has no setting, no
button, no screen and no request for it, and the published privacy policy is true as it stands. This file says what a
build with the switch on would do, and what must happen first.

## What it does

| | "Why?" (Tại sao?) | "Hints" (Gợi ý) |
|---|---|---|
| Where | in the rule box, after the app has named a broken rule (P5e) | under a guided writing task that is not scored, after the app's own feedback |
| Sent | course language, title and text of the rule, meaning, the learner's sentence, the right sentences | course language, the instruction, the points the app did not find, the learner's text |
| Shown | up to three sentences, and one example pair when the app's own detector agrees with it | one to three hints, never a score |

Nowhere else: not in checkpoints, exams, placement or trials, not after speaking (a transcript never leaves the speech
step) and not in conversations.

## Data flow

```
learner presses the button
  -> tasks.ts      builds the message; a text over 600 characters is not sent
  -> remote.ts     builds one POST request
  -> vault.ts      reads the key from the phone's secure store, for this request only
  -> transport.ts  https, no redirect, no cookies, 30 s, no retry
  -> the provider the learner chose, directly; there is no server of ours
  <- remote.ts     takes the text out of the answer; the body of an error is never read
  <- tasks.ts      checks everything again; what fails is not shown
  -> the screen, in memory only; gone when the learner moves on
```

Never sent: progress, level, other answers, recordings, transcripts, the learner's name, any identifier. The provider
sees the network address and what the learner typed into the exercise.
Kept on the phone: the key, the provider, its address and the model, together in the secure store. Not in the learner's
progress, backups or exports. Not kept: questions, answers, a count.

## Threat model

| Threat | What is done | What is left |
|---|---|---|
| The key leaks from the phone | only in Keychain / Keystore, readable while unlocked, this device only; never in the store, a backup, a log, an error or on the screen after it is saved | a rooted phone or a malicious keyboard. The screen advises a separate key with a spending limit |
| The key goes to another host | the address is fixed for Gemini and Anthropic; https only; a redirect is an error; the screen shows the host before the learner agrees | a learner who types a dishonest address. The screen says that we know nothing about it |
| More is sent than agreed | the request is built from the fields above and nothing else; tests read whole requests | personal details the learner types into an exercise |
| The learner's text gives orders to the model | it travels as JSON data below fixed instructions; the answer has a fixed shape; links, markup, scores and levels are refused | wrong or odd advice. It can change nothing: no score, no schedule, no progress |
| A false explanation | badge "AI answers", the line "believe the rule", the example checked by the app's detector, an answer that calls the right sentence wrong is refused | **the checks see form, not truth.** Of the 37 false on-device explanations they refuse 3 |
| Unexpected cost | one request per press, one at a time, no retry, answer length capped | the provider's price for the model typed |
| The help reaches grading | import tests: no grading, assessment, learning, session engine, trial, ear, story, persistence or exam module can import it, and it imports none of them | |
| It ships by mistake | no config sets the flag (test); the bundler leaves the client and the screen out; `check-diagnostics-export.ts --absent` fails a build that contains a provider's host or the screen | |

Stop: Profile → AI help → "Turn off and delete the key". It aborts a running request, deletes the key, and says so if the
phone could not delete it.

## What the providers say (read 2026-12-22; read again before turning it on)

- **OpenAI:** API content is not used for training unless the customer opts in; abuse logs up to 30 days. The request
  sends `store: false`.
- **Google Gemini API** (terms effective 2026-03-23): users must be 18 or older; the API may not be used in apps directed
  at, or likely to be used by, people under 18; it is for professional or business purposes, not consumer use; in the
  EEA, Switzerland and the UK only the paid service may be offered. On the unpaid service people may read the content
  and it may improve products. **This app is offered from age 13, so Gemini probably has to be taken out before a build
  is given to anyone.** It is one entry of `VENDORS`.
- **Anthropic:** the default model needs 30-day retention.

## Turning it on

The decision is the owner's, and it comes after a benchmark with a real provider (`benchmark/tutor/`).

1. Run `benchmark/tutor/run.ts` with a key; two people score it with `RUBRIC.md`.
2. Decide which providers stay, given their terms on age and use.
3. `bunx expo install expo-secure-store` (Expo SDK 57 expects `~57.0.3`; MIT) and add it to
   `content/sources/registry.json`. On Android it brings `androidx.biometric`, whose manifest adds `USE_BIOMETRIC` and
   `USE_FINGERPRINT`: block both in `app.json`, since the app asks for no fingerprint. Its config plugin writes backup
   rules and an iOS Face ID text; `allowBackup` is already false.
4. Set `EXPO_PUBLIC_TUTOR=1` in `eas.json` and the workflow, for the build and for the export check.
5. Set a new effective date and publish the policy that `EXPO_PUBLIC_TUTOR=1 bun scripts/render-privacy-policy.ts` prints
   (version 2.0).
6. Fill in Data safety and App Privacy again (`DATA_SAFETY.md`, "A build with AI help") and add the store text below.
7. `bun run release:bump`, a new RC, and a test on a real phone: turn on, ask, turn off, no network, wrong key.

Store text (en): "Optional AI help: off by default. With your own key from an AI provider you can have a mistake
explained in other words. The exercise and your answer are then sent to that provider."
Store text (vi): "Trợ giúp bằng AI, không bắt buộc và tắt sẵn: dùng khóa riêng của bạn ở một nhà cung cấp AI để nhờ giải
thích lỗi. Khi đó bài tập và câu trả lời của bạn được gửi đến nhà cung cấp ấy."
