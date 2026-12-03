import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync, execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { run } from "../src/cli/index.mjs";
import { checkLanguage, validateLanguage } from "../src/core/lang-check.mjs";
import { hookStatus, installHooks } from "../src/core/githooks.mjs";
import { editConfig, gitRepo, makeKb, quiet } from "./helpers.mjs";

const BIN = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "bin", "max-kit.mjs");
const VI = "Tiếng Việt";

async function setup(language = { id: "api", root: "api", forbid: ["vietnamese"], allow: ["docs/glossary-*.md"] }) {
  const kb = await makeKb();
  const api = gitRepo(path.join(kb, "api"), "develop");
  const cfg = editConfig(kb, (c) => (c.language = language));
  return { kb, api, cfg };
}

const put = (dir, rel, text) => {
  fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
  fs.writeFileSync(path.join(dir, rel), text);
};

test("files: forbidden script found in tracked files, allowed files and binaries skipped, NFD and upper case caught", async () => {
  const { api, cfg } = await setup();
  put(api, "src/a.js", "const ok = 1;\nconst label = 'Xin chào';\n");
  put(api, "docs/glossary-vi.md", `${VI}\n`);
  put(api, "img.png", Buffer.from([0x89, 0x50, 0x00, 0xe1]));
  put(api, "src/nfd.md", "Việt\n");
  put(api, "src/upper.md", "ĐÀ NẴNG\n");
  put(api, ".gitignore", "tmp/\n");
  put(api, "tmp/notes.md", `${VI}\n`);
  const r = checkLanguage(cfg, cfg.language[0]);
  assert.deepEqual(r.findings.map((f) => f.where).sort(), ["src/a.js:2", "src/nfd.md:1", "src/upper.md:1"]);
  assert.deepEqual(checkLanguage(cfg, cfg.language[0], { files: [path.join(api, "src/a.js"), path.join(api, "docs/glossary-vi.md")] }).findings.map((f) => f.where), ["src/a.js:2"]);
});

test("other scripts and custom patterns", async () => {
  const { api, cfg } = await setup([{ id: "api", root: "api", forbid: ["cjk", { pattern: "\\bTODO-NO\\b" }] }]);
  put(api, "a.md", "日本語\n");
  put(api, "b.md", "fine\nTODO-NO here\n");
  put(api, "c.md", "Việt is not forbidden here\n");
  assert.deepEqual(checkLanguage(cfg, cfg.language[0]).findings.map((f) => f.where).sort(), ["a.md:1", "b.md:2"]);
  assert.equal(validateLanguage([{ forbid: ["klingon", { pattern: "(" }] }, { forbid: [] }]).length, 3);
});

test("commit messages: a message file and a commit range", async () => {
  const { api, cfg } = await setup();
  const msg = path.join(api, ".git", "MSG");
  fs.writeFileSync(msg, `fix: ${VI}\n`);
  assert.equal(checkLanguage(cfg, cfg.language[0], { messageFile: msg }).findings.length, 1);
  put(api, "x.txt", "x\n");
  execFileSync("git", ["-C", api, "add", "."]);
  execFileSync("git", ["-C", api, "commit", "-q", "-m", `feat: ${VI}`]);
  put(api, "y.txt", "y\n");
  execFileSync("git", ["-C", api, "add", "."]);
  execFileSync("git", ["-C", api, "commit", "-q", "-m", "feat: english"]);
  const r = checkLanguage(cfg, cfg.language[0], { commits: "HEAD~2..HEAD" });
  assert.equal(r.scanned, 2);
  assert.equal(r.findings.length, 1);
  assert.match(r.findings[0].where, /^commit [0-9a-f]{8}:1$/);
});

test("mk lang check exit codes, and mk lang still prints the writing language", async () => {
  const { kb, api } = await setup();
  put(api, "ok.md", "english\n");
  const cwd = process.cwd();
  process.chdir(kb);
  try {
    assert.equal(await quiet(() => run(["lang", "check"])), 0);
    put(api, "bad.md", `${VI}\n`);
    assert.equal(await quiet(() => run(["lang", "check"])), 1);
    assert.equal(await quiet(() => run(["lang", "check", "--id", "api", path.join(api, "ok.md")])), 0);
    await assert.rejects(quiet(() => run(["lang", "check", "--id", "web"])), /no language entry "web"/);
    assert.equal(await quiet(() => run(["lang"])), 0);
  } finally {
    process.chdir(cwd);
  }
});

test("githooks install writes the hook, sets hooksPath once, and respects other setups", async () => {
  const { api } = await setup();
  const out = installHooks(api, "api");
  assert.ok(out.notes.some((n) => /wrote .githooks\/commit-msg/.test(n)));
  const s = hookStatus(api);
  assert.deepEqual([s.active, s.ours], [true, true]);
  assert.match(fs.readFileSync(s.hookFile, "utf8"), /lang check --id api --message-file/);
  assert.ok(!installHooks(api, "api").notes.some((n) => /wrote|set core/.test(n)), "second install changes nothing");
  execFileSync("git", ["-C", api, "config", "core.hooksPath", ".husky"]);
  assert.throws(() => installHooks(api, "api"), /already ".husky"/);
  execFileSync("git", ["-C", api, "config", "core.hooksPath", ".githooks"]);
  fs.writeFileSync(s.hookFile, "#!/bin/sh\necho mine\n");
  assert.throws(() => installHooks(api, "api"), /not max-kit's/);
  installHooks(api, "api", { force: true });
  assert.equal(hookStatus(api).ours, true);
});

test("the installed hook blocks a commit message in a forbidden script", { skip: process.platform === "win32" ? "POSIX shell hook" : false }, async () => {
  const { kb, api } = await setup();
  const shim = path.join(kb, "node_modules", ".bin", "max-kit");
  fs.mkdirSync(path.dirname(shim), { recursive: true });
  fs.writeFileSync(shim, `#!/bin/sh\nexec "${process.execPath}" "${BIN}" "$@"\n`, { mode: 0o755 });
  installHooks(api, "api");
  put(api, "a.txt", "a\n");
  execFileSync("git", ["-C", api, "add", "."]);
  const bad = spawnSync("git", ["-C", api, "commit", "-q", "-m", `fix: ${VI}`], { encoding: "utf8" });
  assert.notEqual(bad.status, 0);
  assert.match(bad.stderr, /Forbidden script found/);
  const good = spawnSync("git", ["-C", api, "commit", "-q", "-m", "fix: english message"], { encoding: "utf8" });
  assert.equal(good.status, 0, good.stderr);
});
