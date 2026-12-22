/** The only place in the app that opens a network connection (P5f; src/lib/__tests__/release-hygiene.test.ts). */
import { TUTOR_BUILT } from "./flag";
import type { Transport } from "./remote";

/** Two short sentences and some JSON around them. Anything much larger is not an answer. */
const MAX_REPLY = 200_000;

export const fetchTransport: Transport = async ({ url, headers, body }, signal) => {
  if (!TUTOR_BUILT) throw new Error("tutor: not part of this build");
  if (!url.startsWith("https://")) throw new Error("tutor: https only");
  // A redirect is an error: the key and the text go to the host the learner agreed to, and to no other.
  const response = await fetch(url, { method: "POST", headers, body, signal, redirect: "error", credentials: "omit" });
  const text = response.ok ? await response.text() : "";
  return { status: response.status, body: text.length <= MAX_REPLY ? text : "" };
};
