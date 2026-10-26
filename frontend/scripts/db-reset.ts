import { Client } from "pg";
import { loadProjectEnv } from "./load-env";

loadProjectEnv();

function getDbUrl() {
  const dbUrl = process.env.DATABASE_URL?.trim();
  if (!dbUrl) {
    throw new Error(
      "Missing DATABASE_URL. Copy .env.example to .env and point it at your Postgres " +
        "(the docker-compose service listens on localhost:5433 by default).",
    );
  }
  return dbUrl;
}

async function main() {
  const client = new Client({ connectionString: getDbUrl() });
  await client.connect();

  try {
    console.log("Resetting database — dropping the public and drizzle schemas...\n");

    // `drizzle` holds the migration journal — leaving it makes drizzle-kit
    // think the (now gone) migrations are still applied.
    await client.query(`
      DROP SCHEMA IF EXISTS drizzle CASCADE;
      DROP SCHEMA public CASCADE;
      CREATE SCHEMA public;
    `);

    const { rows } = await client.query<{ count: string }>(
      "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public'",
    );

    console.log(`\n✓ Schema reset. Tables remaining: ${rows[0].count}`);
    console.log("Run 'npm run db:setup' to set up the database.\n");
  } finally {
    await client.end();
  }
}

void main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(message);
  process.exit(1);
});
