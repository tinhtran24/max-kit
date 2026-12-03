export const DEFAULT_ITEMS = [
  { id: "task", label: "Task and sources", ask: "The ticket or request, and what you read: business docs, decisions, code. When a business rule is unclear, ask here; do not guess." },
  { id: "scope", label: "Scope", ask: "The module or area that owns the change, and what is out of scope." },
  { id: "data", label: "Data changes", ask: "Tables, columns, indexes and the command that generates the migration." },
  { id: "logic", label: "Where the logic lives", ask: "The service, component or job that holds the behaviour, its name, and where any transaction is." },
  { id: "interfaces", label: "Interfaces and permissions", ask: "New or changed endpoints, events, config keys and permissions." },
  { id: "risks", label: "Rules and risks", ask: "Team rules or known patterns this triggers, and any risky or irreversible step." },
  { id: "verification", label: "Verification", ask: "The checks and tests that prove the behaviour, and whether a manual or end-to-end run is needed." },
  { id: "impact", label: "Docs impact and open questions", ask: "Docs or guides to update (or none, with the reason), and questions that need a human decision." }
];

const PLACEHOLDER = /^(todo|tbd|tba|\?+|\.{3}|-|n\/?a\?)$/i;
const NONE = /^none\b/i;

export function planConfig(raw = {}) {
  const items = Array.isArray(raw.items) && raw.items.length ? raw.items.map((it, i) => (typeof it === "string" ? { id: `item-${i + 1}`, label: it, ask: "" } : { id: it.id || `item-${i + 1}`, label: it.label, ask: it.ask || "" })) : DEFAULT_ITEMS;
  return { first: raw.first === true, items };
}

export function validatePlanConfig(raw) {
  const problems = [];
  if (!raw) return problems;
  if (raw.first !== undefined && typeof raw.first !== "boolean") problems.push("plan.first must be true or false");
  for (const [i, it] of (raw.items || []).entries()) {
    const label = typeof it === "string" ? it : it?.label;
    if (!label || typeof label !== "string") problems.push(`plan.items[${i}] needs a label`);
    else if (/[*#|]/.test(label)) problems.push(`plan.items[${i}].label must be plain text`);
  }
  return problems;
}

export function itemsTemplate(items) {
  return `## Plan items\n\nAnswer every item. Write "none" and the reason when an item does not apply.\n\n${items.map((it, i) => `### ${i + 1}. ${it.label}\n\n${it.ask ? `<!-- ${it.ask} -->\n` : ""}\n`).join("")}`;
}

export function itemsInstruction(items) {
  return items.map((it, i) => `${i + 1}. **${it.label}**${it.ask ? `: ${it.ask}` : ""}`).join("\n");
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function locateItems(text, items) {
  const found = [];
  items.forEach((it, i) => {
    const label = esc(it.label);
    const res = [
      new RegExp(`^#{2,6}[ \\t]+(?:${i + 1}[.)][ \\t]*)?${label}[ \\t]*:?[ \\t]*$`, "im"),
      new RegExp(`^[ \\t]*(?:[-*]|${i + 1}[.)])?[ \\t]*\\*\\*(?:${i + 1}[.)][ \\t]*)?${label}\\*\\*[ \\t]*:?`, "im")
    ];
    for (const re of res) {
      const m = re.exec(text);
      if (m) {
        found.push({ item: it, n: i + 1, start: m.index, bodyStart: m.index + m[0].length, heading: m[0].trimStart().startsWith("#") });
        return;
      }
    }
    found.push({ item: it, n: i + 1, start: -1 });
  });
  return found;
}

export function itemAnswers(text, items) {
  const src = String(text || "").replace(/\r\n/g, "\n");
  const found = locateItems(src, items);
  const starts = found.filter((f) => f.start >= 0).map((f) => f.start);
  return found.map((f) => {
    if (f.start < 0) return { ...f, found: false, answer: "" };
    const nextItem = Math.min(...starts.filter((s) => s > f.start), src.length);
    let body = src.slice(f.bodyStart, nextItem);
    if (f.heading) {
      const stop = body.search(/^#{1,6}[ \t]/m);
      if (stop >= 0) body = body.slice(0, stop);
    }
    return { ...f, found: true, answer: body.replace(/<!--[\s\S]*?-->/g, "").trim() };
  });
}

export function checkItems(text, items) {
  const problems = [];
  for (const f of itemAnswers(text, items)) {
    if (!f.found) problems.push(`item ${f.n} "${f.item.label}" is missing`);
    else if (!f.answer || PLACEHOLDER.test(f.answer)) problems.push(`item ${f.n} "${f.item.label}" is not answered${NONE.test(f.answer) ? "" : ' (write "none" and the reason if it does not apply)'}`);
  }
  return problems;
}
