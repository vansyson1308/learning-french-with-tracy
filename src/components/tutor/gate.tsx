/**
 * The only door to the optional AI help (P5f). Without the build flag Metro answers "./surface" with an empty module
 * (scripts/lib/tutor-gate.js), and each of these is a component that shows nothing.
 *
 * None of them takes a callback: what the AI says can be read on the screen and reaches nothing else.
 */
import { TUTOR_BUILT } from "@/lib/tutor/flag";

import type * as Surface from "./surface";

// eslint-disable-next-line @typescript-eslint/no-require-imports
const surface = TUTOR_BUILT ? (require("./surface") as Partial<typeof Surface>) : null;
const Nothing = () => null;

/** "Tại sao?" under the rule a wrong answer broke. */
export const ExplainHelp: typeof Surface.ExplainHelp = surface?.ExplainHelp ?? Nothing;
/** "Gợi ý" under the learner's own text, after the app has checked it. */
export const WritingHelp: typeof Surface.WritingHelp = surface?.WritingHelp ?? Nothing;
/** The entry in the profile, with the switch that turns it off. */
export const TutorSettings: typeof Surface.TutorSettings = surface?.TutorSettings ?? Nothing;
