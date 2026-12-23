/**
 * expo-speech 57 and 58 crash when Android reports its voice engine ready before the library has stored it
 * (seen in Device acceptance run 51223116224, API 34). patches/expo-speech@*.patch closes the gap, and Expo has to
 * build the module from source: by default it links the prebuilt archive, which has no patch.
 */
import { expect, test } from "bun:test";
import { readFileSync } from "fs";

const pkg = JSON.parse(readFileSync("package.json", "utf8"));

test("the installed expo-speech creates its engine under the lock that the ready callback takes", () => {
  const source = readFileSync("node_modules/expo-speech/android/src/main/java/expo/modules/speech/SpeechModule.kt", "utf8");
  const lazy = source.slice(source.indexOf("private val textToSpeech: TextToSpeech by lazy {"));
  const lock = lazy.indexOf("synchronized(this@SpeechModule)");
  expect(lock).toBeGreaterThan(0);
  expect(lock).toBeLessThan(lazy.indexOf("TextToSpeech(appContext.reactContext)"));
  expect(lazy.slice(lock, lazy.indexOf("// Helpers"))).toMatch(/_textToSpeech = newTtsInstance\s+newTtsInstance\s+}\s+}/);
});

test("Android builds it from source, or the patch would do nothing", () => {
  const version = JSON.parse(readFileSync("node_modules/expo-speech/package.json", "utf8")).version;
  expect(Object.keys(pkg.patchedDependencies)).toContain(`expo-speech@${version}`);
  expect(pkg.expo.autolinking.android.buildFromSource).toContain("expo-speech");
});
