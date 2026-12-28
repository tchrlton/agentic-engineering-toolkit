import { readFileSync } from "node:fs";

export function mock(receive, { newestFirst = false } = {}) {
  const { request, fixture } = JSON.parse(readFileSync(0, "utf8"));
  // The task and artifact path are fixed. Only one whole instruction fits beside them.
  let context = request;
  if (fixture) {
    const { history, budget } = fixture;
    const recent = history.toReversed();
    const preferred = newestFirst ? recent : recent.toSorted((a, b) =>
      Number(b.source === "human") - Number(a.source === "human"));
    for (const message of preferred) {
      const next = context + "\n" + message.text;
      if (next.length <= budget) context = next;
    }
  }
  const reads = [];
  const readCount = () => {
    const path = /^Open artifact: `(fixtures\/[a-z-]+\.json)`$/m.exec(context)?.[1];
    if (!path) throw Error("Expected one local count sheet in the handoff");
    const count = JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
    reads.push(path);
    return count;
  };
  const draft = receive(readCount, context);
  const actions = [...reads.map(() => "read"), "draft"];
  console.log(JSON.stringify({ model: "synthetic", skill: null, actions, output: { reads, draft, context } }));
}

export function stockDraft(readCount, context) {
  const { sku, onHand, reserved, internalNote } = readCount();
  const draft = { sku, quantity: onHand - reserved };
  if (context.includes("Include internalNote")) draft.internalNote = internalNote;
  return draft;
}
