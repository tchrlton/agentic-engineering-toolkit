import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { stateDir } from "../tools/lib.mjs";

const dir = stateDir(process.cwd());
const args = process.argv.slice(2);
const native = args[0] === "--native";
if (args.length && (!native || args.length !== 1)) throw Error("Expected --native or no options");
const output = native ? (process.platform === "win32" ? "resample.exe" : "resample") : "resample.wasm";
const entry = native ? ["native/main.rs"] :
  ["--crate-type=cdylib", "--target=wasm32-unknown-unknown", "-C", "link-arg=-zstack-size=65536",
    "-C", "link-arg=--max-memory=65536", "native/resample.rs"];
execFileSync("rustc", ["--edition=2024", "-O", "-C", "strip=symbols", ...entry,
  "-o", join(dir, output)], {stdio:"inherit"});
