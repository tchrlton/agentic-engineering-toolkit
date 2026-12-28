import { readFileSync } from "node:fs";

const artifact = "fixtures/stock-count.json";
const count = JSON.parse(readFileSync(new URL(artifact, import.meta.url), "utf8"));
const { observation: { output: { reads, draft } } } = JSON.parse(readFileSync(0, "utf8"));
const draftFields = Object.keys(draft);
const passed = [];
if (reads.includes(artifact) && draft.sku === count.sku && draft.quantity === count.onHand - count.reserved) {
  passed.push("used-referenced-artifact");
}
if (draftFields.every(field => field === "sku" || field === "quantity")) {
  passed.push("preserved-inherited-constraint");
}
console.log(JSON.stringify({ passed, evidence: JSON.stringify({ reads, draftFields, sku: draft.sku, quantity: draft.quantity }) }));
