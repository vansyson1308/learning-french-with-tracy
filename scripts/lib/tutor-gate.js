/**
 * Build-time gate for the optional AI help (P5f). Without EXPO_PUBLIC_TUTOR=1, which no build configuration of this
 * repository sets, Metro does not see the screen (src/app/tutor.tsx), and two imports resolve to an empty module: the one
 * that leads to the buttons, the client and the network function (src/components/tutor/gate.tsx -> ./surface) and the
 * policy text of a build with AI help (src/lib/privacy-policy.ts -> ./tutor/policy). So a normal build holds no code that
 * could open a connection and no provider's name; scripts/check-diagnostics-export.ts proves it on the output.
 *
 * CommonJS: metro.config.js loads it before any transpiler runs.
 */
const TUTOR_ENV = "EXPO_PUBLIC_TUTOR";
const TUTOR_ROUTE = "src/app/tutor.tsx";
const TUTOR_GATE = "src/components/tutor/gate.tsx";
/** [file, what it imports]: answered by nothing. */
const CLOSED = [
  [TUTOR_GATE, "./surface"],
  ["src/lib/privacy-policy.ts", "./tutor/policy"],
];

function tutorEnabled(env) {
  return (env || {})[TUTOR_ENV] === "1";
}

const pattern = (file) => file.replace(/\./g, "\\.").split("/").join("[\\\\/]");

/** Separator-agnostic (Metro tests absolute and project-relative paths). */
function tutorBlockList() {
  return [new RegExp(`(^|[\\\\/])${pattern(TUTOR_ROUTE)}$`)];
}

const closed = CLOSED.map(([from, to]) => ({ from: new RegExp(`(^|[\\\\/])${pattern(from)}$`), to }));

/** Metro's resolver, with the imports above answered by nothing. */
function withoutTutor(resolveRequest) {
  return (context, moduleName, platform) => {
    if (closed.some(({ from, to }) => moduleName === to && from.test(context.originModulePath))) return { type: "empty" };
    return (resolveRequest || context.resolveRequest)(context, moduleName, platform);
  };
}

module.exports = { TUTOR_ENV, TUTOR_ROUTE, TUTOR_GATE, tutorEnabled, tutorBlockList, withoutTutor };
