/**
 * P5h: what a course's words have in common with a language the learner already has (src/content/bridge/<lang>.json,
 * compiled from the reviewed content/bridge files). Vietnamese courses only: the notes are written in Vietnamese.
 * A course without the artifact has no links, no word pairs and no rules.
 */
import { artifactsFor } from "../content-registry";

export type BridgeLink = {
  match: "same" | "shifted" | "false";
  pos: "same" | "different";
  /** The word the learner has: Vietnamese (học sinh) or English (information). */
  word: string;
  enId?: string;
  reading?: string;
  chars?: string;
  /** What `word` means today, in Vietnamese. */
  sense: string;
  note?: string;
  /** The course sentence shows the word in an idiom: no guess is asked with it. */
  ask?: false;
};
export type RuleCase = { id: string; from: string; to: string; char?: string; shown?: string; wrong?: string[] };
export type BridgeRule = {
  id: string;
  part: "final" | "initial" | "tone" | "toneOpen";
  from: string;
  to: string;
  hits: number;
  total: number;
  examples: RuleCase[];
  heldOut: RuleCase[];
  exceptions: RuleCase[];
};
export type Bridge = { language: string; from: "vi" | "en"; links: Record<string, BridgeLink>; near: Record<string, string[]>; rules: BridgeRule[] };

export function bridgeFor(courseId: string): Bridge | null {
  return (artifactsFor(courseId).bridge as Bridge | undefined) ?? null;
}

/** The Hán-Việt link of a word, for the teach card. English links show only as a guess, once that English word is held. */
export function sinoLinkFor(courseId: string, itemId: string): BridgeLink | undefined {
  const bridge = bridgeFor(courseId);
  return bridge?.from === "vi" ? bridge.links[itemId] : undefined;
}
