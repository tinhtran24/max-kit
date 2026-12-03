import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { run } from "../src/cli/index.mjs";
import { handleHook } from "../src/cli/hook.mjs";
import { syncKnowledgebase } from "../src/cli/sync.mjs";
import { checkItems, DEFAULT_ITEMS, itemsTemplate, planConfig, validatePlanConfig } from "../src/plans/items.mjs";
import { editConfig, fixture, makeKb, quiet } from "./helpers.mjs";

const ITEMS = planConfig({ items: ["Task", "Data changes", { label: "Verification", ask: "Which tests" }] }).items;

test("checkItems accepts headings, bold labels and none; rejects missing, empty and placeholders", () => {
  const ok = "### 1. Task\nAdd export.\n\n**Data changes**: none, no schema change\n\n## Verification\n\n- request spec for export\n";
  assert.deepEqual(checkItems(ok, ITEMS), []);
  const bad = "### 1. Task\n\nTODO\n\n### 3. Verification\n<!-- Which tests -->\n\n";
  assert.deepEqual(checkItems(bad, ITEMS), ['item 1 "Task" is not answered (write "none" and the reason if it does not apply)', 'item 2 "Data changes" is missing', 'item 3 "Verification" is not answered (write "none" and the reason if it does not apply)']);
  const list = "1. **Task**: fix login\n2. **Data changes**: none\n3. **Verification**: spec/requests/login_spec.rb\n";
  assert.deepEqual(checkItems(list, ITEMS), []);
});

test("an answer stops at the next heading, so later sections cannot fill an empty item", () => {
  const text = "### 1. Task\n\n## Notes\n\nlots of text\n\n**Data changes**: none\n\n### Verification\nspec\n";
  assert.deepEqual(checkItems(text, ITEMS), ['item 1 "Task" is not answered (write "none" and the reason if it does not apply)']);
});

test("the template lists every item and fails the check until answered", () => {
  const t = itemsTemplate(DEFAULT_ITEMS);
  assert.equal(checkItems(t, DEFAULT_ITEMS).length, DEFAULT_ITEMS.length);
  const answered = t.replace(/(<!--[^>]*-->\n)/g, "$1none\n");
  assert.deepEqual(checkItems(answered, DEFAULT_ITEMS), []);
  assert.deepEqual(validatePlanConfig({ first: true, items: ["A", { label: "B" }] }), []);
  assert.equal(validatePlanConfig({ first: "yes", items: [{}, "**x**"] }).length, 3);
});

test("plan first renders plan mode for Claude without losing other settings, the AGENTS.md rule and boot text", async () => {
  const kb = await makeKb({ extra: ["--plan-first", "--targets", "claude,codex"] });
  const settings = path.join(kb, ".claude", "settings.json");
  fs.mkdirSync(path.dirname(settings), { recursive: true });
  fs.writeFileSync(settings, JSON.stringify({ permissions: { allow: ["Bash(npm test)"] }, env: { A: "1" } }));
  let cfg = editConfig(kb, () => {});
  assert.equal(cfg.plan.first, true);
  const r = await syncKnowledgebase(cfg);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(JSON.parse(fs.readFileSync(settings, "utf8")), { permissions: { allow: ["Bash(npm test)"], defaultMode: "plan" }, env: { A: "1" } });
  assert.deepEqual((await syncKnowledgebase(cfg, { check: true })).errors, []);
  const agents = fs.readFileSync(path.join(kb, "AGENTS.md"), "utf8");
  assert.match(agents, /## Plan first/);
  assert.match(agents, /1\. \*\*Task and sources\*\*/);
  const out = JSON.parse((await handleHook("session", "claude", fixture("claude", "session-start", { cwd: kb }))).stdout);
  assert.match(out.hookSpecificOutput.additionalContext, /Plan first: before editing any file/);

  cfg = editConfig(kb, (c) => (c.plan = { first: false }));
  await syncKnowledgebase(cfg);
  assert.doesNotMatch(fs.readFileSync(path.join(kb, "AGENTS.md"), "utf8"), /## Plan first/);
});

test("invalid JSON in settings is reported, not overwritten", async () => {
  const kb = await makeKb({ extra: ["--plan-first"] });
  const settings = path.join(kb, ".claude", "settings.json");
  fs.mkdirSync(path.dirname(settings), { recursive: true });
  fs.writeFileSync(settings, "{ broken");
  const r = await syncKnowledgebase(editConfig(kb, () => {}));
  assert.ok(r.errors.some((e) => e.startsWith(".claude/settings.json: not valid JSON")));
  assert.equal(fs.readFileSync(settings, "utf8"), "{ broken");
});

test("without plan first nothing changes", async () => {
  const kb = await makeKb();
  await syncKnowledgebase(editConfig(kb, () => {}));
  assert.ok(!fs.existsSync(path.join(kb, ".claude", "settings.json")));
  assert.doesNotMatch(fs.readFileSync(path.join(kb, "AGENTS.md"), "utf8"), /Plan first/);
});

test("mk plan create prefills the items and validate enforces them; items --check reads a file", async () => {
  const kb = await makeKb({ extra: ["--plan-first"] });
  editConfig(kb, (c) => (c.plan.items = ["Task", "Verification"]));
  const cwd = process.cwd();
  process.chdir(kb);
  try {
    assert.equal(await quiet(() => run(["plan", "create", "--title", "Export", "--phase", "Build"])), 0);
    const dir = path.join(kb, "plans", fs.readdirSync(path.join(kb, "plans")).find((d) => d.includes("export")));
    const planFile = path.join(dir, "plan.md");
    assert.match(fs.readFileSync(planFile, "utf8"), /### 1\. Task\n/);
    assert.equal(await quiet(() => run(["plan", "validate"])), 1);
    fs.writeFileSync(planFile, fs.readFileSync(planFile, "utf8").replace("### 1. Task\n", "### 1. Task\n\nAdd CSV export.\n").replace("### 2. Verification\n", "### 2. Verification\n\nnone: docs only\n"));
    assert.equal(await quiet(() => run(["plan", "validate"])), 0);
    const loose = path.join(kb, "chat-plan.md");
    fs.writeFileSync(loose, "**Task**: x\n");
    assert.equal(await quiet(() => run(["plan", "items", "--check", "--file", loose])), 1);
    fs.writeFileSync(loose, "**Task**: x\n**Verification**: spec\n");
    assert.equal(await quiet(() => run(["plan", "items", "--check", "--file", loose])), 0);
    assert.equal(await quiet(() => run(["plan", "items", "--markdown"])), 0);
  } finally {
    process.chdir(cwd);
  }
});
