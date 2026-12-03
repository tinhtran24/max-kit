---
features:
  - MK-CHECKS-001
date: 2026-12-03
result: passed
tier: high
repo: knowledgebase
commit: 6fb4c06
branch: feat/edit-checks
dirty: false
recorded_by: max-kit verify
covers:
  - AC1
  - AC2
  - AC3
  - AC4
---

# Run 2026-12-03: verify MK-CHECKS-001

Recorded by `max-kit verify`. Output is the last 60 lines of each command, with secrets redacted.

## Expected

test/checks.test.mjs passes with the full suite; the kit's own skills-lint edit check passes; doctor reports the check as configured.

## Commands

### 1. `npm test`

- Repo: knowledgebase
- Covers: AC1, AC2, AC3, AC4
- Exit: 0, 65.0s

```text
... 659 earlier line(s) omitted
✔ stop asks for evidence when a repo is dirty and no recent run exists (153.809792ms)
✔ the hook command fails open on a bad payload (71.611666ms)
✔ a fresh knowledgebase passes the full check (122.380292ms)
✔ init fills project values but keeps template placeholders (26.148208ms)
✔ passing without evidence is an error (46.814791ms)
✔ blocked needs a blocker, ids must match the prefix (123.47825ms)
✔ new feature and run, then evidence makes passing valid (66.089208ms)
✔ stale generated index and log are detected and fixed (17.059459ms)
✔ broken links and edited generated files fail the check (34.1685ms)
✔ boot budget and duplicated rules fail the check (29.33625ms)
✔ test/helpers.mjs (50.30725ms)
✔ transcripts are summarised as names and counts only (1.752417ms)
✔ one record per session; repeated errors nudge once with evidence ids (152.264958ms)
✔ guard hits are recorded and suggest a team rule after five (180.256458ms)
✔ recording can be turned off, and clear needs --yes (138.329917ms)
✔ journal create redacts, records context, and lists newest first (977.278917ms)
✔ journal refuses empty bodies and validate flags bad entries (555.3995ms)
✔ handoff reports repo, plan and harness state (823.198375ms)
✔ lang follows env, then prefs, then English; bad tags fall back with a reason (546.073916ms)
✔ pr-body check requires the contract sections; --loose skips traceability (194.127ms)
✔ transform renames, maps exact commands and reports the rest (7.175625ms)
✔ port --write copies into packs, drops owner notices and keeps third-party ones (69.249334ms)
✔ skills lint checks names, references, commands and forbidden names (16.364833ms)
✔ enabled packs render for claude and codex, with requires, and are pruned when disabled (81.008208ms)
✔ rename-skill moves the folder and rewrites references, slash commands and paths (4.503417ms)
✔ create scaffolds plan and phases, makes it current, and validates (512.613542ms)
✔ check moves phase status and progress; the table regenerates (777.617458ms)
✔ update completed warns about open items; close hides the plan from resolve (806.608166ms)
✔ resolve picks the branch's plan, reports ambiguity, and honours use (1016.396375ms)
✔ validate catches broken phase files (213.090125ms)
✔ completing a plan warns when its harness feature is not passing (260.511875ms)
✔ prefs resolve merges user and project, with jq-compatible JSON (355.371709ms)
✔ set reads stdin, never prints the value, and stores it encrypted (126.600375ms)
✔ literal values, duplicates and short values are refused (242.894583ms)
✔ get, search, list, annotate and rotate work on metadata only (421.406542ms)
✔ compare answers match or differs without printing values (227.293875ms)
✔ import-env plans without values, skips examples and existing refs (207.281375ms)
✔ run injects values for the user and redacts them in output (248.045584ms)
✔ an agent needs a user grant; once grants are used up (756.088458ms)
✔ reveal and delete are guarded; the audit log never holds values (315.060083ms)
✔ the secret-store choice is recorded per project or per user (375.473458ms)
✔ the secrets guard blocks agents from reading secret files (30.759666ms)
✔ passing verification records evidence and marks the feature passing (282.46325ms)
✔ a second verify on the same day gets its own run file (377.536291ms)
✔ failing verification records a failed run and demotes passing (226.267333ms)
✔ open unknowns or a dirty repo keep the feature from passing (315.601ms)
✔ risky commands need --allow-risky; manual features cannot be verified (231.685625ms)
✔ watched paths changing after the verified commit make evidence stale (357.885542ms)
✔ the newest same-day run decides freshness, not file-name order (374.045875ms)
✔ evidence naming a commit that does not exist is reported (211.006875ms)
✔ acceptance criteria must be covered and covers must exist (98.876541ms)
✔ redaction covers common secret shapes (0.193ms)
ℹ tests 280
ℹ suites 11
ℹ pass 280
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 64801.227708
```

### 2. `node bin/max-kit.mjs checks run packs/workflow/pack.json`

- Repo: knowledgebase
- Covers: AC4
- Exit: 0, 0.7s

```text
pass     skills-lint packs/workflow/pack.json (663 ms)
```

### 3. `node bin/max-kit.mjs doctor`

- Repo: knowledgebase
- Covers: AC4
- Exit: 0, 0.2s

```text
max-kit 0.1.0
  ok    node 24.15.0
  ok    knowledgebase /Users/trantinh/max-kit
  ok    config valid (profile generic)
  ok    git repository
  ok    dependencies installed
  ok    1 edit check(s) configured
  ok    target claude: claude CLI found
  ok    generated files up to date

all good
```

## Result

All commands exited 0.
