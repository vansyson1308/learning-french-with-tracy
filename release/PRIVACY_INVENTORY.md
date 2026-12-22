# Runtime data-flow inventory (Phase 10 §41)

Every place learner data is read, written, kept, or could leave the device,
with the evidence in the source tree. This is the fact base for
`PRIVACY_POLICY.md`, `APP_PRIVACY.md` and `DATA_SAFETY.md`.

| # | Flow | What | Where it lives | Leaves the device? | Evidence |
|---|---|---|---|---|---|
| 1 | Learning progress | completed lessons, XP, streaks, mistakes, checkpoint attempts + placement result (per course), settings (theme, goal, onboarding, UI language) | zustand `persist` → AsyncStorage key `progress-v2`, version 4 (≈ 20 KB after fifty heavy days; never carries cards or the review log) | No | `src/lib/store.ts`, `src/lib/persistence/migrations.ts` |
| 1b | Learner history | FSRS cards (recognize / listen / speak) and the review log, per course; a wrong answer in the log also notes the word that was chosen | the learner store: expo-sqlite database `learner-v4.db` in the app's private documents directory (native); a JSON document under AsyncStorage key `learner-v4` on web and in tests; unflushed session deltas in AsyncStorage key `learner-pending-v4` until the session completes; one-time safety copy `progress-before-v4-<stamp>.json` in the documents directory when a pre-v4 blob is first moved | No | `src/lib/persistence/learner*.ts`, `learner-bootstrap.test.ts`, `soak-two-courses.test.ts` |
| 1c | Words met in stories (P5i) and the fitted review schedule (P5a) | per note: time, course, story, sentences read or heard, word looked up, answer to a question inside a story; at most the latest 500. The fitted schedule: 21 numbers per language and how well they predicted | the same `progress-v2` blob (`encounters`, `storyRecall`, `memoryFits`); included in backups the learner exports | No | `src/lib/stories/encounters.ts`, `src/lib/learning/memory-fit.ts`, `migrations-v13.test.ts` |
| 1d | Trials of two ways of learning (P5j); none until the learner starts one | per word of a running trial: its id, group, time, whether it was remembered and after how many days; at most 1,200 words. When it ends: the counts, the median days, and the days it started and ended | the same `progress-v2` blob (`trials`); included in backups the learner exports | Only the counts and median days of a result, only when the learner shares the file (no words, no dates) | `src/lib/trial/trial.ts` (`endTrial`, `shareable`), `src/app/trial.tsx`, `migrations-v15.test.ts` |
| 1e | Grammar rules the learner broke (P5e) | per rule: the time and an 8-digit hash of the course's own sentence for at most 10 mistakes, and when the rule was last written correctly. No text of the learner and no hash of it. A rule broken in two sentences also has a review card and log entries (1b) | the same `progress-v2` blob (`grammar`); included in backups the learner exports | No | `src/lib/grammar/progress.ts`, `migrations-v16.test.ts`, `grammar-progress.test.ts` |
| 2 | Lexicon | read-only French dictionary | bundled SQLite asset (`assets/lexicon/*.db`) + JSON fallback on web; opened read-only | No | `src/lib/lexicon/*`, `src/content/lexicon/db-asset.ts` |
| 3 | Speech recognition | audio captured only after the learner taps record; recognized text (n-best) used to grade | OS speech service via `expo-speech-recognition`; on-device requested when `frenchOnDeviceModelInstalled`; otherwise the OS may use the platform provider's network service | **Possibly, by the OS** — never by the app; the app has no server | `src/lib/speech/expo-adapter.ts` (`requiresOnDeviceRecognition`), disclosure UI in `checkpoint/[id].tsx` and `speak-record-control.tsx` |
| 4 | Speech transcripts | interim/final transcripts | React state for the current attempt only; never in zustand / AsyncStorage / backups | No | `src/lib/speech/use-speech-attempt.ts`; `grep transcript src/lib/store.ts src/lib/persistence` → no hits |
| 5 | Attempt recordings | WAV of a practice attempt for own-voice replay (practice mode only, when `recordingPersistenceAvailable`) | `Paths.cache/speech-attempts/attempt-<id>.wav`; deleted per step and swept at session boundaries; scored checks never persist | No | `src/lib/speech/speech-cache.ts`, `speak-record-control.tsx:149` (`persistRecording: !scored && …`) |
| 6 | Audio playback | bundled MP3 clips + device TTS fallback | app bundle; `expo-speech` device synthesis | No (device TTS is an OS component) | `src/lib/audio.ts` |
| 7 | Backup export | JSON envelope (version 2): the `state` half (flow 1) + the `learner` half (flow 1b) with a manifest of counts; version-1 envelopes still import | written to the app's document directory then handed to the system share sheet, only on the learner's tap | Only where the learner sends it | `src/lib/persistence/backup*.ts`, `profile.tsx` Export row |
| 8 | Backup import | a file the learner picks | read via the system document picker; validated and migrated in a scratch state before commit; the commit replaces both halves as one logical transaction with an automatic `progress-before-import-<stamp>.json` safety copy and a rollback file (deleted after read-back verification) in the documents directory | No | `backup-core.ts` (fail-closed validation), `backup.ts` (`commitImport`), `backup-v2.test.ts` |
| 9 | External links | none opened; `Linking.openSettings()` only (system Settings for permissions) | — | No | `grep openURL src` → none |
| 10 | Network | none in a released build. The source has one `fetch`, in the optional AI help (row 11); it is left out of the bundle, and refuses to run, unless the build sets `EXPO_PUBLIC_TUTOR=1`, which no build does | — | No | `release-hygiene.test.ts`, `src/lib/tutor/transport.ts`, `scripts/check-diagnostics-export.ts --absent` |
| 11 | AI help (P5f) | not in a released build. In a build with the flag, after the learner turns it on and presses a button: the exercise, the rule or missing points, and the learner's own sentence or text | the learner's key, provider and model in the phone's secure store; questions and answers in memory only | **Not today.** With the flag: to the provider the learner chose, never to us | `release/TUTOR.md`, `tutor-seam.test.ts`, `tutor-remote.test.ts`, `integration-tests/tutor-off.test.tsx` |
| 12 | Third-party SDKs | Expo, React Native, ts-fsrs, zustand, async-storage, expo-sqlite, expo-localization (reads the device's language list locally to pick the UI language; nothing leaves the device), gesture-handler, reanimated, screens, safe-area-context, expo-speech-recognition; **no analytics, ads, crash reporting** | — | No | `ls node_modules | grep -iE "analytics\|firebase\|sentry\|…"` → none |
| 13 | Logging | `console.info` of a migration COUNT; `console.warn` of an FSRS error object | dev console only | No | `migrations.ts:218`, `engine.ts:171`; no learner content logged |
| 14 | Identifiers | none: no device id, advertising id, account, or push token is read | — | No | `expo-device` is installed but not imported by app code (`grep -rn "expo-device" src` → none) |

## Consequences for the store forms

- Apple "collect" = transmitted off device and retained beyond servicing the
  request. Flows 1–2, 4–8, 11–14 never transmit. Flow 3 is a transmission by
  the operating system's own service, not by the app or a partner SDK the
  app embeds; Apple attributes OS-provided speech recognition to the
  platform, and the app receives only text it does not retain. Draft answer:
  **Data Not Collected** (see `APP_PRIVACY.md` for the reasoning and the
  reviewer note).
- Google "collection" = transmitting off the user's device. Same analysis;
  the app declares `RECORD_AUDIO`, so the Data safety form must explain that
  audio is processed by the OS speech service and is not collected by the
  developer (see `DATA_SAFETY.md`).
