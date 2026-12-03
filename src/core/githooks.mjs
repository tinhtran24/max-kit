import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

export const HOOKS_DIR = ".githooks";
const MARK = "# max-kit commit-msg hook";

const git = (dir, args) => {
  try {
    return execFileSync("git", ["-C", dir, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
};

export function commitMsgHook(id) {
  return `#!/bin/sh
${MARK}: rejects commit messages in a forbidden script (mk lang check).
args="lang check --id ${id} --message-file"
d=$(git rev-parse --show-toplevel)
while [ -n "$d" ] && [ "$d" != "/" ] && [ "$d" != "." ]; do
  if [ -x "$d/node_modules/.bin/max-kit" ]; then exec "$d/node_modules/.bin/max-kit" $args "$1"; fi
  d=$(dirname "$d")
done
if command -v max-kit >/dev/null 2>&1; then exec max-kit $args "$1"; fi
echo "max-kit not found; commit message language not checked" >&2
exit 0
`;
}

export function hookStatus(repoDir) {
  const top = git(repoDir, ["rev-parse", "--show-toplevel"]);
  if (!top) return { repo: false };
  const hooksPath = git(top, ["config", "--get", "core.hooksPath"]) || "";
  const file = path.join(top, HOOKS_DIR, "commit-msg");
  const content = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
  const gitDir = git(top, ["rev-parse", "--absolute-git-dir"]);
  const local = gitDir && fs.existsSync(path.join(gitDir, "hooks")) ? fs.readdirSync(path.join(gitDir, "hooks")).filter((f) => !f.endsWith(".sample")) : [];
  return { repo: true, top, hooksPath, active: hooksPath === HOOKS_DIR, hookFile: file, ours: Boolean(content?.includes(MARK)), exists: content !== null, localHooks: local };
}

export function installHooks(repoDir, id, { force = false } = {}) {
  const s = hookStatus(repoDir);
  if (!s.repo) throw new Error(`${repoDir} is not a git repository`);
  const notes = [];
  if (s.hooksPath && s.hooksPath !== HOOKS_DIR && !force) throw new Error(`core.hooksPath is already "${s.hooksPath}"; add the commit-msg hook there yourself, or pass --force to switch to ${HOOKS_DIR}`);
  const want = commitMsgHook(id);
  if (s.exists && !s.ours && !force) throw new Error(`${path.relative(process.cwd(), s.hookFile)} exists and is not max-kit's; merge it by hand or pass --force`);
  if (!s.exists || fs.readFileSync(s.hookFile, "utf8") !== want) {
    fs.mkdirSync(path.dirname(s.hookFile), { recursive: true });
    fs.writeFileSync(s.hookFile, want, { mode: 0o755 });
    fs.chmodSync(s.hookFile, 0o755);
    notes.push(`wrote ${HOOKS_DIR}/commit-msg`);
  }
  if (s.hooksPath !== HOOKS_DIR) {
    execFileSync("git", ["-C", s.top, "config", "core.hooksPath", HOOKS_DIR]);
    notes.push(`set core.hooksPath to ${HOOKS_DIR} (this checkout only; every clone runs mk githooks install once)`);
  }
  if (s.localHooks.length) notes.push(`.git/hooks has ${s.localHooks.join(", ")}; they stop running while core.hooksPath points at ${HOOKS_DIR}, so move them there`);
  notes.push(`commit ${HOOKS_DIR}/commit-msg so the team shares it`);
  return { top: s.top, notes };
}
