// Portal web server. Saves submissions in DATA_DIR/submissions.json
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const Portal = require("./public/portal.js");

const PUBLIC = path.join(__dirname, "public");
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript" };

// Same getItem/setItem shape as localStorage, so portal.js is reused unchanged.
function fileStorage(dir) {
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "submissions.json");
  return {
    getItem: () => (fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null),
    setItem: (key, value) => {
      fs.writeFileSync(file + ".tmp", value);
      fs.renameSync(file + ".tmp", file);
    },
  };
}

function json(res, code, body) {
  res.writeHead(code, { "Content-Type": "application/json" }).end(JSON.stringify(body));
}

function createServer(dataDir) {
  const storage = fileStorage(dataDir);
  return http.createServer((req, res) => {
    const url = req.url.split("?")[0];

    if (url === "/health") return json(res, 200, { status: "ok" });
    if (url === "/api/submissions" && req.method === "GET") return json(res, 200, Portal.loadAll(storage));

    if (url === "/api/submissions" && req.method === "POST") {
      let body = "";
      req.on("data", (chunk) => {
        body += chunk;
        if (body.length > 1e5) req.destroy();
      });
      req.on("end", () => {
        try {
          const result = Portal.submit(storage, JSON.parse(body));
          json(res, result.ok ? 201 : 400, result);
        } catch (e) {
          json(res, 400, { ok: false, errors: ["Invalid request."] });
        }
      });
      return;
    }

    const file = path.join(PUBLIC, path.normalize(url === "/" ? "/index.html" : url));
    if (!file.startsWith(PUBLIC + path.sep)) return json(res, 403, { error: "forbidden" });
    fs.readFile(file, (err, data) => {
      if (err) return json(res, 404, { error: "not found" });
      res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "text/plain" }).end(data);
    });
  });
}

module.exports = { createServer };

if (require.main === module) {
  const port = Number(process.env.PORT || 8000);
  const dataDir = process.env.DATA_DIR || path.join(__dirname, "data");
  createServer(dataDir).listen(port, "0.0.0.0", () => console.log(`Portal on port ${port}, data in ${dataDir}`));
  process.on("SIGTERM", () => process.exit(0));
}
