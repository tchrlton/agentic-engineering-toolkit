// The toolkit as it is in this checkout, including uncommitted edits.
import { fileURLToPath } from "node:url";
import { run } from "./agent.mjs";

await run(fileURLToPath(new URL("../../", import.meta.url)));
