import { resolvePrefs } from "./prefs.mjs";
import { parseArgs } from "./args.mjs";
import { loadConfig, requireRoot } from "../core/config.mjs";
import { checkLanguage, validateLanguage } from "../core/lang-check.mjs";

export const DEFAULT_LANGUAGE = "en";
const TAG = /^[a-z]{2,3}(-[a-z0-9]+)*$/;

export function normalizeLanguageTag(raw) {
  if (raw === null || raw === undefined) return { ok: false, reason: "empty" };
  if (typeof raw !== "string") return { ok: false, reason: "not-a-string" };
  const value = raw.trim().toLowerCase();
  if (!value) return { ok: false, reason: "empty" };
  return TAG.test(value) ? { ok: true, value } : { ok: false, reason: "invalid-tag" };
}

export function resolveWritingLanguage({ cwd = process.cwd(), env = process.env } = {}) {
  const prefs = resolvePrefs(cwd).prefs || {};
  const locale = prefs.locale && typeof prefs.locale === "object" ? prefs.locale : {};
  const candidates = [
    { source: "env:MAX_KIT_LANGUAGE", raw: env.MAX_KIT_LANGUAGE },
    { source: "prefs:locale.responseLanguage", raw: locale.responseLanguage }
  ];
  const rejected = [];
  for (const c of candidates) {
    if (c.raw === null || c.raw === undefined || c.raw === "") continue;
    const n = normalizeLanguageTag(c.raw);
    if (n.ok) return { language: n.value, source: c.source, requested: String(c.raw).trim(), fallbackReason: null, rejected, defaultLanguage: DEFAULT_LANGUAGE };
    rejected.push({ source: c.source, raw: String(c.raw).trim(), reason: n.reason });
  }
  const last = rejected.at(-1) || null;
  return { language: DEFAULT_LANGUAGE, source: "default", requested: last ? last.raw : null, fallbackReason: last ? last.reason : null, rejected, defaultLanguage: DEFAULT_LANGUAGE };
}

export function pickLanguageSpec(cfg, id) {
  const problems = validateLanguage(cfg.raw.language);
  if (problems.length) throw new Error(problems.join("; "));
  if (!cfg.language.length) throw new Error('no "language" entry in max-kit.config.json (for example { "root": "api", "forbid": ["vietnamese"] })');
  if (id) {
    const s = cfg.language.find((l) => l.id === id);
    if (!s) throw new Error(`no language entry "${id}"; known: ${cfg.language.map((l) => l.id).join(", ")}`);
    return s;
  }
  if (cfg.language.length > 1) throw new Error(`several language entries (${cfg.language.map((l) => l.id).join(", ")}); pass --id`);
  return cfg.language[0];
}

async function check(argv) {
  const o = parseArgs(argv, { flags: ["json"], options: ["id", "commits", "message-file"] });
  const cfg = loadConfig(requireRoot());
  const spec = pickLanguageSpec(cfg, o.options.id);
  const r = checkLanguage(cfg, spec, { files: o._, commits: o.options.commits, messageFile: o.options["message-file"] });
  if (o.flags.json) console.log(JSON.stringify(r, null, 2));
  else if (r.findings.length) {
    console.error(spec.message || `Forbidden script found (${spec.forbid.map((f) => (typeof f === "string" ? f : "pattern")).join(", ")}). Write it in the repository's language; other languages belong in the knowledgebase:`);
    for (const f of r.findings) console.error(`  ${f.where}  ${f.text}`);
  } else console.log(`language check (${spec.id}): passed, ${r.scanned} ${o.options.commits ? "commit(s)" : o.options["message-file"] ? "message" : "file(s)"}`);
  return r.findings.length ? 1 : 0;
}

export default async function lang(argv) {
  if (argv[0] === "check") return check(argv.slice(1));
  const r = resolveWritingLanguage();
  console.log(argv.includes("--json") ? JSON.stringify(r, null, 2) : r.language);
  return 0;
}
