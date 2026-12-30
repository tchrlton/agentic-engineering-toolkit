// Source of engine.mjs, which npm run build:types generates. Edit this file, not the .mjs.
import { packet, type Host, type Transition } from "../integrations/packet.mjs";

export const routes = {
  architecture: ["refine", "architect", "challenge", "approval", "spec", "handoff"],
  delivery: ["spec", "approval", "implement", "verify", "review", "pr-draft"],
  review: ["review", "challenge", "handoff"],
  bug: ["reproduce", "diagnose", "approval", "implement", "verify"],
  parallel: [["investigate-api", "investigate-storage"], "integrate", "verify"],
  research: ["collect-sources", "check-claims", "synthesize"],
  approval: ["propose", "approval", "handoff"],
  background: ["handoff", "acknowledge", "verify"],
  recovery: ["postmortem", "approval", "retry-work", "verify"],
  maintenance: ["audit", "optimize", "verify"],
  evaluation: ["eval", "review", "postmortem"]
};

type Route = keyof typeof routes;
interface Job {
  route: Route;
  request: string;
  host: Host;
  stage: number;
  history: Transition[];
  blocked?: string;
}
const text = (s: unknown) => typeof s === "string" && s.trim();
export function start(route: Route, request: string, host: Host = "codex"): Job {
  if (!Object.hasOwn(routes, route) || !text(request)) throw Error("Unknown route or empty request");
  packet(host, "start", request);
  return { route, request, host, stage: 0, history: [] };
}

export function pending(state: Job): string[] {
  const next = routes[state.route][state.stage];
  if (!next) return [];
  const done = state.history.filter(e => e.action === "complete").map(e => e.step);
  return [next].flat().filter(s => !done.includes(s));
}

export function advance(state: Job, event: Transition): Job {
  const { step, action, evidence, recordedAt } = event;
  if (!pending(state).includes(step) || !text(evidence)) throw Error("Expected current step and evidence");
  const expected = state.blocked ? ["retry"] : step === "approval" ? ["approve","reject"] : ["complete","fail"];
  if (!expected.includes(action) || (state.blocked && state.blocked !== step))
    throw Error("Expected " + expected.join(" or "));
  const next = { ...state, history: [...state.history, { step, action, evidence, recordedAt }] };
  if (action === "reject") next.stage = routes[state.route].length;
  if (action === "fail") next.blocked = step;
  if (action === "retry") delete next.blocked;
  if (action === "approve" || (action === "complete" && !pending(next).length)) next.stage++;
  return next;
}

export function inspect(state: Job) {
  const steps = pending(state);
  const status = state.blocked ? "blocked" : steps[0] === "approval" ? "awaiting approval" :
    steps.length ? "ready" : state.history.at(-1)?.action === "reject" ? "rejected" : "done";
  return { status, steps, blocked: state.blocked, packets: status === "ready" ?
    steps.map(s => packet(state.host, s, state.request, state.history)) : [] };
}
