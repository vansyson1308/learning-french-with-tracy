/**
 * On or off, and for whom (P5f). One record in the phone's secure store says which provider the learner agreed to and
 * holds the key; no record means off. The rest of the app sees the provider, the host and the model, never the key.
 * Nothing here is part of the learner's progress, so nothing of it can be in a backup or an export.
 */
import type { TutorOutcome, TutorTask } from "./provider";
import { hostOf, readSetup, RemoteByoKeyProvider, VENDORS, type RemoteConfig, type SetupProblem, type Transport, type Vendor } from "./remote";
import type { Vault } from "./vault";

/** Raise this when the opt-in screen promises something else: an older "yes" then no longer counts. */
export const CONSENT_VERSION = 1;

export type TutorState =
  /** Not read yet. */
  | { status: "unknown" }
  /** This phone or browser has no safe place for a key. */
  | { status: "noVault" }
  | { status: "off" }
  /** Off, but a key may still be in the phone: it could not be deleted, or the store could not be read. */
  | { status: "keyLeft" }
  | { status: "on"; vendor: Vendor; name: string; host: string; model: string };

type Saved = { config: RemoteConfig; key: string };

function readSaved(text: string | null): Saved | null {
  if (text === null) return null;
  try {
    const { consent, vendor, baseUrl, model, key } = JSON.parse(text) as Record<string, string | number>;
    if (consent !== CONSENT_VERSION || typeof vendor !== "string" || !Object.keys(VENDORS).includes(vendor)) return null;
    const setup = readSetup({ vendor: vendor as Vendor, baseUrl: String(baseUrl), model: String(model), key: String(key) });
    return typeof setup === "string" ? null : setup;
  } catch {
    return null;
  }
}

const stateOf = ({ vendor, baseUrl, model }: RemoteConfig): TutorState => {
  const own = baseUrl === VENDORS[vendor].baseUrl;
  return { status: "on", vendor, name: own ? VENDORS[vendor].name : hostOf(baseUrl), host: hostOf(baseUrl), model };
};

export function createTutorClient(vault: Vault | null, transport: Transport) {
  let state: TutorState = vault ? { status: "unknown" } : { status: "noVault" };
  let config: RemoteConfig | null = null;
  let running: AbortController | null = null;
  /** Raised by every change, so that a slow read can never turn on what was switched off meanwhile. */
  let turn = 0;
  const listeners = new Set<() => void>();
  const set = (next: TutorState, nextConfig: RemoteConfig | null) => {
    state = next;
    config = nextConfig;
    listeners.forEach((l) => l());
  };

  /** Delete the record; when the phone refuses, at least empty it, so that nothing comes back at the next start. */
  const forget = async (): Promise<boolean> => {
    if (!vault) return true;
    const mine = turn;
    try {
      await vault.clear().catch(() => vault.write(""));
    } catch {
      if (mine === turn) set({ status: "keyLeft" }, null);
      return false;
    }
    return true;
  };

  return {
    state: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },

    async load(): Promise<void> {
      if (!vault || state.status !== "unknown") return;
      const mine = turn;
      let text: string | null;
      try {
        text = await vault.read();
      } catch {
        if (mine === turn) set({ status: "keyLeft" }, null);
        return;
      }
      if (mine !== turn) return;
      const saved = readSaved(text);
      set(saved ? stateOf(saved.config) : { status: "off" }, saved?.config ?? null);
      // A record nobody can use, or an agreement to an older text: its key has no business in the phone.
      if (!saved && text) await forget();
    },

    /** The learner has read the screen for this provider and agreed. Returns what is wrong, or null. */
    async turnOn(input: { vendor: Vendor; baseUrl: string; model: string; key: string }): Promise<SetupProblem | "store" | null> {
      const setup = readSetup(input);
      if (typeof setup === "string") return setup;
      if (!vault) return "store";
      const mine = ++turn;
      try {
        await vault.write(JSON.stringify({ consent: CONSENT_VERSION, ...setup.config, key: setup.key }));
      } catch {
        return "store";
      }
      if (mine !== turn) {
        // Switched off while the phone was still writing: off wins.
        await forget();
        return null;
      }
      set(stateOf(setup.config), setup.config);
      return null;
    },

    /** The kill switch: stops a request under way, then deletes the key. False when the phone could not delete it; call it again to try again. */
    async turnOff(): Promise<boolean> {
      turn += 1;
      running?.abort();
      if (!vault) return true;
      set({ status: "off" }, null);
      return forget();
    },

    /** One request at a time, and only while it is on. */
    async ask(task: TutorTask, signal?: AbortSignal): Promise<TutorOutcome> {
      if (config === null || !vault) return { ok: false, reason: "off" };
      if (running) return { ok: false, reason: "busy" };
      const mine = new AbortController();
      const stop = () => mine.abort();
      if (signal?.aborted) return { ok: false, reason: "stopped" };
      signal?.addEventListener("abort", stop);
      running = mine;
      try {
        const readKey = async () => readSaved(await vault.read())?.key ?? null;
        return await new RemoteByoKeyProvider(config, readKey, transport).ask(task, mine.signal);
      } finally {
        running = null;
        signal?.removeEventListener("abort", stop);
      }
    },
  };
}
export type TutorClient = ReturnType<typeof createTutorClient>;
