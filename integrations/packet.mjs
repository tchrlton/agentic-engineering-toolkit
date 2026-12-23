import { readFileSync } from "node:fs";
const { skills } = JSON.parse(readFileSync(new URL("../toolkit.json", import.meta.url), "utf8"));

// Format a request for a human or host adapter. Never execute the request.
export function packet(host, step, request, evidence = []) {
  const prefix = { claude: "/", codex: "$", t3: "", orca: "" };
  if (!Object.hasOwn(prefix, host)) throw Error("Choose claude, codex, t3 or orca");
  const instruction = prefix[host] && Object.hasOwn(skills, step) ? prefix[host]+step : "Use the "+step+" procedure if available.";
  return { host, step, request, evidence, instruction,
    boundary: "Prepare a local result only. No external dispatch, publication or delegation.",
    returnFields: ["outcome", "evidence", "remainingRisk"] };
}
