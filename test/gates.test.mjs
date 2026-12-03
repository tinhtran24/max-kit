import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";
import { run } from "../src/cli/index.mjs";
import { runVerify } from "../src/core/harness/verify.mjs";
import { addEvidence, ciFromRollup } from "../src/core/harness/evidence.mjs";
import { lintHarness } from "../src/core/harness/lint.mjs";
import { checkFreshness } from "../src/core/harness/freshness.mjs";
import { newRun } from "../src/core/harness/scaffold.mjs";
import { frontMatter } from "../src/core/harness/store.mjs";
import { editConfig, gitRepo, makeKb, quiet, tmpDir } from "./helpers.mjs";

const ID = "SHOP-CHECKOUT-001";

function writeFeature(kb, { tags = [], level = "contract" } = {}) {
  const file = path.join(kb, "knowledge", "harness", "features", `${ID}.yml`);
  fs.writeFileSync(
    file,
    `id: ${ID}
title: "Checkout"
area: checkout
priority: high
state: active
verification_level: ${level}
repo: api
tags: [${tags.join(", ")}]
trigger:
  type: user_request
  summary: "Customers pay for their cart."
behavior: >
  A customer pays for the cart.
verification:
  mode: automated
  commands:
    - run: node -e "0"
  expected_result: "exit 0"
evidence: []
unknowns: []
updated_at: 2026-01-01
`
  );
  return file;
}

async function setup(harness = {}, feature = {}) {
  const kb = await makeKb();
  const cfg = editConfig(kb, (c) => {
    c.repos = [{ id: "api", path: "api" }];
    c.harness = { ...c.harness, ...harness };
  });
  gitRepo(path.join(kb, "api"), "develop");
  const file = writeFeature(kb, feature);
  return { kb, cfg, file };
}

const state = (file) => YAML.parse(fs.readFileSync(file, "utf8")).state;
const runMeta = (kb, ref) => frontMatter(fs.readFileSync(path.join(kb, "knowledge", ref), "utf8"));

function fakeGh(payload) {
  const dir = tmpDir("gh");
  const file = path.join(dir, "gh.mjs");
  fs.writeFileSync(file, `if (process.argv[2] !== "pr" || process.argv[3] !== "view") process.exit(2);\nprocess.stdout.write(${JSON.stringify(JSON.stringify(payload))});\n`);
  return file;
}

async function withGh(payload, fn) {
  const saved = process.env.MK_GH_BIN;
  process.env.MK_GH_BIN = payload ? fakeGh(payload) : path.join(tmpDir("nogh"), "missing.mjs");
  try {
    return await fn();
  } finally {
    if (saved === undefined) delete process.env.MK_GH_BIN;
    else process.env.MK_GH_BIN = saved;
  }
}

test("CI state from a check rollup", () => {
  assert.equal(ciFromRollup([]), "none");
  assert.equal(ciFromRollup([{ conclusion: "SUCCESS" }, { state: "SUCCESS" }, { conclusion: "SKIPPED" }]), "green");
  assert.equal(ciFromRollup([{ conclusion: "SUCCESS" }, { conclusion: "FAILURE" }]), "failing");
  assert.equal(ciFromRollup([{ conclusion: "SUCCESS" }, { status: "IN_PROGRESS" }]), "pending");
});

test("without gates a clean verify still marks passing, and runs record their level", async () => {
  const { cfg, file, kb } = await setup();
  const out = runVerify(cfg, ID);
  assert.equal(out.state, "passing");
  assert.equal(frontMatter(fs.readFileSync(out.runFile, "utf8")).level, "contract");
  assert.equal(state(file), "passing");
  assert.deepEqual(lintHarness(editConfig(kb, () => {})).errors, []);
});

test("a smoke-tagged feature waits for a run at a smoke level, then a manual run promotes it", async () => {
  const { cfg, file, kb } = await setup({ smoke: { tags: ["ui", "money"] } }, { tags: ["money"] });
  const out = runVerify(cfg, ID);
  assert.equal(out.passed, true);
  assert.equal(state(file), "active");
  assert.ok(out.notes.some((n) => /tags money need a passed run at level/.test(n)));

  const runFile = newRun(cfg, { ids: [ID], slug: "checkout-smoke", repo: "api", level: "e2e" });
  fs.writeFileSync(runFile, fs.readFileSync(runFile, "utf8").replace("result: skipped", "result: passed"));
  const added = addEvidence(cfg, ID, { run: path.basename(runFile) });
  assert.equal(added.state, "passing");
  assert.deepEqual(lintHarness(cfg).errors, []);
});

test("lint rejects a passing feature that skipped its smoke run", async () => {
  const { cfg, file } = await setup({ smoke: { tags: ["ui"] } }, { tags: ["ui"] });
  runVerify(cfg, ID);
  const doc = YAML.parseDocument(fs.readFileSync(file, "utf8"));
  doc.set("state", "passing");
  doc.set("last_verified_at", "2026-12-01");
  fs.writeFileSync(file, doc.toString());
  assert.ok(lintHarness(cfg).errors.some((e) => /passing but tags ui need a passed run/.test(e)));
});

test("an end-to-end verification satisfies the smoke rule by itself", async () => {
  const { cfg, file } = await setup({ smoke: { tags: ["ui"] } }, { tags: ["ui"], level: "e2e" });
  assert.equal(runVerify(cfg, ID).state, "passing");
  assert.equal(state(file), "passing");
});

test("pr-merged and ci-green: an open PR keeps the feature active, the merged green PR promotes it", async () => {
  const { cfg, file, kb } = await setup({ passingRequires: ["pr-merged", "ci-green"] });
  const v = runVerify(cfg, ID);
  assert.equal(state(file), "active");
  assert.ok(v.notes.some((n) => /merged pull request/.test(n)));

  const open = await withGh({ number: 12, state: "OPEN", mergedAt: null, statusCheckRollup: [{ status: "IN_PROGRESS" }] }, () => addEvidence(cfg, ID, { pr: "https://github.com/o/r/pull/12" }));
  assert.equal(open.state, "active");
  assert.equal(runMeta(kb, open.ref).result, "skipped");
  assert.equal(runMeta(kb, open.ref).ci, "pending");

  const merged = await withGh({ number: 12, state: "MERGED", mergedAt: "2026-12-03T00:00:00Z", mergeCommit: { oid: "abcdef1234567890" }, statusCheckRollup: [{ conclusion: "SUCCESS" }] }, () => addEvidence(cfg, ID, { pr: "https://github.com/o/r/pull/12" }));
  const meta = runMeta(kb, merged.ref);
  assert.deepEqual([meta.result, meta.merged, meta.ci, meta.commit, meta.checked_by], ["passed", true, "green", "abcdef123456", "gh"]);
  assert.equal(merged.state, "passing");
  assert.deepEqual(lintHarness(cfg).errors, []);
  assert.deepEqual(checkFreshness(cfg).warnings, []);
});

test("without gh the PR state must be stated; failing CI is recorded as a failed run", async () => {
  const { cfg, kb } = await setup({ passingRequires: ["pr-merged"] });
  await withGh(null, () => assert.throws(() => addEvidence(cfg, ID, { pr: "https://bitbucket.org/o/r/pull-requests/7" }), /could not read .* with gh/));
  const out = addEvidence(cfg, ID, { pr: "https://bitbucket.org/o/r/pull-requests/7", merged: true, ci: "failing" });
  const meta = runMeta(kb, out.ref);
  assert.deepEqual([meta.result, meta.checked_by], ["failed", "user"]);
  assert.ok(out.notes.some((n) => /stays active/.test(n)));
});

test("evidence add rejects bad input and does not duplicate a line", async () => {
  const { cfg, file, kb } = await setup();
  assert.throws(() => addEvidence(cfg, ID, {}), /exactly one/);
  assert.throws(() => addEvidence(cfg, ID, { url: "ftp://x" }), /http/);
  assert.throws(() => addEvidence(cfg, "SHOP-NOPE-001", { url: "https://x.y" }), /unknown feature/);
  assert.throws(() => addEvidence(cfg, ID, { run: "2026-01-01-none.md" }), /not found/);
  addEvidence(cfg, ID, { url: "https://ci.example/run/1" });
  const again = addEvidence(cfg, ID, { url: "https://ci.example/run/1" });
  assert.ok(again.notes.some((n) => /already/.test(n)));
  assert.equal(YAML.parse(fs.readFileSync(file, "utf8")).evidence.length, 1);
  const cwd = process.cwd();
  process.chdir(kb);
  try {
    assert.equal(await quiet(() => run(["evidence", "add", ID, "--url", "https://ci.example/run/2"])), 0);
    assert.equal(await quiet(() => run(["evidence"])), 0);
    await assert.rejects(quiet(() => run(["new", "run", ID, "smoke-x", "--level", "nonsense"])), /--level must be one of/);
  } finally {
    process.chdir(cwd);
  }
});
