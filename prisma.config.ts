
import { config as loadEnv } from "dotenv";
import { defineConfig, env } from "prisma/config";

// Default to Development; allow explicit environment selection.
const envFile = process.env.PRISMA_ENV_FILE || ".env.local";

const envResult = loadEnv({
  path: envFile,
  override: true,
  quiet: true,
});

// Fail explicitly if a specifically requested env file cannot be loaded.
if (process.env.PRISMA_ENV_FILE && envResult.error) {
  throw new Error(
    `Failed to load Prisma environment file "${envFile}": ${envResult.error.message}`
  );
}

export default defineConfig({
  schema: "prisma/schema.prisma",

  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },

  datasource: {
    url: env("DIRECT_URL"),
  },
});
