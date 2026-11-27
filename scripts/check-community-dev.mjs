import { readFileSync } from "node:fs";
import { parse } from "dotenv";
import pg from "pg";

const local = parse(readFileSync(".env.local"));
const production = parse(readFileSync(".env")).DATABASE_URL;
const expected = {
  direct: "ep-broad-art-ae2pwx93.c-2.us-east-2.aws.neon.tech",
  pooled: "ep-broad-art-ae2pwx93-pooler.c-2.us-east-2.aws.neon.tech",
};
for (const [label, url] of [["direct", local.DIRECT_URL], ["pooled", local.DATABASE_URL]]) {
  if (!url || new URL(url).hostname !== expected[label] || new URL(url).hostname === new URL(production).hostname) {
    throw new Error("Development endpoint verification failed.");
  }
  const client = new pg.Client({ connectionString: url, connectionTimeoutMillis: 12000 });
  try {
    await client.connect();
    await client.query("BEGIN READ ONLY");
    const connection = await client.query("select current_database() db, current_schema() schema, current_setting('search_path') search_path");
    const migration = await client.query("select migration_name, finished_at, rolled_back_at, logs from public._prisma_migrations where migration_name = $1", ["20261126000000_community"]);
    const tables = await client.query("select table_name from information_schema.tables where table_schema = 'public' and table_name like 'Community%' order by table_name");
    const indexes = await client.query("select tablename, indexname from pg_indexes where schemaname = 'public' and tablename like 'Community%' order by indexname");
    const constraints = await client.query("select conname, contype from pg_constraint where connamespace = 'public'::regnamespace and conname like 'Community%' order by conname");
    const syntheticUsers = await client.query("select count(*)::int as count from public.\"User\" where email like 'community-check-%@example.invalid' or email like 'community-admin-%@example.invalid'");
    console.log(JSON.stringify({ label, connection: connection.rows[0], migration: migration.rows, tables: tables.rows, indexes: indexes.rows, constraints: constraints.rows, syntheticUsers: syntheticUsers.rows[0].count }));
    await client.query("ROLLBACK");
  } catch (error) {
    console.error(label, error.code || error.message);
    process.exitCode = 1;
  } finally {
    await client.end().catch(() => {});
  }
}
