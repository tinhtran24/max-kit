import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { checkDocs, normaliseDocs, validateDocs } from "./docs-check.mjs";
import { checkLanguage, normaliseLanguage, validateLanguage } from "./lang-check.mjs";
import { checkLayers } from "./layers.mjs";
import { result } from "./util.mjs";

export const GATES_FILE = ".max-kit/gates.json";

export function loadGatesFile(file) {
  const abs = path.resolve(file);
  if (!fs.existsSync(abs)) throw new Error(`${file} not found`);
  const raw = JSON.parse(fs.readFileSync(abs, "utf8"));
  const problems = [...validateDocs(raw.docs), ...validateLanguage(raw.language)];
  if (problems.length) throw new Error(`${file}: ${problems.join("; ")}`);
  const dir = path.dirname(abs);
  const root = path.basename(dir) === ".max-kit" ? path.dirname(dir) : dir;
  return { root, raw, docs: normaliseDocs(raw.docs), language: normaliseLanguage(raw.language) };
}

const under = (root, repoPath) => {
  const rel = path.posix.relative(repoPath.split(path.sep).join("/"), String(root).split(path.sep).join("/"));
  return rel.startsWith("..") || path.posix.isAbsolute(rel) ? null : rel || ".";
};

export function gatesForRepo(cfg, repoId) {
  const repo = cfg.repos.find((r) => r.id === repoId);
  if (!repo) throw new Error(`unknown repo "${repoId}"; known: ${cfg.repos.map((r) => r.id).join(", ") || "none"}`);
  const pick = (list) =>
    [].concat(list || []).flatMap((e) => {
      const root = under(e.root || ".", repo.path);
      return root === null ? [] : [{ ...e, root }];
    });
  const docs = pick(cfg.raw.docs);
  const language = pick(cfg.raw.language);
  if (!docs.length && !language.length) throw new Error(`no docs or language entry has its root inside ${repo.path}; add one to max-kit.config.json first`);
  return { $comment: "Written by mk ci emit from the knowledgebase config; regenerate instead of editing.", ...(docs.length ? { docs } : {}), ...(language.length ? { language } : {}) };
}

function rangeOk(dir, base) {
  try {
    execFileSync("git", ["-C", dir, "rev-parse", "--verify", `${base}^{commit}`], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

export function runGates(cfg, { base } = {}) {
  const results = [];
  for (const spec of cfg.docs) {
    results.push(checkDocs(cfg, spec));
    if (spec.layers) {
      const r = checkLayers(path.resolve(cfg.root, spec.root));
      r.name = `layers (${spec.id})`;
      results.push(r);
    }
  }
  for (const spec of cfg.language) {
    const files = checkLanguage(cfg, spec);
    const r = result(`language (${spec.id})`);
    for (const f of files.findings) r.errors.push(`${f.where}: ${f.text}`);
    r.notes.push(`${files.scanned} file(s)`);
    if (base) {
      const dir = path.resolve(cfg.root, spec.root);
      if (!rangeOk(dir, base)) r.errors.push(`commit range: ${base} is not a commit here (fetch the target branch with full history)`);
      else {
        const c = checkLanguage(cfg, spec, { commits: `${base}..HEAD` });
        for (const f of c.findings) r.errors.push(`${f.where}: ${f.text}`);
        r.notes.push(`${c.scanned} commit(s) since ${base}`);
      }
    }
    results.push(r);
  }
  return results;
}

export function sourceSpec(pkg, ref = "main") {
  const url = pkg?.repository?.url || pkg?.repository || "";
  const m = String(url).match(/github\.com[/:]([^/]+\/[^/.]+)/);
  return m ? `github:${m[1]}#${ref}` : `max-kit@${pkg?.version || "latest"}`;
}

export function githubWorkflow({ source, config, kb }) {
  const run = kb ? "npx --no-install max-kit check && npx --no-install max-kit gates run" : `npx --yes ${source} gates run --config ${config}`;
  return `name: max-kit gates

on:
  pull_request:

jobs:
  gates:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: actions/setup-node@v4
        with:
          node-version: 22
${kb ? "      - run: npm ci\n" : ""}      - run: ${run} --base "\${{ github.event.pull_request.base.sha }}"
`;
}

export function bitbucketStep({ source, config, kb, target }) {
  const run = kb ? "npx --no-install max-kit check && npx --no-install max-kit gates run" : `npx --yes ${source} gates run --config ${config}`;
  return `      - step:
          name: max-kit gates
          image: node:22
          clone:
            depth: full
          script:
            - export TARGET="\${BITBUCKET_PR_DESTINATION_BRANCH:-${target}}"
            - git fetch origin "+refs/heads/$TARGET:refs/remotes/origin/$TARGET"
${kb ? "            - npm ci\n" : ""}            - ${run} --base "origin/$TARGET"
`;
}
