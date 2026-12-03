# Size limit settings by stack

Each block sets the defaults from the skill (150/100 lines per unit, 15/10 per method,
4 parameters, complexity 8) and shows the `checks.onEdit` entry that runs the linter
on the edited file. Adjust `cwd` and paths to the repository.

## Rails (RuboCop)

`.rubocop.yml`:

```yaml
Metrics/ClassLength: { Max: 150 }
Metrics/ModuleLength: { Max: 150 }
Metrics/MethodLength: { Max: 15 }
Metrics/AbcSize: { Max: 20 }
Metrics/CyclomaticComplexity: { Max: 8 }
Metrics/PerceivedComplexity: { Max: 8 }
Metrics/ParameterLists: { Max: 4, CountKeywordArgs: true }
AllCops:
  Exclude: ["spec/**/*", "test/**/*", "db/migrate/**/*", "db/schema.rb"]
```

Tighter limits for business logic go in a nested config, for example
`app/services/.rubocop.yml` with `inherit_from: ../../.rubocop.yml`,
`Metrics/ClassLength: { Max: 100 }` and `Metrics/MethodLength: { Max: 10 }`.

```json
{ "id": "rubocop", "cwd": "api", "glob": "{app,lib}/**/*.rb", "run": ["bundle", "exec", "rubocop", "--force-exclusion", "{rel}"] }
```

Inside a container, run the same command through `docker exec -w <dir> <container>`.

## Node / TypeScript (ESLint)

`eslint.config.js`:

```js
export default [
  {
    files: ["src/**/*.{js,jsx,ts,tsx}"],
    rules: {
      "max-lines": ["error", { max: 150, skipBlankLines: true, skipComments: true }],
      "max-lines-per-function": ["error", { max: 15, skipBlankLines: true, skipComments: true }],
      "max-params": ["error", 4],
      complexity: ["error", 8],
      "max-depth": ["error", 3]
    }
  },
  { files: ["src/domain/**", "src/services/**"], rules: { "max-lines": ["error", 100], "max-lines-per-function": ["error", 10] } },
  { files: ["**/*.test.*", "**/*.spec.*"], rules: { "max-lines": "off", "max-lines-per-function": "off" } }
];
```

React components often need a higher function limit (JSX counts as lines); give `*.jsx`/`*.tsx`
their own block rather than raising the limit everywhere.

```json
{ "id": "eslint", "cwd": "web", "glob": "src/**/*.{js,jsx,ts,tsx}", "run": ["npx", "--no-install", "eslint", "{rel}"] }
```

## Python (Ruff)

`pyproject.toml`:

```toml
[tool.ruff.lint]
extend-select = ["C901", "PLR0911", "PLR0912", "PLR0913", "PLR0915"]
[tool.ruff.lint.mccabe]
max-complexity = 8
[tool.ruff.lint.pylint]
max-args = 4
max-statements = 15
max-branches = 8
max-returns = 4
```

Ruff has no class-length rule; add `pylint --max-module-lines` or a house rule if you need one.

```json
{ "id": "ruff", "cwd": "api", "glob": "**/*.py", "exclude": "tests/**", "run": ["ruff", "check", "{rel}"] }
```

## Go (golangci-lint)

`.golangci.yml`:

```yaml
linters:
  enable: [funlen, gocyclo, gocognit]
linters-settings:
  funlen: { lines: 40, statements: 25 }
  gocyclo: { min-complexity: 8 }
  gocognit: { min-complexity: 12 }
issues:
  exclude-rules:
    - path: _test\.go
      linters: [funlen, gocyclo, gocognit]
```

Go functions run longer than Ruby or JavaScript methods; keep the complexity limits strict
and the line limit realistic. golangci-lint works per package:

```json
{ "id": "golangci", "cwd": "svc", "glob": "**/*.go", "run": "golangci-lint run ./$(dirname {rel})/..." }
```

## PHP (PHPMD / PHPStan)

`phpmd.xml` with `codesize` rules: `ExcessiveClassLength` (150), `ExcessiveMethodLength` (15),
`ExcessiveParameterList` (4), `CyclomaticComplexity` (8).

```json
{ "id": "phpmd", "cwd": "app", "glob": "src/**/*.php", "run": ["vendor/bin/phpmd", "{rel}", "text", "phpmd.xml"] }
```
