---
features:
  - MK-DOCS-001
date: 2026-12-03
result: passed
tier: high
repo: knowledgebase
commit: 7b9292f
branch: feat/docs-check
dirty: false
recorded_by: max-kit verify
covers:
  - AC1
  - AC2
  - AC3
---

# Run 2026-12-03: verify MK-DOCS-001

Recorded by `max-kit verify`. Output is the last 60 lines of each command, with secrets redacted.

## Expected

test/docs.test.mjs passes with the full suite; the kit's own docs entry passes.

## Commands

### 1. `npm test`

- Repo: knowledgebase
- Covers: AC1, AC2, AC3
- Exit: 0, 65.1s

```text
... 669 earlier line(s) omitted
✔ the hook command fails open on a bad payload (61.455709ms)
✔ a fresh knowledgebase passes the full check (57.424292ms)
✔ init fills project values but keeps template placeholders (14.291125ms)
✔ passing without evidence is an error (17.6855ms)
✔ blocked needs a blocker, ids must match the prefix (14.430084ms)
✔ new feature and run, then evidence makes passing valid (29.435833ms)
✔ stale generated index and log are detected and fixed (17.373834ms)
✔ broken links and edited generated files fail the check (17.146208ms)
✔ boot budget and duplicated rules fail the check (25.333667ms)
✔ test/helpers.mjs (51.484666ms)
✔ transcripts are summarised as names and counts only (2.332375ms)
✔ one record per session; repeated errors nudge once with evidence ids (131.683958ms)
✔ guard hits are recorded and suggest a team rule after five (166.58875ms)
✔ recording can be turned off, and clear needs --yes (127.207125ms)
✔ journal create redacts, records context, and lists newest first (775.463125ms)
✔ journal refuses empty bodies and validate flags bad entries (466.809166ms)
✔ handoff reports repo, plan and harness state (691.442875ms)
✔ lang follows env, then prefs, then English; bad tags fall back with a reason (341.860833ms)
✔ pr-body check requires the contract sections; --loose skips traceability (180.815375ms)
✔ transform renames, maps exact commands and reports the rest (1.898541ms)
✔ port --write copies into packs, drops owner notices and keeps third-party ones (66.381083ms)
✔ skills lint checks names, references, commands and forbidden names (11.889333ms)
✔ enabled packs render for claude and codex, with requires, and are pruned when disabled (70.672375ms)
✔ rename-skill moves the folder and rewrites references, slash commands and paths (41.553917ms)
✔ orchestrate is ported, nothing is planned, and no skill points at the removed engine (324.605959ms)
✔ create scaffolds plan and phases, makes it current, and validates (341.839291ms)
✔ check moves phase status and progress; the table regenerates (731.933083ms)
✔ update completed warns about open items; close hides the plan from resolve (638.089167ms)
✔ resolve picks the branch's plan, reports ambiguity, and honours use (1084.444ms)
✔ validate catches broken phase files (258.536125ms)
✔ completing a plan warns when its harness feature is not passing (243.891875ms)
✔ prefs resolve merges user and project, with jq-compatible JSON (334.183167ms)
✔ set reads stdin, never prints the value, and stores it encrypted (65.615042ms)
✔ literal values, duplicates and short values are refused (170.955333ms)
✔ get, search, list, annotate and rotate work on metadata only (377.306292ms)
✔ compare answers match or differs without printing values (204.720417ms)
✔ import-env plans without values, skips examples and existing refs (167.006667ms)
✔ run injects values for the user and redacts them in output (169.533917ms)
✔ an agent needs a user grant; once grants are used up (721.343709ms)
✔ reveal and delete are guarded; the audit log never holds values (361.847792ms)
✔ the secret-store choice is recorded per project or per user (408.859542ms)
✔ the secrets guard blocks agents from reading secret files (14.396625ms)
✔ passing verification records evidence and marks the feature passing (256.495625ms)
✔ a second verify on the same day gets its own run file (309.307084ms)
✔ failing verification records a failed run and demotes passing (167.718542ms)
✔ open unknowns or a dirty repo keep the feature from passing (248.603292ms)
✔ risky commands need --allow-risky; manual features cannot be verified (151.866583ms)
✔ watched paths changing after the verified commit make evidence stale (400.340458ms)
✔ the newest same-day run decides freshness, not file-name order (365.5515ms)
✔ evidence naming a commit that does not exist is reported (227.98525ms)
✔ acceptance criteria must be covered and covers must exist (107.791625ms)
✔ redaction covers common secret shapes (0.19225ms)
ℹ tests 290
ℹ suites 11
ℹ pass 290
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 64869.795375
```

### 2. `node bin/max-kit.mjs docs check`

- Repo: knowledgebase
- Covers: AC3
- Exit: 0, 0.1s

```text
docs check (kit): passed
```

## Result

All commands exited 0.
