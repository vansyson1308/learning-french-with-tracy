# Google Play Data safety — draft declaration (Phase 10 §46)

Source of truth: `PRIVACY_INVENTORY.md`. The authoritative Play Console
help article ("Provide information for Google Play's Data safety section")
was not reachable from this environment; the definitions below are from
developer.android.com (rendered) and search-visible Play Console text, and
are marked **VERIFY AT SUBMISSION**.

Definitions relied on:
- Collection = transmitting data off the user's device (Play Console
  definition; on-device-only processing is not collection).
- "Processed ephemerally" = held only in memory and no longer than needed to
  service the request in real time; such transfers are entered in the form
  but not shown as collected.
- Any data collected or shared by a third-party SDK in the app must be
  declared (developer.android.com, rendered).

## Draft form answers

| Question | Answer | Basis |
|---|---|---|
| Does your app collect or share any of the required user data types? | **No** | No network code in the app; no analytics/ads/crash SDKs; progress stays in app-private storage |
| Is all of the user data collected by your app encrypted in transit? | n/a (nothing collected) | — |
| Do you provide a way for users to request that their data is deleted? | n/a for collected data; policy states deleting the app removes all local data | `PRIVACY_POLICY.md` |
| Data types — Audio ("Voice or sound recordings") | The app declares `RECORD_AUDIO` and captures audio only after the user taps record; in Shadowing the audio stays in a temporary file on the device; in every other speaking exercise audio is handed to the Android speech recognizer (an OS component / Google app service selected by the system), which may process it off device under Google's terms; the developer never receives, stores or shares the audio | Declare **no collection by the developer**; explain in the "app functionality" description; **VERIFY** whether Play requires listing Audio as "collected — ephemeral" when the OS recognizer is network-backed |
| Data types — Files & docs | none collected. The learner can open a text, subtitle or book file to read it in the app (P5c). It comes through the system picker, is kept in app-private storage and is never transmitted | processing on the device only is not collection; no storage permission |
| Data types — App activity, App info & performance, Personal info, Messages, Photos/videos, Contacts, Location, Financial, Health, Calendar, Device IDs | none | not read; no SDKs |
| Security practices — independent security review | not applicable / no | — |
| Government / children | not directed at children; no personal data collected | — |

## Permissions the form and the listing must agree with

`RECORD_AUDIO` (runtime prompt, speech practice), `MODIFY_AUDIO_SETTINGS`,
`INTERNET` (framework default; no requests), `VIBRATE`. No foreground
service, no background microphone, no storage permissions — all removed in
Phase 10 and verified on the merged manifest.

## Internal testing vs production

- **Internal testing** (up to 100 testers, closed link): the Data safety
  form does not have to be complete before an internal-test upload, but it
  must be complete and accurate before promotion to closed/open testing or
  production, and the privacy-policy URL is required for any listing that
  requests `RECORD_AUDIO`. **VERIFY AT SUBMISSION** against the current
  Play Console prompts.
- **Production**: full Data safety form, privacy-policy URL, target API 36
  (met), and the app-access / content-rating questionnaires.

## Closed test (D-16, 2026-11-05)

The closed-testing track needs the complete form. Enter the answers above
("No data collected"); the Console-by-Console list is in
`PLAY_STORE_LISTING.md` § Data safety. Privacy policy 1.3 (2026-11-05) only
generalised the course wording; data handling is unchanged. Policy 1.4
(2026-12-22) names two new on-device records, the words met in stories and the
fitted review schedule. Nothing new leaves the device: the answers stay the same.

## A build with AI help (P5f): not the released app

The answers above are for the build without `EXPO_PUBLIC_TUTOR`, which is every build today: the AI help is not in it.
A build with it needs new answers before it is uploaded:

| Question | Answer for such a build |
|---|---|
| Collects or shares data | **Yes, optional.** The learner's sentence or text goes from the phone to the AI provider the learner chose, when the learner presses the button. We receive nothing |
| Data type | App activity → Other user-generated content; purpose: app functionality; optional; not processed ephemerally, because providers keep it for a time |
| Shared | probably exempt as a transfer the user starts and expects; **VERIFY AT SUBMISSION** and answer "shared" in case of doubt |
| Encrypted in transit | Yes (https only) |
| Deletion | the key: in the app. A message already sent: only at the provider |

Also needed: privacy policy 2.0, the terms settled with each provider (none allows
this app's 13+ audience as it is) and an 18+ gate. See `TUTOR.md`, "Terms".

## Owner-supplied items

- Privacy policy URL (text: `release/PRIVACY_POLICY.md`).
- Developer contact email shown on the listing — `duymank250997@gmail.com` (owner-supplied 2026-09-08, provisional).
