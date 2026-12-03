import fs from "node:fs";
import { parseArgs } from "./args.mjs";
import { findRoot, loadConfig } from "../core/config.mjs";
import { prSections, sectionBody } from "../core/pr-sections.mjs";
import { buildPrBody } from "../plans/pr-body.mjs";
import { locate, PlanError } from "../plans/plans.mjs";

const DEFAULT = prSections(null);
export const REQUIRED_SECTIONS = DEFAULT.required;
export const TRACEABILITY_SECTIONS = DEFAULT.traceability;

const USAGE = `usage: mk pr-body <command>

  check [--loose] [--filled] (--file <path> | body on stdin)
      every required section is present; --loose skips the traceability sections;
      --filled also fails a section that is empty or still holds a fill-in marker
  from-plan [<plan>] [--feature <ID>] [--out <file>]
      build the PR body from the plan: outcome, plan item answers, phases, decisions,
      questions and the feature's evidence, in the sections from prBody.sections

Sections come from "prBody" in max-kit.config.json; without it the default contract applies.`;

const isEmpty = (text) => !text || /^(todo|tbd|n\/a\?|\.{3})$/i.test(text);

export function validatePrBody(body, { requireTraceability = true, sections = DEFAULT, filled = false } = {}) {
  const text = typeof body === "string" ? body.replace(/\r\n/g, "\n") : "";
  const has = (s) => s.patterns.some((re) => re.test(text));
  const missingRequired = sections.required.filter((s) => !has(s)).map((s) => s.id);
  const missingTraceability = sections.traceability.filter((s) => !has(s)).map((s) => s.id);
  const checked = [...sections.required, ...(requireTraceability ? sections.traceability : [])].filter(has);
  const emptySections = filled ? checked.filter((s) => isEmpty(sectionBody(text, s))).map((s) => s.id) : [];
  const findings = [
    ...missingRequired.map((id) => ({ severity: "Important", id, message: `Missing required PR body section: ${id}` })),
    ...(requireTraceability ? missingTraceability.map((id) => ({ severity: "Important", id, message: `Missing traceability section: ${id}` })) : []),
    ...emptySections.map((id) => ({ severity: "Important", id, message: `Section is empty or not filled in: ${id}` }))
  ];
  return {
    ok: missingRequired.length === 0 && (!requireTraceability || missingTraceability.length === 0) && emptySections.length === 0,
    missingRequired,
    missingTraceability,
    ...(filled ? { emptySections } : {}),
    findings
  };
}

function settings() {
  const root = findRoot();
  const cfg = root ? loadConfig(root) : null;
  return { cfg, sections: prSections(cfg?.raw?.prBody) };
}

export default async function prBody(argv) {
  const [sub, ...rest] = argv;
  const o = parseArgs(rest, { flags: ["loose", "filled", "json"], options: ["file", "feature", "out"] });
  if (sub === "check") {
    let body;
    if (o.options.file) body = fs.readFileSync(o.options.file, "utf8");
    else if (!process.stdin.isTTY) body = fs.readFileSync(0, "utf8");
    else {
      console.error(USAGE);
      return 2;
    }
    const { sections } = settings();
    const r = validatePrBody(body, { requireTraceability: !o.flags.loose, sections, filled: o.flags.filled });
    console.log(JSON.stringify(r, null, 2));
    return r.ok ? 0 : 1;
  }
  if (sub === "from-plan") {
    const { cfg, sections } = settings();
    let out;
    try {
      out = buildPrBody({ planDir: locate(o._[0]), cfg, sections, featureId: o.options.feature });
    } catch (e) {
      if (e instanceof PlanError) {
        console.error(`mk pr-body: ${e.message}`);
        return e.code;
      }
      throw e;
    }
    if (o.options.out) fs.writeFileSync(o.options.out, out.body);
    if (o.flags.json) console.log(JSON.stringify(out, null, 2));
    else if (!o.options.out) process.stdout.write(out.body);
    if (out.empty.length) console.error(`fill in before opening the PR: ${out.empty.join(", ")} (then mk pr-body check --filled)`);
    if (o.options.out) console.error(`wrote ${o.options.out}`);
    return 0;
  }
  console.log(USAGE);
  return sub ? 2 : 0;
}
