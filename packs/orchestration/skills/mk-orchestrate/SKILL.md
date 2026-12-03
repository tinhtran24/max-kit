---
name: mk-orchestrate
description: "Split work into a job graph and run it as fresh subagents of the current runtime, with file ownership, worktrees for writers, a final arbiter and a report."
when_to_use: "Invoke when a task splits into independent or staged pieces that gain from parallel or fresh-context workers."
category: workflow
keywords: [orchestrate, multi-agent, subagents, parallel, worktree, arbiter, job-graph, fan-out]
argument-hint: "<task description | jobs.yaml | --resume <run-dir>> [--yes]"
metadata:
  author: max-kit
  version: "3.0.0"
---

# Orchestrate

Coordinate several workers through a staged, recorded, resumable run. You are
the coordinator: you own the job graph, ownership, safety, integration and the
verdict. Workers are **fresh subagents of the runtime you are running in**.
There is no engine, daemon or dashboard; the run directory is the state.

```bash
/mk-orchestrate "research three implementation options and compare them"
/mk-orchestrate plans/orchestrate-jobs.yaml --yes
/mk-orchestrate --resume plans/reports/orchestrate-<timestamp>
```

## When not to orchestrate

Use one session when the work has no useful parallelism, no staged
dependency and no need for a fresh-context review. Use `/mk-team` when workers
must talk to each other while they run. Orchestrate is for jobs that can be
briefed once, run alone, and be judged from their artifacts.

## Workers

Start each job with the live runtime's own facility, chosen in this order
([references/runtime-subagents.md](references/runtime-subagents.md)):

1. A subagent or background agent with its own context (and its own worktree
   when the runtime offers one).
2. A team teammate (`/mk-team`) when jobs must exchange messages.
3. Sequential work by the coordinator, when the runtime has no subagents.
   Say so in the report; a fresh-context arbiter is then not possible, so mark
   the verdict `self-reviewed`.

Never start a different runtime or CLI from here. When the user wants a job run
in another tool, write its brief to the run directory and give the user the
command to run it themselves; record that job as `handed-off`.

## Pipeline

### 1. Intake

- Clarify the outcome, constraints, non-goals and the evidence that proves it.
- Identify the workspace root, destructive or external effects, and the files
  each piece will touch.
- Refuse any plan that would put secrets, credentials, private keys or `.env`
  values in a brief or a report.

### 2. Job graph

Write `plans/reports/orchestrate-<timestamp>/jobs.yaml` per
[references/job-spec.md](references/job-spec.md), even for a free-form request:

- one job per piece with `id`, `brief`, `owns` (files or globs it may write),
  `reads`, `expected_output`, `checks` and `depends_on`;
- jobs in one stage run in parallel only when their `owns` sets do not overlap;
  shared schemas, lockfiles, migrations and generated files get one owner or run
  in sequence;
- `isolation: worktree` for every code-writing job that runs beside another
  writer; read-only jobs (scouting, research, audit) share the checkout;
- `importance: high` for public contracts, security, cross-module or
  hard-to-revert work: these get the strongest model the runtime lets you pick
  and a mandatory arbiter check.

Start small: two or three parallel jobs, widen only while usage limits and the
machine have headroom. Heavy checks (full test suites, builds, browsers) run
one at a time.

### 3. Safety gate

- Every job has a cwd, an `owns` list, a timeout, and an expected output.
- Writers get scoped write access only; permission-bypass modes stay off.
- Show the graph and ask once before dispatch unless `--yes` or an earlier
  approval covers exactly these actions. Destructive or external effects
  (deploy, push, data changes, paid APIs) always need explicit approval.
- A worktree prevents edit collisions; it is not a sandbox.

### 4. Dispatch

- For each worktree job, create the worktree with `/mk-worktree` (or the
  runtime's built-in isolation) on a branch under `orchestrate/<run>/<job>`.
- Brief each worker with a self-contained prompt: goal, owned files, files it
  must not touch, the skills to load, checks to run, stop conditions, and where
  to write `result.md`. A fresh worker does not see this conversation.
- Record each job's state in `state.json` before starting it (`pending` →
  `running` → `done | failed | blocked | handed-off`), with the subagent or
  worktree handle the runtime gives you.
- Accept a job only from its artifacts and check output, never from its own
  summary.
- On failure, follow [references/failure-modes.md](references/failure-modes.md):
  classify, then retry once with a fixed brief, split, sequence, or block.
  Dependents of a failed job stay `blocked`.

### 5. Arbiter

When every runnable job has settled, run one **fresh** subagent as arbiter with
read access to the run directory and worktrees. It answers
[references/arbiter-checklist.md](references/arbiter-checklist.md), runs the
listed checks, and returns `pass`, `fail` or `blocked` with reasons. Use the
strongest model available for it. Do not summarize unverified work as done.

### 6. Integrate and report

- Integration is a separate, reviewed step after the arbiter passes: summarize
  each worktree's diff, then merge or cherry-pick in dependency order and run
  the checks again on the result.
- Keep failed worktrees for diagnosis; remove only integrated or explicitly
  discarded ones.
- Write `report.md` in the run directory: per job status, worker type and
  model when known, artifacts, checks, failure classes and retries, the arbiter
  verdict, integration state, and open questions.
- When the work delivers a harness feature, record evidence the usual way
  (`mk verify <ID>` or `mk new run`); a report is not harness evidence.

## Resume

`--resume <run-dir>` reloads `jobs.yaml` and `state.json`. Jobs marked `done`
with their artifacts present stay done; `running` jobs whose subagent is gone
become `failed` (class `lost`) and follow the failure ladder; nothing is
re-dispatched only because the coordinator restarted.

## Run directory

```text
plans/reports/orchestrate-<timestamp>/
  jobs.yaml      the job graph (no secrets)
  state.json     job states, handles, attempts, failure classes
  <job-id>/
    brief.md     the exact brief the worker received
    result.md    the worker's report
  arbiter.md     checklist answers and verdict
  report.md      final report
```

## Completion report

```markdown
**Orchestrate Result**
- Run: plans/reports/orchestrate-<timestamp>/report.md
- Jobs: <done>/<failed>/<blocked>/<handed-off>
- Workers: <subagents | teammates | sequential>
- Arbiter: pass | fail | blocked | self-reviewed
- Checks: <commands or none>
- Integration: <merged | awaiting review | none>

Unresolved questions:
- None
```
