import fs from "node:fs";
import { kb } from "../config.mjs";
import { frontMatter } from "./store.mjs";

export const DEFAULT_SMOKE_LEVELS = ["endpoint", "golden_path", "e2e", "manual"];
export const REQUIREMENTS = ["pr-merged", "ci-green"];

export function harnessGates(raw = {}) {
  return {
    smokeTags: [].concat(raw.smoke?.tags || []),
    smokeLevels: [].concat(raw.smoke?.levels || DEFAULT_SMOKE_LEVELS),
    passingRequires: [].concat(raw.passingRequires || [])
  };
}

export function validateGates(raw = {}) {
  const problems = [];
  for (const r of [].concat(raw.passingRequires || [])) if (!REQUIREMENTS.includes(r)) problems.push(`harness.passingRequires: "${r}" is not one of ${REQUIREMENTS.join(", ")}`);
  if (raw.smoke?.tags && !Array.isArray(raw.smoke.tags)) problems.push("harness.smoke.tags must be a list");
  return problems;
}

export function evidenceRuns(cfg, evidence) {
  return [].concat(evidence || []).flatMap((ref) => {
    if (!/^harness\/runs\/.+\.md$/.test(ref)) return [];
    const file = kb(cfg, ref);
    if (!fs.existsSync(file)) return [];
    return [{ ref, meta: frontMatter(fs.readFileSync(file, "utf8")) || {} }];
  });
}

export function smokeTagsOf(cfg, feature) {
  const tags = new Set([].concat(feature.tags || []));
  return cfg.harness.smokeTags.filter((t) => tags.has(t));
}

export function passingBlockers(cfg, feature) {
  const out = [];
  const runs = evidenceRuns(cfg, feature.evidence).filter((r) => r.meta.result === "passed");
  if (feature.unknowns?.length) out.push(`${feature.unknowns.length} open unknown(s)`);
  const tags = smokeTagsOf(cfg, feature);
  if (tags.length && !runs.some((r) => cfg.harness.smokeLevels.includes(r.meta.level))) {
    out.push(`tags ${tags.join(", ")} need a passed run at level ${cfg.harness.smokeLevels.join(" | ")} (mk new run ${feature.id} <slug> --level e2e, or verify with an end-to-end command)`);
  }
  const prs = runs.filter((r) => r.meta.pr);
  if (cfg.harness.passingRequires.includes("pr-merged") && !prs.some((r) => r.meta.merged === true)) out.push(`needs a merged pull request in evidence (mk evidence add ${feature.id} --pr <url>)`);
  if (cfg.harness.passingRequires.includes("ci-green") && !prs.some((r) => r.meta.ci === "green")) out.push(`needs a pull request with green CI in evidence (mk evidence add ${feature.id} --pr <url>)`);
  return out;
}

export function hasCleanVerifiedRun(cfg, feature) {
  return evidenceRuns(cfg, feature.evidence).some((r) => r.meta.result === "passed" && !r.meta.pr && r.meta.dirty !== true);
}
