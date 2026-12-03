# Runtime subagents

Workers are started with whatever the live runtime exposes. Tool names, parameters
and limits change between releases: read the tool list you actually have, and never
rely on a name in this file that the runtime does not show.

## What to look for

| Need | Look for | If missing |
| --- | --- | --- |
| Fresh-context worker | A subagent / agent / spawn tool that takes a prompt and returns a result | Run the job yourself, in sequence, and mark it `sequential` |
| Parallel workers | Background or concurrent subagents | Run the stage one job at a time |
| Isolation for writers | A worktree or isolation option on the subagent tool | Create the worktree with `/mk-worktree` and put its path in the brief as the only place to write |
| Model choice | A model parameter on the subagent tool, or named agents with their own model | Use the default model; note it in the report |
| Worker-to-worker messages | Team tools (`/mk-team`) | Do not orchestrate; restructure into briefed jobs or use one session |
| Named roles | Agents rendered by `mk sync` (for example `.claude/agents/`, or skills under `.agents/skills/`) | Put the role's instructions in the brief |

## Claude Code

- Workers: the agent tool, with a fresh context per call; background runs for
  parallel stages; a worktree isolation option where the tool offers one.
- Named roles: agents in `.claude/agents/` from installed packs (for example a
  reviewer or tester) can serve as worker or arbiter types.
- Teams: `/mk-team` when workers must message each other.

## Codex

- Workers: the subagent facility the session exposes (check the tool list); a
  worker's edits arrive through the same patch tool, so max-kit's guards and edit
  checks still apply to it.
- Named roles: skills under `.agents/skills/`, including agents rendered as skills;
  name the skill in the brief because a worker does not discover skills on its own.

## Other runtimes

Follow the table above. If the runtime has no subagent facility, orchestrate
degrades to a sequential, recorded run with a self-reviewed verdict; say so before
starting so the user can choose one session instead.

## Never

- Start another runtime's CLI from inside a run. Hand the job off instead: write
  the brief, print the command for the user, record `handed-off`.
- Pass permission-bypass flags or modes to a worker.
- Give a worker more write scope than its `owns` list.
