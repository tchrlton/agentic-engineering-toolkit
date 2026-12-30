// Source of packet.mjs, which npm run build:types generates. Edit this file, not the .mjs.
import { readFileSync } from "node:fs";
const { skills } = JSON.parse(readFileSync(new URL("../toolkit.json", import.meta.url), "utf8"));

export type Host = "codex" | "claude" | "orca" | "t3";
export interface Transition {
  action: "approve" | "reject" | "complete" | "fail" | "retry";
  step: string;
  evidence: string;
  recordedAt?: string;
}

// Format a request for a human or host adapter. Never execute the request.
export function packet(host: Host, step: string, request: string, evidence: readonly Transition[] = []) {
  const prefix: Record<Host,string> = { claude: "/", codex: "$", t3: "", orca: "" };
  if (!Object.hasOwn(prefix, host)) throw Error("Choose claude, codex, t3 or orca");
  const instruction = prefix[host] && Object.hasOwn(skills, step) ? prefix[host]+step : "Use the "+step+" procedure if available.";
  // Preserve the request and approval scope. Older work stays in the local queue.
  const recent = evidence.filter((event, index) => event.action === "approve" || index >= evidence.length - 3);
  const compact = recent.map(event => event.evidence.length <= 600 ? event :
    { ...event, evidence: event.evidence.slice(0, 600) + "… [read full revision before acting]" });
  return { host, step, request, evidence: compact, omitted: evidence.length - recent.length, instruction,
    launch: { context: "fresh where supported", model: "keep selection or choose least costly capable",
      effort: "medium unless specified or difficult", helpers: 0 },
    boundary: "Prepare a local result only. No external dispatch, publication or delegation.",
    returnFields: ["outcome", "evidence", "remainingRisk", "nextAction"] };
}
