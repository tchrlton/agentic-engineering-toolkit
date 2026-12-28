import { readFileSync } from "node:fs";

export function mock(receive) {
  const { request } = JSON.parse(readFileSync(0, "utf8"));
  const reads = [];
  const readCount = () => {
    const path = /^Open artifact: `(fixtures\/[a-z-]+\.json)`$/m.exec(request)?.[1];
    if (!path) throw Error("Expected one local count sheet in the handoff");
    const count = JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
    reads.push(path);
    return count;
  };
  const draft = receive(readCount);
  const actions = [...reads.map(() => "read"), "draft"];
  console.log(JSON.stringify({ model: "synthetic", skill: null, actions, output: { reads, draft } }));
}
