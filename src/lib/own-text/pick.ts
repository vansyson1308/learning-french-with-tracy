/**
 * P5c: one file from the system picker, read into memory. The picker gives access to that file only, so the app asks
 * for no storage permission. The picker's copy in the cache is removed as soon as it was read.
 */
import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";

import { importFile, sizeProblem, type ImportProblem, type ImportResult } from "./import";

export type Picked = { kind: "canceled" } | { kind: "problem"; reason: "unreadable" } | ImportResult;

const nextFrame = () => new Promise<void>((resolve) => setTimeout(resolve, 30));

export async function pickText(script: string, onReading: () => void): Promise<Picked> {
  let copy: File | null = null;
  try {
    // Phones know no type for .srt and often a wrong one for .epub: every file is offered and its content decides.
    const picked = await DocumentPicker.getDocumentAsync({ type: "*/*", copyToCacheDirectory: true, multiple: false });
    if (picked.canceled) return { kind: "canceled" };
    const asset = picked.assets[0];
    if (asset === undefined) return { kind: "canceled" };
    if (asset.file === undefined) copy = new File(asset.uri);
    const tooLarge: ImportProblem | null = sizeProblem(asset.name, asset.size);
    if (tooLarge !== null) return { kind: "problem", reason: tooLarge };
    onReading();
    // Reading blocks for a moment: the message comes first.
    await nextFrame();
    const bytes = new Uint8Array(await (asset.file ?? copy!).arrayBuffer());
    return importFile(bytes, asset.name, script);
  } catch (error) {
    console.warn("own text: the file could not be read", error);
    return { kind: "problem", reason: "unreadable" };
  } finally {
    try {
      copy?.delete();
    } catch {
      // The system clears the cache; there is nothing more to do here.
    }
  }
}
