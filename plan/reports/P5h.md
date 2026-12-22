# P5h: cầu ngôn ngữ (Hán-Việt và từ giống nhau giữa các khoá)

Branch `phase-5/language-bridge`. Data in `content/bridge/`, written from the reviewed drafts by `bun scripts/bridge-import.ts` and checked by the compiler.

## What a learner gets
- **A guess before a word is taught.** At most five a session, in a sentence, with the Hán-Việt reading or the English word they have learned. A false friend appears only in a sentence that shows its real meaning. The guess is no evidence: it is not scored, not stored, and the word keeps its normal first review.
- **Sound rules, with their figure.** "Đúng 24 trên 30 chữ trong khoá này", computed from the course's own words, never written by hand, and shown with an exception.
- **Words you nearly know.** The second course lists the words that share origin and meaning with words held in another language, and asks up to six. Only an answered word gets a card.
- **Giữ ấm.** At most five due words of the other language, in a session of their own, never one that means what today's session teaches (E17). A switch in the profile turns it off.

## Data
@@data@@

## Engine
- `scripts/lib/bridge.ts`, `bridge-rules.ts`: the compiler refuses a link without a reading, sense or note where one is due, and fails on a word with two or more Han characters that has neither a link nor an explicit `none`.
- `src/lib/bridge/`: `predict.ts` (the question), `near.ts`, `keep-warm.ts`, `other-courses.ts`. The other courses' cards are read from the learner store on the device; nothing is written there by reading, nothing leaves the device.
- The plan of a course without bridge data is byte for byte the plan it was: the guess draws from its own random stream.
- The Today tab now previews the plan the session really composes (`today-snapshot.ts`); the two used to be built twice.
- Migration v11 adds `keepWarm` (on by default), with a fixture and backup round trips.

## Review (D-10)
@@review@@

## Gates
@@gates@@

## Limits
- No wording says that the bridge makes learning faster: the evidence is mixed (`plan/research/EVIDENCE.md`). P5j may measure it.
- A warm review runs in the other course, because sessions, audio and cards belong to the active course. If the app is closed in the middle, it opens in that course.
- False friends whose English word our English course does not teach are kept in `content/bridge/_drafts/*.missing.jsonl` and not used.
- German has one sound rule, and it is not asked: too few words support a second.
- Portuguese data comes with P3d-pt.
