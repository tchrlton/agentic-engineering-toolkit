// Optional T3 workflow. Manual start only. No network, file writes or agent launches.
const { workflow, ask, stop, title } = T3;
workflow(
  "review-decision",
  { version: 1, payload: Schema.Struct({ summary: Schema.String, evidence: Schema.String }) },
  Effect.fn(function* (input) {
    yield* title("Review a proposed decision");
    const decision = yield* ask("owner-review", {
      title: "Prepare this decision for a draft handoff?",
      data: input,
      choices: ["prepare", "decline"],
      timeout: "1 day",
    });
    if (Option.isNone(decision) || decision.value.choice !== "prepare")
      return yield* stop("No approval to prepare a draft");
    return { mode: "draft", request: input.summary, evidence: input.evidence };
  }),
);
