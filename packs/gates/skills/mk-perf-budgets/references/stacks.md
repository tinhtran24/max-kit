# Performance budgets by stack

## Rails

- Query count per request: subscribe to `sql.active_record` in a Rack middleware or
  `ActiveSupport::Notifications.subscribe`, skip `SCHEMA` and cached queries, and write the
  count into the request log with a `slow` flag over budget.
- N+1: turn on `config.active_record.strict_loading_by_default = true`; fix with
  `includes` or `preload`, never `strict_loading(false)`.
- Route coverage spec: `Rails.application.routes.routes` filtered to `GET` under `/api`,
  each path pattern must have an entry in `config/performance_budgets.yml`.
- Index coverage spec: for each model, `ransackable_attributes` (or the filter allow-list)
  against `ActiveRecord::Base.connection.indexes(table)`; the first index column must be
  the attribute, or `tenant_id` followed by it.
- Perf gate: a rake task or `bin/check --perf` that seeds with `insert_all` (fast), warms up,
  replays each request N times through `ActionDispatch::Integration::Session`, and compares
  p95 and query counts with the budget file.

## Node (Express, Fastify, Nest) with Prisma, Knex or TypeORM

- Query count: Prisma `$on("query")`, Knex `on("query")`, TypeORM logger; keep a counter in
  `AsyncLocalStorage` per request and log it with the duration.
- Route coverage: list routes from the framework (`app._router.stack`, `fastify.printRoutes`,
  Nest's `DiscoveryService`) and compare with the budget file in a test.
- Index coverage: read the filterable fields from the query-schema (zod or DTO) and the
  indexes from the database (`pg_indexes`, `information_schema.statistics`).
- Perf gate: seed with `COPY`/bulk inserts, replay with `autocannon` or plain `fetch` in a
  script, and compute p95 from server timing headers rather than client time.

## Django

- Query count: `django.db.connection.execute_wrapper` in a middleware; in tests,
  `assertNumQueries`.
- N+1: `select_related`/`prefetch_related`; `django-zen-queries` or `nplusone` in tests.
- Route coverage: walk `get_resolver().url_patterns` for GET views.
- Index coverage: `filterset_fields`/`ordering_fields` against `connection.introspection.get_constraints`.

## Laravel

- Query count: `DB::listen` in a middleware; `preventLazyLoading()` in `AppServiceProvider`
  for N+1.
- Route coverage: `Route::getRoutes()` filtered to GET; compare with `config/performance_budgets.php`.
- Index coverage: the allowed filter columns against `Schema::getIndexes($table)`.

## Go

- Query count: wrap the `database/sql` driver (or use the ORM's hook, for example GORM
  callbacks) and keep the counter in the request context.
- Route coverage: walk the router (`chi.Walk`, `gin.Engine.Routes()`).
- Perf gate: `go test -run Perf -tags perf` seeding a large dataset and replaying requests
  through `httptest`.
