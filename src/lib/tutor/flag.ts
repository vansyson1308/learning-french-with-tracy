/**
 * P5f: is the optional AI help part of this build? One build-time value, EXPO_PUBLIC_TUTOR=1, unset in every build of
 * this repository. Without it Metro leaves the screen, the buttons and the client out of the bundle
 * (scripts/lib/tutor-gate.js); this constant is the second lock for everything that runs without Metro.
 */
export const TUTOR_BUILT = process.env.EXPO_PUBLIC_TUTOR === "1";
