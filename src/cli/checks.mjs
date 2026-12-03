import path from "node:path";
import { parseArgs } from "./args.mjs";
import { loadConfig, requireRoot } from "../core/config.mjs";
import { runEditChecks, validateChecks } from "../core/checks.mjs";

const USAGE = `usage: mk checks <command>

  list                    the checks in checks.onEdit, with their globs and working folders
  run <file...> [--json]  run the checks that match each file; exit 1 when one fails

Config (max-kit.config.json):
  "checks": {
    "onEdit": [{ "id": "lint", "glob": "src/**/*.js", "cwd": "app", "run": ["npx", "eslint", "{file}"], "timeoutSec": 60 }],
    "budgetSec": 240
  }
glob and exclude are relative to cwd, which is relative to the knowledgebase root.
{file} is the absolute path and {rel} the path relative to cwd; both are also in MK_FILE and MK_REL.
The post-tool hook runs the same checks after every agent edit and sends failures back to the agent.`;

export default async function checks(argv) {
  const o = parseArgs(argv.slice(1), { flags: ["json"], options: [] });
  const sub = argv[0];
  if (sub !== "list" && sub !== "run") {
    console.log(USAGE);
    return sub ? 2 : 0;
  }
  const cfg = loadConfig(requireRoot());
  const problems = validateChecks(cfg.raw.checks);
  if (problems.length) {
    for (const p of problems) console.error(`error: ${p}`);
    return 1;
  }
  if (sub === "list") {
    if (o.flags.json) console.log(JSON.stringify(cfg.checks.onEdit, null, 2));
    else if (!cfg.checks.onEdit.length) console.log("no edit checks configured (checks.onEdit)");
    else for (const c of cfg.checks.onEdit) console.log(`${c.id.padEnd(20)} ${c.glob.join(", ")}  in ${c.cwd}  ->  ${[].concat(c.run).join(" ")}`);
    return 0;
  }
  if (!o._.length) throw new Error("usage: mk checks run <file...> [--json]");
  const results = runEditChecks(cfg, o._.map((f) => path.resolve(f)));
  if (o.flags.json) console.log(JSON.stringify(results, null, 2));
  else {
    if (!results.length) console.log("no check matches these files");
    for (const r of results) {
      console.log(`${r.status.padEnd(8)} ${r.id} ${r.rel} (${r.ms} ms)`);
      if (r.status !== "pass" && r.output) console.log(r.output.replace(/^/gm, "    "));
    }
  }
  return results.some((r) => r.status !== "pass") ? 1 : 0;
}
