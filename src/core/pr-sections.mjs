const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "section";

const DEFAULTS = [
  { id: "end-to-end-summary", title: "End-to-end work summary", aliases: ["Tóm tắt công việc end-to-end"], from: ["outcome", "phases"] },
  { id: "subagent-delegation", title: "Subagent delegation", aliases: ["Ủy thác subagent"], from: [] },
  { id: "technical-decisions", title: "Technical decisions", aliases: ["Quyết định kỹ thuật"], from: ["decisions"] },
  { id: "deviations-from-plan", title: "Deviations from plan", aliases: ["Lệch so với plan"], from: [] },
  { id: "completion-evidence", title: "Completion evidence", aliases: ["Bằng chứng hoàn thành"], from: ["verification"] },
  { id: "checklist", title: "Checklist", aliases: [], from: ["phases"] },
  { id: "human-actions-required", title: "Human actions required", aliases: ["Việc cần người xử lý"], from: ["questions"] }
];

const TRACEABILITY = [
  { id: "linked-issues", title: "Linked Issues", aliases: ["Issues liên quan"], from: ["issues"] },
  { id: "ship-mode", title: "Ship Mode", aliases: ["Chế độ ship"], from: [] }
];

export const SOURCES = ["outcome", "plan-items", "phases", "verification", "decisions", "questions", "issues"];

const withPatterns = (s) => ({ ...s, patterns: [s.title, ...(s.aliases || [])].map((t) => new RegExp(`^#{2,3}\\s+${esc(t)}\\s*$`, "im")) });

export function prSections(raw) {
  const custom = Array.isArray(raw?.sections) && raw.sections.length;
  const required = custom
    ? raw.sections.map((s) => {
        const o = typeof s === "string" ? { title: s } : s;
        return { id: o.id || slug(o.title), title: o.title, aliases: [].concat(o.aliases || []), from: [].concat(o.from || []) };
      })
    : DEFAULTS;
  const traceability = raw?.traceability ?? !custom;
  return { required: required.map(withPatterns), traceability: traceability ? TRACEABILITY.map(withPatterns) : [], custom: Boolean(custom) };
}

export function validatePrSections(raw) {
  const problems = [];
  if (!raw) return problems;
  for (const [i, s] of (raw.sections || []).entries()) {
    const o = typeof s === "string" ? { title: s } : s;
    if (!o?.title) problems.push(`prBody.sections[${i}] needs a title`);
    for (const f of [].concat(o?.from || [])) if (!SOURCES.includes(f) && !/^item:[a-z0-9_-]+$/i.test(f)) problems.push(`prBody.sections[${i}].from: "${f}" is not one of ${SOURCES.join(", ")} or item:<id>`);
  }
  return problems;
}

export function sectionBody(text, section) {
  for (const re of section.patterns) {
    const m = re.exec(text);
    if (!m) continue;
    const level = m[0].match(/^#+/)[0].length;
    const rest = text.slice(m.index + m[0].length);
    const next = rest.search(new RegExp(`^#{1,${level}}\\s`, "m"));
    return (next >= 0 ? rest.slice(0, next) : rest).replace(/<!--[\s\S]*?-->/g, "").trim();
  }
  return null;
}
