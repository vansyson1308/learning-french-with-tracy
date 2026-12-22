/**
 * Build-time gate for the optional AI help (P5f). Without EXPO_PUBLIC_TUTOR=1, which no build configuration of this
 * repository sets, Metro does not see the screen (src/app/tutor.tsx), and the one import that leads to the buttons, the
 * client and the network function (src/components/tutor/gate.tsx -> ./surface) resolves to an empty module. So a normal
 * build holds no code that could open a connection; scripts/check-diagnostics-export.ts proves it on the output.
 *
 * CommonJS: metro.config.js loads it before any transpiler runs.
 */
const TUTOR_ENV = "EXPO_PUBLIC_TUTOR";
const TUTOR_ROUTE = "src/app/tutor.tsx";
const TUTOR_GATE = "src/components/tutor/gate.tsx";

function tutorEnabled(env) {
  return (env || {})[TUTOR_ENV] === "1";
}

const pattern = (file) => file.replace(/\./g, "\\.").split("/").join("[\\\\/]");

/** Separator-agnostic (Metro tests absolute and project-relative paths). */
function tutorBlockList() {
  return [new RegExp(`(^|[\\\\/])${pattern(TUTOR_ROUTE)}$`)];
}

const fromGate = new RegExp(`(^|[\\\\/])${pattern(TUTOR_GATE)}$`);

/** Metro's resolver, with the gate's "./surface" answered by nothing. */
function withoutTutor(resolveRequest) {
  return (context, moduleName, platform) => {
    if (moduleName === "./surface" && fromGate.test(context.originModulePath)) return { type: "empty" };
    return (resolveRequest || context.resolveRequest)(context, moduleName, platform);
  };
}

module.exports = { TUTOR_ENV, TUTOR_ROUTE, TUTOR_GATE, tutorEnabled, tutorBlockList, withoutTutor };
