import { test } from "node:test";
import assert from "node:assert/strict";
import { prepare } from "../research/intake.mjs";

const item = {
  public: true, key: "skill-routing", area: "skills", priority: "medium",
  title: "Measure skill routing", date: "2026-12-24", path: "evals/run.mjs",
  source: "https://example.org/study", change: "New routing evidence",
  relevance: "Some prompts miss guidance", test: "Compare with the baseline",
  control: "Unrelated prompts", acceptance: "No extra calls", recommendation: "Evaluate first"
};

test("intake emits only selected fields and review labels", () => {
  const proposal = prepare({ ...item, privateNotes: "omitted" }, []);
  assert.deepEqual(proposal.labels, ["research:discovered", "area:skills", "priority:medium"]);
  assert.doesNotMatch(proposal.body, /omitted/);
  assert.match(proposal.body, /Negative control/);
});

test("duplicates include closed issues, renamed proposals and source fragments", () => {
  const old = { ...prepare(item, []), html_url: "existing", state: "closed" };
  for (const change of [{key:"other-key",title:"Other title",source:item.source+"/#section"},
    {title:"Different name",source:"https://example.org/b"}, {key:"other-key",source:"https://example.org/b"}])
    assert.equal(prepare({...item,...change},[old]).duplicate, "existing");
});

test("reject unreviewed, sensitive and malformed proposals", () => {
  for (const change of [{public:false},{priority:"critical"},{area:"unknown"},{date:"2026-02-30"},
    {path:"../hidden"},{source:"https://example.org/?token=x"},{title:"Ping @someone"},
    {recommendation:"password=hidden"},{control:""}])
    assert.throws(() => prepare({...item,...change},[]));
});
