/**
 * Where the learner's key is kept (P5f): the phone's secure store (Keychain / Keystore) through expo-secure-store, and
 * nowhere else. There is no fallback: without the native module there is no safe place, so the help cannot be turned on.
 *
 * expo-secure-store is NOT a dependency of this project while the flag is off (release/TUTOR.md, "Turning it on"): it
 * would bring two fingerprint permissions into the Android manifest for a feature nobody can see. The adapter therefore
 * looks for the native module by name and calls it as the library's own JavaScript does (expo-secure-store 57.0.4,
 * src/SecureStore.ts, read 2026-12-22).
 */
import { requireOptionalNativeModule } from "expo";

export type Vault = { read(): Promise<string | null>; write(value: string): Promise<void>; clear(): Promise<void> };

type SecureStoreModule = {
  WHEN_UNLOCKED_THIS_DEVICE_ONLY?: number;
  getValueWithKeyAsync?(key: string, options: object): Promise<string | null>;
  setValueWithKeyAsync(value: string, key: string, options: object): Promise<void>;
  deleteValueWithKeyAsync(key: string, options: object): Promise<void>;
};

const NAME = "lft.tutor";

export function deviceVault(): Vault | null {
  const store = requireOptionalNativeModule<SecureStoreModule>("ExpoSecureStore");
  if (!store?.getValueWithKeyAsync) return null;
  // Never in an iPhone backup and never moved to a new phone. Android: allowBackup is false (app.json).
  const options = { keychainService: NAME, keychainAccessible: store.WHEN_UNLOCKED_THIS_DEVICE_ONLY };
  return {
    read: () => store.getValueWithKeyAsync!(NAME, options),
    write: (value) => store.setValueWithKeyAsync(value, NAME, options),
    clear: () => store.deleteValueWithKeyAsync(NAME, options),
  };
}
