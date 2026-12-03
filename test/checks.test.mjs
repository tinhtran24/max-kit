import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { handleHook } from "../src/cli/hook.mjs";
import { run } from "../src/cli/index.mjs";
import { globToRegExp, matchGlob } from "../src/core/glob.mjs";
import { validateChecks } from "../src/core/checks.mjs";
import { readEvents } from "../src/improve/events.mjs";
import { renderHooks } from "../src/adapters/codex/adapter.mjs";
import { editConfig, fixture, makeKb, quiet } from "./helpers.mjs";

const CHECKER = `const fs = require("node:fs");
const text = fs.readFileSync(process.argv[2], "utf8");
if (/TODO/.test(text)) { console.error("TODO found in " + process.argv[3]); process.exit(1); }`;

async function kbWithChecks(onEdit) {
  const kb = await makeKb();
  fs.mkdirSync(path.join(kb, "app", "src"), { recursive: true });
  fs.writeFileSync(path.join(kb, "app", "no-todo.cjs"), CHECKER);
  editConfig(kb, (c) => (c.checks = { onEdit: onEdit ?? [{ id: "no-todo", cwd: "app", glob: "src/**/*.js", run: ["node", "no-todo.cjs", "{file}", "{rel}"] }] }));
  return kb;
}

const write = (kb, rel, text) => {
  const f = path.join(kb, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, text);
  return f;
};
const claudeEdit = (cwd, file, tool = "Edit") => handleHook("post-tool", "claude", fixture("claude", "post-tool-edit", { cwd, file, tool }));
const parse = (out) => (out.stdout ? JSON.parse(out.stdout) : null);

test("globs match paths the usual way", () => {
  assert.ok(matchGlob("src/**/*.js", "src/a.js"));
  assert.ok(matchGlob("src/**/*.js", "src/x/y/a.js"));
  assert.ok(!matchGlob("src/**/*.js", "lib/a.js"));
  assert.ok(!matchGlob("src/*.js", "src/x/a.js"));
  assert.ok(matchGlob("**/*.{js,jsx}", "a/b.jsx"));
  assert.ok(matchGlob("**/*", "README.md"));
  assert.ok(matchGlob("*.md", "a.md") && !matchGlob("*.md", "a.mdx"));
  assert.ok(globToRegExp("a.b?").test("a.bc") && !globToRegExp("a.b?").test("axbc"));
  assert.ok(matchGlob("src/*.js", "src\\a.js"));
});

test("a failing edit check blocks with its output, so the agent fixes it", async () => {
  const kb = await kbWithChecks();
  const file = write(kb, "app/src/a.js", "// TODO later\n");
  const out = parse(await claudeEdit(kb, file));
  assert.equal(out.decision, "block");
  assert.match(out.reason, /no-todo on src\/a\.js failed/);
  assert.match(out.reason, /TODO found in src\/a\.js/);
  assert.match(out.reason, /never disable/);
  const guards = readEvents(kb).filter((e) => e.kind === "guard");
  assert.deepEqual(guards.map((g) => [g.guard, g.decision]), [["checks", "block"]]);
});

test("a passing check, a file no glob matches and a file outside cwd stay silent", async () => {
  const kb = await kbWithChecks();
  const ok = write(kb, "app/src/ok.js", "export const a = 1;\n");
  assert.equal((await claudeEdit(kb, ok, "Write")).stdout, "");
  const other = write(kb, "app/lib/b.js", "// TODO\n");
  assert.equal((await claudeEdit(kb, other)).stdout, "");
  const outside = write(kb, "docs/c.js", "// TODO\n");
  assert.equal((await claudeEdit(kb, outside)).stdout, "");
});

test("exclude globs, string commands and disabling the guard", async () => {
  const kb = await kbWithChecks([{ id: "shell", cwd: "app", glob: "src/**", exclude: "src/gen/**", run: "node no-todo.cjs {file} {rel}" }]);
  const gen = write(kb, "app/src/gen/x.js", "TODO\n");
  assert.equal((await claudeEdit(kb, gen)).stdout, "");
  const src = write(kb, "app/src/my file.js", "TODO\n");
  assert.equal(parse(await claudeEdit(kb, src)).decision, "block");
  editConfig(kb, (c) => (c.guards = { disabled: ["checks"] }));
  assert.equal((await claudeEdit(kb, src)).stdout, "");
});

test("a check that cannot run or times out warns instead of blocking", async () => {
  const kb = await kbWithChecks([
    { id: "missing", cwd: "app", glob: "**/*.js", run: ["mk-no-such-binary-xyz", "{file}"] },
    { id: "slow", cwd: "app", glob: "**/*.js", run: ["node", "-e", "setTimeout(() => {}, 5000)"], timeoutSec: 1 }
  ]);
  const file = write(kb, "app/src/a.js", "x\n");
  const out = parse(await claudeEdit(kb, file));
  assert.equal(out.hookSpecificOutput.hookEventName, "PostToolUse");
  assert.match(out.hookSpecificOutput.additionalContext, /missing on src\/a\.js could not run/);
  assert.match(out.hookSpecificOutput.additionalContext, /slow on src\/a\.js timed out/);
});

test("codex apply_patch runs checks on every added or updated file", async () => {
  const kb = await kbWithChecks();
  write(kb, "app/src/a.js", "ok\n");
  write(kb, "app/src/b.js", "TODO\n");
  const patch = "*** Begin Patch\n*** Update File: app/src/a.js\n@@\n-x\n+ok\n*** Add File: app/src/b.js\n+TODO\n*** Delete File: app/src/gone.js\n*** End Patch";
  const out = parse(await handleHook("post-tool", "codex", fixture("codex", "post-tool-patch", { cwd: kb, patch })));
  assert.equal(out.decision, "block");
  assert.match(out.reason, /src\/b\.js failed/);
  assert.doesNotMatch(out.reason, /src\/a\.js failed/);
  const post = renderHooks().hooks.PostToolUse[0];
  assert.equal(post.matcher, "^(apply_patch|Edit|Write)$");
  assert.equal(post.hooks[0].command, "npx --no-install max-kit hook post-tool --runtime codex");
});

test("the plugin registers the post-tool hook for edits", () => {
  const hooks = JSON.parse(fs.readFileSync(new URL("../hooks/hooks.json", import.meta.url), "utf8")).hooks;
  assert.match(hooks.PostToolUse[0].matcher, /Edit/);
  assert.match(hooks.PostToolUse[0].hooks[0].command, /hook post-tool --runtime claude/);
});

test("config problems are reported", () => {
  assert.deepEqual(validateChecks({ onEdit: [{ id: "a", run: ["x"] }] }), []);
  assert.equal(validateChecks({ onEdit: [{ id: "a" }, { id: "a", run: "x", cwd: "/abs" }, 3] }).length, 4);
});

test("mk checks run and list", async () => {
  const kb = await kbWithChecks();
  const bad = write(kb, "app/src/a.js", "TODO\n");
  const good = write(kb, "app/src/b.js", "fine\n");
  const cwd = process.cwd();
  process.chdir(kb);
  try {
    assert.equal(await quiet(() => run(["checks", "run", good])), 0);
    assert.equal(await quiet(() => run(["checks", "run", good, bad])), 1);
    assert.equal(await quiet(() => run(["checks", "list"])), 0);
    assert.equal(await quiet(() => run(["checks", "nope"])), 2);
  } finally {
    process.chdir(cwd);
  }
});
