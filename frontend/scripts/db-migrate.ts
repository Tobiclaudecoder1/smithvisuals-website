import { execSync } from "node:child_process";
import { loadProjectEnv } from "./load-env";

loadProjectEnv();

function requireEnv(name: string) {
  const value = process.env[name];
  if (!value || value.trim().length === 0) {
    throw new Error(`Missing environment variable: ${name}`);
  }

  return value.trim();
}

function run(command: string) {
  execSync(command, { stdio: "inherit" });
}

async function main() {
  requireEnv("DATABASE_URL");

  console.log("Generating Drizzle migration files...");
  run("npx drizzle-kit generate");

  console.log("Applying migrations to the database...");
  run("npx drizzle-kit migrate");
}

void main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(message);
  process.exit(1);
});
