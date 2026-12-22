/** P5f: where the learner's key is kept, and that there is no second place when the phone has no secure store. */
import { deviceVault } from "../src/lib/tutor/vault";

let mockStore: unknown = null;
jest.mock("expo", () => ({ requireOptionalNativeModule: (name: string) => (name === "ExpoSecureStore" ? mockStore : null) }));

test("without the native module, or on the web, there is no place for a key", () => {
  expect(deviceVault()).toBeNull();
  // expo-secure-store's web module is an empty object.
  mockStore = {};
  expect(deviceVault()).toBeNull();
});

test("with it: the library's own calls, this device only", async () => {
  const box = new Map<string, string>();
  const seen: object[] = [];
  mockStore = {
    WHEN_UNLOCKED_THIS_DEVICE_ONLY: 6,
    getValueWithKeyAsync: async (key: string, options: object) => (seen.push(options), box.get(key) ?? null),
    setValueWithKeyAsync: async (value: string, key: string, options: object) => (seen.push(options), void box.set(key, value)),
    deleteValueWithKeyAsync: async (key: string, options: object) => (seen.push(options), void box.delete(key)),
  };
  const vault = deviceVault()!;
  await vault.write("x");
  expect(await vault.read()).toBe("x");
  await vault.clear();
  expect(await vault.read()).toBeNull();
  expect([...new Set(seen.map((o) => JSON.stringify(o)))]).toEqual([JSON.stringify({ keychainService: "lft.tutor", keychainAccessible: 6 })]);
});
