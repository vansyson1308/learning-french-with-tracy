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
  -> tasks.ts      builds the message; a text over 600 characters is not sent at all, and the learner is told
  -> remote.ts     builds one POST request
  -> vault.ts      reads the key from the phone's secure store, for this request only
  -> transport.ts  https, no redirect, no cookies, 30 s, no retry
  -> the provider the learner chose, directly; there is no server of ours
  <- transport.ts  stops the download at 200 kB; the body of an error is never read
  <- remote.ts     takes the text out of the answer
  <- checks.ts     filters on words; what fails is not shown
  -> the screen, in memory only; gone when the learner moves on
```

Never sent: progress, level, other answers, recordings, transcripts, any identifier. The app adds no name, but 4 to 7
writing tasks per course ask the learner to write about themselves (name, age, city): what they write there is sent, and
the opt-in screen says so and advises an invented name. The provider also sees the network address.
Kept on the phone: the key, the provider, its address and the model, together in the secure store. Not in the learner's
progress, backups or exports. Not kept: questions, answers, a count.

## Threat model

| Threat | What is done | What is left |
|---|---|---|
| The key leaks from the phone | only in Keychain / Keystore, readable while unlocked, this device only; never in the store, a backup, a log, an error or on the screen after it is saved | a rooted phone or a malicious keyboard. The screen advises a separate key with a spending limit |
| The key goes to another host | the address is fixed for Anthropic; https only; a redirect is an error; the screen shows the host before the learner agrees | a learner who types a dishonest address. The screen says that we know nothing about it |
| More is sent than agreed | the request is built from the fields above and nothing else; tests read whole requests | personal details the learner types into an exercise |
| The learner's text gives orders to the model | it travels as JSON data below fixed instructions; the answer has a fixed shape; the plain forms of links, markup, scores, levels and requests for a key are refused | wrong or odd advice. It can change nothing: no score, no schedule, no progress |
| A false explanation | badge "AI answers", the line "believe the rule", the example checked by the app's detector, a limited word filter for "the right sentence is wrong" | **most false explanations get through**, see below |
| Unexpected cost | one request per press, one at a time, no retry, 4,096 output tokens at most | the provider's price for the model typed |
| The help reaches grading | a test follows every load (import, dynamic import, require, re-export, through any number of files): no grading, assessment, learning, session engine, trial, story, persistence or exam file reaches it, and the whole app touches it in five listed places | |
| The phone cannot delete the key | the help is off at once; the profile and the screen say that the key may still be there and offer "Delete the key" again | if the app is closed before a deletion works, the help is on again at the next start. The text says so |
| It ships by mistake | no config sets the flag (test); the bundler leaves the client, the screen and the policy text of such a build out; `check-diagnostics-export.ts --absent` fails a build that contains one of them | |

Stop: the switch in the profile, or "Turn off and delete the key" on the AI help screen. It aborts a running request and
deletes the key.

## What the checks are worth

They are filters on words, not understanding. They refuse the phrasings listed in `tutor-remote.test.ts`: the right
sentence directly called wrong, the learner's sentence directly called right, links and bare addresses, a request for a
key or password, scores and levels in digits and common words, an answer mostly in another language.

- Of 37 false explanations of the small on-device model they refuse 3.
- Twelve new sentences were written to get round the finished filter. Eleven passed, for example "Trong câu … chữ s bị
  thừa" (the s in the right sentence is one too many).
- Short answers and bare tables of forms can be refused although they are right.

So the protection is the rule text above the answer and the line that says to believe it, not the filter.

## Terms: no provider is cleared for this app

The app is offered from age 13 and each learner would use a private key. Pages read on 2026-12-22:

| Provider | What its pages say | For this app |
|---|---|---|
| Google Gemini API ([terms](https://aistudio.google.com/docs/terms), effective 2026-03-23) | users must be 18 or older; not in an app "directed towards or … likely to be accessed by individuals under the age of 18"; "for professional or business purposes, not for consumer use" | **taken out of the code** |
| Anthropic ([commercial terms](https://www.anthropic.com/legal/commercial-terms), effective 2025-06-17; [guidelines for organizations serving minors](https://support.claude.com/en/articles/9307344-responsible-use-of-anthropic-s-models-guidelines-for-organizations-serving-minors), 2026-03-16) | "Services under these Terms are not for consumer use"; a product that minors use directly should have age verification, content filtering, monitoring and reporting, say that it is an AI, and state its compliance with child-protection law; Anthropic may audit it | **not cleared**: a learner's own key is private use, and most of those measures do not exist here |
| OpenAI ([services agreement](https://openai.com/policies/services-agreement/), effective 2026-01-01; [under-18 guidance](https://developers.openai.com/api/docs/guides/safety-checks/under-18-api-guidance)) | minors only with the consent of a parent or guardian (3.3 c); the agreement does not cover services used by consumers or individuals unless it names them; no personal data of children under 13, or under the local age of digital consent, without zero data retention; safeguards for minors, and age checks where appropriate; OpenAI may audit | **not cleared**: the app asks for no consent of a parent and does not know anyone's age |
| "A service that works the same way" | unknown | unknown |

This is a reading by an AI, not legal advice. Before the switch is turned on, the terms have to be settled with each
provider that stays, in writing, and the help needs at least a gate at 18.

What they keep, from the same reading: OpenAI does not train on API content unless the customer opts in and keeps abuse
logs up to 30 days (the request sends `store: false`); Anthropic's default model here needs 30-day retention.

## Turning it on

Proposal: **off in v1.0.** The decision is the owner's. It comes after the terms are settled and after a benchmark with a
real provider (`benchmark/tutor/`).

1. Run `benchmark/tutor/run.ts` with a key; two people score it with `RUBRIC.md`.
2. Settle the terms above with each provider that stays, and build the age gate (18+) that is not there today.
3. `bunx expo install expo-secure-store` (Expo SDK 57 expects `~57.0.3`; MIT) and add it to
   `content/sources/registry.json`. On Android it brings `androidx.biometric`, whose manifest adds `USE_BIOMETRIC` and
   `USE_FINGERPRINT`: block both in `app.json`, since the app asks for no fingerprint. Its config plugin writes backup
   rules and an iOS Face ID text; `allowBackup` is already false.
4. Set `EXPO_PUBLIC_TUTOR=1` in `eas.json` and the workflow, for the build and for the export check.
5. Set a new effective date and publish the policy that `EXPO_PUBLIC_TUTOR=1 bun scripts/render-privacy-policy.ts` writes
   to `release/PRIVACY_POLICY.md` (version 2.0).
6. Fill in Data safety and App Privacy again (`DATA_SAFETY.md`, "A build with AI help") and add the store text below.
7. `bun run release:bump`, a new RC, and a test on a real phone: turn on, ask, turn off, no network, wrong key.

Store text (en): "Optional AI help: off by default. With your own key from an AI provider you can have a mistake
explained in other words. The exercise and your answer are then sent to that provider."
Store text (vi): "Trợ giúp bằng AI, không bắt buộc và tắt sẵn: dùng khóa riêng của bạn ở một nhà cung cấp AI để nhờ giải
thích lỗi. Khi đó bài tập và câu trả lời của bạn được gửi đến nhà cung cấp ấy."
