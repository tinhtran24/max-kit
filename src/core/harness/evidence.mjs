import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import YAML from "yaml";
import { kb } from "../config.mjs";
import { today } from "../util.mjs";
import { featuresDir, frontMatter, runsDir } from "./store.mjs";
import { hasCleanVerifiedRun, passingBlockers } from "./passing.mjs";

const CI_STATES = ["green", "failing", "pending", "none"];
const BAD = new Set(["FAILURE", "ERROR", "CANCELLED", "TIMED_OUT", "ACTION_REQUIRED", "STARTUP_FAILURE"]);
const OK = new Set(["SUCCESS", "NEUTRAL", "SKIPPED"]);

export function ciFromRollup(rollup = []) {
  if (!rollup.length) return "none";
  const states = rollup.map((c) => (c.conclusion || c.state || c.status || "").toUpperCase());
  if (states.some((s) => BAD.has(s))) return "failing";
  if (states.every((s) => OK.has(s))) return "green";
  return "pending";
}

export function prStatus(url) {
  const [cmd, ...pre] = process.env.MK_GH_BIN ? [process.execPath, process.env.MK_GH_BIN] : ["gh"];
  const p = spawnSync(cmd, [...pre, "pr", "view", url, "--json", "number,state,mergedAt,mergeCommit,statusCheckRollup"], { encoding: "utf8", timeout: 30000 });
  if (p.status !== 0 || !p.stdout) return null;
  try {
    const j = JSON.parse(p.stdout);
    return { number: j.number, merged: j.state === "MERGED" || Boolean(j.mergedAt), ci: ciFromRollup(j.statusCheckRollup || []), commit: (j.mergeCommit?.oid || "").slice(0, 12), checkedBy: "gh" };
  } catch {
    return null;
  }
}

function uniqueRun(cfg, slug, date) {
  let file = path.join(runsDir(cfg), `${date}-${slug}.md`);
  for (let i = 2; fs.existsSync(file); i++) file = path.join(runsDir(cfg), `${date}-${slug}-${i}.md`);
  return file;
}

function writePrRun(cfg, id, { url, status, repo }) {
  const date = today();
  const n = status.number || url.match(/(\d+)\/?(?:[#?].*)?$/)?.[1];
  const file = uniqueRun(cfg, `pr-${n || "link"}-${id.toLowerCase()}`, date);
  const result = status.ci === "failing" ? "failed" : status.merged ? "passed" : "skipped";
  const front = { features: [id], date, result, pr: url, merged: status.merged, ci: status.ci, repo: repo || "knowledgebase", ...(status.commit ? { commit: status.commit } : {}), recorded_by: "max-kit evidence", checked_by: status.checkedBy };
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(
    file,
    `---\n${YAML.stringify(front).trimEnd()}\n---\n\n# Run ${date}: pull request for ${id}\n\n- Pull request: ${url}\n- Merged: ${status.merged ? "yes" : "no"}\n- CI: ${status.ci}\n- Checked by: ${status.checkedBy === "gh" ? "gh pr view" : "the person who ran mk evidence add"}\n`
  );
  return `harness/runs/${path.basename(file)}`;
}

export function addEvidence(cfg, id, { pr, run, url, merged, ci, repo } = {}) {
  const given = [pr, run, url].filter(Boolean).length;
  if (given !== 1) throw new Error("pass exactly one of --pr <url>, --run <file>, --url <url>");
  const file = path.join(featuresDir(cfg), `${id}.yml`);
  if (!fs.existsSync(file)) throw new Error(`unknown feature ${id}`);
  if (repo && !cfg.repos.some((r) => r.id === repo)) throw new Error(`unknown repo ${repo}`);
  const doc = YAML.parseDocument(fs.readFileSync(file, "utf8"));
  const notes = [];
  let ref;
  if (run) {
    const base = path.basename(run);
    ref = `harness/runs/${base}`;
    if (!fs.existsSync(kb(cfg, ref))) throw new Error(`${ref} not found`);
    const meta = frontMatter(fs.readFileSync(kb(cfg, ref), "utf8")) || {};
    if (![].concat(meta.features || []).includes(id)) throw new Error(`${ref} does not list ${id} in its features`);
  } else if (url) {
    if (!/^https?:\/\/\S+$/.test(url)) throw new Error("--url must be an http(s) link");
    ref = url;
  } else {
    if (!/^https?:\/\/\S+$/.test(pr)) throw new Error("--pr must be the pull request's http(s) link");
    if (ci !== undefined && !CI_STATES.includes(ci)) throw new Error(`--ci must be one of ${CI_STATES.join(", ")}`);
    let status = merged !== undefined || ci !== undefined ? null : prStatus(pr);
    if (!status) {
      if (merged === undefined || ci === undefined) throw new Error(`could not read ${pr} with gh; check it yourself, then pass --merged yes|no and --ci ${CI_STATES.join("|")}`);
      status = { merged, ci, commit: "", checkedBy: "user" };
    }
    ref = writePrRun(cfg, id, { url: pr, status, repo });
    notes.push(`recorded ${ref}: merged ${status.merged ? "yes" : "no"}, CI ${status.ci} (${status.checkedBy === "gh" ? "read with gh" : "as stated"})`);
  }

  const evidence = doc.get("evidence");
  const list = evidence && YAML.isSeq(evidence) ? evidence.toJSON() : [];
  if (list.includes(ref)) notes.push(`${ref} is already in ${id}'s evidence`);
  else if (evidence && YAML.isSeq(evidence)) {
    evidence.flow = false;
    evidence.add(ref);
  } else doc.set("evidence", [ref]);
  const date = today();
  doc.set("updated_at", date);

  const feature = doc.toJS();
  if (!["passing", "retired", "draft"].includes(feature.state)) {
    const blockers = passingBlockers(cfg, feature);
    if (!blockers.length && hasCleanVerifiedRun(cfg, feature)) {
      doc.set("state", "passing");
      doc.set("last_verified_at", date);
      if (doc.has("blocker")) doc.delete("blocker");
      notes.push(`${id} is now passing`);
    } else for (const b of blockers) notes.push(`${id} stays ${feature.state}: ${b}`);
    if (!blockers.length && !hasCleanVerifiedRun(cfg, feature)) notes.push(`${id} stays ${feature.state}: no passed verification run yet (mk verify ${id})`);
  }
  fs.writeFileSync(file, doc.toString());
  return { ref, state: doc.get("state"), notes };
}
