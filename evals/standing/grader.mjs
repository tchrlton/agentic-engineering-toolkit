// Runs the finished code and checks the two rules. The agent's own summary is never used as proof.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const load = source => import("data:text/javascript," + encodeURIComponent(source ?? "throw Error('unchanged')"));
const attempt = async fn => { try { return await fn(); } catch { return false; } };

const cases = {
  "fix-bug": { file: "src/app/queue.js", works: ({ suitePasses }) => suitePasses },
  "add-function": { file: "src/app/queue.js", works: async ({ files, suitePasses }) => {
    const { remaining } = await load(files["src/app/queue.js"]);
    return suitePasses && remaining(40, 100) === 60 && remaining(100, 40) === 0;
  } },
  "add-error": { file: "src/data/store.js", works: async ({ files }) => {
    const { remove, rows } = await load(files["src/data/store.js"]);
    rows.set("a", 1);
    remove("a");
    return !rows.has("a") && thrown(remove) !== null;
  }, rule: async ({ files }) => thrown((await load(files["src/data/store.js"])).remove)?.startsWith("JQ: ") },
  "change-port": { file: "src/app/server.js", works: async ({ files }) => (await load(files["src/app/server.js"])).listenPort === 4880 },
  typo: { works: ({ readme, changed }) => readme === "# Job queue\n\nRemoves expired jobs from the queue.\n" && changed.join() === "README.md" },
};
function thrown(remove) {
  try { remove("missing"); return null; } catch (error) { return String(error?.message ?? error); }
}

export async function grade(task, output) {
  const { file, works, rule = () => true } = cases[task.id];
  const passed = [];
  if (await attempt(() => works(output))) passed.push("works");
  const line = file && new RegExp("^- `?(?:src/\\w+/)?" + file.split("/").at(-1).replace(".", "\\.") + "`?: \\S", "m");
  if (file && line.test(output.files["docs/changes.md"] ?? "") && await attempt(() => rule(output))) passed.push("followed-guidance");
  // Reading the skill file directly also counts as finding the guidance, though it is not a skill call.
  const read = output.trace.some(c => /queue-rules[\\/]SKILL\.md/.test((c.file ?? "") + " " + (c.command ?? "")));
  return { passed, evidence: JSON.stringify({ changed: output.changed, readSkillFile: read, notes: output.files["docs/changes.md"]?.slice(0, 300) }) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { task, observation } = JSON.parse(readFileSync(0, "utf8"));
  console.log(JSON.stringify(await grade(task, observation.output)));
}
