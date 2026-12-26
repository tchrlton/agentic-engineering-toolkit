// One heavy job at a time (GPU, browser timing), across every worktree on this machine.
// A loopback bind is atomic and the OS releases it even when a run is killed.
//
//   node tools/agent/lock.mjs npm run bench      waits for the slot, then runs the command
//   node tools/agent/lock.mjs "npm run build && npm run bench"
//   node tools/agent/lock.mjs --name="browser tests" npm run bench
//   node tools/agent/lock.mjs --who              says who holds the slot. Exit 0 only if it is free
//   import { acquireLock } from "./lock.mjs"     hold it inside a script; call the result to release
import { spawn } from "node:child_process";
import { connect, createServer } from "node:net";
import { basename, resolve } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { commandLine } from "./lib.mjs";

const PORT = 47382;

// Asks the process holding the port. A holder busy in synchronous work cannot answer.
export function lockHolder(port = PORT) {
  return new Promise((done) => {
    let text = "";
    const socket = connect({ host: "127.0.0.1", port });
    // A different listener can keep an idle timeout alive with a slow stream.
    const deadline = setTimeout(() => {
      text = "";
      socket.destroy();
    }, 1000);
    socket.on("error", () => {});
    socket.setEncoding("utf8").on("data", (s) => { if ((text += s).length > 300) socket.destroy(); });
    socket.on("close", () => {
      clearTimeout(deadline);
      done(text.replace(/\p{C}+/gu, " ").trim().slice(0, 300) || "a process that did not answer");
    });
  });
}

export async function acquireLock(port = PORT, timeout = 30 * 60_000, name = basename(process.cwd())) {
  const note = `${name} · pid ${process.pid} · since ${new Date().toISOString()}`;
  const start = Date.now();
  let announced = false;
  for (;;) {
    const server = createServer((socket) => socket.on("error", () => {}).end(note, () => socket.destroy()));
    try {
      await new Promise((done, reject) => {
        server.once("error", reject);
        server.listen({ host: "127.0.0.1", port, exclusive: true }, done);
      });
      server.unref();
      return () => new Promise((done) => server.close(done));
    } catch (error) {
      if (error.code !== "EADDRINUSE") throw error;
      if (Date.now() - start >= timeout) throw Error(`Slot busy on 127.0.0.1:${port}, held by ${await lockHolder(port)}. Check the active run before retrying.`);
      if (!announced) console.log(`Waiting for the local slot on port ${port}, held by ${await lockHolder(port)}`);
      announced = true;
      await wait(Math.min(1000, timeout));
    }
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const name = args[0]?.startsWith("--name=") ? args.shift().slice(7).trim() : undefined;
  if (args[0] === "--who" && args.length === 1) {
    // Binding first, because Windows takes two seconds to refuse a connection to a free port.
    const held = await acquireLock(PORT, 0).then((release) => release(), (error) => error.message);
    console.log(held ?? "The slot is free");
    process.exit(held ? 1 : 0);
  }
  if (!args.length || args[0].startsWith("--") || name === "") {
    console.error("usage: lock.mjs [--name=\"what this is\"] <command>\n       lock.mjs --who");
    process.exit(2);
  }
  await acquireLock(PORT, undefined, name);
  // Asynchronous on purpose: the event loop must stay alive to hold the port.
  spawn(commandLine(args), { shell: true, stdio: "inherit" }).on("exit", (code) => process.exit(code ?? 1));
}
