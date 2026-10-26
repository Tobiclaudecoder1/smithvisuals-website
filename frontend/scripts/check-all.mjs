#!/usr/bin/env node
// Runs every guard in scripts/check-*. These are the regression tripwires for
// classes of bug this codebase has actually shipped before — unguarded server
// actions, anonymous writes, cross-user reads, spoofable rate limits. Without
// database-level RLS they are the only thing standing behind app-layer authz,
// so keep them green.
//
//   pnpm check            all of them
//   pnpm check <name>     just one (substring match, e.g. `pnpm check guards`)
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import path from "node:path";

const dir = path.join(process.cwd(), "scripts");
const filter = process.argv[2];

const checks = readdirSync(dir)
  .filter((f) => /^check-.*\.(ts|mjs)$/.test(f) && f !== "check-all.mjs")
  .filter((f) => !filter || f.includes(filter))
  .sort();

if (checks.length === 0) {
  console.error(filter ? `No check matches "${filter}".` : "No checks found.");
  process.exit(1);
}

let failed = 0;
for (const file of checks) {
  const name = file.replace(/^check-|\.(ts|mjs)$/g, "");
  process.stdout.write(`▸ ${name} … `);
  try {
    const runner = file.endsWith(".mjs") ? "node" : "tsx";
    const out = execFileSync("npx", [runner, path.join("scripts", file)], {
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    console.log("ok");
    if (process.env.VERBOSE) process.stdout.write(out);
  } catch (error) {
    failed += 1;
    console.log("FAILED");
    process.stdout.write(`${error.stdout ?? ""}${error.stderr ?? ""}\n`);
  }
}

console.log(`\n${checks.length - failed}/${checks.length} checks passed`);
process.exit(failed > 0 ? 1 : 0);
