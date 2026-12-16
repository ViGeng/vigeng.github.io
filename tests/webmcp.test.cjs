const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const script = readFileSync(path.join(__dirname, "../docs/javascripts/webmcp.js"), "utf8");
const profile = { name: "Wei GENG" };
const catalog = {
  schema_version: 1,
  catalog_scope: "selected_papers_on_personal_site",
  catalog_revision: "sha256:test",
  publications: [
    { title: "KUT: On-path assessment", authors: ["Wei Geng"], publication_date: "2025" },
    { title: "Distributed Computing", authors: ["Dirk Kutscher"], publication_date: "2023" },
    { title: "Efficient Offloading", authors: ["Jörg Ott"], publication_date: "2026" },
    {
      title: "Budget-Adaptive Routing",
      authors: ["Wei Geng"],
      publication_date: "2026",
      abstract: "Frames can be offloaded.",
      doi: "10.1145/3789240.3828740",
    },
  ],
};

function loadTools({ fail = false, enabled = true } = {}) {
  const tools = new Map();
  const requests = [];
  vm.runInNewContext(script, {
    document: {
      modelContext: enabled ? { registerTool: (tool) => tools.set(tool.name, tool) } : undefined,
      currentScript: { src: "https://example.test/javascripts/webmcp.js" },
    },
    URL,
    fetch: async (url, options) => {
      requests.push([url.pathname, options]);
      const data = { "/profile.json": profile, "/publications.json": catalog }[url.pathname];
      assert.equal(url.origin, "https://example.test");
      assert.ok(data);
      return { ok: !fail, json: async () => data };
    },
  });
  return { tools, requests };
}

const titles = (result) => Array.from(result.publications, ({ title }) => title);
const query = (terms) => loadTools().tools.get("search_publications").execute({ query: terms });

test("registers exactly the two read-only tools, and no tools without WebMCP", async () => {
  const { tools, requests } = loadTools();
  assert.deepEqual([...tools.keys()], ["get_profile", "search_publications"]);
  for (const tool of tools.values()) assert.equal(tool.annotations.readOnlyHint, true);
  assert.deepEqual(await tools.get("get_profile").execute({}), profile);
  assert.equal(requests[0][0], "/profile.json");
  assert.deepEqual([...loadTools({ enabled: false }).tools], []);
});

test("blank queries list all selected entries; filtered queries retain catalog metadata", async () => {
  assert.deepEqual(await loadTools().tools.get("search_publications").execute({}), catalog);
  assert.deepEqual(await query("  "), catalog);
  assert.deepEqual(titles(await query("KUT")), ["KUT: On-path assessment"]);
  assert.equal((await query("KUT")).catalog_revision, catalog.catalog_revision);
  assert.deepEqual(titles(await query("KUTSCHER")), ["Distributed Computing"]);
  assert.deepEqual(titles(await query("???")), []);
});

test("DOI matches exactly in bare, prefixed, or resolver-URL form", async () => {
  for (const value of [
    "10.1145/3789240.3828740",
    " DOI: 10.1145/3789240.3828740 ",
    "https://doi.org/10.1145/3789240.3828740",
    "https://dx.doi.org/10.1145%2F3789240.3828740#ref",
  ]) {
    assert.deepEqual(titles(await query(value)), ["Budget-Adaptive Routing"], value);
  }
  assert.deepEqual(titles(await query("https://doi.org/10.1145/3789240.382874")), []);
});

test("offloading forms and names match across fields and honor every search term", async () => {
  assert.deepEqual(titles(await query("offload")), ["Efficient Offloading", "Budget-Adaptive Routing"]);
  assert.deepEqual(titles(await query("offloading 2026")), ["Efficient Offloading", "Budget-Adaptive Routing"]);
  assert.deepEqual(titles(await query("Jorg Ott offloaded")), ["Efficient Offloading"]);
  assert.deepEqual(titles(await query("offloading 2025")), []);
});

test("reports invalid queries and source errors instead of a successful empty result", async () => {
  assert.match((await query(42)).error, /must be text/);
  const { tools } = loadTools({ fail: true });
  assert.match((await tools.get("search_publications").execute({ query: "KUT" })).error, /Could not load/);
});
