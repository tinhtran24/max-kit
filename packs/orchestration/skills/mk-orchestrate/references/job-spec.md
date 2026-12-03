# Job spec

`jobs.yaml` is the job graph for one run. Write it before dispatch, keep it free of
secrets, and keep it in the run directory so the run can be resumed and reviewed.

```yaml
run: orchestrate-20261203-0915
goal: "Add CSV export to the orders and invoices lists"
done_when: "both lists export the filtered rows; request specs pass"
approval: require            # require | granted (only when the user approved these exact actions)
defaults:
  timeout: 20m
  isolation: none            # none | worktree
jobs:
  - id: scout
    brief: "Find how list filters reach the query layer for orders and invoices; report file paths and the shared helper, if any."
    reads: ["app/**", "spec/**"]
    owns: []
    expected_output: "<run>/scout/result.md with paths and a recommendation"
  - id: orders
    depends_on: [scout]
    brief: "Add CSV export to the orders list using the helper named in scout/result.md."
    owns: ["app/controllers/orders/**", "spec/requests/orders/**"]
    isolation: worktree
    importance: normal       # normal | high
    skills: [mk-cook]
    checks: ["bin/rspec spec/requests/orders"]
    expected_output: "a commit on orchestrate/<run>/orders and <run>/orders/result.md"
  - id: invoices
    depends_on: [scout]
    brief: "Same for invoices."
    owns: ["app/controllers/invoices/**", "spec/requests/invoices/**"]
    isolation: worktree
    checks: ["bin/rspec spec/requests/invoices"]
    expected_output: "a commit on orchestrate/<run>/invoices and <run>/invoices/result.md"
```

## Fields

| Field | Required | Meaning |
| --- | --- | --- |
| `id` | yes | Lowercase, unique, used for folders and branches |
| `brief` | yes | What the worker must do; the coordinator expands it into `brief.md` with owned files, forbidden files, checks and stop conditions |
| `owns` | yes | Files or globs the job may write; `[]` for read-only jobs |
| `reads` | no | Where to look; a hint, not a permission |
| `depends_on` | no | Jobs whose artifacts this job needs; they form the stages |
| `expected_output` | yes | The artifact the coordinator checks before accepting |
| `checks` | no | Commands that must pass; the arbiter runs them again |
| `isolation` | no | `worktree` for writers that run beside another writer |
| `importance` | no | `high` for contracts, security, cross-module or hard-to-revert work |
| `skills` | no | Skills the worker must load; workers do not discover skills on their own |
| `timeout` | no | Wall time after which the coordinator stops waiting and marks the job failed |
| `handoff` | no | `true` to hand the job to the user for another tool instead of a subagent |

## Rules

- Jobs in the same stage must not share any `owns` path. Shared files (schemas,
  lockfiles, migrations, generated files, configuration) get one owner or a later
  stage.
- A job reads another job's result only through `depends_on`; workers share no memory.
- A brief never contains credentials, tokens, `.env` contents or private data the
  job does not need.
- Changing a job after dispatch means a new attempt with its own `brief.md`; the
  old attempt stays in `state.json`.

## state.json

```json
{
  "run": "orchestrate-20261203-0915",
  "jobs": {
    "scout": { "state": "done", "attempts": [{ "n": 1, "worker": "subagent", "started": "...", "ended": "...", "result": "scout/result.md" }] },
    "orders": { "state": "failed", "attempts": [{ "n": 1, "worker": "subagent", "worktree": "../wt/orders", "class": "verification_failure" }] }
  }
}
```

States: `pending`, `running`, `done`, `failed`, `blocked`, `handed-off`.
