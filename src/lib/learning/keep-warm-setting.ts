/** P5h: whether Today offers a few reviews of the learner's other language. On unless the learner turned it off. */
export const KEEP_WARM_DEFAULT = true;

export function normalizeKeepWarm(value: unknown): boolean {
  return typeof value === "boolean" ? value : KEEP_WARM_DEFAULT;
}
