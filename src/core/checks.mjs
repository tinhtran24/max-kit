import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { matchGlob } from "./glob.mjs";
import { redact } from "./redact.mjs";

export function normaliseChecks(raw = {}) {
  const onEdit = (raw.onEdit || []).map((c, i) => ({
    id: c.id || `check-${i + 1}`,
    glob: [].concat(c.glob || "**/*"),
    exclude: [].concat(c.exclude || []),
    run: c.run,
    cwd: c.cwd || ".",
    timeoutSec: Number(c.timeoutSec) > 0 ? Number(c.timeoutSec) : 60
  }));
  return {
    onEdit,
    budgetSec: Number(raw.budgetSec) > 0 ? Number(raw.budgetSec) : 240,
    maxOutputChars: Number(raw.maxOutputChars) > 0 ? Number(raw.maxOutputChars) : 4000
  };
}

export function validateChecks(raw = {}) {
  const problems = [];
  const seen = new Set();
  for (const [i, c] of (raw.onEdit || []).entries()) {
    const where = `checks.onEdit[${i}]`;
    if (!c || typeof c !== "object") {
      problems.push(`${where} must be an object`);
      continue;
    }
    const okRun = (typeof c.run === "string" && c.run.trim()) || (Array.isArray(c.run) && c.run.length && c.run.every((a) => typeof a === "string"));
    if (!okRun) problems.push(`${where}.run must be a command string or a non-empty array of strings`);
    if (c.id && seen.has(c.id)) problems.push(`${where}.id "${c.id}" is used twice`);
    if (c.id) seen.add(c.id);
    if (c.cwd && path.isAbsolute(c.cwd)) problems.push(`${where}.cwd must be relative to the knowledgebase root`);
  }
  return problems;
}

const real = (p) => {
  try {
    return fs.realpathSync.native(p);
  } catch {
    return path.resolve(p);
  }
};

const inside = (dir, file) => {
  const rel = path.relative(dir, file);
  return rel && !rel.startsWith("..") && !path.isAbsolute(rel) ? rel.split(path.sep).join("/") : null;
};

export function checksFor(cfg, absFile) {
  const out = [];
  const file = real(absFile);
  for (const check of cfg.checks.onEdit) {
    const dir = real(path.resolve(cfg.root, check.cwd));
    const rel = inside(dir, file);
    if (!rel || !matchGlob(check.glob, rel) || (check.exclude.length && matchGlob(check.exclude, rel))) continue;
    out.push({ check, dir, rel });
  }
  return out;
}

const fill = (s, vars, quote) => s.replace(/\{(file|rel)\}/g, (_, k) => (quote ? JSON.stringify(vars[k]) : vars[k]));

export function runCheck({ check, dir, rel }, absFile, { timeoutMs } = {}) {
  const vars = { file: absFile, rel };
  const timeout = Math.min(check.timeoutSec * 1000, timeoutMs ?? Infinity);
  const shell = typeof check.run === "string";
  const started = Date.now();
  const r = shell
    ? spawnSync(fill(check.run, vars, true), { cwd: dir, shell: true, encoding: "utf8", timeout, env: { ...process.env, MK_FILE: absFile, MK_REL: rel } })
    : spawnSync(fill(check.run[0], vars), check.run.slice(1).map((a) => fill(a, vars)), { cwd: dir, encoding: "utf8", timeout, env: { ...process.env, MK_FILE: absFile, MK_REL: rel } });
  const output = redact(`${r.stdout || ""}${r.stderr || ""}`.trim());
  const command = shell ? fill(check.run, vars, true) : check.run.map((a) => fill(a, vars)).join(" ");
  const status = r.error?.code === "ETIMEDOUT" || r.signal === "SIGTERM" ? "timeout" : r.error ? "error" : r.status === 0 ? "pass" : "fail";
  return { id: check.id, rel, command: redact(command), status, output: r.error && !output ? r.error.message : output, ms: Date.now() - started };
}

export function runEditChecks(cfg, files) {
  const deadline = Date.now() + cfg.checks.budgetSec * 1000;
  const results = [];
  for (const file of [...new Set(files.map((f) => path.resolve(f)))]) {
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) continue;
    for (const m of checksFor(cfg, file)) {
      const left = deadline - Date.now();
      if (left <= 0) {
        results.push({ id: m.check.id, rel: m.rel, status: "skipped", output: "time budget used up", command: "", ms: 0 });
        continue;
      }
      results.push(runCheck(m, file, { timeoutMs: left }));
    }
  }
  return results;
}

const clip = (s, n) => (s.length > n ? `${s.slice(0, n)}\n... (${s.length - n} more characters; run the command to see all)` : s);

export function summarise(results, maxChars = 4000) {
  const failed = results.filter((r) => r.status === "fail");
  const trouble = results.filter((r) => ["timeout", "error", "skipped"].includes(r.status));
  const failText = failed.map((r) => `- ${r.id} on ${r.rel} failed: \`${r.command}\`\n${clip(r.output || "(no output)", Math.max(500, Math.floor(maxChars / failed.length)))}`).join("\n");
  const troubleText = trouble.map((r) => `- ${r.id} on ${r.rel} ${r.status === "timeout" ? "timed out" : r.status === "skipped" ? "was skipped" : "could not run"}: ${clip(r.output || "", 300)}`).join("\n");
  return { failed, trouble, failText, troubleText };
}
