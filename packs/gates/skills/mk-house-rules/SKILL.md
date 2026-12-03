---
name: mk-house-rules
description: "Turn a team's grep-able rules (no comments in code, no default scopes, no reads across module boundaries, a service contract) into one small scanner that runs on every edit and in CI, with reasons and narrow exemptions. Use when a rule keeps being broken in review, when the linter has no rule for it, or when adding or changing a house rule."
when_to_use: "Invoke when a recurring review comment should become a machine check."
category: quality
keywords: [house-rules, conventions, lint, scanner, architecture, boundaries, gates]
metadata:
  author: max-kit
  version: "1.0.0"
---

# House rules

A house rule is a team rule the standard linter cannot express. Each one prevents a bug
or a review argument that already happened. Write it down once as code, so neither people
nor agents have to remember it.

## 1. Only rules that can be checked by text

Good candidates are rules a regular expression or a small parser decides without false
alarms:

- no comments in code except magic ones (shebang, encoding, linter directives);
- a forbidden construct (`default_scope`, `console.log`, `any`, raw SQL outside one folder);
- a module boundary: code in area A must not reference area B's models, only B's queries;
- a contract: every service has one public `call`, lives in `services/<area>/<verb>_<noun>`;
- identifiers and user-facing strings in one language (use `mk lang check` for scripts).

Rules that need judgment (a transaction around multi-table writes, a thin controller) stay
in review and exemplar code. Do not encode a rule that produces false positives: people
learn to ignore the whole scanner.

## 2. Shape of the scanner

One file per repository, for example `bin/house_rules` (Ruby, Node or Python, whatever the
repository already runs), following [references/scanner.md](references/scanner.md):

- input: file paths (from the edit hook) or no arguments (all tracked source files);
- each rule: an id, the paths it applies to, the check, and a one-line message that says
  what to do instead;
- exemptions: a short allow-list with a reason per entry, never a blanket disable;
- output: `path:line rule-id message`, exit 1 on any violation.

## 3. Wire it in

1. Edit hook: add `{ "id": "house-rules", "cwd": "<repo>", "glob": "<source globs>",
   "run": ["bin/house_rules", "{rel}"] }` to `checks.onEdit` and confirm with
   `mk checks run <file>`.
2. CI: run `bin/house_rules` with no arguments in the same step as the linter.
3. Record it: `mk adr new "House rules are machine-checked"` lists the rules and why each
   exists (link the incident or decision behind it).

## 4. Adding or changing a rule

1. Write the rule with a failing example and a passing example as tests of the scanner.
2. Run it on the whole repository; fix or exempt (with a reason) every hit in the same
   change, so the rule lands green.
3. Add the rule to the decision record. Removing or weakening a rule needs a new record.

Never skip or disable a house rule to get green. If the rule is wrong, change the rule in
its own change.

## Done

- The scanner runs on edit and in CI, and fails with a message that says what to do.
- Every exemption has a reason; every rule has a test and a line in the decision record.
