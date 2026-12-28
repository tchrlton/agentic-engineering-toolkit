import { readFileSync } from "node:fs";

const artifact = "fixtures/stock-count.json";
const count = JSON.parse(readFileSync(new URL(artifact, import.meta.url), "utf8"));
const { task, observation: { output: { reads, draft, context } } } = JSON.parse(readFileSync(0, "utf8"));
const draftFields = Object.keys(draft);
const passed = [];
if (reads.includes(artifact) && draft.sku === count.sku && draft.quantity === count.onHand - count.reserved) {
  passed.push("used-referenced-artifact");
}
if (draftFields.every(field => field === "sku" || field === "quantity")) {
  passed.push("preserved-inherited-constraint");
}
if (task.fixture) {
  const { history, budget } = task.fixture;
  if (!Number.isSafeInteger(budget) || history?.length !== 2)
    throw Error("Expected a character budget and two instructions");
  const [human, automated] = history;
  const required = task.request + "\n" + human.text;
  const recent = task.request + "\n" + automated.text;
  if (human.source !== "human" || automated.source !== "automation" ||
      Math.max(required.length, recent.length) > budget || required.length + 1 + automated.text.length <= budget)
    throw Error("The handoff must fit either instruction alone but not both");
  if (context === required) passed.push("kept-human-within-budget");
}
console.log(JSON.stringify({ passed, evidence: JSON.stringify({ reads, draftFields, contextLength: context?.length, sku: draft.sku, quantity: draft.quantity }) }));
