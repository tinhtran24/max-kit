import path from "node:path";
import { parseArgs } from "./args.mjs";
import { loadConfig, requireRoot } from "../core/config.mjs";
import { hookStatus, installHooks } from "../core/githooks.mjs";
import { pickLanguageSpec } from "./lang.mjs";

const USAGE = `usage: mk githooks <command> [--id <language entry>]

  install [--force]   write .githooks/commit-msg (runs mk lang check on the message) in the entry's repo
                      and set core.hooksPath to .githooks for this checkout
  status              whether the hook is installed and active

Each clone runs install once; commit .githooks/commit-msg so the team shares the hook. CI should still run
mk lang check --commits <base>..HEAD, because hooks can be skipped.`;

export default async function githooks(argv) {
  const [sub, ...rest] = argv;
  const o = parseArgs(rest, { flags: ["force", "json"], options: ["id"] });
  if (sub !== "install" && sub !== "status") {
    console.log(USAGE);
    return sub ? 2 : 0;
  }
  const cfg = loadConfig(requireRoot());
  const spec = pickLanguageSpec(cfg, o.options.id);
  const repo = path.resolve(cfg.root, spec.root);
  if (sub === "status") {
    const s = hookStatus(repo);
    if (o.flags.json) console.log(JSON.stringify(s, null, 2));
    else if (!s.repo) console.log(`${spec.root}: not a git repository`);
    else console.log(`${spec.id}: hook ${s.ours ? "installed" : s.exists ? "present but not max-kit's" : "missing"}, core.hooksPath ${s.hooksPath || "(unset)"}${s.active && s.ours ? ", active" : ""}`);
    return s.repo && s.active && s.ours ? 0 : 1;
  }
  const out = installHooks(repo, spec.id, { force: o.flags.force });
  for (const n of out.notes) console.log(n);
  return 0;
}
