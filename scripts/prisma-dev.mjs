import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { parse } from "dotenv";

const production = parse(readFileSync(".env")).DATABASE_URL;
const local = parse(readFileSync(".env.local"));
const development = local.DATABASE_URL;
const direct = local.DIRECT_URL;
if (!production || !development || !direct) throw new Error("Production, development pooled, and development direct URLs are required.");
const prodHost = new URL(production).hostname;
const devHost = new URL(development).hostname;
const directHost = new URL(direct).hostname;
if (devHost !== "ep-broad-art-ae2pwx93-pooler.c-2.us-east-2.aws.neon.tech" ||
    directHost !== "ep-broad-art-ae2pwx93.c-2.us-east-2.aws.neon.tech" ||
    devHost === prodHost || directHost === prodHost ||
    new URL(development).pathname !== new URL(direct).pathname) {
  throw new Error("Refusing Prisma operation: development endpoint does not match the verified Neon branch.");
}
const args = process.argv.slice(2);
if (!args.length) throw new Error("Provide a Prisma command.");
const result = spawnSync(process.execPath, ["node_modules/prisma/build/index.js", ...args], {
  env: { ...process.env, DATABASE_URL: development, DIRECT_URL: direct, ECHO_DATABASE_ENV: "development" },
  stdio: "inherit",
});
process.exit(result.status ?? 1);
