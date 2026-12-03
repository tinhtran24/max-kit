import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "./args.mjs";
import { KIT_ROOT, loadConfig, requireRoot } from "../core/config.mjs";
import { bitbucketStep, gatesForRepo, GATES_FILE, githubWorkflow, loadGatesFile, runGates, sourceSpec } from "../core/gates.mjs";
import { printResult, readJson } from "../core/util.mjs";

const USAGE = `usage:
  mk gates run [--config ${GATES_FILE}] [--base <ref>] [--json]
      run every configured gate: docs (with ADRs and layers when docs.layers is true) and language
      (files, and commit messages in <ref>..HEAD with --base). In a knowledgebase it reads
      max-kit.config.json; in an app repository's CI it reads the file mk ci emit wrote.
  mk ci emit <repo-id | kb> --provider github|bitbucket [--ref <git ref>] [--target <branch>] [--write] [--force]
      print the CI step. For an app repo, --write writes ${GATES_FILE} (that repo's docs and language
      entries) and, for github, .github/workflows/max-kit-gates.yml. A bitbucket-pipelines.yml is never
      edited: paste the printed step. --ref pins the max-kit version CI installs (default main; pin a commit).`;

export default async function gatesCommand(argv) {
  const [sub, ...rest] = argv;
  const o = parseArgs(rest, { flags: ["json"], options: ["config", "base"] });
  if (sub !== "run") {
    console.log(USAGE);
    return sub ? 2 : 0;
  }
  const cfg = o.options.config ? loadGatesFile(o.options.config) : loadConfig(requireRoot());
  const results = runGates(cfg, { base: o.options.base });
  if (!results.length) {
    console.log('no gates configured ("docs" or "language")');
    return 0;
  }
  if (o.flags.json) console.log(JSON.stringify(results, null, 2));
  const ok = o.flags.json ? results.every((r) => !r.errors.length) : results.map(printResult).every(Boolean);
  if (!o.flags.json) console.log(ok ? "\ngates passed" : "\ngates failed");
  return ok ? 0 : 1;
}

function writeIfNew(root, file, content, force, notes) {
  const shown = path.relative(root, file).split(path.sep).join("/");
  if (fs.existsSync(file) && fs.readFileSync(file, "utf8") !== content && !force) {
    notes.push(`kept ${shown} (it exists and differs; --force replaces it)`);
    return;
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  notes.push(`wrote ${shown}`);
}

export async function ciCommand(argv) {
  const [sub, ...rest] = argv;
  const o = parseArgs(rest, { flags: ["write", "force"], options: ["provider", "ref", "target"] });
  if (sub !== "emit" || !o._[0] || !["github", "bitbucket"].includes(o.options.provider)) {
    console.log(USAGE);
    return sub === "emit" ? 2 : sub ? 2 : 0;
  }
  const cfg = loadConfig(requireRoot());
  const kb = o._[0] === "kb";
  const source = sourceSpec(readJson(path.join(KIT_ROOT, "package.json")), o.options.ref || "main");
  const target = o.options.target || cfg.branches.protected[0] || "main";
  const opts = { source, config: GATES_FILE, kb, target };
  const snippet = o.options.provider === "github" ? githubWorkflow(opts) : bitbucketStep(opts);
  const notes = [];
  const repoDir = kb ? cfg.root : path.join(cfg.root, (cfg.repos.find((r) => r.id === o._[0]) || {}).path || "");
  const gates = kb ? null : gatesForRepo(cfg, o._[0]);
  if (o.flags.write) {
    if (gates) writeIfNew(cfg.root, path.join(repoDir, GATES_FILE), `${JSON.stringify(gates, null, 2)}\n`, true, notes);
    if (o.options.provider === "github") writeIfNew(cfg.root, path.join(repoDir, ".github", "workflows", "max-kit-gates.yml"), snippet, o.flags.force, notes);
  }
  if (o.options.provider === "bitbucket" || !o.flags.write) {
    console.log(o.options.provider === "bitbucket" ? `# add under pipelines.pull-requests."**" in bitbucket-pipelines.yml\n${snippet}` : snippet);
  }
  for (const n of notes) console.log(n);
  if (!o.options.ref) console.log("note: CI installs max-kit from main; pass --ref <commit> to pin the version");
  console.log("note: the step only blocks merges when branch protection requires passing builds");
  if (gates && !o.flags.write) console.log(`note: --write also writes ${GATES_FILE} in the repo; CI needs it`);
  return 0;
}
