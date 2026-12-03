import fs from "node:fs";
import path from "node:path";
import { resolvePrefs } from "../cli/prefs.mjs";

export const TEAM_RULES = "knowledge/synthesis/team-rules.md";
export const READ_ORDER = ["AGENTS.md", "knowledge/synthesis/agent-boot.md", "knowledge/harness/features-index.md"];

export function bootContext(cfg) {
  const rules = path.join(cfg.root, TEAM_RULES);
  const body = fs.existsSync(rules) ? fs.readFileSync(rules, "utf8").trim() : "(team rules file missing)";
  const LEVELS = ["ELI5: analogies, no jargon, step by step", "Junior: explain concepts and why", "Mid-level: patterns and system thinking", "Senior: trade-offs and architecture", "Tech lead: risk and business impact", "Expert: maximum efficiency"];
  let level = "";
  try {
    const n = Number(resolvePrefs(cfg.root).prefs.codingLevel);
    if (Number.isInteger(n) && n >= 0 && n <= 5) level = `\nCoding level ${n} (${LEVELS[n]}): pitch explanations to it; scope, correctness, tests and security do not change.\n`;
  } catch {
    level = "";
  }
  const planFirst = cfg.plan?.first ? `\nPlan first: before editing any file, write a plan that answers ${cfg.plan.items.map((it, i) => `${i + 1}. ${it.label}`).join("; ")} ("none" plus the reason when one does not apply), and wait for a person to approve it.\n` : "";
  return `Knowledgebase control plane: ${cfg.root} (${cfg.project}). Relative paths below resolve from there.${level}${planFirst}

Read before any non-trivial task, unless already in context: ${READ_ORDER.join(", ")}. Recent work: knowledge/synthesis/recent-changes.md.

===== ${TEAM_RULES} =====
${body}`;
}

export function promptContext(cfg) {
  return `Knowledgebase ${cfg.root} applies. Non-trivial task: match the feature in knowledge/harness/features-index.md first; the harness is the definition of done; no evidence means not done.`;
}

export default {
  id: "boot",
  events: ["session", "prompt"],
  decide(input, cfg) {
    return { type: "context", text: input.event === "session" ? bootContext(cfg) : promptContext(cfg) };
  }
};
