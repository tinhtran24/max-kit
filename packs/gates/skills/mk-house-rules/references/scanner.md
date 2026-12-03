# House rules scanner

A minimal scanner in Node; the same shape works in Ruby or Python. Keep it dependency-free
so the edit hook stays fast (well under a second per file).

```js
#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const RULES = [
  {
    id: "no-comments",
    files: /\.(js|jsx|ts|tsx)$/,
    test: (line) => /^\s*\/\/(?!\s*(eslint|@ts-|prettier))/.test(line),
    message: "no comments in code: put the why in the PR description or a decision record"
  },
  {
    id: "no-console",
    files: /^src\/.*\.(js|ts)x?$/,
    test: (line) => /\bconsole\.(log|debug)\(/.test(line),
    message: "use the logger, not console"
  },
  {
    id: "area-boundary",
    files: /^src\/billing\//,
    test: (line) => /from ["']\.\.\/orders\/models\//.test(line),
    message: "billing reads orders through src/orders/queries, not its models"
  }
];

const EXEMPT = new Map([
  ["scripts/seed.js:no-console", "seed output is meant for the console"]
]);

const files = process.argv.length > 2
  ? process.argv.slice(2)
  : execFileSync("git", ["ls-files"], { encoding: "utf8" }).split("\n").filter(Boolean);

let bad = 0;
for (const file of files) {
  const rules = RULES.filter((r) => r.files.test(file) && !EXEMPT.has(`${file}:${r.id}`));
  if (!rules.length) continue;
  readFileSync(file, "utf8").split("\n").forEach((line, i) => {
    for (const r of rules) if (r.test(line)) { bad++; console.error(`${file}:${i + 1} ${r.id} ${r.message}`); }
  });
}
process.exit(bad ? 1 : 0);
```

## Rule ideas by stack

| Stack | Rule | Check |
| --- | --- | --- |
| Rails | no `default_scope` | `/\bdefault_scope\b/` in `app/models` |
| Rails | no reads across capability areas | in `app/**/a/`, `/\bB::[A-Z]\w*\b/` where `app/models/b/<name>.rb` exists, except `B::*Query` |
| Rails | service contract | files in `app/services/` define exactly one public method, `call` |
| Rails | app timezone | `/\b(Date\.today|Time\.now)\b/` outside `spec/` |
| Node | no default exports in `src/` | `/^export default /` |
| Node | API calls only through the client layer | `/\bfetch\(/` outside `src/api/` |
| Python | no bare `except:` | `/^\s*except\s*:/` |
| Python | settings only through the config module | `/os\.environ\[/` outside `config/` |
| Go | no `panic` in handlers | `/\bpanic\(/` in `internal/http/` |
| Any | no secrets in source | leave to `mk secrets` and the secret scanner, not a house rule |

## Testing the scanner

Keep a fixture folder with one failing and one passing file per rule and a test that runs
the scanner on each; a rule without a failing example is not proven to fire.
