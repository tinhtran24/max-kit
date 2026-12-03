import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import YAML from "yaml";
import { run } from "../src/cli/index.mjs";
import { bitbucketStep, gatesForRepo, githubWorkflow, loadGatesFile, runGates, sourceSpec } from "../src/core/gates.mjs";
import { editConfig, gitRepo, makeKb, quiet } from "./helpers.mjs";

const BIN = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "bin", "max-kit.mjs");
const VI = "Việt";

async function setup() {
  const kb = await makeKb();
  const api = gitRepo(path.join(kb, "api"), "develop");
  fs.mkdirSync(path.join(api, "docs", "adr"), { recursive: true });
  fs.writeFileSync(path.join(api, "docs", "adr", "0001-first.md"), "# ADR-0001: First\n\n- Status: Accepted\n- Date: 2026-01-01\n");
  fs.writeFileSync(path.join(api, "docs", "adr", "README.md"), "| ADR | Decision |\n| --- | --- |\n| [ADR-0001](0001-first.md) | First |\n");
  fs.writeFileSync(path.join(api, "NOTES.md"), "See ADR-0001.\n");
  const cfg = editConfig(kb, (c) => {
    c.repos = [{ id: "api", path: "api" }, { id: "web", path: "web" }];
    c.docs = [{ id: "api", root: "api", adr: { dir: "docs/adr" } }, { id: "kb", root: "." }];
    c.language = { id: "api", root: "api", forbid: ["vietnamese"] };
  });
  return { kb, api, cfg };
}

const capture = async (fn) => {
  const lines = [];
  const saved = console.log;
  console.log = (...a) => lines.push(a.join(" "));
  try {
    const code = await fn();
    return { code, out: lines.join("\n") };
  } finally {
    console.log = saved;
  }
};

test("the source spec comes from the package repository", () => {
  assert.equal(sourceSpec({ repository: { url: "git+https://github.com/acme/max-kit.git" } }, "abc123"), "github:acme/max-kit#abc123");
  assert.equal(sourceSpec({ version: "1.2.0" }), "max-kit@1.2.0");
});

test("a repo's gates are its own docs and language entries, rooted at the repo", async () => {
  const { cfg } = await setup();
  const g = gatesForRepo(cfg, "api");
  assert.deepEqual(g.docs, [{ id: "api", root: ".", adr: { dir: "docs/adr" } }]);
  assert.deepEqual(g.language, [{ id: "api", root: ".", forbid: ["vietnamese"] }]);
  assert.throws(() => gatesForRepo(cfg, "web"), /no docs or language entry/);
  assert.throws(() => gatesForRepo(cfg, "nope"), /unknown repo/);
});

test("emitted CI files are valid YAML that run the gates", () => {
  const gh = YAML.parse(githubWorkflow({ source: "github:a/b#c", config: ".max-kit/gates.json" }));
  const steps = gh.jobs.gates.steps;
  assert.equal(steps[0].with["fetch-depth"], 0);
  assert.equal(steps.at(-1).run, 'npx --yes github:a/b#c gates run --config .max-kit/gates.json --base "${{ github.event.pull_request.base.sha }}"');
  const kb = YAML.parse(githubWorkflow({ kb: true })).jobs.gates.steps;
  assert.ok(kb.some((s) => s.run === "npm ci"));
  const bb = YAML.parse(`pipelines:\n  pull-requests:\n    "**":\n${bitbucketStep({ source: "github:a/b#c", config: ".max-kit/gates.json", target: "develop" })}`);
  const step = bb.pipelines["pull-requests"]["**"][0].step;
  assert.equal(step.clone.depth, "full");
  assert.match(step.script.at(-1), /gates run --config \.max-kit\/gates\.json --base "origin\/\$TARGET"$/);
  assert.match(step.script[0], /BITBUCKET_PR_DESTINATION_BRANCH:-develop/);
});

test("ci emit --write writes the repo's gates file and workflow; the gates then run from the repo alone", async () => {
  const { kb, api } = await setup();
  const cwd = process.cwd();
  process.chdir(kb);
  try {
    const { code, out } = await capture(() => run(["ci", "emit", "api", "--provider", "github", "--ref", "abc123", "--write"]));
    assert.equal(code, 0);
    assert.match(out, /wrote api\/\.max-kit\/gates\.json/);
    assert.ok(fs.existsSync(path.join(api, ".github", "workflows", "max-kit-gates.yml")));
    fs.writeFileSync(path.join(api, ".github", "workflows", "max-kit-gates.yml"), "custom\n");
    const again = await capture(() => run(["ci", "emit", "api", "--provider", "github", "--write"]));
    assert.match(again.out, /kept .*max-kit-gates\.yml/);
    const bb = await capture(() => run(["ci", "emit", "api", "--provider", "bitbucket", "--write"]));
    assert.match(bb.out, /name: max-kit gates/);
    assert.ok(!fs.existsSync(path.join(api, "bitbucket-pipelines.yml")));
    assert.equal(await quiet(() => run(["ci", "emit", "api"])), 2);
  } finally {
    process.chdir(cwd);
  }
  execFileSync("git", ["-C", api, "add", "."]);
  execFileSync("git", ["-C", api, "commit", "-q", "-m", "chore: gates"]);
  const base = execFileSync("git", ["-C", api, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  const gates = (args) => spawnSync(process.execPath, [BIN, "gates", "run", "--config", ".max-kit/gates.json", ...args], { cwd: api, encoding: "utf8", env: { ...process.env, MAX_KIT_ROOT: "" } });
  const ok = gates(["--base", base]);
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.match(ok.stdout, /docs check \(api\): passed/);
  fs.writeFileSync(path.join(api, "x.txt"), "x\n");
  execFileSync("git", ["-C", api, "add", "."]);
  execFileSync("git", ["-C", api, "commit", "-q", "-m", `fix: ${VI}`]);
  const bad = gates(["--base", base]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /commit [0-9a-f]{8}:1/);
  const noBase = gates(["--base", "origin/nowhere"]);
  assert.equal(noBase.status, 1);
  assert.match(noBase.stderr, /origin\/nowhere is not a commit here/);
});

test("gates run in a knowledgebase covers every entry, and docs.layers adds the layers check", async () => {
  const { kb, api } = await setup();
  let cfg = editConfig(kb, (c) => (c.docs[0].layers = true));
  const names = runGates(cfg).map((r) => r.name);
  assert.deepEqual(names, ["docs check (api)", "layers (api)", "docs check (kb)", "language (api)"]);
  assert.ok(runGates(cfg).find((r) => r.name === "layers (api)").errors.some((e) => /CLAUDE\.md: missing/.test(e)));
  fs.writeFileSync(path.join(api, "NOTES.md"), "See ADR-0009.\n");
  cfg = editConfig(kb, (c) => (c.docs[0].layers = false));
  assert.ok(runGates(cfg)[0].errors.includes("NOTES.md: ADR-0009 does not exist in docs/adr"));
  const file = path.join(api, ".max-kit", "gates.json");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ language: [{ forbid: ["klingon"] }] }));
  assert.throws(() => loadGatesFile(file), /unknown script "klingon"/);
});
