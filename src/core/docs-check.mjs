import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { matchGlob } from "./glob.mjs";
import { result } from "./util.mjs";
import { stripFences } from "./skills-lint.mjs";
import { checkAdrs } from "./adr.mjs";

const TEXT = /\.(md|mdx|txt|rb|js|jsx|mjs|cjs|ts|tsx|py|go|php|java|kt|rs|ya?ml|json|toml|sh|html|css)$/i;
const SKIP_DIRS = new Set(["node_modules", ".git", ".max-kit", "vendor", "dist", "build", "coverage", "tmp"]);

const list = (v) => [].concat(v ?? []).filter((x) => x !== undefined && x !== null && x !== "");

export function normaliseDocs(raw) {
  if (!raw) return [];
  return [].concat(raw).map((d, i) => ({
    id: d.id || d.root || `docs-${i + 1}`,
    root: d.root || ".",
    include: list(d.include).length ? list(d.include) : ["**/*.md"],
    exclude: list(d.exclude),
    budgets: d.budgets || {},
    adr: d.adr ? { dir: d.adr.dir || "docs/adr", pattern: d.adr.pattern || "ADR-(\\d{4})", index: d.adr.index ?? "README.md" } : null,
    links: d.links ? { file: d.links.file, prefix: d.links.prefix || "WIKI", forbidPaths: list(d.links.forbidPaths), scan: list(d.links.scan).length ? list(d.links.scan) : ["**/*"] } : null,
    relativeLinks: d.relativeLinks !== false,
    routing: list(d.routing),
    layers: d.layers === true
  }));
}

export function validateDocs(raw) {
  const problems = [];
  for (const [i, d] of [].concat(raw ?? []).entries()) {
    const where = Array.isArray(raw) ? `docs[${i}]` : "docs";
    if (!d || typeof d !== "object") {
      problems.push(`${where} must be an object`);
      continue;
    }
    if (d.root && path.isAbsolute(d.root)) problems.push(`${where}.root must be relative to the knowledgebase root`);
    for (const [g, n] of Object.entries(d.budgets || {})) if (!Number.isInteger(n) || n <= 0) problems.push(`${where}.budgets["${g}"] must be a positive whole number of lines`);
    if (d.links && !d.links.file) problems.push(`${where}.links.file is required`);
    if (d.links?.prefix && !/^[A-Za-z][A-Za-z0-9_-]*$/.test(d.links.prefix)) problems.push(`${where}.links.prefix must be a word such as WIKI or KB`);
    if (d.adr?.pattern) {
      try {
        if (new RegExp(`${d.adr.pattern}|`).exec("").length < 2) problems.push(`${where}.adr.pattern needs one capture group for the number`);
      } catch (e) {
        problems.push(`${where}.adr.pattern: ${e.message}`);
      }
    }
  }
  return problems;
}

function listFiles(dir) {
  try {
    const out = execFileSync("git", ["-C", dir, "ls-files", "--cached", "--others", "--exclude-standard", "-z"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    const top = execFileSync("git", ["-C", dir, "rev-parse", "--show-prefix"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    return out
      .split("\0")
      .filter(Boolean)
      .map((f) => (top && f.startsWith(top) ? f.slice(top.length) : f))
      .filter((f) => fs.existsSync(path.join(dir, f)));
  } catch {
    const out = [];
    const walk = (d, prefix) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        if (SKIP_DIRS.has(e.name)) continue;
        const r = prefix ? `${prefix}/${e.name}` : e.name;
        if (e.isDirectory()) walk(path.join(d, e.name), r);
        else out.push(r);
      }
    };
    walk(dir, "");
    return out;
  }
}

const lineCount = (text) => text.replace(/\n$/, "").split("\n").length;
const plain = (text) => stripFences(text).replace(/`[^`\n]*`/g, "");

function budgetFor(budgets, rel) {
  if (Object.hasOwn(budgets, rel)) return budgets[rel];
  for (const [g, n] of Object.entries(budgets)) if (matchGlob(g, rel)) return n;
  return null;
}

function linkIds(text, prefix) {
  const re = new RegExp(`^\\|\\s*\`${prefix}:([A-Za-z0-9_.-]+)\``, "gm");
  return new Set([...text.matchAll(re)].map((m) => m[1]));
}

const PATHLIKE = /^(?:\.{0,2}\/)?[\w@.-]+(?:\/[\w@.-]*)+$|^[\w@.-]+\.(?:md|mjs|js|json|ya?ml|rb|ts|sh)$/;

export function checkDocs(cfg, spec) {
  const r = result(`docs check${spec.id && spec.id !== "." ? ` (${spec.id})` : ""}`);
  const base = path.resolve(cfg.root, spec.root);
  if (!fs.existsSync(base)) {
    r.errors.push(`${spec.root}: folder not found`);
    return r;
  }
  const files = listFiles(base);
  const read = (f) => fs.readFileSync(path.join(base, f), "utf8");
  const docs = files.filter((f) => matchGlob(spec.include, f) && !(spec.exclude.length && matchGlob(spec.exclude, f)));
  const cache = new Map();
  const text = (f) => {
    if (!cache.has(f)) cache.set(f, read(f));
    return cache.get(f);
  };

  for (const f of docs) {
    const max = budgetFor(spec.budgets, f);
    if (max) {
      const n = lineCount(text(f));
      if (n > max) r.errors.push(`${f}: ${n} lines, budget ${max}; move detail to an on-demand doc or skill`);
    }
  }
  for (const key of Object.keys(spec.budgets)) {
    if (!/[*?{]/.test(key) && !fs.existsSync(path.join(base, key))) r.warnings.push(`budget for ${key}: file not found`);
  }

  if (spec.adr) {
    const dir = path.join(base, spec.adr.dir);
    if (!fs.existsSync(dir)) r.errors.push(`${spec.adr.dir}: ADR folder not found`);
    else {
      const ids = new Set(
        fs
          .readdirSync(dir)
          .map((n) => n.match(/^(\d+)-/)?.[1])
          .filter(Boolean)
      );
      const re = new RegExp(spec.adr.pattern, "g");
      for (const f of docs) {
        for (const m of plain(text(f)).matchAll(re)) if (!ids.has(m[1])) r.errors.push(`${f}: ${m[0]} does not exist in ${spec.adr.dir}`);
      }
      const adr = checkAdrs(dir, { index: spec.adr.index });
      r.errors.push(...adr.errors.map((e) => `${spec.adr.dir}/${e}`));
      r.warnings.push(...adr.warnings.map((w) => `${spec.adr.dir}: ${w}`));
      r.notes.push(`${ids.size} ADR(s) in ${spec.adr.dir}`);
    }
  }

  if (spec.links) {
    const file = spec.links.file;
    if (!fs.existsSync(path.join(base, file))) r.errors.push(`${file}: link table not found`);
    else {
      const ids = linkIds(text(file), spec.links.prefix);
      const re = new RegExp(`\\b${spec.links.prefix}:([A-Za-z0-9_.-]*[A-Za-z0-9_-])`, "g");
      for (const f of docs) {
        if (f === file) continue;
        for (const m of text(f).matchAll(re)) if (!ids.has(m[1])) r.errors.push(`${f}: ${m[0]} is not in ${file}`);
      }
      const forbid = spec.links.forbidPaths.map((p) => new RegExp(p));
      if (forbid.length) {
        for (const f of files.filter((x) => x !== file && TEXT.test(x) && matchGlob(spec.links.scan, x))) {
          const lines = text(f).split("\n");
          lines.forEach((line, i) => {
            if (forbid.some((re2) => re2.test(line))) r.errors.push(`${f}:${i + 1}: path into the knowledgebase; use a ${spec.links.prefix}:<id> from ${file}`);
          });
        }
      }
      r.notes.push(`${ids.size} ${spec.links.prefix} id(s) in ${file}`);
    }
  }

  if (spec.relativeLinks) {
    for (const f of docs.filter((x) => /\.mdx?$/i.test(x))) {
      for (const m of plain(text(f)).matchAll(/\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
        const target = m[1].replace(/^<|>$/g, "");
        if (/^([a-z][a-z0-9+.-]*:|#|\/)/i.test(target)) continue;
        let clean = target.split("#")[0].split("?")[0];
        try {
          clean = decodeURI(clean);
        } catch {
          /* keep the raw target */
        }
        if (clean && !fs.existsSync(path.join(base, path.dirname(f), clean))) r.errors.push(`${f}: broken link ${target}`);
      }
    }
  }

  for (const route of spec.routing) {
    if (!fs.existsSync(path.join(base, route))) {
      r.errors.push(`${route}: routing file not found`);
      continue;
    }
    for (const line of stripFences(text(route)).split("\n").filter((l) => /^\s*\|/.test(l))) {
      for (const [, token] of line.matchAll(/`([^`\n]+)`/g)) {
        if (!PATHLIKE.test(token) || /[<>*{}$]|\.\.\./.test(token)) continue;
        const candidates = [path.join(base, token), path.join(base, path.dirname(route), token)];
        if (!candidates.some((c) => fs.existsSync(c))) r.errors.push(`${route}: routing table points at ${token}, which does not exist`);
      }
    }
  }
  return r;
}

export function checkAllDocs(cfg) {
  return cfg.docs.map((spec) => checkDocs(cfg, spec));
}
