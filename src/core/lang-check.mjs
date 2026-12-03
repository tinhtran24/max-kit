import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { matchGlob } from "./glob.mjs";

export const SCRIPTS = {
  vietnamese: "[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]",
  cjk: "[\\u3040-\\u30ff\\u3400-\\u4dbf\\u4e00-\\u9fff\\uac00-\\ud7af]",
  cyrillic: "[\\u0400-\\u04ff]",
  greek: "[\\u0370-\\u03ff]",
  thai: "[\\u0e00-\\u0e7f]",
  arabic: "[\\u0600-\\u06ff]",
  hebrew: "[\\u0590-\\u05ff]"
};

const BINARY = /\.(png|jpe?g|gif|ico|webp|avif|bmp|svgz|woff2?|ttf|eot|otf|pdf|zip|gz|tgz|bz2|xz|7z|jar|lock|lockb|mp3|mp4|mov|webm|wasm|sqlite|db)$/i;

export function normaliseLanguage(raw) {
  if (!raw) return [];
  return [].concat(raw).map((l, i) => ({
    id: l.id || l.root || `language-${i + 1}`,
    root: l.root || ".",
    forbid: [].concat(l.forbid || []),
    allow: [].concat(l.allow || []),
    include: [].concat(l.include || ["**/*"]),
    message: l.message || ""
  }));
}

export function validateLanguage(raw) {
  const problems = [];
  for (const [i, l] of [].concat(raw ?? []).entries()) {
    const where = Array.isArray(raw) ? `language[${i}]` : "language";
    if (!l || typeof l !== "object") {
      problems.push(`${where} must be an object`);
      continue;
    }
    if (!l.forbid || ![].concat(l.forbid).length) problems.push(`${where}.forbid needs at least one script (${Object.keys(SCRIPTS).join(", ")}) or { "pattern": "<regex>" }`);
    for (const f of [].concat(l.forbid || [])) {
      if (typeof f === "string" && !SCRIPTS[f]) problems.push(`${where}.forbid: unknown script "${f}"; use one of ${Object.keys(SCRIPTS).join(", ")} or { "pattern": "<regex>" }`);
      if (f && typeof f === "object") {
        try {
          new RegExp(f.pattern, "u");
        } catch (e) {
          problems.push(`${where}.forbid pattern: ${e.message}`);
        }
      }
    }
    if (l.root && path.isAbsolute(l.root)) problems.push(`${where}.root must be relative to the knowledgebase root`);
  }
  return problems;
}

export function forbiddenRegex(spec) {
  const parts = spec.forbid.map((f) => (typeof f === "string" ? SCRIPTS[f] : f.pattern)).filter(Boolean);
  return new RegExp(parts.join("|"), "iu");
}

function scanText(re, where, text, out) {
  text
    .normalize("NFC")
    .split("\n")
    .forEach((line, i) => {
      if (re.test(line)) out.push({ where: `${where}:${i + 1}`, text: line.trim().slice(0, 100) });
    });
}

const git = (dir, args) => execFileSync("git", ["-C", dir, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 * 1024 * 1024 });

function trackedFiles(dir) {
  try {
    const prefix = git(dir, ["rev-parse", "--show-prefix"]).trim();
    return git(dir, ["ls-files", "--cached", "--others", "--exclude-standard", "-z"])
      .split("\0")
      .filter(Boolean)
      .map((f) => (prefix && f.startsWith(prefix) ? f.slice(prefix.length) : f));
  } catch {
    return null;
  }
}

export function checkLanguage(cfg, spec, { files, commits, messageFile, messageText } = {}) {
  const base = path.resolve(cfg.root, spec.root);
  const re = forbiddenRegex(spec);
  const findings = [];
  const allowed = (rel) => (spec.allow.length && matchGlob(spec.allow, rel)) || !matchGlob(spec.include, rel) || BINARY.test(rel);
  if (messageFile || messageText !== undefined) {
    scanText(re, "commit message", messageText ?? fs.readFileSync(messageFile, "utf8"), findings);
    return { findings, scanned: 1 };
  }
  if (commits) {
    const log = git(base, ["log", "--format=%H%x00%B%x01", commits]);
    let n = 0;
    for (const entry of log.split("\x01")) {
      const [hash, message] = entry.trim().split("\x00");
      if (!hash) continue;
      n++;
      scanText(re, `commit ${hash.slice(0, 8)}`, message || "", findings);
    }
    return { findings, scanned: n };
  }
  const list = files?.length ? files.map((f) => path.relative(base, path.resolve(f)).split(path.sep).join("/")) : trackedFiles(base);
  if (!list) throw new Error(`${spec.root} is not a git repository; pass the files to check`);
  let scanned = 0;
  for (const rel of list) {
    if (rel.startsWith("..") || allowed(rel)) continue;
    const abs = path.join(base, rel);
    if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) continue;
    const buf = fs.readFileSync(abs);
    if (buf.includes(0)) continue;
    scanned++;
    scanText(re, rel, buf.toString("utf8"), findings);
  }
  return { findings, scanned };
}
