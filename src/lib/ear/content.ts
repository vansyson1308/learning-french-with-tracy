/** The contrasts a course offers, from its compiled artifacts. A language without enough clips has none. */
import { artifactsFor, memoByCourse } from "../content-registry";
import type { EarClip, EarContrast } from "./types";

type EarArtifact = { contrasts: EarContrast[] };

export const earContrasts = memoByCourse<EarContrast[]>((courseId) => (artifactsFor(courseId).ear as EarArtifact | undefined)?.contrasts ?? []);
const assetsOf = memoByCourse<Record<string, number>>((courseId) => artifactsFor(courseId).earAssets ?? {});

export const earContrast = (courseId: string, id: string): EarContrast | undefined => earContrasts(courseId).find((c) => c.id === id);
/** The bundled audio modules of clips, in order; the compiler offers a contrast only when every clip has its file. */
export const earSources = (courseId: string, clips: readonly EarClip[]): number[] => clips.map((c) => assetsOf(courseId)[c.key]).filter((s): s is number => s !== undefined);
