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

For a large suite, install a recent Rust toolchain (1.85+) with rustup and run these from the checkout. The compiler builds a local WebAssembly file under the ignored .agent-work folder. No native addon or network service is involved.

```text
rustup target add wasm32-unknown-unknown
npm run build:rust
npm run bench
node evals/compare.mjs --rust
```

Each of 2,000 deterministic bootstrap draws resamples whole cases with replacement, preserving matched variants and all repeated attempts. The reported range uses the 2.5th and 97.5th percentiles. Correlated tasks or tiny suites can produce misleading ranges. The three synthetic cases illustrate the format only. Never use this statistic to waive a failure.

The benchmark compares identical draws with 10,000 cases across five runs, excluding startup, grading and I/O. Recheck on the target machine before opting in. The JS implementation is the reference. Rust receives only counts and a seed. Keep parsing, authorization, and evidence handling in the host.

## Design references

- [Node.js TypeScript documentation](https://nodejs.org/api/typescript.html) explains execution and the separate need for type checking.
- [Figma's WebAssembly experience](https://www.figma.com/blog/webassembly-cut-figmas-load-time-by-3x/) motivates measuring a specific workload.
- [WebAssembly performance patterns](https://web.dev/articles/webassembly-performance-patterns-for-web-apps) inform the small numeric interface.
- [Anthropic on agent evaluation](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) explains why a first success and repeated reliability answer different questions.
