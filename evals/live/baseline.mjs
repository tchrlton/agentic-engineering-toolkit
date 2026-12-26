// The toolkit at EVAL_BASE, or origin/main, extracted without touching either checkout.
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { run } from "./agent.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
const sha = git("rev-parse", "--verify", "--end-of-options", (process.env.EVAL_BASE || "origin/main") + "^{commit}");
const copy = mkdtempSync(join(tmpdir(), "toolkit-eval-baseline-"));
try {
  git("archive", "--format=tar", "-o", join(copy, "toolkit.tar"), sha);
  execFileSync("tar", ["-xf", "toolkit.tar"], { cwd: copy });
  await run(copy);
} finally {
  rmSync(copy, { recursive: true, force: true, maxRetries: 10, retryDelay: 500 });
}
