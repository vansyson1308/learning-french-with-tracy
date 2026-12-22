/** release/PLAY_STORE_LISTING_V1.md: Google's limits, every shipped course named, and the claims policy of STORE_METADATA_FINAL.md. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";

import { V1_COURSES, courseRow } from "../v1-acceptance";

const page = readFileSync("release/PLAY_STORE_LISTING_V1.md", "utf8");
const block = (name: string) => new RegExp(`<!-- ${name} -->\\n\`\`\`text\\n([\\s\\S]*?)\\n\`\`\``).exec(page)?.[1] ?? "";
const length = (s: string) => [...s].length;
const NAMES: Record<string, [vi: string, en: string]> = {
  en: ["Anh", "English"], fr: ["Pháp", "French"], es: ["Tây Ban Nha", "Spanish"], de: ["Đức", "German"], it: ["Ý", "Italian"], pt: ["Bồ Đào Nha", "Portuguese"], ja: ["Nhật", "Japanese"], zh: ["Trung", "Chinese"], ko: ["Hàn", "Korean"],
};

describe("the v1.0 store listing", () => {
  test("Google's limits", () => {
    for (const l of ["vi", "en"]) {
      expect(length(block(`${l}-short`))).toBeGreaterThan(20);
      expect(length(block(`${l}-short`))).toBeLessThanOrEqual(80);
      expect(length(block(`${l}-full`))).toBeGreaterThan(1000);
      expect(length(block(`${l}-full`))).toBeLessThanOrEqual(4000);
      expect(length(block(`${l}-new`))).toBeLessThanOrEqual(500);
    }
  });

  test("the courses it names are the courses in the app", () => {
    for (const id of V1_COURSES) {
      const [vi, en] = NAMES[id.split("-")[0]!]!;
      const shipped = courseRow(id) !== null;
      expect([id, block("vi-full").includes(`Tiếng ${vi}`)]).toEqual([id, shipped]);
      expect([id, block("en-full").split("\n").some((line) => line.startsWith("•") && line.includes(en))]).toEqual([id, shipped]);
    }
  });

  test("the claims policy", () => {
    for (const l of ["vi", "en"]) {
      const text = `${block(`${l}-short`)}\n${block(`${l}-full`)}\n${block(`${l}-new`)}`;
      expect(text).not.toMatch(/100\s?%|sẽ đỗ|đảm bảo đỗ|guarantee|fluent|thành thạo|số 1|#1|best app|tốt nhất|native speaker recordings/i);
      expect(text).toMatch(l === "vi" ? /không phải chứng chỉ/ : /not a certificate/);
      expect(text).toMatch(l === "vi" ? /chưa qua giáo viên bản ngữ/ : /not yet by native-speaker teachers/);
    }
  });
});
