/**
 * What a source file loads at run time, followed to the end: the one walker of the seam tests (grammar, tutor).
 * It reads the syntax tree, not the text: import, export … from, import(…), require(…), import x = require(…), with
 * relative, "@/" and "src/" paths and every platform variant. A type is not a load. A load whose target cannot be read
 * from the source (a computed path, `const r = require`) is reported by `opaque` and must not exist.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "fs";
import path from "path";
import ts from "typescript";

export const ROOT = path.resolve(import.meta.dir, "../../..");
const CODE = /\.[jt]sx?$/;
const SUFFIXES = ["", ...["", ".native", ".android", ".ios", ".web"].flatMap((p) => [".ts", ".tsx", ".js", ".jsx", ".json"].map((e) => p + e))];

/** Source files under a path relative to the root; none when it does not exist. Tests are not part of the app. */
export function sourceFiles(rel: string): string[] {
  const abs = path.join(ROOT, rel);
  const stats = statSync(abs, { throwIfNoEntry: false });
  if (!stats) return [];
  if (stats.isFile()) return CODE.test(rel) ? [rel] : [];
  return readdirSync(abs).flatMap((name) => (name === "__tests__" || name === "__fixtures__" ? [] : sourceFiles(`${rel}/${name}`)));
}

type Loads = { files: string[]; opaque: string[] };
/** Files on disk are read once for all tests of a run. */
const onDisk = new Map<string, Loads>();

/** `overlay`: made-up contents of files (path relative to the root), for the tests of the walker itself. */
export function importGraph(overlay: Record<string, string> = {}) {
  const madeUp = new Map<string, Loads>();
  const isFile = (rel: string) => rel in overlay || (existsSync(path.join(ROOT, rel)) && statSync(path.join(ROOT, rel)).isFile());

  /** null: a package. Several files: the platforms differ. */
  function resolve(from: string, spec: string): string[] | null {
    const base = spec.startsWith("@/assets/") ? spec.slice(2) : spec.startsWith("@/") ? `src/${spec.slice(2)}` : /^(?:\.\/)?src\//.test(spec) && !spec.startsWith(".") ? spec : spec.startsWith(".") ? path.posix.join(path.posix.dirname(from), spec) : null;
    if (base === null) return null;
    const direct = SUFFIXES.map((s) => base.replace(/\/$/, "") + s).filter(isFile);
    return direct.length > 0 ? direct : SUFFIXES.slice(1).map((s) => `${base.replace(/\/$/, "")}/index${s}`).filter(isFile);
  }

  function loads(file: string): Loads {
    const cache = file in overlay ? madeUp : onDisk;
    const known = cache.get(file);
    if (known) return known;
    const found: Loads = { files: [], opaque: [] };
    cache.set(file, found);
    const source = ts.createSourceFile(file, overlay[file] ?? readFileSync(path.join(ROOT, file), "utf8"), ts.ScriptTarget.Latest, false, /x$/.test(file) ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const add = (target: ts.Node | undefined) => {
      if (target === undefined || !ts.isStringLiteralLike(target)) return void found.opaque.push("a computed path");
      const hits = resolve(file, target.text);
      if (hits?.length === 0) found.opaque.push(target.text);
      // Pictures, sounds and data load nothing further.
      else if (hits) found.files.push(...hits.filter((f) => CODE.test(f)));
    };
    const onlyTypes = (names: readonly { isTypeOnly: boolean }[]) => names.length > 0 && names.every((n) => n.isTypeOnly);
    const visit = (node: ts.Node, parent?: ts.Node): void => {
      if (ts.isImportDeclaration(node)) {
        const clause = node.importClause;
        const named = clause?.namedBindings;
        if (!clause || !(clause.isTypeOnly || (!clause.name && named && ts.isNamedImports(named) && onlyTypes(named.elements)))) add(node.moduleSpecifier);
        return;
      }
      if (ts.isExportDeclaration(node)) {
        if (node.moduleSpecifier && !node.isTypeOnly && !(node.exportClause && ts.isNamedExports(node.exportClause) && onlyTypes(node.exportClause.elements))) add(node.moduleSpecifier);
        return;
      }
      if (ts.isImportEqualsDeclaration(node)) {
        if (!node.isTypeOnly && ts.isExternalModuleReference(node.moduleReference)) add(node.moduleReference.expression);
        return;
      }
      if (ts.isTypeNode(node)) return;
      if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(node.expression) && node.expression.text === "require"))) {
        add(node.arguments[0]);
      } else if (ts.isIdentifier(node) && node.text === "require" && parent && !(ts.isCallExpression(parent) && parent.expression === node) && !(ts.isPropertyAccessExpression(parent) && parent.name === node)) {
        found.opaque.push("require used as a value");
      }
      ts.forEachChild(node, (child) => visit(child, node));
    };
    ts.forEachChild(source, (child) => visit(child, source));
    return found;
  }

  /** Every source file `start` can load, itself included. */
  function reaches(start: string): Set<string> {
    const seen = new Set<string>();
    const queue = [start];
    for (let file = queue.pop(); file !== undefined; file = queue.pop()) {
      if (seen.has(file)) continue;
      seen.add(file);
      queue.push(...loads(file).files);
    }
    return seen;
  }

  return { loads, reaches };
}
