// One heavy job at a time (GPU, browser timing), across every worktree on this machine.
// A loopback bind is atomic and the OS releases it even when a run is killed.
//
//   node tools/agent/lock.mjs npm run bench      waits for the slot, then runs the command
//   node tools/agent/lock.mjs "npm run build && npm run bench"
//   import { acquireLock } from "./lock.mjs"     hold it inside a script; call the result to release
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { resolve } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { commandLine } from "./lib.mjs";

export async function acquireLock(port = 47382, timeout = 30 * 60_000) {
  const start = Date.now();
  let announced = false;
  for (;;) {
    const server = createServer((socket) => socket.destroy());
    try {
      await new Promise((done, reject) => {
        server.once("error", reject);
        server.listen({ host: "127.0.0.1", port, exclusive: true }, done);
      });
      server.unref();
      return () => new Promise((done) => server.close(done));
    } catch (error) {
      if (error.code !== "EADDRINUSE") throw error;
      if (Date.now() - start >= timeout) throw Error(`Slot busy on 127.0.0.1:${port}. Check the active run before retrying.`);
      if (!announced) console.log(`Waiting for the local slot on port ${port}`);
      announced = true;
      await wait(Math.min(1000, timeout));
    }
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (!args.length) {
    console.error("usage: lock.mjs <command>");
    process.exit(2);
  }
  await acquireLock();
  // Asynchronous on purpose: the event loop must stay alive to hold the port.
  spawn(commandLine(args), { shell: true, stdio: "inherit" }).on("exit", (code) => process.exit(code ?? 1));
}
