/** P5c: a stored text and its words in a course, read in slices; the last result stays while a new one is worked out. */
import { useEffect, useMemo, useState } from "react";

import { courseProfile } from "../course-profile";

import { courseTextReader } from "./course-text";
import { readOwnText, useOwnLibrary } from "./library";
import type { OwnText } from "./stored";
import { readWords, type TextWords } from "./words";

export type OpenText = { status: "loading" } | { status: "missing" } | { status: "ready"; text: OwnText; words: TextWords };

export function useTextWords(courseId: string, id: string | undefined): OpenText {
  const { ready, words: ownWords } = useOwnLibrary();
  const target = courseProfile(courseId).targetCode;
  const [state, setState] = useState<OpenText & { of?: string }>({ status: "loading" });
  // Only new or removed spellings need another reading, not a review of a word.
  const spellings = useMemo(() => JSON.stringify(ownWords.map((w) => [w.id, w.lemma, w.form])), [ownWords]);

  useEffect(() => {
    if (!ready || id === undefined) return;
    let alive = true;
    void (async () => {
      const text = await readOwnText(id);
      if (!alive) return;
      if (text === null || text.lang !== target) {
        setState({ status: "missing", of: id });
        return;
      }
      const words = await readWords(text.sentences, await courseTextReader(courseId, ownWords), () => alive);
      if (alive && words !== null) setState({ status: "ready", text, words, of: id });
    })().catch((error) => {
      console.warn("own text could not be opened", error);
      if (alive) setState({ status: "missing", of: id });
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, id, courseId, target, spellings]);

  return state.of === id ? state : { status: "loading" };
}
