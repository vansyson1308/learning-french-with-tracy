import { getPack } from "../../content";
import type { Pack } from "../../types";

/**
 * A course whose target language has no lexicon, no id registry and no profile. Until pt-vi (P3d(pt)) pt-en was one;
 * since then every shipped language has a registry, so the tests of the plain engine use this made-up course.
 */
export const UNREGISTERED = "zz-zz";

/** Its pack: the lessons of a basic pack, as a compile without a registry leaves them (no gradeTargets). */
export function unregisteredPack(): Pack {
  const pack = JSON.parse(JSON.stringify(getPack("pt-en"), (key, value) => (key === "gradeTargets" ? undefined : value))) as Pack;
  return { ...pack, id: UNREGISTERED } as Pack;
}
