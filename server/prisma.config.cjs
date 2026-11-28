// prisma.config.cjs — Prisma 7 configuration file (CommonJS format)
// The Prisma CLI reads this file for CLI operations (migrate, generate, etc.).
// Using .cjs keeps the rest of the server as CommonJS without "type":"module".
require("dotenv").config({ quiet: true }); // loads server/.env when running from server/ dir

const { defineConfig } = require("prisma/config");

module.exports = defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "node prisma/seed.js",
  },
  datasource: {
    // Use process.env directly (not Prisma's strict env() helper) so that
    // `prisma generate` works even before .env is created — generate only
    // reads the schema and doesn't need a live DB connection.
    url: process.env.DATABASE_URL || "",
  },
});

