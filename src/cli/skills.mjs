import { lintSkills } from "../core/skills-lint.mjs";
import { listPacks, loadPack } from "../core/model.mjs";
import path from "node:path";
import { printResult } from "../core/util.mjs";
import { lintLocalSkills } from "../core/layers.mjs";
import { findRoot, loadConfig } from "../core/config.mjs";

export default async function skills(argv) {
  const [sub] = argv;
  if (sub === "lint" && argv.includes("--local")) {
    const ref = argv.slice(1).find((a) => a !== "--local");
    const root = findRoot();
    const cfg = root ? loadConfig(root) : null;
    const repo = ref && cfg?.repos.find((r) => r.id === ref);
    const dir = repo ? path.join(cfg.root, repo.path) : path.resolve(ref || ".");
    return printResult(lintLocalSkills(dir)) ? 0 : 1;
  }
  if (sub === "lint") return printResult(lintSkills()) ? 0 : 1;
  if (sub === "list") {
    for (const id of listPacks()) {
      const p = loadPack(id);
      const planned = p.meta.planned?.length ? `, ${p.meta.planned.length} planned` : "";
      console.log(`${id.padEnd(16)} ${String(p.skills.length).padStart(3)} skill(s), ${p.agents.length} agent(s)${planned}  ${p.meta.description || ""}`);
    }
    return 0;
  }
  console.error("usage: mk skills lint [--local [<repo|path>]] | skills list");
  return 2;
}
