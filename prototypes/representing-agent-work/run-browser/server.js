// Run browser: step through the scripts from a minibacon run.
//
//     node run-browser/server.js      then open http://localhost:8765
//
// Serves the page in public/ and read-only copies of the files in minibacon/runs/,
// on localhost only. The scripts themselves run in the browser, in Pyodide.

const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 8765;
const PUBLIC = path.join(__dirname, "public");
const MINIBACON = path.resolve(__dirname, "../minibacon");
const RUNS = path.join(MINIBACON, "runs");
// Files may only come from here. A run's data/ is a symlink into minibacon/data/.
const ALLOWED = [RUNS, path.join(MINIBACON, "data")].map((p) => fs.realpathSync(p));
// The parts of a run folder its scripts read from.
const RUN_PARTS = ["scripts", "data", "outputs"];

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" };

function isAllowed(file) {
  if (!fs.existsSync(file)) return false;
  const real = fs.realpathSync(file);
  return ALLOWED.some((dir) => real === dir || real.startsWith(dir + path.sep));
}

// Every file under `dir` (following symlinks), as paths relative to `base`.
function listFiles(dir, base) {
  return fs.readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) return listFiles(full, base);
    return [path.relative(base, full)];
  });
}

function sendFile(res, file) {
  res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "text/plain; charset=utf-8" });
  fs.createReadStream(file).pipe(res);
}

function sendJson(res, value) {
  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(JSON.stringify(value));
}

function notFound(res) {
  res.writeHead(404);
  res.end("not found");
}

http
  .createServer((req, res) => {
    const url = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    let m;

    // List of runs, newest first.
    if (url === "/api/runs") {
      const runs = fs.readdirSync(RUNS).filter((name) => fs.statSync(path.join(RUNS, name)).isDirectory());
      return sendJson(res, runs.sort().reverse());
    }

    // Files a run's scripts can read.
    if ((m = url.match(/^\/api\/runs\/([^/]+)\/files$/))) {
      const run = path.join(RUNS, m[1]);
      if (!isAllowed(run)) return notFound(res);
      const parts = RUN_PARTS.map((p) => path.join(run, p)).filter((p) => fs.existsSync(p));
      return sendJson(res, parts.flatMap((p) => listFiles(p, run)));
    }

    // One file from a run.
    if (url.startsWith("/runs/")) {
      const file = path.join(RUNS, url.slice("/runs/".length));
      if (!isAllowed(file) || !fs.statSync(file).isFile()) return notFound(res);
      return sendFile(res, file);
    }

    // The page itself.
    const file = path.join(PUBLIC, url === "/" ? "index.html" : url);
    if (!file.startsWith(PUBLIC + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return notFound(res);
    sendFile(res, file);
  })
  .listen(PORT, "127.0.0.1", () => console.log(`Run browser at http://localhost:${PORT}`));
