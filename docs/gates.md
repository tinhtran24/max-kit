# Repository gates

Gates that keep an agent inside a repository's own rules while it works. Each is off until configured in `max-kit.config.json`; `mk doctor` validates the settings and `mk check` runs the docs and harness parts.

## Edit checks

After every agent edit (Claude `Edit`/`Write`/`MultiEdit`/`NotebookEdit`, Codex `apply_patch`), the post-tool hook runs each check whose `glob` matches the edited file. `glob`, `exclude` and the file are relative to the check's `cwd`, which is relative to the knowledgebase root. `run` is an argv array (no shell) or a shell string; `{file}` is the absolute path and `{rel}` the path relative to `cwd` (also in `MK_FILE` and `MK_REL`).

- A failing check sends its redacted output back to the agent as a block, so the agent fixes the file before it does anything else.
- A check that cannot start, times out (`timeoutSec`, default 60) or runs past the edit's budget (`budgetSec`, default 240) adds a warning instead: the file is not verified, but nothing is blocked.
- `mk checks run <file...>` runs the same checks by hand or from a git hook. Turn the guard off with `"guards": { "disabled": ["checks"] }`.
- Keep each check to one file and a few seconds. Whole-project suites belong in `mk verify` and CI.

## Verification gates

```json
"harness": {
  "smoke": { "tags": ["ui", "auth", "permissions", "integration", "data-migration", "money"], "levels": ["endpoint", "golden_path", "e2e", "manual"] },
  "passingRequires": ["pr-merged", "ci-green"]
}
```

- Features carry `tags`. A feature with a tag in `smoke.tags` becomes `passing` only with a passed run at one of `smoke.levels` (default: endpoint, golden_path, e2e, manual). `mk verify` records the feature's `verification_level` in each run; `mk new run <ID> <slug> --level e2e` records a manual smoke run.
- `passingRequires` holds the feature at `active` until its evidence has a merged pull request (`pr-merged`) with green CI (`ci-green`). `mk evidence add <ID> --pr <url>` reads both with `gh` and writes a small run file; for other hosts pass `--merged yes|no --ci green|failing|pending|none` after checking.
- `mk evidence add` promotes the feature once every gate is met and it has a clean passed verification run; `mk check` fails a `passing` feature that skipped a gate.

## Plan first

`"plan": { "first": true }` (or `max-kit init --plan-first`) makes agents plan before they edit:

- `sync` merges `"permissions": { "defaultMode": "plan" }` into `.claude/settings.json`, keeping every other key, so Claude Code sessions open read-only until a person approves the plan. Turning the option off later leaves that key; remove it by hand.
- `AGENTS.md` gets a "Plan first" section with the items (runtimes without a plan mode follow it), and the session-start context repeats the rule.
- `plan.items` replaces the eight default items (task and sources, scope, data changes, where the logic lives, interfaces and permissions, rules and risks, verification, docs impact and open questions). Each item is a label or `{ "label", "ask" }`.
- `mk plan create` adds a `## Plan items` section; `mk plan validate` fails until every item is answered ("none" and the reason counts). `mk plan items --check --stdin` checks a plan written in chat or a PR body.

## PR body from the plan

`mk pr-body from-plan` turns the approved plan into the PR description: one `##` section per entry in `prBody.sections`, each filled from the plan (`outcome`, `plan-items`, `item:<id>`, `phases`, `decisions`, `questions`, `issues`) and the feature's evidence (`verification`). A section with nothing to fill it gets a `<!-- fill in -->` marker; `mk pr-body check --filled` fails until those are written. Without `prBody`, the default contract applies (summary, delegation, decisions, deviations, evidence, checklist, human actions, plus Linked Issues and Ship Mode).

```json
"prBody": {
  "sections": [
    { "title": "Plan", "from": "plan-items" },
    { "title": "Verification", "from": "verification" },
    { "title": "Docs impact", "from": "item:impact" },
    { "title": "Decisions / for the reviewer", "from": "decisions" }
  ]
}
```

Hosts that cannot read a PR template from a file (set it as the repository's default description instead) can paste the output directly.

## Language of a repository

```json
"language": { "id": "api", "root": "api", "forbid": ["vietnamese"], "allow": ["bin/check-language.mjs"] }
```

`forbid` takes `vietnamese`, `cjk`, `cyrillic`, `greek`, `thai`, `arabic`, `hebrew` or `{ "pattern": "<regex>" }`; text is NFC-normalised and matched without case. `mk lang check` scans the repo's tracked files (git-ignored and binary files are skipped, `allow` files are exempt), `--commits base..HEAD` scans commit messages for CI, and `--message-file` checks one message. `mk githooks install` writes `.githooks/commit-msg` (it finds `max-kit` in the nearest `node_modules/.bin` or on `PATH`, and skips with a warning when neither exists) and sets `core.hooksPath` for that checkout; it will not replace another hooks folder or someone else's hook without `--force`. Commit the hook; each clone runs install once. For edits, add `{ "glob": "**/*", "cwd": "api", "run": ["npx", "--no-install", "max-kit", "lang", "check", "--id", "api", "{file}"] }` to `checks.onEdit`.

## Docs gate

`docs` (one entry, or a list with one entry per repo) keeps layered agent instructions honest. `mk docs check` and `mk check` run it:

```json
"docs": {
  "id": "api",
  "root": "api",
  "budgets": { "CLAUDE.md": 150, "*/CLAUDE.md": 200, ".claude/skills/*/SKILL.md": 150 },
  "adr": { "dir": "docs/adr" },
  "links": { "file": "docs/kb-links.md", "prefix": "KB", "forbidPaths": ["knowledge/(business|harness)/"] },
  "routing": "CLAUDE.md"
}
```

- `budgets`: maximum lines per file; an exact name wins over a glob.
- `adr`: every `ADR-NNNN` outside code spans names a file in `dir` (`pattern` changes the form), and the records pass `mk adr check`: `NNNN-short-title.md` names, a `# ADR-NNNN: Title` heading, a Status starting with Proposed, Accepted, Rejected, Deprecated or Superseded, a `YYYY-MM-DD` Date, "superseded by" and "Supersedes:" naming each other, and an index (`adr.index`, default `README.md`) that lists every record in order.
- `links`: every `KB:<id>` is a row of the link table, and no other text file holds a path matching `forbidPaths`, so moving the knowledgebase means editing one file.
- `relativeLinks` (default on): local Markdown links resolve.
- `routing`: in these files' tables, every path in backticks exists (placeholders with `...`, `<>` or `*` are skipped).
- Files ignored by git are skipped; `include`/`exclude` choose the Markdown files (default `**/*.md`).
- For feedback while editing, add `{ "glob": "**/*.md", "run": ["npx", "--no-install", "max-kit", "docs", "check", "api"] }` to `checks.onEdit`.


## Layered instructions

Agents load the root instruction file every session, so it stays short and routes to the rest. `mk layers init <repo-id | path> --areas backend,frontend` scaffolds that shape in an app repository, keeping any file that already exists (`--force` replaces, `--dry-run` shows):

- `CLAUDE.md`: one-line rules and a "Before you ... read ..." table; `AGENTS.md` points at it for Codex and other agents.
- `<area>/CLAUDE.md` with an `<area>/AGENTS.md` pointer, loaded only when working in that folder. Use links from the table, not `@` imports, which load eagerly.
- `.claude/skills/README.md`, the skills index, and `.agents/skills` as a symlink to `.claude/skills`.

`mk layers check [<repo>]` (every configured repo with a `CLAUDE.md` when no argument is given) fails on a missing or wrong `AGENTS.md` pointer for the root or any area, line budgets (`--root-lines` 150, `--area-lines` 200, `--skill-lines` 150), routing-table targets that do not exist, and repository skills whose name differs from the folder, that lack a description, are missing from the index or from `.agents/skills`. It warns on `@` imports, a missing routing table, and descriptions that do not say when to use the skill. `mk skills lint --local [<repo>]` runs the skills part alone.


## Gates in CI

Hooks guide the agent; CI is what blocks a merge. `mk gates run` runs every configured gate in one step: each docs entry (with its ADR check, and `mk layers check` when the entry sets `"layers": true`) and each language entry over the tracked files, plus the commit messages in `<base>..HEAD` with `--base`.

App repositories run their CI without the knowledgebase, so `mk ci emit <repo-id> --provider github|bitbucket --write` copies that repo's docs and language entries into `<repo>/.max-kit/gates.json` (roots made relative to the repo; regenerate it after changing the config). The CI step installs max-kit from its repository at `--ref` (default `main`; pin a commit) and runs `gates run --config .max-kit/gates.json --base <target>` with full git history.

- GitHub: `--write` also adds `.github/workflows/max-kit-gates.yml`; an existing file is kept unless `--force`.
- Bitbucket: the step is printed for `pipelines.pull-requests` in `bitbucket-pipelines.yml`, which max-kit never edits. It fetches the destination branch and uses it as the base.
- `mk ci emit kb` emits the same for the knowledgebase repository itself (`npm ci`, `max-kit check`, `max-kit gates run`).

A gate only blocks merges when the branch rule requires passing builds (GitHub branch protection, Bitbucket "Require passing builds").


## Recipes for repository rules

The `gates` pack (add `"gates"` to `packs`, then `mk sync`) holds recipes for rules that live in a repository's own tooling and plug into the gates above:

- `mk-size-limits`: class, method, parameter and complexity limits in the repository's linter (RuboCop, ESLint, Ruff, golangci-lint, PHPMD), on edit and in CI, changed only through a decision record.
- `mk-house-rules`: one small scanner for grep-able team rules (no comments, forbidden constructs, module boundaries, a service contract) with reasons and narrow exemptions.
- `mk-perf-budgets`: a budget per GET endpoint (p95 and query count), index coverage for searchable columns, and a perf gate on a large seeded dataset (Rails, Node, Django, Laravel, Go).

Full schema: [schemas/config.json](../schemas/config.json).
