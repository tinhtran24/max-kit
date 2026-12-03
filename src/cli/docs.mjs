import { parseArgs } from "./args.mjs";
import { loadConfig, requireRoot } from "../core/config.mjs";
import { checkDocs, validateDocs } from "../core/docs-check.mjs";
import { printResult } from "../core/util.mjs";

const USAGE = `usage: mk docs check [<id>] [--json]

Checks each entry in "docs" (max-kit.config.json), in its root folder:
  budgets        { "<file or glob>": <max lines> } for instruction files and skills
  adr            { "dir": "docs/adr", "pattern": "ADR-(\\\\d{4})" }: every reference names an existing record
  links          { "file": "docs/kb-links.md", "prefix": "KB", "forbidPaths": ["knowledge/"] }:
                 every KB:<id> is a row in the table, and only that file holds paths into the knowledgebase
  relativeLinks  Markdown links to local files resolve (default true)
  routing        files whose tables point at docs or skills; every path in backticks must exist
include/exclude choose the Markdown files (default **/*.md). mk check runs the same checks.`;

export default async function docs(argv) {
  const o = parseArgs(argv.slice(1), { flags: ["json"], options: [] });
  if (argv[0] !== "check") {
    console.log(USAGE);
    return argv[0] ? 2 : 0;
  }
  const cfg = loadConfig(requireRoot());
  const problems = validateDocs(cfg.raw.docs);
  if (problems.length) {
    for (const p of problems) console.error(`error: ${p}`);
    return 1;
  }
  const specs = o._[0] ? cfg.docs.filter((d) => d.id === o._[0]) : cfg.docs;
  if (!specs.length) {
    console.log(o._[0] ? `no docs entry with id "${o._[0]}"` : 'no docs checks configured ("docs" in max-kit.config.json)');
    return o._[0] ? 1 : 0;
  }
  const results = specs.map((s) => checkDocs(cfg, s));
  if (o.flags.json) console.log(JSON.stringify(results, null, 2));
  const ok = o.flags.json ? results.every((r) => !r.errors.length) : results.map(printResult).every(Boolean);
  return ok ? 0 : 1;
}
