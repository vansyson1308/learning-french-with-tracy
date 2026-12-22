/** P5h: two courses must not tell the learner different things about the same characters. */
import { describe, expect, test } from "bun:test";

import { bridgeLanguages, parseBridge, UNLIKE_ON_PURPOSE, unlikeDecisions, validateBridge, type BridgeFile } from "../lib/bridge";
import { loadUnihanReadings } from "../lib/hanviet";

const unihan = loadUnihanReadings();
const link = (id: string, chars: string, match: "same" | "shifted" | "false") => ({ id, chars, reading: "x y", status: "link", match, pos: "same", sense: { vi: "a" }, word: "a" });
const file = (language: string, ...entries: unknown[]) => ({ version: 1, language, from: "vi", entries }) as unknown as BridgeFile;

describe("the same characters in two courses", () => {
  test("different decisions are an error, across simplified, traditional and Japanese forms", () => {
    const errors = unlikeDecisions([file("ko", link("ko:w:a", "學校", "same")), file("zh", link("zh:w:a", "学校", "false"))], unihan);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("ko:w:a is same but zh:w:a is false");
  });

  test("equal decisions, one language, and native Japanese readings are not", () => {
    const native = { id: "ja:w:b", chars: "出口", status: "none", why: "native word" };
    expect(unlikeDecisions([file("ja", native), file("ko", link("ko:w:b", "出口", "false"))], unihan)).toEqual([]);
    expect(unlikeDecisions([file("ko", link("ko:w:a", "學校", "same")), file("zh", link("zh:w:a", "学校", "same"))], unihan)).toEqual([]);
    expect(unlikeDecisions([file("ja", link("ja:w:a", "大事", "false"), link("ja:w:c", "大事", "shifted"))], unihan)).toEqual([]);
  });

  test("every pair that is unlike on purpose still is", () => {
    const decision = new Map(
      bridgeLanguages().flatMap((l) => parseBridge(l).entries.map((e) => [e.id, e.status === "link" ? e.match : "none"] as const))
    );
    for (const pair of UNLIKE_ON_PURPOSE) {
      const [a, b] = pair.split(" ");
      expect(decision.get(a!)).toBeDefined();
      expect(decision.get(a!)).not.toBe(decision.get(b!));
    }
  });

  test("the authored files pass every rule", () => expect(validateBridge()).toEqual([]));
});
