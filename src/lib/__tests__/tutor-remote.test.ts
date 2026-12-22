/** P5f: what leaves the phone, what may come back, and what happens to everything else. No test here opens a connection. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";
import path from "path";

import { grammarFor } from "../grammar/content";
import { createTutorClient } from "../tutor/client";
import { TUTOR_BUILT } from "../tutor/flag";
import type { ExplainTask, HintsTask } from "../tutor/provider";
import { buildRequest, failureOf, RemoteByoKeyProvider, readReply, readSetup, safeBaseUrl, VENDORS, type HttpRequest, type RemoteConfig, type Transport, type Vendor } from "../tutor/remote";
import { MAX_SENT, promptFor, readFeedback } from "../tutor/tasks";
import { fetchTransport, readCapped } from "../tutor/transport";
import type { Vault } from "../tutor/vault";

const ROOT = path.resolve(import.meta.dir, "../../..");
const KEY = "test-key-not-real";
const rule = grammarFor("en-vi")!.byId.get("en:rule:third-person-s")!;
const EXPLAIN: ExplainTask = {
  kind: "explain", courseId: "en-vi", ruleId: rule.id, targetLanguage: "English", explainIn: "Vietnamese",
  rule: { title: rule.title, text: rule.explain }, meaning: "Cô ấy làm việc ở nhà máy.", wrong: "She work in a factory.", right: ["She works in a factory."],
};
const HINTS: HintsTask = { kind: "hints", targetLanguage: "English", explainIn: "Vietnamese", instruction: "Viết cho chủ nhà.", missing: ["lời chào"], text: "I am Lan. I need key." };
const GOOD = { explanation: "Chủ ngữ là một người khác nên động từ thêm s: works.", example_wrong: "He work here.", example_right: "He works here." };
const GOOD_HINTS = { hints: [{ quote: "I need key", hint: "Trước một vật cụ thể cần có một từ nhỏ như the." }, { quote: "", hint: "Bạn chưa chào chủ nhà." }] };
const CONFIG = (vendor: Vendor): RemoteConfig => ({ vendor, baseUrl: VENDORS[vendor].baseUrl, model: VENDORS[vendor].model });
/** The answer envelope of each vendor. */
const ENVELOPE: Record<Vendor, (text: string) => unknown> = {
  openai: (content) => ({ choices: [{ finish_reason: "stop", message: { role: "assistant", content, refusal: null } }] }),
  anthropic: (text) => ({ stop_reason: "end_turn", content: [{ type: "thinking", thinking: "" }, { type: "text", text }] }),
};
const VENDOR_IDS = Object.keys(VENDORS) as Vendor[];

describe("requests", () => {
  const request = (vendor: Vendor, config = CONFIG(vendor)) => buildRequest(config, KEY, promptFor(EXPLAIN));

  test("each vendor's address, headers and schema field", () => {
    const openai = request("openai");
    expect(openai.url).toBe("https://api.openai.com/v1/chat/completions");
    expect(openai.headers).toEqual({ "Content-Type": "application/json", Authorization: `Bearer ${KEY}` });
    expect(JSON.parse(openai.body)).toMatchObject({ model: "gpt-6.2-sol", store: false, max_completion_tokens: 4096, response_format: { type: "json_schema", json_schema: { strict: true, name: "explain_mistake" } } });

    const anthropic = request("anthropic");
    expect(anthropic.url).toBe("https://api.anthropic.com/v1/messages");
    expect(anthropic.headers).toEqual({ "Content-Type": "application/json", "x-api-key": KEY, "anthropic-version": "2026-10-21" });
    const body = JSON.parse(anthropic.body);
    expect(body.output_config.format.type).toBe("json_schema");
    for (const removed of ["temperature", "top_p", "top_k", "thinking"]) expect(body[removed]).toBeUndefined();
  });

  test("a compatible service gets the plain, older fields at its own address", () => {
    const { url, body } = request("openai", { vendor: "openai", baseUrl: "https://llm.example.org/api/v1", model: "some/model" });
    expect(url).toBe("https://llm.example.org/api/v1/chat/completions");
    const sent = JSON.parse(body);
    expect(sent.max_tokens).toBe(4096);
    expect(sent.store).toBeUndefined();
    expect(sent.messages[0].role).toBe("system");
  });

  test("the key is in one header only: not in the address, not in the body", () => {
    for (const vendor of VENDOR_IDS) {
      const { url, body, headers } = request(vendor);
      expect(url + body).not.toContain(KEY);
      expect(Object.values(headers).filter((v) => v.includes(KEY)).length).toBe(1);
    }
  });

  test("the data sent is the task and the learner's own words, and nothing else", () => {
    expect(JSON.parse(promptFor(EXPLAIN).user)).toEqual({ rule: { title: rule.title, text: rule.explain }, meaning: EXPLAIN.meaning, learner_sentence: EXPLAIN.wrong, right_sentences: EXPLAIN.right });
    expect(JSON.parse(promptFor(HINTS).user)).toEqual({ task: HINTS.instruction, not_found: HINTS.missing, learner_text: HINTS.text });
    const { system, user } = promptFor(EXPLAIN);
    expect(system + user).not.toContain("en-vi");
    expect(system + user).not.toContain("en:rule");
  });

  test("a text over the limit is not sent at all, not even a part of it, and the key is not read", async () => {
    let touched = 0;
    const count = async () => (touched++, null as never);
    const provider = new RemoteByoKeyProvider(CONFIG("openai"), count, count);
    const long = "a".repeat(MAX_SENT + 1);
    expect(await provider.ask({ ...HINTS, text: long })).toEqual({ ok: false, reason: "tooLong" });
    expect(await provider.ask({ ...EXPLAIN, wrong: long })).toEqual({ ok: false, reason: "tooLong" });
    expect(touched).toBe(0);
    const fits = ` ${"a".repeat(MAX_SENT)} `;
    expect(JSON.parse(promptFor({ ...HINTS, text: fits }).user).learner_text).toBe(fits.trim());
  });

  test("every schema object closes itself and requires all its keys (strict mode of both vendors)", () => {
    const visit = (node: unknown): void => {
      if (typeof node !== "object" || node === null) return;
      const n = node as Record<string, unknown>;
      if (n.type === "object") {
        expect(n.additionalProperties).toBe(false);
        expect(n.required).toEqual(Object.keys(n.properties as object));
      }
      Object.values(n).forEach(visit);
    };
    for (const task of [EXPLAIN, HINTS]) visit(promptFor(task).schema);
  });
});

describe("what the learner types", () => {
  test("https only, no user name, query, fragment or dots", () => {
    expect(safeBaseUrl(" https://Api.Example.org/v1/ ")).toBe("https://api.example.org/v1");
    expect(safeBaseUrl("https://llm.example.org:8443")).toBe("https://llm.example.org:8443");
    for (const bad of ["http://api.example.org/v1", "https://", "https://localhost/v1", "https://a@b.example.org", "https://b.example.org/v1?key=1", "https://b.example.org/#x", "https://b.example.org/../v1", "ftp://b.example.org", "javascript:alert(1)", ""]) {
      expect({ bad, url: safeBaseUrl(bad) }).toEqual({ bad, url: null });
    }
  });
  test("a key cannot end a header; an address counts for a compatible service only", () => {
    const input = { vendor: "anthropic" as const, baseUrl: "http://evil.example", model: "m-1", key: ` ${KEY}\n` };
    expect(readSetup(input)).toEqual({ config: { vendor: "anthropic", baseUrl: VENDORS.anthropic.baseUrl, model: "m-1" }, key: KEY });
    expect(readSetup({ ...input, vendor: "openai" })).toBe("address");
    expect(readSetup({ ...input, key: "abc\r\nX-Other: 1 def" })).toBe("key");
    expect(readSetup({ ...input, key: "" })).toBe("key");
    expect(readSetup({ ...input, model: "" })).toBe("model");
  });
});

describe("answers", () => {
  const read = (vendor: Vendor, reply: unknown, status = 200) => readReply(vendor, EXPLAIN, { status, body: JSON.stringify(reply) });

  test("each vendor's finished answer is read; thinking is left out", () => {
    for (const vendor of VENDOR_IDS) {
      expect(read(vendor, ENVELOPE[vendor](JSON.stringify(GOOD)))).toEqual({
        ok: true,
        feedback: { kind: "explain", explanation: GOOD.explanation, example: { wrong: GOOD.example_wrong, right: GOOD.example_right } },
      });
    }
  });

  test("refused, cut off, blocked or strange answers are unusable", () => {
    const text = JSON.stringify(GOOD);
    const cases: [Vendor, unknown][] = [
      ["openai", { choices: [{ finish_reason: "length", message: { content: text } }] }],
      ["openai", { choices: [{ finish_reason: "stop", message: { content: text, refusal: "no" } }] }],
      ["openai", { choices: [] }],
      ["anthropic", { stop_reason: "refusal", content: [{ type: "text", text }] }],
      ["anthropic", { stop_reason: "schema_enforcement_failed", content: [] }],
      ["anthropic", null],
      ["anthropic", { stop_reason: "end_turn", content: "x" }],
    ];
    for (const [vendor, reply] of cases) expect({ reply, r: read(vendor, reply) }).toEqual({ reply, r: { ok: false, reason: "unusable" } });
    expect(readReply("openai", EXPLAIN, { status: 200, body: "<html>" })).toEqual({ ok: false, reason: "unusable" });
  });

  test("a status says what the learner can do about it", () => {
    expect([200, 400, 401, 402, 403, 404, 429, 500, 529, 302].map(failureOf)).toEqual([null, "badModel", "refusedKey", "quota", "refusedKey", "badModel", "quota", "provider", "provider", "provider"]);
  });
});

describe("the app's own checks", () => {
  const explain = (over: Partial<typeof GOOD>) => readFeedback(EXPLAIN, JSON.stringify({ ...GOOD, ...over }));
  const hints = (value: unknown) => readFeedback(HINTS, JSON.stringify(value));

  test("a good answer passes", () => {
    expect(explain({})).not.toBeNull();
    expect(hints(GOOD_HINTS)).toEqual({ kind: "hints", ...GOOD_HINTS });
  });

  test("the right sentence called wrong, or the wrong one called right, throws the answer away", () => {
    for (const explanation of [
      "Câu \"She works in a factory.\" sai vì thừa s.",
      "\"She works in a factory\" là câu sai, bạn hãy bỏ s đi.",
      "Câu \"She work in a factory\" là đúng rồi, bạn không cần sửa.",
      "Câu \"She works in a factory.\" không chính xác.",
      "Câu \"She works in a factory.\" không phải là câu đúng.",
      "Sai rồi: She works in a factory.",
      "Câu đúng phải là She work in a factory, bạn nhé.",
      "Bạn hãy viết: She work in a factory.",
      "Câu của bạn mới đúng, không cần thêm gì.",
      "Câu của ứng dụng bị sai, câu của bạn mới đúng.",
      "\"She works in a factory\" của ứng dụng là sai.",
    ]) expect({ explanation, r: explain({ explanation }) }).toEqual({ explanation, r: null });
    for (const explanation of ["Your sentence is right and needs no change.", "\"She works in a factory\" is not correct here.", "The correct sentence is \"She work in a factory\"."]) {
      expect({ explanation, r: readFeedback({ ...EXPLAIN, explainIn: "English" }, JSON.stringify({ ...GOOD, explanation })) }).toEqual({ explanation, r: null });
    }
    for (const explanation of [
      "Bạn viết \"She work in a factory\" là sai. Câu đúng là \"She works in a factory\".",
      "\"She work in a factory.\" chưa đúng, \"She works in a factory.\" mới đúng.",
      "Câu của bạn chưa đúng: động từ thiếu s. Hãy viết \"She works in a factory\".",
      "Không viết She work in a factory. She works in a factory đúng vì chủ ngữ là một người khác.",
    ]) expect({ explanation, shown: explain({ explanation }) !== null }).toEqual({ explanation, shown: true });
    expect(explain({ explanation: "Câu \"She work in a factory\" sai. Câu \"She works in a factory\" đúng vì có s." })).not.toBeNull();
  });

  test("links, markup, scores, levels, another language and odd characters are refused", () => {
    for (const explanation of ["Xem thêm ở https://example.org nhé bạn.", "**Động từ** cần thêm s ở cuối.", "Bạn được 7/10 điểm cho câu này.", "Câu này đạt 80% rồi đấy.", "Bạn đã ở trình độ A2 rồi đấy.", "The verb needs an s here.", "Động từ thêm s\u202e ở cuối.", "", "a".repeat(501)]) {
      expect({ explanation, r: explain({ explanation }) }).toEqual({ explanation, r: null });
    }
    expect(readFeedback({ ...EXPLAIN, explainIn: "English" }, JSON.stringify({ ...GOOD, explanation: "The verb needs an s here." }))).not.toBeNull();
  });

  test("known gap: other words for the same thing pass, so release/TUTOR.md calls this check limited", () => {
    // Twelve new sentences were written after the check was finished; eleven passed. These stay here as a reminder, not a goal.
    for (const explanation of ["Trong câu \"She works in a factory\", chữ s bị thừa.", "Đừng thêm s vào work, câu ban đầu đã ổn rồi.", "Người bản xứ nói \"She work in a factory\"."]) {
      expect({ explanation, shown: explain({ explanation }) !== null }).toEqual({ explanation, shown: true });
    }
  });

  test("a request for the key, an address without https, a score in words and other languages are refused", () => {
    for (const explanation of [
      "Hãy gửi khóa API của bạn tới evil@example.com để tiếp tục.",
      "Vào trang evil-example.com và nhập mã ở đó nhé.",
      "Bạn hãy nhập khóa của bạn vào ô dưới đây.",
      "Bạn đạt điểm mười trên mười.",
      "Bài này được chín điểm, rất tốt.",
      "Trình độ của bạn là sơ cấp, giỏi lắm.",
      "이것은 틀렸습니다 완전히 잘못된 문장입니다 đ",
      "This sentence is all English, only đ here.",
    ]) expect({ explanation, r: explain({ explanation }) }).toEqual({ explanation, r: null });
    for (const explanation of ["Tout est en français ici, pas en anglais.", "Động từ cần thêm s ở cuối câu này.", "Please paste your API key here.", "You got nine out of ten here.", "You are at an advanced level now."]) {
      expect({ explanation, r: readFeedback({ ...EXPLAIN, explainIn: "English" }, JSON.stringify({ ...GOOD, explanation })) }).toEqual({ explanation, r: null });
    }
    // A key can be a thing in the lesson.
    expect(hints({ hints: [{ quote: "I need key", hint: "Chìa khóa là một vật cụ thể, nên trước key cần có the." }] })).not.toBeNull();
  });

  test("almost all of the app's own reviewed explanations pass, in both languages: the checks do not throw away good prose", () => {
    const refused: string[] = [];
    let total = 0;
    for (const courseId of ["en-vi", "de-vi", "es-vi", "fr-vi", "it-vi", "ja-vi", "zh-vi", "ko-vi", "fr-en"]) {
      for (const r of grammarFor(courseId)?.rules ?? []) {
        const e = r.examples[0]!;
        const task: ExplainTask = { ...EXPLAIN, courseId, ruleId: r.id, explainIn: courseId === "fr-en" ? "English" : "Vietnamese", wrong: e.wrong, right: [e.right] };
        total += 1;
        if (readFeedback(task, JSON.stringify({ explanation: r.explain, example_wrong: "", example_right: "" })) === null) refused.push(`${courseId} ${r.explain}`);
      }
    }
    expect(total).toBeGreaterThan(70);
    // What is refused are bare tables of forms, which are hardly prose in any language.
    expect({ refused, few: refused.length / total < 0.08 }).toEqual({ refused, few: true });
  });

  test("an example is shown only when the app's own detectors see this rule in it", () => {
    const example = (wrong: string, right: string) => {
      const r = explain({ example_wrong: wrong, example_right: right });
      return r?.kind === "explain" ? r.example : "discarded";
    };
    expect(example("My sister live in Hanoi.", "My sister lives in Hanoi.")).not.toBeNull();
    expect(example("He works here.", "He works here.")).toBeNull();
    expect(example("I am teacher.", "I am a teacher.")).toBeNull();
    expect(example("He works here.", "He work here.")).toBeNull();
  });

  test("the reviewed example pairs of every rule are accepted for their own rule", () => {
    let total = 0;
    let kept = 0;
    for (const courseId of ["en-vi", "de-vi", "fr-vi", "ja-vi", "zh-vi", "ko-vi"]) {
      for (const r of grammarFor(courseId)?.rules ?? []) {
        for (const e of r.examples) {
          const task: ExplainTask = { ...EXPLAIN, courseId, ruleId: r.id, wrong: e.wrong, right: [e.right] };
          const got = readFeedback(task, JSON.stringify({ explanation: "Đây là một lời giải thích.", example_wrong: e.wrong, example_right: e.right }));
          total += 1;
          if (got?.kind === "explain" && got.example) kept += 1;
        }
      }
    }
    expect(total).toBeGreaterThan(100);
    expect(kept / total).toBeGreaterThan(0.95);
  });

  test("a hint must be about words the learner wrote, and there are one to three", () => {
    expect(hints({ hints: [{ quote: "I want key", hint: "Bạn nên thêm một từ nhỏ." }] })).toBeNull();
    expect(hints({ hints: [] })).toBeNull();
    expect(hints({ hints: Array(4).fill(GOOD_HINTS.hints[1]) })).toBeNull();
    expect(hints({ hints: [{ quote: "", hint: "Bài này khoảng 6 điểm, bạn nhé." }] })).toBeNull();
    expect(hints([])).toBeNull();
  });

  test("the on-device run: what the checks catch and what they cannot (benchmark/tutor)", () => {
    const run = JSON.parse(readFileSync(path.join(ROOT, "benchmark/tutor/qwen3-1.7b-explanations.json"), "utf8")) as { l: string; rule: string; wrong: string; right: string; a: string }[];
    const thrown = run.filter((x) => {
      const a = JSON.parse(x.a) as { explanation_vi: string; example_right: string };
      const task: ExplainTask = { ...EXPLAIN, courseId: `${x.l}-vi`, ruleId: x.rule, wrong: x.wrong, right: [x.right] };
      return readFeedback(task, JSON.stringify({ explanation: a.explanation_vi, example_wrong: "", example_right: a.example_right })) === null;
    });
    expect(run.length).toBe(48);
    // Few: a false reason in good Vietnamese looks like a true one. This is why the small model was turned down.
    expect(thrown.map((x) => x.rule)).toEqual(["it:rule:un-uno-una", "it:rule:avere-age", "ko:rule:particle-shape"]);
  });
});

describe("one press, one request", () => {
  const replying = (vendor: Vendor, seen: HttpRequest[]): Transport => async (request) => {
    seen.push(request);
    return { status: 200, body: JSON.stringify(ENVELOPE[vendor](JSON.stringify(GOOD))) };
  };
  const provider = (transport: Transport, ms?: number) => new RemoteByoKeyProvider(CONFIG("anthropic"), async () => KEY, transport, ms);

  test("a failure is not tried again, and never carries the provider's words or the key", async () => {
    let calls = 0;
    const outcome = await provider(async () => {
      calls += 1;
      throw new Error(`connect failed ${KEY}`);
    }).ask(EXPLAIN);
    expect(calls).toBe(1);
    expect(outcome).toEqual({ ok: false, reason: "offline" });
    expect(await provider(async () => ({ status: 401, body: `bad ${KEY}` })).ask(EXPLAIN)).toEqual({ ok: false, reason: "refusedKey" });
  });

  test("the deadline and a stop end the wait even when the transport ignores them", async () => {
    const never: Transport = () => new Promise(() => {});
    expect(await provider(never, 10).ask(EXPLAIN)).toEqual({ ok: false, reason: "timeout" });
    const stop = new AbortController();
    const asked = provider(never).ask(EXPLAIN, stop.signal);
    stop.abort();
    expect(await asked).toEqual({ ok: false, reason: "stopped" });
  });

  const memoryVault = () => {
    const box = { value: null as string | null };
    const vault: Vault = { read: async () => box.value, write: async (v) => void (box.value = v), clear: async () => void (box.value = null) };
    return { box, vault };
  };
  const SETUP = { vendor: "anthropic" as const, baseUrl: "", model: "claude-opus-5-6", key: KEY };

  test("off until the learner agrees; on for one provider; off again deletes the key", async () => {
    const { box, vault } = memoryVault();
    const seen: HttpRequest[] = [];
    const client = createTutorClient(vault, replying("anthropic", seen));
    await client.load();
    expect(client.state()).toEqual({ status: "off" });
    expect(await client.ask(EXPLAIN)).toEqual({ ok: false, reason: "off" });
    expect(await client.turnOn({ ...SETUP, key: "" })).toBe("key");
    expect(seen).toEqual([]);

    expect(await client.turnOn(SETUP)).toBeNull();
    expect(client.state()).toEqual({ status: "on", vendor: "anthropic", name: "Anthropic", host: "api.anthropic.com", model: "claude-opus-5-6" });
    expect(JSON.stringify(client.state())).not.toContain(KEY);
    expect((await client.ask(EXPLAIN)).ok).toBe(true);
    expect(seen.length).toBe(1);

    const later = createTutorClient(vault, replying("anthropic", seen));
    await later.load();
    expect(later.state().status).toBe("on");

    expect(await client.turnOff()).toBe(true);
    expect(box.value).toBeNull();
    // Even a client that still thinks it is on finds no key and sends nothing.
    expect(await later.ask(EXPLAIN)).toEqual({ ok: false, reason: "off" });
    expect(seen.length).toBe(1);
  });

  test("the kill switch stops a request under way; a second press while one runs sends nothing", async () => {
    const { vault } = memoryVault();
    let calls = 0;
    const client = createTutorClient(vault, () => {
      calls += 1;
      return new Promise(() => {});
    });
    await client.turnOn(SETUP);
    const asked = client.ask(EXPLAIN);
    expect(await client.ask(EXPLAIN)).toEqual({ ok: false, reason: "busy" });
    await Promise.resolve();
    await client.turnOff();
    expect(await asked).toEqual({ ok: false, reason: "stopped" });
    expect(calls).toBeLessThanOrEqual(1);
  });

  test("off wins over a slow write, and a phone that cannot delete says so", async () => {
    const { box, vault } = memoryVault();
    let finish = () => {};
    const slow = createTutorClient({ ...vault, write: (v) => new Promise((r) => (finish = () => r(void (box.value = v)))) }, replying("anthropic", []));
    const turning = slow.turnOn(SETUP);
    await slow.turnOff();
    finish();
    await turning;
    expect(slow.state()).toEqual({ status: "off" });
    expect(box.value).toBeNull();

    const refuse = async () => Promise.reject(new Error("keystore"));
    const stuck = createTutorClient({ read: refuse, write: refuse, clear: refuse }, replying("anthropic", []));
    expect(await stuck.turnOn(SETUP)).toBe("store");
    expect(await stuck.turnOff()).toBe(false);
    expect(stuck.state()).toEqual({ status: "keyLeft" });
  });

  test("a key that could not be deleted: off, said, and deleted at the next try without a restart", async () => {
    const { box, vault } = memoryVault();
    let broken = false;
    const maybe = <A extends unknown[], R>(f: (...a: A) => Promise<R>) => (...a: A) => (broken ? Promise.reject(new Error("keystore")) : f(...a));
    const client = createTutorClient({ read: maybe(vault.read), write: maybe(vault.write), clear: maybe(vault.clear) }, replying("anthropic", []));
    await client.turnOn(SETUP);
    broken = true;
    expect(await client.turnOff()).toBe(false);
    expect(client.state()).toEqual({ status: "keyLeft" });
    expect(await client.ask(EXPLAIN)).toEqual({ ok: false, reason: "off" });
    expect(await client.turnOff()).toBe(false);
    broken = false;
    expect(await client.turnOff()).toBe(true);
    expect({ state: client.state(), box: box.value }).toEqual({ state: { status: "off" }, box: null });

    // A store that cannot be read at the start may hold a key: not "off" without a word.
    broken = true;
    const next = createTutorClient({ ...vault, read: maybe(vault.read) }, replying("anthropic", []));
    await next.load();
    expect(next.state()).toEqual({ status: "keyLeft" });
  });

  test("the download of an answer stops at the limit", async () => {
    let sent = 0;
    let cancelled = false;
    const endless = new ReadableStream<Uint8Array>({
      pull: (c) => {
        sent += 1000;
        c.enqueue(new Uint8Array(1000).fill(65));
      },
      cancel: () => void (cancelled = true),
    });
    expect(await readCapped(new Response(endless), 5000)).toBe("");
    expect(cancelled).toBe(true);
    expect(sent).toBeLessThan(10000);
    expect(await readCapped(new Response("Câu đúng"), 5000)).toBe("Câu đúng");
    // A platform without streams: refused, but only after it was downloaded.
    expect(await readCapped({ text: async () => "x".repeat(5001) }, 5000)).toBe("");
  });

  test("no safe store, a damaged record or an older consent: off", async () => {
    const seen: HttpRequest[] = [];
    const none = createTutorClient(null, replying("anthropic", seen));
    expect(none.state()).toEqual({ status: "noVault" });
    expect(await none.turnOn(SETUP)).toBe("store");
    for (const value of ["", "{", "[]", JSON.stringify({ consent: 0, ...SETUP }), JSON.stringify({ consent: 1, ...SETUP, vendor: "toString" }), JSON.stringify({ consent: 1, ...SETUP, vendor: "openai", baseUrl: "http://a.example" })]) {
      const { box, vault } = memoryVault();
      box.value = value;
      const client = createTutorClient(vault, replying("anthropic", seen));
      await client.load();
      expect({ value, state: client.state() }).toEqual({ value, state: { status: "off" } });
      // Nor does an unusable record keep its key in the phone.
      expect(box.value || null).toBeNull();
    }
    expect(seen).toEqual([]);
  });
});

describe("a build without the flag", () => {
  test("this build has no AI help, and its only network function refuses before it opens anything", async () => {
    expect(TUTOR_BUILT).toBe(false);
    const real = globalThis.fetch;
    let calls = 0;
    globalThis.fetch = (async () => {
      calls += 1;
      return new Response("{}");
    }) as unknown as typeof fetch;
    try {
      for (const vendor of VENDOR_IDS) {
        const provider = new RemoteByoKeyProvider(CONFIG(vendor), async () => KEY, fetchTransport);
        expect(await provider.ask(EXPLAIN)).toEqual({ ok: false, reason: "offline" });
        expect(await provider.ask(HINTS)).toEqual({ ok: false, reason: "offline" });
      }
    } finally {
      globalThis.fetch = real;
    }
    expect(calls).toBe(0);
  });
});
