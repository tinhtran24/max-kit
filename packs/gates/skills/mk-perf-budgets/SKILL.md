---
name: mk-perf-budgets
description: "Give every read endpoint a machine-checked performance budget (p95 time and query count), require an index for every searchable or sortable column, and run a perf gate on a large seeded dataset in CI. Use when adding a GET endpoint, a filter or sort column, or an index, when a list is slow, or when setting up API performance standards."
when_to_use: "Invoke for endpoint budgets, index coverage, N+1 queries or a slow list."
category: quality
keywords: [performance, budget, p95, n+1, query-count, index, seed, perf-gate, gates]
metadata:
  author: max-kit
  version: "1.0.0"
---

# Performance budgets

Specs on an almost empty database cannot show a slow endpoint or a missing index: every
query is fast with ten rows. Three machine checks close that gap. Stack-specific code is in
[references/stacks.md](references/stacks.md).

## 1. A budget per read endpoint

One file lists every GET route with its budget and the requests to replay:

```yaml
budgets:
  default: { p95_ms: 200, max_queries: 8 }
  report: { p95_ms: 500, max_queries: 20 }
routes:
  "GET /api/v1/orders":
    budget: default
    max_queries: 6
    requests:
      - "/api/v1/orders?page=1&per_page=50"
      - "/api/v1/orders?q[status_eq]=open&sort=created_at desc"
```

A coverage test lists the application's routes and fails when a GET route has no entry.
A new endpoint is not done without its budget.

## 2. Index coverage

A test reads the searchable and sortable columns the API allows (the filter allow-list) and
fails when one has no index that starts with it. In a multi-tenant schema the index must
start with the tenant column: `(tenant_id, column)`. Exceptions go in a small file with a
reason per entry. A new filter column is not done without its index or a written exception.

## 3. The perf gate

A CI step seeds one large tenant (and a second one, to catch missing tenant filters),
replays every budgeted request a number of times, and fails when the p95 server time or the
query count goes over budget. Query count is the stable signal; CI time is a regression
ceiling, not a production guarantee.

Also count queries per request in the application log and flag slow requests, so production
shows the same numbers.

## 4. Fixing a breach

- Too many queries: an N+1. Preload the association; never switch strict loading off to pass.
- Slow with few queries: a missing or wrong index (check the plan on realistic data), a
  sort on an unindexed column, or `COUNT(*)` on a large table for pagination.
- Large payload: return fewer columns or paginate; do not raise the budget.

Raising a budget needs a decision record (`mk adr new`) with the measured reason.

## 5. Wire it in

- Budgets and index coverage are ordinary tests: they run in the test suite and in CI.
- The perf gate is its own CI step (it adds about a minute); give the feature a
  verification command so `mk verify` records it, for example `bin/check --perf`.
- Edit hook: the coverage tests are fast enough for `checks.onEdit` on routes and schema
  files; the perf gate is not.

## Done

- Every GET route has a budget; every searchable column has an index or a reasoned exception.
- The perf gate runs in CI on a seeded large dataset and fails on p95 or query count.
- Request logs carry the query count.
