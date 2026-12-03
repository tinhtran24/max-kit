import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { run } from "../src/cli/index.mjs";
import { checkDocs, validateDocs } from "../src/core/docs-check.mjs";
import { editConfig, makeKb, quiet } from "./helpers.mjs";

const put = (dir, rel, text) => {
  const f = path.join(dir, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, text);
};

const lines = (n) => Array.from({ length: n }, (_, i) => `line ${i + 1}`).join("\n");

function layeredRepo(dir) {
  put(dir, "CLAUDE.md", "# App\n\nDecisions are ADR-0001 and ADR-0002. Domain: KB:index.\n\n| Before you ... | Read |\n| --- | --- |\n| change the API | `api/CLAUDE.md` |\n| add a table | skill `migration`, `docs/tenancy.md` |\n| anything in `app/...` | `docs/adr/README.md` |\n");
  put(dir, "api/CLAUDE.md", "# API\n\nSee [tenancy](../docs/tenancy.md#rules) and [site](https://example.com).\n");
  put(dir, "docs/tenancy.md", "# Tenancy\n\nBusiness rules: KB:tenancy. Code sample: `[x](nowhere.md)`.\n\n```md\n[y](also-nowhere.md)\n```\n");
  put(dir, "docs/adr/README.md", "| ADR | Decision |\n| --- | --- |\n| [ADR-0001](0001-first.md) | First |\n| [ADR-0002](0002-second.md) | Second |\n");
  put(dir, "docs/adr/0001-first.md", "# ADR-0001: First\n\n- Status: Accepted\n- Date: 2026-01-01\n");
  put(dir, "docs/adr/0002-second.md", "# ADR-0002: Second\n\n- Status: Accepted\n- Date: 2026-01-02\n");
  put(dir, "docs/kb-links.md", "| Id | Location |\n| --- | --- |\n| `KB:index` | `knowledge/business/index.md` |\n| `KB:tenancy` | `knowledge/business/tenancy.md` |\n");
  put(dir, ".claude/skills/migration/SKILL.md", "---\nname: migration\n---\n\n# Migration\n");
  put(dir, "bin/tool.mjs", "export const x = 1;\n");
}

const SPEC = {
  id: "app",
  root: "app",
  budgets: { "CLAUDE.md": 20, "*/CLAUDE.md": 30, ".claude/skills/*/SKILL.md": 10 },
  adr: { dir: "docs/adr" },
  links: { file: "docs/kb-links.md", prefix: "KB", forbidPaths: ["knowledge/(business|harness)/"] },
  routing: "CLAUDE.md"
};

async function setup(spec = SPEC) {
  const kb = await makeKb();
  layeredRepo(path.join(kb, "app"));
  const cfg = editConfig(kb, (c) => (c.docs = spec));
  return { kb, cfg, app: path.join(kb, "app") };
}

const errorsOf = (cfg) => checkDocs(cfg, cfg.docs[0]).errors;

test("a clean layered repo passes", async () => {
  const { cfg } = await setup();
  const r = checkDocs(cfg, cfg.docs[0]);
  assert.deepEqual(r.errors, []);
  assert.ok(r.notes.some((n) => /2 ADR/.test(n)));
  assert.ok(r.notes.some((n) => /2 KB id/.test(n)));
});

test("line budgets apply by exact name first, then by glob", async () => {
  const { cfg, app } = await setup();
  put(app, "CLAUDE.md", `${lines(21)}\n`);
  put(app, "web/CLAUDE.md", lines(31));
  put(app, ".claude/skills/big/SKILL.md", lines(11));
  const errs = errorsOf(cfg);
  assert.ok(errs.some((e) => e.startsWith("CLAUDE.md: 21 lines, budget 20")));
  assert.ok(errs.some((e) => e.startsWith("web/CLAUDE.md: 31 lines, budget 30")));
  assert.ok(errs.some((e) => e.startsWith(".claude/skills/big/SKILL.md: 11 lines, budget 10")));
});

test("unknown ADR and link ids fail; ids in code spans are not ADR references", async () => {
  const { cfg, app } = await setup();
  put(app, "docs/x.md", "See ADR-0009 and KB:missing. Example: `ADR-0042`.\n");
  const errs = errorsOf(cfg);
  assert.ok(errs.includes("docs/x.md: ADR-0009 does not exist in docs/adr"));
  assert.ok(errs.includes("docs/x.md: KB:missing is not in docs/kb-links.md"));
  assert.ok(!errs.some((e) => e.includes("ADR-0042")));
});

test("only the link table may hold paths into the knowledgebase, in any text file", async () => {
  const { cfg, app } = await setup();
  put(app, "bin/tool.mjs", 'const p = "../knowledge/harness/features.yml";\n');
  put(app, "docs/y.md", "Read knowledge/business/index.md directly.\n");
  const errs = errorsOf(cfg);
  assert.ok(errs.some((e) => e.startsWith("bin/tool.mjs:1: path into the knowledgebase")));
  assert.ok(errs.some((e) => e.startsWith("docs/y.md:1: path into the knowledgebase")));
});

test("broken relative links fail; anchors, URLs and code are ignored", async () => {
  const { cfg, app } = await setup();
  put(app, "docs/z.md", "[ok](tenancy.md) [anchor](#top) [web](https://x.y) [gone](missing.md) [up](../nope/a.md#b)\n");
  const errs = errorsOf(cfg);
  assert.deepEqual(errs.filter((e) => e.includes("broken link")).sort(), ["docs/z.md: broken link ../nope/a.md#b", "docs/z.md: broken link missing.md"]);
});

test("routing tables must point at files that exist", async () => {
  const { cfg, app } = await setup();
  fs.rmSync(path.join(app, "docs/tenancy.md"));
  put(app, "api/CLAUDE.md", "# API\n");
  const errs = errorsOf(cfg);
  assert.ok(errs.includes("CLAUDE.md: routing table points at docs/tenancy.md, which does not exist"));
  assert.ok(!errs.some((e) => e.includes("app/...")));
});

test("git-ignored files are skipped and include/exclude narrow the docs", async () => {
  const { kb, app } = await setup();
  execFileSync("git", ["init", "-q"], { cwd: app });
  put(app, ".gitignore", "notes/\n");
  put(app, "notes/scratch.md", "ADR-0999\n");
  put(app, "vendor-docs/old.md", "ADR-0998\n");
  const cfg = editConfig(kb, (c) => (c.docs = { ...SPEC, exclude: "vendor-docs/**" }));
  assert.deepEqual(errorsOf(cfg), []);
});

test("config problems are reported", () => {
  assert.deepEqual(validateDocs(SPEC), []);
  const p = validateDocs([{ root: "/abs", budgets: { "a.md": 0 }, links: { prefix: "1x" }, adr: { pattern: "ADR-\\d+" } }]);
  assert.equal(p.length, 5);
});

test("mk docs check and mk check report failures", async () => {
  const { kb, app } = await setup();
  const cwd = process.cwd();
  process.chdir(kb);
  try {
    assert.equal(await quiet(() => run(["docs", "check"])), 0);
    assert.equal(await quiet(() => run(["docs", "check", "app"])), 0);
    assert.equal(await quiet(() => run(["docs", "check", "nope"])), 1);
    put(app, "docs/bad.md", "ADR-0007\n");
    assert.equal(await quiet(() => run(["docs", "check"])), 1);
    assert.equal(await quiet(() => run(["check"])), 1);
    assert.equal(await quiet(() => run(["docs"])), 0);
  } finally {
    process.chdir(cwd);
  }
});
