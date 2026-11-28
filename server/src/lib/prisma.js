// Prisma 7: still uses @prisma/client (prisma-client-js provider) but now
// requires a driver adapter instead of the built-in Rust query engine.
require("dotenv").config({ quiet: true });
const { PrismaClient } = require("@prisma/client");
const { PrismaPg } = require("@prisma/adapter-pg");
const { Pool } = require("pg");

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);

// Single shared instance — avoids exhausting DB connections on hot reload.
const prisma = new PrismaClient({ adapter });

module.exports = prisma;


