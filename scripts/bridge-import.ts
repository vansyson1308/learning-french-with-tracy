/**
 * P5h: the reviewed bridge drafts → content/bridge/<lang>.json (deterministic; the drafts stay the authored source).
 *   bun scripts/bridge-import.ts [lang …]
 * Han drafts: content/hanviet/_drafts/bridge/<lang>.jsonl; English drafts: content/bridge/_drafts/<lang>.jsonl.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";

import { BRIDGE_DIR, bridgeLexemes, ENGLISH_BRIDGES, HAN_BRIDGES, renderBridgeFile, type BridgeFile, type BridgeLang } from "./lib/bridge";
import { safeResolve } from "./lib/pipeline";

type Draft = { id: string; status?: string; chars?: string | null; reading?: string | null; match?: string; pos?: string; viWord?: string; viSense?: string; enId?: string; enSense?: string; note?: string | null; why?: string; ask?: false };

function importOne(lang: BridgeLang): void {
  const han = (HAN_BRIDGES as readonly string[]).includes(lang);
  const path = safeResolve(han ? `content/hanviet/_drafts/bridge/${lang}.jsonl` : `${BRIDGE_DIR}/_drafts/${lang}.jsonl`);
  if (!existsSync(path)) return;
  const order = new Map(bridgeLexemes(lang).map((l, i) => [l.id, i]));
  const drafts = readFileSync(path, "utf8").split("\n").filter((l) => l.trim() !== "").map((l) => JSON.parse(l) as Draft).filter((d) => d.id !== "_read");
  drafts.sort((a, b) => (order.get(a.id) ?? 1e9) - (order.get(b.id) ?? 1e9));
  const note = (d: Draft) => (d.note ? { note: { vi: d.note } } : {});
  const entries = drafts.map((d) => {
    if (!han) return { id: d.id, status: "link", match: d.match, pos: d.pos, sense: { vi: d.enSense }, ...note(d), enId: d.enId, ...(d.ask === false ? { ask: false } : {}) };
    const script = { ...(d.chars ? { chars: d.chars } : {}), ...(d.reading ? { reading: d.reading } : {}) };
    if (d.status === "none") return { id: d.id, ...script, status: "none", why: d.why };
    return { id: d.id, ...script, status: "link", match: d.match, pos: d.pos, sense: { vi: d.viSense }, ...note(d), word: d.viWord };
  });
  mkdirSync(safeResolve(BRIDGE_DIR), { recursive: true });
  writeFileSync(safeResolve(`${BRIDGE_DIR}/${lang}.json`), renderBridgeFile({ version: 1, language: lang, from: han ? "vi" : "en", entries } as unknown as BridgeFile));
  console.log(`bridge ${lang}: ${entries.length} line(s)`);
}

const wanted = process.argv.slice(2);
for (const lang of [...HAN_BRIDGES, ...ENGLISH_BRIDGES]) if (wanted.length === 0 || wanted.includes(lang)) importOne(lang);
