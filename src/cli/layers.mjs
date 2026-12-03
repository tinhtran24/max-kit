import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "./args.mjs";
import { findRoot, loadConfig } from "../core/config.mjs";
import { applyLayers, checkLayers, findAreas, planLayers } from "../core/layers.mjs";
import { printResult } from "../core/util.mjs";

const USAGE = `usage: mk layers <command>

  init <repo-id | path> [--areas a,b] [--name "<title>"] [--dry-run] [--force]
      scaffold layered agent instructions in an app repository: a short root CLAUDE.md with a
      routing table, AGENTS.md pointers (root and each area), area CLAUDE.md files, a skills index
      and .agents/skills -> .claude/skills. Existing files are kept unless --force.
  check [<repo-id | path>] [--root-lines N] [--area-lines N] [--skill-lines N]
      budgets, AGENTS.md pointers for the root and every area with a CLAUDE.md, eager @ imports,
      routing-table targets, and the repository's own skills (names, descriptions, index, mirror).
      Without an argument: every configured repo that has a CLAUDE.md.`;

function resolveRepo(ref) {
  const root = findRoot();
  const cfg = root ? loadConfig(root) : null;
  const repo = cfg?.repos.find((r) => r.id === ref);
  return repo ? { dir: path.join(cfg.root, repo.path), label: repo.id } : { dir: path.resolve(ref), label: ref };
}

export default async function layers(argv) {
  const [sub, ...rest] = argv;
  const o = parseArgs(rest, { flags: ["dry-run", "force", "json"], options: ["areas", "name", "root-lines", "area-lines", "skill-lines"] });
  if (sub === "init") {
    if (!o._[0]) throw new Error("usage: mk layers init <repo-id | path> [--areas a,b]");
    const { dir } = resolveRepo(o._[0]);
    if (!fs.existsSync(dir)) throw new Error(`${dir} does not exist`);
    const areas = o.options.areas ? o.options.areas.split(",").map((s) => s.trim().replace(/\/$/, "")).filter(Boolean) : findAreas(dir);
    for (const a of areas) if (!fs.existsSync(path.join(dir, a))) throw new Error(`area folder ${a}/ does not exist in ${dir}`);
    const out = applyLayers(dir, planLayers(dir, { areas, name: o.options.name }), { force: o.flags.force, dryRun: o.flags["dry-run"] });
    for (const f of out.written) console.log(`${o.flags["dry-run"] ? "would write" : "wrote"} ${f}`);
    for (const f of out.kept) console.log(`kept ${f}`);
    if (!o.flags["dry-run"]) console.log("next: fill the root rules and routing table, then mk layers check");
    return 0;
  }
  if (sub === "check") {
    const budgets = Object.fromEntries(
      [
        ["root", "root-lines"],
        ["area", "area-lines"],
        ["skill", "skill-lines"]
      ]
        .filter(([, k]) => o.options[k])
        .map(([b, k]) => [b, Number(o.options[k])])
    );
    let targets;
    if (o._[0]) targets = [resolveRepo(o._[0])];
    else {
      const root = findRoot();
      const cfg = root ? loadConfig(root) : null;
      targets = (cfg?.repos || []).map((r) => ({ dir: path.join(cfg.root, r.path), label: r.id })).filter((t) => fs.existsSync(path.join(t.dir, "CLAUDE.md")));
      if (!targets.length) {
        console.log("no configured repo has a CLAUDE.md; pass a repo id or path");
        return 0;
      }
    }
    const results = targets.map((t) => ({ ...checkLayers(t.dir, { budgets }), name: `layers (${t.label})` }));
    if (o.flags.json) console.log(JSON.stringify(results, null, 2));
    const ok = o.flags.json ? results.every((r) => !r.errors.length) : results.map(printResult).every(Boolean);
    return ok ? 0 : 1;
  }
  console.log(USAGE);
  return sub ? 2 : 0;
}
