---
features:
  - MK-PORT-009
date: 2026-12-03
result: passed
tier: low
repo: knowledgebase
commit: 0959ede
branch: feat/orchestrate
dirty: false
recorded_by: max-kit verify
covers:
  - AC1
---

# Run 2026-12-03: verify MK-PORT-009

Recorded by `max-kit verify`. Output is the last 60 lines of each command, with secrets redacted.

## Expected

All tests pass; check passed with forbidden patterns active.

## Commands

### 1. `npm test`

- Repo: knowledgebase
- Exit: 0, 65.7s

```text
... 660 earlier line(s) omitted
✔ the hook command fails open on a bad payload (71.142167ms)
✔ a fresh knowledgebase passes the full check (101.604208ms)
✔ init fills project values but keeps template placeholders (89.516041ms)
✔ passing without evidence is an error (20.100584ms)
✔ blocked needs a blocker, ids must match the prefix (22.357458ms)
✔ new feature and run, then evidence makes passing valid (97.463166ms)
✔ stale generated index and log are detected and fixed (42.22475ms)
✔ broken links and edited generated files fail the check (37.855458ms)
✔ boot budget and duplicated rules fail the check (46.600625ms)
✔ test/helpers.mjs (56.813834ms)
✔ transcripts are summarised as names and counts only (2.160667ms)
✔ one record per session; repeated errors nudge once with evidence ids (182.449125ms)
✔ guard hits are recorded and suggest a team rule after five (216.625208ms)
✔ recording can be turned off, and clear needs --yes (167.634792ms)
✔ journal create redacts, records context, and lists newest first (1024.993917ms)
✔ journal refuses empty bodies and validate flags bad entries (529.990958ms)
✔ handoff reports repo, plan and harness state (932.768333ms)
✔ lang follows env, then prefs, then English; bad tags fall back with a reason (497.258292ms)
✔ pr-body check requires the contract sections; --loose skips traceability (197.312209ms)
✔ transform renames, maps exact commands and reports the rest (2.112042ms)
✔ port --write copies into packs, drops owner notices and keeps third-party ones (76.255958ms)
✔ skills lint checks names, references, commands and forbidden names (14.028541ms)
✔ enabled packs render for claude and codex, with requires, and are pruned when disabled (86.930416ms)
✔ rename-skill moves the folder and rewrites references, slash commands and paths (4.327417ms)
✔ orchestrate is ported, nothing is planned, and no skill points at the removed engine (427.718042ms)
✔ create scaffolds plan and phases, makes it current, and validates (453.984666ms)
✔ check moves phase status and progress; the table regenerates (715.727375ms)
✔ update completed warns about open items; close hides the plan from resolve (891.945833ms)
✔ resolve picks the branch's plan, reports ambiguity, and honours use (1155.315375ms)
✔ validate catches broken phase files (345.359709ms)
✔ completing a plan warns when its harness feature is not passing (331.455375ms)
✔ prefs resolve merges user and project, with jq-compatible JSON (374.731458ms)
✔ set reads stdin, never prints the value, and stores it encrypted (82.177209ms)
✔ literal values, duplicates and short values are refused (191.737625ms)
✔ get, search, list, annotate and rotate work on metadata only (377.983542ms)
✔ compare answers match or differs without printing values (265.227916ms)
✔ import-env plans without values, skips examples and existing refs (251.8235ms)
✔ run injects values for the user and redacts them in output (258.824125ms)
✔ an agent needs a user grant; once grants are used up (819.488208ms)
✔ reveal and delete are guarded; the audit log never holds values (347.405ms)
✔ the secret-store choice is recorded per project or per user (426.198375ms)
✔ the secrets guard blocks agents from reading secret files (15.961875ms)
✔ passing verification records evidence and marks the feature passing (267.454375ms)
✔ a second verify on the same day gets its own run file (315.328875ms)
✔ failing verification records a failed run and demotes passing (292.481292ms)
✔ open unknowns or a dirty repo keep the feature from passing (373.927458ms)
✔ risky commands need --allow-risky; manual features cannot be verified (220.613208ms)
✔ watched paths changing after the verified commit make evidence stale (471.422333ms)
✔ the newest same-day run decides freshness, not file-name order (380.996583ms)
✔ evidence naming a commit that does not exist is reported (191.081333ms)
✔ acceptance criteria must be covered and covers must exist (88.42725ms)
✔ redaction covers common secret shapes (0.20575ms)
ℹ tests 281
ℹ suites 11
ℹ pass 281
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 65473.100459
```

### 2. `npm run check`

- Repo: knowledgebase
- Covers: AC1
- Exit: 0, 1.2s

```text

> max-kit@0.1.0 check
> node bin/max-kit.mjs check

  106 skill(s) in core and 13 pack(s)
skills lint: passed
  19 feature(s)
harness lint: passed
  16 passing feature(s) with a resolvable evidence commit
evidence freshness: passed with 3 warning(s)
feature index: passed
log rollup: passed
  74 markdown file(s)
links: passed
  boot context 3236/9000 chars
boot budget: passed
generated files: passed

check passed

  warn: features/MK-PORT-002.yml: watched paths changed since the verified commit eaed295 (packs/workflow/skills/mk-atoz/SKILL.md, packs/workflow/skills/mk-atoz/references/autonomous-orchestration.md, packs/workflow/skills/mk-research-prompt/SKILL.md and 1 more); run npm run verify -- MK-PORT-002
  warn: features/MK-PORT-003.yml: watched paths changed since the verified commit 5b2dd51 (packs/continuity/skills/mk-codex-goal/SKILL.md, packs/continuity/skills/mk-goal-warmup/SKILL.md, packs/continuity/skills/mk-handoff/SKILL.md and 3 more); run npm run verify -- MK-PORT-003
  warn: features/MK-PORT-004.yml: watched paths changed since the verified commit 5b2dd51 (packs/delivery/skills/mk-vibe/SKILL.md); run npm run verify -- MK-PORT-004
```

## Result

All commands exited 0.
