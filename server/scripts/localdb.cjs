// Starts a bundled PostgreSQL when DATABASE_URL points at this machine and
// nothing is listening there. If you already run your own PostgreSQL, this
// does nothing and your server is used instead.
//   node scripts/localdb.cjs          start
//   node scripts/localdb.cjs stop     stop
require("dotenv").config({ quiet: true, path: require("path").join(__dirname, "..", ".env") });
const net = require("net");
const path = require("path");
const fs = require("fs");
const os = require("os");
const { spawnSync, spawn } = require("child_process");
const { Client } = require("pg");

const DATA = path.join(__dirname, "..", ".localdb");
const LOG = path.join(__dirname, "..", ".localdb.log");

function portOpen(host, port) {
  return new Promise((resolve) => {
    const s = net.connect({ host, port });
    s.setTimeout(4000);
    const done = (v) => { s.destroy(); resolve(v); };
    s.once("connect", () => done(true));
    s.once("error", () => done(false));
    s.once("timeout", () => done(false));
  });
}

function pgBin(name) {
  const arch = process.arch === "arm64" ? "arm64" : "x64";
  const plat = { win32: "windows", darwin: "darwin", linux: "linux" }[process.platform];
  const ext = process.platform === "win32" ? ".exe" : "";
  const p = path.join(__dirname, "..", "node_modules", "@embedded-postgres", `${plat}-${arch}`, "native", "bin", name + ext);
  if (!fs.existsSync(p)) throw new Error("No PostgreSQL found. Install PostgreSQL, or run npm install in server/ again.");
  return p;
}

function config() {
  const raw = process.env.DATABASE_URL;
  if (!raw) throw new Error("DATABASE_URL is missing. Copy .env.example to server/.env first.");
  const url = new URL(raw);
  return {
    raw, url, host: url.hostname, port: Number(url.port || 5432),
    user: decodeURIComponent(url.username || "postgres"),
    password: decodeURIComponent(url.password || "postgres"),
    name: url.pathname.slice(1),
  };
}

async function ensureDatabase() {
  const c = config();
  if (await portOpen(c.host, c.port)) return "existing";
  if (!["localhost", "127.0.0.1", "[::1]"].includes(c.host)) {
    throw new Error(`Cannot reach the database at ${c.host}:${c.port}.`);
  }

  if (!fs.existsSync(path.join(DATA, "PG_VERSION"))) {
    console.log("[db] First run: creating a local database in server/.localdb ...");
    const pw = path.join(os.tmpdir(), `mlk-${process.pid}.txt`);
    fs.writeFileSync(pw, c.password);
    const r = spawnSync(pgBin("initdb"), ["-D", DATA, "-U", c.user, "--auth=scram-sha-256", `--pwfile=${pw}`, "--encoding=UTF8", "--locale=C"], { encoding: "utf8" });
    fs.rmSync(pw, { force: true });
    if (r.status !== 0) throw new Error("Creating the local database failed:\n" + (r.stderr || r.error));
  }
  // pg_ctl detaches the server, so closing this window never corrupts it.
  const child = spawn(pgBin("pg_ctl"), ["start", "-w", "-t", "60", "-D", DATA, "-l", LOG, "-o", `-p ${c.port}`], { stdio: "ignore", detached: true, windowsHide: true });
  child.unref();

  const admin = new URL(c.raw);
  admin.pathname = "/postgres";
  let last;
  for (let i = 0; i < 60; i++) {
    const cl = new Client({ connectionString: admin.toString() });
    cl.on("error", () => {});
    try {
      await cl.connect();
      const r = await cl.query("select 1 from pg_database where datname=$1", [c.name]);
      if (!r.rowCount) await cl.query(`create database "${c.name.replace(/"/g, '""')}"`);
      await cl.end();
      console.log(`[db] Local PostgreSQL ready on port ${c.port}`);
      return "started";
    } catch (e) {
      last = e;
      await cl.end().catch(() => {});
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
  throw new Error(`The local database did not start (${last && last.message}). See server/.localdb.log`);
}

function stopDatabase() {
  if (!fs.existsSync(path.join(DATA, "PG_VERSION"))) return console.log("[db] No bundled database to stop.");
  const r = spawnSync(pgBin("pg_ctl"), ["stop", "-D", DATA, "-m", "fast"], { encoding: "utf8" });
  console.log(r.status === 0 ? "[db] Stopped." : "[db] It was not running.");
}

module.exports = { ensureDatabase, stopDatabase };

if (require.main === module) {
  if (process.argv[2] === "stop") stopDatabase();
  else ensureDatabase()
    .then((s) => { if (s === "existing") console.log("[db] Using the PostgreSQL that is already running."); process.exit(0); })
    .catch((e) => { console.error("[db]", e.message); process.exit(1); });
}
