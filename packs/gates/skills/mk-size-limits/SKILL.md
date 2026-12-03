---
name: mk-size-limits
description: "Set machine-checked size and complexity limits (class, method, parameters, complexity) in a repository's own linter, wire them into the edit hook and CI, and change them only through a recorded decision. Use when a team wants small units enforced, when a file or method keeps growing, or when someone proposes raising a limit."
when_to_use: "Invoke when adding or reviewing size limits, or when a limit blocks a change."
category: quality
keywords: [size, limits, complexity, rubocop, eslint, ruff, golangci, refactor, gates]
metadata:
  author: max-kit
  version: "1.0.0"
---

# Size limits

Small units are easier for people and agents to read, test and change. Limits only
help when a machine checks them on every edit and every PR, and when they are never
loosened to get a change through.

## 1. Pick the limits

Start from these and tighten for the layers that hold business logic:

| Rule | Default | Business logic (services, domain) |
| --- | --- | --- |
| Class / module length | 150 lines | 100 |
| Method / function length | 15 lines | 10 |
| Parameters (keywords included) | 4 | 4: more becomes a value object |
| Complexity (cyclomatic or ABC) | 8 / 20 | 8 / 20 |

Exclude tests and migrations. Write the numbers into the repository's linter config,
not into prose: [references/stacks.md](references/stacks.md) has the settings for
Rails, Node/TypeScript, Python, Go and PHP.

## 2. Wire them in

1. Run the linter on one file from the edit hook so the agent sees a breach at once:
   add an entry to `checks.onEdit` in `max-kit.config.json` (see the stack reference)
   and confirm with `mk checks run <file>`.
2. Run the whole linter in CI next to the other gates (`mk gates run` and the
   repository's own lint step).
3. Record the decision once: `mk adr new "Size limits are machine-checked"`, with the
   numbers and the rule below.

## 3. The rule that keeps limits useful

- Limits only tighten. Raising one needs a new decision record first, never an inline
  disable, a per-file exclusion or a bigger number in the same PR.
- Never disable a cop or rule to get green. If a check is wrong, fix the check in its own
  change with a reason.

## 4. When a limit blocks a change

Split by reason to change, not by line count:

- A unit that both computes and writes: extract the computation into its own
  calculation unit.
- A model or module with many query scopes: move them into a query object.
- A method with many parameters: group them into a value object.
- A controller or handler with business actions: give each action its own resource.

Cutting a file in half only to pass is worse than the long file. If a unit is long with
no separate reason to change, say so in the PR description and let the reviewer decide.

## 5. Review rules the machine cannot count

Keep a short list next to the limits (for example "PRs stay under about 400 changed
lines excluding tests and generated files; split by layer"). The reviewer blocks on
these; they are not suggestions.

## Done

- Limits live in the linter config and run on edit (`checks.onEdit`) and in CI.
- A decision record states the numbers and the tighten-only rule.
- `mk checks run` on a file over a limit fails with the linter's message.
