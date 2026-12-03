import { parseArgs } from "./args.mjs";
import { loadConfig, requireRoot } from "../core/config.mjs";
import { addEvidence } from "../core/harness/evidence.mjs";

const USAGE = `usage: mk evidence add <ID> (--pr <url> | --run <file> | --url <url>) [--repo <id>]

  --pr <url>     record a pull request as a run file: merged and CI state are read with gh;
                 without gh (or for another host) pass --merged yes|no and --ci green|failing|pending|none
  --run <file>   add an existing run file that lists the feature
  --url <url>    add a link (dashboard, CI run, recording)

One task adds one evidence line to the feature that owns the capability; do not create a feature per ticket.
The feature becomes passing once it has a clean passed verification run and meets harness.smoke and
harness.passingRequires.`;

function yesNo(v) {
  if (v === undefined) return undefined;
  if (/^(yes|true|1)$/i.test(v)) return true;
  if (/^(no|false|0)$/i.test(v)) return false;
  throw new Error("--merged must be yes or no");
}

export default async function evidence(argv) {
  const o = parseArgs(argv.slice(1), { flags: ["json"], options: ["pr", "run", "url", "merged", "ci", "repo"] });
  if (argv[0] !== "add" || !o._[0]) {
    console.log(USAGE);
    return argv[0] ? 2 : 0;
  }
  const cfg = loadConfig(requireRoot());
  const out = addEvidence(cfg, o._[0], { pr: o.options.pr, run: o.options.run, url: o.options.url, merged: yesNo(o.options.merged), ci: o.options.ci, repo: o.options.repo });
  if (o.flags.json) console.log(JSON.stringify(out, null, 2));
  else {
    console.log(`added ${out.ref} to ${o._[0]} (state ${out.state})`);
    for (const n of out.notes) console.log(`  ${n}`);
  }
  return 0;
}
