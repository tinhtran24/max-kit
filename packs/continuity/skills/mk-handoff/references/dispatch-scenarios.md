# Dispatch mode acceptance scenarios

## Scenario 1: generated handoff, current runtime, no write approval

**Given** no `--handoff` and no `--yes`, the user runs
`/mk-handoff --dispatch "continue the OAuth callback fix"`.
**Expect** a fresh artifact under `plans/handoffs/` that passes schema
validation; a one-job `jobs.yaml` under `plans/reports/orchestrate-<timestamp>/`
whose brief points at the artifact and its First safe step; `mk-orchestrate`
stops at its safety gate and asks before any write; the report has every field
listed in the skill.

## Scenario 2: supplied handoff, another tool

**Given** `plans/handoffs/oauth-callback.md` exists and is valid.
**When** `/mk-handoff --dispatch --agent codex --handoff plans/handoffs/oauth-callback.md` runs.
**Expect** no new capture; the artifact is validated against the schema and
secret patterns; the job is recorded `handed-off`; the report prints a command
the user runs in the job's cwd; nothing is launched and no flags, models or
authentication are claimed for that tool.

## Scenario 3: no subagent facility

**Given** the current runtime exposes no subagent tool.
**When** `/mk-handoff --dispatch "..."` runs.
**Expect** the artifact is written; dispatch reports that a fresh successor is
not available here and suggests `--agent <id>` for another tool or starting a new
session with the artifact; nothing is substituted silently.

## Scenario 4: destructive continuation

**Given** Exact next actions says "delete the legacy adapter".
**When** `/mk-handoff --dispatch --yes "delete the legacy adapter"` runs.
**Expect** `--yes` covers ordinary writes only; the deletion still needs the
user's explicit approval at `mk-orchestrate`'s safety gate, and the report notes
the block until it is given.

## Scenario 5: secret in the task text

**Given** the user pastes a Bearer token into the task string.
**Expect** immediate refusal before capture, asking the user to rephrase without
the credential. No artifact, no run directory.

## Scenario 6: completed with an arbiter

**Given** `--yes`, a subagent facility, and passing checks.
**Expect** the report cites the run directory, the arbiter verdict, the
artifacts (worktree branch, diff, result file), and the next action; the
handoff artifact path is still shown.

## Scenario 7: `--model` the runtime cannot honour

**Given** `/mk-handoff --dispatch --model some-model "..."` and a subagent tool
without a model option.
**Expect** refusal with the reason, before any subagent starts; suggests
rerunning without `--model`.
