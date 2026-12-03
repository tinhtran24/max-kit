---
features:
  - MK-RECIPES-001
date: 2026-12-03
result: passed
tier: low
level: contract
repo: knowledgebase
commit: 1bf6412
branch: feat/gate-recipes
dirty: false
recorded_by: max-kit verify
covers:
  - AC1
---

# Run 2026-12-03: verify MK-RECIPES-001

Recorded by `max-kit verify`. Output is the last 60 lines of each command, with secrets redacted.

## Expected

test/gate-recipes.test.mjs passes; skills lint passes.

## Commands

### 1. `npm test`

- Repo: knowledgebase
- Covers: AC1
- Exit: 0, 65.5s

```text
... 708 earlier line(s) omitted
✔ githooks install writes the hook, sets hooksPath once, and respects other setups (365.00925ms)
✔ the installed hook blocks a commit message in a forbidden script (1347.8315ms)
✔ lang follows env, then prefs, then English; bad tags fall back with a reason (446.149167ms)
✔ pr-body check requires the contract sections; --loose skips traceability (229.950416ms)
✔ init scaffolds a layered repo that passes the check, and keeps existing files (115.312208ms)
✔ check reports missing pointers, budgets, eager imports and broken routing (143.960542ms)
✔ local skills: name, description, budget, index both ways and the mirror (78.100083ms)
✔ mk layers init/check and mk skills lint --local by repo id (165.576083ms)
✔ transform renames, maps exact commands and reports the rest (2.78625ms)
✔ port --write copies into packs, drops owner notices and keeps third-party ones (53.669541ms)
✔ skills lint checks names, references, commands and forbidden names (8.723375ms)
✔ enabled packs render for claude and codex, with requires, and are pruned when disabled (39.393875ms)
✔ rename-skill moves the folder and rewrites references, slash commands and paths (5.872333ms)
✔ orchestrate is ported, nothing is planned, and no skill points at the removed engine (85.050292ms)
✔ checkItems accepts headings, bold labels and none; rejects missing, empty and placeholders (1.741375ms)
✔ an answer stops at the next heading, so later sections cannot fill an empty item (0.126583ms)
✔ the template lists every item and fails the check until answered (0.580333ms)
✔ plan first renders plan mode for Claude without losing other settings, the AGENTS.md rule and boot text (29.523458ms)
✔ invalid JSON in settings is reported, not overwritten (14.159792ms)
✔ without plan first nothing changes (9.536041ms)
✔ mk plan create prefills the items and validate enforces them; items --check reads a file (120.942583ms)
✔ create scaffolds plan and phases, makes it current, and validates (264.054375ms)
✔ check moves phase status and progress; the table regenerates (640.260209ms)
✔ update completed warns about open items; close hides the plan from resolve (625.166458ms)
✔ resolve picks the branch's plan, reports ambiguity, and honours use (813.908ms)
✔ validate catches broken phase files (193.276708ms)
✔ completing a plan warns when its harness feature is not passing (240.922916ms)
✔ prefs resolve merges user and project, with jq-compatible JSON (447.111292ms)
✔ from-plan fills the default contract and leaves human-only sections to fill in (55.255125ms)
✔ custom sections: plan items, single items, verification and decisions, no traceability (39.249458ms)
✔ a section's body stops at the next heading of its level; TODO counts as empty (0.7365ms)
✔ mk pr-body from-plan writes a file that check --filled reads with the configured sections (81.94125ms)
✔ set reads stdin, never prints the value, and stores it encrypted (79.716709ms)
✔ literal values, duplicates and short values are refused (224.719708ms)
✔ get, search, list, annotate and rotate work on metadata only (455.383916ms)
✔ compare answers match or differs without printing values (193.481333ms)
✔ import-env plans without values, skips examples and existing refs (191.611875ms)
✔ run injects values for the user and redacts them in output (201.541042ms)
✔ an agent needs a user grant; once grants are used up (702.09625ms)
✔ reveal and delete are guarded; the audit log never holds values (325.96975ms)
✔ the secret-store choice is recorded per project or per user (333.188834ms)
✔ the secrets guard blocks agents from reading secret files (13.014542ms)
✔ passing verification records evidence and marks the feature passing (204.059833ms)
✔ a second verify on the same day gets its own run file (293.820459ms)
✔ failing verification records a failed run and demotes passing (160.52825ms)
✔ open unknowns or a dirty repo keep the feature from passing (231.466625ms)
✔ risky commands need --allow-risky; manual features cannot be verified (153.133833ms)
✔ watched paths changing after the verified commit make evidence stale (309.172083ms)
✔ the newest same-day run decides freshness, not file-name order (310.930541ms)
✔ evidence naming a commit that does not exist is reported (153.174833ms)
✔ acceptance criteria must be covered and covers must exist (69.839542ms)
✔ redaction covers common secret shapes (0.186667ms)
ℹ tests 329
ℹ suites 11
ℹ pass 329
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 65313.54825
```

### 2. `node bin/max-kit.mjs skills lint`

- Repo: knowledgebase
- Covers: AC1
- Exit: 0, 0.7s

```text
  109 skill(s) in core and 14 pack(s)
skills lint: passed
```

## Result

All commands exited 0.
