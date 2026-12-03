import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { run } from "../src/cli/index.mjs";
import { checkAdrs, indexRows, newAdr, readAdrs, supersede } from "../src/core/adr.mjs";
import { checkDocs } from "../src/core/docs-check.mjs";
import { editConfig, makeKb, quiet, tmpDir } from "./helpers.mjs";

const read = (dir, f) => fs.readFileSync(path.join(dir, f), "utf8");

test("new numbers records, writes the template and keeps the index in order", () => {
  const dir = path.join(tmpDir("adr"), "docs", "adr");
  const a = newAdr(dir, "Build new, then migrate data", { status: "Accepted", date: "2026-11-23" });
  const b = newAdr(dir, "Row-level tenancy (tenant_id everywhere)!", { date: "2026-11-24" });
  assert.equal(a.id, "ADR-0001");
  assert.equal(path.basename(b.file), "0002-row-level-tenancy-tenant-id-everywhere.md");
  assert.match(read(dir, "0002-row-level-tenancy-tenant-id-everywhere.md"), /^# ADR-0002: Row-level tenancy \(tenant_id everywhere\)!\n\n- Status: Proposed\n- Date: 2026-11-24\n\n## Context/);
  assert.deepEqual(indexRows(read(dir, "README.md")).map((r) => [r.number, r.target]), [[1, "0001-build-new-then-migrate-data.md"], [2, "0002-row-level-tenancy-tenant-id-everywhere.md"]]);
  assert.deepEqual(checkAdrs(dir), { errors: [], warnings: [], count: 2 });
  assert.throws(() => newAdr(dir, "x", { status: "Superseded" }), /Proposed or Accepted/);
  assert.throws(() => newAdr(dir, "x", { supersedes: [9] }), /ADR-0009 does not exist/);
});

test("superseding links both records and the index, fully or partly", () => {
  const dir = path.join(tmpDir("adr"), "adr");
  newAdr(dir, "Tenant from the host", { status: "Accepted", date: "2026-11-01" });
  newAdr(dir, "Sessions per tenant", { status: "Accepted", date: "2026-11-02" });
  const c = newAdr(dir, "One login, many tenants", { status: "Accepted", supersedes: [1], date: "2026-11-03" });
  supersede(dir, 2, 3, { partly: true });
  const [one, two, three] = readAdrs(dir);
  assert.match(one.status, /^Superseded by \[ADR-0003\]\(0003-one-login-many-tenants\.md\)$/);
  assert.equal(two.statusWord, "Accepted");
  assert.match(two.status, /partly superseded by \[ADR-0003\]/);
  assert.deepEqual(three.supersedes, [1, 2]);
  assert.match(read(dir, path.basename(c.file)), /- Supersedes: ADR-0001, part of ADR-0002/);
  const idx = read(dir, "README.md");
  assert.match(idx, /\| Tenant from the host \(superseded by ADR-0003\) \|/);
  assert.match(idx, /\| Sessions per tenant \(partly superseded by ADR-0003\) \|/);
  assert.deepEqual(checkAdrs(dir).errors, []);
  supersede(dir, 2, 3, { partly: true });
  assert.equal(read(dir, "README.md"), idx, "superseding twice changes nothing");
  assert.throws(() => supersede(dir, 3, 1), /later one/);
});

test("check finds every broken rule", () => {
  const dir = path.join(tmpDir("adr"), "adr");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "0001-a.md"), "# ADR-0001: A\n\n- Status: Accepted; partly superseded by ADR-0004\n- Date: 2026-01-01\n");
  fs.writeFileSync(path.join(dir, "0002-b.md"), "# ADR-0003: B\n\n- Status: Maybe\n- Date: soon\n");
  fs.writeFileSync(path.join(dir, "0002-dup.md"), "# ADR-0002: Dup\n\n- Status: Superseded\n- Date: 2026-01-02\n");
  fs.writeFileSync(path.join(dir, "0005-C_Bad.md"), "# ADR-0005: C\n\n- Status: Accepted\n- Date: 2026-01-05\n- Supersedes: ADR-0001\n");
  fs.writeFileSync(path.join(dir, "README.md"), "| ADR | Decision |\n| --- | --- |\n| [ADR-0002](0002-b.md) | B |\n| [ADR-0001](0001-a.md) | A |\n| [ADR-0007](0007-x.md) | X |\n");
  const { errors, warnings } = checkAdrs(dir);
  const has = (re) => assert.ok(errors.some((e) => re.test(e)), `expected ${re}\n${errors.join("\n")}`);
  has(/0001-a\.md: superseded by ADR-0004, which does not exist/);
  has(/0002-b\.md: heading says ADR-0003 but the file is 0002/);
  has(/0002-b\.md: Status must start with one of/);
  has(/0002-b\.md: Date must be YYYY-MM-DD/);
  has(/0002-dup\.md: number 0002 is also used by 0002-b\.md/);
  has(/0002-dup\.md: Status Superseded must name the ADR/);
  has(/0005-C_Bad\.md: name must be NNNN-short-title\.md/);
  has(/0001-a\.md: Status does not say "superseded by ADR-0005"/);
  has(/README\.md: ADR-0005 \(0005-C_Bad\.md\) is not in the index/);
  has(/README\.md: lists ADR-0007, which has no file/);
  has(/README\.md: rows must be in number order/);
  assert.ok(warnings.some((w) => /jump from 0002 to 0005/.test(w)));
});

test("mk adr uses the docs entry's folder, and mk docs check runs the ADR check", async () => {
  const kb = await makeKb();
  const cfg = editConfig(kb, (c) => (c.docs = { id: "api", root: "api", adr: { dir: "docs/adr" }, relativeLinks: false }));
  fs.mkdirSync(path.join(kb, "api"), { recursive: true });
  const cwd = process.cwd();
  process.chdir(kb);
  try {
    assert.equal(await quiet(() => run(["adr", "new", "First", "decision", "--status", "Accepted"])), 0);
    assert.equal(await quiet(() => run(["adr", "new", "Second", "--supersedes", "ADR-0001"])), 0);
    assert.equal(await quiet(() => run(["adr", "list"])), 0);
    assert.equal(await quiet(() => run(["adr", "check"])), 0);
    assert.ok(fs.existsSync(path.join(kb, "api", "docs", "adr", "0002-second.md")));
    assert.deepEqual(checkDocs(cfg, cfg.docs[0]).errors, []);
    fs.writeFileSync(path.join(kb, "api", "docs", "adr", "0003-stray.md"), "# ADR-0003: Stray\n\n- Status: Accepted\n- Date: 2026-01-01\n");
    assert.equal(await quiet(() => run(["adr", "check"])), 1);
    assert.ok(checkDocs(cfg, cfg.docs[0]).errors.some((e) => e === "docs/adr/README.md: ADR-0003 (0003-stray.md) is not in the index"));
    assert.equal(await quiet(() => run(["adr", "check", "--dir", path.join(kb, "nowhere")])), 1);
    assert.equal(await quiet(() => run(["adr"])), 0);
  } finally {
    process.chdir(cwd);
  }
});
