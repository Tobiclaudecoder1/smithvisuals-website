#!/usr/bin/env node
/**
 * A Next.js layout does NOT run for a Server Action — every `"use server"`
 * function is its own POST endpoint reachable by anyone who can guess its id.
 * So `requireAdminAccess()` in app/(admin)/layout.tsx guards nothing, and a
 * `"use server"` module under lib/ is exactly as reachable as one under app/.
 * Each action must guard itself.
 *
 * This parses (TypeScript's own AST — no text matching, so a comment that
 * merely mentions a guard proves nothing) every server action in the repo and
 * asserts it really CALLS a guard somewhere in its body, directly or through a
 * helper that does. Run via `npm run check:guards`.
 *
 * Names are RESOLVED, not matched. Every callee becomes a `module#export` id
 * via the file's own import bindings, so a local helper that merely happens to
 * be named `requireAdminAccess` — or `handleSave`, or anything else a real
 * guard-equivalent helper is called — resolves to its own module and proves
 * nothing. Only `lib/admin/require-admin#requireAdmin*` seeds the guard set.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import ts from "typescript";

const ROOT = process.cwd();
const SCAN_DIRS = ["app", "lib", "components"];

/** The one module that may define a guard, and the only exports that count. */
const GUARD_MODULE = "lib/admin/require-admin";
const GUARD_EXPORTS = ["requireAdminAccess", "requireAdminApiAuth"];
const SEED_GUARDS = GUARD_EXPORTS.map((n) => `${GUARD_MODULE}#${n}`);

/**
 * Server actions that are PUBLIC on purpose. Adding an entry here is a
 * deliberate, reviewable decision — that is the whole point of keeping the list
 * in the lint instead of honouring an in-file marker comment.
 */
const PUBLIC_BY_DESIGN = new Set([
  // Writes the visitor's language cookie. No DB access, no privileged data.
  "lib/i18n/actions#setLocale",
  // Registration itself. Gated by `registrationDisabled` and the per-account /
  // per-IP limits in lib/auth/auth.ts, not by an admin role.
  "app/auth/sign-up/page#handleSignUp",
  // The install bootstrap. Cannot take an admin guard — it runs precisely when
  // the install has NO admin. Authorization is the setup key from the server
  // log, checked in `completeSetup()` together with "does this install still
  // have no admin at all". See lib/auth/setup-key.ts.
  "app/setup/page#handleSetup",
]);

function walk(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name === "node_modules" || e.name.startsWith(".")) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.tsx?$/.test(e.name)) out.push(p);
  }
  return out;
}

const isUseServer = (stmt) =>
  ts.isExpressionStatement(stmt) &&
  ts.isStringLiteral(stmt.expression) &&
  stmt.expression.text === "use server";

const isFnLike = (n) =>
  ts.isFunctionDeclaration(n) ||
  ts.isFunctionExpression(n) ||
  ts.isArrowFunction(n) ||
  ts.isMethodDeclaration(n);

const hasExportKeyword = (n) =>
  (n.modifiers ?? []).some((m) => m.kind === ts.SyntaxKind.ExportKeyword);

/** Repo-relative, extension-less, forward-slashed — the module half of an id. */
const modId = (abs) => relative(ROOT, abs).replace(/\.tsx?$/, "").split(sep).join("/");

const CANDIDATES = [".ts", ".tsx", "/index.ts", "/index.tsx"];

/**
 * `@/x` and `./x` → module id. Anything else is a node_modules package, which
 * can never be a guard or a guard-equivalent helper, so it stays unresolved.
 */
function resolveModule(fromAbs, spec) {
  const base = spec.startsWith("@/")
    ? join(ROOT, spec.slice(2))
    : spec.startsWith(".")
      ? resolve(dirname(fromAbs), spec)
      : null;
  if (!base) return null;
  const hit = CANDIDATES.find((e) => existsSync(base + e));
  return hit ? modId(base + hit) : null;
}

const fnInitializer = (decl) =>
  decl.initializer &&
  (ts.isArrowFunction(decl.initializer) || ts.isFunctionExpression(decl.initializer))
    ? decl.initializer
    : null;

const callGraph = new Map(); // "module#name" -> Set<"module#name"> it calls
const actions = new Map(); // "module#name" -> { file, line, calls }

for (const abs of SCAN_DIRS.flatMap((d) => walk(join(ROOT, d)))) {
  const file = relative(ROOT, abs);
  const self = modId(abs);
  const src = ts.createSourceFile(
    abs,
    readFileSync(abs, "utf8"),
    ts.ScriptTarget.Latest,
    true,
    abs.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );

  const nameOf = (fn) => {
    if (fn.name) return fn.name.getText(src);
    const p = fn.parent;
    if (p && ts.isVariableDeclaration(p)) return p.name.getText(src);
    if (p && ts.isPropertyAssignment(p)) return p.name.getText(src);
    return null;
  };

  /* 1 — bindings: which module does each name in this file actually come from? */
  const imported = new Map(); // local name -> "module#export"
  const namespaces = new Map(); // local name -> module ("import * as x")
  for (const stmt of src.statements) {
    if (ts.isImportDeclaration(stmt) && stmt.importClause) {
      const mod = resolveModule(abs, stmt.moduleSpecifier.text);
      if (!mod) continue;
      const clause = stmt.importClause;
      if (clause.name) imported.set(clause.name.text, `${mod}#default`);
      const nb = clause.namedBindings;
      if (nb && ts.isNamespaceImport(nb)) namespaces.set(nb.name.text, mod);
      else if (nb && ts.isNamedImports(nb)) {
        for (const el of nb.elements) {
          imported.set(el.name.text, `${mod}#${(el.propertyName ?? el.name).text}`);
        }
      }
    } else if (
      // `export { guard } from "./x"` — this module's `guard` IS x's `guard`.
      ts.isExportDeclaration(stmt) &&
      stmt.moduleSpecifier &&
      stmt.exportClause &&
      ts.isNamedExports(stmt.exportClause)
    ) {
      const mod = resolveModule(abs, stmt.moduleSpecifier.text);
      if (!mod) continue;
      for (const el of stmt.exportClause.elements) {
        // An alias is an edge in the call graph: re-export inherits guard-ness.
        callGraph.set(
          `${self}#${el.name.text}`,
          new Set([`${mod}#${(el.propertyName ?? el.name).text}`]),
        );
      }
    }
  }

  /* 2 — every function NAME declared in this file, at any nesting depth. */
  const declared = new Set();
  const collect = (n) => {
    if (isFnLike(n)) {
      const name = nameOf(n);
      if (name) declared.add(name);
    }
    ts.forEachChild(n, collect);
  };
  ts.forEachChild(src, collect);

  // A local declaration wins over an import of the same name. It cannot legally
  // be both at module scope; a nested shadow resolves to this file, i.e. NOT a
  // guard — the fail-closed direction.
  const resolveName = (name) =>
    declared.has(name) ? `${self}#${name}` : (imported.get(name) ?? `${self}#${name}`);

  /** Every call inside `fn` (nested closures included), as resolved ids. */
  function calledIds(fn) {
    const ids = new Set();
    const visit = (n) => {
      if (ts.isCallExpression(n)) {
        const c = n.expression;
        if (ts.isIdentifier(c)) ids.add(resolveName(c.text));
        // `ns.guard()` after `import * as ns` is the only property access that
        // can name an imported binding. Every other `a.b()` is a method call,
        // which no guard is reached through.
        else if (
          ts.isPropertyAccessExpression(c) &&
          ts.isIdentifier(c.expression) &&
          namespaces.has(c.expression.text)
        ) {
          ids.add(`${namespaces.get(c.expression.text)}#${c.name.text}`);
        }
      }
      ts.forEachChild(n, visit);
    };
    ts.forEachChild(fn, visit);
    return ids;
  }

  const addAction = (name, fn) => {
    const { line } = src.getLineAndCharacterOfPosition(fn.getStart(src));
    const key = `${self}#${name ?? `<anonymous>@${line + 1}`}`;
    if (!actions.has(key))
      actions.set(key, { file, line: line + 1, calls: calledIds(fn) });
  };

  // Call graph over every function in the file + every INLINE "use server".
  const visit = (n) => {
    if (isFnLike(n)) {
      const name = nameOf(n);
      if (name) {
        const id = `${self}#${name}`;
        const calls = callGraph.get(id) ?? new Set();
        for (const c of calledIds(n)) calls.add(c);
        callGraph.set(id, calls);
      }
      if (n.body && ts.isBlock(n.body) && n.body.statements.some(isUseServer)) {
        addAction(name, n);
      }
    }
    ts.forEachChild(n, visit);
  };
  ts.forEachChild(src, visit);

  // Module-level "use server" → every export is an action, directive or not.
  if (src.statements.some(isUseServer)) {
    for (const stmt of src.statements) {
      if (!hasExportKeyword(stmt)) continue;
      if (ts.isFunctionDeclaration(stmt)) addAction(nameOf(stmt), stmt);
      else if (ts.isVariableStatement(stmt))
        for (const d of stmt.declarationList.declarations) {
          const fn = fnInitializer(d);
          if (fn) addAction(d.name.getText(src), fn);
        }
    }
  }
}

// A function that calls a guard IS a guard to its own callers — that is what
// lets lib/ai/ai-actions.ts pass: every export goes through aiGenerate(), which
// guards. Fixpoint over the repo-wide call graph, on resolved ids.
const guards = new Set(SEED_GUARDS);
for (let changed = true; changed; ) {
  changed = false;
  for (const [id, calls] of callGraph) {
    if (guards.has(id)) continue;
    if ([...calls].some((c) => guards.has(c))) {
      guards.add(id);
      changed = true;
    }
  }
}

if (!actions.size) {
  console.error("check:guards found NO server actions — the scan itself is broken.");
  process.exit(1);
}
// A moved/renamed guard module would silently make the seed ids unreachable,
// i.e. flag all 84 actions. Say why instead.
if (!existsSync(join(ROOT, `${GUARD_MODULE}.ts`))) {
  console.error(`check:guards: guard module ${GUARD_MODULE}.ts is gone — update GUARD_MODULE.`);
  process.exit(1);
}

const bad = [...actions].filter(
  ([key, a]) => !PUBLIC_BY_DESIGN.has(key) && ![...a.calls].some((c) => guards.has(c)),
);

if (bad.length) {
  console.error(
    `UNGUARDED SERVER ACTIONS (${bad.length} of ${actions.size}):\n` +
      bad.map(([key, a]) => `  ${a.file}:${a.line}  ${key.split("#")[1]}`).join("\n") +
      `\n\nEach must call ${GUARD_EXPORTS.join(" or ")} from "@/${GUARD_MODULE}" — ` +
      `directly or via a helper that does.`,
  );
  process.exit(1);
}

console.log(
  `ok: ${actions.size} server actions guarded ` +
    `(${PUBLIC_BY_DESIGN.size} public by design, ${guards.size - SEED_GUARDS.length} guard-equivalent helpers)`,
);
