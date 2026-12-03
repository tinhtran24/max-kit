import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { syncKnowledgebase } from "../src/cli/sync.mjs";
import { loadPack } from "../src/core/model.mjs";
import { editConfig, makeKb } from "./helpers.mjs";

const SKILLS = ["mk-house-rules", "mk-perf-budgets", "mk-size-limits"];

test("the gates pack lists its recipes and renders them for claude and codex with workflow", async () => {
  delete process.env.MAX_KIT_PACKS_DIR;
  const pack = loadPack("gates");
  assert.deepEqual(pack.skills.map((s) => s.name).sort(), SKILLS);
  const kb = await makeKb({ extra: ["--targets", "claude,codex"] });
  const cfg = editConfig(kb, (c) => (c.packs = ["gates"]));
  const r = await syncKnowledgebase(cfg);
  assert.deepEqual(r.errors, []);
  for (const s of SKILLS) {
    assert.ok(fs.existsSync(path.join(kb, ".claude", "skills", s, "SKILL.md")), s);
    assert.ok(fs.existsSync(path.join(kb, ".agents", "skills", s, "references")), `${s} references`);
  }
  assert.ok(fs.existsSync(path.join(kb, ".claude", "skills", "mk-plan", "SKILL.md")), "requires workflow");
});
