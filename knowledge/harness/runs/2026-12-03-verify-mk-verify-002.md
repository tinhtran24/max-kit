---
features:
  - MK-VERIFY-002
date: 2026-12-03
result: failed
tier: high
level: contract
repo: knowledgebase
commit: dce488c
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
- Exit: 1, 66.0s

```text
... 736 earlier line(s) omitted
ℹ tests 305
ℹ suites 11
ℹ pass 304
ℹ fail 1
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 65824.530667

✖ failing tests:

test at test/codex.test.mjs:40:1
✖ codex render matches golden files (2.940208ms)
  AssertionError [ERR_ASSERTION]: .agents/skills/harness/SKILL.md
  + actual - expected
  ... Skipped lines
  
    '---\n' +
      'name: harness\n' +
      'description: Use when starting, verifying or closing a non-trivial task in a workspace that has max-kit.config.json - picks or creates the harness feature, records run evidence, moves feature state, logs the work and runs the quality gate. Also for "is this done", "record evidence", "mark passing", "new feature", "log this".\n' +
      '---\n' +
      '\n' +
  ...
      '\n' +
  +   "It runs each command in its repo, writes `harness/runs/<date>-verify-<id>.md` with the commit, branch and redacted output, and on success adds the evidence and sets `passing` (unless unknowns are open, the repo is dirty, or a gate below still needs evidence). Commands that match a risky pattern need the user's yes, then `--allow-risky`.\n" +
  -   "It runs each command in its repo, writes `harness/runs/<date>-verify-<id>.md` with the commit, branch and redacted output, and on success adds the evidence and sets `passing` (unless unknowns are open or the repo is dirty). Commands that match a risky pattern need the user's yes, then `--allow-risky`.\n" +
      '\n' +
      'Manual features (`verification.protocol`):\n' +
      '\n' +
      '1. Follow the protocol.\n' +
  +   '2. `npm run new:run -- <ID>[,<ID>] <slug> [--repo <id>] [--level e2e|endpoint|golden_path|manual]`; fill `result`, `tier` (high | low, with the reason) and the observed output, then `mk evidence add <ID> --run <file>`.\n' +
  -   '2. `npm run new:run -- <ID>[,<ID>] <slug> [--repo <id>]`; fill `result`, `tier` (high | low, with the reason) and the observed output. Use `pr:` instead of `commit` when verifying a pull request.\n' +
      '3. Fake data only; no customer data.\n' +
      '\n' +
  +   'Gates from the config:\n' +
  +   '\n' +
  +   '- A feature whose `tags` include one in `harness.smoke.tags` (for example ui, auth, money) needs a passed run at a smoke level before it can be `passing`; record the smoke or end-to-end run as above.\n' +
  +   '- With `harness.passingRequires`, the feature stays `active` until `mk evidence add <ID> --pr <url>` records a merged pull request (and green CI for `ci-green`); without `gh`, check the PR yourself and pass `--merged` and `--ci`.\n' +
  +   '- One task adds one evidence line to the feature that owns the capability. Do not create a feature per ticket.\n' +
  +   '\n' +
      'High-risk features: before marking `passing`, ask the `verifier` agent (fresh context) to check the feature against its evidence.\n' +
      '\n' +
      '## 4. Move state\n' +
      '\n' +
      '| Outcome | Feature change |\n' +
  
      at TestContext.<anonymous> (file:///Users/trantinh/max-kit/test/codex.test.mjs:50:12)
      at Test.runInAsyncScope (node:async_hooks:227:14)
      at Test.run (node:internal/test_runner/test:1201:25)
      at Test.processPendingSubtests (node:internal/test_runner/test:831:18)
      at Test.postRun (node:internal/test_runner/test:1330:19)
      at Test.run (node:internal/test_runner/test:1258:12)
      at async Test.processPendingSubtests (node:internal/test_runner/test:831:7) {
    generatedMessage: false,
    code: 'ERR_ASSERTION',
    actual: '---\nname: harness\ndescription: Use when starting, verifying or closing a non-trivial task in a workspace that has max-kit.config.json - picks or creates the harness feature, records run evidence, moves feature state, logs the work and runs the quality gate. Also for "is this done", "record evidence", "mark passing", "new feature", "log this".\n---\n\n# Harness workflow\n\nThe harness answers one question: what proves this task is done? No evidence means not done.\n\nRun every command from the knowledgebase root (the folder with `max-kit.config.json`).\n\n## 1. Pick the feature\n\n1. Read `knowledge/harness/features-index.md`. Match by area and title.\n2. Open only `knowledge/harness/features/<ID>.yml`.\n3. No match and a real trigger exists (user request, ticket, incident, source review, tooling decision, migration):\n   `npm run new:feature -- <ID> "<title>" <area> [trigger-type]`, then fill `trigger`, `behavior`, `scope`, `verification`.\n   Never create a feature only to make the state counts look healthy.\n\n## 2. Work\n\n- Set `state: active` and today\'s `updated_at`.\n- Follow `knowledge/synthesis/team-rules.md` (order of work, verification tier, two-round limit).\n\n## 3. Verify and record\n\nAutomated features (`verification.commands`):\n\n'''sh\nnpm run verify -- <ID>            # add --dry-run first to see the commands\n'''\n\nIt runs each command in its repo, writes `harness/runs/<date>-verify-<id>.md` with the commit, branch and redacted output, and on success adds the evidence and sets `passing` (unless unknowns are open, the repo is dirty, or a gate below still needs evidence). Commands that match a risky pattern need the user\'s yes, then `--allow-risky`.\n\nManual features (`verification.protocol`):\n\n1. Follow the protocol.\n2. `npm run new:run -- <ID>[,<ID>] <slug> [--repo <id>] [--level e2e|endpoint|golden_path|manual]`; fill `result`, `tier` (high | low, with the reason) and the observed output, then `mk evidence add <ID> --run <file>`.\n3. Fake data only; no customer data.\n\nGates from the config:\n\n- A feature whose `tags` include one in `harness.smoke.tags` (for example ui, auth, money) needs a passed run at a smoke level before it can be `passing`; record the smoke or end-to-end run as above.\n- With `harness.passingRequires`, the feature stays `active` until `mk evidence add <ID> --pr <url>` records a merged pull request (and green CI for `ci-green`); without `gh`, check the PR yourself and pass `--merged` and `--ci`.\n- One task adds one evidence line to the feature that owns the capability. Do not create a feature per ticket.\n\nHigh-risk features: before marking `passing`, ask the `verifier` agent (fresh context) to check the feature against its evidence.\n\n## 4. Move state\n\n| Outcome | Feature change |\n| --- | --- |\n| Verification passed | `state: passing`, `last_verified_at: <today>`, add `harness/runs/<file>` to `evidence`, empty `unknowns` |\n| Cannot verify | `state: blocked`, `blocker:` the missing env, source, credential, seed data or decision |\n| Still in progress | stays `active` |\n| No longer relevant | `state: retired` |\n\n## 5. Close\n\n'''sh\nnpm run log -- <kind> "<title>" "Feature: <ID>" "Evidence: harness/runs/<file>"\nnpm run index\nnpm run rollup\nnpm run check\n'''\n\nReport: feature id, verification result (passed, failed or skipped), command, evidence path, remaining blocker.\n',
    expected: '---\nname: harness\ndescription: Use when starting, verifying or closing a non-trivial task in a workspace that has max-kit.config.json - picks or creates the harness feature, records run evidence, moves feature state, logs the work and runs the quality gate. Also for "is this done", "record evidence", "mark passing", "new feature", "log this".\n---\n\n# Harness workflow\n\nThe harness answers one question: what proves this task is done? No evidence means not done.\n\nRun every command from the knowledgebase root (the folder with `max-kit.config.json`).\n\n## 1. Pick the feature\n\n1. Read `knowledge/harness/features-index.md`. Match by area and title.\n2. Open only `knowledge/harness/features/<ID>.yml`.\n3. No match and a real trigger exists (user request, ticket, incident, source review, tooling decision, migration):\n   `npm run new:feature -- <ID> "<title>" <area> [trigger-type]`, then fill `trigger`, `behavior`, `scope`, `verification`.\n   Never create a feature only to make the state counts look healthy.\n\n## 2. Work\n\n- Set `state: active` and today\'s `updated_at`.\n- Follow `knowledge/synthesis/team-rules.md` (order of work, verification tier, two-round limit).\n\n## 3. Verify and record\n\nAutomated features (`verification.commands`):\n\n'''sh\nnpm run verify -- <ID>            # add --dry-run first to see the commands\n'''\n\nIt runs each command in its repo, writes `harness/runs/<date>-verify-<id>.md` with the commit, branch and redacted output, and on success adds the evidence and sets `passing` (unless unknowns are open or the repo is dirty). Commands that match a risky pattern need the user\'s yes, then `--allow-risky`.\n\nManual features (`verification.protocol`):\n\n1. Follow the protocol.\n2. `npm run new:run -- <ID>[,<ID>] <slug> [--repo <id>]`; fill `result`, `tier` (high | low, with the reason) and the observed output. Use `pr:` instead of `commit` when verifying a pull request.\n3. Fake data only; no customer data.\n\nHigh-risk features: before marking `passing`, ask the `verifier` agent (fresh context) to check the feature against its evidence.\n\n## 4. Move state\n\n| Outcome | Feature change |\n| --- | --- |\n| Verification passed | `state: passing`, `last_verified_at: <today>`, add `harness/runs/<file>` to `evidence`, empty `unknowns` |\n| Cannot verify | `state: blocked`, `blocker:` the missing env, source, credential, seed data or decision |\n| Still in progress | stays `active` |\n| No longer relevant | `state: retired` |\n\n## 5. Close\n\n'''sh\nnpm run log -- <kind> "<title>" "Feature: <ID>" "Evidence: harness/runs/<file>"\nnpm run index\nnpm run rollup\nnpm run check\n'''\n\nReport: feature id, verification result (passed, failed or skipped), command, evidence path, remaining blocker.\n',
    operator: 'strictEqual',
    diff: 'simple'
  }
```

## Result

Failed: `npm test`.
