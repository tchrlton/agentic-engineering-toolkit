// Preloaded by the landing test. Replaces gh with canned replies so no real pull request is touched.
import cp from "node:child_process";
import { syncBuiltinESMExports } from "node:module";

const real = cp.spawnSync;
const reply = (status, stdout) => ({ status, stdout, stderr: "" });
cp.spawnSync = (command, args, options) => {
  if (command !== "gh") return real(command, args, options);
  if (args[0] === "api") return reply(0, "");
  if (args[1] === "merge") return reply(0, "");
  if (args.includes("mergeCommit,state")) return JSON.parse(process.env.LAND_AFTER);
  return reply(0, process.env.LAND_PR);
};
syncBuiltinESMExports();
