/**
 * The learner's own provider (P5f): request in, answer out, as pure functions; the network call itself is injected.
 *
 * Request and answer shapes were taken from the vendors' own pages on 2026-12-22:
 *  - OpenAI, Chat Completions: developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create
 *    and developers.openai.com/api/docs/guides/structured-outputs (strict schemas: every key required,
 *    additionalProperties false). It is also the interface that other services call "OpenAI-compatible". Default model:
 *    the one in the page's example.
 *  - Anthropic, Messages API: platform.claude.com/docs/en/build-with-claude/structured-outputs (output_config.format;
 *    anthropic-version 2026-10-21, which accepts no sampling parameters). Default model: the one in the page's example.
 *
 * No SDK: three small POST requests do not need three client libraries in the app, and a request built here can be read
 * and tested whole. Effort and thinking settings are left out, because the learner may type any model and not all accept
 * them. No retry: the learner's text is sent once per press.
 *
 * Google's Gemini API is left out on purpose: its terms ask for users of 18 or older and forbid apps that younger people
 * are likely to use; this app is offered from 13. The two providers here are not cleared for it either (release/TUTOR.md).
 */
import type { TutorFailure, TutorOutcome, TutorProvider, TutorTask } from "./provider";
import { promptFor, readFeedback, tooLong, type Prompt } from "./tasks";

export type Vendor = "openai" | "anthropic";
/** `baseUrl` can be changed for "openai" only: a compatible service has its own address. */
export type RemoteConfig = { vendor: Vendor; baseUrl: string; model: string };
export type HttpRequest = { url: string; headers: Record<string, string>; body: string };
export type HttpReply = { status: number; body: string };
export type Transport = (request: HttpRequest, signal: AbortSignal) => Promise<HttpReply>;

export const VENDORS: Readonly<Record<Vendor, { name: string; baseUrl: string; model: string; note: "tutor.vendor.noTraining" | "tutor.vendor.keeps" }>> = {
  openai: { name: "OpenAI", baseUrl: "https://api.openai.com/v1", model: "gpt-6.2-sol", note: "tutor.vendor.noTraining" },
  anthropic: { name: "Anthropic", baseUrl: "https://api.anthropic.com/v1", model: "claude-opus-5-6", note: "tutor.vendor.keeps" },
};
export const TIMEOUT_MS = 30_000;
/** Room for the model's own thinking, which counts as output. */
const MAX_OUTPUT_TOKENS = 4096;

/** An https address without user name, query or fragment; null for anything else. */
export function safeBaseUrl(text: string): string | null {
  const m = /^https:\/\/([a-z0-9-]+(?:\.[a-z0-9-]+)+)(:\d{1,5})?((?:\/[\w.~-]+)*)\/*$/i.exec(text.trim());
  if (!m || /(^|\/)\.\.?(\/|$)/.test(m[3]!)) return null;
  return `https://${m[1]!.toLowerCase()}${m[2] ?? ""}${m[3]}`;
}
export const hostOf = (baseUrl: string): string => baseUrl.replace(/^https:\/\//, "").replace(/\/.*$/, "");

export type SetupProblem = "address" | "model" | "key";
/** What the learner typed, cleaned; or the first field that cannot be right. A key can hold nothing that could end a header. */
export function readSetup(input: { vendor: Vendor; baseUrl: string; model: string; key: string }): { config: RemoteConfig; key: string } | SetupProblem {
  const baseUrl = input.vendor === "openai" ? safeBaseUrl(input.baseUrl) : VENDORS[input.vendor].baseUrl;
  if (baseUrl === null) return "address";
  const model = input.model.trim();
  if (!/^[\w][\w.:@/-]{0,99}$/.test(model)) return "model";
  const key = input.key.trim();
  if (!/^[\x21-\x7e]{8,400}$/.test(key)) return "key";
  return { config: { vendor: input.vendor, baseUrl, model }, key };
}

export function buildRequest({ vendor, baseUrl, model }: RemoteConfig, key: string, prompt: Prompt): HttpRequest {
  const json = { "Content-Type": "application/json" };
  switch (vendor) {
    case "openai": {
      const own = baseUrl === VENDORS.openai.baseUrl;
      return {
        url: `${baseUrl}/chat/completions`,
        headers: { ...json, Authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model,
          messages: [
            { role: own ? "developer" : "system", content: prompt.system },
            { role: "user", content: prompt.user },
          ],
          response_format: { type: "json_schema", json_schema: { name: prompt.name, strict: true, schema: prompt.schema } },
          // Compatible services know the older name of the limit; OpenAI has replaced it and can be asked not to store.
          ...(own ? { max_completion_tokens: MAX_OUTPUT_TOKENS, store: false } : { max_tokens: MAX_OUTPUT_TOKENS }),
        }),
      };
    }
    case "anthropic":
      return {
        url: `${baseUrl}/messages`,
        headers: { ...json, "x-api-key": key, "anthropic-version": "2026-10-21" },
        body: JSON.stringify({
          model,
          max_tokens: MAX_OUTPUT_TOKENS,
          system: prompt.system,
          messages: [{ role: "user", content: prompt.user }],
          output_config: { format: { type: "json_schema", schema: prompt.schema } },
        }),
      };
  }
}

type Json = { [key: string]: Json | undefined } & Json[] & string;

/** The answer's text when the provider finished it; null when it refused, was cut off or sent something else. */
function answerText(vendor: Vendor, reply: Json): string | null {
  const texts = (parts: unknown, keep: (part: Json) => boolean) =>
    Array.isArray(parts) ? (parts as Json[]).filter((p) => p && keep(p) && typeof p.text === "string").map((p) => p.text as string).join("") : "";
  switch (vendor) {
    case "openai": {
      const choice = reply.choices?.[0];
      const content: unknown = choice?.message?.content;
      return (choice?.finish_reason as unknown) === "stop" && !choice?.message?.refusal && typeof content === "string" ? content : null;
    }
    case "anthropic":
      return (reply.stop_reason as unknown) === "end_turn" ? texts(reply.content, (p) => (p.type as unknown) === "text") : null;
  }
}

/** What an HTTP status means for the learner. The body of a failed reply is never read. */
export function failureOf(status: number): TutorFailure | null {
  if (status === 200) return null;
  if (status === 401 || status === 403) return "refusedKey";
  if (status === 402 || status === 429) return "quota";
  return status >= 400 && status < 500 ? "badModel" : "provider";
}

export function readReply(vendor: Vendor, task: TutorTask, { status, body }: HttpReply): TutorOutcome {
  const failure = failureOf(status);
  if (failure !== null) return { ok: false, reason: failure };
  try {
    const text = answerText(vendor, JSON.parse(body) as Json);
    const feedback = text === null ? null : readFeedback(task, text);
    if (feedback !== null) return { ok: true, feedback };
  } catch {
    // Not the shape the vendor documents: treated like any other answer that cannot be used.
  }
  return { ok: false, reason: "unusable" };
}

export class RemoteByoKeyProvider implements TutorProvider {
  /** `readKey` is asked at each press, so the key is in memory only while a request is made. */
  constructor(
    private readonly config: RemoteConfig,
    private readonly readKey: () => Promise<string | null>,
    private readonly transport: Transport,
    private readonly timeoutMs: number = TIMEOUT_MS
  ) {}

  async ask(task: TutorTask, signal?: AbortSignal): Promise<TutorOutcome> {
    if (tooLong(task)) return { ok: false, reason: "tooLong" };
    const stop = new AbortController();
    const onStop = () => stop.abort();
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Whatever the transport does with the signal, the learner gets an answer at the deadline.
    const ended = new Promise<TutorOutcome>((resolve) => {
      timer = setTimeout(() => {
        resolve({ ok: false, reason: "timeout" });
        stop.abort();
      }, this.timeoutMs);
      stop.signal.addEventListener("abort", () => resolve({ ok: false, reason: "stopped" }));
    });
    if (signal?.aborted) onStop();
    signal?.addEventListener("abort", onStop);
    try {
      return await Promise.race([ended, this.send(task, stop.signal)]);
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onStop);
    }
  }

  private async send(task: TutorTask, signal: AbortSignal): Promise<TutorOutcome> {
    const key = await this.readKey().catch(() => null);
    if (key === null || signal.aborted) return { ok: false, reason: "off" };
    try {
      return readReply(this.config.vendor, task, await this.transport(buildRequest(this.config, key, promptFor(task)), signal));
    } catch {
      // The error may quote the request, so it is dropped here and never logged.
      return { ok: false, reason: "offline" };
    }
  }
}
