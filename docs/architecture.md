# Language boundaries

The installer, portable tools, queue CLI and guide run with Node.js 22+. No compiler or package install is needed to use them. The browser guide also works offline.

## TypeScript for changes that cross module boundaries

Edit `workflows/engine.mts` for transitions and `integrations/packet.mts` for host packets. These types connect host names, job history and decisions. Runtime checks still handle untrusted CLI and disk input. Commit the generated JavaScript so earlier Node 22 releases can run the same modules.

```text
npm ci --ignore-scripts
npm run build:types
npm test
```

## Rust for repeated numerical work

Run `node evals/compare.mjs` to compare the two sample variants in JavaScript. Supply a suite and runs as two paths to use your own matched observations. The first variant encountered is the baseline. The tool counts a case as reliable only when every trial passed. A win means the candidate alone was reliable. Rate change is the difference in reliable case fractions.

For an optional Rust backend, install Rust 1.85+ and build from a trusted checkout. Both backends use the same Rust source. The native binary uses the active Rust host and its linker. Windows GNU is supported without MSVC. Do not change a global toolchain to build this project. The WebAssembly target works independently of the host linker.

The default command requires neither build. Use --native for one local subprocess per comparison or --rust for in-process WebAssembly. The generated programs stay in the ignored .agent-work directory. Rebuild after source changes and never run binaries from an untrusted checkout.

```text
npm run build:native
node evals/compare.mjs --native
```

For WebAssembly:

```text
rustup target add wasm32-unknown-unknown
npm run build:rust
node evals/compare.mjs --rust
```

For an optional check, put [Zero 0.21.2](https://github.com/vercel-labs/zerolang/releases/tag/v0.21.2) on PATH as `zero` or set `ZERO` to the executable path. Run `npm run verify:wasm` from the repository root. It rebuilds the fixed one-page module, validates and statically checks the same bytes under wasm32-core and compares 14,000 draws with JavaScript. The verifier checks loop bounds, while the draw function has no memory operations. This check needs no native host linker.

Each of 2,000 deterministic bootstrap draws resamples whole cases with replacement, preserving matched variants and all repeated attempts. The reported range uses the 2.5th and 97.5th percentiles. Correlated tasks or tiny suites can produce misleading ranges. The three synthetic cases illustrate the format only. Never use this statistic to waive a failure.

After building both backends, run `npm run bench`. It checks every draw for parity and times five batches of 10,000 cases. Native timings include subprocess startup and result transfer. WebAssembly is already loaded. Grading and input file reads are excluded. Recheck on the target machine before opting in. The JS implementation is the reference. Rust receives only counts and a seed. Keep parsing, authorization, and evidence handling in the host.

## Design references

- [Node.js TypeScript documentation](https://nodejs.org/api/typescript.html) explains execution and the separate need for type checking.
- [Figma's WebAssembly experience](https://www.figma.com/blog/webassembly-cut-figmas-load-time-by-3x/) motivates measuring a specific workload.
- [WebAssembly performance patterns](https://web.dev/articles/webassembly-performance-patterns-for-web-apps) inform the small numeric interface.
- [Anthropic on agent evaluation](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) explains why a first success and repeated reliability answer different questions.
