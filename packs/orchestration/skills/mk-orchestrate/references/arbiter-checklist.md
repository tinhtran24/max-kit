# Arbiter checklist

The final report is blocked until the arbiter answers each question with evidence
(paths, command output, test names):

- Did every required job produce its expected output?
- Did any job fail, time out, hit a limit, ask for permission, or report uncertainty?
- Did any job write outside its `owns` list?
- Do the outputs contradict each other or the original goal?
- Were all listed checks run again by the arbiter, and did they pass?
- Is every claim backed by a file, command output or test, not by a worker's summary?
- Do the worktrees merge cleanly in dependency order?
- Were destructive or external actions approved, and can they be reversed?
- Which questions are still open?

Verdict: `pass` only when every answer is backed by evidence; `fail` when a check
fails or a claim is unsupported; `blocked` when something needed is missing.
