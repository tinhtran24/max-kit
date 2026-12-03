---
features:
  - MK-PLAN-001
date: 2026-12-03
result: passed
tier: high
repo: knowledgebase
commit: 557644d
branch: feat/plan-first
dirty: false
recorded_by: max-kit verify
covers:
  - AC1
  - AC2
  - AC3
  - AC4
---

# Run 2026-12-03: verify MK-PLAN-001

Recorded by `max-kit verify`. Output is the last 60 lines of each command, with secrets redacted.

## Expected

test/plan-first.test.mjs passes with the full suite.

## Commands

### 1. `npm test`

- Repo: knowledgebase
- Covers: AC1, AC2, AC3, AC4
- Exit: 0, 64.7s

```text
... 676 earlier line(s) omitted
✔ broken links and edited generated files fail the check (21.942791ms)
✔ boot budget and duplicated rules fail the check (26.79675ms)
✔ test/helpers.mjs (52.036209ms)
✔ transcripts are summarised as names and counts only (3.801833ms)
✔ one record per session; repeated errors nudge once with evidence ids (141.9885ms)
✔ guard hits are recorded and suggest a team rule after five (179.190625ms)
✔ recording can be turned off, and clear needs --yes (166.146417ms)
✔ journal create redacts, records context, and lists newest first (867.881166ms)
✔ journal refuses empty bodies and validate flags bad entries (455.9425ms)
✔ handoff reports repo, plan and harness state (676.121708ms)
✔ lang follows env, then prefs, then English; bad tags fall back with a reason (425.128833ms)
✔ pr-body check requires the contract sections; --loose skips traceability (186.90075ms)
✔ transform renames, maps exact commands and reports the rest (2.01025ms)
✔ port --write copies into packs, drops owner notices and keeps third-party ones (66.792084ms)
✔ skills lint checks names, references, commands and forbidden names (9.847292ms)
✔ enabled packs render for claude and codex, with requires, and are pruned when disabled (82.777583ms)
✔ rename-skill moves the folder and rewrites references, slash commands and paths (9.938625ms)
✔ orchestrate is ported, nothing is planned, and no skill points at the removed engine (105.187542ms)
✔ checkItems accepts headings, bold labels and none; rejects missing, empty and placeholders (1.984625ms)
✔ an answer stops at the next heading, so later sections cannot fill an empty item (0.121333ms)
✔ the template lists every item and fails the check until answered (3.471334ms)
✔ plan first renders plan mode for Claude without losing other settings, the AGENTS.md rule and boot text (73.229708ms)
✔ invalid JSON in settings is reported, not overwritten (53.4585ms)
✔ without plan first nothing changes (15.797583ms)
✔ mk plan create prefills the items and validate enforces them; items --check reads a file (182.781417ms)
✔ create scaffolds plan and phases, makes it current, and validates (343.823ms)
✔ check moves phase status and progress; the table regenerates (616.251917ms)
✔ update completed warns about open items; close hides the plan from resolve (632.469041ms)
✔ resolve picks the branch's plan, reports ambiguity, and honours use (917.123208ms)
✔ validate catches broken phase files (219.923458ms)
✔ completing a plan warns when its harness feature is not passing (242.3545ms)
✔ prefs resolve merges user and project, with jq-compatible JSON (335.9105ms)
✔ set reads stdin, never prints the value, and stores it encrypted (70.763209ms)
✔ literal values, duplicates and short values are refused (182.076958ms)
✔ get, search, list, annotate and rotate work on metadata only (346.2185ms)
✔ compare answers match or differs without printing values (180.411791ms)
✔ import-env plans without values, skips examples and existing refs (157.943833ms)
✔ run injects values for the user and redacts them in output (187.336083ms)
✔ an agent needs a user grant; once grants are used up (660.231292ms)
✔ reveal and delete are guarded; the audit log never holds values (315.126583ms)
✔ the secret-store choice is recorded per project or per user (326.000917ms)
✔ the secrets guard blocks agents from reading secret files (19.970625ms)
✔ passing verification records evidence and marks the feature passing (228.345292ms)
✔ a second verify on the same day gets its own run file (278.088125ms)
✔ failing verification records a failed run and demotes passing (173.88475ms)
✔ open unknowns or a dirty repo keep the feature from passing (255.809625ms)
✔ risky commands need --allow-risky; manual features cannot be verified (162.323375ms)
✔ watched paths changing after the verified commit make evidence stale (312.970917ms)
✔ the newest same-day run decides freshness, not file-name order (316.220375ms)
✔ evidence naming a commit that does not exist is reported (177.692875ms)
✔ acceptance criteria must be covered and covers must exist (83.60175ms)
✔ redaction covers common secret shapes (0.186375ms)
ℹ tests 297
ℹ suites 11
ℹ pass 297
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 64509.826084
```

## Result

All commands exited 0.
