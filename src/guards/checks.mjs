import path from "node:path";
import { filesOf } from "./files.mjs";
import { runEditChecks, summarise } from "../core/checks.mjs";

export default {
  id: "checks",
  events: ["post-tool"],
  decide(input, cfg) {
    if (!cfg.checks.onEdit.length || !["edit", "write"].includes(input.tool.kind)) return null;
    const files = filesOf(input.tool)
      .filter((f) => f.op !== "delete")
      .map((f) => path.resolve(input.cwd, f.path));
    if (!files.length) return null;
    const { failed, trouble, failText, troubleText } = summarise(runEditChecks(cfg, files), cfg.checks.maxOutputChars);
    if (failed.length) {
      return {
        type: "block",
        reason: `max-kit edit checks failed. Fix the file now, before any other change; never disable, skip or loosen a check to get green.\n${failText}${troubleText ? `\n${troubleText}` : ""}`
      };
    }
    if (trouble.length) return { type: "context", text: `max-kit edit checks did not all run; the file is not verified until they do:\n${troubleText}` };
    return null;
  }
};
