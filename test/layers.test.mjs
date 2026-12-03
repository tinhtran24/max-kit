import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { run } from "../src/cli/index.mjs";
import { applyLayers, checkLayers, findAreas, lintLocalSkills, planLayers } from "../src/core/layers.mjs";
import { editConfig, gitRepo, makeKb, quiet, tmpDir } from "./helpers.mjs";

const put = (dir, rel, text) => {
  fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
  fs.writeFileSync(path.join(dir, rel), text);
};

function appRepo() {
  const dir = gitRepo(path.join(tmpDir("app"), "app"));
  fs.mkdirSync(path.join(dir, "backend", "app"), { recursive: true });
  fs.mkdirSync(path.join(dir, "frontend", "src"), { recursive: true });
  return dir;
}

const skill = (dir, name, description = `Do ${name}. Use when ${name} is needed.`, extra = "") => put(dir, `.claude/skills/${name}/SKILL.md`, `---\nname: ${name}\ndescription: "${description}"\n---\n\n# ${name}\n${extra}`);

test("init scaffolds a layered repo that passes the check, and keeps existing files", () => {
  const dir = appRepo();
  const out = applyLayers(dir, planLayers(dir, { areas: ["backend", "frontend"], name: "Shop" }));
  assert.ok(out.written.includes("CLAUDE.md") && out.written.includes("backend/AGENTS.md") && out.written.includes(".claude/skills/README.md"));
  assert.match(fs.readFileSync(path.join(dir, "CLAUDE.md"), "utf8"), /\| change anything in `backend\/` \| `backend\/CLAUDE.md` \|/);
  assert.match(fs.readFileSync(path.join(dir, "frontend", "AGENTS.md"), "utf8"), /\[\.\.\/CLAUDE\.md\]\(\.\.\/CLAUDE\.md\)/);
  assert.deepEqual(findAreas(dir), ["backend", "frontend"]);
  const r = checkLayers(dir);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.warnings.filter((w) => !/\.agents\/skills/.test(w)), []);

  fs.writeFileSync(path.join(dir, "CLAUDE.md"), "# mine\n");
  const again = applyLayers(dir, planLayers(dir, { areas: ["backend"] }));
  assert.ok(again.kept.includes("CLAUDE.md"));
  assert.equal(fs.readFileSync(path.join(dir, "CLAUDE.md"), "utf8"), "# mine\n");
  const dry = applyLayers(dir, planLayers(dir, { areas: ["backend"] }), { force: true, dryRun: true });
  assert.ok(dry.written.includes("CLAUDE.md"));
  assert.equal(fs.readFileSync(path.join(dir, "CLAUDE.md"), "utf8"), "# mine\n");
});

test("check reports missing pointers, budgets, eager imports and broken routing", () => {
  const dir = appRepo();
  applyLayers(dir, planLayers(dir, { areas: ["backend", "frontend"] }));
  fs.rmSync(path.join(dir, "AGENTS.md"));
  fs.rmSync(path.join(dir, "backend", "AGENTS.md"));
  fs.writeFileSync(path.join(dir, "frontend", "AGENTS.md"), "# Agents\n\nSee the docs.\n");
  put(dir, "frontend/CLAUDE.md", `@../docs/big.md\n${"rule\n".repeat(200)}`);
  fs.appendFileSync(path.join(dir, "CLAUDE.md"), "| touch money | `docs/money.md` |\n");
  const r = checkLayers(dir, { budgets: { area: 150 } });
  const has = (re) => assert.ok(r.errors.some((e) => re.test(e)), `expected ${re}\n${r.errors.join("\n")}`);
  has(/^AGENTS\.md: missing/);
  has(/^backend\/AGENTS\.md: missing/);
  has(/^frontend\/AGENTS\.md: does not point at CLAUDE\.md/);
  has(/^frontend\/CLAUDE\.md: 20\d lines, budget 150/);
  has(/routing table points at docs\/money\.md, which does not exist/);
  assert.ok(r.warnings.some((w) => /frontend\/CLAUDE\.md: @\.\.\/docs\/big\.md loads eagerly/.test(w)));
  assert.deepEqual(checkLayers(tmpDir("empty")).errors, ["CLAUDE.md: missing; the root file holds one-line rules and the routing table"]);
});

test("local skills: name, description, budget, index both ways and the mirror", () => {
  const dir = appRepo();
  skill(dir, "migration");
  skill(dir, "new-page", "Build a page.");
  put(dir, ".claude/skills/wrong/SKILL.md", "---\nname: other\ndescription: x. Use when y.\n---\n");
  skill(dir, "long", "Long one. Use when testing.", "line\n".repeat(160));
  fs.mkdirSync(path.join(dir, ".claude/skills/empty"));
  put(dir, ".claude/skills/README.md", "| Skill | Use when |\n| --- | --- |\n| `migration` | x |\n| `gone` | y |\n");
  fs.mkdirSync(path.join(dir, ".agents/skills/migration"), { recursive: true });
  const r = lintLocalSkills(dir);
  const has = (re) => assert.ok(r.errors.some((e) => re.test(e)), `expected ${re}\n${r.errors.join("\n")}`);
  has(/wrong\/SKILL\.md: name "other" must match the folder "wrong"/);
  has(/long\/SKILL\.md: 1\d\d lines, budget 150/);
  has(/\.claude\/skills\/empty: no SKILL\.md/);
  has(/README\.md: new-page is not in the index/);
  has(/README\.md: lists gone, which has no folder/);
  has(/\.agents\/skills: missing .*new-page/);
  assert.ok(r.warnings.some((w) => /new-page\/SKILL\.md: description should say when to use it/.test(w)));
});

test("mk layers init/check and mk skills lint --local by repo id", async () => {
  const kb = await makeKb();
  const app = path.join(kb, "app");
  gitRepo(app);
  fs.mkdirSync(path.join(app, "backend"), { recursive: true });
  editConfig(kb, (c) => (c.repos = [{ id: "app", path: "app" }]));
  const cwd = process.cwd();
  process.chdir(kb);
  try {
    assert.equal(await quiet(() => run(["layers", "check"])), 0, "no repo has CLAUDE.md yet");
    assert.equal(await quiet(() => run(["layers", "init", "app", "--areas", "backend", "--dry-run"])), 0);
    assert.ok(!fs.existsSync(path.join(app, "CLAUDE.md")));
    assert.equal(await quiet(() => run(["layers", "init", "app", "--areas", "backend"])), 0);
    assert.equal(await quiet(() => run(["layers", "check"])), 0);
    assert.equal(await quiet(() => run(["layers", "check", "app"])), 0);
    skill(app, "deploy");
    assert.equal(await quiet(() => run(["skills", "lint", "--local", "app"])), 1, "deploy is not in the index");
    fs.appendFileSync(path.join(app, ".claude/skills/README.md"), "| `deploy` | releasing |\n");
    assert.equal(await quiet(() => run(["skills", "lint", "--local", "app"])), 0);
    await assert.rejects(quiet(() => run(["layers", "init", "app", "--areas", "nope"])), /area folder nope\//);
  } finally {
    process.chdir(cwd);
  }
});
