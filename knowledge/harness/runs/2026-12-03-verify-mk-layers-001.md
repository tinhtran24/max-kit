---
features:
  - MK-LAYERS-001
date: 2026-12-03
result: passed
tier: low
level: contract
repo: knowledgebase
commit: "9585620"
branch: feat/layers
dirty: false
recorded_by: max-kit verify
covers:
  - AC1
  - AC2
  - AC3
  - AC4
---

# Run 2026-12-03: verify MK-LAYERS-001

Recorded by `max-kit verify`. Output is the last 60 lines of each command, with secrets redacted.

## Expected

test/layers.test.mjs passes with the full suite.

## Commands

### 1. `npm test`

- Repo: knowledgebase
- Covers: AC1, AC2, AC3, AC4
- Exit: 0, 65.5s

```text
... 702 earlier line(s) omitted
✔ githooks install writes the hook, sets hooksPath once, and respects other setups (487.356875ms)
✔ the installed hook blocks a commit message in a forbidden script (1399.782459ms)
✔ lang follows env, then prefs, then English; bad tags fall back with a reason (618.963417ms)
✔ pr-body check requires the contract sections; --loose skips traceability (301.353709ms)
✔ init scaffolds a layered repo that passes the check, and keeps existing files (111.6155ms)
✔ check reports missing pointers, budgets, eager imports and broken routing (132.432625ms)
✔ local skills: name, description, budget, index both ways and the mirror (137.057959ms)
✔ mk layers init/check and mk skills lint --local by repo id (223.192791ms)
✔ transform renames, maps exact commands and reports the rest (7.371709ms)
✔ port --write copies into packs, drops owner notices and keeps third-party ones (69.978125ms)
✔ skills lint checks names, references, commands and forbidden names (11.893667ms)
✔ enabled packs render for claude and codex, with requires, and are pruned when disabled (52.321042ms)
✔ rename-skill moves the folder and rewrites references, slash commands and paths (6.456ms)
✔ orchestrate is ported, nothing is planned, and no skill points at the removed engine (107.50025ms)
✔ checkItems accepts headings, bold labels and none; rejects missing, empty and placeholders (1.66325ms)
✔ an answer stops at the next heading, so later sections cannot fill an empty item (0.149625ms)
✔ the template lists every item and fails the check until answered (1.073625ms)
✔ plan first renders plan mode for Claude without losing other settings, the AGENTS.md rule and boot text (35.810875ms)
✔ invalid JSON in settings is reported, not overwritten (18.731959ms)
✔ without plan first nothing changes (17.1605ms)
✔ mk plan create prefills the items and validate enforces them; items --check reads a file (169.146916ms)
✔ create scaffolds plan and phases, makes it current, and validates (358.210041ms)
✔ check moves phase status and progress; the table regenerates (710.525167ms)
✔ update completed warns about open items; close hides the plan from resolve (711.901333ms)
✔ resolve picks the branch's plan, reports ambiguity, and honours use (841.656541ms)
✔ validate catches broken phase files (235.068292ms)
✔ completing a plan warns when its harness feature is not passing (262.882416ms)
✔ prefs resolve merges user and project, with jq-compatible JSON (498.421792ms)
✔ from-plan fills the default contract and leaves human-only sections to fill in (91.67775ms)
✔ custom sections: plan items, single items, verification and decisions, no traceability (44.8425ms)
✔ a section's body stops at the next heading of its level; TODO counts as empty (1.120792ms)
✔ mk pr-body from-plan writes a file that check --filled reads with the configured sections (92.852541ms)
✔ set reads stdin, never prints the value, and stores it encrypted (74.120042ms)
✔ literal values, duplicates and short values are refused (223.448625ms)
✔ get, search, list, annotate and rotate work on metadata only (572.40525ms)
✔ compare answers match or differs without printing values (238.9225ms)
✔ import-env plans without values, skips examples and existing refs (234.186667ms)
✔ run injects values for the user and redacts them in output (225.651375ms)
✔ an agent needs a user grant; once grants are used up (720.719292ms)
✔ reveal and delete are guarded; the audit log never holds values (372.505416ms)
✔ the secret-store choice is recorded per project or per user (378.359125ms)
✔ the secrets guard blocks agents from reading secret files (14.168708ms)
✔ passing verification records evidence and marks the feature passing (226.524542ms)
✔ a second verify on the same day gets its own run file (307.319959ms)
✔ failing verification records a failed run and demotes passing (188.773208ms)
✔ open unknowns or a dirty repo keep the feature from passing (257.482ms)
✔ risky commands need --allow-risky; manual features cannot be verified (174.61675ms)
✔ watched paths changing after the verified commit make evidence stale (348.981375ms)
✔ the newest same-day run decides freshness, not file-name order (317.258583ms)
✔ evidence naming a commit that does not exist is reported (168.104459ms)
✔ acceptance criteria must be covered and covers must exist (78.452542ms)
✔ redaction covers common secret shapes (0.187875ms)
ℹ tests 323
ℹ suites 11
ℹ pass 323
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 65258.996167
```

## Result

All commands exited 0.
