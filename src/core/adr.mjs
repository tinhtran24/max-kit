import fs from "node:fs";
import path from "node:path";
import { today } from "./util.mjs";

export const STATUSES = ["Proposed", "Accepted", "Rejected", "Deprecated", "Superseded"];
const FILE = /^(\d{4})-([a-z0-9]+(?:-[a-z0-9]+)*)\.md$/;
const pad = (n) => String(n).padStart(4, "0");
const idOf = (n) => `ADR-${pad(n)}`;

const slugify = (t) =>
  t
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60)
    .replace(/-$/, "") || "decision";

const field = (text, name) => text.match(new RegExp(`^[-*]?[ \\t]*${name}[ \\t]*:[ \\t]*(.+)$`, "im"))?.[1].trim() || "";
const ids = (text) => [...new Set([...String(text).matchAll(/ADR-(\d{4})/g)].map((m) => Number(m[1])))];

export function readAdrs(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => /^\d+-.*\.md$/.test(f))
    .sort()
    .map((file) => {
      const text = fs.readFileSync(path.join(dir, file), "utf8").replace(/\r\n/g, "\n");
      const m = file.match(FILE);
      const heading = text.match(/^#[ \t]+ADR-(\d{4})[ \t]*:[ \t]*(.+)$/m);
      const status = field(text, "Status");
      return {
        file,
        number: m ? Number(m[1]) : Number(file.match(/^\d+/)[0]),
        validName: Boolean(m),
        headingNumber: heading ? Number(heading[1]) : null,
        title: heading ? heading[2].trim() : "",
        status,
        statusWord: status.split(/[\s;:,(]/)[0] || "",
        date: field(text, "Date"),
        supersedes: ids(field(text, "Supersedes")),
        supersededBy: ids((status.match(/superseded by.*/i) || [""])[0]),
        text
      };
    });
}

const INDEX_HEAD = "| ADR | Decision |\n| --- | --- |";

export function indexRows(indexText) {
  return [...String(indexText).matchAll(/^\|[ \t]*\[ADR-(\d{4})\]\(([^)]+)\)[ \t]*\|(.*)\|[ \t]*$/gm)].map((m) => ({ number: Number(m[1]), target: m[2], text: m[3].trim(), line: m[0] }));
}

export function checkAdrs(dir, { index = "README.md" } = {}) {
  const errors = [];
  const warnings = [];
  const adrs = readAdrs(dir);
  const byNumber = new Map();
  for (const a of adrs) {
    const at = a.file;
    if (!a.validName) errors.push(`${at}: name must be NNNN-short-title.md (four digits, lower-case kebab)`);
    if (byNumber.has(a.number)) errors.push(`${at}: number ${pad(a.number)} is also used by ${byNumber.get(a.number).file}; numbers are never reused`);
    else byNumber.set(a.number, a);
    if (a.headingNumber === null) errors.push(`${at}: first heading must be "# ${idOf(a.number)}: <title>"`);
    else if (a.headingNumber !== a.number) errors.push(`${at}: heading says ADR-${pad(a.headingNumber)} but the file is ${pad(a.number)}`);
    if (!STATUSES.includes(a.statusWord)) errors.push(`${at}: Status must start with one of ${STATUSES.join(", ")} (found "${a.status || "none"}")`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(a.date)) errors.push(`${at}: Date must be YYYY-MM-DD`);
  }
  for (const a of adrs) {
    for (const n of a.supersededBy) {
      const b = byNumber.get(n);
      if (!b) errors.push(`${a.file}: superseded by ${idOf(n)}, which does not exist`);
      else if (!b.supersedes.includes(a.number)) errors.push(`${b.file}: does not list ${idOf(a.number)} under Supersedes, but ${a.file} says it is superseded by ${idOf(n)}`);
    }
    for (const n of a.supersedes) {
      const b = byNumber.get(n);
      if (!b) errors.push(`${a.file}: supersedes ${idOf(n)}, which does not exist`);
      else if (!b.supersededBy.includes(a.number)) errors.push(`${b.file}: Status does not say "superseded by ${idOf(a.number)}", but ${a.file} supersedes it`);
    }
    if (a.statusWord === "Superseded" && !a.supersededBy.length) errors.push(`${a.file}: Status Superseded must name the ADR that replaces it`);
  }
  const numbers = [...byNumber.keys()].sort((x, y) => x - y);
  numbers.forEach((n, i) => {
    if (i && n !== numbers[i - 1] + 1) warnings.push(`numbers jump from ${pad(numbers[i - 1])} to ${pad(n)}; fine if a record was removed, but numbers are never reused`);
  });
  const indexFile = path.join(dir, index);
  if (index && fs.existsSync(indexFile)) {
    const rows = indexRows(fs.readFileSync(indexFile, "utf8"));
    const listed = new Map(rows.map((r) => [r.number, r]));
    for (const a of adrs) if (!listed.has(a.number)) errors.push(`${index}: ${idOf(a.number)} (${a.file}) is not in the index`);
    for (const r of rows) {
      const a = byNumber.get(r.number);
      if (!a) errors.push(`${index}: lists ${idOf(r.number)}, which has no file`);
      else if (r.target !== a.file) errors.push(`${index}: ${idOf(r.number)} links to ${r.target}, not ${a.file}`);
    }
    const order = rows.map((r) => r.number);
    if (order.some((n, i) => i && n < order[i - 1])) errors.push(`${index}: rows must be in number order`);
  } else if (index && adrs.length) warnings.push(`${index}: no index file in ${path.basename(dir)}`);
  return { errors, warnings, count: adrs.length };
}

function setStatus(text, status) {
  return /^[-*]?[ \t]*Status[ \t]*:/im.test(text) ? text.replace(/^([-*]?[ \t]*Status[ \t]*:[ \t]*).+$/im, `$1${status}`) : text.replace(/^(#[^\n]*\n)/, `$1\n- Status: ${status}\n`);
}

function addSupersedes(text, entry) {
  if (/^[-*]?[ \t]*Supersedes[ \t]*:/im.test(text)) return text.replace(/^([-*]?[ \t]*Supersedes[ \t]*:[ \t]*.+)$/im, `$1, ${entry}`);
  return text.replace(/^([-*]?[ \t]*Date[ \t]*:.*)$/im, `$1\n- Supersedes: ${entry}`);
}

function writeIndex(dir, index, adrs, { add, superseded } = {}) {
  const file = path.join(dir, index);
  let text = fs.existsSync(file) ? fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n") : `# Architecture Decision Records\n\nOne file per decision: \`NNNN-short-title.md\`, referenced as \`ADR-NNNN\`. Numbers are never reused. A decision that changes an earlier one adds a new record and marks the old one superseded.\n\n${INDEX_HEAD}\n`;
  if (!text.includes("| ADR |")) text = `${text.trimEnd()}\n\n${INDEX_HEAD}\n`;
  for (const s of superseded || []) {
    const row = indexRows(text).find((r) => r.number === s.number);
    if (row && !row.text.includes(idOf(s.by))) text = text.replace(row.line, row.line.replace(/[ \t]*\|[ \t]*$/, ` (${s.partly ? "partly " : ""}superseded by ${idOf(s.by)}) |`));
  }
  if (add) {
    const line = `| [${idOf(add.number)}](${add.file}) | ${add.title} |`;
    const rows = indexRows(text);
    const last = rows.at(-1);
    text = last ? text.replace(last.line, `${last.line}\n${line}`) : `${text.trimEnd()}\n${line}\n`;
  }
  fs.writeFileSync(file, text.endsWith("\n") ? text : `${text}\n`);
}

export function supersede(dir, oldNumber, newNumber, { partly = false, index = "README.md" } = {}) {
  const adrs = readAdrs(dir);
  const older = adrs.find((a) => a.number === oldNumber);
  const newer = adrs.find((a) => a.number === newNumber);
  if (!older) throw new Error(`${idOf(oldNumber)} does not exist`);
  if (!newer) throw new Error(`${idOf(newNumber)} does not exist`);
  if (oldNumber >= newNumber) throw new Error("a record can only be superseded by a later one");
  const link = `[${idOf(newNumber)}](${newer.file})`;
  if (!older.supersededBy.includes(newNumber)) {
    const status = partly ? `${older.status || "Accepted"}; partly superseded by ${link}` : `Superseded by ${link}`;
    fs.writeFileSync(path.join(dir, older.file), setStatus(older.text, status));
  }
  if (!newer.supersedes.includes(oldNumber)) fs.writeFileSync(path.join(dir, newer.file), addSupersedes(newer.text, `${partly ? "part of " : ""}${idOf(oldNumber)}`));
  if (index) writeIndex(dir, index, readAdrs(dir), { superseded: [{ number: oldNumber, by: newNumber, partly }] });
}

export function newAdr(dir, title, { status = "Proposed", supersedes = [], partly = false, index = "README.md", date = today() } = {}) {
  if (!title?.trim()) throw new Error('usage: mk adr new "<title>"');
  if (!STATUSES.slice(0, 2).includes(status)) throw new Error("--status must be Proposed or Accepted for a new record");
  fs.mkdirSync(dir, { recursive: true });
  const adrs = readAdrs(dir);
  for (const n of supersedes) if (!adrs.some((a) => a.number === n)) throw new Error(`${idOf(n)} does not exist`);
  const number = adrs.length ? Math.max(...adrs.map((a) => a.number)) + 1 : 1;
  const file = `${pad(number)}-${slugify(title)}.md`;
  const clean = title.trim().replace(/\s+/g, " ");
  fs.writeFileSync(
    path.join(dir, file),
    `# ${idOf(number)}: ${clean}\n\n- Status: ${status}\n- Date: ${date}\n\n## Context\n\nWhat forces the decision: the problem, constraints and options considered.\n\n## Decision\n\nWhat we will do.\n\n## Consequences\n\nWhat becomes easier or harder, and what follow-up work it creates.\n`
  );
  if (index) writeIndex(dir, index, adrs, { add: { number, file, title: clean } });
  for (const n of supersedes) supersede(dir, n, number, { partly, index });
  return { number, id: idOf(number), file: path.join(dir, file) };
}
