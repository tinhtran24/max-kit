import fs from "node:fs";
import path from "node:path";
import { result } from "./util.mjs";
import { checkDocs, normaliseDocs } from "./docs-check.mjs";

export const DEFAULT_BUDGETS = { root: 150, area: 200, skill: 150 };
const SKIP = new Set(["node_modules", ".git", "vendor", "dist", "build", "coverage", "tmp", ".claude", ".agents", "docs"]);

const lines = (text) => text.replace(/\n$/, "").split("\n").length;
const read = (f) => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");

export function findAreas(repo, depth = 2) {
  const out = [];
  const walk = (dir, rel, d) => {
    if (d > depth) return;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!e.isDirectory() || SKIP.has(e.name) || e.name.startsWith(".")) continue;
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (fs.existsSync(path.join(dir, e.name, "CLAUDE.md"))) out.push(r);
      walk(path.join(dir, e.name), r, d + 1);
    }
  };
  walk(repo, "", 1);
  return out.sort();
}

function pointsTo(text, target) {
  return new RegExp(`\\]\\(\\.?/?${target.replace(/[.]/g, "\\.")}\\)|\`${target.replace(/[.]/g, "\\.")}\``).test(text);
}

export function frontMatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---/);
  if (!m) return null;
  const meta = {};
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^([a-z_-]+):\s*(.*)$/i);
    if (kv) meta[kv[1]] = kv[2].replace(/^["']|["']$/g, "");
  }
  return meta;
}

export function lintLocalSkills(repo, { dir = ".claude/skills", mirror = ".agents/skills", budget = DEFAULT_BUDGETS.skill } = {}) {
  const r = result(`local skills (${dir})`);
  const root = path.join(repo, dir);
  if (!fs.existsSync(root)) {
    r.notes.push(`no ${dir}`);
    return r;
  }
  const names = fs
    .readdirSync(root, { withFileTypes: true })
    .filter((e) => e.isDirectory() || e.isSymbolicLink())
    .map((e) => e.name)
    .sort();
  for (const name of names) {
    const file = path.join(root, name, "SKILL.md");
    const at = `${dir}/${name}/SKILL.md`;
    if (!fs.existsSync(file)) {
      r.errors.push(`${dir}/${name}: no SKILL.md`);
      continue;
    }
    const text = read(file);
    const meta = frontMatter(text);
    if (!meta) r.errors.push(`${at}: front matter with name and description is missing`);
    else {
      if (meta.name !== name) r.errors.push(`${at}: name "${meta.name || ""}" must match the folder "${name}"`);
      if (!meta.description) r.errors.push(`${at}: description is missing`);
      else if (!/\buse (it )?(when|after|before|for)\b/i.test(meta.description)) r.warnings.push(`${at}: description should say when to use it ("Use when ...")`);
    }
    if (budget && lines(text) > budget) r.errors.push(`${at}: ${lines(text)} lines, budget ${budget}; move detail to references/ or docs/`);
  }
  const index = path.join(root, "README.md");
  if (fs.existsSync(index)) {
    const listed = new Set([...read(index).matchAll(/^\|\s*`([a-z0-9][a-z0-9-]*)`\s*\|/gm)].map((m) => m[1]));
    for (const n of names) if (!listed.has(n)) r.errors.push(`${dir}/README.md: ${n} is not in the index`);
    for (const n of listed) if (!names.includes(n)) r.errors.push(`${dir}/README.md: lists ${n}, which has no folder`);
  } else if (names.length) r.warnings.push(`${dir}/README.md: no index of the skills`);
  if (mirror && names.length) {
    const m = path.join(repo, mirror);
    if (!fs.existsSync(m)) r.warnings.push(`${mirror}: missing; Codex and other agents read skills there (a symlink to ${path.relative(path.dirname(m), root).split(path.sep).join("/")} is enough)`);
    else {
      const there = new Set(fs.readdirSync(m));
      const missing = names.filter((n) => !there.has(n));
      if (missing.length) r.errors.push(`${mirror}: missing ${missing.join(", ")}; it must hold the same skills as ${dir}`);
    }
  }
  r.notes.push(`${names.length} skill(s)`);
  return r;
}

export function checkLayers(repo, { budgets = {}, skills = {} } = {}) {
  const b = { ...DEFAULT_BUDGETS, ...budgets };
  const r = result(`layers (${path.basename(repo)})`);
  const rootFile = path.join(repo, "CLAUDE.md");
  if (!fs.existsSync(rootFile)) {
    r.errors.push("CLAUDE.md: missing; the root file holds one-line rules and the routing table");
    return r;
  }
  const rootText = read(rootFile);
  if (lines(rootText) > b.root) r.errors.push(`CLAUDE.md: ${lines(rootText)} lines, budget ${b.root}`);
  const agents = path.join(repo, "AGENTS.md");
  if (!fs.existsSync(agents)) r.errors.push("AGENTS.md: missing; Codex and other agents read AGENTS.md, so point it at CLAUDE.md");
  else if (!pointsTo(read(agents), "CLAUDE.md") && lines(read(agents)) < 20) r.errors.push("AGENTS.md: does not point at CLAUDE.md");
  const areas = findAreas(repo);
  for (const area of areas) {
    const text = read(path.join(repo, area, "CLAUDE.md"));
    if (lines(text) > b.area) r.errors.push(`${area}/CLAUDE.md: ${lines(text)} lines, budget ${b.area}`);
    const a = path.join(repo, area, "AGENTS.md");
    if (!fs.existsSync(a)) r.errors.push(`${area}/AGENTS.md: missing; add a pointer to ${area}/CLAUDE.md so Codex loads the area rules`);
    else if (!pointsTo(read(a), "CLAUDE.md")) r.errors.push(`${area}/AGENTS.md: does not point at CLAUDE.md`);
    if (!pointsTo(rootText, `${area}/CLAUDE.md`)) r.warnings.push(`CLAUDE.md: the routing table does not mention ${area}/CLAUDE.md`);
  }
  for (const f of ["CLAUDE.md", ...areas.map((a) => `${a}/CLAUDE.md`)]) {
    const text = read(path.join(repo, f));
    const imports = text.split("\n").filter((l) => /^\s*@[\w./-]+\s*$/.test(l));
    if (imports.length) r.warnings.push(`${f}: ${imports.map((l) => l.trim()).join(", ")} loads eagerly every session; link the file from the routing table instead`);
  }
  if (!/^\|[^\n]*\|\s*\n\|\s*-{3,}/m.test(rootText)) r.warnings.push("CLAUDE.md: no routing table (| Before you ... | Read |)");
  const [spec] = normaliseDocs({ id: "layers", root: ".", include: ["CLAUDE.md"], routing: "CLAUDE.md", relativeLinks: true });
  const routing = checkDocs({ root: repo }, spec);
  r.errors.push(...routing.errors);
  const s = lintLocalSkills(repo, { budget: b.skill, ...skills });
  r.errors.push(...s.errors);
  r.warnings.push(...s.warnings);
  r.notes.push(`${areas.length} area(s): ${areas.join(", ") || "none"}`, ...s.notes);
  return r;
}

const ROOT_TEMPLATE = (name, areas) => `# ${name}

One paragraph: what this repository is, who uses it, and where the business knowledge lives.

This file loads every session. ${areas.length ? `${areas.map((a) => `\`${a}/CLAUDE.md\``).join(" and ")} load${areas.length === 1 ? "s" : ""} when you work there; read the matching one before changing anything in that folder. ` : ""}Topic docs in \`docs/\` and skills in \`.claude/skills/\` (index in \`.claude/skills/README.md\`) are read on demand: use the routing table.

## Rules

- Plan before editing; no evidence means not done.
- One line per rule. Detail goes in a topic doc, linked from the table below.

## Before you ... read ...

| Before you ... | Read |
| --- | --- |
${areas.map((a) => `| change anything in \`${a}/\` | \`${a}/CLAUDE.md\` |`).join("\n")}${areas.length ? "\n" : ""}| add or change a skill | \`.claude/skills/README.md\` |

## Gates

- List the commands that must pass before a change is done.
`;

const AREA_TEMPLATE = (area) => `# ${area}

Rules for work inside \`${area}/\`. The repository rules are in [../CLAUDE.md](${area.split("/").map(() => "..").join("/")}/CLAUDE.md).

## Rules

- One line per rule; link topic docs for detail.

## Verify

- The commands that prove a change in this area works.
`;

const POINTER = (where) => `# Agents

The rules for every agent are in [CLAUDE.md](CLAUDE.md)${where ? `, and the repository rules in [../CLAUDE.md](${where})` : ""}. Read them before changing anything here. Task recipes: [.claude/skills/README.md](${where ? `${where.replace(/CLAUDE\.md$/, "")}` : ""}.claude/skills/README.md).
`;

const SKILLS_INDEX = `# Skills

Task recipes for this repository. There is one copy of each, in \`.claude/skills/<name>/SKILL.md\`; \`.agents/skills\` points at the same files for Codex and other agents.

| Skill | Use when |
| --- | --- |

## Writing a skill

- Front matter: \`name\` (same as the folder) and \`description\` (what it does, then "Use when ...").
- The body is a short workflow with real paths from this repository; link to docs instead of copying them.
- Add a row to the table above in the same change.
`;

export function planLayers(repo, { areas = [], name } = {}) {
  const files = [
    { path: "CLAUDE.md", content: ROOT_TEMPLATE(name || path.basename(repo), areas) },
    { path: "AGENTS.md", content: POINTER("") },
    ...areas.flatMap((a) => [
      { path: `${a}/CLAUDE.md`, content: AREA_TEMPLATE(a) },
      { path: `${a}/AGENTS.md`, content: POINTER(`${a.split("/").map(() => "..").join("/")}/CLAUDE.md`) }
    ]),
    { path: ".claude/skills/README.md", content: SKILLS_INDEX }
  ];
  return files;
}

export function applyLayers(repo, files, { force = false, dryRun = false } = {}) {
  const out = { written: [], kept: [] };
  for (const f of files) {
    const abs = path.join(repo, f.path);
    if (fs.existsSync(abs) && !force) {
      out.kept.push(f.path);
      continue;
    }
    if (!dryRun) {
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      fs.writeFileSync(abs, f.content);
    }
    out.written.push(f.path);
  }
  const mirror = path.join(repo, ".agents", "skills");
  if (!fs.existsSync(mirror)) {
    if (!dryRun) {
      fs.mkdirSync(path.dirname(mirror), { recursive: true });
      try {
        fs.symlinkSync(path.join("..", ".claude", "skills"), mirror, "dir");
        out.written.push(".agents/skills -> ../.claude/skills");
      } catch {
        out.kept.push(".agents/skills (symlinks are not allowed here; mk sync-style copies are needed, or enable symlinks)");
      }
    } else out.written.push(".agents/skills -> ../.claude/skills");
  }
  return out;
}
