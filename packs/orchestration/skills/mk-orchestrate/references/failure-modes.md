# Failure modes

Classify every failed or stuck job before acting. A retry is a decision, not a reflex.

| Class | Examples | Next step |
| --- | --- | --- |
| `transient` | A tool call timed out, a short network loss | Retry once with the same brief |
| `limit` | Usage limit or rate limit reached | Stop starting new jobs; resume after the reset or report the blocker |
| `lost` | The subagent ended without a result, or the coordinator restarted while it ran | Check the worktree for partial work, then retry once or block |
| `verification_failure` | Checks fail, the expected output is missing | Fix the brief (narrower scope, the failing output attached), retry once |
| `conflict` | Two jobs touched the same file, worktrees do not merge | Sequence the jobs or give the file one owner; never resolve by guessing |
| `spec_error` | The job is wrong, too big, or depends on something that does not exist | Replan: split, merge or drop the job |
| `permission` | The runtime refused an action, or the job needs an effect outside the approval | Stop and ask the user for that exact action; a refusal is a decision |
| `security` | A brief or result would expose secrets or unsafe input | Stop the job; report it; do not retry |

## Ladder

1. Retry once on the same brief only for `transient`, or after a diagnosed fix for
   `verification_failure`.
2. Adapt: split the job, sequence it after its conflict, or run it yourself.
3. Pause, replan or block with a clear reason.

No step may widen write scope, skip checks, turn on permission bypasses, or leave
the workspace. A job that keeps failing is reported, not retried until it passes.
Dependents of a failed or blocked job stay `blocked`.
