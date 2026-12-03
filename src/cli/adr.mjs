import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "./args.mjs";
import { findRoot, loadConfig } from "../core/config.mjs";
import { checkAdrs, newAdr, readAdrs, supersede } from "../core/adr.mjs";

const USAGE = `usage: mk adr <command> [--dir <path> | --docs <id>]

  new "<title>" [--status Proposed|Accepted] [--supersedes N[,N]] [--partly]
                          next number, NNNN-<slug>.md from the template, a row in the index;
                          --supersedes marks the older records and links both ways
  supersede <old> <new> [--partly]
                          link two existing records both ways and note it in the index
  list [--json]           number, status, date and title
  check                   names, headings, status, date, supersede links both ways, index in sync

The folder is --dir, else the adr.dir of the docs entry (--docs <id> when there are several),
else docs/adr under the current folder. mk docs check runs the same check for docs entries with adr.`;

function target(o) {
  if (o.options.dir) return { dir: path.resolve(o.options.dir), index: "README.md" };
  const root = findRoot();
  if (root) {
    const specs = loadConfig(root).docs.filter((d) => d.adr && (!o.options.docs || d.id === o.options.docs));
    if (o.options.docs && !specs.length) throw new Error(`no docs entry "${o.options.docs}" with adr`);
    if (specs.length > 1) throw new Error(`several docs entries have adr (${specs.map((s) => s.id).join(", ")}); pass --docs <id>`);
    if (specs.length) return { dir: path.resolve(root, specs[0].root, specs[0].adr.dir), index: specs[0].adr.index };
  }
  return { dir: path.resolve("docs/adr"), index: "README.md" };
}

const num = (v) => {
  const n = Number(String(v).replace(/^ADR-/i, ""));
  if (!Number.isInteger(n) || n < 1) throw new Error(`"${v}" is not an ADR number`);
  return n;
};

export default async function adr(argv) {
  const [sub, ...rest] = argv;
  const o = parseArgs(rest, { flags: ["json", "partly"], options: ["dir", "docs", "status", "supersedes"] });
  if (!["new", "supersede", "list", "check"].includes(sub)) {
    console.log(USAGE);
    return sub ? 2 : 0;
  }
  const { dir, index } = target(o);
  const rel = path.relative(process.cwd(), dir) || ".";
  if (sub === "new") {
    const supersedes = o.options.supersedes ? o.options.supersedes.split(",").map(num) : [];
    const out = newAdr(dir, o._.join(" "), { status: o.options.status || "Proposed", supersedes, partly: o.flags.partly, index });
    console.log(o.flags.json ? JSON.stringify(out) : `wrote ${path.relative(process.cwd(), out.file)} (${out.id}); fill Context, Decision and Consequences`);
    return 0;
  }
  if (sub === "supersede") {
    if (o._.length !== 2) throw new Error("usage: mk adr supersede <old> <new> [--partly]");
    supersede(dir, num(o._[0]), num(o._[1]), { partly: o.flags.partly, index });
    console.log(`linked ADR-${String(num(o._[0])).padStart(4, "0")} → ADR-${String(num(o._[1])).padStart(4, "0")}${o.flags.partly ? " (partly)" : ""}`);
    return 0;
  }
  if (!fs.existsSync(dir)) {
    console.log(`no ADR folder at ${rel}`);
    return sub === "check" ? 1 : 0;
  }
  if (sub === "list") {
    const list = readAdrs(dir).map(({ number, file, title, status, statusWord, date }) => ({ number, file, title, status, statusWord, date }));
    if (o.flags.json) console.log(JSON.stringify(list, null, 2));
    else for (const a of list) console.log(`ADR-${String(a.number).padStart(4, "0")}  ${(a.statusWord || "?").padEnd(11)} ${a.date.padEnd(10)}  ${a.title}`);
    return 0;
  }
  const r = checkAdrs(dir, { index });
  for (const w of r.warnings) console.warn(`  warn: ${w}`);
  for (const e of r.errors) console.error(`  error: ${e}`);
  console.log(`adr check (${rel}): ${r.errors.length ? `failed (${r.errors.length} error(s))` : "passed"}, ${r.count} record(s)`);
  return r.errors.length ? 1 : 0;
}
