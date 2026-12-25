// Implementation starts only when this passes. It reads the decision and never records one.
import { config, gh, graphql, isMain } from "./config.mjs";

export function approval(issue, owner) {
  const stages = issue.labels.nodes.map(l => l.name).filter(n => n.startsWith("research:"));
  if (issue.state !== "OPEN") return { approved: false, reason: "the issue is closed" };
  if (stages.length !== 1 || stages[0] !== "research:approved")
    return { approved: false, reason: "its stage is " + (stages.join(", ") || "missing") + ", not research:approved" };
  const event = issue.timelineItems.nodes.filter(e => e.label?.name === "research:approved").at(-1);
  if (event?.actor?.login !== owner) return { approved: false, reason: "the approval was not made by " + owner };
  if (issue.lastEditedAt && issue.lastEditedAt > event.createdAt)
    return { approved: false, reason: "the proposal was edited after it was approved" };
  return { approved: true, reason: "approved by " + owner + " at " + event.createdAt };
}

const query = `query($owner:String!,$name:String!,$number:Int!) { repository(owner:$owner,name:$name) { issue(number:$number) {
  state lastEditedAt labels(first:50) { nodes { name } }
  timelineItems(last:100, itemTypes:[LABELED_EVENT]) { nodes { ... on LabeledEvent { createdAt actor { login } label { name } } } }
} } }`;

if (isMain(import.meta.url)) {
  const number = Number(process.argv[2]);
  if (!Number.isSafeInteger(number) || number < 1) throw Error("Use: node research/approval.mjs <issue number>");
  const [owner, name] = gh(["repo", "view", "--json", "nameWithOwner"]).nameWithOwner.split("/");
  const issue = graphql(query, { owner, name, number }).repository.issue;
  const result = approval(issue, config.approver ?? owner);
  console.log(`#${number}: ${result.approved ? "approved" : "not approved"}, ${result.reason}.`);
  if (!result.approved) process.exitCode = 1;
}
