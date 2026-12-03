import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";
import { kb } from "../core/config.mjs";
import { featuresDir, frontMatter } from "../core/harness/store.mjs";
import { DEFAULT_ITEMS, itemAnswers } from "./items.mjs";
import { readPlan } from "./plans.mjs";

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const HINTS = /^(what is true when this plan is done\.?|one sentence: what this phase accomplishes\.?|-\s*command and expected result|-\s*(\[ \]\s*)?(first concrete step)?)$/i;
const dropHints = (text) =>
  text
    .split("\n")
    .filter((l) => !HINTS.test(l.trim()))
    .join("\n")
    .trim();

function planSection(body, ...titles) {
  for (const t of titles) {
    const m = new RegExp(`^(#{2,3})[ \\t]+${esc(t)}[ \\t]*$`, "im").exec(body);
    if (!m) continue;
    const rest = body.slice(m.index + m[0].length);
    const next = rest.search(new RegExp(`^#{1,${m[1].length}}\\s`, "m"));
    const text = dropHints((next >= 0 ? rest.slice(0, next) : rest).replace(/<!--[\s\S]*?-->/g, ""));
    if (text) return text;
  }
  return "";
}

const oneLine = (s) => (s.includes("\n") ? `\n${s.replace(/^/gm, "  ")}` : ` ${s}`);

function feature(cfg, id) {
  if (!cfg || !id) return null;
  const file = path.join(featuresDir(cfg), `${id}.yml`);
  return fs.existsSync(file) ? YAML.parse(fs.readFileSync(file, "utf8")) : null;
}

function verification(cfg, plan, featureId, answers) {
  const lines = [];
  const f = feature(cfg, featureId);
  if (featureId) lines.push(f ? `- Harness: ${featureId} → ${f.state}` : `- Harness: ${featureId} (not found in this knowledgebase)`);
  for (const ref of (f?.evidence || []).slice(-5)) {
    if (/^https?:/.test(ref)) {
      lines.push(`- ${ref}`);
      continue;
    }
    const file = kb(cfg, ref);
    const m = fs.existsSync(file) ? frontMatter(fs.readFileSync(file, "utf8")) || {} : {};
    const bits = [m.result, m.level && `level ${m.level}`, m.pr && `PR ${m.merged ? "merged" : "not merged"}, CI ${m.ci}`, m.date].filter(Boolean);
    lines.push(`- \`${ref}\`${bits.length ? `: ${bits.join(", ")}` : ""}`);
  }
  const planned = answers.find((a) => a.item.id === "verification")?.answer;
  if (planned) lines.push(`- Planned:${oneLine(planned)}`);
  for (const p of plan.phases) {
    const v = planSection(p.body, "Verification");
    if (v) lines.push(`- Phase ${p.number} (${p.meta.title || p.file}):${oneLine(v)}`);
  }
  return lines.join("\n");
}

function fill(source, ctx) {
  const { plan, cfg, featureId, answers } = ctx;
  if (source.startsWith("item:")) {
    const a = answers.find((x) => x.item.id === source.slice(5));
    return a?.answer || "";
  }
  switch (source) {
    case "outcome":
      return planSection(plan.body, "Outcome");
    case "plan-items":
      return answers
        .filter((a) => a.answer)
        .map((a) => `- **${a.item.label}**:${oneLine(a.answer)}`)
        .join("\n");
    case "phases":
      return plan.phases.map((p) => `- [${p.total && p.done === p.total ? "x" : " "}] ${p.number}. ${p.meta.title || p.file} (${p.done}/${p.total})`).join("\n");
    case "verification":
      return verification(cfg, plan, featureId, answers);
    case "decisions":
      return planSection(plan.body, "Decisions", "Technical decisions", "Key decisions");
    case "questions":
      return planSection(plan.body, "Open questions", "Unresolved questions", "Questions") || answers.find((a) => a.item.id === "impact")?.answer || "";
    case "issues":
      return [plan.meta.issue && `- Issue: ${plan.meta.issue}`, plan.meta.linked_pr && `- PR: #${plan.meta.linked_pr}`, featureId && `- Feature: ${featureId}`].filter(Boolean).join("\n");
    default:
      return "";
  }
}

export function buildPrBody({ planDir, cfg = null, sections, featureId }) {
  const plan = readPlan(planDir);
  const items = cfg?.plan?.items || DEFAULT_ITEMS;
  const answers = itemAnswers(plan.body, items);
  const ctx = { plan, cfg, featureId: featureId || plan.meta.feature || "", answers };
  const all = [...sections.required, ...sections.traceability];
  const parts = all.map((s) => {
    const text = s.from
      .map((src) => fill(src, ctx))
      .filter(Boolean)
      .join("\n\n");
    return `## ${s.title}\n\n${text || `<!-- fill in: ${s.title} -->`}\n`;
  });
  const empty = all.filter((s, i) => parts[i].includes("<!-- fill in:")).map((s) => s.id);
  return { body: `${parts.join("\n")}`, empty, plan: plan.name };
}
