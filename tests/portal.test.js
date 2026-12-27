const { describe, test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { JSDOM } = require("jsdom");
const { createServer } = require("../server.js");

const PUBLIC = path.join(__dirname, "..", "public");
const read = (name) => fs.readFileSync(path.join(PUBLIC, name), "utf8");
const html = read("index.html").replace(/<script[^>]*><\/script>/g, "");

const VALID = {
  name: "Abdul Rehman",
  regNo: "FA23-BSE-009",
  title: "Lab Final",
  url: "https://github.com/Abdul-Rehman-27/assignment-portal-",
};

async function waitFor(condition) {
  for (let i = 0; i < 200; i++) {
    if (condition()) return;
    await new Promise((r) => setTimeout(r, 10));
  }
}

describe("portal", () => {
  let dataDir, server, window;

  // Every test gets its own temporary data folder, never the real one.
  beforeEach(async () => {
    dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "portal-test-"));
    server = createServer(dataDir);
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    const base = `http://127.0.0.1:${server.address().port}/`;

    window = new JSDOM(html, { url: base, runScripts: "outside-only" }).window;
    window.fetch = (url, options) => fetch(new URL(url, base), options);
    window.eval(read("portal.js"));
    window.eval(read("app.js"));
    window.initPortal();
    await waitFor(() => rows().length > 0);
  });

  afterEach(() => {
    server.closeAllConnections();
    server.close();
    fs.rmSync(dataDir, { recursive: true, force: true });
  });

  const rows = () => window.document.querySelectorAll("#submissions tbody tr");
  const text = (id) => window.document.getElementById(id)?.textContent || "";
  const saved = () => {
    const file = path.join(dataDir, "submissions.json");
    return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : [];
  };

  async function fillAndSubmit(values) {
    const form = window.document.getElementById("submission-form");
    for (const [field, value] of Object.entries(values)) form.elements[field].value = value;
    form.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true }));
    await waitFor(() => window.document.getElementById("messages").textContent !== "");
  }

  test("complete details and a valid URL: submission is saved and listed", async () => {
    await fillAndSubmit(VALID);
    assert.match(text("success"), /saved successfully/i, "A success message must be shown");
    assert.equal(saved().length, 1, "Exactly one submission must be saved");
    assert.match(rows()[0].textContent, /FA23-BSE-009/);
  });

  test("missing registration number: submission is rejected with a message", async () => {
    await fillAndSubmit({ ...VALID, regNo: "" });
    assert.match(text("errors"), /Registration number is required/, "A validation message must be shown");
    assert.equal(saved().length, 0, "Nothing must be saved");
  });

  test("invalid submission URL: submission is rejected and not saved", async () => {
    await fillAndSubmit({ ...VALID, url: "not-a-url" });
    assert.match(text("errors"), /not a valid/i, "An invalid URL must be rejected with a validation message");
    assert.equal(saved().length, 0, "Nothing must be saved");
  });
});
