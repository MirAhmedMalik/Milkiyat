// Starts everything: database, server and website.   npm start
import { spawn, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const server = path.join(root, "server");
const client = path.join(root, "client");
const say = (m) => console.log(`\x1b[33m[milkiyat]\x1b[0m ${m}`);
const fail = (m) => { console.error(`\x1b[31m[milkiyat]\x1b[0m ${m}`); process.exit(1); };

// Windows needs a shell to run npm; these commands are fixed text, not input.
const run = (command, cwd, quiet) => {
  const r = spawnSync(command, { cwd, shell: true, stdio: quiet ? "pipe" : "inherit", encoding: "utf8" });
  if (r.status !== 0) { if (quiet) console.error(r.stdout, r.stderr); fail(`This step failed: ${command}`); }
};
const busy = (port) => new Promise((ok) => {
  const s = net.connect({ port, host: "localhost" });
  s.once("connect", () => { s.destroy(); ok(true); });
  s.once("error", () => ok(false));
});

if (Number(process.versions.node.split(".")[0]) < 20) fail("Please install Node.js 20 or newer from https://nodejs.org");

const env = path.join(server, ".env");
if (!fs.existsSync(env)) {
  say("Creating server/.env");
  fs.writeFileSync(env, fs.readFileSync(path.join(server, ".env.example"), "utf8").replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${crypto.randomBytes(32).toString("hex")}`));
}
for (const dir of [server, client]) {
  if (!fs.existsSync(path.join(dir, "node_modules"))) { say(`Installing ${path.basename(dir)} packages (first run only)`); run("npm install", dir); }
}
if (await busy(5173)) fail("Port 5173 is in use. Is Milkiyat already running? Open http://localhost:5173");
if (await busy(4000)) fail("Port 4000 is in use. Close the other server first.");

const require = createRequire(path.join(server, "package.json"));
const { ensureDatabase, stopDatabase } = require("./scripts/localdb.cjs");
let state;
try { state = await ensureDatabase(); } catch (e) { fail(e.message); }
say("Preparing the database");
run("npx prisma generate", server, true);
run("npx prisma migrate deploy", server, true);
run("node prisma/seed.js", server, true);

const kids = [spawn(process.execPath, ["src/index.js"], { cwd: server, stdio: "inherit", env: { ...process.env, PORT: "4000" } })];
for (let i = 0; i < 60 && kids[0].exitCode === null && !(await busy(4000)); i++) await new Promise((r) => setTimeout(r, 500));
if (kids[0].exitCode !== null) fail("The server could not start. See the message above.");
kids.push(spawn(process.execPath, [path.join(client, "node_modules", "vite", "bin", "vite.js"), "--port", "5173", "--strictPort", ...(process.argv.includes("--no-open") ? [] : ["--open"])], { cwd: client, stdio: "inherit" }));
say("Website: http://localhost:5173   Press Ctrl+C to stop.");

let stopping = false;
const stop = () => {
  if (stopping) return;
  stopping = true;
  for (const k of kids) k.kill();
  if (state === "started") stopDatabase();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
for (const k of kids) k.on("exit", stop);
