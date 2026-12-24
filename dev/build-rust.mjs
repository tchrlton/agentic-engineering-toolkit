import { execFileSync } from "node:child_process";
import { stateDir } from "../tools/lib.mjs";

const output = stateDir(process.cwd());

execFileSync("rustc", ["--edition=2024", "--crate-type=cdylib", "--target=wasm32-unknown-unknown",
  "-O", "-C", "strip=symbols", "native/resample.rs", "-o", output + "/resample.wasm"], {stdio:"inherit"});
