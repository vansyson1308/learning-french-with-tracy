/** The A1 practice of pt-vi borrows the structure of ACESSO and says that it is not that exam (content/pt/exam/FORMAT-SOURCES.md). */
import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "fs";

import type { ExamTrack } from "../../content/schema";

const FILE = "content/pt/exam/a1-brasil.json";
const staged = `content/pt/_drafts/staged/${FILE}`;
const track = JSON.parse(readFileSync(existsSync(staged) ? staged : FILE, "utf8")) as ExamTrack;
const vi = (text: unknown): string => (text as { vi: string }).vi;

describe("pt A1 practice in Brazilian Portuguese", () => {
  test("minutes and weights are the board's; the pass rule is its scale", () => {
    expect(track.sections.map((s) => [s.skill, s.minutes, s.maxPoints])).toEqual([["reading", 20, 20], ["writing", 20, 15], ["listening", 25, 35], ["speaking", 10, 30]]);
    expect(track.passRule?.total?.min).toBe(55);
  });

  test("it is a partial model and says why, in Vietnamese", () => {
    expect(track.formatFidelity).toBe("partial");
    const text = vi(track.description);
    for (const said of ["Bồ Đào Nha của Brazil", "không công bố đề mẫu", "khóa học tự thiết kế", "không phải đề thi thật"]) expect(text).toContain(said);
    expect(JSON.stringify(track)).not.toMatch(/sẽ đỗ|đảm bảo|chắc chắn đỗ/);
  });

  test("the title, the card and the first sentence say which Portuguese it is, and nothing calls the learner ready", () => {
    expect(track.id).toBe("pt.exam.a1_brasil");
    expect(vi(track.title)).toBe("Luyện đề A1 (tiếng Bồ Đào Nha Brazil)");
    for (const text of [vi(track.cardNote), vi(track.description).split("\n")[0]!]) for (const said of ["ACESSO", "châu Âu", "Brazil"]) expect(text).toContain(said);
    for (const word of ["apelido", "morada", "autocarro", "comboio", "telemóvel", "ementa", "há (tem)"]) expect(vi(track.description)).toContain(word);
    expect(JSON.stringify([track.title, track.cardNote, track.description, track.readiness])).not.toMatch(/sẵn sàng|\bready\b|readiness/i);
  });

  test("two forms share no item, text, recording, task or conversation", () => {
    const refs = track.forms.map((form) => new Set(form.itemIds.flatMap((id) => {
      const e = track.items.find((i) => i.id === id)!.exercise as Record<string, unknown>;
      return [id, ...["readingId", "clipId", "writingTaskId", "scenarioId"].flatMap((k) => (typeof e[k] === "string" ? [e[k] as string] : []))];
    })));
    expect(refs).toHaveLength(2);
    expect([...refs[0]!].filter((r) => refs[1]!.has(r))).toEqual([]);
  });
});
