/** The only place in the app that opens a network connection (P5f; src/lib/__tests__/release-hygiene.test.ts). */
import { TUTOR_BUILT } from "./flag";
import type { Transport } from "./remote";

/** Bytes. Two short sentences and some JSON around them: anything much larger is not an answer. */
const MAX_REPLY = 200_000;

type Body = Pick<Response, "text"> & { body?: Response["body"] };

/** The answer, or nothing once it is larger than `max`: the download stops there. Where the platform gives no stream, the size is only known at the end. */
export async function readCapped(response: Body, max: number): Promise<string> {
  const reader = response.body?.getReader?.();
  if (!reader) {
    const text = await response.text();
    return text.length <= max ? text : "";
  }
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (let next = await reader.read(); !next.done; next = await reader.read()) {
    size += next.value.byteLength;
    if (size > max) {
      void reader.cancel().catch(() => {});
      return "";
    }
    chunks.push(next.value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    all.set(chunk, at);
    at += chunk.byteLength;
  }
  return new TextDecoder().decode(all);
}

export const fetchTransport: Transport = async ({ url, headers, body }, signal) => {
  if (!TUTOR_BUILT) throw new Error("tutor: not part of this build");
  if (!url.startsWith("https://")) throw new Error("tutor: https only");
  // A redirect is an error: the key and the text go to the host the learner agreed to, and to no other.
  const response = await fetch(url, { method: "POST", headers, body, signal, redirect: "error", credentials: "omit" });
  return { status: response.status, body: response.ok ? await readCapped(response, MAX_REPLY) : "" };
};
