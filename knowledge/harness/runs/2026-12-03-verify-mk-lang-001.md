---
features:
  - MK-LANG-001
date: 2026-12-03
result: passed
tier: low
level: contract
repo: knowledgebase
commit: c356ed5
branch: feat/lang-githooks
dirty: false
recorded_by: max-kit verify
covers:
  - AC1
  - AC2
  - AC3
  - AC4
---

# Run 2026-12-03: verify MK-LANG-001

Recorded by `max-kit verify`. Output is the last 60 lines of each command, with secrets redacted.

## Expected

test/lang-check.test.mjs passes with the full suite (the hook test runs on POSIX hosts).

## Commands

### 1. `npm test`

- Repo: knowledgebase
- Covers: AC1, AC2, AC3, AC4
- Exit: 0, 65.8s

```text
... 698 earlier line(s) omitted
✔ files: forbidden script found in tracked files, allowed files and binaries skipped, NFD and upper case caught (161.0625ms)
✔ other scripts and custom patterns (138.310875ms)
✔ commit messages: a message file and a commit range (191.482042ms)
✔ mk lang check exit codes, and mk lang still prints the writing language (146.363708ms)
✔ githooks install writes the hook, sets hooksPath once, and respects other setups (352.855083ms)
✔ the installed hook blocks a commit message in a forbidden script (717.586625ms)
✔ lang follows env, then prefs, then English; bad tags fall back with a reason (483.088ms)
✔ pr-body check requires the contract sections; --loose skips traceability (218.757834ms)
✔ transform renames, maps exact commands and reports the rest (3.860375ms)
✔ port --write copies into packs, drops owner notices and keeps third-party ones (60.398417ms)
✔ skills lint checks names, references, commands and forbidden names (15.330792ms)
✔ enabled packs render for claude and codex, with requires, and are pruned when disabled (47.84675ms)
✔ rename-skill moves the folder and rewrites references, slash commands and paths (5.547125ms)
✔ orchestrate is ported, nothing is planned, and no skill points at the removed engine (92.85ms)
✔ checkItems accepts headings, bold labels and none; rejects missing, empty and placeholders (1.561708ms)
✔ an answer stops at the next heading, so later sections cannot fill an empty item (0.111166ms)
✔ the template lists every item and fails the check until answered (0.534042ms)
✔ plan first renders plan mode for Claude without losing other settings, the AGENTS.md rule and boot text (31.031667ms)
✔ invalid JSON in settings is reported, not overwritten (14.555458ms)
✔ without plan first nothing changes (12.22575ms)
✔ mk plan create prefills the items and validate enforces them; items --check reads a file (125.553875ms)
✔ create scaffolds plan and phases, makes it current, and validates (318.445334ms)
✔ check moves phase status and progress; the table regenerates (587.023042ms)
✔ update completed warns about open items; close hides the plan from resolve (607.67175ms)
✔ resolve picks the branch's plan, reports ambiguity, and honours use (875.160209ms)
✔ validate catches broken phase files (220.642875ms)
✔ completing a plan warns when its harness feature is not passing (231.704833ms)
✔ prefs resolve merges user and project, with jq-compatible JSON (463.193458ms)
✔ from-plan fills the default contract and leaves human-only sections to fill in (60.186167ms)
✔ custom sections: plan items, single items, verification and decisions, no traceability (45.251584ms)
✔ a section's body stops at the next heading of its level; TODO counts as empty (0.532667ms)
✔ mk pr-body from-plan writes a file that check --filled reads with the configured sections (91.713375ms)
✔ set reads stdin, never prints the value, and stores it encrypted (83.205541ms)
✔ literal values, duplicates and short values are refused (241.202166ms)
✔ get, search, list, annotate and rotate work on metadata only (408.114333ms)
✔ compare answers match or differs without printing values (198.626791ms)
✔ import-env plans without values, skips examples and existing refs (181.026875ms)
✔ run injects values for the user and redacts them in output (212.115209ms)
✔ an agent needs a user grant; once grants are used up (783.110917ms)
✔ reveal and delete are guarded; the audit log never holds values (357.734708ms)
✔ the secret-store choice is recorded per project or per user (356.815083ms)
✔ the secrets guard blocks agents from reading secret files (13.201542ms)
✔ passing verification records evidence and marks the feature passing (178.338334ms)
✔ a second verify on the same day gets its own run file (233.361125ms)
✔ failing verification records a failed run and demotes passing (136.761917ms)
✔ open unknowns or a dirty repo keep the feature from passing (245.206375ms)
✔ risky commands need --allow-risky; manual features cannot be verified (156.206333ms)
✔ watched paths changing after the verified commit make evidence stale (335.021833ms)
✔ the newest same-day run decides freshness, not file-name order (300.402375ms)
✔ evidence naming a commit that does not exist is reported (154.098166ms)
✔ acceptance criteria must be covered and covers must exist (67.532542ms)
✔ redaction covers common secret shapes (0.190083ms)
ℹ tests 319
ℹ suites 11
ℹ pass 319
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 65571.326792
```

## Result

All commands exited 0.
