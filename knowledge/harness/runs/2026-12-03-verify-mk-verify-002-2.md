---
features:
  - MK-VERIFY-002
date: 2026-12-03
result: passed
tier: high
level: contract
repo: knowledgebase
commit: 6d09867
branch: feat/plan-first
dirty: false
recorded_by: max-kit verify
covers:
  - AC1
  - AC2
  - AC3
  - AC4
---

# Run 2026-12-03: verify MK-VERIFY-002

Recorded by `max-kit verify`. Output is the last 60 lines of each command, with secrets redacted.

## Expected

test/gates.test.mjs passes with the full suite.

## Commands

### 1. `npm test`

- Repo: knowledgebase
- Covers: AC1, AC2, AC3, AC4
- Exit: 0, 65.6s

```text
... 684 earlier line(s) omitted
✔ broken links and edited generated files fail the check (16.596208ms)
✔ boot budget and duplicated rules fail the check (27.52425ms)
✔ test/helpers.mjs (68.727334ms)
✔ transcripts are summarised as names and counts only (2.35375ms)
✔ one record per session; repeated errors nudge once with evidence ids (155.519459ms)
✔ guard hits are recorded and suggest a team rule after five (197.344958ms)
✔ recording can be turned off, and clear needs --yes (182.280542ms)
✔ journal create redacts, records context, and lists newest first (847.546375ms)
✔ journal refuses empty bodies and validate flags bad entries (472.266167ms)
✔ handoff reports repo, plan and harness state (794.855333ms)
✔ lang follows env, then prefs, then English; bad tags fall back with a reason (477.018125ms)
✔ pr-body check requires the contract sections; --loose skips traceability (172.650959ms)
✔ transform renames, maps exact commands and reports the rest (6.407125ms)
✔ port --write copies into packs, drops owner notices and keeps third-party ones (58.628959ms)
✔ skills lint checks names, references, commands and forbidden names (18.586625ms)
✔ enabled packs render for claude and codex, with requires, and are pruned when disabled (47.171375ms)
✔ rename-skill moves the folder and rewrites references, slash commands and paths (7.108041ms)
✔ orchestrate is ported, nothing is planned, and no skill points at the removed engine (350.549625ms)
✔ checkItems accepts headings, bold labels and none; rejects missing, empty and placeholders (2.392625ms)
✔ an answer stops at the next heading, so later sections cannot fill an empty item (0.118125ms)
✔ the template lists every item and fails the check until answered (1.120875ms)
✔ plan first renders plan mode for Claude without losing other settings, the AGENTS.md rule and boot text (47.50925ms)
✔ invalid JSON in settings is reported, not overwritten (14.77125ms)
✔ without plan first nothing changes (13.346208ms)
✔ mk plan create prefills the items and validate enforces them; items --check reads a file (148.184042ms)
✔ create scaffolds plan and phases, makes it current, and validates (329.428667ms)
✔ check moves phase status and progress; the table regenerates (785.103458ms)
✔ update completed warns about open items; close hides the plan from resolve (744.093042ms)
✔ resolve picks the branch's plan, reports ambiguity, and honours use (1076.290291ms)
✔ validate catches broken phase files (225.289583ms)
✔ completing a plan warns when its harness feature is not passing (252.243625ms)
✔ prefs resolve merges user and project, with jq-compatible JSON (528.425041ms)
✔ set reads stdin, never prints the value, and stores it encrypted (83.538292ms)
✔ literal values, duplicates and short values are refused (233.499666ms)
✔ get, search, list, annotate and rotate work on metadata only (518.043916ms)
✔ compare answers match or differs without printing values (313.091084ms)
✔ import-env plans without values, skips examples and existing refs (216.673ms)
✔ run injects values for the user and redacts them in output (267.629417ms)
✔ an agent needs a user grant; once grants are used up (1066.77475ms)
✔ reveal and delete are guarded; the audit log never holds values (375.328917ms)
✔ the secret-store choice is recorded per project or per user (365.434042ms)
✔ the secrets guard blocks agents from reading secret files (35.205917ms)
✔ passing verification records evidence and marks the feature passing (262.956625ms)
✔ a second verify on the same day gets its own run file (337.429917ms)
✔ failing verification records a failed run and demotes passing (183.989583ms)
✔ open unknowns or a dirty repo keep the feature from passing (343.411625ms)
✔ risky commands need --allow-risky; manual features cannot be verified (197.014292ms)
✔ watched paths changing after the verified commit make evidence stale (383.676833ms)
✔ the newest same-day run decides freshness, not file-name order (433.177833ms)
✔ evidence naming a commit that does not exist is reported (233.8195ms)
✔ acceptance criteria must be covered and covers must exist (171.324333ms)
✔ redaction covers common secret shapes (0.181875ms)
ℹ tests 305
ℹ suites 11
ℹ pass 305
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 65427.047583
```

## Result

All commands exited 0.
