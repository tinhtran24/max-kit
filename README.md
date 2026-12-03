# max-kit

A control-plane kit for coding agents. It gives any project a small knowledgebase that tells every agent session what to read first, which rules apply, which commands are dangerous and what proves a task is done. You write it once; adapters render it for each agent runtime your team uses.

- **Evidence-based done.** One YAML file per feature with optional acceptance criteria; `max-kit verify` runs its commands and records real output and the commit verified; the check fails when something is `passing` without evidence and warns when files the feature `watch`es changed after the verified commit. A fresh-context `verifier` agent reviews high-risk features against their evidence.
- **Guards.** Session boot context, no push to protected branches, no edits on deploy branches, no hand-written migrations, no agent reads of `.env` and key files, confirmation for risky commands, an evidence reminder before the agent stops.
- **Secrets vault.** `mk secrets` keeps values encrypted with the key in the OS keychain; agents use a secret through `mk secrets run`, which injects it and redacts it from the output, and only after the user approves in their own terminal.
- **Skill packs.** Opt-in `mk-*` skills and agents (`packs` in the config), rendered for each runtime. Written once, bridged into each runtime's hook system.
- **Any stack.** Profiles (`generic`, `rails`, `laravel`, `node`, `django`, `go`) supply migration folders, generators, test commands and risky-command patterns. `max-kit detect` reads each app repo (Gemfile, composer.json, package.json and lockfiles, pyproject.toml, go.mod, compose files) and fills in the profile, test command, migration generator and container.
- **Any runtime.** Claude Code and Codex CLI are built in. Other runtimes are adapters: a folder in this repo, an npm package named `max-kit-adapter-*`, or a local module listed in the config. See [docs/adapters.md](docs/adapters.md).

Plan and roadmap: [docs/plan.md](docs/plan.md).

## Quick start

Requirements: Node.js 20+, git.

```sh
npx github:tinhtran24/max-kit init ~/shop-kb --project shop --id-prefix SHOP
cd ~/shop-kb
git clone <api-repo-url> api && echo /api/ >> .gitignore    # app checkouts live inside
npx max-kit detect --write
npm install
npm run check
npx max-kit install claude        # once per machine: plugin with hooks and the harness skill
```

Open Claude Code in `~/shop-kb` (or in an app repo inside it) and ask it to confirm the boot files it loaded.

To install the Claude Code plugin by hand:

```text
/plugin marketplace add tinhtran24/max-kit
/plugin install max-kit@max-kit
```

The hooks act only inside a folder that has `max-kit.config.json`, so the plugin never interferes with other workspaces.

### Codex CLI

Add `codex` to `targets` (or `init --targets claude,codex`) and run `npm run sync`. It writes `.codex/hooks.json` (hooks call `npx --no-install max-kit`, so run `npm install` first) and `.agents/skills/harness/`; Codex reads `AGENTS.md` itself. Open Codex in the knowledgebase and run `/hooks` to review and trust them: Codex does not run untrusted project hooks.

Codex hooks cannot ask the user, so risky commands are blocked with a reason by default. Set `guards.askFallback` to `"warn"` to let them run with a warning instead.

## Commands

Run inside a knowledgebase (`npm run <script>` wraps each one).

| Command | Does |
| --- | --- |
| `max-kit init [dir] --project <name> --id-prefix <ABC> [--profile <id>] [--targets claude,...] [--detect]` | Create a knowledgebase |
| `max-kit detect [--write]` | Detect each repo's stack, test command, migration generator and container; `--write` fills empty config fields only |
| `max-kit check` | Quality gate: harness lint, index, log, links, boot budget, generated files |
| `max-kit sync [--target a,b] [--dry-run] [--check]` | Render `AGENTS.md`, `CLAUDE.md` and each target's files |
| `max-kit new feature <ID> "<title>" <area> [trigger]` | New draft feature |
| `max-kit verify <ID> [--dry-run] [--allow-risky]` | Run the feature's verification commands in their repos, write the run file (commit, branch, redacted output) and mark it passing on success |
| `max-kit new run <ID[,ID]> <slug> [--repo <id>]` | New evidence file for manual protocols, with the repo's commit |
| `max-kit log <kind> "<title>" [note ...]` | Append to this month's log |
| `max-kit index` / `max-kit rollup` | Regenerate the feature index / log views |
| `max-kit update` | Refresh kit-owned files and re-render after upgrading the kit |
| `max-kit doctor` | Report setup problems |
| `mk secrets <command>` | Encrypted local vault: `set`/`rotate` from stdin, `search`, `compare`, `import-env`, `run --env VAR=REF -- <program>` with output redaction, user approvals for agents, `audit` (see `mk secrets help`) |
| `mk checks list` / `checks run <file...>` | The edit checks in `checks.onEdit`; the post-tool hook runs the same checks after every agent edit |
| `mk plan items [--markdown]` / `plan items --check --file f` | The plan items every plan must answer; check a plan text |
| `mk evidence add <ID> (--pr <url> \| --run <file> \| --url <url>)` | Add one evidence line to a feature; a PR is recorded with its merge and CI state |
| `mk pr-body from-plan [<plan>] [--out f]` / `pr-body check [--filled]` | Build the PR body from the plan and the feature's evidence; check its sections (and that they are filled) |
| `mk adr new "<title>" [--supersedes N] [--partly]` / `adr supersede` / `adr list` / `adr check` | Architecture decision records: numbering, template, index, supersede links both ways |
| `mk docs check [<id>]` | Docs gate for app repos: line budgets, ADR and link-table ids, relative links, routing tables; `mk check` runs it too |
| `mk skills lint` / `skills list` | Check skill packs; list packs |
| `max-kit adapters list` / `adapters show <id>` | Runtimes the kit can render for |
| `max-kit install <runtime>` | Register the kit with a runtime (Claude Code plugin) |
| `max-kit hook <event> --runtime <id>` | Hook entry point called by runtimes |

## Knowledgebase layout

```text
max-kit.config.json       project, repos, branches, profile, targets, guard extensions, budgets
AGENTS.md, CLAUDE.md      generated by sync; never edit by hand
knowledge/
  synthesis/              agent-boot.md, team-rules.md, recent-changes.md (generated)
  harness/                features/<ID>.yml, features-index.md (generated), runs/, verifiers/
  business/  raw/  incidents/  maintenance/  templates/
  log/                    YYYY-MM.md, index.md (generated)
```

App checkouts live inside the knowledgebase folder (listed in `.gitignore` and in `repos`), so one session sees both the rules and the code.

## Configuration

```json
{
  "project": "shop",
  "idPrefix": "SHOP",
  "profile": "generic",
  "repos": [{ "id": "api", "path": "api", "testCommand": "npm test", "migrationGenerator": "npx prisma migrate dev --name <name>" }],
  "targets": ["claude"],
  "adapters": [],
  "branches": { "protected": ["main", "develop"], "deploy": ["staging", "production"] },
  "guards": { "riskyCommands": { "extend": ["\\bsidekiq\\b"] }, "migrationPaths": { "extend": [] }, "disabled": [] },
  "harness": { "staleActiveDays": 30, "staleVerifiedDays": 120 },
  "boot": { "maxChars": 9000, "maxInstructionLines": 80 },
  "checks": {
    "onEdit": [
      { "id": "lint", "cwd": "api", "glob": "src/**/*.{js,ts}", "run": ["npx", "eslint", "{file}"] },
      { "id": "docs", "glob": "**/*.md", "exclude": "knowledge/log/**", "run": "node bin/check-docs.mjs" }
    ]
  }
}
```

### Edit checks

After every agent edit (Claude `Edit`/`Write`/`MultiEdit`/`NotebookEdit`, Codex `apply_patch`), the post-tool hook runs each check whose `glob` matches the edited file. `glob`, `exclude` and the file are relative to the check's `cwd`, which is relative to the knowledgebase root. `run` is an argv array (no shell) or a shell string; `{file}` is the absolute path and `{rel}` the path relative to `cwd` (also in `MK_FILE` and `MK_REL`).

- A failing check sends its redacted output back to the agent as a block, so the agent fixes the file before it does anything else.
- A check that cannot start, times out (`timeoutSec`, default 60) or runs past the edit's budget (`budgetSec`, default 240) adds a warning instead: the file is not verified, but nothing is blocked.
- `mk checks run <file...>` runs the same checks by hand or from a git hook. Turn the guard off with `"guards": { "disabled": ["checks"] }`.
- Keep each check to one file and a few seconds. Whole-project suites belong in `mk verify` and CI.

### Verification gates

```json
"harness": {
  "smoke": { "tags": ["ui", "auth", "permissions", "integration", "data-migration", "money"], "levels": ["endpoint", "golden_path", "e2e", "manual"] },
  "passingRequires": ["pr-merged", "ci-green"]
}
```

- Features carry `tags`. A feature with a tag in `smoke.tags` becomes `passing` only with a passed run at one of `smoke.levels` (default: endpoint, golden_path, e2e, manual). `mk verify` records the feature's `verification_level` in each run; `mk new run <ID> <slug> --level e2e` records a manual smoke run.
- `passingRequires` holds the feature at `active` until its evidence has a merged pull request (`pr-merged`) with green CI (`ci-green`). `mk evidence add <ID> --pr <url>` reads both with `gh` and writes a small run file; for other hosts pass `--merged yes|no --ci green|failing|pending|none` after checking.
- `mk evidence add` promotes the feature once every gate is met and it has a clean passed verification run; `mk check` fails a `passing` feature that skipped a gate.

### Plan first

`"plan": { "first": true }` (or `max-kit init --plan-first`) makes agents plan before they edit:

- `sync` merges `"permissions": { "defaultMode": "plan" }` into `.claude/settings.json`, keeping every other key, so Claude Code sessions open read-only until a person approves the plan. Turning the option off later leaves that key; remove it by hand.
- `AGENTS.md` gets a "Plan first" section with the items (runtimes without a plan mode follow it), and the session-start context repeats the rule.
- `plan.items` replaces the eight default items (task and sources, scope, data changes, where the logic lives, interfaces and permissions, rules and risks, verification, docs impact and open questions). Each item is a label or `{ "label", "ask" }`.
- `mk plan create` adds a `## Plan items` section; `mk plan validate` fails until every item is answered ("none" and the reason counts). `mk plan items --check --stdin` checks a plan written in chat or a PR body.

### PR body from the plan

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

### Docs gate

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

Full schema: [schemas/config.json](schemas/config.json).

## Developing max-kit

```sh
npm install
npm test                       # unit, guard and golden tests
UPDATE_GOLDEN=1 npm test       # accept intended changes to rendered files
npm run check                  # the kit's own harness (it dogfoods itself)
```

Hooks are guardrails, not a security boundary: an agent can still write and run its own script. The checks that matter also run in `max-kit check`, so put it in CI.
