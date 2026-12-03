import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { run } from "../src/cli/index.mjs";
import { validatePrBody } from "../src/cli/pr-body.mjs";
import { prSections, sectionBody, validatePrSections } from "../src/core/pr-sections.mjs";
import { buildPrBody } from "../src/plans/pr-body.mjs";
import { createPlan } from "../src/plans/plans.mjs";
import { editConfig, makeKb, quiet } from "./helpers.mjs";

const ECO = {
  sections: [
    { title: "Plan", from: "plan-items" },
    { title: "Namespace", from: "item:scope" },
    { title: "Verification", from: "verification" },
    { title: "Onboarding", from: "item:impact" },
    { title: "Decisions / for the reviewer", aliases: ["Decisions"], from: "decisions" }
  ]
};

function answered(planFile) {
  let t = fs.readFileSync(planFile, "utf8");
  t = t.replace("What is true when this plan is done.", "Orders export to CSV with the active filters.");
  t = t.replace(/(### \d+\. ([^\n]+)\n\n<!--[^>]*-->\n)/g, (_, head, label) => `${head}${label === "Scope" ? "orders module; invoices out of scope" : label === "Data changes" ? "none: no schema change" : `answer for ${label.toLowerCase()}`}\n`);
  return `${t.trimEnd()}\n\n## Decisions\n\nStream rows instead of building the file in memory.\n`;
}

async function setup(prBody) {
  const kb = await makeKb({ extra: ["--plan-first"] });
  const cfg = editConfig(kb, (c) => {
    if (prBody) c.prBody = prBody;
  });
  const fdir = path.join(kb, "knowledge", "harness");
  fs.writeFileSync(path.join(fdir, "runs", "2026-12-01-verify-shop-orders-001.md"), "---\nfeatures: [SHOP-ORDERS-001]\ndate: 2026-12-01\nresult: passed\nlevel: e2e\ncommit: abc123\nrepo: knowledgebase\n---\n");
  fs.writeFileSync(
    path.join(fdir, "features", "SHOP-ORDERS-001.yml"),
    "id: SHOP-ORDERS-001\ntitle: Orders\narea: orders\nstate: active\nverification_level: e2e\ntrigger:\n  type: user_request\n  summary: x\nbehavior: x\nverification:\n  protocol: x\n  expected_result: x\nevidence:\n  - harness/runs/2026-12-01-verify-shop-orders-001.md\nunknowns: []\nupdated_at: 2026-12-01\n"
  );
  const plan = createPlan({ title: "Orders CSV export", phases: ["Build export"], feature: "SHOP-ORDERS-001", items: cfg.plan.items, cwd: kb });
  fs.writeFileSync(path.join(plan.dir, "plan.md"), answered(path.join(plan.dir, "plan.md")));
  const phase = path.join(plan.dir, plan.phases[0].file);
  fs.writeFileSync(phase, fs.readFileSync(phase, "utf8").replace(/## Verification\n/, "## Verification\n\nbin/rspec spec/requests/orders/export_spec.rb\n"));
  return { kb, cfg: editConfig(kb, () => {}), plan };
}

test("from-plan fills the default contract and leaves human-only sections to fill in", async () => {
  const { cfg, plan } = await setup();
  const sections = prSections(cfg.raw.prBody);
  const out = buildPrBody({ planDir: plan.dir, cfg, sections });
  assert.match(out.body, /## End-to-end work summary\n\nOrders export to CSV with the active filters\./);
  assert.match(out.body, /- \[ \] 1\. Build export \(0\/\d+\)/);
  assert.match(out.body, /## Technical decisions\n\nStream rows/);
  assert.match(out.body, /- Harness: SHOP-ORDERS-001 → active/);
  assert.match(out.body, /`harness\/runs\/2026-12-01-verify-shop-orders-001\.md`: passed, level e2e, 2026-12-01/);
  assert.match(out.body, /Phase 1 \(Build export\): bin\/rspec spec\/requests\/orders\/export_spec\.rb/);
  assert.match(out.body, /## Linked Issues\n\n- Feature: SHOP-ORDERS-001/);
  assert.deepEqual(out.empty, ["subagent-delegation", "deviations-from-plan", "ship-mode"]);
  assert.equal(validatePrBody(out.body, { sections }).ok, true);
  const filled = validatePrBody(out.body, { sections, filled: true });
  assert.equal(filled.ok, false);
  assert.deepEqual(filled.emptySections, ["subagent-delegation", "deviations-from-plan", "ship-mode"]);
});

test("custom sections: plan items, single items, verification and decisions, no traceability", async () => {
  const { cfg, plan } = await setup(ECO);
  const sections = prSections(cfg.raw.prBody);
  assert.equal(sections.traceability.length, 0);
  const out = buildPrBody({ planDir: plan.dir, cfg, sections });
  assert.match(out.body, /## Plan\n\n- \*\*Task and sources\*\*: answer for task and sources/);
  assert.match(out.body, /- \*\*Data changes\*\*: none: no schema change/);
  assert.match(out.body, /## Namespace\n\norders module; invoices out of scope/);
  assert.match(out.body, /## Onboarding\n\nanswer for docs impact and open questions/);
  assert.deepEqual(out.empty, []);
  assert.equal(validatePrBody(out.body, { sections, filled: true }).ok, true);
  const alias = out.body.replace("## Decisions / for the reviewer", "## Decisions");
  assert.equal(validatePrBody(alias, { sections, filled: true }).ok, true);
  assert.deepEqual(validatePrBody(out.body.replace("## Namespace", "## Area"), { sections }).missingRequired, ["namespace"]);
});

test("a section's body stops at the next heading of its level; TODO counts as empty", () => {
  const sections = prSections({ sections: ["A", "B"] });
  const body = "## A\n\n### detail\n\ntext\n\n## B\n\nTODO\n";
  assert.equal(sectionBody(body, sections.required[0]), "### detail\n\ntext");
  assert.deepEqual(validatePrBody(body, { sections, filled: true }).emptySections, ["b"]);
  assert.deepEqual(validatePrSections({ sections: [{ title: "X", from: "nope" }, {}] }).length, 2);
  assert.deepEqual(validatePrSections(ECO), []);
});

test("mk pr-body from-plan writes a file that check --filled reads with the configured sections", async () => {
  const { kb } = await setup(ECO);
  const cwd = process.cwd();
  process.chdir(kb);
  try {
    const out = path.join(kb, "pr.md");
    assert.equal(await quiet(() => run(["pr-body", "from-plan", "--out", out])), 0);
    assert.match(fs.readFileSync(out, "utf8"), /^## Plan\n/);
    assert.equal(await quiet(() => run(["pr-body", "check", "--filled", "--file", out])), 0);
    fs.writeFileSync(out, fs.readFileSync(out, "utf8").replace(/## Onboarding\n\n[^\n]+\n/, "## Onboarding\n\n"));
    assert.equal(await quiet(() => run(["pr-body", "check", "--filled", "--file", out])), 1);
    assert.equal(await quiet(() => run(["pr-body", "from-plan", "no-such-plan"])), 5);
  } finally {
    process.chdir(cwd);
  }
});
